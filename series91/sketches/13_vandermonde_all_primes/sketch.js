// ============================================
// 13 1 つの行列式で全部の素数 ─ 【古典】（結果はメルテンスの評価、1874）。この見せ方は Eto の解説にあるものを再計算
// 0, 1, …, M のヴァンデルモンド行列 (i^j) の行列式 n は 1!·2!·…·M!。
// 素数 p を 1 つ決め、列の基底を取りかえる：Y^(kp+s) のかわりに Y^s·(Y^p − Y)^k（0 ≤ s < p）。行列式は変わらない。
// フェルマーの小定理より、整数 y で y^p − y は p の倍数。だから新しい列 kp + s は全部 p^k で割れる → n は p で Σ_j floor(j / p) 回以上割れる。
// 取りかえは素数ごとに別々にしてよく、大きさは 1 回だけ見積もればよい（|n| ≤ M^(M(M+1)/2)）→ Σ_{p≤M} (log p) / p ≤ log M + 定数
// ← → M を変える　↑ ↓ 素数 p を変える（左の行列）　S 画像を保存
// ============================================

const MMAX13 = 40;                       // ★ M の上限
const MSHOW13 = 6;                       // 行列として見せるのは 0〜6 まで
const PSHOW13 = [2, 3, 5];               // ★ 行列で見せる素数
let mCur13 = 12, pIdx13 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function vanderMat13(m, p) {             // p = 0：ふつうの (i^j)。p > 0：列 j = kp + s を y^s·(y^p − y)^k に取りかえたもの
  let out = [];
  for (let i = 0; i <= m; i++) { out.push([]); for (let j = 0; j <= m; j++) { let y = BigInt(i); out[i].push(p ? bPow(y, j % p) * bPow(bPow(y, p) - y, Math.floor(j / p)) : bPow(y, j)); } }
  return out;
}
function superFact13(m) { let f = 1n, s = 1n; for (let j = 1; j <= m; j++) { f *= BigInt(j); s *= f; } return s; }   // 1!·2!·…·m!
function guaranteed13(m, p) { let c = 0; for (let j = 1; j <= m; j++) c += Math.floor(j / p); return c; }           // 列の取りかえで保証される、p で割れる回数
function trueVp13(m, p) { let c = 0; for (let j = 1; j <= m; j++) for (let q = p; q <= j; q *= p) c += Math.floor(j / q); return c; }   // 本当の付値（ルジャンドルの公式を j! ごとに）
function logSuper13(m) { let s = 0, f = 0; for (let j = 1; j <= m; j++) { f += Math.log(j); s += f; } return s; }

function draw() {
  paperBg();
  let M = mCur13, p = PSHOW13[pIdx13], ms = Math.min(M, MSHOW13);
  hudTitle('1 つの行列式で全部の素数：列を取りかえると、p^k が見える', '← → M を変える　↑ ↓ 素数 p を変える（左の行列）　S 画像を保存', '【古典】 【読み】');
  // 左：取りかえた行列
  let wm = vanderMat13(ms, p), cw = 62, ch = 34, mx = 60, my = 186;
  note('0〜' + ms + ' の行列の列 j = kp + s を Y^s·(Y^p − Y)^k に取りかえたもの（p = ' + p + '）', 46, 118, INK, 14);
  for (let j = 0; j <= ms; j++) { let k = Math.floor(j / p), x = mx + j * cw + cw / 2; noteC('j = ' + j, x, my - 44, INK, 11); noteC('k=' + k + ' s=' + (j % p), x, my - 29, pcol(k + 3), 10); noteC(k ? p + '^' + k + ' の倍数' : '—', x, my - 14, DIMC, 10); }
  drawMatrix(wm, mx, my, cw, ch, { sz: 13, hi: (i, j) => (Math.floor(j / p) > 0 ? pcol(Math.floor(j / p) + 3) : null) });
  let det = matDet(wm), yb = my + (ms + 1) * ch + 30;
  note('行列式 = ' + bStr(det) + ' = 1!·2!·…·' + ms + '!（取りかえても同じ）', 46, yb, GREENC, 15);
  note('色の列は全部 p^k の倍数 → 行列式は ' + p + '^' + guaranteed13(ms, p) + ' で割れる（本当は ' + p + '^' + trueVp13(ms, p) + '）', 46, yb + 24, INK, 14);
  // 右：M 全体の台帳
  let ps = primesUpTo(M), gx = 600, gy = 140, top = 0, tot = 0, totTrue = 0;
  for (let q of ps) top = Math.max(top, trueVp13(M, q) * Math.log(q));
  note('M = ' + M + ' の台帳：素数ごとの「保証された割れ方」Σ_j floor(j/p)·log p（色）と、本当の付値（わく）', gx + 20, 118, INK, 13);
  let bw = Math.min(46, 640 / ps.length);
  stroke(...INK); strokeWeight(1); line(gx, gy + 200, gx + 650, gy + 200);
  ps.forEach((q, k) => {
    let gv = guaranteed13(M, q) * Math.log(q), tv = trueVp13(M, q) * Math.log(q); tot += gv; totTrue += tv;
    noFill(); stroke(...DIMC); strokeWeight(1); rect(gx + 4 + k * bw, gy + 200 - (tv / top) * 190, bw - 4, (tv / top) * 190);
    noStroke(); fill(...pcol(k)); rect(gx + 4 + k * bw, gy + 200 - (gv / top) * 190, bw - 4, (gv / top) * 190);
    noteC(String(q), gx + 2 + k * bw + bw / 2, gy + 212, DIMC, 11);
  });
  let ln = logSuper13(M), tri = (M * (M + 1)) / 2, bound = tri * Math.log(M), bx = gx, by = 400, sc = 620 / bound;
  note('保証された割れ方の合計', bx, by, INK, 13); noStroke(); fill(...GREENC); rect(bx, by + 6, tot * sc, 16); note(fmtN(tot, 2), bx + tot * sc + 8, by + 19, GREENC, 13);
  note('本当の大きさ log n', bx, by + 44, INK, 13); noStroke(); fill(...INK); rect(bx, by + 50, ln * sc, 16); note(fmtN(ln, 2), bx + ln * sc + 8, by + 63, INK, 13);
  note('大きさの見積もり (M(M+1)/2)·log M', bx, by + 88, INK, 13); noStroke(); fill(...REDC); rect(bx, by + 94, bound * sc, 16); note(fmtN(bound, 2), bx + bound * sc - 70, by + 88, REDC, 13);
  // M(M+1)/2 で割る
  let mert = 0; for (let q of ps) mert += Math.log(q) / q;
  panelBox(40, 540, 1210, 84);
  note('M(M+1)/2 = ' + tri + ' で割ると：　Σ_p (log p)·(Σ_j floor(j/p)) / ' + tri + ' = ' + fmtN(tot / tri, 4) + '　≤　log M = ' + fmtN(Math.log(M), 4), 56, 568, INK, 15);
  note('p ごとの係数は 1/p に近い（1/p − 2/(M+1) 以上、1/p 以下）。くらべる量：Σ_{p≤M} (log p)/p = ' + fmtN(mert, 4) + '　（log M との差 ' + fmtN(mert - Math.log(M), 4) + '）', 56, 596, GREENC, 14);
  panelBox(30, 640, 1220, 124);
  note('大事な点 ①：1 つの整数 n が、全部の素数で同時に「割れると分かる」。素数ごとに別の基底を使ってよい（行列式は変わらないから）。', 46, 668, INK, 15);
  note('大事な点 ②：大きさ |n| の見積もりは 1 回だけ。素数を 1 つも知らなくても、|j − i| ≤ M から出る。', 46, 694, INK, 15);
  note('こうして「Σ (log p)/p は log M + 定数 以下」（メルテンスの評価）が、積公式の台帳から出る（切り捨ての分はチェビシェフの評価 02 で抑える）。', 46, 720, GREENC, 15);
  note('Eto の解説による読み方では、2026 年のプレプリントの議論は、この「1 つのものを全部の素数で測る」形を、行列式からテンソルへ広げたものにあたる', 46, 744, GOLDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) mCur13 = Math.min(MMAX13, mCur13 + 1);
  else if (key === LEFT_ARROW) mCur13 = Math.max(2, mCur13 - 1);
  else if (key === UP_ARROW) pIdx13 = (pIdx13 + 1) % PSHOW13.length;
  else if (key === DOWN_ARROW) pIdx13 = (pIdx13 + PSHOW13.length - 1) % PSHOW13.length;
  else if (key === 's' || key === 'S') saveCanvas('vandermonde_all_primes', 'png');
  return false;
}

// やってみよう
// 1. p = 2 のとき、列 2・3 は 2 の倍数、列 4・5 は 4 の倍数、列 6 は 8 の倍数。行 i = 3 の成分で確かめよう
// 2. ↑ で p = 3 に変えても、行列式は同じ 24883200。なぜ？（新しい列 = 古い列 + それより前の列の組み合わせ）
// 3. 右の棒で、色（保証）とわく（本当）の差が大きい素数はどれ？ 差は p², p³ の倍数の分
// 4. M を 40 まで上げると、Σ (log p)/p と log M の差はどこに落ち着きそう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okDet = true, okDiv = true, okSame = true, okTrue = true, cnt = 0;
  for (let m = 1; m <= 12; m++) {
    let sf = superFact13(m);
    if (matDet(vanderMat13(m, 0)) !== sf) okDet = false;
    for (let p of [2, 3, 5, 7]) {
      let w = vanderMat13(m, p);
      if (matDet(w) !== sf) okSame = false;
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { cnt++; if (w[i][j] % bPow(BigInt(p), Math.floor(j / p)) !== 0n) okDiv = false; }
      if (vpOf(sf, BigInt(p)) !== trueVp13(m, p) || guaranteed13(m, p) > trueVp13(m, p)) okTrue = false;
    }
  }
  check('M = 1〜12：ヴァンデルモンド行列式 = 1!·2!·…·M!（BigInt でぴったり）', okDet && superFact13(6) === 24883200n);
  check('列を取りかえても行列式は同じ（p = 2, 3, 5, 7）', okSame);
  check('取りかえた列 kp + s の成分は全部 p^k の倍数（' + cnt + ' 個の成分）', okDiv && cnt > 2000);
  check('保証された回数 Σ_j floor(j/p) ≤ 本当の付値（= ルジャンドルの公式、BigInt の割り算と一致）', okTrue);
  let okLed = true, okCoef = true, okNorm = true;
  for (let m = 2; m <= MMAX13; m++) {
    let tot = 0, tri = (m * (m + 1)) / 2;
    for (let p of primesUpTo(m)) { let c = guaranteed13(m, p); tot += c * Math.log(p); if (c / tri > 1 / p + 1e-12 || c / tri < 1 / p - 2 / (m + 1) - 1e-12) okCoef = false; }
    if (tot > logSuper13(m) + 1e-9 || logSuper13(m) > tri * Math.log(m) + 1e-9) okLed = false;
    if (tot / tri > Math.log(m) + 1e-12) okNorm = false;
  }
  check('M = 2〜' + MMAX13 + '：保証された割れ方の合計 ≤ log n ≤ (M(M+1)/2)·log M', okLed && near(logSuper13(12), bigLn(superFact13(12)), 1e-9));
  check('p ごとの係数は 1/p − 2/(M+1) 以上、1/p 以下。割ったあとの合計は log M 以下', okCoef && okNorm);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
