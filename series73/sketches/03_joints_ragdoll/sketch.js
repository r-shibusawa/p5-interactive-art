// ============================================
// 03 関節でつなぐ ─ 回転関節 =「2 つの物の決まった点を、いつも同じ場所に保つ」という約束（制約）
// 約束を守る撃力を、接触と同じようにくり返し計算して求める。反復回数が少ないと約束が守りきれず、関節が伸びる
// 1 振り子の鎖 / 2 2 本足の人形（ラグドール）/ 3 モータつきの腕（マウスの位置へ）
// ← → 反復回数 / ↑↓ モータの最大トルク（3）/ クリック 近くの物をつつく / スペース 止める / R やり直し
// 腕の逆運動学（IK）はシリーズ 21 の 01 へ
// ============================================

const ITER_LIST = [1, 2, 4, 8, 16, 32];  // ★ えらべる反復回数
let space, scene = 1, iterIdx = 2, running = true, errHist = [], vw, arm = null, maxTorque = 60;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  build();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function build() {
  space = newSpace(); space.iters = ITER_LIST[iterIdx]; errHist = []; arm = null;
  let gnd = makeWall(0, -0.5, 5, 0.5); gnd.col = DIMC; space.items.push(gnd);
  if (scene === 1) makeChain(space, 8, -0.5, 3.6, 0.14, 1, 3).vx = 3;
  else if (scene === 2) { for (let i = 0; i < 3; i++) { let st = makeWall(1.2 + i * 0.7, 0.25 + i * 0.25, 0.35, 0.25 + i * 0.25); st.col = DIMC; space.items.push(st); } makeDoll(space, 0.4, 3.0); }
  else arm = makeArm(space, 0, 1.2);
}
function makeChain(sp, n, x0, y0, hl, grp, bobM) {   // ★ 長さ 2·hl の棒 n 本を下へつなぎ、上のはしを空間に固定。先に重り bobM [kg]
  let prev = null;
  for (let i = 0; i < n; i++) { let l = makeBlock(x0, y0 - hl - 2 * hl * i, 0.03, hl, 20); l.grp = grp; l.col = SKY; sp.items.push(l); addHinge(sp, l, prev, x0, y0 - 2 * hl * i); prev = l; }
  let yb = y0 - 2 * hl * n, bob = makeBall(x0, yb - 0.15, 0.15, 1); setMass(bob, bobM); bob.grp = grp; bob.col = YEL; sp.items.push(bob); addHinge(sp, bob, prev, x0, yb);
  return bob;
}
function makeDoll(sp, x, y) {            // ★ 胴・頭・腕 2 × 2・足 2 × 2 を関節でつなぐ（曲がる範囲の制限はなし）
  let part = (px, py, hw, hh, col) => { let b = makeBlock(x + px, y + py, hw, hh, 1); b.grp = 7; b.col = col; sp.items.push(b); return b; };
  let torso = part(0, 0, 0.14, 0.3, YEL), head = makeBall(x, y + 0.45, 0.13, 1); head.grp = 7; head.col = YEL; sp.items.push(head);
  addHinge(sp, head, torso, x, y + 0.32);
  for (let sd of [-1, 1]) {
    let ua = part(sd * 0.2, 0.12, 0.05, 0.16, SKY), la = part(sd * 0.2, -0.22, 0.045, 0.15, SKY);
    addHinge(sp, ua, torso, x + sd * 0.2, y + 0.27); addHinge(sp, la, ua, x + sd * 0.2, y - 0.06);
    let th = part(sd * 0.08, -0.5, 0.06, 0.2, CORAL), sh = part(sd * 0.08, -0.9, 0.055, 0.19, CORAL);
    addHinge(sp, th, torso, x + sd * 0.08, y - 0.3); addHinge(sp, sh, th, x + sd * 0.08, y - 0.7);
  }
  torso.w = 1.5; torso.vx = 0.6;
}
function makeArm(sp, bx, by) {           // ★ 2 リンクの腕。根元とひじにモータ
  let L1 = 1.0, L2 = 0.8, a = makeBlock(bx + L1 / 2, by, L1 / 2, 0.06, 1), b = makeBlock(bx + L1 + L2 / 2, by, L2 / 2, 0.05, 1); a.grp = b.grp = 3; a.col = SKY; b.col = YEL;
  sp.items.push(a, b);
  let j1 = addHinge(sp, a, null, bx, by), j2 = addHinge(sp, b, a, bx + L1, by); j1.motor = j2.motor = true;
  return { a, b, j1, j2, L1, L2, bx, by, tx: bx + 1, ty: by + 1 };
}
function wrapPi(v) { return v - 2 * Math.PI * Math.floor((v + Math.PI) / (2 * Math.PI)); }
function driveArm(am) {                  // マウスの位置を逆運動学で角度にして、モータの目標速度を決める
  let dx = am.tx - am.bx, dy = am.ty - am.by, d = clampv(Math.hypot(dx, dy), 0.25, am.L1 + am.L2 - 1e-3);
  let c2 = clampv((d * d - am.L1 ** 2 - am.L2 ** 2) / (2 * am.L1 * am.L2), -1, 1), q2 = Math.acos(c2), q1 = Math.atan2(dy, dx) - Math.atan2(am.L2 * Math.sin(q2), am.L1 + am.L2 * Math.cos(q2));
  let e1 = wrapPi(q1 - am.a.a), e2 = wrapPi(q2 - (am.b.a - am.a.a));
  am.j1.speed = -clampv(6 * e1, -6, 6); am.j2.speed = clampv(6 * e2, -6, 6);   // 根元の関節は「空間 − 腕」の向きなので符号が逆
  am.j1.maxT = am.j2.maxT = maxTorque;
}

function draw() {
  blueprint();
  vw = { ox: width * 0.4, oy: height - 70, s: Math.min(120, (height - 170) / 4.2) };
  hudTitle('関節でつなぐ：「同じ場所に保つ」約束をくり返し解く', '1 振り子の鎖　2 人形　3 モータつきの腕（マウスの位置へ）　← → 反復回数　↑↓ モータの最大トルク（3）　クリック つつく　スペース 止める　R やり直し');
  if (arm) { arm.tx = (mouseX - vw.ox) / vw.s; arm.ty = (vw.oy - mouseY) / vw.s; driveArm(arm); }
  if (running) for (let k = 0; k < 2; k++) { physStep(space, 1 / 120); errHist.push(jointError(space) * 1000); if (errHist.length > 600) errHist.shift(); }
  for (let b of space.items) drawItem(vw, b);
  for (let jn of space.links) { let p = toWorld(jn.A, jn.lax, jn.lay), q = toWorld(jn.B, jn.lbx, jn.lby); noStroke(); fill(...MINT); circle(scrX(vw, p[0]), scrY(vw, p[1]), 8); stroke(...CORAL); strokeWeight(2); line(scrX(vw, p[0]), scrY(vw, p[1]), scrX(vw, q[0]), scrY(vw, q[1])); }
  if (arm) { noFill(); stroke(...MINT); strokeWeight(1); circle(scrX(vw, arm.tx), scrY(vw, arm.ty), 18); }
  // ---- 右のパネル
  let rx = width - 340, e = errHist.length ? errHist[errHist.length - 1] : 0, mx = Math.max(1, ...errHist);
  panelBox(rx - 16, 100, 330, 220);
  note('反復回数 = ' + space.iters + ' 回（← →）', rx, 128, INK, 16);
  note('関節の数 ' + space.links.length + '　物の数 ' + space.items.filter(isDyn).length, rx, 154, DIMC, 13);
  note('いちばん大きい関節のずれ ' + fmtN(e, 1) + ' mm', rx, 182, e > 10 ? CORAL : MINT, 16);
  note('（赤い線 = 関節の 2 つの点のずれ）', rx, 204, CORAL, 12);
  if (arm) note('モータの最大トルク ' + maxTorque + ' N·m（↑↓）', rx, 236, YEL, 14);
  else note('反復を減らすと、約束が守りきれずに伸びる', rx, 236, DIMC, 13);
  note('関節 1 つ：A の点と B の点のずれを', rx, 270, DIMC, 12); note('なくす撃力（2 × 2 の連立方程式）を加える', rx, 290, DIMC, 12);
  let g = { x: rx, y: 370, w: 290, h: 150, x0: 0, x1: 600, y0: 0, y1: Math.max(5, Math.ceil(mx / 5) * 5) };
  plotAxes(g, '最近のステップ', '関節のずれ [mm]', [0, 600], [0, g.y1]);
  drawCurve(g, errHist, CORAL, 1.5);
  if (scene === 2) note('人形の関節には曲がる範囲の制限がない（簡単のため）', rx, 580, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  if (arm || !vw || mouseX > width - 360) return;
  let x = (mouseX - vw.ox) / vw.s, y = (vw.oy - mouseY) / vw.s, best = null, bd = 1.2;
  for (let b of space.items) if (isDyn(b)) { let d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } }
  if (best) { best.vx = clampv(best.vx + 3 * Math.sign(best.x - x || 1), -8, 8); best.vy = clampv(best.vy + 4, -8, 8); }
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { scene = +key; build(); }
  if (key === RIGHT_ARROW) iterIdx = Math.min(ITER_LIST.length - 1, iterIdx + 1);
  if (key === LEFT_ARROW) iterIdx = Math.max(0, iterIdx - 1);
  space.iters = ITER_LIST[iterIdx];
  if (key === UP_ARROW) maxTorque = Math.min(200, maxTorque + 10);
  if (key === DOWN_ARROW) maxTorque = Math.max(10, maxTorque - 10);
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') build();
  return false;
}

// やってみよう
// 1. 鎖で反復回数を 1 にすると、関節のずれは何 mm になる？ 32 にすると？
// 2. 人形を階段から落としてみよう（2）。関節の制限がないと、どこが不自然？
// 3. 腕（3）でトルクを 10 まで下げると、重さに負けて目標に届かない。何 N·m あれば届く？
// 4. 鎖の先の重り（makeChain の bobM）を 3 から 30 kg にすると、同じ反復回数でもずれは大きくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let chainErr = (it) => { let sp = newSpace({ iters: it }), bob = makeChain(sp, 8, 0, 3, 0.125, 1, 3), sum = 0; bob.vx = 3; for (let k = 0; k < 120; k++) { physStep(sp, 1 / 60); sum += jointError(sp); } return sum / 120; };
  let e2 = chainErr(2), e16 = chainErr(16);
  check('反復を増やすと関節のずれが小さくなる（平均：2 回 > 4 × 16 回）', e2 > 4 * e16 && e16 > 0);
  let sp = newSpace({ iters: 20 }); makeChain(sp, 6, 0, 3, 0.25, 1, 0.5);
  for (let k = 0; k < 200; k++) physStep(sp, 1 / 60);
  check('まっすぐ下がった鎖：関節のずれ < 1 mm', jointError(sp) < 1e-3);
  let ke = (s) => { let e = 0; for (let b of s.items) if (isDyn(b)) e += 0.5 * b.m * (b.vx ** 2 + b.vy ** 2) + (b.invI > 0 ? (0.5 * b.w ** 2) / b.invI : 0) + 9.8 * b.m * b.y; return e; };
  let s2 = newSpace({ iters: 20 }); makeChain(s2, 4, 0, 3, 0.25, 1, 1).vx = 2; let en0 = ke(s2); for (let k = 0; k < 120; k++) physStep(s2, 1 / 120);
  check('ふれる鎖のエネルギーは増えない（増えても 1% 以内）', ke(s2) <= en0 + 0.01 * Math.abs(en0));
  let s3 = newSpace({ gy: 0 }), lk = makeBlock(0.5, 0, 0.5, 0.05, 1); s3.items.push(lk); let jm = addHinge(s3, lk, null, 0, 0); jm.motor = true; jm.speed = 2; jm.maxT = 1000;
  for (let k = 0; k < 30; k++) physStep(s3, 1 / 60);
  check('モータ：相対角速度が目標の 2 rad/s になる', near(jm.B.w - lk.w, 2, 1e-3));
  jm.maxT = 0.05; jm.speed = -5; let okT = true; for (let k = 0; k < 30; k++) { physStep(s3, 1 / 60); if (Math.abs(jm.Pm) > 0.05 / 60 + 1e-12) okT = false; }
  check('モータのトルクは maxT をこえない', okT);
  let s4 = newSpace(); s4.items.push(makeWall(0, -0.5, 5, 0.5)); makeDoll(s4, 0, 2.5); for (let k = 0; k < 300; k++) physStep(s4, 1 / 60);
  check('人形：300 ステップ後も数が有限で、関節のずれ < 5 cm', s4.items.every((b) => isFinite(b.x + b.y + b.a)) && jointError(s4) < 0.05 && s4.links.length === 9);
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 小さな 2D 剛体エンジン（単位は m・kg・秒、y は上向き）
// 1 ステップ：力を集める → 速度を更新 → ぶつかりを見つける → 撃力をくり返し解く（逐次撃力法）→ 位置を更新（半陰的オイラー法）
// 物体 b = { kind: 0 円 / 1 箱, x, y, a（角度）, vx, vy, w（角速度）, invMx, invMy（1/質量）, invI（1/慣性モーメント）, e（反発係数）, mu（静止摩擦）, muK（動摩擦） }
let itemCount = 0;
function newItem(kind, x, y, m, I) {
  let st = m > 0;
  return { id: itemCount++, kind, x, y, a: 0, vx: 0, vy: 0, w: 0, r: 0, hw: 0, hh: 0, m, invMx: st ? 1 / m : 0, invMy: st ? 1 / m : 0, invI: st && I > 0 ? 1 / I : 0,
    e: 0.2, mu: 0.6, muK: 0.6, gs: 1, fx: 0, fy: 0, tq: 0, grp: 0, col: null };   // grp が同じ 0 以外の物どうしはぶつからない
}
function makeBall(x, y, r, dens) { let m = dens * Math.PI * r * r, b = newItem(0, x, y, m, 0.5 * m * r * r); b.r = r; return b; }
function makeBlock(x, y, hw, hh, dens, a) { let m = dens * 4 * hw * hh, b = newItem(1, x, y, m, (m * (hw * hw + hh * hh)) / 3); b.hw = hw; b.hh = hh; b.a = a || 0; return b; }
function makeWall(x, y, hw, hh, a) { let b = newItem(1, x, y, 0, 0); b.hw = hw; b.hh = hh; b.a = a || 0; return b; }   // 動かない箱（地面・坂）
function setMass(b, m) { let k = m / b.m; b.m = m; b.invMx = b.invMy = 1 / m; b.invI = b.invI / k; }
function newSpace(opt) {               // ★ シミュレータの設定：iters = 反復回数、beta = めり込み補正の強さ、slop = 許すめり込み
  return Object.assign({ items: [], links: [], gx: 0, gy: -9.8, iters: 10, beta: 0.2, slop: 0.005, posFix: true, warm: true,
    restThresh: 0.5, slideThresh: 0.02, contacts: [], cache: new Map(), hits: [], time: 0 }, opt || {});
}
function isDyn(b) { return b.invMx > 0 || b.invMy > 0 || b.invI > 0; }
// ---- ぶつかりを見つける。接触 c = { A, B, nx, ny（A → B の向き）, px, py（接触点）, pen（めり込み）, key }
function collideCC(A, B, out) {
  let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), rr = A.r + B.r;
  if (d >= rr) return;
  let nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1, pen = rr - d;
  out.push({ A, B, nx, ny, px: A.x + nx * (A.r - pen / 2), py: A.y + ny * (A.r - pen / 2), pen, key: A.id + '_' + B.id });
}
function collideBC(Bx, C, flip, out) {  // 箱 Bx と円 C（法線は箱 → 円。flip なら円 → 箱の順で記録）
  let c = Math.cos(Bx.a), s = Math.sin(Bx.a), dx = C.x - Bx.x, dy = C.y - Bx.y, lx = c * dx + s * dy, ly = -s * dx + c * dy;
  let qx = clampv(lx, -Bx.hw, Bx.hw), qy = clampv(ly, -Bx.hh, Bx.hh), nlx, nly, pen;
  if (qx === lx && qy === ly) {          // 中心が箱の中：近い面から押し出す
    let px = Bx.hw - Math.abs(lx), py = Bx.hh - Math.abs(ly);
    if (px < py) { nlx = lx < 0 ? -1 : 1; nly = 0; pen = px + C.r; qx = nlx * Bx.hw; } else { nlx = 0; nly = ly < 0 ? -1 : 1; pen = py + C.r; qy = nly * Bx.hh; }
  } else {
    let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
    if (d >= C.r) return;
    nlx = ex / d; nly = ey / d; pen = C.r - d;
  }
  let nx = c * nlx - s * nly, ny = s * nlx + c * nly, px = Bx.x + c * qx - s * qy, py = Bx.y + s * qx + c * qy;
  if (flip) out.push({ A: C, B: Bx, nx: -nx, ny: -ny, px, py, pen, key: C.id + '_' + Bx.id });
  else out.push({ A: Bx, B: C, nx, ny, px, py, pen, key: Bx.id + '_' + C.id });
}
function collideBB(A, B, out) {         // 箱どうし：分離軸（4 本）でめり込みの一番小さい軸 → 基準の面に相手の面を切り取って最大 2 点
  let ax = [[Math.cos(A.a), Math.sin(A.a)], [-Math.sin(A.a), Math.cos(A.a)]], bx = [[Math.cos(B.a), Math.sin(B.a)], [-Math.sin(B.a), Math.cos(B.a)]];
  let ea = [A.hw, A.hh], eb = [B.hw, B.hh], dx = B.x - A.x, dy = B.y - A.y, best = null;
  for (let k = 0; k < 4; k++) {
    let u = k < 2 ? ax[k] : bx[k - 2];
    let ra = ea[0] * Math.abs(u[0] * ax[0][0] + u[1] * ax[0][1]) + ea[1] * Math.abs(u[0] * ax[1][0] + u[1] * ax[1][1]);
    let rb = eb[0] * Math.abs(u[0] * bx[0][0] + u[1] * bx[0][1]) + eb[1] * Math.abs(u[0] * bx[1][0] + u[1] * bx[1][1]);
    let dd = dx * u[0] + dy * u[1], pen = ra + rb - Math.abs(dd);
    if (pen <= 0) return;
    let score = k < 2 ? pen : pen * 1.05 + 0.0005;          // A の面を少しひいきにする（向きがちらつかない）
    if (!best || score < best.score) best = { k, u, dd, score };
  }
  let refA = best.k < 2, R = refA ? A : B, I = refA ? B : A, ra2 = refA ? ax : bx, ia = refA ? bx : ax, er = refA ? ea : eb, ei = refA ? eb : ea;
  let kk = best.k % 2, sg = (best.dd >= 0 ? 1 : -1) * (refA ? 1 : -1), nRx = best.u[0] * sg, nRy = best.u[1] * sg;   // 基準の箱 R → 相手 I の向き
  let tx = ra2[1 - kk][0], ty = ra2[1 - kk][1], eN = er[kk], eT = er[1 - kk];
  let jBest = 0, sBest = 0, dMin = Infinity;                 // 相手の面のうち、いちばん向かい合う面
  for (let j = 0; j < 2; j++) for (let sj of [-1, 1]) { let d = sj * (ia[j][0] * nRx + ia[j][1] * nRy); if (d < dMin) { dMin = d; jBest = j; sBest = sj; } }
  let fcx = I.x + sBest * ei[jBest] * ia[jBest][0], fcy = I.y + sBest * ei[jBest] * ia[jBest][1], o = 1 - jBest;
  let v = [[fcx + ei[o] * ia[o][0], fcy + ei[o] * ia[o][1]], [fcx - ei[o] * ia[o][0], fcy - ei[o] * ia[o][1]]];
  let s0 = (v[0][0] - R.x) * tx + (v[0][1] - R.y) * ty, s1 = (v[1][0] - R.x) * tx + (v[1][1] - R.y) * ty;
  for (let q = 0; q < 2; q++) {
    let s = q === 0 ? s0 : s1, so = q === 0 ? s1 : s0, p = v[q], po = v[1 - q];
    if (s < -eT || s > eT) {               // 基準の面の外 → 面のはしまで切り取る
      let lim = s < -eT ? -eT : eT; if ((so - lim) * (s - lim) > 0 || so === s) continue;
      let f = (lim - s) / (so - s); p = [p[0] + (po[0] - p[0]) * f, p[1] + (po[1] - p[1]) * f];
    }
    let sep = (p[0] - R.x) * nRx + (p[1] - R.y) * nRy - eN;
    if (sep >= 0) continue;
    out.push({ A, B, nx: refA ? nRx : -nRx, ny: refA ? nRy : -nRy, px: p[0], py: p[1], pen: -sep, key: A.id + '_' + B.id + '_' + best.k + jBest + sBest + q });
  }
}
function collidePair(A, B, out) {
  if (A.kind === 0 && B.kind === 0) collideCC(A, B, out);
  else if (A.kind === 1 && B.kind === 0) collideBC(A, B, false, out);
  else if (A.kind === 0 && B.kind === 1) collideBC(B, A, true, out);
  else collideBB(A, B, out);
}
function reachOf(b) { return b.kind === 0 ? b.r : Math.hypot(b.hw, b.hh); }
function relVel(c) {                    // 接触点での相対速度（B − A）
  let A = c.A, B = c.B;
  return [B.vx - B.w * c.rby - A.vx + A.w * c.ray, B.vy + B.w * c.rbx - A.vy - A.w * c.rax];
}
function pushPair(A, B, rax, ray, rbx, rby, px, py) {   // 撃力 (px, py) を B に、−(px, py) を A に
  A.vx -= px * A.invMx; A.vy -= py * A.invMy; A.w -= A.invI * (rax * py - ray * px);
  B.vx += px * B.invMx; B.vy += py * B.invMy; B.w += B.invI * (rbx * py - rby * px);
}
function prepContact(sp, c, dt) {
  let A = c.A, B = c.B, nx = c.nx, ny = c.ny, tx = -ny, ty = nx;
  c.rax = c.px - A.x; c.ray = c.py - A.y; c.rbx = c.px - B.x; c.rby = c.py - B.y;
  let rnA = c.rax * ny - c.ray * nx, rnB = c.rbx * ny - c.rby * nx, rtA = c.rax * ty - c.ray * tx, rtB = c.rbx * ty - c.rby * tx;
  let kn = (A.invMx + B.invMx) * nx * nx + (A.invMy + B.invMy) * ny * ny + A.invI * rnA * rnA + B.invI * rnB * rnB;
  let kt = (A.invMx + B.invMx) * tx * tx + (A.invMy + B.invMy) * ty * ty + A.invI * rtA * rtA + B.invI * rtB * rtB;
  c.mn = kn > 1e-12 ? 1 / kn : 0; c.mt = kt > 1e-12 ? 1 / kt : 0;
  let rv = relVel(c), vn = rv[0] * nx + rv[1] * ny, vt = rv[0] * tx + rv[1] * ty;
  let prev = sp.cache.get(c.key);         // すべっていたか：前のステップの終わりの速さで決める（新しい接触は重力の 1 歩分を引いて）
  c.vn0 = vn; c.sliding = prev ? prev[2] : Math.abs(vt) > sp.slideThresh + Math.hypot(sp.gx, sp.gy) * dt;
  c.mu = c.sliding ? Math.sqrt(A.muK * B.muK) : Math.sqrt(A.mu * B.mu);       // ★ すべっていれば動摩擦、止まっていれば静止摩擦
  c.bias = vn < -sp.restThresh ? -Math.max(A.e, B.e) * vn : 0;                // ★ 反発：はね返った後の速さ = −e × 前の速さ
  if (sp.posFix) c.bias = Math.max(c.bias, (sp.beta / dt) * Math.max(0, c.pen - sp.slop));   // ★ めり込みの補正（バウムガルテ）
  let old = sp.warm ? prev : null;
  c.fresh = !prev; c.Pn = old ? old[0] : 0; c.Pt = old ? old[1] : 0;
}
function warmContact(c) {               // 前のステップの撃力から始める（ウォームスタート）。反発の計算が終わってから全部まとめて
  if (c.Pn || c.Pt) pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, c.Pn * c.nx - c.Pt * c.ny, c.Pn * c.ny + c.Pt * c.nx);
}
function solveContact(c) {
  let nx = c.nx, ny = c.ny, tx = -ny, ty = nx, rv = relVel(c);
  let vn = rv[0] * nx + rv[1] * ny, p0 = c.Pn;
  c.Pn = Math.max(0, p0 + c.mn * (c.bias - vn));                             // 押すだけ（引っぱらない）
  let dn = c.Pn - p0; pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, dn * nx, dn * ny);
  rv = relVel(c); let vt = rv[0] * tx + rv[1] * ty, t0 = c.Pt, lim = c.mu * c.Pn;
  c.Pt = clampv(t0 - c.mt * vt, -lim, lim);                                  // ★ 摩擦円錐：|接線の撃力| ≤ μ × 垂直の撃力
  let dt2 = c.Pt - t0; pushPair(c.A, c.B, c.rax, c.ray, c.rbx, c.rby, dt2 * tx, dt2 * ty);
}
// ---- 回転関節：A の点 (lax, lay) と B の点 (lbx, lby) を同じ場所に保つ。B = null なら空間に固定（pin）
function addHinge(sp, A, B, wx, wy) {   // 世界の点 (wx, wy) で A と B をつなぐ
  let pin = B || newItem(1, wx, wy, 0, 0);
  let la = toLocal(A, wx, wy), lb = toLocal(pin, wx, wy);
  let jn = { A, B: pin, lax: la[0], lay: la[1], lbx: lb[0], lby: lb[1], Px: 0, Py: 0, motor: false, speed: 0, maxT: 0, Pm: 0, err: 0 };
  sp.links.push(jn); return jn;
}
function toLocal(b, wx, wy) { let c = Math.cos(b.a), s = Math.sin(b.a), dx = wx - b.x, dy = wy - b.y; return [c * dx + s * dy, -s * dx + c * dy]; }
function toWorld(b, lx, ly) { let c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + c * lx - s * ly, b.y + s * lx + c * ly]; }
function prepJoint(sp, jn, dt) {
  let A = jn.A, B = jn.B, ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a);
  jn.rax = ca * jn.lax - sa * jn.lay; jn.ray = sa * jn.lax + ca * jn.lay; jn.rbx = cb * jn.lbx - sb * jn.lby; jn.rby = sb * jn.lbx + cb * jn.lby;
  let k11 = A.invMx + B.invMx + A.invI * jn.ray * jn.ray + B.invI * jn.rby * jn.rby, k22 = A.invMy + B.invMy + A.invI * jn.rax * jn.rax + B.invI * jn.rbx * jn.rbx;
  let k12 = -A.invI * jn.rax * jn.ray - B.invI * jn.rbx * jn.rby, det = k11 * k22 - k12 * k12;
  jn.m11 = det > 1e-12 ? k22 / det : 0; jn.m22 = det > 1e-12 ? k11 / det : 0; jn.m12 = det > 1e-12 ? -k12 / det : 0;
  let ex = B.x + jn.rbx - A.x - jn.rax, ey = B.y + jn.rby - A.y - jn.ray;
  jn.err = Math.hypot(ex, ey); jn.bx = (-sp.beta / dt) * ex; jn.by = (-sp.beta / dt) * ey;
  let iw = A.invI + B.invI; jn.mm = iw > 0 ? 1 / iw : 0;
  if (!sp.warm) { jn.Px = jn.Py = jn.Pm = 0; }
  if (!jn.motor) jn.Pm = 0;
  pushPair(A, B, jn.rax, jn.ray, jn.rbx, jn.rby, jn.Px, jn.Py); A.w -= A.invI * jn.Pm; B.w += B.invI * jn.Pm;
}
function solveJoint(jn, dt) {
  let A = jn.A, B = jn.B;
  if (jn.motor) {                        // ★ モータ：相対角速度を speed に近づける（トルクは maxT まで）
    let p0 = jn.Pm, lim = jn.maxT * dt; jn.Pm = clampv(p0 - jn.mm * (B.w - A.w - jn.speed), -lim, lim);
    let d = jn.Pm - p0; A.w -= A.invI * d; B.w += B.invI * d;
  }
  let vx = B.vx - B.w * jn.rby - A.vx + A.w * jn.ray, vy = B.vy + B.w * jn.rbx - A.vy - A.w * jn.rax;
  let ux = jn.bx - vx, uy = jn.by - vy, px = jn.m11 * ux + jn.m12 * uy, py = jn.m12 * ux + jn.m22 * uy;
  jn.Px += px; jn.Py += py; pushPair(A, B, jn.rax, jn.ray, jn.rbx, jn.rby, px, py);
}
function jointError(sp) { let e = 0; for (let jn of sp.links) { let a = toWorld(jn.A, jn.lax, jn.lay), b = toWorld(jn.B, jn.lbx, jn.lby); e = Math.max(e, Math.hypot(a[0] - b[0], a[1] - b[1])); } return e; }
function physStep(sp, dt) {             // ★ シミュレータの 1 ステップ（固定の時間刻み dt）
  let its = sp.items, cs = [];
  for (let b of its) if (isDyn(b)) {      // ① 力を集めて速度を更新
    b.vx += dt * (sp.gx * b.gs + b.fx * b.invMx); b.vy += dt * (sp.gy * b.gs + b.fy * b.invMy); b.w += dt * b.tq * b.invI;
  }
  for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) {   // ② ぶつかりを見つける
    let A = its[i], B = its[j];
    if ((!isDyn(A) && !isDyn(B)) || (A.grp && A.grp === B.grp)) continue;
    let rr = reachOf(A) + reachOf(B); if (Math.abs(A.x - B.x) > rr || Math.abs(A.y - B.y) > rr) continue;
    collidePair(A, B, cs);
  }
  for (let c of cs) prepContact(sp, c, dt);
  for (let c of cs) warmContact(c);
  for (let jn of sp.links) prepJoint(sp, jn, dt);
  for (let k = 0; k < sp.iters; k++) {    // ③ 撃力をくり返し解く（関節 → 接触）
    for (let jn of sp.links) solveJoint(jn, dt);
    for (let c of cs) solveContact(c);
  }
  for (let b of its) if (isDyn(b)) {      // ④ 新しい速度で位置を更新（半陰的オイラー法）。暴れないように上限
    b.vx = safeNum(b.vx, 60); b.vy = safeNum(b.vy, 60); b.w = safeNum(b.w, 120);
    b.x = safeNum(b.x + dt * b.vx, 1000); b.y = safeNum(b.y + dt * b.vy, 1000); b.a = safeNum(b.a + dt * b.w, 1e6);
  }
  let cache = new Map(); sp.hits = [];
  for (let c of cs) { let rv = relVel(c); cache.set(c.key, [c.Pn, c.Pt, Math.abs(-rv[0] * c.ny + rv[1] * c.nx) > sp.slideThresh]); if (c.fresh && c.Pn > 0) sp.hits.push(c); }
  sp.cache = cache; sp.contacts = cs; sp.time += dt;
}
function safeNum(v, lim) { return v !== v ? 0 : v > lim ? lim : v < -lim ? -lim : v; }
// ---- 描く道具
function drawItem(vw, b, col, wt) {
  let c = col || b.col || INK;
  push(); translate(scrX(vw, b.x), scrY(vw, b.y)); rotate(-b.a);
  stroke(...c); strokeWeight(wt || 2); fill(c[0], c[1], c[2], isDyn(b) ? 60 : 30);
  if (b.kind === 0) { circle(0, 0, 2 * b.r * vw.s); line(0, 0, b.r * vw.s, 0); }
  else rect(-b.hw * vw.s, -b.hh * vw.s, 2 * b.hw * vw.s, 2 * b.hh * vw.s);
  pop();
}
function drawContacts(vw, sp, col) {     // 接触点と法線（長さ = 撃力）
  for (let c of sp.contacts) {
    let x = scrX(vw, c.px), y = scrY(vw, c.py), L = clampv(c.Pn * 3, 6, 40);
    stroke(...(col || CORAL)); strokeWeight(2); line(x, y, x + c.nx * L, y - c.ny * L); noStroke(); fill(...(col || CORAL)); circle(x, y, 6);
  }
}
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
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
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
