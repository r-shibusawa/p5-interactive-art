// ============================================
// 04 先を見て制御する ─ モデル予測制御（MPC）。道の曲がり方（曲率）を数秒先まで読み、横ずれ ey と向きのずれ eψ の予測から
// 「これからのハンドルの列」を、ずれ・ハンドルの変化の 2 乗の和が最小になるように選ぶ（最小二乗 → 連立方程式 1 回）
//   ey(k+1) = ey + v dt eψ + v² dt²/2 (u − κ)、eψ(k+1) = eψ + v dt (u − κ)　（u = tan δ / L = 車が描く曲率、κ = 道の曲率）
// ハンドルの角度の制限は、射影勾配法（はみ出したら箱の中に戻す、をくり返す）で守る。最初の 1 つだけ使い、次のコマで解き直す
// 緑 = MPC、黄 = 純追従法（01）。急なカーブの手前で、MPC は早めに曲がり始める（ランダムに試す MPC はシリーズ 76 の 04）
// ↑↓ 先を読む歩数 N / ← → 速さ / C ハンドルの角度の制限を厳しく ⇔ ふつう / P 純追従法の車を表示 / R 最初から
// ============================================

const DTM = 0.1;                        // ★ 予測の 1 歩（s）
const N_LIST = [3, 5, 10, 20, 30];      // ★ 先を読む歩数（× 0.1 s）
const QY = 1, QPSI = 3, RU = 0.5, RD = 300;   // ★ 重み：横ずれ・向きのずれ・道の曲率との差・ハンドルの変化（なめらかさ）
const DMAX_TIGHT = 0.25;                // ★ C で使う厳しいハンドルの制限（rad）
let tr4 = null, mpcCar = null, ppCar = null, nSel = 3, v4 = 10, tight = false, showPP = true, plan4 = null, hist4 = [], trailM = [], trailP = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  tr4 = trkMake(7, 9, 70, 45, 0.3, 4);
  restart4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart4() {
  mpcCar = trkStart(tr4, 0, 1.0); ppCar = trkStart(tr4, 0, 1.0);
  for (let c of [mpcCar, ppCar]) { c.v = v4; c.tau = 0.1; }
  hist4 = []; trailM = []; trailP = []; plan4 = null;
}
// ---- MPC の行列を作る：予測 x = c + Γ u（x = [ey1, eψ1, ey2, eψ2, …]）
function mpcBuild(x0, kap, v, uPrev) {
  let N = kap.length, a = v * DTM, b = v * v * DTM * DTM / 2, G = mZeros(2 * N, N), c = [];
  let ey = x0[0], ep = x0[1];
  for (let k = 0; k < N; k++) { ey = ey + a * ep - b * kap[k]; ep = ep - a * kap[k]; c.push(ey, ep); }   // u = 0 のときの予測
  for (let j = 0; j < N; j++) { let gy = b, gp = a; for (let k = j; k < N; k++) { G[2 * k][j] = gy; G[2 * k + 1][j] = gp; gy = gy + a * gp; } }   // u_j を 1 増やしたときの影響
  let H = mZeros(N, N), g = new Array(N).fill(0), q = (r) => r % 2 === 0 ? QY : QPSI;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) { let s = 0; for (let r = 0; r < 2 * N; r++) s += G[r][i] * q(r) * G[r][j]; H[i][j] = s; }
    let s = 0; for (let r = 0; r < 2 * N; r++) s += G[r][i] * q(r) * c[r]; g[i] = s - RU * kap[i];
  }
  for (let i = 0; i < N; i++) { H[i][i] += RU + RD * (i + 1 < N ? 2 : 1); if (i + 1 < N) { H[i][i + 1] -= RD; H[i + 1][i] -= RD; } }   // なめらかさの項
  g[0] -= RD * uPrev;
  return { H, g, G, c, kap, uPrev, N };
}
function mpcCost(P, u) {               // 予測を 1 歩ずつたどって測る損失（式とは別の計算で確かめる用）
  let a = v4Of(P) * DTM, b = a * a / 2, ey = P.x0[0], ep = P.x0[1], J = 0;
  for (let k = 0; k < P.N; k++) { ey = ey + a * ep + b * (u[k] - P.kap[k]); ep = ep + a * (u[k] - P.kap[k]); J += QY * ey * ey + QPSI * ep * ep + RU * (u[k] - P.kap[k]) ** 2 + RD * (u[k] - (k ? u[k - 1] : P.uPrev)) ** 2; }
  return J / 2;
}
function v4Of(P) { return P.v; }
function mpcClosed(P) { return mSolve(P.H, P.g.map((x) => -x)); }   // 制限なし：H u = −g を解く（最小二乗の答え）
function mpcBox(P, umax, iters, u0) {   // 制限つき：加速つきの射影勾配法（FISTA）。歩幅は 1 / H のいちばん大きい固有値
  let N = P.N, w = new Array(N).fill(1), lam = 1;
  for (let it = 0; it < 30; it++) { let z = mVec(P.H, w), n = Math.hypot(...z); lam = n; w = z.map((x) => x / (n || 1)); }
  let u = (u0 || new Array(N).fill(0)).map((x) => clampv(x, -umax, umax)), y = u.slice(), t = 1;
  for (let it = 0; it < iters; it++) {
    let gr = mVec(P.H, y).map((x, i) => x + P.g[i]), un = y.map((x, i) => clampv(x - gr[i] / lam, -umax, umax)), tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    y = un.map((x, i) => x + (t - 1) / tn * (x - u[i])); u = un; t = tn;
  }
  return u;
}
function mpcPlan(c, tr, N, dmax) {      // いまの車から問題を作って解く
  let q = trkNear(tr, c.x, c.y, c.hint); c.hint = q.i;
  let kap = []; for (let k = 0; k < N; k++) kap.push(trkAt(tr, q.s + c.v * DTM * (k + 0.5))[3]);
  let P = mpcBuild([q.ey, wrapAng(c.th - q.ang)], kap, c.v, Math.tan(c.dl) / c.L); P.x0 = [q.ey, wrapAng(c.th - q.ang)]; P.v = c.v; P.s0 = q.s;
  let umax = Math.tan(dmax) / c.L, uc = mpcClosed(P) || new Array(N).fill(0);
  let u = uc.every((x) => Math.abs(x) <= umax) ? uc : mpcBox(P, umax, 150, uc);
  return { P, u, uc, umax, ey: q.ey };
}

function draw() {
  background(...BG);
  let dmax = tight ? DMAX_TIGHT : DMAX, N = N_LIST[nSel];
  hudTitle('先を見て制御する：モデル予測制御（MPC）', '↑↓ 先を読む歩数（いま ' + N + ' 歩 = ' + fmtN(N * DTM, 1) + ' 秒）　← → 速さ（いま ' + v4 + ' m/s）　C ハンドルの制限（いま ' + fmtN(toDeg(dmax), 0) + '°）　P 純追従法の車 ' + (showPP ? '表示' : 'なし') + '　R 最初から');
  for (let c of [mpcCar, ppCar]) c.v = v4;
  plan4 = mpcPlan(mpcCar, tr4, N, dmax);
  vehStep(mpcCar, clampv(Math.atan(mpcCar.L * plan4.u[0]), -dmax, dmax), 0, 1 / 60);
  let r = ppSteer(ppCar, tr4, 6); vehStep(ppCar, clampv(r.dl, -dmax, dmax), 0, 1 / 60);
  hist4.push([plan4.ey, r.ey, mpcCar.dl, ppCar.dl, trkNear(tr4, mpcCar.x, mpcCar.y, mpcCar.hint).kap]); if (hist4.length > 600) hist4.shift();
  if (frameCount % 3 === 0) { trailM.push([mpcCar.x, mpcCar.y]); trailP.push([ppCar.x, ppCar.y]); if (trailM.length > 150) { trailM.shift(); trailP.shift(); } }
  for (let [c, col] of [[mpcCar, MINT], [ppCar, LANEY]]) { let q = trkNear(tr4, c.x, c.y, c.hint); if (Math.abs(q.ey) > tr4.hw + 2) { let d = trkStart(tr4, q.s + 5, 0); d.v = v4; d.tau = 0.1; Object.assign(c, d); } }
  let vw = fitView(tr4, 20, 92, width - 500, height - 100);
  drawTrk(tr4, vw, width, height);
  if (showPP) { wPath(vw, trailP, LANEY, 2, 140); drawVeh(vw, ppCar, LANEY); }
  wPath(vw, trailM, MINT, 2, 140);
  // 予測した道すじ（横ずれの予測を、道の上の点に戻す）
  let pts = [], P = plan4.P, a = P.v * DTM, ey = P.x0[0], ep = P.x0[1];
  for (let k = 0; k < P.N; k++) { ey = ey + a * ep + a * a / 2 * (plan4.u[k] - P.kap[k]); ep = ep + a * (plan4.u[k] - P.kap[k]); let p = trkAt(tr4, P.s0 + P.v * DTM * (k + 1)); pts.push([p[0] - Math.sin(p[2]) * ey, p[1] + Math.cos(p[2]) * ey]); }
  wPath(vw, [[mpcCar.x, mpcCar.y]].concat(pts), TAILR, 3);
  for (let p of pts) { noStroke(); fill(...TAILR); circle(wX(vw, p[0]), wY(vw, p[1]), 5); }
  drawVeh(vw, mpcCar, MINT);
  // ---- 右：これからの曲率（道）と、MPC が選んだハンドルの列
  let px = width - 460, g = { x: px + 50, y: 130, w: 390, h: 210, x0: 0, x1: Math.max(N, 1), y0: -0.4, y1: 0.4 };
  plotAxes(g, 'これからの歩数（× 0.1 s）', '曲率（1/m）：白 = 道、赤 = MPC のハンドル', [0, N], [-0.4, 0, 0.4]);
  let pk = [], pu = []; for (let k = 0; k < N; k++) { pk.push([gX(g, k + 0.5), gY(g, P.kap[k])]); pu.push([gX(g, k + 0.5), gY(g, plan4.u[k])]); }
  stroke(...INK); strokeWeight(2); polyline(pk); stroke(...TAILR); strokeWeight(2.5); polyline(pu);
  stroke(...ORNG); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(g.x, gY(g, plan4.umax), g.x + g.w, gY(g, plan4.umax)); line(g.x, gY(g, -plan4.umax), g.x + g.w, gY(g, -plan4.umax)); drawingContext.setLineDash([]);
  note('オレンジの点線 = ハンドルの制限', px + 10, g.y + g.h + 50, DIMC, 13); note('赤（ハンドル）は、白（道）が変わるより先に動き出す', px + 10, g.y + g.h + 70, DIMC, 13);
  let clipped = plan4.uc.some((x) => Math.abs(x) > plan4.umax + 1e-12);
  note(clipped ? '制限にかかった → 射影勾配法で解いた' : '制限にかからない → 連立方程式の答えそのまま', px + 10, g.y + g.h + 92, clipped ? ORNG : MINT, 14);
  let g2 = { x: px + 50, y: 490, w: 390, h: 150, x0: 0, x1: 600, y0: -3, y1: 3 };
  plotAxes(g2, '最近の 10 秒', '横ずれ（m）：緑 = MPC、黄 = 純追従法', [], [-3, 0, 3]);
  drawCurve(g2, hist4.map((h) => h[0]), MINT, 2); if (showPP) drawCurve(g2, hist4.map((h) => h[1]), LANEY, 1.5);
  let rm = Math.sqrt(meanOf(hist4.map((h) => h[0] * h[0]))), rp = Math.sqrt(meanOf(hist4.map((h) => h[1] * h[1])));
  note('横ずれ（RMS）MPC ' + fmtN(rm, 2) + ' m ／ 純追従法 ' + fmtN(rp, 2) + ' m', px + 10, g2.y + g2.h + 52, INK, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) nSel = Math.min(N_LIST.length - 1, nSel + 1);
  if (key === DOWN_ARROW) nSel = Math.max(0, nSel - 1);
  if (key === RIGHT_ARROW) v4 = Math.min(20, v4 + 2);
  if (key === LEFT_ARROW) v4 = Math.max(2, v4 - 2);
  if (key === 'c' || key === 'C') tight = !tight;
  if (key === 'p' || key === 'P') showPP = !showPP;
  if (key === 'r' || key === 'R') restart4();
  return false;
}

// やってみよう
// 1. ↓ で先を読む歩数を 3（0.3 秒）にすると、急なカーブでどうなる？ 30 歩（3 秒）では？
// 2. 右上のグラフ：赤（MPC のハンドル）は、白（道の曲率）が変わる何歩くらい前から動く？
// 3. C で制限を厳しくすると、カーブの手前でどう走り方を変える？ 純追従法（P）とくらべよう
// 4. ★ の RD（ハンドルの変化の重み）を 10 や 3000 にすると、動き方は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let N = 20, kap = []; for (let k = 0; k < N; k++) kap.push(k < 8 ? 0 : 0.12);
  let P = mpcBuild([0.8, -0.1], kap, 10, 0.02); P.x0 = [0.8, -0.1]; P.v = 10;
  let u = mpcClosed(P), res = Math.max(...mVec(P.H, u).map((x, i) => Math.abs(x + P.g[i])));
  check('制限なしの答え：H u = −g を満たす（残差 < 1e-8）', res < 1e-8);
  let worst = 0, h = 1e-6;
  for (let i = 0; i < N; i += 3) { let up = u.slice(), um = u.slice(); up[i] += h; um[i] -= h; worst = Math.max(worst, Math.abs(mpcCost(P, up) - mpcCost(P, um)) / (2 * h)); }
  check('1 歩ずつたどって測った損失の勾配が、その答えで 0（中心差分 < 1e-4）= 最小二乗の閉じた式と一致', worst < 1e-4);
  let du = u.map((x, i) => x + 0.01 * Math.sin(i)); check('少しずらした列より損失が小さい', mpcCost(P, u) < mpcCost(P, du));
  let ub = mpcBox(P, 10, 3000), diff = Math.max(...ub.map((x, i) => Math.abs(x - u[i])));
  check('制限がゆるい（箱が大きい）とき、射影勾配法の答え = 閉じた式の答え（差 < 1e-4）', diff < 1e-4);
  let um2 = Math.tan(DMAX_TIGHT) / WBASE * 0.5, ut = mpcBox(P, um2, 3000), naive = u.map((x) => clampv(x, -um2, um2));
  check('制限がきついとき：全部の |u| ≤ 上限、損失は「答えをただ切った列」以下', ut.every((x) => Math.abs(x) <= um2 + 1e-12) && mpcCost(P, ut) <= mpcCost(P, naive) + 1e-12);
  let t = trkMake(7, 9, 70, 45, 0.3, 4), c = trkStart(t, 0, 1.0); c.v = 10; c.tau = 0.1; let mx = 0;
  for (let k = 0; k < 900; k++) { let pl = mpcPlan(c, t, 20, DMAX); vehStep(c, Math.atan(c.L * pl.u[0]), 0, 1 / 60); if (k > 120) mx = Math.max(mx, Math.abs(pl.ey)); }
  check('コースを 10 m/s で 15 秒：MPC の横ずれはいつも < 1 m', mx < 1);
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
// ---- 種つきの閉じたコース：まわりに置いた点をカトマル・ロム曲線（3 次の補間）でなめらかにつなぎ、0.5 m ごとの点に並べ直す
// tr = { n, ds, len, px, py, ang（向き）, kap（曲率 = 1/半径、左に曲がると +）, hw（道の半分の幅）}
function trkMake(seed, nCtrl, rx, ry, amp, hw) {
  rngPush(seed); let cp = [];
  for (let i = 0; i < nCtrl; i++) { let a = 2 * Math.PI * i / nCtrl, r = 1 + amp * (rnd() * 2 - 1); cp.push([rx * r * Math.cos(a), ry * r * Math.sin(a)]); }
  rngPop();
  return trkFromCtrl(cp, hw);
}
function trkFromCtrl(cp, hw) {
  let dense = [], m = cp.length, sub = 40;
  for (let i = 0; i < m; i++) {
    let p0 = cp[(i - 1 + m) % m], p1 = cp[i], p2 = cp[(i + 1) % m], p3 = cp[(i + 2) % m];
    for (let k = 0; k < sub; k++) {
      let t = k / sub, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let cum = [0]; for (let i = 1; i <= dense.length; i++) { let a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let total = cum[dense.length], n = Math.max(8, Math.round(total / 0.5)), ds = total / n, px = new Float64Array(n), py = new Float64Array(n), j = 0;
  for (let i = 0; i < n; i++) {
    let s = i * ds; while (j < dense.length - 1 && cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % dense.length], u = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    px[i] = a[0] + (b[0] - a[0]) * u; py[i] = a[1] + (b[1] - a[1]) * u;
  }
  let ang = new Float64Array(n), kap = new Float64Array(n);
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; ang[i] = Math.atan2(py[b] - py[a], px[b] - px[a]); }
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; kap[i] = wrapAng(ang[b] - ang[a]) / (2 * ds); }
  let tr = { n, ds, len: total, px, py, ang, kap, hw: hw || 4, mask: null };
  trkBuildMask(tr); return tr;
}
function trkIdx(tr, i) { return ((Math.round(i) % tr.n) + tr.n) % tr.n; }
function trkNear(tr, x, y, hint) {     // いちばん近い中心線の点 i、左を + とした横ずれ ey、その点の向き。hint があればその近くだけさがす
  let best = 0, bd = Infinity, n = tr.n;
  if (hint >= 0 && hint < n) { for (let k = -60; k <= 60; k++) { let i = (hint + k + n) % n, d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  if (!(hint >= 0 && hint < n) || bd > 36) { bd = Infinity; for (let i = 0; i < n; i++) { let d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  let a = tr.ang[best], ey = -(x - tr.px[best]) * Math.sin(a) + (y - tr.py[best]) * Math.cos(a), along = (x - tr.px[best]) * Math.cos(a) + (y - tr.py[best]) * Math.sin(a);
  return { i: best, ey, s: best * tr.ds + along, ang: a, kap: tr.kap[best] };
}
function trkAt(tr, s) {                // 道に沿った距離 s の点（間を直線で補う）→ [x, y, 向き, 曲率]
  let L = tr.len; s = ((s % L) + L) % L; let f = s / tr.ds, i = Math.floor(f) % tr.n, j = (i + 1) % tr.n, u = f - Math.floor(f);
  return [tr.px[i] + (tr.px[j] - tr.px[i]) * u, tr.py[i] + (tr.py[j] - tr.py[i]) * u, tr.ang[i] + wrapAng(tr.ang[j] - tr.ang[i]) * u, tr.kap[i] + (tr.kap[j] - tr.kap[i]) * u];
}
function trkStart(tr, s0, ey) { let p = trkAt(tr, s0); return vehNew(p[0] - Math.sin(p[2]) * (ey || 0), p[1] + Math.cos(p[2]) * (ey || 0), p[2], 0); }
// ---- 道の地図（0.5 m の升目。道の上なら 1）。距離センサの光線はこの地図の上を進めて、道の外に出たところで止める
function trkBuildMask(tr) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let res = 0.5, pad = tr.hw + 30, gx = Math.ceil((x1 - x0 + 2 * pad) / res), gy = Math.ceil((y1 - y0 + 2 * pad) / res), m = new Uint8Array(gx * gy), r = Math.ceil(tr.hw / res);
  for (let i = 0; i < tr.n; i++) {
    let cx = Math.round((tr.px[i] - x0 + pad) / res), cy = Math.round((tr.py[i] - y0 + pad) / res);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx * dx + dy * dy) * res * res <= tr.hw * tr.hw) { let X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < gx && Y < gy) m[Y * gx + X] = 1; }
  }
  tr.mask = { m, gx, gy, x0: x0 - pad, y0: y0 - pad, res };
}
function trkOnRoad(tr, x, y) { let k = tr.mask, X = Math.round((x - k.x0) / k.res), Y = Math.round((y - k.y0) / k.res); return X >= 0 && Y >= 0 && X < k.gx && Y < k.gy && k.m[Y * k.gx + X] === 1; }
function rayDist(tr, x, y, a, maxR, obs) {   // (x, y) から向き a へ、道の外か障害物（obs = [[x, y, 半径], …]）に当たるまでの距離（最大 maxR）
  let c = Math.cos(a), s = Math.sin(a);
  for (let d = 0.25; d <= maxR; d += 0.25) {
    let px = x + c * d, py = y + s * d;
    if (!trkOnRoad(tr, px, py)) return d;
    if (obs) for (let o of obs) if ((px - o[0]) ** 2 + (py - o[1]) ** 2 < o[2] * o[2]) return d;
  }
  return maxR;
}
let trkBuf = null, trkBufKey = '';
function drawTrk(tr, vw, w, h) {        // コースを描く（バッファに 1 回だけ描いて使い回す）
  let key = [tr.n, tr.len.toFixed(3), tr.hw, vw.cx, vw.cy, vw.sc, w, h].join(',');
  if (!trkBuf || trkBufKey !== key) {
    if (trkBuf) trkBuf.remove();
    trkBuf = createGraphics(w, h); trkBufKey = key; let g = trkBuf, sc = vw.sc;
    g.noFill(); g.strokeJoin(ROUND);
    let ring = (off, col, sw, dash) => {
      g.stroke(...col); g.strokeWeight(sw); g.drawingContext.setLineDash(dash || []); g.beginShape();
      for (let i = 0; i <= tr.n; i++) { let k = i % tr.n, a = tr.ang[k]; g.vertex(wX(vw, tr.px[k] - Math.sin(a) * off), wY(vw, tr.py[k] + Math.cos(a) * off)); }
      g.endShape(); g.drawingContext.setLineDash([]);
    };
    ring(0, ROADC, 2 * tr.hw * sc + 2);
    ring(tr.hw - 0.15, EDGEC, Math.max(1, 0.15 * sc)); ring(-tr.hw + 0.15, EDGEC, Math.max(1, 0.15 * sc));
    ring(0, LANEY, Math.max(1, 0.12 * sc), [3 * sc, 3 * sc]);
  }
  image(trkBuf, 0, 0);
}
function drawTrkLocal(tr, vw, i0, span) {   // コースの一部（点 i0 の前後 span 点）だけを直接描く（拡大図用）
  let seg = (off, col, sw, dash) => {
    stroke(...col); strokeWeight(sw); noFill(); drawingContext.setLineDash(dash || []); beginShape();
    for (let k = -span; k <= span; k++) { let i = trkIdx(tr, i0 + k), a = tr.ang[i]; vertex(wX(vw, tr.px[i] - Math.sin(a) * off), wY(vw, tr.py[i] + Math.cos(a) * off)); }
    endShape(); drawingContext.setLineDash([]);
  };
  seg(0, ROADC, 2 * tr.hw * vw.sc); seg(tr.hw - 0.15, EDGEC, 2); seg(-tr.hw + 0.15, EDGEC, 2); seg(0, LANEY, 2, [3 * vw.sc, 3 * vw.sc]);
}
function fitView(tr, x, y, w, h) {      // コース全体が (x, y, w, h) に入る vw
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let m = tr.hw + 2, sc = Math.min(w / (x1 - x0 + 2 * m), h / (y1 - y0 + 2 * m));
  return { cx: Math.round(x + w / 2 - sc * (x0 + x1) / 2), cy: Math.round(y + h / 2 + sc * (y0 + y1) / 2), sc };
}
// ---- 道に沿って走る制御：純追従法（先読みの点へ円弧で向かう）とスタンレー法（前輪の横ずれと向きのずれ）
function ppAngle(L, alpha, ld) { return Math.atan(2 * L * Math.sin(alpha) / Math.max(0.1, ld)); }   // 後ろの車軸と目標の点を通る円弧の曲率 2 sin α / ld → δ = atan(L × 曲率)
function ppSteer(c, tr, ld) {           // 純追従法：道の上で、いま近い点から ld 先の点を目標にする
  let q = trkNear(tr, c.x, c.y, c.hint); c.hint = q.i;
  let p = trkAt(tr, q.s + ld), dx = p[0] - c.x, dy = p[1] - c.y, alpha = wrapAng(Math.atan2(dy, dx) - c.th), d = Math.hypot(dx, dy);
  return { dl: clampv(ppAngle(c.L, alpha, d), -DMAX, DMAX), tx: p[0], ty: p[1], alpha, ey: q.ey, near: q };
}
function stanleyAngle(epsi, ef, v, k, ks) { return epsi - Math.atan(k * ef / (ks + Math.abs(v))); }   // ef = 前輪の横ずれ（道の左が +）、epsi = 道の向き − 車の向き
function stanleySteer(c, tr, k, ks) {
  let f = frontOf(c), q = trkNear(tr, f[0], f[1], c.hintF === undefined ? -1 : c.hintF); c.hintF = q.i;
  let epsi = wrapAng(q.ang - c.th);
  return { dl: clampv(stanleyAngle(epsi, q.ey, c.v, k, ks), -DMAX, DMAX), ef: q.ey, epsi, near: q };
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
