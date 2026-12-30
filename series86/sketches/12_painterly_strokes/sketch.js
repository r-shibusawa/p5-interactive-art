// ============================================
// 12 筆のタッチで描き直す ─ 画像を、短い筆あとを重ねて描き直す。筆の向きは、明るさの勾配（ソーベルで求める、明るさがいちばん変わる向き）に垂直、
// つまり物のりんかくに沿う向き。まず大きな筆で全体をぬり、次に小さな筆で「1 つ前の大きな筆ではずれている所」だけを描き足す。
// 筆の色は、その大きさでぼかした画像の色。大きな筆から小さな筆へ重ねると、細かい所にだけ細かいタッチが残る
// ↑↓ 筆の段の数 / ← → 筆あとの長さ / V 勾配の向きを表示 / スペース 描き直す / N 次の種 / C カメラ（1 枚取りこむ）/ S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 元の画像の大きさ（画面には 2 倍）
const RADII = [16, 8, 4, 2];             // ★ 筆の太さ（画面の画素）。大きい順
const LENS = [1, 2, 3];                  // ★ 筆あとの長さ（筆の太さの何倍か）
const TH = 0.06;                         // ★ 小さな筆を置く「はずれ」の大きさ（色の差、0〜1）
const PER_FRAME = 500;                   // ★ 1 フレームに描く筆あとの数
let nLay = 4, lenI = 1, showDir = false, seed12 = 20, orig12 = null, plan12 = null, idx12 = 0, buf12 = null, grad12 = null;
const VW = IW * 2, VH = IH * 2;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig12 = makeStill(seed12, IW, IH);
  buf12 = createGraphics(VW, VH); buf12.pixelDensity(1);
  restart12();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function boxBlur(px, W, H, r) {         // 半径 r の箱の平均（RGB を 0〜1 で）。r = 0 ならそのまま
  let out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = [0, 0, 0], n = 0;
    for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(W - 1, x + r); i++) { let q = 4 * (j * W + i); s[0] += px[q]; s[1] += px[q + 1]; s[2] += px[q + 2]; n++; }
    for (let c = 0; c < 3; c++) out[3 * (y * W + x) + c] = s[c] / n / 255;
  }
  return out;
}
function planStrokes(px, W, H, nl, lenMul, sd) {   // 筆あとの計画：[段, x, y, 向き dx, dy, 長さ, 太さ, r, g, b]（画面の座標）
  let out = [], prev = null; rngPush(sd);
  for (let l = 0; l < nl; l++) {
    let R = RADII[l], rb = Math.floor(R / 4), bl = boxBlur(px, W, H, rb), L = new Float32Array(W * H), layer = [];
    for (let i = 0; i < W * H; i++) L[i] = 0.2126 * bl[3 * i] + 0.7152 * bl[3 * i + 1] + 0.0722 * bl[3 * i + 2];
    let { gx, gy } = sobel(L, W, H);
    for (let y = R / 2; y < 2 * H; y += R) for (let x = R / 2; x < 2 * W; x += R) {
      let jx = clampv(x + (rnd() - 0.5) * R * 0.6, 0, 2 * W - 1), jy = clampv(y + (rnd() - 0.5) * R * 0.6, 0, 2 * H - 1), i = Math.floor(jy / 2) * W + Math.floor(jx / 2), jit = 1 + (rnd() - 0.5) * 0.08, ang = rnd() * Math.PI;
      let c = [bl[3 * i], bl[3 * i + 1], bl[3 * i + 2]];
      if (prev && Math.max(...c.map((v, k) => Math.abs(v - prev[3 * i + k]))) < TH) continue;   // 1 つ前の大きな筆で足りている所は描かない
      let g = Math.hypot(gx[i], gy[i]), dx = g > 1e-4 ? -gy[i] / g : Math.cos(ang), dy = g > 1e-4 ? gx[i] / g : Math.sin(ang);   // 勾配に垂直
      layer.push([l, jx, jy, dx, dy, R * lenMul, l === 0 ? R * 1.4 : R, clampv(c[0] * jit, 0, 1), clampv(c[1] * jit, 0, 1), clampv(c[2] * jit, 0, 1)]);
    }
    for (let i = layer.length - 1; i > 0; i--) { let j = rndInt(i + 1); [layer[i], layer[j]] = [layer[j], layer[i]]; }   // 段の中では順番をまぜる
    out.push(...layer); prev = bl;
  }
  rngPop(); return out;
}
function restart12() {
  plan12 = planStrokes(orig12, IW, IH, nLay, LENS[lenI], seed12); idx12 = 0;
  buf12.background(244, 238, 226);
  let L = lumArray(orig12, IW, IH); grad12 = sobel(L, IW, IH);
}

function draw() {
  background(...BG);
  hudTitle('筆のタッチで描き直す：勾配に垂直な向きに、大きな筆から小さな筆へ', '↑↓ 筆の段の数　← → 筆あとの長さ　V 勾配の向きを表示　スペース 描き直す　N 次の種　C カメラ（1 枚取りこむ）　S 保存');
  let end = Math.min(plan12.length, idx12 + PER_FRAME);
  buf12.strokeCap(ROUND);
  for (; idx12 < end; idx12++) {
    let s = plan12[idx12], h = s[5] / 2;
    buf12.stroke(s[7] * 255, s[8] * 255, s[9] * 255); buf12.strokeWeight(s[6]);
    buf12.line(s[1] - s[3] * h, s[2] - s[4] * h, s[1] + s[3] * h, s[2] + s[4] * h);
  }
  let vx = 40, vy = 100;
  image(buf12, vx, vy); frameBox(vx, vy, VW, VH);
  if (showDir) {                         // 勾配（シアン）と筆の向き（赤）
    for (let y = 8; y < IH; y += 16) for (let x = 8; x < IW; x += 16) {
      let i = y * IW + x, gx = grad12.gx[i], gy = grad12.gy[i], g = Math.hypot(gx, gy); if (g < 0.004) continue;
      let px = vx + 2 * x, py = vy + 2 * y, s = Math.min(14, 400 * g);
      stroke(...CYAN); strokeWeight(1.5); line(px, py, px + (gx / g) * s, py + (gy / g) * s);
      stroke(...RED); strokeWeight(2); line(px - (-gy / g) * 9, py - (gx / g) * 9, px + (-gy / g) * 9, py + (gx / g) * 9);
    }
  }
  let cur = idx12 < plan12.length ? plan12[idx12][0] : -1;
  note('筆あと ' + idx12 + ' / ' + plan12.length + (cur >= 0 ? '　いま 太さ ' + RADII[cur] + ' の筆' : '　できあがり'), vx, vy + VH + 20, DIMC, 13);
  // ---- 右
  let rx = 720;
  showRGBA('orig', orig12, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(camOn ? '元：カメラ（C を押したときの 1 枚）' : '元：自作の静物（種 ' + seed12 + '）', rx, 268, DIMC, 13);
  note('筆の段（大きい順）', rx, 306, INK, 15);
  for (let l = 0; l < nLay; l++) {
    let n = plan12.filter((s) => s[0] === l).length, y = 330 + l * 34;
    noStroke(); fill(...(l === cur ? RED : INK)); circle(rx + 20, y, Math.min(28, RADII[l] * 1.4));
    note('太さ ' + RADII[l] + '：' + n + ' 本' + (l === 0 ? '（全体）' : '（前の段ではずれている所だけ）'), rx + 46, y + 5, l === cur ? RED : DIMC, 13);
  }
  let y0 = 330 + nLay * 34 + 20;
  note('ソーベル：gx = 右の列 − 左の列、gy = 下の行 − 上の行（重み 1・2・1）', rx, y0, DIMC, 13);
  note('筆の向き = (−gy, gx)：勾配に垂直 → りんかくに沿う', rx, y0 + 22, CYAN, 13);
  note('筆あとの長さ = 太さ × ' + LENS[lenI] + '　V で向きを表示（シアン = 勾配、赤 = 筆）', rx, y0 + 44, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let again = true;
  if (key === UP_ARROW) nLay = Math.min(RADII.length, nLay + 1);
  else if (key === DOWN_ARROW) nLay = Math.max(1, nLay - 1);
  else if (key === RIGHT_ARROW) lenI = Math.min(LENS.length - 1, lenI + 1);
  else if (key === LEFT_ARROW) lenI = Math.max(0, lenI - 1);
  else if (key === 'v' || key === 'V') { showDir = !showDir; again = false; }
  else if (key === 'n' || key === 'N') { seed12++; orig12 = makeStill(seed12, IW, IH); }
  else if (key === 'c' || key === 'C') { camToggle(); orig12 = makeStill(seed12, IW, IH); setTimeout(() => { let live = camGrab(IW, IH); if (live) { orig12 = new Uint8ClampedArray(live); restart12(); } }, 1500); }
  else if (key === 's' || key === 'S') { saveCanvas('painterly_strokes', 'png'); again = false; }
  else if (key !== ' ') again = false;
  if (again) restart12();
  return false;
}

// やってみよう
// 1. 段の数を 1 にすると（大きな筆だけ）、どんな絵？ 1 段ずつ増やしてくらべよう
// 2. 筆あとの長さを 3 にすると、りんかくに沿った長いタッチになる
// 3. 筆の向きを勾配と同じ向き（垂直にしない）にすると、どう見える？
// 4. TH を 0 にすると、小さな筆は全体に置かれる。描く時間と見た目をくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 12, H = 9, ramp = (f) => { let L = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) L[y * W + x] = f(x, y); return L; };
  let h = sobel(ramp((x) => 0.05 * x), W, H), okH = true;
  for (let y = 0; y < H; y++) for (let x = 1; x < W - 1; x++) { let i = y * W + x; if (Math.abs(h.gy[i]) > 1e-7 || Math.abs(h.gx[i] - 0.05) > 1e-6) okH = false; }
  check('横のグラデーション（右へ 0.05 ずつ明るい）：gy = 0、gx = 0.05（内側の列、重みの合計 8 で割ると傾きそのもの）', okH);
  let v = sobel(ramp((x, y) => 0.03 * y), W, H), okV = true;
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) { let i = y * W + x; if (Math.abs(v.gx[i]) > 1e-7 || Math.abs(v.gy[i] - 0.03) > 1e-6) okV = false; }
  check('縦のグラデーション：gx = 0、gy = 0.03（傾きそのもの）', okV);
  let d = sobel(ramp((x, y) => 0.02 * (x + y)), W, H), okD = true;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let i = y * W + x; if (Math.abs(d.gx[i] - d.gy[i]) > 1e-7 || d.gx[i] <= 0) okD = false; }
  check('ななめのグラデーション：gx = gy（45° の向き）', okD);
  let a = makeStill(21, 64, 40), P = planStrokes(a, 64, 40, 3, 2, 5), L = lumArray(a, 64, 40), okPerp = true, nChecked = 0;
  for (let s of P) { let g = Math.hypot(s[3], s[4]); if (Math.abs(g - 1) > 1e-6) okPerp = false; }
  let bl = boxBlur(a, 64, 40, 2), L1 = new Float32Array(64 * 40); for (let i = 0; i < 64 * 40; i++) L1[i] = 0.2126 * bl[3 * i] + 0.7152 * bl[3 * i + 1] + 0.0722 * bl[3 * i + 2];
  let g1 = sobel(L1, 64, 40);
  for (let s of P) if (s[0] === 1) { let i = Math.floor(s[2] / 2) * 64 + Math.floor(s[1] / 2), gg = Math.hypot(g1.gx[i], g1.gy[i]); if (gg > 1e-4) { nChecked++; if (Math.abs(s[3] * g1.gx[i] + s[4] * g1.gy[i]) > 1e-6 * gg + 1e-9) okPerp = false; } }
  check('筆の向きは長さ 1 で、勾配に垂直（内積 0、' + nChecked + ' 本で確かめた）', okPerp && nChecked > 10);
  let n0 = P.filter((s) => s[0] === 0).length, n1 = P.filter((s) => s[0] === 1).length, grid1 = Math.ceil(128 / 8) * Math.ceil(80 / 8);
  check('大きな筆は全体（' + n0 + ' 本 = 格子の点の数）、次の段ははずれている所だけ（' + n1 + ' 本 < ' + grid1 + '）', n0 === Math.ceil(128 / 16) * Math.ceil(80 / 16) && n1 > 0 && n1 < grid1);
  let hp = (Q) => hashBytes(Uint8Array.from(Q.flat().map((x) => Math.round(x * 1000) & 255)));
  check('同じ種なら同じ筆あとの計画、ちがう種ならちがう計画', hp(P) === hp(planStrokes(a, 64, 40, 3, 2, 5)) && hp(P) !== hp(planStrokes(a, 64, 40, 3, 2, 6)));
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
