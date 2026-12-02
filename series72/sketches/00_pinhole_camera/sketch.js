// ============================================
// 00 ピンホールカメラ ─ ロボットの目は 3D の世界を 2D の画像に写す。その式を数字で追う
//   内部パラメータ K（焦点距離 f、画像の中心 cx, cy）と、外部パラメータ [R | t]（カメラの向きと位置）で
//   画像の点 = K (R X + t) を z で割ったもの。z で割るときに「奥行き」が消える（同じ光線の上の点はみな同じ画素）
//   射影変換や同次座標そのものはシリーズ 39（12 がカメラ行列）で。ここではロボットが使う「数字のカメラ」として
// ↑↓ 焦点距離 f / ← → カメラを回す / W S カメラの高さ / X 画像の中心をずらす / 右の画像をクリック = その画素の光線 / ドラッグ 左の図を回す / R 元にもどす
// ============================================

const IW = 320, IH = 240;               // ★ 画像の大きさ（画素）
let focal = 260, camYaw = 0.5, camH = 1.6, ppShift = 0;   // ★ f、カメラの向き、高さ、画像の中心のずれ
let viewYaw = -0.9, viewPitch = 0.5, dragFrom = null, pick = [118, 86], camImg;
const BOX = { lo: [-0.6, 0, -0.5], hi: [0.6, 1.0, 0.5] };   // ★ 箱（世界の座標、y が上、m）
const TARGET = [0, 0.4, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camImg = createGraphics(IW, IH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- カメラの数字
function intrinsics(f, sh) { return [[f, 0, IW / 2 + sh], [0, f, IH / 2], [0, 0, 1]]; }       // ★ K
function camCenter(yw, h) { return [4.5 * Math.sin(yw), h, -4.5 * Math.cos(yw)]; }
function extrinsics(yw, h) {            // ★ R（世界 → カメラ、行 = カメラの右・下・前）と t = −R C
  let C = camCenter(yw, h), fw = vUnit(vSub(TARGET, C)), rt = vUnit(vCross(fw, [0, 1, 0])), dn = vCross(fw, rt);
  let Rm = [rt, dn, fw]; return { Rm, tv: vMul(mVec(Rm, C), -1), C };
}
function projectK(Km, ex, X) {          // ★ 3D の点 X → 画素 (u, v) と奥行き z
  let pc = vAdd(mVec(ex.Rm, X), ex.tv), q = mVec(Km, pc);
  return [q[0] / q[2], q[1] / q[2], pc[2]];
}
function backProjectK(Km, ex, u, v, z) { // 画素 (u, v) と奥行き z → 3D の点（K と R の逆を使う）
  let pc = [((u - Km[0][2]) * z) / Km[0][0], ((v - Km[1][2]) * z) / Km[1][1], z];
  return mVec(mTr(ex.Rm), vSub(pc, ex.tv));
}
function boxEdges() {
  let c = []; for (let i = 0; i < 8; i++) c.push([i & 1 ? BOX.hi[0] : BOX.lo[0], i & 2 ? BOX.hi[1] : BOX.lo[1], i & 4 ? BOX.hi[2] : BOX.lo[2]]);
  let e = []; for (let i = 0; i < 8; i++) for (let b of [1, 2, 4]) if (!(i & b)) e.push([c[i], c[i | b]]);
  return { corners: c, edges: e };
}
function floorLines() { let out = []; for (let k = -3; k <= 3; k++) { out.push([[k, 0, -3], [k, 0, 3]]); out.push([[-3, 0, k], [3, 0, k]]); } return out; }

function draw() {
  background(...BG);
  let Km = intrinsics(focal, ppShift), ex = extrinsics(camYaw, camH), bx = boxEdges();
  hudTitle('ピンホールカメラ：3D の点が画像の画素になるまで', '↑↓ 焦点距離 f = ' + focal + '　← → カメラを回す　W S 高さ ' + fmtN(camH, 1) + ' m　X 画像の中心をずらす（' + ppShift + '）　右の画像をクリック = 光線　ドラッグ 左の図を回す　R 元にもどす');
  // ---- 右上：カメラの画像
  let ix = width - IW - 40, iy = 110;
  camImg.background(...PANEL); camImg.strokeWeight(1);
  camImg.stroke(...LINEC); for (let s of floorLines()) imgSeg(camImg, Km, ex, s[0], s[1]);
  camImg.stroke(...LID); camImg.strokeWeight(2); for (let s of bx.edges) imgSeg(camImg, Km, ex, s[0], s[1]);
  camImg.noStroke(); camImg.fill(...AMB); camImg.circle(Km[0][2], Km[1][2], 6);
  if (pick) { camImg.noFill(); camImg.stroke(...MAG); camImg.strokeWeight(2); camImg.circle(pick[0], pick[1], 12); }
  image(camImg, ix, iy);
  note('カメラの画像 ' + IW + '×' + IH + '（黄の点 = 画像の中心 (cx, cy)）', ix, iy - 10, INK, 14);
  // ---- 右下：数字
  let ty = iy + IH + 40;
  note('K（内部パラメータ）', ix, ty, AMB, 15);
  drawMat(Km, ix, ty + 10, 0);
  note('R（外部：向き）', ix + 170, ty, SKY, 15); drawMat(ex.Rm, ix + 170, ty + 10, 2);
  note('t = −R C（外部：位置）', ix, ty + 110, SKY, 15); note('(' + ex.tv.map((v) => fmtN(v, 2)).join(', ') + ')　C = (' + ex.C.map((v) => fmtN(v, 2)).join(', ') + ')', ix, ty + 132, INK, 13);
  let c0 = projectK(Km, ex, bx.corners[7]);
  note('箱の角 (0.6, 1, 0.5) → z = ' + fmtN(c0[2], 2) + ' m → 画素 (' + fmtN(c0[0], 1) + ', ' + fmtN(c0[1], 1) + ')', ix, ty + 162, LID, 13);
  note('u = f·x/z + cx　v = f·y/z + cy（x, y, z はカメラの座標）', ix, ty + 184, DIMC, 13);
  // ---- 左：世界を外から見た図
  let vw = makeView(viewYaw, viewPitch, 8, 700, (ix - 20) / 2 + 10, 430, [0.8, 0.6, -1.4]);
  stroke(...LINEC); strokeWeight(1); for (let s of floorLines()) viewLine(vw, s[0], s[1]);
  stroke(...LID); strokeWeight(2); for (let s of bx.edges) viewLine(vw, s[0], s[1]);
  // 画像面（カメラの前 1 m）と、箱の角からカメラの中心へ向かう光線
  let corner = (u, v) => backProjectK(Km, ex, u, v, 1.5);
  let cs = [corner(0, 0), corner(IW, 0), corner(IW, IH), corner(0, IH)];
  stroke(...INK); strokeWeight(1.5); for (let k = 0; k < 4; k++) { viewLine(vw, ex.C, cs[k]); viewLine(vw, cs[k], cs[(k + 1) % 4]); }
  stroke(...LID, 90); strokeWeight(1);
  for (let p of bx.corners) { viewLine(vw, p, ex.C); let q = projectK(Km, ex, p); if (q[2] > 0) { let onPlane = backProjectK(Km, ex, q[0], q[1], 1.5), s = viewPt(vw, onPlane); if (s) { noStroke(); fill(...LID); circle(s[0], s[1], 5); stroke(...LID, 90); } } }
  let cc = viewPt(vw, ex.C); if (cc) { noStroke(); fill(...AMB); circle(cc[0], cc[1], 10); note('カメラの中心 C', cc[0] + 8, cc[1] - 8, AMB, 13); }
  if (pick) {                          // 選んだ画素の光線：奥行き 1〜6 m の点がみな同じ画素に写る
    let far = backProjectK(Km, ex, pick[0], pick[1], 9); stroke(...MAG); strokeWeight(2); viewLine(vw, ex.C, far);
    for (let z = 1; z <= 6; z++) { let p = backProjectK(Km, ex, pick[0], pick[1], z), s = viewPt(vw, p); if (s) { noStroke(); fill(...MAG); circle(s[0], s[1], 8); fill(...INK); textSize(11); text(z + 'm', s[0] + 6, s[1] - 4); } }
    note('マゼンタの点（奥行き 1〜6 m）はみな同じ画素 (' + Math.round(pick[0]) + ', ' + Math.round(pick[1]) + ') に写る → 画像だけでは奥行きがわからない', 30, height - 46, MAG, 14);
  } else note('右の画像をクリックすると、その画素に写る 3D の点の集まり（光線）が見える', 30, height - 46, DIMC, 14);
  note('左：世界を外から見た図（白 = カメラの視野と 1.5 m 前の画像面、緑の点 = 箱の角の像）', 30, 100, INK, 14);
  drawSelfTest();
}
function imgSeg(g, Km, ex, a, b) {      // 線分をカメラの画像に描く（カメラの後ろは切る）
  let pa = vAdd(mVec(ex.Rm, a), ex.tv), pb = vAdd(mVec(ex.Rm, b), ex.tv), nz = 0.05;
  if (pa[2] < nz && pb[2] < nz) return;
  if (pa[2] < nz) pa = vAdd(pa, vMul(vSub(pb, pa), (nz - pa[2]) / (pb[2] - pa[2])));
  if (pb[2] < nz) pb = vAdd(pb, vMul(vSub(pa, pb), (nz - pb[2]) / (pa[2] - pb[2])));
  let qa = mVec(Km, pa), qb = mVec(Km, pb);
  g.line(qa[0] / qa[2], qa[1] / qa[2], qb[0] / qb[2], qb[1] / qb[2]);
}
function drawMat(M, x, y, d) {
  textSize(13); textAlign(RIGHT, TOP); noStroke();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { fill(...INK); text(fmtN(M[i][j], d), x + 46 + j * 52, y + 8 + i * 22); }
  stroke(...DIMC); strokeWeight(1); noFill(); line(x, y + 4, x, y + 72); line(x + 160, y + 4, x + 160, y + 72);
  textAlign(LEFT, BASELINE);
}

function mousePressed() {
  let ix = width - IW - 40, iy = 110;
  if (mouseX >= ix && mouseX < ix + IW && mouseY >= iy && mouseY < iy + IH) { pick = [mouseX - ix, mouseY - iy]; return; }
  if (mouseX < ix - 20) dragFrom = [mouseX, mouseY, viewYaw, viewPitch];
}
function mouseDragged() { if (dragFrom) { viewYaw = dragFrom[2] + (mouseX - dragFrom[0]) * 0.008; viewPitch = clampv(dragFrom[3] + (mouseY - dragFrom[1]) * 0.006, -0.3, 1.45); } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  if (key === UP_ARROW) focal = Math.min(600, focal + 20);
  if (key === DOWN_ARROW) focal = Math.max(80, focal - 20);
  if (key === LEFT_ARROW) camYaw -= 0.1;
  if (key === RIGHT_ARROW) camYaw += 0.1;
  if (key === 'w' || key === 'W') camH = Math.min(4, Math.round((camH + 0.2) * 10) / 10);
  if (key === 's' || key === 'S') camH = Math.max(0.2, Math.round((camH - 0.2) * 10) / 10);
  if (key === 'x' || key === 'X') ppShift = ppShift === 0 ? 60 : ppShift === 60 ? -60 : 0;
  if (key === 'r' || key === 'R') { focal = 260; camYaw = 0.5; camH = 1.6; ppShift = 0; pick = [118, 86]; viewYaw = -0.9; viewPitch = 0.5; }
  return false;
}

// やってみよう
// 1. f を 2 倍にすると、画像の箱の大きさはどうなる？ 画像の中心からの距離をくらべよう（ズーム）
// 2. X で画像の中心をずらすと、画像の中の箱はどちらへ動く？ 世界のほうは何も変わっていない
// 3. 画像をクリックして光線を出し、左の図を回して横から見よう。1 m の点と 6 m の点が同じ画素になる
// 4. W で高くすると、床の格子の線はどう見える？（平行な線が 1 点に集まる：消失点はシリーズ 39 の 00）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let worst = 0, worstR = 0, worstRay = 0;
  for (let k = 0; k < 100; k++) {
    let Km = intrinsics(rndIn(100, 600), rndIn(-60, 60)), ex = extrinsics(rndIn(-3, 3), rndIn(0.3, 4));
    worstR = Math.max(worstR, orthoErr(ex.Rm), Math.abs(mDet(ex.Rm) - 1));
    let X = [rndIn(-1, 1), rndIn(0, 1.5), rndIn(-1, 1)], q = projectK(Km, ex, X), back = backProjectK(Km, ex, q[0], q[1], q[2]);
    worst = Math.max(worst, vLen(vSub(back, X)));
    for (let z of [0.5, 2, 7]) { let p = backProjectK(Km, ex, q[0], q[1], z), r = projectK(Km, ex, p); worstRay = Math.max(worstRay, Math.abs(r[0] - q[0]), Math.abs(r[1] - q[1])); }
  }
  check('投影 → 本当の奥行きで逆投影すると元の 3D の点（100 回、1e-9）', worst < 1e-9);
  check('外部パラメータの R は回転（RᵀR = I、det = 1）', worstR < 1e-12);
  check('同じ光線の上の点（奥行き 0.5・2・7 m）はみな同じ画素に写る', worstRay < 1e-9);
  let Km = intrinsics(260, 0), ex = extrinsics(0.5, 1.6), ax = projectK(Km, ex, vAdd(ex.C, vMul(ex.Rm[2], 3)));
  check('カメラの真正面（光軸の上）の点は画像の中心 (cx, cy) に写る', near(ax[0], IW / 2) && near(ax[1], IH / 2));
  let X = [0.6, 1, 0.5], a = projectK(intrinsics(200, 0), ex, X), b = projectK(intrinsics(400, 0), ex, X);
  check('f を 2 倍にすると、画像の中心からのずれも 2 倍', near(b[0] - IW / 2, 2 * (a[0] - IW / 2), 1e-9) && near(b[1] - IH / 2, 2 * (a[1] - IH / 2), 1e-9));
  let c = projectK(intrinsics(260, 60), ex, X), d0 = projectK(intrinsics(260, 0), ex, X);
  check('画像の中心を 60 画素ずらすと、どの点も 60 画素ずれる', near(c[0] - d0[0], 60, 1e-9) && near(c[1], d0[1], 1e-9));
  let P = [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => { let s = 0; for (let k = 0; k < 3; k++) s += Km[i][k] * (j < 3 ? ex.Rm[k][j] : ex.tv[k]); return s; }));
  let h = [0, 1, 2].map((i) => P[i][0] * X[0] + P[i][1] * X[1] + P[i][2] * X[2] + P[i][3]), q = projectK(Km, ex, X);
  check('3×4 のカメラ行列 P = K[R | t] で一度に計算しても同じ画素', near(h[0] / h[2], q[0], 1e-9) && near(h[1] / h[2], q[1], 1e-9));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
