// ============================================
// 11 k 空間 ─ MRI が測っているのは、絵そのものではなく、絵の 2 次元フーリエ変換（k 空間）。逆変換すると絵になる。
// 中心 = ゆっくり変わる明るさ（全体の形）、外側 = 細かい変化（輪郭）。1 つの点は、1 つのしま模様にあたる。
// 行を 1 本おきに間引くと、測る時間は半分になるが、絵は「元の絵と、半分ずらした絵」が重なって折り返す（それぞれ半分の明るさ）
// ドラッグ k 空間に描く／消す　E 描く・消すの切りかえ　1 全部　2 中心だけ　3 外側だけ　4 行を間引く　5 空にする　↑↓ 大きさ／間引き方　S 保存
// ============================================

const NK11 = 128, HK11 = NK11 / 2;       // 128 × 128
const RAD_START = 14;                    // ★ 中心だけ／外側だけ の境目の半径（はじめの値）
let kr11, ki11, amp11, keep11 = null, mode11 = 2, rad11 = RAD_START, skip11 = 2, brush11 = 5, erase11 = true, im11 = null, dirty11 = true, gK11, gIm11, gRef11, gWave11, ref11 = null, hover11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gK11 = grayNew(NK11, NK11); gIm11 = grayNew(NK11, NK11); gRef11 = grayNew(NK11, NK11); gWave11 = grayNew(64, 64);
  ref11 = rasterEll(headModel(), NK11, 3); [kr11, ki11] = toK(ref11, NK11); amp11 = Float64Array.from(kr11, (v, i) => Math.log10(1e-4 + Math.hypot(v, ki11[i]))); keep11 = makeKeep(mode11, NK11, rad11, skip11); grayPut(gRef11, ref11, 0, 0.5);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 絵 ⇄ k 空間。k 空間は中心が周波数 0 になるように並べる（列 i ↔ 周波数 i − n/2、行 j ↔ j − n/2）
function toK(im, n) { let a = Float64Array.from(im), b = new Float64Array(n * n); fft2d(a, b, n, false); return [shiftK(a, n), shiftK(b, n)]; }
function shiftK(a, n) { let o = new Float64Array(n * n), h = n / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) o[((j + h) % n) * n + ((i + h) % n)] = a[j * n + i]; return o; }
function fromK(kr, ki, keep, n) {        // 残した点だけで逆変換 → [実部, 虚部]
  let a = Float64Array.from(kr, (v, i) => (keep[i] ? v : 0)), b = Float64Array.from(ki, (v, i) => (keep[i] ? v : 0)); a = shiftK(a, n); b = shiftK(b, n); fft2d(a, b, n, true); return [a, b];
}
function makeKeep(mode, n, r, skip) {
  let o = new Uint8Array(n * n), h = n / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let d = Math.hypot(i - h, j - h); o[j * n + i] = mode === 1 ? 1 : mode === 2 ? (d <= r ? 1 : 0) : mode === 3 ? (d > r ? 1 : 0) : mode === 4 ? ((j - h) % skip === 0 ? 1 : 0) : 0; }
  return o;
}
function geo11() { let sz = Math.min(390, (width - 160) / 3, height - 380); return { sz, y0: 128, X: (k) => 40 + k * (sz + 40) }; }

function draw() {
  roomBg();
  hudTitle('k 空間：MRI は、絵のフーリエ変換を測っている', 'ドラッグ k 空間に描く／消す　E 描く・消す　1 全部　2 中心だけ　3 外側だけ　4 行を間引く　5 空にする　↑↓ 大きさ／間引き方　R 最初から　S 保存');
  let { sz, y0, X } = geo11(), i = Math.floor(((mouseX - X(0)) / sz) * NK11), j = Math.floor(((mouseY - y0) / sz) * NK11), on = i >= 0 && i < NK11 && j >= 0 && j < NK11; hover11 = on ? [i - HK11, j - HK11] : null;
  if (mouseIsPressed && on) { for (let q = -brush11; q <= brush11; q++) for (let p = -brush11; p <= brush11; p++) if (p * p + q * q <= brush11 * brush11 && i + p >= 0 && i + p < NK11 && j + q >= 0 && j + q < NK11) keep11[(j + q) * NK11 + i + p] = erase11 ? 0 : 1; dirty11 = true; mode11 = 0; }
  if (dirty11) { let [a, b] = fromK(kr11, ki11, keep11, NK11); im11 = a.map((v, q) => Math.hypot(v, b[q])); let top = Math.max(1e-9, im11.reduce((m, v) => Math.max(m, v), 0)); grayPut(gIm11, im11, 0, mode11 === 3 || top < 0.2 ? top * 0.7 : mode11 === 4 ? 0.5 / skip11 : 0.5); grayPut(gK11, amp11.map((v, q) => (keep11[q] ? v + 1 : -9)), -1.6, 3.4); dirty11 = false; }
  grayDraw(gK11, X(0), y0, sz, sz); grayDraw(gIm11, X(1), y0, sz, sz); grayDraw(gRef11, X(2), y0, sz, sz);
  let cnt = sumOf(keep11); note('k 空間（大きさの対数、黒 = 使わない点）', X(0), y0 - 10, INK, 14); note('逆フーリエ変換した絵', X(1), y0 - 10, AMB, 14); note('全部使った絵（くらべる用）', X(2), y0 - 10, INK, 14);
  if (on) { noFill(); stroke(...(erase11 ? ROSE : MINT)); strokeWeight(2); ellipse(mouseX, mouseY, ((2 * brush11 + 1) / NK11) * sz, ((2 * brush11 + 1) / NK11) * sz); }
  // ---- 下左：1 点 = 1 つのしま模様
  let gy = y0 + sz + 34, ws = Math.max(110, height - gy - 66), kx = hover11 ? hover11[0] : 3, ky = hover11 ? hover11[1] : 2, w = new Float64Array(4096); for (let q = 0; q < 64; q++) for (let p = 0; p < 64; p++) w[q * 64 + p] = Math.cos((2 * Math.PI * (kx * p + ky * q)) / 64);
  grayPut(gWave11, w, -1.2, 1.2); grayDraw(gWave11, X(0), gy, ws, ws); note(hover11 ? 'マウスの下の点' : '例：点 (3, 2)', X(0) + ws + 16, gy + 16, AMB, 14); note('横に ' + kx + ' 回、たてに ' + ky + ' 回', X(0) + ws + 16, gy + 40, INK, 14); note('波うつ しま模様 1 枚', X(0) + ws + 16, gy + 60, INK, 14); note('絵 = しま模様の足し算', X(0) + ws + 16, gy + 86, DIMC, 13); note('（±32 より外は、この絵', X(0) + ws + 16, gy + 108, DIMC, 12); note('　では細かすぎて写らない）', X(0) + ws + 16, gy + 124, DIMC, 12);
  // ---- 下中・下右
  let names = ['手で描いた形', '全部使う', '中心だけ（半径 ' + rad11 + '）', '外側だけ（半径 ' + rad11 + ' より外）', skip11 + ' 行に 1 行だけ', '空（ドラッグで描こう）'], why = ['どの点を消すと、絵の何が変わる？', '絵は完全にもどる', '全体の明るさと形は出るが、ぼける', '輪郭だけが残る（平均の明るさは 0）', '絵が ' + skip11 + ' つ、たてにずれて重なる（折り返し）', 'まだ何も使っていない'];
  note(names[mode11], X(1), gy + 20, AMB, 18); note(why[mode11], X(1), gy + 48, INK, 15); note('使っている点：' + fmtN((cnt / (NK11 * NK11)) * 100, 1) + ' %　ドラッグは「' + (erase11 ? '消す' : '描く') + '」（E）', X(1), gy + 76, ICE, 14);
  if (mode11 === 4) note('絵 = (元の絵 + ' + (skip11 === 2 ? '半分' : '1/4 ずつ') + 'ずらした絵) ÷ ' + skip11 + '。明るさは ' + skip11 + ' 倍して表示', X(1), gy + 100, DIMC, 13);
  let e = 0, t = 0; for (let q = 0; q < amp11.length; q++) { let v = kr11[q] ** 2 + ki11[q] ** 2; t += v; if (keep11[q]) e += v; } note('エネルギー（2 乗の合計）の ' + fmtN((e / t) * 100, 1) + ' % を使っている', X(1), gy + 126, ICE, 14); note('中心の近くに、エネルギーのほとんどが集まっている', X(1), gy + 148, DIMC, 13);
  drawSelfTest();
}
function setMode(m) { mode11 = m; keep11 = makeKeep(m, NK11, rad11, skip11); dirty11 = true; if (m === 5) erase11 = false; if (m === 1) erase11 = true; }
function keyPressed() {
  if (key >= '1' && key <= '5') setMode(+key);
  if (key === 'e' || key === 'E') erase11 = !erase11;
  if (key === UP_ARROW || key === DOWN_ARROW) { let d = key === UP_ARROW ? 1 : -1; if (mode11 === 4) skip11 = d > 0 ? 4 : 2; else if (mode11 === 2 || mode11 === 3) rad11 = clampv(rad11 + 2 * d, 2, 60); else brush11 = clampv(brush11 + d, 1, 16); if (mode11 >= 2 && mode11 <= 4) setMode(mode11); }
  if (key === 'r' || key === 'R') { rad11 = RAD_START; skip11 = 2; brush11 = 5; erase11 = true; setMode(2); }
  if (key === 's' || key === 'S') saveCanvas('k_space', 'png');
  return false;
}

// やってみよう
// 1. 1 で全部にもどし、E で「消す」にして、中心の小さな 1 点だけ消そう。絵はどう変わる？ 外側を消すと？
// 2. 5 で空にして、中心の近くから少しずつ描いてみよう。いくつの点で頭の形が見える？
// 3. 4 の間引きで、↑ を押すと 4 行に 1 行。測る時間は 1/4 になるが、絵は？
// 4. ★ makeKeep に「上半分だけ」を足してみよう。絵が実数なら、残り半分は対称から作れるはず

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 64, h = 32, im = rasterEll(headModel(), n, 2), [kr, ki] = toK(im, n), full = fromK(kr, ki, makeKeep(1, n, 0, 1), n), top = 0; for (let i = 0; i < im.length; i++) top = Math.max(top, Math.abs(full[0][i] - im[i]), Math.abs(full[1][i]));
  check('全部の k 空間を逆変換すると、元の絵にもどる（誤差 < 1e-9）', top < 1e-9 && Math.max(...im) > 0.4);
  let edge = (a) => { let s = 0; for (let j = 0; j < n; j++) for (let i = 1; i < n; i++) s += (a[j * n + i] - a[j * n + i - 1]) ** 2; return s; }, low = fromK(kr, ki, makeKeep(2, n, 8, 1), n)[0], e = edge(low) / edge(im);
  check('中心だけ：輪郭のエネルギー（となりとの差の 2 乗）が減る（' + fmtN(e * 100, 0) + ' % に）、平均の明るさは同じ', e < 0.5 && e > 0 && near(meanOf(low), meanOf(im), 1e-9));
  let high = fromK(kr, ki, makeKeep(3, n, 8, 1), n)[0]; check('外側だけ：平均の明るさは 0。中心だけの絵と足すと、元にもどる（1e-9）', near(meanOf(high), 0, 1e-9) && im.every((v, i) => near(low[i] + high[i], v, 1e-9)));
  let al = fromK(kr, ki, makeKeep(4, n, 0, 2), n)[0], w = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) w = Math.max(w, Math.abs(al[j * n + i] - 0.5 * (im[j * n + i] + im[((j + h) % n) * n + i])));
  check('1 行おき（偶数の行）：絵 = (元の絵 + 半分ずらした絵) ÷ 2（誤差 < 1e-9）', w < 1e-9 && Math.abs(al[h] - im[h]) > 1e-3);
  let ek = 0, ei = 0; for (let i = 0; i < im.length; i++) { ek += kr[i] ** 2 + ki[i] ** 2; ei += im[i] ** 2; } check('パーセバルの等式：絵の 2 乗の合計 = k 空間の 2 乗の合計 ÷ マスの数', near(ek / (n * n), ei, 1e-9 * ei) && ei > 1);
  let one = new Uint8Array(n * n), a1 = new Float64Array(n * n); one[(h + 2) * n + h + 3] = 1; a1[(h + 2) * n + h + 3] = n * n; let wv = fromK(a1, new Float64Array(n * n), one, n)[0], ok = true; for (let j = 0; j < n; j += 5) for (let i = 0; i < n; i += 3) if (!near(wv[j * n + i], Math.cos((2 * Math.PI * (3 * i + 2 * j)) / n), 1e-9)) ok = false;
  check('k 空間の 1 点 (3, 2) は、横に 3 回・たてに 2 回波うつ しま模様', ok);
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
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
}
// ---- 断面の模型：だ円を重ねたもの（自作の形と値。本物の体のデータではない）
// 座標は −1〜1（1 = 10 cm、たては上がプラス）。e = { x, y, a, b, phi, mu }：中心、2 つの半径、傾き [rad]、足す弱まり方 μ [1/cm]
const CM = 10;                           // 座標の 1 が何 cm か
function headModel() {                   // 頭のような形：骨の輪の中に、水に近い中身と、いくつかの部品
  return [
    { x: 0, y: 0, a: 0.68, b: 0.86, phi: 0, mu: 0.5 }, { x: 0, y: 0, a: 0.6, b: 0.78, phi: 0, mu: -0.3 },
    { x: 0.23, y: 0.26, a: 0.17, b: 0.17, phi: 0, mu: 0.1 }, { x: -0.24, y: 0.14, a: 0.12, b: 0.3, phi: 0.5, mu: -0.1 },
    { x: 0.08, y: -0.2, a: 0.24, b: 0.08, phi: 0.25, mu: -0.07 },
    { x: -0.2, y: -0.48, a: 0.06, b: 0.06, phi: 0, mu: 0.12 }, { x: 0.01, y: -0.52, a: 0.045, b: 0.045, phi: 0, mu: 0.12 }, { x: 0.18, y: -0.48, a: 0.03, b: 0.03, phi: 0, mu: 0.12 }];
}
function insideEll(e, x, y) { let c = Math.cos(e.phi), s = Math.sin(e.phi), u = ((x - e.x) * c + (y - e.y) * s) / e.a, v = (-(x - e.x) * s + (y - e.y) * c) / e.b; return u * u + v * v <= 1; }
function muAt(list, x, y) { let m = 0; for (let e of list) if (insideEll(e, x, y)) m += e.mu; return m; }
function projEll(e, th, s) {             // 角度 th・位置 s の線がだ円を通る長さ × μ（閉じた式）：2ab√(A² − t²) / A²
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A2 = e.a * e.a * c * c + e.b * e.b * q * q, t = s - (e.x * Math.cos(th) + e.y * Math.sin(th)), d = A2 - t * t;
  return d > 0 ? (2 * e.a * e.b * e.mu * Math.sqrt(d)) / A2 : 0;
}
function projAt(list, th, s) { let p = 0; for (let e of list) p += projEll(e, th, s); return p; }   // 線は s = x·cos(th) + y·sin(th)
function binEll(e, th, s0, s1) {         // 幅のある検出器：s0〜s1 の平均（√ の積分も閉じた式）
  let c = Math.cos(th - e.phi), q = Math.sin(th - e.phi), A = Math.sqrt(e.a * e.a * c * c + e.b * e.b * q * q), m = e.x * Math.cos(th) + e.y * Math.sin(th);
  let G = (s) => { let u = clampv((s - m) / A, -1, 1); return Math.asin(u) + u * Math.sqrt(1 - u * u); };
  return (e.mu * e.a * e.b * (G(s1) - G(s0))) / (s1 - s0);
}
function sinoRow(list, th, nS) { let o = new Float64Array(nS), ds = 2 / nS; for (let e of list) for (let j = 0; j < nS; j++) o[j] += binEll(e, th, -1 + j * ds, -1 + (j + 1) * ds); return o; }   // 1 つの角度の投影（検出器 nS 個、−1〜1）
function rasterEll(list, n, sub) {       // 断面を n × n のマスに塗る（1 マスを sub × sub 点の平均で。0 行目が上）
  let o = new Float64Array(n * n); sub = sub || 3;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 0; for (let q = 0; q < sub; q++) for (let p = 0; p < sub; p++) m += muAt(list, ((i + (p + 0.5) / sub) / n) * 2 - 1, 1 - ((j + (q + 0.5) / sub) / n) * 2); o[j * n + i] = m / (sub * sub); }
  return o;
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
