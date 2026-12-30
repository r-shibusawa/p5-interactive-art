// ============================================
// 15 カメラで全部試す 📷 ─ このシリーズの効果を、カメラの映像に実時間でかける。数字キーで切りかえ。
// ① ピクセルソート（01）② 網点（03）③ 文字で描く（04）④ 切り絵（10）⑤ 筆のタッチ（12）。どれも 160 × 100 に小さくした映像の数の並びを、自分のループで計算する。
// カメラが使えないときは自作の静物で動く。人が写った写真や映像を作品に使うときは、写っている人の許可をもらおう
// 1〜5 効果 / ← → 効果の強さ / C カメラ ⇔ 自作の画像 / F 止める（1 枚にする）/ S 保存
// ============================================

const FW = 160, FH = 100;                // ★ 計算する映像の大きさ
const VW = 800, VH = 500;                // 画面に表示する大きさ
const NAMES = ['', 'ピクセルソート', '網点', '文字で描く', '切り絵', '筆のタッチ'];
const LEVELS = [                         // ★ ← → で選ぶ強さ（効果ごとに 4 段）
  null, [[0.5, 0.9], [0.35, 0.9], [0.2, 0.95], [0.05, 1]], [16, 12, 9, 7], [16, 12, 10, 8], [3, 4, 6, 10], [28, 20, 14, 10]];
let fx15 = 1, lv15 = [0, 1, 1, 1, 2, 1], still15 = null, frame15 = null, frozen = false, buf15 = null, pal15 = null, ramp15 = null, rampSz = 0, seed15 = 26;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  still15 = makeStill(seed15, FW, FH);
  buf15 = createGraphics(VW, VH); buf15.pixelDensity(1);
  camToggle();                           // はじめはカメラ（使えなければ自作の画像）
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function effectSort(px, lv) { let a = new Uint8ClampedArray(px); pixelSort(a, FW, FH, lv[0], lv[1], false, false, false); return a; }
function effectHalftone(ctx, px, s) {
  ctx.save(); ctx.fillStyle = 'rgb(250,246,238)'; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'multiply';
  let at = (c) => (x, y) => 1 - px[4 * (Math.min(FH - 1, Math.floor((y / VH) * FH)) * FW + Math.min(FW - 1, Math.floor((x / VW) * FW))) + c] / 255;
  [[15, 'rgb(0,174,239)'], [75, 'rgb(236,0,140)'], [0, 'rgb(255,242,0)']].forEach(([ang, css], c) => halftoneLayer(ctx, at(c), 0, 0, VW, VH, s, (ang * Math.PI) / 180, css));
  ctx.restore();
}
function effectAscii(ctx, px, sz) {
  if (rampSz !== sz) { ramp15 = rampOf([...' .:-=+*#%@'], sz); rampSz = sz; }
  ctx.font = sz + 'px monospace'; ctx.textBaseline = 'top'; let cw = ctx.measureText('M').width, ch = Math.ceil(sz * 1.15), cols = Math.floor(VW / cw), rows = Math.floor(VH / ch);
  ctx.fillStyle = 'rgb(26,23,22)'; ctx.fillRect(0, 0, VW, VH); ctx.fillStyle = 'rgb(240,234,226)';
  for (let j = 0; j < rows; j++) {
    let s = '';
    for (let i = 0; i < cols; i++) { let q = 4 * (Math.floor(((j + 0.5) * FH) / rows) * FW + Math.floor(((i + 0.5) * FW) / cols)); s += ramp15[rampIndex(lumOf(px[q], px[q + 1], px[q + 2]), ramp15.length)].ch; }
    ctx.fillText(s, 0, j * ch);
  }
}
function effectCutout(px, k) {
  if (!pal15 || pal15.length !== k || frameCount % 15 === 0) pal15 = medianCut(px, FW * FH, k).pal;   // 色選びは 15 コマに 1 回
  let L = new Uint8Array(FW * FH), out = new Uint8ClampedArray(FW * FH * 4);
  for (let i = 0; i < FW * FH; i++) L[i] = nearestPal(pal15, px[4 * i], px[4 * i + 1], px[4 * i + 2]);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { let i = y * FW + x, c = pal15[L[i]], e = (x + 1 < FW && L[i + 1] !== L[i]) || (y + 1 < FH && L[i + FW] !== L[i]) ? 0.25 : 1; out[4 * i] = c[0] * e; out[4 * i + 1] = c[1] * e; out[4 * i + 2] = c[2] * e; out[4 * i + 3] = 255; }
  return out;
}
function effectPaint(g, px, R) {         // 太さ R の筆を、勾配に垂直な向きに並べる（毎フレーム描き直す）
  let { gx, gy } = sobel(lumArray(px, FW, FH), FW, FH), sc = VW / FW;
  g.background(244, 238, 226); g.strokeCap(ROUND);
  for (let [rr, only] of [[R, false], [R / 2, true]]) {
    g.strokeWeight(rr); let st = rr / sc;
    for (let y = st / 2; y < FH; y += st) for (let x = st / 2; x < FW; x += st) {
      let i = Math.floor(y) * FW + Math.floor(x), m = Math.hypot(gx[i], gy[i]);
      if (only && m < 0.04) continue;    // 小さな筆はりんかくの所だけ
      let dx = m > 1e-4 ? -gy[i] / m : 1, dy = m > 1e-4 ? gx[i] / m : 0, h = rr;
      g.stroke(px[4 * i], px[4 * i + 1], px[4 * i + 2]); g.line(x * sc - dx * h, y * sc - dy * h, x * sc + dx * h, y * sc + dy * h);
    }
  }
}

function draw() {
  background(...BG);
  hudTitle('カメラで全部試す 📷：このシリーズの効果を、映像に実時間でかける', '1 ピクセルソート　2 網点　3 文字で描く　4 切り絵　5 筆のタッチ　← → 効果の強さ　C カメラ ⇔ 自作の画像　F 止める　S 保存');
  if (!frozen || !frame15) { let live = camGrab(FW, FH); frame15 = live ? new Uint8ClampedArray(live) : still15; }
  let lv = LEVELS[fx15][lv15[fx15]], vx = 40, vy = 100;
  if (fx15 === 1) showRGBA('fx', effectSort(frame15, lv), FW, FH, vx, vy, VW, VH, false);
  else if (fx15 === 4) showRGBA('fx', effectCutout(frame15, lv), FW, FH, vx, vy, VW, VH, true);
  else { if (fx15 === 2) effectHalftone(buf15.drawingContext, frame15, lv); else if (fx15 === 3) effectAscii(buf15.drawingContext, frame15, lv); else effectPaint(buf15, frame15, lv); image(buf15, vx, vy); }
  frameBox(vx, vy, VW, VH, RED);
  note((camReady() ? (frozen ? 'カメラ（止めた 1 枚）' : 'カメラ') : '自作の静物（カメラなし）') + '　→　' + fx15 + ' ' + NAMES[fx15], vx, vy + VH + 22, INK, 15);
  // ---- 右
  let rx = 880;
  showRGBA('src', frame15, FW, FH, rx, 100, 320, 200, false); frameBox(rx, 100, 320, 200);
  note('元の映像（' + FW + ' × ' + FH + '）', rx, 318, DIMC, 13);
  for (let k = 1; k <= 5; k++) note((k === fx15 ? '▶ ' : '　 ') + k + '  ' + NAMES[k] + '（' + ['', '01', '03', '04', '10', '12'][k] + '）', rx, 350 + k * 26, k === fx15 ? CYAN : DIMC, 15);
  let desc = ['', 'しきい値の範囲 [' + lv + '] の区間を明るさの順に', '点の間隔 ' + lv + ' 画素、3 版を 15°・75°・0°', '文字の大きさ ' + lv + ' 画素、10 文字のランプ', 'メディアンカットで ' + lv + ' 色、境目に線', '筆の太さ ' + lv + ' と ' + lv / 2 + '、りんかくに沿う向き'][fx15];
  note('強さ ' + (lv15[fx15] + 1) + ' / 4：' + desc, rx, 540, INK, 13);
  note('人が写った写真や映像を作品に使うときは、', rx, 590, AMBR, 13);
  note('写っている人の許可をもらおう', rx, 610, AMBR, 13);
  drawSelfTest();
}
function keyPressed() {
  if ('12345'.includes(key) && key !== '') fx15 = Number(key);
  if (key === RIGHT_ARROW) lv15[fx15] = Math.min(3, lv15[fx15] + 1);
  if (key === LEFT_ARROW) lv15[fx15] = Math.max(0, lv15[fx15] - 1);
  if (key === 'c' || key === 'C') camToggle();
  if (key === 'f' || key === 'F') frozen = !frozen;
  if (key === 's' || key === 'S') saveCanvas('webcam_effects', 'png');
  return false;
}

// やってみよう
// 1. 5 つの効果を順に試そう。動いているとき・止まっているときで、いちばん面白いのはどれ？
// 2. F で止めてから ← → で強さを変えると、同じ 1 枚でくらべられる
// 3. 2 つの効果を重ねる（たとえばピクセルソートしてから切り絵）ように書きかえてみよう
// 4. 自分の作品を S で保存して、元のスケッチ（01・03・04・10・12）と見くらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 48, H = 30, a = makeStill(27, W, H), b = new Uint8ClampedArray(a), sp = pixelSort(b, W, H, 0.2, 0.95, false, false, false), ok1 = sp > 0;
  for (let y = 0; y < H; y++) { let ra = [], rb = []; for (let x = 0; x < W; x++) { let q = 4 * (y * W + x); ra.push((a[q] << 16) | (a[q + 1] << 8) | a[q + 2]); rb.push((b[q] << 16) | (b[q + 1] << 8) | b[q + 2]); } if (ra.sort().join() !== rb.sort().join()) ok1 = false; }
  check('① ピクセルソート：区間があり、どの行も画素の集まりは同じ', ok1);
  let cv = document.createElement('canvas'); cv.width = 120; cv.height = 120; let ctx = cv.getContext('2d', { willReadFrequently: true });
  let cov = [0.2, 0.5, 0.8].map((v) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 120, 120); halftoneLayer(ctx, () => v, 0, 0, 120, 120, 10, 0.3, '#000'); let d = ctx.getImageData(20, 20, 80, 80).data, s = 0; for (let i = 0; i < d.length; i += 4) s += 1 - d[i] / 255; return s / 6400; });
  check('② 網点：インク 0.2 → 0.5 → 0.8 で、数えた黒の割合も増える', cov[0] < cov[1] && cov[1] < cov[2]);
  let r = rampOf([...' .:-=+*#%@'], 14);
  check('③ 文字：ランプの最初は空白（インク 0）で、「.」は「@」より前', r[0].ch === ' ' && r[0].ink === 0 && r.findIndex((e) => e.ch === '.') >= 0 && r.findIndex((e) => e.ch === '.') < r.findIndex((e) => e.ch === '@'));
  let m = medianCut(a, W * H, 6), okN = m.pal.length === 6;
  for (let i = 0; i < W * H; i++) { let j = nearestPal(m.pal, a[4 * i], a[4 * i + 1], a[4 * i + 2]), d = (k) => (m.pal[k][0] - a[4 * i]) ** 2 + (m.pal[k][1] - a[4 * i + 1]) ** 2 + (m.pal[k][2] - a[4 * i + 2]) ** 2; for (let k = 0; k < 6; k++) if (d(k) < d(j)) okN = false; }
  check('④ 切り絵：ちょうど 6 色、どの画素もいちばん近い色', okN);
  let Lr = new Float32Array(10 * 6); for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) Lr[y * 10 + x] = 0.07 * x;
  let sb = sobel(Lr, 10, 6), ok5 = true; for (let y = 0; y < 6; y++) for (let x = 1; x < 9; x++) if (Math.abs(sb.gy[y * 10 + x]) > 1e-7 || Math.abs(sb.gx[y * 10 + x] - 0.07) > 1e-6) ok5 = false;
  check('⑤ 筆のタッチ：横のグラデーションの勾配は横向きだけ（gy = 0、gx = 傾き 0.07）', ok5);
  check('カメラを入れる前は、カメラの画像は「なし」（自作の画像を使う）', camGrab(FW, FH) === null);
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
// ---- ピクセルソート：行（または列）の中で、キー（明るさ・色相）が [lo, hi] に入る「ひと続きの区間」だけを、キーの小さい順に並べかえる
function pixKey(px, i, byHue) { return byHue ? hueOf(px[i], px[i + 1], px[i + 2]) : lumOf(px[i], px[i + 1], px[i + 2]); }
function pixelSort(px, W, H, lo, hi, vertical, byHue, rev) {   // px をその場で並べかえる。戻り値 = 並べかえた区間の数
  let nLine = vertical ? W : H, len = vertical ? H : W, spans = 0;
  for (let l = 0; l < nLine; l++) {
    let at = (k) => 4 * (vertical ? k * W + l : l * W + k), k = 0;
    while (k < len) {
      if (!inBand(pixKey(px, at(k), byHue), lo, hi)) { k++; continue; }
      let s = k; while (k < len && inBand(pixKey(px, at(k), byHue), lo, hi)) k++;
      if (k - s < 2) continue;
      let seg = [];
      for (let j = s; j < k; j++) { let q = at(j); seg.push([pixKey(px, q, byHue), px[q], px[q + 1], px[q + 2]]); }
      seg.sort((a, b) => (rev ? b[0] - a[0] : a[0] - b[0]));   // 同じキーなら元の順（安定な並べかえ）
      for (let j = s; j < k; j++) { let q = at(j), e = seg[j - s]; px[q] = e[1]; px[q + 1] = e[2]; px[q + 2] = e[3]; }
      spans++;
    }
  }
  return spans;
}
function inBand(v, lo, hi) { return v >= lo && v <= hi; }
// ---- 網点（AM スクリーン）：版ごとに角度をつけた格子の点。インクの割合 v（0〜1）→ 点の半径 r = s·√(v/π)（1 マスの面積 s² のうち πr² = v·s²）
function dotRadius(v, s) { return s * Math.sqrt(clampv(v, 0, 1) / Math.PI); }
function halftoneLayer(ctx, inkAt, x0, y0, w, h, s, ang, css) {   // ctx（canvas の 2D）に 1 版ぶんの点。inkAt(画面の x, y) → 0〜1
  let ca = Math.cos(ang), sa = Math.sin(ang), cx = x0 + w / 2, cy = y0 + h / 2, R = Math.ceil(Math.hypot(w, h) / 2 / s) + 1, n = 0;
  ctx.fillStyle = css; ctx.beginPath();
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    let px = cx + (i * ca - j * sa) * s, py = cy + (i * sa + j * ca) * s;   // 回した格子の点
    if (px < x0 - s || px > x0 + w + s || py < y0 - s || py > y0 + h + s) continue;
    let r = dotRadius(inkAt(clampv(px, x0, x0 + w - 1e-6), clampv(py, y0, y0 + h - 1e-6)), s);
    if (r > 0.15) { ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 2 * Math.PI); n++; }
  }
  ctx.fill(); return n;
}
// ---- 文字で描く道具：1 文字ずつ小さなバッファに描いて「インクの量」を測り、少ない順に並べる
function measureInk(chars, sz) {        // 戻り値 [{ ch, ink }]（ink = その文字のマスの明るさの平均 0〜1）
  let cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true }), font = sz + 'px monospace';
  ctx.font = font; let cw = Math.ceil(Math.max(...chars.map((c) => ctx.measureText(c).width), sz * 0.5)), chh = Math.ceil(sz * 1.25);
  cv.width = cw; cv.height = chh; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  return chars.map((ch) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, chh); ctx.fillStyle = '#fff'; ctx.fillText(ch, cw / 2, chh / 2);
    let d = ctx.getImageData(0, 0, cw, chh).data, s = 0; for (let i = 0; i < d.length; i += 4) s += d[i];
    return { ch, ink: s / (255 * cw * chh) };
  });
}
function rampOf(chars, sz) { return measureInk(chars, sz).sort((a, b) => a.ink - b.ink); }   // インクの少ない順（安定な並べかえ）
function rampIndex(v, n) { return Math.min(n - 1, Math.floor(clampv(v, 0, 1) * n)); }      // 明るさ 0〜1 → 文字の番号
// ---- メディアンカット：色の箱を「いちばん幅の広い色の軸」の中央値で 2 つに切ることをくり返し、k 個の箱の平均を色にする
function medianCut(px, n, k) {          // px = RGBA、n = 画素数。戻り値 { pal: [[r,g,b]…], boxes: [[画素の番号…]…] }
  let all = []; for (let i = 0; i < n; i++) all.push(i);
  let boxes = [all];
  let spread = (b) => { let best = -1, ax = 0; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (let i of b) { let v = px[4 * i + c]; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > best) { best = hi - lo; ax = c; } } return [best, ax]; };
  while (boxes.length < k) {
    let bi = -1, bs = 0, bax = 0;
    for (let i = 0; i < boxes.length; i++) { let [s, ax] = spread(boxes[i]); if (s > bs) { bs = s; bi = i; bax = ax; } }
    if (bi < 0) break;                   // どの箱も 1 色だけ → これ以上切れない
    let b = boxes[bi].slice().sort((p, q) => px[4 * p + bax] - px[4 * q + bax] || p - q);
    let m = b.length >> 1, v = px[4 * b[m] + bax];
    while (m > 0 && px[4 * b[m - 1] + bax] === v) m--;          // 同じ値を両側に分けない
    if (m === 0) { m = b.length >> 1; while (m < b.length && px[4 * b[m] + bax] === v) m++; }
    boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
  }
  let pal = boxes.map((b) => { let s = [0, 0, 0]; for (let i of b) for (let c = 0; c < 3; c++) s[c] += px[4 * i + c]; return s.map((v) => v / b.length); });
  return { pal, boxes };
}
function nearestPal(pal, r, g, b) {     // いちばん近い色の番号（同じ距離なら小さい番号）
  let best = 0, bd = Infinity;
  for (let i = 0; i < pal.length; i++) { let d = (pal[i][0] - r) ** 2 + (pal[i][1] - g) ** 2 + (pal[i][2] - b) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
// ---- ソーベルの勾配：明るさの変わり方（gx = 右へ、gy = 下へ）。はしは内側の画素をくり返す
function sobel(L, W, H) {
  let gx = new Float32Array(W * H), gy = new Float32Array(W * H), at = (x, y) => L[clampv(y, 0, H - 1) * W + clampv(x, 0, W - 1)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    gx[y * W + x] = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) / 8;
    gy[y * W + x] = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) / 8;
  }
  return { gx, gy };
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
