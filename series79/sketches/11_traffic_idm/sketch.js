// ============================================
// 11 渋滞はなぜ起きる ─ 輪になった道（1 周 350 m）を 22 台が走る。どの車も「前の車との距離と速さの差」で加減速する運転モデル（IDM）
//   加速度 = a [1 − (v/v₀)⁴ − (s*/s)²]、s* = s₀ + v T + v Δv / (2√(ab))（s = 前の車とのすき間、Δv = 前の車より速い分）
// 1 台が少しブレーキを踏むと、後ろへ後ろへと伝わり、事故も工事もないのに止まる所ができる（自然渋滞）。右の図の縞が渋滞の波（後ろへ進む）
// 自動運転車（水色のふち）は「前の車を追いかけず、自分の最近の平均の速さ + 少し で一定に走る」（ただし近づきすぎたら IDM でブレーキ）
// スペース 1 台がブレーキ / A 自動運転車の数 / ↑↓ 台数 / R 最初から
// ============================================

const RING = 350;                       // ★ 1 周の長さ（m）
const HUMAN = { v0: 30, T: 1.0, a: 0.5, b: 1.5, s0: 2 };   // ★ 人の運転（希望の速さ・車間時間・加速・ブレーキ・止まったときの車間）
const AVP = { v0: 30, T: 0.6, a: 1.5, b: 3, s0: 2 };       // ★ 自動運転車の「近づきすぎたときの」ブレーキ用
const AV_TAU = 30, AV_CREEP = 0.3, AV_GAIN = 0.6;          // ★ 自動運転車：平均をとる時間（s）・平均に足す速さ・追いつく強さ
const NOISE11 = 0.1;                    // ★ 人の運転のゆらぎ（m/s²）
const DT11 = 0.1, STEPS11 = 3, VLEN = 4.5;
const AV_LIST = [0, 1, 2, 5];
let n11 = 22, avSel = 0, cars11 = [], t11 = 0, stBuf = null, stCol = 0, hist11 = [], brakeT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset11();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); stBuf = null; }
function idmAcc(p, v, gap, dv) {        // IDM の加速度（すき間は 0.1 m より小さくしない = 0 で割らない）
  let ss = p.s0 + Math.max(0, v * p.T + v * dv / (2 * Math.sqrt(p.a * p.b)));
  return p.a * (1 - Math.pow(v / p.v0, 4) - (ss / Math.max(0.1, gap)) ** 2);
}
function ringNew(n, nav, v0) { let cs = []; for (let i = 0; i < n; i++) cs.push({ x: i * RING / n, v: v0, av: false, U: v0 }); for (let k = 0; k < nav; k++) cs[Math.floor(k * n / nav)].av = true; return cs; }
function ringStep(cs, dt, brakeIdx) {   // 全員の加速度を先に計算してから、いっしょに動かす
  let n = cs.length, acc = [];
  for (let i = 0; i < n; i++) {
    let me = cs[i], fr = cs[(i + 1) % n], gap = ((fr.x - me.x + RING) % RING) - VLEN;
    if (n === 1) gap = RING - VLEN;
    let a;
    if (me.av) { me.U += (me.v - me.U) * dt / AV_TAU; a = Math.min(AV_GAIN * (me.U + AV_CREEP - me.v), idmAcc(AVP, me.v, gap, me.v - fr.v)); }
    else a = idmAcc(HUMAN, me.v, gap, me.v - fr.v) + NOISE11 * randn();
    if (i === brakeIdx) a = -5;
    acc.push(clampv(a, -9, 3));
  }
  for (let i = 0; i < n; i++) { let c = cs[i], nv = clampv(c.v + acc[i] * dt, 0, 40); c.x = (c.x + (c.v + nv) / 2 * dt) % RING; c.v = nv; }
}
function ringGaps(cs) { return cs.map((c, i) => ((cs[(i + 1) % cs.length].x - c.x + RING) % RING) - VLEN); }
function reset11() { seedRng(1100 + n11); cars11 = ringNew(n11, AV_LIST[avSel], 5); t11 = 0; hist11 = []; brakeT = 1.5; if (stBuf) stBuf.background(...PANEL); stCol = 0; }
function speedCol(v) { let u = clampv(v / 12, 0, 1); return u < 0.5 ? [238, 70 + 260 * u, 64] : [238 - 300 * (u - 0.5), 200, 64 + 100 * (u - 0.5)]; }

function draw() {
  background(...BG);
  hudTitle('渋滞はなぜ起きる：輪になった道と、運転モデル IDM（自然渋滞）', 'スペース 1 台がブレーキ　A 自動運転車の数（いま ' + AV_LIST[avSel] + ' 台）　↑↓ 台数（いま ' + n11 + ' 台）　R 最初から');
  for (let k = 0; k < STEPS11; k++) { ringStep(cars11, DT11, brakeT > 0 ? 0 : -1); if (brakeT > 0) brakeT -= DT11; t11 += DT11; }
  let vs = cars11.map((c) => c.v), m = meanOf(vs), sd = Math.sqrt(meanOf(vs.map((v) => (v - m) ** 2)));
  if (frameCount % 3 === 0) { hist11.push([m, sd]); if (hist11.length > 600) hist11.shift(); }
  // ---- 左：輪の道
  let R0 = Math.min(height - 170, width - 620) / 2, cx = 40 + R0 + 10, cy = 110 + R0 + 10, rr = R0 - 20;
  noFill(); stroke(...ROADC); strokeWeight(26); circle(cx, cy, 2 * rr);
  stroke(...LANEY, 120); strokeWeight(1); drawingContext.setLineDash([6, 8]); circle(cx, cy, 2 * rr); drawingContext.setLineDash([]);
  for (let c of cars11) {
    let th = c.x / RING * 2 * Math.PI;
    push(); translate(cx + rr * Math.cos(th), cy - rr * Math.sin(th)); rotate(-th - Math.PI / 2);
    stroke(...(c.av ? HEADC : [0, 0, 0])); strokeWeight(c.av ? 3 : 1); fill(...speedCol(c.v)); rect(-VLEN / 2 * rr * 2 * Math.PI / RING, -6, VLEN * rr * 2 * Math.PI / RING, 12, 3); pop();
  }
  note('平均の速さ ' + fmtN(m, 1) + ' m/s（' + fmtN(m * 3.6, 0) + ' km/h）', cx - 90, cy - 10, INK, 16);
  note('速さのばらつき ' + fmtN(sd, 2) + ' m/s', cx - 90, cy + 16, sd > 1.5 ? TAILR : MINT, 15);
  note('いちばん小さいすき間 ' + fmtN(Math.min(...ringGaps(cars11)), 1) + ' m', cx - 90, cy + 40, DIMC, 13);
  note('色 = 速さ（赤 = 止まりそう、黄、緑 = 速い）　水色のふち = 自動運転車　反時計回りに走る', 40, height - 20, DIMC, 13);
  // ---- 右：時間と場所の図（縞 = 渋滞の波）
  let gx = 40 + 2 * R0 + 50, gw = width - gx - 30, gh = 300, gy = 120;
  if (!stBuf || stBuf.width !== Math.round(gw)) { stBuf = createGraphics(Math.round(gw), gh); stBuf.background(...PANEL); stCol = 0; }
  if (frameCount % 2 === 0) {
    stBuf.noStroke(); stBuf.fill(...PANEL); stBuf.rect(stCol, 0, 3, gh);
    for (let c of cars11) { stBuf.fill(...speedCol(c.v)); stBuf.rect(stCol, gh - (c.x / RING) * gh - 1.5, 2, 3); }
    stCol = (stCol + 2) % stBuf.width;
  }
  image(stBuf, gx, gy); stroke(...INK); strokeWeight(1); line(gx + stCol, gy, gx + stCol, gy + gh);
  note('時間と場所の図：横 = 時間（左から右へ、端まで来たら最初から上書き）、縦 = 輪の上の位置', gx, gy - 10, INK, 13);
  note('右上へ流れる線 = 1 台の車。赤い帯 = 渋滞の波。波は車と逆向き（下 = 後ろ）へ進む', gx, gy + gh + 20, DIMC, 13);
  let g = { x: gx + 30, y: gy + gh + 70, w: gw - 40, h: 150, x0: 0, x1: 600, y0: 0, y1: 12 };
  plotAxes(g, '最近の時間', '平均の速さ（緑）と、速さのばらつき（赤）（m/s）', [], [0, 6, 12]);
  drawCurve(g, hist11.map((h) => h[0]), MINT, 2); drawCurve(g, hist11.map((h) => h[1]), TAILR, 2);
  note('経過 ' + fmtN(t11, 0) + ' 秒（画面は ' + Math.round(STEPS11 * DT11 * 60) + ' 倍速）', g.x, g.y + g.h + 50, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') brakeT = 1.5;
  if (key === 'a' || key === 'A') { avSel = (avSel + 1) % AV_LIST.length; reset11(); }
  if (key === UP_ARROW) { n11 = Math.min(30, n11 + 2); reset11(); }
  if (key === DOWN_ARROW) { n11 = Math.max(10, n11 - 2); reset11(); }
  if (key === 'r' || key === 'R') reset11();
  return false;
}

// やってみよう
// 1. 自動運転車 0 台のまま 20 秒ほど見よう。右の図にどんな縞ができる？ 縞はどちら向きに進む？
// 2. A で自動運転車を 1 台にすると、平均の速さとばらつきはどう変わる？ 2 台・5 台では？
// 3. ↓ で台数を減らすと渋滞は起きにくくなる？ 何台くらいから起きる？
// 4. HUMAN の T（車間時間）を 2 にすると？ 車間をあけることは渋滞にどう効く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true; for (let v of [2, 5, 10, 20]) { let se = (HUMAN.s0 + v * HUMAN.T) / Math.sqrt(1 - Math.pow(v / HUMAN.v0, 4)); if (Math.abs(idmAcc(HUMAN, v, se, 0)) > 1e-12) ok = false; }
  check('IDM のつり合い：すき間 s = (s₀ + vT) / √(1 − (v/v₀)⁴) で、同じ速さなら加速度 = 0', ok);
  let mx = -Infinity; for (let v = 0; v <= 30; v += 1.5) for (let g = 0.5; g < 300; g *= 1.6) for (let dv = -5; dv <= 5; dv += 2.5) mx = Math.max(mx, idmAcc(HUMAN, v, g, dv));
  check('IDM の加速度は、どんな場面でも a（いちばん強いアクセル）をこえない', mx <= HUMAN.a + 1e-12);
  rngPush(1111); let cs = ringNew(22, 0, 5), minG = Infinity, neg = false, sdH = 0;
  for (let k = 0; k < 2500; k++) { ringStep(cs, DT11, k >= 10 && k < 25 ? 0 : -1); let g = ringGaps(cs); minG = Math.min(minG, ...g); if (cs.some((c) => c.v < 0)) neg = true; }
  let vH = cs.map((c) => c.v), mH = meanOf(vH); sdH = Math.sqrt(meanOf(vH.map((v) => (v - mH) ** 2)));
  check('人だけで 250 秒（はじめに 1 台がブレーキ）：すき間はいつも 0 より大きい・速さはマイナスにならない', minG > 0 && !neg);
  check('人だけだと渋滞の波が残る（速さのばらつき > 1.5 m/s）', sdH > 1.5);
  let cs2 = ringNew(22, 2, 5), minG2 = Infinity;
  for (let k = 0; k < 2500; k++) { ringStep(cs2, DT11, k >= 10 && k < 25 ? 0 : -1); minG2 = Math.min(minG2, ...ringGaps(cs2)); }
  let v2 = cs2.map((c) => c.v), m2 = meanOf(v2), sd2 = Math.sqrt(meanOf(v2.map((v) => (v - m2) ** 2)));
  check('自動運転車 2 台を混ぜると、ばらつきが人だけの半分より小さく、すき間も 0 より大きい', sd2 < 0.5 * sdH && minG2 > 0);
  rngPop();
  reportSelfTest();
}

// ==================================================
// ここから下は「自動運転の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の高速道路：アスファルトの濃い灰色、白い文字、車線の黄色、テールランプの赤）
const BG = [34, 36, 40];                 // 背景（夜のアスファルト）
const INK = [236, 236, 230];             // 文字（白）
const LANEY = [246, 198, 56], TAILR = [238, 70, 64], HEADC = [120, 196, 246], MINT = [120, 216, 150], LILAC = [184, 160, 240], ORNG = [246, 146, 60];
const DIMC = [150, 152, 160], PANEL = [48, 51, 57], LINEC = [84, 88, 98], ROADC = [62, 65, 71], EDGEC = [214, 214, 206], GROUNDC = [26, 29, 32];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapAng(a) { if (!isFinite(a)) return 0; a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function toDeg(a) { return a * 180 / Math.PI; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function insetDraw(x, y, w, h, fn) {    // (x, y, w, h) の四角の中だけに描く（はみ出しを切る）
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, w, h); drawingContext.clip(); fn(); drawingContext.restore(); pop();
}
// ---- 地面の座標（メートル、y は上が +）→ 画面。vw = { cx, cy, sc }（sc = 1 m あたりの画素）
function wX(vw, x) { return vw.cx + x * vw.sc; }
function wY(vw, y) { return vw.cy - y * vw.sc; }
function wPath(vw, pts, col, sw, al) {  // ワールド座標の点列を折れ線で（2 点以上のときだけ）
  if (pts.length < 2) return;
  stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2); noFill();
  beginShape(); for (let p of pts) vertex(wX(vw, p[0]), wY(vw, p[1])); endShape();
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
  if (g.y0 < 0 && g.y1 > 0) { stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); }
  noStroke(); textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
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
function lossPlot(g, hist, col, lab) {  // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', lab || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
