// ============================================
// 10 平均するときれいになる ─ 【古典】判別式 D = −23 の 3 つの形それぞれが n を表す回数 r_Q(n) は、ばらばらで式が見えにくい。
// ところが 3 つを足すと、約数だけで書ける：r_1(n) + r_2(n) + r_3(n) = 2 × Σ χ(d)（d は n の約数、χ(d) = (D / d) は ±1 か 0 のクロネッカー記号）。
// 約数の和を係数にもつ級数は「アイゼンシュタイン級数」と呼ばれる。「テータ級数を類の全体で足す（平均する）とアイゼンシュタイン級数になる」
// という型の等式がジーゲル–ヴェイユ公式で、これはそのいちばん小さい例にあたる。02 のヤコビの公式（類が 1 つだけ）も同じ型
// ← → n を動かす　↑ ↓ 判別式 D を変える　S 画像を保存
// ============================================

const DLIST10 = [-3, -4, -7, -8, -11, -15, -19, -20, -23, -24, -31, -35, -39, -40, -47, -56, -71, -87, -95];   // ★ 基本判別式（平方数で割って小さくできない D）
const NSHOW10 = 60;                      // ★ グラフに並べる n の上限
let di10 = 8, n10 = 12;                  // ★ 最初の D（DLIST10 の何番目か）と n
let forms10 = [], reps10 = [], eta10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function unitCount(D) { return D === -3 ? 6 : D === -4 ? 4 : 2; }   // 形を自分自身に移す取りかえの数（ふつうは ±1 の 2 つ）
function chiSum(D, n) { let s = 0; for (let d of divisorsOf(n)) s += kronecker(D, d); return s; }
function classTotal(D, N) { let tot = new Array(N + 1).fill(0); for (let f of reducedForms(D)) { let r = repCounts(f, N); for (let n = 0; n <= N; n++) tot[n] += r[n]; } return tot; }
function etaProduct(N) {                 // q·Π(1 − q^m)(1 − q^(23m)) の係数 a(1), a(2), …（D = −23 の「ばらばらの部分」）
  let e = new Array(N + 1).fill(0); e[0] = 1;
  for (let m = 1; m <= N; m++) for (let i = N; i >= m; i--) e[i] -= e[i - m];
  let e23 = new Array(N + 1).fill(0); for (let i = 0; 23 * i <= N; i++) e23[23 * i] = e[i];
  return [0].concat(serMul(e, e23, N).slice(0, N));
}
function rebuild10() { let D = DLIST10[di10]; forms10 = reducedForms(D); reps10 = forms10.map((f) => repCounts(f, NSHOW10)); eta10 = etaProduct(NSHOW10); }

function draw() {
  nightBg();
  hudTitle('平均するときれいになる：形ごとの数はばらばら、足すと約数の式', '← → n を動かす　↑ ↓ 判別式 D を変える　S 画像を保存');
  let D = DLIST10[di10], h = forms10.length, w = unitCount(D), cols = [GOLD, AQUA, ROSE];
  let col = (i) => (h <= 3 ? cols[i] : phaseRGB(0.9 + i * 6.283 / h, 1));
  note('D = ' + String(D).replace('-', '−') + '　　類数 ' + h, 30, 122, INK, 24);
  // 上：形ごとの表現数（積み上げ）と、約数の式（白い横線）
  let x0 = 60, gw = width - 480, bw = gw / NSHOW10, y0 = 400, big = 1;
  for (let n = 1; n <= NSHOW10; n++) big = Math.max(big, w * chiSum(D, n));
  let sy = 220 / big;
  note('積み上げた棒 = 形ごとの r_Q(n)。白い横線 = ' + w + ' × Σ χ(d)。棒のてっぺんと横線が、いつも重なる', x0, 152, INK, 14);
  stroke(...LINEC); strokeWeight(1); line(x0, y0, x0 + gw, y0);
  for (let n = 1; n <= NSHOW10; n++) {
    let x = x0 + (n - 1) * bw, acc = 0;
    if (n === n10) { noStroke(); fill(255, 255, 255, 22); rect(x, y0 - 236, bw, 252); }
    for (let i = 0; i < h; i++) { let v = reps10[i][n]; if (v) { noStroke(); fill(...col(i)); rect(x + 2, y0 - (acc + v) * sy, bw - 4, v * sy); acc += v; } }
    let t = w * chiSum(D, n); stroke(...INK); strokeWeight(2); line(x, y0 - t * sy, x + bw, y0 - t * sy);
    if (n % 5 === 0 || n === 1) noteC(String(n), x + bw / 2, y0 + 12, DIMC, 11);
  }
  forms10.slice(0, 8).forEach((f, i) => { noStroke(); fill(...col(i)); rect(x0 + (i % 4) * 190, 424 + Math.floor(i / 4) * 22, 12, 12, 2); note(formStr(f), x0 + 18 + (i % 4) * 190, 435 + Math.floor(i / 4) * 22, INK, 13); });
  // 下：D = −23 のときだけ、形どうしの差
  if (D === -23) {
    let y1 = 620;
    note('D = −23：形どうしの差 (金 − 水色) / 2 は、約数では書けない「ばらばらの部分」a(n)。', x0, 492, DIMC, 13);
    note('a(n) は q·Π(1 − q^m)(1 − q^(23m)) の係数に等しい（下のグラフ）', x0, 512, DIMC, 13);
    stroke(...LINEC); strokeWeight(1); line(x0, y1, x0 + gw, y1);
    for (let n = 1; n <= NSHOW10; n++) { let v = eta10[n], x = x0 + (n - 1) * bw; noStroke(); fill(...(v > 0 ? AQUA : ROSE)); if (v) rect(x + 2, v > 0 ? y1 - v * 36 : y1, bw - 4, Math.abs(v) * 36); }
    note('a(n) は −1, 0, 1, 2 のどれか（n ≤ ' + NSHOW10 + '）。足し合わせ（平均）では、この部分がちょうど消える', x0, 700, DIMC, 13);
  } else note('（形どうしの差のグラフは D = −23 のときだけ表示）', x0, 520, DIMC, 13);
  // 右：選んだ n の中身
  let px = width - 390, ds = divisorsOf(n10);
  panelBox(px, 104, 360, 610);
  note('n = ' + n10, px + 20, 142, INK, 26);
  note('約数 d と χ(d) = (D / d)', px + 20, 176, DIMC, 13);
  ds.slice(0, 16).forEach((d, k) => { let c = kronecker(D, d), x = px + 20 + (k % 4) * 82, y = 190 + Math.floor(k / 4) * 44; stroke(...(c > 0 ? AQUA : c < 0 ? ROSE : LINEC)); strokeWeight(1.5); fill(...PANEL); rect(x, y, 74, 36, 5); noteC(d + ' : ' + (c > 0 ? '+1' : c < 0 ? '−1' : '0'), x + 37, y + 18, c > 0 ? AQUA : c < 0 ? ROSE : DIMC, 14); });
  let yy = 190 + Math.ceil(Math.min(16, ds.length) / 4) * 44 + 30, cs = chiSum(D, n10), tot = 0;
  note(w + ' × Σ χ(d) = ' + w + ' × ' + String(cs).replace('-', '−') + ' = ' + w * cs, px + 20, yy, INK, 19);
  yy += 36; note('形ごとに数える', px + 20, yy, DIMC, 13);
  forms10.slice(0, 9).forEach((f, i) => { yy += 24; tot += reps10[i][n10]; noStroke(); fill(...col(i)); rect(px + 20, yy - 12, 12, 12, 2); note(formStr(f), px + 40, yy, INK, 14); noteR(String(reps10[i][n10]), px + 330, yy, INK, 15); });
  yy += 34; note('合計 ' + tot + (tot === w * cs ? '　✓ 一致' : h > 9 ? '' : '　✗'), px + 20, yy, OKC, 19);
  note('【古典】個々はばらばら、全体の和は約数の式', px + 20, 694, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n10 = Math.min(NSHOW10, n10 + 1); else if (key === LEFT_ARROW) n10 = Math.max(1, n10 - 1);
  else if (key === UP_ARROW) di10 = Math.min(DLIST10.length - 1, di10 + 1); else if (key === DOWN_ARROW) di10 = Math.max(0, di10 - 1);
  else if (key === 's' || key === 'S') saveCanvas('genus_average', 'png');
  rebuild10();
  return false;
}

// やってみよう
// 1. D = −23、n = 12：約数 1, 2, 3, 4, 6, 12 の χ はどれも +1 なので 2 × 6 = 12。3 つの形はそれぞれ何回ずつ？
// 2. n = 素数 p のとき、合計は 2 × (1 + χ(p))。χ(p) = −1 なら 0（どの形でも書けない）、+1 なら 4。その 4 が金色に来るか、水色と赤に 2 ずつ来るかは、約数からは分からない
// 3. ↓ で D = −4 にすると、02 のヤコビの公式 r2(n) = 4 × (d1 − d3) そのもの（χ(d) は d を 4 で割った余りで ±1）
// 4. D = −23 の下のグラフ a(n) を読もう。a(p) = 2 の素数（59, …）は金色の形、a(p) = −1 の素数（2, 3, 13, …）は水色と赤の形で表される

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tot = classTotal(-23, 300), bad = 0; for (let n = 1; n <= 300; n++) if (tot[n] !== 2 * chiSum(-23, n)) bad++;
  check('D = −23：3 つの形の表現数の和 = 2 × Σ_{d|n} (−23 / d)（n = 1…300、整数として一致）', bad === 0 && reducedForms(-23).length === 3 && tot[12] === 12);
  let badAll = 0, cnt = 0; for (let D of DLIST10) { let t = classTotal(D, 200); for (let n = 1; n <= 200; n++) { cnt++; if (t[n] !== unitCount(D) * chiSum(D, n)) badAll++; } }
  check('表の ' + DLIST10.length + ' 個の基本判別式すべてで、類の全体の和 = w × Σ χ(d)（n = 1…200、w は −3 で 6、−4 で 4、ほかは 2）', badAll === 0 && cnt === 200 * DLIST10.length);
  let okK = true; for (let m = 1; m <= 60; m++) for (let n = 1; n <= 60; n++) if (kronecker(-23, m * n) !== kronecker(-23, m) * kronecker(-23, n)) okK = false;
  check('クロネッカー記号は掛け算を保つ：(D / mn) = (D / m)(D / n)（m, n ≤ 60）。(−23 / 2) = +1、(−23 / 5) = −1、(−23 / 23) = 0', okK && kronecker(-23, 2) === 1 && kronecker(-23, 5) === -1 && kronecker(-23, 23) === 0);
  let okQ = true; for (let p of primesBelow(100)) if (p > 2 && p !== 23) { let sq = false; for (let x = 1; x < p; x++) if ((x * x + 23) % p === 0) sq = true; if ((kronecker(-23, p) === 1) !== sq) okQ = false; }
  check('奇数の素数 p < 100：(−23 / p) = +1 ⇔ x² ≡ −23 (mod p) に解がある（総当たり）', okQ);
  check('D = −4 では 02 のヤコビの公式と同じ：4 × Σ (−4 / d) = r2(n)（n = 1…200）', (() => { let t = r2Table(200); for (let n = 1; n <= 200; n++) if (4 * chiSum(-4, n) !== t[n]) return false; return true; })());
  let a = etaProduct(300), r0 = repCounts([1, 1, 6], 300), r1 = repCounts([2, 1, 3], 300), badE = 0; for (let n = 1; n <= 300; n++) if (r0[n] - r1[n] !== 2 * a[n]) badE++;
  check('D = −23：r_(1,1,6)(n) − r_(2,1,3)(n) = 2·a(n)、a(n) は q·Π(1 − q^m)(1 − q^(23m)) の係数（n = 1…300）。a(1), a(2), a(3) = 1, −1, −1', badE === 0 && a[1] === 1 && a[2] === -1 && a[3] === -1);
  check('基本でない判別式では、この形のままでは成り立たない（D = −12、n = 4：形の和 ' + classTotal(-12, 4)[4] + ' ≠ 2 × Σ χ = ' + 2 * chiSum(-12, 4) + '）。だから表は基本判別式だけ', classTotal(-12, 4)[4] !== 2 * chiSum(-12, 4));
  reportSelfTest();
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
// ---- クロネッカー記号 (D / n)（n ≥ 1）。奇数の部分はヤコビ記号、2 の部分は D を 8 で割った余りで決める
function jacobiSym(a, n) {             // n は正の奇数
  a = ((a % n) + n) % n; let s = 1;
  while (a !== 0) {
    while (a % 2 === 0) { a /= 2; let r = n % 8; if (r === 3 || r === 5) s = -s; }
    let t = a; a = n; n = t;
    if (a % 4 === 3 && n % 4 === 3) s = -s;
    a %= n;
  }
  return n === 1 ? s : 0;
}
function kronecker(D, n) {
  let s = 1;
  while (n % 2 === 0) { n /= 2; let r = ((D % 8) + 8) % 8; if (r % 2 === 0) return 0; if (r === 3 || r === 5) s = -s; }
  return s * jacobiSym(D, n);
}
// ---- q の級数（係数の配列。a[n] が q^n の係数）
function thetaCoef(N) { let a = new Array(N + 1).fill(0); for (let n = 0; n * n <= N; n++) a[n * n] = n === 0 ? 1 : 2; return a; }   // θ = 1 + 2q + 2q^4 + 2q^9 + …
function serMul(a, b, N) {             // 掛け算（畳み込み）：c[n] = Σ a[i]·b[n − i]。q^N より先は捨てる
  let c = new Array(N + 1).fill(0);
  for (let i = 0; i <= N; i++) if (a[i] !== 0) for (let j = 0; i + j <= N; j++) c[i + j] += a[i] * b[j];
  return c;
}
function serPow(a, k, N) { let c = new Array(N + 1).fill(0); c[0] = 1; for (let i = 0; i < k; i++) c = serMul(c, a, N); return c; }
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
