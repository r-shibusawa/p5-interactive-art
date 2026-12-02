// ============================================
// 12 手の中で回す ─ 3 本の指で多角形の物を持ち、指を 1 本ずつ持ちかえながら回す（指の持ちかえ、finger gaiting）。平面で、ゆっくり動かす（準静的）おもちゃ版
// ①3 本でつかんだまま物を回す（接触点は物といっしょに動く）→ ②どれかの指が動ける範囲のはしに来たら、その指を離す
// → ③離す前に「残りの 2 本だけでつかめているか」（08 の条件）を確かめる → ④その指を範囲の後ろのほうに置き直す（3 本のつかみの質 ε（09）がいちばん大きい場所）
// スペース 止める ⇔ 動かす / ↑↓ 摩擦係数 μ / ← → 回す速さ / 1〜3 物の形 / R はじめから
// ============================================

const HOMES = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2];   // ★ 3 本の指の根元の向き（物の中心から見た角）
const REACH12 = (55 * Math.PI) / 180;                                 // ★ 指が動ける範囲：根元の向き ±55°
let LIFT_MIN = 0.3, MARGIN12 = 0.05, PLACE_SPAN = 0.6;                              // ★ 離してよい前進の角（rad）、2 本の条件の余裕（rad）
const FCOL12 = [[28, 84, 170], [198, 42, 38], [36, 128, 68]];
let shape12 = 0, poly12 = [], mu12 = 0.8, spd12 = 1, run12 = true, gs = null, log12 = [], minMu12 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { shape12 = 0; mu12 = 0.8; spd12 = 1; run12 = true; makeShape12(); gs = gaitNew(); log12 = []; minMu12 = 0; }
function makeShape12() { poly12 = shape12 === 0 ? regularPoly(6, 1, 0) : shape12 === 1 ? regularPoly(5, 1.05, Math.PI / 2) : regularPoly(8, 1, Math.PI / 8); }
function worldC(st, i) { return contactAt(poly12, st.u[i], st.th, 0, 0); }
function angOf(c) { return Math.atan2(c.y, c.x); }
function offHome(st, i) { return wrapPi(angOf(worldC(st, i)) - HOMES[i]); }       // 根元の向きからのずれ（+ = 回す向きに進んだ）
function uAtWorld(st, a) {                 // 中心から角 a の向きの半直線と、ふちの交点（物の座標の u）
  let dx = Math.cos(a - st.th), dy = Math.sin(a - st.th), P = poly12, per = polyPerim(P), acc = 0;
  for (let i = 0; i < P.length; i++) {
    let p = P[i], q = P[(i + 1) % P.length], ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey), den = dx * ey - dy * ex;
    if (Math.abs(den) > 1e-12) { let t = (dy * p[0] - dx * p[1]) / den, r = (p[0] * ey - p[1] * ex) / den; if (t >= -1e-12 && t <= 1 + 1e-12 && r > 0) return (acc + clampv(t, 0, 1) * L) / per; }
    acc += L;
  }
  return 0;
}
function gaitNew() {                       // はじめ：指 1 は範囲の前のほう、指 2 はまん中、指 3 は後ろのほう（はしに来る時をずらす）
  let st = { th: 0, u: [0, 0, 0], lifted: -1, phase: 'rotate', t: 0, regrasps: 0 };
  let offs = [0.35, 0, -0.35]; for (let i = 0; i < 3; i++) st.u[i] = uAtWorld(st, HOMES[i] + offs[i]);
  return st;
}
function qualityOf(st, mu, skip) { let cs = []; for (let i = 0; i < 3; i++) if (i !== skip) cs.push(worldC(st, i)); return closureOf(wrenchesOf(cs, mu, 1.2)); }
function placeCands(st, i, mu) {           // 置き直す候補：動ける範囲の後ろのほう（後ろのはしから 60%）で、3 本がフォースクロージャになる点
  let out = [];
  for (let k = 0; k <= 12; k++) {
    let u = uAtWorld(st, HOMES[i] - REACH12 + (REACH12 * PLACE_SPAN * k) / 12), keep = st.u[i];
    st.u[i] = u; let q = qualityOf(st, mu, -1); st.u[i] = keep;
    if (q.fc) out.push({ u, eps: q.eps });
  }
  return out;
}
function bestPlace(st, i, mu, look) {      // ★ 候補ごとに、その先を少しだけためしてみる（先読み）。ためすときは「ε 最大」で置く
  let cs = placeCands(st, i, mu); if (!cs.length) return null;
  if (!look) return cs.reduce((b, c) => (c.eps > b.eps ? c : b)).u;
  let best = null, bs = -Infinity;
  for (let c of cs) {
    let t = { th: st.th, u: st.u.slice(), lifted: -1, phase: 'rotate', t: 0, regrasps: 0 }, sc = 0, places = 0; t.u[i] = c.u;
    for (let k = 0; k < 300 && places < 2; k++) { let ev = gaitStep(t, mu, 0.01, false); if (ev.startsWith('fail')) { sc -= 1000; break; } if (ev === 'place') places++; sc += t.phase === 'rotate' ? 1 : 0; }
    sc += 10 * c.eps;
    if (sc > bs + 1e-9) { bs = sc; best = c.u; }
  }
  return best;
}
// ★ 1 コマ進める。戻り値：起きたこと（'' / 'lift' / 'place' / 'fail:…'）
function gaitStep(st, mu, dth, look) {
  if (st.phase === 'rotate') {
    let q = qualityOf(st, mu, -1); if (!q.fc) return 'fail:3 本でつかめていない';
    st.th += dth;
    let pick = -1, far = LIFT_MIN;          // 前に進んだ指のうち、残りの 2 本がしっかりつかめる（余裕つき）指を離す
    for (let i = 0; i < 3; i++) {
      let o = offHome(st, i), rest = [0, 1, 2].filter((j) => j !== i).map((j) => worldC(st, j));
      if (o > far && pairAngles(rest[0], rest[1]) < Math.atan(mu) - MARGIN12) { far = o; pick = i; }
    }
    if (pick >= 0) { st.lifted = pick; st.phase = 'lift'; st.t = 0; return 'reach'; }
    for (let i = 0; i < 3; i++) if (offHome(st, i) > REACH12) return 'fail:指 ' + (i + 1) + ' が動ける範囲のはしに来たが、離せる指がない';
    return '';
  }
  if (st.phase === 'lift') {               // 離す前の確認：残りの 2 本でつかめているか
    let q = qualityOf(st, mu, st.lifted); if (!q.fc) return 'fail:指 ' + (st.lifted + 1) + ' を離すと、残りの 2 本ではつかめない';
    st.phase = 'move'; st.t = 0; return 'lift';
  }
  if (st.phase === 'move') {
    if (++st.t < 20) return '';
    let u = bestPlace(st, st.lifted, mu, look !== false); if (u === null) return 'fail:置き直す場所がない';
    st.u[st.lifted] = u; st.phase = 'rotate'; st.lifted = -1; st.regrasps++; return 'place';
  }
  return '';
}
function neededMu(st, skip) { let lo = 0, hi = 3; for (let k = 0; k < 30; k++) { let m = (lo + hi) / 2; if (qualityOf(st, m, skip).fc) hi = m; else lo = m; } return hi; }   // その時につかむのに要る μ（二分法）

function draw() {
  gymFloor();
  hudTitle('手の中で回す：指を 1 本ずつ持ちかえて、物を回す（指の持ちかえ・準静的なおもちゃ版）', 'スペース 止める ⇔ 動かす　↑↓ 摩擦係数 μ　← → 回す速さ　1〜3 物の形（六角形・五角形・八角形）　R はじめから');
  if (run12 && !gs.fail) for (let k = 0; k < spd12; k++) {
    let ev = gaitStep(gs, mu12, 0.01);
    if (ev === 'lift') minMu12 = Math.max(minMu12, neededMu(gs, gs.lifted));
    if (ev.startsWith('fail')) { gs.fail = ev.slice(5); break; }
    if (ev === 'lift' || ev === 'place') { log12.unshift((ev === 'lift' ? '指 ' + (gs.lifted + 1) + ' を離す（残り 2 本 ✓）' : '置き直した（3 本の ε = ' + fmtN(qualityOf(gs, mu12, -1).eps, 3) + '）')); if (log12.length > 10) log12.pop(); }
  }
  // ---- 物と指
  let ox = 350, oy = 440, sc = 150, X = (x) => ox + x * sc, Y = (y) => oy - y * sc;
  for (let i = 0; i < 3; i++) {             // 指の動ける範囲
    noStroke(); fill(...FCOL12[i], 30); arc(X(0), Y(0), 2 * 1.9 * sc, 2 * 1.9 * sc, -(HOMES[i] + REACH12), -(HOMES[i] - REACH12), PIE);
  }
  stroke(...INK); strokeWeight(2); fill(222, 196, 156); beginShape(); for (let p of poly12) { let c = Math.cos(gs.th), s = Math.sin(gs.th); vertex(X(c * p[0] - s * p[1]), Y(s * p[0] + c * p[1])); } endShape(CLOSE);
  let mk = contactAt(poly12, 0, gs.th, 0, 0); stroke(...LRED); strokeWeight(3); line(X(0), Y(0), X(mk.x * 0.8), Y(mk.y * 0.8));   // 回ったことがわかる印
  for (let i = 0; i < 3; i++) {
    let c = worldC(gs, i), up = gs.lifted === i ? 0.45 : 0, bx = Math.cos(HOMES[i]) * 1.9, by = Math.sin(HOMES[i]) * 1.9;
    let fx = c.x - c.nx * up, fy = c.y - c.ny * up;
    stroke(...FCOL12[i], gs.lifted === i ? 110 : 255); strokeWeight(16); line(X(bx), Y(by), X(fx - c.nx * 0.1), Y(fy - c.ny * 0.1));
    if (gs.lifted !== i) drawCone(X(c.x), Y(c.y), c, mu12, 70, FCOL12[i]);
    noStroke(); fill(...FCOL12[i]); circle(X(fx), Y(fy), 18); note('指 ' + (i + 1), X(bx) + 8, Y(by) - 8, FCOL12[i], 14);
  }
  // ---- 記録
  panelBox(720, 100, 520, 320);
  note('回した角度 ' + fmtN((gs.th * 180) / Math.PI, 0) + '°　持ちかえ ' + gs.regrasps + ' 回　μ = ' + fmtN(mu12, 2), 736, 128, INK, 16);
  note('いま：' + (gs.fail ? '失敗' : gs.phase === 'rotate' ? '3 本で持ったまま回す' : gs.phase === 'lift' ? '指 ' + (gs.lifted + 1) + ' を離す前の確認' : '指 ' + (gs.lifted + 1) + ' を動かして置き直す'), 736, 156, CBLUE, 15);
  let q3 = qualityOf(gs, mu12, gs.lifted);
  note((gs.lifted >= 0 ? '2 本' : '3 本') + 'のつかみ：' + (q3.fc ? 'つかめている ✓（ε = ' + fmtN(q3.eps, 3) + '）' : 'つかめていない ✗'), 736, 184, q3.fc ? CGREEN : LRED, 15);
  note('ここまでの持ちかえで、2 本に必要だった μ の最大 ≈ ' + fmtN(minMu12, 3), 736, 210, DIMC, 13);
  log12.forEach((s, i) => note(s, 736, 240 + i * 17, i ? DIMC : INK, 13));
  if (gs.fail) { noStroke(); fill(...LRED); textSize(18); textAlign(LEFT, BASELINE); text('失敗：' + gs.fail, 720, 460); note('μ を上げて R でやり直そう', 720, 486, LRED, 14); }
  note('色のついた扇形 = 指が動ける範囲。範囲のはしに来た指を持ちかえる', 720, 530, DIMC, 13);
  note('赤い線 = 物についた印（回ったことがわかる）', 720, 552, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run12 = !run12;
  if (key === UP_ARROW) mu12 = Math.min(1.5, Math.round((mu12 + 0.05) * 100) / 100);
  if (key === DOWN_ARROW) mu12 = Math.max(0.1, Math.round((mu12 - 0.05) * 100) / 100);
  if (key === RIGHT_ARROW) spd12 = Math.min(5, spd12 + 1);
  if (key === LEFT_ARROW) spd12 = Math.max(1, spd12 - 1);
  if (['1', '2', '3'].includes(key)) { shape12 = +key - 1; makeShape12(); gs = gaitNew(); log12 = []; minMu12 = 0; }
  if (key === 'r' || key === 'R') { let m = mu12, sh = shape12; restart(); mu12 = m; shape12 = sh; makeShape12(); gs = gaitNew(); }
  return false;
}

// やってみよう
// 1. ↓ で μ を下げていくと、どこで「残りの 2 本ではつかめない」になる？ 右の「必要だった μ」とくらべよう
// 2. 2（五角形）や 3（八角形）では、必要な μ はどう変わる？ 角の数が多いほうが持ちかえやすい？
// 3. ★ REACH12（指が動ける範囲）をせまくすると、持ちかえの回数はどう変わる？
// 4. 指が 4 本なら、1 本離しても 3 本残る。必要な μ はどれくらい下がる？（HOMES に 1 つ足してみよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let keep = [shape12, mu12]; shape12 = 0; makeShape12();
  let st = gaitNew(), allOk = true, lifts = 0, places = 0, steps = 0;
  check('はじめの 3 本のつかみはフォースクロージャ（μ = 0.8）', qualityOf(st, 0.8, -1).fc);
  for (let k = 0; k < 1500 && places < 6; k++) {   // 決まった手順：6 回持ちかえるまで
    let ev = gaitStep(st, 0.8, 0.01); steps++;
    if (ev.startsWith('fail')) allOk = false;
    if (st.phase === 'rotate' && !qualityOf(st, 0.8, -1).fc) allOk = false;
    if (ev === 'lift') { lifts++; if (!qualityOf(st, 0.8, st.lifted).fc) allOk = false; }
    if (ev === 'place') places++;
  }
  check('決まった手順の全部の段で、つかめている（3 本のとき・1 本離した 2 本のとき、μ = 0.8）', allOk && lifts === 6 && places === 6);
  check('6 回持ちかえる間に、物は 1 方向に回り続ける（' + fmtN((st.th * 180) / Math.PI, 0) + '°）', st.th > Math.PI / 2);
  let s2 = gaitNew(), failed = false; for (let k = 0; k < 1500 && !failed; k++) if (gaitStep(s2, 0.2, 0.01).startsWith('fail')) failed = true;
  check('μ = 0.2（すべりやすい）では、どこかで「つかめない」と判定される', failed);
  shape12 = keep[0]; mu12 = keep[1]; makeShape12();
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
