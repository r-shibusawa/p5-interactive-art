// ============================================
// 09 軌跡ごと生成する ─ 1 歩ずつではなく、先の 16 点の軌跡（チャンク）をまとめて生成し、最初の k 点だけ実行して作り直す（後退ホライズン）。
// ロボット（墨の点）は障害物を上か下から回ってゴール（緑）へ。条件 = いまの位置。生成はフローマッチング。
// 16 点（32 個の数）をそのまま作るのは小さなネットには重いので、軌跡を「なめらかな形 4 つの重ね合わせ」× x・y の 8 個の数で表して生成する。
// k = 1：毎歩作り直すので反応は速いが、上と下を行ったり来たりして迷うことがある。k が大きいとなめらかだが、作り直すまで変化に気づかない。
// ← → 実行する点の数 k / スペース 新しいスタート / クリック スタートの位置 / R 学習をやり直す　（行動チャンクの話はシリーズ 74 の 05 へ）
// ============================================

const HZN = 16, SPD = 0.07, OB_R = 0.26, GOAL = [0.95, 0], NB = 4;   // ★ チャンクの点の数、1 歩の長さ、障害物の半径、ゴール、形の数（x・y それぞれ）
const DIM = 2 * NB, SC = SPD * 8, KS = [1, 2, 4, 8, 16], LANE = 0.62;   // ★ LANE = 上下の通り道の高さ
const HID = 64, BS = 64, STEPS_PER_FRAME = 4, TRAIN_MAX = 7000, NEX = 4000, ODE_STEPS = 6, NALT = 8;
let exC = null, exP = null, tnet, topt, steps = 0, lossAcc = 0, lossHist = [], kIdx = 2, agent = null, gram = null, wv = { ox: 0, oy: 0, s: 1 }, runSeed = 1;
let tally = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 軌跡の形：φ_0(s) = s（まっすぐ進む）、φ_k(s) = sin(πks)（ふくらみ）、s = (i + 1)/16
function basisAt(k, i) { let s = (i + 1) / HZN; return k === 0 ? s : Math.sin(Math.PI * k * s); }
function makeGram() { let G = []; for (let a = 0; a < NB; a++) { G.push([]); for (let b = 0; b < NB; b++) { let s = 0; for (let i = 0; i < HZN; i++) s += basisAt(a, i) * basisAt(b, i); G[a].push(s); } } return G; }
function solveLin(A, y) {                // 小さな連立方程式（ガウスの消去法、部分ピボット）
  let n = y.length, M = A.map((r, i) => r.concat([y[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function encodeChunk(off) {              // ★ 16 点のずれ（÷ SC）→ 8 個の係数（最小二乗）
  if (!gram) gram = makeGram();
  let out = [];
  for (let ax = 0; ax < 2; ax++) { let y = []; for (let a = 0; a < NB; a++) { let s = 0; for (let i = 0; i < HZN; i++) s += basisAt(a, i) * off[i][ax]; y.push(s); } out.push(...solveLin(gram, y)); }
  return out;
}
function decodeChunk(c, at, p) {         // 係数 → 16 点の位置（いまの位置 p から）
  let pts = [];
  for (let i = 0; i < HZN; i++) { let x = 0, y = 0; for (let a = 0; a < NB; a++) { x += c[at + a] * basisAt(a, i); y += c[at + NB + a] * basisAt(a, i); } pts.push([p[0] + SC * x, p[1] + SC * y]); }
  return pts;
}
// ---- お手本：左から、障害物の上か下の通路を通ってゴールへ（折れ線の上を 1 歩 SPD ずつ）
function demoRoute(px, py, side) { let r = [[px, py]]; if (px < -0.45) r.push([-0.45, side * LANE]); if (px < 0.45) r.push([0.45, px < -0.45 ? side * LANE : py >= 0 ? LANE : -LANE]); r.push(GOAL); return r; }
function walkRoute(r, n) {
  let out = [], seg = 0, cur = [r[0][0], r[0][1]];
  for (let k = 0; k < n; k++) {
    let rem = SPD;
    while (rem > 0 && seg < r.length - 1) { let tx = r[seg + 1][0] - cur[0], ty = r[seg + 1][1] - cur[1], d = Math.hypot(tx, ty); if (d <= rem) { cur = [r[seg + 1][0], r[seg + 1][1]]; rem -= d; seg++; } else { cur = [cur[0] + (tx / d) * rem, cur[1] + (ty / d) * rem]; rem = 0; } }
    out.push(cur.slice());
  }
  return out;
}
function makeExample() {                 // お手本の途中の 1 か所：条件 = そこにいる位置、正解 = 次の 16 点
  let sx = -1 + 0.4 * rnd(), sy = -0.7 + 1.4 * rnd(), side = Math.abs(sy) > 0.25 ? (rnd() < 0.9 ? Math.sign(sy) : -Math.sign(sy)) : rnd() < 0.5 ? 1 : -1;
  let full = walkRoute(demoRoute(sx, sy, side), 60), k = Math.floor(rnd() * 40), p = k === 0 ? [sx, sy] : full[k - 1];
  let ch = full.slice(k, k + HZN); while (ch.length < HZN) ch.push(ch[ch.length - 1]);
  return { p, c: encodeChunk(ch.map((q) => [(q[0] - p[0]) / SC, (q[1] - p[1]) / SC])), pts: ch };
}
function rebuild() {
  seedRng(7509); exC = new Float64Array(DIM * NEX); exP = new Float64Array(2 * NEX);
  for (let i = 0; i < NEX; i++) { let e = makeExample(); exC.set(e.c, i * DIM); exP[2 * i] = e.p[0]; exP[2 * i + 1] = e.p[1]; }
  tnet = makeNet([DIM + TEMB_N + 2, HID, HID, DIM]); topt = makeAdam(tnet); steps = 0; lossAcc = 0; lossHist = []; tally = {};
  trainSome(250); newAgent(null);
}
function lrAt(s) { return 0.006 * (0.15 + 0.85 * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, s / TRAIN_MAX)))); }
function trainSome(k) {
  for (let i = 0; i < k && steps < TRAIN_MAX; i++) {
    lossAcc += fmTrainStep(tnet, topt, exC, DIM, BS, lrAt(steps), (j) => [exP[2 * j], exP[2 * j + 1]], 2); steps++;
    if (steps % 50 === 0) { lossHist.push(lossAcc / 50); lossAcc = 0; }
  }
}
function genChunks(p, n) {               // ★ いまの位置 p を条件に、n 本のチャンクを生成（係数の空間でノイズ → ODE）
  let x = new Float64Array(DIM * n), cs = new Float64Array(2 * n);
  for (let j = 0; j < x.length; j++) x[j] = randn();
  for (let k = 0; k < n; k++) { cs[2 * k] = p[0]; cs[2 * k + 1] = p[1]; }
  for (let s = 0; s < ODE_STEPS; s++) odeStep((xx, t) => predVel(tnet, xx, n, DIM, t, cs, 2), x, s / ODE_STEPS, 1 / ODE_STEPS, true);
  let out = []; for (let k = 0; k < n; k++) out.push(decodeChunk(x, k * DIM, p)); return out;
}
function newAgent(start) {
  let keep = rngState; seedRng(75090 + runSeed++);
  let p = start || [-1 + 0.3 * rnd(), -0.15 + 0.3 * rnd()]; rngState = keep;
  agent = { p, path: [p.slice()], plan: null, alts: [], left: 0, done: false, hit: false, replans: 0, flips: 0, lastSide: 0, wait: 0 };
}
function execute(ag, k) {                // ★ 後退ホライズン：計画の最初の k 点だけ進む（1 回の呼び出しで 1 点）
  let q = ag.plan.shift(); ag.p = [clampv(q[0], -1.4, 1.4), clampv(q[1], -1.2, 1.2)]; ag.path.push(ag.p.slice()); ag.left--;
  if (Math.hypot(ag.p[0], ag.p[1]) < OB_R) { ag.hit = true; ag.done = true; }
  if (Math.hypot(ag.p[0] - GOAL[0], ag.p[1] - GOAL[1]) < 0.13 || ag.path.length > 90) ag.done = true;
}
function sideOf(plan) { let s = 0; for (let q of plan) if (Math.abs(q[0]) < 0.45) s += q[1]; return s > 0.05 ? 1 : s < -0.05 ? -1 : 0; }
function jerk(path) { let s = 0; for (let i = 1; i + 1 < path.length; i++) for (let a = 0; a < 2; a++) s += (path[i + 1][a] - 2 * path[i][a] + path[i - 1][a]) ** 2; return path.length > 2 ? s / (path.length - 2) : 0; }
function tick() {
  let k = KS[kIdx];
  if (agent.done) { if (++agent.wait > 40) { let T = tally[k] || (tally[k] = { n: 0, hit: 0, jerk: 0, flips: 0 }); T.n++; T.hit += agent.hit ? 1 : 0; T.jerk += jerk(agent.path); T.flips += agent.flips; newAgent(null); } return; }
  if (!agent.plan || agent.left <= 0) {
    let ch = genChunks(agent.p, 1 + NALT); agent.plan = ch[0].slice(); agent.alts = ch.slice(1); agent.left = k; agent.replans++;
    let sd = sideOf(ch[0]); if (sd && agent.lastSide && sd !== agent.lastSide) agent.flips++; if (sd) agent.lastSide = sd;
  }
  execute(agent, k);
}
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }

function draw() {
  paper();
  trainSome(STEPS_PER_FRAME);
  if (frameCount % 3 === 0) tick();
  let k = KS[kIdx];
  hudTitle('軌跡ごと生成する：16 点のチャンクを作り、最初の k 点だけ実行して作り直す', '← → 実行する点の数 k = ' + k + '　スペース 新しいスタート　クリック スタートの位置　R 学習をやり直す　（学習 ' + steps + ' / ' + TRAIN_MAX + ' 回）');
  let S = Math.min(height - 190, width * 0.52), wS = S * 1.25; wv = { ox: 40 + wS / 2, oy: 110 + S / 2, s: S / 2.5 };
  panelBox(40, 110, wS, S);
  noStroke(); fill(60, 56, 70); circle(wx(0), wy(0), 2 * OB_R * wv.s); fill(...MOSS); circle(wx(GOAL[0]), wy(GOAL[1]), 20);
  for (let al of agent.alts) { stroke(INDIGO[0], INDIGO[1], INDIGO[2], 60); strokeWeight(1.5); polyline([agent.p].concat(al).map((q) => [wx(q[0]), wy(q[1])])); }
  if (agent.plan && agent.plan.length) {
    stroke(...INDIGO); strokeWeight(3); polyline([agent.p].concat(agent.plan).map((q) => [wx(q[0]), wy(q[1])]));
    noStroke(); fill(...VERM); for (let i = 0; i < Math.min(agent.left, agent.plan.length); i++) circle(wx(agent.plan[i][0]), wy(agent.plan[i][1]), 8);
  }
  stroke(...INK); strokeWeight(2.5); polyline(agent.path.map((q) => [wx(q[0]), wy(q[1])]));
  noStroke(); fill(...(agent.hit ? BADC : INK)); circle(wx(agent.p[0]), wy(agent.p[1]), 14);
  if (agent.hit) note('ぶつかった！', wx(agent.p[0]) + 12, wy(agent.p[1]) - 10, BADC, 15);
  legend(40, 110 + S + 22, [[INDIGO, 'いまの計画（16 点）・うすい線 = ほかに引けた計画'], [VERM, 'このあと実行する k 点'], [INK, '実際に通った道']]);
  // ---- 右：成績
  let px = 40 + wS + 30, pw = width - px - 30; panelBox(px, 110, pw, 300);
  note('この k での成績（走り終えた回の平均）', px + 14, 136, INK, 14);
  let y = 166;
  for (let kk of KS) {
    let T = tally[kk]; let col = kk === k ? INDIGO : DIMC;
    note('k = ' + kk + (T ? '　' + T.n + ' 回　ぶつかる ' + T.hit + '　迷い ' + fmtN(T.flips / T.n, 1) + '　がたつき ' + fmtN((T.jerk / T.n) * 1000, 2) : '　まだ'), px + 14, y, col, 13); y += 24;
  }
  note('迷い = 計画が上 ↔ 下に切りかわった回数', px + 14, y + 10, DIMC, 12);
  note('がたつき = 道の 2 階差分の 2 乗平均 × 1000', px + 14, y + 30, DIMC, 12);
  note('いま：作り直し ' + agent.replans + ' 回、迷い ' + agent.flips + ' 回', px + 14, y + 58, INK, 13);
  let g = { x: px, y: 460, w: pw, h: Math.max(50, Math.min(130, height - 560)), x0: 0, x1: TRAIN_MAX / 50, y0: 0, y1: 2 };
  if (g.h > 45) { plotAxes(g, '学習（× 50 回）', '速度を当てる損失', [0, 70, 140], [0, 1, 2]); drawCurve(g, lossHist, INDIGO, 2); }
  drawSelfTest();
}
function mousePressed() {
  let x = (mouseX - wv.ox) / wv.s, y = (wv.oy - mouseY) / wv.s;
  if (x > -1.25 && x < 1.25 && Math.abs(y) < 1.2 && Math.hypot(x, y) > OB_R + 0.05) newAgent([x, y]);
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { kIdx = clampv(kIdx + (key === LEFT_ARROW ? -1 : 1), 0, KS.length - 1); newAgent(null); }
  if (key === ' ') newAgent(null);
  if (key === 'r' || key === 'R') rebuild();
  return false;
}

// やってみよう
// 1. スタートを障害物のまっすぐ左（y = 0）にクリックして、k = 1 と k = 8 で「迷い」をくらべよう
// 2. k = 16 にすると、計画を作り直すのは何歩ごと？ ゴールの近くで何が起きる？
// 3. NB を 2 にすると（形が 2 つ）、作れる道はどう変わる？ 6 にすると学習はおそくなる？
// 4. お手本の side（上か下か）を全部 1 にすると、迷いはなくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7520); let c = []; for (let j = 0; j < DIM; j++) c.push(randn());
  let pts = decodeChunk(c, 0, [0, 0]), back = encodeChunk(pts.map((q) => [q[0] / SC, q[1] / SC])), err = 0; for (let j = 0; j < DIM; j++) err = Math.max(err, Math.abs(back[j] - c[j]));
  check('形の重ね合わせ：係数 → 16 点 → 係数 がもとにもどる（1e-9）', err < 1e-9 && pts.length === HZN);
  let worst = 0, bad = 0;
  for (let k = 0; k < 400; k++) {
    let e = makeExample(), dp = decodeChunk(e.c, 0, e.p);
    for (let i = 0; i < HZN; i++) { worst = Math.max(worst, Math.hypot(dp[i][0] - e.pts[i][0], dp[i][1] - e.pts[i][1])); if (Math.hypot(e.pts[i][0], e.pts[i][1]) < OB_R) bad++; }
  }
  check('お手本の 16 点を 8 個の係数で表したときのずれ < 0.08（1 歩 = 0.07）', worst < 0.08);
  check('お手本の軌跡は障害物に入らない（400 本 × 16 点）', bad === 0);
  let ag = { p: [0, 0], path: [[0, 0]], plan: [[0.1, 0], [0.2, 0], [0.3, 0], [0.4, 0]], left: 2, done: false, hit: false };
  execute(ag, 2); execute(ag, 2);
  check('後退ホライズン：k = 2 なら計画の最初の 2 点だけ進み、残りは捨てられるのを待つ', ag.left === 0 && ag.p[0] === 0.2 && ag.path.length === 3 && ag.plan.length === 2);
  let n0 = makeNet([DIM + TEMB_N + 2, 6, 5, DIM]), xx = new Float64Array(DIM * 3), Y = new Float64Array(DIM * 3);
  for (let j = 0; j < xx.length; j++) { xx[j] = randn(); Y[j] = randn(); }
  let X = buildIn(xx, 3, DIM, [0.1, 0.5, 0.9], Float64Array.of(-0.8, 0.1, -0.2, 0.5, 0.3, -0.4), 2), gr = zeroGrads(n0); mseStep(n0, X, Y, 3, gr);
  check('チャンク（8 個の数）+ 条件の入力で、逆伝播の勾配 = 中心差分（相対誤差 < 1e-4）', gradCheck(n0, () => mseLoss(n0, X, Y, 3), gr, 6) < 1e-4);
  let n = 300, ec = new Float64Array(DIM * n), ep = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) { let e = makeExample(); ec.set(e.c, i * DIM); ep[2 * i] = e.p[0]; ep[2 * i + 1] = e.p[1]; }
  let n1 = makeNet([DIM + TEMB_N + 2, 32, 32, DIM]), o1 = makeAdam(n1), ex = new Float64Array(DIM * n), ev = new Float64Array(DIM * n), et = [];
  for (let k = 0; k < n; k++) { let t = rnd(); et.push(t); for (let q = 0; q < DIM; q++) { let z = randn(); ex[DIM * k + q] = (1 - t) * z + t * ec[DIM * k + q]; ev[DIM * k + q] = ec[DIM * k + q] - z; } }
  let EX = buildIn(ex, n, DIM, et, ep, 2), l0 = mseLoss(n1, EX, ev, n);
  for (let k = 0; k < 300; k++) fmTrainStep(n1, o1, ec, DIM, 32, 0.006, (i) => [ep[2 * i], ep[2 * i + 1]], 2);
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
