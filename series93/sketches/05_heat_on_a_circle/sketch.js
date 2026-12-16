// ============================================
// 05 輪の上の熱 ─ 【古典】長さ 1 の輪の 1 点に熱を置くと、時刻 t の温度は 2 通りの式で書ける。
// ① 像の和：まっすぐな線の上の熱（ガウス関数）が輪を何周もして重なる  u = Σ e^(−(x + n)²/(4t)) / √(4πt)
// ② 波の和（フーリエ級数）：細かい波ほど速く消える  u = Σ e^(−4π² k² t)·cos(2π k x)
// 2 つは同じ関数（04 のポアソン和公式）。これがテータ関数：u(0, t) = ϑ(4πt)。t が小さいと ① が、大きいと ② が少ない項で済む。熱伝導はシリーズ 55
// ← → 時刻 t　↑ ↓ 使う項の数 M　スペース 時間を流す　R 最初から　S 画像を保存
// ============================================

let t05 = 0.004, m05 = 1, play05 = false;   // ★ 最初の時刻 t、使う項の数 M（|n| ≤ M、|k| ≤ M）
const TMIN05 = 0.0005, TMAX05 = 0.5;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function heatImages(x, t, M) { let s = 0; for (let n = -M; n <= M; n++) s += Math.exp(-((x + n) * (x + n)) / (4 * t)); return s / Math.sqrt(4 * Math.PI * t); }
function heatWaves(x, t, M) { let s = 1; for (let k = 1; k <= M; k++) s += 2 * Math.exp(-4 * Math.PI * Math.PI * k * k * t) * Math.cos(2 * Math.PI * k * x); return s; }
function heatExact(x, t) { return t < 0.05 ? heatImages(x, t, 12) : heatWaves(x, t, 40); }   // 速く終わる側で計算した「正しい値」
function heatColor(u, top) { let f = clampv(u / top, 0, 1), g = Math.pow(f, 0.6); return [40 + 215 * g, 44 + 170 * g * g, 110 + 20 * g - 90 * g * g]; }

function draw() {
  nightBg();
  hudTitle('輪の上の熱：像の和 = 波の和 = テータ関数', '← → 時刻 t　↑ ↓ 使う項の数 M　スペース 時間を流す　R 最初から　S 画像を保存');
  if (play05) { t05 *= 1.012; if (t05 > TMAX05) { t05 = TMAX05; play05 = false; } }
  let cx = 250, cy = 400, R = 150, top = heatExact(0, t05), NS = 240;
  // 輪：温度を色と、外向きの高さで
  for (let i = 0; i < NS; i++) {
    let x = (i + 0.5) / NS - 0.5, u = heatExact(x, t05), a0 = -Math.PI / 2 + 2 * Math.PI * (i / NS - 0.5), a1 = a0 + 2 * Math.PI / NS + 0.01, c = heatColor(u, top), h = 6 + 70 * u / Math.max(top, 2.5);
    noStroke(); fill(...c); beginShape(); vertex(cx + R * Math.cos(a0), cy + R * Math.sin(a0)); vertex(cx + (R + h) * Math.cos(a0), cy + (R + h) * Math.sin(a0)); vertex(cx + (R + h) * Math.cos(a1), cy + (R + h) * Math.sin(a1)); vertex(cx + R * Math.cos(a1), cy + R * Math.sin(a1)); endShape(CLOSE);
  }
  noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, 2 * R);
  noteC('熱を置いた点', cx, cy - R + 24, GOLD, 13); noteC('（x = 0）', cx, cy - R + 42, GOLD, 12); noteC('反対側 x = ±1/2', cx, cy + R - 20, DIMC, 12);
  noteC('t = ' + t05.toPrecision(3), cx, cy - 6, INK, 22); noteC(play05 ? '時間が流れている' : 'スペースで時間を流す', cx, cy + 22, DIMC, 13);
  // グラフ
  let g = { x: 530, y: 130, w: width - 590, h: 300, x0: -0.5, x1: 0.5, y0: -0.3 * Math.max(2, top), y1: Math.max(2.2, top * 1.08) };
  plotAxes(g, '輪の上の位置 x', '温度 u(x, t)', [-0.5, -0.25, 0, 0.25, 0.5], [0, 1, +(g.y1 / 1.08).toPrecision(3)]);
  let xs = [], ex = [], im = [], wv = [], e1 = 0, e2 = 0;
  for (let i = 0; i <= 400; i++) { let x = -0.5 + i / 400; xs.push(x); let u = heatExact(x, t05), a = heatImages(x, t05, m05), b = heatWaves(x, t05, m05); ex.push(u); im.push(a); wv.push(b); e1 = Math.max(e1, Math.abs(a - u)); e2 = Math.max(e2, Math.abs(b - u)); }
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 1), g.x + g.w, gY(g, 1)); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  drawCurve(g, xs, ex, INK, 5); drawCurve(g, xs, wv, ROSE, 2); drawCurve(g, xs, im, AQUA, 2);
  legend(g.x + 16, g.y + 20, [[INK, '正しい温度'], [AQUA, '① 像の和（|n| ≤ ' + m05 + '）'], [ROSE, '② 波の和（|k| ≤ ' + m05 + '）']]);
  let py = 490; panelBox(530, py, width - 590, 200);
  note('使う項：M = ' + m05 + '（それぞれ ' + (2 * m05 + 1) + ' 項）', 550, py + 30, INK, 16);
  note('① 像の和のずれ（最大）　' + fmtE(e1), 550, py + 62, AQUA, 16); note(e1 < 1e-6 ? '✓ 十分' : 'まだ足りない', 900, py + 62, e1 < 1e-6 ? OKC : DIMC, 14);
  note('② 波の和のずれ（最大）　' + fmtE(e2), 550, py + 90, ROSE, 16); note(e2 < 1e-6 ? '✓ 十分' : 'まだ足りない', 900, py + 90, e2 < 1e-6 ? OKC : DIMC, 14);
  note('熱を置いた点の温度　u(0, t) = ' + fmtN(top, 6) + '　= ϑ(4πt) = ' + fmtN(thetaFast(4 * Math.PI * t05), 6), 550, py + 124, GOLD, 15);
  let tot = 0; for (let i = 0; i < 400; i++) tot += ex[i] / 400;
  note('熱の総量（輪を 1 周足す）= ' + fmtN(tot, 8) + '　（いつも 1：熱は広がるだけで、なくならない）', 550, py + 152, INK, 15);
  note('【古典】t → 大：全体が温度 1 にそろう。t → 小：鋭い山。同じ関数を、得意な側の式で計算できる', 550, py + 182, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) t05 = Math.min(TMAX05, t05 * 1.25); else if (key === LEFT_ARROW) t05 = Math.max(TMIN05, t05 / 1.25);
  else if (key === UP_ARROW) m05 = Math.min(12, m05 + 1); else if (key === DOWN_ARROW) m05 = Math.max(0, m05 - 1);
  else if (key === ' ') play05 = !play05;
  else if (key === 'r' || key === 'R') { t05 = TMIN05; play05 = false; }
  else if (key === 's' || key === 'S') saveCanvas('heat_on_a_circle', 'png');
  return false;
}

// やってみよう
// 1. R で最初に戻し、スペースで時間を流そう。山が広がって、やがて反対側（x = ±1/2）で左右からの熱が出会う
// 2. t = 0.004 で M = 1 にすると、① はぴったり、② は波打ってぜんぜん合わない。② が合うまで ↑ で M を増やそう
// 3. → で t = 0.1 にすると逆転する。② は M = 1〜2 で合い、① は M を増やさないと合わない。入れかわるのは t がいくつのあたり？
// 4. u(0, t) = ϑ(4πt)。06 の反転公式 ϑ(1/s) = √s·ϑ(s) は、この「① = ②」を x = 0 で書いたもの

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0; for (let t of [0.002, 0.01, 0.05, 0.3]) for (let x of [0, 0.1, 0.25, 0.5, -0.3]) worst = Math.max(worst, Math.abs(heatImages(x, t, 40) - heatWaves(x, t, 400)));
  check('① 像の和 = ② 波の和（t 4 通り × x 5 通り、差 < 1e-10）', worst < 1e-10);
  let okTot = true; for (let t of [0.002, 0.05, 0.4]) { let s = 0, M = 2000; for (let i = 0; i < M; i++) s += heatImages(i / M - 0.5, t, 40) / M; if (!near(s, 1, 1e-10)) okTot = false; }
  check('熱の総量 = 1（t = 0.002, 0.05, 0.4。輪を 2000 等分して足す、差 < 1e-10）', okTot);
  check('熱を置いた点の温度はテータ関数：u(0, t) = ϑ(4πt)（t = 0.003, 0.02, 0.2、差 < 1e-12）', [0.003, 0.02, 0.2].every((t) => near(heatImages(0, t, 40), thetaDirect(4 * Math.PI * t).v, 1e-12)));
  let h = 1e-4, x = 0.2, t = 0.03, ut = (heatExact(x, t + h) - heatExact(x, t - h)) / (2 * h), uxx = (heatExact(x + 0.001, t) - 2 * heatExact(x, t) + heatExact(x - 0.001, t)) / 1e-6;
  check('熱の方程式 ∂u/∂t = ∂²u/∂x² をみたす（x = 0.2、t = 0.03 での差分、相対差 < 1e-4）', Math.abs(ut - uxx) < 1e-4 * Math.abs(uxx));
  check('t = 0.5 では、どこもほぼ温度 1（差 < 1e-6）。どの t でも温度は正で、いちばん高いのは x = 0', Math.abs(heatExact(0.37, 0.5) - 1) < 1e-6 && [0.001, 0.02, 0.2].every((tt) => heatExact(0.5, tt) > 0 && heatExact(0, tt) > heatExact(0.1, tt)));
  check('t = 0.004：M = 1 の像の和は合う（ずれ < 1e-9）が、M = 1 の波の和は合わない（ずれ > 1）。t = 0.2 では逆', Math.abs(heatImages(0, 0.004, 1) - heatExact(0, 0.004)) < 1e-9 && Math.abs(heatWaves(0, 0.004, 1) - heatExact(0, 0.004)) > 1 && Math.abs(heatWaves(0, 0.2, 2) - heatExact(0, 0.2)) < 1e-9 && Math.abs(heatImages(0.5, 0.2, 1) - heatExact(0.5, 0.2)) > 1e-3);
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
