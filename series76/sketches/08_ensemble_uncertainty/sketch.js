// ============================================
// 08 自信のなさを知る ─ 同じデータで 5 つの世界モデルを学ばせ、予測のばらつきを「自信のなさ」として使う
// モデル = 場所 → 「そこで出せる速さの割合」の小さな MLP（隠れ 16）を 5 個。種だけがちがう
// データのある所（白い点の U 字）では 5 個とも同じ答え。データのない所（下のまん中）では、てんでばらばら
// 計画：地図を 24 × 24 マスに分け、「かかる時間」がいちばん短い道をダイクストラ法でさがす。速さ = 平均 − λ × ばらつき（悲観的な見積もり）
// λ = 0 だと知らない近道へ（本当は沼）、λ を上げると知っている道を回る
// ↑↓ λ（ばらつきをどれだけきらうか）/ M 地図：ばらつき ⇔ 平均の速さ / スペース 5 個とも学び直す / R やり直し
// アンサンブルで自信のなさを測るしくみそのものはシリーズ 64 の 13 へ。ここでは、それを計画に使う
// ============================================

const NENS = 5, DT8 = 0.05, NG = 24, LAMBDA_LIST = [0, 2, 4, 8], TRAIN8 = 3000;   // ★ モデルの数・刻み・マスの数・λ の候補・学ぶ回数
const START8 = [-0.8, -0.6], GOAL8 = [0.8, -0.6];
let lamIdx = 2, ens = [], dataX = [], dataY = [], steps8 = 0, bot = null, mapMode = 0, mapBuf = null, route = null, results = [], cellM = null, cellS = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  mapBuf = createImage(NG, NG);
  restart(76);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：下のまん中は沼（速さ 0.15 倍）。データはそこにはない
function inData(x, y) { return y > 0.15 || Math.abs(x) > 0.6; }
function speedAt(x, y) { return (Math.abs(x) < 0.45 && y < 0.05) ? 0.15 : 0.85 + 0.15 * Math.sin(3 * x + 2 * y); }
function makeData(n) { dataX = []; dataY = []; while (dataX.length < n) { let x = rndRange(-1, 1), y = rndRange(-1, 1); if (!inData(x, y)) continue; dataX.push(Float64Array.from([x, y])); dataY.push(Float64Array.from([speedAt(x, y)])); } }
function ensPredict(p) { let v = ens.map((n) => mlpOut(n, Float64Array.from(p))[0]), m = meanOf(v); return { m, sd: Math.sqrt(meanOf(v.map((q) => (q - m) ** 2))) }; }
function ensTrain(k) { for (let n of ens) for (let q = 0; q < k; q++) mlpTrain(n, dataX, dataY, randBatch(dataX.length, 32), 4e-3); steps8 += k; }
function restart(sd) { seedRng(sd); makeData(500); ens = []; for (let i = 0; i < NENS; i++) ens.push(mlpNew([2, 16, 1], 3)); steps8 = 0; results = []; updateCells(); newBot(); }
// ---- マスの中心での予測（平均とばらつき）
function cellXY(i, j) { return [-1 + (2 * i + 1) / NG, -1 + (2 * j + 1) / NG]; }
function updateCells() { cellM = new Float64Array(NG * NG); cellS = new Float64Array(NG * NG); for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { let e = ensPredict(cellXY(i, j)); cellM[j * NG + i] = e.m; cellS[j * NG + i] = e.sd; } }
function cellOf(p) { return [clampv(Math.floor((p[0] + 1) * NG / 2), 0, NG - 1), clampv(Math.floor((p[1] + 1) * NG / 2), 0, NG - 1)]; }
function dijkstra(speed, from, to) {   // ★ ダイクストラ法：8 方向のとなりへ。かかる時間 = 長さ ÷ 2 マスの速さの平均。speed[k] はマス k の見積もりの速さ
  let n = NG * NG, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n), s = from[1] * NG + from[0], g = to[1] * NG + to[0];
  dist[s] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1; for (let k = 0; k < n; k++) if (!done[k] && (u < 0 || dist[k] < dist[u])) u = k;   // まだ決まっていない中でいちばん近いマス（小さいのでそのまま探す）
    if (u < 0 || dist[u] === Infinity) break; done[u] = 1; if (u === g) break;
    let ui = u % NG, uj = Math.floor(u / NG);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; let vi = ui + di, vj = uj + dj; if (vi < 0 || vj < 0 || vi >= NG || vj >= NG) continue;
      let v = vj * NG + vi, w = Math.hypot(di, dj) * (2 / NG) / (0.5 * (speed[u] + speed[v]));
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  let path = []; for (let k = g; k >= 0; k = prev[k]) { path.unshift(cellXY(k % NG, Math.floor(k / NG))); if (k === s) break; }
  return { time: dist[g], path };
}
function pathTime(speed, path) { let t = 0; for (let k = 1; k < path.length; k++) { let a = cellOf(path[k - 1]), b = cellOf(path[k]); t += Math.hypot(b[0] - a[0], b[1] - a[1]) * (2 / NG) / (0.5 * (speed[a[1] * NG + a[0]] + speed[b[1] * NG + b[0]])); } return t; }
function lcbSpeed(lam) { let sp = new Float64Array(NG * NG); for (let k = 0; k < sp.length; k++) sp[k] = Math.max(0.03, cellM[k] - lam * cellS[k]); return sp; }   // 悲観的な速さ（下は 0.03）
function routeUnc(path) { let u = 0; for (let p of path) { let c = cellOf(p); u += cellS[c[1] * NG + c[0]]; } return u / Math.max(1, path.length); }
function newBot() { route = dijkstra(lcbSpeed(LAMBDA_LIST[lamIdx]), cellOf(START8), cellOf(GOAL8)); bot = { p: START8.slice(), t: 0, k: 1, trail: [START8.slice()] }; }
function updateMap() {
  mapBuf.loadPixels();
  for (let k = 0; k < NG * NG; k++) {
    let j = Math.floor(k / NG), q = 4 * ((NG - 1 - j) * NG + (k % NG));   // 画面は上が y の大きい方
    if (mapMode === 0) { let u = clampv(cellS[k] / 0.5, 0, 1); mapBuf.pixels[q] = 14 + 220 * u; mapBuf.pixels[q + 1] = 60 + 70 * u; mapBuf.pixels[q + 2] = 72 - 20 * u; }
    else { let v = clampv(cellM[k], 0, 1.2) / 1.2; mapBuf.pixels[q] = 10 + 40 * v; mapBuf.pixels[q + 1] = 30 + 170 * v; mapBuf.pixels[q + 2] = 40 + 150 * v; }
    mapBuf.pixels[q + 3] = 255;
  }
  mapBuf.updatePixels();
}

function draw() {
  tankBg();
  hudTitle('自信のなさを知る：5 つのモデルの「ばらつき」を不確かさにして、知らない場所を避ける', '↑↓ λ（ばらつきをどれだけきらうか）　M 地図：ばらつき ⇔ 平均の速さ　スペース 5 個とも学び直す　R やり直し');
  if (steps8 < TRAIN8) { ensTrain(6); if (frameCount % 10 === 0) { updateCells(); route = dijkstra(lcbSpeed(LAMBDA_LIST[lamIdx]), cellOf(bot.p), cellOf(GOAL8)); bot.k = 1; } }
  // ---- ロボット：道の点を順にたどる（本物の速さで）
  if (route) {                          // 道が 1 点だけ（もう旗のマス）でも、旗へ向かって進む
    let tg = bot.k < route.path.length ? route.path[bot.k] : GOAL8, d = Math.hypot(tg[0] - bot.p[0], tg[1] - bot.p[1]), stp = DT8 * speedAt(bot.p[0], bot.p[1]);
    if (d <= stp) { bot.p = tg.slice(); bot.k++; } else bot.p = [bot.p[0] + (stp * (tg[0] - bot.p[0])) / d, bot.p[1] + (stp * (tg[1] - bot.p[1])) / d];
    bot.t++; bot.trail.push(bot.p.slice());
    if (bot.k > route.path.length) { results.push([LAMBDA_LIST[lamIdx], bot.t * DT8, steps8 >= TRAIN8]); if (results.length > 10) results.shift(); newBot(); }
  }
  if (frameCount % 15 === 1) updateMap();
  // ---- 地図
  let T = Math.min(560, height - 200), ox = 40, oy = 110, toS = (q) => [ox + (q[0] + 1) * T / 2, oy + (1 - q[1]) * T / 2];
  noSmooth(); image(mapBuf, ox, oy, T, T); smooth();
  let s0 = toS([-0.45, 0.05]), s1 = toS([0.45, -1]); stroke(...CORAL, 180); strokeWeight(2); noFill(); rect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1]);
  for (let n = 0; n < dataX.length; n += 4) { let q = toS(dataX[n]); noStroke(); fill(...INK, 90); circle(q[0], q[1], 3); }
  if (route) { stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([4, 5]); polyline(route.path.map(toS)); drawingContext.setLineDash([]); }
  stroke(...GOLD, 160); strokeWeight(2); polyline(bot.trail.map(toS));
  let gq = toS(GOAL8); noFill(); stroke(...MINT); strokeWeight(3); circle(gq[0], gq[1], 26);
  let b = toS(bot.p); noStroke(); fill(...GOLD); circle(b[0], b[1], 16);
  note(mapMode === 0 ? '地図 = 5 個の予測のばらつき（明るい = 自信がない）（M）' : '地図 = 5 個の平均の速さ（明るい = 速く進めると思う）（M）', ox, oy + T + 24, INK, 13);
  note('白い点 = データ　赤い四角 = 本物の沼（モデルは知らない）　点線 = 計画した道　金 = 進んだ道', ox, oy + T + 46, DIMC, 13);
  // ---- 右
  let rx = ox + T + 50, gw = Math.max(260, width - rx - 40), lam = LAMBDA_LIST[lamIdx];
  panelBox(rx, 110, gw, 260);
  note('λ = ' + lam + '（↑↓）' + (lam === 0 ? '　ばらつきを気にしない（楽観的）' : '　ばらつきをきらう（悲観的）'), rx + 16, 140, lam === 0 ? CORAL : GOLD, 15);
  note('学習 ' + Math.min(steps8, TRAIN8) + ' / ' + TRAIN8 + ' 回（5 個とも）', rx + 16, 166, DIMC, 13);
  if (route) note('計画の見積もり ' + fmtN(route.time, 1) + ' 秒　道のばらつきの平均 ' + fmtN(routeUnc(route.path), 3), rx + 16, 194, INK, 14);
  let pr = ensPredict(bot.p);
  note('いまの場所：速さの予測 ' + fmtN(pr.m, 2) + ' ± ' + fmtN(pr.sd, 2) + '　本物 ' + fmtN(speedAt(bot.p[0], bot.p[1]), 2), rx + 16, 220, INK, 14);
  note('この回 ' + fmtN(bot.t * DT8, 1) + ' 秒', rx + 16, 246, INK, 14);
  note('データのない所の予測は、5 個がそれぞれ勝手に', rx + 16, 280, DIMC, 13);
  note('外へのばした値 → ばらばら。ばらつき = 「知らない」', rx + 16, 300, DIMC, 13);
  note('悲観的な見積もり：速さ = 平均 − λ × ばらつき', rx + 16, 326, DIMC, 13);
  note('知らない所は、楽かもしれないし沼かもしれない', rx + 16, 346, DIMC, 13);
  let g = { x: rx, y: 430, w: gw, h: 150, x0: -0.5, x1: 9.5, y0: 0, y1: 20 };
  plotAxes(g, '回（新しい順に右へ。うすい = 学習の途中）', '旗に着くまでの時間 [秒]（色 = そのときの λ）', [], [0, 10, 20]);
  for (let i = 0; i < results.length; i++) { let [l, tt, fin] = results[i], y = gY(g, tt); noStroke(); fill(...(l === 0 ? CORAL : GOLD), fin ? 255 : 90); rect(gX(g, i) - 8, y, 16, g.y + g.h - y); }
  legend(rx, 620, [[CORAL, 'λ = 0（楽観的）'], [GOLD, 'λ > 0（悲観的）']]);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { lamIdx = clampv(lamIdx + (key === UP_ARROW ? 1 : -1), 0, LAMBDA_LIST.length - 1); newBot(); }
  if (key === 'm' || key === 'M') { mapMode = 1 - mapMode; updateMap(); }
  if (key === ' ') restart(76 + frameCount);
  if (key === 'r' || key === 'R') { lamIdx = 2; mapMode = 0; restart(76); }
  return false;
}

// やってみよう
// 1. λ = 0 と λ = 4 で、計画した道と着くまでの時間をくらべよう
// 1b. スペースで学び直すと、ばらつきの地図と、回り道を始める λ は変わる？
// 2. M で平均の速さの地図にすると、沼のあたりはどう予測されている？
// 3. NENS を 2 にすると、ばらつきの地図はどう変わる？
// 4. データを沼の中にも足すと（inData を変える）、λ = 0 の計画はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('本物：沼の中は 0.15 倍の速さ', near(speedAt(0, -0.5), 0.15, 1e-12) && speedAt(0, 0.5) > 0.7);
  seedRng(81); makeData(200);
  let n1 = mlpNew([2, 5, 1]);
  check('1 つのモデルの逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(n1, dataX.slice(0, 6), dataY.slice(0, 6)) < 1e-4);
  ens = []; for (let i = 0; i < NENS; i++) ens.push(mlpNew([2, 16, 1], 3));
  let l0 = meanOf(ens.map((n) => mlpLoss(n, dataX, dataY)));
  ensTrain(600);
  check('5 個とも 600 回学ぶと、損失の平均が半分より小さくなる', meanOf(ens.map((n) => mlpLoss(n, dataX, dataY))) < 0.5 * l0);
  let sIn = 0, sOut = 0, nIn = 0, nOut = 0;
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { let x = -0.95 + i * 0.1, y = -0.95 + j * 0.1, e = ensPredict([x, y]).sd; if (inData(x, y)) { sIn += e; nIn++; } else { sOut += e; nOut++; } }
  let ratio = (sOut / nOut) / (sIn / nIn);
  check('ばらつき：データのない所の平均 ÷ ある所の平均 > 1.2（' + fmtN(ratio, 1) + '）', ratio > 1.2);
  let e = ensPredict([0.9, 0.9]), v = ens.map((n) => mlpOut(n, Float64Array.from([0.9, 0.9]))[0]);
  check('平均とばらつきの計算 = 5 個の値から手で計算', near(e.m, sumOf(v) / 5, 1e-12) && near(e.sd, Math.sqrt(sumOf(v.map((q) => (q - e.m) ** 2)) / 5), 1e-12));
  let one = new Float64Array(NG * NG).fill(1), d1 = dijkstra(one, [2, 3], [9, 7]);
  check('どこも同じ速さなら、ダイクストラの時間 = 斜め 4 マス + まっすぐ 3 マス（式）', near(d1.time, (4 * Math.SQRT2 + 3) * (2 / NG), 1e-12) && d1.path.length === 8);
  updateCells(); let sp1 = lcbSpeed(1), r0 = dijkstra(lcbSpeed(0), cellOf(START8), cellOf(GOAL8)), r1 = dijkstra(sp1, cellOf(START8), cellOf(GOAL8));
  check('悲観的な見積もりで探した道の時間 ≤ 楽観的な道を同じ見積もりで測った時間（最短であること）', r1.time <= pathTime(sp1, r0.path) + 1e-9);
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
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let j = 0; j < L.nin; j++) { let hj = h[j]; if (hj === 0) continue; for (let i = 0, r = j; i < L.nout; i++, r += L.nin) o[i] += L.W[r] * hj; }   // 0 の入力は飛ばす（画像は 0 が多い）
    for (let i = 0; i < L.nout; i++) { o[i] += L.b[i]; if (li < nl - 1) o[i] = Math.tanh(o[i]); }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy, noParam) {   // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す（noParam なら足し込まない）
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) {
      let gi = g[i], r = i * L.nin; if (gi === 0) continue;
      if (!noParam) { L.gb[i] += gi; for (let j = 0; j < L.nin; j++) if (inp[j] !== 0) L.gW[r + j] += gi * inp[j]; }
      for (let j = 0; j < L.nin; j++) gin[j] += L.W[r + j] * gi;
    }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean Σ (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let fd = fdParam(P, i, () => mlpLoss(net, xs, ys));
    worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
function netParams(net) { let out = []; for (let L of net.layers) out.push([L.W, L.gW], [L.b, L.gb]); return out; }   // [値, 勾配] の組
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
