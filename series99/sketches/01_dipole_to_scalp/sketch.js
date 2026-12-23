// ============================================
// 01 電流の向きと頭皮の電位 ─ 大脳皮質の神経細胞がそろって働くと、小さな電流の矢印（電流双極子）ができる。
// 矢印の先の側の頭皮はプラス、反対側はマイナスになる。これを頭のまわりの電極ではかったものが脳波。
// 頭を輪切りにした図で、双極子の位置（ドラッグ）と向き（← →）を変えて、まわりの 32 個の電極の電位を見る。
// 計算は「頭を均一な導体とみなした簡単なモデル」：V = p·(e − s) / (4πσ|e − s|³)（頭蓋骨は無視。本物はもっとぼやける）
// ドラッグ 双極子を動かす　← → 向きを回す　↑↓ 強さ　T 向きを「外向き／横向き」にそろえる　R 最初から　S 画像を保存
// ============================================

const NELEC1 = 32;                       // ★ 電極の数（頭のまわりに等間隔）
const P_START = 20;                      // ★ 双極子の強さ [nA·m]（皮質の数 cm² がそろって働いたくらい）
let srcX1 = 0, srcY1 = 0.045, srcAng1 = Math.PI / 2, srcP1 = P_START;   // 位置 [m]（x = 右、y = 上）、向き [rad]、強さ
let fieldImg1 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  fieldImg1 = createImage(96, 96);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function potAt(ex, ey, sx, sy, ang, p) { return dipoleUv(p * Math.cos(ang), p * Math.sin(ang), 0, sx, sy, 0, ex, ey, 0); }   // 断面の中の点 (ex, ey) の電位 [µV]
function ringPot(nel, sx, sy, ang, p) {  // 頭のまわりの nel 個の電極の電位。0 番は頭のてっぺん、時計回り
  let v = new Float64Array(nel);
  for (let i = 0; i < nel; i++) { let a = (2 * Math.PI * i) / nel; v[i] = potAt(HEAD_R * Math.sin(a), HEAD_R * Math.cos(a), sx, sy, ang, p); }
  return v;
}
function halfWidthDeg(v) {               // プラスの山の「半分の高さでの幅」[°]（山の半分以上の電位になっている角度の範囲）
  let m = Math.max(...v), c = 0; for (let i = 0; i < v.length; i++) if (v[i] >= m / 2) c++;
  return (360 * c) / v.length;
}

function draw() {
  nightBg();
  hudTitle('電流の向きと頭皮の電位：矢印の先はプラス、うしろはマイナス', 'ドラッグ 双極子を動かす　← → 向きを回す　↑↓ 強さ　T 向きを「外向き／横向き」にそろえる　R 最初から　S 画像を保存');
  let cx = 330, cy = Math.min(height - 300, 440) , rp = 240, sc = rp / HEAD_R;
  if (mouseIsPressed && Math.hypot(mouseX - cx, mouseY - cy) < rp * 1.05) {
    let x = (mouseX - cx) / sc, y = -(mouseY - cy) / sc, r = Math.hypot(x, y), lim = 0.8 * HEAD_R;
    if (r > lim) { x *= lim / r; y *= lim / r; }
    srcX1 = x; srcY1 = y;
  }
  let ring = ringPot(NELEC1, srcX1, srcY1, srcAng1, srcP1), fine = ringPot(720, srcX1, srcY1, srcAng1, srcP1);
  let vmax = Math.max(...fine), vmin = Math.min(...fine), top = Math.max(vmax, -vmin, 1e-6);
  // ---- 頭の中の電位（色）。電極の電位がちょうど見える色のめもりにする（双極子のすぐ近くは色が上限に達する）
  fieldImg1.loadPixels();
  for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
    let x = ((i + 0.5) / 96 * 2 - 1) * HEAD_R, y = -((j + 0.5) / 96 * 2 - 1) * HEAD_R, k = 4 * (j * 96 + i);
    if (x * x + y * y > HEAD_R * HEAD_R) { fieldImg1.pixels[k + 3] = 0; continue; }
    let c = divColor(potAt(x, y, srcX1, srcY1, srcAng1, srcP1) / top);
    fieldImg1.pixels[k] = c[0]; fieldImg1.pixels[k + 1] = c[1]; fieldImg1.pixels[k + 2] = c[2]; fieldImg1.pixels[k + 3] = 255;
  }
  fieldImg1.updatePixels();
  image(fieldImg1, cx - rp, cy - rp, 2 * rp, 2 * rp);
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * rp, 2 * rp);
  for (let i = 0; i < NELEC1; i++) {     // 電極
    let a = (2 * Math.PI * i) / NELEC1, ex = cx + (rp + 14) * Math.sin(a), ey = cy - (rp + 14) * Math.cos(a);
    stroke(...INK); strokeWeight(1); fill(...divColor(ring[i] / top)); ellipse(ex, ey, 17, 17);
    if (i % 4 === 0) { noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, CENTER); text(i, cx + (rp + 34) * Math.sin(a), cy - (rp + 34) * Math.cos(a)); }
  }
  let px = cx + srcX1 * sc, py = cy - srcY1 * sc, al = 34;   // 双極子の矢印
  stroke(...INK); strokeWeight(4); arrowLine(px - al * Math.cos(srcAng1), py + al * Math.sin(srcAng1), px + al * Math.cos(srcAng1), py - al * Math.sin(srcAng1), 14);
  note('頭の輪切り（中の色は電位。オレンジ = プラス、青 = マイナス）', cx - rp, cy + rp + 52, INK, 13);
  note('まわりの丸が電極（0 番が頭のてっぺん、時計回りに ' + NELEC1 + ' 個）', cx - rp, cy + rp + 72, DIMC, 13);
  // ---- 右：電極の電位のグラフ
  let gx = 700, ym = Math.max(0.5, top * 1.15), g = { x: gx, y: 150, w: Math.max(300, width - gx - 50), h: 250, x0: -180, x1: 180, y0: -ym, y1: ym };
  plotAxes(g, '電極の角度 [°]（0 = てっぺん、+ = 右まわり）', '頭皮の電位 [µV]', [-180, -90, 0, 90, 180], [-ym, 0, ym].map((v) => +v.toPrecision(2)));
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  let xs = [], vs = []; for (let i = 0; i <= 720; i++) { let k = (i + 360) % 720; xs.push(i / 2 - 180); vs.push(fine[k]); }
  drawCurve(g, vs, LAV, 2, xs);
  for (let i = 0; i < NELEC1; i++) { let d = (360 * i) / NELEC1; if (d > 180) d -= 360; stroke(...INK); strokeWeight(1); fill(...divColor(ring[i] / top)); ellipse(gX(g, d), gY(g, ring[i]), 9, 9); }
  // ---- 数字
  let dep = HEAD_R - Math.hypot(srcX1, srcY1), hw = halfWidthDeg(fine), ty = g.y + g.h + 70;
  let rad = Math.hypot(srcX1, srcY1) > 1e-6 ? Math.abs(Math.cos(srcAng1 - Math.atan2(srcY1, srcX1))) : 1;
  note('双極子：強さ ' + srcP1 + ' nA·m　頭皮からの深さ ' + fmtN(dep * 100, 1) + ' cm　向き ' + (rad > 0.9 ? '外向き（頭皮に垂直）' : rad < 0.2 ? '横向き（頭皮に平行）' : 'ななめ'), gx, ty, INK, 14);
  note('プラスの山 ' + fmtN(vmax, 2) + ' µV　マイナスの谷 ' + fmtN(vmin, 2) + ' µV', gx, ty + 26, INK, 14);
  note('プラスの山の幅（山の半分以上の範囲）' + fmtN(hw, 0) + '°　＝ 頭皮の上で約 ' + fmtN((hw / 360) * 2 * Math.PI * HEAD_R * 100, 1) + ' cm', gx, ty + 52, INK, 14);
  note('深いほど：山は低く、幅は広くなる（遠くから見ると、ぼやける）', gx, ty + 88, DIMC, 13);
  note('外向きの双極子：真上にプラスの山が 1 つ。横向き：真上は 0 で、両わきにプラスとマイナス', gx, ty + 108, DIMC, 13);
  note('モデル：頭を均一な導体（σ = ' + SIGMA + ' S/m、半径 ' + HEAD_R * 100 + ' cm）とみなす', gx, ty + 138, DIMC, 13);
  note('頭蓋骨は電気を通しにくいので、本物の頭皮の電位はこれよりさらに小さく、ぼやける', gx, ty + 158, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) srcAng1 += Math.PI / 12;
  if (key === RIGHT_ARROW) srcAng1 -= Math.PI / 12;
  if (key === UP_ARROW) srcP1 = Math.min(100, srcP1 + 5);
  if (key === DOWN_ARROW) srcP1 = Math.max(5, srcP1 - 5);
  if (key === 't' || key === 'T') {      // 外向き → 横向き → 外向き …
    let out = Math.hypot(srcX1, srcY1) > 1e-6 ? Math.atan2(srcY1, srcX1) : Math.PI / 2;
    srcAng1 = Math.abs(Math.cos(srcAng1 - out)) > 0.9 ? out + Math.PI / 2 : out;
  }
  if (key === 'r' || key === 'R') { srcX1 = 0; srcY1 = 0.045; srcAng1 = Math.PI / 2; srcP1 = P_START; }
  if (key === 's' || key === 'S') saveCanvas('dipole_to_scalp', 'png');
  return false;
}

// やってみよう
// 1. 双極子を頭の中心のほうへドラッグしよう。プラスの山の高さと幅はどう変わる？
// 2. T で横向きにしよう。真上の電極（0 番）の電位は？ プラスとマイナスの山はどこにできる？
// 3. 同じ深さで、外向きと横向きではどちらの山が高い？
// 4. ★ NELEC1 を 8 にすると、山の形はどのくらい正しくつかめる？（電極の数 = 空間の標本化）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = ringPot(64, 0.01, 0.04, 1.1, 20), b = ringPot(64, 0.01, 0.04, 1.1 + Math.PI, 20), anti = true;
  for (let i = 0; i < 64; i++) if (!near(a[i], -b[i], 1e-9 * (1 + Math.abs(a[i])))) anti = false;
  check('双極子の向きを逆にすると、どの電極でも電位の符号だけが逆になる', anti && Math.max(...a) > 0.1);
  let hand = (20e-9 / (4 * Math.PI * 0.33 * 0.03 * 0.03)) * 1e6, v3 = potAt(0, 0.03, 0, 0, Math.PI / 2, 20);
  check('手計算と一致：20 nA·m の真正面 3 cm で p / (4πσr²) = ' + fmtN(hand, 3) + ' µV', near(v3, hand, 1e-9) && near(hand, 5.359, 0.001));
  check('距離が 2 倍なら電位は 1/4（真正面で 3 cm と 6 cm）', near(potAt(0, 0.06, 0, 0, Math.PI / 2, 20) * 4, v3, 1e-9));
  let sh = ringPot(720, 0, HEAD_R - 0.02, Math.PI / 2, 20), dp = ringPot(720, 0, HEAD_R - 0.05, Math.PI / 2, 20);
  let m1 = Math.max(...sh), m2 = Math.max(...dp), w1 = halfWidthDeg(sh), w2 = halfWidthDeg(dp);
  check('深いほど山は低く、幅は広い（深さ 2 cm：' + fmtN(m1, 1) + ' µV・' + fmtN(w1, 0) + '°、5 cm：' + fmtN(m2, 1) + ' µV・' + fmtN(w2, 0) + '°）', m2 < 0.5 * m1 && w2 > 1.5 * w1 && w1 > 0);
  let tg = ringPot(64, 0, 0.05, 0, 20), sym = true;
  for (let i = 1; i < 32; i++) if (!near(tg[i], -tg[64 - i], 1e-9)) sym = false;
  check('横向きの双極子：真上の電極は 0、左右は符号が逆で同じ大きさ', near(tg[0], 0, 1e-12) && sym && tg[8] > 0.1);
  let c = ringPot(64, -0.02, 0.01, 2.5, 35), s = ringPot(64, 0.01, 0.04, 1.1, 20), both = true;
  for (let i = 0; i < 64; i++) { let ex = HEAD_R * Math.sin((2 * Math.PI * i) / 64), ey = HEAD_R * Math.cos((2 * Math.PI * i) / 64); if (!near(potAt(ex, ey, -0.02, 0.01, 2.5, 35) + potAt(ex, ey, 0.01, 0.04, 1.1, 20), c[i] + s[i], 1e-12)) both = false; }
  let dbl = ringPot(64, 0.01, 0.04, 1.1, 40), lin = true; for (let i = 0; i < 64; i++) if (!near(dbl[i], 2 * s[i], 1e-9)) lin = false;
  check('重ね合わせ：強さを 2 倍にすると電位も 2 倍、2 つの双極子の電位は足し算', both && lin);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 頭のモデル：頭を「均一な導体が無限に広がったもの」とみなした簡単なモデル（頭蓋骨や空気との境目は無視）
// 電流双極子 p（位置 s）が点 e につくる電位：V = p·(e − s) / (4πσ |e − s|³)
const SIGMA = 0.33;                    // 導電率 σ [S/m]（脳の組織のおおよその値）
const HEAD_R = 0.09;                   // 頭の半径 [m]（9 cm の球とみなす）
function dipoleUv(px, py, pz, sx, sy, sz, ex, ey, ez) {   // p は [nA·m]、位置は [m] → 電位 [µV]
  let dx = ex - sx, dy = ey - sy, dz = ez - sz, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(Math.max(r2, 1e-8));
  return ((px * dx + py * dy + pz * dz) * 1e-3) / (4 * Math.PI * SIGMA * r * r * r);   // 1 nA·m = 1e-9 A·m、1 V = 1e6 µV
}
// 国際 10–20 法の 19 個の電極（おおよその位置）：[名前, 頭のてっぺん Cz からの角度°, 向き°（0 = 前、+ = 右）]
const E1020 = [['Fp1', 90, -18], ['Fp2', 90, 18], ['F7', 90, -54], ['F3', 62, -40], ['Fz', 45, 0], ['F4', 62, 40], ['F8', 90, 54],
  ['T3', 90, -90], ['C3', 45, -90], ['Cz', 0, 0], ['C4', 45, 90], ['T4', 90, 90],
  ['T5', 90, -126], ['P3', 62, -140], ['Pz', 45, 180], ['P4', 62, 140], ['T6', 90, 126], ['O1', 90, -162], ['O2', 90, 162]];
function ePos(i) {                     // 電極 i の 3 次元の位置 [m]（x = 右、y = 前、z = 上）
  let th = (E1020[i][1] * Math.PI) / 180, az = (E1020[i][2] * Math.PI) / 180;
  return [HEAD_R * Math.sin(th) * Math.sin(az), HEAD_R * Math.sin(th) * Math.cos(az), HEAD_R * Math.cos(th)];
}
function eFlat(i) {                    // 上から見た図での位置（−1〜1。Cz からの角度に比例して外へ）
  let rr = E1020[i][1] / 100, az = (E1020[i][2] * Math.PI) / 180;
  return [rr * Math.sin(az), rr * Math.cos(az)];
}
function eIndex(name) { for (let i = 0; i < E1020.length; i++) if (E1020[i][0] === name) return i; return -1; }
function drawHeadOutline(cx, cy, r) {  // 上から見た頭（上が鼻）
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * r, 2 * r);
  line(cx - r * 0.1, cy - r * 0.995, cx, cy - r * 1.1); line(cx + r * 0.1, cy - r * 0.995, cx, cy - r * 1.1);
  arc(cx - r, cy, r * 0.14, r * 0.34, Math.PI / 2, (3 * Math.PI) / 2); arc(cx + r, cy, r * 0.14, r * 0.34, -Math.PI / 2, Math.PI / 2);
}
function divColor(t) {                 // −1〜+1 → 青（−）・暗い色（0）・オレンジ（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 150, 70] : [90, 150, 255], z = [34, 37, 68];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
