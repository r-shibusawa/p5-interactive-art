// ============================================
// 01 ランクは情報の量 【古典】
// 行 i ごとに、値 y(i) の列にだけ 1 を置いた表を「ラベル行列」と呼ぶ。どの行にも 1 が 1 個だけある。
// 同じ値の行は同じ行になるので、ランク（独立な行の数）= y の「異なる値の個数」。
// ランクは「この表から i について何通りの区別がつくか」＝情報の量を数えている。
// 2 つの関数 f, g を組にしたラベル (f(i), g(i)) では、ランク = 異なる組の数。
// 1〜6 関数 f を選ぶ　← → 2 つ目の関数 g（なし → 6 種）　↑ ↓ 割る数 m　N 乱数の関数を作り直す
// ============================================

const ROWS01 = 12;                       // ★ 行の数（i = 0, 1, …, ROWS01 − 1）
let f01 = 0, g01 = -1, m01 = 4, seed01 = 3;
const NAMES01 = ['i を m で割った余り', 'i を m で割った商', 'i² を m で割った余り', '乱数で決めた関数（値は 0〜m−1）', 'i そのもの（全部ちがう）', 'いつも 0（定数）'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function funcValues(kind, m, seed) {     // 関数の値の列 y(0), …, y(ROWS01 − 1)
  let o = []; rngPush(seed * 1000 + m);
  for (let i = 0; i < ROWS01; i++) o.push(kind === 0 ? i % m : kind === 1 ? Math.floor(i / m) : kind === 2 ? (i * i) % m : kind === 3 ? rndInt(m) : kind === 4 ? i : 0);
  rngPop(); return o;
}
function labelMatrix(ys, V) {            // ラベル行列：行 i の、列 ys[i] にだけ 1
  return ys.map((y) => { let r = new Array(V).fill(0); r[y] = 1; return r; });
}
function countDistinct(ys) { let seen = {}, n = 0; for (let y of ys) if (!seen[y]) { seen[y] = 1; n++; } return n; }
function pairCodes(ys, zs) { let V = Math.max(...zs) + 1; return [ys.map((y, i) => y * V + zs[i]), (Math.max(...ys) + 1) * V, V]; }   // 組 (y, z) → 1 つの番号 y·V + z

function draw() {
  paperBg();
  hudTitle('ランクは情報の量：ラベル行列のランク = 異なる値の個数', '1〜6 関数 f を選ぶ　← → 2 つ目の関数 g（なし → 6 種）　↑ ↓ 割る数 m　N 乱数の関数を作り直す');
  let ys = funcValues(f01, m01, seed01), zs = g01 >= 0 ? funcValues(g01, m01, seed01 + 50) : null;
  let codes = ys, V = Math.max(...ys) + 1, Vz = 1;
  if (zs) [codes, V, Vz] = pairCodes(ys, zs);
  let M = labelMatrix(codes, V), rk = rankExact(M), nd = countDistinct(codes);
  // 左：関数の表
  panelBox(30, 100, 250, 640);
  note('i', 50, 130, INK, 15); note('f(i)', 100, 130, VERM, 15); if (zs) note('g(i)', 160, 130, TEAL, 15);
  let firstRow = {};
  for (let i = 0; i < ROWS01; i++) {
    let y = 160 + i * 44, isNew = firstRow[codes[i]] === undefined; if (isNew) firstRow[codes[i]] = i;
    note(String(i), 50, y, INK, 16); note(String(ys[i]), 100, y, VERM, 16); if (zs) note(String(zs[i]), 160, y, TEAL, 16);
    note(isNew ? '新しい' : '行 ' + firstRow[codes[i]] + ' と同じ', 200, y, isNew ? OKC : DIMC, 11);
  }
  note('f：' + NAMES01[f01], 40, 708, VERM, 12); note('g：' + (zs ? NAMES01[g01] : 'なし'), 40, 728, TEAL, 12);
  // 中央：ラベル行列
  let cell = Math.min(40, 560 / V), mx = 320, my = 170;
  note('ラベル行列（' + ROWS01 + ' 行 × ' + V + ' 列）' + (zs ? '：列 = 組 (f, g)' : '：列 = f の値'), mx, 130, INK, 15);
  for (let j = 0; j < V; j++) if (cell >= 14) noteC(zs ? Math.floor(j / Vz) + '' + (j % Vz) : String(j), mx + j * cell + cell / 2, my - 12, DIMC, Math.min(12, cell * 0.55));
  for (let i = 0; i < ROWS01; i++) for (let j = 0; j < V; j++) {
    stroke(...LINEC); strokeWeight(1); let isNew = firstRow[codes[i]] === i;
    if (M[i][j]) fill(...(isNew ? VERM : [236, 170, 150])); else fill(...PANEL);
    rect(mx + j * cell, my + i * 44 - 30, cell, 40);
    if (M[i][j] && cell >= 14) noteC('1', mx + j * cell + cell / 2, my + i * 44 - 9, [255, 255, 255], 14);
  }
  // 右：数
  let px = 920; panelBox(px - 20, 100, 350, 640);
  note('ランク（消去法で計算）', px, 140, INK, 15); note(String(rk), px, 190, VERM, 44);
  note('異なる' + (zs ? '組' : '値') + 'の個数（数えただけ）', px, 240, INK, 15); note(String(nd), px, 290, TEAL, 44);
  note(rk === nd ? '→ 一致' : '→ 不一致？', px + 90, 290, rk === nd ? OKC : BADC, 16);
  note('情報の量 = log₂(ランク) = ' + fmtN(Math.log2(rk), 2) + ' ビット', px, 340, INK, 15);
  note('（2 を底とする log。i は log₂ ' + ROWS01 + ' = ' + fmtN(Math.log2(ROWS01), 2) + ' ビット）', px, 362, DIMC, 12);
  if (zs) {
    let rf = countDistinct(ys), rg = countDistinct(zs);
    note('f だけ：' + rf + '　g だけ：' + rg, px, 420, INK, 15);
    note('大きいほう ≤ 組のランク ≤ 掛け算', px, 450, DIMC, 13);
    note(Math.max(rf, rg) + ' ≤ ' + rk + ' ≤ ' + Math.min(rf * rg, ROWS01), px, 480, VERM, 20);
    note(rk === Math.max(rf, rg) ? '片方がもう片方を決めている → 増えない' : rk === rf * rg ? '2 つは独立 → ちょうど掛け算' : '一部だけ重なっている', px, 512, TEAL, 13);
  } else note('← → で 2 つ目の関数 g を足すと、ランクは増える？', px, 420, DIMC, 13);
  note('赤い行 = 新しい値が出た行（独立な行）。', px, 600, DIMC, 13); note('うすい行 = 前に出た行のコピー。', px, 620, DIMC, 13);
  note('m = ' + m01 + '　種 ' + seed01, px, 722, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '6') f01 = Number(key) - 1;
  else if (key === RIGHT_ARROW) g01 = g01 >= 5 ? -1 : g01 + 1;
  else if (key === LEFT_ARROW) g01 = g01 < 0 ? 5 : g01 - 1;
  else if (key === UP_ARROW) m01 = Math.min(6, m01 + 1);
  else if (key === DOWN_ARROW) m01 = Math.max(2, m01 - 1);
  else if (key === 'n' || key === 'N') seed01++;
  return false;
}

// やってみよう
// 1. 1〜6 で f を変えよう。「全部ちがう」ならランクは 12、「定数」なら 1。その間はいくつ？
// 2. f = 余り（1）、g = 商（→ を 2 回）、m = 4 にすると、組のランクは 12 になる。なぜ？（i = 4·商 + 余り）
// 3. f = 余り、g = i² の余り にすると、g を足してもランクは増えない。g が f から決まるから
// 4. m = 6 で f = 余り、g = 商：3 × 4 ではなく 6 × 2 に分けても、やはり 12。分け方によらない

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(101); let ok = true, okPair = true, okBound = true, cases = 0;
  for (let t = 0; t < 30; t++) {
    let n = 4 + rndInt(12), V = 2 + rndInt(6), ys = [], zs = [];
    for (let i = 0; i < n; i++) { ys.push(rndInt(V)); zs.push(rndInt(3)); }
    if (rankExact(labelMatrix(ys, V)) !== countDistinct(ys)) ok = false;
    let [pc, PV] = pairCodes(ys, zs), rp = rankExact(labelMatrix(pc, PV)), seen = {}, np = 0;
    for (let i = 0; i < n; i++) { let s = ys[i] + ',' + zs[i]; if (!seen[s]) { seen[s] = 1; np++; } }
    if (rp !== np) okPair = false;
    if (rp < Math.max(countDistinct(ys), countDistinct(zs)) || rp > Math.min(countDistinct(ys) * countDistinct(zs), n)) okBound = false;
    cases++;
  }
  check('乱数の関数 ' + cases + ' 個：ラベル行列のランク（消去法）= 異なる値の個数', ok && cases === 30);
  check('2 つの関数の組：ランク = 異なる組の数（文字列で数え直して一致）', okPair);
  check('大きいほう ≤ 組のランク ≤ min（掛け算, 行の数）', okBound);
  let rem = funcValues(0, 4, 1), quo = funcValues(1, 4, 1), sq = funcValues(2, 4, 1);
  check('余りと商（m = 4）の組は ' + ROWS01 + ' 行を全部区別する', countDistinct(pairCodes(rem, quo)[0]) === ROWS01 || ROWS01 > 16);
  check('i² の余りは i の余りから決まる → 足してもランクは増えない', countDistinct(pairCodes(rem, sq)[0]) === countDistinct(rem));
  check('F_p（p = 2, 3, 10007）で数えても同じランク（成分が 0 と 1 で、行が同じか別の列かだから）', [2, 3, 10007].every((p) => rankModP(labelMatrix(rem, 4), p) === countDistinct(rem)));
  reportSelfTest();
}

// ==================================================
// ここから下は「テンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙：紺のインク、朱色と青緑のしるし）
const PAPERC = [246, 244, 236];          // 背景（方眼紙）
const INK = [24, 40, 72];                // 文字（紺）
const VERM = [214, 69, 40], TEAL = [22, 130, 132], OKC = [30, 126, 88], BADC = [196, 52, 40];
const DIMC = [104, 114, 132], PANEL = [255, 254, 250], LINEC = [203, 212, 222], GOLD = [198, 148, 30], PLUM = [126, 74, 150];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function paperBg() {                     // 方眼紙の背景（20 px ごとの細い線、100 px ごとに少し濃く）
  background(...PAPERC); strokeWeight(1);
  for (let x = 0; x < width; x += 20) { stroke(203, 212, 222, x % 100 === 0 ? 150 : 70); line(x, 0, x, height); }
  for (let y = 0; y < height; y += 20) { stroke(203, 212, 222, y % 100 === 0 ? 150 : 70); line(0, y, width, y); }
}
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】など）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...TEAL); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function drawMat(M, x, y, cell, opt) {  // 行列を方眼に描く。opt = { col: 色, hi: (i, j) → 色か null, nums: 数字を書くか }
  opt = opt || {}; let R = M.length, C = R ? M[0].length : 0, col = opt.col || TEAL;
  let big = 1; for (let r of M) for (let v of r) big = Math.max(big, Math.abs(Number(v)));
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    let v = Number(M[i][j]), h = opt.hi ? opt.hi(i, j) : null;
    stroke(...LINEC); strokeWeight(1);
    if (h) fill(...h); else if (v !== 0) fill(col[0], col[1], col[2], 40 + 150 * Math.min(1, Math.abs(v) / big)); else fill(...PANEL);
    rect(x + j * cell, y + i * cell, cell, cell);
    if (opt.nums !== false && cell >= 18) { noStroke(); fill(...INK); textSize(Math.min(15, cell * 0.5)); textAlign(CENTER, CENTER); text(String(M[i][j]), x + j * cell + cell / 2, y + i * cell + cell / 2 + 1); }
  }
  textAlign(LEFT, BASELINE);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ数の表をくり返せる）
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
function rndSmall(a) { return rndInt(2 * a + 1) - a; }          // −a 〜 a の整数
function rndMat(R, C, a) { let M = []; for (let i = 0; i < R; i++) { M.push([]); for (let j = 0; j < C; j++) M[i].push(rndSmall(a)); } return M; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 整数の行列の正確な計算（BigInt。分数を出さない消去法）
function toBig(M) { return M.map((r) => r.map((v) => BigInt(v))); }
function rankExact(M0) {               // ランク = 消去法で残る段の数。割り算は必ず割り切れるので、誤差はゼロ
  let M = toBig(M0), R = M.length, C = R ? M[0].length : 0, rk = 0, prev = 1n;
  for (let c = 0; c < C && rk < R; c++) {
    let p = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) continue;
    let tmp = M[rk]; M[rk] = M[p]; M[p] = tmp;
    let piv = M[rk][c];
    for (let i = rk + 1; i < R; i++) { let f = M[i][c]; for (let j = c + 1; j < C; j++) M[i][j] = (M[i][j] * piv - f * M[rk][j]) / prev; M[i][c] = 0n; }
    prev = piv; rk++;
  }
  return rk;
}
function detBig(M0) {                  // 正方行列の行列式（BigInt）
  let M = toBig(M0), n = M.length, prev = 1n, sign = 1n;
  for (let c = 0; c < n; c++) {
    let p = -1; for (let i = c; i < n; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) return 0n;
    if (p !== c) { let tmp = M[c]; M[c] = M[p]; M[p] = tmp; sign = -sign; }
    let piv = M[c][c];
    for (let i = c + 1; i < n; i++) { let f = M[i][c]; for (let j = c + 1; j < n; j++) M[i][j] = (M[i][j] * piv - f * M[c][j]) / prev; M[i][c] = 0n; }
    prev = piv;
  }
  return sign * M[n - 1][n - 1];
}
function rankModP(M0, p) {             // p で割った余りの世界（有限体 F_p）でのランク。p は小さい素数
  let M = M0.map((r) => r.map((v) => ((Number(v) % p) + p) % p)), R = M.length, C = R ? M[0].length : 0, rk = 0;
  for (let c = 0; c < C && rk < R; c++) {
    let q = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0) { q = i; break; }
    if (q < 0) continue;
    let tmp = M[rk]; M[rk] = M[q]; M[q] = tmp;
    let inv = 1, b = M[rk][c], e = p - 2; while (e > 0) { if (e & 1) inv = (inv * b) % p; b = (b * b) % p; e >>= 1; }   // フェルマーの小定理で逆数
    for (let i = rk + 1; i < R; i++) { let f = (M[i][c] * inv) % p; if (f) for (let j = c; j < C; j++) M[i][j] = (((M[i][j] - f * M[rk][j]) % p) + p) % p; }
    rk++;
  }
  return rk;
}
function matMul(A, B) { let R = A.length, C = B[0].length, K = B.length, o = []; for (let i = 0; i < R; i++) { o.push([]); for (let j = 0; j < C; j++) { let s = 0; for (let k = 0; k < K; k++) s += A[i][k] * B[k][j]; o[i].push(s); } } return o; }
function matEq(A, B) { if (A.length !== B.length) return false; for (let i = 0; i < A.length; i++) { if (A[i].length !== B[i].length) return false; for (let j = 0; j < A[i].length; j++) if (A[i][j] !== B[i][j]) return false; } return true; }
function identMat(n) { let M = []; for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(i === j ? 1 : 0); } return M; }
function dirSumMat(A, B) {             // 直和 A ⊕ B：ななめに並べる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra + rb; i++) { o.push([]); for (let j = 0; j < ca + cb; j++) o[i].push(i < ra && j < ca ? A[i][j] : i >= ra && j >= ca ? B[i - ra][j - ca] : 0); }
  return o;
}
function kronMat(A, B) {               // クロネッカー積 A ⊗ B：A の各成分を「その数 × B」のブロックに置きかえる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra * rb; i++) { o.push([]); for (let j = 0; j < ca * cb; j++) o[i].push(A[Math.floor(i / rb)][Math.floor(j / cb)] * B[i % rb][j % cb]); }
  return o;
}
function matOfRank(R, C, r, a) {       // ランクがちょうど r の R × C 整数行列（乱数で作り、ランクを確かめて、ちがえば作り直す）
  for (let tries = 0; tries < 200; tries++) { let M = r === 0 ? rndMat(R, C, 0) : matMul(rndMat(R, r, a), rndMat(r, C, a)); if (rankExact(M) === r) return M; }
  let M = rndMat(R, C, 0); for (let i = 0; i < r; i++) M[i][i] = 1; return M;
}
function invertibleMat(n, a) {         // 行列式が 0 でない n × n 整数行列
  for (let tries = 0; tries < 200; tries++) { let M = rndMat(n, n, a); if (detBig(M) !== 0n) return M; }
  return identMat(n);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
