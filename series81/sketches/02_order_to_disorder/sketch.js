// ============================================
// 02 秩序から無秩序へ ─ 二重の四角を格子に並べ、下の段ほど「回転」と「位置のずれ」を大きくする。
// ずれの量 = 最大のずれ × f(段の深さ t)。f の増え方を 直線 t・2 乗 t²・指数 を切り替えて、どの段から「秩序」が「無秩序」に見えるかを考える。
// 格子を少しずつ乱していく技法は、1960 年代の初期のコンピュータアートでも試された（構図・形・色はこのスケッチ独自のもの）
// 1 2 3 ずれの増え方 / ↑↓ 最大のずれ / クリック 「ここから無秩序に見える」段に印 / N 新しい種 / S 画像を保存
// ============================================

const COLS = 18, ROWS = 16, CELL = 36;   // ★ 格子の列・段・マスの大きさ（px）
const GX0 = 60, GY0 = 132;               // 格子の左上
const MAXROT = [0, 10, 25, 45, 70];       // ★ いちばん下の段の回転の最大（度）
const CURVES = ['直線 t', '2 乗 t²', '指数（e^(4t) − 1）/（e⁴ − 1）'];
let seed2 = 3, curve2 = 0, rotIdx = 3, elems2 = [], mark2 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  elems2 = makeElems(seed2, curve2, MAXROT[rotIdx]);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function amountAt(t, kind) {              // 段の深さ t（0 = いちばん上、1 = いちばん下）→ ずれの量（0〜1）
  if (kind === 0) return t;
  if (kind === 1) return t * t;
  return (Math.exp(4 * t) - 1) / (Math.exp(4) - 1);
}
function makeElems(s, kind, maxDeg) {    // 1 つの要素 = { x, y, rot }（四角の中心と回転）。乱数は段ごと・列ごとに決まった順に引く
  seedRng(s);
  let out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    let m = amountAt(r / (ROWS - 1), kind);
    let u1 = rnd() - 0.5, u2 = rnd() - 0.5, u3 = rnd() - 0.5;             // いつも 3 つ引く（量が 0 でも順番がずれないように）
    let rot = m * (maxDeg * Math.PI / 180) * 2 * u1;
    let sh = m * (maxDeg / 70) * CELL * 0.5;                                // 位置のずれも、回転の大きさに合わせて
    out.push({ r, c, x: GX0 + (c + 0.5) * CELL + sh * 2 * u2, y: GY0 + (r + 0.5) * CELL + sh * 2 * u3, rot });
  }
  return out;
}
function squarePolys(e) {                 // 二重の四角（外は 0.8、内は 0.42 マス）
  let out = [];
  for (let k of [0.4, 0.21]) {
    let p = [];
    for (let j = 0; j <= 4; j++) { let a = e.rot + Math.PI / 4 + (j * Math.PI) / 2; p.push([e.x + k * CELL * Math.SQRT2 * Math.cos(a), e.y + k * CELL * Math.SQRT2 * Math.sin(a)]); }
    out.push(p);
  }
  return out;
}

function draw() {
  paperBoard();
  hudTitle('秩序から無秩序へ：下の段ほど、回転と位置のずれを大きくする', '1 2 3 ずれの増え方　↑↓ 最大のずれ　クリック「ここから無秩序に見える」段に印　N 新しい種　S 画像を保存');
  noStroke(); fill(...PANEL); rect(GX0 - 20, GY0 - 16, COLS * CELL + 40, ROWS * CELL + 32);
  for (let e of elems2) {
    let m = amountAt(e.r / (ROWS - 1), curve2), ps = squarePolys(e);
    stroke(...INK); strokeWeight(1.4); noFill(); strokePolys([ps[0]]);
    stroke(...(m > 0.5 ? RED : TEAL)); strokeWeight(1.2); strokePolys([ps[1]]);
  }
  if (mark2 >= 0) { stroke(...RED); strokeWeight(2); dashLine(GX0 - 30, GY0 + mark2 * CELL, GX0 + COLS * CELL + 30, GY0 + mark2 * CELL, 8, 5); memo('ここから', GX0 + COLS * CELL + 24, GY0 + mark2 * CELL - 6, RED, 13); }
  // ---- 右：ずれの量のグラフ（横 = ずれの量、縦 = 段。格子と同じ向き）
  let g = { x: 820, y: GY0, w: 400, h: 420, x0: 0, x1: 1, y0: ROWS - 1, y1: 0 };
  plotAxes(g, 'ずれの量 f(t)', '段（上 → 下）', [0, 0.25, 0.5, 0.75, 1], [0, 5, 10, 15]);
  for (let k = 0; k < 3; k++) {
    let pts = []; for (let i = 0; i <= 60; i++) { let t = i / 60; pts.push([gX(g, amountAt(t, k)), gY(g, t * (ROWS - 1))]); }
    stroke(...(k === curve2 ? RED : LINEC)); strokeWeight(k === curve2 ? 3 : 1.5); polyline(pts);
  }
  for (let r = 0; r < ROWS; r++) { noStroke(); fill(...INK); circle(gX(g, amountAt(r / (ROWS - 1), curve2)), gY(g, r), 6); }
  let ty = g.y + g.h + 60;
  memo('いまの増え方：' + CURVES[curve2], 820, ty, RED, 16);
  memo('いちばん下の段：回転 ±' + MAXROT[rotIdx] + '°、ずれ ±' + fmtN((MAXROT[rotIdx] / 70) * CELL * 0.5, 1) + ' px', 820, ty + 26, INK, 15);
  if (mark2 >= 0) memo('印の段 ' + mark2 + '：ずれの量 ' + fmtN(amountAt(mark2 / (ROWS - 1), curve2), 2) + '（回転 ±' + fmtN(amountAt(mark2 / (ROWS - 1), curve2) * MAXROT[rotIdx], 1) + '°）', 820, ty + 52, RED, 15);
  else memo('格子をクリックして「無秩序に見えはじめる段」に印をつけよう', 820, ty + 52, DIMC, 14);
  memo('種 ' + seed2 + '　指紋 ' + hex8(hashPolys(elems2.map((e) => [[e.x, e.y], [e.rot, 0]]))) + '　（内側の四角：ずれの量 0.5 を超えたら赤）', 820, ty + 78, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  if (mouseX > GX0 - 20 && mouseX < GX0 + COLS * CELL + 20 && mouseY > GY0 && mouseY < GY0 + ROWS * CELL) mark2 = clampv(Math.round((mouseY - GY0) / CELL), 0, ROWS - 1);
}
function keyPressed() {
  if (key >= '1' && key <= '3') curve2 = +key - 1;
  if (key === UP_ARROW) rotIdx = Math.min(MAXROT.length - 1, rotIdx + 1);
  if (key === DOWN_ARROW) rotIdx = Math.max(0, rotIdx - 1);
  if (key === 'n' || key === 'N') seed2++;
  if (key === 's' || key === 'S') saveCanvas('order_to_disorder_' + seed2, 'png');
  elems2 = makeElems(seed2, curve2, MAXROT[rotIdx]);
  return false;
}

// やってみよう
// 1. 1 2 3 を切りかえて、どこに印をつけたくなるかくらべよう。2 乗や指数だと、上のほうは長く「秩序」のまま
// 2. 友だちにも印をつけてもらおう。人によって「無秩序」の感じ方はちがう？
// 3. 四角の代わりに円や三角にすると、回転は見えなくなる？（squarePolys を書きかえる）
// 4. 下ではなく、真ん中ほど乱れるように amountAt を変えてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hs = (s, k, d) => hashPolys(makeElems(s, k, d).map((e) => [[e.x, e.y], [e.rot, 0]]));
  check('同じ種・同じ設定なら、要素の位置と回転の指紋が同じ', hs(4, 1, 45) === hs(4, 1, 45));
  check('種を変えると指紋が変わる', hs(4, 1, 45) !== hs(5, 1, 45));
  let ok = true;
  for (let k = 0; k < 3; k++) { if (!near(amountAt(0, k), 0, 1e-12) || !near(amountAt(1, k), 1, 1e-12)) ok = false; for (let i = 0; i < 100; i++) if (amountAt((i + 1) / 100, k) < amountAt(i / 100, k)) ok = false; }
  check('3 つの増え方はどれも f(0) = 0、f(1) = 1 で、下へ行くほど減らない', ok);
  let es = makeElems(9, 2, 0), still = es.length === COLS * ROWS && es.every((e) => e.rot === 0 && near(e.x, GX0 + (e.c + 0.5) * CELL, 1e-12) && near(e.y, GY0 + (e.r + 0.5) * CELL, 1e-12));
  check('最大のずれ 0 なら、' + COLS * ROWS + ' 個すべてがぴったり格子の上（乱数を引いても効かない）', still);
  let top = makeElems(9, 0, 70).filter((e) => e.r === 0), bot = makeElems(9, 0, 70).filter((e) => e.r === ROWS - 1);
  check('いちばん上の段はずれ 0、いちばん下の段は回転が ±70° の中にあり、平均の大きさが 0 より大きい', top.length === COLS && top.every((e) => e.rot === 0) && bot.every((e) => Math.abs(e.rot) <= (70 * Math.PI) / 180 + 1e-12) && sumOf(bot.map((e) => Math.abs(e.rot))) / bot.length > 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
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
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
