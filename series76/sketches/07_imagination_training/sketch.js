// ============================================
// 07 夢の中で練習する ─ 潜在空間の世界モデルの中だけで方策（どう動くか）を練習し、本物で試す（Dreamer の考え方を小さくしたおもちゃ版）
// ① 本物でランダムに動いて 600 歩だけ集める → ② 世界モデルを学ぶ：センサー 8 個 → 潜在 z（4 個）、z と行動 → 次の z、z → 報酬
// ③ 夢の中で練習：本物は使わず、モデルの中で 25 歩先まで想像し、想像した報酬の合計の勾配で方策を直す（想像の中を逆伝播）
// 右のグラフ：夢で練習した方策は、本物を 600 歩しか使っていない。本物だけで練習する方法（ランダムに直してためす）とくらべる
// スペース 最初から（新しいデータ）/ ↑↓ 夢の長さ / D 想像の道 表示 ⇔ 消す / R 最初から（同じ種）
// 考え方は Dyna（シリーズ 63 の 09：本物の経験を思い出して学ぶ）にも近い。ここでは想像したまったく新しい未来で学ぶ
// ============================================

const OD = 8, ZD = 4, AD = 2, EP_LEN = 30, DT7 = 0.1, GOAL7 = [0.5, 0.4];   // ★ センサーの数・潜在の数・行動の数・1 回の長さ・刻み・目標
const N_RAND_EP = 20, WM_STEPS = 6000, ACTOR_STEPS = 600, HZ_LIST = [5, 10, 25];   // ★ 集める回数（× 30 歩）・世界モデルと方策を学ぶ回数・夢の長さ
let hzIdx = 2, mixM = null, data = [], enc, dec, dyn, rewNet, actor, readW = null, wmDone = 0, acDone = 0, curveDream = [], curveReal = [], realSteps = 0;
let mf = null, showDream = true, demo = null, worldSeed = 76, dataStates = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart(76);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：平面の上の点。行動 = 押す力（−1〜1）。報酬 = −（目標との距離）²。観測 = 状態を混ぜた 8 個のセンサー
function envStep(s, a) {
  let ax = clampv(a[0], -1, 1), ay = clampv(a[1], -1, 1), vx = s[2] + DT7 * (3 * ax - 1.5 * s[2]), vy = s[3] + DT7 * (3 * ay - 1.5 * s[3]), x = s[0] + DT7 * vx, y = s[1] + DT7 * vy;
  if (x < -1 || x > 1) { x = clampv(x, -1, 1); vx = 0; } if (y < -1 || y > 1) { y = clampv(y, -1, 1); vy = 0; }
  return [x, y, vx, vy];
}
function envRew(s) { return -((s[0] - GOAL7[0]) ** 2 + (s[1] - GOAL7[1]) ** 2); }
function envObs(s) { let o = new Float64Array(OD); for (let i = 0; i < OD; i++) for (let j = 0; j < 4; j++) o[i] += mixM[i * 4 + j] * s[j]; return o; }
function envStart() { return [rndRange(-0.9, 0.9), rndRange(-0.9, 0.9), 0, 0]; }
// ---- 世界モデル：enc（8 → 4、直線）、dec（4 → 8）、dyn（z と a → Δz、隠れ 32）、rewNet（z → 報酬、隠れ 16）
function newModels() { enc = mlpNew([OD, ZD]); dec = mlpNew([ZD, OD]); dyn = mlpNew([ZD + AD, 32, ZD]); rewNet = mlpNew([ZD, 16, 1]); actor = mlpNew([ZD, AD], 0.1); }
function zaIn(z, a) { let v = new Float64Array(ZD + AD); v.set(z, 0); v.set(a, ZD); return v; }
function wmTrain(B, lr) {               // 復元（センサーに戻す）+ 次の z の予測 + 報酬の予測、を一度に
  for (let n of [enc, dec, dyn, rewNet]) mlpZero(n);
  for (let q = 0; q < B; q++) {
    let [o, a, r, o2] = data[rndInt(data.length)], ae = mlpForward(enc, o), z = ae[1], ad = mlpForward(dec, z), gz = new Float64Array(ZD);
    let g1 = mlpBackward(dec, ad, ad[1].map((v, i) => v - o[i])); for (let i = 0; i < ZD; i++) gz[i] += g1[i];
    let z2 = mlpOut(enc, o2), an = mlpForward(dyn, zaIn(z, a)), d = an[an.length - 1];
    let g2 = mlpBackward(dyn, an, d.map((v, i) => v - (z2[i] - z[i]))); for (let i = 0; i < ZD; i++) gz[i] += g2[i];
    let ar = mlpForward(rewNet, z2); mlpBackward(rewNet, ar, [ar[ar.length - 1][0] - r]);
    mlpBackward(enc, ae, gz);
  }
  for (let n of [enc, dec, dyn, rewNet]) adamStep(n, lr, B);
}
function wmLoss(set) { let s = 0; for (let [o, a, r, o2] of set) { let z = mlpOut(enc, o), y = mlpOut(dec, z), z2 = mlpOut(enc, o2), d = mlpOut(dyn, zaIn(z, a)); for (let i = 0; i < OD; i++) s += 0.5 * (y[i] - o[i]) ** 2; for (let i = 0; i < ZD; i++) s += 0.5 * (d[i] - (z2[i] - z[i])) ** 2; s += 0.5 * (mlpOut(rewNet, z2)[0] - r) ** 2; } return s / set.length; }
function act(net, z) { let a = mlpForward(net, z); return [a, a[1].map(Math.tanh)]; }   // 方策：a = tanh(W z + b)
function imagineRun(net, starts, hz, grad, keep) {   // ★ 夢：z から hz 歩、モデルの中だけで進める。報酬の合計の平均を返す。grad なら方策の勾配（−報酬の）をためる
  let tot = 0, paths = []; if (grad) mlpZero(net);
  for (let z0 of starts) {
    let z = z0, tape = [], path = keep ? [z0] : null;
    for (let t = 0; t < hz; t++) {
      let [aa, a] = act(net, z), an = mlpForward(dyn, zaIn(z, a)), d = an[an.length - 1], zn = z.map((v, i) => v + d[i]), ar = mlpForward(rewNet, zn);
      tot += ar[ar.length - 1][0]; tape.push([aa, a, an, ar]); z = zn; if (keep) path.push(zn);
    }
    if (keep) paths.push(path);
    if (grad) {                         // 想像した未来をさかのぼって逆伝播（世界モデルは動かさず、方策だけ直す）
      let gz = new Float64Array(ZD);
      for (let t = hz - 1; t >= 0; t--) {
        let [aa, a, an, ar] = tape[t], gr = mlpBackward(rewNet, ar, [-1 / starts.length], true);
        for (let i = 0; i < ZD; i++) gz[i] += gr[i];
        let gin = mlpBackward(dyn, an, gz, true), gprev = new Float64Array(ZD), ga = new Float64Array(AD);
        for (let i = 0; i < AD; i++) ga[i] = gin[ZD + i] * (1 - a[i] * a[i]);
        let gzA = mlpBackward(net, aa, ga);
        for (let i = 0; i < ZD; i++) gprev[i] = gz[i] + gin[i] + gzA[i];
        gz = gprev;
      }
    }
  }
  return { ret: tot / starts.length, paths };
}
function realReturn(net, n, sd) { let tot = 0, keep = rngState; seedRng(sd); for (let e = 0; e < n; e++) { let s = envStart(); for (let t = 0; t < EP_LEN; t++) { s = envStep(s, act(net, mlpOut(enc, envObs(s)))[1]); tot += envRew(s); } } rngState = keep; return tot / n; }
function realReturnNoEnc(w, n, sd, count) {   // 本物だけで練習する方の評価（センサーをそのまま使う直線の方策）。count なら使った本物の歩数を数える
  let tot = 0, keep = rngState; seedRng(sd);
  for (let e = 0; e < n; e++) { let s = envStart(); for (let t = 0; t < EP_LEN; t++) { let o = envObs(s), a = [0, 0]; for (let k = 0; k < AD; k++) { let v = w[k * (OD + 1) + OD]; for (let i = 0; i < OD; i++) v += w[k * (OD + 1) + i] * o[i]; a[k] = Math.tanh(v); } s = envStep(s, a); tot += envRew(s); if (count) realSteps++; } }
  rngState = keep; return tot / n;
}
function restart(sd) {
  worldSeed = sd; seedRng(sd); mixM = new Float64Array(OD * 4); for (let i = 0; i < mixM.length; i++) mixM[i] = randn() * 0.6;
  data = []; let states = [];
  for (let e = 0; e < N_RAND_EP; e++) { let s = envStart(), a = [0, 0]; for (let t = 0; t < EP_LEN; t++) { if (t % 3 === 0) a = [rndRange(-1, 1), rndRange(-1, 1)]; let s2 = envStep(s, a); data.push([envObs(s), a.slice(), envRew(s2), envObs(s2)]); states.push(s); s = s2; } }
  newModels(); wmDone = 0; acDone = 0; curveDream = []; curveReal = []; realSteps = 0; readW = null; demo = null;
  mf = { w: new Float64Array(AD * (OD + 1)), best: 0, sig: 0.3, n: 0 }; mf.best = realReturnNoEnc(mf.w, 4, 900, true); curveReal.push([realSteps, realReturnNoEnc(mf.w, 8, 999, false)]);
  dataStates = states;
}
function fitReadout() {                 // 絵にするためだけ：z → (x, y) の直線の読み出し（最小二乗）
  readW = lstsq(data.map((d) => [...mlpOut(enc, d[0]), 1]), dataStates.map((s) => [s[0], s[1]]), 1e-6);
}
function zToXY(z) { return readW ? linApply(readW, [...z, 1]) : [0, 0]; }

function draw() {
  tankBg();
  hudTitle('夢の中で練習する：世界モデルの中で想像した未来だけで、方策を練習する（おもちゃ版）', 'スペース 最初から（新しいデータ）　↑↓ 夢の長さ　D 想像の道 表示 ⇔ 消す　R 最初から（同じ種）');
  let hz = HZ_LIST[hzIdx];
  // ---- 学ぶ（1 コマに少しずつ）
  if (wmDone < WM_STEPS) { for (let k = 0; k < 60 && wmDone < WM_STEPS; k++, wmDone++) wmTrain(16, 3e-3); if (wmDone >= WM_STEPS) { fitReadout(); curveDream.push([acDone, realReturn(actor, 8, 999)]); } }
  else if (acDone < ACTOR_STEPS) {
    for (let k = 0; k < 4 && acDone < ACTOR_STEPS; k++, acDone++) { let st = []; for (let q = 0; q < 8; q++) st.push(mlpOut(enc, data[rndInt(data.length)][0])); imagineRun(actor, st, hz, true, false); adamStep(actor, 1e-2, 1); }
    if (acDone % 20 === 0) curveDream.push([acDone, realReturn(actor, 8, 999)]);   // 評価だけ（練習には使わない）
  }
  if (realSteps < 40000 && frameCount % 2 === 0) {   // 本物だけで練習：方策の数をランダムにずらし、本物で 4 回ためして良ければ採用（2 コマに 1 回）
    let cand = mf.w.map((v) => v + mf.sig * randn()), r = realReturnNoEnc(cand, 4, 900, true); mf.n++;
    if (r > mf.best) { mf.w = cand; mf.best = r; mf.sig = Math.min(1, mf.sig * 1.3); } else mf.sig = Math.max(0.02, mf.sig * 0.93);
    if (mf.n % 4 === 0) curveReal.push([realSteps, realReturnNoEnc(mf.w, 8, 999, false)]);   // 評価は夢の方と同じ 8 回（数えない）
  }
  // ---- 左：本物の世界で、いまの方策を動かす + 想像の道
  let T = Math.min(440, height - 260), ox = 40, oy = 120, toS = (x, y) => [ox + (x + 1) * T / 2, oy + (1 - y) * T / 2];
  noStroke(); fill(...PANEL); rect(ox, oy, T, T, 6);
  let gp = toS(GOAL7[0], GOAL7[1]); noFill(); stroke(...MINT); strokeWeight(3); circle(gp[0], gp[1], 34); circle(gp[0], gp[1], 10);
  if (wmDone >= WM_STEPS) {
    if (!demo || demo.t >= EP_LEN) demo = { s: envStart(), t: 0, trail: [] };
    let z = mlpOut(enc, envObs(demo.s));
    if (showDream) { let im = imagineRun(actor, [z], hz, false, true).paths[0]; stroke(...CORAL, 200); strokeWeight(2); drawingContext.setLineDash([4, 5]); polyline(im.map((q) => { let p = zToXY(q); return toS(p[0], p[1]); })); drawingContext.setLineDash([]); }
    if (frameCount % 3 === 0) { demo.s = envStep(demo.s, act(actor, z)[1]); demo.t++; demo.trail.push(demo.s.slice(0, 2)); }
    stroke(...GOLD, 150); strokeWeight(2); polyline(demo.trail.map((q) => toS(q[0], q[1])));
    let b = toS(demo.s[0], demo.s[1]); noStroke(); fill(...GOLD); circle(b[0], b[1], 18);
    drawBars(z, ox + T + 20, oy + 20, '潜在 z', LILAC);
    drawBars(envObs(demo.s), ox + T + 20, oy + 170, 'センサー 8 個', AQUA);
  }
  note('金 = 本物で動く点（いまの方策）　点線 = 同じ所から夢で ' + hz + ' 歩想像した道', ox, oy + T + 26, INK, 13);
  note('緑の輪 = 目標。報酬 = −（目標との距離）²', ox, oy + T + 48, DIMC, 13);
  let phase = wmDone < WM_STEPS ? '② 世界モデルを学ぶ ' + wmDone + ' / ' + WM_STEPS : acDone < ACTOR_STEPS ? '③ 夢の中で練習 ' + acDone + ' / ' + ACTOR_STEPS : '④ 練習おわり：本物で試している';
  panelBox(ox, oy + T + 70, T + 130, 100);
  note('① 本物でランダムに ' + data.length + ' 歩集めた（これだけ）', ox + 16, oy + T + 96, INK, 14);
  note(phase, ox + 16, oy + T + 122, wmDone < WM_STEPS ? AQUA : GOLD, 15);
  note('夢の長さ ' + hz + ' 歩（↑↓）', ox + 16, oy + T + 148, DIMC, 13);
  // ---- 右：本物での成績と、使った本物の歩数
  let rx = ox + T + 190, gw = Math.max(240, width - rx - 40), g = { x: rx + 10, y: 140, w: gw - 10, h: 300, x0: 2, x1: 4.7, y0: -40, y1: 0 };
  plotAxes(g, '練習に使った本物の歩数（log10：2 = 100 歩、3 = 1000 歩、4 = 1 万歩）', '本物での成績（30 歩の報酬の合計、8 回の平均）', [2, 3, 4], [-40, -30, -20, -10, 0]);
  stroke(...AQUA); strokeWeight(2); polyline(curveReal.map((p) => [gX(g, log10Safe(Math.max(100, p[0]))), gY(g, p[1])]));
  let dx = gX(g, log10Safe(data.length)); stroke(...GOLD); strokeWeight(4); polyline(curveDream.map((p) => [dx + p[0] / ACTOR_STEPS * 6, gY(g, p[1])]));
  for (let p of curveDream.slice(-1)) { noStroke(); fill(...GOLD); circle(dx + p[0] / ACTOR_STEPS * 6, gY(g, p[1]), 10); }
  legend(rx + 10, 505, [[GOLD, '夢で練習（本物は ' + data.length + ' 歩だけ。点は練習が進むと上へ）'], [AQUA, '本物だけで練習（ランダムに直して、本物で 4 回ためす）']]);
  panelBox(rx, 555, gw, 130);
  let lastD = curveDream.length ? curveDream[curveDream.length - 1][1] : NaN;
  note('夢で練習：成績 ' + fmtN(lastD, 1) + '　本物 ' + data.length + ' 歩', rx + 16, 583, GOLD, 15);
  note('本物だけ：成績 ' + fmtN(curveReal[curveReal.length - 1][1], 1) + '　本物 ' + realSteps + ' 歩', rx + 16, 609, AQUA, 15);
  note('何もしないと約 −31。目標へまっすぐ行く手作りの方策で約 −6', rx + 16, 637, DIMC, 13);
  note('夢の中なら、本物のロボットを動かさずに何千回でも練習できる', rx + 16, 661, DIMC, 13);
  drawSelfTest();
}
function drawBars(v, x, y, ttl, col) {
  note(ttl, x, y, INK, 13);
  for (let i = 0; i < v.length; i++) { let h = clampv(v[i], -2, 2) * 25; noStroke(); fill(...col); rect(x + i * 18, y + 70 - Math.max(0, h), 12, Math.abs(h)); }
  stroke(...LINEC); strokeWeight(1); line(x - 2, y + 70, x + v.length * 18, y + 70);
}
function keyPressed() {
  if (key === ' ') restart(worldSeed + 1);
  if (key === 'r' || key === 'R') { hzIdx = 2; restart(76); }
  if (key === UP_ARROW || key === DOWN_ARROW) { hzIdx = clampv(hzIdx + (key === UP_ARROW ? 1 : -1), 0, HZ_LIST.length - 1); if (wmDone >= WM_STEPS) { seedRng(worldSeed + 5); actor = mlpNew([ZD, AD], 0.1); acDone = 0; curveDream = [[0, realReturn(actor, 8, 999)]]; } }
  if (key === 'd' || key === 'D') showDream = !showDream;
  return false;
}

// やってみよう
// 1. 夢の長さを 5 歩にすると、本物での成績はどうなる？（遠い目標の良さが見えない）
// 2. N_RAND_EP を 5 にすると（集めるデータが少ない）、夢の練習は本物でうまくいく？
// 3. 本物だけで練習する方は、夢と同じ成績になるまでに本物を何歩使った？
// 4. 想像の道（点線）と、本当に進んだ道（金）は合っている？ 合わない所はどこ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(71); mixM = new Float64Array(OD * 4); for (let i = 0; i < mixM.length; i++) mixM[i] = randn() * 0.6;
  let s = [0.2, -0.3, 0.5, 0.1], o = envObs(s);
  check('センサー = 混ぜる行列 × 状態（8 個）', o.length === OD && near(o[3], mixM[12] * 0.2 + mixM[13] * -0.3 + mixM[14] * 0.5 + mixM[15] * 0.1, 1e-12));
  check('本物の 1 歩 = 式（壁から遠いとき）', near(envStep(s, [1, 0])[2], 0.5 + DT7 * (3 - 1.5 * 0.5), 1e-12));
  data = []; for (let e = 0; e < 4; e++) { let st = envStart(); for (let t = 0; t < 20; t++) { let a = [rndRange(-1, 1), rndRange(-1, 1)], s2 = envStep(st, a); data.push([envObs(st), a, envRew(s2), envObs(s2)]); st = s2; } }
  newModels(); let set = data.slice(0, 40), l0 = wmLoss(set);
  for (let k = 0; k < 300; k++) wmTrain(8, 3e-3);
  check('世界モデル：300 回学ぶと損失が半分より小さくなる', wmLoss(set) < 0.5 * l0);
  let st = [0, 1, 2].map((i) => mlpOut(enc, data[i * 9][0]));
  imagineRun(actor, st, 6, true, false);
  check('夢の報酬の合計の勾配（想像の中を逆伝播）= 中心差分（相対 1e-4）', gradAgree(netParams(actor), () => -imagineRun(actor, st, 6, false, false).ret) < 1e-4);
  let r0 = imagineRun(actor, st, 10, false, false).ret;
  for (let k = 0; k < 100; k++) { imagineRun(actor, st, 10, true, false); adamStep(actor, 1e-2, 1); }
  check('夢の中で 100 回練習すると、想像の中の報酬の合計が増える', imagineRun(actor, st, 10, false, false).ret > r0);
  let p = imagineRun(actor, st, 7, false, true).paths;
  check('想像の道は 3 本 × 8 個の z（はじめ + 7 歩）', p.length === 3 && p.every((q) => q.length === 8 && q[7].length === ZD));
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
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
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let j = 0; j < L.nin; j++) { let hj = h[j]; if (hj === 0) continue; for (let i = 0, r = j; i < L.nout; i++, r += L.nin) o[i] += L.W[r] * hj; }   // 0 の入力は飛ばす（画像は 0 が多い）
    for (let i = 0; i < L.nout; i++) { o[i] += L.b[i]; if (li < nl - 1) o[i] = Math.tanh(o[i]); }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy, noParam) {   // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す（noParam なら足し込まない）
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) {
      let gi = g[i], r = i * L.nin; if (gi === 0) continue;
      if (!noParam) { L.gb[i] += gi; for (let j = 0; j < L.nin; j++) if (inp[j] !== 0) L.gW[r + j] += gi * inp[j]; }
      for (let j = 0; j < L.nin; j++) gin[j] += L.W[r + j] * gi;
    }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean Σ (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let fd = fdParam(P, i, () => mlpLoss(net, xs, ys));
    worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
function netParams(net) { let out = []; for (let L of net.layers) out.push([L.W, L.gW], [L.b, L.gb]); return out; }   // [値, 勾配] の組
// ---- 最小二乗：連立 1 次方程式（ガウスの消去法、ピボット選択つき）と正規方程式
function solveLin(A, y) {               // A は n × n（配列の配列）。解けなければ null
  let n = y.length, M = A.map((r, i) => [...r, y[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function lstsq(X, Y, ridge) {           // ★ Y ≈ X W を最小にする W（X の行 = 1 つのデータ）。戻り値 W[j][i]：出力 i への入力 j の係数
  let d = X[0].length, m = Y[0].length, A = [], W = [];
  for (let i = 0; i < d; i++) { A.push(new Array(d).fill(0)); A[i][i] = ridge || 0; }
  for (let k = 0; k < X.length; k++) for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) A[i][j] += X[k][i] * X[k][j];
  for (let o = 0; o < m; o++) {
    let b = new Array(d).fill(0); for (let k = 0; k < X.length; k++) for (let i = 0; i < d; i++) b[i] += X[k][i] * Y[k][o];
    let w = solveLin(A, b); if (!w) return null; W.push(w);
  }
  return W[0].map((_, j) => W.map((w) => w[j]));
}
function linApply(W, x) { let m = W[0].length, o = new Float64Array(m); for (let j = 0; j < W.length; j++) for (let i = 0; i < m; i++) o[i] += W[j][i] * x[j]; return o; }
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
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
