// ============================================
// 06 累乗では得をしない ─ 計算は【古典】（付値とチェビシェフ・メルテンスの勘定）／証明の中での位置づけは【読み】
// 整数 n = Π_{0 ≤ i < j ≤ M} (j − i)（ヴァンデルモンドの行列式）は、たくさんの素数で何回も割り切れる。
// 台帳：「素数で割り切れるぶん」Σ_p v_p(n)·log p ≤ log n ≤「大きさの上限」C(M + 1, 2)·log M
//   （v_p(n) = 付値 = n が p で割り切れる回数）
// n を n^m にすると、割り切れ方も大きさも m 倍。台帳の両側が一緒にのびるので、比は変わらない。
// 【読み】Eto の解説による読み方では、だから「重複度」は累乗ではない別の仕組みで作る必要がある（07〜09 へ）
// ← → M　↑ ↓ 累乗 m　S 画像を保存
// ============================================

const MMAX06 = 14;                       // ★ M の上限
let bigM06 = 8, pow06 = 1, cache06 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function vanderInt(mm) { let n = 1n; for (let j = 1; j <= mm; j++) for (let i = 0; i < j; i++) n *= BigInt(j - i); return n; }   // Π (j − i)
function ledgerOf(mm, m) {               // n^m の台帳（正確な整数で）
  let k = mm + ',' + m; if (cache06[k]) return cache06[k];
  let n = vanderInt(mm), nm = n ** BigInt(m), pl = sievePrimes(mm), rows = [], sure = 0, got = 0;
  for (let p of pl) {
    let v = bigVal(nm, p), floorSum = 0; for (let j = 1; j <= mm; j++) floorSum += Math.floor(j / p);
    rows.push({ p, v, sureV: m * floorSum }); got += v * Math.log(p); sure += m * floorSum * Math.log(p);
  }
  return (cache06[k] = { n, nm, rows, got, sure, logN: bigLog(nm), cap: m * ((mm * (mm + 1)) / 2) * Math.log(mm) });
}

function draw() {
  boardBg();
  hudTitle('累乗では得をしない：n → n^m で、台帳の両側が同じ m 倍になる', '← → M（n = Π (j − i)、0 ≤ i < j ≤ M）　↑ ↓ 累乗 m　S 画像を保存', '計算は【古典】／位置づけは【読み】');
  let led = ledgerOf(bigM06, pow06), base = ledgerOf(bigM06, 1), x0 = 60, bw = width - 120, capMax = ledgerOf(bigM06, 8).cap, sc = bw / capMax;
  let ns = led.nm.toString();
  note('M = ' + bigM06 + '　m = ' + pow06 + '　　n^m = ' + (ns.length > 60 ? ns.slice(0, 28) + '…' + ns.slice(-8) + '（' + ns.length + ' けた）' : ns), x0, 124, CHALK, 15);
  let bars = [['大きさの上限　m·C(M + 1, 2)·log M', led.cap, DIMC], ['本当の大きさ　log(n^m) = Σ_p v_p·log p（全部の素数で割り切れるぶん）', led.logN, SKY], ['確実に割り切れるぶん　m·Σ_p Σ_j ⌊j/p⌋·log p', led.sure, YEL]];
  bars.forEach(([nm, v, col], i) => {
    let y = 160 + i * 62;
    note(nm + ' = ' + fmtN(v, 3), x0, y + 4, col, 14); noStroke(); fill(...col); rect(x0, y + 12, Math.max(1, v * sc), 24, 3);
  });
  note('比：確実なぶん / 上限 = ' + fmtN(led.sure / led.cap, 6) + '　　本当の大きさ / 上限 = ' + fmtN(led.logN / led.cap, 6) + '　　（m = 1 のとき ' + fmtN(base.sure / base.cap, 6) + ' と ' + fmtN(base.logN / base.cap, 6) + '）', x0, 364, CHALK, 14);
  note('→ m を変えても比はまったく同じ。棒は 3 本とも一緒にのびる', x0, 388, PINK, 14);
  // 左下：素数ごとの付値
  let ty = 420; panelBox(x0, ty, 520, height - ty - 40);
  note('素数 p　　v_p(n^m)　　= m × v_p(n)　　確実なぶん m·Σ⌊j/p⌋', x0 + 16, ty + 26, CHALK, 13);
  led.rows.forEach((r, i) => {
    let y = ty + 50 + i * 22; if (y > height - 56) return;
    note(String(r.p), x0 + 16, y, YEL, 14); note(String(r.v), x0 + 96, y, CHALK, 14); note(pow06 + ' × ' + base.rows[i].v, x0 + 190, y, DIMC, 14); note(String(r.sureV), x0 + 330, y, DIMC, 14);
    noStroke(); fill(...SKY); rect(x0 + 400, y - 11, Math.min(100, (r.v / Math.max(1, led.rows[0].v)) * 100), 12);
  });
  // 右下：m ごとの比のグラフ
  let g = { x: x0 + 600, y: ty + 30, w: width - x0 - 660, h: height - ty - 110, x0: 1, x1: 8, y0: 0, y1: 1 };
  plotAxes(g, '累乗 m', '上限に対する割合（m を変えても水平）', [1, 2, 3, 4, 5, 6, 7, 8], [0, 0.5, 1]);
  let ms = [1, 2, 3, 4, 5, 6, 7, 8];
  drawCurve(g, ms, ms.map((m) => ledgerOf(bigM06, m).logN / ledgerOf(bigM06, m).cap), SKY, 2);
  drawCurve(g, ms, ms.map((m) => ledgerOf(bigM06, m).sure / ledgerOf(bigM06, m).cap), YEL, 2);
  noStroke(); fill(...PINK); circle(gX(g, pow06), gY(g, led.sure / led.cap), 9); circle(gX(g, pow06), gY(g, led.logN / led.cap), 9);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) bigM06 = Math.min(MMAX06, bigM06 + 1);
  else if (key === LEFT_ARROW) bigM06 = Math.max(2, bigM06 - 1);
  else if (key === UP_ARROW) pow06 = Math.min(8, pow06 + 1);
  else if (key === DOWN_ARROW) pow06 = Math.max(1, pow06 - 1);
  else if (key === 's' || key === 'S') saveCanvas('power_is_not_enough', 'png');
  return false;
}

// やってみよう
// 1. m を 1 から 8 まで上げよう。3 本の棒の長さの比は変わる？ 右下のグラフは？
// 2. M を大きくすると「確実なぶん / 上限」の比はどうなる？（Σ_{p ≤ M} (log p)/p ≈ log M という古典の評価と関係がある）
// 3. 素数 2 の付値がいちばん大きい。v_2(n) はどうやって数えられる？（ヒント：n = 1!·2!·…·M!）
// 4. 「何重にも割り切れる」ことを得にするには、大きさを m 倍にせずに割り切れ方だけを m 倍にしたい。どんな工夫がありうる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okV = true, okL = true, okP = true, okS = true, nT = 0;
  for (let mm = 2; mm <= 8; mm++) {
    let n = vanderInt(mm), prod = 1n, sf = 1n; for (let j = 1; j <= mm; j++) sf *= bigFact(j);
    if (sf !== n) okS = false;
    for (let m = 1; m <= 5; m++) {
      let nm = n ** BigInt(m);
      for (let p of sievePrimes(mm)) { nT++; if (bigVal(nm, p) !== m * bigVal(n, p)) okV = false; let fs = 0; for (let j = 1; j <= mm; j++) fs += Math.floor(j / p); if (bigVal(n, p) < fs) okL = false; }
      if (Math.abs(bigLog(nm) - m * bigLog(n)) > 1e-9 * m * bigLog(n) + 1e-12) okP = false;
    }
    for (let p of sievePrimes(mm)) prod *= BigInt(p) ** BigInt(bigVal(n, p));
    if (prod !== n) okP = false;
  }
  check('v_p(n^m) = m·v_p(n)（M = 2〜8、m = 1〜5、p ≤ M の ' + nT + ' 組、BigInt で正確に）', okV && nT > 90);
  check('大きさも m 倍：log(n^m) = m·log n、そして n = Π_p p^(v_p(n))（素因数分解で元の整数に戻る）', okP);
  check('n = Π (j − i) = 1!·2!·…·M!（M = 2〜8）', okS);
  check('確実なぶん：v_p(n) ≥ Σ_{j=1}^{M} ⌊j/p⌋（列の入れかえで作る割り切れ）', okL);
  let a = ledgerOf(7, 1), b = ledgerOf(7, 6);
  check('比は m によらない：M = 7 で m = 1 と m = 6 の「確実なぶん / 上限」が同じ（' + fmtN(a.sure / a.cap, 6) + '）', near(a.sure / a.cap, b.sure / b.cap, 1e-12) && near(a.logN / a.cap, b.logN / b.cap, 1e-9) && a.sure <= a.logN && a.logN <= a.cap);
  cache06 = {};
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  stroke(...LINEC); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); textAlign(LEFT, BASELINE); fill(...CHALK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CHALK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
