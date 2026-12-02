// ============================================
// 04 リズムを生む回路 ─ 中枢パターン生成器（CPG）：4 本の脚それぞれに「位相の振動子」θ_i を 1 つ。
// θ_i' = ω + K Σ_j sin(θ_j − θ_i − (ψ_j − ψ_i))。結合が、脚どうしの位相差を目標のずらし ψ にそろえる（蔵本モデルの形）
// ずらし ψ を変えるだけで「歩く」「速歩（対角の脚が一緒）」「駆ける」に切りかわる。位相が 0〜duty の間、足は地面に着いている
// 1 歩く 2 速歩 3 駆ける / ↑↓ 結合の強さ K / クリック 1 本の脚の位相をずらす / R ばらばらの位相から
// ============================================

const LIMB_COL = [[28, 84, 170], [198, 42, 38], [36, 128, 68], [214, 116, 16]];   // 左前・右前・左後・右後の色
let gaitI = 1, kCoup = 1.5, th4 = [0, 0, 0, 0], simT04 = 0, errHist = [], foot04 = [], settleT = -1, startT = 0, kickN = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(4); th4 = [0, 1, 2, 3].map(() => rnd() * 2 * Math.PI); simT04 = 0; errHist = []; foot04 = []; settleT = -1; startT = 0; kickN = 0; }
function omegaOf() { return 2 * Math.PI * GAIT_LIST[gaitI].hz; }

function draw() {
  gymFloor();
  let G = GAIT_LIST[gaitI];
  hudTitle('リズムを生む回路：結合した 4 つの位相の振動子（CPG）で、歩き方が切りかわる', '1 歩く　2 速歩　3 駆ける　↑↓ 結合の強さ K　クリック 1 本の脚の位相をずらす　R ばらばらの位相から');
  for (let k = 0; k < 4; k++) { th4 = cpgStep(th4, omegaOf(), kCoup, G.psi, 1 / 240); simT04 += 1 / 240; }
  let e = cpgErr(th4, G.psi); errHist.push(e); if (errHist.length > 600) errHist.shift();
  if (settleT < 0 && e < 0.1) settleT = simT04 - startT;
  foot04.push(th4.map((t) => inStance(t - 2 * Math.PI * 0, G.duty) ? 1 : 0)); if (foot04.length > 240) foot04.shift();
  // ---- 横から見た四つ足（左の脚は濃く、右の脚は薄く）
  let bx = 330, by = 300, sc = 1;
  stroke(...INK); strokeWeight(3); fill(...PANEL); rect(bx - 150, by - 40, 300, 50, 18);
  noStroke(); fill(...INK); circle(bx + 175, by - 45, 46);
  for (let i of [1, 3, 0, 2]) {           // 奥（右）の脚から描く
    let hipX = bx + (i < 2 ? 110 : -110), u = (((th4[i] / (2 * Math.PI)) % 1) + 1) % 1, st = u < G.duty;
    let s = st ? 0.5 - u / G.duty : -0.5 + (u - G.duty) / (1 - G.duty), lift = st ? 0 : Math.sin(Math.PI * (u - G.duty) / (1 - G.duty)) * 30;
    let fx = hipX + s * 90 * sc, fy = by + 120 - lift, kx = (hipX + fx) / 2 + (i < 2 ? -14 : 14), ky = by + 60 - lift / 2;
    stroke(...LIMB_COL[i], i % 2 ? 110 : 255); strokeWeight(i % 2 ? 6 : 8); line(hipX, by, kx, ky); line(kx, ky, fx, fy);
    noStroke(); fill(...(st ? LRED : LIMB_COL[i]), i % 2 ? 110 : 255); circle(fx, fy, 14);
  }
  stroke(...INK); strokeWeight(2); line(60, by + 127, 620, by + 127);
  note('いまの歩き方：' + G.name + '　リズム ' + G.hz + ' 歩/秒　着地の割合 ' + G.duty, 60, 150, INK, 16);
  // ---- 位相の円（4 つの振動子）
  let cx = 820, cy = 280, r = 120;
  stroke(...LINEC); strokeWeight(2); noFill(); circle(cx, cy, 2 * r);
  for (let i = 0; i < 4; i++) {            // 目標の位置（左前を基準に）
    let a = th4[0] + 2 * Math.PI * (G.psi[i] - G.psi[0]); stroke(...LIMB_COL[i]); strokeWeight(1); noFill(); circle(cx + r * Math.cos(a), cy - r * Math.sin(a), 30);
  }
  for (let i = 0; i < 4; i++) { let a = th4[i]; stroke(...LIMB_COL[i]); strokeWeight(2); line(cx, cy, cx + r * Math.cos(a), cy - r * Math.sin(a)); noStroke(); fill(...LIMB_COL[i]); circle(cx + r * Math.cos(a), cy - r * Math.sin(a), 18); }
  note('位相の円（点 = 今の位相、輪 = 目標のずらし）', 700, 140, INK, 14);
  for (let i = 0; i < 4; i++) note('● ' + LIMB_NAMES[i] + '　ψ = ' + G.psi[i], 1000, 210 + i * 24, LIMB_COL[i], 15);
  // ---- 足の着き方（ゲイト図）：横棒 = 足が地面に着いている時間
  let gx = 60, gy = 480, gw = 560;
  note('足の着き方（最近 4 秒、右が今）　棒 = 地面に着いている', gx, gy - 12, INK, 14);
  for (let i = 0; i < 4; i++) {
    note(LIMB_NAMES[i], gx, gy + 18 + i * 34, LIMB_COL[i], 14);
    for (let t = 0; t < foot04.length; t++) if (foot04[t][i]) { noStroke(); fill(...LIMB_COL[i]); rect(gx + 50 + (t / 240) * (gw - 50), gy + 4 + i * 34, (gw - 50) / 240 + 0.6, 22); }
  }
  // ---- 位相差のずれ
  let g = { x: 700, y: 480, w: 520, h: 200, x0: 0, x1: 600, y0: 0, y1: Math.PI };
  plotAxes(g, '時間（最近 10 秒）', '目標の位相差からのずれ（いちばん大きいもの、rad）', [], [0, 1, 2, 3]);
  drawCurve(g, errHist, CBLUE, 2); stroke(...LRED); strokeWeight(1); line(g.x, gY(g, 0.1), g.x + g.w, gY(g, 0.1));
  note('結合の強さ K = ' + kCoup + '　　ずれ ' + fmtN(e, 3) + ' rad　　' + (settleT >= 0 ? 0.1 + ' rad 未満にそろうまで ' + fmtN(settleT, 2) + ' 秒' : 'そろっていない'), 700, 730, settleT >= 0 ? CGREEN : CORNG, 15);
  drawSelfTest();
}
function mousePressed() { let i = kickN++ % 4; th4[i] += 2; settleT = -1; startT = simT04; }   // 1 本だけ位相をずらす（じゃま）
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { gaitI = +key - 1; settleT = -1; startT = simT04; }
  if (key === UP_ARROW) { kCoup = Math.min(6, Math.round((kCoup + 0.5) * 10) / 10); settleT = -1; startT = simT04; }
  if (key === DOWN_ARROW) { kCoup = Math.max(0, Math.round((kCoup - 0.5) * 10) / 10); settleT = -1; startT = simT04; }
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. K = 0 にすると？ それぞれ勝手に回るので、ずれはいつまでも減らない
// 2. K を大きくすると、そろうまでの秒数はどう変わる？ K を 2 倍にすると、だいたい半分？
// 3. 速歩のとき、左前と右後（対角）の脚はいつも一緒に着く。ゲイト図で確かめよう
// 4. ★ GAIT_LIST に「側対歩（pace）：同じ側の前と後ろが一緒」を足してみよう。ψ はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let trot = GAIT_LIST[1].psi, th = [0, 1, 2, 3], om = 2 * Math.PI * 1.6;
  for (let k = 0; k < 1000; k++) th = cpgStep(th, om, 1.5, trot, 0.01);
  check('速歩の結合で 10 秒：対角の脚（左前と右後、右前と左後）の位相がそろう（差 < 0.1 rad）', Math.abs(wrapPi(th[0] - th[3])) < 0.1 && Math.abs(wrapPi(th[1] - th[2])) < 0.1);
  check('そのとき、前の 2 本は半周ずれる（差 − π が 0.1 rad 未満）', Math.abs(wrapPi(th[0] - th[1] - Math.PI)) < 0.1);
  let t0 = [0.3, 1.1, 2.0, 5.0], t1 = t0.slice(); for (let k = 0; k < 50; k++) t1 = cpgStep(t1, om, 0, trot, 0.01);
  check('K = 0 なら、位相差は変わらない（50 刻み、誤差 < 1e-9）', [1, 2, 3].every((i) => near(t1[i] - t1[0], t0[i] - t0[0], 1e-9)));
  let t2 = t0.slice(); for (let k = 0; k < 50; k++) t2 = cpgStep(t2, om, 2, GAIT_LIST[0].psi, 0.01);
  check('結合は打ち消し合うので、4 つの位相の平均はちょうど ω t ずつ進む（50 刻み、誤差 < 1e-9）', near(meanOf(t2) - meanOf(t0), om * 0.5, 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 4 次のルンゲ–クッタ法：s' = f(s) を dt だけ進める（s は数の配列）
function rk4(f, s, dt) {
  let n = s.length, add = (a, b, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + h * b[i]; return o; };
  let k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  let o = new Array(n); for (let i = 0; i < n; i++) o[i] = s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- 中枢パターン生成器（CPG）：4 本の脚それぞれの位相の振動子 θ_i を結合する（蔵本モデルの形）
// θ_i' = ω + K Σ_j sin(θ_j − θ_i − (ψ_j − ψ_i))。ψ = 歩き方ごとの「ずらし」（1 周 = 1）。結合が位相差を ψ の差にそろえる
const LIMB_NAMES = ['左前', '右前', '左後', '右後'];
const GAIT_LIST = [                     // ★ 歩き方ごとの位相のずらし（左前, 右前, 左後, 右後）。1 周を 1 として
  { name: '歩く（walk）', psi: [0, 0.5, 0.75, 0.25], duty: 0.75, hz: 1.0 },
  { name: '速歩（trot）', psi: [0, 0.5, 0.5, 0], duty: 0.5, hz: 1.6 },
  { name: '駆ける（gallop）', psi: [0, 0.1, 0.6, 0.7], duty: 0.35, hz: 2.4 },
];
function cpgDeriv(th, om, K, psi) {
  let n = th.length, d = new Array(n);
  for (let i = 0; i < n; i++) { let s = om; for (let j = 0; j < n; j++) if (j !== i) s += K * Math.sin(th[j] - th[i] - 2 * Math.PI * (psi[j] - psi[i])); d[i] = s; }
  return d;
}
function cpgStep(th, om, K, psi, dt) { return rk4((q) => cpgDeriv(q, om, K, psi), th, dt); }
function cpgErr(th, psi) {             // 位相差のずれ（ラジアン）のいちばん大きいもの（左前を基準に）
  let e = 0; for (let i = 1; i < th.length; i++) e = Math.max(e, Math.abs(wrapPi(th[i] - th[0] - 2 * Math.PI * (psi[i] - psi[0]))));
  return e;
}
function inStance(th, duty) { let u = (((th / (2 * Math.PI)) % 1) + 1) % 1; return u < duty; }   // 位相の最初の duty の間、足が地面に着く
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
