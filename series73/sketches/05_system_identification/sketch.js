// ============================================
// 05 システム同定 ─ 「現実」の記録から、シミュレータの数値（質量・長さ・摩擦）を推定して合わせる
// 振り子にモータで決まったトルク u(t) を加え、角度 θ を記録する。運動方程式 θ'' = −(g/L) sin θ − b/(mL²) θ' + u/(mL²) は
// 3 つの数 a1 = g/L、a2 = b/(mL²)、a3 = 1/(mL²) について 1 次式 → 最小二乗で一度に解ける。ランダム探索（シミュレーションを合わせる）ともくらべる
// 「現実」= 隠れた本当の値を持つ別のシミュレーション（本物の振り子ではない）
// スペース 最小二乗 / G ランダム探索 開始 ⇔ 止める / ↑↓ 測定ノイズ / ← → 使うデータの長さ / H 本当の値を見る / R 別の「現実」
// ============================================

const SYS_DT = 0.01, REC_N = 1000, GRAV = 9.8;           // ★ 記録の刻み [秒] と長さ（1000 個 = 10 秒）
const NOISE_LIST = [0, 0.0002, 0.001, 0.005];             // ★ 角度の測定ノイズ [rad]
const NOMINAL = { m: 1, L: 1, b: 0.1 };                   // ★ 同定する前のシミュレータの値
let truth, rec = [], noiseIdx = 0, useSec = 5, lsEst = null, rs = null, searching = false, showTruth = false, errCurve = [], realSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newReal(73);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function torque(n) { let t = n * SYS_DT; return 2.2 * Math.sin(1.3 * t) + 1.4 * Math.sin(3.7 * t + 1) + 0.8 * Math.sin(7.9 * t); }   // ★ 加えるトルク u(t)（わかっている）
function simulate(p, n, th0, v0, k0) {    // ★ シミュレータ：半陰的オイラーで n ステップ（時刻 k0 から）。θ の列を返す
  let th = th0, v = v0, out = new Float64Array(n), I = p.m * p.L * p.L;
  for (let k = 0; k < n; k++) { out[k] = th; v += SYS_DT * (-(GRAV / p.L) * Math.sin(th) - (p.b / I) * v + torque(k + (k0 || 0)) / I); v = clampv(v, -100, 100); th += SYS_DT * v; }
  return out;
}
function replay(p, n) {                  // 記録と同じ入力で、記録の 1 歩目（θ1 と速度 (θ1 − θ0)/dt）から走らせる
  let s = simulate(p, n - 1, rec[1], (rec[1] - rec[0]) / SYS_DT, 1), out = new Float64Array(n); out[0] = rec[0]; out.set(s, 1); return out;
}
function newReal(sd) {
  realSeed = sd; seedRng(sd);
  truth = { m: rndRange(0.6, 1.6), L: rndRange(0.5, 1.2), b: rndRange(0.05, 0.4) };
  makeRecord(); rs = null; searching = false;
  lsEst = leastSquares(rec, Math.round(useSec / SYS_DT));   // 最初に 1 回、最小二乗で合わせておく
}
function makeRecord() {                  // 「現実」で記録をとる（測定にノイズ）
  seedRng(realSeed * 7 + noiseIdx); let clean = simulate(truth, REC_N, 0.3, 0), s = NOISE_LIST[noiseIdx];
  rec = Array.from(clean, (v) => v + s * randn()); errCurve = errorCurve();
}
function solve3(A, y) {                  // 3 × 3 の連立方程式（ガウスの消去法、ピボット選択つき）。解けなければ null
  let M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return null; [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { let f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}
function leastSquares(th, n) {           // ★ 最小二乗：θ'' ≈ a1·(−sin θ) + a2·(−θ') + a3·u を、正規方程式 (XᵀX) a = Xᵀy で
  let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], y = [0, 0, 0];
  for (let k = 1; k + 1 < n; k++) {
    let acc = (th[k + 1] - 2 * th[k] + th[k - 1]) / (SYS_DT * SYS_DT), vel = (th[k] - th[k - 1]) / SYS_DT, x = [-Math.sin(th[k]), -vel, torque(k)];
    for (let i = 0; i < 3; i++) { y[i] += x[i] * acc; for (let j = 0; j < 3; j++) A[i][j] += x[i] * x[j]; }
  }
  let a = solve3(A, y);
  if (!a || !(a[0] > 1e-6) || !(a[2] > 1e-6)) return null;
  let L = GRAV / a[0], m = 1 / (a[2] * L * L);             // a1 = g/L、a3 = 1/(mL²)、a2 = b/(mL²)
  return { m: clampv(m, 0.01, 100), L: clampv(L, 0.01, 100), b: clampv(a[1] / a[2], -10, 10) };
}
function fitError(p, n) { let s = replay(p, n), e = 0; for (let k = 0; k < n; k++) e += (s[k] - rec[k]) ** 2; return e / n; }
function searchStep(st, n, tries) {      // ★ ランダム探索（(1+1)-ES）：log をずらして、合わせの誤差が減れば採用。成功が多ければ歩幅を広げる
  for (let t = 0; t < tries; t++) {
    let c = { m: st.p.m * Math.exp(st.sig * randn()), L: st.p.L * Math.exp(st.sig * randn()), b: Math.abs(st.p.b * Math.exp(st.sig * randn())) };
    c.m = clampv(c.m, 0.05, 20); c.L = clampv(c.L, 0.05, 5); c.b = clampv(c.b, 1e-4, 5);
    let e = fitError(c, n); st.iter++;
    if (e < st.err) { st.p = c; st.err = e; st.sig = Math.min(0.5, st.sig * 1.5); } else st.sig = Math.max(0.002, st.sig * 0.94);
    st.hist.push(st.err);
  }
}
function relErrOf(p) { return p ? Math.max(Math.abs(p.m / truth.m - 1), Math.abs(p.L / truth.L - 1), Math.abs(p.b / truth.b - 1)) : NaN; }
function errorCurve() {                  // データの長さと、最小二乗の誤差（3 つの値の相対誤差の最大）
  let out = [];
  for (let sec = 0.5; sec <= 10.001; sec += 0.5) { let e = relErrOf(leastSquares(rec, Math.round(sec / SYS_DT))); out.push([sec, isFinite(e) ? Math.min(e, 2) : 2]); }
  return out;
}

function draw() {
  blueprint();
  hudTitle('システム同定：「現実」の記録から、質量・長さ・摩擦を推定する', 'スペース 最小二乗　G ランダム探索 開始 ⇔ 止める　↑↓ 測定ノイズ　← → 使うデータの長さ　H 本当の値を見る　R 別の「現実」');
  let n = Math.round(useSec / SYS_DT);
  if (searching && rs) searchStep(rs, n, 12);
  // ---- 角度のグラフ
  let g = { x: 70, y: 120, w: width - 520, h: 260, x0: 0, x1: 10, y0: -2, y1: 2 }, ts = Array.from(rec, (v, k) => k * SYS_DT);
  plotAxes(g, '時刻 [秒]', '角度 θ [rad]', [0, 2, 4, 6, 8, 10], [-2, -1, 0, 1, 2]);
  noStroke(); fill(255, 255, 255, 18); rect(g.x, g.y, gX(g, useSec) - g.x, g.h);
  drawCurve(g, rec, CORAL, 3, ts);
  drawCurve(g, replay(NOMINAL, REC_N), DIMC, 1, ts);
  if (lsEst) drawCurve(g, replay(lsEst, REC_N), YEL, 1.5, ts);
  if (rs) drawCurve(g, replay(rs.p, REC_N), SKY, 1.5, ts);
  legend(g.x + 10, g.y + g.h + 50, [[CORAL, '「現実」の記録'], [DIMC, '同定前のシミュレータ'], [YEL, '最小二乗で合わせた'], [SKY, 'ランダム探索で合わせた']]);
  note('明るい部分 = 推定に使うデータ（' + useSec + ' 秒）。グラフの右側はまだ見ていない時刻の予測', g.x + 210, g.y + g.h + 54, DIMC, 13);
  // ---- 表
  let tx = 70, ty = g.y + g.h + 150; panelBox(tx - 14, ty - 30, 560, 170);
  let rows = [['', '質量 m', '長さ L', '摩擦 b', '最大の誤差'], ['本当の値', showTruth ? fmtN(truth.m, 3) : '？', showTruth ? fmtN(truth.L, 3) : '？', showTruth ? fmtN(truth.b, 3) : '？', '']];
  let fmtRow = (nm, p) => [nm, p ? fmtN(p.m, 3) : '—', p ? fmtN(p.L, 3) : '—', p ? fmtN(p.b, 3) : '—', p ? fmtN(relErrOf(p) * 100, 1) + '%' : '—'];
  rows.push(fmtRow('同定前', NOMINAL), fmtRow('最小二乗', lsEst), fmtRow('ランダム探索', rs ? rs.p : null));
  let cols = [DIMC, CORAL, DIMC, YEL, SKY];
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < 5; c++) note(rows[r][c], tx + [0, 120, 220, 320, 420][c], ty + r * 26, r === 0 ? INK : cols[r], 14);
  if (rs) note('ランダム探索 ' + rs.iter + ' 回　合わせの誤差 ' + rs.err.toExponential(2) + (searching ? '（探索中）' : ''), tx, ty + 136, SKY, 13);
  // ---- 右：データの長さと誤差
  let rx = width - 400, g2 = { x: rx + 20, y: 140, w: 330, h: 200, x0: 0, x1: 10, y0: 0, y1: 1 };
  plotAxes(g2, 'データの長さ [秒]', '最小二乗の誤差（相対・最大）', [0, 5, 10], [0, 0.5, 1]);
  stroke(...YEL); strokeWeight(2); polyline(errCurve.map((p) => [gX(g2, p[0]), gY(g2, Math.min(1, p[1]))]));
  for (let p of errCurve) { noStroke(); fill(...YEL); circle(gX(g2, p[0]), gY(g2, Math.min(1, p[1])), 5); }
  panelBox(rx, 400, 370, 200);
  note('測定ノイズ ' + NOISE_LIST[noiseIdx] + ' rad（↑↓）', rx + 16, 428, INK, 15);
  note('使うデータ ' + useSec + ' 秒（← →）', rx + 16, 454, INK, 15);
  note('ノイズ 0：最小二乗は 3 点でもぴったり当たる', rx + 16, 486, DIMC, 13);
  note('ノイズあり：θ″ を差分で作るのでノイズが 1/dt² 倍', rx + 16, 510, DIMC, 13);
  note('に増える → 最小二乗はずれ、長いデータが必要', rx + 16, 530, DIMC, 13);
  note('ランダム探索はシミュレーションどうしを', rx + 16, 560, DIMC, 13); note('くらべるので、ノイズに強いが時間がかかる', rx + 16, 580, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') lsEst = leastSquares(rec, Math.round(useSec / SYS_DT));
  if (key === 'g' || key === 'G') { if (!rs) { seedRng(realSeed + 99); rs = { p: Object.assign({}, NOMINAL), sig: 0.2, err: 0, iter: 0, hist: [] }; rs.err = fitError(rs.p, Math.round(useSec / SYS_DT)); } searching = !searching; }
  if (key === UP_ARROW || key === DOWN_ARROW) { noiseIdx = clampv(noiseIdx + (key === UP_ARROW ? 1 : -1), 0, NOISE_LIST.length - 1); makeRecord(); lsEst = null; rs = null; searching = false; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { useSec = clampv(useSec + (key === RIGHT_ARROW ? 1 : -1), 1, 10); lsEst = null; rs = null; searching = false; }
  if (key === 'h' || key === 'H') showTruth = !showTruth;
  if (key === 'r' || key === 'R') newReal(realSeed + 1);
  return false;
}

// やってみよう
// 1. ノイズ 0 で使うデータを 1 秒にしても、最小二乗は本当の値に当たる？
// 2. ノイズを上げると、右のグラフはどう変わる？ データを長くすると救える？
// 3. ノイズが大きいとき、ランダム探索（G）と最小二乗、どちらが本当の値に近い？
// 4. torque() を 0 にすると（何も加えない）、m と b は決まらなくなる。なぜ？（ヒント：b/m しか出てこない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let x = solve3([[2, 1, 0], [1, 3, 1], [0, 1, 4]], [3, 5, 5]);
  check('3 × 3 の連立方程式：解 (1, 1, 1)', x && near(x[0], 1, 1e-12) && near(x[1], 1, 1e-12) && near(x[2], 1, 1e-12));
  truth = { m: 1.3, L: 0.8, b: 0.25 }; realSeed = 5; noiseIdx = 0; makeRecord();
  let est = leastSquares(rec, 1000), est2 = leastSquares(rec, 100);
  check('ノイズなし：最小二乗で m・L・b が本当の値に一致（相対 1e-6）', est && relErrOf(est) < 1e-6);
  check('ノイズなし：1 秒ぶんのデータでも一致', est2 && relErrOf(est2) < 1e-6);
  check('本当の値でシミュレーションすると、記録とぴったり同じ（合わせの誤差 0）', fitError(truth, 1000) < 1e-24);
  seedRng(11); let st = { p: Object.assign({}, NOMINAL), sig: 0.2, err: 0, iter: 0, hist: [] }; st.err = fitError(st.p, 300); let e0 = st.err;
  searchStep(st, 300, 300);
  check('ランダム探索：300 回で合わせの誤差が半分以下に', st.err < 0.5 * e0 && st.hist.every((v, i) => i === 0 || v <= st.hist[i - 1]));
  noiseIdx = 3; makeRecord(); let noisy = leastSquares(rec, 1000);
  check('ノイズありの最小二乗は、ノイズなしより誤差が大きい', !noisy || relErrOf(noisy) > 1e-3);
  noiseIdx = 0;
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
