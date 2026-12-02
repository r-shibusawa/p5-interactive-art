// ============================================
// 00 車の動き ─ 自転車モデル：前輪の角度 δ と速さ v から、車の位置と向きがどう変わるかを計算する
// 左右の 2 輪を 1 輪にまとめると、車は「自転車」と同じ式で動く：dθ/dt = v tan δ / L（L = ホイールベース）
// ハンドルを切ったまま走ると円を描き、その半径は R = L / tan δ。前輪の角度には限りがあるので、車はその場では回れない
// （左右の車輪の速さの差で回る差動二輪ロボットはシリーズ 21 の 04。あちらはその場で回れる）
// ← → ハンドル（押している間）/ ↑ アクセル / ↓ ブレーキ・バック / Z ハンドルをまっすぐ / C ハンドルを固定して円 / 1 2 3 ホイールベース / スペース 止めて真ん中へ
// ============================================

const STEER_SPEED = 0.8;                // ★ ← → を押したときにハンドルが回る速さ（rad/s）
const ACCEL = 3, BRAKE = 6;             // ★ アクセルとブレーキの強さ（m/s²）
const WB_LIST = [1.8, 2.7, 4.0];        // ★ 1 2 3 で選ぶホイールベース（小さい車・ふつうの車・長い車、m）
const DT0 = 1 / 60;                     // 1 コマの時間（s）
let ego0 = null, trailR = [], trailF = [], dlCmd = 0, wbSel = 1, groundBuf = null, vw0 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  startCircle();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); groundBuf = null; }
function resetCar() { ego0 = vehNew(0, -8, Math.PI / 2, 0, WB_LIST[wbSel]); trailR = []; trailF = []; dlCmd = 0; }
function startCircle() { resetCar(); ego0.v = 6; dlCmd = 0.35; }

function draw() {
  background(...BG);
  vw0 = { cx: Math.round((width - 470) / 2) + 20, cy: Math.round(height / 2) + 40, sc: 12 };
  drawGround();
  // ---- キーで運転
  if (keyIsDown(LEFT_ARROW)) dlCmd += STEER_SPEED * DT0;
  if (keyIsDown(RIGHT_ARROW)) dlCmd -= STEER_SPEED * DT0;
  dlCmd = clampv(dlCmd, -DMAX, DMAX);
  let acc = 0;                          // 何も押さなければ速さはそのまま（クルーズ）
  if (keyIsDown(UP_ARROW)) acc = ACCEL;
  else if (keyIsDown(DOWN_ARROW)) acc = ego0.v > 0.05 ? -BRAKE : -ACCEL;
  vehStep(ego0, dlCmd, acc, DT0, -4, 14);
  let hw = (vw0.cx - 30) / vw0.sc, hh = (height / 2 - 52) / vw0.sc;     // 画面の外に出たら反対側から
  if (Math.abs(ego0.x) > hw || Math.abs(ego0.y) > hh) {
    if (Math.abs(ego0.x) > hw) ego0.x = -Math.sign(ego0.x) * (hw - 0.5);
    if (Math.abs(ego0.y) > hh) ego0.y = -Math.sign(ego0.y) * (hh - 0.5);
    trailR = []; trailF = [];
  }
  if (Math.abs(ego0.v) > 0.01 && frameCount % 2 === 0) { trailR.push([ego0.x, ego0.y]); trailF.push(frontOf(ego0)); if (trailR.length > 900) { trailR.shift(); trailF.shift(); } }
  // ---- 回転の中心（ICR）と円
  let Rs = Math.abs(ego0.dl) > 1e-4 ? ego0.L / Math.tan(ego0.dl) : Infinity, f = frontOf(ego0);
  wPath(vw0, trailR, LANEY, 2, 200); wPath(vw0, trailF, HEADC, 1.5, 150);
  if (Math.abs(Rs) < 200) {
    let ix = ego0.x - Math.sin(ego0.th) * Rs, iy = ego0.y + Math.cos(ego0.th) * Rs;
    noFill(); stroke(...LANEY, 90); strokeWeight(1); drawingContext.setLineDash([6, 6]);
    circle(wX(vw0, ix), wY(vw0, iy), 2 * Math.abs(Rs) * vw0.sc); stroke(...HEADC, 90); circle(wX(vw0, ix), wY(vw0, iy), 2 * Math.hypot(f[0] - ix, f[1] - iy) * vw0.sc);
    drawingContext.setLineDash([]);
    stroke(...INK, 160); strokeWeight(1); line(wX(vw0, ego0.x), wY(vw0, ego0.y), wX(vw0, ix), wY(vw0, iy)); line(wX(vw0, f[0]), wY(vw0, f[1]), wX(vw0, ix), wY(vw0, iy));
    noStroke(); fill(...TAILR); circle(wX(vw0, ix), wY(vw0, iy), 9); note('回転の中心', wX(vw0, ix) + 8, wY(vw0, iy) - 6, TAILR, 12);
  }
  drawVeh(vw0, ego0, [200, 206, 216]);
  noStroke(); fill(...LANEY); circle(wX(vw0, ego0.x), wY(vw0, ego0.y), 6); fill(...HEADC); circle(wX(vw0, f[0]), wY(vw0, f[1]), 6);
  hudTitle('車の動き：自転車モデル ─ 前輪の角度と速さから、位置と向きを計算する', '← → ハンドル　↑ アクセル　↓ ブレーキ・バック　Z まっすぐ　C ハンドルを固定して円　1 2 3 ホイールベース（' + WB_LIST.join('・') + ' m）　スペース 止めて真ん中へ');
  drawPanel0(Rs);
  drawSelfTest();
}
function drawGround() {                 // 5 m ごとの薄い方眼（バッファに 1 回だけ描く）
  if (!groundBuf || groundBuf.width !== width || groundBuf.height !== height) {
    groundBuf = createGraphics(width, height); groundBuf.background(...GROUNDC); groundBuf.stroke(44, 48, 54); groundBuf.strokeWeight(1);
    for (let x = -60; x <= 60; x += 5) groundBuf.line(wX(vw0, x), 90, wX(vw0, x), height);
    for (let y = -60; y <= 60; y += 5) groundBuf.line(0, wY(vw0, y), width - 460, wY(vw0, y));
    groundBuf.noStroke(); groundBuf.fill(...BG); groundBuf.rect(width - 460, 0, 460, height); groundBuf.rect(0, 0, width, 88);
  }
  image(groundBuf, 0, 0);
}
function drawPanel0(Rs) {
  let x = width - 440, y = 104;
  panelBox(x, y, 420, height - 150);
  note('自転車モデル（後ろの車軸のまん中が基準）', x + 16, y + 28, INK, 16);
  let lines = ['dx/dt = v cos θ', 'dy/dt = v sin θ', 'dθ/dt = v tan δ / L'];
  lines.forEach((s, i) => note(s, x + 30, y + 58 + i * 24, LANEY, 16));
  note('ハンドルを固定すると dθ/dt が一定 → 円', x + 16, y + 140, DIMC, 13);
  note('半径 R = L / tan δ（後ろの車軸の円）', x + 16, y + 160, DIMC, 13);
  let rows = [['ホイールベース L', fmtN(ego0.L, 1) + ' m'], ['前輪の角度 δ', fmtN(toDeg(ego0.dl), 1) + '°'], ['速さ v', fmtN(ego0.v, 1) + ' m/s（' + fmtN(ego0.v * 3.6, 0) + ' km/h）'],
    ['向き θ', fmtN(toDeg(ego0.th), 0) + '°'], ['向きの変わる速さ', fmtN(toDeg(ego0.v * Math.tan(ego0.dl) / ego0.L), 1) + '°/s'],
    ['式の半径 R', isFinite(Rs) ? fmtN(Math.abs(Rs), 2) + ' m' : '∞（まっすぐ）']];
  let fit = trailR.length >= 40 && Math.abs(ego0.dl) > 0.02 ? circleFit(trailR.slice(-40)) : null;
  rows.push(['軌跡から測った半径', fit ? fmtN(fit.r, 2) + ' m' : '—（同じ角度で少し走る）']);
  rows.forEach((r, i) => { note(r[0], x + 16, y + 200 + i * 26, DIMC, 14); note(r[1], x + 200, y + 200 + i * 26, i >= 5 ? LANEY : INK, 15); });
  let rmin = turnRadius(ego0.L, DMAX);
  note('いちばん小さい半径（δ = ' + fmtN(toDeg(DMAX), 0) + '°）: ' + fmtN(rmin, 2) + ' m', x + 16, y + 400, ORNG, 15);
  note('前輪の角度に限りがあるので、車はその場で回れない', x + 16, y + 424, DIMC, 13);
  note('車庫入れで切り返すのはこのため（14 でためす）', x + 16, y + 444, DIMC, 13);
  let g = { x: x + 40, y: y + 486, w: 340, h: 110, x0: 0, x1: DMAX, y0: 0, y1: 30 };
  plotAxes(g, 'δ（rad）', '半径 R（m）とホイールベース', [0, 0.3, 0.6], [0, 15, 30]);
  WB_LIST.forEach((L, k) => { let pts = []; for (let d = 0.05; d <= DMAX + 1e-9; d += 0.01) if (L / Math.tan(d) <= 30) pts.push([gX(g, d), gY(g, L / Math.tan(d))]); stroke(...[DIMC, LANEY, HEADC][k]); strokeWeight(k === wbSel ? 3 : 1.5); polyline(pts); });
  if (Math.abs(ego0.dl) > 0.05) { noStroke(); fill(...TAILR); circle(gX(g, Math.abs(ego0.dl)), gY(g, Math.abs(Rs)), 8); }
  legend(40, height - 46, [[LANEY, '後ろの車軸の軌跡（内側）'], [HEADC, '前の車軸の軌跡（外側を通る）']]);
}
function circleFit(pts) {               // 点の列に円を当てはめる（x² + y² + D x + E y + F = 0 の最小二乗）
  let A = mZeros(3, 3), b = [0, 0, 0];
  for (let [x, y] of pts) { let r = [x, y, 1], z = -(x * x + y * y); for (let i = 0; i < 3; i++) { b[i] += r[i] * z; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
  let s = mSolve(A, b); if (!s) return null;
  let cx = -s[0] / 2, cy = -s[1] / 2, r2 = cx * cx + cy * cy - s[2];
  return r2 > 0 ? { cx, cy, r: Math.sqrt(r2) } : null;
}
function keyPressed() {
  if (key === 'z' || key === 'Z') dlCmd = 0;
  if (key === 'c' || key === 'C') { dlCmd = 0.35; ego0.v = 6; }   // ★ 円の角度と速さ
  if (['1', '2', '3'].includes(key)) { wbSel = +key - 1; let v = ego0.v; resetCar(); ego0.v = v; }
  if (key === ' ') resetCar();
  return false;
}

// やってみよう
// 1. C で円を描かせて、「式の半径」と「軌跡から測った半径」をくらべよう。1 2 3 でホイールベースを変えると？
// 2. ハンドルをいっぱいに切って（← を押し続ける）、いちばん小さい円を描こう。その場で向きを変えられる？
// 3. ↓ でバックしながらハンドルを切ると、車の向きはどちらに回る？ 式の v がマイナスになると dθ/dt は？
// 4. 黄（後ろの車軸）と水色（前の車軸）の軌跡、カーブで内側を通るのはどっち？（大きな車が曲がるときの「内輪差」）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let dl = 0.3, v = 5, L = WBASE, R = L / Math.tan(dl), c = vehNew(0, 0, 0, v, L); c.dl = dl;
  let T = 2 * Math.PI * R / v, n = Math.round(T / 0.01), pts = [], worst = 0;
  for (let k = 0; k < n; k++) { vehStep(c, dl, 0, T / n); pts.push([c.x, c.y]); worst = Math.max(worst, Math.abs(Math.hypot(c.x, c.y - R) - R)); }
  check('ハンドル一定で一周：どの点も中心 (0, L/tan δ) から半径 R = L / tan δ（誤差 < 1e-6 m）', worst < 1e-6);
  check('一周すると、ほぼ出発点に戻る（< 1 mm）', Math.hypot(c.x, c.y) < 1e-3);
  let fit = circleFit(pts); check('軌跡に当てはめた円の半径 = L / tan δ（相対誤差 < 1e-6）', fit && Math.abs(fit.r - R) / R < 1e-6);
  let c2 = vehNew(0, 0, 0, v, L); c2.dl = dl; for (let k = 0; k < 120; k++) vehStep(c2, dl, 0, 1 / 60);
  check('2 秒後の向き = v t tan δ / L（式どおり）', near(c2.th, wrapAng(v * 2 * Math.tan(dl) / L), 1e-9));
  let c3 = vehNew(0, 0, 0, v, L); for (let k = 0; k < 60; k++) vehStep(c3, 0, 0, 1 / 60);
  check('δ = 0 ならまっすぐ：1 秒で x = v、y = 0', near(c3.x, v, 1e-9) && near(c3.y, 0, 1e-12));
  let c4 = vehNew(0, 0, 0, 0, L); vehStep(c4, DMAX, 0, 1 / 60);
  check('ハンドルを切る速さの上限：1 コマで ≤ DRATE × dt', Math.abs(c4.dl) <= DRATE / 60 + 1e-12);
  check('いちばん小さい半径 > 0（その場では回れない）', turnRadius(L, DMAX) > L * 0.9);
  reportSelfTest();
}

// ==================================================
// ここから下は「自動運転の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の高速道路：アスファルトの濃い灰色、白い文字、車線の黄色、テールランプの赤）
const BG = [34, 36, 40];                 // 背景（夜のアスファルト）
const INK = [236, 236, 230];             // 文字（白）
const LANEY = [246, 198, 56], TAILR = [238, 70, 64], HEADC = [120, 196, 246], MINT = [120, 216, 150], LILAC = [184, 160, 240], ORNG = [246, 146, 60];
const DIMC = [150, 152, 160], PANEL = [48, 51, 57], LINEC = [84, 88, 98], ROADC = [62, 65, 71], EDGEC = [214, 214, 206], GROUNDC = [26, 29, 32];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapAng(a) { if (!isFinite(a)) return 0; a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function toDeg(a) { return a * 180 / Math.PI; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function insetDraw(x, y, w, h, fn) {    // (x, y, w, h) の四角の中だけに描く（はみ出しを切る）
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, w, h); drawingContext.clip(); fn(); drawingContext.restore(); pop();
}
// ---- 地面の座標（メートル、y は上が +）→ 画面。vw = { cx, cy, sc }（sc = 1 m あたりの画素）
function wX(vw, x) { return vw.cx + x * vw.sc; }
function wY(vw, y) { return vw.cy - y * vw.sc; }
function wPath(vw, pts, col, sw, al) {  // ワールド座標の点列を折れ線で（2 点以上のときだけ）
  if (pts.length < 2) return;
  stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2); noFill();
  beginShape(); for (let p of pts) vertex(wX(vw, p[0]), wY(vw, p[1])); endShape();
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
// ---- 運動学の自転車モデル：前の 2 輪を 1 輪、後ろの 2 輪を 1 輪にまとめた車。位置 (x, y) は後ろの車軸のまん中
//   dx/dt = v cos θ、dy/dt = v sin θ、dθ/dt = v tan δ / L（δ = 前輪の角度、L = ホイールベース = 前後の車軸の距離）
const WBASE = 2.7;                      // ★ ホイールベース L（m）
const DMAX = 0.6;                       // ★ 前輪の最大の角度（rad、約 34°）
const DRATE = 1.2;                      // ★ ハンドルを切る速さの上限（rad/s）
const VEH_LEN = 4.5, VEH_WID = 1.8, VEH_REAR = 0.9;   // 車体の長さ・幅・後ろの車軸から後ろの端まで（m）
function vehNew(x, y, th, v, L) { return { x, y, th, v: v || 0, dl: 0, L: L || WBASE, tau: 0, hint: -1 }; }
function bikeDeriv(L, s, dl) { return [s[3] * Math.cos(s[2]), s[3] * Math.sin(s[2]), s[3] * Math.tan(dl) / L]; }
function vehStep(c, dcmd, acc, dt, vmin, vmax) {  // 1 歩：ハンドルの指令 dcmd に、遅れ tau と速さの上限つきで近づけ、RK4 で進める
  let tgt = clampv(dcmd, -DMAX, DMAX), want = c.tau > 0 ? c.dl + (tgt - c.dl) * Math.min(1, dt / c.tau) : tgt;
  c.dl = clampv(c.dl + clampv(want - c.dl, -DRATE * dt, DRATE * dt), -DMAX, DMAX);
  let s = [c.x, c.y, c.th, c.v], add = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h, p[3]];
  let k1 = bikeDeriv(c.L, s, c.dl), k2 = bikeDeriv(c.L, add(s, k1, dt / 2), c.dl), k3 = bikeDeriv(c.L, add(s, k2, dt / 2), c.dl), k4 = bikeDeriv(c.L, add(s, k3, dt), c.dl);
  c.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); c.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  c.th = wrapAng(c.th + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
  c.v = clampv(c.v + (acc || 0) * dt, vmin === undefined ? -5 : vmin, vmax === undefined ? 40 : vmax);
  if (!isFinite(c.x) || !isFinite(c.y)) { c.x = 0; c.y = 0; c.v = 0; }
}
function frontOf(c) { return [c.x + c.L * Math.cos(c.th), c.y + c.L * Math.sin(c.th)]; }   // 前の車軸のまん中
function turnRadius(L, dl) { return Math.abs(dl) < 1e-9 ? Infinity : L / Math.tan(Math.abs(dl)); }  // 後ろの車軸が描く円の半径
function drawVeh(vw, c, col, opt) {     // 上から見た車（ロゴなどは描かない、ただの箱）。opt.ghost なら半透明
  opt = opt || {}; let s = vw.sc, al = opt.ghost ? 110 : 255;
  push(); translate(wX(vw, c.x), wY(vw, c.y)); rotate(-c.th);
  let L = c.L || WBASE, len = Math.max(VEH_LEN, L + 1.6), r0 = -VEH_REAR, w = VEH_WID;
  noStroke(); fill(16, 16, 18, al);                                     // タイヤ
  for (let [px, ang] of [[0, 0], [L, -(c.dl || 0)]]) for (let sy of [-1, 1]) { push(); translate(px * s, sy * w * 0.42 * s); rotate(ang); rect(-0.36 * s, -0.12 * s, 0.72 * s, 0.24 * s, 2); pop(); }
  fill(col[0], col[1], col[2], al); stroke(0, 0, 0, al * 0.6); strokeWeight(1);
  rect(r0 * s, -w / 2 * s, len * s, w * s, 0.35 * s);
  noStroke(); fill(20, 26, 34, al * 0.7); rect((L - 0.2) * s, -w * 0.4 * s, 0.7 * s, w * 0.8 * s, 2);   // 前の窓
  fill(...TAILR, al); rect(r0 * s, -w * 0.45 * s, 0.18 * s, 0.4 * s); rect(r0 * s, w * 0.05 * s, 0.18 * s, 0.4 * s);   // テールランプ
  fill(250, 246, 220, al); rect((r0 + len - 0.16) * s, -w * 0.45 * s, 0.16 * s, 0.36 * s); rect((r0 + len - 0.16) * s, w * 0.09 * s, 0.16 * s, 0.36 * s);
  pop();
}
// ---- 小さな行列の道具（配列の配列）。カルマンフィルタと最小二乗で使う
function mZeros(n, m) { let A = []; for (let i = 0; i < n; i++) A.push(new Array(m).fill(0)); return A; }
function mEye(n) { let A = mZeros(n, n); for (let i = 0; i < n; i++) A[i][i] = 1; return A; }
function mMul(A, B) { let n = A.length, k = B.length, m = B[0].length, C = mZeros(n, m); for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { let a = A[i][t]; if (a) for (let j = 0; j < m; j++) C[i][j] += a * B[t][j]; } return C; }
function mT(A) { let C = mZeros(A[0].length, A.length); for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++) C[j][i] = A[i][j]; return C; }
function mAdd(A, B, s) { s = s === undefined ? 1 : s; return A.map((r, i) => r.map((v, j) => v + s * B[i][j])); }
function mVec(A, x) { return A.map((r) => r.reduce((a, v, j) => a + v * x[j], 0)); }
function mSolve(A, b) {                 // A x = b をガウスの消去法（行の入れかえつき）で解く。b は数の列または行列。解けなければ null
  let n = A.length, multi = Array.isArray(b[0]), M = A.map((r, i) => r.concat(multi ? b[i] : [b[i]])), w = M[0].length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; if (f) for (let j = c; j < w; j++) M[r][j] -= f * M[c][j]; }
  }
  let X = M.map((r, i) => r.slice(n).map((v) => v / M[i][i]));
  return multi ? X : X.map((r) => r[0]);
}
function mInv(A) { return mSolve(A, mEye(A.length)); }
function mSym(A) { return A.map((r, i) => r.map((v, j) => 0.5 * (v + A[j][i]))); }   // 丸めの誤差で崩れた対称性を戻す
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  if (g.y0 < 0 && g.y1 > 0) { stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); }
  noStroke(); textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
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
function lossPlot(g, hist, col, lab) {  // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', lab || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
