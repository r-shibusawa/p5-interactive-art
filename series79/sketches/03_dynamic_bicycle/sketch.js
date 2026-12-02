// ============================================
// 03 タイヤが滑る ─ 動的な自転車モデル（線形のタイヤ）。速い車では、タイヤの向きと進む向きがずれる（横すべり角 α）
// タイヤの横の力 = 硬さ × α。でも力には限り（摩擦 μ × 荷重 = 摩擦円の端）がある。同じハンドルでも、速いほど大きな円になる（アンダーステア）
// 灰の点線 = 00 の運動学のモデル（半径 L / tan δ、速さに関係なし）、オレンジ = 動的なモデル。同じ δ・同じ速さで走る
// ↑↓ 速さ / ← → ハンドルの角度 δ / M 路面（乾いた道・ぬれた道・雪）/ スペース 軌跡を消して最初から
// ============================================

const V_LIST3 = [3, 6, 10, 15, 20, 25, 30, 35];   // ★ 速さ（m/s）
const D_LIST3 = [1, 2, 3, 4, 6, 8, 10];          // ★ 前輪の角度（度）
const MU_LIST = [[1.0, '乾いた道'], [0.6, 'ぬれた道'], [0.2, '雪の道']];   // ★ 摩擦係数 μ
const DT3 = 1 / 60;
let vSel3 = 3, dSel3 = 2, muSel = 0, kin3 = null, dyn3 = null, pathD = [], radPts = [], t3 = 0, vw3 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function dl3() { return D_LIST3[dSel3] * Math.PI / 180; }
function restart3() {
  let v = V_LIST3[vSel3];
  kin3 = vehNew(-DYN.b, 0, 0, v); kin3.dl = dl3(); dyn3 = dynNew(0, 0, 0, v); pathD = []; t3 = 0;
}
function draw() {
  background(...BG);
  let v = V_LIST3[vSel3], dl = dl3(), mu = MU_LIST[muSel][0];
  hudTitle('タイヤが滑る：動的な自転車モデル ─ 同じハンドルでも、速さで曲がり方が変わる', '↑↓ 速さ（いま ' + v + ' m/s = ' + Math.round(v * 3.6) + ' km/h）　← → 前輪の角度（いま ' + D_LIST3[dSel3] + '°）　M 路面（いま ' + MU_LIST[muSel][1] + '、μ = ' + mu + '）　スペース 最初から');
  for (let k = 0; k < 2; k++) {           // 1 コマに 2 歩（2 倍速）
    vehStep(kin3, dl, 0, DT3); dynStep(DYN, dyn3, dl, mu, DT3); t3 += DT3;
    if (frameCount % 2 === 0 && k === 0) { pathD.push([dyn3.x, dyn3.y]); if (pathD.length > 700) pathD.shift(); }
  }
  if (t3 > 6 && t3 < 6 + 2 * DT3 + 1e-9 && dyn3.r !== 0) radPts.push([v, Math.min(400, v / Math.abs(dyn3.r)), D_LIST3[dSel3], muSel]);   // 落ち着いた半径を記録
  // ---- 左：2 台の軌跡（大きい方の円が入るように縮尺を決める）
  let Rk = WBASE / Math.tan(dl), Rd = Math.abs(dyn3.r) > 1e-4 ? v / Math.abs(dyn3.r) : Rk, Rm = clampv(Math.max(Rk, Rd), 5, 400);
  let aw = width - 500, ah = height - 110, sc = Math.min(aw, ah) / (2 * Rm + 16);
  vw3 = { cx: 20 + aw / 2, cy: 100 + ah / 2 + Rm * sc, sc };
  noStroke(); fill(...GROUNDC); rect(20, 96, aw, ah + 6, 6);
  insetDraw(20, 96, aw, ah + 6, () => {
    noFill(); stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([6, 6]); circle(wX(vw3, 0), wY(vw3, Rk), 2 * Rk * sc); drawingContext.setLineDash([]);
    wPath(vw3, pathD, ORNG, 2.5);
    let ghost = { x: kin3.x, y: kin3.y, th: kin3.th, dl, L: WBASE }, real = { x: dyn3.x - DYN.b * Math.cos(dyn3.psi), y: dyn3.y - DYN.b * Math.sin(dyn3.psi), th: dyn3.psi, dl, L: WBASE };
    let big = Object.assign({}, vw3, { sc: Math.max(sc, 3) });   // 車は小さすぎないように少し大きく描く（位置は同じ）
    drawVeh({ cx: wX(vw3, 0) - 0, cy: wY(vw3, 0), sc: big.sc }, { x: (ghost.x) * sc / big.sc, y: ghost.y * sc / big.sc, th: ghost.th, dl, L: WBASE }, DIMC, { ghost: true });
    drawVeh({ cx: wX(vw3, 0), cy: wY(vw3, 0), sc: big.sc }, { x: real.x * sc / big.sc, y: real.y * sc / big.sc, th: real.th, dl, L: WBASE }, ORNG);
    let vx = Math.max(0.5, dyn3.vx), bt = Math.atan2(dyn3.vy, vx), ux = wX(vw3, dyn3.x), uy = wY(vw3, dyn3.y);
    stroke(...HEADC); strokeWeight(2); arrowLine(ux, uy, ux + 40 * Math.cos(dyn3.psi + bt), uy - 40 * Math.sin(dyn3.psi + bt), 8);
  });
  note('点線 = 運動学（半径 ' + fmtN(Rk, 1) + ' m）　オレンジ = 動的（いまの半径 ' + fmtN(Rd, 1) + ' m）　水色の矢印 = 本当に進む向き', 30, height - 14, INK, 13);
  drawPanel3(v, dl, mu, Rk, Rd);
  drawSelfTest();
}
function drawPanel3(v, dl, mu, Rk, Rd) {
  let x = width - 460, y = 96, s = dyn3;
  panelBox(x, y, 440, 250);
  note('タイヤの横すべり角と横の力', x + 14, y + 24, INK, 15);
  let fz = [DYN.m * DYN.g * DYN.b / WBASE, DYN.m * DYN.g * DYN.a / WBASE];
  [['前', s.af, s.Ff, mu * fz[0], s.satF], ['後ろ', s.ar, s.Fr, DYN.gripR * mu * fz[1], s.satR]].forEach(([nm, al, F, lim, sat], k) => {
    let cx = x + 90 + k * 200, cy = y + 140, R = 70;
    noFill(); stroke(...LINEC); strokeWeight(1.5); circle(cx, cy, 2 * R);
    stroke(...(sat ? TAILR : MINT)); strokeWeight(4); line(cx, cy, cx - clampv(F / lim, -1, 1) * R, cy);
    noStroke(); fill(...(sat ? TAILR : MINT)); circle(cx - clampv(F / lim, -1, 1) * R, cy, 9);
    note(nm + 'のタイヤ α = ' + fmtN(toDeg(al), 2) + '°', cx - 80, cy - R - 10, INK, 13);
    note('横の力 ' + fmtN(F / 1000, 1) + ' kN / 限界 ' + fmtN(lim / 1000, 1) + ' kN', cx - 86, cy + R + 20, sat ? TAILR : DIMC, 12);
    if (sat) note('滑っている！', cx - 34, cy + 5 - 24, TAILR, 14);
  });
  let rows = [['向きの変わる速さ r', fmtN(toDeg(s.r), 1) + '°/s'], ['運動学なら v tan δ / L', fmtN(toDeg(v * Math.tan(dl) / WBASE), 1) + '°/s'],
    ['式（線形）v δ / (L + K v²)', fmtN(toDeg(steadyYaw(DYN, v, dl)), 1) + '°/s'], ['横の加速度 v r', fmtN(v * s.r / DYN.g, 2) + ' g（限界 ≒ ' + mu + ' g）'],
    ['車体の横すべり角 β', fmtN(toDeg(Math.atan2(s.vy, Math.max(0.5, s.vx))), 1) + '°']];
  rows.forEach((r, i) => { note(r[0], x, y + 278 + i * 22, DIMC, 13); note(r[1], x + 220, y + 278 + i * 22, i === 0 ? ORNG : INK, 14); });
  note('アンダーステアの係数 K = ' + fmtN(understeerK(DYN) * 1000, 2) + ' × 10⁻³ rad/(m/s²)', x, y + 398, DIMC, 13);
  let g = { x: x + 40, y: y + 440, w: 380, h: 150, x0: 0, x1: 36, y0: 0, y1: 200 };
  plotAxes(g, '速さ（m/s）', '半径（m）：線 = 式、点 = 測った（' + D_LIST3[dSel3] + '°）', [0, 10, 20, 30], [0, 100, 200]);
  let pk = [], pd = []; for (let u = 1; u <= 36; u += 0.5) { pk.push([gX(g, u), gY(g, Rk)]); pd.push([gX(g, u), gY(g, (WBASE + understeerK(DYN) * u * u) / dl)]); }
  stroke(...DIMC); strokeWeight(1.5); polyline(pk); stroke(...ORNG); strokeWeight(2); polyline(pd);
  for (let p of radPts) if (p[2] === D_LIST3[dSel3]) { noStroke(); fill(...[ORNG, HEADC, INK][p[3]]); circle(gX(g, p[0]), gY(g, p[1]), 8); }
}
function keyPressed() {
  if (key === UP_ARROW) { vSel3 = Math.min(V_LIST3.length - 1, vSel3 + 1); restart3(); }
  if (key === DOWN_ARROW) { vSel3 = Math.max(0, vSel3 - 1); restart3(); }
  if (key === RIGHT_ARROW) { dSel3 = Math.min(D_LIST3.length - 1, dSel3 + 1); restart3(); }
  if (key === LEFT_ARROW) { dSel3 = Math.max(0, dSel3 - 1); restart3(); }
  if (key === 'm' || key === 'M') { muSel = (muSel + 1) % MU_LIST.length; restart3(); }
  if (key === ' ') { radPts = []; restart3(); }
  return false;
}

// やってみよう
// 1. δ = 3° のまま ↑ で速さを上げていこう。半径の点は式の線（オレンジ）に乗る？ 運動学の点線とのずれは？
// 2. 速さ 20 m/s で → を押して δ を大きくしていく。どこで前のタイヤが「滑っている！」になる？ そのあと円はどうなる？
// 3. M で雪の道（μ = 0.2）にすると、同じ速さ・同じ δ で何が起きる？ 横の加速度は何 g で止まる？
// 4. 道具の DYN の Cf と Cr を入れかえると K の符号は？（オーバーステア：速いほど小さく回り込む）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (v, dl, mu, T) => { let s = dynNew(0, 0, 0, v), sf = false, sr = false, ok = true; for (let k = 0; k < Math.round(T * 60); k++) { dynStep(DYN, s, dl, mu, DT3); sf = sf || s.satF; sr = sr || s.satR; ok = ok && isFinite(s.x + s.y + s.r + s.vy); } return { s, sf, sr, ok }; };
  let lo = run(2, 0.1, 1, 8).s, kin = 2 * Math.tan(0.1) / WBASE;
  check('遅いとき（2 m/s）、動的なモデルの向きの変わる速さ ≒ 運動学のモデル（差 < 2%）', Math.abs(lo.r - kin) / kin < 0.02);
  let md = run(15, 0.03, 1, 8).s;
  check('15 m/s・δ = 0.03：落ち着いた向きの変わる速さ = 式 v δ / (L + K v²)（差 < 2%）', Math.abs(md.r - steadyYaw(DYN, 15, 0.03)) / steadyYaw(DYN, 15, 0.03) < 0.02);
  check('アンダーステア：K > 0 で、25 m/s の半径 > 運動学の半径 × 1.3', understeerK(DYN) > 0 && 25 / run(25, 0.05, 1, 8).s.r > 1.3 * WBASE / Math.tan(0.05));
  let hard = run(30, 0.2, 0.3, 6), lf = 0.3 * DYN.m * DYN.g * DYN.b / WBASE;
  check('雪の道で急に切る：前のタイヤの力はいつも限界 μ × 荷重 以下', Math.abs(hard.s.Ff) <= lf + 1e-9 && hard.ok);
  let lim = run(20, 0.1, 1, 8);
  check('限界では前のタイヤが先に滑り（後ろは滑らない）、横の加速度は μ g 付近で止まる', lim.sf && !lim.sr && Math.abs(20 * lim.s.r / DYN.g - 1) < 0.05);
  let slow = run(0.01, 0.5, 1, 2);
  check('ほとんど止まっていても（0.01 m/s）数がこわれない', slow.ok);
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
// ---- 運動学の自転車モデル：前の 2 輪を 1 輪、後ろの 2 輪を 1 輪にまとめた車。位置 (x, y) は後ろの車軸のまん中
//   dx/dt = v cos θ、dy/dt = v sin θ、dθ/dt = v tan δ / L（δ = 前輪の角度、L = ホイールベース = 前後の車軸の距離）
const WBASE = 2.7;                      // ★ ホイールベース L（m）
const DMAX = 0.6;                       // ★ 前輪の最大の角度（rad、約 34°）
const DRATE = 1.2;                      // ★ ハンドルを切る速さの上限（rad/s）
const VEH_LEN = 4.5, VEH_WID = 1.8, VEH_REAR = 0.9;   // 車体の長さ・幅・後ろの車軸から後ろの端まで（m）
function vehNew(x, y, th, v, L) { return { x, y, th, v: v || 0, dl: 0, L: L || WBASE, tau: 0, hint: -1 }; }
function bikeDeriv(L, s, dl) { return [s[3] * Math.cos(s[2]), s[3] * Math.sin(s[2]), s[3] * Math.tan(dl) / L]; }
function vehStep(c, dcmd, acc, dt, vmin, vmax) {  // 1 歩：ハンドルの指令 dcmd に、遅れ tau と速さの上限つきで近づけ、RK4 で進める
  let tgt = clampv(dcmd, -DMAX, DMAX), want = c.tau > 0 ? c.dl + (tgt - c.dl) * Math.min(1, dt / c.tau) : tgt;
  c.dl = clampv(c.dl + clampv(want - c.dl, -DRATE * dt, DRATE * dt), -DMAX, DMAX);
  let s = [c.x, c.y, c.th, c.v], add = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h, p[3]];
  let k1 = bikeDeriv(c.L, s, c.dl), k2 = bikeDeriv(c.L, add(s, k1, dt / 2), c.dl), k3 = bikeDeriv(c.L, add(s, k2, dt / 2), c.dl), k4 = bikeDeriv(c.L, add(s, k3, dt), c.dl);
  c.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); c.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  c.th = wrapAng(c.th + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
  c.v = clampv(c.v + (acc || 0) * dt, vmin === undefined ? -5 : vmin, vmax === undefined ? 40 : vmax);
  if (!isFinite(c.x) || !isFinite(c.y)) { c.x = 0; c.y = 0; c.v = 0; }
}
function frontOf(c) { return [c.x + c.L * Math.cos(c.th), c.y + c.L * Math.sin(c.th)]; }   // 前の車軸のまん中
function turnRadius(L, dl) { return Math.abs(dl) < 1e-9 ? Infinity : L / Math.tan(Math.abs(dl)); }  // 後ろの車軸が描く円の半径
function drawVeh(vw, c, col, opt) {     // 上から見た車（ロゴなどは描かない、ただの箱）。opt.ghost なら半透明
  opt = opt || {}; let s = vw.sc, al = opt.ghost ? 110 : 255;
  push(); translate(wX(vw, c.x), wY(vw, c.y)); rotate(-c.th);
  let L = c.L || WBASE, len = Math.max(VEH_LEN, L + 1.6), r0 = -VEH_REAR, w = VEH_WID;
  noStroke(); fill(16, 16, 18, al);                                     // タイヤ
  for (let [px, ang] of [[0, 0], [L, -(c.dl || 0)]]) for (let sy of [-1, 1]) { push(); translate(px * s, sy * w * 0.42 * s); rotate(ang); rect(-0.36 * s, -0.12 * s, 0.72 * s, 0.24 * s, 2); pop(); }
  fill(col[0], col[1], col[2], al); stroke(0, 0, 0, al * 0.6); strokeWeight(1);
  rect(r0 * s, -w / 2 * s, len * s, w * s, 0.35 * s);
  noStroke(); fill(20, 26, 34, al * 0.7); rect((L - 0.2) * s, -w * 0.4 * s, 0.7 * s, w * 0.8 * s, 2);   // 前の窓
  fill(...TAILR, al); rect(r0 * s, -w * 0.45 * s, 0.18 * s, 0.4 * s); rect(r0 * s, w * 0.05 * s, 0.18 * s, 0.4 * s);   // テールランプ
  fill(250, 246, 220, al); rect((r0 + len - 0.16) * s, -w * 0.45 * s, 0.16 * s, 0.36 * s); rect((r0 + len - 0.16) * s, w * 0.09 * s, 0.16 * s, 0.36 * s);
  pop();
}
// ---- 動的な自転車モデル（線形のタイヤ）。速い車では、タイヤが進む向きと向いている向きがずれる（横すべり角 α）
//   前のタイヤの横の力 Fyf = Cf αf、後ろ Fyr = Cr αr（ただし摩擦の限界 μ × 荷重 をこえない = 摩擦円）
//   m (dvy/dt + vx r) = Fyf cos δ + Fyr、Iz dr/dt = a Fyf cos δ − b Fyr（r = 向きの変わる速さ）
const DYN = { m: 1500, Iz: 2250, a: 1.2, b: 1.5, Cf: 80000, Cr: 80000, g: 9.8, gripR: 1.15 };   // ★ 質量・慣性・重心から前後の車軸まで・タイヤの硬さ（N/rad）・後ろのタイヤのつかむ力の倍率
function dynNew(x, y, psi, vx) { return { x, y, psi, vx, vy: 0, r: 0, af: 0, ar: 0, Ff: 0, Fr: 0, satF: false, satR: false }; }
function dynForces(p, s, dl, mu) {      // 横すべり角と横の力（摩擦の限界で切る）
  let vx = Math.max(0.5, s.vx), L = p.a + p.b;
  let af = dl - Math.atan2(s.vy + p.a * s.r, vx), ar = -Math.atan2(s.vy - p.b * s.r, vx);
  let lf = mu * p.m * p.g * p.b / L, lr = (p.gripR || 1) * mu * p.m * p.g * p.a / L, Ff = p.Cf * af, Fr = p.Cr * ar;
  return { af, ar, Ff: clampv(Ff, -lf, lf), Fr: clampv(Fr, -lr, lr), satF: Math.abs(Ff) > lf, satR: Math.abs(Fr) > lr, lf, lr };
}
function dynStep(p, s, dl, mu, dt) {    // 細かい刻み（2 ms）のオイラー法で dt だけ進める
  let n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
  for (let k = 0; k < n; k++) {
    let F = dynForces(p, s, dl, mu), vx = Math.max(0.5, s.vx);
    let dvy = (F.Ff * Math.cos(dl) + F.Fr) / p.m - vx * s.r, dr = (p.a * F.Ff * Math.cos(dl) - p.b * F.Fr) / p.Iz;
    s.x += h * (vx * Math.cos(s.psi) - s.vy * Math.sin(s.psi)); s.y += h * (vx * Math.sin(s.psi) + s.vy * Math.cos(s.psi)); s.psi = wrapAng(s.psi + h * s.r);
    s.vy = clampv(s.vy + h * dvy, -30, 30); s.r = clampv(s.r + h * dr, -4, 4);
    s.af = F.af; s.ar = F.ar; s.Ff = F.Ff; s.Fr = F.Fr; s.satF = F.satF; s.satR = F.satR;
  }
  if (!isFinite(s.x + s.y + s.vy + s.r)) { s.vy = 0; s.r = 0; s.x = 0; s.y = 0; }
}
function understeerK(p) { return p.m / (p.a + p.b) * (p.b / p.Cf - p.a / p.Cr); }   // アンダーステアの係数（rad / (m/s²)）
function steadyYaw(p, v, dl) { return v * dl / (p.a + p.b + understeerK(p) * v * v); }   // 小さい角度での、落ち着いたときの向きの変わる速さ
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
