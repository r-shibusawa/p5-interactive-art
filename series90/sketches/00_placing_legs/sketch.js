// ============================================
// 00 足を平面に置く ─ テンソル T = Σ e_i ⊗ e_f(i) ⊗ e_g(i) には足（添字）が 3 本ある：i（全部のラベル）、f(i)、g(i)。
// この 3 本を平面の点に置く。同じ点に置いた足は 1 つの空間にまとめられ（組になる）、線形写像は「点ごとに 1 つ」しか使えない。
// 【古典】足を 2 組に分けると行列になり、そのランク（独立な行の数）は「ちがう値の組の数」に等しい。
// 【主張】2026 年 11 月の OpenAI のプレプリントによれば、置かれたテンソルに値段 H をつけられる（存在が主張されている）。
//          ここで数を出すのは、公理から値が決まってしまう場合だけ。それ以外は「計算できない」と表示する。
// ドラッグ 足を動かす（近づけて放すと同じ点に重なる）　1〜4 テンソルを選ぶ　R 置き直す　S 画像を保存
// ============================================

const PRESETS0 = [                       // ★ テンソルの例：i は 0 … n − 1、f と g は i の関数
  { name: '独立な 2 ビット', n: 4, f: (i) => i % 2, g: (i) => i >> 1 },
  { name: '同じラベルを 3 か所に', n: 3, f: (i) => i, g: (i) => i },
  { name: '2 値と 3 値', n: 6, f: (i) => i % 2, g: (i) => i % 3 },
  { name: '階段（一般の形）', n: 3, f: (i) => (i >= 1 ? 1 : 0), g: (i) => (i >= 2 ? 1 : 0) },
];
const SNAP0 = 0.22;                      // ★ これより近くで放すと同じ点に重なる
const LEG_NAMES0 = ['i', 'f(i)', 'g(i)'];
const START0 = [[-1.3, -0.7], [1.2, -0.8], [-0.2, 1.1]];
let legPts0 = START0.map((p) => ({ x: p[0], y: p[1] })), which0 = 0, grab0 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function termsOf0(ps) {                  // テンソルを「項の列」にする：項 i は足の番号 (i, f(i), g(i))
  let terms = [], df = 0, dg = 0;
  for (let i = 0; i < ps.n; i++) { terms.push({ ix: [i, ps.f(i), ps.g(i)] }); df = Math.max(df, ps.f(i) + 1); dg = Math.max(dg, ps.g(i) + 1); }
  return { terms, dims: [ps.n, df, dg] };
}
function countDistinct0(ps, legIdx) {    // 足の組 legIdx が見る「ちがう値の組」の数
  let seen = {}; for (let t of termsOf0(ps).terms) seen[legIdx.map((k) => t.ix[k]).join(',')] = 1;
  return Object.keys(seen).length;
}
function groupsOf0(pts) {                // 同じ点にある足をまとめる → [[足の番号, …], …]
  let gs = [];
  for (let k = 0; k < pts.length; k++) { let g = gs.find((q) => pts[q[0]].x === pts[k].x && pts[q[0]].y === pts[k].y); if (g) g.push(k); else gs.push([k]); }
  return gs;
}
function price0(ps, pts) {               // 値段 H：公理から決まる場合だけ数を返す
  let gs = groupsOf0(pts), tt = termsOf0(ps);
  if (gs.length === 1) return { known: true, h: 0, why: '足が全部 1 点にある → 広がり W = 0 → H = 0' };
  if (gs.length === 2) {
    let r = flatRank(tt.terms, tt.dims, gs[0]), d = ptDist(pts[gs[0][0]], pts[gs[1][0]]);
    return { known: true, h: d * Math.log(r), r, why: '2 点の行列（ランク ' + r + '）→ 距離 × log ' + r };
  }
  let nf = countDistinct0(ps, [1]), ng = countDistinct0(ps, [2]);
  if (nf === ps.n && ng === ps.n) return { known: true, h: halfPerim(pts) * Math.log(ps.n), why: '3 点で同じラベル（' + ps.n + ' 値）→ W(S) × log ' + ps.n };
  if (nf * ng === ps.n && countDistinct0(ps, [1, 2]) === ps.n)
    return { known: true, h: ptDist(pts[0], pts[1]) * Math.log(nf) + ptDist(pts[0], pts[2]) * Math.log(ng), why: 'i は (f, g) の組そのもの → i–f のワイヤー（' + nf + ' 値）と i–g のワイヤー（' + ng + ' 値）の積 → 長さ × log の和' };
  return { known: false, h: NaN, why: '値は一般には計算できない（存在だけが主張されている）' };
}

function draw() {
  draftBg();
  hudTitle('足を平面に置く：' + PRESETS0[which0].name, 'ドラッグ 足を動かす（近づけて放すと同じ点に重なる）　1〜4 テンソルを選ぶ　R 置き直す　S 画像を保存');
  stageSet(30, 96, width * 0.6, height - 140, Math.min(width * 0.6, height - 140) / 4.2);
  stageFrame();
  let ps = PRESETS0[which0], tt = termsOf0(ps), gs = groupsOf0(legPts0);
  for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) drawWire(legPts0[gs[a][0]], legPts0[gs[b][0]], LINEC, 2);
  for (let g of gs) {                    // 点ごとに「写像 1 つ」の箱
    let p = legPts0[g[0]], dim = 1; for (let k of g) dim *= tt.dims[k];
    let px = w2sx(p.x), py = w2sy(p.y), col = g.length > 1 ? AMBER : CYAN;
    stroke(...col); strokeWeight(2); fill(col[0], col[1], col[2], 30); rect(px - 34, py - 34, 68, 68, 10);
    drawSite(p, col, '', 18);
    noStroke(); fill(...INK); textSize(16); textAlign(CENTER, BASELINE); text(g.map((k) => LEG_NAMES0[k]).join(' と '), px, py - 42);
    fill(...DIMC); textSize(12); text('写像 1 つ（' + g.map((k) => tt.dims[k]).join(' × ') + (g.length > 1 ? ' = ' + dim : '') + ' 次元）', px, py + 52);
  }
  if (grab0 >= 0) for (let k = 0; k < 3; k++) if (k !== grab0 && ptDist(legPts0[k], legPts0[grab0]) < SNAP0) { noFill(); stroke(...AMBER); strokeWeight(2); circle(w2sx(legPts0[k].x), w2sy(legPts0[k].y), 2 * SNAP0 * stg.sc); }
  // ---- 右の欄
  penAt(stg.x + stg.w + 24, 100, width - stg.x - stg.w - 54);
  pen('T = Σ e_i ⊗ e_f(i) ⊗ e_g(i)　（i = 0 … ' + (ps.n - 1) + '）', INK, 16);
  let rowsTxt = []; for (let i = 0; i < ps.n; i++) rowsTxt.push('i = ' + i + ' → f = ' + ps.f(i) + ', g = ' + ps.g(i));
  pen(rowsTxt.join('\n'), DIMC, 13);
  penGap();
  pen('点の数：' + gs.length + '　（同じ点の足は 1 つの空間にまとまる）', INK, 15);
  pen('【古典】足を 1 本だけ切り離した行列のランク（= その足がとる値の数）');
  pen('  i：' + flatRank(tt.terms, tt.dims, [0]) + '　　f(i)：' + flatRank(tt.terms, tt.dims, [1]) + '　　g(i)：' + flatRank(tt.terms, tt.dims, [2]), INK, 15);
  penGap();
  let pr = price0(ps, legPts0);
  pen('【主張】の枠組みでの値段 H（自然対数）');
  pen(pr.known ? 'H = ' + fmtN(pr.h, 4) : 'H = ？', pr.known ? INK : BADC, 24);
  pen(pr.why, pr.known ? DIMC : BADC, 13);
  penGap();
  pen('線形写像は点ごとに 1 つ。同じ点にまとめた足どうしは自由に混ぜられるが、離れた足どうしは混ぜられない。だから「どこに置くか」で、できることが変わる。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() { grab0 = grabPoint(legPts0, mouseX, mouseY, 30); }
function mouseDragged() { if (grab0 >= 0) movePoint(legPts0[grab0], mouseX, mouseY); }
function mouseReleased() {
  if (grab0 >= 0) for (let k = 0; k < 3; k++) if (k !== grab0 && ptDist(legPts0[k], legPts0[grab0]) < SNAP0) { legPts0[grab0].x = legPts0[k].x; legPts0[grab0].y = legPts0[k].y; break; }
  grab0 = -1;
}
function keyPressed() {
  if (key >= '1' && key <= '4') which0 = +key - 1;
  if (key === 'r' || key === 'R') legPts0 = START0.map((p) => ({ x: p[0], y: p[1] }));
  if (key === 's' || key === 'S') saveCanvas('placing_legs', 'png');
  return false;
}

// やってみよう
// 1. 「独立な 2 ビット」で f(i) を i に重ねると、H はどう変わる？ g(i) も重ねると？
// 2. 「同じラベルを 3 か所に」で 3 点を一直線に並べ、まん中の点を動かす。H が変わらないのはどんなとき？
// 3. 「階段」は 3 点に分けると H = ？ になる。2 点にまとめると計算できるのはなぜ？（行列になるから）
// 4. ★ PRESETS0 に自分の f と g を足してみよう（例：n: 4, f: (i) => i % 2, g: (i) => i % 2）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, okAll = true;
  for (let ps of PRESETS0) {
    let tt = termsOf0(ps);
    for (let side of [[0], [1], [2], [0, 1], [0, 2], [1, 2]]) {   // ランク = ちがう値の組の数（小さいほうの側で数える）
      let other = [0, 1, 2].filter((k) => side.indexOf(k) < 0);
      if (flatRank(tt.terms, tt.dims, side) !== Math.min(countDistinct0(ps, side), countDistinct0(ps, other))) ok = false;
    }
    if (flatRank(tt.terms, tt.dims, [0]) !== ps.n) okAll = false;
  }
  check('足を 2 組に分けた行列のランク = ちがう値の組の数（4 つの例 × 6 通りの分け方、BigInt の消去法）', ok);
  check('全部のラベル i を切り離した行列のランクは n', okAll);
  let one = [{ x: 0.3, y: 0.2 }, { x: 0.3, y: 0.2 }, { x: 0.3, y: 0.2 }];
  check('3 本とも同じ点なら点は 1 つで H = 0', groupsOf0(one).length === 1 && PRESETS0.every((ps) => price0(ps, one).h === 0));
  let two = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 3, y: 4 }], p0 = price0(PRESETS0[0], two);
  check('i と f(i) を重ねて g(i) を距離 5 に置くと H = 5·log 2', groupsOf0(two).length === 2 && p0.r === 2 && near(p0.h, 5 * LN2, 1e-12));
  let tri = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }];
  check('独立な 2 ビットを (0,0), (1,0), (0,1) に置くと H = 2·log 2（ワイヤー 2 本）', near(price0(PRESETS0[0], tri).h, 2 * LN2, 1e-12));
  check('同じラベル（3 値）を同じ 3 点に置くと H = (1 + 1/√2)·log 3', near(price0(PRESETS0[1], tri).h, (1 + Math.SQRT1_2) * Math.log(3), 1e-12));
  check('2 値と 3 値：H = log 2 + log 3 = log 6、階段は 3 点では「計算できない」', near(price0(PRESETS0[2], tri).h, Math.log(6), 1e-12) && !price0(PRESETS0[3], tri).known && price0(PRESETS0[3], two).known);
  let big = tri.map((p) => ({ x: 2.5 * p.x, y: 2.5 * p.y }));
  check('全体を 2.5 倍に広げると H も 2.5 倍（3 つの例）', [0, 1, 2].every((k) => near(price0(PRESETS0[k], big).h, 2.5 * price0(PRESETS0[k], tri).h, 1e-12)));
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
