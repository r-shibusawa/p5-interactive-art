// ============================================
// 01 積公式 ─ 【古典】
// 0 でない整数 n について、ふつうの大きさ |n| と、全部の素数での p 進の大きさをかけると、ちょうど 1 になる：
//   |n| × Π_p |n|_p = 1　　例：72 × (1/8) × (1/9) = 1
// log を取ると Σ_p v_p(n)·log p = log |n|（log は自然対数）。素数ごとの「割れ方」の合計が、ふつうの大きさとつり合う。
// 分数 a / b でも成り立つ（分母の素数は付値が負になる）。この「台帳」が、このシリーズ全体の型になる
// 数字 数を打つ　/ 分数にする　Backspace 1 文字消す　− 符号　↑ ↓ 1 ずつ変える　N 種つきの乱数で新しい数　S 画像を保存
// ============================================

const MAXLEN01 = 9;                      // ★ 打てる桁数（分子・分母それぞれ）
let numStr01 = '72', denStr01 = '', inDen01 = false, neg01 = false, seed01 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function current01() {                   // 今の数（分数）。0 や分母 0 なら null
  let n = BigInt(numStr01 || '0'), d = BigInt(denStr01 || '1');
  if (n === 0n || d === 0n) return null;
  return frMake(neg01 ? -n : n, d);
}
function ledgerOf(f) {                   // 台帳：素数ごとの [p, 付値, 付値 × log p] と、ふつうの大きさの log
  let rows = frPrimes(f).map((p) => { let v = frVp(f, p); return { p, v, w: v * Math.log(Number(p)) }; });
  let sum = 0; for (let r of rows) sum += r.w;
  return { rows, sum, size: bigLn(bAbs(f.n)) - bigLn(f.d) };
}

function draw() {
  paperBg();
  hudTitle('積公式：素数ごとの割れ方の合計 = ふつうの大きさ', '数字 数を打つ　/ 分数にする　Backspace 消す　− 符号　↑ ↓ 1 ずつ変える　N 新しい数　S 画像を保存', '【古典】');
  // 入力
  stroke(...GREENC); strokeWeight(2); fill(...PANEL); rect(30, 100, 520, 46, 6);
  let shown = (neg01 ? '−' : '') + numStr01 + (inDen01 ? ' / ' + denStr01 : '');
  noStroke(); fill(...INK); textSize(24); textAlign(LEFT, CENTER); text('x = ' + shown + (frameCount % 60 < 30 ? '｜' : ''), 44, 123); textAlign(LEFT, BASELINE);
  let f = current01();
  if (!f) { note('0 でない数を打とう（0 は全部の素数で何回でも割れるので、台帳に書けない）', 30, 190, REDC, 16); drawSelfTest(); return; }
  let lg = ledgerOf(f);
  note('約分すると x = ' + frStr(f), 570, 128, DIMC, 15);
  // 式
  let parts = lg.rows.map((r) => '|x|_' + r.p + ' = ' + (r.v === 0 ? '1' : r.v > 0 ? '1/' + bStr(bPow(r.p, r.v)) : bStr(bPow(r.p, -r.v))));
  note('|x| = ' + frStr(frMake(bAbs(f.n), f.d)) + (parts.length ? '　　' + parts.join('　') : ''), 30, 182, INK, 16);
  note('全部かけると 1（積公式）。log を取ると、下の 2 本の棒の長さが同じになる', 30, 208, GREENC, 15);
  // 棒グラフの台帳
  let rh = Math.min(46, 360 / (lg.rows.length + 3)), x0 = 640, sc = Math.min(60, 520 / Math.max(1e-9, Math.max(Math.abs(lg.size), ...lg.rows.map((r) => Math.abs(r.w)), 1))), y = 270;
  stroke(...INK); strokeWeight(1.5); line(x0, 244, x0, 262 + (Math.max(1, lg.rows.length) + 2) * rh);
  note('← 分母にある（付値が負）', x0 - 200, 240, DIMC, 13); note('分子にある（付値が正）→', x0 + 16, 240, DIMC, 13);
  let acc = 0;
  lg.rows.forEach((r, k) => {
    let c = pcol(k);
    noStroke(); fill(...c); rect(x0, y, r.w * sc, rh * 0.56);
    note('p = ' + r.p, 40, y + 19 - (46 - rh) * 0.2, c, 16); note('付値 v_p(x) = ' + String(r.v).replace('-', '−'), 130, y + 19 - (46 - rh) * 0.2, INK, 15);
    note('v_p · log p = ' + fmtN(r.w, 4), 320, y + 19 - (46 - rh) * 0.2, INK, 15);
    acc += r.w; y += rh;
  });
  if (!lg.rows.length) { note('素数が 1 つもない（x = ±1）。どの大きさも 1', 40, y + 19 - (46 - rh) * 0.2, DIMC, 15); y += rh; }
  // 合計：素数ごとの棒をつないだもの
  let xx = x0; y += 10;
  note('素数の合計', 40, y + 19 - (46 - rh) * 0.2, INK, 16); note('Σ v_p · log p = ' + fmtN(lg.sum, 6), 320, y + 19 - (46 - rh) * 0.2, INK, 15);
  let pos = lg.rows.filter((r) => r.w > 0), ngs = lg.rows.filter((r) => r.w < 0);
  for (let r of pos) { noStroke(); fill(...pcol(lg.rows.indexOf(r))); rect(xx, y, r.w * sc, rh * 0.56); xx += r.w * sc; }
  for (let r of ngs) { noStroke(); fill(...pcol(lg.rows.indexOf(r)), 120); rect(xx + r.w * sc, y + rh * 0.13, -r.w * sc, rh * 0.3); xx += r.w * sc; }
  stroke(...INK); strokeWeight(2); line(xx, y - 4, xx, y + rh * 0.65);
  y += rh;
  note('ふつうの大きさ', 40, y + 19 - (46 - rh) * 0.2, INK, 16); note('log |x| = ' + fmtN(lg.size, 6), 320, y + 19 - (46 - rh) * 0.2, INK, 15);
  noStroke(); fill(...INK); rect(x0, y, lg.size * sc, rh * 0.56);
  stroke(...INK); strokeWeight(2); line(x0 + lg.size * sc, y - rh - 4, x0 + lg.size * sc, y + rh * 0.65);
  let okEq = Math.abs(lg.sum - lg.size) < 1e-9;
  note(okEq ? '✓ 2 本の棒の右はしが、ぴったり同じ（差 ' + Math.abs(lg.sum - lg.size).toExponential(1) + '）' : '✗ 合わない', 660, y + rh + 14, okEq ? GREENC : REDC, 16);
  panelBox(30, 690, 1220, 74);
  note('台帳の読み方：素数 p での「節約」v_p(x)·log p を全部の素数で足すと、ふつうの大きさ log |x| で、ちょうど支払われる。', 46, 718, INK, 15);
  note('整数（足のないテンソル）では等号。行列やテンソルでは不等号になる（08）。濃い棒 = 正の付値、うすい棒 = 負の付値（引き返す）', 46, 744, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  let cur = inDen01 ? denStr01 : numStr01;
  if (key >= '0' && key <= '9' && key.length === 1) { if (cur.length < MAXLEN01) cur = cur === '0' ? key : cur + key; }
  else if (key === BACKSPACE) { if (inDen01 && cur === '') inDen01 = false; else cur = cur.slice(0, -1); }
  else if (key === '/') { inDen01 = true; return false; }
  else if (key === '-') { neg01 = !neg01; return false; }
  else if (key === UP_ARROW || key === DOWN_ARROW) { let v = BigInt(cur || '0') + (key === UP_ARROW ? 1n : -1n); if (v < 0n) v = 0n; if (v.toString().length <= MAXLEN01) cur = v.toString(); }
  else if (key === 'n' || key === 'N') { seedRng(1000 + seed01++); numStr01 = String(randomSmooth01()); denStr01 = String(randomSmooth01()); inDen01 = true; return false; }
  else if (key === 's' || key === 'S') { saveCanvas('product_formula', 'png'); return false; }
  else return false;
  if (inDen01) denStr01 = cur; else numStr01 = cur;
  return false;
}
function randomSmooth01() { let v = 1, ps = [2, 2, 3, 3, 5, 7, 11, 13]; for (let k = 0; k < 4; k++) v *= ps[rndInt(ps.length)]; return v; }   // 小さい素数 4 個の積

// やってみよう
// 1. 72 の台帳を読もう。2 の棒と 3 の棒をつなぐと、log 72 の棒と同じ長さになる
// 2. 「/」を押して分母に 10 を打つと、棒はどう変わる？（分母の素数は左向き）
// 3. 素数（たとえば 97）を打つと、棒は 1 本だけ。2 のべき（1024）では？
// 4. N で新しい分数を出し、約分で消える素数がどれかを予想してから台帳を見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, worst = 0;
  for (let n = 1; n <= 2000; n++) { let lg = ledgerOf(frMake(BigInt(n), 1n)), back = 1n; for (let r of lg.rows) back *= bPow(r.p, r.v); worst = Math.max(worst, Math.abs(lg.sum - Math.log(n))); if (back !== BigInt(n)) ok = false; }
  check('n = 1〜2000：素因数をかけ戻すと n（ぴったり）、Σ v_p·log p = log n（誤差 ' + worst.toExponential(1) + '）', ok && worst < 1e-9);
  let l72 = ledgerOf(frMake(72n, 1n));
  check('72 = 2³ × 3²：72 × (1/8) × (1/9) = 1', l72.rows.length === 2 && l72.rows[0].v === 3 && l72.rows[1].v === 2 && 72n === 8n * 9n);
  seedRng(91); let okF = true, mixed = 0;
  for (let t = 0; t < 50; t++) {
    let a = BigInt(rndBetween(1, 5000)), b = BigInt(rndBetween(1, 5000)), f = frMake(rndInt(2) ? a : -a, b), lg = ledgerOf(f), nn = 1n, dd = 1n;
    for (let r of lg.rows) { if (r.v > 0) nn *= bPow(r.p, r.v); else dd *= bPow(r.p, -r.v); if (r.v < 0) mixed++; }
    if (nn !== bAbs(f.n) || dd !== f.d || Math.abs(lg.sum - lg.size) > 1e-9) okF = false;
  }
  check('種つきの分数 50 個：正の付値の積 = 分子、負の付値の積 = 分母、合計 = log |x|（負の付値 ' + mixed + ' 個）', okF && mixed > 20);
  let f2 = frMake(-360n, 84n);
  check('−360 / 84 = −30 / 7：v_2 = 1、v_3 = 1、v_5 = 1、v_7 = −1', f2.n === -30n && f2.d === 7n && frVp(f2, 2n) === 1 && frVp(f2, 7n) === -1);
  check('とても大きな数の log：log(10^40) = 40·log 10', near(bigLn(bPow(10n, 40)), 40 * Math.LN10, 1e-9));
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
// ---- 分数（分子・分母とも BigInt、いつも約分して分母は正）
function frMake(n, d) { if (d === 0n) return null; if (d < 0n) { n = -n; d = -d; } let g = bGcd(n, d) || 1n; return { n: n / g, d: d / g }; }
function frMul(a, b) { return frMake(a.n * b.n, a.d * b.d); }
function frVp(f, p) { return vpOf(f.n, p) - vpOf(f.d, p); }      // 分数の付値：分子の付値 − 分母の付値（負にもなる）
function frStr(f) { return f.d === 1n ? bStr(f.n) : bStr(f.n) + ' / ' + bStr(f.d); }
function frPrimes(f) {                 // 分子か分母を割る素数（小さい順、BigInt）
  let s = factorBig(f.n).concat(factorBig(f.d)).map((e) => e[0]);
  s.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return s.filter((v, i) => i === 0 || v !== s[i - 1]);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
