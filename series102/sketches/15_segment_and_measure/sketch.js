// ============================================
// 15 画像から測る ─ 再構成した断面（03 と 06 の方法、雑音つき）から、1 つの部品を取り出して面積を測る。
// しきい値：T より明るいマスを全部取る → 骨の輪もいっしょに取れてしまう
// 領域拡張：クリックした点から始めて、T より明るい「となりのマス」へ広げる → つながった部分だけ取れる
// 正解の形との重なりは Dice 係数 = 2 × 重なり ÷（取った数 + 正解の数）。ぴったりなら 1、重ならなければ 0
// （広げる・けずるなどのモルフォロジーは series19、画像処理の表現は series86 へ）
// クリック 始める点　↑↓ しきい値 T　← → X 線の量（雑音）　M 方法　B ならし　G 正解の輪郭　R 最初から　S 保存
// ============================================

const NG15 = 128, NA15 = 90, NS15 = 128; // 断面 128 × 128、角度 90、検出器 128
const ILIST15 = [1000, 3000, 10000, 100000, 0];            // ★ X 線の量（光子の数）。0 は「雑音なし」
const PARTS15 = [2, 5, 6, 7];            // 測る候補（まわりより明るい部品）の番号
const CELL15 = 20 / NG15;                 // 1 マスの大きさ [cm]（全体が 20 cm）
let ii15 = 2, thr15 = 0.25, grow15 = true, smooth15 = false, edge15 = true, seedAt = [78, 47], target15 = 2, filt15 = [], done15 = 0, raw15 = null, im15 = null, got15 = null, ans15 = null, curve15 = [], gIm15, gOver15;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gIm15 = grayNew(NG15, NG15); gOver15 = grayNew(NG15, NG15); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  let I0 = ILIST15[ii15], h = rampKernel(NS15, 2 / NS15); seedRng(1500); filt15 = []; for (let k = 0; k < NA15; k++) { let row = sinoRow(headModel(), (Math.PI * k) / NA15, NS15); if (I0) row = row.map((p) => -Math.log(Math.max(1, poissonOf(I0 * Math.exp(-p * CM))) / I0) / CM); filt15.push(filterRow(row, h, 2 / NS15)); }
  raw15 = new Float64Array(NG15 * NG15); done15 = 0; got15 = new Uint8Array(NG15 * NG15); im15 = raw15; ans15 = answer15(target15); curve15 = [];
}
function answer15(k) { return maskOf(headModel()[k], NG15); }
function maskOf(e, n) { let o = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) o[j * n + i] = insideEll(e, ((i + 0.5) / n) * 2 - 1, 1 - ((j + 0.5) / n) * 2) ? 1 : 0; return o; }   // マスの中心が中にあれば 1
function blur3(a, n) { let o = new Float64Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) if (i + p >= 0 && i + p < n && j + q >= 0 && j + q < n) { s += a[(j + q) * n + i + p]; c++; } o[j * n + i] = s / c; } return o; }
function thrMask(a, t) { let o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] >= t ? 1 : 0; return o; }
function growMask(a, n, t, si, sj) {     // 領域拡張：始める点から、上下左右のとなりへ
  let o = new Uint8Array(n * n), st = [sj * n + si]; if (!(a[st[0]] >= t)) return o; o[st[0]] = 1;
  while (st.length) { let q = st.pop(), i = q % n, j = (q - i) / n; for (let [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let x = i + p, y = j + r; if (x >= 0 && x < n && y >= 0 && y < n && !o[y * n + x] && a[y * n + x] >= t) { o[y * n + x] = 1; st.push(y * n + x); } } }
  return o;
}
function dice15(a, b) { let c = 0, s = 0; for (let i = 0; i < a.length; i++) { c += a[i] & b[i]; s += a[i] + b[i]; } return s ? (2 * c) / s : 0; }
function cutAt(t) { return grow15 ? growMask(im15, NG15, t, seedAt[0], seedAt[1]) : thrMask(im15, t); }
function measure15() { im15 = smooth15 ? blur3(raw15, NG15) : raw15; got15 = cutAt(thr15); ans15 = answer15(target15); curve15 = []; for (let t = 0.12; t <= 0.4001; t += 0.01) curve15.push([t, dice15(cutAt(t), ans15)]); }
function geo15() { let sz = Math.min(430, width * 0.34, height - 330); return { sz, x1: 40, x2: 80 + sz, y0: 130 }; }

function draw() {
  roomBg();
  hudTitle('画像から測る：取り出して、面積を出して、正解とくらべる', 'クリック 始める点　↑↓ しきい値　← → X 線の量（雑音）　M しきい値／領域拡張　B ならし　G 正解の輪郭　R 最初から　S 保存');
  if (done15 < NA15) { for (let k = 0; k < 4 && done15 < NA15; k++, done15++) smearRow(raw15, NG15, filt15[done15], (Math.PI * done15) / NA15, Math.PI / NA15); if (done15 >= NA15) measure15(); }
  let { sz, x1, x2, y0 } = geo15(), nGot = sumOf(got15), nAns = sumOf(ans15), d = dice15(got15, ans15), ar = nGot * CELL15 * CELL15, e = headModel()[target15], real = Math.PI * e.a * e.b * CM * CM;
  grayPut(gIm15, im15, 0, 0.5); grayDraw(gIm15, x1, y0, sz, sz); note('再構成した断面' + (smooth15 ? '（3 × 3 でならした）' : ''), x1, y0 - 12, INK, 14);
  let q = gOver15.id.data; for (let i = 0; i < NG15 * NG15; i++) { let v = clampv(im15[i] / 0.5, 0, 1) * 110, g = got15[i], a = ans15[i]; q[4 * i] = v + (g ? (a ? 60 : 145) : a ? 20 : 0); q[4 * i + 1] = v + (g ? (a ? 140 : 40) : a ? 60 : 0); q[4 * i + 2] = v + (g ? (a ? 90 : 40) : a ? 145 : 0); q[4 * i + 3] = 255; }
  gOver15.cx.putImageData(gOver15.id, 0, 0); grayDraw(gOver15, x2, y0, sz, sz); note('取り出した部分　緑 = 正しい　赤 = 取りすぎ　青 = 取り残し', x2, y0 - 12, INK, 14);
  if (edge15) for (let x of [x1, x2]) { push(); translate(x + ((e.x + 1) / 2) * sz, y0 + ((1 - e.y) / 2) * sz); rotate(-e.phi); noFill(); stroke(...MINT); strokeWeight(1.5); ellipse(0, 0, e.a * sz, e.b * sz); pop(); }
  let sx = x1 + ((seedAt[0] + 0.5) / NG15) * sz, sy = y0 + ((seedAt[1] + 0.5) / NG15) * sz; if (grow15) { stroke(...AMB); strokeWeight(2.5); line(sx - 8, sy, sx + 8, sy); line(sx, sy - 8, sx, sy + 8); }
  if (done15 < NA15) tagNote('再構成中 ' + done15 + ' / ' + NA15, x1 + 14, y0 + sz - 14, AMB, 14);
  // ---- 右：数字
  let tx = x2 + sz + 36; note('方法：' + (grow15 ? '領域拡張' : 'しきい値だけ') + '（M）', tx, y0 + 14, AMB, 16); note('しきい値 T = ' + fmtN(thr15, 2) + ' /cm', tx, y0 + 42, AMB, 16); note('X 線の量 ' + (ILIST15[ii15] ? ILIST15[ii15] + ' 個' : '雑音なし'), tx, y0 + 70, INK, 14);
  note('面積 ' + fmtN(ar, 2) + ' cm²', tx, y0 + 118, ICE, 22); note('正解 ' + fmtN(real, 2) + ' cm²（π × 半径 × 半径）', tx, y0 + 144, DIMC, 13); note('Dice ' + fmtN(d, 3), tx, y0 + 186, d > 0.9 ? OKC : d > 0.7 ? AMB : ROSE, 22); note('取った数 ' + nGot + '、正解 ' + nAns + ' マス', tx, y0 + 210, DIMC, 13); note('1 マス = ' + fmtN(CELL15 * 10, 2) + ' mm 四方', tx, y0 + 232, DIMC, 13);
  note(grow15 ? '始める点（＋）から、つながった所だけ' : 'T より明るい所は、骨も全部', tx, y0 + 268, INK, 13); note('T は、部品とまわりの中間くらいが', tx, y0 + 294, DIMC, 13); note('ちょうどよい（ここでは 0.20 と 0.30）', tx, y0 + 314, DIMC, 13);
  // ---- 下左：ヒストグラム、下右：T と Dice
  let gy = y0 + sz + 54, gh = Math.max(90, height - gy - 86), g1 = { x: 80, y: gy, w: width * 0.4, h: gh, x0: 0, x1: 0.6, y0: 0, y1: 1.05 }, hs = new Float64Array(60); for (let v of im15) { let k = Math.floor(v * 100); if (k >= 8 && k < 60) hs[k]++; } let hm = Math.max(1, ...hs);
  plotAxes(g1, '再構成した値 μ [1/cm]', 'マスの数の分布（外の空気はのぞく）', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], []); noStroke(); for (let k = 8; k < 60; k++) { fill(...(k / 100 >= thr15 - 1e-9 ? AMB : LINEC)); let hh = (hs[k] / hm) * gh * 0.95; rect(gX(g1, k / 100), gy + gh - hh, g1.w / 60 - 1, hh); } stroke(...ROSE); strokeWeight(2); line(gX(g1, thr15), gy, gX(g1, thr15), gy + gh);
  let g2 = { x: g1.x + g1.w + 80, y: gy, w: width - g1.x - g1.w - 140, h: gh, x0: 0.12, x1: 0.4, y0: 0, y1: 1.05 }; plotAxes(g2, 'しきい値 T', 'T を変えたときの Dice', [0.15, 0.2, 0.25, 0.3, 0.35, 0.4], [0, 0.5, 1]); if (curve15.length) drawCurve(g2, curve15.map((c) => c[1]), ICE, 2.5, curve15.map((c) => c[0])); noStroke(); fill(...ROSE); if (done15 >= NA15) ellipse(gX(g2, thr15), gY(g2, d), 11, 11);
  drawSelfTest();
}
function mousePressed() {
  let { sz, x1, x2, y0 } = geo15(); for (let x of [x1, x2]) { let i = Math.floor(((mouseX - x) / sz) * NG15), j = Math.floor(((mouseY - y0) / sz) * NG15); if (i < 0 || i >= NG15 || j < 0 || j >= NG15) continue; seedAt = [i, j]; for (let k of PARTS15) if (insideEll(headModel()[k], ((i + 0.5) / NG15) * 2 - 1, 1 - ((j + 0.5) / NG15) * 2)) target15 = k; if (done15 >= NA15) measure15(); }
}
function keyPressed() {
  if (key === UP_ARROW) thr15 = Math.min(0.4, Math.round((thr15 + 0.01) * 100) / 100);
  if (key === DOWN_ARROW) thr15 = Math.max(0.12, Math.round((thr15 - 0.01) * 100) / 100);
  if (key === RIGHT_ARROW) { ii15 = Math.min(ILIST15.length - 1, ii15 + 1); resetAll(); }
  if (key === LEFT_ARROW) { ii15 = Math.max(0, ii15 - 1); resetAll(); }
  if (key === 'm' || key === 'M') grow15 = !grow15;
  if (key === 'b' || key === 'B') smooth15 = !smooth15;
  if (key === 'g' || key === 'G') edge15 = !edge15;
  if (key === 'r' || key === 'R') { ii15 = 2; thr15 = 0.25; grow15 = true; smooth15 = false; edge15 = true; seedAt = [78, 47]; target15 = 2; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('segment', 'png');
  if (done15 >= NA15) measure15();
  return false;
}

// やってみよう
// 1. M で「しきい値だけ」にすると、赤（取りすぎ）はどこに出る？
// 2. ↓ で T を下げていくと、あるところで急に広がる。Dice のグラフでは？
// 3. ← で X 線の量を減らすと、取り出しはどうなる？ B でならすと？（ならすと、小さな部品はどうなる？）
// 4. 小さな丸（下の 3 つ）をクリックして測ろう。大きい部品とくらべて、Dice はなぜ低くなりやすい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let H = headModel(), n = NG15, a = maskOf(H[2], n), b = maskOf(H[5], n);
  check('Dice 係数：同じ形なら 1、重ならない形なら 0', dice15(a, a) === 1 && dice15(a, b) === 0 && sumOf(a) > 100 && sumOf(b) > 10);
  let w = 0; for (let r of [0.17, 0.3, 0.5]) { let c = sumOf(maskOf({ x: 0.23, y: 0.26, a: r, b: r, phi: 0, mu: 1 }, n)) * CELL15 * CELL15, t = Math.PI * r * r * CM * CM; w = Math.max(w, Math.abs(c / t - 1)); } check('マスを数えた面積は、円の本当の面積の 3 % 以内（3 つの半径、最大 ' + fmtN(w * 100, 1) + ' %）', w < 0.03);
  let im = rasterEll(H, n, 3), g = growMask(im, n, 0.25, 78, 47), t = thrMask(im, 0.25); check('領域拡張は、つながった部品だけ（Dice ' + fmtN(dice15(g, a), 3) + '）。しきい値だけだと骨も入る（' + fmtN(dice15(t, a), 3) + '）', dice15(g, a) > 0.95 && dice15(t, a) < 0.5 && g.every((v, i) => v <= t[i]));
  let rec = (I0, seed) => { rngPush(seed); let h = rampKernel(64, 2 / 64), rows = sinoAll(H, 60, 64).map((r) => (I0 ? r.map((p) => -Math.log(Math.max(1, poissonOf(I0 * Math.exp(-p * CM))) / I0) / CM) : r)); rngPop(); return reconAll(rows, 64, h); }, an = maskOf(H[2], 64), d0 = dice15(growMask(rec(0, 1), 64, 0.25, 39, 23), an), d1 = meanOf([1, 2, 3, 4].map((s) => dice15(growMask(rec(300, s), 64, 0.25, 39, 23), an)));
  check('再構成した断面でも取り出せる（雑音なし Dice ' + fmtN(d0, 2) + '）。雑音が大きいと下がる（' + fmtN(d1, 2) + '）', d0 > 0.88 && d1 < d0 - 0.05);
  let c = Float64Array.from({ length: 256 }, () => 0.2); check('始める点が T より暗ければ、何も取らない。全部が明るければ全部取る', sumOf(growMask(c, 16, 0.3, 5, 5)) === 0 && sumOf(growMask(c, 16, 0.1, 5, 5)) === 256);
  let f = blur3(im, n); check('3 × 3 のならし：平らな所の値は変わらない', near(f[64 * n + 100], im[64 * n + 100], 1e-9) && im[64 * n + 100] > 0.1);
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
// ---- 断面を計算する道具（平行な線の CT）。1 つの角度の投影 → ランプフィルタ → 塗り戻し
function rampKernel(n, ds) {             // ランプフィルタ（|周波数| に比例）を位置の世界で書いたもの：0 番目 1/(4ds²)、奇数 −1/(π²k²ds²)、偶数 0
  let h = new Float64Array(n); h[0] = 1 / (4 * ds * ds); for (let k = 1; k < n; k += 2) h[k] = -1 / (Math.PI * Math.PI * k * k * ds * ds); return h;
}
function hannKernel(n, ds) { let h = rampKernel(n + 1, ds), o = new Float64Array(n); for (let k = 0; k < n; k++) o[k] = 0.5 * h[k] + 0.25 * (h[Math.abs(k - 1)] + h[k + 1]); return o; }   // ランプ × ハン窓（高い周波数をおさえる）
function filterRow(row, h, ds) {         // たたみこみ
  let n = row.length, o = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += row[j] * h[i > j ? i - j : j - i]; o[i] = s * ds; }
  return o;
}
function smearRow(img, n, row, th, wt) { // 塗り戻し：各マスに、そのマスを通った線の値（となりの検出器と直線で補間）を足す
  let nS = row.length, c = Math.cos(th), s = Math.sin(th), k = nS / 2, dx = 2 / n;
  for (let j = 0; j < n; j++) { let y = 1 - (j + 0.5) * dx, u = ((0.5 * dx - 1) * c + y * s + 1) * k - 0.5, du = dx * c * k;
    for (let i = 0; i < n; i++, u += du) { let q = Math.floor(u); if (q >= 0 && q < nS - 1) { let f = u - q; img[j * n + i] += wt * (row[q] * (1 - f) + row[q + 1] * f); } } }
}
function reconAll(rows, n, h) {          // 投影の組（角度は 0〜π を等分）→ 断面。h がなければフィルタなし
  let o = new Float64Array(n * n), nA = rows.length, ds = 2 / rows[0].length;
  for (let k = 0; k < nA; k++) smearRow(o, n, h ? filterRow(rows[k], h, ds) : rows[k], (Math.PI * k) / nA, Math.PI / nA);
  return o;
}
function sinoAll(list, nA, nS) { let o = []; for (let k = 0; k < nA; k++) o.push(sinoRow(list, (Math.PI * k) / nA, nS)); return o; }
function errDisk(a, b, n, r) {           // 半径 r の円の中での 2 乗平均の誤差（RMS）
  let s = 0, c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = ((i + 0.5) / n) * 2 - 1, y = 1 - ((j + 0.5) / n) * 2; if (x * x + y * y < r * r) { s += (a[j * n + i] - b[j * n + i]) ** 2; c++; } }
  return c ? Math.sqrt(s / c) : 0;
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
