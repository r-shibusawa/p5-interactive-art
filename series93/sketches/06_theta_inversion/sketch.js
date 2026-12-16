// ============================================
// 06 テータの反転公式 ─ 【古典】 ϑ(t) = Σ e^(−π n² t)（n は全部の整数、t > 0）は、ϑ(1/t) = √t·ϑ(t) をみたす（04 のポアソン和公式から出る）。
// t が大きいとき ϑ(t) はほぼ 1（n = 0 の項だけ）。だから t が小さいとき ϑ(t) = ϑ(1/t)/√t ≈ 1/√t。
// 「t → 0 の爆発のしかた」が「t → ∞ の穏やかさ」からぴったり分かる。そのまま足すと何十項もいる和が、反対側では 1〜2 項で済む
// ← → t を動かす　マウス グラフの上で t を選ぶ　S 画像を保存
// ============================================

let t06 = 0.2;                           // ★ 最初の t
const TLO06 = 0.01, THI06 = 100;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function termBars(t, x, y, w, h, col) { // e^(−π n² t) を n = 0…14 の棒で
  let bw = w / 15;
  stroke(...LINEC); strokeWeight(1); line(x, y + h, x + w, y + h);
  for (let n = 0; n < 15; n++) { let e = Math.exp(-Math.PI * n * n * t); noStroke(); fill(...col); rect(x + n * bw + 2, y + h - Math.max(e > 1e-17 ? 1.5 : 0, e * h), bw - 4, Math.max(e > 1e-17 ? 1.5 : 0, e * h)); noteC(String(n), x + n * bw + bw / 2, y + h + 11, DIMC, 11); }
}

function draw() {
  nightBg();
  hudTitle('テータの反転公式：ϑ(1/t) = √t · ϑ(t)', '← → t を動かす　マウス グラフの上で t を選ぶ　S 画像を保存');
  let g = { x: 70, y: 130, w: 540, h: 420, x0: -2, x1: 2, y0: -0.2, y1: 1.1 };   // 両対数：横 log10 t、縦 log10 ϑ
  plotAxes(g, 't（対数めもり）', 'ϑ(t)（対数めもり）', [], []);
  for (let e = -2; e <= 2; e++) noteC(e === 0 ? '1' : e > 0 ? String(10 ** e) : String(10 ** e), gX(g, e), g.y + g.h + 12, DIMC, 12);
  for (let v of [1, 2, 5, 10]) { noteR(String(v), g.x - 6, gY(g, Math.log10(v)) + 4, DIMC, 12); stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, Math.log10(v)), g.x + g.w, gY(g, Math.log10(v))); }
  if (mouseIsPressed && mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y && mouseY < g.y + g.h) t06 = clampv(Math.pow(10, g.x0 + (mouseX - g.x) / g.w * 4), TLO06, THI06);
  let xs = [], ys = [], as = [];
  for (let i = 0; i <= 200; i++) { let lt = -2 + i / 50, t = Math.pow(10, lt); xs.push(lt); ys.push(Math.log10(thetaFast(t))); as.push(lt < 0.4 ? -lt / 2 : NaN); }
  drawingContext.setLineDash([6, 6]); drawCurve(g, xs, as, GOLD, 1.5); drawingContext.setLineDash([]);
  drawCurve(g, xs, ys, AQUA, 3);
  note('点線：1/√t', gX(g, -1.6), gY(g, 0.8) - 22, GOLD, 13);
  let a = thetaDirect(t06), b = thetaDirect(1 / t06);
  for (let [t, v, col, nm] of [[t06, a.v, AQUA, 't'], [1 / t06, b.v, ROSE, '1/t']]) {
    let x = gX(g, Math.log10(t)), y = gY(g, Math.log10(v)); stroke(...col); strokeWeight(1); line(x, g.y + g.h, x, y); noStroke(); fill(...col); circle(x, y, 11); noteC(nm, x, y - 18, col, 15);
  }
  note('t と 1/t は、t = 1 をはさんで左右対称の位置', g.x, g.y + g.h + 56, DIMC, 13);
  // 右：数と項
  let px = 660, pw = width - px - 30;
  panelBox(px, 110, pw, 190);
  note('t = ' + t06.toPrecision(4), px + 20, 144, AQUA, 20); note('1/t = ' + (1 / t06).toPrecision(4), px + 220, 144, ROSE, 20);
  note('ϑ(t) = ' + a.v.toFixed(12), px + 20, 178, AQUA, 17); note('（' + a.terms + ' 項まで足した）', px + 300, 178, DIMC, 13);
  note('ϑ(1/t) = ' + b.v.toFixed(12), px + 20, 206, ROSE, 17); note('（' + b.terms + ' 項まで足した）', px + 300, 206, DIMC, 13);
  note('√t · ϑ(t) = ' + (Math.sqrt(t06) * a.v).toFixed(12), px + 20, 240, GOLD, 17);
  note('差 |ϑ(1/t) − √t·ϑ(t)| = ' + fmtE(Math.abs(b.v - Math.sqrt(t06) * a.v)), px + 20, 270, OKC, 15);
  note('足す項 e^(−π n² t)（n = 0, 1, 2, …。n ≥ 1 は ±n の 2 つぶん）', px, 336, INK, 14);
  note('t = ' + t06.toPrecision(3) + ' のとき', px, 362, AQUA, 14); termBars(t06, px, 370, pw, 100, AQUA);
  note('1/t = ' + (1 / t06).toPrecision(3) + ' のとき', px, 522, ROSE, 14); termBars(1 / t06, px, 530, pw, 100, ROSE);
  note('【古典】ゆっくり減る和（項が多い側）を、すぐ終わる和（項が少ない側）に取りかえられる。', px, 680, DIMC, 13);
  note('12 で、これがゼータ関数の対称性になる', px, 700, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) t06 = Math.min(THI06, t06 * 1.15); else if (key === LEFT_ARROW) t06 = Math.max(TLO06, t06 / 1.15);
  else if (key === 's' || key === 'S') saveCanvas('theta_inversion', 'png');
  return false;
}

// やってみよう
// 1. ← で t = 0.01 まで小さくしよう。ϑ(t) を直接足すと何項いる？ 反対側の ϑ(1/t) は何項？
// 2. t = 1 では左右の棒グラフが同じになる。ϑ(1) = 1.0864348112… は、反転公式が「何も言わない」点
// 3. グラフの水色の曲線は、t が小さいところで金色の点線（1/√t）に重なる。差 ϑ(t) − 1/√t はどのくらい小さい？
// 4. 05 の輪の熱で言うと、t → 0 で温度が 1/√t の速さで高くなるのは、輪を回りこむ前の「まっすぐな線の上の熱」だから

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let t of [0.2, 0.5, 1, 3]) { let a = thetaDirect(1 / t).v, b = Math.sqrt(t) * thetaDirect(t).v; check('t = ' + t + '：ϑ(1/t) = √t·ϑ(t)（そのまま足した値どうし、差 < 1e-12。値 ' + a.toFixed(8) + '）', near(a, b, 1e-12) && a > 1); }
  check('t が小さいと ϑ(t) ≈ 1/√t：t = 0.05 で |√t·ϑ(t) − 1| < 1e-12', Math.abs(Math.sqrt(0.05) * thetaDirect(0.05).v - 1) < 1e-12);
  check('項の数：t = 0.01 をそのまま足すと ' + thetaDirect(0.01).terms + ' 項、反対側 t = 100 は ' + thetaDirect(100).terms + ' 項', thetaDirect(0.01).terms >= 30 && thetaDirect(100).terms <= 2);
  let h = 1e-5, t = 0.7, lhs = (thetaDirect(t + h).v - thetaDirect(t - h).v) / (2 * h), f = (s) => thetaDirect(1 / s).v / Math.sqrt(s), rhs = (f(t + h) - f(t - h)) / (2 * h);
  check('微分しても成り立つ：d/dt ϑ(t) = d/dt [ϑ(1/t)/√t]（t = 0.7、差分、差 < 1e-6）', Math.abs(lhs - rhs) < 1e-6 && lhs < 0);
  check('ϑ(t) は t とともに減り、1 に近づく：ϑ(0.5) > ϑ(1) > ϑ(2) > 1、ϑ(10) − 1 < 1e-12', thetaDirect(0.5).v > thetaDirect(1).v && thetaDirect(1).v > thetaDirect(2).v && thetaDirect(2).v > 1 && thetaDirect(10).v - 1 < 1e-12);
  reportSelfTest();
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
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
// ---- テータ関数の値（級数を、項が 1e-17 より小さくなるまで足す）
function thetaDirect(t) {              // ϑ(t) = Σ e^(−π n² t)（n は全部の整数）。t > 0。返すのは { v: 値, terms: 足した n の数 }
  let v = 1, n = 1;
  for (; n < 5000; n++) { let e = Math.exp(-Math.PI * n * n * t); v += 2 * e; if (e < 1e-17) break; }
  return { v, terms: n };
}
function thetaFast(t) { return t >= 1 ? thetaDirect(t).v : thetaDirect(1 / t).v / Math.sqrt(t); }   // 反転公式で、いつも速い側を使う
function thetaTau(x, y) {              // θ(τ) = Σ e^(πi n² τ)、τ = x + iy（y > 0）
  let re = 1, im = 0;
  for (let n = 1; n < 400; n++) {
    let e = Math.exp(-Math.PI * n * n * y); if (e < 1e-17) break;
    let ph = Math.PI * ((n * n * x) % 2); re += 2 * e * Math.cos(ph); im += 2 * e * Math.sin(ph);
  }
  return [re, im];
}
function phaseRGB(ang, v) {            // 偏角 → 色あい、v（0〜1）→ 明るさ
  let h = ((ang / (2 * Math.PI)) % 1 + 1) % 1 * 6, k = Math.floor(h), f = h - k, s = 0.72, p = v * (1 - s), q = v * (1 - s * f), u = v * (1 - s * (1 - f));
  let c = k === 0 ? [v, u, p] : k === 1 ? [q, v, p] : k === 2 ? [p, v, u] : k === 3 ? [p, q, v] : k === 4 ? [u, p, v] : [v, p, q];
  return [255 * c[0], 255 * c[1], 255 * c[2]];
}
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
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
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
