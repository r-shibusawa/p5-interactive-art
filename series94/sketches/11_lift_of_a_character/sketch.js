// ============================================
// 11 指標のリフトとテータ級数 【古典】
// いちばん古典的なテータリフト：円周の群 U(1) の指標 e^(ikφ)（k は整数）をリフトすると、テータ級数
// 　Θ_k(q) = Σ_{a, b} (a + bi)^k·q^(a² + b²)　　（a, b は整数。q^n の係数 c_k(n) = 半径 √n の円の上の格子点での (a + bi)^k の和）
// になる。k = 0 なら「2 つの平方の和」の θ²（93 の 01）、k = 4 が 93 の 14 の重みつきテータ。
// k が 4 の倍数でないと、全部の係数が 0 になる：格子を 90° 回す（i をかける）と和は同じなのに、値は i^k 倍になるから。
// 「リフトが 0 になるか、ならないか」がテータ対応でいちばん大事な問い。その最初の例。
// ↑ ↓ 指標の番号 k（0〜12）　← → 円の n　S 画像を保存
// ============================================

let kval11 = 4;                          // ★ 最初の k
let nval11 = 5;                          // ★ 最初の n（a² + b² = n の円）
const RAD11 = 7, NMAX11 = 49;            // ★ 表示する格子の範囲と、n の上限
let coef11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  coef11 = weightedTheta(kval11, 200);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function ringPts11(n) {                  // a² + b² = n の格子点を、偏角の順に
  let out = [], m = Math.floor(Math.sqrt(n));
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (a * a + b * b === n) out.push([a, b]);
  return out.sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0]));
}
function bigStr11(re, im) { let s = re < 0n ? '−' + (-re) : '' + re; return im === 0n ? s : s + (im < 0n ? ' − ' + (-im) : ' + ' + im) + 'i'; }

function draw() {
  paperBg();
  let k = kval11, n = nval11, pts = ringPts11(n);
  hudTitle('指標のリフトとテータ級数：Σ (a + bi)^k·q^(a² + b²)', '↑ ↓ 指標の番号 k（0〜12）　← → 円の n　S 保存', '【古典】円周の指標 e^(ikφ) のリフト。k が 4 の倍数でないと、リフトは 0 になる');
  let sz = Math.min(470, height - 300), cx = 50 + sz / 2, cy = 120 + sz / 2, u = sz / (2 * RAD11 + 1);
  panelBox(50, 120, sz, sz);
  for (let a = -RAD11; a <= RAD11; a++) for (let b = -RAD11; b <= RAD11; b++) {
    let on = a * a + b * b === n, c = phaseRGB(k * Math.atan2(b, a));
    noStroke(); if (a === 0 && b === 0) fill(...DIMC); else fill(c[0], c[1], c[2], on ? 255 : 70); circle(cx + a * u, cy - b * u, on ? u * 0.62 : u * 0.3);
    if (on) { stroke(...INK); strokeWeight(1.5); noFill(); circle(cx + a * u, cy - b * u, u * 0.62); }
  }
  noFill(); stroke(...INK); strokeWeight(1); if (Math.sqrt(n) <= RAD11 + 0.5) circle(cx, cy, 2 * Math.sqrt(n) * u);
  note('格子点 a + bi。色 = (a + bi)^k の偏角（= k × 点の偏角）。円 a² + b² = ' + n + ' の上に ' + pts.length + ' 点', 50, 120 + sz + 20, DIMC, 12);
  // 右上：円の上の値を次々に足す
  let rx = 50 + sz + 50, pw = Math.min(300, width - rx - 340), px = rx + pw / 2, py = 120 + pw / 2 + 24;
  note('円の上の (a + bi)^k を順に足す', rx, 112, INK, 13);
  panelBox(rx, 124, pw, pw); stroke(...LINEC); line(rx, py - 24 + 0, rx + pw, py - 24); line(px, 124, px, 124 + pw);
  let sx = 0, sy = 0, sc = pts.length ? (pw * 0.42) / Math.max(4, pts.length * 0.55) : 1, oy = 124 + pw / 2;
  for (let q of pts) { let ang = k * Math.atan2(q[1], q[0]), c = phaseRGB(ang), nx = sx + Math.cos(ang), ny = sy + Math.sin(ang); stroke(...c); strokeWeight(2.5); arrowLine(px + sx * sc, oy - sy * sc, px + nx * sc, oy - ny * sc, 7); sx = nx; sy = ny; }
  noStroke(); fill(...INK); circle(px, oy, 7); if (pts.length) { fill(...MAGC); circle(px + sx * sc, oy - sy * sc, 9); }
  let cr = n <= 200 ? coef11[0][n] : 0n, ci = n <= 200 ? coef11[1][n] : 0n, zero = cr === 0n && ci === 0n;
  note('c_' + k + '(' + n + ') = ' + bigStr11(cr, ci) + (pts.length === 0 ? '　（円の上に格子点がない）' : zero ? '　（矢印が輪になって閉じる → 0）' : ''), rx, 124 + pw + 24, MAGC, 16);
  note(k % 4 === 0 ? 'k = ' + k + ' は 4 の倍数：i^k = 1 なので打ち消しは起きない' : 'k = ' + k + '：格子を 90° 回すと値は i^k = ' + ['1', 'i', '−1', '−i'][k % 4] + ' 倍。和は変わらないはず → 和 = 0', rx, 124 + pw + 48, INK, 13);
  // 右：係数の表
  let tx = rx + pw + 40, ty = 112;
  note('Θ_' + k + ' の係数 c_' + k + '(n)', tx, ty, INK, 13);
  for (let m = 1; m <= 20; m++) { let y = ty + 4 + m * 21, cur = m === n; note('n = ' + m, tx, y, cur ? MAGC : DIMC, 13); note(bigStr11(coef11[0][m], coef11[1][m]), tx + 70, y, cur ? MAGC : coef11[0][m] === 0n ? DIMC : INK, 13); }
  let by = Math.max(124 + pw + 90, 120 + sz + 50);
  note(k % 4 === 0 ? 'リフトは 0 でない：Θ_' + k + '(q) = ' + bigStr11(coef11[0][1], 0n) + 'q ' + (coef11[0][2] < 0n ? '− ' + -coef11[0][2] : '+ ' + coef11[0][2]) + 'q² + …　（重さ k + 1 = ' + (k + 1) + ' の保型形式になる）' : 'リフトは 0：係数は n = 200 まで全部 0（自己テストで確認）。この指標は SL₂ の側に相手がいない。', 50, by, k % 4 === 0 ? SEAC : MAGC, 15);
  note('10 の有限の模型で「det のリフトが消える」のと同じ現象。数論では、消えないことを示すのがいちばんむずかしい部分になる。', 50, by + 24, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) kval11 = Math.min(12, kval11 + 1);
  else if (key === DOWN_ARROW) kval11 = Math.max(0, kval11 - 1);
  else if (key === RIGHT_ARROW) nval11 = Math.min(NMAX11, nval11 + 1);
  else if (key === LEFT_ARROW) nval11 = Math.max(1, nval11 - 1);
  else if (key === 's' || key === 'S') saveCanvas('lift_of_a_character', 'png');
  coef11 = weightedTheta(kval11, 200); return false;
}

// やってみよう
// 1. k = 1, 2, 3 では、どの円でも矢印が閉じて 0 になる。k = 2 のときの輪の形は？
// 2. k = 4 で n = 5：8 個の点の値を足すと −56。n = 1（4）と n = 2（−16）も手で計算してみよう。
// 3. k = 0 では c_0(n) は「2 つの平方の和で書く方法の数」r₂(n)。n = 25 はいくつ？
// 4. k = 8, 12 でも 0 でない。係数はどのくらいの速さで大きくなる？（n^(k/2) くらい）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let zeroOk = true, nonzeroOk = true, realOk = true, cnt = 0;
  for (let k = 0; k <= 12; k++) {
    let c = weightedTheta(k, 200);
    for (let n = 0; n <= 200; n++) { cnt++; if (c[1][n] !== 0n) realOk = false; if (k % 4 !== 0 && c[0][n] !== 0n) zeroOk = false; }
    if (k % 4 === 0 && c[0][1] !== 4n) nonzeroOk = false;
  }
  check('k が 4 の倍数でない（k = 1, 2, 3, 5, …, 11）とき、係数 c_k(n) は n ≤ 200 で全部 0（BigInt のガウス整数でぴったり）', zeroOk && cnt === 13 * 201);
  check('k = 0, 4, 8, 12 では c_k(1) = 4 ≠ 0（リフトは 0 でない）。虚部はいつも 0', nonzeroOk && realOk);
  let c0 = weightedTheta(0, 200), ok0 = true; for (let n = 0; n <= 200; n++) if (c0[0][n] !== BigInt(ringPts11(n).length)) ok0 = false;
  check('k = 0：c_0(n) = 円の上の格子点の数 r₂(n)（n ≤ 200。r₂(25) = ' + c0[0][25] + '）', ok0 && c0[0][25] === 12n && c0[0][0] === 1n);
  let c4 = weightedTheta(4, 200);
  check('k = 4：手計算と一致 c_4(1) = 4、c_4(2) = −16、c_4(5) = −56、c_4(10) = 224', c4[0][1] === 4n && c4[0][2] === -16n && c4[0][5] === -56n && c4[0][10] === 224n);
  let z = gintPow(1, 2, 4), w = gintPow(2, -1, 3);
  check('ガウス整数のべき：(1 + 2i)⁴ = −7 − 24i、(2 − i)³ = 2 − 11i', z[0] === -7n && z[1] === -24n && w[0] === 2n && w[1] === -11n);
  let rot = true; for (let n = 1; n <= 50; n++) for (let q of ringPts11(n)) { let a = gintPow(q[0], q[1], 3), b = gintPow(-q[1], q[0], 3); if (b[0] !== a[1] || b[1] !== -a[0]) rot = false; }
  check('90° 回した点 i·(a + bi) の 3 乗は、もとの 3 乗の i³ = −i 倍（n ≤ 50 の全部の点）', rot);
  reportSelfTest();
}

// ==================================================
// ここから下は「ヴェイユ表現の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（干渉縞の色：あたたかい白の紙、深いプラム色の文字、マゼンタと海の緑）
const PAPERC = [250, 246, 239];          // 背景
const INK = [62, 30, 66];                // 文字（プラム）
const MAGC = [196, 38, 120], SEAC = [22, 132, 116], OKC = [22, 132, 116], BADC = [200, 48, 48];
const DIMC = [128, 108, 128], PANEL = [255, 253, 249], LINEC = [222, 210, 214], GOLDC = [190, 130, 20];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function fmtCx(re, im, d) {              // 複素数を「0.5 − 0.87i」の形に
  d = d === undefined ? 2 : d; let e = 0.5 * Math.pow(10, -d);
  if (Math.abs(im) < e) return fmtN(re, d); if (Math.abs(re) < e) return fmtN(im, d) + 'i';
  return fmtN(re, d) + (im < 0 ? ' − ' : ' + ') + fmtN(Math.abs(im), d) + 'i';
}
function hudTitle(t, sub, tier) {        // 左上の見出し、操作の説明、確かさの段（【古典】など）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
  if (tier) { fill(...SEAC); textSize(13); text(tier, 30, 84); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); }
function paperBg() { background(...PAPERC); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let d = Math.hypot(x2 - x1, y2 - y1); if (!(d > 0.5)) return;
  let ux = (x2 - x1) / d, uy = (y2 - y1) / d; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
const PRIME_LIST = [3, 5, 7, 11, 13, 17, 19, 23];   // このシリーズで使う奇素数
// ---- 複素数を色で表す（色 = 偏角、濃さや大きさ = 絶対値）
function phaseRGB(ang) {                 // 偏角（ラジアン）→ 色。0 = マゼンタ、1/4 回転 = 金、半回転 = 緑、3/4 回転 = 青
  let t = ang / (2 * Math.PI); t = (t - Math.floor(t)) * 4;
  const stops = [[196, 38, 120], [214, 150, 20], [22, 132, 116], [60, 80, 190], [196, 38, 120]];
  let k = Math.min(3, Math.floor(t)), u = t - k, a = stops[k], b = stops[k + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
function drawFnDiscs(vr, vi, x0, y0, w, rmax, scl, labels) {   // F_p 上の関数：点ごとに円（半径 = 絶対値、色と針 = 偏角）
  let n = vr.length, dx = w / n;
  for (let k = 0; k < n; k++) {
    let cx = x0 + dx * (k + 0.5), m = Math.hypot(vr[k], vi[k]), r = Math.min(rmax, rmax * m * scl), a = Math.atan2(vi[k], vr[k]);
    stroke(...LINEC); strokeWeight(1); noFill(); circle(cx, y0, 2 * rmax);
    if (m > 1e-9) { let c = phaseRGB(a); noStroke(); fill(c[0], c[1], c[2], 220); circle(cx, y0, 2 * r); stroke(...INK); strokeWeight(1.5); line(cx, y0, cx + r * Math.cos(a), y0 - r * Math.sin(a)); }
    if (labels !== false && (n <= 13 || k % 2 === 0)) noteC('' + k, cx, y0 + rmax + 11, DIMC, 11);
  }
}
function drawCxMat(m, x0, y0, cell, scl) {   // 複素行列：ます目の色 = 偏角、濃さ = 絶対値
  let n = m.n; scl = scl || 1; noStroke();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let re = m.re[i * n + j], im = m.im[i * n + j], a = Math.min(1, Math.hypot(re, im) * scl);
    fill(...PANEL); rect(x0 + j * cell, y0 + i * cell, cell, cell);
    if (a > 1e-6) { let c = phaseRGB(Math.atan2(im, re)); fill(c[0], c[1], c[2], 255 * a); rect(x0 + j * cell, y0 + i * cell, cell, cell); }
  }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x0, y0, n * cell, n * cell);
}
function phaseWheel(cx, cy, r) {         // 色の見方：偏角の色の輪
  noStroke(); for (let k = 0; k < 48; k++) { let a = (k / 48) * 2 * Math.PI, c = phaseRGB(a); fill(...c); arc(cx, cy, 2 * r, 2 * r, -a - Math.PI / 48 - 0.02, -a + Math.PI / 48 + 0.02, PIE); }
  fill(...PAPERC); circle(cx, cy, r);
  noteC('1', cx + r + 9, cy, DIMC, 11); noteC('i', cx, cy - r - 9, DIMC, 11); noteC('−1', cx - r - 11, cy, DIMC, 11); noteC('−i', cx, cy + r + 9, DIMC, 11);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
// ---- ガウス整数 a + bi（a, b は整数）の k 乗を BigInt でぴったり計算する
function gintPow(a, b, k) { let re = 1n, im = 0n, x = BigInt(a), y = BigInt(b); for (let j = 0; j < k; j++) { let t = re * x - im * y; im = re * y + im * x; re = t; } return [re, im]; }
function weightedTheta(k, nmax) {        // c_k(n) = Σ_{a² + b² = n} (a + bi)^k  →  [実部の配列, 虚部の配列]（BigInt）
  let re = [], im = []; for (let n = 0; n <= nmax; n++) { re.push(0n); im.push(0n); }
  let m = Math.floor(Math.sqrt(nmax));
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { let n = a * a + b * b; if (n > nmax) continue; let z = gintPow(a, b, k); re[n] += z[0]; im[n] += z[1]; }
  return [re, im];
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
