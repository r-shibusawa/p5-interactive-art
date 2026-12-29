// ============================================
// 00 1 つの色の印象 ─ 色を 3 つの数（明るさ L*・赤み a*・黄み b*）で表すと、印象も式で見積もれる。
// 活動・重さ・あたたかさの 3 つの式は、オウ、ルオら（2004）が発表したもの。色の平面の上に、印象の等高線を重ねる。
// 斜線の所は、その明るさでは画面で出せない色（切りつめずに、そのまま示す）。
// マウス 色をえらぶ　↑↓ 明るさ L*　1〜3 重ねる印象　A 自動　R 最初から　S 画像を保存
// （実験室で色の紙を見た、英国と中国の参加者の評価から作られた式。いつでも・だれにでも当てはまるわけではない。色空間は series84）
// ============================================

const LIM0 = 100, N0 = 48;               // a*, b* の範囲（±100）と、等高線の目の細かさ
const NAME0 = ['活動', '重さ', 'あたたかさ'];
let lstar0 = 62, aa0 = 30, bb0 = 40, show0 = 2, auto0 = true, tm0 = 0, plane0 = null, planeL0 = -1, grid0 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll0();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll0() { lstar0 = 62; show0 = 2; auto0 = true; tm0 = 0; planeL0 = -1; }
function ouOne(q, k) { return k === 0 ? ouActivity(q) : k === 1 ? ouWeight(q) : ouHeat(q); }
function makePlane0() {                  // 明るさ L* の平面の絵と、印象の値の格子
  let n = 160; if (!plane0) { plane0 = createImage(n, n); }
  plane0.loadPixels();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let q = [lstar0, ((x + 0.5) / n * 2 - 1) * LIM0, (1 - (y + 0.5) / n * 2) * LIM0], c, i = 4 * (y * n + x);
    if (inGamut(q)) c = labCol(q); else c = (x + y) % 8 < 2 ? [214, 207, 193] : [230, 225, 213];   // 出せない色は斜線
    plane0.pixels[i] = c[0]; plane0.pixels[i + 1] = c[1]; plane0.pixels[i + 2] = c[2]; plane0.pixels[i + 3] = 255;
  }
  plane0.updatePixels(); planeL0 = lstar0; fillGrid0();
}
function fillGrid0() {
  grid0 = []; for (let j = 0; j <= N0; j++) for (let i = 0; i <= N0; i++) grid0.push(ouOne([planeL0, (i / N0 * 2 - 1) * LIM0, (1 - j / N0 * 2) * LIM0], show0));
}
function box0() { let s = Math.min(height - 216, width * 0.45); return { x: 56, y: 112, s }; }

function draw() {
  glazeBg();
  if (auto0) {                           // 自動：色あいを 1 周 24 秒でめぐる。あざやかさもゆっくり変わる
    tm0 += Math.min(0.05, deltaTime / 1000); let h = tm0 * 15 + 40, q = safeLch(lstar0, 42 + 26 * Math.sin(tm0 * 0.37), h); aa0 = q[1]; bb0 = q[2];
  }
  if (planeL0 !== lstar0) makePlane0();
  hudTitle('1 つの色の印象：色の平面に、印象の等高線を重ねる', 'マウス 色をえらぶ　↑↓ 明るさ L* = ' + lstar0 + '　1〜3 重ねる印象（' + NAME0[show0] + '）　A 自動' + (auto0 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let b = box0(), X = (a) => b.x + ((a / LIM0 + 1) / 2) * b.s, Y = (v) => b.y + ((1 - v / LIM0) / 2) * b.s;
  image(plane0, b.x, b.y, b.s, b.s);
  for (let k = -8; k <= 12; k++) {       // 等高線（0.5 ごと）
    let lev = k * 0.5; noFill(); stroke(INK[0], INK[1], INK[2], k === 0 ? 255 : 120); strokeWeight(k === 0 ? 2.6 : 1); isoLines(grid0, N0, b.x, b.y, b.s, b.s, lev);
  }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(b.x, b.y, b.s, b.s);
  noteC('赤み a* →', b.x + b.s / 2, b.y + b.s + 20); note('↑ 黄み b*', b.x, b.y - 8);
  let q = [lstar0, aa0, bb0], ok = inGamut(q), v = ouAll(q);
  stroke(255); strokeWeight(4); noFill(); circle(X(aa0), Y(bb0), 20); stroke(...INK); strokeWeight(2); circle(X(aa0), Y(bb0), 24);
  note('太い線 = ' + NAME0[show0] + ' 0　細い線は 0.5 ごと　　斜線 = この明るさでは画面で出せない色', b.x, b.y + b.s + 46);
  // ---- 右：お皿いっぱいの色と、3 つの印象
  let x0 = b.x + b.s + 70, w = width - x0 - 50, r = Math.min(w * 0.62, height * 0.36), cx = x0 + w * 0.5, cy = b.y + r / 2 + 6;
  noStroke(); fill(...LINEC); circle(cx, cy + 8, r + 14); fill(250, 248, 242); circle(cx, cy, r + 14);
  if (ok) { fill(...labCol(q)); circle(cx, cy, r); } else { noFill(); stroke(...DIMC); strokeWeight(1); circle(cx, cy, r); noteC('画面では出せない色', cx, cy, DIMC, 15); }
  let y = cy + r / 2 + 44;
  noteC('L* ' + fmtN(q[0], 0) + '　a* ' + fmtN(q[1], 0) + '　b* ' + fmtN(q[2], 0) + '　あざやかさ C* ' + fmtN(chromaOf(q), 0) + '　色あい h ' + fmtN(hueDeg(q), 0) + '°', cx, y, INK, 14);
  for (let k = 0; k < 3; k++) {
    let yy = y + 58 + k * 62; meterBar(x0 + 10, yy, w - 90, OUWORDS[k][0], OUWORDS[k][1], v[k], 3, k === show0 ? IRON : CELADON);
    note((v[k] >= 0 ? '+' : '') + fmtN(v[k], 2), x0 + w - 58, yy + 6, INK, 17);
  }
  note('3 つの式は、特定の参加者・条件の実験から作られたもの。', x0, y + 238); note('感じ方は、人・文化・場面によって変わる', x0, y + 258);
  drawSelfTest();
}
function pick0() {
  let b = box0(); if (mouseX < b.x || mouseX > b.x + b.s || mouseY < b.y || mouseY > b.y + b.s) return;
  auto0 = false; aa0 = ((mouseX - b.x) / b.s * 2 - 1) * LIM0; bb0 = (1 - (mouseY - b.y) / b.s * 2) * LIM0;
}
function mousePressed() { pick0(); }
function mouseDragged() { pick0(); }
function keyPressed() {
  if (key >= '1' && key <= '3') { show0 = +key - 1; fillGrid0(); }
  if (key === UP_ARROW) lstar0 = Math.min(95, lstar0 + 3);
  if (key === DOWN_ARROW) lstar0 = Math.max(8, lstar0 - 3);
  if (key === 'a' || key === 'A') auto0 = !auto0;
  if (key === 'r' || key === 'R') resetAll0();
  if (key === 's' || key === 'S') saveCanvas('color_emotion', 'png');
  return false;
}

// やってみよう
// 1. 「あたたかさ」の線がいちばん高いのは、どの色あい？　赤ではなく、少し黄みによるのを確かめよう
// 2. 2（重さ）にして ↑↓ を押そう。重さをいちばん変えるのは、明るさ・色あい・あざやかさのどれ？
// 3. 1（活動）の値がいちばん小さくなるのは、どんな色？　なぜ「まん中の灰色」に近いのだろう
// 4. 自分の感じ方と式の答えがちがう色をさがそう。ちがってよい。式は、ある実験の平均にすぎない

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(100);
  let worst = 0; for (let k = 0; k < 500; k++) { let c = [rnd(), rnd(), rnd()], d = labToRgb(rgbToLab(c)); for (let i = 0; i < 3; i++) worst = Math.max(worst, Math.abs(c[i] - d[i])); }
  check('sRGB → Lab → sRGB で元にもどる（500 色、1e-6 以内）', worst < 1e-6);
  let w = rgbToLab([1, 1, 1]), k0 = rgbToLab([0, 0, 0]);
  check('白は (100, 0, 0)、黒は (0, 0, 0)', near(w[0], 100, 1e-9) && near(w[1], 0, 1e-9) && near(w[2], 0, 1e-9) && k0.every((v) => near(v, 0, 1e-9)));
  // 手で計算した 3 色：(50, 0, 40)、(50, 3, 17)、(20, 0, −50)
  let p = ouAll([50, 0, 40]), z = ouAll([50, 3, 17]), n = ouAll([20, 0, -50]);
  check('手計算 1：L* 50、a* 0、b* 40 → 活動 −1.098、重さ 0.643、あたたかさ 0.293', near(p[0], -1.098, 0.001) && near(p[1], 0.643, 0.001) && near(p[2], 0.293, 0.001));
  check('手計算 2：活動の式は (50, 3, 17) でちょうど −2.1（いちばん小さい値）', near(z[0], -2.1, 1e-12) && [[60, 3, 17], [50, 9, 17], [50, 3, 30], [40, 0, 0]].every((q) => ouActivity(q) > -2.1));
  check('手計算 3：L* 20、a* 0、b* −50 → 活動 1.294、重さ 0.957、あたたかさ −1.507', near(n[0], 1.294, 0.001) && near(n[1], 0.957, 0.001) && near(n[2], -1.507, 0.001));
  let hs = []; for (let h = 0; h < 360; h++) hs.push(ouHeat(lchLab(60, 40, h)));
  check('同じあざやかさなら、いちばんあたたかいのは h = 50°、いちばんつめたいのは 230°', argMax(hs) === 50 && argMax(hs.map((v) => -v)) === 230);
  let dec = true; for (let l = 10; l < 95; l += 5) if (!(near(ouWeight([l, 20, -10]) - ouWeight([l + 5, 20, -10]), 0.2, 1e-9))) dec = false;
  check('明るさ L* が 5 上がるごとに、重さは 0.2 ずつ減る', dec);
  let v1 = [60, -90, 0], v2 = safeLch(60, 90, 180);
  check('出せない色を見分け、safeLch は明るさと色あいを変えずに出せる色にする', !inGamut(v1) && inGamut(v2) && v2[0] === 60 && near(hueDeg(v2), 180, 1e-6) && chromaOf(v2) > 20 && chromaOf(v2) < 90);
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
// ---- 1 色の印象の 3 つの式（オウ、ルオら 2004。実験室で色の紙を見た英国と中国の参加者の評価から作られた式）
function ouActivity(q) { return -2.1 + 0.06 * Math.sqrt((q[0] - 50) ** 2 + (q[1] - 3) ** 2 + ((q[2] - 17) / 1.4) ** 2); }   // ＋ 活動的　− おとなしい
function ouWeight(q) {                   // ＋ 重い　− 軽い。無彩色（C* ≒ 0）は色あい h が決まらないので、cos の項を 0 とした（この教材の決めごと）
  let c = chromaOf(q), hue = c < 1e-3 ? 0 : 0.45 * Math.cos(((hueDeg(q) - 100) * Math.PI) / 180);
  return -1.8 + 0.04 * (100 - q[0]) + hue;
}
function ouHeat(q) { return -0.5 + 0.02 * Math.pow(chromaOf(q), 1.07) * Math.cos(((hueDeg(q) - 50) * Math.PI) / 180); }   // ＋ あたたかい　− つめたい
function ouAll(q) { return [ouActivity(q), ouWeight(q), ouHeat(q)]; }
const OUWORDS = [['おとなしい', '活動的', IRON], ['軽い', '重い', INK], ['つめたい', 'あたたかい', COBALT]];
// ---- 印象のものさし（左のことば ─ 右のことば）
function meterBar(x, y, w, lw, rw, v, lim, col) {   // v は −lim〜lim
  noStroke(); fill(...LINEC); rect(x, y - 3, w, 6, 3); fill(...DIMC); rect(x + w / 2 - 1, y - 9, 2, 18);
  let px = x + w * clampv(0.5 + v / (2 * lim), 0, 1); fill(...col); rect(Math.min(px, x + w / 2), y - 3, Math.abs(px - x - w / 2), 6); circle(px, y, 16);
  note(lw, x, y - 14, DIMC, 14); noteR(rw, x + w, y - 14, DIMC, 14);
}
// ---- 等高線（マーチングスクエア）：g は (n+1) × (n+1) の値、x, y, w, h に描く
function isoLines(g, n, x, y, w, h, lev) {
  let c = drawingContext; c.beginPath();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = [g[j * (n + 1) + i], g[j * (n + 1) + i + 1], g[(j + 1) * (n + 1) + i + 1], g[(j + 1) * (n + 1) + i]], p = [], co = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 4; k++) { let a = v[k] - lev, b = v[(k + 1) % 4] - lev; if (a >= 0 !== b >= 0) { let t = a / (a - b), m = co[k], q = co[(k + 1) % 4]; p.push([x + ((i + m[0] + (q[0] - m[0]) * t) / n) * w, y + ((j + m[1] + (q[1] - m[1]) * t) / n) * h]); } }
    for (let k = 0; k + 1 < p.length; k += 2) { c.moveTo(p[k][0], p[k][1]); c.lineTo(p[k + 1][0], p[k + 1][1]); }
  }
  c.stroke();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
