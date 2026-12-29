// ============================================
// 09 黄金比はいちばん美しい？ ─ 9 つの長方形（面積は同じ）から「いちばん好きな 1 つ」をえらぶ実験を、合成の評価者で行う。
// 「黄金比がえらばれた人数は、9 分の 1 より多い」と言えるかを、二項検定（片側、有意水準 5 %）で調べる。
// 好みを平らに植えても、結果を見てから検定する長方形をえらぶと、「差がある」と言ってしまう割合がはね上がる。
// 1 平ら　2 1.618 に山　3 1.4 あたりに山　4 1 と 2 の 2 つの山　M 検定のしかた　↑↓ 人数　N 1 回だけ実験　A 自動　R 最初から　S 保存
// （黄金比が好まれるという報告には賛否がある。ここで決まるのは「植えた好み」と「検定のしかた」の関係だけ。黄金比の数学は series33）
// ============================================

const RAT9 = [1, 1.2, 1.3, 1.414, 1.5, 1.618, 1.75, 2, 2.4], G9 = 5;                 // ★ 縦横の比（G9 = 黄金比の番号）
const PNAME9 = ['平ら（どれも同じ）', '1.618 に山', '1.4 あたりに山', '1 と 2 の 2 つの山'], MNAME9 = ['はじめから 1.618 だけを調べると決める', '結果を見て、いちばん多い長方形を調べる', '結果を見てえらび、基準を 1/9 に厳しくする'];
let plant9 = 0, mode9 = 1, np9 = 90, one9 = null, runs9 = 0, hits9 = 0, trace9 = [], auto9 = true, tm9 = 0, nexp9 = 0, crit9 = null, tot9 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll9() { plant9 = 0; mode9 = 1; np9 = 90; auto9 = true; tm9 = 0; restart9(); }
function restart9() { crit9 = [critical9(np9, 0.05), critical9(np9, 0.05 / 9)]; runs9 = 0; hits9 = 0; trace9 = []; tot9 = RAT9.map(() => 0); nexp9 = 0; seedRng(909); one9 = runExp9(prob9(plant9), np9); }
function prob9(k) {                      // 植えた好み → それぞれがえらばれる確率（合計 1）
  let b = (r, c, w) => Math.exp((-(r - c) * (r - c)) / (2 * w * w)), a = RAT9.map((r) => (k === 0 ? 1 : k === 1 ? 0.35 + b(r, 1.618, 0.08) : k === 2 ? 0.3 + b(r, 1.4, 0.13) : 0.3 + b(r, 1, 0.1) + b(r, 2, 0.13))), s = sumOf(a); return a.map((v) => v / s);
}
function runExp9(p, n) { let c = RAT9.map(() => 0); for (let i = 0; i < n; i++) { let u = rnd(), k = 0; while (k < 8 && u >= p[k]) { u -= p[k]; k++; } c[k]++; } return c; }
function tail9(n, p, x) {                // 二項分布の P(X ≧ x)。小さいほうから順に確率を作って足す
  let q = Math.pow(1 - p, n), s = 0; for (let k = 0; k < x; k++) { s += q; q *= ((n - k) / (k + 1)) * (p / (1 - p)); } return clampv(1 - s, 0, 1);
}
function critical9(n, a) { let x = 0; while (tail9(n, 1 / 9, x) > a) x++; return { x, a: tail9(n, 1 / 9, x) }; }   // 有意になる最小の人数と、そのときの本当の割合（人数はとびとびなので、5 % より少し小さい）
function claim9(c, m) { return m === 0 ? c[G9] >= crit9[0].x : Math.max(...c) >= crit9[m === 1 ? 0 : 1].x; }       // 「差がある」と言うか
function expected9(m) { let a = m === 2 ? crit9[1].a : crit9[0].a; return m === 0 ? a : 1 - Math.pow(1 - a, 9); }   // 平らなときの、まちがう割合（m = 1, 2 は 9 つを独立とみなした近似）

function draw() {
  glazeBg();
  let p = prob9(plant9);
  if (auto9) { tm9 += Math.min(0.05, deltaTime / 1000); if (tm9 > 11) { tm9 = 0; mode9 = (mode9 + 1) % 3; if (mode9 === 0) plant9 = (plant9 + 1) % 4; restart9(); } }
  if (runs9 < 6000) for (let i = 0; i < 10; i++) { let c = runExp9(p, np9); runs9++; if (claim9(c, mode9)) hits9++; c.forEach((v, k) => (tot9[k] += v)); if (runs9 % 20 === 0) trace9.push([runs9, hits9 / runs9]); if (runs9 % 200 === 0) { one9 = c; nexp9 = runs9; } }
  hudTitle('黄金比はいちばん美しい？：植えた好みと、検定の落とし穴', '1〜4 植える好み（' + PNAME9[plant9] + '）　M 検定のしかた　↑↓ 人数 ' + np9 + '　N 1 回だけ実験　A 自動' + (auto9 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  // ---- 上：9 つの長方形と、1 回の実験の人数
  let x0 = 56, w = width - 112, cw = w / 9, base = height * 0.48, ar = Math.min(cw * 0.52, height * 0.1), top9 = Math.max(20, Math.max(...p) * 90 * 1.5), sc = (base - 130) / top9, mx = argMax(one9), tgt = mode9 === 0 ? G9 : mx, cr = crit9[mode9 === 2 ? 1 : 0];
  one9.forEach((c, k) => {
    let cx = x0 + (k + 0.5) * cw, h = Math.min(top9, c * (90 / np9)) * sc, rw = ar * Math.sqrt(RAT9[k]) * 1.05, rh = (ar * 1.05) / Math.sqrt(RAT9[k]), on = k === tgt; noStroke();
    fill(...(k === G9 ? AMBERC : CELADON)); rect(cx - rw / 2, base + 14 + (ar - rh) / 2, rw, rh, 2);
    fill(...(on ? IRON : [190, 205, 196])); rect(cx - cw * 0.3, base - h, cw * 0.6, h, 4, 4, 0, 0); noteC(c + ' 人', cx, base - 10, on ? [255, 255, 255] : INK, on ? 18 : 14); noteC('1 : ' + RAT9[k] + (k === G9 ? '（黄金比）' : ''), cx, base + ar + 40, k === G9 ? INK : DIMC, 14);
    stroke(...COBALT); strokeWeight(2.5); let e = Math.min(top9, p[k] * 90) * sc; line(cx - cw * 0.36, base - e, cx + cw * 0.36, base - e);
  });
  stroke(...BADC); strokeWeight(1.5); drawingContext.setLineDash([7, 6]); let cy = base - cr.x * (90 / np9) * sc; line(x0, cy, x0 + w, cy); drawingContext.setLineDash([]);
  noteR(cr.x + ' 人以上なら「9 分の 1 より多い」と言う（片側 ' + (mode9 === 2 ? '5/9' : '5') + ' %）', x0 + w, cy - 8, BADC, 13); note('青い線 = 植えた好みから期待される人数', x0, 104, COBALT, 13);
  let y1 = base + ar + 72; note('いまの 1 回：' + (claim9(one9, mode9) ? '「1 : ' + RAT9[tgt] + ' は特別に好まれる」と報告' : '「特別とは言えない」と報告'), x0, y1, IRON, 18);
  // ---- 左下：検定のしかた
  MNAME9.forEach((s, k) => { let y = y1 + 40 + k * 28; if (k === mode9) { noStroke(); fill(...PANEL); rect(x0 - 8, y - 19, width * 0.36, 27, 6); } noStroke(); fill(...(k === mode9 ? IRON : LINEC)); circle(x0 + 6, y - 5, 10); note(s, x0 + 20, y, k === mode9 ? INK : DIMC, 14); });
  let rate9 = runs9 ? hits9 / runs9 : 0; note('同じ実験を ' + runs9 + ' 回くり返すと、', x0, y1 + 138, INK, 14); note('「差がある」と報告する割合　' + fmtN(rate9 * 100, 1) + ' %', x0, y1 + 164, IRON, 20);
  if (y1 + 190 < height - 20) note(plant9 === 0 ? '植えた好みは平ら → 報告はすべてまちがい' : '植えた好みは平らではない', x0, y1 + 190, DIMC, 14);
  // ---- 右下：割合の推移
  let g = { x: width * 0.47, y: y1 + 12, w: width * 0.53 - 60, h: height - y1 - 12 - 78, x0: 0, x1: 6000, y0: 0, y1: plant9 === 0 ? 0.6 : 1 }; plotAxes(g, '実験の回数', '「差がある」と報告した割合', [0, 2000, 4000, 6000], plant9 === 0 ? [0, 0.2, 0.4, 0.6] : [0, 0.5, 1]);
  stroke(...DIMC); strokeWeight(1); line(g.x, gY(g, 0.05), g.x + g.w, gY(g, 0.05)); noteR('5 %', g.x + g.w - 6, gY(g, 0.05) - 5, DIMC, 12);
  if (plant9 === 0) { let e = expected9(mode9); stroke(...COBALT); strokeWeight(1.5); drawingContext.setLineDash([7, 5]); line(g.x, gY(g, e), g.x + g.w, gY(g, e)); drawingContext.setLineDash([]); noteR('計算した割合 ' + fmtN(e * 100, 1) + ' %', g.x + g.w - 40, gY(g, e) + 17, COBALT, 13); }
  stroke(...IRON); strokeWeight(2.5); polyline(trace9.map((t) => [gX(g, t[0]), gY(g, t[1])]));
  drawSelfTest();
}
function mousePressed() { auto9 = false; one9 = runExp9(prob9(plant9), np9); }
function keyPressed() {
  if (key >= '1' && key <= '4') { plant9 = +key - 1; auto9 = false; restart9(); }
  if (key === 'm' || key === 'M') { mode9 = (mode9 + 1) % 3; auto9 = false; restart9(); }
  if (key === UP_ARROW) { np9 = Math.min(270, np9 + 30); auto9 = false; restart9(); }
  if (key === DOWN_ARROW) { np9 = Math.max(30, np9 - 30); auto9 = false; restart9(); }
  if (key === 'n' || key === 'N') { auto9 = false; one9 = runExp9(prob9(plant9), np9); }
  if (key === 'a' || key === 'A') { auto9 = !auto9; tm9 = 0; }
  if (key === 'r' || key === 'R') resetAll9();
  if (key === 's' || key === 'S') saveCanvas('golden_ratio_test', 'png');
  return false;
}

// やってみよう
// 1. 1（平ら）のまま M で検定のしかたを変えよう。「差がある」と報告する割合は、何 % から何 % になる？
// 2. 3（1.4 あたりに山）で「いちばん多い長方形」を調べると、黄金比が 1 位になることはある？
// 3. ↑ で人数を増やすと、好みに山があるときの割合はどう変わる？　平らなときは？
// 4. 新聞やウェブで見た「〇〇がいちばん好まれる」は、いくつの候補から、いつえらばれたもの？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let q = prob9(1); check('植えた好みは確率（どれも正で合計 1）', [0, 1, 2, 3].every((k) => near(sumOf(prob9(k)), 1, 1e-12) && Math.min(...prob9(k)) > 0) && argMax(q) === G9 && argMax(prob9(2)) === 3);
  let t = tail9(10, 0.5, 8); check('二項分布の手計算：10 回のうち 8 回以上 = 56/1024', near(t, 56 / 1024, 1e-12) && near(tail9(90, 1 / 9, 0), 1, 1e-12));
  let keep9 = crit9; crit9 = [critical9(90, 0.05), critical9(90, 0.05 / 9)];
  check('有意になる人数：ちょうどその人数で 5 % 以下、1 人少ないと 5 % をこえる', crit9[0].a <= 0.05 && tail9(90, 1 / 9, crit9[0].x - 1) > 0.05 && crit9[0].a > 0.02);
  let rate = (k, m, n) => { rngPush(990 + k); let h = 0, p = prob9(k); for (let i = 0; i < n; i++) if (claim9(runExp9(p, 90), m)) h++; rngPop(); return h / n; };
  let r0 = rate(0, 0, 4000), r1 = rate(0, 1, 4000), r2 = rate(0, 2, 4000);
  check('平らな好みで 1.618 だけを調べる → まちがう割合は計算どおり（±1.2 %）で 5 % くらい', Math.abs(r0 - crit9[0].a) < 0.012);
  check('いちばん多いものをえらぶと、まちがう割合は 1 − (1 − a)⁹ くらい（±4 %）で 5 倍以上', Math.abs(r1 - expected9(1)) < 0.04 && r1 > 5 * r0);
  check('基準を 1/9 に厳しくすると、まちがう割合は 5 % 以下にもどる', r2 <= 0.055 && r2 > 0.002);
  check('1.618 に山を植えれば、90 人でも半分以上の実験で見つかる', rate(1, 0, 1000) > 0.5);
  crit9 = keep9; reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
