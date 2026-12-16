// ============================================
// 07 p での測り方 P ─ 【主張】の枠組みの中の、値が決まる例（計算は【古典】のスミス標準形、説明は【読み】）
// 前回（シリーズ 90）の値段 H は、足を距離 1 に置いた行列では H(M) = log(ランク)。素数のことは何も知らない。
// 2026 年 12 月のプレプリント「算術テンソル幾何」では、素数 p ごとの測り方 P があると主張されている（一般の値は計算できない）。
// 整数行列（足の距離 1）なら値が決まる：P(M) = log Σ_i p^(−a_i)。a_i は単因子が p で割れる回数（付値）。
// 節約 H − P = 「全成分が p^a で割れる分」a·log p ＋ 「隠れた分」（0 以上 log r 以下）。Eto の解説にある式を再計算
// ← → 素数 p　1〜4 例を選ぶ　N 種つきの乱数で新しい行列　S 画像を保存
// ============================================

const PL07 = [2, 3, 5, 7];               // ★ 素数
const PRESETS07 = [                      // ★ 例：[名前, 単因子]
  ['U（p = 3）：成分は 3 で割れない', [1, 3]], ['9 × 単位行列：全成分が 9 で割れる', [9, 9, 9]],
  ['単因子 1 | 3 | 9：隠れた分だけ', [1, 3, 9]], ['単因子 2 | 6 | 12 | 36：両方ある', [2, 6, 12, 36]]];
let mat07 = null, divs07 = [], name07 = '', selP07 = 1, seed07 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  load07(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function load07(k) {
  name07 = PRESETS07[k][0];
  if (k === 0) mat07 = matBig([[1, 1], [1, 4]]);
  else if (k === 1) mat07 = matBig([[9, 0, 0], [0, 9, 0], [0, 0, 9]]);
  else { seedRng(770 + k); mat07 = plantedMatrix(PRESETS07[k][1].length, PRESETS07[k][1], 8); }
  divs07 = snfRun(mat07).divs;
}

function draw() {
  paperBg();
  let p = PL07[selP07], r = divs07.length;
  hudTitle('p での測り方 P：単因子の「p で割れる回数」を全部見る', '← → 素数 p　1〜4 例を選ぶ　N 新しい行列　S 画像を保存', '【主張】 【読み】');
  note(name07, 56, 124, DIMC, 14);
  drawMatrix(mat07, 70, 142, 62, 46, { sz: 18 });
  let sp = savingSplit(divs07, p), hv = measH(r), pv = measP(sp.exps, p), my = 142 + mat07.length * 46 + 36;
  note('単因子：' + divs07.map(bStr).join(' | ') + '　　ランク r = ' + r, 56, my, INK, 16);
  // 単因子の付値の塔
  let tx = 480, ty = 330;
  note('場所 p = ' + p + '：単因子が p で割れる回数 a_i と、重み p^(−a_i)', tx, 128, pcol(selP07), 15);
  for (let i = 0; i < r; i++) {
    let x = tx + i * 110, a = sp.exps[i];
    for (let k = 0; k < Math.min(a, 6); k++) { stroke(...LINEC); strokeWeight(1); fill(...pcol(selP07)); rect(x, ty - 30 - k * 30, 70, 26, 4); }
    stroke(...INK); strokeWeight(1.5); line(x - 6, ty, x + 76, ty);
    noteC('d = ' + bStr(divs07[i]), x + 35, ty + 18, INK, 14);
    noteC('a = ' + a, x + 35, ty + 40, pcol(selP07), 15);
    noteC('重み ' + (a === 0 ? '1' : '1/' + Math.pow(p, a)), x + 35, ty + 62, DIMC, 13);
  }
  note('Σ 重み = ' + fmtN(Math.exp(pv), 4) + '　（全部 1 なら r = ' + r + '）', tx, ty + 96, INK, 15);
  // 棒
  let bx = 300, by = 470, sc = 150;
  panelBox(40, by - 30, 1210, 180);
  let zx = 650;
  stroke(...INK); strokeWeight(1); line(zx, by - 14, zx, by + 136); note('0', zx - 4, by - 18, DIMC, 12);
  note('H(M) = log r = ' + fmtN(hv, 4), 56, by + 14, INK, 15); noStroke(); fill(...INK); rect(zx, by, hv * sc, 18);
  note('P(M) = log Σ p^(−a_i) = ' + fmtN(pv, 4), 56, by + 48, GREENC, 15); noStroke(); fill(...GREENC); rect(zx, by + 34, clampv(pv * sc, -200, 600), 18);
  note('節約 H − P = ' + fmtN(hv - pv, 4), 56, by + 82, REDC, 15);
  let sx = zx + clampv(pv * sc, -200, 600), tot = hv - pv, wAll = hv * sc - clampv(pv * sc, -200, 600), w1 = tot > 1e-12 ? (wAll * sp.common) / tot : 0;
  noStroke(); fill(...REDC); rect(sx, by + 68, w1, 18); fill(...GOLDC); rect(sx + w1, by + 68, wAll - w1, 18);
  note('= 全成分が p^' + Math.min(...sp.exps) + ' で割れる分 ' + fmtN(sp.common, 4) + '（赤）', 56, by + 112, REDC, 14);
  note('+ 隠れた分 ' + fmtN(sp.hidden, 4) + '（黄。0 以上 log r = ' + fmtN(Math.log(r), 4) + ' 以下）', 56, by + 134, GOLDC, 14);
  // 素数ごとの表
  let qx = 930;
  note('ほかの素数での節約', qx, by + 14, INK, 14);
  PL07.concat([11]).forEach((q, k) => { let s = savingAt(divs07, q); note('p = ' + q + '：' + fmtN(s, 4), qx + (k % 2) * 150, by + 40 + Math.floor(k / 2) * 24, s > 1e-12 ? REDC : DIMC, 14); });
  note('（単因子を割らない素数では 0）', qx, by + 122, DIMC, 13);
  panelBox(30, 664, 1220, 100);
  note('成分の最大公約数が見るのは、いちばん小さい a だけ（赤）。P は全部の単因子を見るので、成分には見えない割り切れ方（黄）も数える。', 46, 692, INK, 15);
  note('ただし黄色の分は「やわらかく」数えられ、1 つの素数につき log r まで。プレプリントによれば P は一般のテンソルにも存在すると主張されている', 46, 718, REDC, 14);
  note('が、値を計算できるのは、こうして標準形で決まる場合だけ（一般の枠組みは Lean の検証範囲に含まれていない）。式の整理は Eto の解説による読み方', 46, 742, GOLDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) selP07 = (selP07 + 1) % PL07.length;
  else if (key === LEFT_ARROW) selP07 = (selP07 + PL07.length - 1) % PL07.length;
  else if (key >= '1' && key <= '4' && key.length === 1) load07(Number(key) - 1);
  else if (key === 'n' || key === 'N') {
    seedRng(900 + seed07++); let d = [], cur = 1, n = 2 + rndInt(3), pool = [1, 1, 2, 3, 3, 5];
    for (let i = 0; i < n; i++) { cur *= pool[rndInt(pool.length)]; d.push(cur); }
    mat07 = plantedMatrix(n, d, 8); divs07 = snfRun(mat07).divs; name07 = '種つきの乱数で作った行列';
  } else if (key === 's' || key === 'S') saveCanvas('local_measure', 'png');
  return false;
}

// やってみよう
// 1. 例 1（U）で p = 3 と p = 2 をくらべよう。節約が 0 でないのはどちら？
// 2. 例 2（9 × 単位行列）の節約は 2·log 3。黄色（隠れた分）が 0 なのはなぜ？
// 3. 例 3（1 | 3 | 9）は赤が 0 で黄色だけ。黄色の上限 log 3 にどのくらい近い？
// 4. N で行列を出し、単因子を見て、p = 2, 3, 5 のどこで節約が出るかを先に予想しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okU = true;
  for (let p of primesUpTo(97)) {
    let d = snfRun(matBig([[1, 1], [1, 1 + p]])).divs, q = p === 2 ? 3 : 2;
    if (!near(measP(pAdicExps(d, p), p), Math.log(1 + 1 / p), 1e-12) || !near(measH(d.length), Math.log(2), 1e-12) || !near(measP(pAdicExps(d, q), q), Math.log(2), 1e-12)) okU = false;
  }
  check('U = [[1,1],[1,1+p]]（p ≤ 97）：P = log(1 + 1/p)、H = log 2、ほかの素数では P = log 2（1e-12）', okU);
  seedRng(91); let okRange = true, okSum = true, okZero = true, hiddenPos = 0, commonPos = 0, cases = 0;
  for (let t = 0; t < 60; t++) {
    let n = 2 + rndInt(4), d = [], cur = [1, 2, 3][rndInt(3)]; for (let i = 0; i < n; i++) { d.push(cur); cur *= [1, 2, 3, 5, 6][rndInt(5)]; }
    let m = plantedMatrix(n, d, 10), dv = snfRun(m).divs;
    for (let p of [2, 3, 5, 7]) {
      let sp = savingSplit(dv, p), s = savingAt(dv, p); cases++;
      if (sp.hidden < -1e-12 || sp.hidden > Math.log(n) + 1e-12) okRange = false;
      if (!near(sp.common + sp.hidden, s, 1e-12)) okSum = false;
      if ((dv[n - 1] % BigInt(p) !== 0n) !== (Math.abs(s) < 1e-12)) okZero = false;
      if (sp.hidden > 1e-9) hiddenPos++; if (sp.common > 1e-9) commonPos++;
    }
  }
  check('種つきの行列 60 個 × 素数 4 個：隠れた分は 0 以上 log r 以下（正だった回数 ' + hiddenPos + '）', okRange && hiddenPos > 40 && cases === 240);
  check('節約 = 全成分が割れる分 + 隠れた分（1e-12。全成分が割れた回数 ' + commonPos + '）', okSum && commonPos > 20);
  check('節約が 0 ⇔ p がいちばん大きい単因子を割らない', okZero);
  let d9 = snfRun(matBig([[9, 0, 0], [0, 9, 0], [0, 0, 9]])).divs, s9 = savingSplit(d9, 3);
  check('9 × 単位行列（p = 3）：節約 = 2·log 3、隠れた分 = 0、P = log 3 − 2·log 3', near(s9.common, 2 * Math.log(3), 1e-12) && near(s9.hidden, 0, 1e-12) && near(measP(s9.exps, 3), -Math.log(3), 1e-12));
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
