// ============================================
// 06 時間を空間に（スリットスキャン）─ 映像の 1 列（スリット）だけを毎フレーム取り出して、横に並べていく。横の向きが「時間」になる。
// 止まっている物は横にのびた線に、スリットを横切る物はのびたり縮んだりする。② は、行ごとに少しずつ昔のフレームを使う「時間のずれ」：
// 上の行は今、下の行ほど昔。動く物が曲がって見える。昔のフレームは輪のような入れ物（リングバッファ）に入れておく
// 1 スリット / 2 行ごとに時間のずれ / 3 列ごとに時間のずれ / ← → またはマウス スリットの位置 / ↑↓ ずれの大きさ / C カメラ ⇔ 自作の映像 / S 保存
// ============================================

const FW = 128, FH = 80;                 // ★ 1 フレームの大きさ（画素）
const RING = 160;                        // ★ とっておく昔のフレームの数
const OW = 300;                          // ★ スリットを並べる横の長さ（フレーム数）
const LAGS = [0.25, 0.5, 1, 1.5, 2];     // ★ 1 行（1 列）あたりのずれ（フレーム）
let mode6 = 1, slitX = 64, lagI = 2, ring6 = null, slit6 = null, cur6 = null, view6 = null, seed6 = 10, t6 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  ring6 = makeRing(RING, FW, FH); slit6 = new Uint8ClampedArray(OW * FH * 4);
  camToggle();                           // はじめはカメラ（使えなければ自作の映像）
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeRing(n, W, H) { let r = { n, W, H, head: -1, count: 0, slots: [] }; for (let i = 0; i < n; i++) r.slots.push(new Uint8ClampedArray(W * H * 4)); return r; }
function ringPush(r, px) { r.head = (r.head + 1) % r.n; r.slots[r.head].set(px); r.count = Math.min(r.n, r.count + 1); }
function ringAgo(r, k) { k = clampv(Math.floor(k), 0, Math.max(0, r.count - 1)); return r.slots[(r.head - k + r.n) % r.n]; }   // k フレーム前（0 = 今）
function slitPush(out, ow, px, W, H, sx) {   // 横に並べた画像を 1 列左へずらし、右はしに今のスリット（列 sx）を足す
  for (let y = 0; y < H; y++) { out.copyWithin(4 * y * ow, 4 * (y * ow + 1), 4 * (y + 1) * ow); let q = 4 * (y * W + sx), o = 4 * (y * ow + ow - 1); out[o] = px[q]; out[o + 1] = px[q + 1]; out[o + 2] = px[q + 2]; out[o + 3] = 255; }
}
function timeShift(r, lag, byCol) {     // 行 y（列 x）は、y × lag（x × lag）フレーム前の同じ行（列）
  let W = r.W, H = r.H, out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let f = ringAgo(r, (byCol ? x : y) * lag), q = 4 * (y * W + x); out[q] = f[q]; out[q + 1] = f[q + 1]; out[q + 2] = f[q + 2]; out[q + 3] = 255; }
  return out;
}

function draw() {
  background(...BG);
  hudTitle('時間を空間に：映像の 1 列を毎フレーム並べると、横の向きが時間になる', '1 スリット　2 行ごとに時間のずれ　3 列ごとに時間のずれ　← → またはマウス スリットの位置　↑↓ ずれの大きさ　C カメラ ⇔ 自作の映像　S 保存');
  let live = camGrab(FW, FH);
  if (live) cur6 = live; else { t6 += 0.045; cur6 = makeStill(seed6, FW, FH, t6); }
  ringPush(ring6, cur6); slitPush(slit6, OW, cur6, FW, FH, slitX);
  let vx = 40, vy = 100, sc = 3;
  if (mouseIsPressed && mouseX > vx && mouseX < vx + FW * sc && mouseY > vy && mouseY < vy + FH * sc) slitX = clampv(Math.floor((mouseX - vx) / sc), 0, FW - 1);
  showRGBA('cur', cur6, FW, FH, vx, vy, FW * sc, FH * sc, false); frameBox(vx, vy, FW * sc, FH * sc);
  note((live ? '今のカメラの映像' : '自作の映像（玉が左右に動く）') + '　' + FW + ' × ' + FH, vx, vy + FH * sc + 18, DIMC, 13);
  let lag = LAGS[lagI];
  if (mode6 === 1) { stroke(...RED); strokeWeight(2); line(vx + slitX * sc + sc / 2, vy, vx + slitX * sc + sc / 2, vy + FH * sc); }
  else for (let k = 0; k <= 4; k++) { let p = (k / 4) * (mode6 === 2 ? FH : FW); stroke(...CYAN, 160); strokeWeight(1); if (mode6 === 2) line(vx, vy + p * sc, vx + FW * sc, vy + p * sc); else line(vx + p * sc, vy, vx + p * sc, vy + FH * sc); noStroke(); fill(...CYAN); textSize(11); textAlign(LEFT, TOP); text(Math.round(p * lag) + ' 前', mode6 === 2 ? vx + FW * sc + 6 : vx + p * sc + 2, mode6 === 2 ? vy + p * sc - 6 : vy + FH * sc + 22); }
  // ---- 下：結果
  let oy = 400;
  if (mode6 === 1) {
    showRGBA('slit', slit6, OW, FH, vx, oy, 1200, 320, false); frameBox(vx, oy, 1200, 320);
    note('← 昔　　　　スリット（列 ' + slitX + '）を毎フレーム右はしに足す　　　　今 →', vx, oy + 342, DIMC, 13);
  } else {
    view6 = timeShift(ring6, lag, mode6 === 3);
    showRGBA('shift', view6, FW, FH, vx, oy, FW * 4, FH * 4, false); frameBox(vx, oy, FW * 4, FH * 4);
    note((mode6 === 2 ? '行 y は ' : '列 x は ') + (mode6 === 2 ? 'y' : 'x') + ' × ' + lag + ' フレーム前の映像（いちばん昔 = ' + Math.round((mode6 === 2 ? FH - 1 : FW - 1) * lag) + ' フレーム前）', vx, oy + FH * 4 + 22, DIMC, 13);
  }
  // ---- 右上：説明
  let rx = 470;
  panelBox(rx, 100, 770, 250);
  note(['', '① スリットスキャン', '② 行ごとに時間のずれ', '③ 列ごとに時間のずれ'][mode6], rx + 16, 130, INK, 17);
  let lines = mode6 === 1 ? ['毎フレーム、赤い線の 1 列だけを取り出して、下の画像の右はしに足す。', '画像は 1 列ずつ左へ流れる → 横の向きは「時間」、縦は「場所」。', '止まっている物 → 横にのびた線。スリットを横切る物 → 形がゆがむ。', 'ゆっくり通るとのびて、速く通ると縮む。カメラの前で手を動かしてみよう'] :
    ['昔のフレームを ' + RING + ' 枚、輪のような入れ物（リングバッファ）に入れておく。', '新しいフレームは、いちばん古いフレームの場所に上書きする。', (mode6 === 2 ? '上の行は今、下の行ほど昔' : '左の列は今、右の列ほど昔') + 'のフレームから取る（1 ' + (mode6 === 2 ? '行' : '列') + 'あたり ' + lag + ' フレーム）。', '動く物は曲がって見え、止まっている物はそのまま'];
  lines.forEach((s, i) => note(s, rx + 16, 162 + i * 24, DIMC, 13));
  note('リングバッファ：' + ring6.count + ' / ' + RING + ' 枚　今の位置 ' + ring6.head, rx + 16, 270, CYAN, 13);
  let hi6 = Math.floor((ring6.head * 40) / RING);
  for (let i = 0; i < 40; i++) { noStroke(); fill(...(i === hi6 ? RED : (i * RING) / 40 < ring6.count ? LINEC : BG)); rect(rx + 16 + i * 18, 290, 15, 26, 3); }
  note('赤 = 今書きこんだ場所（右へ進み、はしまで行くと左にもどる）', rx + 16, 336, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') mode6 = Number(key);
  if (key === LEFT_ARROW) slitX = Math.max(0, slitX - 4);
  if (key === RIGHT_ARROW) slitX = Math.min(FW - 1, slitX + 4);
  if (key === UP_ARROW) lagI = Math.min(LAGS.length - 1, lagI + 1);
  if (key === DOWN_ARROW) lagI = Math.max(0, lagI - 1);
  if (key === 'c' || key === 'C') camToggle();
  if (key === 's' || key === 'S') saveCanvas('slit_scan', 'png');
  return false;
}

// やってみよう
// 1. スリットの前で手をゆっくり動かす・速く動かす。下の画像の手の幅はどう変わる？
// 2. 自分はじっとして、顔だけ左右に向けると？（止まっている所は横の線になる）
// 3. 2 で「ずれ」を大きくして、手をふってみよう。手はどう曲がる？
// 4. slitPush を「列」ではなく「行」を取り出すように書きかえると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 6, H = 5, n = 8, r = makeRing(n, W, H), fr = (id) => { let p = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < W * H; i++) { p[4 * i] = id; p[4 * i + 1] = i; p[4 * i + 3] = 255; } return p; };
  for (let id = 1; id <= 13; id++) ringPush(r, fr(id));   // 8 枚の輪に 13 枚 → 一周して上書き
  check('リングバッファ：k フレーム前 = 13 − k 番目のフレーム（k = 0〜7、一周して上書きしたあとも）', [0, 1, 2, 3, 4, 5, 6, 7].every((k) => ringAgo(r, k)[0] === 13 - k && ringAgo(r, k)[4] === 13 - k));
  check('とっておける数より昔は、いちばん古いフレーム（8 フレーム前 → 6 番目）', ringAgo(r, 20)[0] === 6 && r.count === n);
  let ow = 10, out = new Uint8ClampedArray(ow * H * 4), sx = 3;
  for (let id = 1; id <= 25; id++) { let p = fr(0); for (let y = 0; y < H; y++) p[4 * (y * W + sx)] = id; slitPush(out, ow, p, W, H, sx); }
  check('スリット：並べた画像の右から k 列目 = k フレーム前のスリット（25 − k）、どの行も', [...Array(ow).keys()].every((k) => [...Array(H).keys()].every((y) => out[4 * (y * ow + ow - 1 - k)] === 25 - k)));
  let ts = timeShift(r, 1.5, false), okRow = true;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x); if (ts[q] !== Math.max(6, 13 - Math.floor(y * 1.5)) || ts[q + 1] !== y * W + x) okRow = false; }
  check('時間のずれ：行 y は ⌊1.5·y⌋ フレーム前の、同じ場所の画素', okRow);
  let tc = timeShift(r, 1, true);
  check('列ごとのずれ：列 x は x フレーム前（行の向きでは変わらない）', [...Array(W).keys()].every((x) => [...Array(H).keys()].every((y) => tc[4 * (y * W + x)] === 13 - x)));
  let m1 = makeStill(10, 48, 30, 0), m2 = makeStill(10, 48, 30, 1);
  check('自作の映像は時間で変わる（t = 0 と 1 で指紋がちがう）が、同じ t なら同じ', hashBytes(m1) !== hashBytes(m2) && hashBytes(m1) === hashBytes(makeStill(10, 48, 30, 0)));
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
