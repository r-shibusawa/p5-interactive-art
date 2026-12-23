// ============================================
// 06 足りない・多すぎる ─ 03 のフィルタ補正逆投影を、わざと悪い条件で使う。
// ① 角度が少ない → 放射状の筋　② X 線の量が少ない → 光子の数がばらつき（ポアソン雑音）、ざらざらになる
// ③ とても濃い物（金属の模型）→ 光子がほとんど届かず、その線の値が決まらない → 金属から筋がのびる
// 測る光子の数は、平均 I0·exp(−μ·長さ) のポアソン分布。平均 N 個なら、ばらつき（標準偏差）は √N
// ↑↓ 角度の数　← → X 線の量　M 金属の模型　H ハン窓　N 雑音の引き直し　R 最初から　S 保存
// （本物の金属の筋には、X 線のエネルギーの広がりや散乱も効く。ここでは「光子が足りない」ことだけの模型）
// ============================================

const NG06 = 128, NS06 = 128, DS06 = 2 / NS06;
const ALIST06 = [12, 24, 45, 90, 180];                     // ★ 角度の数の選びかた
const ILIST06 = [300, 1000, 3000, 10000, 100000, 1000000]; // ★ 検出器 1 つ・角度 1 つに入る光子の数 I0
const METAL06 = { x: 0.27, y: -0.32, a: 0.05, b: 0.05, phi: 0, mu: 9 };    // ★ 金属の模型（半径 0.5 cm、μ = 9 /cm）
let ia06 = 3, ii06 = 2, metal06 = false, hann06 = false, seed06 = 1, rows06 = [], cnt06 = [], done06 = 0, img06 = null, true06 = null, hist06 = [], gS06, gR06, gD06, ker06 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gR06 = grayNew(NG06, NG06); gD06 = grayNew(NG06, NG06); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function listOf(metal) { return metal ? headModel().concat([METAL06]) : headModel(); }
function photons06(row, I0) { return Array.from(row, (p) => poissonOf(I0 * Math.exp(-p * CM))); }          // 届いた光子の数（種つき乱数）
function logRow(cnt, I0) { return Float64Array.from(cnt, (c) => -Math.log(Math.max(1, c) / I0) / CM); }    // 数 → 投影の値。0 個のときは 1 個とみなす（log 0 をさける）
function noisyRows(list, nA, nS, I0) { let out = [], cn = []; for (let k = 0; k < nA; k++) { let c = photons06(sinoRow(list, (Math.PI * k) / nA, nS), I0); cn.push(c); out.push(logRow(c, I0)); } return { rows: out, cn }; }
function errIn(a, t, n) {                // 頭の中（骨の内がわ）で、金属の近くをのぞいた誤差（RMS）
  let s = 0, c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = ((i + 0.5) / n) * 2 - 1, y = 1 - ((j + 0.5) / n) * 2; if ((x / 0.55) ** 2 + (y / 0.72) ** 2 < 1 && Math.hypot(x - METAL06.x, y - METAL06.y) > 0.12) { s += (a[j * n + i] - t[j * n + i]) ** 2; c++; } }
  return Math.sqrt(s / c);
}
function resetAll() {
  seedRng(600 + seed06); let q = noisyRows(listOf(metal06), ALIST06[ia06], NS06, ILIST06[ii06]); cnt06 = q.cn; ker06 = hann06 ? hannKernel(NS06, DS06) : rampKernel(NS06, DS06); rows06 = q.rows.map((r) => filterRow(r, ker06, DS06));
  let nA = q.rows.length, a = new Float64Array(nA * NS06); q.rows.forEach((r, k) => a.set(r, k * NS06)); gS06 = grayNew(NS06, nA); grayPut(gS06, a, 0, metal06 ? 1.2 : 0.45);
  true06 = rasterEll(listOf(metal06), NG06, 3); img06 = new Float64Array(NG06 * NG06); done06 = 0;
}

function draw() {
  roomBg();
  hudTitle('足りない・多すぎる：角度、X 線の量、とても濃い物', '↑↓ 角度の数　← → X 線の量　M 金属の模型　H ハン窓　N 雑音の引き直し　R 最初から　S 保存');
  let nA = rows06.length;
  for (let k = 0; k < Math.min(4, Math.ceil(nA / 60)) && done06 < nA; k++) { smearRow(img06, NG06, rows06[done06], (Math.PI * done06) / nA, Math.PI / nA); done06++; if (done06 === nA) { hist06.push({ s: nA + ' 角度・' + ILIST06[ii06] + ' 個' + (metal06 ? '・金属' : '') + (hann06 ? '・ハン窓' : ''), e: errIn(img06, true06, NG06) }); if (hist06.length > 6) hist06.shift(); } }
  let sz = Math.min(370, (width - 160) / 3, height - 400), y0 = 128, X = (k) => 40 + k * (sz + 40);
  grayPut(gR06, img06, 0, 0.5); grayDiff(gD06, img06.map((v, i) => v - true06[i]), 0.15);
  grayDraw(gS06, X(0), y0, sz, sz); grayDraw(gR06, X(1), y0, sz, sz); grayDraw(gD06, X(2), y0, sz, sz);
  note('測ったサイノグラム（光子の数から計算）', X(0), y0 - 10, INK, 14); note('再構成した断面', X(1), y0 - 10, INK, 14); note('本当の断面との差（±0.15 /cm）', X(2), y0 - 10, INK, 14);
  tagNote('角度 ' + done06 + ' / ' + nA, X(1) + 14, y0 + sz - 14, AMB, 14); stroke(...AMB); strokeWeight(1.5); let ky = y0 + ((Math.max(1, done06) - 0.5) / nA) * sz; line(X(0), ky, X(0) + sz, ky);
  // ---- 下左：今の角度で届いた光子の数（対数）
  let gy = y0 + sz + 56, gh = Math.max(100, height - gy - 90), I0 = ILIST06[ii06], top = Math.ceil(Math.log10(I0)), g = { x: 80, y: gy, w: width * 0.4, h: gh, x0: -CM, x1: CM, y0: -0.3, y1: top + 0.2 }, c = cnt06[Math.max(0, done06 - 1)], xs = c.map((v, j) => (((j + 0.5) / NS06) * 2 - 1) * CM), yt = []; for (let k = 0; k <= top; k++) yt.push(k);
  plotAxes(g, '検出器の位置 [cm]', '届いた光子の数（めもりは 10 の何乗か。0 個は下のはし）', [-10, -5, 0, 5, 10], yt);
  drawCurve(g, c.map((v) => (v > 0 ? Math.log10(v) : -0.3)), AMB, 1.8, xs); let mn = c.reduce((m, v) => Math.min(m, v), Infinity);
  note('いちばん少ない所：' + mn + ' 個（ばらつきの割合 1/√N ≒ ' + (mn > 0 ? fmtN(100 / Math.sqrt(mn), 0) + ' %' : '決まらない') + '）', g.x + 12, g.y + gh - 12, mn < 10 ? ROSE : ICE, 13);
  // ---- 下右：設定と誤差の記録
  let tx = g.x + g.w + 50, tw = width - tx - 60; note('X 線の量 I0 = ' + I0 + ' 個（検出器 1 つ・角度 1 つ）　角度 ' + nA + (metal06 ? '　金属の模型あり' : '') + (hann06 ? '　ハン窓' : ''), tx, gy + 4, AMB, 14);
  note('頭の中の誤差（RMS、最近の 6 回。金属の近くはのぞく）', tx, gy + 28, INK, 13);
  let em = Math.max(0.05, ...hist06.map((q) => q.e)); hist06.forEach((q, k) => { let y = gy + 40 + k * 21; noStroke(); fill(...(k === hist06.length - 1 ? ICE : LINEC)); rect(tx + 210, y, (q.e / em) * (tw - 280), 14); note(q.s, tx, y + 12, DIMC, 12); note(fmtN(q.e, 3), tx + 218 + (q.e / em) * (tw - 280), y + 12, INK, 12); });
  drawSelfTest();
}
function keyPressed() {
  let old = [ia06, ii06, metal06, hann06, seed06].join();
  if (key === UP_ARROW) ia06 = Math.min(ALIST06.length - 1, ia06 + 1);
  if (key === DOWN_ARROW) ia06 = Math.max(0, ia06 - 1);
  if (key === RIGHT_ARROW) ii06 = Math.min(ILIST06.length - 1, ii06 + 1);
  if (key === LEFT_ARROW) ii06 = Math.max(0, ii06 - 1);
  if (key === 'm' || key === 'M') metal06 = !metal06;
  if (key === 'h' || key === 'H') hann06 = !hann06;
  if (key === 'n' || key === 'N') seed06++;
  if (key === 'r' || key === 'R') { ia06 = 3; ii06 = 2; metal06 = false; hann06 = false; seed06 = 1; hist06 = []; resetAll(); }
  else if (old !== [ia06, ii06, metal06, hann06, seed06].join()) resetAll();
  if (key === 's' || key === 'S') saveCanvas('artifacts', 'png');
  return false;
}

// やってみよう
// 1. X 線の量を 10 倍にすると、ざらつき（誤差）は何分の 1 になる？（めやすは 1/√10 ≒ 1/3）
// 2. 角度を 12 にして X 線の量をいちばん多くしよう。残る誤差は「雑音」？ それとも「筋」？
// 3. M で金属の模型を入れよう。X 線の量を増やすと、筋は消える？
// 4. ★ METAL06 の mu を 2 にすると（うすい金属）、筋はどうなる？ H のハン窓は、何と引きかえにざらつきを減らす？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, tx = []; rngPush(61); for (let lam of [4, 30, 200]) { let a = []; for (let i = 0; i < 20000; i++) a.push(poissonOf(lam)); let m = meanOf(a), v = varOf(a); tx.push(fmtN(v / m, 2)); if (Math.abs(m - lam) > 0.03 * lam || Math.abs(v / m - 1) > 0.1) ok = false; } rngPop();
  check('光子の数：分散 ≒ 平均（平均 4・30・200、各 20000 回、分散 / 平均 = ' + tx.join('、') + '）', ok);
  let n = 64, h = rampKernel(64, 2 / 64), rec = (metal, nA, I0, seed) => { rngPush(seed); let q = noisyRows(listOf(metal), nA, 64, I0); rngPop(); return reconAll(q.rows, n, h); }, ref = (metal, nA) => reconAll(sinoAll(listOf(metal), nA, 64), n, h);
  let base = ref(false, 45), e1 = errIn(rec(false, 45, 1e4, 5), base, n), e2 = errIn(rec(false, 45, 1e6, 5), base, n);
  check('X 線の量を 100 倍にすると、雑音は約 1/10（比 ' + fmtN(e1 / e2, 1) + '、7〜14 の範囲）', e1 / e2 > 7 && e1 / e2 < 14);
  let t = rasterEll(headModel(), n, 3), a1 = errIn(ref(false, 12), t, n), a2 = errIn(ref(false, 90), t, n); check('雑音がなくても、角度が少ないと誤差が大きい（12 で ' + fmtN(a1, 3) + '、90 で ' + fmtN(a2, 3) + '、2 倍以上）', a1 > 2 * a2 && a2 > 0);
  let m1 = errIn(rec(true, 45, 1e4, 7), ref(true, 45), n), m0 = errIn(rec(false, 45, 1e4, 7), base, n); check('光子が足りないとき、金属の模型は離れた場所の誤差も増やす（' + fmtN(m0, 3) + ' → ' + fmtN(m1, 3) + '、1.5 倍以上）', m1 > 1.5 * m0);
  rngPush(8); let q = noisyRows(listOf(true), 12, 64, 300); rngPop(); let mn = Math.min(...q.cn.map((c) => Math.min(...c))); check('0 個しか届かなくても、値は有限のまま（いちばん少ない所 ' + mn + ' 個）', mn === 0 && q.rows.every((r) => r.every((v) => isFinite(v))));
  let mk = (s) => { rngPush(s); let v = noisyRows(headModel(), 3, 64, 1000).cn; rngPop(); return intHash(v); }; check('同じ種なら同じ雑音、ちがう種ならちがう雑音', mk(3) === mk(3) && mk(3) !== mk(4));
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
