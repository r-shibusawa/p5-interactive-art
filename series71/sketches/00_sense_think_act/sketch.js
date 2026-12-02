// ============================================
// 00 知覚・判断・行動のループ ─ 小さなロボットが距離センサで壁を見ながら部屋を走る
// 「見る → 決める → 動く → 世界が変わる」を 1 段ずつ止めて表示。画像分類は「入力 → 出力」で終わるが、
// 体をもつ AI では自分の行動が次の入力を変える（ループが閉じている）。光に反応する乗り物はシリーズ 51 の 08
// スペース 1 段ずつ / A 自動 / O 目をつぶって同じ行動をくり返す（開ループ）/ クリック ロボットを置く / ↑↓ 速さ / R やり直し
// ============================================

const RAY_ANG = [-1.05, -0.52, 0, 0.52, 1.05];   // ★ 距離センサの向き（ラジアン、0 = 正面）
const RAY_MAX = 160;                     // ★ センサが届く距離（px）
const VMAX = 70, TURN_K = 2.6;           // ★ いちばん速い速さ（px/秒）と曲がりやすさ
const LOOP_DT = 1 / 10;                  // ループ 1 回 = 0.1 秒（10 Hz）
const ROOM_W = 560, ROOM_H = 560, BOT_R = 12;
const WALLS = [[0, 0, ROOM_W, 0], [ROOM_W, 0, ROOM_W, ROOM_H], [ROOM_W, ROOM_H, 0, ROOM_H], [0, ROOM_H, 0, 0],
  [180, 0, 180, 200], [380, 360, 380, ROOM_H], [260, 260, 400, 220], [80, 380, 200, 420]];   // ★ 壁（線分 x1, y1, x2, y2）
const START = [90, 90, 0.4];
let bot, ranges = [], cmd = [0, 0], prevRanges = [], phase = 0, auto = true, speedUp = 2, loopCount = 0, bumps = 0;
let hist = [], trail = [], recorded = [], openLoop = false, openK = 0, ghost = [];
const PHASES = ['見る', '決める', '動く', '世界が変わる'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { bot = { x: START[0], y: START[1], th: START[2] }; ranges = senseAll(bot); prevRanges = ranges.slice(); cmd = [0, 0]; phase = 0; loopCount = 0; bumps = 0; hist = []; trail = []; recorded = []; openLoop = false; ghost = []; }
// ★ 見る：光線と壁（線分）の交わりまでの距離。届かなければ RAY_MAX
function rayDist(x, y, a) {
  let dx = Math.cos(a), dy = Math.sin(a), best = RAY_MAX;
  for (let [x1, y1, x2, y2] of WALLS) {
    let ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    let t = ((x1 - x) * ey - (y1 - y) * ex) / den, u = ((x1 - x) * dy - (y1 - y) * dx) / den;
    if (t >= 0 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}
function senseAll(b) { return RAY_ANG.map((a) => rayDist(b.x, b.y, b.th + a)); }
// ★ 決める：前が近いほど遅く、近い側と反対へ曲がる（5 つの数 → 2 つの数）
function decide(r) {
  let front = Math.min(r[1], r[2], r[3]), v = VMAX * clampv((front - 28) / 90, 0, 1);
  let left = 1 / Math.max(r[0], 1) + 1 / Math.max(r[1], 1), right = 1 / Math.max(r[3], 1) + 1 / Math.max(r[4], 1);
  let om = TURN_K * 40 * (left - right);
  if (front < 40 && Math.abs(om) < 0.8) om = 1.6;   // 正面がふさがっていたら左へ回る
  return [v, clampv(om, -2.5, 2.5)];
}
// ★ 動く：速さ v と回転 ω で 0.1 秒すすむ。壁にめりこんだら押し戻して「ぶつかった」と数える
function moveBot(b, c) {
  b.th = wrapPi(b.th + c[1] * LOOP_DT);
  b.x += c[0] * Math.cos(b.th) * LOOP_DT; b.y += c[0] * Math.sin(b.th) * LOOP_DT;
  let hit = false;
  for (let [x1, y1, x2, y2] of WALLS) {
    let ex = x2 - x1, ey = y2 - y1, t = clampv(((b.x - x1) * ex + (b.y - y1) * ey) / (ex * ex + ey * ey), 0, 1), qx = x1 + t * ex, qy = y1 + t * ey, d = Math.hypot(b.x - qx, b.y - qy);
    if (d < BOT_R && d > 1e-9) { b.x = qx + ((b.x - qx) / d) * BOT_R; b.y = qy + ((b.y - qy) / d) * BOT_R; hit = true; }
  }
  return hit;
}
function advancePhase() {
  if (phase === 0) { prevRanges = ranges.slice(); ranges = senseAll(bot); }
  else if (phase === 1) { cmd = openLoop ? recorded[Math.min(openK, recorded.length - 1)] || [0, 0] : decide(ranges); }
  else if (phase === 2) {
    if (!openLoop) recorded.push(cmd.slice()); else openK++;
    if (moveBot(bot, cmd)) bumps++;
    trail.push([bot.x, bot.y]); if (trail.length > 400) trail.shift();
  } else { loopCount++; hist.push(senseAll(bot)); if (hist.length > 200) hist.shift(); }
  phase = (phase + 1) % 4;
}

function draw() {
  background(...BG);
  if (auto) for (let k = 0; k < 4 * speedUp; k++) advancePhase();
  hudTitle('知覚・判断・行動のループ：自分の動きが、次に見えるものを変える', 'スペース 1 段ずつ　A 自動 ' + (auto ? 'ON' : 'OFF') + '　O 目をつぶって同じ行動をくり返す（開ループ）　クリック ロボットを置く　↑↓ 速さ ×' + speedUp + '　R やり直し');
  let ox = 30, oy = 100, sc = Math.min(1, (height - 130) / ROOM_H);
  push(); translate(ox, oy); scale(sc);
  noStroke(); fill(250, 248, 244); rect(0, 0, ROOM_W, ROOM_H);
  stroke(...INK); strokeWeight(5); for (let [x1, y1, x2, y2] of WALLS) line(x1, y1, x2, y2);
  for (let g of ghost) { stroke(...DIMC, 120); strokeWeight(1.5); polyline(g); }
  stroke(...(openLoop ? CRIM : ORANGE), 150); strokeWeight(2); polyline(trail);
  RAY_ANG.forEach((a, i) => {   // センサの光線（見る段階で太く）
    let d = ranges[i], ex = bot.x + Math.cos(bot.th + a) * d, ey = bot.y + Math.sin(bot.th + a) * d;
    stroke(...STEEL, phase === 1 ? 255 : 130); strokeWeight(phase === 1 ? 3 : 1.5); line(bot.x, bot.y, ex, ey); noStroke(); fill(...STEEL); circle(ex, ey, 6);
  });
  fill(...(openLoop ? CRIM : ORANGE)); stroke(...INK); strokeWeight(1.5); circle(bot.x, bot.y, BOT_R * 2);
  stroke(...INK); strokeWeight(3); line(bot.x, bot.y, bot.x + Math.cos(bot.th) * BOT_R, bot.y + Math.sin(bot.th) * BOT_R);
  pop();
  drawLoopPanel(ox + ROOM_W * sc + 40, 100);
  drawSelfTest();
}
function drawLoopPanel(px, py) {
  let pw = width - px - 30, cx = px + 150, cy = py + 130, rr = 92;
  note('いまの段階（次に起きること）', px, py, INK, 15);
  for (let i = 0; i < 4; i++) {   // ループの 4 つの箱
    let a = -Math.PI / 2 + (i * Math.PI) / 2, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, on = i === phase;
    stroke(...(on ? ORANGE : LINEC)); strokeWeight(on ? 3 : 1); fill(...(on ? [255, 236, 220] : PANEL)); rectMode(CENTER); rect(x, y, 108, 34, 8); rectMode(CORNER);
    noStroke(); fill(...INK); textAlign(CENTER, CENTER); textSize(15); text(PHASES[i], x, y);
    let a2 = a + Math.PI / 2, mx = cx + Math.cos(a + Math.PI / 4) * rr * 0.98, my = cy + Math.sin(a + Math.PI / 4) * rr * 0.98;
    stroke(...DIMC); strokeWeight(1.5); arrowLine(mx - Math.cos(a2) * 8, my - Math.sin(a2) * 8, mx + Math.cos(a2) * 8, my + Math.sin(a2) * 8, 8);
  }
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, CENTER); text(loopCount + ' 周', cx, cy);
  // 数字で見るループ
  let tx = px + 320; note('見た距離（px）', tx, py + 30, STEEL, 14);
  for (let i = 0; i < 5; i++) note(fmtN(ranges[i], 0) + '  ←  ' + fmtN(prevRanges[i], 0), tx, py + 54 + i * 20, INK, 14);
  note('決めた命令：速さ ' + fmtN(cmd[0], 1) + ' px/秒、回転 ' + fmtN(cmd[1], 2) + ' rad/秒', tx, py + 170, ORANGE, 14);
  note(openLoop ? '開ループ：記録した命令をそのまま流している（センサを見ていない）' : '閉ループ：毎回センサを見てから決めている', tx, py + 194, openLoop ? CRIM : TEAL, 14);
  note('ぶつかった回数：' + bumps, tx, py + 216, bumps ? CRIM : INK, 14);
  // 画像分類との比較
  let by = py + 270; panelBox(px, by, pw, 96);
  note('画像分類の AI：  画像 → ネットワーク → 「ねこ」　（ここで終わり。答えは次の画像を変えない）', px + 14, by + 30, INK, 14);
  note('体をもつ AI：  見る → 決める → 動く → 世界が変わる → また見る …（行動が次の入力をつくる）', px + 14, by + 58, ORANGE, 14);
  note('だから「正解の表」だけでは学べない：まちがえると、見たことのない場面に入っていく', px + 14, by + 84, DIMC, 13);
  // センサの時系列
  let g = { x: px + 40, y: by + 140, w: pw - 60, h: Math.max(120, height - by - 230), x0: 0, x1: 200, y0: 0, y1: RAY_MAX };
  plotAxes(g, 'ループの回数（最近 200 回）', '5 本のセンサの距離：曲がると、すぐに見えるものが変わる', [0, 100, 200], [0, 80, 160]);
  let cols = [PLUM, STEEL, ORANGE, TEAL, GOLD];
  for (let i = 0; i < 5; i++) drawCurve(g, hist.map((r) => r[i]), cols[i], 1.6);
}

function mousePressed() {
  let sc = Math.min(1, (height - 130) / ROOM_H), x = (mouseX - 30) / sc, y = (mouseY - 100) / sc;
  if (x > BOT_R && x < ROOM_W - BOT_R && y > BOT_R && y < ROOM_H - BOT_R) { bot.x = x; bot.y = y; moveBot(bot, [0, 0]); ranges = senseAll(bot); trail = []; }
}
function keyPressed() {
  if (key === ' ') { auto = false; advancePhase(); }
  if (key === 'a' || key === 'A') auto = !auto;
  if (key === 'r' || key === 'R') restart();
  if ((key === 'o' || key === 'O') && recorded.length > 20) {   // 記録した命令を、少しずれた出発点から目をつぶって流す
    let rec = recorded.slice(); restart(); recorded = rec; ghost = [];
    let b = { x: START[0], y: START[1], th: START[2] }, g = [[b.x, b.y]]; for (let c of rec) { moveBot(b, c); g.push([b.x, b.y]); } ghost.push(g);
    bot.th += 0.2; bot.x += 5; openLoop = true; openK = 0; ranges = senseAll(bot);   // ★ 出発点のずれ（0.2 rad ≈ 11°）
  }
  if (key === UP_ARROW) speedUp = Math.min(16, speedUp * 2);
  if (key === DOWN_ARROW) speedUp = Math.max(1, speedUp / 2);
  return false;
}

// やってみよう
// 1. スペースで 1 段ずつ進めて、「動く」のあとで「見た距離」の数字がどう変わるか確かめよう
// 2. しばらく走らせてから O：同じ命令の列なのに、ほんの少しずれた所から目をつぶると壁にぶつかる
// 3. RAY_ANG を 3 本（[-0.5, 0, 0.5]）に減らすと、どこで困る？
// 4. decide の TURN_K を 0.5 や 6 にすると、走り方はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('光線の距離：(450, 300) から右の壁まで 110、(100, 300) からは遠すぎて RAY_MAX', near(rayDist(100, 300, 0), RAY_MAX, 1e-9) && near(rayDist(450, 300, 0), 110, 1e-9));
  check('光線の距離：上向き（−π/2）で天井まで = y', near(rayDist(300, 120, -Math.PI / 2), 120, 1e-9));
  let r = [60, 90, 120, 40, 150], c1 = decide(r), c2 = decide(r.slice().reverse());
  check('判断は左右対称：センサを左右反転すると、速さは同じで回転は逆', near(c1[0], c2[0], 1e-12) && near(c1[1], -c2[1], 1e-12));
  let b = { x: 400, y: 130, th: -Math.PI / 2 }, s0 = senseAll(b), c = decide(s0); moveBot(b, c); let s1 = senseAll(b);
  check('行動が次の入力を変える：正面の壁へ v·Δt 進むと、正面の距離がちょうど v·Δt 減る', c[0] > 0 && near(s0[2] - s1[2], c[0] * LOOP_DT, 1e-9));
  let tb = { x: START[0], y: START[1], th: START[2] }, hits = 0, acts = [];
  for (let k = 0; k < 600; k++) { let a = decide(senseAll(tb)); acts.push(a); if (moveBot(tb, a)) hits++; }
  check('閉ループで 600 周（60 秒）走っても壁にぶつからない', hits === 0);
  let pa = { x: START[0], y: START[1], th: START[2] }, pb = { x: START[0], y: START[1], th: START[2] };
  for (let a of acts.slice(0, 200)) { moveBot(pa, a); }
  for (let k = 0; k < 200; k++) moveBot(pb, decide(senseAll(pb)));
  check('同じ出発点なら、記録した命令を流す（開ループ）と閉ループと同じ道になる', near(pa.x, pb.x, 1e-9) && near(pa.y, pb.y, 1e-9));
  let po = { x: START[0] + 5, y: START[1], th: START[2] + 0.2 }, pc = { x: START[0] + 5, y: START[1], th: START[2] + 0.2 }, ho = 0, hc = 0;
  for (let a of acts.slice(0, 300)) if (moveBot(po, a)) ho++;
  for (let k = 0; k < 300; k++) if (moveBot(pc, decide(senseAll(pc)))) hc++;
  check('5 px・0.2 rad ずれた所から：開ループは ' + ho + ' 回ぶつかり、閉ループは 0 回', ho > 0 && hc === 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「フィジカル AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房の朝：明るい灰色の作業台、信号のオレンジ = 行動・命令、鋼の青 = 知覚・センサ）
const BG = [236, 233, 227];             // 背景（あたたかい明るい灰色）
const INK = [34, 36, 42];               // 文字（濃い墨色）
const ORANGE = [226, 100, 28], STEEL = [44, 98, 150], TEAL = [20, 130, 112], PLUM = [132, 72, 156], GOLD = [184, 134, 10], CRIM = [200, 50, 60];
const DIMC = [112, 108, 102], PANEL = [224, 220, 212], LINEC = [184, 178, 168], OKC = [34, 136, 70];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapPi(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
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
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function sampleFrom(p) { let u = rnd() * sumOf(p), c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; }   // 確率 p[i] で i を返す
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xOf) {   // arr[i] を x = xOf(i)（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xOf ? xOf(i) : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); fill(drawingContext.strokeStyle); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : CRIM)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
