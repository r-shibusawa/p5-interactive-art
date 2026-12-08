// ============================================
// 11 覚えすぎ ─ 学習データが少ないと、モデルは「学習データをそのまま出す」ようになる（記憶・丸暗記）。
// 学習データの数 N = 4・16・256 の 3 つの拡散モデルを同時に学習し、ときどき 8 枚ずつ生成する（DDIM 10 段）。
// 生成した 1 枚ごとに、いちばん近い学習画像を総当たりで探し、その距離（1 画素あたりのちがい）を測る。0 に近いほど「コピー」
// くらべる目安：学習に使っていない本物の図形と、いちばん近い学習画像の距離（新しい絵なら、このくらいは離れている）
// スペース 学習を止める／再開　G 今すぐ生成　R 学習し直す　S 画像を保存
// ============================================

const RES11 = 12, HID11 = 96, LR11 = 2e-3;   // ★ 画像の大きさ、かくれ層、学習率
const NS11 = [4, 16, 256];               // ★ くらべる学習データの数
const COPY11 = 0.06;                     // ★ これより近ければ「ほぼコピー」とみなす距離
const DDIM11 = [40, 36, 32, 28, 24, 20, 16, 12, 8, 4, 0];
let pool11, nets11, steps11 = 0, run11 = true, gens11 = null, genAt11 = 0, base11 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  pool11 = makeShapeSet(256, 11, { res: RES11 });
  let fresh = makeShapeSet(100, 1111, { res: RES11 });
  base11 = NS11.map((n) => meanOf(fresh.xs.map((x) => nearestIdx(x, pool11.xs.slice(0, n)).d)));   // 新しい本物の図形の距離（目安）
  reset11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset11() { nets11 = NS11.map((n, k) => mlpNew([RES11 * RES11 + TFEAT, HID11, HID11, RES11 * RES11], 110 + k)); steps11 = 0; gens11 = null; genAt11 = 300; seedRng(1100); }
function trainSet11(k) { return pool11.xs.slice(0, NS11[k]); }   // N 枚 = 同じ 256 枚の最初の N 枚
function startGen11() {
  gens11 = []; for (let k = 0; k < NS11.length; k++) for (let j = 0; j < 8; j++) { let c = chainNew(RES11 * RES11, 3000 + j); c.k = k; c.j = 0; c.nn = null; gens11.push(c); }
}
function ddimAdv11(c) { let t = DDIM11[c.j], tp = DDIM11[c.j + 1]; c.x = ddimStep(c.x, predEps(nets11[c.k], c.x, t, null), t, tp); c.j++; c.t = tp; }

function draw() {
  wallBg();
  hudTitle('覚えすぎ：学習データが少ないと、生成した絵が学習データのコピーになる', 'スペース 学習を止める／再開　G 今すぐ生成　R 学習し直す　S 画像を保存');
  if (run11) { for (let k = 0; k < NS11.length; k++) diffTrainBatch(nets11[k], trainSet11(k), null, 16, LR11); steps11++; }
  if (steps11 >= genAt11) { startGen11(); genAt11 = steps11 + 600; }
  if (gens11) {
    let used = 0; for (let c of gens11) if (c.t > 0 && used < 60) { ddimAdv11(c); used++; }
    for (let c of gens11) if (c.t === 0 && !c.nn) { c.nn = nearestIdx(c.x, trainSet11(c.k)); break; }   // 1 フレームに 1 枚ずつ、いちばん近い学習画像を探す
  }
  let cw = 400;
  for (let k = 0; k < NS11.length; k++) {
    let x0 = 30 + k * cw, y0 = 120, ts = trainSet11(k);
    note('N = ' + NS11[k] + ' 枚で学習', x0, y0, k === 0 ? ORANGE : k === 1 ? BLUE : INK, 17);
    note('学習データ（' + (NS11[k] > 16 ? '最初の 16 枚' : '全部') + '）', x0, y0 + 22, DIMC, 12);
    for (let i = 0; i < Math.min(16, ts.length); i++) drawPix(ts[i], x0 + (i % 8) * 44, y0 + 30 + Math.floor(i / 8) * 44, 38, RES11);
    note('生成 → いちばん近い学習画像（距離）', x0, y0 + 140, DIMC, 12);
    let ds = [];
    if (gens11) for (let j = 0; j < 8; j++) {
      let c = gens11[k * 8 + j], x = x0 + (j % 4) * 92, y = y0 + 150 + Math.floor(j / 4) * 104;
      drawPix(c.x, x, y, 40, RES11);
      if (c.nn) { drawPix(ts[c.nn.i], x + 44, y, 40, RES11); let cp = c.nn.d < COPY11; note(fmtN(c.nn.d, 2) + (cp ? ' コピー' : ''), x, y + 58, cp ? ORANGE : DIMC, 12); ds.push(c.nn.d); }
    }
    else note('学習 600 回ごとに生成する（G で今すぐ）', x0, y0 + 170, DIMC, 13);
    // 距離の棒
    let by = y0 + 380; note('いちばん近い学習画像との距離（8 枚の平均）', x0, by, INK, 13);
    let barW = 300, sc = barW / 1.0, mean = ds.length ? meanOf(ds) : NaN;
    noStroke(); fill(...LINEC); rect(x0, by + 10, barW, 14);
    if (ds.length) { fill(...(mean < COPY11 ? ORANGE : BLUE)); rect(x0, by + 10, Math.min(barW, mean * sc), 14); }
    stroke(...INK); strokeWeight(2); line(x0 + base11[k] * sc, by + 4, x0 + base11[k] * sc, by + 30);
    note('生成 ' + (ds.length ? fmtN(mean, 3) : '…') + '　／　新しい本物の図形 ' + fmtN(base11[k], 3) + '（黒い線）', x0, by + 46, DIMC, 12);
    let ncopy = ds.filter((d) => d < COPY11).length;
    note(ds.length ? 'ほぼコピー（距離 < ' + COPY11 + '）：' + ncopy + ' / ' + ds.length + ' 枚' : '', x0, by + 68, ncopy > ds.length / 2 ? ORANGE : INK, 14);
  }
  note('学習 ' + steps11 + ' 回（3 つのモデルを同時に。どれも 1 回 16 枚）' + (run11 ? '' : '　止めています'), 30, 640, INK, 14);
  note('N = 4 では、同じ 4 枚を何千回も見るので、まるごと覚えてしまう → 生成した絵 = 学習データのコピー。N を増やすと、新しい組み合わせの絵が出やすくなる', 30, 664, DIMC, 13);
  note('本物の画像生成 AI でも、何度も学習データに入っていた絵は、ほぼそのまま出てくることがあると報告されている → 権利の問題につながる', 30, 686, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run11 = !run11;
  if (key === 'g' || key === 'G') startGen11();
  if (key === 'r' || key === 'R') reset11();
  if (key === 's' || key === 'S') saveCanvas('memorization', 'png');
  return false;
}

// やってみよう
// 1. 学習 3000 回くらいで、N = 4 と N = 256 の「ほぼコピー」の枚数をくらべよう
// 2. N = 16 は、どちらに近い？ 学習を続けると変わる？
// 3. ★ NS11 を [4, 64, 256] にすると？
// 4. コピーかどうかを「いちばん近い学習画像との距離」で測る方法の弱点は？（少しずらしたコピーは？）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ds = makeShapeSet(64, 11, { res: RES11 }), fresh = makeShapeSet(20, 1112, { res: RES11 }), ok = true;
  for (let i = 0; i < ds.xs.length; i++) { let r = nearestIdx(ds.xs[i], ds.xs); if (r.d !== 0 || sqDist(ds.xs[r.i], ds.xs[i]) !== 0) ok = false; }
  check('学習画像そのものを入れると、いちばん近い学習画像との距離は 0（64 枚すべて）', ok);
  let ok2 = true, pos = 0;
  for (let x of fresh.xs) {
    let r = nearestIdx(x, ds.xs), all = ds.xs.map((y, i) => [sqDist(x, y), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (r.i !== all[0][1] || !near(r.d, Math.sqrt(all[0][0] / x.length), 1e-12)) ok2 = false; if (r.d > 0) pos++;
  }
  check('いちばん近い画像の探し方 = 全部の距離を並べかえた答え（新しい 20 枚）', ok2);
  check('新しい本物の図形は、学習画像と同じではない（距離 > 0 が 20 枚中 ' + pos + ' 枚、18 枚以上）', pos >= 18);
  let p1 = makeShapeSet(256, 11, { res: RES11 }), p2 = makeShapeSet(256, 11, { res: RES11 });
  check('N 枚の学習データは、同じ 256 枚の最初の N 枚（同じ種なら同じ）', intHash(p1.xs.slice(0, 4)) === intHash(p2.xs.slice(0, 4)) && intHash(p1.xs.slice(0, 16)) !== intHash(p1.xs.slice(0, 4)));
  let tn = mlpNew([RES11 * RES11 + TFEAT, 32, 32, RES11 * RES11], 4), few = p1.xs.slice(0, 4), ls = []; rngPush(1113);
  for (let k = 0; k < 150; k++) ls.push(diffTrainBatch(tn, few, null, 8, 3e-3)); rngPop();
  check('4 枚だけで学習すると、損失はすぐ小さくなる（最初の 10 回 ' + fmtN(meanOf(ls.slice(0, 10)), 3) + ' → 150 回目まで ' + fmtN(meanOf(ls.slice(-10)), 3) + '）', meanOf(ls.slice(-10)) < 0.4 * meanOf(ls.slice(0, 10)));
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな図形の画像（学習データ）。本物の画像は使わず、ここで 1 枚ずつ描いて作る
// 値は −1（紙の白）〜 +1（インク）。色つきは R, G, B の 3 面（白い紙 = +1, +1, +1）
const SHAPE_NAMES = ['円', '四角', '三角', '十字', '線'];
const SIZE_NAMES = ['小さい', '大きい'];
const COLOR_NAMES = ['赤い', '青い', '緑の', '黄色い'];
const INK_RGB = [[0.80, 0.16, 0.13], [0.14, 0.32, 0.74], [0.10, 0.56, 0.30], [0.94, 0.72, 0.06]];   // 0〜1
function randomSpec(nShape) {          // 乱数を引く順番はいつも同じ：形 → 大きさ → 色 → ずれ x → ずれ y → 向き
  return { shape: rndInt(nShape || 5), size: rndInt(2), col: rndInt(4), jx: rndRange(-1, 1), jy: rndRange(-1, 1), ang: rndInt(4) };
}
function insideShape(sp, dx, dy, s) {  // 中心からのずれ (dx, dy)（y は下向き）、半分の大きさ s
  if (sp.shape === 0) return dx * dx + dy * dy <= s * s;
  if (sp.shape === 1) return Math.abs(dx) <= 0.82 * s && Math.abs(dy) <= 0.82 * s;
  if (sp.shape === 2) return dy >= -s && dy <= 0.8 * s && Math.abs(dx) <= (dy + s) / 1.8;
  if (sp.shape === 3) return (Math.abs(dx) <= 0.32 * s && Math.abs(dy) <= s) || (Math.abs(dy) <= 0.32 * s && Math.abs(dx) <= s);
  if (sp.shape === 5) { let r2 = dx * dx + dy * dy; return r2 <= s * s && r2 >= 0.36 * s * s; }   // 輪（08 の「新しい作風」でだけ使う）
  let a = (sp.ang * Math.PI) / 4, al = dx * Math.cos(a) + dy * Math.sin(a), pe = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(al) <= 1.1 * s && Math.abs(pe) <= Math.max(0.6, 0.26 * s);
}
function coverOf(sp, res) {            // 各ピクセルのうち図形がおおう割合（4 × 4 の点で数える）→ 長さ res × res
  let c = new Float64Array(res * res), s = res * (sp.size ? 0.36 : 0.23), cx = res / 2 + sp.jx, cy = res / 2 + sp.jy;
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    let n = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (insideShape(sp, x + (sx + 0.5) / 4 - cx, y + (sy + 0.5) / 4 - cy, s)) n++;
    c[y * res + x] = n / 16;
  }
  return c;
}
function makeSprite(sp, res, rgb) {    // rgb なら長さ 3·res²（R の面、G の面、B の面）
  let c = coverOf(sp, res), P = res * res;
  if (!rgb) { let o = new Float64Array(P); for (let i = 0; i < P; i++) o[i] = 2 * c[i] - 1; return o; }
  let o = new Float64Array(3 * P), ink = INK_RGB[sp.col];
  for (let ch = 0; ch < 3; ch++) for (let i = 0; i < P; i++) o[ch * P + i] = 2 * ((1 - c[i]) + c[i] * ink[ch]) - 1;
  return o;
}
function makeShapeSet(n, seed, opt) {  // opt = { res, rgb, nShape, weights（形ごとの割合）, allow(spec) → 使うか }
  opt = opt || {}; let res = opt.res || 12, out = [], specs = [];
  rngPush(seed);
  for (let tries = 0; out.length < n && tries < n * 50; tries++) {
    let sp = randomSpec(opt.nShape);
    if (opt.weights) {                 // 形を割合で選び直す（乱数を 1 つ余分に引く）
      let u = rnd(), acc = 0, tot = sumOf(opt.weights);
      for (let k = 0; k < opt.weights.length; k++) { acc += opt.weights[k] / tot; if (u < acc || k === opt.weights.length - 1) { sp.shape = k; break; } }
    }
    if (opt.allow && !opt.allow(sp)) continue;
    specs.push(sp); out.push(makeSprite(sp, res, opt.rgb));
  }
  rngPop();
  return { xs: out, specs, res, rgb: !!opt.rgb, dim: out.length ? out[0].length : 0 };
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 小さな画像を大きく描く（1 ピクセル = 1 マス。ぼかさない）
let pixBuf = {};
function drawPix(arr, x, y, sz, res, rgb) {
  let k = res + (rgb ? 'c' : 'g'), im = pixBuf[k], P = res * res;
  if (!im) { im = pixBuf[k] = createImage(res, res); }
  im.loadPixels();
  for (let i = 0; i < P; i++) {
    let r, g, b;
    if (rgb) { r = (arr[i] + 1) * 127.5; g = (arr[P + i] + 1) * 127.5; b = (arr[2 * P + i] + 1) * 127.5; }
    else { let t = clampv((arr[i] + 1) / 2, 0, 1); r = PAPER[0] + (INK[0] - PAPER[0]) * t; g = PAPER[1] + (INK[1] - PAPER[1]) * t; b = PAPER[2] + (INK[2] - PAPER[2]) * t; }
    im.pixels[4 * i] = clampv(r, 0, 255); im.pixels[4 * i + 1] = clampv(g, 0, 255); im.pixels[4 * i + 2] = clampv(b, 0, 255); im.pixels[4 * i + 3] = 255;
  }
  im.updatePixels();
  drawingContext.imageSmoothingEnabled = false; image(im, x, y, sz, sz); drawingContext.imageSmoothingEnabled = true;
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x - 0.5, y - 0.5, sz + 1, sz + 1);
}
// ---- 小さなニューラルネット（全結合、かくれ層は ReLU、出力はそのまま）。逆伝播は手書き、学習は Adam
function mlpNew(sizes, seed) {
  let m = { sizes: sizes.slice(), L: [], t: 0 };
  rngPush(seed);
  for (let l = 0; l + 1 < sizes.length; l++) {
    let ni = sizes[l], no = sizes[l + 1], W = new Float64Array(no * ni), sc = Math.sqrt(2 / ni);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    m.L.push({ ni, no, W, b: new Float64Array(no), gW: new Float64Array(no * ni), gb: new Float64Array(no),
      mW: new Float64Array(no * ni), vW: new Float64Array(no * ni), mb: new Float64Array(no), vb: new Float64Array(no) });
  }
  rngPop();
  return m;
}
function mlpForward(m, x) {            // 戻り値：各層の出力の列（最後が答え）。逆伝播で使う
  let acts = [x];
  for (let l = 0; l < m.L.length; l++) {
    let La = m.L[l], a = acts[l], o = new Float64Array(La.no), last = l === m.L.length - 1;
    for (let j = 0; j < La.no; j++) {
      let s = La.b[j], r = j * La.ni;
      for (let i = 0; i < La.ni; i++) s += La.W[r + i] * a[i];
      o[j] = last || s > 0 ? s : 0;
    }
    acts.push(o);
  }
  return acts;
}
function mlpOut(m, x) { let a = mlpForward(m, x); return a[a.length - 1]; }
function mlpBackward(m, acts, dOut) {  // 出力の勾配 dOut から、重みの勾配を足しこむ。戻り値は入力の勾配
  let d = dOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let La = m.L[l], a = acts[l], dIn = new Float64Array(La.ni);
    for (let j = 0; j < La.no; j++) {
      let g = d[j]; if (g === 0) continue;
      let r = j * La.ni; La.gb[j] += g;
      for (let i = 0; i < La.ni; i++) { La.gW[r + i] += g * a[i]; dIn[i] += g * La.W[r + i]; }
    }
    if (l > 0) for (let i = 0; i < La.ni; i++) if (!(a[i] > 0)) dIn[i] = 0;   // ReLU
    d = dIn;
  }
  return d;
}
function mlpZeroGrad(m) { for (let La of m.L) { La.gW.fill(0); La.gb.fill(0); } }
function adamUpdate(p, g, mm, vv, lr, t, sc) {   // 1 つの配列を Adam で更新（sc = 勾配にかける数）
  let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
  for (let i = 0; i < p.length; i++) {
    let gi = g[i] * sc; mm[i] = b1 * mm[i] + (1 - b1) * gi; vv[i] = b2 * vv[i] + (1 - b2) * gi * gi;
    p[i] -= (lr * mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
  }
}
function mlpAdam(m, lr, sc) { m.t++; for (let La of m.L) { adamUpdate(La.W, La.gW, La.mW, La.vW, lr, m.t, sc); adamUpdate(La.b, La.gb, La.mb, La.vb, lr, m.t, sc); } mlpZeroGrad(m); }
function mlpCopy(m) { let c = { sizes: m.sizes.slice(), t: m.t, L: [] }; for (let La of m.L) { let o = {}; for (let k in La) o[k] = La[k] && La[k].slice ? La[k].slice() : La[k]; c.L.push(o); } return c; }
// ---- 拡散モデルの道具：ノイズの予定表、時刻の特徴、学習 1 回、生成（DDPM と DDIM）
// ネットは「もとの画像 x0′」を予想し、そこから ε′ = (x_t − √ᾱ_t·x0′) / √(1 − ᾱ_t) を計算する
// （小さなネットでは、ε をそのまま当てるより、x0′ を当てるほうがずっと早く学習できる。式の上では同じもの）
const TSTEPS = 40;                     // ★ ノイズを足す段数 T
const TFEAT = 8;                       // 時刻の特徴の数（sin と cos を 4 組）
let BETA_T = [0], ABAR = [1];          // ABAR[t] = ᾱ_t = (1 − β_1)…(1 − β_t)
(function () {                         // コサインの予定表：ᾱ がなめらかに 1 → 0 へ
  let f = (t) => Math.cos(((t / TSTEPS + 0.008) / 1.008) * Math.PI / 2) ** 2;
  for (let t = 1; t <= TSTEPS; t++) { let b = Math.min(0.999, 1 - f(t) / f(t - 1)); BETA_T.push(b); ABAR.push(ABAR[t - 1] * (1 - b)); }
})();
function timeFeat(t) { let o = []; for (let k = 0; k < 4; k++) { let w = Math.PI * (1 << k) * t / TSTEPS; o.push(Math.sin(w), Math.cos(w)); } return o; }
function denoiserIn(xt, t, cond) {     // ネットへの入力 = ノイズ入りの画像 + 時刻の特徴 + 条件（なければ空）
  let D = xt.length, c = cond || [], v = new Float64Array(D + TFEAT + c.length), tf = timeFeat(t);
  v.set(xt, 0); for (let k = 0; k < TFEAT; k++) v[D + k] = tf[k]; for (let k = 0; k < c.length; k++) v[D + TFEAT + k] = c[k];
  return v;
}
function noisyAt(x0, t, eps) {         // 閉じた式：x_t = √ᾱ_t·x0 + √(1 − ᾱ_t)·ε
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(x0.length);
  for (let i = 0; i < x0.length; i++) o[i] = a * x0[i] + s * eps[i];
  return o;
}
function predEps(net, xt, t, cond) {   // ε′ の予想（x0′ から計算）
  let x0 = mlpOut(net, denoiserIn(xt, t, cond)), a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = (xt[i] - a * x0[i]) / s;
  return o;
}
function diffTrainBatch(net, xs, conds, B, lr, opt) {   // 学習を 1 回（B 枚）。戻り値は平均の損失 |x0′ − x0|²
  opt = opt || {}; let loss = 0, D = xs[0].length, wsum = 0;
  for (let b = 0; b < B; b++) {
    let i = opt.pick ? opt.pick() : rndInt(xs.length), t = 1 + rndInt(TSTEPS), eps = randnVec(D), w = opt.wts ? opt.wts[i] : 1;
    let c = conds ? conds[i] : null;
    if (opt.drop && rnd() < opt.drop) c = new Float64Array(c.length);   // 条件を消す（0 のベクトル = 「条件なし」）
    let acts = mlpForward(net, denoiserIn(noisyAt(xs[i], t, eps), t, c)), out = acts[acts.length - 1], g = new Float64Array(D);
    for (let k = 0; k < D; k++) { let e = out[k] - xs[i][k]; loss += (w * e * e) / D; g[k] = (2 * w * e) / D; }
    let dIn = mlpBackward(net, acts, g); wsum += w;
    if (opt.onCondGrad) opt.onCondGrad(i, dIn.subarray(D + TFEAT));      // 条件の勾配（03：単語ベクトルの学習）
  }
  mlpAdam(net, lr, 1 / B);
  return loss / Math.max(1e-12, wsum);
}
function x0FromEps(xt, eps, t) {       // ε′ から、もとの画像の予想 x0′（−1〜1 に切りそろえる）
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = Math.max(-1, Math.min(1, (xt[i] - s * eps[i]) / a));
  return o;
}
function ddpmStep(xt, eps, t, z) {     // 1 段もどす（DDPM）：x0′ と x_t の重みつきの和 + ノイズ（t = 1 ならノイズなし）
  let x0 = x0FromEps(xt, eps, t), ab = ABAR[t], abp = ABAR[t - 1], bt = BETA_T[t];
  let c0 = (Math.sqrt(abp) * bt) / (1 - ab), ct = (Math.sqrt(1 - bt) * (1 - abp)) / (1 - ab), sd = Math.sqrt((bt * (1 - abp)) / (1 - ab));
  let o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = c0 * x0[i] + ct * xt[i] + (t > 1 ? sd * z[i] : 0);
  return o;
}
function ddimStep(xt, eps, t, tp) {    // DDIM（ノイズを足さない）：t → tp（tp < t）へ一気に。tp = 0 なら x0′
  let x0 = x0FromEps(xt, eps, t), o = new Float64Array(xt.length), a = Math.sqrt(ABAR[tp]), s = Math.sqrt(1 - ABAR[tp]);
  for (let i = 0; i < xt.length; i++) o[i] = a * x0[i] + s * eps[i];
  return tp === 0 ? x0 : o;
}
function cfgEps(eu, ec, w) { let o = new Float64Array(eu.length); for (let i = 0; i < eu.length; i++) o[i] = eu[i] + w * (ec[i] - eu[i]); return o; }   // ガイダンスの混ぜ方
function chainNew(D, seed, tStart, x0) {   // 生成の鎖：t = tStart から 1 段ずつもどす。x0 があれば「そこにノイズを足した点」から（07・09・15）
  rngPush(seed); let z = randnVec(D), zs = []; for (let t = 0; t <= TSTEPS; t++) zs.push(randnVec(D)); rngPop();
  tStart = tStart === undefined ? TSTEPS : tStart;
  return { x: x0 ? (tStart > 0 ? noisyAt(x0, tStart, z) : x0.slice()) : z, t: tStart, zs, snaps: [] };
}
function chainStep(ch, epsFn) {        // 1 段もどす。epsFn(x, t) → ε′。終わったら ch.t = 0
  if (ch.t <= 0) return;
  ch.x = ddpmStep(ch.x, epsFn(ch.x, ch.t), ch.t, ch.zs[ch.t]); ch.t--;
}
function chainsAdvance(chs, epsFn, budget) {   // たくさんの鎖を、合わせて budget 段だけ進める（1 フレームに少しずつ）。全部終わったら true
  let used = 0, left = true;
  while (used < budget && left) { left = false; for (let c of chs) if (c.t > 0 && used < budget) { chainStep(c, epsFn); used++; left = left || c.t > 0; } }
  return chs.every((c) => c.t === 0);
}
// ---- いちばん近い画像（総当たり）
function sqDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - b[i]; s += d * d; } return s; }
function nearestIdx(x, xs) { let bi = -1, bd = Infinity; for (let i = 0; i < xs.length; i++) { let d = sqDist(x, xs[i]); if (d < bd) { bd = d; bi = i; } } return { i: bi, d: Math.sqrt(bd / x.length) }; }   // d = 1 ピクセルあたりの差（RMS）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
