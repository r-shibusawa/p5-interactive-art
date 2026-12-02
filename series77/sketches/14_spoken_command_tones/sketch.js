// ============================================
// 14 音で指示する ─ キーボードで 3 つの音のメロディを弾くと、それが「指示のトークン」になって腕が動く。
// メロディは「音の高さの差（音程）」に直してから小さな分類器（ソフトマックス）に入れる → どの高さから弾いても同じ指示になる。
// はじめは決まった例で学習ずみ。1〜6 を押すと、今のメロディをその指示の例として教えられる（その場で学習し直す）
// A S D F G H J K ド〜ド（8 つの音）/ スペース か Enter 実行 / Backspace 消す / 1〜6 今のメロディを教える / R 最初の例だけに戻す
// ============================================

const NOTE_KEYS = 'asdfghjk';
const SEMI = [0, 2, 4, 5, 7, 9, 11, 12];         // ★ ド レ ミ ファ ソ ラ シ ド（半音の数）
const NOTE_NAMES = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'];
const BASE_HZ = 261.63;                          // ★ いちばん低いドの周波数
const NCLS = 6, NFEAT = 7, LR14 = 0.2;           // ★ 指示の数、特徴の数、学習率
// 指示 = 色 × 左右。はじめの例の決まり：1 つめの音程の向き（上 = 赤・下 = 緑・同じ = 黄）、2 つめの向き（上 = 右・下 = 左）
const CMDS = [[0, 1], [0, 0], [1, 1], [1, 0], [2, 1], [2, 0]];
let Wc = null, ex14 = [], melody = [], probs14 = [], world14 = null, task14 = null, run14 = false, flash = 0, lastCmd = -1, taught = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetModel(); newWorld14(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function cmdText(k) { return instrText(CMDS[k][0], CMDS[k][1]); }
function feat(mel) {                     // メロディ（半音の列、3 つ）→ 特徴。音程だけを使うので、高さをずらしても同じ
  let a = mel[1] - mel[0], b = mel[2] - mel[1];
  return [a / 6, b / 6, Math.tanh(a * 2), Math.tanh(b * 2), Math.abs(a) < 0.5 ? 1 : 0, Math.abs(b) < 0.5 ? 1 : 0, 1];
}
function softmaxRow(z) { let m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sumOf(e); return e.map((v) => v / s); }
function predict(W, f) { return softmaxRow(W.map((row) => row.reduce((s, w, j) => s + w * f[j], 0))); }
function lossGrad(W, data) {             // 交差エントロピーの平均と、W の勾配（手で書いた式：(p − one-hot) × 特徴）
  let L = 0, G = W.map((r) => r.map(() => 0));
  for (let d of data) { let f = feat(d.m), p = predict(W, f); L -= Math.log(p[d.c] + 1e-12) * d.w;
    for (let k = 0; k < NCLS; k++) { let g = (p[k] - (k === d.c ? 1 : 0)) * d.w; for (let j = 0; j < NFEAT; j++) G[k][j] += g * f[j]; } }
  let sw = sumOf(data.map((d) => d.w)); return { L: L / sw, G: G.map((r) => r.map((v) => v / sw)) };
}
function trainSteps(n) { for (let s = 0; s < n; s++) { let { G } = lossGrad(Wc, ex14); for (let k = 0; k < NCLS; k++) for (let j = 0; j < NFEAT; j++) Wc[k][j] -= LR14 * G[k][j]; } }
function ruleMelody(k) {                  // はじめの例：決まりにしたがうメロディを 1 つ作る
  let [c, s] = CMDS[k], st = rndInt(5), a = c === 0 ? 1 + rndInt(4) : c === 1 ? -(1 + rndInt(4)) : 0, b = s === 1 ? 1 + rndInt(4) : -(1 + rndInt(4));
  return [st + 4, st + 4 + a, st + 4 + a + b];
}
function resetModel() {
  seedRng(14); ex14 = []; for (let k = 0; k < NCLS; k++) for (let r = 0; r < 8; r++) ex14.push({ m: ruleMelody(k), c: k, w: 1 });
  Wc = []; for (let k = 0; k < NCLS; k++) { Wc.push([]); for (let j = 0; j < NFEAT; j++) Wc[k].push(randn() * 0.01); }
  trainSteps(400); taught = 0; probs14 = [];
}
function newWorld14(sd) { rngPush(sd); world14 = worldRand(3, 2); rngPop(); task14 = null; run14 = false; }
function hz(semi) { return BASE_HZ * Math.pow(2, semi / 12); }
function playMelody(mel, delay) { mel.forEach((s, i) => playTone(hz(s), 0.5, 0.35, 'triangle', (delay || 0) + i * 0.22)); }

function draw() {
  whiteboard();
  hudTitle('音で指示する：3 つの音のメロディを「指示のトークン」にして、腕を動かす', 'A S D F G H J K ド〜ド　スペース/Enter 実行　Backspace 消す　1〜6 今のメロディを教える　R 最初の例だけに戻す（音量は小さめ）');
  if (taught > 0) trainSteps(5);
  // ---- 鍵盤
  let kx = 30, ky = 110, kw = 56, kh = 150;
  for (let i = 0; i < 8; i++) {
    let on = melody.length && melody[melody.length - 1] === SEMI[i] && flash > 0;
    stroke(...LINEC); fill(...(on ? [200, 220, 250] : [255, 255, 255])); rect(kx + i * kw, ky, kw - 4, kh, 0, 0, 6, 6);
    noStroke(); fill(...INK); textSize(14); textAlign(CENTER, BASELINE); text(NOTE_NAMES[i], kx + i * kw + kw / 2 - 2, ky + kh - 30); fill(...DIMC); textSize(13); text(NOTE_KEYS[i].toUpperCase(), kx + i * kw + kw / 2 - 2, ky + kh - 10);
  }
  if (flash > 0) flash--;
  // ---- メロディ（譜面のように）
  let my = 300; note('いまのメロディ（最後の 3 音）', kx, my, INK, 14);
  stroke(...GRIDC); for (let s = 0; s <= 12; s += 2) line(kx, my + 120 - s * 8, kx + 300, my + 120 - s * 8);
  melody.forEach((s, i) => { noStroke(); fill(...MBLUE); circle(kx + 60 + i * 90, my + 120 - s * 8, 18); note(NOTE_NAMES[SEMI.indexOf(s)], kx + 50 + i * 90, my + 152, DIMC, 12); });
  if (melody.length === 3) {
    let f = feat(melody), a = melody[1] - melody[0], b = melody[2] - melody[1];
    stroke(...MORNG); strokeWeight(2); for (let i = 0; i < 2; i++) arrowLine(kx + 60 + i * 90 + 10, my + 120 - melody[i] * 8, kx + 60 + (i + 1) * 90 - 10, my + 120 - melody[i + 1] * 8);
    note('音程（半音）：' + (a > 0 ? '+' : '') + a + '、' + (b > 0 ? '+' : '') + b + '　← 分類器に入るのはこれ（高さそのものは入らない）', kx, my + 182, MORNG, 13);
    if (!probs14.length || frameCount % 10 === 0) probs14 = predict(Wc, f);
  } else note('あと ' + (3 - melody.length) + ' 音', kx, my + 182, DIMC, 13);
  // ---- 指示の確率
  let px = 30, py = 520; note('どの指示か（ソフトマックスの確率）', px, py, INK, 14);
  for (let k = 0; k < NCLS; k++) {
    let p = melody.length === 3 && probs14.length ? probs14[k] : 0, y = py + 14 + k * 30, best = melody.length === 3 && k === argMax(probs14);
    note((k + 1) + '  ' + cmdText(k), px, y + 17, best ? MBLUE : INK, 13);
    noStroke(); fill(...(best ? MBLUE : [170, 180, 200])); rect(px + 250, y + 4, 200 * p, 16, 3); note(fmtN(p, 2), px + 258 + 200 * p, y + 17, DIMC, 12);
  }
  // ---- 机と腕
  let vw = { x: 720, y: 120, s: 380 };
  if (run14 && task14 !== null) { let bi = blockOf(world14, CMDS[task14][0]), xi = sideBox(world14, CMDS[task14][1]); worldStep(world14, expertAct(world14, bi, xi)); if (world14.blocks[bi].inBox === xi && world14.held < 0) run14 = false; }
  drawTable(vw, world14);
  note(task14 !== null ? '実行中の指示：「' + cmdText(task14) + '」' + (run14 ? '' : '　おわり') : 'メロディを弾いて、スペースで実行', vw.x, vw.y - 12, task14 !== null ? MBLUE : DIMC, 15);
  let lines = ['腕の動きは、決まった手順のお手本（05 と同じ）。この作品で学ぶのは、', 'メロディ → 指示 の対応だけ。はじめの決まり：1 つめの音程が上がる = 赤、', '下がる = 緑、同じ = 黄。2 つめが上がる = 右、下がる = 左', '1〜6 で教えると、自分の決まりに変えられる（教えた数 ' + taught + '）'];
  lines.forEach((t, i) => note(t, vw.x - 60, vw.y + vw.s + 84 + i * 22, DIMC, 13));
  drawSelfTest();
}
function keyPressed() {
  startAudio();
  let lk = typeof key === 'string' ? key.toLowerCase() : '', ni = lk.length === 1 ? NOTE_KEYS.indexOf(lk) : -1;
  if (ni >= 0) { melody.push(SEMI[ni]); if (melody.length > 3) melody.shift(); playTone(hz(SEMI[ni]), 0.5, 0.4, 'triangle'); flash = 12; probs14 = []; }
  else if ((key === ' ' || key === 'Enter') && melody.length === 3) {
    let p = predict(Wc, feat(melody)), k = argMax(p);
    if (world14.blocks[blockOf(world14, CMDS[k][0])].inBox >= 0) newWorld14(frameCount);   // もう箱に入っていたら新しい場面
    task14 = k; lastCmd = k; run14 = true; playMelody(melody, 0);
  }
  else if (key === 'Backspace') melody = [];
  else if (['1', '2', '3', '4', '5', '6'].includes(key) && melody.length === 3) { ex14.push({ m: melody.slice(), c: +key - 1, w: 4 }); taught++; trainSteps(50); probs14 = []; playTone(880, 0.3, 0.15, 'sine'); }
  else if (key === 'r' || key === 'R') { resetModel(); melody = []; newWorld14(1); }
  return false;
}
function mousePressed() { startAudio(); }

// やってみよう
// 1. ド ミ ソ と ソ シ レ（上のド）は同じ指示になる？ どうして？
// 2. ド ド ド を弾くと、どの指示の確率が高い？（はじめの例にない形）
// 3. 自分の決まり（たとえば ド レ ド = 赤を左）を 1〜6 で 2〜3 回教えてみよう
// 4. feat に「最初の音の高さ」を足すと、何が変わる？（同じメロディを高く弾くと、別の指示になる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tr = [[0, 4, 7], [5, 9, 12], [3, 3, 1]].every((m) => { let a = feat(m), b = feat(m.map((v) => v + 5)); return a.every((v, i) => v === b[i]); });
  check('高さを 5 半音ずらしても、特徴は同じ（音程だけを見る）', tr);
  seedRng(3); let W = [], data = []; for (let k = 0; k < NCLS; k++) { W.push([]); for (let j = 0; j < NFEAT; j++) W[k].push(randn() * 0.5); } for (let k = 0; k < NCLS; k++) data.push({ m: ruleMelody(k), c: k, w: 1 + k % 2 });
  check('ソフトマックスの確率は 0 以上で、合計 1', predict(W, feat([2, 5, 1])).every((p) => p >= 0) && near(sumOf(predict(W, feat([2, 5, 1]))), 1, 1e-12));
  let { G } = lossGrad(W, data), worst = 0, h = 1e-6;
  for (let k = 0; k < NCLS; k++) for (let j = 0; j < NFEAT; j++) { let o = W[k][j]; W[k][j] = o + h; let lp = lossGrad(W, data).L; W[k][j] = o - h; let lm = lossGrad(W, data).L; W[k][j] = o; worst = Math.max(worst, Math.abs((lp - lm) / (2 * h) - G[k][j]) / (Math.abs(G[k][j]) + 1e-8)); }
  check('手で書いた勾配 = 損失の中心差分（相対誤差 < 1e-5）', worst < 1e-5);
  resetModel(); let L0 = (() => { let Wz = Wc.map((r) => r.map(() => 0)); return lossGrad(Wz, ex14).L; })();
  check('400 回の学習で、損失が最初（ln 6）から 1/10 以下に下がる', near(L0, Math.log(6), 1e-9) && lossGrad(Wc, ex14).L < L0 / 10);
  seedRng(99); let ok = 0; for (let r = 0; r < 60; r++) { let k = r % NCLS, m = ruleMelody(k); if (argMax(predict(Wc, feat(m))) === k) ok++; }
  check('決まりにしたがう新しいメロディ 60 個を、9 割以上正しく分類する', ok >= 54);
  let allOk = CMDS.every(([c, s], k) => { rngPush(7); let w = worldRand(3, 2); rngPop(); let bi = blockOf(w, c), xi = sideBox(w, s); for (let t = 0; t < 200; t++) worldStep(w, expertAct(w, bi, xi)); return w.blocks[bi].inBox === xi; });
  check('6 つの指示どれでも、お手本の腕はブロックを指示どおりの箱に入れる', allOk);
  Wc = null; ex14 = [];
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は 0.2 以下
const MASTER = 0.12;                   // ★ 全体の音量（0.2 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.2, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの音：すぐ立ち上がって指数的に消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.01); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 30, 8000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
