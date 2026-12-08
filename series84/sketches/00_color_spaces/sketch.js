// ============================================
// 00 色の空間 ─ 色をどう並べるか。RGB の立方体、HSB の円柱、OKLab（人の目の感じ方にそろえた色空間）を、
// それぞれの「明るさ」が同じになる面で切って並べる。同じ「明るさ」のはずの色が、本当に同じ明るさに見えるかをくらべる。
// G で「目で感じる明るさ」（OKLab の L）だけの灰色にすると、RGB と HSB の断面はまだらになり、OKLab の断面は一色になる
// マウスの上下（パネルの上）/ ↑↓ 断面の高さ / G 色 ⇔ 明るさだけ / S 画面を保存
// ============================================

const RES0 = 150;                         // ★ 断面の画像の細かさ（150 × 150 を 2.4 倍に広げて表示）
const PW0 = 360;                          // ★ パネルの大きさ（画面の上の 1 辺）
let level0 = 0.6, gray0 = false, bufs0 = [], stats0 = [], made0 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  for (let k = 0; k < 3; k++) bufs0.push(createGraphics(RES0, RES0));
  for (let b of bufs0) b.pixelDensity(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function hsbToRgb(h, s, v) {              // HSB（色相 0〜360、彩度 0〜1、明度 0〜1）→ sRGB
  let c = v * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs((hp % 2) - 1)), m = v - c, r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0]; else if (hp < 2) [r, g, b] = [x, c, 0]; else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c]; else if (hp < 5) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}
// 断面の 1 点：u, v は -1〜1。表示できない（立方体の外・円の外・sRGB の外）ときは null
function sliceColor(k, t, u, v) {
  if (k === 0) {                          // RGB 立方体を、灰色の軸に垂直な面 (R + G + B)/3 = t で切る
    let U = 0.9 * u, V = 0.9 * v, r = t + U / Math.SQRT2 + V / Math.sqrt(6), g = t - U / Math.SQRT2 + V / Math.sqrt(6), b = t - (2 * V) / Math.sqrt(6);
    return r >= 0 && r <= 1 && g >= 0 && g <= 1 && b >= 0 && b <= 1 ? [r, g, b] : null;
  }
  if (k === 1) {                          // HSB の円柱を明度 B = t で切る：角度 = 色相、中心からの距離 = 彩度
    let s = Math.hypot(u, v); if (s > 1) return null;
    return hsbToRgb((Math.atan2(v, u) * 180) / Math.PI, s, t);
  }
  let rgb = oklabToRgb([t, u * 0.33, v * 0.33]);   // OKLab を L = t で切る：横 = a（緑 ↔ 赤）、縦 = b（青 ↔ 黄）
  return inGamut(rgb, 1e-7) ? rgb.map((c) => clampv(c, 0, 1)) : null;
}
function renderSlices() {
  let key0 = level0.toFixed(3) + gray0; if (key0 === made0) return; made0 = key0; stats0 = [];
  for (let k = 0; k < 3; k++) {
    let b = bufs0[k], Ls = []; b.loadPixels();
    for (let j = 0; j < RES0; j++) for (let i = 0; i < RES0; i++) {
      let u = ((i + 0.5) / RES0) * 2 - 1, v = 1 - ((j + 0.5) / RES0) * 2, c = sliceColor(k, level0, u, v), q = 4 * (j * RES0 + i);
      if (!c) { b.pixels[q] = PAPER[0]; b.pixels[q + 1] = PAPER[1]; b.pixels[q + 2] = PAPER[2]; b.pixels[q + 3] = 255; continue; }
      let L = rgbToOklab(c)[0]; Ls.push(L);
      let show = gray0 ? oklabToRgb([L, 0, 0]) : c;
      b.pixels[q] = clampv(show[0], 0, 1) * 255; b.pixels[q + 1] = clampv(show[1], 0, 1) * 255; b.pixels[q + 2] = clampv(show[2], 0, 1) * 255; b.pixels[q + 3] = 255;
    }
    b.updatePixels();
    let mean = Ls.length ? sumOf(Ls) / Ls.length : 0, sd = Ls.length ? Math.sqrt(sumOf(Ls.map((x) => (x - mean) ** 2)) / Ls.length) : 0;
    stats0.push({ n: Ls.length, lo: Ls.length ? Math.min(...Ls) : 0, hi: Ls.length ? Math.max(...Ls) : 0, mean, sd });
  }
}

function draw() {
  paperBoard();
  hudTitle('色の空間：同じ「明るさ」で切った断面は、本当に同じ明るさに見える？', 'マウスの上下（パネルの上）/ ↑↓ 断面の高さ　G 色 ⇔ 目で感じる明るさ（OKLab の L）だけ　S 画面を保存');
  let py = 120;
  if (mouseY > py && mouseY < py + PW0 && mouseX > 40 && mouseX < 40 + 3 * (PW0 + 40)) level0 = clampv(1 - (mouseY - py) / PW0, 0.05, 0.95);
  level0 = Math.round(level0 * 100) / 100;
  renderSlices();
  let names = ['RGB の立方体：(R + G + B) / 3 = ' + level0.toFixed(2), 'HSB の円柱：明度 B = ' + level0.toFixed(2), 'OKLab：明るさ L = ' + level0.toFixed(2)];
  let subs = ['灰色の軸に垂直な面で切った六角形', '角度 = 色相、中心から外へ = 彩度', '横 = a（緑 ↔ 赤）、縦 = b（青 ↔ 黄）。紙の色の所は画面に出せない色'];
  for (let k = 0; k < 3; k++) {
    let x = 40 + k * (PW0 + 40);
    stroke(...LINEC); strokeWeight(1); noFill(); rect(x - 1, py - 1, PW0 + 2, PW0 + 2);
    image(bufs0[k], x, py, PW0, PW0);
    note(names[k], x, py + PW0 + 24, INK, 16); note(subs[k], x, py + PW0 + 44, DIMC, 13);
  }
  // ---- 下：断面の中の「目で感じる明るさ」の範囲（OKLab の L の最小〜最大）
  let g = { x: 110, y: 560, w: 720, h: 150, x0: 0, x1: 1, y0: 0, y1: 3 };
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  for (let v = 0; v <= 10; v++) { stroke(...LINEC); line(gX(g, v / 10), g.y, gX(g, v / 10), g.y + g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); text((v / 10).toFixed(1), gX(g, v / 10), g.y + g.h + 4); }
  let cols = [RUST, OCHRE, TEAL];
  for (let k = 0; k < 3; k++) {
    let s = stats0[k], y = g.y + 30 + k * 45; if (!s) continue;
    noStroke(); fill(...INK); textSize(14); textAlign(RIGHT, CENTER); text(['RGB', 'HSB', 'OKLab'][k], g.x - 12, y);
    stroke(...cols[k]); strokeWeight(12); strokeCap(SQUARE); line(gX(g, s.lo), y, Math.max(gX(g, s.hi), gX(g, s.lo) + 3), y); strokeCap(ROUND);
    noStroke(); fill(...INK); circle(gX(g, s.mean), y, 9);
    textAlign(LEFT, CENTER); textSize(13); fill(...DIMC); text('L の幅 ' + s.lo.toFixed(2) + '〜' + s.hi.toFixed(2) + '　ばらつき ' + s.sd.toFixed(3), g.x + g.w + 12, y);
  }
  stroke(...INK); strokeWeight(1.5); line(gX(g, level0), g.y - 6, gX(g, level0), g.y + g.h + 2);
  note('目で感じる明るさ（OKLab の L）の範囲：棒が短いほど「同じ明るさ」がそろっている。縦線 = 今の断面の高さ', g.x, g.y - 12, INK, 14);
  note(gray0 ? '今は明るさだけの灰色で表示中（G で色に戻す）' : '黄色と青は、同じ「明度」でも黄色のほうがずっと明るく見える → G で確かめよう', 40, 760, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) level0 = clampv(level0 + 0.05, 0.05, 0.95);
  if (key === DOWN_ARROW) level0 = clampv(level0 - 0.05, 0.05, 0.95);
  if (key === 'g' || key === 'G') gray0 = !gray0;
  if (key === 's' || key === 'S') saveCanvas('color_spaces', 'png');
  return false;
}

// やってみよう
// 1. G を押して、3 つの断面がどれくらい「一色の灰色」に近いかをくらべよう。いちばんまだらなのはどれ？
// 2. 高さを 0.9 くらいにすると、OKLab の断面はどう小さくなる？（とても明るい鮮やかな青は画面に出せない）
// 3. HSB の円の、黄色のあたりと青のあたりの明るさの差を、下の棒で読もう
// 4. 同じ明るさの 2 色をえらんでポスターを作ると、どんな印象になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0; for (let i = 0; i < 256; i++) worst = Math.max(worst, Math.abs(linToSrgb(srgbToLin(i / 255)) - i / 255));
  check('sRGB → 線形 → sRGB の往復（256 段階）の誤差 < 1e-9', worst < 1e-9);
  rngPush(2024); let rt = 0; for (let k = 0; k < 2000; k++) { let c = [rnd(), rnd(), rnd()], d = oklabToRgb(rgbToOklab(c)); rt = Math.max(rt, ...d.map((v, i) => Math.abs(v - c[i]))); } rngPop();
  check('sRGB → OKLab → sRGB の往復（ランダムな 2000 色）の誤差 < 1e-6', rt < 1e-6);
  let w = rgbToOklab([1, 1, 1]), bk = rgbToOklab([0, 0, 0]);
  check('白の OKLab = (1, 0, 0)、黒 = (0, 0, 0)（1e-4）', near(w[0], 1, 1e-4) && near(w[1], 0, 1e-4) && near(w[2], 0, 1e-4) && bk.every((v) => near(v, 0, 1e-4)));
  let grayOk = true; for (let i = 0; i < 256; i++) { let q = rgbToOklab([i / 255, i / 255, i / 255]); if (Math.abs(q[1]) > 1e-4 || Math.abs(q[2]) > 1e-4) grayOk = false; }
  check('灰色（R = G = B）は OKLab で a = b = 0（色みがない、256 段階）', grayOk);
  let n = 0, okL = true, hsbV = true, Lh = [];
  for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
    let u = (i + 0.5) / 20 - 1, v = (j + 0.5) / 20 - 1, c = sliceColor(2, 0.6, u, v);
    if (c) { n++; if (!near(rgbToOklab(c)[0], 0.6, 1e-6)) okL = false; }
    let h = sliceColor(1, 0.6, u, v); if (h) { if (!near(Math.max(...h), 0.6, 1e-12)) hsbV = false; Lh.push(rgbToOklab(h)[0]); }
  }
  check('OKLab の断面（L = 0.6）の色は、どれも明るさ L = 0.6（1e-6、' + n + ' 色）', okL && n > 200);
  check('HSB の断面（B = 0.6）は max(R, G, B) = 0.6 なのに、目で感じる明るさは 0.1 以上ばらつく', hsbV && Lh.length > 200 && Math.max(...Lh) - Math.min(...Lh) > 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 色の計算。sRGB の値は 0〜1。sRGB の「ガンマ」をはずす → 線形の光の量 → OKLab（人の目の感じ方にそろえた色空間）→ OKLCH（明るさ・鮮やかさ・色相）
function srgbToLin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }   // sRGB の決まった式
function linToSrgb(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
// オットソンの式（OKLab、2020）。上の 2 つは公開された行列そのまま。下の 2 つ（逆向き）は上の行列の逆行列を倍精度で計算した値
const OKM1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const OKM2 = [[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]];
const OKM2I = [[0.9999999984505196, 0.39633779217376774, 0.2158037580607588], [1.0000000088817607, -0.10556134232365633, -0.0638541747717059], [1.0000000546724108, -0.08948418209496574, -1.2914855378640917]];
const OKM1I = [[4.076741661347994, -3.3077115904081933, 0.23096992872942793], [-1.2684380040921763, 2.6097574006633715, -0.3413193963102196], [-0.004196086541837079, -0.7034186144594495, 1.7076147009309446]];
function mul3(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
function linToOklab(c) { let q = mul3(OKM1, c); return mul3(OKM2, [Math.cbrt(q[0]), Math.cbrt(q[1]), Math.cbrt(q[2])]); }
function oklabToLin(c) { let q = mul3(OKM2I, c); return mul3(OKM1I, [q[0] * q[0] * q[0], q[1] * q[1] * q[1], q[2] * q[2] * q[2]]); }
function rgbToOklab(c) { return linToOklab([srgbToLin(c[0]), srgbToLin(c[1]), srgbToLin(c[2])]); }
function oklabToRgb(c) { let q = oklabToLin(c); return [linToSrgb(q[0]), linToSrgb(q[1]), linToSrgb(q[2])]; }   // はみ出しはそのまま（0 未満・1 超もありうる）
function labToLch(c) { let h = (Math.atan2(c[2], c[1]) * 180) / Math.PI; return [c[0], Math.hypot(c[1], c[2]), h < 0 ? h + 360 : h]; }
function lchToLab(c) { let r = (c[2] * Math.PI) / 180; return [c[0], c[1] * Math.cos(r), c[1] * Math.sin(r)]; }
function inGamut(rgb, e) { e = e === undefined ? 1e-9 : e; return rgb.every((v) => v >= -e && v <= 1 + e); }
function clipChroma(lch) {             // 表示できない色は、明るさ L と色相 h を保ったまま鮮やかさ C だけを減らす（二分法）
  let L = clampv(lch[0], 0, 1), h = lch[2];
  if (inGamut(oklabToRgb(lchToLab([L, lch[1], h])))) return [L, lch[1], h];
  let lo = 0, hi = lch[1];
  for (let k = 0; k < 40; k++) { let m = (lo + hi) / 2; if (inGamut(oklabToRgb(lchToLab([L, m, h])))) lo = m; else hi = m; }
  return [L, lo, h];
}
function lchToRgb(lch) { return oklabToRgb(lchToLab(clipChroma(lch))).map((v) => clampv(v, 0, 1)); }
function to255(rgb) { return rgb.map((v) => Math.round(clampv(v, 0, 1) * 255)); }
function hexOf(rgb) { return '#' + to255(rgb).map((v) => v.toString(16).padStart(2, '0')).join(''); }
function relLum(rgb) { return 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]); }   // 相対輝度（線形の光の量の重みつき和）
function contrastRatio(c1, c2) { let a = relLum(c1), b = relLum(c2); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }   // 1〜21
function cosPal(t, A, B, Cv, Dv) {      // コサイン・パレット：色 = A + B·cos(2π(C·t + D))（各成分ごと、0〜1 に切る）
  let out = [];
  for (let k = 0; k < 3; k++) out.push(clampv(A[k] + B[k] * Math.cos(2 * Math.PI * (Cv[k] * t + Dv[k])), 0, 1));
  return out;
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
