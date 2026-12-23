// ============================================
// 00 X 線の弱まり方 ─ X 線は、物の中を進むと少しずつ弱まる：I = I0·exp(−μ·厚さ)（ランベルト–ベールの法則）。
// μ（ミュー）は「1 cm でどれだけ弱まるか」。骨は大きく、水は中くらい、空気はほとんど 0。
// いくつかの物を通ると、かけ算で弱まる（μ × 厚さは足し算）。だから、前後に重なった物は 1 枚の影になり、奥行きは分からない
// ドラッグ 部品を動かす　マウスの高さ 見る線　↑↓ X 線のエネルギー　1 2 3 置き方　R 最初から　S 保存
// ============================================

// ★ 学習用のおおよその値：[エネルギー keV, 骨, 水, 空気] の μ [1/cm]。エネルギーが高いほど、よく通りぬける
const MU00 = [[40, 1.28, 0.268, 0.0003], [60, 0.60, 0.206, 0.0002], [80, 0.43, 0.184, 0.0002], [100, 0.36, 0.171, 0.0002]];
const MATN00 = ['空気', '水', '骨'], MATC00 = [[52, 60, 74], [70, 118, 168], [226, 220, 200]];
const BOXW00 = 16, BOXH00 = 12;          // 場面の大きさ [cm]
let keV00 = 1, parts00 = [], held00 = -1, look00 = 5.2, shadow00 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  arrange00(1); shadow00 = grayNew(1, 160);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// 部品 = 円かだ円。あとに書いたものが上書きする（水の中の骨は、そこだけ骨になる）
function arrange00(k) {
  let body = { x: 8, y: 6, a: 4, b: 4.6, m: 1 };
  if (k === 1) parts00 = [body, { x: 6.4, y: 4.4, a: 1, b: 1, m: 2 }, { x: 9.4, y: 7.8, a: 1.2, b: 1.2, m: 0 }];
  else if (k === 2) parts00 = [body, { x: 6, y: 6, a: 0.9, b: 0.9, m: 2 }, { x: 10, y: 6, a: 0.9, b: 0.9, m: 2 }];   // 骨 2 つが前後に重なる
  else parts00 = [body, { x: 8, y: 6, a: 3.4, b: 3.6, m: 2 }, { x: 8, y: 6, a: 2.9, b: 3.1, m: 1 }];                // 骨の輪（中は水）
}
function crossings00(list, y) {          // 高さ y の横向きの線が、どの物質を何 cm 通るか：境目を並べて、区間ごとに物質を決める
  let xs = [0, BOXW00];
  for (let e of list) { let d = 1 - ((y - e.y) / e.b) ** 2; if (d > 0) { let h = e.a * Math.sqrt(d); xs.push(clampv(e.x - h, 0, BOXW00), clampv(e.x + h, 0, BOXW00)); } }
  xs.sort((p, q) => p - q); let out = [];
  for (let i = 0; i + 1 < xs.length; i++) { let len = xs[i + 1] - xs[i]; if (len < 1e-12) continue; let mid = (xs[i] + xs[i + 1]) / 2, m = 0; for (let e of list) if (((mid - e.x) / e.a) ** 2 + ((y - e.y) / e.b) ** 2 <= 1) m = e.m; out.push({ x: xs[i], len, m }); }
  return out;
}
function muOf(m, kv) { return MU00[kv][3 - m]; }                         // m：0 空気、1 水、2 骨
function passed(mu, cm) { return Math.exp(-mu * cm); }                   // 残る割合 I / I0
function through00(list, y, kv) { let s = 0; for (let c of crossings00(list, y)) s += muOf(c.m, kv) * c.len; return Math.exp(-s); }

function draw() {
  roomBg();
  hudTitle('X 線の弱まり方：I = I0 · exp(−μ · 厚さ)', 'ドラッグ 部品を動かす　マウスの高さ 見る線　↑↓ X 線のエネルギー　1 2 3 置き方　R 最初から　S 保存');
  let sc = Math.min(34, (width - 620) / BOXW00, (height - 400) / BOXH00), bx = 90, by = 110, bw = BOXW00 * sc, bh = BOXH00 * sc;
  if (held00 >= 0) { let e = parts00[held00]; e.x = clampv((mouseX - bx) / sc, 1, BOXW00 - 1); e.y = clampv((mouseY - by) / sc, 1, BOXH00 - 1); }
  if (mouseX > bx && mouseX < bx + bw && mouseY > by && mouseY < by + bh) look00 = (mouseY - by) / sc;
  noStroke(); fill(...MATC00[0]); rect(bx, by, bw, bh);
  for (let e of parts00) { fill(...MATC00[e.m]); ellipse(bx + e.x * sc, by + e.y * sc, 2 * e.a * sc, 2 * e.b * sc); }
  // ---- X 線：通るほど細く・うすく
  for (let k = 0; k < 24; k++) { let y = (k + 0.5) / 2, t = 1; for (let c of crossings00(parts00, y)) { let n = Math.max(1, Math.ceil(2 * c.len)); for (let q = 0; q < n; q++) { stroke(AMB[0], AMB[1], AMB[2], 40 + 190 * t); strokeWeight(0.6 + 2.2 * t); let u = c.x + (c.len * q) / n; line(bx + u * sc, by + y * sc, bx + (u + c.len / n) * sc, by + y * sc); t *= passed(muOf(c.m, keV00), c.len / n); } } }
  noStroke(); fill(...AMB); for (let k = 0; k < BOXH00; k++) triangle(bx - 16, by + (k + 0.3) * sc, bx - 16, by + (k + 0.7) * sc, bx - 5, by + (k + 0.5) * sc);
  note('X 線 →', bx - 62, by + bh / 2, AMB, 13); stroke(...INK); strokeWeight(1.5); line(bx, by + look00 * sc, bx + bw + 60, by + look00 * sc);
  // ---- 右：影（検出器の絵）と、その明るさのグラフ
  let arr = new Float64Array(160); for (let i = 0; i < 160; i++) arr[i] = through00(parts00, ((i + 0.5) / 160) * BOXH00, keV00);
  grayPut(shadow00, Float64Array.from(arr, (v) => -Math.log(v)), 0, 4); grayDraw(shadow00, bx + bw + 24, by, 60, bh); note('影の絵', bx + bw + 32, by - 10, INK, 13); note('明るい所 = よく弱まった所（−ln(I / I0) を明るさに）', bx + bw - 214, by + bh + 20, DIMC, 12);
  let g = { x: bx + bw + 150, y: by, w: Math.max(160, width - bx - bw - 200), h: bh, x0: 0, x1: 1, y0: BOXH00, y1: 0 };
  plotAxes(g, '届いた割合 I / I0', '高さ [cm]（左の場面と同じ向き）', [0, 0.25, 0.5, 0.75, 1], [0, 3, 6, 9, 12]);
  let pts = []; for (let i = 0; i < 160; i++) pts.push([gX(g, arr[i]), gY(g, ((i + 0.5) / 160) * BOXH00)]); stroke(...ICE); strokeWeight(2.5); polyline(pts);
  let now = through00(parts00, look00, keV00); stroke(...INK); strokeWeight(1); line(g.x, gY(g, look00), gX(g, now), gY(g, look00)); noStroke(); fill(...AMB); ellipse(gX(g, now), gY(g, look00), 11, 11);
  // ---- 下：見ている線に沿った弱まり方
  let h = { x: bx, y: by + bh + 66, w: bw, h: Math.max(90, height - by - bh - 140), x0: 0, x1: BOXW00, y0: 0, y1: 1 };
  plotAxes(h, '進んだ距離 [cm]', '白い線に沿った X 線の強さ I / I0', [0, 4, 8, 12, 16], [0, 0.5, 1]);
  let t = 1, q = [], cr = crossings00(parts00, look00), sum = [0, 0, 0];
  for (let c of cr) { sum[c.m] += c.len; noStroke(); fill(...MATC00[c.m], 90); rect(gX(h, c.x), h.y, (c.len / BOXW00) * h.w, h.h); for (let k = 0; k <= 12; k++) q.push([gX(h, c.x + (c.len * k) / 12), gY(h, t * passed(muOf(c.m, keV00), (c.len * k) / 12))]); t *= passed(muOf(c.m, keV00), c.len); }
  stroke(...AMB); strokeWeight(2.5); polyline(q);
  let tx = g.x, ty = h.y + 4;
  note('X 線のエネルギー ' + MU00[keV00][0] + ' keV（↑↓）', tx, ty, AMB, 15);
  for (let m = 2; m >= 0; m--) { let y = ty + 26 * (3 - m); fill(...MATC00[m]); noStroke(); rect(tx, y - 11, 14, 14); note(MATN00[m] + '：μ = ' + muOf(m, keV00) + ' /cm × ' + fmtN(sum[m], 1) + ' cm = ' + fmtN(muOf(m, keV00) * sum[m], 2) + (m ? '　半分になる厚さ ' + fmtN(Math.LN2 / muOf(m, keV00), 1) + ' cm' : ''), tx + 22, y, INK, 14); }
  note('exp(−合計) = ' + fmtN(now, 3) + '（' + fmtN(now * 100, 1) + ' % が届く）', tx, ty + 108, ICE, 15);
  note('μ は学習用のおおよその値。散乱や、エネルギーの広がりは入れていない', tx, ty + 132, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  let sc = Math.min(34, (width - 620) / BOXW00, (height - 400) / BOXH00), x = (mouseX - 90) / sc, y = (mouseY - 110) / sc; held00 = -1;
  for (let i = parts00.length - 1; i >= 0 && held00 < 0; i--) { let e = parts00[i]; if (((x - e.x) / e.a) ** 2 + ((y - e.y) / e.b) ** 2 <= 1) held00 = i; }
}
function mouseReleased() { held00 = -1; }
function keyPressed() {
  if (key === UP_ARROW) keV00 = Math.min(MU00.length - 1, keV00 + 1);
  if (key === DOWN_ARROW) keV00 = Math.max(0, keV00 - 1);
  if (key === '1' || key === '2' || key === '3') arrange00(+key);
  if (key === 'r' || key === 'R') { arrange00(1); keV00 = 1; look00 = 5.2; }
  if (key === 's' || key === 'S') saveCanvas('xray_attenuation', 'png');
  return false;
}

// やってみよう
// 1. 2 を押して、骨を左右に動かそう。影の絵は変わる？（前後の順番も、奥行きも、影からは分からない）
// 2. ↑↓ でエネルギーを変えよう。骨と水の明るさの差（コントラスト）は、高いエネルギーでどうなる？
// 3. 3 の「骨の輪」では、影のどこがいちばん暗い？ 輪のふちが暗いのはなぜ？
// 4. ★ MU00 の水の μ を 2 倍にすると、届く割合はどう変わる？（半分ではない。2 乗になる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = passed(0.6, 1.5), b = passed(0.206, 7), two = [{ x: 3, y: 6, a: 1, b: 1, m: 2 }, { x: 9, y: 6, a: 3.5, b: 3.5, m: 1 }];
  let air = passed(muOf(0, 1), BOXW00 - 2 - 7), want = passed(muOf(2, 1), 2) * passed(muOf(1, 1), 7) * air;
  check('2 つの層を通った割合 = 1 層ずつの割合のかけ算（場面の計算とも一致、誤差 < 1e-12）', near(passed(1, 0.6 * 1.5 + 0.206 * 7), a * b, 1e-12) && near(through00(two, 6, 1), want, 1e-12) && want > 0.01 && want < 0.9);
  check('半分になる厚さ = ln 2 / μ（骨・水、4 つのエネルギー）', MU00.every((r) => near(passed(r[1], Math.LN2 / r[1]), 0.5, 1e-12) && near(passed(r[2], Math.LN2 / r[2]), 0.5, 1e-12)));
  let mk = (x1, x2) => [{ x: 8, y: 6, a: 5, b: 5, m: 1 }, { x: x1, y: 6, a: 1.2, b: 1.2, m: 2 }, { x: x2, y: 6, a: 0.9, b: 0.9, m: 0 }], same = true, dif = false;
  for (let y = 0.5; y < 12; y += 0.5) { let p = through00(mk(6, 10), y, 1), q = through00(mk(10.5, 6.5), y, 1); if (!near(p, q, 1e-12)) same = false; let w = through00(mk(6, 10).slice(0, 1), y, 1); if (Math.abs(p - w) > 0.1 * w) dif = true; }
  check('骨と空気の穴の前後を入れかえても、影は同じ（奥行きは写らない）。部品を取ると変わる', same && dif);
  let worst = 0; arrange00(1);
  for (let y of [2, 4.1, 5.5, 7.6, 9.3]) { let s = 0, n = 24000; for (let k = 0; k < n; k++) { let x = ((k + 0.5) / n) * BOXW00, m = 0; for (let e of parts00) if (((x - e.x) / e.a) ** 2 + ((y - e.y) / e.b) ** 2 <= 1) m = e.m; s += (muOf(m, 1) * BOXW00) / n; } worst = Math.max(worst, Math.abs(Math.exp(-s) - through00(parts00, y, 1))); }
  check('境目の計算 = 線を 24000 個に刻んだ数値積分（5 本、差 ' + worst.toExponential(1) + ' < 1e-3）', worst < 1e-3);
  check('どのエネルギーでも μ は 骨 > 水 > 空気。エネルギーが高いほど通りぬける', MU00.every((r, i) => r[1] > r[2] && r[2] > r[3] && (i === 0 || through00(parts00, 4.4, i) > through00(parts00, 4.4, i - 1))));
  let len = crossings00(parts00, 4.4).reduce((s, c) => s + c.len, 0);
  check('線を分けた区間の長さの合計 = 場面のはば ' + BOXW00 + ' cm', near(len, BOXW00, 1e-9) && crossings00(parts00, 4.4).length >= 3);
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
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
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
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
