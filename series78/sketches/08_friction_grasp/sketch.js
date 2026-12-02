// ============================================
// 08 つかめる条件 ─ 2 本の指で物をはさむ。指が押せる力は、接触点の「摩擦円錐」（法線から ±arctan μ）の中だけ
// 2 点をはさんだ力は、2 点を結ぶ線にそって向き合う。だから「結ぶ線が両方の摩擦円錐の中に入る」ならつかめる（どの向きに引かれても落ちない）
// 入らないと、どれだけ強く握っても、物は指の間からすべり出る。必要な μ = tan（結ぶ線と法線の角）
// ドラッグ 指（接触点）をふちにそって動かす / ↑↓ 摩擦係数 μ / 1〜4 物の形 / A いちばん良い 2 点をさがす / R はじめから
// 摩擦円錐そのもの（坂の箱、はさむ力と重さ）はシリーズ 73 の 02、腕の運動学はシリーズ 21 へ
// ============================================

const SHAPES08 = ['四角', '三角', '六角形', 'だ円'];   // 1〜4 の形
let shape08 = 0, poly08 = [], mu08 = 0.3, uA = 0.12, uB = 0.64, dragI = -1, slip08 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { shape08 = 0; mu08 = 0.3; uA = 0.12; uB = 0.64; makeShape(); }
function makeShape() {                    // 物の形（中心が原点、反時計回り、大きさ 1 くらい）
  if (shape08 === 0) poly08 = [[-1, -0.7], [1, -0.7], [1, 0.7], [-1, 0.7]];
  else if (shape08 === 1) poly08 = regularPoly(3, 1.1, Math.PI / 2);
  else if (shape08 === 2) poly08 = regularPoly(6, 1, 0);
  else { poly08 = []; for (let i = 0; i < 24; i++) { let a = (2 * Math.PI * i) / 24; poly08.push([1.2 * Math.cos(a), 0.7 * Math.sin(a)]); } }
}
function bestPair(P, mu) {                // 総当たり：ふちを 120 点に分けて、必要な μ（= tan 角）が最小の 2 点
  let best = [0, 0.5], ba = Infinity;
  for (let i = 0; i < 120; i++) for (let j = i + 1; j < 120; j++) { let a = pairAngles(polyPoint(P, (i + 0.5) / 120), polyPoint(P, (j + 0.5) / 120)); if (a < ba - 1e-12) { ba = a; best = [(i + 0.5) / 120, (j + 0.5) / 120]; } }
  return best;
}

function draw() {
  gymFloor();
  hudTitle('つかめる条件：2 点を結ぶ線が、両方の摩擦円錐の中に入っているか', 'ドラッグ 指をふちにそって動かす　↑↓ 摩擦係数 μ　1〜4 物の形　A いちばん良い 2 点をさがす　R はじめから　（摩擦円錐の基本はシリーズ 73 の 02、腕はシリーズ 21）');
  let ox = 360, oy = 400, sc = 190, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  if (dragI >= 0 && mouseIsPressed) { let u = nearestU(poly08, [(mouseX - ox) / sc, (oy - mouseY) / sc]); if (dragI === 0) uA = u; else uB = u; }
  let cA = polyPoint(poly08, uA), cB = polyPoint(poly08, uB), ang = pairAngles(cA, cB), ok = pairOK(cA, cB, mu08), muNeed = Math.tan(Math.min(ang, 1.55));
  slip08 = ok ? Math.max(0, slip08 - 0.05) : Math.min(1, slip08 + 0.01);
  // すべり出す向き：法線からいちばん外れている接触点の、線にそった向き
  let dx = cB.x - cA.x, dy = cB.y - cA.y, L = Math.hypot(dx, dy) || 1, sx = 0, sy = 0;
  if (!ok) { let tA = -cA.ny * dx + cA.nx * dy; sx = -cA.ny * Math.sign(tA || 1) * 0.6; sy = cA.nx * Math.sign(tA || 1) * 0.6; }
  let ex = sx * slip08, ey = sy * slip08;
  // ---- 物と指
  stroke(...INK); strokeWeight(2); fill(222, 196, 156); beginShape(); for (let p of poly08) vertex(X(p[0] + ex), Y(p[1] + ey)); endShape(CLOSE);
  noStroke(); fill(...INK); circle(X(ex), Y(ey), 6);
  for (let [c, col, nm] of [[cA, CBLUE, '指 1'], [cB, LRED, '指 2']]) {
    drawCone(X(c.x), Y(c.y), c, mu08, 120, col);
    stroke(...col); strokeWeight(14); line(X(c.x - c.nx * 0.05), Y(c.y - c.ny * 0.05), X(c.x - c.nx * 0.6), Y(c.y - c.ny * 0.6));
    noStroke(); fill(...col); circle(X(c.x), Y(c.y), 16); note(nm, X(c.x - c.nx * 0.75) + 14, Y(c.y - c.ny * 0.75) + 5, col, 14);
  }
  stroke(...(ok ? CGREEN : LRED)); strokeWeight(2); drawingContext.setLineDash([8, 6]); line(X(cA.x), Y(cA.y), X(cB.x), Y(cB.y)); drawingContext.setLineDash([]);
  noStroke(); fill(...(ok ? CGREEN : LRED)); textSize(22); textAlign(CENTER, BASELINE); text(ok ? 'つかめる' : 'すべり出る', ox, 740);
  // ---- 数字
  panelBox(700, 100, 540, 170);
  note('物の形：' + SHAPES08[shape08] + '　摩擦係数 μ = ' + fmtN(mu08, 2) + '（円錐の半分の角 ' + fmtN((Math.atan(mu08) * 180) / Math.PI, 1) + '°）', 716, 128, INK, 15);
  note('結ぶ線と法線の角（大きいほう）= ' + fmtN((ang * 180) / Math.PI, 1) + '°', 716, 156, ok ? CGREEN : LRED, 15);
  note('この 2 点に必要な μ = tan(角) = ' + (ang > 1.55 ? '∞（向き合っていない）' : fmtN(muNeed, 3)), 716, 184, INK, 15);
  note(ok ? '角 < arctan μ → 線が両方の円錐に入る → どの向きに引かれても落ちない' : '角 ≥ arctan μ → 指の力が線にそえず、物はすべる', 716, 212, ok ? CGREEN : LRED, 13);
  note('（握る力を強くしても、この条件は変わらない）', 716, 236, DIMC, 13);
  // ---- グラフ：指 1 を固定して、指 2 をふちの全部の位置に動かしたときの必要な μ
  let g = { x: 740, y: 330, w: 480, h: 300, x0: 0, x1: 1, y0: 0, y1: 1.5 }, req = [], xs = [];
  for (let i = 0; i <= 200; i++) { let u = i / 200, a = pairAngles(cA, polyPoint(poly08, u)); req.push(a > 1.55 ? 2 : Math.tan(a)); xs.push(u); }
  plotAxes(g, '指 2 の位置（ふちを 1 周 = 0〜1）', '指 1 をいまの位置にしたとき、必要な μ', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1, 1.5]);
  noStroke(); fill(...CGREEN, 40); rect(g.x, gY(g, mu08), g.w, gY(g, 0) - gY(g, mu08));
  drawCurve(g, req, CBLUE, 2, xs);
  stroke(...LRED); strokeWeight(1); line(g.x, gY(g, mu08), g.x + g.w, gY(g, mu08)); line(gX(g, uB), g.y, gX(g, uB), g.y + g.h);
  note('緑の帯 = 今の μ でつかめる位置。赤い縦線 = いまの指 2', 740, 680, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let ox = 360, oy = 400, sc = 190, d = (u) => { let c = polyPoint(poly08, u); return Math.hypot(ox + c.x * sc - mouseX, oy - c.y * sc - mouseY); };
  dragI = d(uA) < 40 ? 0 : d(uB) < 40 ? 1 : -1;
}
function mouseReleased() { dragI = -1; }
function keyPressed() {
  if (key === UP_ARROW) mu08 = Math.min(1.5, Math.round((mu08 + 0.05) * 100) / 100);
  if (key === DOWN_ARROW) mu08 = Math.max(0, Math.round((mu08 - 0.05) * 100) / 100);
  if (['1', '2', '3', '4'].includes(key)) { shape08 = +key - 1; makeShape(); }
  if (key === 'a' || key === 'A') { let b = bestPair(poly08, mu08); uA = b[0]; uB = b[1]; }
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 四角の向かい合う辺のまん中をはさむと、必要な μ は 0。少しずらすと？ μ = 0（つるつる）でもつかめる？
// 2. 2（三角）では、向かい合う平行な辺がない。どこをはさむといちばん小さい μ ですむ？（A でさがす）
// 3. 4（だ円）の長いほうの端どうし・短いほうの端どうしは、どちらもつかめる。ずらしたときに強いのは？
// 4. 3 本以上の指で、回す力（モーメント）にも耐えるかは 09 で調べる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sq = regularPoly(4, 1, Math.PI / 4), a = contactAt(sq, 0.125, 0, 0, 0), b = contactAt(sq, 0.68, 0, 0, 0), need = Math.tan(pairAngles(a, b));
  check('向かい合う辺の 2 点：必要な μ（' + fmtN(need, 3) + '）より大きい μ = 0.3 ならつかめ、小さい μ = 0.15 ならすべる', pairOK(a, b, 0.3) && !pairOK(a, b, 0.15));
  check('しきいの μ = tan(角) のすぐ上（×1.01）でつかめ、すぐ下（×0.99）ですべる', pairOK(a, b, need * 1.01) && !pairOK(a, b, need * 0.99));
  let c = { x: 0, y: 0, nx: 0.6, ny: 0.8 }, f = coneForces(c, 0.4);
  check('摩擦円錐のふちの力は、法線から arctan μ の角（誤差 < 1e-12）', f.every((q) => near(Math.acos((q[0] * 0.6 + q[1] * 0.8) / Math.hypot(q[0], q[1])), Math.atan(0.4), 1e-12)));
  seedRng(8); let agree = 0, n = 0;
  for (let k = 0; k < 200; k++) {
    let P = regularPoly(3 + rndInt(4), 1, rnd()), p = contactAt(P, rnd(), 0, 0, 0), q = contactAt(P, rnd(), 0, 0, 0), mu = rnd();
    if (Math.abs(pairAngles(p, q) - Math.atan(mu)) < 0.02) continue;   // しきいのすぐそばは数えない
    n++; if (pairOK(p, q, mu) === graspQuality([p, q], mu, 1).fc) agree++;
  }
  check('2 本指の条件 = レンチの凸包が原点をふくむか（09 のフォースクロージャ）。ランダムな ' + n + ' 組で全部一致', n > 100 && agree === n);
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
