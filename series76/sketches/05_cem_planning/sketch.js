// ============================================
// 05 候補を賢く絞る ─ 交差エントロピー法（CEM）で計画する。円盤を押して、穴（さんご色の輪）に入れる
// CEM：候補をばらまく → 良かった上位（エリート）の平均と広がりを測る → そのまわりにまたばらまく、を 4 回。前の回のエリートも残す
// 左 = CEM、右 = ランダムシューティング（04 と同じ）。2 つとも同じ場面・同じ「ためす回数」。どちらが早く穴に入れられる？
// ここでは本物の式の中で計画する（学んだモデルで計画するのは 04・06）
// ↑↓ 1 歩あたりのためす回数 / スペース 新しい場面 / R 最初から
// ============================================

const DT5 = 0.05, PUSH_V = 1.6, ROLL = 0.92, R_PUSH = 0.08, R_PUCK = 0.1, R_HOLE = 0.11;   // ★ 刻み・押す棒の速さ・円盤の転がり（1 歩で速さ × 0.92）・半径
const HOR5 = 16, CEM_ITERS = 4, ELITE_FRAC = 0.2, BUDGET_LIST = [32, 64, 128, 256];       // ★ 先読み・CEM のくり返し・エリートの割合・ためす回数
let budIdx = 1, sceneSeed = 1, holeP = [0.55, 0.45], runs = [], lastIters = [], wins = [0, 0], waitT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newScene(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物の世界：s = [棒の x, y, 円盤の x, y, vx, vy]。a = 棒を動かす向き（−1〜1）
function pushStep(s, a) {
  let px = clampv(s[0] + DT5 * PUSH_V * clampv(a[0], -1, 1), -1, 1), py = clampv(s[1] + DT5 * PUSH_V * clampv(a[1], -1, 1), -1, 1);
  let qx = s[2] + DT5 * s[4], qy = s[3] + DT5 * s[5], vx = s[4] * ROLL, vy = s[5] * ROLL;
  let dx = qx - px, dy = qy - py, d = Math.hypot(dx, dy), md = R_PUSH + R_PUCK;
  if (d < md && d > 1e-9) {               // 重なったら：円盤を押し出し、棒の速さのうち押す向きの分を円盤に渡す
    let nx = dx / d, ny = dy / d, rel = (px - s[0]) / DT5 * nx + (py - s[1]) / DT5 * ny - (vx * nx + vy * ny);
    qx = px + nx * md; qy = py + ny * md; if (rel > 0) { vx += rel * nx; vy += rel * ny; }
  }
  if (qx < -1 + R_PUCK || qx > 1 - R_PUCK) { qx = clampv(qx, -1 + R_PUCK, 1 - R_PUCK); vx = -0.5 * vx; }
  if (qy < -1 + R_PUCK || qy > 1 - R_PUCK) { qy = clampv(qy, -1 + R_PUCK, 1 - R_PUCK); vy = -0.5 * vy; }
  return [px, py, qx, qy, clampv(vx, -4, 4), clampv(vy, -4, 4)];
}
function inHole(s) { return Math.hypot(s[2] - holeP[0], s[3] - holeP[1]) < R_HOLE; }
function seqCost(s0, seq) {             // ★ 費用：円盤と穴の距離 + 棒と円盤の距離（近づかないと押せない）の少し
  let s = s0, c = 0;
  for (let t = 0; t < seq.length; t++) { s = pushStep(s, seq[t]); let dh = Math.hypot(s[2] - holeP[0], s[3] - holeP[1]); c += dh + 0.2 * Math.max(0, Math.hypot(s[0] - s[2], s[1] - s[3]) - 0.18); if (dh < R_HOLE) break; }   // 入ったら、そこから先の費用は 0（早く入るほど安い）
  return c;
}
function randSeq() { let q = []; for (let t = 0; t < HOR5; t++) q.push([rndRange(-1, 1), rndRange(-1, 1)]); return q; }
function shootPlan(s0, budget) { let best = null, bc = Infinity; for (let k = 0; k < budget; k++) { let q = randSeq(), c = seqCost(s0, q); if (c < bc) { bc = c; best = q; } } return { seq: best, c: bc }; }
function cemPlan(s0, budget, warm, iters) { // ★ CEM：平均 mu と広がり sd のまわりにばらまき、上位で mu, sd を作り直す（エリートは次の回にも残す）
  let per = Math.max(4, Math.floor(budget / iters)), ne = Math.max(2, Math.round(per * ELITE_FRAC)), mu = [], sd = [], elites = [], hist = [];
  for (let t = 0; t < HOR5; t++) { let w = warm && warm[t + 1] ? warm[t + 1] : [0, 0]; mu.push([w[0], w[1]]); sd.push([0.7, 0.7]); }   // 前のコマの計画を 1 歩ずらして出発点に
  for (let it = 0; it < iters; it++) {
    let pop = elites.slice();
    for (let k = 0; k < per; k++) { let q = []; for (let t = 0; t < HOR5; t++) q.push([clampv(mu[t][0] + sd[t][0] * randn(), -1, 1), clampv(mu[t][1] + sd[t][1] * randn(), -1, 1)]); pop.push({ seq: q, c: seqCost(s0, q) }); }
    pop.sort((a, b) => a.c - b.c); elites = pop.slice(0, ne);
    hist.push({ all: pop.map((p) => p.c), eliteMean: meanOf(elites.map((e) => e.c)) });
    for (let t = 0; t < HOR5; t++) for (let j = 0; j < 2; j++) {
      let m = meanOf(elites.map((e) => e.seq[t][j])), v = meanOf(elites.map((e) => (e.seq[t][j] - m) ** 2));
      mu[t][j] = m; sd[t][j] = Math.max(0.05, Math.sqrt(v));
    }
  }
  return { seq: elites[0].seq, c: elites[0].c, hist };
}
function newScene(sd) {
  sceneSeed = sd; seedRng(sd * 977);
  let q = [rndRange(-0.5, 0), rndRange(-0.5, 0.5)], a = rndRange(-1.2, 1.2), s = [clampv(q[0] + 0.6 * Math.cos(a), -0.9, 0.9), clampv(q[1] + 0.6 * Math.sin(a), -0.9, 0.9), q[0], q[1], 0, 0];   // 棒は円盤の右側（穴の側）にいることが多い → 回りこむ必要がある
  holeP = [rndRange(0.45, 0.8), rndRange(-0.7, 0.7)];
  runs = [0, 1].map(() => ({ s: s.slice(), plan: null, t: 0, done: -1, trail: [] })); waitT = 0;
}

function draw() {
  tankBg();
  hudTitle('候補を賢く絞る：交差エントロピー法（CEM）で、円盤を押して穴に入れる', '↑↓ 1 歩あたりのためす回数　スペース 新しい場面　R 最初から　（左 = CEM、右 = ランダムシューティング。同じ場面・同じ回数）');
  let budget = BUDGET_LIST[budIdx];
  for (let i = 0; i < 2; i++) {             // 1 コマに 1 歩ずつ。計画し直して、最初の 1 歩だけ実行
    let r = runs[i]; if (r.done >= 0 || r.t >= 300) continue;
    let p = i === 0 ? cemPlan(r.s, budget, r.plan, CEM_ITERS) : shootPlan(r.s, budget);
    if (i === 0 && p.c > 0.05) lastIters = p.hist;   // 入る直前の、費用がほぼ 0 のコマはグラフにしない
    r.plan = p.seq; r.s = pushStep(r.s, p.seq[0]); r.t++; r.trail.push([r.s[2], r.s[3]]);
    if (inHole(r.s)) { r.done = r.t; wins[i]++; }
  }
  if (runs.every((r) => r.done >= 0 || r.t >= 300)) { if (++waitT > 90) newScene(sceneSeed + 1); }
  let T = Math.min(380, (width - 520) / 2), y0 = 130;
  for (let i = 0; i < 2; i++) drawTable(runs[i], 40 + i * (T + 40), y0, T, i === 0 ? 'CEM（' + CEM_ITERS + ' 回しぼる）' : 'ランダムシューティング', i === 0 ? GOLD : AQUA);
  // ---- 右：CEM の 4 回の中身
  let rx = 40 + 2 * (T + 40) + 20, gw = Math.max(220, width - rx - 40), g = { x: rx + 30, y: y0 + 10, w: gw - 30, h: 260, x0: -0.5, x1: CEM_ITERS - 0.5, y0: 0, y1: 1 };
  let hi = lastIters.length ? Math.max(0.5, Math.ceil(Math.max(...lastIters[0].all) * 2) / 2) : 1; g.y0 = 0; g.y1 = hi;
  plotAxes(g, 'CEM の何回目', 'ためした未来の費用（いまのコマ）', [0, 1, 2, 3], [0, hi / 2, hi]);
  for (let it = 0; it < lastIters.length; it++) for (let c of lastIters[it].all) { noStroke(); fill(...AQUA, 90); circle(gX(g, it) + (Math.abs(c * 997) % 1) * 30 - 15, gY(g, c), 5); }
  stroke(...GOLD); strokeWeight(3); polyline(lastIters.map((h, it) => [gX(g, it), gY(g, h.eliteMean)]));
  for (let it = 0; it < lastIters.length; it++) { noStroke(); fill(...GOLD); circle(gX(g, it), gY(g, lastIters[it].eliteMean), 9); }
  note('点 = 1 つの候補、金 = エリート（上位 ' + Math.round(ELITE_FRAC * 100) + '%）の費用の平均', rx, y0 + 330, INK, 13);
  note('エリートを残すので、金の線は下がるか同じ', rx, y0 + 350, DIMC, 13);
  panelBox(rx, y0 + 380, gw, 170);
  note('1 歩あたり ' + budget + ' 回ためす（↑↓）', rx + 16, y0 + 408, INK, 15);
  note('入れた回数：CEM ' + wins[0] + '　ランダム ' + wins[1], rx + 16, y0 + 436, INK, 15);
  note('ためす未来は ' + HOR5 + ' 歩 × 2 方向 = ' + 2 * HOR5 + ' 個の数の並び。', rx + 16, y0 + 466, DIMC, 13);
  note('数が多いと、ランダムに引くだけでは', rx + 16, y0 + 486, DIMC, 13);
  note('良い並びにめったに当たらない', rx + 16, y0 + 506, DIMC, 13);
  note('CEM は前のコマの計画も出発点に使う', rx + 16, y0 + 530, DIMC, 13);
  drawSelfTest();
}
function drawTable(r, x, y, T, ttl, col) {
  let toS = (a, b) => [x + (a + 1) * T / 2, y + (1 - b) * T / 2];
  noStroke(); fill(...PANEL); rect(x, y, T, T, 6);
  let h = toS(holeP[0], holeP[1]); fill(4, 20, 26); circle(h[0], h[1], R_HOLE * T); noFill(); stroke(...CORAL); strokeWeight(3); circle(h[0], h[1], R_HOLE * T);
  stroke(...col, 120); strokeWeight(2); polyline(r.trail.map((q) => toS(q[0], q[1])));
  if (r.plan && r.done < 0) { let s = r.s, pts = [toS(s[0], s[1])]; for (let a of r.plan) { s = pushStep(s, a); pts.push(toS(s[0], s[1])); } stroke(...INK, 110); strokeWeight(1); polyline(pts); }
  let q = toS(r.s[2], r.s[3]), p = toS(r.s[0], r.s[1]);
  noStroke(); fill(...(r.done >= 0 ? MINT : INK)); circle(q[0], q[1], 2 * R_PUCK * T / 2); fill(...col); circle(p[0], p[1], 2 * R_PUSH * T / 2);
  note(ttl, x, y - 12, col, 15);
  note(r.done >= 0 ? '入った！ ' + r.done + ' 歩' : r.t >= 300 ? '時間切れ（300 歩）' : r.t + ' 歩目', x, y + T + 24, r.done >= 0 ? MINT : INK, 14);
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { budIdx = clampv(budIdx + (key === UP_ARROW ? 1 : -1), 0, BUDGET_LIST.length - 1); newScene(sceneSeed); }
  if (key === ' ') newScene(sceneSeed + 1);
  if (key === 'r' || key === 'R') { budIdx = 1; wins = [0, 0]; newScene(1); }
  return false;
}

// やってみよう
// 1. ためす回数を 32 にすると、ランダムシューティングはどうなる？ CEM は？
// 2. CEM_ITERS を 1 にすると（しぼらない）、ランダムシューティングとくらべてどう？
// 3. 右のグラフで、1 回目から 4 回目へ、点の広がりはどう変わる？
// 4. 費用の 0.2（棒と円盤の距離）を 0 にすると、棒は円盤に近づける？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = [0, 0, 0.5, 0, 0, 0], s1 = pushStep(s, [-1, 0]);
  check('離れていく棒は円盤を動かさない', s1[2] === 0.5 && s1[4] === 0);
  let s2 = pushStep([0, 0, 0.17, 0, 0, 0], [1, 0]);
  check('ぶつかると円盤は押す向きに動き出し、重ならない位置に出る', s2[4] > 0 && Math.hypot(s2[2] - s2[0], s2[3] - s2[1]) >= R_PUSH + R_PUCK - 1e-12);
  let s3 = pushStep([0, 0, 0.5, 0, 1, 0], [0, 0]);
  check('転がりで速さは 1 歩ごとに × ' + ROLL, near(s3[4], ROLL, 1e-12));
  holeP = [0.55, 0.45]; seedRng(51); let s0 = [-0.6, 0.2, -0.2, 0.1, 0, 0], p = cemPlan(s0, 128, null, 4);
  check('CEM：エリートの費用の平均は、回を重ねても増えない', p.hist.every((h, i) => i === 0 || h.eliteMean <= p.hist[i - 1].eliteMean + 1e-12));
  check('CEM：最後のエリート 1 位の費用 ≤ 1 回目のエリートの平均', p.c <= p.hist[0].eliteMean);
  seedRng(52); let a = shootPlan(s0, 64); seedRng(52); let b = shootPlan(s0, 64);
  check('同じ種なら、ランダムシューティングも同じ計画（くり返せる）', a.c === b.c && a.seq[0][0] === b.seq[0][0]);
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
