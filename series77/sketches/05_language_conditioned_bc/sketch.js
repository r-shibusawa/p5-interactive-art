// ============================================
// 05 言葉で指示する方策 ─ 「赤いブロックを左の箱へ」のような指示を入力に加えた行動クローニング（お手本の (状態, 指示, 行動) をまねる）。
// 1 つの方策が、指示を変えると別のブロックを別の箱へ運ぶ。言葉の入れ方を 2 通りくらべる：
// 青 = FiLM（言葉のベクトルで、特徴に掛け算と足し算をする）、灰 = 言葉の袋を状態の横につなげるだけ。同じデータ・同じ回数で学ぶ
// （行動クローニングそのもの・ずれがたまる問題はシリーズ 74）
// 1 2 3 ブロックの色（赤・緑・黄）/ ← → 箱（左・右）/ B 動かす方策 FiLM ⇔ つなげるだけ / スペース もう一度 / R 別の場面 / T 学習をやり直す
// ============================================

const N_DEMO = 200;             // ★ お手本の数（場面と指示はランダム）
const HID5 = 32;                // ★ 隠れ層の幅（2 層）
const LR5 = 0.006;              // ★ 学習率（Adam）
const FILM_PER_FRAME = 6, CAT_PER_FRAME = 6;   // ★ 1 コマに学習する回数（FiLM・つなげるだけ。同じ回数にしてくらべる）
const EVAL_EVERY = 400, N_EVAL = 30;           // ★ 何回ごとに、何個の新しい場面で成功率を測るか
let demos = [], film5 = null, cat5 = null, xsC = [], ysC = [], it5 = 0, itC = 0, lossF = [], lossC = [], succF = [], succC = [], evalQ = null;
let demoW = null, runW = null, trail = [], colSel = 0, sideSel = 0, useFilm = true, sceneSeed5 = 50, doneT = 0, lastOut = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buildData(5); initNets(9); newDemoScene(50);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function buildData(sd) {                // お手本を集める（スクリプトの専門家が運ぶ）
  seedRng(sd); demos = [];
  for (let e = 0; e < N_DEMO; e++) { let w = worldRand(3, 2), ci = rndInt(3), side = rndInt(2); collectDemo(w, blockOf(w, ci), sideBox(w, side), bagOfWords(toIds(instrText(ci, side))), demos); }
  xsC = demos.map((d) => d.x.concat(Array.from(d.l))); ysC = demos.map((d) => d.y);
}
function initNets(sd) { seedRng(sd); film5 = filmNew(VOCAB.length, HID5); cat5 = mlpNew([POL_NX + VOCAB.length, HID5, HID5, 3]); it5 = 0; itC = 0; lossF = []; lossC = []; succF = []; succC = []; evalQ = null; }
function newDemoScene(sd) { sceneSeed5 = sd; seedRng(sd); demoW = worldRand(3, 2); restart(); }
function restart() { runW = worldCopy(demoW); trail = []; doneT = 0; }
function catAct(net, w, l) { let o = mlpOut(net, polFeat(w).concat(Array.from(l))); return { a: outToAct(w, o), o }; }   // 行動への直し方は FiLM と同じ
function runEpisode(kind, sd) {         // 新しい場面で 1 回ためす（成功なら 1）
  rngPush(sd); let w = worldRand(3, 2), ci = rndInt(3), side = rndInt(2); rngPop();
  let bi = blockOf(w, ci), xi = sideBox(w, side), l = bagOfWords(toIds(instrText(ci, side)));
  for (let t = 0; t < 150; t++) { worldStep(w, kind === 0 ? polAct(film5, w, l) : catAct(cat5, w, l).a); if (w.blocks[bi].inBox === xi) return 1; }
  return 0;
}
function trainFrame() {
  for (let k = 0; k < FILM_PER_FRAME; k++) { seedRng(10000 + it5); let idx = []; for (let b = 0; b < 32; b++) idx.push(rndInt(demos.length)); filmTrain(film5, demos, idx, LR5); it5++; if (it5 % 50 === 0) lossF.push(filmLoss(film5, demos, idx)); }
  for (let k = 0; k < CAT_PER_FRAME; k++) { seedRng(20000 + itC); let idx = []; for (let b = 0; b < 32; b++) idx.push(rndInt(xsC.length)); mlpTrain(cat5, xsC, ysC, idx, LR5); itC++; }
  if (!evalQ && it5 % EVAL_EVERY < FILM_PER_FRAME) evalQ = { k: 0, f: 0, c: 0 };
  if (evalQ) { for (let q = 0; q < 2 && evalQ.k < N_EVAL; q++, evalQ.k++) { evalQ.f += runEpisode(0, 7000 + evalQ.k); evalQ.c += runEpisode(1, 7000 + evalQ.k); }
    if (evalQ.k >= N_EVAL) { succF.push([it5, evalQ.f / N_EVAL]); succC.push([it5, evalQ.c / N_EVAL]); evalQ = null; } }
}

function draw() {
  whiteboard();
  hudTitle('言葉で指示する方策：同じ場面でも、指示を変えると動きが変わる', '1 2 3 ブロックの色　← → 箱（左・右）　B 動かす方策 FiLM ⇔ つなげるだけ　スペース もう一度　R 別の場面　T 学習をやり直す');
  if (it5 < 30000) trainFrame();
  // ---- 動かす
  let l = bagOfWords(toIds(instrText(colSel, sideSel))), bi = blockOf(runW, colSel), xi = sideBox(runW, sideSel);
  let ok = runW.blocks[bi].inBox === xi;
  if (!ok && runW.t < 200) { let r = useFilm ? { a: polAct(film5, runW, l), o: filmFwd(film5, polFeat(runW), l).o } : catAct(cat5, runW, l); lastOut = r.o; worldStep(runW, r.a); trail.push([runW.ex, runW.ey]); }
  else if (++doneT > 90) restart();
  let vw = { x: 30, y: 142, s: 540 };
  drawTable(vw, runW);
  stroke(...(useFilm ? MBLUE : DIMC), 150); strokeWeight(2); polyline(trail.map((p) => [tX(vw, p[0]), tY(vw, p[1])]));
  if (lastOut && !ok) { let tx = runW.ex + lastOut[0] / 3, ty = runW.ey + lastOut[1] / 3; stroke(...MORNG); strokeWeight(2); noFill(); circle(tX(vw, tx), tY(vw, ty), 18); line(tX(vw, tx) - 6, tY(vw, ty), tX(vw, tx) + 6, tY(vw, ty)); line(tX(vw, tx), tY(vw, ty) - 6, tX(vw, tx), tY(vw, ty) + 6); }
  note('指示：「' + instrText(colSel, sideSel) + '」', 30, 106, INK, 18);
  note((useFilm ? 'FiLM の方策' : 'つなげるだけの方策') + '　' + (ok ? '成功！' : runW.t >= 200 ? '時間切れ' : runW.t + ' 歩目') + '　オレンジの印 = 方策が出した「行き先」', 30, 130, ok ? MGREEN : DIMC, 13);
  // ---- 右：学習の様子
  let rx = 620, g = { x: rx + 40, y: 130, w: 560, h: 200, x0: 0, x1: Math.max(EVAL_EVERY * 4, it5), y0: 0, y1: 1 };
  plotAxes(g, '学習の回数', '新しい ' + N_EVAL + ' 場面での成功率', [0, g.x1], [0, 0.5, 1]);
  for (let [arr, col] of [[succF, MBLUE], [succC, DIMC]]) { stroke(...col); strokeWeight(2.5); polyline(arr.map((p) => [gX(g, p[0]), gY(g, p[1])])); for (let p of arr) { noStroke(); fill(...col); circle(gX(g, p[0]), gY(g, p[1]), 6); } }
  legend(rx + 60, 380, [[MBLUE, 'FiLM（言葉で掛け算）　学習 ' + it5 + ' 回'], [DIMC, 'つなげるだけ　学習 ' + itC + ' 回（1 コマに ' + CAT_PER_FRAME + ' 回）']]);
  if (evalQ) note('成功率を測定中… ' + evalQ.k + ' / ' + N_EVAL, rx + 60, 430, DIMC, 13);
  lossPlot({ x: rx + 40, y: 470, w: 560, h: 120 }, lossF, MBLUE, 'FiLM の損失（50 回ごと、対数）');
  note('お手本 ' + N_DEMO + ' 回ぶん（' + demos.length + ' 組）。方策の出力 = 行き先（手先からの差）と、つかむ / はなす', rx + 40, 650, DIMC, 13);
  note('「つなげるだけ」は、言葉で「どのブロックを見るか」を切りかえる掛け算を', rx + 40, 672, DIMC, 13); note('自分で作らないといけないので遅い', rx + 40, 690, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { colSel = +key - 1; restart(); }
  if (key === LEFT_ARROW) { sideSel = 0; restart(); }
  if (key === RIGHT_ARROW) { sideSel = 1; restart(); }
  if (key === 'b' || key === 'B') { useFilm = !useFilm; restart(); }
  if (key === ' ') restart();
  if (key === 'r' || key === 'R') newDemoScene(sceneSeed5 + 1);
  if (key === 't' || key === 'T') { initNets(9 + frameCount); restart(); }
  return false;
}

// やってみよう
// 1. 学習の途中（成功率 50% くらい）で、同じ場面のまま 1 2 3 と ← → を変えてみよう。行き先の印はどこを指す？
// 2. N_DEMO を 50 にすると成功率の伸びはどうなる？ 800 にすると？
// 3. B で「つなげるだけ」に切りかえ。同じ回数でどこまでできている？
// 4. 学習で見たことのない指示「赤いブロックを机の上へ」を作ると、方策は何をする？（13 で本格的に調べる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tok = true; for (let c = 0; c < 3; c++) for (let s = 0; s < 2; s++) { let ids = toIds(instrText(c, s)); if (fromIds(ids) !== instrText(c, s) || ids.includes(UNK_ID)) tok = false; }
  check('6 つの指示：どれも語彙だけで書け、番号から元の文に戻る', tok);
  seedRng(50); let w0 = worldRand(3, 2), allOk = true, firsts = [];
  for (let c = 0; c < 3; c++) for (let s = 0; s < 2; s++) { let w = worldCopy(w0), bi = blockOf(w, c), xi = sideBox(w, s), d = []; if (!collectDemo(w, bi, xi, null, d, 120)) allOk = false; firsts.push(d[0].y.slice(0, 2).join()); }
  check('お手本（専門家）は、決まった場面で 6 つの指示を全部 120 歩以内にやりとげる', allOk);
  check('同じ場面でも、色の指示がちがえば最初の行き先がちがう', new Set(firsts).size === 3);
  seedRng(5); let D = []; for (let e = 0; e < 20; e++) { let w = worldRand(3, 2), ci = rndInt(3), side = rndInt(2); collectDemo(w, blockOf(w, ci), sideBox(w, side), bagOfWords(toIds(instrText(ci, side))), D); }
  let f = filmNew(VOCAB.length, 12), idx = [0, 7, 19, 33, 60];
  check('FiLM の方策の勾配（掛け算 γ・足し算 β も）= 中心差分（相対誤差 < 1e-4）', filmGradCheck(f, D, idx) < 1e-4);
  let cn = mlpNew([POL_NX + VOCAB.length, 8, 8, 3]), cx = idx.map((k) => D[k].x.concat(Array.from(D[k].l))), cy = idx.map((k) => D[k].y);
  check('つなげるだけの方策の勾配 = 中心差分（相対誤差 < 1e-4）', mlpGradCheck(cn, cx, cy) < 1e-4);
  let all = D.map((_, k) => k), L0 = filmLoss(f, D, all); seedRng(12); for (let k = 0; k < 80; k++) { let b = []; for (let q = 0; q < 32; q++) b.push(rndInt(D.length)); filmTrain(f, D, b, LR5); }
  check('80 回の学習で、お手本との二乗誤差が下がる', filmLoss(f, D, all) < L0);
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
// ---- 2D の「つかんで運ぶ」シミュレータ。机は 0〜1 の正方形（y は奥が 1）。ロボットの手先（ex, ey）が動き、ブロックをつかんで箱へ
// ブロック b = { col（0 赤・1 緑・2 黄）, x, y, inBox（入った箱の番号、なければ −1）}、箱 = { col（3 青・4 紫）, x, y }
const VMAX = 0.035, GRAB_R = 0.07, BOX_R = 0.1;   // ★ 1 歩で動ける距離、つかめる距離、箱に入ったとみなす距離
function worldNew(blocks, boxes) {
  return { blocks: blocks.map((b) => ({ col: b.col, x: b.x, y: b.y, inBox: -1 })), boxes: boxes.map((b) => ({ col: b.col, x: b.x, y: b.y })), ex: 0.5, ey: 0.08, held: -1, t: 0 };
}
function worldRand(nb, nx) {           // ランダムな場面（ブロック nb 個、箱 nx 個。箱は左右に 1 つずつ、重ならないように置く）
  let pts = [], tries = 0;
  let free = (x, y, r) => pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + p[2]);
  let boxes = [], blocks = [], side = rnd() < 0.5 ? 0 : 1;
  for (let i = 0; i < nx; i++) {
    let x, y; do { x = (i % 2 === side ? 0.1 : 0.62) + rnd() * 0.28; y = 0.55 + rnd() * 0.35; tries++; } while (!free(x, y, 0.1) && tries < 500);
    pts.push([x, y, 0.1]); boxes.push({ col: 3 + (i % 2), x, y });
  }
  let cols = shuffleArr([0, 1, 2]).slice(0, nb);
  for (let i = 0; i < nb; i++) {
    let x, y; do { x = 0.08 + rnd() * 0.84; y = 0.12 + rnd() * 0.4; tries++; } while (!free(x, y, 0.06) && tries < 900);
    pts.push([x, y, 0.06]); blocks.push({ col: cols[i], x, y });
  }
  blocks.sort((a, b) => a.col - b.col);
  return worldNew(blocks, boxes);
}
function worldCopy(w) { return { blocks: w.blocks.map((b) => Object.assign({}, b)), boxes: w.boxes.map((b) => Object.assign({}, b)), ex: w.ex, ey: w.ey, held: w.held, t: w.t }; }
function blockOf(w, col) { for (let i = 0; i < w.blocks.length; i++) if (w.blocks[i].col === col) return i; return -1; }
function boxOf(w, col) { for (let i = 0; i < w.boxes.length; i++) if (w.boxes[i].col === col) return i; return -1; }
function worldStep(w, a) {             // 行動 a = [vx, vy, g]：手先を動かす（速さに上限）、g > 0.5 なら閉じる（つかむ）、≤ 0.5 なら開く（はなす）
  let vx = clampv(a[0], -1, 1) * VMAX, vy = clampv(a[1], -1, 1) * VMAX, L = Math.hypot(vx, vy);
  if (L > VMAX) { vx *= VMAX / L; vy *= VMAX / L; }
  w.ex = clampv(w.ex + vx, 0, 1); w.ey = clampv(w.ey + vy, 0, 1); w.t++;
  if (w.held >= 0) { let b = w.blocks[w.held]; b.x = w.ex; b.y = w.ey; }
  if (a[2] > 0.5 && w.held < 0) {
    let best = -1, bd = GRAB_R;
    for (let i = 0; i < w.blocks.length; i++) { let b = w.blocks[i], d = Math.hypot(b.x - w.ex, b.y - w.ey); if (b.inBox < 0 && d < bd) { bd = d; best = i; } }
    if (best >= 0) { w.held = best; w.blocks[best].x = w.ex; w.blocks[best].y = w.ey; }
  } else if (a[2] <= 0.5 && w.held >= 0) {
    let b = w.blocks[w.held]; w.held = -1;
    for (let k = 0; k < w.boxes.length; k++) if (Math.hypot(w.boxes[k].x - b.x, w.boxes[k].y - b.y) < BOX_R) b.inBox = k;
  }
}
function moveToward(w, tx, ty) {       // 目標の点へ向かう速度（−1〜1 に正規化）
  let dx = tx - w.ex, dy = ty - w.ey, L = Math.hypot(dx, dy) / VMAX;
  return L > 1 ? [dx / VMAX / L, dy / VMAX / L] : [dx / VMAX, dy / VMAX];
}
function expertAct(w, bi, xi) {        // お手本（スクリプトの専門家）：ブロック bi を箱 xi へ。戻り値 [vx, vy, g]
  let b = w.blocks[bi], x = w.boxes[xi];
  if (b.inBox === xi) return [0, 0, 0];
  if (w.held >= 0 && w.held !== bi) return [0, 0, 0];             // ちがう物を持っていたら、はなす
  if (w.held !== bi) { let v = moveToward(w, b.x, b.y); return [v[0], v[1], Math.hypot(b.x - w.ex, b.y - w.ey) < 0.05 ? 1 : 0]; }
  let v = moveToward(w, x.x, x.y); return [v[0], v[1], Math.hypot(x.x - w.ex, x.y - w.ey) < 0.05 ? 0 : 1];
}
function sceneItems(w) {               // 画像を作るための物の一覧
  let out = w.boxes.map((b) => ({ kind: 1, col: b.col, x: b.x, y: b.y }));
  for (let b of w.blocks) out.push({ kind: 0, col: b.col, x: b.x, y: b.y });
  out.push({ kind: 2, col: 0, x: w.ex, y: w.ey });
  return out;
}
// ---- 机と腕を描く。vw = { x, y, s }（机の左上と 1 辺の画素数）
function tX(vw, x) { return vw.x + x * vw.s; }
function tY(vw, y) { return vw.y + (1 - y) * vw.s; }
function drawTable(vw, w, opt) {
  opt = opt || {};
  noStroke(); fill(...TABLE_RGB); rect(vw.x, vw.y, vw.s, vw.s, 6);
  for (let x of w.boxes) { stroke(...COLRGB[x.col]); strokeWeight(vw.s * 0.018); noFill(); rect(tX(vw, x.x) - vw.s * 0.07, tY(vw, x.y) - vw.s * 0.07, vw.s * 0.14, vw.s * 0.14, 4); }
  if (!opt.noArm) drawArm(vw, w.ex, w.ey, w.held >= 0);
  for (let b of w.blocks) { noStroke(); fill(...COLRGB[b.col]); let r = vw.s * 0.035; rect(tX(vw, b.x) - r, tY(vw, b.y) - r, 2 * r, 2 * r, 2); }
  if (!opt.noArm) { stroke(...INK); strokeWeight(2); noFill(); let g = vw.s * (w.held >= 0 ? 0.045 : 0.06); line(tX(vw, w.ex) - g, tY(vw, w.ey) - 6, tX(vw, w.ex) - g, tY(vw, w.ey) + 6); line(tX(vw, w.ex) + g, tY(vw, w.ey) - 6, tX(vw, w.ex) + g, tY(vw, w.ey) + 6); }
}
function drawArm(vw, ex, ey, closed) {  // 机の手前のまん中に根元がある 2 関節の腕（絵のための逆運動学。肘は外側に曲げる）
  let bx = 0.5, by = -0.12, L1 = 0.68, L2 = 0.62, dx = ex - bx, dy = ey - by, d = clampv(Math.hypot(dx, dy), 0.08, L1 + L2 - 1e-6);
  let c = clampv((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), q2 = (ex < bx ? 1 : -1) * Math.acos(c), q1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  let mx = bx + L1 * Math.cos(q1), my = by + L1 * Math.sin(q1);
  stroke(120, 126, 138, 200); strokeWeight(vw.s * 0.04); line(tX(vw, bx), tY(vw, by), tX(vw, mx), tY(vw, my)); strokeWeight(vw.s * 0.03); line(tX(vw, mx), tY(vw, my), tX(vw, ex), tY(vw, ey));
  noStroke(); fill(...INK); circle(tX(vw, bx), tY(vw, by), vw.s * 0.07); circle(tX(vw, mx), tY(vw, my), vw.s * 0.035);
}
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let i = 0; i < L.nout; i++) { let s = L.b[i], r = i * L.nin; for (let j = 0; j < L.nin; j++) s += L.W[r + j] * h[j]; o[i] = li < nl - 1 ? Math.tanh(s) : s; }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy) {    // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) { let r = i * L.nin; L.gb[i] += g[i]; for (let j = 0; j < L.nin; j++) { L.gW[r + j] += g[i] * inp[j]; gin[j] += L.W[r + j] * g[i]; } }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = mlpLoss(net, xs, ys); P[i] = keep - h; let lm = mlpLoss(net, xs, ys); P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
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
// ---- 言葉で条件づけた方策（FiLM：言葉のベクトルで、1 層目の特徴に掛け算 γ と足し算 β をする）。勾配は手で書いた逆伝播
// 入力 x = 腕とまわりの物の状態（polFeat）、l = 指示の単語の袋（bagOfWords）。出力 = [行き先の x, y（手先からの差 × 3）, つかむ(+1)/はなす(−1)]
const POL_NX = 16;
function sideBox(w, side) { let l = w.boxes[0].x < w.boxes[1].x ? 0 : 1; return side === 0 ? l : 1 - l; }   // side 0 = 左の箱、1 = 右の箱
function polFeat(w) {                  // 手先の位置・持っているか・3 つのブロック（赤・緑・黄の順）と 2 つの箱（左・右の順）への差・箱に入ったか
  let x = [w.ex - 0.5, w.ey - 0.5, w.held >= 0 ? 1 : 0];
  for (let c = 0; c < 3; c++) { let i = blockOf(w, c), b = w.blocks[i]; x.push((b.x - w.ex) * 3, (b.y - w.ey) * 3); }
  for (let s = 0; s < 2; s++) { let k = sideBox(w, s); x.push((w.boxes[k].x - w.ex) * 3, (w.boxes[k].y - w.ey) * 3); }
  for (let c = 0; c < 3; c++) x.push(w.blocks[blockOf(w, c)].inBox >= 0 ? 1 : 0);
  return x;
}
function bagOfWords(ids) { let v = new Float64Array(VOCAB.length); for (let i of ids) v[i] = 1; return v; }   // 単語の袋（順番は捨てる）
function demoLabel(w, bi, xi) {        // お手本の「答え」：行き先（ブロック or 箱）までの差 × 3 と、つかむ/はなす
  let tg = w.held === bi ? w.boxes[xi] : w.blocks[bi], dd = Math.hypot(tg.x - w.ex, tg.y - w.ey);
  return [(tg.x - w.ex) * 3, (tg.y - w.ey) * 3, w.held === bi ? (dd < 0.05 ? -1 : 1) : (dd < 0.05 ? 1 : -1)];
}
function collectDemo(w, bi, xi, l, out, maxT) {   // お手本を最後まで動かして、(状態, 言葉, 答え) を out に足す。成功したら true
  for (let t = 0; t < (maxT || 120); t++) {
    if (w.blocks[bi].inBox === xi) return true;
    out.push({ x: polFeat(w), l, y: demoLabel(w, bi, xi) }); worldStep(w, expertAct(w, bi, xi));
  }
  return w.blocks[bi].inBox === xi;
}
function filmNew(nl, h) {
  let m = { nx: POL_NX, nl, h, W1: randArr(h * POL_NX, 1 / Math.sqrt(POL_NX)), b1: new Float64Array(h), Gm: randArr(h * nl, 0.5), Bt: randArr(h * nl, 0.1),
    W2: randArr(h * h, 1 / Math.sqrt(h)), b2: new Float64Array(h), W3: randArr(3 * h, 1 / Math.sqrt(h)), b3: new Float64Array(3) };
  m.opt = optNew([m.W1, m.b1, m.Gm, m.Bt, m.W2, m.b2, m.W3, m.b3]); return m;
}
function filmFwd(m, x, l) {             // z = W1 x + b1、γ = Gm l、β = Bt l、h1 = tanh(γ ⊙ z + β)、h2 = tanh(W2 h1 + b2)、出力 = W3 h2 + b3
  let H = m.h, nx = m.nx, nl = m.nl, z = new Float64Array(H), g = new Float64Array(H), a1 = new Float64Array(H), a2 = new Float64Array(H), o = new Float64Array(3);
  for (let i = 0; i < H; i++) {
    let s = m.b1[i], gs = 0, bs = 0; for (let j = 0; j < nx; j++) s += m.W1[i * nx + j] * x[j];
    for (let k = 0; k < nl; k++) if (l[k]) { gs += m.Gm[i * nl + k] * l[k]; bs += m.Bt[i * nl + k] * l[k]; }
    z[i] = s; g[i] = gs; a1[i] = Math.tanh(gs * s + bs);
  }
  for (let i = 0; i < H; i++) { let s = m.b2[i]; for (let j = 0; j < H; j++) s += m.W2[i * H + j] * a1[j]; a2[i] = Math.tanh(s); }
  for (let i = 0; i < 3; i++) { let s = m.b3[i]; for (let j = 0; j < H; j++) s += m.W3[i * H + j] * a2[j]; o[i] = s; }
  return { x, l, z, g, a1, a2, o };
}
function filmBwd(m, f, dy) {            // 逆伝播：勾配を m.opt.G に足し込む
  let H = m.h, nx = m.nx, nl = m.nl, [gW1, gb1, gGm, gBt, gW2, gb2, gW3, gb3] = m.opt.G, d2 = new Float64Array(H), d1 = new Float64Array(H);
  for (let i = 0; i < 3; i++) { gb3[i] += dy[i]; for (let j = 0; j < H; j++) { gW3[i * H + j] += dy[i] * f.a2[j]; d2[j] += m.W3[i * H + j] * dy[i]; } }
  for (let i = 0; i < H; i++) { let u = d2[i] * (1 - f.a2[i] * f.a2[i]); gb2[i] += u; for (let j = 0; j < H; j++) { gW2[i * H + j] += u * f.a1[j]; d1[j] += m.W2[i * H + j] * u; } }
  for (let i = 0; i < H; i++) {
    let u = d1[i] * (1 - f.a1[i] * f.a1[i]), dz = u * f.g[i];
    for (let k = 0; k < nl; k++) if (f.l[k]) { gGm[i * nl + k] += u * f.z[i] * f.l[k]; gBt[i * nl + k] += u * f.l[k]; }
    gb1[i] += dz; for (let j = 0; j < nx; j++) gW1[i * nx + j] += dz * f.x[j];
  }
}
function filmLoss(m, data, idx) { let s = 0; for (let k of idx) { let o = filmFwd(m, data[k].x, data[k].l).o; for (let i = 0; i < 3; i++) s += 0.5 * (o[i] - data[k].y[i]) ** 2; } return idx.length ? s / idx.length : 0; }
function filmTrain(m, data, idx, lr) {  // ミニバッチ idx で 1 回（二乗誤差 → Adam）
  optZero(m.opt);
  for (let k of idx) { let f = filmFwd(m, data[k].x, data[k].l); filmBwd(m, f, f.o.map((v, i) => v - data[k].y[i])); }
  optStep(m.opt, lr, Math.max(1, idx.length));
}
function filmGradCheck(m, data, idx) {
  return optGradCheck(m.opt, () => filmLoss(m, data, idx), () => { for (let k of idx) { let f = filmFwd(m, data[k].x, data[k].l); filmBwd(m, f, f.o.map((v, i) => (v - data[k].y[i]) / idx.length)); } });
}
const ARRIVE = 0.03;                    // ★ 行き先がこれより近ければ「着いた」→ 持っていなければつかむ、持っていればはなす
function outToAct(w, o) {              // 方策の出力 o（行き先 × 3、つかむ）→ シミュレータの行動（行き先へ向かう速度、つかむ/はなす）
  let v = moveToward(w, w.ex + o[0] / 3, w.ey + o[1] / 3), at = Math.hypot(o[0], o[1]) / 3 < ARRIVE;
  return [v[0], v[1], w.held >= 0 ? (at || o[2] < 0 ? 0 : 1) : (at || o[2] > 0 ? 1 : 0)];   // 3 つめの出力か、行き先に着いたことのどちらかで つかむ/はなす
}
function polAct(m, w, l) { return outToAct(w, filmFwd(m, polFeat(w), l).o); }
function instrText(ci, side) { return COLNAME[ci] + 'ブロックを' + (side === 0 ? '左' : '右') + 'の箱へ'; }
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
