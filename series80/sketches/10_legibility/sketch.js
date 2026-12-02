// ============================================
// 10 意図が伝わる動き ─ ロボットの腕の先が、近くに並んだ物のどちらかを取りに行く。見ている人には、どちらを取るのかが早くわかってほしい。
// 最短のまっすぐな動きは、途中まで「どちらにも見える」。早めに目標の側へふくらむ動きは、少し遠回りでも、意図が早く伝わる
// 見ている人の推定は 08 と同じ計算（ボルツマン合理性 + ベイズ）。わかりやすさ = 動きの途中での「本当の目標の確率」の重みつき平均（はじめほど重い）
// ふくらみ b を 0.01 刻みで全部ためし、「わかりやすさ − λ ×（長さの増えた割合）」がいちばん大きい b を選ぶ
// 人が見て反応するまでの時間（反応時間）はシリーズ 52 の 09 へ
// ← → 取りに行く物 / 1 2 物の並び / ↑↓ 遠回りの罰 λ / スペース もう一度
// ============================================

const LAYOUTS = [[[0.4, 0.85], [0.6, 0.85]], [[0.28, 0.82], [0.5, 0.9], [0.72, 0.82]]];   // ★ 物の並び
const START10 = [0.5, 0.1], BETA10 = 12, NPT = 60;   // ★ 出発点、見ている人の β、道の点の数
const LAMS = [0, 0.25, 0.5, 1, 2, 100];  // ★ 遠回りの罰 λ の候補
const SPD10 = 0.25;                      // ★ 腕の先の速さ（m/s）
let lay = 0, tg10 = 0, lIdx = 2, plan10 = null, t10 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  replan();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function bezPath(gl, tg, b) {            // 出発点 → 制御点（まん中 + b × 横向き）→ 目標 の 2 次ベジェ曲線を、同じ長さの NPT 区間に並べ直す
  let G = gl[tg], dx = G[0] - START10[0], dy = G[1] - START10[1], L = Math.hypot(dx, dy), n = [-dy / L, dx / L];
  let C = [(START10[0] + G[0]) / 2 + b * n[0], (START10[1] + G[1]) / 2 + b * n[1]], fine = [], acc = [0];
  for (let i = 0; i <= 400; i++) { let s = i / 400; fine.push([(1 - s) * (1 - s) * START10[0] + 2 * s * (1 - s) * C[0] + s * s * G[0], (1 - s) * (1 - s) * START10[1] + 2 * s * (1 - s) * C[1] + s * s * G[1]]); if (i) acc.push(acc[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); }
  let out = [], j = 0, tot = acc[400];
  for (let k = 0; k <= NPT; k++) { let want = (tot * k) / NPT; while (j < 399 && acc[j + 1] < want) j++; let f = (want - acc[j]) / Math.max(1e-12, acc[j + 1] - acc[j]); out.push([fine[j][0] + (fine[j + 1][0] - fine[j][0]) * f, fine[j][1] + (fine[j + 1][1] - fine[j][1]) * f]); }
  return { pts: out, len: tot, C };
}
function observer(gl, pts) { let w = 0; return pts.map((p, k) => { if (k) w += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); return goalPosterior(START10, p, w, gl, BETA10); }); }
function legScore(gl, tg, pts) { let post = observer(gl, pts), s = 0, ws = 0; post.forEach((q, k) => { let w = NPT - k; s += q[tg] * w; ws += w; }); return s / ws; }
function objective(gl, tg, b, lam, len0) { let P = bezPath(gl, tg, b); return legScore(gl, tg, P.pts) - lam * (P.len / len0 - 1); }
function bestB(gl, tg, lam, step) {      // 格子で全部ためす
  let len0 = bezPath(gl, tg, 0).len, best = 0, bv = -Infinity, curve = [];
  for (let i = -Math.round(0.45 / step); i <= Math.round(0.45 / step); i++) { let b = i * step, v = objective(gl, tg, b, lam, len0); curve.push([b, v]); if (v > bv + 1e-15) { bv = v; best = b; } }
  return { b: best, v: bv, curve };
}
function time80(post, tg, len) { for (let k = 0; k < post.length; k++) if (post[k][tg] >= 0.8) return ((k / NPT) * len) / SPD10; return Infinity; }
function replan() {
  let gl = LAYOUTS[lay], opt = bestB(gl, tg10, LAMS[lIdx], 0.01), S0 = bezPath(gl, tg10, 0), L1 = bezPath(gl, tg10, opt.b);
  plan10 = { gl, opt, st: S0, lg: L1, pS: observer(gl, S0.pts), pL: observer(gl, L1.pts) }; t10 = 0;
}

function draw() {
  navyBoard();
  hudTitle('意図が伝わる動き：最短の動きと、目標の側へふくらむ動き', '← → 取りに行く物　1 2 物の並び　↑↓ 遠回りの罰 λ　スペース もう一度');
  t10 += 1 / 60; let P = plan10, tg = tg10;
  let tb = { x: 40, y: 110, s: 540 }, sx = (x) => tb.x + x * tb.s, sy = (y) => tb.y + (1 - y) * tb.s;
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(tb.x, tb.y, tb.s, tb.s, 8);
  P.gl.forEach((g, i) => { noStroke(); fill(...(i === tg ? AMB : DIMC)); rect(sx(g[0]) - 14, sy(g[1]) - 14, 28, 28, 5); note(i === tg ? '取る物' : 'ほかの物', sx(g[0]) - 22, sy(g[1]) - 22, i === tg ? AMB : DIMC, 12); });
  stroke(...SKY); strokeWeight(2); let ps = P.st.pts.map((p) => [sx(p[0]), sy(p[1])]); for (let i = 0; i + 1 < ps.length; i += 2) line(ps[i][0], ps[i][1], ps[i + 1][0], ps[i + 1][1]);
  stroke(...GRN); strokeWeight(3); polyline(P.lg.pts.map((p) => [sx(p[0]), sy(p[1])]));
  let at = (pl, t) => { let k = clampv((t * SPD10 / pl.len) * NPT, 0, NPT), i = Math.min(NPT - 1, Math.floor(k)), f = k - i; return [pl.pts[i][0] + (pl.pts[i + 1][0] - pl.pts[i][0]) * f, pl.pts[i][1] + (pl.pts[i + 1][1] - pl.pts[i][1]) * f, k]; };
  let a = at(P.st, t10), b = at(P.lg, t10);
  noStroke(); fill(...SKY); circle(sx(a[0]), sy(a[1]), 16); fill(...GRN); rect(sx(b[0]) - 8, sy(b[1]) - 8, 16, 16, 3);
  noFill(); stroke(...DIMC); circle(sx(START10[0]), sy(START10[1]), 20);
  legend(tb.x + 10, tb.y + tb.s + 22, [[SKY, '最短（まっすぐ、丸）', true], [GRN, 'わかりやすい動き（ふくらむ、四角）']]);
  note('ふくらみ b = ' + fmtN(P.opt.b, 2) + '　長さ ' + fmtN(P.st.len, 3) + ' → ' + fmtN(P.lg.len, 3) + ' m（' + fmtN((P.lg.len / P.st.len - 1) * 100, 1) + '% 長い）', tb.x + 10, tb.y + tb.s + 72, INK, 14);
  if (t10 > Math.max(P.lg.len, P.st.len) / SPD10 + 1.5) t10 = 0;
  // ---- 右上：見ている人の推定（本当の目標の確率）
  let tmax = (P.lg.len / SPD10) * 1.05, g = { x: 660, y: 130, w: 560, h: 220, x0: 0, x1: tmax, y0: 0, y1: 1 };
  plotAxes(g, '時間（秒）', '見ている人が「取る物」に与える確率', [0, +(tmax / 2).toFixed(1), +tmax.toFixed(1)], [0, 0.5, 0.8, 1]);
  stroke(...DIMC); strokeWeight(1); dashLine(g.x, gY(g, 0.8), g.x + g.w, gY(g, 0.8), 3, 4);
  let curve = (pl, post) => post.map((q, k) => [gX(g, (k / NPT) * pl.len / SPD10), gY(g, q[tg])]);
  stroke(...SKY); strokeWeight(2); let cs = curve(P.st, P.pS); for (let i = 0; i + 1 < cs.length; i += 2) line(cs[i][0], cs[i][1], cs[i + 1][0], cs[i + 1][1]);
  stroke(...GRN); strokeWeight(3); polyline(curve(P.lg, P.pL));
  stroke(...INK); strokeWeight(1); line(gX(g, t10), g.y, gX(g, t10), g.y + g.h);
  let tS = time80(P.pS, tg, P.st.len), tL = time80(P.pL, tg, P.lg.len);
  note('80% を越えるまで：最短 ' + (isFinite(tS) ? fmtN(tS, 2) + ' 秒' : '越えない') + '　わかりやすい動き ' + (isFinite(tL) ? fmtN(tL, 2) + ' 秒' : '越えない'), 660, 392, INK, 15);
  note('わかりやすさ：最短 ' + fmtN(legScore(P.gl, tg, P.st.pts), 3) + '　→　' + fmtN(legScore(P.gl, tg, P.lg.pts), 3), 660, 418, INK, 15);
  // ---- 右下：ふくらみ b ごとの目的の値（格子でためした結果）
  let cv = P.opt.curve, lo = Math.min(...cv.map((c) => c[1])), hi = Math.max(...cv.map((c) => c[1]));
  let g2 = { x: 660, y: 480, w: 560, h: 180, x0: -0.45, x1: 0.45, y0: lo - 0.02, y1: hi + 0.02 };
  plotAxes(g2, 'ふくらみ b（m）', 'わかりやすさ − λ ×（長さの増えた割合）　λ = ' + LAMS[lIdx], [-0.4, 0, 0.4], []);
  drawCurve(g2, cv.map((c) => c[1]), AMB, 2, cv.map((c) => c[0]));
  noStroke(); fill(...GRN); circle(gX(g2, P.opt.b), gY(g2, P.opt.v), 12); fill(...SKY); circle(gX(g2, 0), gY(g2, cv[Math.floor(cv.length / 2)][1]), 10);
  note('緑 = いちばんよい b、青 = まっすぐ（b = 0）', 660, 720, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let n = LAYOUTS[lay].length;
  if (key === RIGHT_ARROW) tg10 = (tg10 + 1) % n;
  if (key === LEFT_ARROW) tg10 = (tg10 + n - 1) % n;
  if (key === '1' || key === '2') { lay = +key - 1; tg10 = 0; }
  if (key === UP_ARROW) lIdx = Math.min(LAMS.length - 1, lIdx + 1);
  if (key === DOWN_ARROW) lIdx = Math.max(0, lIdx - 1);
  replan();
  return false;
}

// やってみよう
// 1. λ = 0（遠回りしても罰なし）にすると、ふくらみはどこまで大きくなる？ それは見ていて自然？
// 2. 2（3 つの並び）でまん中の物を取るとき、ふくらみはどうなる？ なぜ？
// 3. 自分が見ている人になって、色を見ずに動きだけで当ててみよう。何秒でわかる？
// 4. 人のそばで働くロボットで、わかりやすい動きが特に大事な場面を 3 つ考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let gl = LAYOUTS[0], len0 = bezPath(gl, 0, 0).len;
  let lens = []; for (let i = -45; i <= 45; i++) lens.push(bezPath(gl, 0, i / 100).len);
  check('まっすぐ（b = 0）がいちばん短い（ためした 91 通りの中で）', lens.every((l) => l >= len0 - 1e-12));
  let opt = bestB(gl, 0, 0.5, 0.01), fine = bestB(gl, 0, 0.5, 0.002);
  check('わかりやすさ：選んだ動き ≥ まっすぐの動き', legScore(gl, 0, bezPath(gl, 0, opt.b).pts) >= legScore(gl, 0, bezPath(gl, 0, 0).pts));
  check('0.01 刻みの最適と、0.002 刻みの最適は近い（b の差 0.01 以内、値の差 1e-3 以内）', Math.abs(opt.b - fine.b) <= 0.01 + 1e-12 && fine.v - opt.v < 1e-3);
  let C = bezPath(gl, 0, opt.b).C;
  check('左の物を取るとき、ふくらみは右の物から離れる向き（左）', C[0] < (START10[0] + gl[0][0]) / 2);
  let post = observer(gl, bezPath(gl, 0, opt.b).pts);
  check('見ている人の確率はどの時刻も合計 1、着いたときには取る物が 50% を越える', post.every((q) => near(sumOf(q), 1, 1e-12)) && post[NPT][0] > 0.5);
  check('遠回りの罰が大きい（λ = 100）と、まっすぐ（b = 0）が選ばれる', bestB(gl, 0, 100, 0.01).b === 0);
  let pS = observer(gl, bezPath(gl, 0, 0).pts), Lb = bezPath(gl, 0, opt.b).len;
  check('80% を越えるまでの時間：わかりやすい動きのほうが早い（遠回りしても）', time80(post, 0, Lb) < time80(pS, 0, len0));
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
