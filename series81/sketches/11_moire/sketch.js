// ============================================
// 11 モアレ ─ 間隔が少しだけ違う 2 組の平行線を重ねると、どちらの線よりずっと大きな縞が現れる。
// 間隔 p₁ と p₂ の線を重ねたときの縞の間隔 = p₁·p₂ / |p₁ − p₂|（1 cm あたりの本数の差 |1/p₁ − 1/p₂| の逆数）。
// 同じ間隔 p の線を角度 θ だけ回して重ねると、縞の間隔 = p / (2·sin(θ/2))（計算した縞の位置に赤い印）。間隔が違う平行線では、右のグラフで計算した値と「測った値」をくらべる
// （目の錯覚いろいろはシリーズ 48 へ）
// 1 間隔が違う平行線 / 2 回した平行線 / 3 同心円（マウスで中心を動かす）/ ↑↓ 線の間隔 / ← → 違いの大きさ / S 画像を保存
// ============================================

const PBASE = [6, 8, 10, 12];             // ★ 線の間隔 p₁ の候補（px）
const DELTAS = [0.25, 0.5, 0.75, 1, 1.5];  // ★ 間隔の違い p₂ − p₁（px）
const ANGS = [1, 2, 3, 5, 8];             // ★ 回す角度 θ（度）
const MX11 = 40, MY11 = 115, MW11 = 680, MH11 = 620;
let mode11 = 0, pbI = 1, dI = 1, aI = 2, meas11 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  meas11 = measureBeat(PBASE[pbI], PBASE[pbI] + DELTAS[dI], 0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function beatFormula(p1, p2) { return (p1 * p2) / Math.abs(p1 - p2); }
function rotFormula(p, deg) { return p / (2 * Math.sin((deg * Math.PI) / 360)); }
// ---- 測る：横に 1 本の線にそって、2 組の線を「通りぬける光」を 0.02 px ごとに計算し、
// 線 1 本ぶんの幅（p₁ と p₂）で 2 回ならす → 細かい線は消えて、大きな縞だけ残る → 平均を下から上へ横切る間隔の平均
function measureBeat(p1, p2, off) {
  let dx = 0.02, B = beatFormula(p1, p2), L = (isFinite(B) ? 12 * B : 2000) + 4 * (p1 + p2), n = Math.round(L / dx), sig = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let x = i * dx + off, f1 = x / p1 - Math.floor(x / p1), f2 = x / p2 - Math.floor(x / p2);
    sig[i] = (f1 < 0.5 ? 0 : 1) * (f2 < 0.5 ? 0 : 1);       // 黒い線（周期の前半）の上では光が通らない
  }
  let a = boxSmooth(sig, Math.round(p1 / dx)), b = boxSmooth(a, Math.round(p2 / dx));
  let m = 0; for (let v of b) m += v; m /= b.length;
  let ups = []; for (let i = 1; i < b.length; i++) if (b[i - 1] < m && b[i] >= m) ups.push(i * dx);
  let per = ups.length >= 3 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : NaN;
  let lo = Infinity, hi = -Infinity; for (let v of b) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return { per, ups, b, dx, amp: hi - lo, mean: m };
}
function boxSmooth(s, w) {                // 幅 w 個の平均（累積和で。長さは w − 1 だけ短くなる）
  let out = new Float64Array(Math.max(0, s.length - w + 1)), acc = 0;
  for (let i = 0; i < s.length; i++) { acc += s[i]; if (i >= w) acc -= s[i - w]; if (i >= w - 1) out[i - w + 1] = acc / w; }
  return out;
}

function draw() {
  paperBoard();
  hudTitle('モアレ：わずかに違う 2 組の線を重ねると、大きな縞が現れる', '1 間隔が違う平行線　2 回した平行線　3 同心円（マウスで中心）　↑↓ 線の間隔　← → 違いの大きさ　S 画像を保存');
  let p1 = PBASE[pbI], p2 = p1 + DELTAS[dI], ang = ANGS[aI];
  noStroke(); fill(255); rect(MX11, MY11, MW11, MH11);
  let ctx = drawingContext; ctx.save(); ctx.beginPath(); ctx.rect(MX11, MY11, MW11, MH11); ctx.clip();
  stroke(...INK); strokeCap(SQUARE); noFill();
  let cx = MX11 + MW11 / 2, cy = MY11 + MH11 / 2;
  if (mode11 === 0) {
    strokeWeight(p1 / 2); for (let x = MX11 + p1 / 4; x < MX11 + MW11; x += p1) line(x, MY11, x, MY11 + MH11 / 2 + 40);
    strokeWeight(p2 / 2); for (let x = MX11 + p2 / 4; x < MX11 + MW11; x += p2) line(x, MY11 + MH11 / 2 - 40, x, MY11 + MH11);
  } else if (mode11 === 1) {
    for (let sgn of [-1, 1]) {
      let a = (sgn * ang * Math.PI) / 360, ux = Math.cos(a), uy = Math.sin(a), R = 700;   // 線の向きに垂直な向き (ux, uy) にそって p ずつ
      strokeWeight(p1 / 2);
      for (let k = -Math.ceil(R / p1); k <= Math.ceil(R / p1); k++) { let o = k * p1 + p1 / 4; line(cx + ux * o - uy * R, cy + uy * o + ux * R, cx + ux * o + uy * R, cy + uy * o - ux * R); }
    }
  } else {
    let ox = clampv(mouseX, MX11, MX11 + MW11), oy = clampv(mouseY, MY11, MY11 + MH11);
    if (!(mouseX > MX11 && mouseX < MX11 + MW11 && mouseY > MY11 && mouseY < MY11 + MH11)) { ox = cx + 40 * Math.cos(frameCount * 0.01); oy = cy + 30 * Math.sin(frameCount * 0.013); }
    strokeWeight(p1 / 2);
    for (let [qx, qy] of [[cx, cy], [ox, oy]]) for (let r = p1 / 4; r < 900; r += p1) circle(qx, qy, 2 * r);
  }
  ctx.restore(); fill(1, 2, 3); stroke(1, 2, 3); strokeCap(ROUND);
  if (mode11 === 1) {                      // 計算した縞の位置（線の中心どうしが重なる所）に赤い印
    let P = rotFormula(p1, ang); stroke(...RED); strokeWeight(3);
    for (let k = -10; k <= 10; k++) { let y = cy + k * P; if (y > MY11 && y < MY11 + MH11) { line(MX11 - 18, y, MX11 - 4, y); line(MX11 + MW11 + 4, y, MX11 + MW11 + 18, y); } }
  }
  // ---- 右：計算と測定
  let rx = 760;
  panelBox(rx, MY11, 480, 220);
  if (mode11 === 0) {
    memo('上半分 = 間隔 p₁ = ' + p1 + ' px、下半分 = 間隔 p₂ = ' + p2 + ' px', rx + 16, MY11 + 30, INK, 15);
    memo('真ん中の帯で 2 組が重なる', rx + 16, MY11 + 54, DIMC, 14);
    memo('計算：p₁·p₂ / |p₁ − p₂| = ' + fmtN(beatFormula(p1, p2), 2) + ' px', rx + 16, MY11 + 92, RED, 18);
    memo('測定：' + fmtN(meas11.per, 2) + ' px（ずれ ' + fmtN((100 * (meas11.per - beatFormula(p1, p2))) / beatFormula(p1, p2), 2) + '%）', rx + 16, MY11 + 124, TEAL, 18);
    memo('線の間隔が ' + fmtN((100 * DELTAS[dI]) / p1, 1) + '% 違うだけで、縞は線の ' + fmtN(beatFormula(p1, p2) / p1, 0) + ' 倍の大きさ', rx + 16, MY11 + 160, INK, 14);
  } else if (mode11 === 1) {
    memo('同じ間隔 p = ' + p1 + ' px の線を ±' + ang / 2 + '°（合わせて θ = ' + ang + '°）回す', rx + 16, MY11 + 30, INK, 15);
    memo('計算：p / (2·sin(θ/2)) = ' + fmtN(rotFormula(p1, ang), 1) + ' px', rx + 16, MY11 + 72, RED, 18);
    memo('左右の赤い印 = 計算した縞の位置。縞は線とほぼ直角', rx + 16, MY11 + 106, DIMC, 14);
    memo('角度が小さいほど縞は大きい（θ → 0 で p / θ）', rx + 16, MY11 + 132, DIMC, 14);
  } else {
    memo('同心円を 2 組。中心をずらすと、大きな模様が動く', rx + 16, MY11 + 30, INK, 15);
    memo('マウスで 2 つめの中心を動かそう', rx + 16, MY11 + 56, DIMC, 14);
    memo('少し動かすだけで模様が大きく変わる → 小さなずれを', rx + 16, MY11 + 92, DIMC, 14);
    memo('大きく見せる（ものさしや検査に使われる）', rx + 16, MY11 + 114, DIMC, 14);
  }
  // 測定のグラフ（間隔が違う平行線）：ならした光の量と、下から上へ横切る点
  let m = meas11, g = { x: rx + 30, y: MY11 + 280, w: 440, h: 200, x0: 0, x1: Math.min(m.b.length * m.dx, 4 * beatFormula(p1, p2)), y0: m.mean - m.amp * 0.6, y1: m.mean + m.amp * 0.6 };
  plotAxes(g, '横の位置（px）', '線 1 本分の幅で 2 回ならした光（1 の設定で）', [0, Math.round(g.x1 / 2), Math.round(g.x1)], []);
  let pts = [], st = Math.max(1, Math.floor(m.b.length / 2000)); for (let i = 0; i < m.b.length && i * m.dx <= g.x1; i += st) pts.push([gX(g, i * m.dx), gY(g, m.b[i])]);
  stroke(...TEAL); strokeWeight(2); polyline(pts);
  stroke(...DIMC); strokeWeight(1); dashLine(g.x, gY(g, m.mean), g.x + g.w, gY(g, m.mean), 4, 4);
  for (let u of m.ups) if (u <= g.x1) { stroke(...RED); strokeWeight(2); line(gX(g, u), g.y, gX(g, u), g.y + g.h); }
  memo('赤 = 平均を下から上へ横切る点。その間隔の平均が「測定」', rx, MY11 + 540, DIMC, 13);
  memo('細かい線は「線 1 本分の幅でならす」と消え、大きな縞だけ残る', rx, MY11 + 560, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') mode11 = +key - 1;
  if (key === UP_ARROW) pbI = Math.min(PBASE.length - 1, pbI + 1);
  if (key === DOWN_ARROW) pbI = Math.max(0, pbI - 1);
  if (key === RIGHT_ARROW) { if (mode11 === 1) aI = Math.min(ANGS.length - 1, aI + 1); else dI = Math.min(DELTAS.length - 1, dI + 1); }
  if (key === LEFT_ARROW) { if (mode11 === 1) aI = Math.max(0, aI - 1); else dI = Math.max(0, dI - 1); }
  if (key === 's' || key === 'S') saveCanvas('moire', 'png');
  meas11 = measureBeat(PBASE[pbI], PBASE[pbI] + DELTAS[dI], 0);
  return false;
}

// やってみよう
// 1. 1 で ← → を押して、違いを小さくすると縞はどうなる？ 式 p₁·p₂ / |p₁ − p₂| で確かめよう
// 2. 2 で角度を 1° にすると、縞の間隔は？ 赤い印と見くらべよう
// 3. 3 で中心をゆっくり動かそう。何が起きている？
// 4. 線の太さ（strokeWeight(p / 2)）を細くすると、縞はくっきりする？ うすくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pairs = [[8, 8.5], [10, 11], [6, 6.5], [12, 12.75]], ok = true, nUp = 0;
  for (let [a, b] of pairs) { let m = measureBeat(a, b, 0); nUp += m.ups.length; if (!(Math.abs(m.per - beatFormula(a, b)) <= 0.01 * beatFormula(a, b))) ok = false; }
  check('並べた線の光を計算してならし、測った縞の間隔 = p₁·p₂ / |p₁ − p₂|（4 組、1% 以内）', ok && nUp >= 4 * 9);
  let m0 = measureBeat(8, 8.5, 0), m1 = measureBeat(8, 8.5, 3.3);
  check('測る場所を 3.3 px ずらしても、測った間隔は同じ（1% 以内）', near(m1.per, m0.per, 0.01 * m0.per));
  let same = measureBeat(8, 8, 0);
  check('同じ間隔 p₁ = p₂ なら、ならした光は一定（縞が出ない：ゆれ < 1e-9）', same.b.length > 1000 && same.amp < 1e-9 && m0.amp > 0.05);
  check('回した線の式：θ が小さいとき p / (2·sin(θ/2)) ≈ p / θ（θ = 1° で 0.01% 以内）、θ = 60° なら ちょうど p', near(rotFormula(8, 1), 8 / (Math.PI / 180), 0.0001 * rotFormula(8, 1)) && near(rotFormula(8, 60), 8, 1e-12));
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
