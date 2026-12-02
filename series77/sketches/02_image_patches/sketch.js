// ============================================
// 02 画像をパッチに ─ 16 × 16 の机の画像を正方形のパッチに切り、1 枚ずつ「数の並び → 掛け算でベクトル」にして 1 つのトークンにする。
// ただのベクトルの集まりでは「どこにあったか」がわからないので、位置の情報（サイン・コサイン）を足す。
// 右の表 = トークンどうしの似ている度合い（コサイン類似度）。何もない机のパッチは、位置の情報がないと全部同じになってしまう
// （小さな窓をずらして同じ計算をする畳み込みはシリーズ 68 の 10。パッチに切って掛けるのは「窓の幅 = ずらす幅」の畳み込みと同じ計算）
// ↑↓ パッチの大きさ（2・4・8）/ P 位置の情報 あり ⇔ なし / ← → 画像をパッチ 1 枚ぶんずらす / クリック パッチを選ぶ / R 別の場面
// ============================================

const PDIM = 8;                 // ★ トークン 1 つのベクトルの長さ
const POS_GAIN = 1.0;           // ★ 位置の情報の強さ（大きいほど位置が効く）
let psz = 4, usePos = true, shiftK = 0, scene2 = null, selTok = 5, sceneSeed2 = 72, tok2 = null, simM = null, pimg2 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newScene2(72);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newScene2(sd) { sceneSeed2 = sd; seedRng(sd); let w = worldRand(3, 2); scene2 = sceneItems(w).filter((it) => it.kind !== 2); rebuild(); }
function projW(ps) { rngPush(100 + ps); let W = randArr(ps * ps * 3 * PDIM, 1 / Math.sqrt(ps * ps * 3)); rngPop(); return W; }   // パッチ → ベクトルの重み（大きさごとに種で決まる乱数）
function rollImg(img, k) {               // 画像を右へ k 画素ずらす（はみ出した分は左から出てくる）
  let out = new Float64Array(img.length);
  for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) for (let c = 0; c < 3; c++) out[(y * IMG + ((x + k) % IMG + IMG) % IMG) * 3 + c] = img[(y * IMG + x) * 3 + c];
  return out;
}
function pos2(r, c) {                    // 2 次元の位置：前半に行、後半に列のサイン・コサイン
  let a = posEnc(r, PDIM / 2), b = posEnc(c, PDIM / 2), v = new Float64Array(PDIM);
  for (let t = 0; t < PDIM / 2; t++) { v[t] = a[t] * POS_GAIN; v[PDIM / 2 + t] = b[t] * POS_GAIN; }
  return v;
}
function embedPatches(img, ps, W, withPos) {   // 各パッチ：(画素 − 机の色) を 1 列に → W を掛ける → (位置を足す)
  let n = IMG / ps, out = [], P = cutPatches(img, ps), L = ps * ps * 3;
  P.forEach((v, k) => {
    let o = new Float64Array(PDIM);
    for (let t = 0; t < PDIM; t++) { let z = 0; for (let q = 0; q < L; q++) z += (v[q] - TABLE_RGB[q % 3] / 255) * W[q * PDIM + t]; o[t] = z; }
    if (withPos) { let pe = pos2(Math.floor(k / n), k % n); for (let t = 0; t < PDIM; t++) o[t] += pe[t]; }
    out.push(o);
  });
  return out;
}
function cosSim(a, b) { let s = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return na > 1e-20 && nb > 1e-20 ? s / Math.sqrt(na * nb) : (na <= 1e-20 && nb <= 1e-20 ? 1 : 0); }
function rebuild() {
  let img = rollImg(renderScene(scene2), shiftK * psz); pimg2 = imgToP5(img);
  tok2 = embedPatches(img, psz, projW(psz), usePos);
  simM = tok2.map((a) => tok2.map((b) => cosSim(a, b)));
  selTok = clampv(selTok, 0, tok2.length - 1);
}

function draw() {
  whiteboard();
  hudTitle('画像をパッチに：切って、ベクトルにして、位置の情報を足す', '↑↓ パッチの大きさ（2・4・8）　P 位置の情報 あり ⇔ なし　← → 画像をパッチ 1 枚ぶんずらす　クリック パッチを選ぶ　R 別の場面');
  let n = IMG / psz, cell = 22, ix = 30, iy = 110;
  drawPix(pimg2, ix, iy, IMG * cell);
  stroke(255, 255, 255, 200); strokeWeight(1);
  for (let k = 1; k < n; k++) { line(ix + k * psz * cell, iy, ix + k * psz * cell, iy + IMG * cell); line(ix, iy + k * psz * cell, ix + IMG * cell, iy + k * psz * cell); }
  let sr = Math.floor(selTok / n), sc = selTok % n; stroke(...MRED); strokeWeight(3); noFill(); rect(ix + sc * psz * cell, iy + sr * psz * cell, psz * cell, psz * cell);
  note('パッチ ' + psz + ' × ' + psz + ' 画素 → ' + n + ' × ' + n + ' = ' + tok2.length + ' トークン（1 つは ' + psz * psz * 3 + ' 個の数 → 長さ ' + PDIM + ' のベクトル）', ix, iy + IMG * cell + 28, INK, 15);
  note('位置の情報：' + (usePos ? 'あり（P で消す）' : 'なし（P で足す）') + '　ずらし：' + shiftK + ' 枚', ix, iy + IMG * cell + 52, usePos ? MBLUE : MRED, 15);
  note('トークン数が 4 倍になると、注意の計算（全部の組）は 16 倍', ix, iy + IMG * cell + 76, DIMC, 13);
  // ---- まん中：選んだトークン
  let mx = 410, my = 120;
  note('パッチ ' + selTok + '（行 ' + sr + '・列 ' + sc + '）', mx, my, INK, 15);
  let v = tok2[selTok];
  for (let t = 0; t < PDIM; t++) { noStroke(); fill(...divCol(v[t] / 2)); rect(mx, my + 14 + t * 30, 120, 26, 4); fill(...INK); textSize(13); textAlign(CENTER, CENTER); text(fmtN(v[t], 3), mx + 60, my + 27 + t * 30); }
  if (usePos) { let pe = pos2(sr, sc); note('位置の分', mx + 130, my + 8, MBLUE, 12); for (let t = 0; t < PDIM; t++) note(fmtN(pe[t], 2), mx + 136, my + 32 + t * 30, MBLUE, 12); }
  let same = 0; for (let j = 0; j < tok2.length; j++) if (j !== selTok && simM[selTok][j] > 0.9999) same++;
  note('これと同じ：' + same + ' 個', mx, my + 270, same ? MRED : MGREEN, 15);
  note(same ? '中身が同じ（何もない' : 'どれも区別できる。', mx, my + 292, DIMC, 13); note(same ? '机など）で位置もないと' : '位置の情報が', mx, my + 310, DIMC, 13); note(same ? '区別できない' : '効いている', mx, my + 328, DIMC, 13);
  // ---- 右：似ている度合いの表
  let N = tok2.length, gx = 640, gy = 120, gs = Math.min(width - gx - 30, height - gy - 100), c = gs / N;
  note('トークンどうしのコサイン類似度（' + N + ' × ' + N + '、青 = 似ている、赤 = 反対向き）', gx, gy - 14, INK, 14);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { noStroke(); fill(...divCol(simM[i][j])); rect(gx + j * c, gy + i * c, Math.max(1, c - (c > 4 ? 0.5 : 0)), Math.max(1, c - (c > 4 ? 0.5 : 0))); }
  stroke(...MRED); strokeWeight(2); noFill(); rect(gx, gy + selTok * c, N * c, c);
  note('選んだ行（赤枠）：' + (usePos ? '近いパッチほど似る（位置の情報）' : '同じ中身のパッチは全部 1.00'), gx, gy + gs + 24, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let cell = 22, n = IMG / psz;
  if (mouseX >= 30 && mouseX < 30 + IMG * cell && mouseY >= 110 && mouseY < 110 + IMG * cell) selTok = Math.floor((mouseY - 110) / (psz * cell)) * n + Math.floor((mouseX - 30) / (psz * cell));
}
function keyPressed() {
  if (key === UP_ARROW) psz = psz === 2 ? 4 : 8;
  if (key === DOWN_ARROW) psz = psz === 8 ? 4 : 2;
  if (key === 'p' || key === 'P') usePos = !usePos;
  if (key === RIGHT_ARROW) shiftK = (shiftK + 1) % (IMG / psz);
  if (key === LEFT_ARROW) shiftK = (shiftK + IMG / psz - 1) % (IMG / psz);
  if (key === 'r' || key === 'R') newScene2(sceneSeed2 + 1);
  rebuild();
  return false;
}

// やってみよう
// 1. P で位置の情報を消すと、右の表はどうなる？ 何もない机のパッチどうしは？
// 2. 位置なしで ← → ずらすと、選んだトークンの中身はどうなる？（表の行と列が並び替わるだけ）
// 3. パッチを 2 にすると、ブロック（3 × 3 画素）は何枚のパッチにまたがる？ 8 にすると？
// 4. POS_GAIN を 0.2 や 3 にして、表の模様をくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(11); let img = renderScene(sceneItems(worldRand(3, 2))), ok = true;
  for (let ps of [2, 4, 8]) { let P = cutPatches(img, ps), n = IMG / ps;
    if (P.length !== n * n) ok = false;
    P.forEach((v, k) => { for (let q = 0; q < v.length; q++) { let p = Math.floor(q / 3), y = Math.floor(k / n) * ps + Math.floor(p / ps), x = (k % n) * ps + p % ps; if (v[q] !== img[(y * IMG + x) * 3 + q % 3]) ok = false; } }); }
  check('パッチの大きさ 2・4・8：枚数 (16/大きさ)²、並べ直すと元の画像', ok);
  let W = projW(4), a = embedPatches(img, 4, W, false), b = embedPatches(img, 4, W, true), empty = [];
  cutPatches(img, 4).forEach((v, k) => { if (v.every((x, q) => x === TABLE_RGB[q % 3] / 255)) empty.push(k); });
  check('位置なし：何もない机のパッチ（2 枚以上）は全部同じベクトル', empty.length >= 2 && empty.every((k) => a[k].every((x, t) => x === a[empty[0]][t])));
  let distinct = true; for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) if (cosSim(b[i], b[j]) > 0.9999) distinct = false;
  check('位置あり：16 個のトークンが全部ちがう', distinct);
  let sh = embedPatches(rollImg(img, 4), 4, W, false), perm = true;
  for (let k = 0; k < 16; k++) { let r = Math.floor(k / 4), c = k % 4; if (!sh[r * 4 + (c + 1) % 4].every((x, t) => near(x, a[k][t], 1e-12))) perm = false; }
  check('位置なしで 1 枚ずらすと、トークンは並び替わるだけ', perm);
  let conv = true;                                            // 窓 4・ずらし幅 4 の畳み込みで同じ答えになるか
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let t = 0; t < PDIM; t++) {
    let z = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let ch = 0; ch < 3; ch++) z += (img[((r * 4 + y) * IMG + c * 4 + x) * 3 + ch] - TABLE_RGB[ch] / 255) * W[((y * 4 + x) * 3 + ch) * PDIM + t];
    if (!near(z, a[r * 4 + c][t], 1e-12)) conv = false; }
  check('パッチの埋め込み = 窓 4・ずらし幅 4 の畳み込み', conv);
  let pes = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) pes.push(pos2(r, c));
  let pd = pes.every((p, i) => p.every((x) => Math.abs(x) <= POS_GAIN + 1e-12) && pes.every((q, j) => j === i || p.some((x, t) => Math.abs(x - q[t]) > 1e-6)));
  check('位置の情報：8 × 8 の場所が全部ちがい、大きさは POS_GAIN 以下', pd);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
