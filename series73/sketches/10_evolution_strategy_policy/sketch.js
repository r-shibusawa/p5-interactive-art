// ============================================
// 10 並列の試行で方策を学ぶ（進化戦略）─ 線形の方策 u = w·(x, v, θ, ω) で、台車の上の振り子を立てる
// 1 世代：w に雑音 ±σε を足した 32 通りを、32 個の並列の世界で同時に試す → 長く立っていた雑音の方向へ w を動かす
//   w ← w + α/(nσ) Σ F_i ε_i（F_i = 順位で −0.5〜0.5 にそろえた点数）。勾配の式を知らなくても、試行の結果だけで学べる
// D 棒の長さのランダム化 / スペース 止める / ↑↓ 1 コマの世代数 / R やり直し
// 価値関数を使う強化学習（Q 学習・方策勾配・DQN）はシリーズ 63 へ
// ============================================

const N_PAIR = 16, EP_LEN = 400;          // ★ 雑音のペアの数（試行は 2 倍の 32）、1 回の試行の長さ（400 ステップ = 8 秒）
const SIGMA = 1.0, ALPHA = 3.0;           // ★ 雑音の大きさ σ と、学習の歩幅 α
let wt = [0, 0, 0, 0], gen = 0, hist = [], randomize = true, running = true, gpf = 1, show = null, showT = 0, lastF = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(73); wt = [0, 0, 0, 0]; gen = 0; hist = []; lastF = []; newShow(); }
function evalPop(ws, sd, rz) {             // ★ 方策のリスト ws を並列の世界で同時に試す。戻り値 = 立っていた割合（0〜1）
  let n = ws.length, c = cartBatch(n), st = new Uint32Array([sd >>> 0 || 1]), x0 = (rndIn(st, 0) * 2 - 1) * 0.5, th0 = (rndIn(st, 0) * 2 - 1) * 0.15, lens = [];
  for (let p = 0; p < Math.ceil(n / 2); p++) lens.push(rz ? 0.3 + 0.5 * rndIn(st, 0) : 0.5);
  for (let i = 0; i < n; i++) { c.x[i] = x0; c.th[i] = th0; c.len[i] = lens[i >> 1]; }       // ペアの 2 つは同じ世界（くらべやすい）
  let f = new Float64Array(n);
  for (let k = 0; k < EP_LEN; k++) { for (let i = 0; i < n; i++) f[i] = linPolicy(ws[i], c.x[i], c.v[i], c.th[i], c.om[i]); cartStepAll(c, f); }
  return Array.from(c.steps, (s) => s / EP_LEN);
}
function centeredRanks(F) {              // 点数を順位に：いちばん悪い = −0.5、いちばん良い = +0.5（はずれ値に強い）
  let idx = F.map((v, i) => i).sort((a, b) => F[a] - F[b] || a - b), r = new Array(F.length);
  idx.forEach((i, k) => { r[i] = F.length > 1 ? k / (F.length - 1) - 0.5 : 0; });
  return r;
}
function esUpdate(w, eps, F, alpha, sigma) { // ★ 進化戦略の 1 歩：w + α/(nσ) Σ F_i ε_i
  let n = eps.length;
  return w.map((wj, j) => { let s = 0; for (let i = 0; i < n; i++) s += F[i] * eps[i][j]; return clampv(wj + (alpha / (n * sigma)) * s, -100, 100); });
}
function generation() {
  let eps = [];
  for (let p = 0; p < N_PAIR; p++) { let e = [randn(), randn(), randn(), randn()]; eps.push(e, e.map((v) => -v)); }   // ±ε のペア
  let ws = eps.map((e) => wt.map((v, j) => v + SIGMA * e[j])), F = evalPop(ws, gen * 7 + 1, randomize);
  lastF = F; wt = esUpdate(wt, eps, centeredRanks(F), ALPHA, SIGMA); gen++;
  let test = evalPop(new Array(16).fill(wt), 100000 + gen, randomize);   // 今の w を、学習に使っていない 16 の世界でためす
  hist.push([meanOf(F), meanOf(test)]); if (hist.length > 400) hist.shift();
}
function newShow() {                      // 下に動かして見せる 6 つの世界（今の w）
  show = cartBatch(6); let st = new Uint32Array([gen + 5]);
  for (let i = 0; i < 6; i++) { show.x[i] = (rndIn(st, 0) * 2 - 1) * 0.5; show.th[i] = (rndIn(st, 0) * 2 - 1) * 0.15; show.len[i] = randomize ? 0.3 + 0.5 * rndIn(st, 0) : 0.5; }
  showT = 0;
}

function draw() {
  blueprint();
  if (running && gen < 400) for (let k = 0; k < gpf; k++) generation();
  let f = new Float64Array(6); for (let k = 0; k < 2; k++) { for (let i = 0; i < 6; i++) f[i] = linPolicy(wt, show.x[i], show.v[i], show.th[i], show.om[i]); cartStepAll(show, f); }
  if (++showT > 300) newShow();
  hudTitle('進化戦略：32 個の並列の試行から、振り子を立てる方策を学ぶ', 'D 棒の長さのランダム化　スペース 止める　↑↓ 1 コマの世代数　R やり直し');
  // ---- 学習曲線
  let g = { x: 70, y: 120, w: width - 540, h: 230, x0: 0, x1: Math.max(40, gen), y0: 0, y1: 1 };
  plotAxes(g, '世代', '立っていた割合（1 = 8 秒ずっと）', [0, g.x1], [0, 0.5, 1]);
  let off = Math.max(0, gen - hist.length), xsArr = hist.map((h, i) => i + off);
  drawCurve(g, hist.map((h) => h[0]), DIMC, 1.5, xsArr); drawCurve(g, hist.map((h) => h[1]), YEL, 2.5, xsArr);
  legend(g.x + 10, g.y + g.h + 50, [[DIMC, '雑音を足した 32 個の平均'], [YEL, '今の w を新しい 16 の世界で']]);
  // ---- 動かして見せる
  let by = g.y + g.h + 120, bw = (g.w - 20) / 6;
  note('今の方策 w で（' + (randomize ? '棒の長さはばらばら' : '棒の長さ 0.5 m') + '）', g.x, by - 10, INK, 14);
  for (let i = 0; i < 6; i++) {
    let cx = g.x + bw * i + bw / 2, cy = by + 120; stroke(...LINEC); strokeWeight(1); line(cx - bw / 2 + 6, cy + 14, cx + bw / 2 - 6, cy + 14);
    drawCartPole(cx, cy, bw / 3.2, clampv(show.x[i], -1.3, 1.3), show.th[i], show.len[i], show.done[i] ? CORAL : SKY, 2);
    if (show.done[i]) note('倒れた', cx - 20, cy + 40, CORAL, 13);
  }
  // ---- 右のパネル
  let rx = width - 420; panelBox(rx, 110, 390, 420);
  note('世代 ' + gen + '（1 世代 = ' + 2 * N_PAIR + ' 試行 × ' + EP_LEN + ' ステップ）', rx + 16, 138, INK, 15);
  note('方策の重み w', rx + 16, 172, YEL, 14);
  let names = ['位置 x', '速度 v', '角度 θ', '角速度 ω'];
  for (let j = 0; j < 4; j++) {
    let y = 192 + j * 30, v = wt[j], L = clampv(v / 30, -1, 1) * 120;
    note(names[j], rx + 16, y + 14, DIMC, 13); noStroke(); fill(...(v >= 0 ? YEL : CORAL)); rect(rx + 230 + Math.min(0, L), y + 2, Math.abs(L), 16, 3);
    stroke(...LINEC); line(rx + 230, y, rx + 230, y + 20); note(fmtN(v, 2), rx + 110, y + 14, INK, 13);
  }
  note('w ← w + α/(nσ) Σ F_i ε_i', rx + 16, 346, SKY, 15);
  note('σ = ' + SIGMA + '、α = ' + ALPHA + '、n = ' + 2 * N_PAIR + '（±ε のペア）', rx + 16, 372, DIMC, 13);
  note('F_i = 順位にした点数（合計 0）', rx + 16, 396, DIMC, 13);
  note('最後の世代：いちばん長く ' + (lastF.length ? fmtN(Math.max(...lastF), 2) : '—') + '、いちばん短く ' + (lastF.length ? fmtN(Math.min(...lastF), 2) : '—'), rx + 16, 424, DIMC, 13);
  note('ランダム化 ' + (randomize ? 'オン' : 'オフ') + '（D）　1 コマ ' + gpf + ' 世代（↑↓）', rx + 16, 456, randomize ? YEL : DIMC, 13);
  note('勾配は使わない。試行の点数だけで学ぶ', rx + 16, 488, MINT, 13);
  note('点数が「ずっと 0」だと何も学べない（11 へ）', rx + 16, 512, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'd' || key === 'D') { randomize = !randomize; newShow(); }
  if (key === ' ') running = !running;
  if (key === UP_ARROW) gpf = Math.min(4, gpf + 1);
  if (key === DOWN_ARROW) gpf = Math.max(1, gpf - 1);
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 何世代で 8 秒ずっと立てられるようになる？ 学んだ w は 09 の手で決めた w = (1, 2, 25, 4) と似ている？
// 2. SIGMA を 0.1 にすると？ 5 にすると？
// 3. D でランダム化をオフにして学ぶと、短い棒・長い棒の世界で立てられる？
// 4. N_PAIR を 4 にすると、学習曲線はどうなる？（試行が少ないと、方向の見積もりがぶれる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let eps = [[1, 0], [-1, 0], [0, 1], [0, -1]], w0 = [1, 2], sg = 0.1, F = eps.map((e) => -((w0[0] + sg * e[0]) ** 2 + (w0[1] + sg * e[1]) ** 2));
  let w1 = esUpdate(w0, eps, F, 0.5, sg);   // 2 次関数 F(w) = −|w|² なら、手計算で w1 = w0 − α·w0 = (0.5, 1)
  check('2 次関数・決まった雑音：進化戦略の 1 歩 = 手計算のベクトル (0.5, 1)', near(w1[0], 0.5, 1e-12) && near(w1[1], 1, 1e-12));
  let r = centeredRanks([3, 1, 2, 5]);
  check('順位の点数：合計 0、いちばん良い = 0.5、いちばん悪い = −0.5', near(sumOf(r), 0, 1e-12) && r[3] === 0.5 && r[1] === -0.5);
  let a = evalPop([[1, 2, 25, 4], [0, 0, 0, 0]], 9, true), b = evalPop([[1, 2, 25, 4], [0, 0, 0, 0]], 9, true);
  check('同じ種・同じ方策なら同じ結果、手で決めた w は 8 秒立つ、w = 0 はすぐ倒れる', a.join() === b.join() && a[0] === 1 && a[1] < 0.3);
  seedRng(73); wt = [0, 0, 0, 0]; gen = 0; hist = []; let start = meanOf(evalPop(new Array(16).fill(wt), 100000, true));
  for (let k = 0; k < 25; k++) generation();
  check('25 世代で、新しい世界での成績が上がる（+0.3 以上）', hist[hist.length - 1][1] > start + 0.3);
  wt = [0, 0, 0, 0]; gen = 0; hist = []; lastF = [];
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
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
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 台車の上の振り子（倒立振子）を n 個まとめて：型付き配列に「位置・速度・角度・角速度」を並べる
const CART_DT = 0.02, CART_G = 9.8;
function cartBatch(n) {
  return { n, x: new Float64Array(n), v: new Float64Array(n), th: new Float64Array(n), om: new Float64Array(n), mc: new Float64Array(n).fill(1), mp: new Float64Array(n).fill(0.1),
    len: new Float64Array(n).fill(0.5), done: new Uint8Array(n), steps: new Int32Array(n), seed: new Uint32Array(n) };
}
function cartAcc(x, v, th, om, f, mc, mp, len) {   // 運動方程式 → [台車の加速度, 振り子の角加速度]
  let s = Math.sin(th), c = Math.cos(th), tot = mc + mp, tmp = (f + mp * len * om * om * s) / tot;
  let al = (CART_G * s - c * tmp) / (len * (4 / 3 - (mp * c * c) / tot));
  return [tmp - (mp * len * al * c) / tot, al];
}
function cartStepAll(cb, force) {       // ★ 全部の世界を 1 ステップ（倒れた世界は止める）
  for (let i = 0; i < cb.n; i++) {
    if (cb.done[i]) continue;
    let f = clampv(force[i], -10, 10), acc = cartAcc(cb.x[i], cb.v[i], cb.th[i], cb.om[i], f, cb.mc[i], cb.mp[i], cb.len[i]);
    cb.v[i] += CART_DT * acc[0]; cb.x[i] += CART_DT * cb.v[i]; cb.om[i] += CART_DT * acc[1]; cb.th[i] += CART_DT * cb.om[i];
    cb.steps[i]++;
    if (Math.abs(cb.th[i]) > 0.6 || Math.abs(cb.x[i]) > 2.4) cb.done[i] = 1;
  }
}
function cartStep1(s, f) {              // 1 つだけの版（くらべる用）
  let acc = cartAcc(s.x, s.v, s.th, s.om, clampv(f, -10, 10), s.mc, s.mp, s.len);
  s.v += CART_DT * acc[0]; s.x += CART_DT * s.v; s.om += CART_DT * acc[1]; s.th += CART_DT * s.om;
}
function linPolicy(wt, x, v, th, om) { return clampv(wt[0] * x + wt[1] * v + wt[2] * th + wt[3] * om, -10, 10); }   // 線形の方策 u = w·s
function drawCartPole(cx, cy, s, x, th, len, col, wt) {   // 台車と棒を描く（s = 1 m の画素数）
  let px = cx + x * s; stroke(...col); strokeWeight(wt || 2); noFill();
  rect(px - 0.25 * s, cy - 0.12 * s, 0.5 * s, 0.24 * s, 2);
  line(px, cy - 0.12 * s, px + Math.sin(th) * 2 * len * s, cy - 0.12 * s - Math.cos(th) * 2 * len * s);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
