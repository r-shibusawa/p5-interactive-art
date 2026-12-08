// ============================================
// 13 ノイズの「色」─ ノイズを、いろいろな速さの波の重ね合わせと見る（フーリエ変換）。周波数 f ごとの強さ（パワー）が
// 白色：どの f も同じ（1/f⁰）、ピンク：1/f、ブラウン：1/f²。白色雑音を FFT して、振幅を f^(−β/2) 倍して戻すと作れる。
// 左：1 本の線、まん中：2 次元の模様、右：パワーを両対数のグラフにして、直線を当てはめた傾き（≈ −β）。どれが地形や雲に近い？
// N 新しい種 / F 3 段目を自由な β に ⇔ ブラウン / ← → 自由な β / S 画面を保存
// ============================================

const N13 = 1024;                          // ★ 1 本の線の点の数（2 のべき）
const M13 = 128;                           // ★ 2 次元の模様の大きさ（2 のべき）
const ROWS13 = ['白色', 'ピンク（1/f）', 'ブラウン（1/f²）'];
let seed13 = 1, free13 = false, beta13 = 1.5, data13 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rowBetas() { return [0, 1, free13 ? beta13 : 2]; }
function rebuild13() {                     // 3 段それぞれ：線・模様・パワースペクトルと傾き
  data13 = rowBetas().map((b, k) => {
    seedRng(seed13 * 101 + k);
    let line1 = colorNoise1(N13, b), P = powerSpec(line1), fit = specSlope(P), pat = colorNoise2(M13, b), im = createImage(M13, M13), out = [0, 0, 0];
    im.loadPixels(); for (let i = 0; i < M13 * M13; i++) { rampCol(RAMP_FOG, pat[i], out); im.pixels[4 * i] = out[0]; im.pixels[4 * i + 1] = out[1]; im.pixels[4 * i + 2] = out[2]; im.pixels[4 * i + 3] = 255; } im.updatePixels();
    return { b, line1, P, fit, im };
  });
}

function draw() {
  background(...BG);
  hudTitle('ノイズの「色」：白色・ピンク（1/f）・ブラウン（1/f²）', 'N 新しい種　F 3 段目を自由な β に ⇔ ブラウン　← → 自由な β　S 画面を保存');
  let top = 96, rh = Math.floor((height - top - 40) / 3), sq = rh - 34, lw = width - 40 - sq - 30 - 340 - 30;
  data13.forEach((d, k) => {
    let y = top + k * rh, col = [SLATE, RUST, MOSS][k], name = k === 2 && free13 ? '自由（1/f^' + d.b + '）' : ROWS13[k];
    note(name + '　β = ' + d.b, 40, y + 14, col, 16);
    // 1 本の線（はじめの 512 点）
    let g = { x: 40, y: y + 24, w: lw, h: sq, x0: 0, x1: 511, y0: -3.5, y1: 3.5 };
    stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
    drawCurve(g, Array.from(d.line1.slice(0, 512)), col, 1.3);
    // 2 次元の模様
    let px = 40 + lw + 30; image(d.im, px, y + 24, sq, sq); frameBox(px, y + 24, sq, sq);
    // パワースペクトル（両対数）
    let sx = px + sq + 60, s = { x: sx, y: y + 24, w: width - sx - 40, h: sq - 26, x0: 0, x1: Math.log10(N13 / 2), y0: -2, y1: 5 };
    plotAxes(s, '', '', [], []);
    noStroke(); fill(...col, 110);
    for (let f = 1; f < d.P.length - 1; f += Math.max(1, Math.floor(f / 24))) circle(gX(s, Math.log10(f)), gY(s, Math.log10(d.P[f] + 1e-12)), 3);
    stroke(...INK); strokeWeight(2); line(gX(s, 0), gY(s, d.fit.icpt), gX(s, s.x1), gY(s, d.fit.icpt + d.fit.slope * s.x1));
    note('傾き = ' + fmtN(d.fit.slope, 2), s.x + 10, s.y + s.h - 10, INK, 14);
    note('log 周波数 →', s.x + s.w - 80, s.y + s.h + 16, DIMC, 11);
  });
  note('右の点：周波数ごとのパワー（log）。黒い線：当てはめた直線。白色 ≈ 0、ピンク ≈ −1、ブラウン ≈ −2　種 ' + seed13, 40, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'n' || key === 'N') { seed13++; rebuild13(); }
  if (key === 'f' || key === 'F') { free13 = !free13; rebuild13(); }
  if (key === RIGHT_ARROW && free13) { beta13 = Math.min(4, beta13 + 0.25); rebuild13(); }
  if (key === LEFT_ARROW && free13) { beta13 = Math.max(0, beta13 - 0.25); rebuild13(); }
  if (key === 's' || key === 'S') saveCanvas('noise_colors', 'png');
  return false;
}

// やってみよう
// 1. 3 つの線のうち、山の稜線に見えるのはどれ？ 株価のグラフに見えるのは？
// 2. まん中の模様：雲や霧に見えるのはどれ？ F で自由な β にして、← → で 2.5、3 にしてみよう
// 3. 03 の fBm（ゲイン 0.5、ラクナリティ 2）は、だいたい何色のノイズ？（周波数 2 倍で振幅 ½ → パワー ¼）
// 4. 14 で、同じノイズを「音」として聞いてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(131); let n = 64, x = [], re = new Float64Array(n), im = new Float64Array(n), ok = true;
  for (let i = 0; i < n; i++) { x.push(randn()); re[i] = x[i]; }
  fftInPlace(re, im, false);
  for (let k = 0; k < n; k++) { let a = 0, b = 0; for (let t = 0; t < n; t++) { a += x[t] * Math.cos((2 * Math.PI * k * t) / n); b -= x[t] * Math.sin((2 * Math.PI * k * t) / n); } if (!near(re[k], a, 1e-9) || !near(im[k], b, 1e-9)) ok = false; }
  check('高速フーリエ変換 = 定義どおりのフーリエ変換（総当たり、長さ 64、1e-9）', ok);
  let e1 = 0, e2 = 0; for (let i = 0; i < n; i++) { e1 += x[i] * x[i]; e2 += (re[i] * re[i] + im[i] * im[i]) / n; }
  fftInPlace(re, im, true); let back = x.every((v, i) => near(re[i], v, 1e-12) && near(im[i], 0, 1e-12));
  check('パーセバルの等式 Σx² = Σ|X|²/n（1e-9）、逆変換でもとにもどる（1e-12）', near(e1, e2, 1e-9 * e1) && back);
  let sl = [0, 1, 2].map((b) => { seedRng(200 + b); return specSlope(powerSpec(colorNoise1(1024, b))).slope; });
  let closest = (s) => [0, -1, -2].reduce((best, t) => (Math.abs(s - t) < Math.abs(s - best) ? t : best), 99);
  check('作ったピンクノイズの傾き ' + fmtN(sl[1], 2) + ' は、0 や −2 より −1 に近い', closest(sl[1]) === -1);
  check('白色の傾き ' + fmtN(sl[0], 2) + ' は 0、ブラウンの傾き ' + fmtN(sl[2], 2) + ' は −2 にいちばん近い', closest(sl[0]) === 0 && closest(sl[2]) === -2);
  seedRng(7); let c = colorNoise1(512, 1), m = meanArr(c), v = 0; for (let t of c) v += (t - m) ** 2;
  check('色つきノイズは平均 0、標準偏差 1 にそろえてある（1e-9）', near(m, 0, 1e-9) && near(Math.sqrt(v / 512), 1, 1e-9));
  seedRng(8); let p2 = colorNoise2(32, 2);
  check('2 次元の模様は 0〜1 に広げてある（いちばん小さい 0、いちばん大きい 1）', near(Math.min(...p2), 0, 1e-12) && near(Math.max(...p2), 1, 1e-12));
  let run = (sd) => { seedRng(sd); return hashNums(Array.from(colorNoise1(256, 1))); };
  check('同じ種 → 同じノイズ（指紋）、ちがう種 → ちがう', run(5) === run(5) && run(5) !== run(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「ノイズの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（「霧と苔」：うすい灰緑の地、濃い炭色の文字、苔の緑とさびの橙。明るさもはっきり変える）
const BG = [232, 236, 228];              // 背景（霧のような灰緑）
const INK = [36, 40, 42];                // 文字（炭色）
const MOSS = [78, 116, 52], RUST = [184, 86, 43], SLATE = [58, 98, 128], SAND = [196, 160, 88], PLUM = [126, 84, 118];
const DIMC = [104, 112, 106], PANEL = [246, 248, 243], LINEC = [192, 200, 188], GRIDC = [220, 226, 216];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function meanArr(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h); }
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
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
// ---- 色の道（0〜1 の数を色に）。止まり木の色を直線でつなぐ
const RAMP_MOSS = [[0, [30, 36, 34]], [0.35, [58, 92, 50]], [0.6, [128, 150, 84]], [0.82, [206, 200, 150]], [1, [246, 244, 230]]];
const RAMP_RUST = [[0, [40, 30, 34]], [0.4, [126, 58, 40]], [0.7, [204, 122, 64]], [1, [250, 226, 180]]];
const RAMP_FOG = [[0, [44, 64, 78]], [0.45, [104, 140, 150]], [0.75, [188, 206, 200]], [1, [246, 248, 242]]];
function rampCol(st, t, out) {         // out に [r, g, b] を入れて返す
  out = out || [0, 0, 0]; t = clampv(t, 0, 1);
  let k = 1; while (k < st.length - 1 && st[k][0] < t) k++;
  let a = st[k - 1], b = st[k], s = (t - a[0]) / Math.max(1e-9, b[0] - a[0]);
  for (let c = 0; c < 3; c++) out[c] = a[1][c] + (b[1][c] - a[1][c]) * s;
  return out;
}
// ---- 高速フーリエ変換（長さは 2 のべき）と、ノイズの「色」：白色雑音の周波数ごとの強さを 1/f^β にする
function fftInPlace(re, im, inv) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = ((inv ? 2 : -2) * Math.PI) / len, half = len >> 1;
    for (let k = 0; k < half; k++) {
      let wr = Math.cos(ang * k), wi = Math.sin(ang * k);
      for (let i = k; i < n; i += len) { let j = i + half, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function powerSpec(x) {                // パワースペクトル P[k] = |X_k|²（k = 0〜n/2）
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fftInPlace(re, im, false);
  let P = new Float64Array(n / 2 + 1); for (let k = 0; k <= n / 2; k++) P[k] = re[k] * re[k] + im[k] * im[k];
  return P;
}
function specSlope(P) {                // log P と log k に直線を当てはめた傾き。k を 1.25 倍ずつの組にまとめて平均してから
  let xs = [], ys = [], k0 = 1;
  while (k0 < P.length - 1) { let k1 = Math.max(k0 + 1, Math.floor(k0 * 1.25)), s = 0, c = 0, lk = 0; for (let k = k0; k < Math.min(k1, P.length - 1); k++) { s += P[k]; lk += Math.log10(k); c++; } if (c && s > 0) { xs.push(lk / c); ys.push(Math.log10(s / c)); } k0 = k1; }
  let n = xs.length, mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  return { slope: sxx > 0 ? sxy / sxx : 0, icpt: my - (sxx > 0 ? sxy / sxx : 0) * mx };
}
function colorNoise1(n, beta) {        // 長さ n の色つきノイズ：白色雑音 → FFT → 振幅を k^(−β/2) 倍 → 逆 FFT。平均 0・標準偏差 1 にそろえる
  let re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = randn();
  fftInPlace(re, im, false);
  for (let k = 0; k < n; k++) { let f = Math.min(k, n - k), a = f === 0 ? 0 : Math.pow(f, -beta / 2); re[k] *= a; im[k] *= a; }
  fftInPlace(re, im, true);
  let m = meanArr(re), v = 0; for (let i = 0; i < n; i++) v += (re[i] - m) ** 2; let sd = Math.sqrt(v / n) || 1;
  for (let i = 0; i < n; i++) re[i] = (re[i] - m) / sd;
  return re;
}
function colorNoise2(n, beta) {        // n × n の色つきノイズ（2 次元の周波数の大きさ |k| で振幅を |k|^(−β/2) 倍）。0〜1 に広げる
  let re = new Float64Array(n * n), im = new Float64Array(n * n), r = new Float64Array(n), i2 = new Float64Array(n);
  for (let i = 0; i < n * n; i++) re[i] = randn();
  let pass = (inv) => {
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { r[x] = re[y * n + x]; i2[x] = im[y * n + x]; } fftInPlace(r, i2, inv); for (let x = 0; x < n; x++) { re[y * n + x] = r[x]; im[y * n + x] = i2[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { r[y] = re[y * n + x]; i2[y] = im[y * n + x]; } fftInPlace(r, i2, inv); for (let y = 0; y < n; y++) { re[y * n + x] = r[y]; im[y * n + x] = i2[y]; } }
  };
  pass(false);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let fx = Math.min(x, n - x), fy = Math.min(y, n - y), f = Math.hypot(fx, fy), a = f === 0 ? 0 : Math.pow(f, -beta / 2); re[y * n + x] *= a; im[y * n + x] *= a; }
  pass(true);
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n * n; i++) { lo = Math.min(lo, re[i]); hi = Math.max(hi, re[i]); }
  for (let i = 0; i < n * n; i++) re[i] = (re[i] - lo) / Math.max(1e-12, hi - lo);
  return re;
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 800 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 800)), pts = [];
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
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MOSS : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function hashNums(arr) {               // 数の列を 1e-6 に丸めた整数にして混ぜた「指紋」（同じ列なら同じ数）
  let h = 2166136261;
  for (let v of arr) { let q = Math.round(v * 1e6); h = Math.imul(h ^ (q | 0), 16777619) >>> 0; h = Math.imul(h ^ Math.floor(q / 4294967296), 16777619) >>> 0; }
  return h;
}
