// ============================================
// 05 行動チャンク ─ 1 歩ずつ行動を決めるのではなく、先の H = 16 歩ぶんの行動をまとめて予測する方策（ACT の考え方のおもちゃ版）。
// 手先（白い点）がゴール（黄）へ動く。お手本 = なめらかな PD 制御。方策が見るゴールの位置にはカメラのノイズが乗る。
// k 歩ごとに予測して k 歩そのまま実行：k = 1 はノイズでガタガタ、k が大きいとなめらかだがゴールが動いても気づくのが遅い。
// 時間アンサンブル：毎歩予測し、「いまの歩」について重なった予測を指数の重みで平均する（ノイズが平均されてなめらか）。
// 重みを古い予測ほど重くすると（ACT と同じ向き）さらに落ち着くが反応は遅く、新しい予測ほど重くすると反応が速い。
// ← → チャンクの長さ k / E 時間アンサンブル / M 重みの向き / ↑↓ カメラのノイズ / クリック ゴールを動かす / スペース 自動でゴールが動く
// ============================================

const HZ = 16, DT = 0.05, KP = 6, KDAMP = 4.6, VMAX = 1.6;   // ★ 予測する歩数 H、時間のきざみ、お手本の PD のゲイン、最高速度
const ENS_MS = [0.1, -0.3];             // ★ 時間アンサンブルの重み exp(−m i) の m（i = 0 がいちばん古い予測）。+ なら古いほど重い、− なら新しいほど重い
const KS = [1, 2, 4, 8, 16];
const NDATA = 3000, TRAIN_STEPS = 2500, STEPS_PER_FRAME = 20;
let net, opt, trainX = [], trainY = [], stepsDone = 0, lossHist = [], lossAcc = 0;
let kIdx = 2, useEns = false, ensIdx = 0, obsSd = 0.25, autoJump = true, hand, lastJump = 0;
let trail = [], speedHist = [], jerkAcc = 0, jerkN = 0, delays = [], waitingReact = false, table = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(7450); makeData(trainX, trainY, NDATA, obsSd);
  net = makeNet([4, 32, 32, 2 * HZ]); opt = makeAdam(net);
  resetHand();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ お手本：PD 制御で速度を少しずつ変える（なめらか）。次の速度 = 行動
function expertNext(p, v, g) {
  let ax = KP * (g[0] - p[0]) - KDAMP * v[0], ay = KP * (g[1] - p[1]) - KDAMP * v[1], nv = [v[0] + DT * ax, v[1] + DT * ay], s = Math.hypot(nv[0], nv[1]);
  return s > VMAX ? [(nv[0] * VMAX) / s, (nv[1] * VMAX) / s] : nv;
}
function expertChunk(p, v, g) {          // お手本の先 H 歩の行動（正解のチャンク）
  let pp = p.slice(), vv = v.slice(), out = [];
  for (let h = 0; h < HZ; h++) { vv = expertNext(pp, vv, g); out.push(vv[0], vv[1]); pp[0] += DT * vv[0]; pp[1] += DT * vv[1]; }
  return out;
}
function obsVec(p, v, g, sd) { return [g[0] - p[0] + sd * randn(), g[1] - p[1] + sd * randn(), v[0] / VMAX, v[1] / VMAX]; }   // ★ 観測：ノイズの乗ったゴールまでの差と、いまの速度
function makeData(X, Y, n, sd) {
  for (let k = 0; k < n; k++) {
    let p = [rnd() * 2 - 1, rnd() * 2 - 1], g = [rnd() * 2 - 1, rnd() * 2 - 1], v = [randn() * 0.5, randn() * 0.5];
    X.push(obsVec(p, v, g, sd)); Y.push(expertChunk(p, v, g));
  }
}
function predictChunk(p, v, g) { return netOut(net, obsVec(p, v, g, obsSd)); }
// ★ 時間アンサンブルの重み：重なった n 個の予測（古い順）に w_i = exp(−m i) をつけて合計 1 に
function ensWeights(n, m) { let w = [], s = 0; for (let i = 0; i < n; i++) { w.push(Math.exp(-m * i)); s += w[i]; } return w.map((x) => x / s); }
// 1 歩ぶんの行動を決める。st = { p, v, g, plan, planT, preds, t }、k = チャンクの長さ、ens = 時間アンサンブル
function chooseAction(st, k, ens, predFn) {
  if (ens) {
    st.preds.push({ t0: st.t, a: predFn(st.p, st.v, st.g) });
    while (st.preds.length && st.preds[0].t0 <= st.t - HZ) st.preds.shift();
    let w = ensWeights(st.preds.length, ENS_MS[ensIdx]), a = [0, 0];
    st.preds.forEach((pr, i) => { let h = st.t - pr.t0; a[0] += w[i] * pr.a[2 * h]; a[1] += w[i] * pr.a[2 * h + 1]; });
    return a;
  }
  if (st.planT >= k || !st.plan.length) { st.plan = predFn(st.p, st.v, st.g); st.planT = 0; }
  let a = [st.plan[2 * st.planT], st.plan[2 * st.planT + 1]]; st.planT++;
  return a;
}
function applyAction(st, a) { st.v = [clampv(a[0], -VMAX, VMAX), clampv(a[1], -VMAX, VMAX)]; st.p = [clampv(st.p[0] + DT * st.v[0], -1.2, 1.2), clampv(st.p[1] + DT * st.v[1], -1.2, 1.2)]; st.t++; }
function resetHand() { hand = { p: [-0.6, 0], v: [0, 0], g: [0.6, 0.3], plan: [], planT: 0, preds: [], t: 0 }; speedHist = []; jerkAcc = 0; jerkN = 0; delays = []; lastJump = 0; }
function jumpGoal(x, y) { hand.g = [x, y]; lastJump = hand.t; waitingReact = true; }
// 測る：決まった 4 回のゴールの移動で「ガタつき」と「反応の遅れ」
function measure(k, ens) {
  seedRng(7459); let st = { p: [0, 0], v: [0, 0], g: [0.6, 0.4], plan: [], planT: 0, preds: [], t: 0 }, prev = [0, 0], jerk = 0, dl = [], t0 = 0, waiting = false;
  let goals = [[0.6, 0.4], [-0.5, -0.4], [0.4, -0.6], [-0.6, 0.5]];
  for (let t = 0; t < 4 * 60; t++) {
    if (t % 60 === 0) { st.g = goals[t / 60]; t0 = t; waiting = true; }
    let a = chooseAction(st, k, ens, (p, v, g) => netOut(net, obsVec(p, v, g, obsSd)));
    let gx = st.g[0] - st.p[0], gy = st.g[1] - st.p[1], gl = Math.hypot(gx, gy) || 1;
    if (waiting && (a[0] * gx + a[1] * gy) / gl > 0.5) { dl.push(t - t0); waiting = false; }
    if (t > 0) jerk += (a[0] - prev[0]) ** 2 + (a[1] - prev[1]) ** 2;
    prev = a; applyAction(st, a);
  }
  return { jerk: jerk / 240, delay: dl.length ? meanOf(dl) : 60 };
}

function draw() {
  background(...BG);
  if (stepsDone < TRAIN_STEPS) {
    seedRng(7451 + stepsDone);
    for (let k = 0; k < STEPS_PER_FRAME; k++) { lossAcc += fitStep(net, opt, trainX, trainY, 32, 0.002); if (++stepsDone % 25 === 0) { lossHist.push(lossAcc / 25); lossAcc = 0; } }
    if (stepsDone >= TRAIN_STEPS) table = null;
  } else if (!table) { table = []; for (let k of KS) table.push({ k, ens: false, ...measure(k, false) }); for (let e = 0; e < 2; e++) { let keep = ensIdx; ensIdx = e; table.push({ k: 1, ens: true, e, ...measure(1, true) }); ensIdx = keep; } resetHand(); }
  // ---- 手先を動かす（1 フレーム 1 歩）
  if (autoJump && hand.t - lastJump > 75) jumpGoal(rnd() * 1.6 - 0.8, rnd() * 1.6 - 0.8);
  let k = KS[kIdx], a = chooseAction(hand, k, useEns, predictChunk);
  let gx = hand.g[0] - hand.p[0], gy = hand.g[1] - hand.p[1], gl = Math.hypot(gx, gy) || 1;
  if (waitingReact && (a[0] * gx + a[1] * gy) / gl > 0.5) { delays.push(hand.t - lastJump); if (delays.length > 8) delays.shift(); waitingReact = false; }
  jerkAcc += (a[0] - hand.v[0]) ** 2 + (a[1] - hand.v[1]) ** 2; jerkN++;
  applyAction(hand, a); speedHist.push(Math.hypot(hand.v[0], hand.v[1])); if (speedHist.length > 240) speedHist.shift();
  trail.push(hand.p.slice()); if (trail.length > 200) trail.shift();
  hudTitle('行動チャンク：先の ' + HZ + ' 歩をまとめて予測する', '← → チャンクの長さ k = ' + k + '　E 時間アンサンブル ' + (useEns ? 'ON' : 'OFF') + '　M 重み ' + (ensIdx === 0 ? '古い予測ほど重い' : '新しい予測ほど重い') + '　↑↓ カメラのノイズ ' + fmtN(obsSd, 2) + '　クリック ゴールを動かす　スペース 自動 ' + (autoJump ? 'ON' : 'OFF'));
  // ---- 場
  let S = Math.min(height - 150, width * 0.45), ox = 30 + S / 2, oy = 100 + S / 2, sc = S / 2.6;
  noStroke(); fill(...PANEL); rect(30, 100, S, S, 6);
  let X = (v) => ox + v * sc, Y = (v) => oy - v * sc;
  stroke(INK[0], INK[1], INK[2], 110); strokeWeight(1.5); polyline(trail.map((q) => [X(q[0]), Y(q[1])]));
  noStroke(); fill(...CHALK); circle(X(hand.g[0]), Y(hand.g[1]), 22);
  // いまの予測（チャンク）を点で
  let pr = useEns ? (hand.preds.length ? hand.preds[hand.preds.length - 1].a : null) : hand.plan;
  if (pr && pr.length) { let px = hand.p[0], py = hand.p[1]; noStroke(); fill(PINK[0], PINK[1], PINK[2], 140); for (let h = 0; h < HZ; h++) { px += DT * pr[2 * h]; py += DT * pr[2 * h + 1]; circle(X(px), Y(py), 5); } }
  noStroke(); fill(...INK); circle(X(hand.p[0]), Y(hand.p[1]), 16);
  note('白 = 手先（線 = 最近の道すじ）　黄 = ゴール　桃の点 = いまの予測（先の ' + HZ + ' 歩）', 30, 100 + S + 26, INK, 14);
  if (stepsDone < TRAIN_STEPS) note('学習中… ' + stepsDone + ' / ' + TRAIN_STEPS + '（それまでは学習途中の方策で動く）', 30, 100 + S + 50, CHALK, 14);
  // ---- 速さのグラフ
  let px0 = 30 + S + 50, pw = width - px0 - 40;
  let g = { x: px0 + 20, y: 130, w: pw - 20, h: Math.min(150, height * 0.2), x0: 0, x1: 240, y0: 0, y1: VMAX };
  plotAxes(g, '最近の 240 歩', '手先の速さ（ガタガタ = 方向がばらつく）', [0, 120, 240], [0, 0.8, 1.6]);
  drawCurve(g, speedHist, PINK, 2);
  note('いまの設定：ガタつき ' + fmtN(jerkN ? jerkAcc / jerkN : 0, 3) + '　反応の遅れ ' + (delays.length ? fmtN(meanOf(delays), 1) + ' 歩' : '-'), g.x, g.y + g.h + 50, INK, 14);
  // ---- くらべる表
  let ty = g.y + g.h + 90;
  note('決まったゴールの動き 4 回で測った値（学習のあと）', g.x, ty, INK, 14);
  note('やり方', g.x, ty + 26, DIMC, 13); note('ガタつき（Δ行動²）', g.x + 250, ty + 26, DIMC, 13); note('反応の遅れ', g.x + 380, ty + 26, DIMC, 13);
  if (table) table.forEach((r, i) => {
    let cur = (useEns && r.ens && r.e === ensIdx) || (!useEns && !r.ens && r.k === k);
    note(r.ens ? (r.e === 0 ? '時間アンサンブル（古いほど重い）' : '時間アンサンブル（新しいほど重い）') : 'k = ' + r.k + ' 歩ごと', g.x, ty + 50 + i * 22, cur ? CHALK : INK, 14);
    note(fmtN(r.jerk, 4), g.x + 250, ty + 50 + i * 22, cur ? CHALK : INK, 14); note(fmtN(r.delay, 1) + ' 歩', g.x + 380, ty + 50 + i * 22, cur ? CHALK : INK, 14);
  });
  else note('学習が終わったら計算します', g.x, ty + 50, DIMC, 13);
  let lg = { x: g.x, y: ty + 50 + 7 * 22 + 20, w: g.w, h: Math.max(60, height - (ty + 50 + 7 * 22 + 20) - 70), x0: 0, x1: TRAIN_STEPS / 25, y0: -3, y1: 0 };
  plotAxes(lg, '学習（× 25）', '損失 log10', [0, 50, 100], [-3, -2, -1, 0]); drawCurve(lg, lossHist.map(log10s), SKY, 2);
  drawSelfTest();
}

function mousePressed() {
  let S = Math.min(height - 150, width * 0.45), sc = S / 2.6;
  if (mouseX > 30 && mouseX < 30 + S && mouseY > 100 && mouseY < 100 + S) jumpGoal(clampv((mouseX - 30 - S / 2) / sc, -1, 1), clampv(-(mouseY - 100 - S / 2) / sc, -1, 1));
}
function keyPressed() {
  if (key === LEFT_ARROW && kIdx > 0) { kIdx--; hand.plan = []; jerkAcc = 0; jerkN = 0; delays = []; }
  if (key === RIGHT_ARROW && kIdx < KS.length - 1) { kIdx++; hand.plan = []; jerkAcc = 0; jerkN = 0; delays = []; }
  if (key === 'm' || key === 'M') { ensIdx = 1 - ensIdx; hand.preds = []; jerkAcc = 0; jerkN = 0; delays = []; }
  if (key === 'e' || key === 'E') { useEns = !useEns; hand.preds = []; hand.plan = []; jerkAcc = 0; jerkN = 0; delays = []; }
  if (key === UP_ARROW) { obsSd = Math.min(0.4, Math.round((obsSd + 0.04) * 100) / 100); table = stepsDone >= TRAIN_STEPS ? null : table; }
  if (key === DOWN_ARROW) { obsSd = Math.max(0, Math.round((obsSd - 0.04) * 100) / 100); table = stepsDone >= TRAIN_STEPS ? null : table; }
  if (key === ' ') autoJump = !autoJump;
  return false;
}

// やってみよう
// 1. k = 1 → 16 と変えて、速さのグラフのガタガタと、ゴールが動いてから向きを変えるまでの歩数を見よう
// 2. E で時間アンサンブル。ガタつきはどれだけ小さくなる？ M で重みの向きを変えると、反応の遅れは？ ENS_MS を 0（ただの平均）にすると？
// 3. ノイズを 0 にすると、k = 1 でもなめらか？ チャンクが役に立つのはどんなとき？
// 4. 人のお手本は「ためらい」や「止まる」があって 1 歩ずつではまねにくい。チャンクはそれをどう助ける？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7405);
  let okW = true; for (let n = 1; n <= HZ; n++) for (let m of [0, 0.1, 1]) if (!near(sumOf(ensWeights(n, m), 0), 1, 1e-12)) okW = false;
  check('時間アンサンブルの重みの合計 = 1（重なり 1〜' + HZ + ' 個、m = 0, 0.1, 1）', okW);
  check('重み exp(−m i)：m > 0 なら古い予測ほど重い、m = 0 ならただの平均', ensWeights(4, 0.1)[0] > ensWeights(4, 0.1)[3] && near(ensWeights(4, 0)[2], 0.25, 1e-12));
  let p = [-0.5, 0.2], v = [0, 0], g = [0.5, -0.3], c = expertChunk(p, v, g), n1 = expertNext(p, v, g);
  check('正解のチャンクの 1 歩め = お手本の次の行動、長さ = 2 × ' + HZ, c.length === 2 * HZ && c[0] === n1[0] && c[1] === n1[1]);
  let pp = p.slice(), vv = v.slice(); for (let t = 0; t < 50; t++) { vv = expertNext(pp, vv, g); pp[0] += DT * vv[0]; pp[1] += DT * vv[1]; }
  check('お手本（PD 制御）は 50 歩でゴールに着く（残り ' + fmtN(Math.hypot(pp[0] - g[0], pp[1] - g[1]), 3) + '）', Math.hypot(pp[0] - g[0], pp[1] - g[1]) < 0.05);
  // k = 1 のチャンク実行 = 時間アンサンブルなしで毎歩予測して 1 歩めを使う（同じ決まった予測関数で 30 歩）
  let fn = (q, w, h) => expertChunk(q, w, h), A = { p: [0, 0], v: [0, 0], g: [0.4, 0.4], plan: [], planT: 0, preds: [], t: 0 }, B = JSON.parse(JSON.stringify(A)), same = true;
  for (let t = 0; t < 30; t++) { let a = chooseAction(A, 1, false, fn); applyAction(A, a); let b = fn(B.p, B.v, B.g); applyAction(B, [b[0], b[1]]); if (A.p[0] !== B.p[0] || A.p[1] !== B.p[1]) same = false; }
  check('k = 1 のチャンク実行 = 毎歩予測して 1 歩めだけ使う（30 歩ぴったり同じ）', same);
  let E = { p: [0, 0], v: [0, 0], g: [0.4, 0.4], plan: [], planT: 0, preds: [], t: 0 }, F = JSON.parse(JSON.stringify(E)), same2 = true;
  for (let t = 0; t < 30; t++) { let a = chooseAction(E, 1, true, fn); applyAction(E, a); let b = fn(F.p, F.v, F.g); applyAction(F, [b[0], b[1]]); if (Math.abs(E.p[0] - F.p[0]) > 1e-9) same2 = false; }
  check('予測がいつも正確（お手本そのもの）なら、時間アンサンブルしても同じ動き', same2);
  let X = [], Y = []; makeData(X, Y, 64, 0.1);
  let nt = makeNet([4, 8, 2 * HZ]), idx = [0, 9, 18, 27], r = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, r.grads, 6);
  check('チャンクを出すネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y); for (let k = 0; k < 200; k++) fitStep(nt, op, X, Y, 16, 0.003);
  check('損失が下がる（' + l0.toExponential(1) + ' → ' + datasetLoss(nt, X, Y).toExponential(1) + '）', datasetLoss(nt, X, Y) < l0);
  reportSelfTest();
}

// ==================================================
// ここから下は「模倣学習の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板とチョーク：黄 = お手本（専門家）、桃 = まねした方策（学習したロボット））
const BG = [24, 36, 31];                // 背景（深い緑の黒板）
const INK = [238, 238, 228];            // 文字（チョークの白）
const CHALK = [246, 220, 110], PINK = [242, 140, 168], SKY = [128, 196, 232], LEAF = [150, 214, 134], ORNG = [240, 168, 96], LILAC = [184, 164, 236];
const DIMC = [150, 166, 158], PANEL = [34, 50, 44], LINEC = [72, 94, 84];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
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
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L };
}
function netForward(net, x) {          // 戻り値 hs = [入力, 隠れ 1, …, 出力]（逆伝播で使う）
  let hs = [x];
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = hs[k], out = new Float64Array(nout), last = k === net.L.length - 1;
    for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[i]; out[o] = last ? s : Math.tanh(s); }
    hs.push(out);
  }
  return hs;
}
function netOut(net, x) { let hs = netForward(net, x); return hs[hs.length - 1]; }
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力 を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す
function netBackward(net, hs, gOut, grads) {
  let g = Float64Array.from(gOut);
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = hs[k], gW = grads[k].W, gb = grads[k].b, gin = new Float64Array(nin);
    for (let o = 0; o < nout; o++) { let go = g[o], r = o * nin; gb[o] += go; for (let i = 0; i < nin; i++) { gW[r + i] += go * h[i]; gin[i] += go * W[r + i]; } }
    if (k > 0) for (let i = 0; i < nin; i++) gin[i] *= 1 - h[i] * h[i];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return grads;
}
function makeAdam(net) { return { t: 0, m: zeroGrads(net), v: zeroGrads(net) }; }
function adamStep(net, opt, grads, lr) {   // Adam：勾配の平均 m と 2 乗の平均 v で 1 歩ずつ大きさをそろえる
  opt.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, opt.t), c2 = 1 - Math.pow(b2, opt.t);
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2], m = opt.m[k][key2], v = opt.v[k][key2];
    for (let j = 0; j < p.length; j++) {
      let gj = clampv(g[j], -1e3, 1e3); m[j] = b1 * m[j] + (1 - b1) * gj; v[j] = b2 * v[j] + (1 - b2) * gj * gj;
      p[j] -= (lr * (m[j] / c1)) / (Math.sqrt(v[j] / c2) + 1e-8);
    }
  }
}
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の重みつき平均。idx = 使う例の番号、wt = 例ごとの重み（なければ 1）
function mseLossGrad(net, X, Y, idx, wt) {
  let grads = zeroGrads(net), loss = 0, wsum = 0;
  for (let n of idx) wsum += wt ? wt[n] : 1;
  if (!(wsum > 0)) return { loss: 0, grads };
  for (let n of idx) {
    let w = (wt ? wt[n] : 1) / wsum, hs = netForward(net, X[n]), out = hs[hs.length - 1], g = new Float64Array(out.length);
    for (let o = 0; o < out.length; o++) { let e = out[o] - Y[n][o]; loss += 0.5 * w * e * e; g[o] = w * e; }
    netBackward(net, hs, g, grads);
  }
  return { loss, grads };
}
function pickBatch(n, bs) { let idx = []; for (let k = 0; k < bs; k++) idx.push(Math.floor(rnd() * n)); return idx; }
function fitStep(net, opt, X, Y, bs, lr, wt) {   // ミニバッチ 1 回ぶん学習して、そのバッチの損失を返す（データが空なら何もしない）
  if (!X.length) return 0;
  let r = mseLossGrad(net, X, Y, pickBatch(X.length, bs), wt); adamStep(net, opt, r.grads, lr); return r.loss;
}
function datasetLoss(net, X, Y, wt) { let idx = []; for (let n = 0; n < X.length; n++) idx.push(n); return mseLossGrad(net, X, Y, idx, wt).loss; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })) }; }
// ★ 勾配チェック：手で書いた勾配と、パラメータを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
function gradCheck(net, lossOnly, grads, count) {
  let worst = 0, h = 1e-5;
  for (let k = 0; k < net.L.length; k++) for (let key2 of ['W', 'b']) {
    let p = net.L[k][key2], g = grads[k][key2];
    for (let c = 0; c < Math.min(count || 6, p.length); c++) {
      let j = Math.floor(rnd() * p.length), old = p[j];
      p[j] = old + h; let lp = lossOnly(); p[j] = old - h; let lm = lossOnly(); p[j] = old;
      let num = (lp - lm) / (2 * h), err = Math.abs(num - g[j]) / Math.max(1e-6, Math.abs(num) + Math.abs(g[j]));
      worst = Math.max(worst, err);
    }
  }
  return worst;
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
