// ============================================
// 01 ZMP と支持多角形 ─ 足の裏が地面に着いている範囲を囲んだ凸多角形が「支持多角形」。
// ZMP（ゼロモーメントポイント）= 床からの力がそこに集まっているとみなせる点。台車と机のモデルでは p = x − (z/g)·x''（重心が加速すると、ZMP は逆へずれる）
// ZMP は支持多角形の外には出られない：外に出るはずの動きをすると、足の縁を軸に体が回り始める（倒れる）
// マウス 重心を動かす（速く振ると加速度が大きい）/ ↑↓ ← → 一定の加速度を足す / 1 両足 2 左足 3 右足 / 0 加速度を 0 に / R はじめから
// ============================================

const FOOT_L = 0.24, FOOT_W = 0.1, FOOT_GAP = 0.2;   // ★ 足の裏の長さ・幅、左右の足の中心の間（m）
const SPRING = 60, DAMP = 12;                         // ★ 重心がマウスを追いかけるばねとダンパ（大きいほど速く動く → 加速度も大きい）
let feetMode = 1, cg01, aBias = [0, 0], zHist = [], tip = 0, tgt01 = [0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { cg01 = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 }; aBias = [0, 0]; zHist = []; tip = 0; tgt01 = [0, 0]; }
function footCorners(cx, cy) { return [[cx - FOOT_L / 2, cy - FOOT_W / 2], [cx + FOOT_L / 2, cy - FOOT_W / 2], [cx + FOOT_L / 2, cy + FOOT_W / 2], [cx - FOOT_L / 2, cy + FOOT_W / 2]]; }
function supportPoly(mode) {             // 地面に着いている足の角をすべて集めて凸包（x = 前、y = 左）
  let pts = [];
  if (mode !== 3) pts = pts.concat(footCorners(0, FOOT_GAP / 2));    // 左足
  if (mode !== 2) pts = pts.concat(footCorners(0, -FOOT_GAP / 2));   // 右足
  return convexHull(pts);
}
function zmpOf(x, y, ax, ay) { return [x - (COM_Z / GRAV) * ax, y - (COM_Z / GRAV) * ay]; }   // ★ 台車と机のモデルの ZMP

function draw() {
  gymFloor();
  hudTitle('ZMP と支持多角形：ZMP が足の裏の範囲から出ると、倒れ始める', 'マウス 重心を動かす（速く振ると加速度が大きい）　↑↓ ← → 一定の加速度を足す　1 両足 2 左足 3 右足　0 加速度を 0 に　R はじめから');
  // ---- 上から見た図（1 m = 900 画素。画面の右 = 前 x、画面の上 = 左 y）
  let ox = 330, oy = 380, sc = 900, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  if (mouseX > 40 && mouseX < 640 && mouseY > 100 && mouseY < 680) tgt01 = [clampv((mouseX - ox) / sc, -0.3, 0.3), clampv((oy - mouseY) / sc, -0.3, 0.3)];
  // 重心：ばねとダンパでマウスを追う + 一定の加速度（1 フレームを 4 つに分けて進める）
  for (let k = 0; k < 4; k++) {
    let h = 1 / 240;
    cg01.ax = clampv(SPRING * (tgt01[0] - cg01.x) - DAMP * cg01.vx + aBias[0], -30, 30); cg01.ay = clampv(SPRING * (tgt01[1] - cg01.y) - DAMP * cg01.vy + aBias[1], -30, 30);
    cg01.vx = clampv(cg01.vx + cg01.ax * h, -5, 5); cg01.vy = clampv(cg01.vy + cg01.ay * h, -5, 5); cg01.x = clampv(cg01.x + cg01.vx * h, -0.35, 0.35); cg01.y = clampv(cg01.y + cg01.vy * h, -0.35, 0.35);
  }
  let P = supportPoly(feetMode), z = zmpOf(cg01.x, cg01.y, cg01.ax, cg01.ay), inside = insideConvex(P, z), margin = edgeDist(P, z);
  tip = inside ? Math.max(0, tip - 0.03) : Math.min(1, tip + 0.02);
  zHist.push([z[0], z[1], inside]); if (zHist.length > 90) zHist.shift();
  panelBox(40, 100, 600, 580);
  for (let f of [[FOOT_GAP / 2, feetMode !== 3], [-FOOT_GAP / 2, feetMode !== 2]]) {
    let C = footCorners(0, f[0]); stroke(...INK); strokeWeight(1.5); fill(...(f[1] ? [222, 196, 156] : [244, 236, 222]));
    beginShape(); for (let c of C) vertex(X(c[0]), Y(c[1])); endShape(CLOSE);
    if (!f[1]) note('浮いている', X(-0.05), Y(f[0]) + 5, DIMC, 12);
  }
  stroke(...(inside ? CBLUE : LRED)); strokeWeight(3); noFill(); beginShape(); for (let c of P) vertex(X(c[0]), Y(c[1])); endShape(CLOSE);
  for (let i = 1; i < zHist.length; i++) { noStroke(); fill(...(zHist[i][2] ? CBLUE : LRED), 40 + 2 * i); circle(X(zHist[i][0]), Y(zHist[i][1]), 5); }
  noStroke(); fill(...INK); circle(X(cg01.x), Y(cg01.y), 22); note('重心の真下', X(cg01.x) + 14, Y(cg01.y) - 10, INK, 13);
  stroke(...CORNG); strokeWeight(3); arrowLine(X(cg01.x), Y(cg01.y), X(cg01.x) + cg01.ax * 8, Y(cg01.y) - cg01.ay * 8, 9);
  stroke(...(inside ? CBLUE : LRED)); strokeWeight(3); noFill(); circle(X(z[0]), Y(z[1]), 18); line(X(z[0]) - 12, Y(z[1]), X(z[0]) + 12, Y(z[1])); line(X(z[0]), Y(z[1]) - 12, X(z[0]), Y(z[1]) + 12);
  note('ZMP', X(z[0]) + 14, Y(z[1]) + 18, inside ? CBLUE : LRED, 14);
  note('上から見た図（右 = 前、上 = 左）　橙の矢印 = 重心の加速度', 56, 668, DIMC, 13);
  note('青の線 = 支持多角形（着いている足の角の凸包）', 56, 648, CBLUE, 13);
  // ---- 横から見た図（台車と机）：机の脚 = 足の裏、台車 = 重心
  let sx = 900, sy = 560, s2 = 300;
  stroke(...INK); strokeWeight(2); line(680, sy, width - 40, sy);
  let back = P.reduce((m, c) => Math.min(m, c[0]), 1), front = P.reduce((m, c) => Math.max(m, c[0]), -1);
  let pivot = z[0] > front ? front : z[0] < back ? back : 0, ang = (z[0] > front ? 1 : z[0] < back ? -1 : 0) * tip * 0.5;
  let R = (u, v) => [sx + pivot * s2 + (u - pivot) * s2 * Math.cos(ang) + v * s2 * Math.sin(ang), sy - (v * s2 * Math.cos(ang) - (u - pivot) * s2 * Math.sin(ang))];
  let f1 = R(back, 0), f2 = R(front, 0), h1 = R(cg01.x, COM_Z), b1 = R(0, 0.05);
  stroke(...INK); strokeWeight(8); line(f1[0], f1[1], f2[0], f2[1]); strokeWeight(5); line(b1[0], b1[1], h1[0], h1[1]);
  noStroke(); fill(...INK); circle(h1[0], h1[1], 40);
  stroke(...CORNG); strokeWeight(3); arrowLine(h1[0], h1[1], h1[0] + cg01.ax * 10, h1[1], 9);
  stroke(...(inside ? CBLUE : LRED)); strokeWeight(3); let zp = R(clampv(z[0], back - 0.4, front + 0.4), 0); arrowLine(zp[0], zp[1] + 70, zp[0], zp[1] + 6, 10);
  note('ZMP（前後）', zp[0] - 30, zp[1] + 90, inside ? CBLUE : LRED, 13);
  note('横から見た図：重心の高さ z = ' + COM_Z + ' m', 680, 230, INK, 15);
  // ---- 数字
  panelBox(680, 110, 560, 100);
  note('重心の加速度 x\'\' = (' + fmtN(cg01.ax, 1) + ', ' + fmtN(cg01.ay, 1) + ') m/s²　一定の分 (' + fmtN(aBias[0], 1) + ', ' + fmtN(aBias[1], 1) + ')', 696, 138, CORNG, 15);
  note('ZMP p = x − (z/g)·x\'\' = (' + fmtN(z[0] * 100, 1) + ', ' + fmtN(z[1] * 100, 1) + ') cm', 696, 164, inside ? CBLUE : LRED, 15);
  note(inside ? '支持多角形の中（ふちまで ' + fmtN(margin * 100, 1) + ' cm）→ 立っていられる' : '支持多角形の外（' + fmtN(-margin * 100, 1) + ' cm はみ出し）→ 足の縁で回り始める', 696, 192, inside ? CGREEN : LRED, 15);
  note('加速度 1 m/s² で ZMP は ' + fmtN((COM_Z / GRAV) * 100, 1) + ' cm ずれる（z/g 倍）', 680, 720, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) aBias[0] = Math.min(6, aBias[0] + 0.5);
  if (key === LEFT_ARROW) aBias[0] = Math.max(-6, aBias[0] - 0.5);
  if (key === UP_ARROW) aBias[1] = Math.min(6, aBias[1] + 0.5);
  if (key === DOWN_ARROW) aBias[1] = Math.max(-6, aBias[1] - 0.5);
  if (key === '1' || key === '2' || key === '3') feetMode = +key;
  if (key === '0') aBias = [0, 0];
  if (key === 'r' || key === 'R') { feetMode = 1; restart(); }
  return false;
}

// やってみよう
// 1. マウスを止めて（加速度 0）、重心を足の外へ出すと？ ZMP は重心の真下にいる
// 2. 重心を足の真ん中に置いたまま → を何回か押すと、ZMP は後ろへずれる。何 m/s² で外へ出る？
// 3. 2（片足）にすると支持多角形が細くなる。左右にゆらすと、すぐ外に出てしまう
// 4. ★ COM_Z を大きくする（背が高い）と、同じ加速度で ZMP はどれくらいずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let z0 = zmpOf(0.07, -0.03, 0, 0);
  check('加速度 0 なら、ZMP = 重心の真下の点（ぴったり）', z0[0] === 0.07 && z0[1] === -0.03);
  let ax = 1.7, z1 = zmpOf(0.02, 0, ax, 0), mom = GRAV * (0.02 - z1[0]) - ax * COM_Z;
  check('ZMP のまわりで、重力と慣性の力のモーメントが 0（台車と机のモデル、誤差 < 1e-12）', near(mom, 0, 1e-12));
  let P = supportPoly(1);
  check('両足の支持多角形 = 長さ × 外側どうしの幅の長方形（面積が式どおり）', P.length === 4 && near(polyArea(P), FOOT_L * (FOOT_GAP + FOOT_W), 1e-12));
  check('片足の支持多角形 = 足の裏そのもの（面積 = 長さ × 幅）', near(polyArea(supportPoly(2)), FOOT_L * FOOT_W, 1e-12));
  seedRng(11); let same = true;
  for (let k = 0; k < 400; k++) {         // 「凸多角形の中か」の速い判定 = 半直線を引いて交点を数える総当たり
    let q = [rndRange(-0.3, 0.3), rndRange(-0.3, 0.3)], cnt = 0;
    for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) cnt++; }
    if (insideConvex(P, q) !== (cnt % 2 === 1)) same = false;
  }
  check('支持多角形の中か外かの判定 = 交点を数える方法（ランダムな 400 点）', same);
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
}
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 4 次のルンゲ–クッタ法：s' = f(s) を dt だけ進める（s は数の配列）
function rk4(f, s, dt) {
  let n = s.length, add = (a, b, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + h * b[i]; return o; };
  let k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  let o = new Array(n); for (let i = 0; i < n; i++) o[i] = s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- 線形倒立振子モデル（LIPM）：重心の高さ z を一定に保つと、足 p のまわりで x'' = (g / z)(x − p)。解は cosh と sinh で書ける
const GRAV = 9.81;                      // 重力（m/s²）
const COM_Z = 0.8;                      // ★ 重心の高さ（m）
function tcOf(z) { return Math.sqrt(z / GRAV); }   // 時定数 Tc = √(z/g)（倒れる速さの目安）
function lipmAt(x0, v0, p, t, tc) {     // 式の答え：x(t) = p + (x0 − p) cosh(t/Tc) + Tc v0 sinh(t/Tc)
  let c = Math.cosh(t / tc), s = Math.sinh(t / tc);
  return [p + (x0 - p) * c + tc * v0 * s, ((x0 - p) / tc) * s + v0 * c];
}
function lipmRK4(x0, v0, p, t, tc, n) { // 同じものを数値で（ルンゲ–クッタで n 歩）
  let s = [x0, v0], f = (q) => [q[1], (q[0] - p) / (tc * tc)];
  for (let i = 0; i < n; i++) s = rk4(f, s, t / n);
  return s;
}
function captureOf(x, v, tc) { return x + v * tc; }   // キャプチャポイント ξ = x + Tc·v（ここに足を置けば止まれる）
function orbitE(x, v, p, tc) { return 0.5 * v * v - (0.5 * (x - p) * (x - p)) / (tc * tc); }   // 軌道エネルギー（片足の間は一定）
// ---- 2D の幾何：外積・凸包（モノトーンチェーン）・多角形の内外・多角形のふちの点と内向きの法線
function cross2(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
function convexHull(pts) {             // 反時計回りの凸包（同じ直線上の点は除く）
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  let lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && cross2(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && cross2(up[up.length - 2], up[up.length - 1], q) <= 1e-12) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
function polyArea(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function insideConvex(P, q) {           // 反時計回りの凸多角形の中か（ふちからの距離が正なら中）
  if (P.length < 3) return false;
  for (let i = 0; i < P.length; i++) if (cross2(P[i], P[(i + 1) % P.length], q) < 0) return false;
  return true;
}
function edgeDist(P, q) {               // 凸多角形のふちまでの符号つき距離（中なら +、外なら −）
  let best = Infinity;
  for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12; best = Math.min(best, cross2(a, b, q) / L); }
  return best;
}
function polyPerim(P) { let s = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function polyPoint(P, u) {              // 反時計回りの多角形のふちを 0〜1 でたどる。戻り値 { x, y, nx, ny }（n = 内向きの法線）
  u = ((u % 1) + 1) % 1; let s = u * polyPerim(P);
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === P.length - 1) { let t = L > 0 ? clampv(s / L, 0, 1) : 0, tx = (b[0] - a[0]) / (L || 1), ty = (b[1] - a[1]) / (L || 1); return { x: a[0] + t * (b[0] - a[0]), y: a[1] + t * (b[1] - a[1]), nx: -ty, ny: tx }; }
    s -= L;
  }
  return { x: P[0][0], y: P[0][1], nx: 0, ny: 1 };
}
function nearestU(P, q) {              // 点 q にいちばん近いふちの位置（0〜1）
  let per = polyPerim(P), acc = 0, best = 0, bd = Infinity;
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12;
    let t = clampv(((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / (L * L), 0, 1), d = Math.hypot(a[0] + t * (b[0] - a[0]) - q[0], a[1] + t * (b[1] - a[1]) - q[1]);
    if (d < bd) { bd = d; best = (acc + t * L) / per; }
    acc += L;
  }
  return best;
}
function regularPoly(n, r, rot) { let P = []; for (let i = 0; i < n; i++) { let a = rot + (2 * Math.PI * i) / n; P.push([r * Math.cos(a), r * Math.sin(a)]); } return P; }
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
