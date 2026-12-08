// ============================================
// 06 いろいろな良い作品を集める（MAP-Elites）─ 「いちばん良い 1 つ」ではなく、「いろいろな種類ごとのいちばん」を集める探し方。
// 作品は波の模様を白黒にしたもの（遺伝子 12 個 + しきい値）。2 つの軸 = 計算した特徴：密度（黒の割合）と 対称性（左右で同じ画素の割合）。
// 10 × 10 のマスごとに、評価（エッジのほどよさ：細かすぎず、のっぺりしすぎない）がいちばん高い作品を 1 つだけ残す。
// 毎回、残っている作品からランダムに 1 つ選んで変異 → 特徴を計算 → そのマスが空か、今より良ければ入れかえる
// スペース 止める・動かす / ↑↓ 1 コマの試行の数 / N 最初から（種） / マウス マスの作品を大きく / S 保存
// ============================================

const NB6 = 10, RES6 = 24;               // ★ マスの数（各軸）と、作品の画素数
const SYM_LO = 0.4;                      // ★ 対称性の軸の下限（ランダムな白黒はだいたい 0.5 くらい）
const EDGE_GOAL = 0.2;                   // ★ 評価：エッジの割合がこれに近いほど良い
let seed6 = 1, run6 = true, per6 = 20, map6 = [], it6 = 0, qd6 = [], fill6 = [], bufs6 = [];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  for (let i = 0; i < NB6 * NB6; i++) bufs6.push(null);
  restart6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function inkOf(gn) {                    // 白黒の画像（1 = 黒）：遺伝子 0〜11 は波の模様、12 はしきい値
  let n = RES6, out = new Uint8Array(n * n), th = 1.4 * gn[12] - 0.7;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = patVal(gn, (2 * i + 1) / n - 1, (2 * j + 1) / n - 1) > th ? 1 : 0;
  return out;
}
function evalInk(ink) {                 // { d: 密度, s: 対称性, f: 評価 }
  let n = RES6, on = 0, same = 0, ed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = ink[j * n + i]; on += v; if (v === ink[j * n + n - 1 - i]) same++;
    if (i + 1 < n && v !== ink[j * n + i + 1]) ed++; if (j + 1 < n && v !== ink[(j + 1) * n + i]) ed++;
  }
  let e = ed / (2 * n * (n - 1));
  return { d: on / (n * n), s: same / (n * n), f: Math.max(0, 1 - Math.abs(e - EDGE_GOAL) / EDGE_GOAL) };
}
function cellOf(ev) { return [clampv(Math.floor(ev.d * NB6), 0, NB6 - 1), clampv(Math.floor((ev.s - SYM_LO) / (1 - SYM_LO) * NB6), 0, NB6 - 1)]; }
function tryInsert(map, gn) {           // マスが空か、今より評価が高ければ入れる。戻り値：入れたか
  let ev = evalInk(inkOf(gn)), c = cellOf(ev), k = c[1] * NB6 + c[0];
  if (!map[k] || ev.f > map[k].ev.f) { map[k] = { g: gn, ev }; return k; }
  return -1;
}
function qdScore(map) { let s = 0, n = 0; for (let e of map) if (e) { s += e.ev.f; n++; } return [s, n]; }
function restart6() {
  map6 = new Array(NB6 * NB6).fill(null); it6 = 0; qd6 = []; fill6 = [];
  rngPush(seed6); for (let i = 0; i < 30; i++) tryInsert(map6, randGenes(PAT_N + 1)); rngPop();   // 最初はランダムな 30 個
  for (let k = 0; k < bufs6.length; k++) bufs6[k] = null;
}
function iterate6() {                   // 1 回の試行
  rngPush(seed6 * 1000003 + it6 + 1);
  let full = []; for (let k = 0; k < map6.length; k++) if (map6[k]) full.push(k);
  let par = map6[full[rndInt(full.length)]].g, kid = mutateNums(par, 0.25, 0.08);
  rngPop();
  let k = tryInsert(map6, kid); if (k >= 0) bufs6[k] = null; it6++;
}
function cellImg(k) {                   // マスの作品の画像（黒 = 評価で色が変わる）
  if (!bufs6[k]) {
    let e = map6[k], ink = inkOf(e.g), g = makeBuf(RES6, RES6), c = cosPal(0.1 + 0.5 * e.ev.f, 0.55);
    g.loadPixels(); for (let p = 0; p < RES6 * RES6; p++) { let on = ink[p]; g.pixels[4 * p] = on ? 255 * c[0] : 18; g.pixels[4 * p + 1] = on ? 255 * c[1] : 34; g.pixels[4 * p + 2] = on ? 255 * c[2] : 26; g.pixels[4 * p + 3] = 255; } g.updatePixels();
    bufs6[k] = g;
  }
  return bufs6[k];
}

function draw() {
  greenBoard();
  hudTitle('MAP-Elites：「密度 × 対称性」のマスごとに、いちばん良い作品を 1 つずつ集める', 'スペース 止める・動かす　↑↓ 1 コマの試行の数　N 最初から（種）　マウス マスの作品を大きく　S 保存');
  if (run6 && it6 < 20000) { for (let k = 0; k < per6; k++) iterate6(); let q = qdScore(map6); qd6.push(q[0]); fill6.push(q[1]); }
  let gx = 90, gy = 110, cs = 58;
  for (let j = 0; j < NB6; j++) for (let i = 0; i < NB6; i++) {
    let k = j * NB6 + i, x = gx + i * cs, y = gy + (NB6 - 1 - j) * cs;
    noStroke(); fill(...PANEL); rect(x, y, cs - 3, cs - 3, 3);
    if (map6[k]) image(cellImg(k), x, y, cs - 3, cs - 3);
  }
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let i = 0; i <= NB6; i += 2) text(fmtN(i / NB6, 1), gx + i * cs, gy + NB6 * cs + 2);
  textAlign(RIGHT, CENTER); for (let j = 0; j <= NB6; j += 2) text(fmtN(SYM_LO + (1 - SYM_LO) * j / NB6, 2), gx - 6, gy + (NB6 - j) * cs);
  note('→ 密度（黒の割合）', gx + 380, gy + NB6 * cs + 34, INK, 14);
  push(); translate(gx - 52, gy + 340); rotate(-Math.PI / 2); note('↑ 対称性', 0, 0, INK, 14); pop();
  let mi = Math.floor((mouseX - gx) / cs), mj = NB6 - 1 - Math.floor((mouseY - gy) / cs), hk = mi >= 0 && mi < NB6 && mj >= 0 && mj < NB6 ? mj * NB6 + mi : -1;
  // ---- 右
  let px = 720, q = qdScore(map6);
  note('試行 ' + it6 + (run6 ? '' : '（止めている）') + '　1 コマに ' + per6 + ' 回　種 ' + seed6, px, 126, INK, 15);
  note('埋まったマス ' + q[1] + ' / ' + NB6 * NB6 + '　評価の合計（QD スコア）' + fmtN(q[0], 1), px, 152, SUN, 15);
  if (hk >= 0 && map6[hk]) {
    let e = map6[hk]; image(cellImg(hk), px, 172, 200, 200); frameSel(px, 172, 200, 200, SUN, 2);
    note('密度 ' + fmtN(e.ev.d, 2) + '　対称性 ' + fmtN(e.ev.s, 2), px + 220, 200, INK, 14);
    note('評価 ' + fmtN(e.ev.f, 3), px + 220, 224, SUN, 14);
    note('このマスの「チャンピオン」', px + 220, 248, DIMC, 13);
  } else { panelBox(px, 172, 200, 200); note('マスにマウスをのせると', px + 220, 200, DIMC, 13); note('作品を大きく表示', px + 220, 222, DIMC, 13); }
  let g1 = { x: px + 10, y: 420, w: 490, h: 110, x0: 0, x1: Math.max(50, fill6.length), y0: 0, y1: NB6 * NB6 };
  plotAxes(g1, 'コマ', '埋まったマスの数（増えるだけ、減らない）', [0, g1.x1], [0, 50, 100]); drawCurve(g1, fill6, MINT, 2);
  let g2 = { x: px + 10, y: 590, w: 490, h: 110, x0: 0, x1: Math.max(50, qd6.length), y0: 0, y1: Math.max(10, ...qd6.slice(-1)) };
  plotAxes(g2, 'コマ', '評価の合計（QD スコア）：「質 × 多様さ」', [0, g2.x1], [0, Math.round(g2.y1)]); drawCurve(g2, qd6, SUN, 2);
  note('色：評価が高いほど黄色に近い。上の段（対称性 1）は「左右に折る」遺伝子の作品', gx - 50, 760, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run6 = !run6;
  if (key === UP_ARROW) per6 = Math.min(200, per6 * 2);
  if (key === DOWN_ARROW) per6 = Math.max(1, Math.floor(per6 / 2));
  if (key === 'n' || key === 'N') { seed6++; restart6(); }
  if (key === 's' || key === 'S') saveCanvas('map_elites', 'png');
  return false;
}

// やってみよう
// 1. 埋まらないマスはどこ？ そこはなぜ作りにくい？（例：密度 0.9 で対称性 0.5）
// 2. ★ EDGE_GOAL を 0.05 にすると、どんな作品が「良い」になる？ 0.4 では？
// 3. 「いちばん良い 1 つ」だけを探す進化（03）とくらべて、ここで集めたものは何がちがう？
// 4. 軸を別の特徴（例：エッジの量、中心の黒さ）に変えてみよう。evalInk と cellOf を書きかえる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(61); let m = new Array(NB6 * NB6).fill(null), g = randGenes(PAT_N + 1), k = tryInsert(m, g), ev = m[k] ? m[k].ev : null;
  let worse = null, better = null;
  for (let t = 0; t < 4000 && (!worse || !better); t++) {
    let c = mutateNums(g, 0.3, 0.05), e = evalInk(inkOf(c)), cc = cellOf(e);
    if (cc[1] * NB6 + cc[0] === k) { if (e.f < ev.f && !worse) worse = c; if (e.f > ev.f && !better) better = c; }
  }
  rngPop();
  check('空のマスには入る', k >= 0 && m[k].g === g);
  let r1 = worse ? tryInsert(m, worse) : 0;
  check('同じマスに評価の低い作品を入れようとしても、マスは変わらない', worse !== null && r1 === -1 && m[k].g === g);
  let r2 = better ? tryInsert(m, better) : -1;
  check('評価の高い作品なら入れかわる', better !== null && r2 === k && m[k].g === better);
  rngPush(62); let inr = true; for (let t = 0; t < 50; t++) { let e = evalInk(inkOf(randGenes(PAT_N + 1))); if (!(e.d >= 0 && e.d <= 1 && e.s >= 0 && e.s <= 1 && e.f >= 0 && e.f <= 1)) inr = false; }
  let gs = randGenes(PAT_N + 1); gs[0] = 0.9; let es = evalInk(inkOf(gs)); rngPop();
  check('特徴と評価はどれも 0〜1、「左右に折る」遺伝子なら対称性 = 1', inr && es.s === 1);
  let keep = [map6, it6, seed6]; seed6 = 7; restart6(); let mono = true, pq = qdScore(map6), h1;
  for (let t = 0; t < 300; t++) { iterate6(); let q = qdScore(map6); if (q[0] < pq[0] - 1e-12 || q[1] < pq[1]) mono = false; pq = q; }
  h1 = hashQ(map6.map((e) => (e ? e.g : [-1])));
  check('300 回の試行で、埋まったマスも QD スコアも一度も減らない（' + pq[1] + ' マス）', mono && pq[1] > 10);
  restart6(); for (let t = 0; t < 300; t++) iterate6();
  check('同じ種 → 300 回後のマス目全体の指紋が一致', hashQ(map6.map((e) => (e ? e.g : [-1]))) === h1);
  [map6, it6, seed6] = keep;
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
// ---- 波を重ねた模様：遺伝子 = 0〜1 の数 12 個（[0] 左右に折る, [1..9] 波 3 本の 周波数・向き・ずれ, [10] 中心からの波, [11] 色のずれ）
const PAT_N = 12;
function patVal(gn, x, y) {             // (x, y) は −1〜1 → 値は −1〜1
  if (gn[0] > 0.5) x = Math.abs(x);
  let v = 0;
  for (let k = 0; k < 3; k++) { let f = 1 + 11 * gn[1 + 3 * k], th = Math.PI * gn[2 + 3 * k]; v += Math.sin(f * (Math.cos(th) * x + Math.sin(th) * y) + 2 * Math.PI * gn[3 + 3 * k]); }
  v += 2 * gn[10] * Math.sin(10 * gn[10] * Math.hypot(x, y) * 3);
  return Math.tanh(v / 2);
}
function patRender(gn, n) {             // n×n の画像（RGB 0〜1）
  let out = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = patVal(gn, (2 * i + 1) / n - 1, (2 * j + 1) / n - 1), c = cosPal(0.5 + 0.45 * v, gn[11]), o = 3 * (j * n + i);
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
  }
  return out;
}
// ---- 数の遺伝子：0〜1 の数の列をつくる・変異させる
function randGenes(n) { let g = []; for (let i = 0; i < n; i++) g.push(rnd()); return g; }
function mutateNums(gn, rate, sd) {     // 各遺伝子を確率 rate で、ずれ sd（正規分布）だけ動かす（0〜1 に折り返す）。rate 0 なら元のまま
  return gn.map((v) => { if (rnd() >= rate) return v; let u = v + sd * randn(); u = u - Math.floor(u); return u; });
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
