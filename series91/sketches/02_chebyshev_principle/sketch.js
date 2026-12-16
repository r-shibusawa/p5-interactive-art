// ============================================
// 02 チェビシェフの原理 ─ 【古典】（チェビシェフ、1852）
// 0 でない整数 n が、いろいろな素数 p で v_p 回ずつ割れると先に分かっていれば、Σ v_p·log p ≤ log |n|（積公式から）。
// つまり「素数でたくさん割れると分かっている整数」を 1 つ作り、その大きさを素数を知らずに見積もれば、素数の和が上から抑えられる。
// チェビシェフの選び方：二項係数 C(2N, N)。N < p ≤ 2N の素数全部で割れ、4^N 以下 → Σ_{N<p≤2N} log p ≤ N·log 4
// マウスを左右 / ← → N を変える　S 画像を保存
// ============================================

const NMAX02 = 200;                      // ★ N の上限
let nCur02 = 30, logC02 = [0], theta02 = [0], primes02 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  primes02 = primesUpTo(2 * NMAX02);
  for (let n = 1; n <= NMAX02; n++) { logC02[n] = bigLn(bBinom(2 * n, n)); theta02[n] = windowSum02(n); }
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function windowSum02(n) { let s = 0; for (let p of primes02) if (p > n && p <= 2 * n) s += Math.log(p); return s; }   // Σ_{N<p≤2N} log p
function vpBinom02(n, p) {               // C(2N, N) の付値（ルジャンドルの公式：n! の付値 = Σ_k floor(n / p^k)）
  let v = 0; for (let q = p; q <= 2 * n; q *= p) v += Math.floor((2 * n) / q) - 2 * Math.floor(n / q);
  return v;
}

function draw() {
  paperBg();
  hudTitle('チェビシェフの原理：割れ方が先に分かる整数の「大きさ」で、素数の和を抑える', 'マウスを左右 / ← → N を変える　S 画像を保存', '【古典】');
  let g = { x: 70, y: 130, w: 600, h: 400, x0: 0, x1: NMAX02, y0: 0, y1: NMAX02 * Math.log(4) };
  if (mouseIsPressed && inBox(mouseX, mouseY, g.x, g.y, g.w, g.h)) nCur02 = Math.round(clampv(((mouseX - g.x) / g.w) * NMAX02, 1, NMAX02));
  plotAxes(g, 'N', '自然対数', [0, 50, 100, 150, 200], [0, 100, 200]);
  let a = [], b = [], c = [];
  for (let n = 1; n <= NMAX02; n++) { a.push([gX(g, n), gY(g, theta02[n])]); b.push([gX(g, n), gY(g, logC02[n])]); c.push([gX(g, n), gY(g, n * Math.log(4))]); }
  stroke(...REDC); strokeWeight(2); polyline(c); stroke(...INK); polyline(b); stroke(...GREENC); strokeWeight(2.5); polyline(a);
  stroke(...GOLDC); strokeWeight(1.5); line(gX(g, nCur02), g.y, gX(g, nCur02), g.y + g.h);
  legendRows(g.x + 16, g.y + 20, [[REDC, 'N·log 4（大きさの見積もり：C(2N, N) ≤ 4^N）'], [INK, 'log C(2N, N)（本当の大きさ）'], [GREENC, 'Σ log p（N < p ≤ 2N の素数）']]);
  note('ドラッグで N を選ぶ。緑 ≤ 黒 ≤ 赤 がいつも成り立つ', g.x, g.y + g.h + 54, DIMC, 14);
  // 今の N
  let n = nCur02, cb = bBinom(2 * n, n), x0 = 720;
  panelBox(x0, 112, 530, 150);
  note('N = ' + n + '　　C(2N, N) = ' + bStr(cb), x0 + 16, 140, INK, 17);
  note('素数の和　Σ log p = ' + fmtN(theta02[n], 3), x0 + 16, 170, GREENC, 16);
  note('≤　log C(2N, N) = ' + fmtN(logC02[n], 3), x0 + 16, 196, INK, 16);
  note('≤　N·log 4 = ' + fmtN(n * Math.log(4), 3), x0 + 16, 222, REDC, 16);
  note('N と 2N のあいだの素数 ' + primes02.filter((p) => p > n && p <= 2 * n).length + ' 個', x0 + 16, 248, DIMC, 14);
  // 素数ごとの割れ方
  let ps = primes02.filter((p) => p <= 2 * n), bw = Math.min(26, 510 / ps.length), by = 520, top = 0;
  for (let p of ps) top = Math.max(top, vpBinom02(n, p) * Math.log(p));
  note('C(2N, N) の台帳：素数ごとの v_p·log p', x0, 288, INK, 14); note('緑 = N より大きい素数（どれもちょうど 1 回割れる）', x0, 308, GREENC, 13);
  stroke(...INK); strokeWeight(1); line(x0, by, x0 + 520, by);
  ps.forEach((p, k) => {
    let w = vpBinom02(n, p) * Math.log(p), hh = (w / Math.max(1e-9, top)) * 190;
    noStroke(); fill(...(p > n ? GREENC : DIMC)); rect(x0 + 4 + k * bw, by - hh, Math.max(1.5, bw - 2), hh);
    if (ps.length <= 20) noteC(String(p), x0 + 4 + k * bw + bw / 2 - 1, by + 12, DIMC, 11);
  });
  if (ps.length > 20) note('素数 2, 3, 5, …, ' + ps[ps.length - 1] + '（' + ps.length + ' 個）', x0, by + 18, DIMC, 12);
  panelBox(30, 640, 1220, 124);
  note('なぜ割れる？　C(2N, N) = (2N)! / (N!·N!)。N < p ≤ 2N の素数は、分子に 1 回だけ出て、分母には出ない。', 46, 668, INK, 15);
  note('なぜ 4^N 以下？　(1 + 1)^(2N) = 4^N を展開した項の 1 つが C(2N, N) だから。素数を 1 つも知らなくても言える。', 46, 694, INK, 15);
  note('まとめると Σ_{N<p≤2N} log p ≤ N·log 4。「割れ方（素数ごと）」を「大きさ（ふつうの絶対値）」が支払う、台帳の最初の例。', 46, 720, GREENC, 15);
  note('灰色の棒（N 以下の素数）は、この見積もりでは使わなかった分。黒と緑の線のすきまがそれにあたる', 46, 746, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) nCur02 = Math.min(NMAX02, nCur02 + 1);
  else if (key === LEFT_ARROW) nCur02 = Math.max(1, nCur02 - 1);
  else if (key === 's' || key === 'S') saveCanvas('chebyshev_principle', 'png');
  return false;
}

// やってみよう
// 1. N = 5 で、C(10, 5) = 252 を手で素因数分解して、棒グラフとくらべよう（7 は 5 と 10 のあいだ）
// 2. N を大きくすると、緑の線は赤の線のどのくらいの割合になる？（グラフから読もう）
// 3. N 以下の素数にも棒がある。たとえば N = 30 で 2 の棒の高さは？ ルジャンドルの公式で確かめよう
// 4. ★ NMAX02 を 400 にしても、3 本の線の順番は変わらない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okDiv = true, okSize = true, okOne = true, okLedger = true, cnt = 0, worst = 0;
  for (let n = 1; n <= NMAX02; n++) {
    let cb = bBinom(2 * n, n), back = 1n, sum = 0;
    if (cb > bPow(4n, n)) okSize = false;
    for (let p of primes02) {
      if (p > 2 * n) break;
      let v = vpBinom02(n, p);
      if (p > n) { cnt++; if (cb % BigInt(p) !== 0n) okDiv = false; if (v !== 1) okOne = false; }
      back *= bPow(BigInt(p), v); sum += v * Math.log(p);
    }
    if (back !== cb) okLedger = false;
    worst = Math.max(worst, Math.abs(sum - logC02[n]));
  }
  check('N = 1〜' + NMAX02 + '：C(2N, N) は N < p ≤ 2N の素数全部で割れる（' + cnt + ' 回の割り算、BigInt）', okDiv && cnt > 3000);
  check('その付値はどれもちょうど 1（ルジャンドルの公式）', okOne);
  check('C(2N, N) ≤ 4^N（ぴったりの比較）', okSize);
  check('ルジャンドルの公式で作った素因数をかけ戻すと C(2N, N)（ぴったり）。log の合計の誤差 ' + worst.toExponential(1), okLedger && worst < 1e-9);
  let okChain = true; for (let n = 1; n <= NMAX02; n++) if (!(theta02[n] <= logC02[n] + 1e-9 && logC02[n] <= n * Math.log(4) + 1e-9)) okChain = false;
  check('Σ log p ≤ log C(2N, N) ≤ N·log 4（N = 1〜' + NMAX02 + '）', okChain);
  check('C(10, 5) = 252 = 2² × 3² × 7', bBinom(10, 5) === 252n && vpBinom02(5, 2) === 2 && vpBinom02(5, 3) === 2 && vpBinom02(5, 5) === 0 && vpBinom02(5, 7) === 1);
  reportSelfTest();
}

// ==================================================
// ここから下は「台帳の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（帳簿：クリーム色の罫紙、こげ茶の文字、帳簿の緑と赤茶）
const PAPER = [246, 240, 224];           // 背景（帳簿の紙）
const INK = [48, 36, 28];                // 文字（こげ茶）
const GREENC = [34, 112, 78], REDC = [164, 62, 38], GOLDC = [176, 124, 22], BLUEC = [52, 96, 140];
const DIMC = [128, 112, 94], PANEL = [253, 250, 240], LINEC = [212, 200, 174], RULEC = [226, 216, 192];
const PCOLS = [[34, 112, 78], [164, 62, 38], [52, 96, 140], [176, 124, 22], [120, 72, 140], [30, 130, 140], [150, 90, 60], [90, 110, 50]];   // 素数ごとの色
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() {                     // 罫線の入った帳簿の紙
  background(...PAPER); stroke(...RULEC); strokeWeight(1);
  for (let y = 92; y < height; y += 28) line(0, y + 0.5, width, y + 0.5);
  stroke(214, 170, 150); line(18.5, 0, 18.5, height);
}
function hudTitle(t, sub, tier) {        // 左上の見出し、確かさの段（【古典】【主張】【読み】）、操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  if (tier) { let x = 30 + textWidth(t) + 16; textSize(15); for (let k of tier.split(' ')) { fill(...tierCol(k)); text(k, x, 37); x += textWidth(k) + 4; } }
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function tierCol(k) { return k.indexOf('古典') >= 0 ? GREENC : k.indexOf('主張') >= 0 ? REDC : GOLDC; }
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function pcol(k) { return PCOLS[((k % PCOLS.length) + PCOLS.length) % PCOLS.length]; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function inBox(mx, my, x, y, w, h) { return mx >= x && mx <= x + w && my >= y && my <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ例をくり返せる）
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
function rndBetween(a, b) { return a + rndInt(b - a + 1); }   // a〜b の整数
// ---- 大きな整数（BigInt）の道具：整数の計算は全部ぴったり。小数にするのは log を取るときだけ
function bAbs(a) { return a < 0n ? -a : a; }
function bGcd(a, b) { a = bAbs(a); b = bAbs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function vpOf(n, p) {                  // 付値 v_p(n)：n が p で何回割れるか（n ≠ 0。n, p は BigInt）
  let k = 0; n = bAbs(n); if (n === 0n) return Infinity;
  while (n % p === 0n) { n /= p; k++; }
  return k;
}
function primesUpTo(n) {               // n 以下の素数（ふるい）。ふつうの数の配列
  let sv = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) { if (!sv[i]) { out.push(i); for (let j = i * i; j <= n; j += i) sv[j] = 1; } }
  return out;
}
function isPrimeNum(n) { if (n < 2 || n % 1 !== 0) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function factorBig(n) {                // 素因数分解（試し割り）→ [[p, 指数], …]。p は BigInt、指数はふつうの数
  n = bAbs(n); let out = [];
  if (n < 2n) return out;
  for (let d = 2n, cnt = 0; d * d <= n && cnt < 3000000; d += (d === 2n ? 1n : 2n), cnt++) {
    if (n % d === 0n) { let e = 0; while (n % d === 0n) { n /= d; e++; } out.push([d, e]); }
  }
  if (n > 1n) out.push([n, 1]);
  return out;
}
function bigLn(n) {                    // 自然対数 log n（n > 0 の BigInt。とても大きくても OK）
  let s = n.toString();
  if (s.length <= 15) return Math.log(Number(n));
  return Math.log(Number(s.slice(0, 16))) + (s.length - 16) * Math.LN10;
}
function bBinom(n, k) {                // 二項係数 C(n, k)（ぴったり）
  if (k < 0 || k > n) return 0n; k = Math.min(k, n - k);
  let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}
function bPow(b, e) { let r = 1n; for (let i = 0; i < e; i++) r *= b; return r; }
function bStr(n) { let s = n.toString(); return s.length > 22 ? s.slice(0, 8) + '…（' + s.length + ' 桁）' : s.replace('-', '−'); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let q of pts) vertex(q[0], q[1]); endShape();
}
function legendRows(x, y, items) {     // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
