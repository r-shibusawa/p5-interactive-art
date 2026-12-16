// ============================================
// 02 ランク 1 の部品に分ける 【古典】
// 「列ベクトル × 行ベクトル」の形の行列は、どの行もたがいに定数倍なのでランク 1。これが行列の「部品」。
// 消去法の 1 段は「軸（0 でない成分）を通る列 × 行 ÷ 軸」という部品を 1 つ引くこと。引くたびにランクが 1 ずつ下がり、
// ランクと同じ回数で残りが 0 になる。つまり、ランク = 必要な部品の最小の個数。
// 3 方向のテンソルの部品は a ⊗ b ⊗ c（成分は a[i]·b[j]·c[k]）。部品の個数の最小を、テンソルのランクと呼ぶ。
// 1〜4 行列のランクを選ぶ　← → 部品を 1 つずつ引く / 戻す　N 数を入れかえる　T テンソルの部品の数（1〜3）
// ============================================

const ENTRY02 = 2;                       // ★ もとになる乱数の大きさ
let rank02 = 3, seed02 = 5, shown02 = 1, terms02 = 2, mat02 = null, dec02 = null, ten02 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function remake02() {
  rngPush(seed02 * 8 + rank02); mat02 = matOfRank(4, 5, rank02, ENTRY02); rngPop();
  dec02 = peelPieces(mat02); shown02 = Math.min(shown02, dec02.pieces.length);
  rngPush(seed02 * 8 + 7); ten02 = []; for (let t = 0; t < 3; t++) ten02.push([0, 1, 2].map(() => { let v = [rndSmall(2), rndSmall(2)]; if (!v[0] && !v[1]) v[0] = 1; return v; })); rngPop();
}
function peelPieces(M) {                 // 部品を 1 つずつ引いていく。戻り値：pieces[s] = { col, row, piv, r, c }、rest[s] = s 個引いた残り（分数の行列）
  let R = M.map((r) => r.map((v) => mkFr(v))), pieces = [], rest = [R];
  for (;;) {
    let pr = -1, pc = -1;
    for (let c = 0; c < R[0].length && pr < 0; c++) for (let r = 0; r < R.length; r++) if (R[r][c].n !== 0n) { pr = r; pc = c; break; }
    if (pr < 0) break;
    let col = R.map((row) => row[pc]), row = R[pr].slice(), piv = R[pr][pc];
    R = R.map((rw, i) => rw.map((v, j) => frSub(v, frDiv(frMul(col[i], row[j]), piv))));
    pieces.push({ col, row, piv, r: pr, c: pc }); rest.push(R);
  }
  return { pieces, rest };
}
function pieceMat(p) { return p.col.map((a) => p.row.map((b) => frDiv(frMul(a, b), p.piv))); }
function drawFrMat(M, x, y, cw, ch, col, hi) {
  for (let i = 0; i < M.length; i++) for (let j = 0; j < M[0].length; j++) {
    let z = M[i][j].n === 0n; stroke(...LINEC); strokeWeight(1);
    if (hi && hi(i, j)) fill(255, 226, 150); else if (z) fill(...PANEL); else fill(col[0], col[1], col[2], 70);
    rect(x + j * cw, y + i * ch, cw, ch);
    let s = frStr(M[i][j]); noteC(s, x + j * cw + cw / 2, y + i * ch + ch / 2 + 1, z ? DIMC : INK, s.length > 4 ? 10 : s.length > 2 ? 12 : 14);
  }
}

function draw() {
  paperBg();
  hudTitle('ランク 1 の部品に分ける：部品の個数の最小 = ランク', '1〜4 行列のランクを選ぶ　← → 部品を 1 つずつ引く / 戻す　N 数を入れかえる　T テンソルの部品の数（1〜3）');
  let np = dec02.pieces.length, cw = 42, ch = 30;
  note('行列 A（4 × 5、ランク ' + rankExact(mat02) + '）', 40, 126, INK, 15);
  drawFrMat(dec02.rest[0], 40, 136, cw, ch, INK);
  note('=', 262, 200, INK, 22);
  for (let s = 0; s < np; s++) {
    let x = 290 + s * 240, on = s < shown02;
    if (s > 0) note('+', x - 22, 200, on ? INK : LINEC, 22);
    if (!on) { stroke(...LINEC); strokeWeight(1); noFill(); rect(x, 136, cw * 5, ch * 4); noteC('部品 ' + (s + 1), x + cw * 2.5, 136 + ch * 2, LINEC, 14); continue; }
    note('部品 ' + (s + 1) + '（ランク 1）', x, 126, [VERM, TEAL, GOLD, PLUM][s], 14);
    drawFrMat(pieceMat(dec02.pieces[s]), x, 136, cw, ch, [VERM, TEAL, GOLD, PLUM][s]);
  }
  if (np === 0) note('0（部品はいらない）', 290, 200, DIMC, 16);
  // 今の段の説明
  let y0 = 300; note('残り = A −（引いた部品 ' + shown02 + ' 個）', 40, y0 + 20, INK, 15); note('残りのランク ' + rankExact(frMatToInt(dec02.rest[shown02])), 40, y0 + 176, VERM, 16);
  let nxt = shown02 < np ? dec02.pieces[shown02] : null;
  drawFrMat(dec02.rest[shown02], 40, y0 + 32, cw, ch, INK, nxt ? (i, j) => i === nxt.r || j === nxt.c : null);
  if (nxt) {
    note('次に引く部品 = 光っている列 × 光っている行 ÷ 軸', 290, y0 + 20, INK, 15);
    note('軸 = 残りの (' + nxt.r + ', ' + nxt.c + ') 成分 = ' + frStr(nxt.piv) + '（いちばん左の 0 でない列の、いちばん上）', 290, y0 + 46, DIMC, 13);
    note('列 = (' + nxt.col.map(frStr).join(', ') + ')', 290, y0 + 72, VERM, 14); note('行 = (' + nxt.row.map(frStr).join(', ') + ')', 290, y0 + 96, TEAL, 14);
    note('引くと、光っている行と列がぜんぶ 0 になり、ランクが 1 下がる（→ キー）', 290, y0 + 122, DIMC, 13);
  } else note('残りは全部 0。部品 ' + np + ' 個で A を作れた → ランク ' + np + '。これより少ない部品では作れない。', 290, y0 + 46, OKC, 15);
  // 下：3 方向のテンソル
  let ty = 500; panelBox(30, ty, width - 60, 250);
  note('3 方向のテンソルの部品：a ⊗ b ⊗ c　（成分 T[i][j][k] = a[i]·b[j]·c[k]）', 50, ty + 30, INK, 15);
  let use = ten02.slice(0, terms02), T = tFromTerms([2, 2, 2], use), x = 50;
  for (let t = 0; t < terms02; t++) {
    let [a, b, c] = use[t]; note((t ? '+ ' : '') + '(' + a + ') ⊗ (' + b + ') ⊗ (' + c + ')', x, ty + 62, [VERM, TEAL, GOLD][t], 14); x += 230;
  }
  note('= T（2 × 2 × 2）', x, ty + 62, INK, 14);
  for (let i = 0; i < 2; i++) { note('スライス i = ' + i, 50 + i * 150, ty + 96, DIMC, 13); drawMat([[T.d[i * 4], T.d[i * 4 + 1]], [T.d[i * 4 + 2], T.d[i * 4 + 3]]], 50 + i * 150, ty + 106, 44, { col: PLUM }); }
  let fl = flatRanks(T);
  note('3 つの切り口のランク：' + fl.join('・') + '　≤ 部品の数 ' + terms02, 380, ty + 120, VERM, 16);
  note('部品 1 個のテンソルは、どの切り口でもランク 1。部品を t 個足せば、切り口のランクは t 以下。', 380, ty + 150, DIMC, 13);
  note('逆に、切り口のランクが大きければ部品がたくさん必要（→ 09）。テンソルでは「最小の個数」を求める消去法がなく、', 380, ty + 172, DIMC, 13);
  note('行列のようには計算できない。これがテンソルのランクのむずかしさ。', 380, ty + 194, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { rank02 = Number(key); shown02 = 1; remake02(); }
  else if (key === RIGHT_ARROW) shown02 = Math.min(dec02.pieces.length, shown02 + 1);
  else if (key === LEFT_ARROW) shown02 = Math.max(0, shown02 - 1);
  else if (key === 'n' || key === 'N') { seed02++; shown02 = 1; remake02(); }
  else if (key === 't' || key === 'T') terms02 = (terms02 % 3) + 1;
  return false;
}

// やってみよう
// 1. → を押して部品を 1 つずつ引こう。残りのランクが 1 ずつ下がり、ランクと同じ回数で 0 になる
// 2. 1〜4 でランクを変えると、必要な部品の数も変わる。ランク 1 の行列はそれ自身が部品
// 3. 部品の行列を見よう。どの行も、ある 1 つの行の定数倍になっている？
// 4. T でテンソルの部品を 1 → 2 → 3 個に。切り口のランクは 2 より大きくならない（足が 2 までだから）。では部品 3 個は本当に必要？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(202); let okN = true, okSum = true, okOne = true, okDrop = true, n = 0;
  for (let t = 0; t < 40; t++) {
    let r = t % 5, M = matOfRank(4, 5, Math.min(r, 4), 3), D = peelPieces(M), rk = rankExact(M);
    if (D.pieces.length !== rk) okN = false;
    let S = M.map((row) => row.map(() => mkFr(0)));
    for (let p of D.pieces) { let P = pieceMat(p); S = S.map((row, i) => row.map((v, j) => frAdd(v, P[i][j]))); if (rankExact(frMatToInt(P)) !== 1) okOne = false; }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (S[i][j].n !== BigInt(M[i][j]) || S[i][j].d !== 1n) okSum = false;
    for (let s = 0; s <= rk; s++) if (rankExact(frMatToInt(D.rest[s])) !== rk - s) okDrop = false;
    n++;
  }
  check('部品の個数 = 消去法で数えたランク（' + n + ' 個の行列、ランク 0〜4）', okN && n === 40);
  check('部品を全部足すと、もとの行列に分数の計算でぴったり戻る', okSum);
  check('どの部品もランクがちょうど 1', okOne);
  check('部品を 1 つ引くたびに、残りのランクがちょうど 1 下がる', okDrop);
  let okT = true;
  for (let t = 0; t < 20; t++) { let k = 1 + (t % 3), terms = []; for (let q = 0; q < k; q++) terms.push([rndMat(1, 3, 2)[0], rndMat(1, 3, 2)[0], rndMat(1, 3, 2)[0]]); if (flatRanks(tFromTerms([3, 3, 3], terms)).some((f) => f > k)) okT = false; }
  check('テンソル：部品 t 個の和の切り口のランクは、どれも t 以下（20 例）', okT);
  check('分数の計算：1/2 + 1/3 = 5/6、(2/4) は 1/2 に約分、(−3)/(−6) = 1/2', frStr(frAdd(mkFr(1, 2), mkFr(1, 3))) === '5/6' && frStr(mkFr(2, 4)) === '1/2' && frStr(mkFr(-3, -6)) === '1/2');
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
// ---- 分数（分子と分母を BigInt で持つ。いつも約分して、分母は正）
function gcdBig(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { let t = a % b; a = b; b = t; } return a; }
function mkFr(n, d) { n = BigInt(n); d = d === undefined ? 1n : BigInt(d); if (d < 0n) { n = -n; d = -d; } let g = gcdBig(n, d) || 1n; return { n: n / g, d: d / g }; }
function frAdd(a, b) { return mkFr(a.n * b.d + b.n * a.d, a.d * b.d); }
function frSub(a, b) { return mkFr(a.n * b.d - b.n * a.d, a.d * b.d); }
function frMul(a, b) { return mkFr(a.n * b.n, a.d * b.d); }
function frDiv(a, b) { return mkFr(a.n * b.d, a.d * b.n); }
function frStr(a) { return (a.d === 1n ? String(a.n) : a.n + '/' + a.d).replace('-', '−'); }
function frMatToInt(M) {               // 分数の行列に、分母を全部かけて整数の行列にする（ランクは変わらない）
  let L = 1n; for (let r of M) for (let v of r) L = (L * v.d) / gcdBig(L, v.d);
  return M.map((r) => r.map((v) => (v.n * L) / v.d));
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
