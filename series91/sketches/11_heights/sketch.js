// ============================================
// 11 高さ ─ 【古典】（ディオファントス幾何の基本の道具）／テンソルとのつながりは【読み】
// 有理数の点 x = (x_0 : x_1 : x_2)（全体を同じ数でかけても同じ点とみなす）の「複雑さ」を、全部の場所で測って足したものが高さ：
//   h(x) = Σ_v log max_i |x_i|_v　（v は ∞ と全部の素数）
// 積公式のおかげで、全体を c 倍しても h は変わらない。分母をはらって共通の約数で割った整数の組にすると、h = log(いちばん大きい成分)。
// Eto の解説による読み方では、足が全部 1 点にあるテンソルでは 08 の台帳が「（成分の組の）高さ ≥ 0」になる
// クリック 成分を選ぶ　↑ ↓ 成分を 1 ずつ変える　← → かける数 c を変える　N 種つきの乱数で新しい点　S 画像を保存
// ============================================

const SCALARS11 = [[1, 1], [2, 1], [6, 1], [1, 2], [1, 6], [10, 3], [3, 10], [-7, 4]];   // ★ かける数 c（分子, 分母）
const EMAX11 = 60;                       // ★ 成分の上限
let vec11 = [6, 10, 15], selI11 = 0, cIdx11 = 5, seed11 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function scaled11(v, c) { return v.map((x) => frMake(BigInt(x) * BigInt(c[0]), BigInt(c[1]))); }   // c·x（分数の組）
function localLogs11(ys) {               // 場所ごとの log max_i |y_i|_v → { inf, rows: [{ p, v }] }（0 の成分は飛ばす）
  let nz = ys.filter((y) => y.n !== 0n); if (!nz.length) return null;
  let ps = [], inf = -Infinity;
  for (let y of nz) { inf = Math.max(inf, bigLn(bAbs(y.n)) - bigLn(y.d)); for (let p of frPrimes(y)) if (!ps.some((q) => q === p)) ps.push(p); }
  ps.sort((a, b) => (a < b ? -1 : 1));
  let rows = ps.map((p) => { let mn = Infinity; for (let y of nz) mn = Math.min(mn, frVp(y, p)); return { p, minv: mn, v: -mn * Math.log(Number(p)) }; });
  return { inf, rows };
}
function height11(ys) { let L = localLogs11(ys); if (!L) return null; let h = L.inf; for (let r of L.rows) h += r.v; return h; }
function primitive11(v) { let g = 0n; for (let x of v) g = bGcd(g, BigInt(x)); return g === 0n ? null : v.map((x) => BigInt(x) / g); }   // 共通の約数で割った整数の組
function height2of11(v) { let pr = primitive11(v); if (!pr) return null; let s = 0n; for (let x of pr) s += x * x; return 0.5 * bigLn(s); }   // ∞ での測り方を「2 乗の和の平方根」にした高さ

function draw() {
  paperBg();
  hudTitle('高さ：点の複雑さを、全部の場所で測って足す', 'クリック 成分を選ぶ　↑ ↓ 成分を変える　← → かける数 c を変える　N 新しい点　S 画像を保存', '【古典】 【読み】');
  let c = SCALARS11[cIdx11], ys = scaled11(vec11, c), L = localLogs11(ys);
  note('整数の組 x =', 56, 142, INK, 16);
  for (let i = 0; i < 3; i++) {
    stroke(...(i === selI11 ? GOLDC : LINEC)); strokeWeight(i === selI11 ? 3 : 1); fill(...PANEL); rect(180 + i * 90, 114, 76, 44, 6);
    noteC(String(vec11[i]).replace('-', '−'), 218 + i * 90, 136, INK, 20);
  }
  note('かける数 c = ' + frStr(frMake(BigInt(c[0]), BigInt(c[1]))), 480, 142, GREENC, 18);
  note('c·x = ( ' + ys.map(frStr).join(' ,  ') + ' )', 56, 192, INK, 18);
  if (!L) { note('全部 0 の組は点を表さない。どれかの成分を変えよう', 56, 240, REDC, 16); drawSelfTest(); return; }
  // 場所ごとの柱
  let cols = [{ lab: '場所 ∞', v: L.inf, col: INK, sub: 'max |y_i|' }].concat(L.rows.slice(0, 8).map((r, k) => ({ lab: '場所 ' + r.p, v: r.v, col: pcol(k), sub: 'min v_p = ' + String(r.minv).replace('-', '−') })));
  let zy = 400, cw = Math.min(120, 820 / cols.length), sc = Math.min(40, 150 / Math.max(1, ...cols.map((e) => Math.abs(e.v)))), x0 = 70;
  stroke(...INK); strokeWeight(1.5); line(x0 - 20, zy, x0 + cols.length * cw + 10, zy);
  cols.forEach((e, k) => {
    let x = x0 + k * cw;
    noStroke(); fill(...e.col); rect(x + cw * 0.2, zy, cw * 0.5, -e.v * sc);
    noteC(e.lab, x + cw * 0.45, 236, e.col, 15); noteC(e.sub, x + cw * 0.45, 572, DIMC, 12); noteC('log max = ' + fmtN(e.v, 3), x + cw * 0.45, 592, e.col, 12);
  });
  // 高さ
  let h = height11(ys), pr = primitive11(vec11), hp = bigLn(pr.reduce((m, x) => (bAbs(x) > m ? bAbs(x) : m), 0n)), h2 = height2of11(vec11);
  panelBox(920, 220, 330, 390);
  note('高さ h = 全部の柱の合計', 936, 250, INK, 15);
  note('h(c·x) = ' + fmtN(h, 6), 936, 286, GREENC, 22);
  note('c を変えても（← →）柱は動くが、', 936, 322, DIMC, 14); note('合計は変わらない（積公式）', 936, 344, DIMC, 14);
  note('約分した整数の組：', 936, 384, INK, 14);
  note('( ' + pr.map(bStr).join(' , ') + ' )', 936, 410, INK, 17);
  note('log(いちばん大きい成分) = ' + fmtN(hp, 6), 936, 440, Math.abs(hp - h) < 1e-9 ? GREENC : REDC, 14);
  note(Math.abs(hp - h) < 1e-9 ? '✓ 高さと同じ' : '✗', 936, 464, GREENC, 14);
  note('∞ を「2 乗の和の平方根」で測ると', 936, 506, INK, 14);
  note('h₂ = ' + fmtN(h2, 6) + '（≥ h ≥ 0）', 936, 532, GOLDC, 16);
  note('どちらも 0 以上', 936, 558, DIMC, 13);
  panelBox(30, 640, 1220, 124);
  note('約分した分数 a / b は、点 (a : b) とみなすと高さ log max(|a|, |b|)。「分子と分母の大きいほう」で複雑さを測る。', 46, 668, INK, 15);
  note('場所 p の柱 = −(成分の p 進付値のいちばん小さいもの)·log p。全成分が p で割れると下向き、分母に p があると上向き。', 46, 694, INK, 15);
  note('高さは、点の取り方（c 倍）によらず、0 以上。数の世界を広げても同じ式で定義できる（14）。', 46, 720, GREENC, 15);
  note('Eto の解説による読み方：足が全部 1 点にあるテンソルでは H = 0 で、08 の台帳の不等式は「成分の組の高さ h₂ ≥ 0」と同じ形になる', 46, 744, GOLDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) vec11[selI11] = clampv(vec11[selI11] + 1, -EMAX11, EMAX11);
  else if (key === DOWN_ARROW) vec11[selI11] = clampv(vec11[selI11] - 1, -EMAX11, EMAX11);
  else if (key === RIGHT_ARROW) cIdx11 = (cIdx11 + 1) % SCALARS11.length;
  else if (key === LEFT_ARROW) cIdx11 = (cIdx11 + SCALARS11.length - 1) % SCALARS11.length;
  else if (key === 'n' || key === 'N') { seedRng(1100 + seed11++); let g = rndBetween(1, 6); vec11 = [0, 0, 0].map(() => g * rndBetween(-9, 9)); }
  else if (key === 's' || key === 'S') saveCanvas('heights', 'png');
  return false;
}
function mousePressed() { for (let i = 0; i < 3; i++) if (inBox(mouseX, mouseY, 180 + i * 90, 114, 76, 44)) selI11 = i; }

// やってみよう
// 1. (6, 10, 15) は共通の約数がない。c = 1 のとき、素数の柱が全部 0 なのを確かめよう
// 2. ← → で c を変えると、どの柱が動く？ 合計が変わらないことを数字で追おう
// 3. 成分を (12, 18, 30) にすると、高さは (2, 3, 5) と同じ。なぜ？
// 4. 高さが log 3 以下の点（成分が −3〜3 の約分した組）は何個くらいある？（有限個しかないのが大事な性質）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(91); let okInv = true, okPrim = true, okPos = true, okH2 = true, cnt = 0, worst = 0, moved = 0;
  for (let t = 0; t < 100; t++) {
    let g = rndBetween(1, 6), v = [0, 0, 0].map(() => g * rndBetween(-20, 20)); if (v.every((x) => x === 0)) v[0] = 1;
    let pr = primitive11(v), hp = bigLn(pr.reduce((m, x) => (bAbs(x) > m ? bAbs(x) : m), 0n)), h1 = height11(scaled11(v, [1, 1]));
    for (let c of SCALARS11) { let hc = height11(scaled11(v, c)); cnt++; worst = Math.max(worst, Math.abs(hc - hp)); if (!near(hc, hp, 1e-9)) okInv = false; if (hc < -1e-9) okPos = false; }
    if (!near(h1, hp, 1e-9)) okPrim = false;
    let l1 = localLogs11(scaled11(v, [1, 1])), l2 = localLogs11(scaled11(v, [10, 3])); if (!near(l1.inf, l2.inf, 1e-9)) moved++;
    if (height2of11(v) < hp - 1e-12) okH2 = false;
  }
  check('種つきの点 100 個 × かける数 ' + SCALARS11.length + ' 個：h(c·x) = h(x)（いちばん大きいずれ ' + worst.toExponential(1) + '）', okInv && cnt === 800);
  check('場所 ∞ の柱は c で動く（動いた点 ' + moved + ' 個）のに、合計は同じ', moved === 100);
  check('高さ = log(約分した整数の組のいちばん大きい成分)', okPrim);
  check('高さは 0 以上。2 乗の和の平方根で測った h₂ は h 以上', okPos && okH2);
  check('(6, 10, 15)：高さ log 15。(12, 18, 30) と (2, 3, 5)：どちらも log 5', near(height11(scaled11([6, 10, 15], [1, 1])), Math.log(15), 1e-12) && near(height11(scaled11([12, 18, 30], [1, 1])), Math.log(5), 1e-12) && near(height11(scaled11([2, 3, 5], [-7, 4])), Math.log(5), 1e-12));
  check('全部 0 の組は null', height11(scaled11([0, 0, 0], [1, 1])) === null && primitive11([0, 0, 0]) === null);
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
