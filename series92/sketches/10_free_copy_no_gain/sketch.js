// ============================================
// 10 重複度だけでは利得ゼロ ─ W（凸包の周の半分）は【古典】／超過 e(T) の定義とこの例は【主張】
// 【主張】OpenAI の原稿の枠組みでは、ラベル（0〜q − 1 の値）を平面の点の集まり S に置くと、その「情報の値段」は W(S)·log q。
//   W(S) = S の凸包の周の長さ / 2（線分ならその長さ、1 点なら 0）。新しい点 x にコピーを置く値段の上界は (W(S ∪ {x}) − W(S))·log q。
// 例：原点 O と D = (1, 0) に同じラベルを置く（W = 1）。D/100 へのコピーは線分 OD の内側なので W は変わらない → 無料。
//   原稿の「超過」e(T) = (J(T⁺) − H(T) − B_low)/n は、この例では H(T) = J(T⁺) = log q、B_low = 0、n = 1 なので e(T) = 0。
//   つまり「全部のタグを通る（重複度は十分）」のに利得はゼロ。05 の「何重にでも消えるゼロ関数」のテンソル版（【読み】Eto の解説による）。
// H や J の値は、このように公理から値が決まる例でだけ表示する（一般のテンソルでは値は計算できない。存在だけが示されている）
// ドラッグ コピー先 x を動かす　1 D/100 に置く　2 線分の外に置く　← → q　S 画像を保存
// ============================================

const QLIST10 = [2, 3, 5, 7, 11];        // ★ ラベルの値の数 q
let qIdx10 = 2, copyPt10 = [0.01, 0], drag10 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function view10() { let sc = Math.min(330, width * 0.26); return { ox: 60 + sc * 0.62, oy: 115 + (height - 300) / 2, sc }; }
function toScreen10(p) { let v = view10(); return [v.ox + p[0] * v.sc, v.oy - p[1] * v.sc]; }
function fromScreen10(x, y) { let v = view10(); return [(x - v.ox) / v.sc, (v.oy - y) / v.sc]; }
function copyIncrement(x) { return halfPerim([[0, 0], [1, 0], x]) - 1; }   // W(S ∪ {x}) − W(S)、S = {O, D}
function onSegment(x) { return Math.abs(x[1]) < 1e-12 && x[0] >= 0 && x[0] <= 1; }

function draw() {
  boardBg();
  let q = QLIST10[qIdx10], lq = Math.log(q), inc = Math.max(0, copyIncrement(copyPt10)), free = inc < 1e-12, v = view10();
  hudTitle('重複度だけでは利得ゼロ：線分の内側へのコピーは無料', 'ドラッグ コピー先 x を動かす　1 D/100 に置く　2 線分の外に置く　← → q　S 画像を保存', 'W は【古典】／e(T) とこの例は【主張】');
  // 等しい値段の線：W の増え方 = (|x| + |x − D| − 1)/2 が一定 → O と D を焦点とするだ円
  let px = Math.max(v.ox + v.sc * 1.68, width - 470);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(40, 105, px - 60, height - 290); drawingContext.clip();
  noFill();
  for (let k = 1; k <= 6; k++) { let c = 0.1 * k, a = (1 + 2 * c) / 2, b = Math.sqrt(a * a - 0.25); stroke(LINEC[0], LINEC[1], LINEC[2], 200); strokeWeight(1); ellipse(v.ox + 0.5 * v.sc, v.oy, 2 * a * v.sc, 2 * b * v.sc); if (k <= 5) note('+' + fmtN(c, 1), v.ox + (0.5 + a) * v.sc + 3, v.oy - 4, DIMC, 11); noFill(); }
  let pO = toScreen10([0, 0]), pD = toScreen10([1, 0]), pC = toScreen10(copyPt10), hp = hullOf([[0, 0], [1, 0], copyPt10]).map(toScreen10);
  if (hp.length >= 3) { fill(YEL[0], YEL[1], YEL[2], 40); stroke(...YEL); strokeWeight(1.5); beginShape(); for (let h of hp) vertex(h[0], h[1]); endShape(CLOSE); }
  stroke(...SKY); strokeWeight(4); line(pO[0], pO[1], pD[0], pD[1]);
  noStroke(); fill(...SKY); circle(pO[0], pO[1], 14); circle(pD[0], pD[1], 14);
  fill(...(free ? OKC : PINK)); circle(pC[0], pC[1], 16);
  note('O', pO[0] - 8, pO[1] + 30, SKY, 15); note('D = (1, 0)', pD[0] - 20, pD[1] + 30, SKY, 15);
  note('コピー先 x = (' + fmtN(copyPt10[0], 3) + ', ' + fmtN(copyPt10[1], 3) + ')', pC[0] + 14, pC[1] - 14, free ? OKC : PINK, 14);
  drawingContext.restore();
  note('うすい線 = コピーの値段（W の増え方）が同じ場所。O と D を焦点とするだ円になる', 60, height - 162, DIMC, 12);
  // 右：数字
  let py = 120; panelBox(px, py, width - px - 30, height - py - 170);
  let rows = [['ラベルの値の数 q = ' + q + '　　log q = ' + fmtN(lq, 4), CHALK, 15], ['', DIMC, 6],
    ['W({O, D}) = 1　→　H = 1·log q = ' + fmtN(lq, 4), SKY, 14], ['W({O, D, x}) = ' + fmtN(1 + inc, 6), YEL, 14], ['W の増え方 = ' + fmtN(inc, 6), free ? OKC : PINK, 16],
    ['コピーの値段の上界 = 増え方 × log q = ' + fmtN(inc * lq, 6), free ? OKC : PINK, 14], ['', DIMC, 6]];
  if (free) rows = rows.concat([['x は線分 OD の上 → コピーは無料', OKC, 15], ['【主張】この例の超過：', YEL, 14], ['e(T) = (J(T⁺) − H(T) − B_low) / n', YEL, 14], ['　　 = (log q − log q − 0) / 1 = 0', YEL, 14], ['', DIMC, 6],
    ['全部のタグを通っても（重複度があっても）', DIMC, 13], ['利得はゼロ。重複度は、それでかせぎたい', DIMC, 13], ['量そのもので支払われてしまう', DIMC, 13], ['（05 の「恒等的に 0 の関数」、06 の n^m と同じ形）', DIMC, 13]]);
  else rows = rows.concat([['x は線分の外 → 凸包が広がり、値段がつく', PINK, 15], ['この配置は原稿の T⁺ とはちがうので、', DIMC, 13], ['e(T) は表示しない（値が公理から決まらない）。', DIMC, 13], ['表示しているのは、コピーの値段の上界だけ', DIMC, 13], ['', DIMC, 6], ['利得を作るには、ラベルを持つ場所から', YEL, 13], ['「はみ出す」向きにコピーを置く必要がある（11）', YEL, 13]]);
  let yy = py + 30; for (let [s, c, sz] of rows) { if (s) note(s, px + 16, yy, c, sz); yy += sz + 10; }
  // 下：線分にそった値段
  let g = { x: 90, y: height - 120, w: width - 180, h: 60, x0: -0.5, x1: 1.5, y0: 0, y1: 0.5 };
  note('横軸の上（y = 0）を動かしたときの W の増え方：0 ≤ x ≤ 1 ではずっと 0', g.x, g.y - 8, CHALK, 12);
  stroke(...LINEC); strokeWeight(1); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  let xs = [], ys = []; for (let t = -0.5; t <= 1.5001; t += 0.01) { xs.push(t); ys.push(copyIncrement([t, 0])); }
  drawCurve(g, xs, ys, YEL, 2);
  for (let t of [0, 0.01, 1]) { stroke(...DIMC); strokeWeight(1); line(gX(g, t), g.y + g.h - 4, gX(g, t), g.y + g.h + 4); }
  note('O', gX(g, 0) - 12, g.y + g.h + 20, DIMC, 12); note('D/100', gX(g, 0.01) + 4, g.y + g.h + 20, OKC, 12); note('D', gX(g, 1) - 4, g.y + g.h + 20, DIMC, 12);
  drawSelfTest();
}
function mousePressed() { let p = toScreen10(copyPt10); drag10 = Math.hypot(mouseX - p[0], mouseY - p[1]) < 30 || (mouseY > 110 && mouseY < height - 190 && mouseX < width - 500); if (drag10) mouseDragged(); }
function mouseDragged() {
  if (!drag10) return;
  let p = fromScreen10(mouseX, mouseY); p[0] = clampv(p[0], -0.6, 1.6); p[1] = clampv(p[1], -0.8, 0.8);
  if (Math.abs(p[1]) < 0.02) p[1] = 0;   // 横軸の近くでは、ぴったり軸の上に吸いつく
  copyPt10 = p;
}
function mouseReleased() { drag10 = false; }
function keyPressed() {
  if (key === '1') copyPt10 = [0.01, 0];
  else if (key === '2') copyPt10 = [0.5, 0.4];
  else if (key === RIGHT_ARROW) qIdx10 = Math.min(QLIST10.length - 1, qIdx10 + 1);
  else if (key === LEFT_ARROW) qIdx10 = Math.max(0, qIdx10 - 1);
  else if (key === 's' || key === 'S') saveCanvas('free_copy_no_gain', 'png');
  return false;
}

// やってみよう
// 1. コピー先を線分 OD の上で動かそう。値段はずっと 0。線分の外（左や右、上や下）に出すと？
// 2. 値段が +0.1 になる場所をなぞると、だ円になる。なぜ「O と D を焦点とするだ円」になるのだろう？
// 3. D/100 は O のすぐ近く。O の反対側 (−0.01, 0) に置くと値段はいくら？ ほんの少しでも「外」なら値段がつく
// 4. 「無料でコピーできる」ことは、情報の言葉では何を意味する？（すでに知っていることしか書いていない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('D/100 へのコピーで W は変わらない：W({O, D, D/100}) − W({O, D}) = 0（誤差 1e-12 未満）', near(halfPerim([[0, 0], [1, 0], [0.01, 0]]) - halfPerim([[0, 0], [1, 0]]), 0, 1e-12) && halfPerim([[0, 0], [1, 0]]) === 1);
  let okSeg = true; for (let i = 0; i <= 100; i++) if (Math.abs(copyIncrement([i / 100, 0])) > 1e-12) okSeg = false;
  check('線分 OD の上の 101 点すべてで、W の増え方は 0', okSeg);
  seedRng(1092); let okF = true, okPos = true, n = 0;
  for (let i = 0; i < 200; i++) { let x = [-0.6 + 2.2 * rnd(), -0.8 + 1.6 * rnd()]; if (Math.abs(x[1]) < 1e-3) continue; n++; let f = (Math.hypot(x[0], x[1]) + Math.hypot(x[0] - 1, x[1]) - 1) / 2; if (Math.abs(copyIncrement(x) - f) > 1e-12) okF = false; if (!(copyIncrement(x) > 0)) okPos = false; }
  check('線分の外の ' + n + ' 点：W の増え方 = (|x| + |x − D| − 1)/2 > 0（だ円の式。凸包の計算と一致）', okF && okPos && n > 150);
  check('横軸の上で線分の外：x = (−0.01, 0) の値段は 0.01、x = (1.5, 0) は 0.5', near(copyIncrement([-0.01, 0]), 0.01, 1e-12) && near(copyIncrement([1.5, 0]), 0.5, 1e-12));
  check('W の基本：1 点は 0、線分は長さ、正方形（1 辺 1）は 2、内側の点を足しても変わらない', halfPerim([[3, 4]]) === 0 && near(halfPerim([[0, 0], [3, 4]]), 5, 1e-12) && near(halfPerim([[0, 0], [1, 0], [1, 1], [0, 1]]), 2, 1e-12) && near(halfPerim([[0, 0], [1, 0], [1, 1], [0, 1], [0.3, 0.6]]), 2, 1e-12));
  let lq = Math.log(5), eT = (lq - 1 * lq - 0) / 1;
  check('この例の超過：H = W·log q = log q、J = log q、B_low = 0、n = 1 → e(T) = 0', eT === 0 && onSegment([0.01, 0]) && !onSegment([0.5, 0.4]));
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
// ---- 平面の点の道具：凸包と W(S) = 凸包の周の長さ / 2（線分ならその長さ、1 点なら 0）
function hullOf(pts) {                 // 凸包（アンドリューの方法）。同じ直線上の点は端だけ残す
  let p = pts.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  p = p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
  if (p.length < 3) return p;
  let turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (let q of p) { while (lo.length >= 2 && turn(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { let q = p[i]; while (up.length >= 2 && turn(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
function halfPerim(pts) {              // W(S)
  let h = hullOf(pts), n = h.length, s = 0;
  if (n < 2) return 0;
  if (n === 2) return Math.hypot(h[1][0] - h[0][0], h[1][1] - h[0][1]);
  for (let i = 0; i < n; i++) { let a = h[i], b = h[(i + 1) % n]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return s / 2;
}
function supportFn(pts, px, py) { let m = -Infinity; for (let q of pts) m = Math.max(m, q[0] * px + q[1] * py); return m; }   // h_K(P) = max x·P
function widthByAngles(pts, n) {       // コーシーの公式：W(S) = (1/2)·∫_0^{2π} h_S(cos θ, sin θ) dθ（台形公式）
  let s = 0; for (let i = 0; i < n; i++) { let th = (2 * Math.PI * i) / n; s += supportFn(pts, Math.cos(th), Math.sin(th)); }
  return (s * Math.PI) / n;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  stroke(...LINEC); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); textAlign(LEFT, BASELINE); fill(...CHALK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CHALK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
