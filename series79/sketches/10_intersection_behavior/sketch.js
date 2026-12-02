// ============================================
// 10 交差点のふるまい ─ 「止まる・ゆずる・進む」の状態機械（ステートマシン）。一時停止の交差点を下から上へわたる
// 横から来る車を等速で予測し、「重なる場所（交差点の自分の車線）」にいる時間の窓 [入る, 出る] を計算。自分がいま出たときの窓と、
// 安全の余裕 M 秒以上はなれていれば進む。進み始めてから相手が急に来たら：重なる場所の手前で止まれるなら強いブレーキ、もう入っていたら急いで出る
// スペース 急に来る速い車 / ↑↓ 横の車の速さ / M 安全の余裕 / R 最初から
// ============================================

const STOP_Y = -8, ZONE = [-3.5, 3.5];  // ★ 停止線の位置と、重なる場所（自分の車線の y の範囲、m）
const A_GO = 2.5, A_COMF = 2.5, A_EMG = 7, V_CRUISE = 10;   // ★ 発進・ふつうのブレーキ・強いブレーキ（m/s²）、ふだんの速さ
const M_LIST = [0.5, 1.5, 3];           // ★ 安全の余裕（秒）
const WAIT_MIN = 1.0;                   // ★ 停止線で止まる最低の時間（s）
const CLEN = 4.5;                       // 車の長さ
const STATES = ['走行', '停止線へ減速', '停止', '確認（ゆずる）', '進む', '強いブレーキ', '通過'];
let ego10 = null, cross10 = [], st10 = 0, stT = 0, mSel = 1, vCross = 11, t10 = 0, nextSpawn = 2, passes10 = 0, conflicts10 = 0, minGap10 = Infinity, visited10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  reset10(10);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset10(sd) { seedRng(sd); ego10 = { y: -45, v: V_CRUISE }; cross10 = []; st10 = 0; stT = 0; t10 = 0; nextSpawn = 1; passes10 = 0; conflicts10 = 0; minGap10 = Infinity; visited10 = [0]; }
function setState(s) { if (s !== st10) { st10 = s; stT = 0; visited10.push(s); } }
// ---- 時間の窓
function crossWindow(c) {              // 横の車が重なる場所（x が −3.5〜0）にいる時間 [入る, 出る]（今から何秒後）
  let v = Math.max(0.1, c.v);
  if (c.dir < 0) return [Math.max(0, c.x / v), (c.x + 3.5 + CLEN) / v];        // 右から左へ（前の端 x が減る）
  return [Math.max(0, (-3.5 - c.x) / v), (CLEN - c.x) / v];                     // 左から右へ
}
function timeToGo(d, v0, a, vmax) {    // 速さ v0 から加速度 a（上限 vmax）で距離 d を進む時間
  if (d <= 0) return 0; let tA = Math.max(0, (vmax - v0) / a), dA = v0 * tA + 0.5 * a * tA * tA;
  if (d <= dA) return (-v0 + Math.sqrt(v0 * v0 + 2 * a * d)) / a;
  return tA + (d - dA) / vmax;
}
function egoWindow(e) { return [timeToGo(ZONE[0] - e.y, e.v, A_GO, V_CRUISE), timeToGo(ZONE[1] + CLEN - e.y, e.v, A_GO, V_CRUISE)]; }
function windowsClear(e, cars, M) { let w = egoWindow(e); return cars.every((c) => { let q = crossWindow(c); return q[1] < 0 || q[1] + M < w[0] || q[0] > w[1] + M; }); }
function inZoneEgo(e) { return e.y > ZONE[0] && e.y - CLEN < ZONE[1]; }
function inZoneCar(c) { return c.dir < 0 ? (c.x < 0 && c.x + CLEN > -3.5) : (c.x > -3.5 && c.x - CLEN < 0); }
// ---- 1 歩：横の車 → 状態機械 → 自分の車
function step10(dt, M, spawn) {
  t10 += dt; stT += dt;
  if (spawn && t10 >= nextSpawn) { let dir = rnd() < 0.5 ? -1 : 1; cross10.push({ dir, x: dir < 0 ? 60 : -63.5, v: vCross * rndRange(0.8, 1.2) }); nextSpawn = t10 + rndRange(2.5, 7); }
  for (let c of cross10) c.x += c.dir * c.v * dt;
  cross10 = cross10.filter((c) => c.x > -70 && c.x < 70);
  let e = ego10, a = 0, dStop = STOP_Y - e.y;
  if (st10 === 0) { a = 0; if (dStop < e.v * e.v / (2 * A_COMF) + 1) setState(1); }
  else if (st10 === 1) { a = dStop > 0.05 ? -Math.min(A_EMG, e.v * e.v / (2 * Math.max(0.05, dStop))) : -A_EMG; if (e.v < 0.05) { e.v = 0; setState(2); } }
  else if (st10 === 2) { a = 0; e.v = 0; if (stT >= WAIT_MIN) setState(3); }
  else if (st10 === 3) { a = 0; e.v = 0; if (windowsClear(e, cross10, M)) setState(4); }
  else if (st10 === 4) {
    a = A_GO;
    if (!inZoneEgo(e) && e.y < ZONE[0] && !windowsClear(e, cross10, 0)) {         // 相手が急に来た：重なる場所の手前で止まれるか
      if (e.v * e.v / (2 * A_EMG) < ZONE[0] - e.y - 0.3) setState(5);
    }
    if (e.y - CLEN > ZONE[1]) setState(6);
  }
  else if (st10 === 5) { a = -A_EMG; if (e.v < 0.05) { e.v = 0; setState(3); } }
  else if (st10 === 6) { a = A_GO; if (e.y > 40) { passes10++; e.y = -45; e.v = V_CRUISE; setState(0); } }
  e.v = clampv(e.v + a * dt, 0, V_CRUISE); e.y += e.v * dt;
  let ez = inZoneEgo(e);
  for (let c of cross10) { if (ez && inZoneCar(c)) conflicts10++; if (ez || inZoneCar(c)) { let q = crossWindow(c); if (ez && q[0] > 0) minGap10 = Math.min(minGap10, q[0]); } }
}

function draw() {
  background(...BG);
  let M = M_LIST[mSel];
  hudTitle('交差点のふるまい：止まる・ゆずる・進む の状態機械と、相手の予測', 'スペース 急に来る速い車　↑↓ 横の車の速さ（いま ' + vCross + ' m/s）　M 安全の余裕（いま ' + M + ' 秒）　R 最初から');
  step10(1 / 60, M, true);
  // ---- 左：交差点
  let S = Math.min(height - 145, width - 560), sc = S / 70, vw = { cx: 30 + S / 2, cy: 100 + S / 2, sc };
  noStroke(); fill(...GROUNDC); rect(30, 100, S, S); fill(...ROADC); rect(wX(vw, -3.5), 100, 7 * sc, S); rect(30, wY(vw, 3.5), S, 7 * sc);
  fill(...LANEY, 60); rect(wX(vw, -3.5), wY(vw, ZONE[1]), 3.5 * sc, 7 * sc);
  stroke(...LANEY); strokeWeight(2); drawingContext.setLineDash([8, 8]); line(wX(vw, 0), 100, wX(vw, 0), wY(vw, 3.5)); line(wX(vw, 0), wY(vw, -3.5), wX(vw, 0), 100 + S); line(30, wY(vw, 0), wX(vw, -3.5), wY(vw, 0)); line(wX(vw, 3.5), wY(vw, 0), 30 + S, wY(vw, 0)); drawingContext.setLineDash([]);
  stroke(...EDGEC); strokeWeight(4); line(wX(vw, -3.5), wY(vw, STOP_Y), wX(vw, 0), wY(vw, STOP_Y));
  note('止まれ', wX(vw, -3.5) - 48, wY(vw, STOP_Y) + 5, EDGEC, 14);
  insetDraw(30, 100, S, S, () => {
    for (let c of cross10) drawVeh(vw, { x: c.x - c.dir * (CLEN - VEH_REAR), y: c.dir < 0 ? -1.75 : 1.75, th: c.dir < 0 ? Math.PI : 0, dl: 0, L: WBASE }, c.fast ? TAILR : [150, 156, 170]);
    drawVeh(vw, { x: -1.75, y: ego10.y - (CLEN - VEH_REAR), th: Math.PI / 2, dl: 0, L: WBASE }, [st10 === 5 ? 250 : 120, st10 === 5 ? 90 : 216, st10 === 5 ? 80 : 150]);
  });
  note('黄色の四角 = 重なる場所（自分の車線と横の道が重なる）', 30, 100 + S + 20, DIMC, 13);
  // ---- 右上：状態機械
  let x0 = 30 + S + 40, w0 = width - x0 - 30, pos = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 1]], bw = (w0 - 40) / 3, bh = 44;
  note('状態機械（いまの状態が光る）', x0, 118, INK, 15);
  let bx = (i) => x0 + pos[i][0] * (bw + 20), by = (i) => 132 + pos[i][1] * (bh + 26);
  stroke(...LINEC); strokeWeight(1.5);
  for (let [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 3], [4, 6], [6, 0]]) arrowLine(bx(a) + bw / 2, by(a) + bh / 2, bx(b) + bw / 2 + (bx(a) === bx(b) ? 0 : (bx(b) > bx(a) ? -bw / 2 : bw / 2)), by(b) + bh / 2 + (by(a) === by(b) ? 0 : (by(b) > by(a) ? -bh / 2 : bh / 2)), 7);
  STATES.forEach((nm, i) => { let on = i === st10; stroke(...(on ? LANEY : LINEC)); strokeWeight(on ? 3 : 1); fill(...(on ? [90, 76, 30] : PANEL)); rect(bx(i), by(i), bw, bh, 8); note(nm, bx(i) + 10, by(i) + 28, on ? LANEY : INK, 14); });
  // ---- 右下：時間の窓
  let g = { x: x0 + 30, y: 380, w: w0 - 40, h: 150, x0: 0, x1: 10, y0: 0, y1: 1 };
  plotAxes(g, '今から何秒後', '重なる場所にいる時間の窓（緑 = 自分がいま出たら、灰・赤 = 横の車）', [0, 2, 4, 6, 8, 10], []);
  let ew = egoWindow(st10 >= 2 && st10 <= 3 ? ego10 : { y: STOP_Y, v: 0 }), rows = cross10.filter((c) => crossWindow(c)[1] > 0).slice(0, 5);
  noStroke(); fill(...MINT, 200); rect(gX(g, ew[0]), g.y + 10, gX(g, ew[1]) - gX(g, ew[0]), 18, 4);
  fill(...MINT, 60); rect(gX(g, ew[0] - M), g.y + 10, gX(g, ew[1] + M) - gX(g, ew[0] - M), 18, 4);
  rows.forEach((c, k) => { let q = crossWindow(c), bad = !(q[1] + M < ew[0] || q[0] > ew[1] + M); fill(...(bad ? TAILR : DIMC)); rect(gX(g, q[0]), g.y + 36 + k * 22, Math.max(2, gX(g, q[1]) - gX(g, q[0])), 16, 4); });
  let ty = g.y + g.h + 50;
  note(st10 === 3 ? (windowsClear(ego10, cross10, M) ? '窓が重ならない → 進む' : '窓が余裕 ' + M + ' 秒の中で重なる → ゆずって待つ') : '状態：' + STATES[st10], x0, ty, st10 === 5 ? TAILR : LANEY, 16);
  note('わたった回数 ' + passes10 + '　重なる場所で同時にいたコマ ' + conflicts10, x0, ty + 26, INK, 13);
  note('いちばん近いすれ違い（時間）' + (isFinite(minGap10) ? fmtN(minGap10, 1) + ' 秒' : '—'), x0, ty + 46, INK, 13);
  note('止まれる距離 = v² / (2 × ブレーキの強さ)', x0, ty + 72, DIMC, 13);
  note('いま ' + fmtN(ego10.v, 1) + ' m/s → ふつう ' + fmtN(ego10.v ** 2 / (2 * A_COMF), 1) + ' m、強い ' + fmtN(ego10.v ** 2 / (2 * A_EMG), 1) + ' m', x0, ty + 92, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') cross10.push({ dir: -1, x: 45, v: 18, fast: true });
  if (key === UP_ARROW) vCross = Math.min(18, vCross + 1);
  if (key === DOWN_ARROW) vCross = Math.max(4, vCross - 1);
  if (key === 'm' || key === 'M') mSel = (mSel + 1) % M_LIST.length;
  if (key === 'r' || key === 'R') reset10(10);
  return false;
}

// やってみよう
// 1. 自分の車が「確認（ゆずる）」で待っている間、右下の窓の図はどう動く？ 進むのは窓がどうなったとき？
// 2. 車が進み始めた直後にスペース（急に来る速い車）。強いブレーキになる？ もう重なる場所に入っていたら？
// 3. M で余裕を 0.5 秒にすると待つ時間は短くなる。でも、すれ違いの近さはどうなる？
// 4. 「確認」で相手が止まってゆずってくれる場合を考えて、状態を 1 つ足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let e = { y: 0, v: 12 }, d = 0; while (e.v > 0) { let v0 = e.v; e.v = Math.max(0, e.v - 3 / 600); d += (v0 + e.v) / 2 / 600; }
  check('止まれる距離：12 m/s から 3 m/s² のブレーキ → v²/(2a) = 24 m（数値で < 1 cm）', Math.abs(d - 24) < 0.01);
  let w = crossWindow({ dir: -1, x: 20, v: 10 });
  check('時間の窓の手計算：右 20 m・10 m/s → [2.0, 2.8] 秒', near(w[0], 2, 1e-12) && near(w[1], 2.8, 1e-12));
  check('発進の時間：止まった所から 2.5 m/s² で 4.5 m → √(2 × 4.5 / 2.5) 秒', near(timeToGo(4.5, 0, 2.5, 10), Math.sqrt(9 / 2.5), 1e-12));
  let save = [ego10, cross10, st10, stT, t10, nextSpawn, passes10, conflicts10, minGap10, visited10];
  reset10(1); for (let k = 0; k < 15 * 60; k++) step10(1 / 60, 1.5, false);
  let order = [0, 1, 2, 3, 4, 6].every((s, i, a) => i === 0 || visited10.indexOf(s) > visited10.indexOf(a[i - 1]));
  check('横の車がいないとき：走行 → 減速 → 停止 → 確認 → 進む → 通過 の順で、15 秒以内にわたる', order && passes10 >= 1);
  reset10(1); cross10 = [{ dir: -1, x: 60, v: 10 }]; let egoIn = -1, carOut = -1;
  for (let k = 0; k < 15 * 60; k++) { step10(1 / 60, 1.5, false); if (egoIn < 0 && inZoneEgo(ego10)) egoIn = t10; if (carOut < 0 && cross10.length && cross10[0].x + 3.5 + CLEN < 0) carOut = t10; }
  check('横の車が来るとき：その車が重なる場所を出てから入る（ゆずる）', carOut > 0 && egoIn > carOut);
  reset10(3); for (let k = 0; k < 30 * 60; k++) step10(1 / 60, 1.5, true);
  check('ランダムな横の車で 30 秒：重なる場所に同時にいることがない', conflicts10 === 0 && passes10 >= 1);
  reset10(1); ego10 = { y: -11, v: 5 }; st10 = 4; cross10 = [{ dir: -1, x: 14, v: 14 }]; let stopY = null;
  for (let k = 0; k < 4 * 60; k++) { step10(1 / 60, 1.5, false); if (st10 === 3 && stopY === null) stopY = ego10.y; }
  check('進み始めてから速い車が急に来た：強いブレーキで重なる場所の手前に止まる', stopY !== null && stopY < ZONE[0]);
  [ego10, cross10, st10, stT, t10, nextSpawn, passes10, conflicts10, minGap10, visited10] = save;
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
