// ============================================
// 07 足の置き場所を計画する ─ 飛び石（足を置ける場所が限られる）の上を歩く。重心は線形倒立振子（00）で、一定の時間 T ごとに 1 歩
// 先の H 歩ぶんの足の位置の組み合わせを「ビーム探索」で調べ（良い候補を B 個だけ残して 1 歩ずつのばす）、
// 速さが目標に近い・脚が届く・H 歩目のあとのキャプチャポイント（02）が石の上（そこで止まれる）という計画を選ぶ。1 歩進むたびに計画し直す
// ↑↓ 目標の速さ / ← → 先読みの歩数 H / クリック 石を消す ⇔ もどす / R 別の飛び石
// ============================================

const STEP_T = 0.35, REACH = 0.5, BEAM = 40;    // ★ 1 歩の時間（秒）、脚が届く距離（m）、ビームの幅（残す候補の数）
let TC = 0.29, stones = [], removed = [], vDes = 1.0, horizon = 3, walk07 = null, msg07 = '', stoneSeed = 7, lastPlan = null, done07 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeStones(sd) {                 // 飛び石：長さ 8〜35 cm、すきま 8〜40 cm（最初と最後は長い石）
  seedRng(sd); let out = [[-0.4, 0.3]], x = 0.3;
  while (x < 6.5) { x += 0.08 + 0.32 * rnd(); let L = 0.08 + 0.27 * rnd(); out.push([x, x + L]); x += L; }
  out.push([x + 0.15, x + 1.4]); return out;
}
function restart() { stones = makeStones(stoneSeed); removed = stones.map(() => false); walk07 = { x: 0, v: 0.6, p: 0, t: 0, x0: 0, v0: 0.6, foots: [0], xs: [] }; msg07 = ''; done07 = 0; lastPlan = planFrom(0, 0.6, horizon, BEAM); }
function liveStones() { return stones.filter((s, i) => !removed[i]); }
function onStone(st, p) { return st.some((s) => p >= s[0] - 1e-9 && p <= s[1] + 1e-9); }
function candidates(st) { let c = []; for (let s of st) { let n = Math.max(1, Math.floor((s[1] - s[0] - 0.04) / 0.025) + 1); for (let i = 0; i < n; i++) c.push(n === 1 ? (s[0] + s[1]) / 2 : s[0] + 0.02 + (i * (s[1] - s[0] - 0.04)) / (n - 1)); } return c; }
function stepFrom(x, v, p) {              // 足 p に乗って T 秒：戻り値 [x', v']。脚が届かない・後ろへ戻るなら null
  if (Math.abs(p - x) > REACH) return null;
  let s = lipmAt(x, v, p, STEP_T, TC);
  if (s[1] < 0.05 || Math.abs(s[0] - p) > REACH) return null;
  return s;
}
// ★ ビーム探索：深さ H まで、費用 = Σ（速さ − 目標）² の小さい候補を width 個ずつ残す。最後にキャプチャポイントが石の上のものだけ
function planFrom(x, v, H, width, st) {
  st = st || liveStones(); let C = candidates(st), beam = [{ x, v, cost: 0, path: [] }];
  for (let d = 0; d < H; d++) {
    let next = [];
    for (let nd of beam) for (let p of C) { let s = stepFrom(nd.x, nd.v, p); if (s) next.push({ x: s[0], v: s[1], cost: nd.cost + (s[1] - vDes) ** 2, path: nd.path.concat([p]) }); }
    next.sort((a, b) => a.cost - b.cost || a.path[a.path.length - 1] - b.path[b.path.length - 1]);
    beam = next.slice(0, width);
  }
  let ok = beam.filter((nd) => { let xi = captureOf(nd.x, nd.v, TC); return onStone(st, xi) && Math.abs(xi - nd.x) <= REACH; });
  return ok.length ? ok[0] : null;
}
function bruteForce(x, v, H, st) {        // 総当たり（自己テスト用）
  let C = candidates(st), best = null;
  let rec = (x1, v1, cost, path) => {
    if (path.length === H) { let xi = captureOf(x1, v1, TC); if (onStone(st, xi) && Math.abs(xi - x1) <= REACH && (!best || cost < best.cost - 1e-12)) best = { cost, path }; return; }
    for (let p of C) { let s = stepFrom(x1, v1, p); if (s) rec(s[0], s[1], cost + (s[1] - vDes) ** 2, path.concat([p])); }
  };
  rec(x, v, 0, []); return best;
}

function draw() {
  gymFloor();
  hudTitle('足の置き場所を計画する：飛び石の上で、先の H 歩をビーム探索', '↑↓ 目標の速さ　← → 先読みの歩数 H　クリック 石を消す ⇔ もどす　R 別の飛び石');
  let w = walk07;
  if (!msg07) {
    w.t += 1 / 60;
    if (w.t >= STEP_T) {                    // 1 歩おわり → 計画し直して、次の足を置く
      let s = lipmAt(w.x0, w.v0, w.p, STEP_T, TC); w.x0 = s[0]; w.v0 = s[1]; w.t -= STEP_T;
      let last = liveStones()[liveStones().length - 1];
      if (w.x0 > last[0] + 0.1) { let xi = captureOf(w.x0, w.v0, TC); w.p = xi; w.foots.push(xi); msg07 = 'ゴール！ キャプチャポイントに足を置いて止まる'; done07 = frameCount; }
      else { lastPlan = planFrom(w.x0, w.v0, horizon, BEAM); if (lastPlan) { w.p = lastPlan.path[0]; w.foots.push(w.p); } else { msg07 = '安全な計画が見つからない（止まれる場所がない）→ 落ちる'; done07 = frameCount; } }
    }
    let s = lipmAt(w.x0, w.v0, w.p, w.t, TC); w.x = s[0]; w.v = s[1]; w.xs.push(w.x);
  } else if (frameCount - done07 > 180) { stoneSeed++; restart(); }
  // ---- 横から見た図（1 m = 170 画素、カメラが重心を追う）
  let sc = 170, gy = 420, cam = Math.max(1.6, w.x), X = (x) => 300 + (x - cam) * sc, Y = (y) => gy - y * sc;
  for (let i = 0; i < stones.length; i++) { let s = stones[i]; noStroke(); fill(...(removed[i] ? [230, 214, 186] : [150, 124, 96])); rect(X(s[0]), gy, (s[1] - s[0]) * sc, 26, 4); if (removed[i]) { stroke(...LRED); strokeWeight(1); line(X(s[0]), gy, X(s[1]), gy + 26); } }
  noStroke(); fill(...CORNG); textSize(13); textAlign(CENTER, TOP); let last = stones[stones.length - 1]; text('ゴール', X(last[0] + 0.3), gy + 32);
  for (let f of w.foots.slice(-12)) { noStroke(); fill(...INK); circle(X(f), gy - 3, 10); }
  if (lastPlan && !msg07) lastPlan.path.forEach((p, i) => { noStroke(); fill(...CBLUE, 200 - 30 * i); circle(X(p), gy - 3, 14); fill(...CBLUE); textSize(12); textAlign(CENTER, BOTTOM); text(i + 1, X(p), gy - 12); });
  if (lastPlan && !msg07) { let x = w.x0, v = w.v0; for (let p of lastPlan.path) { let s = lipmAt(x, v, p, STEP_T, TC); x = s[0]; v = s[1]; } let xi = captureOf(x, v, TC); stroke(...LRED); strokeWeight(2); noFill(); circle(X(xi), gy - 3, 22); note('H 歩後の ξ', X(xi) - 30, gy - 30, LRED, 12); }
  noStroke(); fill(...CBLUE, 30); rect(X(w.x - REACH), gy - 8, 2 * REACH * sc, 6);
  let fall = msg07.includes('落ちる') ? Math.min(1, (frameCount - done07) / 30) : 0;
  stroke(...CBLUE); strokeWeight(6); line(X(w.p), gy, X(w.x), Y(COM_Z) + fall * 120);
  noStroke(); fill(...INK); circle(X(w.x), Y(COM_Z) + fall * 120, 40);
  if (msg07) { noStroke(); fill(...(msg07.includes('ゴール') ? CGREEN : LRED)); textSize(20); textAlign(CENTER, BASELINE); text(msg07, 640, 140); }
  // ---- 数字
  panelBox(40, 500, 640, 200);
  note('目標の速さ ' + fmtN(vDes, 2) + ' m/s　先読み H = ' + horizon + ' 歩　ビームの幅 ' + BEAM + '　1 歩 ' + STEP_T + ' 秒', 56, 530, INK, 15);
  note('いまの速さ ' + fmtN(w.v, 2) + ' m/s　歩数 ' + (w.foots.length - 1), 56, 558, CORNG, 15);
  if (lastPlan) note('計画：' + lastPlan.path.map((p) => fmtN(p, 2) + ' m').join(' → ') + '　費用 Σ(v − 目標)² = ' + fmtN(lastPlan.cost, 3), 56, 586, CBLUE, 14);
  note('青い丸 = 計画した足（番号 = 何歩先）　黒 = 置いた足', 56, 612, DIMC, 12); note('薄い青の帯 = 脚が届く範囲　赤い輪 = H 歩後のキャプチャポイント', 56, 630, DIMC, 12);
  note('きまり：足は石の上・重心から ' + REACH + ' m 以内、1 歩後に後ろへ戻らない、H 歩後の ξ が石の上（そこで止まれる）', 56, 650, DIMC, 12);
  note('先読みが短いと、大きなすきまの手前で「止まれない速さ」になってしまうことがある', 56, 676, DIMC, 12);
  let g = { x: 760, y: 520, w: 470, h: 180, x0: 0, x1: Math.max(60, w.xs.length), y0: 0, y1: 2.5 }, vs = [];
  for (let i = 1; i < w.xs.length; i++) vs.push((w.xs[i] - w.xs[i - 1]) * 60);
  plotAxes(g, '時間（フレーム）', '重心の速さ（m/s）と目標（赤）', [], [0, 1, 2]);
  drawCurve(g, vs, CORNG, 2, vs.map((_, i) => i + 1)); stroke(...LRED); strokeWeight(1); line(g.x, gY(g, vDes), g.x + g.w, gY(g, vDes));
  drawSelfTest();
}
function mousePressed() {                // クリックした位置の石を消す ⇔ もどす（最初と最後の石はそのまま）
  let sc = 170, cam = Math.max(1.6, walk07.x), x = (mouseX - 300) / sc + cam;
  for (let i = 1; i < stones.length - 1; i++) if (x >= stones[i][0] - 0.03 && x <= stones[i][1] + 0.03 && mouseY > 380 && mouseY < 470) removed[i] = !removed[i];
}
function keyPressed() {
  if (key === UP_ARROW) vDes = Math.min(2, Math.round((vDes + 0.1) * 10) / 10);
  if (key === DOWN_ARROW) vDes = Math.max(0.4, Math.round((vDes - 0.1) * 10) / 10);
  if (key === RIGHT_ARROW) horizon = Math.min(5, horizon + 1);
  if (key === LEFT_ARROW) horizon = Math.max(1, horizon - 1);
  if (key === 'r' || key === 'R') { stoneSeed++; restart(); }
  return false;
}

// やってみよう
// 1. H = 1 にすると、どこかで「止まれる場所がない」になりやすい。H = 3 だと？ 先読みの効き目
// 2. クリックで先の石を消すと、計画がどう変わる？ 速さを落として小さく刻む？ 大またで越える？
// 3. 目標の速さを上げると、選ばれる足の位置はどう変わる？
// 4. ★ BEAM を 1 にすると「その場でいちばん良い足」だけの貪欲な探索になる。失敗は増える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; TC = tcOf(COM_Z);
  let sv = vDes; vDes = 1.0;
  let st = makeStones(3), a = planFrom(0, 0.7, 2, 1e9, st), b = bruteForce(0, 0.7, 2, st);
  check('ビーム探索（幅を無限に）= 総当たり（2 歩先まで、費用と足の位置が同じ）', a && b && near(a.cost, b.cost, 1e-12) && a.path.every((p, i) => near(p, b.path[i], 1e-12)));
  let pl = planFrom(0, 0.7, 3, BEAM, st), x = 0, v = 0.7, cost = 0, ok = !!pl, reach = true;
  if (pl) for (let p of pl.path) { if (!onStone(st, p) || Math.abs(p - x) > REACH) reach = false; let s = lipmAt(x, v, p, STEP_T, TC); x = s[0]; v = s[1]; cost += (v - vDes) ** 2; }
  check('計画した 3 歩はどれも石の上で、脚が届く範囲', ok && reach);
  check('計画の費用 = 足の位置から式で計算し直した Σ(v − 目標)²（誤差 < 1e-12）', ok && near(cost, pl.cost, 1e-12));
  check('3 歩後のキャプチャポイントは石の上（そこに足を置けば止まれる）', ok && onStone(st, captureOf(x, v, TC)));
  vDes = sv;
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
