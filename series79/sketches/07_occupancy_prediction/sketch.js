// ============================================
// 07 上から見た地図で予測する ─ BEV（真上から見た図）の占有格子。0.5 m の升目ごとに「t 秒後にそこに車がいる確率」を色で表す
// まわりの車の未来を、速さのゆらぎと「車線を変えるかも」をふくめて 200 通りずつ引き（モンテカルロ）、車の形が升目にかかった割合 = 確率
// 何台かの車の確率は 1 − Π(1 − pᵢ)（どれか 1 台でもいる確率）。自分の車の予定の場所の確率 = ぶつかる危なさ
// （カメラの画像から BEV を作る方法はシリーズ 72 の 10、占有格子そのものはシリーズ 72 の 07）
// 1 2 3 何秒後（1・2・3 秒）/ A 3 つを重ねる / L 自分の車線変更の予定 あり ⇔ なし / ↑↓ 車線変更する確率 / スペース 一時停止 / R 別の場面
// ============================================

const CELL = 0.5, GX7 = 160, GY7 = 21;  // ★ 升目の大きさ（m）と数（80 m × 10.5 m）
const N_SAMP = 200;                     // ★ 1 台あたりの未来の数
const SIG_A = 0.8;                      // ★ 加速度のゆらぎ（m/s²）
const PLC_LIST = [0, 0.1, 0.3, 0.6];    // ★ 3 秒のうちに車線を変える確率
let hz7 = 2, overlay7 = false, egoLC = false, plcSel = 2, paused7 = false, seed7 = 7, others7 = [], occ7 = null, imgs7 = [null, null, null], t7 = 0, risk7 = [0, 0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset7(seed7);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset7(sd) {
  seedRng(sd); others7 = [];
  for (let i = 0; i < 5; i++) others7.push({ x: 22 + i * 11 + rndRange(-2, 2), lane: (i + rndInt(2)) % 3, vrel: rndRange(-2.5, 2.5), col: [rndRange(110, 220), rndRange(110, 220), rndRange(110, 220)] });
  others7[0].lane = 1; others7[0].x = 30; others7[0].vrel = -1.5;   // 自分の前の、少し遅い車
  refresh7();
}
// ---- 1 台の未来を引く：等速 + 加速度のゆらぎ、確率 plc で隣の車線へ（2 秒かけて）
function sampleFuture(o, plc, sigA, hs) {
  let a = randn() * sigA, lc = rnd() < plc, dir = o.lane === 0 ? 1 : o.lane === 2 ? -1 : (rnd() < 0.5 ? -1 : 1), t0 = rnd() * 1.5, out = [];
  for (let h of hs) {
    let x = o.x + o.vrel * h + 0.5 * a * h * h, u = lc ? clampv((h - t0) / 2, 0, 1) : 0, s = u * u * (3 - 2 * u);
    out.push([x, 1.75 + 3.5 * (o.lane + dir * s)]);
  }
  return out;
}
function stampCar(grid, x, y, w) {      // 車の形（4.5 × 1.8 m）にかかる升目に w を足す
  let i0 = Math.max(0, Math.ceil((x - 2.25) / CELL - 0.5)), i1 = Math.min(GX7 - 1, Math.floor((x + 2.25) / CELL - 0.5));
  let j0 = Math.max(0, Math.ceil((y - 0.9) / CELL - 0.5)), j1 = Math.min(GY7 - 1, Math.floor((y + 0.9) / CELL - 0.5));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) grid[j * GX7 + i] += w;
}
function occOne(o, plc, sigA, n, hs) {  // 1 台の確率の格子（各 hs ごと）
  let gs = hs.map(() => new Float64Array(GX7 * GY7));
  for (let s = 0; s < n; s++) { let f = sampleFuture(o, plc, sigA, hs); f.forEach((p, k) => stampCar(gs[k], p[0], p[1], 1 / n)); }
  return gs;
}
function occUnion(list) {               // 1 − Π(1 − pᵢ)
  let out = new Float64Array(list[0].length).fill(1);
  for (let g of list) for (let c = 0; c < g.length; c++) out[c] *= 1 - clampv(g[c], 0, 1);
  for (let c = 0; c < out.length; c++) out[c] = 1 - out[c];
  return out;
}
function egoPlan(h) { let u = egoLC ? clampv((h - 0.5) / 2, 0, 1) : 0, s = u * u * (3 - 2 * u); return [10, 1.75 + 3.5 * (1 + s)]; }   // 自分は格子の中では x = 10 m に止まって見える
function refresh7() {
  rngPush(9000 + seed7 * 31 + Math.floor(t7 * 10));
  let hs = [1, 2, 3], per = others7.map((o) => occOne(o, PLC_LIST[plcSel], SIG_A, N_SAMP, hs));
  occ7 = hs.map((_, k) => occUnion(per.map((g) => g[k])));
  rngPop();
  risk7 = hs.map((h, k) => { let e = egoPlan(h), g = new Float64Array(GX7 * GY7); stampCar(g, e[0], e[1], 1); let m = 0; for (let c = 0; c < g.length; c++) if (g[c] > 0) m = Math.max(m, occ7[k][c]); return m; });
  imgs7 = [null, null, null];
}
function heatImg(k) {
  if (imgs7[k]) return imgs7[k];
  let im = createImage(GX7, GY7), col = [HEADC, LANEY, TAILR][k]; im.loadPixels();
  for (let j = 0; j < GY7; j++) for (let i = 0; i < GX7; i++) { let p = occ7[k][j * GX7 + i], q = ((GY7 - 1 - j) * GX7 + i) * 4; im.pixels[q] = col[0]; im.pixels[q + 1] = col[1]; im.pixels[q + 2] = col[2]; im.pixels[q + 3] = 230 * Math.sqrt(clampv(p, 0, 1)); }
  im.updatePixels(); imgs7[k] = im; return im;
}

function draw() {
  background(...BG);
  hudTitle('上から見た地図で予測する：占有格子（BEV）で「t 秒後にそこに車がいる確率」', '1 2 3 何秒後（いま ' + hz7 + ' 秒）　A 重ねる ' + (overlay7 ? 'オン' : 'オフ') + '　L 自分の車線変更 ' + (egoLC ? 'あり' : 'なし') + '　↑↓ まわりの車が車線を変える確率（いま ' + Math.round(PLC_LIST[plcSel] * 100) + '%）　スペース 一時停止　R 別の場面');
  if (!paused7) {                        // まわりの車を動かし、0.5 秒ごとに予測し直す
    t7 += 1 / 60; for (let o of others7) { o.x += o.vrel / 60; if (o.x < -6) o.x += 92; if (o.x > 86) o.x -= 92; if (o.lane === 1 && o.x < 20 && o.x > 0 && o.vrel < 0.5) o.vrel = 1.5; }   // 自分の前に近づきすぎた車は加速して離れる
    if (frameCount % 30 === 0) refresh7();
  }
  let sc = Math.min((width - 80) / 80, 14), vw = { cx: 40, cy: 150 + 10.5 * sc, sc };
  noStroke(); fill(...ROADC); rect(wX(vw, 0), wY(vw, 10.5), 80 * sc, 10.5 * sc);
  stroke(...LINEC, 120); strokeWeight(1); for (let i = 0; i <= GX7; i += 2) line(wX(vw, i * CELL), wY(vw, 0), wX(vw, i * CELL), wY(vw, 10.5));
  for (let j = 0; j <= GY7; j++) line(wX(vw, 0), wY(vw, j * CELL), wX(vw, 80), wY(vw, j * CELL));
  stroke(...EDGEC); strokeWeight(2); line(wX(vw, 0), wY(vw, 0), wX(vw, 80), wY(vw, 0)); line(wX(vw, 0), wY(vw, 10.5), wX(vw, 80), wY(vw, 10.5));
  stroke(...LANEY); drawingContext.setLineDash([10, 10]); for (let yy of [3.5, 7]) line(wX(vw, 0), wY(vw, yy), wX(vw, 80), wY(vw, yy)); drawingContext.setLineDash([]);
  noSmooth(); for (let k of overlay7 ? [2, 1, 0] : [hz7 - 1]) image(heatImg(k), wX(vw, 0), wY(vw, 10.5), 80 * sc, 10.5 * sc); smooth();
  for (let o of others7) drawVeh(vw, { x: o.x - 1.35, y: 1.75 + 3.5 * o.lane, th: 0, dl: 0, L: WBASE }, o.col);
  drawVeh(vw, { x: 10 - 1.35, y: 5.25, th: 0, dl: 0, L: WBASE }, [230, 232, 236]);
  for (let h of [1, 2, 3]) { let e = egoPlan(h), x = wX(vw, e[0] - 2.25 + 0), y = wY(vw, e[1] + 0.9); noFill(); stroke(...INK, 200); strokeWeight(1.5); drawingContext.setLineDash([4, 4]); rect(x + (h * 0), y, 4.5 * sc, 1.8 * sc); drawingContext.setLineDash([]); if (h === 3 || egoLC) note(h + ' 秒後', x, y - 4, INK, 11); }
  note('白い点線の四角 = 自分の予定の場所（いっしょに流れる目で見ているので、自分は止まって見える）', 40, 140, DIMC, 13);
  // ---- 下：数で見る
  let y = wY(vw, 0) + 50;
  legend(40, y, [[HEADC, '1 秒後にいる確率'], [LANEY, '2 秒後'], [TAILR, '3 秒後（濃いほど確率が高い）']]);
  note('自分の予定の場所に、だれかがいる確率（ぶつかる危なさ）', 420, y, INK, 15);
  risk7.forEach((r, k) => { let bx = 420, by = y + 18 + k * 30; noStroke(); fill(...PANEL); rect(bx, by, 400, 20, 4); fill(...[HEADC, LANEY, TAILR][k]); rect(bx, by, 400 * clampv(r, 0, 1), 20, 4); note((k + 1) + ' 秒後 ' + fmtN(r * 100, 0) + '%', bx + 410, by + 15, INK, 14); });
  let msg = risk7[2] > 0.2 ? '3 秒後が危ない → 速さを落とすか、予定を変えよう（L）' : '予定の場所は 3 秒後まで空いていそう';
  note(msg, 420, y + 120, risk7[2] > 0.2 ? TAILR : MINT, 15);
  let spread = [0, 1, 2].map((k) => { let c = 0; for (let v of occ7[k]) if (v > 0.05) c++; return c; });
  note('確率 5% より大きい升目の数：1 秒後 ' + spread[0] + '、2 秒後 ' + spread[1] + '、3 秒後 ' + spread[2] + '（先ほど広がる = 不確かさが増える）', 40, y + 160, DIMC, 13);
  note('どの升目も 200 通りの未来のうち、車がかかった割合。全部の車を合わせると 1 − Π(1 − pᵢ)', 40, y + 180, DIMC, 13);
  if (paused7) note('一時停止中', width - 200, 120, ORNG, 16);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { hz7 = +key; overlay7 = false; }
  if (key === 'a' || key === 'A') overlay7 = !overlay7;
  if (key === 'l' || key === 'L') { egoLC = !egoLC; refresh7(); }
  if (key === UP_ARROW) { plcSel = Math.min(PLC_LIST.length - 1, plcSel + 1); refresh7(); }
  if (key === DOWN_ARROW) { plcSel = Math.max(0, plcSel - 1); refresh7(); }
  if (key === ' ') paused7 = !paused7;
  if (key === 'r' || key === 'R') { seed7++; reset7(seed7); }
  return false;
}

// やってみよう
// 1. 1 2 3 で切りかえて、確率の雲が先ほどどう広がるかを見よう。どうして広がる？
// 2. ↓ で車線を変える確率を 0% にすると、雲の形は？ 60% では？
// 3. L で自分の車線変更を予定すると、危なさの数はどう変わる？ 変えないときとくらべよう
// 4. N_SAMP を 20 にすると、地図はどうなる？（少ない数で確率を測ると、ざらざらする）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(707);
  let o = { x: 30, lane: 1, vrel: 1.5 }, gs = occOne(o, 0.3, SIG_A, 100, [1, 2, 3]);
  check('どの升目の確率も 0〜1', gs.every((g) => g.every((v) => v >= -1e-12 && v <= 1 + 1e-12)));
  let pm = new Float64Array(GX7 * GY7); for (let s = 0; s < 100; s++) { let f = sampleFuture(o, 0.3, SIG_A, [2]); let i = Math.floor(f[0][0] / CELL), j = Math.floor(f[0][1] / CELL); if (i >= 0 && j >= 0 && i < GX7 && j < GY7) pm[j * GX7 + i] += 1 / 100; }
  check('車を点として数えると、格子の合計 = 1（全部の未来が格子の中）', near(sumOf(pm), 1, 1e-9));
  let det = occOne(o, 0, 0, 10, [2])[0], exact = new Float64Array(GX7 * GY7); stampCar(exact, 33, 5.25, 1);
  check('ゆらぎ 0・車線変更 0 なら、等速の予測の車の形そのもの（0 か 1）', det.every((v, c) => near(v, exact[c], 1e-9)) && sumOf(exact) > 20);
  let o2 = { x: 34, lane: 2, vrel: -1 }, g2 = occOne(o2, 0.5, SIG_A, 100, [2])[0], u = occUnion([gs[1], g2]), ok = true;
  for (let c = 0; c < u.length; c++) if (u[c] < Math.max(gs[1][c], g2[c]) - 1e-12 || u[c] > Math.min(1, gs[1][c] + g2[c]) + 1e-12) ok = false;
  check('合わせた確率 1 − Π(1 − pᵢ)：どの升目でも max(pᵢ) 以上、min(1, Σpᵢ) 以下', ok);
  let cnt = (g) => g.filter((v) => v > 0.05).length;
  check('3 秒後の雲は 1 秒後より広い（確率 5% より大きい升目が多い）', cnt(gs[2]) > cnt(gs[0]));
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
