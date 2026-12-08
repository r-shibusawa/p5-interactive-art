// ============================================
// 07 三角形で絵を近づける ─ 半透明の三角形 50 枚（1 枚 = 頂点 3 つの座標 + 色 RGB + 不透明度 = 10 個の数）で、自作の目標画像に近づける。
// (1 + 1) 進化：今の絵の三角形を 1 枚選んで少し動かし、目標との差（64 × 40 画素の 2 乗誤差の平均）が大きくならなければ採用、なれば捨てる。
// 動かす大きさ σ は「1/5 成功則」で自動調整：うまくいく割合が 1/5 より多ければ大きく、少なければ小さく
// 目標画像は式で描いた静物（空・太陽・丘・花びん・机）。絵や写真は読み込まない
// スペース 止める・動かす / 1 2 目標を選ぶ / ↑↓ 1 コマの試行の数 / R 最初から / N 種 / S 保存
// ============================================

const NTRI = 50, TW = 64, TH = 40;       // ★ 三角形の枚数と、誤差を計算する画像の大きさ
let seed7 = 1, run7 = true, per7 = 60, tvar7 = 0, tgt7 = null, cur7 = null, err7 = 1, sig7 = 0.15, tries7 = 0, acc7 = 0, hist7 = [], tbuf7 = null, rbuf7 = null, rast7 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  tbuf7 = makeBuf(TW, TH); rbuf7 = makeBuf(TW, TH); rast7 = new Float32Array(TW * TH * 3);
  newTarget();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newTarget() { tgt7 = stillLife(TW, TH, tvar7); putRGB(tbuf7, tgt7, TW, TH); restart7(); }
function randTris(n) { let g = []; for (let k = 0; k < n * 10; k++) g.push(k % 10 === 9 ? 0.1 + 0.3 * rnd() : rnd()); return g; }   // 不透明度は 0.1〜0.4 から
function renderTris(g, buf, w, h, bg) { // 遺伝子 → 小さな画像（頂点は 0〜1 を少しはみ出す範囲に）
  rasterClear(buf, bg[0], bg[1], bg[2]);
  for (let k = 0; k < g.length; k += 10) {
    let X = (v) => (1.2 * v - 0.1) * w, Y = (v) => (1.2 * v - 0.1) * h;
    rasterTri(buf, w, h, X(g[k]), Y(g[k + 1]), X(g[k + 2]), Y(g[k + 3]), X(g[k + 4]), Y(g[k + 5]), g[k + 6], g[k + 7], g[k + 8], g[k + 9]);
  }
}
function meanColor(img) { let c = [0, 0, 0]; for (let i = 0; i < img.length; i++) c[i % 3] += img[i]; return c.map((v) => (3 * v) / img.length); }
function errOf(g, tgt, buf) { renderTris(g, buf, TW, TH, meanColor(tgt)); return mseOf(buf, tgt); }
function restart7() { rngPush(seed7); cur7 = randTris(NTRI); rngPop(); err7 = errOf(cur7, tgt7, rast7); sig7 = 0.15; tries7 = 0; acc7 = 0; hist7 = [err7]; }
function trial7(st, tgt, buf) {         // 1 回の試行：三角形 1 枚の 10 個の数を σ だけ動かす → 誤差が増えなければ採用
  let k = rndInt(NTRI) * 10, kid = st.g.slice();
  for (let i = 0; i < 10; i++) kid[k + i] = clampv(kid[k + i] + st.sig * randn(), 0, 1);
  let e = errOf(kid, tgt, buf), ok = e <= st.err;
  if (ok) { st.g = kid; st.err = e; }
  st.sig = clampv(st.sig * (ok ? 1.2 : Math.pow(1.2, -0.25)), 0.01, 0.5);   // 1/5 成功則：成功 1 回の増え方 = 失敗 4 回の減り方
  return ok;
}
function drawTris(g, x, y, w, h, bg) {  // 画面には p5 の triangle で大きく描く
  noStroke(); fill(bg[0] * 255, bg[1] * 255, bg[2] * 255); rect(x, y, w, h);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let k = 0; k < g.length; k += 10) {
    fill(g[k + 6] * 255, g[k + 7] * 255, g[k + 8] * 255, g[k + 9] * 255);
    let X = (v) => x + (1.2 * v - 0.1) * w, Y = (v) => y + (1.2 * v - 0.1) * h;
    triangle(X(g[k]), Y(g[k + 1]), X(g[k + 2]), Y(g[k + 3]), X(g[k + 4]), Y(g[k + 5]));
  }
  ctx.restore();
}

function draw() {
  greenBoard();
  hudTitle('三角形で絵を近づける：少し変えて、目標との差が小さくなったら採用（(1 + 1) 進化）', 'スペース 止める・動かす　1 2 目標を選ぶ　↑↓ 1 コマの試行の数　R 最初から　N 種　S 保存');
  if (run7) {
    rngPush(seed7 * 999983 + tries7 + 1); let st = { g: cur7, err: err7, sig: sig7 };
    for (let k = 0; k < per7; k++) { if (trial7(st, tgt7, rast7)) acc7++; tries7++; }
    rngPop(); cur7 = st.g; err7 = st.err; sig7 = st.sig; hist7.push(err7);
  }
  let bg = meanColor(tgt7);
  note('目標（式で描いた静物、64 × 40）', 40, 122, INK, 15);
  image(tbuf7, 40, 132, 560, 350);
  note('三角形 ' + NTRI + ' 枚の今の絵', 660, 122, INK, 15);
  drawTris(cur7, 660, 132, 560, 350, bg);
  renderTris(cur7, rast7, TW, TH, bg); putRGB(rbuf7, rast7, TW, TH);
  image(rbuf7, 1092, 500, 128, 80); note('誤差を計算する 64 × 40 の絵', 1000, 600, DIMC, 12);
  let g = { x: 70, y: 530, w: 600, h: 190, x0: 0, x1: Math.max(100, hist7.length), y0: 0, y1: Math.max(0.01, hist7[0]) };
  plotAxes(g, 'コマ', '目標との 2 乗誤差の平均（採用は「増えないときだけ」なので下がる一方）', [0, g.x1], [0, +g.y1.toFixed(3)]);
  drawCurve(g, hist7, SUN, 2);
  let px = 720;
  note('試行 ' + tries7 + '　採用 ' + acc7 + '（' + fmtN(100 * acc7 / Math.max(1, tries7), 1) + '%）', px, 640, INK, 15);
  note('誤差 ' + fmtN(err7, 5) + '　動かす大きさ σ = ' + fmtN(sig7, 3), px, 664, SUN, 15);
  note('1/5 成功則：採用が多い → σ を大きく、少ない → 小さく', px, 690, DIMC, 13);
  note('1 コマに ' + per7 + ' 回　種 ' + seed7 + (run7 ? '' : '（止めている）'), px, 712, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run7 = !run7;
  if (key === '1' || key === '2') { tvar7 = +key - 1; newTarget(); }
  if (key === UP_ARROW) per7 = Math.min(240, per7 * 2);
  if (key === DOWN_ARROW) per7 = Math.max(1, Math.floor(per7 / 2));
  if (key === 'r' || key === 'R') restart7();
  if (key === 'n' || key === 'N') { seed7++; restart7(); }
  if (key === 's' || key === 'S') saveCanvas('genetic_drawing', 'png');
  return false;
}

// やってみよう
// 1. 数分動かしてみよう。どの部分（太陽・花びん・丘）から先に似てくる？ それはなぜ？
// 2. ★ NTRI を 10 や 150 にするとどうなる？ 速さと、最後の似かたをくらべよう
// 3. 採用の条件を「誤差が増えても 1% の確率で採用」にすると、どう変わる？（焼きなまし法の考え方）
// 4. 三角形のかわりに円や線にするには、renderTris と drawTris をどう変える？（15 では円を使う）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 16, h = 10, b = new Float32Array(w * h * 3), u = new Float32Array(w * h * 3);
  rasterClear(b, 0, 0, 0); rasterTri(b, w, h, -100, -100, 300, -100, -100, 300, 0.2, 0.6, 0.9, 1); rasterClear(u, 0.2, 0.6, 0.9);
  check('画面全体をおおう不透明な三角形 → 一色の画像と誤差 0', mseOf(b, u) === 0);
  rasterClear(b, 1, 1, 1); rasterTri(b, w, h, -100, -100, 300, -100, -100, 300, 0, 0, 0, 0.5);
  check('白の上に不透明度 0.5 の黒 → どの画素も 0.5', b.every((v) => near(v, 0.5, 1e-7)));
  let tg = stillLife(TW, TH, 0), buf = new Float32Array(TW * TH * 3);
  let run = (s) => { rngPush(s); let st = { g: randTris(NTRI), err: 0, sig: 0.15 }; st.err = errOf(st.g, tg, buf); let e0 = st.err, mono = true, inS = true;
    for (let k = 0; k < 300; k++) { let prev = st.err; trial7(st, tg, buf); if (st.err > prev) mono = false; if (st.sig < 0.01 || st.sig > 0.5) inS = false; }
    rngPop(); return { e0, e: st.err, mono, inS, h: hashQ(st.g) }; };
  let r1 = run(3), r2 = run(3);
  check('「増えなければ採用」なので、300 回の試行で誤差は一度も増えず、下がる（' + fmtN(r1.e0, 4) + ' → ' + fmtN(r1.e, 4) + '）', r1.mono && r1.e < r1.e0 * 0.95);
  check('同じ種 → 300 回後の三角形の指紋が一致', r1.h === r2.h);
  check('動かす大きさ σ は決めた範囲 0.01〜0.5 の中', r1.inS);
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 小さな画像に図形を自分で描く（半透明を重ねる）→ 目標との 2 乗誤差。画素の中心 (i + 0.5, j + 0.5) が中なら塗る
function rasterClear(buf, r, g, b) { for (let i = 0; i < buf.length; i += 3) { buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; } }
function blendPx(buf, o, r, g, b, a) { buf[o] += a * (r - buf[o]); buf[o + 1] += a * (g - buf[o + 1]); buf[o + 2] += a * (b - buf[o + 2]); }
function rasterTri(buf, w, h, x1, y1, x2, y2, x3, y3, r, g, b, a) {
  let ar = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1); if (Math.abs(ar) < 1e-12) return;
  let i0 = Math.max(0, Math.floor(Math.min(x1, x2, x3))), i1 = Math.min(w - 1, Math.ceil(Math.max(x1, x2, x3)));
  let j0 = Math.max(0, Math.floor(Math.min(y1, y2, y3))), j1 = Math.min(h - 1, Math.ceil(Math.max(y1, y2, y3)));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    let px = i + 0.5, py = j + 0.5;
    let e1 = ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) * ar, e2 = ((x3 - x2) * (py - y2) - (y3 - y2) * (px - x2)) * ar, e3 = ((x1 - x3) * (py - y3) - (y1 - y3) * (px - x3)) * ar;
    if (e1 >= 0 && e2 >= 0 && e3 >= 0) blendPx(buf, 3 * (j * w + i), r, g, b, a);
  }
}
function rasterCircle(buf, w, h, cx, cy, rad, r, g, b, a) {
  let i0 = Math.max(0, Math.floor(cx - rad)), i1 = Math.min(w - 1, Math.ceil(cx + rad)), j0 = Math.max(0, Math.floor(cy - rad)), j1 = Math.min(h - 1, Math.ceil(cy + rad));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= rad * rad) blendPx(buf, 3 * (j * w + i), r, g, b, a);
}
function mseOf(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s / a.length; }
// ---- 自作の目標画像：空のグラデーション・太陽・丘・花びん・机（式で描く。写真や絵は読み込まない）
function stillLife(w, h, variant) {
  let out = new Float32Array(w * h * 3), v = variant || 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = (i + 0.5) / w, y = (j + 0.5) / h, c;
    c = v === 1 ? [0.95 - 0.5 * y, 0.55 - 0.2 * y, 0.35 + 0.3 * y] : [0.35 + 0.4 * y, 0.6 + 0.25 * y, 0.85 - 0.1 * y];   // 空
    if ((x - 0.75) ** 2 + ((y - 0.28) * h / w) ** 2 < 0.012) c = v === 1 ? [0.98, 0.9, 0.55] : [1, 0.82, 0.25];   // 太陽
    if (y > 0.62 + 0.08 * Math.sin(6 * x + v)) c = [0.2 + 0.1 * x, 0.45 - 0.1 * y, 0.25];   // 丘
    let vx = (x - 0.32) / 0.11, vy = (y - 0.62) / 0.2;          // 花びん（だ円 + 首）
    if (vx * vx + vy * vy < 1 || (Math.abs(x - 0.32) < 0.04 && y > 0.36 && y < 0.5)) c = [0.75, 0.3 + 0.2 * vy, 0.6];
    if (y > 0.84) c = [0.45, 0.3, 0.2];                          // 机
    let o = 3 * (j * w + i); out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
  }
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
