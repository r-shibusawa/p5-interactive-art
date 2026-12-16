// ============================================
// 04 ポアソン和公式 ─ 【古典】「点の和 = 波の和」：Σ f(n + a) = Σ F(k)·e^(2πi k a)（n, k は全部の整数。F は f のフーリエ変換）。
// f がガウス関数 f(x) = e^(−π x² / w²)（幅 w）なら、F(k) = w·e^(−π w² k²) もガウス関数で、幅は 1/w。細い f ほど F は広い。
// だから同じ値を 2 通りに計算できる：f が細いときは点の和（左）がすぐ終わり、f が広いときは波の和（右）がすぐ終わる。フーリエ変換はシリーズ 5
// ↑ ↓ 幅 w　← → ずらす量 a　S 画像を保存
// ============================================

let w04 = 0.6, a04 = 0;                  // ★ 最初の幅 w と、ずらす量 a

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fGauss(x, w) { return Math.exp(-Math.PI * x * x / (w * w)); }
function fHat(k, w) { return w * Math.exp(-Math.PI * w * w * k * k); }   // フーリエ変換 F(k) = ∫ f(x)·e^(−2πi k x) dx
function pointSum(w, a, M) { let s = 0; for (let n = -M; n <= M; n++) s += fGauss(n + a, w); return s; }   // |n| ≤ M までの点の和
function waveSum(w, a, M) { let s = 0; for (let k = -M; k <= M; k++) s += fHat(k, w) * Math.cos(2 * Math.PI * k * a); return s; }   // |k| ≤ M までの波の和（虚部は k と −k で打ち消す）
function termsNeeded(fn, w, a, tol) { let full = fn(w, a, 80); for (let M = 0; M <= 80; M++) if (Math.abs(fn(w, a, M) - full) < tol) return M; return 81; }

function draw() {
  nightBg();
  hudTitle('ポアソン和公式：点の和 = 波の和', '↑ ↓ 幅 w　← → ずらす量 a　S 画像を保存');
  let gw = (width - 150) / 2, g1 = { x: 60, y: 130, w: gw, h: 200, x0: -5, x1: 5, y0: 0, y1: 1.1 }, g2 = { x: 110 + gw, y: 130, w: gw, h: 200, x0: -5, x1: 5, y0: -0.5, y1: Math.max(1.1, w04 * 1.1) };
  plotAxes(g1, 'x', '点の側：f(x) = e^(−π x²/w²)　と、点 x = n + a での値', [-4, -2, 0, 2, 4], [0, 0.5, 1]);
  let xs = [], ys = []; for (let i = 0; i <= 300; i++) { let x = -5 + i / 30; xs.push(x); ys.push(fGauss(x, w04)); }
  drawCurve(g1, xs, ys, AQUA, 2);
  for (let n = -5; n <= 5; n++) { let x = n + a04; if (x < -5 || x > 5) continue; stroke(...GOLD); strokeWeight(2); line(gX(g1, x), gY(g1, 0), gX(g1, x), gY(g1, fGauss(x, w04))); noStroke(); fill(...GOLD); circle(gX(g1, x), gY(g1, fGauss(x, w04)), 7); }
  plotAxes(g2, 'k', '波の側：F(k) = w·e^(−π w² k²)　と、整数 k での F(k)·cos(2π k a)', [-4, -2, 0, 2, 4], [0, 1]);
  ys = []; for (let x of xs) ys.push(fHat(x, w04));
  drawCurve(g2, xs, ys, ROSE, 2);
  stroke(...LINEC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  for (let k = -5; k <= 5; k++) { let v = fHat(k, w04) * Math.cos(2 * Math.PI * k * a04); stroke(...GOLD); strokeWeight(2); line(gX(g2, k), gY(g2, 0), gX(g2, k), gY(g2, v)); noStroke(); fill(...GOLD); circle(gX(g2, k), gY(g2, v), 7); }
  // 途中までの和
  let full = pointSum(w04, a04, 80), y0 = 400;
  note('途中までの和（|n| ≤ M、|k| ≤ M）', 60, y0, INK, 15);
  for (let side = 0; side < 2; side++) {
    let fn = side ? waveSum : pointSum, x = side ? 110 + gw : 60, col = side ? ROSE : AQUA;
    for (let M = 0; M <= 8; M++) {
      let v = fn(w04, a04, M), err = Math.abs(v - full);
      note('M = ' + M, x, y0 + 28 + M * 22, DIMC, 13); note(v.toFixed(13), x + 70, y0 + 28 + M * 22, err < 1e-12 ? col : DIMC, 14);
      note(err < 1e-12 ? '✓' : '残り ' + fmtE(err), x + 220, y0 + 28 + M * 22, err < 1e-12 ? OKC : DIMC, 13);
    }
    let need = termsNeeded(fn, w04, a04, 1e-12);
    note((side ? '波の和' : '点の和') + '：M = ' + need + ' で 12 けたまで合う', x, y0 + 28 + 9 * 22 + 8, col, 16);
  }
  panelBox(60, y0 + 250, width - 120, 76);
  note('w = ' + fmtN(w04, 3) + '　　a = ' + fmtN(a04, 2), 80, y0 + 280, INK, 18);
  note('点の和 Σ f(n + a) = ' + pointSum(w04, a04, 80).toFixed(13), 300, y0 + 280, AQUA, 17);
  note('波の和 Σ F(k)·e^(2πi k a) = ' + waveSum(w04, a04, 80).toFixed(13), 300, y0 + 308, ROSE, 17);
  note('差 ' + fmtE(Math.abs(pointSum(w04, a04, 80) - waveSum(w04, a04, 80))), 760, y0 + 280, OKC, 16);
  note('【古典】f の幅 × F の幅 = 1。細いほうの和がすぐ終わる', 760, y0 + 308, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) w04 = Math.min(4, w04 * 1.1); else if (key === DOWN_ARROW) w04 = Math.max(0.2, w04 / 1.1);
  else if (key === RIGHT_ARROW) a04 = Math.min(0.5, Math.round((a04 + 0.05) * 100) / 100); else if (key === LEFT_ARROW) a04 = Math.max(-0.5, Math.round((a04 - 0.05) * 100) / 100);
  else if (key === 's' || key === 'S') saveCanvas('poisson_summation', 'png');
  return false;
}

// やってみよう
// 1. ↓ で w を 0.3 まで細くしよう。点の和は M = 1 で終わるのに、波の和は何項いる？ ↑ で w = 3 にすると逆になる
// 2. w = 1 のとき、f と F はまったく同じ形（e^(−π x²) は自分自身のフーリエ変換）。左右の表も同じになる
// 3. → で a を動かそう。点がずれると、波の側では k ごとに cos(2π k a) が掛かる。a = 0.5 では k が奇数の項が負になる
// 4. a = 0 のとき、この等式は Σ e^(−π n²/w²) = w·Σ e^(−π k² w²)。t = 1/w² と置くと 06 の反転公式 ϑ(t) = ϑ(1/t)/√t になる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let w of [0.3, 1, 3]) { let p = pointSum(w, 0, 80), q = waveSum(w, 0, 80); check('幅 w = ' + w + '：点の和 = 波の和（差 < 1e-12、値 ' + p.toFixed(6) + '）', near(p, q, 1e-12) && p > 0.99); }
  let worst = 0; for (let w of [0.3, 0.7, 1, 1.8, 3]) for (let a of [0.1, 0.25, 0.37, 0.5]) worst = Math.max(worst, Math.abs(pointSum(w, a, 80) - waveSum(w, a, 80)));
  check('点をずらしても成り立つ：Σ f(n + a) = Σ F(k)·cos(2π k a)（w 5 通り × a 4 通り、差 < 1e-12）', worst < 1e-12);
  let h = 0.001, k0 = 1.3, w = 0.8, num = 0; for (let x = -8; x <= 8; x += h) num += fGauss(x, w) * Math.cos(2 * Math.PI * k0 * x) * h;
  check('F(k) = w·e^(−π w² k²) は本当に f のフーリエ変換（数値積分とくらべる、k = 1.3、w = 0.8、差 < 1e-9）', near(num, fHat(k0, w), 1e-9));
  check('細い f（w = 0.3）：点の和は M = ' + termsNeeded(pointSum, 0.3, 0, 1e-12) + '、波の和は M = ' + termsNeeded(waveSum, 0.3, 0, 1e-12) + ' まで必要。広い f（w = 3）では逆', termsNeeded(pointSum, 0.3, 0, 1e-12) < termsNeeded(waveSum, 0.3, 0, 1e-12) && termsNeeded(pointSum, 3, 0, 1e-12) > termsNeeded(waveSum, 3, 0, 1e-12));
  check('w = 1 では f = F で、必要な項の数も同じ', termsNeeded(pointSum, 1, 0, 1e-12) === termsNeeded(waveSum, 1, 0, 1e-12) && near(fGauss(0.7, 1), fHat(0.7, 1), 1e-15));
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
