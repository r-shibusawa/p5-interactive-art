// ============================================
// 14 数の世界を広げる：ガウス整数 ─ 【古典】
// ガウス整数 = a + b·i（a, b は整数、i² = −1）。ここでは素数 p の運命が 3 通りに分かれる：
//   分かれる（p を 4 で割って 1 余る：p = (a + bi)(a − bi)、p = a² + b²）／そのまま（4 で割って 3 余る）／重なる（2 = −i·(1 + i)²）
// ガウス整数の素数 π ごとに「場所」があり、大きさは |α|_π = N(π)^(−v_π(α))（N はノルム a² + b²）。積公式も同じ形：
//   N(α) × Π_π |α|_π = 1　つまり　log N(α) = Σ_π v_π(α)·log N(π)
// 数の世界を広げても（数体でも）同じ台帳が使える、という話の入口
// クリック / 矢印キー 数 α を選ぶ　S 画像を保存
// ============================================

const RANGE14 = 12;                      // ★ 格子の範囲（−12〜12）
const PTABLE14 = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];   // ★ 右の表の素数
let alpha14 = [7, 4];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function kindCol14(p) { return p === 2 ? REDC : p % 4 === 1 ? GREENC : BLUEC; }
function gStr14(z) {                     // a + bi の文字列
  let a = z[0], b = z[1];
  if (b === 0) return String(a).replace('-', '−');
  let bs = (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'i';
  if (a === 0) return (b < 0 ? '−' : '') + bs;
  return String(a).replace('-', '−') + (b < 0 ? ' − ' : ' + ') + bs;
}
function primeBelow14(z) {               // ガウス整数の素数 z の下にある、ふつうの素数
  let a = Math.abs(z[0]), b = Math.abs(z[1]);
  return a === 0 || b === 0 ? a + b : a * a + b * b;
}

function draw() {
  paperBg();
  hudTitle('ガウス整数：素数が「分かれる・そのまま・重なる」', 'クリック / 矢印キー 数 α を選ぶ　S 画像を保存', '【古典】');
  // 格子
  let cx = 330, cy = 352, cs = 18;
  panelBox(cx - 244, cy - 244, 488, 488);
  stroke(...LINEC); strokeWeight(1); line(cx - 236, cy, cx + 236, cy); line(cx, cy - 236, cx, cy + 236);
  for (let a = -RANGE14; a <= RANGE14; a++) for (let b = -RANGE14; b <= RANGE14; b++) {
    let x = cx + a * cs, y = cy - b * cs;
    if (isGaussPrime([a, b])) { noStroke(); fill(...kindCol14(primeBelow14([a, b]))); rect(x - 6.5, y - 6.5, 13, 13, 3); }
    else { noStroke(); fill(...LINEC); circle(x, y, 3); }
  }
  noFill(); stroke(...GOLDC); strokeWeight(3); circle(cx + alpha14[0] * cs, cy - alpha14[1] * cs, 26);
  note('実部 a →', cx + 176, cy + 237, DIMC, 11); note('虚部 b ↑', cx + 6, cy - 228, DIMC, 11);
  note('色のマス = ガウス整数の素数', cx - 244, cy + 262, INK, 13);
  legendRows(cx - 50, cy + 258, [[GREENC, '分かれた素数（ノルムが 4 で割って 1 余る素数）']]);
  legendRows(cx - 244, cy + 278, [[BLUEC, 'そのままの素数（3, 7, 11, 19, …）']]); legendRows(cx + 20, cy + 278, [[REDC, '重なる素数 1 + i（ノルム 2）']]);
  // 選んだ数の台帳
  let px = 640, fs = gFactor(alpha14), nrm = gNorm(alpha14);
  panelBox(px, 112, 610, 330);
  note('α = ' + gStr14(alpha14) + '　　ノルム N(α) = a² + b² = ' + nrm, px + 16, 142, INK, 18);
  if (nrm === 0) note('0 は台帳に書けない', px + 16, 180, REDC, 15);
  else if (!fs.length) note('単数（±1, ±i）：どの場所でも大きさ 1', px + 16, 180, DIMC, 15);
  else {
    note('α = （単数）× ' + fs.map((f) => '(' + gStr14(f.pi) + ')' + (f.e > 1 ? '^' + f.e : '')).join(' · '), px + 16, 174, GREENC, 16);
    let sc = Math.min(52, 330 / Math.log(nrm)), xx = px + 240, sum = 0;
    fs.slice(0, 6).forEach((f, k) => {
      let w = f.e * Math.log(f.np), y = 196 + k * 30;
      note('π = ' + gStr14(f.pi) + '（N = ' + f.np + '）　v = ' + f.e, px + 16, y + 16, kindCol14(f.p), 14);
      noStroke(); fill(...kindCol14(f.p)); rect(xx, y + 2, w * sc, 18); note(fmtN(w, 3), xx + w * sc + 6, y + 16, DIMC, 12);
    });
    for (let f of fs) sum += f.e * Math.log(f.np);
    let yb = 196 + Math.min(6, fs.length) * 30 + 12;
    note('Σ v_π·log N(π) = ' + fmtN(sum, 6), px + 16, yb + 16, INK, 14); let x2 = xx; for (let f of fs) { noStroke(); fill(...kindCol14(f.p)); rect(x2, yb + 2, f.e * Math.log(f.np) * sc, 18); x2 += f.e * Math.log(f.np) * sc; }
    note('log N(α) = ' + fmtN(Math.log(nrm), 6), px + 16, yb + 46, INK, 14); noStroke(); fill(...INK); rect(xx, yb + 32, Math.log(nrm) * sc, 18);
    note(Math.abs(sum - Math.log(nrm)) < 1e-9 ? '✓ 等号（ガウス整数の積公式）' : '✗', px + 16, yb + 76, GREENC, 15);
  }
  // 素数の表
  panelBox(px, 458, 610, 166);
  note('ふつうの素数 p は、ガウス整数の中でどうなる？', px + 16, 482, INK, 14);
  PTABLE14.forEach((p, k) => {
    let x = px + 16 + (k % 2) * 300, y = 508 + Math.floor(k / 2) * 22, t = twoSquares(p);
    let s = p === 2 ? '2 = −i·(1 + i)²　重なる' : t ? p + ' = (' + t[0] + ' + ' + t[1] + 'i)(' + t[0] + ' − ' + t[1] + 'i)　分かれる' : p + '　そのまま（ノルム ' + p * p + '）';
    note(s, x, y, kindCol14(p), 13);
  });
  panelBox(30, 640, 1220, 124);
  note('p を 4 で割って 1 余る ⇔ p = a² + b² と書ける ⇔ p は 2 つのガウス整数の素数に分かれる。3 余る素数は、ガウス整数の中でも素数のまま。', 46, 668, INK, 15);
  note('場所の数え方が変わる：分かれる素数の上には場所が 2 つ（π と、その共役）、そのままの素数の上には 1 つ（ただし重さは 2 倍：N = p²）。', 46, 694, INK, 15);
  note('それでも台帳の形は同じ：全部の場所の「割れ方」の合計 = 大きさ（ここではノルムの log）。高さ（11）もこの形で定義できる。', 46, 720, GREENC, 15);
  note('2026 年のプレプリントの主張は、有理数だけでなく数体（こうして広げた数の世界）のゼータ関数についてのもの。その話はシリーズ 92 と 95 で', 46, 744, REDC, 14);
  drawSelfTest();
}
function mousePressed() {
  let a = Math.round((mouseX - 330) / 18), b = Math.round((352 - mouseY) / 18);
  if (Math.abs(a) <= RANGE14 && Math.abs(b) <= RANGE14) alpha14 = [a, b];
}
function keyPressed() {
  if (key === RIGHT_ARROW) alpha14[0] = Math.min(RANGE14, alpha14[0] + 1);
  else if (key === LEFT_ARROW) alpha14[0] = Math.max(-RANGE14, alpha14[0] - 1);
  else if (key === UP_ARROW) alpha14[1] = Math.min(RANGE14, alpha14[1] + 1);
  else if (key === DOWN_ARROW) alpha14[1] = Math.max(-RANGE14, alpha14[1] - 1);
  else if (key === 's' || key === 'S') saveCanvas('gaussian_integers', 'png');
  return false;
}

// やってみよう
// 1. 実軸の上（b = 0）で色のついたマスはどれ？ 5 や 13 に色がつかないのはなぜ？
// 2. α = 5 を選ぶと、(1 + 2i) と (1 − 2i) の 2 つの場所に 1 回ずつ。α = 3 では？ α = 2 では？
// 3. α = 7 + 4i のノルム 65 = 5 × 13。4 つの候補 (1 ± 2i)、(2 ± 3i) のうち、どれで割れている？
// 4. 素数の模様は、90 度回しても、上下を返しても同じ。なぜ？（単数 ±1, ±i と共役）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(91); let okMul = true;
  for (let t = 0; t < 300; t++) { let z = [rndBetween(-30, 30), rndBetween(-30, 30)], w = [rndBetween(-30, 30), rndBetween(-30, 30)]; if (gNorm(gMul(z, w)) !== gNorm(z) * gNorm(w)) okMul = false; }
  check('ノルムはかけ算を保つ：N(αβ) = N(α)·N(β)（種つきの 300 組、整数でぴったり）', okMul);
  let okSplit = true, okInert = true, n1 = 0, n3 = 0;
  for (let p of primesUpTo(199)) {
    let t = twoSquares(p);
    if (p % 4 === 1) { n1++; if (!t || t[0] * t[0] + t[1] * t[1] !== p || !isGaussPrime(t) || isGaussPrime([p, 0]) || gNorm(gMul(t, [t[0], -t[1]])) !== p * p) okSplit = false; }
    if (p % 4 === 3) { n3++; if (t || !isGaussPrime([p, 0])) okInert = false; for (let a = 1; a * a < p; a++) { let b2 = p - a * a, b = Math.round(Math.sqrt(b2)); if (b * b === b2) okInert = false; } }
  }
  check('p < 200 で 4 で割って 1 余る素数（' + n1 + ' 個）：p = a² + b² と書け、(a + bi)(a − bi) = p に分かれる', okSplit && n1 === 21);
  check('4 で割って 3 余る素数（' + n3 + ' 個）：2 つの平方の和で書けず、ガウス整数でも素数のまま', okInert && n3 === 24);
  check('2 = −i·(1 + i)²（重なる）', gMul([0, -1], gMul([1, 1], [1, 1])).join() === '2,0' && isGaussPrime([1, 1]));
  let okFac = true, cnt = 0, worst = 0;
  for (let a = -RANGE14; a <= RANGE14; a++) for (let b = -RANGE14; b <= RANGE14; b++) {
    if (!a && !b) continue; cnt++;
    let fs = gFactor([a, b]), prod = 1, z = [1, 0], sum = 0;
    for (let f of fs) { prod *= Math.pow(f.np, f.e); sum += f.e * Math.log(f.np); for (let k = 0; k < f.e; k++) z = gMul(z, f.pi); if (!isGaussPrime(f.pi)) okFac = false; }
    if (prod !== a * a + b * b || gNorm(z) !== a * a + b * b || !gDivides(z, [a, b])) okFac = false;
    worst = Math.max(worst, Math.abs(sum - Math.log(a * a + b * b)));
  }
  check('格子の ' + cnt + ' 個の数：素因数をかけ戻すと単数倍をのぞいてもとに戻る。Σ v_π·log N(π) = log N(α)（誤差 ' + worst.toExponential(1) + '）', okFac && cnt === 624 && worst < 1e-9);
  let f74 = gFactor([7, 4]);
  check('7 + 4i（ノルム 65）= 単数 × (1 − 2i)(2 + 3i) 型：ノルム 5 と 13 の素数が 1 つずつ', f74.length === 2 && f74[0].np === 5 && f74[1].np === 13 && f74[0].e === 1 && f74[1].e === 1);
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let q of pts) vertex(q[0], q[1]); endShape();
}
function legendRows(x, y, items) {     // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- ガウス整数 a + b·i（a, b はふつうの整数。ここでは小さい数だけ使う）
function gNorm(z) { return z[0] * z[0] + z[1] * z[1]; }              // ノルム N(a + bi) = a² + b²
function gMul(z, w) { return [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]; }
function gDivides(d, z) { let n = gNorm(d), re = z[0] * d[0] + z[1] * d[1], im = z[1] * d[0] - z[0] * d[1]; return n > 0 && re % n === 0 && im % n === 0; }   // d が z を割り切るか
function gQuot(z, d) { let n = gNorm(d); return [(z[0] * d[0] + z[1] * d[1]) / n, (z[1] * d[0] - z[0] * d[1]) / n]; }
function twoSquares(p) { for (let a = 1; a * a < p; a++) { let b = Math.round(Math.sqrt(p - a * a)); if (b >= a && a * a + b * b === p) return [a, b]; } return null; }   // p = a² + b²（a ≤ b）。なければ null
function gPrimeKind(p) { return p === 2 ? '重なる' : p % 4 === 1 ? '分かれる' : 'そのまま'; }
function isGaussPrime(z) {             // ガウス整数の素数か：ノルムが素数、または片方が 0 でもう片方が 4 で割って 3 余る素数
  let a = Math.abs(z[0]), b = Math.abs(z[1]);
  if (a === 0 || b === 0) { let m = a + b; return isPrimeNum(m) && m % 4 === 3; }
  return isPrimeNum(a * a + b * b);
}
function gFactor(z) {                  // ガウス整数の素因数分解 → [{ pi: [a, b], e, p（下にある素数）, np（ノルム） }, …]（単数 ±1, ±i は除く）
  let out = [], rest = [z[0], z[1]], n = gNorm(z);
  if (n === 0) return out;
  for (let p = 2; p <= n; p++) {
    if (n % p !== 0 || !isPrimeNum(p)) continue;
    let cands = p === 2 ? [[1, 1]] : p % 4 === 3 ? [[p, 0]] : (() => { let t = twoSquares(p); return [[t[0], t[1]], [t[0], -t[1]]]; })();
    for (let pi of cands) { let e = 0; while (gDivides(pi, rest)) { rest = gQuot(rest, pi); e++; } if (e > 0) out.push({ pi, e, p, np: gNorm(pi) }); }
    while (n % p === 0) n /= p;
  }
  return out;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
