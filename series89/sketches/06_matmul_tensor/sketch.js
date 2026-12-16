// ============================================
// 06 行列の掛け算はテンソル 【古典】
// 2 × 2 の行列の積 C = A·B は c_ik = Σ_j a_ij·b_jk。これを 1 つの式 Σ a_ij·b_jk·c_ki（= A·B·C の対角成分の和）にまとめると、
// 「a の添字 (i,j)、b の添字 (j,k)、c の添字 (k,i)」の 3 本の足をもつテンソル ⟨2,2,2⟩（4 × 4 × 4、1 が 8 個）になる。
// 添字 i は c と a、j は a と b、k は b と c が共有する → 3 本のワイヤーの三角形（05）。
// 8 個の項 = ランク 1 の部品 8 個。ふつうの計算は「ランク n³ 以下」という分解。もっと少なくできるか？ → 07
// ← → 項を選ぶ　スペース 自動で進める / 止める　N 数を入れかえる　↑ ↓ 下の表の n
// ============================================

let term06 = 0, auto06 = true, seed06 = 6, size06 = 3, matA06 = null, matB06 = null;
const SPEED06 = 70;                      // ★ 自動で進む速さ（フレーム数）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake06();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function remake06() { rngPush(seed06); matA06 = rndMat(2, 2, 5); matB06 = rndMat(2, 2, 5); rngPop(); }
function sg06(v) { return v < 0 ? '(' + v + ')' : String(v); }   // 負の数にはかっこ
function traceForm(T, n, A, B, C) {      // Σ T[a][b][c]·A_a·B_b·C_c（A, B, C は行列を 1 列に並べたもの）
  let a = A.flat(), b = B.flat(), c = C.flat(), s = 0;
  for (let k = 0; k < T.d.length; k++) if (T.d[k]) { let ix = tIdx(T.sh, k); s += T.d[k] * a[ix[0]] * b[ix[1]] * c[ix[2]]; }
  return s;
}

function draw() {
  paperBg();
  hudTitle('行列の掛け算はテンソル：3 本のワイヤーの三角形 ⟨2,2,2⟩', '← → 項を選ぶ　スペース 自動で進める / 止める　N 数を入れかえる　↑ ↓ 下の表の n');
  if (auto06 && frameCount % SPEED06 === 0) term06 = (term06 + 1) % 8;
  let i = (term06 >> 2) & 1, j = (term06 >> 1) & 1, k = term06 & 1, wc = [PLUM, VERM, TEAL];   // 添字 i, j, k の色
  // 左：三角形
  panelBox(30, 100, 400, 400);
  let P = { a: [110, 400], b: [350, 400], c: [230, 190] };
  let wires = [['c', 'a', 'i', i, 0], ['a', 'b', 'j', j, 1], ['b', 'c', 'k', k, 2]];
  for (let [p, q, nm, v, ci] of wires) {
    stroke(...wc[ci]); strokeWeight(5); line(P[p][0], P[p][1], P[q][0], P[q][1]);
    let mx = (P[p][0] + P[q][0]) / 2, my = (P[p][1] + P[q][1]) / 2, ox = nm === 'i' ? -46 : nm === 'k' ? 46 : 0, oy = nm === 'j' ? 30 : -6;
    noteC(nm + ' = ' + (v + 1), mx + ox, my + oy, wc[ci], 17);
  }
  for (let [nm, sub] of [['a', '' + (i + 1) + (j + 1)], ['b', '' + (j + 1) + (k + 1)], ['c', '' + (k + 1) + (i + 1)]]) { stroke(...INK); strokeWeight(2.5); fill(...PANEL); circle(P[nm][0], P[nm][1], 64); noteC(nm + sub, P[nm][0], P[nm][1], INK, 19); }
  note('足 a は (i, j)、足 b は (j, k)、足 c は (k, i) を持つ', 50, 132, INK, 14); note('線 = 2 本の足が共有する添字（1 か 2）', 50, 480, DIMC, 13);
  // 中央：8 個の項
  let tx = 460; panelBox(tx - 10, 100, 250, 400);
  note('8 個の項（i, j, k = 1, 2）', tx + 6, 132, INK, 15);
  for (let t = 0; t < 8; t++) {
    let ti = (t >> 2) & 1, tj = (t >> 1) & 1, tk = t & 1, y = 168 + t * 40, on = t === term06;
    if (on) { noStroke(); fill(255, 226, 150); rect(tx - 4, y - 22, 238, 32, 4); }
    note('a' + (ti + 1) + (tj + 1) + ' · b' + (tj + 1) + (tk + 1) + ' · c' + (tk + 1) + (ti + 1), tx + 6, y, on ? INK : DIMC, 17);
    note('→ C の ' + (ti + 1) + (tk + 1), tx + 150, y, on ? VERM : DIMC, 13);
  }
  // 右：テンソルのスライス
  let sx = 740; panelBox(sx - 10, 100, 520, 400);
  note('テンソル ⟨2,2,2⟩：4 × 4 × 4 = 64 個のうち 1 が 8 個', sx + 6, 132, INK, 15);
  let T = tMatMul(2), lab = ['11', '12', '21', '22'], hi = [i * 2 + j, j * 2 + k, k * 2 + i];
  for (let c = 0; c < 4; c++) {
    let x = sx + 24 + c * 124, y = 196; note('c' + lab[c] + ' のスライス', x, y - 30, c === hi[2] ? VERM : DIMC, 13);
    for (let b = 0; b < 4; b++) noteC('b' + lab[b], x + b * 25 + 12, y - 10, DIMC, 9);
    for (let a = 0; a < 4; a++) noteC('a' + lab[a], x - 12, y + a * 25 + 12, DIMC, 9);
    drawMat([0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => T.d[a * 16 + b * 4 + c])), x, y, 25, { col: TEAL, hi: (a, b) => (a === hi[0] && b === hi[1] && c === hi[2] ? [236, 120, 90] : null) });
  }
  note('光っているマス = 今の項 (a' + lab[hi[0]] + ', b' + lab[hi[1]] + ', c' + lab[hi[2]] + ')', sx + 6, 336, VERM, 14);
  let fl = flatRanks(T); note('3 つの切り口のランク：' + fl.join('・') + '（三角形のカットはワイヤーを 2 本またぐ → 2²）', sx + 6, 366, INK, 13);
  note('1 のマス 1 個 = ランク 1 の部品 1 個。全部で 8 個 → ランクは 8 以下。', sx + 6, 392, DIMC, 13);
  note('本当は 7 個で足りる（→ 07）。6 個では足りないことも知られている【古典】。', sx + 6, 414, DIMC, 13);
  // 下：数で確かめる
  let by = 530; panelBox(30, by, 700, 210);
  note('数で確かめる：今の項は a' + (i + 1) + (j + 1) + ' × b' + (j + 1) + (k + 1) + ' を、C = A·B の (' + (i + 1) + ', ' + (k + 1) + ') 成分に足す', 50, by + 30, INK, 14);
  let C = matMul(matA06, matB06);
  note('A', 50, by + 62, VERM, 14); drawMat(matA06, 50, by + 70, 46, { hi: (p, q) => (p === i && q === j ? [255, 226, 150] : null) });
  note('B', 190, by + 62, TEAL, 14); drawMat(matB06, 190, by + 70, 46, { hi: (p, q) => (p === j && q === k ? [255, 226, 150] : null) });
  note('A·B', 330, by + 62, INK, 14); drawMat(C, 330, by + 70, 46, { col: PLUM, hi: (p, q) => (p === i && q === k ? [255, 226, 150] : null) });
  note(sg06(matA06[i][j]) + ' × ' + sg06(matB06[j][k]) + ' = ' + matA06[i][j] * matB06[j][k], 460, by + 100, VERM, 18);
  note('(A·B)' + (i + 1) + (k + 1) + ' = ' + sg06(matA06[i][0]) + '·' + sg06(matB06[0][k]) + ' + ' + sg06(matA06[i][1]) + '·' + sg06(matB06[1][k]) + ' = ' + C[i][k], 460, by + 134, INK, 14);
  note('掛け算は全部で 8 回', 460, by + 166, DIMC, 13);
  let n = size06; panelBox(750, by, 510, 210);
  note('n × n の行列では（n = ' + n + '）', 770, by + 30, INK, 15);
  note('項の数 = n³ = ' + n ** 3 + '　　テンソルの大きさ = ' + n * n + ' × ' + n * n + ' × ' + n * n, 770, by + 62, VERM, 15);
  note('切り口のランク = n² = ' + n * n + '（ランクの下界）', 770, by + 92, INK, 14);
  note('ふつうの計算は、ランクが n³ 以下だと言っているだけ。', 770, by + 130, DIMC, 13);
  note('本当のランクは n² 以上 n³ 以下。正確な値を求めるのはむずかしい。', 770, by + 152, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { term06 = (term06 + 1) % 8; auto06 = false; }
  else if (key === LEFT_ARROW) { term06 = (term06 + 7) % 8; auto06 = false; }
  else if (key === ' ') auto06 = !auto06;
  else if (key === 'n' || key === 'N') { seed06++; remake06(); }
  else if (key === UP_ARROW) size06 = Math.min(8, size06 + 1);
  else if (key === DOWN_ARROW) size06 = Math.max(2, size06 - 1);
  return false;
}

// やってみよう
// 1. ← → で 8 個の項を順に見よう。三角形の 3 本の線の値 (i, j, k) が 1 つ決まると、項が 1 つ決まる
// 2. 右の 4 枚のスライスで、1 のマスが 8 個あることを数えよう。どのスライスにも 2 個ずつ
// 3. C の (1, 2) 成分に入る項はどれとどれ？ 表の「→ C の 12」を探そう
// 4. ↑ で n を大きくすると、n³ はどれくらい速く増える？ n = 8 で何回の掛け算？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true; for (let n = 2; n <= 3; n++) { let T = tMatMul(n), c = 0; for (let v of T.d) c += v; if (c !== n ** 3 || T.d.length !== n ** 6) ok = false; }
  check('⟨n,n,n⟩ は n⁶ 個の成分のうち 1 がちょうど n³ 個（n = 2, 3）', ok);
  check('n³ 個の部品 a_ij ⊗ b_jk ⊗ c_ki の和 = ⟨n,n,n⟩（成分がすべて一致、n = 2, 3）', tEq(tFromTerms([4, 4, 4], naiveTerms(2)), tMatMul(2)) && tEq(tFromTerms([9, 9, 9], naiveTerms(3)), tMatMul(3)));
  seedRng(606); ok = true;
  for (let t = 0; t < 30; t++) { let n = 2 + (t % 2), A = rndMat(n, n, 9), B = rndMat(n, n, 9), C = rndMat(n, n, 9), P = matMul(matMul(A, B), C), tr = 0; for (let d = 0; d < n; d++) tr += P[d][d]; if (traceForm(tMatMul(n), n, A, B, C) !== tr) ok = false; }
  check('Σ T[a][b][c]·A_a·B_b·C_c = A·B·C の対角成分の和（乱数の整数行列 30 組）', ok);
  check('切り口のランクは n²：⟨2,2,2⟩ は (4, 4, 4)、⟨3,3,3⟩ は (9, 9, 9)', flatRanks(tMatMul(2)).join() === '4,4,4' && flatRanks(tMatMul(3)).join() === '9,9,9');
  let T = tMatMul(2), cyc = tNew([4, 4, 4], (ix) => T.d[tPos(T.sh, [ix[1], ix[2], ix[0]])]);
  check('足を a → b → c → a と回しても同じテンソル（三角形の対称性）', tEq(T, cyc));
  ok = true; for (let t = 0; t < 8; t++) { let i = (t >> 2) & 1, j = (t >> 1) & 1, k = t & 1; if (T.d[tPos(T.sh, [i * 2 + j, j * 2 + k, k * 2 + i])] !== 1) ok = false; }
  check('8 個の項の場所 (a_ij, b_jk, c_ki) に、ちょうど 1 がある', ok);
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
// ---- テンソル = 形（各足の大きさ）と、数を 1 列に並べたもの。T = { sh: [d0, d1, …], d: [...] }
function tNew(sh, fn) {                // fn(添字の配列) → 成分
  let n = 1; for (let s of sh) n *= s;
  let T = { sh: sh.slice(), d: new Array(n).fill(0) };
  if (fn) for (let k = 0; k < n; k++) T.d[k] = fn(tIdx(sh, k));
  return T;
}
function tIdx(sh, k) { let o = new Array(sh.length); for (let a = sh.length - 1; a >= 0; a--) { o[a] = k % sh[a]; k = Math.floor(k / sh[a]); } return o; }   // 通し番号 → 添字
function tPos(sh, ix) { let k = 0; for (let a = 0; a < sh.length; a++) k = k * sh[a] + ix[a]; return k; }                                             // 添字 → 通し番号
function tEq(A, B) { if (A.sh.join() !== B.sh.join()) return false; for (let k = 0; k < A.d.length; k++) if (A.d[k] !== B.d[k]) return false; return true; }
function tFlatten(T, rowLegs) {        // 平坦化：rowLegs の足を行の番号に、残りの足を列の番号にまとめて、行列とみなす
  let n = T.sh.length, colLegs = []; for (let a = 0; a < n; a++) if (rowLegs.indexOf(a) < 0) colLegs.push(a);
  let R = 1, C = 1; for (let a of rowLegs) R *= T.sh[a]; for (let a of colLegs) C *= T.sh[a];
  let M = []; for (let i = 0; i < R; i++) M.push(new Array(C).fill(0));
  for (let k = 0; k < T.d.length; k++) {
    let ix = tIdx(T.sh, k), r = 0, c = 0;
    for (let a of rowLegs) r = r * T.sh[a] + ix[a];
    for (let a of colLegs) c = c * T.sh[a] + ix[a];
    M[r][c] = T.d[k];
  }
  return M;
}
function flatRanks(T) { let o = []; for (let a = 0; a < T.sh.length; a++) o.push(rankExact(tFlatten(T, [a]))); return o; }   // 足を 1 本だけ切りはなす切り口のランク
function tApplyLeg(T, a, M) {          // 足 a に行列 M（新しい大きさ × 古い大きさ）をかける
  let sh = T.sh.slice(); sh[a] = M.length;
  return tNew(sh, (ix) => { let s = 0, jx = ix.slice(); for (let j = 0; j < T.sh[a]; j++) { jx[a] = j; s += M[ix[a]][j] * T.d[tPos(T.sh, jx)]; } return s; });
}
function tKron(A, B) {                 // テンソル積：足ごとに添字を組にする（足 a の大きさは掛け算）
  let sh = A.sh.map((s, a) => s * B.sh[a]);
  return tNew(sh, (ix) => A.d[tPos(A.sh, ix.map((v, a) => Math.floor(v / B.sh[a])))] * B.d[tPos(B.sh, ix.map((v, a) => v % B.sh[a]))]);
}
function tSum(A, B) {                  // 直和：足ごとに添字の範囲を並べる（足 a の大きさは足し算）
  let sh = A.sh.map((s, a) => s + B.sh[a]);
  return tNew(sh, (ix) => ix.every((v, a) => v < A.sh[a]) ? A.d[tPos(A.sh, ix)] : ix.every((v, a) => v >= A.sh[a]) ? B.d[tPos(B.sh, ix.map((v, a) => v - A.sh[a]))] : 0);
}
function tFromTerms(sh, terms) {       // ランク 1 の部品 a ⊗ b ⊗ c の和。terms = [[a, b, c], …]
  return tNew(sh, (ix) => { let s = 0; for (let t of terms) { let p = 1; for (let a = 0; a < sh.length; a++) p *= t[a][ix[a]]; s += p; } return s; });
}
function tShared(N) { return tNew([N, N, N], (ix) => (ix[0] === ix[1] && ix[1] === ix[2] ? 1 : 0)); }    // D(N)：3 本の足が同じ添字を共有
function tWire(N) { return tNew([N, N, 1], (ix) => (ix[0] === ix[1] ? 1 : 0)); }                          // ワイヤー：足 0 と足 1 が添字を共有（足 2 は何も持たない）
function tWireOn(N, a, b) {              // 足 a と足 b をつなぐワイヤー（残りの足は大きさ 1）
  return tNew([0, 1, 2].map((l) => (l === a || l === b ? N : 1)), (ix) => (ix[a] === ix[b] ? 1 : 0));
}
function tWTensor() { return tNew([2, 2, 2], (ix) => (ix[0] + ix[1] + ix[2] === 1 ? 1 : 0)); }            // W テンソル
function tMatMul(n) {                  // 行列の掛け算のテンソル ⟨n,n,n⟩：成分 (a_ij, b_jk, c_ki) だけが 1
  return tNew([n * n, n * n, n * n], (ix) => {
    let i = Math.floor(ix[0] / n), j = ix[0] % n, j2 = Math.floor(ix[1] / n), k = ix[1] % n, k2 = Math.floor(ix[2] / n), i2 = ix[2] % n;
    return i === i2 && j === j2 && k === k2 ? 1 : 0;
  });
}
// ---- シュトラッセンの 7 回（2 × 2）。成分の順番は 11, 12, 21, 22。STR_U[r]・STR_V[r] = r 番目の掛け算の左と右、STR_W[r] = その積を C のどこに足すか
const STR_U = [[1, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 0], [0, 0, 0, 1], [1, 1, 0, 0], [-1, 0, 1, 0], [0, 1, 0, -1]];
const STR_V = [[1, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, -1], [-1, 0, 1, 0], [0, 0, 0, 1], [1, 1, 0, 0], [0, 0, 1, 1]];
const STR_W = [[1, 0, 0, 1], [0, 0, 1, -1], [0, 1, 0, 1], [1, 0, 1, 0], [-1, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0]];
function strassenTerms() {             // ⟨2,2,2⟩ のランク 1 の部品 7 個（3 本目の足は c_ki の順なので、C の成分 ik を ki に入れかえる）
  return STR_U.map((u, r) => [u, STR_V[r], [STR_W[r][0], STR_W[r][2], STR_W[r][1], STR_W[r][3]]]);
}
function naiveTerms(n) {               // ふつうの計算：n³ 個の部品 a_ij ⊗ b_jk ⊗ c_ki
  let o = [], e = (p) => { let v = new Array(n * n).fill(0); v[p] = 1; return v; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) o.push([e(i * n + j), e(j * n + k), e(k * n + i)]);
  return o;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
