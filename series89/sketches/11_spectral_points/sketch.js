// ============================================
// 11 テンソルを測るものさし 【古典】
// テンソルに数を対応させる関数 f のうち、(1) 制限で増えない、(2) テンソル積で掛け算、(3) 直和で足し算、(4) D(N) で N、
// の 4 つをみたすものを「スペクトル点」と呼ぶ（シュトラッセンの漸近スペクトル、1988）。テンソルを測る「ものさし」にあたる。
// 3 つの切り口のランクは、その例になっている（この 3 本は計算できる）。
// S から T を制限で作れるなら、どのものさしでも f(S) ≥ f(T)。だから 1 本でも f(S) < f(T) なら「作れない」と分かる。
// ものさしは他にもある。この 3 本だけでは足りず、3 本とも S ≥ T でも、作れるとはかぎらない。
// ← → S を選ぶ　↑ ↓ T を選ぶ　N 乱数のテンソルを作り直す
// ============================================

let s11 = 0, t11 = 2, seed11 = 4, zoo11 = [], memo11 = { id: '' };
const MAXBAR11 = 9;                      // ★ 棒グラフの上限

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  zoo11 = makeZoo(seed11);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeZoo(seed) {                 // くらべるテンソルの一覧
  rngPush(seed); let R2 = tNew([2, 2, 2], () => rndInt(2)), R3 = tNew([3, 3, 3], () => rndSmall(1)); rngPop();
  return [['D(2)', tShared(2)], ['D(3)', tShared(3)], ['W', tWTensor()], ['⟨2,2,2⟩', tMatMul(2)], ['ワイヤー a–b（N = 3）', tWire(3)], ['乱数 2 × 2 × 2', R2], ['乱数 3 × 3 × 3', R3]];
}
function verdict11(fs, ft) {             // 3 本のものさしで分かること
  let bad = []; for (let a = 0; a < 3; a++) if (fs[a] < ft[a]) bad.push(a);
  return bad;
}

function draw() {
  paperBg();
  hudTitle('テンソルを測るものさし：制限で増えず、積で掛け算、直和で足し算', '← → S を選ぶ　↑ ↓ T を選ぶ　N 乱数のテンソルを作り直す');
  let S = zoo11[s11], T = zoo11[t11], id = s11 + ',' + t11 + ',' + seed11;
  if (memo11.id !== id) {                // 重い計算は、選び直したときだけ
    let big = S[1].sh[0] * T[1].sh[0] <= 16;
    memo11 = { id, all: zoo11.map((z) => flatRanks(z[1])), fk: big ? flatRanks(tKron(S[1], T[1])) : null, fp: flatRanks(tSum(S[1], T[1])) };
  }
  let fs = memo11.all[s11], ft = memo11.all[t11], nm = ['f_a', 'f_b', 'f_c'], cols = [VERM, TEAL, GOLD];
  // 左：一覧
  panelBox(30, 100, 330, 640);
  note('テンソル', 50, 130, INK, 14); note('f_a  f_b  f_c', 240, 130, DIMC, 13);
  for (let q = 0; q < zoo11.length; q++) {
    let y = 164 + q * 34, f = memo11.all[q];
    if (q === s11) { noStroke(); fill(214, 69, 40, 40); rect(40, y - 20, 310, 28, 4); } if (q === t11) { stroke(...TEAL); strokeWeight(2); noFill(); rect(40, y - 20, 310, 28, 4); }
    note((q === s11 ? 'S ' : q === t11 ? 'T ' : '   ') + zoo11[q][0], 50, y, INK, 14); note(f.join('     '), 246, y, INK, 15);
  }
  note('f_a = 足 a を切りはなす切り口のランク', 50, 430, DIMC, 12); note('（f_b、f_c も同じ）', 50, 450, DIMC, 12);
  note('ものさしの 4 つの約束', 50, 500, INK, 14);
  note('1. 制限で増えない（03）', 50, 526, DIMC, 13); note('2. S ⊗ T で掛け算（04）', 50, 548, DIMC, 13); note('3. S ⊕ T で足し算（04）', 50, 570, DIMC, 13); note('4. D(N) では N（05）', 50, 592, DIMC, 13);
  note('テンソルのランクそのものは、2 をみたさない', 50, 640, DIMC, 12); note('（積で「掛け算以下」→ 10）。', 50, 660, DIMC, 12); note('だから、ランクはものさしではない。', 50, 680, DIMC, 12);
  // 中央：棒グラフ
  let bx = 420, by = 420, bw = 46, unit = 30;
  panelBox(390, 100, 420, 390);
  note('S = ' + S[0] + '（赤）と T = ' + T[0] + '（青緑の枠）', 410, 130, INK, 14);
  for (let a = 0; a < 3; a++) {
    let x = bx + a * 130;
    noStroke(); fill(214, 69, 40, 170); rect(x, by - Math.min(fs[a], MAXBAR11) * unit, bw, Math.min(fs[a], MAXBAR11) * unit);
    stroke(...TEAL); strokeWeight(3); noFill(); rect(x + bw + 6, by - Math.min(ft[a], MAXBAR11) * unit, bw, Math.min(ft[a], MAXBAR11) * unit);
    noteC(String(fs[a]), x + bw / 2, by - Math.min(fs[a], MAXBAR11) * unit - 12, VERM, 15); noteC(String(ft[a]), x + bw * 1.5 + 6, by - Math.min(ft[a], MAXBAR11) * unit - 12, TEAL, 15);
    noteC(nm[a], x + bw + 3, by + 18, INK, 14);
    noteC(fs[a] >= ft[a] ? 'S ≥ T' : 'S < T', x + bw + 3, by + 42, fs[a] >= ft[a] ? DIMC : BADC, 13);
  }
  // 判定
  panelBox(390, 510, 420, 230);
  let bad = verdict11(fs, ft);
  note('S から T を制限で作れるか？', 410, 540, INK, 15);
  if (bad.length) { note('作れない', 410, 580, BADC, 24); note('理由：' + bad.map((a) => nm[a]).join('、') + ' で S のほうが小さい。', 410, 612, INK, 13); note('ものさしは制限で増えないので、小さいほうから', 410, 634, DIMC, 13); note('大きいほうは作れない。', 410, 654, DIMC, 13); }
  else if (s11 === t11) { note('作れる（同じもの）', 410, 580, OKC, 24); }
  else { note('この 3 本では決められない', 410, 580, GOLD, 22); note('3 本とも S ≥ T。でも、ものさしは他にもあり、', 410, 612, DIMC, 13); note('この 3 本だけでは「作れる」とは言えない。', 410, 634, DIMC, 13);
    if (S[0] === 'D(2)' && T[0] === 'W') { note('【古典】D(2) から W は作れない（D(2) から作れるのは', 410, 668, VERM, 13); note('ランク 2 以下のテンソルだけ。W はランク 3）', 410, 688, VERM, 13); } }
  // 右：積と直和
  let px = 860; panelBox(px - 20, 100, 420, 640);
  note('S ⊗ T と S ⊕ T を実際に作って測る', px, 130, INK, 15);
  let fk = memo11.fk, fp = memo11.fp;
  note('テンソル積 S ⊗ T（' + S[1].sh.map((v, a) => v * T[1].sh[a]).join(' × ') + '）', px, 172, PLUM, 14);
  for (let a = 0; a < 3; a++) note(nm[a] + '：' + fs[a] + ' × ' + ft[a] + ' = ' + fs[a] * ft[a] + '　　測った値 ' + (fk ? fk[a] : '—') + (fk ? (fk[a] === fs[a] * ft[a] ? '　✓' : '　✗') : ''), px, 202 + a * 28, INK, 14);
  note('直和 S ⊕ T（' + S[1].sh.map((v, a) => v + T[1].sh[a]).join(' × ') + '）', px, 316, PLUM, 14);
  for (let a = 0; a < 3; a++) note(nm[a] + '：' + fs[a] + ' + ' + ft[a] + ' = ' + (fs[a] + ft[a]) + '　　測った値 ' + fp[a] + (fp[a] === fs[a] + ft[a] ? '　✓' : '　✗'), px, 346 + a * 28, INK, 14);
  note('なぜものさしが大事か', px, 470, INK, 15);
  note('「T を n 個積んだものを、D(N) から作れるか」のような', px, 498, DIMC, 13); note('大きな問題（10 の ω など）が、「全部のものさしで', px, 520, DIMC, 13); note('くらべる」ことに言いかえられる【古典】。', px, 542, DIMC, 13);
  note('ただし、切り口のランクの 3 本だけでは足りない。', px, 574, DIMC, 13); note('次の回では、足に「位置」を与えて、', px, 606, DIMC, 13); note('新しいものさしを作る話を読む。', px, 628, DIMC, 13);
  note('種 ' + seed11, px, 722, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  let n = zoo11.length;
  if (key === RIGHT_ARROW) s11 = (s11 + 1) % n; else if (key === LEFT_ARROW) s11 = (s11 + n - 1) % n;
  else if (key === DOWN_ARROW) t11 = (t11 + 1) % n; else if (key === UP_ARROW) t11 = (t11 + n - 1) % n;
  else if (key === 'n' || key === 'N') { seed11++; zoo11 = makeZoo(seed11); }
  return false;
}

// やってみよう
// 1. S = D(2)、T = D(3) にしよう。「作れない」と出る。逆（S = D(3)、T = D(2)）はどう？ 実際に作る写像を考えよう
// 2. S = ⟨2,2,2⟩、T = D(3)：3 本とも 4 ≥ 3 なので、この 3 本では決められない
// 3. S = D(2)、T = W：3 本とも 2 = 2 なのに作れない。切り口のランクでは見えないちがいがある
// 4. 右の「測った値」は、本当にテンソル積・直和を作って数えている。全部 ✓ になることを確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let Z = makeZoo(4), okK = true, okS = true, nK = 0, nS = 0;
  for (let a = 0; a < Z.length; a++) for (let b = 0; b < Z.length; b++) {
    let fa = flatRanks(Z[a][1]), fb = flatRanks(Z[b][1]);
    if (flatRanks(tSum(Z[a][1], Z[b][1])).some((v, q) => v !== fa[q] + fb[q])) okS = false; nS++;
    if (Z[a][1].sh[0] * Z[b][1].sh[0] <= 9) { if (flatRanks(tKron(Z[a][1], Z[b][1])).some((v, q) => v !== fa[q] * fb[q])) okK = false; nK++; }
  }
  check('直和で足し算：一覧の全部の組 ' + nS + ' 通りで、3 本とも f(S ⊕ T) = f(S) + f(T)', okS && nS === 49);
  check('テンソル積で掛け算：' + nK + ' 通りの組で、3 本とも f(S ⊗ T) = f(S) × f(T)', okK && nK >= 20);
  seedRng(1111); let ok = true;
  for (let t = 0; t < 20; t++) { let T = Z[t % Z.length][1], a = rndInt(3), M = rndMat(1 + rndInt(3), T.sh[a], 2), f0 = flatRanks(T), f1 = flatRanks(tApplyLeg(T, a, M)); if (f1.some((v, q) => v > f0[q])) ok = false; }
  check('制限で増えない：一覧のテンソルの 1 本の足に乱数の行列をかけても、3 本とも増えない（20 回）', ok);
  check('D(N) では 3 本とも N（N = 2, 3, 4, 5）', [2, 3, 4, 5].every((N) => flatRanks(tShared(N)).join() === [N, N, N].join()));
  let proj = [[1, 0, 0], [0, 1, 0]], D2 = tApplyLeg(tApplyLeg(tApplyLeg(tShared(3), 0, proj), 1, proj), 2, proj);
  check('D(3) の 3 本の足に「最初の 2 つだけ残す」写像をかけると D(2) になる（制限の実例）', tEq(D2, tShared(2)));
  check('D(2) と W は 3 本のものさしが同じ (2, 2, 2) → 判定は「決められない」。(2,2,2) と (3,3,3) なら 3 本とも「作れない」', flatRanks(tShared(2)).join() === flatRanks(tWTensor()).join() && verdict11([2, 2, 2], [2, 2, 2]).length === 0 && verdict11([2, 2, 2], [3, 3, 3]).length === 3);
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
