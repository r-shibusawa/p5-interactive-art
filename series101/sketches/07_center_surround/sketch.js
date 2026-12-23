// ============================================
// 07 中心と周辺 ─ 網膜の出力細胞（神経節細胞）は、小さな範囲（受容野）だけを見ている。
// 「中心が明るく、周りが暗い」ときに強く応えるのがオン中心型。逆がオフ中心型。
// モデル：ガウスの差（DoG）= 中心のせまいガウス − 周辺の広いガウス。画像の全部の場所でこの計算をすると、輪郭が残る。
// マウス 1 つの細胞の受容野を動かす　1〜3 画像　↑↓ 受容野の大きさ　B 周辺の強さ　V 表示（差／オン／オフ）　S 画像を保存
// （ヘルマン格子などの錯視は series48。このフィルタは、それを説明しようとする昔からの考え方の 1 つ）
// ============================================

const W7 = 180, H7 = 120;                // 画像の大きさ（計算はこの解像度）
const RATIO7 = 2;                        // ★ 周辺のガウスの広さ ÷ 中心の広さ
const PICS7 = ['図形', 'ヘルマン格子', '細い線から太い線まで'];
let pic7 = 0, sigC7 = 1.6, bal7 = 1, view7 = 0, src7 = null, out7 = null, pimS = null, pimO = null, dirty7 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  pimS = createImage(W7, H7); pimO = createImage(W7, H7);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makePic(kind) {                 // 画像も式で作る（明るさ 0〜1）
  let d = new Float64Array(W7 * H7);
  for (let y = 0; y < H7; y++) for (let x = 0; x < W7; x++) {
    let v = 0.25 + (0.25 * x) / W7;      // 背景：左が暗く右が明るい、ゆるやかな坂
    if (kind === 0) {
      if (Math.hypot(x - 45, y - 42) < 24) v = 0.8;
      if (x > 95 && x < 150 && y > 18 && y < 62) v = 0.12;
      if (x > 112 && x < 134 && y > 30 && y < 50) v = 0.75;
      if (y > 80 && y < 106 && x > 20 && x < 160 && (x + y) % 28 < 14) v = 0.65;
    } else if (kind === 1) v = x % 30 < 7 || y % 30 < 7 ? 0.9 : 0.1;
    else v = 0.5 + 0.38 * Math.sin(2 * Math.PI * 9 * Math.log(1 + x / 27)) * (1 - (0.85 * y) / H7);   // 縞の 1 周期は 3 → 23 点、下ほどうすい
    d[y * W7 + x] = v;
  }
  return { w: W7, h: H7, d };
}
function dogImg(im, sc, k) {             // 中心のぼかし − k × 周辺のぼかし
  let c = blurImg(im, sc), s = blurImg(im, sc * RATIO7); return { w: im.w, h: im.h, d: c.d.map((v, i) => v - k * s.d[i]) };
}
function dogProfile(x, sc) { let ss = sc * RATIO7; return Math.exp((-x * x) / (2 * sc * sc)) / (sc * Math.sqrt(2 * Math.PI)) - Math.exp((-x * x) / (2 * ss * ss)) / (ss * Math.sqrt(2 * Math.PI)); }
function edgePeakPos(sc) { let r2 = RATIO7 * RATIO7; return sc * Math.sqrt((2 * Math.log(RATIO7) * r2) / (r2 - 1)); }   // 段差への応答が最大になる位置（境目からの距離）

function draw() {
  tankBg();
  hudTitle('中心と周辺：ガウスの差で、輪郭が残る', 'マウス 1 つの細胞の受容野　1〜3 画像（' + PICS7[pic7] + '）　↑↓ 受容野の大きさ　B 周辺の強さ　V 表示（' + ['差', 'オン中心', 'オフ中心'][view7] + '）　S 画像を保存');
  if (dirty7) {
    src7 = makePic(pic7); out7 = dogImg(src7, sigC7, bal7); paintInto(pimS, src7, grayOf);
    paintInto(pimO, out7, view7 === 0 ? (v) => signColor(v * 6) : view7 === 1 ? (v) => { let t = clampv(v * 6, 0, 1); return [20 + 235 * t, 34 + 106 * t, 40 + 70 * t]; } : (v) => { let t = clampv(-v * 6, 0, 1); return [14 + 56 * t, 34 + 156 * t, 40 + 175 * t]; });
    dirty7 = false;
  }
  let sc = Math.min((width - 170) / 2 / W7, 3.1), x1 = 60, x2 = x1 + W7 * sc + 40, y0 = 118;
  drawingContext.imageSmoothingEnabled = false; image(pimS, x1, y0, W7 * sc, H7 * sc); image(pimO, x2, y0, W7 * sc, H7 * sc);
  note('網膜にうつった画像（' + W7 + ' × ' + H7 + ' 点）', x1, y0 - 8, INK, 14);
  note(['細胞の応答（サンゴ色 = 中心が明るい、青緑 = 中心が暗い）', 'オン中心型の細胞の発火', 'オフ中心型の細胞の発火'][view7], x2, y0 - 8, INK, 14);
  let mx = 66, my = 42;
  if (mouseX > 0 || mouseY > 0) { let bx = mouseX > x2 - 20 ? x2 : x1; mx = Math.floor(clampv((mouseX - bx) / sc, 0, W7 - 1)); my = Math.floor(clampv((mouseY - y0) / sc, 0, H7 - 1)); }
  let r = out7.d[my * W7 + mx];
  for (let bx of [x1, x2]) {
    stroke(LINEC[0], LINEC[1], LINEC[2]); strokeWeight(1); line(bx, y0 + (my + 0.5) * sc, bx + W7 * sc, y0 + (my + 0.5) * sc);
    noFill(); stroke(...CORAL); strokeWeight(2); ellipse(bx + (mx + 0.5) * sc, y0 + (my + 0.5) * sc, 3 * sigC7 * sc, 3 * sigC7 * sc); stroke(...TEAL); ellipse(bx + (mx + 0.5) * sc, y0 + (my + 0.5) * sc, 7 * sigC7 * sc, 7 * sigC7 * sc);
  }
  // ---- 下：マウスの高さの 1 行
  let yg = y0 + H7 * sc + 44, g = { x: x1, y: yg, w: W7 * sc, h: Math.max(110, height - yg - 80), x0: 0, x1: W7 - 1, y0: -0.35, y1: 1 };
  plotAxes(g, '横の位置 [点]', 'マウスの高さの 1 行（金 = 明るさ、サンゴ = 応答）', [0, 60, 120], [0, 0.5, 1]);
  stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  drawCurve(g, src7.d.slice(my * W7, (my + 1) * W7), GOLD, 2); drawCurve(g, out7.d.slice(my * W7, (my + 1) * W7), CORAL, 2.5);
  noStroke(); fill(...INK); ellipse(gX(g, mx), gY(g, r), 9, 9);
  // ---- 右下：受容野の断面と、細胞の応答
  let gp = { x: x2, y: yg, w: 230, h: g.h, x0: -12, x1: 12, y0: -0.06, y1: 0.26 }, xs = [], ps = [];
  for (let x = -12; x <= 12.001; x += 0.2) { xs.push(x); let s2 = sigC7 * RATIO7; ps.push(Math.exp((-x * x) / (2 * sigC7 * sigC7)) / (sigC7 * 2.5066) - (bal7 * Math.exp((-x * x) / (2 * s2 * s2))) / (s2 * 2.5066)); }
  gp.y1 = Math.max(0.1, ps[60] * 1.1); gp.y0 = -0.35 * gp.y1;
  plotAxes(gp, '中心からの距離 [点]', '受容野の断面（ガウスの差）', [-10, 0, 10], [0]); drawCurve(gp, ps, CORAL, 2.5, xs); stroke(...LINEC); line(gp.x, gY(gp, 0), gp.x + gp.w, gY(gp, 0));
  let tx = gp.x + gp.w + 30, on = Math.max(0, r) * 400, off = Math.max(0, -r) * 400;
  note('この場所の応答 ' + fmtN(r, 3), tx, yg + 14, INK, 15);
  note('オン中心型 ' + fmtN(on, 0) + ' 回/秒', tx, yg + 40, CORAL, 14); noStroke(); fill(...CORAL); rect(tx, yg + 47, Math.min(200, on), 8);
  note('オフ中心型 ' + fmtN(off, 0) + ' 回/秒', tx, yg + 76, TEAL, 14); fill(...TEAL); rect(tx, yg + 83, Math.min(200, off), 8);
  note('中心 σ = ' + fmtN(sigC7, 1) + '、周辺 ' + fmtN(sigC7 * RATIO7, 1) + ' 点', tx, yg + 116, INK, 13);
  note('周辺の強さ ' + fmtN(bal7, 1) + (bal7 === 1 ? '（つり合い：一様なら 0）' : ''), tx, yg + 136, INK, 13);
  note('境目の真上は 0。両わき ' + fmtN(edgePeakPos(sigC7), 1) + ' 点で', tx, yg + 160, DIMC, 13); note('いちばん強く応える', tx, yg + 178, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') pic7 = +key - 1;
  if (key === UP_ARROW) sigC7 = Math.min(5, Math.round(sigC7 * 10 + 4) / 10);
  if (key === DOWN_ARROW) sigC7 = Math.max(0.8, Math.round(sigC7 * 10 - 4) / 10);
  if (key === 'b' || key === 'B') bal7 = bal7 === 1 ? 0.8 : bal7 === 0.8 ? 0 : 1;
  if (key === 'v' || key === 'V') view7 = (view7 + 1) % 3;
  if (key === 's' || key === 'S') { saveCanvas('center_surround', 'png'); return false; }
  dirty7 = true; return false;
}

// やってみよう
// 1. 背景は、左が暗く右が明るい坂になっている。応答の画像ではどう見える？ なぜ？
// 2. ↑ で受容野を大きくすると、小さい四角の輪郭はどうなる？ 太い線だけが残るのはどの画像？
// 3. B で周辺を 0 にすると、ただのぼけた画像になる。周辺を引くことの意味は？
// 4. ★ RATIO7 を 1.2 や 5 にすると、輪郭の太さはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sum = 0, k1 = gaussK(2), k2 = gaussK(4); sum = sumOf(k1) - sumOf(k2);
  let inv = 0; for (let x = -60; x <= 60; x += 0.05) inv += dogProfile(x, 2) * 0.05;
  check('つり合ったガウスの差は、合計が 0', near(sum, 0, 1e-12) && near(inv, 0, 1e-9));
  let un = { w: 40, h: 30, d: new Float64Array(1200).fill(0.7) };
  check('一様な画像への応答は、どこでも 0', dogImg(un, 2, 1).d.every((v) => near(v, 0, 1e-12)));
  let ed = { w: 80, h: 5, d: new Float64Array(400) }; for (let y = 0; y < 5; y++) for (let x = 0; x < 80; x++) ed.d[y * 80 + x] = x < 40 ? 0.2 : 0.8;
  let r = Array.from(dogImg(ed, 3, 1).d.slice(160, 240)), iM = argMax(r), im = argMax(r.map((v) => -v)), pp = edgePeakPos(3);
  check('段差への応答は、境目の両わき ' + fmtN(pp, 1) + ' 点で最大（明るい側が +、暗い側が −）', Math.abs(iM - (39.5 + pp)) <= 0.8 && Math.abs(im - (39.5 - pp)) <= 0.8 && r[iM] > 0.05);
  check('境目の真上では + と − が打ち消し合い、遠くでは 0', near(r[39] + r[40], 0, 1e-9) && Math.abs(r[2]) < 1e-3 && Math.abs(r[77]) < 1e-3 && near(r[iM], -r[im], 1e-9));
  let ram = { w: 80, h: 5, d: new Float64Array(400) }; for (let y = 0; y < 5; y++) for (let x = 0; x < 80; x++) ram.d[y * 80 + x] = x / 100;
  check('ゆるやかな坂にも応えない（まん中あたりで 0）', Math.abs(dogImg(ram, 2, 1).d[2 * 80 + 40]) < 1e-9);
  let spot = (rad) => { let q = { w: 61, h: 61, d: new Float64Array(3721) }; for (let y = 0; y < 61; y++) for (let x = 0; x < 61; x++) if (Math.hypot(x - 30, y - 30) <= rad) q.d[y * 61 + x] = 1; return dogImg(q, 3, 1).d[30 * 61 + 30]; };
  let s1 = spot(1), s5 = spot(5), s20 = spot(20);
  check('明るい円の大きさには「ちょうどよい」大きさがある（半径 1：' + fmtN(s1, 2) + '、5：' + fmtN(s5, 2) + '、20：' + fmtN(s20, 2) + '）', s5 > 2 * s1 && s5 > 5 * Math.abs(s20) && s5 > 0.3);
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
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
// ---- 画像の道具：img = { w, h, d }（d は明るさの配列）。ガウスのぼかしは横 → たての 2 回のたたみこみ
function gaussK(sig) {                   // 合計が 1 のガウスの重み（中心から 4σ まで）
  let r = Math.max(1, Math.ceil(4 * sig)), k = new Float64Array(2 * r + 1), s = 0;
  for (let i = -r; i <= r; i++) { k[i + r] = Math.exp((-i * i) / (2 * sig * sig)); s += k[i + r]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return k;
}
function blurImg(im, sig) {              // はしの外は、はしの値がつづいているとみなす
  let k = gaussK(sig), r = (k.length - 1) / 2, w = im.w, h = im.h, t = new Float64Array(w * h), o = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = x + i; q = q < 0 ? 0 : q >= w ? w - 1 : q; s += k[i + r] * im.d[y * w + q]; } t[y * w + x] = s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = y + i; q = q < 0 ? 0 : q >= h ? h - 1 : q; s += k[i + r] * t[q * w + x]; } o[y * w + x] = s; }
  return { w, h, d: o };
}
function paintInto(pim, im, f) {         // 明るさの配列 → p5 の画像（f(値) が [r, g, b] を返す）
  pim.loadPixels();
  for (let i = 0; i < im.d.length; i++) { let c = f(im.d[i]); pim.pixels[4 * i] = c[0]; pim.pixels[4 * i + 1] = c[1]; pim.pixels[4 * i + 2] = c[2]; pim.pixels[4 * i + 3] = 255; }
  pim.updatePixels();
}
function grayOf(v) { let g = 255 * clampv(v, 0, 1); return [g, g, g]; }
function signColor(t) {                  // −1〜+1 → 青緑（−）・暗い色（0）・サンゴ色（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 140, 110] : [70, 190, 215], z = [14, 34, 40];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
