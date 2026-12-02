// ============================================
// 00 安全な集合 ─ 壁に向かって走る台車。「止まれ」と決めてから反応時間 tr はそのまま進み、そのあと一定の減速 a で止まる。
// 止まるまでの距離 = v·tr + v²/(2a)。壁までの距離がこれ以上ある「位置と速度の組」が安全な集合（下の図の緑）。
// 集合の外（黄色のしま）に出たら、そのあと何をしても壁に間に合わない。見張り役は、集合のふちに来たら必ずブレーキを入れる
// （ブレーキや速さの制御そのもの、状態空間の考え方はシリーズ 20 へ）
// 位相図をクリック その位置と速度から「止まれ」/ スペース 今すぐ止まれ / M 見張り役 あり ⇔ なし / ↑↓ 反応時間 / ← → ブレーキの強さ / R 最初から
// ============================================

const WALL = 10;                          // ★ 壁の位置（m）
const TRS = [0, 0.25, 0.5, 1, 1.5];       // ★ 反応時間の候補（秒）
const DECS = [2, 4, 6, 8];                // ★ ブレーキの減速の候補（m/s²）
const ACC0 = 1.5, VTOP = 8;               // ★ 走るときの加速（m/s²）と、いちばん速い速さ（m/s）
const MARGIN = 0.2;                       // ★ 見張り役が残しておく余り（m）
let trIdx = 2, decIdx = 1, watchOn = true, cart = null, trail0 = [], results0 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetCart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetCart() { cart = newCart(0.3, 0, 'drive'); trail0 = []; }
function newCart(x, v, ph) { return { x, v, ph, timer: 0, wait: 0 }; }
function boundaryX(v, a, tr) { return WALL - brakeDist(v, a, tr); }   // この x より左なら間に合う（安全な集合のふち）
function cartStep(c, a, tr, watch, dt) {  // 1 コマ（1/60 秒）。ph：drive 走る → react 反応中 → brake ブレーキ → stop / crash
  if (c.ph === 'drive') {
    c.v = Math.min(VTOP, c.v + ACC0 * dt); c.x += c.v * dt;
    if (watch && c.x + c.v * dt >= boundaryX(c.v, a, tr) - MARGIN) { c.ph = 'react'; c.timer = 0; }   // 次のコマでふちを越えそうなら「止まれ」
  } else if (c.ph === 'react') {
    let h = Math.min(dt, tr - c.timer); c.x += c.v * Math.max(0, h); c.timer += dt;
    if (c.timer >= tr - 1e-12) { c.ph = 'brake'; let rest = dt - Math.max(0, h); if (rest > 1e-12) brakeFor(c, a, rest); }
  } else if (c.ph === 'brake') brakeFor(c, a, dt);
  if (c.x >= WALL && c.ph !== 'crash' && c.ph !== 'stop') { c.hitV = c.v; c.x = WALL; c.v = 0; c.ph = 'crash'; }
  if (c.ph === 'brake' && c.v <= 0) { c.v = 0; c.ph = 'stop'; }
}
function brakeFor(c, a, dt) { if (c.v <= a * dt) { c.x += (c.v * c.v) / (2 * a); c.v = 0; } else { c.x += c.v * dt - 0.5 * a * dt * dt; c.v -= a * dt; } }
function orderStop(c) { if (c.ph === 'drive') { c.ph = 'react'; c.timer = 0; } }

function draw() {
  navyBoard();
  hudTitle('安全な集合：壁の手前で止まれる「位置と速度」の組', '位相図をクリック その位置と速度から「止まれ」　スペース 今すぐ止まれ　M 見張り役 あり ⇔ なし　↑↓ 反応時間　← → ブレーキの強さ　R 最初から');
  let tr = TRS[trIdx], a = DECS[decIdx];
  cartStep(cart, a, tr, watchOn, 1 / 60);
  trail0.push([cart.x, cart.v, cart.ph]); if (trail0.length > 2000) trail0.shift();
  if (cart.ph === 'stop' || cart.ph === 'crash') { cart.wait++; if (cart.wait === 1) { results0.unshift([cart.ph, cart.ph === 'stop' ? WALL - cart.x : cart.hitV, tr, a]); results0.length = Math.min(5, results0.length); } if (cart.wait > 120) resetCart(); }
  // ---- 上：横から見た線路と台車
  let tx = (x) => 70 + x * 112, ty = 190;
  stroke(...LINEC); strokeWeight(2); line(tx(0), ty + 22, tx(WALL), ty + 22);
  for (let m = 0; m <= WALL; m++) { noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, TOP); text(m + ' m', tx(m), ty + 28); }
  hazardRect(tx(WALL), ty - 60, 26, 82, AMB, 10);
  let sb = brakeDist(cart.v, a, tr); stroke(...(cart.x + sb <= WALL ? GRN : AMB)); strokeWeight(3); if (cart.ph === 'drive') { dashLine(tx(cart.x), ty - 40, tx(Math.min(WALL + 0.8, cart.x + sb)), ty - 40, 6, 4); noStroke(); fill(...DIMC); textAlign(LEFT, BASELINE); textSize(12); text('止まるまでの距離 ' + fmtN(sb, 2) + ' m', tx(cart.x), ty - 48); }
  noStroke(); fill(...(cart.ph === 'crash' ? CORAL : INK)); rect(tx(cart.x) - 40, ty - 22, 40, 34, 5); fill(...BG); circle(tx(cart.x) - 30, ty + 14, 14); circle(tx(cart.x) - 10, ty + 14, 14);
  let lab = { drive: '走る', react: '反応中（まだ減速しない）', brake: 'ブレーキ', stop: '止まった：壁まで ' + fmtN(WALL - cart.x, 2) + ' m', crash: 'ぶつかった：' + fmtN(cart.hitV || 0, 2) + ' m/s で' }[cart.ph];
  note('v = ' + fmtN(cart.v, 2) + ' m/s　' + lab, 70, 128, cart.ph === 'crash' ? CORAL : INK, 16);
  // ---- 下左：位相図（横 = 位置、縦 = 速さ）
  let g = { x: 70, y: 300, w: 700, h: 400, x0: 0, x1: WALL, y0: 0, y1: VTOP };
  plotAxes(g, '位置 x（m）→ 壁', '速さ v（m/s）', [0, 2, 4, 6, 8, 10], [0, 2, 4, 6, 8]);
  noStroke(); fill(...GRN, 60); beginShape(); vertex(gX(g, 0), gY(g, 0));
  for (let i = 0; i <= 80; i++) { let v = (VTOP * i) / 80; vertex(gX(g, Math.max(0, boundaryX(v, a, tr))), gY(g, v)); }
  vertex(gX(g, 0), gY(g, VTOP)); endShape(CLOSE);
  let ctx = drawingContext; push(); ctx.save(); ctx.beginPath(); ctx.moveTo(gX(g, WALL), gY(g, 0));
  for (let i = 0; i <= 80; i++) { let v = (VTOP * i) / 80; ctx.lineTo(gX(g, Math.max(0, boundaryX(v, a, tr))), gY(g, v)); }
  ctx.lineTo(gX(g, WALL), gY(g, VTOP)); ctx.closePath(); ctx.clip(); hazardRect(g.x, g.y, g.w, g.h, [AMB[0], AMB[1], AMB[2], 90], 18); ctx.restore(); pop();
  let vs = []; for (let i = 0; i <= 80; i++) vs.push((VTOP * i) / 80);
  stroke(...GRN); strokeWeight(3); polyline(vs.filter((v) => boundaryX(v, a, tr) >= 0).map((v) => [gX(g, boundaryX(v, a, tr)), gY(g, v)]));
  stroke(...INK, 150); strokeWeight(1.5); let pz = vs.filter((v) => boundaryX(v, a, 0) >= 0).map((v) => [gX(g, boundaryX(v, a, 0)), gY(g, v)]); for (let i = 0; i + 1 < pz.length; i += 2) line(pz[i][0], pz[i][1], pz[i + 1][0], pz[i + 1][1]);
  stroke(...SKY); strokeWeight(2); polyline(trail0.map((p) => [gX(g, p[0]), gY(g, p[1])]));
  noStroke(); fill(...SKY); circle(gX(g, cart.x), gY(g, cart.v), 12);
  note('緑 = 安全な集合（間に合う）　しま = 外（何をしても間に合わない）　白い点線 = 反応時間 0 のときのふち', 70, 742, DIMC, 13);
  note('図の集合は「今から止まれと決めたら」の範囲。反応中の台車がしまに入って見えても、止まれはもう出ているので止まれる', 70, 764, DIMC, 13);
  // ---- 右：式と結果
  let rx = 820; panelBox(rx, 300, 420, 230);
  note('止まるまでの距離 = v·tr + v² / (2a)', rx + 16, 332, AMB, 17);
  note('反応時間 tr = ' + tr + ' 秒　　ブレーキ a = ' + a + ' m/s²', rx + 16, 364, INK, 15);
  note('見張り役：' + (watchOn ? 'あり（ふちの ' + MARGIN + ' m 手前で必ず止める）' : 'なし（スペースで自分で止める）'), rx + 16, 392, watchOn ? GRN : AMB, 15);
  let ordered = cart.ph === 'react' || cart.ph === 'brake', rem = cart.ph === 'react' ? cart.v * Math.max(0, tr - cart.timer) + (cart.v * cart.v) / (2 * a) : cart.ph === 'brake' ? (cart.v * cart.v) / (2 * a) : cart.ph === 'drive' ? sb : 0;   // 「止まれ」のあとは、残りの距離
  note((ordered ? '「止まれ」済み：あと止まるまでの距離 = ' : '今の速さで止まるまでの距離 = ') + fmtN(rem, 2) + ' m', rx + 16, 424, INK, 15);
  note('壁までの距離 = ' + fmtN(WALL - cart.x, 2) + ' m　→ ' + (cart.x + rem <= WALL + 1e-9 ? 'まだ間に合う' : 'もう間に合わない'), rx + 16, 450, cart.x + rem <= WALL + 1e-9 ? GRN : AMB, 15);
  note('壁まで 5 m で止まれるいちばん速い速さ = ' + fmtN(maxSafeSpeed(5, a, tr), 2) + ' m/s', rx + 16, 478, INK, 14);
  note('速さが 2 倍 → ブレーキの部分は 4 倍', rx + 16, 506, DIMC, 13);
  note('最近の結果', rx, 570, INK, 15);
  results0.forEach((r, i) => note((r[0] === 'stop' ? '✓ 止まった：壁まで ' + fmtN(r[1], 2) + ' m' : '× ぶつかった：' + fmtN(r[1], 2) + ' m/s') + '（tr ' + r[2] + ' 秒、a ' + r[3] + '）', rx, 596 + i * 24, r[0] === 'stop' ? GRN : CORAL, 14));
  drawSelfTest();
}
function mousePressed() {
  let g = { x: 70, y: 300, w: 700, h: 400 };
  if (mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y && mouseY < g.y + g.h) {
    cart = newCart(clampv(((mouseX - g.x) / g.w) * WALL, 0, WALL - 0.01), clampv(((g.y + g.h - mouseY) / g.h) * VTOP, 0, VTOP), 'drive');
    orderStop(cart); trail0 = [];
  }
}
function keyPressed() {
  if (key === ' ') orderStop(cart);
  if (key === 'm' || key === 'M') watchOn = !watchOn;
  if (key === UP_ARROW) trIdx = Math.min(TRS.length - 1, trIdx + 1);
  if (key === DOWN_ARROW) trIdx = Math.max(0, trIdx - 1);
  if (key === RIGHT_ARROW) decIdx = Math.min(DECS.length - 1, decIdx + 1);
  if (key === LEFT_ARROW) decIdx = Math.max(0, decIdx - 1);
  if (key === 'r' || key === 'R') { resetCart(); results0 = []; }
  return false;
}

// やってみよう
// 1. M で見張り役を切って、スペースで自分で止めよう。緑の中で押せば必ず間に合う。しまの中で押すと？
// 2. 反応時間を 0 → 1.5 秒にすると、緑の形はどう変わる？（白い点線と比べる）
// 3. 位相図の、緑のふちのすぐ内側とすぐ外側をクリックしてくらべよう
// 4. 速さ 6 m/s、反応時間 0.5 秒、a = 4 m/s² のとき、止まるまでの距離を手で計算して、図で確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = 4, tr = 0.5, dt = 1 / 60, ok1 = true, ok2 = true;
  for (let v of [1, 3, 5, 7]) {          // 二分法：シミュレーションで「ちょうど壁で止まる」出発点をさがす
    let lo = -50, hi = WALL;
    for (let k = 0; k < 80; k++) { let m = (lo + hi) / 2; if (stopSim(m, v, a, tr, dt) <= WALL) lo = m; else hi = m; }
    if (Math.abs(lo - boundaryX(v, a, tr)) > 1e-6) ok1 = false;
    if (!near(stopSim(2, v, a, tr, dt), 2 + brakeDist(v, a, tr), 1e-9)) ok2 = false;
  }
  check('ふち（二分法でシミュレーションから求めた）= 閉じた式 WALL − v·tr − v²/(2a)（1e-6）', ok1);
  check('コマ送りのシミュレーションで止まった位置 = x + v·tr + v²/(2a)（1e-9）', ok2);
  let ins = true, outs = true;
  for (let v of [2, 4, 6]) {
    let xb = boundaryX(v, a, tr);
    let c = newCart(xb - 0.05, v, 'drive'); orderStop(c); for (let k = 0; k < 900; k++) cartStep(c, a, tr, false, dt); if (c.ph !== 'stop' || c.x > WALL) ins = false;
    let d = newCart(xb + 0.05, v, 'drive'); orderStop(d); for (let k = 0; k < 900; k++) cartStep(d, a, tr, false, dt); if (d.ph !== 'crash') outs = false;
  }
  check('集合の中（ふちの 5 cm 内側）から止めると壁の手前で止まり、外（5 cm 外側）からだとぶつかる', ins && outs);
  check('壁まで d で止まれるいちばん速い速さ v を式に入れると、止まるまでの距離 = d', [1, 5, 9].every((d) => near(brakeDist(maxSafeSpeed(d, a, tr), a, tr), d, 1e-9)));
  check('反応時間が長いほど、安全な集合はせまい（どの速さでも、ふちが壁から遠い）', [1, 4, 7].every((v) => boundaryX(v, a, 1) < boundaryX(v, a, 0.5) && boundaryX(v, a, 0.5) < boundaryX(v, a, 0)));
  let allOk = true;
  for (let t of TRS) for (let b of DECS) { let c = newCart(0.3, 0, 'drive'); for (let k = 0; k < 1800 && c.ph !== 'stop' && c.ph !== 'crash'; k++) cartStep(c, b, t, true, dt); if (c.ph !== 'stop') allOk = false; }
  check('見張り役ありで走らせると、反応時間とブレーキのどの組み合わせでも壁の手前で止まる（5 × 4 通り）', allOk);
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 止まるまでの距離：反応時間 tr のあいだは同じ速さで進み、そのあと一定の減速 amax で止まる
function brakeDist(v, amax, tr) { v = Math.max(0, v); return v * tr + (v * v) / (2 * Math.max(1e-9, amax)); }
function maxSafeSpeed(d, amax, tr) {    // 距離 d で止まれるいちばん速い速さ：v²/(2a) + v·tr = d の正の解
  d = Math.max(0, d); return -amax * tr + Math.sqrt(amax * amax * tr * tr + 2 * amax * d);
}
function stopSim(x, v, amax, tr, dt) {  // コマ送りのシミュレーション（減速の区間は 1 コマの中で止まる瞬間まで正確に）→ 止まった位置
  let t = 0;
  while (t < tr - 1e-12) { let h = Math.min(dt, tr - t); x += v * h; t += h; }
  for (let k = 0; k < 100000 && v > 0; k++) {
    if (v <= amax * dt) { x += (v * v) / (2 * amax); v = 0; } else { x += v * dt - 0.5 * amax * dt * dt; v -= amax * dt; }
  }
  return x;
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
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
