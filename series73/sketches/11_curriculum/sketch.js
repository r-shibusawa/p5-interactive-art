// ============================================
// 11 カリキュラム ─ 最初はかんたんな課題（低い段）から始め、成功率がしきい値をこえたら少しずつ難しくする
// ロボットが跳んで段の上に乗る。方策 = 跳ぶ速さ (vx, vy) の 2 つだけ。点数は「乗れた ＝ 1、だめ ＝ 0」だけ（まばらな報酬）
// いきなり高い段（1.2 m）だと、雑音を足したどの試行も 0 点 → 進化戦略（10）の更新はゼロで、ずっと動けない。カリキュラムなら少しずつ登れる
// スペース 止める / ↑↓ 進むしきい値 / R やり直し
// ============================================

const STEP_X = 1.0, STEP_W = 0.6, GRAV = 9.8, VMAX = 7;     // ★ 段の手前の位置・段の上の幅 [m]、重力、跳ぶ速さの上限 [m/s]
const N_LEVEL = 12;                                          // ★ レベルの数（段の高さ 0.1, 0.2, … 1.2 m）
const START = [2.2, 2.6], ES_SIGMA = 0.3, ES_ALPHA = 0.06;   // ★ はじめの (vx, vy)、雑音の大きさ、歩幅
const MAX_ITER = 120;                                        // ★ 学習の回数（1 回 = 6 コマ）
let thr = 0.8, learners = [], iterNo = 0, running = true, hist = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function heightOf(l) { return 0.1 * (l + 1); }
function restart() {
  seedRng(73); iterNo = 0; hist = [];
  learners = [{ name: 'カリキュラム', th: START.slice(), level: 0, cur: true, stuck: 0, col: YEL }, { name: 'いきなり 1.2 m', th: START.slice(), level: N_LEVEL - 1, cur: false, stuck: 0, col: CORAL }];
}
function landX(vx, vy, h) {               // ★ 跳んで高さ h を下りながら通る x（式で）。届かなければ −1
  let disc = vy * vy - 2 * GRAV * h; if (vx <= 0 || disc <= 0) return -1;
  return (vx * (vy + Math.sqrt(disc))) / GRAV;
}
function jumpOk(vx, vy, h) {              // 段の角より上を通って（上りで高さ h をこえるのが段の手前）、段の上に落ちる
  let disc = vy * vy - 2 * GRAV * h; if (vx <= 0 || disc <= 0) return false;
  let s = Math.sqrt(disc), x1 = (vx * (vy - s)) / GRAV, x2 = (vx * (vy + s)) / GRAV;
  return x1 <= STEP_X && x2 >= STEP_X && x2 <= STEP_X + STEP_W;
}
function noisyJump(th) {                  // 実際に跳ぶときは毎回 ±5% ずれる。速さは VMAX まで
  let vx = th[0] * (1 + 0.05 * randn()), vy = th[1] * (1 + 0.05 * randn()), sp = Math.hypot(vx, vy);
  if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; }
  return [vx, vy];
}
function successRate(th, h, n) { let s = 0; for (let k = 0; k < n; k++) { let v = noisyJump(th); if (jumpOk(v[0], v[1], h)) s++; } return s / n; }
function nextLevel(level, rate, threshold, maxLevel) { return rate >= threshold && level < maxLevel ? level + 1 : level; }   // ★ カリキュラムの規則
function esIter(L) {                      // 進化戦略の 1 歩（点数は平均を引いて標準偏差で割る。全部同じなら更新 0）
  let eps = [], F = [];
  for (let p = 0; p < 8; p++) { let e = [randn(), randn()]; eps.push(e, [-e[0], -e[1]]); }
  for (let e of eps) F.push(successRate([L.th[0] + ES_SIGMA * e[0], L.th[1] + ES_SIGMA * e[1]], heightOf(L.level), 4));
  let m = meanOf(F), sd = Math.sqrt(meanOf(F.map((v) => (v - m) ** 2))), Fs = sd > 1e-12 ? F.map((v) => (v - m) / sd) : F.map(() => 0);
  if (sd <= 1e-12) L.stuck++;
  for (let j = 0; j < 2; j++) { let s = 0; for (let i = 0; i < eps.length; i++) s += Fs[i] * eps[i][j]; L.th[j] = clampv(L.th[j] + (ES_ALPHA / (eps.length * ES_SIGMA)) * s, 0, VMAX); }
  if (L.cur) L.level = nextLevel(L.level, successRate(L.th, heightOf(L.level), 20), thr, N_LEVEL - 1);
  return F;
}

function draw() {
  blueprint();
  if (running && iterNo < MAX_ITER && frameCount % 6 === 0) {
    for (let L of learners) esIter(L); iterNo++;
    hist.push(learners.map((L) => [successRate(L.th, heightOf(N_LEVEL - 1), 30), L.level]));
  }
  hudTitle('カリキュラム：かんたんな課題から、少しずつ難しく', 'スペース 止める　↑↓ 次のレベルに進むしきい値　R やり直し');
  // ---- 2 つの段と跳び方
  let pw = (width - 480) / 2, sc = Math.min(110, pw / 2.1);
  for (let k = 0; k < 2; k++) {
    let L = learners[k], h = heightOf(L.level), ox = 60 + k * pw, oy = 440, vwk = { ox, oy, s: sc };
    stroke(...DIMC); strokeWeight(2); line(ox - 20, oy, ox + sc * 1.9, oy);
    noStroke(); fill(LINEC[0], LINEC[1], LINEC[2], 200); rect(scrX(vwk, STEP_X), scrY(vwk, h), STEP_W * sc, h * sc);
    for (let t = 0; t < 6; t++) {        // 今の方策で 6 回跳ぶ（見せるだけ。乱数は学習とは別）
      let st = new Uint32Array([iterNo * 13 + t + 1]), vx = L.th[0] * (1 + 0.05 * (rndIn(st, 0) * 2 - 1)), vy = L.th[1] * (1 + 0.05 * (rndIn(st, 0) * 2 - 1)), ok = jumpOk(vx, vy, h), pts = [];
      for (let q = 0; q <= 60; q++) { let tt = q * 0.02, x = vx * tt, y = vy * tt - 0.5 * GRAV * tt * tt; if (y < (x >= STEP_X && x <= STEP_X + STEP_W ? h : 0) && q > 2) break; pts.push([scrX(vwk, x), scrY(vwk, y)]); }
      stroke(...(ok ? MINT : L.col)); strokeWeight(1.5); polyline(pts);
    }
    note(L.name + '：段 ' + fmtN(h, 1) + ' m（レベル ' + (L.level + 1) + '/' + N_LEVEL + '）', ox, 130, L.col, 15);
    note('(vx, vy) = (' + fmtN(L.th[0], 2) + ', ' + fmtN(L.th[1], 2) + ') m/s', ox, 154, INK, 13);
    note('全部 0 点で動けなかった回数 ' + L.stuck, ox, 176, L.stuck > 20 ? CORAL : DIMC, 13);
  }
  // ---- 学習曲線：いちばん高い段（1.2 m）での成功率
  let g = { x: 70, y: 520, w: Math.min(620, width - 560), h: 170, x0: 0, x1: MAX_ITER, y0: 0, y1: 1 };
  plotAxes(g, '学習の回数', '1.2 m の段での成功率', [0, 40, 80, 120], [0, 0.5, 1]);
  for (let k = 0; k < 2; k++) drawCurve(g, hist.map((q) => q[k][0]), learners[k].col, 2.5);
  drawCurve(g, hist.map((q) => q[0][1] / (N_LEVEL - 1)), DIMC, 1);
  legend(g.x + g.w + 20, g.y + 20, [[YEL, 'カリキュラム'], [CORAL, 'いきなり 1.2 m'], [DIMC, 'カリキュラムのレベル']]);
  // ---- 右のパネル
  let rx = width - 400; panelBox(rx, 110, 370, 300);
  note('学習 ' + iterNo + ' 回', rx + 16, 138, INK, 16);
  note('進むしきい値：成功率 ≥ ' + fmtN(thr, 2) + '（↑↓）', rx + 16, 166, YEL, 14);
  note('1 回 = 雑音 16 通り × 4 回跳ぶ（点数は 0 か 1）', rx + 16, 194, DIMC, 13);
  note('いきなり高い段：16 通り全部 0 点', rx + 16, 226, CORAL, 13); note('→ 平均との差が全部 0 → 更新もちょうど 0', rx + 16, 246, CORAL, 13);
  note('カリキュラム：低い段なら 0 点と 1 点がまざる', rx + 16, 278, YEL, 13); note('→ どちらへ動けばよいかがわかる', rx + 16, 298, YEL, 13);
  note('規則：成功率 ≥ しきい値 なら次のレベル（最大 ' + N_LEVEL + '）', rx + 16, 332, DIMC, 13);
  note('ロボットの歩行の学習でも、平らな地面から', rx + 16, 362, DIMC, 12); note('始めて段差や坂を少しずつ足していく', rx + 16, 382, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') running = !running;
  if (key === UP_ARROW) thr = Math.min(0.95, +(thr + 0.05).toFixed(2));
  if (key === DOWN_ARROW) thr = Math.max(0.3, +(thr - 0.05).toFixed(2));
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. しきい値を 0.95 にすると、カリキュラムはゆっくりになる？ 0.3 にすると？
// 2. START を (3, 5) にすると、いきなり 1.2 m の方も学べる？ なぜ？
// 3. N_LEVEL を 24 にして、段の高さを 0.05 m ずつにすると？
// 4. 点数を「段の上からの距離」のような連続の数にすると（報酬の形づくり）、カリキュラムなしでも学べる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(3); let lv = 0, ok = true;
  for (let k = 0; k < 300; k++) { let r = rnd(), nl = nextLevel(lv, r, 0.8, N_LEVEL - 1); if (nl > N_LEVEL - 1 || nl < lv || nl > lv + 1 || (nl > lv && r < 0.8)) ok = false; lv = nl; }
  check('レベルは最大をこえず、成功率がしきい値以上のときだけ 1 つ上がる', ok && lv === N_LEVEL - 1);
  let okLand = true;
  for (let [vx, vy, h] of [[2, 4, 0.5], [3, 3.5, 0.3], [1.5, 5, 1.0]]) {
    let x = 0, y = 0, uy = vy, dt = 1e-5, prevY = 0; while (!(uy < 0 && y < h && prevY >= h)) { prevY = y; uy -= GRAV * dt; x += vx * dt; y += uy * dt; if (y < -1) break; }
    if (Math.abs(x - landX(vx, vy, h)) > 0.01) okLand = false;
  }
  check('着地点の式 = 細かい刻みのシミュレーション（1 cm 以内）', okLand);
  seedRng(4); let B = { th: START.slice(), level: N_LEVEL - 1, cur: false, stuck: 0 }, F = esIter(B);
  check('いきなり 1.2 m：16 通り全部 0 点で、更新はちょうど 0', F.every((v) => v === 0) && B.th[0] === START[0] && B.th[1] === START[1]);
  seedRng(5); let A = { th: START.slice(), level: 0, cur: true, stuck: 0 }; for (let k = 0; k < 100; k++) esIter(A);
  check('カリキュラム：100 回でレベル 4 以上に進む', A.level >= 3);
  let r1 = successRate([3, 5], 1.0, 30); check('成功率は 0〜1', r1 >= 0 && r1 <= 1);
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
