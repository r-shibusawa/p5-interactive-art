// ============================================
// 08 向きに応える細胞 ─ 大脳の最初の視覚野（V1）の細胞には、特定の向きの線にだけ強く応えるものがある。
// モデル：ガボール関数 = 細長いガウス × 縞。明るい線がプラスの帯に重なると強く応え、向きがずれるとプラスとマイナスが打ち消し合う。
// 線の向きを 0〜180° 回して応答を並べたものが「チューニング曲線」。山の位置が、その細胞の好きな向き。
// マウス 線の向き（窓の中心から見た方向）　A 自動で回す　↑↓ 細胞の好きな向き　← → 受容野の細長さ　G 線／縞　S 画像を保存
// ============================================

const N8 = 48;                           // 受容野の図の 1 辺 [点]
const LAMBDA8 = 14;                      // ★ 縞の 1 周期 [点]
const SIGX8 = 5.6;                       // ガウスの広がり（縞と直角の方向）[点]（= 0.4 周期）
let prefDeg = 45, elong8 = 1.7, barDeg = 20, auto8 = true, useGrating = false, kern8 = null, tune8 = null, pimK = null, pimS8 = null, acc8 = 0, rec8 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  pimK = createImage(N8, N8); pimS8 = createImage(N8, N8); rebuild8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gabor(deg, elong) {             // 好きな向き deg（0° = 横、反時計回り）のガボール関数。合計 0、強さ（2 乗の合計）1 にそろえる
  let th = (deg * Math.PI) / 180, k = new Float64Array(N8 * N8), e = new Float64Array(N8 * N8), c = (N8 - 1) / 2, s = 0, es = 0;
  for (let y = 0; y < N8; y++) for (let x = 0; x < N8; x++) {
    let dx = x - c, dy = c - y, along = dx * Math.cos(th) + dy * Math.sin(th), across = -dx * Math.sin(th) + dy * Math.cos(th);
    let env = Math.exp(-(across * across) / (2 * SIGX8 * SIGX8) - (along * along) / (2 * SIGX8 * SIGX8 * elong * elong)), i = y * N8 + x;
    e[i] = env; k[i] = env * Math.cos((2 * Math.PI * across) / LAMBDA8); s += k[i]; es += env;
  }
  let n = 0; for (let i = 0; i < k.length; i++) { k[i] -= (s / es) * e[i]; n += k[i] * k[i]; }   // 合計を 0 にする（一様な光に応えない）
  n = Math.sqrt(n); for (let i = 0; i < k.length; i++) k[i] /= n;
  return k;
}
function stimPic(deg, grating) {         // 刺激：向き deg の明るい線（ふちはなめらか）か、同じ向きの縞
  let th = (deg * Math.PI) / 180, o = new Float64Array(N8 * N8), c = (N8 - 1) / 2;
  for (let y = 0; y < N8; y++) for (let x = 0; x < N8; x++) {
    let across = -(x - c) * Math.sin(th) + (c - y) * Math.cos(th);
    o[y * N8 + x] = grating ? 0.5 + 0.5 * Math.cos((2 * Math.PI * across) / LAMBDA8) : 1 / (1 + Math.exp((Math.abs(across) - 3) * 2.5));
  }
  return o;
}
function respond8(k, st) { let s = 0; for (let i = 0; i < k.length; i++) s += k[i] * st[i]; return Math.max(0, s); }   // かけて足して、負は 0（発火の速さは負にならない）
function tuneCurve(k, grating, inc) { let o = []; for (let d = 0; d < 180; d += inc) o.push(respond8(k, stimPic(d, grating))); return o; }
function halfWidth8(c, inc) {            // 山の高さの半分になるまでの角度 [°]（右と左の平均。途中は直線で補間）
  let n = c.length, p = argMax(c), h = c[p] / 2, side = (sg) => { for (let j = 1; j < n / 2 + 1; j++) { let a = c[(p + sg * (j - 1) + 2 * n) % n], b = c[(p + sg * j + 2 * n) % n]; if (b <= h) return (j - 1 + (a - h) / (a - b)) * inc; } return NaN; };
  return (side(1) + side(-1)) / 2;
}
function angDiff(a, b) { let d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); }   // 向きの差（0〜90°）
function rebuild8() { kern8 = gabor(prefDeg, elong8); tune8 = tuneCurve(kern8, useGrating, 5); paintInto(pimK, { w: N8, h: N8, d: kern8 }, (v) => signColor(v / Math.max(...kern8))); }
let bank8 = null;                        // 12 個の細胞（形や刺激を変えたら作り直す）

function draw() {
  tankBg();
  hudTitle('向きに応える細胞：線の向きを回して、チューニング曲線を描く', 'マウス 線の向き　A 自動で回す（' + (auto8 ? '入' : '切') + '）　↑↓ 細胞の好きな向き　← → 受容野の細長さ　G 線／縞　S 画像を保存');
  let sz = 250, x1 = 60, y1 = 120, cx = x1 + sz + 40 + sz / 2, cy = y1 + sz / 2;
  if (auto8) barDeg = (barDeg + Math.min(deltaTime, 60) * 0.03) % 180;
  else if (mouseX > 0 || mouseY > 0) barDeg = ((((Math.atan2(cy - mouseY, mouseX - cx) * 180) / Math.PI) % 180) + 180) % 180;
  let st = stimPic(barDeg, useGrating), r = respond8(kern8, st), mxr = Math.max(...tune8);
  paintInto(pimS8, { w: N8, h: N8, d: st }, grayOf);
  drawingContext.imageSmoothingEnabled = true; image(pimK, x1, y1, sz, sz); image(pimS8, cx - sz / 2, y1, sz, sz);
  noFill(); stroke(...CORAL); strokeWeight(2); push(); translate(cx, cy); rotate((-prefDeg * Math.PI) / 180); let u = sz / N8; ellipse(0, 0, 4 * SIGX8 * elong8 * u, 4 * SIGX8 * u); pop();
  note('受容野（サンゴ +、青緑 −）', x1, y1 - 8, INK, 13); note(useGrating ? '見せている縞' : '見せている線', cx - sz / 2, y1 - 8, INK, 13);
  note('好きな向き ' + prefDeg + '°　細長さ ' + fmtN(elong8, 1), x1, y1 + sz + 22, CORAL, 14); note('向き ' + fmtN(barDeg, 0) + '°（0° = 横、反時計回り）', cx - sz / 2, y1 + sz + 22, GOLD, 14);
  // ---- チューニング曲線
  let gx = cx + sz / 2 + 70, g = { x: gx, y: y1, w: Math.max(280, width - gx - 40), h: sz, x0: 0, x1: 180, y0: 0, y1: 105 }, xs = [], ys = [];
  for (let i = 0; i <= 36; i++) { xs.push(i * 5); ys.push((100 * tune8[i % 36]) / mxr); }
  plotAxes(g, '線の向き [°]', '応答 [最大の %]', [0, 45, 90, 135, 180], [0, 50, 100]);
  stroke(...LINEC); line(g.x, gY(g, 50), g.x + g.w, gY(g, 50));
  drawCurve(g, ys, CORAL, 2.5, xs); noStroke(); fill(...GOLD); ellipse(gX(g, barDeg), gY(g, (100 * r) / mxr), 13, 13);
  let hw = halfWidth8(tune8, 5);
  note('山は ' + argMax(tune8) * 5 + '°、半分の高さまでの幅は ±' + fmtN(hw, 0) + '°', g.x, g.y + g.h + 56, INK, 14);
  // ---- スパイク
  let rate = (60 * r) / mxr; acc8 += (rate * Math.min(deltaTime, 60)) / 1000; let now = millis() / 1000; if (acc8 >= 1) { acc8 -= Math.floor(acc8); rec8.push(now); }
  while (rec8.length && rec8[0] < now - 6) rec8.shift();
  let yr = y1 + sz + 100; note('この細胞のスパイク（6 秒ぶん、' + fmtN(rate, 0) + ' 回/秒）', x1, yr - 8, INK, 13); drawRaster(rec8, x1, yr, width - 2 * x1, 36, now - 6, now, CORAL);
  // ---- 下：好きな向きのちがう 12 個の細胞（それぞれの応答）
  if (!bank8) { bank8 = { k: [], top: 1e-9 }; for (let q = 0; q < 12; q++) { bank8.k.push(gabor(q * 15, elong8)); bank8.top = Math.max(bank8.top, respond8(bank8.k[q], stimPic(q * 15, useGrating))); } }
  let yb = yr + 90, bw = (width - 2 * x1) / 12, rs = bank8.k.map((k) => respond8(k, st)), bm = bank8.top;
  let vx = 0, vy = 0;
  rs.forEach((v, q) => {
    let px = x1 + (q + 0.5) * bw, a = (q * Math.PI) / 12, t = clampv(v / bm, 0, 1), h = Math.max(0, height - yb - 110);
    noStroke(); fill(...signColor(0.15 + 0.85 * t)); rect(px - bw * 0.3, yb + h * (1 - t), bw * 0.6, h * t + 2);
    stroke(...(t > 0.6 ? CORAL : DIMC)); strokeWeight(3); line(px - 16 * Math.cos(a), yb + h + 24 + 16 * Math.sin(a), px + 16 * Math.cos(a), yb + h + 24 - 16 * Math.sin(a));
    vx += v * Math.cos(2 * a); vy += v * Math.sin(2 * a);
  });
  let est = ((((Math.atan2(vy, vx) * 90) / Math.PI) % 180) + 180) % 180;
  note('好きな向きが 15° ずつちがう 12 個の細胞。全員の応答を合わせると、線の向きは ' + fmtN(est, 0) + '° と読める（本当は ' + fmtN(barDeg, 0) + '°）', x1, height - 26, TEAL, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'a' || key === 'A') auto8 = !auto8;
  if (key === UP_ARROW) prefDeg = (prefDeg + 15) % 180;
  if (key === DOWN_ARROW) prefDeg = (prefDeg + 165) % 180;
  if (key === RIGHT_ARROW) elong8 = Math.min(2.4, Math.round(elong8 * 10 + 2) / 10);
  if (key === LEFT_ARROW) elong8 = Math.max(0.7, Math.round(elong8 * 10 - 2) / 10);
  if (key === 'g' || key === 'G') useGrating = !useGrating;
  if (key === 's' || key === 'S') { saveCanvas('orientation_selectivity', 'png'); return false; }
  bank8 = null; rebuild8(); return false;
}

// やってみよう
// 1. A を切って、マウスで線を回そう。スパイクがいちばん速くなる向きは、受容野の図の帯の向きと同じ？
// 2. → で受容野を細長くすると、チューニング曲線の幅はどうなる？
// 3. 1 つの細胞だけでは「山の左側の向きか、右側の向きか」がわからない。12 個いっしょだとわかるのはなぜ？
// 4. ★ LAMBDA8 を 9 にすると、線（太さ約 6 点）への応答はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let k = gabor(30, 1.7), uni = 0, en = 0; for (let v of k) { uni += v; en += v * v; }
  check('ガボール関数の合計は 0（一様な光には応えない）、2 乗の合計は 1', near(uni, 0, 1e-9) && near(en, 1, 1e-9));
  let okp = [0, 30, 45, 90, 150].every((p) => { let kk = gabor(p, 1.7), a = tuneCurve(kk, true, 5), b = tuneCurve(kk, false, 5); return angDiff(argMax(a) * 5, p) === 0 && angDiff(argMax(b) * 5, p) === 0; });
  check('チューニング曲線の山は、好きな向きと一致（線でも縞でも、5 つの細胞で確認）', okp);
  let tg = tuneCurve(gabor(90, 1.7), true, 2), hw = halfWidth8(tg, 2), q = SIGX8 / LAMBDA8, lo = 0, th = 0;
  for (let d = 0; d < 60; d += 0.01) { let s = Math.sin((d * Math.PI) / 180), c1 = 1 - Math.cos((d * Math.PI) / 180); if (Math.exp(-2 * Math.PI * Math.PI * q * q * (c1 * c1 + 1.7 * 1.7 * s * s)) >= 0.5) th = d; }
  check('縞への幅（半分の高さまで）±' + fmtN(hw, 1) + '° は、ガウスの式から出した ±' + fmtN(th, 1) + '° と 2° 以内で一致', near(hw, th, 2) && hw > 10 && hw < 30);
  let w1 = halfWidth8(tuneCurve(gabor(90, 1), true, 3), 3), w2 = halfWidth8(tuneCurve(gabor(90, 2.2), true, 3), 3);
  check('細長い受容野ほど、向きの好みがするどい（±' + fmtN(w1, 0) + '° → ±' + fmtN(w2, 0) + '°）', w2 < 0.7 * w1);
  let rr = respond8(gabor(0, 1.7), stimPic(90, true)), r0 = respond8(gabor(0, 1.7), stimPic(0, true));
  check('直角の向きの縞には、ほとんど応えない（最大の 5 % 未満）', r0 > 1 && rr < 0.05 * r0);
  let worst = 0; for (let d = 3; d < 180; d += 16) { let st = stimPic(d, true), vx = 0, vy = 0; for (let p = 0; p < 12; p++) { let v = respond8(gabor(p * 15, 1.7), st), a = (p * Math.PI) / 12; vx += v * Math.cos(2 * a); vy += v * Math.sin(2 * a); } worst = Math.max(worst, angDiff((Math.atan2(vy, vx) * 90) / Math.PI, d)); }
  check('12 個の細胞の応答を合わせると、縞の向きが 3° 以内で読める（最大の誤差 ' + fmtN(worst, 1) + '°）', worst < 3);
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
// ---- 発火の速さ [回/秒] → スパイクの時刻。速さを足しこんで、1 たまるごとに 1 回発火する
function rateToSpikes(rate, dt) {        // rate[i] は i·dt 秒の速さ → 時刻 [秒] の配列
  let acc = 0, out = [];
  for (let i = 0; i < rate.length; i++) { acc += Math.max(0, rate[i]) * dt; if (acc >= 1) { acc -= Math.floor(acc); out.push((i + 1) * dt); } }
  return out;
}
function drawRaster(ts, x, y, w, h, t0, t1, col) {   // スパイクの時刻をたて線で並べる
  stroke(...col); strokeWeight(1.6);
  for (let t of ts) if (t >= t0 && t <= t1) { let px = x + ((t - t0) / (t1 - t0)) * w; line(px, y, px, y + h); }
}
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
