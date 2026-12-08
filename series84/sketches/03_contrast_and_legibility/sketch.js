// ============================================
// 03 読める色・読めない色 ─ 文字の色と背景の色の「コントラスト比」を計算する。相対輝度 Y（線形の光の量の重みつき和）から
// 比 = (明るいほうの Y + 0.05) / (暗いほうの Y + 0.05)。1（同じ色）〜 21（白と黒）。ふつうの文字は 4.5 以上、大きな文字は 3 以上がよく使われる目安。
// F で「色相と鮮やかさを保ったまま、明るさだけ」を少しずつ変えて、4.5 を満たすいちばん近い色をさがす
// （まわりの色で同じ色がちがって見える「同時対比」はシリーズ 48 の 04 へ）
// ← → 文字の色相 / ↑↓ 文字の明るさ / B 背景を変える / F 4.5 を満たすまで明るさだけ調整 / S 画面を保存
// ============================================

const TARGETS3 = [3, 4.5, 7];              // ★ 目安（大きな文字・ふつうの文字・より厳しい目安）
const BGS3 = [[0.976, 0.961, 0.925], [0.11, 0.1, 0.12], [0.32, 0.47, 0.62], [0.93, 0.72, 0.3]];   // ★ 背景の候補（sRGB）
let bgI = 0, txt3 = [0.72, 0.12, 200], msg3 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fixLightness(lch, bg, target) {   // 明るさ L だけを 0.001 ずつ、背景から遠ざかる向きに動かし、目安を満たす最初の L を返す
  let rgb0 = lchToRgb(lch); if (contrastRatio(rgb0, bg) >= target) return { lch: clipChroma(lch), steps: 0 };
  let dir = relLum(bg) > 0.18 ? -1 : 1;    // 明るい背景 → 文字を暗く、暗い背景 → 明るく
  for (let k = 1; k <= 1000; k++) {
    let L = lch[0] + dir * k * 0.001; if (L < 0 || L > 1) break;
    let c = clipChroma([L, lch[1], lch[2]]); if (contrastRatio(lchToRgb(c), bg) >= target) return { lch: c, steps: k };
  }
  return { lch: clipChroma([dir < 0 ? 0 : 1, lch[1], lch[2]]), steps: -1 };   // 届かない（黒か白にする）
}

function draw() {
  paperBoard();
  hudTitle('読める色・読めない色：コントラスト比 (明るい Y + 0.05) / (暗い Y + 0.05)', '← → 文字の色相　↑↓ 文字の明るさ　B 背景を変える　F 4.5 を満たすまで明るさだけ調整　S 画面を保存');
  let bg = BGS3[bgI], fg = lchToRgb(txt3), cr = contrastRatio(fg, bg);
  // ---- 左：見本のカード
  let x = 30, y = 110, w = 700, h = 400;
  noStroke(); fill(...to255(bg)); rect(x, y, w, h, 8);
  fill(...to255(fg)); textAlign(LEFT, BASELINE);
  textSize(40); text('色・線・構図', x + 30, y + 70);
  textSize(24); text('大きな文字は少しうすくても読める', x + 30, y + 120);
  textSize(16); text('ふつうの大きさの文字は、背景との明るさの差が足りないと読みにくくなる。', x + 30, y + 165);
  textSize(13); text('小さな注の文字はもっと読みにくい。印刷やプロジェクタでは差がさらに小さく見えることがある。', x + 30, y + 200);
  for (let k = 0; k < 6; k++) { rect(x + 30 + k * 110, y + 250, 90, 10 + k * 4, 3); }
  textSize(14); text('細い線 →', x + 30, y + 345); stroke(...to255(fg)); for (let k = 0; k < 6; k++) { strokeWeight(0.5 + k * 0.5); line(x + 120 + k * 90, y + 340, x + 190 + k * 90, y + 340); }
  // ---- 右：数字
  let rx = 760; panelBox(rx, y, 480, 400);
  note('コントラスト比', rx + 20, y + 40, DIMC, 15);
  note(cr.toFixed(2) + ' : 1', rx + 20, y + 92, INK, 46);
  let labs3 = ['大きな文字 3 以上', 'ふつうの文字 4.5 以上', 'より厳しい目安 7 以上'];
  TARGETS3.forEach((t, k) => { let ok = cr >= t; note((ok ? '✓ ' : '× ') + labs3[k], rx + 20, y + 140 + k * 30, ok ? TEAL : RUST, 17); });
  note('文字の相対輝度 Y = ' + relLum(fg).toFixed(4), rx + 20, y + 250, INK, 14);
  note('背景の相対輝度 Y = ' + relLum(bg).toFixed(4), rx + 20, y + 274, INK, 14);
  note('文字 OKLCH：L ' + txt3[0].toFixed(3) + '　C ' + txt3[1].toFixed(3) + '　h ' + Math.round(txt3[2]) + '°', rx + 20, y + 304, INK, 14);
  note('文字 ' + hexOf(fg) + '　背景 ' + hexOf(bg), rx + 20, y + 328, DIMC, 13);
  if (msg3) note(msg3, rx + 20, y + 370, TEAL, 13);
  // ---- 下：明るさ（横）と色相（縦）を変えた表。マスの中の数字が比、4.5 以上に印
  let gx = 30, gy = 545, cw = 60, chh = 22;
  note('この背景の上で：横 = 文字の明るさ L、縦 = 色相（鮮やかさは今の C）。● = 4.5 以上', gx, gy - 8, INK, 13);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 20; i++) {
    let L = 0.05 + i * 0.047, hh = j * 45, c = lchToRgb([L, txt3[1], hh]), r = contrastRatio(c, bg);
    noStroke(); fill(...to255(bg)); rect(gx + i * cw, gy + j * chh, cw - 2, chh - 2);
    fill(...to255(c)); textSize(11); textAlign(CENTER, CENTER); text(r.toFixed(1) + (r >= 4.5 ? ' ●' : ''), gx + i * cw + cw / 2, gy + j * chh + chh / 2 - 1);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) txt3[2] = (txt3[2] + 15) % 360;
  if (key === LEFT_ARROW) txt3[2] = (txt3[2] + 345) % 360;
  if (key === UP_ARROW) txt3[0] = clampv(txt3[0] + 0.03, 0, 1);
  if (key === DOWN_ARROW) txt3[0] = clampv(txt3[0] - 0.03, 0, 1);
  if (key === 'b' || key === 'B') bgI = (bgI + 1) % BGS3.length;
  if (key === 'f' || key === 'F') { let r = fixLightness(txt3, BGS3[bgI], 4.5); msg3 = r.steps === 0 ? 'もう 4.5 を満たしている' : r.steps > 0 ? '明るさを ' + (r.lch[0] - txt3[0]).toFixed(3) + ' 動かして 4.5 に（色相はそのまま）' : 'この色相では届かないので、黒か白に'; txt3 = r.lch.slice(); }
  if (key === 's' || key === 'S') saveCanvas('contrast', 'png');
  return false;
}

// やってみよう
// 1. 背景を青（B を 2 回）にして、↑↓ で文字の明るさを変えよう。どの明るさでも 4.5 に届かない色相はある？
// 2. 黄色い文字と白い背景のコントラスト比は？ 黄色は「明るい」色なので読みにくい
// 3. F で調整した色と元の色を見くらべよう。色相がそのままなので「同じ色の濃い版」に見える
// 4. 下の表で ● がつく範囲は、色相によってどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('白と黒のコントラスト比 = 21、同じ色どうし = 1', near(contrastRatio([0, 0, 0], [1, 1, 1]), 21, 1e-9) && near(contrastRatio([0.3, 0.6, 0.2], [0.3, 0.6, 0.2]), 1, 1e-12));
  rngPush(303); let symOk = true, rangeOk = true;
  for (let k = 0; k < 500; k++) { let a = [rnd(), rnd(), rnd()], b = [rnd(), rnd(), rnd()], r = contrastRatio(a, b); if (!near(r, contrastRatio(b, a), 1e-12)) symOk = false; if (r < 1 || r > 21) rangeOk = false; }
  rngPop();
  check('比は入れかえても同じで、いつも 1〜21（500 組）', symOk && rangeOk);
  check('灰色 0.5 の相対輝度 = ((0.5 + 0.055) / 1.055)^2.4、赤 = 0.2126', near(relLum([0.5, 0.5, 0.5]), Math.pow(0.555 / 1.055, 2.4), 1e-12) && near(relLum([1, 0, 0]), 0.2126, 1e-12));
  let fixOk = true, hueOk = true, minOk = true, n = 0;
  for (let bg of BGS3.slice(0, 3)) for (let h = 0; h < 360; h += 40) {
    let start = [bg[0] > 0.5 ? 0.75 : 0.35, 0.1, h], r = fixLightness(start, bg, 4.5);
    if (r.steps <= 0) continue; n++;
    let rgb = lchToRgb(r.lch); if (contrastRatio(rgb, bg) < 4.5) fixOk = false;
    let back = labToLch(rgbToOklab(rgb)); if (r.lch[1] > 0.02 && Math.min(Math.abs(back[2] - h), 360 - Math.abs(back[2] - h)) > 1e-3) hueOk = false;
    let dir = r.lch[0] < start[0] ? 1 : -1, prev = clipChroma([r.lch[0] + dir * 0.001, start[1], h]); if (contrastRatio(lchToRgb(prev), bg) >= 4.5) minOk = false;
  }
  check('明るさだけの調整のあと、比は 4.5 以上（' + n + ' 通り）', fixOk && n >= 10);
  check('調整しても色相はそのまま（1e-3 度）', hueOk && n >= 10);
  check('調整はいちばん小さい：0.001 手前の明るさでは 4.5 に届かない', minOk && n >= 10);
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
