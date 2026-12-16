// ============================================
// 00 素数の階段とゼロ点の波 ─ 【古典】リーマンの明示公式（1859）
// ψ(x) = Σ_{p^k ≤ x} log p（素数のべきごとに log p だけ上がる階段）は、ゼータ関数のゼロ点 ρ = 1/2 + iγ ごとの波
// −x^ρ/ρ を足していくと現れる：ψ(x) = x − Σ_ρ x^ρ/ρ − log 2π − (1/2)·log(1 − x^(−2))
// ゼロ点 γ は表を貼らず、このスケッチの中で ζ(1/2 + it) を計算して探している（波の重ね合わせの基本はシリーズ 5）
// ← → 足すゼロ点の数 K　↑ ↓ x の範囲　マウス その x での値　S 画像を保存
// ============================================

const NZERO00 = 30;                      // ★ 探すゼロ点の数（多いほど階段がはっきりするが、起動が少し遅くなる）
const RANGES00 = [30, 60, 110];          // ★ x の範囲の候補
let gam00 = [], psi00 = null, kUse00 = 5, rangeIdx00 = 1, curve00 = null, curveKey00 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  gam00 = findZetaZeros(NZERO00);
  psi00 = psiTable(120, sievePrimes(120));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function zeroWave(x, g) {                // 1 組のゼロ点 1/2 ± iγ の波：ρ とその共役の分を合わせて −2·√x·(cos(γ log x)/2 + γ·sin(γ log x)) / (1/4 + γ²)
  let lx = Math.log(x);
  return (-2 * Math.sqrt(x) * (0.5 * Math.cos(g * lx) + g * Math.sin(g * lx))) / (0.25 + g * g);
}
function smoothTerm(x) { return x - Math.log(2 * Math.PI) - 0.5 * Math.log(1 - 1 / (x * x)); }   // ゼロ点を 1 つも使わない部分
function explicitPsi(x, kk) { let s = smoothTerm(x); for (let k = 0; k < kk && k < gam00.length; k++) s += zeroWave(x, gam00[k]); return s; }

function draw() {
  boardBg();
  hudTitle('素数の階段とゼロ点の波：ゼロ点を K 個足すと、階段が現れる', '← → 足すゼロ点の数 K　↑ ↓ x の範囲　マウスを動かす その x での値　S 画像を保存', '【古典】リーマンの明示公式');
  let xMax = RANGES00[rangeIdx00], g = { x: 70, y: 110, w: width - 420, h: height - 330, x0: 2, x1: xMax, y0: 0, y1: xMax };
  let ticks = []; for (let v = 10; v <= xMax; v += xMax > 60 ? 20 : 10) ticks.push(v);
  plotAxes(g, 'x', 'ψ(x)', ticks, ticks);
  let key00 = kUse00 + ',' + xMax + ',' + g.w;
  if (curveKey00 !== key00) {            // 曲線は K か範囲が変わったときだけ計算し直す
    let xs = [], ys = [], ms = [], n = 900;
    for (let i = 0; i <= n; i++) { let x = 2 + ((xMax - 2) * i) / n; xs.push(x); ys.push(explicitPsi(x, kUse00)); ms.push(smoothTerm(x)); }
    curve00 = { xs, ys, ms }; curveKey00 = key00;
  }
  drawCurve(g, curve00.xs, curve00.ms, DIMC, 1.5);
  stroke(...CHALK); strokeWeight(2); noFill();     // 本物の階段 ψ(x)
  let st = [];
  for (let n = 2; n <= xMax; n++) { st.push([gX(g, n), gY(g, psi00[n - 1])]); st.push([gX(g, n), gY(g, psi00[n])]); }
  polyline(st);
  drawCurve(g, curve00.xs, curve00.ys, YEL, 2);
  legend(g.x + 16, g.y + 18, [[CHALK, '階段 ψ(x)（素数のべきで log p 上がる）'], [DIMC, 'ゼロ点なし：x − log 2π − …'], [YEL, 'ゼロ点の波を K = ' + kUse00 + ' 組足したもの']]);
  // マウスの位置の値
  if (mouseX > g.x && mouseX < g.x + g.w) {
    let x = g.x0 + ((mouseX - g.x) / g.w) * (g.x1 - g.x0), tr = psi00[Math.floor(x)], ap = explicitPsi(x, kUse00);
    stroke(...LINEC); strokeWeight(1); line(mouseX, g.y, mouseX, g.y + g.h);
    note('x = ' + fmtN(x, 2) + '　ψ = ' + fmtN(tr, 3) + '　K 組の和 = ' + fmtN(ap, 3) + '　差 = ' + fmtN(ap - tr, 3), g.x + 16, g.y + g.h - 12, CHALK, 13);
  }
  // 下：1 組ずつの波
  let h2 = { x: 70, y: g.y + g.h + 70, w: g.w, h: height - (g.y + g.h + 70) - 40, x0: 2, x1: xMax, y0: -1.6, y1: 1.6 };
  plotAxes(h2, 'x', 'ゼロ点 1 組ずつの波（最初の 3 組と、K 番目）', ticks, [-1, 0, 1]);
  let show = [0, 1, 2].filter((k) => k < kUse00), cols = [SKY, PINK, OKC];
  if (kUse00 > 3) show.push(kUse00 - 1);
  show.forEach((k, i) => { let ys = curve00.xs.map((x) => zeroWave(x, gam00[k])); drawCurve(h2, curve00.xs, ys, i < 3 ? cols[i] : YEL, 1.5); });
  // 右：ゼロ点の表
  let px = width - 320; panelBox(px, 110, 290, height - 160);
  note('このスケッチが見つけたゼロ点 1/2 + iγ', px + 14, 134, CHALK, 14);
  note('（Z(t) の符号が変わる場所を 2 分法で）', px + 14, 152, DIMC, 12);
  let rows = Math.min(gam00.length, Math.floor((height - 250) / 17));
  for (let k = 0; k < rows; k++) note('γ' + (k + 1) + ' = ' + fmtN(gam00[k], 6), px + 14 + (k >= 15 && rows > 15 ? 0 : 0), 176 + k * 17, k < kUse00 ? YEL : DIMC, 13);
  note('黄色 = いま足している K = ' + kUse00 + ' 組', px + 14, height - 62, YEL, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) kUse00 = Math.min(gam00.length, kUse00 + 1);
  else if (key === LEFT_ARROW) kUse00 = Math.max(0, kUse00 - 1);
  else if (key === UP_ARROW) rangeIdx00 = Math.min(RANGES00.length - 1, rangeIdx00 + 1);
  else if (key === DOWN_ARROW) rangeIdx00 = Math.max(0, rangeIdx00 - 1);
  else if (key === 's' || key === 'S') saveCanvas('primes_and_zeros', 'png');
  return false;
}

// やってみよう
// 1. K = 0 から → を押していこう。最初の段（x = 2, 3, 4, 5）は K がいくつで見えてくる？
// 2. 下のグラフで、γ が大きい波ほど細かくゆれるのを確かめよう（波の「周波数」が γ）
// 3. どの波も大きさが √x に比例する。これはゼロ点の実部が 1/2 だから。もし実部がちがったら？ → 01 へ
// 4. ★ NZERO00 を 60 にして、x = 100 の近くの段がどこまで見えるかをためそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('自分で計算した 1 番目のゼロ点 γ1 = 14.134725（±1e-5）：' + fmtN(gam00[0], 7), near(gam00[0], 14.134725, 1e-5));
  check('2 番目のゼロ点 γ2 = 21.022040（±1e-5）：' + fmtN(gam00[1], 7), near(gam00[1], 21.02204, 1e-5));
  check('ζ(2) = π²/6（誤差 1e-9 未満）', near(zetaC(2, 0)[0], (Math.PI * Math.PI) / 6, 1e-9) && near(zetaC(2, 0)[1], 0, 1e-12));
  let cnt = gam00.filter((v) => v < 100).length, inc = gam00.every((v, i) => i === 0 || v > gam00[i - 1]);
  check('ゼロ点を 1 つも飛ばしていない：t < 100 の個数 ' + cnt + ' と θ(100)/π + 1 = ' + fmtN(rsTheta(100) / Math.PI + 1, 2) + ' の差が 1 未満', gam00.length === NZERO00 && inc && Math.abs(cnt - (rsTheta(100) / Math.PI + 1)) < 1);
  let worst = 0; for (let v of gam00) worst = Math.max(worst, Math.hypot(...zetaC(0.5, v)));
  check('見つけた ' + gam00.length + ' 個すべてで |ζ(1/2 + iγ)| < 1e-8（最大 ' + worst.toExponential(1) + '）', worst < 1e-8);
  let tr = psi00[50], e30 = Math.abs(explicitPsi(50.5, 30) - tr), e0 = Math.abs(50.5 - tr);
  check('x = 50.5 で、ゼロ点 30 組の和（誤差 ' + fmtN(e30, 4) + '）は、主項 x だけ（誤差 ' + fmtN(e0, 4) + '）より ψ に近い', e30 < e0 && e30 < 0.2);
  let lc = 1n; for (let n = 1n; n <= 50n; n++) lc = (lc * n) / bigGcd(lc, n);
  check('ψ(50) = log（1〜50 の最小公倍数）（整数は BigInt で正確に）', near(tr, bigLog(lc), 1e-9));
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
// ---- ゼータ関数 ζ(s) を自分で計算する（オイラー–マクローリンの和公式。s = σ + it、σ > −5 くらいまで正しい）
// ζ(s) = Σ_{n<N} n^(−s) + N^(1−s)/(s−1) + N^(−s)/2 + Σ_k B_2k/(2k)!·s(s+1)…(s+2k−2)·N^(−s−2k+1)
const BERN2K = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510];   // B_2, B_4, …, B_16
function cMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cDiv(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function cPowReal(n, s) { let r = Math.pow(n, -s[0]), th = -s[1] * Math.log(n); return [r * Math.cos(th), r * Math.sin(th)]; }   // n^(−s)
function zetaC(sig, t) {
  let s = [sig, t], nCut = Math.max(20, Math.ceil(Math.abs(t)) + 20), sum = [0, 0];
  for (let n = 1; n < nCut; n++) { let v = cPowReal(n, s); sum[0] += v[0]; sum[1] += v[1]; }
  let nS = cPowReal(nCut, s);                                    // N^(−s)
  let tail = cDiv([nS[0] * nCut, nS[1] * nCut], [sig - 1, t]);   // N^(1−s)/(s−1)
  sum[0] += tail[0] + nS[0] / 2; sum[1] += tail[1] + nS[1] / 2;
  let term = cMul(s, [nS[0] / nCut, nS[1] / nCut]), fact = 2;    // s·N^(−s−1)、(2k)!
  for (let k = 1; k <= BERN2K.length; k++) {
    sum[0] += (BERN2K[k - 1] / fact) * term[0]; sum[1] += (BERN2K[k - 1] / fact) * term[1];
    term = cMul(term, cMul([sig + 2 * k - 1, t], [sig + 2 * k, t])); term = [term[0] / (nCut * nCut), term[1] / (nCut * nCut)];
    fact *= (2 * k + 1) * (2 * k + 2);
  }
  return sum;
}
function rsTheta(t) {                  // リーマン–ジーゲルの角度 θ(t)（t ≥ 5 で十分正確）
  return (t / 2) * Math.log(t / (2 * Math.PI)) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t) + 31 / (80640 * Math.pow(t, 5));
}
function hardyZ(t) {                   // Z(t) = e^(iθ(t))·ζ(1/2 + it) は実数。符号が変わるところがゼロ点
  let z = zetaC(0.5, t), th = rsTheta(t);
  return Math.cos(th) * z[0] - Math.sin(th) * z[1];
}
function findZetaZeros(count, tMax) {  // 臨界線上のゼロ点の虚部 γ を、小さい順に count 個（符号の変化 + 2 分法）
  let out = [], stepT = 0.05, t0 = 10, z0 = hardyZ(t0);
  for (let t1 = t0 + stepT; out.length < count && t1 < (tMax || 400); t1 += stepT) {
    let z1 = hardyZ(t1);
    if (z0 * z1 < 0) {
      let a = t0, b = t1, za = z0;
      for (let it = 0; it < 46; it++) { let mid = (a + b) / 2, zm = hardyZ(mid); if (za * zm <= 0) b = mid; else { a = mid; za = zm; } }
      out.push((a + b) / 2);
    }
    t0 = t1; z0 = z1;
  }
  return out;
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
