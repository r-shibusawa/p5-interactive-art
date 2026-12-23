// ============================================
// 05 視細胞の並び ─ 網膜の中心（中心窩）では錐体がびっしり並び、周辺へ行くほどまばらになる。
// 錐体は、その場所の明るさを 1 点ずつ取り込むセンサ。間隔 d で並ぶと、1/(2d) より細かい縞は正しく取り込めない（標本化の限界）。
// 限界をこえた縞は、周辺では消えたり、別のあらい縞に化けたりする（エイリアシング）：見かけの細かさ = |f − n/d|（n は f·d に近い整数）
// マウスの左右 縞の細かさ f　← → 見る場所（中心からの角度）　↑↓ 縞の向き　J 並びの乱れ　S 画像を保存
// （ふだんは、眼の光学のぼけと、そのあとの細胞の集め方も細かさを決める。ここは錐体の並びだけの模型。標本化は series05）
// ============================================

const D0_DEG = 1 / 120;                  // ★ 中心窩の錐体の間隔 [°]（1° に約 120 個 → 限界は約 60 本/°）
const E2_DEG = 2.5;                      // ★ 間隔が 2 倍になる場所 [°]（学習用の近似。中心から 10° で 5 倍）
const PATCH5 = 0.5;                      // 正方形の窓の 1 辺 [°]
const VIEWS5 = [0, 5, 15];               // 3 つの窓の場所 [°]
let freq5 = 12, ecc5 = 15, jit5 = true, tilt5 = 0, imgs5 = [], last5 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let k = 0; k < 4; k++) { let im = createImage(200, 200); imgs5.push(im); }
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function coneGap(e) { return D0_DEG * (1 + e / E2_DEG); }                 // 中心から e° の場所の錐体の間隔 [°]
function nyquist5(e) { return 1 / (2 * coneGap(e)); }                     // 正しく取り込める限界 [本/°]
function aliasFreq(f, d) { return Math.abs(f - Math.round(f * d) / d); }  // 間隔 d で取り込んだときの見かけの細かさ
function grating5(x, y, f, th) { return 0.5 + 0.5 * Math.cos(2 * Math.PI * f * (x * Math.cos(th) + y * Math.sin(th))); }
function paintPatch(im, e, f, th, jitter) {   // e° の場所の窓：錐体 1 つ = 1 マス。マスの明るさ = その錐体の位置の明るさ
  let N = 200, ps = PATCH5 / N, d = e < 0 ? 0 : coneGap(e);
  im.loadPixels(); rngPush(500 + Math.round(e * 10));
  let m = d ? Math.ceil(PATCH5 / d) + 1 : 0, cell = new Float64Array(m * m);
  for (let i = 0; i < m * m; i++) { let jx = jitter * (rnd() - 0.5), jy = jitter * (rnd() - 0.5); cell[i] = grating5(((i % m) + 0.5 + jx) * d, (Math.floor(i / m) + 0.5 + jy) * d, f, th); }
  rngPop();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    if (d) v = cell[Math.floor((y * ps) / d) * m + Math.floor((x * ps) / d)];
    else { for (let q = 0; q < 4; q++) v += grating5((x + 0.125 + q * 0.25) * ps, y * ps, f, th) / 4; }   // e < 0：もとの縞（1 画素の中で平均）
    let k = 4 * (y * N + x); im.pixels[k] = 20 + 220 * v; im.pixels[k + 1] = 30 + 176 * v; im.pixels[k + 2] = 34 + 100 * v; im.pixels[k + 3] = 255;
  }
  im.updatePixels();
}

function draw() {
  tankBg();
  hudTitle('視細胞の並び：まばらに取り込むと、縞が別の縞に化ける', 'マウスの左右 縞の細かさ　← → 見る場所　↑↓ 縞の向き　J 並びの乱れ（' + (jit5 ? 'あり：本物に近い' : 'なし：きれいな格子') + '）　S 画像を保存');
  if (mouseX > 0 || mouseY > 0) freq5 = Math.round(clampv(1 + (mouseX / width) * 59, 1, 60) * 2) / 2;
  let sig = [freq5, tilt5, jit5].join();
  if (sig !== last5) { paintPatch(imgs5[0], -1, freq5, tilt5, 0); VIEWS5.forEach((e, k) => paintPatch(imgs5[k + 1], e, freq5, tilt5, jit5 ? 0.6 : 0)); last5 = sig; }
  // ---- 上：4 つの窓
  let gap5 = 24, sz = Math.min(270, (width - 120 - 3 * gap5) / 4), y0 = 122;
  for (let k = 0; k < 4; k++) {
    let x = 60 + k * (sz + gap5); drawingContext.imageSmoothingEnabled = false; image(imgs5[k], x, y0, sz, sz);
    if (k === 0) { note('もとの縞（窓は ' + PATCH5 + '° 四方）', x, y0 - 10, GOLD, 14); note('細かさ f = ' + fmtN(freq5, 1) + ' 本/°', x, y0 + sz + 22, GOLD, 15); continue; }
    let e = VIEWS5[k - 1], ny = nyquist5(e), good = freq5 < ny, edge = freq5 > 0.75 * ny;
    note(e === 0 ? '中心窩（0°）' : '中心から ' + e + '°', x, y0 - 10, INK, 14);
    note('限界 1/(2d) = ' + fmtN(ny, 1) + ' 本/°', x, y0 + sz + 22, INK, 14);
    note(good ? (edge ? '限界に近い（見えにくい）' : '正しく取り込める') : jit5 ? '限界をこえた → 縞がざらざらに' : '限界をこえた → にせの縞 ' + fmtN(aliasFreq(freq5, coneGap(e)), 1) + ' 本/°', x, y0 + sz + 42, good ? (edge ? GOLD : OKC) : CORAL, 13);
  }
  // ---- 左下：1 列の錐体で取り込む（格子が整っているとき）
  let d = coneGap(ecc5), nS = 16, span = nS * d, fa = aliasFreq(freq5, d), ny = nyquist5(ecc5), yg = y0 + sz + 90;
  let g = { x: 60, y: yg, w: Math.min(680, width * 0.55), h: Math.max(100, height - yg - 90), x0: 0, x1: span, y0: -0.12, y1: 1.12 };
  plotAxes(g, '網膜の上の位置 [°]（錐体 ' + nS + ' 個ぶん）', '', [0, span / 2, span].map((v) => +v.toFixed(2)), [0, 1]);
  note('中心から ' + ecc5 + '° の 1 列の錐体（間隔 d = ' + fmtN(d * 60, 2) + '′）', g.x, g.y - 8, INK, 13);
  let xs = [], v1 = [], v2 = []; for (let i = 0; i <= 640; i++) { let x = (span * i) / 640; xs.push(x); v1.push(grating5(x, 0, freq5, 0)); v2.push(grating5(x, 0, fa, 0)); }
  drawCurve(g, v1, [...GOLD, 120], 1.5, xs); if (freq5 > ny) drawCurve(g, v2, CORAL, 2.5, xs);
  for (let k = 0; k <= nS; k++) { noStroke(); fill(...TEAL); ellipse(gX(g, k * d), gY(g, grating5(k * d, 0, freq5, 0)), 9, 9); }
  // ---- 右下：場所ごとの限界
  let rx = g.x + g.w + 70, gr = { x: rx, y: yg, w: Math.max(220, width - rx - 40), h: Math.max(80, g.h - 70), x0: 0, x1: 20, y0: 0, y1: 62 };
  plotAxes(gr, '中心からの角度 [°]', '限界の細かさ [本/°]', [0, 5, 10, 15, 20], [0, 30, 60]);
  let es = [], ns = []; for (let e = 0; e <= 20; e += 0.2) { es.push(e); ns.push(nyquist5(e)); }
  drawCurve(gr, ns, TEAL, 2.5, es); stroke(...GOLD); strokeWeight(1.5); line(gr.x, gY(gr, freq5), gr.x + gr.w, gY(gr, freq5));
  noStroke(); fill(...CORAL); ellipse(gX(gr, ecc5), gY(gr, ny), 11, 11);
  note(freq5 > ny ? 'サンゴ色 = 錐体の点を通る「にせの縞」' + fmtN(fa, 1) + ' 本/°' : '点から、もとの縞がわかる', rx, gr.y + gr.h + 56, freq5 > ny ? CORAL : OKC, 14);
  note('この並びの数字は学習用の近似', rx, gr.y + gr.h + 76, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) ecc5 = Math.max(0, ecc5 - 1);
  if (key === RIGHT_ARROW) ecc5 = Math.min(20, ecc5 + 1);
  if (key === UP_ARROW) tilt5 += Math.PI / 24;
  if (key === DOWN_ARROW) tilt5 -= Math.PI / 24;
  if (key === 'j' || key === 'J') jit5 = !jit5;
  if (key === 's' || key === 'S') saveCanvas('photoreceptor_mosaic', 'png');
  return false;
}

// やってみよう
// 1. マウスを右へ動かして縞を細かくしよう。3 つの窓のうち、どこから先に縞がこわれる？
// 2. J で並びをきれいな格子にすると、にせの縞はどう見える？ 本物の網膜の乱れた並びには、どんな得がある？
// 3. ← → で場所を変え、左下の点とサンゴ色の線を見よう。限界のちょうど 2 倍の細かさでは、何が見える？
// 4. ★ E2_DEG を 1 にすると、限界のグラフはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('中心窩の間隔 1/120° では、限界はちょうど 60 本/°。10° の場所では 1/5 の 12 本/°', near(nyquist5(0), 60, 1e-9) && near(nyquist5(10), 12, 1e-9));
  let mono = true; for (let e = 0; e < 20; e++) if (!(nyquist5(e + 1) < nyquist5(e))) mono = false;
  check('限界は、中心から離れるほど低くなる', mono);
  let d = coneGap(5), same = true, diff = 0;
  for (let f of [25, 33, 41, 57]) for (let k = 0; k < 60; k++) if (!near(grating5(k * d, 0, f, 0), grating5(k * d, 0, aliasFreq(f, d), 0), 1e-9)) same = false;
  for (let k = 0; k < 60; k++) diff = Math.max(diff, Math.abs(grating5((k + 0.5) * d, 0, 33, 0) - grating5((k + 0.5) * d, 0, aliasFreq(33, d), 0)));
  check('限界をこえた縞と、予想した「にせの縞」は、錐体の位置ではまったく同じ値（あいだの位置ではちがう）', same && diff > 0.5);
  let est = (f) => { let best = 0, bp = -1; for (let q = 0; q <= 240; q++) { let fq = (q / 240) * nyquist5(5), a = 0, b = 0; for (let k = 0; k < 200; k++) { let v = grating5(k * d, 0, f, 0) - 0.5; a += v * Math.cos(2 * Math.PI * fq * k * d); b += v * Math.sin(2 * Math.PI * fq * k * d); } let p = a * a + b * b; if (p > bp) { bp = p; best = fq; } } return best; };
  let e1 = est(33), e2 = est(12);
  check('取り込んだ点からさがした細かさ：33 本/° は ' + fmtN(e1, 1) + ' 本/° に化け（予想 ' + fmtN(aliasFreq(33, d), 1) + '）、12 本/° は正しい', near(e1, aliasFreq(33, d), 0.2) && e1 < nyquist5(5) && near(e2, 12, 0.2));
  let inside = true; for (let f = 0.5; f <= 60; f += 0.5) { let a = aliasFreq(f, d); if (a > nyquist5(5) + 1e-9) inside = false; if (f < nyquist5(5) && !near(a, f)) inside = false; }
  check('見かけの細かさはいつも限界以下。限界より下の縞は変わらない', inside);
  check('細かさが 1/d ちょうどだと、縞は消えて一様に見える', near(aliasFreq(1 / d, d), 0) && near(grating5(7 * d, 0, 1 / d, 0), 1));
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
