// ============================================
// 09 本物らしさを判定して学ぶ（GAIL のおもちゃ版）─ ロボットの動きを 2 つの特徴（速さ, 曲がり具合）で表す。
// 判別器 D(x) = 「x はお手本の動きらしい」確率（ロジスティック回帰、2 次の項まで → 境界は楕円）を作り、
// 方策（特徴を出す正規分布）は「D にお手本と思われる」ほど大きい報酬 −log(1 − D(x)) で改善する（方策勾配 REINFORCE）。
// 2 つが交互に学ぶと、判別器の境界（白い点線）が動き、方策（桃）がお手本（黄）に重なっていく。報酬を人が書かなくてよい。
// 本物の GAIL は何歩も続く動きを強化学習で学ぶ。ここでは 1 歩ぶんの特徴だけを扱う小さな版。
// クリック お手本の動きを変える / スペース 一時停止 / ↑↓ 判別器の学習回数 / R やり直す
// ============================================

const NEXP = 300, BATCH9 = 64;           // ★ お手本の数、1 回に方策から出す数
const LR_D = 0.3, LR_PI = 0.03;          // ★ 判別器と方策の学習率
let dSteps = 3, expX = [], expMu = [0.75, 0.45], wD = [0, 0, 0, 0, 0, 0], pol = null, polOpt = null, polX = [], iter9 = 0, paused = false;
let distHist = [], accHist = [], rewHist = [], heat = null, robE, robP, seedNo = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeExpert(mu) {                // ★ お手本の動き：速さと曲がり具合が少し相関した正規分布（種つき）
  let out = []; for (let n = 0; n < NEXP; n++) { let a = randn(), b = randn(); out.push([mu[0] + 0.09 * a, mu[1] + 0.06 * a + 0.12 * b]); }
  return out;
}
function restart() {
  seedRng(7490 + seedNo); expX = makeExpert(expMu); wD = [0, 0, 0, 0, 0, 0];
  pol = { m: [0.3, -0.45], ls: [Math.log(0.2), Math.log(0.2)] }; polOpt = { t: 0, mm: [0, 0, 0, 0], vv: [0, 0, 0, 0] };
  iter9 = 0; distHist = []; accHist = []; rewHist = []; polX = [];
  robE = { x: 0, y: 0, th: 0, path: [] }; robP = { x: 0, y: 0, th: 0, path: [] };
}
// ---- 判別器：ψ(x) = [1, v, ω, v², ω², vω]、D = σ(w・ψ)
function psi(x) { return [1, x[0], x[1], x[0] * x[0], x[1] * x[1], x[0] * x[1]]; }
function sigm(z) { return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)); }   // あふれない書き方
function discD(w, x) { let p = psi(x), z = 0; for (let i = 0; i < 6; i++) z += w[i] * p[i]; return sigm(z); }
// ★ 交差エントロピーの損失 −[y log D + (1 − y) log(1 − D)] の平均と、その勾配 Σ (D − y) ψ
function discLossGrad(w, xs, ys) {
  let L = 0, g = [0, 0, 0, 0, 0, 0];
  for (let n = 0; n < xs.length; n++) { let d = discD(w, xs[n]), p = psi(xs[n]); L -= (ys[n] ? Math.log(Math.max(d, 1e-12)) : Math.log(Math.max(1 - d, 1e-12))) / xs.length; for (let i = 0; i < 6; i++) g[i] += ((d - ys[n]) * p[i]) / xs.length; }
  return { L, g };
}
function polSample(p) { return [p.m[0] + Math.exp(p.ls[0]) * randn(), p.m[1] + Math.exp(p.ls[1]) * randn()]; }
function rewardOfD(d) { return -Math.log(Math.max(1 - d, 1e-6)); }   // ★ お手本らしいほど大きい報酬
// ★ 方策勾配：∇ E[r] = E[(r − b) ∇ log π(x)]。正規分布の ∇_m log π = (x − m)/σ²、∇_ls log π = (x − m)²/σ² − 1
function scoreGrad(p, x) { let s0 = Math.exp(p.ls[0]), s1 = Math.exp(p.ls[1]), z0 = (x[0] - p.m[0]) / s0, z1 = (x[1] - p.m[1]) / s1; return [z0 / s0, z1 / s1, z0 * z0 - 1, z1 * z1 - 1]; }
function gailIter() {
  polX = []; for (let n = 0; n < BATCH9; n++) polX.push(polSample(pol));
  for (let k = 0; k < dSteps; k++) {      // ① 判別器：お手本 = 1、方策 = 0 を見分けるように
    let xs = [], ys = []; for (let n = 0; n < BATCH9; n++) { xs.push(expX[Math.floor(rnd() * expX.length)]); ys.push(1); xs.push(polX[n]); ys.push(0); }
    let r = discLossGrad(wD, xs, ys); for (let i = 0; i < 6; i++) wD[i] -= LR_D * r.g[i];
  }
  let rs = polX.map((x) => rewardOfD(discD(wD, x))), b = meanOf(rs), g = [0, 0, 0, 0];   // ② 方策：報酬の大きい側へ
  polX.forEach((x, n) => { let sg = scoreGrad(pol, x); for (let i = 0; i < 4; i++) g[i] += ((rs[n] - b) * sg[i]) / BATCH9; });
  polOpt.t++;
  for (let i = 0; i < 4; i++) {           // Adam で「上る」
    polOpt.mm[i] = 0.9 * polOpt.mm[i] + 0.1 * g[i]; polOpt.vv[i] = 0.999 * polOpt.vv[i] + 0.001 * g[i] * g[i];
    let st = (LR_PI * polOpt.mm[i]) / (1 - Math.pow(0.9, polOpt.t)) / (Math.sqrt(polOpt.vv[i] / (1 - Math.pow(0.999, polOpt.t))) + 1e-8);
    if (i < 2) pol.m[i] += st; else pol.ls[i - 2] = clampv(pol.ls[i - 2] + st, Math.log(0.02), Math.log(0.6));
  }
  let acc = 0; for (let n = 0; n < 100; n++) { if (discD(wD, expX[n]) > 0.5) acc++; if (discD(wD, polSample(pol)) < 0.5) acc++; }
  iter9++; distHist.push(Math.hypot(pol.m[0] - meanOf(expX.map((x) => x[0])), pol.m[1] - meanOf(expX.map((x) => x[1])))); accHist.push(acc / 200); rewHist.push(b);
}
function driveRobot(r, f) { r.th += f[1] * 0.08; let v = clampv(f[0], 0, 1.5); r.x += Math.cos(r.th) * v * 2.2; r.y += Math.sin(r.th) * v * 2.2; r.path.push([r.x, r.y]); if (r.path.length > 220) r.path.shift(); }

function draw() {
  background(...BG);
  if (!paused && iter9 < 3000) for (let k = 0; k < 2; k++) gailIter();
  hudTitle('本物らしさを判定して学ぶ：判別器の「お手本らしさ」を報酬に（GAIL のおもちゃ版）', 'クリック お手本の動きを変える　スペース 一時停止　↑↓ 判別器の学習回数 ' + dSteps + ' 回 / 1 周　R やり直す　（' + iter9 + ' 周）');
  // ---- 特徴の平面（よこ = 速さ 0〜1.2、たて = 曲がり具合 −1〜1）
  let S = Math.min(height - 170, width * 0.42), px0 = 40, py0 = 110;
  let X = (v) => px0 + (v / 1.2) * S, Y = (w) => py0 + ((1 - w) / 2) * S;
  if (!heat || frameCount % 6 === 0) {
    heat = []; for (let i = 0; i < 40; i++) { heat.push([]); for (let j = 0; j < 40; j++) heat[i].push(discD(wD, [((i + 0.5) / 40) * 1.2, 1 - ((j + 0.5) / 40) * 2])); }
  }
  noStroke(); let cs = S / 40;
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { let d = heat[i][j]; fill(30 + 70 * d, 44 + 60 * d, 40 + 20 * d); rect(px0 + i * cs, py0 + j * cs, cs + 0.5, cs + 0.5); }
  fill(...INK);                            // D = 0.5 の境界（となりと符号が変わる所に点）
  for (let i = 0; i < 39; i++) for (let j = 0; j < 39; j++) if ((heat[i][j] - 0.5) * (heat[i + 1][j] - 0.5) < 0 || (heat[i][j] - 0.5) * (heat[i][j + 1] - 0.5) < 0) circle(px0 + (i + 1) * cs, py0 + (j + 1) * cs, 3);
  fill(...CHALK); for (let n = 0; n < expX.length; n += 2) circle(X(expX[n][0]), Y(expX[n][1]), 5);
  fill(...PINK); for (let x of polX) circle(X(x[0]), Y(x[1]), 5);
  noFill(); stroke(...PINK); strokeWeight(2); ellipse(X(pol.m[0]), Y(pol.m[1]), (4 * Math.exp(pol.ls[0]) * S) / 1.2, (4 * Math.exp(pol.ls[1]) * S) / 2);
  note('速さ →', px0 + S - 50, py0 + S + 20, DIMC, 13); note('↑ 左に曲がる　↓ 右に曲がる', px0, py0 + S + 20, DIMC, 13);
  note('明るい = D が大きい（お手本らしい）　白い点 = D = 0.5 の境界　黄 = お手本　桃 = 方策', px0, py0 + S + 44, INK, 13);
  // ---- 右上：2 台のロボット（その特徴で走る）
  let rx = px0 + S + 50, rw = width - rx - 30, rh = Math.min(200, height * 0.26);
  noStroke(); fill(...PANEL); rect(rx, py0, rw, rh, 6);
  let fE = expX[frameCount % expX.length], fP = polSample(pol); driveRobot(robE, fE); driveRobot(robP, fP);
  for (let [r, col, cx] of [[robE, CHALK, rx + rw * 0.27], [robP, PINK, rx + rw * 0.73]]) {
    let ox = cx - r.x, oy = py0 + rh / 2 - r.y; stroke(...col); strokeWeight(2); polyline(r.path.map((q) => [q[0] + ox, q[1] + oy]));
    noStroke(); fill(...col); circle(r.x + ox, r.y + oy, 12);
  }
  note('お手本の動き', rx + 12, py0 + 22, CHALK, 13); note('方策の動き', rx + rw / 2 + 12, py0 + 22, PINK, 13);
  // ---- 右下：グラフ
  let g = { x: rx + 20, y: py0 + rh + 50, w: rw - 30, h: Math.max(80, (height - py0 - rh - 160) / 2), x0: 0, x1: Math.max(200, iter9), y0: 0, y1: 1 };
  plotAxes(g, '', '方策の平均とお手本の平均の距離', [], [0, 0.5, 1]); drawCurve(g, distHist, PINK, 2);
  let h = { x: g.x, y: g.y + g.h + 40, w: g.w, h: g.h, x0: 0, x1: g.x1, y0: 0.4, y1: 1 };
  plotAxes(h, '周', '判別器の正解率（0.5 = 見分けられない）', [0, g.x1], [0.5, 1]); drawCurve(h, accHist, SKY, 2);
  drawSelfTest();
}

function mousePressed() {
  let S = Math.min(height - 170, width * 0.42);
  if (mouseX > 40 && mouseX < 40 + S && mouseY > 110 && mouseY < 110 + S) { expMu = [((mouseX - 40) / S) * 1.2, 1 - ((mouseY - 110) / S) * 2]; seedRng(7499 + frameCount); expX = makeExpert(expMu); }
}
function keyPressed() {
  if (key === ' ') paused = !paused;
  if (key === 'r' || key === 'R') { seedNo++; restart(); }
  if (key === UP_ARROW) dSteps = Math.min(10, dSteps + 1);
  if (key === DOWN_ARROW) dSteps = Math.max(1, dSteps - 1);
  return false;
}

// やってみよう
// 1. お手本の雲をクリックで遠くへ動かすと、境界と方策はどう追いかける？
// 2. 判別器の学習回数を 1 と 10 で比べよう。判別器が強すぎると何が起きる？
// 3. psi を [1, v, ω] だけ（境界が直線）にすると、方策の広がり（楕円）はお手本に合う？
// 4. 報酬を書かずに「らしさ」だけで学ぶ方法の、よい点と危ない点は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7409);
  let xs = [], ys = []; for (let n = 0; n < 20; n++) { xs.push([rnd(), rnd() * 2 - 1]); ys.push(n % 2); }
  let w = [0.1, -0.3, 0.5, 0.2, -0.4, 0.3], r = discLossGrad(w, xs, ys), worst = 0;
  for (let i = 0; i < 6; i++) { let wp = w.slice(), wm = w.slice(); wp[i] += 1e-6; wm[i] -= 1e-6; let num = (discLossGrad(wp, xs, ys).L - discLossGrad(wm, xs, ys).L) / 2e-6; worst = Math.max(worst, Math.abs(num - r.g[i]) / Math.max(1e-6, Math.abs(num) + Math.abs(r.g[i]))); }
  check('判別器（ロジスティック回帰）の勾配 Σ(D − y)ψ = 差分の勾配（相対誤差 ' + worst.toExponential(1) + '）', worst < 1e-4);
  check('D はいつも 0〜1 で NaN にならない（z = ±800 でも）', [800, -800, 0].every((z) => { let d = sigm(z); return d >= 0 && d <= 1 && d === d; }) && near(sigm(0), 0.5, 1e-15));
  let E = makeExpert([0.75, 0.45]), P = []; for (let n = 0; n < 300; n++) P.push([0.3 + 0.2 * randn(), -0.45 + 0.2 * randn()]);
  let xx = E.concat(P), yy = E.map(() => 1).concat(P.map(() => 0)), wd = [0, 0, 0, 0, 0, 0], L0 = discLossGrad(wd, xx, yy).L;
  for (let k = 0; k < 200; k++) { let g = discLossGrad(wd, xx, yy).g; for (let i = 0; i < 6; i++) wd[i] -= 0.3 * g[i]; }
  let L1 = discLossGrad(wd, xx, yy).L, acc = xx.filter((x, n) => (discD(wd, x) > 0.5) === (yy[n] === 1)).length / xx.length;
  check('判別器の学習で損失が下がり（' + fmtN(L0, 3) + ' → ' + fmtN(L1, 3) + '）、離れた 2 つの雲を見分ける（正解率 ' + fmtN(acc, 2) + '）', L1 < L0 && acc > 0.9);
  check('報酬 −log(1 − D) は D が大きいほど大きい（0.1 < 0.5 < 0.9）', rewardOfD(0.1) < rewardOfD(0.5) && rewardOfD(0.5) < rewardOfD(0.9));
  let p = { m: [0.4, 0.1], ls: [Math.log(0.3), Math.log(0.2)] }, sm = [0, 0, 0, 0], N = 20000;
  for (let n = 0; n < N; n++) { let g = scoreGrad(p, polSample(p)); for (let i = 0; i < 4; i++) sm[i] += g[i] / N; }
  check('方策勾配の材料：E[∇ log π] = 0（20000 回の平均、各成分 |·| < 0.1）', sm.every((v) => Math.abs(v) < 0.1));
  let lp = (q, x) => -0.5 * ((x[0] - q.m[0]) / Math.exp(q.ls[0])) ** 2 - q.ls[0] - 0.5 * ((x[1] - q.m[1]) / Math.exp(q.ls[1])) ** 2 - q.ls[1], x0 = [0.55, -0.2], sg = scoreGrad(p, x0), w2 = 0;
  [['m', 0], ['m', 1], ['ls', 0], ['ls', 1]].forEach(([k, i], j) => { let a = JSON.parse(JSON.stringify(p)), b = JSON.parse(JSON.stringify(p)); a[k][i] += 1e-6; b[k][i] -= 1e-6; let num = (lp(a, x0) - lp(b, x0)) / 2e-6; w2 = Math.max(w2, Math.abs(num - sg[j]) / Math.max(1e-6, Math.abs(num) + Math.abs(sg[j]))); });
  check('正規分布の方策の ∇ log π（手書き）= 差分（相対誤差 ' + w2.toExponential(1) + '）', w2 < 1e-4);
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
