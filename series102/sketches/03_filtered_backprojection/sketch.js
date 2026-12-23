// ============================================
// 03 フィルタ補正逆投影 ─ 塗り戻す前に、投影にランプフィルタ（周波数に比例して強める）をかけると、02 のぼけが消える。
// 1/r のぼけは、周波数の世界では「1/周波数」をかけたことにあたる。だから、周波数をかけ直せば元にもどる。
// フィルタ後の投影にはマイナスの所ができる：塗り戻したとき、よけいな明るさを打ち消す役目をする。
// F フィルタ（なし／ランプ／ランプ + ハン窓）　↑↓ 角度の数　スペース 止める／進める　D 差の絵　R 最初から　S 保存
// ============================================

const NLIST03 = [6, 12, 24, 45, 90, 180];      // ★ 角度の数の選びかた
const NG03 = 128, NS03 = 128, DS03 = 2 / NS03; // 断面 128 × 128、検出器 128 個
const FNAME03 = ['フィルタなし', 'ランプ', 'ランプ + ハン窓'];
let ni03 = 4, kind03 = 1, done03 = 0, imA03 = null, imB03 = null, true03 = null, rows03 = [], filt03 = [], errs03 = [], run03 = true, diff03 = false, acc03 = 0, gT03, gA03, gB03;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gT03 = grayNew(NG03, NG03); gA03 = grayNew(NG03, NG03); gB03 = grayNew(NG03, NG03);
  true03 = rasterEll(headModel(), NG03, 3); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function kernelOf(k) { return k === 1 ? rampKernel(NS03, DS03) : k === 2 ? hannKernel(NS03, DS03) : null; }
function resetAll() {
  rows03 = sinoAll(headModel(), NLIST03[ni03], NS03); let h = kernelOf(kind03); filt03 = rows03.map((r) => (h ? filterRow(r, h, DS03) : r));
  imA03 = new Float64Array(NG03 * NG03); imB03 = new Float64Array(NG03 * NG03); done03 = 0; acc03 = 0; errs03 = []; grayPut(gT03, true03, 0, 0.5);
}
function addOne() {
  let nA = rows03.length; if (done03 >= nA) return; let th = (Math.PI * done03) / nA;
  smearRow(imA03, NG03, rows03[done03], th, Math.PI / nA); smearRow(imB03, NG03, filt03[done03], th, Math.PI / nA); done03++;
}
function gainOf(h, f) { let s = h[0]; for (let k = 1; k < h.length; k++) s += 2 * h[k] * Math.cos(2 * Math.PI * f * k * DS03); return s * DS03; }   // 周波数 f での強め方（たたみこみの核のフーリエ変換）

function draw() {
  roomBg();
  hudTitle('フィルタ補正逆投影（FBP）：ランプフィルタをかけてから塗り戻す', 'F フィルタ（なし／ランプ／ランプ + ハン窓）　↑↓ 角度の数　スペース 止める／進める　D 差の絵　R 最初から　S 保存');
  let nA = rows03.length, was = done03;
  if (run03) { acc03 += (nA / 3.5) * Math.min(deltaTime, 50) / 1000; let k = 0; while (acc03 >= 1 && k < 4) { addOne(); acc03 -= 1; k++; } }
  if (done03 !== was || frameCount % 30 === 0) {
    let ma = imA03.reduce((m, v) => Math.max(m, v), 1e-9); grayPut(gA03, imA03, 0, ma);
    if (diff03) { let d = imB03.map((v, i) => v - true03[i]); grayDiff(gB03, d, 0.15); } else if (kind03) grayPut(gB03, imB03, 0, 0.5); else grayPut(gB03, imB03, 0, ma);
    if (done03 !== was) errs03.push([done03, errDisk(imB03, true03, NG03, 0.95)]);
  }
  let sz = Math.min(340, (width - 160) / 3, height - 440), y0 = 130, X = (k) => 40 + k * (sz + 40);
  grayDraw(gT03, X(0), y0, sz, sz); grayDraw(gA03, X(1), y0, sz, sz); grayDraw(gB03, X(2), y0, sz, sz);
  note('もとの断面', X(0), y0 - 10, INK, 15); note('フィルタなしの逆投影（ぼける）', X(1), y0 - 10, INK, 15);
  note((diff03 ? '差：再構成 − もとの断面（±0.15 /cm）' : 'フィルタ：' + FNAME03[kind03]) , X(2), y0 - 10, AMB, 15);
  tagNote('角度 ' + done03 + ' / ' + nA, X(2) + 14, y0 + sz - 14, AMB, 14);
  // ---- 下左：投影とフィルタ後
  let gy = y0 + sz + 56, gh = Math.max(110, height - gy - 90), q = Math.max(0, done03 - 1), w3 = (width - 260) / 3, r = rows03[q], f = filt03[q], xs = Array.from(r, (v, j) => (((j + 0.5) / NS03) * 2 - 1) * CM);
  let g1 = { x: 70, y: gy, w: w3, h: gh, x0: -CM, x1: CM, y0: -1, y1: 1 }; plotAxes(g1, '検出器の位置 [cm]', '今の角度の投影（最大を 1 に）', [-10, 0, 10], [-1, 0, 1]);
  stroke(...LINEC); line(g1.x, gY(g1, 0), g1.x + g1.w, gY(g1, 0));
  let mr = Math.max(1e-9, ...r), mf = Math.max(1e-9, ...f.map(Math.abs)); drawCurve(g1, Array.from(r, (v) => v / mr), DIMC, 1.5, xs); drawCurve(g1, Array.from(f, (v) => v / mf), AMB, 2, xs); legend(g1.x + g1.w * 0.34, g1.y + g1.h - 46, [[DIMC, '測った投影'], [AMB, 'フィルタ後']]);
  // ---- 下中：フィルタの周波数特性
  let g2 = { x: 70 + w3 + 60, y: gy, w: w3, h: gh, x0: 0, x1: 32, y0: 0, y1: 34 }; plotAxes(g2, '周波数 [座標 1（10 cm）あたりの波の数]', 'フィルタの強め方', [0, 8, 16, 24, 32], [0, 16, 32]);
  for (let k = 1; k <= 2; k++) { let h = kernelOf(k), a = [], fx = []; for (let u = 0; u <= 32; u++) { fx.push(u); a.push(Math.max(0, gainOf(h, u))); } drawCurve(g2, a, k === kind03 ? AMB : DIMC, k === kind03 ? 3 : 1.2, fx); }
  note('ランプ', gX(g2, 18), gY(g2, 23), kind03 === 1 ? AMB : DIMC, 13); note('ハン窓つき', gX(g2, 18), gY(g2, 4), kind03 === 2 ? AMB : DIMC, 13);
  // ---- 下右：誤差
  let g3 = { x: 70 + 2 * (w3 + 60), y: gy, w: w3, h: gh, x0: 0, x1: nA, y0: 0, y1: 0.25 }; plotAxes(g3, '塗り戻した角度の数', '元の断面との誤差（RMS）[1/cm]', [0, nA / 2, nA], [0, 0.1, 0.2]);
  if (kind03) drawCurve(g3, errs03.map((e) => e[1]), ICE, 2.5, errs03.map((e) => e[0]));
  let last = errs03.length ? errs03[errs03.length - 1][1] : 0; note(kind03 ? '誤差 ' + fmtN(last, 3) + (done03 === nA ? '（完成）' : '') : 'フィルタなしは値の単位がちがうので、くらべない', g3.x + 12, g3.y + g3.h - 14, kind03 ? ICE : DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'f' || key === 'F') { kind03 = (kind03 + 1) % 3; if (!kind03) diff03 = false; resetAll(); }
  if (key === UP_ARROW) { ni03 = Math.min(NLIST03.length - 1, ni03 + 1); resetAll(); }
  if (key === DOWN_ARROW) { ni03 = Math.max(0, ni03 - 1); resetAll(); }
  if (key === ' ') run03 = !run03;
  if ((key === 'd' || key === 'D') && kind03) diff03 = !diff03;
  if (key === 'r' || key === 'R') { ni03 = 4; kind03 = 1; diff03 = false; run03 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('fbp', 'png');
  return false;
}

// やってみよう
// 1. F でフィルタなしとランプを切りかえよう。中の部品の境目はどう変わる？
// 2. 角度の数を 6 → 180 と増やそう。誤差はどこまで減る？ 途中からあまり減らないのはなぜ？（マスと検出器の細かさの限界）
// 3. フィルタ後の投影のマイナスは、絵のどこに効いている？
// 4. ★ rampKernel の 1/(4·ds²) を 0.9 倍にすると、絵の明るさはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let D = [{ x: 0, y: 0, a: 0.3, b: 0.3, phi: 0, mu: 0.2 }], n = 64, h = rampKernel(NS03, DS03), f = reconAll(sinoAll(D, 90, NS03), n, h), c = f[32 * n + 32], o = f[32 * n + 51];
  check('円の中心の μ = 0.2 を 5 % 以内で復元（90 の角度：' + fmtN(c, 4) + '）。外側はほぼ 0（' + fmtN(o, 4) + '）', Math.abs(c - 0.2) < 0.01 && Math.abs(o) < 0.01);
  let H = headModel(), t = rasterEll(H, n, 3), e = (nA) => errDisk(reconAll(sinoAll(H, nA, NS03), n, h), t, n, 0.95), e12 = e(12), e90 = e(90);
  check('頭の模型の誤差は、角度を 12 → 90 に増やすと減る（' + fmtN(e12, 3) + ' → ' + fmtN(e90, 3) + '、半分以下）', e90 < 0.5 * e12 && e90 > 0);
  let ok = true; for (let u = 4; u <= 28; u += 4) if (Math.abs(gainOf(h, u) - u) > 0.03 * u) ok = false;
  check('ランプフィルタの強め方は周波数に比例する（4〜28 で ±3 %）、周波数 0 はほぼ 0（' + fmtN(gainOf(h, 0), 2) + '）', ok && Math.abs(gainOf(h, 0)) < 0.1);
  let hn = hannKernel(NS03, DS03); check('ハン窓つきは、高い周波数をおさえる（周波数 28 でランプの 1/5 以下、2 ではほぼ同じ）', gainOf(hn, 28) < 0.2 * gainOf(h, 28) && Math.abs(gainOf(hn, 2) - gainOf(h, 2)) < 0.1);
  let fr = filterRow(sinoRow(D, 0, NS03), h, DS03); check('フィルタ後の投影は、物の中でプラス、外でマイナス', fr[64] > 0 && fr[20] < 0 && fr[108] < 0);
  let r1 = filterRow(sinoRow(H, 0.5, NS03), h, DS03), H2 = H.map((q) => ({ ...q, mu: q.mu * 3 })), r3 = filterRow(sinoRow(H2, 0.5, NS03), h, DS03);
  check('μ を 3 倍にすると、フィルタ後の投影も 3 倍（線形、1e-9）', r3.every((v, i) => near(v, 3 * r1[i], 1e-9)));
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
// ---- 断面を計算する道具（平行な線の CT）。1 つの角度の投影 → ランプフィルタ → 塗り戻し
function rampKernel(n, ds) {             // ランプフィルタ（|周波数| に比例）を位置の世界で書いたもの：0 番目 1/(4ds²)、奇数 −1/(π²k²ds²)、偶数 0
  let h = new Float64Array(n); h[0] = 1 / (4 * ds * ds); for (let k = 1; k < n; k += 2) h[k] = -1 / (Math.PI * Math.PI * k * k * ds * ds); return h;
}
function hannKernel(n, ds) { let h = rampKernel(n + 1, ds), o = new Float64Array(n); for (let k = 0; k < n; k++) o[k] = 0.5 * h[k] + 0.25 * (h[Math.abs(k - 1)] + h[k + 1]); return o; }   // ランプ × ハン窓（高い周波数をおさえる）
function filterRow(row, h, ds) {         // たたみこみ
  let n = row.length, o = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += row[j] * h[i > j ? i - j : j - i]; o[i] = s * ds; }
  return o;
}
function smearRow(img, n, row, th, wt) { // 塗り戻し：各マスに、そのマスを通った線の値（となりの検出器と直線で補間）を足す
  let nS = row.length, c = Math.cos(th), s = Math.sin(th), k = nS / 2, dx = 2 / n;
  for (let j = 0; j < n; j++) { let y = 1 - (j + 0.5) * dx, u = ((0.5 * dx - 1) * c + y * s + 1) * k - 0.5, du = dx * c * k;
    for (let i = 0; i < n; i++, u += du) { let q = Math.floor(u); if (q >= 0 && q < nS - 1) { let f = u - q; img[j * n + i] += wt * (row[q] * (1 - f) + row[q + 1] * f); } } }
}
function reconAll(rows, n, h) {          // 投影の組（角度は 0〜π を等分）→ 断面。h がなければフィルタなし
  let o = new Float64Array(n * n), nA = rows.length, ds = 2 / rows[0].length;
  for (let k = 0; k < nA; k++) smearRow(o, n, h ? filterRow(rows[k], h, ds) : rows[k], (Math.PI * k) / nA, Math.PI / nA);
  return o;
}
function sinoAll(list, nA, nS) { let o = []; for (let k = 0; k < nA; k++) o.push(sinoRow(list, (Math.PI * k) / nA, nS)); return o; }
function errDisk(a, b, n, r) {           // 半径 r の円の中での 2 乗平均の誤差（RMS）
  let s = 0, c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = ((i + 0.5) / n) * 2 - 1, y = 1 - ((j + 0.5) / n) * 2; if (x * x + y * y < r * r) { s += (a[j * n + i] - b[j * n + i]) ** 2; c++; } }
  return c ? Math.sqrt(s / c) : 0;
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
