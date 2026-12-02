// ============================================
// 12 自分でお手本を見せる ─ マウスでアームの先（手先）を動かし、丸い物（桃）を押して黄色の目標に入れるお手本を見せる（遠隔操作）。
// 見せるたびに（観測, 行動）がたまり、その場で行動クローニング。スペースでロボットにまかせると、まねして押す。
// はじめから「回りこんで押す」計画のお手本（スクリプト）が 3 本入っている。自分のお手本を足すと、どう変わる？
// 観測 = [物 − 手先, 目標 − 物]、行動 = 手先の速度。アームの角度は逆運動学（シリーズ 21）で手先から計算。
// ドラッグ お手本を見せる / スペース ロボットにまかせる / N 置き直す / E 計画のお手本を 1 本足す / C お手本を全部消す / R 最初から
// ============================================

const EE_R = 0.035, PUCK_R = 0.05, GOAL12 = [0.5, 0.2], GOAL_RAD = 0.08, VSTEP = 0.012;   // ★ 手先・物の大きさ、目標、1 歩の最大移動
const MAX_STEPS12 = 450, TRAIN_AFTER = 800, STEPS_PER_FRAME = 20;   // ★ 1 回の最大歩数、データが増えたら学ぶ回数、1 フレームの回数
let arm12, ee = [0.5, 0.85], puck = [0.5, 0.6], X12 = [], Y12 = [], demoCount = 0, net12, opt12, trainLeft = 0, lossHist12 = [];
let robotOn = true, recording = false, recSteps = 0, tSteps = 0, wins = 0, triesN = 0, trailR = [], seedNo = 1, flash = 0, flashMsg = '';
let ax = 0, ay = 0, tabS = 1;                // 机の画面上の位置と大きさ

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() {
  seedRng(7412 + seedNo); X12 = []; Y12 = []; demoCount = 0; net12 = makeNet([4, 32, 32, 2]); opt12 = makeAdam(net12); lossHist12 = [];
  for (let k = 0; k < 3; k++) addScriptDemo();
  trainLeft = TRAIN_AFTER * 2; wins = 0; triesN = 0; place();
}
function place() { puck = [0.3 + rnd() * 0.4, 0.5 + rnd() * 0.2]; ee = [0.3 + rnd() * 0.4, 0.88]; tSteps = 0; trailR = []; }
function obs12(e, p) { return [(p[0] - e[0]) * 4, (p[1] - e[1]) * 4, (GOAL12[0] - p[0]) * 4, (GOAL12[1] - p[1]) * 4]; }
// ★ 押す物理：手先が動いたあと、物と重なっていたら、重なった分だけ物を押し出す
function pushStep(e, p, v) {
  e[0] = clampv(e[0] + v[0], 0.02, 0.98); e[1] = clampv(e[1] + v[1], 0.02, 0.98);
  let dx = p[0] - e[0], dy = p[1] - e[1], d = Math.hypot(dx, dy) || 1e-9, ov = EE_R + PUCK_R - d;
  if (ov > 0) { p[0] = clampv(p[0] + (dx / d) * ov, PUCK_R, 1 - PUCK_R); p[1] = clampv(p[1] + (dy / d) * ov, PUCK_R, 1 - PUCK_R); }
}
function inGoal(p) { return Math.hypot(p[0] - GOAL12[0], p[1] - GOAL12[1]) < GOAL_RAD - 0.02; }
function capV(v) { let L = Math.hypot(v[0], v[1]); return L > VSTEP ? [(v[0] * VSTEP) / L, (v[1] * VSTEP) / L] : v; }
// ★ 計画のお手本：物の「目標と反対側」に回りこみ（物の前にいたら横へよける）、そこから目標の方向へ押す
function scriptV(e, p) {
  let nx = GOAL12[0] - p[0], ny = GOAL12[1] - p[1], nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
  let bx = p[0] - nx * (PUCK_R + EE_R + 0.015), by = p[1] - ny * (PUCK_R + EE_R + 0.015), rx = e[0] - p[0], ry = e[1] - p[1], front = rx * nx + ry * ny, dB = Math.hypot(e[0] - bx, e[1] - by);
  if (dB < 0.02) { let side = (rx * -ny + ry * nx), cx = -(-ny) * side * 0.3, cy = -nx * side * 0.3; return capV([(nx + cx) * VSTEP, (ny + cy) * VSTEP]); }   // 押す（線からずれたら少し戻す）
  if (front > -0.03 && Math.hypot(rx, ry) < PUCK_R + EE_R + 0.06) { let sx = -ny, sy = nx, sg = rx * sx + ry * sy >= 0 ? 1 : -1; return capV([(sg * sx - nx * 0.5) * VSTEP, (sg * sy - ny * 0.5) * VSTEP]); }   // 物の前：横へ回る
  return capV([bx - e[0], by - e[1]]);
}
function addScriptDemo() {                 // 計画のお手本を 1 本ぶん記録（成功するまで、最大 MAX_STEPS12 歩）
  let e = [0.3 + rnd() * 0.4, 0.88], p = [0.3 + rnd() * 0.4, 0.5 + rnd() * 0.2];
  for (let t = 0; t < MAX_STEPS12 && !inGoal(p); t++) { let v = scriptV(e, p); X12.push(obs12(e, p)); Y12.push([v[0] / VSTEP, v[1] / VSTEP]); pushStep(e, p, v); }
  demoCount++; trainLeft = TRAIN_AFTER;
}
function policyV(e, p) { let o = netOut(net12, obs12(e, p)); return capV([o[0] * VSTEP, o[1] * VSTEP]); }
function toTable(mx, my) { return [(mx - ax) / tabS, (my - ay) / tabS]; }

function draw() {
  background(...BG);
  tabS = Math.min(height - 170, width * 0.5); ax = 40; ay = 100;
  arm12 = { bx: ax + tabS * 0.5, by: ay + tabS * 1.02, l1: tabS * 0.62, l2: tabS * 0.6 };
  if (trainLeft > 0 && X12.length) { seedRng(7413 + trainLeft); let s = 0; for (let k = 0; k < STEPS_PER_FRAME && trainLeft > 0; k++, trainLeft--) s += fitStep(net12, opt12, X12, Y12, 32, 0.003); lossHist12.push(s / STEPS_PER_FRAME); if (lossHist12.length > 400) lossHist12.shift(); }
  // ---- 動かす：ドラッグ中は人、そうでなければロボット
  if (recording) {
    let m = toTable(mouseX, mouseY), v = capV([m[0] - ee[0], m[1] - ee[1]]);
    X12.push(obs12(ee, puck)); Y12.push([v[0] / VSTEP, v[1] / VSTEP]); recSteps++; pushStep(ee, puck, v);
  } else if (robotOn) {
    for (let k = 0; k < 2; k++) {
      pushStep(ee, puck, policyV(ee, puck)); trailR.push(ee.slice()); tSteps++;
      if (inGoal(puck) || tSteps > MAX_STEPS12) { triesN++; if (inGoal(puck)) { wins++; flashMsg = '入った！'; } else flashMsg = '時間切れ'; flash = 40; place(); break; }
    }
  }
  if (flash > 0) flash--;
  hudTitle('自分でお手本を見せる：マウスで押して、ロボットにまねさせる', 'ドラッグ お手本を見せる　スペース ロボット ' + (robotOn ? 'ON' : 'OFF') + '　N 置き直す　E 計画のお手本を足す　C お手本を全部消す　R 最初から');
  // ---- 机
  noStroke(); fill(...PANEL); rect(ax, ay, tabS, tabS, 6);
  noFill(); stroke(...CHALK); strokeWeight(3); circle(ax + GOAL12[0] * tabS, ay + GOAL12[1] * tabS, 2 * GOAL_RAD * tabS);
  stroke(INK[0], INK[1], INK[2], 80); strokeWeight(1.5); polyline(trailR.map((q) => [ax + q[0] * tabS, ay + q[1] * tabS]));
  noStroke(); fill(...PINK); circle(ax + puck[0] * tabS, ay + puck[1] * tabS, 2 * PUCK_R * tabS);
  let ik = armIk(arm12, ax + ee[0] * tabS, ay + ee[1] * tabS, 1), ik2 = armIk(arm12, ax + ee[0] * tabS, ay + ee[1] * tabS, -1);
  if (armFk(arm12, ik2.q1, ik2.q2).y1 < armFk(arm12, ik.q1, ik.q2).y1) ik = ik2;   // ひじが上になるほうを選ぶ
  drawArm(arm12, ik.q1, ik.q2, recording ? CHALK : SKY);
  noFill(); stroke(...INK); strokeWeight(2); circle(ax + ee[0] * tabS, ay + ee[1] * tabS, 2 * EE_R * tabS);
  if (recording) note('お手本を記録中… ' + recSteps + ' 歩', ax + 10, ay + 24, CHALK, 15);
  else if (!robotOn) note('ロボットは止まっている（スペースで動く）', ax + 10, ay + 24, DIMC, 14);
  note('ドラッグで手先を動かして、物（桃）を黄色の円に押し入れよう', ax + 10, ay + 48, DIMC, 13);
  if (flash > 0) note(flashMsg, ax + tabS / 2 - 30, ay + tabS / 2, flashMsg === '入った！' ? LEAF : PINK, 22);
  // ---- 右：データと成績
  let px = ax + tabS + 50, pw = width - px - 30;
  note('お手本 ' + demoCount + ' 本　（観測, 行動）' + X12.length + ' 組', px, 130, INK, 16);
  note(trainLeft > 0 ? '学習中… あと ' + trainLeft + ' 回' : '学習ずみ（お手本が増えたらまた学ぶ）', px, 156, trainLeft > 0 ? CHALK : DIMC, 14);
  note('ロボットの成績：' + wins + ' / ' + triesN + ' 回 入れた', px, 190, LEAF, 16);
  let g = { x: px + 30, y: 240, w: pw - 40, h: Math.min(160, height * 0.22), x0: 0, x1: 400, y0: -3, y1: 0 };
  plotAxes(g, '最近の学習', '損失 log10', [], [-3, -2, -1, 0]); drawCurve(g, lossHist12.map(log10s), SKY, 2);
  // 方策の向きの場（物はいまの位置のまま、手先をいろいろな所に置いたら、どちらへ動く？）
  let fy = g.y + g.h + 60, fs = Math.min(pw - 40, height - fy - 50);
  if (fs > 80) {
    note('手先をそこに置いたら、方策はどちらへ動かす？（物と目標はいまの位置）', px, fy - 12, INK, 13);
    noStroke(); fill(...PANEL); rect(px, fy, fs, fs, 4);
    noFill(); stroke(...CHALK); strokeWeight(1.5); circle(px + GOAL12[0] * fs, fy + GOAL12[1] * fs, 2 * GOAL_RAD * fs);
    noStroke(); fill(...PINK); circle(px + puck[0] * fs, fy + puck[1] * fs, 2 * PUCK_R * fs);
    stroke(...SKY); strokeWeight(1.5);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { let e = [0.05 + i * 0.09, 0.05 + j * 0.09], v = policyV(e, puck), L = Math.hypot(v[0], v[1]) || 1; let x = px + e[0] * fs, y = fy + e[1] * fs; line(x, y, x + (v[0] / L) * 9, y + (v[1] / L) * 9); }
  }
  drawSelfTest();
}

function mousePressed() { let m = toTable(mouseX, mouseY); if (m[0] >= 0 && m[0] <= 1 && m[1] >= 0 && m[1] <= 1) { recording = true; recSteps = 0; } }
function mouseReleased() { if (recording) { recording = false; if (recSteps > 5) { demoCount++; trainLeft = TRAIN_AFTER; } if (inGoal(puck)) { flashMsg = 'お手本で入った！'; flash = 40; place(); } } }
function keyPressed() {
  if (key === ' ') robotOn = !robotOn;
  if (key === 'n' || key === 'N') place();
  if (key === 'e' || key === 'E') addScriptDemo();
  if (key === 'c' || key === 'C') { X12 = []; Y12 = []; demoCount = 0; net12 = makeNet([4, 32, 32, 2]); opt12 = makeAdam(net12); trainLeft = 0; wins = 0; triesN = 0; }
  if (key === 'r' || key === 'R') { seedNo++; restart(); }
  return false;
}

// やってみよう
// 1. C で全部消して、自分のお手本だけで教えよう。何本で入るようになる？
// 2. わざと物の前からまっすぐ押す（回りこまない）お手本ばかり見せると、ロボットはどうなる？
// 3. 右下の矢印の場を見て、ロボットが「どこで迷うか」を見つけよう（04 の多峰性とつながる？）
// 4. VSTEP（1 歩の大きさ）を変えると、お手本と同じ動きになる？ ゆっくり見せることの意味は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7412);
  let arm = { bx: 0, by: 0, l1: 0.6, l2: 0.55 }, worst = 0;
  for (let k = 0; k < 50; k++) { let r = 0.1 + rnd() * 1.0, a = rnd() * Math.PI * 2, p = [r * Math.cos(a), r * Math.sin(a)], q = armIk(arm, p[0], p[1]), f = armFk(arm, q.q1, q.q2); worst = Math.max(worst, Math.hypot(f.x - p[0], f.y - p[1])); }
  check('アームの逆運動学 → 順運動学で手先がもとの点に戻る（届く 50 点、誤差 ' + worst.toExponential(1) + '）', worst < 1e-9);
  let okP = true; for (let k = 0; k < 200; k++) { let e = [rnd(), rnd()], p = [0.2 + rnd() * 0.6, 0.2 + rnd() * 0.6]; pushStep(e, p, [(rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.02]); if (Math.hypot(e[0] - p[0], e[1] - p[1]) < EE_R + PUCK_R - 1e-9) okP = false; }
  check('押したあと、手先と物は重ならない（200 回）', okP);
  let ok = 0; for (let k = 0; k < 6; k++) { let e = [0.3 + rnd() * 0.4, 0.88], p = [0.3 + rnd() * 0.4, 0.5 + rnd() * 0.2]; for (let t = 0; t < MAX_STEPS12 && !inGoal(p); t++) pushStep(e, p, scriptV(e, p)); if (inGoal(p)) ok++; }
  check('計画のお手本は、6 回とも物を目標に入れる（' + ok + ' / 6）', ok === 6);
  let X = [], Y = [], before = 0, e = [0.4, 0.88], p = [0.45, 0.6];
  for (let t = 0; t < 120 && !inGoal(p); t++) { let v = scriptV(e, p); X.push(obs12(e, p)); Y.push([v[0] / VSTEP, v[1] / VSTEP]); pushStep(e, p, v); before++; }
  check('記録した（観測, 行動）の数 = 動かした歩数（' + X.length + '）、行動の大きさ ≤ 1', X.length === before && Y.every((y) => Math.hypot(y[0], y[1]) <= 1 + 1e-9));
  let nt = makeNet([4, 8, 8, 2]), idx = [0, Math.floor(X.length / 3), Math.floor((2 * X.length) / 3), X.length - 1], r = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, r.grads, 6);
  check('ネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y); for (let k = 0; k < 200; k++) fitStep(nt, op, X, Y, 32, 0.003);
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
// ---- 2 関節のアーム（長さ L1, L2、根もと bx, by）。順運動学と逆運動学（ひじは片側だけ）
function armFk(arm, q1, q2) { let x1 = arm.bx + arm.l1 * Math.cos(q1), y1 = arm.by + arm.l1 * Math.sin(q1); return { x1, y1, x: x1 + arm.l2 * Math.cos(q1 + q2), y: y1 + arm.l2 * Math.sin(q1 + q2) }; }
function armIk(arm, x, y, elbow) {      // 届かない点は届くところまで縮める。elbow = −1 でひじを反対側に
  let dx = x - arm.bx, dy = y - arm.by, r = Math.hypot(dx, dy), rMax = arm.l1 + arm.l2 - 1e-6, rMin = Math.abs(arm.l1 - arm.l2) + 1e-6;
  if (r < 1e-9) { dx = rMin; dy = 0; r = rMin; }
  let rr = clampv(r, rMin, rMax); dx *= rr / r; dy *= rr / r;
  let c2 = clampv((rr * rr - arm.l1 * arm.l1 - arm.l2 * arm.l2) / (2 * arm.l1 * arm.l2), -1, 1), q2 = (elbow || 1) * Math.acos(c2);
  let q1 = Math.atan2(dy, dx) - Math.atan2(arm.l2 * Math.sin(q2), arm.l1 + arm.l2 * c2);
  return { q1, q2, reach: rr === r };
}
function drawArm(arm, q1, q2, col) {
  let f = armFk(arm, q1, q2);
  stroke(...col); strokeWeight(12); line(arm.bx, arm.by, f.x1, f.y1); strokeWeight(9); line(f.x1, f.y1, f.x, f.y);
  noStroke(); fill(...INK); circle(arm.bx, arm.by, 18); circle(f.x1, f.y1, 12); fill(...col); circle(f.x, f.y, 14);
  return f;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
