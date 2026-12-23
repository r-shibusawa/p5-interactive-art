// ============================================
// 15 頭皮マップを描く ─ 電極は 19 個しかない。電極と電極のあいだの値は、まわりの電極の値から「補間」して色で描く。
// 補間の方法：距離の逆数の重みづけ（IDW）。点 x の値 = Σ w_i·v_i / Σ w_i、w_i = 1 / (電極 i までの距離)^p。
// 左：モデルの「本当の電位」（頭を均一な導体とみなした双極子の電位を、頭の表面のすべての点で計算）
// 右：19 個の電極の値だけから補間した地図。p を変えると、なめらかさが変わる。地図は時間とともに動く
// 1 後頭の α（スローモーション）　2 前頭の大きな山（まばたきの模型）　3 動く源　↑↓ 重みの指数 p　E 電極の名前　スペース 止める　S 画像を保存
// ============================================

const GRID15 = 72;                        // ★ 地図の細かさ（72 × 72 マス）
let pat15 = 1, pw15 = 2, tSec15 = 0, running15 = true, names15 = true, top15 = 1;
let imgTrue15 = null, imgIdw15 = null, flat15 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  imgTrue15 = createImage(GRID15, GRID15); imgIdw15 = createImage(GRID15, GRID15);
  flat15 = E1020.map((e, i) => eFlat(i));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 模型の源（時刻 t [秒]）→ [位置 x, y, z [m], 双極子 px, py, pz [nA·m]]
function sourceAt(pat, t) {
  if (pat === 1) { let a = 220 * Math.sin(2 * Math.PI * 0.8 * t); return [0, -0.055, 0.012, 0, -a, 0.1 * a]; }           // 後頭の α（本当は 1 秒に 10 回。ここではゆっくり）
  if (pat === 2) { let ph = (t % 2.5) - 0.8, a = 900 * Math.exp(-(ph / 0.25) * (ph / 0.25)); return [0, 0.075, -0.02, 0, 0.3 * a, a]; }   // 前頭：2.5 秒ごとの山
  let w = 2 * Math.PI * 0.15 * t, r = 0.045;                                                                              // 頭の中をまわる源（外向き）
  return [r * Math.sin(w), r * Math.cos(w), 0.035, 150 * Math.sin(w), 150 * Math.cos(w), 120];
}
function flatTo3d(u, v) {                // 上から見た図の点（−1〜1）→ 頭の表面の点 [m]
  let rr = Math.hypot(u, v), th = (rr * 100 * Math.PI) / 180, az = Math.atan2(u, v);
  return [HEAD_R * Math.sin(th) * Math.sin(az), HEAD_R * Math.sin(th) * Math.cos(az), HEAD_R * Math.cos(th)];
}
function potOn(s, e) { return dipoleUv(s[3], s[4], s[5], s[0], s[1], s[2], e[0], e[1], e[2]); }
function elecVals(s) { let o = []; for (let i = 0; i < 19; i++) o.push(potOn(s, ePos(i))); return o; }
// ---- 補間：距離の逆数の重みづけ（IDW）。電極の真上では、その電極の値そのもの
function idwAt(u, v, pts, vals, pw) {
  let sw = 0, sv = 0;
  for (let i = 0; i < pts.length; i++) {
    let d2 = (u - pts[i][0]) * (u - pts[i][0]) + (v - pts[i][1]) * (v - pts[i][1]);
    if (d2 < 1e-18) return vals[i];
    let w = Math.pow(d2, -pw / 2); sw += w; sv += w * vals[i];
  }
  return sv / sw;
}
function mapsFor(s, pts, pw, n) {        // n × n マスの 2 枚の地図（本当の電位と補間）。頭の外は NaN
  let vals = elecVals(s), tr = new Float64Array(n * n), it = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let u = ((i + 0.5) / n) * 2 - 1, v = 1 - ((j + 0.5) / n) * 2, k = j * n + i;
    if (u * u + v * v > 1) { tr[k] = it[k] = NaN; continue; }
    tr[k] = potOn(s, flatTo3d(u, v)); it[k] = idwAt(u, v, pts, vals, pw);
  }
  return { vals, tr, it };
}
function mapError(m) {                   // 補間の誤差（RMS）÷ 本当の電位の RMS
  let se = 0, st = 0; for (let k = 0; k < m.tr.length; k++) if (m.tr[k] === m.tr[k]) { se += (m.it[k] - m.tr[k]) ** 2; st += m.tr[k] ** 2; }
  return st > 0 ? Math.sqrt(se / st) : 0;
}

function draw() {
  nightBg();
  hudTitle('頭皮マップを描く：19 個の電極のあいだを補間する', '1 後頭の α（スローモーション）　2 前頭の大きな山（まばたきの模型）　3 動く源　↑↓ 重みの指数 p（今 ' + pw15 + '）　E 電極の名前　スペース 止める　S 画像を保存');
  if (running15) tSec15 += Math.min(deltaTime, 100) / 1000;
  let s = sourceAt(pat15, tSec15), m = mapsFor(s, flat15, pw15, GRID15), mx = 1e-6;
  for (let v of m.vals) mx = Math.max(mx, Math.abs(v));
  top15 = Math.max(top15 * 0.99, mx, 1);
  let rr = Math.min(215, (width - 330) / 4.4, (height - 250) / 2.3), cy = 150 + rr * 1.12, cxs = [60 + rr * 1.1, 60 + rr * 3.45];
  for (let q = 0; q < 2; q++) {
    let im = q === 0 ? imgTrue15 : imgIdw15, arr = q === 0 ? m.tr : m.it; im.loadPixels();
    for (let k = 0; k < arr.length; k++) {
      if (arr[k] !== arr[k]) { im.pixels[4 * k + 3] = 0; continue; }
      let c = divColor(arr[k] / top15); im.pixels[4 * k] = c[0]; im.pixels[4 * k + 1] = c[1]; im.pixels[4 * k + 2] = c[2]; im.pixels[4 * k + 3] = 255;
    }
    im.updatePixels(); image(im, cxs[q] - rr, cy - rr, 2 * rr, 2 * rr);
    drawHeadOutline(cxs[q], cy, rr);
    for (let i = 0; i < 19; i++) {
      let ex = cxs[q] + flat15[i][0] * rr, ey = cy - flat15[i][1] * rr;
      stroke(...INK); strokeWeight(1); fill(...divColor(m.vals[i] / top15)); ellipse(ex, ey, q === 0 ? 7 : 13, q === 0 ? 7 : 13);
      if (names15 && q === 1) { noStroke(); fill(...INK); textSize(10); textAlign(CENTER, BOTTOM); text(E1020[i][0], ex, ey - 7); }
    }
    noStroke(); fill(...INK); textSize(15); textAlign(CENTER, BASELINE);
    text(q === 0 ? '本当の電位（モデルを全部の点で計算）' : '19 個の電極の値から補間（IDW、p = ' + pw15 + '）', cxs[q], cy + rr + 34);
  }
  // ---- 右：色のめもりと数字
  let bx = cxs[1] + rr + 60, by = 150, bh = 220;
  for (let k = 0; k < bh; k++) { let c = divColor(1 - (2 * k) / (bh - 1)); stroke(c[0], c[1], c[2]); line(bx, by + k, bx + 18, by + k); }
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, CENTER);
  text('+' + fmtN(top15, 0) + ' µV', bx + 26, by + 4); text('0', bx + 26, by + bh / 2); text('−' + fmtN(top15, 0) + ' µV', bx + 26, by + bh - 4);
  let ty = by + bh + 44, er = mapError(m), pn = ['', '後頭の α', '前頭の山（模型）', '動く源'];
  note('模様：' + pn[pat15], bx, ty, INK, 14);
  note('補間の誤差：' + fmtN(100 * er, 0) + ' %', bx, ty + 26, ORANGE, 14);
  note('（地図全体の RMS、', bx, ty + 46, DIMC, 12); note('本当の電位とくらべて）', bx, ty + 62, DIMC, 12);
  note('p が小さい：', bx, ty + 96, DIMC, 12); note('遠くの電極もきく → ぼやける', bx, ty + 112, DIMC, 12);
  note('p が大きい：', bx, ty + 136, DIMC, 12); note('いちばん近い電極の値に', bx, ty + 152, DIMC, 12); note('なる → タイルのよう', bx, ty + 168, DIMC, 12);
  note('電極のない場所の値は、補間の方法が決めた「推測」。電極の真上では、どの p でも測った値そのもの' + (running15 ? '' : '　― 止めています'), 40, Math.min(height - 40, cy + rr + 76), DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { pat15 = +key; top15 = 1; }
  if (key === UP_ARROW) pw15 = Math.min(8, pw15 + 1);
  if (key === DOWN_ARROW) pw15 = Math.max(1, pw15 - 1);
  if (key === 'e' || key === 'E') names15 = !names15;
  if (key === ' ') running15 = !running15;
  if (key === 's' || key === 'S') saveCanvas('scalp_map', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で p を 1 から 8 まで変えよう。補間の誤差がいちばん小さいのは、いくつのとき？ 模様（1〜3）によってちがう？
// 2. 3（動く源）で、源が電極の真下を通るときと、電極と電極のあいだを通るときで、右の地図はどうちがう？
// 3. 2（前頭の山）では、山の中心は電極の外側（額の下）にある。補間した地図は、そこをどう描く？
// 4. ★ idwAt の距離を、平面の距離ではなく頭の表面にそった距離にするには、どう書きかえる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pts = E1020.map((e, i) => eFlat(i)), vals = elecVals(sourceAt(3, 1.3)), exact = true, close = true, rng = Math.max(...vals) - Math.min(...vals);
  for (let i = 0; i < 19; i++) for (let p of [1, 2, 5]) { if (idwAt(pts[i][0], pts[i][1], pts, vals, p) !== vals[i]) exact = false; if (!near(idwAt(pts[i][0] + 1e-5, pts[i][1] - 1e-5, pts, vals, p), vals[i], 1e-3 * rng)) close = false; }
  check('電極の真上では、補間の値 = その電極の値そのもの（19 個 × p = 1, 2, 5）。すぐとなり（1e-5）でもほぼ同じ', exact && close && rng > 1);
  rngPush(15); let same = true, bound = true, lo = Math.min(...vals), hi = Math.max(...vals), cnt = 0;
  for (let k = 0; k < 300; k++) { let u = rndRange(-1, 1), v = rndRange(-1, 1), p = 1 + rndInt(6); if (u * u + v * v > 1) continue; cnt++; if (!near(idwAt(u, v, pts, new Array(19).fill(7.5), p), 7.5, 1e-12)) same = false; let x = idwAt(u, v, pts, vals, p); if (!(x >= lo - 1e-9 && x <= hi + 1e-9)) bound = false; }
  rngPop();
  check('重みの合計は 1：全部の電極が同じ値なら、どこでもその値（1e-12 以内、' + cnt + ' 点）', same && cnt > 150);
  check('補間の値は、電極の値の最小と最大のあいだ（補間は、測った値より大きい山を作れない）', bound);
  let sv = elecVals(sourceAt(1, 0.3)), symOk = true;      // 後頭の α は左右対称
  for (let k = 0; k < 20; k++) { let u = 0.04 * (k + 1), v = -0.5 + 0.05 * k; if (!near(idwAt(u, v, pts, sv, 2), idwAt(-u, v, pts, sv, 2), 1e-9)) symOk = false; }
  check('左右対称な電位（後頭の α）なら、補間した地図も左右対称（ずれ 1e-9 µV 以内）', symOk && near(sv[eIndex('O1')], sv[eIndex('O2')], 1e-9) && Math.abs(sv[eIndex('O1')]) > 1);
  let q = [0.3, 0.52], nb = 0; for (let i = 1; i < 19; i++) if (Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]) < Math.hypot(q[0] - pts[nb][0], q[1] - pts[nb][1])) nb = i;
  let d1 = Math.abs(idwAt(q[0], q[1], pts, vals, 1) - vals[nb]), d8 = Math.abs(idwAt(q[0], q[1], pts, vals, 8) - vals[nb]);
  check('p を大きくすると、いちばん近い電極（' + E1020[nb][0] + '）の値に近づく（差：p = 1 で ' + fmtN(d1, 2) + '、p = 8 で ' + fmtN(d8, 2) + ' µV）', d8 < 0.5 * d1 && d1 > 0.01);
  let e2 = mapError(mapsFor(sourceAt(1, 0.3), pts, 2, 36)), e3 = mapError(mapsFor([0, 0, 0.07, 0, 0, 30], pts, 2, 36)), e4 = mapError(mapsFor([0.02, 0.025, 0.07, 0, 0, 30], pts, 2, 36));
  check('浅い源が電極（Cz）の真下にあるときより、電極のあいだにあるときのほうが、補間の誤差が大きい（' + fmtN(100 * e3, 0) + ' % と ' + fmtN(100 * e4, 0) + ' %）', e4 > 1.2 * e3 && e2 > 0 && e2 < 1.5);
  let fz = flatTo3d(0, 0.45), a = ePos(eIndex('Fz'));
  check('地図の点 → 頭の表面の点：電極 Fz の図の位置は、Fz の 3 次元の位置にもどる', near(fz[0], a[0], 1e-12) && near(fz[1], a[1], 1e-12) && near(fz[2], a[2], 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 頭のモデル：頭を「均一な導体が無限に広がったもの」とみなした簡単なモデル（頭蓋骨や空気との境目は無視）
// 電流双極子 p（位置 s）が点 e につくる電位：V = p·(e − s) / (4πσ |e − s|³)
const SIGMA = 0.33;                    // 導電率 σ [S/m]（脳の組織のおおよその値）
const HEAD_R = 0.09;                   // 頭の半径 [m]（9 cm の球とみなす）
function dipoleUv(px, py, pz, sx, sy, sz, ex, ey, ez) {   // p は [nA·m]、位置は [m] → 電位 [µV]
  let dx = ex - sx, dy = ey - sy, dz = ez - sz, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(Math.max(r2, 1e-8));
  return ((px * dx + py * dy + pz * dz) * 1e-3) / (4 * Math.PI * SIGMA * r * r * r);   // 1 nA·m = 1e-9 A·m、1 V = 1e6 µV
}
// 国際 10–20 法の 19 個の電極（おおよその位置）：[名前, 頭のてっぺん Cz からの角度°, 向き°（0 = 前、+ = 右）]
const E1020 = [['Fp1', 90, -18], ['Fp2', 90, 18], ['F7', 90, -54], ['F3', 62, -40], ['Fz', 45, 0], ['F4', 62, 40], ['F8', 90, 54],
  ['T3', 90, -90], ['C3', 45, -90], ['Cz', 0, 0], ['C4', 45, 90], ['T4', 90, 90],
  ['T5', 90, -126], ['P3', 62, -140], ['Pz', 45, 180], ['P4', 62, 140], ['T6', 90, 126], ['O1', 90, -162], ['O2', 90, 162]];
function ePos(i) {                     // 電極 i の 3 次元の位置 [m]（x = 右、y = 前、z = 上）
  let th = (E1020[i][1] * Math.PI) / 180, az = (E1020[i][2] * Math.PI) / 180;
  return [HEAD_R * Math.sin(th) * Math.sin(az), HEAD_R * Math.sin(th) * Math.cos(az), HEAD_R * Math.cos(th)];
}
function eFlat(i) {                    // 上から見た図での位置（−1〜1。Cz からの角度に比例して外へ）
  let rr = E1020[i][1] / 100, az = (E1020[i][2] * Math.PI) / 180;
  return [rr * Math.sin(az), rr * Math.cos(az)];
}
function eIndex(name) { for (let i = 0; i < E1020.length; i++) if (E1020[i][0] === name) return i; return -1; }
function drawHeadOutline(cx, cy, r) {  // 上から見た頭（上が鼻）
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * r, 2 * r);
  line(cx - r * 0.1, cy - r * 0.995, cx, cy - r * 1.1); line(cx + r * 0.1, cy - r * 0.995, cx, cy - r * 1.1);
  arc(cx - r, cy, r * 0.14, r * 0.34, Math.PI / 2, (3 * Math.PI) / 2); arc(cx + r, cy, r * 0.14, r * 0.34, -Math.PI / 2, Math.PI / 2);
}
function divColor(t) {                 // −1〜+1 → 青（−）・暗い色（0）・オレンジ（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 150, 70] : [90, 150, 255], z = [34, 37, 68];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
