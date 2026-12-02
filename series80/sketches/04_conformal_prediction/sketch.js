// ============================================
// 04 予測の幅を保証する（コンフォーマル予測）─ 小さな回帰モデル（山を並べた特徴 + リッジ回帰）の予測に「± q」の幅をつける。
// q の決め方：学習に使っていない「校正データ」n 個で、まちがいの大きさ |y − 予測| を並べ、小さい方から ⌈(n + 1)(1 − α)⌉ 番目。
// これだけで、新しいデータが幅に入る割合は平均して 1 − α 以上（データが同じ分布から来るなら、モデルが下手でも成り立つ）
// 右下は、校正データを何度も引き直したときの「実際に入った割合」のばらつき（5000 個の新しいデータで数える）
// 自信のなさを複数のモデルのばらつきで測る方法はシリーズ 64 の 13・シリーズ 76 の 08 へ。ここでは「割合の保証」をつける
// ↑↓ 目標の割合（80 / 90 / 95%）/ ← → 校正データの数 n / N 校正データを引き直す / R 引き直しの記録を消す
// ============================================

const TARGETS = [0.8, 0.9, 0.95];        // ★ 目標の割合 1 − α
const NCALS = [20, 50, 100, 200, 1000];  // ★ 校正データの数 n の候補
const NTRAIN = 100, NTEST = 5000, LAM4 = 1e-3, WID4 = 1;   // ★ 学習データの数、新しいデータの数、リッジの強さ、山の幅
const CEN4 = []; for (let i = 0; i < 10; i++) CEN4.push([(i * 10) / 9]);   // 山の中心（0〜10 に 10 個）
let tIdx = 1, nIdx = 2, calNo = 0, th4 = null, test4 = null, testAbs = null, cal4 = null, sc4 = [], q4 = 0, trials4 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  initModel(); newCal();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fTrue(x) { return 2 * Math.sin(x) + 0.3 * x; }          // 本当の関係（モデルは知らない）
function sigOf(x) { return 0.2 + 0.08 * x; }                      // ノイズの大きさ（右ほど大きい）
function sampleXY(n) { let xs = [], ys = []; for (let i = 0; i < n; i++) { let x = 10 * rnd(); xs.push(x); ys.push(fTrue(x) + sigOf(x) * randn()); } return { xs, ys }; }
function fitModel(d) { return ridgeFit(d.xs.map((x) => rbfFeat([x], CEN4, WID4)), d.ys, LAM4); }
function predOf(th, x) { return dotv(th, rbfFeat([x], CEN4, WID4)); }
function scoresOf(th, d) { return d.xs.map((x, i) => Math.abs(d.ys[i] - predOf(th, x))).sort((a, b) => a - b); }   // まちがいの大きさ（小さい順）
function conformalQ(sorted, a) { let n = sorted.length, k = Math.ceil((n + 1) * (1 - a)); return k > n ? Infinity : sorted[k - 1]; }   // 小さい方から k 番目
function countLE(sorted, q) { let lo = 0, hi = sorted.length; while (lo < hi) { let m = (lo + hi) >> 1; if (sorted[m] <= q) lo = m + 1; else hi = m; } return lo; }   // q 以下の数（2 分探索）
function initModel() {                  // 種 4：学習 100 個 → （自己テスト用の校正 2000 個）→ 新しいデータ 5000 個
  seedRng(4); let tr = sampleXY(NTRAIN); th4 = fitModel(tr); sampleXY(2000); test4 = sampleXY(NTEST); testAbs = scoresOf(th4, test4); trials4 = [];
}
function newCal() { rngPush(1000 + calNo); cal4 = sampleXY(NCALS[nIdx]); rngPop(); sc4 = scoresOf(th4, cal4); q4 = conformalQ(sc4, 1 - TARGETS[tIdx]); }
function coverage(q) { return countLE(testAbs, q) / NTEST; }

function draw() {
  navyBoard();
  hudTitle('予測の幅を保証する（コンフォーマル予測）：校正データのまちがいの大きさから幅を決める', '↑↓ 目標の割合（80 / 90 / 95%）　← → 校正データの数 n　N 校正データを引き直す　R 引き直しの記録を消す');
  let tg = TARGETS[tIdx], n = NCALS[nIdx];
  for (let k = 0; k < 6 && trials4.length < 1500; k++) {   // 1 コマに 6 回ずつ、校正データを引き直して実際の割合を数える
    rngPush(50000 + trials4.length + 7919 * nIdx); let c = sampleXY(n); rngPop();
    trials4.push(coverage(conformalQ(scoresOf(th4, c), 1 - tg)));
  }
  // ---- 左：データと幅
  let g = { x: 70, y: 120, w: 640, h: 400, x0: 0, x1: 10, y0: -4, y1: 8 };
  plotAxes(g, 'x（入力）', 'y（出力）　帯 = 予測 ± q', [0, 2, 4, 6, 8, 10], [-4, 0, 4, 8]);
  let qd = isFinite(q4) ? q4 : 20, top = [], bot = [];
  for (let i = 0; i <= 100; i++) { let x = i / 10, y = predOf(th4, x); top.push([gX(g, x), gY(g, y + qd)]); bot.push([gX(g, x), gY(g, y - qd)]); }
  noStroke(); fill(...GRN, 50); beginShape(); for (let p of top) vertex(p[0], p[1]); for (let i = bot.length - 1; i >= 0; i--) vertex(bot[i][0], bot[i][1]); endShape(CLOSE);
  let inside = 0;
  for (let i = 0; i < 400; i++) {
    let x = test4.xs[i], y = test4.ys[i], ok = Math.abs(y - predOf(th4, x)) <= q4, px = gX(g, x), py = gY(g, y); if (ok) inside++;
    if (ok) { noStroke(); fill(...GRN); circle(px, py, 4); } else { stroke(...AMB); strokeWeight(2); line(px - 4, py - 4, px + 4, py + 4); line(px - 4, py + 4, px + 4, py - 4); }
  }
  let mid = []; for (let i = 0; i <= 100; i++) mid.push(i / 10);
  drawCurve(g, mid.map((x) => predOf(th4, x)), INK, 2, mid);
  legend(g.x + 12, g.y + 18, [[INK, '予測（リッジ回帰）'], [GRN, '帯の中の新しいデータ（緑の点）'], [AMB, '帯の外（黄色の ×）']]);
  note('（新しいデータ 5000 個のうち最初の 400 個を表示）右ほどノイズが大きいので、外に出る点は右に多い', 70, 568, DIMC, 13);
  note('① 学習データ 100 個でモデルを作る', 70, 600, INK, 14);
  note('② 別の校正データ n 個で、まちがいの大きさ |y − 予測| を小さい順に並べる', 70, 624, INK, 14);
  note('③ 小さい方から ⌈(n + 1)(1 − α)⌉ 番目を q にして、予測 ± q を幅にする', 70, 648, INK, 14);
  note('保証：新しいデータが幅に入る確率は 1 − α 以上、1 − α + 1/(n + 1) 未満', 70, 680, AMB, 14);
  note('（データが入れかえても同じ分布から来るなら。モデルの良し悪しには関係ない）', 70, 702, AMB, 13);
  // ---- 右上：校正データのまちがいの大きさのヒストグラム
  let h = { x: 780, y: 130, w: 450, h: 150, x0: 0, x1: 3, y0: 0, y1: 1 }, bins = new Array(30).fill(0);
  for (let s of sc4) bins[Math.min(29, Math.floor(s / 0.1))]++;
  let bm = Math.max(1, ...bins); h.y1 = bm;
  plotAxes(h, '|y − 予測|（まちがいの大きさ）', '校正データ ' + n + ' 個のまちがいの大きさ', [0, 1, 2, 3], [0, bm]);
  noStroke(); for (let i = 0; i < 30; i++) { fill(...((i + 1) * 0.1 <= q4 ? GRN : AMB), 200); rect(gX(h, i * 0.1) + 1, gY(h, bins[i]), h.w / 30 - 2, gY(h, 0) - gY(h, bins[i])); }
  stroke(...INK); strokeWeight(2); let qx = gX(h, Math.min(q4, 3)); line(qx, h.y - 4, qx, h.y + h.h); note('q = ' + fmtN(q4, 3), qx + 6, h.y + 14, INK, 13);
  // ---- 右中：数
  panelBox(780, 330, 450, 150);
  let cov = coverage(q4), k = Math.ceil((n + 1) * (1 - tg));
  note('目標 1 − α = ' + Math.round(tg * 100) + '%　　校正データ n = ' + n + '　（' + (calNo + 1) + ' 回目の引き方）', 796, 358, INK, 15);
  note('q = 小さい方から ' + k + ' 番目 = ' + (isFinite(q4) ? fmtN(q4, 3) : '∞（n が少なすぎる）'), 796, 384, INK, 15);
  note('新しいデータ 5000 個で実際に入った割合 = ' + fmtN(cov * 100, 1) + '%', 796, 412, cov >= tg - 0.02 ? GRN : AMB, 16);
  note('平均の保証：' + fmtN(tg * 100, 1) + '% 以上、' + fmtN((tg + 1 / (n + 1)) * 100, 1) + '% 未満', 796, 440, DIMC, 14);
  note('（1 回ごとの割合は校正データの引き方でぶれる → 下のグラフ）', 796, 464, DIMC, 13);
  // ---- 右下：引き直しのばらつき
  let r = { x: 780, y: 540, w: 450, h: 160, x0: tg - 0.15, x1: Math.min(1, tg + 0.1), y0: 0, y1: 1 }, nb = 25, rb = new Array(nb).fill(0);
  for (let c of trials4) rb[clampv(Math.floor((c - r.x0) / (r.x1 - r.x0) * nb), 0, nb - 1)]++;
  r.y1 = Math.max(1, ...rb);
  plotAxes(r, '実際に入った割合', '校正データを ' + trials4.length + ' 回引き直したときの割合（平均 ' + fmtN(meanOf(trials4) * 100, 1) + '%）', [r.x0, tg, r.x1].map((v) => +v.toFixed(2)), []);
  noStroke(); fill(...SKY, 200); for (let i = 0; i < nb; i++) rect(r.x + i * r.w / nb + 1, gY(r, rb[i]), r.w / nb - 2, gY(r, 0) - gY(r, rb[i]));
  stroke(...AMB); strokeWeight(2); dashLine(gX(r, tg), r.y, gX(r, tg), r.y + r.h, 5, 4);
  stroke(...INK); strokeWeight(2); line(gX(r, meanOf(trials4)), r.y, gX(r, meanOf(trials4)), r.y + r.h);
  note('点線 = 目標、実線 = 平均。n を増やすと、ばらつきがせまくなる', 780, 760, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let old = [tIdx, nIdx];
  if (key === UP_ARROW) tIdx = Math.min(TARGETS.length - 1, tIdx + 1);
  if (key === DOWN_ARROW) tIdx = Math.max(0, tIdx - 1);
  if (key === RIGHT_ARROW) nIdx = Math.min(NCALS.length - 1, nIdx + 1);
  if (key === LEFT_ARROW) nIdx = Math.max(0, nIdx - 1);
  if (key === 'n' || key === 'N') calNo++;
  if (key === 'r' || key === 'R') trials4 = [];
  if (old[0] !== tIdx || old[1] !== nIdx) trials4 = [];
  newCal();
  return false;
}

// やってみよう
// 1. n = 20 で N を何回か押そう。実際の割合はどれくらいぶれる？ n = 1000 ではどう？
// 2. n = 20 で目標を 95% にすると q はどうなる？（⌈21 × 0.95⌉ = 20 番目 = いちばん大きい値）
// 3. 帯の幅はどこでも同じ。右のほうでは外に出やすく、左では広すぎる。場所ごとに幅を変えるにはどうする？
// 4. ★ NTRAIN を 20 にしてモデルを下手にしても、割合の保証はくずれない。かわりに何が変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(4); let tr = sampleXY(NTRAIN), th = fitModel(tr), F = tr.xs.map((x) => rbfFeat([x], CEN4, WID4));
  let gr = ridgeGrad(th, F, tr.ys, LAM4), gmax = Math.max(...gr.map(Math.abs)), scale = Math.max(...tr.ys.map(Math.abs));
  check('リッジ回帰：正規方程式の解で、損失の勾配がほぼ 0（|勾配| < 1e-8 × データの大きさ）', gmax < 1e-8 * scale * NTRAIN);
  let cal = scoresOf(th, sampleXY(2000)), te = scoresOf(th, sampleXY(NTEST)), q = conformalQ(cal, 0.1), k = Math.ceil(2001 * 0.9);
  check('q は小さい方から ⌈(n + 1)(1 − α)⌉ 番目：q 以下の校正データは ' + k + ' 個以上', countLE(cal, q) >= k && countLE(cal, q - 1e-12) < k);
  let cov = countLE(te, q) / NTEST;
  check('目標 90%、校正 2000 個：新しいデータ 5000 個で実際に入った割合が 90 ± 2% 以内（' + fmtN(cov * 100, 1) + '%）', Math.abs(cov - 0.9) <= 0.02);
  let qs = TARGETS.map((t) => conformalQ(cal, 1 - t));
  check('目標の割合を上げると、幅 q は広がる（80% < 90% < 95%）', qs[0] < qs[1] && qs[1] < qs[2]);
  let covs = []; for (let s = 0; s < 300; s++) { rngPush(90000 + s); let c = scoresOf(th, sampleXY(20)); rngPop(); covs.push(countLE(te, conformalQ(c, 0.1)) / NTEST); }
  let m = meanOf(covs);
  check('校正 20 個を 300 回引き直した割合の平均は、保証の範囲 [90%, 90% + 1/21) の ±2% 以内（' + fmtN(m * 100, 1) + '%）', m >= 0.88 && m <= 0.9 + 1 / 21 + 0.02);
  check('n = 20 で 95% を目標にすると、q = いちばん大きいまちがい（⌈21 × 0.95⌉ = 20 番目）', conformalQ(cal.slice(0, 20).sort((a, b) => a - b), 0.05) === Math.max(...cal.slice(0, 20)));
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
// ---- 小さな回帰：ガウス型の山（RBF）を並べた特徴 → リッジ回帰（正規方程式をコレスキー分解で解く）
function rbfFeat(x, centers, w) {       // x と各中心はどちらも数の配列（1 次元なら長さ 1）。先頭は 1（切片）
  let f = [1];
  for (let c of centers) { let d2 = 0; for (let i = 0; i < c.length; i++) d2 += (x[i] - c[i]) ** 2; f.push(Math.exp(-d2 / (2 * w * w))); }
  return f;
}
function cholSolve(A, b) {              // A（対称・正定値）x = b
  let n = b.length, L = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
  }
  let y = new Array(n).fill(0), x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
function ridgeFit(F, y, lam) {          // 損失 ½Σ(θ·f − y)² + ½λ|θ|² を最小にする θ：(FᵀF + λI) θ = Fᵀy
  let m = F[0].length, A = [], b = new Array(m).fill(0);
  for (let i = 0; i < m; i++) A.push(new Array(m).fill(0));
  for (let r = 0; r < F.length; r++) for (let i = 0; i < m; i++) { b[i] += F[r][i] * y[r]; for (let j = 0; j < m; j++) A[i][j] += F[r][i] * F[r][j]; }
  for (let i = 0; i < m; i++) A[i][i] += lam;
  return cholSolve(A, b);
}
function ridgeGrad(th, F, y, lam) {     // その損失の勾配（解では 0 になるはず）
  let g = th.map((v) => lam * v);
  for (let r = 0; r < F.length; r++) { let e = dotv(th, F[r]) - y[r]; for (let i = 0; i < th.length; i++) g[i] += e * F[r][i]; }
  return g;
}
function dotv(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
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
