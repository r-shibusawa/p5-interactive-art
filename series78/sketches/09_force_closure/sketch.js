// ============================================
// 09 どの向きの力にも耐えるか ─ フォースクロージャ。接触ごとに摩擦円錐のふちの 2 本の力 f = n ± μt を作り、
// 力とモーメントの組（レンチ）w = (fx, fy, τ/ρ) にする（ρ = 物の大きさ）。平面のつかみでもレンチは 3 次元
// レンチの凸包が原点を内側にふくむ ⇔ どんな向きの力・回す力にも、指の力の組み合わせで逆らえる（フォースクロージャ）
// つかみの質 ε = 原点から凸包のいちばん近い面までの距離（いちばん弱い向きで、指の押す力の合計 1 あたりに耐えられる大きさ）
// ドラッグ 接触点を動かす / ↑↓ μ / N 指 3 本 ⇔ 4 本 / 1〜3 物の形 / ← → 右の図を回す / R はじめから
// ============================================

let shape09 = 0, poly09 = [], mu09 = 0.3, us09 = [0.05, 0.4, 0.72, 0.9], nF = 3, drag09 = -1, yaw = 0.6, rho09 = 1;
const FCOL = [[28, 84, 170], [198, 42, 38], [36, 128, 68], [214, 116, 16]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { shape09 = 0; mu09 = 0.3; us09 = [0.05, 0.4, 0.72, 0.9]; nF = 3; yaw = 0.6; makeShape09(); }
function makeShape09() {
  if (shape09 === 0) poly09 = regularPoly(6, 1, 0);
  else if (shape09 === 1) poly09 = [[-1.1, -0.6], [1.1, -0.6], [1.1, 0.6], [-1.1, 0.6]];
  else { poly09 = []; for (let i = 0; i < 32; i++) { let a = (2 * Math.PI * i) / 32; poly09.push([Math.cos(a), Math.sin(a)]); } }
  rho09 = Math.max(...poly09.map((p) => Math.hypot(p[0], p[1])));
}
function fibDirs(n) { let out = []; for (let i = 0; i < n; i++) { let z = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - z * z), a = i * 2.399963229728653; out.push([r * Math.cos(a), r * Math.sin(a), z]); } return out; }
function supportMin(W, dirs) { let m = Infinity; for (let u of dirs) { let h = -Infinity; for (let w of W) h = Math.max(h, u[0] * w[0] + u[1] * w[1] + u[2] * w[2]); m = Math.min(m, h); } return m; }   // 方向ごとにいちばん遠い点 → その最小（総当たりのたしかめ）

function draw() {
  gymFloor();
  hudTitle('フォースクロージャ：レンチの凸包が原点をふくむか。つかみの質 ε を計算', 'ドラッグ 接触点を動かす　↑↓ μ　N 指 3 本 ⇔ 4 本　1〜3 物の形（六角形・長方形・円）　← → 右の図を回す　R はじめから');
  let ox = 300, oy = 400, sc = 170, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  if (drag09 >= 0 && mouseIsPressed) us09[drag09] = nearestU(poly09, [(mouseX - ox) / sc, (oy - mouseY) / sc]);
  let cs = us09.slice(0, nF).map((u) => polyPoint(poly09, u)), W = wrenchesOf(cs, mu09, rho09), Q = closureOf(W);
  // ---- 物と接触
  stroke(...INK); strokeWeight(2); fill(222, 196, 156); beginShape(); for (let p of poly09) vertex(X(p[0]), Y(p[1])); endShape(CLOSE);
  noStroke(); fill(...INK); circle(X(0), Y(0), 6);
  cs.forEach((c, i) => { drawCone(X(c.x), Y(c.y), c, mu09, 90, FCOL[i]); noStroke(); fill(...FCOL[i]); circle(X(c.x), Y(c.y), 18); note('' + (i + 1), X(c.x - c.nx * 0.22) - 4, Y(c.y - c.ny * 0.22) + 5, FCOL[i], 15); });
  if (Q.weak) {                            // いちばん弱い向き（外向きの法線 n の向きの外からの力に、いちばん弱い）
    let n = Q.weak.n, L = Math.hypot(n[0], n[1]);
    stroke(...CPURP); strokeWeight(4); if (L > 0.05) arrowLine(X(0), Y(0), X(0) + (n[0] / L) * 110, Y(0) - (n[1] / L) * 110, 12);
    noFill(); if (Math.abs(n[2]) > 0.05) { strokeWeight(3); arc(X(0), Y(0), 80, 80, -2.6, -0.5); }
    note('紫 = いちばん弱い向き（外から押す力' + (Math.abs(n[2]) > 0.05 ? '・' + (n[2] > 0 ? '左回り' : '右回り') + 'に回す力' : '') + '）', 40, 690, CPURP, 13);
  }
  noStroke(); fill(...(Q.fc ? CGREEN : LRED)); textSize(22); textAlign(LEFT, BASELINE); text(Q.fc ? 'フォースクロージャ：どの向きにも耐える' : 'フォースクロージャではない', 40, 150);
  note('つかみの質 ε = ' + fmtN(Q.eps, 4) + '　（摩擦係数 μ = ' + fmtN(mu09, 2) + '、指 ' + nF + ' 本、レンチ ' + W.length + ' 個、凸包の面 ' + Q.facets.length + ' 枚）', 40, 178, INK, 15);
  // ---- 右：レンチの空間（3 次元を回して描く）
  let cx = 950, cy = 400, s3 = 170, cyw = Math.cos(yaw), syw = Math.sin(yaw), tilt = 0.45;
  let P3 = (w) => { let x = w[0] * cyw - w[1] * syw, y = w[0] * syw + w[1] * cyw, z = w[2]; return [cx + x * s3, cy - (z * Math.cos(tilt) - y * Math.sin(tilt)) * s3]; };
  panelBox(660, 100, 590, 600);
  for (let [a, nm] of [[[1.6, 0, 0], 'fx'], [[0, 1.6, 0], 'fy'], [[0, 0, 1.6], 'τ/ρ']]) { let p0 = P3([0, 0, 0]), p1 = P3(a); stroke(...DIMC); strokeWeight(1); line(p0[0], p0[1], p1[0], p1[1]); note(nm, p1[0] + 4, p1[1], DIMC, 13); }
  for (let f of Q.facets) {
    let [i, j, k] = f.ijk, a = P3(W[i]), b = P3(W[j]), c = P3(W[k]);
    stroke(...(Q.fc ? CGREEN : LRED), 120); strokeWeight(1); fill(...(Q.fc ? CGREEN : LRED), f === Q.weak ? 90 : 18); triangle(a[0], a[1], b[0], b[1], c[0], c[1]);
  }
  W.forEach((w, i) => { let p = P3(w); noStroke(); fill(...FCOL[i >> 1]); circle(p[0], p[1], 11); });
  let o = P3([0, 0, 0]); noStroke(); fill(...INK); circle(o[0], o[1], 9);
  if (Q.fc) { stroke(...CPURP); strokeWeight(2); noFill(); circle(o[0], o[1], 2 * Q.eps * s3); }
  note('レンチの空間（fx, fy, τ/ρ）：点 = 摩擦円錐のふちの力のレンチ（色 = 指）', 676, 128, INK, 14);
  note('面 = 凸包　黒 = 原点　紫の円 = 半径 ε の球（凸包の中に入る、いちばん大きい球）', 676, 150, DIMC, 13);
  note('濃い面 = 原点にいちばん近い面（そこがいちばん弱い向き）', 676, 676, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { let ox = 300, oy = 400, sc = 170; drag09 = -1; for (let i = 0; i < nF; i++) { let c = polyPoint(poly09, us09[i]); if (Math.hypot(ox + c.x * sc - mouseX, oy - c.y * sc - mouseY) < 30) drag09 = i; } }
function mouseReleased() { drag09 = -1; }
function keyPressed() {
  if (key === UP_ARROW) mu09 = Math.min(1.2, Math.round((mu09 + 0.05) * 100) / 100);
  if (key === DOWN_ARROW) mu09 = Math.max(0, Math.round((mu09 - 0.05) * 100) / 100);
  if (key === RIGHT_ARROW) yaw += 0.2;
  if (key === LEFT_ARROW) yaw -= 0.2;
  if (key === 'n' || key === 'N') nF = nF === 3 ? 4 : 3;
  if (['1', '2', '3'].includes(key)) { shape09 = +key - 1; makeShape09(); }
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 3（円）で μ = 0 にすると？ 法線がみんな中心を通るので、回す力に耐えられない（τ がいつも 0 → 凸包がぺちゃんこ）
// 2. 3 本の指を片側に集めると、凸包は原点をふくまなくなる。どこまで離すと「耐える」になる？
// 3. 4 本にすると ε はどれくらい上がる？ 4 本目はどこに置くのがいちばん効く？
// 4. ε が大きいつかみと小さいつかみ、ロボットにはどちらがよい？ 物の重さや外からの押しを考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let circ = (a) => ({ x: Math.cos(a), y: Math.sin(a), nx: -Math.cos(a), ny: -Math.sin(a) });
  let good = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map(circ), qg = closureOf(wrenchesOf(good, 0.3, 1));
  check('円の 120° ごとの 3 点（μ = 0.3）はフォースクロージャ（ε > 0）', qg.fc && qg.eps > 0.1);
  let bad = [0.1, 0.4, 0.7].map(circ), qb = closureOf(wrenchesOf(bad, 0.3, 1));
  check('片側に集めた 3 点はフォースクロージャではなく、ε = 0', !qb.fc && qb.eps === 0);
  let q0 = closureOf(wrenchesOf(good, 0, 1));
  check('摩擦なし（μ = 0）の円は、回す力に耐えられない（凸包が平面）→ ε = 0', !q0.fc && q0.eps === 0);
  let W = wrenchesOf([circ(0.3), circ(2.2), circ(4.0), circ(5.1)], 0.4, 1), Qw = closureOf(W), sm = supportMin(W, fibDirs(3000));
  check('ε（面を総当たり）= 方向ごとのいちばん遠い点の最小（3000 方向）とほぼ同じ（差 < 0.05）', Qw.fc && sm >= Qw.eps - 1e-9 && sm - Qw.eps < 0.05);
  let rot = [0.3, 2.2, 4.0, 5.1].map((a) => circ(a + 0.77)), Qr = closureOf(wrenchesOf(rot, 0.4, 1));
  check('つかみ全体を回しても ε は同じ（誤差 < 1e-9）', near(Qr.eps, Qw.eps, 1e-9));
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
// ---- つかみの解析（平面）。接触 c = { x, y, nx, ny }（n = 物の内側へ向く単位法線）。物の中心は原点
// 摩擦円錐のふちの 2 本の力 f = n ± μ t（垂直の成分を 1 にそろえる）→ レンチ w = (fx, fy, τ/ρ)（ρ = 物の大きさの目安）
function coneForces(c, mu) { let tx = -c.ny, ty = c.nx; return [[c.nx + mu * tx, c.ny + mu * ty], [c.nx - mu * tx, c.ny - mu * ty]]; }
function wrenchesOf(cs, mu, rho) {
  let W = [];
  for (let c of cs) for (let f of coneForces(c, mu)) W.push([f[0], f[1], (c.x * f[1] - c.y * f[0]) / rho]);
  return W;
}
function hullFacets(W) {               // 3 次元の点の凸包の「面」を総当たりで探す：3 点を通る平面で、全部の点が片側にあるもの
  let out = [], n = W.length, sc = 1e-9;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let a = W[i], u = [W[j][0] - a[0], W[j][1] - a[1], W[j][2] - a[2]], v = [W[k][0] - a[0], W[k][1] - a[1], W[k][2] - a[2]];
    let nv = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(nv[0], nv[1], nv[2]);
    if (L < 1e-10) continue;
    nv = nv.map((q) => q / L);
    let pos = false, neg = false;
    for (let m = 0; m < n; m++) { let s = nv[0] * (W[m][0] - a[0]) + nv[1] * (W[m][1] - a[1]) + nv[2] * (W[m][2] - a[2]); if (s > sc) pos = true; if (s < -sc) neg = true; }
    let d = nv[0] * a[0] + nv[1] * a[1] + nv[2] * a[2];
    if (!pos) out.push({ n: nv, d, ijk: [i, j, k] });                          // 外向きの法線 n、n·w ≤ d
    if (!neg) out.push({ n: nv.map((q) => -q), d: -d, ijk: [i, j, k] });
  }
  return out;
}
function closureOf(W) {                // フォースクロージャ：原点が凸包の内側にあるか。ε = 原点から凸包のいちばん近い面までの距離（つかみの質）
  let F = hullFacets(W), eps = Infinity, weak = null;
  for (let f of F) if (f.d < eps) { eps = f.d; weak = f; }
  if (!F.length || !(eps > 1e-9)) return { fc: false, eps: 0, weak, facets: F };
  return { fc: true, eps, weak, facets: F };
}
function graspQuality(cs, mu, rho) { return closureOf(wrenchesOf(cs, mu, rho)); }
function pairOK(c1, c2, mu) {           // 2 本指の条件：2 点を結ぶ線が、両方の摩擦円錐の中に入っている
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy); if (L < 1e-9) return false;
  let a1 = Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), a2 = Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1));
  return Math.max(a1, a2) < Math.atan(mu);
}
function pairAngles(c1, c2) {           // 結ぶ線と法線の角（2 つのうち大きいほう、ラジアン）
  let dx = c2.x - c1.x, dy = c2.y - c1.y, L = Math.hypot(dx, dy) || 1e-9;
  return Math.max(Math.acos(clampv((dx * c1.nx + dy * c1.ny) / L, -1, 1)), Math.acos(clampv((-dx * c2.nx - dy * c2.ny) / L, -1, 1)));
}
function contactAt(P, u, ang, cx, cy) {  // 多角形 P（物の座標）を角 ang だけ回して (cx, cy) に置いたときの、ふち u の接触（世界の座標）
  let q = polyPoint(P, u), c = Math.cos(ang), s = Math.sin(ang);
  return { x: cx + c * q.x - s * q.y, y: cy + s * q.x + c * q.y, nx: c * q.nx - s * q.ny, ny: s * q.nx + c * q.ny };
}
function drawCone(sx, sy, c, mu, len, col) { // 画面の (sx, sy) に摩擦円錐（画面の y は下向きなので法線の y を反転）
  let a = Math.atan2(-c.ny, c.nx), h = Math.atan(mu);
  noStroke(); fill(...col, 60); triangle(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h), sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
  stroke(...col); strokeWeight(1.5); line(sx, sy, sx + len * Math.cos(a - h), sy + len * Math.sin(a - h)); line(sx, sy, sx + len * Math.cos(a + h), sy + len * Math.sin(a + h));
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
