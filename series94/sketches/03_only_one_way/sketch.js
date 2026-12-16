// ============================================
// 03 表現は 1 つしかない 【古典】
// 「Z X = ω·X Z、X^p = Z^p = 1」をみたす p × p 行列の組 (X, Z) は、基底の取り替えを除いて 1 通りしかない
// （ストーン–フォン・ノイマンの定理（1931）の有限版）。
// ここでは乱数で作った行列 U で基底を取り替えた別の組 X′ = U X U⁻¹、Z′ = U Z U⁻¹ を作り、U を知らないふりをして、
// 「A X = X′ A、A Z = Z′ A」となる行列 A（つなぐ行列）を計算で見つける。A は定数倍を除いて U に一致し、ほかにはない。
// N 別の乱数　← → 素数 p（3, 5, 7）　S 画像を保存
// ============================================

let pIdx03 = 1;                          // ★ 最初の素数（1 → p = 5）
let seed03 = 3;                          // ★ U を作る乱数の種
let st03 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  st03 = solve03(PRIME_LIST[pIdx03], seed03);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function randomBasis03(p, seed) {        // 成分が複素ガウス乱数の p × p 行列（確率 1 で逆行列がある）
  seedRng(seed * 131 + p); let m = cxmNew(p);
  for (let k = 0; k < p * p; k++) { m.re[k] = randn(); m.im[k] = randn(); }
  return m;
}
function intertwiner03(xa, za, xb, zb, p) {   // 平均の方法：A = Σ_{a,b} (X′^a Z′^b)·(X^a Z^b)⁻¹ は、必ず A X = X′ A、A Z = Z′ A をみたす
  let acc = cxmNew(p), pa = cxmId(p), qa = cxmId(p);
  for (let a = 0; a < p; a++) {
    let pb = pa, qb = qa;
    for (let b = 0; b < p; b++) { let t = cxmMul(pb, cxmInv(qb)); for (let k = 0; k < p * p; k++) { acc.re[k] += t.re[k]; acc.im[k] += t.im[k]; } pb = cxmMul(pb, zb); qb = cxmMul(qb, za); }
    pa = cxmMul(xb, pa); qa = cxmMul(xa, qa);
  }
  return acc;
}
function nullDim03(xa, za, xb, zb, p) {  // 連立 1 次方程式「A X − X′ A = 0、A Z − Z′ A = 0」（未知数は A の p² 個の成分）の解の次元
  let rows = [], n = p * p;
  for (let pair of [[xa, xb], [za, zb]]) for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) {
    let re = new Float64Array(n), im = new Float64Array(n);
    for (let k = 0; k < p; k++) { re[i * p + k] += pair[0].re[k * p + j]; im[i * p + k] += pair[0].im[k * p + j]; re[k * p + j] -= pair[1].re[i * p + k]; im[k * p + j] -= pair[1].im[i * p + k]; }
    rows.push([re, im]);
  }
  return n - cxRankOf(rows, n, 1e-8);
}
function solve03(p, seed) {
  let u = randomBasis03(p, seed), ui = cxmInv(u), xa = opShift(p), za = opWave(p);
  let xb = cxmMul(cxmMul(u, xa), ui), zb = cxmMul(cxmMul(u, za), ui), a = intertwiner03(xa, za, xb, zb, p);
  let rat = cxmScalarRatio(a, u), an = rat ? cxmScale(a, rat[0] / (rat[0] * rat[0] + rat[1] * rat[1]), -rat[1] / (rat[0] * rat[0] + rat[1] * rat[1])) : a;
  return { p, u, xa, za, xb, zb, a, an, rat, nd: nullDim03(xa, za, xb, zb, p),
    resX: cxmDiff(cxmMul(a, xa), cxmMul(xb, a)), resZ: cxmDiff(cxmMul(a, za), cxmMul(zb, a)), rel: cxmDiff(cxmMul(zb, xb), cxmScale(cxmMul(xb, zb), psiRe(1, p), psiIm(1, p))) };
}

function draw() {
  paperBg();
  let s = st03, p = s.p, cell = Math.min(34, 150 / p, (height - 330) / (2 * p + 2));
  hudTitle('表現は 1 つしかない：別の組をつなぐ行列を見つける', 'N 別の乱数　← → 素数 p（3, 5, 7）　S 保存', '【古典】ストーン–フォン・ノイマンの定理（1931）の有限版。Z X = ω·X Z をみたす p 次元の組は本質的に 1 つ');
  let mw = p * cell, x1 = 50, x2 = x1 + mw + 40, y1 = 150, sc = 0.6;
  note('もとの組（ずらす・波をかける）', x1, 128, INK, 14);
  drawCxMat(s.xa, x1, y1, cell); noteC('X', x1 + mw / 2, y1 + mw + 14, INK, 14);
  drawCxMat(s.za, x2, y1, cell); noteC('Z', x2 + mw / 2, y1 + mw + 14, INK, 14);
  let y2 = y1 + mw + 70;
  note('基底を取り替えた別の組（見た目はぐちゃぐちゃ）', x1, y2 - 22, INK, 14);
  drawCxMat(s.xb, x1, y2, cell, sc); noteC('X′', x1 + mw / 2, y2 + mw + 14, MAGC, 14);
  drawCxMat(s.zb, x2, y2, cell, sc); noteC('Z′', x2 + mw / 2, y2 + mw + 14, MAGC, 14);
  note('それでも Z′X′ = ω·X′Z′（ずれ ' + s.rel.toExponential(1) + '）', x1, y2 + mw + 44, DIMC, 13);
  let x3 = x2 + mw + 110, x4 = x3 + Math.max(mw + 60, 270);
  stroke(...INK); strokeWeight(2); arrowLine(x2 + mw + 20, y1 + mw + 35, x3 - 20, y1 + mw + 35, 10);
  noteC('計算で', x2 + mw + 55, y1 + mw + 14, DIMC, 12); noteC('探す', x2 + mw + 55, y1 + mw + 56, DIMC, 12);
  note('見つけた A（定数で割ったもの）', x3, 128, SEAC, 14);
  drawCxMat(s.an, x3, y1, cell, sc); noteC('A ÷ c', x3 + mw / 2, y1 + mw + 14, SEAC, 14);
  note('かくしておいた U', x4, 128, INK, 14);
  drawCxMat(s.u, x4, y1, cell, sc); noteC('U', x4 + mw / 2, y1 + mw + 14, INK, 14);
  let tx = x3, ty = y2 - 6;
  note('A X = X′ A（ずれ ' + s.resX.toExponential(1) + '）　A Z = Z′ A（ずれ ' + s.resZ.toExponential(1) + '）', tx, ty, INK, 14);
  note('A = c·U、c = ' + (s.rat ? fmtCx(s.rat[0], s.rat[1], 3) : '?') + '　（A ÷ c と U の差 ' + (s.rat ? (s.rat[2] / Math.hypot(s.rat[0], s.rat[1])).toExponential(1) : '?') + '）', tx, ty + 26, SEAC, 14);
  note('条件をみたす A 全体の次元 = ' + s.nd + '　（' + p * p + ' 個の未知数、' + 2 * p * p + ' 本の式）', tx, ty + 52, MAGC, 14);
  note('→ つなぐ行列は定数倍を除いてただ 1 つ。', tx, ty + 78, INK, 14);
  note('2 つの組は同じものを別の基底で見ているだけ。', tx, ty + 100, DIMC, 13);
  note('次の 04・05 では、この「ただ 1 つ」から', tx, ty + 122, DIMC, 13);
  note('ヴェイユ表現の作用素が出てくる。', tx, ty + 142, DIMC, 13);
  phaseWheel(width - 70, height - 90, 24);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) pIdx03 = Math.min(2, pIdx03 + 1);
  else if (key === LEFT_ARROW) pIdx03 = Math.max(0, pIdx03 - 1);
  else if (key === 'n' || key === 'N') seed03++;
  else if (key === 's' || key === 'S') { saveCanvas('only_one_way', 'png'); return; }
  else return;
  st03 = solve03(PRIME_LIST[pIdx03], seed03);
}

// やってみよう
// 1. N を何回か押そう。X′ と Z′ は毎回まったくちがう行列になるが、次元はいつも 1。
// 2. A ÷ c と U を見くらべよう。色（偏角）も濃さ（絶対値）も同じになっている。
// 3. なぜ定数倍は決まらない？ A が条件をみたせば 2A も i·A もみたす。この「定数だけ決まらない」が 07 の符号の問題の正体。
// 4. X だけの条件（A X = X′ A）なら、解の次元はいくつになると思う？（ヒント：X と交換する行列は X の多項式）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5, 7]) {
    let s = solve03(p, 3);
    check('p = ' + p + '：見つけた A は A X = X′ A、A Z = Z′ A をみたす（ずれ < 1e-9）で、0 ではない', s.resX < 1e-9 && s.resZ < 1e-9 && s.rat !== null && Math.hypot(s.rat[0], s.rat[1]) > 1e-6);
    check('p = ' + p + '：A は U の定数倍（相対的なずれ < 1e-9）、解の次元は 1', s.rat[2] / Math.hypot(s.rat[0], s.rat[1]) < 1e-9 && s.nd === 1);
  }
  let p = 5, xa = opShift(p), za = opWave(p), u = randomBasis03(p, 9), ui = cxmInv(u);
  check('逆行列：U·U⁻¹ = 1（ずれ < 1e-9）', cxmDiff(cxmMul(u, ui), cxmId(p)) < 1e-9);
  let z2 = cxmMul(za, za);
  check('関係がちがう組（Z の代わりに Z²：Z²X = ω²·X Z²）へは、つなぐ行列がない（解の次元 0）', nullDim03(xa, za, xa, z2, p) === 0);
  check('X だけの条件なら解の次元は p = 5（X と交換する行列は 1, X, …, X⁴ の組み合わせ）', nullDim03(xa, xa, xa, xa, p) === 5);
  let s1 = solve03(5, 3), s2 = solve03(5, 3);
  check('同じ種なら同じ U（成分が一致）', cxmDiff(s1.u, s2.u) === 0);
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
// ---- 複素数を色で表す（色 = 偏角、濃さや大きさ = 絶対値）
function phaseRGB(ang) {                 // 偏角（ラジアン）→ 色。0 = マゼンタ、1/4 回転 = 金、半回転 = 緑、3/4 回転 = 青
  let t = ang / (2 * Math.PI); t = (t - Math.floor(t)) * 4;
  const stops = [[196, 38, 120], [214, 150, 20], [22, 132, 116], [60, 80, 190], [196, 38, 120]];
  let k = Math.min(3, Math.floor(t)), u = t - k, a = stops[k], b = stops[k + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
function drawFnDiscs(vr, vi, x0, y0, w, rmax, scl, labels) {   // F_p 上の関数：点ごとに円（半径 = 絶対値、色と針 = 偏角）
  let n = vr.length, dx = w / n;
  for (let k = 0; k < n; k++) {
    let cx = x0 + dx * (k + 0.5), m = Math.hypot(vr[k], vi[k]), r = Math.min(rmax, rmax * m * scl), a = Math.atan2(vi[k], vr[k]);
    stroke(...LINEC); strokeWeight(1); noFill(); circle(cx, y0, 2 * rmax);
    if (m > 1e-9) { let c = phaseRGB(a); noStroke(); fill(c[0], c[1], c[2], 220); circle(cx, y0, 2 * r); stroke(...INK); strokeWeight(1.5); line(cx, y0, cx + r * Math.cos(a), y0 - r * Math.sin(a)); }
    if (labels !== false && (n <= 13 || k % 2 === 0)) noteC('' + k, cx, y0 + rmax + 11, DIMC, 11);
  }
}
function drawCxMat(m, x0, y0, cell, scl) {   // 複素行列：ます目の色 = 偏角、濃さ = 絶対値
  let n = m.n; scl = scl || 1; noStroke();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let re = m.re[i * n + j], im = m.im[i * n + j], a = Math.min(1, Math.hypot(re, im) * scl);
    fill(...PANEL); rect(x0 + j * cell, y0 + i * cell, cell, cell);
    if (a > 1e-6) { let c = phaseRGB(Math.atan2(im, re)); fill(c[0], c[1], c[2], 255 * a); rect(x0 + j * cell, y0 + i * cell, cell, cell); }
  }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x0, y0, n * cell, n * cell);
}
function phaseWheel(cx, cy, r) {         // 色の見方：偏角の色の輪
  noStroke(); for (let k = 0; k < 48; k++) { let a = (k / 48) * 2 * Math.PI, c = phaseRGB(a); fill(...c); arc(cx, cy, 2 * r, 2 * r, -a - Math.PI / 48 - 0.02, -a + Math.PI / 48 + 0.02, PIE); }
  fill(...PAPERC); circle(cx, cy, r);
  noteC('1', cx + r + 9, cy, DIMC, 11); noteC('i', cx, cy - r - 9, DIMC, 11); noteC('−1', cx - r - 11, cy, DIMC, 11); noteC('−i', cx, cy + r + 9, DIMC, 11);
}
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
// ---- 有限体 F_p の計算（p は奇素数。数は 0〜p−1 の整数で表す）
function fpMod(a, p) { return ((a % p) + p) % p; }
function fpPow(a, e, p) { let r = 1; a = fpMod(a, p); while (e > 0) { if (e & 1) r = (r * a) % p; a = (a * a) % p; e >>= 1; } return r; }
function fpInv(a, p) { return fpPow(a, p - 2, p); }                 // 逆数（フェルマーの小定理：a^(p−2)）
function legendreSym(a, p) { a = fpMod(a, p); if (a === 0) return 0; return fpPow(a, (p - 1) / 2, p) === 1 ? 1 : -1; }   // ルジャンドル記号：a が平方なら 1、ちがえば −1
function nonSquareOf(p) { for (let e = 2; e < p; e++) if (legendreSym(e, p) === -1) return e; return -1; }   // いちばん小さい「平方でない数」
function isPrimeNum(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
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
// ---- ずらす X と波をかける Z（F_p 上の関数 = 長さ p の複素ベクトル）
function psiRe(k, p) { return Math.cos((2 * Math.PI * fpMod(k, p)) / p); }   // ψ(k) = e^(2πi k/p) の実部
function psiIm(k, p) { return Math.sin((2 * Math.PI * fpMod(k, p)) / p); }
function opShift(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) m.re[x * p + fpMod(x - 1, p)] = 1; return m; }      // (Xf)(x) = f(x − 1)
function opWave(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(x, p); m.im[x * p + x] = psiIm(x, p); } return m; }   // (Zf)(x) = ψ(x)·f(x)
function opHeis(a, b, p) {                // X^a Z^b：f(x) → ψ(b(x − a))·f(x − a)
  let m = cxmNew(p);
  for (let x = 0; x < p; x++) { let y = fpMod(x - a, p); m.re[x * p + y] = psiRe(b * y, p); m.im[x * p + y] = psiIm(b * y, p); }
  return m;
}
// ---- 複素行列の逆行列（ガウス–ジョルダンの掃き出し。ピボットは絶対値がいちばん大きい行）
function cxmInv(a) {
  let n = a.n, m = cxmNew(n), inv = cxmId(n); m.re.set(a.re); m.im.set(a.im);
  for (let c = 0; c < n; c++) {
    let bi = c, bv = 0; for (let i = c; i < n; i++) { let v = Math.hypot(m.re[i * n + c], m.im[i * n + c]); if (v > bv) { bv = v; bi = i; } }
    if (bv < 1e-12) return null;
    for (let j = 0; j < n; j++) for (let q of [m, inv]) { let t = q.re[c * n + j]; q.re[c * n + j] = q.re[bi * n + j]; q.re[bi * n + j] = t; t = q.im[c * n + j]; q.im[c * n + j] = q.im[bi * n + j]; q.im[bi * n + j] = t; }
    let pr = m.re[c * n + c], pi = m.im[c * n + c], pm = pr * pr + pi * pi;
    for (let j = 0; j < n; j++) for (let q of [m, inv]) { let xr = q.re[c * n + j], xi = q.im[c * n + j]; q.re[c * n + j] = (xr * pr + xi * pi) / pm; q.im[c * n + j] = (xi * pr - xr * pi) / pm; }
    for (let i = 0; i < n; i++) {
      if (i === c) continue; let fr = m.re[i * n + c], fi = m.im[i * n + c]; if (fr === 0 && fi === 0) continue;
      for (let j = 0; j < n; j++) for (let q of [m, inv]) { let ur = q.re[c * n + j], ui = q.im[c * n + j]; q.re[i * n + j] -= fr * ur - fi * ui; q.im[i * n + j] -= fr * ui + fi * ur; }
    }
  }
  return inv;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
