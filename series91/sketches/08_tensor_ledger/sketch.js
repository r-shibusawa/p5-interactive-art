// ============================================
// 08 テンソルの台帳 ─ 一般のテンソルについては【主張】。ここで確かめるのは整数行列の場合（【古典】の不等式で証明できる）
// 整数行列 T（足は距離 1）について：全部の素数での節約の合計 Σ_p (H(T) − P_p(T)) ≤ log ‖T‖₂（成分の 2 乗の和の平方根の log）。
// 数（1 × 1 の行列、足なし）なら等号で、ふつうの積公式（01）。例：12 → 2·log 2 + log 3 = log 12。
// U = [[1,1],[1,4]]（p = 3）では log(3/2) < (1/2)·log 19。（この 2 つの例は Eto の解説にある数値を再計算したもの）
// 行列の場合の理由：Σ 節約 ≤ (1/r)·log(d_1 ⋯ d_r) ≤ log ‖T‖₂（相加相乗平均と、アダマールの不等式）
// クリック / ← → マスを選ぶ　↑ ↓ 成分を 1 ずつ変える　1〜4 例を選ぶ　N 種つきの乱数で新しい行列　S 画像を保存
// ============================================

const PRESETS08 = [[[12]], [[1, 1], [1, 4]], [[2, 4, 4], [-6, 6, 12], [10, -4, -16]], [[6, 0], [0, 6]]];   // ★ 例
const EMAX08 = 99;                       // ★ 成分の上限
let mat08 = [[12]], sel08 = 0, info08 = null, seed08 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  recompute08();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function ledgerInfo(m) {                 // 台帳：素数ごとの節約、その合計、まん中の量、大きさ。ゼロ行列なら null
  let dv = snfRun(m).divs, r = dv.length;
  if (r === 0) return null;
  let rows = savingPrimes(dv).map((p) => ({ p, s: savingAt(dv, p) })), tot = 0, prod = 1n;
  for (let e of rows) tot += e.s;
  for (let d of dv) prod *= d;
  return { divs: dv, r, rows, tot, mid: bigLn(prod) / r, size: frobLog(m) };
}
function recompute08() { info08 = ledgerInfo(matBig(mat08)); }

function draw() {
  paperBg();
  hudTitle('テンソルの台帳：全部の素数での節約 ≤ ふつうの大きさ', 'クリック / ← → マスを選ぶ　↑ ↓ 成分を変える　1〜4 例を選ぶ　N 新しい行列　S 画像を保存', '【主張】 【古典】 【読み】');
  let n = mat08.length, cw = 78, ch = 58, mx = 80, my = 150;
  note('整数行列 T（足は距離 1）', 56, 128, INK, 15);
  drawMatrix(mat08, mx, my, cw, ch, { sz: 24, hi: (i, j) => (i * n + j === sel08 ? GOLDC : null) });
  if (!info08) { note('ゼロ行列は台帳に書けない（ランク 0）。どこかの成分を変えよう', 420, 200, REDC, 16); drawSelfTest(); return; }
  let L = info08, y = my + n * ch + 36;
  note('単因子：' + L.divs.map(bStr).join(' | ') + '　　ランク r = ' + L.r + '　　H(T) = log r = ' + fmtN(Math.log(L.r), 4), 56, y, INK, 15);
  note('‖T‖₂ = √' + bStr(matBig(mat08).reduce((s, r) => s + r.reduce((t, v) => t + v * v, 0n), 0n)), 56, y + 26, INK, 15);
  // 台帳の棒
  let bx = 470, by = 150, sc = Math.min(160, 720 / Math.max(L.size, L.mid, L.tot, 0.5));
  note('節約（素数ごと）', bx, by - 8, INK, 14);
  let xx = bx;
  L.rows.forEach((e, k) => {
    let w = e.s * sc; noStroke(); fill(...pcol(k)); rect(xx, by, w, 34);
    if (w > 46) noteC('p = ' + e.p, xx + w / 2, by + 17, [255, 255, 255], 13);
    xx += w;
  });
  if (!L.rows.length) note('（どの素数でも節約 0：単因子が全部 1）', bx + 6, by + 22, DIMC, 13);
  stroke(...INK); strokeWeight(1.5); line(bx, by - 4, bx, by + 190);
  note('Σ_p (H − P_p) = ' + fmtN(L.tot, 4), xx + 10, by + 22, INK, 15);
  note('まん中の量', bx, by + 64, INK, 14);
  noStroke(); fill(...DIMC); rect(bx, by + 72, L.mid * sc, 34);
  note('(1/r)·log(d_1 ⋯ d_r) = ' + fmtN(L.mid, 4), bx + L.mid * sc + 10, by + 94, INK, 15);
  note('大きさ', bx, by + 136, INK, 14);
  noStroke(); fill(...INK); rect(bx, by + 144, L.size * sc, 34);
  note('log ‖T‖₂ = ' + fmtN(L.size, 4), bx + L.size * sc + 10, by + 166, INK, 15);
  let okLed = L.tot <= L.mid + 1e-12 && L.mid <= L.size + 1e-12, eq = Math.abs(L.tot - L.size) < 1e-9;
  note(okLed ? (eq ? '✓ 等号：節約の合計 = 大きさ（ふつうの積公式）' : '✓ 節約の合計 ≤ まん中の量 ≤ 大きさ（差 ' + fmtN(L.size - L.tot, 4) + '）') : '✗', bx, by + 214, okLed ? GREENC : REDC, 17);
  // 素数ごとの明細
  let ty = 420;
  panelBox(40, ty, 1210, 190);
  note('明細（節約が 0 でない素数 = いちばん大きい単因子を割る素数）', 56, ty + 26, INK, 15);
  L.rows.slice(0, 8).forEach((e, k) => {
    let sp = savingSplit(L.divs, e.p), x = 56 + (k % 4) * 300, yy = ty + 56 + Math.floor(k / 4) * 66;
    note('p = ' + e.p + '：a_i = (' + sp.exps.join(', ') + ')', x, yy, pcol(k), 15);
    note('節約 ' + fmtN(e.s, 4) + ' = ' + fmtN(sp.common, 3) + ' + 隠れ ' + fmtN(sp.hidden, 3), x, yy + 22, DIMC, 13);
  });
  if (L.rows.length > 8) note('…ほか ' + (L.rows.length - 8) + ' 個の素数', 56, ty + 180, DIMC, 13);
  panelBox(30, 640, 1220, 124);
  note('1 × 1（ただの整数 n）：節約は v_p(n)·log p、合計は log |n|。等号で、01 の積公式そのもの。', 46, 668, INK, 15);
  note('足が 2 本にはなれた行列では、ふつうは不等号。節約は 1 つの素数につき (a の平均)·log p をこえず、行列式（小行列式）は大きさで抑えられる。', 46, 694, INK, 15);
  note('プレプリント（2026 年 12 月）では、足をどこに置いた一般のテンソルにも同じ形の不等式が成り立つと主張されている。そこでは P は計算できず、', 46, 720, REDC, 14);
  note('存在だけが示されているとされる（査読前。一般の枠組みは Lean の検証範囲に含まれていない）。このスケッチが確かめるのは行列の場合だけ', 46, 744, REDC, 14);
  drawSelfTest();
}
function setMat08(m) { mat08 = m.map((r) => r.slice()); sel08 = 0; recompute08(); }
function keyPressed() {
  let n = mat08.length, i = Math.floor(sel08 / n), j = sel08 % n;
  if (key === RIGHT_ARROW) sel08 = (sel08 + 1) % (n * n);
  else if (key === LEFT_ARROW) sel08 = (sel08 + n * n - 1) % (n * n);
  else if (key === UP_ARROW) { mat08[i][j] = clampv(mat08[i][j] + 1, -EMAX08, EMAX08); recompute08(); }
  else if (key === DOWN_ARROW) { mat08[i][j] = clampv(mat08[i][j] - 1, -EMAX08, EMAX08); recompute08(); }
  else if (key >= '1' && key <= '4' && key.length === 1) setMat08(PRESETS08[Number(key) - 1]);
  else if (key === 'n' || key === 'N') { seedRng(880 + seed08++); setMat08(randomMat08()); }
  else if (key === 's' || key === 'S') saveCanvas('tensor_ledger', 'png');
  return false;
}
function randomMat08() { let n = 2 + rndInt(2), m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push(rndBetween(-9, 9)); } return m; }
function mousePressed() { let n = mat08.length; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (inBox(mouseX, mouseY, 80 + j * 78, 150 + i * 58, 78, 58)) sel08 = i * n + j; }

// やってみよう
// 1. 例 1（12）で ↑ ↓ を押し、等号がいつも成り立つことを見よう。素数（13 など）のときの棒は？
// 2. 例 2（U）の右下の 4 を 5, 6, 7 と変えると、節約が出る素数はどう変わる？（行列式 = 右下 − 1）
// 3. 例 4（6 × 単位行列）は、節約の合計 = まん中の量になる。大きさとの差はどこから来る？
// 4. 節約の合計が大きさに近い 2 × 2 の行列を探そう。等号になるのはどんなとき？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okInt = true, worst = 0;
  for (let n = 1; n <= 300; n++) { let L = ledgerInfo(matBig([[n]])); worst = Math.max(worst, Math.abs(L.tot - Math.log(n))); if (!near(L.tot, L.size, 1e-9) || !near(L.size, Math.log(n), 1e-9)) okInt = false; }
  check('整数 n = 1〜300（1 × 1 の行列）：節約の合計 = log n = 大きさ（等号。誤差 ' + worst.toExponential(1) + '）', okInt);
  let l12 = ledgerInfo(matBig([[12]]));
  check('12：p = 2 の節約 2·log 2、p = 3 の節約 log 3', l12.rows.length === 2 && near(l12.rows[0].s, 2 * Math.log(2), 1e-12) && near(l12.rows[1].s, Math.log(3), 1e-12));
  let lu = ledgerInfo(matBig([[1, 1], [1, 4]]));
  check('U（p = 3）：節約の合計 = log(3/2)、大きさ = (1/2)·log 19（誤差 1e-12 以内）', lu.rows.length === 1 && lu.rows[0].p === 3 && near(lu.tot, Math.log(1.5), 1e-12) && near(lu.size, 0.5 * Math.log(19), 1e-12));
  seedRng(91); let okLed = true, okMid = true, used = 0, withSaving = 0, minGap = Infinity;
  for (let t = 0; t < 230 && used < 200; t++) {
    let n = 2 + rndInt(3), m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push(rndBetween(-9, 9)); }
    if (t % 5 === 0) m[n - 1] = m[0].map((v) => 3 * v);          // ランクが足りない行列もまぜる
    let L = ledgerInfo(matBig(m)); if (!L) continue; used++;
    if (L.tot > L.size + 1e-12) okLed = false;
    if (L.tot > L.mid + 1e-12 || L.mid > L.size + 1e-12) okMid = false;
    if (L.tot > 1e-9) withSaving++; minGap = Math.min(minGap, L.size - L.tot);
  }
  check('種つきの整数行列 200 個（2×2〜4×4、ランク落ちもふくむ）：Σ_p 節約 ≤ log ‖T‖₂（節約が正のもの ' + withSaving + ' 個）', okLed && used === 200 && withSaving > 120);
  check('その理由の 2 段：Σ 節約 ≤ (1/r)·log(d_1 ⋯ d_r) ≤ log ‖T‖₂（いちばん小さい差 ' + fmtN(minGap, 3) + '）', okMid);
  check('ゼロ行列は対象外として null を返す', ledgerInfo(matBig([[0, 0], [0, 0]])) === null);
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
// ---- 測り方の道具（値が決まる場合だけ：足が 2 本の整数行列）
// H = 足の距離 × log(ランク)。p での測り方 P = 距離 a × log Σ p^(−a_i / a)（a_i = 単因子の p 進付値）。J = log(p を法としたランク)
function pAdicExps(divs, p) { return divs.map((d) => vpOf(d, BigInt(p))); }
function measH(r, a) { return (a === undefined ? 1 : a) * Math.log(r); }
function measP(exps, p, a) { a = a === undefined ? 1 : a; let s = 0; for (let e of exps) s += Math.pow(p, -e / a); return a * Math.log(s); }
function savingAt(divs, p) { let ex = pAdicExps(divs, p); return measH(ex.length) - measP(ex, p); }   // 節約 H − P（距離 1）
function savingSplit(divs, p) {        // 節約 = 全成分が p^amin で割れる分 + 隠れた分（0 以上 log r 以下）
  let ex = pAdicExps(divs, p), amin = Math.min(...ex), s = 0;
  for (let e of ex) s += Math.pow(p, -(e - amin));
  return { common: amin * Math.log(p), hidden: Math.log(ex.length / s), exps: ex };
}
function savingPrimes(divs) { return divs.length ? factorBig(divs[divs.length - 1]).map((e) => Number(e[0])) : []; }   // 節約が 0 でない素数 = いちばん大きい単因子を割る素数
function frobLog(m) { let s = 0n; for (let r of m) for (let v of r) s += v * v; return 0.5 * bigLn(s); }   // log ‖T‖₂（成分の 2 乗の和の平方根の log）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
