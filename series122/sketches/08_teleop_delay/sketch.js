// ============================================
// 08 遅れのある遠隔操作 ─ 遠い部屋のロボットの手を、画面を見て動かす。画面に見えるのは、いつも少し前の姿（往復の遅れ T 秒）。
// 見たままを追いかけつづけると、行きすぎてゆれる。ずれに比例して動かす強さを k とすると、k × T が π/2（約 1.57）をこえると、ゆれが育つ。
// 人は自然に「少し動かして、画面が落ちつくのを待つ」やり方に変える。ゆれないが、時間がかかる。もう 1 つの道：送った命令から「今の姿」を計算して重ねる。
// 遅れは行きと帰りをまとめて 1 つにした。操作する人は合成で、この教材で決めた模型。きざみ 1/200 秒（命令はきざみの間は一定なので、式どおりに進む）。
// 1〜3 やり方　← → 遅れ　↑↓ 動かす強さ k　M 計算の模型をずらす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const WAY08 = ['追いかけつづける', '動かして待つ', '先の姿を重ねる'], DT08 = 1 / 200, TOP08 = 0.5, HIT08 = 0.02;   // きざみ（秒）、いちばん速い手の動き（m/秒）、入ったとみなすずれ（m）
const PEG08 = [[0.18, 0.25], [0.82, 0.18], [0.3, 0.62], [0.86, 0.6], [0.55, 0.36]];   // ★ 木の輪をかける棒の場所（m）
let way08 = 0, late08 = 1, gain08 = 1.6, wrong08 = 1, op08 = null, goal08 = 0, clock08 = 0, turn08 = 0, left08 = 0, trail08 = [], took08 = [], rings08 = [0, 0, 0, 0, 0], curve08 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { clock08 = 0; turn08 = 0; way08 = 0; late08 = 1; gain08 = 1.6; wrong08 = 1; fresh08(); }
function fresh08() { goal08 = 0; seedRng(88); op08 = newOp08([0.5, 0.42], late08); trail08 = []; took08 = []; rings08 = [0, 0, 0, 0, 0]; left08 = 0; curve08 = null; }

// ---- 遠くの手 p と、T 秒ぶんの昔の姿・命令
function newOp08(p, T) { let n = Math.max(1, Math.round(T / DT08)); return { p: p.slice(), n, i: 0, old: rangeN(n).map(() => p.slice()), cmd: rangeN(n).map(() => [0, 0]), sum: [0, 0], see: p.slice(), ghost: p.slice(), plan: null, wait: T + 0.3, t: 0, calm: 0, moves: 0 }; }
function step08(o, g, way, k, wrong) {   // wrong = 本当の動き ÷ 計算の模型の動き（1 なら模型どおり）
  o.see = o.old[o.i]; for (let a of [0, 1]) o.ghost[a] = o.see[a] + o.sum[a]; let u = [0, 0], T = o.n * DT08;   // ghost = 見えている姿 + まだ画面に出ていない命令ぜんぶ
  if (way === 1) { if (o.plan) { let d = Math.min(DT08, o.plan.left); u = o.plan.v.map((v) => (v * d) / DT08); o.plan.left -= DT08; if (o.plan.left <= 1e-9) { o.plan = null; o.wait = 0; } } else { o.wait += DT08; if (o.wait > T + 0.5) { let d = [g[0] - o.see[0], g[1] - o.see[1]], L = Math.hypot(d[0], d[1]); if (L > HIT08 * 0.7) { let miss = 1 + 0.18 * randn(), tm = Math.max(0.15, (L / TOP08) * 1.25); o.plan = { v: d.map((v) => (v * miss) / tm), left: tm }; o.moves++; } } } }
  else { let s = way === 2 ? o.ghost : o.see, L = 0; u = [k * (g[0] - s[0]), k * (g[1] - s[1])]; L = Math.hypot(u[0], u[1]); if (L > TOP08) u = u.map((v) => (v * TOP08) / L); }
  o.old[o.i] = o.p.slice(); for (let a of [0, 1]) { o.sum[a] += (u[a] - o.cmd[o.i][a]) * DT08; o.p[a] += wrong * u[a] * DT08; } o.cmd[o.i] = u; o.i = (o.i + 1) % o.n; o.t += DT08; o.calm = Math.hypot(g[0] - o.p[0], g[1] - o.p[1]) < HIT08 ? o.calm + DT08 : 0; return u;
}
function time08(way, T, k, wrong) {      // 0.5 m 先に入って、0.4 秒とどまるまでの時間（20 秒で打ち切り）
  let s = 0, N = way === 1 ? 4 : 1; rngPush(801); for (let q = 0; q < N; q++) { let o = newOp08([0, 0], T), g = [0.4, 0.3]; while (o.t < 20 && o.calm < 0.4) step08(o, g, way, k, wrong); s += o.t; } rngPop(); return s / N;
}

function draw() {
  let dt = frameSec(); clock08 += dt; if (autoOn) { let k = Math.floor(clock08 / 14) % 3; if (k !== turn08) { turn08 = k; way08 = k; fresh08(); } } left08 += dt; let n = 0;
  while (left08 >= DT08 && n++ < 40) { left08 -= DT08; step08(op08, PEG08[goal08], way08, gain08, wrong08); if (n % 3 === 0) { trail08.push(op08.p.slice()); if (trail08.length > 500) trail08.shift(); } if (op08.calm > 0.4) { took08.push(op08.t); if (took08.length > 5) took08.shift(); rings08[goal08] = (rings08[goal08] % 3) + 1; goal08 = (goal08 + 1) % PEG08.length; op08.t = 0; op08.calm = 0; } }
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('遅れのある遠隔操作', '1〜3 やり方　← → 遅れ　↑↓ 動かす強さ k　M 計算の模型をずらす　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene08(b)); side08(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('操作する人のやり方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function claw08(x, y, s, c, a) { let d = drawingContext; d.save(); d.globalAlpha = a; noFill(); stroke(...c); strokeWeight(s * 0.16); strokeCap(ROUND); arc(x, y, s, s, 0.6, 2 * Math.PI - 0.6); noStroke(); fill(...c); ellipse(x - s * 0.5, y, s * 0.36, s * 0.36); d.restore(); }
function room08(b) { let v = fitView([b[0] + 16, b[1] + 40, b[2] - 32, b[3] - 96], 1.5, 1.24); return { k: v.k, x: v.x + 0.23 * v.k, y: v.y + 0.22 * v.k }; }   // 棒のまわりに、行きすぎてもよい広さを取る
function scene08(b) {
  let [x, y, w, h] = b, o = op08, v = room08(b), g = PEG08[goal08], P = (p) => [mX(v, p[0]), mY(v, p[1])]; noStroke(); fill(44, 54, 66); rect(...b); fill(236, 216, 184); rect(mX(v, -0.23), mY(v, -0.22), 1.5 * v.k, 1.24 * v.k, 8); stroke(214, 188, 148); strokeWeight(1); for (let i = -2; i < 13; i++) { line(mX(v, i / 10), mY(v, -0.22), mX(v, i / 10), mY(v, 1.02)); if (i < 11) line(mX(v, -0.23), mY(v, i / 10), mX(v, 1.27), mY(v, i / 10)); }
  PEG08.forEach((p, i) => { let [X, Y] = P(p); if (i === goal08) { noStroke(); fill(...OUDO, 90 + 50 * Math.sin(clock08 * 4)); ellipse(X, Y, 74, 74); } for (let r = 0; r < rings08[i]; r++) { noFill(); stroke(...[[190, 120, 70], [222, 160, 96], [150, 96, 60]][r]); strokeWeight(6); ellipse(X, Y, 44 - r * 11, 44 - r * 11); } noStroke(); fill(...BUNAD); ellipse(X, Y, 14, 14); fill(120, 84, 50); ellipse(X, Y, 6, 6); });
  stroke(...TETSU, 120); strokeWeight(2.5); polyline(trail08.map(P)); let real = P(o.p), old = P(o.see), gh = P(o.ghost); stroke(...TETSU, 200); strokeWeight(9); line(real[0] - 22, real[1], Math.min(real[0] - 22, mX(v, -0.23)), real[1]); claw08(real[0], real[1], 44, TETSUD, 1); if (way08 === 2) { drawingContext.setLineDash([5, 5]); noFill(); stroke(...OUDO); strokeWeight(3); ellipse(gh[0], gh[1], 58, 58); drawingContext.setLineDash([]); }
  claw08(old[0], old[1], 44, AKA, 0.55); let far = Math.hypot(real[0] - old[0], real[1] - old[1]); if (far > 34) { sayTag('本当の今', real[0], real[1] - 24, TETSUD); sayTag('画面に見える姿', old[0], old[1] + 62, AKAD); }
  say('遠い部屋（上から）', x + 18, y + 28, CHALK, 14); let kt = gain08 * o.n * DT08; if (way08 === 1) say(o.plan ? '動かしている' : '画面が落ちつくのを待っている', x + w - 18, y + 28, o.plan ? [255, 214, 130] : CHALK, 14, RIGHT); else say(way08 === 2 ? '計算した「今の姿」を見て動かす' : kt > Math.PI / 2 ? 'k × T = ' + fmtN(kt) + ' ＞ 1.57　ゆれが育つ' : 'k × T = ' + fmtN(kt) + ' ＜ 1.57', x + w - 18, y + 28, way08 === 0 && kt > Math.PI / 2 ? [255, 160, 130] : CHALK, 14, RIGHT); drawChips(WAY08, way08, x + 16, y + h - 42);
}
function side08(x, y, w, h) {
  sheet(x, y, w, h, '0.5 m 先に入れるまでの時間'); let g = { x: x + 46, y: y + 56, w: w - 66, h: h * 0.33, x0: 0, x1: 1.6, y0: 0, y1: 20 }, Ts = rangeN(17).map((i) => 0.1 * i), key8 = gain08.toFixed(2) + wrong08; if (!curve08 || curve08.k !== key8) curve08 = { k: key8, v: [0, 1, 2].map((q) => Ts.map((T) => time08(q, Math.max(DT08, T), gain08, wrong08))) }; plotAxes(g, '往復の遅れ T（秒）', '時間（秒）', [0, 0.4, 0.8, 1.2, 1.6], [0, 5, 10, 15, 20]);
  let C = [AKA, INK, OUDO]; let lim = Math.PI / 2 / gain08; if (lim < 1.6) { dashLine(gX(g, lim), g.y, gX(g, lim), g.y + g.h, AKA, 1.5); say('k T = π/2', gX(g, lim) + 5, g.y + g.h - 8, AKAD, 12); } [0, 1, 2].forEach((q) => drawCurve(g, curve08.v[q], C[q], q === way08 ? 4 : 2, Ts)); noStroke(); fill(...C[way08]); ellipse(gX(g, late08), gY(g, time08x()), 13, 13); legend(x + 18, g.y + g.h + 52, WAY08.map((s, i) => [C[i], s])); say('20 秒は打ち切り', x + w - 16, g.y + g.h + 56, DIMC, 12, RIGHT);
  let yy = g.y + g.h + 126; say('1 本にかかった時間（最近）', x + 16, yy, INK, 14); say(took08.length ? fmtN(meanOf(took08), 1) + ' 秒' : '—', x + w - 16, yy, INK, 15, RIGHT); yy += 44; drawKnob('late', x + 20, yy, w - 40, late08, 0, 1.6, '往復の遅れ T', fmtN(late08, 1) + ' 秒'); drawKnob('gain', x + 20, yy + 48, w - 40, gain08, 0.4, 4, '動かす強さ k', fmtN(gain08, 1) + ' /秒'); say(wrong08 === 1 ? '計算の模型：本物とぴったり' : '計算の模型：本物は 35 % 大きく動く', x + 16, yy + 82, wrong08 === 1 ? DIMC : AKAD, 13);
}
function time08x() { let i = clampv(late08 / 0.1, 0, 16), a = Math.floor(i), c = curve08.v[way08]; return c[a] + (c[Math.min(16, a + 1)] - c[a]) * (i - a); }
function setLate08(v) { late08 = clampv(Math.round(v * 10) / 10, 0, 1.6); let g = goal08, p = op08.p; op08 = newOp08(p, late08); goal08 = g; took08 = []; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way08 = c; fresh08(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'late') { let v = Math.round(knobValue('late') * 10) / 10; if (v !== late08) setLate08(v); } if (knobHeld === 'gain') gain08 = Math.round(knobValue('gain') * 10) / 10; return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('teleop-delay', restart08)) return false; if (key >= '1' && key <= '3') { way08 = +key - 1; fresh08(); autoOn = false; return false; } if (key === 'm' || key === 'M') { wrong08 = wrong08 === 1 ? 1.35 : 1; fresh08(); autoOn = false; return false; }
  if (key === RIGHT_ARROW) setLate08(late08 + 0.1); else if (key === LEFT_ARROW) setLate08(late08 - 0.1); else if (key === UP_ARROW) gain08 = Math.min(4, gain08 + 0.2); else if (key === DOWN_ARROW) gain08 = Math.max(0.4, gain08 - 0.2); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1（追いかけつづける）で、遅れを 0.1 秒ずつふやそう。急に入らなくなるのは何秒？ k を下げると？
// 2. 遅れがどれだけ小さければ、「動かして待つ」より「追いかけつづける」が早い？
// 3. M で計算の模型をずらすと、3 の黄色い輪と本物は、どうずれる？
// 4. 月は往復で 2.6 秒くらい。火星は何分もかかる。遠いほど、何を任せるしかない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ring = (way, kt, k, wrong) => { let T = kt / k, o = newOp08([0.02, 0.01], T), a = 0, c = 0, N = Math.round((26 * T) / DT08); for (let i = 0; i < N; i++) { step08(o, [0, 0], way, k, wrong); let r = Math.hypot(o.p[0], o.p[1]); if (i > N * 0.25 && i < N * 0.45) a = Math.max(a, r); if (i > N * 0.8) c = Math.max(c, r); } return c / Math.max(1e-300, a); };
  check('k × T が 1.35 なら、ゆれは消える', [0.8, 1.6, 3].every((k) => ring(0, 1.35, k, 1) < 0.8)); check('k × T が 1.8 なら、ゆれが育つ', [0.8, 1.6, 3].every((k) => ring(0, 1.8, k, 1) > 1.2)); check('先の姿を見れば、k × T が大きくても落ちつく', [1.8, 3, 5].every((kt) => ring(2, kt, 1.6, 1) < 0.8));
  let o = newOp08([0.2, 0.3], 0.7), e = 0, o2 = newOp08([0.2, 0.3], 0.7), e2 = 0; for (let i = 0; i < 1500; i++) { let g = PEG08[Math.floor(i / 300) % 5]; let p = o.p.slice(); step08(o, g, 2, 2, 1); e = Math.max(e, Math.hypot(o.ghost[0] - p[0], o.ghost[1] - p[1])); p = o2.p.slice(); step08(o2, g, 2, 2, 1.35); e2 = Math.max(e2, Math.hypot(o2.ghost[0] - p[0], o2.ghost[1] - p[1])); } check('模型がぴったりなら、計算した姿は本当の今と同じ（ずれ 0）', e < 1e-9); check('模型がずれていると、計算した姿もずれる', e2 > 0.02);
  let A = [0.2, 0.6, 1, 1.4].map((T) => time08(1, T, 1.6, 1)); check('動かして待つ：遅れがのびるほど、時間がのびる（ゆれはしない）', A.every((v, i) => v < 20 && (!i || v > A[i - 1]))); check('遅れが小さいと追いかけるほうが早く、大きいと入らない', time08(0, 0.2, 1.6, 1) < time08(1, 0.2, 1.6, 1) && time08(0, 1.4, 1.6, 1) >= 20); check('見えている姿は、ちょうど T 秒前の本物', (() => { let q = newOp08([0, 0], 0.5), H = []; for (let i = 0; i < 400; i++) { H.push(q.p.slice()); step08(q, [0.5, 0.2], 0, 1, 1); if (i >= 100 && Math.hypot(q.see[0] - H[i - 100][0], q.see[1] - H[i - 100][1]) > 1e-12) return false; } return true; })()); reportSelfTest();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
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
// ---- 上から見る床：v = { x, y, k }。(x, y) = 床の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 床（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function personTop(x, y, th, s, col) {   // 人を上から：肩（エプロンの赤）と頭。明るい三角が前。s = 肩はば（画素）
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); ellipse(4, 5, s * 0.62, s * 1.06); fill(...(col || AKA)); ellipse(0, 0, s * 0.56, s); fill(86, 62, 50); ellipse(0, 0, s * 0.46, s * 0.44); fill(255, 238, 212); triangle(s * 0.42, 0, s * 0.2, -s * 0.12, s * 0.2, s * 0.12); pop();
}
function robotTop(x, y, th, s, lit) {    // ロボットを上から：四角い台と、前の灯り
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); rect(-s * 0.42, -s * 0.42, s, s, s * 0.16); fill(...TETSUD); rect(-s * 0.5, -s * 0.5, s, s, s * 0.16); fill(...TETSU); rect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.12); fill(...TETSUL); ellipse(0, 0, s * 0.42, s * 0.42); fill(...(lit === 0 ? [120, 130, 140] : OUDO)); rect(s * 0.28, -s * 0.2, s * 0.12, s * 0.4, 3); pop();
}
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
