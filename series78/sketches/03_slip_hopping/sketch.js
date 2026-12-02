// ============================================
// 03 ばねで跳ねる ─ ばね付きの 1 本脚（SLIP：Spring-Loaded Inverted Pendulum）。体 = 質量 m の点、脚 = 質量のないばね
// 空中：放物線（式で解ける）。脚の先が地面に着いたら「立脚」：ばねの力 k(L0 − l) で押し返される（ルンゲ–クッタで解く）。脚が元の長さに戻ったら離れる
// 着地のときの脚の角度だけを決めると、次のてっぺんの高さと速さが決まる。何回も跳ね続けられる角度は、せまい範囲にだけある
// ↑↓ 着地の脚の角度 / ← → ばねの硬さ / スペース 止める / R はじめから
// 脚の長さを変えるしくみ（リンク機構）はシリーズ 45 へ
// ============================================

const SL_M = 80, SL_L0 = 1.0, SL_DT = 0.002;    // ★ 体の質量（kg）、脚の自然な長さ（m）、ルンゲ–クッタの刻み（秒）
const APEX0 = [0, 1.0, 5.0];                    // ★ はじめのてっぺん：x, 高さ y（m）, 前への速さ（m/s）
let tdDeg = 22.5, kSpring = 20000, hop, running = true, trail = [], apexList = [], scan = [], scanI = 0, msg03 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { hop = hopNew(tdDeg, kSpring); trail = []; apexList = [APEX0[1]]; msg03 = ''; scan = []; scanI = 0; }
function hopNew(deg, k) { return { s: [APEX0[0], APEX0[1], APEX0[2], 0], stance: false, xf: 0, th: (deg * Math.PI) / 180, k, n: 0, dead: '' }; }
function stanceDeriv(h) {                 // 立脚の運動方程式：m a = k (L0 − l) r/l − m g
  return (s) => { let rx = s[0] - h.xf, ry = s[1], l = Math.hypot(rx, ry) || 1e-9, f = (h.k * (SL_L0 - l)) / (SL_M * l); return [s[2], s[3], f * rx, f * ry - GRAV]; };
}
function energyOf(h, s) {                 // 力学的エネルギー（立脚のときはばねのエネルギーも）
  let e = 0.5 * SL_M * (s[2] * s[2] + s[3] * s[3]) + SL_M * GRAV * s[1];
  if (h.stance) { let l = Math.hypot(s[0] - h.xf, s[1]); e += 0.5 * h.k * (SL_L0 - l) * (SL_L0 - l); }
  return e;
}
// ★ 時間 dt だけ進める。空中は式で、着地の瞬間も 2 次方程式で求める。立脚はルンゲ–クッタで、離れる瞬間は二分法で
function hopAdvance(h, dt) {
  let left = dt, guard = 0, ev = '';
  while (left > 1e-12 && guard++ < 2000 && !h.dead) {
    let s = h.s;
    if (!h.stance) {
      let yT = SL_L0 * Math.cos(h.th), D = s[3] * s[3] + 2 * GRAV * (s[1] - yT);
      let tHit = D >= 0 ? (s[3] + Math.sqrt(D)) / GRAV : -1;                          // 下りながら y = L0 cos θ になる時刻（2 次方程式）
      if (tHit < 0) { h.dead = 'てっぺんが低すぎて、脚を出せない'; break; }
      let tA = s[3] > 0 ? s[3] / GRAV : -1, h2 = Math.min(left, tHit);
      if (tA > 0 && tA <= h2) { h.s = flight(s, tA); left -= tA; ev = 'apex'; if (h === hop) { apexList.push(h.s[1]); if (apexList.length > 40) apexList.shift(); } continue; }
      h.s = flight(s, h2); left -= h2;
      if (h2 === tHit) { h.stance = true; h.xf = h.s[0] + SL_L0 * Math.sin(h.th); h.td = h.s.slice(); h.n++; ev = 'touch'; }
    } else {
      let hh = Math.min(SL_DT, left), n = rk4(stanceDeriv(h), s, hh), ln = Math.hypot(n[0] - h.xf, n[1]);
      if (ln >= SL_L0 && n[2] * (n[0] - h.xf) + n[3] * n[1] > 0) {         // 脚が伸びきった → 離れる瞬間を二分法で
        let lo = 0, hi = hh;
        for (let k = 0; k < 50; k++) { let m = (lo + hi) / 2, q = rk4(stanceDeriv(h), s, m); if (Math.hypot(q[0] - h.xf, q[1]) >= SL_L0) hi = m; else lo = m; }
        h.s = rk4(stanceDeriv(h), s, hi); left -= hi; h.stance = false; ev = 'lift';
      } else { h.s = n; left -= hh; }
    }
    if (h.s[1] <= 0.05) h.dead = '体が地面に着いた（倒れた）';
    else if (h.s[2] < 0) h.dead = '後ろへはね返された';
    else if (h.s[1] > 5) h.dead = '高く飛びすぎた';
  }
  return ev;
}
function flight(s, t) { return [s[0] + s[2] * t, s[1] + s[3] * t - (GRAV * t * t) / 2, s[2], s[3] - GRAV * t]; }
function hopsUntilFail(deg, k, maxN) {    // その角度で何回跳ね続けられるか（最大 maxN 回）
  let h = hopNew(deg, k);
  for (let i = 0; i < 400000 && h.n < maxN && !h.dead; i++) hopAdvance(h, 0.02);
  return h.dead ? h.n - 1 : h.n;
}

function draw() {
  gymFloor();
  hudTitle('ばねで跳ねる：SLIP（ばね付きの 1 本脚）。着地の脚の角度で、次のてっぺんが決まる', '↑↓ 着地の脚の角度　← → ばねの硬さ　スペース 止める　R はじめから　（リンク機構はシリーズ 45）');
  if (running && !hop.dead) { hopAdvance(hop, 1 / 60); trail.push([hop.s[0], hop.s[1]]); if (trail.length > 400) trail.shift(); }
  if (hop.dead && !msg03) msg03 = hop.dead;
  for (let k = 0; k < 2 && scanI < 41; k++, scanI++) { let deg = 14 + scanI * 0.5; scan.push([deg, hopsUntilFail(deg, kSpring, 20)]); }   // 角度ごとの調べ（1 コマに 2 つずつ）
  // ---- 横から見た図（1 m = 170 画素、カメラが体を追う）
  let sc = 170, gy = 430, cx = hop.s[0], X = (x) => 380 + (x - cx) * sc, Y = (y) => gy - y * sc;
  stroke(...INK); strokeWeight(2); line(0, gy, 1280, gy);
  for (let m = Math.floor(cx - 3); m < cx + 6; m++) { stroke(...LINEC); line(X(m), gy, X(m), gy + 8); }
  stroke(...CBLUE, 120); strokeWeight(2); polyline(trail.map((p) => [X(p[0]), Y(p[1])]));
  let s = hop.s, fx = hop.stance ? hop.xf : s[0] + SL_L0 * Math.sin(hop.th), fy = hop.stance ? 0 : s[1] - SL_L0 * Math.cos(hop.th);
  let l = Math.hypot(fx - s[0], fy - s[1]) || 1e-9, ux = (fx - s[0]) / l, uy = (fy - s[1]) / l, pts = [];
  for (let i = 0; i <= 16; i++) { let t = i / 16, w = i === 0 || i === 16 ? 0 : (i % 2 ? 0.05 : -0.05); pts.push([X(s[0] + ux * l * t - uy * w), Y(s[1] + uy * l * t + ux * w)]); }
  stroke(...(hop.stance ? LRED : INK)); strokeWeight(3); polyline(pts);
  noStroke(); fill(...INK); circle(X(s[0]), Y(s[1]), 34);
  if (!hop.stance) { stroke(...LRED); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(X(s[0]), Y(s[1]), X(s[0]), gy); drawingContext.setLineDash([]); note(tdDeg + '°', X(s[0]) - 44, Y(s[1]) + 60, LRED, 14); }
  if (msg03) { noStroke(); fill(...LRED); textSize(20); textAlign(CENTER, BASELINE); text(msg03 + '（R でもう一度）', 640, 140); }
  // ---- 数字
  panelBox(860, 100, 380, 130);
  note('着地の脚の角度 θ = ' + tdDeg + '°（鉛直から）', 876, 128, LRED, 15);
  note('ばねの硬さ k = ' + kSpring + ' N/m　体 ' + SL_M + ' kg', 876, 152, INK, 14);
  note('跳ねた回数 ' + hop.n + '　前への速さ ' + fmtN(s[2], 2) + ' m/s', 876, 176, INK, 14);
  note('エネルギー ' + fmtN(energyOf(hop, s), 1) + ' J（ばねは損をしないので一定）', 876, 200, CBLUE, 13);
  note(hop.stance ? '立脚：ばねが縮んで伸びる' : '空中：放物線', 876, 220, DIMC, 13);
  // ---- グラフ：てっぺんの高さ、角度ごとの跳ね続けた回数
  let g1 = { x: 70, y: 510, w: 480, h: 190, x0: 0, x1: 40, y0: 0, y1: 2 };
  plotAxes(g1, '跳ねた回数（最近 40 回）', 'てっぺんの高さ（m）', [], [0, 0.5, 1, 1.5, 2]);
  for (let i = 0; i < apexList.length; i++) { noStroke(); fill(...CBLUE); circle(gX(g1, i), gY(g1, apexList[i]), 7); }
  let g2 = { x: 650, y: 510, w: 580, h: 190, x0: 13.5, x1: 34.5, y0: 0, y1: 20 };
  plotAxes(g2, '着地の脚の角度（度）', '同じてっぺんから始めて、跳ね続けた回数（最大 20）', [14, 18, 22, 26, 30, 34], [0, 10, 20]);
  for (let [d, n] of scan) { noStroke(); fill(...(n >= 20 ? CGREEN : CORNG)); rect(gX(g2, d) - 5, gY(g2, n), 10, gY(g2, 0) - gY(g2, n)); }
  stroke(...LRED); strokeWeight(2); line(gX(g2, tdDeg), g2.y, gX(g2, tdDeg), g2.y + g2.h);
  note('緑 = 20 回跳ね続けた角度（てっぺんの高さと速さが、毎回ほぼ同じに戻る）', 650, 740, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { tdDeg = Math.min(34, tdDeg + 0.5); restart(); }
  if (key === DOWN_ARROW) { tdDeg = Math.max(14, tdDeg - 0.5); restart(); }
  if (key === RIGHT_ARROW) { kSpring = Math.min(40000, kSpring + 2000); restart(); }
  if (key === LEFT_ARROW) { kSpring = Math.max(10000, kSpring - 2000); restart(); }
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 角度を大きくする（脚を前に出す）と、速さは減る？ 増える？ 小さくすると？
// 2. 緑の範囲の中でも、てっぺんの高さは毎回少しずつ変わる。ある高さに落ち着いていく？
// 3. ← → でばねを硬くすると、緑の範囲はどこへ動く？ 広くなる？
// 4. 人が走るとき、着地の脚の角度を毎回少しずつ変えている。前の速さで角度を決める決まりを作ってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let h = hopNew(24, 20000), e0 = energyOf(h, h.s), maxDrift = 0, phases = new Set(), t = 0;
  while (t < 1.2 && !h.dead) { hopAdvance(h, 0.01); t += 0.01; phases.add(h.stance ? 's' : 'f'); maxDrift = Math.max(maxDrift, Math.abs(energyOf(h, h.s) - e0)); }
  check('立脚（ばね）と空中の両方を通って、エネルギーが保存される（ずれ < 1e-6 × E）', phases.size === 2 && maxDrift < 1e-6 * e0);
  let f = flight([0, 1, 5, 2], 0.3);
  check('空中は放物線：前への速さは一定、高さは y0 + vy t − g t²/2（ぴったり）', f[2] === 5 && near(f[1], 1 + 0.6 - (GRAV * 0.09) / 2, 1e-12));
  let g = hopNew(24, 20000); while (!g.stance) hopAdvance(g, 0.01);
  check('着地の瞬間、脚の長さ = 自然な長さ、角度 = 決めた角度（誤差 < 1e-9）', near(Math.hypot(g.td[0] - g.xf, g.td[1]), SL_L0, 1e-9) && near(Math.atan2(g.xf - g.td[0], g.td[1]), (24 * Math.PI) / 180, 1e-9));
  let ss = [0.1, 0.9, 5, -1], hh = { xf: 0.4, k: 20000 }, num = (energyOf({ stance: true, xf: 0.4, k: 20000 }, rk4(stanceDeriv(hh), ss, 1e-4)) - energyOf({ stance: true, xf: 0.4, k: 20000 }, ss));
  check('立脚の 1 刻み（1e-4 秒）でもエネルギーが変わらない（誤差 < 1e-7 J）', Math.abs(num) < 1e-7);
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
// ---- 4 次のルンゲ–クッタ法：s' = f(s) を dt だけ進める（s は数の配列）
function rk4(f, s, dt) {
  let n = s.length, add = (a, b, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = a[i] + h * b[i]; return o; };
  let k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  let o = new Array(n); for (let i = 0; i < n; i++) o[i] = s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
}
// ---- 線形倒立振子モデル（LIPM）：重心の高さ z を一定に保つと、足 p のまわりで x'' = (g / z)(x − p)。解は cosh と sinh で書ける
const GRAV = 9.81;                      // 重力（m/s²）
const COM_Z = 0.8;                      // ★ 重心の高さ（m）
function tcOf(z) { return Math.sqrt(z / GRAV); }   // 時定数 Tc = √(z/g)（倒れる速さの目安）
function lipmAt(x0, v0, p, t, tc) {     // 式の答え：x(t) = p + (x0 − p) cosh(t/Tc) + Tc v0 sinh(t/Tc)
  let c = Math.cosh(t / tc), s = Math.sinh(t / tc);
  return [p + (x0 - p) * c + tc * v0 * s, ((x0 - p) / tc) * s + v0 * c];
}
function lipmRK4(x0, v0, p, t, tc, n) { // 同じものを数値で（ルンゲ–クッタで n 歩）
  let s = [x0, v0], f = (q) => [q[1], (q[0] - p) / (tc * tc)];
  for (let i = 0; i < n; i++) s = rk4(f, s, t / n);
  return s;
}
function captureOf(x, v, tc) { return x + v * tc; }   // キャプチャポイント ξ = x + Tc·v（ここに足を置けば止まれる）
function orbitE(x, v, p, tc) { return 0.5 * v * v - (0.5 * (x - p) * (x - p)) / (tc * tc); }   // 軌道エネルギー（片足の間は一定）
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
