// ============================================
// 13 たくさんのロボットから学ぶ ─ 100 台のロボットが毎日 20 回ずつ仕事をする。状況は 6 種類で、出会う回数も失敗しやすさもちがう。
// 毎日の終わりに失敗を集め、「どの状況のデータを集め直すか」を決めて、データを 100 回分足す（↑↓ で変えられる）。データが増えた状況は失敗しにくくなる（だんだん効きが小さくなる）
// くらべる 3 つの決め方：① 均等に ② 出会った回数に比例（ふつうに記録するとこうなる）③ 失敗の減り方の見積もりが大きい状況から（10 回分ずつ）
// 失敗しやすさ p_k(n) = p_min + (p0_k − p_min) × n0 / (n0 + n)（n = 足したデータの数）。グラフは「ロボット全体の失敗率 = Σ 出会う割合 × 失敗しやすさ」
// スペース 一時停止 / ↑↓ 1 日に足すデータの数 / 1 2 3 棒グラフで見る決め方 / R 最初から
// ============================================

const SIT = ['明るい床', '暗い通路', 'ぬれた床', '棚の前', '透明な物', '段差'];   // 状況の種類
const FREQ = [0.4, 0.2, 0.15, 0.12, 0.08, 0.05];   // ★ 出会う割合（合計 1）
const P0 = [0.03, 0.04, 0.35, 0.05, 0.4, 0.06];     // ★ はじめの失敗しやすさ
const PMIN = 0.02, N0 = 50, NBOT = 100, NEP = 20;  // ★ 下限、効きの大きさ、台数、1 台の 1 日の仕事
const BUDGETS = [50, 100, 200, 400];               // ★ 1 日に足すデータの数の候補
const DAYS = 15, NAMES13 = ['① 均等', '② 出会った回数に比例', '③ 失敗の減り方の見積もりから'];
let bI = 1, show13 = 2, paused13 = false, fleet13 = null, day13 = 0, tick13 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pFail(k, n) { return PMIN + (P0[k] - PMIN) * N0 / (N0 + n); }
function fleetRate(ns) { let r = 0; for (let k = 0; k < 6; k++) r += FREQ[k] * pFail(k, ns[k]); return r; }   // 全体の失敗率（期待値）
function sampleSit() { let u = rnd(), c = 0; for (let k = 0; k < 6; k++) { c += FREQ[k]; if (u < c) return k; } return 5; }
function runDay(ns) {                     // 100 台 × 20 回：状況ごとの出会った数と失敗の数
  let met = [0, 0, 0, 0, 0, 0], fail = [0, 0, 0, 0, 0, 0];
  for (let r = 0; r < NBOT * NEP; r++) { let k = sampleSit(); met[k]++; if (rnd() < pFail(k, ns[k])) fail[k]++; }
  return { met, fail };
}
function allocate(st, obs, ns, budget) {  // 足すデータを状況に分ける
  let add = [0, 0, 0, 0, 0, 0];
  if (st === 0) for (let k = 0; k < 6; k++) add[k] = budget / 6;
  else if (st === 1) { let s = sumOf(obs.met); for (let k = 0; k < 6; k++) add[k] = (budget * obs.met[k]) / Math.max(1, s); }
  else for (let c = 0; c < budget / 10; c++) {   // 10 回分ずつ、見積もった「全体の失敗の減り」がいちばん大きい状況へ
    let best = 0, bv = -Infinity;
    for (let k = 0; k < 6; k++) { let ph = (obs.fail[k] + 1) / (obs.met[k] + 2), pm = Math.max(PMIN + 1e-6, ph), n = ns[k] + add[k], gain = (obs.met[k] / (NBOT * NEP)) * ((pm - PMIN) * (1 - (N0 + n) / (N0 + n + 10))); if (gain > bv) { bv = gain; best = k; } }
    add[best] += 10;
  }
  return add;
}
function reset13() {
  fleet13 = [0, 1, 2].map(() => ({ ns: [0, 0, 0, 0, 0, 0], rates: [], last: null, add: [0, 0, 0, 0, 0, 0] }));
  for (let f of fleet13) f.rates.push(fleetRate(f.ns)); day13 = 0; tick13 = 0;
}
function dayStep() {                      // 3 つの決め方を、同じ乱数の列でくらべる
  for (let s = 0; s < 3; s++) { let f = fleet13[s]; rngPush(13000 + day13); f.last = runDay(f.ns); rngPop(); f.add = allocate(s, f.last, f.ns, BUDGETS[bI]); for (let k = 0; k < 6; k++) f.ns[k] += f.add[k]; f.rates.push(fleetRate(f.ns)); }
  day13++;
}

function draw() {
  navyBoard();
  hudTitle('たくさんのロボットから学ぶ：失敗を集めて、どのデータを集め直すか決める', 'スペース 一時停止　↑↓ 1 日に足すデータの数　1 2 3 棒グラフで見る決め方　R 最初から');
  if (!paused13 && day13 < DAYS && ++tick13 % 40 === 0) dayStep();
  let g = { x: 80, y: 130, w: 600, h: 300, x0: 0, x1: DAYS, y0: 0, y1: 0.12 };
  plotAxes(g, '日（データを足した回数）', 'ロボット全体の失敗率（期待値）', [0, 5, 10, 15], [0, 0.03, 0.06, 0.09, 0.12]);
  let cols = [DIMC, SKY, GRN];
  for (let s = 0; s < 3; s++) {
    let pts = fleet13[s].rates.map((r, d) => [gX(g, d), gY(g, r)]); stroke(...cols[s]); strokeWeight(s === show13 ? 3 : 2);
    if (s === 0) for (let i = 0; i + 1 < pts.length; i++) dashLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 5, 4); else polyline(pts);
    noStroke(); fill(...cols[s]); for (let p of pts) if (s === 2) rect(p[0] - 3, p[1] - 3, 6, 6); else circle(p[0], p[1], 6);
  }
  legend(g.x + 330, g.y + 22, [[DIMC, NAMES13[0], true], [SKY, NAMES13[1] + '（丸）'], [GRN, NAMES13[2] + '（四角）']]);
  fleet13.forEach((f, s) => note(NAMES13[s] + '：' + fmtN(f.rates[0] * 100, 2) + '% → ' + fmtN(f.rates[f.rates.length - 1] * 100, 2) + '%', 80, 500 + s * 24, cols[s], 14));
  note(day13 + ' 日め　1 日に足すデータ ' + BUDGETS[bI] + ' 回分' + (paused13 ? '（一時停止中）' : ''), 80, 590, INK, 14);
  // ---- 右：状況ごとの、昨日の失敗と、足したデータ
  let f = fleet13[show13], bx = 760, by = 130;
  note(NAMES13[show13] + ' の、昨日の様子', bx, by, cols[show13], 16);
  let mxF = Math.max(1, ...(f.last ? f.last.fail : [1])), mxA = Math.max(1, ...f.add);
  for (let k = 0; k < 6; k++) {
    let y = by + 30 + k * 72;
    note(SIT[k] + '（出会う ' + Math.round(FREQ[k] * 100) + '%）', bx, y + 14, INK, 14);
    let fl = f.last ? f.last.fail[k] : 0, mt = f.last ? f.last.met[k] : 0;
    noStroke(); fill(...CORAL, 200); rect(bx + 170, y, 200 * fl / mxF, 16, 3); note('失敗 ' + fl + ' / ' + mt, bx + 380, y + 13, CORAL, 12);
    fill(...GRN, 200); rect(bx + 170, y + 22, 200 * f.add[k] / mxA, 16, 3); note('+' + Math.round(f.add[k]) + '（計 ' + Math.round(f.ns[k]) + '）', bx + 380, y + 35, GRN, 12);
    note('いまの失敗しやすさ ' + fmtN(pFail(k, f.ns[k]) * 100, 1) + '%', bx + 170, y + 56, DIMC, 11);
  }
  note('赤 = 昨日の失敗の数、緑 = 足したデータ', bx, by + 470, DIMC, 13);
  note('失敗が多いのに出会いにくい状況は、ふつうに記録するとデータが集まらない', 80, 640, DIMC, 13);
  note('「失敗を集めて優先する」と、同じデータの量で全体の失敗率が早く下がる', 80, 664, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') paused13 = !paused13;
  if (['1', '2', '3'].includes(key)) show13 = +key - 1;
  let ob = bI;
  if (key === UP_ARROW) bI = Math.min(BUDGETS.length - 1, bI + 1);
  if (key === DOWN_ARROW) bI = Math.max(0, bI - 1);
  if (key === 'r' || key === 'R' || ob !== bI) reset13();
  return false;
}

// やってみよう
// 1. 3 つの決め方で、15 日後の失敗率をくらべよう。① と ② はどちらがよい？ なぜ？
// 2. ③ はどの状況にデータを集める？ 「透明な物」は出会う割合 8% なのに、なぜ選ばれる？
// 3. 1 日に足すデータを 50 と 400 でくらべると、差は大きくなる？ 小さくなる？
// 4. 本物では、失敗の記録には「人が止めた」「途中であきらめた」などいろいろある。どう集めるとよいだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('出会う割合の合計は 1', near(sumOf(FREQ), 1, 1e-12));
  let ok = true, rs = [];
  for (let s = 0; s < 3; s++) { let ns = [0, 0, 0, 0, 0, 0], prev = fleetRate(ns); for (let d = 0; d < 10; d++) { rngPush(13000 + d); let obs = runDay(ns); rngPop(); let add = allocate(s, obs, ns, 100); for (let k = 0; k < 6; k++) ns[k] += add[k]; let r = fleetRate(ns); if (r > prev + 1e-15) ok = false; prev = r; } rs.push(prev); }
  check('どの決め方でも、データを足すたびに全体の失敗率は下がる（上がらない）（3 × 10 日）', ok);
  check('10 日後：③ 失敗の見積もりから ≤ ① 均等、③ ≤ ② 出会った回数に比例', rs[2] <= rs[0] && rs[2] <= rs[1]);
  rngPush(1313); let obs = runDay([0, 0, 0, 0, 0, 0]); rngPop();
  check('1 日の記録：出会った数の合計 = 100 台 × 20 回、失敗の数 ≤ 出会った数', sumOf(obs.met) === NBOT * NEP && obs.fail.every((v, k) => v <= obs.met[k]));
  let gain = (ns, add) => fleetRate(ns) - fleetRate(ns.map((n, k) => n + add[k]));   // 本当の失敗率で、10 回分 × 4 つを分ける：1 つずつ選ぶ方法 = 全部ためす方法
  let ns0 = [0, 0, 0, 0, 0, 0], greedy = [0, 0, 0, 0, 0, 0];
  for (let c = 0; c < 4; c++) { let best = 0, bv = -Infinity; for (let k = 0; k < 6; k++) { let t = greedy.slice(); t[k] += 10; let v = gain(ns0, t); if (v > bv) { bv = v; best = k; } } greedy[best] += 10; }
  let bestAll = -Infinity, rec = (k, left, cur) => { if (k === 5) { cur[5] = left * 10; bestAll = Math.max(bestAll, gain(ns0, cur)); return; } for (let a = 0; a <= left; a++) { cur[k] = a * 10; rec(k + 1, left - a, cur); } };
  rec(0, 4, [0, 0, 0, 0, 0, 0]);
  check('効きがだんだん小さくなるので、10 回分ずつ 1 つずつ選ぶ方法 = 全部の分け方（126 通り）をためした最良（1e-12）', near(gain(ns0, greedy), bestAll, 1e-12));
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
