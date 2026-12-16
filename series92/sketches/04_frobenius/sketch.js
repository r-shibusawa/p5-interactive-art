// ============================================
// 04 フロベニウス ─ 【古典】フェルマーの小定理と「p 乗は足し算を保つ」
// p が素数のとき、p で割ったあまりの世界では (1) x^p = x（だから x^p − x は全部の x で 0）、
// (2) (a + b)^p = a^p + b^p（二項係数 C(p, k) が 0 < k < p で p の倍数だから）。x → x^p を「フロベニウス」とよぶ。
// 左：パスカルの三角形を n で割ったあまり（0 は暗く）。n が素数なら n 段目は両端だけが残る。
// 右：全部の (a, b) で (a + b)^n と a^n + b^n をくらべた表。素数でない n（4, 6, 8, 9 …）では ✗ が出る
// ← → n を変える（2〜13）　S 画像を保存
// ============================================

const NMAX04 = 13;                       // ★ n の上限
let n04 = 5;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function pascalMod(rows, n) {            // パスカルの三角形を n で割ったあまり（足し算だけで作る）
  let tri = [[1 % n]];
  for (let r = 1; r <= rows; r++) { let prev = tri[r - 1], row = [1 % n]; for (let k = 1; k < r; k++) row.push((prev[k - 1] + prev[k]) % n); row.push(1 % n); tri.push(row); }
  return tri;
}
function powMod(b, e, n) { let r = 1 % n; b %= n; for (let i = 0; i < e; i++) r = (r * b) % n; return r; }   // b^e を n で割ったあまり（小さな数用）
function isPrimeSmall(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }

function draw() {
  boardBg();
  let n = n04, pr = isPrimeSmall(n);
  hudTitle('フロベニウス：n = ' + n + (pr ? '（素数）では (a + b)^n = a^n + b^n' : '（素数ではない）では成り立たない'), '← → n を変える（2〜' + NMAX04 + '）　S 画像を保存', '【古典】フェルマーの小定理・フロベニウス');
  // 左：パスカルの三角形 mod n
  let rows = 2 * n, tri = pascalMod(rows, n), cs = Math.min(40, (height - 230) / (rows + 1), 560 / (rows + 1)), cx = 50 + (cs * (rows + 1)) / 2, ty = 120;
  for (let r = 0; r <= rows; r++) for (let k = 0; k <= r; k++) {
    let v = tri[r][k], x = cx + (k - r / 2) * cs - cs / 2, y = ty + r * cs;
    noStroke(); fill(...(v === 0 ? [34, 58, 50] : r === n ? YEL : SKY)); rect(x + 1, y + 1, cs - 2, cs - 2, 3);
    if (cs >= 15) { fill(...(v === 0 ? DIMC : BOARD)); textSize(cs * 0.48); textAlign(CENTER, CENTER); text(v, x + cs / 2, y + cs / 2); }
  }
  textAlign(LEFT, BASELINE);
  note(n + ' 段目 →', cx - ((n + 1) / 2) * cs - 66, ty + n * cs + cs * 0.65, YEL, 13);
  note('パスカルの三角形を ' + n + ' で割ったあまり（黄色 = ' + n + ' 段目：C(' + n + ', k) mod ' + n + '）', 50, ty + (rows + 1) * cs + 24, CHALK, 13);
  note(pr ? n + ' 段目は両端の 1 だけが残る → (a + b)^' + n + ' = a^' + n + ' + b^' + n : n + ' 段目のまん中に 0 でない数が残る → 余分な項が消えない', 50, ty + (rows + 1) * cs + 46, pr ? OKC : PINK, 14);
  // 右：(a + b)^n と a^n + b^n の表
  let tx = Math.max(660, cx + ((rows + 1) * cs) / 2 + 60), ts = Math.min(40, (width - tx - 60) / (n + 1), 330 / (n + 1)), ty2 = 150, bad = 0;
  note('(a + b)^' + n + ' と a^' + n + ' + b^' + n + ' を ' + n + ' で割ったあまりが同じか（横 a、縦 b）', tx, 126, CHALK, 13);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    let ok = powMod(a + b, n, n) === (powMod(a, n, n) + powMod(b, n, n)) % n; if (!ok) bad++;
    noStroke(); fill(...(ok ? OKC : BADC)); rect(tx + ts + a * ts + 1, ty2 + ts + b * ts + 1, ts - 2, ts - 2, 3);
  }
  fill(...DIMC); textSize(Math.min(13, ts * 0.5)); textAlign(CENTER, CENTER);
  for (let a = 0; a < n; a++) { text(a, tx + ts + (a + 0.5) * ts, ty2 + ts / 2); text(a, tx + ts / 2, ty2 + ts + (a + 0.5) * ts); }
  textAlign(LEFT, BASELINE);
  let y3 = ty2 + (n + 1) * ts + 30;
  note('緑 = 同じ　赤 = ちがう　（ちがう組：' + bad + ' / ' + n * n + '）', tx, y3, bad ? PINK : OKC, 14);
  // 右下：x^n − x
  note('x^' + n + ' − x を ' + n + ' で割ったあまり（x = 0, 1, …, ' + (n - 1) + '）', tx, y3 + 40, CHALK, 13);
  let allZero = true;
  for (let x = 0; x < n; x++) {
    let v = (powMod(x, n, n) - x + n) % n; if (v !== 0) allZero = false;
    noStroke(); fill(...(v === 0 ? [34, 58, 50] : PINK)); rect(tx + x * 34, y3 + 52, 30, 30, 3);
    fill(...(v === 0 ? CHALK : BOARD)); textSize(14); textAlign(CENTER, CENTER); text(v, tx + x * 34 + 15, y3 + 67);
  }
  textAlign(LEFT, BASELINE);
  note(allZero ? '全部 0：x^' + n + ' − x は、全部の x で消える関数' : '0 でないところがある：全部の点では消えない', tx, y3 + 108, allZero ? OKC : PINK, 14);
  note('有限体の点 = 「x^p = x をみたす数」。曲線の点を数える証明（05）は、', tx, y3 + 142, DIMC, 13);
  note('この「全部の点で消える」関数を材料にする', tx, y3 + 160, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n04 = Math.min(NMAX04, n04 + 1);
  else if (key === LEFT_ARROW) n04 = Math.max(2, n04 - 1);
  else if (key === 's' || key === 'S') saveCanvas('frobenius', 'png');
  return false;
}

// やってみよう
// 1. n = 2, 3, 5, 7, 11, 13（素数）で、黄色い段が「1, 0, …, 0, 1」になるのを確かめよう
// 2. n = 4, 6, 8, 9, 10, 12 では、黄色い段のどこに 0 でない数が残る？ 右の表の赤はどこに出る？
// 3. n = 5 で三角形の 10 段目、n = 3 で 6 段目・9 段目を見よう。0 の三角形がくり返す模様の理由は？
// 4. n = 9 = 3² は素数ではないが、F_9 という 9 個の数の世界は別に作れる（3 で割ったあまりの世界を広げる）。調べてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pl = sievePrimes(31), okC = true, okF = true, okX = true, nC = 0;
  for (let p of pl) {
    let c = 1n;                          // C(p, k) を BigInt で正確に
    for (let k = 1; k < p; k++) { c = (c * BigInt(p - k + 1)) / BigInt(k); nC++; if (c % BigInt(p) !== 0n) okC = false; }
    for (let a = 0; a < p; a++) { if (modPow(a, p, p) !== BigInt(a)) okX = false; for (let b = 0; b < p; b++) if (modPow(a + b, p, p) !== (modPow(a, p, p) + modPow(b, p, p)) % BigInt(p)) okF = false; }
  }
  check('素数 p ≤ 31：0 < k < p のすべてで C(p, k) は p の倍数（' + nC + ' 個、BigInt で正確に）', okC && nC > 100);
  check('素数 p ≤ 31：全部の (a, b) で (a + b)^p ≡ a^p + b^p（mod p）', okF);
  check('素数 p ≤ 31：全部の x で x^p ≡ x（mod p）', okX);
  check('素数でない n = 4：C(4, 2) = 6 は 4 の倍数でなく、(1 + 1)^4 = 16 ≡ 0 と 1 + 1 = 2 はちがう', 6 % 4 !== 0 && powMod(2, 4, 4) !== (powMod(1, 4, 4) + powMod(1, 4, 4)) % 4);
  let tri = pascalMod(13, 13), okP = true; for (let r = 0; r <= 13; r++) { let c = 1n; for (let k = 0; k <= r; k++) { if (Number(c % 13n) !== tri[r][k]) okP = false; c = (c * BigInt(r - k)) / BigInt(k + 1); } }
  check('足し算で作った三角形（mod 13）= 正確な二項係数を 13 で割ったあまり（14 段ぶん）', okP);
  check('小さな数用の powMod = BigInt の modPow（b < 13、e ≤ 13、mod 13）', [...Array(13).keys()].every((b) => [...Array(14).keys()].every((e) => BigInt(powMod(b, e, 13)) === modPow(b, e, 13))));
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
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
// ---- 素数の表（エラトステネスのふるい）と、チェビシェフの関数 ψ(x) = Σ_{p^k ≤ x} log p
function sievePrimes(n) {              // n 以下の素数を小さい順に
  let comp = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) {
    if (comp[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) comp[j] = 1;
  }
  return out;
}
function psiTable(n, pl) {             // psi[k] = ψ(k)（k = 0〜n）。Λ(p^k) = log p を足していく
  let lam = new Float64Array(n + 1), psi = new Float64Array(n + 1);
  for (let p of pl) { if (p > n) break; let lp = Math.log(p); for (let q = p; q <= n; q *= p) lam[q] = lp; }
  for (let k = 1; k <= n; k++) psi[k] = psi[k - 1] + lam[k];
  return psi;
}
// ---- 正確な整数の道具（BigInt）。付値 v_p(n) = n が p で割り切れる回数
function bigAbs(a) { return a < 0n ? -a : a; }
function bigGcd(a, b) { a = bigAbs(a); b = bigAbs(b); while (b) { let r = a % b; a = b; b = r; } return a; }
function bigVal(n, p) { n = bigAbs(BigInt(n)); p = BigInt(p); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function bigFact(n) { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; }
function bigLog(n) {                   // 大きな BigInt の自然対数（上の 15 桁だけを使う）
  let s = bigAbs(n).toString(); if (s === '0') return -Infinity;
  let head = s.slice(0, 15); return Math.log(Number(head)) + (s.length - head.length) * Math.LN10;
}
function modPow(b, e, m) { b = BigInt(b) % BigInt(m); e = BigInt(e); m = BigInt(m); let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function digitsBase(n, q) { let out = [], b = BigInt(q); n = bigAbs(n); while (n > 0n) { out.push(Number(n % b)); n /= b; } return out; }   // 下の桁から
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
