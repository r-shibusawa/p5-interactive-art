// ============================================
// 03 注意のしくみ ─ クエリ（さがしているもの）とキー（各トークンの名札）の内積 → ソフトマックスで重み（合計 1）→ 値の重みつき和。
// 左上：2 つのトークンで手計算できる例。右：「赤いブロック」という言葉のクエリが、画像の 16 枚のパッチのどこに注意するかの熱マップ。
// 左下：文のトークンどうしの注意。因果マスク（未来の語を見ない）と、頭を 2 つに分けるマルチヘッド
// 1〜5 さがす色の言葉 / ↑↓ 温度（小さいほど 1 か所に集中）/ ← → 2 トークンの例のクエリを回す / M 因果マスク / H 頭の数 1 ⇔ 2 / R 別の場面
// ============================================

const DSEQ = 8;                 // ★ 左下の文のトークンの長さ
const SENT3 = '赤いブロックを青い箱に入れて';   // ★ 左下の文
const TEMPS = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 3];   // ★ 熱マップの温度
let colorWord = 0, tempIdx = 2, qAngle = 0, causalOn = true, nHeads = 2, scene3 = null, img3 = null, pimg3 = null, seqW = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newScene3(31);
  seedRng(8); seqW = makeSeqWeights();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newScene3(sd) { seedRng(sd); scene3 = sceneItems(worldRand(3, 2)).filter((it) => it.kind !== 2); img3 = renderScene(scene3); pimg3 = imgToP5(img3); }
// ---- 2 トークンの例：d = 2 の小さなベクトル
function attnSmall(q, K, V) {           // スコア = q·k/√d → ソフトマックス → Σ 重み × 値
  let d = q.length, s = K.map((k) => (q[0] * k[0] + q[1] * k[1]) / Math.sqrt(d)), a = softmaxOf(s);
  return { s, a, out: [a[0] * V[0][0] + a[1] * V[1][0], a[0] * V[0][1] + a[1] * V[1][1]] };
}
// ---- 言葉のクエリと、パッチのキー（ここでは手で決める。07 ではこれを学習する）
// キー = パッチの中に 5 つの色の画素がそれぞれ何割あるか（5 つの数）、クエリ = 言葉の色のところだけ 1
function patchKeys(img) {
  return cutPatches(img, 4).map((v) => { let m = [0, 0, 0, 0, 0];
    for (let p = 0; p < 16; p++) for (let c = 0; c < 5; c++) if (Math.abs(v[p * 3] * 255 - COLRGB[c][0]) < 1 && Math.abs(v[p * 3 + 1] * 255 - COLRGB[c][1]) < 1 && Math.abs(v[p * 3 + 2] * 255 - COLRGB[c][2]) < 1) m[c] += 1 / 16;
    return m; });
}
function wordQuery(ci) { return [0, 1, 2, 3, 4].map((c) => (c === ci ? 1 : 0)); }
function patchAttn(img, ci, temp) { let K = patchKeys(img), q = wordQuery(ci); return softmaxOf(K.map((k) => k.reduce((s, x, c) => s + x * q[c], 0) / temp)); }
// ---- 文の注意：頭（ヘッド）ごとに Wq, Wk, Wv（d × d/H）を持ち、出力をつなげる
function makeSeqWeights() { let W = []; for (let h = 0; h < 2; h++) W.push({ q: randArr(DSEQ * DSEQ, 1), k: randArr(DSEQ * DSEQ, 1), v: randArr(DSEQ * DSEQ, 1) }); return { E: randArr(VOCAB.length * DSEQ, 1), W }; }
function seqX(ids, E) { let n = ids.length, X = new Float64Array(n * DSEQ); ids.forEach((id, i) => { let pe = posEnc(i, DSEQ); for (let t = 0; t < DSEQ; t++) X[i * DSEQ + t] = E[id * DSEQ + t] + pe[t]; }); return X; }
function multiHead(X, n, d, H, W, causal) {   // 頭 h は列 h·dh〜(h+1)·dh を使う（dh = d/H）。戻り値 { A: 頭ごとの重み, Y: つなげた出力（残差なし） }
  let dh = d / H, As = [], Y = new Float64Array(n * d);
  for (let h = 0; h < H; h++) {
    let sub = (M) => { let o = new Float64Array(d * dh); for (let s = 0; s < d; s++) for (let t = 0; t < dh; t++) o[s * dh + t] = M[s * d + h * dh + t]; return o; };
    let Q = matMul(X, sub(W[h].q), n, d, dh), K = matMul(X, sub(W[h].k), n, d, dh), V = matMul(X, sub(W[h].v), n, d, dh), A = [];
    for (let i = 0; i < n; i++) {
      let s = new Float64Array(n);
      for (let j = 0; j < n; j++) { if (causal && j > i) { s[j] = -Infinity; continue; } let z = 0; for (let t = 0; t < dh; t++) z += Q[i * dh + t] * K[j * dh + t]; s[j] = z / Math.sqrt(dh); }
      let a = softmaxOf(s); A.push(a);
      for (let t = 0; t < dh; t++) { let z = 0; for (let j = 0; j < n; j++) z += a[j] * V[j * dh + t]; Y[i * d + h * dh + t] = z; }
    }
    As.push(A);
  }
  return { A: As, Y };
}

function draw() {
  whiteboard();
  hudTitle('注意のしくみ：クエリとキーの内積 → ソフトマックス → 値の重みつき和', '1〜5 さがす色の言葉　↑↓ 温度　← → 2 トークンの例のクエリを回す　M 因果マスク　H 頭の数 1 ⇔ 2　R 別の場面');
  // ---- 左上：2 トークンの手計算
  let q = [Math.cos(qAngle), Math.sin(qAngle)], K = [[1, 0], [0, 1]], V = [[1, 2], [3, 4]], r = attnSmall(q, K, V), x0 = 30, y0 = 100;
  panelBox(x0 - 6, y0, 560, 250);
  note('① 2 つのトークンで手計算（d = 2、← → でクエリを回す）', x0 + 8, y0 + 24, INK, 15);
  let rows = [['', 'キー k', '値 v', 'スコア q·k/√2', '重み（合計 1）'],
    ['トークン 1', '(1, 0)', '(1, 2)', fmtN(r.s[0], 3), fmtN(r.a[0], 3)], ['トークン 2', '(0, 1)', '(3, 4)', fmtN(r.s[1], 3), fmtN(r.a[1], 3)]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) note(rows[i][j], x0 + 10 + [0, 100, 170, 240, 390][j], y0 + 60 + i * 26, i === 0 ? DIMC : INK, 14);
  note('クエリ q = (' + fmtN(q[0]) + ', ' + fmtN(q[1]) + ')', x0 + 10, y0 + 158, MBLUE, 15);
  note('出力 = ' + fmtN(r.a[0], 3) + ' × (1, 2) + ' + fmtN(r.a[1], 3) + ' × (3, 4) = (' + fmtN(r.out[0], 3) + ', ' + fmtN(r.out[1], 3) + ')', x0 + 10, y0 + 186, MORNG, 15);
  note('重み = exp(スコア) / 合計。スコアが大きいトークンの値ほど多く混ざる', x0 + 10, y0 + 216, DIMC, 13);
  // ---- 右：言葉 → パッチの熱マップ
  let temp = TEMPS[tempIdx], A = patchAttn(img3, colorWord, temp), gx = 640, gy = 100, cell = 20;
  note('② 「' + COLNAME[colorWord] + (colorWord < 3 ? 'ブロック' : '箱') + '」のクエリが、画像のどのパッチに注意するか（温度 ' + temp + '）', gx, gy + 4, INK, 15);
  drawPix(pimg3, gx, gy + 20, IMG * cell);
  for (let k = 0; k < 16; k++) { let px = gx + (k % 4) * 4 * cell, py = gy + 20 + Math.floor(k / 4) * 4 * cell; noFill(); stroke(...MBLUE, 255 * clampv(A[k] * 2, 0, 1)); strokeWeight(2 + 8 * A[k]); rect(px + 3, py + 3, 4 * cell - 6, 4 * cell - 6, 4); }
  let hx = gx + IMG * cell + 30;
  for (let k = 0; k < 16; k++) { let px = hx + (k % 4) * 58, py = gy + 20 + Math.floor(k / 4) * 58; noStroke(); fill(...heatCol(A[k])); rect(px, py, 54, 54, 4); fill(...(A[k] > 0.5 ? [255, 255, 255] : INK)); textSize(13); textAlign(CENTER, CENTER); text(fmtN(A[k], 3), px + 27, py + 27); }
  note('キー = パッチの中の 5 色それぞれの割合、クエリ = 言葉の色のところだけ 1', gx, gy + 390, DIMC, 13);
  note('（ここでは手で決めた。07 では、これを学習で作る）', gx, gy + 410, DIMC, 13);
  note('いちばん注意したパッチ：' + argMax(A) + '（重み ' + fmtN(A[argMax(A)], 3) + '）', gx, gy + 360, MBLUE, 14);
  // ---- 左下：文のトークンどうし（因果マスク・マルチヘッド）
  let ids = toIds(SENT3), n = ids.length, mh = multiHead(seqX(ids, seqW.E), n, DSEQ, nHeads, seqW.W, causalOn), bx = 30, by = 400, c = 30;
  note('③ 文「' + SENT3 + '」のトークンどうし：' + (causalOn ? '因果マスクあり（右上 = 未来は 0）' : 'マスクなし（全部を見る）') + '、頭 ' + nHeads + ' つ', bx, by, INK, 15);
  for (let h = 0; h < nHeads; h++) {
    let ox = bx + 80 + h * (n * c + 110), oy = by + 24;
    note('頭 ' + (h + 1), ox, oy + 2, MBLUE, 13);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let a = mh.A[h][i][j]; noStroke(); fill(...(causalOn && j > i ? [232, 232, 232] : heatCol(a))); rect(ox + j * c, oy + 10 + i * c, c - 2, c - 2, 3); fill(...(a > 0.5 ? [255, 255, 255] : INK)); textSize(10); textAlign(CENTER, CENTER); text(causalOn && j > i ? '' : fmtN(a, 2), ox + j * c + c / 2 - 1, oy + 10 + i * c + c / 2 - 1); }
    if (h === 0) { fill(...INK); textSize(12); textAlign(RIGHT, CENTER); for (let i = 0; i < n; i++) text(VOCAB[ids[i]], ox - 4, oy + 10 + i * c + c / 2); }
  }
  note('次の語を 1 つずつ作るモデルは、まだ書いていない未来の語を見てはいけない → 因果マスク（スコアを −∞ にして重み 0）', bx, by + 290, DIMC, 13);
  note('マルチヘッド：ベクトルを ' + nHeads + ' つに分けて別々の注意をとり、つなげる。頭ごとにちがう関係を見られる（重みは学習前の乱数）', bx, by + 310, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4', '5'].includes(key)) colorWord = +key - 1;
  if (key === UP_ARROW) tempIdx = Math.min(TEMPS.length - 1, tempIdx + 1);
  if (key === DOWN_ARROW) tempIdx = Math.max(0, tempIdx - 1);
  if (key === RIGHT_ARROW) qAngle += Math.PI / 8;
  if (key === LEFT_ARROW) qAngle -= Math.PI / 8;
  if (key === 'm' || key === 'M') causalOn = !causalOn;
  if (key === 'h' || key === 'H') nHeads = nHeads === 1 ? 2 : 1;
  if (key === 'r' || key === 'R') newScene3(31 + frameCount);
  return false;
}

// やってみよう
// 1. ① で q = (1, 0) のとき重みは？ q を (−1, 0) にすると？（← → で回す）
// 2. ② の温度を 1 にすると熱マップはどうなる？ 0.02 にすると？
// 3. ③ でマスクを外すと、1 行目（最初の語）は何を見るようになる？
// 4. ③ で頭を 1 つにすると、ベクトルを分けないぶん 1 つの頭の地図はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(2); let rowsOk = true;
  for (let k = 0; k < 50; k++) { let v = Array.from({ length: 7 }, () => randn() * 5); if (k % 3 === 0) v[2] = -Infinity; let a = softmaxOf(v); if (!near(sumOf(a), 1, 1e-12) || a.some((x) => x < 0)) rowsOk = false; }
  check('ソフトマックス：50 通り、どれも 0 以上で合計 1（−∞ が混じっても）', rowsOk);
  let r = attnSmall([1, 0], [[1, 0], [0, 1]], [[1, 2], [3, 4]]), e = Math.exp(1 / Math.SQRT2), a1 = e / (e + 1);
  check('2 トークンの例：出力 = 手計算 (a1·1 + a2·3, a1·2 + a2·4)、a1 = e^(1/√2) / (e^(1/√2) + 1)', near(r.out[0], a1 * 1 + (1 - a1) * 3, 1e-12) && near(r.out[1], a1 * 2 + (1 - a1) * 4, 1e-12));
  seedRng(8); let W = makeSeqWeights(), ids = toIds(SENT3), n = ids.length, X = seqX(ids, W.E), cm = multiHead(X, n, DSEQ, 2, W.W, true), fut = true;
  for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cm.A[h][i][j] !== 0) fut = false;
  check('因果マスク：未来のトークンへの重みはちょうど 0、1 行目は自分だけ（重み 1）', fut && cm.A[0][0][0] === 1 && cm.A[1][0][0] === 1);
  let one = multiHead(X, n, DSEQ, 1, W.W, true), single = attnFwd(X, n, DSEQ, W.W[0].q, W.W[0].k, W.W[0].v, true), same = true;
  for (let i = 0; i < n * DSEQ; i++) if (!near(one.Y[i], single.Y[i] - X[i], 1e-10)) same = false;
  check('頭 1 つのマルチヘッド = 1 つの頭の注意（残差を引いて）', same);
  let gq = new Float64Array(64), gk = new Float64Array(64), gv = new Float64Array(64), R = randArr(n * DSEQ, 1);
  let lossOf = () => { let c = attnFwd(X, n, DSEQ, W.W[0].q, W.W[0].k, W.W[0].v, true); let s = 0; for (let i = 0; i < R.length; i++) s += R[i] * c.Y[i]; return s; };
  attnBwd(attnFwd(X, n, DSEQ, W.W[0].q, W.W[0].k, W.W[0].v, true), R, gq, gk, gv); let worst = 0, h = 1e-6;
  for (let [P, G] of [[W.W[0].q, gq], [W.W[0].k, gk], [W.W[0].v, gv]]) for (let i of [0, 9, 27, 40, 63]) { let k = P[i]; P[i] = k + h; let lp = lossOf(); P[i] = k - h; let lm = lossOf(); P[i] = k; let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-8, Math.abs(fd) + Math.abs(G[i]))); }
  check('注意の逆伝播（Wq・Wk・Wv の勾配）= 中心差分（相対誤差 < 1e-4）', worst < 1e-4);
  seedRng(31); let sc = sceneItems(worldRand(3, 2)).filter((it) => it.kind !== 2), im = renderScene(sc), hit = true;
  for (let ci = 0; ci < 5; ci++) { let A = patchAttn(im, ci, 0.05), k = argMax(A), P = cutPatches(im, 4)[k], has = false; for (let q = 0; q < P.length; q += 3) if (P[q] === COLRGB[ci][0] / 255 && P[q + 1] === COLRGB[ci][1] / 255) has = true; if (!has) hit = false; }
  check('5 つの色の言葉：いちばん注意したパッチに、その色の物がある', hit);
  let mx = TEMPS.map((t) => Math.max(...patchAttn(im, 0, t)));
  check('温度を下げるほど、いちばん大きい重みが大きくなる（集中する）', mx.every((v, i) => i === 0 || v <= mx[i - 1] + 1e-12));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
