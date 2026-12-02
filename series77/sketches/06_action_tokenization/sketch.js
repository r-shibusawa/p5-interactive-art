// ============================================
// 06 行動をトークンに ─ 言葉のモデルで行動も出すには、腕の動きの列を「トークン（整数）」にする。2 つの方法をくらべる。
// 区間分け：各時刻の値を B 個の区間のどれかに → 時刻の数だけトークンが要る（区間に分けて次を選ぶ生成はシリーズ 75 の 12）。
// DCT：動きの列を周波数の成分（ゆっくりした成分から順）に変え、大事な前の k 個だけを丸めて残す → 少ないトークンで同じくらい正確に
// （FAST の考え方のおもちゃ版。本物はさらに、よく出る並びを 1 つのトークンにまとめる）
// ↑↓ 区間の数 B / ← → 残す成分の数 k / Q 丸めの細かさ / R 別の動き
// ============================================

const NSTEP = 48;               // ★ 1 かたまり（チャンク）の時刻の数
const BIN_LIST = [4, 8, 16, 32, 64, 128, 256];   // ★ 区間の数の候補
const Q_LIST = [0.002, 0.01, 0.05];              // ★ DCT の成分を丸める幅
let traj = [[], []], binIdx = 3, kKeep = 6, qIdx = 1, trajSeed = 6, curves = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newTraj(6);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newTraj(sd) {                  // お手本の専門家が「ブロックをつかんで箱へ」運ぶ手先の位置の列（x と y）
  trajSeed = sd; seedRng(sd); let w = worldRand(3, 2), bi = rndInt(3), xi = rndInt(2); traj = [[], []];
  for (let t = 0; t < NSTEP; t++) { traj[0].push(w.ex); traj[1].push(w.ey); worldStep(w, expertAct(w, bi, xi)); }
  curves = errCurves();
}
function dctOf(x) {                     // DCT-II（正規直交）：X_k = s_k Σ x_n cos(π (n + ½) k / N)
  let N = x.length, out = new Float64Array(N);
  for (let k = 0; k < N; k++) { let s = 0; for (let n = 0; n < N; n++) s += x[n] * Math.cos(Math.PI * (n + 0.5) * k / N); out[k] = s * Math.sqrt((k === 0 ? 1 : 2) / N); }
  return out;
}
function idctOf(X) {                    // 逆変換（DCT-III）：x_n = Σ s_k X_k cos(π (n + ½) k / N)
  let N = X.length, out = new Float64Array(N);
  for (let n = 0; n < N; n++) { let s = 0; for (let k = 0; k < N; k++) s += X[k] * Math.sqrt((k === 0 ? 1 : 2) / N) * Math.cos(Math.PI * (n + 0.5) * k / N); out[n] = s; }
  return out;
}
function binTokens(x, B) { return x.map((v) => clampv(Math.floor(v * B), 0, B - 1)); }    // 0〜1 の値 → 0〜B−1 の番号
function binDecode(t, B) { return t.map((k) => (k + 0.5) / B); }
function dctTokens(x, k, q) { let X = dctOf(x), out = []; for (let i = 0; i < k; i++) out.push(Math.round(X[i] / q)); return out; }   // 前の k 個を q で割って丸めた整数
function dctDecode(t, N, q) { let X = new Float64Array(N); t.forEach((v, i) => { X[i] = v * q; }); return idctOf(X); }
function rmsErr(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length); }
function errCurves() {                  // トークンの数と復元の誤差（x と y の平均）
  let bins = BIN_LIST.map((B) => [2 * NSTEP, meanOf([0, 1].map((d) => rmsErr(traj[d], binDecode(binTokens(traj[d], B), B))))]);
  let dct = []; for (let k = 1; k <= NSTEP; k++) dct.push([2 * k, meanOf([0, 1].map((d) => rmsErr(traj[d], dctDecode(dctTokens(traj[d], k, Q_LIST[qIdx]), NSTEP, Q_LIST[qIdx]))))]);
  return { bins, dct };
}

function draw() {
  whiteboard();
  hudTitle('行動をトークンに：区間分け と DCT（周波数の成分を少しだけ残す）', '↑↓ 区間の数 B　← → 残す成分の数 k　Q 丸めの細かさ　R 別の動き　（FAST の考え方のおもちゃ版）');
  let B = BIN_LIST[binIdx], q = Q_LIST[qIdx];
  let rb = [0, 1].map((d) => binDecode(binTokens(traj[d], B), B)), rd = [0, 1].map((d) => dctDecode(dctTokens(traj[d], kKeep, q), NSTEP, q));
  // ---- 机の上の道すじ
  let vw = { x: 30, y: 110, s: 330 }; noStroke(); fill(...TABLE_RGB); rect(vw.x, vw.y, vw.s, vw.s, 6);
  let path = (P, col, sw) => { stroke(...col); strokeWeight(sw); polyline(P[0].map((v, i) => [tX(vw, v), tY(vw, P[1][i])])); };
  path(traj, INK, 4); path(rb, MRED, 2); path(rd, MBLUE, 2);
  legend(30, 466, [[INK, 'もとの動き（お手本の手先、' + NSTEP + ' 時刻）'], [MRED, '区間分けから戻した（B = ' + B + '）'], [MBLUE, 'DCT から戻した（k = ' + kKeep + '、丸め ' + q + '）']]);
  // ---- 時間のグラフ
  let names = ['x（左右）', 'y（奥行き）'];
  for (let d = 0; d < 2; d++) {
    let g = { x: 430, y: 120 + d * 170, w: 420, h: 120, x0: 0, x1: NSTEP - 1, y0: 0, y1: 1 };
    plotAxes(g, d ? '時刻' : '', names[d], [0, NSTEP - 1], [0, 0.5, 1]);
    drawCurve(g, traj[d], INK, 3); drawCurve(g, rb[d], MRED, 1.5); drawCurve(g, rd[d], MBLUE, 1.5);
  }
  // ---- DCT の成分
  let X = dctOf(traj[0]), g3 = { x: 900, y: 120, w: 340, h: 120, x0: 0, x1: NSTEP, y0: -1, y1: 1 }, mxX = Math.max(...Array.from(X, Math.abs)) || 1;
  plotAxes(g3, '成分の番号（左ほどゆっくり）', 'x の DCT の成分（大きさをそろえて表示）', [0, NSTEP], [-1, 0, 1]);
  for (let k = 0; k < NSTEP; k++) { noStroke(); fill(...(k < kKeep ? MBLUE : LINEC)); let v = X[k] / mxX, y0 = gY(g3, 0), y1 = gY(g3, v); rect(gX(g3, k) + 1, Math.min(y0, y1), g3.w / NSTEP - 2, Math.abs(y1 - y0)); }
  note('青 = 残す k 個。動きのほとんどは前のほうの成分にある', 900, 306, DIMC, 13);
  // ---- トークンの列
  let tb = binTokens(traj[0], B), td = dctTokens(traj[0], kKeep, q);
  note('x の区間分けトークン（' + tb.length + ' 個）：' + tb.slice(0, 20).join(' ') + (tb.length > 20 ? ' …' : ''), 430, 490, MRED, 13);
  note('x の DCT トークン（' + td.length + ' 個）：' + td.slice(0, 20).join(' ') + (td.length > 20 ? ' …' : ''), 430, 512, MBLUE, 13);
  // ---- トークンの数と誤差
  let g4 = { x: 470, y: 560, w: 520, h: 180, x0: 0, x1: 2 * NSTEP + 4, y0: -4, y1: 0 }, lg = (v) => Math.log10(Math.max(v, 1e-4));
  plotAxes(g4, 'トークンの数（x と y の合計）', '復元の誤差（RMS、対数）', [0, 24, 48, 72, 96], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = -4; e <= 0; e++) text('1e' + e, g4.x - 4, gY(g4, e));
  stroke(...MBLUE); strokeWeight(2); polyline(curves.dct.map((p) => [gX(g4, p[0]), gY(g4, lg(p[1]))]));
  noStroke(); fill(...MBLUE); circle(gX(g4, 2 * kKeep), gY(g4, lg(curves.dct[kKeep - 1][1])), 10);
  for (let i = 0; i < curves.bins.length; i++) { let p = curves.bins[i]; fill(...MRED); circle(gX(g4, p[0]) - 6, gY(g4, lg(p[1])), i === binIdx ? 11 : 6); if (i % 2 === 0 || i === binIdx) { textSize(11); textAlign(RIGHT, CENTER); text('B ' + BIN_LIST[i], gX(g4, p[0]) - 14, gY(g4, lg(p[1]))); } }
  let ex = meanOf([0, 1].map((d) => rmsErr(traj[d], rb[d]))), ed = meanOf([0, 1].map((d) => rmsErr(traj[d], rd[d])));
  note('区間分け：トークン ' + 2 * NSTEP + ' 個で誤差 ' + ex.toExponential(1), 1010, 600, MRED, 14);
  note('DCT：トークン ' + 2 * kKeep + ' 個で誤差 ' + ed.toExponential(1), 1010, 624, MBLUE, 14);
  note('区間分けは B を増やしても', 1010, 660, DIMC, 13); note('トークンの数は変わらない', 1010, 678, DIMC, 13); note('（細かくなるだけ）', 1010, 696, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) binIdx = Math.min(BIN_LIST.length - 1, binIdx + 1);
  if (key === DOWN_ARROW) binIdx = Math.max(0, binIdx - 1);
  if (key === RIGHT_ARROW) kKeep = Math.min(NSTEP, kKeep + 1);
  if (key === LEFT_ARROW) kKeep = Math.max(1, kKeep - 1);
  if (key === 'q' || key === 'Q') { qIdx = (qIdx + 1) % Q_LIST.length; curves = errCurves(); }
  if (key === 'r' || key === 'R') newTraj(trajSeed + 1);
  return false;
}

// やってみよう
// 1. k = 1 のとき、DCT から戻した動きはどんな形？ k = 3 では？
// 2. 区間分けの誤差を DCT（k = 6）と同じくらいにするには、B をいくつにすればいい？ そのときトークンは何個？
// 3. Q で丸めを粗くすると、k を増やしても誤差が下がらなくなる。なぜ？
// 4. 速く向きを変える動き（急な角）は、DCT の成分のどこに出る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(3); let x = Array.from({ length: NSTEP }, () => rnd()), back = idctOf(dctOf(x));
  check('DCT → 逆 DCT（成分を全部残す）で、元の列にぴったり戻る（誤差 < 1e-12）', x.every((v, i) => near(back[i], v, 1e-12)));
  let X = dctOf(x), e1 = sumOf(x.map((v) => v * v)), e2 = sumOf(Array.from(X, (v) => v * v));
  check('DCT は長さを変えない（パーセバル：二乗の和が同じ）', near(e1, e2, 1e-10));
  newTraj(6); let errs = [];
  for (let k = 1; k <= NSTEP; k++) { let Xk = dctOf(traj[0]).map((v, i) => (i < k ? v : 0)); errs.push(rmsErr(traj[0], idctOf(Xk))); }
  check('残す成分を増やすと、誤差はいつも減る（丸めなし、k = 1〜' + NSTEP + '）', errs.every((e, i) => i === 0 || e <= errs[i - 1] + 1e-12) && errs[NSTEP - 1] < 1e-12);
  let half = true; for (let B of BIN_LIST) for (let d = 0; d < 2; d++) { let r = binDecode(binTokens(traj[d], B), B); if (traj[d].some((v, i) => Math.abs(v - r[i]) > 0.5 / B + 1e-12)) half = false; }
  check('区間分けで戻したずれは、どの B でも区間の幅の半分以下', half);
  let dq = dctDecode(dctTokens(traj[0], NSTEP, 0.01), NSTEP, 0.01), bound = 0.005 * Math.sqrt(NSTEP);
  check('全部残して丸めたとき、ずれの二乗和の平方根 ≤ 丸め幅/2 × √N', Math.sqrt(sumOf(traj[0].map((v, i) => (v - dq[i]) ** 2))) <= bound + 1e-12);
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
