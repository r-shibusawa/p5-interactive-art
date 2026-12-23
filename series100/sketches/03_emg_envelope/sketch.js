// ============================================
// 03 筋電図から力の目安へ ─ 筋電図は 0 をはさんで正負にゆれるので、そのまま平均すると 0。まず絶対値をとり（全波整流）、それをならす。
// ならし方：①1 次のローパス（時定数 τ）y ← y + (1 − e^(−1/(fs·τ)))·(|x| − y)、②RMS（後ろ τ 秒の 2 乗平均の平方根）。
// τ が長い → なめらか、でも遅れる。τ が短い → 速い、でもざわつく。どちらもよくすることはできない（入れ替わりの関係）
// フィルタと特徴量の基本はシリーズ 96。合成信号：運動単位 60 個、1000 Hz、mV。力 = 単収縮の和
// ← → 時定数 τ　M ローパス ⇔ RMS　N 種を変える　スペース 止める／動かす　S 画像を保存
// ============================================

const DUR03 = 8, POOL03 = 60;            // ★ 記録の長さ [s]、運動単位の数
const TAUS03 = [0.01, 0.02, 0.04, 0.08, 0.15, 0.3, 0.6];
const BURSTS03 = [[1.0, 2.2, 0.35], [3.0, 4.0, 0.8], [4.9, 5.2, 0.6], [5.9, 7.2, 0.55]];   // ★ 力を入れる区間 [始まり, 終わり, 強さ]
let ti03 = 3, mode03 = 0, seed03 = 4, tNow03 = 0, paused03 = false, rec03 = null, env03 = null, trade03 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function cmd03(t) { for (let b of BURSTS03) if (t >= b[0] && t < b[1]) return b[2]; return 0; }
function rectify(x) { return Float64Array.from(x, Math.abs); }
function lowpass1(x, tau) { let a = 1 - Math.exp(-1 / (FS * tau)), y = new Float64Array(x.length), s = 0; for (let i = 0; i < x.length; i++) { s += a * (x[i] - s); y[i] = s; } return y; }
function movRms(x, tau) { let m = Math.max(1, Math.round(tau * FS)), y = new Float64Array(x.length), s = 0; for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= m) s -= x[i - m] * x[i - m]; y[i] = Math.sqrt(Math.max(0, s) / m); } return y; }
function envelopeOf(x, tau, md) { return md === 0 ? lowpass1(rectify(x), tau) : movRms(x, tau); }
function qualityOf(tau, md) {            // 一定の強さの収縮で、ざわつき = 標準偏差 ÷ 平均、遅れ = 段の入力が 63 % に届くまで [s]
  let y = envelopeOf(rec03.flat, tau, md), a = y.slice(3 * FS), m = meanOf(a), sd = Math.sqrt(meanOf(a.map((v) => (v - m) * (v - m))));
  return { rip: m > 0 ? sd / m : 0, lag: riseTime03(tau, md) };
}
function riseTime03(tau, md) { let x = new Float64Array(4000).fill(1), y = envelopeOf(x, tau, md), k = 0; while (k < 3999 && y[k] < 1 - Math.exp(-1)) k++; return (k + 1) / FS; }   // 大きさ 1 の信号が急に始まったとき
function rebuild03() {
  let pool = makePool(POOL03, 31), n = DUR03 * FS; rngPush(seed03);
  let x = new Float64Array(n), f = new Float64Array(n), flat = new Float64Array(8000);
  for (let u of pool) {
    let sp = spikeTrain(u, cmd03, n), w = trainWave(u, sp, n), s = { x: 0, v: 0 }, k = 0;
    for (let i = 0; i < n; i++) { x[i] += w[i]; if (sp[k] === i) { twKick(s, u.tw, u.tc); k++; } twStep(s, u.tc, 1 / FS); f[i] += s.x / 1000; }
    let w2 = trainWave(u, spikeTrain(u, () => 0.6, 8000), 8000); for (let i = 0; i < 8000; i++) flat[i] += w2[i];
  }
  for (let i = 0; i < n; i++) x[i] += 0.01 * randn();                                      // 計測の雑音 0.01 mV
  rngPop(); rec03 = { x, f, flat }; reEnv03();
}
function reEnv03() { env03 = envelopeOf(rec03.x, TAUS03[ti03], mode03); trade03 = TAUS03.map((t) => qualityOf(t, mode03)); }

function draw() {
  boardBg();
  if (!paused03) tNow03 = (tNow03 + Math.min(deltaTime, 50) / 1000) % DUR03;
  let tau = TAUS03[ti03], q = trade03[ti03];
  hudTitle('筋電図から力の目安へ：絶対値をとって、ならす', '← → 時定数 τ = ' + fmtN(tau * 1000, 0) + ' ms　M ならし方：' + (mode03 === 0 ? '全波整流 → 1 次ローパス' : 'RMS（後ろ τ 秒）') + '　N 種 ' + seed03 + '　スペース 止める／動かす　S 画像を保存');
  let xt = [0, 1, 2, 3, 4, 5, 6, 7, 8], gs = [['① 筋電図 x [mV]', -2, 2, [-2, 0, 2]], ['② 絶対値 |x|（全波整流）[mV] と、ならした包絡線', 0, 2, [0, 1, 2]], ['③ 包絡線（オレンジ）と、指令（黄）・力（緑）。それぞれの最大を 1 にして重ねた', 0, 1.1, [0, 0.5, 1]]];
  let tops = [150, 345, 540], cut = Math.floor(tNow03 * FS), g = [];
  for (let k = 0; k < 3; k++) { g[k] = { x: 80, y: tops[k], w: 800, h: 140, x0: 0, x1: DUR03, y0: gs[k][1], y1: gs[k][2] }; plotAxes(g[k], k === 2 ? '時間 [s]' : '', gs[k][0], xt, gs[k][3]); }
  minmaxStrip03(g[0], rec03.x, SKYC); minmaxStrip03(g[1], rectify03c, [90, 130, 150]);
  let line3 = (gg, arr, sc, col, sw) => { let pts = []; for (let i = 0; i < arr.length; i += 10) pts.push([gX(gg, i / FS), gY(gg, arr[i] * sc)]); stroke(...col); strokeWeight(sw); polyline(pts); };
  line3(g[1], env03, 1, ORGC, 2.5);
  let me = Math.max(1e-9, ...sub03(env03)), mf = Math.max(1e-9, ...sub03(rec03.f));
  drawFn(g[2], (t) => cmd03(t) / 0.8, [YELC[0], YELC[1], YELC[2], 170], 1.5, 800); line3(g[2], rec03.f, 1 / mf, GRNC, 2); line3(g[2], env03, 1 / me, ORGC, 2.5);
  stroke(...INK); strokeWeight(1); for (let k = 0; k < 3; k++) line(gX(g[k], tNow03), g[k].y, gX(g[k], tNow03), g[k].y + g[k].h);
  // ---- 右：入れ替わりの図
  let g4 = { x: 960, y: 150, w: 270, h: 250, x0: 0, x1: 0.62, y0: 0, y1: 0.8 };
  plotAxes(g4, '遅れ [s]（63 % に届くまで）', 'ざわつき（標準偏差 ÷ 平均）', [0, 0.2, 0.4, 0.6], [0, 0.2, 0.4, 0.6, 0.8]);
  stroke(...DIMC); strokeWeight(1.5); polyline(trade03.map((v) => [gX(g4, v.lag), gY(g4, v.rip)]));
  trade03.forEach((v, i) => { noStroke(); fill(...(i === ti03 ? ORGC : DIMC)); circle(gX(g4, v.lag), gY(g4, v.rip), i === ti03 ? 13 : 7); });
  note('τ = ' + fmtN(tau * 1000, 0) + ' ms', 960, 476, ORGC, 18);
  note('遅れ ' + fmtN(q.lag * 1000, 0) + ' ms', 960, 506, INK, 15); note('ざわつき ' + fmtN(q.rip * 100, 0) + ' %', 960, 530, INK, 15);
  note('いまの値　包絡線 ' + fmtN(env03[cut], 2) + ' mV', 960, 570, ORGC, 14); note('　　　　　力 ' + fmtN(rec03.f[cut], 1) + ' N', 960, 592, GRNC, 14);
  note('左下の点ほどよい。でも点は 1 本の', 960, 630, DIMC, 13); note('曲線の上しか動けない', 960, 648, DIMC, 13);
  note('力も筋電図より遅れて出る（単収縮に時間がかかるため）', 80, 736, DIMC, 13);
  toyNote(); drawSelfTest();
}
const rectify03c = { abs: true };         // 「|x| を描く」の印
function sub03(a) { let o = []; for (let i = 0; i < a.length; i += 8) o.push(a[i]); return o; }
function minmaxStrip03(g, src, col) {     // 1 ピクセルごとに最小〜最大の縦線で描く
  stroke(...col); strokeWeight(1); let x = rec03.x, ab = src === rectify03c, m = Math.floor(x.length / g.w);
  for (let p = 0; p < g.w; p++) { let lo = 1e9, hi = -1e9; for (let i = p * m; i < (p + 1) * m; i++) { let v = ab ? Math.abs(x[i]) : x[i]; if (v < lo) lo = v; if (v > hi) hi = v; } line(g.x + p, gY(g, lo), g.x + p, gY(g, hi)); }
}

function keyPressed() {
  if (key === RIGHT_ARROW) { ti03 = Math.min(TAUS03.length - 1, ti03 + 1); reEnv03(); }
  if (key === LEFT_ARROW) { ti03 = Math.max(0, ti03 - 1); reEnv03(); }
  if (key === 'm' || key === 'M') { mode03 = 1 - mode03; reEnv03(); }
  if (key === 'n' || key === 'N') { seed03 = seed03 % 9 + 1; rebuild03(); }
  if (key === ' ') paused03 = !paused03;
  if (key === 's' || key === 'S') saveCanvas('emg_envelope', 'png');
  return false;
}

// やってみよう
// 1. τ を 10 ms と 600 ms にしてくらべよう。短い力（5 秒のところ）は、600 ms でも見える？
// 2. M で RMS に変えると、同じ τ での「遅れ」と「ざわつき」はどう変わる？
// 3. 筋電で動く手（14）には、どの τ がいい？ 筋の使いすぎを 1 日はかるなら？
// 4. 絶対値をとらずにならすとどうなる？ envelopeOf の rectify(x) を x に変えて試そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 6000, sine = new Float64Array(n), gs = new Float64Array(n); rngPush(9); for (let i = 0; i < n; i++) { sine[i] = 1.5 * Math.sin(2 * Math.PI * 83 * i / FS); gs[i] = 0.4 * randn(); } rngPop();
  let e = lowpass1(rectify(sine), 0.08), last = meanOf(Array.from(e.slice(2000)));
  check('大きさ一定の正弦波（1.5 mV）：包絡線は 2A/π = ' + fmtN(3 / Math.PI, 3) + ' に落ちつく（' + fmtN(last, 3) + '、5 % 以内）', Math.abs(last / (3 / Math.PI) - 1) < 0.05 && Math.abs(e[5999] / (3 / Math.PI) - 1) < 0.05);
  let g2 = meanOf(Array.from(lowpass1(rectify(gs), 0.15).slice(1500)));
  check('正規分布の雑音（σ = 0.4）：平均は σ·√(2/π) = ' + fmtN(0.4 * Math.sqrt(2 / Math.PI), 3) + '（' + fmtN(g2, 3) + '、5 % 以内）', Math.abs(g2 / (0.4 * Math.sqrt(2 / Math.PI)) - 1) < 0.05);
  check('RMS なら A/√2（正弦波。1 % 以内）', Math.abs(movRms(sine, 0.3)[5000] / (1.5 / Math.SQRT2) - 1) < 0.01);
  check('ローパスの遅れ（63 % に届くまで）= τ（± 1.5 ms、全部の τ で）', TAUS03.every((t) => near(riseTime03(t, 0), t, 0.0015)));
  rebuild03(); let rp = TAUS03.map((t) => qualityOf(t, 0)), ok = true; for (let k = 1; k < rp.length; k++) if (!(rp[k].rip < rp[k - 1].rip && rp[k].lag > rp[k - 1].lag)) ok = false;
  check('τ を長くすると、ざわつきは減り（' + fmtN(rp[0].rip * 100, 0) + ' → ' + fmtN(rp[6].rip * 100, 0) + ' %）、遅れは増える（入れ替わり）', ok && rp[6].rip < 0.15);
  let raw = meanOf(Array.from(rec03.flat)), rec = meanOf(Array.from(rectify(rec03.flat)));
  check('整流しないで平均すると、ほぼ 0（|x| の平均の 1 % 未満）', Math.abs(raw) < 0.01 * rec && rec > 0.05);
  let y = envelopeOf(rec03.x, 0.08, 0); check('力を入れている間（3.9 秒）の包絡線は、休み（2.9 秒）の 5 倍以上', y[3900] > 5 * y[2900] && y[2900] > 0);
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
// ---- 単収縮（1 回の発火で生まれる小さな力）：f(t) = P·(t/T)·e^(1 − t/T)。t = T で山 P になる（2 次の臨界減衰の応答）
function twitchF(t, pk, tc) { return t <= 0 ? 0 : pk * (t / tc) * Math.exp(1 - t / tc); }
function twStep(s, tc, h) {              // 発火がない h 秒ぶん進める（厳密な式。きざみによる誤差なし）。s = { x: 力, v: 力の変わる速さ }
  let e = Math.exp(-h / tc), c = s.v + s.x / tc; s.x = (s.x + c * h) * e; s.v = (s.v - c * h / tc) * e; return s;
}
function twKick(s, pk, tc) { s.v += pk * Math.E / tc; return s; }   // 発火 1 回：単収縮を 1 つ足す（力の速さがとぶ）
