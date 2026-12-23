// ============================================
// 05 くり返しで解く ─ 断面の 32 × 32 のマスの値を未知数、線 1 本の測定値を方程式 1 本とみなす。
// カチマルツ法（CT では ART と呼ばれる）：1 本ずつ順番に、「その方程式がちょうど成り立つ」ところまで、線の通ったマスだけを直す。
//   x ← x + (b − a·x) / (a·a) · a　（a = 線が各マスを通る長さ、b = 測定値）
// 測定に雑音がなければ、1 回直すたびに、本当の答えまでの距離は決して増えない。測定値とのずれは、1 本ごとには増えることもあるが、この例では 1 周ごとに見ると減っていく
// スペース 止める／進める　↑↓ 速さ　← → 角度の数　N 測定の雑音　R 最初から　S 保存
// ============================================

const NG05 = 32, NS05 = 44;              // マス 32 × 32 = 1024 個の未知数、1 つの角度に 44 本の線
const ALIST05 = [6, 12, 24, 36];         // ★ 角度の数の選びかた
const SPEED05 = [1, 5, 20, 60, 200];     // 1 コマに使う方程式の数
let ia05 = 2, sp05 = 2, noisy05 = false, run05 = true, sys05 = [], rhs05 = [], x05 = null, true05 = null, at05 = 0, hist05 = [], toy05 = [[-0.85, 0.75]], toyT05 = 0, gT05, gX05, gE05, r0x05 = 1, d0x05 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gT05 = grayNew(NG05, NG05); gX05 = grayNew(NG05, NG05); gE05 = grayNew(NG05, NG05); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 方程式を作る：線が各マスを通る長さ（格子の線との交点で区切る）
function lineRow(n, th, s) {
  let c = Math.cos(th), q = Math.sin(th), h = 2 / n, ts = [], id = [], wt = [];
  for (let g = 0; g <= n; g++) { let v = -1 + g * h; if (Math.abs(q) > 1e-9) ts.push((s * c - v) / q); if (Math.abs(c) > 1e-9) ts.push((v - s * q) / c); }   // 線の上の点 = (s·c − t·q, s·q + t·c)
  ts.sort((a, b) => a - b);
  for (let k = 0; k + 1 < ts.length; k++) { let len = ts[k + 1] - ts[k]; if (len < 1e-9) continue; let t = (ts[k] + ts[k + 1]) / 2, i = Math.floor((s * c - t * q + 1) / h), j = Math.floor((1 - (s * q + t * c)) / h); if (i >= 0 && i < n && j >= 0 && j < n) { id.push(j * n + i); wt.push(len); } }
  let nn = 0; for (let w of wt) nn += w * w; return { id, wt, nn, th, s };
}
function gcd05(a, b) { return b ? gcd05(b, a % b) : a; }
function buildSys(n, nA, nS) {           // 角度は「となりどうし」が続かないように、とびとびの順番で（収束が速くなる）
  let hop = Math.max(1, Math.round(nA * 0.382)); while (gcd05(hop, nA) !== 1) hop++;
  let R = []; for (let k = 0; k < nA; k++) for (let j = 0; j < nS; j++) { let r = lineRow(n, (Math.PI * ((k * hop) % nA)) / nA, ((j + 0.5) / nS) * 2 - 1); if (r.nn > 1e-12) R.push(r); }
  return R;
}
function rowDot(r, x) { let s = 0; for (let m = 0; m < r.id.length; m++) s += x[r.id[m]] * r.wt[m]; return s; }
function kaczStep(r, b, x) { let e = (b - rowDot(r, x)) / r.nn; for (let m = 0; m < r.id.length; m++) x[r.id[m]] += e * r.wt[m]; }   // 方程式 1 本に合わせる
function residOf(R, b, x) { let s = 0; for (let i = 0; i < R.length; i++) s += (rowDot(R[i], x) - b[i]) ** 2; return Math.sqrt(s); }
function distOf(x, t) { let s = 0; for (let i = 0; i < x.length; i++) s += (x[i] - t[i]) ** 2; return Math.sqrt(s); }
function resetAll() {
  true05 = rasterEll(headModel(), NG05, 4); sys05 = buildSys(NG05, ALIST05[ia05], NS05); seedRng(505); rhs05 = sys05.map((r) => rowDot(r, true05) + (noisy05 ? 0.01 * randn() : 0));
  x05 = new Float64Array(NG05 * NG05); at05 = 0; r0x05 = residOf(sys05, rhs05, x05); d0x05 = distOf(x05, true05); hist05 = [[0, 1, 1]]; grayPut(gT05, true05, 0, 0.5);
}

function draw() {
  roomBg();
  hudTitle('くり返しで解く：線 1 本 = 方程式 1 本（カチマルツ法、ART）', 'スペース 止める／進める　↑↓ 速さ　← → 角度の数　N 測定の雑音　R 最初から　S 保存');
  let M = sys05.length;
  if (run05 && at05 < 40 * M) for (let k = 0; k < SPEED05[sp05]; k++) { kaczStep(sys05[at05 % M], rhs05[at05 % M], x05); at05++; if (at05 % Math.floor(M / 8) === 0) hist05.push([at05 / M, residOf(sys05, rhs05, x05) / r0x05, distOf(x05, true05) / d0x05]); }
  grayPut(gX05, x05, 0, 0.5); grayDiff(gE05, x05.map((v, i) => v - true05[i]), 0.15);
  let sz = Math.min(330, (width - 180) / 3, height - 440), y0 = 128, X = (k) => 40 + k * (sz + 44);
  grayDraw(gT05, X(0), y0, sz, sz); grayDraw(gX05, X(1), y0, sz, sz); grayDraw(gE05, X(2), y0, sz, sz);
  note('本当の断面（32 × 32 = 1024 個の未知数）', X(0), y0 - 10, INK, 14); note('くり返しで直している途中の答え', X(1), y0 - 10, INK, 14); note('答え − 本当（±0.15 /cm）', X(2), y0 - 10, INK, 14);
  let r = sys05[at05 % M], c = Math.cos(r.th), s = Math.sin(r.th), cx = X(1) + sz / 2, cy = y0 + sz / 2, h = (sz / 2) * Math.sqrt(Math.max(0, 1 - r.s * r.s)), u = (r.s * sz) / 2;
  stroke(...AMB); strokeWeight(2); line(cx + u * c - h * s, cy - u * s - h * c, cx + u * c + h * s, cy - u * s + h * c);
  tagNote('方程式 ' + ((at05 % M) + 1) + ' / ' + M + '　' + Math.floor(at05 / M) + ' 周', X(1) + 14, y0 + sz - 14, AMB, 14);
  // ---- 下左：ずれの記録（対数のめもり）
  let gy = y0 + sz + 58, gh = Math.max(110, height - gy - 90), xm = Math.max(4, Math.ceil(at05 / M)), g = { x: 80, y: gy, w: width * 0.44, h: gh, x0: 0, x1: xm, y0: -4, y1: 0.1 };
  plotAxes(g, '周（全部の方程式を 1 回ずつ使うと 1 周）', '始めを 1 としたずれ（めもりは 10 の何乗か）', [0, xm / 2, xm], [-4, -3, -2, -1, 0]);
  drawCurve(g, hist05.map((q) => Math.log10(Math.max(1e-6, q[1]))), AMB, 2.5, hist05.map((q) => q[0])); drawCurve(g, hist05.map((q) => Math.log10(Math.max(1e-6, q[2]))), ICE, 2.5, hist05.map((q) => q[0]));
  let la = hist05[hist05.length - 1]; legend(g.x + 14, g.y + g.h - 44, [[AMB, '測定値とのずれ ' + fmtN(la[1] * 100, 2) + ' %'], [ICE, '本当の断面との差 ' + fmtN(la[2] * 100, 1) + ' %']]);
  // ---- 下中：未知数 2 つ・方程式 2 本の例え
  let tx = g.x + g.w + 70, tw = Math.min(210, gh + 20), P = (p) => [tx + ((p[0] + 1) / 2) * tw, gy + gh - ((p[1] + 1) / 2) * gh];
  panelBox(tx, gy, tw, gh); note('未知数が 2 つなら：2 本の線の交点', tx, gy - 8, INK, 13);
  if (frameCount % 40 === 0) { toyT05++; if (toyT05 > 9) { toyT05 = 0; toy05 = [[-0.85, 0.75]]; } else toy05.push(toyStep(toy05[toy05.length - 1], (toyT05 - 1) % 2)); }
  for (let e of TOY05) { let p = [], d = [-e[1], e[0]], b0 = [e[0] * e[2], e[1] * e[2]]; for (let q = -1.5; q <= 1.5; q += 0.05) { let z = [b0[0] + d[0] * q, b0[1] + d[1] * q]; if (Math.abs(z[0]) < 1 && Math.abs(z[1]) < 1) p.push(P(z)); } stroke(...DIMC); strokeWeight(2); polyline(p); }
  stroke(...AMB); strokeWeight(2); polyline(toy05.map(P)); noStroke(); fill(...AMB); for (let p of toy05) ellipse(...P(p), 6, 6);
  let ex = tx + tw + 30; note('未知数 1024 個、方程式 ' + M + ' 本', ex, gy + 12, INK, 14); note('角度 ' + ALIST05[ia05] + '（← →）　雑音 ' + (noisy05 ? 'あり' : 'なし') + '（N）', ex, gy + 36, INK, 14);
  note('1 コマに ' + SPEED05[sp05] + ' 本ずつ（↑↓）', ex, gy + 60, INK, 14); note(M < 1024 ? '方程式が足りない → 答えは 1 つに決まらない' : '方程式のほうが多い', ex, gy + 88, M < 1024 ? AMB : ICE, 14);
  if (noisy05) note('雑音があると、合わせすぎて雑音まで描く', ex, gy + 112, ROSE, 13);
  drawSelfTest();
}
const TOY05 = [[0.6, 0.8, 0.2], [-0.28, 0.96, -0.25]];                   // 2 本の線：a·x = b（a は長さ 1）
function toyStep(p, i) { let e = TOY05[i], q = e[2] - (e[0] * p[0] + e[1] * p[1]); return [p[0] + q * e[0], p[1] + q * e[1]]; }
function keyPressed() {
  if (key === ' ') run05 = !run05;
  if (key === UP_ARROW) sp05 = Math.min(SPEED05.length - 1, sp05 + 1);
  if (key === DOWN_ARROW) sp05 = Math.max(0, sp05 - 1);
  if (key === RIGHT_ARROW) { ia05 = Math.min(ALIST05.length - 1, ia05 + 1); resetAll(); }
  if (key === LEFT_ARROW) { ia05 = Math.max(0, ia05 - 1); resetAll(); }
  if (key === 'n' || key === 'N') { noisy05 = !noisy05; resetAll(); }
  if (key === 'r' || key === 'R') { ia05 = 2; sp05 = 2; noisy05 = false; run05 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('kaczmarz', 'png');
  return false;
}

// やってみよう
// 1. ↓ で 1 本ずつにして、黄色い線と絵の変わり方を見よう
// 2. 角度を 6 にすると、測定値とのずれはすぐ小さくなるのに、本当の断面との差は残る。なぜ？
// 3. N で雑音を入れよう。周を重ねるほど良くなる？ それとも途中から悪くなる？
// 4. ★ kaczStep の e を 0.3 倍にすると（少しずつ直す）、雑音があるときの答えはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 16, t = rasterEll(headModel(), n, 4), R = buildSys(n, 18, 22), b = R.map((r) => rowDot(r, t)), x = new Float64Array(n * n), r0 = residOf(R, b, x), okD = true, okR = true, pd = distOf(x, t), pr = r0, one = 0, up = 0, pq = r0;
  for (let s = 0; s < 60; s++) {
    for (let i = 0; i < R.length; i++) { kaczStep(R[i], b[i], x); one = Math.max(one, Math.abs(rowDot(R[i], x) - b[i])); let d = distOf(x, t); if (d > pd + 1e-12) okD = false; pd = d; if (s === 0) { let q = residOf(R, b, x); if (q > pq + 1e-9) up++; pq = q; } }
    let q = residOf(R, b, x); if (q > pr * (1 + 1e-9)) okR = false; pr = q;
  }
  check('1 回直すと、その方程式はちょうど成り立つ（誤差 < 1e-12）', one < 1e-12 && R.length > 200);
  check('本当の答えまでの距離は、1 回ごとに見ても決して増えない（' + 60 * R.length + ' 回）', okD);
  check('この例の測定値とのずれは、1 周ごとに見ると増えず（1 本ごとには増えることもある：1 周目に ' + up + ' 回）、始めの 1 % 未満になる（' + fmtN((pr / r0) * 100, 3) + ' %）', okR && pr < 0.01 * r0 && up > 0);
  let L = 0, lmin = 9; for (let th of [0, 0.3, 1.2, 2.6]) for (let s of [-0.7, 0.1, 0.55]) {   // べつの方法：|x| ≦ 1 と |y| ≦ 1 の両方を満たす区間の長さ
    let c = Math.cos(th), q = Math.sin(th), a = Math.abs(q) < 1e-9 ? [-9, 9] : [(s * c - 1) / q, (s * c + 1) / q].sort((u, v) => u - v), d = Math.abs(c) < 1e-9 ? [-9, 9] : [(-1 - s * q) / c, (1 - s * q) / c].sort((u, v) => u - v), full = Math.min(a[1], d[1]) - Math.max(a[0], d[0]);
    L = Math.max(L, Math.abs(sumOf(lineRow(NG05, th, s).wt) - full)); lmin = Math.min(lmin, full); }
  check('線が各マスを通る長さの合計 = 正方形を通る長さ（12 本、1e-6）', L < 1e-6 && lmin > 0.5);
  let p = [-0.85, 0.75]; for (let k = 0; k < 200; k++) p = toyStep(p, k % 2); let [e1, e2] = TOY05, de = e1[0] * e2[1] - e1[1] * e2[0];
  check('未知数 2 つの例：2 本の線の交点に近づく（連立方程式の解と 1e-9 で一致）', near(p[0], (e1[2] * e2[1] - e1[1] * e2[2]) / de) && near(p[1], (e1[0] * e2[2] - e1[2] * e2[0]) / de));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
}
// ---- 断面の模型：だ円を重ねたもの（自作の形と値。本物の体のデータではない）
// 座標は −1〜1（1 = 10 cm、たては上がプラス）。e = { x, y, a, b, phi, mu }：中心、2 つの半径、傾き [rad]、足す弱まり方 μ [1/cm]
const CM = 10;                           // 座標の 1 が何 cm か
function headModel() {                   // 頭のような形：骨の輪の中に、水に近い中身と、いくつかの部品
  return [
    { x: 0, y: 0, a: 0.68, b: 0.86, phi: 0, mu: 0.5 }, { x: 0, y: 0, a: 0.6, b: 0.78, phi: 0, mu: -0.3 },
    { x: 0.23, y: 0.26, a: 0.17, b: 0.17, phi: 0, mu: 0.1 }, { x: -0.24, y: 0.14, a: 0.12, b: 0.3, phi: 0.5, mu: -0.1 },
    { x: 0.08, y: -0.2, a: 0.24, b: 0.08, phi: 0.25, mu: -0.07 },
    { x: -0.2, y: -0.48, a: 0.06, b: 0.06, phi: 0, mu: 0.12 }, { x: 0.01, y: -0.52, a: 0.045, b: 0.045, phi: 0, mu: 0.12 }, { x: 0.18, y: -0.48, a: 0.03, b: 0.03, phi: 0, mu: 0.12 }];
}
function insideEll(e, x, y) { let c = Math.cos(e.phi), s = Math.sin(e.phi), u = ((x - e.x) * c + (y - e.y) * s) / e.a, v = (-(x - e.x) * s + (y - e.y) * c) / e.b; return u * u + v * v <= 1; }
function muAt(list, x, y) { let m = 0; for (let e of list) if (insideEll(e, x, y)) m += e.mu; return m; }
function projEll(e, th, s) {             // 角度 th・位置 s の線がだ円を通る長さ × μ（閉じた式）：2ab√(A² − t²) / A²
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A2 = e.a * e.a * c * c + e.b * e.b * q * q, t = s - (e.x * Math.cos(th) + e.y * Math.sin(th)), d = A2 - t * t;
  return d > 0 ? (2 * e.a * e.b * e.mu * Math.sqrt(d)) / A2 : 0;
}
function projAt(list, th, s) { let p = 0; for (let e of list) p += projEll(e, th, s); return p; }   // 線は s = x·cos(th) + y·sin(th)
function binEll(e, th, s0, s1) {         // 幅のある検出器：s0〜s1 の平均（√ の積分も閉じた式）
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A = Math.sqrt(e.a * e.a * c * c + e.b * e.b * q * q), m = e.x * Math.cos(th) + e.y * Math.sin(th);
  let G = (s) => { let u = clampv((s - m) / A, -1, 1); return Math.asin(u) + u * Math.sqrt(1 - u * u); };
  return (e.mu * e.a * e.b * (G(s1) - G(s0))) / (s1 - s0);
}
function sinoRow(list, th, nS) { let o = new Float64Array(nS), ds = 2 / nS; for (let e of list) for (let j = 0; j < nS; j++) o[j] += binEll(e, th, -1 + j * ds, -1 + (j + 1) * ds); return o; }   // 1 つの角度の投影（検出器 nS 個、−1〜1）
function rasterEll(list, n, sub) {       // 断面を n × n のマスに塗る（1 マスを sub × sub 点の平均で。0 行目が上）
  let o = new Float64Array(n * n); sub = sub || 3;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 0; for (let q = 0; q < sub; q++) for (let p = 0; p < sub; p++) m += muAt(list, ((i + (p + 0.5) / sub) / n) * 2 - 1, 1 - ((j + (q + 0.5) / sub) / n) * 2); o[j * n + i] = m / (sub * sub); }
  return o;
}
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
