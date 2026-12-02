// ============================================
// 02 スコアと坂のぼり ─ 確率の山（2 つの正規分布の混合）の「のぼり坂の向き」= スコア ∇log p(x) を矢印で描く。
// ランジュバン法：x ← x + (ε/2)·スコア + √ε·z（z は正規乱数）。坂をのぼりつつノイズでゆれる点は、やがて分布の形に集まる。
// ノイズを消すとただの坂のぼりになり、全部の点が山のてっぺんにつぶれる（分布にならない）。
// L で、データから学んだスコア（ノイズを当てる学習 = 拡散モデルと同じ考え方）に切りかえて、式と比べる。
// ランダムウォークで分布から引くメトロポリス法はシリーズ 65 の 11 へ。
// ↑↓ 歩幅 ε / N ノイズあり・なし / L 式のスコア・学んだスコア / クリック 点を足す / スペース 点をまき直す
// ============================================

const COMPS = [{ w: 0.4, mx: -1.0, my: 0.35, s: 0.42 }, { w: 0.6, mx: 1.05, my: -0.3, s: 0.55 }];   // ★ 2 つの山（重み・中心・幅）
const NPART = 500, BOXR = 2.4, SIG_DSM = 0.3;   // ★ 点の数、表示の範囲、学習で加えるノイズの大きさ
let epsL = 0.02, useNoise = true, useLearned = false, parts = null, scNet, scOpt, scSteps = 0, scLoss = [], scAcc = 0, densBuf = null, agree = 0, seedNo = 1;
let vw = { ox: 0, oy: 0, s: 1 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(7502); scNet = makeNet([2, 32, 32, 2]); scOpt = makeAdam(scNet); trainScore(250);
  scatter();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); densBuf = null; }
function scatter() { seedRng(7520 + seedNo++); parts = new Float64Array(2 * NPART); for (let j = 0; j < parts.length; j++) parts[j] = -BOXR + 2 * BOXR * rnd(); }
function noisedComps(sg) { return COMPS.map((c) => ({ w: c.w, mx: c.mx, my: c.my, s: Math.sqrt(c.s * c.s + sg * sg) })); }   // ノイズを足した分布も混合ガウス（幅だけ太る）
// ★ ノイズを当てる学習（デノイジング・スコアマッチング）：x_noisy = x + σz のとき、σ × スコア(x_noisy) の正解は −z
function trainScore(k) {
  for (let s = 0; s < k; s++) {
    let B = 64, X = new Float64Array(2 * B), Y = new Float64Array(2 * B);
    for (let n = 0; n < B; n++) { let p = gmmDraw(COMPS), z1 = randn(), z2 = randn(); X[2 * n] = p[0] + SIG_DSM * z1; X[2 * n + 1] = p[1] + SIG_DSM * z2; Y[2 * n] = -z1; Y[2 * n + 1] = -z2; }
    let grads = zeroGrads(scNet); scAcc += mseStep(scNet, X, Y, B, grads); adamStep(scNet, scOpt, grads, 0.003); scSteps++;
    if (scSteps % 25 === 0) { scLoss.push(scAcc / 25); scAcc = 0; }   // 25 回ぶんの平均
  }
}
function scoreBatch(xs, B) {             // 点の集まりのスコア（式 or 学んだネット）
  if (useLearned) { let o = netRun(scNet, xs, B), out = new Float64Array(2 * B); for (let j = 0; j < 2 * B; j++) out[j] = o[j] / SIG_DSM; return out; }
  let out = new Float64Array(2 * B); for (let n = 0; n < B; n++) { let g = gmmScore(COMPS, xs[2 * n], xs[2 * n + 1]); out[2 * n] = g[0]; out[2 * n + 1] = g[1]; } return out;
}
function langevinStep(xs, B, eps, withNoise) {   // ★ ランジュバン法の 1 歩
  let sc = scoreBatch(xs, B);
  for (let j = 0; j < 2 * B; j++) xs[j] = clampv(xs[j] + 0.5 * eps * clampv(sc[j], -50, 50) + (withNoise ? Math.sqrt(eps) * randn() : 0), -BOXR, BOXR);
}
function modeShare(xs) { let a = 0; for (let n = 0; n < xs.length / 2; n++) { let p0 = COMPS[0].w * gmmPdf([COMPS[0]], xs[2 * n], xs[2 * n + 1]), p1 = COMPS[1].w * gmmPdf([COMPS[1]], xs[2 * n], xs[2 * n + 1]); if (p0 > p1) a++; } return a / (xs.length / 2); }
function makeDens() {                    // 密度の濃淡（小さな画像に一度だけ）
  let n = 120; densBuf = createGraphics(n, n); densBuf.pixelDensity(1); densBuf.loadPixels(); let mx = 0, vals = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = gmmPdf(COMPS, -BOXR + (2 * BOXR * (i + 0.5)) / n, BOXR - (2 * BOXR * (j + 0.5)) / n); vals.push(v); mx = Math.max(mx, v); }
  for (let k = 0; k < n * n; k++) { let a = Math.pow(vals[k] / mx, 0.7); densBuf.pixels[4 * k] = 245 - 150 * a; densBuf.pixels[4 * k + 1] = 241 - 130 * a; densBuf.pixels[4 * k + 2] = 232 - 40 * a; densBuf.pixels[4 * k + 3] = 255; }
  densBuf.updatePixels();
}

function draw() {
  paper();
  if (scSteps < 3000) trainScore(6);
  langevinStep(parts, NPART, epsL, useNoise);
  hudTitle('スコアと坂のぼり：のぼり坂の向き + ノイズ = ランジュバン法', '↑↓ 歩幅 ε = ' + fmtN(epsL, 3) + '　N ノイズ ' + (useNoise ? 'あり' : 'なし') + '　L スコア：' + (useLearned ? '学んだネット' : '式') + '　クリック 点を足す　スペース 点をまき直す');
  let S = Math.min(height - 150, width * 0.55); vw = { ox: 40 + S / 2, oy: 100 + S / 2, s: S / (2 * BOXR) };
  if (!densBuf) makeDens();
  image(densBuf, 40, 100, S, S); frameBox(vw, BOXR, '');
  // ---- スコアの矢印（格子）
  let nx = 15, pts = new Float64Array(2 * nx * nx);
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { pts[2 * (j * nx + i)] = -BOXR + (2 * BOXR * (i + 0.5)) / nx; pts[2 * (j * nx + i) + 1] = -BOXR + (2 * BOXR * (j + 0.5)) / nx; }
  let keep = useLearned; useLearned = false; let scA = scoreBatch(pts, nx * nx); useLearned = true; let scL = scoreBatch(pts, nx * nx); useLearned = keep;
  let cosSum = 0, cl = (S / nx) * 0.42;
  for (let k = 0; k < nx * nx; k++) {
    let x = pts[2 * k], y = pts[2 * k + 1], sx = vw.ox + x * vw.s, sy = vw.oy - y * vw.s;
    let ga = gmmScore(noisedComps(SIG_DSM), x, y), la = Math.hypot(ga[0], ga[1]), ll = Math.hypot(scL[2 * k], scL[2 * k + 1]);
    cosSum += la > 1e-9 && ll > 1e-9 ? (ga[0] * scL[2 * k] + ga[1] * scL[2 * k + 1]) / (la * ll) : 1;
    let g = useLearned ? [scL[2 * k], scL[2 * k + 1]] : [scA[2 * k], scA[2 * k + 1]], L = Math.hypot(g[0], g[1]), f = (cl * Math.min(1, L / 3)) / Math.max(1e-9, L);
    stroke(...(useLearned ? INDIGO : VERM), 170); strokeWeight(1.3); arrowLine(sx, sy, sx + g[0] * f, sy - g[1] * f, 5);
  }
  agree = cosSum / (nx * nx);
  dots(parts, INK, 170, 4.5, vw);
  // ---- 右のパネル
  let px = 40 + S + 40, pw = width - px - 30; panelBox(px, 100, pw, 250);
  let share = modeShare(parts);
  note('点の行き先（どちらの山に近いか）', px + 16, 128, INK, 15);
  note('左の山 ' + fmtN(share * 100, 0) + ' %（重み ' + COMPS[0].w * 100 + ' %）', px + 16, 156, INK, 15);
  note('右の山 ' + fmtN((1 - share) * 100, 0) + ' %（重み ' + COMPS[1].w * 100 + ' %）', px + 16, 180, INK, 15);
  note(useNoise ? 'ノイズあり：山の大きさの割合に分かれて、形に広がる' : 'ノイズなし：ただの坂のぼり。点はてっぺんの 1 点につぶれる', px + 16, 212, useNoise ? OKC : BADC, 13);
  note('スコアの式：Σ 責任 r_k × (μ_k − x) / s_k²', px + 16, 244, DIMC, 13);
  note('（責任 r_k = その点が山 k から来た確率）', px + 16, 264, DIMC, 13);
  note('学んだスコアと式（ノイズ σ = ' + SIG_DSM + ' をのせた分布）の向きの一致', px + 16, 298, INDIGO, 13);
  note('cos の平均 = ' + fmtN(agree, 3) + '（1 で完全に一致）', px + 16, 320, INDIGO, 15);
  let g2 = { x: px + 10, y: 400, w: pw - 30, h: Math.max(60, Math.min(180, height - 480)), x0: 0, x1: 120, y0: 0.3, y1: 1.2 };
  plotAxes(g2, '学習（× 25 回）', 'ノイズを当てる学習の損失', [0, 60, 120], [0.4, 0.8, 1.2]); drawCurve(g2, scLoss, INDIGO, 2);
  legend(px + 10, g2.y + g2.h + 50, [[VERM, '式のスコア（矢印）'], [INDIGO, '学んだスコア（L で表示）'], [INK, 'ランジュバン法の点']]);
  drawSelfTest();
}
function mousePressed() {
  let x = (mouseX - vw.ox) / vw.s, y = (vw.oy - mouseY) / vw.s;
  if (Math.abs(x) < BOXR && Math.abs(y) < BOXR) for (let k = 0; k < 40; k++) { let i = Math.floor(rnd() * NPART); parts[2 * i] = x + 0.05 * randn(); parts[2 * i + 1] = y + 0.05 * randn(); }
}
function keyPressed() {
  if (key === UP_ARROW) epsL = Math.min(0.4, epsL * 1.5);
  if (key === DOWN_ARROW) epsL = Math.max(0.001, epsL / 1.5);
  if (key === 'n' || key === 'N') useNoise = !useNoise;
  if (key === 'l' || key === 'L') useLearned = !useLearned;
  if (key === ' ') scatter();
  return false;
}

// やってみよう
// 1. N でノイズを消すと？ もう一度 N で戻すと、つぶれた点はまた広がる？
// 2. ε を大きくすると速く集まるが、形はどうなる？（大きすぎると山からはみ出す）
// 3. 点を左の山だけにクリックで集めてから待つと、右の山へも渡っていく？ 山をはなすと（COMPS の mx）？
// 4. L で学んだスコアにすると、山から遠い所（データがない所）の矢印は式と合っている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7512); let worst = 0, h = 1e-5;
  for (let k = 0; k < 20; k++) {
    let x = rnd() * 4 - 2, y = rnd() * 4 - 2, g = gmmScore(COMPS, x, y);
    let fx = (gmmLogPdf(COMPS, x + h, y) - gmmLogPdf(COMPS, x - h, y)) / (2 * h), fy = (gmmLogPdf(COMPS, x, y + h) - gmmLogPdf(COMPS, x, y - h)) / (2 * h);
    worst = Math.max(worst, Math.abs(fx - g[0]) / Math.max(1e-6, Math.abs(fx) + Math.abs(g[0])), Math.abs(fy - g[1]) / Math.max(1e-6, Math.abs(fy) + Math.abs(g[1])));
  }
  check('混合ガウスのスコアの式 = log p の中心差分（20 点、相対誤差 < 1e-5）', worst < 1e-5);
  let one = [{ w: 1, mx: 0.3, my: -0.2, s: 0.7 }], g1 = gmmScore(one, 1.0, 0.5);
  check('山が 1 つならスコア = −(x − μ)/s²', near(g1[0], -(1.0 - 0.3) / 0.49, 1e-12) && near(g1[1], -(0.5 + 0.2) / 0.49, 1e-12));
  let n = 3000, xs = new Float64Array(2 * n);   // 標準正規分布のスコア = −x
  for (let j = 0; j < xs.length; j++) xs[j] = 3 * (rnd() * 2 - 1);
  for (let s = 0; s < 400; s++) for (let j = 0; j < n; j++) { xs[2 * j] += -0.01 * xs[2 * j] + Math.sqrt(0.02) * randn(); xs[2 * j + 1] += -0.01 * xs[2 * j + 1] + Math.sqrt(0.02) * randn(); }
  let v = 0; for (let j = 0; j < xs.length; j++) v += xs[j] * xs[j]; v /= xs.length;
  check('ランジュバン法（ε = 0.02、400 歩、3000 点）で標準正規分布の分散 ≈ 1（0.85〜1.15）', v > 0.85 && v < 1.15);
  let px = -0.8, py = 0.2; for (let s = 0; s < 3000; s++) { let g = gmmScore(COMPS, px, py); px += 0.01 * g[0]; py += 0.01 * g[1]; }
  let gEnd = gmmScore(COMPS, px, py);
  check('ノイズなしの坂のぼりは山のてっぺん（スコア ≈ 0）で止まる', Math.hypot(gEnd[0], gEnd[1]) < 1e-3 && Math.hypot(px - COMPS[0].mx, py - COMPS[0].my) < 0.1);
  let n0 = makeNet([2, 6, 5, 2]), X = new Float64Array(16), Y = new Float64Array(16);
  for (let j = 0; j < 16; j++) { X[j] = randn(); Y[j] = randn(); }
  let gr = zeroGrads(n0); mseStep(n0, X, Y, 8, gr);
  check('手で書いた逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 8), gr, 6) < 1e-4);
  let keepN = scNet, keepO = scOpt, keepS = scSteps, keepL = scLoss;
  scNet = makeNet([2, 32, 32, 2]); scOpt = makeAdam(scNet); scSteps = 0; scLoss = [];
  trainScore(50); let a0 = meanOf(scLoss.slice(0, 2)); trainScore(300); let a1 = meanOf(scLoss.slice(-2));
  check('ノイズを当てる学習の損失が下がる（最初の 50 回 → 350 回目）', a1 < a0);
  scNet = keepN; scOpt = keepO; scSteps = keepS; scLoss = keepL;
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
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
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 小さなニューラルネット（全結合、隠れ層は tanh、出力はそのまま）。誤差逆伝播は手書き、最適化は Adam
// net = { sizes: [入力, 隠れ, …, 出力], L: [{ W, b }, …] }（W[o * nin + i] = 入力 i → 出力 o の重み）
// まとめて計算：入力 X は B 行 × nin 列を 1 本の Float64Array に並べたもの（行 = 1 つの例）
function makeNet(sizes, gain) {
  let L = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nin * nout), sc = (gain || 1) * Math.sqrt(1 / nin);
    for (let j = 0; j < W.length; j++) W[j] = randn() * sc;
    L.push({ W, b: new Float64Array(nout), nin, nout });
  }
  return { sizes: sizes.slice(), L, acts: null, nB: 0 };
}
function netRun(net, X, B) {           // 前向き：B 個の例をまとめて。各層の出力を net.acts に残す（逆伝播で使う）
  if (net.nB !== B || !net.acts) { net.acts = [null]; for (let k = 0; k < net.L.length; k++) net.acts.push(new Float64Array(B * net.L[k].nout)); net.nB = B; }
  net.acts[0] = X;
  for (let k = 0; k < net.L.length; k++) {
    let { W, b, nin, nout } = net.L[k], h = net.acts[k], out = net.acts[k + 1], last = k === net.L.length - 1;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) { let s = b[o], r = o * nin; for (let i = 0; i < nin; i++) s += W[r + i] * h[hi + i]; out[oi + o] = last ? s : Math.tanh(s); }
    }
  }
  return net.acts[net.L.length];
}
function netOut(net, x) { return Float64Array.from(netRun(net, Float64Array.from(x), 1)); }   // 1 つだけ
function zeroGrads(net) { return net.L.map((l) => ({ W: new Float64Array(l.W.length), b: new Float64Array(l.b.length) })); }
// ★ 逆伝播：gOut = ∂損失/∂出力（B 行）を受け取り、層を逆にたどって ∂損失/∂W, ∂損失/∂b を grads に足す。戻り値 = ∂損失/∂入力
function netBack(net, B, gOut, grads) {
  let g = gOut;
  for (let k = net.L.length - 1; k >= 0; k--) {
    let { W, nin, nout } = net.L[k], h = net.acts[k], gin = new Float64Array(B * nin), gW = grads ? grads[k].W : null, gb = grads ? grads[k].b : null;
    for (let n = 0; n < B; n++) {
      let hi = n * nin, oi = n * nout;
      for (let o = 0; o < nout; o++) {
        let go = g[oi + o], r = o * nin; if (go === 0) continue;
        if (gb) gb[o] += go;
        for (let i = 0; i < nin; i++) { if (gW) gW[r + i] += go * h[hi + i]; gin[hi + i] += go * W[r + i]; }
      }
    }
    if (k > 0) for (let j = 0; j < gin.length; j++) gin[j] *= 1 - h[j] * h[j];   // tanh の微分 1 − tanh²
    g = gin;
  }
  return g;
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
// ★ 回帰の損失：0.5 × Σ(出力 − 正解)² の平均（B 行）。勾配を grads に足して損失を返す
function mseStep(net, X, Y, B, grads) {
  let out = netRun(net, X, B), g = new Float64Array(out.length), loss = 0;
  for (let j = 0; j < out.length; j++) { let e = out[j] - Y[j]; loss += 0.5 * e * e; g[j] = e / B; }
  netBack(net, B, g, grads); return loss / B;
}
function mseLoss(net, X, Y, B) { let out = netRun(net, X, B), s = 0; for (let j = 0; j < out.length; j++) s += 0.5 * (out[j] - Y[j]) ** 2; return s / B; }
function copyNet(net) { return { sizes: net.sizes.slice(), L: net.L.map((l) => ({ W: Float64Array.from(l.W), b: Float64Array.from(l.b), nin: l.nin, nout: l.nout })), acts: null, nB: 0 }; }
// ★ 勾配チェック：手で書いた勾配と、重みを ±h だけ動かした差分 (L(θ+h) − L(θ−h)) / 2h をくらべる（相対誤差の最大）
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
// ---- 2 次元の混合ガウス分布：comps = [{ w, mx, my, s }]（等方な正規分布の重ね合わせ）
function gmmPdf(cs, x, y) { let p = 0; for (let c of cs) p += (c.w / (2 * Math.PI * c.s * c.s)) * Math.exp(-((x - c.mx) ** 2 + (y - c.my) ** 2) / (2 * c.s * c.s)); return p; }
function gmmLogPdf(cs, x, y) { return Math.log(Math.max(1e-300, gmmPdf(cs, x, y))); }
// ★ スコア = ∇ log p = Σ 責任 r_k × (μ_k − x) / s_k²（責任 = その山から来た確率）
function gmmScore(cs, x, y) {
  let ls = cs.map((c) => Math.log(c.w / (2 * Math.PI * c.s * c.s)) - ((x - c.mx) ** 2 + (y - c.my) ** 2) / (2 * c.s * c.s)), m = Math.max(...ls), z = 0, gx = 0, gy = 0;
  for (let k = 0; k < cs.length; k++) { let r = Math.exp(ls[k] - m); z += r; gx += (r * (cs[k].mx - x)) / (cs[k].s * cs[k].s); gy += (r * (cs[k].my - y)) / (cs[k].s * cs[k].s); }
  return [gx / z, gy / z];
}
function gmmDraw(cs) { let u = rnd(), k = 0, c = 0; for (; k < cs.length - 1; k++) { c += cs[k].w; if (u < c) break; } let q = cs[k]; return [q.mx + q.s * randn(), q.my + q.s * randn()]; }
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
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
