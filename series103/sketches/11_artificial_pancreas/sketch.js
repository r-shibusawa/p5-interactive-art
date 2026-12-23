// ============================================
// 11 体の中のループを閉じる ─ 血糖のセンサ（遅れと雑音つき）→ 制御 → インスリンのポンプ。食事を入れて、3 つのやり方をくらべる。
// A 基礎量だけ（制御なし）　B PID　C PID + 安全ルール：30 分先の予測が「床」を下まわりそうなら、注入を全部止める
// 体の模型：バーグマンの最小モデル（血糖 G・効き目 X・血中インスリン I）+ 皮下からの吸収 2 段 + 食事の吸収 2 段 + センサの遅れ 1 段
//   dG/dt = −(p1 + X)·G + p1·Gb + 食事、dX/dt = −p2·X + p3·(I − Ib)、dI/dt = −n·I + 皮下から
// 4 次のルンゲ–クッタ法、刻み 1 分。制御は 5 分ごと。数字は学習用に決めたもの。【模型・治療の参考にしない】　PID の話は series20 へ
// クリック グラフの時刻に食事を足す　C 食事を消す　↑↓ PID の強さ　← → センサの遅れ　N 雑音の種　スペース 止める　R 最初から　S 画像を保存
// ============================================

const P1 = 0.012, P2 = 0.022, P3 = 1.2e-5, NI11 = 0.1;    // ★ 模型のパラメータ [1/分]（P3 だけ [mL/(µU·分²)]）
const GB11 = 110, IB11 = 15, VG11 = 112, VI11 = 12;       // 基準の血糖 [mg/dL]・インスリン [µU/mL]、広がる量 [dL]・[L]
const TS11 = 45, TM11 = 40;                               // 皮下と食事の吸収の時定数 [分]
const FLOOR11 = 85, AHEAD11 = 30;                         // ★ 安全ルールの床 [mg/dL] と、先読みの長さ [分]（模型のために決めた値）
const KP11 = 0.15, KI11 = 0.0008, KD11 = 6;                // ★ PID のゲイン（血糖の差 [mg/dL] → 注入 [mU/分]）
const U0 = NI11 * IB11 * VI11, TEND11 = 840;              // 基礎量 [mU/分]、1 日ぶんの長さ [分]（14 時間）
const MEALS11 = [[60, 40], [360, 60]];                    // ★ 食事 [時刻 分, 糖の量 g]
const NAMES11 = ['A 基礎量だけ', 'B PID', 'C PID + 安全ルール'];
let meals11 = [], gain11 = 1, lag11 = 10, seed11 = 1041, runs11 = [], play11 = 0, run11 = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { meals11 = MEALS11.map((m) => m.slice()); gain11 = 1; lag11 = 10; seed11 = 1041; run11 = true; play11 = 0; recalc11(); }
function recalc11() { runs11 = [0, 1, 2].map((m) => simulate11(m, meals11, gain11, lag11, seed11, 4)); }
// ---- 体の模型。状態 y = [G, X, I, 皮下1, 皮下2, 胃, 腸, センサ]。u は注入 [mU/分]（5 分のあいだ一定）
function body11(u, lag) { return (t, y) => [-(P1 + y[1]) * y[0] + P1 * GB11 + (800 * y[6]) / (TM11 * VG11), -P2 * y[1] + P3 * (y[2] - IB11), -NI11 * y[2] + y[4] / (TS11 * VI11), u - y[3] / TS11, (y[3] - y[4]) / TS11, -y[5] / TM11, (y[5] - y[6]) / TM11, (y[0] - y[7]) / lag]; }
function start11() { return [GB11, 0, IB11, U0 * TS11, U0 * TS11, 0, 0, GB11]; }                       // 基礎量でつり合った状態
function simulate11(mode, meals, gain, lag, seed, noiseSd) {   // mode 0 = 基礎量だけ、1 = PID、2 = PID + 安全ルール
  rngPush(seed); let y = start11(), o = { G: [y[0]], S: [], U: [], pred: [], held: [], fired: 0, broke: 0 }, nz = 0, sum = 0, hist = [], u = U0;
  for (let t = 0; t < TEND11; t++) {
    for (let m of meals) if (m[0] === t) y[5] += m[1];
    if (t % 5 === 0) {                   // 5 分ごと：センサを読む → 予測 → 注入を決める
      nz = 0.8 * nz + 0.6 * noiseSd * randn(); let s = y[7] + nz; hist.push(s); if (hist.length > 4) hist.shift();
      let slope = hist.length > 1 ? (hist[hist.length - 1] - hist[0]) / (5 * (hist.length - 1)) : 0, pred = s + slope * AHEAD11, hold = false; u = U0;
      if (mode > 0) { let e = s - GB11; u = clampv(U0 + gain * (KP11 * e + sum + KD11 * slope), 0, 150); if (u > 0 && u < 150) sum = clampv(sum + KI11 * e * 5, -U0, 60); }
      if (mode === 2 && pred < FLOOR11) { u = 0; hold = true; o.fired++; }                             // 安全ルール：床を下まわりそうなら全部止める
      if (pred < FLOOR11 && u > 0) o.broke++;
      o.S.push(s); o.U.push(u); o.pred.push(pred); o.held.push(hold);
    }
    y = rk4Step(body11(u, lag), y, t, 1); y[0] = Math.max(5, y[0]); o.G.push(y[0]);
  }
  rngPop(); o.max = Math.max(...o.G); o.min = Math.min(...o.G); let inR = o.G.filter((g) => g >= 70 && g <= 180).length; o.inside = inR / o.G.length; o.total = sumOf(o.U) * 5 / 1000; return o;
}

function clock11(t) { let h = 7 + Math.floor(t / 60), m = Math.floor(t % 60); return h + ':' + String(m).padStart(2, '0'); }
function geo11() { return { x: 80, y: 130, w: width - 430, h: 290, x0: 0, x1: TEND11, y0: 40, y1: 320 }; }
function draw() {
  dawnBg();
  hudTitle('体の中のループを閉じる：センサ → 制御 → ポンプ（模型・治療の参考にしない）', 'クリック 食事を足す（50 g）　C 食事を消す　↑↓ PID の強さ（× ' + fmtN(gain11, 2) + '）　← → センサの遅れ（' + lag11 + ' 分）　N 雑音の種　スペース 止める　R 最初から　S 画像を保存');
  if (run11) play11 = (play11 + Math.min(deltaTime, 100) * 0.06) % (TEND11 + 120); let now = Math.min(TEND11, Math.floor(play11)), col = [AMBR, SKYC, MINT];
  // ---- 上：血糖
  let g = geo11(); plotAxes(g, '', '血糖 G [mg/dL]（模型）', [], [70, 110, 180, 250]);
  noStroke(); fill(...MINT, 18); rect(g.x, gY(g, 180), g.w, gY(g, 70) - gY(g, 180)); stroke(...BADC, 130); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, FLOOR11), g.x + g.w, gY(g, FLOOR11)); drawingContext.setLineDash([]);
  note('安全ルールの床 ' + FLOOR11, g.x + g.w - 130, gY(g, FLOOR11) - 5, BADC, 12);
  runs11.forEach((r, k) => { drawCurve(g, r.G, [...col[k], 70], 1.5); drawCurve(g, r.G.slice(0, now + 1), col[k], 2.5); });
  for (let m of meals11) { let x = gX(g, m[0]); stroke(...MAGE); strokeWeight(2); line(x, g.y + g.h - 16, x, g.y + g.h); note('食事 ' + m[1] + ' g', x + 4, g.y + g.h - 6, MAGE, 12); }
  // ---- 中：注入
  let g2 = { x: g.x, y: 470, w: g.w, h: 150, x0: 0, x1: TEND11, y0: 0, y1: 150 }; plotAxes(g2, '時刻', 'インスリンの注入 [mU/分]（模型）', [], [0, 18, 75, 150]); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let h = 0; h <= 14; h += 2) text(clock11(h * 60), gX(g2, h * 60), g2.y + g2.h + 4); textAlign(LEFT, BASELINE);
  let held = runs11[2].held; noStroke(); fill(...BADC, 45); for (let i = 0; i < held.length; i++) if (held[i]) { let j = i; while (j < held.length && held[j]) j++; rect(gX(g2, i * 5), g2.y, (((j - i) * 5) / TEND11) * g2.w, g2.h); i = j; }
  runs11.forEach((r, k) => { let i1 = Math.floor(now / 5) + 1, xs = r.U.map((_, i) => i * 5); drawCurve(g2, r.U, [...col[k], 60], 1.2, xs); drawCurve(g2, r.U.slice(0, i1), col[k], 2, xs); });
  stroke(...INK); strokeWeight(1); line(gX(g, now), g.y, gX(g, now), g.y + g.h); line(gX(g2, now), g2.y, gX(g2, now), g2.y + g2.h);
  note('うすい赤：C の安全ルールが注入を止めた時間', g2.x, 662, DIMC, 13);
  note('注入してから効くまでに 1 時間以上かかる（皮下の吸収 + 効き目の遅れ）。だから、測ってから直すだけでは、効きすぎ・下がりすぎが起きやすい', 80, 696, DIMC, 13);
  note('数字も体の模型も、学習用に単純にしたものです。診断・治療・健康の判断には使えません', 80, 722, AMBR, 13);
  // ---- 右：成績
  let tx = width - 310, i5 = clampv(Math.floor(now / 5), 0, runs11[0].U.length - 1); note(clock11(now), tx, 142, INK, 22);
  runs11.forEach((r, k) => { let y = 176 + k * 142; note(NAMES11[k], tx, y, col[k], 16); note('いま ' + fmtN(r.G[now], 0) + ' mg/dL　注入 ' + fmtN(r.U[i5], 0) + ' mU/分', tx, y + 24, INK, 14); note('最高 ' + fmtN(r.max, 0) + '　最低 ' + fmtN(r.min, 0) + ' mg/dL', tx, y + 46, DIMC, 13); note('70〜180 の間の時間 ' + fmtN(100 * r.inside, 0) + ' %', tx, y + 66, DIMC, 13); note('注入の合計 ' + fmtN(r.total, 1) + ' U（14 時間）', tx, y + 86, DIMC, 13); });
  note('床を下まわる予測のときに注入した回数', tx, 612, INK, 13); note('B：' + runs11[1].broke + ' 回　C：' + runs11[2].broke + ' 回（止めた ' + runs11[2].fired + ' 回）', tx, 634, INK, 14);
  drawSelfTest();
}
function mousePressed() { let g = geo11(); if (mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y && mouseY < g.y + g.h && meals11.length < 8) { meals11.push([Math.round(((mouseX - g.x) / g.w) * TEND11), 50]); recalc11(); } }
function keyPressed() {
  if (key === UP_ARROW) { gain11 = Math.min(3, gain11 + 0.25); recalc11(); }
  if (key === DOWN_ARROW) { gain11 = Math.max(0, gain11 - 0.25); recalc11(); }
  if (key === RIGHT_ARROW) { lag11 = Math.min(40, lag11 + 5); recalc11(); }
  if (key === LEFT_ARROW) { lag11 = Math.max(5, lag11 - 5); recalc11(); }
  if (key === 'c' || key === 'C') { meals11 = []; recalc11(); }
  if (key === 'n' || key === 'N') { seed11++; recalc11(); }
  if (key === ' ') run11 = !run11;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('artificial_pancreas', 'png');
  return false;
}

// やってみよう
// 1. 食事のあとの山の高さと、そのあとの谷の深さを、A・B・C でくらべよう
// 2. ↑ で PID を強くすると、山は低くなる？ 谷は？ → でセンサの遅れを増やすと？
// 3. クリックで食事を続けて入れてみよう。安全ルールはいつはたらく？
// 4. ★ AHEAD11（先読み）を 0 にすると、安全ルールは間に合う？（インスリンは、止めてもしばらく効きつづける）

// ---- 自己テスト（模型の計算だけを使う）
function selfTest() {
  selfTestResults = [];
  let z = simulate11(0, [], 1, 10, 1, 0);
  check('食事も制御もなければ、14 時間ずっと基準の ' + GB11 + ' mg/dL のまま（1e-6 以内）', z.G.every((v) => near(v, GB11, 1e-6)));
  let r = [0, 1, 2].map((m) => simulate11(m, MEALS11, 1, 10, 41, 4));
  check('食事のあとの最高値：制御なし（' + fmtN(r[0].max, 0) + '）は PID（' + fmtN(r[1].max, 0) + '）より 15 以上高い', r[0].max > r[1].max + 15);
  check('安全ルールつきでは、予測が床を下まわるときの注入は 0 回（ルールは ' + r[2].fired + ' 回はたらいた。ルールなしの PID では ' + r[1].broke + ' 回）', r[2].broke === 0 && r[2].fired > 0 && r[1].broke > 0);
  check('安全ルールつきの最低値（' + fmtN(r[2].min, 0) + '）は、PID だけ（' + fmtN(r[1].min, 0) + '）より高い', r[2].min > r[1].min + 1);
  let s = [0, 0, 0, 0, 0, 50, 0, 0], area = 0; for (let t = 0; t < 1200; t++) { let a = s[6]; s = rk4Step(body11(0, 10), s, t, 1); area += (a + s[6]) / 2 / TM11; }
  check('食べた 50 g は、時間をかけて全部吸収される（吸収の速さの合計 = ' + fmtN(area, 2) + ' g）', near(area, 50, 0.05));
  let run = (dt) => { let y = start11(); y[5] = 60; for (let k = 0; k < 240 / dt; k++) y = rk4Step(body11(U0, 10), y, 0, dt); return y[0]; };
  check('刻み 1 分と 0.25 分の答えの差は 0.001 mg/dL より小さい（RK4）', Math.abs(run(1) - run(0.25)) < 1e-3 && Math.abs(run(1) - GB11) > 1);
  check('同じ種なら同じ結果、ちがう種なら別の結果', intHash([r[1].G]) === intHash([simulate11(1, MEALS11, 1, 10, 41, 4).G]) && intHash([r[1].G]) !== intHash([simulate11(1, MEALS11, 1, 10, 42, 4).G]));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 微分方程式の道具：4 次のルンゲ–クッタ法（RK4、固定刻み dt）
function rk4Step(f, y, t, dt) {        // f(t, y) は変化の速さの配列を返す
  let n = y.length, k1 = f(t, y), k2 = f(t + dt / 2, y.map((v, i) => v + (dt / 2) * k1[i])), k3 = f(t + dt / 2, y.map((v, i) => v + (dt / 2) * k2[i])), k4 = f(t + dt, y.map((v, i) => v + dt * k3[i])), o = new Array(n);
  for (let i = 0; i < n; i++) o[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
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
