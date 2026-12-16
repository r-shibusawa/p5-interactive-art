// ============================================
// 12 テータからゼータへ ─ 【古典】リーマン（1859）の方法。ψ(t) = Σ_{n ≥ 1} e^(−π n² t) = (ϑ(t) − 1)/2 に t^(s/2) を掛けて積分すると、
// Λ(s) = π^(−s/2)·Γ(s/2)·ζ(s) が出る（n ごとに積分すると 1/n^s が出てくるから）。積分を t = 1 で切り、0〜1 の側に 06 の反転公式を使うと
// Λ(s) = ∫_1^∞ ψ(t)·(t^(s/2) + t^((1−s)/2)) dt/t − 1/s − 1/(1 − s)。この式は s と 1 − s を入れかえても同じ → ξ(s) = ξ(1 − s)（関数等式）。
// ここで ξ(s) = (1/2)·s(s − 1)·Λ(s)。左の色分けは ξ(s)（色あい = 偏角、明るさ = 大きさの目安）。まん中のたての線 Re s = 1/2 が対称の軸。
// 右では、テータの積分で出した値と、テータを使わない別の計算（ガンマ関数 × ゼータ関数の級数）を s と 1 − s の両方でくらべる。ゼロ点はシリーズ 92 の 00
// クリック・ドラッグ s を選ぶ　← → 実部　↑ ↓ 虚部　C 線 Re s = 1/2 の上へ　S 画像を保存
// ============================================

const RE12 = [-2, 3], IM12 = [-28, 28];  // ★ 色分けする範囲（実部、虚部）
let s12 = [0.3, 6], buf12 = null, row12 = 0, crit12 = null;   // ★ 最初の s

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  buf12 = createGraphics(100, 140); buf12.pixelDensity(1); buf12.background(...PANEL); buf12.loadPixels();
  crit12 = critCurve(280, 28);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function critScale(t) { return Math.exp(Math.PI * t / 4) / Math.pow(1 + t, 1.75); }   // ξ(1/2 + it) は急に小さくなるので、見やすい大きさに直す倍率
function critCurve(n, tmax) { let ts = [], vs = []; for (let i = 0; i <= n; i++) { let t = tmax * i / n; ts.push(t); vs.push(xiTheta([0.5, t])[0] * critScale(t)); } return [ts, vs]; }
function signChanges(vs) { let c = 0; for (let i = 1; i < vs.length; i++) if (vs[i - 1] * vs[i] < 0) c++; return c; }
function findZero(a, b) { let fa = xiTheta([0.5, a])[0]; for (let i = 0; i < 40; i++) { let m = (a + b) / 2, fm = xiTheta([0.5, m])[0]; if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; }   // 2 分法
function mellinDirect(sr) { let sum = 0, h = 0.05; for (let u = -60; u <= 6; u += h) sum += psiTh(Math.exp(u)) * Math.exp(u * sr / 2) * h; return sum; }   // 切らずに 0 から ∞ まで積分（実数 s > 1）
function planeBox() { return { x: 46, y: 150, w: 330, h: Math.max(200, Math.min(560, height - 240)) }; }
function toScr(s) { let b = planeBox(); return [b.x + (s[0] - RE12[0]) / (RE12[1] - RE12[0]) * b.w, b.y + (IM12[1] - s[1]) / (IM12[1] - IM12[0]) * b.h]; }
function renderRows12() {
  let t0 = millis(), bw = buf12.width, bh = buf12.height;
  while (row12 < bh && millis() - t0 < 7) {
    let im = IM12[1] - (row12 + 0.5) / bh * (IM12[1] - IM12[0]);
    for (let i = 0; i < bw; i++) {
      let re = RE12[0] + (i + 0.5) / bw * (RE12[1] - RE12[0]), v = xiTheta([re, im]), mg = cAbs(v) * critScale(Math.abs(im));
      let c = phaseRGB(cArg(v), 0.2 + 0.8 * (1 - 1 / (1 + 3 * mg))), o = 4 * (row12 * bw + i);
      buf12.pixels[o] = c[0]; buf12.pixels[o + 1] = c[1]; buf12.pixels[o + 2] = c[2]; buf12.pixels[o + 3] = 255;
    }
    row12++;
  }
  buf12.updatePixels();
}

function draw() {
  nightBg();
  hudTitle('テータからゼータへ：反転公式が、関数等式 ξ(s) = ξ(1 − s) になる', 'クリック・ドラッグ s を選ぶ　← → 実部　↑ ↓ 虚部　C 線 Re s = 1/2 の上へ　S 画像を保存');
  if (row12 < buf12.height) renderRows12();
  let b = planeBox();
  if (mouseIsPressed && mouseX > b.x && mouseX < b.x + b.w && mouseY > b.y && mouseY < b.y + b.h) s12 = [RE12[0] + (mouseX - b.x) / b.w * (RE12[1] - RE12[0]), IM12[1] - (mouseY - b.y) / b.h * (IM12[1] - IM12[0])];
  image(buf12, b.x, b.y, b.w, b.h);
  noFill(); stroke(...LINEC); strokeWeight(1); rect(b.x, b.y, b.w, b.h);
  let cxl = toScr([0.5, 0])[0]; stroke(...INK); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(cxl, b.y, cxl, b.y + b.h); drawingContext.setLineDash([]);
  note('ξ(s) の色分け（s の平面）', b.x, b.y - 26, INK, 14); note('点線：Re s = 1/2', b.x, b.y - 8, DIMC, 12);
  for (let r = RE12[0]; r <= RE12[1]; r++) noteC(String(r).replace('-', '−'), toScr([r, 0])[0], b.y + b.h + 11, DIMC, 11);
  for (let im = -20; im <= 20; im += 10) noteR(String(im).replace('-', '−') + 'i', b.x - 5, toScr([0, im])[1] + 4, DIMC, 11);
  let s1 = [1 - s12[0], -s12[1]];
  for (let [p, col, nm] of [[s12, GOLD, 's'], [s1, AQUA, '1 − s']]) { let q = toScr(p); if (q[1] < b.y || q[1] > b.y + b.h) continue; noFill(); stroke(0, 0, 0, 170); strokeWeight(4); circle(q[0], q[1], 13); stroke(...col); strokeWeight(2); circle(q[0], q[1], 13); noStroke(); fill(0, 0, 0, 150); rect(q[0] + 9, q[1] - 20, textWidth(nm) + 12, 18, 4); note(nm, q[0] + 14, q[1] - 6, col, 13); }
  // 右上：数
  let px = 420, pw = width - px - 30, nearPole = cAbs(s12) < 0.03 || cAbs(s1) < 0.03;
  let lt = lambdaTheta(s12), lg = lambdaGamma(s12), lg1 = lambdaGamma(s1), xs = xiFrom(lg, s12), xs1 = xiFrom(lg1, s1), xt = xiTheta(s12);
  panelBox(px, 104, pw, 250);
  note('s = ' + cStr(s12, 3), px + 20, 136, GOLD, 19); note('1 − s = ' + cStr(s1, 3), px + 280, 136, AQUA, 19);
  note('テータの積分で', px + 20, 170, DIMC, 13); note('Λ(s) = ' + (nearPole ? '（s = 0, 1 のそばは ∞）' : cStr(lt, 9)), px + 190, 170, INK, 16);
  note('別の計算（Γ と ζ）で', px + 20, 198, DIMC, 13); note('Λ(s) = ' + (nearPole ? '—' : cStr(lg, 9)), px + 190, 198, GOLD, 16);
  note('同じく 1 − s で', px + 20, 226, DIMC, 13); note('Λ(1 − s) = ' + (nearPole ? '—' : cStr(lg1, 9)), px + 190, 226, AQUA, 16);
  if (!nearPole) note('差 ' + fmtE(cDist(lt, lg)) + '　／　' + fmtE(cDist(lg, lg1)), px + 590, 198, OKC, 13);
  stroke(...LINEC); strokeWeight(1); line(px + 20, 244, px + pw - 20, 244);
  note('ξ(s) = ' + cStr(nearPole ? xt : xs, 9), px + 20, 276, GOLD, 18); note('ξ(1 − s) = ' + cStr(nearPole ? xiTheta(s1) : xs1, 9), px + 20, 306, AQUA, 18);
  note('（ξ = (1/2)·s(s − 1)·Λ）', px + 430, 276, DIMC, 13);
  note('【古典】ξ(0) = ξ(1) = 1/2。Re s = 1/2 の上では ξ は実数', px + 20, 338, DIMC, 13);
  // 右中：積分の中身
  let g = { x: px + 40, y: 400, w: pw - 60, h: 130, x0: 1, x1: 5, y0: -0.06, y1: 0.06 };
  let ts = [], f1 = [], f2 = [], big = 1e-9;
  for (let i = 0; i <= 200; i++) { let t = 1 + i / 50, u = Math.log(t), p = psiTh(t) / t, a = Math.exp(u * s12[0] / 2), c = Math.exp(u * (1 - s12[0]) / 2), ph = u * s12[1] / 2; ts.push(t); f1.push(p * a * Math.cos(ph)); f2.push(p * c * Math.cos(ph)); big = Math.max(big, Math.abs(f1[i]), Math.abs(f2[i])); }
  g.y0 = -big * 1.1; g.y1 = big * 1.1;
  plotAxes(g, 't', '積分の中身（実部）：ψ(t)·t^(s/2)/t（金）と ψ(t)·t^((1−s)/2)/t（水色）。t = 3 でほぼ終わる', [1, 2, 3, 4, 5], [0]);
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  drawCurve(g, ts, f1, GOLD, 2); drawCurve(g, ts, f2, AQUA, 2);
  // 右下：Re s = 1/2 の上の ξ
  let lo12 = Math.min(...crit12[1]), hi12 = Math.max(...crit12[1]), g2 = { x: px + 40, y: 596, w: pw - 60, h: 110, x0: 0, x1: 28, y0: lo12 - 0.12 * (hi12 - lo12), y1: hi12 + 0.12 * (hi12 - lo12) };
  plotAxes(g2, 't', 'ξ(1/2 + it) × 見やすくする倍率（実数）。0 を横切るところがゼータ関数のゼロ点（t ≈ 14.13, 21.02, 25.01）', [0, 7, 14, 21, 28], [0]);
  stroke(...LINEC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  drawCurve(g2, crit12[0], crit12[1], ROSE, 2);
  if (Math.abs(s12[0] - 0.5) < 0.02 && Math.abs(s12[1]) <= 28) { stroke(...GOLD); strokeWeight(1.5); line(gX(g2, Math.abs(s12[1])), g2.y, gX(g2, Math.abs(s12[1])), g2.y + g2.h); }
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) s12[0] += 0.1; else if (key === LEFT_ARROW) s12[0] -= 0.1;
  else if (key === UP_ARROW) s12[1] += 0.5; else if (key === DOWN_ARROW) s12[1] -= 0.5;
  else if (key === 'c' || key === 'C') s12[0] = 0.5;
  else if (key === 's' || key === 'S') saveCanvas('theta_to_zeta', 'png');
  s12 = [clampv(Math.round(s12[0] * 1000) / 1000, RE12[0], RE12[1]), clampv(Math.round(s12[1] * 1000) / 1000, IM12[0], IM12[1])];
  return false;
}

// やってみよう
// 1. s を動かして、金（s での値）と水色（1 − s での値）の Λ がいつも同じになることを確かめよう。2 つは別々に計算している
// 2. 色分けの図は、点 s = 1/2 のまわりに 180° 回しても同じ模様。点線の上で色が集まっている点（全部の色が出会う点）が、ξ のゼロ点
// 3. C で点線の上に乗せ、↑ で t = 14 のあたりへ。ξ(s) の符号が変わるところを探そう。下のグラフが 0 を横切る場所と合う？
// 4. s = 2 では Λ(2) = π^(−1)·Γ(1)·ζ(2) = π/6 = 0.5235987…。1 − s = −1 でも同じ値。ζ(−1) = −1/12 が出てくる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pts = [[0.3, 0], [2, 0], [0.5, 3]], w1 = 0, w2 = 0, w3 = 0;
  for (let s of pts) { let s1 = [1 - s[0], -s[1]], lg = lambdaGamma(s), lg1 = lambdaGamma(s1); w1 = Math.max(w1, cDist(lambdaTheta(s), lg)); w2 = Math.max(w2, cDist(lambdaTheta(s1), lg1)); w3 = Math.max(w3, cDist(xiFrom(lg, s), xiFrom(lg1, s1))); }
  check('s = 0.3, 2, 0.5 + 3i：テータの積分の Λ(s) = 別の計算 π^(−s/2)·Γ(s/2)·ζ(s)（差 < 1e-8）', w1 < 1e-8);
  check('1 − s = 0.7, −1, 0.5 − 3i でも一致（差 < 1e-8）', w2 < 1e-8);
  check('関数等式 ξ(s) = ξ(1 − s)：両側を「別の計算」でそれぞれ出してくらべる（3 点、差 < 1e-8）', w3 < 1e-8);
  check('ζ(2) = π²/6、ζ(−1) = −1/12、Γ(1/2) = √π、Γ(5) = 24（級数と近似式の確認、1e-10）', near(cZeta([2, 0])[0], Math.PI * Math.PI / 6, 1e-10) && near(cZeta([-1, 0])[0], -1 / 12, 1e-10) && near(cGamma([0.5, 0])[0], Math.sqrt(Math.PI), 1e-10) && near(cGamma([5, 0])[0], 24, 1e-10));
  check('Λ(2) = π/6（ζ(2) = π²/6 から）：テータの積分の値 ' + lambdaTheta([2, 0])[0].toFixed(10), near(lambdaTheta([2, 0])[0], Math.PI / 6, 1e-10) && near(xiTheta([2, 0])[0], Math.PI / 6, 1e-10));
  check('切らない積分 ∫_0^∞ ψ(t)·t^(s/2) dt/t = π^(−s/2)·Γ(s/2)·ζ(s)（s = 2, 3、差 < 1e-8）', near(mellinDirect(2), lambdaGamma([2, 0])[0], 1e-8) && near(mellinDirect(3), lambdaGamma([3, 0])[0], 1e-8));
  check('ξ(0) = ξ(1) = 1/2、Re s = 1/2 の上では実数（t = 3, 10 で虚部 < 1e-12）', near(xiTheta([0, 0])[0], 0.5, 1e-12) && near(xiTheta([1, 0])[0], 0.5, 1e-12) && Math.abs(xiTheta([0.5, 3])[1]) < 1e-12 && Math.abs(xiFrom(lambdaGamma([0.5, 10]), [0.5, 10])[1]) < 1e-10);
  let z = findZero(14, 14.5), cv = critCurve(280, 28);
  check('ξ(1/2 + it) は t = ' + z.toFixed(4) + ' で 0 を横切る（14.134 と 14.136 のあいだ）。0 ≤ t ≤ 28 で横切るのは 3 回', z > 14.134 && z < 14.136 && signChanges(cv[1]) === 3);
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
// ---- 複素数の道具（[実部, 虚部] の配列）
function cAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function cSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function cMul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
function cDiv(a, b) { let d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }
function cAbs(a) { return Math.hypot(a[0], a[1]); }
function cArg(a) { return Math.atan2(a[1], a[0]); }
function cExp(a) { let e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; }
function cSqrt(a) { let r = Math.sqrt(cAbs(a)), t = cArg(a) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }   // 実部が 0 以上の方の平方根
function cPowR(x, s) { let l = Math.log(x); return cExp([s[0] * l, s[1] * l]); }   // 正の実数 x の複素数乗 x^s
function cDist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function cStr(a, d) { return fmtN(a[0], d) + (a[1] < -0.5 * Math.pow(10, -(d === undefined ? 2 : d)) ? ' − ' : ' + ') + fmtN(Math.abs(a[1]), d) + ' i'; }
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
// ---- ガンマ関数とゼータ関数（テータを使わない、別の計算。くらべる相手にする）
const LANCZ = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function cGamma(s) {                   // 複素数のガンマ関数（よく使われる近似式、実部が小さいときは反転公式 Γ(s)Γ(1 − s) = π / sin(πs)）
  if (s[0] < 0.5) {
    let ps = [Math.PI * s[0], Math.PI * s[1]], sn = [Math.sin(ps[0]) * Math.cosh(ps[1]), Math.cos(ps[0]) * Math.sinh(ps[1])];
    return cDiv([Math.PI, 0], cMul(sn, cGamma([1 - s[0], -s[1]])));
  }
  let z = [s[0] - 1, s[1]], x = [LANCZ[0], 0];
  for (let i = 1; i < 9; i++) x = cAdd(x, cDiv([LANCZ[i], 0], [z[0] + i, z[1]]));
  let t = [z[0] + 7.5, z[1]], lt = [Math.log(cAbs(t)), cArg(t)];
  let pw = cExp(cMul([z[0] + 0.5, z[1]], lt));
  return cMul(cMul([Math.sqrt(2 * Math.PI), 0], pw), cMul(cExp([-t[0], -t[1]]), x));
}
const ETA_N = 40; let etaD = null;
function cZeta(s) {                    // ζ(s)：符号が交互の級数 η(s) = Σ (−1)^(n−1) / n^s を、収束を速める重みをつけて足し、ζ = η / (1 − 2^(1−s))
  if (!etaD) { etaD = []; let acc = 0, c = 1; for (let k = 0; k <= ETA_N; k++) { if (k > 0) c *= (ETA_N + k - 1) * 4 * (ETA_N - k + 1) / ((2 * k - 1) * (2 * k)); acc += c; etaD[k] = acc; } }
  let sum = [0, 0], dn = etaD[ETA_N];
  for (let k = 0; k < ETA_N; k++) { let w = (k % 2 === 0 ? 1 : -1) * (etaD[k] - dn), p = cPowR(k + 1, [-s[0], -s[1]]); sum = cAdd(sum, [w * p[0], w * p[1]]); }
  let eta = [-sum[0] / dn, -sum[1] / dn];
  return cDiv(eta, cSub([1, 0], cPowR(2, [1 - s[0], -s[1]])));
}
function lambdaGamma(s) { let h = [s[0] / 2, s[1] / 2]; return cMul(cMul(cPowR(Math.PI, [-h[0], -h[1]]), cGamma(h)), cZeta(s)); }   // Λ(s) = π^(−s/2)·Γ(s/2)·ζ(s)
function psiTh(t) { return (thetaFast(t) - 1) / 2; }   // ψ(t) = Σ_{n ≥ 1} e^(−π n² t) = (ϑ(t) − 1) / 2
const PSI_H = 0.002, PSI_M = 1800; let psiTab = null;   // u = 0 … 3.6 を 1800 等分（t = e^u は 1 … 36.6。その先の ψ は 1e-49 より小さい）
function thetaIntegral(s) {            // I(s) = ∫_1^∞ ψ(t)·(t^(s/2) + t^((1−s)/2)) dt/t。t = e^u と置いてシンプソンの公式。s と 1 − s を入れかえても同じ式
  if (!psiTab) { psiTab = new Float64Array(PSI_M + 1); for (let k = 0; k <= PSI_M; k++) { let t = Math.exp(k * PSI_H), v = 0; for (let n = 1; n < 60; n++) { let e = Math.exp(-Math.PI * n * n * t); v += e; if (e < 1e-20 * v) break; } psiTab[k] = v; } }
  let re = 0, im = 0, a = s[0] / 2, b = s[1] / 2;
  for (let k = 0; k <= PSI_M; k++) {
    let u = k * PSI_H, w = (k === 0 || k === PSI_M ? 1 : k % 2 === 1 ? 4 : 2) * psiTab[k] * PSI_H / 3, e1 = Math.exp(u * a), e2 = Math.exp(u * (0.5 - a)), c = Math.cos(u * b), sn = Math.sin(u * b);
    re += w * (e1 + e2) * c; im += w * (e1 - e2) * sn;
  }
  return [re, im];
}
function lambdaTheta(s) { return cSub(cSub(thetaIntegral(s), cDiv([1, 0], s)), cDiv([1, 0], [1 - s[0], -s[1]])); }   // Λ(s) = I(s) − 1/s − 1/(1 − s)
function xiTheta(s) { let q = cMul(cMul(s, [s[0] - 1, s[1]]), thetaIntegral(s)); return [0.5 + q[0] / 2, q[1] / 2]; }   // ξ(s) = (1/2)·s(s − 1)·Λ(s) = 1/2 + (1/2)·s(s − 1)·I(s)
function xiFrom(lam, s) { return cMul(cMul([0.5, 0], cMul(s, [s[0] - 1, s[1]])), lam); }   // ξ(s) = (1/2)·s(s − 1)·Λ(s)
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
