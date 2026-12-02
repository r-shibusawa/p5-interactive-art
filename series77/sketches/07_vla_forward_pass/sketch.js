// ============================================
// 07 小さな VLA を動かす ─ 机を 4 × 4 のマスにした世界。画像の 16 パッチ（= 16 マス）・指示の単語・腕の状態・「行動」トークンを 1 列に並べ、
// 注意の層を 2 つ通す。1 層目：行動トークンが単語と状態を読む。2 層目：行動トークンのクエリと各パッチのキーの内積 = 「どのマスへ手を動かすか」
// の 16 個の行動トークンの点数（ソフトマックスで確率）。着いたら、つかむ / はなす は自動。お手本をまねて全部の重みを手書きの逆伝播で学習する
// （行動トークンの行だけを計算する、うんと小さなおもちゃ版。本物の VLA は、ずっと多くの層を重ねた大きな Transformer）
// 1 2 3 ブロックの色（赤・緑・黄）/ ← → 箱の色（青・紫）/ スペース もう一度 / R 別の場面 / T 学習をやり直す
// ============================================

const DM = 16;                  // ★ トークンのベクトルの長さ
const N_EP7 = 400;              // ★ お手本の数
const LR7 = 0.003, BATCH7 = 16, STEPS7 = 2;   // ★ 学習率・ミニバッチ・1 コマに学習する回数
const MOVE_FR = 14;             // ★ 1 マス動くのにかけるコマ数
let data7 = [], m7 = null, it7 = 0, loss7 = [], acc7 = [], gw = null, gwStart = null, colSel7 = 0, boxSel7 = 0, sceneSeed7 = 70;
let anim = null, decisions = 0, fwdView = null, pause7 = 0, PPOS = null, WPOS = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  makePos();
  selfTest();
  buildData7(7); initModel7(3); newGrid(70);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makePos() {                     // 位置の情報（固定）：パッチは (列, 行) のサイン・コサイン、単語は順番
  PPOS = new Float64Array(16 * DM); WPOS = new Float64Array(12 * DM);
  for (let p = 0; p < 16; p++) { let a = posEnc(p % 4, DM / 2), b = posEnc(Math.floor(p / 4), DM / 2); for (let t = 0; t < DM / 2; t++) { PPOS[p * DM + t] = a[t]; PPOS[p * DM + DM / 2 + t] = b[t]; } }
  for (let w = 0; w < 12; w++) WPOS.set(posEnc(w, DM), w * DM);
}
// ---- マスの世界：マス番号 = 行 × 4 + 列（行 0 が奥）。ブロック 3 個・箱 2 個は別々のマス
function gridRand() { let c = shuffleArr([...Array(16).keys()]); return { blocks: [0, 1, 2].map((k, i) => ({ col: k, cell: c[i], inBox: -1 })), boxes: [3, 4].map((k, i) => ({ col: k, cell: c[3 + i] })), ee: c[5], held: -1 }; }
function gridCopy(w) { return { blocks: w.blocks.map((b) => Object.assign({}, b)), boxes: w.boxes.map((b) => Object.assign({}, b)), ee: w.ee, held: w.held }; }
function gridTarget(w, bi, xi) { return w.held === bi ? w.boxes[xi].cell : w.blocks[bi].cell; }   // お手本の答え：次に手を動かすマス
function gridArrive(w, cell) {           // マスへ着いた：持っていなければ そこのブロックをつかむ、持っていれば はなす（箱のマスなら箱に入る）
  w.ee = cell; if (w.held >= 0) { w.blocks[w.held].cell = cell; let b = w.blocks[w.held]; w.held = -1; for (let k = 0; k < 2; k++) if (w.boxes[k].cell === cell) b.inBox = k; return; }
  for (let i = 0; i < 3; i++) if (w.blocks[i].cell === cell && w.blocks[i].inBox < 0) { w.held = i; return; }
}
function gridRender(w) {                 // 16 × 16 の画像：マス = 4 × 4 画素。箱 = 枠、ブロック = まん中の 2 × 2、手先 = 4 すみの黒
  let img = new Float64Array(768); for (let p = 0; p < 256; p++) for (let c = 0; c < 3; c++) img[p * 3 + c] = TABLE_RGB[c] / 255;
  let put = (x, y, rgb) => { for (let c = 0; c < 3; c++) img[(y * 16 + x) * 3 + c] = rgb[c] / 255; };
  for (let x of w.boxes) { let cx = (x.cell % 4) * 4, cy = Math.floor(x.cell / 4) * 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i === 0 || j === 0 || i === 3 || j === 3) put(cx + i, cy + j, COLRGB[x.col]); }
  for (let b of w.blocks) { let cx = (b.cell % 4) * 4, cy = Math.floor(b.cell / 4) * 4; for (let i = 1; i < 3; i++) for (let j = 1; j < 3; j++) put(cx + i, cy + j, COLRGB[b.col]); }
  let cx = (w.ee % 4) * 4, cy = Math.floor(w.ee / 4) * 4; put(cx, cy, INK); put(cx + 3, cy, INK); put(cx, cy + 3, INK); put(cx + 3, cy + 3, INK);
  return img;
}
function instr7(bi, xi) { return COLNAME[bi] + 'ブロックを' + COLNAME[3 + xi] + '箱に入れて'; }
function sample7(w, ids) { return { img: gridRender(w), ids, st: [w.held >= 0 ? 1 : 0, (w.ee % 4) / 3 - 0.5, Math.floor(w.ee / 4) / 3 - 0.5] }; }
function buildData7(sd) {                // お手本：手先は 1 マスずつ動き、各時刻に「次に行くマス」を答えとして記録
  seedRng(sd); data7 = [];
  for (let e = 0; e < N_EP7; e++) {
    let w = gridRand(), bi = rndInt(3), xi = rndInt(2), ids = toIds(instr7(bi, xi));
    for (let t = 0; t < 20 && w.blocks[bi].inBox !== xi; t++) {
      let tg = gridTarget(w, bi, xi), s = sample7(w, ids); s.y = tg; data7.push(s);
      if (w.ee === tg) gridArrive(w, tg); else { let ex = w.ee % 4, ey = Math.floor(w.ee / 4), tx = tg % 4, ty = Math.floor(tg / 4); if (rnd() < 0.5 && ex !== tx) ex += Math.sign(tx - ex); else if (ey !== ty) ey += Math.sign(ty - ey); else ex += Math.sign(tx - ex); w.ee = ey * 4 + ex; if (w.held >= 0) w.blocks[w.held].cell = w.ee; }
    }
  }
}
function initModel7(sd) {
  seedRng(sd); let r = 1 / Math.sqrt(DM);
  m7 = { Wp: randArr(48 * DM, 1 / Math.sqrt(48)), bp: new Float64Array(DM), E: randArr(VOCAB.length * DM, 0.5), Ws: randArr(3 * DM, 0.5), eAct: randArr(DM, 0.5),
    Wq1: randArr(DM * DM, r), Wk1: randArr(DM * DM, r), Wv1: randArr(DM * DM, r), Wq2: randArr(DM * DM, r), Wk2: randArr(DM * DM, r) };
  m7.opt = optNew([m7.Wp, m7.bp, m7.E, m7.Ws, m7.eAct, m7.Wq1, m7.Wk1, m7.Wv1, m7.Wq2, m7.Wk2]); it7 = 0; loss7 = []; acc7 = [];
}
function fwd7(m, s) {                    // 前向き：トークンの列 X → 1 層目（行動トークンの行だけ）→ 2 層目のクエリ・キー → 16 マスの確率
  let pat = cutPatches(s.img, 4), nw = s.ids.length, n = 16 + nw + 2, X = new Float64Array(n * DM);
  for (let p = 0; p < 16; p++) for (let t = 0; t < DM; t++) { let z = m.bp[t] + PPOS[p * DM + t]; for (let k = 0; k < 48; k++) z += (pat[p][k] - TABLE_RGB[k % 3] / 255) * m.Wp[k * DM + t]; X[p * DM + t] = z; }
  for (let w = 0; w < nw; w++) for (let t = 0; t < DM; t++) X[(16 + w) * DM + t] = m.E[s.ids[w] * DM + t] + WPOS[w * DM + t];
  for (let t = 0; t < DM; t++) { let z = 0; for (let k = 0; k < 3; k++) z += s.st[k] * m.Ws[k * DM + t]; X[(16 + nw) * DM + t] = z; X[(n - 1) * DM + t] = m.eAct[t]; }
  let c1 = attnFwd(X, n, DM, m.Wq1, m.Wk1, m.Wv1, false, [n - 1]), X1 = Float64Array.from(X); X1.set(c1.Y, (n - 1) * DM);
  let q = new Float64Array(DM), K = new Float64Array(16 * DM), lg = new Float64Array(16);
  for (let t = 0; t < DM; t++) { let z = 0; for (let u = 0; u < DM; u++) z += X1[(n - 1) * DM + u] * m.Wq2[u * DM + t]; q[t] = z; }
  for (let k = 0; k < 16; k++) { let z2 = 0; for (let t = 0; t < DM; t++) { let z = 0; for (let u = 0; u < DM; u++) z += X1[k * DM + u] * m.Wk2[u * DM + t]; K[k * DM + t] = z; z2 += q[t] * z; } lg[k] = z2 / Math.sqrt(DM); }
  return { pat, n, nw, c1, X1, q, K, p: softmaxOf(lg) };
}
function bwd7(m, s, f, sc) {             // 逆伝播：交差エントロピー −log p[答え] の勾配を m.opt.G に足す
  let [gWp, gbp, gE, gWs, geAct, gWq1, gWk1, gWv1, gWq2, gWk2] = m.opt.G, n = f.n, nw = f.nw, dX1 = new Float64Array(n * DM), dq = new Float64Array(DM);
  for (let k = 0; k < 16; k++) { let g = (f.p[k] - (k === s.y ? 1 : 0)) * sc / Math.sqrt(DM);
    for (let t = 0; t < DM; t++) { dq[t] += g * f.K[k * DM + t]; let dk = g * f.q[t]; for (let u = 0; u < DM; u++) { gWk2[u * DM + t] += f.X1[k * DM + u] * dk; dX1[k * DM + u] += m.Wk2[u * DM + t] * dk; } } }
  for (let t = 0; t < DM; t++) for (let u = 0; u < DM; u++) { gWq2[u * DM + t] += f.X1[(n - 1) * DM + u] * dq[t]; dX1[(n - 1) * DM + u] += m.Wq2[u * DM + t] * dq[t]; }
  let dX = attnBwd(f.c1, dX1.slice((n - 1) * DM), gWq1, gWk1, gWv1);
  for (let i = 0; i < (n - 1) * DM; i++) dX[i] += dX1[i];             // 1 層目で変わらない行は、そのまま通る
  for (let p = 0; p < 16; p++) for (let t = 0; t < DM; t++) { let g = dX[p * DM + t]; if (!g) continue; gbp[t] += g; for (let k = 0; k < 48; k++) gWp[k * DM + t] += (f.pat[p][k] - TABLE_RGB[k % 3] / 255) * g; }
  for (let w = 0; w < nw; w++) for (let t = 0; t < DM; t++) gE[s.ids[w] * DM + t] += dX[(16 + w) * DM + t];
  for (let t = 0; t < DM; t++) { for (let k = 0; k < 3; k++) gWs[k * DM + t] += s.st[k] * dX[(16 + nw) * DM + t]; geAct[t] += dX[(n - 1) * DM + t]; }
}
function loss7Of(m, set) { let L = 0; for (let s of set) L -= Math.log(fwd7(m, s).p[s.y] + 1e-12); return L / set.length; }
function train7(m, sd) { seedRng(sd); optZero(m.opt); let L = 0; for (let b = 0; b < BATCH7; b++) { let s = data7[rndInt(data7.length)], f = fwd7(m, s); L -= Math.log(f.p[s.y] + 1e-12); bwd7(m, s, f, 1); } optStep(m.opt, LR7, BATCH7); return L / BATCH7; }
function newGrid(sd) { sceneSeed7 = sd; seedRng(sd); gwStart = gridRand(); restart7(); }
function restart7() { gw = gridCopy(gwStart); anim = null; decisions = 0; pause7 = 0; fwdView = fwd7(m7, sample7(gw, toIds(instr7(colSel7, boxSel7)))); }

function draw() {
  whiteboard();
  hudTitle('小さな VLA を動かす：画像・指示・腕の状態 → 注意 2 層 → 「どのマスへ動くか」の行動トークン', '1 2 3 ブロックの色　← → 箱の色（青・紫）　スペース もう一度　R 別の場面　T 学習をやり直す　（うんと小さなおもちゃ版：行動トークンの行だけを計算）');
  if (it7 < 6000) for (let k = 0; k < STEPS7; k++) { let L = train7(m7, 500 + it7); it7++; if (it7 % 10 === 0) loss7.push(L); if (it7 % 50 === 0) { let ok = 0; for (let j = 0; j < 100; j++) { let s = data7[(j * 37) % data7.length]; ok += argMax(fwd7(m7, s).p) === s.y ? 1 : 0; } acc7.push(ok / 100); } }
  // ---- その場で動かす：着いたら次を決める
  let bi = colSel7, xi = boxSel7, ids = toIds(instr7(bi, xi)), done = gw.blocks[bi].inBox === xi;
  if (!anim && !done && decisions < 8) { fwdView = fwd7(m7, sample7(gw, ids)); anim = { from: gw.ee, to: argMax(fwdView.p), f: 0 }; decisions++; }
  if (anim) { anim.f++; let dist = Math.abs(anim.from % 4 - anim.to % 4) + Math.abs(Math.floor(anim.from / 4) - Math.floor(anim.to / 4)); if (anim.f >= Math.max(1, dist) * MOVE_FR) { gridArrive(gw, anim.to); anim = null; } }
  if ((done || decisions >= 8) && !anim && ++pause7 > 100) restart7();
  // ---- 左：机（マス）と 2 層目の注意（= 行動の確率）
  let ox = 30, oy = 130, cs = 96;
  drawPix(imgToP5Cached(), ox, oy, 4 * cs);
  if (anim) { let t = anim.f / (Math.max(1, Math.abs(anim.from % 4 - anim.to % 4) + Math.abs(Math.floor(anim.from / 4) - Math.floor(anim.to / 4))) * MOVE_FR), fx = lerpN(anim.from % 4, anim.to % 4, t), fy = lerpN(Math.floor(anim.from / 4), Math.floor(anim.to / 4), t);
    stroke(...MORNG); strokeWeight(4); noFill(); rect(ox + fx * cs + 4, oy + fy * cs + 4, cs - 8, cs - 8, 6); }
  for (let k = 0; k < 16; k++) { let p = fwdView.p[k]; if (p > 0.02) { noStroke(); fill(...MBLUE, 40 + 200 * p); rect(ox + (k % 4) * cs + cs - 34, oy + Math.floor(k / 4) * cs + 4, 30, 18, 3); fill(255); textSize(11); textAlign(CENTER, CENTER); text(fmtN(p, 2), ox + (k % 4) * cs + cs - 19, oy + Math.floor(k / 4) * cs + 13); } }
  note('指示：「' + instr7(bi, xi) + '」', ox, 112, INK, 17);
  note(done ? '成功！（' + decisions + ' 回の決定）' : decisions >= 8 ? '8 回で終わらず' : '決定 ' + decisions + ' 回目：青い数 = 2 層目の注意 = どのマスへ動くかの確率', ox, oy + 4 * cs + 24, done ? MGREEN : INK, 14);
  note('着いたマスで：持っていなければ つかむ、持っていれば はなす（自動）', ox, oy + 4 * cs + 46, DIMC, 13);
  // ---- まん中：1 層目の注意（行動トークンが何を読んだか）
  let mx = 470, my = 120, a1 = fwdView.c1.A[0], nw = fwdView.nw;
  note('1 層目：行動トークンが読んだもの（合計 1）', mx, my, INK, 15);
  note('パッチ 16 枚', mx, my + 26, MBLUE, 13);
  for (let k = 0; k < 16; k++) { noStroke(); fill(...heatCol(a1[k] * 4)); rect(mx + (k % 4) * 36, my + 34 + Math.floor(k / 4) * 36, 34, 34, 3); fill(...INK); textSize(10); textAlign(CENTER, CENTER); text(fmtN(a1[k], 2), mx + (k % 4) * 36 + 17, my + 51 + Math.floor(k / 4) * 36); }
  let lbl = ids.map((i) => VOCAB[i]).concat(['状態', '行動']);
  for (let j = 0; j < nw + 2; j++) { let a = a1[16 + j], y = my + 200 + j * 24; note(lbl[j], mx, y + 13, j < nw ? MRED : j === nw ? MGREEN : MORNG, 13); noStroke(); fill(...heatCol(a * 4)); rect(mx + 80, y, 200 * clampv(a * 2, 0, 1) + 2, 18, 3); note(fmtN(a, 3), mx + 290, y + 13, DIMC, 12); }
  note('2 層目のクエリ = この読んだ結果から作る', mx, my + 230 + (nw + 2) * 24, DIMC, 13);
  // ---- 右：学習
  let rx = 860;
  lossPlot({ x: rx + 40, y: 130, w: 360, h: 140 }, loss7, MBLUE, '交差エントロピー（10 回ごと、対数）');
  let g = { x: rx + 40, y: 340, w: 360, h: 140, x0: 0, x1: Math.max(10, acc7.length), y0: 0, y1: 1 };
  plotAxes(g, '学習（50 回ごと）', 'お手本と同じマスを選んだ割合', [0, g.x1], [0, 0.5, 1]); drawCurve(g, acc7, MGREEN, 2);
  note('学習 ' + it7 + ' 回（お手本 ' + N_EP7 + ' 回ぶん、' + data7.length + ' 組）', rx + 40, 530, INK, 14);
  note('学習が進むと、2 層目は指示の色のマスに集中する', rx + 40, 556, DIMC, 13);
  note('（持っていないとき = ブロック、持っているとき = 箱）', rx + 40, 576, DIMC, 13);
  drawSelfTest();
}
let p5Cache = null, p5Key = '';
function imgToP5Cached() { let key2 = JSON.stringify([gw.ee, gw.held, gw.blocks.map((b) => b.cell)]); if (key2 !== p5Key) { p5Cache = imgToP5(gridRender(gw)); p5Key = key2; } return p5Cache; }
function lerpN(a, b, t) { t = clampv(t, 0, 1); return a + (b - a) * t; }
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { colSel7 = +key - 1; restart7(); }
  if (key === LEFT_ARROW) { boxSel7 = 0; restart7(); }
  if (key === RIGHT_ARROW) { boxSel7 = 1; restart7(); }
  if (key === ' ') restart7();
  if (key === 'r' || key === 'R') newGrid(sceneSeed7 + 1);
  if (key === 't' || key === 'T') { initModel7(3 + frameCount); restart7(); }
  return false;
}

// やってみよう
// 1. 学習の最初（数秒）と 10 秒後で、左の青い数（どのマスへ動くか）はどう変わる？
// 2. 1 層目の注意は、色の単語・「状態」のどれを多く読んでいる？ ブロックを持つと変わる？
// 3. DM を 8 にすると学習はどうなる？ 32 にすると？
// 4. 指示の文を「赤いのを青へ」のように変えると？（学習で見ていない言い方。13 で調べる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  makePos(); seedRng(70); let w = gridRand(), ok = true;
  for (let b = 0; b < 3; b++) for (let x = 0; x < 2; x++) { let v = gridCopy(w); for (let k = 0; k < 2; k++) gridArrive(v, gridTarget(v, b, x)); if (v.blocks[b].inBox !== x) ok = false; }
  check('お手本の答え（次のマス）に 2 回動けば、6 つの指示が全部できる', ok);
  buildData7(7); let small = data7.slice(0, 3); initModel7(3);
  let s0 = small[0], f = fwd7(m7, s0);
  check('トークンの数 = パッチ 16 + 単語 + 状態 + 行動、行動の確率は 16 マスで合計 1', f.n === 16 + s0.ids.length + 2 && f.p.length === 16 && near(sumOf(f.p), 1, 1e-12) && near(sumOf(f.c1.A[0]), 1, 1e-12));
  let worst = optGradCheck(m7.opt, () => loss7Of(m7, small), () => { for (let s of small) bwd7(m7, s, fwd7(m7, s), 1 / small.length); });
  check('全部の重み（パッチ・単語・状態・2 つの注意の層）の勾配 = 中心差分（相対誤差 < 1e-4）', worst < 1e-4);
  let fixed = data7.slice(0, 64), L0 = loss7Of(m7, fixed); for (let k = 0; k < 40; k++) train7(m7, 90 + k);
  check('40 回の学習で、決まった 64 組の交差エントロピーが下がる', loss7Of(m7, fixed) < L0);
  check('お手本の答えは、いつも 16 マスのどれか', data7.every((s) => s.y >= 0 && s.y < 16 && Number.isInteger(s.y)));
  data7 = []; m7 = null;
  reportSelfTest();
}

// ==================================================
// ここから下は「VLA の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（研究室のホワイトボード：白い板、黒っぽいマーカー、青・赤・緑のマーカー）
const BG = [250, 250, 246];              // 背景（ホワイトボード）
const INK = [38, 42, 50];                // 文字（黒っぽいマーカー）
const MBLUE = [30, 86, 196], MRED = [210, 52, 44], MGREEN = [46, 160, 86], MORNG = [226, 128, 24], MPURP = [126, 70, 176];
const DIMC = [112, 118, 128], PANEL = [240, 242, 246], LINEC = [196, 202, 212], GRIDC = [236, 239, 244];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function whiteboard() {                 // ホワイトボードの薄い方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function heatCol(v) {                   // 0〜1 → 白 → 青（注意の重みの色）
  v = clampv(v, 0, 1); return [250 - 220 * v, 250 - 164 * v, 246 - 50 * v];
}
function divCol(v) {                    // −1〜1 → 赤 ・ 白 ・ 青（符号のある数）
  v = clampv(v, -1, 1); return v >= 0 ? [250 - 220 * v, 250 - 164 * v, 246 - 50 * v] : [250 + 40 * v, 250 + 198 * v, 246 + 202 * v];
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな語彙（この教材のために作った 32 語）。番号 = 配列の位置
const VOCAB = ['<始>', '<?>', '<終>',
  '赤い', '緑の', '黄色い', '青い', '紫の',                   // 色（ブロックは赤・緑・黄、箱は青・紫）
  'ブロック', '箱', 'もの', '机', '全部',                      // もの
  '左', '右', 'まん中',                                         // 場所
  'を', 'に', 'へ', 'の', 'と', '、', '。',                    // つなぎ
  'つかんで', '入れて', '置いて', '押して', '運んで', '片づけて', // 動き
  'まず', '次に', 'それから'];                                   // 順番
const UNK_ID = 1;
function wordId(w) { let i = VOCAB.indexOf(w); return i < 0 ? UNK_ID : i; }
function toIds(s) {                    // 文 → 番号の列（いちばん長く一致する語から取る「最長一致」）。知らない文字は <?> 1 つにまとめる
  let out = [], i = 0, unk = false;
  while (i < s.length) {
    if (s[i] === ' ') { i++; continue; }
    let best = -1, bl = 0;
    for (let k = 3; k < VOCAB.length; k++) { let w = VOCAB[k]; if (w.length > bl && s.startsWith(w, i)) { best = k; bl = w.length; } }
    if (best < 0) { if (!unk) out.push(UNK_ID); unk = true; i++; } else { out.push(best); unk = false; i += bl; }
  }
  return out;
}
function fromIds(ids) { return ids.map((k) => VOCAB[k] === undefined ? '<?>' : VOCAB[k]).join(''); }
const COLNAME = ['赤い', '緑の', '黄色い', '青い', '紫の'];            // 色の番号 0〜4（0〜2 = ブロック、3・4 = 箱）
const COLRGB = [[214, 52, 44], [52, 164, 80], [236, 196, 36], [40, 92, 214], [140, 70, 184]];
const TABLE_RGB = [226, 210, 180];       // 机の色
// ---- 16 × 16 の机の画像を作る。物 = { kind: 0 ブロック（3 × 3 の四角）/ 1 箱（5 × 5 の枠）/ 2 手先, col, x, y }。x, y は 0〜1（y は奥が 1）
const IMG = 16;
function pxOf(x) { return clampv(Math.round(x * (IMG - 1)), 0, IMG - 1); }
function pyOf(y) { return clampv(Math.round((1 - y) * (IMG - 1)), 0, IMG - 1); }
function renderScene(items) {          // 戻り値：Float64Array(16 × 16 × 3)、値は 0〜1。番号 = (行 × 16 + 列) × 3 + 色
  let img = new Float64Array(IMG * IMG * 3);
  for (let p = 0; p < IMG * IMG; p++) for (let c = 0; c < 3; c++) img[p * 3 + c] = TABLE_RGB[c] / 255;
  let put = (px, py, rgb) => { if (px < 0 || py < 0 || px >= IMG || py >= IMG) return; for (let c = 0; c < 3; c++) img[(py * IMG + px) * 3 + c] = rgb[c] / 255; };
  for (let pass = 0; pass < 3; pass++) for (let it of items) {      // 箱 → ブロック → 手先 の順に上書き
    if (it.kind !== [1, 0, 2][pass]) continue;
    let cx = pxOf(it.x), cy = pyOf(it.y);
    if (it.kind === 1) { for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (Math.abs(dx) === 2 || Math.abs(dy) === 2) put(cx + dx, cy + dy, COLRGB[it.col]); }
    else if (it.kind === 0) { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) put(cx + dx, cy + dy, COLRGB[it.col]); }
    else { put(cx - 1, cy - 1, INK); put(cx + 1, cy - 1, INK); put(cx - 1, cy + 1, INK); put(cx + 1, cy + 1, INK); }
  }
  return img;
}
function imgToP5(img, n) {             // 画像（0〜1 の配列）→ p5 の画像（描くたびに作らず、変わったときだけ作る）
  n = n || IMG; let g = createImage(n, n); g.loadPixels();
  for (let p = 0; p < n * n; p++) { for (let c = 0; c < 3; c++) g.pixels[p * 4 + c] = clampv(img[p * 3 + c], 0, 1) * 255; g.pixels[p * 4 + 3] = 255; }
  g.updatePixels(); return g;
}
function drawPix(g, x, y, w) { noSmooth(); image(g, x, y, w, w); smooth(); stroke(...LINEC); strokeWeight(1); noFill(); rect(x, y, w, w); }
function cutPatches(img, ps) {         // 画像を ps × ps のパッチに切る。パッチ k = (行 r, 列 c) の中身を 1 列に並べたベクトル（長さ ps·ps·3）
  let n = IMG / ps, out = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let v = new Float64Array(ps * ps * 3), q = 0;
    for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) for (let ch = 0; ch < 3; ch++) v[q++] = img[((r * ps + y) * IMG + c * ps + x) * 3 + ch];
    out.push(v);
  }
  return out;
}
function posEnc(pos, d) {               // サイン・コサインの位置の情報（Transformer と同じ形の式）。長さ d
  let v = new Float64Array(d);
  for (let i = 0; i < d; i += 2) { let f = Math.pow(100, -i / d); v[i] = Math.sin(pos * f); if (i + 1 < d) v[i + 1] = Math.cos(pos * f); }
  return v;
}
// ---- いろいろな形のパラメータ（Float64Array の並び）をまとめて Adam で動かす道具
function optNew(params) { return { P: params, G: params.map((p) => new Float64Array(p.length)), M: params.map((p) => new Float64Array(p.length)), V: params.map((p) => new Float64Array(p.length)), t: 0 }; }
function optZero(o) { for (let g of o.G) g.fill(0); }
function optStep(o, lr, nb) {
  o.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, o.t), c2 = 1 - Math.pow(b2, o.t);
  for (let k = 0; k < o.P.length; k++) { let P = o.P[k], G = o.G[k], M = o.M[k], V = o.V[k];
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); } }
}
function randArr(n, sc) { let a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = randn() * sc; return a; }
function optGradCheck(o, lossFn, gradFn) {  // gradFn() が o.G に勾配を入れる。lossFn() と中心差分でくらべ、相対誤差の最大を返す
  optZero(o); gradFn(); let worst = 0, h = 1e-5;
  for (let k = 0; k < o.P.length; k++) { let P = o.P[k], G = o.G[k];
    for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 6))) {
      let keep = P[i]; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
      let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-7, Math.abs(fd) + Math.abs(G[i])));
    } }
  optZero(o); return worst;
}
// ---- 注意（アテンション）の道具。行列は Float64Array に行ごとに並べる（n 行 × d 列なら [i * d + j]）
function softmaxOf(v) {                 // ソフトマックス：exp(v − 最大) / 合計（いちばん大きい値を引いておくとあふれない）。−Infinity は重み 0
  let m = -Infinity; for (let x of v) if (x > m) m = x;
  let out = new Float64Array(v.length), s = 0;
  for (let i = 0; i < v.length; i++) { out[i] = v[i] === -Infinity ? 0 : Math.exp(v[i] - m); s += out[i]; }
  for (let i = 0; i < v.length; i++) out[i] /= s || 1;
  return out;
}
function matMul(A, B, n, k, m) {        // (n × k) · (k × m)
  let C = new Float64Array(n * m);
  for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { let a = A[i * k + t]; if (a === 0) continue; for (let j = 0; j < m; j++) C[i * m + j] += a * B[t * m + j]; }
  return C;
}
function attnFwd(X, n, d, Wq, Wk, Wv, causal, rows) {   // 1 つの頭の注意：Q = XWq, K = XWk, V = XWv, A = softmax(QKᵀ/√d)（causal なら未来に −∞）, Y = X + AV
  rows = rows || [...Array(n).keys()];                    // rows = 計算する行（クエリ）。全部でなくてもよい
  let Q = matMul(X, Wq, n, d, d), K = matMul(X, Wk, n, d, d), V = matMul(X, Wv, n, d, d), sc = 1 / Math.sqrt(d);
  let A = [], Y = new Float64Array(rows.length * d);
  rows.forEach((i, r) => {
    let s = new Float64Array(n);
    for (let j = 0; j < n; j++) { if (causal && j > i) { s[j] = -Infinity; continue; } let z = 0; for (let t = 0; t < d; t++) z += Q[i * d + t] * K[j * d + t]; s[j] = z * sc; }
    let a = softmaxOf(s); A.push(a);
    for (let t = 0; t < d; t++) { let z = X[i * d + t]; for (let j = 0; j < n; j++) z += a[j] * V[j * d + t]; Y[r * d + t] = z; }
  });
  return { X, n, d, Q, K, V, A, Y, rows, Wq, Wk, Wv };
}
function attnBwd(c, dY, gWq, gWk, gWv) {  // 逆伝播：dY（rows × d）から、重みの勾配を足し込み、dX（n × d）を返す
  let { X, n, d, Q, K, V, A, rows } = c, sc = 1 / Math.sqrt(d);
  let dQ = new Float64Array(n * d), dK = new Float64Array(n * d), dV = new Float64Array(n * d), dX = new Float64Array(n * d);
  rows.forEach((i, r) => {
    let a = A[r], dA = new Float64Array(n), dot = 0;
    for (let t = 0; t < d; t++) dX[i * d + t] += dY[r * d + t];                     // 足し算の近道（残差）
    for (let j = 0; j < n; j++) { if (a[j] === 0) continue; let z = 0; for (let t = 0; t < d; t++) { z += dY[r * d + t] * V[j * d + t]; dV[j * d + t] += a[j] * dY[r * d + t]; } dA[j] = z; dot += a[j] * z; }
    for (let j = 0; j < n; j++) { if (a[j] === 0) continue; let ds = a[j] * (dA[j] - dot) * sc;   // ソフトマックスの微分
      for (let t = 0; t < d; t++) { dQ[i * d + t] += ds * K[j * d + t]; dK[j * d + t] += ds * Q[i * d + t]; } }
  });
  for (let [dM, W, gW] of [[dQ, c.Wq, gWq], [dK, c.Wk, gWk], [dV, c.Wv, gWv]])
    for (let i = 0; i < n; i++) for (let t = 0; t < d; t++) { let g = dM[i * d + t]; if (g === 0) continue; for (let s = 0; s < d; s++) { gW[s * d + t] += X[i * d + s] * g; dX[i * d + s] += W[s * d + t] * g; } }
  return dX;
}
function layerNormOf(v) {               // レイヤー正規化：平均 0・分散 1 にそろえる（学習する倍率とずらしは省略）
  let m = meanOf(v), s = 0; for (let x of v) s += (x - m) ** 2; s = Math.sqrt(s / v.length + 1e-5);
  return Float64Array.from(v, (x) => (x - m) / s);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function lossPlot(g, hist, col, label) { // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', label || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
