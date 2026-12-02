// ============================================
// 08 どこへ行くつもり？ ─ 机の上に 4 つの物。人の手の動きの「途中」から、どれを取ろうとしているかを確率で当てる（ベイズ推定）。
// 仮定：人は「だいたい合理的」＝ 短い道を選びやすい（ボルツマン合理性）。目標 g の尤度 ∝ exp(−β·(進んだ長さ + 今から g まで − 出発点から g まで))
// まっすぐ g へ向かえば、かっこの中は 0（むだがない）。ほかの目標から見ると「遠回り」に見えるので確率が下がる。β が大きいほど、人をきっちり合理的とみなす
// 毎コマ「前の確率 × そのコマの尤度」で更新しても同じ答え（HMM のフィルタの考え方。シリーズ 70 の 02 へ）
// マウスを机の上で動かす 手の動き（手前の丸から始まる）/ スペース 自動の手（次の目標へ）/ ↑↓ β / R 手を出発点へ
// ============================================

const GOALS8 = [[0.12, 0.55], [0.35, 0.88], [0.88, 0.42], [0.72, 0.9]];   // ★ 4 つの物の位置（机は横 1 m × 縦 1 m）
const GNAME = ['コップ', 'ボトル', 'スマホ', '本'];
function gcol(g) { return [SKY, AMB, GRN, LILAC][g]; }   // 目標ごとの色（道具の色は下で決めるので、関数にしておく）
const BETAS = [2, 5, 10, 20, 40];        // ★ β の候補（1/m）
const START8 = [0.5, 0.1];               // 手の出発点
const HSPD8 = 0.35;                      // ★ 自動の手の速さ（m/s）
let bIdx = 2, hand = null, walked8 = 0, path8 = [], post8 = [], postHist = [], autoG = 0, auto8 = true, lastMouse = [-1, -1], wait8 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetHand();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetHand() { wait8 = 0; hand = START8.slice(); walked8 = 0; path8 = [START8.slice()]; postHist = []; post8 = goalPosterior(START8, hand, 0, GOALS8, BETAS[bIdx]); }
function autoPath(g, s) {                // 自動の手：少しふくらむ道（まっすぐではない人らしい動き）。s = 0〜1
  let G = GOALS8[g], m = [(START8[0] + G[0]) / 2 + 0.06 * (G[1] - START8[1]), (START8[1] + G[1]) / 2 - 0.06 * (G[0] - START8[0])];
  return [(1 - s) * (1 - s) * START8[0] + 2 * s * (1 - s) * m[0] + s * s * G[0], (1 - s) * (1 - s) * START8[1] + 2 * s * (1 - s) * m[1] + s * s * G[1]];
}
function moveHand(p) {
  let d = Math.hypot(p[0] - hand[0], p[1] - hand[1]); if (d < 1e-6) return;
  walked8 += d; hand = [p[0], p[1]]; path8.push(hand.slice()); if (path8.length > 2000) path8.shift();
  post8 = goalPosterior(START8, hand, walked8, GOALS8, BETAS[bIdx]); postHist.push(post8.slice()); if (postHist.length > 600) postHist.shift();
}

function draw() {
  navyBoard();
  hudTitle('どこへ行くつもり？：手の動きの途中から、目標をベイズ推定で当てる', 'マウスを机の上で動かす 手の動き　スペース 自動の手（次の目標へ）　↑↓ β（人をどれだけ合理的とみなすか）　R 手を出発点へ');
  let tb = { x: 40, y: 110, s: 560 }, sx = (x) => tb.x + x * tb.s, sy = (y) => tb.y + (1 - y) * tb.s;
  let inside = mouseX > tb.x && mouseX < tb.x + tb.s && mouseY > tb.y && mouseY < tb.y + tb.s, mv = mouseX !== lastMouse[0] || mouseY !== lastMouse[1];
  if (inside && mv && frameCount > 30) { if (auto8) { auto8 = false; resetHand(); } moveHand([clampv((mouseX - tb.x) / tb.s, 0, 1), clampv(1 - (mouseY - tb.y) / tb.s, 0, 1)]); }
  lastMouse = [mouseX, mouseY];
  if (auto8) {                            // 自動の手：目標まで行ったら 1 秒止まって、次の目標へ
    let L = 0; for (let i = 1; i <= 40; i++) L += Math.hypot(autoPath(autoG, i / 40)[0] - autoPath(autoG, (i - 1) / 40)[0], autoPath(autoG, i / 40)[1] - autoPath(autoG, (i - 1) / 40)[1]);
    let s = clampv((walked8 + HSPD8 / 60) / L, 0, 1); if (walked8 < L - 1e-9) moveHand(autoPath(autoG, s)); else if (++wait8 > 60) { autoG = (autoG + 1) % 4; resetHand(); }
  }
  // ---- 机
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(tb.x, tb.y, tb.s, tb.s, 8);
  for (let g = 0; g < 4; g++) {
    let [x, y] = GOALS8[g], r = 18 + 40 * post8[g];
    noStroke(); fill(...gcol(g), 60); circle(sx(x), sy(y), r * 2);
    fill(...gcol(g)); rect(sx(x) - 14, sy(y) - 14, 28, 28, 6); note(String(g + 1) + ' ' + GNAME[g], sx(x) - 22, sy(y) - 22, gcol(g), 13);
  }
  noFill(); stroke(...DIMC); strokeWeight(1); circle(sx(START8[0]), sy(START8[1]), 22);
  stroke(...INK); strokeWeight(2); polyline(path8.map((p) => [sx(p[0]), sy(p[1])]));
  noStroke(); fill(...INK); circle(sx(hand[0]), sy(hand[1]), 16);
  let best = argMax(post8); stroke(...gcol(best), 160); strokeWeight(2); dashLine(sx(hand[0]), sy(hand[1]), sx(GOALS8[best][0]), sy(GOALS8[best][1]), 6, 6);
  note(auto8 ? '自動の手 → ' + (autoG + 1) + ' ' + GNAME[autoG] + ' を取りに行く（マウスを動かすと手動）' : '手動：マウスで手を動かす（R で出発点へ）', tb.x, tb.y + tb.s + 24, DIMC, 13);
  note('物のまわりの円の大きさ = 確率。点線 = いまいちばん確からしい目標', tb.x, tb.y + tb.s + 46, DIMC, 13);
  // ---- 右：確率の棒と、時間の変化
  let rx = 660; note('いまの確率（β = ' + BETAS[bIdx] + '）', rx, 130, INK, 16);
  for (let g = 0; g < 4; g++) {
    let y = 150 + g * 44; noStroke(); fill(...PANEL); rect(rx + 90, y, 420, 30, 4); fill(...gcol(g)); rect(rx + 90, y, 420 * post8[g], 30, 4);
    note((g + 1) + ' ' + GNAME[g], rx, y + 21, gcol(g), 15); note(fmtN(post8[g] * 100, 1) + '%', rx + 520, y + 21, INK, 15);
  }
  note('合計 = ' + fmtN(sumOf(post8) * 100, 6) + '%', rx + 90, 346, DIMC, 13);
  let g = { x: rx + 40, y: 400, w: 520, h: 220, x0: 0, x1: Math.max(60, postHist.length), y0: 0, y1: 1 };
  plotAxes(g, '時間（コマ）', '確率の変化（線の模様でも区別）', [], [0, 0.5, 1]);
  for (let k = 0; k < 4; k++) {
    let pts = postHist.map((p, i) => [gX(g, i), gY(g, p[k])]); stroke(...gcol(k)); strokeWeight(2);
    if (k === 0) polyline(pts); else for (let i = 0; i + 1 < pts.length; i += k + 1) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  note('進んだ長さ ' + fmtN(walked8, 3) + ' m。まっすぐ g へ向かうと、g の「むだ」は 0 のまま', rx, 670, INK, 14);
  note('β が小さい → 人の動きはいい加減とみなし、確率はゆっくり動く', rx, 694, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { auto8 = true; autoG = (autoG + 1) % 4; resetHand(); }
  if (key === UP_ARROW) bIdx = Math.min(BETAS.length - 1, bIdx + 1);
  if (key === DOWN_ARROW) bIdx = Math.max(0, bIdx - 1);
  if (key === 'r' || key === 'R') resetHand();
  if (key === UP_ARROW || key === DOWN_ARROW) post8 = goalPosterior(START8, hand, walked8, GOALS8, BETAS[bIdx]);
  return false;
}

// やってみよう
// 1. 手をまっすぐ「本」へ動かそう。確率が 90% を越えるのは、道のりのどのあたり？
// 2. わざと遠回りして、途中で目標を変えよう。確率はどれくらい速く入れかわる？
// 3. β を 2 と 40 でくらべよう。人の動きにノイズが多いときはどちらがよい？
// 4. コップとボトルのように、出発点から見て同じ方向にある物は、なぜ見分けにくい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b = 10, p0 = goalPosterior(START8, START8, 0, GOALS8, b);
  check('出発点では、どの目標も同じ確率（1/4）', p0.every((v) => near(v, 0.25, 1e-12)));
  let sumOk = true, monoOk = true, endOk = true, incOk = true;
  for (let g = 0; g < 4; g++) {          // 出発点から目標 g へまっすぐ 50 歩
    let prev = 0, walked = 0, cur = START8.slice(), inc = [0.25, 0.25, 0.25, 0.25], post = null;
    for (let k = 1; k <= 50; k++) {
      let nx = [START8[0] + (GOALS8[g][0] - START8[0]) * k / 50, START8[1] + (GOALS8[g][1] - START8[1]) * k / 50], st = Math.hypot(nx[0] - cur[0], nx[1] - cur[1]);
      inc = inc.map((q, j) => q * Math.exp(-b * (st + Math.hypot(nx[0] - GOALS8[j][0], nx[1] - GOALS8[j][1]) - Math.hypot(cur[0] - GOALS8[j][0], cur[1] - GOALS8[j][1]))));   // 1 歩ずつの更新
      let si = sumOf(inc); inc = inc.map((q) => q / si);
      walked += st; cur = nx; post = goalPosterior(START8, cur, walked, GOALS8, b);
      if (!near(sumOf(post), 1, 1e-12)) sumOk = false;
      if (post[g] < prev - 1e-12) monoOk = false; prev = post[g];
      if (post.some((q, j) => !near(q, inc[j], 1e-9))) incOk = false;
    }
    if (argMax(post) !== g || post[g] < 0.5) endOk = false;
  }
  check('確率の合計はいつも 1（1e-12）', sumOk);
  check('まっすぐ目標へ向かうと、その目標の確率は下がらない（4 つの目標とも、50 歩）', monoOk);
  check('着いたときには、本当の目標がいちばん確からしく、50% を越える', endOk);
  check('「1 歩ずつ前の確率 × 尤度」で更新した答え = まとめて計算した答え（1e-9）', incOk);
  let mid = (bb) => { let G = GOALS8[3], c = [(START8[0] + G[0]) / 2, (START8[1] + G[1]) / 2]; return goalPosterior(START8, c, Math.hypot(c[0] - START8[0], c[1] - START8[1]), GOALS8, bb)[3]; };
  check('β が大きいほど、途中での確率がはっきりする（本へ向かう道のまん中で β = 2 < 10 < 40）', mid(2) < mid(10) && mid(10) < mid(40));
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 人の目標の推定：人は「だいたい合理的」（短い道を選びやすい）と仮定する（ボルツマン合理性）
// P(ここまでの動き | 目標 g) ∝ exp(−β·(ここまで進んだ長さ + 今の場所から g まで)) / exp(−β·(出発点から g まで))
// → ベイズの定理で、目標ごとの確率（事前確率 × 上の尤度、合計 1）
function goalPosterior(start, cur, walked, gl, betaR, prior) {
  let z = gl.map((g, i) => -betaR * (walked + Math.hypot(cur[0] - g[0], cur[1] - g[1]) - Math.hypot(start[0] - g[0], start[1] - g[1])) + Math.log(prior ? Math.max(prior[i], 1e-300) : 1));
  let m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sumOf(e);
  return e.map((v) => v / s);
}
function pathLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
