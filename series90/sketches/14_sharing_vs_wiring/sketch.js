// ============================================
// 14 共有と配線のちがい ─ 同じ 1 ビットを n 個の点に届けたい。方法は 2 つ。
// (A) ワイヤーでつなぐ：点どうしを線で結ぶ。中継点を自由に足してよいときの最短がシュタイナー木、足さないときの最短が最小全域木。
// (B) 共有ラベル：全部の点が同じラベルを持つテンソルをそのまま使う。
// 【古典】周の半分 ≤ シュタイナー木 ≤ 最小全域木。（木を 1 周なぞる道は長さが木の 2 倍で、全部の点を囲むので凸包の周以上）
//          3 点のシュタイナー木は、3 つの角がどれも 120° 未満ならフェルマー点（3 点を 120° ずつで見こむ点）で枝分かれする。
//          1 辺 1 の正三角形：1.5 < √3 ≈ 1.732 < 2。
// 【主張】OpenAI のプレプリント（2026 年 11 月）によれば、共有ラベルの値段は 周の半分 × log N。どんな配線よりも安い（か等しい）。
// ドラッグ 点を動かす　3 4 5 点の数　N 新しい種　E 正三角形　S 画像を保存
// ============================================

let sitePts14 = [], seed14 = 1, grab14 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sitePts14 = equilateral14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function equilateral14() { let h = Math.sqrt(3) / 2; return [{ x: -0.5, y: -h / 3 }, { x: 0.5, y: -h / 3 }, { x: 0, y: (2 * h) / 3 }]; }

function mstOf14(pts) {                  // 最小全域木（プリム法）：戻り値 { len, edges: [[i, j], …] }
  let n = pts.length, used = [true], best = [], from = [], edges = [], len = 0;
  for (let i = 1; i < n; i++) { used.push(false); best.push(0); from.push(0); }
  for (let i = 0; i < n; i++) { best[i] = ptDist(pts[0], pts[i]); from[i] = 0; }
  for (let k = 1; k < n; k++) {
    let bi = -1; for (let i = 0; i < n; i++) if (!used[i] && (bi < 0 || best[i] < best[bi])) bi = i;
    used[bi] = true; len += best[bi]; edges.push([from[bi], bi]);
    for (let i = 0; i < n; i++) if (!used[i] && ptDist(pts[bi], pts[i]) < best[i]) { best[i] = ptDist(pts[bi], pts[i]); from[i] = bi; }
  }
  return { len, edges };
}
function angleAt14(p, q, r) { let a = Math.atan2(q.y - p.y, q.x - p.x), b = Math.atan2(r.y - p.y, r.x - p.x), d = Math.abs(a - b); return d > Math.PI ? 2 * Math.PI - d : d; }
function fermat14(t) {                   // 3 点のシュタイナー木：戻り値 { len, pt（枝分かれの点） }
  for (let k = 0; k < 3; k++) if (angleAt14(t[k], t[(k + 1) % 3], t[(k + 2) % 3]) >= (2 * Math.PI) / 3 - 1e-12) return { len: ptDist(t[k], t[(k + 1) % 3]) + ptDist(t[k], t[(k + 2) % 3]), pt: { x: t[k].x, y: t[k].y } };   // 120° 以上の角があれば、その頂点
  let apex = (a, b, far) => {            // 辺 a–b の外側（far の反対側）に立てた正三角形の頂点
    let mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, h = Math.sqrt(3) / 2, sgn = crossZ(a, b, far) > 0 ? 1 : -1;
    return { x: mx + sgn * dy * h, y: my - sgn * dx * h };
  };
  let p1 = t[0], q1 = apex(t[1], t[2], t[0]), p2 = t[1], q2 = apex(t[2], t[0], t[1]);   // 直線 p1–q1 と p2–q2 の交点がフェルマー点
  let d1x = q1.x - p1.x, d1y = q1.y - p1.y, d2x = q2.x - p2.x, d2y = q2.y - p2.y, den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 1e-12) return { len: mstOf14(t).len, pt: { x: t[0].x, y: t[0].y } };   // 点が重なったときの用心
  let u = ((p2.x - p1.x) * d2y - (p2.y - p1.y) * d2x) / den, f = { x: p1.x + u * d1x, y: p1.y + u * d1y };
  return { len: ptDist(f, t[0]) + ptDist(f, t[1]) + ptDist(f, t[2]), pt: f };
}
function triArea14(t) { return Math.abs(crossZ(t[0], t[1], t[2])) / 2; }

function draw() {
  draftBg();
  hudTitle('共有と配線：周の半分 ≤ シュタイナー木 ≤ 最小全域木', 'ドラッグ 点を動かす　3 4 5 点の数　N 新しい種　E 正三角形　S 画像を保存');
  stageSet(30, 96, width * 0.56, height - 140, Math.min(width * 0.56, height - 140) / 3.4 * 1.3);
  stageFrame(); stageClip();
  let n = sitePts14.length, w = halfPerim(sitePts14), mst = mstOf14(sitePts14), fm = n === 3 ? fermat14(sitePts14) : null;
  drawHullShape(sitePts14, CYAN, 40);
  for (let ed of mst.edges) drawWire(sitePts14[ed[0]], sitePts14[ed[1]], DIMC, 3);
  if (fm) { for (let p of sitePts14) drawWire(fm.pt, p, AMBER, 3); noStroke(); fill(...AMBER); circle(w2sx(fm.pt.x), w2sy(fm.pt.y), 10); }
  for (let p of sitePts14) drawSite(p, PANEL, '', 16);
  stageUnclip();
  // ---- 右の欄
  let px = stg.x + stg.w + 24, pw = width - px - 30; penAt(px, 100, pw);
  let top = mst.len || 1, rowsB = [['共有：周の半分', w, CYAN]];
  if (fm) rowsB.push(['シュタイナー木', fm.len, AMBER]);
  rowsB.push(['最小全域木', mst.len, DIMC]);
  for (let i = 0; i < rowsB.length; i++) { let y = penY + i * 40; note(rowsB[i][0], px, y + 12, INK, 14); noStroke(); fill(...rowsB[i][2]); rect(px, y + 18, ((pw - 80) * rowsB[i][1]) / top, 14, 3); note(fmtN(rowsB[i][1], 4), px + 8 + ((pw - 80) * rowsB[i][1]) / top, y + 30, INK, 14); }
  penGap(rowsB.length * 40 + 10);
  pen('図：青緑の破線 = 凸包（共有）、灰色 = 最小全域木' + (fm ? '、オレンジ = シュタイナー木（丸が枝分かれの点）' : ''), DIMC, 13);
  if (!fm) pen('4 点以上のシュタイナー木はここでは計算しない（むずかしい問題）。周の半分 ' + fmtN(w, 3) + ' と最小全域木 ' + fmtN(mst.len, 3) + ' のあいだにあることだけがわかる。', INK, 14);
  else pen(fm.len < mst.len - 1e-9 ? '3 つの角がどれも 120° 未満 → フェルマー点で枝分かれ。3 本の枝は 120° ずつ開く。' : '120° 以上の角がある → シュタイナー木は最小全域木と同じ（その頂点で折れる）。', INK, 14);
  penGap();
  pen('【古典】周の半分 ≤ シュタイナー木 ≤ 最小全域木（どんな点の配置でも）');
  pen('【主張】1 ビットを全部の点に届ける値段（自然対数）：共有ラベル ' + fmtN(w * LN2, 3) + '、最小全域木の配線 ' + fmtN(mst.len * LN2, 3) + '。「同じものを全員が持つ」ことは、線でつなぐより安くつく。');
  pen('点が 2 個なら 3 つとも同じ（ワイヤー 1 本）。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() { grab14 = grabPoint(sitePts14, mouseX, mouseY, 20); }
function mouseDragged() { if (grab14 >= 0) movePoint(sitePts14[grab14], mouseX, mouseY); }
function mouseReleased() { grab14 = -1; }
function keyPressed() {
  if (key >= '3' && key <= '5') sitePts14 = randomPts(+key, 40 + seed14, 1.0);
  if (key === 'n' || key === 'N') { seed14++; sitePts14 = randomPts(sitePts14.length, 40 + seed14, 1.0); }
  if (key === 'e' || key === 'E') sitePts14 = equilateral14();
  if (key === 's' || key === 'S') saveCanvas('sharing_vs_wiring', 'png');
  return false;
}

// やってみよう
// 1. E で正三角形にする。1.5 < 1.732 < 2 になっている？ 比 √3 / 1.5 と 2 / 1.5 は？
// 2. 頂点を 1 つ動かして角を 120° 以上にする。オレンジの木と灰色の木が重なる
// 3. 3 点を一直線に並べると、3 つの数は全部同じになる。なぜ？
// 4. 4 で 4 点にして、正方形に近い形を作る。周の半分は 2、最小全域木は 3。シュタイナー木（1 + √3 ≈ 2.732）はそのあいだ

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let eq = equilateral14(), fe = fermat14(eq);
  check('1 辺 1 の正三角形：周の半分 1.5、シュタイナー木 √3、最小全域木 2（誤差 1e-12）', near(halfPerim(eq), 1.5, 1e-12) && near(fe.len, Math.sqrt(3), 1e-12) && near(mstOf14(eq).len, 2, 1e-12));
  check('正三角形のフェルマー点は重心（原点）', near(fe.pt.x, 0, 1e-12) && near(fe.pt.y, 0, 1e-12));
  let order = true, formula = true, minimal = true, ang = true;
  for (let s = 1; s <= 40; s++) {
    let t = randomPts(3, 200 + s, 1.5), f = fermat14(t), w = halfPerim(t), m = mstOf14(t).len;
    if (!(w <= f.len + 1e-12 && f.len <= m + 1e-12)) order = false;
    let e = [ptDist(t[0], t[1]), ptDist(t[1], t[2]), ptDist(t[2], t[0])], inner = f.len < m - 1e-9;
    if (inner && !near(f.len * f.len, (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) / 2 + 2 * Math.sqrt(3) * triArea14(t), 1e-9)) formula = false;   // 閉じた式
    if (inner) for (let k = 0; k < 3; k++) if (!near(angleAt14(f.pt, t[k], t[(k + 1) % 3]), (2 * Math.PI) / 3, 1e-9)) ang = false;
    for (let k = 0; k < 8; k++) { let q = { x: f.pt.x + 0.05 * Math.cos(k * 0.785), y: f.pt.y + 0.05 * Math.sin(k * 0.785) }; if (ptDist(q, t[0]) + ptDist(q, t[1]) + ptDist(q, t[2]) < f.len - 1e-12) minimal = false; }
  }
  check('周の半分 ≤ シュタイナー木 ≤ 最小全域木（種つきの 40 個の三角形）', order);
  check('フェルマー点で枝分かれするとき：長さ² = (a² + b² + c²)/2 + 2√3·面積、3 本の枝は 120° ずつ', formula && ang);
  check('枝分かれの点を少しずらすと、3 本の長さの和は短くならない（40 個 × 8 方向）', minimal);
  let obt = [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0.2 }];
  check('120° 以上の角がある三角形では、シュタイナー木 = 最小全域木', near(fermat14(obt).len, mstOf14(obt).len, 1e-12));
  let ok45 = true; for (let s = 1; s <= 30; s++) { let p = randomPts(4 + (s % 2), 300 + s, 1.5), m = mstOf14(p); if (halfPerim(p) > m.len + 1e-12 || m.edges.length !== p.length - 1) ok45 = false; }
  check('4 点・5 点：周の半分 ≤ 最小全域木、木の辺は（点の数 − 1）本（30 通り）', ok45);
  let sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  check('1 辺 1 の正方形：周の半分 2 < 1 + √3 < 最小全域木 3', halfPerim(sq) === 2 && near(mstOf14(sq).len, 3, 1e-12) && 2 < 1 + Math.sqrt(3) && 1 + Math.sqrt(3) < 3);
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
