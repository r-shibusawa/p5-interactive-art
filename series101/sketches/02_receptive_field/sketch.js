// ============================================
// 02 受容野と細かさ ─ 皮膚の 1 つのセンサ（感覚の神経）が受けもつ範囲を「受容野」という。
// 2 本の針で同時にふれたとき、受容野が大きくて間隔も広いと、応答の山が 1 つにつながり、2 点を 1 点と区別できない。
// 指先は受容野が小さく、びっしり並ぶ。腕は大きく、まばら。同じ 2 点でも、伝わる山の数がちがう。
// モデル：センサは間隔 d で格子に並び、応答は距離のガウス関数 exp(−距離² / 2σ²)。2 点ぶんは足し算。
// マウス ふれる場所　← → 2 点の間隔　↑↓ 受容野の大きさ σ/d　1 指先　2 手のひら　3 前腕　S 画像を保存
// （数字は学習用のおおよその値で、人によっても、はかり方によってもちがう）
// ============================================

const PLACES2 = [['指先', 1], ['手のひら', 4], ['前腕', 16]];   // ★ [場所, センサの間隔 d mm]
const NX2 = 17, NY2 = 9;                 // 画面に見えるセンサの数
let place2 = 0, sigR2 = 0.8, sep2 = 1.5, cx2 = 0, cy2 = 0, curve2 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  curve2 = discrimCurve(sigR2);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// 長さはどれも「センサの間隔 d を 1 とした長さ」で計算し、表示のときだけ mm になおす
function rfResp(px, py, qx, qy, sg) { let r2 = (px - qx) * (px - qx) + (py - qy) * (py - qy); return Math.exp(-r2 / (2 * sg * sg)); }
function rowActivity(c, sep, sg, y, half) {   // 中心 c の 2 点に対する、1 列のセンサ（−half〜half）の応答
  let a = []; for (let k = -half; k <= half; k++) a.push(rfResp(k, 0, c - sep / 2, y, sg) + rfResp(k, 0, c + sep / 2, y, sg));
  return a;
}
function countPeaks(a) {                 // 山の数（となりより大きい所。同じ値がつづく所は 1 つの山と数える）
  let m = Math.max(...a), c = 0, i = 0;
  while (i < a.length) {
    let j = i; while (j + 1 < a.length && Math.abs(a[j + 1] - a[i]) < 1e-9 * m) j++;
    let l = i === 0 ? -1 : a[i - 1], r = j === a.length - 1 ? -1 : a[j + 1];
    if (a[i] > l && a[i] > r && a[i] > 0.05 * m) c++;
    i = j + 1;
  }
  return c;
}
function twoRate(sep, sg) {              // ふれる場所を 1 間隔の中で 20 通りずらしたとき、山が 2 つになる割合
  let n = 0; for (let k = 0; k < 20; k++) if (countPeaks(rowActivity(k / 20, sep, sg, 0, 14)) >= 2) n++;
  return n / 20;
}
function discrimCurve(sg) { let o = [[], []]; for (let s = 0.2; s <= 6.001; s += 0.1) { o[0].push(s); o[1].push(twoRate(s, sg)); } return o; }

function draw() {
  tankBg();
  let d = PLACES2[place2][1];
  hudTitle('受容野と細かさ：2 点か、1 点か（' + PLACES2[place2][0] + '）', 'マウス ふれる場所　← → 2 点の間隔　↑↓ 受容野の大きさ σ/d　1 指先　2 手のひら　3 前腕　S 画像を保存');
  let u = Math.min(46, (width * 0.6) / NX2), ox = 60 + (u * NX2) / 2, oy = 100 + (u * NY2) / 2, hx = (NX2 - 1) / 2, hy = (NY2 - 1) / 2;
  if (mouseX > 0 || mouseY > 0) { cx2 = clampv((mouseX - ox) / u, -hx + 3, hx - 3); cy2 = clampv((mouseY - oy) / u, -hy, hy); }
  // ---- 皮膚：センサの格子（色 = 応答の強さ）
  noStroke(); fill(34, 52, 54); rect(ox - (u * NX2) / 2, oy - (u * NY2) / 2, u * NX2, u * NY2, 16);
  let ay = Math.round(cy2);              // 山を調べる列（ふれた点にいちばん近い列）
  for (let j = -hy; j <= hy; j++) for (let i = -hx; i <= hx; i++) {
    let r = rfResp(i, j, cx2 - sep2 / 2, cy2, sigR2) + rfResp(i, j, cx2 + sep2 / 2, cy2, sigR2), t = clampv(r / 1.2, 0, 1);
    noStroke(); fill(60 + 195 * t, 84 + 43 * t, 88 + 19 * t); ellipse(ox + i * u, oy + j * u, 9 + 20 * t, 9 + 20 * t);
  }
  noFill(); stroke(...TEAL); strokeWeight(1.5); ellipse(ox, oy + ay * u, 4 * sigR2 * u, 4 * sigR2 * u);   // 1 つのセンサの受容野（2σ）
  for (let q of [-0.5, 0.5]) { stroke(...TANK); strokeWeight(2); fill(...GOLD); ellipse(ox + (cx2 + q * sep2) * u, oy + cy2 * u, 13, 13); }
  // ---- 応答の山
  let g = { x: ox - (u * NX2) / 2, y: 110 + u * NY2 + 36, w: u * NX2, h: 130, x0: -NX2 / 2, x1: NX2 / 2, y0: 0, y1: 1.5 };
  plotAxes(g, '', 'ふれた列のセンサの応答（足し算）', [], [0, 1]);
  let act = []; for (let i = -hx; i <= hx; i++) act.push(rfResp(i, ay, cx2 - sep2 / 2, cy2, sigR2) + rfResp(i, ay, cx2 + sep2 / 2, cy2, sigR2));
  for (let i = 0; i < act.length; i++) { let q = gY(g, act[i]); noStroke(); fill(...CORAL); rect(gX(g, i - hx) - u * 0.32, q, u * 0.64, g.y + g.h - q); }
  for (let q of [-0.5, 0.5]) { stroke(...GOLD); strokeWeight(2); line(gX(g, cx2 + q * sep2), g.y, gX(g, cx2 + q * sep2), g.y + 16); }
  let np = countPeaks(act);
  note('山の数：' + np + '　→　' + (np >= 2 ? '2 点とわかる' : '1 点に感じる（区別できない）'), g.x, g.y + g.h + 32, np >= 2 ? OKC : CORAL, 18);
  note('金色 = ふれた 2 点　サンゴ色の丸 = 強く応えたセンサ　青緑の円 = 1 つのセンサの受容野（半径 2σ）', g.x, g.y + g.h + 58, DIMC, 13);
  // ---- 右：区別できる割合の曲線
  let rx = g.x + g.w + 70, gr = { x: rx, y: 150, w: Math.max(240, width - rx - 40), h: 220, x0: 0, x1: 6 * d, y0: 0, y1: 1.05 };
  plotAxes(gr, '2 点の間隔 [mm]', '山が 2 つになる場所の割合', [0, 2 * d, 4 * d, 6 * d], [0, 0.5, 1]);
  drawCurve(gr, curve2[1], TEAL, 2.5, curve2[0].map((v) => v * d));
  stroke(...GOLD); strokeWeight(1.5); line(gX(gr, sep2 * d), gr.y, gX(gr, sep2 * d), gr.y + gr.h);
  let ty = 440;
  note('2 点の間隔 ' + fmtN(sep2 * d, 1) + ' mm', rx, ty, GOLD, 16);
  note('センサの間隔 d = ' + d + ' mm　受容野 σ = ' + fmtN(sigR2 * d, 1) + ' mm', rx, ty + 26, TEAL, 14);
  note('この間隔で 2 点とわかる場所の割合 ' + fmtN(100 * twoRate(sep2, sigR2), 0) + ' %', rx, ty + 52, INK, 14);
  note('2 つの条件がある：', rx, ty + 92, INK, 14);
  note('① 間隔が 2σ より広い（山がつながらない）', rx, ty + 114, DIMC, 13);
  note('② あいだに「応答の小さいセンサ」が入る', rx, ty + 134, DIMC, 13);
  note('　 （センサの間隔 d の約 2 倍より広い）', rx, ty + 152, DIMC, 13);
  note('境目では、ふれる場所によって答えが変わる', rx, ty + 178, DIMC, 13);
  note('センサの並びと数字は学習用の模型', rx, ty + 206, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) sep2 = Math.max(0.2, Math.round(sep2 * 10 - 1) / 10);
  if (key === RIGHT_ARROW) sep2 = Math.min(6, Math.round(sep2 * 10 + 1) / 10);
  if (key === UP_ARROW) { sigR2 = Math.min(1.6, Math.round(sigR2 * 10 + 1) / 10); curve2 = discrimCurve(sigR2); }
  if (key === DOWN_ARROW) { sigR2 = Math.max(0.3, Math.round(sigR2 * 10 - 1) / 10); curve2 = discrimCurve(sigR2); }
  if (key >= '1' && key <= '3') {        // 場所をかえても、2 点の間隔 [mm] はなるべくそのまま
    let mm = sep2 * PLACES2[place2][1]; place2 = +key - 1; sep2 = clampv(Math.round((mm / PLACES2[place2][1]) * 10) / 10, 0.2, 6);
  }
  if (key === 's' || key === 'S') saveCanvas('receptive_field', 'png');
  return false;
}

// やってみよう
// 1. 指先で 3 mm の 2 点をつくってから、2（手のひら）、3（前腕）を押そう。山の数はどうなる？
// 2. 間隔を 2d くらいにして、マウスをゆっくり左右に動かそう。山が 1 つになったり 2 つになったりするのはなぜ？
// 3. ↑ で受容野を大きくすると、区別できる間隔は広がる？
// 4. ★ PLACES2 に「背中」を足してみよう（間隔は前腕と同じくらい）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let near1 = true; for (let s = 0.1; s <= 1.001; s += 0.05) if (twoRate(s, 0.8) !== 0) near1 = false;
  check('2 点の間隔がセンサの間隔 d 以下なら、どこにふれても山は 1 つ（σ = 0.8 d）', near1);
  let far2 = true; for (let s = 2.6; s <= 6; s += 0.1) if (twoRate(s, 0.8) !== 1) far2 = false;
  check('間隔が 2.6 d 以上なら、どこにふれても山は 2 つ', far2);
  let mid = 0; for (let s = 1.5; s < 2.6; s += 0.1) { let r = twoRate(s, 0.8); if (r > 0 && r < 1) mid++; }
  check('そのあいだでは、ふれる場所によって 1 つにも 2 つにもなる', mid >= 2);
  let cont = (s) => { let a = []; for (let x = -6; x <= 6.0001; x += 0.01) a.push(Math.exp(-((x - s / 2) * (x - s / 2)) / 2) + Math.exp(-((x + s / 2) * (x + s / 2)) / 2)); return countPeaks(a); };
  check('同じ大きさの 2 つのガウスの山は、間隔 2σ 以下で 1 つに、2σ をこえると 2 つに見える（1.9σ と 2.2σ で確認）', cont(1.9) === 1 && cont(2.2) === 2);
  let th = (sg) => { for (let s = 0.2; s < 8; s += 0.05) if (twoRate(s, sg) >= 0.5) return s; return -1; }, t1 = th(0.5), t2 = th(1.4);
  check('受容野が大きいほど、区別できる間隔は広くなる（σ = 0.5 d で ' + fmtN(t1, 2) + ' d、1.4 d で ' + fmtN(t2, 2) + ' d）', t1 > 0 && t2 > t1 + 0.5);
  check('1 点だけなら、山はいつも 1 つ', [0, 0.25, 0.5, 0.8].every((c) => countPeaks(rowActivity(c, 0, 0.8, 0, 14)) === 1));
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
