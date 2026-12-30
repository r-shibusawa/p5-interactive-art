// ============================================
// 15 カメラから配色を取り出す 📷 ─ カメラの画像を 64 × 48 に小さくし、各画素の色を OKLab（人の目の感じ方にそろえた色空間）にして、
// k-means（近い色どうしを 5 つのグループに分け、各グループの平均の色を代表にする、をくり返す）で 5 色の配色を作る。
// その配色で、種から生成した絵を塗る。カメラが使えないときは、プログラムで描いた静物の画像を使う（k-means そのものはシリーズ 61 へ）
// C カメラ ⇔ 自作の画像 / スペース 画像を止める ⇔ 動かす / K 色の数 / N 新しい絵 / S 画面を保存
// ============================================

const GW15 = 64, GH15 = 48;              // ★ 小さくした画像の大きさ
const KS15 = [3, 5, 7];                  // ★ 色の数の候補
const ITERS15 = 2;                       // ★ 1 コマに進める k-means の回数
let cap15 = null, useCam15 = true, frozen15 = false, kI15 = 1, seed15 = 15, px15 = [], km15 = null, view15 = null, t15 = 0, still15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  camOpen();
  view15 = createImage(GW15, GH15); still15 = stillLife(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function stillLife(t) {                   // 自作の画像：壁と机のグラデーション、果物のような丸、花びんのような四角（sRGB 0〜1 の配列）
  let out = [];
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) {
    let u = x / GW15, v = y / GH15, c = v < 0.62 ? [0.82 - 0.2 * v, 0.76 - 0.15 * v, 0.62] : [0.45 + 0.1 * u, 0.3, 0.2];
    if (Math.hypot(u - 0.3 - 0.03 * Math.sin(t), (v - 0.62) * 1.33) < 0.12) c = [0.85, 0.35 + 0.2 * v, 0.15];
    if (Math.hypot(u - 0.48, (v - 0.66) * 1.33) < 0.08) c = [0.55, 0.7, 0.2];
    if (u > 0.62 && u < 0.78 && v > 0.25 && v < 0.66) c = [0.15, 0.35 + 0.3 * (u - 0.62), 0.55];
    out.push(c);
  }
  return out;
}
function grabCam() {                      // カメラ → 64 × 48 の sRGB（0〜1）。本当に映像が来ているときだけ
  if (!cap15 || !(cap15.width > 0)) return null; let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W), out = [];
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / GH15)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / GW15))) * 4; out.push([cap15.pixels[q] / 255, cap15.pixels[q + 1] / 255, cap15.pixels[q + 2] / 255]); }
  return out;
}
function kmInit(pts, k, sd) {             // k-means++：1 つ目はランダム、次からは「今の中心から遠い点ほど選ばれやすく」
  rngPush(sd); let cs = [pts[rndInt(pts.length)].slice()];
  while (cs.length < k) {
    let d = pts.map((p) => Math.min(...cs.map((c) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2))), s = sumOf(d), r = rnd() * s, i = 0;
    if (!(s > 0)) { cs.push(pts[rndInt(pts.length)].slice()); continue; }
    while (i < pts.length - 1 && r > d[i]) { r -= d[i]; i++; }
    cs.push(pts[i].slice());
  }
  rngPop(); return { cs, lab: new Int32Array(pts.length), sse: [], done: false };
}
function kmStep(pts, km) {                // 1 回：いちばん近い中心のグループに入れる → 各グループの平均を新しい中心に。空のグループは、いちばん遠い点へ
  let k = km.cs.length, sum = km.cs.map(() => [0, 0, 0]), cnt = new Array(k).fill(0), sse = 0, far = 0, farD = -1;
  for (let i = 0; i < pts.length; i++) {
    let p = pts[i], b = 0, bd = Infinity;
    for (let j = 0; j < k; j++) { let c = km.cs[j], d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = j; } }
    km.lab[i] = b; cnt[b]++; sum[b][0] += p[0]; sum[b][1] += p[1]; sum[b][2] += p[2]; sse += bd; if (bd > farD) { farD = bd; far = i; }
  }
  let moved = 0;
  for (let j = 0; j < k; j++) { let nc = cnt[j] ? sum[j].map((v) => v / cnt[j]) : pts[far].slice(); moved = Math.max(moved, Math.hypot(nc[0] - km.cs[j][0], nc[1] - km.cs[j][1], nc[2] - km.cs[j][2])); km.cs[j] = nc; }
  km.sse.push(sse); if (moved < 1e-7) km.done = true; return sse;
}
function sseOf(pts, cs) { let s = 0; for (let p of pts) s += Math.min(...cs.map((c) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)); return s; }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  paperBoard();
  hudTitle('カメラから配色を取り出す 📷：OKLab で k-means して ' + KS15[kI15] + ' 色に', 'C カメラ ⇔ 自作の画像　スペース 画像を止める ⇔ 動かす　K 色の数　N 新しい絵　S 画面を保存　（カメラがないときは自作の画像）');
  let src = null, camOk = false;
  if (!frozen15 || !px15.length) {
    src = useCam15 ? grabCam() : null; camOk = !!src; if (!src) { t15 += 0.02; src = stillLife(t15); }
    if (frameCount % 30 === 1 || !km15) { px15 = src; let labs = px15.map(rgbToOklab); km15 = kmInit(labs, KS15[kI15], seed15 + frameCount); km15.pts = labs; }   // 0.5 秒ごとに新しい画像で最初から
  }
  for (let r = 0; r < ITERS15 && km15 && !km15.done; r++) kmStep(km15.pts, km15);
  // ---- 左上：小さくした画像
  view15.loadPixels(); px15.forEach((c, i) => view15.pixels.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], 4 * i)); view15.updatePixels();
  noSmooth(); image(view15, 30, 110, 384, 288); smooth(); stroke(...LINEC); noFill(); rect(30, 110, 384, 288);
  note((camOk ? 'カメラ' : useCam15 ? '自作の画像（カメラが使えない）' : '自作の画像') + '　64 × 48 画素' + (frozen15 ? '　止めている' : ''), 30, 418, INK, 13);
  // ---- 左下：a-b 平面に画素をちらし、中心を大きな丸で
  let g = { x: 30, y: 450, w: 384, h: 280 }, sx = (a) => g.x + g.w / 2 + a * 450, sy = (b) => g.y + g.h / 2 - b * 450;
  noStroke(); fill(...PANEL); rect(g.x, g.y, g.w, g.h); stroke(...LINEC); line(g.x, g.y + g.h / 2, g.x + g.w, g.y + g.h / 2); line(g.x + g.w / 2, g.y, g.x + g.w / 2, g.y + g.h);
  noStroke(); for (let i = 0; i < km15.pts.length; i += 3) { let p = km15.pts[i]; fill(...to255(px15[i])); circle(clampv(sx(p[1]), g.x, g.x + g.w), clampv(sy(p[2]), g.y, g.y + g.h), 4); }
  let order = km15.cs.map((c, j) => j).sort((p, q) => km15.cs[p][0] - km15.cs[q][0]), pal = order.map((j) => oklabToRgb(km15.cs[j]).map((v) => clampv(v, 0, 1)));
  order.forEach((j, k) => { let c = km15.cs[j]; stroke(...INK); strokeWeight(2); fill(...to255(pal[k])); circle(clampv(sx(c[1]), g.x, g.x + g.w), clampv(sy(c[2]), g.y, g.y + g.h), 22); });
  note('横 = a（緑 ↔ 赤）、縦 = b（青 ↔ 黄）。大きな丸 = グループの中心', g.x, g.y + g.h + 20, DIMC, 12);
  // ---- まん中：配色
  let px = 440; note('配色（暗 → 明）', px, 128, INK, 14);
  let cnt = km15.cs.map(() => 0); for (let v of km15.lab) cnt[v]++;
  order.forEach((j, k) => { let y = 140 + k * 70; noStroke(); fill(...to255(pal[k])); rect(px, y, 90, 60, 4); note(hexOf(pal[k]), px + 100, y + 24, INK, 13); note(((100 * cnt[j]) / km15.pts.length).toFixed(0) + '%', px + 100, y + 44, DIMC, 12); });
  note('k-means ' + km15.sse.length + ' 回' + (km15.done ? '（止まった）' : '…'), px, 680, DIMC, 13);
  note('ずれの合計 ' + (km15.sse.length ? km15.sse[km15.sse.length - 1].toFixed(3) : '-'), px, 700, DIMC, 13);
  // ---- 右：その配色で塗った絵（種から）
  let ax = 640, ay = 110, aw = 600, ah = 620; seedRng(seed15 * 991);
  noStroke(); fill(...to255(pal[pal.length - 1])); rect(ax, ay, aw, ah);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
  for (let k = 0; k < 26; k++) {
    let c = pal[rndInt(pal.length - 1)], x = ax + rnd() * aw, y = ay + rnd() * ah, s = rndRange(30, 220), kind = rndInt(3);
    noStroke(); fill(...to255(c));
    if (kind === 0) circle(x, y, s); else if (kind === 1) rect(x - s / 2, y - s / 6, s, s / 3); else { arc(x, y, s, s, 0, Math.PI, PIE); }
  }
  ctx.restore();
  note('同じ絵（種 ' + seed15 + '）を、カメラの配色で塗る。カメラの前に色のある物を置いてみよう', ax, ay + ah + 24, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') { useCam15 = !useCam15; km15 = null; px15 = []; }
  if (key === ' ') frozen15 = !frozen15;
  if (key === 'k' || key === 'K') { kI15 = (kI15 + 1) % KS15.length; km15 = null; px15 = []; }
  if (key === 'n' || key === 'N') seed15++;
  if (key === 's' || key === 'S') saveCanvas('webcam_palette', 'png');
  return false;
}

// やってみよう
// 1. 服や本をカメラの前に置いて、配色がどう変わるか見よう。スペースで止めて保存
// 2. K で色の数を 3・5・7 に変えると、絵の印象はどう変わる？
// 3. ★ GW15・GH15 を小さくすると速くなるが、細かい色は消える。どのくらいまで小さくできる？
// 4. RGB のまま k-means したら、配色はどう変わるだろう？（rgbToOklab を外してみよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0; for (let c of stillLife(0)) { let d = oklabToRgb(rgbToOklab(c)); worst = Math.max(worst, ...d.map((v, k) => Math.abs(v - c[k]))); }
  check('自作の画像の全画素：sRGB → OKLab → sRGB の往復 < 1e-6', worst < 1e-6);
  let centers = [[0.3, 0.1, 0.05], [0.5, -0.1, 0.08], [0.7, 0.02, -0.12], [0.85, 0.05, 0.1], [0.45, -0.05, -0.08]], pts = [];
  rngPush(1515); for (let c of centers) for (let k = 0; k < 120; k++) pts.push([c[0] + (rnd() - 0.5) * 0.02, c[1] + (rnd() - 0.5) * 0.02, c[2] + (rnd() - 0.5) * 0.02]); rngPop();
  let km = kmInit(pts, 5, 3), mono = true, last = Infinity;
  for (let it = 0; it < 40 && !km.done; it++) { kmStep(pts, km); let s = sseOf(pts, km.cs); if (s > last + 1e-12) mono = false; last = s; }
  check('k-means のずれの合計（最初から数え直す）は、くり返すたびに増えない', mono && km.sse.length >= 2);
  check('はっきり分かれた 5 つのかたまりなら、中心をほぼ正しく見つける（0.01 以内）', centers.every((c) => km.cs.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 0.01)));
  let cnt = [0, 0, 0, 0, 0]; for (let v of km.lab) cnt[v]++;
  check('どのグループも空ではない（120 個ずつ）', cnt.every((v) => v === 120));
  let h1 = kmInit(pts, 5, 9).cs.map((c) => c.map((v) => Math.round(v * 1e6)).join()).join('|'), h2 = kmInit(pts, 5, 9).cs.map((c) => c.map((v) => Math.round(v * 1e6)).join()).join('|');
  check('同じ種なら同じ最初の中心（k-means++）', h1 === h2);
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
