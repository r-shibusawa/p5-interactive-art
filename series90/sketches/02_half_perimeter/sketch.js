// ============================================
// 02 共有ラベルの値段 ─ N 個の値をとる 1 つのラベルを、点の集合 S の全部の点が持っている（どの点で見ても同じ値）。
// このテンソルを D_S(N) = Σ_s (全部の点に e_s) と書く。2 点ならワイヤーそのもの。
// 【主張】OpenAI のプレプリント（2026 年 11 月）によれば、ワイヤーの値段を長さにする値段のつけ方では、
//          H(D_S(N)) = W(S) × log N に決まってしまう。W(S) は S の凸包（輪ゴムをかけた形）の周の半分。
// 【古典】線分の「周」は往復で長さの 2 倍なので W = 長さ。1 点なら W = 0。凸包の中の点は W を変えない。
// 凸包の求め方（単調連鎖法）は下の道具の hullOf。凸包のアルゴリズムそのものはシリーズ 17 とシリーズ 22 で扱っている。
// クリック 点を足す　ドラッグ 点を動かす　Z 最後の点を消す　↑↓ N　N キー 新しい点の集まり　R 最初にもどす　S 画像を保存
// ============================================

const MAX_PTS2 = 14;                     // ★ 点の数の上限
let sitePts2 = [], labelN2 = 2, seed2 = 1, grab2 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sitePts2 = randomPts(5, seed2, 1.3);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sharedPrice2(pts, n) { return halfPerim(pts) * Math.log(n); }   // H(D_S(N)) = W(S)·log N

function draw() {
  draftBg();
  hudTitle('共有ラベルの値段：H = W(S) × log N　（W = 凸包の周の半分）', 'クリック 点を足す　ドラッグ 点を動かす　Z 最後の点を消す　↑↓ ラベルの値の数 N　N キー 新しい点の集まり　R 最初にもどす　S 画像を保存');
  stageSet(30, 96, width * 0.6, height - 140, Math.min(width * 0.6, height - 140) / 4.2);
  stageFrame();
  let hp = hullOf(sitePts2), onHull = (p) => hp.some((q) => q.x === p.x && q.y === p.y);
  drawHullShape(sitePts2, CYAN, 36);
  for (let p of sitePts2) drawSite(p, onHull(p) ? AMBER : PANEL, '', onHull(p) ? 16 : 12);
  if (hp.length >= 2) for (let i = 0; i < (hp.length === 2 ? 1 : hp.length); i++) {   // 辺の長さ
    let a = hp[i], b = hp[(i + 1) % hp.length]; noStroke(); fill(...CYAN); textSize(12); textAlign(CENTER, CENTER);
    // 数字は辺の外側（凸包の重心から遠ざかる向き）へずらす
    let mx2 = (w2sx(a.x) + w2sx(b.x)) / 2, my2 = (w2sy(a.y) + w2sy(b.y)) / 2, gx2 = 0, gy2 = 0;
    for (let q of hp) { gx2 += w2sx(q.x) / hp.length; gy2 += w2sy(q.y) / hp.length; }
    let ox2 = mx2 - gx2, oy2 = my2 - gy2, ol2 = Math.hypot(ox2, oy2);
    if (ol2 < 1e-9) { ox2 = 0; oy2 = -1; ol2 = 1; }
    text(fmtN(ptDist(a, b), 2), mx2 + (ox2 / ol2) * 22, my2 + (oy2 / ol2) * 16);
  }
  // ---- 右の欄
  let w = halfPerim(sitePts2), px = stg.x + stg.w + 24;
  penAt(px, 100, width - px - 30);
  pen('点 ' + sitePts2.length + ' 個（うち凸包の頂点 ' + hp.length + ' 個）', INK, 15);
  pen('【古典】凸包の周 = ' + fmtN(2 * w, 4) + (hp.length === 2 ? '（線分の往復）' : ''));
  pen('W(S) = 周 ÷ 2 = ' + fmtN(w, 4), INK, 20);
  penGap();
  pen('【主張】の枠組みでの共有ラベルの値段');
  pen('N = ' + labelN2 + '　→　log N = ' + fmtN(Math.log(labelN2), 4), INK, 15);
  pen('H = W(S) × log N = ' + fmtN(sharedPrice2(sitePts2, labelN2), 4), INK, 24);
  pen('2 を底とする対数なら ' + fmtN(w * Math.log2(labelN2), 4) + '（N = 2 なら 1 ビットあたり W）', DIMC, 13);
  penGap();
  pen('白い小さな点は凸包の中にある点。動かしても、足しても、W は変わらない（中の点にラベルを配るのは無料）。', DIMC, 13);
  pen('オレンジの点は凸包の頂点。外へ引っぱると W が増える。', DIMC, 13);
  if (sitePts2.length >= MAX_PTS2) pen('点は ' + MAX_PTS2 + ' 個まで', BADC, 13);
  drawSelfTest();
}
function mousePressed() {
  grab2 = grabPoint(sitePts2, mouseX, mouseY, 16);
  if (grab2 < 0 && inStage(mouseX, mouseY) && sitePts2.length < MAX_PTS2) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); sitePts2.push(q); grab2 = sitePts2.length - 1; }
}
function mouseDragged() { if (grab2 >= 0) movePoint(sitePts2[grab2], mouseX, mouseY); }
function mouseReleased() { grab2 = -1; }
function keyPressed() {
  if (key === UP_ARROW) labelN2 = Math.min(64, labelN2 + 1);
  if (key === DOWN_ARROW) labelN2 = Math.max(1, labelN2 - 1);
  if (key === 'z' || key === 'Z') { if (sitePts2.length > 1) sitePts2.pop(); }
  if (key === 'n' || key === 'N') { seed2++; sitePts2 = randomPts(5, seed2, 1.3); }
  if (key === 'r' || key === 'R') { seed2 = 1; labelN2 = 2; sitePts2 = randomPts(5, 1, 1.3); }
  if (key === 's' || key === 'S') saveCanvas('half_perimeter', 'png');
  return false;
}

// やってみよう
// 1. Z で点を 2 個まで減らす。W は 2 点の距離になっている？（ワイヤーと同じ値段）
// 2. 凸包の中をクリックして点を足す。値段は変わる？ 外をクリックすると？
// 3. 3 点を一直線に並べると、まん中の点はあってもなくても同じ値段。たしかめよう
// 4. N = 1 にすると値段は 0。なぜ？（値が 1 つしかないラベルは何も運ばない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('線分の W は長さ：(0,0)–(3,4) で 5、1 点なら 0', halfPerim([{ x: 0, y: 0 }, { x: 3, y: 4 }]) === 5 && halfPerim([{ x: 2, y: 1 }]) === 0 && halfPerim([{ x: 2, y: 1 }, { x: 2, y: 1 }]) === 0);
  let tri = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.5, y: Math.sqrt(3) / 2 }];
  check('1 辺 1 の正三角形の W は 3/2（誤差 1e-12）', near(halfPerim(tri), 1.5, 1e-12));
  let worst = 0, inv = true, mono = true, inside = true;
  for (let s = 1; s <= 20; s++) {
    let pts = randomPts(3 + (s % 6), 100 + s, 1.5), w = halfPerim(pts);
    worst = Math.max(worst, Math.abs(widthByIntegral(pts, 4096) - w));
    let moved = pts.map((p) => ({ x: p.x + 0.7, y: p.y - 1.9 })), big = pts.map((p) => ({ x: 2.5 * p.x, y: 2.5 * p.y }));
    if (!near(halfPerim(moved), w, 1e-12) || !near(halfPerim(big), 2.5 * w, 1e-12)) inv = false;
    let extra = randomPts(1, 300 + s, 2.5)[0]; if (halfPerim(pts.concat([extra])) < w - 1e-12) mono = false;
    let a = pts[0], b = pts[1], c = pts[2], mid = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };   // 3 点の重心は凸包の中
    if (!near(halfPerim(pts.concat([mid])), w, 1e-12)) inside = false;
  }
  check('支持関数を 4096 方向で積分した値 (1/2)·∫h dθ = 周の半分（種つきの 20 個の点の集まり、誤差 1e-6 未満）', worst < 1e-6);
  check('W は平行移動で変わらず、2.5 倍に広げると 2.5 倍', inv);
  check('点を足しても W は減らない（20 通り）', mono);
  check('凸包の中の点を足しても W は変わらない（20 通り）', inside);
  check('一直線の 3 点 0, 1/2, 1 の W は 1（まん中の点は無料）', halfPerim([{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }]) === 1);
  check('値段：N = 1 なら 0、正三角形で N = 2 なら (3/2)·log 2', sharedPrice2(tri, 1) === 0 && near(sharedPrice2(tri, 2), 1.5 * LN2, 1e-12));
  let sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0.5, y: 0.5 }];
  check('凸包：正方形の 4 隅 + 中心 → 頂点は 4 個で左回り、W = 2', hullOf(sq).length === 4 && crossZ(hullOf(sq)[0], hullOf(sq)[1], hullOf(sq)[2]) > 0 && halfPerim(sq) === 2);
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
