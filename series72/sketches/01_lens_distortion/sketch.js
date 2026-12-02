// ============================================
// 01 レンズのゆがみ ─ 本物のレンズはピンホールではない。まっすぐな線が曲がって写る（たる型・糸巻き型）
//   正規化した座標 (x, y)（= (u − cx)/f）で  x_d = x (1 + k1 r² + k2 r⁴)、r² = x² + y²。k1 < 0 でたる型、k1 > 0 で糸巻き型
//   元にもどす（ゆがみ取り）は式を逆に解けないので、x ← x_d / (1 + k1 r² + k2 r⁴) をくり返す（反復計算）
//   チェッカーボードの角の「写った位置」から k1, k2 を最小二乗で推定する（カメラの校正のいちばん小さな形）
// ↑↓ k1 / ← → k2 / 1 たる型 2 糸巻き型 0 ゆがみなし / G 角の位置のノイズ / N ノイズを引き直す / スペース 格子 ⇄ 写真
// ============================================

const PW = 300, PH = 225, PF = 260;     // ★ 画像の大きさと焦点距離（画素）
let k1 = -0.25, k2 = 0.05;              // ★ 本当のゆがみの係数（推定する側は知らない）
let noisePx = 0.5, obsSeed = 1, showPhoto = true, rawPix, fixPix, est = null, corners = [];
const ITERS = 30;                       // ★ ゆがみ取りのくり返し回数

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rawPix = makePix(PW, PH); fixPix = makePix(PW, PH); refresh();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ★ ゆがみ：正規化座標 [x, y] → ゆがんだ位置
function distort(p, a, b) { let r2 = p[0] * p[0] + p[1] * p[1], s = 1 + a * r2 + b * r2 * r2; return [p[0] * s, p[1] * s]; }
// ★ ゆがみ取り：くり返して近づける（はじめは x = x_d）
function undistort(pd, a, b, iters) {
  let p = pd.slice();
  for (let i = 0; i < (iters || ITERS); i++) { let r2 = p[0] * p[0] + p[1] * p[1], s = 1 + a * r2 + b * r2 * r2; p = [pd[0] / s, pd[1] / s]; }
  return p;
}
function toNorm(u, v) { return [(u + 0.5 - PW / 2) / PF, (v + 0.5 - PH / 2) / PF]; }
function toPix(p) { return [p[0] * PF + PW / 2 - 0.5, p[1] * PF + PH / 2 - 0.5]; }
function scenePattern(p) {              // 正規化座標の世界の模様（チェッカーボードと円）
  let cx = Math.floor(p[0] * 9 + 100), cy = Math.floor(p[1] * 9 + 100), on = (cx + cy) % 2 === 0;
  let ring = Math.abs(Math.hypot(p[0], p[1]) - 0.55) < 0.012;
  return ring ? AMB : on ? [225, 228, 235] : [40, 46, 60];
}
// ★ 校正：角の本当の位置 xs と写った位置 ds から [k1, k2] を最小二乗で（x_d − x = x r² k1 + x r⁴ k2 は k について 1 次式）
function estimateK(xs, ds) {
  let A = [[0, 0], [0, 0]], bb = [0, 0];
  for (let i = 0; i < xs.length; i++) for (let c = 0; c < 2; c++) {
    let r2 = xs[i][0] ** 2 + xs[i][1] ** 2, row = [xs[i][c] * r2, xs[i][c] * r2 * r2], y = ds[i][c] - xs[i][c];
    for (let a = 0; a < 2; a++) { bb[a] += row[a] * y; for (let b = 0; b < 2; b++) A[a][b] += row[a] * row[b]; }
  }
  return solveLin(A, bb) || [0, 0];
}
function boardCorners() { let out = []; for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) out.push([i / 9, j / 9]); return out; }   // 模様の角（正規化座標）
function observe(xs, a, b, sigPx, sd) { seedRng(sd); return xs.map((p) => { let d = distort(p, a, b); return [d[0] + (sigPx * randn()) / PF, d[1] + (sigPx * randn()) / PF]; }); }
function refresh() {
  for (let v = 0; v < PH; v++) for (let u = 0; u < PW; u++) {
    let pd = toNorm(u, v), src = undistort(pd, k1, k2);          // 写った画像：その画素に来た光は、世界のどこから？
    setPix(rawPix, u, v, showPhoto ? scenePattern(src) : gridCol(src));
  }
  for (let v = 0; v < PH; v++) for (let u = 0; u < PW; u++) {
    let q = toPix(distort(toNorm(u, v), k1, k2)), qu = Math.round(q[0]), qv = Math.round(q[1]);   // 直した画像：ゆがんだ画像から拾う
    let c = qu >= 0 && qv >= 0 && qu < PW && qv < PH ? rawPix.pixels.slice(4 * (qv * PW + qu), 4 * (qv * PW + qu) + 3) : [0, 0, 0];
    setPix(fixPix, u, v, [c[0], c[1], c[2]]);
  }
  corners = boardCorners(); let obs = observe(corners, k1, k2, noisePx, obsSeed);
  est = { k: estimateK(corners, obs), obs };
}
function gridCol(p) { let gx = Math.abs(p[0] * 10 - Math.round(p[0] * 10)), gy = Math.abs(p[1] * 10 - Math.round(p[1] * 10)); return gx < 0.06 || gy < 0.06 ? LID : PANEL; }

function draw() {
  background(...BG);
  hudTitle('レンズのゆがみ：まっすぐな線が曲がる。くり返し計算で元にもどす', '↑↓ k1 = ' + fmtN(k1, 2) + '　← → k2 = ' + fmtN(k2, 2) + '　1 たる型　2 糸巻き型　0 ゆがみなし　G 角のノイズ ' + noisePx + ' 画素　N ノイズを引き直す　スペース 格子 ⇄ 模様');
  let sc = Math.min(1.75, (width - 120) / (2 * PW + 360)), x1 = 30, y1 = 115, x2 = x1 + PW * sc + 30;
  showPix(rawPix, x1, y1, PW * sc, PH * sc); showPix(fixPix, x2, y1, PW * sc, PH * sc);
  note('レンズを通って写った画像（' + (k1 < 0 ? 'たる型' : k1 > 0 ? '糸巻き型' : 'ゆがみ小') + '）', x1, y1 - 10, INK, 14);
  note('ゆがみを取った画像（k1, k2 を知っていれば直せる）', x2, y1 - 10, LID, 14);
  // 角の観測（ゆがんだ画像の上）
  for (let i = 0; i < corners.length; i++) {
    let q = toPix(est.obs[i]); noStroke(); fill(...MAG); circle(x1 + (q[0] + 0.5) * sc, y1 + (q[1] + 0.5) * sc, 6);
    let r = toPix(corners[i]); noFill(); stroke(...SKY); strokeWeight(1); circle(x2 + (r[0] + 0.5) * sc, y1 + (r[1] + 0.5) * sc, 7);
  }
  // ---- 下：半径ごとのゆがみ量のグラフと、推定
  let g = { x: x1 + 40, y: y1 + PH * sc + 70, w: 420, h: 200, x0: 0, x1: 0.8, y0: -0.1, y1: 0.1 };
  plotAxes(g, '本当の半径 r（正規化）', 'ずれ r_d − r（緑 = 本当、マゼンタの点 = 角の観測、黄 = 推定）', [0, 0.2, 0.4, 0.6, 0.8], [-0.1, 0, 0.1]);
  let tr = [], er = []; for (let i = 0; i <= 80; i++) { let r = (i / 80) * 0.8; tr.push([gX(g, r), gY(g, r * (k1 * r * r + k2 * r ** 4))]); er.push([gX(g, r), gY(g, r * (est.k[0] * r * r + est.k[1] * r ** 4))]); }
  stroke(...LID); strokeWeight(3); polyline(tr); stroke(...AMB); strokeWeight(1.5); polyline(er);
  for (let i = 0; i < corners.length; i++) { let r = Math.hypot(...corners[i]), rd = Math.hypot(...est.obs[i]); noStroke(); fill(...MAG); circle(gX(g, r), gY(g, rd - r), 5); }
  let tx = g.x + g.w + 50, ty = g.y + 10;
  note('角 ' + corners.length + ' 個の写った位置から最小二乗で推定', tx, ty, INK, 15);
  note('k1：本当 ' + fmtN(k1, 3) + '　推定 ' + fmtN(est.k[0], 3), tx, ty + 30, AMB, 15);
  note('k2：本当 ' + fmtN(k2, 3) + '　推定 ' + fmtN(est.k[1], 3), tx, ty + 54, AMB, 15);
  let pd = distort([0.55, 0.42], k1, k2), hist = []; let p = pd.slice();
  for (let i = 0; i < 8; i++) { let r2 = p[0] ** 2 + p[1] ** 2, s = 1 + k1 * r2 + k2 * r2 * r2; p = [pd[0] / s, pd[1] / s]; hist.push(Math.hypot(p[0] - 0.55, p[1] - 0.42)); }
  note('画像のすみ (0.55, 0.42) のゆがみ取り：くり返すごとの誤差', tx, ty + 96, INK, 14);
  note(hist.slice(0, 6).map((e) => e.toExponential(0)).join(' → '), tx, ty + 118, LID, 13);
  note('x ← x_d / (1 + k1 r² + k2 r⁴)　r は今の x から計算', tx, ty + 142, DIMC, 13);
  note('左：マゼンタ = 角の観測（ゆがみ＋ノイズ）　右：水色の輪 = 角の本当の位置', tx, ty + 176, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  let ch = false;
  if (key === UP_ARROW) { k1 = Math.min(0.35, Math.round((k1 + 0.05) * 100) / 100); ch = true; }
  if (key === DOWN_ARROW) { k1 = Math.max(-0.35, Math.round((k1 - 0.05) * 100) / 100); ch = true; }
  if (key === RIGHT_ARROW) { k2 = Math.min(0.15, Math.round((k2 + 0.05) * 100) / 100); ch = true; }
  if (key === LEFT_ARROW) { k2 = Math.max(-0.15, Math.round((k2 - 0.05) * 100) / 100); ch = true; }
  if (key === '1') { k1 = -0.3; k2 = 0.05; ch = true; }
  if (key === '2') { k1 = 0.3; k2 = 0; ch = true; }
  if (key === '0') { k1 = 0; k2 = 0; ch = true; }
  if (key === 'g' || key === 'G') { noisePx = noisePx === 0 ? 0.5 : noisePx === 0.5 ? 1 : noisePx === 1 ? 2 : 0; ch = true; }
  if (key === 'n' || key === 'N') { obsSeed++; ch = true; }
  if (key === ' ') { showPhoto = !showPhoto; ch = true; }
  if (ch) refresh();
  return false;
}

// やってみよう
// 1. 1（たる型）と 2（糸巻き型）で、画像のすみの四角がどちらへ曲がるか見よう
// 2. G でノイズを 2 画素にすると、推定はどれくらいずれる？ N で何回か引き直そう
// 3. ITERS を 1 や 3 にすると、右の画像のすみはどうなる？
// 4. boardCorners の角を中心の 3×3 だけにすると、推定はどうなる？（すみの情報が大事）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let worst = 0;
  for (let a of [-0.35, 0.35]) for (let b of [-0.15, 0.15]) for (let c of [[0.58, 0.43], [-0.58, 0.43], [0.3, -0.2], [0, 0.43]]) {
    let back = undistort(distort(c, a, b), a, b, 200); worst = Math.max(worst, Math.hypot(back[0] - c[0], back[1] - c[1]));
  }
  let wr = 0; for (let k = 0; k < 200; k++) { let c = [rndIn(-0.58, 0.58), rndIn(-0.43, 0.43)], a = rndIn(-0.35, 0.35), b = rndIn(-0.15, 0.15), back = undistort(distort(c, a, b), a, b, 200); wr = Math.max(wr, Math.hypot(back[0] - c[0], back[1] - c[1])); }
  check('ゆがみ取り(ゆがみ(p)) = p（係数の両はし 4 通り × すみ、1e-6）', worst < 1e-6);
  check('でたらめな点と係数 200 組でも 1e-6 で元にもどる', wr < 1e-6);
  let e = undistort(distort([0.5, 0.3], -0.25, 0.05), -0.25, 0.05, 1), e30 = undistort(distort([0.5, 0.3], -0.25, 0.05), -0.25, 0.05, 30);
  check('くり返すほど元の点に近づく（1 回より 30 回のほうが近い）', Math.hypot(e30[0] - 0.5, e30[1] - 0.3) < Math.hypot(e[0] - 0.5, e[1] - 0.3));
  let z = distort([0.4, -0.3], 0, 0);
  check('k1 = k2 = 0 ならゆがみなし', z[0] === 0.4 && z[1] === -0.3);
  let br = distort([0.5, 0.4], -0.3, 0), pc = distort([0.5, 0.4], 0.3, 0);
  check('k1 < 0（たる型）はすみを内側へ、k1 > 0（糸巻き型）は外側へ', Math.hypot(...br) < Math.hypot(0.5, 0.4) && Math.hypot(...pc) > Math.hypot(0.5, 0.4));
  let xs = boardCorners(), kk = estimateK(xs, observe(xs, -0.21, 0.07, 0, 1));
  check('ノイズなしの角から、最小二乗で k1, k2 がぴったり求まる（1e-9）', near(kk[0], -0.21, 1e-9) && near(kk[1], 0.07, 1e-9));
  let kn = estimateK(xs, observe(xs, -0.21, 0.07, 1, 5));
  check('角に 1 画素のノイズ：k1 の推定のずれ < 0.05', near(kn[0], -0.21, 0.05));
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
// ---- 3 次元のベクトルと回転（行列は 3×3 の配列 [[..],[..],[..]]）
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vMul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vUnit(a) { let L = vLen(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function mMul(A, B) { let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
function mVec(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
function mTr(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
function mDet(A) { return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); }
function rotXm(a) { let c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
function rotYm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
function rotZm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }
function orthoErr(A) {                 // RᵀR と単位行列のずれ（回転なら 0）
  let P = mMul(mTr(A), A), e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(P[i][j] - (i === j ? 1 : 0))); return e;
}
// ---- 見るための視点（自前の透視投影）。世界は y が上。yaw = 左右に回す、pitch = 見下ろす角度
function makeView(yaw, pitch, dist, f, cx, cy, target) {
  return { rot: mMul(rotXm(-pitch), rotYm(yaw)), dist, f, cx, cy, tg: target || [0, 0, 0] };
}
function viewCam(vw, p) { let q = mVec(vw.rot, vSub(p, vw.tg)); return [q[0], -q[1], q[2] + vw.dist]; }   // 視点のカメラ座標（z = 奥行き）
function viewPt(vw, p) {               // 画面の [x, y, 奥行き]。視点の後ろなら null
  let c = viewCam(vw, p); if (c[2] < 0.05) return null;
  return [vw.cx + (vw.f * c[0]) / c[2], vw.cy + (vw.f * c[1]) / c[2], c[2]];
}
function viewLine(vw, a, b) {          // 線分を描く（視点の手前で切る）
  let ca = viewCam(vw, a), cb = viewCam(vw, b), nz = 0.05;
  if (ca[2] < nz && cb[2] < nz) return;
  if (ca[2] < nz) { let u = (nz - ca[2]) / (cb[2] - ca[2]); ca = [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, nz]; }
  if (cb[2] < nz) { let u = (nz - cb[2]) / (ca[2] - cb[2]); cb = [cb[0] + (ca[0] - cb[0]) * u, cb[1] + (ca[1] - cb[1]) * u, nz]; }
  line(vw.cx + (vw.f * ca[0]) / ca[2], vw.cy + (vw.f * ca[1]) / ca[2], vw.cx + (vw.f * cb[0]) / cb[2], vw.cy + (vw.f * cb[1]) / cb[2]);
}
// ---- 小さな線形代数（連立方程式、対称行列の固有値（ヤコビ法）、2×2 の特異値分解、2 次元のカブシュ法）
function solveLin(A, b) {              // A x = b をガウスの消去法（部分ピボット）で。解けなければ null
  let n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { let f = M[r][c] / M[c][c]; if (f !== 0) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function jacobiEig(S) {                // 対称行列 → { vals: 大きい順, vecs: vecs[k] = k 番目の固有ベクトル }
  let n = S.length, A = S.map((r) => r.slice()), V = S.map((_, i) => S.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      let th = (A[q][q] - A[p][p]) / (2 * A[p][q]), tt = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(tt * tt + 1), s = tt * c;
      for (let k = 0; k < n; k++) { let akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { let apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { let vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  let idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
  return { vals: idx.map((i) => A[i][i]), vecs: idx.map((i) => V.map((r) => r[i])) };
}
function pcaNormal(pts) {              // 点の集まりの共分散 → いちばん小さい固有値の向き = 法線（PCA）
  let m = [0, 0, 0]; for (let p of pts) m = vAdd(m, p); m = vMul(m, 1 / Math.max(1, pts.length));
  let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let p of pts) { let d = vSub(p, m); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  let e = jacobiEig(C); return { n: e.vecs[2], mean: m, vals: e.vals };
}
function svd2(a, b, c, d) {            // 2×2 行列 [[a, b], [c, d]] = U Σ Vᵀ（U・V は回転か鏡映、σ1 ≥ σ2 ≥ 0）
  let e = (a + d) / 2, f = (a - d) / 2, g = (c + b) / 2, h = (c - b) / 2;
  let q = Math.hypot(e, h), r = Math.hypot(f, g), a1 = Math.atan2(g, f), a2 = Math.atan2(h, e);
  let th = (a2 - a1) / 2, ph = (a2 + a1) / 2, s2 = q - r;
  let U = [[Math.cos(ph), -Math.sin(ph)], [Math.sin(ph), Math.cos(ph)]], V = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]];   // M = Rot(φ) Σ Rot(θ)  → V = Rot(θ)ᵀ
  if (s2 < 0) { s2 = -s2; V = [[V[0][0], -V[0][1]], [V[1][0], -V[1][1]]]; }   // 鏡映を V に入れて σ2 を正に
  return { U, S: [q + r, s2], V };
}
// ★ カブシュ法（2 次元）：対応する点の組 P[i] → Q[i] を重ねる回転 Rm と平行移動 tv（二乗誤差が最小、閉じた式）
function kabsch2(P, Q) {
  let n = P.length, pc = [0, 0], qc = [0, 0];
  for (let i = 0; i < n; i++) { pc[0] += P[i][0] / n; pc[1] += P[i][1] / n; qc[0] += Q[i][0] / n; qc[1] += Q[i][1] / n; }
  let H = [0, 0, 0, 0];                // H = Σ (p − p の平均)(q − q の平均)ᵀ
  for (let i = 0; i < n; i++) { let px = P[i][0] - pc[0], py = P[i][1] - pc[1], qx = Q[i][0] - qc[0], qy = Q[i][1] - qc[1]; H[0] += px * qx; H[1] += px * qy; H[2] += py * qx; H[3] += py * qy; }
  let sv = svd2(H[0], H[1], H[2], H[3]), U = sv.U, V = sv.V;
  let dU = U[0][0] * U[1][1] - U[0][1] * U[1][0], dV = V[0][0] * V[1][1] - V[0][1] * V[1][0], s = dU * dV < 0 ? -1 : 1;   // 鏡映にならないように
  let Rm = [[0, 0], [0, 0]];           // Rm = V diag(1, s) Uᵀ
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Rm[i][j] = V[i][0] * U[j][0] + s * V[i][1] * U[j][1];
  let tv = [qc[0] - (Rm[0][0] * pc[0] + Rm[0][1] * pc[1]), qc[1] - (Rm[1][0] * pc[0] + Rm[1][1] * pc[1])];
  return { Rm, tv, th: Math.atan2(Rm[1][0], Rm[0][0]) };
}
function wrapAng(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // −π〜π に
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
