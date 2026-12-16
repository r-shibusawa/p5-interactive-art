// ============================================
// 05 ワイヤーと共有ラベル 【古典】
// ワイヤー = 2 本の足が同じ添字を共有する単位行列（大きさ N）。足 a と足 b が「同じ値 1〜N」を持つ。
// 共有ラベル D(N) = 3 本の足が 1 つの添字を共有するテンソル（i = j = k のところだけ 1）。
// 三角形 = 3 本のワイヤーを a–b、b–c、c–a に張ったもの（各足は 2 本のワイヤーの端を持つので大きさ N²）。
// 足を 2 組に分ける線（カット）ごとに、平坦化のランクを表示する。ワイヤーは、カットをまたぐ本数だけ N 倍になる。
// 量子もつれの言葉では、ワイヤーは EPR 対、D(N) は GHZ 状態にあたる（シリーズ 25）。
// 1 ワイヤー　2 共有ラベル D(N)　3 ワイヤーの三角形　C（またはクリック）カットを変える　↑ ↓ N を変える
// ============================================

let kind05 = 1, big05 = 2, cut05 = 0;    // kind05：0 ワイヤー、1 共有ラベル、2 三角形
const NMAX05 = 4;                        // ★ N の上限（三角形は 3 まで：行列が 9 × 81 になる）

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function object05(kind, N) { return kind === 0 ? tWire(N) : kind === 1 ? tShared(N) : tMatMul(N); }
function triangleOfWires(N) {            // 3 本のワイヤーのテンソル積。足 c の添字の組の順番 (i, k) を (k, i) に並べかえると ⟨N,N,N⟩ と同じ
  let T = tKron(tKron(tWireOn(N, 0, 2), tWireOn(N, 0, 1)), tWireOn(N, 1, 2));
  return tNew(T.sh, (ix) => T.d[tPos(T.sh, [ix[0], ix[1], (ix[2] % N) * N + Math.floor(ix[2] / N)])]);
}
function crossings05(kind, c) { return kind === 0 ? (c === 2 ? 0 : 1) : kind === 1 ? 1 : 2; }   // カット c（足 c を切りはなす）をまたぐ線の本数（共有ラベルは 1 と数える）

function draw() {
  paperBg();
  hudTitle('ワイヤーと共有ラベル：カットごとのランク', '1 ワイヤー　2 共有ラベル D(N)　3 ワイヤーの三角形　C（またはクリック）カットを変える　↑ ↓ N を変える');
  let N = kind05 === 2 ? Math.min(big05, 3) : big05, T = object05(kind05, N), fr = flatRanks(T), nm = ['a', 'b', 'c'];
  // 左：図
  let P = [[190, 560], [530, 560], [360, 250]], cx = 360, cy = 457, cols = [VERM, TEAL, GOLD];
  panelBox(30, 100, 660, 640);
  note(['ワイヤー（足 a と足 b が添字を共有。足 c は何も持たない）', '共有ラベル D(' + N + ')（3 本の足が 1 つの添字を共有）', 'ワイヤーの三角形（a–b、b–c、c–a に 1 本ずつ）'][kind05], 50, 132, INK, 15);
  strokeWeight(5);
  if (kind05 === 0) { stroke(...INK); line(P[0][0], P[0][1], P[1][0], P[1][1]); }
  else if (kind05 === 1) { stroke(...INK); for (let p of P) line(cx, cy, p[0], p[1]); noStroke(); fill(...INK); circle(cx, cy, 16); }
  else for (let e = 0; e < 3; e++) { let p = P[e], q = P[(e + 1) % 3]; stroke(...[PLUM, INK, DIMC][e]); line(p[0], p[1], q[0], q[1]); }
  for (let a = 0; a < 3; a++) {
    stroke(...cols[a]); strokeWeight(3); fill(...PANEL); circle(P[a][0], P[a][1], 54); noteC(nm[a], P[a][0], P[a][1], cols[a], 22);
    note('大きさ ' + T.sh[a], P[a][0] - 30, P[a][1] + (a === 2 ? -40 : 52), DIMC, 13);
  }
  // カットの線：足 cut05 をほかの 2 本から切りはなす
  let p = P[cut05], dx = p[0] - cx, dy = p[1] - cy, L = Math.hypot(dx, dy), mx = cx + dx * 0.55, my = cy + dy * 0.55, nx = -dy / L, ny = dx / L;
  drawingContext.setLineDash([10, 8]); stroke(...BADC); strokeWeight(3); line(mx - nx * 190, my - ny * 190, mx + nx * 190, my + ny * 190); drawingContext.setLineDash([]);
  note('カット：{' + nm[cut05] + '} と {' + nm.filter((x, a) => a !== cut05).join(', ') + '} に分ける', 50, 690, BADC, 15);
  note('またぐ線 ' + crossings05(kind05, cut05) + ' 本 → ランク ' + N + '^' + crossings05(kind05, cut05) + ' = ' + fr[cut05], 50, 716, INK, 15);
  // 右：平坦化とランクの表
  let px = 730; panelBox(px - 20, 100, 540, 640);
  let F = tFlatten(T, [cut05]), cell = Math.max(5, Math.min(34, 490 / F[0].length, 250 / F.length));
  note('カットで平坦化した行列（' + F.length + ' × ' + F[0].length + '）　ランク ' + fr[cut05], px, 132, cols[cut05], 16);
  drawMat(F, px, 146, cell, { col: cols[cut05], nums: cell >= 18 });
  let ty = 440; note('3 つのカットのランク（N = ' + N + '）', px, ty, INK, 15);
  let names = ['ワイヤー', '共有ラベル D(N)', '三角形'];
  note('{a} | {b,c}', px + 170, ty + 30, DIMC, 13); note('{b} | {a,c}', px + 280, ty + 30, DIMC, 13); note('{c} | {a,b}', px + 390, ty + 30, DIMC, 13);
  for (let k = 0; k < 3; k++) {
    let Nk = k === 2 ? Math.min(big05, 3) : big05, r = k === kind05 ? fr : flatRanks(object05(k, Nk)), y = ty + 62 + k * 34;
    note((k === kind05 ? '▶ ' : '') + names[k], px, y, k === kind05 ? VERM : INK, 14);
    for (let c = 0; c < 3; c++) note(String(r[c]), px + 195 + c * 110, y, k === kind05 && c === cut05 ? BADC : INK, 17);
  }
  note('共有ラベルは、どのカットでも N。ワイヤー 2 本ぶん（N²）より安い。', px, ty + 190, TEAL, 14);
  note('3 本が「同じ 1 つの値」を持つだけなので、切っても N 通りの区別しかない。', px, ty + 212, DIMC, 13);
  note('三角形は、どのカットでもワイヤーを 2 本またぐ → N²。', px, ty + 240, DIMC, 13);
  note('log を取ると：値段 = またぐ本数 × log N（自然対数で ' + fmtN(Math.log(N), 3) + '）', px, ty + 268, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { cut05 = (cut05 + 1) % 3; }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') kind05 = Number(key) - 1;
  else if (key === 'c' || key === 'C') cut05 = (cut05 + 1) % 3;
  else if (key === UP_ARROW) big05 = Math.min(NMAX05, big05 + 1);
  else if (key === DOWN_ARROW) big05 = Math.max(2, big05 - 1);
  return false;
}

// やってみよう
// 1. ワイヤー（1）で C を押してカットを回そう。足 c だけを切りはなすカットではランク 1。なぜ？
// 2. 共有ラベル（2）と三角形（3）をくらべよう。3 本の足がつながっているのは同じなのに、ランクは N と N²
// 3. ↑ で N を大きくして、表の数が N、N² になっていることを確かめよう
// 4. 三角形の行列（3）は、次のスケッチ 06 の「行列の掛け算のテンソル」と同じもの。どこが同じか考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okD = true, okW = true, okT = true, okX = true;
  for (let N = 2; N <= 4; N++) {
    if (flatRanks(tShared(N)).join() !== [N, N, N].join()) okD = false;
    if (flatRanks(tWire(N)).join() !== [N, N, 1].join()) okW = false;
    for (let k = 0; k < 3; k++) { if (k === 2 && N > 3) continue; let r = flatRanks(object05(k, N)); for (let c = 0; c < 3; c++) if (r[c] !== N ** crossings05(k, c)) okX = false; }
  }
  for (let N = 2; N <= 3; N++) if (flatRanks(tMatMul(N)).join() !== [N * N, N * N, N * N].join() || !tEq(triangleOfWires(N), tMatMul(N))) okT = false;
  check('共有ラベル D(N) の 3 つのカットのランクはどれも N（N = 2, 3, 4）', okD);
  check('ワイヤーのランクは (N, N, 1)：ワイヤーをまたがないカットでは 1（N = 2, 3, 4）', okW);
  check('3 本のワイヤーのテンソル積 = ⟨N,N,N⟩（成分がすべて一致）、カットのランクは N²（N = 2, 3）', okT);
  check('ランク = N^（カットをまたぐ線の本数）が、全部の場合で成り立つ', okX);
  check('ワイヤーは単位行列：足 a・b で平坦化すると N × N の単位行列', matEq(tFlatten(tWire(3), [0]), identMat(3)));
  let D = tShared(3), cnt = 0; for (let v of D.d) cnt += v;
  check('D(3) は 27 個の成分のうち 1 が 3 個（i = j = k）、足を入れかえても同じ', cnt === 3 && tEq(D, tNew([3, 3, 3], (ix) => D.d[tPos(D.sh, [ix[2], ix[0], ix[1]])])));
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
