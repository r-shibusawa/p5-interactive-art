// ============================================
// 04 1 ビットを 3 人で共有 ─ 同じ三角形の上の、2 つのちがうテンソルをくらべる。
// 左：3 つの頂点が「同じ 1 つのラベル」を持つ（共有）。右：3 つの辺がそれぞれ「別のラベル」を運ぶ（ワイヤー 3 本）。
// 【主張】OpenAI のプレプリント（2026 年 11 月）の枠組みでは、左は 周の半分 × log N、右は 周 × log N。ちょうど 2 倍ちがう。
//          1 辺 1 の正三角形で N = 2 なら (3/2)·log 2 と 3·log 2。
// 【古典】2 本のワイヤーを 1 つの頂点で合流させると共有ラベルが作れるので、共有の値段 ≤ 2 辺の和（三角不等式と同じ向き）。
// ドラッグ 頂点を動かす（左右どちらでも）　↑↓ N　E 正三角形　L 一直線（0, 1/2, 1）　B 自然対数／2 を底とする対数　S 画像を保存
// ============================================

const NMAX4 = 64;                        // ★ N の上限
let triPts4 = [], labelN4 = 2, grab4 = -1, grabSide4 = 0, bits4 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  triPts4 = equilateral4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function equilateral4() { let h = Math.sqrt(3) / 2; return [{ x: -0.5, y: -h / 3 }, { x: 0.5, y: -h / 3 }, { x: 0, y: (2 * h) / 3 }]; }
function perim4(t) { return ptDist(t[0], t[1]) + ptDist(t[1], t[2]) + ptDist(t[2], t[0]); }
function sharedPrice4(t, n) { return halfPerim(t) * Math.log(n); }           // 共有：W(S)·log N
function wiresPrice4(t, n) { return perim4(t) * Math.log(n); }               // ワイヤー 3 本：辺の長さの和 × log N
function mergePrice4(t, k, n) { return (ptDist(t[k], t[(k + 1) % 3]) + ptDist(t[k], t[(k + 2) % 3])) * Math.log(n); }   // 頂点 k から出る 2 本

function setStage4(side) { let w = (width - 90) * 0.36; stageSet(30 + side * (w + 16), 96, w, height - 330, Math.min(w, height - 330) / 2.6); }
function draw() {
  draftBg();
  hudTitle('1 つのラベルを 3 人で共有（左）と、3 本の別々のワイヤー（右）', 'ドラッグ 頂点を動かす　↑↓ ラベルの値の数 N　E 正三角形　L 一直線（0, 1/2, 1）　B 自然対数／2 を底とする対数　S 画像を保存');
  let div = bits4 ? LN2 : 1, names = ['a', 'b', 'c'];
  for (let side = 0; side < 2; side++) {
    setStage4(side); stageFrame(); stageClip();
    if (side === 0) drawHullShape(triPts4, CYAN, 60);
    else { let cols = [AMBER, CYAN, VIOLET]; for (let k = 0; k < 3; k++) { drawWire(triPts4[k], triPts4[(k + 1) % 3], cols[k], 5);
      let a = triPts4[k], b = triPts4[(k + 1) % 3]; noStroke(); fill(...cols[k]); textSize(13); textAlign(CENTER, CENTER); let mx4 = (w2sx(a.x) + w2sx(b.x)) / 2, my4 = (w2sy(a.y) + w2sy(b.y)) / 2, c4 = triPts4[(k + 2) % 3];
      let ox4 = mx4 - w2sx(c4.x), oy4 = my4 - w2sy(c4.y), ol4 = Math.hypot(ox4, oy4);   // 向かいの頂点から遠ざかる向き
      if (ol4 < 1e-9) { ox4 = 0; oy4 = -1; ol4 = 1; }
      text('ラベル ' + (k + 1), mx4 + (ox4 / ol4) * 34, my4 + (oy4 / ol4) * 18); } }
    for (let k = 0; k < 3; k++) drawSite(triPts4[k], side === 0 ? CYAN : PANEL, names[k] + (side === 0 ? '：同じ値' : ''));
    stageUnclip();
    note(side === 0 ? '共有：3 頂点が同じラベル（' + labelN4 + ' 値）' : 'ワイヤー 3 本：辺ごとに別のラベル（各 ' + labelN4 + ' 値）', stg.x + 14, stg.y + 24, INK, 15);
    let v = (side === 0 ? sharedPrice4(triPts4, labelN4) : wiresPrice4(triPts4, labelN4)) / div;
    note((side === 0 ? '周の半分 × log N = ' : '周 × log N = ') + fmtN(v, 4), stg.x + 14, stg.y + stg.h + 30, side === 0 ? CYAN : AMBER, 20);
  }
  // ---- 下の棒グラフと右の欄
  setStage4(0);
  let by = stg.y + stg.h + 56, bw = 2 * stg.w + 16, top = wiresPrice4(triPts4, labelN4) / div || 1;
  let rowsB = [['共有（周の半分）', sharedPrice4(triPts4, labelN4) / div, CYAN]];
  for (let k = 0; k < 3; k++) rowsB.push([names[k] + ' で 2 本を合流', mergePrice4(triPts4, k, labelN4) / div, LINEC]);
  rowsB.push(['ワイヤー 3 本（周）', top, AMBER]);
  for (let i = 0; i < rowsB.length; i++) { let y = by + i * 24; note(rowsB[i][0], 30, y + 12, INK, 13); noStroke(); fill(...rowsB[i][2]); rect(190, y, ((bw - 240) * rowsB[i][1]) / top, 15, 3); note(fmtN(rowsB[i][1], 4), 196 + ((bw - 240) * rowsB[i][1]) / top, y + 12, INK, 13); }
  setStage4(1); let px = stg.x + stg.w + 24;
  penAt(px, 100, width - px - 30);
  let pm = perim4(triPts4);
  pen('辺の長さ：' + fmtN(ptDist(triPts4[0], triPts4[1]), 3) + '、' + fmtN(ptDist(triPts4[1], triPts4[2]), 3) + '、' + fmtN(ptDist(triPts4[2], triPts4[0]), 3), INK, 15);
  pen('周 = ' + fmtN(pm, 4) + '　　N = ' + labelN4 + '　　' + (bits4 ? 'log₂ N = ' + fmtN(Math.log2(labelN4), 4) : 'log N = ' + fmtN(Math.log(labelN4), 4)), INK, 15);
  penGap();
  pen('【主張】の枠組みでの値段' + (bits4 ? '（2 を底とする対数）' : '（自然対数）'));
  pen('共有　　　　' + fmtN(sharedPrice4(triPts4, labelN4) / div, 4), CYAN, 20);
  pen('ワイヤー 3 本　' + fmtN(top, 4), AMBER, 20);
  pen('比はいつも 2。「同じ情報を 3 人が持つ」のは「3 組が別々の情報を持つ」のちょうど半額。', INK, 14);
  penGap();
  pen('【古典】a–b と a–c の 2 本のワイヤーを頂点 a で「同じ値のときだけ残す」写像にかけると、共有ラベルになる。写像は値段を上げないので 共有 ≤ 2 辺の和。灰色の棒 3 本がそれ。');
  pen('どの形でも、共有の棒は灰色の棒より短い（周の半分 ≤ 2 辺の和）。一直線に並べると、いちばん短い灰色の棒とちょうど同じになる。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  grab4 = -1;
  for (let side = 0; side < 2 && grab4 < 0; side++) { setStage4(side); grab4 = grabPoint(triPts4, mouseX, mouseY, 20); grabSide4 = side; }
}
function mouseDragged() { if (grab4 >= 0) { setStage4(grabSide4); movePoint(triPts4[grab4], mouseX, mouseY); } }
function mouseReleased() { grab4 = -1; }
function keyPressed() {
  if (key === UP_ARROW) labelN4 = Math.min(NMAX4, labelN4 + 1);
  if (key === DOWN_ARROW) labelN4 = Math.max(2, labelN4 - 1);
  if (key === 'e' || key === 'E') triPts4 = equilateral4();
  if (key === 'l' || key === 'L') triPts4 = [{ x: -0.5, y: 0 }, { x: 0, y: 0 }, { x: 0.5, y: 0 }];
  if (key === 'b' || key === 'B') bits4 = !bits4;
  if (key === 's' || key === 'S') saveCanvas('shared_bit_triangle', 'png');
  return false;
}

// やってみよう
// 1. E で正三角形にもどし、B で 2 を底とする対数にする。共有は 1.5 ビット分、ワイヤー 3 本は 3 ビット分の値段になっている？
// 2. L で一直線に並べる。共有の値段は、両端だけで共有するときと同じ（まん中の人は無料）
// 3. 頂点を 1 つ遠くへ引っぱる。共有の値段は、ほぼ「遠い頂点までの距離」になる。なぜ？
// 4. 3 人が同じ 1 ビットを持つのと、2 人ずつ 3 組が別々の 1 ビットを持つのは、情報としてどうちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let eq = equilateral4();
  check('1 辺 1 の正三角形：辺はどれも 1、共有 = (3/2)·log 2、ワイヤー 3 本 = 3·log 2（誤差 1e-12）', near(ptDist(eq[0], eq[1]), 1, 1e-12) && near(ptDist(eq[1], eq[2]), 1, 1e-12) && near(sharedPrice4(eq, 2), 1.5 * LN2, 1e-12) && near(wiresPrice4(eq, 2), 3 * LN2, 1e-12));
  let two = true, tri = true;
  for (let s = 1; s <= 30; s++) {
    let t = randomPts(3, 40 + s, 1.5); if (s % 5 === 0) t[2] = { x: (t[0].x + t[1].x) / 2, y: (t[0].y + t[1].y) / 2 };   // ときどき一直線
    if (!near(wiresPrice4(t, 3), 2 * sharedPrice4(t, 3), 1e-12)) two = false;
    for (let k = 0; k < 3; k++) if (sharedPrice4(t, 3) > mergePrice4(t, k, 3) + 1e-12) tri = false;
  }
  check('ワイヤー 3 本の値段は、共有のちょうど 2 倍（種つきの 30 個の三角形、一直線の場合もふくむ）', two);
  check('共有の値段 ≤ 1 つの頂点で 2 本を合流させた値段（30 個 × 3 頂点）', tri);
  let ln = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }];
  check('一直線 0, 1/2, 1：共有 = log 2（両端だけの共有と同じ）で、まん中で合流させた値段と一致', near(sharedPrice4(ln, 2), LN2, 1e-15) && near(sharedPrice4([ln[0], ln[2]], 2), LN2, 1e-15) && near(mergePrice4(ln, 1, 2), LN2, 1e-15));
  check('N = 4 の値段は N = 2 のちょうど 2 倍（log 4 = 2·log 2）', near(sharedPrice4(eq, 4), 2 * sharedPrice4(eq, 2), 1e-12));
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
