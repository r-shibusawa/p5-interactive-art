// ============================================
// 03 網点（ハーフトーン）─ 印刷はインクを「ぬる・ぬらない」しかできないので、明るさを点の大きさで表す。
// 1 マス（一辺 s）の中で、インクの割合 v をおおう円の半径は r = s·√(v/π)。シアン・マゼンタ・イエローの版を別々の角度の格子で刷り重ねると、
// 離れて見たとき色が混ざって見える（角度をずらすのは、格子どうしが干渉して模様〈モアレ〉が出るのを防ぐため）。点の位置が決まっていて大きさが変わる「AM スクリーン」
// （点の大きさは同じで点の数を変える「ディザ」はシリーズ 82 の 12 へ）
// 1 カラー（CMY）/ 2 白黒 / 3 版を 1 枚ずつ（P で切りかえ）/ ← → 点の間隔 / ↑↓ 格子の角度 / マウス 拡大 / N 次の種 / C カメラ / S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 元の画像の大きさ
const CELLS = [5, 6, 8, 10, 12, 16, 20];// ★ 点の間隔（画面の画素）の候補
const ANG = [15, 75, 0];                 // ★ シアン・マゼンタ・イエローの版の角度（度）。白黒の版は 45 度
const INKS = ['rgb(0,174,239)', 'rgb(236,0,140)', 'rgb(255,242,0)'];   // ★ 3 色のインク
const PAPER = 'rgb(250,246,238)';
let modeH = 1, plate3 = 0, cellI = 2, rot3 = 0, seed3 = 4, orig3 = null, buf3 = null, dots3 = 0, dirty3 = true;
const VW = 640, VH = 400;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig3 = makeStill(seed3, IW, IH);
  buf3 = createGraphics(VW, VH); buf3.pixelDensity(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sampler(px, W, H, w, h, f) {   // 画面の (x, y) → 元の画像のいちばん近い画素 → f(r, g, b)（0〜1 のインク）
  return (x, y) => { let q = 4 * (Math.min(H - 1, Math.floor((y / h) * H)) * W + Math.min(W - 1, Math.floor((x / w) * W))); return f(px[q] / 255, px[q + 1] / 255, px[q + 2] / 255); };
}
function renderHalftone(ctx, px, W, H, w, h, s, mode, plate, rotDeg) {   // 戻り値 = 点の数
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'multiply'; let n = 0, rad = Math.PI / 180;
  if (mode === 2) n += halftoneLayer(ctx, sampler(px, W, H, w, h, (r, g, b) => 1 - lumOf(r * 255, g * 255, b * 255)), 0, 0, w, h, s, (45 + rotDeg) * rad, 'rgb(20,18,16)');
  else for (let c = 0; c < 3; c++) {
    if (mode === 3 && c !== plate) continue;
    n += halftoneLayer(ctx, sampler(px, W, H, w, h, (r, g, b) => 1 - [r, g, b][c]), 0, 0, w, h, s, (ANG[c] + rotDeg) * rad, INKS[c]);   // シアン = 1 − R、マゼンタ = 1 − G、イエロー = 1 − B
  }
  ctx.restore(); return n;
}

function draw() {
  background(...BG);
  hudTitle('網点：明るさを点の大きさで表し、3 色の版を角度をずらして重ねる', '1 カラー（CMY）　2 白黒　3 版を 1 枚ずつ（P で切りかえ）　← → 点の間隔　↑↓ 格子の角度　マウス 拡大　N 次の種　C カメラ　S 保存');
  let live = camGrab(IW, IH);
  if (live) { orig3 = new Uint8ClampedArray(live); dirty3 = true; }
  let s = CELLS[cellI];
  if (dirty3) { dots3 = renderHalftone(buf3.drawingContext, orig3, IW, IH, VW, VH, s, modeH, plate3, rot3); dirty3 = false; }
  let vx = 40, vy = 100;
  image(buf3, vx, vy); frameBox(vx, vy, VW, VH);
  note('点の数 ' + dots3 + '　点の間隔 s = ' + s + ' 画素　角度 ' + (modeH === 2 ? 45 + rot3 + '°' : ANG.map((a) => a + rot3 + '°').join(' / ')), vx, vy + VH + 20, DIMC, 13);
  // ---- 右：元の画像と拡大
  let rx = 720;
  showRGBA('orig', orig3, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(live ? '元：カメラ' : '元：自作の静物（種 ' + seed3 + '）', rx, 268, DIMC, 13);
  let mx = clampv(mouseX - vx, 40, VW - 40), my = clampv(mouseY - vy, 40, VH - 40);
  if (!(mouseX > vx && mouseX < vx + VW && mouseY > vy && mouseY < vy + VH)) { mx = VW * 0.62; my = VH * 0.6; }
  image(buf3, 980, 100, 240, 240, mx - 40, my - 40, 80, 80); frameBox(980, 100, 240, 240, RED);
  noFill(); stroke(...RED); rect(vx + mx - 40, vy + my - 40, 80, 80);
  note('3 倍に拡大', 980, 358, DIMC, 13);
  let y0 = 400;
  note('1 マスの面積 s² のうち、インクの割合 v をおおう円：', rx, y0, INK, 15);
  note('π r² = v · s²　→　r = s · √(v / π)', rx, y0 + 28, CYAN, 17);
  note('シアン = 1 − R、マゼンタ = 1 − G、イエロー = 1 − B（白い紙から光を引く）', rx, y0 + 58, DIMC, 13);
  note('v が π/4（約 0.785）を超えると、となりの点とつながりはじめる', rx, y0 + 80, DIMC, 13);
  note('表示：' + ['', 'カラー（3 版）', '白黒（1 版）', ['シアン', 'マゼンタ', 'イエロー'][plate3] + 'の版だけ'][modeH], rx, y0 + 112, INK, 15);
  // 角度の図：3 本の線
  let cx = rx + 60, cy = y0 + 200;
  for (let c = 0; c < 3; c++) { if (modeH === 2) break; let a = ((ANG[c] + rot3) * Math.PI) / 180; stroke(...[[0, 174, 239], [236, 0, 140], [255, 242, 0]][c]); strokeWeight(3); line(cx - 55 * Math.cos(a), cy + 55 * Math.sin(a), cx + 55 * Math.cos(a), cy - 55 * Math.sin(a)); }
  if (modeH === 2) { let a = ((45 + rot3) * Math.PI) / 180; stroke(...INK); strokeWeight(3); line(cx - 55 * Math.cos(a), cy + 55 * Math.sin(a), cx + 55 * Math.cos(a), cy - 55 * Math.sin(a)); }
  note('版の格子の向き', rx + 140, cy - 10, DIMC, 13);
  note('↑↓ で全部を同じだけ回す', rx + 140, cy + 12, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') modeH = Number(key);
  if (key === 'p' || key === 'P') plate3 = (plate3 + 1) % 3;
  if (key === RIGHT_ARROW) cellI = Math.min(CELLS.length - 1, cellI + 1);
  if (key === LEFT_ARROW) cellI = Math.max(0, cellI - 1);
  if (key === UP_ARROW) rot3 = (rot3 + 5) % 90;
  if (key === DOWN_ARROW) rot3 = (rot3 + 85) % 90;
  if (key === 'n' || key === 'N') { seed3++; orig3 = makeStill(seed3, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) orig3 = makeStill(seed3, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('halftone', 'png');
  dirty3 = true;
  return false;
}

// やってみよう
// 1. 3 で版を 1 枚ずつ見よう。赤い物はどの版に点が多い？
// 2. 点の間隔を 20 にして、画面から離れて見ると？ 近づくと？
// 3. ANG を全部 0 にすると、どんな模様（モアレ）が出る？
// 4. dotRadius の √ をやめて r = s·v / 2 にすると、明るさの見え方はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
  let ctx = cv.getContext('2d', { willReadFrequently: true });
  let inkOf = (v, s, ang) => {           // 一様な明るさの面を網点にして、内側 120 × 120 のインクの割合を画素で数える
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 200, 200);
    halftoneLayer(ctx, () => v, 0, 0, 200, 200, s, ang, '#000');
    let d = ctx.getImageData(40, 40, 120, 120).data, sum = 0; for (let i = 0; i < d.length; i += 4) sum += 1 - d[i] / 255;
    return sum / (120 * 120);
  };
  let lv = [0.1, 0.3, 0.5, 0.7, 0.9], cov = lv.map((v) => inkOf(v, 10, Math.PI / 4));
  check('インクの割合 0.1 → 0.9 の 5 段階で、数えた黒の割合も増える（' + cov.map((c) => fmtN(c, 2)).join(' < ') + '）', cov.every((c, i) => i === 0 || c > cov[i - 1]));
  check('暗い面（0.9）の黒の割合 > 明るい面（0.1）の黒の割合 × 5', cov[4] > 5 * cov[0]);
  check('点が重ならない範囲（v ≤ 0.7）では、数えた割合 ≈ v（πr² = v·s²、±0.04）', [0, 1, 2, 3].every((i) => near(cov[i], lv[i], 0.04)));
  check('格子を 0° と 30° に回しても、割合はほぼ同じ（v = 0.5、±0.03）', near(inkOf(0.5, 10, 0), inkOf(0.5, 10, Math.PI / 6), 0.03));
  let red = new Uint8ClampedArray(4 * 16); for (let i = 0; i < 16; i++) { red[4 * i] = 220; red[4 * i + 1] = 40; red[4 * i + 2] = 50; red[4 * i + 3] = 255; }
  renderHalftone(ctx, red, 4, 4, 200, 200, 8, 1, 0, 0);
  let d = ctx.getImageData(40, 40, 120, 120).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) m[c] += d[i + c] / (120 * 120);
  check('赤い面を 3 版で刷ると、平均の色も赤っぽい（R > G + 40、R > B + 40）', m[0] > m[1] + 40 && m[0] > m[2] + 40);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
