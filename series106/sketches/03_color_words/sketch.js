// ============================================
// 03 ことばに合う配色 ─ 「かたい ↔ やわらかい」「つめたい ↔ あたたかい」の 2 本の軸の地図に、ことばを置く。
// 地図の場所を決めると、その場所の印象になる 5 色の配色を、色を少しずつ動かして作る。
//   やわらかさ = (平均の明るさ − 60) / 25 − (平均のあざやかさ − 25) / 60　　あたたかさ = 平均 { C*·cos(h − 50°) } / 30
// この 2 つの式も、ことばの場所も、この教材で決めた模型。
// マウス 地図の場所　← → ことば　N 同じ場所で別の配色　A 自動　R 最初から　S 画像を保存
// ============================================

// ★ ことばの場所：[ことば, やわらかさ, あたたかさ]（どちらも −1〜1）
const WORDS3 = [['ふんわり', 0.85, 0.3], ['やさしい', 0.62, 0.52], ['陽気', 0.2, 0.86], ['素朴', 0.02, 0.45], ['こうばしい', -0.4, 0.66], ['重厚', -0.86, 0.3], ['きりっと', -0.72, -0.35], ['冷静', -0.3, -0.62], ['しずか', 0.12, -0.22], ['すっきり', 0.42, -0.62], ['すずしげ', 0.72, -0.42], ['おだやか', 0.45, 0.08]];
let tx3 = 0, ty3 = 0, wi3 = 0, var3 = 0, auto3 = true, tm3 = 0, pal3 = [], show3 = [], mini3 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  mini3 = WORDS3.map((w, i) => makePal3(w[1], w[2], 40 + i).cols); resetAll3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll3() { auto3 = true; tm3 = 0; var3 = 0; toWord3(0); show3 = pal3.map((c) => c.slice()); }
function toWord3(i) { wi3 = i; tx3 = WORDS3[i][1]; ty3 = WORDS3[i][2]; pal3 = makePal3(tx3, ty3, 40 + i + 100 * var3).cols; }
function axes3(cols) {                   // 配色 → 地図の場所 [やわらかさ, あたたかさ]
  let n = cols.length, L = 0, C = 0, W = 0; for (let q of cols) { L += q[0] / n; C += chromaOf(q) / n; W += (q[1] * Math.cos(50 * Math.PI / 180) + q[2] * Math.sin(50 * Math.PI / 180)) / n; }
  return [(L - 60) / 25 - (C - 25) / 60, W / 30];
}
function makePal3(tx, ty, seed) {        // 地図の場所 → 配色：種つきの乱数で少しずつ動かし、近づいたときだけ採用する（山登り法）
  rngPush(300 + seed);
  let cols = [], base = ty >= 0 ? 50 : 230, err = (c) => { let a = axes3(c); return Math.hypot(a[0] - tx, a[1] - ty); };
  for (let i = 0; i < 5; i++) cols.push(safeLch(clampv(60 + 25 * tx + (i - 2) * 9 + 3 * randn(), 12, 96), 10 + 34 * Math.abs(ty) + 10 * rnd(), base + 55 * randn() * (1.15 - Math.abs(ty))));
  let e = err(cols), it = 0;
  for (; it < 3000 && e > 0.004; it++) {
    let i = rndInt(5), q = cols[i], s = Math.min(1, e * 3 + 0.05), c = [clampv(q[0] + 9 * s * randn(), 10, 97), q[1] + 11 * s * randn(), q[2] + 11 * s * randn()], old = cols[i];
    if (!inGamut(c)) continue;
    let far = cols.every((p, j) => j === i || deltaE(p, c) > 7);      // 5 色がくっつきすぎないように
    if (!far) continue;
    cols[i] = c; let e2 = err(cols); if (e2 < e) e = e2; else cols[i] = old;
  }
  rngPop(); cols.sort((a, b) => b[0] - a[0]); return { cols, err: e, it };
}
function map3() { let s = Math.min(height - 190, width * 0.46); return { x: 50, y: 110, s }; }

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000);
  if (auto3) { tm3 += dt; if (tm3 > 3.6) { tm3 = 0; toWord3((wi3 + 1) % WORDS3.length); } }
  show3.forEach((c, i) => { for (let k = 0; k < 3; k++) c[k] += (pal3[i][k] - c[k]) * Math.min(1, dt * 5); });
  hudTitle('ことばに合う配色：ことばの地図の場所から、5 つの色をつくる', 'マウス 地図の場所　← → ことば　N 同じ場所で別の配色　A 自動' + (auto3 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let m = map3(), X = (v) => m.x + ((v + 1.05) / 2.1) * m.s, Y = (v) => m.y + ((1.05 - v) / 2.1) * m.s;
  panelBox(m.x, m.y, m.s, m.s); stroke(...LINEC); strokeWeight(1.5); line(X(0), m.y + 8, X(0), m.y + m.s - 8); line(m.x + 8, Y(0), m.x + m.s - 8, Y(0));
  note('かたい', m.x + 10, Y(0) - 8, DIMC, 14); noteR('やわらかい', m.x + m.s - 10, Y(0) - 8, DIMC, 14); noteC('あたたかい', X(0), m.y + 20, DIMC, 14); noteC('つめたい', X(0), m.y + m.s - 10, DIMC, 14);
  WORDS3.forEach((w, i) => {
    let px = X(w[1]), py = Y(w[2]), on = wi3 === i; noStroke();
    mini3[i].forEach((c, k) => { fill(...labCol(c)); rect(px - 35 + k * 14, py - 9, 14, 18); });
    if (on) { noFill(); stroke(...INK); strokeWeight(2.5); rect(px - 38, py - 12, 76, 24, 4); }
    noteC(w[0], px, py + 26, on ? INK : DIMC, on ? 16 : 13);
  });
  let a = axes3(show3); noFill(); stroke(...IRON); strokeWeight(2.5); circle(X(tx3), Y(ty3), 92); noStroke(); fill(...IRON); circle(X(a[0]), Y(a[1]), 9);
  // ---- 右：配色を、うつわの棚に
  let x0 = m.x + m.s + 50, w = width - x0 - 40, h = height * 0.5, c = show3.map(labCol); noStroke();
  fill(...c[0]); rect(x0, m.y, w, h); fill(...c[1]); rect(x0, m.y + h * 0.74, w, h * 0.26);
  let cup = (cx, by, r, hh, c1, c2) => { fill(...c1); beginShape(); for (let i = 0; i <= 20; i++) { let t = i / 20; vertex(cx - r * (0.55 + 0.45 * Math.sin(t * HALF_PI)), by - t * hh); } for (let i = 20; i >= 0; i--) { let t = i / 20; vertex(cx + r * (0.55 + 0.45 * Math.sin(t * HALF_PI)), by - t * hh); } endShape(CLOSE); fill(...c2); ellipse(cx, by - hh, 2 * r, r * 0.42); };
  let by = m.y + h * 0.84; cup(x0 + w * 0.2, by, w * 0.12, h * 0.34, c[2], c[4]); cup(x0 + w * 0.5, by + 8, w * 0.17, h * 0.24, c[3], c[0]); cup(x0 + w * 0.8, by, w * 0.09, h * 0.52, c[4], c[2]);
  fill(...c[3]); circle(x0 + w * 0.42, m.y + h * 0.26, h * 0.2);
  let y2 = m.y + h + 18, cw = w / 5; show3.forEach((q, i) => { noStroke(); fill(...labCol(q)); rect(x0 + i * cw, y2, cw - 8, 54, 6); noteC('L ' + fmtN(q[0], 0) + ' C ' + fmtN(chromaOf(q), 0), x0 + i * cw + cw / 2 - 4, y2 + 72, DIMC, 12); });
  let near3 = nearWord3(tx3, ty3);
  note('「' + WORDS3[near3][0] + '」' + (wi3 >= 0 ? '' : 'の近く'), x0, y2 + 112, INK, 24);
  note('ねらい　やわらかさ ' + fmtN(tx3, 2) + '　あたたかさ ' + fmtN(ty3, 2), x0, y2 + 142, IRON, 14); note('配色の値　' + fmtN(a[0], 2) + '　' + fmtN(a[1], 2) + '　（○ がねらい、● がいまの配色）', x0, y2 + 162, INK, 14);
  note('ことばの場所と 2 つの式は、この教材で決めた模型。', x0, y2 + 190); note('同じことばでも、思いうかべる色は人によってちがう', x0, y2 + 208);
  drawSelfTest();
}
function nearWord3(x, y) { return argMax(WORDS3.map((w) => -Math.hypot(w[1] - x, w[2] - y))); }
function pick3() {
  let m = map3(); if (mouseX < m.x || mouseX > m.x + m.s || mouseY < m.y || mouseY > m.y + m.s) return;
  auto3 = false; wi3 = -1; tx3 = clampv(((mouseX - m.x) / m.s) * 2.1 - 1.05, -0.9, 0.9); ty3 = clampv(1.05 - ((mouseY - m.y) / m.s) * 2.1, -0.75, 0.9); pal3 = makePal3(tx3, ty3, 40 + 100 * var3).cols;
}
function mousePressed() { pick3(); }
function keyPressed() {
  let n = WORDS3.length, i = wi3 < 0 ? nearWord3(tx3, ty3) : wi3;
  if (key === LEFT_ARROW) { auto3 = false; toWord3((i + n - 1) % n); }
  if (key === RIGHT_ARROW) { auto3 = false; toWord3((i + 1) % n); }
  if (key === 'n' || key === 'N') { auto3 = false; var3++; pal3 = makePal3(tx3, ty3, 40 + 100 * var3 + Math.max(0, wi3)).cols; }
  if (key === 'a' || key === 'A') { auto3 = !auto3; if (wi3 < 0) toWord3(i); }
  if (key === 'r' || key === 'R') resetAll3();
  if (key === 's' || key === 'S') saveCanvas('color_words', 'png');
  return false;
}

// やってみよう
// 1. N を何度も押そう。地図の場所は同じなのに、配色はちがう。2 つの数だけでは決まらないものは何？
// 2. 地図の左下（かたい・つめたい）をクリックしよう。どんな色になる？　そこに合うことばは？
// 3. あなたなら「しずか」をどこに置く？　★ WORDS3 の数字を書きかえて、となりの人の地図とくらべよう
// 4. あたたかさの式を、あざやかさを使わない形に変えるとどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, gam = true, apart = true, worst = 0;
  for (let i = 0; i < WORDS3.length; i++) { let p = makePal3(WORDS3[i][1], WORDS3[i][2], 40 + i), a = axes3(p.cols), d = Math.hypot(a[0] - WORDS3[i][1], a[1] - WORDS3[i][2]); worst = Math.max(worst, d); if (d > 0.03) ok = false; if (!p.cols.every(inGamut)) gam = false; for (let j = 0; j < 5; j++) for (let k = 0; k < j; k++) if (deltaE(p.cols[j], p.cols[k]) < 1) apart = false; }
  check(WORDS3.length + ' のことばすべてで、配色の値がねらいから 0.03 以内', ok && WORDS3.length >= 10);
  check('できた色は、すべて画面で出せる色', gam);
  check('5 色は、どれもちがう色', apart);
  let grid = true; for (let x = -0.9; x <= 0.91; x += 0.45) for (let y = -0.75; y <= 0.91; y += 0.55) { let p = makePal3(x, y, 7); if (p.err > 0.03 || !p.cols.every(inGamut)) grid = false; }
  check('クリックできる範囲のすみずみでも、ねらいに届く', grid);
  let a = makePal3(0.4, 0.4, 1).cols, b = makePal3(0.4, 0.4, 1).cols, c = makePal3(0.4, 0.4, 2).cols;
  check('同じ種なら同じ配色、ちがう種なら同じ場所でもちがう配色', JSON.stringify(a) === JSON.stringify(b) && Math.max(...a.map((q, i) => deltaE(q, c[i]))) > 5);
  let up = axes3(a.map((q) => [q[0] + 2.5, q[1], q[2]])), a0 = axes3(a); check('全部の色を 2.5 明るくすると、やわらかさは 0.1 上がり、あたたかさは変わらない', near(up[0] - a0[0], 0.1, 1e-9) && near(up[1], a0[1], 1e-12));
  reportSelfTest();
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
