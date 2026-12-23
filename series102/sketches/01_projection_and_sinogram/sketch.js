// ============================================
// 01 投影とサイノグラム ─ 断面を、いろいろな角度から透かして測る。1 つの角度で測った「影の横の並び」が投影。
// 投影を 角度（たて）× 検出器の位置（横）に並べた図をサイノグラムという。
// 1 つの点 (x, y) は、角度 θ のとき s = x·cos θ + y·sin θ に写る → サイノグラムでは 1 本のサイン曲線になる。
// だ円の投影は閉じた式で書ける（長さ × μ）。検出器には幅があるので、その幅の平均を使う
// ドラッグ 部品を動かす　← → 角度　スペース 回す／止める　↑↓ 部品を選ぶ　P 点だけ　R 最初から　S 保存
// ============================================

const NA01 = 180, NS01 = 128;            // ★ 角度の数（0〜180° を等分）と、検出器の数
let list01 = [], sel01 = 2, th01 = 0, run01 = true, dots01 = false, rows01 = [], gBody01 = null, gSino01 = null, held01 = false, dirty01 = true, filled01 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gBody01 = grayNew(128, 128); gSino01 = grayNew(NS01, NA01);
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { list01 = dots01 ? [{ x: 0.5, y: 0.2, a: 0.05, b: 0.05, phi: 0, mu: 0.5 }] : headModel(); sel01 = dots01 ? 0 : 2; dirty01 = true; filled01 = 0; }
function sPos(x, y, th) { return x * Math.cos(th) + y * Math.sin(th); }     // 点 (x, y) が写る検出器の位置
function redo01() {
  rows01 = sinoAll(list01, NA01, NS01); grayPut(gBody01, rasterEll(list01, 128, 2), 0, 0.5); dirty01 = false;
}
function showSino() {                    // 測り終わった角度だけ見せる
  let a = new Float64Array(NA01 * NS01), m = 0; for (let r of rows01) for (let v of r) m = Math.max(m, v);
  for (let k = 0; k < NA01; k++) if (k <= filled01) a.set(rows01[k], k * NS01);
  grayPut(gSino01, a, 0, m || 1); return m || 1;
}
function geo01() { let r = Math.min(200, (width - 200) / 5.2, (height - 330) / 2.2); return { cx: 60 + r * 1.35, cy: 120 + r * 1.35, r }; }

function draw() {
  roomBg();
  hudTitle('投影とサイノグラム：角度を変えながら透かして測る', 'ドラッグ 部品を動かす　← → 角度　スペース 回す／止める　↑↓ 部品を選ぶ　P 点だけ／頭の模型　R 最初から　S 保存');
  let { cx, cy, r } = geo01();
  if (held01) { let e = list01[sel01], x = (mouseX - cx) / r, y = -(mouseY - cy) / r, q = Math.hypot(x, y), lim = 0.93 - Math.max(e.a, e.b); if (q > lim) { x *= lim / q; y *= lim / q; } e.x = x; e.y = y; dirty01 = true; }
  if (dirty01) redo01();
  if (run01) { th01 += 0.55 * Math.min(deltaTime, 50) / 1000; if (th01 >= Math.PI) th01 -= Math.PI; }
  let k = Math.min(NA01 - 1, Math.floor((th01 / Math.PI) * NA01)); if (filled01 < NA01) filled01 = Math.max(filled01, k, run01 ? 0 : k); if (k >= NA01 - 2) filled01 = NA01;
  let top = showSino(), row = rows01[k], c = Math.cos(th01), s = Math.sin(th01);
  grayDraw(gBody01, cx - r, cy - r, 2 * r, 2 * r); noFill(); stroke(...DIMC); strokeWeight(1); ellipse(cx, cy, 2 * r, 2 * r);
  let e = list01[sel01]; push(); translate(cx + e.x * r, cy - e.y * r); rotate(-e.phi); noFill(); stroke(...MINT); strokeWeight(2); ellipse(0, 0, 2 * e.a * r + 6, 2 * e.b * r + 6); pop();
  // ---- X 線の向き (−sin, cos) の線と、検出器の並び（s の向き = (cos, sin)）
  let P = (a, b) => [cx + (a * c - b * s) * r, cy - (a * s + b * c) * r];    // a = s の向き、b = 線の向き
  for (let q = -7; q <= 7; q++) { let u = q / 7.5, p1 = P(u, -1.12), p2 = P(u, 1.1); stroke(AMB[0], AMB[1], AMB[2], 90); strokeWeight(1); line(...p1, ...p2); }
  let d1 = P(-1, 1.12), d2 = P(1, 1.12); stroke(...INK); strokeWeight(3); line(...d1, ...d2);
  let pts = []; for (let j = 0; j < NS01; j++) pts.push(P(((j + 0.5) / NS01) * 2 - 1, 1.12 + (0.24 * row[j]) / top)); stroke(...ICE); strokeWeight(2); polyline(pts);
  let se = sPos(e.x, e.y, th01), m1 = P(se, -e.x * s + e.y * c), m2 = P(se, 1.12); stroke(...MINT); strokeWeight(2); line(...m1, ...m2);
  note('θ = ' + fmtN((th01 * 180) / Math.PI, 0) + '°', 40, height - 66, AMB, 16);
  note('緑の部品：x = ' + fmtN(e.x * CM, 1) + '、y = ' + fmtN(e.y * CM, 1) + ' cm、μ の差 ' + fmtN(e.mu, 2) + ' /cm', 40, height - 42, MINT, 14);
  // ---- 右上：サイノグラム
  let sx = cx + r * 1.35 + 90, sw = Math.max(260, width - sx - 40), sh = Math.max(200, (height - 200) * 0.56), sy = 124;
  grayDraw(gSino01, sx, sy, sw, sh); note('サイノグラム（たて = 角度 0〜180°、横 = 検出器の位置）', sx, sy - 10, INK, 14);
  noStroke(); fill(...DIMC); textSize(12); textAlign(RIGHT, CENTER); for (let q of [0, 45, 90, 135, 180]) text(q + '°', sx - 6, sy + (q / 180) * sh);
  let cur = []; for (let q = 0; q <= 90; q++) cur.push([sx + ((sPos(e.x, e.y, (q * Math.PI) / 90) + 1) / 2) * sw, sy + (q / 90) * sh]); stroke(...MINT, 200); strokeWeight(1.5); polyline(cur);
  stroke(...AMB); strokeWeight(1.5); line(sx, sy + (th01 / Math.PI) * sh, sx + sw, sy + (th01 / Math.PI) * sh);
  // ---- 右下：今の角度の投影
  let g = { x: sx, y: sy + sh + 50, w: sw, h: Math.max(90, height - sy - sh - 140), x0: -CM, x1: CM, y0: 0, y1: Math.max(1, Math.ceil(top * CM)) };
  plotAxes(g, '検出器の位置 s [cm]', '今の角度の投影（μ × 長さの合計）', [-10, -5, 0, 5, 10], [0, g.y1 / 2, g.y1]);
  drawCurve(g, Float64Array.from(row, (v) => v * CM), ICE, 2, Array.from(row, (v, j) => (((j + 0.5) / NS01) * 2 - 1) * CM));
  let mass = (sumOf(row) * 2 * CM * CM) / NS01; note('投影の面積 = ' + fmtN(mass, 2) + '（どの角度でも同じ。断面の μ の合計）', sx, height - 18, ICE, 14);
  note('緑の線：緑の部品の中心が描くサイン曲線　s = x·cos θ + y·sin θ', 40, height - 18, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let { cx, cy, r } = geo01(), x = (mouseX - cx) / r, y = -(mouseY - cy) / r; if (x * x + y * y > 1) return;
  let lo = dots01 ? 0 : 2, best = -1, bd = 0.12; for (let i = lo; i < list01.length; i++) { let e = list01[i], d = insideEll(e, x, y) ? 0 : Math.hypot(x - e.x, y - e.y); if (d < bd) { bd = d; best = i; if (d === 0) break; } }
  if (best >= 0) { sel01 = best; held01 = true; }
}
function mouseReleased() { held01 = false; }
function keyPressed() {
  let n = list01.length, lo = dots01 ? 0 : 2;
  if (key === ' ') run01 = !run01;
  if (key === RIGHT_ARROW) { run01 = false; th01 = (th01 + Math.PI / 36) % Math.PI; }
  if (key === LEFT_ARROW) { run01 = false; th01 = (th01 + Math.PI - Math.PI / 36) % Math.PI; }
  if (key === UP_ARROW) sel01 = sel01 + 1 >= n ? lo : sel01 + 1;
  if (key === DOWN_ARROW) sel01 = sel01 - 1 < lo ? n - 1 : sel01 - 1;
  if (key === 'p' || key === 'P') { dots01 = !dots01; resetAll(); }
  if (key === 'r' || key === 'R') { dots01 = false; run01 = true; th01 = 0; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('sinogram', 'png');
  return false;
}

// やってみよう
// 1. P で「点だけ」にして、点を真ん中へ動かそう。サイン曲線はどうなる？ 中心から遠いほど振れ幅は？
// 2. 部品を上下に動かすのと左右に動かすのとで、サイン曲線はどうちがう？
// 3. どの角度でも「投影の面積」が変わらないのはなぜ？
// 4. ★ NA01（角度の数）を 20 にすると、サイノグラムはどう見える？ 断面を復元するには何が足りなくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let H = headModel(), angs = [0, 0.4, 1.1, 2, 2.9], worst = 0, hit = 0;
  let chord = (e, th, s) => {            // べつの方法：線とだ円の交点を 2 次方程式で解く
    let c = Math.cos(e.phi), q = Math.sin(e.phi), px = s * Math.cos(th) - e.x, py = s * Math.sin(th) - e.y, dx = -Math.sin(th), dy = Math.cos(th);
    let u = (px * c + py * q) / e.a, v = (-px * q + py * c) / e.b, du = (dx * c + dy * q) / e.a, dv = (-dx * q + dy * c) / e.b, A = du * du + dv * dv, B = u * du + v * dv, D = B * B - A * (u * u + v * v - 1);
    return D > 0 ? ((2 * Math.sqrt(D)) / A) * e.mu : 0; };
  for (let th of angs) for (let e of H) for (let s = -0.95; s < 1; s += 0.031) { let v = chord(e, th, s); if (v !== 0) hit++; worst = Math.max(worst, Math.abs(v - projEll(e, th, s))); }
  check('だ円の投影の式 = 線との交点を 2 次方程式で解いた長さ × μ（5 つの角度、' + hit + ' 本、誤差 < 1e-9）', worst < 1e-9 && hit > 300);
  let total = H.reduce((t, e) => t + Math.PI * e.a * e.b * e.mu, 0), md = 0; for (let k = 0; k < 24; k++) md = Math.max(md, Math.abs((sumOf(sinoRow(H, (k * Math.PI) / 24, NS01)) * 2) / NS01 - total));
  check('投影の面積は、どの角度でも断面の合計 Σ π·a·b·μ と同じ（24 の角度、誤差 < 1e-9）', md < 1e-9 && total > 0.1);
  let ok = true; for (let k = 0; k < 20; k++) { let th = (k * Math.PI) / 20, row = sinoRow([{ x: 0.5, y: -0.3, a: 0.004, b: 0.004, phi: 0, mu: 1 }], th, NS01), sm = 0, w = 0; for (let j = 0; j < NS01; j++) { sm += row[j] * (((j + 0.5) / NS01) * 2 - 1); w += row[j]; } if (!(w > 0) || Math.abs(sm / w - (0.5 * Math.cos(th) - 0.3 * Math.sin(th))) > 1 / NS01) ok = false; }
  check('小さな点の投影は s = x·cos θ + y·sin θ に写る（20 の角度、検出器の幅の半分以内）', ok);
  let mir = 0; for (let s = -0.9; s < 0.9; s += 0.07) mir = Math.max(mir, Math.abs(projAt(H, 0.7 + Math.PI, s) - projAt(H, 0.7, -s)));
  check('反対側から透かすと左右が逆の同じ投影：p(θ + 180°, s) = p(θ, −s)（だから 180° ぶんで足りる）', mir < 1e-12);
  let bin = binEll(H[3], 0.9, 0.0, 0.05), num = 0; for (let i = 0; i < 4000; i++) num += projEll(H[3], 0.9, ((i + 0.5) / 4000) * 0.05) / 4000;
  check('幅のある検出器の平均（閉じた式）= 4000 点の数値の平均（誤差 < 1e-6）', near(bin, num, 1e-6) && Math.abs(bin) > 1e-3);
  let r1 = sinoRow(H.slice(0, 3), 1.2, 32), r2 = sinoRow(H.slice(3), 1.2, 32), r3 = sinoRow(H, 1.2, 32);
  check('重ねた部品の投影は、部品ごとの投影の足し算（線形）', r3.every((v, j) => near(v, r1[j] + r2[j], 1e-12)));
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
