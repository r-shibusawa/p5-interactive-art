// ============================================
// 09 加算平均 ─ 刺激（音や光）のあとに脳波に出る小さな応答（数 µV）は、背景の脳波（ここでは 20 µV RMS の雑音）に埋もれて 1 回では見えない。
// 刺激の時刻をそろえて N 回ぶん足して平均すると、毎回同じ形の応答は残り、毎回ばらばらの雑音は 1/√N に小さくなる（64 回で 1/8）。
// 応答も雑音も模型（応答 = 3 つの山の和、雑音 = 30 Hz までの種つき乱数）。fs = 1000 Hz、1 回 = 刺激の 100 ms 前から 500 ms 後まで
// スペース 止める／動かす　← → 速さ　J 刺激の時刻のずれ（ジッタ）　R 最初から　N 新しい雑音　S 画像を保存
// ============================================

const FS09 = 1000, LEN09 = 600, PRE09 = 100;  // ★ サンプリング周波数（Hz）、1 回の長さ（点）、刺激より前の長さ（点）
const SIGMA09 = 20, NMAX09 = 512, JIT09 = 30; // ★ 背景の雑音の RMS（µV）、足す回数の上限、ジッタの標準偏差（ms）
const SPEEDS09 = [2, 8, 32, 128];             // ★ 1 秒に足す回数
let resp09, bg09, shift09, avg09, cur09, n09 = 0, hist09 = [], seed09 = 9, jit09 = false, run09 = true, spd09 = 1, acc09 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  resp09 = response09(); restart09(true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function response09() {                  // 本当の応答（模型、µV）：100 ms に −4、180 ms に +6、300 ms に +8 の山
  let r = new Float64Array(LEN09);
  for (let i = 0; i < LEN09; i++) { let t = i - PRE09; r[i] = -4 * Math.exp(-0.5 * ((t - 100) / 18) ** 2) + 6 * Math.exp(-0.5 * ((t - 180) / 25) ** 2) + 8 * Math.exp(-0.5 * ((t - 300) / 45) ** 2); }
  return r;
}
function background09(seed, nT) { return unitRms(bqRun(bqMake('lp', FS09, 30, Math.SQRT1_2), whiteNoise(nT * LEN09, seed))); }   // 背景（RMS = 1）。nT 回ぶんをつなげて作る
function shifts09(seed, nT, sd) { rngPush(seed + 500); let o = []; for (let k = 0; k < nT; k++) o.push(Math.round(sd * clampv(randn(), -2.5, 2.5))); rngPop(); return o; }   // 回ごとの刺激の時刻のずれ（点）
function trial09(resp, bg, k, sh) {      // k 回目の記録 = 応答（sh 点ずれる）+ 背景 × SIGMA09
  let x = new Float64Array(LEN09);
  for (let i = 0; i < LEN09; i++) { let j = i - sh; x[i] = (j >= 0 && j < LEN09 ? resp[j] : 0) + SIGMA09 * bg[k * LEN09 + i]; }
  return x;
}
function meanTrials(resp, bg, k0, n, sh) {   // k0 回目から n 回ぶんの平均
  let a = new Float64Array(LEN09);
  for (let k = 0; k < n; k++) { let x = trial09(resp, bg, k0 + k, sh ? sh[k0 + k] : 0); for (let i = 0; i < LEN09; i++) a[i] += x[i] / n; }
  return a;
}
function diffRms(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.sqrt(s / a.length); }
function restart09(fresh) {
  if (fresh) { bg09 = background09(seed09, NMAX09); shift09 = shifts09(seed09, NMAX09, JIT09); }
  avg09 = new Float64Array(LEN09); cur09 = new Float64Array(LEN09); n09 = 0; hist09 = []; acc09 = 0;
}
function addTrial09() {                  // 1 回ぶん足す：平均 ← 平均 + (今回 − 平均) / n
  if (n09 >= NMAX09) return;
  cur09 = trial09(resp09, bg09, n09, jit09 ? shift09[n09] : 0); n09++;
  for (let i = 0; i < LEN09; i++) avg09[i] += (cur09[i] - avg09[i]) / n09;
  hist09.push(diffRms(avg09, resp09));
}

function draw() {
  screenBg();
  hudTitle('加算平均：N 回そろえて平均すると、雑音は 1/√N になる', 'スペース 止める／動かす　← → 速さ = 毎秒 ' + SPEEDS09[spd09] + ' 回　J 刺激の時刻のずれ = ' + (jit09 ? '± ' + JIT09 + ' ms（模型）' : 'なし') + '　R 最初から　N 新しい雑音　S 画像を保存　fs = ' + FS09 + ' Hz');
  if (run09) { acc09 += (SPEEDS09[spd09] * Math.min(deltaTime, 100)) / 1000; let k = 0; while (acc09 >= 1 && k < 8) { addTrial09(); acc09 -= 1; k++; } if (acc09 > 8) acc09 = 0; }
  let tk = [-100, 0, 100, 200, 300, 400, 500];
  let gA = { x: 70, y: 125, w: 640, h: 170, x0: -PRE09, x1: LEN09 - PRE09, y0: -70, y1: 70 };
  plotAxes(gA, '刺激からの時間（ms）', '今の 1 回の記録（µV）：応答は雑音に埋もれて見えない', tk, [-50, 0, 50]);
  let gB = { x: 70, y: 380, w: 640, h: 280, x0: -PRE09, x1: LEN09 - PRE09, y0: -14, y1: 14 };
  plotAxes(gB, '刺激からの時間（ms）', 'N = ' + n09 + ' 回の加算平均（µV、たてに 5 倍に拡大）　うすい線 = 本当の応答（模型）', tk, [-10, -5, 0, 5, 10]);
  for (let g of [gA, gB]) { stroke(...AMBER); strokeWeight(1); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); }
  note('刺激', gX(gA, 0) + 4, gA.y + 14, AMBER, 12);
  if (n09 > 0) { drawTrace(gA, cur09, CYAN, 1.2, 0, LEN09, 1, -PRE09); drawTrace(gA, resp09, DIMC, 1.2, 0, LEN09, 1, -PRE09); }
  drawTrace(gB, resp09, DIMC, 2, 0, LEN09, 1, -PRE09);
  if (n09 > 0) drawTrace(gB, avg09, GREEN, 2, 0, LEN09, 1, -PRE09);
  // ---- 右：残った雑音と N（両対数）
  let gN = { x: 800, y: 125, w: 420, h: 300, x0: 1, x1: NMAX09, y0: 0.5, y1: 40, lx: true, ly: true };
  plotAxes(gN, '足した回数 N（対数）', '平均 − 本当の応答 の RMS（µV、対数）', [1, 4, 16, 64, 256], [1, 2.5, 5, 10, 20]);
  stroke(...AMBER); strokeWeight(1.5); line(gX(gN, 1), gY(gN, SIGMA09), gX(gN, NMAX09), gY(gN, SIGMA09 / Math.sqrt(NMAX09)));
  let pts = []; for (let k = 0; k < hist09.length; k++) pts.push([gX(gN, k + 1), gY(gN, hist09[k])]);
  stroke(...GREEN); strokeWeight(2); polyline(pts);
  if (hist09.length) { noStroke(); fill(...GREEN); circle(pts[pts.length - 1][0], pts[pts.length - 1][1], 9); }
  legend(1010, 145, [[AMBER, '理論：σ / √N'], [GREEN, '実際に測った値']]);
  // ---- 数字
  let res = hist09.length ? hist09[hist09.length - 1] : NaN, th = n09 > 0 ? SIGMA09 / Math.sqrt(n09) : NaN, tx = 800, ty = 500;
  note('足した回数 N = ' + n09 + (n09 >= NMAX09 ? '（上限。R で最初から）' : ''), tx, ty, INK, 15);
  note('残った雑音（RMS）　' + fmtN(res, 2) + ' µV', tx, ty + 30, GREEN, 15);
  note('理論 σ / √N = ' + SIGMA09 + ' / √' + n09 + ' = ' + fmtN(th, 2) + ' µV', tx, ty + 56, AMBER, 14);
  note('1 回のとき（' + SIGMA09 + ' µV）からの改善　' + fmtN(20 * Math.log10(SIGMA09 / res), 1) + ' dB（理論 10·log10 N = ' + fmtN(n09 > 0 ? 10 * Math.log10(n09) : NaN, 1) + ' dB）', tx, ty + 82, INK, 13);
  note('応答の山は 8 µV。雑音を 2 µV にするには (20 / 2)² = 100 回、', tx, ty + 122, DIMC, 13);
  note('半分の 1 µV にするには 4 倍の 400 回が必要（√N の法則）', tx, ty + 144, DIMC, 13);
  if (jit09) note('刺激の時刻が回ごとにずれると、応答そのものがぼやけて低くなる → 残りが 1/√N より下がらなくなる', 70, 716, ROSE, 13);
  else note('加算平均が効く条件：応答が毎回同じ形で、刺激と同じタイミングで出ること。雑音が回ごとに無関係であること', 70, 716, DIMC, 13);
  note('誘発電位（聴性脳幹反応や P300 など）の計測で、数十〜数千回の加算に使われている考え方', 70, 740, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run09 = !run09;
  if (key === RIGHT_ARROW) spd09 = Math.min(SPEEDS09.length - 1, spd09 + 1);
  if (key === LEFT_ARROW) spd09 = Math.max(0, spd09 - 1);
  if (key === 'j' || key === 'J') { jit09 = !jit09; restart09(false); }
  if (key === 'r' || key === 'R') restart09(false);
  if (key === 'n' || key === 'N') { seed09++; restart09(true); }
  if (key === 's' || key === 'S') saveCanvas('ensemble_averaging', 'png');
  return false;
}

// やってみよう
// 1. N = 1、4、16、64、256 のとき、平均の波形の中に本当の応答（うすい線）は見える？ 何回めから山が 3 つ数えられる？
// 2. 緑の線は理論の線（こはく色）のまわりをゆれながら下がる。N を 4 倍にすると雑音は何分の 1？
// 3. J で刺激の時刻をずらそう。R でやり直して、300 ms の山の高さと、右のグラフの下がり方をくらべよう
// 4. ★ SIGMA09 を 40 にすると、同じ雑音の大きさにするのに回数は何倍必要？ 予想してから確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let resp = response09(), bg = background09(77, 512), s1 = 0;
  for (let k = 0; k < 512; k++) s1 += diffRms(trial09(resp, bg, k, 0), resp) ** 2;
  let single = Math.sqrt(s1 / 512), pooled = (N) => { let s = 0, b = 0; for (let k0 = 0; k0 + N <= 512; k0 += N) { s += diffRms(meanTrials(resp, bg, k0, N, null), resp) ** 2; b++; } return Math.sqrt(s / b); };
  let r64 = single / pooled(64), r256 = pooled(64) / pooled(256);
  check('1 回の記録の雑音は設定した ' + SIGMA09 + ' µV RMS（± 1 %）', near(single, SIGMA09, 0.2));
  check('64 回の加算平均で雑音の RMS は 1/8 になる（測った比 ' + fmtN(r64, 2) + '、8 ± 25 %。8 組の平均）', r64 > 6 && r64 < 10);
  check('回数をさらに 4 倍（256 回）にすると、もう半分になる（比 ' + fmtN(r256, 2) + '、2 ± 25 %）', r256 > 1.5 && r256 < 2.5);
  let zero = new Float64Array(512 * LEN09), m0 = meanTrials(resp, zero, 0, 16, null);
  check('雑音がなければ、平均は本当の応答そのもの（差 < 1e-9 µV）。応答の山は 300 ms に約 8 µV', diffRms(m0, resp) < 1e-9 && argMax(resp) === PRE09 + 300 && near(resp[PRE09 + 300], 8, 0.05));
  let run = new Float64Array(LEN09); for (let k = 0; k < 40; k++) { let x = trial09(resp, bg, k, 0); for (let i = 0; i < LEN09; i++) run[i] += (x[i] - run[i]) / (k + 1); }
  check('1 回ずつ更新する式（平均 ← 平均 + (今回 − 平均) / n）= まとめて平均した値（40 回、差 < 1e-9）', diffRms(run, meanTrials(resp, bg, 0, 40, null)) < 1e-9);
  let sh = shifts09(77, 512, JIT09), mj = meanTrials(resp, zero, 0, 256, sh), pj = Math.max(...mj), moved = sh.filter((v) => v !== 0).length;
  check('刺激の時刻が ± 30 ms ずれると、平均した応答の山は低くなる（8 → ' + fmtN(pj, 2) + ' µV、7.5 未満で 5 より大きい）', moved > 200 && pj < 7.5 && pj > 5);
  let h1 = intHash([background09(5, 4)]), h2 = intHash([background09(5, 4)]), h3 = intHash([background09(6, 4)]);
  check('同じ種なら同じ雑音（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう雑音', h1 === h2 && h1 !== h3);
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
// ---- 2 次の IIR フィルタ（バイカッド）。係数は RBJ の式。y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
function bqMake(kind, fs, f0, Q) {     // kind = 'lp' ローパス / 'hp' ハイパス / 'bp' バンドパス（山の高さ 1）/ 'notch' ノッチ
  let w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), b0, b1, b2, a0 = 1 + al;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cw; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - al) / a0 };
}
function bqRun(c, x, warm) {           // 1 サンプルずつ計算（転置直接形 II）。warm = true なら、x[0] がずっと続いていたものとして始める
  let n = x.length, y = new Float64Array(n), z1 = 0, z2 = 0;
  if (warm && n) { let g = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2), y0 = g * x[0]; z1 = y0 - c.b0 * x[0]; z2 = z1 - c.b1 * x[0] + c.a1 * y0; }
  for (let i = 0; i < n; i++) { let v = x[i], o = c.b0 * v + z1; z1 = c.b1 * v - c.a1 * o + z2; z2 = c.b2 * v - c.a2 * o; y[i] = o; }
  return y;
}
function bqMag(c, f, fs) {             // 周波数 f での通しやすさ |H(f)|（上と同じ係数から計算）
  let w = (2 * Math.PI * f) / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
function intHash(arrs) {
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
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
