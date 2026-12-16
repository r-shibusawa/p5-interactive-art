// ============================================
// 05 ヴェイユ表現の作用素 【古典】
// 04 の「つなぐ作用素」ω(g) を、生成元 T と S について式で書く（ヴェイユ、1964。ここは有限体 F_p の版）。
// 　ω(T)：二次の位相をかける　(ω(T)f)(x) = ω^(x²/2)·f(x)　（1/2 は F_p の中の 2 の逆数）
// 　ω(S)：定数 × フーリエ変換　(ω(S)f)(x) = (γ の共役 / √p)·Σ_y ω^(−x·y)·f(y)、γ = (1/√p)·Σ_y ω^(y²/2)（ガウス和の向き）
// この定数の選び方（正規化）で、行列と同じ関係 S⁴ = 1、(S T)³ = S² がそのままなりたつ。S² は「(−1/p) × 左右の反転」。
// T / S 作用素をかける　← → 素数 p　N 別の関数　R 元に戻す　V 画像を保存
// ============================================

let pIdx05 = 2;                          // ★ 最初の素数（2 → p = 7）
let seed05 = 2;                          // ★ 関数を作る乱数の種
let fn05 = null, old05 = null, anim05 = 1, g05 = [1, 0, 0, 1], word05 = '';
const ANIM05 = 24;                       // ★ 変化にかけるフレーム数

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  reset05();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeFn05(p, seed) { seedRng(seed * 613 + p); let re = new Float64Array(p), im = new Float64Array(p); for (let x = 0; x < p; x++) { let d = Math.min(Math.abs(x - 1), p - Math.abs(x - 1)); re[x] = Math.exp(-(d * d) / (p * 0.25)) * (0.8 + 0.2 * rnd()); } return [re, im]; }
function reset05() { let p = PRIME_LIST[pIdx05]; fn05 = makeFn05(p, seed05); old05 = fn05; anim05 = 1; g05 = [1, 0, 0, 1]; word05 = ''; }
function relations05(p) {                // 関係式のずれ：[S⁴ − 1, (ST)³ − S², S² − (−1/p)·反転]
  let s = wrepS(p, 1), t = wrepT(p, 1), s2 = cxmMul(s, s), st = cxmMul(s, t), refl = cxmNew(p);
  for (let x = 0; x < p; x++) refl.re[x * p + fpMod(-x, p)] = legendreSym(-1, p);
  return [cxmDiff(cxmMul(s2, s2), cxmId(p)), cxmDiff(cxmPow(st, 3), s2), cxmDiff(s2, refl)];
}

function draw() {
  paperBg();
  let p = PRIME_LIST[pIdx05], ms = wrepS(p, 1), mt = wrepT(p, 1), gm = gaussPhase(1, p);
  hudTitle('ヴェイユ表現の作用素：T は二次の位相、S はフーリエ変換', 'T / S 作用素をかける　← → 素数 p　N 別の関数　R 元に戻す　V 保存', '【古典】ヴェイユ（1964）。有限体 F_p の版では、定数をうまく選ぶと本当の表現になる');
  if (anim05 < 1) anim05 = Math.min(1, anim05 + 1 / ANIM05);
  let t = anim05 * anim05 * (3 - 2 * anim05), re = new Float64Array(p), im = new Float64Array(p);
  for (let x = 0; x < p; x++) { re[x] = old05[0][x] + (fn05[0][x] - old05[0][x]) * t; im[x] = old05[1][x] + (fn05[1][x] - old05[1][x]) * t; }
  let fw = Math.min(width - 120, p * 78), rmax = Math.min(30, fw / p / 2.3);
  note('今の関数 ω(g) f　　g = [[' + g05[0] + ', ' + g05[1] + '], [' + g05[2] + ', ' + g05[3] + ']]　　かけた順（新しいものが左）：' + (word05 || '（まだなし）'), 50, 126, INK, 15);
  drawFnDiscs(re, im, 50, 126 + rmax + 26, fw, rmax, 1);
  let y0 = 126 + 2 * rmax + 84, cell = Math.min(36, 250 / p, (height - y0 - 170) / p), mw = p * cell;
  note('ω(T)（対角線に二次の位相 ω^(x²/2)）', 50, y0 - 10, INK, 13); drawCxMat(mt, 50, y0, cell);
  let x2 = 50 + Math.max(mw + 50, 300);
  note('ω(S)（フーリエ変換 × 定数。全部の成分の絶対値が 1/√p）', x2, y0 - 10, INK, 13); drawCxMat(ms, x2, y0, cell, Math.sqrt(p) * 0.85);
  let x3 = x2 + Math.max(mw + 50, 410), r = relations05(p), yy = y0 + 6;
  note('定数：γ = (1/√p)·Σ ω^(y²/2) = ' + fmtCx(gm[0], gm[1], 3), x3, yy, MAGC, 14);
  note('　ω(S) には γ の共役 ' + fmtCx(gm[0], -gm[1], 3) + ' をかける', x3, yy + 22, MAGC, 14);
  note('関係式（行列で計算したずれ）', x3, yy + 58, INK, 14);
  note('　S⁴ = 1　　　　　　ずれ ' + r[0].toExponential(1), x3, yy + 82, SEAC, 14);
  note('　(S T)³ = S²　　　　ずれ ' + r[1].toExponential(1), x3, yy + 104, SEAC, 14);
  note('　S² = (' + (legendreSym(-1, p) > 0 ? '+1' : '−1') + ')·反転　　ずれ ' + r[2].toExponential(1), x3, yy + 126, SEAC, 14);
  note('　(−1/p) は p ≡ 1 (mod 4) なら +1、p ≡ 3 なら −1', x3, yy + 148, DIMC, 12);
  let ty = y0 + mw + 34;
  note('T をかけると円の大きさは変わらず、針だけが x² に比例して回る。S をかけると山の「位置」と「波の数」が入れかわる。', 50, ty, INK, 14);
  note('2 × 2 行列の g を T と S の積で書けば、同じ順に作用素をかけて ω(g) が決まる。書き方によらないこと（本当の表現であること）は 07 で確かめる。', 50, ty + 24, DIMC, 13);
  phaseWheel(width - 70, 150, 24);
  drawSelfTest();
}
function apply05(nm) { let p = PRIME_LIST[pIdx05]; old05 = fn05; fn05 = cxmApply(nm === 'T' ? wrepT(p, 1) : wrepS(p, 1), fn05[0], fn05[1]); g05 = slMul(nm === 'T' ? [1, 0, 1, 1] : [0, 1, p - 1, 0], g05, p); word05 = (nm + ' ' + word05).slice(0, 36); anim05 = 0; }
function keyPressed() {
  if (key === 't' || key === 'T') apply05('T');
  else if (key === 's' || key === 'S') apply05('S');
  else if (key === RIGHT_ARROW) { pIdx05 = Math.min(5, pIdx05 + 1); reset05(); }
  else if (key === LEFT_ARROW) { pIdx05 = Math.max(0, pIdx05 - 1); reset05(); }
  else if (key === 'n' || key === 'N') { seed05++; reset05(); }
  else if (key === 'r' || key === 'R') reset05();
  else if (key === 'v' || key === 'V') saveCanvas('weil_operators', 'png');
}

// やってみよう
// 1. S を 4 回押すと元の関数に戻る。2 回では左右が反転する（p = 7 では符号も変わる：針が逆向き）。
// 2. S T S T S T と押したあとの関数と、S S と押したあとの関数をくらべよう（R で戻してから）。
// 3. T を p 回押すと戻る。途中で針がどう回るかを見よう。x = 0 の円だけは動かない。
// 4. ω(S) の行列の色は、どんな模様？ 行 x・列 y の色は −x·y で決まる（掛け算の表）。

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5, 7]) {
    let r = relations05(p);
    check('p = ' + p + '：S⁴ = 1、(S T)³ = S²、S² = (−1/p)·反転（γ の共役をかけた正規化で、ずれ < 1e-9）', r[0] < 1e-9 && r[1] < 1e-9 && r[2] < 1e-9);
    let s = wrepS(p, 1), t = wrepT(p, 1);
    check('p = ' + p + '：ω(S)、ω(T) はユニタリ、T^p = 1', cxmDiff(cxmMul(s, cxmAdj(s)), cxmId(p)) < 1e-9 && cxmDiff(cxmMul(t, cxmAdj(t)), cxmId(p)) < 1e-9 && cxmDiff(cxmPow(t, p), cxmId(p)) < 1e-9);
  }
  let bad = 0; for (let p of PRIME_LIST) { let g = gaussPhase(1, p), want = p % 4 === 1 ? Math.abs(g[1]) < 1e-9 : Math.abs(g[0]) < 1e-9; if (!want || !near(Math.hypot(g[0], g[1]), 1, 1e-9)) bad++; }
  check('γ は長さ 1：p ≡ 1 (mod 4) なら ±1、p ≡ 3 なら ±i（p = 3〜23 の 8 個）', bad === 0);
  let p = 7, plain = fourierMat(p, 1), st = cxmMul(plain, wrepT(p, 1));
  check('定数をかけない素のフーリエ変換 F では (F T)³ ≠ F²（p = 7：ずれ ' + fmtN(cxmDiff(cxmPow(st, 3), cxmMul(plain, plain)), 2) + '）→ 定数が必要', cxmDiff(cxmPow(st, 3), cxmMul(plain, plain)) > 0.1);
  let f = makeFn05(7, 2), g = cxmApply(wrepS(7, 1), f[0], f[1]), e0 = 0, e1 = 0; for (let x = 0; x < 7; x++) { e0 += f[0][x] * f[0][x]; e1 += g[0][x] * g[0][x] + g[1][x] * g[1][x]; }
  check('関数に S をかけても 2 乗の和は変わらない（' + fmtN(e0, 6) + '）', near(e0, e1, 1e-9));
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
// ---- ヴェイユ表現（F_p 上の関数の空間に SL₂(F_p) を作用させる。二次形式 c·x² に対するもの。c = 1 がふつうの場合）
// 　T = [[1,0],[1,1]] は二次の位相 ψ(c·x²/2) をかける。S = [[0,1],[−1,0]] は「定数 × フーリエ変換」。
// 　定数は γ = (ガウス和 Σ ψ(c·x²/2)) / √p の共役。こう選ぶと S⁴ = 1、(ST)³ = S² がなりたち、本当の表現になる
function gaussPhase(c, p) {               // Σ_x ψ(c·x²/2) / √p（長さ 1 の複素数。p ≡ 1 (mod 4) なら ±1、p ≡ 3 なら ±i）
  let h = fpInv(2, p), sr = 0, si = 0;
  for (let x = 0; x < p; x++) { sr += psiRe(c * h * x * x, p); si += psiIm(c * h * x * x, p); }
  return [sr / Math.sqrt(p), si / Math.sqrt(p)];
}
function wrepT(p, c) { let m = cxmNew(p), h = fpInv(2, p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(c * h * x * x, p); m.im[x * p + x] = psiIm(c * h * x * x, p); } return m; }
function fourierMat(p, c) {               // 正規化したフーリエ変換：(Ff)(x) = (1/√p)·Σ_y ψ(−c·x·y)·f(y)
  let m = cxmNew(p), s = 1 / Math.sqrt(p);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { m.re[x * p + y] = s * psiRe(-c * x * y, p); m.im[x * p + y] = s * psiIm(-c * x * y, p); }
  return m;
}
function wrepS(p, c) { let g = gaussPhase(c, p); return cxmScale(fourierMat(p, c), g[0], -g[1]); }
// ---- 群 SL₂(F_p)：行列 [[a,b],[c,d]]（ad − bc = 1）を番号 ((a·p + b)·p + c)·p + d で表す
function slKey(g, p) { return ((g[0] * p + g[1]) * p + g[2]) * p + g[3]; }
function slMul(g, h, p) { return [fpMod(g[0] * h[0] + g[1] * h[2], p), fpMod(g[0] * h[1] + g[1] * h[3], p), fpMod(g[2] * h[0] + g[3] * h[2], p), fpMod(g[2] * h[1] + g[3] * h[3], p)]; }
function slInv(g, p) { return [g[3], fpMod(-g[1], p), fpMod(-g[2], p), g[0]]; }
function slBuild(p, c) {                  // S と T の積で全部の元を作り（幅優先）、同じ積で作用素 ω(g) も作る
  let gS = [0, 1, p - 1, 0], gT = [1, 0, 1, 1], mS = wrepS(p, c), mT = wrepT(p, c);
  let els = [[1, 0, 0, 1]], ops = [cxmId(p)], idx = new Map([[slKey([1, 0, 0, 1], p), 0]]), words = [''];
  for (let q = 0; q < els.length; q++) for (let k = 0; k < 2; k++) {
    let g = slMul(k ? gT : gS, els[q], p), key = slKey(g, p);
    if (!idx.has(key)) { idx.set(key, els.length); els.push(g); ops.push(cxmMul(k ? mT : mS, ops[q])); words.push((k ? 'T' : 'S') + words[q]); }
  }
  return { p, c, els, ops, idx, words, mS, mT, gS, gT };
}
function slIndex(G, g) { return G.idx.get(slKey(g, G.p)); }
function slClasses(G) {                   // 共役類に分ける → cls[i] = 元 i の類の番号、reps = 類の代表、sizes = 類の大きさ
  let n = G.els.length, cls = new Int32Array(n).fill(-1), reps = [], sizes = [];
  for (let i = 0; i < n; i++) {
    if (cls[i] >= 0) continue;
    let c = reps.length, cnt = 0; reps.push(i);
    for (let j = 0; j < n; j++) { let k = slIndex(G, slMul(slMul(G.els[j], G.els[i], G.p), slInv(G.els[j], G.p), G.p)); if (cls[k] < 0) { cls[k] = c; cnt++; } }
    sizes.push(cnt);
  }
  return { cls, reps, sizes };
}
// ---- 類関数（共役類ごとの複素数の値 [re 配列, im 配列]）と内積 ⟨f, g⟩ = (1/|G|)·Σ f(x)·conj(g(x))
function clsInner(f, g, sizes) { let sr = 0, si = 0, tot = 0; for (let k = 0; k < sizes.length; k++) { tot += sizes[k]; sr += sizes[k] * (f[0][k] * g[0][k] + f[1][k] * g[1][k]); si += sizes[k] * (f[1][k] * g[0][k] - f[0][k] * g[1][k]); } return [sr / tot, si / tot]; }
function clsOfOps(G, K, opOf) {           // 各類の代表での跡（トレース）＝ 指標
  let re = new Float64Array(K.reps.length), im = new Float64Array(K.reps.length);
  for (let k = 0; k < K.reps.length; k++) { let t = opOf(K.reps[k]); re[k] = t[0]; im[k] = t[1]; }
  return [re, im];
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
