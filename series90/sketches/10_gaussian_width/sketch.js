// ============================================
// 10 乱数で幅を測る ─ 平面の標準正規分布のベクトル g（各成分が平均 0・分散 1 の乱数）をたくさん引いて、
// 「S の点のうち、g の方向にいちばん進んだ点の内積」の平均をとる。
// 【古典】W(S) = √(2π) × E[ max_x ⟨g, x⟩ ]（ガウス幅）。サンプルを増やすと、凸包の周の半分に近づく。
//          g の向きは一様なので、頂点 v が「いちばん進んだ点」に選ばれる確率は、その頂点の外角 ÷ 360°。
// 【主張】この式で定義した W(S) が共有ラベルの値段を決める、というのが OpenAI のプレプリント（2026 年 11 月）の主張。
//          この式は平面でなくても（何次元でも）そのまま使える。
// 乱数は種つき（mulberry32 + ボックス–ミュラー法）なので、同じ種なら同じ結果。
// ドラッグ 点を動かす（数え直し）　クリック 点を足す　Z 点を消す　スペース 止める／再開　N 新しい種　S 画像を保存
// ============================================

const PER_FRAME10 = 60;                  // ★ 1 フレームに引く乱数の数
const MAX_SAMPLES10 = 400000;            // ここまで引いたら止める
let sitePts10 = [{ x: -1.0, y: -0.6 }, { x: 0.9, y: -0.7 }, { x: 1.1, y: 0.5 }, { x: -0.3, y: 0.9 }, { x: 0.1, y: 0.1 }];
let seed10 = 1, cnt10 = 0, sum10 = 0, sumSq10 = 0, hits10 = [], recent10 = [], trace10 = [], run10 = true, grab10 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { seedRng(1000 + seed10); cnt10 = 0; sum10 = 0; sumSq10 = 0; hits10 = sitePts10.map(() => 0); recent10 = []; trace10 = []; }
function sampleMax10(pts) {              // g を 1 つ引いて、いちばん進んだ点の番号と √(2π)·内積 を返す
  let gx = randn(), gy = randn(), bi = 0, bv = -Infinity;
  for (let i = 0; i < pts.length; i++) { let v = gx * pts[i].x + gy * pts[i].y; if (v > bv) { bv = v; bi = i; } }
  return { gx, gy, i: bi, v: Math.sqrt(2 * Math.PI) * bv };
}
function extAngles10(pts) {              // 凸包の各頂点の外角（合計 2π）。凸包にない点は 0
  let hp = hullOf(pts), out = pts.map(() => 0), m = hp.length;
  if (m === 1) { out[pts.findIndex((p) => p.x === hp[0].x && p.y === hp[0].y)] = 2 * Math.PI; return out; }
  for (let k = 0; k < m; k++) {
    let a = hp[(k + m - 1) % m], b = hp[k], c = hp[(k + 1) % m], t1 = Math.atan2(b.y - a.y, b.x - a.x), t2 = Math.atan2(c.y - b.y, c.x - b.x);
    let d = m === 2 ? Math.PI : ((t2 - t1) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    out[pts.findIndex((p) => p.x === b.x && p.y === b.y)] = d;
  }
  return out;
}

function draw() {
  draftBg();
  hudTitle('乱数で幅を測る：W(S) = √(2π) × E[max ⟨g, x⟩]', 'ドラッグ 点を動かす（数え直し）　クリック 点を足す　Z 点を消す　スペース 止める／再開　N 新しい種　S 画像を保存');
  stageSet(30, 96, width * 0.56, height - 140, Math.min(width * 0.56, height - 140) / 5);
  stageFrame(); stageClip();
  if (run10 && cnt10 < MAX_SAMPLES10) for (let k = 0; k < PER_FRAME10; k++) {
    let sm = sampleMax10(sitePts10); cnt10++; sum10 += sm.v; sumSq10 += sm.v * sm.v; hits10[sm.i]++;
    if (k < 2) { recent10.push(sm); if (recent10.length > 40) recent10.shift(); }
    if (cnt10 === Math.ceil(Math.pow(1.12, trace10.length + 20))) trace10.push([cnt10, sum10 / cnt10]);
  }
  drawHullShape(sitePts10, CYAN, 36);
  for (let j = 0; j < recent10.length; j++) {   // 最近の g：原点からの矢印と、選ばれた点への線
    let sm = recent10[j], al = 40 + (150 * j) / recent10.length, p = sitePts10[Math.min(sm.i, sitePts10.length - 1)];
    stroke(AMBER[0], AMBER[1], AMBER[2], al); strokeWeight(1.2); arrowLine(w2sx(0), w2sy(0), w2sx(sm.gx * 0.8), w2sy(sm.gy * 0.8), 6);
    if (j === recent10.length - 1) { stroke(...AMBER); strokeWeight(2.5); arrowLine(w2sx(0), w2sy(0), w2sx(sm.gx * 0.8), w2sy(sm.gy * 0.8), 9); noFill(); circle(w2sx(p.x), w2sy(p.y), 30); }
  }
  let ext = extAngles10(sitePts10);
  for (let i = 0; i < sitePts10.length; i++) {
    let p = sitePts10[i]; drawSite(p, ext[i] > 0 ? AMBER : PANEL, '', ext[i] > 0 ? 15 : 11);
    if (cnt10 > 0) { noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(fmtN((100 * hits10[i]) / cnt10, 1) + '%（外角 ' + fmtN((100 * ext[i]) / (2 * Math.PI), 1) + '%）', w2sx(p.x) + 12, w2sy(p.y) + 16); }
  }
  noStroke(); fill(...INK); circle(w2sx(0), w2sy(0), 6);
  stageUnclip();
  // ---- 右：推定値の動き
  let px = stg.x + stg.w + 24, pw = width - px - 30, w = halfPerim(sitePts10), mean = cnt10 ? sum10 / cnt10 : 0, se = cnt10 > 1 ? Math.sqrt(Math.max(0, sumSq10 / cnt10 - mean * mean) / cnt10) : 0;
  let g = { x: px + 44, y: 140, w: pw - 54, h: 200, x0: Math.log10(10), x1: Math.log10(MAX_SAMPLES10), y0: w * 0.8, y1: w * 1.2 + 1e-9 };
  plotAxes(g, 'サンプルの数（10 の何乗）', '推定値', [1, 2, 3, 4, 5], [w * 0.8, w, w * 1.2]);
  stroke(...CYAN); strokeWeight(2); line(g.x, gY(g, w), g.x + g.w, gY(g, w));
  let pts = trace10.filter((t) => t[0] >= 10).map((t) => [gX(g, Math.log10(t[0])), gY(g, t[1])]);
  stroke(...AMBER); strokeWeight(2); polyline(pts);
  if (cnt10 >= 10) { noStroke(); fill(...AMBER); circle(gX(g, Math.log10(cnt10)), gY(g, mean), 9); }
  penAt(px, g.y + g.h + 50, pw);
  pen('サンプル ' + cnt10 + ' 個（種 ' + seed10 + '）' + (run10 ? '' : '　止めています'), INK, 15);
  pen('√(2π) × 平均 = ' + fmtN(mean, 4) + ' ± ' + fmtN(se, 4), AMBER, 21);
  pen('凸包の周の半分 W(S) = ' + fmtN(w, 4), CYAN, 21);
  pen('差 ÷ 標準誤差 = ' + (se > 0 ? fmtN((mean - w) / se, 2) : '—') + '　（±3 より外に出ることはめったにない）', DIMC, 13);
  penGap();
  pen('【古典】点のそばの % は「いちばん進んだ点」に選ばれた割合。かっこの中は 外角 ÷ 360°。凸包の中の点は 1 度も選ばれない。');
  pen('誤差は 1/√(サンプルの数) の速さでしか小さくならない。100 倍引いて、やっと 1 けた。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  grab10 = grabPoint(sitePts10, mouseX, mouseY, 16);
  if (grab10 < 0 && inStage(mouseX, mouseY) && sitePts10.length < 10) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); sitePts10.push(q); grab10 = sitePts10.length - 1; restart10(); }
}
function mouseDragged() { if (grab10 >= 0) { movePoint(sitePts10[grab10], mouseX, mouseY); restart10(); } }
function mouseReleased() { grab10 = -1; }
function keyPressed() {
  if (key === ' ') run10 = !run10;
  if (key === 'n' || key === 'N') { seed10++; restart10(); }
  if (key === 'z' || key === 'Z') { if (sitePts10.length > 1) { sitePts10.pop(); restart10(); } }
  if (key === 's' || key === 'S') saveCanvas('gaussian_width', 'png');
  return false;
}

// やってみよう
// 1. しばらく待って、オレンジの数が青緑の数に近づくのを見る。N で種を変えると、近づき方はどう変わる？
// 2. Z で 2 点にする。線分の W は長さ。√(2π) × E|g の 1 成分| × 長さ/2 … を手で計算してみよう（E|g_1| = √(2/π)）
// 3. とがった頂点と、なだらかな頂点。選ばれやすいのはどちら？ 外角とくらべよう
// 4. ★ PER_FRAME10 を 1 にして、1 個ずつ引くようすを見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, zmax = 0;
  for (let s = 1; s <= 6; s++) { let pts = randomPts(2 + s, 20 + s, 1.5), est = gaussWidthMC(pts, 20000, 77 + s), z = Math.abs(est.mean - halfPerim(pts)) / est.se; zmax = Math.max(zmax, z); if (!(z < 5) || !(est.se > 0)) ok = false; }
  check('√(2π)·E[max ⟨g, x⟩] の推定（種を決めた 20000 個）が周の半分から標準誤差の 5 倍以内（6 個の点の集まり。最大 ' + zmax.toFixed(2) + ' 倍）', ok);
  let seg = [{ x: -1.5, y: 0 }, { x: 1.5, y: 0 }], es = gaussWidthMC(seg, 20000, 5);
  check('線分（長さ 3）：推定が 3 から標準誤差の 5 倍以内。1 点なら推定の平均は 0 から 5 倍以内', Math.abs(es.mean - 3) < 5 * es.se && Math.abs(gaussWidthMC([{ x: 0.7, y: -0.4 }], 20000, 6).mean) < 5 * gaussWidthMC([{ x: 0.7, y: -0.4 }], 20000, 6).se);
  let e1 = gaussWidthMC(seg, 5000, 9), e2 = gaussWidthMC(seg, 5000, 9), st0 = rngState;
  check('同じ種なら同じ推定値（ビットまで同じ）。測っても、もとの乱数の位置は変わらない', e1.mean === e2.mean && e1.se === e2.se && rngState === st0);
  rngPush(123); let m1 = 0, m2 = 0, n = 40000; for (let i = 0; i < n; i++) { let v = randn(); m1 += v; m2 += v * v; } rngPop();
  check('ボックス–ミュラー法の乱数 40000 個：平均は 0 ± 5/√n、2 乗の平均は 1 ± 5·√(2/n)', Math.abs(m1 / n) < 5 / Math.sqrt(n) && Math.abs(m2 / n - 1) < 5 * Math.sqrt(2 / n));
  let pts = randomPts(6, 31, 1.5), ext = extAngles10(pts), tot = 0; for (let v of ext) tot += v;
  rngPush(321); let hit = pts.map(() => 0), nn = 30000; for (let i = 0; i < nn; i++) hit[sampleMax10(pts).i]++; rngPop();
  let fr = true; for (let i = 0; i < pts.length; i++) { let p = ext[i] / (2 * Math.PI); if (Math.abs(hit[i] / nn - p) > 5 * Math.sqrt(Math.max(p * (1 - p), 1e-9) / nn)) fr = false; if (p === 0 && hit[i] !== 0) fr = false; }
  check('外角の合計は 360°。頂点が選ばれる割合 = 外角 ÷ 360°（30000 個、5σ 以内）、凸包の中の点は 0 回', near(tot, 2 * Math.PI, 1e-9) && fr);
  check('線分の両端の外角はどちらも 180°、1 点なら 360°', near(extAngles10(seg)[0], Math.PI, 1e-12) && near(extAngles10(seg)[1], Math.PI, 1e-12) && near(extAngles10([{ x: 1, y: 1 }])[0], 2 * Math.PI, 1e-12));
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
