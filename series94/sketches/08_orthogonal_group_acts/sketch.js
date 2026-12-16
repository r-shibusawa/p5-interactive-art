// ============================================
// 08 もう 1 つの群 【古典】
// 2 変数の関数 φ(x, y)（F_p² の上）を考える。ここには 2 つの群が作用する。
// 　直交群 O(2)：Q(x, y) = x² + y² を保つ 2 × 2 行列 h（回転と鏡映）。点を動かす：(hφ)(v) = φ(h⁻¹v)。
// 　SL₂：x と y のそれぞれにヴェイユ表現（05）をかけたもの ω(g) ⊗ ω(g)。T は ω^(Q(x,y)/2) をかけ、S は 2 変数のフーリエ変換。
// T がかける位相は Q だけで決まり、フーリエ変換は回転と交換する → 2 つの作用は交換する。下の 3 つの絵でそれを確かめる。
// 「円」x² + y² = c は F_p の中では p − 1 個か p + 1 個の点（p ≡ 1, 3 (mod 4)）。O(2) の大きさはその 2 倍。
// ← → O(2) の元 h　↑ ↓ 円の c　P 素数 p　N 別の関数　S 画像を保存
// ============================================

let pIdx08 = 2;                          // ★ 最初の素数（2 → p = 7）
let seed08 = 1;                          // ★ 関数 φ を作る乱数の種
let og08 = null, hIdx08 = 1, cval08 = 1, demo08 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild08();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function qval08(x, y, p) { return fpMod(x * x + y * y, p); }
function rho08(h, phi, p) {              // (hφ)(v) = φ(h⁻¹v)
  let hi = ogInv(h, p), re = new Float64Array(p * p), im = new Float64Array(p * p);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { let u = fpMod(hi[0] * x + hi[1] * y, p), v = fpMod(hi[2] * x + hi[3] * y, p); re[x * p + y] = phi[0][u * p + v]; im[x * p + y] = phi[1][u * p + v]; }
  return [re, im];
}
function tensor08(m, phi, p) {           // (m ⊗ m)φ：φ を p × p の表 Φ と見て、m·Φ·(m の転置)
  let a = cxmNew(p); a.re.set(phi[0]); a.im.set(phi[1]);
  let mt = cxmNew(p); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { mt.re[i * p + j] = m.re[j * p + i]; mt.im[i * p + j] = m.im[j * p + i]; }
  let r = cxmMul(cxmMul(m, a), mt); return [r.re, r.im];
}
function vecDiff08(a, b) { let d = 0; for (let k = 0; k < a[0].length; k++) d = Math.max(d, Math.abs(a[0][k] - b[0][k]), Math.abs(a[1][k] - b[1][k])); return d; }
function makePhi08(p, seed) { seedRng(seed * 271 + p); let re = new Float64Array(p * p), im = new Float64Array(p * p); for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { let dx = Math.min(fpMod(x - 1, p), fpMod(1 - x, p)), dy = Math.min(fpMod(y - 2, p), fpMod(2 - y, p)); re[x * p + y] = Math.exp(-(dx * dx + dy * dy) / (p * 0.3)) + 0.1 * rnd(); } return [re, im]; }
function rebuild08() {
  let p = PRIME_LIST[pIdx08]; og08 = ogBuild(p, 1); hIdx08 = ((hIdx08 % og08.els.length) + og08.els.length) % og08.els.length; cval08 = fpMod(cval08, p);
  let phi = makePhi08(p, seed08), h = og08.els[hIdx08], ms = wrepS(p, 1), mt = wrepT(p, 1);
  let a = rho08(h, tensor08(ms, phi, p), p), b = tensor08(ms, rho08(h, phi, p), p), c = rho08(h, tensor08(mt, phi, p), p), d = tensor08(mt, rho08(h, phi, p), p);
  demo08 = { phi, a, b, dS: vecDiff08(a, b), dT: vecDiff08(c, d) };
}
function drawPhi08(f, x0, y0, sz, p, ttl) {  // 2 変数の関数：ますの色 = 偏角、濃さ = 絶対値
  let cell = sz / p, mx = 1e-9; for (let k = 0; k < p * p; k++) mx = Math.max(mx, Math.hypot(f[0][k], f[1][k]));
  noStroke(); fill(...PANEL); rect(x0, y0, sz, sz);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { let k = x * p + y, m = Math.hypot(f[0][k], f[1][k]) / mx; if (m < 0.02) continue; let c = phaseRGB(Math.atan2(f[1][k], f[0][k])); fill(c[0], c[1], c[2], 255 * m); rect(x0 + x * cell, y0 + (p - 1 - y) * cell, cell + 0.5, cell + 0.5); }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x0, y0, sz, sz); note(ttl, x0, y0 - 8, INK, 13);
}

function draw() {
  paperBg();
  let p = og08.p, h = og08.els[hIdx08], inf = og08.info[hIdx08], sz = Math.min(430, height - 290, width * 0.36), cell = sz / p, x0 = 60, y0 = 130;
  hudTitle('もう 1 つの群：円 x² + y² = c を保つ O(2)', '← → O(2) の元 h　↑ ↓ 円の c　P 素数 p　N 別の関数　S 保存', '【古典】F_p² 上の関数の空間には O(2) と SL₂ の両方が作用し、2 つは交換する');
  let cnt = 0;
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) {
    let q = qval08(x, y, p), on = q === cval08; if (on) cnt++;
    stroke(...LINEC); strokeWeight(1); fill(...(on ? MAGC : PANEL)); rect(x0 + x * cell, y0 + (p - 1 - y) * cell, cell, cell);
    if (p <= 11) noteC('' + q, x0 + (x + 0.5) * cell, y0 + (p - 1 - y + 0.5) * cell, on ? [255, 255, 255] : DIMC, Math.min(13, cell * 0.42));
  }
  stroke(...SEAC); strokeWeight(1.6);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (qval08(x, y, p) === cval08) {      // 円の上の点が h でどこへ行くか
    let u = fpMod(h[0] * x + h[1] * y, p), v = fpMod(h[2] * x + h[3] * y, p); if (u === x && v === y) continue;
    arrowLine(x0 + (x + 0.5) * cell, y0 + (p - 1 - y + 0.5) * cell, x0 + (u + 0.5) * cell, y0 + (p - 1 - v + 0.5) * cell, 7);
  }
  note('ますの数字 = x² + y²（mod ' + p + '）。マゼンタ = 「円」x² + y² = ' + cval08 + '（' + cnt + ' 点）。緑の矢印 = h での行き先', x0, y0 + sz + 22, DIMC, 12);
  let rx = x0 + sz + 50, lg = legendreSym(-1, p);
  note('p = ' + p + '（p ≡ ' + (p % 4) + ' mod 4）　|O(2)| = 2(p ' + (lg > 0 ? '− 1' : '+ 1') + ') = ' + og08.els.length + '　　c ≠ 0 の円は p ' + (lg > 0 ? '− 1' : '+ 1') + ' = ' + (p - lg) + ' 点', rx, 136, INK, 15);
  note('h = [[' + h[0] + ', ' + h[1] + '], [' + h[2] + ', ' + h[3] + ']]　' + (inf.rot ? '回転（基本の回転の ' + inf.k + ' 乗）' : '鏡映') + '　　' + (hIdx08 + 1) + ' / ' + og08.els.length, rx, 162, MAGC, 15);
  note(lg > 0 ? 'p ≡ 1 (mod 4) では −1 が平方数 → x² + y² = (x + iy)(x − iy) と分解でき、「円」は双曲線の形' : 'p ≡ 3 (mod 4) では −1 は平方数でない → x² + y² = 0 は原点だけ。「円」は本当に円らしくふるまう', rx, 186, DIMC, 12);
  let ps = Math.min(150, (width - rx - 60) / 3 - 14, height - 420), py = 240;
  drawPhi08(demo08.phi, rx, py, ps, p, 'φ');
  drawPhi08(demo08.a, rx + ps + 22, py, ps, p, 'h·(ω(S)φ)');
  drawPhi08(demo08.b, rx + 2 * (ps + 22), py, ps, p, 'ω(S)·(hφ)');
  let ty = py + ps + 30;
  note('先に S（2 変数のフーリエ変換）、あとで h　と　先に h、あとで S　は同じ：差 ' + demo08.dS.toExponential(1), rx, ty, SEAC, 14);
  note('T（位相 ω^((x²+y²)/2) をかける）でも同じ：差 ' + demo08.dT.toExponential(1), rx, ty + 24, SEAC, 14);
  note('T の位相は x² + y² だけで決まるので、円を保つ h と交換するのは当たり前。', rx, ty + 54, DIMC, 13);
  note('S は「回してからフーリエ変換 = フーリエ変換してから回す」という性質。', rx, ty + 76, DIMC, 13);
  note('互いに「相手と交換するもの全部」になっている 2 つの群の組を、双対対という（次の 09）。', rx, ty + 98, INK, 13);
  drawSelfTest();
}
function keyPressed() {
  let p = PRIME_LIST[pIdx08];
  if (key === RIGHT_ARROW) hIdx08++;
  else if (key === LEFT_ARROW) hIdx08--;
  else if (key === UP_ARROW) cval08 = fpMod(cval08 + 1, p);
  else if (key === DOWN_ARROW) cval08 = fpMod(cval08 - 1, p);
  else if (key === 'p' || key === 'P') { pIdx08 = (pIdx08 + 1) % 6; hIdx08 = 1; cval08 = 1; }
  else if (key === 'n' || key === 'N') seed08++;
  else if (key === 's' || key === 'S') { saveCanvas('orthogonal_group_acts', 'png'); return false; }
  rebuild08(); return false;
}

// やってみよう
// 1. ← → で h を変えて、円の上の点がぐるっと回る（回転）か、折り返す（鏡映）かを見よう。回転を何回くり返すと元に戻る？
// 2. ↑ ↓ で c を変える。c = 0 の「円」は、p = 5 と p = 7 でどうちがう？
// 3. P で素数を変えて、|O(2)| が 2(p − 1) になる p と 2(p + 1) になる p を分けよう。
// 4. 右の 3 つの絵：まん中と右はいつも同じ。h を変えても、N で φ を変えても同じになることを確かめよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let bad = 0; for (let p of PRIME_LIST) { let og = ogBuild(p, 1); if (og.els.length !== 2 * (p - legendreSym(-1, p))) bad++; for (let h of og.els) for (let v of [[1, 0], [1, 2], [0, 1]]) if (qval08(fpMod(h[0] * v[0] + h[1] * v[1], p), fpMod(h[2] * v[0] + h[3] * v[1], p), p) !== qval08(v[0], v[1], p)) bad++; }
  check('|O(2)(F_p)| = 2(p − 1)（p ≡ 1 mod 4）、2(p + 1)（p ≡ 3 mod 4）で、どの元も x² + y² を保つ（p = 3〜23）', bad === 0);
  for (let p of [3, 5, 7]) {
    let og = ogBuild(p, 1), keys = new Set(og.els.map((h) => slKey(h, p))), brute = 0, miss = 0;
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let c = 0; c < p; c++) for (let d = 0; d < p; d++) if (fpMod(a * a + c * c, p) === 1 && fpMod(b * b + d * d, p) === 1 && fpMod(a * b + c * d, p) === 0) { brute++; if (!keys.has(slKey([a, b, c, d], p))) miss++; }
    check('p = ' + p + '：p⁴ 個の行列を総当たりして数えた O(2) は ' + brute + ' 個で、回転と鏡映の式で作ったものと一致', brute === og.els.length && miss === 0 && keys.size === brute);
    let worst = 0, cnt = 0, ms = wrepS(p, 1), mt = wrepT(p, 1);
    for (let k = 0; k < p * p; k++) { let d = [new Float64Array(p * p), new Float64Array(p * p)]; d[0][k] = 1; for (let h of og.els) for (let m of [ms, mt]) { worst = Math.max(worst, vecDiff08(rho08(h, tensor08(m, d, p), p), tensor08(m, rho08(h, d, p), p))); cnt++; } }
    check('p = ' + p + '：O(2) の全部の元 × SL₂ の生成元 S, T が交換する（基底の関数 ' + p * p + ' 個すべてで、' + cnt + ' 通り、ずれ < 1e-9）', worst < 1e-9 && cnt === p * p * og.els.length * 2);
  }
  let okc = true; for (let p of PRIME_LIST) { let cnt = new Array(p).fill(0); for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) cnt[qval08(x, y, p)]++; let lg = legendreSym(-1, p); for (let c = 1; c < p; c++) if (cnt[c] !== p - lg) okc = false; if (cnt[0] !== (lg > 0 ? 2 * p - 1 : 1)) okc = false; }
  check('円 x² + y² = c（c ≠ 0）の点の数は p − (−1/p)、c = 0 は 1 点か 2p − 1 点（p = 3〜23、数え上げ）', okc);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
