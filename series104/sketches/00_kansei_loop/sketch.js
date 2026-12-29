// ============================================
// 00 感性情報工学の輪 ─ もの → 特徴 → 感じ方 → 点数 → 分析 → 設計 → …　と 1 周するたびに、模様が「ねらいの印象」に近づく。
// 感じ方（特徴 → 印象の重み）は、設計する側には見えない。見えるのは点数だけ。点数を集めて重みを推定し（重回帰）、次の模様を決める。
// 感じ方の重みは「この教材で決めた模型」、点数は合成の評価者がつけたもの
// ← → ねらいの印象　↑↓ 評価者の人数　スペース 止める　R 最初から　S 画像を保存
// ============================================

const AIM0 = [[1.6, 1.4], [1.8, -1.6], [-1.6, 1.8], [-1.6, -1.4]];          // ★ ねらい [やわらかさ, にぎやかさ]
const AIMN0 = ['やわらかくて にぎやか', 'やわらかくて しずか', 'かたくて にぎやか', 'かたくて しずか'];
const PROBE0 = [[0.15, 0.2, 0.2], [0.85, 0.3, 0.75], [0.25, 0.85, 0.7], [0.75, 0.8, 0.15]];   // はじめに見せる 4 つの模様（特徴をばらばらに変えておく）
const STAGE0 = ['もの', '特徴', '感じ方', '点数', '分析', '設計'];
const NEED0 = ['模様を見せる', '3 つの数で表す', '見えない（模型）', '合成の評価者', '重みを推定する', '次の模様を決める'];
const SPAN0 = 1.1, QUICK0 = 0.35, SDP0 = 0.8;           // 1 つの段階の長さ [秒]、はじめの 4 周の段階の長さ、評価者のばらつき
let aim0 = 0, crowd0 = 12, run0 = true, clk0 = 0, st0 = 0, sim0 = null, shown0 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { sim0 = loopNew(104); clk0 = 0; st0 = 0; shown0 = sim0.f.slice(); }

// ---- 輪の中身（描画とは別の、計算だけの部分）
function loopNew(seed) { seedRng(seed); return { f: PROBE0[0].slice(), rows: [], ys: [[], []], last: null, est: null, hist: [], lap: 0 }; }
function trueImpr(f) { return [imprOf(0, f), livelyOf(f)]; }              // 仕込んだ感じ方（設計する側には見えない）
function askPanel(f, m) {                // m 人が 2 つの印象に点数（1〜7）をつける
  let v = trueImpr(f); return v.map((t) => { let o = []; for (let i = 0; i < m; i++) o.push(rate7(t, 1, 0, SDP0)); return o; });
}
function fitLin(rows, y) {               // 重回帰：y ≈ b0 + b1·x1 + b2·x2 + b3·x3（正規方程式を消去法で解く。ごく弱いリッジつき）
  let n = 4, a = []; for (let i = 0; i < n; i++) { a.push(new Array(n + 1).fill(0)); a[i][i] = 1e-6; }
  rows.forEach((r, t) => { let x = [1, ...r.map((v) => 2 * v - 1)]; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) a[i][j] += x[i] * x[j]; a[i][n] += x[i] * y[t]; } });
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; for (let r = 0; r < n; r++) if (r !== c) { let q = a[r][c] / a[c][c]; for (let k = c; k <= n; k++) a[r][k] -= q * a[c][k]; } }
  return a.map((r, i) => r[n] / r[i]);
}
function guess0(b, f) { return b[0] + b[1] * (2 * f[0] - 1) + b[2] * (2 * f[1] - 1) + b[3] * (2 * f[2] - 1); }
function design0(est, f0, aim) {         // 推定した重みで、予測がねらいに近づくように特徴を少しずつ動かす（0〜1 の範囲で、勾配の逆へ）
  let f = f0.slice();
  for (let it = 0; it < 400; it++) { let e = est.map((b, q) => guess0(b, f) - aim[q]); for (let k = 0; k < 3; k++) f[k] = clampv(f[k] - 0.02 * (e[0] * est[0][k + 1] + e[1] * est[1][k + 1]), 0, 1); }
  return f;
}
function loopRate(s, m) { s.last = askPanel(s.f, m); s.rows.push(s.f.slice()); s.last.forEach((a, q) => s.ys[q].push(meanOf(a) - 4)); }
function loopFit(s) { s.est = s.rows.length >= 4 ? s.ys.map((y) => fitLin(s.rows, y)) : null; }
function loopNext(s, aim) { let v = trueImpr(s.f); s.hist.push([v[0], v[1], Math.hypot(v[0] - aim[0], v[1] - aim[1])]); s.lap++; s.last = null; s.f = s.lap < 4 ? PROBE0[s.lap].slice() : design0(s.est, s.f, aim); }

function draw() {
  paperBg();
  hudTitle('感性情報工学の輪：点数から感じ方を読み取り、ねらいの印象へ近づける', '← → ねらい（' + AIMN0[aim0] + '）　↑↓ 評価者の人数（' + crowd0 + ' 人）　スペース ' + (run0 ? '止める' : '動かす') + '　R 最初から　S 画像を保存');
  let span = sim0.lap < 4 ? QUICK0 : SPAN0;
  if (run0) {
    clk0 += Math.min(deltaTime, 100) / 1000;
    if (clk0 > span) { clk0 = 0; st0 = (st0 + 1) % 6; if (st0 === 3) loopRate(sim0, crowd0); if (st0 === 4) loopFit(sim0); if (st0 === 5) loopNext(sim0, AIM0[aim0]); }
  }
  let ease = 1 - Math.exp(-Math.min(deltaTime, 100) / 260); shown0 = shown0.map((v, i) => v + (sim0.f[i] - v) * ease);
  // ---- 左：輪と、まん中の大きな模様
  let cx = Math.min(390, width * 0.31), cy = Math.max(360, height / 2 + 20), R = Math.min(248, height / 2 - 110);
  noFill(); stroke(...LINEC); strokeWeight(14); circle(cx, cy, 2 * R);
  let a0 = -Math.PI / 2 + ((st0 + clampv(clk0 / span, 0, 1)) * Math.PI) / 3; stroke(...SHU); strokeWeight(5); arc(cx, cy, 2 * R, 2 * R, -Math.PI / 2 + (st0 * Math.PI) / 3, a0 + 0.001);
  monPaint(drawingContext, shown0, cx, cy, R * 1.32);
  for (let k = 0; k < 6; k++) {
    let a = -Math.PI / 2 + (k * Math.PI) / 3, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), on = k === st0;
    stroke(...(on ? SHU : INK)); strokeWeight(on ? 3 : 1.2); fill(...(on ? SHU : PANEL)); if (k === 2) drawingContext.setLineDash([5, 4]); circle(x, y, 84); drawingContext.setLineDash([]);
    note(STAGE0[k], x, y + 1, on ? PANEL : INK, 17, CENTER); note(NEED0[k], x, y + 20, on ? PANEL : DIMC, 10, CENTER);
  }
  // ---- 右上：いまの模様の特徴と、点数
  let x0 = cx + R + 96, w = width - x0 - 40;
  note((sim0.lap + 1) + ' 周め　ねらい：' + AIMN0[aim0], x0, 122, SHU, 17);
  ['まるみ', 'こまかさ', 'あたたかさ'].forEach((s, i) => { let y = 150 + i * 24; note(s, x0, y + 11, INK, 13); hbar(x0 + 84, y, Math.min(200, w - 140), 13, shown0[i], AIC); note(fmtN(shown0[i], 2), x0 + 94 + Math.min(200, w - 140), y + 11, INK, 13); });
  ['やわらかさ', 'にぎやかさ'].forEach((s, q) => {
    let y = 254 + q * 50, X = (v) => x0 + 96 + ((v - 1) / 6) * (w - 130); note(s, x0, y + 5, INK, 13); stroke(...LINEC); strokeWeight(2); line(X(1), y, X(7), y);
    for (let k = 1; k <= 7; k++) note(String(k), X(k), y + 20, DIMC, 11, CENTER);
    let cnt = {}; noStroke(); fill(...AIC, 150); if (sim0.last) for (let v of sim0.last[q]) { cnt[v] = (cnt[v] || 0) + 1; circle(X(v), y - 4 - Math.min(19, cnt[v] * Math.min(5, 50 / crowd0)), 6); }
    stroke(...SHU); strokeWeight(3); line(X(4 + AIM0[aim0][q]), y - 9, X(4 + AIM0[aim0][q]), y + 9);
  });
  note('青い点：1 人の点数（1〜7）　朱の線：ねらい', x0, 346, DIMC, 12);
  // ---- 右中：推定した重みと、仕込んだ重み
  note('分析：推定した重み（棒）と、仕込んだ重み（黒い線）', x0, 382, INK, 14);
  for (let q = 0; q < 2; q++) for (let k = 0; k < 3; k++) {
    let x = x0 + (q * w) / 2 + 44 + k * Math.min(58, w / 8), y = 446, tw = IMPR[q ? 2 : 0][2][k], ew = sim0.est ? sim0.est[q][k + 1] : 0;
    noStroke(); fill(...[MATSU, KIN, FUJI][k]); rect(x, Math.min(y, y - ew * 18), 24, Math.abs(ew * 18)); stroke(...INK); strokeWeight(2.5); line(x - 5, y - tw * 18, x + 29, y - tw * 18); if (k === 0) { stroke(...LINEC); strokeWeight(1); line(x - 10, y, x + Math.min(58, w / 8) * 2 + 34, y); note(q ? 'にぎやかさ' : 'やわらかさ', x - 14, y + 34, INK, 12); }
    note(['まるみ', 'こまかさ', '暖かさ'][k], x + 12, y + 18, DIMC, 10, CENTER);
  }
  if (!sim0.est) note('（4 つの模様の点数が集まるまで、まだ計算できない）', x0, 402, DIMC, 12);
  // ---- 右下：印象の地図の上の道すじ
  let sz = Math.min(200, height - 580), g = { x: x0 + 30, y: 516, w: Math.min(300, w * 0.52), h: sz, x0: -3, x1: 3, y0: -3, y1: 3 };
  plotAxes(g, 'かたい ←→ やわらかい', '印象の地図（本当の値の道すじ）', [-3, 0, 3], [-3, 0, 3]);
  let pts = sim0.hist.concat([[...trueImpr(sim0.f), 0]]).slice(-12).map((h) => [gX(g, h[0]), gY(g, h[1])]); stroke(...AIC); strokeWeight(1.5); polyline(pts); noStroke(); pts.forEach((p, i) => { fill(...AIC, i === pts.length - 1 ? 255 : 110); circle(p[0], p[1], i === pts.length - 1 ? 11 : 7); });
  noFill(); stroke(...SHU); strokeWeight(3); circle(gX(g, AIM0[aim0][0]), gY(g, AIM0[aim0][1]), 20);
  let tx = g.x + g.w + 24; note('ねらいとの距離', tx, g.y + 20, INK, 14); note(sim0.hist.length ? fmtN(sim0.hist[sim0.hist.length - 1][2], 2) : '—', tx, g.y + 54, SHU, 28);
  note('はじめの 4 周は', tx, g.y + 88, DIMC, 12); note('特徴を変えて調べる。', tx, g.y + 105, DIMC, 12); note('5 周めから設計', tx, g.y + 122, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) aim0 = (aim0 + 1) % AIM0.length;
  if (key === LEFT_ARROW) aim0 = (aim0 + AIM0.length - 1) % AIM0.length;
  if (key === UP_ARROW) crowd0 = Math.min(48, crowd0 * 2);
  if (key === DOWN_ARROW) crowd0 = Math.max(3, crowd0 / 2);
  if (key === ' ') run0 = !run0;
  if (key === 'r' || key === 'R') { run0 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('kansei_loop', 'png');
  return false;
}

// やってみよう
// 1. 5 周めで、模様は急に変わる？ その前の 4 周で、何がわかった？
// 2. → でねらいを変えると、次の設計で模様はどう変わる？
// 3. ↓ で評価者を 3 人にして R。推定した重み（棒）は、仕込んだ重み（黒い線）からどのくらいずれる？
// 4. ★ PROBE0 の 4 つを、にた模様ばかりにすると、重みの推定はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rows = PROBE0.concat([[0.5, 0.1, 0.9]]), b = fitLin(rows, rows.map((f) => livelyOf(f)));
  check('ばらつきも丸めもない点数なら、重回帰は仕込んだ重みをそのまま返す', near(b[0], 0, 1e-4) && IMPR[2][2].every((w, k) => near(b[k + 1], w, 1e-4)));
  rngPush(1); let ys = [], fs = []; for (let i = 0; i < 40; i++) { let f = [rnd(), rnd(), rnd()]; fs.push(f); ys.push(meanOf(askPanel(f, 40)[1]) - 4); } rngPop();
  let c = fitLin(fs, ys); check('40 個の模様 × 40 人の点数から推定した重みは、仕込んだ重みと 0.25 以内', IMPR[2][2].every((w, k) => near(c[k + 1], w, 0.25)));
  let res = [0, 0, 0, 0]; fs.forEach((f, i) => { let e = ys[i] - guess0(c, f); [1, f[0], f[1], f[2]].forEach((v, k) => { res[k] += e * v; }); });
  check('残り（点数 − 予測）は、どの特徴とも無関係（内積 0）', res.every((v) => near(v, 0, 1e-3)));
  let sv = rngState, runs = AIM0.map((a) => { let s = loopNew(7); for (let k = 0; k < 9; k++) { loopRate(s, 24); loopFit(s); loopNext(s, a); } return s; }); rngState = sv;
  check('4 つのねらいのどれでも、9 周めの距離は 0.6 未満で、はじめの模様より近い', runs.every((s) => s.hist[8][2] < 0.6 && s.hist[8][2] < s.hist[0][2]));
  check('設計した特徴は、いつも 0〜1 の中', runs.every((s) => s.rows.concat([s.f]).every((f) => f.every((v) => v >= 0 && v <= 1))));
  let v = trueImpr(runs[1].rows[8]); check('ちがうねらいからは、ちがう模様ができる', Math.hypot(...runs[0].f.map((q, k) => q - runs[3].f[k])) > 0.3 && v[1] < 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- 合成の評価者：点数 = 丸めて範囲に収める（まん中 + くせの幅 × (本当の値 + ばらつき) + くせのずれ）
function rate7(v, gn, bs, sd) { return clampv(Math.round(4 + gn * (v + sd * randn()) + bs), 1, 7); }     // 7 段階（1〜7）
function panelNew(m, gsd, bsd) { let o = []; for (let i = 0; i < m; i++) o.push({ gn: Math.exp(gsd * randn()), bs: bsd * randn() }); return o; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, xs, ys, col, sw) { let pts = []; for (let i = 0; i < ys.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function legendRow(x, y, its) {        // its = [[色, 名前], …] を横に並べる
  for (let [c, s] of its) { stroke(...c); strokeWeight(4); line(x, y - 5, x + 18, y - 5); note(s, x + 24, y, INK, 13); textSize(13); x += 44 + textWidth(s); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
