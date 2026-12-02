// ============================================
// 01 ぶつかる ─ 重なりを見つけて、接触点に「撃力」を加えて速度を変える（逐次撃力法）
// 接触ごとに「押すだけ（引っぱらない）」撃力 P ≥ 0 を求める。はね返りは反発係数 e（後の相対速度 = −e × 前の相対速度）
// 重なったまま（めり込み）は少しずつ押し戻す（補正）。接触がたくさんあると 1 回では決まらないので、何回かくり返して解く
// クリック 箱・ボールを置く / 1 2 3 場面 / ↑↓ 反発係数 e / ← → 反復回数 / P めり込み補正 / W ウォームスタート / スペース 止める / R やり直し
// 1 次元の衝突と運動量保存はシリーズ 24 の 03・04 へ
// ============================================

const ITER_LIST = [1, 2, 4, 8, 16, 32];   // ★ えらべる反復回数
const MAX_ITEMS = 40;                      // ★ 置ける物の数の上限
let space, scene = 2, iterIdx = 3, restE = 0.3, running = true, penHist = [], lastHit = null, vw, clicks = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(73); build();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function build() {                       // ★ 場面を作る
  let keep = space ? { posFix: space.posFix, warm: space.warm } : {};
  space = newSpace(keep); space.iters = ITER_LIST[iterIdx]; penHist = []; lastHit = null;
  let ground = makeWall(0, -0.5, 4.5, 0.5); ground.col = DIMC; space.items.push(ground);
  if (scene === 1) {
    addThing(makeBall(-1.6, 2.2, 0.25, 1)); addThing(makeBlock(0, 2.6, 0.3, 0.2, 1, 0.3)); addThing(makeBall(1.6, 1.5, 0.18, 1));
  } else if (scene === 2) {
    for (let i = 0; i < 8; i++) addThing(makeBlock(0.012 * (i % 3), 0.2 + 0.41 * i, 0.3, 0.2, 1));
  } else {
    for (let r = 0; r < 5; r++) for (let i = 0; i <= 4 - r; i++) addThing(makeBlock(-1 + 0.5 * i + 0.25 * r, 0.2 + 0.41 * r, 0.22, 0.2, 1));
    addThing(makeBall(0.3, 3.4, 0.2, 2));
  }
}
function addThing(b) {
  b.e = restE; b.col = b.kind === 0 ? YEL : SKY; space.items.push(b);
  let dyn = space.items.filter(isDyn);
  if (dyn.length > MAX_ITEMS) space.items.splice(space.items.indexOf(dyn[0]), 1);   // 古いものから消す
}

function draw() {
  blueprint();
  vw = { ox: width * 0.4, oy: height - 80, s: Math.min(110, (height - 200) / 4.2) };
  hudTitle('ぶつかる：重なりを見つけて、撃力で速度を変える', 'クリック 箱・ボールを置く　1 2 3 場面　↑↓ 反発係数 e　← → 反復回数　P めり込み補正　W ウォームスタート　スペース 止める　R やり直し');
  if (running) for (let k = 0; k < 2; k++) {
    physStep(space, 1 / 120);
    for (let c of space.hits) if (c.vn0 < -1) { let rv = relVel(c); lastHit = { before: c.vn0, after: rv[0] * c.nx + rv[1] * c.ny, e: Math.max(c.A.e, c.B.e) }; }
    let mp = 0; for (let c of space.contacts) mp = Math.max(mp, c.pen); penHist.push(mp * 1000); if (penHist.length > 600) penHist.shift();
  }
  for (let b of space.items) drawItem(vw, b);
  drawContacts(vw, space, CORAL);
  // ---- 右のパネル
  let rx = width - 340, mp = penHist.length ? penHist[penHist.length - 1] : 0;
  panelBox(rx - 16, 100, 330, 268);
  note('反発係数 e = ' + fmtN(restE, 1) + '（↑↓）', rx, 128, YEL, 16);
  note('反復回数 = ' + space.iters + ' 回（← →）', rx, 154, INK, 15);
  note('めり込み補正 ' + (space.posFix ? 'ON' : 'OFF') + '（P）　ウォームスタート ' + (space.warm ? 'ON' : 'OFF') + '（W）', rx, 180, space.posFix && space.warm ? MINT : CORAL, 13);
  note('物の数 ' + space.items.filter(isDyn).length + '　接触点 ' + space.contacts.length, rx, 206, DIMC, 13);
  note('いちばん深いめり込み ' + fmtN(mp, 1) + ' mm', rx, 232, mp > 20 ? CORAL : INK, 15);
  if (lastHit) {
    note('最後の衝突（接触点の垂直方向の相対速度）', rx, 266, DIMC, 12);
    note(fmtN(lastHit.before, 2) + ' m/s → ' + fmtN(lastHit.after, 2) + ' m/s', rx, 290, INK, 15);
    note('比 = ' + fmtN(lastHit.after / lastHit.before, 2) + '（−e = ' + fmtN(-lastHit.e, 2) + '）', rx, 314, YEL, 15);
  } else note('ボールを落とすと、衝突の前後の速度が出る', rx, 290, DIMC, 12);
  note('赤い線 = 接触の向き（長さ = 撃力）', rx, 350, CORAL, 12);
  let g = { x: rx, y: 410, w: 290, h: 130, x0: 0, x1: 600, y0: 0, y1: 40 };
  plotAxes(g, '最近のステップ', 'めり込み [mm]', [0, 600], [0, 20, 40]);
  drawCurve(g, penHist, CORAL, 1.5);
  panelBox(rx - 16, 590, 330, 128);
  note('1 ステップの中の 1 回の反復：', rx, 614, INK, 13);
  note('接触ごとに　P ← max(0, P + m_n·(目標 − v_n))', rx, 638, SKY, 13);
  note('目標 = max(−e·v_n(前), めり込みの押し戻し)', rx, 662, SKY, 13);
  note('これを全部の接触でくり返すと、山が止まる', rx, 690, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  if (!vw || mouseX > width - 360 || mouseY < 90) return;
  let x = clampv((mouseX - vw.ox) / vw.s, -4, 4), y = clampv((vw.oy - mouseY) / vw.s, 0.3, 6);
  clicks++; addThing(clicks % 2 ? makeBlock(x, y, 0.22, 0.2, 1, 0.2 * (rnd() - 0.5)) : makeBall(x, y, 0.2, 1));
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { scene = +key; build(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { restE = clampv(Math.round((restE + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0, 1); for (let b of space.items) b.e = restE; }
  if (key === RIGHT_ARROW) iterIdx = Math.min(ITER_LIST.length - 1, iterIdx + 1);
  if (key === LEFT_ARROW) iterIdx = Math.max(0, iterIdx - 1);
  space.iters = ITER_LIST[iterIdx];
  if (key === 'p' || key === 'P') space.posFix = !space.posFix;
  if (key === 'w' || key === 'W') space.warm = !space.warm;
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') build();
  return false;
}

// やってみよう
// 1. 場面 1 で e を 0・0.5・1 にして落とす。右の「比」は −e になっている？
// 2. 場面 2 で反復回数を 1 にすると箱の山はどうなる？ 32 にすると？
// 3. P でめり込み補正を OFF にして箱をたくさん置くと、めり込みはどうなる？
// 4. W でウォームスタート（前のステップの撃力から始める）を OFF にすると、山はゆれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let e of [0.5, 0.8]) {             // 円どうしの正面衝突（重力なし）
    let sp = newSpace({ gy: 0 }), A = makeBall(-1, 0, 0.2, 1), B = makeBall(1, 0, 0.3, 1); A.e = B.e = e; A.vx = 4; B.vx = -2; sp.items.push(A, B);
    let p0 = A.m * A.vx + B.m * B.vx, ratio = null, mom = null;
    for (let k = 0; k < 200 && ratio === null; k++) { let vr = B.vx - A.vx; physStep(sp, 1 / 60); if (sp.contacts.length) { ratio = (B.vx - A.vx) / vr; mom = A.m * A.vx + B.m * B.vx; } }
    check('衝突の後の相対速度 = −e × 前（e = ' + e + '）', near(ratio, -e, 1e-9));
    if (e === 0.5) check('衝突の前後で運動量の合計は同じ', near(mom, p0, 1e-12));
  }
  let sp = newSpace(), gnd = makeWall(0, -0.5, 5, 0.5), bx = makeBlock(0, 0.21, 0.3, 0.2, 1); sp.items.push(gnd, bx);
  for (let k = 0; k < 120; k++) physStep(sp, 1 / 60);
  let x0 = bx.x, y0 = bx.y, a0 = bx.a; for (let k = 0; k < 300; k++) physStep(sp, 1 / 60);
  check('地面の上で止まった箱は 300 ステップ動かない', Math.abs(bx.x - x0) < 1e-6 && Math.abs(bx.y - y0) < 1e-6 && Math.abs(bx.a - a0) < 1e-6 && sp.contacts.length === 2);
  let pens = [true, false].map((pf) => { let s2 = newSpace({ posFix: pf }), b2 = makeBlock(0, 0.15, 0.3, 0.2, 1); s2.items.push(makeWall(0, -0.5, 5, 0.5), b2); for (let k = 0; k < 120; k++) physStep(s2, 1 / 60); return 0.2 - b2.y; });
  check('5 cm めり込んだ箱：補正ありなら slop（5 mm）まで戻り、なしならめり込んだまま', pens[0] < 0.0051 && pens[1] > 0.049);
  let s3 = newSpace(), top = null; s3.items.push(makeWall(0, -0.5, 5, 0.5));
  for (let i = 0; i < 6; i++) { top = makeBlock(0.01 * (i % 2), 0.2 + 0.41 * i, 0.3, 0.2, 1); s3.items.push(top); }
  for (let k = 0; k < 400; k++) physStep(s3, 1 / 60);
  check('6 段の箱の山は崩れない（反復 10 回・ウォームスタート）', Math.abs(top.x) < 0.03 && Math.abs(top.a) < 0.02 && top.y > 2);
  let s4 = newSpace(), wb = makeWall(0, 0, 1, 0.5, 0.3), cb = makeBall(0, 0, 0.2, 1), out = []; let n = [-Math.sin(0.3), Math.cos(0.3)];
  cb.x = n[0] * 0.65; cb.y = n[1] * 0.65; collideBC(wb, cb, false, out);
  check('箱と円：向き = 箱の面の法線、めり込み = 0.05', out.length === 1 && near(out[0].nx, n[0], 1e-12) && near(out[0].ny, n[1], 1e-12) && near(out[0].pen, 0.05, 1e-12));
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
