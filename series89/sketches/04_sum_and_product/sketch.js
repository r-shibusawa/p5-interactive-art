// ============================================
// 04 直和とテンソル積 【古典】
// 行列 A と B をななめに並べたものが直和 A ⊕ B、A の各成分を「その数 × B」に置きかえたものがクロネッカー積 A ⊗ B。
// ランクは、直和で足し算（rank A + rank B）、積で掛け算（rank A × rank B）になる。
// log を取ると、積のランクが足し算になる：log rank(A ⊗ B) = log rank A + log rank B。
// → 「log ランク」は、テンソルを作るのにかかる「値段」のように足していける（次の回への入口）。
// A / B それぞれのランクを変える（0〜3）　N 数を入れかえる　↑ ↓ コピーの数 n
// ============================================

let ra04 = 2, rb04 = 3, seed04 = 11, copies04 = 3, matA04 = null, matB04 = null;
const ENTRY04 = 2;                       // ★ もとになる乱数の大きさ（−ENTRY04 〜 ENTRY04）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake04();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function remake04() { rngPush(seed04 * 16 + ra04 * 4 + rb04); matA04 = matOfRank(3, 3, ra04, ENTRY04); matB04 = matOfRank(3, 3, rb04, ENTRY04); rngPop(); }

function draw() {
  paperBg();
  hudTitle('直和とテンソル積：ランクは足し算と掛け算になる', 'A / B それぞれのランクを変える（0〜3）　N 数を入れかえる　↑ ↓ コピーの数 n');
  let S = dirSumMat(matA04, matB04), K = kronMat(matA04, matB04), rA = rankExact(matA04), rB = rankExact(matB04), rS = rankExact(S), rK = rankExact(K);
  note('A　ランク ' + rA, 40, 130, VERM, 16); drawMat(matA04, 40, 142, 40, { col: VERM });
  note('B　ランク ' + rB, 40, 310, TEAL, 16); drawMat(matB04, 40, 322, 40, { col: TEAL });
  note('直和 A ⊕ B（6 × 6）', 220, 130, INK, 16);
  drawMat(S, 220, 142, 40, { hi: (i, j) => (S[i][j] === 0 ? null : i < 3 ? [236, 150, 128] : [130, 196, 196]) });
  note('ランク ' + rS + ' = ' + rA + ' + ' + rB, 220, 410, rS === rA + rB ? OKC : BADC, 18);
  note('クロネッカー積 A ⊗ B（9 × 9）', 500, 130, INK, 16);
  drawMat(K, 500, 142, 40, { col: PLUM });
  stroke(...INK); strokeWeight(2); noFill(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(500 + j * 120, 142 + i * 120, 120, 120);
  note('ランク ' + rK + ' = ' + rA + ' × ' + rB, 500, 530, rK === rA * rB ? OKC : BADC, 18);
  note('太い枠 (i, j) の中身 = A[i][j] × B', 500, 556, DIMC, 13);
  // log のグラフ
  let px = 900; panelBox(px - 20, 100, 370, 640);
  note('log を取ると、掛け算が足し算になる', px, 132, INK, 15); note('（自然対数。log 1 = 0）', px, 152, DIMC, 12);
  let unit = 150, lg = (r) => (r > 0 ? Math.log(r) : 0), by = 190;
  let bars = [['log rank A', lg(rA), VERM, rA], ['log rank B', lg(rB), TEAL, rB], ['log rank(A ⊗ B)', lg(rK), PLUM, rK]];
  for (let b = 0; b < 3; b++) {
    let y = by + b * 54; note(bars[b][0] + ' = ' + (bars[b][3] > 0 ? fmtN(bars[b][1], 3) : '−∞（ランク 0）'), px, y, INK, 13);
    noStroke(); fill(...bars[b][2]); rect(px, y + 8, bars[b][1] * unit, 16);
    if (b === 2 && rK > 0) { fill(...VERM); rect(px, y + 28, lg(rA) * unit, 8); fill(...TEAL); rect(px + lg(rA) * unit, y + 28, lg(rB) * unit, 8); }
  }
  note('下の細い帯 = log rank A と log rank B をつないだもの', px, by + 180, DIMC, 12);
  // n 個のコピー
  note('A を n 個テンソル積すると（n = ' + copies04 + '）', px, 420, INK, 15);
  note('rank(A ⊗ … ⊗ A) = ' + rA + '^' + copies04 + ' = ' + rA ** copies04, px, 450, VERM, 18);
  note('大きさは ' + 3 ** copies04 + ' × ' + 3 ** copies04, px, 474, DIMC, 13);
  note('1 個あたりの log ランク = ' + (rA > 0 ? fmtN(Math.log(rA), 3) : '−∞') + '（n によらない）', px, 500, INK, 13);
  note('A を n 個直和すると', px, 550, INK, 15); note('rank(A ⊕ … ⊕ A) = ' + copies04 + ' × ' + rA + ' = ' + copies04 * rA, px, 580, TEAL, 18);
  note('積は「同時に持つ」、直和は「どちらか」。', px, 640, DIMC, 13); note('log では積は足し算。直和は log(' + rA + ' + ' + rB + ') = ' + (rS > 0 ? fmtN(Math.log(rS), 3) : '−∞') + '。', px, 660, DIMC, 13);
  note('種 ' + seed04, px, 722, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'a' || key === 'A') { ra04 = (ra04 + 1) % 4; remake04(); }
  else if (key === 'b' || key === 'B') { rb04 = (rb04 + 1) % 4; remake04(); }
  else if (key === 'n' || key === 'N') { seed04++; remake04(); }
  else if (key === UP_ARROW) copies04 = Math.min(8, copies04 + 1);
  else if (key === DOWN_ARROW) copies04 = Math.max(1, copies04 - 1);
  return false;
}

// やってみよう
// 1. A でランクを 1 にしよう。A ⊗ B のランクは B のランクと同じになる。9 × 9 の表のどこを見ると分かる？
// 2. どちらかをランク 0（全部 0）にすると、積は 0、直和はもう片方のランクのまま
// 3. A ⊕ B は左上と右下にしか数がない。左下・右上が 0 だから、行の独立さがそのまま足される
// 4. log rank(A ⊗ B) の棒が、A と B の棒をつないだ長さと同じになることを確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(404); let okS = true, okK = true, okL = true, n = 0;
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) for (let t = 0; t < 2; t++) {
    let A = matOfRank(3, 3, a, 2), B = matOfRank(3, 4, b, 2);
    if (rankExact(A) !== a || rankExact(B) !== b) okS = false;
    if (rankExact(dirSumMat(A, B)) !== a + b) okS = false;
    if (rankExact(kronMat(A, B)) !== a * b) okK = false;
    if (a > 0 && b > 0 && !near(Math.log(rankExact(kronMat(A, B))), Math.log(a) + Math.log(b), 1e-12)) okL = false;
    n++;
  }
  check('rank(A ⊕ B) = rank A + rank B（ランク 0〜3 の全部の組 × 2、' + n + ' 例、正確な整数計算）', okS && n === 32);
  check('rank(A ⊗ B) = rank A × rank B（同じ ' + n + ' 例）', okK);
  check('log rank(A ⊗ B) = log rank A + log rank B（誤差 1e-12 以下）', okL);
  let A = matOfRank(2, 2, 2, 2), B = matOfRank(2, 2, 1, 2), C = matOfRank(2, 2, 2, 2);
  check('(A ⊗ B) ⊗ C = A ⊗ (B ⊗ C)（成分がすべて一致）', matEq(kronMat(kronMat(A, B), C), kronMat(A, kronMat(B, C))));
  check('A を 3 個テンソル積：ランク 2³ = 8、ランク 1 の B なら 1', rankExact(kronMat(kronMat(A, A), A)) === 8 && rankExact(kronMat(kronMat(B, B), B)) === 1);
  check('(A ⊗ B)(C ⊗ C) = (A C) ⊗ (B C)（積と ⊗ は入れかえられる）', matEq(matMul(kronMat(A, B), kronMat(C, C)), kronMat(matMul(A, C), matMul(B, C))));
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
