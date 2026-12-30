// ============================================
// 05 一筆描き ─ 1 本の線だけで画像を描く。線は横の帯を左右に往復し（または渦巻きでまわり）、画像の暗い所ほど大きく、細かく波打つ。
// 波の高さは帯の幅の半分より小さいので、線はとなりの帯にはみ出さない。離れて見ると、波の多い所が暗く見える。
// 線の総延長（全部つなげた長さ）も数える（点を打って描く点描はシリーズ 22 の 07、点を一筆でつなぐ TSP アートはシリーズ 8 の 15 へ）
// 1 横の往復 / 2 渦巻き / ↑↓ 帯の数 / ← → 波の細かさ / スペース 描き直す / N 次の種 / C カメラ（1 枚取りこむ）/ S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 元の画像の大きさ
const AW = 640, AH = 400;                // 絵の大きさ（画面の画素）
const BANDS = [20, 30, 40, 55, 70];      // ★ 帯の数の候補
const FREQS = [0.12, 0.2, 0.3, 0.45];    // ★ 波の細かさ（1 画素あたりの位相の進み × 2π）の候補
const AMP = 0.46;                        // ★ 波の高さの上限（帯の幅に対する割合、0.5 未満）
const GAM = 1.6;                         // ★ 暗さの強め方（1 より大きいと、中くらいの暗さの波が小さくなる）
const PER_FRAME = 900;                   // ★ 1 フレームに描く線分の数
let shape5 = 1, bandI = 2, freqI = 1, seed5 = 8, orig5 = null, pts5 = [], drawn5 = 0, buf5 = null, len5 = 0, done5 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig5 = makeStill(seed5, IW, IH);
  buf5 = createGraphics(AW, AH); buf5.pixelDensity(1);
  restart5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function darkFn(px, W, H, w, h) {      // 暗さ（0〜1）を返す関数。画像のいちばん明るい所を 0、いちばん暗い所を 1 に広げる（平らな画像はそのまま）
  let lo = 1, hi = 0; for (let i = 0; i < W * H; i++) { let d = 1 - lumOf(px[4 * i], px[4 * i + 1], px[4 * i + 2]); lo = Math.min(lo, d); hi = Math.max(hi, d); }
  let wide = hi - lo > 0.05;
  return (x, y) => { let d = darkAt(px, W, H, x, y, w, h); return Math.pow(wide ? clampv((d - lo) / (hi - lo), 0, 1) : clampv(d, 0, 1), GAM); };
}
function darkAt(px, W, H, x, y, w, h) { let q = 4 * (Math.min(H - 1, Math.max(0, Math.floor((y / h) * H))) * W + Math.min(W - 1, Math.max(0, Math.floor((x / w) * W)))); return 1 - lumOf(px[q], px[q + 1], px[q + 2]); }
function rowLine(px, W, H, w, h, nb, fq) {   // 横の往復。点 [x, y, 帯の番号, 帯の中心]（つなぎの点は帯の番号 −1）
  let band = h / nb, out = [], ph = 0, dk = darkFn(px, W, H, w, h);
  for (let j = 0; j < nb; j++) {
    let yc = (j + 0.5) * band, ltr = j % 2 === 0;
    for (let k = 0; k <= w; k++) {
      let x = ltr ? k : w - k, d = dk(x, yc);
      ph += 2 * Math.PI * fq * (0.15 + d);   // 暗いほど速く波打つ
      out.push([x, yc + AMP * band * d * Math.sin(ph), j, yc]);
    }
    if (j < nb - 1) { let x = ltr ? w : 0; out.push([x, yc + band * 0.5, -1, 0]); ph = 0; }   // 次の帯へ下りるつなぎ
  }
  return out;
}
function spiralLine(px, W, H, w, h, nb, fq) {   // 渦巻き：半径は 1 周で 1 帯ぶん大きくなる。点 [x, y, 周回の番号, 中心の半径]
  let band = h / (2 * nb) * 1.6, rmax = Math.hypot(w, h) / 2, out = [], th = 0.01, ph = 0, dk = darkFn(px, W, H, w, h);
  while (true) {
    let rc = (band * th) / (2 * Math.PI); if (rc > rmax) break;
    let cx = w / 2 + rc * Math.cos(th), cy = h / 2 + rc * Math.sin(th), d = cx >= 0 && cx < w && cy >= 0 && cy < h ? dk(cx, cy) : 0;
    ph += 2 * Math.PI * fq * (0.15 + d);
    let r = rc + AMP * band * d * Math.sin(ph);
    out.push([w / 2 + r * Math.cos(th), h / 2 + r * Math.sin(th), Math.floor(th / (2 * Math.PI)), rc]);
    th += 1 / Math.max(4, rc);           // 1 画素ぶんずつ進む
  }
  return out;
}
function totalLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
function restart5() {
  pts5 = shape5 === 1 ? rowLine(orig5, IW, IH, AW, AH, BANDS[bandI], FREQS[freqI]) : spiralLine(orig5, IW, IH, AW, AH, BANDS[bandI], FREQS[freqI]);
  len5 = totalLen(pts5); drawn5 = 1; done5 = 0;
  buf5.background(238, 232, 222);
}

function draw() {
  background(...BG);
  hudTitle('一筆描き：暗い所ほど大きく細かく波打つ 1 本の線で描く', '1 横の往復　2 渦巻き　↑↓ 帯の数　← → 波の細かさ　スペース 描き直す　N 次の種　C カメラ（1 枚取りこむ）　S 保存');
  let end = Math.min(pts5.length, drawn5 + PER_FRAME);
  if (drawn5 < pts5.length) {
    buf5.stroke(30, 26, 24); buf5.strokeWeight(1.1); buf5.noFill(); buf5.beginShape();
    for (let i = drawn5 - 1; i < end; i++) { buf5.vertex(pts5[i][0], pts5[i][1]); if (i >= drawn5) done5 += Math.hypot(pts5[i][0] - pts5[i - 1][0], pts5[i][1] - pts5[i - 1][1]); }
    buf5.endShape(); drawn5 = end;
  }
  let vx = 40, vy = 100;
  image(buf5, vx, vy); frameBox(vx, vy, AW, AH);
  if (drawn5 < pts5.length) { let p = pts5[drawn5 - 1]; noStroke(); fill(...RED); circle(vx + clampv(p[0], 0, AW), vy + clampv(p[1], 0, AH), 9); }
  note('描いた長さ ' + Math.round(done5) + ' / ' + Math.round(len5) + ' 画素（' + Math.round((100 * drawn5) / pts5.length) + '%）', vx, vy + AH + 20, DIMC, 13);
  // ---- 右
  let rx = 720;
  showRGBA('orig', orig5, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(camOn ? '元：カメラ（C を押したときの 1 枚）' : '元：自作の静物（種 ' + seed5 + '）', rx, 268, DIMC, 13);
  note('線の総延長 = ' + Math.round(len5).toLocaleString() + ' 画素', rx, 310, INK, 18);
  note('= 絵の幅 ' + AW + ' 画素の ' + fmtN(len5 / AW, 1) + ' 倍', rx, 336, CYAN, 15);
  note((shape5 === 1 ? '横の往復：帯 ' : '渦巻き：周 ') + BANDS[bandI] + '（帯の幅 ' + fmtN(shape5 === 1 ? AH / BANDS[bandI] : (AH / (2 * BANDS[bandI])) * 1.6, 1) + ' 画素）　波の細かさ ' + FREQS[freqI], rx, 370, DIMC, 13);
  note('点の数 ' + pts5.length + '（1 画素ずつ進む）', rx, 392, DIMC, 13);
  // 1 本の帯の図
  let gy = 470, gw = 500, gh = 70; panelBox(rx, gy - gh / 2 - 10, gw, gh + 20);
  stroke(...LINEC); line(rx, gy - gh * 0.5 * 0.92, rx + gw, gy - gh * 0.5 * 0.92); line(rx, gy + gh * 0.5 * 0.92, rx + gw, gy + gh * 0.5 * 0.92);
  stroke(...CYAN); strokeWeight(1.5); noFill(); beginShape(); let ph = 0;
  for (let x = 0; x <= gw; x++) { let d = x / gw; ph += 2 * Math.PI * 0.08 * (0.15 + d); vertex(rx + x, gy + AMP * gh * d * Math.sin(ph)); }
  endShape();
  note('明るい（左）→ 暗い（右）：波の高さ = ' + AMP + ' × 帯の幅 × 暗さ', rx, gy + gh / 2 + 34, DIMC, 13);
  note('高さは帯の幅の半分より小さい → となりの帯にはみ出さない', rx, gy + gh / 2 + 56, DIMC, 13);
  note('暗さ = (1 − 明るさ を 0〜1 に広げた値)^' + GAM + '。波の速さも 0.15 + 暗さ に比例', rx, gy + gh / 2 + 78, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let again = true;
  if (key === '1' || key === '2') shape5 = Number(key);
  else if (key === UP_ARROW) bandI = Math.min(BANDS.length - 1, bandI + 1);
  else if (key === DOWN_ARROW) bandI = Math.max(0, bandI - 1);
  else if (key === RIGHT_ARROW) freqI = Math.min(FREQS.length - 1, freqI + 1);
  else if (key === LEFT_ARROW) freqI = Math.max(0, freqI - 1);
  else if (key === 'n' || key === 'N') { seed5++; orig5 = makeStill(seed5, IW, IH); }
  else if (key === 'c' || key === 'C') { camToggle(); orig5 = makeStill(seed5, IW, IH); setTimeout(grab5, 1500); }
  else if (key === 's' || key === 'S') { saveCanvas('continuous_line', 'png'); again = false; }
  else if (key !== ' ') again = false;
  if (again) restart5();
  return false;
}
function grab5() { let live = camGrab(IW, IH); if (live) { orig5 = new Uint8ClampedArray(live); restart5(); } }   // カメラが動き出すのを少し待ってから 1 枚

// やってみよう
// 1. 帯の数を 20 と 70 でくらべよう。線の総延長はどう変わる？
// 2. 2 の渦巻きにすると、どこが描きにくい？（まん中と四すみ）
// 3. AMP を 0.6 にすると、となりの帯とぶつかる。自己テストはどうなる？
// 4. 暗さの代わりに「エッジの強さ」で波打たせると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 64, H = 40, a = makeStill(9, W, H), w = 320, h = 200, nb = 10, band = h / nb;
  let L = rowLine(a, W, H, w, h, nb, 0.2), wave = L.filter((p) => p[2] >= 0), dev = Math.max(...wave.map((p) => Math.abs(p[1] - p[3])));
  check('横の往復：波の点は ' + wave.length + ' 個、どれも自分の帯の中（中心から ' + AMP + ' × 帯の幅 以内）', wave.length === nb * (w + 1) && wave.every((p) => Math.abs(p[1] - p[3]) <= AMP * band + 1e-9 && Math.abs(p[3] - (p[2] + 0.5) * band) < 1e-9));
  check('波の高さは実際に使われている（いちばん大きいずれ ' + fmtN(dev, 1) + ' > 帯の幅の 0.3 倍）', dev > 0.3 * band);
  let maxStep = 0; for (let i = 1; i < L.length; i++) maxStep = Math.max(maxStep, Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  check('1 本につながっている（となりの点の間はいつも帯の幅以下）', maxStep <= band + 1e-9);
  let black = new Uint8ClampedArray(W * H * 4), white = new Uint8ClampedArray(W * H * 4).fill(255); for (let i = 3; i < black.length; i += 4) black[i] = 255;
  let lb = totalLen(rowLine(black, W, H, w, h, nb, 0.2)), Lw = rowLine(white, W, H, w, h, nb, 0.2), lw = totalLen(Lw);
  check('真っ白な画像では波打たない：線は帯の中心をまっすぐ（長さ = ' + nb + ' × ' + w + ' + つなぎ）', Lw.every((p) => p[2] < 0 || Math.abs(p[1] - p[3]) < 1e-6) && near(lw, nb * w + (nb - 1) * band, 1e-3));
  check('真っ黒な画像の線は、真っ白より長い（' + Math.round(lb) + ' > ' + Math.round(lw) + '）', lb > lw * 1.5);
  let S = spiralLine(a, W, H, w, h, nb, 0.2), sb = (h / (2 * nb)) * 1.6;
  check('渦巻き：' + S.length + ' 個の点が、どれも自分の周の中心の半径から ' + AMP + ' × 帯の幅 以内', S.length > 1000 && S.every((p) => Math.abs(Math.hypot(p[0] - w / 2, p[1] - h / 2) - p[3]) <= AMP * sb + 1e-6));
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
