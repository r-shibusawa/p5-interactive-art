// ============================================
// 01 言葉をトークンに ─ 自作の小さな語彙（32 語）で、文を単語に分けて番号にする（いちばん長く一致する語から取る「最長一致」）。
// 番号ごとに 2 次元のベクトル（埋め込み）を持たせ、「近くに出てくる語どうしの内積を大きく、でたらめな組は小さく」学習する
// （スキップグラムと負例サンプリングのおもちゃ版）。同じ場所で使われる語（色どうし・動きどうし）が近くに集まってくる
// ↑↓ 文を選ぶ / N 新しい文を作る / U 知らない語の入った文 / スペース 学習の一時停止 / T 学習をやり直す
// ============================================

const EDIM = 2;                 // ★ 埋め込みの次元（2 なら画面にそのまま描ける）
const WINDOW = 2;               // ★ 前後何語までを「近く」とみなすか
const NNEG = 3;                 // ★ 1 つの正しい組に対する、でたらめな組（負例）の数
const LR1 = 0.05;               // ★ 学習率（ふつうの勾配降下）
const PAIRS_PER_FRAME = 300;    // ★ 1 コマに学習する組の数
const CATS = [[3, 7, '色'], [8, 12, 'もの'], [13, 15, '場所'], [16, 22, 'つなぎ'], [23, 28, '動き'], [29, 31, '順番']];   // 語の種類（番号の範囲）
let corpus = [], pairs = [], emb = null, ctxv = null, lossHist = [], running = true, sentIdx = 0, shown = [], pairPos = 0, epochCount = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(7); corpus = makeCorpus(300); pairs = makePairs(corpus); shown = corpus.slice(0, 6);
  shown.push('赤いボールを左の棚に置いて');
  initEmb(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pick(a) { return a[rndInt(a.length)]; }
function makeSentence() {               // 指示の文をランダムに作る（この教材で作った型）
  let blk = () => pick(['赤い', '緑の', '黄色い']) + 'ブロック', bx = () => pick(['青い', '紫の']) + '箱', pl = () => pick(['左', '右', 'まん中']);
  let one = () => pick([blk() + 'を' + bx() + 'に入れて', blk() + 'を' + pl() + 'に置いて', blk() + 'をつかんで', blk() + 'を' + pl() + 'へ押して', blk() + 'を' + bx() + 'へ運んで', pl() + 'の' + blk() + 'を' + bx() + 'に入れて']);
  return pick([one() + '。', one() + '。', 'まず' + one() + '、次に' + one() + '。', one() + '、それから' + one() + '。', '机を片づけて。', '全部を' + bx() + 'に入れて。', pick(['赤い', '緑の', '黄色い', '青い', '紫の']) + 'ものを' + pl() + 'に置いて。']);
}
function makeCorpus(n) { let out = []; for (let i = 0; i < n; i++) out.push(makeSentence()); return out; }
function makePairs(cs) {                // （中心の語, 近くの語）の組を全部
  let out = [];
  for (let s of cs) { let ids = toIds(s); for (let i = 0; i < ids.length; i++) for (let j = Math.max(0, i - WINDOW); j <= Math.min(ids.length - 1, i + WINDOW); j++) if (j !== i) out.push([ids[i], ids[j]]); }
  return out;
}
function initEmb(sd) { seedRng(sd); emb = randArr(VOCAB.length * EDIM, 0.5); ctxv = randArr(VOCAB.length * EDIM, 0.5); lossHist = []; pairPos = 0; epochCount = 0; }
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -30, 30))); }
function pairLoss(E, C, a, b, negs) {    // 損失 = −log σ(u_a·v_b) − Σ log σ(−u_a·v_n)
  let s = (i, j) => { let z = 0; for (let t = 0; t < EDIM; t++) z += E[i * EDIM + t] * C[j * EDIM + t]; return z; };
  let L = -Math.log(sigm(s(a, b)) + 1e-12); for (let n of negs) L -= Math.log(sigm(-s(a, n)) + 1e-12); return L;
}
function pairGrad(E, C, a, b, negs, gE, gC) {   // 上の損失の勾配（手で微分）
  let ua = E.slice(a * EDIM, a * EDIM + EDIM);
  let one = (j, lab) => { let z = 0; for (let t = 0; t < EDIM; t++) z += ua[t] * C[j * EDIM + t]; let g = sigm(z) - lab;   // d/dz [−log σ(±z)]
    for (let t = 0; t < EDIM; t++) { gE[a * EDIM + t] += g * C[j * EDIM + t]; gC[j * EDIM + t] += g * ua[t]; } };
  one(b, 1); for (let n of negs) one(n, 0);
}
function trainSome(k) {                  // 組を k 個、順番に（負例は 3〜31 番の語からランダム）
  let tot = 0;
  for (let q = 0; q < k; q++) {
    if (pairPos >= pairs.length) { pairPos = 0; epochCount++; }
    let [a, b] = pairs[pairPos++], negs = []; for (let m = 0; m < NNEG; m++) negs.push(3 + rndInt(VOCAB.length - 3));
    tot += pairLoss(emb, ctxv, a, b, negs);
    let gE = new Float64Array(emb.length), gC = new Float64Array(ctxv.length); pairGrad(emb, ctxv, a, b, negs, gE, gC);
    for (let i = 0; i < emb.length; i++) { emb[i] -= LR1 * gE[i]; ctxv[i] -= LR1 * gC[i]; }
  }
  return tot / k;
}

function draw() {
  whiteboard();
  hudTitle('言葉をトークンに：単語に分けて番号へ、番号を 2 次元のベクトルへ', '↑↓ 文を選ぶ　N 新しい文を作る　U 知らない語の入った文　スペース 学習の一時停止　T 学習をやり直す　（埋め込みはスキップグラムと負例サンプリングのおもちゃ版）');
  if (running) { seedRng(1000 + lossHist.length); lossHist.push(trainSome(PAIRS_PER_FRAME)); if (lossHist.length > 3000) lossHist.shift(); }
  // ---- 左：文と分け方
  panelBox(24, 96, 600, 384);
  note('文（↑↓ で選ぶ）', 40, 122, INK, 15);
  for (let i = 0; i < shown.length; i++) note((i === sentIdx ? '▶ ' : '　') + shown[i], 40, 150 + i * 24, i === sentIdx ? MBLUE : DIMC, 14);
  let ids = toIds(shown[sentIdx]), x = 40, y = 340;
  note('最長一致で分けた結果（' + ids.length + ' トークン）', 40, 326, INK, 14);
  textSize(15);
  for (let id of ids) {
    let w = VOCAB[id], tw = Math.max(textWidth(w) + 16, 34);
    if (x + tw > 610) { x = 40; y += 56; }
    let c = catCol(id); stroke(...c); strokeWeight(2); fill(255); rect(x, y, tw, 28, 5);
    noStroke(); fill(...(id === UNK_ID ? MRED : INK)); textAlign(CENTER, CENTER); text(w, x + tw / 2, y + 14);
    fill(...DIMC); textSize(11); text('#' + id, x + tw / 2, y + 38); textSize(15); x += tw + 6;
  }
  note('戻すと：' + fromIds(ids) + (fromIds(ids) === shown[sentIdx] ? '（元の文と同じ）' : '（知らない語は <?> になって戻らない）'), 40, 502, fromIds(ids) === shown[sentIdx] ? MGREEN : MRED, 14);
  // ---- 語彙の表
  note('語彙（' + VOCAB.length + ' 語）', 40, 534, INK, 15);
  for (let i = 0; i < VOCAB.length; i++) { let cx = 40 + (i % 8) * 74, cy = 556 + Math.floor(i / 8) * 22; note(i + ' ' + VOCAB[i], cx, cy, catCol(i), 13); }
  lossPlot({ x: 70, y: 670, w: 520, h: 80 }, lossHist, MBLUE, '1 組あたりの損失（対数）');
  // ---- 右：埋め込みの地図
  let gx = 680, gy = 110, gs = Math.min(width - gx - 40, height - gy - 60);
  stroke(...LINEC); fill(255); rect(gx, gy, gs, gs, 6);
  let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (let i = 3; i < VOCAB.length; i++) for (let t = 0; t < 2; t++) { lo[t] = Math.min(lo[t], emb[i * EDIM + t]); hi[t] = Math.max(hi[t], emb[i * EDIM + t]); }
  let span = Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-6), sx = (v) => gx + 30 + (v - lo[0]) / span * (gs - 90), sy = (v) => gy + gs - 30 - (v - lo[1]) / span * (gs - 60);
  textSize(14); textAlign(LEFT, CENTER);
  for (let i = 3; i < VOCAB.length; i++) {
    let px = sx(emb[i * EDIM]), py = sy(emb[i * EDIM + 1]), hl = ids.includes(i);
    noStroke(); fill(...catCol(i)); circle(px, py, hl ? 11 : 6); textSize(hl ? 15 : 12); fill(...catCol(i), hl ? 255 : 170); text(VOCAB[i], px + 7, py);
  }
  let lx = gx + 14; for (let c of CATS) { noStroke(); fill(...catCol(c[0])); circle(lx + 5, gy + 18, 9); fill(...INK); textSize(13); textAlign(LEFT, CENTER); text(c[2], lx + 13, gy + 18); lx += 30 + textWidth(c[2]); }
  note('埋め込みの地図（2 次元）　学習 ' + epochCount + ' 周目、組 ' + pairs.length + ' 個' + (running ? '' : '（一時停止中）'), gx, gy - 10, INK, 14);
  drawSelfTest();
}
function catCol(id) { let cols = [MRED, MBLUE, MGREEN, DIMC, MORNG, MPURP]; for (let k = 0; k < CATS.length; k++) if (id >= CATS[k][0] && id <= CATS[k][1]) return cols[k]; return id === UNK_ID ? MRED : DIMC; }
function keyPressed() {
  if (key === UP_ARROW) sentIdx = (sentIdx + shown.length - 1) % shown.length;
  if (key === DOWN_ARROW) sentIdx = (sentIdx + 1) % shown.length;
  if (key === 'n' || key === 'N') { seedRng(500 + shown.length); shown.push(makeSentence()); if (shown.length > 7) shown.splice(0, 1); sentIdx = shown.length - 1; }
  if (key === 'u' || key === 'U') { shown.push('赤いボールを左の棚に置いて'); if (shown.length > 7) shown.splice(0, 1); sentIdx = shown.length - 1; }
  if (key === ' ') running = !running;
  if (key === 't' || key === 'T') initEmb(1 + lossHist.length);
  return false;
}

// やってみよう
// 1. U の文で、「ボール」「棚」はどうなる？ 本物の言語モデルは、知らない語をもっと細かい部品（文字の組）に分けて逃げる
// 2. 学習が進むと、色の語（赤い・緑の…）はどこに集まる？ 動きの語（入れて・置いて…）は？
// 3. WINDOW を 1 や 4 にすると、地図の集まり方はどう変わる？
// 4. EDIM を 3 以上にすると損失は下がる？（画面には最初の 2 つだけ描かれる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(3); let cs = makeCorpus(200);
  check('作った 200 文は、どれも番号にして戻すと元の文と同じ（<?> なし）', cs.every((s) => fromIds(toIds(s)) === s && !toIds(s).includes(UNK_ID)));
  check('語彙の語は、1 語だけの文でも 1 トークンになる', VOCAB.slice(3).every((w, i) => toIds(w).length === 1 && toIds(w)[0] === i + 3));
  check('最長一致：「次に」は 1 トークン（「に」と分けない）', toIds('次に').join() === String(wordId('次に')) && toIds('まん中に').join() === [wordId('まん中'), wordId('に')].join());
  check('知らない語はまとめて <?> 1 つ：「赤いボールを」→ 赤い / <?> / を', toIds('赤いボールを').join() === [wordId('赤い'), UNK_ID, wordId('を')].join());
  seedRng(4); let E = randArr(VOCAB.length * EDIM, 0.5), C = randArr(VOCAB.length * EDIM, 0.5), gE = new Float64Array(E.length), gC = new Float64Array(C.length);
  pairGrad(E, C, 3, 8, [12, 20, 25], gE, gC); let worst = 0, h = 1e-6;
  for (let [P, G] of [[E, gE], [C, gC]]) for (let i of [6, 7, 16, 17, 24, 25, 40, 50]) { let k = P[i]; P[i] = k + h; let lp = pairLoss(E, C, 3, 8, [12, 20, 25]); P[i] = k - h; let lm = pairLoss(E, C, 3, 8, [12, 20, 25]); P[i] = k; let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-8, Math.abs(fd) + Math.abs(G[i]))); }
  check('手で書いた勾配 = 中心差分（相対誤差 < 1e-4）', worst < 1e-4);
  corpus = cs; pairs = makePairs(cs); initEmb(1); seedRng(9);
  let first = trainSome(2000), last = 0; for (let k = 0; k < 4; k++) last = trainSome(2000);
  check('学習すると損失が下がる（最初の 2000 組 → 5 回目の 2000 組）', last < first);
  corpus = []; pairs = []; emb = null;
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
