// ============================================
// 02 スタンレー法 ─ 前輪（前の車軸のまん中）から道までの横ずれ e と、道と車の向きのずれ ψ でハンドルを決める
//   δ = ψ − atan(k e / (ks + v))   （e は道の左が +。左にずれたら右へ切る）
// 速いほど atan の中が小さくなり、切り方が穏やかになる。緑 = スタンレー法、黄 = 純追従法（01、先読み一定）。同じ速さで同じコースを走る
// 横ずれに比例して切る点は P 制御と同じ考え方（PID はシリーズ 20 の 06）
// ↑↓ 速さ / ← → スタンレーの係数 k / D 2 台を大きくずらす（3 m・30°）/ スペース 一時停止 / R 最初から
// ============================================

const K_LIST = [0.5, 1, 2, 4, 8];       // ★ スタンレーの係数 k（← → で選ぶ）
const KS = 1;                           // ★ 遅いときに切りすぎないための足し算（m/s）
const LD2 = 8;                          // ★ くらべる純追従法の先読み距離（m）
const V_LIST2 = [5, 10, 15, 20, 25, 30];
const LAG2 = 0.15, DT2 = 1 / 60;        // ★ ハンドルの遅れ（s）
let tr2 = null, duo = [], kSel = 2, vSel2 = 2, paused2 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  tr2 = trkMake(11, 9, 90, 60, 0.22, 4.5);
  restart2();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart2() {
  duo = [['stanley', MINT, 'スタンレー法'], ['pp', LANEY, '純追従法']].map(([kind, col, name]) => {
    let c = trkStart(tr2, 0, 1.5); c.v = V_LIST2[vSel2]; c.tau = LAG2;
    return { kind, col, name, c, errs: [], trail: [], outs: 0, last: null };
  });
}
function step2() {
  for (let d of duo) {
    d.c.v = V_LIST2[vSel2];
    let r = d.kind === 'stanley' ? stanleySteer(d.c, tr2, K_LIST[kSel], KS) : ppSteer(d.c, tr2, LD2);
    d.last = r; vehStep(d.c, r.dl, 0, DT2);
    let f = frontOf(d.c), q = trkNear(tr2, f[0], f[1], -1 < r.near.i ? r.near.i : -1);
    d.errs.push(q.ey); if (d.errs.length > 600) d.errs.shift();
    if (frameCount % 3 === 0) { d.trail.push([d.c.x, d.c.y]); if (d.trail.length > 160) d.trail.shift(); }
    if (Math.abs(q.ey) > tr2.hw + 2) { d.outs++; let c = trkStart(tr2, q.s + 5, 0); c.v = d.c.v; c.tau = LAG2; d.c = c; d.trail = []; }
  }
}

function draw() {
  background(...BG);
  hudTitle('スタンレー法：前輪の横ずれと向きのずれでハンドルを決める', '↑↓ 速さ（いま ' + V_LIST2[vSel2] + ' m/s = ' + Math.round(V_LIST2[vSel2] * 3.6) + ' km/h）　← → 係数 k（いま ' + K_LIST[kSel] + '）　D 2 台を大きくずらす　スペース 一時停止　R 最初から');
  if (!paused2) step2();
  let vw = fitView(tr2, 20, 92, width - 500, height - 100);
  drawTrk(tr2, vw, width, height);
  for (let d of duo) wPath(vw, d.trail, d.col, 2, 150);
  for (let d of duo) drawVeh(vw, d.c, d.col);
  // ---- 右：スタンレーの車の拡大図（前輪・いちばん近い道の点・横ずれ e・向きのずれ ψ）
  let me = duo[0], px = width - 460, iw = 440, ih = 290, iy = 96, f = frontOf(me.c), sc = 10;
  panelBox(px, iy, iw, ih);
  let zv = { cx: px + iw / 2 - f[0] * sc, cy: iy + ih / 2 + 20 + f[1] * sc, sc };
  insetDraw(px + 1, iy + 1, iw - 2, ih - 2, () => {
    let q = me.last ? me.last.near : null;
    drawTrkLocal(tr2, zv, q ? q.i : 0, 60);
    drawVeh(zv, me.c, MINT);
    if (q) {
      let nx = tr2.px[q.i], ny = tr2.py[q.i];
      stroke(...TAILR); strokeWeight(3); line(wX(zv, f[0]), wY(zv, f[1]), wX(zv, nx), wY(zv, ny));
      stroke(...INK, 180); strokeWeight(1.5); line(wX(zv, f[0]), wY(zv, f[1]), wX(zv, f[0] + 8 * Math.cos(me.c.th)), wY(zv, f[1] + 8 * Math.sin(me.c.th)));
      stroke(...LANEY); line(wX(zv, f[0]), wY(zv, f[1]), wX(zv, f[0] + 8 * Math.cos(q.ang)), wY(zv, f[1] + 8 * Math.sin(q.ang)));
      stroke(...MINT); strokeWeight(2.5); line(wX(zv, f[0]), wY(zv, f[1]), wX(zv, f[0] + 6 * Math.cos(me.c.th + me.c.dl)), wY(zv, f[1] + 6 * Math.sin(me.c.th + me.c.dl)));
      noStroke(); fill(...TAILR); circle(wX(zv, nx), wY(zv, ny), 8);
    }
  });
  if (me.last) {
    let L = me.last, k = K_LIST[kSel], v = me.c.v;
    note('e = ' + fmtN(L.ef, 2) + ' m　ψ = ' + fmtN(toDeg(L.epsi), 1) + '°', px + 12, iy + 22, INK, 14);
    note('δ = ψ − atan(' + k + ' × ' + fmtN(L.ef, 2) + ' / (' + KS + ' + ' + fmtN(v, 0) + ')) = ' + fmtN(toDeg(stanleyAngle(L.epsi, L.ef, v, k, KS)), 1) + '°', px + 12, iy + 42, MINT, 14);
  }
  legend(px + 12, iy + ih - 50, [[TAILR, '横ずれ e（前輪 → 道のいちばん近い点）'], [LANEY, '道の向き（白 = 車の向き、緑 = 前輪の向き）']]);
  // ---- 横ずれのグラフ（どちらも前輪で測る）
  let g = { x: px + 40, y: iy + ih + 40, w: iw - 60, h: 170, x0: 0, x1: 600, y0: -4, y1: 4 };
  plotAxes(g, '最近の 10 秒', '前輪の横ずれ（m、左が +）', [], [-4, -2, 0, 2, 4]);
  for (let d of duo) drawCurve(g, d.errs, d.col, 2);
  let sy = g.y + g.h + 58;
  for (let d of duo) {
    let rms = Math.sqrt(meanOf(d.errs.map((e) => e * e)));
    note(d.name + (d.kind === 'pp' ? '（先読み ' + LD2 + ' m）' : '（k = ' + K_LIST[kSel] + '）') + '：横ずれ（RMS）' + fmtN(rms, 2) + ' m　はみ出し ' + d.outs + ' 回', px + 12, sy, d.col, 14); sy += 22;
  }
  note('スタンレー法は前輪を道に合わせる → カーブでも前輪は道の上', px + 12, sy + 8, DIMC, 13);
  note('純追従法は後ろの車軸の円弧 → 速いと先読みの長さが合わなくなる', px + 12, sy + 28, DIMC, 13);
  if (paused2) note('一時停止中', 30, height - 20, ORNG, 16);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) vSel2 = Math.min(V_LIST2.length - 1, vSel2 + 1);
  if (key === DOWN_ARROW) vSel2 = Math.max(0, vSel2 - 1);
  if (key === RIGHT_ARROW) kSel = Math.min(K_LIST.length - 1, kSel + 1);
  if (key === LEFT_ARROW) kSel = Math.max(0, kSel - 1);
  if (key === 'd' || key === 'D') for (let d of duo) { let a = d.c.th; d.c.x -= Math.sin(a) * 3; d.c.y += Math.cos(a) * 3; d.c.th = wrapAng(a + 0.5); }
  if (key === ' ') paused2 = !paused2;
  if (key === 'r' || key === 'R') restart2();
  return false;
}

// やってみよう
// 1. ↑ で速さを 30 m/s（108 km/h）まで上げよう。2 台の横ずれはどう変わる？
// 2. ← → で k を 0.5 と 8 にして D でずらす。戻り方のちがいは？ k が大きすぎると何が起きる？
// 3. KS を 0 にして、速さ 5 m/s で D。遅いときに切り方が急になるのはなぜ？（式の分母を見よう）
// 4. LD2 を速さに合わせて変える（例：0.5 × 速さ）と、純追従法はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('式の手計算：ψ = −0.1、e = 0.5、v = 10、k = 2、ks = 1 → δ = −0.1 − atan(1/11) = −0.19066', near(stanleyAngle(-0.1, 0.5, 10, 2, 1), -0.1906599, 1e-6));
  let t = trkMake(11, 9, 90, 60, 0.22, 4.5), c = trkStart(t, 40, 1.0); c.th = wrapAng(c.th + 0.2); c.v = 12;
  let r = stanleySteer(c, t, 2, 1), f = frontOf(c), bi = 0, bd = Infinity;
  for (let i = 0; i < t.n; i++) { let d = Math.hypot(t.px[i] - f[0], t.py[i] - f[1]); if (d < bd) { bd = d; bi = i; } }
  let a = t.ang[bi], e = -(f[0] - t.px[bi]) * Math.sin(a) + (f[1] - t.py[bi]) * Math.cos(a);
  check('コースの上でも：全部の点をさがした最近点から手で計算した δ と一致', near(r.dl, clampv(wrapAng(a - c.th) - Math.atan(2 * e / 13), -DMAX, DMAX), 1e-9));
  let s = vehNew(0, 0, 0.3, 10); s.y = 2 - WBASE * Math.sin(0.3); s.x = -WBASE * Math.cos(0.3); s.tau = LAG2;   // 前輪が y = 2 の位置、向き 0.3
  for (let k = 0; k < 900; k++) { let fr = frontOf(s); vehStep(s, stanleyAngle(-s.th, fr[1], s.v, 2, KS), 0, DT2); }
  check('まっすぐな道で前輪 2 m・向き 17° ずれて出発 → 15 秒後に前輪の横ずれ < 1 cm', Math.abs(frontOf(s)[1]) < 0.01 && Math.abs(s.th) < 0.01);
  let s2 = vehNew(0, 3, Math.PI / 2, 5); s2.tau = LAG2;
  for (let k = 0; k < 1500; k++) { let fr = frontOf(s2); vehStep(s2, stanleyAngle(wrapAng(-s2.th), fr[1], s2.v, 2, KS), 0, DT2); }
  check('向きが 90° ずれていても（道に直角）、25 秒で道に乗る（横ずれ < 5 cm）', Math.abs(frontOf(s2)[1]) < 0.05 && Math.abs(s2.th) < 0.05);
  let runV = (v) => { let d = trkStart(t, 0, 0); d.v = v; d.tau = LAG2; let mx = 0; for (let k = 0; k < 1200; k++) { let q = stanleySteer(d, t, 2, KS); vehStep(d, q.dl, 0, DT2); mx = Math.max(mx, Math.abs(q.ef)); } return mx; };
  check('コースを 15 m/s と 30 m/s で 20 秒：前輪の横ずれはいつも < 1 m', runV(15) < 1 && runV(30) < 1);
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
