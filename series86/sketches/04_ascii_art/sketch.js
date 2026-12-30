// ============================================
// 04 文字で描く（アスキーアート）─ 文字にも「濃さ」がある。1 文字ずつ小さなバッファに描いて、白くなった画素の量（インクの量）を数え、
// 少ない順に並べた文字の列（ランプ）を作る。画像をマスに分けて、マスの明るさに合う濃さの文字を置くと、文字だけで絵になる。
// 並べる順は人が決めずに、測って決める（同じ文字でも、フォントが変わると順番が変わることがある）
// 1〜3 文字の種類 / ← → 文字の大きさ / K 白 ⇔ 色つき / E 明るさを広げる / N 次の種 / C カメラ（そのときの 1 枚を取りこむ）/ S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 元の画像の大きさ
const SETS = [' @.#*:+=%-', ' MWNXKBHOAVTLIJ1il.,', '　・一二三人口日目田国書'];   // ★ 文字の種類（順番はばらばら。測って並べかえる）
const SETNAME = ['記号', '英字と数字', '漢字'];
const SIZES = [8, 10, 12, 16, 20];       // ★ 文字の大きさ（画素）
const AW = 760, AH = 475;                // 絵の大きさ（画面の画素）
let setI = 0, sizeI = 1, colorOn = false, stretch4 = true, seed4 = 6, orig4 = null, ramp4 = [], buf4 = null, dirty4 = true, grid4 = { cols: 0, rows: 0 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig4 = makeStill(seed4, IW, IH);
  buf4 = createGraphics(AW, AH); buf4.pixelDensity(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function cellLums(px, W, H, cols, rows) {   // 画像を cols × rows のマスに分けて、マスごとの明るさの平均（と色の平均）
  let L = new Float32Array(cols * rows), C = new Float32Array(cols * rows * 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let x0 = Math.floor((i * W) / cols), x1 = Math.max(x0 + 1, Math.floor(((i + 1) * W) / cols)), y0 = Math.floor((j * H) / rows), y1 = Math.max(y0 + 1, Math.floor(((j + 1) * H) / rows)), s = 0, n = 0, c = [0, 0, 0];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let q = 4 * (y * W + x); s += lumOf(px[q], px[q + 1], px[q + 2]); c[0] += px[q]; c[1] += px[q + 1]; c[2] += px[q + 2]; n++; }
    L[j * cols + i] = s / n; for (let k = 0; k < 3; k++) C[3 * (j * cols + i) + k] = c[k] / n;
  }
  return { L, C };
}
function renderAscii(ctx, px, W, H, ramp, sz, w, h, colored, stretch) {   // ctx に文字の絵を描く。戻り値 { cols, rows }
  ctx.font = sz + 'px monospace'; ctx.textBaseline = 'top';
  let cw = Math.max(...ramp.map((r) => ctx.measureText(r.ch).width)), ch = Math.ceil(sz * 1.15), cols = Math.floor(w / cw), rows = Math.floor(h / ch);
  let { L, C } = cellLums(px, W, H, cols, rows), lo = 1, hi = 0;
  if (stretch) for (let v of L) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  ctx.fillStyle = 'rgb(26,23,22)'; ctx.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) {
    let line1 = '';
    for (let i = 0; i < cols; i++) {
      let v = L[j * cols + i]; if (stretch && hi > lo) v = (v - lo) / (hi - lo);
      let c = ramp[rampIndex(v, ramp.length)].ch;
      if (colored) { let k = 3 * (j * cols + i); ctx.fillStyle = 'rgb(' + Math.round(C[k]) + ',' + Math.round(C[k + 1]) + ',' + Math.round(C[k + 2]) + ')'; ctx.fillText(c, i * cw, j * ch); }
      else line1 += c;
    }
    if (!colored) { ctx.fillStyle = 'rgb(240,234,226)'; ctx.fillText(line1, 0, j * ch); }
  }
  return { cols, rows };
}

function draw() {
  background(...BG);
  hudTitle('文字で描く：文字の「インクの量」を測って並べ、明るさに合う文字を置く', '1〜3 文字の種類　← → 文字の大きさ　K 白 ⇔ 色つき　E 明るさを広げる　N 次の種　C カメラ（1 枚取りこむ）　S 保存');
  if (camOn && frameCount % 30 === 0) { let live = camGrab(IW, IH); if (live) { orig4 = new Uint8ClampedArray(live); dirty4 = true; } }
  if (dirty4) { ramp4 = rampOf([...SETS[setI]], SIZES[sizeI]); grid4 = renderAscii(buf4.drawingContext, orig4, IW, IH, ramp4, SIZES[sizeI], AW, AH, colorOn, stretch4); dirty4 = false; }
  let vx = 40, vy = 100;
  image(buf4, vx, vy); frameBox(vx, vy, AW, AH);
  note(grid4.cols + ' × ' + grid4.rows + ' = ' + grid4.cols * grid4.rows + ' 文字　大きさ ' + SIZES[sizeI] + ' 画素　' + (colorOn ? '色つき（マスの平均の色）' : '白い文字') + (stretch4 ? '　明るさを 0〜1 に広げる' : ''), vx, vy + AH + 20, DIMC, 13);
  // ---- 右：元の画像と、測ったランプ
  let rx = 840;
  showRGBA('orig', orig4, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(camOn ? '元：カメラ（1 秒ごとに取りこむ）' : '元：自作の静物（種 ' + seed4 + '）', rx, 268, DIMC, 13);
  note(setI + 1 + '　' + SETNAME[setI] + '：書いた順', rx, 306, INK, 14);
  note('「' + SETS[setI] + '」', rx, 330, DIMC, 15);
  note('測ったインクの量の順（ランプ）↓', rx, 366, INK, 14);
  let n = ramp4.length, bw = Math.min(36, 400 / n), mx = Math.max(1e-6, ...ramp4.map((r) => r.ink));
  panelBox(rx, 378, 400, 190);
  for (let i = 0; i < n; i++) {
    let x = rx + 8 + i * bw, h = (ramp4[i].ink / mx) * 120;
    noStroke(); fill(...CYAN); rect(x + 2, 528 - h, bw - 4, h);
    fill(...INK); textAlign(CENTER, BASELINE); textSize(Math.min(22, bw)); text(ramp4[i].ch === ' ' ? '␣' : ramp4[i].ch === '　' ? '□' : ramp4[i].ch, x + bw / 2, 556);
  }
  note('棒 = インクの量（いちばん多い文字を 1 にした割合）', rx, 590, DIMC, 12);
  note('いちばん多い「' + ramp4[n - 1].ch + '」= マスの ' + fmtN(ramp4[n - 1].ink * 100, 1) + '% が白', rx, 612, DIMC, 12);
  note('暗いマス → インクの少ない文字（左）、明るいマス → 多い文字（右）', rx, 640, CYAN, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') setI = Number(key) - 1;
  if (key === RIGHT_ARROW) sizeI = Math.min(SIZES.length - 1, sizeI + 1);
  if (key === LEFT_ARROW) sizeI = Math.max(0, sizeI - 1);
  if (key === 'k' || key === 'K') colorOn = !colorOn;
  if (key === 'e' || key === 'E') stretch4 = !stretch4;
  if (key === 'n' || key === 'N') { seed4++; orig4 = makeStill(seed4, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) orig4 = makeStill(seed4, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('ascii_art', 'png');
  dirty4 = true;
  return false;
}

// やってみよう
// 1. 1〜3 で文字の種類を変えて、ランプの順番を見よう。予想と同じ順だった？
// 2. SETS に自分の好きな文字（ひらがな・記号）を足して、測った順を見よう
// 3. 文字の大きさを 8 と 20 でくらべよう。細かいほど元の絵に近い？
// 4. renderAscii で「明るいマスほどインクの少ない文字」にすると（白い紙に黒い文字のとき）どうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r1 = measureInk([...SETS[0]], 16), ink = (ch) => r1.find((r) => r.ch === ch).ink, sorted1 = r1.slice().sort((a, b) => a.ink - b.ink);
  check('空白のインクは 0 で、ランプのいちばん初め', ink(' ') === 0 && sorted1[0].ch === ' ');
  check('「.」のインク < 「#」と「@」のインク、ランプの最初 < 最後', ink('.') < ink('#') && ink('.') < ink('@') && sorted1[0].ink < sorted1[sorted1.length - 1].ink);
  check('測って並べた順は、書いた順と同じではない（並べかえに意味がある）', sorted1.map((r) => r.ch).join('') !== SETS[0]);
  let r3 = measureInk([...SETS[2]], 16), ink3 = (ch) => r3.find((r) => r.ch === ch).ink;
  check('漢字：全角の空白は 0、「一」<「三」<「書」', ink3('　') === 0 && ink3('一') < ink3('三') && ink3('三') < ink3('書'));
  let again = measureInk([...SETS[0]], 16);
  check('同じ文字を測り直すと同じインクの量', again.every((r, i) => r.ink === r1[i].ink));
  let idx = [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1].map((v) => rampIndex(v, 10));
  check('明るさ 0 → 0 番、1 → 最後、明るいほど番号が小さくならない', idx[0] === 0 && idx[6] === 9 && idx.every((v, i) => i === 0 || v >= idx[i - 1]));
  let W = 64, H = 16, g = new Uint8ClampedArray(W * H * 4);   // 左が暗く右が明るい横のグラデーション
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x), v = Math.round((x / (W - 1)) * 255); g[q] = g[q + 1] = g[q + 2] = v; g[q + 3] = 255; }
  let cv = document.createElement('canvas'); cv.width = 300; cv.height = 120; let ctx = cv.getContext('2d', { willReadFrequently: true });
  renderAscii(ctx, g, W, H, sorted1, 12, 300, 120, false, false);
  let part = (x0) => { let d = ctx.getImageData(x0, 0, 100, 120).data, s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (100 * 120 * 255); };
  let p0 = part(0), p1 = part(100), p2 = part(200);
  check('グラデーションを文字で描くと、左・中・右の順に白い画素が増える（' + [p0, p1, p2].map((v) => fmtN(v, 3)).join(' < ') + '）', p0 < p1 && p1 < p2);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
