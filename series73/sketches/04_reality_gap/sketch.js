// ============================================
// 04 リアリティギャップ ─ シミュレータでぴったりの投げ方を探しても、「現実」では外れる
// 腕でボールを投げて的に当てる。シミュレータは空気抵抗と質量が名目値で、遅れもゆらぎもない。シミュレータの中で腕の角速度 ω を二分法で決める
// 「現実」は、ここでは隠れた本当の値（空気抵抗・質量）＋ 手をはなす遅れ ＋ 毎回のゆらぎ を持つ別のシミュレーション（本物のロボットではない）
// スペース 現実で 1 回投げる / A 20 回まとめて / 1 2 3 ずれの原因（抵抗と質量・遅れ・ゆらぎ）のオン・オフ / ← → 的の距離 / H 隠れた値を見る / R 別の「現実」
// ============================================

const PIVOT = [0, 1.0], ARM = 0.6, REL_DEG = 135;   // ★ 腕の根元 [m]、腕の長さ [m]、手をはなす角度（時計回りに振る）
const NOMINAL = { k: 0.012, m: 0.15, delay: 0 };      // ★ シミュレータの値：空気抵抗の係数 k [N/(m/s)²]、質量 [kg]、遅れ [秒]
const FLY_DT = 1 / 240, GRAV = 9.8;
let hidden, gapOn = [true, true, true], target = 4.5, omegaStar = 0, simPath = [], throwsList = [], flying = null, showHidden = false, vw, realSeed = 73;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newReal(73);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newReal(sd) {                   // ★ 「現実」の隠れた値をサイコロで決める
  realSeed = sd; seedRng(sd);
  hidden = { k: NOMINAL.k * rndRange(1.3, 1.9), m: NOMINAL.m * rndRange(0.85, 1.0), delay: rndRange(0.015, 0.035), noise: 0.02 };
  throwsList = []; flying = null; plan();
  for (let k = 0; k < 10; k++) throwReal(false);   // 最初に 10 回投げておく
}
function plan() { omegaStar = solveOmega(NOMINAL, target); simPath = fly(NOMINAL, omegaStar, 0, true).path; throwsList = []; }
function realParams() {                  // ずれの原因のうち、オンのものだけ「現実」の値にする
  return { k: gapOn[0] ? hidden.k : NOMINAL.k, m: gapOn[0] ? hidden.m : NOMINAL.m, delay: gapOn[1] ? hidden.delay : 0 };
}
function fly(pr, omega, dOmega, keep) {  // ★ 投げて、地面（y = 0）に落ちた x を返す
  let w = omega * (1 + dOmega), ph = (REL_DEG * Math.PI) / 180 - w * pr.delay;   // 遅れのぶん、腕はさらに回ってからはなす
  let x = PIVOT[0] + ARM * Math.cos(ph), y = PIVOT[1] + ARM * Math.sin(ph), vx = w * ARM * Math.sin(ph), vy = -w * ARM * Math.cos(ph), path = keep ? [[x, y]] : null;
  for (let n = 0; n < 20000; n++) {
    let sp = Math.hypot(vx, vy), c = pr.k / pr.m;
    vx += FLY_DT * (-c * sp * vx); vy += FLY_DT * (-GRAV - c * sp * vy);   // 力 → 速度
    let nx = x + FLY_DT * vx, ny = y + FLY_DT * vy;                     // 速度 → 位置
    if (ny < 0) { let f = y / (y - ny); return { land: x + f * (nx - x), path }; }
    x = nx; y = ny; if (keep && n % 4 === 0) path.push([x, y]);
  }
  return { land: x, path };
}
function solveOmega(pr, goal) {          // ★ シミュレータの中で、的に落ちる ω を二分法で探す
  let lo = 1, hi = 60;
  for (let k = 0; k < 60; k++) { let mid = (lo + hi) / 2; if (fly(pr, mid, 0, false).land < goal) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
function throwReal(keep) {               // 「現実」で 1 回
  let dOm = gapOn[2] ? hidden.noise * randn() : 0, r = fly(realParams(), omegaStar, dOm, keep);
  throwsList.push(r.land); if (throwsList.length > 200) throwsList.shift();
  return r;
}

function draw() {
  blueprint();
  vw = { ox: 90, oy: height - 110, s: Math.min(130, (width - 480) / 7.5) };
  hudTitle('リアリティギャップ：シミュレータでぴったりでも、「現実」では外れる', 'スペース 現実で 1 回投げる　A 20 回まとめて　1 2 3 ずれの原因のオン・オフ　← → 的の距離　H 隠れた値を見る　R 別の「現実」');
  stroke(...DIMC); strokeWeight(2); line(0, vw.oy, width - 360, vw.oy);
  for (let m = 0; m <= 8; m++) { let x = scrX(vw, m); line(x, vw.oy, x, vw.oy + 8); note(m + ' m', x - 8, vw.oy + 26, DIMC, 12); }
  let tx = scrX(vw, target); noStroke(); fill(...MINT); rect(tx - 0.1 * vw.s, vw.oy - 6, 0.2 * vw.s, 12, 3); note('的', tx - 7, vw.oy + 46, MINT, 15);
  // 腕（手をはなす姿勢）
  let ph = (REL_DEG * Math.PI) / 180, px = scrX(vw, PIVOT[0]), py = scrY(vw, PIVOT[1]);
  stroke(...INK); strokeWeight(6); line(px, py, scrX(vw, PIVOT[0] + ARM * Math.cos(ph)), scrY(vw, PIVOT[1] + ARM * Math.sin(ph))); strokeWeight(2); line(px, py, px, vw.oy);
  noFill(); stroke(...DIMC); arc(px, py, 2 * ARM * vw.s + 30, 2 * ARM * vw.s + 30, -ph, -ph + 1.2);
  // シミュレータの予想（黄の点線）と現実の着地点
  stroke(...YEL); strokeWeight(2); drawingContext.setLineDash([6, 6]); polyline(simPath.map((p) => [scrX(vw, p[0]), scrY(vw, p[1])])); drawingContext.setLineDash([]);
  for (let l of throwsList) { noStroke(); fill(CORAL[0], CORAL[1], CORAL[2], 150); circle(scrX(vw, l), vw.oy, 10); }
  if (flying) {
    flying.i = Math.min(flying.path.length - 1, flying.i + 3);
    stroke(...CORAL); strokeWeight(2); polyline(flying.path.slice(0, flying.i + 1).map((p) => [scrX(vw, p[0]), scrY(vw, p[1])]));
    let p = flying.path[flying.i]; noStroke(); fill(...CORAL); circle(scrX(vw, p[0]), scrY(vw, p[1]), 14);
  }
  // ---- 右のパネル
  let rx = width - 340, mean = throwsList.length ? meanOf(throwsList) : NaN, sd = throwsList.length > 1 ? Math.sqrt(meanOf(throwsList.map((v) => (v - mean) ** 2))) : 0;
  panelBox(rx - 16, 100, 330, 250);
  note('的までの距離 ' + fmtN(target, 1) + ' m（← →）', rx, 128, MINT, 15);
  note('シミュレータで決めた ω = ' + fmtN(omegaStar, 2) + ' rad/s', rx, 154, YEL, 15);
  note('シミュレータの着地点 ' + fmtN(fly(NOMINAL, omegaStar, 0, false).land, 3) + ' m', rx, 178, YEL, 13);
  note('「現実」で投げた回数 ' + throwsList.length, rx, 210, CORAL, 14);
  if (throwsList.length) { note('着地点の平均 ' + fmtN(mean, 2) + ' m（ばらつき ±' + fmtN(sd, 2) + '）', rx, 234, CORAL, 14); note('的とのずれ ' + fmtN((mean - target) * 100, 0) + ' cm', rx, 262, CORAL, 22); }
  else note('スペースか A で「現実」に投げてみよう', rx, 234, DIMC, 13);
  note('「現実」= 隠れた値を持つ別のシミュレーション', rx, 300, DIMC, 12); note('（本物のロボットではない）', rx, 320, DIMC, 12);
  panelBox(rx - 16, 370, 330, 170);
  note('ずれの原因（1 2 3 でオン・オフ）', rx, 396, INK, 14);
  let names = ['1 空気抵抗と質量', '2 手をはなす遅れ', '3 毎回のゆらぎ（ω の ±2%）'];
  for (let i = 0; i < 3; i++) note((gapOn[i] ? '■ ' : '□ ') + names[i], rx, 424 + i * 24, gapOn[i] ? CORAL : DIMC, 14);
  if (showHidden) note('k ×' + fmtN(hidden.k / NOMINAL.k, 2) + '　m ×' + fmtN(hidden.m / NOMINAL.m, 2) + '　遅れ ' + fmtN(hidden.delay * 1000, 0) + ' ms', rx, 510, ORNG, 14);
  else note('H で隠れた本当の値を見る', rx, 510, DIMC, 12);
  note('このずれを 05 同定・06 ランダム化・07 残差で越える', rx, 572, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { let r = throwReal(true); flying = { path: r.path, i: 0 }; }
  if (key === 'a' || key === 'A') for (let k = 0; k < 20; k++) throwReal(false);
  if (key === '1' || key === '2' || key === '3') { gapOn[+key - 1] = !gapOn[+key - 1]; throwsList = []; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { target = clampv(target + (key === RIGHT_ARROW ? 0.5 : -0.5), 2, 7.5); plan(); flying = null; }
  if (key === 'h' || key === 'H') showHidden = !showHidden;
  if (key === 'r' || key === 'R') newReal(realSeed + 1);
  return false;
}

// やってみよう
// 1. 1 2 3 を 1 つずつオンにして、どの原因がいちばん大きなずれを作るか調べよう
// 2. 的を遠く（→）にすると、ずれは大きくなる？ 小さくなる？
// 3. 遅れだけオンのとき、ボールは手前に落ちる？ 遠くに落ちる？ なぜ？
// 4. ゆらぎ（3）だけは、何回投げても平均はほぼ的。ほかの 2 つとのちがいは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let om = solveOmega(NOMINAL, 4.5);
  check('シミュレータの中では、決めた ω で的に 1 mm 以内', Math.abs(fly(NOMINAL, om, 0, false).land - 4.5) < 1e-3);
  let ok = true, prev = -1; for (let w = 2; w <= 30; w += 1) { let l = fly(NOMINAL, w, 0, false).land; if (!(l > prev)) ok = false; prev = l; }
  check('ω を大きくすると着地点は遠くなる（単調）→ 二分法が使える', ok);
  check('空気抵抗があると、ないときより手前に落ちる', fly(NOMINAL, om, 0, false).land < fly({ k: 0, m: 0.15, delay: 0 }, om, 0, false).land);
  let hk = { k: 0.02, m: 0.14, delay: 0.025 }, base = fly(NOMINAL, om, 0, false).land;
  check('ずれの原因がなければ、現実 = シミュレータ（ぴったり同じ）', fly({ k: NOMINAL.k, m: NOMINAL.m, delay: 0 }, om, 0, false).land === base);
  check('抵抗と質量・遅れ・ゆらぎは、どれも 1 つだけで 1 cm 以上ずらす', Math.abs(fly({ k: hk.k, m: hk.m, delay: 0 }, om, 0, false).land - base) > 0.01 && Math.abs(fly({ k: NOMINAL.k, m: NOMINAL.m, delay: hk.delay }, om, 0, false).land - base) > 0.01 && Math.abs(fly(NOMINAL, om, 0.02, false).land - base) > 0.01);
  let runs = [0, 1].map(() => { seedRng(9); let a = []; for (let k = 0; k < 5; k++) a.push(fly(hk, om, 0.02 * randn(), false).land); return a.join(); });
  check('同じ種なら「現実」の投げも毎回同じ（くり返せる実験）', runs[0] === runs[1]);
  reportSelfTest();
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
