// ============================================
// 12 行動を言葉のように（トークン）─ 連続の行動（ハンドルの切り方 a、−1〜1）を K 個の区間に分け、区間の番号 = トークンにする。
// 小さな MLP + ソフトマックスが「いまの状態（観測）・前の 2 つのトークン・時刻 → 次のトークンの確率」を学び、1 つずつ確率で選んで行動の列を生成する（自己回帰）。
// 文章を 1 語ずつ作る言語モデルと同じ形なので、視覚・言語・行動モデル（シリーズ 77 の VLA）は行動をこうしてトークンにすることがある。
// 区間を細かくすると誤差は減るが、選ぶ候補（K）が増えて学ぶのがむずかしくなる。
// ← → 区間の数 K / ↑↓ 温度（確率のとがり具合）/ スペース 引き直す / R 学習をやり直す
// ============================================

const NSTEP = 24, SPEED = 0.1, TURN = 0.2, OB_R = 0.3, CTX = 2;   // ★ CTX = 見る前のトークンの数   // ★ 行動の数、1 歩の長さ、ハンドル 1 のときの曲がり方 [rad]、障害物の半径
const KLIST = [4, 8, 16, 32, 64], NDEMO = 400, NDRAW = 24;
const HID = 48, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 4000;
let kIdx = 2, temp = 1, demoA = [], demoS = [], demoSt = [], tnet, topt, steps = 0, lossAcc = 0, lossHist = [], drawn = [], wv = { ox: 0, oy: 0, s: 1 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeDemos(); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function rollout(acts, y0) {             // 行動の列 → 通った道（向き θ を a·TURN ずつ変えながら進む）
  let x = -1.15, y = y0, th = 0, pts = [[x, y]];
  for (let a of acts) { th += TURN * a; x += SPEED * Math.cos(th); y += SPEED * Math.sin(th); pts.push([x, y]); }
  return pts;
}
function demoActs(side, y0) {            // お手本：上（side = 1）か下の中継点 → ゴールへハンドルを切る（少しゆらぎ）
  let x = -1.15, y = y0, th = 0, wp = [[-0.05, side * 0.62], [1.2, 0]], k = 0, acts = [];
  for (let s = 0; s < NSTEP; s++) {
    if (k === 0 && x > -0.2) k = 1;
    let want = Math.atan2(wp[k][1] - y, wp[k][0] - x), a = clampv(2.2 * wrapA(want - th) + 0.12 * randn(), -1, 1);
    acts.push(a); th += TURN * a; x += SPEED * Math.cos(th); y += SPEED * Math.sin(th);
  }
  return acts;
}
function statesOf(acts, y0) { let x = -1.15, y = y0, th = 0, out = []; for (let a of acts) { out.push([x, y, th]); th += TURN * a; x += SPEED * Math.cos(th); y += SPEED * Math.sin(th); } return out; }   // 各歩の前の状態 (x, y, θ)
function makeDemos() { seedRng(7512); demoA = []; demoS = []; demoSt = []; for (let k = 0; k < NDEMO; k++) { let side = k % 2 ? 1 : -1, y0 = -0.1 + 0.2 * rnd(); demoA.push(demoActs(side, y0)); demoS.push(y0); demoSt.push(statesOf(demoA[k], y0)); } }
function encodeTok(a, K) { return clampv(Math.floor(((a + 1) / 2) * K), 0, K - 1); }   // ★ 連続 → トークン（区間の番号）
function decodeTok(k, K) { return -1 + (2 * (k + 0.5)) / K; }                            // ★ トークン → 区間のまん中の値
function inW(K) { return CTX * (K + 1) + TEMB_N + 4; }
function inputRow(hist, st, s, K, row, at) {   // 入力 = 前の CTX 個のトークン（足りない所は「始め」の記号 K）の one-hot + 時刻の特徴 + いまの状態（観測）
  row.fill(0, at, at + inW(K));
  for (let c = 0; c < CTX; c++) { let j = s - 1 - c, tk = j >= 0 ? hist[j] : K; row[at + c * (K + 1) + tk] = 1; }
  let o = at + CTX * (K + 1); tEmbInto(row, o, s / NSTEP);
  row[o + TEMB_N] = st[0]; row[o + TEMB_N + 1] = st[1]; row[o + TEMB_N + 2] = Math.cos(st[2]); row[o + TEMB_N + 3] = Math.sin(st[2]);
}
function rebuild() {
  let K = KLIST[kIdx]; seedRng(7512 + K);
  tnet = makeNet([inW(K), HID, K]); topt = makeAdam(tnet); steps = 0; lossAcc = 0; lossHist = [];
  trainSome(200); resample();
}
function batchOf(K, B) {                 // ミニバッチ：お手本の列からランダムな位置を選び、(前のトークン, 時刻) → 次のトークン
  let w = inW(K), X = new Float64Array(B * w), ys = [];
  for (let n = 0; n < B; n++) { let d = Math.floor(rnd() * NDEMO), s = Math.floor(rnd() * NSTEP), toks = demoA[d].map((a) => encodeTok(a, K)); inputRow(toks, demoSt[d][s], s, K, X, n * w); ys.push(toks[s]); }
  return { X, ys };
}
function lrAt(s) { return 0.01 * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function trainSome(k) {
  let K = KLIST[kIdx];
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    let b = batchOf(K, BS), grads = zeroGrads(tnet); lossAcc += ceStep(tnet, b.X, b.ys, BS, K, grads); adamStep(tnet, topt, grads, lrAt(steps)); steps++;   // ★ 交差エントロピー
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function generateSeq(K, tp) {            // ★ 自己回帰：1 つ選んでは、それを次の入力に
  let prev = -1, toks = [], row = new Float64Array(inW(K)), p = new Float64Array(K), probs = [], st = [-1.15, 0, 0];
  for (let s = 0; s < NSTEP; s++) {
    inputRow(toks, st, s, K, row, 0); let z = Float64Array.from(netRun(tnet, row, 1)); for (let k = 0; k < K; k++) z[k] /= tp;
    softmaxInto(z, 0, K, p); probs.push(Float64Array.from(p)); prev = pickCat(p); toks.push(prev);
    let th = st[2] + TURN * decodeTok(prev, K); st = [st[0] + SPEED * Math.cos(th), st[1] + SPEED * Math.sin(th), th];   // 選んだ行動で 1 歩進め、次の観測に
  }
  return { toks, probs };
}
function resample() { let K = KLIST[kIdx]; drawn = []; for (let k = 0; k < NDRAW; k++) drawn.push(generateSeq(K, temp)); }
function hitsObs(pts) { for (let q of pts) if (Math.hypot(q[0], q[1]) < OB_R) return true; return false; }
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }
function rmsQuant(K) { let s = 0, n = 0; for (let d of demoA) for (let a of d) { s += (a - decodeTok(encodeTok(a, K), K)) ** 2; n++; } return Math.sqrt(s / n); }

function draw() {
  paper();
  trainSome(STEPS_PER_FRAME);
  if (frameCount % 45 === 0) resample();
  let K = KLIST[kIdx];
  hudTitle('行動を言葉のように：区間に分けたトークンを 1 つずつ確率で選ぶ', '← → 区間の数 K = ' + K + '　↑↓ 温度 ' + fmtN(temp, 2) + '　スペース 引き直す　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + '）');
  let S = Math.min(height - 170, width * 0.42); wv = { ox: 40 + S / 2, oy: 110 + S / 2, s: S / 2.8 };
  panelBox(40, 110, S, S);
  noStroke(); fill(60, 56, 70); circle(wx(0), wy(0), 2 * OB_R * wv.s);
  for (let k = 0; k < NDEMO; k += 19) { stroke(VERM[0], VERM[1], VERM[2], 80); strokeWeight(1.3); polyline(rollout(demoA[k], demoS[k]).map((q) => [wx(q[0]), wy(q[1])])); }
  let nHit = 0, nUp = 0;
  for (let g of drawn) { let pts = rollout(g.toks.map((t) => decodeTok(t, K)), 0), h = hitsObs(pts); if (h) nHit++; if (pts[12][1] > 0) nUp++; stroke(...(h ? BADC : INDIGO), 150); strokeWeight(1.8); polyline(pts.map((q) => [wx(clampv(q[0], -1.4, 1.4)), wy(clampv(q[1], -1.4, 1.4))])); }
  note('朱 = お手本、藍 = トークンから作った道（' + NDRAW + ' 本：上 ' + nUp + '・下 ' + (NDRAW - nUp) + '、ぶつかる ' + nHit + '）', 40, 110 + S + 20, INK, 13);
  // ---- 右上：連続の行動と、トークンにした階段
  let px = 40 + S + 50, pw = width - px - 40, gh = Math.max(70, Math.min(140, (height - 420) / 3));
  let g1 = { x: px, y: 135, w: pw, h: gh, x0: 0, x1: NSTEP - 1, y0: -1, y1: 1 };
  plotAxes(g1, '時刻（歩）', 'お手本 1 本の行動 a（朱）とトークンにして戻した値（黄土）', [0, 12, 23], [-1, 0, 1]);
  noStroke(); fill(LINEC[0], LINEC[1], LINEC[2], 120); if (K <= 32) for (let k = 1; k < K; k++) rect(g1.x, gY(g1, -1 + (2 * k) / K), g1.w, 1);
  drawCurve(g1, demoA[1], VERM, 2.5); drawCurve(g1, demoA[1].map((a) => decodeTok(encodeTok(a, K), K)), OCHRE, 2);
  // ---- 右中：区間の数と誤差
  let g2 = { x: px, y: g1.y + gh + 64, w: pw * 0.5, h: gh, x0: 0, x1: KLIST.length - 1, y0: 0, y1: 0.3 };
  plotAxes(g2, '区間の数 K', '誤差（RMS）：点 = 測った値、線 = 1/(K√3)', [], [0, 0.15, 0.3]);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let i = 0; i < KLIST.length; i++) text(KLIST[i], gX(g2, i), g2.y + g2.h + 4);
  drawCurve(g2, KLIST.map((k) => 1 / (k * Math.sqrt(3))), DIMC, 1.5);
  noStroke(); for (let i = 0; i < KLIST.length; i++) { fill(...(i === kIdx ? VERM : OCHRE)); circle(gX(g2, i), gY(g2, rmsQuant(KLIST[i])), i === kIdx ? 11 : 7); }
  let g3 = { x: px + pw * 0.58, y: g2.y, w: pw * 0.42, h: gh, x0: 0, x1: TRAIN_MAX / 50, y0: 0, y1: Math.log(K) + 0.3 };
  plotAxes(g3, '学習（× 50）', '交差エントロピー', [0, 40, 80], [0, Math.round(Math.log(K))]); drawCurve(g3, lossHist, INDIGO, 2);
  // ---- 右下：1 本目の 6 歩目の、次のトークンの確率
  let g4 = { x: px, y: g2.y + gh + 64, w: pw, h: gh, x0: 0, x1: K, y0: 0, y1: 1 };
  if (drawn.length && g4.y + gh < height - 20) {
    let p = drawn[0].probs[5]; plotAxes(g4, 'トークン（区間の番号）', '1 本目の 6 歩目：次のトークンの確率（合計 ' + fmtN(sumOf(p), 3) + '）。藍 = 選ばれた', [0, K], [0, 1]);
    noStroke(); for (let k = 0; k < K; k++) { fill(...(k === drawn[0].toks[5] ? INDIGO : LINEC)); rect(gX(g4, k) + 0.5, gY(g4, p[k]), Math.max(1, g4.w / K - 1), g4.y + g4.h - gY(g4, p[k])); }
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { kIdx = clampv(kIdx + (key === LEFT_ARROW ? -1 : 1), 0, KLIST.length - 1); rebuild(); }
  if (key === UP_ARROW) { temp = Math.min(3, temp * 1.25); resample(); }
  if (key === DOWN_ARROW) { temp = Math.max(0.2, temp / 1.25); resample(); }
  if (key === ' ') resample();
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. K = 4 にすると、道はどうなる？ 誤差のグラフと見くらべよう
// 2. 温度を 0.3 まで下げると（いちばん確率の高いトークンばかり）、上と下の割合は？ 3 まで上げると？
// 3. K = 64 では学習がおそい？ 交差エントロピーのグラフの高さ（log K）にも注目
// 4. inputRow の「いまの状態」を 0 にすると（トークンだけ見る）、道はどうなる？ 観測がいるのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7523); let worst = 0, inRange = true;
  for (let K of KLIST) for (let k = 0; k < 500; k++) { let a = rnd() * 2 - 1, t = encodeTok(a, K); if (t < 0 || t >= K) inRange = false; worst = Math.max(worst, Math.abs(decodeTok(t, K) - a) * K); }
  check('トークン → 値の誤差 ≤ 区間の半分（= 1/K）（K = 4〜64、2500 個）', worst <= 1 + 1e-12);
  check('はしの値もトークンの範囲 0〜K−1 に入る（a = −1 → 0、a = 1 → K − 1）', inRange && encodeTok(-1, 16) === 0 && encodeTok(1, 16) === 15);
  let p = new Float64Array(5), okS = true; for (let k = 0; k < 30; k++) { let z = Float64Array.from([0, 1, 2, 3, 4].map(() => randn() * 30)); softmaxInto(z, 0, 5, p); if (!near(sumOf(p), 1, 1e-12) || p.some((v) => !(v >= 0))) okS = false; }
  check('ソフトマックスの確率は 0 以上で合計 = 1（大きな数でも、30 通り）', okS);
  let K = 8, n0 = makeNet([inW(K), 7, K]), X = new Float64Array(4 * inW(K)), ys = [3, 0, 7, 5];
  for (let n = 0; n < 4; n++) inputRow(ys, [0.1 * n, -0.2, 0.3 * n], n, K, X, n * inW(K));
  let gr = zeroGrads(n0); ceStep(n0, X, ys, 4, K, gr);
  check('交差エントロピーの勾配（p − one-hot）を逆伝播した値 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => ceStep(n0, X, ys, 4, K, null), gr, 6) < 1e-4);
  let keepA = demoA, keepS = demoS, keepT = demoSt; demoA = []; demoS = []; demoSt = []; for (let k = 0; k < 60; k++) { demoA.push(demoActs(k % 2 ? 1 : -1, 0)); demoS.push(0); demoSt.push(statesOf(demoA[k], 0)); }
  let n1 = makeNet([inW(K), 24, K]), o1 = makeAdam(n1);
  let w = inW(K), EX = new Float64Array(200 * w), eys = []; for (let n = 0; n < 200; n++) { let d = n % 60, s = n % NSTEP, tk = demoA[d].map((a) => encodeTok(a, K)); inputRow(tk, demoSt[d][s], s, K, EX, n * w); eys.push(tk[s]); }
  let l0 = ceStep(n1, EX, eys, 200, K, null);
  for (let s = 0; s < 200; s++) { let g2 = zeroGrads(n1); ceStep(n1, EX, eys, 200, K, g2); adamStep(n1, o1, g2, 0.01); }
  check('200 回学習すると交差エントロピーが下がる', ceStep(n1, EX, eys, 200, K, null) < l0);
  demoA = keepA; demoS = keepS; demoSt = keepT;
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
// ---- ソフトマックスと交差エントロピー（カテゴリを確率で選ぶ）
function softmaxInto(z, at, K, out) {   // z[at..at+K) → 確率（大きな数でもあふれないよう最大を引く）
  let m = -Infinity; for (let k = 0; k < K; k++) m = Math.max(m, z[at + k]);
  let s = 0; for (let k = 0; k < K; k++) { out[k] = Math.exp(z[at + k] - m); s += out[k]; }
  for (let k = 0; k < K; k++) out[k] /= s;
  return out;
}
function pickCat(p) { let u = rnd(), c = 0; for (let k = 0; k < p.length; k++) { c += p[k]; if (u < c) return k; } return p.length - 1; }
// ★ 交差エントロピー −log p[正解] の平均。勾配 ∂/∂z = p − one-hot（を B で割る）
function ceStep(net, X, ys, B, K, grads) {
  let out = netRun(net, X, B), g = new Float64Array(out.length), p = new Float64Array(K), loss = 0;
  for (let n = 0; n < B; n++) { softmaxInto(out, n * K, K, p); loss -= Math.log(Math.max(1e-300, p[ys[n]])); for (let k = 0; k < K; k++) g[n * K + k] = (p[k] - (k === ys[n] ? 1 : 0)) / B; }
  if (grads) netBack(net, B, g, grads);
  return loss / B;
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
