// ============================================
// 10 テータ核でうつす 【古典】
// 2 つの群の両方で動く関数 Θ(g, h)（テータ核）を作り、片方の群の上の関数 f と掛けて平均すると、もう片方の群の上の関数が出る：
// 　(f のリフト)(g) = (1/|O(2)|)·Σ_h f(h)·Θ(g, h)　　これがテータリフトの定義の形（積分が、有限の群では和になる）。
// この有限の模型では、Θ(g, h) =「F_p² 上の関数の空間に g と h を同時に作用させた行列の跡（トレース）」を核に使う。
// f に O(2) の既約指標 χ を入れると、出てくるのは 09 の Θ(χ) の指標。表の行 = SL₂ の共役類（代表の行列）、列 = O(2) の元。
// ↑ ↓ O(2) の指標 χ を選ぶ　← → 素数 p（3, 5, 7）　S 画像を保存
// ============================================

let pIdx10 = 1;                          // ★ 最初の素数（1 → p = 5）
let st10 = null, sel10 = 4;              // ★ sel10 = 最初に選ぶ指標の番号

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  st10 = build10(PRIME_LIST[pIdx10]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function build10(p) { let hs = howeSetup(p, 1), ir = slIrreps(p); return { p, hs, ir }; }
function fixedPts10(h, p) { let c = 0; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (fpMod(h[0] * x + h[1] * y, p) === x && fpMod(h[2] * x + h[3] * y, p) === y) c++; return c; }

function draw() {
  paperBg();
  let s = st10, p = s.p, hs = s.hs, nk = hs.cl.reps.length, no = hs.og.els.length, ci = ((sel10 % hs.chars.length) + hs.chars.length) % hs.chars.length, chi = hs.chars[ci], pc = hs.pieces[ci];
  hudTitle('テータ核でうつす：O(2) の指標 → SL₂ の指標', '↑ ↓ O(2) の指標 χ　← → 素数 p（3, 5, 7）　S 保存', '【古典】テータリフトの定義の形：核 Θ(g, h) に f(h) を掛けて h について平均する（有限の模型）');
  let x0 = 170, y0 = 196, cw = Math.min(40, (width - x0 - 330) / no), chh = Math.min(40, (height - y0 - 150) / nk);
  note('列：O(2) の元 h（左半分が回転、右半分が鏡映）。上の棒 = 選んだ指標 χ(h)', x0, y0 - 76, INK, 13);
  for (let h = 0; h < no; h++) {          // χ(h) の棒
    let v = chi.v[h], bx = x0 + h * cw, by = y0 - 34; stroke(...LINEC); strokeWeight(1); line(bx, by, bx + cw, by);
    noStroke(); fill(...(v >= 0 ? SEAC : MAGC)); rect(bx + 3, v >= 0 ? by - v * 12 : by, cw - 6, Math.abs(v) * 12);
  }
  for (let k = 0; k < nk; k++) {
    let g = hs.g1.els[hs.cl.reps[k]], y = y0 + k * chh;
    noStroke(); fill(...INK); textAlign(RIGHT, CENTER); textSize(12); text('[[' + g[0] + ',' + g[1] + '],[' + g[2] + ',' + g[3] + ']] ×' + hs.cl.sizes[k], x0 - 10, y + chh / 2);
    for (let h = 0; h < no; h++) {
      let t = hs.ker[k][h], m = Math.hypot(t[0], t[1]), x = x0 + h * cw;
      stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, cw, chh);
      if (m > 1e-9) { let c = phaseRGB(Math.atan2(t[1], t[0])), r = Math.min(cw, chh) * 0.46 * Math.sqrt(m / (p * p)); noStroke(); fill(c[0], c[1], c[2], 230); circle(x + cw / 2, y + chh / 2, 2 * r + 3); if (r >= 8 && Math.abs(m - Math.round(m)) < 1e-6) noteC(fmtN(m, Math.abs(m - Math.round(m)) < 1e-6 ? 0 : 1), x + cw / 2, y + chh / 2, INK, 10); }
    }
    let lr = pc[0][k], li = pc[1][k], lx = x0 + no * cw + 60;                // 右：リフトの値
    stroke(...INK); strokeWeight(1.5); arrowLine(x0 + no * cw + 8, y + chh / 2, lx - 26, y + chh / 2, 7);
    let m = Math.hypot(lr, li), c = phaseRGB(Math.atan2(li, lr)); stroke(...LINEC); strokeWeight(1); fill(...PANEL); circle(lx, y + chh / 2, chh * 0.86);
    if (m > 1e-9) { noStroke(); fill(c[0], c[1], c[2], 230); circle(lx, y + chh / 2, chh * 0.86 * Math.min(1, Math.sqrt(m / (p + 1)))); }
    note(fmtCx(lr, li, 2), lx + chh * 0.5 + 6, y + chh / 2 + 4, INK, 12);
  }
  note('行：SL₂ の共役類（代表 × 個数）', 30, y0 - 12, DIMC, 12); note('リフトの値', x0 + no * cw + 34, y0 - 12, INK, 13);
  let mult = clsMults(pc, s.ir), parts = [], dim = Math.round(pc[0][0]), nrm = clsInner(pc, pc, hs.cl.sizes)[0], ty = y0 + nk * chh + 34;
  if (mult) mult.forEach((m, k) => { if (m > 0) parts.push((m > 1 ? m + '·' : '') + s.ir.list[k].name + '（' + s.ir.list[k].dim + ' 次元）'); });
  note('選んだ指標 χ = ' + chi.name + '（' + chi.dim + ' 次元、' + (ci + 1) + ' / ' + hs.chars.length + '）　→　リフトは SL₂ の ' + dim + ' 次元の表現の指標。長さ² = ' + fmtN(nrm, 3) + '　中身：' + (parts.join(' + ') || '0（リフトが消える）'), 30, ty, MAGC, 14);
  note('核の左上（g = 単位行列、h = 単位元）は空間の次元 p² = ' + p * p + '。1 行目は「h で動かない点の数」、1 列目は「ヴェイユ表現の指標の 2 乗」。', 30, ty + 24, DIMC, 13);
  note('円の大きさ = 絶対値、色 = 偏角。数論の本物のテータリフトでは、Θ はテータ関数（93）、平均は積分で、出てくるのは保型形式になる。', 30, ty + 46, DIMC, 13);
  phaseWheel(width - 70, 150, 24);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) sel10--;
  else if (key === DOWN_ARROW) sel10++;
  else if (key === RIGHT_ARROW) { pIdx10 = Math.min(2, pIdx10 + 1); st10 = build10(PRIME_LIST[pIdx10]); }
  else if (key === LEFT_ARROW) { pIdx10 = Math.max(0, pIdx10 - 1); st10 = build10(PRIME_LIST[pIdx10]); }
  else if (key === 's' || key === 'S') saveCanvas('theta_kernel', 'png');
  return false;
}

// やってみよう
// 1. ↑ ↓ で指標を変えよう。棒（χ の値）と表の列を掛けて平均すると、右の値になる。自明な指標（全部 1）なら、行の平均そのもの。
// 2. det（回転で +1、鏡映で −1）を選ぶ。p = 3, 7 ではリフトが全部 0 になる。p = 5 では？
// 3. リフトの 1 行目（g = 単位行列）の値は、出てきた表現の次元。09 の表の「Θ(π) の次元」と同じになっている？
// 4. 核の 1 行目は整数。h が回転のときと鏡映のときで、動かない点の数はどうちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5, 7]) {
    let s = build10(p), hs = s.hs, og = hs.og, ok1 = true, ok2 = true, okc = true, tot = 0, integral = true;
    for (let h = 0; h < og.els.length; h++) { let t = hs.ker[0][h]; if (Math.abs(t[0] - fixedPts10(og.els[h], p)) > 1e-9 || Math.abs(t[1]) > 1e-9) ok1 = false; }
    let w = clsOfOps(hs.g1, hs.cl, (i) => cxmTrace(hs.g1.ops[i]));
    for (let k = 0; k < hs.cl.reps.length; k++) { let t = hs.ker[k][0]; if (Math.abs(t[0] - (w[0][k] * w[0][k] - w[1][k] * w[1][k])) > 1e-9 || Math.abs(t[1] - 2 * w[0][k] * w[1][k]) > 1e-9) ok2 = false; }
    check('p = ' + p + '：核の 1 行目 Θ(1, h) = h で動かない点の数（Θ(1, 1) = p² = ' + Math.round(hs.ker[0][0][0]) + '）、1 列目 Θ(g, 1) = (ヴェイユ表現の指標)²', ok1 && ok2 && hs.cl.reps[0] === 0 && Math.round(hs.ker[0][0][0]) === p * p);
    let idx = new Map(og.els.map((h, i) => [slKey(h, p), i]));
    for (let a = 0; a < og.els.length; a++) for (let b = 0; b < og.els.length; b++) { let c = idx.get(slKey(slMul(slMul(og.els[b], og.els[a], p), ogInv(og.els[b], p), p), p)); for (let k = 0; k < hs.cl.reps.length; k++) if (Math.abs(hs.ker[k][a][0] - hs.ker[k][c][0]) > 1e-9 || Math.abs(hs.ker[k][a][1] - hs.ker[k][c][1]) > 1e-9) okc = false; }
    check('p = ' + p + '：核は h について類関数：Θ(g, k h k⁻¹) = Θ(g, h)（O(2) の全部の組）', okc);
    hs.chars.forEach((c, i) => { tot += c.dim * Math.round(hs.pieces[i][0][0]); if (clsMults(hs.pieces[i], s.ir) === null) integral = false; });
    check('p = ' + p + '：どの指標のリフトも「既約指標の整数個の和」で、Σ dim χ × (リフトの次元) = ' + tot + ' = p²', integral && tot === p * p);
    let oc = true; for (let a of hs.chars) for (let b of hs.chars) { let sum = 0; for (let h = 0; h < og.els.length; h++) sum += a.v[h] * b.v[h]; if (Math.abs(sum / og.els.length - (a === b ? 1 : 0)) > 1e-9) oc = false; }
    check('p = ' + p + '：O(2) の既約指標 ' + hs.chars.length + ' 個は直交して長さ 1、Σ 次元² = |O(2)| = ' + og.els.length, oc && hs.chars.reduce((t, c) => t + c.dim * c.dim, 0) === og.els.length);
  }
  let s3 = build10(3), s5 = build10(5);
  check('det のリフト：p = 3 では 0（消える）、p = 5 では 1 次元（自明表現）', Math.round(s3.hs.pieces[1][0][0]) === 0 && Math.round(s5.hs.pieces[1][0][0]) === 1 && clsMults(s5.hs.pieces[1], s5.ir)[0] === 1);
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
// ---- 有限体 F_p の計算（p は奇素数。数は 0〜p−1 の整数で表す）
function fpMod(a, p) { return ((a % p) + p) % p; }
function fpPow(a, e, p) { let r = 1; a = fpMod(a, p); while (e > 0) { if (e & 1) r = (r * a) % p; a = (a * a) % p; e >>= 1; } return r; }
function fpInv(a, p) { return fpPow(a, p - 2, p); }                 // 逆数（フェルマーの小定理：a^(p−2)）
function legendreSym(a, p) { a = fpMod(a, p); if (a === 0) return 0; return fpPow(a, (p - 1) / 2, p) === 1 ? 1 : -1; }   // ルジャンドル記号：a が平方なら 1、ちがえば −1
function nonSquareOf(p) { for (let e = 2; e < p; e++) if (legendreSym(e, p) === -1) return e; return -1; }   // いちばん小さい「平方でない数」
function isPrimeNum(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
// ---- 複素数の行列（n × n。実部 re と虚部 im を別々の配列に、行ごとに並べる）
function cxmNew(n) { return { n, re: new Float64Array(n * n), im: new Float64Array(n * n) }; }
function cxmId(n) { let m = cxmNew(n); for (let i = 0; i < n; i++) m.re[i * n + i] = 1; return m; }
function cxmMul(a, b) {
  let n = a.n, c = cxmNew(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    let ar = a.re[i * n + k], ai = a.im[i * n + k]; if (ar === 0 && ai === 0) continue;
    for (let j = 0; j < n; j++) { let br = b.re[k * n + j], bi = b.im[k * n + j]; c.re[i * n + j] += ar * br - ai * bi; c.im[i * n + j] += ar * bi + ai * br; }
  }
  return c;
}
function cxmAdj(a) { let n = a.n, c = cxmNew(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.re[j * n + i] = a.re[i * n + j]; c.im[j * n + i] = -a.im[i * n + j]; } return c; }   // 転置して共役（ユニタリ行列ならこれが逆行列）
function cxmScale(a, sr, si) { let c = cxmNew(a.n); for (let k = 0; k < a.re.length; k++) { c.re[k] = a.re[k] * sr - a.im[k] * si; c.im[k] = a.re[k] * si + a.im[k] * sr; } return c; }
function cxmDiff(a, b) { let d = 0; for (let k = 0; k < a.re.length; k++) d = Math.max(d, Math.abs(a.re[k] - b.re[k]), Math.abs(a.im[k] - b.im[k])); return d; }   // いちばん大きい成分の差
function cxmTrace(a) { let r = 0, i = 0; for (let k = 0; k < a.n; k++) { r += a.re[k * a.n + k]; i += a.im[k * a.n + k]; } return [r, i]; }
function cxmPow(a, e) { let r = cxmId(a.n); for (let k = 0; k < e; k++) r = cxmMul(r, a); return r; }
function cxmApply(a, vr, vi) {            // 行列 × ベクトル → [実部, 虚部]
  let n = a.n, or = new Float64Array(n), oi = new Float64Array(n);
  for (let i = 0; i < n; i++) { let sr = 0, si = 0; for (let j = 0; j < n; j++) { let ar = a.re[i * n + j], ai = a.im[i * n + j]; sr += ar * vr[j] - ai * vi[j]; si += ar * vi[j] + ai * vr[j]; } or[i] = sr; oi[i] = si; }
  return [or, oi];
}
function cxmScalarRatio(a, b) {           // a = c·b となる複素数 c を探す（なければ null）。[実部, 虚部, ずれ]
  let best = -1, bm = 0; for (let k = 0; k < b.re.length; k++) { let m = b.re[k] * b.re[k] + b.im[k] * b.im[k]; if (m > bm) { bm = m; best = k; } }
  if (best < 0 || bm < 1e-18) return null;
  let cr = (a.re[best] * b.re[best] + a.im[best] * b.im[best]) / bm, ci = (a.im[best] * b.re[best] - a.re[best] * b.im[best]) / bm;
  return [cr, ci, cxmDiff(a, cxmScale(b, cr, ci))];
}
function cxRankOf(rows, ncol, tol) {      // 複素数の行列（rows[i] = [re 配列, im 配列]）の階数：ピボットつきの掃き出し
  let m = rows.map((r) => [Float64Array.from(r[0]), Float64Array.from(r[1])]), rk = 0; tol = tol || 1e-9;
  for (let c = 0; c < ncol && rk < m.length; c++) {
    let bi = -1, bv = tol; for (let i = rk; i < m.length; i++) { let v = Math.hypot(m[i][0][c], m[i][1][c]); if (v > bv) { bv = v; bi = i; } }
    if (bi < 0) continue;
    let t = m[rk]; m[rk] = m[bi]; m[bi] = t;
    let pr = m[rk][0][c], pi = m[rk][1][c], pm = pr * pr + pi * pi;
    for (let i = rk + 1; i < m.length; i++) {
      let xr = m[i][0][c], xi = m[i][1][c]; if (xr === 0 && xi === 0) continue;
      let fr = (xr * pr + xi * pi) / pm, fi = (xi * pr - xr * pi) / pm;
      for (let j = c; j < ncol; j++) { let ur = m[rk][0][j], ui = m[rk][1][j]; m[i][0][j] -= fr * ur - fi * ui; m[i][1][j] -= fr * ui + fi * ur; }
    }
    rk++;
  }
  return rk;
}
// ---- ずらす X と波をかける Z（F_p 上の関数 = 長さ p の複素ベクトル）
function psiRe(k, p) { return Math.cos((2 * Math.PI * fpMod(k, p)) / p); }   // ψ(k) = e^(2πi k/p) の実部
function psiIm(k, p) { return Math.sin((2 * Math.PI * fpMod(k, p)) / p); }
function opShift(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) m.re[x * p + fpMod(x - 1, p)] = 1; return m; }      // (Xf)(x) = f(x − 1)
function opWave(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(x, p); m.im[x * p + x] = psiIm(x, p); } return m; }   // (Zf)(x) = ψ(x)·f(x)
function opHeis(a, b, p) {                // X^a Z^b：f(x) → ψ(b(x − a))·f(x − a)
  let m = cxmNew(p);
  for (let x = 0; x < p; x++) { let y = fpMod(x - a, p); m.re[x * p + y] = psiRe(b * y, p); m.im[x * p + y] = psiIm(b * y, p); }
  return m;
}
// ---- ヴェイユ表現（F_p 上の関数の空間に SL₂(F_p) を作用させる。二次形式 c·x² に対するもの。c = 1 がふつうの場合）
// 　T = [[1,0],[1,1]] は二次の位相 ψ(c·x²/2) をかける。S = [[0,1],[−1,0]] は「定数 × フーリエ変換」。
// 　定数は γ = (ガウス和 Σ ψ(c·x²/2)) / √p の共役。こう選ぶと S⁴ = 1、(ST)³ = S² がなりたち、本当の表現になる
function gaussPhase(c, p) {               // Σ_x ψ(c·x²/2) / √p（長さ 1 の複素数。p ≡ 1 (mod 4) なら ±1、p ≡ 3 なら ±i）
  let h = fpInv(2, p), sr = 0, si = 0;
  for (let x = 0; x < p; x++) { sr += psiRe(c * h * x * x, p); si += psiIm(c * h * x * x, p); }
  return [sr / Math.sqrt(p), si / Math.sqrt(p)];
}
function wrepT(p, c) { let m = cxmNew(p), h = fpInv(2, p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(c * h * x * x, p); m.im[x * p + x] = psiIm(c * h * x * x, p); } return m; }
function fourierMat(p, c) {               // 正規化したフーリエ変換：(Ff)(x) = (1/√p)·Σ_y ψ(−c·x·y)·f(y)
  let m = cxmNew(p), s = 1 / Math.sqrt(p);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { m.re[x * p + y] = s * psiRe(-c * x * y, p); m.im[x * p + y] = s * psiIm(-c * x * y, p); }
  return m;
}
function wrepS(p, c) { let g = gaussPhase(c, p); return cxmScale(fourierMat(p, c), g[0], -g[1]); }
// ---- 群 SL₂(F_p)：行列 [[a,b],[c,d]]（ad − bc = 1）を番号 ((a·p + b)·p + c)·p + d で表す
function slKey(g, p) { return ((g[0] * p + g[1]) * p + g[2]) * p + g[3]; }
function slMul(g, h, p) { return [fpMod(g[0] * h[0] + g[1] * h[2], p), fpMod(g[0] * h[1] + g[1] * h[3], p), fpMod(g[2] * h[0] + g[3] * h[2], p), fpMod(g[2] * h[1] + g[3] * h[3], p)]; }
function slInv(g, p) { return [g[3], fpMod(-g[1], p), fpMod(-g[2], p), g[0]]; }
function slBuild(p, c) {                  // S と T の積で全部の元を作り（幅優先）、同じ積で作用素 ω(g) も作る
  let gS = [0, 1, p - 1, 0], gT = [1, 0, 1, 1], mS = wrepS(p, c), mT = wrepT(p, c);
  let els = [[1, 0, 0, 1]], ops = [cxmId(p)], idx = new Map([[slKey([1, 0, 0, 1], p), 0]]), words = [''];
  for (let q = 0; q < els.length; q++) for (let k = 0; k < 2; k++) {
    let g = slMul(k ? gT : gS, els[q], p), key = slKey(g, p);
    if (!idx.has(key)) { idx.set(key, els.length); els.push(g); ops.push(cxmMul(k ? mT : mS, ops[q])); words.push((k ? 'T' : 'S') + words[q]); }
  }
  return { p, c, els, ops, idx, words, mS, mT, gS, gT };
}
function slIndex(G, g) { return G.idx.get(slKey(g, G.p)); }
function slClasses(G) {                   // 共役類に分ける → cls[i] = 元 i の類の番号、reps = 類の代表、sizes = 類の大きさ
  let n = G.els.length, cls = new Int32Array(n).fill(-1), reps = [], sizes = [];
  for (let i = 0; i < n; i++) {
    if (cls[i] >= 0) continue;
    let c = reps.length, cnt = 0; reps.push(i);
    for (let j = 0; j < n; j++) { let k = slIndex(G, slMul(slMul(G.els[j], G.els[i], G.p), slInv(G.els[j], G.p), G.p)); if (cls[k] < 0) { cls[k] = c; cnt++; } }
    sizes.push(cnt);
  }
  return { cls, reps, sizes };
}
// ---- 類関数（共役類ごとの複素数の値 [re 配列, im 配列]）と内積 ⟨f, g⟩ = (1/|G|)·Σ f(x)·conj(g(x))
function clsInner(f, g, sizes) { let sr = 0, si = 0, tot = 0; for (let k = 0; k < sizes.length; k++) { tot += sizes[k]; sr += sizes[k] * (f[0][k] * g[0][k] + f[1][k] * g[1][k]); si += sizes[k] * (f[1][k] * g[0][k] - f[0][k] * g[1][k]); } return [sr / tot, si / tot]; }
function clsOfOps(G, K, opOf) {           // 各類の代表での跡（トレース）＝ 指標
  let re = new Float64Array(K.reps.length), im = new Float64Array(K.reps.length);
  for (let k = 0; k < K.reps.length; k++) { let t = opOf(K.reps[k]); re[k] = t[0]; im[k] = t[1]; }
  return [re, im];
}
// ---- 直交群 O(2)：二次形式 Q(x, y) = x² + e·y² を保つ 2 × 2 行列 [a,b,c,d]（= [[a,b],[c,d]]）の全部
// 　回転 [[a, −e·c],[c, a]]（a² + e·c² = 1）と、鏡映 [[a, e·c],[c, −a]] の 2 種類
function ogBuild(p, e) {
  let rot = [], ref = [];
  for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) if (fpMod(a * a + e * c * c, p) === 1) { rot.push([a, fpMod(-e * c, p), c, a]); ref.push([a, fpMod(e * c, p), c, fpMod(-a, p)]); }
  let n = rot.length, gen = rot[0], logOf = new Map();   // 回転の群は巡回群：生成元（位数 n の回転）を探す
  for (let g of rot) { let o = 1, x = g; while (!(x[0] === 1 && x[2] === 0)) { x = slMul(x, g, p); o++; } if (o === n) { gen = g; break; } }
  let x = [1, 0, 0, 1], pows = []; for (let k = 0; k < n; k++) { logOf.set(slKey(x, p), k); pows.push(x); x = slMul(x, gen, p); }
  let els = [], info = [];               // info：回転 gen^k なら {rot: true, k}、鏡映 gen^k·(最初の鏡映) なら {rot: false, k}
  for (let k = 0; k < n; k++) { els.push(pows[k]); info.push({ rot: true, k }); }
  for (let k = 0; k < n; k++) { els.push(slMul(pows[k], ref[0], p)); info.push({ rot: false, k }); }
  return { p, e, n, els, info, gen, ref0: ref[0] };
}
function ogInv(h, p) { let dd = fpInv(fpMod(h[0] * h[3] - h[1] * h[2], p), p); return [fpMod(h[3] * dd, p), fpMod(-h[1] * dd, p), fpMod(-h[2] * dd, p), fpMod(h[0] * dd, p)]; }
function ogChars(og) {                   // O(2)（二面体群）の既約指標：1 次元が 4 つ（n が偶数のとき）、あとは 2 次元
  let n = og.n, f = og.info, out = [];
  out.push({ name: '自明', dim: 1, v: f.map(() => 1) });
  out.push({ name: 'det', dim: 1, v: f.map((i) => (i.rot ? 1 : -1)) });
  if (n % 2 === 0) {
    out.push({ name: 'σ+', dim: 1, v: f.map((i) => (i.k % 2 ? -1 : 1)) });
    out.push({ name: 'σ−', dim: 1, v: f.map((i) => (i.k % 2 ? -1 : 1) * (i.rot ? 1 : -1)) });
  }
  for (let j = 1; j < n / 2; j++) out.push({ name: 'ρ' + j, dim: 2, v: f.map((i) => (i.rot ? 2 * Math.cos((2 * Math.PI * j * i.k) / n) : 0)) });
  return out;
}
function jointTrace(ma, mb, hinv, p) {   // F_p² 上の関数の空間で、(ma ⊗ mb)·(h で点を動かす) の跡（トレース）
  let sr = 0, si = 0;
  for (let w1 = 0; w1 < p; w1++) for (let w2 = 0; w2 < p; w2++) {
    let v1 = fpMod(hinv[0] * w1 + hinv[1] * w2, p), v2 = fpMod(hinv[2] * w1 + hinv[3] * w2, p);
    let ar = ma.re[v1 * p + w1], ai = ma.im[v1 * p + w1], br = mb.re[v2 * p + w2], bi = mb.im[v2 * p + w2];
    sr += ar * br - ai * bi; si += ar * bi + ai * br;
  }
  return [sr, si];
}
function thetaKernel(g1, g2, cl, og) {   // 核 Θ（SL₂ の類 k、O(2) の元 h）= 両方を同時に作用させたときの跡
  let p = og.p, hinv = og.els.map((h) => ogInv(h, p));
  return cl.reps.map((gi) => hinv.map((hi) => jointTrace(g1.ops[gi], g2.ops[gi], hi, p)));
}
function thetaPieces(ker, chars) {       // O(2) の指標 χ ごとに、SL₂ 側に出てくる指標：(1/|O|)·Σ_h χ(h)·Θ(g, h)（χ は実数値）
  return chars.map((c) => {
    let nk = ker.length, re = new Float64Array(nk), im = new Float64Array(nk), no = c.v.length;
    for (let k = 0; k < nk; k++) { let sr = 0, si = 0; for (let h = 0; h < no; h++) { sr += c.v[h] * ker[k][h][0]; si += c.v[h] * ker[k][h][1]; } re[k] = sr / no; im[k] = si / no; }
    return [re, im];
  });
}
function howeSetup(p, e) {               // Q = x² + e·y² について、O(2) × SL₂ の分解に必要なものを全部作る
  let g1 = slBuild(p, 1), g2 = slBuild(p, fpMod(e, p)), cl = slClasses(g1), og = ogBuild(p, fpMod(e, p)), chars = ogChars(og);
  let ker = thetaKernel(g1, g2, cl, og), pieces = thetaPieces(ker, chars);
  return { p, e, g1, g2, cl, og, chars, ker, pieces };
}
// ---- SL₂(F_p) の既約指標を全部作る（表を写すのではなく、F_p² 上の関数の空間の分解から計算で取り出す）
// 　分裂する形式 x² − y² からは 自明・St・主系列・(p+1)/2 次元の 2 つ、分裂しない形式 x² − ε·y² からは 尖点・(p−1)/2 次元の 2 つ
function slIrreps(p) {
  let eps = nonSquareOf(p), hs = howeSetup(p, p - 1), ha = howeSetup(p, fpMod(-eps, p)), cl = hs.cl, nk = cl.reps.length, list = [];
  let one = [new Float64Array(nk).fill(1), new Float64Array(nk)];
  list.push({ name: '自明', dim: 1, chr: one });
  let st = [hs.pieces[0][0].map((v) => v - 1), Float64Array.from(hs.pieces[0][1])];      // 分裂：自明 → 自明 + St
  list.push({ name: 'St', dim: p, chr: st });
  hs.chars.forEach((c, i) => { if (c.name[0] === 'σ') list.push({ name: '半' + c.name[1], dim: (p + 1) / 2, chr: hs.pieces[i] }); if (c.name[0] === 'ρ') list.push({ name: '主' + c.name.slice(1), dim: p + 1, chr: hs.pieces[i] }); });
  ha.chars.forEach((c, i) => { if (c.name[0] === 'σ') list.push({ name: '小' + c.name[1], dim: (p - 1) / 2, chr: ha.pieces[i] }); if (c.name[0] === 'ρ') list.push({ name: '尖' + c.name.slice(1), dim: p - 1, chr: ha.pieces[i] }); });
  return { p, cl, list, hs, ha };
}
function slIrrCheck(ir) {                // 正しい既約指標の表か：互いに直交して長さ 1、個数 = 類の数、Σ 次元² = 群の大きさ
  let ok = true, tot = 0, sz = 0; for (let s of ir.cl.sizes) sz += s;
  for (let a = 0; a < ir.list.length; a++) {
    tot += ir.list[a].dim * ir.list[a].dim; if (Math.abs(ir.list[a].chr[0][0] - ir.list[a].dim) > 1e-9) ok = false;
    for (let b = 0; b < ir.list.length; b++) { let ip = clsInner(ir.list[a].chr, ir.list[b].chr, ir.cl.sizes); if (Math.abs(ip[0] - (a === b ? 1 : 0)) > 1e-9 || Math.abs(ip[1]) > 1e-9) ok = false; }
  }
  return ok && ir.list.length === ir.cl.reps.length && tot === sz;
}
function clsMults(chr, ir) {             // 指標 chr の中に、既約指標がそれぞれ何回入っているか（整数でなければ null）
  let out = [];
  for (let x of ir.list) { let ip = clsInner(chr, x.chr, ir.cl.sizes), m = Math.round(ip[0]); if (Math.abs(ip[0] - m) > 1e-7 || Math.abs(ip[1]) > 1e-7) return null; out.push(m); }
  return out;
}
function clsMul(a, b) { let n = a[0].length, re = new Float64Array(n), im = new Float64Array(n); for (let k = 0; k < n; k++) { re[k] = a[0][k] * b[0][k] - a[1][k] * b[1][k]; im[k] = a[0][k] * b[1][k] + a[1][k] * b[0][k]; } return [re, im]; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
