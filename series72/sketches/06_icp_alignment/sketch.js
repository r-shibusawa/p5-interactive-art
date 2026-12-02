// ============================================
// 06 ICP で重ね合わせる ─ 同じ部屋を 2 か所からスキャンした点群（緑 = 1 回目、マゼンタ = 2 回目）。どれだけ動いたかを、点群を重ねて求める
//   ICP（反復最近点）：① 2 回目の各点に、1 回目のいちばん近い点を「対応点」として選ぶ
//                     ② 対応点の組の二乗誤差が最小になる回転と平行移動を、特異値分解（SVD）で一発で求める（カブシュ法）
//                     ③ 動かして ① にもどる。誤差は回るたびに必ず下がる（増えない）。でも出発点が遠いと、まちがった所（局所解）で止まる
// スペース 1 回 / A 自動 / 1 2 3 出発点（近い・中くらい・遠い）/ ← → 出発点を回す / ドラッグ 出発点をずらす / R 出発点にもどす / N 新しいスキャン
// ============================================

const N_RAYS = 360;                     // ★ 1 回のスキャンの光線の数
const NOISE = 0.01;                     // ★ 距離のノイズ（m）
const TRUE_MOVE = { th: 0.32, x: 0.7, y: 0.35 };   // ★ 2 回目は 1 回目からこれだけ動いた（ICP はこれを知らない）
let scanA = [], scanB = [], guess = { th: 0, x: 0, y: 0 }, cur = null, errHist = [], auto = true, scanSeed = 1, dragFrom = null, lastPairs = [];
// 部屋の壁と家具（線分 [x1, y1, x2, y2]、m）
const WALLS = [[-4, -3, 4, -3], [4, -3, 4, 1], [4, 1, 2, 1], [2, 1, 2, 3], [2, 3, -4, 3], [-4, 3, -4, -3],
  [-2.6, -1.6, -1.4, -1.6], [-1.4, -1.6, -1.4, -0.8], [-1.4, -0.8, -2.6, -0.8], [-2.6, -0.8, -2.6, -1.6], [1.2, -2.2, 2.4, -2.2], [2.4, -2.2, 2.4, -1.4], [1.2, -1.4, 2.4, -1.4], [1.2, -2.2, 1.2, -1.4], [-0.2, 1.6, 0.3, 1.6], [0.3, 1.6, 0.3, 2.1], [-0.2, 2.1, 0.3, 2.1], [-0.2, 1.6, -0.2, 2.1]];
const POSE_A = { th: 0.1, x: -1.2, y: 0.2 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeScans(); preset(2);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function rayHit(ox, oy, dx, dy) {       // 光線と壁の交点までの距離
  let best = 10;
  for (let w of WALLS) {
    let ex = w[2] - w[0], ey = w[3] - w[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
    let s = ((w[0] - ox) * ey - (w[1] - oy) * ex) / den, u = ((w[0] - ox) * dy - (w[1] - oy) * dx) / den;
    if (s > 1e-9 && u >= 0 && u <= 1 && s < best) best = s;
  }
  return best;
}
function scanFrom(pose, sig) {          // ★ センサから見た点（センサの座標：前 = x）
  let out = [];
  for (let k = 0; k < N_RAYS; k++) {
    let a = (2 * Math.PI * k) / N_RAYS, r = rayHit(pose.x, pose.y, Math.cos(pose.th + a), Math.sin(pose.th + a));
    if (r < 9.9) { r += sig * randn(); out.push([r * Math.cos(a), r * Math.sin(a)]); }
  }
  return out;
}
function compose(p, q) { let c = Math.cos(p.th), s = Math.sin(p.th); return { th: p.th + q.th, x: p.x + c * q.x - s * q.y, y: p.y + s * q.x + c * q.y }; }
function apply2(T, p) { let c = Math.cos(T.th), s = Math.sin(T.th); return [c * p[0] - s * p[1] + T.x, s * p[0] + c * p[1] + T.y]; }
function nearestIdx(Q, p) { let b = 0, bd = Infinity; for (let j = 0; j < Q.length; j++) { let dx = Q[j][0] - p[0], dy = Q[j][1] - p[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; b = j; } } return [b, bd]; }
function meanErr(T, P, Q) { let s = 0; for (let p of P) s += nearestIdx(Q, apply2(T, p))[1]; return s / P.length; }
// ★ ICP の 1 回：対応点をさがす → カブシュ法（SVD）で最適な回転と平行移動
function icpStep(T, P, Q) {
  let pairs = P.map((p) => Q[nearestIdx(Q, apply2(T, p))[0]]), kb = kabsch2(P, pairs);
  return { T: { th: kb.th, x: kb.tv[0], y: kb.tv[1] }, pairs };
}
function makeScans() { seedRng(scanSeed); scanA = scanFrom(POSE_A, NOISE); scanB = scanFrom(compose(POSE_A, TRUE_MOVE), NOISE); restartIcp(); }
function restartIcp() { cur = Object.assign({}, guess); errHist = [meanErr(cur, scanB, scanA)]; lastPairs = []; }
function preset(k) { guess = k === 1 ? { th: 0.15, x: 0.4, y: 0.1 } : k === 2 ? { th: 0, x: 0, y: 0 } : { th: -1.6, x: -0.5, y: 0.6 }; restartIcp(); }

function draw() {
  background(...BG);
  if (auto && frameCount % 20 === 0 && errHist.length < 40) doStep();
  hudTitle('ICP で重ね合わせる：近い点を対応させ、SVD で回転と平行移動を求める', 'スペース 1 回　A 自動 ' + (auto ? 'ON' : 'OFF') + '　1 2 3 出発点（近い・ふつう・遠い）　← → 出発点を回す　ドラッグ 出発点をずらす　R 出発点にもどす　N 新しいスキャン');
  let S = Math.min((width * 0.62) / 9, (height - 160) / 7), ox = 40 + 4.5 * S, oy = 110 + 3.5 * S;
  let toS = (p) => { let w = apply2(POSE_A, p); return [ox + w[0] * S, oy - w[1] * S]; };   // 1 回目のセンサの座標 → 部屋の座標 → 画面
  noFill(); stroke(...LINEC); strokeWeight(1); rect(ox - 4.5 * S, oy - 3.5 * S, 9 * S, 7 * S);
  stroke(255, 255, 255, 25); strokeWeight(6); for (let w of WALLS) line(ox + w[0] * S, oy - w[1] * S, ox + w[2] * S, oy - w[3] * S);   // うすく本当の壁
  // 1 回目のスキャン（センサ A の座標で描く）
  noStroke(); fill(...LID); for (let p of scanA) { let q = toS(p); circle(q[0], q[1], 4); }
  // 2 回目を今の推定で動かしたもの
  if (lastPairs.length) { stroke(...AMB, 70); strokeWeight(1); scanB.forEach((p, i) => { if (i % 3) return; let a = toS(apply2(cur, p)), b = toS(lastPairs[i]); line(a[0], a[1], b[0], b[1]); }); }
  noStroke(); fill(...MAG); for (let p of scanB) { let q = toS(apply2(cur, p)); circle(q[0], q[1], 4); }
  // センサの位置
  let a0 = toS([0, 0]), b0 = toS([cur.x, cur.y]);
  noStroke(); fill(...LID); circle(a0[0], a0[1], 12); fill(...MAG); circle(b0[0], b0[1], 12);
  let bh = toS(apply2(cur, [0.4, 0])), ah = toS([0.4, 0]); stroke(...MAG); strokeWeight(2); line(b0[0], b0[1], bh[0], bh[1]);
  stroke(...LID); line(a0[0], a0[1], ah[0], ah[1]);
  // ---- 右：誤差と推定
  let rx = ox + 4.5 * S + 40, g = { x: rx + 30, y: 130, w: width - rx - 70, h: 200, x0: 0, x1: 40, y0: -5, y1: 0.5 };
  plotAxes(g, '回数', '誤差（近い点までの距離² の平均、log10）', [0, 10, 20, 30, 40], [-4, -2, 0]);
  drawCurve(g, errHist.map((e) => Math.log10(Math.max(1e-6, e))), AMB, 2.5);
  let ty = g.y + g.h + 60, eTh = wrapAng(cur.th - TRUE_MOVE.th);
  note('回数 ' + (errHist.length - 1) + '　誤差 ' + errHist[errHist.length - 1].toExponential(2) + ' m²', rx, ty, INK, 15);
  note('推定：回転 ' + fmtN((cur.th * 180) / Math.PI, 1) + '°　移動 (' + fmtN(cur.x, 2) + ', ' + fmtN(cur.y, 2) + ') m', rx, ty + 26, MAG, 15);
  note('本当：回転 ' + fmtN((TRUE_MOVE.th * 180) / Math.PI, 1) + '°　移動 (' + fmtN(TRUE_MOVE.x, 2) + ', ' + fmtN(TRUE_MOVE.y, 2) + ') m', rx, ty + 50, LID, 15);
  let ok = Math.abs(eTh) < 0.02 && Math.hypot(cur.x - TRUE_MOVE.x, cur.y - TRUE_MOVE.y) < 0.05;
  note(ok ? '✓ 重なった（本当の動きが求まった）' : errHist.length > 30 ? '✗ 止まったが、ずれている（局所解）' : '…重ね合わせ中', rx, ty + 80, ok ? LID : errHist.length > 30 ? CORAL : DIMC, 15);
  note('カブシュ法：H = Σ (p − p の平均)(q − q の平均)ᵀ を', rx, ty + 120, DIMC, 13);
  note('SVD で H = U Σ Vᵀ → 回転 R = V Uᵀ', rx, ty + 140, DIMC, 13); note('（鏡にならないよう det R = +1 にそろえる）', rx, ty + 160, DIMC, 13);
  note('黄の細い線 = いまの対応点（いちばん近い点）', rx, ty + 186, DIMC, 13);
  drawSelfTest();
}
function doStep() { let r = icpStep(cur, scanB, scanA); cur = r.T; lastPairs = r.pairs; errHist.push(meanErr(cur, scanB, scanA)); }

function mousePressed() { dragFrom = [mouseX, mouseY, guess.x, guess.y]; }
function mouseDragged() { if (dragFrom) { let S = Math.min((width * 0.62) / 9, (height - 160) / 7); guess.x = clampv(dragFrom[2] + (mouseX - dragFrom[0]) / S, -4, 4); guess.y = clampv(dragFrom[3] - (mouseY - dragFrom[1]) / S, -3, 3); restartIcp(); } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  if (key === ' ') { auto = false; doStep(); }
  if (key === 'a' || key === 'A') auto = !auto;
  if (key === '1' || key === '2' || key === '3') preset(Number(key));
  if (key === LEFT_ARROW) { guess.th = wrapAng(guess.th + 0.17); restartIcp(); }
  if (key === RIGHT_ARROW) { guess.th = wrapAng(guess.th - 0.17); restartIcp(); }
  if (key === 'r' || key === 'R') restartIcp();
  if (key === 'n' || key === 'N') { scanSeed++; makeScans(); }
  return false;
}

// やってみよう
// 1. 3（遠い出発点）で始めると、どこで止まる？ 誤差は 0 に近い？
// 2. ← → で出発点を少しずつ回して、正しく重なる角度の範囲を調べよう
// 3. NOISE を 0.05 にすると、最後の誤差と推定はどう変わる？
// 4. 部屋の家具（WALLS の後ろの 3 つの四角）を消すと、重ね合わせはむずかしくなる？（ろうかのような単純な形は苦手）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let P = []; for (let k = 0; k < 50; k++) P.push([randn(), randn()]);
  let T0 = { th: 0.83, x: 1.4, y: -0.6 }, Q = P.map((p) => apply2(T0, p)), kb = kabsch2(P, Q);
  check('回して動かしたコピーから、閉じた式（SVD）で回転と平行移動がぴったり求まる（1e-9）', near(kb.th, 0.83, 1e-9) && near(kb.tv[0], 1.4, 1e-9) && near(kb.tv[1], -0.6, 1e-9));
  let M = P.map((p) => [-p[0], p[1]]), km = kabsch2(P, M), dt = km.Rm[0][0] * km.Rm[1][1] - km.Rm[0][1] * km.Rm[1][0];
  check('鏡に映した点にも、鏡ではなく回転を返す（det R = +1）', near(dt, 1, 1e-12));
  let sv = svd2(0.7, -1.2, 0.4, 2.1), rec = [[0, 0], [0, 0]]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) rec[i][j] = sv.U[i][0] * sv.S[0] * sv.V[j][0] + sv.U[i][1] * sv.S[1] * sv.V[j][1];
  check('2×2 の SVD：U Σ Vᵀ で元の行列にもどる', near(rec[0][0], 0.7, 1e-12) && near(rec[0][1], -1.2, 1e-12) && near(rec[1][0], 0.4, 1e-12) && near(rec[1][1], 2.1, 1e-12));
  let A = scanFrom(POSE_A, NOISE), B = scanFrom(compose(POSE_A, TRUE_MOVE), NOISE), T = { th: 0, x: 0, y: 0 }, prev = meanErr(T, B, A), mono = true;
  for (let k = 0; k < 25; k++) { T = icpStep(T, B, A).T; let e = meanErr(T, B, A); if (e > prev * (1 + 1e-12) + 1e-15) mono = false; prev = e; }
  check('ICP の誤差は回るたびに増えない（25 回）', mono);
  check('出発点 0 から 25 回：本当の動きに近づく（回転のずれ ' + fmtN((Math.abs(wrapAng(T.th - TRUE_MOVE.th)) * 180) / Math.PI, 2) + '° < 1°、移動 < 5 cm）', Math.abs(wrapAng(T.th - TRUE_MOVE.th)) < 0.0175 && Math.hypot(T.x - TRUE_MOVE.x, T.y - TRUE_MOVE.y) < 0.05);
  let pq = { th: 0.4, x: 1, y: -2 }, cn = Math.cos(-0.4), sn = Math.sin(-0.4), inv = { th: -0.4, x: -(cn * 1 - sn * -2), y: -(sn * 1 + cn * -2) };   // T の逆 = (−θ, −R(−θ) t)
  let id = compose(pq, inv);
  check('動きの合成：T と T の逆を合わせると動かない', near(id.th, 0, 1e-12) && near(id.x, 0, 1e-12) && near(id.y, 0, 1e-12));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
