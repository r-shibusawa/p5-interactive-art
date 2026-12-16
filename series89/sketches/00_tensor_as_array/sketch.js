// ============================================
// 00 テンソルは数の立体 【古典】
// 行列は「行と列」の 2 方向に数を並べた表。テンソルは 3 方向（もっと多くてもよい）に数を並べた箱。
// 添字の方向のことを「足」と呼ぶ。足を 1 本選んで切ると、箱は行列の束（スライス）になる。
// 選んだ足を行に、残りの 2 本をまとめて列にすると 3 × 9 の行列になる（平坦化）。そのランクも表示する。
// ドラッグ 回す　1 2 3 切る足を選ぶ　スペース スライスを離す / 戻す　N 数を入れかえる
// ============================================

const DIM00 = 3;                         // ★ 1 本の足の大きさ（2〜4）
const MAXV00 = 9;                        // ★ 成分は 0〜MAXV00 の整数
let seed00 = 89, box00 = null, cut00 = 0, apart00 = 1, apartNow00 = 1, yaw00 = -0.6, pitch00 = 0.45, hover00 = -1;
let SLICEC00 = [];                      // スライスの色（setup で決める）

function setup() {
  createCanvas(windowWidth, windowHeight);
  SLICEC00 = [VERM, TEAL, GOLD, PLUM];
  selfTest();
  box00 = makeBox(seed00);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeBox(seed) {                 // 種から 3 × 3 × 3 の数の箱を作る
  rngPush(seed); let T = tNew([DIM00, DIM00, DIM00], () => rndInt(MAXV00 + 1)); rngPop(); return T;
}
function sliceOf(T, a, r) {              // 足 a の添字を r に固定したスライス（行列）
  let rest = [0, 1, 2].filter((l) => l !== a), M = [];
  for (let p = 0; p < T.sh[rest[0]]; p++) { M.push([]); for (let q = 0; q < T.sh[rest[1]]; q++) { let ix = [0, 0, 0]; ix[a] = r; ix[rest[0]] = p; ix[rest[1]] = q; M[p].push(T.d[tPos(T.sh, ix)]); } }
  return M;
}
function project00(ix, gap) {            // 添字 (i, j, k) → 画面の位置。i は下向き、j は右向き、k は奥向き
  let c = (DIM00 - 1) / 2, p = [ix[1] - c, ix[0] - c, ix[2] - c];
  let ax = cut00 === 0 ? 1 : cut00 === 1 ? 0 : 2; p[ax] += (ix[cut00] - c) * gap;
  let cy = Math.cos(yaw00), sy = Math.sin(yaw00), cp = Math.cos(pitch00), sp = Math.sin(pitch00);
  let x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp; z = p[1] * sp + z * cp;
  let sc = 78 * (1 + z * 0.04);
  return [370 + x * sc, 440 + y * sc, z];
}

function draw() {
  paperBg();
  hudTitle('テンソルは数の立体：足を 1 本選んで切る', 'ドラッグ 回す　1 2 3 切る足を選ぶ　スペース スライスを離す / 戻す　N 数を入れかえる');
  apartNow00 += (apart00 - apartNow00) * 0.15;
  let gap = apartNow00 * 0.9, cells = [];
  for (let k = 0; k < box00.d.length; k++) { let ix = tIdx(box00.sh, k), q = project00(ix, gap); cells.push({ k, ix, x: q[0], y: q[1], z: q[2] }); }
  // マウスにいちばん近い成分
  hover00 = -1; let best = 26 * 26;
  for (let c of cells) { let d = (c.x - mouseX) ** 2 + (c.y - mouseY) ** 2; if (d < best) { best = d; hover00 = c.k; } }
  // スライスの枠
  for (let r = 0; r < DIM00; r++) {
    let rest = [0, 1, 2].filter((l) => l !== cut00), corners = [[0, 0], [0, DIM00 - 1], [DIM00 - 1, DIM00 - 1], [DIM00 - 1, 0]].map((pq) => { let ix = [0, 0, 0]; ix[cut00] = r; ix[rest[0]] = pq[0]; ix[rest[1]] = pq[1]; return project00(ix, gap); });
    let col = SLICEC00[r % 4]; stroke(col[0], col[1], col[2], 150); strokeWeight(1.5); fill(col[0], col[1], col[2], 22);
    beginShape(); for (let q of corners) vertex(q[0], q[1]); endShape(CLOSE);
  }
  cells.sort((a, b) => a.z - b.z);
  for (let c of cells) {
    let col = SLICEC00[c.ix[cut00] % 4], rad = 17 * (1 + c.z * 0.04), on = c.k === hover00;
    stroke(...(on ? INK : col)); strokeWeight(on ? 3 : 1.5); fill(...PANEL); circle(c.x, c.y, rad * 2);
    noteC(String(box00.d[c.k]), c.x, c.y + 1, INK, 15 * (1 + c.z * 0.04));
  }
  note('足 i（縦）・足 j（横）・足 k（奥）。全部で ' + DIM00 + ' × ' + DIM00 + ' × ' + DIM00 + ' = ' + box00.d.length + ' 個の数', 40, 720, INK, 14);
  if (hover00 >= 0) { let ix = tIdx(box00.sh, hover00); note('T[' + ix.join(', ') + '] = ' + box00.d[hover00] + '　（通し番号 ' + hover00 + ' = ' + ix[0] + '·' + DIM00 * DIM00 + ' + ' + ix[1] + '·' + DIM00 + ' + ' + ix[2] + '）', 40, 744, VERM, 14); }
  // 右：スライスと平坦化
  let nm = ['i', 'j', 'k'], px = 740, hx = hover00 >= 0 ? tIdx(box00.sh, hover00) : null, rest = [0, 1, 2].filter((l) => l !== cut00);
  panelBox(px - 20, 100, 530, 640);
  note('足 ' + nm[cut00] + ' で切ったスライス（行 = ' + nm[rest[0]] + '、列 = ' + nm[rest[1]] + '）', px, 130, INK, 15);
  for (let r = 0; r < DIM00; r++) {
    let x = px + r * 170, cell = Math.min(44, 132 / DIM00);
    note(nm[cut00] + ' = ' + r, x, 160, SLICEC00[r % 4], 14);
    drawMat(sliceOf(box00, cut00, r), x, 170, cell, { col: SLICEC00[r % 4], hi: (p, q) => (hx && hx[cut00] === r && hx[rest[0]] === p && hx[rest[1]] === q ? [255, 226, 150] : null) });
  }
  let F = tFlatten(box00, [cut00]), cell = Math.min(50, 480 / (DIM00 * DIM00));
  note('平坦化：足 ' + nm[cut00] + ' を行に、(' + nm[rest[0]] + ', ' + nm[rest[1]] + ') の組を列にした ' + F.length + ' × ' + F[0].length + ' の行列', px, 350, INK, 15);
  note('行 r は、スライス ' + nm[cut00] + ' = r を 1 行に読んだもの', px, 372, DIMC, 13);
  for (let r = 0; r < DIM00; r++) drawMat([F[r]], px, 386 + r * cell, cell, { col: SLICEC00[r % 4], hi: (p, q) => (hx && hx[cut00] === r && hx[rest[0]] * DIM00 + hx[rest[1]] === q ? [255, 226, 150] : null) });
  let fr = flatRanks(box00), y = 400 + DIM00 * cell + 30;
  note('この行列のランク（独立な行の数）= ' + fr[cut00], px, y, VERM, 17);
  note('3 通りの切り口のランク：足 i → ' + fr[0] + '　足 j → ' + fr[1] + '　足 k → ' + fr[2], px, y + 28, INK, 14);
  note('ランク = 「ほかの行の足し算・定数倍では作れない行」の数。', px, y + 56, DIMC, 13);
  note('行列では行のランク = 列のランクだが、テンソルでは切り口ごとにちがってよい。', px, y + 76, DIMC, 13);
  note('種 ' + seed00, px, 722, DIMC, 12);
  drawSelfTest();
}
function mouseDragged() { yaw00 += (mouseX - pmouseX) * 0.01; pitch00 = clampv(pitch00 + (mouseY - pmouseY) * 0.01, -1.3, 1.3); return false; }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') cut00 = Number(key) - 1;
  else if (key === ' ') apart00 = apart00 > 0.5 ? 0 : 1;
  else if (key === 'n' || key === 'N') { seed00++; box00 = makeBox(seed00); }
  return false;
}

// やってみよう
// 1. 1・2・3 で切る足を変えよう。同じ 27 個の数が、3 通りの「行列の束」に見える
// 2. マウスを数に近づけると、右の表のどこにあるかが光る。平坦化で数は動くだけで、増えも減りもしない
// 3. N で数を入れかえても、切り口のランクはたいてい 3 のまま。ランクが下がるのはどんなとき？（ヒント：行が同じ、行が定数倍）
// 4. ★ DIM00 を 2 や 4 にしてみよう。平坦化した行列の大きさはいくつになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let T = makeBox(7), T2 = makeBox(7), T3 = makeBox(8), n = DIM00 ** 3;
  check('同じ種なら同じ箱、種がちがえばちがう箱（成分 ' + n + ' 個）', tEq(T, T2) && !tEq(T, T3) && T.d.length === n);
  let ok = true; for (let k = 0; k < n; k++) if (tPos(T.sh, tIdx(T.sh, k)) !== k) ok = false;
  check('添字 ↔ 通し番号の行き来で、' + n + ' 個すべて元に戻る', ok);
  ok = true;
  for (let a = 0; a < 3; a++) { let F = tFlatten(T, [a]); for (let r = 0; r < DIM00; r++) if (sliceOf(T, a, r).flat().join() !== F[r].join()) ok = false; }
  check('平坦化の行 r = スライス r を 1 行に読んだもの（3 本の足すべて）', ok);
  let sum = 0; for (let v of T.d) sum += v;
  check('平坦化しても数は動くだけ：3 通りとも成分の和が同じ（' + sum + '）', [0, 1, 2].every((a) => tFlatten(T, [a]).flat().reduce((s, v) => s + v, 0) === sum));
  let one = tFromTerms([3, 3, 3], [[[1, 2, 3], [2, -1, 1], [1, 1, 4]]]);
  check('a ⊗ b ⊗ c の形の箱は、どの切り口でもランク 1', flatRanks(one).join() === '1,1,1');
  let fr = flatRanks(T);
  check('切り口のランクは足の大きさ ' + DIM00 + ' 以下で、p = 10007 の余りで数えたランク以上', fr.every((r, a) => r <= DIM00 && r >= rankModP(tFlatten(T, [a]), 10007)));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
