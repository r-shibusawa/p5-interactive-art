// ============================================
// 13 3 つの平方の和と類数 【古典】
// r₃(n) = x² + y² + z² = n となる整数の組の数（半径 √n の球の上の格子点の数）。ガウスの定理：n ≡ 1, 2 (mod 4) のとき
// 　r₃(n) = 12·H(4n)　　H(D) = 判別式 −D の簡約された二次形式の数（フルヴィッツの類数。x² + y² の倍数は 1/2 個と数える）
// n が平方数で割れず n > 1 なら、H(4n) はふつうの類数 h(−4n)（原始的な形式の数）と同じで、r₃(n) = 12·h(−4n)。
// n = 1 や n = 9 のように平方数で割れる n では、原始的でない形式も数えないと合わない（このスケッチで両方を表示する）。
// θ³ = Σ r₃(n) q^n は重さ 3/2（半整数）の保型形式で、その係数に類数が現れる。半整数の重さと整数の重さを結ぶのが志村の対応（1973）で、これもテータリフト。
// ← → n（1〜200）　スペース 球の回転を止める　S 画像を保存
// ============================================

let nval13 = 14;                         // ★ 最初の n
let spin13 = true, ang13 = 0.6;
const NMAX13 = 200;                      // ★ n の上限
let r3tab13 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  for (let n = 0; n <= NMAX13; n++) r3tab13.push(countR3(n));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function spherePts13(n) { let out = [], m = Math.floor(Math.sqrt(n)); for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) for (let z = -m; z <= m; z++) if (x * x + y * y + z * z === n) out.push([x, y, z]); return out; }
function squareFree13(n) { for (let d = 2; d * d <= n; d++) if (n % (d * d) === 0) return false; return true; }
function formStr13(f) { let s = (f[0] === 1 ? '' : f[0]) + 'x²'; if (f[1] !== 0) s += (f[1] < 0 ? ' − ' : ' + ') + (Math.abs(f[1]) === 1 ? '' : Math.abs(f[1])) + 'xy'; return s + ' + ' + (f[2] === 1 ? '' : f[2]) + 'y²'; }

function draw() {
  paperBg();
  let n = nval13, r3 = r3tab13[n], md = n % 4, inRange = md === 1 || md === 2;
  hudTitle('3 つの平方の和と類数：r₃(n) = 12·H(4n)', '← → n（1〜200）　スペース 球の回転を止める　S 保存', '【古典】ガウス。θ³ は重さ 3/2 の保型形式で、係数に二次形式の類数が現れる（志村の対応 1973 の入口）');
  if (spin13) ang13 += 0.008;
  // 球の上の格子点（かんたんな立体表示）
  let sz = Math.min(360, height - 420), cx = 50 + sz / 2, cy = 124 + sz / 2, rr = sz * 0.42, pts = spherePts13(n), ca = Math.cos(ang13), sa = Math.sin(ang13), tilt = 0.45, ct = Math.cos(tilt), stt = Math.sin(tilt), rad = Math.sqrt(n);
  panelBox(50, 124, sz, sz); noFill(); stroke(...LINEC); circle(cx, cy, 2 * rr);
  let proj = pts.map((q) => { let x = q[0] * ca + q[2] * sa, z = -q[0] * sa + q[2] * ca, y = q[1] * ct - z * stt, zz = q[1] * stt + z * ct; return [x / rad, y / rad, zz / rad]; }).sort((a, b) => a[2] - b[2]);
  noStroke(); for (let q of proj) { let front = q[2] >= 0; fill(MAGC[0], MAGC[1], MAGC[2], front ? 255 : 90); circle(cx + q[0] * rr, cy - q[1] * rr, front ? 10 : 7); }
  note('x² + y² + z² = ' + n + ' の整数の点：r₃(' + n + ') = ' + r3 + ' 個', 50, 124 + sz + 20, INK, 14);
  // 右：二次形式
  let rx = 50 + sz + 50, y = 136, forms = reducedForms(4 * n), h12 = hurwitz12(4 * n), hp = classNumPrim(4 * n);
  note('n = ' + n + '（n ≡ ' + md + ' mod 4）　判別式 −4n = −' + 4 * n + ' の簡約された二次形式：' + forms.length + ' 個', rx, y, INK, 15);
  let cols = forms.length > 12 ? 3 : 2, shown = Math.min(forms.length, cols * 8);
  for (let k = 0; k < shown; k++) {
    let f = forms[k], g = gcdInt(gcdInt(f[0], f[1]), f[2]), half = f[1] === 0 && f[0] === f[2];
    note(formStr13(f) + (half ? '　（½ 個）' : g > 1 ? '　（原始的でない）' : ''), rx + (k % cols) * 250, y + 28 + Math.floor(k / cols) * 21, g > 1 ? MAGC : INK, 13);
  }
  if (forms.length > shown) note('… ほか ' + (forms.length - shown) + ' 個', rx, y + 28 + 8 * 21, DIMC, 12);
  let yy = y + 28 + Math.min(8, Math.ceil(shown / cols)) * 21 + 26;
  note('12·H(4n) = ' + h12 + '　　　12·h(−4n) = ' + 12 * hp + '（原始的な形式だけ：h = ' + hp + '）', rx, yy, SEAC, 15);
  let msg = !inRange ? (n % 8 === 7 ? 'n ≡ 7 (mod 8)：3 つの平方の和では書けない。r₃ = 0' : md === 3 ? 'n ≡ 3 (mod 8)：式が変わって r₃(n) = 24·H(n) = ' + 2 * hurwitz12(n) : 'n ≡ 0 (mod 4)：r₃(n) = r₃(n/4)（全部が偶数の解しかない）= ' + r3tab13[n / 4])
    : r3 === h12 ? (r3 === 12 * hp ? 'r₃(n) = 12·H(4n) = 12·h(−4n)　ぜんぶ一致' : 'r₃(n) = 12·H(4n)。12·h(−4n) とは合わない（n が平方数で割れる' + (n === 1 ? '／n = 1' : '') + '）') : '一致しない？';
  note(msg, rx, yy + 26, inRange ? MAGC : DIMC, 15);
  // 下：棒グラフ
  let gx = 50, gy = Math.max(124 + sz + 44, yy + 50), gw = width - 100, gh = Math.max(60, height - gy - 70), bw = gw / 100, base = Math.floor((n - 1) / 100) * 100, mx = 1;
  for (let k = 1; k <= 100; k++) mx = Math.max(mx, r3tab13[base + k]);
  panelBox(gx, gy, gw, gh);
  for (let k = 1; k <= 100; k++) {
    let m = base + k, v = r3tab13[m], hh = (v / mx) * (gh - 22), px = gx + (k - 1) * bw;
    noStroke(); fill(...(m === n ? MAGC : m % 4 === 1 || m % 4 === 2 ? SEAC : DIMC), m === n ? 255 : 150); rect(px + 1, gy + gh - hh, bw - 2, hh);
    if (m % 4 === 1 || m % 4 === 2) { fill(...INK); circle(px + bw / 2, gy + gh - (hurwitz12(4 * m) / mx) * (gh - 22), 4); }
  }
  note('r₃(n)（n = ' + (base + 1) + '〜' + (base + 100) + '）。緑 = n ≡ 1, 2 (mod 4)、黒い点 = 12·H(4n)（棒の頭にぴったり乗る）', gx + 8, gy + 16, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) nval13 = Math.min(NMAX13, nval13 + 1);
  else if (key === LEFT_ARROW) nval13 = Math.max(1, nval13 - 1);
  else if (key === ' ') spin13 = !spin13;
  else if (key === 's' || key === 'S') saveCanvas('three_squares_and_class_numbers', 'png');
  return false;
}

// やってみよう
// 1. n = 5：形式は x² + 5y² と 2x² + 2xy + 3y² の 2 つ。r₃(5) = 24 = 12 × 2。球の上の 24 点を数えよう。
// 2. n = 9：r₃ = 30。原始的な形式は 2 つ（12 × 2 = 24）で合わない。3x² + 3y²（½ 個）を足すと 12 × 2.5 = 30。
// 3. n = 7, 15, 23, …（8 で割って 7 余る数）では点が 1 つもない。なぜ？（平方数を 8 で割った余りは 0, 1, 4 だけ）
// 4. 棒グラフで r₃(n) が大きい n は、類数が大きい n。n = 161 の類数はいくつ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('類数（原始的な簡約形式の数）：h(−4) = 1、h(−8) = 1、h(−20) = 2、h(−23) = 3', classNumPrim(4) === 1 && classNumPrim(8) === 1 && classNumPrim(20) === 2 && classNumPrim(23) === 3);
  let bad = 0, cnt = 0, badSf = 0, cntSf = 0, fails = [];
  for (let n = 1; n <= 200; n++) {
    if (n % 4 !== 1 && n % 4 !== 2) continue; cnt++;
    if (r3tab13[n] !== hurwitz12(4 * n)) bad++;
    if (r3tab13[n] !== 12 * classNumPrim(4 * n)) fails.push(n);
    if (n > 1 && squareFree13(n)) { cntSf++; if (r3tab13[n] !== 12 * classNumPrim(4 * n)) badSf++; }
  }
  check('n ≡ 1, 2 (mod 4)、n ≤ 200 の ' + cnt + ' 個すべてで r₃(n) = 12·H(4n)（数え上げと形式の数え上げが一致）', bad === 0 && cnt === 100);
  check('そのうち平方数で割れない n > 1（' + cntSf + ' 個）では r₃(n) = 12·h(−4n)', badSf === 0 && cntSf > 50);
  check('12·h(−4n) と合わないのは n = 1 と平方数で割れる n だけ（' + fails.length + ' 個：' + fails.slice(0, 6).join(', ') + ', …）。r₃(1) = 6、r₃(9) = 30', fails.length > 0 && fails.every((n) => n === 1 || !squareFree13(n)) && fails[0] === 1 && fails[1] === 9 && r3tab13[1] === 6 && r3tab13[9] === 30 && hurwitz12(36) === 30 && classNumPrim(36) === 2);
  let z7 = true, c3 = true, c0 = true; for (let n = 1; n <= 200; n++) { if (n % 8 === 7 && r3tab13[n] !== 0) z7 = false; if (n % 8 === 3 && r3tab13[n] !== 2 * hurwitz12(n)) c3 = false; if (n % 4 === 0 && r3tab13[n] !== r3tab13[n / 4]) c0 = false; }
  check('n ≡ 7 (mod 8) では r₃ = 0、n ≡ 3 (mod 8) では r₃(n) = 24·H(n)、n ≡ 0 (mod 4) では r₃(n) = r₃(n/4)（n ≤ 200）', z7 && c3 && c0);
  check('球の上の点を 3 重ループで数えても同じ：r₃(14) = ' + spherePts13(14).length + '、r₃(5) = 24、r₃(3) = 8', spherePts13(14).length === r3tab13[14] && r3tab13[5] === 24 && r3tab13[3] === 8 && r3tab13[14] === 48);
  let conv = true, th = new Array(41).fill(0); for (let x = -6; x <= 6; x++) if (x * x <= 40) th[x * x]++;
  let sq = new Array(41).fill(0), cu = new Array(41).fill(0); for (let a = 0; a <= 40; a++) for (let b = 0; a + b <= 40; b++) sq[a + b] += th[a] * th[b];
  for (let a = 0; a <= 40; a++) for (let b = 0; a + b <= 40; b++) cu[a + b] += sq[a] * th[b];
  for (let n = 0; n <= 40; n++) if (cu[n] !== r3tab13[n]) conv = false;
  check('θ³ の q^n の係数 = r₃(n)（多項式の掛け算で、n ≤ 40）', conv);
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
// ---- 二次形式 ax² + bxy + cy²（判別式 b² − 4ac = −D < 0）の「簡約された」もの：|b| ≤ a ≤ c、|b| = a か a = c のときは b ≥ 0
function reducedForms(bigD) {
  let out = [];
  for (let a = 1; 3 * a * a <= bigD; a++) for (let b = -a + 1; b <= a; b++) {
    let num = b * b + bigD; if (num % (4 * a) !== 0) continue;
    let c = num / (4 * a); if (c < a || (a === c && b < 0)) continue;
    out.push([a, b, c]);
  }
  return out;
}
function gcdInt(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function classNumPrim(bigD) { return reducedForms(bigD).filter((f) => gcdInt(gcdInt(f[0], f[1]), f[2]) === 1).length; }   // h(−D)：原始的（a, b, c に共通の約数がない）な簡約形式の数
function hurwitz12(bigD) {               // 12 × フルヴィッツの類数 H(D)：全部の簡約形式を数える。ただし x² + y² の倍数は 1/2、x² + xy + y² の倍数は 1/3
  let s = 0; for (let f of reducedForms(bigD)) s += f[1] === 0 && f[0] === f[2] ? 6 : f[0] === f[1] && f[1] === f[2] ? 4 : 12;
  return s;
}
function countR3(n) {                    // r₃(n)：x² + y² + z² = n となる整数の組 (x, y, z) の数（総当たり）
  let c = 0, m = Math.floor(Math.sqrt(n));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) { let r = n - x * x - y * y; if (r < 0) continue; let z = Math.round(Math.sqrt(r)); if (z * z === r) c += z === 0 ? 1 : 2; }
  return c;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
