// ============================================
// 01 ワイヤーの値段は長さ ─ 2 つの点 A, B に足を 1 本ずつ置いた行列 M を考える。
// 【古典】A での行の操作と B での列の操作（どちらも「その点の線形写像 1 つ」）で、ランク r の行列は
//          「対角に 1 が r 個」の形 I_r にでき、逆にももどせる。だから置かれた行列で大事なのはランク r と距離だけ。
// 【主張】OpenAI のプレプリント（2026 年 11 月）の枠組みでは、r 値のラベルを運ぶワイヤーの値段は
//          H = 距離 × log r。全体を t 倍に広げると値段も t 倍になる。
// ドラッグ 点を動かす　↑↓ ランク r　← → 拡大率 t　N 新しい行列　B 自然対数／2 を底とする対数　S 画像を保存
// ============================================

const MAT_N1 = 6;                        // ★ 行列の大きさ（6 × 6）
let ptsA1 = [{ x: -1.0, y: -0.3 }, { x: 0.9, y: 0.5 }];   // 拡大する前の位置
let tRank1 = 3, zoom1 = 1, seed1 = 1, mat1 = null, matRank1 = 0, grab1 = -1, bits1 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  mat1 = makeRankMatrix1(MAT_N1, tRank1, seed1); matRank1 = rankBig(mat1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeRankMatrix1(n, r, seed) {   // ランクがちょうど r の整数の行列：I_r に「行を足す・列を足す」操作をくり返す（ランクは変わらない）
  rngPush(seed);
  let m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push(i === j && i < r ? 1 : 0); }
  for (let k = 0; k < 14; k++) {
    let a = rndInt(n), b = (a + 1 + rndInt(n - 1)) % n, c = rndInt(3) - 1;   // 行 a に 行 b の c 倍を足す
    for (let j = 0; j < n; j++) m[a][j] += c * m[b][j];
    let a2 = rndInt(n), b2 = (a2 + 1 + rndInt(n - 1)) % n, c2 = rndInt(3) - 1;   // 列 a2 に 列 b2 の c2 倍を足す
    for (let i = 0; i < n; i++) m[i][a2] += c2 * m[i][b2];
  }
  rngPop(); return m;
}
function wirePrice1(len, r) { return len * Math.log(r); }   // H = 距離 × log r（r = 0 なら −∞）
function kron1(a, b) {                   // クロネッカー積（同じ 2 点に置いた 2 つの行列のテンソル積）
  let out = []; for (let i = 0; i < a.length * b.length; i++) { out.push([]); for (let j = 0; j < a[0].length * b[0].length; j++) out[i].push(a[Math.floor(i / b.length)][Math.floor(j / b[0].length)] * b[i % b.length][j % b[0].length]); }
  return out;
}

function draw() {
  draftBg();
  hudTitle('ワイヤーの値段は長さ：H = 距離 × log（ランク）', 'ドラッグ 点を動かす　↑↓ ランク r　← → 拡大率 t　N 新しい行列　B 自然対数／2 を底とする対数　S 画像を保存');
  stageSet(30, 96, width * 0.6, height - 140, Math.min(width * 0.6, height - 140) / 5.2);
  stageFrame();
  let pa = { x: ptsA1[0].x * zoom1, y: ptsA1[0].y * zoom1 }, pb = { x: ptsA1[1].x * zoom1, y: ptsA1[1].y * zoom1 }, len = ptDist(pa, pb);
  if (zoom1 !== 1) { stroke(...LINEC); strokeWeight(2); dashOn(); line(w2sx(ptsA1[0].x), w2sy(ptsA1[0].y), w2sx(ptsA1[1].x), w2sy(ptsA1[1].y)); dashOff(); }
  for (let k = 0; k < matRank1; k++) {   // ランクの数だけ細い線を束ねて描く
    let off = (k - (matRank1 - 1) / 2) * 5, ux = (pb.y - pa.y) / Math.max(1e-9, len), uy = -(pb.x - pa.x) / Math.max(1e-9, len);
    stroke(...CYAN); strokeWeight(3); line(w2sx(pa.x) + ux * off, w2sy(pa.y) - uy * off, w2sx(pb.x) + ux * off, w2sy(pb.y) - uy * off);
  }
  drawSite(pa, AMBER, ''); drawSite(pb, AMBER, '');
  noStroke(); fill(...INK); textSize(14); textAlign(CENTER, BASELINE); {
    // 点の名前は、ワイヤーの外側（相手の点から遠ざかる向き）へ置く
    const dx1 = w2sx(pb.x) - w2sx(pa.x), dy1 = w2sy(pb.y) - w2sy(pa.y), dl1 = Math.hypot(dx1, dy1) || 1;
    text('A（行の足）', w2sx(pa.x) - (dx1 / dl1) * 58, w2sy(pa.y) - (dy1 / dl1) * 26 + 5);
    text('B（列の足）', w2sx(pb.x) + (dx1 / dl1) * 58, w2sy(pb.y) + (dy1 / dl1) * 26 + 5);
  }
  noStroke(); fill(...INK); textSize(15); textAlign(CENTER, BASELINE); {
    // ラベルはワイヤーの上側（法線方向）へずらして、点の名前と重ならないようにする
    const ex1 = w2sx(pb.x) - w2sx(pa.x), ey1 = w2sy(pb.y) - w2sy(pa.y), el1 = Math.hypot(ex1, ey1) || 1;
    let nx1 = -ey1 / el1, ny1 = ex1 / el1;
    if (ny1 > 0) { nx1 = -nx1; ny1 = -ny1; }
    text('距離 ℓ = ' + fmtN(len, 3), (w2sx(pa.x) + w2sx(pb.x)) / 2 + nx1 * 60, (w2sy(pa.y) + w2sy(pb.y)) / 2 + ny1 * 30);
  }
  // ---- 右の欄
  let px = stg.x + stg.w + 24;
  penAt(px, 100, width - px - 30);
  pen('A と B に足を置いた ' + MAT_N1 + ' × ' + MAT_N1 + ' の行列 M（種 ' + seed1 + '）', INK, 15);
  textAlign(RIGHT, BASELINE); textSize(14); noStroke();
  for (let i = 0; i < MAT_N1; i++) for (let j = 0; j < MAT_N1; j++) { fill(...(mat1[i][j] === 0 ? LINEC : INK)); text(fmtN(mat1[i][j], 0), px + 44 + j * 44, penY + 18 + i * 22); }
  penGap(MAT_N1 * 22 + 12);
  pen('【古典】ランク（消去法で数える）r = ' + matRank1);
  pen('行の操作は A の写像、列の操作は B の写像。それで I_' + matRank1 + '（1 が ' + matRank1 + ' 個）と行き来できる。', DIMC, 13);
  penGap();
  let h = wirePrice1(len, matRank1), unit = bits1 ? '（2 を底とする対数）' : '（自然対数）', div = bits1 ? LN2 : 1;
  pen('【主張】の枠組みでの値段' + unit);
  pen('H = ℓ × log r = ' + fmtN(len, 3) + ' × ' + fmtN(Math.log(matRank1) / div, 3), INK, 15);
  pen('  = ' + fmtN(h / div, 4), INK, 24);
  pen('拡大率 t = ' + fmtN(zoom1, 2) + '　（t = 1 のときの ' + fmtN(zoom1, 2) + ' 倍）', DIMC, 13);
  penGap();
  let bx = px, bw = width - px - 40;     // r ごとの値段の棒
  for (let r = 1; r <= MAT_N1; r++) {
    let v = wirePrice1(len, r) / div, y = penY + (r - 1) * 20;
    noStroke(); fill(...(r === matRank1 ? AMBER : LINEC)); rect(bx + 46, y, clampv(v / (6 * Math.log(6) / div), 0, 1) * (bw - 110), 13, 3);
    note('r = ' + r, bx, y + 11, r === matRank1 ? INK : DIMC, 13); note(fmtN(v, 3), bx + bw - 56, y + 11, r === matRank1 ? INK : DIMC, 13);
  }
  penGap(MAT_N1 * 20 + 8);
  pen('ランク 1 は「何も運ばない」ので値段 0。ランクが 2 倍になっても値段は 2 倍にならない（log だから）。', DIMC, 13);
  drawSelfTest();
}
function mousePressed() { grab1 = grabPoint(ptsA1.map((p) => ({ x: p.x * zoom1, y: p.y * zoom1 })), mouseX, mouseY, 26); }
function mouseDragged() { if (grab1 >= 0) { let q = { x: 0, y: 0 }; movePoint(q, mouseX, mouseY); ptsA1[grab1].x = q.x / zoom1; ptsA1[grab1].y = q.y / zoom1; } }
function mouseReleased() { grab1 = -1; }
function keyPressed() {
  let old = tRank1 + ':' + seed1;
  if (key === UP_ARROW) tRank1 = Math.min(MAT_N1, tRank1 + 1);
  if (key === DOWN_ARROW) tRank1 = Math.max(1, tRank1 - 1);
  if (key === RIGHT_ARROW) zoom1 = Math.min(2, Math.round((zoom1 + 0.25) * 4) / 4);
  if (key === LEFT_ARROW) zoom1 = Math.max(0.25, Math.round((zoom1 - 0.25) * 4) / 4);
  if (key === 'n' || key === 'N') seed1++;
  if (key === 'b' || key === 'B') bits1 = !bits1;
  if (key === 's' || key === 'S') saveCanvas('wire_costs_length', 'png');
  if (old !== tRank1 + ':' + seed1) { mat1 = makeRankMatrix1(MAT_N1, tRank1, seed1); matRank1 = rankBig(mat1); }
  return false;
}

// やってみよう
// 1. 点を動かして距離を 2 倍にする。値段は何倍？ ← → で拡大してもたしかめよう
// 2. ランク 2 のワイヤー 2 本（距離は同じ）と、ランク 4 のワイヤー 1 本。値段はどちらが高い？（log 4 = 2·log 2）
// 3. N で行列を変えても、ランクが同じなら値段は変わらない。なぜ？
// 4. ★ MAT_N1 を 8 にして、ランク 8 まで試してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true;
  for (let s = 1; s <= 6; s++) for (let r = 0; r <= 6; r++) if (rankBig(makeRankMatrix1(6, r, s)) !== r) ok = false;
  check('作った行列のランクは、種 1〜6・r = 0〜6 のどれでもちょうど r（BigInt の消去法）', ok);
  let a = makeRankMatrix1(6, 3, 2), b = makeRankMatrix1(6, 3, 2), same = true;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (a[i][j] !== b[i][j]) same = false;
  check('同じ種なら同じ行列', same);
  let dg = [[2, 4, 6], [1, 2, 3], [0, 0, 5]];
  check('手で数えられる例：[[2,4,6],[1,2,3],[0,0,5]] のランクは 2、単位行列 4 × 4 は 4、零行列は 0', rankBig(dg) === 2 && rankBig([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]) === 4 && rankBig([[0, 0], [0, 0]]) === 0);
  check('値段：ランク 1 なら 0、距離 1・ランク 2 なら log 2、距離 3・ランク 4 なら 6·log 2', wirePrice1(2.7, 1) === 0 && near(wirePrice1(1, 2), LN2, 1e-15) && near(wirePrice1(3, 4), 6 * LN2, 1e-12));
  let lin = true; for (let t of [0.25, 0.5, 1.5, 2]) for (let r = 1; r <= 6; r++) if (!near(wirePrice1(t * 1.37, r), t * wirePrice1(1.37, r), 1e-12)) lin = false;
  check('全体を t 倍に広げると値段も t 倍（t = 0.25, 0.5, 1.5, 2、r = 1〜6）', lin);
  let k1 = makeRankMatrix1(3, 2, 5), k2 = makeRankMatrix1(3, 3, 6), kr = rankBig(kron1(k1, k2));
  check('テンソル積（クロネッカー積）のランクは積 2 × 3 = 6 → 値段は足し算 log 2 + log 3 = log 6', kr === 6 && near(wirePrice1(1, 2) + wirePrice1(1, 3), wirePrice1(1, kr), 1e-12));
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
