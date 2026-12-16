// ============================================
// 07 符号の問題 【古典】
// 03 で見たように、つなぐ作用素 ω(g) は「定数倍を除いて」しか決まらない。定数を素直に選ぶ（ここでは「1 行目の最初の 0 でない成分を
// 正の実数にする」）と、ω(g)·ω(h) = c(g, h)·ω(gh) の c(g, h) が 1 にならない組が出てくる。左の表がその c(g, h)。
// 実数の場合は c = ±1 がどうしても残り、SL₂(R) の 2 重被覆（メタプレクティック群）が必要になる（2 重被覆はシリーズ 57）。
// 有限体 F_p では、定数をうまく選び直すと c がすべて 1 になる（右の表）。その定数は ガウス和の向き γ と ルジャンドル記号 でできている。
// ← → 素数 p（3, 5, 7）　クリック 表のます (g, h) を選ぶ　S 画像を保存
// ============================================

let pIdx07 = 1;                          // ★ 最初の素数（1 → p = 5）
let st07 = null, pick07 = [3, 5];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  st07 = build07(PRIME_LIST[pIdx07], true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function strip07(m) {                    // 素直な正規化：1 行目の最初の 0 でない成分を正の実数に → {op, ph（もとの向き）, col}
  let k = 0; while (Math.hypot(m.re[k], m.im[k]) < 1e-9) k++;
  let a = Math.hypot(m.re[k], m.im[k]), ph = [m.re[k] / a, m.im[k] / a];
  return { op: cxmScale(m, ph[0], -ph[1]), ph, col: k };
}
function quarter07(re, im) { return Math.abs(re - 1) < 1e-6 && Math.abs(im) < 1e-6 ? 0 : Math.abs(re) < 1e-6 && Math.abs(im - 1) < 1e-6 ? 1 : Math.abs(re + 1) < 1e-6 && Math.abs(im) < 1e-6 ? 2 : Math.abs(re) < 1e-6 && Math.abs(im + 1) < 1e-6 ? 3 : -1; }   // 1, i, −1, −i → 0, 1, 2, 3
function cocycle07(gr, nv, i, j) {       // c(g_i, g_j)：(N_i·N_j) と N_k（k = g_i·g_j の番号）を、N_k の正規化した成分 1 つでくらべる
  let p = gr.p, k = slIndex(gr, slMul(gr.els[i], gr.els[j], p)), col = nv[k].col, a = nv[i].op, b = nv[j].op, sr = 0, si = 0;
  for (let q = 0; q < p; q++) { sr += a.re[q] * b.re[q * p + col] - a.im[q] * b.im[q * p + col]; si += a.re[q] * b.im[q * p + col] + a.im[q] * b.re[q * p + col]; }
  let d = nv[k].op.re[col];
  return quarter07(sr / d, si / d);
}
function predicted07(g, p) {             // 予想される定数：右上の成分 b が 0 なら (a/p)、0 でなければ (γ の共役)·(b/p)
  if (g[1] === 0) return [legendreSym(g[0], p), 0];
  let gm = gaussPhase(1, p), l = legendreSym(g[1], p); return [gm[0] * l, -gm[1] * l];
}
function build07(p, withImage) {
  let gr = slBuild(p, 1), n = gr.els.length, nv = gr.ops.map(strip07), counts = [0, 0, 0, 0], bad = 0, img = null;
  const cols = [[240, 232, 234], SEAC, MAGC, GOLDC];
  if (withImage) { img = createGraphics(n, n); img.pixelDensity(1); img.noStroke(); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let q = cocycle07(gr, nv, i, j); if (q < 0) bad++; else counts[q]++; if (img) { img.fill(...cols[Math.max(0, q)]); img.rect(j, i, 1, 1); } }
  return { p, gr, n, nv, counts, bad, img };
}

function draw() {
  paperBg();
  let s = st07, p = s.p, n = s.n, sz = Math.min(430, height - 330, (width - 140) / 2), x1 = 50, x2 = x1 + sz + 60, y0 = 128, gm = gaussPhase(1, p);
  hudTitle('符号の問題：ω(g)·ω(h) と ω(gh) のずれ', '← → 素数 p（3, 5, 7）　クリック 表のますを選ぶ　S 保存', '【古典】定数倍の決め方しだいで ±1（や ±i）のずれが残る。有限体では直せる。実数では直せない（2 重被覆）');
  note('素直な正規化での c(g, h)（' + n + ' × ' + n + ' 通り）', x1, y0 - 10, INK, 14);
  drawingContext.imageSmoothingEnabled = false; image(s.img, x1, y0, sz, sz); drawingContext.imageSmoothingEnabled = true;
  noFill(); stroke(...LINEC); rect(x1, y0, sz, sz);
  note('定数を選び直したあとの c(g, h)', x2, y0 - 10, INK, 14);
  noStroke(); fill(240, 232, 234); rect(x2, y0, sz, sz); noFill(); stroke(...LINEC); rect(x2, y0, sz, sz);
  noteC('すべて 1', x2 + sz / 2, y0 + sz / 2, DIMC, 18);
  let cs = sz / n, i = pick07[0] % n, j = pick07[1] % n;
  stroke(...INK); strokeWeight(2); noFill(); rect(x1 + j * cs - 1, y0 + i * cs - 1, Math.max(cs, 4) + 2, Math.max(cs, 4) + 2);
  const nm = ['1', 'i', '−1', '−i'], cols = [[240, 232, 234], SEAC, MAGC, GOLDC];
  let ly = y0 + sz + 26;
  for (let q = 0; q < 4; q++) { stroke(...LINEC); strokeWeight(1); fill(...cols[q]); rect(x1 + q * 150, ly - 13, 16, 16); note('c = ' + nm[q] + '：' + s.counts[q] + ' 組', x1 + q * 150 + 24, ly, INK, 13); }
  let g = s.gr.els[i], h = s.gr.els[j], k = slIndex(s.gr, slMul(g, h, p)), q = cocycle07(s.gr, s.nv, i, j), ty = ly + 34;
  const ms = (m) => '[[' + m[0] + ',' + m[1] + '],[' + m[2] + ',' + m[3] + ']]';
  note('選んだます：g = ' + ms(g) + '、h = ' + ms(h) + '、gh = ' + ms(s.gr.els[k]) + '　→　c(g, h) = ' + nm[q], x1, ty, MAGC, 14);
  let pg = s.nv[i].ph, ph = s.nv[j].ph, pk = s.nv[k].ph;
  note('直す定数（もとの作用素の向き）：g は ' + fmtCx(pg[0], pg[1], 0) + '、h は ' + fmtCx(ph[0], ph[1], 0) + '、gh は ' + fmtCx(pk[0], pk[1], 0) + '　→　(g の定数)·(h の定数) ÷ (gh の定数) がちょうど c を打ち消す', x1, ty + 24, INK, 13);
  note('定数の規則：右上の成分 b が 0 の g（下三角の形）は ルジャンドル記号 (a/p)。b ≠ 0 の g は (γ の共役)·(b/p)。　γ = ' + fmtCx(gm[0], gm[1], 0) + '（p = ' + p + ' のガウス和の向き、93 の 13）', x1, ty + 48, SEAC, 13);
  note(p % 4 === 1 ? 'p ≡ 1 (mod 4) では γ = ±1 なので、ずれは ±1 だけ。' : 'p ≡ 3 (mod 4) では γ = ±i なので、ずれに ±i も現れる。', x1, ty + 72, DIMC, 13);
  note(p === 3 ? 'p = 3 だけは直し方が 3 通りある（SL₂(F_3) には 1 次元の表現が 3 つあるため）。ここでは T を「位相をかけるだけ」に決めている。' : 'p ≥ 5 では、すべてを 1 にする定数の選び方はただ 1 通り。', x1, ty + 94, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let s = st07, sz = Math.min(430, height - 330, (width - 140) / 2), i = Math.floor(((mouseY - 128) / sz) * s.n), j = Math.floor(((mouseX - 50) / sz) * s.n);
  if (i >= 0 && i < s.n && j >= 0 && j < s.n) pick07 = [i, j];
}
function keyPressed() {
  if (key === RIGHT_ARROW) pIdx07 = Math.min(2, pIdx07 + 1);
  else if (key === LEFT_ARROW) pIdx07 = Math.max(0, pIdx07 - 1);
  else if (key === 's' || key === 'S') { saveCanvas('sign_problem', 'png'); return; }
  else return;
  if (st07.img) st07.img.remove();
  st07 = build07(PRIME_LIST[pIdx07], true);
}

// やってみよう
// 1. p = 5 の表で、マゼンタ（c = −1）のますをクリックしよう。g, h, gh の定数を掛け合わせると −1 になっている？
// 2. p = 3 と p = 7 では緑や金（±i）が出る。p = 5 では出ない。p を 4 で割った余りとの関係は？
// 3. 表の 1 行目（g = 単位行列）はすべて 1。なぜ？
// 4. 実数の場合は「どう選び直しても ±1 が残る」。そのとき、群のほうを 2 倍に大きくして（各 g に ± の 2 つの元）解決する。57 の四元数と回転の関係と同じ考え方。

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g3 = slBuild(3, 1), bad = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) if (cxmDiff(cxmMul(g3.ops[i], g3.ops[j]), g3.ops[slIndex(g3, slMul(g3.els[i], g3.els[j], 3))]) > 1e-9) bad++;
  check('p = 3：ω(g)·ω(h) = ω(gh)（24 × 24 = 576 組すべて、行列で、ずれ < 1e-9）', bad === 0 && g3.els.length === 24);
  let g5 = slBuild(5, 1), bad5 = 0; seedRng(94);
  for (let k = 0; k < 500; k++) { let i = rndInt(120), j = rndInt(120); if (cxmDiff(cxmMul(g5.ops[i], g5.ops[j]), g5.ops[slIndex(g5, slMul(g5.els[i], g5.els[j], 5))]) > 1e-9) bad5++; }
  check('p = 5：ω(g)·ω(h) = ω(gh)（種つきの 500 組、|SL₂(F_5)| = ' + g5.els.length + '）', bad5 === 0 && g5.els.length === 120);
  for (let p of [3, 5, 7]) {
    let s = build07(p, false), n = s.n, okc = p % 4 === 1 ? s.counts[1] === 0 && s.counts[3] === 0 && s.counts[2] > 0 : s.counts[1] > 0 && s.counts[3] > 0;
    check('p = ' + p + '：素直な正規化のずれ c(g, h) は 1, i, −1, −i のどれか（' + s.counts.join(', ') + ' 組）で、1 でないものがある', s.bad === 0 && s.counts[0] + s.counts[1] + s.counts[2] + s.counts[3] === n * n && okc && n === p * (p * p - 1));
    let pr = 0; for (let i = 0; i < n; i++) { let w = predicted07(s.gr.els[i], p); if (Math.abs(w[0] - s.nv[i].ph[0]) > 1e-9 || Math.abs(w[1] - s.nv[i].ph[1]) > 1e-9) pr++; }
    check('p = ' + p + '：直す定数は、b = 0 なら (a/p)、b ≠ 0 なら (γ の共役)·(b/p)（' + n + ' 個の元すべて）', pr === 0);
    let cl = slClasses(s.gr), refl = cxmNew(p); for (let x = 0; x < p; x++) refl.re[x * p + fpMod(-x, p)] = 1;
    let chi = clsOfOps(s.gr, cl, (i) => cxmTrace(s.gr.ops[i])), ev = clsOfOps(s.gr, cl, (i) => { let a = cxmTrace(s.gr.ops[i]), b = cxmTrace(cxmMul(s.gr.ops[i], refl)); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; });
    let od = [chi[0].map((v, k) => v - ev[0][k]), chi[1].map((v, k) => v - ev[1][k])];
    check('p = ' + p + '：ヴェイユ表現は偶関数（' + (p + 1) / 2 + ' 次元）と奇関数（' + (p - 1) / 2 + ' 次元）に分かれ、どちらも既約（指標の長さ² = 1）', near(ev[0][0], (p + 1) / 2, 1e-9) && near(od[0][0], (p - 1) / 2, 1e-9) && near(clsInner(ev, ev, cl.sizes)[0], 1, 1e-9) && near(clsInner(od, od, cl.sizes)[0], 1, 1e-9) && near(clsInner(ev, od, cl.sizes)[0], 0, 1e-9));
  }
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
