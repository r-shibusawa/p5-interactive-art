// ============================================
// 10 2 種類の誤差 ─ 実験は自分の計算（【古典】の線形代数）。下界の話は【主張】
// 行列 Y を Z + G + L と書く。L は「ふつうの意味で小さい」誤差、G は「成分が全部 2^q で割れる」誤差。Z のランクをどこまで下げられる？
// ここでは Y = 単位行列（4 × 4）。① L だけ：特異値が全部 1 なので、ランクを 1 つ下げるにも大きさ 1 の誤差が要る。
// ② G だけ：Y − G は 2 を法として単位行列のまま → 行列式は奇数 → ランクは下がらない。
// ③ 両方：G で行列を大きく傾けると、とても小さい特異値ができ、小さな L でランクが下がる。ただし L は 2^(−q) より小さく、
//    Z を 2 進小数で書くには小数点以下 q 桁以上が要る。
// 【主張】プレプリント「算術テンソル幾何」の要旨は、両方の誤差を許した近似に対しても（近似する側の 2 進小数の桁数が q よりずっと
// 少ないとき）ワイヤーの値段の下界が成り立つ、と述べている。このスケッチはその証明ではなく、条件がなぜ要るかを見る小さな実験
// 1〜4 G の形を選ぶ　↑ ↓ q　← → 倍率 k（G の成分は 2^q·k の倍数）　S 画像を保存
// ============================================

const NDIM10 = 4;                        // 行列の大きさ
const QMAX10 = 6, KMAX10 = 4;            // ★ q と倍率 k の上限
const SHAPES10 = ['G = 0（L だけ）', 'G：1 組を傾ける', 'G：2 組を傾ける', 'G：鎖のように傾ける'];
let shape10 = 1, q10 = 3, k10 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function matA10(shape, t) {              // A = Y − G（整数の行列。対角は 1、ほかの成分は t の倍数）
  let a = []; for (let i = 0; i < NDIM10; i++) { a.push([]); for (let j = 0; j < NDIM10; j++) a[i].push(i === j ? 1 : 0); }
  if (shape === 1) a[0][1] = -t;
  if (shape === 2) { a[0][1] = -t; a[2][3] = -t; }
  if (shape === 3) for (let i = 0; i < NDIM10; i++) for (let j = i + 1; j < NDIM10; j++) a[i][j] = Math.pow(-t, j - i);
  return a;
}
function needL10(sv, k) { let s = 0; for (let i = k; i < sv.length; i++) s += sv[i] * sv[i]; return Math.sqrt(s); }   // ランク k にするのに要る L の大きさ（エッカート–ヤング：小さい特異値の 2 乗の和の平方根）
function shearMin10(t) { return 2 / (Math.sqrt(t * t + 4) + t); }   // [[1, −t], [0, 1]] の小さいほうの特異値（閉じた式）

function draw() {
  paperBg();
  hudTitle('2 種類の誤差：小さい誤差 L と、2^q で割れる誤差 G', '1〜4 G の形を選ぶ　↑ ↓ q　← → 倍率 k（G の成分は 2^q·k の倍数）　S 画像を保存', '【古典】 【主張】');
  let t = Math.pow(2, q10) * k10, a = matA10(shape10, shape10 === 0 ? 0 : t), sv = singularValues(a), big = matBig(a);
  note('Y = 単位行列（4 × 4）', 56, 128, INK, 15);
  note(SHAPES10[shape10] + '　　q = ' + q10 + '、k = ' + k10 + ' → 2^q·k = ' + t, 56, 152, GREENC, 15);
  note('A = Y − G（整数。Y と 2^' + q10 + ' を法として同じ）', 56, 184, INK, 14);
  drawMatrix(a, 70, 200, 84, 44, { sz: 17, hi: (i, j) => (i !== j && a[i][j] !== 0 ? GOLDC : null) });
  let y = 200 + 4 * 44 + 34;
  note('行列式 = ' + bStr(matDet(big)) + '（奇数）　　2 を法としたランク = ' + rankModP(big, 2n), 56, y, INK, 14);
  note('ふつうのランク = ' + rankQ(big) + '　→ G だけでは、ランクは 4 のまま', 56, y + 24, REDC, 15);
  // 特異値
  let gx = 520, gy = 140, gw = 700, gh = 150, lo = -5, hi = 8.5, sx = (v) => gx + ((Math.log10(Math.max(v, 1e-12)) - lo) / (hi - lo)) * gw;
  panelBox(gx - 20, gy - 28, gw + 50, gh + 50);
  note('A の特異値（横は対数の目もり）', gx - 6, gy - 6, INK, 14);
  stroke(...LINEC); strokeWeight(1); line(gx, gy + 90, gx + gw, gy + 90);
  for (let e = -4; e <= 8; e += 2) { stroke(...LINEC); line(sx(Math.pow(10, e)), gy + 84, sx(Math.pow(10, e)), gy + 96); noteC('10^' + String(e).replace('-', '−'), sx(Math.pow(10, e)), gy + 112, DIMC, 11); }
  stroke(...REDC); strokeWeight(1.5); drawingContext.setLineDash([5, 4]); line(sx(Math.pow(2, -q10)), gy + 30, sx(Math.pow(2, -q10)), gy + 100); drawingContext.setLineDash([]);
  note('2^(−q)', sx(Math.pow(2, -q10)) - 20, gy + 24, REDC, 12);
  sv.forEach((v, i) => { noStroke(); fill(...(v < 0.999 ? GREENC : INK), 220); circle(sx(v), gy + 90 - (i % 2) * 14 - 8, 14); });
  note('σ = ' + sv.map((v) => (v >= 1000 || v < 0.01 ? v.toExponential(2) : fmtN(v, 3))).join('、'), gx - 6, gy + 142, INK, 13);
  // ランクを下げるのに要る L
  let ty = 356;
  panelBox(500, ty - 28, 750, 250);
  note('Z = Y − G − L のランクを k にするのに要る、L の大きさ（成分の 2 乗の和の平方根）', 516, ty - 4, INK, 14);
  note('ランク k', 516, ty + 24, DIMC, 13); note('L だけ（G = 0）', 610, ty + 24, DIMC, 13); note('G と L の両方（今の G）', 790, ty + 24, DIMC, 13); note('L を書くのに要る 2 進小数の桁（めやす）', 990, ty + 24, DIMC, 13);
  for (let k = NDIM10 - 1; k >= 1; k--) {
    let yy = ty + 56 + (NDIM10 - 1 - k) * 46, only = Math.sqrt(NDIM10 - k), both = needL10(sv, k), bits = -Math.log2(both);
    note('k = ' + k, 516, yy, INK, 16);
    note('√' + (NDIM10 - k) + ' = ' + fmtN(only, 3), 610, yy, DIMC, 15);
    note(both < 0.01 ? both.toExponential(2) : fmtN(both, 4), 790, yy, both < 0.5 ? GREENC : DIMC, 16);
    noStroke(); fill(...(both < 0.5 ? GREENC : LINEC)); rect(880, yy - 13, clampv(-Math.log10(both) * 22, 0, 100), 14, 3);
    note(both < 0.5 ? '約 ' + fmtN(bits, 1) + ' 桁' + (bits >= q10 ? '（≥ q = ' + q10 + '）' : '') : '—', 990, yy, both < 0.5 ? REDC : DIMC, 15);
  }
  note(shape10 === 0 ? 'G = 0 のとき：小さな L では 1 段も下げられない（特異値が全部 1）' : '緑 = 小さな L で届くランク（k を上げるほど L は小さくてすむ）。灰色 = 小さな L では届かないランク（2^(–q) よりずっと大きい L が要る）', 516, ty + 204, GREENC, 14);
  panelBox(30, 640, 1220, 124);
  note('① L だけ：単位行列の特異値は全部 1。ランク k にするには、大きさ √(4 − k) の誤差が要る（小さい誤差では下がらない）。', 46, 666, INK, 14);
  note('② G だけ：A は 2 を法として単位行列 → 行列式は奇数で 0 にならない → ランク 4 のまま（2^q で割れる誤差では下がらない）。', 46, 690, INK, 14);
  note('③ 両方：G で傾けると小さい特異値（< 2^(−q)）ができ、その大きさの L でランクが下がる。そのかわり Z には小数点以下 q 桁以上の 2 進小数が要る。', 46, 714, GREENC, 14);
  note('【主張】プレプリントの要旨によれば、近似する側の 2 進小数の桁数が q よりずっと少ないなら、両方の誤差を許しても値段の下界は保たれる（査読前。ここはその証明ではない）', 46, 740, REDC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4' && key.length === 1) shape10 = Number(key) - 1;
  else if (key === UP_ARROW) q10 = Math.min(QMAX10, q10 + 1);
  else if (key === DOWN_ARROW) q10 = Math.max(1, q10 - 1);
  else if (key === RIGHT_ARROW) k10 = Math.min(KMAX10, k10 + 1);
  else if (key === LEFT_ARROW) k10 = Math.max(1, k10 - 1);
  else if (key === 's' || key === 'S') saveCanvas('two_errors', 'png');
  return false;
}

// やってみよう
// 1. 「1 組を傾ける」で q を 1 から 6 まで上げよう。いちばん小さい特異値は 2^(−q) とくらべてどうなる？
// 2. 「2 組」ではランク 2 まで、「鎖」ではランク 1 まで、小さな L で届く。そのとき、いちばん大きい特異値はいくつ？
// 3. 特異値を全部かけると、いつも 1（= 行列式の絶対値）。小さい特異値を作るには、大きい特異値が要る
// 4. 小数点以下の桁数を q より少なくしばると、この抜け道は使えるだろうか？（表の右の列を見て考えよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okSv = true, okDet = true, okMod = true, okProd = true, okBelow = true, okNeed = true, cases = 0;
  for (let shape = 0; shape < 4; shape++) for (let q = 1; q <= QMAX10; q++) for (let k = 1; k <= KMAX10; k++) {
    let t = Math.pow(2, q) * k, a = matA10(shape, shape === 0 ? 0 : t), sv = singularValues(a), big = matBig(a), prod = 1; cases++;
    for (let v of sv) prod *= v;
    if (Math.abs(prod - 1) > 1e-6) okProd = false;
    if (matDet(big) !== 1n) okDet = false;
    if (rankModP(big, 2n) !== NDIM10 || rankQ(big) !== NDIM10) okMod = false;
    for (let i = 0; i < NDIM10; i++) for (let j = 0; j < NDIM10; j++) if (i !== j && big[i][j] % bPow(2n, q) !== 0n) okMod = false;
    if (shape === 1 || shape === 2) { let sm = shearMin10(t); if (Math.abs(sv[NDIM10 - 1] - sm) > 1e-9 * sm + 1e-12 || !(sm < Math.pow(2, -q))) okSv = false; }
    if (shape === 3 && !(needL10(sv, 1) < 2 * Math.pow(2, -q))) okBelow = false;
    if (shape === 1 && !(needL10(sv, 3) < Math.pow(2, -q))) okNeed = false;
    if (shape === 2 && !(needL10(sv, 2) < Math.SQRT2 * Math.pow(2, -q) && needL10(sv, 1) > 1)) okNeed = false;
  }
  check('単位行列の特異値は全部 1 → ランク k にするには大きさ √(4 − k) の L が要る', singularValues(matA10(0, 0)).every((v) => near(v, 1, 1e-12)) && near(needL10([1, 1, 1, 1], 1), Math.sqrt(3), 1e-12));
  check('どの G（' + cases + ' 通り）でも：A の対角以外は 2^q の倍数、行列式は 1、2 を法としたランクもふつうのランクも 4（BigInt）', okDet && okMod && cases === 96);
  check('特異値の積 = 行列式の絶対値 = 1（誤差 1e-6 以内）', okProd);
  check('1 組・2 組：いちばん小さい特異値 = 2 / (√(t² + 4) + t)（閉じた式）で、2^(−q) より小さい', okSv);
  check('小さな L で届くランク：1 組 → 3（L < 2^(−q)）、2 組 → 2（L < √2·2^(−q)。ランク 1 には 1 より大きい L が要る）、鎖 → 1（L < 2·2^(−q)）', okBelow && okNeed);
  let s2 = singularValues([[3, 0], [4, 5]]);
  check('特異値の計算：[[3, 0], [4, 5]] の特異値は 3√5 と √5', near(s2[0], 3 * Math.sqrt(5), 1e-9) && near(s2[1], Math.sqrt(5), 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「台帳の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（帳簿：クリーム色の罫紙、こげ茶の文字、帳簿の緑と赤茶）
const PAPER = [246, 240, 224];           // 背景（帳簿の紙）
const INK = [48, 36, 28];                // 文字（こげ茶）
const GREENC = [34, 112, 78], REDC = [164, 62, 38], GOLDC = [176, 124, 22], BLUEC = [52, 96, 140];
const DIMC = [128, 112, 94], PANEL = [253, 250, 240], LINEC = [212, 200, 174], RULEC = [226, 216, 192];
const PCOLS = [[34, 112, 78], [164, 62, 38], [52, 96, 140], [176, 124, 22], [120, 72, 140], [30, 130, 140], [150, 90, 60], [90, 110, 50]];   // 素数ごとの色
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() {                     // 罫線の入った帳簿の紙
  background(...PAPER); stroke(...RULEC); strokeWeight(1);
  for (let y = 92; y < height; y += 28) line(0, y + 0.5, width, y + 0.5);
  stroke(214, 170, 150); line(18.5, 0, 18.5, height);
}
function hudTitle(t, sub, tier) {        // 左上の見出し、確かさの段（【古典】【主張】【読み】）、操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  if (tier) { let x = 30 + textWidth(t) + 16; textSize(15); for (let k of tier.split(' ')) { fill(...tierCol(k)); text(k, x, 37); x += textWidth(k) + 4; } }
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function tierCol(k) { return k.indexOf('古典') >= 0 ? GREENC : k.indexOf('主張') >= 0 ? REDC : GOLDC; }
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function pcol(k) { return PCOLS[((k % PCOLS.length) + PCOLS.length) % PCOLS.length]; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function inBox(mx, my, x, y, w, h) { return mx >= x && mx <= x + w && my >= y && my <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ例をくり返せる）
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
function rndBetween(a, b) { return a + rndInt(b - a + 1); }   // a〜b の整数
// ---- 大きな整数（BigInt）の道具：整数の計算は全部ぴったり。小数にするのは log を取るときだけ
function bAbs(a) { return a < 0n ? -a : a; }
function bGcd(a, b) { a = bAbs(a); b = bAbs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function vpOf(n, p) {                  // 付値 v_p(n)：n が p で何回割れるか（n ≠ 0。n, p は BigInt）
  let k = 0; n = bAbs(n); if (n === 0n) return Infinity;
  while (n % p === 0n) { n /= p; k++; }
  return k;
}
function primesUpTo(n) {               // n 以下の素数（ふるい）。ふつうの数の配列
  let sv = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) { if (!sv[i]) { out.push(i); for (let j = i * i; j <= n; j += i) sv[j] = 1; } }
  return out;
}
function isPrimeNum(n) { if (n < 2 || n % 1 !== 0) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function factorBig(n) {                // 素因数分解（試し割り）→ [[p, 指数], …]。p は BigInt、指数はふつうの数
  n = bAbs(n); let out = [];
  if (n < 2n) return out;
  for (let d = 2n, cnt = 0; d * d <= n && cnt < 3000000; d += (d === 2n ? 1n : 2n), cnt++) {
    if (n % d === 0n) { let e = 0; while (n % d === 0n) { n /= d; e++; } out.push([d, e]); }
  }
  if (n > 1n) out.push([n, 1]);
  return out;
}
function bigLn(n) {                    // 自然対数 log n（n > 0 の BigInt。とても大きくても OK）
  let s = n.toString();
  if (s.length <= 15) return Math.log(Number(n));
  return Math.log(Number(s.slice(0, 16))) + (s.length - 16) * Math.LN10;
}
function bBinom(n, k) {                // 二項係数 C(n, k)（ぴったり）
  if (k < 0 || k > n) return 0n; k = Math.min(k, n - k);
  let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}
function bPow(b, e) { let r = 1n; for (let i = 0; i < e; i++) r *= b; return r; }
function bStr(n) { let s = n.toString(); return s.length > 22 ? s.slice(0, 8) + '…（' + s.length + ' 桁）' : s.replace('-', '−'); }
// ---- 整数行列（BigInt の 2 次元配列）とスミス標準形
function matBig(rows) { return rows.map((r) => r.map((v) => BigInt(v))); }
function matEye(n) { let m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push(i === j ? 1n : 0n); } return m; }
function matCopy(m) { return m.map((r) => r.slice()); }
function matMul(a, b) {
  let out = [];
  for (let i = 0; i < a.length; i++) { out.push([]); for (let j = 0; j < b[0].length; j++) { let s = 0n; for (let k = 0; k < b.length; k++) s += a[i][k] * b[k][j]; out[i].push(s); } }
  return out;
}
function matSame(a, b) { return a.length === b.length && a.every((r, i) => r.length === b[i].length && r.every((v, j) => v === b[i][j])); }
function matDet(m0) {                  // 行列式（割り算が必ず割り切れる消去法：バレイスの方法）
  let m = matCopy(m0), n = m.length, sign = 1n, prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === 0n) { let s = -1; for (let i = k + 1; i < n; i++) if (m[i][k] !== 0n) { s = i; break; } if (s < 0) return 0n; let t = m[k]; m[k] = m[s]; m[s] = t; sign = -sign; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) m[i][j] = (m[i][j] * m[k][k] - m[i][k] * m[k][j]) / prev;
    prev = m[k][k];
  }
  return sign * m[n - 1][n - 1];
}
function snfRun(m0) {                  // スミス標準形。戻り値 { D, U, V, divs, steps }：U·M·V = D、divs = 0 でない単因子
  let a = matCopy(m0), nr = a.length, nc = a[0].length, um = matEye(nr), vm = matEye(nc), steps = [];
  const rec = (desc, kind, i, j) => steps.push({ desc, A: matCopy(a), kind, i, j });
  const rowSwap = (i, j) => { let t = a[i]; a[i] = a[j]; a[j] = t; t = um[i]; um[i] = um[j]; um[j] = t; rec('行 ' + (i + 1) + ' と行 ' + (j + 1) + ' を入れかえる', 'row', i, j); };
  const colSwap = (i, j) => { for (let r of a) { let t = r[i]; r[i] = r[j]; r[j] = t; } for (let r of vm) { let t = r[i]; r[i] = r[j]; r[j] = t; } rec('列 ' + (i + 1) + ' と列 ' + (j + 1) + ' を入れかえる', 'col', i, j); };
  const rowAdd = (i, j, q) => { for (let c = 0; c < nc; c++) a[i][c] += q * a[j][c]; for (let c = 0; c < nr; c++) um[i][c] += q * um[j][c]; rec('行 ' + (i + 1) + ' に、行 ' + (j + 1) + ' の ' + bStr(q) + ' 倍を足す', 'row', i, j); };
  const colAdd = (i, j, q) => { for (let r of a) r[i] += q * r[j]; for (let r of vm) r[i] += q * r[j]; rec('列 ' + (i + 1) + ' に、列 ' + (j + 1) + ' の ' + bStr(q) + ' 倍を足す', 'col', i, j); };
  rec('はじめの行列', 'none', -1, -1);
  for (let t = 0; t < Math.min(nr, nc); t++) {
    let guard = 0, done = false;
    while (guard++ < 500) {
      let bi = -1, bj = -1;            // 残りの中で、絶対値がいちばん小さい 0 でない成分をさがす
      for (let i = t; i < nr; i++) for (let j = t; j < nc; j++) if (a[i][j] !== 0n && (bi < 0 || bAbs(a[i][j]) < bAbs(a[bi][bj]))) { bi = i; bj = j; }
      if (bi < 0) { done = true; break; }
      if (bi !== t) rowSwap(t, bi);
      if (bj !== t) colSwap(t, bj);
      for (let i = t + 1; i < nr; i++) if (a[i][t] !== 0n) rowAdd(i, t, -(a[i][t] / a[t][t]));
      for (let j = t + 1; j < nc; j++) if (a[t][j] !== 0n) colAdd(j, t, -(a[t][j] / a[t][t]));
      let clean = true;
      for (let i = t + 1; i < nr; i++) if (a[i][t] !== 0n) clean = false;
      for (let j = t + 1; j < nc; j++) if (a[t][j] !== 0n) clean = false;
      if (!clean) continue;            // 余りが残った → もっと小さい成分ができたので、もう一度
      let bad = -1;                    // 左上の数が、残り全部を割り切るか
      for (let i = t + 1; i < nr && bad < 0; i++) for (let j = t + 1; j < nc; j++) if (a[i][j] % a[t][t] !== 0n) { bad = i; break; }
      if (bad < 0) break;
      rowAdd(t, bad, 1n);              // 割り切れない行を足して、もう一度
    }
    if (done) break;
    if (a[t][t] < 0n) { for (let c = 0; c < nc; c++) a[t][c] = -a[t][c]; for (let c = 0; c < nr; c++) um[t][c] = -um[t][c]; rec('行 ' + (t + 1) + ' の符号を変える', 'row', t, t); }
  }
  let divs = []; for (let i = 0; i < Math.min(nr, nc); i++) if (a[i][i] !== 0n) divs.push(a[i][i]);
  return { D: a, U: um, V: vm, divs, steps };
}
function modInv(a, p) { let r = 1n, b = ((a % p) + p) % p, e = p - 2n; while (e > 0n) { if (e & 1n) r = (r * b) % p; b = (b * b) % p; e >>= 1n; } return r; }   // p は素数
function rankModP(m0, p) {             // p を法としたランク（F_p での消去法。p は BigInt の素数）
  let m = m0.map((r) => r.map((v) => ((v % p) + p) % p)), nr = m.length, nc = m[0].length, rk = 0;
  for (let c = 0; c < nc && rk < nr; c++) {
    let s = -1; for (let i = rk; i < nr; i++) if (m[i][c] !== 0n) { s = i; break; }
    if (s < 0) continue;
    let t = m[rk]; m[rk] = m[s]; m[s] = t;
    let inv = modInv(m[rk][c], p);
    for (let i = rk + 1; i < nr; i++) if (m[i][c] !== 0n) { let f = (m[i][c] * inv) % p; for (let j = c; j < nc; j++) m[i][j] = (((m[i][j] - f * m[rk][j]) % p) + p) % p; }
    rk++;
  }
  return rk;
}
function rankQ(m0) {                   // ふつうの（有理数での）ランク：分数を使わない消去法
  let m = matCopy(m0), nr = m.length, nc = m[0].length, rk = 0;
  for (let c = 0; c < nc && rk < nr; c++) {
    let s = -1; for (let i = rk; i < nr; i++) if (m[i][c] !== 0n) { s = i; break; }
    if (s < 0) continue;
    let t = m[rk]; m[rk] = m[s]; m[s] = t;
    for (let i = rk + 1; i < nr; i++) if (m[i][c] !== 0n) { let f = m[i][c], g = m[rk][c]; for (let j = 0; j < nc; j++) m[i][j] = m[i][j] * g - f * m[rk][j]; let gg = 0n; for (let v of m[i]) gg = bGcd(gg, v); if (gg > 1n) for (let j = 0; j < nc; j++) m[i][j] /= gg; }
    rk++;
  }
  return rk;
}
function plantedMatrix(n, dlist, mixes) {  // 単因子が dlist になる n × n の整数行列：対角行列に、整数の逆をもつ操作を mixes 回（乱数は rnd）
  let m = matEye(n);
  for (let i = 0; i < n; i++) m[i][i] = BigInt(dlist[i]);
  for (let k = 0; k < mixes; k++) {
    let i = rndInt(n), j = rndInt(n - 1); if (j >= i) j++;
    let q = BigInt(rndBetween(-2, 2)), byRow = rnd() < 0.5;
    if (byRow) for (let c = 0; c < n; c++) m[i][c] += q * m[j][c];
    else for (let r = 0; r < n; r++) m[r][i] += q * m[r][j];
  }
  return m;
}
function drawMatrix(m, x, y, cw, ch, opt) {   // 行列を描く。opt = { hi(i, j) → 色か null, sz }
  opt = opt || {}; let nr = m.length, nc = m[0].length;
  stroke(...INK); strokeWeight(2); noFill();
  line(x - 6, y - 4, x - 12, y - 4); line(x - 12, y - 4, x - 12, y + nr * ch + 4); line(x - 12, y + nr * ch + 4, x - 6, y + nr * ch + 4);
  let xr = x + nc * cw; line(xr + 6, y - 4, xr + 12, y - 4); line(xr + 12, y - 4, xr + 12, y + nr * ch + 4); line(xr + 12, y + nr * ch + 4, xr + 6, y + nr * ch + 4);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
    let c = opt.hi ? opt.hi(i, j) : null;
    if (c) { noStroke(); fill(c[0], c[1], c[2], 60); rect(x + j * cw + 2, y + i * ch + 2, cw - 4, ch - 4, 4); }
    let s = typeof m[i][j] === 'bigint' ? bStr(m[i][j]) : String(m[i][j]).replace('-', '−');
    noStroke(); fill(...(opt.ink ? opt.ink(i, j) : INK)); textSize(Math.min(opt.sz || 18, (cw * 1.5) / Math.max(1, s.length))); textAlign(CENTER, CENTER); text(s, x + j * cw + cw / 2, y + i * ch + ch / 2);
  }
  textAlign(LEFT, BASELINE);
}
// ---- 特異値（ふつうの小数の行列。片側ヤコビ法：列どうしを回して直交させ、列の長さが特異値）
function singularValues(m) {
  let a = m.map((r) => r.slice()), nr = a.length, nc = a[0].length;
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < nc - 1; p++) for (let q = p + 1; q < nc; q++) {
      let al = 0, be = 0, ga = 0;
      for (let i = 0; i < nr; i++) { al += a[i][p] * a[i][p]; be += a[i][q] * a[i][q]; ga += a[i][p] * a[i][q]; }
      if (Math.abs(ga) <= 1e-300 || Math.abs(ga) <= 1e-15 * Math.sqrt(al * be)) continue;
      off += Math.abs(ga);
      let ze = (be - al) / (2 * ga), t = Math.sign(ze || 1) / (Math.abs(ze) + Math.sqrt(1 + ze * ze)), c = 1 / Math.sqrt(1 + t * t), s = c * t;
      for (let i = 0; i < nr; i++) { let x = a[i][p], y = a[i][q]; a[i][p] = c * x - s * y; a[i][q] = s * x + c * y; }
    }
    if (off === 0) break;
  }
  let out = [];
  for (let j = 0; j < nc; j++) { let s = 0; for (let i = 0; i < nr; i++) s += a[i][j] * a[i][j]; out.push(Math.sqrt(s)); }
  return out.sort((x, y) => y - x);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
