// ============================================
// 08 色の雰囲気を移す（色転写）─ 画像 A の形はそのままに、画像 B の「色の雰囲気」を移す。
// 色をチャンネルごとの数にして、A の平均と広がり（標準偏差）を、B の平均と広がりに合わせる：新しい値 = (値 − A の平均) ÷ A の広がり × B の広がり + B の平均。
// OKLab（明るさ L と 2 つの色みの軸 a・b に分けた、見た目に近い色空間）で行うと、明るさと色みが別々に合う。RGB で行う場合とくらべる
// N 画像 A を変える / M 画像 B を変える / X A と B を入れかえ / C カメラを A に / S 保存
// ============================================

const IW = 160, IH = 100;               // ★ 画像の大きさ（画面には 2 倍で表示）
const DOTS = 700;                        // ★ 色の散らばりの図に打つ点の数
let seedA = 3, seedB = 21, pxA = null, pxB = null, outOk = null, outRgb = null, stats8 = null, dirty8 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  pxA = makeStill(seedA, IW, IH); pxB = makeStill(seedB, IW, IH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function toSpace(px, n, ok) {           // RGBA → 3 つの数の並び（OKLab、または RGB を 0〜1 に）
  let f = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) { let r = px[4 * i] / 255, g = px[4 * i + 1] / 255, b = px[4 * i + 2] / 255, v = ok ? rgb2oklab(r, g, b) : [r, g, b]; f[3 * i] = v[0]; f[3 * i + 1] = v[1]; f[3 * i + 2] = v[2]; }
  return f;
}
function chanStats(f, n) {              // チャンネルごとの平均と標準偏差
  let m = [0, 0, 0], s = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) m[c] += f[3 * i + c] / n;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) s[c] += (f[3 * i + c] - m[c]) ** 2 / n;
  return { m, s: s.map(Math.sqrt) };
}
function matchStats(f, n, from, to) {   // 平均と広がりを合わせる（広がりが 0 のチャンネルは、平均だけずらす）
  let g = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let k = from.s[c] > 1e-12 ? to.s[c] / from.s[c] : 1; g[3 * i + c] = (f[3 * i + c] - from.m[c]) * k + to.m[c]; }
  return g;
}
function fromSpace(g, n, ok) {          // 3 つの数の並び → RGBA（0〜255 にはみ出した分は切る）
  let px = new Uint8ClampedArray(4 * n);
  for (let i = 0; i < n; i++) { let v = ok ? oklab2rgb(g[3 * i], g[3 * i + 1], g[3 * i + 2]) : [g[3 * i], g[3 * i + 1], g[3 * i + 2]]; px[4 * i] = Math.round(clampv(v[0], 0, 1) * 255); px[4 * i + 1] = Math.round(clampv(v[1], 0, 1) * 255); px[4 * i + 2] = Math.round(clampv(v[2], 0, 1) * 255); px[4 * i + 3] = 255; }
  return px;
}
function transfer(a, b, n, ok) {        // A に B の色の雰囲気を移す。戻り値 { px, fa, fb, fo }
  let fa = toSpace(a, n, ok), fb = toSpace(b, n, ok), fo = matchStats(fa, n, chanStats(fa, n), chanStats(fb, n));
  return { px: fromSpace(fo, n, ok), fa, fb, fo };
}

function draw() {
  background(...BG);
  hudTitle('色の雰囲気を移す：A の色の平均と広がりを、B に合わせる', 'N 画像 A を変える　M 画像 B を変える　X A と B を入れかえ　C カメラを A に　S 保存');
  let live = camGrab(IW, IH);
  if (live) { pxA = new Uint8ClampedArray(live); dirty8 = true; }
  if (dirty8) {
    let n = IW * IH, t1 = transfer(pxA, pxB, n, true), t2 = transfer(pxA, pxB, n, false);
    outOk = t1.px; outRgb = t2.px;
    stats8 = { a: chanStats(t1.fa, n), b: chanStats(t1.fb, n), o: chanStats(t1.fo, n), fa: t1.fa, fb: t1.fb, fo: t1.fo };
    dirty8 = false;
  }
  let sw = IW * 2, sh = IH * 2, x1 = 40, x2 = 380, y1 = 110, y2 = 370;
  showRGBA('A', pxA, IW, IH, x1, y1, sw, sh, false); frameBox(x1, y1, sw, sh);
  showRGBA('B', pxB, IW, IH, x2, y1, sw, sh, false); frameBox(x2, y1, sw, sh);
  showRGBA('ok', outOk, IW, IH, x1, y2, sw, sh, false); frameBox(x1, y2, sw, sh, CYAN);
  showRGBA('rgb', outRgb, IW, IH, x2, y2, sw, sh, false); frameBox(x2, y2, sw, sh);
  note('A：形をもらう' + (live ? '（カメラ）' : '（種 ' + seedA + '）'), x1, y1 + sh + 18, INK, 14);
  note('B：色の雰囲気をもらう（種 ' + seedB + '）', x2, y1 + sh + 18, INK, 14);
  note('A + B の色（OKLab で合わせる）', x1, y2 + sh + 18, CYAN, 14);
  note('A + B の色（RGB で合わせる）', x2, y2 + sh + 18, INK, 14);
  // ---- 右：数の表と、色みの散らばり
  let rx = 740, S = stats8;
  panelBox(rx, 100, 500, 170);
  note('OKLab の平均 / 標準偏差', rx + 14, 126, INK, 14);
  ['L（明るさ）', 'a（緑 ↔ 赤）', 'b（青 ↔ 黄）'].forEach((s, c) => {
    let y = 154 + c * 26; note(s, rx + 14, y, DIMC, 13);
    note(fmtN(S.a.m[c], 3) + ' / ' + fmtN(S.a.s[c], 3), rx + 130, y, INK, 13);
    note(fmtN(S.b.m[c], 3) + ' / ' + fmtN(S.b.s[c], 3), rx + 250, y, INK, 13);
    note(fmtN(S.o.m[c], 3) + ' / ' + fmtN(S.o.s[c], 3), rx + 370, y, CYAN, 13);
  });
  note('A', rx + 130, 236, DIMC, 12); note('B', rx + 250, 236, DIMC, 12); note('移したあと（= B）', rx + 370, 236, CYAN, 12);
  note('移したあとの平均と広がりは、B とぴったり同じ', rx + 14, 258, DIMC, 12);
  let g = { x: rx, y: 300, w: 300, h: 300 }; panelBox(g.x, g.y, g.w, g.h);
  let P = (a, b) => [g.x + g.w / 2 + a * 700, g.y + g.h / 2 - b * 700];
  stroke(...LINEC); line(g.x + g.w / 2, g.y, g.x + g.w / 2, g.y + g.h); line(g.x, g.y + g.h / 2, g.x + g.w, g.y + g.h / 2);
  let n = IW * IH, stepN = Math.max(1, Math.floor(n / DOTS));
  for (let [f, col] of [[S.fa, DIMC], [S.fb, AMBR], [S.fo, CYAN]]) { noStroke(); fill(...col, 150); for (let i = 0; i < n; i += stepN) { let p = P(f[3 * i + 1], f[3 * i + 2]); if (p[0] > g.x && p[0] < g.x + g.w && p[1] > g.y && p[1] < g.y + g.h) rect(p[0], p[1], 2, 2); } }
  note('色みの散らばり（横 a、縦 b）', g.x, g.y - 8, DIMC, 12);
  legendDot(g.x + g.w + 20, g.y + 20, DIMC, 'A'); legendDot(g.x + g.w + 20, g.y + 44, AMBR, 'B'); legendDot(g.x + g.w + 20, g.y + 68, CYAN, '移したあと');
  note('平行移動して', g.x + g.w + 20, g.y + 110, DIMC, 12); note('広げる（縮める）', g.x + g.w + 20, g.y + 130, DIMC, 12); note('だけ → 形は A の', g.x + g.w + 20, g.y + 150, DIMC, 12); note('まま、位置と大きさ', g.x + g.w + 20, g.y + 170, DIMC, 12); note('が B と同じに', g.x + g.w + 20, g.y + 190, DIMC, 12);
  note('RGB で合わせると、R・G・B が別々に動くので、明るさと色みが混ざって変わる', rx, 640, DIMC, 13);
  note('OKLab で合わせると、明るさ（L）と色み（a・b）を別々に合わせられる', rx, 662, CYAN, 13);
  drawSelfTest();
}
function legendDot(x, y, col, s) { noStroke(); fill(...col); rect(x, y - 6, 8, 8); note(s, x + 14, y + 2, INK, 12); }
function keyPressed() {
  if (key === 'n' || key === 'N') { seedA++; pxA = makeStill(seedA, IW, IH); }
  if (key === 'm' || key === 'M') { seedB++; pxB = makeStill(seedB, IW, IH); }
  if (key === 'x' || key === 'X') { [pxA, pxB] = [pxB, pxA]; [seedA, seedB] = [seedB, seedA]; }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) pxA = makeStill(seedA, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('color_transfer', 'png');
  dirty8 = true;
  return false;
}

// やってみよう
// 1. M で B を何枚か変えよう。A の形のまま、雰囲気だけが変わる？
// 2. OKLab と RGB の結果をくらべよう。色がにごるのはどっち？
// 3. matchStats で広がりを合わせず、平均だけ合わせると？（k = 1）
// 4. L（明るさ）のチャンネルだけは A のままにすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okRt = true, worst = 0;
  rngPush(8); for (let k = 0; k < 2000; k++) { let c = [rnd(), rnd(), rnd()], b = oklab2rgb(...rgb2oklab(...c)); worst = Math.max(worst, ...c.map((v, i) => Math.abs(v - b[i]))); } rngPop();
  check('sRGB → OKLab → sRGB で元にもどる（2000 色、いちばん大きいずれ ' + worst.toExponential(1) + ' < 1e-6）', worst < 1e-6);
  check('OKLab：白は L = 1、黒は L = 0、灰色は a = b = 0', near(rgb2oklab(1, 1, 1)[0], 1, 1e-6) && near(rgb2oklab(0, 0, 0)[0], 0, 1e-9) && Math.abs(rgb2oklab(0.5, 0.5, 0.5)[1]) < 1e-6 && Math.abs(rgb2oklab(0.5, 0.5, 0.5)[2]) < 1e-6);
  let W = 48, H = 30, n = W * H, a = makeStill(3, W, H), b = makeStill(21, W, H);
  for (let ok of [true, false]) {
    let t = transfer(a, b, n, ok), so = chanStats(t.fo, n), sb = chanStats(t.fb, n), sa = chanStats(t.fa, n), d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(so.m[c] - sb.m[c]), Math.abs(so.s[c] - sb.s[c]));
    check((ok ? 'OKLab' : 'RGB') + '：移したあとの各チャンネルの平均と標準偏差 = B のもの（1e-3、移す前は ' + fmtN(Math.max(...[0, 1, 2].map((c) => Math.abs(sa.m[c] - sb.m[c]))), 3) + ' ずれていた）', d < 1e-3 && Math.max(...[0, 1, 2].map((c) => Math.abs(sa.m[c] - sb.m[c]))) > 0.01);
  }
  let self = transfer(a, a, n, true), d2 = 0; for (let i = 0; i < 3 * n; i++) d2 = Math.max(d2, Math.abs(self.fo[i] - self.fa[i]));
  check('自分自身の色を移しても変わらない（1e-9）', d2 < 1e-9);
  let flat = new Uint8ClampedArray(4 * n).fill(128), tf = transfer(flat, b, n, true);
  check('平らな画像（広がり 0）でも NaN にならず、平均は B に合う', tf.fo.every((v) => isFinite(v)) && near(chanStats(tf.fo, n).m[0], chanStats(tf.fb, n).m[0], 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室：暗い茶色がかった灰色の地、明るい文字。セーフライトの赤と、シアン）
const BG = [26, 23, 22];                 // 背景（暗室）
const INK = [240, 234, 226];             // 文字
const RED = [236, 92, 72], CYAN = [100, 208, 228], AMBR = [240, 188, 100], GRN = [130, 212, 150], CORAL = [255, 122, 104];
const DIMC = [160, 150, 140], PANEL = [40, 36, 34], LINEC = [78, 70, 66];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let shownImgs = {};
function showRGBA(slot, px, W, H, x, y, dw, dh, crisp) {   // RGBA の数の並び（W × H）を画面の四角 (x, y, dw, dh) に描く
  let im = shownImgs[slot];
  if (!im || im.width !== W || im.height !== H) { im = createImage(W, H); shownImgs[slot] = im; }
  im.loadPixels(); im.pixels.set(px); im.updatePixels();
  if (crisp) noSmooth();
  image(im, x, y, dw, dh);
  if (crisp) smooth();
}
function frameBox(x, y, w, h, col) { noFill(); stroke(...(col || LINEC)); strokeWeight(1); rect(x - 0.5, y - 0.5, w + 1, h + 1); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をくり返せる）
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自作の「静物」テスト画像（種つき）。壁と机、しまの布、玉・花びん・箱、やわらかい影。ファイルは読み込まない
// makeStill(種, 幅, 高さ, t) → RGBA の数の並び（Uint8ClampedArray、長さ 幅 × 高さ × 4）。t を渡すと、玉が 1 つ左右に動く
function hsl2rgb(h, s, l) {             // 色相・彩度・明度（0〜1）→ [r, g, b]（0〜1）
  h = ((h % 1) + 1) % 1;
  let k = (n) => (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
  let f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}
function stillScene(seed) {             // 種 → 場面の決まり（物の種類・位置・大きさ・色）
  rngPush(Math.imul(seed | 0, 7919) + 17);
  let wh = rnd(), th = (wh + 0.3 + 0.4 * rnd()) % 1;
  let sc = { hz: 0.5 + 0.1 * rnd(), wallTop: hsl2rgb(wh, 0.22, 0.22), wallBot: hsl2rgb(wh, 0.25, 0.5), lx: 0.15 + 0.35 * rnd(),
    tFar: hsl2rgb(th, 0.35, 0.56), tNear: hsl2rgb(th, 0.4, 0.34), stripe: hsl2rgb(th + 0.5, 0.45, 0.72), freq: 2.5 + 2 * rnd(), objs: [] };
  let n = 4 + rndInt(2), kinds = [0, 1, 2, 0, 1];
  for (let i = 0; i < n; i++) {
    let fy = sc.hz + 0.07 + (0.86 - sc.hz) * rnd(), near = (fy - sc.hz) / (1 - sc.hz);
    sc.objs.push({ kind: kinds[i], fx: 0.1 + (0.8 * (i + 0.15 + 0.7 * rnd())) / n, fy, r: (0.08 + 0.06 * rnd()) * (0.75 + 0.6 * near), col: hsl2rgb(rnd(), 0.5 + 0.35 * rnd(), 0.42 + 0.18 * rnd()) });
  }
  sc.objs.sort((a, b) => a.fy - b.fy);  // 奥から手前へ描く
  rngPop();
  return sc;
}
function makeStill(seed, W, H, t) {
  let sc = stillScene(seed), out = new Uint8ClampedArray(W * H * 4), A = W / H;
  let Lx = -0.5, Ly = -0.6, Lz = 0.62, Ln = Math.hypot(Lx, Ly, Lz); Lx /= Ln; Ly /= Ln; Lz /= Ln;   // 光は左上の手前から
  let Hx = Lx, Hy = Ly, Hz = Lz + 1, Hn = Math.hypot(Hx, Hy, Hz); Hx /= Hn; Hy /= Hn; Hz /= Hn;
  let obs = sc.objs.map((o) => ({ kind: o.kind, bx: o.fx * A, by: o.fy, r: o.r, col: o.col }));
  if (t !== undefined) { let b = obs.find((o) => o.kind === 0); if (b) b.bx += 0.28 * A * Math.sin(t); }
  let cov = (d) => clampv(d * H + 0.5, 0, 1);   // ふちからの距離 → その画素をおおう割合（ふちをなめらかに）
  let WT = sc.wallTop, WB = sc.wallBot, TF = sc.tFar, TN = sc.tNear, SC = sc.stripe;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let X = (x + 0.5) / H, Y = (y + 0.5) / H, cr, cg, cb;
    if (Y < sc.hz) {                     // 壁：上が暗く、光の当たるところが明るい
      let k = Y / sc.hz, glow = 1 + 0.35 * Math.exp(-((X - sc.lx * A) ** 2 + (Y - 0.15) ** 2) / 0.09);
      cr = (WT[0] + (WB[0] - WT[0]) * k) * glow; cg = (WT[1] + (WB[1] - WT[1]) * k) * glow; cb = (WT[2] + (WB[2] - WT[2]) * k) * glow;
    } else {                             // 机としまの布（遠くほどしまが細い）と、物の影
      let k = (Y - sc.hz) / (1 - sc.hz), u = (X - A / 2) / (0.3 + 0.9 * k), st = clampv(0.5 + 2 * Math.sin(u * 2 * Math.PI * sc.freq), 0, 1) * 0.4;
      cr = TF[0] + (TN[0] - TF[0]) * k; cg = TF[1] + (TN[1] - TF[1]) * k; cb = TF[2] + (TN[2] - TF[2]) * k;
      cr += (SC[0] - cr) * st; cg += (SC[1] - cg) * st; cb += (SC[2] - cb) * st;
      let sh = Y - sc.hz < 0.008 ? 0.78 : 1;
      for (let o of obs) { let dx = (X - o.bx - 0.6 * o.r) / (1.8 * o.r), dy = (Y - o.by) / (0.42 * o.r), d2 = dx * dx + dy * dy; if (d2 < 1) { let q = 1 - Math.sqrt(d2); sh *= 1 - 0.55 * q * q * (3 - 2 * q); } }
      cr *= sh; cg *= sh; cb *= sh;
    }
    for (let o of obs) {                 // 物を奥から順に重ねる
      if (Math.abs(X - o.bx) > 2.2 * o.r || Y > o.by + 0.02 || Y < o.by - 3 * o.r) continue;
      let a = 0, m = 0, sp = 0, cl = o.col;
      if (o.kind === 0) {                // 玉：ランベルトの陰とハイライト
        let cx = o.bx, cy = o.by - o.r, d = Math.hypot(X - cx, Y - cy); a = cov(o.r - d);
        if (a > 0) { let nx = (X - cx) / o.r, ny = (Y - cy) / o.r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); m = 0.2 + 0.8 * Math.max(0, nx * Lx + ny * Ly + nz * Lz); sp = 0.7 * Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 40); }
      } else if (o.kind === 1) {         // 花びん：だ円の胴と細い首
        let cx = o.bx, cy = o.by - 1.15 * o.r, rx = 0.8 * o.r, ry = 1.15 * o.r, e = Math.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2);
        let aBody = cov((1 - e) * rx), nw = 0.3 * o.r, top = o.by - 2.75 * o.r, aNeck = Y < cy ? cov(Math.min(nw - Math.abs(X - cx), Y - top)) : 0;
        a = Math.max(aBody, aNeck);
        if (a > 0) { let hw = aNeck > aBody ? nw : rx * Math.sqrt(Math.max(1e-4, 1 - ((Y - cy) / ry) ** 2)); let nx = clampv((X - cx) / hw, -1, 1), nz = Math.sqrt(1 - nx * nx); m = 0.2 + 0.8 * Math.max(0, nx * Lx + nz * Lz * 0.9 - 0.1 * Ly); sp = 0.5 * Math.pow(Math.max(0, nx * Hx + nz * Hz), 30); }
      } else {                           // 箱：正面・上・右の面で明るさを変える
        let w = 1.6 * o.r, h = 1.2 * o.r, ddx = 0.45 * o.r, ddy = 0.3 * o.r, x0 = o.bx - w / 2, x1 = o.bx + w / 2, y0 = o.by - h, y1 = o.by;
        let aF = cov(Math.min(X - x0, x1 - X, Y - y0, y1 - Y));
        let s1 = (y0 - Y) / ddy, aT = s1 >= 0 && s1 <= 1 ? cov(Math.min(X - (x0 + s1 * ddx), x1 + s1 * ddx - X, y0 - Y, Y - (y0 - ddy))) : 0;
        let s2 = (X - x1) / ddx, aS = s2 >= 0 && s2 <= 1 ? cov(Math.min(Y - (y0 - s2 * ddy), y1 - s2 * ddy - Y, X - x1, x1 + ddx - X)) : 0;
        if (aF > 0) { a = aF; m = 0.78; } else if (aT > 0) { a = aT; m = 1.12; sp = 0.05; } else if (aS > 0) { a = aS; m = 0.45; }
      }
      if (a > 0) { cr += (cl[0] * m + sp - cr) * a; cg += (cl[1] * m + sp - cg) * a; cb += (cl[2] * m + sp - cb) * a; }
    }
    let vig = 1 - 0.28 * ((X / A - 0.5) ** 2 + (Y - 0.5) ** 2), q = 4 * (y * W + x);
    out[q] = Math.round(clampv(cr * vig, 0, 1) * 255); out[q + 1] = Math.round(clampv(cg * vig, 0, 1) * 255); out[q + 2] = Math.round(clampv(cb * vig, 0, 1) * 255); out[q + 3] = 255;
  }
  return out;
}
function hashBytes(a) {                 // 数の並びの指紋（FNV-1a、32 ビットの整数）。同じ並びなら同じ数
  let h = 2166136261;
  for (let i = 0; i < a.length; i++) { h ^= a[i] & 255; h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function lumOf(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }   // 明るさ 0〜1
function lumArray(px, W, H) { let L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = lumOf(px[4 * i], px[4 * i + 1], px[4 * i + 2]); return L; }
function hueOf(r, g, b) {               // 色相 0〜1（灰色は 0）
  let mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d === 0) return 0;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h / 6) % 1 + 1) % 1;
}
// ---- カメラ（C で 自作の画像 ⇔ カメラ）。許可がない・カメラがないときは、自作の画像のまま
let camEl = null, camOn = false, camCanvas = null;
function camToggle() {
  camOn = !camOn;
  if (camOn && !camEl) { try { camEl = createCapture(VIDEO, { flipped: true }); camEl.size(320, 240); camEl.hide(); } catch (e) { camEl = null; } }
  if (!camOn && camEl) { camHalt(camEl.elt); camEl = null; }   // オフにしたら、本当にカメラを止める（ランプも消える）
}
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camReady() { if (!camOn || !camEl || !camEl.elt) return false; let v = camEl.elt; return v.readyState >= 2 && v.videoWidth > 0; }
function camGrab(W, H) {               // カメラ → W × H の RGBA（鏡のように左右反転、まん中を切り抜き）。使えないときは null
  if (!camReady()) return null;
  if (!camCanvas || camCanvas.width !== W || camCanvas.height !== H) { camCanvas = document.createElement('canvas'); camCanvas.width = W; camCanvas.height = H; }
  let v = camEl.elt, ctx = camCanvas.getContext('2d', { willReadFrequently: true });
  let vw = v.videoWidth, vh = v.videoHeight, sw = vw, sh = (vw * H) / W; if (sh > vh) { sh = vh; sw = (vh * W) / H; }
  ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H); ctx.restore();
  return ctx.getImageData(0, 0, W, H).data;
}
// ---- OKLab 色空間（明るさ L と、2 つの色みの軸 a・b）。sRGB（0〜1）⇔ 直線の RGB ⇔ OKLab
function toLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function toGamma(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055; }
const OKM1 = [0.4122214708, 0.5363325363, 0.0514459929, 0.2119034982, 0.6806995451, 0.1073969566, 0.0883024619, 0.2817188376, 0.6299787005];   // 直線の RGB → LMS
const OKM2 = [0.2104542553, 0.793617785, -0.0040720468, 1.9779984951, -2.428592205, 0.4505937099, 0.0259040371, 0.7827717662, -0.808675766];  // ∛LMS → Lab
let okInv = null;
function inv3(m) {                      // 3 × 3 の逆行列（もどす向きは、行きの行列から計算するので、行って帰るとぴったりもどる）
  let [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A / det, (c * h - b * i) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, (c * d - a * f) / det, C / det, (b * g - a * h) / det, (a * e - b * d) / det];
}
function mul3(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
function rgb2oklab(r, g, b) { return mul3(OKM2, mul3(OKM1, [toLinear(r), toLinear(g), toLinear(b)]).map(Math.cbrt)); }
function oklab2rgb(L, a, b) {
  if (!okInv) okInv = [inv3(OKM1), inv3(OKM2)];
  return mul3(okInv[0], mul3(okInv[1], [L, a, b]).map((v) => v * v * v)).map(toGamma);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
