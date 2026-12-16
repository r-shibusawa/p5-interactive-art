// ============================================
// 01 テータ級数が数える ─ 【古典】 θ(q) = Σ q^(n²) = 1 + 2q + 2q^4 + 2q^9 + …（n は全部の整数。n と −n が同じ q^(n²) を出すので係数は 2）。
// θ を 2 回掛けると、q^n の係数は「n = a² + b² となる (a, b) の数」= r2(n) になる（指数の足し算 = 平方数の足し算だから）。
// 級数の掛け算は「畳み込み」：c[n] = Σ a[i]·b[n − i]（i と n − i に分ける分け方を全部足す）。θ を k 回掛ければ k 個の平方数の和の数 r_k(n)
// ↑ ↓ 掛ける回数 k　← → 見る n　S 画像を保存
// ============================================

const NSHOW01 = 60;                      // ★ 表示する n の上限
let k01 = 2, n01 = 25;                   // ★ 最初の k と n
let pw01 = [];                           // pw01[k] = θ^k の係数（k = 0…8）

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  let th = thetaCoef(NSHOW01); pw01 = [serPow(th, 0, NSHOW01)];
  for (let k = 1; k <= 8; k++) pw01.push(serMul(pw01[k - 1], th, NSHOW01));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rkBrute(k, n) {                 // k 個の平方数の和で n を書く書き方を、1 つずつ数える（k が小さいときだけ使う）
  if (k === 0) return n === 0 ? 1 : 0;
  let c = 0, m = Math.floor(Math.sqrt(n));
  for (let a = -m; a <= m; a++) c += rkBrute(k - 1, n - a * a);
  return c;
}
function bars01(arr, x, y, w, h, col, hi, rootScale) {
  let big = 1; for (let v of arr) big = Math.max(big, v);
  let bw = w / (NSHOW01 + 1);
  stroke(...LINEC); strokeWeight(1); line(x, y + h, x + w, y + h);
  for (let n = 0; n <= NSHOW01; n++) {
    let f = arr[n] / big; if (rootScale) f = Math.sqrt(f);
    noStroke(); fill(...(n === hi ? GOLD : col)); if (arr[n]) rect(x + n * bw + 1, y + h - Math.max(2, f * h), bw - 2, Math.max(2, f * h));
    if (n % 5 === 0) noteC(String(n), x + n * bw + bw / 2, y + h + 12, DIMC, 11);
  }
}

function draw() {
  nightBg();
  hudTitle('テータ級数が数える：θ を k 回掛けると、k 個の平方数の和の数が出る', '↑ ↓ 掛ける回数 k　← → 見る n　S 画像を保存');
  let th = pw01[1], cur = pw01[k01], prev = pw01[k01 - 1], x0 = 60, w = Math.min(width - 520, 760);
  note('θ = 1 + 2q + 2q^4 + 2q^9 + …　の係数（平方数のところだけ 2）', x0, 112, AQUA, 15);
  bars01(th, x0, 122, w, 70, AQUA, -1, false);
  note('θ^' + (k01 - 1) + ' の係数' + (k01 - 1 === 0 ? '（= 1 だけ）' : ''), x0, 250, DIMC, 15);
  bars01(prev, x0, 260, w, 110, DIMC, -1, k01 > 3);
  note('θ^' + k01 + ' = θ^' + (k01 - 1) + ' × θ　の係数 = r' + k01 + '(n)：' + k01 + ' 個の平方数の和で n を書く書き方の数' + (k01 > 2 ? '　（棒の高さは平方根で表示）' : ''), x0, 432, GOLD, 15);
  bars01(cur, x0, 442, w, 190, ROSE, n01, k01 > 2);
  let line1 = []; for (let n = 0; n <= 14; n++) line1.push(cur[n]);
  note('r' + k01 + '(0), r' + k01 + '(1), … = ' + line1.join(', ') + ', …', x0, 690, INK, 15);
  note('平方数の和で書けない n（係数 0）：' + (cur.map((v, n) => (v === 0 ? n : -1)).filter((n) => n >= 0).slice(0, 18).join(', ') || 'なし（k ≥ 4 なら、どんな n も書ける：4 平方定理）'), x0, 716, DIMC, 14);
  // 右：畳み込みの中身
  let px = x0 + w + 40, py = 104, pwd = width - px - 30;
  panelBox(px, py, pwd, 560);
  note('q^' + n01 + ' の係数を作る畳み込み', px + 18, py + 30, INK, 17);
  note('θ^' + k01 + '[' + n01 + '] = Σ θ[i] × θ^' + (k01 - 1) + '[' + n01 + ' − i]', px + 18, py + 54, DIMC, 14);
  let yy = py + 84, tot = 0;
  for (let i = 0; i * i <= n01; i++) {
    let s = i * i, a = th[s], b = prev[n01 - s]; tot += a * b;
    note('i = ' + s + (i ? '（= (±' + i + ')²）' : '（= 0²）'), px + 18, yy, AQUA, 14);
    note(a + ' × ' + b + ' = ' + a * b, px + 190, yy, b ? INK : DIMC, 14);
    yy += 22;
  }
  stroke(...LINEC); line(px + 18, yy - 8, px + pwd - 18, yy - 8);
  note('合計 = ' + tot + '　= r' + k01 + '(' + n01 + ')', px + 18, yy + 16, GOLD, 18);
  if (k01 <= 4) note('1 つずつ数えた数：' + rkBrute(k01, n01) + (rkBrute(k01, n01) === tot ? '　✓ 一致' : '　✗'), px + 18, yy + 44, OKC, 15);
  else note('（k が大きいと 1 つずつ数えるのは大変。掛け算なら一瞬）', px + 18, yy + 44, DIMC, 13);
  note('【古典】指数の足し算 a² + b² = n が、', px + 18, py + 510, DIMC, 13); note('係数の掛け算と足し算に変わる（母関数）', px + 18, py + 530, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) k01 = Math.min(8, k01 + 1); else if (key === DOWN_ARROW) k01 = Math.max(1, k01 - 1);
  else if (key === RIGHT_ARROW) n01 = Math.min(NSHOW01, n01 + 1); else if (key === LEFT_ARROW) n01 = Math.max(0, n01 - 1);
  else if (key === 's' || key === 'S') saveCanvas('theta_generates', 'png');
  return false;
}

// やってみよう
// 1. k = 2 で n = 25 を見よう。畳み込みの 6 つの項（i = 0, 1, 4, 9, 16, 25）のうち、0 でないのはどれ？ 25 = 0 + 25 = 9 + 16 = 16 + 9 = 25 + 0
// 2. k = 3 にして、係数が 0 の n を読もう。7, 15, 23, 28, … は 3 つの平方数の和で書けない（4^a·(8b + 7) の形の数）
// 3. k = 4 にすると 0 がなくなる。どんな数も 4 つの平方数の和で書ける。r4(n) の式は 02 で
// 4. k = 8 の r8(1) = 16 はなぜ？（8 か所のどこか 1 つが ±1、残りは 0）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let th = thetaCoef(500), t2 = serMul(th, th, 500), tab = r2Table(500), bad = 0;
  for (let n = 0; n <= 500; n++) if (t2[n] !== tab[n]) bad++;
  check('θ² の q^n の係数 = 1 つずつ数えた r2(n)（n = 0…500）', bad === 0 && t2[25] === 12);
  let t4 = serPow(thetaCoef(200), 4, 200), bad4 = 0, sq = (r) => { let d = Math.round(Math.sqrt(r)); return d * d === r ? (d === 0 ? 1 : 2) : 0; };
  for (let n = 0; n <= 200; n++) { let c = 0, m = Math.floor(Math.sqrt(n)); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) for (let d = -m; d <= m; d++) { let r = n - a * a - b * b - d * d; if (r >= 0) c += sq(r); } if (c !== t4[n]) bad4++; }
  check('θ⁴ の q^n の係数 = 1 つずつ数えた r4(n)（n = 0…200）', bad4 === 0 && t4[1] === 8);
  let t3 = serPow(thetaCoef(100), 3, 100), bad3 = 0; for (let n = 0; n <= 100; n++) if (t3[n] !== rkBrute(3, n)) bad3++;
  check('θ³ の係数 = 1 つずつ数えた r3(n)（n = 0…100）、r3(7) = 0', bad3 === 0 && t3[7] === 0);
  let t2b = serMul(thetaCoef(200), thetaCoef(200), 200), t22 = serMul(t2b, t2b, 200);
  check('掛ける順番を変えても同じ：(θ²)² = θ⁴（n = 0…200）', t22.every((v, n) => v === t4[n]));
  check('θ⁴ の係数は n = 1…200 で全部正（4 つの平方数の和で書けない数はない）', t4.slice(1).every((v) => v > 0));
  let t8 = serPow(thetaCoef(30), 8, 30);
  check('r8(1) = 16、r8(2) = 112（= 4·C(8,2)）、θ の係数は 1, 2, 0, 0, 2', t8[1] === 16 && t8[2] === 112 && thetaCoef(4).join() === '1,2,0,0,2');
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
