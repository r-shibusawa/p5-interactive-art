// ============================================
// 11 カップのかたち ─ 高さ・口の広さ・底の細さ・ふくらみ・取っ手の 5 つの数から輪郭を作る。
// 5 つの数 → 3 つの印象（ほっこり・上品・どっしり）は、この教材で決めた模型。
// 目標の印象を決めると、「印象のずれ」がいちばん小さくなる向きへ、5 つの数を少しずつ動かす（勾配降下法）。
// 1〜5 数をえらぶ　← → その数を変える　T 目標の印象　スペース もう一度変形　A 自動　R 最初から　S 画像を保存
// ============================================

// 5 つの数：[名前, 最小, 最大]（cm。底の細さは口に対する比）
const PAR11 = [['高さ', 5.5, 13], ['口の半径', 3, 5.4], ['底の細さ', 0.4, 1], ['ふくらみ', -0.12, 0.4], ['取っ手', 1.6, 4.4]];
// ★ 模型の係数：印象 = 一次の項（まん中からの差 −1〜1）+ 「取っ手とふくらみの組み合わせ」
const IMN11 = ['ほっこり', '上品', 'どっしり'], IW11 = [[-0.5, 0.35, 0.1, 1.1, 0.25], [0.75, -0.35, -0.85, -0.2, -0.3], [-0.3, 0.8, 0.85, 0.3, 0.2]], ICROSS11 = [0.25, -0.15, 0.1];
const GOAL11 = [['ほっこりした湯のみ風', [1.3, -0.6, 0.6]], ['すらりと上品', [-0.6, 1.5, -1.1]], ['どっしり大きい', [0.2, -0.6, 1.6]], ['ほっこり、でも上品', [0.8, 0.7, -0.4]]];
const GLZ11 = [[80, 16, 168], [90, 4, 90], [46, 34, 48], [40, 36, 278]];
let x11 = [], path11 = [], pt11 = 0, gi11 = 0, sel11 = 3, auto11 = true, tm11 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll11() { x11 = [0, 0, 0, 0, 0]; gi11 = 0; sel11 = 3; auto11 = true; go11(); }
function go11() { path11 = descend11(x11, GOAL11[gi11][1]); pt11 = 0; tm11 = 0; }
function real11(x) { return PAR11.map((p, i) => (p[1] + p[2]) / 2 + (x[i] * (p[2] - p[1])) / 2); }          // −1〜1 → cm
function radius11(p, t) { return p[1] * (p[2] + (1 - p[2]) * t + p[3] * 4 * t * (1 - t)); }                // 高さ t（0 底〜1 口）での半径
function volume11(p) {                   // 容積 = π∫r² dz を手で積分した式（1 cm³ = 1 mL。厚みは無視）
  let a = p[1] * p[2], d = p[1] * (1 - p[2]), g = 4 * p[1] * p[3]; return Math.PI * p[0] * (a * a + a * d + (d * d) / 3 + 2 * g * (a / 6 + d / 12) + (g * g) / 30);
}
function impr11(x) { return IW11.map((w, k) => sumOf(w.map((c, i) => c * x[i])) + ICROSS11[k] * x[3] * x[4]); }
function gap11(x, g) { let v = impr11(x); return Math.hypot(...v.map((q, k) => q - g[k])); }             // 目標とのずれ
function descend11(x0, g) {              // 勾配降下：ずれ² の勾配の向きに動く。ずれが減らなければ歩幅を半分にする。はみ出したら範囲に戻す
  let x = x0.slice(), o = [x.slice()], h = 0.3;
  for (let it = 0; it < 90; it++) {
    let v = impr11(x), e = v.map((q, k) => q - g[k]), gr = x.map((q, i) => { let s = 0; for (let k = 0; k < 3; k++) s += 2 * e[k] * (IW11[k][i] + (i === 3 ? ICROSS11[k] * x[4] : i === 4 ? ICROSS11[k] * x[3] : 0)); return s; }), now = gap11(x, g), ok = false;
    for (let t = 0; t < 25; t++) { let y = x.map((q, i) => clampv(q - h * gr[i], -1, 1)); if (gap11(y, g) < now) { x = y; ok = true; h *= 1.2; break; } h /= 2; }
    if (!ok) break; o.push(x.slice()); if (gap11(x, g) < 0.01) break;
  }
  return o;
}
function drawCup11(p, cx, by, s, lab, thin) {   // cx = 中心、by = 底、s = 1 cm の長さ
  let c = labCol(lab), n = 30, L = [], c2 = drawingContext, hx = (t) => cx + radius11(p, t) * s, D = p[4];
  noFill(); stroke(...c.map((v) => v * 0.9)); strokeWeight(s * (thin ? 0.5 : 0.62)); let y0 = by - p[0] * s * 0.78, y1 = by - p[0] * s * 0.3, xa = hx(0.78) - s * 0.15, xb = hx(0.3) - s * 0.15; bezier(xa, y0, xa + D * s * 1.15, y0 - s * 0.4, xb + D * s * 1.15, y1 + s * 0.5, xb, y1);
  let gd = c2.createLinearGradient(cx - p[1] * s * 1.2, 0, cx + p[1] * s * 1.2, 0), k = (m) => 'rgb(' + c.map((v) => Math.round(clampv(v * m, 0, 255))).join(',') + ')'; gd.addColorStop(0, k(0.8)); gd.addColorStop(0.3, k(1.08)); gd.addColorStop(0.62, k(0.96)); gd.addColorStop(1, k(0.66));
  c2.save(); c2.fillStyle = gd; c2.beginPath(); for (let i = 0; i <= n; i++) L.push([radius11(p, i / n) * s, by - (p[0] * s * i) / n]);
  c2.moveTo(cx - L[0][0], L[0][1]); for (let q of L) c2.lineTo(cx - q[0], q[1]); for (let i = n; i >= 0; i--) c2.lineTo(cx + L[i][0], L[i][1]); c2.quadraticCurveTo(cx, by + L[0][0] * 0.3, cx - L[0][0], by); c2.fill(); c2.restore();
  noStroke(); let ty = by - p[0] * s; fill(...c.map((v) => Math.min(255, v * 1.12 + 10))); ellipse(cx, ty, 2 * p[1] * s, p[1] * s * 0.42); fill(...c.map((v) => v * 0.62)); ellipse(cx, ty + s * 0.06, 1.86 * p[1] * s, p[1] * s * 0.34);
}

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000); tm11 += dt; if (pt11 < path11.length - 1) { pt11 = Math.min(path11.length - 1, pt11 + dt * Math.max(8, path11.length / 4)); let i = Math.floor(pt11), f = pt11 - i, a = path11[i], b = path11[Math.min(path11.length - 1, i + 1)]; x11 = a.map((v, k) => mixv(v, b[k], f)); }
  if (auto11 && tm11 > 7) { gi11 = (gi11 + 1) % GOAL11.length; go11(); }
  let g = GOAL11[gi11], p = real11(x11), v = impr11(x11), vol = volume11(p);
  hudTitle('カップのかたち：5 つの数から輪郭を作り、目標の印象へ近づける', '1〜5 数をえらぶ（' + PAR11[sel11][0] + '）　← → 変える　T 目標　スペース もう一度変形　A 自動' + (auto11 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let w0 = width * 0.42, by = height * 0.66, s = Math.min((by - 130) / 13.5, w0 / 17); noStroke(); fill(226, 220, 206); rect(40, by - 8, w0, 60, 0, 0, 10, 10); fill(246, 243, 235); rect(40, 100, w0, by - 108, 10, 10, 0, 0); fill(150, 138, 120, 90); ellipse(40 + w0 * 0.46, by + 6, p[1] * 2.3 * s, 26);
  drawCup11(p, 40 + w0 * 0.45, by, s, safeLch(...GLZ11[gi11]), false);
  note('高さ ' + fmtN(p[0], 1) + ' cm　口の直径 ' + fmtN(2 * p[1], 1) + ' cm　容積 約 ' + fmtN(vol, 0) + ' mL', 48, by + 78, INK, 15);
  // ---- 左下：変形のとちゅう
  let sn = 7, sw = w0 / sn; for (let i = 0; i < sn; i++) { let k = Math.round((i / (sn - 1)) * (path11.length - 1)), q = real11(path11[k]); drawCup11(q, 40 + sw * (i + 0.42), height - 54, Math.min(sw / 14, 6.4), safeLch(...GLZ11[gi11]), true); } note('はじめの形　→　' + (path11.length - 1) + ' 歩で、ここまで', 48, height - 26);
  // ---- 右上：印象と目標
  let x0 = 40 + w0 + 70, w = width - x0 - 46; note('目標：' + g[0], x0, 118, IRON, 19);
  IMN11.forEach((q, k) => { let y = 160 + k * 46, X = (t) => x0 + 90 + (w - 150) * clampv(0.5 + t / 5, 0, 1); note(q, x0, y + 5, INK, 15); noStroke(); fill(...LINEC); rect(x0 + 90, y - 3, w - 150, 6, 3); fill(...DIMC); rect(X(0) - 1, y - 8, 2, 16); fill(...CELADON); circle(X(v[k]), y, 17); noFill(); stroke(...IRON); strokeWeight(2.5); circle(X(g[1][k]), y, 24); noteR(fmtN(v[k], 2), x0 + w, y + 5, INK, 15); });
  note('● いまの印象　○ 目標', x0 + 90, 296);
  // ---- 右中：5 つの数
  PAR11.forEach((q, i) => { let y = 332 + i * 32, on = i === sel11; note((i + 1) + ' ' + q[0], x0, y + 5, on ? INK : DIMC, 14); noStroke(); fill(...LINEC); rect(x0 + 90, y - 2, w - 150, 5, 2); fill(...(on ? IRON : COBALT)); circle(x0 + 90 + ((w - 150) * (x11[i] + 1)) / 2, y, 14); noteR(fmtN(p[i], i === 2 || i === 3 ? 2 : 1), x0 + w, y + 5, INK, 14); });
  // ---- 右下：ずれの減り方
  let gr = { x: x0 + 40, y: 526, w: w - 50, h: height - 526 - 96, x0: 0, x1: Math.max(10, path11.length - 1), y0: 0, y1: 3 }; plotAxes(gr, '歩数', '目標とのずれ', [0, 10, 20, 40, 60, 80].filter((t) => t <= gr.x1), [0, 1, 2, 3]);
  let ds = path11.map((q, i) => [gX(gr, i), gY(gr, gap11(q, g[1]))]); stroke(...COBALT); strokeWeight(2.5); polyline(ds); noStroke(); fill(...IRON); circle(gX(gr, pt11), gY(gr, gap11(x11, g[1])), 13);
  note('いまのずれ ' + fmtN(gap11(x11, g[1]), 2) + '　印象の式はこの教材で決めた模型。答えのかたちは 1 つではない', x0, height - 38, INK, 13);
  drawSelfTest();
}
function mousePressed() { auto11 = false; gi11 = (gi11 + 1) % GOAL11.length; go11(); }
function keyPressed() {
  if (key >= '1' && key <= '5') sel11 = +key - 1;
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { auto11 = false; x11[sel11] = clampv(x11[sel11] + (key === LEFT_ARROW ? -0.1 : 0.1), -1, 1); path11 = [x11.slice()]; pt11 = 0; }
  if (key === 't' || key === 'T') { auto11 = false; gi11 = (gi11 + 1) % GOAL11.length; go11(); }
  if (key === ' ') { auto11 = false; go11(); }
  if (key === 'a' || key === 'A') { auto11 = !auto11; tm11 = 0; }
  if (key === 'r' || key === 'R') resetAll11();
  if (key === 's' || key === 'S') saveCanvas('product_form', 'png');
  return false;
}

// やってみよう
// 1. ← → でふくらみを変えて、印象のどれが動くか見よう。容積はどう変わる？
// 2. ちがう形から スペース を押すと、同じ目標でもちがう形に着く。なぜ？（数は 5 つ、印象は 3 つ）
// 3. 目標まで届かない（ずれが 0 にならない）のは、どんなとき？　5 つの数の「範囲」を見よう
// 4. ★ IW11 に「持ちやすさ」の行を足すとしたら、どの数をどう効かせる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1100);
  let mono = true, box = true, far = 0, near0 = 0, starts = 0;
  for (let k = 0; k < 40; k++) { let s = [0, 0, 0, 0, 0].map(() => rndRange(-1, 1)), g = GOAL11[k % 4][1], o = descend11(s, g); starts++; for (let i = 1; i < o.length; i++) if (!(gap11(o[i], g) < gap11(o[i - 1], g))) mono = false; if (!o.every((q) => q.every((t) => t >= -1 && t <= 1))) box = false; far += gap11(o[0], g); near0 += gap11(o[o.length - 1], g); if (o.length < 2) mono = false; }
  check('40 通りの出発点で、目標とのずれは 1 歩ごとに必ず減る', mono); check('5 つの数は、いつも決めた範囲の中', box);
  check('着いたときのずれは、平均で出発のときの 1/5 以下', near0 < far / 5 && far / starts > 1);
  let vol = true; for (let k = 0; k < 20; k++) { let p = real11([0, 0, 0, 0, 0].map(() => rndRange(-1, 1))), s = 0, n = 2000; for (let i = 0; i < n; i++) s += Math.PI * radius11(p, (i + 0.5) / n) ** 2 * (p[0] / n); if (Math.abs(s / volume11(p) - 1) > 1e-5) vol = false; }
  check('容積の式が、2000 枚の円板の足し算と合う', vol); check('まっすぐな筒なら、容積は π·半径²·高さ', near(volume11([10, 4, 1, 0, 2]), Math.PI * 160, 1e-9));
  let a = descend11([0.8, 0.8, 0.8, -0.8, 0.8], GOAL11[3][1]), b = descend11([-0.8, -0.8, -0.8, 0.8, -0.8], GOAL11[3][1]), p = a[a.length - 1], q = b[b.length - 1]; check('出発点がちがうと、同じ目標にちがう形でたどり着く', gap11(p, GOAL11[3][1]) < 0.05 && gap11(q, GOAL11[3][1]) < 0.05 && Math.hypot(...p.map((t, i) => t - q[i])) > 0.3);
  check('どの形も、すべての高さで半径が正', [0, 1, 2, 3, 4, 5, 6, 7].every((k) => { let p = real11([1, -1, k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]); for (let i = 0; i <= 50; i++) if (radius11(p, i / 50) < 0.8) return false; return true; }));
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 色の計算：sRGB（0〜1）↔ XYZ（D65）↔ CIELAB。画面で出せない色は切りつめず、そのまま返す（inGamut で調べる）
const RGB2XYZ = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.072175], [0.0193339, 0.119192, 0.9503041]];
const XYZW = RGB2XYZ.map((r) => r[0] + r[1] + r[2]);                             // 白 (1, 1, 1) の XYZ
const XYZ2RGB = (function (m) {                                                  // 3 × 3 の逆行列（余因子）
  let c = (i, j) => { let a = (i + 1) % 3, b = (i + 2) % 3, p = (j + 1) % 3, q = (j + 2) % 3; return m[a][p] * m[b][q] - m[a][q] * m[b][p]; };
  let det = m[0][0] * c(0, 0) + m[0][1] * c(0, 1) + m[0][2] * c(0, 2);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => c(j, i) / det));
})(RGB2XYZ);
function toLin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function fromLin(v) { return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
function rgbToLab(c) {                   // [r, g, b]（0〜1）→ [L*, a*, b*]
  let l = c.map(toLin), f = RGB2XYZ.map((r, i) => { let t = (r[0] * l[0] + r[1] * l[1] + r[2] * l[2]) / XYZW[i]; return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116; });
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}
function labToRgb(q) {                   // [L*, a*, b*] → [r, g, b]。0〜1 の外なら、画面で出せない色
  let fy = (q[0] + 16) / 116, x = [fy + q[1] / 500, fy, fy - q[2] / 200].map((f, i) => (f > 6 / 29 ? f * f * f : (116 * f - 16) / (24389 / 27)) * XYZW[i]);
  return XYZ2RGB.map((r) => fromLin(r[0] * x[0] + r[1] * x[1] + r[2] * x[2]));
}
function inGamut(q) { let c = labToRgb(q); return c.every((v) => v >= -1e-6 && v <= 1 + 1e-6); }
function chromaOf(q) { return Math.hypot(q[1], q[2]); }                          // あざやかさ C*
function hueDeg(q) { let h = (Math.atan2(q[2], q[1]) * 180) / Math.PI; return h < 0 ? h + 360 : h; }   // 色あい h [度]
function lchLab(l, c, h) { return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]; }
function safeLch(l, c, h) {              // 出せない色なら、明るさと色あいはそのままで、あざやかさだけを下げる（二分法）
  let q = lchLab(l, c, h); if (inGamut(q)) return q;
  let lo = 0, hi = c; for (let k = 0; k < 24; k++) { let m = (lo + hi) / 2; if (inGamut(lchLab(l, m, h))) lo = m; else hi = m; }
  return lchLab(l, lo, h);
}
function labCol(q) { return labToRgb(q).map((v) => 255 * clampv(v, 0, 1)); }     // fill 用の [r, g, b]（0〜255）
function deltaE(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差（CIE 1976）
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
