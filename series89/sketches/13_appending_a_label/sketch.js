// ============================================
// 13 ラベルを足すとランクは増えるか 【古典】（例の選び方は【読み】）
// 行は 3 つの数字の組 (u, v, b)。0 ≤ u < q^m、0 ≤ v < q、0 ≤ b < q。出力は y = u + q^m·v（u が下の桁、v がいちばん上の桁）。
// ラベル u に、まず補助のラベル c を足し、さらに y を足す。ランク（＝異なる組の個数、01）はどう増えるか。
//   c = v のとき：(u, c) が y を決めるので、y を足してもランクは増えない。
//   c = (v − b) を q で割った余り のとき：(u, c) が同じでも v は q 通りありうるので、y を足すとランクが q 倍になる。
// 一般に「ラベルに y を足してランクが増える ⟺ 同じラベルなのに y がちがう 2 行がある」。
// 【読み】この例は Eto の解説にある表を再計算したもの。Eto の解説による読み方では、この「q 倍」が、証明の中の「消えないこと」の原型にあたる。
// 1〜5 (q, m) を選ぶ　C c の作り方を切りかえる　マウスを組に乗せる 中身を見る
// ============================================

const CASES13 = [[3, 1], [5, 2], [2, 1], [2, 3], [3, 2]];   // ★ (q, m) の候補。1 と 2 が Eto の解説で確かめられている組
let case13 = 0, mode13 = 1, data13 = null;                 // mode13：0 → c = v、1 → c = (v − b) mod q

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  data13 = buildTable(CASES13[case13][0], CASES13[case13][1], mode13);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function allRows(q, m, mode) {           // 全部の行 (u, v, b) と、そのときの c、y
  let Q = q ** m, rows = [];
  for (let u = 0; u < Q; u++) for (let v = 0; v < q; v++) for (let b = 0; b < q; b++) rows.push({ u, v, b, c: mode === 0 ? v : (((v - b) % q) + q) % q, y: u + Q * v });
  return rows;
}
function countTuples(rows, fields) { let seen = new Set(); for (let r of rows) seen.add(fields.map((f) => r[f]).join(',')); return seen.size; }   // 異なる組の個数
function buildTable(q, m, mode) {        // (u, c) ごとに行をまとめる。各組の中の y の種類を数える
  let rows = allRows(q, m, mode), groups = new Map();
  for (let r of rows) { let id = r.u + ',' + r.c; if (!groups.has(id)) groups.set(id, { u: r.u, c: r.c, rows: [], ys: new Set() }); let g = groups.get(id); g.rows.push(r); g.ys.add(r.y); }
  return { q, m, mode, rows, groups: [...groups.values()].sort((g, h) => g.u - h.u || g.c - h.c), ranks: [countTuples(rows, ['u']), countTuples(rows, ['u', 'c']), countTuples(rows, ['u', 'c', 'y'])] };
}
function growsByPair(rows, fields) {     // 「同じラベルなのに y がちがう 2 行」があるか（2 行ずつ全部くらべる）
  for (let a = 0; a < rows.length; a++) for (let b = a + 1; b < rows.length; b++) if (rows[a].y !== rows[b].y && fields.every((f) => rows[a][f] === rows[b][f])) return true;
  return false;
}
function labelRank13(rows, fields) {     // 本当にラベル行列を作って、消去法でランクを数える（小さい場合だけ）
  let ids = new Map(), codes = rows.map((r) => { let s = fields.map((f) => r[f]).join(','); if (!ids.has(s)) ids.set(s, ids.size); return ids.get(s); });
  return rankExact(codes.map((cd) => { let row = new Array(ids.size).fill(0); row[cd] = 1; return row; }));
}

function draw() {
  paperBg();
  hudTitle('ラベルを足すとランクは増えるか：決まるなら増えない、決まらないなら q 倍', '1〜5 (q, m) を選ぶ　C c の作り方を切りかえる　マウスを組に乗せる 中身を見る', '【古典】（例は【読み】）');
  let D = data13, q = D.q, m = D.m, Q = q ** m, G = D.groups;
  // 左：組 (u, c) ごとの行
  panelBox(30, 100, 780, 640);
  note('q = ' + q + '、m = ' + m + '：行 (u, v, b) は q^m · q · q = ' + D.rows.length + ' 本。y = u + ' + Q + '·v', 50, 130, INK, 15);
  note('c = ' + (D.mode === 0 ? 'v' : '(v − b) を ' + q + ' で割った余り') + '　　1 本の柱 = 同じ (u, c) を持つ行の集まり。色 = y の値', 50, 154, D.mode === 0 ? TEAL : VERM, 14);
  let perRow = G.length <= 32 ? G.length : Math.ceil(Math.sqrt(G.length * 2.2)), nRows = Math.ceil(G.length / perRow);
  let cw = Math.min(80, 740 / perRow), top = cw >= 60 ? 200 : 180, chh = Math.min(44, (500 / nRows - 8) / q), hov = null;
  for (let s = 0; s < G.length; s++) {
    let gx = 50 + (s % perRow) * cw, gy = top + Math.floor(s / perRow) * (q * chh + 8), g = G[s];
    if (cw >= 60) noteC('u=' + g.u + ' c=' + g.c, gx + cw / 2, gy - 12, DIMC, 12);
    if (mouseX >= gx && mouseX < gx + cw && mouseY >= gy && mouseY < gy + q * chh) hov = g;
    for (let t = 0; t < g.rows.length; t++) { let hueV = g.rows[t].y / (Q * q); noStroke(); fill(40 + 200 * hueV, 150 - 90 * Math.abs(hueV - 0.5), 200 - 160 * hueV); rect(gx + 1, gy + t * chh, cw - 2, chh - 1); if (cw >= 28 && chh >= 16) noteC('y=' + g.rows[t].y, gx + cw / 2, gy + t * chh + chh / 2, [255, 255, 255], Math.min(13, cw * 0.3)); }
    if (g.ys.size > 1) { stroke(...INK); strokeWeight(1); noFill(); rect(gx + 0.5, gy - 0.5, cw - 1, q * chh); }
  }
  let yb = top + nRows * (q * chh + 8) + 14;
  note(D.ranks[2] > D.ranks[1] ? 'どの柱にも ' + q + ' 色ある → (u, c) を知っていても y は ' + q + ' 通り → y を足すとランクが ' + q + ' 倍' : 'どの柱も 1 色 → (u, c) が y を決めている → y を足してもランクは増えない', 50, Math.min(yb, 690), D.ranks[2] > D.ranks[1] ? VERM : TEAL, 14);
  if (hov) note('この柱：u = ' + hov.u + '、c = ' + hov.c + '　行 (v, b) = ' + hov.rows.map((r) => '(' + r.v + ',' + r.b + ')').join(' ') + '　y = ' + [...hov.ys].join(', '), 50, 722, INK, 13);
  else note('マウスを柱に乗せると、その (u, c) に入っている行と y が見える', 50, 722, DIMC, 13);
  // 右：ランクの表
  let px = 850; panelBox(px - 20, 100, 430, 640);
  note('ラベルを足していくときのランク', px, 130, INK, 16);
  let labs = ['u', '(u, c)', '(u, c, y)'], bw = 110;
  for (let s = 0; s < 3; s++) {
    let x = px + s * 130; note(labs[s], x, 170, DIMC, 14); note(String(D.ranks[s]), x, 210, s === 2 ? VERM : INK, 30);
    if (s > 0) note('× ' + D.ranks[s] / D.ranks[s - 1], x - 46, 236, D.ranks[s] > D.ranks[s - 1] ? VERM : DIMC, 14);
  }
  note('式で書くと', px, 290, INK, 14);
  note('q^m = ' + Q + '　　q^(m+1) = ' + Q * q + '　　q^(m+2) = ' + Q * q * q, px, 316, DIMC, 13);
  note('2 通りの c をくらべる（C で切りかえ）', px, 366, INK, 15);
  for (let md = 0; md < 2; md++) {
    let T = md === D.mode ? D : buildTable(q, m, md), y = 400 + md * 34;
    note((md === D.mode ? '▶ ' : '   ') + (md === 0 ? 'c = v' : 'c = (v − b) mod q'), px, y, md === D.mode ? (md ? VERM : TEAL) : INK, 14); note(T.ranks.join('　→　'), px + 190, y, INK, 15);
  }
  note('c = v：c は y のいちばん上の桁そのもの。', px, 500, TEAL, 13); note('u と合わせると y が全部分かる。', px, 520, TEAL, 13);
  note('c = (v − b) mod q：b を知らないと v は分からない。', px, 552, VERM, 13); note('b = v − c と取れば、どの v もありうる。', px, 572, VERM, 13);
  note('【読み】Eto の解説による読み方では、この「q 倍」が、', px, 620, PLUM, 13); note('証明の中で「消えないこと」の役目をする量の原型。', px, 640, PLUM, 13);
  note('ここで数えているのは、ただの組の個数（【古典】）。', px, 672, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '5') case13 = Number(key) - 1;
  else if (key === 'c' || key === 'C') mode13 = 1 - mode13;
  else return false;
  data13 = buildTable(CASES13[case13][0], CASES13[case13][1], mode13);
  return false;
}

// やってみよう
// 1. C で c の作り方を切りかえよう。柱の色が 1 色になったり、q 色になったりする
// 2. 1〜5 で (q, m) を変えても、表の 3 つの数はいつも q^m、q^(m+1)、q^(m+1) か q^(m+2)
// 3. マウスを柱に乗せて、c = (v − b) mod q のとき、同じ柱に v = 0, 1, …, q − 1 が全部いることを確かめよう
// 4. ★ c の式を (v + b) mod q や (v·b) mod q に変えると（allRows の中）、ランクはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true;
  for (let [q, m] of [[3, 1], [5, 2]]) { let Q = q ** m, A = buildTable(q, m, 0).ranks, B = buildTable(q, m, 1).ranks; if (A.join() !== [Q, Q * q, Q * q].join() || B.join() !== [Q, Q * q, Q * q * q].join()) ok = false; }
  check('(q, m) = (3, 1), (5, 2)：総当たりで数えた組の個数が、表 q^m, q^(m+1), q^(m+1) / q^(m+2) と一致', ok);
  ok = true;
  for (let md = 0; md < 2; md++) { let rows = allRows(3, 1, md); for (let f of [['u'], ['u', 'c'], ['u', 'c', 'y']]) if (labelRank13(rows, f) !== countTuples(rows, f)) ok = false; }
  check('(3, 1)：ラベル行列を本当に作って消去法で数えたランク = 組の個数（6 通り）', ok);
  ok = true; let cases = 0;
  for (let [q, m] of [[3, 1], [2, 1], [2, 3]]) for (let md = 0; md < 2; md++) { let rows = allRows(q, m, md); for (let f of [['u'], ['u', 'c'], ['c'], ['u', 'v'], ['b']]) { let grows = countTuples(rows, f.concat(['y'])) > countTuples(rows, f); if (grows !== growsByPair(rows, f)) ok = false; cases++; } }
  check('y を足してランクが増える ⟺ 同じラベルで y がちがう 2 行がある（' + cases + ' 通りのラベルで、2 行ずつ総当たり）', ok && cases === 30);
  let D = buildTable(5, 2, 1), E = buildTable(5, 2, 0);
  check('(5, 2)：c = (v − b) mod q ではどの柱にも y が 5 種類、c = v ではどの柱も 1 種類', D.groups.every((g) => g.ys.size === 5) && E.groups.every((g) => g.ys.size === 1) && D.groups.length === 125);
  check('(u, v) は y と同じ情報：組 (u, v) の個数 = y の個数 = q^(m+1)（5 つの (q, m) すべて）', CASES13.every(([q, m]) => { let rows = allRows(q, m, 1); return countTuples(rows, ['u', 'v']) === q ** (m + 1) && countTuples(rows, ['y']) === q ** (m + 1) && countTuples(rows, ['u', 'v', 'y']) === q ** (m + 1); }));
  check('行の数は q^(m+2)：(3, 1) で 27、(5, 2) で 625', allRows(3, 1, 0).length === 27 && allRows(5, 2, 1).length === 625);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
