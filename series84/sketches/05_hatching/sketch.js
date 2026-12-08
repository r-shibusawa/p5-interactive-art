// ============================================
// 05 線の密度で陰影 ─ 球や地形の明るさを、線（ハッチング）の間隔で表す。平行な線を 1 本ずつ形で切り（球は円との交点を計算）、
// その上を少しずつ進んで「明るさがしきい値より暗いところ」だけを線として残す。しきい値を 4 段にして層を重ねると、暗いほど線が混む。
// 1 方向（線の間に線を足す）・クロスハッチ（向きを変えて重ねる）・等高線に沿った線（高さの等高線を、暗いところほど多く残す）
// 1 1 方向 / 2 クロスハッチ / 3 等高線 / T 球 ⇔ 地形 / クリック・ドラッグ 光の向き / ← → 光を回す / S 画面を保存
// ============================================

const AS5 = 640, AX5 = 40, AY5 = 120;    // 絵の大きさと位置
const TH5 = [0.82, 0.62, 0.42, 0.24];    // ★ 4 つの層のしきい値（明るさがこれより暗いところに線を引く）
const PER5 = 16, CROSS5 = 7;             // ★ 1 方向の線の周期（4 層で 4 px おきになる）、クロスハッチの間隔（px）
const NL5 = 44, GN5 = 161;               // ★ 等高線の本数、明るさを計算しておく格子の細かさ
let scene5 = 0, mode5 = 1, lightA5 = -2.4, lightE5 = 0.75, segs5 = [], buf5 = null, prev5 = null, made5 = '', fieldB5 = null, fieldH5 = null, legend5 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  buf5 = createGraphics(AS5, AS5); buf5.pixelDensity(1); prev5 = createImage(GN5, GN5);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lightDir() { let c = Math.cos(lightE5); return [c * Math.cos(lightA5), c * Math.sin(lightA5), Math.sin(lightE5)]; }
function terrainH(u, v) { return 0.65 * vnoise2(u * 4, v * 4, 51) + 0.35 * vnoise2(u * 9, v * 9, 52); }
function sphereShade(u, v, Lt) {          // 球（中心 0.5, 0.5、半径 0.38）：外は −1、中は 0.08 + 0.92·max(0, 法線・光)
  let nx = (u - 0.5) / 0.38, ny = (v - 0.5) / 0.38, r2 = nx * nx + ny * ny; if (r2 > 1) return -1;
  return clampv(0.08 + 0.92 * Math.max(0, nx * Lt[0] + ny * Lt[1] + Math.sqrt(1 - r2) * Lt[2]), 0, 1);
}
function buildField() {                   // 地形の明るさと高さを格子に計算しておく（線を引くときは補間して読む）
  let Lt = lightDir(), e = 1 / (GN5 - 1); fieldB5 = new Float64Array(GN5 * GN5); fieldH5 = new Float64Array(GN5 * GN5);
  for (let j = 0; j < GN5; j++) for (let i = 0; i < GN5; i++) {
    let u = i * e, v = j * e, k = j * GN5 + i;
    if (scene5 === 0) { let nx = (u - 0.5) / 0.38, ny = (v - 0.5) / 0.38, r2 = nx * nx + ny * ny; fieldH5[k] = r2 < 1 ? Math.sqrt(1 - r2) : 0; fieldB5[k] = sphereShade(u, v, Lt); continue; }
    let h = terrainH(u, v), du = (terrainH(u + e, v) - terrainH(u - e, v)) / (2 * e), dv = (terrainH(u, v + e) - terrainH(u, v - e)) / (2 * e);
    let n = [-0.32 * du, -0.32 * dv, 1], nl = Math.hypot(...n);
    fieldH5[k] = h; fieldB5[k] = clampv(0.1 + 0.9 * Math.max(0, (n[0] * Lt[0] + n[1] * Lt[1] + n[2] * Lt[2]) / nl), 0, 1);
  }
}
function fieldAt(F, u, v) {               // 格子の値を双線形補間
  let x = clampv(u, 0, 1) * (GN5 - 1), y = clampv(v, 0, 1) * (GN5 - 1), i = Math.min(GN5 - 2, Math.floor(x)), j = Math.min(GN5 - 2, Math.floor(y)), fx = x - i, fy = y - j;
  return (1 - fy) * ((1 - fx) * F[j * GN5 + i] + fx * F[j * GN5 + i + 1]) + fy * ((1 - fx) * F[(j + 1) * GN5 + i] + fx * F[(j + 1) * GN5 + i + 1]);
}
function shadeNow(u, v) { return scene5 === 0 ? sphereShade(u, v, lightDir()) : fieldAt(fieldB5, u, v); }
function clipBox(px, py, dx, dy) {        // 直線 p + s·d を 0〜1 の正方形で切る（リャン–バースキー）→ [s0, s1] か null
  let s0 = -Infinity, s1 = Infinity;
  for (let [p, d] of [[px, dx], [py, dy]]) {
    if (Math.abs(d) < 1e-12) { if (p < 0 || p > 1) return null; continue; }
    let a = (0 - p) / d, b = (1 - p) / d; s0 = Math.max(s0, Math.min(a, b)); s1 = Math.min(s1, Math.max(a, b));
  }
  return s0 < s1 ? [s0, s1] : null;
}
function chord(px, py, dx, dy, cx, cy, R) { let ox = px - cx, oy = py - cy, b = ox * dx + oy * dy, c = ox * ox + oy * oy - R * R, D = b * b - c; return D <= 0 ? null : [-b - Math.sqrt(D), -b + Math.sqrt(D)]; }   // 円との交点（d は長さ 1）
function hatchSegs(shade, layers, circ) { // layers = [{ang, sp, off, th}]（長さは 0〜1 の単位）。暗いところ（shade < th）だけを線分で返す
  let out = [], ds = 1.5 / AS5;
  for (let ly of layers) {
    let dx = Math.cos(ly.ang), dy = Math.sin(ly.ang), nx = -dy, ny = dx;
    for (let o = -0.75 + ly.off; o <= 0.75; o += ly.sp) {
      let px = 0.5 + o * nx, py = 0.5 + o * ny, r = clipBox(px, py, dx, dy); if (!r) continue;
      if (circ) { let c = chord(px, py, dx, dy, circ[0], circ[1], circ[2]); if (!c) continue; r = [Math.max(r[0], c[0]), Math.min(r[1], c[1])]; if (r[0] >= r[1]) continue; }
      let start = null;
      for (let s = r[0]; ; s += ds) {
        let last = s >= r[1]; if (last) s = r[1];
        let u = px + s * dx, v = py + s * dy, b = shade(u, v), on = b >= 0 && b < ly.th;
        if (on && start === null) start = s;
        if ((!on || last) && start !== null) { let e = on ? s : s - ds; if (e > start) out.push([px + start * dx, py + start * dy, px + e * dx, py + e * dy]); start = null; }
        if (last) break;
      }
    }
  }
  return out;
}
function layersFor(mode) {
  if (mode === 1) return TH5.map((t, k) => ({ ang: Math.PI / 4, sp: PER5 / AS5, off: (k * PER5) / 4 / AS5, th: t }));
  return TH5.map((t, k) => ({ ang: [Math.PI / 4, -Math.PI / 4, 0, Math.PI / 2][k], sp: CROSS5 / AS5, off: 0, th: t }));
}
function contourSegs(H, shade) {          // マーチング・スクエア：高さ H の等高線。等高線 i は、4 の倍数 → 明るさ < 0.82、2 の倍数 → < 0.62、ほか → < 0.42 のところだけ
  let out = [], e = 1 / (GN5 - 1);
  for (let j = 0; j < GN5 - 1; j++) for (let i = 0; i < GN5 - 1; i++) {
    let a = H[j * GN5 + i], b = H[j * GN5 + i + 1], c = H[(j + 1) * GN5 + i + 1], d = H[(j + 1) * GN5 + i], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
    for (let l = Math.ceil(lo * NL5); l <= Math.floor(hi * NL5); l++) {
      let z = l / NL5; if (z <= 0 || z >= 1) continue;
      let pts = [], ed = [[a, b, 0, 0, 1, 0], [b, c, 1, 0, 1, 1], [d, c, 0, 1, 1, 1], [a, d, 0, 0, 0, 1]];
      for (let [p, q, x0, y0, x1, y1] of ed) if ((p < z) !== (q < z)) { let t = (z - p) / (q - p); pts.push([(i + x0 + (x1 - x0) * t) * e, (j + y0 + (y1 - y0) * t) * e]); }
      for (let k = 0; k + 1 < pts.length; k += 2) {
        let mu = (pts[k][0] + pts[k + 1][0]) / 2, mv = (pts[k][1] + pts[k + 1][1]) / 2, s = shade(mu, mv), th = l % 4 === 0 ? TH5[0] : l % 2 === 0 ? TH5[1] : TH5[2];
        if (s >= 0 && s < th) out.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
      }
    }
  }
  return out;
}
function rebuild5() {
  let k5 = [scene5, mode5, lightA5.toFixed(3), lightE5.toFixed(3)].join(); if (k5 === made5) return; made5 = k5;
  buildField();
  segs5 = mode5 === 3 ? contourSegs(fieldH5, shadeNow) : hatchSegs(shadeNow, layersFor(mode5), scene5 === 0 ? [0.5, 0.5, 0.38] : null);
  buf5.background(...PAPER); buf5.stroke(...INK); buf5.strokeWeight(1.1);
  for (let s of segs5) buf5.line(s[0] * AS5, s[1] * AS5, s[2] * AS5, s[3] * AS5);
  if (scene5 === 0) { buf5.noFill(); buf5.stroke(...INK); buf5.strokeWeight(1.4); buf5.circle(AS5 / 2, AS5 / 2, 0.76 * AS5); }
  prev5.loadPixels();
  for (let q = 0; q < GN5 * GN5; q++) { let b = fieldB5[q] < 0 ? 1 : fieldB5[q], g = scene5 === 0 && fieldH5[q] === 0 ? 249 : b * 255; prev5.pixels[4 * q] = g; prev5.pixels[4 * q + 1] = g; prev5.pixels[4 * q + 2] = g; prev5.pixels[4 * q + 3] = 255; }
  prev5.updatePixels();
}

function draw() {
  paperBoard();
  hudTitle('線の密度で陰影：暗いところほど線を混ませる（ハッチング）', '1 1 方向　2 クロスハッチ　3 等高線に沿った線　T 球 ⇔ 地形　クリック・ドラッグ 光の向き　← → 光を回す　S 画面を保存');
  if (mouseIsPressed && mouseX > AX5 && mouseX < AX5 + AS5 && mouseY > AY5 && mouseY < AY5 + AS5) {
    let dx = (mouseX - AX5) / AS5 - 0.5, dy = (mouseY - AY5) / AS5 - 0.5; lightA5 = Math.atan2(dy, dx); lightE5 = clampv(1.45 - 3.2 * Math.hypot(dx, dy), 0.15, 1.45);
  }
  rebuild5();
  image(buf5, AX5, AY5); stroke(...LINEC); noFill(); rect(AX5, AY5, AS5, AS5);
  let L = lightDir(), lx = AX5 + AS5 / 2 + L[0] * 300, ly = AY5 + AS5 / 2 + L[1] * 300; noStroke(); fill(...OCHRE); circle(lx, ly, 18);
  // ---- 右：元の明るさと、しきい値の段
  let rx = 720; image(prev5, rx, AY5, 240, 240); stroke(...LINEC); noFill(); rect(rx, AY5, 240, 240);
  note('元の明るさ（これを線に置きかえる）', rx, AY5 + 262, INK, 14);
  note('しきい値の段：明るさがこれより暗いと線を足す', rx, AY5 + 300, INK, 14);
  let tones = [0.9, 0.7, 0.5, 0.3, 0.12];
  tones.forEach((t, k) => {
    let x = rx + k * 100, y = AY5 + 316, sz = 84; noStroke(); fill(t * 255); rect(x, y, sz, 26);
    let lk = mode5 + ':' + t; if (!legend5[lk]) legend5[lk] = mode5 === 3 ? [] : hatchSegs(() => t, layersFor(mode5), null).filter((q) => Math.min(q[0], q[2]) < 0.45 && Math.min(q[1], q[3]) < 0.45);   // 見本は一度だけ計算
    let ss = legend5[lk];
    stroke(...LINEC); fill(...PAPER); rect(x, y + 32, sz, sz); stroke(...INK); strokeWeight(1);
    let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y + 32, sz, sz); c.clip();
    for (let s of ss) line(x + s[0] * AS5 * 0.3, y + 32 + s[1] * AS5 * 0.3, x + s[2] * AS5 * 0.3, y + 32 + s[3] * AS5 * 0.3);
    if (mode5 === 3) for (let k2 = 0; k2 < 12; k2++) if (k2 % 4 === 0 ? t < TH5[0] : k2 % 2 === 0 ? t < TH5[1] : t < TH5[2]) line(x, y + 36 + k2 * 7, x + sz, y + 36 + k2 * 7);
    c.restore(); note('明るさ ' + t, x, y + 136, DIMC, 12);
  });
  let total = sumOf(segs5.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1]))) * AS5;
  panelBox(rx, AY5 + 480, 510, 150);
  note(['', '1 方向：線と線のあいだに線を足していく', 'クロスハッチ：層ごとに線の向きを変える', '等高線：暗いほど多くの等高線を残す'][mode5], rx + 16, AY5 + 510, INK, 15);
  note('線分 ' + segs5.length + ' 本、総延長 ' + Math.round(total) + ' px', rx + 16, AY5 + 540, INK, 14);
  note((scene5 === 0 ? '球' : '地形') + '　黄色い点 = 光の来る向き（高さ ' + fmtN(lightE5, 2) + ' rad）', rx + 16, AY5 + 568, DIMC, 13);
  note('黒で塗らず、紙の白と線だけで明るさを表す', rx + 16, AY5 + 596, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') mode5 = +key;
  if (key === 't' || key === 'T') scene5 = 1 - scene5;
  if (key === RIGHT_ARROW) lightA5 += Math.PI / 12;
  if (key === LEFT_ARROW) lightA5 -= Math.PI / 12;
  if (key === 's' || key === 'S') saveCanvas('hatching', 'png');
  return false;
}

// やってみよう
// 1. 1・2・3 を切りかえて、同じ球がどう見えるかくらべよう。いちばん「彫刻っぽい」のはどれ？
// 2. 光を真上（球のまん中をクリック）にすると、どこがいちばん暗くなる？
// 3. ★ TH5 の 4 つのしきい値を全部 0.1 ずつ上げると？（全体が暗く、線が多くなる）
// 4. T で地形にして、等高線モードで地図のような絵を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(505); let chOk = true, nCh = 0;
  for (let k = 0; k < 300; k++) {
    let a = rnd() * Math.PI, dx = Math.cos(a), dy = Math.sin(a), px = rnd(), py = rnd(), c = chord(px, py, dx, dy, 0.5, 0.5, 0.38); if (!c) continue; nCh++;
    for (let s of c) if (!near(Math.hypot(px + s * dx - 0.5, py + s * dy - 0.5), 0.38, 1e-12)) chOk = false;
    let m = (c[0] + c[1]) / 2; if (Math.hypot(px + m * dx - 0.5, py + m * dy - 0.5) >= 0.38) chOk = false;
  }
  rngPop();
  check('円との交点はちょうど円の上、2 点のまん中は円の中（' + nCh + ' 本）', chOk && nCh > 100);
  let Lt = [0.5, -0.5, Math.SQRT1_2], ss = hatchSegs((u, v) => sphereShade(u, v, Lt), layersFor(2), [0.5, 0.5, 0.38]);
  check('球のハッチの線分は、どれも円の中（' + ss.length + ' 本）', ss.length > 100 && ss.every((s) => Math.hypot(s[0] - 0.5, s[1] - 0.5) <= 0.38 + 1e-9 && Math.hypot(s[2] - 0.5, s[3] - 0.5) <= 0.38 + 1e-9));
  let len = (t, m) => sumOf(hatchSegs(() => t, layersFor(m), null).map((s) => Math.hypot(s[2] - s[0], s[3] - s[1])));
  let ok1 = true; for (let m of [1, 2]) { let v = [0.9, 0.7, 0.5, 0.3, 0.1].map((t) => len(t, m)); for (let i = 1; i < v.length; i++) if (!(v[i] > v[i - 1] * 1.3)) ok1 = false; if (v[0] !== 0) ok1 = false; }
  check('一様な明るさの面：暗いほど線の総延長が長い（1 段ごとに 1.3 倍以上、明るさ 0.9 では 0）', ok1);
  let bOk = true; for (let k = 0; k < 400; k++) { let b = sphereShade((k % 20) / 19, Math.floor(k / 20) / 19, Lt); if (b !== -1 && (b < 0 || b > 1)) bOk = false; }
  check('明るさはいつも 0〜1（外は −1）', bOk);
  let H = new Float64Array(GN5 * GN5); for (let j = 0; j < GN5; j++) for (let i = 0; i < GN5; i++) { let nx = (i / (GN5 - 1) - 0.5) / 0.38, ny = (j / (GN5 - 1) - 0.5) / 0.38, r2 = nx * nx + ny * ny; H[j * GN5 + i] = r2 < 1 ? Math.sqrt(1 - r2) : 0; }
  let cs = contourSegs(H, () => 0), cOk = true, nC = 0;
  for (let s of cs) for (let p of [[s[0], s[1]], [s[2], s[3]]]) { let r = Math.hypot(p[0] - 0.5, p[1] - 0.5) / 0.38, z = Math.sqrt(Math.max(0, 1 - r * r)), lv = Math.round(z * NL5) / NL5; if (z > 0.3) { nC++; if (Math.abs(z - lv) > 0.02) cOk = false; } }
  check('球の等高線の点の高さ √(1 − r²) は、等高線の高さ l / ' + NL5 + ' と 0.02 以内（高さ 0.3 以上の ' + nC + ' 点）', cOk && nC > 1000);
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
// ---- 自作のなめらかなノイズ（値ノイズ）。格子点ごとに種つきの値を決め、あいだを 3t² − 2t³ でなめらかにつなぐ。値は 0〜1
function hash01(i, s) {                // 整数 i と種 s → 0〜1（同じ入力なら必ず同じ値）
  let t = (Math.imul(i | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x7feb352d); t = Math.imul(t ^ (t >>> 15), 0x846ca68b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
function vnoise1(x, s) { let i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (1 - u) * hash01(i, s) + u * hash01(i + 1, s); }
function vnoise2(x, y, s) {
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  let h = (a, b) => hash01(a ^ Math.imul(b, 0x27d4eb2d), s);
  return (1 - v) * ((1 - u) * h(i, j) + u * h(i + 1, j)) + v * ((1 - u) * h(i, j + 1) + u * h(i + 1, j + 1));
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
