// ============================================
// 13 ガウス和 ─ 【古典】長さ 1 の矢印 e^(2πi·a·n²/N) を n = 0, 1, …, N − 1 の順につないでいく。向きは n² で決まるので、道は渦を巻いてさまよう。
// それなのに終点は決まっている：a = 1、N が奇数なら、N ≡ 1 (mod 4) のとき √N（実軸の上）、N ≡ 3 (mod 4) のとき i·√N（虚軸の上）。長さはちょうど √N。
// これは有限の世界の「テータの反転」：N 項の和が、分母と分子を入れかえた短い和に等しい（下の式。a = 1 なら右辺はたった 2 項）。
// ← → N を変える（奇数）　↑ ↓ 掛ける数 a　スペース もう一度描く　S 画像を保存
// ============================================

let n13 = 29, a13 = 1, step13 = 0;       // ★ 最初の N（奇数）と a
const NMAX13 = 199;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gaussPath(N, a) {               // 部分和の列。n² と a·n² は N で割った余り（正確な整数）にしてから角度にする
  let pts = [[0, 0]], re = 0, im = 0;
  for (let n = 0; n < N; n++) { let r = (a * ((n * n) % N)) % N, ang = 2 * Math.PI * r / N; re += Math.cos(ang); im += Math.sin(ang); pts.push([re, im]); }
  return pts;
}
function gaussSum(N, a) { let p = gaussPath(N, a); return p[p.length - 1]; }
function shortSide(p, q) {               // 反転した側：(e^(πi/4) / √(2q)) · Σ_{n < 2q} e^(−πi n² p / (2q))
  let s = [0, 0];
  for (let n = 0; n < 2 * q; n++) { let r = (p * ((n * n) % (4 * q))) % (4 * q); s = cAdd(s, cExp([0, -2 * Math.PI * r / (4 * q)])); }
  s = cMul(s, cExp([0, Math.PI / 4]));
  return [s[0] / Math.sqrt(2 * q), s[1] / Math.sqrt(2 * q)];
}
function longSide(p, q) { let g = gaussSum(p, q % p); return [g[0] / Math.sqrt(p), g[1] / Math.sqrt(p)]; }   // (1/√p) · Σ_{n < p} e^(2πi n² q / p)
function diffCounts(p) {                 // a² − b² ≡ d (mod p) となる (a, b) の数を d ごとに数える（|和|² をきっちり出すため）
  let c = new Array(p).fill(0);
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) c[(((a * a - b * b) % p) + p) % p]++;
  return c;
}
function nextA(N, a, dir) { for (let k = 0; k < N; k++) { a += dir; if (a < 1) a = N - 1; if (a > N - 1) a = 1; if (gcdN(a, N) === 1) return a; } return 1; }

function draw() {
  nightBg();
  hudTitle('ガウス和：n² の向きの矢印をつなぐと、終点までの長さはちょうど √N', '← → N を変える（奇数）　↑ ↓ 掛ける数 a　スペース もう一度描く　S 画像を保存');
  let pts = gaussPath(n13, a13), cx = 340, cy = 420, ext = Math.sqrt(n13);
  for (let p of pts) ext = Math.max(ext, Math.abs(p[0]), Math.abs(p[1]));
  let u = 250 / (ext * 1.08);
  step13 = Math.min(n13, step13 + Math.max(0.25, n13 / 150));
  stroke(...LINEC); strokeWeight(1); line(cx - 280, cy, cx + 280, cy); line(cx, cy - 280, cx, cy + 280);
  noFill(); stroke(GOLD[0], GOLD[1], GOLD[2], 130); strokeWeight(1.5); circle(cx, cy, 2 * Math.sqrt(n13) * u);
  note('半径 √' + n13 + ' = ' + fmtN(Math.sqrt(n13), 3) + ' の円', cx - 280, cy + 300, GOLD, 13);
  let k = Math.floor(step13);
  for (let i = 0; i < k; i++) { let c = phaseRGB(2 * Math.PI * i / n13, 1); stroke(c[0], c[1], c[2], 220); strokeWeight(n13 > 80 ? 1.5 : 2.5); line(cx + pts[i][0] * u, cy - pts[i][1] * u, cx + pts[i + 1][0] * u, cy - pts[i + 1][1] * u); }
  noStroke(); fill(...INK); circle(cx, cy, 7);
  let end = pts[k]; fill(...(k === n13 ? GOLD : AQUA)); circle(cx + end[0] * u, cy - end[1] * u, 12);
  if (k === n13) note('終点 ' + cStr(end, 4), Math.min(cx + end[0] * u + 12, 470), cy - end[1] * u + (end[1] > 1 ? -14 : 28), GOLD, 15);
  note('矢印 ' + k + ' / ' + n13 + ' 本', cx - 280, cy - 262, DIMC, 13);
  // 右：数
  let px = 680, pw = width - px - 30, g = pts[n13], want = n13 % 4 === 1 ? [Math.sqrt(n13), 0] : [0, Math.sqrt(n13)];
  panelBox(px, 104, pw, 250);
  note('N = ' + n13 + '（4 で割って ' + (n13 % 4) + ' 余る' + (isPrimeN(n13) ? '、素数' : '') + '）　a = ' + a13, px + 20, 138, INK, 19);
  note('G = Σ e^(2πi·a·n²/N) = ' + cStr(g, 6), px + 20, 172, AQUA, 17);
  note('|G|² = ' + fmtN(g[0] * g[0] + g[1] * g[1], 8) + '　（= N = ' + n13 + '）', px + 20, 202, GOLD, 17);
  let js = jacobiSym(a13, n13);
  note('a = 1 のときの値：' + (n13 % 4 === 1 ? '√N' : 'i·√N') + ' = ' + cStr(want, 6), px + 20, 236, INK, 15);
  note('a を掛けると (a / N) = ' + (js > 0 ? '+1' : '−1') + ' 倍（ヤコビ記号）：' + cStr([js * want[0], js * want[1]], 4), px + 20, 264, DIMC, 14);
  note('差 ' + fmtE(cDist(g, [js * want[0], js * want[1]])), px + 20, 292, OKC, 14);
  note('【古典】N が奇数なら、いつも実軸か虚軸の上に止まる', px + 20, 330, DIMC, 13);
  panelBox(px, 380, pw, 300);
  let L = longSide(n13, a13), S = shortSide(n13, a13);
  note('有限の世界の「反転」（p = N、q = a）', px + 20, 412, INK, 16);
  note('長い和（' + n13 + ' 項）', px + 20, 446, AQUA, 14); note('(1/√p) · Σ_{n < p} e^(2πi·n²·q/p)', px + 150, 446, DIMC, 14);
  note('= ' + cStr(L, 9), px + 150, 472, AQUA, 17);
  note('短い和（' + 2 * a13 + ' 項）', px + 20, 512, ROSE, 14); note('(e^(πi/4)/√(2q)) · Σ_{n < 2q} e^(−πi·n²·p/(2q))', px + 150, 512, DIMC, 14);
  note('= ' + cStr(S, 9), px + 150, 538, ROSE, 17);
  note('差 ' + fmtE(cDist(L, S)), px + 20, 574, OKC, 15);
  note('06 の ϑ(1/t) = √t·ϑ(t) と同じ形：p/q と q/p が入れかわり、', px + 20, 612, DIMC, 13);
  note('√ の倍率と e^(πi/4)（07 の √(τ/i) にあたる）がつく。a = 1 なら右辺は', px + 20, 632, DIMC, 13);
  note('(e^(πi/4)/√2)·(1 + (−i)^N) で、N ≡ 1 なら 1、N ≡ 3 (mod 4) なら i', px + 20, 652, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n13 = Math.min(NMAX13, n13 + 2); else if (key === LEFT_ARROW) n13 = Math.max(3, n13 - 2);
  else if (key === UP_ARROW) a13 = nextA(n13, a13, 1); else if (key === DOWN_ARROW) a13 = nextA(n13, a13, -1);
  else if (key === 's' || key === 'S') { saveCanvas('gauss_sums', 'png'); return false; }
  if (a13 >= n13 || gcdN(a13, n13) !== 1) a13 = 1;
  step13 = 0;
  return false;
}

// やってみよう
// 1. N = 29（4 で割って 1 余る）は実軸の上、→ で N = 31（3 余る）にすると虚軸の上に止まる。N = 33, 35（素数でない奇数）でも同じ？
// 2. 道のまん中あたりで、矢印がまっすぐ並ぶところと、小さく巻くところがある。n が N/2 に近いとき、となりの矢印との角度の差はどうなる？
// 3. ↑ で a = 2, 3, … にしよう。終点は +√N と −√N（または ±i√N）のどちらかにしか行かない。どちらになるかが (a / N)
// 4. 右下の「短い和」は 2a 項しかない。a = 1 のとき、手で (1 + (−i)^N)·e^(πi/4)/√2 を計算してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 0, okR = true, cnt = 0;
  for (let N = 3; N < 200; N += 2) { cnt++; let g = gaussSum(N, 1), want = N % 4 === 1 ? [Math.sqrt(N), 0] : [0, Math.sqrt(N)]; w = Math.max(w, cDist(g, want)); if (Math.round(g[0] * g[0] + g[1] * g[1]) !== N || Math.abs(g[0] * g[0] + g[1] * g[1] - N) > 1e-9) okR = false; }
  check('奇数 N = 3…199（' + cnt + ' 個、素数でなくてもよい）：Σ e^(2πi n²/N) = √N（N ≡ 1）か i√N（N ≡ 3 mod 4）。差 < 1e-9', w < 1e-9 && cnt === 99);
  check('|G|² を四捨五入すると、ちょうど N（99 個すべて）', okR);
  let okC = true, np = 0; for (let p of primesBelow(200)) if (p > 2) { np++; let c = diffCounts(p); if (c[0] !== 2 * p - 1 || !c.slice(1).every((v) => v === p - 1)) okC = false; }
  check('素数 p（' + np + ' 個）：a² − b² ≡ d となる組の数は d = 0 で 2p − 1、ほかは p − 1 → |G|² = (2p − 1) − (p − 1) = p（整数の数え上げ）', okC && np === 45);
  let w2 = 0; for (let p = 1; p <= 12; p++) for (let q = 1; q <= 12; q++) w2 = Math.max(w2, cDist(longSide(p, q), shortSide(p, q)));
  check('反転の式：(1/√p)·Σ_{n<p} e^(2πi n² q/p) = (e^(πi/4)/√(2q))·Σ_{n<2q} e^(−πi n² p/(2q))（p, q = 1…12 の 144 組、差 < 1e-9）', w2 < 1e-9);
  let w3 = 0, n3 = 0; for (let N = 3; N < 80; N += 2) for (let a = 1; a < N; a++) if (gcdN(a, N) === 1) { n3++; let g = gaussSum(N, a), g1 = gaussSum(N, 1), j = jacobiSym(a, N); w3 = Math.max(w3, cDist(g, [j * g1[0], j * g1[1]])); }
  check('奇数 N < 80：N と互いに素な a を掛けたガウス和 = (a / N) × もとのガウス和（' + n3 + ' 組、差 < 1e-9）', w3 < 1e-9 && n3 > 1000);
  let okJ = true; for (let p of primesBelow(60)) if (p > 2) for (let a = 1; a < p; a++) { let sq = false; for (let x = 1; x < p; x++) if ((x * x) % p === a) sq = true; if ((jacobiSym(a, p) === 1) !== sq) okJ = false; }
  check('(a / p) = +1 ⇔ a が p を法として平方数（総当たり、p < 60）', okJ);
  check('道は長さ 1 の矢印 N 本：gaussPath(29, 1) は 30 点で、となりどうしの距離はどれも 1', gaussPath(29, 1).length === 30 && gaussPath(29, 1).every((p, i, arr) => i === 0 || near(cDist(p, arr[i - 1]), 1, 1e-12)));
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
// ---- 複素数の道具（[実部, 虚部] の配列）
function cAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function cSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function cMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cDiv(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function cAbs(a) { return Math.hypot(a[0], a[1]); }
function cArg(a) { return Math.atan2(a[1], a[0]); }
function cExp(a) { let e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; }
function cSqrt(a) { let r = Math.sqrt(cAbs(a)), t = cArg(a) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }   // 実部が 0 以上の方の平方根
function cPowR(x, s) { let l = Math.log(x); return cExp([s[0] * l, s[1] * l]); }   // 正の実数 x の複素数乗 x^s
function cDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function cStr(a, d) { return fmtN(a[0], d) + (a[1] < -0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? ' − ' : ' + ') + fmtN(Math.abs(a[1]), d) + ' i'; }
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
