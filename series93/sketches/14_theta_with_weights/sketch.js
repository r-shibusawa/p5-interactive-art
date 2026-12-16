// ============================================
// 14 重みをつけたテータ ─ 【古典】円 a² + b² = n の上の格子点を「数える」（01 の θ²）かわりに、点ごとに重み (a + bi)^k をつけて足す：
// c_k(n) = Σ (a + bi)^k（a² + b² = n となる整数の組すべて）。これを係数にした級数 Σ c_k(n)·q^n が「重みつきのテータ級数」。
// k が 4 の倍数でないとき、和はいつも 0（点を 90° 回すと重みに i^k が掛かり、打ち消し合う）。k が 4 の倍数のときは生き残り、
// c_k(n)/4 は掛け算の規則をみたす：m と n が互いに素なら c(mn)/4 = c(m)/4 × c(n)/4。k = 0 なら r2(n)/4（02）。
// 格子点の和から、掛け算の規則をもつ新しい数列が作られる。次回（シリーズ 94）で扱うテータリフトの、いちばん小さい例として、もう一度出てくる
// ← → n を変える　↑ ↓ 重みの指数 k　S 画像を保存
// ============================================

const NMAX14 = 400;                      // ★ n の上限
let n14 = 65, k14 = 4;                   // ★ 最初の n と k

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gaussPow(a, b, k) {             // (a + bi)^k を正確な整数（BigInt）で：[実部, 虚部]
  let re = 1n, im = 0n, x = BigInt(a), y = BigInt(b);
  for (let i = 0; i < k; i++) { let t = re * x - im * y; im = re * y + im * x; re = t; }
  return [re, im];
}
function circlePts(n) { let o = [], m = Math.floor(Math.sqrt(n)); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (a * a + b * b === n) o.push([a, b]); return o; }
function weightSum(n, k) { let re = 0n, im = 0n; for (let [a, b] of circlePts(n)) { let g = gaussPow(a, b, k); re += g[0]; im += g[1]; } return [re, im]; }   // c_k(n)
function coprimeParts(n) {               // n を素数のべきに分ける：60 → [4, 3, 5]
  let out = [], m = n;
  for (let p = 2; p * p <= m; p++) if (m % p === 0) { let q = 1; while (m % p === 0) { m /= p; q *= p; } out.push(q); }
  if (m > 1) out.push(m);
  return out;
}
function bigStr(v) { return String(v).replace('-', '−'); }

function draw() {
  nightBg();
  hudTitle('重みをつけたテータ：円の上の点に (a + bi)^k をつけて足す', '← → n を変える　↑ ↓ 重みの指数 k　S 画像を保存');
  let pts = circlePts(n14), cx = 300, cy = 330, R = Math.sqrt(n14), u = 170 / R, c = weightSum(n14, k14);
  note('n = ' + n14 + '　　k = ' + k14, 30, 122, INK, 24);
  // 左上：円の上の点と、重みの向き
  noFill(); stroke(...LINEC); strokeWeight(1); line(cx - 215, cy, cx + 215, cy); line(cx, cy - 200, cx, cy + 200); stroke(...GOLD); strokeWeight(1.5); circle(cx, cy, 2 * R * u);
  for (let [a, b] of pts) {
    let ang = k14 * Math.atan2(b, a), col = phaseRGB(ang, 1), x = cx + a * u, y = cy - b * u;
    stroke(...col); strokeWeight(2.5); line(x, y, x + 24 * Math.cos(ang), y - 24 * Math.sin(ang)); noStroke(); fill(...col); circle(x, y, 9);
  }
  if (!pts.length) noteC('この円の上に格子点はない', cx, cy - 20, ROSE, 14);
  note('点 (a, b) から出る短い線 = 重み (a + bi)^k の向き（角度が k 倍になる）', 30, 566, DIMC, 13);
  // 左下：重みをつないで足す
  let ox = 220, oy = 680, scl = 100 / Math.sqrt(Math.max(4, pts.length)), px0 = ox, py0 = oy;
  note('重み（長さを 1 にそろえたもの）を順につなぐ', 30, 610, INK, 14);
  pts.slice().sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])).forEach(([a, b]) => {
    let ang = k14 * Math.atan2(b, a), col = phaseRGB(ang, 1), nx = px0 + scl * Math.cos(ang), ny = py0 - scl * Math.sin(ang);
    stroke(...col); strokeWeight(3); line(px0, py0, nx, ny); px0 = nx; py0 = ny;
  });
  noStroke(); fill(...INK); circle(ox, oy, 8); fill(...GOLD); circle(px0, py0, 10);
  note(Math.hypot(px0 - ox, py0 - oy) < 0.5 ? (pts.length ? '→ 出発点に戻る（和は 0）' : '') : '→ 戻らない（和が生き残る）', 420, 610, GOLD, 14);
  // 右上：値と規則
  let px = 640, pw = width - px - 30;
  panelBox(px, 104, pw, 236);
  note('c_k(n) = Σ (a + bi)^' + k14 + '　（' + pts.length + ' 個の点）= ' + bigStr(c[0]) + (c[1] !== 0n ? ' + ' + bigStr(c[1]) + ' i' : ''), px + 20, 138, AQUA, 17);
  if (k14 % 4 !== 0) { note('k が 4 の倍数でないので、どの n でも 0', px + 20, 172, ROSE, 16); note('点 (a, b) を 90° 回した (−b, a) の重みは i^k 倍。4 つを足すと (1 + i^k + i^(2k) + i^(3k)) × … = 0', px + 20, 200, DIMC, 13); }
  else {
    let parts = coprimeParts(n14), vals = parts.map((q) => weightSum(q, k14)[0] / 4n), prod = vals.reduce((s, v) => s * v, 1n);
    note('c(n)/4 = ' + bigStr(c[0] / 4n), px + 20, 172, GOLD, 20);
    note('n = ' + parts.join(' × ') + '（互いに素な素数のべきに分ける）', px + 20, 206, INK, 15);
    note(parts.map((q, i) => 'c(' + q + ')/4 = ' + bigStr(vals[i])).join('　'), px + 20, 234, DIMC, 14);
    note('掛け合わせると ' + bigStr(prod) + (prod === c[0] / 4n ? '　✓ c(n)/4 と一致' : '　✗'), px + 20, 264, OKC, 16);
  }
  note('【古典】k = 0 は 02 の r2(n)/4。k = 4, 8, 12 では符号つきの大きな数になる', px + 20, 322, DIMC, 13);
  // 右下：表
  let ty = 380, cols = 10, cw = pw / cols;
  note('c_k(n)/4 の表（n = 1…40、k = ' + k14 + '）。素数 p ≡ 3 (mod 4) では 0、p² では p^k', px, ty - 12, INK, 14);
  for (let n = 1; n <= 40; n++) {
    let x = px + ((n - 1) % cols) * cw, y = ty + Math.floor((n - 1) / cols) * 62, v = weightSum(n, k14), q = k14 % 4 === 0 ? v[0] / 4n : v[0];
    stroke(...(n === n14 ? GOLD : LINEC)); strokeWeight(n === n14 ? 2 : 1); fill(...PANEL); rect(x + 2, y, cw - 4, 54, 4);
    note(String(n), x + 8, y + 16, DIMC, 11); noteC(bigStr(q), x + cw / 2, y + 36, q === 0n ? DIMC : q > 0n ? AQUA : ROSE, String(q).length > 7 ? 10 : String(q).length > 5 ? 12 : 15);
  }
  note('大きさは |c(p)/4| ≤ 2·p^(k/2)（p は素数）：p^(k/2)·2cos(k·角度) の形をしている', px, ty + 4 * 62 + 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n14 = Math.min(NMAX14, n14 + 1); else if (key === LEFT_ARROW) n14 = Math.max(1, n14 - 1);
  else if (key === UP_ARROW) k14 = Math.min(12, k14 + 1); else if (key === DOWN_ARROW) k14 = Math.max(0, k14 - 1);
  else if (key === 's' || key === 'S') saveCanvas('theta_with_weights', 'png');
  return false;
}

// やってみよう
// 1. k = 1, 2, 3 では、つないだ重みが必ず出発点に戻る。k = 4 で初めて戻らなくなる。n = 5 の 8 個の点で、(a + bi)^4 を手で計算してみよう（(2 + i)^4 = −7 + 24i）
// 2. k = 4、n = 65 = 5 × 13：c(5)/4 = −14、c(13)/4 = −238、掛けると 3332 = c(65)/4。n = 25 = 5 × 5 では c(5)/4 の 2 乗にならない（互いに素でないから）
// 3. 表で 0 になる n を読もう。3, 6, 7, 11, 12, … は 00 で「円の上に点がない」n。それ以外に 0 になる n はある？
// 4. k = 0 にすると c(n)/4 = r2(n)/4 で、02 の「4 で割って 1 余る約数の数 − 3 余る約数の数」。k を上げると、同じ点から別の数列が次々に作れる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let bad = 0, cnt = 0; for (let n = 1; n <= 400; n++) for (let k of [1, 2, 3, 5, 6, 7, 9, 10, 11]) { cnt++; let c = weightSum(n, k); if (c[0] !== 0n || c[1] !== 0n) bad++; }
  check('k が 4 の倍数でないとき、どの円でも Σ (a + bi)^k = 0（n = 1…400、k = 1, 2, 3, 5, 6, 7, 9, 10, 11。ガウス整数の正確な計算）', bad === 0 && cnt === 3600);
  for (let k of [4, 8, 12]) {
    let c = [[0n, 0n]]; for (let n = 1; n <= 400; n++) c.push(weightSum(n, k));
    let okM = true, pairs = 0; for (let m = 2; m <= 200; m++) for (let n = 2; m * n <= 400; n++) if (gcdN(m, n) === 1) { pairs++; if (c[m * n][0] * 4n !== c[m][0] * c[n][0]) okM = false; }
    check('k = ' + k + '：c(n) は実数で 4 の倍数、互いに素な m, n で c(mn)/4 = c(m)/4 × c(n)/4（mn ≤ 400 の ' + pairs + ' 組）', okM && pairs > 900 && c.every((v) => v[1] === 0n && v[0] % 4n === 0n) && c[1][0] === 4n);
  }
  let c4 = (n) => weightSum(n, 4)[0] / 4n;
  check('k = 4 の手計算：c(1)/4 = 1、c(2)/4 = −4、c(5)/4 = −14、c(13)/4 = −238、c(65)/4 = 3332', c4(1) === 1n && c4(2) === -4n && c4(5) === -14n && c4(13) === -238n && c4(65) === 3332n);
  let okP = true; for (let p of primesBelow(400)) { if (p % 4 === 3 && (c4(p) !== 0n || (p * p <= 400 && c4(p * p) !== BigInt(p) ** 4n))) okP = false; if (p % 4 === 1 && p * p <= 400 && c4(p * p) !== c4(p) * c4(p) - BigInt(p) ** 4n) okP = false; if (p % 4 === 1 && c4(p) * c4(p) > 4n * BigInt(p) ** 4n) okP = false; }
  check('素数 p < 400（k = 4）：p ≡ 3 なら c(p)/4 = 0 で c(p²)/4 = p⁴。p ≡ 1 (mod 4) なら c(p²)/4 = (c(p)/4)² − p⁴、|c(p)/4| ≤ 2p²', okP);
  let t = r2Table(400), ok0 = true; for (let n = 1; n <= 400; n++) if (weightSum(n, 0)[0] !== BigInt(t[n])) ok0 = false;
  check('k = 0 は数えるだけ：c_0(n) = r2(n)（n = 1…400）。(2 + i)^4 = −7 + 24i', ok0 && gaussPow(2, 1, 4)[0] === -7n && gaussPow(2, 1, 4)[1] === 24n);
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
