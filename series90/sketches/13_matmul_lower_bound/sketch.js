// ============================================
// 13 値段から下界 ─ 行列の積のテンソル ⟨l, m, n⟩ は、三角形の 3 辺に置いた 3 本のワイヤー（l 値、m 値、n 値）のテンソル積。
// 【主張】OpenAI のプレプリント（2026 年 11 月）の枠組みでは、その値段は a·log l + b·log m + c·log n（a, b, c は辺の長さ）。
//          R 回の掛け算で計算できるなら、3 頂点の共有ラベル D(R) から点ごとの写像で作れるので、値段は W·log R 以下。
//          つまり log R ≥ (a·log l + b·log m + c·log n) / W、W = (a + b + c)/2。正方行列 ⟨s,s,s⟩ ならどんな三角形でも R ≥ s²。
// 【古典】R ≥ s² そのものは昔から知られている当たり前の下界（頂点ごとのランクから出る）。ここでは同じものが幾何から出てくる。
//          三角形の形を変えても、この下界は max(lm, mn, nl) をこえない（つぶれた三角形でちょうど届く）。
// 【主張】同じ公開の中に「行列乗算の指数は 9/4 である」という題の原稿がある（主張。それ以前に広く認められていた上界は ω < 2.3714）。
// ドラッグ 頂点を動かす　1 2 3 辺をえらぶ　↑↓ その辺の値の数　E 3 辺を同じ数に　R 正三角形にもどす　S 画像を保存
// ============================================

const DMAX13 = 12;                       // ★ 値の数の上限
let triPts13 = [], dims13 = [2, 2, 2], edge13 = 0, grab13 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  triPts13 = equilateral13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function equilateral13() { let h = Math.sqrt(3) / 2; return [{ x: -0.5, y: -h / 3 }, { x: 0.5, y: -h / 3 }, { x: 0, y: (2 * h) / 3 }]; }
function edgeLens13(t) { return [ptDist(t[0], t[1]), ptDist(t[1], t[2]), ptDist(t[2], t[0])]; }
function mmPrice13(t, d) { let e = edgeLens13(t); return e[0] * Math.log(d[0]) + e[1] * Math.log(d[1]) + e[2] * Math.log(d[2]); }   // 3 本のワイヤーの値段の和
function logBound13(t, d) { let w = halfPerim(t); return w > 0 ? mmPrice13(t, d) / w : 0; }   // log R の下界
function flatBound13(d) { return Math.max(d[0] * d[1], d[1] * d[2], d[2] * d[0]); }           // 頂点ごとのランクからの下界 max(lm, mn, nl)

function draw() {
  draftBg();
  hudTitle('値段から下界：⟨' + dims13.join(', ') + '⟩ を計算する掛け算の回数 R', 'ドラッグ 頂点を動かす　1 2 3 辺をえらぶ　↑↓ その辺の値の数　E 3 辺を同じ数に　R 正三角形にもどす　S 画像を保存');
  stageSet(30, 96, width * 0.5, height - 140, Math.min(width * 0.5, height - 140) / 2.2);
  stageFrame(); stageClip();
  let cols = [AMBER, CYAN, VIOLET], e = edgeLens13(triPts13), nm = ['l', 'm', 'n'];
  drawHullShape(triPts13, DIMC, 20);
  for (let k = 0; k < 3; k++) {
    let a = triPts13[k], b = triPts13[(k + 1) % 3];
    drawWire(a, b, cols[k], k === edge13 ? 8 : 4);
    let gx = (w2sx(triPts13[0].x) + w2sx(triPts13[1].x) + w2sx(triPts13[2].x)) / 3, gy = (w2sy(triPts13[0].y) + w2sy(triPts13[1].y) + w2sy(triPts13[2].y)) / 3;
    let mx = (w2sx(a.x) + w2sx(b.x)) / 2, my = (w2sy(a.y) + w2sy(b.y)) / 2, od = Math.max(1, Math.hypot(mx - gx, my - gy)); mx += ((mx - gx) / od) * 30; my += ((my - gy) / od) * 24;   // ラベルは三角形の外側へ
    noStroke(); fill(...PANEL); rect(mx - 58, my - 13, 116, 24, 5);
    fill(...cols[k]); textSize(14); textAlign(CENTER, CENTER); text(nm[k] + ' = ' + dims13[k] + '（長さ ' + fmtN(e[k], 2) + '）', mx, my);
  }
  for (let k = 0; k < 3; k++) drawSite(triPts13[k], PANEL, '', 16);
  stageUnclip();
  // ---- 右の欄
  let px = stg.x + stg.w + 24; penAt(px, 100, width - px - 30);
  let w = halfPerim(triPts13), pr = mmPrice13(triPts13, dims13), lb = Math.exp(logBound13(triPts13, dims13)), fb = flatBound13(dims13);
  pen('【主張】の枠組みでの値段（自然対数）');
  pen('⟨l,m,n⟩ = ワイヤー 3 本：Σ 長さ × log（値の数）= ' + fmtN(pr, 4), INK, 15);
  pen('共有ラベル D(R)：W × log R = ' + fmtN(w, 4) + ' × log R', INK, 15);
  pen('写像は値段を上げない → ' + fmtN(pr, 3) + ' ≤ ' + fmtN(w, 3) + '·log R', DIMC, 14);
  pen('R ≥ ' + fmtN(lb, 3), AMBER, 26);
  pen('= l^(2a/周) × m^(2b/周) × n^(2c/周)　（指数 ' + e.map((v) => fmtN(w > 0 ? v / w : 0, 2)).join('、') + '、合計 2）', DIMC, 13);
  penGap();
  pen('【古典】頂点ごとのランクからの下界 max(lm, mn, nl) = ' + fb);
  pen(lb > fb - 1e-9 ? '幾何からの下界がこれに届いている。' : '幾何からの下界はこれより小さい（' + fmtN(lb, 3) + ' ≤ ' + fb + '）。三角形をつぶすと近づく。', DIMC, 13);
  penGap();
  if (dims13[0] === dims13[1] && dims13[1] === dims13[2]) pen('正方行列 s = ' + dims13[0] + '：どんな形の三角形でも R ≥ s² = ' + dims13[0] * dims13[0] + '。定義どおりの計算は s³ = ' + Math.pow(dims13[0], 3) + ' 回' + (dims13[0] === 2 ? '、シュトラッセン（1969）は 7 回。' : '。'), INK, 14);
  else pen('E を押すと 3 辺を同じ数（正方行列）にそろえる。', DIMC, 13);
  pen('【主張】同じ公開の中に「行列乗算の指数は 9/4 である」という題の原稿がある。これは主張で、査読を経ていない。それ以前に広く認められていた上界は ω < 2.3714（2024 年）。');
  drawSelfTest();
}
function mousePressed() { grab13 = grabPoint(triPts13, mouseX, mouseY, 20); }
function mouseDragged() { if (grab13 >= 0) movePoint(triPts13[grab13], mouseX, mouseY); }
function mouseReleased() { grab13 = -1; }
function keyPressed() {
  if (key >= '1' && key <= '3') edge13 = +key - 1;
  if (key === UP_ARROW) dims13[edge13] = Math.min(DMAX13, dims13[edge13] + 1);
  if (key === DOWN_ARROW) dims13[edge13] = Math.max(1, dims13[edge13] - 1);
  if (key === 'e' || key === 'E') dims13 = [dims13[edge13], dims13[edge13], dims13[edge13]];
  if (key === 'r' || key === 'R') triPts13 = equilateral13();
  if (key === 's' || key === 'S') saveCanvas('matmul_lower_bound', 'png');
  return false;
}

// やってみよう
// 1. E で正方行列にして、頂点を動かす。R ≥ s² は三角形の形によらない。なぜ？（値段も W も周に比例するから）
// 2. l = 2, m = 3, n = 4 にする。正三角形での下界は？ 頂点を動かして、下界がいちばん大きくなる形をさがそう
// 3. 三角形をつぶして一直線にすると、下界は max(lm, mn, nl) のどれかに近づく。どの辺を長くするとどれになる？
// 4. n = 1 にすると ⟨l, m, 1⟩（ベクトルの外積）。下界 lm に届く形は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let eq = equilateral13(), ok = true;
  for (let s = 2; s <= 8; s++) if (!near(Math.exp(logBound13(eq, [s, s, s])), s * s, 1e-9 * s * s) || !near(mmPrice13(eq, [s, s, s]), 3 * Math.log(s), 1e-12)) ok = false;
  check('正三角形：⟨s,s,s⟩ の値段は 3·log s、3·log s ≤ (3/2)·log R から R ≥ s²（s = 2〜8）', ok);
  let anyShape = true, below = true;
  rngPush(88);
  for (let t = 0; t < 60; t++) {
    let tri = [{ x: rndRange(-1, 1), y: rndRange(-1, 1) }, { x: rndRange(-1, 1), y: rndRange(-1, 1) }, { x: rndRange(-1, 1), y: rndRange(-1, 1) }], s = 2 + rndInt(7);
    if (!near(Math.exp(logBound13(tri, [s, s, s])), s * s, 1e-9 * s * s)) anyShape = false;
    let d = [1 + rndInt(9), 1 + rndInt(9), 1 + rndInt(9)]; if (Math.exp(logBound13(tri, d)) > flatBound13(d) * (1 + 1e-9)) below = false;
  }
  rngPop();
  check('三角形の形を変えても ⟨s,s,s⟩ の下界は s²（種つきの 60 個の三角形）', anyShape);
  check('幾何からの下界 ≤ max(lm, mn, nl)（60 通り）', below);
  let flat = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }];   // 辺 a = 0、b = c = 1 のつぶれた三角形
  check('つぶれた三角形（a = 0, b = c）では下界 = m × n ちょうど（l = 2, m = 3, n = 4 で 12）', near(Math.exp(logBound13(flat, [2, 3, 4])), 12, 1e-9));
  check('s = 2 のとき下界 4 ≤ 7（シュトラッセンの回数）≤ 8（定義どおり）', Math.exp(logBound13(eq, [2, 2, 2])) <= 7 + 1e-9 && 7 <= 8);
  check('値の数が 1 の辺は値段に効かない：⟨l, m, 1⟩ の値段 = a·log l + b·log m', near(mmPrice13(eq, [3, 5, 1]), Math.log(3) + Math.log(5), 1e-12));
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
