// ============================================
// 08 移動平均とメディアン ─ 心電図（模型、fs = 1000 Hz）に、体の動きによる「とがった雑音」（スパイク、± 1.5 mV、模型）を乗せる。
// 移動平均（まわり L 点の平均）はスパイクを 1/L の高さにして L 点に広げるだけ。メディアン（まわり L 点を並べたまん中の値）は、
// スパイクの幅が L の半分より短ければ消してしまう。ただし L を長くしすぎると、どちらも R 波までけずる（R 波もとがっているから）
// ↑↓ 長さ L　W スパイクの幅　N 新しい雑音　スペース 止める／動かす　S 画像を保存
// ============================================

const FS08 = 1000, DUR08 = 10, SPIKE08 = 1.5, NSPIKE08 = 14;   // ★ サンプリング周波数（Hz）、長さ（秒）、スパイクの高さ（mV）、個数
const LS08 = [3, 5, 9, 15, 31, 61, 121];      // ★ えらべる長さ L（点。fs = 1000 Hz なので ms と同じ。奇数にする）
const WS08 = [1, 2, 4, 8];                    // ★ スパイクの幅（点）
let li08 = 2, wi08 = 1, seed08 = 8, run08 = true, tNow08 = 0, beats08, clean08, in08, avg08, med08, spikeAt08 = [], errA08 = [], errM08 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild08(true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function movAvg(x, L) {                  // 移動平均：まん中の点の前後 (L − 1)/2 点ずつの平均（端は端の値をくり返す）
  let n = x.length, h = (L - 1) >> 1, y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = i - h; j <= i + h; j++) s += x[j < 0 ? 0 : j >= n ? n - 1 : j]; y[i] = s / L; }
  return y;
}
function movMed(x, L) {                  // メディアン：同じ L 点を小さい順に並べて、まん中の値を取る
  let n = x.length, h = (L - 1) >> 1, y = new Float64Array(n), w = new Float64Array(L);
  for (let i = 0; i < n; i++) { for (let j = 0; j < L; j++) { let k = i - h + j; w[j] = x[k < 0 ? 0 : k >= n ? n - 1 : k]; } w.sort(); y[i] = w[h]; }
  return y;
}
function spiky08(seed, wid) {            // 心電図 + 小さな白色雑音（0.02 mV）+ スパイク。スパイクの位置も返す
  let n = FS08 * DUR08, beats = beatTimes(DUR08, 72, 0.03, 8), c = ecgWave(n, FS08, beats), x = new Float64Array(n), nz = whiteNoise(n, seed + 100), at = [];
  for (let i = 0; i < n; i++) x[i] = c[i] + 0.02 * nz[i];
  rngPush(seed);
  for (let k = 0; k < NSPIKE08; k++) { let i = 300 + rndInt(n - 600), sg = rnd() < 0.5 ? -1 : 1; at.push(i); for (let j = 0; j < wid; j++) x[i + j] += sg * SPIKE08; }
  rngPop();
  return { beats, c, x, at };
}
function errRms08(y, c) { let s = 0, n = c.length; for (let i = 200; i < n - 200; i++) s += (y[i] - c[i]) * (y[i] - c[i]); return Math.sqrt(s / (n - 400)); }   // きれいな心電図との差の RMS（mV）
function rHeight08(y, beats) { let s = 0; for (let tb of beats) { let i = Math.round(tb * FS08), m = -Infinity; for (let j = i - 20; j <= i + 20; j++) m = Math.max(m, y[j]); s += m; } return s / beats.length; }
function rebuild08(all) {
  let p = spiky08(seed08, WS08[wi08]); beats08 = p.beats; clean08 = p.c; in08 = p.x; spikeAt08 = p.at.slice().sort((a, b) => a - b);
  avg08 = movAvg(in08, LS08[li08]); med08 = movMed(in08, LS08[li08]);
  if (all) { errA08 = LS08.map((L) => errRms08(movAvg(in08, L), clean08)); errM08 = LS08.map((L) => errRms08(movMed(in08, L), clean08)); }   // 全部の L での誤差（グラフ用）
}

function draw() {
  screenBg();
  let L = LS08[li08], wid = WS08[wi08];
  hudTitle('移動平均とメディアン：とがった雑音を、広げてしまうか、消すか', '↑↓ 長さ L = ' + L + ' 点（' + L + ' ms）　W スパイクの幅 = ' + wid + ' 点　N 新しい雑音　スペース 止める／動かす　S 画像を保存　fs = ' + FS08 + ' Hz');
  if (run08) tNow08 = (tNow08 + deltaTime / 1000) % (DUR08 - 3);
  let i0 = Math.floor(tNow08 * FS08), nW = 3 * FS08, t0 = i0 / FS08, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2];
  let rows = [[in08, AMBER, '入力：心電図（模型）+ スパイク（体の動きの模型、± ' + SPIKE08 + ' mV）'], [avg08, CYAN, '移動平均（L = ' + L + '）のあと（mV）　うすい線 = もとの心電図'], [med08, GREEN, 'メディアン（L = ' + L + '）のあと（mV）　うすい線 = もとの心電図']];
  for (let k = 0; k < 3; k++) {
    let g = { x: 70, y: 125 + k * 190, w: 640, h: 125, x0: t0, x1: t0 + 3, y0: -1.7, y1: 1.9 };
    plotAxes(g, '時間（秒）', rows[k][2], tk, [-1, 0, 1]);
    if (k > 0) drawTrace(g, clean08, DIMC, 1, i0, nW, FS08, t0);
    drawTrace(g, rows[k][0], rows[k][1], 1.4, i0, nW, FS08, t0);
  }
  // ---- 右上：画面の中の最初のスパイクのまわりを拡大
  let sp = -1, flat = Infinity;           // 画面の中で、心電図がいちばん平らなところにあるスパイクをえらぶ
  for (let i of spikeAt08) if (i > i0 + 60 && i < i0 + nW - 60) { let v = Math.abs(clean08[i - 20] - clean08[i]) + Math.abs(clean08[i + 20] - clean08[i]); if (v < flat) { flat = v; sp = i; } }
  if (sp < 0) sp = spikeAt08[0];
  let hw = Math.max(20, L), gZ = { x: 800, y: 125, w: 420, h: 230, x0: -hw, x1: hw, y0: -1.8, y1: 1.8 };
  plotAxes(gZ, 'スパイクからの時間（ms）', 'スパイク 1 つを拡大（mV）', [-hw, -hw / 2, 0, hw / 2, hw], [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]);
  let a = Math.max(0, sp - hw), nz = Math.min(in08.length - a, 2 * hw + 1);
  drawTrace(gZ, clean08, DIMC, 1, a, nz, 1, a - sp); drawTrace(gZ, in08, AMBER, 1.2, a, nz, 1, a - sp);
  drawTrace(gZ, avg08, CYAN, 2, a, nz, 1, a - sp); drawTrace(gZ, med08, GREEN, 2, a, nz, 1, a - sp);
  legend(812, 290, [[AMBER, '入力'], [CYAN, '移動平均'], [GREEN, 'メディアン']]);
  // ---- 右中：L ごとの誤差
  let gE = { x: 800, y: 440, w: 420, h: 170, x0: -0.4, x1: LS08.length - 0.6, y0: 0.003, y1: 0.6, ly: true };
  plotAxes(gE, '', 'きれいな心電図との差の RMS（mV、対数）と長さ L', [], [0.01, 0.03, 0.1]);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let k = 0; k < LS08.length; k++) text(LS08[k], gX(gE, k), gE.y + gE.h + 4); textAlign(LEFT, BASELINE);
  let e0 = errRms08(in08, clean08); stroke(...AMBER); strokeWeight(1); line(gE.x, gY(gE, e0), gE.x + gE.w, gY(gE, e0)); note('入力のまま', gE.x + 8, gY(gE, e0) - 6, AMBER, 12);
  drawCurve(gE, errA08, CYAN, 2); drawCurve(gE, errM08, GREEN, 2);
  noStroke(); fill(...CYAN); circle(gX(gE, li08), gY(gE, errA08[li08]), 9); fill(...GREEN); circle(gX(gE, li08), gY(gE, errM08[li08]), 9);
  // ---- 数字
  let rC = rHeight08(clean08, beats08), rA = rHeight08(avg08, beats08), rM = rHeight08(med08, beats08), half = (L - 1) / 2;
  note('差の RMS：移動平均 ' + fmtN(1000 * errA08[li08], 1) + ' µV　メディアン ' + fmtN(1000 * errM08[li08], 1) + ' µV　（入力のまま ' + fmtN(1000 * e0, 1) + ' µV）', 800, 660, INK, 13);
  note('R 波の高さ：もと ' + fmtN(rC, 2) + ' mV　移動平均 ' + fmtN(rA, 2) + ' mV　メディアン ' + fmtN(rM, 2) + ' mV', 800, 684, (rM < 0.9 * rC || rA < 0.9 * rC) ? ROSE : INK, 13);
  note('移動平均：スパイクは ' + SPIKE08 + ' × ' + wid + ' / ' + L + ' = ' + fmtN((SPIKE08 * Math.min(wid, L)) / L, 3) + ' mV の高さで、' + (L + wid - 1) + ' 点に広がって残る', 70, 716, CYAN, 13);
  note('メディアン：幅 ' + wid + ' 点 ' + (wid <= half ? '≤' : '>') + ' (L − 1)/2 = ' + half + ' 点 → ' + (wid <= half ? '平らなところのスパイクは消える' : 'スパイクは消えない（L 点の半分以上がスパイクになる）'), 70, 740, wid <= half ? GREEN : ROSE, 13);
  note('R 波の幅は約 25 ms。L がそれより長いと、メディアンは R 波も「とがった雑音」と見なしてけずる', 70, 764, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let all = false;
  if (key === UP_ARROW) li08 = Math.min(LS08.length - 1, li08 + 1);
  if (key === DOWN_ARROW) li08 = Math.max(0, li08 - 1);
  if (key === 'w' || key === 'W') { wi08 = (wi08 + 1) % WS08.length; all = true; }
  if (key === 'n' || key === 'N') { seed08++; all = true; }
  if (key === ' ') run08 = !run08;
  if (key === 's' || key === 'S') saveCanvas('average_or_median', 'png');
  rebuild08(all);
  return false;
}

// やってみよう
// 1. L = 3 でスパイクの幅を 1 点 → 2 点（W）にしよう。メディアンが急に効かなくなるのはなぜ？
// 2. L を 61、121 と長くすると、メディアンのあとの R 波はどうなる？ 誤差のグラフがいちばん低い L はどこ？
// 3. 移動平均でスパイクを 1/10 の高さにするには L はいくつ必要？ そのとき R 波の高さは？
// 4. ★ SPIKE08 を 0.2 にして、スパイクではなく小さな白色雑音だけにしたら、移動平均とメディアンのどちらが誤差が小さい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let x = new Float64Array(60).fill(0.2); x[30] += 1.5;
  let a = movAvg(x, 5), m = movMed(x, 5), dev = 0, cnt = 0, sum = 0;
  for (let i = 0; i < 60; i++) { dev = Math.max(dev, Math.abs(m[i] - 0.2)); if (Math.abs(a[i] - 0.2) > 1e-12) cnt++; sum += a[i] - 0.2; }
  check('平らな背景の上の 1 点のスパイク：メディアン（L = 5）は完全に消す（差は 0）', dev === 0);
  check('同じスパイクを移動平均（L = 5）に通すと、高さ 1.5 / 5 = 0.3 が 5 点に広がり、合計は 1.5 のまま', near(a[30] - 0.2, 0.3, 1e-12) && cnt === 5 && near(sum, 1.5, 1e-12));
  let z2 = new Float64Array(60), z3 = new Float64Array(60); z2[30] = z2[31] = 1; z3[30] = z3[31] = z3[32] = 1;
  check('メディアン（L = 5）は幅 2 点 ≤ (L − 1)/2 のスパイクを消し、幅 3 点のスパイクは消せない', Math.max(...movMed(z2, 5)) === 0 && Math.max(...movMed(z3, 5)) === 1);
  let ramp = new Float64Array(60), r2 = new Float64Array(60); for (let i = 0; i < 60; i++) { ramp[i] = 0.01 * i; r2[i] = ramp[i]; } r2[30] += 2;
  let mr = movMed(r2, 5), de = 0, any = 0; for (let i = 3; i < 57; i++) { let d = Math.abs(mr[i] - ramp[i]); de = Math.max(de, d); if (d > 1e-12) any++; }
  check('かたむいた背景では完全には消えない：メディアンのあとに 1 点ぶんのかたむき（0.01）以下のずれが残る', de <= 0.01 + 1e-12 && any > 0);
  let st = new Float64Array(60); for (let i = 30; i < 60; i++) st[i] = 1;
  let ms = movMed(st, 9), as = movAvg(st, 9), same = true, mid = 0; for (let i = 0; i < 60; i++) { if (ms[i] !== st[i]) same = false; if (as[i] > 1e-9 && as[i] < 1 - 1e-9) mid++; }
  check('段差：メディアン（L = 9）はそのまま通し、移動平均は 8 点の坂にする', same && mid === 8);
  let p = spiky08(8, 2), rc = rHeight08(p.c, p.beats), r5 = rHeight08(movMed(p.c, 5), p.beats), r61 = rHeight08(movMed(p.c, 61), p.beats);
  check('きれいな心電図の R 波：メディアン L = 5 では 98 % 以上残り、L = 61 では 50 % 未満になる（' + fmtN(r5, 3) + ' / ' + fmtN(r61, 3) + ' mV）', p.beats.length >= 8 && r5 > 0.98 * rc && r61 < 0.5 * rc && r61 > 0);
  let eM = errRms08(movMed(p.x, 9), p.c), eA = errRms08(movAvg(p.x, 9), p.c), eI = errRms08(p.x, p.c);
  check('スパイク入りの心電図（幅 2 点、L = 9）：差の RMS はメディアン < 移動平均の半分 < 入力のまま', eM < 0.5 * eA && eA < eI && eM > 0);
  let q = spiky08(8, 2), q2 = spiky08(9, 2);
  check('同じ種なら同じスパイクの位置、ちがう種ならちがう位置（' + NSPIKE08 + ' 個）', p.at.length === NSPIKE08 && p.at.join() === q.at.join() && p.at.join() !== q2.at.join());
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 合成の心電図（模型）：1 拍 = P・Q・R・S・T の 5 つの山（ガウス関数）の和。高さは mV、時刻は R 波の頂点から（秒）
const ECG_BUMPS = [[0.15, -0.20, 0.025], [-0.10, -0.040, 0.010], [1.00, 0, 0.011], [-0.20, 0.035, 0.012], [0.30, 0.25, 0.045]];   // [高さ, 中心, 幅 σ]
function ecgBeat(dt) { let v = 0; for (let [a, c, s] of ECG_BUMPS) { let u = (dt - c) / s; if (u > -6 && u < 6) v += a * Math.exp(-0.5 * u * u); } return v; }
function beatTimes(dur, bpm, jitter, seed) {   // R 波の時刻の列（秒）。jitter = 間隔のゆらぎ（割合）。最初の拍は 0.5 秒
  let out = [], t = 0.5; rngPush(seed || 1);
  while (t < dur - 0.45) { out.push(t); t += (60 / bpm) * (1 + (jitter || 0) * clampv(randn(), -2.5, 2.5)); }
  rngPop(); return out;
}
function ecgAt(t, beats) { let v = 0; for (let tb of beats) if (t - tb > -0.4 && t - tb < 0.6) v += ecgBeat(t - tb); return v; }   // 好きな時刻 t の値（mV）
function ecgWave(n, fs, beats) {       // サンプリング周波数 fs で n 点（mV）
  let o = new Float64Array(n);
  for (let tb of beats) { let a = Math.max(0, Math.ceil((tb - 0.4) * fs)), b = Math.min(n - 1, Math.floor((tb + 0.6) * fs)); for (let i = a; i <= b; i++) o[i] += ecgBeat(i / fs - tb); }
  return o;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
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
