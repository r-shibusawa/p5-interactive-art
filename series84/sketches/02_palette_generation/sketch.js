// ============================================
// 02 配色を生成する ─ OKLCH（明るさ L・鮮やかさ C・色相 h）の色相環の上で、補色（反対側 +180°）・三色（120° ずつ）・類似色（となり ±30°）の
// 配色を作る。もう 1 つは「コサイン・パレット」：色 = A + B·cos(2π(C·t + D)) の 4 つのベクトルで、t を動かすと色の列ができる。
// 画面に出せない色は、明るさと色相を保ったまま鮮やかさだけを減らす。作った配色で右の簡単な絵を塗る
// 1 補色 / 2 三色 / 3 類似色 / 4 コサイン / 色相環をクリック・← → 基準の色相 / N 新しい配色 / S 画面を保存
// ============================================

const LS2 = [0.32, 0.5, 0.66, 0.8, 0.94];     // ★ 5 色の明るさ（暗い → 明るい）
const CS2 = [0.09, 0.15, 0.14, 0.09, 0.025];  // ★ 5 色の鮮やかさ（明るい色は控えめに）
const OFFS2 = { 1: [0, 180], 2: [0, 120, 240], 3: [-30, 0, 30] };   // ★ 色相のずらし方（度）
let mode2 = 1, baseH2 = 200, seed2 = 5, cols2 = [], cosV2 = null, wheel2 = null, art2 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  wheel2 = createGraphics(300, 300); wheel2.pixelDensity(1); wheel2.loadPixels();
  for (let j = 0; j < 300; j++) for (let i = 0; i < 300; i++) {      // 色相環（L = 0.72 の輪）
    let dx = i - 150, dy = j - 150, r = Math.hypot(dx, dy), q = 4 * (j * 300 + i);
    if (r < 98 || r > 146) { wheel2.pixels[q + 3] = 0; continue; }
    let c = to255(lchToRgb([0.72, 0.13, ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360]));
    wheel2.pixels[q] = c[0]; wheel2.pixels[q + 1] = c[1]; wheel2.pixels[q + 2] = c[2]; wheel2.pixels[q + 3] = 255;
  }
  wheel2.updatePixels();
  remake();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function schemeHues(mode, h) { return OFFS2[mode].map((o) => (((h + o) % 360) + 360) % 360); }   // 色相を 0〜360 に
function harmonyColors(mode, h, sd) {     // 色相のどれかと明るさ・鮮やかさを組み合わせて 5 色（種で少し変える）
  let hs = schemeHues(mode, h); rngPush(sd); let out = [];
  for (let k = 0; k < 5; k++) { let hh = hs[(k + rndInt(hs.length)) % hs.length]; out.push({ lch: clipChroma([LS2[k], CS2[k] * rndRange(0.8, 1.2), hh]), h: hh }); }
  rngPop(); return out;
}
function randomCos(sd) {                  // コサイン・パレットの 4 つのベクトル。C は整数（1 か 2）にして、t が 1 進むと元の色に戻るようにする
  rngPush(sd); let v = { A: [], B: [], C: [], D: [] };
  for (let k = 0; k < 3; k++) { v.A.push(rndRange(0.4, 0.6)); v.B.push(rndRange(0.3, 0.5)); v.C.push(rnd() < 0.75 ? 1 : 2); v.D.push(rnd()); }
  rngPop(); return v;
}
function remake() {
  cosV2 = randomCos(seed2 * 31 + 1);
  if (mode2 === 4) cols2 = [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => { let rgb = cosPal(t, cosV2.A, cosV2.B, cosV2.C, cosV2.D); return { lch: labToLch(rgbToOklab(rgb)), rgb }; });
  else cols2 = harmonyColors(mode2, baseH2, seed2 * 131 + mode2);
  for (let c of cols2) if (!c.rgb) c.rgb = lchToRgb(c.lch);
  cols2.sort((p, q) => p.lch[0] - q.lch[0]);
  seedRng(seed2 * 7 + 3); art2 = [];       // 絵：大きな面 → 中くらいの形 → 細い線（いちばん明るい色が地）
  for (let k = 0; k < 22; k++) art2.push({ kind: k < 4 ? 'band' : k < 14 ? (rnd() < 0.5 ? 'disc' : 'block') : 'bar', x: rnd(), y: rnd(), s: k < 4 ? rndRange(0.25, 0.5) : k < 14 ? rndRange(0.06, 0.2) : rndRange(0.2, 0.6), c: rndInt(4), a: rndInt(4) });
}

function draw() {
  paperBoard();
  hudTitle('配色を生成する：OKLCH の色相環で 補色・三色・類似色、そしてコサイン・パレット', '1 補色　2 三色　3 類似色　4 コサイン　色相環をクリック・← → 基準の色相　N 新しい配色　S 画面を保存');
  let cx = 190, cy = 290;
  image(wheel2, cx - 150, cy - 150);
  if (mode2 !== 4) for (let h of schemeHues(mode2, baseH2)) {
    let r = (h * Math.PI) / 180; stroke(...INK); strokeWeight(h === baseH2 ? 3 : 1.5); line(cx, cy, cx + 160 * Math.cos(r), cy + 160 * Math.sin(r));
    noStroke(); fill(...INK); circle(cx + 122 * Math.cos(r), cy + 122 * Math.sin(r), h === baseH2 ? 16 : 11);
  }
  noStroke(); fill(...INK); textSize(15); textAlign(CENTER, CENTER); text(['', '補色', '三色', '類似色', 'コサイン'][mode2], cx, cy - 10);
  textSize(12); fill(...DIMC); text(mode2 === 4 ? '（色相環は使わない）' : '基準 h = ' + Math.round(baseH2) + '°', cx, cy + 12);
  // ---- 5 色
  for (let k = 0; k < 5; k++) {
    let x = 40 + k * 74, y = 470, c = cols2[k];
    noStroke(); fill(...to255(c.rgb)); rect(x, y, 66, 66, 4);
    fill(...INK); textSize(11); textAlign(LEFT, TOP); text(hexOf(c.rgb), x, y + 72);
    fill(...DIMC); text('L ' + c.lch[0].toFixed(2), x, y + 88); text('C ' + c.lch[1].toFixed(3), x, y + 102); text('h ' + Math.round(c.lch[2]) + '°', x, y + 116);
  }
  // ---- コサイン・パレットの帯（4 のとき）
  if (mode2 === 4) {
    let y = 650; for (let i = 0; i < 360; i++) { noStroke(); fill(...to255(cosPal(i / 360, cosV2.A, cosV2.B, cosV2.C, cosV2.D))); rect(40 + i, y, 1.5, 34); }
    note('t = 0 → 1（右端で左端の色に戻る）', 40, y + 52, DIMC, 12);
    note('A ' + cosV2.A.map((v) => v.toFixed(2)) + '　B ' + cosV2.B.map((v) => v.toFixed(2)), 40, y + 72, DIMC, 12); note('C ' + cosV2.C + '　D ' + cosV2.D.map((v) => v.toFixed(2)), 40, y + 90, DIMC, 12);
  } else note('暗い → 明るいの順。明るい色ほど鮮やかさを控えると上品になる', 40, 660, DIMC, 12);
  // ---- 右：その配色で塗った絵
  let ax = 460, ay = 110, aw = 780, ah = 640;
  noStroke(); fill(...to255(cols2[4].rgb)); rect(ax, ay, aw, ah);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
  for (let s of art2) {
    let c = to255(cols2[s.c].rgb), x = ax + s.x * aw, y = ay + s.y * ah, d = s.s * aw;
    noStroke(); fill(...c);
    if (s.kind === 'band') rect(s.a % 2 ? ax : x - d / 2, s.a % 2 ? y - d * 0.15 : ay, s.a % 2 ? aw : d * 0.3, s.a % 2 ? d * 0.3 : ah);
    else if (s.kind === 'disc') circle(x, y, d);
    else if (s.kind === 'block') rect(x - d / 2, y - d / 2, d, d * 0.7);
    else { stroke(...c); strokeWeight(5); noFill(); line(x, y, x + d * Math.cos(s.a), y + d * Math.sin(s.a)); }
  }
  ctx.restore();
  note('配色の種 ' + seed2 + '　いちばん明るい色を地に、いちばん暗い色を線や小さな形に使う', ax, 776, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let d = Math.hypot(mouseX - 190, mouseY - 290);
  if (d > 90 && d < 160) { baseH2 = ((Math.atan2(mouseY - 290, mouseX - 190) * 180) / Math.PI + 360) % 360; if (mode2 === 4) mode2 = 1; remake(); }
}
function keyPressed() {
  if (key >= '1' && key <= '4') { mode2 = +key; remake(); }
  if (key === RIGHT_ARROW) { baseH2 = (baseH2 + 10) % 360; remake(); }
  if (key === LEFT_ARROW) { baseH2 = (baseH2 + 350) % 360; remake(); }
  if (key === 'n' || key === 'N') { seed2++; remake(); }
  if (key === 's' || key === 'S') saveCanvas('palette', 'png');
  return false;
}

// やってみよう
// 1. 1〜3 を切りかえて、同じ基準の色相で絵の印象がどう変わるかくらべよう。落ち着くのは？ にぎやかなのは？
// 2. ★ CS2 をぜんぶ 0.2 にすると？（画面に出せない色は自動で鮮やかさが減る）
// 3. 4 のコサイン・パレットで N を何回か押し、気に入った A B C D をメモしよう
// 4. ★ LS2 の明るさの差を小さくすると、絵はどう見える？（明るさの差がないと形が見分けにくい）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let compOk = [0, 45, 90, 179.5, 180, 270, 359].every((h) => { let hs = schemeHues(1, h); return near(hs[1], (h + 180) % 360, 1e-9) && near(Math.abs(hs[1] - hs[0]), 180, 1e-9); });
  check('補色の色相 = 基準 + 180°（360 で一周、7 通り）', compOk);
  check('三色は 120° ずつ、類似色は ±30°（0〜360 の中）', [10, 200, 350].every((h) => { let t = schemeHues(2, h), a = schemeHues(3, h); return near((t[1] - t[0] + 360) % 360, 120, 1e-9) && near((t[2] - t[1] + 360) % 360, 120, 1e-9) && a.every((v) => v >= 0 && v < 360) && near((a[2] - a[1] + 360) % 360, 30, 1e-9); }));
  let clipOk = true, maxOk = true, nOut = 0;
  rngPush(902);
  for (let k = 0; k < 300; k++) {
    let want = [rndRange(0.2, 0.95), rndRange(0.05, 0.35), rndRange(0, 360)], got = clipChroma(want), rgb = oklabToRgb(lchToLab(got));
    if (!inGamut(rgb, 1e-9) || !near(got[0], want[0], 1e-12) || !near(got[2], want[2], 1e-12) || got[1] > want[1] + 1e-12) clipOk = false;
    if (got[1] < want[1] - 1e-9) { nOut++; if (inGamut(oklabToRgb(lchToLab([got[0], got[1] + 1e-4, got[2]])), 1e-9)) maxOk = false; }
  }
  rngPop();
  check('画面に出せない色を直すと：L と h はそのまま、C は減るだけ、結果は 0〜1 の中（300 色）', clipOk);
  check('減らした C は「ぎりぎり」：あと 1e-4 増やすと出せなくなる（直した色 ' + nOut + ' 個）', maxOk && nOut > 50);
  let cv = randomCos(77), perOk = true, rngOk = true;
  for (let i = 0; i <= 200; i++) { let t = i / 37 - 2, p = cosPal(t, cv.A, cv.B, cv.C, cv.D), q = cosPal(t + 1, cv.A, cv.B, cv.C, cv.D); if (p.some((v, k) => Math.abs(v - q[k]) > 1e-9)) perOk = false; if (p.some((v) => v < 0 || v > 1)) rngOk = false; }
  check('コサイン・パレットの値は 0〜1 の中（切ったあと）、t を 1 進めると同じ色（C が整数）', perOk && rngOk);
  let hsh = (cs) => cs.map((c) => to255(lchToRgb(c.lch)).join(',')).join('|');
  check('同じ種なら同じ配色、ちがう種ならちがう配色', hsh(harmonyColors(2, 40, 9)) === hsh(harmonyColors(2, 40, 9)) && hsh(harmonyColors(2, 40, 9)) !== hsh(harmonyColors(2, 40, 10)));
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
