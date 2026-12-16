// ============================================
// 15 値段の庭 🎨 ─ 種から生まれた点の群れごとに「共有ラベル」を置き、凸包と値段を色と線で描く作品。
// 群れ 1 つ = 花 1 つ。花びらは、凸包を外からむいていった層（外の層 → 中の層）。
// 【古典】層の W（周の半分）は、中へいくほど小さくなる。凸包の中に点を足しても W は変わらない。
// 【主張】花の下の数は、OpenAI のプレプリント（2026 年 11 月）の枠組みでの共有ラベルの値段 W(S) × log N（N = その花の色の数）。
// クリック いちばん近い花に点を足す　N 新しい種　スペース ゆれを止める／再開　L 数を出す／消す　S 画像を保存
// ============================================

const FLOWERS15 = 7;                     // ★ 花の数
const SWAY15 = 0.05;                     // ★ 点のゆれの大きさ
const PALETTE15 = [[10, 108, 138], [204, 126, 8], [112, 84, 150], [30, 130, 90], [190, 70, 60], [70, 100, 170]];
let garden15 = [], seed15 = 1, clock15 = 0, run15 = true, showNum15 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  garden15 = makeGarden15(seed15);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeGarden15(seed) {            // 種から庭を作る：花ごとに中心、点（正規分布）、ラベルの値の数 N、色
  rngPush(9000 + seed); let out = [];
  for (let f = 0; f < FLOWERS15; f++) {
    let cx = -3.2 + (6.4 * (f + 0.5)) / FLOWERS15 + rndRange(-0.25, 0.25), cy = rndRange(-0.35, 0.35) + (f % 2 ? 0.95 : -0.55), spread = rndRange(0.17, 0.3), n = 7 + rndInt(8), pts = [];
    for (let i = 0; i < n; i++) pts.push({ x: cx + spread * randn(), y: cy + spread * randn(), ph: rnd() * 6.283, sp: rndRange(0.4, 1.2) });
    out.push({ cx, cy, pts, labelN: 2 + rndInt(7), col: PALETTE15[rndInt(PALETTE15.length)] });
  }
  rngPop(); return out;
}
function layersOf15(pts) {               // 凸包を外からむいていく：戻り値は層（頂点の列）の列
  let rest = pts.slice(), out = [];
  while (rest.length > 0 && out.length < 8) { let hp = hullOf(rest); out.push(hp); rest = rest.filter((p) => !hp.some((q) => q.x === p.x && q.y === p.y)); }
  return out;
}
function gardenPrice15(gd) { let s = 0; for (let fl of gd) s += halfPerim(fl.pts) * Math.log(fl.labelN); return s; }
function swayed15(fl, t) { return fl.pts.map((p) => ({ x: p.x + SWAY15 * Math.sin(p.ph + t * p.sp), y: p.y + SWAY15 * Math.cos(p.ph * 1.7 + t * p.sp) })); }

function draw() {
  draftBg();
  hudTitle('値段の庭：花 1 つ = 共有ラベル 1 つ', 'クリック いちばん近い花に点を足す　N 新しい種　スペース ゆれを止める／再開　L 数を出す／消す　S 画像を保存');
  stageSet(30, 96, width - 60, height - 166, Math.min((width - 60) / 7.4, (height - 166) / 4.2));
  panelBox(stg.x, stg.y, stg.w, stg.h); stageClip();
  if (run15) clock15 += 0.02;
  let total = 0;
  for (let fl of garden15) {
    let pts = swayed15(fl, clock15), layers = layersOf15(pts), w = halfPerim(pts), c = fl.col; total += w * Math.log(fl.labelN);
    stroke(c[0], c[1], c[2], 120); strokeWeight(2); line(w2sx(fl.cx), w2sy(fl.cy), w2sx(fl.cx + 0.1), w2sy(-2.4));   // くき
    for (let k = 0; k < layers.length; k++) {
      let hp = layers[k]; if (hp.length < 2) { noStroke(); fill(c[0], c[1], c[2]); for (let q of hp) circle(w2sx(q.x), w2sy(q.y), 6); continue; }
      stroke(c[0], c[1], c[2], 230); strokeWeight(k === 0 ? 1 + 0.5 * Math.log(fl.labelN) : 1); fill(c[0], c[1], c[2], 26 + 22 * k);
      beginShape(); for (let q of hp) vertex(w2sx(q.x), w2sy(q.y)); endShape(CLOSE);
    }
    noStroke(); fill(c[0], c[1], c[2]); for (let q of pts) circle(w2sx(q.x), w2sy(q.y), 4);
    if (showNum15) { let low = Math.min(...pts.map((p) => p.y)); fill(...INK); textSize(12); textAlign(CENTER, TOP); text('N = ' + fl.labelN + '　W = ' + fmtN(w, 2), w2sx(fl.cx), w2sy(low) + 8); text('H = ' + fmtN(w * Math.log(fl.labelN), 2), w2sx(fl.cx), w2sy(low) + 24); }
  }
  stageUnclip();
  note('【主張】の枠組みでの庭全体の値段 Σ W(S) × log N = ' + fmtN(total, 3) + '（自然対数）　　種 ' + seed15 + '　　花 ' + garden15.length + '　点 ' + garden15.reduce((s, fl) => s + fl.pts.length, 0), 30, height - 38, INK, 14);
  note('【古典】凸包の中に点を足しても W は変わらない。外に足すと増える。線の太さ = log N', 30, height - 16, CYAN, 13);
  drawSelfTest();
}
function mousePressed() {
  if (!inStage(mouseX, mouseY) || !garden15.length) return;
  let q = { x: s2wx(mouseX), y: s2wy(mouseY) }, bi = 0;
  for (let i = 1; i < garden15.length; i++) if (Math.hypot(garden15[i].cx - q.x, garden15[i].cy - q.y) < Math.hypot(garden15[bi].cx - q.x, garden15[bi].cy - q.y)) bi = i;
  if (garden15[bi].pts.length < 40) garden15[bi].pts.push({ x: q.x, y: q.y, ph: (q.x * 7 + q.y * 3) % 6.283, sp: 0.8 });
}
function keyPressed() {
  if (key === 'n' || key === 'N') { seed15++; garden15 = makeGarden15(seed15); }
  if (key === ' ') run15 = !run15;
  if (key === 'l' || key === 'L') showNum15 = !showNum15;
  if (key === 's' || key === 'S') saveCanvas('hull_garden', 'png');
  return false;
}

// やってみよう
// 1. 花の中をクリックして点を足す。W は変わる？ 花の外をクリックすると？（スペースでゆれを止めるとくらべやすい）
// 2. N で種を変えて、気に入った庭をさがそう。同じ種なら、いつでも同じ庭になる
// 3. ★ FLOWERS15 を 12 に、SWAY15 を 0.15 にしてみよう
// 4. ★ PALETTE15 を自分の色に変えて、S で保存しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeGarden15(3), b = makeGarden15(3), c = makeGarden15(4), st0 = rngState;
  check('同じ種なら同じ庭（点の座標も N も同じ）、ちがう種ならちがう庭。作っても、もとの乱数の位置は変わらない', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c) && rngState === st0 && a.length === FLOWERS15);
  let sum = 0; for (let fl of a) sum += halfPerim(fl.pts) * Math.log(fl.labelN);
  check('庭全体の値段 = 花ごとの W × log N の和（正の数）', near(gardenPrice15(a), sum, 1e-12) && sum > 0);
  let nested = true, cover = true, inner = true, grow = true;
  for (let fl of a) {
    let ly = layersOf15(fl.pts), cnt = 0; for (let k = 0; k < ly.length; k++) { cnt += ly[k].length; if (k > 0 && halfPerim(ly[k]) > halfPerim(ly[k - 1]) + 1e-12) nested = false; }
    if (cnt !== fl.pts.length && ly.length < 8) cover = false;
    let w = halfPerim(fl.pts), hp = hullOf(fl.pts), mid = { x: (hp[0].x + hp[1].x + hp[2].x) / 3, y: (hp[0].y + hp[1].y + hp[2].y) / 3 };
    if (!near(halfPerim(fl.pts.concat([mid])), w, 1e-12)) inner = false;
    if (halfPerim(fl.pts.concat([{ x: fl.cx + 5, y: fl.cy }])) <= w) grow = false;
  }
  check('凸包をむいた層：中の層ほど W が小さい（または同じ）。層の点を合わせると全部の点', nested && cover);
  check('凸包の中に点を足しても W は同じ、遠くに足すと W は増える（7 つの花）', inner && grow);
  check('ゆれ：時刻 0 と時刻 1 で点の位置はちがうが、ずれは SWAY15·√2 以下', swayed15(a[0], 0)[0].x !== swayed15(a[0], 1)[0].x && swayed15(a[0], 1).every((p, i) => Math.hypot(p.x - a[0].pts[i].x, p.y - a[0].pts[i].y) <= SWAY15 * Math.SQRT2 + 1e-12));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
