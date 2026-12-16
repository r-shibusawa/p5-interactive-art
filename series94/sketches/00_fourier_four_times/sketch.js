// ============================================
// 00 フーリエ変換は 4 回で元に戻る 【古典】
// 関数 f にフーリエ変換 F を 1 回、2 回、3 回、4 回とかけていく。2 回で左右が反転し（F²f(x) = f(−x)）、4 回で元に戻る（F⁴ = 1）。
// だから F の固有値は 1, −i, −1, i の 4 つしかない。エルミート関数 h_n は固有関数で、F h_n = (−i)^n·h_n。
// ここでは 128 点に区切った離散フーリエ変換（DFT）で計算する（DFT そのものはシリーズ 5）。
// 上の枠をドラッグ 関数を描く　0〜3 エルミート関数 h_0〜h_3　G ずらしたガウス関数　B 箱　S 画像を保存
// ============================================

const NPT00 = 128;                       // ★ 区切る点の数（偶数。x は −√N/2 から √N/2 まで、幅 1/√N きざみ）
const SHIFT00 = 1.2;                     // ★ G キーのガウス関数をずらす量
let four00 = null, fn00 = null, stage00 = [], name00 = 'h_0', herm00 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  four00 = dftCentered(NPT00);
  selfTest();
  setHermite00(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gridX00(j) { return (j - NPT00 / 2) / Math.sqrt(NPT00); }   // j 番目の点の x 座標
function dftCentered(n) {                // まん中を原点にした DFT：F[j][k] = e^(−2πi·x_j·x_k) / √n（x_j·x_k = (j − n/2)(k − n/2)/n）
  let m = cxmNew(n), s = 1 / Math.sqrt(n);
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { let a = (-2 * Math.PI * (((j - n / 2) * (k - n / 2)) % n)) / n; m.re[j * n + k] = s * Math.cos(a); m.im[j * n + k] = s * Math.sin(a); }
  return m;
}
function sampleHermite00(n) { let re = new Float64Array(NPT00), im = new Float64Array(NPT00); for (let j = 0; j < NPT00; j++) re[j] = hermiteFns(gridX00(j), n)[n]; return [re, im]; }
function setFn00(f, nm, h) { fn00 = f; name00 = nm; herm00 = h; stage00 = [f]; for (let k = 1; k <= 4; k++) stage00.push(cxmApply(four00, stage00[k - 1][0], stage00[k - 1][1])); }
function setHermite00(n) { setFn00(sampleHermite00(n), 'h_' + n, n); }
function maxDiff00(a, b, flip) { let d = 0; for (let j = 0; j < NPT00; j++) { let k = flip ? (NPT00 - j) % NPT00 : j; d = Math.max(d, Math.abs(a[0][j] - b[0][k]), Math.abs(a[1][j] - b[1][k])); } return d; }
function eigDiff00(n) {                  // |F h_n − (−i)^n·h_n| のいちばん大きい値
  let h = sampleHermite00(n), g = cxmApply(four00, h[0], h[1]), er = [1, 0, -1, 0][n % 4], ei = [0, -1, 0, 1][n % 4], d = 0;
  for (let j = 0; j < NPT00; j++) d = Math.max(d, Math.abs(g[0][j] - er * h[0][j]), Math.abs(g[1][j] - ei * h[0][j]));
  return d;
}

function plot00(f, x, y, w, h, ttl, sub) {
  panelBox(x, y, w, h);
  stroke(...LINEC); strokeWeight(1); line(x, y + h / 2, x + w, y + h / 2); line(x + w / 2, y, x + w / 2, y + h);
  let sc = (h / 2 - 12) / 1.5;
  for (let part = 1; part >= 0; part--) {
    stroke(...(part ? SEAC : MAGC)); strokeWeight(part ? 1.5 : 2.2); noFill(); beginShape();
    for (let j = 0; j < NPT00; j++) vertex(x + (w * (j + 0.5)) / NPT00, y + h / 2 - clampv(f[part][j] * sc, -h / 2 + 3, h / 2 - 3));
    endShape();
  }
  note(ttl, x + 10, y + 20, INK, 15); if (sub) note(sub, x + 10, y + h - 10, DIMC, 12);
}
function draw() {
  paperBg();
  hudTitle('フーリエ変換は 4 回で元に戻る', '上の枠をドラッグ 関数を描く　0〜3 エルミート関数　G ずらしたガウス関数　B 箱　S 保存', '【古典】F² は左右の反転、F⁴ = 1。固有値は 1, −i, −1, i だけ');
  let x0 = 30, w = width - 60, top = 100, hTop = Math.min(250, height * 0.3);
  plot00(stage00[0], x0, top, w, hTop, 'f（今の関数：' + name00 + '）', 'マゼンタ = 実部　緑 = 虚部　　横軸 x は −' + fmtN(Math.sqrt(NPT00) / 2, 2) + ' 〜 ' + fmtN(Math.sqrt(NPT00) / 2, 2));
  let gw = (w - 30) / 4, y2 = top + hTop + 36, h2 = Math.min(210, height - y2 - 150);
  const lab = ['F f', 'F² f', 'F³ f', 'F⁴ f'];
  for (let k = 1; k <= 4; k++) {
    let xk = x0 + (k - 1) * (gw + 10);
    plot00(stage00[k], xk, y2, gw, h2, lab[k - 1], k === 2 ? 'f(−x) との差 ' + maxDiff00(stage00[2], stage00[0], true).toExponential(1) : k === 4 ? 'f との差 ' + maxDiff00(stage00[4], stage00[0], false).toExponential(1) : '');
    if (k < 4) { stroke(...INK); strokeWeight(1.5); arrowLine(xk + gw - 2, y2 - 14, xk + gw + 12, y2 - 14, 7); }
  }
  let ty = y2 + h2 + 30;
  note('F を 1 回かけるたびに、時計の針のように 90° 回っていく（位置 x → 波の数 ξ → −x → −ξ → x）', x0, ty, INK, 14);
  if (herm00 >= 0) {
    const ev = ['1', '−i', '−1', 'i'][herm00 % 4];
    note('エルミート関数 ' + name00 + ' は形が変わらず、' + ev + ' 倍されるだけ（固有関数）：|F h − (' + ev + ')·h| の最大 = ' + eigDiff00(herm00).toExponential(1), x0, ty + 24, MAGC, 14);
  } else note('描いた関数は固有関数ではないので、F f は別の形になる。でも 4 回で必ず戻る', x0, ty + 24, MAGC, 14);
  note('固有値 λ は λ⁴ = 1 をみたす → 1, −i, −1, i。h_0, h_1, h_2, h_3 がそれぞれの固有関数（h_4 はまた 1）', x0, ty + 48, DIMC, 13);
  drawSelfTest();
}
function mouseDragged() {                // 上の枠の中でドラッグ：その点の高さを書きかえる（実数の関数）
  let x0 = 30, w = width - 60, top = 100, hTop = Math.min(250, height * 0.3);
  if (mouseY < top || mouseY > top + hTop || mouseX < x0 || mouseX > x0 + w) return;
  let j = clampv(Math.floor(((mouseX - x0) / w) * NPT00), 0, NPT00 - 1), v = clampv((top + hTop / 2 - mouseY) / ((hTop / 2 - 12) / 1.5), -1.5, 1.5);
  let re = Float64Array.from(fn00[0]), im = new Float64Array(NPT00);
  for (let d = -2; d <= 2; d++) { let k = j + d; if (k >= 0 && k < NPT00) re[k] += (v - re[k]) * (d === 0 ? 1 : 0.5); }
  setFn00([re, im], '描いた関数', -1);
}
function keyPressed() {
  if (key >= '0' && key <= '3') setHermite00(Number(key));
  else if (key === 'g' || key === 'G') { let re = new Float64Array(NPT00); for (let j = 0; j < NPT00; j++) re[j] = 1.2 * Math.exp(-Math.PI * Math.pow(gridX00(j) - SHIFT00, 2)); setFn00([re, new Float64Array(NPT00)], 'ずらしたガウス関数', -1); }
  else if (key === 'b' || key === 'B') { let re = new Float64Array(NPT00); for (let j = 0; j < NPT00; j++) re[j] = Math.abs(gridX00(j)) < 0.8 ? 1 : 0; setFn00([re, new Float64Array(NPT00)], '箱', -1); }
  else if (key === 's' || key === 'S') saveCanvas('fourier_four_times', 'png');
}

// やってみよう
// 1. 0, 1, 2, 3 を押して、F f の実部と虚部がどう入れかわるかを見よう。h_1 では F f が −i 倍（実部が虚部に移る）。
// 2. G（ずらしたガウス関数）：F f は「波がかかったガウス関数」になる。ずらすことと波をかけることが入れかわっている（次の 01）。
// 3. 上の枠に好きな形を描こう。左右対称でない形でも、F² f は必ず左右反転、F⁴ f は元どおり。
// 4. ★ SHIFT00 を大きくすると、F f の波は細かくなる？ 粗くなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = NPT00, f2 = cxmMul(four00, four00), f4 = cxmMul(f2, f2), refl = cxmNew(n);
  for (let j = 0; j < n; j++) refl.re[j * n + ((n - j) % n)] = 1;
  check('F⁴ = 1（128 × 128 の行列で、ずれ ' + cxmDiff(f4, cxmId(n)).toExponential(1) + ' < 1e-9）', cxmDiff(f4, cxmId(n)) < 1e-9);
  check('F² = 左右の反転 x → −x（ずれ < 1e-9）', cxmDiff(f2, refl) < 1e-9);
  check('F はユニタリ：F·F† = 1（ずれ < 1e-9）', cxmDiff(cxmMul(four00, cxmAdj(four00)), cxmId(n)) < 1e-9);
  let worst = 0; for (let k = 0; k <= 3; k++) worst = Math.max(worst, eigDiff00(k));
  check('エルミート関数 h_0〜h_3 は固有関数：F h_n = (−i)^n·h_n（ずれ ' + worst.toExponential(1) + ' < 1e-6）', worst < 1e-6);
  let orth = 0; for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) { let s = 0; for (let j = 0; j < n; j++) { let h = hermiteFns(gridX00(j), 3); s += h[a] * h[b]; } orth = Math.max(orth, Math.abs(s / Math.sqrt(n) - (a === b ? 1 : 0))); }
  check('h_0〜h_3 は互いに直交して長さ 1（区分求積で、ずれ ' + orth.toExponential(1) + ' < 1e-9）', orth < 1e-9);
  let box = new Float64Array(n); for (let j = 0; j < n; j++) box[j] = Math.abs(gridX00(j)) < 0.8 ? 1 : 0;
  let g = cxmApply(four00, box, new Float64Array(n)), e0 = 0, e1 = 0; for (let j = 0; j < n; j++) { e0 += box[j] * box[j]; e1 += g[0][j] * g[0][j] + g[1][j] * g[1][j]; }
  check('箱の関数：F をかけても 2 乗の和は同じ（' + fmtN(e0, 6) + ' = ' + fmtN(e1, 6) + '）で、形は変わる', near(e0, e1, 1e-9) && maxDiff00(g, [box, new Float64Array(n)], false) > 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「ヴェイユ表現の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（干渉縞の色：あたたかい白の紙、深いプラム色の文字、マゼンタと海の緑）
const PAPERC = [250, 246, 239];          // 背景
const INK = [62, 30, 66];                // 文字（プラム）
const MAGC = [196, 38, 120], SEAC = [22, 132, 116], OKC = [22, 132, 116], BADC = [200, 48, 48];
const DIMC = [128, 108, 128], PANEL = [255, 253, 249], LINEC = [222, 210, 214], GOLDC = [190, 130, 20];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function fmtCx(re, im, d) {              // 複素数を「0.5 − 0.87i」の形に
  d = d === undefined ? 2 : d; let e = 0.5 * Math.pow(10, -d);
  if (Math.abs(im) < e) return fmtN(re, d); if (Math.abs(re) < e) return fmtN(im, d) + 'i';
  return fmtN(re, d) + (im < 0 ? ' − ' : ' + ') + fmtN(Math.abs(im), d) + 'i';
}
function hudTitle(t, sub, tier) {        // 左上の見出し、操作の説明、確かさの段（【古典】など）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
  if (tier) { fill(...SEAC); textSize(13); text(tier, 30, 84); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); }
function paperBg() { background(...PAPERC); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let d = Math.hypot(x2 - x1, y2 - y1); if (!(d > 0.5)) return;
  let ux = (x2 - x1) / d, uy = (y2 - y1) / d; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
const PRIME_LIST = [3, 5, 7, 11, 13, 17, 19, 23];   // このシリーズで使う奇素数
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
// ---- 複素数の行列（n × n。実部 re と虚部 im を別々の配列に、行ごとに並べる）
function cxmNew(n) { return { n, re: new Float64Array(n * n), im: new Float64Array(n * n) }; }
function cxmId(n) { let m = cxmNew(n); for (let i = 0; i < n; i++) m.re[i * n + i] = 1; return m; }
function cxmMul(a, b) {
  let n = a.n, c = cxmNew(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    let ar = a.re[i * n + k], ai = a.im[i * n + k]; if (ar === 0 && ai === 0) continue;
    for (let j = 0; j < n; j++) { let br = b.re[k * n + j], bi = b.im[k * n + j]; c.re[i * n + j] += ar * br - ai * bi; c.im[i * n + j] += ar * bi + ai * br; }
  }
  return c;
}
function cxmAdj(a) { let n = a.n, c = cxmNew(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.re[j * n + i] = a.re[i * n + j]; c.im[j * n + i] = -a.im[i * n + j]; } return c; }   // 転置して共役（ユニタリ行列ならこれが逆行列）
function cxmScale(a, sr, si) { let c = cxmNew(a.n); for (let k = 0; k < a.re.length; k++) { c.re[k] = a.re[k] * sr - a.im[k] * si; c.im[k] = a.re[k] * si + a.im[k] * sr; } return c; }
function cxmDiff(a, b) { let d = 0; for (let k = 0; k < a.re.length; k++) d = Math.max(d, Math.abs(a.re[k] - b.re[k]), Math.abs(a.im[k] - b.im[k])); return d; }   // いちばん大きい成分の差
function cxmTrace(a) { let r = 0, i = 0; for (let k = 0; k < a.n; k++) { r += a.re[k * a.n + k]; i += a.im[k * a.n + k]; } return [r, i]; }
function cxmPow(a, e) { let r = cxmId(a.n); for (let k = 0; k < e; k++) r = cxmMul(r, a); return r; }
function cxmApply(a, vr, vi) {            // 行列 × ベクトル → [実部, 虚部]
  let n = a.n, or = new Float64Array(n), oi = new Float64Array(n);
  for (let i = 0; i < n; i++) { let sr = 0, si = 0; for (let j = 0; j < n; j++) { let ar = a.re[i * n + j], ai = a.im[i * n + j]; sr += ar * vr[j] - ai * vi[j]; si += ar * vi[j] + ai * vr[j]; } or[i] = sr; oi[i] = si; }
  return [or, oi];
}
function cxmScalarRatio(a, b) {           // a = c·b となる複素数 c を探す（なければ null）。[実部, 虚部, ずれ]
  let best = -1, bm = 0; for (let k = 0; k < b.re.length; k++) { let m = b.re[k] * b.re[k] + b.im[k] * b.im[k]; if (m > bm) { bm = m; best = k; } }
  if (best < 0 || bm < 1e-18) return null;
  let cr = (a.re[best] * b.re[best] + a.im[best] * b.im[best]) / bm, ci = (a.im[best] * b.re[best] - a.re[best] * b.im[best]) / bm;
  return [cr, ci, cxmDiff(a, cxmScale(b, cr, ci))];
}
function cxRankOf(rows, ncol, tol) {      // 複素数の行列（rows[i] = [re 配列, im 配列]）の階数：ピボットつきの掃き出し
  let m = rows.map((r) => [Float64Array.from(r[0]), Float64Array.from(r[1])]), rk = 0; tol = tol || 1e-9;
  for (let c = 0; c < ncol && rk < m.length; c++) {
    let bi = -1, bv = tol; for (let i = rk; i < m.length; i++) { let v = Math.hypot(m[i][0][c], m[i][1][c]); if (v > bv) { bv = v; bi = i; } }
    if (bi < 0) continue;
    let t = m[rk]; m[rk] = m[bi]; m[bi] = t;
    let pr = m[rk][0][c], pi = m[rk][1][c], pm = pr * pr + pi * pi;
    for (let i = rk + 1; i < m.length; i++) {
      let xr = m[i][0][c], xi = m[i][1][c]; if (xr === 0 && xi === 0) continue;
      let fr = (xr * pr + xi * pi) / pm, fi = (xi * pr - xr * pi) / pm;
      for (let j = c; j < ncol; j++) { let ur = m[rk][0][j], ui = m[rk][1][j]; m[i][0][j] -= fr * ur - fi * ui; m[i][1][j] -= fr * ui + fi * ur; }
    }
    rk++;
  }
  return rk;
}
// ---- エルミート関数 h_n(x) = c_n·H_n(√(2π)·x)·e^(−πx²)（∫ h_n² dx = 1）。フーリエ変換 f^(ξ) = ∫ f(x)·e^(−2πi xξ) dx の固有関数
function hermiteFns(x, nmax) {           // h_0(x)…h_nmax(x) を漸化式で（数値的に安定）
  let s = Math.sqrt(2 * Math.PI) * x, out = [Math.pow(2, 0.25) * Math.exp(-Math.PI * x * x)];
  if (nmax >= 1) out.push(Math.sqrt(2) * s * out[0]);
  for (let n = 2; n <= nmax; n++) out.push(Math.sqrt(2 / n) * s * out[n - 1] - Math.sqrt((n - 1) / n) * out[n - 2]);
  return out;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
