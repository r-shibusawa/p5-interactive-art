// ============================================
// 06 コピーの値段 ─ 点の集合 S がすでに持っている N 値のラベルを、新しい点 x にもコピーしたい。いくらかかるか。
// 【主張】OpenAI のプレプリント（2026 年 11 月）によれば、値段の増え方は高々 (W(S ∪ {x}) − W(S)) × log N。
//          （「高々」なので上からの評価。ぴったりとは限らない）
// 【古典】W(S ∪ {x}) − W(S) は凸幾何の量：x が凸包の中なら 0、外なら「x から凸包への 2 本の接線の長さ
//          − そのあいだの凸包の辺の長さ」の半分。だから色の等高線は、2 つの接点を焦点とする楕円の一部になる。
// ドラッグ オレンジの点 x、白い点（S）　クリック S に点を足す　Z S の点を消す　↑↓ N　S 画像を保存
// ============================================

const CELL6 = 4;                         // ★ 色分けの細かさ（ピクセル）
const BAND6 = 0.25;                      // ★ 等高線の間隔（W の増え方）
let sitePts6 = [{ x: -0.8, y: -0.5 }, { x: 0.7, y: -0.7 }, { x: 0.9, y: 0.4 }, { x: -0.2, y: 0.8 }, { x: 0.1, y: 0.0 }];
let newPt6 = { x: 1.9, y: 1.2 }, labelN6 = 2, grab6 = -2, mapImg6 = null, mapKey6 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function copyFast6(hp, q) {              // 凸包 hp（左回り）がわかっているとき、W(S ∪ {q}) − W(S) を凸包を作り直さずに求める
  if (hp.length === 1) return ptDist(hp[0], q);
  if (hp.length === 2) return Math.max(0, (ptDist(hp[0], q) + ptDist(hp[1], q) - ptDist(hp[0], hp[1])) / 2);
  let m = hp.length, vis = [], any = false, all = true;
  for (let i = 0; i < m; i++) { vis.push(crossZ(hp[i], hp[(i + 1) % m], q) < 0); any = any || vis[i]; all = all && vis[i]; }   // q から見える辺
  if (!any || all) return 0;
  let st = 0; while (!(vis[st] && !vis[(st + m - 1) % m])) st++;   // 見える辺の列の始まり
  let chain = 0, k = st; while (vis[k]) { chain += ptDist(hp[k], hp[(k + 1) % m]); k = (k + 1) % m; }
  return Math.max(0, (ptDist(q, hp[st]) + ptDist(q, hp[k]) - chain) / 2);   // (接線 2 本 − かくれる辺) / 2
}
function heatCol6(v) {                   // 値 → 色（0 は白、増えるほど青緑から琥珀へ。等高線で段をつける）
  if (v <= 1e-9) return [247, 250, 252];
  let q = Math.floor(v / BAND6), t = clampv(q / 8, 0, 1), fr = v / BAND6 - q, edge = q > 0 && fr < 0.12 ? 0.84 + (0.16 * fr) / 0.12 : 1;   // 段のさかいめを少し暗く
  return [(205 + (232 - 205) * t) * edge, (232 + (170 - 232) * t) * edge, (238 + (90 - 238) * t) * edge];
}
function buildMap6() {                   // 平面全体の色分けを、小さな画像に 1 回だけ計算する（S が変わったときだけ）
  let gw = Math.ceil(stg.w / CELL6), gh = Math.ceil(stg.h / CELL6), hp = hullOf(sitePts6);
  if (!mapImg6 || mapImg6.width !== gw || mapImg6.height !== gh) mapImg6 = createImage(gw, gh);
  mapImg6.loadPixels();
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    let c = heatCol6(copyFast6(hp, { x: s2wx(stg.x + (i + 0.5) * CELL6), y: s2wy(stg.y + (j + 0.5) * CELL6) })), o = 4 * (j * gw + i);
    mapImg6.pixels[o] = c[0]; mapImg6.pixels[o + 1] = c[1]; mapImg6.pixels[o + 2] = c[2]; mapImg6.pixels[o + 3] = 255;
  }
  mapImg6.updatePixels();
}

function draw() {
  draftBg();
  hudTitle('コピーの値段：高々 (W(S ∪ {x}) − W(S)) × log N', 'ドラッグ オレンジの点 x、白い点（S）　クリック S に点を足す　Z S の点を消す　↑↓ ラベルの値の数 N　S 画像を保存');
  stageSet(30, 96, Math.floor(width * 0.6), height - 140, Math.min(width * 0.6, height - 140) / 4.6);
  let keyNow = JSON.stringify(sitePts6) + stg.w + ':' + stg.h;
  if (keyNow !== mapKey6) { buildMap6(); mapKey6 = keyNow; }
  panelBox(stg.x, stg.y, stg.w, stg.h);
  image(mapImg6, stg.x, stg.y, mapImg6.width * CELL6, mapImg6.height * CELL6);
  stageClip();
  let hp = hullOf(sitePts6), both = sitePts6.concat([newPt6]), d = copyCostW(sitePts6, newPt6);
  if (d > 1e-12) { let h2 = hullOf(both), k = h2.findIndex((q) => q.x === newPt6.x && q.y === newPt6.y), m = h2.length;   // x から凸包への 2 本の接線
    if (k >= 0) { stroke(...AMBER); strokeWeight(3); for (let t of [h2[(k + 1) % m], h2[(k + m - 1) % m]]) line(w2sx(newPt6.x), w2sy(newPt6.y), w2sx(t.x), w2sy(t.y)); } }
  drawHullShape(sitePts6, CYAN, 0);
  for (let p of sitePts6) drawSite(p, PANEL, '', 13);
  drawSite(newPt6, AMBER, 'x', 18);
  stageUnclip();
  stroke(...LINEC); noFill(); strokeWeight(1); rect(stg.x, stg.y, stg.w, stg.h, 6);
  // ---- 右の欄
  let px = stg.x + stg.w + 24, w0 = halfPerim(sitePts6);
  penAt(px, 100, width - px - 30);
  pen('S：点 ' + sitePts6.length + ' 個（凸包の頂点 ' + hp.length + ' 個）', INK, 15);
  pen('W(S) = ' + fmtN(w0, 4) + '　　W(S ∪ {x}) = ' + fmtN(w0 + d, 4), INK, 15);
  pen('増えた分 = ' + fmtN(d, 4), INK, 22);
  pen(d <= 1e-12 ? 'x は凸包の中 → コピーは無料' : 'x は凸包の外 → オレンジの接線 2 本 − かくれる辺、の半分', d <= 1e-12 ? OKC : DIMC, 14);
  penGap();
  pen('【主張】N = ' + labelN6 + ' 値のラベルを x にコピーする値段（自然対数）');
  pen('高々 ' + fmtN(d * Math.log(labelN6), 4), INK, 24);
  pen('（上からの評価。もっと安くできる場合もある）', DIMC, 13);
  penGap();
  pen('色：その場所にコピーするときの「増えた分」。白 = 0（凸包の中）。線 1 本ごとに ' + BAND6 + ' ずつ増える。');
  for (let q = 0; q <= 8; q++) { let c = heatCol6(q === 0 ? 0 : (q + 0.5) * BAND6); noStroke(); fill(c[0], c[1], c[2]); rect(px + q * 30, penY, 30, 14); }
  note('0', px, penY + 30, DIMC, 12); note(fmtN(8 * BAND6, 0) + ' 以上', px + 8 * 30 - 6, penY + 30, DIMC, 12);
  penGap(44);
  pen('【古典】2 点の線分の上なら、どこにコピーしても無料（両端のあいだは凸包の中）。');
  drawSelfTest();
}
function mousePressed() {
  grab6 = -2;
  if (grabPoint([newPt6], mouseX, mouseY, 20) === 0) grab6 = -1;
  else { let k = grabPoint(sitePts6, mouseX, mouseY, 16); if (k >= 0) grab6 = k;
    else if (inStage(mouseX, mouseY) && sitePts6.length < 10) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); sitePts6.push(q); grab6 = sitePts6.length - 1; } }
}
function mouseDragged() { if (grab6 === -1) movePoint(newPt6, mouseX, mouseY); else if (grab6 >= 0) movePoint(sitePts6[grab6], mouseX, mouseY); }
function mouseReleased() { grab6 = -2; }
function keyPressed() {
  if (key === UP_ARROW) labelN6 = Math.min(64, labelN6 + 1);
  if (key === DOWN_ARROW) labelN6 = Math.max(2, labelN6 - 1);
  if (key === 'z' || key === 'Z') { if (sitePts6.length > 1) sitePts6.pop(); }
  if (key === 's' || key === 'S') saveCanvas('copy_cost', 'png');
  return false;
}

// やってみよう
// 1. x を凸包の中へ動かす。値段は 0 になる。辺の上ではどう？
// 2. Z で S を 1 点にする。色の等高線は同心円になる（値段 = 距離 × log N、ワイヤーと同じ）
// 3. S を 2 点にすると等高線は楕円になる。2 点が焦点になっていることをたしかめよう
// 4. x をずっと遠くへ動かすと、増えた分は「凸包までの距離」とどうちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0, worstF = 0, inside = true, nonneg = true;
  for (let s = 1; s <= 20; s++) {
    let pts = randomPts(1 + (s % 7), 100 + s, 1.5), hp = hullOf(pts);
    for (let q of randomPts(6, 500 + s, 2.5)) {
      let d = copyCostW(pts, q);
      worst = Math.max(worst, Math.abs(copyByIntegral(pts, q, 4096) - d));
      worstF = Math.max(worstF, Math.abs(copyFast6(hp, q) - d));
      if (d < -1e-12) nonneg = false;
    }
    if (pts.length >= 3) { let mid = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, y: (pts[0].y + pts[1].y + pts[2].y) / 3 }; if (Math.abs(copyCostW(pts, mid)) > 1e-12 || copyFast6(hp, mid) !== 0) inside = false; }
  }
  check('増えた分 W(S ∪ {x}) − W(S) = はみ出した分の積分 (1/2)·∫(x·P − h_S(P))₊ dθ（20 個の S × 6 点、4096 方向、誤差 1e-6 未満）', worst < 1e-6);
  check('接線で求める速い計算 = 凸包を作り直す計算（120 通り、誤差 1e-12 未満）', worstF < 1e-12);
  check('凸包の中の点（3 点の重心）へのコピーは 0、増えた分はいつも 0 以上', inside && nonneg);
  check('S が 1 点なら増えた分 = 距離（(0,0) から (3,4) で 5）', copyCostW([{ x: 0, y: 0 }], { x: 3, y: 4 }) === 5 && copyFast6([{ x: 0, y: 0 }], { x: 3, y: 4 }) === 5);
  let seg = [{ x: -1, y: 0 }, { x: 1, y: 0 }];
  check('S が線分 (−1,0)–(1,0)：線分の上は 0、(0,1) では √2 − 1、延長上の (2,0) では 1', copyCostW(seg, { x: 0.3, y: 0 }) === 0 && near(copyCostW(seg, { x: 0, y: 1 }), Math.SQRT2 - 1, 1e-12) && near(copyCostW(seg, { x: 2, y: 0 }), 1, 1e-12));
  let c = heatCol6(0), c2 = heatCol6(1.1);
  check('色：増えた分 0 は白、正なら白でない', c[0] === 247 && c[1] === 250 && (c2[0] !== 247 || c2[1] !== 250));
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
