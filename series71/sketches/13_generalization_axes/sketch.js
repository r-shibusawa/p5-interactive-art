// ============================================
// 13 どこまで一般化するか ─ 学習したときの範囲の外（分布の外 = OOD）に出ると、成功が落ちる
// 1 行 12 画素の小さなカメラ（赤・緑・青）に物が写る。小さな MLP（36 → 32 → 32 → 2）が画像から「つかむ位置」と「手の開き（物の大きさ）」を答える
// 学習のときは 位置・大きさ・色・照明 がせまい範囲だけ。テストで 1 つの軸だけ範囲の外へずらすと、成功の割合はどう落ちる？（画像は特徴を表すおもちゃ）
// D 学習の範囲をせまく ↔ ひろく（ドメインランダム化）/ 1〜4 例を見る軸 / ← → ずらす量 / スペース 学習を止める / R 学びなおし
// ============================================

const NPX = 12, BATCH = 32, MAX_STEPS = 3000, TOL = 0.04;   // ★ 画素の数、1 回の学習の数、学習の回数、成功とみなす誤差
const GEN_AXES = [['px', '位置'], ['w', '大きさ（形）'], ['c', '色'], ['L', '照明']];
const NARROW = { px: [0.3, 0.7], w: [0.12, 0.2], c: [0, 0.15], L: [0.8, 1] };    // ★ せまい学習の範囲
const WIDE = { px: [0.1, 0.9], w: [0.08, 0.32], c: [0, 1], L: [0.3, 1] };       // ★ ひろい学習の範囲
const SHIFTS = [0, 0.25, 0.5, 0.75, 1];
let exKeep = null, wideTrain = false, net, opt, steps = 0, losses = [], table = [], training = true, exAxis = 2, exShift = 2;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(713); resetNet();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetNet() { net = mlpNew([NPX * 3, 32, 32, 2]); opt = adamNew(net); steps = 0; losses = []; evalTable(); }
function coverOf(p, px, w) { let a = p / NPX, b = (p + 1) / NPX; return clampv((Math.min(b, px + w / 2) - Math.max(a, px - w / 2)) * NPX, 0, 1); }   // 画素 p を物がおおう割合
function reflOf(c) { return [0, 1, 2].map((ch) => 0.5 + 0.5 * Math.cos(2 * Math.PI * (c - ch / 3))); }   // 色 c（0〜1 の色相）の赤・緑・青の反射
// ★ カメラ：画素の明るさ = 照明 ×（物の反射 × おおう割合 + 背景 0.25 × 残り）
function render(s) { let rf = reflOf(s.c), out = []; for (let p = 0; p < NPX; p++) { let cv = coverOf(p, s.px, s.w); for (let ch = 0; ch < 3; ch++) out.push(s.L * (cv * rf[ch] + (1 - cv) * 0.25)); } return out; }
function u01(r) { return r[0] + rnd() * (r[1] - r[0]); }
function sampleIn(rg) { return { px: u01(rg.px), w: u01(rg.w), c: u01(rg.c), L: u01(rg.L) }; }
// ★ テスト：1 つの軸だけ、せまい範囲の端から外へずらす（ずらす量 0 = 範囲の端）
function oodValue(ax, sh) { return ax === 'px' ? 0.7 + 0.22 * sh : ax === 'w' ? 0.2 + 0.12 * sh : ax === 'c' ? 0.15 + 0.5 * sh : 0.8 - 0.5 * sh; }
function sampleOOD(ax, sh) { let s = sampleIn(NARROW); s[ax] = oodValue(ax, sh); if (ax === 'px') s.px = Math.min(s.px, 0.97 - s.w / 2); return s; }
function success(o, s) { return Math.abs(o[0] - s.px) < TOL && Math.abs(o[1] - s.w) < TOL; }   // 位置も手の開きも誤差 0.04 以内なら成功
function trainStep() {
  let xs = [], ys = [], rg = wideTrain ? WIDE : NARROW;
  for (let b = 0; b < BATCH; b++) { let s = sampleIn(rg); xs.push(render(s)); ys.push([s.px, s.w]); }
  let lg = mlpLossGrad(net, xs, ys); adamStep(net, lg.g, opt, 2e-3); steps++; if (steps % 10 === 0) losses.push(lg.loss);
}
function evalTable() { table = GEN_AXES.map(([ax]) => SHIFTS.map((sh) => { let ok = 0; for (let k = 0; k < 100; k++) { let s = sampleOOD(ax, sh); if (success(mlpOut(net, render(s)), s)) ok++; } return ok; })); }

function draw() {
  background(...BG);
  if (training && steps < MAX_STEPS) for (let k = 0; k < 6; k++) trainStep();
  if (frameCount % 40 === 0) evalTable();
  hudTitle('一般化と分布の外（OOD）：学んだ範囲の外では、急にできなくなる', 'D 学習の範囲：' + (wideTrain ? 'ひろい（ドメインランダム化）' : 'せまい') + '　1〜4 例を見る軸：' + GEN_AXES[exAxis][1] + '　← → ずらす量 ' + SHIFTS[exShift] + '　スペース 学習 ' + (training ? '中' : '停止') + '　R 学びなおし　（' + steps + ' / ' + MAX_STEPS + ' 回）');
  // ---- カメラの画像の例
  let ex = 40, ey = 110, cw = Math.min(30, (width * 0.42) / NPX);
  note('カメラの画像（12 画素）と、ネットの答え', ex, ey, INK, 15);
  let samples = [['学習の範囲の例', sampleIn(NARROW)], ['「' + GEN_AXES[exAxis][1] + '」を ' + SHIFTS[exShift] + ' ずらした例', sampleOOD(GEN_AXES[exAxis][0], SHIFTS[exShift])]];
  if (frameCount % 60 === 1 || !exKeep) exKeep = samples; samples = exKeep;   // 1 秒ごとに新しい例
  samples.forEach(([nm, s], i) => {
    let y = ey + 30 + i * 110, img = render(s), o = mlpOut(net, img), ok = success(o, s);
    note(nm, ex, y, DIMC, 13);
    for (let p = 0; p < NPX; p++) { noStroke(); fill(clampv(img[p * 3] * 255, 0, 255), clampv(img[p * 3 + 1] * 255, 0, 255), clampv(img[p * 3 + 2] * 255, 0, 255)); rect(ex + p * cw, y + 10, cw - 1, 34); }
    let X = (v) => ex + v * NPX * cw;
    stroke(...INK); strokeWeight(2); line(X(s.px - s.w / 2), y + 52, X(s.px + s.w / 2), y + 52);
    stroke(...(ok ? TEAL : CRIM)); strokeWeight(3); line(X(o[0] - o[1] / 2), y + 60, X(o[0] + o[1] / 2), y + 60); noStroke(); fill(...(ok ? TEAL : CRIM)); circle(X(o[0]), y + 60, 8);
    note(ok ? '成功' : '失敗', X(1) + 10, y + 64, ok ? TEAL : CRIM, 14);
  });
  note('黒 = 本当の物の位置と幅、色つき = ネットの答え（つかむ位置と手の開き）', ex, ey + 260, DIMC, 12);
  // ---- 学習曲線
  let g = { x: ex + 30, y: ey + 300, w: width * 0.4 - 30, h: Math.min(220, height - ey - 380), x0: 0, x1: MAX_STEPS / 10, y0: -5, y1: 0 };
  plotAxes(g, '学習の回数', '損失（対数 10^k）', [], [-4, -2, 0]);
  drawCurve(g, losses.map((v) => Math.log10(Math.max(v, 1e-6))), ORANGE, 1.5);
  // ---- 成功の割合の表
  let tx = width * 0.5, tw = width - tx - 40, colW = (tw - 140) / SHIFTS.length, ty = 130;
  note('1 つの軸だけ学習の範囲の外へずらしたときの成功の割合（各 100 回）', tx, ty - 12, INK, 15);
  SHIFTS.forEach((sh, j) => note(j === 0 ? '0（範囲の端）' : String(sh), tx + 140 + j * colW + 6, ty + 18, DIMC, 12));
  note('ずらす量 →', tx, ty + 18, DIMC, 12);
  GEN_AXES.forEach(([ax, nm], i) => {
    let y = ty + 30 + i * 62; note(nm, tx, y + 36, INK, 15);
    SHIFTS.forEach((sh, j) => { let v = (table[i] || [])[j] || 0, t = v / 100; noStroke(); fill(...(t >= 0.8 ? TEAL : t >= 0.4 ? GOLD : CRIM), 50 + 150 * (t >= 0.8 ? t : 1 - t)); rect(tx + 140 + j * colW, y + 8, colW - 6, 52, 6); fill(...INK); textAlign(CENTER, CENTER); textSize(18); text(v + '%', tx + 140 + j * colW + colW / 2 - 3, y + 34); });
  });
  let ry = ty + 30 + 4 * 62 + 30;
  note('ずらす量 1 のとき：位置 ' + fmtN(oodValue('px', 1), 2) + '（学習 0.3〜0.7）、大きさ ' + fmtN(oodValue('w', 1), 2) + '（0.12〜0.2）', tx, ry - 10, DIMC, 12);
  note('　　　　　　　　　色 ' + fmtN(oodValue('c', 1), 2) + '（0〜0.15）、照明 ' + fmtN(oodValue('L', 1), 2) + '（0.8〜1）', tx, ry + 8, DIMC, 12);
  note('せまい範囲で学ぶと、色や照明のように「答えに関係ない」ことが変わるだけでも失敗する。', tx, ry + 30, INK, 14);
  note('D で範囲をひろげて学びなおすと？（シミュレーションで見た目をばらつかせる → シリーズ 73）', tx, ry + 54, INK, 14);
  drawSelfTest();
}

function keyPressed() {
  if (key === 'd' || key === 'D') { wideTrain = !wideTrain; resetNet(); }
  for (let i = 0; i < 4; i++) if (key === String(i + 1)) { exAxis = i; exKeep = null; }
  if (key === RIGHT_ARROW) { exShift = Math.min(SHIFTS.length - 1, exShift + 1); exKeep = null; }
  if (key === LEFT_ARROW) { exShift = Math.max(0, exShift - 1); exKeep = null; }
  if (key === ' ') training = !training;
  if (key === 'r' || key === 'R') resetNet();
  return false;
}

// やってみよう
// 1. 学習が終わったら表を見よう。いちばん弱い軸はどれ？ 色は答え（位置と大きさ）に関係ないのに、なぜ失敗する？
// 2. D で「ひろい」範囲にして学びなおすと、表はどう変わる？ そのかわり、範囲の中での成功は？
// 3. TOL を 0.02 にすると（もっと正確につかむ必要がある仕事）、表はどう変わる？
// 4. 照明を暗くした例を ← → で見よう。画像のどこが変わった？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7130);
  let okR = true; for (let k = 0; k < 100; k++) { let s = sampleIn(WIDE), im = render(s); if (im.length !== NPX * 3 || im.some((v) => v < -1e-12 || v > s.L + 1e-12)) okR = false; }
  check('画像は 36 個の数で、どれも 0 以上・照明の明るさ以下', okR);
  check('照明 0 なら画像は真っ暗（全部 0）', render({ px: 0.5, w: 0.2, c: 0.3, L: 0 }).every((v) => v === 0));
  let cv = 0; for (let p = 0; p < NPX; p++) cv += coverOf(p, 0.43, 0.17);
  check('物がおおう画素の割合の合計 = 幅 × 画素の数（' + fmtN(cv, 6) + ' = 0.17 × 12）', near(cv, 0.17 * NPX, 1e-12));
  let okO = GEN_AXES.every(([ax]) => { let r = NARROW[ax], v0 = oodValue(ax, 0), v1 = oodValue(ax, 1); return (near(v0, r[0], 1e-12) || near(v0, r[1], 1e-12)) && (v1 < r[0] || v1 > r[1]); });
  check('ずらす量 0 は学習の範囲の端、ずらす量 1 は範囲の外（4 つの軸とも）', okO);
  check('成功の判定：誤差 0.03 なら成功、0.05 なら失敗', success([0.53, 0.2], { px: 0.5, w: 0.2 }) && !success([0.55, 0.2], { px: 0.5, w: 0.2 }));
  let tn = mlpNew([NPX * 3, 8, 8, 2]), xs = [], ys = [];
  for (let k = 0; k < 24; k++) { let s = sampleIn(NARROW); xs.push(render(s)); ys.push([s.px, s.w]); }
  check('MLP の手書きの逆伝播 = 中心差分（相対誤差 < 1e-4）', gradCheck(tn, xs, ys, 24) < 1e-4);
  let to = adamNew(tn), l0 = mlpLoss(tn, xs, ys); for (let k = 0; k < 40; k++) adamStep(tn, mlpLossGrad(tn, xs, ys).g, to, 3e-3);
  check('40 回学ぶと損失が下がる（' + fmtN(l0, 4) + ' → ' + fmtN(mlpLoss(tn, xs, ys), 4) + '）', mlpLoss(tn, xs, ys) < l0);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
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
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- 小さなニューラルネット（MLP）。隠れ層は tanh、出力はそのまま。逆伝播は手で書いた
// net = { sizes: [入力, 隠れ, …, 出力], W: 層ごとの重み（W[l][o * 入力 + i]）, b: 層ごとのバイアス }
function mlpNew(sizes) {               // 重みは種つきの乱数で（√(1/入力の数) 倍の正規分布）
  let net = { sizes: sizes.slice(), W: [], b: [] };
  for (let l = 0; l + 1 < sizes.length; l++) {
    let nin = sizes[l], nout = sizes[l + 1], w = new Float64Array(nin * nout), sc = Math.sqrt(1 / nin);
    for (let k = 0; k < w.length; k++) w[k] = randn() * sc;
    net.W.push(w); net.b.push(new Float64Array(nout));
  }
  return net;
}
function mlpForward(net, x) {          // 各層の出力を全部返す（hs[0] = 入力、最後 = 出力）
  let hs = [Float64Array.from(x)];
  for (let l = 0; l < net.W.length; l++) {
    let nin = net.sizes[l], nout = net.sizes[l + 1], h = hs[l], o = new Float64Array(nout), w = net.W[l], last = l === net.W.length - 1;
    for (let j = 0; j < nout; j++) { let s = net.b[l][j], r = j * nin; for (let i = 0; i < nin; i++) s += w[r + i] * h[i]; o[j] = last ? s : Math.tanh(s); }
    hs.push(o);
  }
  return hs;
}
function mlpOut(net, x) { let hs = mlpForward(net, x); return hs[hs.length - 1]; }
function mlpZeroGrad(net) { return { W: net.W.map((w) => new Float64Array(w.length)), b: net.b.map((v) => new Float64Array(v.length)) }; }
// ★ 逆伝播：dOut = ∂損失/∂出力 から、各層の ∂損失/∂W, ∂損失/∂b を g に足しこむ（tanh の微分 = 1 − h²）
function mlpBackward(net, hs, dOut, g) {
  let d = Float64Array.from(dOut);
  for (let l = net.W.length - 1; l >= 0; l--) {
    let nin = net.sizes[l], nout = net.sizes[l + 1], h = hs[l], w = net.W[l], dPrev = new Float64Array(nin);
    for (let j = 0; j < nout; j++) { let r = j * nin, dj = d[j]; g.b[l][j] += dj; for (let i = 0; i < nin; i++) { g.W[l][r + i] += dj * h[i]; dPrev[i] += dj * w[r + i]; } }
    if (l > 0) for (let i = 0; i < nin; i++) dPrev[i] *= 1 - h[i] * h[i];
    d = dPrev;
  }
}
// ★ 二乗誤差の平均：損失 = (1/N) Σ ½|出力 − 正解|²。勾配もいっしょに返す
function mlpLossGrad(net, xs, ys) {
  let g = mlpZeroGrad(net), loss = 0, n = xs.length;
  for (let k = 0; k < n; k++) {
    let hs = mlpForward(net, xs[k]), o = hs[hs.length - 1], d = new Float64Array(o.length);
    for (let j = 0; j < o.length; j++) { let e = o[j] - ys[k][j]; loss += 0.5 * e * e; d[j] = e / n; }
    mlpBackward(net, hs, d, g);
  }
  return { loss: loss / n, g };
}
function mlpLoss(net, xs, ys) { let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let j = 0; j < o.length; j++) s += 0.5 * (o[j] - ys[k][j]) ** 2; } return s / xs.length; }
function adamNew(net) { return { t: 0, m: mlpZeroGrad(net), v: mlpZeroGrad(net) }; }
function adamStep(net, g, opt, lr) {   // Adam：勾配の移動平均と、2 乗の移動平均で歩幅をそろえる
  opt.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, opt.t), c2 = 1 - Math.pow(b2, opt.t);
  let upd = (p, gr, m, v) => { for (let k = 0; k < p.length; k++) { m[k] = b1 * m[k] + (1 - b1) * gr[k]; v[k] = b2 * v[k] + (1 - b2) * gr[k] * gr[k]; p[k] -= (lr * m[k] / c1) / (Math.sqrt(v[k] / c2) + 1e-8); } };
  for (let l = 0; l < net.W.length; l++) { upd(net.W[l], g.W[l], opt.m.W[l], opt.v.W[l]); upd(net.b[l], g.b[l], opt.m.b[l], opt.v.b[l]); }
}
// ★ 勾配の確かめ：手で書いた逆伝播 = 中心差分 (L(θ+h) − L(θ−h)) / 2h。いくつかの重みで最大の相対誤差を返す
function gradCheck(net, xs, ys, picks) {
  let g = mlpLossGrad(net, xs, ys).g, worst = 0, hh = 1e-5;
  for (let k = 0; k < picks; k++) {
    let l = k % net.W.length, useB = k % 3 === 2, arr = useB ? net.b[l] : net.W[l], idx = (k * 7919) % arr.length, keep = arr[idx];
    arr[idx] = keep + hh; let lp = mlpLoss(net, xs, ys); arr[idx] = keep - hh; let lm = mlpLoss(net, xs, ys); arr[idx] = keep;
    let num = (lp - lm) / (2 * hh), ana = (useB ? g.b[l] : g.W[l])[idx];
    worst = Math.max(worst, Math.abs(num - ana) / Math.max(1e-6, Math.abs(num) + Math.abs(ana)));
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
