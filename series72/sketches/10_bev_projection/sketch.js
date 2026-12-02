// ============================================
// 10 上から見た地図（BEV）─ 車の前向きカメラの画像を、真上から見た図（鳥の目 = Bird's-Eye View）に作り変える
//   道路の面は平らなので、道路の点 (X, Z) と画像の点 (u, v) は 3×3 の行列 H（平面の射影変換）で 1 対 1 に結ばれる
//   H は道路の上の 4 点と、それが写る画素から求まる（連立方程式 8 本）。逆に H⁻¹ で画像の点 → 道路の上の位置（距離）がわかる
//   ただし「道路の面の上にある」と仮定するので、高さのある物（車・人）は奥へ引きのばされて写る。足もと（接地点）の位置は正しい
//   → 79 の自動運転で使う BEV の考え方。射影変換そのものはシリーズ 39 の 03
// ← → カメラの下向きの角度 / ↑↓ 道路のカーブ / スペース 走る / 1 2 4 点の位置 / カメラ画像をクリック = その点の道路の上の位置
// ============================================

const CAMW = 240, CAMH = 150, CAMF = 170;   // ★ カメラ画像の大きさと焦点距離（画素）
const CAM_HGT = 1.4;                    // ★ カメラの高さ（m）
let pitchCam = 0.12, curveK = 0.004, zOff = 0, driving = true, ptsSet = 1, clickPt = null;
const BW = 140, BH = 180, BX0 = -7, BX1 = 7, BZ0 = 3, BZ1 = 33;   // BEV の範囲（m）
const OBST = [{ x: 1.75, z: 14, w: 1.8, l: 4, h: 1.5, col: [80, 150, 240] }, { x: -1.9, z: 24, w: 1.8, l: 4.2, h: 1.6, col: [240, 140, 80] }, { x: 4.4, z: 9, w: 0.5, l: 0.5, h: 1.7, col: [250, 210, 90] }];
let camPix, bevPix, Hm, Hinv, quad4;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camPix = makePix(CAMW, CAMH); bevPix = makePix(BW, BH); updateH(); renderAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- カメラ（世界：X 右・Y 上・Z 前。カメラ：x 右・y 下・z 前）
function camAxes(ph) { return { r: [1, 0, 0], d: [0, -Math.cos(ph), -Math.sin(ph)], f: [0, -Math.sin(ph), Math.cos(ph)] }; }
function toCam(ax, P) { let q = [P[0], P[1] - CAM_HGT, P[2]]; return [vDot(ax.r, q), vDot(ax.d, q), vDot(ax.f, q)]; }
function projectGround(ax, X, Z) { let c = toCam(ax, [X, 0, Z]); return [(CAMF * c[0]) / c[2] + CAMW / 2, (CAMF * c[1]) / c[2] + CAMH / 2, c[2]]; }
// ★ 4 点の対応から H を求める（h33 = 1 として 8 つの未知数の連立方程式）。src = 道路の (X, Z)、dst = 画素 (u, v)
function homography4(src, dst) {
  let A = [], b = [];
  for (let k = 0; k < 4; k++) {
    let [X, Z] = src[k], [u, v] = dst[k];
    A.push([X, Z, 1, 0, 0, 0, -u * X, -u * Z]); b.push(u);
    A.push([0, 0, 0, X, Z, 1, -v * X, -v * Z]); b.push(v);
  }
  let h = solveLin(A, b); if (!h) return null;
  return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
}
function applyH(H, p) { let w = H[2][0] * p[0] + H[2][1] * p[1] + H[2][2]; return [(H[0][0] * p[0] + H[0][1] * p[1] + H[0][2]) / w, (H[1][0] * p[0] + H[1][1] * p[1] + H[1][2]) / w, w]; }
function inv3(M) {
  let d = mDet(M); if (Math.abs(d) < 1e-15) return null;
  let c = (i, j) => { let r = [0, 1, 2].filter((k) => k !== i), s = [0, 1, 2].filter((k) => k !== j); return M[r[0]][s[0]] * M[r[1]][s[1]] - M[r[0]][s[1]] * M[r[1]][s[0]]; };
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => (((i + j) % 2 ? -1 : 1) * c(j, i)) / d));
}
function chosenGround(k) { return k === 1 ? [[-1.75, 6], [1.75, 6], [1.75, 20], [-1.75, 20]] : [[-4, 8], [3, 5], [5, 28], [-3, 18]]; }
function updateH() { let ax = camAxes(pitchCam); quad4 = chosenGround(ptsSet); Hm = homography4(quad4, quad4.map((p) => projectGround(ax, p[0], p[1]))); Hinv = Hm ? inv3(Hm) : null; }
// ---- 世界を描く（光線を飛ばす）
function laneX(Z) { return curveK * Z * Z; }
function roadCol(X, Z) {                // 2 車線の道路：はしの白線（実線）と、まん中の点線
  let zz = Z + zOff, a = Math.abs(X - laneX(Z));
  if (Math.abs(a - 3.5) < 0.1 || (a < 0.08 && zz % 6 < 3)) return [235, 235, 225];
  if (a > 3.6) return [60 + 20 * ((Math.floor(zz) + Math.floor(X)) & 1), 90, 60];   // 道のわきの草
  return [70 + 8 * ((Math.floor(zz * 2) ^ Math.floor(X * 2)) & 1), 72, 78];
}
function castCam(ax, u, v) {
  let dc = [(u + 0.5 - CAMW / 2) / CAMF, (v + 0.5 - CAMH / 2) / CAMF, 1], dw = vAdd(vAdd(vMul(ax.r, dc[0]), vMul(ax.d, dc[1])), vMul(ax.f, dc[2])), o = [0, CAM_HGT, 0];
  let best = dw[1] < -1e-9 ? -CAM_HGT / dw[1] : Infinity, col = null;
  for (let ob of OBST) {
    let oz = 6 + ((((ob.z - 0.3 * zOff) % 40) + 40) % 40),   // ほかの車も走っているので、ゆっくり近づく（6〜46 m）
      lo = [ob.x + laneX(oz) - ob.w / 2, 0, oz - ob.l / 2], hi = [ob.x + laneX(oz) + ob.w / 2, ob.h, oz + ob.l / 2], t0 = 0, t1 = 1e9;
    for (let k = 0; k < 3; k++) { if (Math.abs(dw[k]) < 1e-12) { if (o[k] < lo[k] || o[k] > hi[k]) { t0 = 1e9; break; } continue; } let a = (lo[k] - o[k]) / dw[k], b = (hi[k] - o[k]) / dw[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
    if (t0 <= t1 && t0 < best) { best = t0; let p = vAdd(o, vMul(dw, t0)); col = mixCol(ob.col, [20, 20, 30], clampv(p[1] / ob.h < 0.25 ? 0.5 : 0, 0, 1)); }
  }
  if (col) return col;
  if (!isFinite(best) || best > 200) return [40, 48, 70];   // 空
  let p = vAdd(o, vMul(dw, best)); return roadCol(p[0], p[2]);
}
function renderAll() {
  let ax = camAxes(pitchCam);
  for (let v = 0; v < CAMH; v++) for (let u = 0; u < CAMW; u++) setPix(camPix, u, v, castCam(ax, u, v));
  for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) {   // ★ BEV の画素 → 道路の (X, Z) → H → カメラ画像の画素を拾う
    let X = BX0 + ((i + 0.5) / BW) * (BX1 - BX0), Z = BZ1 - ((j + 0.5) / BH) * (BZ1 - BZ0), q = Hm ? applyH(Hm, [X, Z]) : [-1, -1, -1];
    let u = Math.floor(q[0]), v = Math.floor(q[1]), k = 4 * (v * CAMW + u);
    if (q[2] > 0 && u >= 0 && v >= 0 && u < CAMW && v < CAMH) setPix(bevPix, i, j, [camPix.pixels[k], camPix.pixels[k + 1], camPix.pixels[k + 2]]); else setPix(bevPix, i, j, PANEL);
  }
}

function draw() {
  background(...BG);
  if (driving) { zOff += 0.15; renderAll(); }
  hudTitle('上から見た地図（BEV）：道路の面の射影変換 H で、カメラ画像を真上からの図に', '← → 下向きの角度 ' + fmtN((pitchCam * 180) / Math.PI, 1) + '°　↑↓ カーブ ' + fmtN(curveK * 1000, 0) + '　スペース 走る ' + (driving ? 'ON' : 'OFF') + '　1 2 4 点の選び方　カメラ画像をクリック = 道路の上の位置');
  let cs = Math.min(2.4, (width * 0.55) / CAMW), cx = 30, cy = 110;
  showPix(camPix, cx, cy, CAMW * cs, CAMH * cs);
  note('前向きカメラ（高さ ' + CAM_HGT + ' m）', cx, cy - 10, INK, 14);
  let ax = camAxes(pitchCam);
  stroke(...AMB); strokeWeight(2); noFill(); beginShape(); for (let p of quad4) { let q = projectGround(ax, p[0], p[1]); vertex(cx + q[0] * cs, cy + q[1] * cs); } endShape(CLOSE);
  for (let p of quad4) { let q = projectGround(ax, p[0], p[1]); noStroke(); fill(...AMB); circle(cx + q[0] * cs, cy + q[1] * cs, 8); }
  let vh = CAMH / 2 - CAMF * Math.tan(pitchCam); stroke(...SKY, 160); strokeWeight(1); line(cx, cy + vh * cs, cx + CAMW * cs, cy + vh * cs); note('地平線（Z → ∞）', cx + 6, cy + vh * cs - 4, SKY, 12);
  // BEV
  let bs = Math.min((height - 170) / BH, (width - cx - CAMW * cs - 90) / BW), bx = cx + CAMW * cs + 40, by = cy;
  showPix(bevPix, bx, by, BW * bs, BH * bs);
  note('上から見た図（BEV）', bx, by - 10, INK, 14);
  let toB = (X, Z) => [bx + ((X - BX0) / (BX1 - BX0)) * BW * bs, by + ((BZ1 - Z) / (BZ1 - BZ0)) * BH * bs];
  stroke(...AMB); strokeWeight(2); noFill(); beginShape(); for (let p of quad4) { let q = toB(p[0], p[1]); vertex(q[0], q[1]); } endShape(CLOSE);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let Z = 5; Z <= 30; Z += 5) { let q = toB(BX0, Z); text(Z + ' m', q[0] - 4, q[1]); }
  let car = toB(0, BZ0); fill(...LID); triangle(car[0], car[1] - 12, car[0] - 7, car[1], car[0] + 7, car[1]);
  if (clickPt) {
    let g = Hinv ? applyH(Hinv, clickPt) : null;
    noFill(); stroke(...MAG); strokeWeight(2); circle(cx + clickPt[0] * cs, cy + clickPt[1] * cs, 14);
    if (g && g[2] > 0) { let q = toB(g[0], g[1]); circle(q[0], q[1], 14); note('クリックした点 → 道路の上 X = ' + fmtN(g[0], 2) + ' m、Z = ' + fmtN(g[1], 2) + ' m（車からの距離 ' + fmtN(Math.hypot(g[0], g[1]), 1) + ' m）', cx, cy + CAMH * cs + 30, MAG, 14); }
    else note('クリックした点は地平線より上：道路の上の点ではない', cx, cy + CAMH * cs + 30, MAG, 14);
  } else note('カメラ画像の道路をクリックすると、その点の位置（距離）がわかる', cx, cy + CAMH * cs + 30, DIMC, 14);
  let ty = cy + CAMH * cs + 66;
  note('H（道路の (X, Z, 1) → 画素）：黄の 4 点から 8 本の式を解いた', cx, ty, AMB, 14);
  if (Hm) for (let i = 0; i < 3; i++) note(Hm[i].map((v) => fmtN(v, Math.abs(v) < 1 ? 4 : 1).padStart(9, ' ')).join('  '), cx + 10, ty + 24 + i * 20, INK, 13);
  note('車や人は「道路の上にある」と思って写すので奥へのびる。足もとは正しい位置', cx, ty + 100, DIMC, 13);
  note('ぴったり合うのは道路が平らなときだけ。坂やカメラのゆれで H は変わる', cx, ty + 122, DIMC, 13);
  drawSelfTest();
}

function mousePressed() {
  let cs = Math.min(2.4, (width * 0.55) / CAMW), u = (mouseX - 30) / cs, v = (mouseY - 110) / cs;
  if (u >= 0 && u < CAMW && v >= 0 && v < CAMH) clickPt = [u, v];
}
function keyPressed() {
  let ch = true;
  if (key === LEFT_ARROW) pitchCam = Math.max(0.03, Math.round((pitchCam - 0.02) * 100) / 100);
  else if (key === RIGHT_ARROW) pitchCam = Math.min(0.4, Math.round((pitchCam + 0.02) * 100) / 100);
  else if (key === UP_ARROW) curveK = Math.min(0.012, Math.round((curveK + 0.002) * 1000) / 1000);
  else if (key === DOWN_ARROW) curveK = Math.max(-0.012, Math.round((curveK - 0.002) * 1000) / 1000);
  else if (key === '1') ptsSet = 1; else if (key === '2') ptsSet = 2;
  else ch = false;
  if (key === ' ') driving = !driving;
  if (ch) { updateH(); renderAll(); }
  return false;
}

// やってみよう
// 1. BEV で、車線の線は平行に見える？ カメラ画像ではどうだった？
// 2. 前の車の「足もと」と「車体の上のほう」をクリックしてくらべよう。上のほうの距離はなぜ遠すぎる？
// 3. 2 で 4 点の選び方を変えても H（と BEV）は同じになる？
// 4. CAM_HGT を変えずに、計算だけ「高さ 1.6 m」と思いこむと、距離はどうずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let ax = camAxes(0.15), src = chosenGround(2), dst = src.map((p) => projectGround(ax, p[0], p[1])), H = homography4(src, dst), worst = 0;
  for (let k = 0; k < 4; k++) { let q = applyH(H, src[k]); worst = Math.max(worst, Math.abs(q[0] - dst[k][0]), Math.abs(q[1] - dst[k][1])); }
  check('4 点から求めた H は、選んだ 4 点をぴったり写す（1e-9）', worst < 1e-9);
  // カメラの式から直接作った H = K [r_X r_Z t]（道路は Y = 0）と、同じもの（定数倍を除いて）
  let Kc = [[CAMF, 0, CAMW / 2], [0, CAMF, CAMH / 2], [0, 0, 1]], cX = toCam(ax, [1, 0, 0]), c0 = toCam(ax, [0, 0, 0]), cZ = toCam(ax, [0, 0, 1]);
  let M = [[cX[0] - c0[0], cZ[0] - c0[0], c0[0]], [cX[1] - c0[1], cZ[1] - c0[1], c0[1]], [cX[2] - c0[2], cZ[2] - c0[2], c0[2]]], Ha = mMul(Kc, M), sc = Ha[2][2], dH = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) dH = Math.max(dH, Math.abs(Ha[i][j] / sc - H[i][j]));
  check('4 点の H = カメラの式 K[r_X r_Z t] から作った H（定数倍をそろえて 1e-9）', dH < 1e-9);
  let Hi = inv3(H), wr = 0; for (let k = 0; k < 50; k++) { let X = rndIn(-6, 6), Z = rndIn(4, 40), q = projectGround(ax, X, Z), g = applyH(Hi, q); wr = Math.max(wr, Math.abs(g[0] - X), Math.abs(g[1] - Z)); }
  check('道路の点 → 画素 → H⁻¹ で元の (X, Z) にもどる（50 点）', wr < 1e-9);
  let Mi = mMul(H, Hi), idE = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) idE = Math.max(idE, Math.abs(Mi[i][j] - (i === j ? 1 : 0)));
  check('H × H⁻¹ = 単位行列', idE < 1e-9);
  let top = toCam(ax, [1.75, 0.7, 14]), qt = [(CAMF * top[0]) / top[2] + CAMW / 2, (CAMF * top[1]) / top[2] + CAMH / 2], gt = applyH(Hi, qt);
  check('高さ 0.7 m の点（カメラの半分の高さ）を道路の点と思うと、14 m の 2 倍の ' + fmtN(gt[1], 2) + ' m に置かれる（h / (h − 0.7) 倍）', near(gt[1], 28, 1e-6) && near(gt[0], 3.5, 1e-6));
  let far = projectGround(ax, 0, 1e7);
  check('とても遠い道路の点は地平線 v = cy − f tan(角度) に近づく', near(far[1], CAMH / 2 - CAMF * Math.tan(0.15), 1e-3));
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
