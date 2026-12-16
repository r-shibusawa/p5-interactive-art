// ============================================
// 08 極限で近づく 【古典】
// W テンソル = 「3 本の足のうち 1 本だけが 1」の 3 つの部品の和（成分 100, 010, 001 が 1）。ランクは 3。
// ところが、ランク 2 のテンソル (1/ε)·[(e0 + ε·e1)⊗(e0 + ε·e1)⊗(e0 + ε·e1) − e0⊗e0⊗e0] は、ε → 0 で W にいくらでも近づく。
// 誤差は √(3ε² + ε⁴) ≈ 1.73·ε で小さくなるが、部品の係数 1/ε は大きくなる。ε = 0 ちょうどでは作れない。
// 「ランク r のテンソルの極限になれる」ことを、境界ランクが r 以下という（W は境界ランク 2）。これを「退化」とも呼ぶ。
// マウスを左右に動かす（グラフの上）または ← → ε を変える　R ε = 0.5 に戻す
// ============================================

const EMIN08 = 1e-4, EMAX08 = 1;         // ★ ε の範囲
let eps08 = 0.5, f2tab08 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  f2tab08 = f2RankTable();
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function approxW(e) {                    // ランク 2 の近似：成分ごとに (ε^(1 の数) − [全部 0 のとき 1]) / ε
  return tNew([2, 2, 2], (ix) => { let ones = ix[0] + ix[1] + ix[2]; return (Math.pow(e, ones) - (ones === 0 ? 1 : 0)) / e; });
}
function errNorm(A, B) { let s = 0; for (let k = 0; k < A.d.length; k++) s += (A.d[k] - B.d[k]) ** 2; return Math.sqrt(s); }   // 成分の差の 2 乗和の平方根
function scaledApprox(q) {               // ε = 1/q の近似を q² 倍した整数テンソル (q·e0 + e1)^⊗3 − (q·e0)^⊗3（定数倍してもランクは同じ）
  return tFromTerms([2, 2, 2], [[[q, 1], [q, 1], [q, 1]], [[-q, 0], [q, 0], [q, 0]]]);
}

function draw() {
  paperBg();
  hudTitle('極限で近づく：W テンソルはランク 2 のテンソルの極限', 'マウスを左右に動かす（グラフの上）または ← → ε を変える　R ε = 0.5 に戻す');
  let g = { x: 90, y: 440, w: 560, h: 250, x0: -4, x1: 0, y0: -4.2, y1: 4.2 };
  if (mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y - 20 && mouseY < g.y + g.h + 20) eps08 = clampv(Math.pow(10, g.x0 + ((mouseX - g.x) / g.w) * (g.x1 - g.x0)), EMIN08, EMAX08);
  let W = tWTensor(), Ap = approxW(eps08), err = errNorm(Ap, W);
  // 上：成分
  panelBox(30, 100, 640, 290);
  note('目標：W（ランク 3）', 50, 130, INK, 15); note('近似（ランク 2）　ε = ' + eps08.toPrecision(3), 330, 130, VERM, 15);
  for (let i = 0; i < 2; i++) {
    note('i = ' + i, 50 + i * 130, 156, DIMC, 12); drawMat([[W.d[i * 4], W.d[i * 4 + 1]], [W.d[i * 4 + 2], W.d[i * 4 + 3]]], 50 + i * 130, 164, 50, { col: TEAL });
    note('i = ' + i, 330 + i * 160, 156, DIMC, 12);
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      let v = Ap.d[i * 4 + j * 2 + k], d = Math.abs(v - W.d[i * 4 + j * 2 + k]);
      stroke(...LINEC); strokeWeight(1); fill(214, 69, 40, 30 + 200 * Math.min(1, d)); rect(330 + i * 160 + k * 70, 164 + j * 50, 70, 50);
      noteC(Math.abs(v) < 5e-5 ? '0' : v.toPrecision(3), 330 + i * 160 + k * 70 + 35, 164 + j * 50 + 26, INK, 13);
    }
  }
  note('近似 = (1/ε)·(e0 + ε·e1)⊗(e0 + ε·e1)⊗(e0 + ε·e1) − (1/ε)·e0⊗e0⊗e0　← 部品 2 個', 50, 300, INK, 13);
  note('= W + ε·(110 + 101 + 011 の成分) + ε²·(111 の成分)', 50, 324, DIMC, 13);
  note('誤差 = ' + err.toExponential(3) + '　（式 √(3ε² + ε⁴) = ' + Math.sqrt(3 * eps08 ** 2 + eps08 ** 4).toExponential(3) + '）', 50, 354, TEAL, 15);
  note('部品の係数の大きさ 1/ε = ' + (1 / eps08).toPrecision(4), 50, 378, VERM, 15);
  // 下：グラフ（log-log）
  plotAxes(g, 'ε', '大きさ（log₁₀ の目もり）', [-4, -3, -2, -1, 0], [-4, -2, 0, 2, 4], (v) => '10^' + v, (v) => '10^' + v);
  let pe = [], pc = []; for (let s = 0; s <= 80; s++) { let lx = -4 + s / 20, e = Math.pow(10, lx); pe.push([gX(g, lx), gY(g, Math.log10(Math.sqrt(3 * e * e + e ** 4)))]); pc.push([gX(g, lx), gY(g, -lx)]); }
  stroke(...TEAL); strokeWeight(2.5); polyline(pe); stroke(...VERM); polyline(pc);
  let lx = Math.log10(eps08); stroke(...INK); strokeWeight(1); line(gX(g, lx), g.y, gX(g, lx), g.y + g.h);
  noStroke(); fill(...TEAL); circle(gX(g, lx), gY(g, Math.log10(err)), 10); fill(...VERM); circle(gX(g, lx), gY(g, -lx), 10);
  note('誤差（ε とともに小さくなる）', g.x + 300, g.y + g.h - 24, TEAL, 13); note('係数 1/ε（大きくなる）', g.x + 300, g.y + 34, VERM, 13);
  // 右：説明と F_2 の総当たり
  let px = 720; panelBox(px - 20, 100, 550, 640);
  note('ランクと境界ランク', px, 132, INK, 16);
  note('・ランク：部品 a ⊗ b ⊗ c の和でちょうど作るのに必要な個数', px, 164, INK, 13);
  note('・境界ランク：いくらでも近くまで作るのに必要な個数', px, 188, INK, 13);
  note('行列では 2 つは同じ（ランク 2 以下の行列の極限はランク 2 以下）。', px, 222, DIMC, 13);
  note('テンソルではちがうことがある。W はランク 3、境界ランク 2。', px, 244, VERM, 14);
  note('切り口のランクで確かめる（正確な整数計算）', px, 296, INK, 15);
  let q = Math.max(2, Math.min(1000, Math.round(1 / eps08)));
  note('W の切り口のランク：' + flatRanks(W).join('・'), px, 326, INK, 14);
  note('近似（ε = 1/' + q + ' を整数倍したもの）の切り口のランク：' + flatRanks(scaledApprox(q)).join('・'), px, 350, INK, 14);
  note('どちらも 2。切り口のランクでは W の「ランク 3」は見えない（→ 09）。', px, 374, DIMC, 13);
  note('F_2（0 と 1 だけ、1 + 1 = 0）での総当たり', px, 426, INK, 15);
  note('部品は 27 通り。部品 2 個までの和は 27 + 27·27 通り', px, 452, DIMC, 13);
  note('→ その中に W はない。W のランク（F_2 の上）= ' + f2tab08[f2Code(W)], px, 476, VERM, 14);
  note('2 × 2 × 2 の 256 個のテンソルのランク（F_2 の上）の内わけ：', px, 510, DIMC, 13);
  let hist = [0, 0, 0, 0]; for (let v of f2tab08) hist[v]++;
  for (let r = 0; r < 4; r++) { note('ランク ' + r, px + r * 126, 540, INK, 13); noStroke(); fill(...[DIMC, TEAL, GOLD, VERM][r]); rect(px + r * 126, 550, hist[r] * 0.6, 14); note(hist[r] + ' 個', px + r * 126, 584, INK, 13); }
  note('ε が小さいと、近似は「係数が大きい 2 つの部品の、ほとんど打ち消し合う差」になる。', px, 640, DIMC, 12);
  note('コンピュータの小数では、ε が小さすぎると打ち消しで桁が落ちる（やってみよう 4）。', px, 660, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) eps08 = clampv(eps08 / 1.5, EMIN08, EMAX08);
  else if (key === RIGHT_ARROW) eps08 = clampv(eps08 * 1.5, EMIN08, EMAX08);
  else if (key === 'r' || key === 'R') eps08 = 0.5;
  return false;
}

// やってみよう
// 1. ε を小さくしていこう。近似の 8 個の成分が W（1 が 3 個）に近づく。誤差は ε の何倍くらい？
// 2. グラフは両方とも直線。誤差の線の傾きは +1、係数の線は −1。「誤差 × 係数」はほぼ一定（約 1.73）
// 3. ε = 0 を代入すると式は 0/0 になる。極限では作れるのに、ちょうどでは作れない
// 4. ★ EMIN08 を 1e-12 にして ε を小さくすると、誤差が式どおりに下がらなくなる。なぜ？（大きな数どうしの引き算）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = tWTensor(), ok = true, okC = true;
  for (let e of [1e-1, 1e-2, 1e-3, 1e-4]) { let er = errNorm(approxW(e), W); if (!near(er, Math.sqrt(3 * e * e + e ** 4), 1e-9)) ok = false; if (!(er <= 2 * e) || !(er > 0)) okC = false; }
  check('誤差 = √(3ε² + ε⁴)（ε = 1e-1, 1e-2, 1e-3, 1e-4、誤差 1e-9 以下）', ok);
  check('誤差 ≤ 2·ε で、0 ではない（同じ 4 つの ε）', okC);
  ok = true; for (let q of [2, 3, 10, 100, 1000]) { let S = scaledApprox(q), f = flatRanks(S); if (f.some((v) => v > 2)) ok = false; let want = tNew([2, 2, 2], (ix) => { let o = ix[0] + ix[1] + ix[2]; return o === 0 ? 0 : q ** (3 - o); }); if (!tEq(S, want)) ok = false; }
  check('近似は部品 2 個の和：整数倍したものの成分が式どおりで、切り口のランクは 2 以下（ε = 1/2 〜 1/1000）', ok);
  check('W の切り口のランクは (2, 2, 2)', flatRanks(W).join() === '2,2,2');
  let tab = f2RankTable(), hist = [0, 0, 0, 0]; for (let v of tab) hist[v]++;
  check('F_2 の総当たり：W は部品 2 個では作れず 3 個で作れる。D(2) は 2 個', tab[f2Code(W)] === 3 && tab[f2Code(tShared(2))] === 2);
  check('256 個の内わけ：ランク 0・1・2・3 が ' + hist.join('・') + ' 個（合計 256、ランク 1 は 27 個）', hist[0] === 1 && hist[1] === 27 && hist[0] + hist[1] + hist[2] + hist[3] === 256 && tab.every((v) => v >= 0 && v <= 3));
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
