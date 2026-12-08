// ============================================
// 10 生成器と識別器（GAN のおもちゃ版）─ 生成器 G（2 → 32 → 32 → 2）は乱数 z を平面の点に変え、識別器 D（2 → 32 → 32 → 1）は
// 点が「本物のデータ」か「G が作った偽物」かを見分ける。D は見分けが上手になるように、G は D をだませるように、交互に学習する
// （非飽和の損失：G は −log D(G(z)) を小さくする）。背景 = D が「本物」と思う度合い、黄色 = 本物、紫 = G の点。
// G が一部の山だけを作るようになる「モード崩壊」も起きる。M で G を急がせると起きやすい。ノイズを少しずつ消して作る拡散モデルはシリーズ 88 へ
// 1 2 データ（8 つの山 / 輪） / M G を急がせる / スペース 止める・動かす / R 最初から / N 種
// ============================================

const BATCH10 = 64, HID10 = 32;          // ★ バッチの大きさ、隠れ層の大きさ
const LRD10 = 0.002, LRG10 = 0.001;      // ★ ふつうの学習率（M で G を 5 倍・D を 1/4 に）
const RANGE10 = 1.8;                     // 表示の範囲（−1.8〜1.8）
let seed10 = 1, run10 = true, data10 = 0, fast10 = false, G10 = null, D10 = null, aG10 = null, aD10 = null, step10 = 0, lD10 = [], lG10 = [], cov10 = [], heat10 = null, gpts10 = [], rpts10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  heat10 = makeBuf(48, 48);
  restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sig(v) { return 1 / (1 + Math.exp(-v)); }
function softplus(v) { return v > 0 ? v + Math.log1p(Math.exp(-v)) : Math.log1p(Math.exp(v)); }
function realPt(kind) {                 // 本物のデータ：8 つの山（輪の上に等間隔）か、輪
  if (kind === 0) { let k = rndInt(8), a = (2 * Math.PI * k) / 8; return [Math.cos(a) + 0.06 * randn(), Math.sin(a) + 0.06 * randn()]; }
  let a = 2 * Math.PI * rnd(), r = 1 + 0.05 * randn(); return [r * Math.cos(a), r * Math.sin(a)];
}
function ganMake() { return { G: mlpMake([2, HID10, HID10, 2], ['tanh', 'tanh', 'lin']), D: mlpMake([2, HID10, HID10, 1], ['tanh', 'tanh', 'lin']) }; }
function dLoss(D, reals, fakes, gD) {   // D の損失 = Σ softplus(−D(本物)) + Σ softplus(D(偽物))（平均）
  let L = 0;
  for (let x of reals) { let f = mlpFwd(D, x), l = f.out[0]; L += softplus(-l); if (gD) mlpBwd(D, f, [sig(l) - 1], gD); }
  for (let x of fakes) { let f = mlpFwd(D, x), l = f.out[0]; L += softplus(l); if (gD) mlpBwd(D, f, [sig(l)], gD); }
  return L / (reals.length + fakes.length);
}
function gLoss(G, D, zs, gG) {          // G の損失 = Σ softplus(−D(G(z)))（非飽和）。D を通して G へ逆伝播（D の重みは動かさない）
  let L = 0;
  for (let z of zs) { let fg = mlpFwd(G, z), fd = mlpFwd(D, fg.out), l = fd.out[0]; L += softplus(-l); if (gG) { let gx = mlpBwd(D, fd, [sig(l) - 1], null); mlpBwd(G, fg, gx, gG); } }
  return L / zs.length;
}
function trainGan(m, st, kind, fast) {  // D を 1 回、G を 1 回
  let reals = [], fakes = [], zs = [];
  for (let b = 0; b < BATCH10; b++) { reals.push(realPt(kind)); fakes.push(mlpFwd(m.G, [randn(), randn()]).out); zs.push([randn(), randn()]); }
  let gD = mlpZero(m.D), ld = dLoss(m.D, reals, fakes, gD); adamStep(m.D, gD, st.d, fast ? LRD10 / 4 : LRD10, 1 / (2 * BATCH10));
  let gG = mlpZero(m.G), lg = gLoss(m.G, m.D, zs, gG); adamStep(m.G, gG, st.g, fast ? LRG10 * 5 : LRG10, 1 / BATCH10);
  return [ld, lg];
}
function coverage(pts, kind) {          // 8 つの区画（山）のうち、G の点が 2% 以上来ている数
  let cnt = new Array(8).fill(0);
  for (let p of pts) {
    if (kind === 0) { for (let k = 0; k < 8; k++) { let a = (2 * Math.PI * k) / 8; if (Math.hypot(p[0] - Math.cos(a), p[1] - Math.sin(a)) < 0.3) cnt[k]++; } }
    else { let r = Math.hypot(p[0], p[1]); if (r > 0.75 && r < 1.25) cnt[Math.floor(((Math.atan2(p[1], p[0]) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8]++; }
  }
  return cnt.filter((c) => c >= 0.02 * pts.length).length;
}
function restart10() {
  rngPush(seed10); let m = ganMake(); G10 = m.G; D10 = m.D; aG10 = adamMake(G10); aD10 = adamMake(D10); rpts10 = []; for (let k = 0; k < 300; k++) rpts10.push(realPt(data10)); rngPop();
  step10 = 0; lD10 = []; lG10 = []; cov10 = []; refresh10();
}
function refresh10() {
  rngPush(4242); gpts10 = []; for (let k = 0; k < 400; k++) gpts10.push(mlpFwd(G10, [randn(), randn()]).out); rngPop();
  heat10.loadPixels();
  for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
    let p = sig(mlpFwd(D10, [RANGE10 * ((2 * i + 1) / 48 - 1), -RANGE10 * ((2 * j + 1) / 48 - 1)]).out[0]), o = 4 * (j * 48 + i);
    heat10.pixels[o] = 20 + 70 * p; heat10.pixels[o + 1] = 36 + 80 * p; heat10.pixels[o + 2] = 28 + 40 * p; heat10.pixels[o + 3] = 255;
  }
  heat10.updatePixels();
}

function draw() {
  greenBoard();
  hudTitle('生成器と識別器（GAN のおもちゃ版）：G は D をだますように、D は見分けるように学ぶ', '1 2 データ（8 つの山 / 輪）　M G を急がせる　スペース 止める・動かす　R 最初から　N 種');
  if (run10 && step10 < 30000) {
    rngPush(seed10 * 100003 + step10 + 1); let s = [0, 0];
    for (let k = 0; k < 3; k++) { let r = trainGan({ G: G10, D: D10 }, { g: aG10, d: aD10 }, data10, fast10); s[0] += r[0]; s[1] += r[1]; step10++; }
    rngPop(); lD10.push(s[0] / 3); lG10.push(s[1] / 3);
    if (frameCount % 8 === 0) { refresh10(); cov10.push(coverage(gpts10, data10)); }
  }
  let X = (v) => 40 + (v / RANGE10 + 1) * 300, Y = (v) => 110 + (1 - v / RANGE10) * 300;
  image(heat10, 40, 110, 600, 600); stroke(...LINEC); noFill(); rect(40, 110, 600, 600);
  noStroke(); fill(...SUN, 150); for (let p of rpts10) circle(X(p[0]), Y(p[1]), 5);
  fill(...ORC, 220); for (let p of gpts10) circle(X(clampv(p[0], -RANGE10, RANGE10)), Y(clampv(p[1], -RANGE10, RANGE10)), 5);
  note('背景：明るいほど D が「本物」と思う。黄色 = 本物のデータ、紫 = G が作った点', 40, 736, DIMC, 13);
  // ---- 右
  let px = 690, c = cov10.length ? cov10[cov10.length - 1] : 0;
  note('学習 ' + step10 + ' 回' + (run10 ? '' : '（止めている）') + '　データ：' + (data10 ? '輪' : '8 つの山') + '　種 ' + seed10, px, 126, INK, 15);
  note(fast10 ? 'M：G を急がせている（G の学習率 ×5、D ×1/4）→ モード崩壊しやすい' : 'ふつうの学習率（D ' + LRD10 + '、G ' + LRG10 + '）', px, 150, fast10 ? CORAL : DIMC, 14);
  note('G の点が来ている区画 ' + c + ' / 8' + (c <= 4 && step10 > 1500 ? '　← 一部だけ作っている（モード崩壊）' : ''), px, 176, c <= 4 && step10 > 1500 ? CORAL : MINT, 15);
  let g1 = { x: px + 30, y: 220, w: 510, h: 160, x0: 0, x1: Math.max(100, lD10.length), y0: 0, y1: 2 };
  plotAxes(g1, 'コマ', '損失（D：見分ける、G：だます）。log 2 ≈ 0.69 で「五分五分」', [0, g1.x1], [0, 0.69, 2]);
  stroke(...LINEC); line(g1.x, gY(g1, Math.log(2)), g1.x + g1.w, gY(g1, Math.log(2)));
  drawCurve(g1, lD10, MINT, 2); drawCurve(g1, lG10, ORC, 2);
  note('D', g1.x + g1.w + 8, gY(g1, lD10.length ? lD10[lD10.length - 1] : 0) + 4, MINT, 13); note('G', g1.x + g1.w + 8, gY(g1, lG10.length ? lG10[lG10.length - 1] : 0) + 4, ORC, 13);
  let g2 = { x: px + 30, y: 440, w: 510, h: 120, x0: 0, x1: Math.max(50, cov10.length), y0: 0, y1: 8 };
  plotAxes(g2, '（8 コマごと）', 'G の点が来ている区画の数（8 なら全部の山を作れている）', [0, g2.x1], [0, 4, 8]);
  drawCurve(g2, cov10, SUN, 2);
  note('GAN は「2 人のゲーム」なので、損失が下がり続けるとは限らない。', px, 640, DIMC, 13);
  note('D がだまされやすい場所に G の点が集まり、そこを D が見破ると、別の場所へ逃げる', px, 662, DIMC, 13);
  note('このネットワークは自分で学習した小さなもの（数千の重み）。学習ずみのモデルは使っていない', px, 684, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2') { data10 = +key - 1; restart10(); }
  if (key === 'm' || key === 'M') fast10 = !fast10;
  if (key === ' ') run10 = !run10;
  if (key === 'r' || key === 'R') restart10();
  if (key === 'n' || key === 'N') { seed10++; restart10(); }
  return false;
}

// やってみよう
// 1. 8 つの山のデータで、紫の点は全部の山に行く？ 何回かためすと（N）、うまくいく種とそうでない種がある
// 2. M で G を急がせると、何が起きる？ 区画の数のグラフを見よう
// 3. ★ HID10 を 8 にすると、輪をなめらかに作れる？
// 4. D の背景がほぼ一様な灰色になるのはどんなとき？（D が見分けられない = G がうまくいっている、または D が弱すぎる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(101); let m = ganMake(), reals = [], fakes = [], zs = [];
  for (let k = 0; k < 4; k++) { reals.push(realPt(0)); fakes.push([randn(), randn()]); zs.push([randn(), randn()]); }
  let gD = mlpZero(m.D); dLoss(m.D, reals, fakes, gD);
  let gG = mlpZero(m.G); gLoss(m.G, m.D, zs, gG);
  let worst = 0, nchk = 0;
  let fd = (arr, i, an, f) => { let keep = arr[i], h = 1e-5; arr[i] = keep + h; let lp = f(); arr[i] = keep - h; let lm = f(); arr[i] = keep; if (Math.abs(an) > 1e-5) { worst = Math.max(worst, relErr(an, (lp - lm) / (2 * h))); nchk++; } };
  let wD = 0, nD = 0;
  for (let t = 0; t < 30; t++) { let l = rndInt(3), Ly = m.D.L[l], i = rndInt(Ly.w.length); fd(Ly.w, i, gD[l].w[i] / 8, () => dLoss(m.D, reals, fakes)); }   // 損失は 8 点の平均なので、足しこんだ勾配を 8 で割る
  wD = worst; nD = nchk; worst = 0; nchk = 0;
  for (let t = 0; t < 30; t++) { let l = rndInt(3), Ly = m.G.L[l], i = rndInt(Ly.w.length); fd(Ly.w, i, gG[l].w[i] / 4, () => gLoss(m.G, m.D, zs)); }
  rngPop();
  check('D の勾配（逆伝播）= 差分（' + nD + ' か所、相対誤差 ' + wD.toExponential(1) + ' < 1e-4）', nD >= 20 && wD < 1e-4);
  check('G の勾配（D を通した逆伝播）= 差分（' + nchk + ' か所、相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', nchk >= 20 && worst < 1e-4);
  rngPush(102); let m2 = ganMake(), st = adamMake(m2.D), fixed = []; for (let k = 0; k < 64; k++) fixed.push(mlpFwd(m2.G, [randn(), randn()]).out);
  let rs = []; for (let k = 0; k < 64; k++) rs.push(realPt(0));
  let l0 = dLoss(m2.D, rs, fixed); for (let k = 0; k < 150; k++) { let g = mlpZero(m2.D); dLoss(m2.D, rs, fixed, g); adamStep(m2.D, g, st, LRD10 * 2, 1 / 128); } let l1 = dLoss(m2.D, rs, fixed); rngPop();
  check('G を止めて D だけ 150 回学習すると、D の損失が下がる（' + fmtN(l0, 3) + ' → ' + fmtN(l1, 3) + '、半分未満）', l1 < 0.5 * l0);
  let run = (s) => { rngPush(s); let mm = ganMake(), st2 = { g: adamMake(mm.G), d: adamMake(mm.D) }; for (let k = 0; k < 10; k++) trainGan(mm, st2, 0, false); rngPop(); return hashQ(Array.from(mm.G.L[2].w)); };
  check('同じ種 → 10 回学習した G の重みの指紋が一致、ちがう種 → ちがう', run(3) === run(3) && run(3) !== run(4));
  check('区画の数え方：8 つの山の中心に 1 点ずつ → 8、1 つの山だけ → 1', coverage([0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]), 0) === 8 && coverage([[1, 0], [1.02, 0.01]], 0) === 1);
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
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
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
// ---- 小さなニューラルネット（全結合）。順伝播・逆伝播（手で書いた勾配）・Adam
function mlpMake(sizes, acts, sc) {     // sizes = [入力, 隠れ…, 出力]、acts = 層ごとの活性化（'tanh' 'sig' 'lin'）
  let L = [];
  for (let l = 0; l + 1 < sizes.length; l++) {
    let nin = sizes[l], nout = sizes[l + 1], w = new Float64Array(nin * nout), b = new Float64Array(nout);
    for (let i = 0; i < w.length; i++) w[i] = randn() * (sc || 1) / Math.sqrt(nin);
    L.push({ w, b, nin, nout, act: acts[l] });
  }
  return { L };
}
function actFwd(k, z) { return k === 'tanh' ? Math.tanh(z) : k === 'sig' ? 1 / (1 + Math.exp(-z)) : z; }
function actDer(k, y) { return k === 'tanh' ? 1 - y * y : k === 'sig' ? y * (1 - y) : 1; }   // 出力 y で書いた微分
function mlpFwd(m, x) {                 // 戻り値 { hs: 各層の出力（先頭は入力）, out }
  let hs = [x], v = x;
  for (let Ly of m.L) {
    let o = new Float64Array(Ly.nout);
    for (let j = 0; j < Ly.nout; j++) { let s = Ly.b[j], r = j * Ly.nin; for (let i = 0; i < Ly.nin; i++) s += Ly.w[r + i] * v[i]; o[j] = actFwd(Ly.act, s); }
    hs.push(o); v = o;
  }
  return { hs, out: v };
}
function mlpZero(m) { return m.L.map((Ly) => ({ w: new Float64Array(Ly.w.length), b: new Float64Array(Ly.nout) })); }
function mlpBwd(m, fw, gOut, gr) {      // gOut = 損失の出力についての微分 → gr に足しこむ。戻り値は入力についての微分
  let g = gOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let Ly = m.L[l], hin = fw.hs[l], hout = fw.hs[l + 1], gi = new Float64Array(Ly.nin);
    for (let j = 0; j < Ly.nout; j++) {
      let dz = g[j] * actDer(Ly.act, hout[j]), r = j * Ly.nin; if (dz === 0) continue;
      if (gr) { gr[l].b[j] += dz; for (let i = 0; i < Ly.nin; i++) gr[l].w[r + i] += dz * hin[i]; }
      for (let i = 0; i < Ly.nin; i++) gi[i] += dz * Ly.w[r + i];
    }
    g = gi;
  }
  return g;
}
function adamMake(m) { return { t: 0, m: mlpZero(m), v: mlpZero(m) }; }
function adamStep(m, gr, st, lr, sc) {  // sc = 勾配にかける数（バッチの平均なら 1/バッチ数）
  st.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, st.t), c2 = 1 - Math.pow(b2, st.t);
  for (let l = 0; l < m.L.length; l++) for (let key of ['w', 'b']) {
    let p = m.L[l][key], gg = gr[l][key], mm = st.m[l][key], vv = st.v[l][key];
    for (let i = 0; i < p.length; i++) {
      let gv = clampv(gg[i] * sc, -10, 10); mm[i] = b1 * mm[i] + (1 - b1) * gv; vv[i] = b2 * vv[i] + (1 - b2) * gv * gv;
      p[i] -= lr * (mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
    }
  }
}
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
