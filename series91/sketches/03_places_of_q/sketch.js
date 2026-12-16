// ============================================
// 03 有理数の「場所」 ─ 【古典】（オストロフスキー、1916）
// 有理数の大きさの測り方は、ふつうの絶対値（場所 ∞ と呼ぶ）と、素数 p ごとの p 進の大きさ（場所 p）がある。
// オストロフスキーの定理：有理数の絶対値は、本質的にこれで全部。1 つの数を全部の場所で測って並べると、log の合計は必ず 0。
// p をかけると、場所 p で小さくなり（log が −log p）、場所 ∞ で同じだけ大きくなる。約数の並び方（格子）はシリーズ 56
// ← → 場所（素数）を選ぶ　↑ その素数をかける　↓ その素数で割る　N 種つきの乱数で新しい数　R 1 に戻す　S 画像を保存
// ============================================

const PL03 = [2, 3, 5, 7, 11, 13];       // ★ 使う素数（場所）
const EMAX03 = 6;                        // ★ 指数の上限（−6〜6）
let exps03 = [3, 2, 0, -1, 0, 0], selP03 = 0, seed03 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fracOf03(ex) {                  // 指数の表 → 分数（BigInt）
  let n = 1n, d = 1n;
  ex.forEach((e, k) => { if (e > 0) n *= bPow(BigInt(PL03[k]), e); else d *= bPow(BigInt(PL03[k]), -e); });
  return frMake(n, d);
}
function logsOf03(ex) {                  // 各場所での log（大きさ）：[∞, p1, p2, …]
  let f = fracOf03(ex), out = [bigLn(f.n) - bigLn(f.d)];
  ex.forEach((e, k) => out.push(-frVp(f, BigInt(PL03[k])) * Math.log(PL03[k])));
  return out;
}

function draw() {
  paperBg();
  hudTitle('有理数の「場所」：1 つの数を、∞ と全部の素数で測る', '← → 場所（素数）を選ぶ　↑ その素数をかける　↓ その素数で割る　N 新しい数　R 1 に戻す　S 画像を保存', '【古典】');
  let f = fracOf03(exps03), lg = logsOf03(exps03), tot = 0; for (let v of lg) tot += v;
  note('x = ' + frStr(f) + '　=　' + (exps03.some((e) => e !== 0) ? exps03.map((e, k) => (e === 0 ? '' : PL03[k] + '^' + String(e).replace('-', '−'))).filter((s) => s).join(' · ') : '1'), 30, 118, INK, 20);
  // 場所ごとの柱
  let cw = 150, x0 = 90, zy = 400, sc = Math.min(22, 230 / Math.max(1, ...lg.map(Math.abs)));
  stroke(...INK); strokeWeight(1.5); line(x0 - 30, zy, x0 + 7 * cw + 10, zy);
  note('↑ 大きい', x0 + 7 * cw + 16, zy - 40, DIMC, 13); note('↓ 小さい', x0 + 7 * cw + 16, zy + 50, DIMC, 13);
  note('log = 0', x0 + 7 * cw + 16, zy + 5, DIMC, 13);
  for (let k = 0; k <= PL03.length; k++) {
    let x = x0 + k * cw, isSel = k === selP03 + 1, c = k === 0 ? INK : pcol(k - 1), v = lg[k];
    if (isSel) { noStroke(); fill(...GOLDC, 40); rect(x - 10, 150, cw - 30, 500, 8); }
    noStroke(); fill(...c); rect(x + 20, zy, 70, -v * sc);
    noteC(k === 0 ? '場所 ∞' : '場所 ' + PL03[k - 1], x + 55, 172, c, 18);
    noteC(k === 0 ? 'ふつうの絶対値' : PL03[k - 1] + ' 進の大きさ', x + 55, 196, DIMC, 12);
    let e = k === 0 ? 0 : exps03[k - 1];
    let vs = k === 0 ? frStr(f) : e === 0 ? '1' : e > 0 ? '1/' + bStr(bPow(BigInt(PL03[k - 1]), e)) : bStr(bPow(BigInt(PL03[k - 1]), -e));
    noteC('|x| = ' + vs, x + 55, 610, INK, vs.length > 12 ? 11 : 14);
    noteC('log = ' + fmtN(v, 3), x + 55, 632, c, 13);
  }
  // 合計
  panelBox(30, 668, 1220, 96);
  let okSum = Math.abs(tot) < 1e-9;
  note('全部の場所の log の合計 = ' + fmtN(tot, 9) + (okSum ? '　✓ いつも 0（積公式）' : '　✗'), 46, 696, okSum ? GREENC : REDC, 17);
  note('素数 p をかける（↑）と、場所 p の柱が log p だけ下がり、場所 ∞ の柱が同じだけ上がる。ほかの場所は動かない。', 46, 722, INK, 14);
  note('分数では、分子の素数（下向きの柱）と分母の素数（上向きの柱）と場所 ∞ がつり合う。ここにない素数の場所では、大きさは 1（log = 0）', 46, 746, DIMC, 14);
  drawSelfTest();
}
function mulAt03(ex, k, dir) { let out = ex.slice(); out[k] = clampv(out[k] + dir, -EMAX03, EMAX03); return out; }
function keyPressed() {
  if (key === RIGHT_ARROW) selP03 = (selP03 + 1) % PL03.length;
  else if (key === LEFT_ARROW) selP03 = (selP03 + PL03.length - 1) % PL03.length;
  else if (key === UP_ARROW) exps03 = mulAt03(exps03, selP03, 1);
  else if (key === DOWN_ARROW) exps03 = mulAt03(exps03, selP03, -1);
  else if (key === 'r' || key === 'R') exps03 = PL03.map(() => 0);
  else if (key === 'n' || key === 'N') { seedRng(300 + seed03++); exps03 = PL03.map(() => rndBetween(-3, 3)); }
  else if (key === 's' || key === 'S') saveCanvas('places_of_q', 'png');
  return false;
}
function mousePressed() { for (let k = 0; k < PL03.length; k++) if (inBox(mouseX, mouseY, 90 + (k + 1) * 150 - 10, 150, 120, 500)) selP03 = k; }

// やってみよう
// 1. R で 1 に戻し、2 を 3 回かけよう。場所 2 と場所 ∞ の柱はどう動く？
// 2. 場所 ∞ の柱が 0（|x| = 1）で、ほかの柱が 0 でない数は作れる？（作れないことを台帳で説明しよう）
// 3. 分子が 3 のべき、分母が 5 のべきで、ふつうの大きさが 1 に近い数を作ろう（例：3^3 / 5^2 = 27/25）
// 4. ★ PL03 に 17 を足すと、場所が 1 つ増える

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(91); let okSum = true, okExact = true, worst = 0, nonTrivial = 0;
  for (let t = 0; t < 200; t++) {
    let ex = PL03.map(() => rndBetween(-EMAX03, EMAX03)), lg = logsOf03(ex), tot = 0; for (let v of lg) tot += v;
    worst = Math.max(worst, Math.abs(tot)); if (Math.abs(tot) > 1e-9) okSum = false;
    let f = fracOf03(ex); ex.forEach((e, k) => { if (frVp(f, BigInt(PL03[k])) !== e) okExact = false; });
    if (ex.some((e) => e > 0) && ex.some((e) => e < 0)) nonTrivial++;
  }
  check('種つきの 200 個の数：全部の場所の log の合計 = 0（いちばん大きいずれ ' + worst.toExponential(1) + '）', okSum && nonTrivial > 150);
  check('分数にしてから測った付値が、指数の表と一致（約分で消えない）', okExact);
  let a = [3, 2, 0, -1, 0, 0], b = mulAt03(a, 2, 1), la = logsOf03(a), lb = logsOf03(b), moved = 0;
  for (let k = 0; k < la.length; k++) if (Math.abs(la[k] - lb[k]) > 1e-12) moved++;
  check('5 をかけると、動くのは場所 5 と場所 ∞ の 2 つだけ（−log 5 と +log 5）', moved === 2 && near(lb[0] - la[0], Math.log(5), 1e-12) && near(lb[3] - la[3], -Math.log(5), 1e-12));
  let f0 = fracOf03(a);
  check('2³·3² / 7 = 72 / 7：|x|_2 = 1/8、|x|_3 = 1/9、|x|_7 = 7', f0.n === 72n && f0.d === 7n && near(la[1], -Math.log(8), 1e-12) && near(la[4], Math.log(7), 1e-12));
  check('指数は −' + EMAX03 + '〜' + EMAX03 + ' に切りそろえる', mulAt03([6, 0, 0, 0, 0, 0], 0, 1)[0] === 6 && mulAt03([-6, 0, 0, 0, 0, 0], 0, -1)[0] === -6);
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
