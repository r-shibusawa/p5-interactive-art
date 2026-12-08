// ============================================
// 09 見た目の重さ ─ 大きくて暗い形ほど「重く」見える。形ごとの重さ = 面積 × 暗さ（暗さ = 1 − OKLab の明るさ L）として、
// 重さで平均した位置（重心）を計算し、画面の中心とのずれを矢印で表示する。B で自動調整：重い形ほど大きく、重心のずれと反対へ少しずつ動かす
// （ずれの 2 乗を小さくする勾配の向き）。真ん中にそろえるのが正解とは限らないが、「どれくらい傾いているか」を数字で見られる
// ドラッグ 形を動かす / B 自動で重心を中心へ / D 重さの数字 / N 新しい配置 / ↑↓ 形の数 / S 画面を保存
// ============================================

const AX9 = 30, AY9 = 110, AW9 = 760, AH9 = 620;
const NS9 = [4, 7, 11];                    // ★ 形の数の候補
const RATE9 = 0.08;                        // ★ 自動調整で、1 コマにずれを何割へらすか
let nI9 = 1, seed9 = 8, sh9 = [], auto9 = false, showW9 = true, drag9 = -1, hist9 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sh9 = makeShapes(seed9, NS9[nI9]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeShapes(sd, n) {
  seedRng(sd); let out = [];
  for (let k = 0; k < n; k++) {
    let circ = rnd() < 0.5, s = rndRange(40, 150), L = rndRange(0.25, 0.92), C = rndRange(0, 0.12), h = rndRange(0, 360);
    let w = circ ? s : s * rndRange(0.6, 1.6), hh = circ ? s : s * rndRange(0.6, 1.6);
    out.push({ circ, w, h: hh, x: rndRange(w / 2, AW9 - w / 2), y: rndRange(hh / 2, AH9 - hh / 2), rgb: lchToRgb([L, C, h]) });
  }
  return out;
}
function areaOf(s) { return s.circ ? (Math.PI * s.w * s.w) / 4 : s.w * s.h; }
function darkOf(s) { return clampv(1 - rgbToOklab(s.rgb)[0], 0, 1); }
function weightOf(s) { return areaOf(s) * darkOf(s); }
function centroid(shs) { let W = 0, x = 0, y = 0; for (let s of shs) { let w = weightOf(s); W += w; x += w * s.x; y += w * s.y; } return W > 0 ? [x / W, y / W, W] : [AW9 / 2, AH9 / 2, 0]; }
function balanceStep(shs, rate) {         // 形 i を −η·(wᵢ / W)·δ だけ動かす。η は「ずれが rate 割へる」ように決める。画面からはみ出さない
  let g = centroid(shs), dx = g[0] - AW9 / 2, dy = g[1] - AH9 / 2, W = g[2]; if (!(W > 0)) return;
  let s2 = sumOf(shs.map((s) => (weightOf(s) / W) ** 2)), eta = rate / Math.max(s2, 1e-9);
  for (let s of shs) { let f = (eta * weightOf(s)) / W; s.x = clampv(s.x - f * dx, s.w / 2, AW9 - s.w / 2); s.y = clampv(s.y - f * dy, s.h / 2, AH9 - s.h / 2); }
}

function draw() {
  paperBoard();
  hudTitle('見た目の重さ：面積 × 暗さ で重心を計算し、画面の中心とのずれを見る', 'ドラッグ 形を動かす　B 自動で重心を中心へ　D 重さの数字　N 新しい配置　↑↓ 形の数　S 画面を保存');
  if (auto9) balanceStep(sh9, RATE9);
  if (drag9 >= 0) { let s = sh9[drag9]; s.x = clampv(mouseX - AX9, s.w / 2, AW9 - s.w / 2); s.y = clampv(mouseY - AY9, s.h / 2, AH9 - s.h / 2); }
  let g = centroid(sh9), off = Math.hypot(g[0] - AW9 / 2, g[1] - AH9 / 2);
  hist9.push(off); if (hist9.length > 300) hist9.shift();
  push(); translate(AX9, AY9);
  noStroke(); fill(...PANEL); rect(0, 0, AW9, AH9);
  for (let s of sh9) { fill(...to255(s.rgb)); if (s.circ) circle(s.x, s.y, s.w); else rect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); }
  if (showW9) { let W = g[2]; for (let s of sh9) { let c = darkOf(s) > 0.45 ? PAPER : INK; noStroke(); fill(...c); textSize(12); textAlign(CENTER, CENTER); text(Math.round((100 * weightOf(s)) / W) + '%', s.x, s.y); } }
  stroke(...DIMC); strokeWeight(1); line(AW9 / 2 - 16, AH9 / 2, AW9 / 2 + 16, AH9 / 2); line(AW9 / 2, AH9 / 2 - 16, AW9 / 2, AH9 / 2 + 16); noFill(); circle(AW9 / 2, AH9 / 2, 20);
  stroke(...RUST); strokeWeight(3); line(AW9 / 2, AH9 / 2, g[0], g[1]);
  noStroke(); fill(...RUST); circle(g[0], g[1], 16); fill(...PAPER); circle(g[0], g[1], 6);
  pop();
  stroke(...LINEC); noFill(); rect(AX9, AY9, AW9, AH9);
  // ---- 右
  let rx = 820; panelBox(rx, AY9, 420, 250);
  note('重さ = 面積 × 暗さ（1 − L）', rx + 16, AY9 + 32, INK, 16);
  note('重心 = Σ 重さ × 位置 / Σ 重さ', rx + 16, AY9 + 58, INK, 16);
  note('重心のずれ ' + off.toFixed(1) + ' px（横 ' + (g[0] - AW9 / 2).toFixed(1) + '、縦 ' + (g[1] - AH9 / 2).toFixed(1) + '）', rx + 16, AY9 + 96, off < 10 ? TEAL : RUST, 15);
  note('画面の対角線の ' + ((100 * off) / Math.hypot(AW9, AH9)).toFixed(1) + '%', rx + 16, AY9 + 120, DIMC, 13);
  note('自動調整：' + (auto9 ? 'オン（重い形ほど大きく動く）' : 'オフ（B で開始）'), rx + 16, AY9 + 156, auto9 ? TEAL : INK, 15);
  note('白い形はどんなに大きくても重さ 0', rx + 16, AY9 + 190, DIMC, 13); note('黒くて大きい形が、絵の重心を引っぱる', rx + 16, AY9 + 212, DIMC, 13);
  let gp = { x: rx + 40, y: AY9 + 300, w: 360, h: 200, x0: 0, x1: 299, y0: 0, y1: Math.max(20, ...hist9) };
  plotAxes(gp, '時間（最後の 300 コマ）', '重心のずれ（px）', [], [0, Math.round(gp.y1)]);
  stroke(...RUST); strokeWeight(2); polyline(hist9.map((v, i) => [gX(gp, i), gY(gp, v)]));
  note('赤い点 = 見た目の重心　十字 = 画面の中心　種 ' + seed9, AX9, AY9 + AH9 + 26, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let i = sh9.length - 1; i >= 0; i--) { let s = sh9[i], mx = mouseX - AX9, my = mouseY - AY9, inside = s.circ ? Math.hypot(mx - s.x, my - s.y) <= s.w / 2 : Math.abs(mx - s.x) <= s.w / 2 && Math.abs(my - s.y) <= s.h / 2; if (inside) { drag9 = i; auto9 = false; return; } }
}
function mouseReleased() { drag9 = -1; }
function keyPressed() {
  if (key === 'b' || key === 'B') auto9 = !auto9;
  if (key === 'd' || key === 'D') showW9 = !showW9;
  if (key === 'n' || key === 'N') { seed9++; sh9 = makeShapes(seed9, NS9[nI9]); auto9 = false; }
  if (key === UP_ARROW) { nI9 = Math.min(NS9.length - 1, nI9 + 1); sh9 = makeShapes(seed9, NS9[nI9]); }
  if (key === DOWN_ARROW) { nI9 = Math.max(0, nI9 - 1); sh9 = makeShapes(seed9, NS9[nI9]); }
  if (key === 's' || key === 'S') saveCanvas('balance', 'png');
  return false;
}

// やってみよう
// 1. いちばん重い形を画面の端へドラッグすると、重心はどこまで動く？
// 2. B で自動調整したあとの絵と、最初の絵、どちらが好き？ 中心にそろうと「静か」、ずれると「動き」が出る
// 3. 小さな黒い形 1 つで、大きな灰色の形とつり合わせてみよう
// 4. ★ darkOf を「1 − L」から「彩度も足す」に変えると、鮮やかな色も重く見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let blk = [0, 0, 0], sym = [];
  rngPush(909); for (let k = 0; k < 5; k++) { let x = rndRange(40, AW9 / 2 - 40), y = rndRange(40, AH9 / 2 - 40), w = rndRange(20, 60), rgb = [rnd(), rnd(), rnd()], circ = rnd() < 0.5; sym.push({ circ, w, h: w, x, y, rgb }, { circ, w, h: w, x: AW9 - x, y: AH9 - y, rgb }); } rngPop();
  let g = centroid(sym);
  check('点対称に並べた形（5 組）の重心 = 画面の中心（1e-9）', near(g[0], AW9 / 2, 1e-9) && near(g[1], AH9 / 2, 1e-9));
  let one = [{ circ: false, w: 80, h: 40, x: 123, y: 456, rgb: blk }];
  check('形が 1 つなら、重心 = その形の中心', near(centroid(one)[0], 123) && near(centroid(one)[1], 456));
  check('重さ：黒は暗さ 1、白は 0（1e-4）。面積が 2 倍なら重さも 2 倍', near(darkOf({ rgb: blk }), 1, 1e-4) && near(darkOf({ rgb: [1, 1, 1] }), 0, 1e-4) && near(weightOf({ circ: false, w: 80, h: 40, rgb: blk }) * 2, weightOf({ circ: false, w: 160, h: 40, rgb: blk }), 1e-9));
  let tw = [{ circ: true, w: 100, h: 100, x: 100, y: 300, rgb: blk }, { circ: true, w: 300, h: 300, x: 600, y: 300, rgb: [1, 1, 1] }];
  check('白い大きな円は重心をほとんど動かさない（重心 = 黒い円の中心、1e-3 px）', near(centroid(tw)[0], 100, 1e-3));
  let ts = makeShapes(31, 7), d0 = Math.hypot(centroid(ts)[0] - AW9 / 2, centroid(ts)[1] - AH9 / 2);
  for (let k = 0; k < 400; k++) balanceStep(ts, RATE9);
  let d1 = Math.hypot(centroid(ts)[0] - AW9 / 2, centroid(ts)[1] - AH9 / 2);
  check('自動調整 400 コマで重心のずれが最初の 5% 未満に（' + d0.toFixed(1) + ' → ' + d1.toFixed(2) + ' px）', d0 > 20 && d1 < 0.05 * d0);
  check('自動調整のあとも、どの形も画面からはみ出さない', ts.every((s) => s.x >= s.w / 2 - 1e-9 && s.x <= AW9 - s.w / 2 + 1e-9 && s.y >= s.h / 2 - 1e-9 && s.y <= AH9 - s.h / 2 + 1e-9));
  let hsh = (a) => a.map((s) => [s.x, s.y, s.w].map((v) => Math.round(v * 1e6)).join(':')).join();
  check('同じ種なら同じ配置、ちがう種ならちがう配置', hsh(makeShapes(5, 7)) === hsh(makeShapes(5, 7)) && hsh(makeShapes(5, 7)) !== hsh(makeShapes(6, 7)));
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
