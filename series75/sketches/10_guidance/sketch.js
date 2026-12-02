// ============================================
// 10 生成をあとから曲げる（ガイダンス）─ 行動 = 中継点（08 と同じ）。障害物はまん中に固定。お手本には「左から」「右から」の名札がある。
// 分類器なしガイダンス：名札あり・なし（学習のとき 20% の確率で名札を消す）の両方を 1 つのネットで学び、v = v_なし + w·(v_あり − v_なし)。
// w = 0 は名札なし、w = 1 は名札どおり、w > 1 は名札を「強調」：選んだ側にまとまるが、ばらつき（多様性）は減る。
// 障害物ガイダンス：生成の途中で「行き先の予想」が障害物に近ければ、はなれる向きを λ 倍して足す。お手本の中の雑な道（すれすれ）を避けられる。
// ↑↓ 強さ w / ← → 障害物ガイダンス λ / 0 1 2 名札（なし・左・右）/ スペース 引き直す / R 学習をやり直す
// ============================================

const OB_R = 0.25, SLOPPY = 0.18, PDROP = 0.2;   // ★ 障害物の半径、雑なお手本の割合、名札を消す確率
const HID = 64, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 6000, NDEMO = 3000, ODE_STEPS = 8, NDRAW = 150;
const WS = [0, 0.5, 1, 2, 4];            // ★ グラフでくらべる w
let wIdx = 2, lam = 0, tagSel = 1, demoW = null, demoL = null, gnet, gopt, steps = 0, lossAcc = 0, lossHist = [], drawnW = null, sweep = [], sweepI = 0, wv = { ox: 0, oy: 0, s: 1 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function segDist(ax, ay, bx, by, px, py) { let dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L > 0 ? clampv(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(ax + u * dx - px, ay + u * dy - py); }
function hits(x, y) { return segDist(0, -1, x, y, 0, 0) < OB_R || segDist(x, y, 0, 1, 0, 0) < OB_R; }   // スタート (0, −1) → 中継点 → ゴール (0, 1) が障害物にふれるか
function makeDemo(side) {                // ★ お手本：side = −1 左 / +1 右。ときどき雑（障害物すれすれ）
  let sloppy = rnd() < SLOPPY, n1 = randn(), n2 = randn();
  return sloppy ? [side * (0.16 + 0.1 * Math.abs(n1)), 0.12 * n2] : [side * (0.55 + 0.1 * n1), 0.15 * n2];
}
function oneHot(l) { return l === 1 ? [1, 0] : l === 2 ? [0, 1] : [0, 0]; }   // 名札：0 なし、1 左、2 右
function rebuild() {
  seedRng(7510); demoW = new Float64Array(2 * NDEMO); demoL = [];
  for (let i = 0; i < NDEMO; i++) { let l = rnd() < 0.5 ? 1 : 2, w = makeDemo(l === 1 ? -1 : 1); demoW[2 * i] = w[0]; demoW[2 * i + 1] = w[1]; demoL.push(l); }
  gnet = makeNet([2 + TEMB_N + 2, HID, HID, 2]); gopt = makeAdam(gnet); steps = 0; lossAcc = 0; lossHist = []; sweep = []; sweepI = 0;
  trainSome(250); regen();
}
function condDrop(i) { return rnd() < PDROP ? [0, 0] : oneHot(demoL[i]); }   // ★ 学習のとき 20% で名札を消す（名札なしの予測も同じネットで学ぶ）
function lrAt(s) { return 0.008 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function trainSome(k) {
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    lossAcc += fmTrainStep(gnet, gopt, demoW, 2, BS, lrAt(steps), condDrop, 2); steps++;
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function cfgMix(vu, vc, w) { let out = new Float64Array(vu.length); for (let j = 0; j < vu.length; j++) out[j] = vu[j] + w * (vc[j] - vu[j]); return out; }   // ★ 分類器なしガイダンス
function barrier(x, y) { let d = Math.hypot(x, y); return -Math.exp(-(d - OB_R) / 0.12); }   // ★ 障害物に近いほど低い（−1 前後）、遠いと 0
function barrierGrad(x, y) { let d = Math.max(1e-6, Math.hypot(x, y)), e = Math.exp(-(d - OB_R) / 0.12) / 0.12; return [(e * x) / d, (e * y) / d]; }   // 上の式の勾配（はなれる向き）
function sampleWith(n, l, w, lm, seed) { // n 個を、名札 l・強さ w・障害物ガイダンス lm で生成（オイラー法）
  let keep = rngState; seedRng(seed);
  let x = new Float64Array(2 * n), cu = new Float64Array(2 * n), cc = new Float64Array(2 * n), oh = oneHot(l);
  for (let j = 0; j < 2 * n; j++) x[j] = randn(); rngState = keep;
  for (let k = 0; k < n; k++) { cc[2 * k] = oh[0]; cc[2 * k + 1] = oh[1]; }
  for (let s = 0; s < ODE_STEPS; s++) {
    let t = s / ODE_STEPS, h = 1 / ODE_STEPS, vu = Float64Array.from(predVel(gnet, x, n, 2, t, cu, 2)), v = l === 0 ? vu : cfgMix(vu, predVel(gnet, x, n, 2, t, cc, 2), w);
    for (let k = 0; k < n; k++) {
      let ex = x[2 * k] + (1 - t) * v[2 * k], ey = x[2 * k + 1] + (1 - t) * v[2 * k + 1], g = barrierGrad(ex, ey);   // 行き先の予想 x + (1 − t)·v のまわりで押す
      x[2 * k] = clampv(x[2 * k] + h * (v[2 * k] + lm * clampv(g[0], -8, 8)), -3, 3); x[2 * k + 1] = clampv(x[2 * k + 1] + h * (v[2 * k + 1] + lm * clampv(g[1], -8, 8)), -3, 3);
    }
  }
  return x;
}
function statsOf(x) {                    // ぶつかる割合、ばらつき（重心からの平均距離）、左の割合
  let n = x.length / 2, hit = 0, cx = 0, cy = 0, lft = 0, spr = 0;
  for (let k = 0; k < n; k++) { if (hits(x[2 * k], x[2 * k + 1])) hit++; cx += x[2 * k] / n; cy += x[2 * k + 1] / n; if (x[2 * k] < 0) lft++; }
  for (let k = 0; k < n; k++) spr += Math.hypot(x[2 * k] - cx, x[2 * k + 1] - cy) / n;
  return { hit: hit / n, spr, left: lft / n };
}
function regen() { drawnW = sampleWith(NDRAW, tagSel, WS[wIdx], lam, 7510 + frameCount); }
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }

function draw() {
  paper();
  trainSome(STEPS_PER_FRAME);
  if (frameCount % 40 === 0) regen();
  if (frameCount % 10 === 5) { let x = sampleWith(120, tagSel, WS[sweepI], lam, 7599); sweep[sweepI] = statsOf(x); sweepI = (sweepI + 1) % WS.length; }
  let names = ['なし', '左から', '右から'];
  hudTitle('生成をあとから曲げる：分類器なしガイダンスと、障害物ガイダンス', '↑↓ 強さ w = ' + WS[wIdx] + '　← → 障害物ガイダンス λ = ' + fmtN(lam, 2) + '　0 1 2 名札（' + names[tagSel] + '）　スペース 引き直す　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + '）');
  let S = Math.min(height - 170, width * 0.46); wv = { ox: 40 + S / 2, oy: 110 + S / 2, s: S / 2.6 };
  panelBox(40, 110, S, S);
  noStroke(); for (let i = 0; i < NDEMO; i += 3) { fill(VERM[0], VERM[1], VERM[2], 55); circle(wx(demoW[2 * i]), wy(demoW[2 * i + 1]), 5); }
  noStroke(); fill(60, 56, 70); circle(wx(0), wy(0), 2 * OB_R * wv.s);
  noFill(); stroke(60, 56, 70, 70); strokeWeight(1); circle(wx(0), wy(0), 2 * (OB_R + 0.25) * wv.s);
  let st = statsOf(drawnW);
  for (let k = 0; k < NDRAW; k++) { let a = drawnW[2 * k], b = drawnW[2 * k + 1], h = hits(a, b); noStroke(); fill(...(h ? BADC : INDIGO), 190); circle(wx(a), wy(b), 6); }
  note('朱 = お手本の中継点（すれすれの雑なものも ' + SLOPPY * 100 + ' %）、藍 = 生成、赤 = ぶつかる道', 40, 110 + S + 20, INK, 13);
  note('いま：ぶつかる ' + fmtN(st.hit * 100, 0) + ' %　ばらつき ' + fmtN(st.spr, 3) + '　左 ' + fmtN(st.left * 100, 0) + ' %', 40, 110 + S + 42, INDIGO, 14);
  // ---- 右：w を変えたときのグラフ
  let px = 40 + S + 60, pw = width - px - 40, gh = Math.max(70, Math.min(150, (height - 400) / 2));
  let g1 = { x: px, y: 140, w: pw, h: gh, x0: 0, x1: 4, y0: 0, y1: 0.5 };
  plotAxes(g1, '強さ w', 'ばらつき（名札「' + names[tagSel] + '」、λ = ' + fmtN(lam, 2) + '）', WS, [0, 0.25, 0.5]);
  let g2 = Object.assign({}, g1, { y: g1.y + gh + 70, y1: 0.4 });
  plotAxes(g2, '強さ w', 'ぶつかる割合', WS, [0, 0.2, 0.4]);
  for (let [g, key2, col] of [[g1, 'spr', TEAL], [g2, 'hit', BADC]]) {
    let pts = []; for (let i = 0; i < WS.length; i++) if (sweep[i]) pts.push([gX(g, WS[i]), gY(g, sweep[i][key2])]);
    stroke(...col); strokeWeight(2); polyline(pts); noStroke(); fill(...col); for (let p of pts) circle(p[0], p[1], 8);
  }
  let ty = g2.y + g2.h + 56; panelBox(px, ty, pw, 150);
  note('v = v_なし + w · (v_あり − v_なし)', px + 14, ty + 26, INK, 15);
  note('w = 0：名札を見ない（左右まざる）　w = 1：名札どおり', px + 14, ty + 52, DIMC, 13);
  note('w > 1：名札の向きを強調。まとまるが、ばらつきは減る', px + 14, ty + 74, DIMC, 13);
  note('障害物ガイダンス：v ← v + λ · ∇(はなれる向き)。λ を上げると', px + 14, ty + 104, DIMC, 13);
  note('すれすれの道が外へ押し出される（安全）が、形はゆがむ', px + 14, ty + 126, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) wIdx = clampv(wIdx + (key === UP_ARROW ? 1 : -1), 0, WS.length - 1);
  if (key === LEFT_ARROW || key === RIGHT_ARROW) lam = clampv(lam + (key === LEFT_ARROW ? -0.05 : 0.05), 0, 0.5);
  if (key === '0' || key === '1' || key === '2') tagSel = +key;
  if (key === 'r' || key === 'R') rebuild();
  if ([UP_ARROW, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW, '0', '1', '2', ' '].includes(key)) { regen(); sweep = []; }
  return false;
}

// やってみよう
// 1. 名札「左から」で w = 0 → 1 → 4。藍の点はどう変わる？ ばらつきのグラフと見くらべよう
// 2. 名札なし（0）で λ を上げると、ぶつかる割合は？ すれすれの点はどこへ行く？
// 3. PDROP を 0 にして学習し直すと（名札なしを学ばない）、w を変えると何が起きる？
// 4. 安全と多様性のバランス：ぶつからず、でも左右の両方が残る λ と w をさがそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7521); let n0 = makeNet([2 + TEMB_N + 2, 8, 8, 2]), x = Float64Array.of(0.3, -0.2, -0.5, 0.4);
  let vu = Float64Array.from(predVel(n0, x, 2, 2, 0.4, new Float64Array(4), 2)), vc = Float64Array.from(predVel(n0, x, 2, 2, 0.4, Float64Array.of(1, 0, 1, 0), 2));
  let m0 = cfgMix(vu, vc, 0), m1 = cfgMix(vu, vc, 1), ok0 = true, ok1 = true; for (let j = 0; j < 4; j++) { if (m0[j] !== vu[j]) ok0 = false; if (!near(m1[j], vc[j], 1e-15)) ok1 = false; }
  check('ガイダンス w = 0 → 名札なしの予測とぴったり同じ', ok0);
  check('ガイダンス w = 1 → 名札ありの予測と同じ（1e-15）', ok1);
  let worst = 0, h = 1e-6;
  for (let k = 0; k < 20; k++) { let a = rnd() * 2 - 1, b = rnd() * 2 - 1, g = barrierGrad(a, b), fx = (barrier(a + h, b) - barrier(a - h, b)) / (2 * h), fy = (barrier(a, b + h) - barrier(a, b - h)) / (2 * h); worst = Math.max(worst, Math.abs(fx - g[0]) + Math.abs(fy - g[1])); }
  check('障害物ガイダンスの向き = はなれる関数の勾配（中心差分と 1e-5 以内、20 点）', worst < 1e-5);
  let keepL = demoL; demoL = new Array(10000).fill(1); let dropped = 0; for (let i = 0; i < 10000; i++) if (condDrop(i)[0] === 0) dropped++; demoL = keepL;
  check('学習で名札が消える割合 ≈ 20 %（10000 回、誤差 0.02）', near(dropped / 10000, PDROP, 0.02));
  let X = buildIn(x, 2, 2, [0.2, 0.7], Float64Array.of(1, 0, 0, 1), 2), Y = Float64Array.of(0.5, -0.1, 0.2, 0.3), gr = zeroGrads(n0); mseStep(n0, X, Y, 2, gr);
  check('名札つきの入力で、逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 2), gr, 6) < 1e-4);
  let n = 300, dw = new Float64Array(2 * n), dl = []; for (let i = 0; i < n; i++) { let l = rnd() < 0.5 ? 1 : 2, w = makeDemo(l === 1 ? -1 : 1); dw[2 * i] = w[0]; dw[2 * i + 1] = w[1]; dl.push(l); }
  let n1 = makeNet([2 + TEMB_N + 2, 32, 32, 2]), o1 = makeAdam(n1), ex = new Float64Array(2 * n), ev = new Float64Array(2 * n), ec = new Float64Array(2 * n), et = [];
  for (let k = 0; k < n; k++) { let t = rnd(), oh = oneHot(dl[k]); et.push(t); ec[2 * k] = oh[0]; ec[2 * k + 1] = oh[1]; for (let q = 0; q < 2; q++) { let z = randn(); ex[2 * k + q] = (1 - t) * z + t * dw[2 * k + q]; ev[2 * k + q] = dw[2 * k + q] - z; } }
  let EX = buildIn(ex, n, 2, et, ec, 2), l0 = mseLoss(n1, EX, ev, n);
  for (let k = 0; k < 300; k++) fmTrainStep(n1, o1, dw, 2, 32, 0.006, (i) => oneHot(dl[i]), 2);
  check('300 回学習すると、決まった評価用の組で速度を当てる損失が下がる', mseLoss(n1, EX, ev, n) < l0);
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
// ---- 時刻の埋め込み：t（0〜1）を sin と cos の特徴にして入力に足す（ネットが「いまどの段か」を知るため）
const TEMB_F = [1, 2, 4, 8];            // ★ 周波数（× π）
const TEMB_N = 1 + 2 * TEMB_F.length;   // 特徴の数（t そのもの + sin・cos）
function tEmbInto(arr, at, t) { arr[at] = t; for (let k = 0; k < TEMB_F.length; k++) { arr[at + 1 + 2 * k] = Math.sin(TEMB_F[k] * Math.PI * t); arr[at + 2 + 2 * k] = Math.cos(TEMB_F[k] * Math.PI * t); } }
// 入力の行を組み立てる：[x（dim 個）, 時刻の特徴, 条件（cdim 個）]。ts = 時刻（数 1 つ or B 個の配列）、cs = 条件（B × cdim、なければ null）
function buildIn(xs, B, dim, ts, cs, cdim) {
  let w = dim + TEMB_N + (cdim || 0), X = new Float64Array(B * w);
  for (let n = 0; n < B; n++) {
    let r = n * w; for (let i = 0; i < dim; i++) X[r + i] = xs[n * dim + i];
    tEmbInto(X, r + dim, typeof ts === 'number' ? ts : ts[n]);
    for (let i = 0; i < (cdim || 0); i++) X[r + dim + TEMB_N + i] = cs[n * cdim + i];
  }
  return X;
}
// ---- フローマッチング：x_t = (1 − t) · x_0 + t · x_1（x_0 = ノイズ、x_1 = データ）。ネットは速度 x_1 − x_0 を当てる
function fmTrainStep(net, opt, xs, dim, bs, lr, condOf, cdim, pairs) {   // pairs があれば（ノイズ, データ）の組をそのまま使う（リフロー）
  let n = xs.length / dim, x = new Float64Array(bs * dim), v = new Float64Array(bs * dim), ts = new Float64Array(bs), cs = cdim ? new Float64Array(bs * cdim) : null;
  for (let k = 0; k < bs; k++) {
    let i = Math.floor(rnd() * n), t = rnd();
    for (let d = 0; d < dim; d++) { let z = pairs ? pairs[i * dim + d] : randn(), x1 = xs[i * dim + d]; x[k * dim + d] = (1 - t) * z + t * x1; v[k * dim + d] = x1 - z; }
    ts[k] = t; if (cdim) { let c = condOf(i); for (let j = 0; j < cdim; j++) cs[k * cdim + j] = c[j]; }
  }
  let grads = zeroGrads(net), loss = mseStep(net, buildIn(x, bs, dim, ts, cs, cdim), v, bs, grads);
  adamStep(net, opt, grads, lr); return loss;
}
function predVel(net, x, B, dim, t, cs, cdim) { return netRun(net, buildIn(x, B, dim, t, cs, cdim), B); }
// ★ 常微分方程式 dx/dt = v(x, t) を 1 歩：オイラー法 / ホイン法（2 回聞いて平均）。velFn(x, t) は速度の配列を返す
function odeStep(velFn, x, t, h, heun) {
  let v1 = Float64Array.from(velFn(x, t));
  if (!heun) { for (let j = 0; j < x.length; j++) x[j] = clampv(x[j] + h * v1[j], -8, 8); return; }
  let xe = new Float64Array(x.length); for (let j = 0; j < x.length; j++) xe[j] = x[j] + h * v1[j];
  let v2 = velFn(xe, t + h); for (let j = 0; j < x.length; j++) x[j] = clampv(x[j] + 0.5 * h * (v1[j] + v2[j]), -8, 8);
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
