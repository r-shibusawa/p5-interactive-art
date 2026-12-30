// ============================================
// 13 明るさを高さに（ディスプレイスメント）─ 画像を 80 × 50 のマスに分けて、マスの明るさを高さにする：高さ z = 倍率 × 明るさ。
// 平らな格子を明るさの分だけ持ち上げると、画像が 3D のレリーフ（浮き彫り）になる。横の線だけで描くと、線が山の形にふくらんで見える
// 格子の点はスケッチの中で自分で作り（buildGeometry で 1 回だけ組み立てる）、WEBGL で回して見る
// ドラッグ 回す / 1 横線 / 2 縦線 / 3 格子 / 4 面（色つき）/ ↑↓ 高さの倍率 / I 高さを反転 / N 次の種 / C カメラ / S 保存
// ============================================

const IW = 160, IH = 100;               // ★ 元の画像の大きさ
const GW = 80, GH = 50;                  // ★ 格子の点の数（2 × 2 画素の平均）
const CELL = 8;                          // ★ 格子の間隔（3D の空間で）
const HS = [0, 30, 60, 100, 150];        // ★ 高さの倍率の候補
let mode13 = 1, hsI = 2, inv13 = false, seed13 = 22, img13 = null, hgt13 = null, col13 = null, geo13 = null, hud13 = null, rotX = 0.95, rotZ = -0.25, dirty13 = true, hudDirty = true;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(1);
  selfTest();
  img13 = makeStill(seed13, IW, IH);
  hud13 = createGraphics(width, height); hud13.pixelDensity(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); hud13 = createGraphics(width, height); hud13.pixelDensity(1); hudDirty = true; }
function heightField(px, W, H, gw, gh, sc, inv) {   // 2 × 2 の平均の明るさ → 高さ。戻り値 { z, col }
  let z = new Float32Array(gw * gh), col = new Uint8ClampedArray(gw * gh * 3), fx = W / gw, fy = H / gh;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    let s = 0, c = [0, 0, 0];
    for (let y = 0; y < fy; y++) for (let x = 0; x < fx; x++) { let q = 4 * ((j * fy + y) * W + i * fx + x); s += lumOf(px[q], px[q + 1], px[q + 2]); c[0] += px[q]; c[1] += px[q + 1]; c[2] += px[q + 2]; }
    let L = s / (fx * fy); z[j * gw + i] = sc * (inv ? 1 - L : L);
    for (let k = 0; k < 3; k++) col[3 * (j * gw + i) + k] = c[k] / (fx * fy);
  }
  return { z, col };
}
function gridPos(i, j, z) { return [(i - (GW - 1) / 2) * CELL, (j - (GH - 1) / 2) * CELL, z]; }
function buildRelief() {                // 形を組み立てるのは表示のしかたを変えたときだけ。高さと色が変わったときは、点の z と色だけを書きかえる
  let { z, col } = heightField(img13, IW, IH, GW, GH, HS[hsI], inv13); hgt13 = z; col13 = col;
  if (geo13 && geoMode === mode13 && vmap13.length === geo13.vertices.length) {
    for (let k = 0; k < vmap13.length; k++) geo13.vertices[k].z = z[vmap13[k]];
    if (mode13 === 4 && geo13.vertexColors.length === 4 * vmap13.length) for (let k = 0; k < vmap13.length; k++) for (let c = 0; c < 3; c++) geo13.vertexColors[4 * k + c] = col[3 * vmap13[k] + c] / 255;
    freeGeometry(geo13);                 // GPU の中の古い形を捨てる → 次の model() で新しい数が送られる
  } else {
    if (geo13) freeGeometry(geo13);
    vmap13 = []; geoMode = mode13;
    let put = (i, j, ox, oy) => { let k = j * GW + i, p = gridPos(i, j, z[k]); vmap13.push(k); vertex(p[0] + ox, p[1] + oy, p[2]); };
    geo13 = buildGeometry(() => {
      noStroke(); beginShape(TRIANGLES);
      if (mode13 === 4) {
        for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) for (let [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { let k = (j + b) * GW + i + a; fill(col[3 * k], col[3 * k + 1], col[3 * k + 2]); put(i + a, j + b, 0, 0); }
      } else {                           // 線は細い帯（三角形 2 つずつ）にして描く
        let w = 0.9;
        if (mode13 === 1 || mode13 === 3) { fill(...(mode13 === 1 ? CYAN : INK)); for (let j = 0; j < GH; j++) for (let i = 0; i < GW - 1; i++) for (let [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) put(i + a, j, 0, w * b); }
        if (mode13 === 2 || mode13 === 3) { fill(...(mode13 === 2 ? RED : INK)); for (let i = 0; i < GW; i++) for (let j = 0; j < GH - 1; j++) for (let [a, b] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) put(i, j + a, w * b, 0); }
      }
      endShape();
    });
  }
  dirty13 = false; hudDirty = true;
}
let vmap13 = [], geoMode = 0;
function drawHud() {                    // 文字は 2D の板（createGraphics）に描いて、画面の前に貼る
  let g = hud13; g.clear(); g.textWrap(CHAR); g.noStroke();
  g.fill(...INK); g.textSize(22); g.textAlign(LEFT, BASELINE); g.text('明るさを高さに：格子を明るさの分だけ持ち上げた 3D のレリーフ', 30, 38);
  g.fill(...DIMC); g.textSize(14); g.text('ドラッグ 回す　1 横線　2 縦線　3 格子　4 面（色つき）　↑↓ 高さの倍率　I 高さを反転　N 次の種　C カメラ　S 保存', 30, 62);
  g.fill(...PANEL); g.stroke(...LINEC); g.rect(width - 300, 90, 270, 250, 8); g.noStroke();
  g.image(shownImg13(), width - 285, 104, 240, 150);
  g.fill(...DIMC); g.textSize(13); g.text(camReady() ? '元：カメラ' : '元：自作の静物（種 ' + seed13 + '）', width - 285, 274);
  g.fill(...INK); g.text('高さ z = ' + HS[hsI] + ' × ' + (inv13 ? '(1 − 明るさ)' : '明るさ'), width - 285, 298);
  g.fill(...DIMC); g.text(GW + ' × ' + GH + ' = ' + GW * GH + ' 点　' + ['', '横線', '縦線', '格子', '面'][mode13], width - 285, 322);
  let ok = selfTestResults.every((r) => r.ok); g.fill(...(ok ? GRN : CORAL)); g.text(selfTestLine(), width - 170, height - 14);
  hudDirty = false;
}
let thumb13 = null;
function shownImg13() { if (!thumb13) thumb13 = createImage(IW, IH); thumb13.loadPixels(); thumb13.pixels.set(img13); thumb13.updatePixels(); return thumb13; }

function draw() {
  background(...BG);
  if (camOn && frameCount % 30 === 0) { let live = camGrab(IW, IH); if (live) { img13 = new Uint8ClampedArray(live); dirty13 = true; } }
  if (dirty13) buildRelief();
  if (mouseIsPressed) { rotZ += (mouseX - pmouseX) * 0.008; rotX = clampv(rotX + (mouseY - pmouseY) * 0.008, 0, 1.5); }
  push();
  translate(-70, 50, -250);
  rotateX(rotX); rotateZ(rotZ + 0.15 * Math.sin(frameCount * 0.01));
  model(geo13);
  pop();
  if (hudDirty || frameCount % 30 === 0) drawHud();
  push(); resetShader(); image(hud13, -width / 2, -height / 2); pop();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3' || key === '4') mode13 = Number(key);
  if (key === UP_ARROW) hsI = Math.min(HS.length - 1, hsI + 1);
  if (key === DOWN_ARROW) hsI = Math.max(0, hsI - 1);
  if (key === 'i' || key === 'I') inv13 = !inv13;
  if (key === 'n' || key === 'N') { seed13++; img13 = makeStill(seed13, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) img13 = makeStill(seed13, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('displacement_relief', 'png');
  if ('1234iInNcC'.includes(key) || key === UP_ARROW || key === DOWN_ARROW) dirty13 = true;   // 形が変わるキーのときだけ組み立て直す
  return false;
}

// やってみよう
// 1. 1 の横線で、高さの倍率を 0 から上げていこう。どこから「立体」に見える？
// 2. I で反転すると（暗い所が高い）、影の所が山になる
// 3. 4 の面にして、横から見ると何が見える？
// 4. 高さを明るさではなく「赤 − 青」にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 8, H = 6, px = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x), v = (x * 30 + y * 7) % 256; px[q] = px[q + 1] = px[q + 2] = v; px[q + 3] = 255; }
  let f = heightField(px, W, H, 4, 3, 100, false), ok = true;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { let s = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) s += px[4 * ((2 * j + y) * W + 2 * i + x)] / 255; if (Math.abs(f.z[j * 4 + i] - (100 * s) / 4) > 1e-4) ok = false; }
  check('高さ = 倍率 × （2 × 2 の画素の明るさの平均）（灰色の画像で、手計算と 1e-4 まで一致）', ok);
  let blk = new Uint8ClampedArray(16 * 4), wht = new Uint8ClampedArray(16 * 4).fill(255); for (let i = 3; i < 64; i += 4) blk[i] = 255;
  check('黒 → 高さ 0、白 → 高さ = 倍率、反転するとその逆', heightField(blk, 4, 4, 2, 2, 80, false).z.every((v) => v === 0) && heightField(wht, 4, 4, 2, 2, 80, false).z.every((v) => near(v, 80, 1e-4)) && heightField(wht, 4, 4, 2, 2, 80, true).z.every((v) => near(v, 0, 1e-4)));
  let a = makeStill(23, IW, IH), F = heightField(a, IW, IH, GW, GH, 60, false), L = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let s = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { let q = 4 * ((2 * j + y) * IW + 2 * i + x); s += lumOf(a[q], a[q + 1], a[q + 2]); } L.push(s / 4); }
  let idx = L.map((v, i) => i).sort((p, q) => L[p] - L[q]), mono = idx.every((k, r) => r === 0 || F.z[k] >= F.z[idx[r - 1]] - 1e-6);
  check('明るいマスほど高い（' + GW * GH + ' 点を明るさの順に並べると、高さも小さい順）', mono && F.z.length === GW * GH);
  check('高さはどれも 0〜倍率の中で、平らではない', F.z.every((v) => v >= 0 && v <= 60 + 1e-4) && Math.max(...F.z) - Math.min(...F.z) > 10);
  let p0 = gridPos(0, 0, 5), p1 = gridPos(GW - 1, GH - 1, 5);
  check('格子はまん中が原点：左上と右下が反対の位置、間隔 ' + CELL, near(p0[0], -p1[0], 1e-9) && near(p0[1], -p1[1], 1e-9) && near(p1[0] - p0[0], (GW - 1) * CELL, 1e-9));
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
