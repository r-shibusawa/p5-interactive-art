// ============================================
// 10 切り絵のように（メディアンカット）─ 画像の色を k 色だけに減らす。全部の画素の色を RGB の箱に入れ、「いちばん幅の広い色の軸」の
// 中央値で箱を 2 つに切る。これを箱が k 個になるまでくり返し、箱ごとの平均の色を使う。どの画素も、k 色のうちいちばん近い色にぬり、
// 色の境目に線を引くと、色紙を切って貼った「切り絵」のようになる（形をなめらかにするモルフォロジーはシリーズ 19、k-means で配色を選ぶのはシリーズ 84 の 15 へ）
// ↑↓ 色の数 k / E 境目の線 / O 元の画像 ⇔ 切り絵 / N 次の種 / C カメラ（1 枚取りこむ）/ S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 画像の大きさ（画面には 2 倍で表示）
const PW = 160, PH = 100;               // ★ 色を選ぶときに使う小さな画像（速くするため）
const KS = [2, 3, 4, 5, 6, 8, 10, 12, 16];// ★ 色の数の候補
let kI = 4, edges10 = true, showOrig = false, seed10 = 16, orig10 = null, small10 = null, res10 = null, out10 = null, lab10 = null, cnt10 = [], dirty10 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  setImage10(makeStill(seed10, IW, IH));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function setImage10(px) { orig10 = px; small10 = shrink(px, IW, IH, PW, PH); dirty10 = true; }
function shrink(px, W, H, w, h) {       // 2 × 2 の平均で小さくする
  let out = new Uint8ClampedArray(w * h * 4), fx = W / w, fy = H / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) s += px[4 * ((y * fy + j) * W + x * fx + i) + c]; out[4 * (y * w + x) + c] = Math.round(s / (fx * fy)); }
  return out;
}
function labelImage(px, n, pal) { let L = new Uint8Array(n); for (let i = 0; i < n; i++) L[i] = nearestPal(pal, px[4 * i], px[4 * i + 1], px[4 * i + 2]); return L; }   // どの画素も、いちばん近い色の番号
function cutout(L, W, H, pal, edge) {   // 番号の画像 → 2 倍の大きさの切り絵（境目に暗い線、右下に少し影）
  let W2 = 2 * W, H2 = 2 * H, out = new Uint8ClampedArray(W2 * H2 * 4);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let l = L[(y >> 1) * W + (x >> 1)], c = pal[l], o = 4 * (y * W2 + x), k = 1;
    if (edge) {
      let lr = x + 1 < W2 ? L[(y >> 1) * W + ((x + 1) >> 1)] : l, ld = y + 1 < H2 ? L[((y + 1) >> 1) * W + (x >> 1)] : l;
      let lu = y >= 2 ? L[((y - 2) >> 1) * W + (x >> 1)] : l, ll = x >= 2 ? L[(y >> 1) * W + ((x - 2) >> 1)] : l;
      if (lr !== l || ld !== l) k = 0.18; else if (lu !== l || ll !== l) k = 0.8;   // 境目の線と、そのとなりの影
    }
    out[o] = c[0] * k; out[o + 1] = c[1] * k; out[o + 2] = c[2] * k; out[o + 3] = 255;
  }
  return out;
}

function draw() {
  background(...BG);
  hudTitle('切り絵のように：メディアンカットで色を k 色に減らし、境目に線を引く', '↑↓ 色の数 k　E 境目の線　O 元の画像 ⇔ 切り絵　N 次の種　C カメラ（1 枚取りこむ）　S 保存');
  let k = KS[kI];
  if (dirty10) {
    res10 = medianCut(small10, PW * PH, k);
    lab10 = labelImage(orig10, IW * IH, res10.pal);
    cnt10 = res10.pal.map(() => 0); for (let v of lab10) cnt10[v]++;
    out10 = cutout(lab10, IW, IH, res10.pal, edges10); dirty10 = false;
  }
  let vx = 40, vy = 100;
  if (showOrig) showRGBA('orig', orig10, IW, IH, vx, vy, 640, 400, false); else showRGBA('cut', out10, IW * 2, IH * 2, vx, vy, 640, 400, false);
  frameBox(vx, vy, 640, 400);
  note(showOrig ? '元の画像（O で切り絵にもどる）' : '切り絵：' + res10.pal.length + ' 色' + (edges10 ? '、境目に線' : ''), vx, vy + 420, DIMC, 13);
  // ---- 右：色の箱
  let rx = 720;
  showRGBA('thumb', orig10, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(camOn ? '元：カメラ（C を押したときの 1 枚）' : '元：自作の静物（種 ' + seed10 + '）', rx, 268, DIMC, 13);
  note('選んだ ' + res10.pal.length + ' 色（箱の平均）と、その色の画素の数', rx, 306, INK, 14);
  let tot = IW * IH, order = res10.pal.map((c, i) => i).sort((a, b) => lumOf(...res10.pal[a]) - lumOf(...res10.pal[b]));
  order.forEach((i, r) => {
    let c = res10.pal[i], y = 322 + r * Math.min(26, 380 / res10.pal.length), hh = Math.min(22, 380 / res10.pal.length - 4);
    noStroke(); fill(c[0], c[1], c[2]); rect(rx, y, 60, hh, 3);
    fill(...CYAN); rect(rx + 70, y + 3, (cnt10[i] / tot) * 300, hh - 6);
    note(Math.round(c[0]) + ', ' + Math.round(c[1]) + ', ' + Math.round(c[2]) + '　' + fmtN((100 * cnt10[i]) / tot, 1) + '%', rx + 380, y + hh - 5, DIMC, 12);
  });
  let y0 = 720;
  note('箱を、いちばん幅の広い軸の中央値で 2 つに切る、をくり返す', rx, y0, DIMC, 12);
  note('→ 箱の画素の数がそろい、広い面積の色の近くに色が多く選ばれる', rx, y0 + 20, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) kI = Math.min(KS.length - 1, kI + 1);
  if (key === DOWN_ARROW) kI = Math.max(0, kI - 1);
  if (key === 'e' || key === 'E') edges10 = !edges10;
  if (key === 'o' || key === 'O') showOrig = !showOrig;
  if (key === 'n' || key === 'N') { seed10++; setImage10(makeStill(seed10, IW, IH)); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) setImage10(makeStill(seed10, IW, IH)); setTimeout(() => { let live = camGrab(IW, IH); if (live) setImage10(new Uint8ClampedArray(live)); }, 1500); }
  if (key === 's' || key === 'S') saveCanvas('posterize_cutout', 'png');
  dirty10 = true;
  return false;
}

// やってみよう
// 1. k を 2・4・8・16 と増やそう。何色あれば、元の画像らしく見える？
// 2. E で線を消すと、切り絵らしさはどう変わる？
// 3. medianCut で「幅の広い軸」ではなく、いつも R で切ると？
// 4. 選んだ色を、自分の好きな色（たとえば 4 色の色紙）に置きかえてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 64, H = 40, n = W * H, a = makeStill(17, W, H), cols = new Set();
  for (let i = 0; i < n; i++) cols.add((a[4 * i] << 16) | (a[4 * i + 1] << 8) | a[4 * i + 2]);
  let exact = true; for (let k of [2, 3, 5, 8, 12]) { let r = medianCut(a, n, k), d = new Set(r.pal.map((c) => c.map((v) => v.toFixed(6)).join())); if (r.pal.length !== k || d.size !== k) exact = false; }
  check('ちがう色が ' + cols.size + ' 色ある画像から、ちょうど k 色（k = 2, 3, 5, 8, 12、どれもちがう色）', exact && cols.size > 12);
  let r6 = medianCut(a, n, 6), seen = new Uint8Array(n), part = true;
  for (let b of r6.boxes) for (let i of b) { if (seen[i]) part = false; seen[i] = 1; }
  check('6 つの箱は画素を重ならずに分ける（どの画素もちょうど 1 つの箱に入る）', part && seen.every((v) => v === 1));
  let L = labelImage(a, n, r6.pal), okNear = true;
  for (let i = 0; i < n; i++) { let d = (j) => (r6.pal[j][0] - a[4 * i]) ** 2 + (r6.pal[j][1] - a[4 * i + 1]) ** 2 + (r6.pal[j][2] - a[4 * i + 2]) ** 2; for (let j = 0; j < 6; j++) if (d(j) < d(L[i]) - 1e-9) okNear = false; }
  check('どの画素も、6 色のうちいちばん近い色にぬられている（全部の色と総当たりでくらべる）', okNear);
  let r2 = medianCut(a, n, 2), s0 = r2.boxes[0].length, s1 = r2.boxes[1].length;
  check('最初の 1 回は中央値で切る：2 つの箱の画素の数はほぼ同じ（' + s0 + ' と ' + s1 + '）', Math.abs(s0 - s1) <= 0.1 * n);
  let three = new Uint8ClampedArray(4 * 30); for (let i = 0; i < 30; i++) { let c = [[200, 30, 30], [30, 200, 30], [30, 30, 200]][i % 3]; three[4 * i] = c[0]; three[4 * i + 1] = c[1]; three[4 * i + 2] = c[2]; three[4 * i + 3] = 255; }
  let r3 = medianCut(three, 30, 5);
  check('3 色しかない画像で k = 5 にしても、3 色で止まる（それぞれの色そのもの）', r3.pal.length === 3 && r3.pal.every((c) => [[200, 30, 30], [30, 200, 30], [30, 30, 200]].some((t) => t.every((v, i) => v === c[i]))));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
