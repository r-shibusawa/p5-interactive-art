// ============================================
// 12 ラベルと累乗 【古典】
// 値 y の累乗 (1, y, y², …) を行に並べた行列を、ヴァンデルモンド行列という。行列式 = 値の差をぜんぶ掛けたもの。
// だから、値がすべてちがえば可逆、同じ値があれば行が重なって、ランク = 異なる値の個数（01 のラベル行列と同じ）。
// ラグランジュ補間：「y_j で d_j、ほかの y では 0」になる多項式の係数を列に並べた行列 C をかけると、
// 累乗の行 (1, y, y², …) が「値 y のところだけ 0 でない」ラベルの行に変わる（V·C = 対角行列）。可逆な列の取りかえ。
// 点をドラッグ 値 y を変える（整数に吸いつく）　↑ ↓ 値の個数（3〜5）　N 値を入れかえる　R 最初に戻す
// ============================================

const YMIN12 = -6, YMAX12 = 6;           // ★ 値の範囲（整数）
let ys12 = [-3, -1, 2, 4], drag12 = -1, seed12 = 12;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function vanderMat(ys) { return ys.map((y) => ys.map((_, j) => BigInt(y) ** BigInt(j))); }   // V[i][j] = y_i^j
function diffProduct(ys) { let p = 1n; for (let i = 0; i < ys.length; i++) for (let j = i + 1; j < ys.length; j++) p *= BigInt(ys[j] - ys[i]); return p; }   // Π_{i<j} (y_j − y_i)
function lagrangeCols(ys) {              // C[k][j] = 多項式 Π_{m≠j} (x − y_m) の x^k の係数、d[j] = Π_{m≠j} (y_j − y_m)
  let n = ys.length, C = []; for (let k = 0; k < n; k++) C.push(new Array(n).fill(0n));
  let d = [];
  for (let j = 0; j < n; j++) {
    let poly = [1n], dj = 1n;
    for (let m = 0; m < n; m++) if (m !== j) { let nx = new Array(poly.length + 1).fill(0n); for (let k = 0; k < poly.length; k++) { nx[k + 1] += poly[k]; nx[k] -= BigInt(ys[m]) * poly[k]; } poly = nx; dj *= BigInt(ys[j] - ys[m]); }
    for (let k = 0; k < n; k++) C[k][j] = poly[k]; d.push(dj);
  }
  return { C, d };
}
function mulBig(A, B) { return A.map((r) => B[0].map((_, j) => { let s = 0n; for (let k = 0; k < B.length; k++) s += r[k] * B[k][j]; return s; })); }
function countValues(ys) { return new Set(ys).size; }
function axisX12(y) { return 80 + ((y - YMIN12) / (YMAX12 - YMIN12)) * 520; }
function drawBigMat(M, x, y, cw, ch, col, hi) {
  for (let i = 0; i < M.length; i++) for (let j = 0; j < M[0].length; j++) {
    stroke(...LINEC); strokeWeight(1); let h = hi && hi(i, j);
    if (h) fill(...h); else if (M[i][j] !== 0n) fill(col[0], col[1], col[2], 60); else fill(...PANEL);
    rect(x + j * cw, y + i * ch, cw, ch); let t = String(M[i][j]).replace('-', '−'); noteC(t, x + j * cw + cw / 2, y + i * ch + ch / 2 + 1, M[i][j] === 0n ? DIMC : INK, t.length > 5 ? 10 : t.length > 3 ? 12 : 14);
  }
}

function draw() {
  paperBg();
  hudTitle('ラベルと累乗：ヴァンデルモンド行列とラグランジュ補間', '点をドラッグ 値 y を変える（整数に吸いつく）　↑ ↓ 値の個数（3〜5）　N 値を入れかえる　R 最初に戻す');
  let n = ys12.length, V = vanderMat(ys12), det = detBig(V), nd = countValues(ys12), rk = rankExact(V), cols = [VERM, TEAL, GOLD, PLUM, INK];
  // 左上：数直線と補間多項式
  panelBox(30, 100, 620, 300);
  let ay = 330; stroke(...INK); strokeWeight(1.5); line(axisX12(YMIN12) - 20, ay, axisX12(YMAX12) + 20, ay);
  for (let v = YMIN12; v <= YMAX12; v++) { stroke(...DIMC); line(axisX12(v), ay - 4, axisX12(v), ay + 4); noteC(String(v), axisX12(v), ay + 18, DIMC, 11); }
  if (nd === n) {                        // ラグランジュの基本多項式 L_j(x)（y_j で 1、ほかの y で 0）
    let L = lagrangeCols(ys12);
    for (let j = 0; j < n; j++) {
      let pts = []; for (let s = 0; s <= 130; s++) { let x = YMIN12 + (s / 130) * (YMAX12 - YMIN12), v = 0; for (let k = n - 1; k >= 0; k--) v = v * x + Number(L.C[k][j]); v /= Number(L.d[j]); if (v > -0.7 && v < 2.5) pts.push([axisX12(x), ay - v * 80]); else { stroke(cols[j][0], cols[j][1], cols[j][2], 150); strokeWeight(1.5); polyline(pts); pts = []; } }
      stroke(cols[j][0], cols[j][1], cols[j][2], 150); strokeWeight(1.5); polyline(pts);
    }
    note('曲線 L_j(x)：y_j で 1、ほかの値では 0', 50, 130, DIMC, 13); stroke(...LINEC); strokeWeight(1); line(axisX12(YMIN12), ay - 80, axisX12(YMAX12), ay - 80); note('1', axisX12(YMAX12) + 8, ay - 76, DIMC, 11);
  } else note('同じ値がある → 補間の多項式は作れない（行が重なっている）', 50, 130, BADC, 14);
  for (let j = 0; j < n; j++) { let same = ys12.indexOf(ys12[j]) !== j ? 1 : 0; stroke(...cols[j]); strokeWeight(3); fill(...PANEL); circle(axisX12(ys12[j]), ay - same * 30, 26); noteC('y' + j, axisX12(ys12[j]), ay - same * 30, cols[j], 12); }
  // 左下：V
  let cw = Math.min(86, 420 / n), ch = 38, vx = 50, vy = 470;
  note('ヴァンデルモンド行列 V（行 i = 1, y, y², …）', vx, vy - 14, INK, 15);
  for (let j = 0; j < n; j++) noteC(j === 0 ? '1' : j === 1 ? 'y' : 'y^' + j, vx + 56 + j * cw + cw / 2, vy + 8, DIMC, 12);
  for (let i = 0; i < n; i++) note('y' + i + ' = ' + ys12[i], vx, vy + 44 + i * ch, cols[i], 13);
  drawBigMat(V, vx + 56, vy + 20, cw, ch, TEAL, (i) => (ys12.indexOf(ys12[i]) !== i ? [240, 200, 190] : null));
  let yy = vy + 40 + n * ch;
  note('行列式 = ' + det + '　　差の積 Π (y_j − y_i) = ' + diffProduct(ys12), vx, yy + 10, det === diffProduct(ys12) ? OKC : BADC, 15);
  note('ランク ' + rk + ' = 異なる値の個数 ' + nd, vx, yy + 36, rk === nd ? VERM : BADC, 16);
  // 右：ラグランジュの列変換
  let px = 700; panelBox(px - 20, 100, 570, 640);
  note('ラグランジュ補間 = 可逆な列の取りかえ', px, 130, INK, 16);
  if (nd === n) {
    let L = lagrangeCols(ys12), P = mulBig(V, L.C), c2 = Math.min(96, 500 / n);
    note('C（列 j = Π_{m≠j} (x − y_m) の係数。上から 1, x, x², …）', px, 162, DIMC, 13);
    drawBigMat(L.C, px, 174, c2, 34, PLUM);
    let y2 = 174 + n * 34 + 46;
    note('V · C =（対角線だけが残る）', px, y2 - 14, INK, 15);
    drawBigMat(P, px, y2, c2, 34, VERM, (i, j) => (i === j ? [255, 226, 150] : null));
    let y3 = y2 + n * 34 + 30;
    note('対角線の数 d_j = Π_{m≠j} (y_j − y_m)：' + L.d.join('、'), px, y3, INK, 13);
    note('列 j を d_j で割れば単位行列 = ラベル行列（行 i の、値 y_i の列にだけ 1）。', px, y3 + 26, VERM, 13);
    note('累乗 (1, y, y², …) を持つことと、ラベル e_y を持つことは、同じ情報。', px, y3 + 50, DIMC, 13);
  } else {
    note('同じ値が ' + (n - nd) + ' 個重なっている。', px, 180, BADC, 15);
    note('V の同じ行が ' + (n - nd) + ' 本ある → 行列式 0、ランク ' + rk + '。', px, 210, INK, 14);
    note('ラベル行列でも、同じ値の行は同じ行（01）。', px, 240, DIMC, 13); note('点を動かして値を全部ちがえると、補間が戻る。', px, 264, DIMC, 13);
  }
  note('種 ' + seed12, px, 722, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {                // いちばん近い点をつかむ（重なった点は少し上に描いてある）
  drag12 = -1; let best = 24 * 24;
  for (let j = 0; j < ys12.length; j++) { let up = ys12.indexOf(ys12[j]) !== j ? 30 : 0, d = (mouseX - axisX12(ys12[j])) ** 2 + (mouseY - (330 - up)) ** 2; if (d < best) { best = d; drag12 = j; } }
}
function mouseDragged() { if (drag12 >= 0) ys12[drag12] = clampv(Math.round(YMIN12 + ((mouseX - 80) / 520) * (YMAX12 - YMIN12)), YMIN12, YMAX12); return false; }
function mouseReleased() { drag12 = -1; }
function randomValues(n, seed) { rngPush(seed); let pool = []; for (let v = YMIN12; v <= YMAX12; v++) pool.push(v); let o = []; for (let q = 0; q < n; q++) o.push(pool.splice(rndInt(pool.length), 1)[0]); rngPop(); return o.sort((a, b) => a - b); }
function keyPressed() {
  if (key === UP_ARROW && ys12.length < 5) ys12 = randomValues(ys12.length + 1, seed12);
  else if (key === DOWN_ARROW && ys12.length > 3) ys12 = randomValues(ys12.length - 1, seed12);
  else if (key === 'n' || key === 'N') { seed12++; ys12 = randomValues(ys12.length, seed12); }
  else if (key === 'r' || key === 'R') ys12 = [-3, -1, 2, 4];
  return false;
}

// やってみよう
// 1. 点を 1 つドラッグして、ほかの点に重ねよう。行列式が 0 になり、ランクが 1 下がる
// 2. 行列式の値を、差の積（手計算）とくらべよう。点を 1 つ右に動かすと、どの差が変わる？
// 3. V·C の対角線の数 d_j は、「y_j とほかの値との差の積」。点が近いと小さく、遠いと大きい
// 4. 曲線 L_j は、自分の点で 1、ほかの点で 0。値を 5 個にすると、曲線は 4 次式になる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okD = true, okL = true, okR = true, nD = 0;
  for (let t = 0; t < 30; t++) {
    let n = 3 + (t % 3), ys = randomValues(n, 1200 + t), V = vanderMat(ys);
    if (detBig(V) !== diffProduct(ys) || detBig(V) === 0n) okD = false; nD++;
    let L = lagrangeCols(ys), P = mulBig(V, L.C);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (P[i][j] !== (i === j ? L.d[j] : 0n)) okL = false;
    if (L.d.some((v) => v === 0n)) okL = false;
    let dup = ys.slice(); dup[n - 1] = dup[0]; if (t % 2) dup[1] = dup[0];
    if (rankExact(vanderMat(dup)) !== countValues(dup) || detBig(vanderMat(dup)) !== 0n || diffProduct(dup) !== 0n) okR = false;
  }
  check('行列式 = 差の積 Π_{i<j} (y_j − y_i)（ちがう値 3〜5 個、' + nD + ' 組、BigInt で一致）', okD && nD === 30);
  check('V·C = 対角行列（対角線は d_j ≠ 0、ほかは全部 0）→ 累乗の行がラベルの行に変わる', okL);
  check('同じ値があるとき：行列式 0、ランク = 異なる値の個数（30 組）', okR);
  let ys = [-3, -1, 2, 4], L = lagrangeCols(ys), ok = true;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { let v = 0n; for (let k = 3; k >= 0; k--) v = v * BigInt(ys[i]) + L.C[k][j]; if (v !== (i === j ? L.d[j] : 0n)) ok = false; }
  check('列 j の多項式は、y_j で d_j、ほかの値で 0（ホーナー法で代入して確認）', ok);
  check('C も可逆：det(V)·det(C) = d_0·d_1·d_2·d_3', detBig(vanderMat(ys)) * detBig(L.C) === L.d.reduce((a, b) => a * b, 1n));
  check('例：値 (1, 2, 3) の行列式は (2−1)(3−1)(3−2) = 2', detBig(vanderMat([1, 2, 3])) === 2n && diffProduct([1, 2, 3]) === 2n);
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
