// ============================================
// 07 方向ごとに数える ─ 支持関数 h_S(P) = 「方向 P にいちばん進んだ S の点が、どこまで進んでいるか」（内積 x·P の最大）。
// 【古典】W(S) = (1/2)·∫ h_S(P) dθ（全方向）。新しい点 x を足すと h は max(h_S(P), x·P) になるので、
//          W(S ∪ {x}) − W(S) = (1/2)·∫ (x·P − h_S(P))₊ dθ。「x が凸包からはみ出す方向」だけが効く。
//          極グラフ（角度 θ の向きに長さ h をとる）では、1 点 x の支持関数は「原点 O と x を直径の両端とする円」になる。
// 【主張】この「はみ出した分」× log N が、ラベルを x にコピーする値段の上界になる（06、OpenAI のプレプリント）。
// 支持関数と凸集合の双対性はシリーズ 43 で扱っている。
// ドラッグ オレンジの点 x、白い点（S）　クリック S に点を足す　Z 点を消す　スペース 方向の矢印を止める／再開　S 画像を保存
// ============================================

const NDIR7 = 720;                       // ★ 積分に使う方向の数
let sitePts7 = [{ x: -0.9, y: -0.6 }, { x: 0.8, y: -0.5 }, { x: 0.3, y: 0.8 }, { x: -0.6, y: 0.5 }], newPt7 = { x: 1.5, y: 0.9 };
let grab7 = -2, ang7 = 0.4, spin7 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function dotDir7(q, th) { return q.x * Math.cos(th) + q.y * Math.sin(th); }
function excess7(pts, q, th) { return Math.max(0, dotDir7(q, th) - supportFn(pts, th)); }   // 方向 th で x がはみ出す分

function draw() {
  draftBg();
  hudTitle('方向ごとに数える：支持関数 h_S と「はみ出した分」', 'ドラッグ オレンジの点 x、白い点（S）　クリック S に点を足す　Z 点を消す　スペース 方向の矢印を止める／再開　S 画像を保存');
  stageSet(30, 96, width * 0.6, height - 140, Math.min(width * 0.6, height - 140) / 4.6);
  stageFrame(); stageClip();
  if (spin7) ang7 = (ang7 + 0.008) % (2 * Math.PI);
  // 極グラフ：はみ出した分（オレンジの塗り）、h_S（青緑）、x·P（オレンジの円）
  noStroke(); fill(AMBER[0], AMBER[1], AMBER[2], 70);
  for (let k = 0; k < NDIR7; k++) {
    let t0 = (2 * Math.PI * k) / NDIR7, t1 = (2 * Math.PI * (k + 1)) / NDIR7, e0 = excess7(sitePts7, newPt7, t0), e1 = excess7(sitePts7, newPt7, t1);
    if (e0 <= 0 && e1 <= 0) continue;
    let h0 = Math.max(0, supportFn(sitePts7, t0)), h1 = Math.max(0, supportFn(sitePts7, t1)), r0 = Math.max(0, dotDir7(newPt7, t0)), r1 = Math.max(0, dotDir7(newPt7, t1));
    quad(w2sx(h0 * Math.cos(t0)), w2sy(h0 * Math.sin(t0)), w2sx(Math.max(h0, r0) * Math.cos(t0)), w2sy(Math.max(h0, r0) * Math.sin(t0)), w2sx(Math.max(h1, r1) * Math.cos(t1)), w2sy(Math.max(h1, r1) * Math.sin(t1)), w2sx(h1 * Math.cos(t1)), w2sy(h1 * Math.sin(t1)));
  }
  let ph = [], pxs = [];
  for (let k = 0; k <= NDIR7; k++) { let th = (2 * Math.PI * k) / NDIR7, h = Math.max(0, supportFn(sitePts7, th)), r = Math.max(0, dotDir7(newPt7, th)); ph.push([w2sx(h * Math.cos(th)), w2sy(h * Math.sin(th))]); pxs.push([w2sx(r * Math.cos(th)), w2sy(r * Math.sin(th))]); }
  stroke(...AMBER); strokeWeight(1.5); polyline(pxs);
  stroke(...CYAN); strokeWeight(2.5); polyline(ph);
  drawHullShape(sitePts7, DIMC, 24);
  let c = Math.cos(ang7), s = Math.sin(ang7), hNow = supportFn(sitePts7, ang7), xNow = dotDir7(newPt7, ang7);
  stroke(...INK); strokeWeight(1.5); arrowLine(w2sx(0), w2sy(0), w2sx(2.6 * c), w2sy(2.6 * s), 10);   // 方向 P
  stroke(...CYAN); strokeWeight(1); dashOn(4, 4); line(w2sx(hNow * c + 3 * s), w2sy(hNow * s - 3 * c), w2sx(hNow * c - 3 * s), w2sy(hNow * s + 3 * c)); dashOff();   // S を支える直線
  for (let p of sitePts7) drawSite(p, PANEL, '', 13);
  drawSite(newPt7, AMBER, 'x', 18);
  noStroke(); fill(...INK); circle(w2sx(0), w2sy(0), 7); textSize(14); textAlign(LEFT, BASELINE); text('O', w2sx(0) + 8, w2sy(0) + 16); text('P', w2sx(2.6 * c) + 8, w2sy(2.6 * s));
  stageUnclip();
  // ---- 右：方向 θ を横軸にしたグラフ
  let px = stg.x + stg.w + 24, pw = width - px - 30, g = { x: px + 34, y: 140, w: pw - 44, h: 200, x0: 0, x1: 360, y0: -2.5, y1: 2.5 };
  plotAxes(g, '方向 θ（度）', '進み具合', [0, 90, 180, 270, 360], [-2, 0, 2]);
  let a1 = [], a2 = [];
  for (let k = 0; k <= 360; k++) { let th = (k * Math.PI) / 180, h = supportFn(sitePts7, th), v = dotDir7(newPt7, th); a1.push([gX(g, k), gY(g, h)]); a2.push([gX(g, k), gY(g, v)]);
    if (v > h) { stroke(AMBER[0], AMBER[1], AMBER[2], 110); strokeWeight(1.2); line(gX(g, k), gY(g, h), gX(g, k), gY(g, v)); } }
  stroke(...AMBER); strokeWeight(1.5); polyline(a2); stroke(...CYAN); strokeWeight(2.5); polyline(a1);
  let mx = gX(g, (ang7 * 180) / Math.PI); stroke(...INK); strokeWeight(1); line(mx, g.y, mx, g.y + g.h);
  let d = copyCostW(sitePts7, newPt7), di = copyByIntegral(sitePts7, newPt7, NDIR7);
  penAt(px, g.y + g.h + 50, pw);
  pen('青緑：h_S(θ)　　オレンジ：x·P(θ)　　塗り：はみ出した分', DIMC, 13);
  pen('いまの方向 ' + fmtN((ang7 * 180) / Math.PI, 0) + '°：h_S = ' + fmtN(hNow, 3) + '、x·P = ' + fmtN(xNow, 3) + '、はみ出し = ' + fmtN(Math.max(0, xNow - hNow), 3), INK, 14);
  penGap();
  pen('【古典】(1/2)·∫ はみ出した分 dθ（' + NDIR7 + ' 方向の和）');
  pen('= ' + fmtN(di, 4), AMBER, 22);
  pen('W(S ∪ {x}) − W(S)（周の半分の差）= ' + fmtN(d, 4), CYAN, 18);
  pen('W(S) = ' + fmtN(halfPerim(sitePts7), 4) + '　= (1/2)·∫ h_S dθ = ' + fmtN(widthByIntegral(sitePts7, NDIR7), 4), DIMC, 13);
  pen('左の図の曲線は極グラフ（負の値は 0 として描く）。x の円が青緑の曲線の外に出ている方向だけが、値段に効く。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  grab7 = -2;
  if (grabPoint([newPt7], mouseX, mouseY, 20) === 0) grab7 = -1;
  else { let k = grabPoint(sitePts7, mouseX, mouseY, 16); if (k >= 0) grab7 = k;
    else if (inStage(mouseX, mouseY) && sitePts7.length < 10) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); sitePts7.push(q); grab7 = sitePts7.length - 1; } }
}
function mouseDragged() { if (grab7 === -1) movePoint(newPt7, mouseX, mouseY); else if (grab7 >= 0) movePoint(sitePts7[grab7], mouseX, mouseY); }
function mouseReleased() { grab7 = -2; }
function keyPressed() {
  if (key === ' ') spin7 = !spin7;
  if (key === 'z' || key === 'Z') { if (sitePts7.length > 1) sitePts7.pop(); }
  if (key === 's' || key === 'S') saveCanvas('support_function', 'png');
  return false;
}

// やってみよう
// 1. x を凸包の中へ動かす。オレンジの塗りは消える（どの方向にもはみ出さない）
// 2. Z で S を 1 点にする。h_S の極グラフは、O とその点を直径の両端とする円になる。なぜ？（円周角）
// 3. x を遠くへ動かすと、はみ出す方向の範囲はどう変わる？ 半分（180°）をこえることはある？
// 4. ★ NDIR7 を 12 にすると（12 方向だけで足す）、2 つの数はどれくらいずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sq = [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }];
  check('正方形（頂点 ±1, ±1）の支持関数：0° で 1、45° で √2、h(θ) = |cos θ| + |sin θ|', near(supportFn(sq, 0), 1, 1e-12) && near(supportFn(sq, Math.PI / 4), Math.SQRT2, 1e-12) && near(supportFn(sq, 2.1), Math.abs(Math.cos(2.1)) + Math.abs(Math.sin(2.1)), 1e-12));
  let worst = 0, worstW = 0, sub = true;
  for (let s = 1; s <= 20; s++) {
    let pts = randomPts(1 + (s % 7), 100 + s, 1.5), q = randomPts(1, 700 + s, 2.5)[0];
    worst = Math.max(worst, Math.abs(copyByIntegral(pts, q, 4096) - copyCostW(pts, q)));
    worstW = Math.max(worstW, Math.abs(widthByIntegral(pts, 4096) - halfPerim(pts)));
    for (let k = 0; k < 24; k++) { let th = k * 0.26, both = supportFn(pts.concat([q]), th); if (!near(both, Math.max(supportFn(pts, th), dotDir7(q, th)), 1e-12) || !near(both - supportFn(pts, th), excess7(pts, q, th), 1e-12)) sub = false; }
  }
  check('(1/2)·∫ h_S dθ = 周の半分（20 個の点の集まり、4096 方向、誤差 1e-6 未満）', worstW < 1e-6);
  check('(1/2)·∫(x·P − h_S)₊ dθ = W(S ∪ {x}) − W(S)（20 通り、誤差 1e-6 未満）', worst < 1e-6);
  check('点を足した支持関数 = max(h_S, x·P)、その増え方 = はみ出した分（20 通り × 24 方向）', sub);
  let p = { x: 1.2, y: 0.5 }, onCircle = true;   // 1 点の極グラフ：O と p を直径の両端とする円
  for (let k = 0; k < 40; k++) { let th = Math.atan2(p.y, p.x) + (k - 20) * 0.07, r = dotDir7(p, th); if (r > 0 && !near(Math.hypot(r * Math.cos(th) - p.x / 2, r * Math.sin(th) - p.y / 2), Math.hypot(p.x, p.y) / 2, 1e-12)) onCircle = false; }
  check('1 点の支持関数の極グラフは、O とその点を直径の両端とする円の上にある（40 方向）', onCircle);
  check('支持関数は平行移動で x·P の分だけずれる：h_{S+v}(θ) = h_S(θ) + v·P', near(supportFn(sq.map((q) => ({ x: q.x + 0.3, y: q.y - 0.7 })), 1.1), supportFn(sq, 1.1) + dotDir7({ x: 0.3, y: -0.7 }, 1.1), 1e-12));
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
