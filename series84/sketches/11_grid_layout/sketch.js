// ============================================
// 11 モジュールで組む ─ ポスターの紙（縦横比 1 : √2）を、余白（マージン）を残して「モジュール」の格子に分ける。モジュールのあいだにはすき間（ガター）。
// その格子を、種つきの乱数で縦か横に再帰的に 2 つに分け続け、分け終わった四角（ブロック）に、色の面・図形・文字の帯を入れる。
// ブロックはいつもモジュールの境目で切るので、重ならず、すき間がそろい、ばらばらな大きさでも「組まれた」ように見える。同じ決まりで 2 枚並べる
// ← → 列の数 / ↑↓ ガター / R 行の数 / M マージン / P 配色 / G 格子を表示 / N 新しい組み方 / S 画面を保存
// ============================================

const PH11 = 640, PW11 = PH11 / Math.SQRT2;    // ポスターの大きさ（A 判と同じ 1 : √2）
const COLS11 = [3, 4, 6, 8], ROWS11 = [6, 8, 12], GUTS11 = [0, 6, 12, 20], MARS11 = [16, 30, 48];   // ★ 候補
const PALS11 = [[0.94, 0.25, 0.55, 0.7], [0.96, 0.3, 0.62, 0.8], [0.92, 0.2, 0.5, 0.75]];   // ★ 配色の明るさ（地・文字・面 2 つ）
const HUES11 = [[85, 300, 195, 30], [95, 250, 150, 60], [60, 20, 350, 200]];                 // ★ 配色の色相
let colI = 2, rowI = 1, gutI = 2, marI = 1, palI = 0, seed11 = 12, showG11 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function splitBlocks(c0, r0, c1, r1, depth, out, cfg) {   // モジュール [c0, c1) × [r0, r1) を、縦か横に 2 つに分けるか、そのままブロックにする
  let wc = c1 - c0, hr = r1 - r0, canV = wc >= 2, canH = hr >= 2;
  let stop = (!canV && !canH) || (depth >= 2 && rnd() < 0.2 + 0.13 * depth);
  if (stop) { out.push({ c0, r0, c1, r1, kind: rnd() }); return; }
  let pxW = wc * cfg.mw, pxH = hr * cfg.mh, vert = canV && (!canH || rnd() < (pxW > pxH ? 0.75 : 0.25));
  if (vert) { let c = c0 + 1 + rndInt(wc - 1); splitBlocks(c0, r0, c, r1, depth + 1, out, cfg); splitBlocks(c, r0, c1, r1, depth + 1, out, cfg); }
  else { let r = r0 + 1 + rndInt(hr - 1); splitBlocks(c0, r0, c1, r, depth + 1, out, cfg); splitBlocks(c0, r, c1, r1, depth + 1, out, cfg); }
}
function makeLayout(sd, cols, rows, gut, mar) {   // ブロックのピクセルの四角まで計算して返す
  let mw = (PW11 - 2 * mar - (cols - 1) * gut) / cols, mh = (PH11 - 2 * mar - (rows - 1) * gut) / rows, cfg = { mw, mh };
  seedRng(sd); let leaves = []; splitBlocks(0, 0, cols, rows, 0, leaves, cfg);
  for (let b of leaves) { b.x = mar + b.c0 * (mw + gut); b.y = mar + b.r0 * (mh + gut); b.w = (b.c1 - b.c0) * mw + (b.c1 - b.c0 - 1) * gut; b.h = (b.r1 - b.r0) * mh + (b.r1 - b.r0 - 1) * gut; }
  return { blocks: leaves, mw, mh, cols, rows, gut, mar };
}
function drawPoster(L, px, py, pal) {
  noStroke(); fill(...pal[0]); rect(px, py, PW11, PH11);
  let big = L.blocks.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
  for (let b of L.blocks) {
    let x = px + b.x, y = py + b.y;
    if (b === big) { fill(...pal[2]); rect(x, y, b.w, b.h); fill(...pal[3]); circle(x + b.w * 0.55, y + b.h * 0.5, Math.min(b.w, b.h) * 0.7); continue; }
    if (b.r1 - b.r0 === 1 && b.w > 60) { fill(...pal[1]); for (let k = 0; k < 3; k++) rect(x, y + k * (b.h / 3), b.w * (k === 2 ? 0.6 : 1), Math.max(2, b.h / 3 - 4)); continue; }   // 文字の帯（本文のつもり）
    if (b.kind < 0.3) { fill(...pal[3]); rect(x, y, b.w, b.h); }
    else if (b.kind < 0.5) { fill(...pal[1]); rect(x, y, b.w, b.h); }
    else if (b.kind < 0.7) { stroke(...pal[1]); strokeWeight(2); for (let s = 4; s < b.w + b.h; s += 9) line(x + Math.max(0, s - b.h), y + Math.min(s, b.h), x + Math.min(s, b.w), y + Math.max(0, s - b.w)); noStroke(); }
    // それ以外は何も置かない（余白のブロック）
  }
  if (showG11) { noFill(); stroke(MAG[0], MAG[1], MAG[2], 150); strokeWeight(1);
    for (let c = 0; c < L.cols; c++) for (let r = 0; r < L.rows; r++) rect(px + L.mar + c * (L.mw + L.gut), py + L.mar + r * (L.mh + L.gut), L.mw, L.mh);
    stroke(...INK); strokeWeight(1.5); for (let b of L.blocks) rect(px + b.x, py + b.y, b.w, b.h); }
}

function draw() {
  paperBoard();
  hudTitle('モジュールで組む：格子を再帰的に分けて、大きさのちがうブロックを詰める', '← → 列の数　↑↓ ガター　R 行の数　M マージン　P 配色　G 格子を表示　N 新しい組み方　S 画面を保存');
  let cols = COLS11[colI], rows = ROWS11[rowI], gut = GUTS11[gutI], mar = MARS11[marI];
  let pal = PALS11[palI].map((L, k) => to255(lchToRgb([L, k === 0 ? 0.02 : 0.13, HUES11[palI][k]])));
  let A = makeLayout(seed11, cols, rows, gut, mar), B = makeLayout(seed11 + 1, cols, rows, gut, mar);
  drawPoster(A, 30, 110, pal); drawPoster(B, 30 + PW11 + 30, 110, pal);
  stroke(...LINEC); noFill(); rect(30, 110, PW11, PH11); rect(60 + PW11, 110, PW11, PH11);
  let rx = 60 + 2 * PW11 + 30; panelBox(rx, 110, width - rx - 30, 400);
  note('列 ' + cols + ' × 行 ' + rows + ' のモジュール', rx + 14, 140, INK, 15);
  note('ガター ' + gut + ' px　マージン ' + mar + ' px', rx + 14, 166, INK, 14);
  note('1 モジュール ' + A.mw.toFixed(1) + ' × ' + A.mh.toFixed(1) + ' px', rx + 14, 192, DIMC, 13);
  note('紙 ' + PW11.toFixed(1) + ' × ' + PH11 + '（1 : √2）', rx + 14, 214, DIMC, 13);
  note('ブロック 左 ' + A.blocks.length + ' 個、右 ' + B.blocks.length + ' 個', rx + 14, 248, INK, 14);
  note('種 ' + seed11 + ' と ' + (seed11 + 1), rx + 14, 272, DIMC, 13);
  note('いちばん大きなブロック', rx + 14, 310, DIMC, 12); note('→ 図（円）', rx + 14, 328, DIMC, 12);
  note('高さ 1 行のブロック', rx + 14, 352, DIMC, 12); note('→ 文字の帯', rx + 14, 370, DIMC, 12);
  note('何もないブロックも', rx + 14, 394, DIMC, 12); note('「余白」として効く', rx + 14, 412, DIMC, 12);
  note('G で格子を重ねよう', rx + 14, 450, MAG, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) colI = Math.min(COLS11.length - 1, colI + 1);
  if (key === LEFT_ARROW) colI = Math.max(0, colI - 1);
  if (key === UP_ARROW) gutI = Math.min(GUTS11.length - 1, gutI + 1);
  if (key === DOWN_ARROW) gutI = Math.max(0, gutI - 1);
  if (key === 'r' || key === 'R') rowI = (rowI + 1) % ROWS11.length;
  if (key === 'm' || key === 'M') marI = (marI + 1) % MARS11.length;
  if (key === 'p' || key === 'P') palI = (palI + 1) % PALS11.length;
  if (key === 'g' || key === 'G') showG11 = !showG11;
  if (key === 'n' || key === 'N') seed11 += 2;
  if (key === 's' || key === 'S') saveCanvas('grid_layout', 'png');
  return false;
}

// やってみよう
// 1. G で格子を出して、どのブロックもモジュールの境目で切れていることを確かめよう
// 2. ガターを 0 にすると？ 20 にすると？ 印象はどう変わる？
// 3. 列 3 と列 8 で、同じ種のポスターをくらべよう。列が多いほど細かく組める
// 4. ★ splitBlocks の 0.2 + 0.13 * depth を小さくすると、もっと細かく分かれる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let noOv = true, inside = true, cover = true, gutOk = true, sizeOk = true, nB = 0, nPair = 0;
  for (let sd = 1; sd <= 30; sd++) {
    let cols = COLS11[sd % 4], rows = ROWS11[sd % 3], gut = GUTS11[sd % 4], mar = MARS11[sd % 3], L = makeLayout(sd, cols, rows, gut, mar), bs = L.blocks;
    nB += bs.length;
    if (!near(cols * L.mw + (cols - 1) * gut + 2 * mar, PW11, 1e-9) || !near(rows * L.mh + (rows - 1) * gut + 2 * mar, PH11, 1e-9)) sizeOk = false;
    for (let i = 0; i < bs.length; i++) {
      let a = bs[i]; if (a.x < mar - 1e-9 || a.y < mar - 1e-9 || a.x + a.w > PW11 - mar + 1e-9 || a.y + a.h > PH11 - mar + 1e-9) inside = false;
      for (let j = i + 1; j < bs.length; j++) {
        let b = bs[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 1e-9 && oy > 1e-9) noOv = false;
        if (a.c1 === b.c0 && Math.max(a.r0, b.r0) < Math.min(a.r1, b.r1)) { nPair++; if (!near(b.x - (a.x + a.w), gut, 1e-9)) gutOk = false; }
      }
    }
    let cnt = new Uint8Array(cols * rows); for (let b of bs) for (let c = b.c0; c < b.c1; c++) for (let r = b.r0; r < b.r1; r++) cnt[r * cols + c]++;
    if (!cnt.every((v) => v === 1)) cover = false;
  }
  check('ブロックはどれも重ならない（30 通りの組み方、ブロック ' + nB + ' 個）', noOv && nB >= 30 * 4);
  check('ブロックはどれもマージンの内側', inside);
  check('どのモジュールも、ちょうど 1 つのブロックに入る（すき間なく、重ならず）', cover);
  check('となり合うブロックのすき間 = ガター（' + nPair + ' 組）', gutOk && nPair > 30);
  check('モジュール × 列 + ガター × (列 − 1) + マージン × 2 = 紙の幅（高さも）', sizeOk);
  check('紙の縦横比 = √2', near(PH11 / PW11, Math.SQRT2, 1e-12));
  let hsh = (L) => L.blocks.map((b) => [b.c0, b.r0, b.c1, b.r1].join(':')).join();
  check('同じ種なら同じ組み方、ちがう種ならちがう組み方', hsh(makeLayout(3, 6, 8, 12, 30)) === hsh(makeLayout(3, 6, 8, 12, 30)) && hsh(makeLayout(3, 6, 8, 12, 30)) !== hsh(makeLayout(4, 6, 8, 12, 30)));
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
