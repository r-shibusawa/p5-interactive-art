// ============================================
// 15 いちばん小さいユニタリの組 【古典】
// F_p に √ε（ε は平方でない数）を足した体 F_(p²) = { x + y√ε } を考える。ノルム N(x + y√ε) = x² − ε·y² が 1 の元の全体が U(1)（p + 1 個、巡回群）。
// U(1) は F_(p²)（F_p の 2 次元の空間）に掛け算で作用し、その行列は行列式 1 → SL₂(F_p) の中に入る。ヴェイユ表現を U(1) に制限して、指標で分解する。
// 左（いちばん小さい組 U(1) × U(1)）：F_p 上の関数の空間（p 次元）。2 つの U(1) は同じ掛け算で作用するので、指標 χ_j の相手は χ_j 自身。
// 　計算すると、p + 1 個の指標のうち p 個が 1 回ずつ現れ、位数 2 の指標 χ_((p+1)/2) だけが現れない（相手がいない指標が 1 つある）。
// 右（F_(p²) 上の関数の空間、p² 次元）：掛け算の U(1)（行）と、SL₂ の中の U(1)（列）で同時に分解した表。こちらは相手が群の一部でしかないので、
// 　1 対 1 にはならず、回数 0・1・2 が規則的に並ぶ（計算結果をそのまま表示）。
// ← → 素数 p（3, 5, 7, 11）　S 画像を保存
// ============================================

let pIdx15 = 2;                          // ★ 最初の素数（2 → p = 7）
let st15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  st15 = build15(PRIME_LIST[pIdx15]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function unitGroup15(p) {                // ノルム 1 の元 x + y√ε を、掛け算の行列 [[x, ε·y],[y, x]] で表す。生成元のべきの順に並べる
  let eps = nonSquareOf(p), all = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (fpMod(x * x - eps * y * y, p) === 1) all.push([x, fpMod(eps * y, p), y, x]);
  let n = all.length, gen = null;
  for (let g of all) { let o = 1, z = g; while (!(z[0] === 1 && z[2] === 0)) { z = slMul(z, g, p); o++; } if (o === n) { gen = g; break; } }
  let pows = [[1, 0, 0, 1]]; if (gen) for (let k = 1; k < n; k++) pows.push(slMul(pows[k - 1], gen, p));
  return { p, eps, n, pows, cyclic: gen !== null };
}
function build15(p) {
  let ug = unitGroup15(p), n = ug.n, g1 = slBuild(p, 1), g2 = slBuild(p, fpMod(-ug.eps, p)), idx = ug.pows.map((u) => slIndex(g1, u));
  let small = [], smallOk = true;        // 左：p 次元のヴェイユ表現を U(1) に制限 → 指標 χ_j（生成元 → e^(2πi j/n)）の回数
  for (let j = 0; j < n; j++) { let sr = 0, si = 0; for (let k = 0; k < n; k++) { let t = cxmTrace(g1.ops[idx[k]]), a = (-2 * Math.PI * j * k) / n; sr += t[0] * Math.cos(a) - t[1] * Math.sin(a); si += t[0] * Math.sin(a) + t[1] * Math.cos(a); } let m = Math.round(sr / n); if (Math.abs(sr / n - m) > 1e-7 || Math.abs(si / n) > 1e-7) smallOk = false; small.push(m); }
  let joint = [], table = [], tableOk = true, total = 0;   // 右：F_(p²) 上の関数（形式は N）で、SL₂ 側の u^k と掛け算の u^l を同時に
  for (let k = 0; k < n; k++) { joint.push([]); for (let l = 0; l < n; l++) joint[k].push(jointTrace(g1.ops[idx[k]], g2.ops[idx[k]], ug.pows[(n - l) % n], p)); }
  for (let j = 0; j < n; j++) { table.push([]); for (let m = 0; m < n; m++) {
    let sr = 0, si = 0; for (let k = 0; k < n; k++) for (let l = 0; l < n; l++) { let a = (-2 * Math.PI * (m * k + j * l)) / n, t = joint[k][l]; sr += t[0] * Math.cos(a) - t[1] * Math.sin(a); si += t[0] * Math.sin(a) + t[1] * Math.cos(a); }
    let v = Math.round(sr / (n * n)); if (Math.abs(sr / (n * n) - v) > 1e-7 || Math.abs(si / (n * n)) > 1e-7) tableOk = false; table[j].push(v); total += v;
  } }
  return { p, ug, n, small, smallOk, table, tableOk, total };
}

function draw() {
  paperBg();
  let s = st15, p = s.p, n = s.n;
  hudTitle('いちばん小さいユニタリの組：U(1) × U(1)', '← → 素数 p（3, 5, 7, 11）　S 保存', '【古典】ノルム 1 の元の群 U(1)（p + 1 個）の指標で、ヴェイユ表現を分解する');
  note('p = ' + p + '　F_(p²) = F_p(√' + s.ug.eps + ')　|U(1)| = p + 1 = ' + n + '　生成元 u = ' + s.ug.pows[1][0] + ' + ' + s.ug.pows[1][2] + '√' + s.ug.eps + '　指標 χ_j(u) = e^(2πi j/' + n + ')', 30, 112, INK, 14);
  // 左：指標どうしを線で結ぶ
  let xa = 90, xb = 330, top = 176, hh = height - top - 150, yy = (j) => top + ((j + 0.5) * hh) / n, sum = 0;
  note('p 次元の空間（U(1) × U(1)）', xa - 40, top - 26, INK, 14);
  for (let j = 0; j < n; j++) {
    let on = s.small[j] > 0; sum += s.small[j];
    if (on) { stroke(...SEAC); strokeWeight(2.5); line(xa + 13, yy(j), xb - 13, yy(j)); }
    for (let x of [xa, xb]) { stroke(...INK); strokeWeight(1.5); fill(...(on ? SEAC : MAGC)); circle(x, yy(j), Math.min(26, hh / n - 4)); }
    noStroke(); fill(...INK); textSize(13); textAlign(RIGHT, CENTER); text('χ_' + j, xa - 20, yy(j)); textAlign(LEFT, CENTER); text(on ? 'χ_' + j : '相手なし', xb + 20, yy(j));
  }
  note('現れる指標 ' + sum + ' 個（= p）。現れないのは χ_' + s.small.indexOf(0) + '（位数 2 の指標）だけ', xa - 40, top + hh + 22, MAGC, 13);
  // 右：表
  let tx = Math.max(520, width * 0.44), cs = Math.min(42, (height - top - 170) / n, (width - tx - 80) / n);
  note('p² 次元の空間：行 = 掛け算の U(1) の指標 χ_j、列 = SL₂ の中の U(1) の指標 χ_m', tx - 30, top - 26, INK, 14);
  for (let j = 0; j < n; j++) {
    noteC('' + j, tx - 14, top + (j + 0.5) * cs, DIMC, 11); noteC('' + j, tx + (j + 0.5) * cs, top - 10, DIMC, 11);
    for (let m = 0; m < n; m++) { let v = s.table[j][m]; stroke(...LINEC); strokeWeight(1); fill(...(v === 0 ? PANEL : v === 1 ? [190, 226, 218] : SEAC)); rect(tx + m * cs, top + j * cs, cs, cs); if (cs >= 20) noteC(v === 0 ? '·' : '' + v, tx + (m + 0.5) * cs, top + (j + 0.5) * cs, v === 2 ? [255, 255, 255] : v ? INK : DIMC, 13); }
  }
  let ty = top + n * cs + 24;
  note('回数の合計 = ' + s.total + ' = p²。j + m が奇数のますは 0。対角線 m = j と m = −j は 1、右下がりのまん中 (' + n / 2 + ', ' + n / 2 + ') は 0', tx - 30, ty, SEAC, 13);
  note('右の表は 1 対 1 ではない：SL₂ 全体なら 09 のように組になるが、その一部の U(1) だけで見ると 1 つの表現がいくつもの指標に分かれるため。', 30, height - 62, DIMC, 13);
  note('左が本当の「双対対」U(1) × U(1)。相手のいない指標がちょうど 1 つある、というのがこの小さな模型で見えるテータ対応の特徴。', 30, height - 40, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) pIdx15 = Math.min(3, pIdx15 + 1);
  else if (key === LEFT_ARROW) pIdx15 = Math.max(0, pIdx15 - 1);
  else if (key === 's' || key === 'S') { saveCanvas('unitary_pair', 'png'); return; }
  else return;
  st15 = build15(PRIME_LIST[pIdx15]);
}

// やってみよう
// 1. p = 3：U(1) は 4 個。x² − 2y² = 1 をみたす (x, y) を F_3 の中で全部探そう（ヘッダーの ε は 2）。
// 2. 左の図で、相手のいない指標は p を変えても「まん中の番号 (p + 1)/2」。その指標は生成元 u を −1 にうつす。
// 3. 右の表の 0 行目（自明な指標）と、まん中の行をくらべよう。どちらも 0・2 が多いが、対角線だけちがう。
// 4. 右の表は対称（行と列を入れかえても同じ）。2 つの U(1) の役割が入れかえられることを表している。

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let bad = 0; for (let p of PRIME_LIST) { let ug = unitGroup15(p); if (ug.n !== p + 1 || !ug.cyclic) bad++; for (let u of ug.pows) if (fpMod(u[0] * u[3] - u[1] * u[2], p) !== 1) bad++; }
  check('ノルム 1 の元は p + 1 個で巡回群、掛け算の行列は行列式 1（p = 3〜23 の 8 個、数え上げ）', bad === 0);
  for (let p of [3, 5, 7, 11]) {
    let s = build15(p), n = s.n, sum = 0, zeros = [], sym = true, rows = true, par = true;
    s.small.forEach((m, j) => { sum += m; if (m === 0) zeros.push(j); if (m !== 0 && m !== 1) sum = -999; });
    check('p = ' + p + '：p 次元の空間では、指標は 0 回か 1 回。合計 ' + sum + ' = p で、現れないのは χ_' + zeros.join(',') + '（= χ_((p+1)/2)）だけ', s.smallOk && sum === p && zeros.length === 1 && zeros[0] === (p + 1) / 2);
    for (let j = 0; j < n; j++) { let rs = 0; for (let m = 0; m < n; m++) { rs += s.table[j][m]; if (s.table[j][m] !== s.table[m][j]) sym = false; if ((j + m) % 2 === 1 && s.table[j][m] !== 0) par = false; if (s.table[j][m] < 0) par = false; } if (rs !== (j === 0 ? p : p - 1)) rows = false; }
    check('p = ' + p + '：p² 次元の表は 0 以上の整数で、合計 ' + s.total + ' = p²、行の和は p（j = 0）か p − 1、対称、j + m が奇数なら 0', s.tableOk && s.total === p * p && rows && sym && par);
  }
  let s7 = build15(7);
  check('p = 7：表の対角線は 1, 1, 1, 1, 0, 1, 1, 1（まん中だけ 0）、(0, 2) のますは 2', s7.table.map((r, j) => r[j]).join() === '1,1,1,1,0,1,1,1' && s7.table[0][2] === 2);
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
