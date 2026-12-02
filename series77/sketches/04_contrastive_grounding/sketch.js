// ============================================
// 04 画像と言葉を同じ空間へ ─ 合成した机の画像と説明文の組を、画像の符号器・文の符号器でそれぞれ長さ 16 のベクトルにして長さ 1 にそろえ、
// 正しい組の内積（類似度）を大きく、ちがう組を小さくする（対照学習・InfoNCE 損失）。CLIP の考え方のおもちゃ版。
// 画像の符号器 = 画素（机の色を引く）に掛ける 1 枚の重み、文の符号器 = 単語の埋め込みを順に並べて掛ける 1 枚の重み。勾配は手で書いた
// ↑↓ 検索する文を選ぶ / N 表に出す組を引き直す / スペース 学習の一時停止 / T 学習をやり直す
// ============================================

const ZDIM = 16;                // ★ 共通の空間の次元
const WDIM = 8;                 // ★ 単語の埋め込みの次元
const TEMP4 = 0.1;                // ★ 温度（類似度を何倍してからソフトマックスに入れるか = 1/TEMP4）
const BATCH = 8;                // ★ 1 回の学習で使う組の数（ほかの 7 組が「ちがう組」になる）
const LR4 = 0.01;               // ★ 学習率（Adam）
const STEPS_PER_FRAME4 = 2;     // ★ 1 コマに学習する回数
const OBJW = ['赤いブロック', '緑のブロック', '黄色いブロック', '青い箱', '紫の箱'];
let CAPS = [], model4 = null, opt4 = null, showB = null, lossH4 = [], accH4 = [], evalSet = [], running4 = true, qCap = 0, retr = null, steps4 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  initAll(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeCaps() { let out = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a !== b) out.push([a, b]); return out; }   // 左の物と右の物（20 通り）
function capText(c) { return '左に' + OBJW[c[0]] + '、右に' + OBJW[c[1]]; }
function capImg(c) {                    // 説明文に合う画像を 1 枚作る（左右の半分の中で、場所はランダム）
  let it = []; for (let s = 0; s < 2; s++) { let o = c[s]; it.push({ kind: o < 3 ? 0 : 1, col: o, x: (s ? 0.6 : 0.1) + rnd() * 0.3, y: 0.2 + rnd() * 0.6 }); }
  return renderScene(it);
}
function newModel(sd) { seedRng(sd); let m = { Wi: randArr(ZDIM * 768, 0.05), E: randArr(VOCAB.length * WDIM, 0.5), Wt: null }; m.nt = toIds(capText(CAPS[0])).length; m.Wt = randArr(ZDIM * m.nt * WDIM, 1 / Math.sqrt(m.nt * WDIM)); return m; }
function initAll(sd) {
  CAPS = makeCaps(); model4 = newModel(sd); opt4 = optNew([model4.Wi, model4.E, model4.Wt]); lossH4 = []; accH4 = []; steps4 = 0;
  rngPush(99); evalSet = []; for (let k = 0; k < 100; k++) { let c = CAPS[k % 20]; evalSet.push({ c, x: capImg(c) }); } rngPop();
  newShow(5);
}
function newShow(sd) { rngPush(sd); let cs = shuffleArr(CAPS.slice()).slice(0, BATCH); showB = { cs, imgs: cs.map(capImg) }; showB.p5 = showB.imgs.map((x) => imgToP5(x)); rngPop(); }
function encImg(m, img) {               // 画像 → z = Wi (画素 − 机の色) → 長さ 1 に
  let x = Float64Array.from(img, (v, k) => v - TABLE_RGB[k % 3] / 255), z = new Float64Array(ZDIM);
  for (let i = 0; i < ZDIM; i++) { let s = 0; for (let k = 0; k < 768; k++) if (x[k]) s += m.Wi[i * 768 + k] * x[k]; z[i] = s; }
  let n = Math.hypot(...z) || 1; return { x, z, n, u: z.map((v) => v / n) };
}
function encTxt(m, ids) {               // 文 → 単語の埋め込みを順に並べた x → z = Wt x → 長さ 1 に（並べるので順番もわかる）
  let L = m.nt * WDIM, x = new Float64Array(L), z = new Float64Array(ZDIM);
  ids.forEach((id, t) => { if (t < m.nt) for (let k = 0; k < WDIM; k++) x[t * WDIM + k] = m.E[id * WDIM + k]; });
  for (let i = 0; i < ZDIM; i++) { let s = 0; for (let k = 0; k < L; k++) s += m.Wt[i * L + k] * x[k]; z[i] = s; }
  let n = Math.hypot(...z) || 1; return { ids, x, z, n, u: z.map((v) => v / n) };
}
function dotU(a, b) { let s = 0; for (let t = 0; t < ZDIM; t++) s += a[t] * b[t]; return s; }
function infoNCE(m, imgs, cs, G) {      // 損失 = (画像 → 文 の交差エントロピー + 文 → 画像 の交差エントロピー) / 2。G があれば勾配を足し込む
  let B = imgs.length, I = imgs.map((x) => encImg(m, x)), T = cs.map((c) => encTxt(m, toIds(capText(c))));
  let S = I.map((a) => T.map((b) => dotU(a.u, b.u) / TEMP4)), dS = S.map((r) => r.map(() => 0)), L = 0;
  for (let i = 0; i < B; i++) { let p = softmaxOf(S[i]); L -= Math.log(p[i]); for (let j = 0; j < B; j++) dS[i][j] += (p[j] - (i === j ? 1 : 0)) / (2 * B); }
  for (let j = 0; j < B; j++) { let p = softmaxOf(S.map((r) => r[j])); L -= Math.log(p[j]); for (let i = 0; i < B; i++) dS[i][j] += (p[i] - (i === j ? 1 : 0)) / (2 * B); }
  if (G) {
    let [gWi, gE, gWt] = G, Lt = m.nt * WDIM;
    let back = (e, du, f) => { let dot = dotU(du, e.u); for (let t = 0; t < ZDIM; t++) f(t, (du[t] - dot * e.u[t]) / e.n); };   // 長さ 1 にする操作の微分：(I − uuᵀ)/|z|
    for (let i = 0; i < B; i++) { let du = new Float64Array(ZDIM); for (let j = 0; j < B; j++) for (let t = 0; t < ZDIM; t++) du[t] += dS[i][j] / TEMP4 * T[j].u[t];
      back(I[i], du, (t, dz) => { for (let k = 0; k < 768; k++) if (I[i].x[k]) gWi[t * 768 + k] += dz * I[i].x[k]; }); }
    for (let j = 0; j < B; j++) { let du = new Float64Array(ZDIM), dx = new Float64Array(Lt); for (let i = 0; i < B; i++) for (let t = 0; t < ZDIM; t++) du[t] += dS[i][j] / TEMP4 * I[i].u[t];
      back(T[j], du, (t, dz) => { for (let k = 0; k < Lt; k++) { gWt[t * Lt + k] += dz * T[j].x[k]; dx[k] += m.Wt[t * Lt + k] * dz; } });
      T[j].ids.forEach((id, tt) => { if (tt < m.nt) for (let k = 0; k < WDIM; k++) gE[id * WDIM + k] += dx[tt * WDIM + k]; }); }
  }
  return { L: L / (2 * B), S };
}
function trainStep4(m, o, sd) { rngPush(sd); let cs = shuffleArr(CAPS.slice()).slice(0, BATCH), imgs = cs.map(capImg); rngPop(); optZero(o); let r = infoNCE(m, imgs, cs, o.G); optStep(o, LR4, 1); return r.L; }
function retrievalAcc(m) {              // 評価用の 100 枚：画像ごとに 20 通りの文からいちばん近いものを選ぶ → 正解の割合
  let T = CAPS.map((c) => encTxt(m, toIds(capText(c))).u), ok = 0;
  for (let e of evalSet) { let u = encImg(m, e.x).u, best = 0, bs = -9; T.forEach((t, j) => { let s = dotU(u, t); if (s > bs) { bs = s; best = j; } }); if (CAPS[best] === e.c) ok++; }
  return ok / evalSet.length;
}

function draw() {
  whiteboard();
  hudTitle('画像と言葉を同じ空間へ：正しい組を近く、ちがう組を遠く（対照学習）', '↑↓ 検索する文を選ぶ　N 表に出す組を引き直す　スペース 学習の一時停止　T 学習をやり直す　（CLIP の考え方のおもちゃ版。画像は合成した 16 × 16）');
  if (running4) for (let k = 0; k < STEPS_PER_FRAME4; k++) { lossH4.push(trainStep4(model4, opt4, 1000 + steps4)); steps4++; if (steps4 % 10 === 0) accH4.push(retrievalAcc(model4)); }
  // ---- 類似度の表（表示用の 8 組）
  let r = infoNCE(model4, showB.imgs, showB.cs, null), mx = 300, my = 190, c = 60;
  note('表示用の 8 組：行 = 文、列 = 画像。数 = 類似度（−1〜1）。対角線が正しい組', 30, 112, INK, 15);
  for (let j = 0; j < BATCH; j++) drawPix(showB.p5[j], mx + j * c + 4, my - 62, 52);
  for (let i = 0; i < BATCH; i++) {
    let row = r.S.map((rr) => rr[i] * TEMP4), best = argMax(row);   // 行 i = 文 i と各画像
    note(capText(showB.cs[i]), 30, my + i * c + c / 2 + 5, best === i ? INK : MRED, 13);
    for (let j = 0; j < BATCH; j++) { let s = row[j]; noStroke(); fill(...divCol(s)); rect(mx + j * c, my + i * c, c - 3, c - 3, 4); if (i === j) { stroke(...INK); strokeWeight(2); noFill(); rect(mx + j * c, my + i * c, c - 3, c - 3, 4); }
      noStroke(); fill(...(Math.abs(s) > 0.6 ? [255, 255, 255] : INK)); textSize(12); textAlign(CENTER, CENTER); text(fmtN(s, 2), mx + j * c + c / 2 - 1, my + i * c + c / 2 - 1); }
  }
  note('文が赤 = その行でいちばん似ている画像が、正しい画像でない', 30, my + BATCH * c + 18, DIMC, 13);
  // ---- 右：学習曲線と正解率
  let rx = 800;
  lossPlot({ x: rx + 40, y: 130, w: 400, h: 120 }, lossH4, MBLUE, 'InfoNCE 損失（対数）　学習 ' + steps4 + ' 回');
  let g = { x: rx + 40, y: 310, w: 400, h: 110, x0: 0, x1: Math.max(10, accH4.length), y0: 0, y1: 1 };
  plotAxes(g, '学習（10 回ごと）', '文から画像の検索の正解率（評価用 100 枚、20 通りの文から選ぶ）', [0, g.x1], [0, 0.5, 1]);
  stroke(...LINEC); line(g.x, gY(g, 0.05), g.x + g.w, gY(g, 0.05)); drawCurve(g, accH4, MGREEN, 2);
  note('でたらめなら 5%（灰色の線）。いま ' + fmtN((accH4[accH4.length - 1] || 0) * 100, 0) + '%', rx + 40, 452, MGREEN, 14);
  // ---- 文から画像を検索
  if (frameCount % 15 === 1 || !retr) { let qu = encTxt(model4, toIds(capText(CAPS[qCap]))).u; retr = evalSet.map((e, k) => [dotU(qu, encImg(model4, e.x).u), k]).sort((a, b) => b[0] - a[0]).slice(0, 4); }
  note('文から検索（↑↓）：「' + capText(CAPS[qCap]) + '」', rx, 500, INK, 15);
  for (let k = 0; k < 4; k++) { let e = evalSet[retr[k][1]]; if (!e.p5) e.p5 = imgToP5(e.x); drawPix(e.p5, rx + k * 112, 516, 96); note(fmtN(retr[k][0], 2) + (e.c === CAPS[qCap] ? ' ✓' : ' ✗'), rx + k * 112 + 20, 632, e.c === CAPS[qCap] ? MGREEN : MRED, 14); }
  note('評価用の 100 枚から類似度の高い順に 4 枚', rx, 660, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { qCap = (qCap + CAPS.length - 1) % CAPS.length; retr = null; }
  if (key === DOWN_ARROW) { qCap = (qCap + 1) % CAPS.length; retr = null; }
  if (key === 'n' || key === 'N') newShow(5 + frameCount);
  if (key === ' ') running4 = !running4;
  if (key === 't' || key === 'T') { initAll(1 + frameCount); retr = null; }
  return false;
}

// やってみよう
// 1. 学習の最初と後で、表の対角線はどう変わる？ まちがえやすい組（赤い文）はどんな組？
// 2. TEMP4 を 1 にすると学習はどうなる？（ちがう組を押し離す力が弱くなる）
// 3. 文の符号器を「単語の袋」（順番を捨てて足すだけ）にすると、「左に赤・右に青」と「左に青・右に赤」を区別できる？
// 4. BATCH を 2 にすると？（「ちがう組」が 1 つしかない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  CAPS = makeCaps();
  check('20 通りの説明文：どれも番号にして戻すと同じ、長さもそろう', CAPS.every((c) => fromIds(toIds(capText(c))) === capText(c) && toIds(capText(c)).length === toIds(capText(CAPS[0])).length));
  let m = newModel(3), o = optNew([m.Wi, m.E, m.Wt]); seedRng(4); let cs = shuffleArr(CAPS.slice()).slice(0, 4), imgs = cs.map(capImg);
  let worst = optGradCheck(o, () => infoNCE(m, imgs, cs, null).L, () => infoNCE(m, imgs, cs, o.G));
  check('画像と文の符号器の勾配（長さ 1 にする所も）= 中心差分（相対誤差 < 1e-4）', worst < 1e-4);
  let r = infoNCE(m, imgs, cs, null);
  check('類似度は −1/TEMP4〜1/TEMP4、各行のソフトマックスは合計 1', r.S.every((row) => row.every((s) => Math.abs(s) <= 1 / TEMP4 + 1e-9) && near(sumOf(softmaxOf(row)), 1, 1e-12)));
  seedRng(6); let fcs = shuffleArr(CAPS.slice()).slice(0, BATCH), fim = fcs.map(capImg), L0 = infoNCE(m, fim, fcs, null).L;
  for (let k = 0; k < 120; k++) trainStep4(m, o, 50 + k);
  let after = infoNCE(m, fim, fcs, null), diag = 0;
  for (let i = 0; i < BATCH; i++) if (argMax(after.S[i]) === i) diag++;
  check('120 回の学習で、決まった 8 組の InfoNCE 損失が下がる', after.L < L0);
  check('学習後、8 組の半分以上で、対角線（正しい組）がその行の最大', diag >= BATCH / 2);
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
