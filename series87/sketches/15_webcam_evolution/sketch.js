// ============================================
// 15 カメラ画像に近づける 📷 ─ カメラの画像を 32 × 24 に縮めたものを目標にして、半透明の円 60 個（位置・半径・色・不透明度 = 7 個の数）を
// (1 + 1) 進化で近づける。目標は毎コマ変わる（動くと変わる）ので、まず今の円の誤差を新しい目標で測り直してから、円を 1 つ動かして試す。
// 誤差（2 乗誤差の平均）が増えなければ採用。動いている間は追いかけ、止まると細かく似てくる。カメラがないときは式で描いた静物が目標
// C カメラ ⇄ 静物 / スペース 止める・動かす / ↑↓ 1 コマの試行の数 / R 最初から / S 保存
// ============================================

const NCIR = 60, CW15 = 32, CH15 = 24;   // ★ 円の数と、目標の画像の大きさ
let seed15 = 1, run15 = true, per15 = 40, useCam15 = true, cap15 = null, tgt15 = null, cur15 = null, err15 = 1, sig15 = 0.15, tries15 = 0, hist15 = [], rast15 = null, tbuf15 = null, cbuf15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  rast15 = new Float32Array(CW15 * CH15 * 3); tbuf15 = makeBuf(CW15, CH15); cbuf15 = makeBuf(CW15, CH15);
  camOpen();
  tgt15 = stillLife(CW15, CH15, 1); restart15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function randCircles(n) { let g = []; for (let k = 0; k < n * 7; k++) g.push(k % 7 === 2 ? 0.05 + 0.15 * rnd() : k % 7 === 6 ? 0.2 + 0.4 * rnd() : rnd()); return g; }   // 半径と不透明度は小さめから
function renderCircles(g, buf, w, h) {  // 遺伝子 → 小さな画像（灰色の地に、円を順に重ねる）
  rasterClear(buf, 0.5, 0.5, 0.5);
  for (let k = 0; k < g.length; k += 7) rasterCircle(buf, w, h, g[k] * w, g[k + 1] * h, (0.02 + 0.3 * g[k + 2]) * w, g[k + 3], g[k + 4], g[k + 5], g[k + 6]);
}
function errOf15(g, tgt, buf) { renderCircles(g, buf, CW15, CH15); return mseOf(buf, tgt); }
function trial15(st, tgt, buf) {        // 円を 1 つ選んで 7 個の数を σ だけ動かす → 誤差が増えなければ採用（σ は 1/5 成功則）
  let k = rndInt(NCIR) * 7, kid = st.g.slice();
  for (let i = 0; i < 7; i++) kid[k + i] = clampv(kid[k + i] + st.sig * randn(), 0, 1);
  let e = errOf15(kid, tgt, buf), ok = e <= st.err;
  if (ok) { st.g = kid; st.err = e; }
  st.sig = clampv(st.sig * (ok ? 1.2 : Math.pow(1.2, -0.25)), 0.02, 0.4);
  return ok;
}
function restart15() { rngPush(seed15); cur15 = randCircles(NCIR); rngPop(); err15 = errOf15(cur15, tgt15, rast15); sig15 = 0.15; tries15 = 0; hist15 = []; }
function camReady() { return useCam15 && cap15 && cap15.width > 0 && cap15.loadedmetadata !== false; }
function grabTarget() {                 // カメラ 64 × 48 → 2 × 2 の平均で 32 × 24（0〜1）。カメラがなければ静物
  if (!camReady()) { tgt15 = stillLife(CW15, CH15, 1); return false; }
  cap15.loadPixels(); let px = cap15.pixels, w = cap15.width, h = cap15.height; if (!px || px.length < w * h * 4) { tgt15 = stillLife(CW15, CH15, 1); return false; }
  let t = new Float32Array(CW15 * CH15 * 3);
  for (let j = 0; j < CH15; j++) for (let i = 0; i < CW15; i++) for (let c = 0; c < 3; c++) {
    let s = 0, n = 0; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { let x = Math.min(w - 1, Math.floor(((i * 2 + dx) * w) / 64)), y = Math.min(h - 1, Math.floor(((j * 2 + dy) * h) / 48)); s += px[4 * (y * w + x) + c]; n++; }
    t[3 * (j * CW15 + i) + c] = s / (255 * n);
  }
  tgt15 = t; return true;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(64, 48); cap15.hide(); } catch (e) { cap15 = null; } }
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
  greenBoard();
  hudTitle('カメラ画像に近づける：円 60 個を、(1 + 1) 進化で目標の画像に近づける', 'C カメラ ⇄ 静物　スペース 止める・動かす　↑↓ 1 コマの試行の数　R 最初から　S 保存');
  let live = grabTarget();
  if (run15) {
    err15 = errOf15(cur15, tgt15, rast15);           // 目標が変わったかもしれないので、まず測り直す
    rngPush(seed15 * 999983 + tries15 + 1); let st = { g: cur15, err: err15, sig: sig15 };
    for (let k = 0; k < per15; k++) { trial15(st, tgt15, rast15); tries15++; }
    rngPop(); cur15 = st.g; err15 = st.err; sig15 = st.sig; hist15.push(err15); if (hist15.length > 600) hist15.shift();
  }
  // ---- 左：円で描いた大きな絵
  let bx = 40, by = 110, bw = 640, bh = 480;
  noStroke(); fill(128); rect(bx, by, bw, bh);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  for (let k = 0; k < cur15.length; k += 7) { fill(cur15[k + 3] * 255, cur15[k + 4] * 255, cur15[k + 5] * 255, cur15[k + 6] * 255); circle(bx + cur15[k] * bw, by + cur15[k + 1] * bh, 2 * (0.02 + 0.3 * cur15[k + 2]) * bw); }
  ctx.restore();
  note('円 ' + NCIR + ' 個の絵（大きく描いたもの）', bx, by + bh + 24, INK, 14);
  // ---- 右：目標と小さな絵
  let px = 720;
  putRGB(tbuf15, tgt15, CW15, CH15); image(tbuf15, px, 110, 256, 192);
  note(live ? '目標：カメラ（32 × 24）' : '目標：式で描いた静物（カメラなし）', px, 324, live ? MINT : SUN, 14);
  renderCircles(cur15, rast15, CW15, CH15); putRGB(cbuf15, rast15, CW15, CH15); image(cbuf15, px + 280, 110, 256, 192);
  note('誤差を計算する円の絵（32 × 24）', px + 280, 324, DIMC, 13);
  let g = { x: px + 30, y: 380, w: 500, h: 150, x0: 0, x1: Math.max(100, hist15.length), y0: 0, y1: Math.max(0.01, ...hist15) };
  plotAxes(g, 'コマ（最近の 600 コマ）', '目標との 2 乗誤差の平均（目標が動くと上がる）', [0, g.x1], [0, +g.y1.toFixed(3)]);
  drawCurve(g, hist15, SUN, 2);
  note('試行 ' + tries15 + '　1 コマに ' + per15 + ' 回　誤差 ' + fmtN(err15, 4) + '　σ = ' + fmtN(sig15, 3) + (run15 ? '' : '（止めている）'), px, 586, INK, 14);
  note('目標が変わらなければ、誤差は下がる一方（07 と同じ）。動くと、円が追いかける', px, 610, DIMC, 13);
  note('カメラの画像は保存も送信もしない。毎コマ 32 × 24 の数にして使うだけ', px, 632, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') useCam15 = !useCam15;
  if (key === ' ') run15 = !run15;
  if (key === UP_ARROW) per15 = Math.min(200, per15 * 2);
  if (key === DOWN_ARROW) per15 = Math.max(1, Math.floor(per15 / 2));
  if (key === 'r' || key === 'R') restart15();
  if (key === 's' || key === 'S') saveCanvas('webcam_evolution', 'png');
  return false;
}

// やってみよう
// 1. カメラの前でじっとしてみよう。何秒くらいで自分の形が見えてくる？ 手をふると？
// 2. ★ NCIR を 20 や 150 にするとどうなる？ 動きへの追いつき方はどう変わる？
// 3. 円のかわりに四角や三角形（07）にすると、似かたはどう変わる？
// 4. 目標を白黒（明るさだけ）にすると、速く似てくる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 12, h = 8, b = new Float32Array(w * h * 3), u = new Float32Array(w * h * 3);
  rasterClear(b, 0, 0, 0); rasterCircle(b, w, h, 6, 4, 50, 0.3, 0.7, 0.1, 1); rasterClear(u, 0.3, 0.7, 0.1);
  check('画面全体をおおう不透明な円 → 一色の画像と誤差 0', mseOf(b, u) === 0);
  let big = new Float32Array(64 * 64 * 3); rasterCircle(big, 64, 64, 32, 32, 20, 1, 1, 1, 1); let cnt = 0; for (let p = 0; p < 64 * 64; p++) if (big[3 * p] === 1) cnt++;
  check('半径 20 の円の画素の数 ≈ π·20² = 1257（' + cnt + '、ふちの分 ±2π·20 以内）', Math.abs(cnt - Math.PI * 400) < 2 * Math.PI * 20);
  let tg = stillLife(CW15, CH15, 1), buf = new Float32Array(CW15 * CH15 * 3);
  let run = (s) => { rngPush(s); let st = { g: randCircles(NCIR), err: 0, sig: 0.15 }; st.err = errOf15(st.g, tg, buf); let e0 = st.err, mono = true;
    for (let k = 0; k < 300; k++) { let prev = st.err; trial15(st, tg, buf); if (st.err > prev) mono = false; } rngPop(); return { e0, e: st.err, mono, h: hashQ(st.g) }; };
  let r1 = run(2), r2 = run(2);
  check('目標が変わらなければ、300 回の試行で誤差は一度も増えず、下がる（' + fmtN(r1.e0, 4) + ' → ' + fmtN(r1.e, 4) + '）', r1.mono && r1.e < 0.9 * r1.e0);
  check('同じ種 → 300 回後の円の指紋が一致', r1.h === r2.h);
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
