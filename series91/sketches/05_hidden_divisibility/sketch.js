// ============================================
// 05 成分には見えない p ─ 【古典】スミス標準形 ／ 測り方 P の値は【主張】の枠組みの中の【読み】の例
// U = [[1, 1], [1, 1 + p]] の成分は、どれも p で割れない。それでも、行を引き、列を引くと diag(1, p) になる。
// 隠れていたのは「2 つの行が p を法として同じ」という情報。右の絵：U の列が作る点の集まり（整数の組み合わせ）は、
// 全部の格子点のうち「y − x が p の倍数」の点だけ。p 個に 1 個の割合で、これが単因子 p の意味
// この例は Eto の解説にある数値を再計算したもの（P の値：足の距離 1、H(U) = log 2、P(U) = log(1 + 1/p)）
// ← → 素数 p を変える　スペース 操作を 1 手進める　S 画像を保存
// ============================================

const PMAX05 = 97;                       // ★ p の上限
const RANGE05 = 9;                       // ★ 格子の絵の範囲（−9〜9）
let pList05 = [], pIdx05 = 1, stage05 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  pList05 = primesUpTo(PMAX05);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function matU05(p) { return matBig([[1, 1], [1, 1 + p]]); }
function inColumnLattice05(x, y, p) { return (((y - x) % p) + p) % p === 0; }   // (x, y) = a·(1, 1) + b·(1, 1 + p) と書けるか ⇔ y − x が p の倍数

function draw() {
  paperBg();
  let p = pList05[pIdx05];
  hudTitle('成分には見えない p：行と列を引くと現れる', '← → 素数 p を変える　スペース 操作を 1 手進める　S 画像を保存', '【古典】 【主張】 【読み】');
  // 3 つの行列
  let ms = [matU05(p), matBig([[1, 1], [0, p]]), matBig([[1, 0], [0, p]])], labs = ['U', '行 2 − 行 1', '列 2 − 列 1'], y0 = 150;
  for (let k = 0; k < 3; k++) {
    let x = 60 + k * 210, on = k <= stage05;
    if (!on) { note('？', x + 50, y0 + 60, LINEC, 40); continue; }
    note(labs[k], x - 4, y0 - 16, k === 0 ? INK : GREENC, 15);
    drawMatrix(ms[k], x, y0, 60, 50, { sz: 22, hi: (i, j) => (k === 2 && i === j ? GREENC : k === 1 && i === 1 ? GOLDC : k === 2 && j === 1 && i === 0 ? GOLDC : null) });
    if (k < 2 && stage05 > k) { stroke(...GREENC); strokeWeight(2); arrowLine(x + 142, y0 + 50, x + 186, y0 + 50, 10); }
  }
  // p を法として見る
  let ry = 300;
  note('U を p = ' + p + ' を法として見ると（余りだけを書く）', 56, ry, INK, 15);
  drawMatrix([[1 % p, 1 % p], [1 % p, (1 + p) % p]], 70, ry + 18, 60, 44, { sz: 20, hi: () => REDC });
  note('2 つの行が同じ → ランクは 1 に落ちる', 220, ry + 50, REDC, 15);
  note('でも、どの成分も p で割れない（最大公約数は 1）', 220, ry + 76, DIMC, 14);
  // 測り方
  let hh = Math.log(2), pp = Math.log(1 + 1 / p);
  panelBox(40, 440, 600, 190);
  note('測り方（足の距離 1。値が決まる場合の計算）', 56, 466, INK, 15);
  note('H(U) = log(ランク) = log 2 = ' + fmtN(hh, 4), 56, 496, INK, 16);
  note('場所 ' + p + '：P(U) = log(1 + 1/' + p + ') = ' + fmtN(pp, 4), 56, 524, GREENC, 16);
  note('節約 H − P = log(2p / (p + 1)) = ' + fmtN(hh - pp, 4), 56, 552, REDC, 16);
  note('ほかの素数の場所：U は単位行列と同じあつかい → P = log 2、節約 0', 56, 580, DIMC, 14);
  note('p を大きくすると節約は log 2 に近づく（log r = log 2 をこえない）', 56, 604, DIMC, 14);
  let bx = 420, bw = 190;
  noStroke(); fill(...INK); rect(bx, 484, (bw * hh) / hh, 12); fill(...GREENC); rect(bx, 512, (bw * pp) / hh, 12); fill(...REDC); rect(bx + (bw * pp) / hh, 540, (bw * (hh - pp)) / hh, 12);
  // 格子の絵
  let cx = 960, cy = 372, sc = 14.5;
  panelBox(cx - 290, cy - 262, 580, 548);
  for (let x = -RANGE05; x <= RANGE05; x++) for (let y = -RANGE05; y <= RANGE05; y++) {
    let on = inColumnLattice05(x, y, p);
    noStroke(); fill(...(on ? GREENC : LINEC)); circle(cx + x * sc * 1.9, cy - y * sc * 1.55 - 20, on ? 11 : 5);
  }
  let px = (x) => cx + x * sc * 1.9, py = (y) => cy - y * sc * 1.55 - 20;
  stroke(...INK); strokeWeight(2.5); arrowLine(px(0), py(0), px(1), py(1), 9);
  if (stage05 < 2) { if (1 + p <= RANGE05) { stroke(...REDC); arrowLine(px(0), py(0), px(1), py(1 + p), 9); } }
  else if (p <= RANGE05) { stroke(...REDC); arrowLine(px(0), py(0), px(0), py(p), 9); }
  note('緑 = U の列（1, 1) と (1, ' + (1 + p) + ') の整数の組み合わせで作れる点 ＝ y − x が ' + p + ' の倍数', cx - 274, cy + 228, GREENC, 13);
  note('全部の格子点の ' + p + ' 個に 1 個。' + (stage05 < 2 ? '黒 = (1, 1)、赤 = (1, ' + (1 + p) + ')' : '操作のあと：黒 = (1, 1)、赤 = (0, ' + p + ')。同じ点の集まり') + (p + 1 > RANGE05 ? '（赤は絵の外）' : ''), cx - 274, cy + 250, DIMC, 13);
  note('割り切れ方は、成分ではなく、点の並び方に隠れている', cx - 274, cy + 272, DIMC, 13);
  panelBox(30, 690, 1220, 74);
  note('読み方（Eto の解説による）：p での測り方 P は、整数の逆をもつ基底の取りかえで変わらないので、U を diag(1, p) にしてから測れる。', 46, 718, GOLDC, 14);
  note('P の一般論は 2026 年 12 月のプレプリントで主張されているもの（査読前）。ここで計算しているのは、スミス標準形で値が決まる 2 × 2 の場合だけ', 46, 744, REDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) pIdx05 = Math.min(pList05.length - 1, pIdx05 + 1);
  else if (key === LEFT_ARROW) pIdx05 = Math.max(0, pIdx05 - 1);
  else if (key === ' ') stage05 = (stage05 + 1) % 3;
  else if (key === 's' || key === 'S') saveCanvas('hidden_divisibility', 'png');
  return false;
}

// やってみよう
// 1. スペースで 2 手進め、どの行・列を引いたかを確かめよう。逆の操作（足す）も整数の操作になっている
// 2. p = 2, 3, 5, 7 と変えて、緑の点のしま模様の間隔を見よう。緑の点の割合は？
// 3. 節約 log(2p / (p + 1)) は、p = 2 と p = 97 でいくつ？ なぜ log 2 をこえない？
// 4. [[1, 1], [1, 1 + 6]] だと、隠れているのは何？（04 の N や、行列を書きかえて試そう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okUnit = true, okSnf = true, okP = true, okOther = true, okRank = true, cnt = 0;
  for (let p of pList05) {
    let u = matU05(p), r = snfRun(u), bp = BigInt(p); cnt++;
    for (let row of u) for (let v of row) if (v % bp === 0n) okUnit = false;
    if (r.divs.join() !== '1,' + p || !matSame(matMul(matMul(r.U, u), r.V), r.D)) okSnf = false;
    if (!near(measP(pAdicExps(r.divs, p), p), Math.log(1 + 1 / p), 1e-12) || !near(measH(r.divs.length), Math.log(2), 1e-12)) okP = false;
    let q = p === 2 ? 3 : 2; if (!near(measP(pAdicExps(r.divs, q), q), Math.log(2), 1e-12)) okOther = false;
    if (rankModP(u, bp) !== 1 || rankModP(u, BigInt(q)) !== 2) okRank = false;
  }
  check('p ≤ ' + PMAX05 + ' の素数 ' + cnt + ' 個：U の成分はどれも p で割れない', okUnit && cnt === 25);
  check('U のスミス標準形は diag(1, p)（U·M·V = D もぴったり）', okSnf);
  check('P(U) = log(1 + 1/p)、H(U) = log 2（誤差 1e-12 以内）', okP);
  check('ほかの素数の場所では P = log 2（節約 0）', okOther);
  check('p を法としたランクは 1、ほかの素数では 2', okRank);
  let okLat = true, pts = 0;
  for (let p of [2, 3, 5, 7]) {
    let made = new Set();
    for (let a = -40; a <= 40; a++) for (let b = -12; b <= 12; b++) made.add((a + b) + ',' + (a + (1 + p) * b));
    for (let x = -RANGE05; x <= RANGE05; x++) for (let y = -RANGE05; y <= RANGE05; y++) { pts++; if (made.has(x + ',' + y) !== inColumnLattice05(x, y, p)) okLat = false; }
  }
  check('格子の絵：総当たりで作った点 = 「y − x が p の倍数」の点（' + pts + ' 点、p = 2, 3, 5, 7）', okLat);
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
