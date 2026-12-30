// ============================================
// 01 ピクセルソート ─ 1 行ずつ見て、明るさ（または色相）がしきい値の範囲 [lo, hi] に入る「ひと続きの区間」だけを、明るさの順に並べかえる。
// 範囲の外の画素は動かないので、物の形は残り、区間の中だけが流れるような帯になる。行ではなく列で並べると、上下に流れる。
// 並べかえは区間の中の入れかえだけなので、どの行にも元と同じ画素がそろっている（数は 1 つも増えも減りもしない）
// ↑↓ 下のしきい値 lo / ← → 上のしきい値 hi / D 行 ⇔ 列 / K 明るさ ⇔ 色相 / V 並べる向き / M 区間を表示 / N 次の種 / C カメラ / S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 画像の大きさ（画面には 2 倍で表示）
let lo1 = 0.3, hi1 = 0.85;              // ★ しきい値（0〜1）
let vert1 = false, byHue1 = false, rev1 = false, showSpan1 = false, seed1 = 3, orig1 = null, out1 = null, spans1 = 0, dirty1 = true, row1 = 100;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig1 = makeStill(seed1, IW, IH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function runSort() { out1 = new Uint8ClampedArray(orig1); spans1 = pixelSort(out1, IW, IH, lo1, hi1, vert1, byHue1, rev1); dirty1 = false; }
function spanView(px) {                 // 範囲に入る画素を赤、ほかを暗くした画像（どこが並べかわるか）
  let v = new Uint8ClampedArray(px.length);
  for (let i = 0; i < IW * IH; i++) { let k = pixKey(px, 4 * i, byHue1), inb = inBand(k, lo1, hi1), L = lumOf(px[4 * i], px[4 * i + 1], px[4 * i + 2]) * 255; v[4 * i] = inb ? 200 + L * 0.2 : L * 0.25; v[4 * i + 1] = inb ? 60 + L * 0.2 : L * 0.25; v[4 * i + 2] = inb ? 50 : L * 0.25; v[4 * i + 3] = 255; }
  return v;
}

function draw() {
  background(...BG);
  hudTitle('ピクセルソート：しきい値の範囲に入る区間だけを、明るさの順に並べかえる', '↑↓ 下のしきい値 lo　← → 上のしきい値 hi　D 行 ⇔ 列　K 明るさ ⇔ 色相　V 並べる向き　M 区間を表示　N 次の種　C カメラ　S 保存');
  let live = camGrab(IW, IH);
  if (live) { orig1 = new Uint8ClampedArray(live); dirty1 = true; }
  if (dirty1) runSort();
  let vx = 40, vy = 100, vw = IW * 2, vh = IH * 2;
  showRGBA('main', showSpan1 ? spanView(orig1) : out1, IW, IH, vx, vy, vw, vh, false); frameBox(vx, vy, vw, vh);
  if (mouseY >= vy && mouseY < vy + vh && mouseX >= vx && mouseX < vx + vw) row1 = vert1 ? Math.floor((mouseX - vx) / 2) : Math.floor((mouseY - vy) / 2);
  row1 = clampv(row1, 0, (vert1 ? IW : IH) - 1);
  stroke(...CYAN); strokeWeight(1); if (vert1) line(vx + row1 * 2 + 1, vy, vx + row1 * 2 + 1, vy + vh); else line(vx, vy + row1 * 2 + 1, vx + vw, vy + row1 * 2 + 1);
  note(showSpan1 ? '赤 = 範囲に入る画素（ここだけが並べかわる）' : '並べかえたあと（' + spans1 + ' 区間）', vx, vy + vh + 20, DIMC, 13);
  // ---- 右：元の画像と、えらんだ 1 行のキー
  let rx = 720;
  showRGBA('orig', orig1, IW, IH, rx, 100, 320, 200, false); frameBox(rx, 100, 320, 200);
  note(live ? '元：カメラ' : '元：自作の静物（種 ' + seed1 + '）', rx, 318, DIMC, 13);
  let g = { x: rx, y: 350, w: 500, h: 160 }, len = vert1 ? IH : IW;
  panelBox(g.x, g.y, g.w, g.h);
  noStroke(); fill(...RED, 40); rect(g.x, g.y + g.h * (1 - hi1), g.w, g.h * (hi1 - lo1));
  let keyAt = (px, k) => pixKey(px, 4 * (vert1 ? k * IW + row1 : row1 * IW + k), byHue1);
  for (let [px, col, sw] of [[orig1, DIMC, 1.5], [out1, CYAN, 2]]) { stroke(...col); strokeWeight(sw); noFill(); beginShape(); for (let k = 0; k < len; k++) vertex(g.x + (k / (len - 1)) * g.w, g.y + g.h * (1 - keyAt(px, k))); endShape(); }
  note((vert1 ? '列 ' : '行 ') + row1 + ' の' + (byHue1 ? '色相' : '明るさ') + '：灰色 = 元、シアン = 並べかえたあと、赤い帯 = 範囲 [lo, hi]', g.x, g.y - 8, DIMC, 12);
  let y0 = 548;
  note('範囲 [lo, hi] = [' + fmtN(lo1, 2) + ', ' + fmtN(hi1, 2) + ']　キー = ' + (byHue1 ? '色相' : '明るさ') + '　' + (vert1 ? '列ごと（上下）' : '行ごと（左右）') + '　' + (rev1 ? '大きい順' : '小さい順'), rx, y0, INK, 15);
  note('1. 行を左から見て、キーが範囲に入る画素がひと続きの所を区間にする', rx, y0 + 30, DIMC, 13);
  note('2. 区間の中だけ、キーの順に並べかえる（同じキーなら元の順）', rx, y0 + 52, DIMC, 13);
  note('3. 範囲の外の画素はそのまま → 物のりんかくが残る', rx, y0 + 74, DIMC, 13);
  note('範囲をせまくする → 短い区間がまばらに。広くする → 長い帯', rx, y0 + 104, CYAN, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) lo1 = Math.min(hi1 - 0.05, lo1 + 0.05);
  if (key === DOWN_ARROW) lo1 = Math.max(0, lo1 - 0.05);
  if (key === RIGHT_ARROW) hi1 = Math.min(1, hi1 + 0.05);
  if (key === LEFT_ARROW) hi1 = Math.max(lo1 + 0.05, hi1 - 0.05);
  if (key === 'd' || key === 'D') vert1 = !vert1;
  if (key === 'k' || key === 'K') byHue1 = !byHue1;
  if (key === 'v' || key === 'V') rev1 = !rev1;
  if (key === 'm' || key === 'M') showSpan1 = !showSpan1;
  if (key === 'n' || key === 'N') { seed1++; orig1 = makeStill(seed1, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) orig1 = makeStill(seed1, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('pixel_sorting', 'png');
  dirty1 = true;
  return false;
}

// やってみよう
// 1. lo を 0、hi を 1 にすると？（行全体が 1 つの区間 → 明るさのグラデーションの帯になる）
// 2. M で区間を見ながら、しきい値で「流したい所」だけを選ぼう
// 3. K で色相の順にすると、色が虹のように並ぶ。V で向きを逆に
// 4. pixKey を「赤の値」だけにしたら、どんな並び方になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 96, H = 60, base = makeStill(4, W, H);
  let rowsOk = (a, b, vertical) => {     // どの行（列）でも、画素の集まり（並べかえたコピー）が同じ
    let nl = vertical ? W : H, len = vertical ? H : W;
    for (let l = 0; l < nl; l++) {
      let pa = [], pb = [];
      for (let k = 0; k < len; k++) { let q = 4 * (vertical ? k * W + l : l * W + k); pa.push((a[q] << 16) | (a[q + 1] << 8) | a[q + 2]); pb.push((b[q] << 16) | (b[q + 1] << 8) | b[q + 2]); }
      pa.sort((x, y) => x - y); pb.sort((x, y) => x - y);
      if (pa.join() !== pb.join()) return false;
    }
    return true;
  };
  let monotone = (b, lo, hi, vertical, byHue, rev) => {   // 範囲に入るひと続きの区間の中で、キーが小さい順（rev なら大きい順）
    let nl = vertical ? W : H, len = vertical ? H : W, runs = 0;
    for (let l = 0; l < nl; l++) for (let k = 1; k < len; k++) {
      let q0 = 4 * (vertical ? (k - 1) * W + l : l * W + k - 1), q1 = 4 * (vertical ? k * W + l : l * W + k), k0 = pixKey(b, q0, byHue), k1 = pixKey(b, q1, byHue);
      if (inBand(k0, lo, hi) && inBand(k1, lo, hi)) { runs++; if (rev ? k1 > k0 : k1 < k0) return -1; }
    }
    return runs;
  };
  let a = new Uint8ClampedArray(base), sp = pixelSort(a, W, H, 0.3, 0.85, false, false, false), moved = 0, outsideSame = true;
  for (let i = 0; i < W * H; i++) { if (a[4 * i] !== base[4 * i] || a[4 * i + 1] !== base[4 * i + 1] || a[4 * i + 2] !== base[4 * i + 2]) moved++; if (!inBand(pixKey(base, 4 * i, false), 0.3, 0.85) && (a[4 * i] !== base[4 * i] || a[4 * i + 2] !== base[4 * i + 2])) outsideSame = false; }
  check('区間がある（' + sp + ' 区間）し、実際に画素が動いた（' + moved + ' 画素）', sp > 0 && moved > 0);
  check('並べかえても、どの行も画素の集まりは同じ（並べかえたコピーが一致）', rowsOk(base, a, false));
  check('範囲に入る区間の中は、明るさが小さい順に並んでいる', monotone(a, 0.3, 0.85, false, false, false) > 0);
  check('範囲の外の画素は動かない', outsideSame);
  let b = new Uint8ClampedArray(base), sb = pixelSort(b, W, H, 0.2, 0.9, true, false, true);
  check('列ごと・大きい順でも：どの列も画素の集まりが同じで、区間の中は大きい順', sb > 0 && rowsOk(base, b, true) && monotone(b, 0.2, 0.9, true, false, true) > 0);
  let c = new Uint8ClampedArray(base), sc = pixelSort(c, W, H, 0.05, 0.95, false, true, false);
  check('色相の順でも：画素の集まりが同じで、区間の中は色相が小さい順', sc > 0 && rowsOk(base, c, false) && monotone(c, 0.05, 0.95, false, true, false) > 0);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
