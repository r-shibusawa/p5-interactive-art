// ============================================
// 08 一緒に持つ・別々に持つ ─ 2 つのビット w, z と、その和 y = w + z（2 で割った余り）を考える。
// 足は 3 本：原点 O に「全部のラベル (w, z)」、点 x_w に w、点 x_z に z。
// 【古典】w と z の足を 1 つの点にまとめると、その点の線形写像 1 つで e_(w,z) → e_(w,z,w+z) と書きかえられる（和 y は無料）。
//          別々の点にあると、どちらの点の写像も w と z の両方は見られない。x_w の足に y を足すと、その足を切り離した
//          行列のランクが 2 → 4 に上がる。点ごとの写像はランクを上げられないので、これは無料ではできない。
// 【読み】Eto の解説にある例を再計算したもの：x_w = (1, 0)、x_z = (0, 1) のとき、w と z が独立なら値段は 2·log 2、
//          z = w にしばると (1 + 1/√2)·log 2。差 (1 − 1/√2)·log 2 を「別々に持った 2 つが和について運ぶ情報」と読む。
// 【主張】値段そのもの（ワイヤーは長さ、共有ラベルは周の半分）は OpenAI のプレプリント（2026 年 11 月）の枠組みによる。
// ドラッグ x_w, x_z を動かす　G まとめる／分ける　C 独立／z = w　R Eto の例の位置にもどす　S 画像を保存
// ============================================

const START8 = [[1, 0], [0, 1]];         // ★ x_w と x_z の最初の位置（Eto の例）
let legW8 = { x: 1, y: 0 }, legZ8 = { x: 0, y: 1 }, grouped8 = false, tied8 = false, grab8 = -1;
const ORIGIN8 = { x: 0, y: 0 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function terms8(tied, withSum) {         // テンソルの項。足は [O：(w,z) の 4 値, x_w：w（または (w, y) の 4 値）, x_z：z]
  let terms = [];
  for (let w = 0; w < 2; w++) for (let z = 0; z < 2; z++) { if (tied && z !== w) continue; let y = (w + z) % 2; terms.push({ ix: [2 * w + z, withSum ? 2 * w + y : w, z] }); }
  return { terms, dims: [4, withSum ? 4 : 2, 2] };
}
function freshPrice8(pw, pz) { return (ptDist(ORIGIN8, pw) + ptDist(ORIGIN8, pz)) * LN2; }      // 独立：O–x_w と O–x_z のワイヤー 2 本
function tiedPrice8(pw, pz) { return halfPerim([ORIGIN8, pw, pz]) * LN2; }                      // z = w：3 点の共有ラベル
function sumMap8() {                     // 1 点にまとめたときの写像 e_(w,z) → e_(w,z,y)：8 行 4 列の 0/1 の行列
  let m = []; for (let r = 0; r < 8; r++) m.push([0, 0, 0, 0]);
  for (let w = 0; w < 2; w++) for (let z = 0; z < 2; z++) m[4 * w + 2 * z + ((w + z) % 2)][2 * w + z] = 1;
  return m;
}

function draw() {
  draftBg();
  hudTitle('一緒に持つ・別々に持つ：' + (grouped8 ? 'w と z を 1 点にまとめた' : 'w と z を別々の点に置いた') + '（' + (tied8 ? 'z = w にしばる' : 'w, z は独立') + '）', 'ドラッグ 点を動かす　G まとめる／分ける　C 独立／z = w　R Eto の例の位置にもどす　S 画像を保存');
  stageSet(30, 96, width * 0.52, height - 140, Math.min(width * 0.52, height - 140) / 3.6, 0.45, 0.45);
  stageFrame(); stageClip();
  let pw = legW8, pz = grouped8 ? legW8 : legZ8;
  if (tied8) drawHullShape([ORIGIN8, pw, pz], CYAN, 50);
  else { drawWire(ORIGIN8, pw, AMBER, 5); if (!grouped8) drawWire(ORIGIN8, pz, VIOLET, 5); else { let ox = 5; stroke(...VIOLET); strokeWeight(5); line(w2sx(0) + ox, w2sy(0) + ox, w2sx(pw.x) + ox, w2sy(pw.y) + ox); } }
  drawSite(ORIGIN8, PANEL, 'O：(w, z)', 18);
  if (grouped8) drawSite(pw, AMBER, 'w と z（1 点）→ y = w + z も無料', 20);
  else { drawSite(pw, AMBER, 'x_w：w', 18); drawSite(pz, VIOLET, 'x_z：z', 18); }
  stageUnclip();
  // ---- 右の欄
  let px = stg.x + stg.w + 24; penAt(px, 100, width - px - 30);
  let fresh = freshPrice8(pw, pz), tie = tiedPrice8(pw, pz), t0 = terms8(tied8, false), t1 = terms8(tied8, true);
  pen('|x_w| = ' + fmtN(ptDist(ORIGIN8, pw), 3) + '　|x_z| = ' + fmtN(ptDist(ORIGIN8, pz), 3) + '　|x_w − x_z| = ' + fmtN(ptDist(pw, pz), 3), INK, 14);
  pen('【主張】の枠組みでの値段（自然対数）');
  pen('独立（ワイヤー 2 本）：(|x_w| + |x_z|)·log 2 = ' + fmtN(fresh, 4), tied8 ? DIMC : INK, tied8 ? 14 : 17);
  pen('z = w（3 点で共有）：W·log 2 = ' + fmtN(tie, 4), tied8 ? INK : DIMC, tied8 ? 17 : 14);
  pen('【読み】差 = ' + fmtN(fresh - tie, 4) + (grouped8 ? '' : '　（Eto の例では (1 − 1/√2)·log 2 = ' + fmtN((1 - Math.SQRT1_2) * LN2, 4) + '）'));
  penGap();
  pen('【古典】和 y = w + z を x_w の足に書き足せるか');
  if (grouped8) {
    pen('できる（無料）。w と z が同じ点にあるので、その点の写像 1 つで (w, z) → (w, z, y)。下がその写像（列 = (w,z)、行 = (w,z,y)、ランク ' + rankBig(sumMap8()) + '）', OKC, 14);
    let m = sumMap8(); textSize(13); textAlign(CENTER, BASELINE); noStroke();
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { fill(...(m[r][c] ? INK : LINEC)); text(m[r][c], px + 20 + c * 26, penY + 14 + r * 17); }
    penGap(8 * 17 + 8);
  } else {
    let r0 = flatRank(t0.terms, t0.dims, [1]), r1 = flatRank(t1.terms, t1.dims, [1]);
    pen('x_w の足を切り離した行列のランク：いま ' + r0 + ' → y を書き足すと ' + r1, INK, 15);
    pen(r1 > r0 ? '点ごとの写像ではランクは上がらない → 無料ではできない。別々に持っているだけでは、和は手に入らない。' : 'ランクは変わらない（z = w なら y = 0 と決まっているので、書き足すものがない）。', r1 > r0 ? BADC : OKC, 14);
    pen('【主張】y は O にはある（(w, z) から決まる）。O から x_w へコピーする値段は高々 |x_w|·log 2 = ' + fmtN(ptDist(ORIGIN8, pw) * LN2, 4));
  }
  penGap();
  pen('足を 1 本だけ切り離したランク：O ' + flatRank(t0.terms, t0.dims, [0]) + '、x_w ' + flatRank(t0.terms, t0.dims, [1]) + '、x_z ' + flatRank(t0.terms, t0.dims, [2]), DIMC, 13);
  drawSelfTest();
}
function mousePressed() { grab8 = grabPoint(grouped8 ? [legW8] : [legW8, legZ8], mouseX, mouseY, 24); }
function mouseDragged() { if (grab8 >= 0) movePoint(grab8 === 0 ? legW8 : legZ8, mouseX, mouseY); }
function mouseReleased() { grab8 = -1; }
function keyPressed() {
  if (key === 'g' || key === 'G') grouped8 = !grouped8;
  if (key === 'c' || key === 'C') tied8 = !tied8;
  if (key === 'r' || key === 'R') { legW8 = { x: START8[0][0], y: START8[0][1] }; legZ8 = { x: START8[1][0], y: START8[1][1] }; grouped8 = false; tied8 = false; }
  if (key === 's' || key === 'S') saveCanvas('together_or_apart', 'png');
  return false;
}

// やってみよう
// 1. R で最初の位置にして、C で「独立」と「z = w」を切りかえる。値段は 2·log 2 ≈ 1.386 と (1 + 1/√2)·log 2 ≈ 1.183 になっている？
// 2. x_z を x_w の反対側（O をはさんで一直線）に動かす。差は 0 になる。なぜ？（3 点の周の半分 = 2 本の長さの和）
// 3. x_z を x_w と同じ向きに動かす。差はいちばん大きくなる。そのときの差は？
// 4. G でまとめると、和 y が無料で作れる。「どこに置くか」が「何ができるか」を決めている

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pw = { x: 1, y: 0 }, pz = { x: 0, y: 1 };
  check('Eto の例：独立なら 2·log 2、z = w なら (1 + 1/√2)·log 2（誤差 1e-12）', near(freshPrice8(pw, pz), 2 * LN2, 1e-12) && near(tiedPrice8(pw, pz), (1 + Math.SQRT1_2) * LN2, 1e-12));
  check('差は (1 − 1/√2)·log 2', near(freshPrice8(pw, pz) - tiedPrice8(pw, pz), (1 - Math.SQRT1_2) * LN2, 1e-12));
  let f = terms8(false, false), t = terms8(true, false), fs = terms8(false, true), ts = terms8(true, true);
  check('切り離したランク：独立なら (O, x_w, x_z) = (4, 2, 2)、z = w なら (2, 2, 2)', [0, 1, 2].map((k) => flatRank(f.terms, f.dims, [k])).join() === '4,2,2' && [0, 1, 2].map((k) => flatRank(t.terms, t.dims, [k])).join() === '2,2,2');
  check('x_w の足に y = w + z を書き足すと、独立ならランクが 2 → 4 に上がり、z = w なら 2 のまま', flatRank(fs.terms, fs.dims, [1]) === 4 && flatRank(ts.terms, ts.dims, [1]) === 2);
  let m = sumMap8(), cols = true; for (let c = 0; c < 4; c++) { let s = 0; for (let r = 0; r < 8; r++) s += m[r][c]; if (s !== 1) cols = false; }
  check('まとめたときの写像 (w, z) → (w, z, y) は 0/1 の行列で、各列に 1 が 1 つ、ランク 4（もとにもどせる）', cols && rankBig(m) === 4);
  let ge = true, opp = true;
  for (let s = 1; s <= 30; s++) { let p = randomPts(2, 60 + s, 1.5); if (freshPrice8(p[0], p[1]) < tiedPrice8(p[0], p[1]) - 1e-12) ge = false;
    let q = { x: -0.7 * p[0].x, y: -0.7 * p[0].y }; if (!near(freshPrice8(p[0], q), tiedPrice8(p[0], q), 1e-12)) opp = false; }
  check('独立の値段 ≥ z = w の値段（種つきの 30 通り）。O をはさんで反対向きなら等しい', ge && opp);
  check('1 点にまとめる（x_z = x_w）と、独立は |x|·log 4、z = w は |x|·log 2', near(freshPrice8(pw, pw), Math.log(4), 1e-12) && near(tiedPrice8(pw, pw), LN2, 1e-12));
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
