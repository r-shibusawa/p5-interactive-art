// ============================================
// 11 和 = 積（ヤコビの三重積）─ 【古典】 Σ z^n·q^(n²) = Π (1 − q^(2m))·(1 + z·q^(2m−1))·(1 + q^(2m−1)/z)（左は全部の整数 n、右は m = 1, 2, 3, …）。
// 左の和は、表の放物線の上（z^n と q^(n²) の交わるマス）にだけ 1 が並ぶ。右の積を m = 1 から M まで掛けた途中の式には、
// 放物線の外にも数が残るが、M を増やすたびに q^(2M) まではぴったり合い、残りは右へ押し出されていく。
// z = 1 を入れると θ(q) = Π(1 − q^(2m))(1 + q^(2m−1))²。積の形からは、分割数（シリーズ 41）や五角数の式も出る
// ↑ ↓ 掛ける因子の数 M　Z z = 1 を入れた行を表示　S 画像を保存
// ============================================

const QMAX11 = 40, ZMAX11 = 6;           // ★ 表の範囲：q^0…q^40、z^−6…z^6（z^7 は q^49 から先にしか出ないので、この窓で足りる）
let m11 = 3, showSum11 = true;           // ★ 最初の M
let grid11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  grid11 = partialProduct(m11);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function partialProduct(M) {             // m = 1…M の積を展開：P[z + ZMAX11][e] = z^z·q^e の係数（正確な整数、BigInt）
  let P = []; for (let i = 0; i <= 2 * ZMAX11; i++) P.push(new Array(QMAX11 + 1).fill(0n)); P[ZMAX11][0] = 1n;
  for (let m = 1; m <= M; m++) {
    for (let r of P) for (let i = QMAX11; i >= 2 * m; i--) r[i] -= r[i - 2 * m];          // × (1 − q^(2m))
    for (let dz of [1, -1]) {                                                              // × (1 + z^(±1)·q^(2m−1))
      let nx = P.map((r) => r.slice()), e = 2 * m - 1;
      for (let zi = 0; zi <= 2 * ZMAX11; zi++) { let src = zi - dz; if (src < 0 || src > 2 * ZMAX11) continue; for (let i = e; i <= QMAX11; i++) nx[zi][i] += P[src][i - e]; }
      P = nx;
    }
  }
  return P;
}
function targetAt(z, e) { return e === z * z ? 1n : 0n; }   // 左の和の係数：q の指数が n² のときだけ 1
function firstMismatch(P) { for (let e = 0; e <= QMAX11; e++) for (let z = -ZMAX11; z <= ZMAX11; z++) if (P[z + ZMAX11][e] !== targetAt(z, e)) return e; return -1; }
function rowSums(P) { let s = []; for (let e = 0; e <= QMAX11; e++) { let t = 0n; for (let zi = 0; zi <= 2 * ZMAX11; zi++) t += P[zi][e]; s.push(t); } return s; }   // z = 1 を入れる = 列ごとに全部足す
function eulerProduct(N) { let e = new Array(N + 1).fill(0n); e[0] = 1n; for (let m = 1; m <= N; m++) for (let i = N; i >= m; i--) e[i] -= e[i - m]; return e; }   // Π(1 − q^m)
function partitionTable(N) { let p = new Array(N + 1).fill(0n); p[0] = 1n; for (let m = 1; m <= N; m++) for (let i = m; i <= N; i++) p[i] += p[i - m]; return p; }   // 1/Π(1 − q^m) の係数 = 分割数

function draw() {
  nightBg();
  hudTitle('和 = 積：ヤコビの三重積を、因子を 1 つずつ掛けて確かめる', '↑ ↓ 掛ける因子の数 M　Z z = 1 を入れた行を表示　S 画像を保存');
  let x0 = 84, cw = (width - x0 - 30) / (QMAX11 + 1), chh = 34, y0 = 170, fm = firstMismatch(grid11);
  note('M = ' + m11 + '：Π_{m ≤ ' + m11 + '} (1 − q^(2m))(1 + z·q^(2m−1))(1 + q^(2m−1)/z) を展開した係数', 30, 118, INK, 16);
  note(fm < 0 ? '✓ q^' + QMAX11 + ' まで、和 Σ z^n·q^(n²) とぴったり一致' : 'q^' + (fm - 1) + ' までは和と一致。q^' + fm + ' から先にまだ余分な数（赤）が残っている', 30, 142, fm < 0 ? OKC : ROSE, 15);
  for (let e = 0; e <= QMAX11; e++) if (e % 5 === 0) noteC('q^' + e, x0 + e * cw + cw / 2, y0 - 12, DIMC, 11);
  if (fm >= 0) { noStroke(); fill(OKC[0], OKC[1], OKC[2], 26); rect(x0, y0, fm * cw, 13 * chh); stroke(...OKC); strokeWeight(1.5); line(x0 + fm * cw, y0 - 4, x0 + fm * cw, y0 + 13 * chh + 4); }
  for (let z = ZMAX11; z >= -ZMAX11; z--) {
    let y = y0 + (ZMAX11 - z) * chh;
    noteR(z === 0 ? '1' : z === 1 ? 'z' : 'z^' + String(z).replace('-', '−'), x0 - 10, y + chh / 2 + 5, DIMC, 13);
    for (let e = 0; e <= QMAX11; e++) {
      let v = grid11[z + ZMAX11][e], t = targetAt(z, e), x = x0 + e * cw;
      stroke(...LINEC); strokeWeight(t === 1n ? 2 : 0.5); if (t === 1n) stroke(...GOLD);
      if (v === t) { fill(...(t === 1n ? [GOLD[0], GOLD[1], GOLD[2], 220] : PANEL)); } else fill(ROSE[0], ROSE[1], ROSE[2], Math.min(230, 90 + 40 * Math.abs(Number(v - t))));
      rect(x + 1, y + 1, cw - 2, chh - 2, 3);
      if (v !== 0n) noteC(String(v).replace('-', '−'), x + cw / 2, y + chh / 2, v === t ? NIGHT : INK, 12);
    }
  }
  let yb = y0 + 13 * chh + 16;
  if (showSum11) {
    let rs = rowSums(grid11), th = thetaCoef(QMAX11);
    noteR('z = 1', x0 - 10, yb + 21, AQUA, 13);
    for (let e = 0; e <= QMAX11; e++) { let ok = rs[e] === BigInt(th[e]); stroke(...(ok ? AQUA : ROSE)); strokeWeight(1); fill(...PANEL); rect(x0 + e * cw + 1, yb, cw - 2, 30, 3); noteC(String(rs[e]).replace('-', '−'), x0 + e * cw + cw / 2, yb + 15, ok ? AQUA : ROSE, 12); }
    note('z = 1 を入れる（列ごとに全部足す）→ θ(q) = 1 + 2q + 2q^4 + 2q^9 + … の係数に近づく（水色 = θ の係数と一致）', x0, yb + 52, AQUA, 13);
  }
  note('金色 = 放物線（z^n と q^(n²)）の上の 1。赤 = 積の途中に残っている余分な数。緑の線の左は、もう合っている', x0, yb + 76, DIMC, 13);
  note('【古典】無限の和が無限の積に書き直せる。積の形だと「どこで 0 になるか」が見える', x0, yb + 98, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) m11 = Math.min(21, m11 + 1); else if (key === DOWN_ARROW) m11 = Math.max(0, m11 - 1);
  else if (key === 'z' || key === 'Z') showSum11 = !showSum11;
  else if (key === 's' || key === 'S') saveCanvas('triple_product', 'png');
  grid11 = partialProduct(m11);
  return false;
}

// やってみよう
// 1. ↓ で M = 0 にしてから、↑ で 1 つずつ増やそう。緑の線（合っている範囲）は、M が 1 増えるごとにいくつ右へ動く？
// 2. M = 1 の式は (1 − q²)(1 + zq)(1 + q/z)。手で展開して、表の数（1, z·q, q/z, −q^3·z, …）と合うか確かめよう
// 3. M = 20 で、q^40 まで全部合う。z^6 の行に 1 が出るのは q^36。積のどの因子から z を 6 個もらった？（1 + 3 + 5 + 7 + 9 + 11 = 36）
// 4. z = 1 の行は θ の係数。z = −1 を入れると Σ (−1)^n q^(n²) = Π(1 − q^(2m))(1 − q^(2m−1))²。右辺は q の小さいところで何に見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let P = partialProduct(21), bad = 0; for (let z = -6; z <= 6; z++) for (let e = 0; e <= 40; e++) if (P[z + ZMAX11][e] !== targetAt(z, e)) bad++;
  check('M = 21：積の係数 = 和の係数（q^0…q^40、z^−6…z^6 の 533 マス、整数として一致）', bad === 0 && P[ZMAX11 + 6][36] === 1n && P[ZMAX11 - 5][25] === 1n);
  let okF = true; for (let M = 0; M <= 19; M++) if (firstMismatch(partialProduct(M)) !== 2 * M + 1) okF = false;
  check('M 個の因子まででは、q^(2M) まで合い、q^(2M+1) で初めてずれる（M = 0…19）。M = 20 で q^40 まで全部合う', okF && firstMismatch(partialProduct(20)) === -1);
  let P1 = partialProduct(1);
  check('M = 1 の手計算：(1 − q²)(1 + zq)(1 + q/z) = 1 + (z + 1/z)q − (z + 1/z)q³ − q⁴', P1[ZMAX11][0] === 1n && P1[ZMAX11 + 1][1] === 1n && P1[ZMAX11 - 1][1] === 1n && P1[ZMAX11][2] === 0n && P1[ZMAX11 + 1][3] === -1n && P1[ZMAX11 - 1][3] === -1n && P1[ZMAX11][4] === -1n);
  let rs = rowSums(P), th = thetaCoef(40);
  check('z = 1 を入れると θ の係数：1, 2, 0, 0, 2, 0, …（q^40 まで）', rs.every((v, e) => v === BigInt(th[e])));
  let eu = eulerProduct(100), okE = true; for (let n = 0; n <= 100; n++) { let want = 0n; for (let k = -9; k <= 9; k++) if (k * (3 * k - 1) / 2 === n) want = k % 2 === 0 ? 1n : -1n; if (eu[n] !== want) okE = false; }
  check('五角数の式：Π(1 − q^m) = Σ (−1)^k q^(k(3k−1)/2)（q^100 まで。三重積の特別な場合）', okE);
  let pt = partitionTable(100), conv = true; for (let n = 1; n <= 100; n++) { let s = 0n; for (let i = 0; i <= n; i++) s += eu[i] * pt[n - i]; if (s !== 0n) conv = false; }
  check('分割数：p(10) = 42、p(100) = 190569292、Π(1 − q^m) × Σ p(n)q^n = 1（q^100 まで）', pt[10] === 42n && pt[100] === 190569292n && conv);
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
