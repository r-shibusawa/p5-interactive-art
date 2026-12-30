// ============================================
// 15 二人組の工房 ─ 人とロボットが、木のモビールを作る。形を切る、みがく、棒を切る、ひもで組む ─ 18 の仕事を 2 人で分ける。
// 3 つのつまみで、流れも作品も変わる。分担 = ロボットが受け持つ仕事の量。先回り = 相手が終わる前に用意する度合い（強すぎると、ときどき外れる）。間あい = 手をかえるときの、ひと呼吸。
// 作品への現れ方は、この教材で決めた約束：人の切った形は赤くてゆがむ、ロボットの形は青くて整う、2 人が同時に動いていた形は 2 色、間あいが長いほど、ひもが長い。
// 棒は、いつもつり合う所でつるす。だから、だれが作っても、まっすぐ浮かぶ。
// ← → つまみを動かす　↑↓ つまみをえらぶ　N 別の木　クリック ゆらす　Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const LOOK15 = [[0.5, 0.45, 0.4], [0.15, 0.2, 1.4], [0.85, 0.3, 0], [0.5, 1, 0]];   // ★ 自動デモの [分担, 先回り, 間あい（秒）]
const REACT15 = 1.6, SLIP15 = 3;         // ★ 相手が終わってから動きだすまで、外れたときのむだ（秒）
const JOBS15 = []; for (let i = 0; i < 5; i++) JOBS15.push(['形' + (i + 1) + 'を切る', 4, 3, []], ['形' + (i + 1) + 'をみがく', 3, 3, [2 * i]]); for (let i = 0; i < 4; i++) JOBS15.push(['棒' + (i + 1) + 'を切る', 2, 2, []]);   // [名前, 人の秒, ロボットの秒, 先にいる仕事]
JOBS15.push(['組む：4 と 5', 4, 5, [7, 9, 13]], ['組む：3 と下', 4, 5, [5, 14, 12]], ['組む：1 と 2', 4, 5, [1, 3, 11]], ['組む：全部', 5, 6, [15, 16, 10]]);
const PLAN15 = [0.31, 0.62, 0.78, 0.12, 0.45, 0.9, 0.22, 0.55, 0.7, 0.05, 0.38, 0.84, 0.5, 0.18, 0.66, 0.95, 0.42, 0.74];   // 分担がこの数より大きいと、ロボットの仕事
let knob15 = [0.5, 0.45, 0.4], sel15 = 0, seed15 = 1, work15 = null, mob15 = null, play15 = 0, clock15 = 0, turn15 = 0, swing15 = 0.5, spin15 = 0, heard15 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { knob15 = LOOK15[0].slice(); sel15 = 0; seed15 = 1; clock15 = 0; turn15 = 0; swing15 = 0.5; spin15 = 0; make15(); }
function make15() { work15 = flow15(knob15, seed15); mob15 = hang15(work15, seed15, knob15[2]); play15 = 0; heard15 = 0; }

// ---- 仕事の流れ：それぞれが、自分の受け持ちを番号の順に片づける。先の仕事がまだなら、待つ
function flow15(k, seed) {
  rngPush(1500 + seed); let who = PLAN15.map((v) => (k[0] > v ? 1 : 0)), slip = JOBS15.map(() => rnd() < 0.5 * k[1] * k[1]), en = JOBS15.map(() => null), free = [0, 0], bars = [], left = rangeN(JOBS15.length); rngPop();
  while (left.length) { let pick = null; for (let R of [0, 1]) { let i = left.find((q) => who[q] === R); if (i === undefined) continue; let j = JOBS15[i], r = R; if (j[3].some((p) => en[p] === null)) continue; let ready = 0, other = false; for (let p of j[3]) if (en[p] > ready || (en[p] === ready && who[p] !== r)) { ready = en[p]; other = who[p] !== r; } let t = free[r]; if (other) t = Math.max(t, ready + REACT15 * (1 - k[1]) + k[2] + (slip[i] ? SLIP15 : 0)); else t = Math.max(t, ready); if (!pick || t < pick.t - 1e-9) pick = { i, r, t, miss: other && slip[i] }; }
    let d = JOBS15[pick.i][pick.r ? 2 : 1]; en[pick.i] = pick.t + d; free[pick.r] = en[pick.i]; bars.push([pick.r, pick.t, en[pick.i], '', undefined, pick.i, pick.miss]); left.splice(left.indexOf(pick.i), 1); } return { who, bars, T: Math.max(...en), en };
}
function measure15(f) { let T = f.T, cut = [0, T]; f.bars.forEach((b) => cut.push(b[1], b[2])); cut.sort((a, b) => a - b); let both = 0, idle = [0, 0]; for (let i = 1; i < cut.length; i++) { let m = (cut[i] + cut[i - 1]) / 2, d = cut[i] - cut[i - 1], on = [0, 1].map((r) => f.bars.some((b) => b[0] === r && b[1] <= m && m < b[2])); if (on[0] && on[1]) both += d; for (let r of [0, 1]) if (!on[r]) idle[r] += d; } return { both: both / T, idle: idle.map((v) => v / T) }; }
// ---- モビール：葉 = 形、枝 = 棒。棒は、左右の重さがつり合う所でつるす
function hang15(f, seed, pause) {
  rngPush(1600 + seed); let leaf = rangeN(5).map((i) => { let r = f.who[2 * i], b = f.bars.find((q) => q[5] === 2 * i), mid = (b[1] + b[2]) / 2, duo = f.bars.some((q) => q[0] !== r && q[1] <= mid && mid < q[2]), R = rndRange(20, 34), a = rangeN(6).map(() => rndRange(-1, 1)), n = 3 + rndInt(4), pts = rangeN(40).map((k) => { let t = (k / 40) * 2 * Math.PI, q = r ? R * (1 + 0.2 * Math.cos(n * t)) : R * (1 + 0.16 * a[0] * Math.sin(t + a[3]) + 0.2 * a[1] * Math.sin(2 * t + 3 * a[4]) + 0.13 * a[2] * Math.sin(3 * t + 3 * a[5])); return [q * Math.cos(t), q * Math.sin(t)]; }), A = 0; pts.forEach((p, k) => { let q = pts[(k + 1) % 40]; A += (p[0] * q[1] - q[0] * p[1]) / 2; }); return { leaf: i, r, duo, pts, R, m: Math.abs(A) / 1000 }; }); rngPop();
  let bar = (a, b, L, id) => { let m = a.m + b.m + 0.15; return { a, b, L, id, m, p: (b.m * L + 0.15 * (L / 2)) / m, r: f.who[10 + id], w: rndPhase15(seed, id) }; }, s = 26 + 26 * pause, low = bar(leaf[3], leaf[4], 96, 3), mid = bar(leaf[2], low, 130, 2), left = bar(leaf[0], leaf[1], 110, 1), top = bar(left, mid, 230, 0); return { top, s, leaf };   // p = 左はしから、つるす所まで
}
function rndPhase15(seed, id) { return Math.sin(seed * 12.9 + id * 78.2) * 3; }
function torque15(b) { return b.a.m * (0 - b.p) + b.b.m * (b.L - b.p) + 0.15 * (b.L / 2 - b.p); }   // つるした所のまわりの回す力（0 ならつり合う）

function draw() {
  let dt = frameSec(); clock15 += dt; play15 += dt * 3.2; swing15 += (0.35 - swing15) * dt * 0.4; spin15 += dt * swing15; if (play15 > work15.T + 26 && autoOn) { turn15 = (turn15 + 1) % 4; knob15 = LOOK15[turn15].slice(); if (turn15 === 0) seed15++; make15(); }
  let fin = work15.bars.filter((b) => play15 >= b[2]); if (fin.length > heard15) { fin.slice(heard15).sort((a, b) => a[2] - b[2]).forEach((b) => knock15(b)); heard15 = fin.length; } let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('二人組の工房', '← → つまみを動かす　↑↓ つまみをえらぶ　N 別の木　クリック ゆらす　Q 音　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene15(b)); side15(b[0] + b[2] + 20, 82, width - b[2] - 80, h); soundBadge(); autoBadge(); drawSelfTest();
}
function done15(i) { return play15 >= work15.en[i]; }
function shape15(l, x, y, flat, polished) { push(); translate(x, y); scale(Math.max(0.12, Math.abs(flat)), 1); let c = l.r ? TETSU : AKA, d = l.r ? AKA : TETSU; noStroke(); fill(...(polished ? c : mixCol(c, BUNAL, 0.45))); beginShape(); l.pts.forEach((p) => vertex(p[0], p[1])); endShape(CLOSE); if (l.duo) { drawingContext.save(); drawingContext.beginPath(); l.pts.forEach((p, i) => (i ? drawingContext.lineTo(p[0], p[1]) : drawingContext.moveTo(p[0], p[1]))); drawingContext.clip(); fill(...mixCol(d, CHALK, 0.25)); rect(-60, -60, 60, 120); drawingContext.restore(); } fill(255, 255, 255, 50); ellipse(-l.R * 0.25, -l.R * 0.3, l.R * 0.5, l.R * 0.35); pop(); }
function hangBar15(b, x, y, k, phase) {   // (x, y) = つるす点。横から見るので、回ると棒は短く見える
  let a = phase + b.w + spin15 * (1 + 0.22 * b.id) * (b.id % 2 ? 1 : -1), cs = b.id === 0 ? Math.cos(0.5 * Math.sin(spin15 * 0.5)) : Math.cos(0.9 * Math.sin(a * 0.55)), s = mob15.s * k; let lx = x - b.p * k * cs, rx = x + (b.L - b.p) * k * cs; stroke(...(b.r ? TETSUD : AKAD)); strokeWeight(5); strokeCap(ROUND); line(lx, y, rx, y); noStroke(); fill(...OUDO); ellipse(x, y, 9, 9);
  for (let [c, X] of [[b.a, lx], [b.b, rx]]) { stroke(96, 76, 58); strokeWeight(1.3); let L = s * (c.leaf === undefined ? 1.15 : 1 + 0.35 * (c.leaf % 2)); line(X, y, X, y + L); if (c.leaf === undefined) hangBar15(c, X, y + L, k, a); else shape15(c, X, y + L + c.R * k * 0.85, Math.cos(0.8 * Math.sin(a * 0.7 + c.leaf)), true); }
}
function scene15(b) {
  let [x, y, w, h] = b, fy = y + h * 0.95, ty = y + h * 0.78, cx = x + w / 2, all = done15(17), up = all ? smooth01((play15 - work15.T) / 4) : 0; wallBg(b, y + h * 0.9); noStroke(); fill(214, 226, 234); rect(x + w * 0.07, y + 36, w * 0.17, h * 0.27, 6); stroke(...CHALK); strokeWeight(5); line(x + w * 0.155, y + 36, x + w * 0.155, y + 36 + h * 0.27); noStroke(); fill(...BUNAD); rect(x, y, w, 12);
  let on = (r) => work15.bars.find((q) => q[0] === r && play15 >= q[1] && play15 < q[2]), A = on(0), R = on(1), mv = (q, r) => (q ? 13 * Math.sin(clock15 * 8 + r * 2) : 0); fill(150, 112, 74); rect(cx - w * 0.27, ty, 15, fy - ty); rect(cx + w * 0.27 - 15, ty, 15, fy - ty); personSide(cx - w * 0.33, fy, h * 0.42, cx - w * 0.18 + mv(A, 0), ty - 14, 1, A ? 0.16 : 0.03); robotSide(cx + w * 0.33, fy, h * 0.42, cx + w * 0.18 + mv(R, 1), ty - 14, -1, R ? 1 : 0); plank(cx - w * 0.29, ty, w * 0.58, 15, BUNAL);
  let k = Math.min(1.25, w / 640); if (all) { stroke(96, 76, 58); strokeWeight(1.5); let Y = y + 12 + (h * 0.3) * (1 - up) + 26; line(cx, y + 12, cx, Y); hangBar15(mob15.top, cx, Y, k, 0); } else { mob15.leaf.forEach((l, i) => { if (done15(2 * i) && !used15(2 * i + 1)) shape15(l, cx - w * 0.2 + i * w * 0.1, ty - l.R * 0.75, 1, done15(2 * i + 1)); }); for (let i = 0; i < 4; i++) if (done15(10 + i) && !used15(10 + i)) { stroke(...(work15.who[10 + i] ? TETSUD : AKAD)); strokeWeight(5); let W = [230, 110, 130, 96][i] * 0.4 * k; line(cx - W / 2, ty - 6 - i * 7, cx + W / 2, ty - 6 - i * 7); } let T = mob15.top; [[14, T.b.b, 0.3], [15, T.b, 0.12], [16, T.a, -0.2]].forEach(([i, B, q]) => { if (done15(i) && !used15(i)) { stroke(96, 76, 58); strokeWeight(1.3); line(cx + q * w, y + 12, cx + q * w, y + 34 + h * 0.06); hangBar15(B, cx + q * w, y + 34 + h * 0.06, k * 0.85, 0); } }); }
  if (A) sayTag(JOBS15[A[5]][0], cx - w * 0.33, ty - h * 0.29, AKAD); else if (!all) sayTag('待っている', cx - w * 0.33, ty - h * 0.29, DIMC); if (R) sayTag(R[6] ? '外れた分、やり直して…' : JOBS15[R[5]][0], cx + w * 0.33, ty - h * 0.2, TETSUD); else if (!all) sayTag('待っている', cx + w * 0.33, ty - h * 0.2, DIMC); if (all) sayTag('できあがり', cx - w * 0.33, ty - h * 0.29, OKC);
}
function used15(i) { return JOBS15.some((j, q) => j[3].includes(i) && done15(q)); }
function side15(x, y, w, h) {
  let m = measure15(work15); sheet(x, y, w, h, '流れ（' + fmtN(work15.T, 0) + ' 秒）'); laneChart(x + 14, y + 42, w - 30, h * 0.2, 80, work15.bars, Math.min(play15, 80)); let yy = y + 42 + h * 0.2 + 34; [['同時に動いている', m.both, [84, 150, 104]], ['人の手待ち', m.idle[0], AKA], ['ロボットの手待ち', m.idle[1], TETSU]].forEach((r, i) => { let Y = yy + i * 26; say(r[0], x + 16, Y, INK, 13); hbar(x + 142, Y - 11, w - 208, 12, r[1], r[2]); say(fmtN(r[1] * 100, 0) + ' %', x + w - 16, Y, INK, 13, RIGHT); }); let miss = work15.bars.filter((q) => q[6]).length; say('先回りの外れ ' + miss + ' 回', x + 16, yy + 80, miss ? AKAD : DIMC, 13);
  yy += 130; [['分担（ロボットの受け持ち）', knob15[0], 0, 1, fmtN(sumOf(work15.who), 0) + ' / 18'], ['先回り', knob15[1], 0, 1, fmtN(knob15[1] * 100, 0) + ' %'], ['間あい', knob15[2], 0, 2, fmtN(knob15[2], 1) + ' 秒']].forEach((r, i) => { let Y = yy + i * 50; if (i === sel15) { noStroke(); fill(244, 232, 206); rect(x + 8, Y - 32, w - 16, 46, 7); } drawKnob('k' + i, x + 20, Y, w - 40, r[1], r[2], r[3], r[0], r[4]); }); sayBox('赤い形 = 人、青い形 = ロボット、2 色 = 2 人とも動いていたとき。ひもの長さ = 間あい。どれが「よい」かは、つまみでは決まらない。', x + 16, yy + 136, w - 32, DIMC, 13);
}
function knock15(b) {                    // 木をたたくような短い音。人は低め、ロボットは高め
  if (!audioCtx || !soundOn) return; let l = Math.floor(b[5] / 2) % 5, f = [196, 220, 261.6, 293.7, 329.6][l] * (b[0] ? 2 : 1), t = audioCtx.currentTime + 0.01, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = b[0] ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + 0.55);
}
function mousePressed() { firstClick(); if (knobGrab()) { sel15 = +knobHeld.slice(1); autoOn = false; mouseDragged(); } else swing15 = Math.min(2.2, swing15 + 0.9); return false; }
function mouseDragged() { if (knobHeld) { let i = +knobHeld.slice(1), v = Math.round(knobValue(knobHeld) * 20) / 20; if (v !== knob15[i]) { knob15[i] = v; make15(); } } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (commonKey('duet-workshop', restart15)) return false; if (key === 'n' || key === 'N') { seed15++; make15(); autoOn = false; return false; }
  if (key === UP_ARROW) sel15 = (sel15 + 2) % 3; else if (key === DOWN_ARROW) sel15 = (sel15 + 1) % 3; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { let d = key === RIGHT_ARROW ? 1 : -1; knob15[sel15] = clampv(Math.round((knob15[sel15] + d * (sel15 === 2 ? 0.2 : 0.1)) * 100) / 100, 0, sel15 === 2 ? 2 : 1); make15(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. いちばん早くできるつまみは？ そのときのモビールは、いちばん好きな形？
// 2. 先回りを 100 % にすると、外れが出る。何 % くらいがちょうどよい？（N で何度か、ためす）
// 3. 間あいを 2 秒にすると、時間はのびる。でも、ひもが長くなって、作品はどう見える？
// 4. だれかと 2 人で、この工房に名前をつけよう。何を分けて、何をいっしょにする？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let K = [[0.5, 0.45, 0.4], [0, 0, 0], [1, 1, 2], [0.15, 0.8, 1.2], [0.85, 0.2, 0]], F = K.flatMap((k) => [1, 2, 3].map((s) => flow15(k, s))); check('18 の仕事を、どれも 1 回ずつ', F.every((f) => f.bars.length === 18 && new Set(f.bars.map((b) => b[5])).size === 18)); let use = JOBS15.map((_, i) => JOBS15.filter((j) => j[3].includes(i)).length); check('部品は、作った数だけ使う（最後の作品だけが 1 つのこる）', use.every((u, i) => u === (i === 17 ? 0 : 1)));
  check('できていない部品は、使わない', F.every((f) => f.bars.every((b) => JOBS15[b[5]][3].every((p) => b[1] >= f.en[p] - 1e-9)))); check('1 人は、同時に 1 つの仕事だけ', F.every((f) => f.bars.every((a) => f.bars.every((b) => a === b || a[0] !== b[0] || a[1] >= b[2] - 1e-9 || b[1] >= a[2] - 1e-9))));
  let walk = (b) => (b.leaf === undefined ? [b, ...walk(b.a), ...walk(b.b)] : []), M = F.map((f, i) => hang15(f, i, 0.5)); check('どの棒も、つるした所でつり合う', M.every((m) => walk(m.top).length === 4 && walk(m.top).every((b) => near(torque15(b), 0, 1e-9) && b.p > 0 && b.p < b.L))); check('いちばん上にかかる重さは、全部の部品の合計', M.every((m) => near(m.top.m, sumOf(m.leaf.map((l) => l.m)) + 4 * 0.15, 1e-9)));
  check('分担 0 なら全部人、1 なら全部ロボット。そのとき手わたしの待ちはない', sumOf(flow15([0, 0, 2], 1).who) === 0 && sumOf(flow15([1, 0, 2], 1).who) === 18 && near(flow15([0, 0, 2], 1).T, sumOf(JOBS15.map((j) => j[1]))) && near(flow15([1, 0, 2], 1).T, sumOf(JOBS15.map((j) => j[2])))); check('間あいが長いと、ひもは長くなり、時間は（平均で）のびる', hang15(F[0], 1, 1.5).s > hang15(F[0], 1, 0.2).s && meanOf(rangeN(12).map((s) => flow15([0.5, 0.4, 2], s).T)) > meanOf(rangeN(12).map((s) => flow15([0.5, 0.4, 0], s).T)) + 3); check('同じつまみと同じ木なら、同じ作品', intHash([flow15(K[0], 5).en]) === intHash([flow15(K[0], 5).en])); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 2 本の帯の時間表：bars = [[だれ 0 人 / 1 ロボット, 始め, 終わり, 名前], …]
function laneChart(x, y, w, h, T, bars, now, names) {   // T = 右はしの時刻（秒）、now = 今の時刻（なければ −1）
  let L = 58, W = w - L, bh = (h - 22) / 2; [names ? names[0] : '人', names ? names[1] : 'ロボット'].forEach((s, i) => { say(s, x, y + bh * (i + 0.5) + 5, i ? TETSUD : AKAD, 13); noStroke(); fill(238, 229, 212); rect(x + L, y + i * bh + 3, W, bh - 6, 4); });
  let gap = T <= 14 ? 2 : T <= 40 ? 5 : T <= 90 ? 10 : 20; for (let t = 0; t <= T + 1e-9; t += gap) { let X = x + L + (t / T) * W; stroke(...LINEC); strokeWeight(1); line(X, y, X, y + 2 * bh); say(String(t), X, y + 2 * bh + 15, DIMC, 12, CENTER); }
  for (let b of bars) { if (b[1] >= T) continue; let X = x + L + (b[1] / T) * W, Q = (Math.min(T, b[2]) - b[1]) / T * W; noStroke(); fill(...(b[4] || (b[0] ? TETSU : AKA))); rect(X, y + b[0] * bh + 5, Math.max(1.5, Q - 1), bh - 10, 3); if (b[3]) { textSize(12); if (textWidth(b[3]) < Q - 4) say(b[3], X + Q / 2, y + b[0] * bh + bh / 2 + 4, [255, 255, 255], 12, CENTER); } }
  if (now >= 0 && now <= T) { let X = x + L + (now / T) * W; stroke(...OUDOD); strokeWeight(2); line(X, y - 4, X, y + 2 * bh + 2); }
}
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? INK : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
