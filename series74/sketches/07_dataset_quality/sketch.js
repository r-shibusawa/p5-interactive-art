// ============================================
// 07 データの質と量 ─ 人のお手本は、うまい人・ふつうの人・へたな人で質がちがう（記録されるのは「その人が実際に切ったハンドル」）。
// 混ぜ方（列）と 1 人あたりの周回数（行）を変えて 12 個の方策を学び、ひとりで走らせた成績を表にする。
// 観測は 00〜03 とちがい「カメラ風」（前方の道の点が左右にどれだけずれて見えるか）なので、少ないデータでもまねやすい。
// 量より質になる場合、コースアウトした失敗の回を除くと良くなる場合を探そう。
// クリック / ← → ↑↓ 表のマスを選ぶ（そのマスの方策が走る） / R 種を変えてやり直す / H お手本の線
// ============================================

const PEOPLE = ['うまい人', 'ふつうの人', 'へたな人'];
const ROWS_N = [1, 3, 6];                 // ★ 1 人あたりの周回数（表の行）
const MIXES = ['うまい人だけ', 'うまい + へた', '3 人全部', '3 人全部 − 失敗の回'];   // 表の列
const TRAIN_STEPS = 600, STEPS_PER_FRAME = 40, EVAL_RUNS = 8;   // ★ 1 マスの学習回数・1 フレームの回数・成績を測る回数
let trk, view, eps = [], cells = [], jobIdx = 0, selR = 0, selC = 0, seedNo = 1, runCar = null, runPath = [], showDemo = true, peopleCols = [];

function setup() {
  createCanvas(windowWidth, windowHeight); peopleCols = [CHALK, SKY, PINK];
  selfTest();
  trk = makeTrack(400); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ★ 3 人の運転のくせ（観測を見て切るハンドル）。うまい人 ≈ お手本、ふつうの人 = 弱めでばらつく、へたな人 = 切り足りず左にかたよる
function personU(who, tk, car) {
  let ue = expertU(tk, car);
  if (who === 0) return ue + 0.08 * randn();
  if (who === 1) return 0.75 * ue + 0.3 * randn();
  return 0.4 * ue + 0.5 + 0.4 * randn();
}
function recordEpisode(tk, who) {       // 1 周ぶん（コースアウトしたらそこまで）。ok = 1 周できたか
  let car = newCar(tk, rndInt(0, tk.n - 1), 0, 0), X = [], Y = [], path = [];
  for (let t = 0; t < lapSteps(tk) && !car.crashed; t++) { let u = clampv(personU(who, tk, car), -U_MAX, U_MAX); X.push(carView(tk, car)); Y.push([u]); path.push([car.x, car.y]); carStep(tk, car, u); }
  return { who, X, Y, path, ok: !car.crashed };
}
function mixEpisodes(all, n, c) {        // n 周ずつ、列 c の混ぜ方で選ぶ
  let pick = all.filter((e) => e.k < n && (c === 0 ? e.who === 0 : c === 1 ? e.who !== 1 : true));
  return c === 3 ? pick.filter((e) => e.ok) : pick;
}
function rebuild() {
  seedRng(7470 + seedNo * 101); eps = [];
  for (let k = 0; k < ROWS_N[ROWS_N.length - 1]; k++) for (let who = 0; who < 3; who++) { let e = recordEpisode(trk, who); e.k = k; eps.push(e); }
  cells = [];
  for (let r = 0; r < ROWS_N.length; r++) for (let c = 0; c < MIXES.length; c++) {
    let X = [], Y = []; for (let e of mixEpisodes(eps, ROWS_N[r], c)) { X.push(...e.X); Y.push(...e.Y); }
    cells.push({ r, c, X, Y, net: makeNet([3, 16, 16, 1]), opt: null, steps: 0, rate: -1, dev: 0 });
  }
  for (let cl of cells) cl.opt = makeAdam(cl.net);
  jobIdx = 0; newRun();
}
function evalCell(cl) {                  // ゆらぎ 0.2 で 8 回走らせて、1 周できた割合と平均の横ずれ
  seedRng(4747); let ok = 0, dev = 0;
  for (let k = 0; k < EVAL_RUNS; k++) { let r = rollout(trk, (c) => netOut(cl.net, carView(trk, c))[0], { i: k * 50, d: 0, psi: 0 }, lapSteps(trk), 0.2); if (r.ok) ok++; dev += meanOf(r.ds.map(Math.abs)) / EVAL_RUNS; }
  cl.rate = ok / EVAL_RUNS; cl.dev = dev;
}
function newRun() { runCar = newCar(trk, 0, 0, 0); runPath = []; }
function cellAt(r, c) { return cells[r * MIXES.length + c]; }

function draw() {
  background(...BG);
  if (jobIdx < cells.length) {           // 表のマスを 1 つずつ学習 → 成績
    let cl = cells[jobIdx]; seedRng(7477 + jobIdx * 1000 + cl.steps);
    for (let k = 0; k < STEPS_PER_FRAME && cl.steps < TRAIN_STEPS; k++) { fitStep(cl.net, cl.opt, cl.X, cl.Y, 32, 0.005); cl.steps++; }
    if (cl.steps >= TRAIN_STEPS) { evalCell(cl); jobIdx++; }
  }
  let sel = cellAt(selR, selC);
  if (sel.rate >= 0) for (let k = 0; k < 2; k++) {
    carStep(trk, runCar, netOut(sel.net, carView(trk, runCar))[0]); runPath.push([runCar.x, runCar.y]);
    if (runCar.crashed || runCar.prog >= trk.n) { newRun(); break; }
  }
  hudTitle('データの質と量：だれのお手本を、どれだけ混ぜる？', 'クリック / ← → ↑↓ マスを選ぶ（そのマスの方策が走る）　R 種を変える　H お手本の線 ' + (showDemo ? '表示' : '隠す') + '　（観測 = カメラ風の前方の道。記録 = その人が実際に切ったハンドル）');
  let tw = Math.min(width * 0.44, 580); view = trkFit(trk, 20, 100, tw, height * 0.6);
  drawTrack(trk, view);
  if (showDemo) for (let e of mixEpisodes(eps, ROWS_N[selR], selC)) drawPathW(view, e.path, peopleCols[e.who], 1.5, 150);
  if (sel.rate >= 0) { drawPathW(view, runPath, INK, 2.5); drawCar(view, runCar, INK); }
  let ly = 100 + height * 0.6 + 20;
  legend(40, ly, PEOPLE.map((p, w) => [peopleCols[w], p + '：' + eps.filter((e) => e.who === w && e.ok).length + ' / ' + eps.filter((e) => e.who === w).length + ' 回 1 周できた']));
  note('線 = 選んだマスの学習に使ったお手本　白 = その方策がひとりで走る', 40, ly + 72, DIMC, 13);
  // ---- 成績の表
  let tx = 20 + tw + 40, tww = width - tx - 30, cw = Math.min(170, (tww - 120) / MIXES.length), ch = 70, ty = 150;
  note('1 周できた割合（' + EVAL_RUNS + ' 回、ゆらぎ 0.2）と、平均の横ずれ', tx, ty - 34, INK, 15);
  textSize(13); textAlign(CENTER, BOTTOM); fill(...DIMC); noStroke();
  for (let c = 0; c < MIXES.length; c++) text(MIXES[c], tx + 120 + c * cw + cw / 2, ty - 6);
  for (let r = 0; r < ROWS_N.length; r++) {
    noStroke(); fill(...DIMC); textAlign(RIGHT, CENTER); textSize(13); text('1 人 ' + ROWS_N[r] + ' 周', tx + 110, ty + r * ch + ch / 2);
    for (let c = 0; c < MIXES.length; c++) {
      let cl = cellAt(r, c), x = tx + 120 + c * cw, y = ty + r * ch, v = cl.rate < 0 ? 0 : cl.rate;
      fill(PANEL[0] + v * (LEAF[0] * 0.6 - PANEL[0]), PANEL[1] + v * (LEAF[1] * 0.6 - PANEL[1]), PANEL[2] + v * (LEAF[2] * 0.6 - PANEL[2])); rect(x, y, cw - 4, ch - 4, 6);
      if (r === selR && c === selC) { noFill(); stroke(...CHALK); strokeWeight(3); rect(x, y, cw - 4, ch - 4, 6); noStroke(); }
      fill(...INK); textAlign(CENTER, CENTER); textSize(18);
      text(cl.rate < 0 ? (cells.indexOf(cl) === jobIdx ? '学習中' : '…') : Math.round(cl.rate * 100) + '%', x + cw / 2 - 2, y + ch / 2 - 10);
      fill(...DIMC); textSize(12); text(cl.rate < 0 ? cl.X.length + ' 組' : 'ずれ ' + fmtN(cl.dev, 2) + ' m　' + cl.X.length + ' 組', x + cw / 2 - 2, y + ch / 2 + 16);
    }
  }
  let ny = ty + ROWS_N.length * ch + 30;
  note('くらべ方のヒント', tx, ny, CHALK, 14);
  note('・同じ行で左右：へたな人を混ぜると？　失敗の回を除くと？', tx, ny + 24, INK, 13);
  note('・同じ列で上下：周回数（データの量）を増やすと？', tx, ny + 46, INK, 13);
  note('・「組」の数が多いほど良い、とは限らない', tx, ny + 68, INK, 13);
  drawSelfTest();
}

function mousePressed() {
  let tw = Math.min(width * 0.44, 580), tx = 20 + tw + 40, tww = width - tx - 30, cw = Math.min(170, (tww - 120) / MIXES.length), ch = 70, ty = 150;
  let c = Math.floor((mouseX - tx - 120) / cw), r = Math.floor((mouseY - ty) / ch);
  if (c >= 0 && c < MIXES.length && r >= 0 && r < ROWS_N.length) { selR = r; selC = c; newRun(); }
}
function keyPressed() {
  if (key === LEFT_ARROW) { selC = (selC + MIXES.length - 1) % MIXES.length; newRun(); }
  if (key === RIGHT_ARROW) { selC = (selC + 1) % MIXES.length; newRun(); }
  if (key === UP_ARROW) { selR = (selR + ROWS_N.length - 1) % ROWS_N.length; newRun(); }
  if (key === DOWN_ARROW) { selR = (selR + 1) % ROWS_N.length; newRun(); }
  if (key === 'r' || key === 'R') { seedNo++; rebuild(); }
  if (key === 'h' || key === 'H') showDemo = !showDemo;
  return false;
}

// やってみよう
// 1. 「うまい人だけ 1 周」と「3 人全部 6 周」、データの数と成績をくらべよう（量より質？）
// 2. 失敗の回を除くと、へたな人のデータはどれだけ残る？ それでも混ざっているくせは何？
// 3. personU のへたな人の + 0.5（かたより）を 0 にすると？ ばらつき（0.4 × randn）だけなら平均で消える？
// 4. 本物のロボットのデータ集めでは「失敗の回」をどうやって見分ける？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7407);
  let tk = makeTrack(400), all = [];
  for (let k = 0; k < 3; k++) for (let who = 0; who < 3; who++) { let e = recordEpisode(tk, who); e.k = k; all.push(e); }
  let full = mixEpisodes(all, 3, 2), filt = mixEpisodes(all, 3, 3), failed = full.filter((e) => !e.ok).length;
  check('失敗の回を除く：除いた数 = コースアウトした回の数（' + full.length + ' − ' + filt.length + ' = ' + failed + '）、残りは全部 1 周できた回', full.length - filt.length === failed && filt.every((e) => e.ok));
  check('混ぜ方の数え方：うまい人だけ 3 回、うまい + へた 6 回、全部 9 回', mixEpisodes(all, 3, 0).length === 3 && mixEpisodes(all, 3, 1).length === 6 && full.length === 9);
  let nObs = full.reduce((s, e) => s + e.X.length, 0), nObs2 = [0, 1, 2].reduce((s, w) => s + all.filter((e) => e.who === w).reduce((a, e) => a + e.X.length, 0), 0);
  check('（観測, 行動）の数は人ごとの合計と一致（' + nObs + ' 組）', nObs === nObs2);
  let devOf = (w) => meanOf(all.filter((e) => e.who === w).map((e) => meanOf(e.path.map((p) => Math.abs(trkLocate(tk, p[0], p[1]).d)))));
  check('うまい人の平均の横ずれ ' + fmtN(devOf(0), 3) + ' m < へたな人 ' + fmtN(devOf(2), 3) + ' m', devOf(0) < devOf(2));
  check('カメラ風の観測：中心線の上でまっすぐ向いた車からは、前方の点のずれ = 道の曲がりだけ（直線に近い所で小さい）', Math.abs(carView(tk, newCar(tk, 0, 0, 0))[0]) < 0.2);
  let X = [], Y = []; for (let e of full) { X.push(...e.X); Y.push(...e.Y); }
  let nt = makeNet([3, 8, 8, 1]), idx = [0, 33, 66, 99], r = mseLossGrad(nt, X, Y, idx), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx).loss, r.grads, 6);
  check('ネットの勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y); for (let k = 0; k < 150; k++) fitStep(nt, op, X, Y, 32, 0.005);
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
// ---- 2D のコースと車（位置 x, y、向き th。速さ一定、ハンドル u = 曲がり具合 1/半径）
const CAR_V = 1.6, CAR_DT = 0.05, U_MAX = 1.3;   // ★ 車の速さ・時間のきざみ・ハンドルの限界
const LOOK = [0.5, 1.2, 2.0];                     // ★ カメラが見る「前方の道の点」までの距離
const K_D = 2.2, K_PSI = 2.6;                     // ★ お手本（PD 制御）のゲイン
function makeTrack(n) {                 // くねった輪のコース（中心線を等間隔の n 点に）
  let dense = [], M = 4000;
  for (let k = 0; k < M; k++) {
    let f = (k / M) * 2 * Math.PI, r = 3 * (1 + 0.28 * Math.sin(2 * f + 0.6) + 0.1 * Math.cos(3 * f));
    dense.push([1.3 * r * Math.cos(f), r * Math.sin(f)]);
  }
  let cum = [0]; for (let k = 1; k <= M; k++) { let a = dense[k - 1], b = dense[k % M]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let len = cum[M], px = [], py = [], j = 0;
  for (let i = 0; i < n; i++) {
    let s = (i / n) * len; while (cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % M], t = (s - cum[j]) / (cum[j + 1] - cum[j]);
    px.push(a[0] + t * (b[0] - a[0])); py.push(a[1] + t * (b[1] - a[1]));
  }
  let ang = [], kap = [], ds = len / n;
  for (let i = 0; i < n; i++) { let b = (i + 1) % n, a = (i - 1 + n) % n; ang.push(Math.atan2(py[b] - py[a], px[b] - px[a])); }
  for (let i = 0; i < n; i++) kap.push(wrapAng(ang[(i + 1) % n] - ang[(i - 1 + n) % n]) / (2 * ds));
  return { n, px, py, ang, kap, len, ds, hw: 0.5 };
}
function trkLocate(trk, x, y, hint) {   // いちばん近い中心線の点 i と、左を + とした横ずれ d
  let best = 0, bd = Infinity, lo = hint === undefined || hint < 0 ? 0 : hint - 30, hi = hint === undefined || hint < 0 ? trk.n - 1 : hint + 30;
  for (let k = lo; k <= hi; k++) { let i = ((k % trk.n) + trk.n) % trk.n, dd = (x - trk.px[i]) ** 2 + (y - trk.py[i]) ** 2; if (dd < bd) { bd = dd; best = i; } }
  let a = trk.ang[best], d = -(x - trk.px[best]) * Math.sin(a) + (y - trk.py[best]) * Math.cos(a);
  return { i: best, d };
}
function newCar(trk, i, d, psi) { i = ((i % trk.n) + trk.n) % trk.n; let a = trk.ang[i]; return { x: trk.px[i] - Math.sin(a) * (d || 0), y: trk.py[i] + Math.cos(a) * (d || 0), th: a + (psi || 0), i, d: d || 0, prog: 0, crashed: false }; }
function carStep(trk, car, u) {         // 1 歩進める。中心線から hw 以上はなれたらコースアウト
  if (car.crashed) return car;
  u = clampv(u, -U_MAX, U_MAX); car.th = wrapAng(car.th + CAR_V * u * CAR_DT);
  car.x += CAR_V * Math.cos(car.th) * CAR_DT; car.y += CAR_V * Math.sin(car.th) * CAR_DT;
  let old = car.i, L = trkLocate(trk, car.x, car.y, car.i), di = L.i - old;
  if (di > trk.n / 2) di -= trk.n; if (di < -trk.n / 2) di += trk.n;
  car.i = L.i; car.d = L.d; car.prog += di;
  if (Math.abs(car.d) > trk.hw) car.crashed = true;
  return car;
}
function carPsi(trk, car) { return wrapAng(car.th - trk.ang[car.i]); }   // 道の向きとのずれ
// ★ お手本（専門家）：コースの形を全部知っている PD 制御。u = 先の曲がり具合 − K_D × 横ずれ − K_PSI × 向きのずれ
function expertU(trk, car) {
  let ia = (car.i + Math.round(0.3 / trk.ds)) % trk.n;
  return clampv(trk.kap[ia] - K_D * car.d - K_PSI * Math.sin(carPsi(trk, car)), -U_MAX, U_MAX);
}
// ★ 方策が見るもの（観測）その 1：GPS とコンパス = 自分の位置と向きだけ（00〜03 で使う）。道の形は見えない
function carGps(car) { return Float64Array.from([car.x / 4, car.y / 3, Math.cos(car.th), Math.sin(car.th)]); }
// 観測 その 2：カメラ風。前方 LOOK[k] の道の点が、車から見て左右どれだけずれているか（07 で使う）
function carView(trk, car) {
  let o = new Float64Array(LOOK.length), c = Math.cos(car.th), s = Math.sin(car.th);
  for (let k = 0; k < LOOK.length; k++) {
    let i = (car.i + Math.round(LOOK[k] / trk.ds)) % trk.n, dx = trk.px[i] - car.x, dy = trk.py[i] - car.y;
    o[k] = -s * dx + c * dy;
  }
  return o;
}
// 方策 polFn(観測) → ハンドル で走らせる。noiseSd = ハンドルのゆらぎ。戻り値：周回したか、走った歩数、横ずれの列
function rollout(trk, polFn, start, steps, noiseSd, keepPath) {
  let car = newCar(trk, start.i, start.d, start.psi), ds = [], path = [];
  for (let t = 0; t < steps && !car.crashed; t++) {
    let u = polFn(car) + (noiseSd ? noiseSd * randn() : 0);
    carStep(trk, car, u); ds.push(car.d); if (keepPath) path.push([car.x, car.y]);
  }
  return { ok: !car.crashed, steps: ds.length, ds, path, car };
}
function lapSteps(trk) { return Math.ceil(trk.len / (CAR_V * CAR_DT)); }
// お手本を集める：laps 周、ハンドルに inj のゆらぎ（記録するのはお手本の正しい u）。コースアウトしたらその周は終わり
function collectDemos(trk, laps, inj, obsFn, X, Y, paths) {
  for (let l = 0; l < laps; l++) {
    let car = newCar(trk, rndInt(0, trk.n - 1), 0, 0), path = [];
    for (let t = 0; t < lapSteps(trk) && !car.crashed; t++) { let ue = expertU(trk, car); X.push(obsFn(car)); Y.push([ue]); path.push([car.x, car.y]); carStep(trk, car, ue + inj * randn()); }
    if (paths) paths.push(path);
  }
}
// ---- コースを画面に：view = { cx, cy, sc }（ワールド 1 m = sc ピクセル）
function trkFit(trk, x, y, w, h) { let sc = Math.min(w / 11.6, h / 8.6); return { cx: x + w / 2, cy: y + h / 2, sc }; }
function scrX(v, wx) { return v.cx + wx * v.sc; }
function scrY(v, wy) { return v.cy - wy * v.sc; }
function drawTrack(trk, v) {
  noFill(); stroke(52, 70, 62); strokeWeight(2 * trk.hw * v.sc); strokeJoin(ROUND);
  beginShape(); for (let i = 0; i <= trk.n; i++) vertex(scrX(v, trk.px[i % trk.n]), scrY(v, trk.py[i % trk.n])); endShape();
  stroke(...LINEC); strokeWeight(1); drawingContext.setLineDash([6, 8]);
  beginShape(); for (let i = 0; i <= trk.n; i++) vertex(scrX(v, trk.px[i % trk.n]), scrY(v, trk.py[i % trk.n])); endShape();
  drawingContext.setLineDash([]); strokeJoin(MITER);
}
function drawPathW(v, pts, col, sw, al) {   // ワールド座標の点列を折れ線で
  if (!pts || pts.length < 2) return;
  noFill(); stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2);
  beginShape(); for (let p of pts) vertex(scrX(v, p[0]), scrY(v, p[1])); endShape();
}
function drawCar(v, car, col) {
  let x = scrX(v, car.x), y = scrY(v, car.y), a = -car.th, L = 0.32 * v.sc, W = 0.18 * v.sc;
  push(); translate(x, y); rotate(a); noStroke(); fill(...(car.crashed ? [255, 90, 90] : col)); rect(-L / 2, -W / 2, L, W, 3); fill(...BG); rect(L / 2 - L * 0.28, -W / 2 + 2, L * 0.16, W - 4, 1); pop();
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
