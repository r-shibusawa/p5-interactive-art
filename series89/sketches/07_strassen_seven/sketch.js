// ============================================
// 07 シュトラッセンの 7 回 【古典】
// 2 × 2 の行列の積は、ふつうは 8 回の掛け算。シュトラッセン（1969）は、足し算・引き算を先にしておくと 7 回で済むことを見つけた。
// 「7 回」= テンソル ⟨2,2,2⟩ をランク 1 の部品 7 個で書けるということ（ランク ≤ 7）。
// 行列を 2 × 2 のブロックに分けて同じ手をくり返すと、n × n の掛け算の回数は n^(log₂ 7) = n^2.807…（8 回なら n³）。
// N 数を入れかえる　↑ ↓ 大きさ n = 2^k を変える　← → 見る掛け算 M1〜M7 を選ぶ
// ============================================

const ENTRY07 = 9;                       // ★ 行列の成分の大きさ（−9 〜 9）
let seed07 = 7, lev07 = 3, pick07 = 0, matA07 = null, matB07 = null, run07 = null;
const KMAX07 = 6;                        // ★ 実際に再帰で計算する大きさの上限（2^6 = 64）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake07();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function bigMat(n, a) { let M = []; for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(BigInt(rndSmall(a))); } return M; }
function remake07() {
  rngPush(seed07); matA07 = bigMat(2, ENTRY07); matB07 = bigMat(2, ENTRY07); rngPop();
  rngPush(seed07 * 31 + lev07); let n = 1 << lev07, A = bigMat(n, ENTRY07), B = bigMat(n, ENTRY07); rngPop();
  let cnt = { mul: 0 }, C = strassenMul(A, B, cnt), D = naiveMul(A, B);
  run07 = { n, mul: cnt.mul, same: sameBig(C, D) };
}
function bilinear2(A, B, U, V, W) {      // 表 U, V, W が表す計算：m_r = (Σ U[r]·A の成分)(Σ V[r]·B の成分)、C の成分 = Σ W[r]·m_r
  let a = [A[0][0], A[0][1], A[1][0], A[1][1]], b = [B[0][0], B[0][1], B[1][0], B[1][1]], c = [0n, 0n, 0n, 0n], prods = [];
  for (let r = 0; r < U.length; r++) {
    let s = 0n, t = 0n; for (let q = 0; q < 4; q++) { s += BigInt(U[r][q]) * a[q]; t += BigInt(V[r][q]) * b[q]; }
    let m = s * t; prods.push(m); for (let q = 0; q < 4; q++) c[q] += BigInt(W[r][q]) * m;
  }
  return { C: [[c[0], c[1]], [c[2], c[3]]], prods };
}
function eightTable() {                  // ふつうの 8 回の表（U, V, W）：a_ij·b_jk を C の ik に足す
  let U = [], V = [], W = [], e = (p) => { let v = [0, 0, 0, 0]; v[p] = 1; return v; };
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { U.push(e(i * 2 + j)); V.push(e(j * 2 + k)); W.push(e(i * 2 + k)); }
  return [U, V, W];
}
function naiveMul(A, B) { let n = A.length, C = []; for (let i = 0; i < n; i++) { C.push([]); for (let j = 0; j < n; j++) { let s = 0n; for (let k = 0; k < n; k++) s += A[i][k] * B[k][j]; C[i].push(s); } } return C; }
function sameBig(A, B) { for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) if (A[i][j] !== B[i][j]) return false; return true; }
function blockOf(A, r, c, h) { let o = []; for (let i = 0; i < h; i++) o.push(A[r * h + i].slice(c * h, c * h + h)); return o; }
function combo(blocks, coef) {           // ブロックの足し算・引き算：Σ coef[q]·blocks[q]
  let h = blocks[0].length, o = []; for (let i = 0; i < h; i++) { o.push([]); for (let j = 0; j < h; j++) { let s = 0n; for (let q = 0; q < 4; q++) if (coef[q]) s += BigInt(coef[q]) * blocks[q][i][j]; o[i].push(s); } } return o;
}
function strassenMul(A, B, cnt) {        // 再帰：大きさ n = 2^k。1 × 1 になったら数の掛け算を 1 回（cnt.mul で数える）
  let n = A.length; if (n === 1) { cnt.mul++; return [[A[0][0] * B[0][0]]]; }
  let h = n / 2, a = [blockOf(A, 0, 0, h), blockOf(A, 0, 1, h), blockOf(A, 1, 0, h), blockOf(A, 1, 1, h)], b = [blockOf(B, 0, 0, h), blockOf(B, 0, 1, h), blockOf(B, 1, 0, h), blockOf(B, 1, 1, h)];
  let m = []; for (let r = 0; r < 7; r++) m.push(strassenMul(combo(a, STR_U[r]), combo(b, STR_V[r]), cnt));
  let C = []; for (let i = 0; i < n; i++) C.push(new Array(n).fill(0n));
  for (let q = 0; q < 4; q++) for (let r = 0; r < 7; r++) if (STR_W[r][q]) { let w = BigInt(STR_W[r][q]), r0 = (q >> 1) * h, c0 = (q & 1) * h; for (let i = 0; i < h; i++) for (let j = 0; j < h; j++) C[r0 + i][c0 + j] += w * m[r][i][j]; }
  return C;
}
function sideText(coef, nm) {            // 係数の列 → 「a11 + a22」のような式
  let lab = ['11', '12', '21', '22'], s = '';
  for (let q = 0; q < 4; q++) if (coef[q]) s += (coef[q] < 0 ? ' − ' : s ? ' + ' : '') + nm + lab[q];
  return s.trim();
}

function draw() {
  paperBg();
  hudTitle('シュトラッセンの 7 回：2 × 2 の掛け算を 7 回の掛け算で', 'N 数を入れかえる　↑ ↓ 大きさ n = 2^k を変える　← → 見る掛け算 M1〜M7 を選ぶ');
  let st = bilinear2(matA07, matB07, STR_U, STR_V, STR_W), nv = naiveMul(matA07, matB07), toN = (M) => M.map((r) => r.map(Number));
  // 左上：A, B
  note('A', 40, 126, VERM, 15); drawMat(toN(matA07), 40, 134, 46, { col: VERM, hi: (i, j) => (STR_U[pick07][i * 2 + j] ? [255, 226, 150] : null) });
  note('B', 160, 126, TEAL, 15); drawMat(toN(matB07), 160, 134, 46, { col: TEAL, hi: (i, j) => (STR_V[pick07][i * 2 + j] ? [255, 226, 150] : null) });
  note('A·B（ふつうの 8 回）', 290, 126, INK, 15); drawMat(toN(nv), 290, 134, 46, { col: PLUM });
  note('7 回で作った C', 460, 126, INK, 15); drawMat(toN(st.C), 460, 134, 46, { col: PLUM, hi: (i, j) => (STR_W[pick07][i * 2 + j] ? [255, 226, 150] : null) });
  note(sameBig(st.C, nv) ? '→ 一致' : '→ 不一致？', 566, 186, sameBig(st.C, nv) ? OKC : BADC, 16);
  // 7 つの掛け算
  panelBox(30, 250, 610, 300);
  note('7 回の掛け算（足し算・引き算は安いので数えない）', 50, 280, INK, 15);
  for (let r = 0; r < 7; r++) {
    let y = 312 + r * 32, on = r === pick07; if (on) { noStroke(); fill(255, 226, 150); rect(40, y - 21, 590, 30, 4); }
    note('M' + (r + 1) + ' = (' + sideText(STR_U[r], 'a') + ') × (' + sideText(STR_V[r], 'b') + ')', 50, y, on ? INK : DIMC, 15);
    note('= ' + st.prods[r], 520, y, on ? VERM : DIMC, 15);
  }
  panelBox(30, 570, 610, 170);
  note('C の 4 つの成分は、M1〜M7 の足し算・引き算', 50, 600, INK, 15);
  let lab = ['11', '12', '21', '22'];
  for (let q = 0; q < 4; q++) {
    let s = ''; for (let r = 0; r < 7; r++) if (STR_W[r][q]) s += (STR_W[r][q] < 0 ? ' − ' : s ? ' + ' : '') + 'M' + (r + 1);
    note('c' + lab[q] + ' = ' + s.trim() + ' = ' + st.C[q >> 1][q & 1], 50 + (q % 2) * 300, 634 + (q >> 1) * 30, INK, 15);
  }
  note('光っている成分 = 選んだ M' + (pick07 + 1) + ' が使う a・b と、足される c', 50, 722, DIMC, 12);
  // 右：回数のグラフ
  let px = 690, g = { x: px + 40, y: 150, w: 480, h: 330, x0: 0, x1: 10, y0: 0, y1: 31 };
  panelBox(px - 20, 100, 590, 640);
  plotAxes(g, 'k（行列の大きさ n = 2^k）', '掛け算の回数（log₂ の目もり）', [0, 2, 4, 6, 8, 10], [0, 10, 20, 30], null, (v) => '2^' + v);
  let p8 = [], p7 = []; for (let k = 0; k <= 10; k++) { p8.push([gX(g, k), gY(g, 3 * k)]); p7.push([gX(g, k), gY(g, k * Math.log2(7))]); }
  stroke(...DIMC); strokeWeight(2.5); polyline(p8); stroke(...VERM); polyline(p7);
  noStroke(); fill(...DIMC); circle(gX(g, lev07), gY(g, 3 * lev07), 10); fill(...VERM); circle(gX(g, lev07), gY(g, lev07 * Math.log2(7)), 10);
  note('ふつう：8^k = n³', g.x + 250, gY(g, 26) - 24, DIMC, 13); note('7 回：7^k = n^2.807', g.x + 300, gY(g, 20) + 30, VERM, 13);
  let n = 1 << lev07;
  note('n = ' + n + '（k = ' + lev07 + '）', px, 560, INK, 16);
  note('ふつうの計算：n³ = ' + n ** 3 + ' 回', px, 590, DIMC, 15); note('7 回の再帰：7^k = ' + 7 ** lev07 + ' 回（' + fmtN((100 * 7 ** lev07) / n ** 3, 1) + '%）', px, 616, VERM, 15);
  note('実際に再帰で計算して数えた回数：' + run07.mul + '　答えはふつうの計算と' + (run07.same ? '一致' : '不一致？'), px, 650, run07.same && run07.mul === 7 ** lev07 ? OKC : BADC, 14);
  note('指数 log₂ 7 = ' + fmtN(Math.log2(7), 4) + '。「2 × 2 を何回で」が、大きな行列の速さを決める。', px, 684, DIMC, 13);
  note('この指数をどこまで下げられるか → 10', px, 706, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'n' || key === 'N') { seed07++; remake07(); }
  else if (key === UP_ARROW) { lev07 = Math.min(KMAX07, lev07 + 1); remake07(); }
  else if (key === DOWN_ARROW) { lev07 = Math.max(1, lev07 - 1); remake07(); }
  else if (key === RIGHT_ARROW) pick07 = (pick07 + 1) % 7;
  else if (key === LEFT_ARROW) pick07 = (pick07 + 6) % 7;
  return false;
}

// やってみよう
// 1. N で数を入れかえても、「7 回で作った C」はいつも A·B と一致する。式を 1 つ選んで、紙で展開して確かめよう
// 2. ← → で M1〜M7 を見よう。c11 = M1 + M4 − M5 + M7 を展開すると、いらない項が打ち消し合う
// 3. ↑ で n を大きくしよう。n = 64 で、7 回の再帰はふつうの何 % の回数？
// 4. 8 回を 7 回に減らすために、足し算・引き算は 4 回から 18 回に増えている。それでも大きな n で得なのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(707); let [U8, V8, W8] = eightTable(), ok7 = true, ok8 = true, n = 0;
  for (let t = 0; t < 50; t++) {
    let A = bigMat(2, 1000000), B = bigMat(2, 1000000); if (t % 5 === 0) { A[0][0] *= 10n ** 20n; B[1][0] *= 10n ** 20n; }
    let D = naiveMul(A, B);
    if (!sameBig(bilinear2(A, B, STR_U, STR_V, STR_W).C, D)) ok7 = false;
    if (!sameBig(bilinear2(A, B, U8, V8, W8).C, D)) ok8 = false;
    n++;
  }
  check('7 回の式が、乱数の整数行列 ' + n + ' 組で A·B とぴったり一致（BigInt、10²⁶ くらいの数も）', ok7 && n === 50);
  check('8 回の表（ふつうの計算）も同じ ' + n + ' 組で一致', ok8);
  check('テンソルとして：7 個の部品の和 = 8 個の部品の和 = ⟨2,2,2⟩（64 成分すべて）', tEq(tFromTerms([4, 4, 4], strassenTerms()), tMatMul(2)) && tEq(tFromTerms([4, 4, 4], naiveTerms(2)), tMatMul(2)) && strassenTerms().length === 7);
  let okC = true, okP = true;
  for (let k = 1; k <= 4; k++) { let m = 1 << k, A = bigMat(m, 9), B = bigMat(m, 9), cnt = { mul: 0 }, C = strassenMul(A, B, cnt); if (cnt.mul !== 7 ** k) okC = false; if (!sameBig(C, naiveMul(A, B))) okP = false; }
  check('再帰で数えた掛け算の回数 = 7^k（k = 1, 2, 3, 4 → 7, 49, 343, 2401）', okC);
  check('再帰の答え = ふつうの計算（2 × 2 〜 16 × 16）', okP);
  check('log₂ 7 = 2.807…（7^k = (2^k)^(log₂ 7)：k = 10 で誤差 1e-6 以下の比）', near(Math.pow(1024, Math.log2(7)) / 7 ** 10, 1, 1e-6) && near(Math.log2(7), 2.807, 1e-3));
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
