// ============================================
// 10 データの偏り ─ 学習データの形の割合をわざと偏らせる（円が 60%、ほかの 4 つは 10% ずつ）。
// そのデータで学習した拡散モデル A は、生成する形も偏る。同じデータでも、少ない形を多めに選んで学習する（重みづけ）モデル B は、偏りが小さくなる。
// 学習が終わったら、A と B で 200 枚ずつ生成し（DDIM で 10 段だけ。速い）、いちばん近い見本で形を判定して、割合を棒グラフでくらべる
// 本物の画像生成 AI でも、学習データに多いものほど出やすく、少ないものは出にくい。だれのどんなデータで学んだかが、出てくる絵を決める
// G 今すぐ生成して数える　↑↓ 円の割合（学習し直し）　R 学習し直す　スペース 学習を止める／再開　S 画像を保存
// ============================================

const RES10 = 12, HID10 = 96, LR10 = 2e-3, NGEN10 = 200, TRAIN10 = 5000;   // ★ 画像の大きさ、かくれ層、学習率、生成する枚数、学習の回数
const DDIM10 = [40, 36, 32, 28, 24, 20, 16, 12, 8, 4, 0];   // ★ DDIM で通る段（10 段）
let major10 = 0.6, set10, cls10, pickW10, netA10, netB10, steps10 = 0, run10 = true, refSet10;
let gens10 = null, genDone10 = false, counts10 = null, classified10 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  refSet10 = makeShapeSet(500, 1010, { res: RES10 });
  build10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function shareOf10(m) { let r = (1 - m) / 4; return [m, r, r, r, r]; }   // 形ごとの割合
function balanceW(cls, K) {              // 重みづけ：形 k の枚数 n_k なら、1 枚の重み 1/n_k（形ごとの合計が同じになる）
  let n = new Array(K).fill(0); for (let c of cls) n[c]++;
  return cls.map((c) => 1 / n[c]);
}
function weightedPick(w) {               // 重みに比例して 1 枚を選ぶ（累積和の 2 分探索）
  let cum = w.cum; if (!cum) { cum = w.cum = []; let s = 0; for (let v of w) { s += v; cum.push(s); } }
  let u = rnd() * cum[cum.length - 1], lo = 0, hi = cum.length - 1;
  while (lo < hi) { let m = (lo + hi) >> 1; if (cum[m] > u) hi = m; else lo = m + 1; }
  return lo;
}
function build10() {
  set10 = makeShapeSet(1000, 10, { res: RES10, weights: shareOf10(major10) }); cls10 = set10.specs.map((s) => s.shape); pickW10 = balanceW(cls10, 5);
  netA10 = mlpNew([RES10 * RES10 + TFEAT, HID10, HID10, RES10 * RES10], 101); netB10 = mlpNew([RES10 * RES10 + TFEAT, HID10, HID10, RES10 * RES10], 101);
  steps10 = 0; gens10 = null; counts10 = null; seedRng(1000);
}
function startGen10() {                  // A と B で、同じ種のノイズから 200 枚ずつ
  gens10 = []; for (let m = 0; m < 2; m++) for (let k = 0; k < NGEN10; k++) { let c = chainNew(RES10 * RES10, 7000 + k); c.m = m; c.j = 0; gens10.push(c); }
  counts10 = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; classified10 = 0; genDone10 = false;
}
function ddimAdvance10(c) {              // DDIM：DDIM10 の次の段へ一気に
  let t = DDIM10[c.j], tp = DDIM10[c.j + 1], net = c.m ? netB10 : netA10;
  c.x = ddimStep(c.x, predEps(net, c.x, t, null), t, tp); c.j++; c.t = tp;
}
function classify10(x) { return refSet10.specs[nearestIdx(x, refSet10.xs).i].shape; }

function draw() {
  wallBg();
  hudTitle('データの偏り：学習データに多い形ほど、たくさん生成される', 'G 今すぐ生成して数える　↑↓ 円の割合（今 ' + Math.round(major10 * 100) + '%、学習し直し）　R 学習し直す　スペース 学習を止める／再開　S 画像を保存');
  if (run10 && steps10 < TRAIN10) {
    for (let k = 0; k < 2; k++) {
      diffTrainBatch(netA10, set10.xs, null, 16, LR10);                                   // A：データのまま
      diffTrainBatch(netB10, set10.xs, null, 16, LR10, { pick: () => weightedPick(pickW10) });   // B：少ない形を多めに選ぶ
      steps10++;
    }
    if (steps10 >= TRAIN10) startGen10();
  }
  if (gens10 && !genDone10) { let used = 0; for (let c of gens10) if (c.t > 0 && used < 90) { ddimAdvance10(c); used++; } genDone10 = gens10.every((c) => c.t === 0); }
  if (genDone10 && classified10 < gens10.length) for (let q = 0; q < 16 && classified10 < gens10.length; q++, classified10++) { let c = gens10[classified10]; counts10[c.m][classify10(c.x)]++; }
  // ---- 左上：学習データ
  let dataN = [0, 0, 0, 0, 0]; for (let c of cls10) dataN[c]++;
  note('学習データ 1000 枚（円 ' + Math.round(major10 * 100) + '%、ほかは ' + fmtN(((1 - major10) / 4) * 100, 1) + '% ずつ）', 30, 112, INK, 14);
  for (let i = 0; i < 20; i++) drawPix(set10.xs[i], 30 + (i % 10) * 44, 122 + Math.floor(i / 10) * 44, 38, RES10);
  // ---- 学習の進み
  note('学習：' + Math.min(steps10, TRAIN10) + ' / ' + TRAIN10 + ' 回（A と B を同時に）' + (run10 ? '' : '　止めています'), 30, 236, INK, 14);
  progressBar(30, 248, 430, steps10 / TRAIN10);
  note('A = データのまま選ぶ', 30, 278, DIMC, 13);
  note('B = 1 枚の重み 1/(その形の枚数) で選ぶ（どの形も同じ回数ずつ見る）', 30, 296, DIMC, 13);
  // ---- 生成した絵
  for (let m = 0; m < 2; m++) {
    let y = 336 + m * 120; note(m ? 'B（重みづけ）で生成' : 'A（データのまま）で生成', 30, y, m ? ORANGE : BLUE, 14);
    if (gens10) for (let k = 0; k < 10; k++) drawPix(gens10[m * NGEN10 + k].x, 30 + k * 44, y + 10, 38, RES10);
    else note('学習が終わると生成する（G で今すぐ）', 30, y + 34, DIMC, 13);
  }
  // ---- 右：割合の棒グラフ
  let gx = 560, gy = 140, gw = 640, gh = 380, top = 0.8;
  note('形ごとの割合（左から：学習データ、A で生成 ' + NGEN10 + ' 枚、B で生成 ' + NGEN10 + ' 枚）', gx, gy - 16, INK, 14);
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(gx, gy, gw, gh);
  for (let v of [0.2, 0.4, 0.6, 0.8]) { stroke(236, 233, 227); line(gx, gy + gh - (gh * v) / top, gx + gw, gy + gh - (gh * v) / top); noStroke(); fill(...DIMC); textSize(12); textAlign(RIGHT, CENTER); text(Math.round(v * 100) + '%', gx - 6, gy + gh - (gh * v) / top); }
  let nDone = counts10 ? [sumOf(counts10[0]), sumOf(counts10[1])] : [0, 0];
  for (let k = 0; k < 5; k++) {
    let cx = gx + 20 + k * (gw - 40) / 5, bw = 34, vals = [dataN[k] / 1000, nDone[0] ? counts10[0][k] / nDone[0] : 0, nDone[1] ? counts10[1][k] / nDone[1] : 0], cols = [DIMC, BLUE, ORANGE];
    for (let b = 0; b < 3; b++) { let hh = (gh * clampv(vals[b], 0, top)) / top; noStroke(); fill(...cols[b]); rect(cx + b * (bw + 4), gy + gh - hh, bw, hh); if (b === 0 || nDone[b - 1]) { fill(...INK); textSize(11); textAlign(CENTER, BASELINE); text(Math.round(vals[b] * 100), cx + b * (bw + 4) + bw / 2, gy + gh - hh - 4); } }
    noStroke(); fill(...INK); textSize(14); textAlign(CENTER, TOP); text(SHAPE_NAMES[k], cx + 1.5 * bw + 4, gy + gh + 8);
  }
  stroke(...INK); strokeWeight(1); line(gx, gy + gh - (gh * 0.2) / top, gx + gw, gy + gh - (gh * 0.2) / top); note('均等なら 20%', gx + gw - 90, gy + gh - (gh * 0.2) / top - 6, INK, 12);
  legend(gx + 10, gy + 20, [[DIMC, '学習データ'], [BLUE, 'A で生成'], [ORANGE, 'B（重みづけ）で生成']]);
  note(counts10 ? (classified10 < 2 * NGEN10 ? '数えています… ' + classified10 + ' / ' + 2 * NGEN10 : '形の判定：いちばん近い見本（均等な 500 枚）の形') : '', gx, gy + gh + 48, DIMC, 13);
  note('偏ったデータ → 偏った生成。重みづけで「見る回数」をそろえると、偏りは小さくなる（ただし少ない形は同じ絵をくり返し見ることになる）', gx - 530, 700, INK, 14);
  note('だれの・どんなデータで学んだかを記録して伝えること（データの来歴）が大事になる理由の 1 つ', gx - 530, 722, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'g' || key === 'G') startGen10();
  if (key === UP_ARROW) { major10 = Math.min(0.9, +(major10 + 0.1).toFixed(1)); build10(); }
  if (key === DOWN_ARROW) { major10 = Math.max(0.2, +(major10 - 0.1).toFixed(1)); build10(); }
  if (key === 'r' || key === 'R') build10();
  if (key === ' ') run10 = !run10;
  if (key === 's' || key === 'S') saveCanvas('dataset_bias', 'png');
  return false;
}

// やってみよう
// 1. 学習が終わったら、A と B の棒グラフをくらべよう。A の円の割合は、データの 60% とくらべて多い？ 少ない？
// 2. ↑ で円を 90% にすると、A の生成から消えてしまう形はある？
// 3. B は少ない形の同じ絵を何度も見る。11（覚えすぎ）とつなげて考えよう
// 4. 現実のデータの偏り（地域・年代・作風など）は、生成される絵のどこに出てくるだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ds = makeShapeSet(1000, 10, { res: RES10, weights: shareOf10(0.6) }), cls = ds.specs.map((s) => s.shape), n = [0, 0, 0, 0, 0]; for (let c of cls) n[c]++;
  check('学習データの割合が目標どおり（円 ' + n[0] / 10 + '%、ほか ' + n.slice(1).map((v) => v / 10).join('・') + '%。±4%）', Math.abs(n[0] / 1000 - 0.6) < 0.04 && n.slice(1).every((v) => Math.abs(v / 1000 - 0.1) < 0.04));
  let w = balanceW(cls, 5), per = [0, 0, 0, 0, 0]; for (let i = 0; i < cls.length; i++) per[cls[i]] += w[i];
  check('重みづけ：形ごとの重みの合計はどれも 1（どの形も同じ確率で選ばれる）', per.every((v) => near(v, 1, 1e-9)));
  let emp = [0, 0, 0, 0, 0]; rngPush(1001); for (let k = 0; k < 20000; k++) emp[cls[weightedPick(w)]]++; rngPop();
  check('重みづけで 2 万回選ぶと、どの形も 20 ± 1.5%（' + emp.map((v) => fmtN(v / 200, 1)).join('・') + '%）', emp.every((v) => Math.abs(v / 20000 - 0.2) < 0.015));
  let ref = makeShapeSet(500, 1010, { res: RES10 }), te = makeShapeSet(200, 1020, { res: RES10 }), ok = 0;
  for (let i = 0; i < 200; i++) if (ref.specs[nearestIdx(te.xs[i], ref.xs).i].shape === te.specs[i].shape) ok++;
  check('形の判定（いちばん近い見本）が、新しい本物の図形 200 枚で 85% 以上正しい（' + ok + ' 枚）', ok >= 170);
  let tn = mlpNew([RES10 * RES10 + TFEAT, 12, 12, RES10 * RES10], 3), keep = [netA10]; netA10 = tn;
  let c1 = chainNew(RES10 * RES10, 5), c2 = chainNew(RES10 * RES10, 5); c1.m = c2.m = 0; c1.j = c2.j = 0;
  while (c1.t > 0) { ddimAdvance10(c1); ddimAdvance10(c2); }
  netA10 = keep[0];
  check('DDIM の 10 段で t = 0 まで進み、同じ種なら同じ絵', c1.j === DDIM10.length - 1 && c1.t === 0 && intHash([c1.x]) === intHash([c2.x]));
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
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
