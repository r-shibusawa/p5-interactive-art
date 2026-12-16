// ============================================
// 02 ヤコビの公式 ─ 【古典】平方数の和の数は、約数を調べるだけで分かる（ヤコビ、1829 年・1834 年）。
// r2(n) = 4 ×（4 で割って 1 余る約数の数 − 4 で割って 3 余る約数の数）
// r4(n) = 8 ×（4 で割り切れない約数の和）
// 左は 1 つずつ数えた数、右は約数から計算した数。まったく別の計算なのに、いつも一致する（テータ関数の恒等式から出る）
// ← → n を 1 ずつ　↑ ↓ 10 ずつ　S 画像を保存
// ============================================

const NMAX02 = 500;                      // ★ n の上限
let n02 = 45;                            // ★ 最初の n
let memo02 = {};                         // 一度数えた r4 は覚えておく

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function r4Brute(n) {                    // a² + b² + c² + d² = n の整数解を数える（a, b, c を全部試し、残りが平方数かを見る）
  if (memo02[n] !== undefined) return memo02[n];
  let cnt = 0, m = Math.floor(Math.sqrt(n));
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let c = -m; c <= m; c++) {
    let r = n - a * a - b * b - c * c; if (r < 0) continue;
    let d = Math.round(Math.sqrt(r)); if (d * d === r) cnt += d === 0 ? 1 : 2;
  }
  memo02[n] = cnt;
  return cnt;
}
function divTiles(n, x, y, wmax, kind) { // 約数のタイル。kind 2：余り 1 は水色・余り 3 は赤。kind 4：4 で割り切れないものは金
  let ds = divisorsOf(n), cx = x, cy = y;
  for (let d of ds) {
    let wd = 16 + 9 * String(d).length, col = DIMC, on = false;
    if (kind === 2) { if (d % 4 === 1) { col = AQUA; on = true; } else if (d % 4 === 3) { col = ROSE; on = true; } }
    else if (d % 4 !== 0) { col = GOLD; on = true; }
    if (cx + wd > x + wmax) { cx = x; cy += 34; }
    stroke(...col); strokeWeight(on ? 2 : 1); fill(col[0], col[1], col[2], on ? 50 : 0); rect(cx, cy, wd, 26, 5);
    noteC(String(d), cx + wd / 2, cy + 13, on ? INK : DIMC, 14);
    cx += wd + 8;
  }
  return cy + 34;
}

function draw() {
  nightBg();
  hudTitle('ヤコビの公式：平方数の和の数は、約数で決まる', '← → n を 1 ずつ　↑ ↓ 10 ずつ　S 画像を保存');
  let ds = divisorsOf(n02), d1 = ds.filter((d) => d % 4 === 1).length, d3 = ds.filter((d) => d % 4 === 3).length, s4 = 0;
  for (let d of ds) if (d % 4 !== 0) s4 += d;
  let b2 = r2Brute(n02), b4 = r4Brute(n02), half = (width - 90) / 2;
  note('n = ' + n02, 30, 122, INK, 30);
  // 左：2 つの平方数
  panelBox(30, 140, half, 330);
  note('2 つの平方数の和　x² + y² = ' + n02, 50, 172, INK, 18);
  note('1 つずつ数える：r2 = ' + b2, 50, 206, AQUA, 20);
  note('約数：水色 = 4 で割って 1 余る（' + d1 + ' 個）、赤 = 3 余る（' + d3 + ' 個）、灰色 = 偶数', 50, 240, DIMC, 13);
  let yb = divTiles(n02, 50, 252, half - 40, 2);
  note('4 × (' + d1 + ' − ' + d3 + ') = ' + 4 * (d1 - d3), 50, Math.max(yb + 30, 400), GOLD, 22);
  note(b2 === 4 * (d1 - d3) ? '✓ 一致' : '✗', 330, Math.max(yb + 30, 400), OKC, 20);
  note('ヤコビ（1829）', 50, 452, DIMC, 13);
  // 右：4 つの平方数
  let rx = 60 + half;
  panelBox(rx, 140, half, 330);
  note('4 つの平方数の和　a² + b² + c² + d² = ' + n02, rx + 20, 172, INK, 18);
  note('1 つずつ数える：r4 = ' + b4, rx + 20, 206, AQUA, 20);
  note('約数：金色 = 4 で割り切れない、灰色 = 4 の倍数（足さない）', rx + 20, 240, DIMC, 13);
  let yc = divTiles(n02, rx + 20, 252, half - 40, 4);
  let terms = ds.filter((d) => d % 4 !== 0);
  note('8 × (' + (terms.length <= 8 ? terms.join(' + ') : terms.slice(0, 6).join(' + ') + ' + …') + ') = ' + 8 * s4, rx + 20, Math.max(yc + 30, 400), GOLD, terms.length > 5 ? 17 : 22);
  note(b4 === 8 * s4 ? '✓ 一致' : '✗', rx + half - 90, Math.max(yc + 30, 400), OKC, 20);
  note('ヤコビ（1834）。8 × (…) は 0 にならない → どんな数も 4 つの平方数の和で書ける', rx + 20, 452, DIMC, 13);
  // 下：n の近くの表
  let ty = 510, n0 = Math.max(1, Math.min(NMAX02 - 15, n02 - 7)), cw = (width - 60 - 190) / 16;
  let labels = ['n', 'r2（数える）', '4 × (d1 − d3)', 'r4（数える）', '8 × (4 で割れない約数の和)'];
  labels.forEach((s, r) => note(s, 30, ty + 20 + r * 30, r === 0 ? INK : r % 2 ? AQUA : GOLD, 13));
  for (let k = 0; k < 16; k++) {
    let n = n0 + k, x = 220 + k * cw + cw / 2;
    if (n === n02) { noStroke(); fill(GOLD[0], GOLD[1], GOLD[2], 40); rect(x - cw / 2, ty, cw, 160, 4); }
    [n, r2Brute(n), r2Jacobi(n), r4Brute(n), r4Jacobi(n)].forEach((v, r) => noteC(String(v), x, ty + 16 + r * 30, r === 0 ? INK : r % 2 ? AQUA : GOLD, 14));
  }
  note('【古典】どちらの式も、θ² と θ⁴ を別の級数（約数の和を係数にもつ級数）で書き直す恒等式から出る。01 の畳み込みで作った係数とも同じ', 30, ty + 200, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n02++; else if (key === LEFT_ARROW) n02--;
  else if (key === UP_ARROW) n02 += 10; else if (key === DOWN_ARROW) n02 -= 10;
  else if (key === 's' || key === 'S') saveCanvas('jacobi_formulas', 'png');
  n02 = clampv(n02, 1, NMAX02);
  return false;
}

// やってみよう
// 1. n = 45 = 3²·5：約数 1, 3, 5, 9, 15, 45 のうち 4 で割って 1 余るのは 1, 5, 9, 45、3 余るのは 3, 15。4 × (4 − 2) = 8
// 2. n が 4 で割って 3 余る素数（3, 7, 11, 19, …）のとき、r2 = 4 × (1 − 1) = 0。4 で割って 1 余る素数（5, 13, 17, …）なら 4 × 2 = 8
// 3. n = 素数 p のとき r4(p) = 8(p + 1)。n を 2 倍、4 倍、8 倍にすると r4 はどうなる？（4 の倍数の約数は足さない）
// 4. r2(n) が 0 でないのに r2(3n) = 0 になることがある。約数の言葉で説明しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let bad = 0, tab = r2Table(500), th = thetaCoef(500), t2 = serMul(th, th, 500);
  for (let n = 1; n <= 500; n++) if (r2Brute(n) !== r2Jacobi(n) || tab[n] !== r2Jacobi(n) || t2[n] !== r2Jacobi(n)) bad++;
  check('r2(n)：1 つずつ数えた数 = θ² の係数 = 4 × (d1 − d3)（n = 1…500）', bad === 0);
  let bad4 = 0, t4 = serPow(thetaCoef(200), 4, 200);
  for (let n = 1; n <= 200; n++) if (r4Brute(n) !== r4Jacobi(n) || t4[n] !== r4Jacobi(n)) bad4++;
  check('r4(n)：1 つずつ数えた数 = θ⁴ の係数 = 8 × (4 で割れない約数の和)（n = 1…200）', bad4 === 0);
  let okP = true; for (let p of primesBelow(500)) { if (p % 4 === 1 && r2Brute(p) !== 8) okP = false; if (p % 4 === 3 && r2Brute(p) !== 0) okP = false; if (p > 2 && p <= 200 && r4Brute(p) !== 8 * (p + 1)) okP = false; }
  check('素数 p：p を 4 で割って 1 余れば r2 = 8、3 余れば r2 = 0。奇数の素数なら r4 = 8(p + 1)', okP);
  check('約数：45 → 1, 3, 5, 9, 15, 45。r2(45) = 8、r4(45) = 8 × 78 = 624', divisorsOf(45).join() === '1,3,5,9,15,45' && r2Brute(45) === 8 && r4Brute(45) === 624);
  let okM = true; for (let m = 1; m <= 30; m++) for (let n = 1; m * n <= 500; n++) if (gcdN(m, n) === 1 && r2Brute(m * n) * 4 !== r2Brute(m) * r2Brute(n)) okM = false;
  check('r2(n) / 4 は掛け算の規則をみたす：m と n が互いに素なら r2(mn)/4 = r2(m)/4 × r2(n)/4（mn ≤ 500）', okM);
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
// ---- q の級数（係数の配列。a[n] が q^n の係数）
function thetaCoef(N) { let a = new Array(N + 1).fill(0); for (let n = 0; n * n <= N; n++) a[n * n] = n === 0 ? 1 : 2; return a; }   // θ = 1 + 2q + 2q^4 + 2q^9 + …
function serMul(a, b, N) {             // 掛け算（畳み込み）：c[n] = Σ a[i]·b[n − i]。q^N より先は捨てる
  let c = new Array(N + 1).fill(0);
  for (let i = 0; i <= N; i++) if (a[i] !== 0) for (let j = 0; i + j <= N; j++) c[i + j] += a[i] * b[j];
  return c;
}
function serPow(a, k, N) { let c = new Array(N + 1).fill(0); c[0] = 1; for (let i = 0; i < k; i++) c = serMul(c, a, N); return c; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
