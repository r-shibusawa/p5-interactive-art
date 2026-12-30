// ============================================
// 15 カメラで奥行きの手がかり ─ 1 台のカメラの画像だけでも、奥行きの手がかりはある
//   ① 大きさ：同じ物は 2 倍近いと 2 倍大きく写る（大きさ ∝ 1 / 距離）→ 動いている所（前のコマとの差）を囲む四角の大きさで、手が近いか遠いかを推定
//   ② 運動視差：横に同じだけ動いても、近い物ほど画像の上で大きく動く（ずれ = f × 動き / 距離）
//   ③ ぼけ：ピントの合った距離から外れるほどぼける → 明るさの「2 回微分」のばらつき（シャープさ）が小さくなる
//   カメラが使えないとき（C で切りかえ）は、マウスで動かす「手」の合成画像（↑↓ で近づける・遠ざける）で同じ計算をする
// スペース いまの大きさを基準（距離 1）に / C カメラ ⇄ 合成画像 / ↑↓ 合成の手の距離 / S 画像を保存
// ============================================

const PW = 160, PH = 120;               // ★ 計算に使う画像の大きさ
const MOTION_TH = 0.08;                 // ★ 「動いた」とみなす明るさの差
let cap = null, useCam = true, gray = null, prevGray = null, simZ = 1.5, refSize = null, sizeEMA = 0, sharpEMA = 0, mBox = null, motionPix, viewPix, sizeHist = [], zHist = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  motionPix = makePix(PW, PH); viewPix = makePix(PW, PH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function hash2(i, j) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// ★ 合成画像：模様のある壁の前に、明るい丸い「手」。距離 z が 2 倍なら半径は半分。ピント（z = 1.5）から外れるとぼける
function synthFrame(cx, cy, z, w, h) {
  let img = new Float32Array(w * h), r = 18 / z;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img[y * w + x] = 0.25 + 0.2 * hash2(x >> 3, y >> 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let d = Math.hypot(x - cx, y - cy); if (d < r) img[y * w + x] = 0.85 + 0.12 * ((Math.floor(x / 2) + Math.floor(y / 2)) & 1); }
  return boxBlur(img, w, h, Math.round(Math.abs(z - 1.5) * 2));
}
function boxBlur(img, w, h, rad) {      // ぼかし（半径 rad の平均）
  if (rad <= 0) return img;
  let out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { let xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += img[yy * w + xx]; n++; } } out[y * w + x] = s / n; }
  return out;
}
// ★ 動いた画素を囲む四角（はしの 5% ずつを捨てて、ノイズに強く）→ 大きさ = 対角線の長さ
function motionBox(a, b, w, h, th) {
  let xs = [], ys = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.abs(a[y * w + x] - b[y * w + x]) > th) { xs.push(x); ys.push(y); }
  if (xs.length < 12) return null;
  xs.sort((p, q) => p - q); ys.sort((p, q) => p - q);
  let pick = (arr, f) => arr[Math.min(arr.length - 1, Math.floor(f * arr.length))];
  let x0 = pick(xs, 0.05), x1 = pick(xs, 0.95), y0 = pick(ys, 0.05), y1 = pick(ys, 0.95);
  return { x0, x1, y0, y1, n: xs.length, size: Math.hypot(x1 - x0 + 1, y1 - y0 + 1) };
}
// ★ シャープさ：ラプラシアン（上下左右との差）の分散。ぼけると小さくなる
function sharpness(img, w, h, bx) {
  let x0 = bx ? Math.max(1, bx.x0) : 1, x1 = bx ? Math.min(w - 2, bx.x1) : w - 2, y0 = bx ? Math.max(1, bx.y0) : 1, y1 = bx ? Math.min(h - 2, bx.y1) : h - 2, s = 0, s2 = 0, n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let L = 4 * img[y * w + x] - img[y * w + x - 1] - img[y * w + x + 1] - img[(y - 1) * w + x] - img[(y + 1) * w + x]; s += L; s2 += L * L; n++; }
  return n ? s2 / n - (s / n) ** 2 : 0;
}
function viewW() { return Math.max(160, Math.min(width * 0.45, (height - 200) / 1.5)); }   // 左の画像の表示の幅
function grabGray() {
  if (useCam && cap && cap.width > 0) {
    cap.loadPixels(); if (!cap.pixels || cap.pixels.length < PW * PH * 4) return null;
    let g = new Float32Array(PW * PH), sx = cap.width / PW, sy = cap.height / PH;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let k = 4 * (Math.floor(y * sy) * cap.width + Math.floor(x * sx)); g[y * PW + x] = (cap.pixels[k] + cap.pixels[k + 1] + cap.pixels[k + 2]) / 765; }
    return g;
  }
  let sw = viewW(), mx = clampv(((mouseX - 30) / sw) * PW, 0, PW), my = clampv(((mouseY - 110) / (sw * 0.75)) * PH, 0, PH);
  return synthFrame(mx, my, simZ, PW, PH);
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(PW, PH); cap.hide(); } catch (e) { cap = null; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap) camHalt(cap.elt);
}

function draw() {
  camSync(useCam);
  background(...BG);
  let g = grabGray(), camOk = useCam && cap && cap.width > 0;
  if (g) { prevGray = gray; gray = g; }
  if (gray && prevGray) {
    let bx = motionBox(gray, prevGray, PW, PH, MOTION_TH);
    if (bx) { mBox = bx; sizeEMA = sizeEMA ? 0.8 * sizeEMA + 0.2 * bx.size : bx.size; sharpEMA = 0.8 * sharpEMA + 0.2 * sharpness(gray, PW, PH, bx); }
    for (let i = 0; i < PW * PH; i++) { let v = 255 * clampv(gray[i], 0, 1), m = Math.abs(gray[i] - prevGray[i]) > MOTION_TH; setPix(viewPix, i % PW, Math.floor(i / PW), [v, v, v]); setPix(motionPix, i % PW, Math.floor(i / PW), m ? MAG : [v * 0.25, v * 0.25, v * 0.3]); }
  }
  hudTitle('カメラで奥行きの手がかり：大きさ・運動視差・ぼけ', 'スペース いまの大きさを基準（距離 1）に　C ' + (useCam ? 'カメラ' : '合成画像') + '（切りかえ）　↑↓ 合成の手の距離 ' + fmtN(simZ, 2) + '　S 保存' + (useCam && !camOk ? '　（カメラが使えないので C で合成画像へ）' : ''));
  let sw = viewW(), sh = sw * 0.75, x1 = 30, y1 = 110;
  showPix(viewPix, x1, y1, sw, sh); showPix(motionPix, x1, y1 + sh + 30, sw * 0.6, sh * 0.6);
  note(useCam ? 'カメラ（手を近づけたり遠ざけたりしながら動かそう）' : '合成画像（マウスで手を動かす、↑↓ で距離）', x1, y1 - 10, INK, 14);
  note('マゼンタ = 前のコマとちがう画素', x1, y1 + sh + 22, MAG, 13);
  if (mBox) { noFill(); stroke(...AMB); strokeWeight(2); rect(x1 + (mBox.x0 / PW) * sw, y1 + (mBox.y0 / PH) * sh, ((mBox.x1 - mBox.x0 + 1) / PW) * sw, ((mBox.y1 - mBox.y0 + 1) / PH) * sh); }
  // ---- 右：推定
  let rx = x1 + sw + 40, ty = 130, est = refSize && sizeEMA > 0 ? refSize / sizeEMA : null;
  if (frameCount % 3 === 0 && sizeEMA > 0) { sizeHist.push(sizeEMA); zHist.push(est || 0); if (sizeHist.length > 200) { sizeHist.shift(); zHist.shift(); } }
  note('① 大きさ：動いた所を囲む四角の対角線 ' + fmtN(sizeEMA, 1) + ' 画素', rx, ty, INK, 15);
  note(refSize ? '推定の距離 = 基準の大きさ ÷ いまの大きさ = ' + fmtN(est, 2) + '（基準 = 1）' : 'スペースで「いまの大きさ」を基準（距離 1）にする', rx, ty + 24, refSize ? AMB : DIMC, 14);
  if (est) { let gw = width - rx - 60, u = clampv((est - 0.3) / 2.7, 0, 1); noStroke(); fill(...PANEL); rect(rx, ty + 40, gw, 18, 4); fill(...depthCol(u)); rect(rx, ty + 40, gw * u, 18, 4); note('近い', rx, ty + 74, DIMC, 12); note('遠い', rx + gw - 26, ty + 74, DIMC, 12); }
  if (!useCam) note('（本当の距離 ' + fmtN(simZ, 2) + '）', rx + 260, ty + 74, DIMC, 12);
  let g2 = { x: rx + 30, y: ty + 110, w: width - rx - 70, h: 110, x0: 0, x1: 200, y0: 0, y1: 3 };
  plotAxes(g2, '時間', '推定の距離（基準 = 1）', [0, 200], [0, 1, 2, 3]); if (refSize) drawCurve(g2, zHist, AMB, 2);
  let t2 = g2.y + g2.h + 60;
  note('③ シャープさ（ラプラシアンの分散）' + fmtN(sharpEMA * 1000, 2) + '　ぼけると小さい', rx, t2, INK, 14);
  // ② 運動視差のミニ図：同じ横の動きで、近い物ほど大きく動く
  note('② 運動視差：マウスを左右に動かすと、近い柱ほど大きく動く', rx, t2 + 34, INK, 14);
  let mv = (mouseX / Math.max(1, width) - 0.5) * 2, by = t2 + 50, bw = width - rx - 60;
  noStroke(); fill(...PANEL); rect(rx, by, bw, 90, 6);
  [1, 2, 4, 8].forEach((z, k) => { let x = rx + bw / 2 + (k - 1.5) * 40 + (60 * mv) / z, hh = 70 / Math.sqrt(z); fill(...depthCol((z - 1) / 7)); rect(x - 6, by + 80 - hh, 12, hh); note('z=' + z, x - 12, by + 88 + 14, DIMC, 11); });
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ' && sizeEMA > 0) refSize = sizeEMA;
  if (key === 'c' || key === 'C') { useCam = !useCam; prevGray = null; sizeEMA = 0; }
  if (key === UP_ARROW) simZ = Math.min(3, Math.round((simZ + 0.25) * 100) / 100);
  if (key === DOWN_ARROW) simZ = Math.max(0.5, Math.round((simZ - 0.25) * 100) / 100);
  if (key === 's' || key === 'S') saveCanvas('depth_cues', 'png');
  return false;
}

// やってみよう
// 1. 手を基準の位置でスペース → 2 倍遠ざけると、推定は 2 に近くなる？
// 2. 手ではなく頭を動かすと？ 体全体を動かすと？（動いた所が全部「手」だと思われる）
// 3. 合成画像で ↑↓ を動かして、シャープさがいちばん大きくなる距離を探そう（ピントの合う距離）
// 4. 運動視差の図で、z = 8 の柱は z = 1 の柱の何分の 1 動く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let shift = (z) => (300 * 0.1) / z;   // 横に 0.1 m 動いたときの画像のずれ（f = 300 画素）
  check('運動視差：距離 2 倍でずれは半分（f × 動き / 距離）', near(shift(2), shift(1) / 2, 1e-12) && near(shift(8), shift(1) / 8, 1e-12));
  let a = synthFrame(60, 60, 1.5, PW, PH), b = synthFrame(100, 60, 1.5, PW, PH), bx = motionBox(a, b, PW, PH, MOTION_TH);
  check('合成画像：手（半径 12）が x = 60 → 100 へ動くと、動いた所の四角は x 48〜112 の中、y 48〜72 の中', bx && bx.x0 >= 48 && bx.x0 <= 56 && bx.x1 >= 104 && bx.x1 <= 112 && bx.y0 >= 48 && bx.y1 <= 72);
  check('動かなければ「動いた所」はない', motionBox(a, a, PW, PH, MOTION_TH) === null);
  let s1 = motionBox(synthFrame(70, 60, 1.5, PW, PH), synthFrame(90, 60, 1.5, PW, PH), PW, PH, MOTION_TH).size, s2 = motionBox(synthFrame(75, 60, 3, PW, PH), synthFrame(85, 60, 3, PW, PH), PW, PH, MOTION_TH).size;
  check('2 倍遠い手（同じ割合だけ動かす）は、四角の大きさが約半分（' + fmtN(s2 / s1, 2) + '。はしを捨てる・ぼけで少し大きめ）', s2 / s1 > 0.4 && s2 / s1 < 0.72);
  let sharp = sharpness(synthFrame(80, 60, 1.5, PW, PH), PW, PH, null), blur = sharpness(synthFrame(80, 60, 3, PW, PH), PW, PH, null);
  check('ピントの合った画像のほうがシャープさが大きい（' + fmtN(sharp * 1000, 2) + ' > ' + fmtN(blur * 1000, 2) + '）', sharp > blur);
  let flat = new Float32Array(PW * PH).fill(0.5);
  check('平らな画像のシャープさは 0、ぼかしても平らなまま', near(sharpness(flat, PW, PH, null), 0, 1e-12) && boxBlur(flat, PW, PH, 2).every((v) => Math.abs(v - 0.5) < 1e-6));
  reportSelfTest();
}

// ==================================================
// ここから下は「空間知覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（点群の夜：黒い夜空に、LiDAR の緑と深さのマゼンタ）
const BG = [10, 12, 17];                // 背景（ほぼ黒）
const INK = [236, 240, 245];            // 文字（白）
const LID = [70, 236, 140], MAG = [226, 72, 176], SKY = [90, 180, 245], AMB = [250, 196, 84], VIO = [160, 132, 245], CORAL = [250, 120, 100];
const DIMC = [140, 148, 162], PANEL = [24, 28, 37], LINEC = [58, 66, 82];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(tt, sub) {            // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(tt, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
// ★ 深さの色：近い = マゼンタ → 紫 → 青 → 遠い = 緑（u = 0〜1）
const DEPTH_STOPS = [[255, 80, 190], [170, 90, 245], [70, 150, 245], [50, 210, 190], [90, 240, 120]];
function depthCol(u) {
  u = clampv(u, 0, 1) * (DEPTH_STOPS.length - 1); let i = Math.min(DEPTH_STOPS.length - 2, Math.floor(u));
  return mixCol(DEPTH_STOPS[i], DEPTH_STOPS[i + 1], u - i);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let a = rngState;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rndIn(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff) {   // arr[i] を x = i (+ xOff) に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 画素の道具：小さな画像を配列で計算して、拡大して描く（たくさんの点を 1 つずつ描くより速い）
function makePix(w, h) { let im = createImage(w, h); im.loadPixels(); return im; }
function setPix(im, x, y, c, a) { let i = 4 * (y * im.width + x); im.pixels[i] = c[0]; im.pixels[i + 1] = c[1]; im.pixels[i + 2] = c[2]; im.pixels[i + 3] = a === undefined ? 255 : a; }
function showPix(im, x, y, w, h) { im.updatePixels(); push(); noSmooth(); image(im, x, y, w, h); pop(); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
