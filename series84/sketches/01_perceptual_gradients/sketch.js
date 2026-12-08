// ============================================
// 01 人の目にそろったグラデーション ─ 同じ 2 色のあいだを、① sRGB の数字のまま ② 線形の光の量で ③ OKLab で、まっすぐ補間してくらべる。
// sRGB の数字は「ガンマ」で曲げてあるので、そのまま混ぜると途中が暗く濁りやすい。光の量で混ぜると物理的には正しいが、明るい側に寄って見える。
// OKLab は目で感じる明るさがそろうように作られているので、明るさが一定の速さで変わる。下のグラフは途中の明るさ（OKLab の L）
// 1〜4 色の組 / N ランダムな組 / ← → 段の数（なめらか ⇔ 段々）/ X 両端を入れかえ / S 画面を保存
// ============================================

const PAIRS1 = [                         // ★ くらべる色の組（sRGB、0〜1）
  [[0.08, 0.2, 0.85], [1.0, 0.86, 0.2]],  // 青 → 黄
  [[0.0, 0.0, 0.0], [1.0, 1.0, 1.0]],     // 黒 → 白
  [[0.85, 0.1, 0.25], [0.1, 0.65, 0.6]],  // 赤 → 青緑
  [[0.55, 0.15, 0.75], [0.35, 0.8, 0.25]] // 紫 → 緑
];
const STEPS1 = [0, 5, 9, 17];             // ★ 段の数（0 = なめらか）
let pairI = 0, stepI = 0, cur1 = PAIRS1[0], seed1 = 3, flip1 = false, cache1 = null, ckey1 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function mixSrgb(a, b, t) { return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t); }
function mixLinear(a, b, t) { return [0, 1, 2].map((k) => linToSrgb(srgbToLin(a[k]) + (srgbToLin(b[k]) - srgbToLin(a[k])) * t)); }
function mixOklab(a, b, t) {              // OKLab でまっすぐ。画面に出せない色になったら、明るさと色相を保って鮮やかさだけ減らす
  let p = rgbToOklab(a), q = rgbToOklab(b), m = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t);
  return lchToRgb(labToLch(m));
}
const MIXERS1 = [['① sRGB の数字のまま', mixSrgb], ['② 線形の光の量で', mixLinear], ['③ OKLab で', mixOklab]];
function mixCol(m) { return [RUST, OCHRE, TEAL][m]; }   // 3 つの方法の色（道具の色は setup のあとで使う）

function draw() {
  paperBoard();
  hudTitle('人の目にそろったグラデーション：同じ 2 色を、3 つの方法で補間する', '1〜4 色の組　N ランダムな組　← → 段の数（なめらか ⇔ 段々）　X 両端を入れかえ　S 画面を保存');
  let a = flip1 ? cur1[1] : cur1[0], b = flip1 ? cur1[0] : cur1[1], nS = STEPS1[stepI];
  let x0 = 250, w = 980, hS = 64, ck = JSON.stringify([a, b, nS]);
  if (ck !== ckey1) {                     // 色は、組や段の数が変わったときだけ計算し直す
    ckey1 = ck; cache1 = [];
    for (let m = 0; m < 3; m++) {
      let f = MIXERS1[m][1], strip = [], L = [], C = [];
      for (let i = 0; i < w; i += 2) { let t = i / (w - 1); if (nS > 0) t = Math.round(t * (nS - 1)) / (nS - 1); strip.push(to255(f(a, b, t))); }
      for (let i = 0; i <= 100; i++) { let q = labToLch(rgbToOklab(f(a, b, i / 100))); L.push(q[0]); C.push(q[1]); }
      cache1.push({ strip, L, C });
    }
  }
  for (let m = 0; m < 3; m++) {
    let y = 112 + m * 96, f = MIXERS1[m][1];
    noStroke(); fill(...INK); textSize(16); textAlign(LEFT, CENTER); text(MIXERS1[m][0], 30, y + hS / 2);
    cache1[m].strip.forEach((c, i) => { fill(...c); rect(x0 + 2 * i, y, 2.5, hS); });
    stroke(...mixCol(m)); strokeWeight(4); line(x0, y + hS + 6, x0 + w, y + hS + 6);
    let mid = f(a, b, 0.5); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); text('まん中 ' + hexOf(mid), x0 + w / 2, y + hS + 12);
  }
  // ---- 下：途中の明るさ（OKLab の L）と鮮やかさ（C）
  let g = { x: 250, y: 440, w: 560, h: 270, x0: 0, x1: 1, y0: 0, y1: 1 };
  plotAxes(g, 't（左端 0 → 右端 1）', '目で感じる明るさ L', [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]);
  let g2 = { x: 900, y: 440, w: 330, h: 270, x0: 0, x1: 1, y0: 0, y1: 0.35 };
  plotAxes(g2, 't', '鮮やかさ C', [0, 0.5, 1], [0, 0.1, 0.2, 0.3]);
  for (let m = 0; m < 3; m++) {
    let pl = [], pc = [];
    for (let i = 0; i <= 100; i++) { pl.push([gX(g, i / 100), gY(g, cache1[m].L[i])]); pc.push([gX(g2, i / 100), gY(g2, cache1[m].C[i])]); }
    stroke(...mixCol(m)); strokeWeight(m === 2 ? 3.5 : 2.5); polyline(pl); polyline(pc);
  }
  noStroke(); for (let m = 0; m < 3; m++) { fill(...mixCol(m)); rect(30, 470 + m * 30, 18, 10); fill(...INK); textSize(13); textAlign(LEFT, CENTER); text(MIXERS1[m][0], 56, 475 + m * 30); }
  note('左端 ' + hexOf(a) + '　右端 ' + hexOf(b), 30, 590, INK, 13);
  note('③ は明るさがまっすぐ', 30, 620, TEAL, 13); note('（いつも一定の速さで変わる）', 30, 640, TEAL, 13);
  note('① はまん中で暗く・濁りやすい', 30, 670, RUST, 13);
  note('段の数 ' + (nS ? nS + ' 段' : 'なめらか') + (pairI < 0 ? '　ランダムな組（種 ' + seed1 + '）' : '　組 ' + (pairI + 1)), 250, 760, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { pairI = +key - 1; cur1 = PAIRS1[pairI]; }
  if (key === 'n' || key === 'N') { seed1++; seedRng(seed1 * 977); pairI = -1; cur1 = [lchToRgb([rndRange(0.3, 0.6), rndRange(0.08, 0.2), rndRange(0, 360)]), lchToRgb([rndRange(0.6, 0.9), rndRange(0.08, 0.2), rndRange(0, 360)])]; }
  if (key === RIGHT_ARROW) stepI = Math.min(STEPS1.length - 1, stepI + 1);
  if (key === LEFT_ARROW) stepI = Math.max(0, stepI - 1);
  if (key === 'x' || key === 'X') flip1 = !flip1;
  if (key === 's' || key === 'S') saveCanvas('gradients', 'png');
  return false;
}

// やってみよう
// 1. 組 1（青 → 黄）で、① のまん中の色と ③ のまん中の色をくらべよう。どちらが「灰色っぽい」？
// 2. 組 2（黒 → 白）で、② はなぜ明るい側に寄って見える？（光の量の半分は、目には半分より明るい）
// 3. ← → で段々にすると、③ の段の明るさの差はそろっている？
// 4. ★ PAIRS1 に自分の好きな 2 色を足して、いちばんきれいに見える補間を選ぼう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0; for (let i = 0; i < 256; i++) worst = Math.max(worst, Math.abs(linToSrgb(srgbToLin(i / 255)) - i / 255));
  check('sRGB → 線形 → sRGB の往復（256 段階）の誤差 < 1e-9', worst < 1e-9);
  let endOk = true;
  for (let pr of PAIRS1) for (let m = 0; m < 3; m++) for (let e = 0; e < 2; e++) { let c = MIXERS1[m][1](pr[0], pr[1], e), want = pr[e]; if (c.some((v, k) => Math.abs(v - want[k]) > 1e-6)) endOk = false; }
  check('3 つの方法とも、t = 0 と 1 で両端の色そのもの（1e-6、4 組）', endOk);
  let k = srgbToLin(0.5);
  check('黒 → 白のまん中：線形で混ぜると光の量 = 0.5、sRGB の数字のままだと ((0.555 / 1.055)^2.4 ≈ 0.214)', near(relLum(mixLinear([0, 0, 0], [1, 1, 1], 0.5)), 0.5, 1e-12) && near(relLum(mixSrgb([0, 0, 0], [1, 1, 1], 0.5)), k, 1e-12) && near(k, Math.pow(0.555 / 1.055, 2.4), 1e-12));
  let linL = true, n = 0;
  for (let pr of PAIRS1) { let L0 = rgbToOklab(pr[0])[0], L1 = rgbToOklab(pr[1])[0]; for (let i = 0; i <= 40; i++) { let t = i / 40; n++; if (!near(rgbToOklab(mixOklab(pr[0], pr[1], t))[0], L0 + (L1 - L0) * t, 1e-6)) linL = false; } }
  check('OKLab の補間では、明るさ L が t に比例して変わる（鮮やかさを減らしても L は保つ、' + n + ' 点、1e-6）', linL && n > 100);
  let sdStep = (f) => { let Ls = []; for (let i = 0; i <= 16; i++) Ls.push(rgbToOklab(f(PAIRS1[0][0], PAIRS1[0][1], i / 16))[0]); let d = []; for (let i = 1; i < Ls.length; i++) d.push(Ls[i] - Ls[i - 1]); let m = sumOf(d) / d.length; return Math.sqrt(sumOf(d.map((x) => (x - m) ** 2)) / d.length); };
  check('青 → 黄の 16 段：明るさの段差のばらつきは OKLab がいちばん小さい（< 1e-6）', sdStep(mixOklab) < 1e-6 && sdStep(mixSrgb) > 1e-3 && sdStep(mixLinear) > 1e-3);
  let gOk = true; for (let i = 0; i <= 20; i++) if (!inGamut(mixOklab(PAIRS1[2][0], PAIRS1[2][1], i / 20), 1e-9)) gOk = false;
  check('OKLab の補間の色は、どれも画面に出せる範囲（0〜1）', gOk);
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
