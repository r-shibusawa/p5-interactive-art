// ============================================
// 07 映像のフィードバック ─ 前のフレームを少し回して、少し縮めて（または広げて）、少し暗くしてから、今の映像を上に重ねる。これを毎フレームくり返す。
// カメラをモニターに向けたときのような、どこまでも続く回廊やうずまきができる。画素ごとに「前のフレームのどこから来たか」を逆に計算して、
// まわりの 4 画素から補間して取る（双線形補間）。色の回転を入れると、重なるたびに色が少しずつ変わる
// 1 画像を中に重ねる / 2 マウスで光を描く / 3 カメラを中に重ねる / ← → 回転 / ↑↓ 拡大・縮小 / D 暗くなる速さ / H 色の回転 / スペース 消す / S 保存
// ============================================

const FW = 320, FH = 200;                // ★ 計算する大きさ（画面には 2 倍で表示）
const DECAYS = [0.9, 0.95, 0.98, 1];     // ★ 1 回ごとに残す明るさの割合
const INSET = 0.42;                      // ★ 中に重ねる映像の大きさ（幅の割合）
let src7 = 1, rot7 = 2, zoom7 = 1.04, decI = 2, hueOn = true, acc7 = null, tmp7 = null, still7 = null, out7 = null, seed7 = 12;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  acc7 = new Float32Array(FW * FH * 3); tmp7 = new Float32Array(FW * FH * 3); out7 = new Uint8ClampedArray(FW * FH * 4);
  still7 = makeStill(seed7, Math.round(FW * INSET), Math.round(FH * INSET));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function hueMatrix(deg) {               // 灰色の軸（1,1,1）のまわりに色を回す 3 × 3 の行列（灰色は変わらず、R + G + B も変わらない）
  let a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), k = (1 - c) / 3, r3 = Math.sqrt(1 / 3) * s;
  return [c + k, k - r3, k + r3, k + r3, c + k, k - r3, k - r3, k + r3, c + k];
}
function feedbackStep(src, dst, W, H, deg, zm, dec, hm) {   // dst(p) = dec × 色の回転 × src(中心 + 回転(−deg)·(p − 中心) / zm)
  let a = (-deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cx = (W - 1) / 2, cy = (H - 1) / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let dx = (x - cx) / zm, dy = (y - cy) / zm, sx = cx + ca * dx - sa * dy, sy = cy + sa * dx + ca * dy, o = 3 * (y * W + x);
    let x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, v = [0, 0, 0];
    if (x0 >= 0 && y0 >= 0 && x0 < W && y0 < H) {   // まわりの 4 画素の重みつき平均（外は黒）
      for (let k = 0; k < 4; k++) {
        let xx = x0 + (k & 1), yy = y0 + (k >> 1), wgt = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
        if (wgt === 0 || xx >= W || yy >= H) continue;
        let q = 3 * (yy * W + xx); v[0] += wgt * src[q]; v[1] += wgt * src[q + 1]; v[2] += wgt * src[q + 2];
      }
    }
    if (hm) v = [hm[0] * v[0] + hm[1] * v[1] + hm[2] * v[2], hm[3] * v[0] + hm[4] * v[1] + hm[5] * v[2], hm[6] * v[0] + hm[7] * v[1] + hm[8] * v[2]];
    dst[o] = clampv(dec * v[0], 0, 255); dst[o + 1] = clampv(dec * v[1], 0, 255); dst[o + 2] = clampv(dec * v[2], 0, 255);
  }
}
function pasteInset(acc, W, H, px, iw, ih) {   // まん中に iw × ih の映像を重ねる（ふちに細い白い枠）
  let x0 = Math.floor((W - iw) / 2), y0 = Math.floor((H - ih) / 2);
  for (let y = -1; y <= ih; y++) for (let x = -1; x <= iw; x++) {
    let o = 3 * ((y0 + y) * W + x0 + x), edge = x < 0 || y < 0 || x >= iw || y >= ih;
    if (edge) { acc[o] = acc[o + 1] = acc[o + 2] = 235; continue; }
    let q = 4 * (y * iw + x); acc[o] = px[q]; acc[o + 1] = px[q + 1]; acc[o + 2] = px[q + 2];
  }
}

function draw() {
  background(...BG);
  hudTitle('映像のフィードバック：前のフレームを回して縮めて重ねる、をくり返す', '1 画像を中に重ねる　2 マウスで光を描く　3 カメラを中に重ねる　← → 回転　↑↓ 拡大・縮小　D 暗くなる速さ　H 色の回転　スペース 消す　S 保存');
  feedbackStep(acc7, tmp7, FW, FH, rot7, zoom7, DECAYS[decI], hueOn ? hueMatrix(6) : null);
  [acc7, tmp7] = [tmp7, acc7];
  let iw = still7.length / 4 / Math.round(FH * INSET), ih = Math.round(FH * INSET), vx = 40, vy = 100;
  if (src7 === 1) pasteInset(acc7, FW, FH, still7, iw, ih);
  if (src7 === 3) { let live = camGrab(iw, ih); pasteInset(acc7, FW, FH, live || still7, iw, ih); }
  if (src7 === 2 || mouseIsPressed) {      // マウスの所に光の玉（マウスがないときは自動で回る）
    let inside = mouseX > vx && mouseX < vx + FW * 2 && mouseY > vy && mouseY < vy + FH * 2;
    let mx = inside ? (mouseX - vx) / 2 : FW / 2 + 70 * Math.cos(frameCount * 0.05), my = inside ? (mouseY - vy) / 2 : FH / 2 + 50 * Math.sin(frameCount * 0.07);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { let px = Math.round(mx + x), py = Math.round(my + y), d = Math.hypot(x, y); if (px < 0 || py < 0 || px >= FW || py >= FH || d > 6) continue; let o = 3 * (py * FW + px), w = 1 - d / 6.5; acc7[o] = Math.max(acc7[o], 255 * w); acc7[o + 1] = Math.max(acc7[o + 1], 120 * w); acc7[o + 2] = Math.max(acc7[o + 2], 90 * w); }
  }
  for (let i = 0; i < FW * FH; i++) { out7[4 * i] = acc7[3 * i]; out7[4 * i + 1] = acc7[3 * i + 1]; out7[4 * i + 2] = acc7[3 * i + 2]; out7[4 * i + 3] = 255; }
  showRGBA('fb', out7, FW, FH, vx, vy, FW * 2, FH * 2, false); frameBox(vx, vy, FW * 2, FH * 2);
  note(['', '中の画像：自作の静物', 'マウスで光を描く（押さないときは自動で回る）', camReady() ? '中の画像：カメラ' : '中の画像：カメラ（使えないので自作の静物）'][src7], vx, vy + FH * 2 + 20, DIMC, 13);
  // ---- 右：設定と、くり返しの図
  let rx = 720, ty = 130;
  panelBox(rx, 100, 520, 250);
  note('毎フレーム：新しい画像 = 暗く × 色を回す × 前の画像を（回す・縮める）', rx + 16, ty, INK, 14);
  note('回転 ' + rot7 + '° / 回　　拡大 × ' + fmtN(zoom7, 2) + ' / 回　　残す明るさ ' + DECAYS[decI] + '　　色の回転 ' + (hueOn ? '6° / 回' : 'なし'), rx + 16, ty + 30, CYAN, 14);
  note('n 回前の映像 = 回転 ' + rot7 + '·n°、大きさ ' + fmtN(zoom7, 2) + 'ⁿ、明るさ ' + DECAYS[decI] + 'ⁿ', rx + 16, ty + 58, DIMC, 13);
  let n50 = DECAYS[decI] < 1 ? Math.ceil(Math.log(0.5) / Math.log(DECAYS[decI])) : Infinity, z10 = zoom7 !== 1 ? Math.log(zoom7 < 1 ? 0.1 : 10) / Math.log(zoom7) : Infinity;
  note('明るさが半分になるまで ' + (isFinite(n50) ? n50 + ' 回' : '消えない') + '、大きさが ' + (zoom7 < 1 ? '1/10' : '10 倍') + ' になるまで ' + (isFinite(z10) ? Math.ceil(z10) + ' 回' : '変わらない'), rx + 16, ty + 82, DIMC, 13);
  note('どの画素も「前の画像のどこから来たか」を逆に計算して、', rx + 16, ty + 116, DIMC, 13);
  note('まわりの 4 画素から補間して取る（双線形補間）', rx + 16, ty + 138, DIMC, 13);
  note('広げる（> 1）→ 中の画像のまわりに、昔の画像が大きくなって並ぶ（回廊）', rx + 16, ty + 168, AMBR, 13);
  note('縮める（< 1）→ 昔の画像は中心へ吸いこまれる（2 の光で試そう）', rx + 16, ty + 190, AMBR, 13);
  let cx = rx + 260, cy = 560;     // 入れ子の四角（n = 0〜7）
  for (let n = 7; n >= 0; n--) {
    let s = Math.pow(zoom7, n), a = (rot7 * n * Math.PI) / 180, w = 210 * INSET * 2.4 * s, h = w / 1.6, b = Math.pow(DECAYS[decI], n);
    push(); translate(cx, cy); rotate(a); noFill(); stroke(INK[0] * b, INK[1] * b, INK[2] * b); strokeWeight(2); rect(-w / 2, -h / 2, w, h); pop();
  }
  note('n = 0〜7 回前の枠（入れ子になる）', rx, 700, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { src7 = Number(key); if ((src7 === 3) !== camOn) camToggle(); }
  if (key === LEFT_ARROW) rot7 = Math.max(-8, rot7 - 1);
  if (key === RIGHT_ARROW) rot7 = Math.min(8, rot7 + 1);
  if (key === UP_ARROW) zoom7 = Math.min(1.08, Math.round((zoom7 + 0.01) * 100) / 100);
  if (key === DOWN_ARROW) zoom7 = Math.max(0.9, Math.round((zoom7 - 0.01) * 100) / 100);
  if (key === 'd' || key === 'D') decI = (decI + 1) % DECAYS.length;
  if (key === 'h' || key === 'H') hueOn = !hueOn;
  if (key === ' ') acc7.fill(0);
  if (key === 'c' || key === 'C') camToggle();
  if (key === 's' || key === 'S') saveCanvas('video_feedback', 'png');
  return false;
}

// やってみよう
// 1. 回転 0、拡大 1.04 にすると、まっすぐな回廊。回転を入れると、うずまきの回廊に
// 2. 2 で光を描きながら、拡大を 0.95 と 1.05 でくらべよう。光は中へ？ 外へ？
// 3. 残す明るさを 1 にすると、いつまでも消えない。0.9 とくらべよう
// 4. hueMatrix の角度を変えると、重なるたびに色がどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 21, H = 21, a = new Float32Array(W * H * 3), b = new Float32Array(W * H * 3);
  rngPush(5); for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) for (let c = 0; c < 3; c++) a[3 * (y * W + x) + c] = Math.floor(rnd() * 256); rngPop();
  let sum = (v) => v.reduce((s, x) => s + x, 0);
  feedbackStep(a, b, W, H, 0, 1, 1, null);
  check('回転 0・拡大 1・明るさ 1 なら、1 回まわしても画像は変わらない', b.every((v, i) => Math.abs(v - a[i]) < 1e-6) && sum(a) > 0);
  feedbackStep(a, b, W, H, 0, 1, 0.9, null);
  check('残す明るさ 0.9 なら、全体の明るさの合計がちょうど 0.9 倍', near(sum(b), 0.9 * sum(a), 1e-6 * sum(a)));
  let c1 = Float32Array.from(a), c2 = new Float32Array(a.length);
  for (let k = 0; k < 4; k++) { feedbackStep(c1, c2, W, H, 90, 1, 1, null); [c1, c2] = [c2, c1]; }
  check('90° を 4 回まわすと元の画像にもどる（1e-3）', c1.every((v, i) => Math.abs(v - a[i]) < 1e-3));
  let d = new Float32Array(W * H * 3), e = new Float32Array(W * H * 3); d[3 * (10 * W + 14)] = 255;   // 中心 (10, 10) から右へ 4 の点
  feedbackStep(d, e, W, H, 0, 1.5, 1, null);
  let best = 0; for (let i = 0; i < W * H; i++) if (e[3 * i] > e[3 * best]) best = i;
  check('拡大 1.5 なら、中心から 4 の点は中心から 6 の所へ動く', best === 10 * W + 16);
  let hm = hueMatrix(37), g = [hm[0] * 100 + hm[1] * 100 + hm[2] * 100, hm[3] * 100 + hm[4] * 100 + hm[5] * 100], col = [200, 40, 90], rc = [0, 1, 2].map((r) => hm[3 * r] * col[0] + hm[3 * r + 1] * col[1] + hm[3 * r + 2] * col[2]);
  check('色の回転：灰色は灰色のまま、R + G + B は変わらない、色は変わる', near(g[0], 100, 1e-9) && near(g[1], 100, 1e-9) && near(rc[0] + rc[1] + rc[2], 330, 1e-9) && Math.max(...rc.map((v, i) => Math.abs(v - col[i]))) > 5);
  let f1 = Float32Array.from(a), f2 = new Float32Array(a.length), ok = true;
  for (let k = 0; k < 120; k++) { feedbackStep(f1, f2, W, H, 7, 1.05, 1, hueMatrix(6)); [f1, f2] = [f2, f1]; }
  for (let v of f1) if (!(v >= 0 && v <= 255)) ok = false;
  check('拡大・回転・色の回転を 120 回くり返しても、値はいつも 0〜255（あふれない）', ok);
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
