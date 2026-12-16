// ============================================
// 01 もしゼロ点が線から外れていたら ─ 【古典】明示公式の読み方（これは仮想実験）
// 実部 β のゼロ点 ρ = β + iγ は、素数の階段 ψ(x) に、大きさ 2·x^β/|ρ| の波を作る。
// 本物の ψ(x) − x（ふるいで数えたもの）に、「にせのゼロ点」β + iγ の波を足して、誤差の伸び方をくらべる。
// β = 1/2 なら誤差は √x の何倍かにおさまり、β > 1/2 なら x^(β − 1/2) 倍に伸びていく。
// 注意：これは「もしあったら」の実験。本物のゼータ関数にこういうゼロ点が見つかっているわけではない
// ← → にせのゼロ点の実部 β　↑ ↓ 虚部 γ　スペース にせの波を足す / 足さない　S 画像を保存
// ============================================

const XMAX01 = 1000000;                  // ★ どこまで素数を数えるか
const NPTS01 = 700;                      // グラフの点の数（log x で等間隔）
let psi01 = null, xs01 = [], err01 = [], fakeBeta01 = 0.7, fakeGam01 = 14.13, fakeOn01 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  psi01 = psiTable(XMAX01, sievePrimes(XMAX01));
  for (let i = 0; i <= NPTS01; i++) {
    let x = Math.floor(Math.pow(10, 1 + (5 * i) / NPTS01));
    xs01.push(x + 0.5); err01.push(psi01[x] - (x + 0.5));    // 本物の誤差 ψ(x) − x（x は整数と整数のまん中）
  }
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function fakeWave(x, b, g) {             // にせのゼロ点 b ± ig の波：−2·Re(x^ρ/ρ) = −2·x^b·(b·cos(g log x) + g·sin(g log x)) / (b² + g²)
  let lx = Math.log(x);
  return (-2 * Math.pow(x, b) * (b * Math.cos(g * lx) + g * Math.sin(g * lx))) / (b * b + g * g);
}
function fakePair(x, b, g) {             // 関数等式から、b のゼロ点には 1 − b のゼロ点が必ず対になる（こちらの波は小さい）
  return fakeWave(x, b, g) + (Math.abs(b - 0.5) > 1e-12 ? fakeWave(x, 1 - b, g) : 0);
}
function waveAmp(x, b, g) { return (2 * Math.pow(x, b)) / Math.hypot(b, g); }   // 波の大きさ 2·x^b/|ρ|

function draw() {
  boardBg();
  hudTitle('もしゼロ点が線から外れていたら：誤差 ψ(x) − x の伸び方（仮想実験）', '← → にせのゼロ点の実部 β　↑ ↓ 虚部 γ　スペース にせの波を足す / 足さない　S 画像を保存', '【古典】明示公式（仮想実験）');
  let lg = xs01.map((x) => Math.log10(x));
  let g1 = { x: 80, y: 120, w: width - 160, h: (height - 250) * 0.52, x0: 1, x1: 6, y0: -3, y1: 3 };
  plotAxes(g1, 'x（対数の目もり）', '誤差を √x で割ったもの：（ψ(x) − x）/ √x', [1, 2, 3, 4, 5, 6], [-2, -1, 0, 1, 2], (v) => '10^' + v);
  let base = err01.map((e, i) => e / Math.sqrt(xs01[i]));
  let fake = err01.map((e, i) => (e + fakePair(xs01[i], fakeBeta01, fakeGam01)) / Math.sqrt(xs01[i]));
  if (fakeOn01) drawCurve(g1, lg, fake, PINK, 1.6);
  drawCurve(g1, lg, base, CHALK, 1.6);
  legend(g1.x + 16, g1.y + 18, [[CHALK, '本物（ふるいで数えた ψ(x)）：√x の何倍かにおさまっている'], [PINK, '本物 + にせのゼロ点 ' + fmtN(fakeBeta01, 2) + ' ± ' + fmtN(fakeGam01, 2) + 'i の波（仮想）']]);
  // 下：波の大きさ（両対数）
  let g2 = { x: 80, y: g1.y + g1.h + 80, w: width - 520, h: height - (g1.y + g1.h + 80) - 50, x0: 1, x1: 6, y0: -1, y1: 6.3 };
  plotAxes(g2, 'x（対数の目もり）', '波の大きさ 2·x^β/|ρ|（対数の目もり）：傾きが β', [1, 2, 3, 4, 5, 6], [0, 2, 4, 6], (v) => '10^' + v, (v) => '10^' + v);
  drawCurve(g2, lg, xs01.map((x) => Math.log10(waveAmp(x, 0.5, fakeGam01))), SKY, 2);
  drawCurve(g2, lg, xs01.map((x) => Math.log10(waveAmp(x, fakeBeta01, fakeGam01))), PINK, 2);
  drawCurve(g2, lg, xs01.map((x) => Math.log10(x)), DIMC, 1.2);
  legend(g2.x + 16, g2.y + 16, [[DIMC, '主項 x（傾き 1）'], [PINK, 'β = ' + fmtN(fakeBeta01, 2) + '（傾き ' + fmtN(fakeBeta01, 2) + '）'], [SKY, 'β = 1/2（傾き 1/2）']]);
  // 右下：数字
  let px = width - 410, py = g2.y - 10; panelBox(px, py, 380, g2.h + 30);
  note('x = 10^6 での波の大きさ', px + 16, py + 28, CHALK, 14);
  let a5 = waveAmp(1e6, 0.5, fakeGam01), ab = waveAmp(1e6, fakeBeta01, fakeGam01);
  note('β = 1/2　：' + fmtN(a5, 1) + '　（主項の ' + (a5 / 1e4).toFixed(3) + ' %）', px + 16, py + 54, SKY, 14);
  note('β = ' + fmtN(fakeBeta01, 2) + '：' + fmtN(ab, 1) + '　（主項の ' + (ab / 1e4).toFixed(3) + ' %）', px + 16, py + 78, PINK, 14);
  note('くらべると ' + fmtN(ab / a5, 1) + ' 倍 = (10^6)^(β − 1/2)', px + 16, py + 102, CHALK, 14);
  note('主項 x にくらべた波の割合は x^(β − 1)。', px + 16, py + 134, DIMC, 13);
  note('リーマン予想 =「全部のゼロ点が β = 1/2」', px + 16, py + 154, DIMC, 13);
  note('=「誤差がいつも √x くらい」（予想。未解決）', px + 16, py + 174, DIMC, 13);
  note('ピンクの線は仮想。本物にこういうゼロ点が', px + 16, py + 204, YEL, 13);
  note('見つかっているわけではない', px + 16, py + 224, YEL, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) fakeBeta01 = Math.min(0.95, Math.round((fakeBeta01 + 0.05) * 100) / 100);
  else if (key === LEFT_ARROW) fakeBeta01 = Math.max(0.5, Math.round((fakeBeta01 - 0.05) * 100) / 100);
  else if (key === UP_ARROW) fakeGam01 = Math.min(60, fakeGam01 + 2);
  else if (key === DOWN_ARROW) fakeGam01 = Math.max(4.13, fakeGam01 - 2);
  else if (key === ' ') fakeOn01 = !fakeOn01;
  else if (key === 's' || key === 'S') saveCanvas('zero_off_the_line', 'png');
  return false;
}

// やってみよう
// 1. β を 0.5 にすると、ピンクの線は白い線とほとんど同じ幅におさまる。0.6, 0.7, 0.8 と上げると？
// 2. γ を大きくすると波は小さくなる（|ρ| で割るから）。それでも x を大きくすれば、いつかは √x をこえる。なぜ？
// 3. 下のグラフの傾きを読もう。β = 0.7 の線が主項 x の線に追いつくことはある？
// 4. 「誤差が √x くらいにおさまる」ことと「β = 1/2」が同じ意味になるのはなぜか、言葉で説明してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b = 0.7, g = 14.13, mx = 0;        // 1 周期（log x が 2π/γ 進む）のあいだの最大値 = 2·x^β/|ρ|
  for (let i = 0; i <= 4000; i++) { let x = 1000 * Math.exp((i / 4000) * ((2 * Math.PI) / g)); mx = Math.max(mx, Math.abs(fakeWave(x, b, g)) / Math.pow(x, b)); }
  check('波の大きさ：1 周期の最大値 / x^β = 2/|ρ|（誤差 1e-5 未満）', near(mx, 2 / Math.hypot(b, g), 1e-5));
  check('x を 1000 倍にすると、波の大きさは 1000^β 倍（β = 0.5 と 0.7）', near(waveAmp(1e6, 0.7, g) / waveAmp(1e3, 0.7, g), Math.pow(1000, 0.7), 1e-9) && near(waveAmp(1e6, 0.5, g) / waveAmp(1e3, 0.5, g), Math.sqrt(1000), 1e-9));
  let worst = 0; for (let x = 100; x <= XMAX01; x++) worst = Math.max(worst, Math.abs(psi01[x] - x) / Math.sqrt(x), Math.abs(psi01[x - 1] - x) / Math.sqrt(x));
  check('本物：100 ≤ x ≤ 10^6 のすべての整数で |ψ(x) − x| / √x < 1.2（最大 ' + fmtN(worst, 3) + '）', worst < 1.2 && worst > 0.3);
  let n5 = 0, n7 = 0;
  for (let i = 0; i < xs01.length; i++) if (xs01[i] > 1e5) { n5 = Math.max(n5, Math.abs(err01[i] + fakePair(xs01[i], 0.5, g)) / Math.sqrt(xs01[i])); n7 = Math.max(n7, Math.abs(err01[i] + fakePair(xs01[i], 0.7, g)) / Math.sqrt(xs01[i])); }
  check('にせのゼロ点：x > 10^5 での |誤差| / √x の最大は、β = 0.5 で ' + fmtN(n5, 2) + '、β = 0.7 で ' + fmtN(n7, 2) + '（0.7 のほうが大きい）', n7 > n5 && n7 > 1);
  check('ψ(10) = log 2520（2·3·2·5·7·2·3 = 2520）', near(psi01[10], Math.log(2520), 1e-12));
  check('対のゼロ点：β = 1/2 では波は 1 組だけ、β = 0.7 では 0.3 の波が加わる（0.3 の波のほうが小さい）', fakePair(500, 0.5, g) === fakeWave(500, 0.5, g) && waveAmp(500, 0.3, g) < waveAmp(500, 0.7, g));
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
