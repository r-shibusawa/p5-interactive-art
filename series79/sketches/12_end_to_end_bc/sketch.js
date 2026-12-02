// ============================================
// 12 見たものから直接ハンドルへ ─ エンドツーエンド：距離センサの 32 本の光線（道の端までの距離）をそのまま MLP に入れ、ハンドルの角度を出す
// お手本 = 純追従法（01。道の形を全部知っている）。お手本が走ったときの（光線, ハンドル）をまねて学ぶ（行動クローニング）
// オレンジ = お手本が走った所のデータだけで学ぶ。緑 = DAgger：自分で走って、行った所でお手本に「ここではこう切る」と答えを聞いてデータに足す
// 行動クローニングと DAgger のくわしい話はシリーズ 74 の 00〜02。ここでは入力がカメラの代わりの「光線の画像」
// 2 台とも 3 秒ごとに横風で押される（お手本は押されなかったので、押されたあとの状態はお手本のデータにない）
// スペース 学習の一時停止 / W 横風で押す / V 光線を表示 / E お手本の車も表示 / T 学習をやり直す
// ============================================

const NRAY = 32, RAY_MAX = 25, RAY_FOV = Math.PI;   // ★ 光線の数・届く距離（m）・見る範囲（180°）
const V12 = 8;                          // ★ 速さ（m/s）
const HID12 = 32, LR12 = 0.003, PER_FRAME12 = 6, BATCH12 = 32;   // ★ ネットの幅・学習率・1 コマに学ぶ回数
const LD12 = 6;                         // ★ お手本（純追従法）の先読み距離
const DATA_MAX = 6000;
const GUST = 2.8, GUST_EVERY = 3;         // ★ 横風：横に押される距離（m）と、何秒ごとか（W でも押せる）
let tr12 = null, learners = [], expertCar = null, showRays = true, showExpert = false, paused12 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  tr12 = trkMake(23, 9, 70, 45, 0.25, 4);
  restart12(12);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rays(tr, c) {                  // 32 本の光線の距離（0〜1 に直す）= ネットへの入力
  let out = new Float64Array(NRAY);
  for (let k = 0; k < NRAY; k++) { let a = c.th - RAY_FOV / 2 + RAY_FOV * k / (NRAY - 1); out[k] = rayDist(tr, c.x, c.y, a, RAY_MAX) / RAY_MAX; }
  return out;
}
function expertDl(tr, c) { let probe = Object.assign({}, c); return ppSteer(probe, tr, LD12).dl; }   // お手本の答え（車の hint は変えない）
function collectExpert(tr, laps) {      // お手本が走って集めたデータ（0.1 秒ごと）
  let c = trkStart(tr, 0, 0); c.v = V12; c.tau = 0.1; let X = [], Y = [], n = Math.round(laps * tr.len / V12 / (1 / 60));
  for (let k = 0; k < n; k++) { let r = ppSteer(c, tr, LD12); if (k % 6 === 0) { X.push(rays(tr, c)); Y.push([r.dl / DMAX]); } vehStep(c, r.dl, 0, 1 / 60); }
  return { X, Y };
}
function newRunner(tr, s0) { let c = trkStart(tr, s0 || 0, 0); c.v = V12; c.tau = 0.1; return c; }
function restart12(sd) {
  let d = collectExpert(tr12, 1);
  learners = [['BC', ORNG, 'お手本のデータだけ', false], ['DAgger', MINT, 'DAgger（自分で走って聞く）', true]].map(([nm, col, label, dag], k) => {
    seedRng(sd); return { nm, col, label, dag, net: mlpNew([NRAY, HID12, HID12, 1]), X: d.X.slice(), Y: d.Y.slice(), it: 0, lossH: [], acc: 0, car: newRunner(tr12, k * tr12.len / 2), offs: 0, errs: [], trail: [] };
  });
  expertCar = newRunner(tr12);
}
function train12(L) {
  for (let b = 0; b < PER_FRAME12; b++) {
    let idx = []; for (let q = 0; q < BATCH12; q++) idx.push(rndInt(L.X.length));
    mlpTrain(L.net, L.X, L.Y, idx, LR12); L.it++;
    if (L.it % 30 === 0) { let s = 0; for (let i of idx) s += 0.5 * (mlpOut(L.net, L.X[i])[0] - L.Y[i][0]) ** 2; L.lossH.push(s / idx.length); }
  }
}
function gust(c, k) { let sgn = k % 2 ? 1 : -1; c.x -= Math.sin(c.th) * GUST * sgn; c.y += Math.cos(c.th) * GUST * sgn; c.th = wrapAng(c.th + 0.45 * sgn); }   // 横風：横に押され、向きも少し変わる
function drive12(L) {
  if (frameCount % (GUST_EVERY * 60) === 0) gust(L.car, frameCount / (GUST_EVERY * 60));
  let c = L.car, obs = rays(tr12, c), dl = clampv(mlpOut(L.net, obs)[0], -1, 1) * DMAX;
  if (L.dag && frameCount % 6 === 0 && L.X.length < DATA_MAX) { L.X.push(obs); L.Y.push([expertDl(tr12, c) / DMAX]); }   // DAgger：行った所の答えを聞く
  vehStep(c, dl, 0, 1 / 60); L.lastObs = obs; L.lastDl = dl;
  let q = trkNear(tr12, c.x, c.y, c.hint); c.hint = q.i; L.errs.push(Math.abs(q.ey)); if (L.errs.length > 600) L.errs.shift();
  if (frameCount % 3 === 0) { L.trail.push([c.x, c.y]); if (L.trail.length > 120) L.trail.shift(); }
  if (Math.abs(q.ey) > tr12.hw + 0.5) { L.offs++; L.car = trkStart(tr12, q.s + 3, 0); L.car.v = V12; L.car.tau = 0.1; L.trail = []; }
}

function draw() {
  background(...BG);
  hudTitle('見たものから直接ハンドルへ：光線 32 本 → MLP → ハンドル（お手本 = 純追従法、DAgger で直す）', 'スペース 学習の一時停止' + (paused12 ? '（止めている）' : '') + '　W 横風で押す（' + GUST_EVERY + ' 秒ごとにも吹く）　V 光線 ' + (showRays ? 'あり' : 'なし') + '　E お手本の車 ' + (showExpert ? 'あり' : 'なし') + '　T 学習をやり直す');
  for (let L of learners) { if (!paused12 && L.it < 30000) train12(L); drive12(L); }
  if (showExpert) { let r = ppSteer(expertCar, tr12, LD12); vehStep(expertCar, r.dl, 0, 1 / 60); }
  let vw = fitView(tr12, 20, 92, width - 500, height - 100);
  drawTrk(tr12, vw, width, height);
  for (let L of learners) wPath(vw, L.trail, L.col, 2, 150);
  if (showRays) { let L = learners[1], c = L.car; for (let k = 0; k < NRAY; k++) { let a = c.th - RAY_FOV / 2 + RAY_FOV * k / (NRAY - 1), d = (L.lastObs ? L.lastObs[k] : 1) * RAY_MAX; stroke(...MINT, 70); strokeWeight(1); line(wX(vw, c.x), wY(vw, c.y), wX(vw, c.x + d * Math.cos(a)), wY(vw, c.y + d * Math.sin(a))); } }
  if (showExpert) drawVeh(vw, expertCar, LANEY, { ghost: true });
  for (let L of learners) drawVeh(vw, L.car, L.col);
  // ---- 右：ネットが見ているもの（光線の画像）と、学習のようす
  let x = width - 460, L1 = learners[1];
  note('緑の車のネットへの入力（32 本の光線の距離）', x, 112, INK, 14);
  let bw = 420 / NRAY;
  if (L1.lastObs) for (let k = 0; k < NRAY; k++) { let v = L1.lastObs[NRAY - 1 - k]; noStroke(); fill(40 + 200 * v, 60 + 170 * v, 70 + 120 * v); rect(x + k * bw, 122, bw - 1, 46); }
  note('左　←　　　　　　　　前　　　　　　　　→　右（明るい = 道が遠くまで続く）', x, 186, DIMC, 12);
  let ex = expertDl(tr12, L1.car);
  note('ネットのハンドル ' + fmtN(toDeg(L1.lastDl || 0), 1) + '°　お手本なら ' + fmtN(toDeg(ex), 1) + '°', x, 210, MINT, 14);
  lossPlot({ x: x + 40, y: 250, w: 380, h: 130 }, learners[1].lossH, MINT, '緑（DAgger）の損失（対数）');
  let ty = 440;
  for (let L of learners) {
    let mE = L.errs.length ? Math.max(...L.errs) : 0;   // 外れた瞬間のずれも入る
    note(L.label, x, ty, L.col, 15);
    note('データ ' + L.X.length + ' 組　学習 ' + L.it + ' 回', x, ty + 22, DIMC, 13);
    note('コースアウト ' + L.offs + ' 回　最近 10 秒の最大の横ずれ ' + fmtN(mE, 1) + ' m', x, ty + 42, INK, 14);
    ty += 72;
  }
  note('お手本だけで学ぶと、お手本が行かなかった', x, ty + 4, DIMC, 13); note('「横風で道の端に寄った状態」での切り方を知らない。', x, ty + 22, DIMC, 13);
  note('DAgger はそこでも答えを聞いて足すので、戻れるようになる。', x, ty + 40, DIMC, 13);
  note('ネットは光線の距離しか知らない（位置も道の形も知らない）。', x, ty + 64, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') paused12 = !paused12;
  if (key === 'v' || key === 'V') showRays = !showRays;
  if (key === 'w' || key === 'W') for (let L of learners) gust(L.car, frameCount);
  if (key === 'e' || key === 'E') { showExpert = !showExpert; expertCar = newRunner(tr12); }
  if (key === 't' || key === 'T') restart12(12 + frameCount);
  return false;
}

// やってみよう
// 1. 1 分ほど見て、オレンジと緑のコースアウトの回数をくらべよう。どんな場面で外れる？
// 2. 学習を止めて（スペース）、緑の車の光線の画像がカーブでどう変わるかを見よう
// 3. NRAY を 8 にすると（粗い目）、うまく走れる？ RAY_FOV を Math.PI / 3（前だけ）にすると？
// 4. V12（速さ）を 12 にすると、お手本の答えも変わる。データを集め直す必要があるのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(1212);
  let t = trkMake(23, 9, 70, 45, 0.25, 4), net = mlpNew([NRAY, 6, 6, 1]), xs = [], ys = [];
  for (let k = 0; k < 5; k++) { let x = new Float64Array(NRAY); for (let j = 0; j < NRAY; j++) x[j] = rnd(); xs.push(x); ys.push([rndRange(-1, 1)]); }
  check('MLP の勾配（手書きの逆伝播）= 中心差分（相対誤差 < 1e-4）', mlpGradCheck(net, xs, ys) < 1e-4);
  let i0 = 100, a = t.ang[i0], dLeft = rayDist(t, t.px[i0], t.py[i0], a + Math.PI / 2, RAY_MAX);
  check('道のまん中から真横への光線は、道の半分の幅（' + t.hw + ' m）で止まる（升目 0.5 m の誤差まで）', Math.abs(dLeft - t.hw) <= 0.75);
  let d = collectExpert(t, 0.6), nb = mlpNew([NRAY, HID12, HID12, 1]), L0 = mlpLoss(nb, d.X, d.Y), untrained = mlpNew([NRAY, HID12, HID12, 1]);
  for (let s = 0; s < 250; s++) { let idx = []; for (let q = 0; q < BATCH12; q++) idx.push(rndInt(d.X.length)); mlpTrain(nb, d.X, d.Y, idx, LR12); }
  check('お手本のデータで 250 回学ぶと損失が下がる', mlpLoss(nb, d.X, d.Y) < L0);
  let roll = (n) => { let c = newRunner(t), s = 0; for (let k = 0; k < 600; k++) { if (!c) { s += t.hw + 2; continue; } vehStep(c, clampv(mlpOut(n, rays(t, c))[0], -1, 1) * DMAX, 0, 1 / 60); let q = trkNear(t, c.x, c.y, c.hint); c.hint = q.i; if (Math.abs(q.ey) > t.hw + 0.5) { c = null; s += t.hw + 2; } else s += Math.abs(q.ey); } return s / 600; };
  check('学んだ方策で 10 秒走る：横ずれの平均が、学ぶ前の方策より小さい', roll(nb) < roll(untrained));
  check('光線の入力は 32 個で、どれも 0〜1', d.X.every((x) => x.length === NRAY && x.every((v) => v >= 0 && v <= 1)));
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
// ---- 種つきの閉じたコース：まわりに置いた点をカトマル・ロム曲線（3 次の補間）でなめらかにつなぎ、0.5 m ごとの点に並べ直す
// tr = { n, ds, len, px, py, ang（向き）, kap（曲率 = 1/半径、左に曲がると +）, hw（道の半分の幅）}
function trkMake(seed, nCtrl, rx, ry, amp, hw) {
  rngPush(seed); let cp = [];
  for (let i = 0; i < nCtrl; i++) { let a = 2 * Math.PI * i / nCtrl, r = 1 + amp * (rnd() * 2 - 1); cp.push([rx * r * Math.cos(a), ry * r * Math.sin(a)]); }
  rngPop();
  return trkFromCtrl(cp, hw);
}
function trkFromCtrl(cp, hw) {
  let dense = [], m = cp.length, sub = 40;
  for (let i = 0; i < m; i++) {
    let p0 = cp[(i - 1 + m) % m], p1 = cp[i], p2 = cp[(i + 1) % m], p3 = cp[(i + 2) % m];
    for (let k = 0; k < sub; k++) {
      let t = k / sub, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let cum = [0]; for (let i = 1; i <= dense.length; i++) { let a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let total = cum[dense.length], n = Math.max(8, Math.round(total / 0.5)), ds = total / n, px = new Float64Array(n), py = new Float64Array(n), j = 0;
  for (let i = 0; i < n; i++) {
    let s = i * ds; while (j < dense.length - 1 && cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % dense.length], u = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    px[i] = a[0] + (b[0] - a[0]) * u; py[i] = a[1] + (b[1] - a[1]) * u;
  }
  let ang = new Float64Array(n), kap = new Float64Array(n);
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; ang[i] = Math.atan2(py[b] - py[a], px[b] - px[a]); }
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; kap[i] = wrapAng(ang[b] - ang[a]) / (2 * ds); }
  let tr = { n, ds, len: total, px, py, ang, kap, hw: hw || 4, mask: null };
  trkBuildMask(tr); return tr;
}
function trkIdx(tr, i) { return ((Math.round(i) % tr.n) + tr.n) % tr.n; }
function trkNear(tr, x, y, hint) {     // いちばん近い中心線の点 i、左を + とした横ずれ ey、その点の向き。hint があればその近くだけさがす
  let best = 0, bd = Infinity, n = tr.n;
  if (hint >= 0 && hint < n) { for (let k = -60; k <= 60; k++) { let i = (hint + k + n) % n, d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  if (!(hint >= 0 && hint < n) || bd > 36) { bd = Infinity; for (let i = 0; i < n; i++) { let d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  let a = tr.ang[best], ey = -(x - tr.px[best]) * Math.sin(a) + (y - tr.py[best]) * Math.cos(a), along = (x - tr.px[best]) * Math.cos(a) + (y - tr.py[best]) * Math.sin(a);
  return { i: best, ey, s: best * tr.ds + along, ang: a, kap: tr.kap[best] };
}
function trkAt(tr, s) {                // 道に沿った距離 s の点（間を直線で補う）→ [x, y, 向き, 曲率]
  let L = tr.len; s = ((s % L) + L) % L; let f = s / tr.ds, i = Math.floor(f) % tr.n, j = (i + 1) % tr.n, u = f - Math.floor(f);
  return [tr.px[i] + (tr.px[j] - tr.px[i]) * u, tr.py[i] + (tr.py[j] - tr.py[i]) * u, tr.ang[i] + wrapAng(tr.ang[j] - tr.ang[i]) * u, tr.kap[i] + (tr.kap[j] - tr.kap[i]) * u];
}
function trkStart(tr, s0, ey) { let p = trkAt(tr, s0); return vehNew(p[0] - Math.sin(p[2]) * (ey || 0), p[1] + Math.cos(p[2]) * (ey || 0), p[2], 0); }
// ---- 道の地図（0.5 m の升目。道の上なら 1）。距離センサの光線はこの地図の上を進めて、道の外に出たところで止める
function trkBuildMask(tr) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let res = 0.5, pad = tr.hw + 30, gx = Math.ceil((x1 - x0 + 2 * pad) / res), gy = Math.ceil((y1 - y0 + 2 * pad) / res), m = new Uint8Array(gx * gy), r = Math.ceil(tr.hw / res);
  for (let i = 0; i < tr.n; i++) {
    let cx = Math.round((tr.px[i] - x0 + pad) / res), cy = Math.round((tr.py[i] - y0 + pad) / res);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx * dx + dy * dy) * res * res <= tr.hw * tr.hw) { let X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < gx && Y < gy) m[Y * gx + X] = 1; }
  }
  tr.mask = { m, gx, gy, x0: x0 - pad, y0: y0 - pad, res };
}
function trkOnRoad(tr, x, y) { let k = tr.mask, X = Math.round((x - k.x0) / k.res), Y = Math.round((y - k.y0) / k.res); return X >= 0 && Y >= 0 && X < k.gx && Y < k.gy && k.m[Y * k.gx + X] === 1; }
function rayDist(tr, x, y, a, maxR, obs) {   // (x, y) から向き a へ、道の外か障害物（obs = [[x, y, 半径], …]）に当たるまでの距離（最大 maxR）
  let c = Math.cos(a), s = Math.sin(a);
  for (let d = 0.25; d <= maxR; d += 0.25) {
    let px = x + c * d, py = y + s * d;
    if (!trkOnRoad(tr, px, py)) return d;
    if (obs) for (let o of obs) if ((px - o[0]) ** 2 + (py - o[1]) ** 2 < o[2] * o[2]) return d;
  }
  return maxR;
}
let trkBuf = null, trkBufKey = '';
function drawTrk(tr, vw, w, h) {        // コースを描く（バッファに 1 回だけ描いて使い回す）
  let key = [tr.n, tr.len.toFixed(3), tr.hw, vw.cx, vw.cy, vw.sc, w, h].join(',');
  if (!trkBuf || trkBufKey !== key) {
    if (trkBuf) trkBuf.remove();
    trkBuf = createGraphics(w, h); trkBufKey = key; let g = trkBuf, sc = vw.sc;
    g.noFill(); g.strokeJoin(ROUND);
    let ring = (off, col, sw, dash) => {
      g.stroke(...col); g.strokeWeight(sw); g.drawingContext.setLineDash(dash || []); g.beginShape();
      for (let i = 0; i <= tr.n; i++) { let k = i % tr.n, a = tr.ang[k]; g.vertex(wX(vw, tr.px[k] - Math.sin(a) * off), wY(vw, tr.py[k] + Math.cos(a) * off)); }
      g.endShape(); g.drawingContext.setLineDash([]);
    };
    ring(0, ROADC, 2 * tr.hw * sc + 2);
    ring(tr.hw - 0.15, EDGEC, Math.max(1, 0.15 * sc)); ring(-tr.hw + 0.15, EDGEC, Math.max(1, 0.15 * sc));
    ring(0, LANEY, Math.max(1, 0.12 * sc), [3 * sc, 3 * sc]);
  }
  image(trkBuf, 0, 0);
}
function drawTrkLocal(tr, vw, i0, span) {   // コースの一部（点 i0 の前後 span 点）だけを直接描く（拡大図用）
  let seg = (off, col, sw, dash) => {
    stroke(...col); strokeWeight(sw); noFill(); drawingContext.setLineDash(dash || []); beginShape();
    for (let k = -span; k <= span; k++) { let i = trkIdx(tr, i0 + k), a = tr.ang[i]; vertex(wX(vw, tr.px[i] - Math.sin(a) * off), wY(vw, tr.py[i] + Math.cos(a) * off)); }
    endShape(); drawingContext.setLineDash([]);
  };
  seg(0, ROADC, 2 * tr.hw * vw.sc); seg(tr.hw - 0.15, EDGEC, 2); seg(-tr.hw + 0.15, EDGEC, 2); seg(0, LANEY, 2, [3 * vw.sc, 3 * vw.sc]);
}
function fitView(tr, x, y, w, h) {      // コース全体が (x, y, w, h) に入る vw
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let m = tr.hw + 2, sc = Math.min(w / (x1 - x0 + 2 * m), h / (y1 - y0 + 2 * m));
  return { cx: Math.round(x + w / 2 - sc * (x0 + x1) / 2), cy: Math.round(y + h / 2 + sc * (y0 + y1) / 2), sc };
}
// ---- 道に沿って走る制御：純追従法（先読みの点へ円弧で向かう）とスタンレー法（前輪の横ずれと向きのずれ）
function ppAngle(L, alpha, ld) { return Math.atan(2 * L * Math.sin(alpha) / Math.max(0.1, ld)); }   // 後ろの車軸と目標の点を通る円弧の曲率 2 sin α / ld → δ = atan(L × 曲率)
function ppSteer(c, tr, ld) {           // 純追従法：道の上で、いま近い点から ld 先の点を目標にする
  let q = trkNear(tr, c.x, c.y, c.hint); c.hint = q.i;
  let p = trkAt(tr, q.s + ld), dx = p[0] - c.x, dy = p[1] - c.y, alpha = wrapAng(Math.atan2(dy, dx) - c.th), d = Math.hypot(dx, dy);
  return { dl: clampv(ppAngle(c.L, alpha, d), -DMAX, DMAX), tx: p[0], ty: p[1], alpha, ey: q.ey, near: q };
}
function stanleyAngle(epsi, ef, v, k, ks) { return epsi - Math.atan(k * ef / (ks + Math.abs(v))); }   // ef = 前輪の横ずれ（道の左が +）、epsi = 道の向き − 車の向き
function stanleySteer(c, tr, k, ks) {
  let f = frontOf(c), q = trkNear(tr, f[0], f[1], c.hintF === undefined ? -1 : c.hintF); c.hintF = q.i;
  let epsi = wrapAng(q.ang - c.th);
  return { dl: clampv(stanleyAngle(epsi, q.ey, c.v, k, ks), -DMAX, DMAX), ef: q.ey, epsi, near: q };
}
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let i = 0; i < L.nout; i++) { let s = L.b[i], r = i * L.nin; for (let j = 0; j < L.nin; j++) s += L.W[r + j] * h[j]; o[i] = li < nl - 1 ? Math.tanh(s) : s; }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy) {    // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) { let r = i * L.nin; L.gb[i] += g[i]; for (let j = 0; j < L.nin; j++) { L.gW[r + j] += g[i] * inp[j]; gin[j] += L.W[r + j] * g[i]; } }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0, h = 1e-5;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let keep = P[i]; P[i] = keep + h; let lp = mlpLoss(net, xs, ys); P[i] = keep - h; let lm = mlpLoss(net, xs, ys); P[i] = keep;
    let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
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
