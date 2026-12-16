// ============================================
// 09 桁と 2 つの素数 ─ 合同式は【古典】（フェルマーの小定理）／役割の分け方は【主張】
// 【主張】OpenAI の原稿の筋書きでは、数える素数 p（たくさん）とは別に、補助の素数 q を 1 つ決める。
//   ・重複度 m は q のべき（m = q^u）にとる。すると全部の整数 b で b^m ≡ b（mod q）。m 乗しても q で割ったあまりは変わらない
//   ・出力は y = Y0 + q^m·Y1。Y0 は q 進法の「ふつうの m 桁」、Y1 は「余分な A 桁」。大きさは log y ≤ (m + A)·log q
//   ・p（≠ q）にとって q^m は割り切れない数（単数）。p での割り切れ（タグ）は y 全体で考える。q では「余分な桁の情報」を測る
// このスケッチは、合同式と q 進法の表示だけを正確な整数（BigInt）で確かめる
// ← → q　↑ ↓ u（m = q^u）　A / Z 余分な桁の数　N 新しい数　S 画像を保存
// ============================================

const QLIST09 = [3, 5, 7];               // ★ 補助の素数 q の候補
let qIdx09 = 0, uExp09 = 2, extra09 = 3, seed09 = 92, num09 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  makeNumber09();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeOutput(q, m, aa, seed) {    // 種から Y0（m 桁）と Y1（A 桁）を作る：桁を下から 1 つずつ引く（Y0 の m 個 → Y1 の A 個の順）
  seedRng(seed);
  let lowDigits = [], highDigits = [], bq = BigInt(q), y0 = 0n, y1 = 0n;
  for (let i = 0; i < m; i++) lowDigits.push(rndInt(q));
  for (let i = 0; i < aa; i++) highDigits.push(i === aa - 1 ? 1 + rndInt(q - 1) : rndInt(q));   // いちばん上の桁は 0 にしない
  for (let i = m - 1; i >= 0; i--) y0 = y0 * bq + BigInt(lowDigits[i]);
  for (let i = aa - 1; i >= 0; i--) y1 = y1 * bq + BigInt(highDigits[i]);
  return { q, m, aa, y0, y1, y: y0 + bq ** BigInt(m) * y1, lowDigits, highDigits };
}
function makeNumber09() { let q = QLIST09[qIdx09]; num09 = makeOutput(q, Math.pow(q, uExp09), extra09, seed09); }

function draw() {
  boardBg();
  let q = QLIST09[qIdx09], m = num09.m, aa = num09.aa;
  hudTitle('桁と 2 つの素数：補助の素数 q = ' + q + '、重複度 m = q^' + uExp09 + ' = ' + m, '← → q　↑ ↓ u（m = q^u）　A / Z 余分な桁の数　N 新しい数　S 画像を保存', '合同式は【古典】／役割の分け方は【主張】');
  // 上：b^m ≡ b
  let x0 = 50, y0 = 118; panelBox(x0, y0, width - 100, 170);
  note('m が q のべきなら、b^m を q で割ったあまりは b のまま（下の段は、q のべきでない m + 1 乗）', x0 + 16, y0 + 26, CHALK, 14);
  let cw = Math.min(64, (width - 320) / q);
  ['b', 'b^' + m + ' mod ' + q, 'b^' + (m + 1) + ' mod ' + q].forEach((s, i) => note(s, x0 + 16, y0 + 62 + i * 34, [DIMC, YEL, DIMC][i], 14));
  for (let b = 0; b < q; b++) {
    let x = x0 + 180 + b * cw, r1 = Number(modPow(b, m, q)), r2 = Number(modPow(b, m + 1, q));
    note(String(b), x + 8, y0 + 62, CHALK, 15);
    noStroke(); fill(...(r1 === b ? OKC : BADC)); rect(x, y0 + 78, cw - 6, 24, 4); fill(...BOARD); textSize(14); textAlign(CENTER, CENTER); text(r1, x + (cw - 6) / 2, y0 + 90);
    fill(...(r2 === b ? [60, 96, 84] : [104, 64, 70])); rect(x, y0 + 112, cw - 6, 24, 4); fill(...CHALK); text(r2, x + (cw - 6) / 2, y0 + 124); textAlign(LEFT, BASELINE);
  }
  note('→ 桁（0〜q − 1 の数）は、m 乗しても q で割ったあまりが変わらない。「m 重にしても、q で見た情報は 1 つぶん」', x0 + 16, y0 + 158, DIMC, 13);
  // 中：y の q 進表示
  let y1 = y0 + 200; panelBox(x0, y1, width - 100, 210);
  note('出力 y = Y0 + q^m·Y1 を q 進法で書く（右が下の桁）：ふつうの m = ' + m + ' 桁（水色）+ 余分な A = ' + aa + ' 桁（黄色）', x0 + 16, y1 + 26, CHALK, 14);
  let maxCells = Math.floor((width - 200) / 26), showLow = Math.min(m, maxCells - aa - 2), cut = m - showLow, cx = x0 + 20, cy = y1 + 48;
  for (let i = aa - 1; i >= 0; i--) { noStroke(); fill(...YEL); rect(cx, cy, 22, 30, 3); fill(...BOARD); textSize(15); textAlign(CENTER, CENTER); text(num09.highDigits[i], cx + 11, cy + 15); cx += 26; }
  cx += 8;
  if (cut > 0) { fill(...DIMC); textSize(13); textAlign(LEFT, CENTER); text('…（' + cut + ' 桁）…', cx, cy + 15); cx += 104; }
  for (let i = showLow - 1; i >= 0; i--) { noStroke(); fill(...SKY); rect(cx, cy, 22, 30, 3); fill(...BOARD); textSize(15); textAlign(CENTER, CENTER); text(num09.lowDigits[i], cx + 11, cy + 15); cx += 26; }
  textAlign(LEFT, BASELINE);
  let ys = num09.y.toString(), ly = bigLog(num09.y), lq = Math.log(q);
  note('y = ' + (ys.length > 70 ? ys.slice(0, 40) + '…（10 進法で ' + ys.length + ' けた）' : ys), x0 + 16, y1 + 108, DIMC, 13);
  let sc = (width - 440) / ((m + aa) * lq);
  note('大きさ log y = ' + fmtN(ly, 3), x0 + 16, y1 + 140, CHALK, 14); noStroke(); fill(...CHALK); rect(x0 + 250, y1 + 128, ly * sc, 14);
  note('上限 (m + A)·log q = ' + fmtN((m + aa) * lq, 3), x0 + 16, y1 + 166, DIMC, 14);
  fill(...SKY); rect(x0 + 250, y1 + 154, m * lq * sc, 14); fill(...YEL); rect(x0 + 250 + m * lq * sc, y1 + 154, aa * lq * sc, 14);
  note('ふつうの桁 m·log q = ' + fmtN(m * lq, 2) + '　／　余分な桁 A·log q = ' + fmtN(aa * lq, 2) + '（全体の ' + fmtN((100 * aa) / (m + aa), 1) + ' %）', x0 + 16, y1 + 194, DIMC, 13);
  // 下：2 つの素数の役割
  let y2 = y1 + 232, hw = (width - 120) / 2; panelBox(x0, y2, hw, height - y2 - 40); panelBox(x0 + hw + 20, y2, hw, height - y2 - 40);
  let pOther = q === 3 ? 5 : 3;
  note('数える素数 p（q 以外。例：p = ' + pOther + '）', x0 + 16, y2 + 26, SKY, 15);
  ['q^m を p で割ったあまり = ' + modPow(q, m, pOther) + '（0 でない）', '→ p にとって q^m は「割り切れない数」。', '　 余分な桁 Y1 を p で捨てることはできない', '【主張】だから y の全部の部分が、p での', '　 割り切れ（タグ）を m 個ずつ持つ必要がある'].forEach((s, i) => note(s, x0 + 16, y2 + 54 + i * 21, i >= 3 ? YEL : DIMC, 13));
  note('補助の素数 q = ' + q, x0 + hw + 36, y2 + 26, YEL, 15);
  ['y を q で割ったあまり = いちばん下の桁 = ' + num09.y % BigInt(q), 'y を q^m で割ったあまり = Y0（ふつうの桁の全部）', '余分な桁 Y1 は q^m より上にある', '【主張】証明は「余分な桁が q で見てどれだけ', '　 新しい情報を持てるか」を上と下からはさむ（15）'].forEach((s, i) => note(s, x0 + hw + 36, y2 + 54 + i * 21, i >= 3 ? YEL : DIMC, 13));
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) qIdx09 = Math.min(QLIST09.length - 1, qIdx09 + 1);
  else if (key === LEFT_ARROW) qIdx09 = Math.max(0, qIdx09 - 1);
  else if (key === UP_ARROW) uExp09 = Math.min(3, uExp09 + 1);
  else if (key === DOWN_ARROW) uExp09 = Math.max(1, uExp09 - 1);
  else if (key === 'a' || key === 'A') extra09 = Math.min(8, extra09 + 1);
  else if (key === 'z' || key === 'Z') extra09 = Math.max(1, extra09 - 1);
  else if (key === 'n' || key === 'N') seed09++;
  else if (key === 's' || key === 'S') { saveCanvas('digits_and_two_primes', 'png'); return false; }
  makeNumber09();
  return false;
}

// やってみよう
// 1. 上の表で、b^m の段が全部緑（b と同じ）になるのを q = 3, 5, 7 で確かめよう。下の段（m + 1 乗）は？
// 2. u を上げると m = q^u は急にふえる。余分な桁 A·log q が全体に占める割合はどうなる？
// 3. なぜ m を「q のべき」にするのか。m = 10 だと上の表はどうなるか、コンソールで modPow(2, 10, 3) を試そう
// 4. 余分な桁は大きさのうえではほとんど無料。では、その桁が運ぶ「情報」は無料だろうか？（10・11・15 へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okP = true, nP = 0;
  for (let q of QLIST09) for (let u = 1; u <= 3; u++) for (let b = 0; b <= 50; b++) { nP++; if (modPow(b, BigInt(q) ** BigInt(u), q) !== BigInt(b % q)) okP = false; }
  check('b^(q^u) ≡ b（mod q）：q = 3, 5, 7、u = 1, 2, 3、b = 0〜50 の ' + nP + ' 組', okP && nP === 459);
  check('q のべきでない指数では成り立たない例：2^4 = 16 ≡ 1（mod 3）は 2 とちがう', modPow(2, 4, 3) === 1n);
  let okD = true, okS = true, okU = true;
  for (let q of QLIST09) for (let u = 1; u <= 2; u++) for (let sd = 1; sd <= 5; sd++) {
    let m = Math.pow(q, u), o = makeOutput(q, m, 3, sd), bq = BigInt(q), ds = digitsBase(o.y, q), back = 0n;
    for (let i = ds.length - 1; i >= 0; i--) back = back * bq + BigInt(ds[i]);
    if (back !== o.y || ds.length !== m + 3 || ds.slice(0, m).join() !== o.lowDigits.join() || ds.slice(m).join() !== o.highDigits.join()) okD = false;
    if (o.y % bq ** BigInt(m) !== o.y0 || o.y / bq ** BigInt(m) !== o.y1 || o.y >= bq ** BigInt(m + 3)) okS = false;
    if (bigLog(o.y) > (m + 3) * Math.log(q) + 1e-9) okS = false;
    for (let p of [2, 3, 5, 7, 11]) if (p !== q && modPow(q, m, p) === 0n) okU = false;
  }
  check('y を q 進法の桁にして戻すと y、下の m 桁が Y0、上の A 桁が Y1（30 個の数で）', okD);
  check('y mod q^m = Y0、y ÷ q^m = Y1、y < q^(m + A)、log y ≤ (m + A)·log q', okS);
  check('p ≠ q なら q^m は p で割り切れない（p = 2, 3, 5, 7, 11）', okU);
  let a = makeOutput(5, 25, 3, 7), b = makeOutput(5, 25, 3, 7), c = makeOutput(5, 25, 3, 8);
  check('同じ種なら同じ数、種がちがえばちがう数', a.y === b.y && a.y !== c.y);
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
