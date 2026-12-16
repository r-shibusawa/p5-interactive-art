// ============================================
// 03 有限体上の曲線の点の数 ─ 【古典】ハッセ（1933）、ヴェイユ（1948）
// p で割ったあまりの世界 F_p で、曲線 y² = x³ + ax + b の点 (x, y) を全部数える（無限遠点を 1 つ加える）。
// 点の数 N は p + 1 に近く、ずれ p + 1 − N は必ず −2√p 〜 2√p におさまる。左の表は全部の (a, b) のずれ。
// 「素数の数え方の誤差が √x くらい」（00・01）の、有限体版のお手本。こちらは証明されている。
// （楕円曲線の暗号での使い方はシリーズ 34）
// ← → 素数 p　クリック 表の (a, b) を選ぶ　S 画像を保存
// ============================================

const PLIST03 = [5, 7, 11, 13, 17, 23, 31, 43, 61, 79, 97];   // ★ 素数 p の候補（奇数の素数）
let pIdx03 = 4, selA03 = 1, selB03 = 3, counts03 = null, gridBuf03 = null, hist03 = null, builtP03 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild03();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function legendreTable(p) {              // χ(r) = +1（0 でない平方）、−1（平方でない）、0（r = 0）
  let chi = new Int8Array(p).fill(-1); chi[0] = 0;
  for (let y = 1; y < p; y++) chi[(y * y) % p] = 1;
  return chi;
}
function curveCount(a, b, p, chi) {      // 点の数 = 1（無限遠点）+ Σ_x (1 + χ(x³ + ax + b))
  let n = 1; for (let x = 0; x < p; x++) n += 1 + chi[(((x * x) % p) * x + a * x + b) % p];
  return n;
}
function isSingular(a, b, p) { return (4 * a * a * a + 27 * b * b) % p === 0; }   // 判別式が 0 → とがった曲線（除く）
function rebuild03() {
  let p = PLIST03[pIdx03], chi = legendreTable(p);
  counts03 = new Int16Array(p * p); hist03 = {};
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {
    let n = curveCount(a, b, p, chi); counts03[a * p + b] = n;
    if (!isSingular(a, b, p)) hist03[p + 1 - n] = (hist03[p + 1 - n] || 0) + 1;
  }
  selA03 = Math.min(selA03, p - 1); selB03 = Math.min(selB03, p - 1);
  let cs = Math.max(4, Math.floor(480 / p)); gridBuf03 = createGraphics(cs * p, cs * p); gridBuf03.noStroke();
  let lim = 2 * Math.sqrt(p);
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {
    let d = p + 1 - counts03[a * p + b], t = clampv(d / lim, -1, 1);
    if (isSingular(a, b, p)) gridBuf03.fill(60, 70, 66);
    else if (t >= 0) gridBuf03.fill(22 + (SKY[0] - 22) * t, 42 + (SKY[1] - 42) * t, 36 + (SKY[2] - 36) * t);
    else gridBuf03.fill(22 + (PINK[0] - 22) * -t, 42 + (PINK[1] - 42) * -t, 36 + (PINK[2] - 36) * -t);
    gridBuf03.rect(a * cs, (p - 1 - b) * cs, cs, cs);
  }
  builtP03 = p;
}

function draw() {
  boardBg();
  let p = PLIST03[pIdx03];
  hudTitle('有限体上の曲線の点の数：y² = x³ + ax + b を F_' + p + ' で全部数える', '← → 素数 p　クリック 左の表で (a, b) を選ぶ　S 画像を保存', '【古典】ハッセ 1933・ヴェイユ 1948');
  let gx = 50, gy = 120, gs = gridBuf03.width, cs = gs / p;
  image(gridBuf03, gx, gy);
  noFill(); stroke(...YEL); strokeWeight(2); rect(gx + selA03 * cs, gy + (p - 1 - selB03) * cs, cs, cs);
  note('全部の (a, b)：横 a、縦 b。水色 = 点が少ない（ずれ +）、', gx, gy + gs + 22, DIMC, 12); note('ピンク = 点が多い（ずれ −）、灰 = とがった曲線（数えない）', gx, gy + gs + 40, DIMC, 12);
  // 右上：選んだ曲線の点
  let chi = legendreTable(p), n = counts03[selA03 * p + selB03], dev = p + 1 - n, sing = isSingular(selA03, selB03, p);
  let qx = gx + gs + 50, qs = Math.min(300, height - 480), qc = qs / p;
  panelBox(qx - 10, gy - 10, qs + 20, qs + 20);
  noStroke(); fill(...YEL);
  for (let x = 0; x < p; x++) { let r = (((x * x) % p) * x + selA03 * x + selB03) % p; for (let y = 0; y < p; y++) if ((y * y) % p === r) circle(qx + (x + 0.5) * qc, gy + qs - (y + 0.5) * qc, Math.max(3, qc * 0.6)); }
  let tx = qx + qs + 40;
  note('y² = x³ + ' + selA03 + 'x + ' + selB03 + '　（mod ' + p + '）', tx, gy + 16, CHALK, 17);
  note('点の数 N = ' + n + '（図の点 ' + (n - 1) + ' 個 + 無限遠点 1 個）', tx, gy + 46, YEL, 15);
  note('p + 1 = ' + (p + 1) + '　　ずれ p + 1 − N = ' + (dev > 0 ? '+' : '') + fmtN(dev, 0), tx, gy + 72, CHALK, 15);
  note('2√p = ' + fmtN(2 * Math.sqrt(p), 3) + '　→　|ずれ| ≤ 2√p ' + (sing ? '（とがった曲線：対象外）' : Math.abs(dev) <= 2 * Math.sqrt(p) ? '✓' : '✗'), tx, gy + 98, sing ? DIMC : OKC, 15);
  note('数え方：x ごとに、x³ + ax + b が平方なら 2 点、', tx, gy + 134, DIMC, 13); note('0 なら 1 点、平方でなければ 0 点', tx, gy + 152, DIMC, 13);
  // 右下：ずれの分布
  let lim = 2 * Math.sqrt(p), m = Math.ceil(lim) + 2, hx = qx, hy = gy + qs + 60, hw = width - qx - 50, hh = height - hy - 90, mx = 1;
  for (let k in hist03) mx = Math.max(mx, hist03[k]);
  panelBox(hx - 10, hy - 26, hw + 20, hh + 70);
  note('ずれ p + 1 − N の分布（とがっていない全部の曲線）', hx, hy - 6, CHALK, 13);
  let bw = hw / (2 * m + 1);
  for (let d = -m; d <= m; d++) { let c = hist03[d] || 0; noStroke(); fill(...(d === dev && !sing ? YEL : SKY)); rect(hx + (d + m) * bw + 1, hy + hh - (hh - 16) * (c / mx), Math.max(1, bw - 2), (hh - 16) * (c / mx)); }
  stroke(...PINK); strokeWeight(2); for (let sg of [-1, 1]) { let lx = hx + (sg * lim + m + 0.5) * bw; line(lx, hy + 8, lx, hy + hh + 4); }
  note('−2√p', hx + (-lim + m + 0.5) * bw - 16, hy + hh + 22, PINK, 12); note('+2√p', hx + (lim + m + 0.5) * bw - 16, hy + hh + 22, PINK, 12); note('0', hx + (m + 0.5) * bw - 3, hy + hh + 22, DIMC, 12);
  note('ピンクの線の外には 1 本も棒が立たない（ハッセの定理）', hx, hy + hh + 40, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  let p = PLIST03[pIdx03], cs = gridBuf03.width / p, a = Math.floor((mouseX - 50) / cs), b = p - 1 - Math.floor((mouseY - 120) / cs);
  if (a >= 0 && a < p && b >= 0 && b < p) { selA03 = a; selB03 = b; }
}
function keyPressed() {
  if (key === RIGHT_ARROW) { pIdx03 = Math.min(PLIST03.length - 1, pIdx03 + 1); rebuild03(); }
  else if (key === LEFT_ARROW) { pIdx03 = Math.max(0, pIdx03 - 1); rebuild03(); }
  else if (key === 's' || key === 'S') saveCanvas('points_on_curves', 'png');
  return false;
}

// やってみよう
// 1. p = 17 で、点がいちばん多い曲線といちばん少ない曲線を表から探そう。ずれはいくつ？
// 2. p を大きくすると、分布の幅は p ではなく √p で広がる。p = 97 で ±2√p はいくつ？
// 3. 分布の形は平らではなく、まん中がふくらむ。なぜだろう？（ヒント：x ごとに ±1 を足すゲーム）
// 4. ★ PLIST03 に 101 や 127 を足してみよう（表のマスが小さくなる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pl = sievePrimes(100).filter((p) => p > 2), okH = true, okE = true, okSum = true, nCurves = 0, worst = 0;
  for (let p of pl) {
    let chi = legendreTable(p);
    for (let r = 0; r < p; r++) { let e = Number(modPow(r, (p - 1) / 2, p)); if ((e === p - 1 ? -1 : e) !== chi[r]) okE = false; }
    for (let a = 0; a < p; a++) {
      let tot = 0;
      for (let b = 0; b < p; b++) {
        let n = curveCount(a, b, p, chi); tot += n;
        if (!isSingular(a, b, p)) { nCurves++; let r = Math.abs(p + 1 - n) / (2 * Math.sqrt(p)); worst = Math.max(worst, r); if ((p + 1 - n) * (p + 1 - n) > 4 * p) okH = false; }
      }
      if (tot !== p * p + p) okSum = false;
    }
  }
  check('ハッセの限界 (p + 1 − N)² ≤ 4p：3 ≤ p < 100 のとがっていない曲線 ' + nCurves + ' 本すべて（|ずれ|/2√p の最大 ' + fmtN(worst, 4) + '）', okH && nCurves > 60000 && worst > 0.9);
  check('平方かどうかの表 = オイラーの規準 r^((p−1)/2) mod p（3 ≤ p < 100 の全部の r）', okE);
  check('a を止めて b を全部動かすと、点の数の合計は p² + p（各 (x, y) がちょうど 1 つの b に乗る）', okSum);
  let okB = true, nB = 0;
  for (let p of [5, 7, 11, 13]) { let chi = legendreTable(p); for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { let c = 1; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - x * x * x - a * x - b) % p === 0) c++; nB++; if (c !== curveCount(a, b, p, chi)) okB = false; } }
  check('ルジャンドル記号で数えた N = (x, y) を総当たりで数えた N（p = 5, 7, 11, 13 の ' + nB + ' 本）', okB && nB === 364);
  check('例：y² = x³ + x + 3（mod 17）の点の数は 17（総当たりと一致）', curveCount(1, 3, 17, legendreTable(17)) === 17);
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
