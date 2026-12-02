// ============================================
// 02 届きうる範囲（到達可能集合）─ 今の位置と速度から、1〜3 秒後にロボットが「いるかもしれない」場所の全部。
// ロボットは加速度で動く（2 重積分器）。加速度は x・y それぞれ ±A まで、速さは ±V まで。0.25 秒ごとに加速度を変えられる。
// ① たくさんのサンプル：加速度の列を乱数で 400 通り引いて、行き先の点を描く（どこまで届くかの「例」）
// ② 箱の伝播：区間（下限と上限）のまま 0.25 秒ずつ計算すると、全部をふくむ箱が一度で求まる（もれがない「保証」）
// 人（マウス）の届く範囲 = 腕の長さ + 歩く速さ × 時間。ロボットの箱と重なる時間があれば危ない → ロボットは減速する
// （「何 % の確率でいるか」の地図はシリーズ 79 の 07。ここは「確率 0 ではない場所の全部」を集合で囲む）
// 1 2 3 何秒後まで / ↑↓ 加速の上限 A / ← → 人の歩く速さ / マウス 人の位置 / スペース 一時停止 / R 最初から
// ============================================

const DT2 = 0.25, NSAMP = 400;            // ★ 加速度を変える間隔（秒）と、サンプルの数
const ACCS = [0.5, 1, 2, 3];              // ★ 加速の上限 A の候補（m/s²）
const HSPD = [0.5, 1.0, 1.6];             // ★ 人の歩く速さの見積もり（m/s）
const VLIM = 1.2, REACH = 0.7;            // ★ ロボットの速さの上限（各軸、m/s）と、人の腕の長さ（m）
const PX2 = 105, OX2 = 30, OY2 = 120, W2 = 7, H2 = 5.6;   // 床（m）と画面の置き場所
let hor = 2, accIdx = 1, hsIdx = 1, paused = false, bot = null, tRun = 0, person = [5.3, 2.4], pts2 = [], boxes2 = [], danger = [], hist2 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetBot();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetBot() { bot = { p: [1.2, 1.4], v: [0.6, 0.2] }; tRun = 0; hist2 = []; }
function patrolPt(t) { return [3.5 + 2.4 * Math.cos(t * 0.35), 2.8 + 1.7 * Math.sin(t * 0.35)]; }   // ロボットのふだんの見回りの道（だ円）
function axisStep(x, v, a) {              // 1 軸・0.25 秒：速さの上限で切ってから進む（台形の公式）。サンプルも箱も同じ式を使う
  let v1 = clampv(v + a * DT2, -VLIM, VLIM); return [x + ((v + v1) / 2) * DT2, v1];
}
function boxProp(p, v, A, T) {           // 箱の伝播：[下限, 上限] を軸ごとに。上限は「ずっと +A」、下限は「ずっと −A」でちょうど届く
  let out = [], b = [[p[0], p[0], v[0], v[0]], [p[1], p[1], v[1], v[1]]];
  for (let k = 0; k < Math.round(T / DT2); k++) {
    b = b.map(([xl, xh, vl, vh]) => { let lo = axisStep(xl, vl, -A), hi = axisStep(xh, vh, A); return [lo[0], hi[0], lo[1], hi[1]]; });
    out.push([b[0][0], b[0][1], b[1][0], b[1][1]]);
  }
  return out;                             // 0.25 秒ごとの箱 [x 下限, x 上限, y 下限, y 上限]
}
function sampleReach(p, v, A, T, n) {    // 乱数で加速度の列を引いて、行き先を集める（4 回に 1 回は ±A の端だけの列）
  let out = [];
  for (let s = 0; s < n; s++) {
    let x = [p[0], v[0]], y = [p[1], v[1]], edge = s % 4 === 0;
    for (let k = 0; k < Math.round(T / DT2); k++) {
      let ax = edge ? (rnd() < 0.5 ? -A : A) : rndRange(-A, A), ay = edge ? (rnd() < 0.5 ? -A : A) : rndRange(-A, A);
      x = axisStep(x[0], x[1], ax); y = axisStep(y[0], y[1], ay);
    }
    out.push([x[0], y[0]]);
  }
  return out;
}
function boxDiskHit(b, c, r) { let qx = clampv(c[0], b[0], b[1]), qy = clampv(c[1], b[2], b[3]); return Math.hypot(qx - c[0], qy - c[1]) <= r; }   // 箱と円が重なるか（箱の中で円の中心にいちばん近い点）

function draw() {
  navyBoard();
  hudTitle('届きうる範囲：1〜3 秒後にロボットがいるかもしれない場所を、サンプルと箱で', '1 2 3 何秒後まで　↑↓ 加速の上限 A　← → 人の歩く速さ　マウス 人の位置　スペース 一時停止　R 最初から');
  let A = ACCS[accIdx], hs = HSPD[hsIdx];
  if (mouseX > OX2 && mouseX < OX2 + W2 * PX2 && mouseY > OY2 && mouseY < OY2 + H2 * PX2) person = [(mouseX - OX2) / PX2, H2 - (mouseY - OY2) / PX2];
  boxes2 = boxProp(bot.p, bot.v, A, hor);
  danger = boxes2.map((b, k) => boxDiskHit(b, person, REACH + hs * (k + 1) * DT2));
  let hit = danger.some((d) => d);
  if (!paused) {                          // ロボット：見回りの道の点を追う。届きうる範囲が人と重なるときは、ゆっくり
    tRun += 1 / 60; let tg = patrolPt(tRun), sl = hit ? 0.25 : 1;
    for (let i = 0; i < 2; i++) { let want = clampv(1.2 * (tg[i] - bot.p[i]), -VLIM * sl, VLIM * sl), dv = clampv(want - bot.v[i], -A / 60, A / 60); bot.v[i] = clampv(bot.v[i] + dv, -VLIM, VLIM); bot.p[i] = clampv(bot.p[i] + bot.v[i] / 60, 0, W2); }
    bot.p[1] = clampv(bot.p[1], 0, H2);
    hist2.push(hit ? 1 : 0); if (hist2.length > 600) hist2.shift();
  }
  rngPush(2024); pts2 = sampleReach(bot.p, bot.v, A, hor, NSAMP); rngPop();   // 毎コマ同じ乱数の列 → 点がなめらかに動く
  // ---- 床
  let sx = (x) => OX2 + x * PX2, sy = (y) => OY2 + (H2 - y) * PX2;
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(OX2, OY2, W2 * PX2, H2 * PX2, 6);
  stroke(...DIMC, 120); strokeWeight(1); let pp = []; for (let i = 0; i <= 90; i++) { let q = patrolPt((i / 90) * (2 * Math.PI) / 0.35); pp.push([sx(q[0]), sy(q[1])]); } for (let i = 0; i + 1 < pp.length; i += 2) line(pp[i][0], pp[i][1], pp[i + 1][0], pp[i + 1][1]);
  for (let k = boxes2.length - 1; k >= 0; k--) {
    let b = boxes2[k], last = k === boxes2.length - 1;
    stroke(...(danger[k] ? AMB : GRN), last ? 255 : 110); strokeWeight(last ? 3 : 1); noFill();
    if (last) rect(sx(b[0]), sy(b[3]), (b[1] - b[0]) * PX2, (b[3] - b[2]) * PX2); else { dashLine(sx(b[0]), sy(b[2]), sx(b[1]), sy(b[2]), 4, 4); dashLine(sx(b[0]), sy(b[3]), sx(b[1]), sy(b[3]), 4, 4); dashLine(sx(b[0]), sy(b[2]), sx(b[0]), sy(b[3]), 4, 4); dashLine(sx(b[1]), sy(b[2]), sx(b[1]), sy(b[3]), 4, 4); }
  }
  noStroke(); fill(...SKY, 160); for (let q of pts2) circle(sx(q[0]), sy(q[1]), 4);
  let pr = REACH + hs * hor, ctx = drawingContext;
  push(); ctx.save(); ctx.beginPath(); ctx.rect(OX2, OY2, W2 * PX2, H2 * PX2); ctx.clip();   // 人の円は床の中だけに描く
  noFill(); stroke(...LILAC); strokeWeight(2); circle(sx(person[0]), sy(person[1]), 2 * pr * PX2); stroke(...LILAC, 140); strokeWeight(1); circle(sx(person[0]), sy(person[1]), 2 * REACH * PX2);
  noStroke(); fill(...LILAC); circle(sx(person[0]), sy(person[1]), 20); fill(...BG); textSize(11); textAlign(CENTER, CENTER); text('人', sx(person[0]), sy(person[1])); ctx.restore(); pop();
  fill(...INK); stroke(...BG); strokeWeight(2); circle(sx(bot.p[0]), sy(bot.p[1]), 22); stroke(...AMB); strokeWeight(3); arrowLine(sx(bot.p[0]), sy(bot.p[1]), sx(bot.p[0] + bot.v[0]), sy(bot.p[1] + bot.v[1]), 9);
  legend(OX2 + 10, OY2 + H2 * PX2 + 22, [[SKY, '乱数で引いた ' + NSAMP + ' 通りの行き先（' + hor + ' 秒後）'], [GRN, '箱の伝播（太い = ' + hor + ' 秒後、点線 = 途中）'], [LILAC, '人が ' + hor + ' 秒で届く範囲（腕 + 歩く速さ × 時間）']]);
  // ---- 右：数と重なり
  let rx = 800; panelBox(rx, 120, 450, 220);
  let b = boxes2[boxes2.length - 1];
  note(hor + ' 秒後までの箱：横 ' + fmtN(b[1] - b[0], 2) + ' m × 縦 ' + fmtN(b[3] - b[2], 2) + ' m', rx + 16, 150, INK, 16);
  note('加速の上限 A = ' + A + ' m/s²　速さの上限 ' + VLIM + ' m/s（各軸）', rx + 16, 178, INK, 14);
  note('人の歩く速さの見積もり = ' + hs + ' m/s、腕 ' + REACH + ' m', rx + 16, 204, INK, 14);
  note(hit ? '重なる時間がある → 危ない：ロボットは減速中' : 'どの時間でも重ならない → ふつうの速さ', rx + 16, 238, hit ? AMB : GRN, 16);
  let inside = pts2.every((q) => q[0] >= b[0] - 1e-9 && q[0] <= b[1] + 1e-9 && q[1] >= b[2] - 1e-9 && q[1] <= b[3] + 1e-9);
  note('サンプルの点は全部、箱の中：' + (inside ? '✓' : '×'), rx + 16, 268, inside ? GRN : CORAL, 14);
  note('サンプルは「例」、箱は「全部をふくむ保証」（少し大きめ）', rx + 16, 296, DIMC, 13);
  note('時間ごとの重なり（○ = 重ならない、■ = 重なる）', rx + 16, 322, DIMC, 13);
  for (let k = 0; k < danger.length; k++) { let x = rx + 20 + k * 34; if (danger[k]) { noStroke(); fill(...AMB); rect(x, 330, 20, 20, 3); } else { noFill(); stroke(...GRN); strokeWeight(2); circle(x + 10, 340, 18); } }
  for (let k = 0; k < danger.length; k++) note(fmtN((k + 1) * DT2, 2), rx + 16 + k * 34, 368, DIMC, 10);
  let g = { x: rx + 40, y: 430, w: 410, h: 120, x0: 0, x1: 600, y0: 0, y1: 1 };
  plotAxes(g, '最後の 10 秒', '重なりあり（1）・なし（0）', [], [0, 1]);
  drawCurve(g, hist2, AMB, 2);
  note('箱の幅は、ずっと +A と ずっと −A で走った 2 本の差。', rx, 610, INK, 14);
  note('時間 t がたつと、およそ A·t² で広がる（速さの上限で止まる）', rx, 632, INK, 14);
  note('止まっている人でも、歩けば届く範囲は 速さ × t で広がる', rx, 654, INK, 14);
  if (paused) note('一時停止中', rx, 690, AMB, 16);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') hor = +key;
  if (key === UP_ARROW) accIdx = Math.min(ACCS.length - 1, accIdx + 1);
  if (key === DOWN_ARROW) accIdx = Math.max(0, accIdx - 1);
  if (key === RIGHT_ARROW) hsIdx = Math.min(HSPD.length - 1, hsIdx + 1);
  if (key === LEFT_ARROW) hsIdx = Math.max(0, hsIdx - 1);
  if (key === ' ') paused = !paused;
  if (key === 'r' || key === 'R') resetBot();
  return false;
}

// やってみよう
// 1. 1 → 3 秒にすると、箱はどれくらい大きくなる？ 2 倍？ 4 倍？
// 2. A を大きくすると、すばやく向きを変えられる → 届きうる範囲も広い。危なさとの関係は？
// 3. 人の歩く速さを 1.6 m/s にすると、ロボットが減速する時間はどれくらい増える？
// 4. サンプルを 20 個にすると、箱の角のあたりの点がなくなる。サンプルだけで「安全」と言うと何がまずい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = [2, 3], v = [0.5, -0.3], A = 1, bx = boxProp(p, v, A, 3), b = bx[bx.length - 1];
  rngPush(21); let s = sampleReach(p, v, A, 3, 2000); rngPop();
  check('乱数で引いた 2000 通りの 3 秒後の行き先は、全部 箱の伝播の箱の中（1e-9）', s.every((q) => q[0] >= b[0] - 1e-9 && q[0] <= b[1] + 1e-9 && q[1] >= b[2] - 1e-9 && q[1] <= b[3] + 1e-9));
  let x = [p[0], v[0]], y = [p[1], v[1]]; for (let k = 0; k < 12; k++) { x = axisStep(x[0], x[1], A); y = axisStep(y[0], y[1], -A); }
  check('ずっと (+A, −A) で走ると、箱の角（x 上限, y 下限）にちょうど着く（箱はもれもむだもない）', near(x[0], b[1], 1e-12) && near(y[0], b[2], 1e-12));
  check('箱は時間とともに大きくなる（0.25 秒ごとに、横も縦も前より広い）', bx.every((q, k) => k === 0 || (q[1] - q[0] >= bx[k - 1][1] - bx[k - 1][0] && q[3] - q[2] >= bx[k - 1][3] - bx[k - 1][2])));
  let z = boxProp(p, v, 0, 2), zl = z[z.length - 1];
  check('加速の上限 0 なら、箱は 1 点 = 今の位置 + 速度 × 2 秒', near(zl[0], p[0] + v[0] * 2, 1e-12) && near(zl[1], zl[0], 1e-12) && near(zl[2], p[1] + v[1] * 2, 1e-12) && near(zl[3], zl[2], 1e-12));
  let ok = true; rngPush(22);
  for (let k = 0; k < 300; k++) {        // 箱と円の重なりの判定 = 細かい格子の総当たり
    let bb = [rndRange(0, 3), 0, rndRange(0, 3), 0]; bb[1] = bb[0] + rndRange(0.1, 2); bb[3] = bb[2] + rndRange(0.1, 2);
    let c = [rndRange(-1, 5), rndRange(-1, 5)], r = rndRange(0.1, 1.5), brute = false;
    for (let i = 0; i <= 60 && !brute; i++) for (let j = 0; j <= 60; j++) { let qx = bb[0] + (bb[1] - bb[0]) * i / 60, qy = bb[2] + (bb[3] - bb[2]) * j / 60; if (Math.hypot(qx - c[0], qy - c[1]) <= r) { brute = true; break; } }
    let fast = boxDiskHit(bb, c, r), dmin = Math.hypot(clampv(c[0], bb[0], bb[1]) - c[0], clampv(c[1], bb[2], bb[3]) - c[1]);
    if (fast !== brute && Math.abs(dmin - r) > 0.05) ok = false;   // 境目ぎりぎり（格子の目の中）だけは許す
  }
  rngPop();
  check('箱と人の円の重なり判定 = 格子の総当たり（300 通り）', ok);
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
