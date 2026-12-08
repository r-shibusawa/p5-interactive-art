// ============================================
// 02 「円を描いて」と頼む（分類器なしガイダンス）─ 01 のネットに「形の種類」を条件として入れる（5 つのうち 1 つだけ 1 のベクトル）。
// 学習のとき 20% の確率で条件を消す（全部 0）ので、1 つのネットが「条件あり」と「条件なし」の両方の予想を覚える。
// 生成では 2 つの予想を混ぜる：ε = ε(条件なし) + w·(ε(条件あり) − ε(条件なし))。w = 0 は条件なし、w = 1 はふつうの条件つき、
// w を大きくすると「頼んだ形らしさ」を強める。そのかわり、出てくる絵の多様性は減る。同じノイズから w だけ変えて並べる
// 2 次元の点でのガイダンスはシリーズ 75。ここでは画像で、「はっきり度」と「多様性」を数えてくらべる
// 1〜5 頼む形　N 新しい種　スペース 学習を止める／再開　S 画像を保存
// ============================================

const RES2 = 12, NDATA2 = 1000, HID2 = 128, LR2 = 2e-3;   // ★ 画像の大きさ、データの数、かくれ層、学習率
const DROP2 = 0.2;                       // ★ 条件を消す確率
const WS2 = [0, 1, 3, 6];                // ★ くらべるガイダンスの強さ w
const NCOL2 = 10;                        // 1 行の枚数
let set2, conds2, net2, steps2 = 0, losses2 = [], run2 = true, ask2 = 0, seed2 = 1;
let rows2 = [], stats2 = null, classified2 = 0, hold2 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set2 = makeShapeSet(NDATA2, 2, { res: RES2 });
  conds2 = set2.specs.map((s) => oneHot2(s.shape));
  net2 = mlpNew([RES2 * RES2 + TFEAT + 5, HID2, HID2, RES2 * RES2], 21);
  seedRng(202); newRound();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function oneHot2(k) { let v = new Float64Array(5); if (k >= 0) v[k] = 1; return v; }   // k = −1 なら全部 0（条件なし）
function guidedEps(net, x, t, k, w) {    // ガイダンス：条件なしと条件ありの予想を w で混ぜる
  return cfgEps(predEps(net, x, t, oneHot2(-1)), predEps(net, x, t, oneHot2(k)), w);
}
function newRound() {                    // w ごとに 1 行。列ごとに同じ種（同じノイズ）を使う
  rows2 = WS2.map((w) => { let r = []; for (let j = 0; j < NCOL2; j++) r.push(chainNew(RES2 * RES2, seed2 * 100 + j)); return r; });
  stats2 = null; classified2 = 0; hold2 = 0;
}
function classify2(x) { return set2.specs[nearestIdx(x, set2.xs).i].shape; }   // いちばん近い学習画像の形（総当たり）
function meanPairDist(xs) { let s = 0, n = 0; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { s += Math.sqrt(sqDist(xs[i], xs[j]) / xs[i].length); n++; } return n ? s / n : 0; }

function draw() {
  wallBg();
  hudTitle('「' + SHAPE_NAMES[ask2] + 'を描いて」と頼む：分類器なしガイダンスの強さ w', '1〜5 頼む形（1 円　2 四角　3 三角　4 十字　5 線）　N 新しい種　スペース 学習を止める／再開　S 画像を保存');
  if (run2) for (let k = 0; k < 3; k++) { losses2.push(diffTrainBatch(net2, set2.xs, conds2, 16, steps2 < 6000 ? LR2 : LR2 / 3, { drop: DROP2 })); steps2++; }
  let all = [].concat(...rows2), done = all.every((c) => c.t === 0);
  if (!done) { let k = 0; for (let r = 0; r < rows2.length; r++) for (let c of rows2[r]) if (c.t > 0 && k < 30) { let w = WS2[r]; chainStep(c, (x, t) => guidedEps(net2, x, t, ask2, w)); k++; } }
  else if (classified2 < all.length) {   // できた絵を、いちばん近い学習画像で分類（1 フレームに 8 枚）
    if (!stats2) stats2 = WS2.map(() => ({ hit: 0, n: 0 }));
    for (let q = 0; q < 8 && classified2 < all.length; q++, classified2++) { let r = Math.floor(classified2 / NCOL2), c = all[classified2]; stats2[r].n++; if (classify2(c.x) === ask2) stats2[r].hit++; }
  } else if (!hold2) hold2 = millis() + 2500;
  else if (millis() > hold2) { seed2++; newRound(); }   // 学習が進んだネットで、次の種
  // ---- 表
  let x0 = 210, y0 = 120, cs = 52;
  note('同じ列 = 同じノイズから出発。行ごとに w だけちがう', x0, y0 - 6, INK, 14);
  for (let r = 0; r < WS2.length; r++) {
    let y = y0 + 8 + r * (cs + 40);
    noStroke(); fill(...(WS2[r] === 1 ? BLUE : INK)); textSize(17); textAlign(LEFT, CENTER); text('w = ' + WS2[r], 40, y + cs / 2 - 10);
    note(WS2[r] === 0 ? '条件なし' : WS2[r] === 1 ? 'ふつうの条件つき' : '条件を強める', 40, y + cs / 2 + 18, DIMC, 13);
    for (let j = 0; j < NCOL2; j++) drawPix(rows2[r][j].x, x0 + j * (cs + 8), y, cs, RES2);
    if (stats2 && stats2[r].n === NCOL2) {
      let xs = rows2[r].map((c) => c.x), hit = stats2[r].hit / NCOL2, dv = meanPairDist(xs), bx = x0 + NCOL2 * (cs + 8) + 16;
      noStroke(); fill(...LINEC); rect(bx, y + 6, 180, 12); rect(bx, y + 30, 180, 12);
      fill(...BLUE); rect(bx, y + 6, 180 * hit, 12); fill(...ORANGE); rect(bx, y + 30, 180 * clampv(dv / 0.9, 0, 1), 12);
      note('頼んだ形 ' + Math.round(hit * NCOL2) + ' / ' + NCOL2, bx + 188, y + 17, BLUE, 13);
      note('多様性 ' + fmtN(dv, 2), bx + 188, y + 41, ORANGE, 13);
    }
  }
  let yb = y0 + 8 + WS2.length * (cs + 40) + 6;
  note('青 = いちばん近い学習画像が「' + SHAPE_NAMES[ask2] + '」だった枚数（はっきり度）　オレンジ = 2 枚ずつの差の平均（多様性）', 40, yb, INK, 14);
  note('ε = ε(条件なし) + w·(ε(条件あり) − ε(条件なし))　→ w を上げると「頼んだ形」は増えるが、絵が似てくる（多様性が減る）', 40, yb + 24, INK, 14);
  note('学習 ' + steps2 + ' 回' + (run2 ? '' : '（止めています）') + '　損失 ' + fmtN(meanOf(losses2.slice(-50)), 4) + '　種 ' + seed2 + '　（学習が進むほど、はっきりしてくる。目安 8000 回）', 40, yb + 54, DIMC, 13);
  progressBar(40, yb + 70, 500, steps2 / 8000);
  note('学習では 20% の確率で条件を消す → 1 つのネットが、条件なしの予想（どんな形でもよい）も覚える', 40, yb + 104, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '5') { ask2 = +key - 1; newRound(); }
  if (key === 'n' || key === 'N') { seed2++; newRound(); }
  if (key === ' ') run2 = !run2;
  if (key === 's' || key === 'S') saveCanvas('class_guidance', 'png');
  return false;
}

// やってみよう
// 1. w = 0 の行には、頼んでいない形も出てくる。なぜ？
// 2. w = 6 の行は、はっきりしているけれど似ている。作品づくりでは、どちらがよい場面がある？
// 3. ★ DROP2 を 0 にすると（条件を消さない）、w = 0 の行はどうなる？
// 4. ★ WS2 に 10 や 20 を入れると、絵はどうなる？（大きすぎる w は絵をこわす）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tn = mlpNew([RES2 * RES2 + TFEAT + 5, 24, 24, RES2 * RES2], 5); rngPush(31); let x = randnVec(RES2 * RES2); rngPop();
  let eu = predEps(tn, x, 17, oneHot2(-1)), ec = predEps(tn, x, 17, oneHot2(2));
  let g0 = guidedEps(tn, x, 17, 2, 0), g1 = guidedEps(tn, x, 17, 2, 1), g3 = guidedEps(tn, x, 17, 2, 3);
  let m0 = 0, m1 = 0, m3 = 0; for (let i = 0; i < x.length; i++) { m0 = Math.max(m0, Math.abs(g0[i] - eu[i])); m1 = Math.max(m1, Math.abs(g1[i] - ec[i])); m3 = Math.max(m3, Math.abs(g3[i] - (3 * ec[i] - 2 * eu[i]))); }
  let differ = 0; for (let i = 0; i < x.length; i++) differ = Math.max(differ, Math.abs(ec[i] - eu[i]));
  check('ガイダンス w = 0 は条件なしの予想そのもの、w = 1 は条件ありの予想そのもの', m0 < 1e-12 && m1 < 1e-12 && differ > 1e-6);
  check('w = 3 なら 3·ε(条件あり) − 2·ε(条件なし)（式どおり）', m3 < 1e-9);
  let ds = makeShapeSet(600, 2, { res: RES2 }), te = makeShapeSet(150, 99, { res: RES2 }), ok = 0;
  for (let i = 0; i < te.xs.length; i++) if (ds.specs[nearestIdx(te.xs[i], ds.xs).i].shape === te.specs[i].shape) ok++;
  check('はっきり度を測る分類（いちばん近い学習画像の形）が、新しい図形 150 枚で 85% 以上正しい（' + ok + ' 枚）', ok >= 0.85 * 150);
  check('多様性：同じ絵 5 枚なら 0、ちがう絵なら 0 より大きい', meanPairDist([ds.xs[0], ds.xs[0], ds.xs[0], ds.xs[0], ds.xs[0]]) === 0 && meanPairDist(ds.xs.slice(0, 5)) > 0.1);
  let cnt = 0; rngPush(41); for (let k = 0; k < 5000; k++) if (rnd() < DROP2) cnt++; rngPop();
  check('条件を消す割合は ' + DROP2 * 100 + '% ± 2%（5000 回で ' + cnt + ' 回）', Math.abs(cnt / 5000 - DROP2) < 0.02);
  let ca = chainNew(RES2 * RES2, 7), cb = chainNew(RES2 * RES2, 7);
  for (let k = 0; k < TSTEPS; k++) { chainStep(ca, (v, t) => guidedEps(tn, v, t, 1, 3)); chainStep(cb, (v, t) => guidedEps(tn, v, t, 1, 3)); }
  check('同じ種・同じネット・同じ w なら、生成された絵はまったく同じ', intHash([ca.x]) === intHash([cb.x]) && ca.t === 0);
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
