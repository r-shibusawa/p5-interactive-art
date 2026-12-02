// ============================================
// 10 体がちがうロボットで共有 ─ 腕 A（関節 2 つ）のお手本だけで方策を学び、腕 B（関節 3 つ、長さもちがう）にも使う。
// 上の段：方策の出力を「手先をどちらへ動かすか」（手先の空間）にしておき、各ロボットが自分のヤコビアンで関節の動きに直す → 両方とも届く。
// 下の段：方策の出力を「関節をどう回すか」にすると、A ではうまくいっても、関節の数も長さもちがう B ではうまく移らない
// クリック 目標を置く / スペース 次の目標 / R 腕を最初の姿勢に戻す / T 学習をやり直す
// ============================================

const LINKS_A = [0.5, 0.42];             // ★ 腕 A の長さ（関節 2 つ）
const LINKS_B = [0.34, 0.3, 0.28];       // ★ 腕 B の長さ（関節 3 つ）
const DAMP = 0.05;                       // ★ ヤコビアンで直すときの「ダンピング」（特異姿勢で暴れない）
const VSTEP = 0.015;                     // ★ 1 コマで手先が動ける距離
const GOALS10 = [[0.45, 0.5], [-0.5, 0.4], [0.15, 0.78], [-0.2, 0.3], [0.65, 0.15]];   // ★ 順番に出す目標（根元からの位置）
let netEE = null, netJ = null, dataEE = null, dataJ = null, it10 = 0, arms10 = null, goal10 = [0.45, 0.5], gIdx = 0, gTimer = 0, lossE = [], lossJ = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeData10(3); initNets10(4); resetArms();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fk(L, q) {                     // 順運動学：根元 (0, 0) から、関節の点の列（最後が手先）
  let pts = [[0, 0]], a = 0, x = 0, y = 0;
  for (let i = 0; i < L.length; i++) { a += q[i]; x += L[i] * Math.cos(a); y += L[i] * Math.sin(a); pts.push([x, y]); }
  return pts;
}
function jac(L, q) {                    // ヤコビアン（2 × 関節の数）：手先の速さ = J × 関節の速さ
  let n = L.length, th = [], a = 0; for (let i = 0; i < n; i++) { a += q[i]; th.push(a); }
  let J = [new Array(n).fill(0), new Array(n).fill(0)];
  for (let j = 0; j < n; j++) for (let i = j; i < n; i++) { J[0][j] -= L[i] * Math.sin(th[i]); J[1][j] += L[i] * Math.cos(th[i]); }
  return J;
}
function dls(J, v) {                    // ダンピングつき最小二乗：dq = Jᵀ (J Jᵀ + λ² I)⁻¹ v
  let n = J[0].length, a = DAMP * DAMP, b = 0, d = DAMP * DAMP;
  for (let k = 0; k < n; k++) { a += J[0][k] * J[0][k]; b += J[0][k] * J[1][k]; d += J[1][k] * J[1][k]; }
  let det = a * d - b * b, u0 = (d * v[0] - b * v[1]) / det, u1 = (-b * v[0] + a * v[1]) / det;
  return J[0].map((_, k) => J[0][k] * u0 + J[1][k] * u1);
}
function expertV(ee, g) { let dx = g[0] - ee[0], dy = g[1] - ee[1], L = Math.hypot(dx, dy); return L > VSTEP ? [dx / L * VSTEP, dy / L * VSTEP] : [dx, dy]; }   // お手本：まっすぐ目標へ
function makeData10(sd) {               // 腕 A を動かしたお手本から 2 種類のデータを作る
  seedRng(sd); dataEE = { x: [], y: [] }; dataJ = { x: [], y: [] };
  for (let e = 0; e < 300; e++) {
    let q = [rndRange(-0.3, 2.6), rndRange(0.3, 2.4)], g = randGoal();
    for (let t = 0; t < 30; t++) {
      let ee = fk(LINKS_A, q)[2], v = expertV(ee, g), dq = dls(jac(LINKS_A, q), v);
      dataEE.x.push([(g[0] - ee[0]) * 3, (g[1] - ee[1]) * 3]); dataEE.y.push([v[0] / VSTEP, v[1] / VSTEP]);   // 手先の空間：目標までの差 → 手先の速さ
      dataJ.x.push([q[0] - 1.2, q[1] - 1.2, g[0] * 2, g[1] * 2]); dataJ.y.push([dq[0] / VSTEP, dq[1] / VSTEP]); // 関節の空間：関節の角度と目標 → 関節の速さ
      q = q.map((v2, i) => v2 + dq[i]);
    }
  }
}
function randGoal() { let r = rndRange(0.25, 0.85), a = rndRange(0.1, Math.PI - 0.1); return [r * Math.cos(a), r * Math.sin(a)]; }
function initNets10(sd) { seedRng(sd); netEE = mlpNew([2, 16, 16, 2]); netJ = mlpNew([4, 32, 32, 2]); it10 = 0; lossE = []; lossJ = []; }
function train10(k) {
  for (let s = 0; s < k; s++) { seedRng(777 + it10); let i1 = [], i2 = []; for (let b = 0; b < 32; b++) { i1.push(rndInt(dataEE.x.length)); i2.push(rndInt(dataJ.x.length)); }
    mlpTrain(netEE, dataEE.x, dataEE.y, i1, 0.005); mlpTrain(netJ, dataJ.x, dataJ.y, i2, 0.005); it10++;
    if (it10 % 50 === 0) { lossE.push(mlpLoss(netEE, dataEE.x.slice(0, 300), dataEE.y.slice(0, 300))); lossJ.push(mlpLoss(netJ, dataJ.x.slice(0, 300), dataJ.y.slice(0, 300))); } }
}
function actEE(net, L, q, g) { let ee = fk(L, q)[L.length], o = mlpOut(net, [(g[0] - ee[0]) * 3, (g[1] - ee[1]) * 3]); return dls(jac(L, q), [o[0] * VSTEP, o[1] * VSTEP]); }
function actJ(net, L, q, g) { let o = mlpOut(net, [q[0] - 1.2, q[1] - 1.2, g[0] * 2, g[1] * 2]); return L.map((_, i) => (i < 2 ? o[i] * VSTEP : 0)); }   // 関節 3 つめは方策に出力がない → 0
function stepArm(q, dq) { return q.map((v, i) => v + clampv(dq[i], -0.1, 0.1)); }
function resetArms() { arms10 = [[0.9, 1.4], [0.6, 0.9, 0.8], [0.9, 1.4], [0.6, 0.9, 0.8]]; gTimer = -150; }   // 最初の目標は少し長めに

function draw() {
  whiteboard();
  hudTitle('体がちがうロボットで共有：手先の空間で表した 1 つの方策を、関節の数がちがう 2 台で使う', 'クリック 目標を置く　スペース 次の目標　R 腕を最初の姿勢に戻す　T 学習をやり直す　（学習は腕 A のお手本だけ）');
  if (it10 < 4000) train10(12);
  if (++gTimer > 300) { gIdx = (gIdx + 1) % GOALS10.length; goal10 = GOALS10[gIdx].slice(); gTimer = 0; }
  let Ls = [LINKS_A, LINKS_B, LINKS_A, LINKS_B], titles = ['腕 A（関節 2）× 手先の空間の方策', '腕 B（関節 3）× 同じ方策', '腕 A × 関節の空間の方策', '腕 B × 同じ方策（関節 1・2 だけ動く）'], cols = [MBLUE, MBLUE, MRED, MRED];
  for (let k = 0; k < 4; k++) {
    let dq = k < 2 ? actEE(netEE, Ls[k], arms10[k], goal10) : actJ(netJ, Ls[k], arms10[k], goal10); arms10[k] = stepArm(arms10[k], dq);
    let px = 30 + (k % 2) * 330, py = 100 + Math.floor(k / 2) * 340, s = 300, ox = px + s / 2, oy = py + s - 30, sc = s * 0.5;
    stroke(...LINEC); fill(255); rect(px, py, s, s, 8);
    stroke(...GRIDC); for (let r = 0.25; r <= 1; r += 0.25) { noFill(); arc(ox, oy, 2 * r * sc, 2 * r * sc, PI, TWO_PI); }
    let pts = fk(Ls[k], arms10[k]), ee = pts[pts.length - 1], d = Math.hypot(ee[0] - goal10[0], ee[1] - goal10[1]);
    stroke(...cols[k]); strokeWeight(7); for (let i = 0; i + 1 < pts.length; i++) line(ox + pts[i][0] * sc, oy - pts[i][1] * sc, ox + pts[i + 1][0] * sc, oy - pts[i + 1][1] * sc);
    noStroke(); fill(...INK); for (let p of pts) circle(ox + p[0] * sc, oy - p[1] * sc, 10);
    stroke(...MGREEN); strokeWeight(3); noFill(); circle(ox + goal10[0] * sc, oy - goal10[1] * sc, 22);
    note(titles[k], px + 10, py + 22, cols[k], 13); note('目標までの距離 ' + fmtN(d, 3) + (d < 0.03 ? '　届いた' : ''), px + 10, py + 44, d < 0.03 ? MGREEN : DIMC, 13);
  }
  // ---- 右：説明と学習
  let rx = 720;
  lossPlot({ x: rx + 30, y: 130, w: 480, h: 110 }, lossE, MBLUE, '手先の空間の方策の損失（腕 A のお手本、対数）');
  lossPlot({ x: rx + 30, y: 300, w: 480, h: 110 }, lossJ, MRED, '関節の空間の方策の損失（腕 A のお手本、対数）');
  note('学習 ' + it10 + ' 回（どちらも腕 A のお手本 ' + dataEE.x.length + ' 組だけ）', rx + 30, 460, INK, 14);
  let lines = ['手先の空間：方策は「目標までの差 → 手先をどちらへ」だけを学ぶ。', '腕の形を知らないので、どの腕にも使える。関節への直し方（ヤコビアン J と', 'dq = Jᵀ(JJᵀ + λ²I)⁻¹ v）は、各ロボットが自分の体の式で計算する', '', '関節の空間：方策は「A の関節の角度 → A の関節の回し方」を覚えるので、', 'A の長さ・関節の数に結びついている。B に入れても、3 つめの関節の出力はなく、', '同じ角度でも手先は別の場所 → 目標に向かわない', '', '多くのロボットのデータを集めて 1 つのモデルで学ぶとき（クロス・エンボディメント）、', '行動の表し方をそろえることが大事になる'];
  lines.forEach((t, i) => note(t, rx + 30, 500 + i * 22, i >= 8 ? INK : DIMC, 13));
  drawSelfTest();
}
function mousePressed() {
  for (let k = 0; k < 4; k++) { let px = 30 + (k % 2) * 330, py = 100 + Math.floor(k / 2) * 340, s = 300; if (mouseX > px && mouseX < px + s && mouseY > py && mouseY < py + s) { let g = [(mouseX - px - s / 2) / (s * 0.5), (py + s - 30 - mouseY) / (s * 0.5)], r = Math.hypot(g[0], g[1]); if (r > 0.9) g = g.map((v) => v * 0.9 / r); goal10 = g; gTimer = 0; } }
}
function keyPressed() {
  if (key === ' ') { gIdx = (gIdx + 1) % GOALS10.length; goal10 = GOALS10[gIdx].slice(); gTimer = 0; }
  if (key === 'r' || key === 'R') resetArms();
  if (key === 't' || key === 'T') { initNets10(4 + frameCount); resetArms(); }
  return false;
}

// やってみよう
// 1. 学習が進んでから、腕 B の目標をいろいろな所にクリックしよう。手先の空間の方策は届く？
// 2. LINKS_B を [0.2, 0.2, 0.2, 0.2]（関節 4 つ）にすると？（上の段はそのまま動く。下の段は？）
// 3. DAMP を 0 にして、腕をまっすぐ伸ばした所に目標を置くとどうなる？
// 4. 関節の空間の方策を B でも使うには、何が必要だろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(1); let worst = 0;
  for (let L of [LINKS_A, LINKS_B]) for (let r = 0; r < 5; r++) { let q = L.map(() => rndRange(-2, 2)), J = jac(L, q), h = 1e-6;
    for (let j = 0; j < L.length; j++) { let qp = q.slice(), qm = q.slice(); qp[j] += h; qm[j] -= h; let a = fk(L, qp)[L.length], b = fk(L, qm)[L.length]; worst = Math.max(worst, Math.abs((a[0] - b[0]) / (2 * h) - J[0][j]), Math.abs((a[1] - b[1]) / (2 * h) - J[1][j])); } }
  check('両方の腕：ヤコビアン = 手先の位置の中心差分（誤差 < 1e-6）', worst < 1e-6);
  let q = [0.7, 1.1, 0.5], J = jac(LINKS_B, q), v = [0.01, -0.005], dq = dls(J, v), Jdq = [0, 1].map((r) => J[r].reduce((s, x, k) => s + x * dq[k], 0));
  check('ダンピングつき最小二乗：J × dq がほぼ v（曲がった姿勢で相対誤差 < 3%）', Math.hypot(Jdq[0] - v[0], Jdq[1] - v[1]) < 0.03 * Math.hypot(v[0], v[1]));
  let reachBoth = [[0.9, 1.4], [0.6, 0.9, 0.8]].every((q0, i) => { let L = i ? LINKS_B : LINKS_A, qq = q0.slice(); for (let t = 0; t < 400; t++) qq = stepArm(qq, dls(jac(L, qq), expertV(fk(L, qq)[L.length], GOALS10[0]))); let e = fk(L, qq)[L.length]; return Math.hypot(e[0] - GOALS10[0][0], e[1] - GOALS10[0][1]) < 0.01; });
  check('お手本の手先の動き（まっすぐ目標へ）を、両方の腕が自分のヤコビアンで実行すると届く', reachBoth);
  makeData10(3); initNets10(4); seedRng(5); for (let k = 0; k < 600; k++) { let i1 = []; for (let b = 0; b < 32; b++) i1.push(rndInt(dataEE.x.length)); mlpTrain(netEE, dataEE.x, dataEE.y, i1, 0.005); }
  let dist = [[0.9, 1.4], [0.6, 0.9, 0.8]].map((q0, i) => { let L = i ? LINKS_B : LINKS_A, qq = q0.slice(); for (let t = 0; t < 400; t++) qq = stepArm(qq, actEE(netEE, L, qq, GOALS10[0])); let e = fk(L, qq)[L.length]; return Math.hypot(e[0] - GOALS10[0][0], e[1] - GOALS10[0][1]); });
  check('腕 A のお手本で学んだ手先の空間の方策が、決まった目標に A も B も届く（0.03 以内）', dist[0] < 0.03 && dist[1] < 0.03);
  check('手先の空間の方策の勾配 = 中心差分（相対誤差 < 1e-4）', mlpGradCheck(mlpNew([2, 6, 6, 2]), dataEE.x.slice(0, 5), dataEE.y.slice(0, 5)) < 1e-4);
  netEE = null; netJ = null; dataEE = null; dataJ = null;
  reportSelfTest();
}

// ==================================================
// ここから下は「VLA の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（研究室のホワイトボード：白い板、黒っぽいマーカー、青・赤・緑のマーカー）
const BG = [250, 250, 246];              // 背景（ホワイトボード）
const INK = [38, 42, 50];                // 文字（黒っぽいマーカー）
const MBLUE = [30, 86, 196], MRED = [210, 52, 44], MGREEN = [46, 160, 86], MORNG = [226, 128, 24], MPURP = [126, 70, 176];
const DIMC = [112, 118, 128], PANEL = [240, 242, 246], LINEC = [196, 202, 212], GRIDC = [236, 239, 244];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function whiteboard() {                 // ホワイトボードの薄い方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function heatCol(v) {                   // 0〜1 → 白 → 青（注意の重みの色）
  v = clampv(v, 0, 1); return [250 - 220 * v, 250 - 164 * v, 246 - 50 * v];
}
function divCol(v) {                    // −1〜1 → 赤 ・ 白 ・ 青（符号のある数）
  v = clampv(v, -1, 1); return v >= 0 ? [250 - 220 * v, 250 - 164 * v, 246 - 50 * v] : [250 + 40 * v, 250 + 198 * v, 246 + 202 * v];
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
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let i = 0; i < L.nout; i++) { let s = L.b[i], r = i * L.nin; for (let j = 0; j < L.nin; j++) s += L.W[r + j] * h[j]; o[i] = li < nl - 1 ? Math.tanh(s) : s; }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy) {    // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) { let r = i * L.nin; L.gb[i] += g[i]; for (let j = 0; j < L.nin; j++) { L.gW[r + j] += g[i] * inp[j]; gin[j] += L.W[r + j] * g[i]; } }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = mlpLoss(net, xs, ys); P[i] = keep - h; let lm = mlpLoss(net, xs, ys); P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255); rect(g.x, g.y, g.w, g.h);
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
function lossPlot(g, hist, col, label) { // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', label || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
