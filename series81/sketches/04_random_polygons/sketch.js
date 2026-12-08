// ============================================
// 04 乱数で多角形 ─ 点を乱数で置いて、置いた順に結ぶ。初期のコンピュータアートでもよく使われた、いちばん素朴な手順。
// 点の置き方を「一様分布（どこも同じ確率）」と「正規分布（真ん中に集まる）」で切り替える。
// 正規分布の乱数は、一様乱数 2 つからボックス＝ミュラー法でつくる：r = √(−2 log u)、z = r·cos(2πv)、r·sin(2πv)
// 1 一様 / 2 正規 / ← → 点の数 / ↑↓ 正規分布の広がり σ / P 点を表示 / N 新しい種 / S 画像を保存
// ============================================

const NPTS = [3, 5, 8, 13, 21, 34, 55, 89];   // ★ 点の数の候補
const SIGMAS = [0.08, 0.12, 0.18, 0.25];      // ★ 正規分布の広がり（枠の幅に対する割合）
const NSAMP = 20000;                          // ヒストグラムに使う乱数の数
const BX = 50, BY = 120, BW = 600, BH = 600;  // 絵の枠
let seed4 = 1, gauss4 = false, nIdx = 4, sIdx = 1, showPts = true, poly4 = [], hist4 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function samplePair(g) { return g ? boxMuller() : [rnd(), rnd()]; }   // 正規分布なら標準正規（平均 0、分散 1）の 2 つ、一様なら 0〜1 の 2 つ
function makePolygon(s, n, g, sig) {     // 点 n 個（枠の中の座標 0〜1）。正規分布なら中心 0.5、広がり sig
  seedRng(s);
  let out = [];
  for (let i = 0; i < n; i++) { let z = samplePair(g); out.push(g ? [0.5 + sig * z[0], 0.5 + sig * z[1]] : z); }
  return out;
}
function makeHist(s, g, bins) {          // NSAMP 個の数のヒストグラム（正規分布は −4〜4、一様は 0〜1 を bins 等分）
  seedRng(s);
  let lo = g ? -4 : 0, hi = g ? 4 : 1, c = new Array(bins).fill(0), all = [];
  while (all.length < NSAMP) { let z = samplePair(g); all.push(z[0], z[1]); }
  for (let v of all) { let k = Math.floor(((v - lo) / (hi - lo)) * bins); if (k >= 0 && k < bins) c[k]++; }
  let m = sumOf(all) / all.length, va = sumOf(all.map((v) => (v - m) * (v - m))) / all.length;
  return { c, lo, hi, m, va, n: all.length, within1: all.filter((v) => Math.abs(v - m) < Math.sqrt(va)).length / all.length };
}
function remake4() { poly4 = makePolygon(seed4, NPTS[nIdx], gauss4, SIGMAS[sIdx]); hist4 = makeHist(seed4 + 777, gauss4, 40); }

function draw() {
  paperBoard();
  hudTitle('乱数で多角形：点を乱数で置いて、置いた順に結ぶ', '1 一様分布　2 正規分布（ボックス＝ミュラー法）　← → 点の数　↑↓ 正規分布の広がり σ　P 点を表示　N 新しい種　S 画像を保存');
  noStroke(); fill(...PANEL); rect(BX, BY, BW, BH); stroke(...LINEC); noFill(); rect(BX, BY, BW, BH);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(BX, BY, BW, BH); ctx.clip();    // 枠の外は描かない（正規分布の点は外に出ることもある）
  let P = poly4.map((q) => [BX + q[0] * BW, BY + q[1] * BH]);
  ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
  ctx.fillStyle = 'rgba(14,122,126,0.16)'; ctx.fill('evenodd');                         // 重なりが偶数回のところは抜く
  stroke(...INK); strokeWeight(1.6); strokePolys([P.concat([P[0]])]);
  if (showPts) { noStroke(); P.forEach((q, i) => { fill(...(i === 0 ? RED : INK)); circle(q[0], q[1], i === 0 ? 10 : 6); }); }
  ctx.restore(); fill(1, 2, 3); stroke(1, 2, 3);   // ctx を直接さわったので、p5 の色の設定を一度変えて、確実に反映させる
  let out = poly4.filter((q) => q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1).length;
  memo((gauss4 ? '正規分布 σ = ' + SIGMAS[sIdx] : '一様分布') + '　点 ' + poly4.length + ' 個' + (out ? '（枠の外に ' + out + ' 個）' : '') + '　赤 = 最初の点　種 ' + seed4 + '　指紋 ' + hex8(hashPolys([poly4])), BX, BY + BH + 24, INK, 14);
  // ---- 右：ヒストグラム（乱数 20000 個）と理論の曲線
  let h = hist4, g = { x: 720, y: 150, w: 500, h: 330, x0: h.lo, x1: h.hi, y0: 0, y1: gauss4 ? 0.5 : 1.5 };
  plotAxes(g, gauss4 ? 'z（標準正規分布の値）' : 'u（0〜1 の一様乱数）', '密度（数 ÷ 全体 ÷ 幅）', gauss4 ? [-4, -2, 0, 2, 4] : [0, 0.25, 0.5, 0.75, 1], gauss4 ? [0, 0.25, 0.5] : [0, 0.5, 1, 1.5]);
  let bw = (h.hi - h.lo) / h.c.length;
  noStroke(); fill(...TEAL, 150);
  h.c.forEach((k, i) => { let x0 = gX(g, h.lo + i * bw), x1 = gX(g, h.lo + (i + 1) * bw), y = gY(g, k / h.n / bw); rect(x0 + 0.5, y, x1 - x0 - 1, g.y + g.h - y); });
  let th = []; for (let i = 0; i <= 200; i++) { let x = h.lo + ((h.hi - h.lo) * i) / 200; th.push([gX(g, x), gY(g, gauss4 ? Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI) : 1)]); }
  stroke(...RED); strokeWeight(2.5); polyline(th);
  let ty = g.y + g.h + 60;
  memo('乱数 ' + h.n + ' 個のヒストグラム（青緑）と理論の密度（赤）', 720, ty, INK, 15);
  memo('平均 = ' + fmtN(h.m, 4) + '（理論 ' + (gauss4 ? '0' : '0.5') + '）', 720, ty + 28, INK, 15);
  memo('分散 = ' + fmtN(h.va, 4) + '（理論 ' + (gauss4 ? '1' : '1/12 = 0.0833') + '）', 720, ty + 54, INK, 15);
  memo('平均 ± 1 標準偏差に入る割合 = ' + fmtN(100 * h.within1, 1) + '%（理論 ' + (gauss4 ? '68.3%' : '57.7%') + '）', 720, ty + 80, INK, 15);
  memo('ボックス＝ミュラー法：u, v を一様乱数として', 720, ty + 118, DIMC, 14);
  memo('z₁ = √(−2 log u)·cos(2πv)、z₂ = √(−2 log u)·sin(2πv)', 720, ty + 140, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1') gauss4 = false;
  if (key === '2') gauss4 = true;
  if (key === RIGHT_ARROW) nIdx = Math.min(NPTS.length - 1, nIdx + 1);
  if (key === LEFT_ARROW) nIdx = Math.max(0, nIdx - 1);
  if (key === UP_ARROW) sIdx = Math.min(SIGMAS.length - 1, sIdx + 1);
  if (key === DOWN_ARROW) sIdx = Math.max(0, sIdx - 1);
  if (key === 'p' || key === 'P') showPts = !showPts;
  if (key === 'n' || key === 'N') seed4++;
  if (key === 's' || key === 'S') saveCanvas('random_polygon_' + seed4, 'png');
  remake4();
  return false;
}

// やってみよう
// 1. 点 89 個で、一様と正規をくらべよう。正規分布の多角形は真ん中に線が集まる
// 2. 点の数が少ないとき（3〜8 個）と多いとき、どちらが「作品」に見える？
// 3. makePolygon で、点を置いた順ではなく、中心のまわりの角度の順に並べかえると？
// 4. evenodd を nonzero に変えると、塗りはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let hg = makeHist(123, true, 40), hu = makeHist(123, false, 40);
  check('ボックス＝ミュラー法の 20000 個：平均 ' + fmtN(hg.m, 4) + ' ≈ 0（± 0.03）', hg.n === NSAMP && near(hg.m, 0, 0.03));
  check('ボックス＝ミュラー法の 20000 個：分散 ' + fmtN(hg.va, 4) + ' ≈ 1（± 0.05）', near(hg.va, 1, 0.05));
  check('平均 ± 1 標準偏差に入る割合 ≈ 68.27%（± 1.5%）、−4〜4 の外はほぼない', near(hg.within1, 0.6827, 0.015) && sumOf(hg.c) >= NSAMP - 5);
  check('一様乱数の 20000 個：平均 ≈ 1/2（± 0.01）、分散 ≈ 1/12（± 0.005）、全部が 0〜1 のヒストグラムに入る', near(hu.m, 0.5, 0.01) && near(hu.va, 1 / 12, 0.005) && sumOf(hu.c) === NSAMP);
  let a = makePolygon(8, 21, true, 0.12), b = makePolygon(8, 21, true, 0.12), c = makePolygon(9, 21, true, 0.12);
  check('同じ種なら同じ多角形（指紋が同じ）、種を変えると変わる', a.length === 21 && hashPolys([a]) === hashPolys([b]) && hashPolys([a]) !== hashPolys([c]));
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
// ---- ボックス＝ミュラー法：一様乱数 2 つ → 標準正規分布（平均 0、分散 1）の数 2 つ
function boxMuller() {
  let u = 1 - rnd(), v = rnd();         // u は (0, 1]（log(0) を避ける）
  let r = Math.sqrt(-2 * Math.log(u));
  return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
}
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
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
