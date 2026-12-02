// ============================================
// 08 微分できるシミュレータ ─ シミュレーション全体を「双対数」で計算すると、結果（的とのずれ）の初速についての微分が一緒に出てくる
// 双対数 = 値 v と微分 (a, b) の組。足し算・掛け算・√ のたびに微分の規則（積の微分など）で a, b も計算する（前向きの自動微分）
// その勾配で初速 (vx, vy) を勾配降下して、1 秒後にボールを的に当てる。床ではね返る（接触）と、勾配がとびとびになる
// スペース 勾配降下 止める ⇔ 動かす / B 床ではね返る / ↑↓ 学習率 / クリック 左：的を置く・右の地図：初速をえらぶ / R やり直し
// ============================================

const DS_DT = 1 / 60, DS_N = 60, GRAV = 9.8, DRAG = 0.08, BOUNCE_E = 0.7;   // ★ 刻み・ステップ数（1 秒）・重力・空気抵抗の係数・はね返り
const VX_RANGE = [0, 12], VY_RANGE = [-4, 12], MAP_N = 64;                    // ★ 右の地図の範囲と細かさ
let vel = [2, 2], tgt = [3, 1.6], descending = true, lr = 0.05, bounce = false, mapBuf = null, mapRow = 0, mapVals = null, pathPts = [], vw;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetMap();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 双対数（値と 2 つの微分）
function dn(v, a, b) { return { v, a, b }; }
function dAdd(p, q) { return dn(p.v + q.v, p.a + q.a, p.b + q.b); }
function dSub(p, q) { return dn(p.v - q.v, p.a - q.a, p.b - q.b); }
function dMul(p, q) { return dn(p.v * q.v, p.a * q.v + p.v * q.a, p.b * q.v + p.v * q.b); }   // 積の微分
function dScale(p, k) { return dn(p.v * k, p.a * k, p.b * k); }
function dSqrt(p) { let s = Math.sqrt(Math.max(p.v, 1e-12)); return dn(s, p.a / (2 * s), p.b / (2 * s)); }
function throwDual(vx0, vy0, bnc, keep) { // ★ 双対数でシミュレーション。戻り値：ずれ L とその勾配 (dL/dvx, dL/dvy)
  let x = dn(0, 0, 0), y = dn(1, 0, 0), vx = dn(vx0, 1, 0), vy = dn(vy0, 0, 1), path = keep ? [[0, 1]] : null, hits = 0;
  for (let n = 0; n < DS_N; n++) {
    let sp = dSqrt(dAdd(dMul(vx, vx), dMul(vy, vy)));
    vx = dSub(vx, dScale(dMul(sp, vx), DS_DT * DRAG));                         // 空気抵抗 −k|v|v
    vy = dSub(vy, dAdd(dn(GRAV * DS_DT, 0, 0), dScale(dMul(sp, vy), DS_DT * DRAG)));
    x = dAdd(x, dScale(vx, DS_DT)); y = dAdd(y, dScale(vy, DS_DT));
    if (bnc && y.v < 0) { y = dScale(y, -1); vy = dScale(vy, -BOUNCE_E); hits++; }   // 床ではね返る：場合分け（ここで微分がとぶ）
    if (keep) path.push([x.v, y.v]);
  }
  let ex = dSub(x, dn(tgt[0], 0, 0)), ey = dSub(y, dn(tgt[1], 0, 0)), L = dAdd(dMul(ex, ex), dMul(ey, ey));
  return { L: L.v, g: [L.a, L.b], path, hits, end: [x.v, y.v] };
}
function lossOnly(vx0, vy0, bnc) {      // 同じ計算をふつうの数で（値だけ。地図と有限差分に使う）
  let x = 0, y = 1, vx = vx0, vy = vy0;
  for (let n = 0; n < DS_N; n++) {
    let sp = Math.sqrt(Math.max(vx * vx + vy * vy, 1e-12)); vx = vx - sp * vx * DS_DT * DRAG; vy = vy - (GRAV * DS_DT + sp * vy * DS_DT * DRAG);
    x += vx * DS_DT; y += vy * DS_DT; if (bnc && y < 0) { y = -y; vy = -BOUNCE_E * vy; }
  }
  return (x - tgt[0]) ** 2 + (y - tgt[1]) ** 2;
}
function resetMap() { mapRow = 0; mapVals = new Float64Array(MAP_N * MAP_N); if (!mapBuf) mapBuf = createGraphics(MAP_N, MAP_N); mapBuf.background(...BG); mapBuf.noStroke(); }
function workMap(rows) {                  // 右の地図（初速ごとのずれ）を少しずつ計算
  for (let r = 0; r < rows && mapRow < MAP_N; r++, mapRow++)
    for (let c = 0; c < MAP_N; c++) {
      let L = lossOnly(VX_RANGE[0] + ((c + 0.5) / MAP_N) * (VX_RANGE[1] - VX_RANGE[0]), VY_RANGE[1] - ((mapRow + 0.5) / MAP_N) * (VY_RANGE[1] - VY_RANGE[0]), bounce), v = clampv(1 - Math.log10(1e-3 + L) / 2, 0, 1.5) / 1.5;
      mapVals[mapRow * MAP_N + c] = L; mapBuf.fill(14 + v * 230, 38 + v * 190, 72 + v * 20); mapBuf.rect(c, mapRow, 1, 1);
    }
}

function draw() {
  blueprint();
  workMap(6);
  hudTitle('微分できるシミュレータ：双対数で勾配を出して、的に当てる', 'スペース 勾配降下 止める ⇔ 動かす　B 床ではね返る　↑↓ 学習率　クリック 左：的を置く・右の地図：初速をえらぶ　R やり直し');
  let r = throwDual(vel[0], vel[1], bounce, true);
  if (descending && frameCount % 3 === 0) {   // ★ 勾配降下：初速 ← 初速 − 学習率 × 勾配
    let gn = Math.hypot(r.g[0], r.g[1]), sc = gn > 20 ? 20 / gn : 1;
    vel[0] = clampv(vel[0] - lr * sc * r.g[0], VX_RANGE[0], VX_RANGE[1]); vel[1] = clampv(vel[1] - lr * sc * r.g[1], VY_RANGE[0], VY_RANGE[1]);
    pathPts.push(vel.slice()); if (pathPts.length > 300) pathPts.shift();
  }
  // ---- 左：ボールの道すじ
  vw = { ox: 70, oy: height - 120, s: Math.min(110, (width * 0.5 - 100) / 6) };
  stroke(...DIMC); strokeWeight(2); line(vw.ox - 20, vw.oy, scrX(vw, 6.4), vw.oy); note(bounce ? '床（はね返る）' : '床なし（通りぬける）', vw.ox, vw.oy + 24, DIMC, 13);
  stroke(...YEL); strokeWeight(2); polyline(r.path.filter((p) => p[1] > -1).map((p) => [scrX(vw, p[0]), scrY(vw, p[1])]));
  for (let k = 0; k < r.path.length; k += 6) if (r.path[k][1] > -1) { noStroke(); fill(...YEL); circle(scrX(vw, r.path[k][0]), scrY(vw, r.path[k][1]), 5); }
  noStroke(); fill(...YEL); circle(scrX(vw, r.end[0]), scrY(vw, Math.max(-1, r.end[1])), 14);
  noFill(); stroke(...CORAL); strokeWeight(3); circle(scrX(vw, tgt[0]), scrY(vw, tgt[1]), 26); line(scrX(vw, tgt[0]) - 18, scrY(vw, tgt[1]), scrX(vw, tgt[0]) + 18, scrY(vw, tgt[1]));
  stroke(...MINT); strokeWeight(2); fill(...MINT); arrowLine(scrX(vw, 0), scrY(vw, 1), scrX(vw, 0) + vel[0] * 14, scrY(vw, 1) - vel[1] * 14, 9);
  note('1 秒後の位置（大きな点）を的に合わせる', vw.ox, 140, INK, 14);
  note('ずれ L = ' + fmtN(r.L, 4) + ' m²　はね返り ' + r.hits + ' 回', vw.ox, 164, YEL, 15);
  note('勾配（双対数）dL/dvx = ' + fmtN(r.g[0], 3) + '、dL/dvy = ' + fmtN(r.g[1], 3), vw.ox, 188, MINT, 14);
  let h = 1e-6, fdx = (lossOnly(vel[0] + h, vel[1], bounce) - lossOnly(vel[0] - h, vel[1], bounce)) / (2 * h), fdy = (lossOnly(vel[0], vel[1] + h, bounce) - lossOnly(vel[0], vel[1] - h, bounce)) / (2 * h);
  note('有限差分（くらべる用）　　 ' + fmtN(fdx, 3) + '、' + fmtN(fdy, 3), vw.ox, 210, DIMC, 14);
  note('学習率 ' + lr + '（↑↓）　' + (descending ? '勾配降下中' : 'スペースで勾配降下'), vw.ox, 236, descending ? CORAL : DIMC, 14);
  // ---- 右：初速の地図（明るい = ずれが小さい）
  let mx = width - 470, my = 120, ms = 340;
  noSmooth(); image(mapBuf, mx, my, ms, ms); smooth();
  let px = (v) => mx + ((v - VX_RANGE[0]) / (VX_RANGE[1] - VX_RANGE[0])) * ms, py = (v) => my + ((VY_RANGE[1] - v) / (VY_RANGE[1] - VY_RANGE[0])) * ms;
  stroke(...CORAL); strokeWeight(2); polyline(pathPts.map((p) => [px(p[0]), py(p[1])]));
  noStroke(); fill(...MINT); circle(px(vel[0]), py(vel[1]), 10);
  let gn = Math.hypot(r.g[0], r.g[1]) || 1; stroke(...MINT); strokeWeight(2); fill(...MINT); arrowLine(px(vel[0]), py(vel[1]), px(vel[0]) - (r.g[0] / gn) * 30, py(vel[1]) + (r.g[1] / gn) * 30, 8);
  note('初速の地図（明るい = ずれが小さい）', mx, my - 12, INK, 14); note('横 vx 0〜12、たて vy −4〜12 m/s', mx, my + ms + 20, DIMC, 12); note('緑の矢印 = −勾配（下る向き）', mx, my + ms + 40, MINT, 12);
  // ---- 右下：vy だけ動かしたときのずれ（はね返りがあると折れ曲がる）
  let g = { x: mx, y: my + ms + 80, w: ms, h: 150, x0: VY_RANGE[0], x1: VY_RANGE[1], y0: 0, y1: 20 }, pts = [];
  for (let k = 0; k <= 200; k++) { let vy = VY_RANGE[0] + (k / 200) * (VY_RANGE[1] - VY_RANGE[0]); pts.push([gX(g, vy), gY(g, lossOnly(vel[0], vy, bounce))]); }
  plotAxes(g, 'vy（vx はそのまま）', 'ずれ L', [-4, 0, 4, 8, 12], [0, 10, 20]);
  stroke(...YEL); strokeWeight(2); polyline(pts);
  let x0 = gX(g, vel[1]), y0 = gY(g, r.L), sl = (-r.g[1] * (g.h / (g.y1 - g.y0))) / (g.w / (g.x1 - g.x0)), dx = 40 / Math.sqrt(1 + sl * sl);   // 接線（傾き = 双対数の dL/dvy）
  stroke(...MINT); strokeWeight(2); line(x0 - dx, y0 - sl * dx, x0 + dx, y0 + sl * dx); noStroke(); fill(...MINT); circle(x0, y0, 8);
  note('緑の線 = 双対数で出した傾き', g.x, g.y + g.h + 50, MINT, 12);
  drawSelfTest();
}
function mousePressed() {
  let mx = width - 470, my = 120, ms = 340;
  if (mouseX >= mx && mouseX < mx + ms && mouseY >= my && mouseY < my + ms) { vel = [VX_RANGE[0] + ((mouseX - mx) / ms) * (VX_RANGE[1] - VX_RANGE[0]), VY_RANGE[1] - ((mouseY - my) / ms) * (VY_RANGE[1] - VY_RANGE[0])]; pathPts = []; return; }
  if (vw && mouseX < mx - 40 && mouseY > 260) { tgt = [clampv((mouseX - vw.ox) / vw.s, 0.5, 6), clampv((vw.oy - mouseY) / vw.s, 0.1, 4)]; pathPts = []; resetMap(); }
}
function keyPressed() {
  if (key === ' ') descending = !descending;
  if (key === 'b' || key === 'B') { bounce = !bounce; resetMap(); pathPts = []; }
  if (key === UP_ARROW) lr = Math.min(0.4, +(lr * 2).toFixed(4));
  if (key === DOWN_ARROW) lr = Math.max(0.005, +(lr / 2).toFixed(4));
  if (key === 'r' || key === 'R') { vel = [2, 2]; pathPts = []; }
  return false;
}

// やってみよう
// 1. スペースで勾配降下。地図の上で赤い道すじはどう下っていく？ 学習率を大きくすると？
// 2. B で床ではね返るようにすると、地図に「さかい目」ができる。そこをまたぐと勾配はどうなる？
// 3. 的を床すれすれ（低い所）に置いて、はね返りありで当ててみよう。うまくいく？
// 4. 有限差分は 1 つの微分に 2 回のシミュレーションが必要。初速が 100 個あったら？（双対数なら一度に出せる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = dMul(dMul(dn(1.7, 1, 0), dn(1.7, 1, 0)), dn(1.7, 1, 0));
  check('双対数：v³ の微分 = 3v²', near(c.a, 3 * 1.7 * 1.7, 1e-12) && near(c.v, 1.7 ** 3, 1e-12));
  let keepT = tgt.slice(); tgt = [3, 1.6];
  let fd = (vx, vy, bnc) => { let h = 1e-5; return [(lossOnly(vx + h, vy, bnc) - lossOnly(vx - h, vy, bnc)) / (2 * h), (lossOnly(vx, vy + h, bnc) - lossOnly(vx, vy - h, bnc)) / (2 * h)]; };
  let r = throwDual(4, 5, false, false), f = fd(4, 5, false), gn = Math.hypot(r.g[0], r.g[1]);
  check('接触なし：双対数の勾配 = 有限差分（相対 1e-5）', Math.hypot(r.g[0] - f[0], r.g[1] - f[1]) / gn < 1e-5 && gn > 0.1);
  let v = [2, 2], L0 = lossOnly(2, 2, false);
  for (let k = 0; k < 200; k++) { let q = throwDual(v[0], v[1], false, false), n2 = Math.hypot(q.g[0], q.g[1]), s = n2 > 20 ? 20 / n2 : 1; v = [v[0] - 0.05 * s * q.g[0], v[1] - 0.05 * s * q.g[1]]; }
  check('勾配降下 200 回で、ずれが最初の 1% 未満', lossOnly(v[0], v[1], false) < 0.01 * L0);
  let rb = throwDual(4, 0, true, false), fb = fd(4, 0, true);
  check('はね返りあり（さかい目から遠い所）：双対数 = 有限差分', rb.hits === 1 && Math.hypot(rb.g[0] - fb[0], rb.g[1] - fb[1]) / Math.hypot(rb.g[0], rb.g[1]) < 1e-5);
  let prevStep = null, jump = false;
  for (let k = 0; k <= 300 && !jump; k++) {     // vy を少しずつ変えて、はね返るステップが変わる所をさがす
    let vy = -1 + k * 0.01, st = firstBounce(4, vy);
    if (prevStep !== null && st !== prevStep) { let a = throwDual(4, vy - 0.01, true, false).g[1], b = throwDual(4, vy, true, false).g[1]; jump = Math.abs(a - b) > 0.1 * Math.max(Math.abs(a), Math.abs(b)); }
    prevStep = st;
  }
  check('さかい目をまたぐと、勾配がとぶ（10% 以上）', jump);
  tgt = keepT;
  reportSelfTest();
}
function firstBounce(vx0, vy0) {         // はじめて床に当たるステップ（なければ −1）
  let x = 0, y = 1, vx = vx0, vy = vy0;
  for (let n = 0; n < DS_N; n++) { let sp = Math.hypot(vx, vy); vx -= DS_DT * DRAG * sp * vx; vy -= DS_DT * (GRAV + DRAG * sp * vy); x += DS_DT * vx; y += DS_DT * vy; if (y < 0) return n; }
  return -1;
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
