// ============================================
// 12 次数の配り方と圧力 ─ 【主張】の枠組みの中の、値が決まるモデル（説明は【読み】）
// 「次数 d ごとに 1 本」のワイヤー（足の距離 ℓ）に、次数 1 つあたり −a の点数をつける。1 個だけでは何も得られない（d = 0 がいちばん）。
// N 個コピーすると、合計の次数が D の部分は、大きさ C(N + D − 1, D) のワイヤーになる（D を N 個に配る配り方の数）。
// その値段は ℓ·log C（ランクで決まる）。1 個あたりの値 (ℓ·log C − a·D) / N のいちばん大きいものは、N → ∞ で
//   R(a) = ℓ·log(1 / (1 − e^(−a/ℓ)))　に近づく。これが「圧力」。傾き −R′(a) = 1 個あたりの次数 δ* = 1 / (e^(a/ℓ) − 1)。
// 統計力学の分配関数と同じ形（ボルツマン分布と分配関数はシリーズ 55）。数値の例は Eto の解説にあるものを再計算
// マウスを左右（右のグラフ）/ ← → 点数 a　↑ ↓ 足の距離 ℓ　S 画像を保存
// ============================================

const NS12 = [10, 100, 1000];            // ★ コピーの数 N
const DMAXF12 = 8;                       // 合計の次数 D は 8·N まで調べる
const ELLS12 = [0.5, 1, 2];              // ★ 足の距離 ℓ
let aCur12 = Math.log(2), ellIdx12 = 1, lnC12 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  for (let n of NS12) lnC12.push(lnBinomTable(n, DMAXF12 * n));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lnBinomTable(n, dmax) {         // log C(n + D − 1, D)（D = 0〜dmax）。C(n+D−1, D) = C(n+D−2, D−1)·(n+D−1)/D を log でたどる
  let out = new Float64Array(dmax + 1);
  for (let d = 1; d <= dmax; d++) out[d] = out[d - 1] + Math.log((n + d - 1) / d);
  return out;
}
function bestRate12(k, a, ell) {         // N = NS12[k] でいちばん大きい 1 個あたりの値と、そのときの D
  let n = NS12[k], tab = lnC12[k], best = -Infinity, bd = 0;
  for (let d = 0; d < tab.length; d++) { let r = (ell * tab[d] - a * d) / n; if (r > best) { best = r; bd = d; } }
  return { rate: best, d: bd };
}
function pressure12(a, ell) { return ell * Math.log(1 / (1 - Math.exp(-a / ell))); }      // R(a)
function degPerCopy12(a, ell) { return 1 / (Math.exp(a / ell) - 1); }                     // δ*
function limitRate12(dl, a, ell) { return dl <= 0 ? 0 : ell * ((1 + dl) * Math.log(1 + dl) - dl * Math.log(dl)) - a * dl; }   // N → ∞ での 1 個あたりの値（δ = D / N）

function draw() {
  paperBg();
  let ell = ELLS12[ellIdx12], a = aCur12, R = pressure12(a, ell), ds = degPerCopy12(a, ell);
  hudTitle('次数の配り方と圧力：コピーを増やすと、配り方の数が情報になる', 'マウスを左右（右のグラフ）/ ← → 点数 a　↑ ↓ 足の距離 ℓ　S 画像を保存', '【主張】 【読み】');
  // 左：1 個あたりの値と δ = D / N
  let dmaxShow = Math.min(DMAXF12, Math.max(2, 3 * ds)), g = { x: 80, y: 140, w: 560, h: 400, x0: 0, x1: dmaxShow, y0: -0.3 * Math.max(R, 0.2), y1: R * 1.15 + 0.05 };
  plotAxes(g, 'δ = D / N（1 個あたりの次数）', '1 個あたりの値 (ℓ·log C − a·D) / N', [0, +(dmaxShow / 2).toFixed(2), +dmaxShow.toFixed(2)], [0, +R.toFixed(3)]);
  stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([6, 5]); line(g.x, gY(g, R), g.x + g.w, gY(g, R)); drawingContext.setLineDash([]);
  let lim = []; for (let k = 0; k <= 200; k++) { let dl = (k / 200) * dmaxShow, v = limitRate12(dl, a, ell); if (v >= g.y0) lim.push([gX(g, dl), gY(g, v)]); }
  stroke(...INK); strokeWeight(2); polyline(lim);
  let cols = [REDC, GOLDC, GREENC], bests = [];
  NS12.forEach((n, k) => {
    let tab = lnC12[k], pts = [], stride = Math.max(1, Math.floor(n / 100));
    for (let d = 0; d < tab.length && d / n <= dmaxShow; d += stride) { let v = (ell * tab[d] - a * d) / n; if (v >= g.y0) pts.push([gX(g, d / n), gY(g, v)]); }
    stroke(...cols[k]); strokeWeight(2); polyline(pts);
    let b = bestRate12(k, a, ell); bests.push(b);
    noStroke(); fill(...cols[k]); circle(gX(g, b.d / n), gY(g, b.rate), 10);
  });
  stroke(...DIMC); strokeWeight(1); line(gX(g, ds), g.y, gX(g, ds), g.y + g.h);
  note('δ* = ' + fmtN(ds, 3), gX(g, ds) + 6, g.y + 16, DIMC, 13);
  note('R(a) = ' + fmtN(R, 4), g.x + g.w - 120, gY(g, R) - 8, INK, 13);
  legendRows(g.x + g.w - 200, g.y + g.h - 90, [[REDC, 'N = 10'], [GOLDC, 'N = 100'], [GREENC, 'N = 1000'], [INK, 'N → ∞']]);
  // 右上：圧力の曲線
  let g2 = { x: 730, y: 140, w: 500, h: 230, x0: 0.15, x1: 3, y0: 0, y1: 2.6 * ell };
  if (mouseIsPressed && inBox(mouseX, mouseY, g2.x, g2.y, g2.w, g2.h)) aCur12 = clampv(g2.x0 + ((mouseX - g2.x) / g2.w) * (g2.x1 - g2.x0), 0.15, 3);
  plotAxes(g2, '点数 a', '圧力 R(a)', [0.5, 1, 2, 3], [0, +(1.3 * ell).toFixed(2), +(2.6 * ell).toFixed(2)]);
  let rp = []; for (let k = 0; k <= 200; k++) { let aa = g2.x0 + (k / 200) * (g2.x1 - g2.x0), v = pressure12(aa, ell); if (v <= g2.y1) rp.push([gX(g2, aa), gY(g2, v)]); }
  stroke(...INK); strokeWeight(2); polyline(rp);
  let tx1 = Math.max(g2.x0, a - 0.6), tx2 = Math.min(g2.x1, a + 0.6);
  stroke(...GOLDC); strokeWeight(2); line(gX(g2, tx1), gY(g2, R - ds * (tx1 - a)), gX(g2, tx2), gY(g2, R - ds * (tx2 - a)));
  noStroke(); fill(...GOLDC); circle(gX(g2, a), gY(g2, R), 11);
  note('接線の傾き = −δ*', gX(g2, a) + 12, gY(g2, R) - 10, GOLDC, 13);
  // 右下：数字
  panelBox(720, 420, 530, 190);
  note('a = ' + fmtN(a, 4) + (Math.abs(a - Math.log(2)) < 1e-9 ? '（= log 2）' : '') + '　　ℓ = ' + ell, 736, 448, INK, 16);
  NS12.forEach((n, k) => note('N = ' + n + '：いちばんよい値 ' + fmtN(bests[k].rate, 4) + '（D = ' + bests[k].d + '）', 736, 478 + k * 24, cols[k], 15));
  note('N → ∞：R(a) = ℓ·log(1 / (1 − e^(−a/ℓ))) = ' + fmtN(R, 4), 736, 556, INK, 15);
  note('1 個あたりの次数 δ* = 1 / (e^(a/ℓ) − 1) = ' + fmtN(ds, 4), 736, 582, GOLDC, 15);
  panelBox(30, 640, 1220, 124);
  note('点（色）= その N でいちばんよい配り方。N を増やすと R(a) に下から近づく。1 個では値 0：情報は「配り方の数」C(N + D − 1, D) の中にある。', 46, 668, INK, 14);
  note('R(a) は a について下に出っぱった曲線で、傾きの大きさが「1 個あたりにどれだけ次数を使うか」。点数を β だけ甘くすると、圧力は β·δ* 以上ふえる。', 46, 694, INK, 14);
  note('R / ℓ = log Σ_d e^(−a·d/ℓ)：エネルギー a の粒を何個でも置ける箱の分配関数（温度 ℓ）と同じ式。δ* はその平均の個数にあたる（たとえとして）。', 46, 720, GREENC, 14);
  note('プレプリントでは「圧力」は一般の配列について極限で定義され、素数ごとの節約を配る計算に使われると述べられている（査読前。Eto の解説による読み方）', 46, 744, REDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) aCur12 = clampv(aCur12 + 0.05, 0.15, 3);
  else if (key === LEFT_ARROW) aCur12 = clampv(aCur12 - 0.05, 0.15, 3);
  else if (key === UP_ARROW) ellIdx12 = Math.min(ELLS12.length - 1, ellIdx12 + 1);
  else if (key === DOWN_ARROW) ellIdx12 = Math.max(0, ellIdx12 - 1);
  else if (key === 's' || key === 'S') saveCanvas('pressure', 'png');
  return false;
}

// やってみよう
// 1. a = log 2、ℓ = 1 のとき、N = 10・100・1000 のいちばんよい値と R(a) = log 2 をくらべよう
// 2. a を小さくする（点数を甘くする）と、δ* はどうなる？ a を大きくすると？
// 3. ℓ を 2 にすると、同じ a でも圧力が上がる。足が遠いほどワイヤーの値段が高いから
// 4. N = 1 のときのいちばんよい D は？（C(D, D) = 1 なので、いつも D = 0）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = Math.log(2), b10 = bestRate12(0, a, 1), b100 = bestRate12(1, a, 1), b1000 = bestRate12(2, a, 1), R = pressure12(a, 1);
  check('ℓ = 1、a = log 2：いちばんよい値は N = 10 で ' + fmtN(b10.rate, 4) + '（0.455）、N = 100 で ' + fmtN(b100.rate, 4) + '（0.658）（誤差 0.002 以内）', near(b10.rate, 0.455, 2e-3) && near(b100.rate, 0.658, 2e-3));
  check('N = 10 < N = 100 < N = 1000 < R(a) の順に増える。R(log 2) = log 2、δ* = 1', b10.rate < b100.rate && b100.rate < b1000.rate && b1000.rate < R && near(R, Math.log(2), 1e-12) && near(degPerCopy12(a, 1), 1, 1e-12));
  let okBin = true; for (let d = 0; d <= 40; d++) if (!near(lnC12[0][d], bigLn(bBinom(10 + d - 1, d)), 1e-9)) okBin = false;
  check('log C(N + D − 1, D) の表が、BigInt でぴったり計算した二項係数の log と一致（N = 10、D = 0〜40）', okBin && bBinom(19, 10) === 92378n);
  let okGeo = true, okSup = true, okSlope = true, okMono = true, cnt = 0;
  for (let ell of ELLS12) for (let aa = 0.2; aa <= 3.001; aa += 0.2) {
    let s = 0; for (let d = 0; d < 4000; d++) s += Math.exp((-aa * d) / ell); cnt++;
    if (!near(ell * Math.log(s), pressure12(aa, ell), 1e-9)) okGeo = false;
    let ds = degPerCopy12(aa, ell);
    if (!near(limitRate12(ds, aa, ell), pressure12(aa, ell), 1e-9) || limitRate12(ds * 1.01, aa, ell) > pressure12(aa, ell) || limitRate12(ds * 0.99, aa, ell) > pressure12(aa, ell)) okSup = false;
    if (!near((pressure12(aa + 1e-5, ell) - pressure12(aa - 1e-5, ell)) / 2e-5, -ds, 1e-6)) okSlope = false;
    for (let k = 0; k < NS12.length; k++) if (bestRate12(k, aa, ell).rate > pressure12(aa, ell) + 1e-12) okMono = false;
  }
  check('R(a) / ℓ = log Σ_d e^(−a·d/ℓ)（4000 項の和。ℓ と a の組 ' + cnt + ' 通り、誤差 1e-9 以内）', okGeo && cnt === 45);
  check('N → ∞ の値は δ = δ* でちょうど R(a)（その前後では小さい）。傾き R′(a) = −δ*（差分でくらべる）', okSup && okSlope);
  check('どの N・a・ℓ でも、いちばんよい値は R(a) をこえない', okMono);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
