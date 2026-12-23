// ============================================
// 04 投影切断面定理 ─ 断面を角度 θ から透かした投影の「1 次元フーリエ変換」は、
// 断面の「2 次元フーリエ変換」を、中心を通る角度 θ の直線で切った値と同じになる。
// だから、角度を変えて測ることは、周波数の世界を直線で 1 本ずつ埋めていくこと。全部埋まれば、逆変換で断面にもどせる。
// 右のグラフ：線 = 断面の 2 次元フーリエ変換（だ円の閉じた式、ベッセル関数 J1）、点 = 投影の FFT。2 つは重なる
// （フーリエ変換そのものの話は series5 へ）
// ← → 角度　スペース 回す／止める　1 円　2 円 2 つ　3 頭の模型　C 埋めた線を消す　R 最初から　S 保存
// ============================================

const NS04 = 128, NG04 = 128, KM04 = 16; // 検出器 128 個（−1〜1）、表示する周波数は ±16（座標 1 = 10 cm あたりの波の数）
const NLINE04 = 36;                      // ★ 1 周（180°）で埋める直線の数
let shape04 = 3, th04 = 0.35, run04 = true, seen04 = [], gBody04, gFreq04, list04 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gBody04 = grayNew(NG04, NG04); gFreq04 = grayNew(64, 64); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shapeOf(k) { return k === 1 ? [{ x: 0, y: 0, a: 0.3, b: 0.3, phi: 0, mu: 0.4 }] : k === 2 ? [{ x: -0.35, y: 0, a: 0.12, b: 0.12, phi: 0, mu: 0.5 }, { x: 0.35, y: 0, a: 0.12, b: 0.12, phi: 0, mu: 0.5 }] : headModel(); }
function resetAll() {
  list04 = shapeOf(shape04); seen04 = []; let im = rasterEll(list04, NG04, 3); grayPut(gBody04, im, 0, 0.5);
  let z = new Float64Array(NG04 * NG04), o = new Float64Array(64 * 64); fft2d(im, z, NG04, false);        // 絵のマスから計算した 2 次元 FFT（大きさの対数を表示）
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { let u = (i - 32 + NG04) % NG04, v = (32 - j + NG04) % NG04, q = v * NG04 + u, qq = ((NG04 - v) % NG04) * NG04 + u; o[j * 64 + i] = Math.log10(1e-5 + (Math.hypot(im[qq], z[qq]) * 4) / (NG04 * NG04)); }
  grayPut(gFreq04, o, -4, 0);
}
// ---- 式
function besJ1(x) {                      // ベッセル関数 J1（有理式の近似、誤差 1e-7 くらい）
  let a = Math.abs(x), y, r;
  if (a < 8) { y = x * x; return (x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 + y * -30.16036606)))))) / (144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))); }
  let z = 8 / a, xx = a - 2.356194491; y = z * z;
  r = Math.sqrt(0.636619772 / a) * (Math.cos(xx) * (1 + y * (0.00183105 + y * (-0.00003516396496 + y * (0.000002457520174 + y * -0.000000240337019)))) - z * Math.sin(xx) * (0.04687499995 + y * (-0.0002002690873 + y * (0.000008449199096 + y * (-0.00000088228987 + y * 0.000000105787412)))));
  return x < 0 ? -r : r;
}
function exactFt(list, kx, ky) {         // だ円の 2 次元フーリエ変換（閉じた式）：μ·a·b·J1(2πq)/q、中心のずれは位相になる
  let re = 0, im = 0;
  for (let e of list) { let c = Math.cos(e.phi), s = Math.sin(e.phi), q = Math.hypot(e.a * (kx * c + ky * s), e.b * (-kx * s + ky * c)), m = e.mu * e.a * e.b * (q < 1e-9 ? Math.PI : besJ1(2 * Math.PI * q) / q), p = -2 * Math.PI * (kx * e.x + ky * e.y); re += m * Math.cos(p); im += m * Math.sin(p); }
  return [re, im];
}
function rowFt(row) {                    // 投影の FFT を、位置と幅をそろえた「フーリエ変換」に直す。m 番目の周波数は m / 2（検出器の幅の平均の影響 sinc も割って直す）
  let n = row.length, ds = 2 / n, re = Float64Array.from(row), im = new Float64Array(n), out = []; fftRun(re, im, false);
  for (let m = 0; m < n / 4; m++) { let k = m / 2, p = -2 * Math.PI * k * (ds / 2 - 1), sc = m ? Math.sin(Math.PI * k * ds) / (Math.PI * k * ds) : 1, c = (Math.cos(p) * ds) / sc, s = (Math.sin(p) * ds) / sc; out.push([re[m] * c - im[m] * s, re[m] * s + im[m] * c]); }
  return out;
}

function draw() {
  roomBg();
  hudTitle('投影切断面定理：投影の FFT = 2 次元フーリエ変換の切り口', '← → 角度　スペース 回す／止める　1 円　2 円 2 つ　3 頭の模型　C 埋めた線を消す　R 最初から　S 保存');
  if (run04) th04 = (th04 + (0.35 * Math.min(deltaTime, 50)) / 1000) % Math.PI;
  let k = Math.floor((th04 / Math.PI) * NLINE04); if (!seen04.includes(k)) seen04.push(k);
  let sz = Math.min(330, (width - 180) / 3, height - 440), y0 = 128, x1 = 50, x2 = x1 + sz + 60, c = Math.cos(th04), s = Math.sin(th04), cx = x1 + sz / 2, cy = y0 + sz / 2, r = sz / 2;
  grayDraw(gBody04, x1, y0, sz, sz); note('断面（黄色の線の向きに透かす）', x1, y0 - 10, INK, 14);
  for (let q = -5; q <= 5; q++) { let u = (q / 5.5) * r; stroke(AMB[0], AMB[1], AMB[2], 130); strokeWeight(1); let h = Math.sqrt(Math.max(0, r * r - u * u)); line(cx + u * c + h * s, cy - u * s + h * c, cx + u * c - h * s, cy - u * s - h * c); }
  stroke(...MINT); strokeWeight(2.5); arrowLine(cx - r * c, cy + r * s, cx + r * c, cy - r * s, 12); note('s', cx + r * c * 0.86 + 8, cy - r * s * 0.86 - 8, MINT, 16);
  // ---- 周波数の世界
  let fx = x2 + sz / 2 + sz / 128, fy = y0 + sz / 2 + sz / 128; grayDraw(gFreq04, x2, y0, sz, sz); note('断面の 2 次元フーリエ変換（大きさの対数、中心 = 周波数 0）', x2, y0 - 10, INK, 14);
  for (let q of seen04) { let t = ((q + 0.5) * Math.PI) / NLINE04; stroke(MINT[0], MINT[1], MINT[2], 90); strokeWeight(1); line(fx - r * 0.97 * Math.cos(t), fy + r * 0.97 * Math.sin(t), fx + r * 0.97 * Math.cos(t), fy - r * 0.97 * Math.sin(t)); }
  stroke(...AMB); strokeWeight(3); line(fx - r * 0.97 * c, fy + r * 0.97 * s, fx + r * 0.97 * c, fy - r * 0.97 * s);
  tagNote('埋めた直線 ' + seen04.length + ' / ' + NLINE04, x2 + 14, y0 + sz - 14, MINT, 14);
  // ---- 右：説明
  let tx = x2 + sz + 44, ft = rowFt(sinoRow(list04, th04, NS04)), ex = ft.map((v, m) => exactFt(list04, (m / 2) * c, (m / 2) * s)), F0 = Math.abs(ft[0][0]), worst = 0; for (let m = 0; m < 32; m++) worst = Math.max(worst, Math.hypot(ft[m][0] - ex[m][0], ft[m][1] - ex[m][1]));
  note('θ = ' + fmtN((th04 * 180) / Math.PI, 0) + '°', tx, y0 + 16, AMB, 18);
  note('① 左の断面を θ から透かして、投影を測る', tx, y0 + 50, INK, 14); note('② 投影を FFT する（下の点）', tx, y0 + 76, INK, 14); note('③ 中央の図の黄色い直線の上の値（下の線）と同じ', tx, y0 + 102, INK, 14);
  note('2 つの差の最大：周波数 0 の値の ' + fmtN((worst / F0) * 100, 2) + ' %', tx, y0 + 138, ICE, 15);
  note('直線は中心の近くで混み、外側はすきまが広い', tx, y0 + 174, DIMC, 13); note('→ 外側（高い周波数）を強めてつり合わせるのが、', tx, y0 + 196, DIMC, 13); note('　 03 のランプフィルタ', tx, y0 + 218, DIMC, 13);
  // ---- 下：投影と、フーリエ変換の比べ
  let gy = y0 + sz + 56, gh = Math.max(110, height - gy - 90), row = sinoRow(list04, th04, NS04), top = Math.max(0.05, ...row) * 1.1;
  let g1 = { x: 80, y: gy, w: sz - 30, h: gh, x0: -CM, x1: CM, y0: 0, y1: Math.ceil(top * CM) }; plotAxes(g1, '検出器の位置 s [cm]', '投影', [-10, 0, 10], [0, g1.y1]);
  drawCurve(g1, Array.from(row, (v) => v * CM), MINT, 2, Array.from(row, (v, j) => (((j + 0.5) / NS04) * 2 - 1) * CM));
  let g2 = { x: x2 + 20, y: gy, w: width - x2 - 80, h: gh, x0: 0, x1: KM04, y0: -0.5 * F0, y1: F0 * 1.05 }; plotAxes(g2, '周波数 [10 cm あたりの波の数]', 'フーリエ変換の実部（線 = 2 次元の切り口、点 = 投影の FFT）', [0, 4, 8, 12, 16], [0]);
  stroke(...LINEC); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0)); let cu = [], xs = []; for (let u = 0; u <= KM04; u += 0.08) { xs.push(u); cu.push(exactFt(list04, u * c, u * s)[0]); } drawCurve(g2, cu, AMB, 2, xs);
  noStroke(); fill(...ICE); for (let m = 0; m < 32; m++) ellipse(gX(g2, m / 2), gY(g2, ft[m][0]), 7, 7);
  legend(g2.x + g2.w - 250, g2.y + 18, [[AMB, '2 次元フーリエ変換の切り口'], [ICE, '投影の FFT']]);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run04 = !run04;
  if (key === RIGHT_ARROW) { run04 = false; th04 = (th04 + Math.PI / 36) % Math.PI; }
  if (key === LEFT_ARROW) { run04 = false; th04 = (th04 + Math.PI - Math.PI / 36) % Math.PI; }
  if (key === '1' || key === '2' || key === '3') { shape04 = +key; resetAll(); }
  if (key === 'c' || key === 'C') seen04 = [];
  if (key === 'r' || key === 'R') { shape04 = 3; th04 = 0.35; run04 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('fourier_slice', 'png');
  return false;
}

// やってみよう
// 1. 2 の「円 2 つ」で、θ = 0° と 90° の切り口をくらべよう。波うち方がちがうのはなぜ？
// 2. 1 の「円」では、角度を変えても切り口が変わらない。なぜ？
// 3. 回しながら、埋めた直線の外側のすきまを見よう。細かい部品を見分けるには、角度をどれだけ増やせばよい？
// 4. ★ NLINE04 を 12 にすると、埋まらないすきまはどのくらい残る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let J = (x) => { let s = 0, n = 400; for (let i = 0; i <= n; i++) { let t = (Math.PI * i) / n; s += (i === 0 || i === n ? 0.5 : 1) * Math.cos(t - x * Math.sin(t)); } return s / n; }, jw = 0; for (let x = 0; x <= 60; x += 0.7) jw = Math.max(jw, Math.abs(besJ1(x) - J(x)));
  check('ベッセル関数 J1 の近似 = 積分の定義 (1/π)∫cos(t − x·sin t)dt（0〜60、誤差 < 1e-6）', jw < 1e-6 && besJ1(1) > 0.4);
  let cmp = (L, th) => { let f = rowFt(sinoRow(L, th, NS04)), w = 0; for (let m = 0; m < 24; m++) { let e = exactFt(L, (m / 2) * Math.cos(th), (m / 2) * Math.sin(th)); w = Math.max(w, Math.hypot(f[m][0] - e[0], f[m][1] - e[1])); } return w / Math.abs(f[0][0]); };
  let d = Math.max(...[0, 0.6, 1.9].map((t) => cmp([{ x: 0.2, y: -0.1, a: 0.3, b: 0.3, phi: 0, mu: 0.4 }], t))), h = Math.max(...[0.2, 1.3, 2.5].map((t) => cmp(headModel(), t)));
  check('円：投影の FFT = 2 次元フーリエ変換の切り口（J1 の式）。差は周波数 0 の値の ' + fmtN(d * 100, 2) + ' %（1 % 未満）', d < 0.01);
  check('頭の模型でも、3 つの角度で差は ' + fmtN(h * 100, 2) + ' %（1 % 未満）', h < 0.01 && h > 0);
  let f0 = exactFt(headModel(), 0, 0), tot = headModel().reduce((t, e) => t + Math.PI * e.a * e.b * e.mu, 0); check('周波数 0 の値 = 断面の合計（投影の面積）', near(f0[0], tot, 1e-9) && near(rowFt(sinoRow(headModel(), 1, NS04))[0][0], tot, 1e-9));
  let n = 32, im = rasterEll(headModel(), n, 2), z = new Float64Array(n * n), col = new Float64Array(n), ci = new Float64Array(n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) col[i] += im[j * n + i];
  fft2d(im, z, n, false); fftRun(col, ci, false); let w = 0; for (let i = 0; i < n; i++) w = Math.max(w, Math.hypot(col[i] - im[i], ci[i] - z[i]));
  check('マスの絵でも成り立つ：たてに足した列の FFT = 2 次元 FFT の 0 行目（1e-9）', w < 1e-9 && Math.abs(col[1]) > 0.01);
  let a = exactFt(headModel(), 3, 2), b = exactFt(headModel(), -3, -2); check('実数の絵なので、反対側の周波数は複素共役（実部が同じ、虚部が逆）', near(a[0], b[0], 1e-12) && near(a[1], -b[1], 1e-12));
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
// ---- 高速フーリエ変換（基数 2）。inv = true で逆変換（1/n つき）
function fftRun(re, im, inv) {           // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = ((inv ? 2 : -2) * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function fft2d(re, im, n, inv) {         // 2 次元：行ごとに 1 次元、つぎに列ごとに 1 次元
  let a = new Float64Array(n), b = new Float64Array(n);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { a[i] = re[j * n + i]; b[i] = im[j * n + i]; } fftRun(a, b, inv); for (let i = 0; i < n; i++) { re[j * n + i] = a[i]; im[j * n + i] = b[i]; } }
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { a[j] = re[j * n + i]; b[j] = im[j * n + i]; } fftRun(a, b, inv); for (let j = 0; j < n; j++) { re[j * n + i] = a[j]; im[j * n + i] = b[j]; } }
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
