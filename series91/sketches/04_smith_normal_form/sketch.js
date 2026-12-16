// ============================================
// 04 スミス標準形 ─ 【古典】（スミス、1861）
// 整数の行列に「整数の逆をもつ操作」だけを使う：行（列）を入れかえる、行（列）に別の行（列）の整数倍を足す、符号を変える。
// どんな整数行列も、これだけで対角形にできて、対角には d_1 | d_2 | …（前の数が次の数を割り切る）が並ぶ。これが単因子。
// 単因子は操作のしかたによらず決まる。成分を見ただけでは分からない「割り切れ方」が、ここに現れる
// スペース 自動で進める / 止める　→ ← 1 手進む・戻る　1〜4 例を選ぶ　N 種つきの乱数で新しい行列　R 最初から　S 画像を保存
// ============================================

const PRESETS04 = [                      // ★ 例の行列
  [[2, 4, 4], [-6, 6, 12], [10, -4, -16]],
  [[1, 1], [1, 4]],
  [[4, 0], [0, 6]],
  [[2, 1, 0, 0], [1, 2, 1, 0], [0, 1, 2, 1], [0, 0, 1, 2]]];
const SPEED04 = 50;                      // ★ 自動で進めるときの 1 手のフレーム数
let mat04 = null, res04 = null, idx04 = 0, play04 = true, seed04 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  load04(matBig(PRESETS04[0]));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function load04(m) { mat04 = m; res04 = snfRun(m); idx04 = 0; }
function entryGcd(m) { let g = 0n; for (let r of m) for (let v of r) g = bGcd(g, v); return g; }   // 全成分の最大公約数

function draw() {
  paperBg();
  hudTitle('スミス標準形：整数の逆をもつ操作だけで、対角形にする', 'スペース 自動 / 止める　→ ← 1 手進む・戻る　1〜4 例を選ぶ　N 新しい行列　R 最初から　S 画像を保存', '【古典】');
  let steps = res04.steps, last = steps.length - 1;
  if (play04 && frameCount % SPEED04 === 0 && idx04 < last) idx04++;
  let st = steps[idx04], n = st.A.length, nc = st.A[0].length, cw = n > 3 ? 84 : 100, ch = n > 3 ? 58 : 70;
  // もとの行列
  note('もとの行列 M', 60, 128, DIMC, 14);
  drawMatrix(mat04, 70, 146, 56, 40, { sz: 16 });
  // 今の行列
  let mx = 470, my = 190;
  note('手 ' + idx04 + ' / ' + last + (idx04 === last ? '（完成）' : ''), mx - 10, 128, INK, 16);
  note(st.desc, mx - 10, 156, GREENC, 18);
  drawMatrix(st.A, mx, my, cw, ch, { sz: 24, hi: (i, j) => {
    if (idx04 === last) return i === j && st.A[i][j] !== 0n ? GREENC : null;
    if (st.kind === 'row') return i === st.i ? REDC : i === st.j ? GOLDC : null;
    if (st.kind === 'col') return j === st.i ? REDC : j === st.j ? GOLDC : null;
    return null; } });
  if (st.kind !== 'none' && idx04 !== last) note('赤 = 変わった' + (st.kind === 'row' ? '行' : '列') + '、黄 = 使った' + (st.kind === 'row' ? '行' : '列'), mx - 10, my + n * ch + 36, DIMC, 13);
  // 進み具合
  noStroke(); fill(...LINEC); rect(mx - 10, my + n * ch + 52, 420, 8, 4); fill(...GREENC); rect(mx - 10, my + n * ch + 52, (420 * idx04) / Math.max(1, last), 8, 4);
  // 変わらないもの
  let px = 930;
  panelBox(px, 112, 320, 190);
  note('操作で変わらないもの', px + 16, 138, INK, 15);
  note('全成分の最大公約数 = ' + bStr(entryGcd(st.A)), px + 16, 166, GREENC, 15);
  note('（はじめ：' + bStr(entryGcd(mat04)) + '）', px + 16, 188, DIMC, 13);
  if (n === nc) { note('行列式の絶対値 = ' + bStr(bAbs(matDet(st.A))), px + 16, 220, GREENC, 15); note('（はじめ：' + bStr(bAbs(matDet(mat04))) + '）', px + 16, 242, DIMC, 13); }
  note('ランク = ' + res04.divs.length, px + 16, 274, GREENC, 15);
  // 結果
  panelBox(px, 322, 320, 210);
  note('単因子（完成したときの対角）', px + 16, 348, INK, 15);
  if (idx04 === last) {
    note(res04.divs.map(bStr).join(' | '), px + 16, 380, GREENC, 20);
    note('d_1 = 全成分の最大公約数', px + 16, 412, DIMC, 13);
    if (n === nc) note('d_1 × … × d_n = 行列式の絶対値', px + 16, 432, DIMC, 13);
    let okUV = matSame(matMul(matMul(res04.U, mat04), res04.V), res04.D);
    note('U·M·V = D ' + (okUV ? '✓' : '✗') + '　det U = ' + bStr(matDet(res04.U)) + '、det V = ' + bStr(matDet(res04.V)), px + 16, 462, okUV ? GREENC : REDC, 14);
    note('U = 行の操作をまとめた行列', px + 16, 490, DIMC, 13); note('V = 列の操作をまとめた行列', px + 16, 510, DIMC, 13);
  } else note('まだ途中（→ か スペース）', px + 16, 380, DIMC, 15);
  panelBox(30, 640, 1220, 124);
  note('やり方：残りの中でいちばん小さい（0 でない）数を左上に運び、その行と列を、割り算の余りで消していく（ユークリッドの互除法と同じ）。', 46, 668, INK, 15);
  note('余りが残ったら、もっと小さい数ができたので、それを左上に運んでやり直す。左上が残り全部を割り切るまで続ける。', 46, 694, INK, 15);
  note('使う操作は、逆も整数の操作（入れかえ・整数倍を足す・符号）。だから「割り切れ方」の情報をこわさない。', 46, 720, GREENC, 15);
  note('例 2 は成分がどれも 3 で割れないのに、単因子に 3 が出る（05 でくわしく）。例 3 は対角なのに、まだ標準形ではない', 46, 746, DIMC, 14);
  drawSelfTest();
}
function randomMatrix04() {              // 単因子を仕込んだ 3 × 3 の行列（種つき）
  seedRng(400 + seed04++);
  let d = [], cur = 1, pool = [1, 1, 2, 2, 3, 5];
  for (let i = 0; i < 3; i++) { cur *= pool[rndInt(pool.length)]; d.push(cur); }
  return plantedMatrix(3, d, 7);
}
function keyPressed() {
  if (key === ' ') { play04 = !play04; if (play04 && idx04 === res04.steps.length - 1) idx04 = 0; }
  else if (key === RIGHT_ARROW) { play04 = false; idx04 = Math.min(res04.steps.length - 1, idx04 + 1); }
  else if (key === LEFT_ARROW) { play04 = false; idx04 = Math.max(0, idx04 - 1); }
  else if (key >= '1' && key <= '4' && key.length === 1) load04(matBig(PRESETS04[Number(key) - 1]));
  else if (key === 'n' || key === 'N') load04(randomMatrix04());
  else if (key === 'r' || key === 'R') idx04 = 0;
  else if (key === 's' || key === 'S') saveCanvas('smith_normal_form', 'png');
  return false;
}

// やってみよう
// 1. 例 1 を ← → で 1 手ずつ追い、どの手で「全成分の最大公約数 2」が左上に現れるかを見よう
// 2. 例 3 の diag(4, 6) は、なぜ標準形ではない？ 完成形の 2 | 12 と、4 × 6 = 2 × 12 を確かめよう
// 3. 例 4（対角が 2、となりが 1）の単因子は？ 行列式 5 はどこに出る？
// 4. N で新しい行列を出し、完成する前に d_1（最大公約数）を当てよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r1 = snfRun(matBig(PRESETS04[0])), r3 = snfRun(matBig(PRESETS04[2])), r2 = snfRun(matBig([[2, 0], [0, 3]]));
  check('例 1 の単因子は 2 | 6 | 12、diag(4, 6) → 2 | 12、diag(2, 3) → 1 | 6', r1.divs.join() === '2,6,12' && r3.divs.join() === '2,12' && r2.divs.join() === '1,6');
  seedRng(91); let okUV = true, okDet = true, okChain = true, okProd = true, okPlant = true, okInv = true, nontriv = 0, stepsAll = 0;
  for (let t = 0; t < 30; t++) {
    let n = 2 + rndInt(4), d = [], cur = 1; for (let i = 0; i < n; i++) { cur *= [1, 1, 2, 3, 4, 5, 6][rndInt(7)]; d.push(cur); }
    let m = plantedMatrix(n, d, 12), r = snfRun(m), prod = 1n, g0 = entryGcd(m), det0 = bAbs(matDet(m));
    if (!matSame(matMul(matMul(r.U, m), r.V), r.D)) okUV = false;
    if (bAbs(matDet(r.U)) !== 1n || bAbs(matDet(r.V)) !== 1n) okDet = false;
    for (let i = 0; i + 1 < r.divs.length; i++) if (r.divs[i + 1] % r.divs[i] !== 0n) okChain = false;
    for (let v of r.divs) prod *= v;
    if (prod !== det0) okProd = false;
    if (r.divs.map(String).join() !== d.join()) okPlant = false;
    for (let s of r.steps) { stepsAll++; if (entryGcd(s.A) !== g0 || bAbs(matDet(s.A)) !== det0) okInv = false; }
    if (d[n - 1] > 1) nontriv++;
  }
  check('種つきの行列 30 個（2×2〜5×5、単因子が 1 だけでないもの ' + nontriv + ' 個）：U·M·V = D がぴったり', okUV && nontriv >= 20);
  check('det U、det V は ±1（整数の逆をもつ）', okDet);
  check('d_i は d_(i+1) を割り切る。積は行列式の絶対値', okChain && okProd);
  check('仕込んだ単因子が、そのまま出てくる', okPlant);
  check('途中の全部の手（' + stepsAll + ' 手）で、最大公約数と行列式の絶対値が変わらない', okInv && stepsAll > 300);
  let rr = snfRun(matBig([[1, 2, 3], [2, 4, 6]]));
  check('正方形でない・ランクが足りない行列でも：[[1,2,3],[2,4,6]] の単因子は 1 だけ（ランク 1）', rr.divs.join() === '1' && matSame(matMul(matMul(rr.U, matBig([[1, 2, 3], [2, 4, 6]])), rr.V), rr.D));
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
