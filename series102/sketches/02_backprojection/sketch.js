// ============================================
// 02 逆投影 ─ 測った値を、X 線が通ってきた線に沿って断面に塗り戻し、角度を変えながら重ねる。
// たくさんの線が交わるところが明るくなり、もとの形が浮かぶ。でも、線は何もない所も通るので、全体にぼける。
// 1 つの点を逆投影すると、点からの距離 r に対して 1/r の「にじみ」になる（どんな断面も、これでぼけた絵になる）
// ↑↓ 角度の数　1 円　2 点　3 頭の模型　スペース 止める／進める　N 1 つだけ進める　R 最初から　S 保存
// ============================================

const NLIST02 = [2, 4, 8, 16, 32, 64, 128];    // ★ 角度の数の選びかた
const NG02 = 96, NS02 = 128;             // 断面のマス 96 × 96、検出器 128 個
let shape02 = 3, ni02 = 5, done02 = 0, img02 = null, true02 = null, rows02 = [], run02 = true, wait02 = 0, acc02 = 0, gTrue02, gOne02, gSum02;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gTrue02 = grayNew(NG02, NG02); gOne02 = grayNew(NG02, NG02); gSum02 = grayNew(NG02, NG02);
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shapeList(k) { return k === 1 ? [{ x: 0, y: 0, a: 0.3, b: 0.3, phi: 0, mu: 0.4 }] : k === 2 ? [{ x: 0, y: 0, a: 0.04, b: 0.04, phi: 0, mu: 0.5 }] : headModel(); }
function resetAll() {
  let L = shapeList(shape02), nA = NLIST02[ni02]; rows02 = sinoAll(L, nA, NS02); true02 = rasterEll(L, NG02, 3);
  img02 = new Float64Array(NG02 * NG02); done02 = 0; wait02 = 0; acc02 = 0; grayPut(gTrue02, true02, 0, 0.5); grayPut(gOne02, img02, 0, 1); grayPut(gSum02, img02, 0, 1);
}
function addOne() {                      // 1 つの角度ぶんを塗り戻す
  let nA = rows02.length; if (done02 >= nA) return;
  let th = (Math.PI * done02) / nA, one = new Float64Array(NG02 * NG02); smearRow(one, NG02, rows02[done02], th, 1);
  for (let i = 0; i < one.length; i++) img02[i] += (one[i] * Math.PI) / nA;
  done02++; grayPut(gOne02, one, 0, one.reduce((m, v) => Math.max(m, v), 1e-9)); grayPut(gSum02, img02, 0, img02.reduce((m, v) => Math.max(m, v), 1e-9));
}

function draw() {
  roomBg();
  hudTitle('逆投影：通ってきた線に沿って塗り戻し、重ねる', '↑↓ 角度の数　1 円　2 点　3 頭の模型　スペース 止める／進める　N 1 つだけ進める　R 最初から　S 保存');
  let nA = rows02.length;
  if (run02) { acc02 += (nA / 3.5) * Math.min(deltaTime, 50) / 1000; let k = 0; while (acc02 >= 1 && k < 4) { addOne(); acc02 -= 1; k++; } }   // 全部で約 3.5 秒
  let sz = Math.min(360, (width - 160) / 3, height - 420), y0 = 130, X = (k) => 40 + k * (sz + 40);
  grayDraw(gTrue02, X(0), y0, sz, sz); grayDraw(gOne02, X(1), y0, sz, sz); grayDraw(gSum02, X(2), y0, sz, sz);
  note('もとの断面', X(0), y0 - 10, INK, 15); note('今の角度の投影を塗り戻したもの', X(1), y0 - 10, INK, 15); note('重ねた絵（明るさは最大値に合わせる）', X(2), y0 - 10, INK, 15);
  if (done02 > 0) { let th = (Math.PI * (done02 - 1)) / nA, cx = X(1) + sz / 2, cy = y0 + sz / 2, r = sz / 2; stroke(...AMB); strokeWeight(2); arrowLine(cx + Math.sin(th) * r * 0.98, cy + Math.cos(th) * r * 0.98, cx + Math.sin(th) * r * 0.62, cy + Math.cos(th) * r * 0.62, 10); tagNote('θ = ' + fmtN((th * 180) / Math.PI, 0) + '°', X(1) + 14, y0 + sz - 14, AMB, 14); }
  tagNote('角度 ' + done02 + ' / ' + nA, X(2) + 14, y0 + sz - 14, AMB, 14);
  // ---- 下：真ん中の横の線に沿った明るさ
  let g = { x: 90, y: y0 + sz + 50, w: Math.max(300, width - 560), h: Math.max(120, height - y0 - sz - 120), x0: -CM, x1: CM, y0: 0, y1: 1.05 };
  plotAxes(g, '中心の横線の上の位置 x [cm]', '明るさ（それぞれ最大値を 1 に）', [-10, -5, 0, 5, 10], [0, 0.5, 1]);
  let j = NG02 / 2, xs = [], a = [], b = []; for (let i = 0; i < NG02; i++) { xs.push((((i + 0.5) / NG02) * 2 - 1) * CM); a.push(true02[j * NG02 + i]); b.push(img02[j * NG02 + i]); }
  let ma = Math.max(1e-9, ...a), mb = Math.max(1e-9, ...b); drawCurve(g, a.map((v) => v / ma), INK, 1.5, xs); drawCurve(g, b.map((v) => v / mb), ICE, 2.5, xs);
  let lg = [[INK, 'もとの断面'], [ICE, '逆投影（重ねた絵）']];
  if (shape02 === 2 && done02 === nA) { let r0 = 0.04, c = []; for (let x of xs) { let r = Math.abs(x / CM); c.push(Math.min(1.04, (0.5 * Math.PI * r0 * r0) / Math.max(1e-6, r) / mb)); } drawCurve(g, c, AMB, 1.5, xs); lg.push([AMB, '1/r の曲線']); }
  legend(g.x + g.w * 0.56, g.y + g.h - 58, lg);
  let tx = g.x + g.w + 40, ty = g.y + 10;
  note(shape02 === 2 ? '点のまわりに 1/r のにじみができる' : '形は出るが、全体にぼける', tx, ty, AMB, 16);
  note('何もないはずの外側も明るい', tx, ty + 28, INK, 14); note('→ 塗り戻した線が、そこも通るから', tx, ty + 50, INK, 14);
  note('角度が少ないと、放射状の筋が見える', tx, ty + 78, INK, 14); note('ぼけを消す工夫は、次の 03 で', tx, ty + 106, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { ni02 = Math.min(NLIST02.length - 1, ni02 + 1); resetAll(); }
  if (key === DOWN_ARROW) { ni02 = Math.max(0, ni02 - 1); resetAll(); }
  if (key === '1' || key === '2' || key === '3') { shape02 = +key; resetAll(); }
  if (key === ' ') run02 = !run02;
  if (key === 'n' || key === 'N') { run02 = false; if (done02 >= rows02.length) resetAll(); addOne(); }
  if (key === 'r' || key === 'R') { shape02 = 3; ni02 = 5; run02 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('backprojection', 'png');
  return false;
}

// やってみよう
// 1. 角度の数を 2 → 4 → 8 と増やそう。いくつから形が分かる？
// 2. 2 の「点」で、にじみの形を 1/r の曲線とくらべよう
// 3. 1 の「円」では、円の外の明るさは中心の何割くらい残っている？
// 4. ★ addOne の one[i] を one[i] * one[i] にすると、絵はどう変わる？（正しい再構成ではないが、交わる所が強まる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let D = [{ x: 0, y: 0, a: 0.3, b: 0.3, phi: 0, mu: 0.2 }], n = 64, rows = sinoAll(D, 90, 128), b = reconAll(rows, n), f = reconAll(rows, n, rampKernel(128, 2 / 128)), out = 32 * n + 51;
  check('円の外（r ≒ 0.61）では、フィルタなしの逆投影のほうがずっと明るい（' + fmtN(b[out], 3) + ' と ' + fmtN(f[out], 3) + '）= ぼけ', b[out] > 0.05 && Math.abs(f[out]) < 0.2 * b[out]);
  let P = [{ x: 0, y: 0, a: 0.1, b: 0.1, phi: 0, mu: 1 }], bp = reconAll(sinoAll(P, 128, 128), n), ok = true;
  for (let i of [44, 48, 52, 58]) { let r = Math.hypot((i + 0.5) / 32 - 1, 0.5 / 32), th = (Math.PI * 0.01) / r; if (Math.abs(bp[32 * n + i] - th) > 0.04 * th) ok = false; }
  check('小さな円の逆投影は、離れた所で 面積 × μ / r（1/r のにじみ、4 か所で ±4 %）', ok);
  let c = b[32 * n + 32]; check('円の中心の値 = 直径 × μ × π（どの角度でも、直径の線が通るから。±2 %）', Math.abs(c - 0.6 * 0.2 * Math.PI) < 0.02 * 0.6 * 0.2 * Math.PI);
  let few = reconAll(sinoAll(P, 4, 128), n), on = few[32 * n + 58], off = few[Math.round(32 - 26 * Math.sin(0.39)) * n + Math.round(32 + 26 * Math.cos(0.39))];
  check('角度が 4 つだと、線の上だけ明るい筋になる（筋の上 ' + fmtN(on, 3) + '、すきま ' + fmtN(off, 3) + '）', on > 0.05 && off < 0.02);
  let r2 = sinoAll(D.concat(P), 24, 64), s1 = reconAll(sinoAll(D, 24, 64), 32), s2 = reconAll(sinoAll(P, 24, 64), 32), s3 = reconAll(r2, 32);
  check('逆投影は線形：2 つの物の逆投影 = それぞれの逆投影の足し算（1e-9）', s3.every((v, i) => near(v, s1[i] + s2[i], 1e-9)) && s3[16 * 32 + 16] > 0.1);
  check('円の逆投影は、たて横どちらで見ても同じ（回しても変わらない、±1 %）', Math.abs(b[32 * n + 45] - b[45 * n + 32]) < 0.01 * b[32 * n + 45]);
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
