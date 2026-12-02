// ============================================
// 09 並列シミュレーション ─ 同じ環境（台車の上の振り子）を 256 個同時に動かす
// 状態を「型付き配列」に並べ（位置の配列・速度の配列…）、1 つのループでまとめて進める。世界ごとに別の種の乱数を持つので、初期値もランダム化もばらばら
// 学習にはたくさんの試行が必要 → 並列にすると 1 秒あたりのステップ数が増える（本物のシステムは GPU で何千個も同時に動かす）
// ↑↓ 1 コマのステップ数 / P 方策（手で決めた線形 ⇔ ランダムな力）/ D ランダム化 オン・オフ / 1 全部同じ種で始める / スペース 止める / R やり直し
// 倒立振子の制御そのものはシリーズ 20 の 11 へ
// ============================================

const N_ENV = 256;                                   // ★ 同時に動かす世界の数
const HAND_W = [1, 2, 25, 4];                        // ★ 手で決めた線形の方策 u = w·(x, v, θ, ω)
const SPF_LIST = [1, 2, 4, 8, 16, 32, 64];           // ★ 1 コマに進めるステップ数
let cb, force = new Float64Array(N_ENV), spfIdx = 2, usePolicy = true, randomize = true, sameSeed = false, running = true;
let totalSteps = 0, episodes = 0, lenSum = 0, rate = 0, rateWin = [], lenHist = new Array(12).fill(0), baseSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() {
  cb = cartBatch(N_ENV); totalSteps = 0; episodes = 0; lenSum = 0; lenHist.fill(0);
  for (let i = 0; i < N_ENV; i++) { cb.seed[i] = sameSeed ? baseSeed : baseSeed * 1000 + i; resetEnv(cb, i, randomize); }
}
function resetEnv(c, i, rz) {            // ★ i 番目の世界を、その世界の乱数で初期化（ランダム化なら長さ・質量も）
  c.x[i] = (rndIn(c.seed, i) * 2 - 1) * 0.5; c.v[i] = 0; c.th[i] = (rndIn(c.seed, i) * 2 - 1) * 0.15; c.om[i] = 0;
  let a = rndIn(c.seed, i), b = rndIn(c.seed, i), d = rndIn(c.seed, i);
  c.len[i] = rz ? 0.3 + 0.5 * a : 0.5; c.mp[i] = rz ? 0.05 + 0.2 * b : 0.1; c.mc[i] = rz ? 0.7 + 0.6 * d : 1;
  c.done[i] = 0; c.steps[i] = 0;
}
function computeForces(c, out) {         // 方策：全部の世界の力をまとめて計算
  for (let i = 0; i < c.n; i++) out[i] = usePolicy ? linPolicy(HAND_W, c.x[i], c.v[i], c.th[i], c.om[i]) : (rndIn(c.seed, i) * 2 - 1) * 10;
}
function stepBatch(k) {                  // k ステップまとめて。倒れた世界は記録してから初期化
  for (let s = 0; s < k; s++) {
    computeForces(cb, force); cartStepAll(cb, force); totalSteps += N_ENV;
    for (let i = 0; i < N_ENV; i++) if (cb.done[i] || cb.steps[i] >= 1500) { episodes++; lenSum += cb.steps[i]; lenHist[Math.min(11, Math.floor(cb.steps[i] / 125))]++; resetEnv(cb, i, randomize); }
  }
}

function draw() {
  blueprint();
  if (running) {                          // 計算にかかった時間を 60 コマぶん足して、1 秒あたりのステップ数にする
    let t0 = performance.now(), k = SPF_LIST[spfIdx]; stepBatch(k); rateWin.push([k * N_ENV, performance.now() - t0]); if (rateWin.length > 60) rateWin.shift();
    let st = 0, ms = 0; for (let q of rateWin) { st += q[0]; ms += q[1]; } rate = ms > 0.5 ? (st / ms) * 1000 : rate;
  }
  hudTitle('並列シミュレーション：同じ環境を ' + N_ENV + ' 個まとめて動かす', '↑↓ 1 コマのステップ数　P 方策（手で決めた線形 ⇔ ランダムな力）　D ランダム化　1 全部同じ種で始める　スペース 止める　R やり直し');
  // ---- 16 × 16 の世界
  let gx = 30, gy = 100, cw = Math.min(46, (width - 460) / 16), chh = Math.min(40, (height - 140) / 16);
  for (let i = 0; i < N_ENV; i++) {
    let cx = gx + (i % 16) * cw + cw / 2, cy = gy + Math.floor(i / 16) * chh + chh * 0.8, s = Math.min(cw, chh) * 0.42;
    stroke(...GRIDC); strokeWeight(1); line(cx - cw * 0.45, cy + 2, cx + cw * 0.45, cy + 2);
    drawCartPole(cx, cy, s, clampv(cb.x[i], -1, 1), cb.th[i], cb.len[i], Math.abs(cb.th[i]) > 0.3 ? CORAL : cb.len[i] > 0.6 ? YEL : SKY, 1.5);
  }
  // ---- 右のパネル
  let rx = width - 400; panelBox(rx, 100, 370, 300);
  note('計算だけの 1 秒あたりのステップ数（全部の世界の合計）', rx + 16, 128, DIMC, 13);
  note(Math.round(rate).toLocaleString() + ' ステップ/秒', rx + 16, 162, YEL, 26);
  note('1 コマに ' + SPF_LIST[spfIdx] + ' ステップ × ' + N_ENV + ' 個（↑↓）', rx + 16, 192, INK, 14);
  note('合計 ' + totalSteps.toLocaleString() + ' ステップ　終わった試行 ' + episodes, rx + 16, 218, DIMC, 13);
  note('方策：' + (usePolicy ? '手で決めた線形 u = w·s（P）' : 'ランダムな力（P）'), rx + 16, 248, usePolicy ? MINT : CORAL, 14);
  note('ランダム化：' + (randomize ? 'オン（棒の長さ・質量・台車の質量）' : 'オフ（全部同じ値）') + '（D）', rx + 16, 274, randomize ? YEL : DIMC, 13);
  note('種：' + (sameSeed ? '全部同じ（1）→ 全部が同じ動き' : '世界ごとに別'), rx + 16, 300, sameSeed ? ORNG : DIMC, 13);
  note('色：黄 = 長い棒、水色 = 短い棒、赤 = 倒れかけ', rx + 16, 330, DIMC, 12);
  note('平均の試行の長さ ' + (episodes ? fmtN(lenSum / episodes, 0) : '—') + ' ステップ（最大 1500）', rx + 16, 356, INK, 13);
  note('状態は Float64Array に世界の数だけ並べる', rx + 16, 384, DIMC, 12);
  let g = { x: rx + 30, y: 450, w: 320, h: 150, x0: 0, x1: 12, y0: 0, y1: Math.max(1, ...lenHist) };
  plotAxes(g, '試行の長さ（× 125 ステップ）', '終わった試行の数', [0, 4, 8, 12], [0, g.y1]);
  for (let b = 0; b < 12; b++) { noStroke(); fill(...SKY); let h = (lenHist[b] / g.y1) * g.h; rect(g.x + (b / 12) * g.w + 1, g.y + g.h - h, g.w / 12 - 2, h); }
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) spfIdx = Math.min(SPF_LIST.length - 1, spfIdx + 1);
  if (key === DOWN_ARROW) spfIdx = Math.max(0, spfIdx - 1);
  if (key === 'p' || key === 'P') usePolicy = !usePolicy;
  if (key === 'd' || key === 'D') { randomize = !randomize; restart(); }
  if (key === '1') { sameSeed = !sameSeed; restart(); }
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') { baseSeed++; restart(); }
  return false;
}

// やってみよう
// 1. ↑ でステップ数を増やすと、1 秒あたりのステップ数はどこまで増える？ 画面の速さ（fps）は？
// 2. P でランダムな力にすると、試行の長さのヒストグラムはどう変わる？
// 3. 1 で全部同じ種にすると、256 個がぴったり同じ動きをする。なぜ？ そこで D を押すと？
// 4. HAND_W の θ の係数 25 を 10 にすると、長い棒と短い棒のどちらが先に倒れる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = cartBatch(N_ENV);
  check('型付き配列の長さ = 世界の数 ' + N_ENV, [c.x, c.v, c.th, c.om, c.mc, c.mp, c.len, c.done, c.steps, c.seed].every((a) => a.length === N_ENV));
  for (let i = 0; i < N_ENV; i++) { c.seed[i] = 5000 + i; resetEnv(c, i, true); }
  let one = { x: c.x[7], v: c.v[7], th: c.th[7], om: c.om[7], mc: c.mc[7], mp: c.mp[7], len: c.len[7] }, f = new Float64Array(N_ENV), same = true;
  for (let k = 0; k < 50; k++) { for (let i = 0; i < N_ENV; i++) f[i] = linPolicy(HAND_W, c.x[i], c.v[i], c.th[i], c.om[i]); let u = linPolicy(HAND_W, one.x, one.v, one.th, one.om); cartStepAll(c, f); cartStep1(one, u); if (one.x !== c.x[7] || one.th !== c.th[7]) same = false; }
  check('まとめて計算 = 1 つずつ計算（50 ステップ、ぴったり同じ）', same);
  let d = cartBatch(N_ENV); for (let i = 0; i < N_ENV; i++) { d.seed[i] = 42; resetEnv(d, i, true); }
  for (let k = 0; k < 50; k++) { for (let i = 0; i < N_ENV; i++) f[i] = linPolicy(HAND_W, d.x[i], d.v[i], d.th[i], d.om[i]); cartStepAll(d, f); }
  let allSame = true; for (let i = 1; i < N_ENV; i++) if (d.x[i] !== d.x[0] || d.th[i] !== d.th[0] || d.len[i] !== d.len[0]) allSame = false;
  check('同じ値・同じ種の世界は、50 ステップ後もぴったり同じ状態', allSame);
  let e = cartBatch(N_ENV); for (let i = 0; i < N_ENV; i++) { e.seed[i] = 9000 + i; resetEnv(e, i, true); }
  check('種がちがえば初期値もちがう（256 個全部ちがう）', new Set(Array.from(e.th)).size === N_ENV && new Set(Array.from(e.len)).size === N_ENV);
  let h = cartBatch(2); h.th[0] = 0.7; h.th[1] = 0.01; cartStepAll(h, new Float64Array(2)); let x0 = h.x[0], st0 = h.steps[0]; cartStepAll(h, new Float64Array([5, 0]));
  check('倒れた世界は done になり、それ以上は動かない', h.done[0] === 1 && h.done[1] === 0 && h.x[0] === x0 && h.steps[0] === st0);
  let s1 = new Uint32Array([77]), s2 = new Uint32Array([77]), a1 = [rndIn(s1, 0), rndIn(s1, 0)], a2 = [rndIn(s2, 0), rndIn(s2, 0)];
  check('世界ごとの乱数：同じ種から同じ列', a1[0] === a2[0] && a1[1] === a2[1] && a1[0] !== a1[1]);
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
// ---- 台車の上の振り子（倒立振子）を n 個まとめて：型付き配列に「位置・速度・角度・角速度」を並べる
const CART_DT = 0.02, CART_G = 9.8;
function cartBatch(n) {
  return { n, x: new Float64Array(n), v: new Float64Array(n), th: new Float64Array(n), om: new Float64Array(n), mc: new Float64Array(n).fill(1), mp: new Float64Array(n).fill(0.1),
    len: new Float64Array(n).fill(0.5), done: new Uint8Array(n), steps: new Int32Array(n), seed: new Uint32Array(n) };
}
function cartAcc(x, v, th, om, f, mc, mp, len) {   // 運動方程式 → [台車の加速度, 振り子の角加速度]
  let s = Math.sin(th), c = Math.cos(th), tot = mc + mp, tmp = (f + mp * len * om * om * s) / tot;
  let al = (CART_G * s - c * tmp) / (len * (4 / 3 - (mp * c * c) / tot));
  return [tmp - (mp * len * al * c) / tot, al];
}
function cartStepAll(cb, force) {       // ★ 全部の世界を 1 ステップ（倒れた世界は止める）
  for (let i = 0; i < cb.n; i++) {
    if (cb.done[i]) continue;
    let f = clampv(force[i], -10, 10), acc = cartAcc(cb.x[i], cb.v[i], cb.th[i], cb.om[i], f, cb.mc[i], cb.mp[i], cb.len[i]);
    cb.v[i] += CART_DT * acc[0]; cb.x[i] += CART_DT * cb.v[i]; cb.om[i] += CART_DT * acc[1]; cb.th[i] += CART_DT * cb.om[i];
    cb.steps[i]++;
    if (Math.abs(cb.th[i]) > 0.6 || Math.abs(cb.x[i]) > 2.4) cb.done[i] = 1;
  }
}
function cartStep1(s, f) {              // 1 つだけの版（くらべる用）
  let acc = cartAcc(s.x, s.v, s.th, s.om, clampv(f, -10, 10), s.mc, s.mp, s.len);
  s.v += CART_DT * acc[0]; s.x += CART_DT * s.v; s.om += CART_DT * acc[1]; s.th += CART_DT * s.om;
}
function linPolicy(wt, x, v, th, om) { return clampv(wt[0] * x + wt[1] * v + wt[2] * th + wt[3] * om, -10, 10); }   // 線形の方策 u = w·s
function drawCartPole(cx, cy, s, x, th, len, col, wt) {   // 台車と棒を描く（s = 1 m の画素数）
  let px = cx + x * s; stroke(...col); strokeWeight(wt || 2); noFill();
  rect(px - 0.25 * s, cy - 0.12 * s, 0.5 * s, 0.24 * s, 2);
  line(px, cy - 0.12 * s, px + Math.sin(th) * 2 * len * s, cy - 0.12 * s - Math.cos(th) * 2 * len * s);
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
