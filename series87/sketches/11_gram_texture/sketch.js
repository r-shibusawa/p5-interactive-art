// ============================================
// 11 統計で模様を写す（グラム行列）─ 見本の模様（32 × 32、自作）と、ランダムな（学習していない）3 × 3 の畳み込みフィルタ 2 層。
// 各層で「フィルタ i の反応 × フィルタ j の反応」を画像全体で平均した表（グラム行列）を作る。これは「どの特徴が一緒に出やすいか」の統計で、
// 場所の情報は消えている。ノイズの画像から始めて、グラム行列が見本と同じになるように、画素そのものを勾配で少しずつ変える（勾配は手で書いた逆伝播）。
// 端は反対側につながっているので、できた模様はすき間なく並べられる（右）。スタイル変換（ゲイティスら 2015）のしくみを小さくしたおもちゃ版
// 畳み込みと誤差逆伝播の基本はシリーズ 68 へ
// 1 2 3 見本を選ぶ / N 新しいノイズとフィルタ（種） / スペース 止める・動かす / S 保存
// ============================================

const N11 = 32, C11 = 8;                 // ★ 画像の大きさとフィルタの数
const LR11 = 0.02;                       // ★ 画素を動かす学習率（Adam）
let seed11 = 1, run11 = true, ex11 = 0, net11 = null, tg11 = null, x11 = null, ad11 = null, it11 = 0, loss11 = [], exBuf11 = null, synBuf11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  exBuf11 = makeBuf(N11, N11); synBuf11 = makeBuf(N11, N11);
  restart11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function exampleImg(k, n) {             // 見本（チャンネル × 高さ × 幅、0〜1）。どれも端がつながる（周期が n を割り切る）
  let x = new Float64Array(3 * n * n), A = [0.1, 0.25, 0.18], B = [1, 0.8, 0.25], P = [0.84, 0.5, 0.91], M = [0.47, 0.86, 0.67];
  rngPush(1111); let blobs = []; for (let b = 0; b < 9; b++) blobs.push([rnd() * n, rnd() * n, 2 + 3 * rnd()]); rngPop();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let c;
    if (k === 0) { let t = 0.5 + 0.5 * Math.sin((2 * Math.PI * (i + j)) / 8); c = A.map((a, q) => a + (B[q] - a) * t); }
    else if (k === 1) { let ox = j % 16 < 8 ? 0 : 4, dx = ((i + ox) % 8) - 3.5, dy = (j % 8) - 3.5; c = dx * dx + dy * dy < 6.5 ? P : M; }
    else { let d = 9; for (let b of blobs) { let dx = Math.abs(i - b[0]), dy = Math.abs(j - b[1]); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); d = Math.min(d, Math.hypot(dx, dy) - b[2]); } c = d < 0 ? B : d < 1 ? A : [0.3, 0.55, 0.4]; }
    for (let q = 0; q < 3; q++) x[q * n * n + j * n + i] = c[q];
  }
  return x;
}
function netMake() { return { c1: convMake(3, C11, 1.5), c2: convMake(C11, C11, 1.5) }; }
function feats(net, x, n) {             // 2 層の反応（tanh）
  let F1 = convFwd(net.c1, x, n, n, 1).map(Math.tanh), F2 = convFwd(net.c2, F1, n, n, 2).map(Math.tanh);
  return [F1, F2];
}
function gramOf(F, n) {                 // グラム行列 G[i][j] = (1/画素数) Σ F_i·F_j
  let N = n * n, G = new Float64Array(C11 * C11);
  for (let i = 0; i < C11; i++) for (let j = i; j < C11; j++) { let s = 0; for (let p = 0; p < N; p++) s += F[i * N + p] * F[j * N + p]; G[i * C11 + j] = G[j * C11 + i] = s / N; }
  return G;
}
function gramLoss(net, x, n, tg, wantGrad) {   // 損失 = Σ 層 Σ (G − G見本)²。wantGrad なら画素についての勾配も
  let Fs = feats(net, x, n), N = n * n, L = 0, dF = [];
  for (let l = 0; l < 2; l++) {
    let G = gramOf(Fs[l], n), D = new Float64Array(C11 * C11);
    for (let q = 0; q < C11 * C11; q++) { let e = G[q] - tg[l][q]; L += e * e; D[q] = 2 * e; }
    if (wantGrad) { let g = new Float64Array(C11 * N); for (let k = 0; k < C11; k++) for (let j = 0; j < C11; j++) { let d = (2 * D[k * C11 + j]) / N; if (d === 0) continue; for (let p = 0; p < N; p++) g[k * N + p] += d * Fs[l][j * N + p]; } dF.push(g); }
  }
  if (!wantGrad) return { L };
  let dz2 = dF[1].map((v, q) => v * (1 - Fs[1][q] * Fs[1][q])), g1 = convBwd(net.c2, dz2, n, n, 2);
  let dz1 = dF[0].map((v, q) => (v + g1[q]) * (1 - Fs[0][q] * Fs[0][q]));
  return { L, g: convBwd(net.c1, dz1, n, n, 1) };
}
function targetOf(net, x, n) { return feats(net, x, n).map((F) => gramOf(F, n)); }
function adamPix(x, g, st, lr) {        // 画素の Adam、0〜1 に収める
  st.t++; let c1 = 1 - Math.pow(0.9, st.t), c2 = 1 - Math.pow(0.999, st.t);
  for (let i = 0; i < x.length; i++) { st.m[i] = 0.9 * st.m[i] + 0.1 * g[i]; st.v[i] = 0.999 * st.v[i] + 0.001 * g[i] * g[i]; x[i] = clampv(x[i] - (lr * st.m[i]) / c1 / (Math.sqrt(st.v[i] / c2) + 1e-8), 0, 1); }
}
function restart11() {
  rngPush(seed11); net11 = netMake(); x11 = new Float64Array(3 * N11 * N11); for (let i = 0; i < x11.length; i++) x11[i] = 0.5 + 0.15 * randn(); rngPop();
  let ex = exampleImg(ex11, N11); tg11 = targetOf(net11, ex, N11); putRGB(exBuf11, chwToRgb(ex, N11, N11), N11, N11);
  ad11 = { t: 0, m: new Float64Array(x11.length), v: new Float64Array(x11.length) }; it11 = 0; loss11 = [];
}

function draw() {
  greenBoard();
  hudTitle('統計で模様を写す：ランダムなフィルタの反応の「相関の表」（グラム行列）を見本に合わせる', '1 2 3 見本を選ぶ　N 新しいノイズとフィルタ（種）　スペース 止める・動かす　S 保存');
  if (run11 && it11 < 3000) {
    let t0 = performance.now(), L = 0, k = 0;
    while (performance.now() - t0 < 10) { let r = gramLoss(net11, x11, N11, tg11, true); adamPix(x11, r.g, ad11, LR11); L += r.L; k++; it11++; }
    loss11.push(Math.log10(Math.max(1e-8, L / k)));
  }
  putRGB(synBuf11, chwToRgb(x11, N11, N11), N11, N11);
  note('見本（式で描いた模様）', 40, 124, INK, 15); image(exBuf11, 40, 134, 256, 256);
  note('ノイズから合わせた画像', 330, 124, INK, 15); image(synBuf11, 330, 134, 256, 256);
  note('右の画像を 3 × 3 に並べたもの（つなぎ目なし）', 620, 124, INK, 15);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) image(synBuf11, 620 + a * 128, 134 + b * 128, 128, 128);
  let g = { x: 70, y: 450, w: 520, h: 200, x0: 0, x1: Math.max(50, loss11.length), y0: Math.min(-4, ...loss11), y1: Math.max(0, ...loss11) };
  plotAxes(g, 'コマ', 'log₁₀（グラム行列の差の 2 乗の和）', [0, g.x1], [Math.round(g.y0), Math.round(g.y1)]);
  drawCurve(g, loss11, SUN, 2);
  let px = 660;
  note('くり返し ' + it11 + (run11 ? '' : '（止めている）') + '　種 ' + seed11, px, 560, INK, 15);
  note('グラム行列は 8 × 8 が 2 層ぶん = 128 個の数だけ。位置は覚えていない', px, 590, DIMC, 13);
  note('→ 縞の向きや点の大きさ・色の組み合わせは写るが、配置は見本とちがう', px, 612, DIMC, 13);
  note('フィルタは学習していないランダムなもの。それでも模様の「感じ」は写る', px, 634, DIMC, 13);
  note('本物のスタイル変換は、大量の写真で学習した深いネットワークの特徴を使う', px, 656, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { ex11 = +key - 1; restart11(); }
  if (key === 'n' || key === 'N') { seed11++; restart11(); }
  if (key === ' ') run11 = !run11;
  if (key === 's' || key === 'S') saveCanvas('gram_texture', 'png');
  return false;
}

// やってみよう
// 1. 3 つの見本でためそう。どの見本がいちばん「それらしく」写る？ 写らないのは何？
// 2. N で別のランダムなフィルタにすると、結果はどう変わる？
// 3. ★ C11 を 4 にすると（統計が減る）、写り方はどうなる？ 16 では？
// 4. 2 層目（dil = 2、少し広い範囲を見る）を使わないと、どうなる？ gramLoss の l < 2 を l < 1 にしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 6; rngPush(111); let net = netMake(), x = new Float64Array(3 * n * n), y = new Float64Array(3 * n * n);
  for (let i = 0; i < x.length; i++) { x[i] = rnd(); y[i] = rnd(); }
  let tg = targetOf(net, y, n), r = gramLoss(net, x, n, tg, true), worst = 0, nchk = 0;
  for (let t = 0; t < 16; t++) { let i = rndInt(x.length), keep = x[i], h = 1e-5; x[i] = keep + h; let lp = gramLoss(net, x, n, tg).L; x[i] = keep - h; let lm = gramLoss(net, x, n, tg).L; x[i] = keep; if (Math.abs(r.g[i]) > 1e-6) { worst = Math.max(worst, relErr(r.g[i], (lp - lm) / (2 * h))); nchk++; } }
  check('6 × 6 の画像で、画素についての勾配（手で書いた逆伝播）= 差分（' + nchk + ' 画素、相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', nchk >= 12 && worst < 1e-4);
  let st = { t: 0, m: new Float64Array(x.length), v: new Float64Array(x.length) }, l0 = r.L, mono = 0;
  for (let k = 0; k < 50; k++) { let q = gramLoss(net, x, n, tg, true); adamPix(x, q.g, st, 0.02); }
  let l1 = gramLoss(net, x, n, tg).L; rngPop();
  check('50 回動かすと、グラム行列の差が下がる（' + l0.toExponential(2) + ' → ' + l1.toExponential(2) + '、半分未満）', l1 < 0.5 * l0);
  let G = gramOf(feats(net, y, n)[0], n), sym = true, diag = true; for (let i = 0; i < C11; i++) { if (G[i * C11 + i] < 0) diag = false; for (let j = 0; j < C11; j++) if (G[i * C11 + j] !== G[j * C11 + i]) sym = false; }
  check('グラム行列は対称で、対角（自分どうし）は 0 以上', sym && diag);
  let ex = exampleImg(0, 8), shifted = new Float64Array(ex.length);
  for (let q = 0; q < 3; q++) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) shifted[q * 64 + j * 8 + i] = ex[q * 64 + j * 8 + ((i + 3) % 8)];
  rngPush(112); let nt = netMake(); rngPop(); let ga = targetOf(nt, ex, 8), gb = targetOf(nt, shifted, 8), md = 0; for (let l = 0; l < 2; l++) for (let q = 0; q < ga[l].length; q++) md = Math.max(md, Math.abs(ga[l][q] - gb[l][q]));
  check('模様をずらしてもグラム行列は同じ（位置を覚えていない、差の最大 ' + md.toExponential(1) + '）', md < 1e-12);
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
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
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 3×3 のたたみこみ（画像の端は反対側につながる）。x は チャンネル × 高さ × 幅 の 1 列。dil = 間をあける幅
function convMake(cin, cout, sc) {
  let w = new Float64Array(cout * cin * 9), b = new Float64Array(cout);
  for (let i = 0; i < w.length; i++) w[i] = randn() * (sc || 1) / Math.sqrt(cin * 9);
  for (let i = 0; i < cout; i++) b[i] = 0.1 * randn();
  return { w, b, cin, cout };
}
function convFwd(cv, x, h, w, dil) {    // 戻り値：活性化の前の値（cout × h × w）
  let y = new Float64Array(cv.cout * h * w), n = h * w;
  for (let o = 0; o < cv.cout; o++) for (let c = 0; c < cv.cin; c++) for (let k = 0; k < 9; k++) {
    let wt = cv.w[(o * cv.cin + c) * 9 + k]; if (wt === 0) continue;
    let dy = (Math.floor(k / 3) - 1) * dil, dx = (k % 3 - 1) * dil;
    for (let j = 0; j < h; j++) { let jj = ((j + dy) % h + h) % h, ro = o * n + j * w, ri = c * n + jj * w; for (let i = 0; i < w; i++) y[ro + i] += wt * x[ri + ((i + dx) % w + w) % w]; }
  }
  for (let o = 0; o < cv.cout; o++) for (let p = 0; p < n; p++) y[o * n + p] += cv.b[o];
  return y;
}
function convBwd(cv, gy, h, w, dil) {   // 出力についての微分 → 入力についての微分（重みは学習しないので重みの微分は計算しない）
  let gx = new Float64Array(cv.cin * h * w), n = h * w;
  for (let o = 0; o < cv.cout; o++) for (let c = 0; c < cv.cin; c++) for (let k = 0; k < 9; k++) {
    let wt = cv.w[(o * cv.cin + c) * 9 + k]; if (wt === 0) continue;
    let dy = (Math.floor(k / 3) - 1) * dil, dx = (k % 3 - 1) * dil;
    for (let j = 0; j < h; j++) { let jj = ((j + dy) % h + h) % h, ro = o * n + j * w, ri = c * n + jj * w; for (let i = 0; i < w; i++) gx[ri + ((i + dx) % w + w) % w] += wt * gy[ro + i]; }
  }
  return gx;
}
function chwToRgb(x, h, w) { let out = new Float32Array(h * w * 3), n = h * w; for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) out[3 * p + c] = x[c * n + p]; return out; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
