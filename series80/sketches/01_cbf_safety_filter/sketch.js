// ============================================
// 01 安全フィルタ（制御バリア関数）─ ロボットへの命令を、障害物にぶつからない範囲に「最小限だけ」直す。
// ロボットは向きをもつ二輪車（ユニサイクル）。体の少し前の点 p（黄色い点）を動かす速度 u を命令にすると、ふつうの式で扱える。
// 障害物ごとに h = |p − c|² − R²（外にいれば正）。条件「ḣ + α·h ≥ 0」= 「2(p − c)·u ≥ −α·h」を満たす u のうち、
// もとの命令 u₀ にいちばん近いものを選ぶ（2 次計画。制約 1 本なら閉じた式、何本でも 2 次元なので総当たりで正確に解ける）
// 制約つき最適化そのもの（KKT 条件・ペナルティ法と障壁法）はシリーズ 49 の 10・11 へ
// マウス 目標（クリックで手動、A で自動の 8 の字）/ ↑↓ α（どこまで近づいてよいか）/ N マウスの位置に障害物を足す / C 障害物を元に戻す
// F フィルタ あり ⇔ なし / R ロボットを最初の位置へ
// ============================================

const ALPHAS = [0.5, 1, 2, 4, 8];        // ★ α の候補（大きいほど障害物のぎりぎりまで速く近づく）
const LOOK = 0.3, BODY_R = 0.25;         // ★ 前の点までの長さ L と、ロボットの体の半径（m）
const UMAX = 1.5, KP1 = 1.6, WMAX = 4;   // ★ 命令の速さの上限（m/s）、目標へ寄せる強さ、回る速さの上限（rad/s）
const AW = 10, AH = 6.25, PXM = 72, OX = 30, OY = 110;   // 部屋の大きさ（m）と画面での置き場所
const OBS0 = [[3.2, 2.2, 0.6], [6.6, 3.9, 0.7], [5.0, 3.1, 0.35]];   // ★ 最初の障害物 [x, y, 半径]
let obs1 = [], rob = null, aIdx = 2, filterOn = true, autoT = true, tgt = [8, 3], tAuto = 0, hist1 = [], hits1 = 0, last1 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  obs1 = OBS0.map((o) => o.slice()); resetRobot();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetRobot() { rob = { x: 1.0, y: 3.1, th: 0 }; hist1 = []; hits1 = 0; tAuto = 0; }
function lookPt(r) { return [r.x + LOOK * Math.cos(r.th), r.y + LOOK * Math.sin(r.th)]; }
function consFor(p, obs, al) {           // 障害物ごとの制約 a·u ≥ b（a = 2(p − c)、b = −α h）。R は体と前の点の分だけ太らせる
  return obs.map((o) => { let R = o[2] + BODY_R + LOOK, dx = p[0] - o[0], dy = p[1] - o[1]; return { a: [2 * dx, 2 * dy], b: -al * (dx * dx + dy * dy - R * R), h: dx * dx + dy * dy - R * R }; });
}
function nominalU(p, t) {                // もとの命令：目標へまっすぐ（速さに上限）
  let u = [KP1 * (t[0] - p[0]), KP1 * (t[1] - p[1])], s = Math.hypot(u[0], u[1]);
  if (s > UMAX) { u[0] *= UMAX / s; u[1] *= UMAX / s; }
  return u;
}
function safeU(u0, cons) {               // 安全フィルタ：制約を満たす中で u0 にいちばん近い u
  if (cons.length === 1) return projHalf(u0, cons[0].a, cons[0].b);
  return projPolyQP(u0, cons) || [0, 0];
}
function autoTarget(t) { return [5 + 3.6 * Math.sin(t * 0.25), 3.1 + 1.9 * Math.sin(t * 0.5)]; }   // 8 の字
function uniStep(r, u, dt) {             // 前の点の速度 u → 二輪車の前進の速さ v と回る速さ ω
  let c = Math.cos(r.th), s = Math.sin(r.th), v = c * u[0] + s * u[1], w = clampv((-s * u[0] + c * u[1]) / LOOK, -WMAX, WMAX);
  r.x = clampv(r.x + v * c * dt, 0, AW); r.y = clampv(r.y + v * s * dt, 0, AH); r.th += w * dt;
  if (r.th > Math.PI) r.th -= 2 * Math.PI; if (r.th < -Math.PI) r.th += 2 * Math.PI;
}
function clearance(r, obs) { let m = Infinity; for (let o of obs) m = Math.min(m, Math.hypot(r.x - o[0], r.y - o[1]) - o[2] - BODY_R); return m; }
function simStep(r, t, useF, obs, al, dt) {   // 1 コマ。戻り値 {u0, u, cons}
  let p = lookPt(r), cons = consFor(p, obs, al), u0 = nominalU(p, t), u = useF ? safeU(u0, cons) : u0;
  let before = { x: r.x, y: r.y, th: r.th }; uniStep(r, u, dt);
  let hit = false;
  if (clearance(r, obs) < 0) { r.x = before.x; r.y = before.y; r.th = before.th; hit = true; }   // フィルタなしでぶつかったら、そこで止まる
  return { u0, u, cons, hit };
}

function draw() {
  navyBoard();
  hudTitle('安全フィルタ（制御バリア関数）：命令を、ぶつからない範囲に最小限だけ直す', 'マウス 目標（クリックで手動、A で自動の 8 の字）　↑↓ α　N 障害物を足す　C 障害物を元に戻す　F フィルタ あり ⇔ なし　R ロボットを最初の位置へ');
  let al = ALPHAS[aIdx];
  if (autoT) { tAuto += 1 / 60; tgt = autoTarget(tAuto); }
  else if (mouseX > OX && mouseX < OX + AW * PXM && mouseY > OY && mouseY < OY + AH * PXM && mouseIsPressed) tgt = [(mouseX - OX) / PXM, AH - (mouseY - OY) / PXM];
  last1 = simStep(rob, tgt, filterOn, obs1, al, 1 / 60); if (last1.hit) hits1++;
  let corr = Math.hypot(last1.u[0] - last1.u0[0], last1.u[1] - last1.u0[1]);
  hist1.push([clearance(rob, obs1), corr]); if (hist1.length > 600) hist1.shift();
  // ---- 部屋
  let sx = (x) => OX + x * PXM, sy = (y) => OY + (AH - y) * PXM;
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(OX, OY, AW * PXM, AH * PXM, 6);
  for (let o of obs1) {
    hazardRect(sx(o[0]) - o[2] * PXM, sy(o[1]) - o[2] * PXM, o[2] * 2 * PXM, o[2] * 2 * PXM, AMB, 12, true);
    noFill(); stroke(...AMB); strokeWeight(3); circle(sx(o[0]), sy(o[1]), o[2] * 2 * PXM);
    stroke(...AMB, 110); strokeWeight(1); let R = o[2] + BODY_R + LOOK, n = 48;
    for (let k = 0; k < n; k += 2) line(sx(o[0] + R * Math.cos(k / n * 2 * Math.PI)), sy(o[1] + R * Math.sin(k / n * 2 * Math.PI)), sx(o[0] + R * Math.cos((k + 1) / n * 2 * Math.PI)), sy(o[1] + R * Math.sin((k + 1) / n * 2 * Math.PI)));
  }
  stroke(...SKY); strokeWeight(2); noFill(); let tx = sx(tgt[0]), ty = sy(tgt[1]); line(tx - 9, ty, tx + 9, ty); line(tx, ty - 9, tx, ty + 9); circle(tx, ty, 14);
  let p = lookPt(rob), px = sx(p[0]), py = sy(p[1]), k = 0.9 * PXM;
  fill(...INK, 230); stroke(...BG); strokeWeight(2); circle(sx(rob.x), sy(rob.y), BODY_R * 2 * PXM);
  stroke(...BG); strokeWeight(3); line(sx(rob.x), sy(rob.y), px, py);
  noStroke(); fill(...AMB); circle(px, py, 9);
  stroke(...AMB); strokeWeight(3); let e0 = [px + last1.u0[0] * k, py - last1.u0[1] * k]; dashLine(px, py, e0[0], e0[1], 7, 5); arrowLine(e0[0] - (e0[0] - px) * 0.01, e0[1] - (e0[1] - py) * 0.01, e0[0], e0[1], 11);
  stroke(...GRN); strokeWeight(4); arrowLine(px, py, px + last1.u[0] * k, py - last1.u[1] * k, 12);
  legend(OX + 12, OY + AH * PXM + 24, [[AMB, 'もとの命令 u₀（点線）', true], [GRN, '安全フィルタを通した命令 u（実線）'], [AMB, '障害物（しま）と、前の点が入ってはいけない円（細い点線）', true]]);
  // ---- 右の数字とグラフ
  let rx = 790; panelBox(rx, 110, 460, 200);
  let act = last1.cons.filter((c) => Math.abs(dot2(c.a, last1.u) - c.b) < 1e-7 && filterOn && corr > 1e-9).length;
  note('α = ' + al + '　　フィルタ ' + (filterOn ? 'あり' : 'なし（ぶつかると止まる）'), rx + 16, 140, INK, 16);
  note('直した大きさ |u − u₀| = ' + fmtN(corr, 3) + ' m/s', rx + 16, 170, INK, 15);
  note('効いている制約（等号）の数 = ' + act + ' / ' + obs1.length, rx + 16, 196, INK, 15);
  note('いちばん近い障害物までのすき間 = ' + fmtN(clearance(rob, obs1), 3) + ' m', rx + 16, 222, INK, 15);
  note('ぶつかった回数 = ' + hits1, rx + 16, 248, hits1 ? CORAL : INK, 15);
  note('制約：2(p − c)·u ≥ −α·h　（h = |p − c|² − R²）', rx + 16, 284, AMB, 14);
  let g = { x: rx + 40, y: 360, w: 420, h: 150, x0: 0, x1: 600, y0: 0, y1: 2 };
  plotAxes(g, '最後の 10 秒', 'すき間（m）：0 より下はぶつかっている', [], [0, 1, 2]);
  drawCurve(g, hist1.map((h) => clampv(h[0], 0, 2)), GRN, 2);
  let g2 = { x: rx + 40, y: 560, w: 420, h: 120, x0: 0, x1: 600, y0: 0, y1: 3 };
  plotAxes(g2, '最後の 10 秒', '直した大きさ |u − u₀|（m/s）', [], [0, 1.5, 3]);
  drawCurve(g2, hist1.map((h) => h[1]), AMB, 2);
  note('α が小さい → 遠くから早めにゆるめる。大きい → ぎりぎりまで速く近づく', rx, 735, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  if (mouseX > OX && mouseX < OX + AW * PXM && mouseY > OY && mouseY < OY + AH * PXM) { autoT = false; tgt = [(mouseX - OX) / PXM, AH - (mouseY - OY) / PXM]; }
}
function keyPressed() {
  if (key === UP_ARROW) aIdx = Math.min(ALPHAS.length - 1, aIdx + 1);
  if (key === DOWN_ARROW) aIdx = Math.max(0, aIdx - 1);
  if (key === 'a' || key === 'A') autoT = !autoT;
  if (key === 'f' || key === 'F') filterOn = !filterOn;
  if (key === 'c' || key === 'C') obs1 = OBS0.map((o) => o.slice());
  if (key === 'r' || key === 'R') resetRobot();
  if ((key === 'n' || key === 'N') && obs1.length < 7) {
    let x = clampv((mouseX - OX) / PXM, 0.5, AW - 0.5), y = clampv(AH - (mouseY - OY) / PXM, 0.5, AH - 0.5);
    if (Math.hypot(x - rob.x, y - rob.y) > 1.4) obs1.push([x, y, 0.4]);     // ロボットの真上には置かない
  }
  return false;
}

// やってみよう
// 1. F でフィルタを切ると、8 の字の途中でぶつかって止まる。入れると、どこでどれだけ命令が直される？
// 2. α を 0.5 と 8 でくらべよう。障害物のそばを通るときの速さと、すき間のグラフはどう変わる？
// 3. N で障害物を足して、2 つの障害物のあいだのせまい所を通らせよう。効いている制約が 2 本になるのはどんなとき？
// 4. ★ LOOK（前の点までの長さ）を 0.1 にすると、どうして急に回るようになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let far = consFor([0, 0], [[5, 0, 0.5]], 2), u0 = [-1, 0.3];
  let uf = safeU(u0, far);
  check('制約が効いていないとき（遠い・離れる向き）、フィルタの出力 = もとの命令', uf[0] === u0[0] && uf[1] === u0[1]);
  let one = consFor([1.5, 0.1], [[3, 0, 0.6]], 2), un = [1.5, 0], u1 = safeU(un, one), c = one[0];
  check('効いているとき：ḣ + α·h = 2(p − c)·u + α·h ≥ 0（1e-9 まで）、しかも等号', dot2(c.a, u1) - c.b >= -1e-9 && Math.abs(dot2(c.a, u1) - c.b) < 1e-9);
  let bf = (cons, u0b) => {             // 総当たり：−3〜3 の 0.01 刻みの格子で、条件を満たす中のいちばん近い点
    let best = Infinity;
    for (let i = -300; i <= 300; i++) for (let j = -300; j <= 300; j++) { let u = [i / 100, j / 100]; if (cons.every((q) => dot2(q.a, u) >= q.b)) best = Math.min(best, Math.hypot(u[0] - u0b[0], u[1] - u0b[1])); }
    return best;
  };
  let d1 = Math.hypot(u1[0] - un[0], u1[1] - un[1]), b1 = bf(one, un);
  check('1 本の制約：閉じた式の直し方は、格子の総当たりより小さく、差は格子の目（0.0142）以内（最小のノルム）', d1 <= b1 + 1e-12 && b1 - d1 <= 0.0142);
  let many = consFor([5, 3.1], [[6.2, 3.95, 0.3], [6.2, 2.25, 0.3], [3.4, 3.1, 0.5]], 1), um = [1.5, 0], u2 = projPolyQP(um, many);
  let d2 = Math.hypot(u2[0] - um[0], u2[1] - um[1]), b2 = bf(many, um), nAct = many.filter((q) => Math.abs(dot2(q.a, u2) - q.b) < 1e-9).length;
  check('3 本の制約（すき間を通る）：出力はどの制約も満たし（1e-9）、2 本が等号', many.every((q) => dot2(q.a, u2) - q.b >= -1e-9) && nAct === 2);
  check('3 本の制約：組を全部ためした答え = 格子の総当たりの最小（格子の目以内）', d2 <= b2 + 1e-12 && b2 - d2 <= 0.0142);
  check('制約 1 本では、閉じた式 = 組を全部ためす方法', (() => { let q = projPolyQP(un, one); return near(q[0], u1[0], 1e-12) && near(q[1], u1[1], 1e-12); })());
  let p = [0.5, 3.1], hmin = Infinity, obs = OBS0;
  for (let k = 0; k < 900; k++) { let cs = consFor(p, obs, 4), u = safeU(nominalU(p, autoTarget(k / 60)), cs); p = [p[0] + u[0] / 60, p[1] + u[1] / 60]; for (let q of consFor(p, obs, 4)) hmin = Math.min(hmin, q.h); }
  check('点ロボット（p を直接 u で動かす）を 900 コマ：h はずっと 0 以上（h は 2 次式なのでコマ送りでも保証される）', hmin >= 0);
  let r = { x: 1.0, y: 3.1, th: 0 }, cmin = Infinity, rn = { x: 1.0, y: 3.1, th: 0 }, hitN = 0, hitF = 0;
  for (let k = 0; k < 900; k++) { if (simStep(r, autoTarget(k / 60), true, OBS0, 2, 1 / 60).hit) hitF++; cmin = Math.min(cmin, clearance(r, OBS0)); if (simStep(rn, autoTarget(k / 60), false, OBS0, 2, 1 / 60).hit) hitN++; }
  check('二輪車で 8 の字を 15 秒：フィルタありは体が障害物に重ならない、なしはぶつかる', hitF === 0 && cmin >= 0 && hitN > 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
// ---- 小さな 2 次計画：u0 にいちばん近い、半平面 a·u ≥ b（いくつか）の共通部分の点
function dot2(a, b) { return a[0] * b[0] + a[1] * b[1]; }
function projHalf(u, a, b) {            // 1 本だけ：閉じた式。はみ出した分だけ a の向きに戻す
  let s = dot2(a, u), aa = dot2(a, a);
  if (s >= b || aa < 1e-15) return [u[0], u[1]];
  let t = (b - s) / aa; return [u[0] + t * a[0], u[1] + t * a[1]];
}
function projPolyQP(u0, cons) {         // 何本でも：2 次元なので「等号になる制約の組（0・1・2 本）」を全部ためし、条件を満たす中でいちばん近いもの
  let feas = (u) => cons.every((c) => dot2(c.a, u) >= c.b - 1e-10 * (1 + Math.abs(c.b)));
  let best = null, bd = Infinity;
  let consider = (u) => { if (!isFinite(u[0]) || !isFinite(u[1]) || !feas(u)) return; let d = (u[0] - u0[0]) ** 2 + (u[1] - u0[1]) ** 2; if (d < bd - 1e-15) { bd = d; best = u; } };
  consider([u0[0], u0[1]]);
  for (let c of cons) { let aa = dot2(c.a, c.a); if (aa > 1e-15) { let t = (c.b - dot2(c.a, u0)) / aa; consider([u0[0] + t * c.a[0], u0[1] + t * c.a[1]]); } }
  for (let i = 0; i < cons.length; i++) for (let j = i + 1; j < cons.length; j++) {
    let A = cons[i].a, B = cons[j].a, det = A[0] * B[1] - A[1] * B[0];
    if (Math.abs(det) > 1e-12) consider([(cons[i].b * B[1] - A[1] * cons[j].b) / det, (A[0] * cons[j].b - cons[i].b * B[0]) / det]);
  }
  return best;                          // 条件を満たす点がなければ null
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
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
