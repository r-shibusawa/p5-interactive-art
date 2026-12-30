// ============================================
// 06 次の道具を先に出す ─ 人が今の道具を使っているあいだに、ロボットは次の道具を予想する。当たれば、待たずに手わたせる。
// 外れたら、しまってから取り直すので、頼まれてから動くよりおそい。どれくらい確からしければ、先に取りに行くとよい？
// 答え：確からしさ p ＞ しまう時間 ÷（取りに行く時間 + しまう時間）。ただし、p が正しいときだけ。
// 人の手順（どの道具の次に何を使うか）は、この教材で決めた合成のくせ。ロボットは、それを数えて覚える。
// 1〜3 人のくせ　← → 先に動く境目　↑↓ しまう時間　B 式の境目　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const TOOL06 = ['のこ', 'かんな', 'のみ', 'きり', 'つち', 'やすり'], K06 = 6;
const HABIT06 = [[0, 0.88, 0.04, 0.03, 0.03, 0.02], [0.04, 0, 0.62, 0.2, 0.04, 0.1], [0.05, 0.05, 0, 0.1, 0.72, 0.08], [0.1, 0.05, 0.1, 0, 0.45, 0.3], [0.1, 0.06, 0.3, 0.12, 0, 0.42], [0.34, 0.24, 0.12, 0.2, 0.1, 0]];   // ★ 行 = 今の道具、列 = 次の道具
const WHO06 = [['きまった手順', 0], ['ときどき寄り道', 0.45], ['気まぐれ', 1]], REACH06 = 2.4, GIVE06 = 0.5;   // ★ [名前, 気まぐれの混ぜ方]、取りに行く時間・手わたす時間（秒）
let kind06 = 0, cut06 = 0.2, back06 = 1.8, seen06 = [], cur06 = 0, run06 = null, log06 = [], clock06 = 0, turn06 = 0, sweep06 = null, stat06 = [0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { clock06 = 0; turn06 = 0; cut06 = 0.2; back06 = 1.8; pick06(0); }
function pick06(k) { kind06 = k; seedRng(66 + k); let M = habit06(WHO06[k][1]); seen06 = M.map((r) => r.map(() => 0)); let c = 0; for (let i = 0; i < 400; i++) { let n = draw06(M[c]); seen06[c][n]++; c = n; } cur06 = c; log06 = []; stat06 = [0, 0]; sweep06 = null; next06(); }

// ---- 模型：くせと「まったくの気まぐれ」（ほかの 5 つを同じ割合）を混ぜる
function habit06(u) { return HABIT06.map((r, i) => r.map((p, j) => (i === j ? 0 : (1 - u) * p + u / (K06 - 1)))); }
function draw06(row) { let u = rnd(); for (let j = 0; j < K06; j++) { u -= row[j]; if (u < 0) return j; } return row.reduce((b, p, j) => (p > row[b] ? j : b), 0); }
function guess06(cnt, c) { let r = cnt[c], s = sumOf(r) + (K06 - 1) * 0.5; return r.map((v, j) => (j === c ? 0 : (v + 0.5) / s)); }   // 数えた回数から見積もる確からしさ（0 回でも少し残す）
function edge06(reach, back) { return back / (reach + back); }     // 式の境目
function wait06(early, hit, back) { return GIVE06 + (early ? (hit ? 0 : back + REACH06) : REACH06); }   // 人が道具を待つ時間
function steady06(M) { let p = M.map(() => 1 / K06); for (let k = 0; k < 400; k++) { let q = p.map(() => 0); M.forEach((r, i) => r.forEach((v, j) => (q[j] += p[i] * v))); p = q; } return p; }   // 長く続けたとき、どの道具がどれだけ使われるか
function mean06(M, cut, back) { let w = steady06(M); return sumOf(M.map((r, i) => { let p = Math.max(...r); return w[i] * (GIVE06 + (p > cut ? (1 - p) * (back + REACH06) : REACH06)); })); }
function next06() { let M = habit06(WHO06[kind06][1]), g = guess06(seen06, cur06), top = argMax(g), n = draw06(M[cur06]), early = g[top] > cut06; run06 = { t: 0, use: rndRange(3, 5), g, top, n, early, hit: early && top === n, wait: wait06(early, top === n, back06) }; }

function draw() {
  let dt = frameSec(); clock06 += dt; if (autoOn) { let k = Math.floor(clock06 / 9) % 4; if (k !== turn06) { turn06 = k; cut06 = [0.2, edge06(REACH06, back06), 0.95, edge06(REACH06, back06)][k]; if (k === 0) pick06((kind06 + 1) % 3); } }
  let r = run06; r.t += dt * 1.8; if (r.t > r.use + r.wait + 0.4) { log06.push([r.early ? (r.hit ? 0 : 1) : 2, r.wait]); if (log06.length > 24) log06.shift(); stat06[0] += r.wait; stat06[1]++; seen06[cur06][r.n]++; cur06 = r.n; next06(); }
  let h = height - 130, b = [30, 82, width * 0.6, h]; woodBg(); hudTitle('次の道具を先に出す', '1〜3 人のくせ　← → 先に動く境目　↑↓ しまう時間　B 式の境目　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene06(b)); side06(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('人のくせと時間は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function toolMark06(i, x, y, s, col) {      // 6 つの道具の絵（(x, y) = まん中、s = 大きさ）
  let W = BUNAD, F = col || [138, 146, 154]; push(); translate(x, y); noStroke();
  if (i === 0) { fill(...F); triangle(-s * 0.42, -s * 0.08, s * 0.2, -s * 0.16, s * 0.2, s * 0.14); for (let k = 0; k < 6; k++) triangle(-s * 0.32 + k * s * 0.085, 0, -s * 0.24 + k * s * 0.085, 0, -s * 0.28 + k * s * 0.085, s * 0.13); fill(...W); rect(s * 0.16, -s * 0.16, s * 0.3, s * 0.15, s * 0.05); }
  if (i === 1) { fill(...W); rect(-s * 0.42, -s * 0.12, s * 0.84, s * 0.28, s * 0.04); fill(...F); quad(-s * 0.02, -s * 0.12, s * 0.12, -s * 0.12, s * 0.02, s * 0.2, -s * 0.06, s * 0.2); fill(140, 100, 60); rect(-s * 0.02, -s * 0.24, s * 0.14, s * 0.14, 3); }
  if (i === 2) { fill(...W); rect(-s * 0.07, -s * 0.42, s * 0.14, s * 0.36, s * 0.05); fill(...F); rect(-s * 0.055, -s * 0.06, s * 0.11, s * 0.36); triangle(-s * 0.055, s * 0.3, s * 0.055, s * 0.3, s * 0.055, s * 0.42); }
  if (i === 3) { fill(...W); rect(-s * 0.05, -s * 0.42, s * 0.1, s * 0.5, s * 0.04); fill(...F); triangle(-s * 0.04, s * 0.08, s * 0.04, s * 0.08, 0, s * 0.42); }
  if (i === 4) { fill(...W); rect(-s * 0.05, -s * 0.26, s * 0.1, s * 0.68, s * 0.03); fill(...F); rect(-s * 0.26, -s * 0.4, s * 0.52, s * 0.2, s * 0.03); }
  if (i === 5) { fill(...F); rect(-s * 0.075, -s * 0.42, s * 0.15, s * 0.54, 2); stroke(110, 118, 126); strokeWeight(1); for (let k = 0; k < 7; k++) line(-s * 0.07, -s * 0.38 + k * s * 0.07, s * 0.07, -s * 0.34 + k * s * 0.07); noStroke(); fill(...W); rect(-s * 0.055, s * 0.12, s * 0.11, s * 0.3, s * 0.05); } pop();
}
function scene06(b) {
  let [x, y, w, h] = b, fy = y + h * 0.88, ty = y + h * 0.68, r = run06; wallBg(b, fy); noStroke(); fill(206, 178, 138); rect(x + w * 0.05, y + 34, w * 0.9, h * 0.33, 6); fill(160, 126, 86, 110); for (let i = 0; i < 30; i++) for (let j = 0; j < 6; j++) ellipse(x + w * 0.05 + 16 + i * ((w * 0.9 - 32) / 29), y + 48 + j * ((h * 0.33 - 28) / 5), 3, 3);
  let sp = (i) => [x + w * (0.13 + 0.148 * i), y + 34 + h * 0.13], s = Math.min(76, w * 0.11), asked = r.t > r.use, ans = r.use + r.wait, hx = x + w * 0.52, hy = ty - 54, home = [x + w * 0.62, ty - 90], pos = home, carry = -1, mx = (a, c, u) => [a[0] + (c[0] - a[0]) * smooth01(u), a[1] + (c[1] - a[1]) * smooth01(u)];
  if (r.early) { let R = REACH06, a = r.t, P = sp(r.top); if (a < R / 2) pos = mx(home, P, a / (R / 2)); else if (a < R) { pos = mx(P, home, a / (R / 2) - 1); carry = r.top; } else if (!asked) { carry = r.top; } else if (r.hit) { pos = mx(home, [hx, hy], (a - r.use) / GIVE06); carry = r.top; } else { let q = a - r.use, Q = sp(r.n); if (q < back06) { pos = mx(home, P, q / back06); carry = r.top; } else if (q < back06 + R / 2) pos = mx(P, Q, (q - back06) / (R / 2)); else { pos = mx(Q, [hx, hy], (q - back06 - R / 2) / (R / 2 + GIVE06)); carry = r.n; } } } else if (asked) { let q = r.t - r.use, Q = sp(r.n), R = REACH06; if (q < R / 2) pos = mx(home, Q, q / (R / 2)); else { pos = mx(Q, [hx, hy], (q - R / 2) / (R / 2 + GIVE06)); carry = r.n; } }
  let got = r.t >= ans; TOOL06.forEach((n, i) => { let P = sp(i), g = r.g[i]; noStroke(); fill(...OUDO, 30 + 190 * g); ellipse(P[0], P[1], s * (0.9 + 0.5 * g), s * (0.9 + 0.5 * g)); let away = (i === cur06 && !got) || i === carry || (got && i === r.n); if (!away) toolMark06(i, P[0], P[1], s); else { noStroke(); fill(160, 126, 86, 150); ellipse(P[0], P[1] - s * 0.3, 8, 8); } say(n, P[0], P[1] + s * 0.66, INK, 13, CENTER); say(i === cur06 ? '使用中' : fmtN(g * 100, 0) + ' %', P[0], P[1] + s * 0.66 + 18, i === r.top ? OUDOD : DIMC, 13, CENTER); });
  noStroke(); fill(150, 112, 74); rect(x + w * 0.2, ty, 16, fy - ty); rect(x + w * 0.56, ty, 16, fy - ty); plank(x + w * 0.16, ty, w * 0.46, 16, BUNAL); plank(x + w * 0.25, ty - 24, w * 0.2, 24, BUNA); let wk = asked ? 0 : Math.sin(clock06 * 9) * 16, gx = asked ? hx - 6 : x + w * 0.36 + wk, gy = asked ? hy + 8 : ty - 44; personSide(x + w * 0.13, fy, h * 0.5, gx, gy, 1, asked ? 0.05 : 0.22); if (!asked || r.t < r.use + 0.1) toolMark06(cur06, gx + 8, gy + 4, s * 0.8); if (got) toolMark06(r.n, gx + 8, gy, s * 0.8);
  if (carry >= 0 && !got) toolMark06(carry, pos[0], pos[1] + 18, s * 0.85); robotSide(x + w * 0.84, fy, h * 0.52, pos[0], pos[1], -1, 1); if (asked && !got) sayTag('「' + TOOL06[r.n] + '」ちょうだい', x + w * 0.17, y + h * 0.42, AKAD); if (r.early && r.t < r.use) sayTag('次は' + TOOL06[r.top] + '？', x + w * 0.84, y + h * 0.5, TETSUD); else if (!r.early && !asked) sayTag('頼まれるまで待とう', x + w * 0.84, y + h * 0.5, TETSUD); else if (r.early && asked && !r.hit && !got) sayTag('ちがった。取りかえる', x + w * 0.84, y + h * 0.5, OUDOD);
  drawChips(WHO06.map((q) => q[0]), kind06, x + 14, y + h - 40);
}
function side06(x, y, w, h) {
  let M = habit06(WHO06[kind06][1]), e = edge06(REACH06, back06); sheet(x, y, w, h, '境目を動かすと、人の待ち時間は'); let g = { x: x + 46, y: y + 56, w: w - 66, h: h * 0.27, x0: 0, x1: 1, y0: 0, y1: 5 }, xs = rangeN(201).map((i) => i / 200), key06 = kind06 + '/' + back06.toFixed(2); if (!sweep06 || sweep06.k !== key06) sweep06 = { k: key06, v: xs.map((c) => mean06(M, c, back06)) };
  plotAxes(g, '先に動く境目（これより確かなら、取りに行く）', '平均の待ち（秒）', [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3, 4, 5]); dashLine(gX(g, e), g.y, gX(g, e), g.y + g.h, OUDO, 3); drawCurve(g, sweep06.v, TETSU, 3.5, xs); noStroke(); fill(...AKA); ellipse(gX(g, cut06), gY(g, mean06(M, cut06, back06)), 13, 13); say('式の境目 ' + fmtN(e), gX(g, e) + 6, g.y + 18, OUDOD, 13);
  let yy = g.y + g.h + 58; say('最近の道具わたし', x + 16, yy, INK, 14); log06.forEach((q, i) => { noStroke(); fill(...[[84, 150, 104], OUDO, [168, 184, 198]][q[0]]); let W = (w - 34) / 24, H = 8 + q[1] * 7; rect(x + 16 + i * W, yy + 56 - H, W - 3, H, 2); }); [['先回り、当たり', [84, 150, 104]], ['外れ', OUDO], ['頼まれてから', [168, 184, 198]]].forEach((q, i) => { let X = x + 16 + [0, 118, 172][i]; noStroke(); fill(...q[1]); rect(X, yy + 66, 11, 11, 2); say(q[0], X + 16, yy + 76, DIMC, 12); });
  yy += 104; say('ここまでの平均の待ち', x + 16, yy, INK, 14); say(stat06[1] ? fmtN(stat06[0] / stat06[1], 1) + ' 秒' : '—', x + w - 16, yy, INK, 15, RIGHT); yy += 42; drawKnob('cut', x + 20, yy, w - 40, cut06, 0, 1, '先に動く境目', fmtN(cut06)); drawKnob('back', x + 20, yy + 48, w - 40, back06, 0.2, 6, '外れたとき、しまう時間', fmtN(back06, 1) + ' 秒');
}
function mousePressed() { let c = chipHit(); if (c >= 0) { pick06(c); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'cut') cut06 = knobValue('cut'); if (knobHeld === 'back') back06 = knobValue('back'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('anticipation', restart06)) return false; if (key >= '1' && key <= '3') { pick06(+key - 1); autoOn = false; return false; }
  if (key === RIGHT_ARROW) cut06 = Math.min(1, cut06 + 0.05); else if (key === LEFT_ARROW) cut06 = Math.max(0, cut06 - 0.05); else if (key === UP_ARROW) back06 = Math.min(6, back06 + 0.4); else if (key === DOWN_ARROW) back06 = Math.max(0.2, back06 - 0.4); else if (key === 'b' || key === 'B') cut06 = edge06(REACH06, back06); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 境目 0（いつも先回り）と 1（いつも頼まれてから）。3 人それぞれ、どちらが待ち時間が短い？
// 2. しまう時間を長くすると、式の境目はどちらへ動く？
// 3. 線が階段になるのはなぜ？（道具は 6 つしかない）
// 4. 当たっていても、先に出されると困るのはどんなとき？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let Ms = WHO06.map((w) => habit06(w[1])); check('次の道具の確からしさは、足すと 1', Ms.every((M) => M.every((r, i) => near(sumOf(r), 1) && r[i] === 0))); let bs = [0.4, 1.8, 5];
  check('式の境目では、先回りしても、しなくても同じ', bs.every((b) => { let e = edge06(REACH06, b); return near(GIVE06 + (1 - e) * (b + REACH06), GIVE06 + REACH06, 1e-9); })); check('式の境目が、どのくせでも、いちばん待たない', Ms.every((M) => bs.every((b) => rangeN(101).every((i) => mean06(M, edge06(REACH06, b), b) <= mean06(M, i / 100, b) + 1e-9)))); check('しまう時間が長いほど、境目は高い', edge06(REACH06, 0.4) < edge06(REACH06, 1.8) && edge06(REACH06, 1.8) < edge06(REACH06, 5));
  rngPush(6); let sim = (M, cut, b) => { let c = 0, s = 0, N = 12000; for (let i = 0; i < N; i++) { let t = argMax(M[c]), n = draw06(M[c]), e = M[c][t] > cut; s += wait06(e, t === n, b); c = n; } return s / N; }; check('くじで 1 万 2 千回ためすと、計算した平均と合う', Ms.every((M) => [0, 0.43, 1].every((c) => Math.abs(sim(M, c, 1.8) - mean06(M, c, 1.8)) < 0.08)));
  let cnt = Ms[0].map((r) => r.map(() => 0)), c = 0; for (let i = 0; i < 20000; i++) { let n = draw06(Ms[0][c]); cnt[c][n]++; c = n; } check('数えて覚えると、本当のくせに近づく', Ms[0].every((r, i) => guess06(cnt, i).every((p, j) => Math.abs(p - r[j]) < 0.05))); rngPop(); check('気まぐれな人には、先回りしないほうがよい', mean06(Ms[2], 0, 1.8) > mean06(Ms[2], 1, 1.8) && mean06(Ms[0], 0.43, 1.8) < mean06(Ms[0], 1, 1.8) - 0.5); reportSelfTest();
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
