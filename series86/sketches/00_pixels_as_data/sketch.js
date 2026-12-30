// ============================================
// 00 画像の中身を見る ─ 画像は「数の並び」。1 つの画素は R（赤）・G（緑）・B（青）・A（不透明度）の 4 つの数（0〜255）。
// 幅 IW の画像の (x, y) の画素は、並びの 4 × (y × IW + x) 番目から始まる。自作の静物画像を拡大して、マウスの画素のまわりの数を表示する。
// R・G・B の各チャンネルを別々の白黒の画像にして並べ、明るさの分布（ヒストグラム）も数える（ぼかし・エッジなどの画像フィルタはシリーズ 5 の 09 へ）
// マウス 画素をえらぶ / 1〜4 表示（全部・R・G・B）/ N 次の種 / C カメラ ⇔ 自作の画像 / S 画面を保存
// ============================================

const IW = 160, IH = 100;               // ★ 画像の大きさ（画素）。画面には 4 倍で表示
const ZOOM = 4;                          // ★ 表示の倍率
const NB = 9;                            // ★ 数を表示するマス（NB × NB、奇数）
let seed0 = 1, still0 = null, px0 = null, view0 = 0, hist0 = null, pick0 = [80, 50];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  newImage0();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newImage0() { still0 = makeStill(seed0, IW, IH); }
function histogram(px, n) {             // チャンネルごとに、値 0〜255 の画素がいくつあるか（4 本目は明るさ）
  let h = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (let i = 0; i < n; i++) { h[0][px[4 * i]]++; h[1][px[4 * i + 1]]++; h[2][px[4 * i + 2]]++; h[3][Math.round(lumOf(px[4 * i], px[4 * i + 1], px[4 * i + 2]) * 255)]++; }
  return h;
}
function channelView(px, n, c) {        // 1 つのチャンネルだけを取り出して、白黒の画像にする（c = 0 赤、1 緑、2 青）
  let out = new Uint8ClampedArray(4 * n);
  for (let i = 0; i < n; i++) { let v = px[4 * i + c]; out[4 * i] = v; out[4 * i + 1] = v; out[4 * i + 2] = v; out[4 * i + 3] = 255; }
  return out;
}
function onlyChannel(px, n, c) {        // そのチャンネルの数だけ残して、ほかを 0 に（色つきで見る）
  let out = new Uint8ClampedArray(4 * n);
  for (let i = 0; i < n; i++) { out[4 * i + c] = px[4 * i + c]; out[4 * i + 3] = 255; }
  return out;
}

function draw() {
  background(...BG);
  hudTitle('画像の中身を見る：画素は R・G・B の 4 つの数の並び', 'マウス 画素をえらぶ　1〜4 表示（全部・R・G・B）　N 次の種　C カメラ ⇔ 自作の画像　S 画面を保存');
  let live = camGrab(IW, IH); px0 = live || still0;
  hist0 = histogram(px0, IW * IH);
  let vx = 40, vy = 100, vw = IW * ZOOM, vh = IH * ZOOM;
  showRGBA('main', view0 === 0 ? px0 : onlyChannel(px0, IW * IH, view0 - 1), IW, IH, vx, vy, vw, vh, true);
  frameBox(vx, vy, vw, vh);
  if (mouseX >= vx && mouseX < vx + vw && mouseY >= vy && mouseY < vy + vh) pick0 = [Math.floor((mouseX - vx) / ZOOM), Math.floor((mouseY - vy) / ZOOM)];
  let [mx, my] = pick0, hb = (NB - 1) / 2;
  noFill(); stroke(...RED); strokeWeight(2); rect(vx + (mx - hb) * ZOOM, vy + (my - hb) * ZOOM, NB * ZOOM, NB * ZOOM);
  note((live ? 'カメラ' : '自作の静物（種 ' + seed0 + '）') + '　' + IW + ' × ' + IH + ' 画素 = ' + IW * IH + ' 画素 × 4 つの数 = ' + IW * IH * 4 + ' 個の数', vx, vy + vh + 20, DIMC, 13);
  // ---- 右：マウスのまわりの数
  let cs = 46, gx = 720, gy = 100;
  textAlign(CENTER, CENTER); textSize(11);
  for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) {
    let x = mx - hb + i, y = my - hb + j, cx = gx + i * cs, cy = gy + j * cs;
    if (x < 0 || y < 0 || x >= IW || y >= IH) { noStroke(); fill(...PANEL); rect(cx, cy, cs - 2, cs - 2); continue; }
    let q = 4 * (y * IW + x), r = px0[q], g = px0[q + 1], b = px0[q + 2];
    noStroke(); fill(r, g, b); rect(cx, cy, cs - 2, cs - 2);
    fill(...(lumOf(r, g, b) > 0.5 ? [20, 18, 16] : [245, 240, 232]));
    text(r, cx + cs / 2 - 1, cy + 10); text(g, cx + cs / 2 - 1, cy + 22); text(b, cx + cs / 2 - 1, cy + 34);
  }
  noFill(); stroke(...RED); strokeWeight(3); rect(gx + hb * cs - 1, gy + hb * cs - 1, cs, cs);
  let q = 4 * (my * IW + mx);
  note('(x, y) = (' + mx + ', ' + my + ')　→　並びの ' + q + ' 番目から：', gx, gy + NB * cs + 26, INK, 15);
  note('R = ' + px0[q] + '　G = ' + px0[q + 1] + '　B = ' + px0[q + 2] + '　A = ' + px0[q + 3], gx, gy + NB * cs + 50, CYAN, 16);
  note('番号 = 4 × (y × ' + IW + ' + x) = 4 × (' + my + ' × ' + IW + ' + ' + mx + ') = ' + q, gx, gy + NB * cs + 74, DIMC, 13);
  note('明るさ = 0.2126·R + 0.7152·G + 0.0722·B = ' + fmtN(lumOf(px0[q], px0[q + 1], px0[q + 2]) * 255, 1) + '（緑がいちばん明るく見える）', gx, gy + NB * cs + 96, DIMC, 13);
  // ---- 下：チャンネルとヒストグラム
  let ty = 540, tw = 196, th = 122;
  ['R（赤）', 'G（緑）', 'B（青）'].forEach((s, c) => { showRGBA('ch' + c, channelView(px0, IW * IH, c), IW, IH, vx + c * (tw + 26), ty, tw, th, false); frameBox(vx + c * (tw + 26), ty, tw, th); note(s + 'だけ：明るい = 数が大きい', vx + c * (tw + 26), ty + th + 18, DIMC, 12); });
  let hx = 720, hy = 650, hw = 500, hh = 100, cols = [RED, GRN, CYAN, INK];
  panelBox(hx, hy - 8, hw + 16, hh + 16);
  let mxv = 1; for (let c = 0; c < 4; c++) for (let v = 0; v < 256; v++) mxv = Math.max(mxv, hist0[c][v]);
  for (let c = 0; c < 4; c++) {
    stroke(...cols[c], c === 3 ? 230 : 190); strokeWeight(c === 3 ? 2 : 1.5); noFill(); beginShape();
    for (let v = 0; v < 256; v += 2) vertex(hx + 8 + (v / 255) * hw, hy + hh - Math.min(1, Math.sqrt((hist0[c][v] + hist0[c][v + 1]) / 2 / mxv)) * hh);
    endShape();
  }
  note('ヒストグラム：値ごとの画素の数（赤・緑・青・白 = 明るさ、縦は √）　0 → 255', hx, hy - 16, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3' || key === '4') view0 = Number(key) - 1;
  if (key === 'n' || key === 'N') { seed0++; newImage0(); }
  if (key === 'c' || key === 'C') camToggle();
  if (key === 's' || key === 'S') saveCanvas('pixels_as_data', 'png');
  return false;
}

// やってみよう
// 1. 空（壁）・机・玉のハイライトのそれぞれで R・G・B の数を読もう。白っぽい所は 3 つとも大きい？
// 2. 2〜4 でチャンネルを 1 つずつ見よう。赤い物は R の画像で明るく、B の画像で暗い？
// 3. ヒストグラムの山は、画像のどの部分の色？ N で種を変えるとどう動く？
// 4. channelView を書きかえて、R と B を入れかえた画像を作ってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeStill(11, 64, 40), b = makeStill(11, 64, 40), c = makeStill(12, 64, 40), n = 64 * 40;
  check('自作の画像は、同じ種なら同じ（数の並びの指紋が一致）', hashBytes(a) === hashBytes(b));
  check('種を変えると、ちがう画像になる（指紋がちがう）', hashBytes(a) !== hashBytes(c));
  let colors = new Set(); for (let i = 0; i < n; i++) colors.add((a[4 * i] << 16) | (a[4 * i + 1] << 8) | a[4 * i + 2]);
  check('画像は平らではない（64 × 40 の中に 300 色以上、A はすべて 255）', colors.size > 300 && [...Array(n).keys()].every((i) => a[4 * i + 3] === 255));
  let h = histogram(a, n), okSum = true, okMean = true;
  for (let ch = 0; ch < 3; ch++) {
    let cnt = 0, s1 = 0, s2 = 0; for (let v = 0; v < 256; v++) { cnt += h[ch][v]; s1 += v * h[ch][v]; }
    for (let i = 0; i < n; i++) s2 += a[4 * i + ch];
    if (cnt !== n) okSum = false; if (s1 !== s2) okMean = false;
  }
  check('ヒストグラムの合計 = 画素の数（R・G・B それぞれ）', okSum);
  check('ヒストグラムから求めた値の合計 = 画素の値をそのまま足した合計（整数で一致）', okMean);
  let r = channelView(a, n, 0), g = channelView(a, n, 1), bb = channelView(a, n, 2), back = new Uint8ClampedArray(4 * n);
  for (let i = 0; i < n; i++) { back[4 * i] = r[4 * i]; back[4 * i + 1] = g[4 * i + 1]; back[4 * i + 2] = bb[4 * i + 2]; back[4 * i + 3] = 255; }
  check('R・G・B に分けた 3 枚から元の画像にもどせる（指紋が一致）', hashBytes(back) === hashBytes(a));
  check('白 → 明るさ 1、黒 → 0、緑 255 だけ → 0.7152', near(lumOf(255, 255, 255), 1, 1e-12) && lumOf(0, 0, 0) === 0 && near(lumOf(0, 255, 0), 0.7152, 1e-12));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
