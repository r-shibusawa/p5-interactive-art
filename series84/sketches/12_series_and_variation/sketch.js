// ============================================
// 12 1 つのアルゴリズムから 1 シリーズ ─ 同じプログラム（絵を描く関数）に、ちがう種を入れて 12 枚のサムネイルを並べる。
// 種からはまず「パラメータ」（色相・帯の数・円の数・線の数…）を決め、そのパラメータで絵を描く。パラメータは「中心 ± 幅 × 範囲」の中から選ぶので、
// 範囲を狭めると似た絵がそろい（シリーズらしい）、広げるとばらばらになる。気に入ったものをクリックで大きく表示、F でお気に入り
// クリック 選ぶ / F お気に入り / ↑↓ パラメータの範囲 / N 次の 12 枚 / S 大きな絵を保存
// ============================================

const PNAMES12 = ['色相', '色相のずれ', '帯の数', '円の数', '円の大きさ', '線の数', '地の明るさ'];
const CEN12 = [200, 150, 5, 4, 0.18, 14, 0.93];     // ★ パラメータの中心
const WID12 = [160, 120, 6, 6, 0.16, 24, 0.08];     // ★ パラメータの幅（範囲 1 のとき、中心 ± 幅/2）
const RANGES12 = [0.25, 0.5, 1, 1.5];              // ★ 範囲の候補
const TW12 = 160, TH12 = 120, BW12 = 500, BH12 = 375;
let rI12 = 2, base12 = 100, sel12 = 0, fav12 = new Set(), thumbs12 = [], big12 = null, made12 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let k = 0; k < 12; k++) thumbs12.push(createGraphics(TW12, TH12));
  big12 = createGraphics(BW12, BH12);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function paramsOf(sd, rf) {               // 種と範囲から、パラメータの組（種だけで決まる：ほかの呼び出しの影響を受けない）
  rngPush(sd * 2654435761); let p = CEN12.map((c, k) => c + rf * WID12[k] * (rnd() - 0.5)); rngPop();
  p[2] = Math.max(1, Math.round(p[2])); p[3] = Math.max(1, Math.round(p[3])); p[5] = Math.max(0, Math.round(p[5]));
  p[4] = clampv(p[4], 0.03, 0.4); p[6] = clampv(p[6], 0.8, 0.99); p[0] = ((p[0] % 360) + 360) % 360;
  return p;
}
function fnv1a(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }   // 文字列 → 32 ビットの数（指紋）
function paramHash(p) { return fnv1a(p.map((v) => Math.round(v * 1e6)).join(',')); }
function paint12(g, p, sd) {              // 絵：横の帯 → 円の列 → 一点から出る細い線（大きさ w × h に合わせて描く）
  let w = g.width, h = g.height, col = (L, C, hh) => to255(lchToRgb([L, C, hh]));
  g.noStroke(); g.background(...col(p[6], 0.02, p[0]));
  for (let k = 0; k < p[2]; k++) { g.fill(...col(0.55 + (0.35 * k) / Math.max(1, p[2]), 0.06, p[0] + 10 * k)); g.rect(0, h * (0.55 + (0.45 * k) / p[2]), w, h * (0.45 / p[2]) + 1); }
  rngPush(sd * 7 + 1);
  for (let k = 0; k < p[3]; k++) { let t = (k + 0.5) / p[3], r = p[4] * h * (0.6 + 0.8 * rnd()); g.fill(...col(0.5 + 0.2 * rnd(), 0.14, p[0] + p[1] * (k % 2))); g.circle(w * (0.1 + 0.8 * t), h * (0.45 - 0.2 * Math.sin(Math.PI * t)) , 2 * r); }
  let ox = w * (0.2 + 0.6 * rnd()), oy = h * 0.95; g.stroke(...col(0.3, 0.05, p[0] + p[1])); g.strokeWeight(Math.max(0.6, w / 400));
  for (let k = 0; k < p[5]; k++) { let a = -Math.PI * (0.15 + (0.7 * (k + 0.5)) / Math.max(1, p[5])); g.line(ox, oy, ox + Math.cos(a) * h * 0.9, oy + Math.sin(a) * h * 0.9); }
  rngPop();
}
function rebuild12() {
  let k12 = base12 + ':' + rI12; if (k12 === made12) return; made12 = k12;
  for (let k = 0; k < 12; k++) paint12(thumbs12[k], paramsOf(base12 + k, RANGES12[rI12]), base12 + k);
  paint12(big12, paramsOf(base12 + sel12, RANGES12[rI12]), base12 + sel12);
}

function draw() {
  paperBoard();
  hudTitle('1 つのアルゴリズムから 1 シリーズ：種を変えた 12 枚から選ぶ', 'クリック 選ぶ　F お気に入り　↑↓ パラメータの範囲　N 次の 12 枚　S 大きな絵を保存');
  rebuild12();
  for (let k = 0; k < 12; k++) {
    let x = 30 + (k % 4) * (TW12 + 12), y = 110 + Math.floor(k / 4) * (TH12 + 34);
    image(thumbs12[k], x, y);
    noFill(); stroke(...(k === sel12 ? MAG : LINEC)); strokeWeight(k === sel12 ? 3 : 1); rect(x, y, TW12, TH12);
    note('#' + (base12 + k) + (fav12.has(base12 + k) ? '  ★' : ''), x, y + TH12 + 18, fav12.has(base12 + k) ? MAG : DIMC, 12);
  }
  let bx = 730, by = 110; image(big12, bx, by); stroke(...LINEC); noFill(); rect(bx, by, BW12, BH12);
  let p = paramsOf(base12 + sel12, RANGES12[rI12]);
  note('種 #' + (base12 + sel12) + '　パラメータの指紋 ' + paramHash(p).toString(16).padStart(8, '0') + (fav12.has(base12 + sel12) ? '　★ お気に入り' : ''), bx, by + BH12 + 24, INK, 14);
  PNAMES12.forEach((nm, k) => {
    let y = by + BH12 + 50 + k * 22, lo = CEN12[k] - (RANGES12[rI12] * WID12[k]) / 2, hi = CEN12[k] + (RANGES12[rI12] * WID12[k]) / 2, f = clampv((p[k] - (CEN12[k] - WID12[k] * 0.75)) / (WID12[k] * 1.5), 0, 1);
    note(nm, bx, y, DIMC, 12);
    stroke(...LINEC); strokeWeight(6); line(bx + 90, y - 4, bx + 330, y - 4);
    stroke(...OCHRE); line(bx + 90 + 240 * clampv((lo - (CEN12[k] - WID12[k] * 0.75)) / (WID12[k] * 1.5), 0, 1), y - 4, bx + 90 + 240 * clampv((hi - (CEN12[k] - WID12[k] * 0.75)) / (WID12[k] * 1.5), 0, 1), y - 4);
    noStroke(); fill(...MAG); circle(bx + 90 + 240 * f, y - 4, 10);
    note(Number.isInteger(p[k]) ? String(p[k]) : p[k].toFixed(2), bx + 344, y, INK, 12);
  });
  note('範囲 × ' + RANGES12[rI12] + '（黄色の帯 = 選べる範囲、点 = この絵の値）', 30, 600, INK, 15);
  note(RANGES12[rI12] <= 0.5 ? '範囲が狭い：似た絵がそろう → 「シリーズ」らしい' : RANGES12[rI12] >= 1.5 ? '範囲が広い：ばらばら。失敗作もまじる' : 'ほどよい範囲：共通点と変化の両方がある', 30, 626, DIMC, 14);
  note('お気に入り：' + (fav12.size ? Array.from(fav12).map((v) => '#' + v).join(' ') : 'まだない（F で追加）'), 30, 660, MAG, 14);
  note('作品として出すときは、種と範囲を記録しておけば同じ絵をもう一度描ける', 30, 690, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let k = 0; k < 12; k++) { let x = 30 + (k % 4) * (TW12 + 12), y = 110 + Math.floor(k / 4) * (TH12 + 34); if (mouseX > x && mouseX < x + TW12 && mouseY > y && mouseY < y + TH12) { sel12 = k; made12 = ''; } }
}
function keyPressed() {
  if (key === 'f' || key === 'F') { let s = base12 + sel12; if (fav12.has(s)) fav12.delete(s); else fav12.add(s); }
  if (key === UP_ARROW) rI12 = Math.min(RANGES12.length - 1, rI12 + 1);
  if (key === DOWN_ARROW) rI12 = Math.max(0, rI12 - 1);
  if (key === 'n' || key === 'N') { base12 += 12; sel12 = 0; }
  if (key === 's' || key === 'S') saveCanvas(big12.elt, 'series_' + (base12 + sel12), 'png');
  return false;
}

// やってみよう
// 1. 範囲を 0.25 にして N を何回か押そう。12 枚が「同じ作家のシリーズ」に見える？
// 2. 範囲 1.5 で、失敗作（色がぶつかる、円が多すぎる…）をさがそう。どのパラメータのせい？
// 3. ★ CEN12 と WID12 を変えて、自分の「シリーズらしさ」を決めよう
// 4. お気に入りを 3 つ選んで、共通点を言葉にしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('同じ種なら同じパラメータの指紋', paramHash(paramsOf(42, 1)) === paramHash(paramsOf(42, 1)));
  let hs = new Set(); for (let k = 0; k < 12; k++) hs.add(paramHash(paramsOf(100 + k, 1)));
  check('12 個の種から 12 通りの指紋（すべてちがう）', hs.size === 12);
  let a = paramHash(paramsOf(5, 1)); paramsOf(9, 1); paramsOf(77, 0.5);
  check('パラメータは種だけで決まる（ほかの種を先に計算しても同じ）', paramHash(paramsOf(5, 1)) === a);
  let inR = true;
  for (let rf of [0.25, 1]) for (let s = 0; s < 200; s++) { rngPush((s + 1) * 2654435761); let raw = CEN12.map((c, k) => c + rf * WID12[k] * (rnd() - 0.5)); rngPop(); raw.forEach((v, k) => { if (Math.abs(v - CEN12[k]) > (rf * WID12[k]) / 2 + 1e-9) inR = false; }); }
  check('丸める前のパラメータはどれも「中心 ± 幅 × 範囲 / 2」の中（範囲 0.25 と 1、200 個ずつ）', inR);
  let spread = (rf) => { let v = []; for (let s = 0; s < 200; s++) v.push(paramsOf(s, rf)[0]); let m = sumOf(v) / v.length; return Math.sqrt(sumOf(v.map((x) => (x - m) ** 2)) / v.length); };
  check('範囲を狭めると、色相のばらつきも小さくなる（0.25 のとき、1 のときの 1/3 未満）', spread(0.25) < spread(1) / 3);
  check('指紋の計算（FNV-1a）：「a」→ e40c292c', fnv1a('a') === 0xe40c292c);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
