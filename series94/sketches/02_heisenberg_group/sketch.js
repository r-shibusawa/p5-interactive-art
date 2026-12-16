// ============================================
// 02 ハイゼンベルク群 【古典】
// X（ずらす）と Z（波をかける）と定数 ω を好きなだけ掛け合わせると、ω^c·X^a·Z^b の形の p³ 個の作用素になる。これがハイゼンベルク群。
// 掛け算の規則：(X^a Z^b)·(X^a' Z^b') = ω^(b·a')·X^(a+a') Z^(b+b')。順番を変えると ω^(a'·b − a·b') だけずれる。
// 全部と交換するのは定数 ω^c だけ（中心）。p × p の「位相空間」の点 (a, b) が、作用素 X^a Z^b に対応する。
// クリック 点を選ぶ（A）　Shift + クリック 2 つ目の点（B）　← → 素数 p　S 画像を保存
// ============================================

let pIdx02 = 1;                          // ★ 最初の素数（1 → p = 5）
let ptA02 = [1, 2], ptB02 = [2, 1];      // ★ 選んだ 2 つの点 (a, b)
let fn02 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  reset02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset02() { let p = PRIME_LIST[pIdx02], re = new Float64Array(p), im = new Float64Array(p); for (let x = 0; x < p; x++) { let d = Math.min(x, p - x); re[x] = Math.exp(-(d * d) / (p * 0.3)); } fn02 = [re, im]; ptA02 = [ptA02[0] % p, ptA02[1] % p]; ptB02 = [ptB02[0] % p, ptB02[1] % p]; }
function heisMul(u, v, p) { return [fpMod(u[0] + v[0], p), fpMod(u[1] + v[1], p), fpMod(u[2] + v[2] + u[1] * v[0], p)]; }   // (a, b, c) = ω^c·X^a·Z^b どうしの掛け算
function heisOp(u, p) { return cxmScale(opHeis(u[0], u[1], p), psiRe(u[2], p), psiIm(u[2], p)); }
function sympl02(u, v, p) { return fpMod(v[0] * u[1] - u[0] * v[1], p); }   // 2 点が作る「面積」a'·b − a·b'（mod p）
function geom02() { let p = PRIME_LIST[pIdx02], cell = Math.min(64, (height - 330) / p, 400 / p); return { p, cell, x0: 60, y0: 130 }; }

function draw() {
  paperBg();
  let g = geom02(), p = g.p, cell = g.cell;
  hudTitle('ハイゼンベルク群：ω^c·X^a·Z^b の p³ 個', 'クリック 点 A を選ぶ　Shift + クリック 点 B　← → 素数 p　S 保存', '【古典】位相空間の点 (a, b) ↔ 作用素 X^a Z^b。交換のずれは 2 点が作る「面積」で決まる');
  // 位相空間
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {
    let x = g.x0 + a * cell, y = g.y0 + (p - 1 - b) * cell, isA = a === ptA02[0] && b === ptA02[1], isB = a === ptB02[0] && b === ptB02[1];
    stroke(...LINEC); strokeWeight(1); fill(...(isA ? MAGC : isB ? SEAC : PANEL)); rect(x, y, cell, cell);
    if (isA || isB) noteC(isA && isB ? 'A=B' : isA ? 'A' : 'B', x + cell / 2, y + cell / 2, [255, 255, 255], Math.min(15, cell * 0.5));
  }
  noteC('a（ずらす量）→', g.x0 + (p * cell) / 2, g.y0 + p * cell + 14, DIMC, 12);
  push(); translate(g.x0 - 14, g.y0 + (p * cell) / 2); rotate(-Math.PI / 2); noteC('b（波の数）→', 0, 0, DIMC, 12); pop();
  note('p = ' + p + '：点は p² = ' + p * p + ' 個、定数 ω^c は ' + p + ' 個', g.x0, g.y0 + p * cell + 44, INK, 13);
  note('→ 群の元は p³ = ' + p * p * p + ' 個', g.x0, g.y0 + p * cell + 64, INK, 13);
  // 右：作用素と関数
  let rx = g.x0 + p * cell + 70, rw = width - rx - 30, uA = [ptA02[0], ptA02[1], 0], uB = [ptB02[0], ptB02[1], 0];
  let ab = heisMul(uA, uB, p), ba = heisMul(uB, uA, p), w = sympl02(uA, uB, p);
  note('A = X^' + uA[0] + ' Z^' + uA[1] + '　　B = X^' + uB[0] + ' Z^' + uB[1], rx, 124, INK, 16);
  let fA = cxmApply(heisOp(uA, p), fn02[0], fn02[1]), fAB = cxmApply(heisOp(ab, p), fn02[0], fn02[1]), fBA = cxmApply(heisOp(ba, p), fn02[0], fn02[1]);
  let rows = [['f', fn02, INK], ['A f', fA, MAGC], ['A B f', fAB, INK], ['B A f', fBA, INK]], rmax = Math.min(20, rw / p / 2.4), ry = 170;
  for (let k = 0; k < rows.length; k++) { note(rows[k][0], rx, ry + k * 78 + 5, rows[k][2], 15); drawFnDiscs(rows[k][1][0], rows[k][1][1], rx + 70, ry + k * 78, Math.min(rw - 80, p * 60), rmax, 1); }
  let ty = ry + 4 * 78 + 6;
  note('A·B = ω^' + ab[2] + '·X^' + ab[0] + ' Z^' + ab[1] + '　　　B·A = ω^' + ba[2] + '·X^' + ba[0] + ' Z^' + ba[1], rx, ty, INK, 15);
  note('A·B = ω^' + w + '·B·A　　（' + w + ' = a′·b − a·b′ = ' + uB[0] + '·' + uA[1] + ' − ' + uA[0] + '·' + uB[1] + ' を ' + p + ' で割った余り）', rx, ty + 26, MAGC, 15);
  note(w === 0 ? '面積が 0 → この 2 つは交換する（A B f と B A f は同じ）' : '面積が 0 でない → 交換しない。A B f と B A f は針が ' + fmtN((360 * w) / p, 1) + '° ずれる', rx, ty + 50, DIMC, 13);
  note('全部の作用素と交換するのは、点 (0, 0) の上にある定数 ω^c だけ（中心）。位相空間はそれを忘れた「影」', rx, ty + 72, DIMC, 13);
  phaseWheel(g.x0 + 40, g.y0 + p * cell + 124, 24);
  drawSelfTest();
}
function mousePressed() {
  let g = geom02(), a = Math.floor((mouseX - g.x0) / g.cell), b = g.p - 1 - Math.floor((mouseY - g.y0) / g.cell);
  if (a < 0 || a >= g.p || b < 0 || b >= g.p) return;
  if (keyIsDown(SHIFT)) ptB02 = [a, b]; else ptA02 = [a, b];
}
function keyPressed() {
  if (key === RIGHT_ARROW) { pIdx02 = Math.min(5, pIdx02 + 1); reset02(); }
  else if (key === LEFT_ARROW) { pIdx02 = Math.max(0, pIdx02 - 1); reset02(); }
  else if (key === 's' || key === 'S') saveCanvas('heisenberg_group', 'png');
}

// やってみよう
// 1. A を (1, 0) にすると「ずらすだけ」、(0, 1) にすると「波をかけるだけ」。(1, 1) は？
// 2. A B f と B A f が同じになる B を探そう。A と原点を通る直線の上の点は全部そうなる（面積 0）。
// 3. A = (1, 2)、B = (2, 4)（p = 5）は交換する？ 面積を計算してから確かめよう。
// 4. 群の元は p³ 個。p = 3 なら 27 個。そのうち中心は何個？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5]) {
    let ok = true, cnt = 0;
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let a2 = 0; a2 < p; a2++) for (let b2 = 0; b2 < p; b2++) {
      let u = [a, b, 0], v = [a2, b2, 0], w = heisMul(u, v, p); cnt++;
      if (cxmDiff(cxmMul(heisOp(u, p), heisOp(v, p)), heisOp(w, p)) > 1e-9) ok = false;
    }
    check('p = ' + p + '：掛け算の規則 (X^a Z^b)(X^a′ Z^b′) = ω^(b·a′)·X^(a+a′) Z^(b+b′)（' + cnt + ' 組すべて、行列で）', ok && cnt === p * p * p * p);
    let rows = []; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { let m = opHeis(a, b, p); rows.push([m.re, m.im]); }
    check('p = ' + p + '：p² 個の X^a Z^b は 1 次独立（並べた行列の階数 = ' + cxRankOf(rows, p * p) + ' = p²）', cxRankOf(rows, p * p) === p * p);
    let centre = 0, total = 0;
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) for (let c = 0; c < p; c++) {
      total++; let u = [a, b, c], all = true;
      for (let v of [[1, 0, 0], [0, 1, 0]]) { let l = heisMul(u, v, p), r = heisMul(v, u, p); if (l[0] !== r[0] || l[1] !== r[1] || l[2] !== r[2]) all = false; }
      if (all) centre++;
    }
    check('p = ' + p + '：元は p³ = ' + total + ' 個、X とも Z とも交換するのは ω^c の ' + centre + ' 個だけ', total === p * p * p && centre === p);
  }
  let p = 7, ok = true;
  for (let k = 0; k < 40; k++) { seedRng(100 + k); let u = [rndInt(p), rndInt(p), rndInt(p)], v = [rndInt(p), rndInt(p), rndInt(p)], l = heisMul(u, v, p), r = heisMul(v, u, p); if (fpMod(l[2] - r[2], p) !== sympl02(u, v, p) || l[0] !== r[0] || l[1] !== r[1]) ok = false; }
  check('p = 7：A·B と B·A のずれは ω^(a′·b − a·b′)（種つきの 40 組）', ok);
  let u = [1, 2, 3], v = [2, 2, 1], w = [3, 1, 4];
  let l = heisMul(heisMul(u, v, 5), w, 5), r = heisMul(u, heisMul(v, w, 5), 5);
  check('結合法則 (uv)w = u(vw) の例（p = 5）', l[0] === r[0] && l[1] === r[1] && l[2] === r[2]);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
