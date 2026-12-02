// ============================================
// 03 深さ画像から点群へ ─ 深度センサは画素ごとに「奥行き z」を返す。カメラの式を逆にたどると、画素 (u, v) と z から 3D の点がわかる
//   X = (u − cx)·z / f,  Y = (v − cy)·z / f,  Z = z（カメラの座標）→ カメラの向きと位置で世界の座標へ。全部の画素でやると「点群」になる
//   左：合成の深さ画像（近い = マゼンタ、遠い = 緑）。右：その点群を自前の回転と投影で、好きな向きから見る
// ドラッグ 点群を回す / スペース 自動で回る / ↑↓ 深さのノイズ / ← → 間引き / 1 深さの色 2 高さの色 / 深さ画像の上にマウス = その画素の光線
// ============================================

const DW = 160, DH = 120;               // ★ 深さ画像の大きさ（画素）
const FOC = 130;                        // ★ 焦点距離（画素）。cx, cy は画像の中心
const CAM_POS = [0, 1.3, -0.4];         // ★ センサの位置（世界の座標、y が上、単位 m）
const CAM_PITCH = 0.28;                 // ★ 見下ろす角度（ラジアン）
let noiseLv = 0;                        // ★ ノイズの大きさ（σ = noiseLv × z²）
let stride = 1, paintBy = 1, autoSpin = true, yaw = -0.7, pitchV = 0.45, dragFrom = null;
let hitIds, depthMap, cloudPts = [], depthPix, cloudPix, zbuf, camRwc;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camRwc = camRotation(CAM_PITCH); depthMap = renderDepth(camRwc); depthPix = makePix(DW, DH); paintDepth(); makeCloudBuffer(); rebuildCloud();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); makeCloudBuffer(); }
function makeCloudBuffer() { let w = Math.max(200, width - 500), h = Math.max(200, height - 150); cloudPix = makePix(w, h); zbuf = new Float32Array(w * h); }

// ---- 合成の世界：床 y = 0、奥の壁 z = 6、球、箱。光線を飛ばして「当たるまでの奥行き」を測る
const BALL = { c: [-0.7, 0.55, 3.2], r: 0.55 }, CRATE = { lo: [0.25, 0, 2.4], hi: [1.15, 0.9, 3.3] };
function camRotation(pc) { return rotXm(pc); }            // カメラ → 世界の回転（x 右・y 下・z 前 を、y 上の世界へ）
function camToWorld(Rwc, pc) { let q = mVec(Rwc, [pc[0], -pc[1], pc[2]]); return vAdd(q, CAM_POS); }
function worldToCam(Rwc, pw) { let q = mVec(mTr(Rwc), vSub(pw, CAM_POS)); return [q[0], -q[1], q[2]]; }
let hitId = 0;                          // 最後に当たった物（1 床 2 壁 3 球 4 箱）
function hitScene(o, d) {               // 光線 o + s·d が最初に当たる s（当たらなければ Infinity）
  let best = Infinity; hitId = 0;
  if (d[1] < -1e-9) { best = -o[1] / d[1]; hitId = 1; }                          // 床
  if (d[2] > 1e-9 && (6 - o[2]) / d[2] < best) { best = (6 - o[2]) / d[2]; hitId = 2; }   // 奥の壁
  let oc = vSub(o, BALL.c), b = vDot(oc, d), c = vDot(oc, oc) - BALL.r * BALL.r, h = b * b - vDot(d, d) * c;
  if (h >= 0) { let s = (-b - Math.sqrt(h)) / vDot(d, d); if (s > 0 && s < best) { best = s; hitId = 3; } }
  let t0 = -Infinity, t1 = Infinity;                                             // 箱（スラブ法）
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-12) { if (o[k] < CRATE.lo[k] || o[k] > CRATE.hi[k]) { t0 = Infinity; break; } continue; }
    let a = (CRATE.lo[k] - o[k]) / d[k], b2 = (CRATE.hi[k] - o[k]) / d[k]; t0 = Math.max(t0, Math.min(a, b2)); t1 = Math.min(t1, Math.max(a, b2));
  }
  if (t0 <= t1 && t0 > 0 && t0 < best) { best = t0; hitId = 4; }
  return best;
}
function renderDepth(Rwc) {             // ★ 深さ画像：画素 (u, v) の奥行き z（カメラの前向きの距離。光線の長さではない）
  let out = new Float64Array(DW * DH); hitIds = new Uint8Array(DW * DH);
  for (let v = 0; v < DH; v++) for (let u = 0; u < DW; u++) {
    let dc = [(u + 0.5 - DW / 2) / FOC, (v + 0.5 - DH / 2) / FOC, 1];          // z = 1 のときのカメラ座標
    let dw = vSub(camToWorld(Rwc, dc), CAM_POS), s = hitScene(CAM_POS, dw);
    out[v * DW + u] = isFinite(s) ? s : 0; hitIds[v * DW + u] = hitId;                                       // dc の z が 1 なので、s がそのまま奥行き z
  }
  return out;
}
// ★ 逆投影：画素 (u, v) と奥行き z → カメラ座標の 3D 点
function backProject(u, v, z) { return [((u + 0.5 - DW / 2) * z) / FOC, ((v + 0.5 - DH / 2) * z) / FOC, z]; }
function projectPix(pc) { return [(FOC * pc[0]) / pc[2] + DW / 2 - 0.5, (FOC * pc[1]) / pc[2] + DH / 2 - 0.5, pc[2]]; }
function rebuildCloud() {
  seedRng(3);
  cloudPts = [];
  for (let v = 0; v < DH; v += stride) for (let u = 0; u < DW; u += stride) {
    let z = depthMap[v * DW + u]; if (!(z > 0)) continue;
    let zn = Math.max(0.05, z + noiseLv * z * z * randn());                       // ★ 遠いほどノイズが大きい（z² に比例）
    cloudPts.push({ p: camToWorld(camRwc, backProject(u, v, zn)), z, u, v });
  }
}
function paintDepth() { for (let i = 0; i < DW * DH; i++) { let z = depthMap[i]; setPix(depthPix, i % DW, Math.floor(i / DW), z > 0 ? depthCol((z - 1) / 6) : [0, 0, 0]); } }

function draw() {
  background(...BG);
  if (autoSpin && !dragFrom) yaw += 0.004;
  hudTitle('深さ画像から点群へ：画素と奥行きから 3D の点を取り戻す', 'ドラッグ 点群を回す　スペース 自動 ' + (autoSpin ? 'ON' : 'OFF') + '　↑↓ ノイズ ' + fmtN(noiseLv, 3) + '　← → 間引き 1/' + stride + '　1 深さの色　2 高さの色　深さ画像にマウス = その画素の光線');
  // ---- 左：深さ画像
  let sc = 2.5, ix = 30, iy = 112;
  showPix(depthPix, ix, iy, DW * sc, DH * sc);
  note('深さ画像 ' + DW + '×' + DH + '（1 画素 = 奥行き z）', ix, iy - 8, INK, 14);
  for (let k = 0; k <= 40; k++) { noStroke(); fill(...depthCol(k / 40)); rect(ix + k * 10, iy + DH * sc + 14, 10, 10); }
  note('近い 1 m', ix, iy + DH * sc + 42, DIMC, 12); note('遠い 7 m', ix + 350, iy + DH * sc + 42, DIMC, 12);
  let hu = Math.floor((mouseX - ix) / sc), hv = Math.floor((mouseY - iy) / sc), hov = hu >= 0 && hu < DW && hv >= 0 && hv < DH && depthMap[hv * DW + hu] > 0;
  let ty = iy + DH * sc + 80;
  note('X = (u − cx)·z / f　Y = (v − cy)·z / f　Z = z', ix, ty, AMB, 15);
  note('f = ' + FOC + '　cx = ' + DW / 2 + '　cy = ' + DH / 2 + '　点の数 ' + cloudPts.length, ix, ty + 24, DIMC, 13);
  if (hov) {
    let z = depthMap[hv * DW + hu], pc = backProject(hu, hv, z), pw = camToWorld(camRwc, pc);
    noFill(); stroke(...INK); strokeWeight(2); rect(ix + hu * sc - 3, iy + hv * sc - 3, sc + 6, sc + 6);
    note('画素 (' + hu + ', ' + hv + ')　z = ' + fmtN(z, 3) + ' m', ix, ty + 54, INK, 15);
    note('カメラ座標 (' + fmtN(pc[0], 2) + ', ' + fmtN(pc[1], 2) + ', ' + fmtN(pc[2], 2) + ')', ix, ty + 76, INK, 14);
    note('世界の座標 (' + fmtN(pw[0], 2) + ', ' + fmtN(pw[1], 2) + ', ' + fmtN(pw[2], 2) + ')　高さ ' + fmtN(pw[1], 2) + ' m', ix, ty + 96, LID, 14);
  } else note('深さ画像の上にマウスを置くと、その画素の 3D 点と光線が見える', ix, ty + 54, DIMC, 13);
  note('深さを知らないと、同じ画素の点は光線の上のどこにでもありうる（00）', ix, ty + 124, DIMC, 12);
  // ---- 右：点群（自前の投影で小さな画像に描く）
  let bx = 470, by = 112, vw = makeView(yaw, pitchV, 6.5, cloudPix.height * 0.95, cloudPix.width / 2, cloudPix.height / 2, [0, 0.7, 2.8]);
  renderCloud(vw); showPix(cloudPix, bx, by, cloudPix.width, cloudPix.height);
  let vs = makeView(yaw, pitchV, 6.5, cloudPix.height * 0.95, bx + cloudPix.width / 2, by + cloudPix.height / 2, [0, 0.7, 2.8]);
  drawFrustum(vs);
  if (hov) { let pw = camToWorld(camRwc, backProject(hu, hv, depthMap[hv * DW + hu])); stroke(...AMB); strokeWeight(2); viewLine(vs, CAM_POS, pw); let q = viewPt(vs, pw); if (q) { noStroke(); fill(...AMB); circle(q[0], q[1], 9); } }
  note('点群（' + (paintBy === 1 ? '色 = 深さ' : '色 = 高さ') + '）。白い四角すい = センサの視野', bx, by - 8, INK, 14);
  drawSelfTest();
}
function renderCloud(vw) {
  let W = cloudPix.width, H = cloudPix.height, px = cloudPix.pixels;
  for (let i = 0; i < px.length; i += 4) { px[i] = PANEL[0]; px[i + 1] = PANEL[1]; px[i + 2] = PANEL[2]; px[i + 3] = 255; }
  zbuf.fill(1e9);
  let r = stride >= 2 ? 2 : 1;
  for (let c of cloudPts) {
    let q = viewPt(vw, c.p); if (!q) continue;
    let x0 = Math.round(q[0]), y0 = Math.round(q[1]);
    let col = paintBy === 1 ? depthCol((c.z - 1) / 6) : depthCol(1 - c.p[1] / 1.4), sh = clampv(1.25 - q[2] / 14, 0.45, 1);
    for (let dy = 0; dy < r + 1; dy++) for (let dx = 0; dx < r + 1; dx++) {
      let x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      let k = y * W + x; if (q[2] >= zbuf[k]) continue; zbuf[k] = q[2];
      px[4 * k] = col[0] * sh; px[4 * k + 1] = col[1] * sh; px[4 * k + 2] = col[2] * sh;
    }
  }
}
function drawFrustum(vs) {
  let cs = [[0, 0], [DW, 0], [DW, DH], [0, DH]].map(([u, v]) => camToWorld(camRwc, backProject(u - 0.5, v - 0.5, 0.8)));
  stroke(...INK, 200); strokeWeight(1.5);
  for (let k = 0; k < 4; k++) { viewLine(vs, CAM_POS, cs[k]); viewLine(vs, cs[k], cs[(k + 1) % 4]); }
}

function mousePressed() { if (mouseX > 470) dragFrom = [mouseX, mouseY, yaw, pitchV]; }
function mouseDragged() { if (dragFrom) { yaw = dragFrom[2] + (mouseX - dragFrom[0]) * 0.008; pitchV = clampv(dragFrom[3] + (mouseY - dragFrom[1]) * 0.006, -0.2, 1.45); } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  if (key === ' ') autoSpin = !autoSpin;
  if (key === '1') paintBy = 1;
  if (key === '2') paintBy = 2;
  if (key === UP_ARROW) { noiseLv = Math.min(0.03, Math.round((noiseLv + 0.003) * 1000) / 1000); rebuildCloud(); }
  if (key === DOWN_ARROW) { noiseLv = Math.max(0, Math.round((noiseLv - 0.003) * 1000) / 1000); rebuildCloud(); }
  if (key === RIGHT_ARROW) { stride = Math.min(4, stride + 1); rebuildCloud(); }
  if (key === LEFT_ARROW) { stride = Math.max(1, stride - 1); rebuildCloud(); }
  return false;
}

// やってみよう
// 1. ノイズを上げて、遠くの壁と近くの球のどちらが先にぼやけるか見よう（σ は z² に比例する）
// 2. 点群を真横から見ると、球は「おわんの形」の半分しかない。なぜ？（センサから見えた面だけ）
// 3. FOC を 2 倍にすると、深さ画像と点群はどう変わる？
// 4. 箱の後ろの床に「影」（点のない所）ができる。センサを動かすと影はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let Rw = camRotation(CAM_PITCH), worst = 0;
  for (let k = 0; k < 200; k++) {
    let u = rndIn(0, DW), v = rndIn(0, DH), z = rndIn(0.5, 9), q = projectPix(backProject(u, v, z));
    worst = Math.max(worst, Math.abs(q[0] - u), Math.abs(q[1] - v), Math.abs(q[2] - z));
  }
  check('逆投影してから投影すると、元の画素と奥行きにもどる（200 点、1e-9）', worst < 1e-9);
  check('カメラの回転は直交行列（RᵀR = I、det = 1）', orthoErr(Rw) < 1e-12 && near(mDet(Rw), 1, 1e-12));
  let wc = 0; for (let k = 0; k < 50; k++) { let p = [rndIn(-2, 2), rndIn(0, 2), rndIn(1, 5)]; wc = Math.max(wc, vLen(vSub(camToWorld(Rw, worldToCam(Rw, p)), p))); }
  check('世界 → カメラ → 世界でもとの点にもどる', wc < 1e-12);
  let dm = renderDepth(Rw), floorErr = 0, ballErr = 0, nF = 0, nB = 0, nHit = 0;
  for (let v = 0; v < DH; v++) for (let u = 0; u < DW; u++) {
    let z = dm[v * DW + u]; if (!(z > 0)) continue; nHit++;
    let pw = camToWorld(Rw, backProject(u, v, z));
    if (hitIds[v * DW + u] === 1) { floorErr = Math.max(floorErr, Math.abs(pw[1])); nF++; }
    let db = Math.abs(vLen(vSub(pw, BALL.c)) - BALL.r); if (hitIds[v * DW + u] === 3) { ballErr = Math.max(ballErr, db); nB++; }
  }
  check('床に当たった画素（' + nF + ' 個）を逆投影すると高さ 0 にもどる', nF > 2000 && floorErr < 1e-9);
  check('球に当たった画素（' + nB + ' 個）を逆投影すると、球の表面（中心からの距離 = 半径）', nB > 300 && ballErr < 1e-9);
  check('すべての画素がどこかに当たる（' + nHit + ' = ' + DW * DH + '）', nHit === DW * DH);
  let p1 = projectPix([0.4, 0.2, 2]), p2 = projectPix([0.4, 0.2, 4]);
  check('2 倍遠い点は、画像の中心から半分の距離に写る', near(p2[0] - (DW / 2 - 0.5), (p1[0] - (DW / 2 - 0.5)) / 2, 1e-12));
  let s1 = 0, s2 = 0, m = 4000; for (let k = 0; k < m; k++) { let a = 0.01 * 4 * randn(), b = 0.01 * 16 * randn(); s1 += a * a; s2 += b * b; }
  let ratio = Math.sqrt(s2 / s1);
  check('ノイズ σ = 0.01·z²：z = 4 の散らばりは z = 2 の約 4 倍（' + fmtN(ratio, 2) + '）', ratio > 3.5 && ratio < 4.5);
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
