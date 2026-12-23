// ============================================
// 14 筋電で手を動かす ─ 筋電で動く手（筋電義手）の考え方。前腕の 2 つの筋（曲げる筋・伸ばす筋）の筋電図から、「閉じる・開く・休む」を読み取る。
// ①合成筋電図 2 チャンネル（1000 Hz、運動単位 30 個ずつ + となりの筋の混信 + 雑音）→ ②後ろ W ミリ秒の RMS → ③対数をとって 2 つの数の点に
// → ④前もって測った 3 つの集まりの中心の、いちばん近いものに決める（最近傍の中心）→ ⑤ 2 回つづけて同じなら採用。25 ms ごとに判断
// 窓 W が長い → まちがいは減るが、遅れる。短い → 速いが、まちがえる（03 と同じ入れ替わり）
// ← 押している間 閉じる　→ 押している間 開く（何もしないと自動の台本）　↑ ↓ 窓 W　C 混信の大きさ　N 種　S 画像を保存
// ============================================

const NU14 = 30, HOP14 = 25;             // 1 つの筋の単位の数、判断の間隔 [ms]
const WINS14 = [25, 50, 100, 150, 200, 300, 400];   // ★ 窓の長さ [ms]
const NAMES14 = ['休む', '閉じる', '開く'], EFF14 = 0.35, REST14 = 0.012, NOISE14 = 0.012;   // ★ 力を入れたときの指令、休みの指令、計測の雑音 [mV]
const RISE14 = 0.06;                     // 指令が立ち上がる時定数 [s]
let win14 = 3, cross14 = 0.15, seed14 = 5, live14 = null, cents14 = null, held14 = [false, false], tKey14 = -99, openA14 = 0.5, trace14 = [], conf14 = null, lags14 = [], chg14 = null, bars14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeArm14(seed) {               // 2 つの筋の「生きた」合成筋電図。1 ms ずつ進められる
  let pools = [makePool(NU14, 50), makePool(NU14, 51)]; rngPush(seed);
  let a = { pools, tabs: pools.map((p) => p.map(muapTable)), ph: pools.map((p) => p.map(() => rnd())), nx: pools.map((p) => p.map(() => 1)), e: [REST14, REST14], ring: [new Float64Array(64), new Float64Array(64)], n: 0, hist: [new Float64Array(512), new Float64Array(512)] };
  a.rs = rngState; rngPop(); return a;
}
function stepArm14(a, intent, cr) {      // intent = 0 休む、1 閉じる、2 開く → 2 チャンネルの電圧 [mV]
  rngPush(a.rs); let raw = [0, 0];
  for (let m = 0; m < 2; m++) {
    a.e[m] += ((intent === m + 1 ? EFF14 : REST14) - a.e[m]) * (1 - Math.exp(-1 / (FS * RISE14)));
    for (let i = 0; i < NU14; i++) {
      let r = rateOf(a.pools[m][i], a.e[m]); if (r === 0) continue; a.ph[m][i] += r / FS;
      if (a.ph[m][i] >= a.nx[m][i]) { a.ph[m][i] -= a.nx[m][i]; a.nx[m][i] = 1 + ISI_CV * clampv(randn(), -3, 3); let tb = a.tabs[m][i]; for (let k = 0; k < tb.length; k++) a.ring[m][(a.n + k) & 63] += tb[k]; }
    }
    raw[m] = a.ring[m][a.n & 63]; a.ring[m][a.n & 63] = 0;
  }
  let v = [raw[0] + cr * raw[1] + NOISE14 * randn(), raw[1] + cr * raw[0] + NOISE14 * randn()];
  a.hist[0][a.n & 511] = v[0]; a.hist[1][a.n & 511] = v[1]; a.n = (a.n + 1) % 5120000; a.rs = rngState; rngPop(); return v;
}
function feature14(a, W) { return [0, 1].map((c) => { let s = 0; for (let k = 1; k <= W; k++) { let v = a.hist[c][(a.n - k + 5120000) & 511]; s += v * v; } return Math.log10(Math.sqrt(s / W) + 1e-6); }); }   // 後ろ W 点の RMS の対数
function calibrate14(seed, W, cr) {      // 前もっての測定：3 つの動作を 2.5 秒ずつ → 特徴の平均（中心）
  let a = makeArm14(seed), out = []; for (let c = 0; c < 3; c++) { let s = [0, 0], n = 0; for (let k = 0; k < 2500; k++) { stepArm14(a, c, cr); if (k > 700 && k % HOP14 === 0) { let f = feature14(a, W); s[0] += f[0]; s[1] += f[1]; n++; } } out.push([s[0] / n, s[1] / n]); }
  return out;
}
function nearest14(f, cs) { let b = 0, bd = 1e9; cs.forEach((c, i) => { let d = (f[0] - c[0]) ** 2 + (f[1] - c[1]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }
function decide14(s, f, cs) { let c = nearest14(f, cs); if (c === s.prev) s.now = c; s.prev = c; return s.now; }   // 2 回つづけて同じなら採用
function script14(t) { let q = t % 8; return q < 1 ? 0 : q < 2.6 ? 1 : q < 3.6 ? 0 : q < 5.2 ? 2 : q < 6 ? 1 : q < 7 ? 2 : 0; }   // 自動の台本（8 秒でくり返し）
function runScript14(seed, W, cr, cs, dur) {   // 台本どおりに動かして、正しさと遅れを調べる
  let a = makeArm14(seed), s = { prev: 0, now: 0 }, last = 0, tc = 0, ok = 0, n = 0, okS = 0, nS = 0, lag = [], wait = false;
  for (let k = 0; k < dur * FS; k++) {
    let it = script14(k / FS); if (it !== last) { last = it; tc = k; wait = true; } stepArm14(a, it, cr);
    if (k % HOP14 === 0 && k > W) { let d = decide14(s, feature14(a, W), cs), hit = d === it; n++; if (hit) ok++; if (k - tc > 500) { nS++; if (hit) okS++; } if (wait && hit) { lag.push(k - tc); wait = false; } }
  }
  return { all: ok / n, steady: okS / nS, lag: meanOf(lag), nLag: lag.length, nS };
}
function reset14() { live14 = makeArm14(seed14 * 100); live14.d = { prev: 0, now: 0 }; live14.clock = 0; live14.acc = 0; live14.it = 0; for (let k = 0; k < 500; k++) stepArm14(live14, 0, cross14); cents14 = calibrate14(seed14 * 100 + 7, WINS14[win14], cross14); conf14 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; lags14 = []; trace14 = []; chg14 = null; bars14 = []; }

function draw() {
  boardBg();
  let W = WINS14[win14], a = live14, user = held14[0] || held14[1], auto = !user && frameCount / 60 - tKey14 > 4; a.acc += Math.min(deltaTime, 50);
  while (a.acc >= 1) {
    a.acc -= 1; let it = auto ? script14(a.clock / 1000) : held14[0] ? 1 : held14[1] ? 2 : 0; if (it !== a.it) { a.it = it; chg14 = a.clock; }
    let v = stepArm14(a, it, cross14); trace14.push(v[0], v[1]); if (trace14.length > 8000) trace14.splice(0, 2000); a.clock++;
    if (a.clock % HOP14 === 0) { a.f = feature14(a, W); let d = decide14(a.d, a.f, cents14); conf14[it][d]++; if (chg14 !== null && d === it) { lags14.push(a.clock - chg14); if (lags14.length > 12) lags14.shift(); chg14 = null; } bars14.push([it, d]); if (bars14.length > 120) bars14.shift(); }
  }
  let d = a.d.now; openA14 += ((d === 1 ? 0 : d === 2 ? 1 : openA14) - openA14) * 0.12;       // 閉じる・開くの間だけ指が動き、休むなら止まる
  hudTitle('筋電で手を動かす：2 つの筋の筋電図 → 特徴 → 判別 → 手', '← 押している間 閉じる　→ 押している間 開く　' + (auto ? '（いまは自動の台本）' : '（いまは自分のキー）') + '　↑↓ 窓 W = ' + W + ' ms　C 混信 ' + fmtN(cross14 * 100, 0) + ' %　N 種 ' + seed14 + '　S 画像を保存');
  // ---- 左上：2 チャンネルの筋電図（3 秒）
  let ns = trace14.length / 2, i0 = Math.max(0, ns - 3000), nm = ['ch1 曲げる筋 [mV]', 'ch2 伸ばす筋 [mV]'];
  for (let c = 0; c < 2; c++) { let g = { x: 80, y: 150 + c * 130, w: 560, h: 90, x0: -3, x1: 0, y0: -1, y1: 1 }, p = []; plotAxes(g, '', nm[c], c ? [-3, -2, -1, 0] : [], [-1, 0, 1]); for (let i = i0; i < ns; i += 3) p.push([gX(g, (i - ns) / 1000), gY(g, trace14[2 * i + c])]); stroke(...(c ? VIOC : GRNC)); strokeWeight(1.2); polyline(p); noStroke(); fill(255, 255, 255, 25); let w = W / 3000 * g.w; rect(g.x + g.w - w, g.y, w, g.h); }
  // ---- 左中：意図と判断の帯
  let col = [LINEC, GRNC, VIOC]; note('つもり', 34, 430, DIMC, 12); note('判断', 34, 456, DIMC, 12); noStroke(); bars14.forEach((b, i) => { let x = 80 + (i + 120 - bars14.length) * 560 / 120; fill(...col[b[0]]); rect(x, 418, 5, 16); fill(...(b[0] === b[1] ? col[b[1]] : REDC)); rect(x, 444, 5, 16); }); note('緑 = 閉じる　紫 = 開く　暗い = 休む　赤 = つもりとちがう判断', 80, 480, DIMC, 12);
  // ---- 左下：混同行列
  note('つもり（縦）と判断（横）の回数', 80, 520, INK, 13); for (let i = 0; i < 3; i++) { noteC(NAMES14[i], 190 + i * 70, 540, DIMC, 12); noteR(NAMES14[i], 148, 566 + i * 30, DIMC, 12); let t = Math.max(1, sumOf(conf14[i])); for (let j = 0; j < 3; j++) { let q = conf14[i][j] / t; noStroke(); fill(...(i === j ? GRNC : REDC), 30 + 190 * q); rect(157 + j * 70, 550 + i * 30, 66, 26, 3); noteC(String(conf14[i][j]), 190 + j * 70, 568 + i * 30, INK, 13); } }
  let ok = conf14[0][0] + conf14[1][1] + conf14[2][2], tot = sumOf(conf14.map(sumOf));
  note('合っている割合 ' + (tot ? fmtN(ok / tot * 100, 0) : '—') + ' %', 400, 566, INK, 15); note('（切りかえの遅れもまちがいに数える）', 400, 586, DIMC, 12); note('判別の遅れ 平均 ' + (lags14.length ? fmtN(meanOf(lags14), 0) + ' ms' : '—'), 400, 618, YELC, 15); note('（つもりが変わってから、判断が追いつくまで）', 400, 638, DIMC, 12);
  // ---- 右上：特徴の平面
  let g = { x: 730, y: 150, w: 230, h: 230, x0: -2.2, x1: 0.2, y0: -2.2, y1: 0.2 }; plotAxes(g, 'log₁₀ RMS（ch1）', 'log₁₀ RMS（ch2）', [-2, -1, 0], [-2, -1, 0]);
  noStroke(); for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { let f = [g.x0 + (i + 0.5) / 10, g.y0 + (j + 0.5) / 10], c = nearest14(f, cents14); fill(col[c][0], col[c][1], col[c][2], c ? 38 : 60); rect(g.x + i * g.w / 24, g.y + g.h - (j + 1) * g.h / 24, g.w / 24 + 0.5, g.h / 24 + 0.5); }
  cents14.forEach((c, i) => { stroke(...INK); strokeWeight(1.5); fill(...col[i]); circle(gX(g, c[0]), gY(g, c[1]), 14); note(NAMES14[i], gX(g, c[0]) + 10, gY(g, c[1]) + 4, INK, 12); }); if (a.f) { noStroke(); fill(...YELC); circle(gX(g, a.f[0]), gY(g, a.f[1]), 11); }
  drawHand14(1110, 330, openA14, d); noteC('判断：' + NAMES14[d], 1110, 480, d === a.it ? INK : REDC, 22); noteC('つもり：' + NAMES14[a.it], 1110, 508, DIMC, 15);
  note('黄色の点 = いまの特徴。3 つの中心のうち、いちばん近いところに決める', 730, 560, DIMC, 13); note('窓を短くすると黄色の点がふらつき、長くするとゆっくり動く', 730, 582, DIMC, 13); note('混信を大きくすると、3 つの中心が近づいて見分けにくくなる', 730, 604, DIMC, 13); note('考え方だけの模型。本物の義手は、もっと多くの動作・電極・安全のしくみをもつ', 730, 640, DIMC, 13);
  toyNote(); drawSelfTest();
}
function drawHand14(x, y, o, d) {        // 正面から見た手。o = 0 にぎる、1 開く
  stroke(...INK); strokeWeight(2); fill(...(d === 1 ? [70, 110, 84] : d === 2 ? [88, 80, 120] : PANEL)); rect(x - 48, y - 10, 96, 90, 18); rect(x - 32, y + 80, 64, 46, 8);
  for (let i = 0; i < 4; i++) { let bx = x - 36 + i * 24, L = [62, 74, 70, 54][i], a = (i - 1.5) * 0.13 * o, h = 18 + (L - 18) * o; push(); translate(bx, y - 4); rotate(a); rect(-10, -h, 20, h + 6, 9); if (o < 0.5) line(-6, -h + 12, 6, -h + 12); pop(); }
  push(); translate(x + 46, y + 44); rotate(-1.9 + 0.0 + 0.95 * o + (1 - o) * 0.1); rect(-11, 0 - 4, 22, 1, 1); rect(-11, -(24 + 34 * o), 22, 28 + 34 * o, 10); pop();
}

function keyPressed() {
  if (key === LEFT_ARROW) { held14[0] = true; tKey14 = frameCount / 60; }
  if (key === RIGHT_ARROW) { held14[1] = true; tKey14 = frameCount / 60; }
  let old = [win14, cross14, seed14].join();
  if (key === UP_ARROW) win14 = Math.min(WINS14.length - 1, win14 + 1);
  if (key === DOWN_ARROW) win14 = Math.max(0, win14 - 1);
  if (key === 'c' || key === 'C') cross14 = cross14 > 0.75 ? 0 : +(cross14 + 0.15).toFixed(2);
  if (key === 'n' || key === 'N') seed14 = seed14 % 9 + 1;
  if (old !== [win14, cross14, seed14].join()) reset14();
  if (key === 's' || key === 'S') saveCanvas('myoelectric_hand', 'png');
  return false;
}
function keyReleased() {
  if (key === LEFT_ARROW) { held14[0] = false; tKey14 = frameCount / 60; }
  if (key === RIGHT_ARROW) { held14[1] = false; tKey14 = frameCount / 60; }
  return false;
}

// やってみよう
// 1. ← と → を押したり離したりして、手を動かそう。どれくらい遅れて感じる？（数字は左下）
// 2. ↓ で窓を 25 ms にすると、速くなる代わりに何が起きる？ 400 ms では？ 使いやすいのはどこ？
// 3. C で混信を 75 % にすると、3 つの中心の間はどうなる？ まちがいは増える？
// 4. ★ EFF14 を 0.1（弱い力）にすると、「休む」と見分けられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cs = calibrate14(907, 150, 0.15), r = runScript14(301, 150, 0.15, cs, 16);
  check('力が一定の間の判断：' + fmtN(r.steady * 100, 1) + ' % 正しい（> 90 %、' + r.nS + ' 回。練習とは別の種）', r.steady > 0.9 && r.nS > 200);
  check('切りかえの間もふくめると ' + fmtN(r.all * 100, 0) + ' %：遅れのぶん下がる', r.all < r.steady && r.all > 0.6);
  let c1 = calibrate14(907, 50, 0.15), c2 = calibrate14(907, 400, 0.15), a = runScript14(301, 50, 0.15, c1, 16), b = runScript14(301, 400, 0.15, c2, 16);
  check('窓が長いほど遅れる：50 ms で ' + fmtN(a.lag, 0) + '、400 ms で ' + fmtN(b.lag, 0) + ' ms', b.lag > a.lag + 40 && a.nLag >= 8 && b.nLag >= 8);
  let sp = (W) => { let x = makeArm14(11), v = []; for (let k = 0; k < 5000; k++) { stepArm14(x, 1, 0.15); if (k > 900 && k % HOP14 === 0) v.push(feature14(x, W)[0]); } let m = meanOf(v); return Math.sqrt(meanOf(v.map((q) => (q - m) ** 2))); }, s1 = sp(50), s2 = sp(400);
  check('窓が短いほど特徴がふらつく（' + fmtN(s1, 3) + ' > ' + fmtN(s2, 3) + '）', s1 > 1.5 * s2 && s2 > 0);
  check('中心の位置：「閉じる」は ch1、「開く」は ch2 が大きく、「休む」は両方小さい', cs[1][0] > cs[1][1] + 0.3 && cs[2][1] > cs[2][0] + 0.3 && cs[0][0] < cs[1][0] - 0.5 && cs[0][1] < cs[2][1] - 0.5);
  let far = (q) => Math.hypot(q[1][0] - q[2][0], q[1][1] - q[2][1]); check('混信が大きいと、「閉じる」と「開く」の中心が近づく', far(calibrate14(907, 150, 0.75)) < 0.6 * far(cs));
  let h = (s) => { let x = makeArm14(s), v = []; for (let k = 0; k < 600; k++) v.push(stepArm14(x, 1, 0.15)[0]); return valHash(v); }; check('同じ種 → 同じ筋電図、ちがう種 → ちがう筋電図', h(3) === h(3) && h(3) !== h(4));
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 運動単位の道具（模型）：番号 i = 0（小さい）〜 n − 1（大きい）。指令の強さ e は 0〜1
// 参加するしきい値、単収縮の大きさ、MUAP の大きさは、番号とともに指数関数で大きくなる。大きい単位ほど数が少ない、を表す決まった形
const FS = 1000;                         // 標本化周波数 [Hz]
const THR_LO = 0.02, THR_HI = 0.60;      // ★ いちばん小さい／大きい単位が参加する指令の強さ
const RATE_MIN = 8, RATE_MAX = 35, RATE_GAIN = 45;   // ★ 参加した直後の発火 [回/s]、上限、指令 1 あたりの増え方
const ISI_CV = 0.15;                     // ★ 発火の間隔のばらつき（標準偏差 ÷ 平均）
function makePool(n, seed) {             // n 個の運動単位の表
  rngPush(seed); let out = [];
  for (let i = 0; i < n; i++) {
    let q = n > 1 ? i / (n - 1) : 0;
    out.push({
      thr: THR_LO * Math.pow(THR_HI / THR_LO, q),              // 参加する指令の強さ
      tw: 5 * Math.pow(40, q),                                 // 単収縮の山の力 [mN]（5〜200）
      tc: 0.090 * Math.pow(1 / 3, q),                          // 山までの時間 [s]（小さい単位は遅い 90 ms、大きい単位は速い 30 ms）
      amp: 0.03 * Math.pow(12, q) * (0.8 + 0.4 * rnd()),       // MUAP の高さ [mV]（電極までの距離のちがいで ± 20 %）
      wid: 0.0016 + 0.0010 * rnd(),                            // MUAP の幅 [s]（山と谷が ± wid の位置）
      sgn: rnd() < 0.5 ? 1 : -1,                               // 山が先か、谷が先か
    });
  }
  rngPop(); return out;
}
function rateOf(u, e) { return e < u.thr ? 0 : Math.min(RATE_MAX, RATE_MIN + RATE_GAIN * (e - u.thr)); }   // 指令 e での発火 [回/s]
function muap(u, t) {                    // MUAP の形 [mV]：山と谷が 1 つずつの二相性の波（ガウス関数の微分）。面積は 0
  let z = t / u.wid; return -u.sgn * u.amp * z * Math.exp(0.5 - 0.5 * z * z);
}
function muapTable(u) { let m = Math.ceil(5 * u.wid * FS), a = []; for (let k = -m; k <= m; k++) a.push(muap(u, k / FS)); return a; }   // まん中が t = 0
function spikeTrain(u, driveFn, nSamp) { // 発火した標本の番号の列。「発火の速さ」を足していき、1（± ばらつき）に届いたら発火
  let out = [], ph = rnd(), nxt = 1;
  for (let i = 0; i < nSamp; i++) {
    let r = rateOf(u, driveFn(i / FS)); ph += r / FS;
    if (ph >= nxt) { out.push(i); ph -= nxt; nxt = 1 + ISI_CV * clampv(randn(), -3, 3); }
  }
  return out;
}
function trainWave(u, spikes, nSamp) {   // 1 つの単位の MUAP の列 [mV]
  let y = new Float64Array(nSamp), tb = muapTable(u), m = (tb.length - 1) / 2;
  for (let s of spikes) for (let k = 0; k < tb.length; k++) { let i = s + k - m; if (i >= 0 && i < nSamp) y[i] += tb[k]; }
  return y;
}
function rmsOf(a, i0, i1) { i0 = i0 || 0; i1 = i1 === undefined ? a.length : i1; let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return i1 > i0 ? Math.sqrt(s / (i1 - i0)) : 0; }
