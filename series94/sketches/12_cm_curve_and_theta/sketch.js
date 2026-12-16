// ============================================
// 12 楕円曲線の点の数とテータ 【古典】
// 曲線 E：y² = x³ − x の F_p 上の点の数（無限遠点 1 個を含む）を p + 1 − a_p と書く。この a_p はテータ級数の係数になっている。
// 　p ≡ 3 (mod 4)：a_p = 0。　p ≡ 1 (mod 4)：p = a² + b² と書いて、a + bi を「a は奇数、b は偶数、a + b ≡ 1 (mod 4)」にそろえると a_p = 2a。
// そろえたガウス整数 α（これを ψ(α) = α と書く）で作るテータ級数 Σ α·q^(a² + b²) の q^p の係数が、ちょうど a_p。
// この級数は無限積 q·Π(1 − q^(4m))²(1 − q^(8m))² とも一致する。E は「虚数乗法」をもつ曲線（(x, y) → (−x, iy) という対称性がある）。
// ← → 素数 p（3〜199）　S 画像を保存
// ============================================

const PMAX12 = 200;                      // ★ 調べる素数の上限
let list12 = [], sel12 = 5, th12 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  th12 = primaryTheta12(PMAX12);
  for (let p = 3; p < PMAX12; p++) if (isPrimeNum(p)) list12.push({ p, pts: countPoints12(p), prim: primaryOf12(p) });
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function curvePoints12(p) {              // y² = x³ − x の解 (x, y) を全部（総当たり）
  let roots = []; for (let v = 0; v < p; v++) roots.push([]);
  for (let y = 0; y < p; y++) roots[(y * y) % p].push(y);
  let out = []; for (let x = 0; x < p; x++) for (let y of roots[fpMod(x * x * x - x, p)]) out.push([x, y]);
  return out;
}
function countPoints12(p) { return curvePoints12(p).length + 1; }    // 無限遠点を 1 個足す
function isPrimary12(a, b) { return fpMod(a, 2) === 1 && fpMod(b, 2) === 0 && fpMod(a + b, 4) === 1; }
function primaryOf12(p) {                // p = a² + b² の、そろえた a + bi（b > 0 のほう）。なければ null
  for (let a = -15; a <= 15; a++) for (let b = 1; b <= 15; b++) if (a * a + b * b === p && isPrimary12(a, b)) return [a, b];
  return null;
}
function primaryTheta12(nmax) {          // Σ_{そろえた α} α·q^(N(α)) の係数 [実部, 虚部]（BigInt）
  let re = [], im = [], m = Math.floor(Math.sqrt(nmax)); for (let n = 0; n <= nmax; n++) { re.push(0n); im.push(0n); }
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { let n = a * a + b * b; if (n >= 1 && n <= nmax && isPrimary12(a, b)) { re[n] += BigInt(a); im[n] += BigInt(b); } }
  return [re, im];
}
function etaProduct12(nmax) {            // q·Π_{m ≥ 1} (1 − q^(4m))²·(1 − q^(8m))² の係数（BigInt）
  let c = []; for (let n = 0; n <= nmax; n++) c.push(0n); c[1] = 1n;
  for (let st of [4, 8]) for (let m = st; m <= nmax; m += st) for (let rep = 0; rep < 2; rep++) for (let k = nmax; k >= m; k--) c[k] -= c[k - m];
  return c;
}

function draw() {
  paperBg();
  let e = list12[sel12], p = e.p, ap = p + 1 - e.pts;
  hudTitle('楕円曲線 y² = x³ − x の点の数とテータ', '← → 素数 p（3〜199）　S 保存', '【古典】a_p = p + 1 − (点の数) は、ガウス整数で作ったテータ級数の係数に一致する（虚数乗法をもつ曲線）');
  let sz = Math.min(400, height - 330), x0 = 50, y0 = 124, cell = sz / p;
  panelBox(x0, y0, sz, sz); noStroke(); fill(...MAGC);
  for (let q of curvePoints12(p)) { if (cell >= 6) circle(x0 + (q[0] + 0.5) * cell, y0 + sz - (q[1] + 0.5) * cell, Math.min(14, cell * 0.7)); else rect(x0 + q[0] * cell, y0 + sz - (q[1] + 1) * cell, Math.max(2, cell), Math.max(2, cell)); }
  note('F_' + p + ' の中の解 (x, y)：' + (e.pts - 1) + ' 個 + 無限遠点 1 個 = ' + e.pts + ' 点', x0, y0 + sz + 20, INK, 13);
  let rx = x0 + sz + 50, y = 136;
  note('p = ' + p + '（p ≡ ' + (p % 4) + ' mod 4）　　点の数 = ' + e.pts + '　　a_p = p + 1 − ' + e.pts + ' = ' + ap, rx, y, INK, 17);
  if (e.prim) {
    note('p = a² + b² = (' + e.prim[0] + ')² + ' + e.prim[1] + '²　　そろえたガウス整数 α = ' + e.prim[0] + ' ± ' + e.prim[1] + 'i　（a 奇数、b 偶数、a + b ≡ 1 mod 4）', rx, y + 30, MAGC, 14);
    note('テータ級数の q^' + p + ' の係数 = α + (α の共役) = 2a = ' + th12[0][p] + '　→　a_p と一致', rx, y + 54, SEAC, 15);
  } else {
    note('p ≡ 3 (mod 4) は 2 つの平方の和で書けない（93 の 03）→ ノルムが p のガウス整数がない', rx, y + 30, MAGC, 14);
    note('テータ級数の q^' + p + ' の係数 = 0　→　a_p = 0、点の数はちょうど p + 1', rx, y + 54, SEAC, 15);
  }
  // a_p のグラフ
  let gx = rx, gy = y + 90, gw = width - rx - 40, gh = Math.min(250, height - gy - 190), mid = gy + gh / 2, sc = (gh / 2 - 8) / (2 * Math.sqrt(PMAX12));
  panelBox(gx, gy, gw, gh); stroke(...LINEC); line(gx, mid, gx + gw, mid);
  stroke(...DIMC); strokeWeight(1); noFill();
  for (let sg of [1, -1]) { beginShape(); for (let v = 2; v <= PMAX12; v += 4) vertex(gx + (gw * v) / PMAX12, mid - sg * 2 * Math.sqrt(v) * sc); endShape(); }
  for (let k = 0; k < list12.length; k++) {
    let q = list12[k], a = q.p + 1 - q.pts, px = gx + (gw * q.p) / PMAX12;
    stroke(...(k === sel12 ? MAGC : q.p % 4 === 1 ? SEAC : DIMC)); strokeWeight(k === sel12 ? 4 : 2); line(px, mid, px, mid - a * sc); if (a === 0) point(px, mid);
  }
  note('a_p（縦）と p（横）。緑 = p ≡ 1 (mod 4)、灰色の点 = p ≡ 3（a_p = 0）。曲線は ±2√p（ハッセの限界）', gx + 8, gy + gh - 8, DIMC, 12);
  let ty = gy + gh + 30;
  note('テータ級数 Σ α·q^(N(α)) = q − 2q⁵ − 3q⁹ + 6q¹³ + 2q¹⁷ − …　=　q·Π (1 − q^(4m))²·(1 − q^(8m))²　（係数が n ≤ 200 で一致：自己テスト）', 50, Math.max(ty, y0 + sz + 50), INK, 13);
  note('|a_p| ≤ 2√p は、a_p = 2a と a² ≤ a² + b² = p からすぐに分かる。この曲線では「有限体上の曲線のリーマン予想」（92）が、テータ級数の係数の大きさの話になる。', 50, Math.max(ty, y0 + sz + 50) + 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) sel12 = Math.min(list12.length - 1, sel12 + 1);
  else if (key === LEFT_ARROW) sel12 = Math.max(0, sel12 - 1);
  else if (key === 's' || key === 'S') saveCanvas('cm_curve_and_theta', 'png');
  return false;
}

// やってみよう
// 1. p = 5：解は 7 個、無限遠点を足して 8 点。a_5 = 6 − 8 = −2。5 = (−1)² + 2² なので 2a = −2。手で確かめよう。
// 2. p = 7, 11, 19, …（p ≡ 3 mod 4）では、点の数がいつも p + 1。左の図で、x → −x の対称性を探そう。
// 3. p = 13 = 3² + 2²。a = 3 か −3 か？ 「a + b ≡ 1 (mod 4)」で決まる。a_13 はいくつ？
// 4. グラフで a_p が ±2√p の曲線にいちばん近づくのはどの p？ そのとき b は小さい？ 大きい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let bad = 0, bad3 = 0, n1 = 0, n3 = 0;
  for (let e of list12) {
    let ap = e.p + 1 - e.pts;
    if (BigInt(ap) !== th12[0][e.p] || th12[1][e.p] !== 0n) bad++;
    if (e.p % 4 === 3) { n3++; if (ap !== 0 || e.prim !== null) bad3++; } else { n1++; if (e.prim === null || ap !== 2 * e.prim[0]) bad++; }
  }
  check('3 ≤ p < 200 の素数 ' + list12.length + ' 個すべてで、総当たりで数えた a_p = テータ級数の q^p の係数', bad === 0 && list12.length === 45);
  check('p ≡ 3 (mod 4) の ' + n3 + ' 個では a_p = 0、p ≡ 1 (mod 4) の ' + n1 + ' 個では a_p = 2a（a + bi は a 奇数・b 偶数・a + b ≡ 1 mod 4）', bad3 === 0 && n1 + n3 === 45 && n1 === 21);
  let eta = etaProduct12(PMAX12), eb = 0; for (let n = 0; n <= PMAX12; n++) if (eta[n] !== th12[0][n] || th12[1][n] !== 0n) eb++;
  check('テータ級数の係数 = 無限積 q·Π(1 − q^(4m))²(1 − q^(8m))² の係数（n ≤ 200、BigInt でぴったり）', eb === 0 && eta[5] === -2n && eta[9] === -3n && eta[13] === 6n);
  check('p = 5：解は 7 個（+ 無限遠点で 8 点）、a_5 = −2、そろえた α = −1 + 2i', curvePoints12(5).length === 7 && primaryOf12(5)[0] === -1 && primaryOf12(5)[1] === 2);
  let hasse = true; for (let e of list12) if (Math.pow(e.p + 1 - e.pts, 2) > 4 * e.p) hasse = false;
  check('ハッセの限界 a_p² ≤ 4p（45 個すべて）', hasse);
  let mult = true; for (let m = 1; m <= 14; m++) for (let n = 1; m * n <= 200; n++) if (gcdInt(m, n) === 1 && th12[0][m] * th12[0][n] !== th12[0][m * n]) mult = false;
  check('係数は乗法的：互いに素な m, n で c(mn) = c(m)·c(n)（mn ≤ 200、m ≤ 14）', mult);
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
// ---- 有限体 F_p の計算（p は奇素数。数は 0〜p−1 の整数で表す）
function fpMod(a, p) { return ((a % p) + p) % p; }
function fpPow(a, e, p) { let r = 1; a = fpMod(a, p); while (e > 0) { if (e & 1) r = (r * a) % p; a = (a * a) % p; e >>= 1; } return r; }
function fpInv(a, p) { return fpPow(a, p - 2, p); }                 // 逆数（フェルマーの小定理：a^(p−2)）
function legendreSym(a, p) { a = fpMod(a, p); if (a === 0) return 0; return fpPow(a, (p - 1) / 2, p) === 1 ? 1 : -1; }   // ルジャンドル記号：a が平方なら 1、ちがえば −1
function nonSquareOf(p) { for (let e = 2; e < p; e++) if (legendreSym(e, p) === -1) return e; return -1; }   // いちばん小さい「平方でない数」
function isPrimeNum(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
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
