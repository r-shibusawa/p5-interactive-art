// ============================================
// 13 部品に分けるか、まとめて学ぶか ─ 同じ 32 本の光線を見て走る 2 台をくらべる
// 青 = モジュール式：知覚（光線が当たった点に、左右の道の端の 2 次式を最小二乗で当てはめる）→ 予測（端の式から外れた点 = 障害物）
//      → 計画（道のまん中の 6 m 先、障害物があればよける）→ 制御（純追従法）。途中の答えが全部見えるので、どこで失敗したかがわかる
// オレンジ = エンドツーエンド：12 と同じ MLP（光線 → ハンドル）。コース 1 だけで、お手本（純追従法）と DAgger で学ぶ
// 1 学習したコース / 2 見たことのないコース（せまく、急）/ 3 見たことのないコース + 道の上の障害物 / スペース 学習の一時停止 / T 学習をやり直す
// ============================================

const NRAY = 32, RAY_MAX = 25, RAY_FOV = Math.PI;   // ★ 光線（12 と同じ）
const V13 = 8, LD13 = 6;                // ★ 速さ（m/s）と、計画で目標にする先の距離（m）
const OUTLIER = 0.8;                    // ★ 端の式からこれ以上はなれた点は「障害物」（m）
const HID13 = 32, LR13 = 0.003, PER_FRAME13 = 6;
let courses = [], cSel = 0, mod13 = null, e2e13 = null, net13 = null, X13 = [], Y13 = [], it13 = 0, paused13 = false, stats13 = null, lastPer = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  courses = makeCourses();
  restart13(13);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeCourses() {
  let a = trkMake(23, 9, 70, 45, 0.25, 4), b = trkMake(41, 11, 60, 42, 0.32, 3.2), c = trkMake(41, 11, 60, 42, 0.32, 3.2);
  let p = trkAt(c, 70), q = trkAt(c, 190); c.obs = [[p[0] - Math.sin(p[2]) * 1.2, p[1] + Math.cos(p[2]) * 1.2, 1.1], [q[0] + Math.sin(q[2]) * 1.2, q[1] - Math.cos(q[2]) * 1.2, 1.1]];
  return [a, b, c];
}
function raysOf(tr, c) { let out = new Float64Array(NRAY); for (let k = 0; k < NRAY; k++) out[k] = rayDist(tr, c.x, c.y, c.th - RAY_FOV / 2 + RAY_FOV * k / (NRAY - 1), RAY_MAX, tr.obs) / RAY_MAX; return out; }
// ---- モジュール式
function quadFit(pts) {                 // y = c0 + c1 x + c2 x² の最小二乗（点が 3 つ未満なら null）
  if (pts.length < 3) return null;
  let A = mZeros(3, 3), b = [0, 0, 0];
  for (let [x, y] of pts) { let r = [1, x, x * x]; for (let i = 0; i < 3; i++) { b[i] += r[i] * y; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
  for (let i = 0; i < 3; i++) A[i][i] += 1e-6;
  return mSolve(A, b);
}
function qAt(c, x) { return c[0] + c[1] * x + c[2] * x * x; }
function perceive(obs) {               // 知覚：当たった点（車から見て x = 前、y = 左）→ いちばん遠くまで届いた光線で左右に分ける → 2 次式
  let pts = [], far = argMax(obs);
  for (let k = 0; k < NRAY; k++) { if (obs[k] >= 0.999) continue; let a = -RAY_FOV / 2 + RAY_FOV * k / (NRAY - 1), d = obs[k] * RAY_MAX; pts.push({ x: d * Math.cos(a), y: d * Math.sin(a), side: k > far ? 'L' : 'R', k }); }
  let fit1 = (side) => { let P = pts.filter((p) => p.side === side).map((p) => [p.x, p.y]), c = quadFit(P);
    if (c) { let keep = P.filter((p) => Math.abs(qAt(c, p[0]) - p[1]) < OUTLIER); if (keep.length >= 3 && keep.length < P.length) c = quadFit(keep); } return c; };   // 外れた点を除いてもう 1 回
  let L = fit1('L'), R = fit1('R');
  for (let p of pts) { let c = p.side === 'L' ? L : R; p.out = !!c && Math.abs(qAt(c, p.x) - p.y) > OUTLIER; }
  return { pts, L, R };
}
function plan13(per, hwGuess) {         // 計画：道のまん中の LD13 先 → 障害物の点が近ければ、空いている側へよける
  let mid = (x) => per.L && per.R ? (qAt(per.L, x) + qAt(per.R, x)) / 2 : per.L ? qAt(per.L, x) - hwGuess : per.R ? qAt(per.R, x) + hwGuess : 0;
  let ty = mid(LD13), obsPts = per.pts.filter((p) => p.out && p.x > 0 && p.x < 14 && Math.abs(p.y - mid(p.x)) < 2.5), shift = 0;
  if (obsPts.length) { let oy = meanOf(obsPts.map((p) => p.y - mid(p.x))); shift = oy > 0 ? -1.6 : 1.6; }
  return { tx: LD13, ty: ty + shift, mid, nObs: obsPts.length, ok: !!(per.L || per.R) };
}
function modularDl(tr, c) {
  let obs = raysOf(tr, c), per = perceive(obs), pl = plan13(per, tr.hw);
  lastPer = { per, pl, obs };
  return ppAngle(c.L, Math.atan2(pl.ty, pl.tx), Math.hypot(pl.tx, pl.ty));     // 制御：純追従法
}
// ---- エンドツーエンド
function expertDl(tr, c) { let probe = Object.assign({}, c); return ppSteer(probe, tr, LD13).dl; }
function e2eDl(tr, c, learn) { let o = raysOf(tr, c); if (learn && frameCount % 6 === 0 && X13.length < 6000) { X13.push(o); Y13.push([expertDl(tr, c) / DMAX]); } return clampv(mlpOut(net13, o)[0], -1, 1) * DMAX; }
function runner(tr, s0) { let c = trkStart(tr, s0, 0); c.v = V13; c.tau = 0.1; return { c, offs: 0, hits: 0, trail: [], errs: [] }; }
function restart13(sd) {
  seedRng(sd); net13 = mlpNew([NRAY, HID13, HID13, 1]); it13 = 0; X13 = []; Y13 = [];
  let t = courses[0], c = trkStart(t, 0, 0); c.v = V13; c.tau = 0.1;
  for (let k = 0; k < Math.round(t.len / V13 * 60); k++) { let r = ppSteer(c, t, LD13); if (k % 6 === 0) { X13.push(raysOf(t, c)); Y13.push([r.dl / DMAX]); } vehStep(c, r.dl, 0, 1 / 60); }
  newRun13();
}
function newRun13() { let t = courses[cSel]; mod13 = runner(t, 0); e2e13 = runner(t, t.len / 2); }
function stepRunner(R, tr, dl) {
  vehStep(R.c, dl, 0, 1 / 60); let q = trkNear(tr, R.c.x, R.c.y, R.c.hint); R.c.hint = q.i; R.errs.push(Math.abs(q.ey)); if (R.errs.length > 600) R.errs.shift();
  R.n = (R.n || 0) + 1; if (R.n % 3 === 0) { R.trail.push([R.c.x, R.c.y]); if (R.trail.length > 120) R.trail.shift(); }
  let hit = tr.obs && tr.obs.some((o) => Math.hypot(o[0] - R.c.x - Math.cos(R.c.th) * 1.35, o[1] - R.c.y - Math.sin(R.c.th) * 1.35) < o[2] + 1.0);
  if (Math.abs(q.ey) > tr.hw + 0.5 || hit) { if (hit) R.hits++; else R.offs++; let c = trkStart(tr, q.s + (hit ? 8 : 3), 0); c.v = V13; c.tau = 0.1; R.c = c; R.trail = []; }
}

function draw() {
  background(...BG);
  let tr = courses[cSel];
  hudTitle('部品に分けるか、まとめて学ぶか：モジュール式（青）⇔ エンドツーエンド（オレンジ）', '1 学習したコース　2 見たことのないコース　3 見たことのないコース + 障害物（いま ' + (cSel + 1) + '）　スペース 学習の一時停止' + (paused13 ? '（止めている）' : '') + '　T 学習をやり直す');
  if (!paused13 && cSel === 0 && it13 < 20000) for (let b = 0; b < PER_FRAME13; b++) { let idx = []; for (let q = 0; q < 32; q++) idx.push(rndInt(X13.length)); mlpTrain(net13, X13, Y13, idx, LR13); it13++; }
  stepRunner(e2e13, tr, e2eDl(tr, e2e13.c, cSel === 0 && !paused13));
  stepRunner(mod13, tr, modularDl(tr, mod13.c));
  let vw = fitView(tr, 20, 92, width - 500, height - 100);
  drawTrk(tr, vw, width, height);
  if (tr.obs) for (let o of tr.obs) { noStroke(); fill(...TAILR); circle(wX(vw, o[0]), wY(vw, o[1]), 2 * o[2] * vw.sc); }
  wPath(vw, mod13.trail, HEADC, 2, 150); wPath(vw, e2e13.trail, ORNG, 2, 150);
  drawVeh(vw, mod13.c, HEADC); drawVeh(vw, e2e13.c, ORNG);
  // ---- 右：モジュール式の頭の中（車から見た図：上 = 前）
  let x = width - 460, bx = x + 10, by = 100, bw = 420, bh = 300, s2 = 10, ox = bx + bw / 2, oy = by + bh - 20;
  panelBox(bx, by, bw, bh);
  note('モジュール式の途中の答え（車から見た図）', bx + 10, by + 20, INK, 14);
  if (lastPer) {
    let P = lastPer.per, toS = (px, py) => [ox - py * s2, oy - px * s2];
    insetDraw(bx, by + 26, bw, bh - 26, () => {
      for (let p of P.pts) { let s = toS(p.x, p.y); stroke(...HEADC, 50); strokeWeight(1); line(ox, oy, s[0], s[1]); noStroke(); fill(...(p.out ? TAILR : p.side === 'L' ? LANEY : MINT)); circle(s[0], s[1], 7); }
      for (let [c, col] of [[P.L, LANEY], [P.R, MINT]]) if (c) { let pts = []; for (let px = 0; px <= 24; px += 1) pts.push(toS(px, qAt(c, px))); stroke(...col); strokeWeight(2); polyline(pts); }
      let mp = []; for (let px = 0; px <= 20; px += 1) mp.push(toS(px, lastPer.pl.mid(px))); stroke(...INK, 120); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); polyline(mp); drawingContext.setLineDash([]);
      let t = toS(lastPer.pl.tx, lastPer.pl.ty); noStroke(); fill(...HEADC); circle(t[0], t[1], 12);
      fill(...INK); rect(ox - 5, oy - 9, 10, 18, 2);
    });
  }
  let ty = by + bh + 24;
  if (lastPer) {
    let P = lastPer.per, items = [['知覚：左の端', P.L ? 'OK' : '見えない', !!P.L], ['知覚：右の端', P.R ? 'OK' : '見えない', !!P.R], ['予測：障害物の点', lastPer.pl.nObs + ' 個' + (lastPer.pl.nObs ? ' → よける' : ''), true], ['計画：目標の点', lastPer.pl.ok ? fmtN(lastPer.pl.tx, 0) + ' m 先・左 ' + fmtN(lastPer.pl.ty, 1) + ' m' : 'まん中がわからない', lastPer.pl.ok]];
    items.forEach((it, i) => { note(it[0], x, ty + i * 20, DIMC, 13); note(it[1], x + 170, ty + i * 20, it[2] ? MINT : TAILR, 13); });
  }
  ty += 96;
  for (let [R, nm, col] of [[mod13, 'モジュール式', HEADC], [e2e13, 'エンドツーエンド（学習 ' + it13 + ' 回・データ ' + X13.length + ' 組）', ORNG]]) {
    note(nm, x, ty, col, 14); note('コースアウト ' + R.offs + ' 回　障害物にぶつかった ' + R.hits + ' 回　横ずれの平均 ' + fmtN(meanOf(R.errs), 2) + ' m', x, ty + 20, INK, 13); ty += 46;
  }
  note(cSel === 0 ? 'コース 1：エンドツーエンドはここで学ぶ（DAgger）' : 'コース ' + (cSel + 1) + '：エンドツーエンドは学ばない（見たことのない場面）', x, ty + 4, cSel === 0 ? DIMC : ORNG, 13);
  note('黄・緑の点 = 左・右の端、赤 = 端から外れた点（障害物）、青い丸 = 目標', x, ty + 24, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { cSel = +key - 1; newRun13(); }
  if (key === ' ') paused13 = !paused13;
  if (key === 't' || key === 'T') restart13(13 + frameCount);
  return false;
}

// やってみよう
// 1. コース 1 で 20 秒ほど学ばせてから 2 を押そう。どちらがよく走る？ 3 では？
// 2. モジュール式が失敗したとき、右の図のどこ（知覚・予測・計画）がおかしくなっている？
// 3. エンドツーエンドが失敗したとき、なぜ失敗したか説明できる？（途中の答えがない）
// 4. OUTLIER を 0.3 にすると、障害物でない点まで障害物になる？ モジュール式の弱点はどこ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pts = []; for (let x = 1; x < 20; x += 1.5) pts.push([x, 0.5 + 0.1 * x + 0.02 * x * x]);
  let c = quadFit(pts);
  check('知覚：放物線の上の点から 2 次式の係数（0.5, 0.1, 0.02）が戻る', c && near(c[0], 0.5, 1e-4) && near(c[1], 0.1, 1e-5) && near(c[2], 0.02, 1e-6));
  let cs = makeCourses(), keepSel = cSel; let run = (t, n) => { let R = runner(t, 0); for (let k = 0; k < n; k++) stepRunner(R, t, modularDl(t, R.c)); return R; };
  let r1 = run(cs[0], 1200), r2 = run(cs[1], 1200);
  check('モジュール式は学習なしで、コース 1 とコース 2 をそれぞれ 20 秒、はみ出さずに走る', r1.offs === 0 && r2.offs === 0);
  let r3 = run(cs[2], 2400);
  check('コース 3 の障害物を、40 秒でぶつからずによける', r3.hits === 0 && r3.offs === 0);
  rngPush(1313); let nb = mlpNew([NRAY, HID13, HID13, 1]), t = cs[0], cc = trkStart(t, 0, 0); cc.v = V13; cc.tau = 0.1; let X = [], Y = [];
  for (let k = 0; k < 1800; k++) { let r = ppSteer(cc, t, LD13); if (k % 6 === 0) { X.push(raysOf(t, cc)); Y.push([r.dl / DMAX]); } vehStep(cc, r.dl, 0, 1 / 60); }
  let L0 = mlpLoss(nb, X, Y); for (let s = 0; s < 150; s++) { let idx = []; for (let q = 0; q < 32; q++) idx.push(rndInt(X.length)); mlpTrain(nb, X, Y, idx, LR13); }
  check('エンドツーエンド：お手本のデータで 150 回学ぶと損失が下がる', mlpLoss(nb, X, Y) < L0);
  rngPop();
  let per = perceive(raysOf(cs[0], trkStart(cs[0], 30, 0)));
  check('途中の答えの形：左右の端は 3 つの係数、点は 32 個以下', (!per.L || per.L.length === 3) && (!per.R || per.R.length === 3) && per.pts.length <= NRAY);
  cSel = keepSel; lastPer = null;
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
