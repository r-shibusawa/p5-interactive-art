// ============================================
// 05 試行錯誤で歩きを覚える ─ 2D の簡単な脚ロボット（胴体と、伸び縮みする前後 2 本の脚。おもちゃ版）の方策を進化戦略で学ぶ
// 方策 = 線形：[sin ωt, cos ωt, 胴の傾き, 傾きの速さ, 前への速さ, 1] × 重み（6 × 4 = 24 個）→ 2 本の脚の角度と長さの目標
// 報酬 = 速さ × w速 − エネルギー × wエ − 倒れた × w倒。重みを変えると、覚える歩き方が変わる（4 秒の試行を 32 回 = 1 世代）
// 1 速さ 2 エネルギー 3 倒れない（どの重みを変えるか）/ ↑↓ その重み / T 学習をやり直す / スペース 止める
// 強化学習（方策勾配など）はシリーズ 63、並列の試行と進化戦略の基本はシリーズ 73 の 09・10
// ============================================

const ROLL_PER_FRAME = 8;                 // ★ 1 フレームに試す回数（多いほど速く学ぶが、重くなる）
let rw = [1, 0, 2], sel05 = 0, trn = null, paused = false, demo = null, demoW = null, demoX0 = 0, camX05 = 0, lastDemo = null;
const TERM_NAMES = ['速さ（m/s）', 'エネルギー（モータの動きの二乗）', '倒れた（1 回 = 1）'];
const TERM_STEP = [0.25, 1, 0.5], TERM_MAX = [3, 10, 5];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { trn = trainerNew(5, rw, false); newDemo(); lastDemo = null; }
function newDemo() { demoW = trn.w.slice(); demo = wkNew(FLAT_GND); demo.gen = trn.gen; camX05 = 0; }

function draw() {
  gymFloor();
  hudTitle('試行錯誤で歩きを覚える：進化戦略で、脚ロボットの方策を学ぶ（おもちゃ版）', '1 速さ　2 エネルギー　3 倒れない（どの重みを変えるか）　↑↓ その重み　T 学習をやり直す　スペース 止める　（強化学習はシリーズ 63、進化戦略の基本はシリーズ 73）');
  if (!paused && trn.gen < 400) trainerTick(trn, ROLL_PER_FRAME);
  // ---- 今の方策を動かして見せる（4 秒ごとに、いちばん新しい重みに入れかえる）
  for (let k = 0; k < 3 && !demo.fell && demo.t < ES_T; k++) wkStep(demo, demoW, FLAT_GND);
  if (demo.t >= ES_T || demo.fell) { if (!demo.done) { demo.done = frameCount; lastDemo = { dist: demo.x, fell: demo.fell, eff: demo.effort / Math.max(1, Math.round(demo.t / WK_DT)), gen: demo.gen }; } if (frameCount - demo.done > 40) newDemo(); }
  camX05 += (demo.x - camX05) * 0.08;
  panelBox(30, 100, 760, 330);
  drawWalker(demo, FLAT_GND, 230, 360, 230, camX05);
  for (let m = Math.ceil(camX05 - 1); m < camX05 + 3; m++) { let x = 230 + (m - camX05) * 230; if (x > 40 && x < 780) note(m + ' m', x - 8, 384, DIMC, 12); }
  note('いまの方策（' + demo.gen + ' 世代目の重み）を 4 秒間動かす　赤い脚 = 地面に着いている', 46, 124, INK, 14);
  if (demo.fell) note('倒れた', 360, 200, LRED, 20);
  // ---- 報酬の重み
  panelBox(810, 100, 440, 220);
  note('報酬 = 速さ × w1 − エネルギー × w2 − 倒れた × w3', 826, 128, INK, 15);
  for (let i = 0; i < 3; i++) {
    let y = 160 + i * 34; if (i === sel05) { noStroke(); fill(...CBLUE, 40); rect(820, y - 20, 420, 28, 4); }
    note((i + 1) + '  w' + (i + 1) + ' = ' + fmtN(rw[i], 2) + '　' + TERM_NAMES[i], 830, y, i === sel05 ? CBLUE : INK, 15);
  }
  if (lastDemo) {
    note('前の 4 秒：進んだ ' + fmtN(lastDemo.dist, 2) + ' m　エネルギー ' + fmtN(lastDemo.eff, 3) + (lastDemo.fell ? '　倒れた' : '　倒れない'), 826, 278, CORNG, 14);
    note('（' + lastDemo.gen + ' 世代目の重み）', 826, 300, DIMC, 12);
  }
  // ---- 学習曲線
  let hi = Math.max(1, ...trn.hist), lo = Math.min(-2, ...trn.hist);
  let g = { x: 70, y: 490, w: 640, h: 220, x0: 0, x1: Math.max(40, trn.hist.length), y0: lo, y1: hi };
  plotAxes(g, '世代（1 世代 = 4 秒の試行 32 回）', '32 回の試行の報酬の平均', [0, g.x1], [lo, 0, hi].map((v) => +v.toFixed(1)));
  drawCurve(g, trn.hist, CBLUE, 2);
  note(paused ? '止めています（スペースで再開）' : trn.gen >= 400 ? '400 世代で終わり（T でやり直し）' : '学習中…', 70, 750, paused ? LRED : DIMC, 13);
  // ---- 重み（24 個）の色
  let hx = 840, hy = 400, cs = 46, ins = ['sin', 'cos', '傾き', '傾速', '速さ', '1'], outs = ['前の角', '前の長', '後の角', '後の長'];
  note('方策の重み（青 = +、赤 = −）', hx, hy - 14, INK, 14);
  for (let o = 0; o < NOUT; o++) {
    note(outs[o], hx - 4, hy + 28 + o * cs + 12, DIMC, 12);
    for (let i = 0; i < NIN; i++) {
      let v = clampv(trn.w[o * NIN + i] / 2, -1, 1), c = v >= 0 ? [250 - 222 * v, 240 - 156 * v, 220 - 50 * v] : [250 + 52 * v, 240 + 198 * v, 220 + 182 * v];
      stroke(...LINEC); fill(...c); rect(hx + 50 + i * cs, hy + 10 + o * cs, cs - 4, cs - 4, 3);
    }
  }
  for (let i = 0; i < NIN; i++) note(ins[i], hx + 54 + i * cs, hy + 10 + NOUT * cs + 14, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') sel05 = +key - 1;
  if (key === UP_ARROW) { rw[sel05] = Math.min(TERM_MAX[sel05], rw[sel05] + TERM_STEP[sel05]); trn.wts = rw.slice(); }
  if (key === DOWN_ARROW) { rw[sel05] = Math.max(0, rw[sel05] - TERM_STEP[sel05]); trn.wts = rw.slice(); }
  if (key === 't' || key === 'T') restart();
  if (key === ' ') paused = !paused;
  return false;
}

// やってみよう
// 1. 2 を選んで w2（エネルギー）を 6 くらいに上げ、T でやり直す。歩き方はどう変わる？ 進む距離は？
// 2. w3（倒れない）を 0 にすると？ 速さだけを求めると、どんな「ずるい」動きを覚える？
// 3. 学習の途中で重みを変えると、覚えている歩き方から少しずつ変わっていく。最初からやり直すのとどちらが速い？
// 4. ★ ES_SIGMA（雑音の大きさ）を 0.1 や 1 にすると、学習曲線はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = [1, 2], eps = [[1, 0], [-1, 0], [0, 1], [0, -1]], F = [0.5, -0.5, 0.25, -0.25], u = esUpdate(w, eps, F, 0.2, 0.5);
  check('進化戦略の 1 歩 = 手計算：w + α/(nσ) Σ F_i ε_i = (1 + 0.1 × 1, 2 + 0.1 × 0.5)', near(u[0], 1.1, 1e-12) && near(u[1], 2.05, 1e-12));
  seedRng(7); let q = [3, -2, 1], loss = (v) => sumOf(v.map((x, j) => (x - q[j]) ** 2)), wq = [0, 0, 0], l0 = loss(wq);
  for (let g = 0; g < 30; g++) { let E = [], R = []; for (let p = 0; p < 8; p++) { let e = [randn(), randn(), randn()]; E.push(e, e.map((v) => -v)); } for (let e of E) R.push(-loss(wq.map((x, j) => x + 0.3 * e[j]))); wq = esUpdate(wq, E, centeredRanks(R), 0.3, 0.3); }
  check('2 次関数の山登り：30 世代で損失 |w − c|² が最初の半分より小さくなる（' + fmtN(l0, 1) + ' → ' + fmtN(loss(wq), 2) + '）', loss(wq) < 0.5 * l0);
  let s = wkNew(FLAT_GND), w0 = new Array(NWT).fill(0); for (let k = 0; k < 400; k++) wkStep(s, w0, FLAT_GND);
  check('重み 0（脚を動かさない）なら、2 秒後に前後に動かず倒れない（左右対称）', !s.fell && Math.abs(s.x) < 1e-9 && Math.abs(s.ph) < 1e-9);
  check('そのとき胴の高さ = 脚の長さ − 地面の縮み mg/(2k)（つり合いの式、誤差 < 1e-4 m）', near(s.y, LEG0 - (WK_M * GRAV) / (2 * KGND), 1e-4));
  let r = wkRollout(w0, FLAT_GND, 1, [1, 3, 2]);
  check('報酬 = 速さ × w1 − エネルギー × w2 − 倒れた × w3（動かないとき、どの項も 0）', near(r.R, 0, 1e-8) && near(r.effort, 0, 1e-12));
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
// ---- 2D の簡単な脚ロボット（おもちゃ）：胴体（剛体）と、前後 2 本の伸び縮みする脚（質量なし）。地面はばねとダンパと摩擦
// 方策 = 線形：入力 [sin ωt, cos ωt, 胴の傾き, 傾きの速さ, 前への速さ, 1] → 4 つの出力（2 本の脚の角度と長さの目標）
const WK_DT = 0.005, WK_M = 8, WK_I = 0.25, HIP_X = 0.22, LEG0 = 0.34;   // ★ 時間の刻み、胴の質量・慣性、腰の位置、脚の長さ
const KGND = 6000, CGND = 120, CTAN = 400;                               // 地面のばね・ダンパ・横すべりの抵抗
const NIN = 6, NOUT = 4, NWT = NIN * NOUT, WK_OMEGA = 2 * Math.PI * 1.6;  // 方策の入力・出力の数、重みの数、リズムの速さ
const FLAT_GND = { mu: 0.8, slope: 0, steps: null, name: '平ら' };
function groundAt(tr, x) { let h = Math.tan(tr.slope) * x; if (tr.steps) for (let s of tr.steps) if (x > s[0]) h += s[1]; return h; }
function wkNew(tr) { return { x: 0, y: groundAt(tr, 0) + LEG0 * 0.98, ph: 0, vx: 0, vy: 0, om: 0, q: [0, 0], l: [LEG0, LEG0], t: 0, fell: false, effort: 0, ft: [[0, 0], [0, 0]], touch: [false, false] }; }
const wkOut = [0, 0, 0, 0], wkIn = [0, 0, 0, 0, 0, 0];
function wkStep(s, w, tr) {             // 1 刻み進める（方策 w、地面 tr）
  wkIn[0] = Math.sin(WK_OMEGA * s.t); wkIn[1] = Math.cos(WK_OMEGA * s.t); wkIn[2] = s.ph; wkIn[3] = s.om * 0.2; wkIn[4] = s.vx * 0.5; wkIn[5] = 1;
  for (let o = 0; o < NOUT; o++) { let z = 0; for (let i = 0; i < NIN; i++) z += w[o * NIN + i] * wkIn[i]; wkOut[o] = Math.tanh(clampv(z, -20, 20)); }
  let fx = 0, fy = -WK_M * GRAV, tq = 0, c = Math.cos(s.ph), sn = Math.sin(s.ph);
  for (let k = 0; k < 2; k++) {
    let qt = 0.6 * wkOut[2 * k], lt = LEG0 + 0.08 * wkOut[2 * k + 1];                     // 目標（角度 ±0.6 rad、長さ ±8 cm）
    let dq = clampv(qt - s.q[k], -6 * WK_DT, 6 * WK_DT), dl = clampv(lt - s.l[k], -WK_DT, WK_DT);   // モータの速さの上限
    s.q[k] += dq; s.l[k] += dl; s.effort += (dq * dq + 4 * dl * dl) / WK_DT;
    let hx = k === 0 ? HIP_X : -HIP_X, rx = hx * c, ry = hx * sn, a = s.ph + s.q[k];
    let px = s.x + rx + s.l[k] * Math.sin(a), py = s.y + ry - s.l[k] * Math.cos(a);
    let vfx = s.vx - s.om * (ry - s.l[k] * Math.cos(a)) + (dq / WK_DT) * s.l[k] * Math.cos(a) + (dl / WK_DT) * Math.sin(a);
    let vfy = s.vy + s.om * (rx + s.l[k] * Math.sin(a)) + (dq / WK_DT) * s.l[k] * Math.sin(a) - (dl / WK_DT) * Math.cos(a);
    let pen = groundAt(tr, px) - py; s.ft[k] = [px, py]; s.touch[k] = pen > 0;
    if (pen > 0) {
      let nx = -Math.sin(tr.slope), ny = Math.cos(tr.slope), tx = ny, ty = -nx, vn = vfx * nx + vfy * ny, vt = vfx * tx + vfy * ty;
      let Fn = Math.max(0, KGND * Math.min(pen, 0.1) - CGND * vn), Ft = clampv(-CTAN * vt, -tr.mu * Fn, tr.mu * Fn);
      let Fx = Fn * nx + Ft * tx, Fy = Fn * ny + Ft * ty;
      fx += Fx; fy += Fy; tq += (px - s.x) * Fy - (py - s.y) * Fx;
    }
  }
  s.vx = clampv(s.vx + (fx / WK_M) * WK_DT, -10, 10); s.vy = clampv(s.vy + (fy / WK_M) * WK_DT, -10, 10); s.om = clampv(s.om + (tq / WK_I) * WK_DT, -30, 30);
  s.x += s.vx * WK_DT; s.y += s.vy * WK_DT; s.ph += s.om * WK_DT; s.t += WK_DT;
  if (Math.abs(s.ph) > 0.6 || s.y - groundAt(tr, s.x) < 0.12) s.fell = true;              // 胴が 34° 以上かたむく・胴が地面に近い = 倒れた
}
function wkRollout(w, tr, T, wts) {     // T 秒ためす。報酬 = 速さ × w0 − エネルギー × w1 − 倒れた × w2
  let s = wkNew(tr), n = Math.round(T / WK_DT);
  for (let i = 0; i < n && !s.fell; i++) wkStep(s, w, tr);
  return { R: (wts[0] * s.x) / T - (wts[1] * s.effort) / n - wts[2] * (s.fell ? 1 : 0), dist: s.x, fell: s.fell, effort: s.effort / n };
}
function drawWalker(s, tr, ox, oy, sc, x0, col) {   // 画面の (ox, oy) が世界の (x0, 0)。sc = 1 m の画素数
  let X = (x) => ox + (x - x0) * sc, Y = (y) => oy - y * sc, c = Math.cos(s.ph), sn = Math.sin(s.ph);
  stroke(...DIMC); strokeWeight(2); let pts = [];
  for (let x = x0 - 0.85; x <= x0 + 2.4; x += 0.02) pts.push([X(x), Y(groundAt(tr, x))]);
  polyline(pts);
  for (let k = 0; k < 2; k++) {
    let hx = k === 0 ? HIP_X : -HIP_X;
    stroke(...(s.touch[k] ? LRED : INK)); strokeWeight(5); line(X(s.x + hx * c), Y(s.y + hx * sn), X(s.ft[k][0]), Y(s.ft[k][1]));
    noStroke(); fill(...(s.touch[k] ? LRED : INK)); circle(X(s.ft[k][0]), Y(s.ft[k][1]), 9);
  }
  stroke(...INK); strokeWeight(2); fill(...(col || CBLUE));
  beginShape(); for (let [u, v] of [[-0.27, -0.05], [0.27, -0.05], [0.27, 0.07], [-0.27, 0.07]]) vertex(X(s.x + u * c - v * sn), Y(s.y + u * sn + v * c)); endShape(CLOSE);
}
// ---- 進化戦略（ES）：重み w に ±σε を足した組を試し、点数の順位で重みづけて ε を平均 → w を動かす（勾配の式はいらない）
function centeredRanks(F) {              // 点数を順位に：いちばん悪い = −0.5、いちばん良い = +0.5
  let idx = F.map((v, i) => i).sort((a, b) => F[a] - F[b] || a - b), r = new Array(F.length);
  idx.forEach((i, k) => { r[i] = F.length > 1 ? k / (F.length - 1) - 0.5 : 0; });
  return r;
}
function esUpdate(w, eps, F, alpha, sigma) { // w + α/(nσ) Σ F_i ε_i
  let n = eps.length;
  return w.map((wj, j) => { let s = 0; for (let i = 0; i < n; i++) s += F[i] * eps[i][j]; return clampv(wj + (alpha / (n * sigma)) * s, -20, 20); });
}
// ---- 歩き方の方策を進化戦略で学ぶ係（1 フレームに数回ずつ試すので、画面は止まらない）。乱数は係ごとに別の列を使う
const ES_PAIRS = 16, ES_SIGMA = 0.3, ES_ALPHA = 0.08, ES_T = 4;   // ★ ±ε の組の数（試行は 2 倍）、雑音の大きさ、歩幅、1 回の試行の秒数
function makeTerrain(kind, u) {         // 地面の種類：0 平ら、1 段差、2 上り坂、3 下り坂、4 すべる床。u = 0〜1 のきびしさ
  if (kind === 1) { let st = []; for (let x = 0.4; x < 9; x += 0.4 + rnd() * 0.4) st.push([x, (rnd() * 2 - 1) * 0.14 * u]); return { mu: 0.8, slope: 0, steps: st, name: '段差' }; }
  if (kind === 2) return { mu: 0.8, slope: 0.4 * u, steps: null, name: '上り坂' };
  if (kind === 3) return { mu: 0.8, slope: -0.4 * u, steps: null, name: '下り坂' };
  if (kind === 4) return { mu: 0.8 - 0.75 * u, slope: 0, steps: null, name: 'すべる床' };
  return FLAT_GND;
}
function trainerNew(seed, wts, mixed) { return { w: new Array(NWT).fill(0), gen: 0, rs: seed >>> 0 || 1, wts: wts.slice(), mixed, eps: null, terr: null, F: [], hist: [] }; }
function trainerTick(tr, nRoll) {       // nRoll 回だけ試す。1 世代ぶん試し終わったら重みを更新
  if (!tr.eps) {
    let keep = rngState; rngState = tr.rs; tr.eps = []; tr.terr = [];
    for (let p = 0; p < ES_PAIRS; p++) {
      let e = []; for (let j = 0; j < NWT; j++) e.push(randn());
      tr.eps.push(e, e.map((v) => -v));
      let t = tr.mixed ? makeTerrain(rndInt(5), rnd()) : FLAT_GND; tr.terr.push(t, t);   // ペアの 2 つは同じ地面
    }
    tr.rs = rngState; rngState = keep; tr.F = [];
  }
  for (let k = 0; k < nRoll && tr.F.length < tr.eps.length; k++) {
    let i = tr.F.length, wi = tr.w.map((v, j) => v + ES_SIGMA * tr.eps[i][j]);
    tr.F.push(wkRollout(wi, tr.terr[i], ES_T, tr.wts).R);
  }
  if (tr.F.length === tr.eps.length) {
    tr.w = esUpdate(tr.w, tr.eps, centeredRanks(tr.F), ES_ALPHA, ES_SIGMA); tr.gen++;
    tr.hist.push(meanOf(tr.F)); if (tr.hist.length > 300) tr.hist.shift(); tr.eps = null;
  }
}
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
