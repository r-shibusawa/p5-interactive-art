// ============================================
// 10 場所を周波数に変える ─ 磁場にわざと傾きをつけると、場所 x ごとに磁場の強さがちがい、回る速さがちがう：
//   f(x) = γ/2π · G · x　（G = 傾き [mT/m]。平均の速さからのずれ）
// コイルが受けるのは、全部の場所の信号を足した 1 本の波。それをフーリエ変換すると、周波数 → 場所 と読みかえられて、
// どこにどれだけ水があるかが出る（1 次元の撮像。フーリエ変換の話は series5 へ）
// 先に逆向きの傾きをかけておくので、受ける時間のちょうど真ん中（t = 0）で全部の矢印がそろい、信号がいちばん大きくなる
// ドラッグ 試験管を動かす　↑↓ 傾き G　N 雑音　T 試験管の数　R 最初から　S 保存
// ============================================

const NT10 = 128;                        // 受ける点の数
const DT10 = 1 / 85.154;                 // 1 点の間かく [ms]（約 11.7 µs。G = 10 mT/m のとき、見える範囲がちょうど 20 cm）
const GLIST10 = [0, 2.5, 5, 10, 15, 20]; // ★ 傾きの選びかた [mT/m]
let ig10 = 3, tubes10 = [], held10 = -1, noise10 = 0, seed10 = 1, clock10 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ig10 = 3; noise10 = 0; tubes10 = [{ x: -5, w: 1.4, m: 1 }, { x: 3, w: 2.4, m: 0.6 }]; }    // x = 中心 [cm]、w = はば [cm]、m = 水の濃さ
function freqAt(G, xcm) { return GAMMA * G * xcm * 0.01; }                                // [kHz]（42.577 kHz/mT × mT/m × m）
function density10(tb, xcm) { let s = 0; for (let t of tb) if (Math.abs(xcm - t.x) <= t.w / 2) s += t.m; return s; }
function signal10(tb, G) {               // 受ける信号（回る座標）：s(t) = Σ 濃さ × exp(i·2π·f(x)·t)、t は −N/2 〜 N/2 − 1 点目。x は 0.05 cm 刻み
  let re = new Float64Array(NT10), im = new Float64Array(NT10);
  for (let k = 0; k < 400; k++) { let x = -10 + (k + 0.5) * 0.05, m = density10(tb, x) * 0.05; if (!m) continue; let p = 2 * Math.PI * freqAt(G, x) * DT10, c = Math.cos(p), s = Math.sin(p), a = m * Math.cos((p * NT10) / 2), b = -m * Math.sin((p * NT10) / 2); for (let n = 0; n < NT10; n++) { re[n] += a; im[n] += b; let t = a * c - b * s; b = a * s + b * c; a = t; } }
  return [re, im];
}
function spectrum10(re, im) {            // FFT して、周波数の小さい順（−N/2 〜 N/2 − 1）にならべ直した大きさ
  let a = Float64Array.from(re), b = Float64Array.from(im), o = new Float64Array(NT10); fftRun(a, b, false); for (let k = 0; k < NT10; k++) { let q = (k + NT10 / 2) % NT10; o[k] = Math.hypot(a[q], b[q]) / NT10; } return o;
}
function binCm(k, G) { return (k - NT10 / 2) / (NT10 * DT10) / (GAMMA * G * 0.01); }      // k 番目の周波数が表す場所 [cm]
function sx10(x) { return 90 + ((x + 10) / 20) * (width - 180); }

function draw() {
  roomBg();
  hudTitle('場所を周波数に変える：傾けた磁場と 1 次元の撮像', 'ドラッグ 試験管を動かす　↑↓ 傾き G　N 雑音　T 試験管の数　R 最初から　S 保存');
  if (held10 >= 0) tubes10[held10].x = clampv(((mouseX - 90) / (width - 180)) * 20 - 10, -9, 9);
  let G = GLIST10[ig10], ty = 210; clock10 += Math.min(deltaTime, 50) / 1000;
  // ---- 上：磁場の傾きと、試験管の中で回る矢印
  stroke(...LINEC); strokeWeight(1); line(90, ty - 60, width - 90, ty - 60); stroke(...AMB); strokeWeight(3); line(90, ty - 60 + G * 2.2, width - 90, ty - 60 - G * 2.2); note('磁場のずれ（傾き G = ' + G + ' mT/m）', 90, 106, AMB, 14);
  for (let t of tubes10) { let x = sx10(t.x), w = (t.w / 20) * (width - 180); noStroke(); fill(80, 140, 200, 60 + 130 * t.m); rect(x - w / 2, ty, w, 78, 8); note('濃さ ' + fmtN(t.m, 1), x - 24, ty + 96, DIMC, 12); }
  for (let k = 0; k <= 20; k++) { let x = -10 + k, p = 2 * Math.PI * freqAt(G, x) * clock10 * 0.06, on = density10(tubes10, x) > 0, cx = sx10(x), cy = ty + 39; stroke(...(on ? AMB : LINEC)); strokeWeight(on ? 3 : 1.5); arrowLine(cx, cy, cx + 19 * Math.cos(p), cy - 19 * Math.sin(p), 7); }
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let x = -10; x <= 10; x += 5) text(x + ' cm', sx10(x), ty + 106);
  // ---- 中：受けた信号
  let [re, im] = signal10(tubes10, G), tot = tubes10.reduce((s, t) => s + t.m * t.w, 0); if (noise10) { rngPush(100 + seed10); for (let n = 0; n < NT10; n++) { re[n] += noise10 * tot * randn(); im[n] += noise10 * tot * randn(); } rngPop(); }
  let mid = ty + 158, gh = Math.max(90, (height - mid - 200) / 2), g1 = { x: 90, y: mid, w: width - 180, h: gh, x0: (-NT10 / 2) * DT10, x1: (NT10 / 2) * DT10, y0: -tot * 1.05, y1: tot * 1.05 }, ts = Array.from(re, (v, n) => (n - NT10 / 2) * DT10);
  plotAxes(g1, '時間 [ms]', 'コイルが受けた信号（全部の場所の足し算。青 = 実部、灰 = 虚部）', [-0.6, -0.3, 0, 0.3, 0.6], [0]); drawCurve(g1, im, DIMC, 1.2, ts); drawCurve(g1, re, ICE, 2.2, ts);
  // ---- 下：スペクトル = 場所ごとの量
  let sp = spectrum10(re, im), g2 = { x: 90, y: mid + gh + 74, w: width - 180, h: gh, x0: -10, x1: 10, y0: 0, y1: 1.2 };
  if (G > 0) {
    let dx = binCm(1, G) - binCm(0, G), fov = dx * NT10, pts = [], xs = []; for (let k = 0; k < NT10; k++) { let x = binCm(k, G); if (Math.abs(x) <= 10) { xs.push(x); pts.push(sp[k] / dx); } }
    plotAxes(g2, '周波数から読みかえた場所 [cm]', '信号の FFT（こはく色）と、本当の濃さ（白）', [-10, -5, 0, 5, 10], [0, 0.5, 1]); let tr = [], tx = []; for (let x = -10; x <= 10; x += 0.05) { tx.push(x); tr.push(density10(tubes10, x)); } drawCurve(g2, tr, INK, 1, tx); drawCurve(g2, pts, AMB, 2.5, xs);
    if (fov < 20) { noStroke(); fill(255, 134, 134, 26); rect(g2.x, g2.y, gX(g2, -fov / 2) - g2.x, g2.h); rect(gX(g2, fov / 2), g2.y, g2.x + g2.w - gX(g2, fov / 2), g2.h); }
    note('1 cm ごとに ' + fmtN(freqAt(G, 1), 2) + ' kHz ずれる　細かさ（1 点のはば）' + fmtN(dx * 10, 1) + ' mm　見える範囲 ' + fmtN(fov, 1) + ' cm' + (fov < 19.9 ? '　← 範囲の外（赤）の物は、反対側に折り返して写る' : ''), 90, height - 40, fov < 19.9 ? ROSE : ICE, 14);
  } else { panelBox(g2.x, g2.y, g2.w, g2.h); note('傾きが 0 だと、どの場所も同じ速さで回る → 信号は 1 つの周波数だけ。場所は分からない', g2.x + 24, g2.y + g2.h / 2, ROSE, 15); }
  if (noise10) note('雑音 ' + fmtN(noise10 * 100, 0) + ' %（傾きが強いほど 1 点がせまく、信号が雑音に負けやすい）', width - 520, 106, ROSE, 14);
  drawSelfTest();
}
function mousePressed() { held10 = -1; if (mouseY > 195 && mouseY < 300) tubes10.forEach((t, k) => { if (Math.abs(mouseX - sx10(t.x)) < (t.w / 40) * (width - 180) + 8) held10 = k; }); }
function mouseReleased() { held10 = -1; }
function keyPressed() {
  if (key === UP_ARROW) ig10 = Math.min(GLIST10.length - 1, ig10 + 1);
  if (key === DOWN_ARROW) ig10 = Math.max(0, ig10 - 1);
  if (key === 'n' || key === 'N') { noise10 = noise10 >= 0.2 ? 0 : noise10 + 0.05; seed10++; }
  if (key === 't' || key === 'T') { if (tubes10.length < 4) tubes10.push({ x: [0, 0, -0.8, 7][tubes10.length], w: 0.8, m: 0.9 }); else tubes10.length = 1; }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('gradient_position', 'png');
  return false;
}

// やってみよう
// 1. 試験管をドラッグしよう。受けた信号の形は複雑でも、FFT の山はちゃんと動く？
// 2. 傾きを 2.5 に弱めると、山がぼける。なぜ？（周波数の差が小さいと、見分けるのに長い時間がいる）
// 3. 傾きを 20 に強めると、はしの試験管が反対側に現れる。サンプリングの「折り返し」と同じ
// 4. ★ NT10 を 256 にすると、細かさはどうなる？（受ける時間が 2 倍になる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('10 mT/m なら 1 cm で 4.258 kHz ずれる（±0.001）、見える範囲は 20 cm', near(freqAt(10, 1), 4.258, 0.001) && near((binCm(1, 10) - binCm(0, 10)) * NT10, 20, 0.01));
  let tb = [{ x: -5, w: 0.2, m: 1 }, { x: 3.4, w: 0.2, m: 0.7 }], find = (G) => { let sp = spectrum10(...signal10(tb, G)), h = NT10 / 2, a = argMax(sp.slice(0, h)), b = h + argMax(sp.slice(h)); return [a, b, sp[a], sp[b]]; }, near1 = (k, x, G) => Math.abs(binCm(k, G) - x) <= (binCm(1, G) - binCm(0, G)) * 1.0001, f = find(10);
  check('2 本の試験管の場所を、FFT の山から ±1 点で取りもどす（' + fmtN(binCm(f[0], 10), 2) + '、' + fmtN(binCm(f[1], 10), 2) + ' cm）', near1(f[0], -5, 10) && near1(f[1], 3.4, 10));
  check('山の高さの比 = 濃さの比 0.7（±15 %）', Math.abs(f[3] / f[2] - 0.7) < 0.105);
  let z = spectrum10(...signal10(tb, 0)); check('傾きが 0 だと、信号は周波数 0 だけに集まる', z[NT10 / 2] > 0.3 && z.every((v, k) => k === NT10 / 2 || v < 1e-9));
  let far = spectrum10(...signal10([{ x: 7, w: 0.1, m: 1 }], 20)); check('傾き 20 mT/m（範囲 10 cm）では、7 cm の物が −3 cm に折り返して写る（±1 点）', near1(argMax(far), -3, 20));
  let [re, im] = signal10(tb, 10); check('t = 0（受ける時間の真ん中）の信号 = 全部の量の合計。2 乗の合計は、FFT の前とあとで一致（パーセバル）', near(re[NT10 / 2], 0.2 + 0.14, 1e-9) && near(sumOf(spectrum10(re, im).map((v) => v * v)), sumOf(re.map((v, i) => v * v + im[i] * im[i])) / NT10, 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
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
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 高速フーリエ変換（基数 2）。inv = true で逆変換（1/n つき）
function fftRun(re, im, inv) {           // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = ((inv ? 2 : -2) * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function fft2d(re, im, n, inv) {         // 2 次元：行ごとに 1 次元、つぎに列ごとに 1 次元
  let a = new Float64Array(n), b = new Float64Array(n);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { a[i] = re[j * n + i]; b[i] = im[j * n + i]; } fftRun(a, b, inv); for (let i = 0; i < n; i++) { re[j * n + i] = a[i]; im[j * n + i] = b[i]; } }
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { a[j] = re[j * n + i]; b[j] = im[j * n + i]; } fftRun(a, b, inv); for (let j = 0; j < n; j++) { re[j * n + i] = a[j]; im[j * n + i] = b[j]; } }
}
// ---- 磁化の道具（ブロッホ方程式を、磁場といっしょに回る座標で）。M = [Mx, My, Mz]、つり合いは [0, 0, 1]
// 積分器は使わない：パルスは一瞬の回転、パルスのあいだは「厳密な解」（回転 + 指数関数の緩和）で進める
const GAMMA = 42.577;                    // 水素の原子核の γ/2π [MHz/T]
function rotMx(m, a) { let c = Math.cos(a), s = Math.sin(a); return [m[0], c * m[1] - s * m[2], s * m[1] + c * m[2]]; }    // x 軸のまわりに a [rad]
function rotMy(m, a) { let c = Math.cos(a), s = Math.sin(a); return [c * m[0] + s * m[2], m[1], -s * m[0] + c * m[2]]; }   // y 軸のまわりに a [rad]
function freeM(m, t, t1, t2, w) {        // 時間 t [ms] の自由な動き：横は角速度 w [rad/ms] で回りながら T2 で消え、縦は T1 で 1 にもどる
  let e1 = Math.exp(-t / t1), e2 = Math.exp(-t / t2), c = Math.cos(w * t), s = Math.sin(w * t);
  return [e2 * (c * m[0] - s * m[1]), e2 * (s * m[0] + c * m[1]), 1 + (m[2] - 1) * e1];
}
function lenM(m) { return Math.hypot(m[0], m[1], m[2]); }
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
