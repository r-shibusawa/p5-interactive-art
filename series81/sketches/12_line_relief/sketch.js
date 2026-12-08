// ============================================
// 12 線をゆがめて立体に見せる ─ 平行な横線を、なめらかな山の関数 h(x, y) の分だけ上へずらす。紙は平らなのに、盛り上がって見える。
// 手前（下）の線から順に描き、それまでに描いた線より上に出た部分だけを描く（「浮かぶ地平線」法：かくれた線を消す）。
// 山はガウス関数 A·exp(−距離² / (2σ²))。マウスで山を動かす
// マウス 山の位置 / 1 2 3 山の形（丸い山・輪・尾根）/ ↑↓ 山の高さ / ← → 線の本数 / H かくれた線を消す ⇔ 全部描く / N 小さな山を乱数で / S 画像を保存
// ============================================

const LX = 40, LY = 300, LW = 700, LH = 430, NS12 = 350;   // 描く範囲と、1 本の線の点の数
const HEIGHTS = [0, 40, 80, 130, 190];      // ★ 山の高さ A（px）
const NLINES = [30, 45, 60, 80];            // ★ 線の本数
const SIG12 = 70;                           // ★ 山の広がり σ（px）
const SHAPES = ['丸い山', '輪', '尾根'];
let shape12 = 0, hI = 3, nI = 2, hide12 = true, seed12 = 0, small12 = [], bump12 = [390, 520];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  small12 = smallHills(seed12);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function smallHills(s) {                    // 種 0 なら小さな山なし。それ以外は 4 つの小さな山 [x, y, 高さの割合, 広がり]
  if (!s) return [];
  seedRng(s); let out = [];
  for (let i = 0; i < 4; i++) out.push([LX + rnd() * LW, LY + rnd() * LH, rndRange(0.2, 0.5), rndRange(25, 55)]);
  return out;
}
function hill(x, y, A, c, shape, sm) {      // 点 (x, y) の山の高さ（px）
  let dx = x - c[0], dy = y - c[1], v;
  if (shape === 0) v = Math.exp(-(dx * dx + dy * dy) / (2 * SIG12 * SIG12));
  else if (shape === 1) { let r = Math.hypot(dx, dy) - 150; v = Math.exp(-(r * r) / (2 * 30 * 30)); }
  else { let d = (dx - dy * 0.6) / Math.sqrt(1.36); v = Math.exp(-(d * d) / (2 * 35 * 35)) * Math.exp(-(dy * dy) / (2 * 220 * 220)); }
  for (let q of sm) v += q[2] * Math.exp(-((x - q[0]) ** 2 + (y - q[1]) ** 2) / (2 * q[3] * q[3]));
  return A * v;
}
// 線を全部計算：手前（下）から順に、浮かぶ地平線（各 x で今までいちばん上の y）より上の点だけ「見える」
function reliefLines(A, n, c, shape, sm) {
  let horizon = new Float64Array(NS12 + 1).fill(Infinity), out = [];
  for (let k = n - 1; k >= 0; k--) {
    let y0 = LY + ((k + 0.5) / n) * LH, ys = [], vis = [];
    for (let i = 0; i <= NS12; i++) { let x = LX + (i / NS12) * LW, y = y0 - hill(x, y0, A, c, shape, sm); ys.push(y); vis.push(y < horizon[i]); }
    for (let i = 0; i <= NS12; i++) horizon[i] = Math.min(horizon[i], ys[i]);
    out.push({ k, y0, ys, vis });
  }
  return out;                               // 手前の線から順
}

function draw() {
  paperBoard();
  hudTitle('線をゆがめて立体に見せる：平行な線を、山の高さの分だけ上へずらす', 'マウス 山の位置　1 2 3 山の形（丸い山・輪・尾根）　↑↓ 山の高さ　← → 線の本数　H かくれた線を消す ⇔ 全部描く　N 小さな山を乱数で　S 画像を保存');
  if (mouseX > LX && mouseX < LX + LW && mouseY > LY && mouseY < LY + LH) bump12 = [mouseX, mouseY];
  let A = HEIGHTS[hI], n = NLINES[nI], L = reliefLines(A, n, bump12, shape12, small12);
  noStroke(); fill(...PANEL); rect(LX - 10, 100, LW + 20, LY + LH - 90);
  let ctx = drawingContext, hidden = 0, shown = 0; ctx.save(); ctx.beginPath(); ctx.rect(LX - 10, 100, LW + 20, LY + LH - 90); ctx.clip();
  stroke(...INK); strokeWeight(1.3); noFill(); ctx.beginPath();
  for (let ln of L) {
    let on = false;
    for (let i = 0; i <= NS12; i++) {
      let x = LX + (i / NS12) * LW, ok = !hide12 || ln.vis[i];
      if (ln.vis[i]) shown++; else hidden++;
      if (ok) { if (on) ctx.lineTo(x, ln.ys[i]); else ctx.moveTo(x, ln.ys[i]); on = true; } else on = false;
    }
  }
  ctx.stroke(); ctx.restore(); fill(1, 2, 3); stroke(1, 2, 3);
  noFill(); stroke(...RED); strokeWeight(1.5); circle(bump12[0], bump12[1], 14); line(bump12[0], bump12[1], bump12[0], bump12[1] - hill(bump12[0], bump12[1], A, bump12, shape12, small12));
  for (let q of small12) { stroke(...TEAL); circle(q[0], q[1], 8); }
  // ---- 右：断面と数
  let rx = 790;
  panelBox(rx, 120, 450, 230);
  memo('山の形：' + SHAPES[shape12] + '　高さ A = ' + A + ' px　広がり σ = ' + SIG12 + ' px', rx + 16, 150, INK, 15);
  memo('線 ' + n + ' 本 × 点 ' + (NS12 + 1) + ' 個', rx + 16, 176, INK, 15);
  memo('見える点 ' + shown + '、かくれた点 ' + hidden + '（' + fmtN((100 * hidden) / (shown + hidden), 1) + '%）', rx + 16, 202, hidden ? RED : INK, 15);
  memo(hide12 ? 'かくれた線は消している（H で全部描く）' : '全部描いている：線が重なって立体感が弱まる', rx + 16, 228, DIMC, 14);
  memo('小さな山：' + (small12.length ? small12.length + ' 個（種 ' + seed12 + '）' : 'なし（N で足す）'), rx + 16, 254, DIMC, 14);
  memo('赤い丸 = 山の位置、赤い縦線 = その点の高さ', rx + 16, 280, RED, 13);
  memo('浮かぶ地平線：手前から描き、今までの線より上に出た所だけ描く', rx + 16, 306, DIMC, 13);
  let g = { x: rx + 30, y: 420, w: 400, h: 180, x0: LX, x1: LX + LW, y0: 0, y1: Math.max(10, A * 1.4) };
  plotAxes(g, '横の位置 x', '山の高さ（マウスの高さで横に切った断面）', [LX, LX + LW / 2, LX + LW], [0, Math.round(g.y1 / 2), Math.round(g.y1)]);
  let pts = []; for (let i = 0; i <= 200; i++) { let x = LX + (i / 200) * LW; pts.push([gX(g, x), gY(g, hill(x, bump12[1], A, bump12, shape12, small12))]); }
  stroke(...RED); strokeWeight(2); polyline(pts);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') shape12 = +key - 1;
  if (key === UP_ARROW) hI = Math.min(HEIGHTS.length - 1, hI + 1);
  if (key === DOWN_ARROW) hI = Math.max(0, hI - 1);
  if (key === RIGHT_ARROW) nI = Math.min(NLINES.length - 1, nI + 1);
  if (key === LEFT_ARROW) nI = Math.max(0, nI - 1);
  if (key === 'h' || key === 'H') hide12 = !hide12;
  if (key === 'n' || key === 'N') { seed12++; small12 = smallHills(seed12); }
  if (key === 's' || key === 'S') saveCanvas('line_relief', 'png');
  return false;
}

// やってみよう
// 1. H でかくれた線を消す・消さないをくらべよう。どちらが立体に見える？
// 2. 線の本数を変えると、立体感はどう変わる？ 30 本と 80 本では？
// 3. hill の式を自分で書きかえて、くぼみ（マイナスの高さ）をつくると？
// 4. 横線ではなく、縦線や斜めの線でやってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = [390, 430];
  check('山の真上では高さ = A（丸い山、130 px）、σ の 10 倍はなれると 1e-6 より小さい', near(hill(390, 430, 130, c, 0, []), 130, 1e-12) && hill(390 + 10 * SIG12, 430, 130, c, 0, []) < 1e-6);
  let flat = reliefLines(0, 45, c, 0, []);
  check('高さ 0 なら、45 本 × ' + (NS12 + 1) + ' 点がすべて見えて、線はまっすぐ', flat.length === 45 && flat.every((l) => l.vis.every((v) => v) && l.ys.every((y) => y === l.y0)));
  let sm = smallHills(3), okV = true, nHid = 0, nVis = 0;
  for (let shape = 0; shape < 3; shape++) {
    let L = reliefLines(190, 60, c, shape, sm);
    for (let j = 0; j < L.length; j++) for (let i = 0; i <= NS12; i += 7) {     // 総当たり：手前のどの線よりも上なら「見える」
      let mn = Infinity; for (let q = 0; q < j; q++) mn = Math.min(mn, L[q].ys[i]);
      if (L[j].vis[i] !== L[j].ys[i] < mn) okV = false;
      if (L[j].vis[i]) nVis++; else nHid++;
    }
  }
  check('見える・かくれるの判定 = 手前のすべての線と 1 本ずつくらべた総当たり（3 つの形、かくれた点も見える点もある）', okV && nHid > 100 && nVis > 100);
  let hs = (s) => hashNums(smallHills(s).flat());
  check('同じ種なら同じ小さな山、種を変えると違う山', smallHills(5).length === 4 && hs(5) === hs(5) && hs(5) !== hs(6));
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
