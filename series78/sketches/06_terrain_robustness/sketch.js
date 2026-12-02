// ============================================
// 06 でこぼこ道 ─ 05 と同じ脚ロボットの方策を 2 つ、同時に進化戦略で学ぶ（おもちゃ版）
// A：平らな床だけで学ぶ　B：段差・上り坂・下り坂・すべる床・平らをまぜて学ぶ（地面のランダム化）
// 20 世代ごとに、学習に使っていない 10 通りの地面で 6 秒ずつためし、1.5 m 以上進んで倒れなかった割合を表に
// 1〜5 見せる地面（平ら・段差・上り坂・下り坂・すべる床）/ T 学習をやり直す / スペース 止める
// ============================================

const GEN_MAX = 120, EVAL_EVERY = 20, N_EVAL = 10, ROLL06 = 6;   // ★ 学ぶ世代の数、表を作る間隔、ためす地面の数、1 フレームに試す回数（1 つの方策あたり）
const TERR_NAMES = ['平ら', '段差', '上り坂', '下り坂', 'すべる床'];
let trA, trB, evalQ = [], table06, tableGen, view06 = 1, paused06 = false, shows = [], showT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() {
  trA = trainerNew(5, [1, 0, 2], false); trB = trainerNew(5, [1, 0, 2], true);
  evalQ = []; table06 = [[], []]; tableGen = [0, 0]; newShows();
}
function evalTerrain(kind, s) { let keep = rngState; seedRng(1000 + 37 * kind + s); let t = makeTerrain(kind, 0.3 + 0.7 * rnd()); rngState = keep; return t; }   // 表のための地面（いつも同じ）
function queueEval(r, w, gen) { for (let kind = 0; kind < 5; kind++) for (let s = 0; s < N_EVAL; s++) evalQ.push({ r, w: w.slice(), gen, kind, s }); }
function runEval(n) {
  for (let k = 0; k < n && evalQ.length; k++) {
    let j = evalQ.shift(), out = wkRollout(j.w, evalTerrain(j.kind, j.s), 6, [1, 0, 0]);
    if (j.s === 0 && j.kind === 0) { table06[j.r] = [0, 0, 0, 0, 0].map(() => ({ ok: 0, n: 0 })); tableGen[j.r] = j.gen; }
    let c = table06[j.r][j.kind]; c.n++; if (!out.fell && out.dist > 1.5) c.ok++;
  }
}
function newShows() { let t = evalTerrain(view06 - 1, 0); shows = [trA, trB].map((tr) => ({ s: wkNew(t), w: tr.w.slice(), t })); showT = 0; }

function draw() {
  gymFloor();
  hudTitle('でこぼこ道：平らな床だけで学んだ方策と、いろいろな地面で学んだ方策をくらべる（おもちゃ版）', '1〜5 見せる地面（平ら・段差・上り坂・下り坂・すべる床）　T 学習をやり直す　スペース 止める');
  if (!paused06) {
    for (let [r, tr] of [[0, trA], [1, trB]]) if (tr.gen < GEN_MAX) { let g0 = tr.gen; trainerTick(tr, ROLL06); if (tr.gen > g0 && tr.gen % EVAL_EVERY === 0) { queueEval(r, tr.w, tr.gen); if (r === 1) newShows(); } }
    runEval(8);
  }
  // ---- 2 つの方策を同じ地面で動かして見せる
  for (let sh of shows) for (let k = 0; k < 3 && !sh.s.fell && sh.s.t < 6; k++) wkStep(sh.s, sh.w, sh.t);
  if (++showT > 420) newShows();
  let names = ['A：平らな床だけで学んだ（' + trA.gen + ' 世代）', 'B：いろいろな地面で学んだ（' + trB.gen + ' 世代）'];
  for (let r = 0; r < 2; r++) {
    let y0 = 100 + r * 200, sh = shows[r];
    panelBox(30, y0, 640, 186);
    let cam = Math.max(0.5, sh.s.x); drawWalker(sh.s, sh.t, 200, y0 + 150 + groundAt(sh.t, cam) * 150, 150, cam, r ? CGREEN : CBLUE);
    note(names[r] + '　地面：' + TERR_NAMES[view06 - 1], 44, y0 + 22, r ? CGREEN : CBLUE, 14);
    note(sh.s.fell ? '倒れた' : fmtN(sh.s.x, 2) + ' m', 560, y0 + 22, sh.s.fell ? LRED : INK, 15);
  }
  // ---- 表：地面ごとの成功率
  let tx = 700, ty = 120, cw = 106;
  panelBox(tx - 10, ty - 20, 590, 230);
  note('成功率（学習に使っていない地面 ' + N_EVAL + ' 通り、6 秒で 1.5 m 以上・倒れない）', tx, ty, INK, 14);
  for (let c = 0; c < 5; c++) note(TERR_NAMES[c], tx + 80 + c * 95, ty + 34, INK, 14);
  for (let r = 0; r < 2; r++) {
    note(r ? 'B まぜた' : 'A 平らだけ', tx, ty + 76 + r * 62, r ? CGREEN : CBLUE, 14);
    note(tableGen[r] ? tableGen[r] + ' 世代' : '学習中', tx, ty + 94 + r * 62, DIMC, 11);
    for (let c = 0; c < 5; c++) {
      let cell = table06[r][c], x = tx + 76 + c * 95, y = ty + 48 + r * 62;
      if (!cell || !cell.n) { stroke(...LINEC); fill(...PANEL); rect(x, y, 88, 52, 4); continue; }
      let p = cell.ok / cell.n; stroke(...LINEC); fill(250 - 150 * p, 200 + 30 * p, 190 - 90 * p); rect(x, y, 88, 52, 4);
      note(cell.ok + ' / ' + cell.n, x + 22, y + 32, INK, 16);
    }
  }
  note('段差は ±14 cm まで、坂は 23° まで、すべる床は摩擦係数 0.05 まで（1 つずつ、きびしさはランダム）', tx, ty + 196, DIMC, 12);
  // ---- 学習曲線（2 つ）
  let all = trA.hist.concat(trB.hist), hi = Math.max(1, ...all), lo = Math.min(-2, ...all);
  let g = { x: 760, y: 400, w: 470, h: 280, x0: 0, x1: GEN_MAX, y0: lo, y1: hi };
  plotAxes(g, '世代', '学習のときの報酬の平均（B は難しい地面もふくむ）', [0, 40, 80, 120], [lo, 0, hi].map((v) => +v.toFixed(1)));
  drawCurve(g, trA.hist, CBLUE, 2); drawCurve(g, trB.hist, CGREEN, 2);
  legend(70, 530, [[CBLUE, 'A：平らな床だけで学ぶ'], [CGREEN, 'B：5 種類の地面をまぜて学ぶ（地面のランダム化）']]);
  note(paused06 ? '止めています' : trA.gen >= GEN_MAX && trB.gen >= GEN_MAX && !evalQ.length ? GEN_MAX + ' 世代で学習おわり（T でやり直し）' : '学習中…　表は ' + EVAL_EVERY + ' 世代ごとに作り直す', 70, 600, paused06 ? LRED : DIMC, 14);
  note('B は学習のときの点数が低く見える（難しい地面もためしているから）。', 70, 640, INK, 14);
  note('でも、知らない地面での成功率（右の表）は高くなりやすい。', 70, 662, INK, 14);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4', '5'].includes(key)) { view06 = +key; newShows(); }
  if (key === 't' || key === 'T') restart();
  if (key === ' ') paused06 = !paused06;
  return false;
}

// やってみよう
// 1. 学習が終わったら、3（上り坂）・4（下り坂）で A と B をくらべよう。A はどう倒れる？
// 2. ★ makeTerrain の段差の高さ 0.14 を大きくすると、B でも難しくなる。どこまで歩ける？
// 3. B の学習に「すべる床」を入れないとどうなる？（makeTerrain(rndInt(4), …) にする）
// 4. 平らな床の成功率は、A と B でちがう？ 強くするための「代わりに失うもの」はある？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = { mu: 0.8, slope: 0, steps: [[1, 0.05], [2, -0.02], [3, 0.04]] };
  check('段差の地面の高さ = その位置より手前の段差の合計（0.5・1.5・2.5・3.5 m）', [0, 0.05, 0.03, 0.07].every((h, i) => near(groundAt(st, 0.5 + i), h, 1e-12)));
  let t1 = evalTerrain(1, 3), t2 = evalTerrain(1, 3), w = new Array(NWT).fill(0).map((_, j) => Math.sin(j)), r1 = wkRollout(w, t1, 2, [1, 0.5, 2]), r2 = wkRollout(w, t2, 2, [1, 0.5, 2]);
  check('同じ種の地面と同じ重みなら、試行の結果はぴったり同じ（くり返せる）', r1.R === r2.R && r1.dist === r2.dist);
  let tr = trainerNew(9, [1, 0, 2], false); for (let k = 0; k < 400 && tr.gen < 12; k++) trainerTick(tr, 32);
  check('平らな床で 12 世代学ぶと、報酬の平均が最初の世代より上がる', tr.hist.length === 12 && meanOf(tr.hist.slice(9)) > tr.hist[0]);
  let tb = trainerNew(9, [1, 0, 2], true); trainerTick(tb, 0);
  let pairOk = tb.eps.length === 2 * ES_PAIRS && tb.eps.every((e, i) => i % 2 === 1 || (tb.terr[i] === tb.terr[i + 1] && e.every((v, j) => v === -tb.eps[i + 1][j])));
  check('地面をまぜる学習：1 世代は ±ε の ' + ES_PAIRS + ' 組で、組の 2 つは同じ地面・逆向きの雑音', pairOk && new Set(tb.terr.map((t) => t.name)).size > 1);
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
