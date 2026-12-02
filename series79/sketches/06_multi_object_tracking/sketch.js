// ============================================
// 06 たくさんの車を追う ─ まわりの車を 1 台ずつカルマンフィルタ（等速モデル）で追い、新しい測定（点）をどの車に割り当てるかを決める
// 割り当て：追跡の予測と測定の距離の表を作り、合計がいちばん小さい組み合わせをハンガリー法で選ぶ（全部の並べ方をためすと n! 通り）
// 上 = ハンガリー法、下 = 最近傍（番号の若い追跡から、いちばん近い点を取る）。同じ測定を使う。車線変更ですれ違うとき、取り違え（ID の入れかわり）が起きやすい
// ↑↓ 測定のノイズ / ← → 見落としの確率 / スペース 一時停止 / R 別の場面
// ============================================

const NOISE_LIST6 = [0.2, 0.5, 0.9, 1.4];   // ★ 測定のノイズ（m）
const MISS_LIST = [0, 0.1, 0.3];            // ★ 見落としの確率
const GATE = 4;                         // ★ これより遠い測定は割り当てない（m）
const DT6 = 0.1, N_VEH6 = 7, ROAD_LEN = 80;
let nzSel6 = 1, missSel = 1, paused6 = false, seed6 = 6, truth6 = [], trackers = [], t6 = 0, acc6 = 0, dets6 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset6(seed6);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset6(sd) {
  seedRng(sd); t6 = 0; truth6 = [];
  for (let i = 0; i < N_VEH6; i++) truth6.push({ x0: 8 + i * (ROAD_LEN - 16) / (N_VEH6 - 1), amp: rndRange(4, 6), w: rndRange(0.15, 0.35), ph: rndRange(0, 6.28), lane: rndInt(3), lc: rndRange(3, 12), col: [rndRange(120, 230), rndRange(120, 230), rndRange(120, 230)] });
  trackers = [trackerNew('hung'), trackerNew('greedy')];
  for (let v of truth6) truthPos(v, 0);
}
function truthPos(v, t) {              // 本当の動き：前後にゆっくりゆれ、ときどき隣の車線へ
  v.x = v.x0 + v.amp * Math.sin(v.w * t + v.ph);
  let cyc = (t + v.lc) % 14, from = v.lane, to = (v.lane + 1) % 3, u = clampv((cyc - 7) / 3, 0, 1), s = u * u * (3 - 2 * u);
  if (Math.floor((t + v.lc) / 14) % 2 === 1) { let tmp = from; from = to; to = tmp; }
  v.y = 1.75 + 3.5 * (from + (to - from) * s);
}
function trackerNew(kind) { return { kind, tracks: [], nextId: 1, switches: 0, lastId: new Array(N_VEH6).fill(0) }; }
function trackerStep(T, dets) {        // 予測 → 割り当て → 更新 → 生まれる・消える
  let m = cvModel(DT6, 3), H = [[1, 0, 0, 0], [0, 1, 0, 0]], R = [[NOISE_LIST6[nzSel6] ** 2, 0], [0, NOISE_LIST6[nzSel6] ** 2]];
  for (let tk of T.tracks) kfPredict(tk.kf, m.F, m.Q);
  let n = Math.max(T.tracks.length, dets.length), C = mZeros(n, n), BIG = 1e3;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) C[i][j] = i < T.tracks.length && j < dets.length ? Math.hypot(T.tracks[i].kf.x[0] - dets[j][0], T.tracks[i].kf.x[1] - dets[j][1]) : BIG;
  let a = n ? (T.kind === 'hung' ? hungarian(C) : greedyAssign(C)) : [], used = new Array(dets.length).fill(false);
  T.tracks.forEach((tk, i) => {
    let j = a[i];
    if (j >= 0 && j < dets.length && C[i][j] < GATE) { kfUpdate(tk.kf, dets[j], H, R); used[j] = true; tk.miss = 0; tk.hits++; } else tk.miss++;
  });
  T.tracks = T.tracks.filter((tk) => tk.miss < 6 && tk.kf.x.every(isFinite));
  dets.forEach((d, j) => { if (!used[j]) T.tracks.push({ id: T.nextId++, kf: kfNew([d[0], d[1], 0, 0], [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 9, 0], [0, 0, 0, 9]]), miss: 0, hits: 1 }); });
  truth6.forEach((v, k) => {               // 取り違えを数える：本当の車にいちばん近い追跡の ID が変わったら 1 回
    let best = 0, bd = 2; for (let tk of T.tracks) { let d = Math.hypot(tk.kf.x[0] - v.x, tk.kf.x[1] - v.y); if (d < bd && tk.hits > 3) { bd = d; best = tk.id; } }
    if (best && T.lastId[k] && best !== T.lastId[k]) T.switches++;
    if (best) T.lastId[k] = best;
  });
}
function step6() {
  t6 += DT6; for (let v of truth6) truthPos(v, t6);
  dets6 = []; for (let v of truth6) { let mi = rnd() < MISS_LIST[missSel], ex = randn(), ey = randn(); if (!mi) dets6.push([v.x + ex * NOISE_LIST6[nzSel6], v.y + ey * NOISE_LIST6[nzSel6]]); }
  for (let T of trackers) trackerStep(T, dets6);
}
function idCol(id) { let h = (id * 137.5) % 360, c = (n) => { let k = (n + h / 30) % 12; return 255 * (0.65 - 0.35 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [c(0), c(8), c(4)]; }

function draw() {
  background(...BG);
  hudTitle('たくさんの車を追う：カルマンフィルタと、測定の割り当て（ハンガリー法 ⇔ 最近傍）', '↑↓ 測定のノイズ（いま ' + NOISE_LIST6[nzSel6] + ' m）　← → 見落とし（いま ' + Math.round(MISS_LIST[missSel] * 100) + '%）　スペース 一時停止　R 別の場面　（自分の車と同じ速さで動く目で見た図）');
  if (!paused6) { acc6 += Math.min(0.1, deltaTime / 1000); while (acc6 >= DT6) { step6(); acc6 -= DT6; } }
  let sc = Math.min((width - 80) / ROAD_LEN, 15);
  trackers.forEach((T, k) => {
    let y0 = 120 + k * 300, vw = { cx: 40, cy: y0 + 10.5 * sc, sc };
    note((T.kind === 'hung' ? 'ハンガリー法（合計の距離が最小）' : '最近傍（番号順に、いちばん近い点）') + '　取り違え ' + T.switches + ' 回　いまの追跡 ' + T.tracks.length + ' 本', 40, y0 - 10, T.kind === 'hung' ? MINT : ORNG, 16);
    noStroke(); fill(...ROADC); rect(wX(vw, 0), wY(vw, 10.5), ROAD_LEN * sc, 10.5 * sc);
    stroke(...EDGEC); strokeWeight(2); line(wX(vw, 0), wY(vw, 0), wX(vw, ROAD_LEN), wY(vw, 0)); line(wX(vw, 0), wY(vw, 10.5), wX(vw, ROAD_LEN), wY(vw, 10.5));
    stroke(...LANEY); drawingContext.setLineDash([10, 10]); for (let yy of [3.5, 7]) line(wX(vw, 0), wY(vw, yy), wX(vw, ROAD_LEN), wY(vw, yy)); drawingContext.setLineDash([]);
    for (let v of truth6) drawVeh(vw, { x: v.x - 1.35, y: v.y, th: 0, dl: 0, L: WBASE }, v.col, { ghost: true });
    for (let d of dets6) { noStroke(); fill(...INK); circle(wX(vw, d[0]), wY(vw, d[1]), 5); }
    for (let tk of T.tracks) {
      if (tk.hits < 3) continue;
      let c = idCol(tk.id), x = tk.kf.x; drawEllipse(vw, x[0], x[1], [[tk.kf.P[0][0], tk.kf.P[0][1]], [tk.kf.P[1][0], tk.kf.P[1][1]]], 2, c, 2);
      stroke(...c); strokeWeight(2); arrowLine(wX(vw, x[0]), wY(vw, x[1]), wX(vw, x[0] + x[2]), wY(vw, x[1] + x[3]), 6);
      note('#' + tk.id, wX(vw, x[0]) + 8, wY(vw, x[1]) - 8, c, 13);
    }
  });
  let tx = 40, ty = 120 + 600 - 20;
  note('白い点 = 測定。色つきの楕円と番号 = 追跡（番号が変わらなければ、同じ車を追い続けている）。矢印 = 推定した速さ（1 秒ぶん）', tx, ty, DIMC, 13);
  note('取り違え = 本当の車にいちばん近い追跡の番号が変わった回数（数え方は簡単にしたもの）', tx, ty + 20, DIMC, 13);
  if (paused6) note('一時停止中', width - 200, 100, ORNG, 16);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) nzSel6 = Math.min(NOISE_LIST6.length - 1, nzSel6 + 1);
  if (key === DOWN_ARROW) nzSel6 = Math.max(0, nzSel6 - 1);
  if (key === RIGHT_ARROW) missSel = Math.min(MISS_LIST.length - 1, missSel + 1);
  if (key === LEFT_ARROW) missSel = Math.max(0, missSel - 1);
  if (key === ' ') paused6 = !paused6;
  if (key === 'r' || key === 'R') { seed6++; reset6(seed6); }
  return false;
}

// やってみよう
// 1. 1 分ほど見て、上と下の「取り違え」の回数をくらべよう。どんな場面で起きる？
// 2. ↑ でノイズを 1.4 m にすると、取り違えは増える？ GATE を 2 にすると？
// 3. → で見落としを 30% にすると、追跡は途切れる？ 予測（楕円）がどう広がるか見よう
// 4. 距離の代わりに「マハラノビス距離」（楕円の大きさで割った距離）を使うように書きかえてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(606); let same = true, worse = true;
  for (let s = 0; s < 30; s++) {
    let C = mZeros(4, 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) C[i][j] = rnd() * 10;
    let h = hungarian(C), b = bruteAssign(C); if (Math.abs(assignCost(C, h) - b.cost) > 1e-9 || new Set(h).size !== 4) same = false;
    if (assignCost(C, greedyAssign(C)) < b.cost - 1e-9) worse = false;
  }
  check('4 × 4 の距離の表 30 個：ハンガリー法の合計 = 全部の並べ方（4! = 24）をためした最小', same);
  check('最近傍の合計は、いつも最小以上', worse);
  let ok = true;
  for (let s = 0; s < 10; s++) {
    let C = mZeros(5, 5); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) C[i][j] = i < 3 ? rnd() * 10 : 1000;
    if (Math.abs(assignCost(C, hungarian(C)) - bruteAssign(C).cost) > 1e-9) ok = false;
  }
  rngPop();
  check('追跡 3 本・測定 5 個（足りない行を大きな数で埋めた 5 × 5）でも全部ためした最小と一致', ok);
  let C2 = [[1, 2], [1.5, 10]];
  check('最近傍が損をする例：[[1, 2], [1.5, 10]] で最近傍 11、ハンガリー法 3.5', near(assignCost(C2, greedyAssign(C2)), 11) && near(assignCost(C2, hungarian(C2)), 3.5));
  let m = cvModel(DT6, 3), kf = kfNew([0, 0, 0, 0], [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 9, 0], [0, 0, 0, 9]]);
  for (let k = 1; k <= 60; k++) { kfPredict(kf, m.F, m.Q); kfUpdate(kf, [2 * k * DT6, 1 - 0.5 * k * DT6], [[1, 0, 0, 0], [0, 1, 0, 0]], [[0.25, 0, 0], [0, 0.25]].map((r) => r.slice(0, 2))); }
  check('ノイズのない等速の点を 60 回：推定した速さ ≒ (2, −0.5) m/s（差 < 0.01）、共分散は対称', Math.abs(kf.x[2] - 2) < 0.01 && Math.abs(kf.x[3] + 0.5) < 0.01 && near(kf.P[0][2], kf.P[2][0], 1e-12));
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
// ---- 小さな行列の道具（配列の配列）。カルマンフィルタと最小二乗で使う
function mZeros(n, m) { let A = []; for (let i = 0; i < n; i++) A.push(new Array(m).fill(0)); return A; }
function mEye(n) { let A = mZeros(n, n); for (let i = 0; i < n; i++) A[i][i] = 1; return A; }
function mMul(A, B) { let n = A.length, k = B.length, m = B[0].length, C = mZeros(n, m); for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { let a = A[i][t]; if (a) for (let j = 0; j < m; j++) C[i][j] += a * B[t][j]; } return C; }
function mT(A) { let C = mZeros(A[0].length, A.length); for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++) C[j][i] = A[i][j]; return C; }
function mAdd(A, B, s) { s = s === undefined ? 1 : s; return A.map((r, i) => r.map((v, j) => v + s * B[i][j])); }
function mVec(A, x) { return A.map((r) => r.reduce((a, v, j) => a + v * x[j], 0)); }
function mSolve(A, b) {                 // A x = b をガウスの消去法（行の入れかえつき）で解く。b は数の列または行列。解けなければ null
  let n = A.length, multi = Array.isArray(b[0]), M = A.map((r, i) => r.concat(multi ? b[i] : [b[i]])), w = M[0].length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { let f = M[r][c] / M[c][c]; if (f) for (let j = c; j < w; j++) M[r][j] -= f * M[c][j]; }
  }
  let X = M.map((r, i) => r.slice(n).map((v) => v / M[i][i]));
  return multi ? X : X.map((r) => r[0]);
}
function mInv(A) { return mSolve(A, mEye(A.length)); }
function mSym(A) { return A.map((r, i) => r.map((v, j) => 0.5 * (v + A[j][i]))); }   // 丸めの誤差で崩れた対称性を戻す
// ---- カルマンフィルタ：予測 x ← F x、P ← F P Fᵀ + Q ／ 更新 K = P Hᵀ (H P Hᵀ + R)⁻¹、x ← x + K (z − H x)、P ← (I − K H) P
function kfNew(x, P) { return { x: x.slice(), P: P.map((r) => r.slice()) }; }
function kfPredict(kf, F, Q) { kf.x = mVec(F, kf.x); kf.P = mSym(mAdd(mMul(mMul(F, kf.P), mT(F)), Q)); }
function kfUpdate(kf, z, H, R) {
  let y = z.map((v, i) => v - mVec(H, kf.x)[i]), S = mAdd(mMul(mMul(H, kf.P), mT(H)), R), Si = mInv(S);
  if (!Si) return null;
  let K = mMul(mMul(kf.P, mT(H)), Si);
  kf.x = kf.x.map((v, i) => v + K[i].reduce((a, k, j) => a + k * y[j], 0));
  kf.P = mSym(mMul(mAdd(mEye(kf.x.length), mMul(K, H), -1), kf.P));
  return { y, S };
}
function cvModel(dt, qa) {             // 等速モデル（状態 [x, y, vx, vy]）。qa = 加速度のゆらぎの大きさ
  let F = [[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]], a = dt ** 4 / 4 * qa, b = dt ** 3 / 2 * qa, c = dt * dt * qa;
  return { F, Q: [[a, 0, b, 0], [0, a, 0, b], [b, 0, c, 0], [0, b, 0, c]] };
}
function ellipse2(P) {                  // 2 × 2 の共分散 → 楕円の半径 2 つ（1σ）と向き
  let a = P[0][0], b = P[0][1], d = P[1][1], tr2 = (a + d) / 2, q = Math.sqrt(Math.max(0, ((a - d) / 2) ** 2 + b * b));
  return { r1: Math.sqrt(Math.max(0, tr2 + q)), r2: Math.sqrt(Math.max(0, tr2 - q)), ang: 0.5 * Math.atan2(2 * b, a - d) };
}
function drawEllipse(vw, x, y, P, k, col, sw) {   // k σ の楕円
  let e = ellipse2(P); push(); translate(wX(vw, x), wY(vw, y)); rotate(-e.ang); noFill(); stroke(...col); strokeWeight(sw || 2);
  ellipse(0, 0, 2 * k * e.r1 * vw.sc, 2 * k * e.r2 * vw.sc); pop();
}
// ---- 割り当て問題：n 個の追跡と n 個の測定の組み合わせで、距離の合計がいちばん小さいもの
function hungarian(C) {                // ハンガリー法（O(n³)）。C は n × n。戻り値 a[i] = 行 i に割り当てた列
  let n = C.length, INF = 1e18, u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0, minv = new Array(n + 1).fill(INF), used = new Array(n + 1).fill(false);
    do {
      used[j0] = true; let i0 = p[j0], delta0 = INF, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) {
        let cur = C[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta0) { delta0 = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) { if (used[j]) { u[p[j]] += delta0; v[j] -= delta0; } else minv[j] -= delta0; }
      j0 = j1;
    } while (p[j0] !== 0);
    do { let j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  let a = new Array(n).fill(-1); for (let j = 1; j <= n; j++) if (p[j] > 0) a[p[j] - 1] = j - 1;
  return a;
}
function bruteAssign(C) {              // 全部の並べ方（n!）をためす（確かめ用）
  let n = C.length, best = Infinity, ba = null, perm = [...Array(n).keys()];
  let rec = (k) => {
    if (k === n) { let s = 0; for (let i = 0; i < n; i++) s += C[i][perm[i]]; if (s < best - 1e-12) { best = s; ba = perm.slice(); } return; }
    for (let i = k; i < n; i++) { [perm[k], perm[i]] = [perm[i], perm[k]]; rec(k + 1); [perm[k], perm[i]] = [perm[i], perm[k]]; }
  };
  rec(0); return { a: ba, cost: best };
}
function assignCost(C, a) { let s = 0; for (let i = 0; i < a.length; i++) s += C[i][a[i]]; return s; }
function greedyAssign(C) {             // 最近傍（くいしんぼう）：番号の若い追跡から順に、残っている中でいちばん近い測定を取る
  let n = C.length, used = new Array(n).fill(false), a = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) { let b = -1; for (let j = 0; j < n; j++) if (!used[j] && (b < 0 || C[i][j] < C[i][b])) b = j; if (b >= 0) { a[i] = b; used[b] = true; } }
  return a;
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
