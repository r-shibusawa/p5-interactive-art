// ============================================
// 09 二次形式と類数 ─ 【古典】 ax² + bxy + cy² の形の式（二次形式）を、判別式 D = b² − 4ac ごとに整理する。
// 変数を x → x + y のように取りかえても「表す数の集まり」は変わらないので、取りかえで移り合う形は同じ仲間（類）と見る。
// どの類にも「簡約された形」（−a < b ≤ a ≤ c、a = c なら b ≥ 0）がちょうど 1 つある。その個数 h(D) が類数。D = −23 では 3 つ。
// 右の表は、それぞれの形が表す数（n = ax² + bxy + cy² となる整数 x, y がある n）。左は、形を上半平面の点 (−b + √D)/(2a) で表した図
// ← → 判別式 D　1 D = −23　2 D = −4　3 D = −20　4 D = −163　S 画像を保存
// ============================================

const NGRID09 = 200;                     // ★ 表に並べる n の上限
let dAt09 = -23;                         // ★ 最初の判別式
let forms09 = [], reps09 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild09();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function validDisc(D) { let r = ((D % 4) + 4) % 4; return D < 0 && (r === 0 || r === 1); }
function nextDisc(D, dir) { for (let k = 0; k < 8; k++) { D += dir; if (D > -3) return -3; if (D < -400) return -400; if (validDisc(D)) return D; } return D; }
function rebuild09() { forms09 = reducedForms(dAt09); reps09 = forms09.map((f) => repCounts(f, NGRID09)); }
function formPoint(f, D) { return [-f[1] / (2 * f[0]), Math.sqrt(-D) / (2 * f[0])]; }   // 形 → 上半平面の点 τ = (−b + √D)/(2a)
function classColor(i, n) { return n <= 3 ? [GOLD, AQUA, ROSE][i] : phaseRGB(0.9 + i * 6.283 / n, 1); }
function colorIndex(fs) {                // (a, b, c) と (a, −b, c) は同じ数を表すので、同じ色にする → [色の番号…, 色の数]
  let idx = [], n = 0;
  fs.forEach((f, i) => { let j = fs.findIndex((g) => g[0] === f[0] && g[1] === -f[1] && g[2] === f[2]); if (j >= 0 && j < i) idx.push(idx[j]); else idx.push(n++); });
  return [idx, n];
}

function draw() {
  nightBg();
  hudTitle('二次形式と類数：判別式 D の簡約された形を全部挙げる', '← → 判別式 D　1 D = −23　2 D = −4　3 D = −20　4 D = −163　S 画像を保存');
  let [cidx, ncol] = colorIndex(forms09), h = forms09.length;
  note('D = ' + String(dAt09).replace('-', '−'), 30, 126, INK, 30); note('類数 h(D) = ' + h, 210, 126, GOLD, 26);
  // 左上：形のリスト
  panelBox(30, 146, 400, 250);
  forms09.slice(0, 9).forEach((f, i) => {
    let y = 174 + i * 25, c = classColor(cidx[i], ncol);
    noStroke(); fill(...c); rect(46, y - 12, 14, 14, 3); note(formStr(f), 70, y, INK, 15); note('(a, b, c) = (' + f.join(', ').replace(/-/g, '−') + ')', 250, y, DIMC, 13);
  });
  if (h > 9) note('… ほか ' + (h - 9) + ' 個', 70, 174 + 9 * 25 - 4, DIMC, 13);
  // 左下：上半平面の基本領域と、形の点
  let gx = 230, gy = 700, sc = Math.min(120, 280 / Math.max(1.2, Math.sqrt(-dAt09) / 2 + 0.2));
  noFill(); stroke(...LINEC); strokeWeight(1); line(40, gy, 420, gy);
  stroke(GOLD[0], GOLD[1], GOLD[2], 160); strokeWeight(1.5); line(gx - sc / 2, gy - sc * Math.sqrt(3) / 2, gx - sc / 2, 420); line(gx + sc / 2, gy - sc * Math.sqrt(3) / 2, gx + sc / 2, 420); arc(gx, gy, 2 * sc, 2 * sc, -2 * Math.PI / 3, -Math.PI / 3);
  forms09.forEach((f, i) => { let p = formPoint(f, dAt09), c = classColor(cidx[i], ncol), y = gy - p[1] * sc; if (y > 410) { noStroke(); fill(...c); circle(gx + p[0] * sc, y, 12); } });
  note('簡約された形 = 点 (−b + √D)/(2a) が金色の領域（|x| ≤ 1/2, |τ| ≥ 1）の中', 40, gy + 40, DIMC, 12);
  noteC('−1/2', gx - sc / 2, gy + 12, DIMC, 11); noteC('0', gx, gy + 12, DIMC, 11); noteC('1/2', gx + sc / 2, gy + 12, DIMC, 11);
  // 右：表す数の表
  let x0 = 470, cols = 20, cw = (width - x0 - 30) / cols, chh = 46, y0 = 150;
  note('n = 1…' + NGRID09 + '：その n を表す形の色を塗る（どの形でも表せない n は暗いまま）。素数は太字のわく', x0, 134, INK, 14);
  for (let n = 1; n <= NGRID09; n++) {
    let x = x0 + ((n - 1) % cols) * cw, y = y0 + Math.floor((n - 1) / cols) * chh, seen = [];
    for (let i = 0; i < h; i++) if (reps09[i][n] > 0 && !seen.includes(cidx[i])) seen.push(cidx[i]);
    noStroke(); fill(...PANEL); rect(x + 1, y + 1, cw - 2, chh - 2, 3);
    seen.forEach((ci, k) => { let c = classColor(ci, ncol); fill(c[0], c[1], c[2], 215); rect(x + 1 + k * (cw - 2) / seen.length, y + 1, (cw - 2) / seen.length, chh - 2, 2); });
    if (isPrimeN(n)) { noFill(); stroke(...INK); strokeWeight(1.5); rect(x + 1, y + 1, cw - 2, chh - 2, 3); }
    noteC(String(n), x + cw / 2, y + chh / 2, seen.length ? NIGHT : DIMC, 13);
  }
  let yb = y0 + 10 * chh + 24;
  note(ncol < h ? '(a, b, c) と (a, −b, c) は y → −y の取りかえで移るので、同じ数を表す（同じ色）。だから色は ' + ncol + ' 色' : '色は ' + ncol + ' 色', x0, yb, DIMC, 13);
  note('【古典】h(D) = 1 なら 03 のように「余りで決まる」。h(D) > 1 だと、どの形が表すかは余りだけでは決まらないことがある', x0, yb + 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) dAt09 = nextDisc(dAt09, -1); else if (key === LEFT_ARROW) dAt09 = nextDisc(dAt09, 1);
  else if (key === '1') dAt09 = -23; else if (key === '2') dAt09 = -4; else if (key === '3') dAt09 = -20; else if (key === '4') dAt09 = -163;
  else if (key === 's' || key === 'S') saveCanvas('binary_forms', 'png');
  rebuild09();
  return false;
}

// やってみよう
// 1. D = −23：x² + xy + 6y²、2x² + xy + 3y²、2x² − xy + 3y² の 3 つ。素数 2, 3, 13 は金色ではなく水色。59 は？
// 2. 2 で D = −4（x² + y² だけ）、4 で D = −163（x² + xy + 41y² だけ）。類数 1 の D は −163 が最後（これより先にはない）
// 3. D = −20 は x² + 5y² と 2x² + 2xy + 3y²。03 の形 6 で灰色だった素数 3, 7, 23 は、もう 1 つの形のほうで表される
// 4. → で D を進めて、類数が大きい D を探そう。D = −71 は 7、D = −199 は 9。左下の図の点の数が類数

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hs = [[-23, 3], [-4, 1], [-20, 2], [-163, 1], [-3, 1], [-15, 2], [-47, 5], [-71, 7], [-199, 9]];
  check('類数：h(−23) = 3、h(−4) = 1、h(−20) = 2、h(−163) = 1', hs.slice(0, 4).every(([D, h]) => reducedForms(D).length === h));
  check('類数：h(−3) = 1、h(−15) = 2、h(−47) = 5、h(−71) = 7、h(−199) = 9', hs.slice(4).every(([D, h]) => reducedForms(D).length === h));
  check('D = −23 の簡約された形は (1, 1, 6), (2, −1, 3), (2, 1, 3)', JSON.stringify(reducedForms(-23)) === '[[1,1,6],[2,-1,3],[2,1,3]]');
  let okR = true, cnt = 0; for (let D = -3; D >= -200; D--) if (validDisc(D)) for (let f of reducedForms(D)) { cnt++; let [a, b, c] = f, p = formPoint(f, D); if (b * b - 4 * a * c !== D || !(-a < b && b <= a && a <= c) || (a === c && b < 0) || gcdN(gcdN(a, b), c) !== 1 || Math.abs(p[0]) > 0.5 + 1e-12 || p[0] * p[0] + p[1] * p[1] < 1 - 1e-12) okR = false; }
  check('D = −3…−200 の簡約された形 ' + cnt + ' 個：判別式が D、不等式をみたす、点が領域 |x| ≤ 1/2, |τ| ≥ 1 の中', okR && cnt > 300);
  let r1 = repCounts([2, 1, 3], 200), r2 = repCounts([2, -1, 3], 200), r3 = repCounts([1, 1, 6], 200), r4 = repCounts([1, 3, 8], 200);
  check('(2, 1, 3) と (2, −1, 3) は同じ数を同じ回数だけ表す（n ≤ 200）。x → x + y で移る (1, 1, 6) と (1, 3, 8) も同じ', r1.every((v, n) => v === r2[n]) && r3.every((v, n) => v === r4[n]) && r1[2] === 2 && r3[2] === 0);
  let okP = true; for (let p of primesBelow(200)) { let any = r1[p] > 0 || r3[p] > 0; if (any !== (p === 23 || kronSmall(-23, p) === 1)) okP = false; }
  check('素数 p < 200 が D = −23 のどれかの形で表される ⇔ p = 23 か、−23 が p を法として平方数（p = 2 は表される）', okP && r1[2] > 0);
  check('D ≡ 2, 3 (mod 4) には形がない：reducedForms(−22) と reducedForms(−21) は空', reducedForms(-22).length === 0 && reducedForms(-21).length === 0 && nextDisc(-23, -1) === -24 && nextDisc(-24, -1) === -27);
  reportSelfTest();
}
function kronSmall(D, p) {               // 奇数の素数 p：D が p を法として平方数なら 1、そうでなければ −1（総当たり）。p = 2：D を 8 で割って 1 余れば 1
  if (p === 2) return ((D % 8) + 8) % 8 === 1 ? 1 : -1;
  let d = ((D % p) + p) % p; if (d === 0) return 0;
  for (let x = 1; x < p; x++) if ((x * x) % p === d) return 1;
  return -1;
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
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
// ---- 整数の道具（どれも 2^53 より小さい整数だけを使うので、JavaScript の数でも正確）
function gcdN(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function divisorsOf(n) { let d = []; for (let k = 1; k * k <= n; k++) if (n % k === 0) { d.push(k); if (k * k !== n) d.push(n / k); } return d.sort((x, y) => x - y); }
function isPrimeN(n) { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; }
function primesBelow(n) { let o = []; for (let k = 2; k < n; k++) if (isPrimeN(k)) o.push(k); return o; }
function r2Brute(n) {                  // x² + y² = n となる整数の組 (x, y) を全部数える（符号と順番も区別）
  let c = 0, m = Math.floor(Math.sqrt(n)) + 1;
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === n) c++;
  return c;
}
function r2Table(N) {                  // r2(0)…r2(N) をまとめて数える
  let t = new Array(N + 1).fill(0), m = Math.floor(Math.sqrt(N));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) { let s = x * x + y * y; if (s <= N) t[s]++; }
  return t;
}
function r2Jacobi(n) {                 // ヤコビの公式：4 ×（4 で割って 1 余る約数の数 − 3 余る約数の数）
  let d1 = 0, d3 = 0; for (let d of divisorsOf(n)) { if (d % 4 === 1) d1++; else if (d % 4 === 3) d3++; }
  return 4 * (d1 - d3);
}
function r4Jacobi(n) { let s = 0; for (let d of divisorsOf(n)) if (d % 4 !== 0) s += d; return 8 * s; }   // 8 ×（4 で割れない約数の和）
// ---- テータ関数の値（級数を、項が 1e-17 より小さくなるまで足す）
function thetaDirect(t) {              // ϑ(t) = Σ e^(−π n² t)（n は全部の整数）。t > 0。返すのは { v: 値, terms: 足した n の数 }
  let v = 1, n = 1;
  for (; n < 5000; n++) { let e = Math.exp(-Math.PI * n * n * t); v += 2 * e; if (e < 1e-17) break; }
  return { v, terms: n };
}
function thetaFast(t) { return t >= 1 ? thetaDirect(t).v : thetaDirect(1 / t).v / Math.sqrt(t); }   // 反転公式で、いつも速い側を使う
function thetaTau(x, y) {              // θ(τ) = Σ e^(πi n² τ)、τ = x + iy（y > 0）
  let re = 1, im = 0;
  for (let n = 1; n < 400; n++) {
    let e = Math.exp(-Math.PI * n * n * y); if (e < 1e-17) break;
    let ph = Math.PI * ((n * n * x) % 2); re += 2 * e * Math.cos(ph); im += 2 * e * Math.sin(ph);
  }
  return [re, im];
}
function phaseRGB(ang, v) {            // 偏角 → 色あい、v（0〜1）→ 明るさ
  let h = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * 6, k = Math.floor(h), f = h - k, s = 0.72, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  let c = k === 0 ? [v, u, p] : k === 1 ? [q, v, p] : k === 2 ? [p, v, u] : k === 3 ? [p, q, v] : k === 4 ? [u, p, v] : [v, p, q];
  return [255 * c[0], 255 * c[1], 255 * c[2]];
}
// ---- 二次形式 ax² + bxy + cy²（判別式 D = b² − 4ac < 0）
function reducedForms(D) {             // 簡約された原始的な形式を全部：−a < b ≤ a ≤ c、a = c なら b ≥ 0、gcd(a, b, c) = 1
  let out = [];
  if (D >= 0 || (((D % 4) + 4) % 4 !== 0 && ((D % 4) + 4) % 4 !== 1)) return out;
  for (let a = 1; 3 * a * a <= -D; a++) for (let b = -a + 1; b <= a; b++) {
    let num = b * b - D; if (num % (4 * a) !== 0) continue;
    let c = num / (4 * a); if (c < a || (a === c && b < 0)) continue;
    if (gcdN(gcdN(a, b), c) === 1) out.push([a, b, c]);
  }
  return out;
}
function repCounts(f, N) {             // r[n] = 形式 f が n を表す (x, y) の組の数（n = 0…N）。4a·Q = (2ax + by)² + |D|y² を使って範囲を決める
  let [a, b, c] = f, r = new Array(N + 1).fill(0), Dm = 4 * a * c - b * b, ym = Math.floor(Math.sqrt(4 * a * N / Dm)) + 1;
  for (let y = -ym; y <= ym; y++) {
    let xm = Math.floor((Math.sqrt(4 * a * N) + Math.abs(b * y)) / (2 * a)) + 1;
    for (let x = -xm; x <= xm; x++) { let v = a * x * x + b * x * y + c * y * y; if (v <= N) r[v]++; }
  }
  return r;
}
function formStr(f) {
  let [a, b, c] = f, s = (a === 1 ? '' : a) + 'x²';
  if (b !== 0) s += (b < 0 ? ' − ' : ' + ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'xy';
  return s + ' + ' + (c === 1 ? '' : c) + 'y²';
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
