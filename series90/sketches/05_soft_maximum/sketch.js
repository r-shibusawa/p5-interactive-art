// ============================================
// 05 直和は「やわらかい最大」─ テンソルの直和（別々のブロックに並べる）をとると、値段はどう合わさるか。
// 【古典】シュトラッセンの漸近スペクトル（1988）の点 F は、直和で足し算、テンソル積で掛け算になる。
//          値段を H = τ·log F と書くと、直和の値段は τ·log Σ exp(H_j / τ)（ログ・サム・エクスプ）になる。
//          τ → 0 でふつうの最大、τ が大きいと「τ·log(個数) + 平均」に近づく。τ を「温度」と呼ぶ。
// 【主張】OpenAI のプレプリント（2026 年 11 月）によれば、足が置かれた点の集合 S の広がり W(S) がその温度になる。
// 同じ式は、機械学習のソフトマックスの親戚（シリーズ 67 で扱っている）。
// 棒をドラッグ H_1〜H_3 を変える　← → 温度 W（グラフをドラッグしても）　A 棒を 4 本に／3 本に　R 最初にもどす　S 画像を保存
// ============================================

const WMAX5 = 3;                         // ★ 温度 W の範囲（0〜WMAX5）
const HMAX5 = 2;                         // ★ 棒の高さの上限
let bars5 = [1.2, 0.8, 0.3], temp5 = 1, grab5 = -1, grabW5 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function meanOf5(a) { let s = 0; for (let v of a) s += v; return s / a.length; }
function barBox5() { return { x: 60, y: 150, w: Math.min(420, width * 0.32), h: height - 350 }; }
function graphBox5() { let b = barBox5(), x = b.x + b.w + 90; return { x, y: 150, w: width - x - 50, h: height - 350, x0: 0, x1: WMAX5, y0: 0, y1: HMAX5 + WMAX5 * Math.log(4) }; }

function draw() {
  draftBg();
  hudTitle('直和の値段は「やわらかい最大」：W × log Σ exp(H_j / W)', '棒をドラッグ H_j を変える　← → 温度 W（右のグラフをドラッグしても）　A 棒を 4 本に／3 本に　R 最初にもどす　S 画像を保存');
  let b = barBox5(), g = graphBox5(), n = bars5.length, soft = softMaxW(bars5, temp5), mx = Math.max(...bars5), top = g.y1;
  // ---- 左：棒（直和する部品の値段 H_j）と、合わせた値段
  panelBox(b.x - 30, b.y - 30, b.w + 60, b.h + 70);
  let bw = b.w / (n + 1.6), yOf = (v) => b.y + b.h - (clampv(v, 0, top) / top) * b.h;
  for (let j = 0; j < n; j++) {
    let x = b.x + j * bw * 1.05;
    noStroke(); fill(...CYAN); rect(x, yOf(bars5[j]), bw * 0.8, b.y + b.h - yOf(bars5[j]), 3);
    note('H_' + (j + 1), x + 4, b.y + b.h + 20, INK, 14); note(fmtN(bars5[j], 2), x + 4, yOf(bars5[j]) - 6, CYAN, 13);
  }
  let xs = b.x + n * bw * 1.05 + 10;
  noStroke(); fill(...AMBER); rect(xs, yOf(soft), bw * 0.8, b.y + b.h - yOf(soft), 3);
  note('直和', xs + 4, b.y + b.h + 20, INK, 14); note(fmtN(soft, 3), xs + 4, yOf(soft) - 6, AMBER, 14);
  stroke(...INK); strokeWeight(1); dashOn(); line(b.x - 10, yOf(mx), b.x + b.w + 10, yOf(mx)); dashOff(); note('最大 ' + fmtN(mx, 2), b.x + b.w - 62, yOf(mx) - 8, INK, 12);
  // ---- 右：温度 W を変えたときの直和の値段
  plotAxes(g, '温度 W（足の広がり）', '直和の値段', [0, 1, 2, 3], [0, 2, 4, 6]);
  stroke(...INK); strokeWeight(1); dashOn(); line(g.x, gY(g, mx), g.x + g.w, gY(g, mx)); dashOff();
  stroke(...LINEC); strokeWeight(2); line(gX(g, 0), gY(g, meanOf5(bars5)), gX(g, WMAX5), gY(g, meanOf5(bars5) + WMAX5 * Math.log(n)));   // W·log(個数) + 平均
  let pts = []; for (let k = 0; k <= 150; k++) { let w = (WMAX5 * k) / 150; pts.push([gX(g, w), gY(g, softMaxW(bars5, w))]); }
  stroke(...AMBER); strokeWeight(3); polyline(pts);
  let cx = gX(g, temp5); stroke(...INK); strokeWeight(1); line(cx, g.y, cx, g.y + g.h); noStroke(); fill(...AMBER); circle(cx, gY(g, soft), 11);
  note('W = ' + fmtN(temp5, 2), cx + 8, g.y + 16, INK, 14);
  note('オレンジ：W·log Σ exp(H_j / W)　　破線：最大　　灰色：W·log ' + n + ' + 平均', g.x, g.y + g.h + 54, DIMC, 13);
  // ---- 下の説明
  penAt(60, b.y + b.h + 76, width - 120);
  pen('【古典】W → 0 では最大 ' + fmtN(mx, 3) + ' に、W が大きいと W·log ' + n + ' + 平均（= ' + fmtN(temp5 * Math.log(n) + meanOf5(bars5), 3) + '）に近づく。いつも 最大 ≤ 直和 ≤ 最大 + W·log ' + n + '。');
  pen('たしかめられる例：長さ ' + fmtN(temp5, 2) + ' の線分の両端に置いた、ランク 2 の行列とランク 3 の行列の直和はランク 5 の行列。'
    + fmtN(temp5, 2) + '·log 5 = ' + fmtN(temp5 * Math.log(5), 4) + '、式のほうは ' + fmtN(softMaxW([temp5 * Math.log(2), temp5 * Math.log(3)], temp5), 4) + '。', INK, 14);
  pen('【主張】温度が足の広がり W(S) に等しい、というのがプレプリントの主張。足が 1 点に集まると（W = 0）直和しても値段は増えない。');
  drawSelfTest();
}
function mousePressed() {
  let b = barBox5(), g = graphBox5(), n = bars5.length, bw = b.w / (n + 1.6); grab5 = -1; grabW5 = false;
  for (let j = 0; j < n; j++) { let x = b.x + j * bw * 1.05; if (mouseX >= x - 4 && mouseX <= x + bw * 0.8 + 4 && mouseY >= b.y - 20 && mouseY <= b.y + b.h + 10) grab5 = j; }
  if (grab5 < 0 && mouseX >= g.x - 10 && mouseX <= g.x + g.w + 10 && mouseY >= g.y && mouseY <= g.y + g.h) grabW5 = true;
  mouseDragged();
}
function mouseDragged() {
  let b = barBox5(), g = graphBox5();
  if (grab5 >= 0) bars5[grab5] = clampv(((b.y + b.h - mouseY) / b.h) * g.y1, 0, HMAX5);
  if (grabW5) temp5 = clampv(((mouseX - g.x) / g.w) * WMAX5, 0, WMAX5);
}
function mouseReleased() { grab5 = -1; grabW5 = false; }
function keyPressed() {
  if (key === RIGHT_ARROW) temp5 = clampv(Math.round((temp5 + 0.1) * 10) / 10, 0, WMAX5);
  if (key === LEFT_ARROW) temp5 = clampv(Math.round((temp5 - 0.1) * 10) / 10, 0, WMAX5);
  if (key === 'a' || key === 'A') { if (bars5.length === 3) bars5.push(0.5); else bars5.pop(); }
  if (key === 'r' || key === 'R') { bars5 = [1.2, 0.8, 0.3]; temp5 = 1; }
  if (key === 's' || key === 'S') saveCanvas('soft_maximum', 'png');
  return false;
}

// やってみよう
// 1. W を 0 に近づける。直和の値段はどの棒と同じになる？
// 2. 3 本の棒を同じ高さ 0 にする。直和の値段は W·log 3 になる（共有ラベル D_S(3) の値段そのもの）
// 3. 1 本だけ高くして W を上げていく。低い棒が「効いてくる」のは W がどれくらいから？
// 4. ★ HMAX5 や WMAX5 を変えて、グラフの形をくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hs = [1.2, 0.8, 0.3];
  check('W → 0 でふつうの最大：W = 1e-6 のとき誤差 1e-9 未満、W = 0 ならちょうど最大', near(softMaxW(hs, 1e-6), 1.2, 1e-9) && softMaxW(hs, 0) === 1.2);
  let eq = true; for (let n = 1; n <= 12; n++) for (let w of [0.3, 1, 2.5]) if (!near(softMaxW(new Array(n).fill(0), w), w * Math.log(n), 1e-12)) eq = false;
  check('値段 0 の部品 N 個の直和は W·log N（N = 1〜12、W = 0.3, 1, 2.5）＝ 共有ラベルの値段', eq);
  let bound = true, mono = true;
  rngPush(55);
  for (let t = 0; t < 200; t++) {
    let n = 1 + rndInt(5), v = []; for (let j = 0; j < n; j++) v.push(rndRange(0, 3));
    let w = rndRange(0.01, 4), s = softMaxW(v, w), m = Math.max(...v);
    if (s < m - 1e-12 || s > m + w * Math.log(n) + 1e-12) bound = false;
    if (softMaxW(v, w + 0.5) < s - 1e-12) mono = false;
  }
  rngPop();
  check('最大 ≤ 直和 ≤ 最大 + W·log(個数)（種つきの 200 通り）', bound);
  check('温度 W を上げると直和の値段は下がらない（200 通り）', mono);
  check('W が大きいと W·log(個数) + 平均 に近づく（W = 1e6 で誤差 1e-5 未満）', Math.abs(softMaxW(hs, 1e6) - (1e6 * Math.log(3) + meanOf5(hs))) < 1e-5);
  let mat = true; for (let len of [0.5, 1, 2.2]) for (let r1 = 1; r1 <= 5; r1++) for (let r2 = 1; r2 <= 5; r2++) if (!near(softMaxW([len * Math.log(r1), len * Math.log(r2)], len), len * Math.log(r1 + r2), 1e-12)) mat = false;
  check('行列の直和：ランク r1 と r2 の直和はランク r1 + r2、長さ ℓ の線分で ℓ·log(r1 + r2) = 式の値（75 通り）', mat);
  check('大きな値でもあふれない：H = 5000, 4999、W = 0.5 で有限', isFinite(softMaxW([5000, 4999], 0.5)) && softMaxW([5000, 4999], 0.5) > 5000);
  check('直和の順番を入れかえても同じ', near(softMaxW([0.3, 1.2, 0.8], 0.7), softMaxW(hs, 0.7), 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「置かれたテンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（製図の紙：うすい青灰の地、木炭色の文字、琥珀色と深い青緑）
const BGC = [231, 237, 242];             // 背景（製図の紙）
const INK = [40, 46, 54];                // 文字（木炭色）
const AMBER = [204, 126, 8], CYAN = [10, 108, 138], VIOLET = [112, 84, 150];
const OKC = [30, 130, 90], BADC = [196, 52, 40], DIMC = [100, 110, 122], PANEL = [247, 250, 252], LINEC = [190, 202, 213], GRIDC = [217, 226, 233];
const LN2 = Math.log(2);
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 3 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); textAlign(LEFT, TOP); text(sub, 30, 50, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function draftBg() {                     // 製図の紙：40 ピクセルごとのうすい方眼
  background(...BGC); stroke(...GRIDC); strokeWeight(1);
  for (let x = 0; x < width; x += 40) line(x, 0, x, height);
  for (let y = 0; y < height; y += 40) line(0, y, width, y);
}
function tierCol(s) { return s.indexOf('【主張】') >= 0 ? AMBER : s.indexOf('【読み】') >= 0 ? VIOLET : s.indexOf('【古典】') >= 0 ? CYAN : INK; }
let penX = 0, penY = 0, penW = 380;      // 右の欄に上から順に書くペン（長い文は 1 文字ずつ折り返す）
function penAt(x, y, w) { penX = x; penY = y; penW = w || 380; }
function pen(s, col, sz) {               // 色を省くと、【古典】【主張】【読み】の札に合わせた色
  sz = sz || 14; textSize(sz); textWrap(CHAR); noStroke(); fill(...(col || tierCol(s))); textAlign(LEFT, TOP); textLeading(sz * 1.45);
  text(s, penX, penY, penW);
  let n = 0; for (let part of s.split('\n')) n += Math.max(1, Math.ceil(textWidth(part) / (penW - sz * 0.6)));
  penY += n * sz * 1.45 + 7;
}
function penGap(h) { penY += h === undefined ? 8 : h; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashOn(a, b) { drawingContext.setLineDash([a || 6, b || 5]); }
function dashOff() { drawingContext.setLineDash([]); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ図をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                         // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                       // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function randomPts(n, seed, r) {         // 種から n 個の点（半径 r の正方形の中）
  rngPush(seed); let out = []; for (let i = 0; i < n; i++) out.push({ x: rndRange(-r, r), y: rndRange(-r, r) }); rngPop(); return out;
}
// ---- 平面の幾何の道具：凸包、周の半分 W(S)、支持関数、コピーの値段
function crossZ(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }   // 正なら o→a→b は左回り
function hullOf(pts) {                   // 凸包（単調連鎖法）。左回りの頂点の列。1 点なら 1 個、一直線なら両端の 2 個
  let p = pts.map((q) => ({ x: q.x, y: q.y })).sort((a, b) => a.x - b.x || a.y - b.y);
  p = p.filter((q, i) => i === 0 || q.x !== p[i - 1].x || q.y !== p[i - 1].y);
  if (p.length < 3) return p;
  let lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && crossZ(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && crossZ(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function halfPerim(pts) {                // W(S) = 凸包の周の半分。線分ならその長さ（周 = 往復）、1 点なら 0
  let h = hullOf(pts); if (h.length < 2) return 0;
  if (h.length === 2) return Math.hypot(h[1].x - h[0].x, h[1].y - h[0].y);
  let s = 0; for (let i = 0; i < h.length; i++) { let a = h[i], b = h[(i + 1) % h.length]; s += Math.hypot(b.x - a.x, b.y - a.y); }
  return s / 2;
}
function supportFn(pts, th) {            // 支持関数 h_S(θ) = 方向 θ にいちばん進んだ点の「進み具合」（内積の最大）
  let c = Math.cos(th), s = Math.sin(th), m = -Infinity;
  for (let q of pts) { let v = q.x * c + q.y * s; if (v > m) m = v; }
  return m;
}
function widthByIntegral(pts, n) {       // W(S) = (1/2)·∫ h_S(θ) dθ（0〜2π）を n 個の方向の和で
  let s = 0; for (let k = 0; k < n; k++) s += supportFn(pts, (2 * Math.PI * (k + 0.5)) / n);
  return (s * Math.PI) / n;
}
function copyCostW(pts, q) { return halfPerim(pts.concat([q])) - halfPerim(pts); }   // W(S ∪ {x}) − W(S)
function copyByIntegral(pts, q, n) {     // 同じものを (1/2)·∫ (x·P − h_S(P))₊ dθ で（はみ出した分だけを足す）
  let s = 0;
  for (let k = 0; k < n; k++) { let th = (2 * Math.PI * (k + 0.5)) / n, e = q.x * Math.cos(th) + q.y * Math.sin(th) - supportFn(pts, th); if (e > 0) s += e; }
  return (s * Math.PI) / n;
}
function softMaxW(hs, w) {               // やわらかい最大：w·log Σ exp(h_j / w)。w = 0 ならふつうの最大
  let m = Math.max(...hs); if (!(w > 0)) return m;
  let s = 0; for (let h of hs) s += Math.exp((h - m) / w);   // 最大を引いてから計算（あふれないように）
  return m + w * Math.log(s);
}
function gaussWidthMC(pts, n, seed) {    // W(S) = √(2π)·E[max ⟨g, x⟩] を乱数 n 個で。戻り値：平均と標準誤差
  rngPush(seed); let s = 0, s2 = 0, k = Math.sqrt(2 * Math.PI);
  for (let i = 0; i < n; i++) { let gx = randn(), gy = randn(), m = -Infinity; for (let q of pts) { let v = gx * q.x + gy * q.y; if (v > m) m = v; } m *= k; s += m; s2 += m * m; }
  rngPop(); let mean = s / n;
  return { mean, se: Math.sqrt(Math.max(0, s2 / n - mean * mean) / n) };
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
function polyline(pts) {                 // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
