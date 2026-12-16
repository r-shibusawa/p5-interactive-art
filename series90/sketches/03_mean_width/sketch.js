// ============================================
// 03 平均幅という見方 ─ 図形を、ある方向の直線に射影する（影を落とす）。影の長さがその方向の「幅」。
// 【古典】コーシーの公式（1841）：凸図形の周の長さ = π × （幅の、全方向にわたる平均）。
//          だから W(S) = 周の半分 = (π/2) × 幅の平均。線分なら、幅の平均は 長さ × 2/π なので W = 長さ。
// 【主張】この「平均幅」が共有ラベルの値段の単位（温度）になる、というのが OpenAI のプレプリントの主張（02 参照）。
// ドラッグ 点を動かす　クリック 点を足す　Z 点を消す　スペース 回転を止める／再開　← → 方向を手で回す　S 画像を保存
// ============================================

const NDIR3 = 360;                       // ★ 幅を測る方向の数（0°〜180° を等分）
let sitePts3 = [{ x: -1.1, y: -0.5 }, { x: 0.9, y: -0.8 }, { x: 1.2, y: 0.4 }, { x: -0.1, y: 0.9 }], ang3 = 0.5, spin3 = true, grab3 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function widthAt3(pts, th) { return supportFn(pts, th) + supportFn(pts, th + Math.PI); }   // 方向 th の幅 = 前にいちばん進んだ点 − 後ろにいちばん進んだ点
function meanWidth3(pts, n) { let s = 0; for (let k = 0; k < n; k++) s += widthAt3(pts, (Math.PI * (k + 0.5)) / n); return s / n; }

function draw() {
  draftBg();
  hudTitle('平均幅：W(S) = (π/2) × 幅の平均 = 周の半分', 'ドラッグ 点を動かす　クリック 点を足す　Z 点を消す　スペース 回転を止める／再開　← → 方向を手で回す　S 画像を保存');
  stageSet(30, 96, width * 0.6, height - 140, Math.min(width * 0.6, height - 140) / 5);
  stageFrame();
  if (spin3) ang3 = (ang3 + 0.006) % Math.PI;
  let c = Math.cos(ang3), s = Math.sin(ang3), hi = supportFn(sitePts3, ang3), lo = -supportFn(sitePts3, ang3 + Math.PI), wNow = hi - lo, big = 3.2;
  stageClip();
  drawHullShape(sitePts3, CYAN, 36);
  stroke(...LINEC); strokeWeight(1.5);   // 方向の直線（原点を通る）
  line(w2sx(-big * c), w2sy(-big * s), w2sx(big * c), w2sy(big * s));
  stroke(...AMBER); strokeWeight(1.5); dashOn(4, 4);   // 図形をはさむ 2 本の平行線
  for (let v of [hi, lo]) line(w2sx(v * c + big * s), w2sy(v * s - big * c), w2sx(v * c - big * s), w2sy(v * s + big * c));
  dashOff();
  stroke(...AMBER); strokeWeight(6); line(w2sx(lo * c), w2sy(lo * s), w2sx(hi * c), w2sy(hi * s));   // 影（射影）
  for (let p of sitePts3) { let t = p.x * c + p.y * s; stroke(...LINEC); strokeWeight(1); line(w2sx(p.x), w2sy(p.y), w2sx(t * c), w2sy(t * s)); }
  for (let p of sitePts3) drawSite(p, PANEL, '', 14);
  stageUnclip();
  noStroke(); fill(...AMBER); textSize(15); textAlign(LEFT, BASELINE); text('幅 ' + fmtN(wNow, 3), w2sx(hi * c) + 10, w2sy(hi * s) - 8);
  // ---- 右の欄：幅のグラフ
  let px = stg.x + stg.w + 24, pw = width - px - 30, g = { x: px + 34, y: 140, w: pw - 44, h: 190, x0: 0, x1: 180, y0: 0, y1: 5 };
  let mw = meanWidth3(sitePts3, NDIR3), wHalf = halfPerim(sitePts3);
  g.y1 = Math.max(1, Math.ceil(wHalf));
  plotAxes(g, '方向（度）', '幅', [0, 45, 90, 135, 180], [0, g.y1 / 2, g.y1]);
  let pts = []; for (let k = 0; k <= 180; k++) pts.push([gX(g, k), gY(g, widthAt3(sitePts3, (k * Math.PI) / 180))]);
  stroke(...CYAN); strokeWeight(2); polyline(pts);
  stroke(...AMBER); strokeWeight(1.5); dashOn(); line(g.x, gY(g, mw), g.x + g.w, gY(g, mw)); dashOff();
  note('平均 ' + fmtN(mw, 3), g.x + 6, gY(g, mw) - 5, AMBER, 12);
  let mx = gX(g, (ang3 * 180) / Math.PI); stroke(...INK); strokeWeight(1); line(mx, g.y, mx, g.y + g.h); noStroke(); fill(...AMBER); circle(mx, gY(g, wNow), 9);
  penAt(px, g.y + g.h + 50, pw);
  pen('いまの方向 ' + fmtN((ang3 * 180) / Math.PI, 0) + '°　幅 = ' + fmtN(wNow, 4), INK, 15);
  pen('幅の平均（' + NDIR3 + ' 方向）= ' + fmtN(mw, 4), INK, 15);
  pen('(π/2) × 幅の平均 = ' + fmtN((Math.PI / 2) * mw, 4), INK, 20);
  pen('凸包の周の半分 W(S) = ' + fmtN(wHalf, 4), CYAN, 20);
  pen('【古典】コーシーの公式（1841）：周 = π × 幅の平均。2 つの数が合うのは、どんな形でも。');
  pen('幅は凸包だけで決まる（中の点は影を長くしない）。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  grab3 = grabPoint(sitePts3, mouseX, mouseY, 16);
  if (grab3 < 0 && inStage(mouseX, mouseY) && sitePts3.length < 12) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); sitePts3.push(q); grab3 = sitePts3.length - 1; }
}
function mouseDragged() { if (grab3 >= 0) movePoint(sitePts3[grab3], mouseX, mouseY); }
function mouseReleased() { grab3 = -1; }
function keyPressed() {
  if (key === ' ') spin3 = !spin3;
  if (key === LEFT_ARROW) { spin3 = false; ang3 = (ang3 + Math.PI - Math.PI / 36) % Math.PI; }
  if (key === RIGHT_ARROW) { spin3 = false; ang3 = (ang3 + Math.PI / 36) % Math.PI; }
  if (key === 'z' || key === 'Z') { if (sitePts3.length > 2) sitePts3.pop(); }
  if (key === 's' || key === 'S') saveCanvas('mean_width', 'png');
  return false;
}

// やってみよう
// 1. Z で 2 点（線分）にする。幅のグラフはどんな形？（|cos| の形。平均は 長さ × 2/π）
// 2. 点を足して丸に近い形にすると、幅のグラフは平らになる。円なら幅はいつも直径
// 3. 細長い形と丸い形で、周が同じなら W も同じ。「直径」ではなく「平均の幅」で測っていることをたしかめよう
// 4. ★ NDIR3 を 4 にすると（4 方向だけ）、(π/2) × 平均は周の半分からどれくらいずれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let seg = [{ x: 0, y: 0 }, { x: 3, y: 4 }];
  check('線分（長さ 5）：幅の平均 = 5 × 2/π、(π/2) × 平均 = 5（4096 方向、誤差 1e-6）', near(meanWidth3(seg, 4096), 10 / Math.PI, 1e-6) && near((Math.PI / 2) * meanWidth3(seg, 4096), 5, 1e-6));
  check('線分に沿った方向の幅は長さ 5、直角の方向の幅は 0', near(widthAt3(seg, Math.atan2(4, 3)), 5, 1e-12) && near(widthAt3(seg, Math.atan2(4, 3) + Math.PI / 2), 0, 1e-12));
  let worst = 0;
  for (let s = 1; s <= 20; s++) { let pts = randomPts(3 + (s % 6), 100 + s, 1.5); worst = Math.max(worst, Math.abs((Math.PI / 2) * meanWidth3(pts, 2048) - halfPerim(pts))); }
  check('コーシーの公式：(π/2) × 幅の平均 = 周の半分（種つきの 20 個の点の集まり、2048 方向、誤差 1e-6 未満）', worst < 1e-6);
  let ring = []; for (let k = 0; k < 720; k++) ring.push({ x: Math.cos((k * Math.PI) / 360), y: Math.sin((k * Math.PI) / 360) });
  check('半径 1 の円（720 角形）：どの方向の幅もほぼ 2、W はほぼ π', Math.abs(widthAt3(ring, 0.3) - 2) < 1e-4 && Math.abs(halfPerim(ring) - Math.PI) < 1e-4);
  let sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  check('1 辺 1 の正方形：0° の幅は 1、45° の幅は √2、W = 2', near(widthAt3(sq, 0), 1, 1e-12) && near(widthAt3(sq, Math.PI / 4), Math.SQRT2, 1e-12) && halfPerim(sq) === 2);
  let pts = randomPts(6, 9, 1.5), inner = pts.concat([{ x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }]), same = true;
  for (let k = 0; k < 90; k++) if (!near(widthAt3(pts, k * 0.035), widthAt3(inner, k * 0.035), 1e-12)) same = false;
  check('凸包の中の点を足しても、どの方向の幅も変わらない（90 方向）', same);
  check('幅は 180° 回しても同じ（向きを逆にしても影の長さは同じ）', near(widthAt3(pts, 0.4), widthAt3(pts, 0.4 + Math.PI), 1e-12));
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
