// ============================================
// 11 次にどれを見せるか（ベイズ最適化）─ 人に聞ける回数は少ない。だから、次の 2 個は考えて選ぶ。
//   左 = いま、いちばん好かれそうなランプ。右 = 「好かれそう + κ × 自信のなさ」がいちばん大きいランプ。
// κ = 0（よさそうな所だけ）だと、はじめに見つけた低い山にとどまりやすい。でたらめに見せると、広く見るけれど、よい所をくわしく調べられない。その間がよい。
// 好みの地図のかき方は 10 と同じ。右下では、ちがう好みをもつ合成の評価者でくり返し、3 つの方法の平均をくらべる。
// スペース 1 回聞く　1〜3 方法（考える・よさそうだけ・でたらめ）　← → κ　N 別の評価者　A 自動　R 最初から　S 画像を保存
// ============================================

const GRN = 15, ASKS = 18, ELL11 = 0.2, SN11 = 0.2, SLIP11 = 0.06;                 // 候補 15 × 15 = 225 個、★ 聞く回数、似ている距離、模型のふらつき、評価者のふらつき
const WAY11 = ['考えて選ぶ', 'よさそうな所だけ', 'でたらめ'], WCOL = [[255, 200, 116], [226, 124, 88], [158, 190, 212]];
let way11 = 0, kap11 = 2, seed11 = 4, run11 = null, bench = [[], [], []], bseed = 0, clock11 = 0, autoOn = true, pic11 = null, picN = -1, picObj = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; kap11 = 2; seed11 = 4; autoOn = true; bench = [[], [], []]; bseed = 0; begin11(); }
function begin11() { run11 = newRun(seed11, way11, kap11); clock11 = 0; picN = -1; }
function cand11(i) { return [(i % GRN) / (GRN - 1), Math.floor(i / GRN) / (GRN - 1)]; }
function taste11(seed) {                   // 合成の評価者：高い山 1 つと、低い山（0.6 倍）1 つ。場所は人によってちがう（この教材で決めた模型）
  rngPush(seed * 13 + 7); let c = [0.1 + 0.8 * rnd(), 0.1 + 0.8 * rnd()], d; do d = [0.1 + 0.8 * rnd(), 0.1 + 0.8 * rnd()]; while (Math.hypot(d[0] - c[0], d[1] - c[1]) < 0.45); rngPop();
  let f = (q) => Math.exp(-((q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2) / 0.08) + 0.6 * Math.exp(-((q[0] - d[0]) ** 2 + (q[1] - d[1]) ** 2) / 0.08), v = []; for (let i = 0; i < GRN * GRN; i++) v.push(f(cand11(i))); let m = Math.max(...v); return v.map((q) => q / m);
}
function newRun(seed, way, kap) { rngPush(seed * 100 + 9); let q = { way, kap, like: taste11(seed), xs: [], du: [], pr: null, line: [], ask: null, rs: 0, pick: -1 }; q.ask = [rndInt(GRN * GRN), rndInt(GRN * GRN)]; if (q.ask[0] === q.ask[1]) q.ask[1] = (q.ask[1] + 1) % (GRN * GRN); q.rs = rngState; rngPop(); return q; }
function askOnce(q) {                      // 2 個を見せる → 勝ち負けを記録 → 地図をかき直す → 次の 2 個を決める
  rngPush(q.rs); let [a, b] = q.ask, k = q.xs.length; q.xs.push(cand11(a), cand11(b)); q.du.push(q.like[a] + SLIP11 * randn() > q.like[b] + SLIP11 * randn() ? [k, k + 1] : [k + 1, k]); q.last = q.ask;
  let gp = gpPair(q.xs, q.du, ELL11, SN11); q.pr = []; for (let i = 0; i < GRN * GRN; i++) q.pr.push(gp.at(cand11(i))); q.pick = argMax(q.pr.map((p) => p.mu)); q.line.push(q.like[q.pick]);
  if (q.way === 2) { let i = rndInt(GRN * GRN), j = (i + 1 + rndInt(GRN * GRN - 1)) % (GRN * GRN); q.ask = [i, j]; } else { let kp = q.way ? 0 : q.kap; q.ask = [q.pick, argMax(q.pr.map((p, i) => (i === q.pick ? -99 : p.mu + kp * p.sd)))]; } q.rs = rngState; rngPop();
}
function scoreRun(seed, way, kap, n) { let q = newRun(seed, way, kap); for (let i = 0; i < n; i++) askOnce(q); return q.line; }
function lamp11(q) { return lampOfU([1 - q[0], 0.1 + 0.75 * q[0], 0.5, q[1], 0.9, 0.85]); }

function draw() {
  hudTitle('次にどれを見せるか：よさそう、と、まだ知らない', 'スペース 1 回聞く　1〜3 方法（' + WAY11[way11] + '）　← → 冒険の強さ κ（' + fmtN(kap11, 1) + '）　N 別の評価者　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock11 += secStep(); if (autoOn && clock11 > 0.8) { clock11 = 0; if (run11.line.length >= ASKS) { way11 = (way11 + 1) % 3; if (way11 === 0) seed11++; begin11(); } else askOnce(run11); } if (bench[2].length < 60) { let w = bseed % 3; bench[w].push(scoreRun(3000 + Math.floor(bseed / 3), w, kap11, ASKS)); bseed++; }
  let s = Math.min(height - 186, width * 0.4); drawMap11(32, 128, s); let x = 32 + s + 40, w = width - x - 32, h1 = height * 0.33; drawPair11(x, 128, w, h1); drawBench(x + 30, 128 + h1 + 82, w - 30, height - (128 + h1 + 82) - 100); footNote('答えているのは合成の評価者。好みの山の場所は乱数で植えた'); drawSelfTest();
}
function drawMap11(x, y, s) {
  let q = run11, P = (i) => { let c = cand11(i); return [x + ((c[0] * (GRN - 1) + 0.5) / GRN) * s, y + s - ((c[1] * (GRN - 1) + 0.5) / GRN) * s]; }; note('好みの予測の地図（' + q.line.length + ' / ' + ASKS + ' 回聞いた）', x, y - 10, INK, 15);
  if (picObj !== q || picN !== q.line.length) { picObj = q; picN = q.line.length; if (!pic11) { pic11 = createGraphics(GRN, GRN); pic11.pixelDensity(1); } let c = pic11.drawingContext, mu = q.pr ? q.pr.map((p) => p.mu) : null, lo = mu ? Math.min(...mu) : 0, hi = mu ? Math.max(...mu) : 1; for (let i = 0; i < GRN * GRN; i++) { let t = mu ? (mu[i] - lo) / Math.max(1e-9, hi - lo) : 0.4, sd = q.pr ? q.pr[i].sd : 1; c.fillStyle = cssRgb(mixCol(heatCol(t), [52, 60, 68], 0.75 * clampv(sd * sd, 0, 1))); c.fillRect(i % GRN, GRN - 1 - Math.floor(i / GRN), 1, 1); } }
  image(pic11, x, y, s, s); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { let id = (j * 3 + 1) * GRN + i * 3 + 1, p = P(id); stampLamp(lamp11(cand11(id)), p[0], p[1] + s * 0.06, s * 0.13, 0.75, true); }
  stroke(...INK, 120); strokeWeight(1.3); q.du.forEach(([a, b]) => { let t = (c) => P(Math.round(c[1] * (GRN - 1)) * GRN + Math.round(c[0] * (GRN - 1))), u = t(q.xs[a]), v = t(q.xs[b]); line(u[0], u[1], v[0], v[1]); noStroke(); fill(...INK); circle(u[0], u[1], 7); stroke(...INK, 120); });
  let best = P(argMax(q.like)); stroke(...OKC); strokeWeight(3); line(best[0] - 8, best[1] - 8, best[0] + 8, best[1] + 8); line(best[0] - 8, best[1] + 8, best[0] + 8, best[1] - 8); q.ask.forEach((i, k) => { let p = P(i); noFill(); stroke(...(k ? MISTC : CLAYC)); strokeWeight(3.5); circle(p[0], p[1], s * 0.1); }); note('✕ 本当のいちばん（植えた答え）　灰色っぽい所 = 自信がない', x, y + s + 22, DIMC, 13);
}
function drawPair11(x, y, w, h) {
  let q = run11, cw = (w - 24) / 3, name = q.way === 2 ? ['でたらめ 1', 'でたらめ 2'] : ['いま、いちばん好かれそう', q.way ? '2 番めに好かれそう' : 'よさそう + κ × 自信のなさ']; [0, 1].forEach((k) => { let X = x + k * (cw + 12), c = k ? MISTC : CLAYC; note(q.line.length ? name[k] : '最初はでたらめ', X, y - 10, c, 13); wallBox(X, y, cw, h, y + h - 48, () => drawLamp(lamp11(cand11(q.ask[k])), X + cw / 2, y + h - 30, Math.min(cw * 0.85, h * 0.78))); frameSel(X, y, cw, h, c, 2.5); if (q.pr) note('予測 ' + fmtN(q.pr[q.ask[k]].mu, 1) + ' ± ' + fmtN(q.pr[q.ask[k]].sd, 1), X + 10, y + 24, INK, 13); });
  let X = x + 2 * (cw + 12); note('いまのおすすめ', X, y - 10, GLOWC, 13); wallBox(X, y, cw, h, y + h - 48, () => { if (q.pick >= 0) drawLamp(lamp11(cand11(q.pick)), X + cw / 2, y + h - 30, Math.min(cw * 0.85, h * 0.78)); }); if (q.pick >= 0) note('本当の満足 ' + fmtN(q.like[q.pick], 2), X + 10, y + 24, GLOWC, 14);
}
function drawBench(x, y, w, h) {
  let g = { x, y, w, h, x0: 1, x1: ASKS, y0: 0.3, y1: 1 }, n = Math.min(...bench.map((b) => b.length)); plotAxes(g, 'おすすめの本当の満足（合成の評価者 ' + n + ' 人の平均。κ = ' + fmtN(kap11, 1) + '）', '聞いた回数 →', [1, 6, 12, 18], [0.4, 0.6, 0.8, 1]); if (n > 0) bench.forEach((b, k) => { let m = b[0].map((v, i) => meanOf(b.slice(0, n).map((r) => r[i]))); stroke(...WCOL[k]); strokeWeight(k ? 2.5 : 4); polyline(m.map((v, i) => [gX(g, i + 1), gY(g, v)])); });
  let q = run11.line; noFill(); stroke(...INK, 110); strokeWeight(1.5); dashed(true); polyline(q.map((v, i) => [gX(g, i + 1), gY(g, v)])); dashed(false); WAY11.forEach((t, k) => note('━ ' + t, x + [0, 120, 278][k], y + h + 52, WCOL[k], 14)); note('┄ いまの 1 人', x + 376, y + h + 52, DIMC, 13);
}
function keyPressed() {
  if (key === ' ') { if (run11.line.length >= ASKS) { seed11++; begin11(); } askOnce(run11); autoOn = false; }
  if (key >= '1' && key <= '3') { way11 = +key - 1; begin11(); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { kap11 = clampv(kap11 + (key === RIGHT_ARROW ? 0.5 : -0.5), 0, 6); bench = [[], [], []]; bseed = 0; begin11(); }
  if (key === 'n' || key === 'N') { seed11++; begin11(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock11 = 0; }
  if (key === 'r' || key === 'R') restart11();
  if (key === 's' || key === 'S') saveCanvas('next_question', 'png');
  return false;
}

// やってみよう
// 1. 2 の「よさそうな所だけ」は、どこで止まってしまう？　✕ と見くらべよう
// 2. κ を 0 から 6 まで変えて、平均の線がいちばん高くなるところをさがそう
// 3. でたらめも、最後には「よさそうな所だけ」に追いつく。なぜ？（候補の地図がせまいことがヒント）
// 4. ★ ASKS を 40 にすると、3 つの方法の差はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let N = 24, T = 12, M = [0, 1, 2].map((w) => { let r = []; for (let s = 0; s < N; s++) r.push(scoreRun(500 + s, w, 2, T)); return r; }), av = M.map((r) => meanOf(r.map((l) => meanOf(l.slice(3))))); check(N + ' 人の平均（4〜' + T + ' 回目）で、考えて選ぶほうが、でたらめより満足が高い（' + fmtN(av[0], 2) + ' と ' + fmtN(av[2], 2) + '）', av[0] > av[2] + 0.02);
  check('「よさそうな所だけ」は、考えて選ぶのに負ける（' + fmtN(av[1], 2) + '）', av[1] < av[0] - 0.02); let stuck = [0, 1].map((w) => M[w].filter((l) => l[T - 1] < 0.75).length); check('低い山などで止まってしまった人数も、よさそうな所だけのほうが多い（' + stuck[1] + ' 人と ' + stuck[0] + ' 人）', stuck[1] > stuck[0]);
  let q = newRun(77, 0, 2); for (let i = 0; i < 6; i++) askOnce(q); let u = q.pr.map((p, i) => (i === q.pick ? -99 : p.mu + 2 * p.sd)); check('次の 2 個は、予測が最大のものと、「予測 + κ × 自信のなさ」が最大のもの', q.ask[0] === argMax(q.pr.map((p) => p.mu)) && q.ask[1] === argMax(u) && q.ask[0] !== q.ask[1]); check('自信のなさは 0〜1、聞いた場所では平均より小さい', q.pr.every((p) => p.s2 > -1e-9 && p.sd <= 1 + 1e-9) && meanOf(q.last.map((i) => q.pr[i].sd)) < meanOf(q.pr.map((p) => p.sd)) - 0.1);
  let L = taste11(9); check('植えた好みの最大は 1、低い山は 0.75 より低い', near(Math.max(...L), 1, 1e-12) && L.filter((v, i) => { let x = i % GRN, y = Math.floor(i / GRN), top = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { let X = x + a, Y = y + b; if ((a || b) && X >= 0 && X < GRN && Y >= 0 && Y < GRN && L[Y * GRN + X] > v) top = false; } return top && v < 0.999; }).every((v) => v < 0.75)); check('同じ種なら同じ結果', scoreRun(501, 0, 2, 5).join() === M[0][1].slice(0, 5).join());
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- ガウス過程の道具（なめらかな関数の推定。値と、自信のなさ）
function normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function normCdf(z) {                  // 標準正規分布の下側の確率（erfc の近似式。相対誤差 1.2e-7 以下）
  let x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x), q = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z > 0 ? 1 - q / 2 : q / 2;
}
function kernSE(a, b, ell) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.exp(-s / (2 * ell * ell)); }   // 近いデザインほど、好みも似ている（ell = 似ている距離）
function cholOf(A) {                   // 正定値の対称行列 A = L Lᵀ（コレスキー分解）。だめなら null
  let n = A.length, L = A.map((r) => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; }
  return L;
}
function forwardSub(L, b) { let n = b.length, y = new Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; }
function backSub(L, y) { let n = y.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }
function gpRate(xs, ys, ell, sn, sf) { // 点数のデータから：平均 0 にそろえた y、誤差 sn、好みの高低の大きさ sf
  sf = sf || 1; let m = meanOf(ys), n = xs.length, A = xs.map((a, i) => xs.map((b, j) => sf * sf * kernSE(a, b, ell) + (i === j ? sn * sn + 1e-9 : 0))), L = cholOf(A), al = backSub(L, forwardSub(L, ys.map((v) => v - m)));
  return (x) => { let k = xs.map((a) => sf * sf * kernSE(a, x, ell)), v = forwardSub(L, k), mu = m, s2 = sf * sf; for (let i = 0; i < n; i++) { mu += k[i] * al[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
}
function gpPair(xs, duels, ell, sn) {  // くらべた結果 duels = [勝った番号, 負けた番号] から：P(a が勝つ) = Φ((f(a) − f(b)) / (√2·sn))。ラプラス近似（ニュートン法 + コレスキー分解）
  let c = 1 / (Math.SQRT2 * sn), m = duels.length, kz = (a, b) => c * c * (kernSE(xs[a[0]], xs[b[0]], ell) - kernSE(xs[a[0]], xs[b[1]], ell) - kernSE(xs[a[1]], xs[b[0]], ell) + kernSE(xs[a[1]], xs[b[1]], ell));
  if (!m) return { at: () => ({ mu: 0, sd: 1, s2: 1 }), grad: 0, steps: 0 };
  let Kz = duels.map((a) => duels.map((b) => kz(a, b))), z = new Array(m).fill(0), g = z, sw = z, L = null, it = 0, dif = 1;
  let slope = () => { g = z.map((v) => normPdf(v) / Math.max(1e-300, normCdf(v))); sw = z.map((v, i) => Math.sqrt(Math.max(1e-12, g[i] * (v + g[i])))); L = cholOf(Kz.map((r, i) => r.map((v, j) => sw[i] * v * sw[j] + (i === j ? 1 : 0)))); };
  for (; it < 60 && dif > 1e-10; it++) {
    slope(); let b = z.map((v, i) => sw[i] * sw[i] * v + g[i]), kb = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * b[j]; return s; }), q = backSub(L, forwardSub(L, kb.map((v, i) => sw[i] * v))), a = b.map((v, i) => v - sw[i] * q[i]);
    let nz = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * a[j]; return s; }); dif = Math.max(...nz.map((v, i) => Math.abs(v - z[i]))); z = nz;
  }
  slope(); let kg = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * g[j]; return s; }), grad = Math.max(...kg.map((v, i) => Math.abs(v - z[i])));   // 山の頂上では z = K·(対数尤度の傾き)
  let at = (x) => { let kx = xs.map((p) => kernSE(p, x, ell)), k = duels.map((d) => c * (kx[d[0]] - kx[d[1]])), v = forwardSub(L, k.map((q, i) => q * sw[i])), mu = 0, s2 = 1; for (let i = 0; i < m; i++) { mu += k[i] * g[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
  return { at, grad, steps: it, Kz };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
