// ============================================
// 06 目標つきの方策 ─ 「どこへ行くか（目標）」も入力に加えた 1 つの方策 π(行動 | 状態, 目標) で、いろいろな目標へ行く。
// データは「遊び」の軌跡：ロボットが目標を決めてうろうろ動くが、たいてい目標には着かない（失敗）。
// 後知恵の付け替え：失敗した軌跡でも「実はその先で通った場所が目標だった」と目標を付け替えれば、全部が成功例になる。
// 水色 = 元の目標に着いた軌跡だけで学んだ方策、桃 = 付け替えで増やしたデータで学んだ方策。
// クリック 目標を置く / スペース 新しいスタート / H 付け替えの例 / ↑↓ 遊びの本数 / R 種を変える
// ============================================

const TLEN = 40, SPD6 = 0.06, REACH = 0.2;   // ★ 1 本の長さ、1 歩の大きさ、「着いた」とみなす距離（遊びのデータ）
const TRAIN_STEPS = 2000, STEPS_PER_FRAME = 15, MAX_RUN = 120;
let nPlay = 200, plays = [], setA = { X: [], Y: [] }, setB = { X: [], Y: [] }, netA, optA, netB, optB, stepsDone = 0, lossA = [], lossB = [];
let robots = [], goalNow = [0.6, 0.6], exIdx = 0, seedNo = 1, rateA = -1, rateB = -1, winsA = 0, winsB = 0, tries = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ 遊びの軌跡：向きを少しずつ変えながらうろうろ。目標 goal は決めるが、そこへ向かうわけではない
function playTraj() {
  let s = [rnd() * 2 - 1, rnd() * 2 - 1], v = [0, 0], S = [s.slice()], A = [], goal = [rnd() * 2 - 1, rnd() * 2 - 1];
  for (let t = 0; t < TLEN; t++) {
    let a = rnd() * 2 * Math.PI; v = [0.8 * v[0] + 0.6 * Math.cos(a), 0.8 * v[1] + 0.6 * Math.sin(a)];
    let L = Math.hypot(v[0], v[1]); if (L > 1) v = [v[0] / L, v[1] / L];
    A.push(v.slice()); s = [clampv(s[0] + SPD6 * v[0], -1, 1), clampv(s[1] + SPD6 * v[1], -1, 1)]; S.push(s.slice());
  }
  return { S, A, goal, ok: Math.hypot(s[0] - goal[0], s[1] - goal[1]) < REACH };
}
function inp6(s, g) { return [g[0] - s[0], g[1] - s[1], s[0], s[1]]; }   // 方策の入力：目標までの差と、いまの位置
// ★ 後知恵の付け替え：t 歩めの例の目標を「t より先で実際に通った場所」にする（最後の 1 本だけなら final）
function relabel(e, t) { let t2 = t + 1 + Math.floor(rnd() * (TLEN - t)); return e.S[t2]; }
function rebuild() {
  seedRng(7460 + seedNo * 7); plays = []; setA = { X: [], Y: [] }; setB = { X: [], Y: [] };
  for (let k = 0; k < nPlay; k++) plays.push(playTraj());
  for (let e of plays) {
    if (e.ok) for (let t = 0; t < TLEN; t++) { setA.X.push(inp6(e.S[t], e.goal)); setA.Y.push(e.A[t]); }   // 元の目標で成功した軌跡だけ
    for (let t = 0; t < TLEN; t++) { setB.X.push(inp6(e.S[t], relabel(e, t))); setB.Y.push(e.A[t]); }   // 全部の軌跡を付け替えて使う
  }
  netA = makeNet([4, 32, 32, 2]); optA = makeAdam(netA); netB = makeNet([4, 32, 32, 2]); optB = makeAdam(netB);
  stepsDone = 0; lossA = []; lossB = []; rateA = -1; rateB = -1; winsA = 0; winsB = 0; tries = 0; newStart();
}
function act6(nt, s, g) {               // 方策の出力を速さ 0.3〜1 におさめる
  let a = netOut(nt, inp6(s, g)), L = Math.hypot(a[0], a[1]);
  if (L > 1) a = [a[0] / L, a[1] / L]; else if (L < 0.3 && L > 1e-9) a = [(a[0] / L) * 0.3, (a[1] / L) * 0.3];
  return a;
}
function moveBy(s, a) { return [clampv(s[0] + SPD6 * a[0], -1, 1), clampv(s[1] + SPD6 * a[1], -1, 1)]; }
function newStart(g) {
  let st = [rnd() * 1.8 - 0.9, rnd() * 1.8 - 0.9]; if (g) goalNow = g; else goalNow = [rnd() * 1.8 - 0.9, rnd() * 1.8 - 0.9];
  robots = [{ nt: () => netA, s: st.slice(), path: [st.slice()], done: false, ok: false }, { nt: () => netB, s: st.slice(), path: [st.slice()], done: false, ok: false }];
}
function successRate(nt) {               // 決まった 40 組（スタート, 目標）で、120 歩以内に 0.1 まで近づけた割合
  seedRng(4646); let ok = 0;
  for (let k = 0; k < 40; k++) { let s = [rnd() * 2 - 1, rnd() * 2 - 1], g = [rnd() * 2 - 1, rnd() * 2 - 1]; for (let t = 0; t < MAX_RUN; t++) { s = moveBy(s, act6(nt, s, g)); if (Math.hypot(s[0] - g[0], s[1] - g[1]) < 0.1) { ok++; break; } } }
  return ok / 40;
}

function draw() {
  background(...BG);
  if (stepsDone < TRAIN_STEPS) {
    seedRng(7461 + stepsDone); let la = 0, lb = 0;
    for (let k = 0; k < STEPS_PER_FRAME; k++) { la += fitStep(netA, optA, setA.X, setA.Y, 32, 0.003); lb += fitStep(netB, optB, setB.X, setB.Y, 32, 0.003); stepsDone++; }
    lossA.push(la / STEPS_PER_FRAME); lossB.push(lb / STEPS_PER_FRAME);
    if (stepsDone >= TRAIN_STEPS) { rateA = successRate(netA); rateB = successRate(netB); newStart(); }
  }
  for (let k = 0; k < 2; k++) for (let r of robots) {
    if (r.done) continue;
    r.s = moveBy(r.s, act6(r.nt(), r.s, goalNow)); r.path.push(r.s.slice());
    if (Math.hypot(r.s[0] - goalNow[0], r.s[1] - goalNow[1]) < 0.1) { r.done = true; r.ok = true; }
    else if (r.path.length > MAX_RUN) r.done = true;
  }
  if (robots.every((r) => r.done)) { if (robots[0].wait === undefined) { tries++; if (robots[0].ok) winsA++; if (robots[1].ok) winsB++; robots[0].wait = 50; } else if (--robots[0].wait <= 0) newStart(); }
  hudTitle('目標つきの方策と、後知恵の付け替え', 'クリック 目標を置く　スペース 新しいスタート　H 付け替えの例 ' + (exIdx + 1) + '　↑↓ 遊びの本数 ' + nPlay + '　R 種を変える　（学習 ' + stepsDone + ' / ' + TRAIN_STEPS + '）');
  // ---- 場
  let S = Math.min(height - 150, width * 0.45), ox = 30 + S / 2, oy = 100 + S / 2, sc = S / 2.2;
  let X = (v) => ox + v * sc, Y = (v) => oy - v * sc;
  noStroke(); fill(...PANEL); rect(30, 100, S, S, 6);
  for (let k = 0; k < plays.length; k += Math.max(1, Math.floor(plays.length / 40))) { stroke(DIMC[0], DIMC[1], DIMC[2], 60); strokeWeight(1); polyline(plays[k].S.map((q) => [X(q[0]), Y(q[1])])); }
  // 付け替えの例
  let ex = plays[exIdx % plays.length], end = ex.S[TLEN];
  stroke(...ORNG); strokeWeight(2.5); polyline(ex.S.map((q) => [X(q[0]), Y(q[1])]));
  stroke(255, 100, 100); strokeWeight(3); line(X(ex.goal[0]) - 7, Y(ex.goal[1]) - 7, X(ex.goal[0]) + 7, Y(ex.goal[1]) + 7); line(X(ex.goal[0]) + 7, Y(ex.goal[1]) - 7, X(ex.goal[0]) - 7, Y(ex.goal[1]) + 7);
  noStroke(); fill(...LEAF); circle(X(end[0]), Y(end[1]), 14);
  note('元の目標 ×' + (ex.ok ? '（着いた）' : '（着かなかった）') + ' → 付け替え ●（実際に着いた所）', 40, 100 + S - 12, ORNG, 13);
  noStroke(); fill(...CHALK); circle(X(goalNow[0]), Y(goalNow[1]), 20);
  for (let i = 0; i < 2; i++) { let r = robots[i], col = i ? PINK : SKY; stroke(...col); strokeWeight(2.5); polyline(r.path.map((q) => [X(q[0]), Y(q[1])])); noStroke(); fill(...col); circle(X(r.s[0]), Y(r.s[1]), 14); }
  note('灰 = 遊びのデータ（' + plays.length + ' 本）　黄 = いまの目標', 30, 100 + S + 26, INK, 14);
  // ---- 右：データの数と成績
  let px = 30 + S + 50, pw = width - px - 30, nOk = plays.filter((e) => e.ok).length;
  note('遊びの軌跡 ' + plays.length + ' 本のうち、元の目標に着いたのは ' + nOk + ' 本', px, 130, INK, 15);
  legend(px, 160, [[SKY, '着いた軌跡だけ（元の目標）：' + setA.X.length + ' 組'], [PINK, '全部を付け替え（後知恵）：' + setB.X.length + ' 組']]);
  let g = { x: px + 20, y: 240, w: pw - 30, h: Math.min(170, height * 0.22), x0: 0, x1: TRAIN_STEPS / STEPS_PER_FRAME, y0: -3, y1: 0 };
  plotAxes(g, '学習', '損失 log10', [], [-3, -2, -1, 0]); drawCurve(g, lossA.map(log10s), SKY, 2); drawCurve(g, lossB.map(log10s), PINK, 2);
  let by = g.y + g.h + 60;
  note('決まった 40 組（スタート, 目標）で 0.1 まで近づけた割合', px, by, INK, 14);
  for (let i = 0; i < 2; i++) {
    let v = i ? rateB : rateA, col = i ? PINK : SKY, w = (pw - 120) * Math.max(0, v);
    noStroke(); fill(...PANEL); rect(px + 100, by + 18 + i * 34, pw - 120, 24, 4); fill(...col); rect(px + 100, by + 18 + i * 34, w, 24, 4);
    note(i ? '付け替え' : '着いただけ', px, by + 35 + i * 34, col, 14); note(v < 0 ? '学習中…' : Math.round(v * 100) + '%', px + 108, by + 35 + i * 34, INK, 14);
  }
  note('画面の上の勝負：水色 ' + winsA + ' / ' + tries + '　桃 ' + winsB + ' / ' + tries, px, by + 110, INK, 14);
  drawSelfTest();
}

function mousePressed() {
  let S = Math.min(height - 150, width * 0.45), sc = S / 2.2;
  if (mouseX > 30 && mouseX < 30 + S && mouseY > 100 && mouseY < 100 + S) newStart([clampv((mouseX - 30 - S / 2) / sc, -1, 1), clampv(-(mouseY - 100 - S / 2) / sc, -1, 1)]);
}
function keyPressed() {
  if (key === ' ') newStart();
  if (key === 'h' || key === 'H') exIdx = (exIdx + 1) % Math.max(1, plays.length);
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === UP_ARROW && nPlay < 400) { nPlay += 50; rebuild(); }
  if (key === DOWN_ARROW && nPlay > 50) { nPlay -= 50; rebuild(); }
  return false;
}

// やってみよう
// 1. 遊びの本数を 50 にすると、元の目標に着いた軌跡は何本？ 水色の方策はどこへ行く？
// 2. relabel を「いつも最後の場所」（e.S[TLEN]）にすると、成績は変わる？
// 3. 付け替えた例の行動はでたらめな遊びなのに、目標へ向かえるのはなぜ？（平均すると、その先へ向かう向きになる）
// 4. 言葉の指示（「左の箱へ」）を目標のかわりに入力すると？（シリーズ 77 の VLA へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7406);
  let tr = []; for (let k = 0; k < 30; k++) tr.push(playTraj());
  check('遊びの軌跡：状態は ' + (TLEN + 1) + ' 個、行動は ' + TLEN + ' 個、全部 [−1, 1] の中', tr.every((e) => e.S.length === TLEN + 1 && e.A.length === TLEN && e.S.every((q) => Math.abs(q[0]) <= 1 && Math.abs(q[1]) <= 1)));
  let okFinal = tr.every((e) => { let g = e.S[TLEN], s = e.S[0]; for (let t = 0; t < TLEN; t++) s = moveBy(s, e.A[t]); return s[0] === g[0] && s[1] === g[1]; });
  check('目標を「最後に着いた場所」に付け替えると、どの軌跡も（行動をそのままやり直して）ぴったり目標に着く', okFinal);
  let okFut = true; for (let e of tr) for (let t = 0; t < TLEN; t += 7) { let g = relabel(e, t), idx = e.S.findIndex((q, i) => i > t && q === g); if (idx <= t) okFut = false; }
  check('「その先で通った場所」への付け替え：目標はいつも t より後の状態', okFut);
  let nOk = tr.filter((e) => e.ok).length, nA = 0, nB = 0; for (let e of tr) { if (e.ok) nA += TLEN; nB += TLEN; }
  check('数え方：元の目標で使える例 = 着いた ' + nOk + ' 本 × ' + TLEN + '、付け替え後 = ' + tr.length + ' 本 × ' + TLEN + ' = ' + nB, nA === nOk * TLEN && nB === 30 * TLEN && nOk < 30);
  let X = [], Y = []; for (let e of tr) for (let t = 0; t < TLEN; t++) { X.push(inp6(e.S[t], relabel(e, t))); Y.push(e.A[t]); }
  let nt = makeNet([4, 8, 8, 2]), idx = [0, 100, 500, 900], r = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, r.grads, 6);
  check('目標つき方策のネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y); for (let k = 0; k < 200; k++) fitStep(nt, op, X, Y, 32, 0.003);
  check('損失が下がる（' + l0.toExponential(2) + ' → ' + datasetLoss(nt, X, Y).toExponential(2) + '）', datasetLoss(nt, X, Y) < l0);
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
