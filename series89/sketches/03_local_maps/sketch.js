// ============================================
// 03 足ごとに線形写像をかける（制限） 【古典】
// テンソルの 1 本の足に行列 M をかける（その足の添字について、M で足し合わせる）と、別のテンソルになる。
// こうして作れることを「制限」という：T′ が T から作れるなら、T′ は T より「むずかしくない」。
// どの切り口のランクも、この操作では増えない。M が可逆（行列式 ≠ 0）なら逆行列で戻せるので、ランクは変わらない。
// M がつぶれている（行列式 = 0）と、ランクが下がることがあり、もう戻せない。
// 1 2 3 足を選ぶ　G 可逆な M をかける　Z つぶれた M をかける　スペース どちらか（乱数）　U 1 つ戻す　R 最初から
// ============================================

const MAXSTEP03 = 8;                     // ★ 続けてかけられる回数（数が大きくなりすぎないように）
let seed03 = 21, cur03 = null, leg03 = 0, log03 = [], msg03 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function startTensor(seed) {             // 切り口のランクが (3, 3, 3) の 3 × 3 × 3 テンソルを種から作る
  rngPush(seed); let T = null;
  for (let t = 0; t < 100; t++) { T = tNew([3, 3, 3], () => rndSmall(2)); if (flatRanks(T).join() === '3,3,3') break; }
  rngPop(); return T;
}
function reset03() { cur03 = startTensor(seed03); log03 = [{ fr: flatRanks(cur03) }]; msg03 = ''; }
function adjugate3(M) {                  // 余因子行列：adj(M)·M = det(M)·単位行列
  let c = (i, j) => { let r = [0, 1, 2].filter((x) => x !== i), s = [0, 1, 2].filter((x) => x !== j); return ((i + j) % 2 ? -1 : 1) * (M[r[0]][s[0]] * M[r[1]][s[1]] - M[r[0]][s[1]] * M[r[1]][s[0]]); };
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => c(j, i)));
}
function undoMap(T, a, M) {              // 可逆な M をかけたテンソルを戻す：adj(M) をかけて det で割る（必ず割り切れる）
  let det = Number(detBig(M)), U = tApplyLeg(T, a, adjugate3(M));
  U.d = U.d.map((v) => v / det); return U;
}
function randomMap(kind) {               // kind = 1：可逆、0：つぶれている（ランク 1 か 2）
  return kind ? invertibleMat(3, 1) : matOfRank(3, 3, 1 + rndInt(2), 1);
}
function applyStep(kind) {
  if (log03.length > MAXSTEP03) { msg03 = MAXSTEP03 + ' 回かけた。R で最初から、U で 1 つ戻す'; return; }
  rngPush(seed03 * 100 + log03.length * 7 + kind * 3 + leg03); let M = randomMap(kind); rngPop();
  let before = cur03; cur03 = tApplyLeg(cur03, leg03, M);
  log03.push({ leg: leg03, M, det: detBig(M), before, fr: flatRanks(cur03) }); msg03 = '';
}

function draw() {
  paperBg();
  hudTitle('足ごとに線形写像をかける：切り口のランクは増えない', '1 2 3 足を選ぶ　G 可逆な M をかける　Z つぶれた M をかける　スペース どちらか（乱数）　U 1 つ戻す　R 最初から');
  let nm = ['i', 'j', 'k'], cols = [VERM, TEAL, GOLD], last = log03[log03.length - 1], fr = last.fr;
  for (let a = 0; a < 3; a++) {
    let y = 128 + a * 150, F = tFlatten(cur03, [a]), on = a === leg03;
    note((on ? '▶ ' : '') + '足 ' + nm[a] + ' を行にした平坦化（3 × 9）', 40, y, on ? cols[a] : INK, 15);
    drawMat(F, 40, y + 10, 34, { col: cols[a] });
    stroke(...INK); strokeWeight(1.5); noFill(); for (let b = 0; b < 3; b++) rect(40 + b * 102, y + 10, 102, 102);
    note('ランク ' + fr[a], 360, y + 54, cols[a], 22);
    let b0 = log03[0].fr[a]; note('（最初は ' + b0 + '）', 360, y + 80, DIMC, 13);
  }
  note(msg03 || '選んでいる足：' + nm[leg03] + '　→ G か Z で、この足に M をかける', 40, 590, msg03 ? BADC : INK, 14);
  // 最後にかけた写像
  let px = 500; panelBox(px - 20, 100, 330, 300);
  if (last.M) {
    note('最後にかけた M（足 ' + nm[last.leg] + ' に）', px, 132, INK, 15); drawMat(last.M, px, 146, 44, { col: cols[last.leg] });
    note('行列式 = ' + last.det, px + 150, 180, INK, 16);
    note(last.det !== 0n ? '可逆 → U で戻せる' : 'つぶれている', px + 150, 206, last.det !== 0n ? OKC : BADC, 14);
    note('新しい T′[i][j][k] = Σ M[i][a] · T[a][j][k]', px, 312, DIMC, 13); note('（選んだ足の添字だけを M で混ぜる）', px, 332, DIMC, 13);
    let prev = log03[log03.length - 2].fr; note('ランク：' + prev.join('・') + ' → ' + fr.join('・'), px, 368, VERM, 16);
  } else { note('まだ何もかけていない', px, 132, DIMC, 15); note('G：可逆な M　Z：つぶれた M', px, 160, DIMC, 13); }
  // ランクの歴史
  let g = { x: px + 20, y: 450, w: 280, h: 200, x0: 0, x1: MAXSTEP03, y0: 0, y1: 3.4 };
  plotAxes(g, 'かけた回数', '切り口のランク', [0, 2, 4, 6, 8], [0, 1, 2, 3]);
  for (let a = 0; a < 3; a++) { stroke(...cols[a]); strokeWeight(2.5); polyline(log03.map((e, s) => [gX(g, s), gY(g, e.fr[a] + (a - 1) * 0.06)])); for (let s = 0; s < log03.length; s++) { noStroke(); fill(...cols[a]); circle(gX(g, s), gY(g, log03[s].fr[a] + (a - 1) * 0.06), 7); } }
  note('折れ線は下がるか横ばい。上がることはない。', px, 712, DIMC, 13);
  // 右：今のテンソル
  let rx = 870; panelBox(rx - 20, 100, 400, 640);
  note('今のテンソル（スライス i = 0, 1, 2）', rx, 132, INK, 15);
  for (let i = 0; i < 3; i++) drawMat([0, 1, 2].map((j) => [0, 1, 2].map((k) => cur03.d[i * 9 + j * 3 + k])), rx + i * 124, 146, 38, { col: PLUM });
  note('制限 T ≥ T′：足ごとの線形写像で T から T′ を作れること。', rx, 300, INK, 13);
  note('作れるなら、T′ のどの「ものさし」も T 以下（→ 11）。', rx, 322, DIMC, 13);
  note('かけた記録', rx, 366, INK, 14);
  for (let s = 1; s < log03.length; s++) { let e = log03[s]; note(s + '. 足 ' + nm[e.leg] + ' に M（行列式 ' + e.det + '）→ ランク ' + e.fr.join('・'), rx, 370 + s * 24, e.det !== 0n ? OKC : BADC, 13); }
  note('種 ' + seed03 + '　N で別のテンソル', rx, 722, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') leg03 = Number(key) - 1;
  else if (key === 'g' || key === 'G') applyStep(1);
  else if (key === 'z' || key === 'Z') applyStep(0);
  else if (key === ' ') applyStep((seed03 + log03.length) % 2);
  else if (key === 'u' || key === 'U') {
    if (log03.length > 1) { let e = log03.pop(); cur03 = e.det !== 0n ? undoMap(cur03, e.leg, e.M) : e.before; msg03 = e.det !== 0n ? '逆行列をかけて戻した' : 'つぶれた M は逆行列では戻せない（保存しておいた前の状態に戻した）'; }
  } else if (key === 'r' || key === 'R') reset03();
  else if (key === 'n' || key === 'N') { seed03++; reset03(); }
  return false;
}

// やってみよう
// 1. G を何回か押そう。数は変わるのに、3 つのランクは変わらない
// 2. Z を押すと、選んだ足のランクが下がる。ほかの足のランクも下がることがある？
// 3. 一度下がったランクを、G や Z で元に戻せるか試そう（戻せない。情報は増やせない）
// 4. U は、可逆な M なら逆行列で本当に戻している。つぶれた M のときは何をしている？ コードを読もう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(303); let okInc = true, okInv = true, okUndo = true, drops = 0, n = 0;
  for (let t = 0; t < 20; t++) {
    let T = tNew([3, 3, 3], () => rndSmall(2)), a = rndInt(3), kind = t % 2, M = randomMap(kind), f0 = flatRanks(T), U = tApplyLeg(T, a, M), f1 = flatRanks(U);
    if (f1.some((v, b) => v > f0[b])) okInc = false;
    if (kind) { if (detBig(M) === 0n || f1.join() !== f0.join()) okInv = false; if (!tEq(undoMap(U, a, M), T)) okUndo = false; }
    else { if (detBig(M) !== 0n) okInv = false; if (f1.some((v, b) => v < f0[b])) drops++; }
    n++;
  }
  check('乱数の写像を 1 本の足にかけても、どの切り口のランクも増えない（' + n + ' 回）', okInc && n === 20);
  check('可逆な写像（行列式 ≠ 0 を確認）では 3 つのランクが変わらない（10 回）', okInv);
  check('可逆な写像は、余因子行列 ÷ 行列式でぴったり戻せる（10 回）', okUndo);
  check('つぶれた写像では、実際にランクが下がる例がある（10 回中 ' + drops + ' 回）', drops >= 1);
  let ok = true; for (let t = 0; t < 20; t++) { let M = matOfRank(4, 5, 1 + rndInt(4), 3), P = invertibleMat(4, 2), Q = invertibleMat(5, 2); if (rankExact(matMul(matMul(P, M), Q)) !== rankExact(M)) ok = false; }
  check('行列：可逆な基底の取りかえ P·M·Q でランクは変わらない（20 例）', ok);
  let T0 = startTensor(seed03); check('出発のテンソルは切り口のランク (3, 3, 3)、同じ種なら同じ', flatRanks(T0).join() === '3,3,3' && tEq(T0, startTensor(seed03)));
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
