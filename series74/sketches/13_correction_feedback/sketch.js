// ============================================
// 13 途中で直す ─ ロボットが壁のすき間を通って上へ行く。はじめのお手本は「すき間の真下からまっすぐ上へ」だけなので、ほかの所から出ると壁にぶつかりそうになる。
// まずくなったら人が割り込んで直し（マウスを押している間、ロボットはマウスの方へ進む）、直した部分の（観測, 行動）だけを足して学び直す。
// 直した例を重く（W 倍）学ぶロボット（桃）と、重みなしのロボット（水色）を同じスタートで走らせてくらべる。
// マウスを押さなくても「先生」（自動の割り込み）がぶつかりそうなときに直してくれる（T で切りかえ）。
// マウスを押す 割り込んで直す / T 自動の先生 / ↑↓ 重み W / スペース 一時停止 / R やり直す
// ============================================

const WALL_Y = 0.55, GAP_X = 0.22, GAP_W = 0.08, SPD13 = 0.012, PHI13 = 1.3;   // ★ 壁の高さ、すき間の位置と半分の幅、速さ、向きの限界
const N_START = 8;                       // ★ はじめのお手本の本数（すき間の下からまっすぐ上へ）
const TRAIN_PER_EP = 60, STEPS_PER_FRAME = 20, NEP = 60;   // ★ 1 回ごとに学ぶ回数、1 フレームの回数、回数
let wCorr = 5, autoTeacher = true, paused = false, bots = [], epNo = 0, seedNo = 1, fx13 = 0, fy13 = 0, fs13 = 1, waitT = 0, botCols = [];

function setup() {
  createCanvas(windowWidth, windowHeight); botCols = [SKY, PINK];
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function hitWall(x, y) { return Math.abs(y - WALL_Y) < 0.02 && Math.abs(x - GAP_X) > GAP_W; }
function move13(p, phi) { phi = clampv(phi, -PHI13, PHI13); p.x = clampv(p.x + SPD13 * Math.sin(phi), -0.5, 0.5); p.y += SPD13 * Math.cos(phi); if (hitWall(p.x, p.y)) p.hit = true; }
// ★ 先生（計画）：壁の手前ではすき間の入口へ、通ったらまっすぐ上へ
function teacherPhi(x, y) { return y < WALL_Y - 0.03 ? clampv(Math.atan2(GAP_X - x, WALL_Y + 0.03 - y), -PHI13, PHI13) : clampv(Math.atan2(-x * 0.3, 0.3), -PHI13, PHI13); }
function obs13(x, y) { return [x * 2, y * 2 - 1]; }
function danger(p, phi) {                  // ぶつかりそう？ 0.2 先まで、いまの向きで進んだら壁に当たるか
  if (p.y > WALL_Y) return false;
  let x = p.x, y = p.y; for (let k = 0; k < 18; k++) { x += SPD13 * Math.sin(phi); y += SPD13 * Math.cos(phi); if (hitWall(x, y)) return true; }
  return false;
}
function newBot(weighted) { return { weighted, X: [], Y: [], W: [], net: makeNet([2, 24, 24, 1]), opt: null, p: null, path: [], corr: [], hist: [], nCorr: 0, trainLeft: 0, done: false, helped: false }; }
function restart() {
  seedRng(7413 + seedNo); bots = [newBot(false), newBot(true)];
  for (let b of bots) { b.opt = makeAdam(b.net); for (let k = 0; k < N_START; k++) { let p = { x: GAP_X - 0.05 + (0.1 * k) / (N_START - 1), y: 0, hit: false }; for (let t = 0; t < 120 && p.y < 1; t++) { b.X.push(obs13(p.x, p.y)); b.Y.push([0]); b.W.push(1); move13(p, 0); } } b.trainLeft = TRAIN_PER_EP * 2; }
  epNo = 0; newEpisode();
}
function newEpisode() { let x0 = (rnd() - 0.5) * 0.8; for (let b of bots) { b.p = { x: x0, y: 0, hit: false }; b.path = [[x0, 0]]; b.corr = []; b.done = false; b.helped = false; } waitT = 0; }
function botStep(b) {
  if (b.done) return;
  let o = obs13(b.p.x, b.p.y), phi = netOut(b.net, o)[0], human = mouseIsPressed && mouseX > fx13 && mouseX < fx13 + fs13 && mouseY > fy13 && mouseY < fy13 + fs13;
  let fix = null;
  if (human) { let mx = (mouseX - fx13) / fs13 - 0.5, my = 1 - (mouseY - fy13) / fs13; fix = clampv(Math.atan2(mx - b.p.x, Math.max(0.02, my - b.p.y)), -PHI13, PHI13); }   // ★ 人：マウスの方へ
  else if (autoTeacher && (b.corr.length && b.p.y < WALL_Y + 0.02 || danger(b.p, phi))) fix = teacherPhi(b.p.x, b.p.y);   // ★ 先生：ぶつかりそうなら直す（壁を越えるまで続ける）
  if (fix !== null) { b.X.push(o); b.Y.push([fix]); b.W.push(b.weighted ? wCorr : 1); b.corr.push([b.p.x, b.p.y]); b.nCorr++; b.helped = true; phi = fix; }   // 直した所だけ記録
  move13(b.p, phi); b.path.push([b.p.x, b.p.y]);
  if (b.p.hit || b.p.y >= 1 || b.path.length > 200) { b.done = true; b.hist.push(!b.p.hit && b.p.y >= 1 && !b.helped ? 1 : 0); b.trainLeft = TRAIN_PER_EP; }
}

function draw() {
  background(...BG);
  if (!paused) {
    for (let b of bots) if (b.trainLeft > 0) { seedRng(7414 + b.trainLeft + epNo * 1000); for (let k = 0; k < STEPS_PER_FRAME && b.trainLeft > 0; k++, b.trainLeft--) fitStep(b.net, b.opt, b.X, b.Y, 32, 0.003, b.W); }
    for (let k = 0; k < 2; k++) for (let b of bots) botStep(b);
    if (bots.every((b) => b.done && b.trainLeft <= 0) && epNo < NEP) { if (++waitT > 20) { epNo++; newEpisode(); } }
  }
  hudTitle('途中で直す：人が割り込んだ所を、重く学ぶ', 'マウスを押す 割り込んで直す（ロボットはマウスの方へ）　T 自動の先生 ' + (autoTeacher ? 'ON' : 'OFF') + '　↑↓ 重み W = ' + wCorr + '　スペース 一時停止　R やり直す　（' + epNo + ' / ' + NEP + ' 回め）');
  fs13 = Math.min(height - 170, width * 0.42); fx13 = 40; fy13 = 100;
  let X = (v) => fx13 + (v + 0.5) * fs13, Y = (v) => fy13 + (1 - v) * fs13;
  noStroke(); fill(...PANEL); rect(fx13, fy13, fs13, fs13, 6);
  stroke(...LEAF); strokeWeight(3); line(fx13, Y(1), fx13 + fs13, Y(1));
  noStroke(); fill(110, 90, 80); rect(fx13, Y(WALL_Y) - 6, X(GAP_X - GAP_W) - fx13, 12); rect(X(GAP_X + GAP_W), Y(WALL_Y) - 6, fx13 + fs13 - X(GAP_X + GAP_W), 12);
  bots.forEach((b, i) => {
    stroke(...botCols[i]); strokeWeight(2.5); polyline(b.path.map((q) => [X(q[0]) + (i ? 3 : -3), Y(q[1])]));
    noStroke(); fill(...CHALK); for (let q of b.corr) circle(X(q[0]) + (i ? 3 : -3), Y(q[1]), 4);
    fill(...(b.p.hit ? [255, 90, 90] : botCols[i])); circle(X(b.p.x) + (i ? 3 : -3), Y(b.p.y), 12);
  });
  if (mouseIsPressed && mouseX > fx13 && mouseX < fx13 + fs13 && mouseY > fy13 && mouseY < fy13 + fs13) { noFill(); stroke(...CHALK); strokeWeight(2); circle(mouseX, mouseY, 24); note('割り込み中', mouseX + 16, mouseY - 10, CHALK, 14); }
  note('黄の点 = 直した所（ここだけ記録して学ぶ）　水色 = 重みなし　桃 = 直した例を ' + wCorr + ' 倍に', fx13, fy13 + fs13 + 24, INK, 13);
  // ---- 右：成績
  let px = fx13 + fs13 + 50, pw = width - px - 30;
  note('ひとりで（直されずに）通れた割合（最近 10 回）', px, 130, INK, 15);
  let g = { x: px + 30, y: 160, w: pw - 40, h: Math.min(220, height * 0.3), x0: 0, x1: NEP, y0: 0, y1: 1 };
  plotAxes(g, '回', '', [0, 20, 40, 60], [0, 0.5, 1]);
  bots.forEach((b, i) => { let ma = b.hist.map((_, k) => meanOf(b.hist.slice(Math.max(0, k - 9), k + 1))); drawCurve(g, ma, botCols[i], 2.5, 1); });
  let ty = g.y + g.h + 60;
  bots.forEach((b, i) => {
    note((i ? '直した例を ' + wCorr + ' 倍' : '重みなし') + '：直した歩数 ' + b.nCorr + '　データ ' + b.X.length + ' 組　ひとりで通れた ' + sumOf(b.hist) + ' / ' + b.hist.length + ' 回', px, ty + i * 26, botCols[i], 14);
  });
  note('ふつうの DAgger（02）は全部の状態に正解を付ける。ここでは人が「まずい」と思った所だけ。', px, ty + 70, DIMC, 13);
  note('人の手間（直した歩数）がどれだけ減るかも見よう。', px, ty + 92, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === 't' || key === 'T') autoTeacher = !autoTeacher;
  if (key === ' ') paused = !paused;
  if (key === 'r' || key === 'R') { seedNo++; restart(); }
  if (key === UP_ARROW) { wCorr = Math.min(20, wCorr + 1); }
  if (key === DOWN_ARROW) { wCorr = Math.max(1, wCorr - 1); }
  return false;
}

// やってみよう
// 1. T で先生を切って、自分でマウスを押して直そう。何回直すと、ひとりで通れるようになる？
// 2. 重み W を 1（重みなしと同じ）と 20 にして、桃色の曲線をくらべよう。重すぎると困ることは？
// 3. 先生が割り込む「ぶつかりそう」の判定（danger）を早めると・遅らせると？
// 4. 本物の現場では、人の割り込みは安全のためでもある（シリーズ 80）。学習の材料にもなるのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7413);
  let ok = 0; for (let k = 0; k < 10; k++) { let p = { x: (rnd() - 0.5) * 0.9, y: 0, hit: false }; for (let t = 0; t < 200 && p.y < 1 && !p.hit; t++) move13(p, teacherPhi(p.x, p.y)); if (!p.hit && p.y >= 1) ok++; }
  check('先生（計画）はどこから出ても壁のすき間を通る（' + ok + ' / 10）', ok === 10);
  check('壁の判定：すき間の中はぶつからない、すき間の外はぶつかる', !hitWall(GAP_X, WALL_Y) && hitWall(-0.3, WALL_Y) && !hitWall(-0.3, WALL_Y + 0.05));
  let X = [], Y = [], W = []; for (let k = 0; k < 40; k++) { let x = rnd() - 0.5, y = rnd(); X.push(obs13(x, y)); Y.push([teacherPhi(x, y)]); W.push(k % 4 === 0 ? 5 : 1); }
  let nt = makeNet([2, 8, 8, 1]), idx = [0, 1, 4, 9, 16, 25], r = mseLossGrad(nt, X, Y, idx, W), err = gradCheck(nt, () => mseLossGrad(nt, X, Y, idx, W).loss, r.grads, 6);
  check('重みつきの損失 Σ w (出力 − 正解)² / Σ w の勾配 = 差分の勾配（相対誤差 ' + err.toExponential(1) + '）', err < 1e-4);
  // 入力によらない出力（バイアスだけ）なら、損失を最小にする値 = 重みつき平均（そこで勾配 0）
  let lin = makeNet([2, 1]); lin.L[0].W.fill(0); let wy = 0, ws = 0; for (let n = 0; n < 40; n++) { wy += W[n] * Y[n][0]; ws += W[n]; } lin.L[0].b[0] = wy / ws;
  let all = X.map((_, n) => n), gb = mseLossGrad(lin, X, Y, all, W).grads[0].b[0];
  check('重みつきの最小 = 重みつき平均 Σwy/Σw（そこでの勾配 ' + gb.toExponential(1) + '）', Math.abs(gb) < 1e-12);
  let wsum = W.reduce((a, b) => a + b, 0);
  check('直した例を 5 倍：重みの合計 = 30 × 1 + 10 × 5 = ' + wsum, wsum === 80);
  let op = makeAdam(nt), l0 = datasetLoss(nt, X, Y, W); for (let k = 0; k < 200; k++) fitStep(nt, op, X, Y, 16, 0.003, W);
  check('重みつきの損失が下がる（' + l0.toExponential(1) + ' → ' + datasetLoss(nt, X, Y, W).toExponential(1) + '）', datasetLoss(nt, X, Y, W) < l0);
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
