// ============================================
// 06 ガウス関数は特別 【古典】
// 実数の上の関数では、フーリエ変換は位相空間（位置 x と波の数 ξ の平面）の 90° 回転にあたる。途中の角度 α の回転が「分数階フーリエ変換」F_α。
// エルミート関数 h_n は F_α で e^(−inα) 倍されるだけなので、f を h_n で展開して係数を回せば F_α f が計算できる（40 個で打ち切り）。
// ガウス関数 e^(−πx²)（= h_0）はどの角度でも変わらない。これを整数点で足した ϑ(t) = Σ e^(−πn²t) の対称性
// ϑ(1/t) = √t·ϑ(t) は、「S（フーリエ変換）でガウス関数が変わらない」ことから出る（シリーズ 93 の 06・07 の対称性の正体）。
// マウスの左右 回転角 α　スペース 自動で回す　1〜4 関数を選ぶ　↑ ↓ ϑ の t　S 画像を保存
// ============================================

const NH06 = 40;                         // ★ 使うエルミート関数の数
const NX06 = 400, XMAX06 = 5;            // ★ x の区切りの数と範囲（−5 〜 5）
let tab06 = [], coef06 = null, which06 = 2, alpha06 = 0, auto06 = true, tval06 = 0.5;
const NAMES06 = ['', 'ガウス関数 e^(−πx²)', 'ずらしたガウス関数', 'エルミート関数 h_1', '2 つの山'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  for (let j = 0; j < NX06; j++) tab06.push(hermiteFns(xAt06(j), NH06 - 1));
  selfTest();
  coef06 = project06(sample06(which06));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function xAt06(j) { return -XMAX06 + ((j + 0.5) * 2 * XMAX06) / NX06; }
function sample06(k) {                   // 関数を選ぶ → [実部, 虚部]
  let re = new Float64Array(NX06), im = new Float64Array(NX06);
  for (let j = 0; j < NX06; j++) { let x = xAt06(j); re[j] = k === 1 ? Math.exp(-Math.PI * x * x) : k === 2 ? Math.exp(-Math.PI * (x - 1.2) * (x - 1.2)) : k === 3 ? tab06[j][1] * 0.8 : 0.8 * Math.exp(-2.5 * Math.PI * (x - 0.9) * (x - 0.9)) + 0.5 * Math.exp(-2.5 * Math.PI * (x + 0.9) * (x + 0.9)); }
  return [re, im];
}
function project06(f) {                  // 係数 c_n = ∫ f(x)·h_n(x) dx（区分求積）
  let cr = new Float64Array(NH06), ci = new Float64Array(NH06), dx = (2 * XMAX06) / NX06;
  for (let j = 0; j < NX06; j++) for (let n = 0; n < NH06; n++) { cr[n] += f[0][j] * tab06[j][n] * dx; ci[n] += f[1][j] * tab06[j][n] * dx; }
  return [cr, ci];
}
function rotate06(c, al) {               // F_α：係数 c_n に e^(−inα) をかけて、関数に戻す
  let re = new Float64Array(NX06), im = new Float64Array(NX06);
  for (let n = 0; n < NH06; n++) {
    let cs = Math.cos(n * al), sn = -Math.sin(n * al), ar = c[0][n] * cs - c[1][n] * sn, ai = c[0][n] * sn + c[1][n] * cs;
    if (ar === 0 && ai === 0) continue;
    for (let j = 0; j < NX06; j++) { re[j] += ar * tab06[j][n]; im[j] += ai * tab06[j][n]; }
  }
  return [re, im];
}
function meanX06(f) { let s = 0, m = 0; for (let j = 0; j < NX06; j++) { let w = f[0][j] * f[0][j] + f[1][j] * f[1][j]; s += w * xAt06(j); m += w; } return m > 1e-12 ? s / m : 0; }
function thetaSum06(t) { let s = 1; for (let n = 1; n < 60; n++) { let v = Math.exp(-Math.PI * n * n * t); s += 2 * v; if (v < 1e-17) break; } return s; }

function draw() {
  paperBg();
  hudTitle('ガウス関数は特別：どの角度に回しても変わらない', 'マウスの左右 回転角 α　スペース 自動で回す　1〜4 関数　↑ ↓ ϑ の t　S 保存', '【古典】フーリエ変換 = 位相空間の 90° 回転。ガウス関数はその固定点で、整数点の和が ϑ になる');
  if (auto06) alpha06 = (alpha06 + 0.012) % (2 * Math.PI); else alpha06 = clampv((mouseX / width) * 2 * Math.PI, 0, 2 * Math.PI);
  let f = rotate06(coef06, alpha06), x0 = 30, top = 104, w = width - 330, h = Math.min(270, height * 0.34), sc = (h / 2 - 10) / 1.15;
  panelBox(x0, top, w, h); stroke(...LINEC); line(x0, top + h / 2, x0 + w, top + h / 2); line(x0 + w / 2, top, x0 + w / 2, top + h);
  noStroke(); fill(MAGC[0], MAGC[1], MAGC[2], 36); beginShape(); vertex(x0, top + h / 2);
  for (let j = 0; j < NX06; j++) vertex(x0 + (w * (j + 0.5)) / NX06, top + h / 2 - Math.hypot(f[0][j], f[1][j]) * sc);
  vertex(x0 + w, top + h / 2); endShape(CLOSE);
  for (let part = 1; part >= 0; part--) { stroke(...(part ? SEAC : MAGC)); strokeWeight(part ? 1.5 : 2.2); noFill(); beginShape(); for (let j = 0; j < NX06; j++) vertex(x0 + (w * (j + 0.5)) / NX06, top + h / 2 - clampv(f[part][j] * sc, -h / 2 + 2, h / 2 - 2)); endShape(); }
  note('F_α f　（' + NAMES06[which06] + '）　α = ' + fmtN((alpha06 * 180) / Math.PI, 0) + '°', x0 + 10, top + 20, INK, 15);
  note('マゼンタ = 実部　緑 = 虚部　うすい色 = 絶対値　　α = 90° がふつうのフーリエ変換、180° が左右の反転', x0 + 10, top + h - 10, DIMC, 12);
  // 位相空間の時計
  let cx = width - 150, cy = top + h / 2, rr = Math.min(105, h / 2 - 20), mx = meanX06(f), mxi = meanX06(rotate06(coef06, alpha06 + Math.PI / 2)), ps = rr / 1.6;
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); circle(cx, cy, 2 * rr); line(cx - rr, cy, cx + rr, cy); line(cx, cy - rr, cx, cy + rr);
  noFill(); stroke(...LINEC); circle(cx, cy, 2 * Math.hypot(mx, mxi) * ps);
  stroke(...MAGC); strokeWeight(2); arrowLine(cx, cy, cx + mx * ps, cy - mxi * ps, 8); noStroke(); fill(...MAGC); circle(cx + mx * ps, cy - mxi * ps, 9);
  noteC('位置 x', cx + rr - 20, cy + 12, DIMC, 11); noteC('波の数 ξ', cx + 28, cy - rr + 10, DIMC, 11);
  noteC('位相空間：山の中心 (⟨x⟩, ⟨ξ⟩) が回る', cx, cy + rr + 16, DIMC, 12);
  // ϑ
  let ty = top + h + 44, t = tval06, bw = Math.min(520, (width - 100) / 2), bh = Math.min(150, height - ty - 150), a = thetaSum06(t), b = thetaSum06(1 / t) / Math.sqrt(t);
  note('整数点で足す：ϑ(t) = Σ_n e^(−πn²t)　　t = ' + fmtN(t, 3), x0, ty, INK, 15);
  for (let side = 0; side < 2; side++) {
    let bx = x0 + side * (bw + 40), by = ty + 22; panelBox(bx, by, bw, bh);
    for (let n = -8; n <= 8; n++) { let v = side ? Math.exp((-Math.PI * n * n) / t) / Math.sqrt(t) : Math.exp(-Math.PI * n * n * t), px = bx + (bw * (n + 8.5)) / 17; noStroke(); fill(...(side ? SEAC : MAGC)); rect(px - 8, by + bh - 6 - Math.min(1, v / 2.3) * (bh - 30), 16, Math.min(1, v / 2.3) * (bh - 30)); if (n % 2 === 0) noteC('' + n, px, by + bh + 10, DIMC, 11); }
    note(side ? '波の側：(1/√t)·e^(−πn²/t) の和 = ' + fmtN(b, 10) : '点の側：e^(−πn²t) の和 = ' + fmtN(a, 10), bx + 10, by + 18, side ? SEAC : MAGC, 13);
  }
  let yy = ty + bh + 60;
  note('2 つの和は同じ（差 ' + Math.abs(a - b).toExponential(1) + '）：ϑ(t) = (1/√t)·ϑ(1/t)。e^(−πtx²) のフーリエ変換が (1/√t)·e^(−πξ²/t) で、点の和 = 波の和（ポアソン和公式、93 の 04）だから。', x0, yy, INK, 13);
  note('S（フーリエ変換）で t → 1/t、T（二次の位相 e^(πi x²) をかける）を 2 回で整数点では何も変わらない → θ(τ) の τ → −1/τ と τ → τ + 2 の対称性（93 の 07）。', x0, yy + 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { which06 = Number(key); coef06 = project06(sample06(which06)); }
  else if (key === ' ') auto06 = !auto06;
  else if (key === UP_ARROW) tval06 = Math.min(8, tval06 * 1.25);
  else if (key === DOWN_ARROW) tval06 = Math.max(0.125, tval06 / 1.25);
  else if (key === 's' || key === 'S') saveCanvas('gaussian_is_special', 'png');
  return false;
}

// やってみよう
// 1. 1（ガウス関数）：α を回しても何も変わらない。2（ずらしたガウス関数）：山が左右にゆれ、虚部の波が出たり消えたりする。
// 2. スペースで止めて、マウスで α = 90° に合わせよう。ずらしたガウス関数は「まん中にあって波がかかったガウス関数」になる（01 の X と Z の入れかわり）。
// 3. 3（h_1）：形は変わらず、実部と虚部が入れかわるだけ（e^(−iα) 倍）。
// 4. ↑ ↓ で t を変える。t が小さいと点の側は項がたくさん必要、波の側は 1 項でほぼ足りる。t = 1 では？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let dx = (2 * XMAX06) / NX06, orth = 0;
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { let s = 0; for (let j = 0; j < NX06; j++) s += tab06[j][a] * tab06[j][b] * dx; orth = Math.max(orth, Math.abs(s - (a === b ? 1 : 0))); }
  check('エルミート関数 h_0〜h_7 は直交して長さ 1（ずれ ' + orth.toExponential(1) + ' < 1e-9）', orth < 1e-9);
  let c = project06(sample06(2)), g = rotate06(c, Math.PI / 2), worst = 0;
  for (let j = 0; j < NX06; j += 7) { let x = xAt06(j), m = Math.exp(-Math.PI * x * x); worst = Math.max(worst, Math.abs(g[0][j] - m * Math.cos(2 * Math.PI * 1.2 * x)), Math.abs(g[1][j] + m * Math.sin(2 * Math.PI * 1.2 * x))); }
  check('α = 90°：ずらしたガウス関数の F_α は、公式どおり e^(−πξ²)·e^(−2πi·1.2·ξ)（ずれ ' + worst.toExponential(1) + ' < 1e-6）', worst < 1e-6);
  let c1 = project06(sample06(1)), g1 = rotate06(c1, 1.234), f1 = sample06(1), d1 = 0; for (let j = 0; j < NX06; j++) d1 = Math.max(d1, Math.abs(g1[0][j] - f1[0][j]), Math.abs(g1[1][j]));
  check('ガウス関数は α = 1.234 でも変わらない（ずれ ' + d1.toExponential(1) + ' < 1e-9）', d1 < 1e-9);
  let f4 = sample06(4), c4 = project06(f4), back = rotate06(c4, 2 * Math.PI), flip = rotate06(c4, Math.PI), d2 = 0, d3 = 0;
  for (let j = 0; j < NX06; j++) { d2 = Math.max(d2, Math.abs(back[0][j] - f4[0][j])); d3 = Math.max(d3, Math.abs(flip[0][j] - f4[0][NX06 - 1 - j])); }
  check('2 つの山：α = 360° で元どおり、α = 180° で左右の反転（ずれ ' + Math.max(d2, d3).toExponential(1) + ' < 1e-6）', d2 < 1e-6 && d3 < 1e-6);
  let two = project06(rotate06(c, 0.7)), one = project06(rotate06(two, 0.5)), ref = project06(rotate06(c, 1.2)), d4 = 0; for (let n = 0; n < NH06; n++) d4 = Math.max(d4, Math.abs(one[0][n] - ref[0][n]), Math.abs(one[1][n] - ref[1][n]));
  check('回転は足し算：F_0.5（F_0.7 f）= F_1.2 f（係数のずれ ' + d4.toExponential(1) + ' < 1e-9）', d4 < 1e-9);
  let d5 = 0; for (let t of [0.3, 1, 2.5]) d5 = Math.max(d5, Math.abs(thetaSum06(t) - thetaSum06(1 / t) / Math.sqrt(t)));
  check('ϑ(t) = (1/√t)·ϑ(1/t)（t = 0.3, 1, 2.5、ずれ ' + d5.toExponential(1) + ' < 1e-12）', d5 < 1e-12 && near(thetaSum06(1), 1.0864348112133080, 1e-12));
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
// ---- エルミート関数 h_n(x) = c_n·H_n(√(2π)·x)·e^(−πx²)（∫ h_n² dx = 1）。フーリエ変換 f^(ξ) = ∫ f(x)·e^(−2πi xξ) dx の固有関数
function hermiteFns(x, nmax) {           // h_0(x)…h_nmax(x) を漸化式で（数値的に安定）
  let s = Math.sqrt(2 * Math.PI) * x, out = [Math.pow(2, 0.25) * Math.exp(-Math.PI * x * x)];
  if (nmax >= 1) out.push(Math.sqrt(2) * s * out[0]);
  for (let n = 2; n <= nmax; n++) out.push(Math.sqrt(2 / n) * s * out[n - 1] - Math.sqrt((n - 1) / n) * out[n - 2]);
  return out;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
