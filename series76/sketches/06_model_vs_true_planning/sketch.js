// ============================================
// 06 モデルが間違っていると ─ 世界モデルの「穴」を、計画はわざと突いてしまう
// ロボット（金）は左から右の旗へ。間に「ぬかるみ」（ほとんど進めない帯）がある。上にすき間がある
// 学んだモデル（場所ごとの「進める速さ」の地図。データのない所は「ふつうに進める」と思う）は、左側を動いたデータしか知らない
// → ぬかるみを知らないので「まっすぐ行ける」と予測する（ありえない近道）。計画はそこへ吸いこまれる
// 本物で動いた記録も学ぶ（L）と、ぬかるみで止まった経験から地図が直り、すき間を通る計画に変わる（20 歩で 2 cm も進まなければ、その回は失敗）
// T 計画のモデル：学んだ地図 ⇔ 本物の式 / L 本物の経験も学ぶ ON ⇔ OFF / スペース モデルを最初の状態（左側だけ）に戻す / R やり直し
// ============================================

const DT6 = 0.05, SPEED6 = 1.0, MUD = 0.04, NC6 = 96, H6 = 30;   // ★ 刻み・速さ [m/s]・ぬかるみで出せる速さの割合・候補の数・先読み
const START6 = [-0.75, 0], GOAL6 = [0.75, 0], EP_MAX = 160;      // ★ スタート・旗・1 回の最大歩数
const NB = 16, SIG6 = 0.08, LR6 = 1.5;                            // ★ 地図のこぶの数（16 × 16）・こぶの幅・学ぶ速さ
let useTrue = false, learnReal = true, wts = null, dataX = [], dataY = [], bot = null, epi = { n: 0, ok: 0 }, results = [], heat = null, heatImg = null, lastPred = [], trainN = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  heatImg = createImage(24, 24);
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：ぬかるみの帯（x が −0.06〜0.12、y が 0.35 より下）では速さが MUD 倍
function inMud(x, y) { return x > -0.06 && x < 0.12 && y < 0.35; }
function speedAt(x, y) { return inMud(x, y) ? MUD : 1; }
function trueStep(p, a) { let n = Math.hypot(a[0], a[1]), k = n > 1 ? 1 / n : 1, f = speedAt(p[0], p[1]); return [clampv(p[0] + DT6 * SPEED6 * f * a[0] * k, -1, 1), clampv(p[1] + DT6 * SPEED6 * f * a[1] * k, -1, 1)]; }
// ---- 学んだモデル：場所 (x, y) → 「そこで出せる速さの割合」f(p) = 1 + Σ w_k φ_k(p)。φ_k = 16 × 16 個の山形のこぶ（ガウス）
// データのない所は w = 0 のまま → f = 1（「ふつうに進める」と思いこむ）。次の位置 = 位置 + dt・速さ・f・行動
function bumpsAt(p) { let out = [], i0 = Math.round((p[0] + 1) * (NB - 1) / 2), j0 = Math.round((p[1] + 1) * (NB - 1) / 2);
  for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) { if (i < 0 || j < 0 || i >= NB || j >= NB) continue; let cx = -1 + (2 * i) / (NB - 1), cy = -1 + (2 * j) / (NB - 1), d2 = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; out.push([j * NB + i, Math.exp(-d2 / (2 * SIG6 * SIG6))]); }
  return out; }
function fModel(p) { let f = 1; for (let [k, v] of bumpsAt(p)) f += wts[k] * v; return f; }
function fLoss(xs, ys) { let s = 0; for (let n = 0; n < xs.length; n++) s += 0.5 * (fModel(xs[n]) - ys[n][0]) ** 2; return xs.length ? s / xs.length : 0; }
function fGrad(xs, ys, idx) { let g = new Float64Array(NB * NB); for (let n of idx) { let e = fModel(xs[n]) - ys[n][0]; for (let [k, v] of bumpsAt(xs[n])) g[k] += e * v / idx.length; } return g; }   // ★ 損失の w についての勾配（手で微分）
function unitA(a) { let n = Math.hypot(a[0], a[1]), k = n > 1 ? 1 / n : 1; return [a[0] * k, a[1] * k]; }
function modelStep(p, a) { let f = fModel(p), u = unitA(a); return [clampv(p[0] + DT6 * SPEED6 * f * u[0], -1, 1), clampv(p[1] + DT6 * SPEED6 * f * u[1], -1, 1)]; }
function addData(p, a, p2) {            // 進んだ量を行動の向きに投影して、速さの割合 f の答えにする
  let u = unitA(a), n2 = u[0] * u[0] + u[1] * u[1]; if (n2 < 0.04) return;
  dataX.push(Float64Array.from(p)); dataY.push(Float64Array.from([((p2[0] - p[0]) * u[0] + (p2[1] - p[1]) * u[1]) / (DT6 * SPEED6 * n2)]));
}
function leftData(n) {                  // 最初のデータ：左側（x < −0.25）でばらばらに動いた記録だけ
  dataX = []; dataY = [];
  for (let k = 0; k < n; k++) { let p = [rndRange(-1, -0.25), rndRange(-1, 1)], h = rndRange(0, 2 * Math.PI), a = [Math.cos(h), Math.sin(h)]; addData(p, a, trueStep(p, a)); }
}
// ---- 計画：候補 = 「向き h1 で k 歩、そのあと向き h2 を速さ v2 で」。モデルの中で走らせ、旗との距離の合計が小さいものをえらぶ
function candSeq(h) { let q = []; for (let t = 0; t < H6; t++) q.push(t < h[2] ? [Math.cos(h[0]), Math.sin(h[0])] : [h[3] * Math.cos(h[1]), h[3] * Math.sin(h[1])]); return q; }
function seqCost(stepFn, p0, seq, keep) {   // ★ 費用 = 旗との距離の平均 + 3 × 最後の距離
  let p = p0, c = 0, path = keep ? [p0] : null;
  for (let a of seq) { p = stepFn(p, a); c += Math.hypot(p[0] - GOAL6[0], p[1] - GOAL6[1]) / seq.length; if (keep) path.push(p); }
  return { c: c + 3 * Math.hypot(p[0] - GOAL6[0], p[1] - GOAL6[1]), path };
}
function planBest(stepFn, p0, prev) {   // prev = 前の歩でえらんだ候補（1 歩進めて、候補の 1 つに入れる）
  let best = null;
  for (let n = 0; n < NC6; n++) {
    let h = n === 0 && prev ? [prev.h[0], prev.h[1], Math.max(1, prev.h[2] - 1), prev.h[3]] : [rndRange(-Math.PI, Math.PI), rndRange(-Math.PI, Math.PI), 1 + rndInt(H6 - 1), rnd()];
    let seq = candSeq(h), r = seqCost(stepFn, p0, seq, false); if (!best || r.c < best.c) best = { seq, c: r.c, h };
  }
  return best;
}
function freshModel() { wts = new Float64Array(NB * NB); leftData(600); for (let k = 0; k < 200; k++) trainOnce(); }
function restart() { seedRng(76); freshModel(); trainN = 0; newEpisode(); results = []; epi = { n: 0, ok: 0 }; }
function trainOnce() { let g = fGrad(dataX, dataY, randBatch(dataX.length, 32)); for (let k = 0; k < g.length; k++) wts[k] = 0.999 * wts[k] - LR6 * g[k]; trainN++; }   // 勾配降下（少しずつ 0 に戻す力つき）
function newEpisode() { bot = { p: START6.slice(), t: 0, trail: [START6.slice()], prev: null }; }
function computeHeat() {                // モデルが思う「速さの割合 f」の地図（24 × 24）
  heat = new Float64Array(576);
  for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { let x = -1 + (i + 0.5) / 12, y = 1 - (j + 0.5) / 12; heat[j * 24 + i] = clampv(fModel([x, y]), 0, 1.2); }
}

function draw() {
  tankBg();
  hudTitle('モデルが間違っていると：計画は、モデルの「穴」（知らない場所）を近道だと思いこむ', 'T 計画のモデル：学んだ地図 ⇔ 本物の式　L 本物の経験も学ぶ ON ⇔ OFF　スペース モデルを左側だけの状態に戻す　R やり直し');
  for (let k = 0; k < 6; k++) trainOnce();
  // ---- 1 歩：計画して最初の 1 歩だけ本物で
  let stepFn = useTrue ? trueStep : modelStep, plan = planBest(stepFn, bot.p, bot.prev); bot.prev = plan;
  lastPred = seqCost(stepFn, bot.p, plan.seq, true).path;
  let p2 = trueStep(bot.p, plan.seq[0]); if (learnReal && !useTrue) { addData(bot.p, plan.seq[0], p2); if (dataX.length > 5000) { dataX.splice(600, 1); dataY.splice(600, 1); } }   // 古い経験から捨てる（最初の 600 個は残す）
  bot.p = p2; bot.t++; bot.trail.push(p2);
  let reached = Math.hypot(p2[0] - GOAL6[0], p2[1] - GOAL6[1]) < 0.08;
  let stuck = bot.t > 20 && Math.hypot(p2[0] - bot.trail[bot.t - 20][0], p2[1] - bot.trail[bot.t - 20][1]) < 0.02;   // 20 歩で 2 cm も進まない = 動けなくなった
  if (reached || stuck || bot.t >= EP_MAX) { epi.n++; if (reached) epi.ok++; results.push(reached ? bot.t : -1); if (results.length > 24) results.shift(); newEpisode(); }
  if (frameCount % 20 === 1) computeHeat();
  // ---- 地図
  let T = Math.min(560, height - 180), ox = 40, oy = 110, toS = (q) => [ox + (q[0] + 1) * T / 2, oy + (1 - q[1]) * T / 2];
  heatImg.loadPixels();
  for (let k = 0; k < 576; k++) { let v = clampv(heat[k], 0, 1); heatImg.pixels[4 * k] = 12 + 40 * v; heatImg.pixels[4 * k + 1] = 40 + 60 * v; heatImg.pixels[4 * k + 2] = 50 + 50 * v; heatImg.pixels[4 * k + 3] = 255; }
  heatImg.updatePixels(); noSmooth(); image(heatImg, ox, oy, T, T); smooth();
  let m0 = toS([-0.06, 0.35]), m1 = toS([0.12, -1]); noFill(); stroke(...CORAL); strokeWeight(2); rect(m0[0], m0[1], m1[0] - m0[0], m1[1] - m0[1]);
  noStroke(); fill(...CORAL, 60); rect(m0[0], m0[1], m1[0] - m0[0], m1[1] - m0[1]);
  let lx = toS([-0.25, 1]); stroke(...DIMC, 120); strokeWeight(1); line(lx[0], oy, lx[0], oy + T);
  stroke(...GOLD, 110); strokeWeight(2); polyline(bot.trail.map(toS));
  stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); polyline(lastPred.map(toS)); drawingContext.setLineDash([]);
  let f = toS(GOAL6); stroke(...INK); strokeWeight(2); line(f[0], f[1], f[0], f[1] - 30); noStroke(); fill(...MINT); triangle(f[0], f[1] - 30, f[0] + 20, f[1] - 24, f[0], f[1] - 18);
  let b = toS(bot.p); fill(...GOLD); circle(b[0], b[1], 18);
  note('赤い帯 = 本物のぬかるみ（すき間は上）　点線 = 計画が予測した道　金 = 本当に進んだ道', ox, oy + T + 24, INK, 13);
  note('背景の明るさ = モデルが思う速さの割合 f（暗い = 進めないと思っている）　縦線より左 = 最初のデータの範囲', ox, oy + T + 46, DIMC, 13);
  // ---- 右のパネル
  let rx = ox + T + 50, gw = Math.max(260, width - rx - 40);
  panelBox(rx, 110, gw, 250);
  note('計画のモデル：' + (useTrue ? '本物の式（T）' : '学んだ地図（T）'), rx + 16, 140, useTrue ? INK : GOLD, 16);
  note('本物の経験も学ぶ：' + (learnReal ? 'ON' : 'OFF') + '（L）　データ ' + dataX.length + ' 個', rx + 16, 168, INK, 14);
  note('この回 ' + bot.t + ' / ' + EP_MAX + ' 歩　これまで ' + epi.ok + ' / ' + epi.n + ' 回成功', rx + 16, 196, INK, 14);
  let predEnd = lastPred[lastPred.length - 1];
  note('計画が予測した ' + H6 + ' 歩後の旗との距離 ' + fmtN(Math.hypot(predEnd[0] - GOAL6[0], predEnd[1] - GOAL6[1]), 2) + ' m', rx + 16, 226, DIMC, 13);
  note('同じ行動を本物でやると ' + fmtN(trueEndDist(bot.p, plan.seq), 2) + ' m', rx + 16, 246, DIMC, 13);
  note('予測 ≪ 本物 なら、計画はモデルの穴を突いている', rx + 16, 274, CORAL, 13);
  note('計画は「モデルの中でいちばん良い道」をさがすので、', rx + 16, 302, DIMC, 13);
  note('モデルがまちがえて楽だと思う所へ吸いこまれる', rx + 16, 322, DIMC, 13);
  let g = { x: rx, y: 420, w: gw, h: 150, x0: -0.5, x1: 23.5, y0: 0, y1: EP_MAX };
  plotAxes(g, '回（新しい順に右へ）', '旗に着くまでの歩数（赤 = 着かなかった）', [], [0, 80, 160]);
  for (let i = 0; i < results.length; i++) { let v = results[i], x = gX(g, i); noStroke(); fill(...(v < 0 ? CORAL : MINT)); let y = gY(g, v < 0 ? EP_MAX : v); rect(x - 5, y, 10, g.y + g.h - y); }
  drawSelfTest();
}
function trueEndDist(p0, seq) { let p = p0; for (let a of seq) p = trueStep(p, a); return Math.hypot(p[0] - GOAL6[0], p[1] - GOAL6[1]); }
function keyPressed() {
  if (key === 't' || key === 'T') { useTrue = !useTrue; newEpisode(); }
  if (key === 'l' || key === 'L') learnReal = !learnReal;
  if (key === ' ') { seedRng(76 + frameCount); freshModel(); newEpisode(); }
  if (key === 'r' || key === 'R') { useTrue = false; learnReal = true; restart(); }
  return false;
}

// やってみよう
// 1. L を OFF にして学んだ地図で計画すると、ロボットはどこで止まる？ 点線（予測）と金（本物）をくらべよう
// 2. L を ON にすると、何回目くらいからすき間を通るようになる？ 背景の地図はどう変わる？
// 3. T で本物の式にすると、最初から成功する？
// 4. MUD を 0.5 にすると（ぬかるみが浅い）、まっすぐ行くのもありになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let q = trueStep([0, 0], [1, 0]);
  check('本物：ぬかるみの中では MUD 倍しか進まない', near(q[0], DT6 * SPEED6 * MUD, 1e-12) && near(trueStep([-0.5, 0], [1, 0])[0], -0.5 + DT6 * SPEED6, 1e-12));
  seedRng(61); let p = START6.slice();
  let pv = null; for (let n = 0; n < 50; n++) { pv = planBest(trueStep, p, pv); p = trueStep(p, pv.seq[0]); }
  check('本物の式で計画：50 歩以内に旗から 0.1 m 以内（すき間を通る）', Math.hypot(p[0] - GOAL6[0], p[1] - GOAL6[1]) < 0.1);
  let kw = wts, kx = dataX, ky = dataY;
  seedRng(62); wts = new Float64Array(NB * NB); for (let k = 0; k < wts.length; k++) wts[k] = 0.3 * randn();
  let xs = [], ys = []; for (let n = 0; n < 8; n++) { let p0 = [rndRange(-0.3, 0.3), rndRange(-0.5, 0.5)]; xs.push(p0); ys.push([speedAt(p0[0], p0[1])]); }
  let g = fGrad(xs, ys, [0, 1, 2, 3, 4, 5, 6, 7]), worst = 0;
  for (let n = 0; n < 4; n++) { let k = bumpsAt(xs[n])[0][0], fd = fdParam(wts, k, () => fLoss(xs, ys)); worst = Math.max(worst, Math.abs(fd - g[k]) / Math.max(1e-6, Math.abs(fd) + Math.abs(g[k]))); }
  check('地図のモデルの勾配（手で微分）= 中心差分（相対 1e-4）', worst < 1e-4);
  seedRng(63); wts = new Float64Array(NB * NB); dataX = []; dataY = [];
  for (let n = 0; n < 400; n++) { let p0 = [rndRange(-1, 1), rndRange(-1, 1)], h = rndRange(0, 2 * Math.PI), a = [Math.cos(h), Math.sin(h)]; addData(p0, a, trueStep(p0, a)); }
  let l0 = fLoss(dataX, dataY); for (let k = 0; k < 300; k++) trainOnce();
  check('ぬかるみを含むデータで 300 回学ぶと、損失が半分より小さくなる', fLoss(dataX, dataY) < 0.5 * l0);
  seedRng(64); wts = new Float64Array(NB * NB); leftData(300); for (let k = 0; k < 200; k++) trainOnce();
  let mv = modelStep([0.03, -0.3], [1, 0])[0] - 0.03, tv = trueStep([0.03, -0.3], [1, 0])[0] - 0.03;
  check('左側だけで学んだモデルは、ぬかるみの中でも本物の 5 倍以上進めると思いこむ（モデルの穴）', mv > 5 * tv);
  let plan = planBest(modelStep, START6, null), pe = seqCost(modelStep, START6, plan.seq, false).c, te = seqCost(trueStep, START6, plan.seq, false).c;
  check('そのモデルの計画：予測した費用 < 同じ行動の本物の費用（穴を突く）', pe < te);
  wts = kw; dataX = kx; dataY = ky;
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
