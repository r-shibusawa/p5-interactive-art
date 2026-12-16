// ============================================
// 01 入れ替えると位相がずれる 【古典】
// 輪に並んだ p 個の点（F_p = 0, 1, …, p−1。p は素数）の上の関数 f に、2 つの操作をする。
// 　X「ずらす」：(Xf)(x) = f(x − 1)　　Z「波をかける」：(Zf)(x) = ω^x·f(x)　（ω = e^(2πi/p)）
// 順番を入れ替えると、結果は全体に ω 倍だけずれる：Z X = ω·X Z。円の色と針が複素数の偏角、大きさが絶対値。
// 量子力学の「位置と運動量は交換しない」の有限版（不確定性はシリーズ 25）。
// ← → 素数 p　X ずらす　Z 波をかける　N 別の関数　R 元に戻す　S 画像を保存
// ============================================

let pIdx01 = 2;                          // ★ 最初の素数（PRIME_LIST の何番目か。2 → p = 7）
let seed01 = 5;                          // ★ 関数を作る乱数の種
let fn01 = null, hist01 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  reset01();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeFn01(p, seed) {             // 0 のまわりに山がある関数（種つきの乱数で少しゆらす）
  seedRng(seed * 977 + p); let re = new Float64Array(p), im = new Float64Array(p);
  for (let x = 0; x < p; x++) { let d = Math.min(x, p - x); re[x] = Math.exp(-(d * d) / (p * 0.35)) * (0.75 + 0.25 * rnd()) + 0.12 * rnd(); }
  return [re, im];
}
function reset01() { fn01 = makeFn01(PRIME_LIST[pIdx01], seed01); hist01 = ''; }
function applyOp01(m) { fn01 = cxmApply(m, fn01[0], fn01[1]); }
function ratio01(a, b) {                 // a = c·b となる c（いちばん大きい成分で割る）
  let k = 0; for (let j = 1; j < b[0].length; j++) if (Math.hypot(b[0][j], b[1][j]) > Math.hypot(b[0][k], b[1][k])) k = j;
  let m = b[0][k] * b[0][k] + b[1][k] * b[1][k]; if (m < 1e-18) return [0, 0];
  return [(a[0][k] * b[0][k] + a[1][k] * b[1][k]) / m, (a[1][k] * b[0][k] - a[0][k] * b[1][k]) / m];
}

function ring01(f, cx, cy, rr, ttl, col) {   // 輪の上に関数を描く（点 0 は右、反時計回り）
  let p = f[0].length, rd = Math.min(26, (Math.PI * rr) / p * 0.82);
  stroke(...LINEC); strokeWeight(1); noFill(); circle(cx, cy, 2 * rr);
  for (let x = 0; x < p; x++) {
    let a = (2 * Math.PI * x) / p, px = cx + rr * Math.cos(a), py = cy - rr * Math.sin(a), m = Math.hypot(f[0][x], f[1][x]), r = Math.min(rd, rd * m), ph = Math.atan2(f[1][x], f[0][x]);
    stroke(...LINEC); fill(...PANEL); circle(px, py, 2 * rd);
    if (m > 1e-9) { let c = phaseRGB(ph); noStroke(); fill(c[0], c[1], c[2], 225); circle(px, py, 2 * r); stroke(...INK); strokeWeight(1.5); line(px, py, px + r * Math.cos(ph), py - r * Math.sin(ph)); }
    if (p <= 13) noteC('' + x, cx + (rr + rd + 11) * Math.cos(a), cy - (rr + rd + 11) * Math.sin(a), DIMC, 11);
  }
  noteC(ttl, cx, cy - 8, col || INK, 17);
}
function draw() {
  paperBg();
  let p = PRIME_LIST[pIdx01], mx = opShift(p), mz = opWave(p);
  hudTitle('入れ替えると位相がずれる：Z X = ω·X Z', '← → 素数 p　X ずらす　Z 波をかける　N 別の関数　R 元に戻す　S 保存', '【古典】ずらす X と波をかける Z は交換しない。ずれは定数 ω = e^(2πi/p) だけ');
  let xf = cxmApply(mx, fn01[0], fn01[1]), zxf = cxmApply(mz, xf[0], xf[1]), zf = cxmApply(mz, fn01[0], fn01[1]), xzf = cxmApply(mx, zf[0], zf[1]);
  let rr = Math.min(150, (width - 200) / 7.5, (height - 330) / 2.4), cy = 120 + rr + 40, gap = (width - 60) / 3;
  ring01(fn01, 30 + gap * 0.5, cy, rr, 'f');
  ring01(zxf, 30 + gap * 1.5, cy, rr, 'Z X f', MAGC);
  ring01(xzf, 30 + gap * 2.5, cy, rr, 'X Z f', SEAC);
  noteC('先にずらして、あとで波', 30 + gap * 1.5, cy + 16, DIMC, 12); noteC('先に波、あとでずらす', 30 + gap * 2.5, cy + 16, DIMC, 12);
  noteC('p = ' + p + (hist01 ? '　今までの操作：' + hist01 : ''), 30 + gap * 0.5, cy + 16, DIMC, 12);
  let r = ratio01(zxf, xzf), ty = cy + rr + 78;
  note('2 つの結果は、絶対値（円の大きさ）は同じで、針の向きが全部同じ角度だけずれている。', 30, ty, INK, 15);
  note('(Z X f) ÷ (X Z f) = ' + fmtCx(r[0], r[1], 4) + '　　　ω = e^(2πi/' + p + ') = ' + fmtCx(psiRe(1, p), psiIm(1, p), 4) + '　（角度 ' + fmtN(360 / p, 1) + '°）', 30, ty + 28, MAGC, 15);
  note('式で確かめる：(Z X f)(x) = ω^x·f(x − 1)、(X Z f)(x) = ω^(x−1)·f(x − 1)。ちがいは ω ひとつぶん。', 30, ty + 54, DIMC, 13);
  note('X を p 回、Z を p 回かけると元に戻る（X^p = Z^p = 1）。p を大きくすると ω は 1 に近づき、ずれは小さくなる。', 30, ty + 76, DIMC, 13);
  phaseWheel(width - 80, ty + 30, 26);
  drawSelfTest();
}
function keyPressed() {
  let p = PRIME_LIST[pIdx01];
  if (key === RIGHT_ARROW) { pIdx01 = Math.min(PRIME_LIST.length - 1, pIdx01 + 1); reset01(); }
  else if (key === LEFT_ARROW) { pIdx01 = Math.max(0, pIdx01 - 1); reset01(); }
  else if (key === 'x' || key === 'X') { applyOp01(opShift(p)); hist01 = ('X ' + hist01).slice(0, 24); }
  else if (key === 'z' || key === 'Z') { applyOp01(opWave(p)); hist01 = ('Z ' + hist01).slice(0, 24); }
  else if (key === 'n' || key === 'N') { seed01++; reset01(); }
  else if (key === 'r' || key === 'R') reset01();
  else if (key === 's' || key === 'S') saveCanvas('shift_and_modulate', 'png');
}

// やってみよう
// 1. X を何回か押そう。山が輪の上を回る。Z を押すと、山は動かず、針がねじれる（波がかかる）。
// 2. Z → X の順と X → Z の順で押して、R で戻してくらべよう。画面のまん中と右の輪がその 2 つ。
// 3. ← → で p を変える。ずれの角度 360°/p はどう変わる？
// 4. X を p 回押すと元に戻る。Z を p 回でも戻る。では「Z X」を p 回くり返すと？（ヒント：ω が何回か出てくる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5, 7, 11]) {
    let mx = opShift(p), mz = opWave(p), zx = cxmMul(mz, mx), xz = cxmMul(mx, mz);
    check('p = ' + p + '：Z X = ω·X Z（行列で、ずれ < 1e-9）', cxmDiff(zx, cxmScale(xz, psiRe(1, p), psiIm(1, p))) < 1e-9 && cxmDiff(zx, xz) > 0.1);
    check('p = ' + p + '：X^p = Z^p = 1、それより少ない回数では 1 にならない', cxmDiff(cxmPow(mx, p), cxmId(p)) < 1e-9 && cxmDiff(cxmPow(mz, p), cxmId(p)) < 1e-9 && cxmDiff(cxmPow(mx, p - 1), cxmId(p)) > 0.5 && cxmDiff(cxmPow(mz, p - 1), cxmId(p)) > 0.5);
  }
  let f = makeFn01(7, 5), g = makeFn01(7, 5), same = true; for (let x = 0; x < 7; x++) if (f[0][x] !== g[0][x]) same = false;
  check('同じ種なら同じ関数（7 個の値が一致）', same && f[0].length === 7);
  let mx = opShift(7), mz = opWave(7), a = cxmApply(mz, ...cxmApply(mx, f[0], f[1])), b = cxmApply(mx, ...cxmApply(mz, f[0], f[1])), r = ratio01(a, b);
  check('関数に作用させた結果の比が ω（' + fmtCx(r[0], r[1], 4) + '）', near(r[0], psiRe(1, 7), 1e-9) && near(r[1], psiIm(1, 7), 1e-9));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
