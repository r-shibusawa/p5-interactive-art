// ============================================
// 05 カメラとレーダーを合わせる ─ 前の車がどこにいるか。カメラは「向き」が得意（距離は見かけの大きさからなので苦手）、
// レーダーは「距離」が得意（向きは苦手）。それぞれの誤差を楕円（共分散）で表し、カルマンフィルタで合わせると、どちらか 1 つより小さくなる
//   合わせた共分散 P = (P_カメラ⁻¹ + P_レーダー⁻¹)⁻¹（情報 = 共分散の逆行列 を足す）。追跡には等速モデルのカルマンフィルタ（シリーズ 21 の 11 は 1 つのセンサ）
// 1 カメラだけ / 2 レーダーだけ / 3 両方 / ↑↓ 前の車までの距離 / ← → ノイズの大きさ / スペース 一時停止
// ============================================

const CAM_SB = 0.5 * Math.PI / 180, CAM_SR = 0.10;   // ★ カメラ：向きの誤差（0.5°）、距離の誤差（距離の 10%）
const RAD_SB = 3 * Math.PI / 180, RAD_SR = 0.3;      // ★ レーダー：向きの誤差（3°）、距離の誤差（0.3 m）
const NOISE_LIST = [0.5, 1, 2];         // ★ ← → で選ぶノイズの倍率
const DT5 = 1 / 20;                     // 測定は 1 秒に 20 回
let mode5 = 3, dist5 = 30, nzSel = 1, paused5 = false, tgt5 = null, kf5 = null, t5 = 0, meas5 = [], est5 = [], errs5 = [], acc5 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(505); reset5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset5() { t5 = 0; tgtMove(0); kf5 = kfNew([tgt5.x, tgt5.y, 0, 0], [[25, 0, 0, 0], [0, 25, 0, 0], [0, 0, 25, 0], [0, 0, 0, 25]]); meas5 = []; est5 = []; errs5 = []; }
function tgtMove(t) {                   // 前の車の本当の動き（左右にゆれ、距離もゆっくり変わる）。x = 横（右が +）、y = 前
  let y = dist5 + 0.25 * dist5 * Math.sin(t * 0.31), x = 3.5 * Math.sin(t * 0.5);
  tgt5 = { x, y, vx: 1.75 * Math.cos(t * 0.5), vy: 0.0775 * dist5 * Math.cos(t * 0.31) };
}
function polarCov(r, b, sr, sb) {      // 距離 r・向き b の誤差 → 平面（x = r sin b, y = r cos b）の共分散 J diag(sr², sb²) Jᵀ
  let J = [[Math.sin(b), r * Math.cos(b)], [Math.cos(b), -r * Math.sin(b)]];
  return mMul(mMul(J, [[sr * sr, 0], [0, sb * sb]]), mT(J));
}
function sensorCov(kind, r, b, k) { return kind === 'cam' ? polarCov(r, b, CAM_SR * r * k, CAM_SB * k) : polarCov(r, b, RAD_SR * k, RAD_SB * k); }
function measure(kind, k) {            // 本当の位置にノイズを足した測定 → 平面の点
  let r = Math.hypot(tgt5.x, tgt5.y), b = Math.atan2(tgt5.x, tgt5.y);
  let rm = r + randn() * (kind === 'cam' ? CAM_SR * r : RAD_SR) * k, bm = b + randn() * (kind === 'cam' ? CAM_SB : RAD_SB) * k;
  rm = Math.max(0.5, rm);
  return { kind, x: rm * Math.sin(bm), y: rm * Math.cos(bm), R: sensorCov(kind, rm, bm, k) };
}
function fuse2(P1, P2) { return mInv(mAdd(mInv(P1), mInv(P2))); }
function step5() {
  t5 += DT5; tgtMove(t5); let k = NOISE_LIST[nzSel], m = cvModel(DT5, 4);
  kfPredict(kf5, m.F, m.Q);
  for (let kind of ['cam', 'rad']) {
    if ((kind === 'cam' && mode5 === 2) || (kind === 'rad' && mode5 === 1)) continue;
    let z = measure(kind, k); meas5.push(z); if (meas5.length > 120) meas5.shift();
    kfUpdate(kf5, [z.x, z.y], [[1, 0, 0, 0], [0, 1, 0, 0]], z.R);
  }
  if (!kf5.x.every(isFinite)) reset5();
  est5.push([kf5.x[0], kf5.x[1]]); if (est5.length > 100) est5.shift();
  errs5.push(Math.hypot(kf5.x[0] - tgt5.x, kf5.x[1] - tgt5.y)); if (errs5.length > 100) errs5.shift();
}

function draw() {
  background(...BG);
  hudTitle('カメラとレーダーを合わせる：誤差の楕円と、カルマンフィルタ', '1 カメラだけ　2 レーダーだけ　3 両方（いま ' + ['', 'カメラだけ', 'レーダーだけ', '両方'][mode5] + '）　↑↓ 距離（いま ' + dist5 + ' m）　← → ノイズ × ' + NOISE_LIST[nzSel] + '　スペース 一時停止');
  if (!paused5) { acc5 += deltaTime / 1000; let n = 0; while (acc5 >= DT5 && n < 4) { step5(); acc5 -= DT5; n++; } if (acc5 > DT5) acc5 = 0; }
  // ---- 左：上から見た道（自分の車は下、前の車は上）
  let aw = width - 500, sc = Math.min(aw / 24, (height - 150) / (dist5 * 1.35 + 6)), vw = { cx: 20 + aw / 2, cy: height - 50, sc };
  noStroke(); fill(...ROADC); rect(wX(vw, -5.25), 92, 10.5 * sc, height - 92);
  stroke(...EDGEC); strokeWeight(2); for (let x of [-5.25, 5.25]) line(wX(vw, x), 92, wX(vw, x), height);
  stroke(...LANEY); drawingContext.setLineDash([12, 12]); for (let x of [-1.75, 1.75]) line(wX(vw, x), 92, wX(vw, x), height); drawingContext.setLineDash([]);
  drawVeh(vw, { x: 0, y: -VEH_REAR - 1, th: Math.PI / 2, dl: 0, L: WBASE }, [200, 206, 216]);
  drawVeh(vw, { x: tgt5.x, y: tgt5.y - 2, th: Math.PI / 2 + Math.atan2(-tgt5.vx, Math.max(1, tgt5.vy + 8)), dl: 0, L: WBASE }, [130, 136, 150], { ghost: true });
  for (let z of meas5) { noStroke(); fill(...(z.kind === 'cam' ? LANEY : TAILR), 150); circle(wX(vw, z.x), wY(vw, z.y), 5); }
  let k = NOISE_LIST[nzSel], r = Math.hypot(tgt5.x, tgt5.y), b = Math.atan2(tgt5.x, tgt5.y), Pc = sensorCov('cam', r, b, k), Pr = sensorCov('rad', r, b, k), Pf = fuse2(Pc, Pr);
  if (mode5 !== 2) drawEllipse(vw, tgt5.x, tgt5.y, Pc, 2, LANEY, 2);
  if (mode5 !== 1) drawEllipse(vw, tgt5.x, tgt5.y, Pr, 2, TAILR, 2);
  if (mode5 === 3 && Pf) drawEllipse(vw, tgt5.x, tgt5.y, Pf, 2, MINT, 3);
  wPath(vw, est5, HEADC, 2);
  drawEllipse(vw, kf5.x[0], kf5.x[1], [[kf5.P[0][0], kf5.P[0][1]], [kf5.P[1][0], kf5.P[1][1]]], 2, HEADC, 1.5);
  noStroke(); fill(...HEADC); circle(wX(vw, kf5.x[0]), wY(vw, kf5.x[1]), 8);
  legend(30, 112, [[LANEY, 'カメラの測定と誤差の楕円（2σ）'], [TAILR, 'レーダーの測定と誤差の楕円（2σ）'], [MINT, '1 回の測定どうしを合わせた楕円'], [HEADC, 'カルマンフィルタで追った位置']]);
  // ---- 右：数で見る
  let x = width - 460, y = 100; panelBox(x, y, 440, 330);
  note('前の車の位置の誤差（1σ、m）', x + 14, y + 26, INK, 15);
  let along = [Math.sin(b), Math.cos(b)], across = [Math.cos(b), -Math.sin(b)], sd = (P, e) => P ? Math.sqrt(Math.max(0, e[0] * (P[0][0] * e[0] + P[0][1] * e[1]) + e[1] * (P[1][0] * e[0] + P[1][1] * e[1]))) : NaN;
  note('距離の向き', x + 190, y + 56, DIMC, 13); note('横の向き', x + 320, y + 56, DIMC, 13);
  [['カメラ', Pc, LANEY], ['レーダー', Pr, TAILR], ['合わせると', Pf, MINT]].forEach(([nm, P, col], i) => {
    note(nm, x + 14, y + 86 + i * 30, col, 15); note(fmtN(sd(P, along), 2), x + 190, y + 86 + i * 30, col, 15); note(fmtN(sd(P, across), 2), x + 320, y + 86 + i * 30, col, 15);
  });
  note('どちらの向きでも「合わせると」がいちばん小さい', x + 14, y + 190, MINT, 13);
  note('得意な向きは得意なセンサに、まかせる重みが自動で決まる', x + 14, y + 210, DIMC, 13);
  note('（カルマンゲイン K = P Hᵀ (H P Hᵀ + R)⁻¹）', x + 14, y + 230, DIMC, 13);
  let rm = Math.sqrt(meanOf(errs5.map((e) => e * e)));
  note('追った位置の誤差（最近 5 秒の RMS）: ' + fmtN(rm, 2) + ' m', x + 14, y + 270, HEADC, 15);
  note('1 2 3 で切りかえて、この数をくらべよう', x + 14, y + 294, DIMC, 13);
  let g = { x: x + 40, y: y + 380, w: 380, h: 150, x0: 0, x1: 100, y0: 0, y1: 4 };
  plotAxes(g, '最近 5 秒', '追った位置の誤差（m）', [], [0, 2, 4]);
  drawCurve(g, errs5, HEADC, 2);
  if (paused5) note('一時停止中', 30, height - 20, ORNG, 16);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { mode5 = +key; errs5 = []; }
  if (key === UP_ARROW) { dist5 = Math.min(60, dist5 + 10); reset5(); }
  if (key === DOWN_ARROW) { dist5 = Math.max(10, dist5 - 10); reset5(); }
  if (key === RIGHT_ARROW) { nzSel = Math.min(2, nzSel + 1); errs5 = []; }
  if (key === LEFT_ARROW) { nzSel = Math.max(0, nzSel - 1); errs5 = []; }
  if (key === ' ') paused5 = !paused5;
  return false;
}

// やってみよう
// 1. 1・2・3 で切りかえて、追った位置の誤差をくらべよう。どれがいちばん小さい？
// 2. ↑ で 60 m 先にすると、カメラとレーダーの楕円の形はどう変わる？（距離が遠いと、向きの誤差は横の長さに効く）
// 3. CAM_SR を 0.02 にすると（距離もわかるカメラ）、合わせたときの得は減る？
// 4. カメラで「向き」、レーダーで「距離」を測るのは、人の目と耳ではどんな組み合わせに似ている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r = 30, b = 0.2, Pc = sensorCov('cam', r, b, 1), Pr = sensorCov('rad', r, b, 1), Pf = fuse2(Pc, Pr);
  let kf = kfNew([0, 0], Pc); kfUpdate(kf, [0, 0], mEye(2), Pr);
  check('情報の足し算 (P1⁻¹ + P2⁻¹)⁻¹ = カルマンフィルタの更新で求めた共分散', Math.max(...[0, 1].flatMap((i) => [0, 1].map((j) => Math.abs(kf.P[i][j] - Pf[i][j])))) < 1e-9);
  let ok = true;
  for (let a = 0; a < Math.PI; a += Math.PI / 12) { let e = [Math.cos(a), Math.sin(a)], q = (P) => e[0] * (P[0][0] * e[0] + P[0][1] * e[1]) + e[1] * (P[1][0] * e[0] + P[1][1] * e[1]); if (q(Pf) > Math.min(q(Pc), q(Pr)) + 1e-12) ok = false; }
  check('どの向き（15° おき 12 方向、距離と横の向きをふくむ）でも、合わせた分散 ≤ 2 つのセンサの小さい方', ok);
  check('合わせた共分散は対称で正定値', near(Pf[0][1], Pf[1][0], 1e-12) && Pf[0][0] > 0 && Pf[0][0] * Pf[1][1] - Pf[0][1] ** 2 > 0);
  let h = 1e-6, fx = (rr, bb) => [rr * Math.sin(bb), rr * Math.cos(bb)], J = [[Math.sin(b), r * Math.cos(b)], [Math.cos(b), -r * Math.sin(b)]];
  let dr = fx(r + h, b).map((v, i) => (v - fx(r - h, b)[i]) / (2 * h)), db = fx(r, b + h).map((v, i) => (v - fx(r, b - h)[i]) / (2 * h));
  check('極座標 → 平面のヤコビアン = 中心差分', Math.abs(dr[0] - J[0][0]) + Math.abs(dr[1] - J[1][0]) + Math.abs(db[0] - J[0][1]) + Math.abs(db[1] - J[1][1]) < 1e-6);
  rngPush(77); let keep = tgt5; tgt5 = { x: r * Math.sin(b), y: r * Math.cos(b), vx: 0, vy: 0 }; let se = [0, 0, 0];
  for (let k = 0; k < 2000; k++) { let c = measure('cam', 1), d = measure('rad', 1), F = fuse2(c.R, d.R), wc = mMul(F, mInv(c.R)), wd = mMul(F, mInv(d.R));
    let fxv = wc[0][0] * c.x + wc[0][1] * c.y + wd[0][0] * d.x + wd[0][1] * d.y, fyv = wc[1][0] * c.x + wc[1][1] * c.y + wd[1][0] * d.x + wd[1][1] * d.y;
    se[0] += (c.x - tgt5.x) ** 2 + (c.y - tgt5.y) ** 2; se[1] += (d.x - tgt5.x) ** 2 + (d.y - tgt5.y) ** 2; se[2] += (fxv - tgt5.x) ** 2 + (fyv - tgt5.y) ** 2; }
  tgt5 = keep; rngPop();
  check('2000 回の測定で、合わせた位置の平均二乗誤差 < どちらか一方の半分', se[2] < 0.5 * Math.min(se[0], se[1]));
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
// ---- カルマンフィルタ：予測 x ← F x、P ← F P Fᵀ + Q ／ 更新 K = P Hᵀ (H P Hᵀ + R)⁻¹、x ← x + K (z − H x)、P ← (I − K H) P
function kfNew(x, P) { return { x: x.slice(), P: P.map((r) => r.slice()) }; }
function kfPredict(kf, F, Q) { kf.x = mVec(F, kf.x); kf.P = mSym(mAdd(mMul(mMul(F, kf.P), mT(F)), Q)); }
function kfUpdate(kf, z, H, R) {
  let y = z.map((v, i) => v - mVec(H, kf.x)[i]), S = mAdd(mMul(mMul(H, kf.P), mT(H)), R), Si = mInv(S);
  if (!Si) return null;
  let K = mMul(mMul(kf.P, mT(H)), Si);
  kf.x = kf.x.map((v, i) => v + K[i].reduce((a, k, j) => a + k * y[j], 0));
  kf.P = mSym(mMul(mAdd(mEye(kf.x.length), mMul(K, H), -1), kf.P));
  return { y, S };
}
function cvModel(dt, qa) {             // 等速モデル（状態 [x, y, vx, vy]）。qa = 加速度のゆらぎの大きさ
  let F = [[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]], a = dt ** 4 / 4 * qa, b = dt ** 3 / 2 * qa, c = dt * dt * qa;
  return { F, Q: [[a, 0, b, 0], [0, a, 0, b], [b, 0, c, 0], [0, b, 0, c]] };
}
function ellipse2(P) {                  // 2 × 2 の共分散 → 楕円の半径 2 つ（1σ）と向き
  let a = P[0][0], b = P[0][1], d = P[1][1], tr2 = (a + d) / 2, q = Math.sqrt(Math.max(0, ((a - d) / 2) ** 2 + b * b));
  return { r1: Math.sqrt(Math.max(0, tr2 + q)), r2: Math.sqrt(Math.max(0, tr2 - q)), ang: 0.5 * Math.atan2(2 * b, a - d) };
}
function drawEllipse(vw, x, y, P, k, col, sw) {   // k σ の楕円
  let e = ellipse2(P); push(); translate(wX(vw, x), wY(vw, y)); rotate(-e.ang); noFill(); stroke(...col); strokeWeight(sw || 2);
  ellipse(0, 0, 2 * k * e.r1 * vw.sc, 2 * k * e.r2 * vw.sc); pop();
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
