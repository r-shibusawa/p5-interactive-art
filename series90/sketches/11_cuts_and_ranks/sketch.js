// ============================================
// 11 カットで長さを測る ─ 平面を 1 本の直線で 2 つに切る（カット）。テンソルを「こちら側の足」と「あちら側の足」に分けると
// 行列になり、そのランクが測れる。ワイヤー（2 値）は、両端が分かれたときだけランク 2、そうでなければランク 1。
// 【古典】直線をまんべんなく動かして log₂(ランク) を平均すると、「両端が分かれる直線の量」= 長さが出る（クロフトンの考え方）。
//          共有ラベルなら、S を分ける直線の量 = 周の半分 W(S)。
// 【古典】でも「カットごとのランクの幾何平均」は、直和で足し算にならない。正方形の 4 隅で、横のワイヤー U と縦のワイヤー V は
//          縦・横の 2 つのカットでランクが (2, 1) と (1, 2)。幾何平均はどちらも √2。直和 U ⊕ V は (3, 3) で幾何平均 3。2√2 ではない。
//          （この例は一次資料 ─ OpenAI のプレプリント（2026 年 11 月）の導入部 ─ にある数値を再計算したもの）
// 【主張】だから直和でも足し算になる「本物のスペクトルの点」が必要で、それが存在する、というのがプレプリントの主張。
// ドラッグ 点を動かす　T 2 点（ワイヤー）／3 点（共有ラベル）　スペース 直線の動きを止める／再開　N 新しい種　S 画像を保存
// ============================================

const NDIR11 = 360;                      // ★ 直線の方向の数（0°〜180°）
const STEP11 = 0.004;                    // ★ 直線をずらす幅
const NSHOW11 = 46;                      // 画面に描く直線の数
let sitePts11 = [{ x: -0.9, y: -0.4 }, { x: 0.8, y: 0.5 }, { x: -0.2, y: 1.0 }], three11 = false, seed11 = 1, phase11 = 0, run11 = true, grab11 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function cutCount11(pts, nd, dt) {       // S を 2 つに分ける直線を数える：方向 nd 個 × ずらす幅 dt の格子。戻り値 = (1/2)·Σ(分ける直線の数)·dt·(π/nd)
  let total = 0;
  for (let k = 0; k < nd; k++) {
    let th = (Math.PI * (k + 0.5)) / nd, c = Math.cos(th), s = Math.sin(th), lo = Infinity, hi = -Infinity;
    for (let p of pts) { let v = p.x * c + p.y * s; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    total += Math.floor(hi / dt - 0.5) - Math.floor(lo / dt - 0.5);   // しきい値 (j + 1/2)·dt が lo と hi のあいだにある j の数
  }
  return (total * dt * Math.PI) / nd / 2;
}
function squareExample11() {             // 正方形の 4 隅 A(左下) B(右下) C(右上) D(左上)。U = A–B のワイヤー、V = A–D のワイヤー
  let uT = [{ ix: [0, 0, 0, 0] }, { ix: [1, 1, 0, 0] }], uD = [2, 2, 1, 1];
  let vT = [{ ix: [0, 0, 0, 0] }, { ix: [1, 0, 0, 1] }], vD = [2, 1, 1, 2];
  let sT = uT.concat(vT.map((t) => ({ ix: t.ix.map((v, k) => v + uD[k]) }))), sD = uD.map((d, k) => d + vD[k]);   // 直和：どの点でも別のブロックに置く
  let vert = [0, 3], horiz = [0, 1];     // 縦の線は {A, D} と {B, C} を、横の線は {A, B} と {C, D} を分ける
  return { u: [flatRank(uT, uD, vert), flatRank(uT, uD, horiz)], v: [flatRank(vT, vD, vert), flatRank(vT, vD, horiz)], sum: [flatRank(sT, sD, vert), flatRank(sT, sD, horiz)] };
}
let square11 = null;

function draw() {
  draftBg();
  hudTitle('カットで長さを測る：直線で切って、ランクを数える', 'ドラッグ 点を動かす　T 2 点（ワイヤー）／3 点（共有ラベル）　スペース 直線の動きを止める／再開　N 新しい種　S 画像を保存');
  stageSet(30, 96, width * 0.52, height - 140, Math.min(width * 0.52, height - 140) / 4.4);
  stageFrame(); stageClip();
  if (!square11) square11 = squareExample11();
  if (run11) phase11 += 0.002;
  let pts = three11 ? sitePts11 : sitePts11.slice(0, 2), nSplit = 0;
  rngPush(4000 + seed11);
  for (let j = 0; j < NSHOW11; j++) {    // 種から決まる直線：方向 th、原点からのずれ t（ゆっくり動く）
    let th = rnd() * Math.PI, t = ((rnd() * 2 - 1 + phase11 * (j % 2 ? 1 : -1)) % 1 + 1) % 1 * 5 - 2.5, c = Math.cos(th), s = Math.sin(th);
    let lo = Infinity, hi = -Infinity; for (let p of pts) { let v = p.x * c + p.y * s; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    let split = t > lo && t < hi; if (split) nSplit++;
    stroke(...(split ? AMBER : LINEC)); strokeWeight(split ? 2 : 1); line(w2sx(t * c + 6 * s), w2sy(t * s - 6 * c), w2sx(t * c - 6 * s), w2sy(t * s + 6 * c));
  }
  rngPop();
  if (three11) drawHullShape(pts, CYAN, 40); else drawWire(pts[0], pts[1], CYAN, 5);
  for (let p of pts) drawSite(p, PANEL, '', 16);
  stageUnclip();
  // ---- 右の欄
  let px = stg.x + stg.w + 24; penAt(px, 100, width - px - 30);
  let est = cutCount11(pts, NDIR11, STEP11), w = halfPerim(pts);
  pen('オレンジの直線：' + (three11 ? '3 点を 2 つに分ける' : '両端を分ける') + '（ランク 2）。灰色：分けない（ランク 1）。いま ' + nSplit + ' / ' + NSHOW11 + ' 本', INK, 14);
  pen('【古典】直線を全部数える（' + NDIR11 + ' 方向 × 幅 ' + STEP11 + ' ずつ）');
  pen('log₂(ランク) の合計 × 重み = ' + fmtN(est, 4), AMBER, 20);
  pen((three11 ? '周の半分 W(S) = ' : 'ワイヤーの長さ = ') + fmtN(w, 4), CYAN, 20);
  penGap(14);
  pen('【古典】正方形の 4 隅の例（一次資料の数値を再計算）');
  let rowsT = [['', '縦に切る', '横に切る', '幾何平均'], ['横のワイヤー U', square11.u[0], square11.u[1], '√' + square11.u[0] * square11.u[1]], ['縦のワイヤー V', square11.v[0], square11.v[1], '√' + square11.v[0] * square11.v[1]], ['直和 U ⊕ V', square11.sum[0], square11.sum[1], '√' + square11.sum[0] * square11.sum[1] + ' = 3']];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) note('' + rowsT[r][c], px + [0, 128, 204, 280][c], penY + 16 + r * 24, r === 0 ? DIMC : r === 3 ? AMBER : INK, 14);
  penGap(4 * 24 + 10);
  pen('足し算になるなら √2 + √2 = 2√2 ≈ 2.828 のはず。でも直和は 3。カットのランクを平均するだけでは、直和で足し算になる量は作れない。', INK, 14);
  pen('【主張】直和でも足し算になり、しかもワイヤーが長さになる量が存在する、というのがプレプリントの主張。');
  drawSelfTest();
}
function mousePressed() { grab11 = grabPoint(three11 ? sitePts11 : sitePts11.slice(0, 2), mouseX, mouseY, 20); }
function mouseDragged() { if (grab11 >= 0) movePoint(sitePts11[grab11], mouseX, mouseY); }
function mouseReleased() { grab11 = -1; }
function keyPressed() {
  if (key === 't' || key === 'T') three11 = !three11;
  if (key === ' ') run11 = !run11;
  if (key === 'n' || key === 'N') seed11++;
  if (key === 's' || key === 'S') saveCanvas('cuts_and_ranks', 'png');
  return false;
}

// やってみよう
// 1. 2 点を近づけると、オレンジの直線（両端を分ける直線）は減る。長さとオレンジの本数は比例している？
// 2. T で 3 点にする。3 点を分ける直線の量は、周の半分になる。3 点を一直線に並べると？
// 3. 表の直和の行はなぜ (3, 3)？ 縦に切ると U はランク 2、V はランク 1。別々のブロックなので 2 + 1
// 4. ★ STEP11 を 0.1 にすると（直線をあらく動かす）、数えた値はどれくらいずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0, worst3 = 0;
  for (let s = 1; s <= 12; s++) { let p = randomPts(3, 70 + s, 1.5); worst = Math.max(worst, Math.abs(cutCount11(p.slice(0, 2), 720, 0.0005) - ptDist(p[0], p[1]))); worst3 = Math.max(worst3, Math.abs(cutCount11(p, 720, 0.0005) - halfPerim(p))); }
  check('両端を分ける直線を数えると線分の長さになる（種つきの 12 本、720 方向 × 幅 0.0005、誤差 1e-3 未満）', worst < 1e-3);
  check('3 点を分ける直線を数えると周の半分になる（12 通り、誤差 1e-3 未満）', worst3 < 1e-3);
  check('1 点だけなら、分ける直線は 0 本', cutCount11([{ x: 0.3, y: 0.4 }], 720, 0.0005) === 0);
  let q = squareExample11();
  check('正方形の例：U のランクは (縦, 横) = (2, 1)、V は (1, 2)（BigInt の消去法）', q.u.join() === '2,1' && q.v.join() === '1,2');
  check('直和 U ⊕ V のランクは (3, 3) = (2 + 1, 1 + 2)', q.sum.join() === '3,3');
  check('幾何平均の 2 乗：U は 2、V は 2、直和は 9。足し算なら (2√2)² = 8 のはずで、9 ≠ 8（整数で比較）', q.u[0] * q.u[1] === 2 && q.v[0] * q.v[1] === 2 && q.sum[0] * q.sum[1] === 9 && q.sum[0] * q.sum[1] !== 8);
  let wire = [{ ix: [0, 0] }, { ix: [1, 1] }];
  check('ワイヤー（2 値）：両端を分けるとランク 2、分けない（全部が片側）とランク 1', flatRank(wire, [2, 2], [0]) === 2 && flatRank(wire, [2, 2], [0, 1]) === 1);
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
// ---- 舞台：世界の座標（y は上向き）と画面の座標の変換、点をつかむ道具
let stg = { x: 30, y: 100, w: 780, h: 640, sc: 150, cx: 0, cy: 0 };
function stageSet(x, y, w, h, sc, cx, cy) { stg = { x, y, w, h, sc, cx: cx || 0, cy: cy || 0 }; }
function w2sx(x) { return stg.x + stg.w / 2 + (x - stg.cx) * stg.sc; }
function w2sy(y) { return stg.y + stg.h / 2 - (y - stg.cy) * stg.sc; }
function s2wx(px) { return (px - stg.x - stg.w / 2) / stg.sc + stg.cx; }
function s2wy(py) { return -(py - stg.y - stg.h / 2) / stg.sc + stg.cy; }
function inStage(px, py) { return px >= stg.x && px <= stg.x + stg.w && py >= stg.y && py <= stg.y + stg.h; }
function stageFrame(unitNote) {          // 枠と、長さ 1 のものさし
  panelBox(stg.x, stg.y, stg.w, stg.h);
  let x0 = stg.x + 16, y0 = stg.y + stg.h - 16;
  stroke(...DIMC); strokeWeight(2); line(x0, y0, x0 + stg.sc, y0); line(x0, y0 - 5, x0, y0 + 5); line(x0 + stg.sc, y0 - 5, x0 + stg.sc, y0 + 5);
  note(unitNote || '長さ 1', x0 + stg.sc + 8, y0 + 4, DIMC, 12);
}
function stageClip() { push(); drawingContext.beginPath(); drawingContext.rect(stg.x, stg.y, stg.w, stg.h); drawingContext.clip(); }   // 舞台の外には描かない
function stageUnclip() { pop(); }
function grabPoint(list, mx, my, r) {    // マウスにいちばん近い点の番号（r ピクセル以内。なければ −1）
  let bi = -1, bd = (r || 18) * (r || 18);
  for (let i = 0; i < list.length; i++) { let dx = w2sx(list[i].x) - mx, dy = w2sy(list[i].y) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
  return bi;
}
function movePoint(p, mx, my) {          // 点をマウスの位置へ（舞台の外には出さない）
  p.x = s2wx(clampv(mx, stg.x + 12, stg.x + stg.w - 12)); p.y = s2wy(clampv(my, stg.y + 12, stg.y + stg.h - 12));
}
function drawSite(p, col, lbl, r) {      // 点（足を置く場所）
  stroke(...INK); strokeWeight(1.5); fill(...(col || PANEL)); circle(w2sx(p.x), w2sy(p.y), r || 16);
  if (lbl) { noStroke(); fill(...INK); textSize(14); textAlign(LEFT, BASELINE); text(lbl, w2sx(p.x) + 11, w2sy(p.y) - 9); }
}
function drawHullShape(pts, col, a) {    // 凸包をうすく塗り、ふちを破線で
  let h = hullOf(pts); if (h.length < 2) return;
  if (h.length >= 3) { noStroke(); fill(col[0], col[1], col[2], a === undefined ? 40 : a); beginShape(); for (let q of h) vertex(w2sx(q.x), w2sy(q.y)); endShape(CLOSE); }
  stroke(...col); strokeWeight(2); dashOn(7, 5);
  for (let i = 0; i < (h.length === 2 ? 1 : h.length); i++) { let u = h[i], v = h[(i + 1) % h.length]; line(w2sx(u.x), w2sy(u.y), w2sx(v.x), w2sy(v.y)); }
  dashOff();
}
function drawWire(a, b, col, wt) { stroke(...col); strokeWeight(wt || 4); line(w2sx(a.x), w2sy(a.y), w2sx(b.x), w2sy(b.y)); }
function ptDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
// ---- 整数の行列のランク（BigInt で分数を使わない消去法。誤差なし）
// ランク = 「独立な行の数」。0 でない行を 1 つ選び、ほかの行からその何倍かを引いて 0 を作る、をくり返して数える
function rankBig(rows) {
  let m = rows.map((r) => r.map((v) => BigInt(v))), rk = 0, nc = m.length ? m[0].length : 0;
  for (let c = 0; c < nc && rk < m.length; c++) {
    let p = -1; for (let i = rk; i < m.length; i++) if (m[i][c] !== 0n) { p = i; break; }
    if (p < 0) continue;
    let tmp = m[p]; m[p] = m[rk]; m[rk] = tmp;
    for (let i = rk + 1; i < m.length; i++) if (m[i][c] !== 0n) { let a = m[i][c], b = m[rk][c]; for (let j = c; j < nc; j++) m[i][j] = m[i][j] * b - m[rk][j] * a; }
    rk++;
  }
  return rk;
}
function flatRank(terms, dims, side) {   // テンソル（項の列 [{ ix: 各足の番号, c: 係数 }]）を、足の組 side とそれ以外に分けて行列にしたランク
  let rest = dims.map((d, i) => i).filter((i) => side.indexOf(i) < 0), nr = 1, nc = 1;
  for (let i of side) nr *= dims[i]; for (let i of rest) nc *= dims[i];
  let m = []; for (let r = 0; r < nr; r++) m.push(new Array(nc).fill(0n));
  for (let t of terms) { let r = 0, c = 0; for (let i of side) r = r * dims[i] + t.ix[i]; for (let i of rest) c = c * dims[i] + t.ix[i]; m[r][c] += BigInt(t.c === undefined ? 1 : t.c); }
  return rankBig(m);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
