// ============================================
// 10 やわらかく触る ─ インピーダンス制御：手先を「目標の位置 x_d につながった、ばね K とダンパ D」のようにふるまわせる。力 F = K(x_d − x) − D·v
// 目標を壁の向こうに置くと、手先は壁を押して止まる。止まったとき：手のばねの力 K(x_d − x) = 壁の力 k_壁 × めりこみ
// 硬い K：位置は正確だが、ぶつかると跳ね返り、力が大きい。やわらかい K：力はやさしいが、位置がずれる
// A アドミッタンス制御（力を測って、仮想のばね・ダンパ・質量の動きをつくり、その位置を硬く追う）に切りかえ
// マウスの左右 目標の位置 x_d / ↑↓ 手のばね K / ← → ダンパ D / A インピーダンス ⇔ アドミッタンス / W 壁の硬さ / R はじめから
// ============================================

const EE_M = 1.0, WALL_X = 0.5, SUB10 = 50;             // ★ 手先の質量（kg）、壁の位置（m）、1 フレームを分ける数
const WALLS = [[20000, 20], [2000, 10]];                 // ★ 壁の硬さ k（N/m）とダンパ（硬い壁 / やわらかい壁）
const KP_IN = 5000, DP_IN = 140, MV = 2;                 // アドミッタンスの内側の位置制御、仮想の質量
let kHand = 300, dHand = 20, xDes = 0.65, ee = null, adm = false, wallI = 0, fHist = [], xHist = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { kHand = 300; dHand = 20; xDes = 0.65; adm = false; wallI = 0; ee = eeNew(); fHist = []; xHist = []; }
function eeNew() { return { x: 0.1, v: 0, xr: 0.1, vr: 0, f: 0 }; }
function wallForce(s, kw, cw) { let pen = s.x - WALL_X; return pen > 0 ? -Math.max(0, kw * pen + cw * s.v) : 0; }   // 壁は押すだけ（引っぱらない）
// ★ dt だけ進める。インピーダンス：F = K(x_d − x) − D v。アドミッタンス：測った壁の力で仮想の x_r を動かし、x を x_r に硬く追わせる
function eeStep(s, dt, K, D, xd, useAdm, kw, cw) {
  let fw = wallForce(s, kw, cw), u;
  if (!useAdm) u = K * (xd - s.x) - D * s.v;
  else {
    let ar = (fw + K * (xd - s.xr) - D * s.vr) / MV;
    s.vr = clampv(s.vr + ar * dt, -20, 20); s.xr = clampv(s.xr + s.vr * dt, -1, 2);
    u = KP_IN * (s.xr - s.x) + DP_IN * (s.vr - s.v);
  }
  u = clampv(u, -2000, 2000);                             // モータの力の上限
  s.v = clampv(s.v + ((u + fw) / EE_M) * dt, -20, 20); s.x = clampv(s.x + s.v * dt, -1, 2); s.f = -fw;
}

function draw() {
  gymFloor();
  hudTitle('やわらかく触る：' + (adm ? 'アドミッタンス制御' : 'インピーダンス制御') + '（手先を、ばねとダンパのようにふるまわせる）', 'マウスの左右 目標の位置 x_d　↑↓ 手のばね K　← → ダンパ D　A インピーダンス ⇔ アドミッタンス　W 壁の硬さ　R はじめから');
  let sc = 900, ox = 90, X = (x) => ox + x * sc, gy = 330;
  if (mouseX > 40 && mouseX < 1240 && mouseY > 100 && mouseY < 420) xDes = clampv((mouseX - ox) / sc, 0, 1.25);
  let [kw, cw] = WALLS[wallI];
  for (let k = 0; k < SUB10; k++) eeStep(ee, 1 / 60 / SUB10, kHand, dHand, xDes, adm, kw, cw);
  fHist.push(ee.f); xHist.push(ee.x); if (fHist.length > 300) { fHist.shift(); xHist.shift(); }
  // ---- 横から見た図
  noStroke(); fill(150, 124, 96); rect(X(WALL_X), 130, 40, 260); stroke(110, 90, 70); strokeWeight(1); for (let y = 130; y < 374; y += 16) line(X(WALL_X), y + 16, X(WALL_X) + 40, y);
  note(wallI ? 'やわらかい壁' : '硬い壁', X(WALL_X) + 4, 122, INK, 14);
  let pen = Math.max(0, ee.x - WALL_X);
  let bx = X(ee.x), anchor = X(xDes);
  stroke(...CBLUE, 140); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(anchor, 150, anchor, 380); drawingContext.setLineDash([]);
  note('目標 x_d', anchor - 24, 145, CBLUE, 13);
  let pts = [], x0 = Math.min(bx, anchor), x1 = Math.max(bx, anchor);   // ばね（手先と目標をつなぐ）
  for (let i = 0; i <= 20; i++) pts.push([x0 + ((x1 - x0) * i) / 20, gy - 50 + (i === 0 || i === 20 ? 0 : i % 2 ? -10 : 10)]);
  stroke(...CBLUE); strokeWeight(2); polyline(pts);
  stroke(...CORNG); strokeWeight(3); line(x0, gy - 10, (x0 + x1) / 2, gy - 10); noFill(); rect((x0 + x1) / 2 - 8, gy - 18, 16, 16); line((x0 + x1) / 2 + 8, gy - 10, x1, gy - 10);
  stroke(...INK); strokeWeight(2); fill(...LRED); rect(bx - 60, gy - 70, 60, 90, 6);
  noStroke(); fill(...BG); textSize(13); textAlign(CENTER, CENTER); text('手先', bx - 30, gy - 25);
  if (adm) { stroke(...CPURP); strokeWeight(2); noFill(); rect(X(ee.xr) - 60, gy - 74, 60, 98, 6); note('仮想の位置 x_r', X(ee.xr) - 60, gy + 46, CPURP, 12); }
  if (ee.f > 0.5) { stroke(...CGREEN); strokeWeight(4); arrowLine(bx, gy + 40, bx - Math.min(300, ee.f * 1.5), gy + 40, 10); note('壁が押し返す力 ' + fmtN(ee.f, 1) + ' N', bx - 200, gy + 68, CGREEN, 14); }
  // ---- 数字と、止まったときの式
  let xss = WALL_X + (kHand * Math.max(0, xDes - WALL_X)) / (kHand + kw), fss = kw * (xss - WALL_X);
  panelBox(30, 430, 600, 140);
  note('手のばね K = ' + kHand + ' N/m　ダンパ D = ' + dHand + ' N·s/m　（' + (dHand < 2 * Math.sqrt(kHand * EE_M) ? '振動する' : '振動しない') + '：臨界は 2√(KM) = ' + fmtN(2 * Math.sqrt(kHand * EE_M), 1) + '）', 46, 458, INK, 14);
  note('壁の硬さ k = ' + kw + ' N/m　いまのめりこみ ' + fmtN(pen * 1000, 2) + ' mm　力 ' + fmtN(ee.f, 1) + ' N', 46, 484, INK, 14);
  note('止まったとき（式）：めりこみ = K(x_d − 壁)/(K + k) = ' + fmtN((xss - WALL_X) * 1000, 2) + ' mm、力 = ' + fmtN(fss, 1) + ' N', 46, 510, CBLUE, 14);
  note('目標とのずれ x_d − x = ' + fmtN((xDes - ee.x) * 1000, 1) + ' mm（やわらかい K ほど大きい）', 46, 536, DIMC, 14);
  if (adm) note('アドミッタンス：力 → 仮想の質量・ばね・ダンパ → 位置 x_r → 硬い位置制御で追う', 46, 560, CPURP, 13);
  // ---- グラフ
  let g1 = { x: 690, y: 450, w: 540, h: 110, x0: 0, x1: 300, y0: 0, y1: Math.max(50, ...fHist) * 1.1 };
  plotAxes(g1, '', '壁からの力（N）　最近 5 秒', [], [0, +g1.y1.toPrecision(2)]);
  drawCurve(g1, fHist, CGREEN, 2); stroke(...CBLUE); strokeWeight(1); line(g1.x, gY(g1, fss), g1.x + g1.w, gY(g1, fss));
  let g2 = { x: 690, y: 610, w: 540, h: 110, x0: 0, x1: 300, y0: 0, y1: 1.3 };
  plotAxes(g2, '時間', '手先の位置 x（m）　茶 = 壁', [], [0, 0.5, 1]);
  stroke(150, 124, 96); strokeWeight(1); line(g2.x, gY(g2, WALL_X), g2.x + g2.w, gY(g2, WALL_X));
  drawCurve(g2, xHist, LRED, 2);
  note('青の線 = 止まったときの力（式）', 690, 750, CBLUE, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) kHand = Math.min(5000, Math.round(kHand * 1.5));
  if (key === DOWN_ARROW) kHand = Math.max(20, Math.round(kHand / 1.5));
  if (key === RIGHT_ARROW) dHand = Math.min(300, dHand + 5);
  if (key === LEFT_ARROW) dHand = Math.max(0, dHand - 5);
  if (key === 'a' || key === 'A') { adm = !adm; ee.xr = ee.x; ee.vr = ee.v; }
  if (key === 'w' || key === 'W') wallI = 1 - wallI;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. マウスを壁の向こうへ動かして、ドンと当てる。↑ で K を大きくすると、跳ね返りと力の山はどうなる？
// 2. D を 0 にすると？ 2√(KM) くらいにすると、すっと止まる
// 3. 卵をつかむロボット、穴にピンを差しこむロボットには、どんな K がよい？
// 4. A でアドミッタンスにすると、やわらかい壁と硬い壁でふるまいはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = eeNew(), K = 300, D = 40, xd = 0.6, kw = 20000, cw = 20;
  for (let k = 0; k < 6000; k++) eeStep(s, 1 / 3000, K, D, xd, false, kw, cw);
  let pen = s.x - WALL_X;
  check('止まったとき：壁の力 = k × めりこみ（相対誤差 < 1e-6）', pen > 0 && near(s.f, kw * pen, 1e-6 * s.f));
  check('止まったとき：壁の力 = 手のばねの力 K(x_d − x)（相対誤差 < 1e-6）', near(s.f, K * (xd - s.x), 1e-6 * s.f));
  check('めりこみ = K(x_d − 壁)/(K + k) の式どおり（誤差 < 1e-9 m）', near(pen, (K * (xd - WALL_X)) / (K + kw), 1e-9));
  let t = eeNew(), mx = -1; for (let k = 0; k < 6000; k++) { eeStep(t, 1 / 3000, 100, 2 * Math.sqrt(100 * EE_M) * 1.2, 0.3, false, kw, cw); mx = Math.max(mx, t.x); }
  check('壁に届かない目標・ダンパが臨界以上なら、行きすぎずに x_d へ（誤差 < 1e-4）', mx <= 0.3 + 1e-9 && near(t.x, 0.3, 1e-4));
  let a = eeNew(); a.xr = a.x; for (let k = 0; k < 9000; k++) eeStep(a, 1 / 3000, K, D, xd, true, kw, cw);
  check('アドミッタンス制御でも、止まったとき 壁の力 = K(x_d − x_r)（相対誤差 < 1e-4）', a.f > 1 && near(a.f, K * (xd - a.xr), 1e-4 * a.f));
  reportSelfTest();
}

// ==================================================
// ここから下は「歩く・つかむの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館：明るい木の床、こげ茶の文字、コートの青い線と赤い線）
const BG = [238, 218, 182];              // 背景（体育館の床）
const INK = [62, 40, 24];                // 文字（こげ茶）
const CBLUE = [28, 84, 170], LRED = [198, 42, 38], CGREEN = [36, 128, 68], CORNG = [214, 116, 16], CPURP = [118, 64, 160];
const DIMC = [118, 92, 66], PANEL = [250, 240, 220], LINEC = [196, 166, 124], PLANK = [228, 204, 162];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function wrapPi(a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }   // −π〜π に
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let floorBuf = null;
function gymFloor() {                   // 体育館の床板（一度だけ描いて使い回す）
  if (!floorBuf || floorBuf.width !== width || floorBuf.height !== height) {
    floorBuf = createGraphics(width, height); floorBuf.background(...BG); floorBuf.noStroke();
    for (let r = 0; r * 36 < height; r++) {
      let off = (r * 157) % 420;
      for (let x = -off; x < width; x += 420) {
        let k = Math.sin(r * 12.9 + x * 0.037) * 0.5 + 0.5;    // 板ごとに少しだけ色をかえる（乱数は使わない）
        floorBuf.fill(BG[0] - 4 * k, BG[1] - 4 * k, BG[2] - 5 * k); floorBuf.rect(x, r * 36, 420, 36);
        floorBuf.fill(...PLANK); floorBuf.rect(x, r * 36, 2, 36);
      }
      floorBuf.fill(...PLANK); floorBuf.rect(0, r * 36, width, 1);
    }
  }
  image(floorBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? CGREEN : LRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
