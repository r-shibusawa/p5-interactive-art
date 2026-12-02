// ============================================
// 10 座標系の木 ─ 世界・ロボットの体・カメラ・手先の座標系を、同次変換の行列でつなぐ（上から見た 2D）
// T = [[cos θ, −sin θ, x], [sin θ, cos θ, y], [0, 0, 1]]。カメラが見た物の位置 p_C を世界の位置に直すには p_W = T_WB · T_BC · p_C
// 掛ける順番をまちがえる（T_BC · T_WB）と、ちがう場所になる。手でつかむには、物を手先の座標系で見る：p_H = (T_WB · T_BH)⁻¹ · p_W
// ↑↓ 前進・後退 / ← → 回る / Q E カメラの首を振る / ドラッグ 物を動かす / W 掛ける順番をまちがえる / R はじめから
// ============================================

const CAM_OFF = [44, 0], HAND_OFF = [-14, 40];   // ★ ロボットの体から見たカメラ・手先の取りつけ位置（px）
const FOV = 0.65, CAM_RANGE = 360;              // ★ カメラの視野（半分の角度、rad）と、見える距離
let panHeld = 0, robo, camPan = 0.3, handAng = 0, objW = [520, 260], wrongOrder = false, dragging = false, org = [0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { robo = { x: 220, y: 230, th: 0.2 }; camPan = 0.3; objW = [520, 260]; wrongOrder = false; }
// ★ 座標系の木：世界 W → 体 B → カメラ C / 手先 H
function T_WB() { return se2(robo.x, robo.y, robo.th); }
function T_BC() { return se2(CAM_OFF[0], CAM_OFF[1], camPan); }
function T_BH() { return se2(HAND_OFF[0], HAND_OFF[1], handAng); }
function camSees(pW) {                     // カメラの座標系での物の位置と、視野に入っているか
  let pC = applyT(rigidInv(matMul(T_WB(), T_BC())), pW), ang = Math.atan2(pC[1], pC[0]);
  return { pC, visible: pC[0] > 0 && Math.abs(ang) < FOV && Math.hypot(pC[0], pC[1]) < CAM_RANGE };
}
function se3(R, t) { return [[R[0][0], R[0][1], R[0][2], t[0]], [R[1][0], R[1][1], R[1][2], t[1]], [R[2][0], R[2][1], R[2][2], t[2]], [0, 0, 0, 1]]; }
function rotAxis(ax, th) {                  // 3D の回転行列（ロドリゲスの式）
  let n = Math.hypot(...ax) || 1, [x, y, z] = ax.map((v) => v / n), c = Math.cos(th), s = Math.sin(th), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}

function draw() {
  background(...BG);
  handAng = 0.6 * Math.sin(frameCount * 0.02);
  if (keyIsDown(UP_ARROW)) { robo.x += 2 * Math.cos(robo.th); robo.y += 2 * Math.sin(robo.th); }
  if (keyIsDown(DOWN_ARROW)) { robo.x -= 2 * Math.cos(robo.th); robo.y -= 2 * Math.sin(robo.th); }
  if (keyIsDown(LEFT_ARROW)) robo.th -= 0.03; if (keyIsDown(RIGHT_ARROW)) robo.th += 0.03;
  camPan = clampv(camPan + 0.03 * panHeld, -1.4, 1.4);
  let aw = Math.min(width * 0.55, 720), ah = height - 150; org = [40, 110 + ah];   // 世界の原点（左下）。y は上が +
  robo.x = clampv(robo.x, 20, aw - 20); robo.y = clampv(robo.y, 20, ah - 20);
  hudTitle('座標系の木：カメラで見た物は、世界のどこにある？', '↑↓ 前進・後退　← → 回る　Q E カメラの首を振る　ドラッグ 物を動かす　W 掛ける順番 ' + (wrongOrder ? 'まちがい（T_BC · T_WB）' : '正しい（T_WB · T_BC）') + '　R はじめから');
  let S = (p) => [org[0] + p[0], org[1] - p[1]];
  noStroke(); fill(250, 248, 244); rect(org[0], org[1] - ah, aw, ah);
  let wb = T_WB(), wc = matMul(wb, T_BC()), wh = matMul(wb, T_BH()), see = camSees(objW);
  // 視野
  let cp = applyT(wc, [0, 0]), a0 = Math.atan2(wc[1][0], wc[0][0]);
  noStroke(); fill(...STEEL, see.visible ? 45 : 22); beginShape(); vertex(...S(cp)); for (let k = -10; k <= 10; k++) { let a = a0 + (k / 10) * FOV; vertex(...S([cp[0] + CAM_RANGE * Math.cos(a), cp[1] + CAM_RANGE * Math.sin(a)])); } endShape(CLOSE);
  drawAxes(eyeM(3), 'W 世界', INK, S, 60, [6, 18]); drawAxes(wb, 'B 体', ORANGE, S, 40, [-30, 30]); drawAxes(wc, 'C カメラ', STEEL, S, 34, [8, 26]); drawAxes(wh, 'H 手先', PLUM, S, 30, [-50, -8]);
  let bq = S([robo.x, robo.y]); noFill(); stroke(...ORANGE); strokeWeight(2); circle(bq[0], bq[1], 80);
  let oq = S(objW); noStroke(); fill(...GOLD); circle(oq[0], oq[1], 22); note('物', oq[0] + 14, oq[1] - 10, INK, 13);
  if (see.visible) {   // カメラの数字から世界の位置を作り直す
    let back = wrongOrder ? applyT(matMul(T_BC(), wb), see.pC) : applyT(wc, see.pC), rq = S(back);
    stroke(...(wrongOrder ? CRIM : TEAL)); strokeWeight(3); noFill(); circle(rq[0], rq[1], 34);
    stroke(...STEEL, 150); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(...S(cp), ...oq); drawingContext.setLineDash([]);
    note(wrongOrder ? 'まちがえた順番で直した位置 ✗' : '作り直した位置 ✓', rq[0] + 20, rq[1] + 24, wrongOrder ? CRIM : TEAL, 13);
  }
  // ---- 右：行列と数字
  let px = org[0] + aw + 40, pw = width - px - 30;
  drawTree(px, 112);
  let y = 270;
  drawMat('T_WB（体の位置と向き）', wb, px, y, ORANGE); drawMat('T_BC（カメラの取りつけ）', T_BC(), px + 220, y, STEEL);
  drawMat('T_WC = T_WB · T_BC', wc, px, y + 120, INK); drawMat(wrongOrder ? 'T_BC · T_WB（まちがい）' : 'T_BC · T_WB（順番を逆にすると…）', matMul(T_BC(), wb), px + 220, y + 120, wrongOrder ? CRIM : DIMC);
  let ty = y + 250, hp = applyT(rigidInv(wh), objW);
  note('カメラから見た物 p_C = ' + (see.visible ? '(' + fmtN(see.pC[0], 1) + ', ' + fmtN(see.pC[1], 1) + ')' : '見えない（視野の外）'), px, ty, STEEL, 15);
  note('世界での本当の位置 p_W = (' + fmtN(objW[0], 1) + ', ' + fmtN(objW[1], 1) + ')', px, ty + 26, INK, 15);
  note('手先から見た物 p_H = (T_WB·T_BH)⁻¹ p_W = (' + fmtN(hp[0], 1) + ', ' + fmtN(hp[1], 1) + ')', px, ty + 52, PLUM, 15);
  note('同次変換の逆は、回転を転置して、平行移動を −Rᵀt にするだけ（rigidInv）', px, ty + 84, DIMC, 13);
  note('体を動かしても p_W は変わらない。p_C と p_H は体といっしょに変わる', px, ty + 106, DIMC, 13);
  drawSelfTest();
}
function drawAxes(m, name, col, S, len, off) {   // 座標系の x 軸（太）と y 軸（細）
  let o = applyT(m, [0, 0]), ex = applyT(m, [len, 0]), ey = applyT(m, [0, len]);
  stroke(...col); strokeWeight(3); arrowLine(...S(o), ...S(ex), 9); strokeWeight(1.5); arrowLine(...S(o), ...S(ey), 7);
  let q = S(o); note(name, q[0] + off[0], q[1] + off[1], col, 12);
}
function drawMat(title, m, x, y, col) {
  note(title, x, y, col, 13);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { noStroke(); fill(...PANEL); rect(x + j * 64, y + 10 + i * 26, 60, 22, 3); note(fmtN(m[i][j], j === 2 && i < 2 ? 0 : 2), x + j * 64 + 8, y + 26 + i * 26, INK, 13); }
}
function drawTree(x, y) {
  note('座標系の木（矢印 = 「親から見た子」の変換）', x, y, INK, 14);
  y += 24; let nodes = [['W 世界', x + 10, y + 30, INK], ['B 体', x + 150, y + 30, ORANGE], ['C カメラ', x + 300, y + 10, STEEL], ['H 手先', x + 300, y + 60, PLUM], ['物', x + 440, y + 10, GOLD]];
  stroke(...DIMC); strokeWeight(1.5); arrowLine(x + 70, y + 30, x + 145, y + 30); arrowLine(x + 200, y + 25, x + 295, y + 12); arrowLine(x + 200, y + 35, x + 295, y + 58); arrowLine(x + 380, y + 10, x + 435, y + 10);
  note('T_WB', x + 90, y + 22, DIMC, 11); note('T_BC', x + 222, y + 4, DIMC, 11); note('T_BH', x + 222, y + 66, DIMC, 11); note('見る p_C', x + 382, y + 2, DIMC, 11);
  for (let [t, nx, ny, c] of nodes) note(t, nx, ny + 5, c, 14);
}

function mousePressed() { let q = [org[0] + objW[0], org[1] - objW[1]]; dragging = Math.hypot(mouseX - q[0], mouseY - q[1]) < 30; }
function mouseDragged() { if (dragging) objW = [clampv(mouseX - org[0], 0, 2000), clampv(org[1] - mouseY, 0, 2000)]; }
function mouseReleased() { dragging = false; }
function keyReleased() { if (key === 'q' || key === 'Q' || key === 'e' || key === 'E') panHeld = 0; return false; }
function keyPressed() {
  if (key === 'w' || key === 'W') wrongOrder = !wrongOrder;
  if (key === 'q' || key === 'Q') panHeld = -1;
  if (key === 'e' || key === 'E') panHeld = 1;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 物をカメラの視野に入れて、体を動かそう。p_C は変わるのに、作り直した位置（緑の輪）は物の上から動かない
// 2. W で順番をまちがえると、赤い輪はどこへ行く？ 体が原点にいて回っていないときだけ、たまたま合うのはなぜ？
// 3. CAM_OFF を [44, 0] から [0, 40] に変えると、何が変わる？（カメラの取りつけ位置の「校正」）
// 4. 手先から見た物 p_H が (0, 0) に近づくように体を動かしてみよう（つかむ準備）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(710);
  let okI2 = true, okI3 = true, okR = true;
  for (let k = 0; k < 30; k++) {
    let a = se2(400 * rnd() - 200, 400 * rnd() - 200, 6 * rnd() - 3); if (maxAbsDiff(matMul(rigidInv(a), a), eyeM(3)) > 1e-12 || maxAbsDiff(matMul(a, rigidInv(a)), eyeM(3)) > 1e-12) okI2 = false;
    let R3 = rotAxis([randn(), randn(), randn()], 6 * rnd() - 3), b = se3(R3, [randn(), randn(), randn()]);
    if (maxAbsDiff(matMul(rigidInv(b), b), eyeM(4)) > 1e-12) okI3 = false;
    if (orthoErr(R3) > 1e-12 || Math.abs(det3(R3) - 1) > 1e-12) okR = false;
  }
  check('2D の同次変換：T⁻¹·T = T·T⁻¹ = I（30 個）', okI2);
  check('3D の同次変換（4×4）：T⁻¹·T = I（30 個）', okI3);
  check('回転行列は RᵀR = I、det R = 1', okR);
  let A = se2(100, 0, Math.PI / 2), B = se2(50, 0, 0), ab = matMul(A, B), ba = matMul(B, A);
  check('掛ける順番で答えが変わる：A·B の位置 (' + fmtN(ab[0][2], 0) + ', ' + fmtN(ab[1][2], 0) + ') ≠ B·A の位置 (' + fmtN(ba[0][2], 0) + ', ' + fmtN(ba[1][2], 0) + ')', near(ab[0][2], 100, 1e-12) && near(ab[1][2], 50, 1e-12) && near(ba[0][2], 150, 1e-12) && near(ba[1][2], 0, 1e-12));
  let keep = [robo, camPan], okRT = true; robo = { x: 0, y: 0, th: 0 };
  for (let k = 0; k < 20; k++) { robo = { x: 600 * rnd(), y: 400 * rnd(), th: 6 * rnd() - 3 }; camPan = 2 * rnd() - 1; let pw = [600 * rnd(), 400 * rnd()], pc = camSees(pw).pC, back = applyT(matMul(T_WB(), T_BC()), pc); if (Math.hypot(back[0] - pw[0], back[1] - pw[1]) > 1e-9) okRT = false; }
  check('世界 → カメラ → 世界 で同じ位置にもどる（20 回）', okRT);
  [robo, camPan] = keep;
  let R3 = rotAxis([1, 2, 3], 0.8), t3 = [1, -2, 0.5], p3 = [0.3, 0.7, -1.1], lhs = applyT(se3(R3, t3), p3), rhs = matVec(R3, p3).map((v, i) => v + t3[i]);
  check('3D：T · p = R p + t', maxAbsDiff(lhs, rhs) < 1e-12);
  let acc = eyeM(3), Rz = rotAxis([0, 0, 1], 0.001);
  for (let k = 0; k < 1000; k++) acc = matMul(acc, Rz);
  check('0.001 rad の回転を 1000 回かけると 1 rad の回転（誤差 < 1e-9）、回転のまま', maxAbsDiff(acc, rotAxis([0, 0, 1], 1)) < 1e-9 && orthoErr(acc) < 1e-12);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- 行列の道具（行列 = 配列の配列）。同次変換 T = [[R, t], [0, 1]]
function eyeM(n) { let a = []; for (let i = 0; i < n; i++) { a.push(new Array(n).fill(0)); a[i][i] = 1; } return a; }
function matMul(a, b) { return a.map((r) => b[0].map((_, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * b[k][j]; return s; })); }
function matVec(a, v) { return a.map((r) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * v[k]; return s; }); }
function transpose(a) { return a[0].map((_, j) => a.map((r) => r[j])); }
function det3(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
function maxAbsDiff(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Array.isArray(a[i]) || ArrayBuffer.isView(a[i]) ? maxAbsDiff(a[i], b[i]) : Math.abs(a[i] - b[i])); return d; }
function orthoErr(m) { return maxAbsDiff(matMul(transpose(m), m), eyeM(m.length)); }   // |RᵀR − I| の最大
function se2(x, y, th) { let c = Math.cos(th), s = Math.sin(th); return [[c, -s, x], [s, c, y], [0, 0, 1]]; }   // 2D の同次変換（回転 th、平行移動 (x, y)）
function rigidInv(m) {                 // 剛体の同次変換の逆：[[Rᵀ, −Rᵀ t], [0, 1]]（2D でも 3D でも）
  let n = m.length - 1, out = eyeM(n + 1);
  for (let i = 0; i < n; i++) { out[i][n] = 0; for (let j = 0; j < n; j++) { out[i][j] = m[j][i]; out[i][n] -= m[j][i] * m[j][n]; } }
  return out;
}
function applyT(m, p) { let v = matVec(m, p.concat([1])); return v.slice(0, p.length); }   // 点 p に同次変換をかける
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
