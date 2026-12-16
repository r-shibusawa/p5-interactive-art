// ============================================
// 09 切り口のランクは下界 【古典】
// 足を 2 組に分けて行列とみなすこと（平坦化）は 02・05 で見た。部品 1 個は切り口のランクが 1 なので、
// 部品 t 個の和は切り口のランクが t 以下。つまり「切り口のランク ≤ テンソルのランク」＝下界になる。
// 上界は、具体的な分解を 1 つ見つければよい。下界と上界が一致すればランクが決まるが、一致しないことも多い。
// 行列の掛け算 ⟨2,2,2⟩ では、切り口のランクは 4 なのに、本当のランクは 7（7 個の分解は 07、6 個では足りないことも知られている）。
// 1 D(2)　2 W　3 ⟨2,2,2⟩　4 乱数の 2 × 2 × 2（0 と 1）　N 乱数を作り直す　C 切り口を変える
// ============================================

let pick09 = 2, cut09 = 0, seed09 = 9, f2tab09 = null, grid09 = null;
const PRIME09 = 2;                       // 右下の表は F_2（0 と 1 だけ、1 + 1 = 0 の世界）で数える

function setup() {
  createCanvas(windowWidth, windowHeight);
  f2tab09 = f2RankTable();
  grid09 = tallyAll(f2tab09);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function codeToTensor(m) { return tNew([2, 2, 2], (ix) => (m >> (ix[0] * 4 + ix[1] * 2 + ix[2])) & 1); }   // 8 ビット → 0 と 1 のテンソル
function f2FlatMax(T) { let b = 0; for (let a = 0; a < 3; a++) b = Math.max(b, rankModP(tFlatten(T, [a]), PRIME09)); return b; }
function tallyAll(tab) {                 // 256 個を（切り口のランクの最大, ランク）で数える：cnt[下界][ランク]
  let cnt = [0, 1, 2].map(() => [0, 0, 0, 0]);
  for (let m = 0; m < 256; m++) cnt[f2FlatMax(codeToTensor(m))][tab[m]]++;
  return cnt;
}
function chosen09() {
  if (pick09 === 0) return { T: tShared(2), nm: '共有ラベル D(2)', up: 2, why: '定義が 2 個の部品 000 + 111', known: 2 };
  if (pick09 === 1) return { T: tWTensor(), nm: 'W テンソル', up: 3, why: '定義が 3 個の部品 100 + 010 + 001', known: 3 };
  if (pick09 === 2) return { T: tMatMul(2), nm: '行列の掛け算 ⟨2,2,2⟩', up: 7, why: 'シュトラッセンの 7 個の部品（和が一致することを確認ずみ）', known: 7 };
  rngPush(seed09); let m = 1 + rndInt(255); rngPop();
  return { T: codeToTensor(m), nm: '乱数の 2 × 2 × 2（番号 ' + m + '）', up: null, why: '', known: null };
}

function draw() {
  paperBg();
  hudTitle('切り口のランクは下界：でも本当のランクには届かないことがある', '1 D(2)　2 W　3 ⟨2,2,2⟩　4 乱数の 2 × 2 × 2（0 と 1）　N 乱数を作り直す　C 切り口を変える');
  let ch = chosen09(), T = ch.T, fr = flatRanks(T), low = Math.max(...fr), nm = ['a', 'b', 'c'], cols = [VERM, TEAL, GOLD], small = T.sh[0] === 2;
  panelBox(30, 100, 640, 640);
  note(ch.nm + '（' + T.sh.join(' × ') + '）', 50, 132, INK, 16);
  let F = tFlatten(T, [cut09]), cell = Math.min(46, 560 / F[0].length);
  note('足 ' + nm[cut09] + ' を行にした平坦化（' + F.length + ' × ' + F[0].length + '）　ランク ' + fr[cut09], 50, 166, cols[cut09], 15);
  drawMat(F, 50, 178, cell, { col: cols[cut09] });
  let y = 178 + F.length * cell + 40;
  note('3 つの切り口のランク：' + fr.map((v, a) => '足 ' + nm[a] + ' → ' + v).join('　'), 50, y, INK, 15);
  // ものさしの帯：下界 ≤ ランク ≤ 上界
  let bx = 70, by = y + 60, unit = 70, top = Math.max(8, ch.up || 3);
  stroke(...LINEC); strokeWeight(2); line(bx, by, bx + top * unit, by);
  for (let v = 0; v <= top; v++) { stroke(...DIMC); strokeWeight(1); line(bx + v * unit, by - 5, bx + v * unit, by + 5); noteC(String(v), bx + v * unit, by + 20, DIMC, 12); }
  let f2r = small ? f2tab09[f2Code(T)] : null, up = ch.up !== null ? ch.up : f2r;
  if (ch.up === null) low = f2FlatMax(T);   // 乱数のテンソルは、帯も F_2 の上の数でそろえる
  noStroke(); fill(22, 130, 132, 70); rect(bx + low * unit, by - 14, (up - low) * unit, 28);
  fill(...TEAL); circle(bx + low * unit, by, 16); fill(...VERM); circle(bx + up * unit, by, 16);
  note('下界 ' + low + '（切り口）', bx + low * unit - 30, by - 26, TEAL, 13); if (up !== low) note((ch.up === null ? 'ランク ' : '上界 ') + up, bx + up * unit - 20, by - 26, VERM, 13);
  note(ch.up === null ? 'F_2 の上で：下界（切り口）と、総当たりで決めたランク' : '部品の個数（ランク）は、この帯のどこか', bx, by + 52, DIMC, 13);
  let ty = by + 92;
  if (ch.up !== null) {
    note('上界 ' + ch.up + ' の理由：' + ch.why, 50, ty, INK, 13);
    note(low === ch.known ? '下界 = 上界 → ランクは ' + ch.known + ' と決まる' : '【古典】本当のランクは ' + ch.known + '。切り口のランク ' + low + ' では足りない', 50, ty + 28, low === ch.known ? OKC : VERM, 15);
    if (pick09 === 2) note('差 7 − 4 = 3 を埋めるには、切り口より細かい道具が必要（ここでは結果だけを使う）', 50, ty + 54, DIMC, 13);
    if (pick09 === 1) note('F_2 の上では、総当たりでランク 3 を確かめられる（下の表）', 50, ty + 54, DIMC, 13);
  } else {
    note('F_2 の上のランク（総当たり）= ' + f2r + '　F_2 での切り口のランクの最大 = ' + f2FlatMax(T), 50, ty, INK, 14);
    note('※ 上の行列のランクは整数（有理数）で数えたもの。F_2 では 1 + 1 = 0 なので、ちがう値になることがある', 50, ty + 28, DIMC, 12);
  }
  if (small) note('このテンソルの F_2 での位置：下界 ' + f2FlatMax(T) + '、ランク ' + f2r + '（右の表で光っているマス）', 50, 716, DIMC, 13);
  // 右：256 個の表
  let px = 720; panelBox(px - 20, 100, 550, 640);
  note('2 × 2 × 2 の全部（F_2 の上、256 個）を総当たり', px, 132, INK, 16);
  note('行 = 切り口のランクの最大（下界）、列 = 本当のランク', px, 158, DIMC, 13);
  let gx = px + 110, gy = 220, cw = 96, chh = 70, hl = small ? [f2FlatMax(T), f2r] : null;
  for (let r = 0; r < 4; r++) noteC('ランク ' + r, gx + r * cw + cw / 2, gy - 18, INK, 13);
  for (let l = 0; l < 3; l++) {
    note('下界 ' + l, px, gy + l * chh + chh / 2 + 5, INK, 13);
    for (let r = 0; r < 4; r++) {
      let v = grid09[l][r], on = hl && hl[0] === l && hl[1] === r;
      stroke(...(on ? VERM : LINEC)); strokeWeight(on ? 3 : 1); if (r < l) fill(232, 232, 228); else if (v) fill(22, 130, 132, 40 + v); else fill(...PANEL);
      rect(gx + r * cw, gy + l * chh, cw, chh); noteC(r < l ? '×' : String(v), gx + r * cw + cw / 2, gy + l * chh + chh / 2, r < l ? DIMC : INK, 18);
    }
  }
  note('× のマス（ランク < 下界）は起こらない。数えても 0 個。', px, gy + 3 * chh + 34, OKC, 14);
  note('対角線（下界 = ランク）：切り口だけでランクが分かるテンソル', px, gy + 3 * chh + 62, DIMC, 13);
  note('下界 2・ランク 3 の ' + grid09[2][3] + ' 個：切り口では分からないテンソル（W はここ）', px, gy + 3 * chh + 86, VERM, 13);
  note('大きなテンソルでは総当たりはできない（部品の候補が多すぎる）。', px, gy + 3 * chh + 130, DIMC, 13);
  note('だから「下界を作る道具」と「上界を作る分解」を別々に工夫する。', px, gy + 3 * chh + 152, DIMC, 13);
  note('切り口のランクは、いちばん手軽な下界の道具。', px, gy + 3 * chh + 174, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') pick09 = Number(key) - 1;
  else if (key === 'n' || key === 'N') { seed09++; pick09 = 3; }
  else if (key === 'c' || key === 'C') cut09 = (cut09 + 1) % 3;
  return false;
}
function mousePressed() { cut09 = (cut09 + 1) % 3; }

// やってみよう
// 1. 1・2・3 を押してくらべよう。D(2) は下界 = 上界。W と ⟨2,2,2⟩ は下界と本当のランクがずれる
// 2. 4 と N で乱数のテンソルをたくさん見よう。表のどのマスに落ちることが多い？
// 3. 表の 256 個のうち、切り口だけでランクが分かる（対角線の）テンソルは何個？
// 4. ⟨2,2,2⟩ の平坦化は 4 × 16。1 のあるマスは 8 個で、どの行にも 2 個ずつ。行がたがいに独立なのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('⟨2,2,2⟩ の 3 つの切り口のランクは (4, 4, 4)', flatRanks(tMatMul(2)).join() === '4,4,4');
  check('シュトラッセンの 7 個の部品の和 = ⟨2,2,2⟩（成分がすべて一致）→ 上界 7 は本物', tEq(tFromTerms([4, 4, 4], strassenTerms()), tMatMul(2)));
  let tab = f2RankTable(), cnt = tallyAll(tab), ok = true, tot = 0;
  for (let l = 0; l < 3; l++) for (let r = 0; r < 4; r++) { tot += cnt[l][r]; if (r < l && cnt[l][r] !== 0) ok = false; }
  check('F_2 の 256 個すべてで、切り口のランクの最大 ≤ ランク（総当たり、合計 ' + tot + '）', ok && tot === 256);
  check('下界 2 なのにランク 3 のテンソルが実際にある（' + cnt[2][3] + ' 個）、W はその 1 つ', cnt[2][3] > 0 && f2FlatMax(tWTensor()) === 2 && tab[f2Code(tWTensor())] === 3);
  ok = true; for (let m = 0; m < 256; m++) if (f2Code(codeToTensor(m)) !== m) ok = false;
  check('番号 ↔ テンソルの行き来で 256 個すべて元に戻る', ok);
  seedRng(909); ok = true;
  for (let t = 0; t < 20; t++) { let k = 1 + (t % 3), terms = []; for (let q = 0; q < k; q++) terms.push([rndMat(1, 2, 2)[0], rndMat(1, 2, 2)[0], rndMat(1, 2, 2)[0]]); if (Math.max(...flatRanks(tFromTerms([2, 2, 2], terms))) > k) ok = false; }
  check('部品 t 個の和の切り口のランクは t 以下（整数の部品で 20 例）', ok);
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
// ---- 2 × 2 × 2 のテンソルを F_2（0 と 1 だけ、1 + 1 = 0 の世界）で総当たり：256 個すべてのランク
function f2Code(T) { let m = 0; for (let k = 0; k < 8; k++) if (((Number(T.d[k]) % 2) + 2) % 2) m |= 1 << k; return m; }   // 成分の偶奇を 8 ビットに
function f2RankTable() {               // tab[m] = ビット列 m のテンソルを作るのに必要な、ランク 1 の部品の最小の個数
  let ones = [];
  for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) for (let c = 1; c < 4; c++) {
    let m = 0; for (let k = 0; k < 8; k++) if ((a >> ((k >> 2) & 1)) & (b >> ((k >> 1) & 1)) & (c >> (k & 1)) & 1) m |= 1 << k;
    ones.push(m);                      // a ⊗ b ⊗ c（a, b, c は 0 でない 3 通りずつ → 27 個）
  }
  let tab = new Array(256).fill(-1), front = [0]; tab[0] = 0;
  for (let depth = 1; front.length; depth++) { let nx = []; for (let x of front) for (let m of ones) if (tab[x ^ m] < 0) { tab[x ^ m] = depth; nx.push(x ^ m); } front = nx; }
  return tab;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
