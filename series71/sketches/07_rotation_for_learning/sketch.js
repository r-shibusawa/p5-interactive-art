// ============================================
// 07 回転をどう表すか ─ 学習しやすい回転の表し方
// 同じ「回転」を、オイラー角（3 つ）・軸角（3 つ）・四元数（4 つ）・6D（2 本のベクトル → グラム-シュミット）で表し、
// 小さな MLP（9 → 32 → 32 → 表し方の数）に「回転行列 → その表し方」を学ばせて、角度の誤差をくらべる
// オイラー角・軸角・四元数（w ≥ 0 を選ぶ）は、どこかで値が「飛ぶ」（不連続）。6D は飛ばないので、誤差がずっと小さい
// 四元数そのもの（q と −q は同じ回転、slerp など）はシリーズ 57
// スペース 学習を止める/再開 / N 別の例を見る / R 学びなおし
// ============================================

const HID = 32;                           // ★ 隠れ層の幅
const BATCH = 32, STEPS_PER_FRAME = 3;    // ★ 1 回の学習で使う回転の数、1 フレームに何回学ぶか（表し方ごと）
const MAX_STEPS = 4000;
let reps = [], testSet = [], training = true, sampleIx = 0, evalTick = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(77); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function randRotQ() { let u1 = rnd(), u2 = rnd(), u3 = rnd(), a = Math.sqrt(1 - u1), b = Math.sqrt(u1); return [a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3)]; }  // 一様な乱数の回転（四元数 w x y z）
function quatToMat(q) {
  let n = Math.hypot(q[0], q[1], q[2], q[3]) || 1, w = q[0] / n, x = q[1] / n, y = q[2] / n, z = q[3] / n;
  return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
}
function matToQuat(m) {   // w ≥ 0 の側を選ぶ（ここで不連続になる）
  let tr = m[0][0] + m[1][1] + m[2][2], q;
  if (tr > 0) { let s = Math.sqrt(tr + 1) * 2; q = [0.25 * s, (m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s]; }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { let s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [(m[2][1] - m[1][2]) / s, 0.25 * s, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s]; }
  else if (m[1][1] > m[2][2]) { let s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[0][2] - m[2][0]) / s, (m[0][1] + m[1][0]) / s, 0.25 * s, (m[1][2] + m[2][1]) / s]; }
  else { let s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[1][0] - m[0][1]) / s, (m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, 0.25 * s]; }
  if (q[0] < 0) q = q.map((v) => -v);
  let n = Math.hypot(...q); return q.map((v) => v / n);
}
function eulerToMat(e) { // R = Rz(yaw) Ry(pitch) Rx(roll)
  let [y, p, r] = e, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
  return [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr], [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr], [-sp, cp * sr, cp * cr]];
}
function matToEuler(m) { let p = Math.asin(clampv(-m[2][0], -1, 1)); return [Math.atan2(m[1][0], m[0][0]), p, Math.atan2(m[2][1], m[2][2])]; }
function aaToMat(v) { let th = Math.hypot(v[0], v[1], v[2]); if (th < 1e-12) return eyeM(3); let h = th / 2, s = Math.sin(h) / th; return quatToMat([Math.cos(h), v[0] * s, v[1] * s, v[2] * s]); }
function matToAa(m) { let q = matToQuat(m), th = 2 * Math.acos(clampv(q[0], -1, 1)), s = Math.sqrt(Math.max(0, 1 - q[0] * q[0])); if (s < 1e-9) return [0, 0, 0]; return [q[1] / s * th, q[2] / s * th, q[3] / s * th]; }
function sixToMat(v) {   // 6D：2 本のベクトル a, b → グラム-シュミット → 3 本目は外積
  let a = v.slice(0, 3), b = v.slice(3, 6), na = Math.hypot(...a) || 1; a = a.map((x) => x / na);
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; b = b.map((x, i) => x - d * a[i]); let nb = Math.hypot(...b);
  if (nb < 1e-9) { b = Math.abs(a[0]) < 0.9 ? [1 - a[0] * a[0], -a[0] * a[1], -a[0] * a[2]] : [-a[1] * a[0], 1 - a[1] * a[1], -a[1] * a[2]]; nb = Math.hypot(...b); }
  b = b.map((x) => x / nb); let c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return [[a[0], b[0], c[0]], [a[1], b[1], c[1]], [a[2], b[2], c[2]]];
}
function matToSix(m) { return [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1]]; }
function geoAngle(a, b) { let t = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t += a[i][j] * b[i][j]; return Math.acos(clampv((t - 1) / 2, -1, 1)); }
const REPS = [
  { name: 'オイラー角', dims: 3, enc: matToEuler, dec: eulerToMat, ci: 0, note: '角度が ±180° で飛ぶ' },
  { name: '軸角（回転ベクトル）', dims: 3, enc: matToAa, dec: aaToMat, ci: 1, note: '180° で軸が反対向きに飛ぶ' },
  { name: '四元数（w ≥ 0）', dims: 4, enc: matToQuat, dec: quatToMat, ci: 2, note: 'w = 0 で q → −q に飛ぶ' },
  { name: '6D（2 本の列）', dims: 6, enc: matToSix, dec: sixToMat, ci: 3, note: '飛ばない（連続）' }];
function repCol(r) { return [PLUM, GOLD, STEEL, ORANGE][r.ci]; }   // 色（道具の色は setup のあとで使う）
function resetAll() {
  testSet = []; for (let k = 0; k < 300; k++) testSet.push(quatToMat(randRotQ()));
  reps = REPS.map((r) => ({ r, net: mlpNew([9, HID, HID, r.dims]), opt: null, steps: 0, losses: [], errs: [], mean: 0, p95: 0, worst: 0 }));
  for (let o of reps) o.opt = adamNew(o.net);
  evalAll();
}
function trainOne(o) {   // ★ 1 回の学習：乱数の回転 32 個 → 入力 = 回転行列の 9 つの数、正解 = その表し方
  let xs = [], ys = [];
  for (let b = 0; b < BATCH; b++) { let m = quatToMat(randRotQ()); xs.push(m.flat()); ys.push(o.r.enc(m)); }
  let lg = mlpLossGrad(o.net, xs, ys); adamStep(o.net, lg.g, o.opt, o.steps < MAX_STEPS * 0.7 ? 3e-3 : 1e-3);
  o.steps++; if (o.steps % 10 === 0) o.losses.push(lg.loss);
}
function predictMat(o, m) { return o.r.dec(Array.from(mlpOut(o.net, m.flat()))); }   // 出力 → 表し方の決まりで回転行列に戻す
function evalAll() {   // テスト用の 300 個の回転で、角度の誤差（度）を測る
  for (let o of reps) { o.errs = testSet.map((m) => (geoAngle(predictMat(o, m), m) * 180) / Math.PI); let s = o.errs.slice().sort((a, b) => a - b); o.mean = sumOf(s) / s.length; o.p95 = s[Math.floor(s.length * 0.95)]; o.worst = s[s.length - 1]; }
}

function draw() {
  background(...BG);
  if (training) for (let o of reps) for (let k = 0; k < STEPS_PER_FRAME && o.steps < MAX_STEPS; k++) trainOne(o);
  if (++evalTick % 20 === 0) evalAll();
  hudTitle('回転の表し方と学習：同じ回転でも、表し方しだいで学びやすさが変わる', 'スペース 学習 ' + (training ? '中（止める）' : '停止中（再開）') + '　N 別の例を見る　R 学びなおし　　学習 ' + reps[0].steps + ' / ' + MAX_STEPS + ' 回（各 32 個の回転）');
  let cw = (width - 80) / 4, top = 100, m = testSet[sampleIx % testSet.length];
  reps.forEach((o, i) => {
    let x = 40 + i * cw, w = cw - 24;
    panelBox(x - 8, top, w + 16, height - top - 40);
    note(o.r.name, x, top + 26, repCol(o.r), 17); note(o.r.dims + ' つの数　' + o.r.note, x, top + 46, DIMC, 12);
    // 学習曲線（対数）
    let g = { x: x + 34, y: top + 80, w: w - 40, h: 90, x0: 0, x1: MAX_STEPS / 10, y0: -5, y1: 1 };
    plotAxes(g, '', '損失（対数 10^k）', [], [-4, -2, 0]);
    drawCurve(g, o.losses.map((v) => Math.log10(Math.max(v, 1e-6))), repCol(o.r), 1.5);
    // 誤差のヒストグラム（0〜180°、10° ずつ）
    let bins = new Array(18).fill(0); for (let e of o.errs) bins[Math.min(17, Math.floor(e / 10))]++;
    let hy = top + 250, hh = 90, mx = Math.max(...bins, 1);
    note('角度の誤差の分布（高さは対数）', x, hy - 8, INK, 12);
    for (let b = 0; b < 18; b++) { let hgt = (Math.log(1 + bins[b]) / Math.log(1 + mx)) * hh; noStroke(); fill(...repCol(o.r), 200); rect(x + (b * w) / 18, hy + hh - hgt, w / 18 - 1, hgt); }
    stroke(...LINEC); line(x, hy + hh, x + w, hy + hh); note('0°', x, hy + hh + 14, DIMC, 11); note('180°', x + w - 26, hy + hh + 14, DIMC, 11);
    note('平均 ' + fmtN(o.mean, 1) + '°　95% ' + fmtN(o.p95, 1) + '°', x, hy + hh + 40, INK, 15); note('いちばん悪い ' + fmtN(o.worst, 1) + '°', x, hy + hh + 62, o.worst > 45 ? CRIM : INK, 15);
    // 例：本当の姿勢（細い）と予測（太い）
    let pm = predictMat(o, m), cy = hy + hh + 90 + Math.min(110, (height - hy - hh - 180) / 2), cx = x + w / 2, sz = Math.min(80, w * 0.32, (height - hy - hh - 190) / 2);
    drawFrame(m, cx, cy, sz, 1.5, 120); drawFrame(pm, cx, cy, sz * 0.92, 4, 255);
    note('例 ' + (sampleIx % testSet.length) + '：細い = 本当、太い = 予測　誤差 ' + fmtN(o.errs[sampleIx % testSet.length], 1) + '°', x, cy + sz + 30, DIMC, 12);
  });
  drawSelfTest();
}
function drawFrame(m, cx, cy, sz, sw, al) {   // 回転行列の 3 本の列（x 赤・y 緑・z 青の軸）を斜めから見た図で
  let pr = (v) => [cx + sz * (v[0] - 0.45 * v[1]), cy - sz * (v[2] - 0.3 * v[1])], cols = [CRIM, TEAL, STEEL];
  for (let j = 0; j < 3; j++) { let p = pr([m[0][j], m[1][j], m[2][j]]); stroke(...cols[j], al); strokeWeight(sw); line(cx, cy, p[0], p[1]); }
}

function keyPressed() {
  if (key === ' ') training = !training;
  if (key === 'n' || key === 'N') sampleIx = (sampleIx + 37) % testSet.length;
  if (key === 'r' || key === 'R') { seedRng(77); resetAll(); }
  return false;
}

// やってみよう
// 1. 学習が終わるまで待って、4 つの「いちばん悪い」誤差をくらべよう。なぜオイラー角や四元数は 170° 近くまちがえる？
// 2. N で例を何回か変えて、予測（太い）と本当（細い）がずれている例を探そう
// 3. HID を 64 にすると、四元数の誤差は小さくなる？ 不連続はネットを大きくしても消えない
// 4. matToQuat の「w ≥ 0 を選ぶ」をやめると（いつも q のまま）、どうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(770);
  let okO = true, okRT = true, okNeg = true;
  for (let k = 0; k < 50; k++) {
    let m = quatToMat(randRotQ());
    for (let r of REPS) { let d = r.dec(r.enc(m)); if (orthoErr(d) > 1e-9 || Math.abs(det3(d) - 1) > 1e-9) okO = false; if (maxAbsDiff(d, m) > 1e-9) okRT = false; }
    let raw6 = [randn(), randn(), randn(), randn(), randn(), randn()], rawq = [randn(), randn(), randn(), randn()];
    for (let d of [sixToMat(raw6), quatToMat(rawq)]) if (orthoErr(d) > 1e-9 || Math.abs(det3(d) - 1) > 1e-9) okO = false;
    let q = randRotQ(); if (maxAbsDiff(quatToMat(q), quatToMat(q.map((v) => -v))) > 1e-12) okNeg = false;
  }
  check('4 つの表し方から作った行列はどれも回転行列（RᵀR = I、det = 1）。でたらめな 6 つ・4 つの数からも', okO);
  check('もどす → 表す → もどす で同じ回転（6D の表し方を 6D の写像に通すと同じ行列）', okRT);
  check('四元数 q と −q は同じ回転行列（二重被覆）', okNeg);
  let a1 = eulerToMat([Math.PI - 0.01, 0.2, 0.1]), a2 = eulerToMat([-Math.PI + 0.01, 0.2, 0.1]), d = (r, x, y) => Math.hypot(...r.enc(x).map((v, i) => v - r.enc(y)[i]));
  check('角度で 0.02 rad しか離れていない 2 つの回転：オイラー角・軸角・四元数の値は大きく飛び（> 1）、6D は近い（< 0.05）', geoAngle(a1, a2) < 0.021 && d(REPS[0], a1, a2) > 1 && d(REPS[3], a1, a2) < 0.05 && d(REPS[1], quatToMat([0.005, 0, 0, 1]), quatToMat([-0.005, 0, 0, 1])) > 1 && d(REPS[2], quatToMat([0.005, 0.6, 0, 0.8]), quatToMat([-0.005, 0.6, 0, 0.8])) > 1);
  let rz = quatToMat([Math.cos(0.35), 0, 0, Math.sin(0.35)]), mm = quatToMat(randRotQ());
  check('角度の誤差の道具：R と Rz(0.7)·R の間の角度 = 0.7 rad', near(geoAngle(mm, matMul(rz, mm)), 0.7, 1e-9));
  let net = mlpNew([9, 8, 8, 6]), xs = [], ys = [];
  for (let k = 0; k < 16; k++) { let m = quatToMat(randRotQ()); xs.push(m.flat()); ys.push(matToSix(m)); }
  check('MLP の手書きの逆伝播 = 中心差分（相対誤差 < 1e-4）', gradCheck(net, xs, ys, 24) < 1e-4);
  let opt = adamNew(net), l0 = mlpLoss(net, xs, ys); for (let k = 0; k < 60; k++) adamStep(net, mlpLossGrad(net, xs, ys).g, opt, 3e-3);
  check('60 回学ぶと損失が下がる（' + fmtN(l0, 3) + ' → ' + fmtN(mlpLoss(net, xs, ys), 3) + '）', mlpLoss(net, xs, ys) < l0);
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
// ---- 行列の道具（行列 = 配列の配列）。同次変換 T = [[R, t], [0, 1]]
function eyeM(n) { let a = []; for (let i = 0; i < n; i++) { a.push(new Array(n).fill(0)); a[i][i] = 1; } return a; }
function matMul(a, b) { return a.map((r) => b[0].map((_, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * b[k][j]; return s; })); }
function matVec(a, v) { return a.map((r) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * v[k]; return s; }); }
function transpose(a) { return a[0].map((_, j) => a.map((r) => r[j])); }
function det3(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
function maxAbsDiff(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Array.isArray(a[i]) || ArrayBuffer.isView(a[i]) ? maxAbsDiff(a[i], b[i]) : Math.abs(a[i] - b[i])); return d; }
function orthoErr(m) { return maxAbsDiff(matMul(transpose(m), m), eyeM(m.length)); }   // |RᵀR − I| の最大
function se2(x, y, th) { let c = Math.cos(th), s = Math.sin(th); return [[c, -s, x], [s, c, y], [0, 0, 1]]; }   // 2D の同次変換（回転 th、平行移動 (x, y)）
function rigidInv(m) {                 // 剛体の同次変換の逆：[[Rᵀ, −Rᵀ t], [0, 1]]（2D でも 3D でも）
  let n = m.length - 1, out = eyeM(n + 1);
  for (let i = 0; i < n; i++) { out[i][n] = 0; for (let j = 0; j < n; j++) { out[i][j] = m[j][i]; out[i][n] -= m[j][i] * m[j][n]; } }
  return out;
}
function applyT(m, p) { let v = matVec(m, p.concat([1])); return v.slice(0, p.length); }   // 点 p に同次変換をかける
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
