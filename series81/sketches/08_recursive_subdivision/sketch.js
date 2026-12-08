// ============================================
// 08 再帰的な分割 ─ 長方形を縦か横に 2 つに分け、分けたそれぞれを、また同じ規則で分ける（再帰）。
// 分けるかどうか・どちら向きか・どの比で分けるかを乱数で決め、いちばん小さい長方形を少ない色のパレットで塗る。
// 分け方の記録は「木」になる。右に、その木（根 = 最初の長方形、葉 = 塗った長方形）を描く
// ↑↓ いちばん深い段 / ← → 分ける確率 / 1 2 3 分け方の比 / マウス 長方形と木の対応 / N 新しい種 / S 画像を保存
// ============================================

const RATIOS = [[0.5], [1 / 3, 0.5, 2 / 3], [0.382, 0.618]];   // ★ 分け方の比の候補
const RNAMES = ['半分だけ', '1/3・1/2・2/3', '黄金比 0.382・0.618'];
const PSPLITS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];                   // ★ 分ける確率
const PAL8 = [[236, 228, 210], [214, 226, 222], [150, 196, 190], [14, 122, 126], [224, 170, 110], [206, 96, 70], [118, 70, 140]];   // ★ 塗る色（青緑・砂色・赤茶・紫の 7 色）
const AX8 = 50, AY8 = 120, AS8 = 600;
let seed8 = 4, maxD8 = 6, psI = 3, ratI = 1, root8 = null, leaves8 = [], all8 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function subdivide(x, y, w, h, d, maxD, ps, rats) {   // 長方形 1 つ → 節（分けたなら kids に 2 つ）
  let nd = { x, y, w, h, d, kids: [], col: 0 };
  let go = d < maxD && (d < 1 || rnd() < ps) && Math.min(w, h) > 0.02;
  if (!go) { let u = rnd(); nd.col = Math.min(PAL8.length - 1, Math.floor(u * PAL8.length)); return nd; }
  let vert = w > h * 1.3 ? true : h > w * 1.3 ? false : rnd() < 0.5;   // 細長いときは長い方向を切る
  let r = rats[rndInt(rats.length)];
  if (vert) nd.kids = [subdivide(x, y, w * r, h, d + 1, maxD, ps, rats), subdivide(x + w * r, y, w * (1 - r), h, d + 1, maxD, ps, rats)];
  else nd.kids = [subdivide(x, y, w, h * r, d + 1, maxD, ps, rats), subdivide(x, y + h * r, w, h * (1 - r), d + 1, maxD, ps, rats)];
  return nd;
}
function collect(nd, leaves, all) { all.push(nd); if (!nd.kids.length) leaves.push(nd); for (let k of nd.kids) collect(k, leaves, all); }
function makeDivision(s, maxD, ps, rats) { seedRng(s); let r = subdivide(0, 0, 1, 1, 0, maxD, ps, rats), lv = [], al = []; collect(r, lv, al); return { root: r, leaves: lv, all: al }; }
function remake8() { let t = makeDivision(seed8, maxD8, PSPLITS[psI], RATIOS[ratI]); root8 = t.root; leaves8 = t.leaves; all8 = t.all; layoutNodes(root8, { n: 0 }); }
function layoutNodes(nd, cnt) {           // 木の絵の位置：葉は左から順に、節は子の真ん中
  if (!nd.kids.length) { nd.tx = cnt.n++; return nd.tx; }
  nd.tx = (layoutNodes(nd.kids[0], cnt) + layoutNodes(nd.kids[1], cnt)) / 2; return nd.tx;
}

function draw() {
  paperBoard();
  hudTitle('再帰的な分割：長方形を 2 つに分け、それぞれをまた同じ規則で分ける', '↑↓ いちばん深い段　← → 分ける確率　1 2 3 分け方の比　マウス 長方形と木の対応　N 新しい種　S 画像を保存');
  let hov = null;
  for (let lf of leaves8) {
    let x = AX8 + lf.x * AS8, y = AY8 + lf.y * AS8, w = lf.w * AS8, h = lf.h * AS8;
    noStroke(); fill(...PAL8[lf.col]); rect(x + 2, y + 2, w - 4, h - 4, 4);          // すき間をあけて角を丸める
    if (lf.col % 3 === 0 && w > 12 && h > 12) {          // 3 つに 1 つは、ペンの斜線で塗る
      stroke(...INK, 150); strokeWeight(1); let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
      for (let s2 = -h; s2 < w; s2 += 7) line(x + s2, y + h, x + s2 + h, y); ctx.restore(); stroke(1, 2, 3); fill(1, 2, 3);
    }
    if (mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h) hov = lf;
  }
  if (hov) { noFill(); stroke(...RED); strokeWeight(4); dashLine(AX8 + hov.x * AS8 + 6, AY8 + hov.y * AS8 + 6, AX8 + (hov.x + hov.w) * AS8 - 6, AY8 + hov.y * AS8 + 6, 8, 5); rect(AX8 + hov.x * AS8 + 6, AY8 + hov.y * AS8 + 6, hov.w * AS8 - 12, hov.h * AS8 - 12); }
  // ---- 右：分け方の木
  let tx0 = 700, ty0 = 150, tw = 520, th = 330, nL = leaves8.length, dmax = Math.max(1, ...leaves8.map((l) => l.d));
  panelBox(tx0 - 14, ty0 - 24, tw + 28, th + 48);
  let TXp = (nd) => tx0 + ((nd.tx + 0.5) / nL) * tw, TYp = (nd) => ty0 + (nd.d / dmax) * th;
  stroke(...LINEC); strokeWeight(1.5);
  for (let nd of all8) for (let k of nd.kids) line(TXp(nd), TYp(nd), TXp(k), TYp(k));
  if (hov) {                               // マウスの長方形から根までの道
    let pathNodes = all8.filter((nd) => nd.x <= hov.x + 1e-12 && nd.y <= hov.y + 1e-12 && nd.x + nd.w >= hov.x + hov.w - 1e-12 && nd.y + nd.h >= hov.y + hov.h - 1e-12).sort((a, b) => a.d - b.d);
    stroke(...RED); strokeWeight(3); for (let i = 1; i < pathNodes.length; i++) line(TXp(pathNodes[i - 1]), TYp(pathNodes[i - 1]), TXp(pathNodes[i]), TYp(pathNodes[i]));
  }
  noStroke();
  for (let nd of all8) { if (nd.kids.length) { fill(...DIMC); circle(TXp(nd), TYp(nd), 6); } else { fill(...PAL8[nd.col]); stroke(...(nd === hov ? RED : INK)); strokeWeight(nd === hov ? 3 : 1); rect(TXp(nd) - 4, TYp(nd) - 4, 8, 8); noStroke(); } }
  memo('根（最初の長方形）', tx0, ty0 - 8, DIMC, 12);
  let ty = ty0 + th + 60, area = sumOf(leaves8.map((l) => l.w * l.h));
  memo('長方形（葉）' + nL + ' 個、節 ' + all8.length + ' 個（= 2 × 葉 − 1）、いちばん深い段 ' + dmax, 700, ty, INK, 15);
  memo('いちばん深い段 ≤ ' + maxD8 + '　分ける確率 ' + PSPLITS[psI] + '　比：' + RNAMES[ratI], 700, ty + 26, INK, 15);
  memo('葉の面積の合計 = ' + fmtN(area, 12) + '（もとの長方形 = 1）', 700, ty + 52, TEAL, 15);
  memo(hov ? 'マウスの長方形：段 ' + hov.d + '、面積 ' + fmtN(hov.w * hov.h, 4) + '（= 比をかけ合わせたもの）' : 'マウスを長方形に置くと、木の中の道（赤）を示す', 700, ty + 78, hov ? RED : DIMC, 14);
  memo('種 ' + seed8 + '　指紋 ' + hex8(hashNums(leaves8.flatMap((l) => [l.x, l.y, l.w, l.h, l.col]))), 700, ty + 104, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) maxD8 = Math.min(9, maxD8 + 1);
  if (key === DOWN_ARROW) maxD8 = Math.max(1, maxD8 - 1);
  if (key === RIGHT_ARROW) psI = Math.min(PSPLITS.length - 1, psI + 1);
  if (key === LEFT_ARROW) psI = Math.max(0, psI - 1);
  if (key >= '1' && key <= '3') ratI = +key - 1;
  if (key === 'n' || key === 'N') seed8++;
  if (key === 's' || key === 'S') { saveCanvas('subdivision_' + seed8, 'png'); return false; }
  remake8();
  return false;
}

// やってみよう
// 1. 分ける確率を 1 にすると、どの長方形も同じ深さまで分かれる。0.5 にすると？
// 2. 比を「半分だけ」にすると整った印象、「1/3・1/2・2/3」だと？ 黄金比は？
// 3. PAL8 の色や、同じ色を何回入れるか（色の割合）を変えて、自分のパレットをつくろう
// 4. 細長い長方形は長い方向を切る（1.3 倍）。この数を 1 にすると絵はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, okN = true, okD = true, okO = true, nTest = 0, nLeaf = 0;
  for (let s = 1; s <= 6; s++) for (let k = 0; k < 3; k++) {
    let t = makeDivision(s, 7, 0.8, RATIOS[k]), L = t.leaves;
    if (L.length < 2) okO = false; nLeaf += L.length;
    if (Math.abs(sumOf(L.map((l) => l.w * l.h)) - 1) > 1e-9) okA = false;
    if (t.all.length !== 2 * L.length - 1) okN = false;
    if (L.some((l) => l.d > 7)) okD = false;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      let ox = Math.min(L[i].x + L[i].w, L[j].x + L[j].w) - Math.max(L[i].x, L[j].x), oy = Math.min(L[i].y + L[i].h, L[j].y + L[j].h) - Math.max(L[i].y, L[j].y);
      if (ox > 1e-9 && oy > 1e-9) okO = false;
    }
    nTest++;
  }
  check('葉（塗った長方形）の面積の合計 = もとの長方形の面積 1（6 つの種 × 3 つの比、1e-9）', okA && nTest === 18);
  check('どの 2 つの葉も重ならない（18 通りの葉 ' + nLeaf + ' 個、どれも 2 個以上）', okO && nLeaf > 200);
  check('節の数 = 2 × 葉の数 − 1（どの節も 0 か 2 つに分かれる）、葉の段 ≤ いちばん深い段', okN && okD);
  let h = (s) => hashNums(makeDivision(s, 6, 0.8, RATIOS[1]).leaves.flatMap((l) => [l.x, l.y, l.w, l.h, l.col]));
  check('同じ種なら同じ分け方と色（指紋が同じ）、種を変えると違う', h(3) === h(3) && h(3) !== h(4));
  let one = makeDivision(2, 1, 1, RATIOS[0]).leaves;
  check('いちばん深い段 1・比 1/2 なら、ちょうど半分の 2 つ（面積 0.5 ずつ）', one.length === 2 && one.every((l) => near(l.w * l.h, 0.5, 1e-15)));
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
