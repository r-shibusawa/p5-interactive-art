// ============================================
// 11 人が操作してデータを集める（遠隔操作 = テレオペレーション）
// マウスで 2 リンクのアームの手先を動かし、ブロックをつかんで箱に入れる。1 秒に 10 回、（観測, 行動）の組が記録される
// 観測 = [関節角 2 つ, グリッパ, ブロックの位置 2 つ]、行動 = [手先の移動 Δx, Δy, つかむ/はなす]。これが模倣学習（シリーズ 74）の材料
// A 自動のお手本（ときどき失敗する）/ クリック 自分で操作 / スペース つかむ・はなす / N あきらめて次へ / D 最後の 1 回を消す / C 全部消す
// ============================================

const L1 = 170, L2 = 150;                 // ★ リンクの長さ（px）
const BOX = { x: 120, w: 90, h: 70 };     // ★ 箱（ロボットの足もとからの位置と大きさ）
const REC_EVERY = 6;                      // ★ 6 フレームに 1 回記録（60 fps なら 10 Hz）
const BLOCK = 26, TABLE_Y = 0;            // ブロックの大きさ、机の高さ（y は上が +）
let wd, episodes = [], autoOp = true, opPlan = null, base = [0, 0], sc = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(711); episodes = []; wd = newWorld();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newWorld() {   // ブロックは毎回ちがう所に置く
  let bx = -230 + 160 * rnd();
  return { hand: [-60, 200], q: ik2(-60, 200), grip: 0, block: { x: bx, y: BLOCK / 2, vy: 0, held: false }, t: 0, rec: [], path: [], lastHand: [-60, 200], done: '' };
}
// ★ 2 リンクの逆運動学（余弦定理。ひじの曲がる向きを 1 つに決めた解）。届かない所は届く範囲にちぢめる
function ik2(x, y) {
  let r = clampv(Math.hypot(x, y), Math.abs(L1 - L2) + 1, L1 + L2 - 1), a = Math.atan2(y, x), xx = r * Math.cos(a), yy = r * Math.sin(a);
  let c2 = clampv((xx * xx + yy * yy - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), q2 = -Math.acos(c2), q1 = Math.atan2(yy, xx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  return [q1, q2];
}
function fk2(q) { return [L1 * Math.cos(q[0]) + L2 * Math.cos(q[0] + q[1]), L1 * Math.sin(q[0]) + L2 * Math.sin(q[0] + q[1])]; }
function inBox(b) { return b.x > BOX.x - BOX.w / 2 + BLOCK / 2 - 2 && b.x < BOX.x + BOX.w / 2 - BLOCK / 2 + 2 && b.y < BOX.h; }
// ★ 世界を 1 フレーム進める：手先の目標 tgt と、つかむ命令 gr（0/1）
function worldStep(w, tgt, gr) {
  w.q = ik2(tgt[0], Math.max(tgt[1], 8)); w.hand = fk2(w.q); w.t++;
  let b = w.block, near_ = Math.hypot(w.hand[0] - b.x, w.hand[1] - b.y) < BLOCK;
  if (gr && !w.grip && near_) b.held = true;
  if (!gr) b.held = false;
  w.grip = gr;
  if (b.held) { b.x = w.hand[0]; b.y = w.hand[1]; b.vy = 0; if (b.y > 60) w.lifted = true; }
  else {   // はなしたら落ちる（重力）。机か箱の底で止まる
    b.vy -= 0.6; b.y += b.vy;
    let floor = BLOCK / 2 + (Math.abs(b.x - BOX.x) < BOX.w / 2 ? -20 : TABLE_Y);
    if (b.y < floor) { b.y = floor; b.vy = 0; }
  }
  if (w.t % REC_EVERY === 0) {   // ★ 記録：観測と、前の記録からの手先の動き（行動）
    let act = [w.hand[0] - w.lastHand[0], w.hand[1] - w.lastHand[1], gr];
    w.rec.push({ obs: [w.q[0], w.q[1], w.grip, b.x, b.y], act }); w.lastHand = w.hand.slice(); w.path.push(w.hand.slice());
  }
  if (!b.held && b.vy === 0 && inBox(b)) w.done = 'ok';
  else if (w.lifted && !b.held && b.vy === 0 && b.y <= BLOCK / 2 + 1e-9) w.done = '落とした';   // 持ち上げたのに机に落とした
  else if (w.t > 60 * 25) w.done = '時間切れ';
}
// ★ 自動のお手本：ブロックの上 → 下ろしてつかむ → 箱の上 → はなす。手のふるえ（ノイズ）と、ときどき早くはなす失敗つき
function makePlan(w) { return { stage: 0, early: rnd() < 0.25, shake: [0, 0], wait: 0 }; }
function planStep(w, pl) {
  let b = w.block, g, gr = pl.stage >= 2 ? 1 : 0;
  if (pl.stage === 0) g = [b.x, b.y + 70];            // ブロックの上へ
  else if (pl.stage === 1) g = [b.x, b.y];            // 下ろす
  else if (pl.stage === 2) g = [w.hand[0], 190];      // 持ち上げる
  else if (pl.stage === 3) g = [BOX.x, 190];          // 箱の上へ
  else g = [BOX.x, BOX.h + 40];                       // 箱の中へ下ろす
  pl.shake = [0.9 * pl.shake[0] + 1.2 * randn(), 0.9 * pl.shake[1] + 1.2 * randn()];   // 手のふるえ
  let d = [g[0] - w.hand[0], g[1] - w.hand[1]], n = Math.hypot(d[0], d[1]), sp = Math.min(4, n);
  let tgt = [w.hand[0] + (n > 0 ? (d[0] / n) * sp : 0) + 0.3 * pl.shake[0], w.hand[1] + (n > 0 ? (d[1] / n) * sp : 0) + 0.3 * pl.shake[1]];
  if (pl.stage === 1 && n < 3) { gr = 1; if (++pl.wait > 10) pl.stage = 2; }
  else if (pl.stage !== 1 && pl.stage < 4 && n < 4) pl.stage++;
  if (pl.stage === 3 && pl.early && Math.abs(w.hand[0] - BOX.x) < 170) gr = 0;   // 早くはなしてしまう失敗
  if (pl.stage === 4 && (n < 4 || pl.early)) gr = 0;
  return [tgt, gr];
}
function finishEpisode(w, why) { episodes.push({ rec: w.rec, path: w.path, ok: why === 'ok' }); }

function draw() {
  background(...BG);
  sc = Math.min(1.45, (height - 200) / 330, (width * 0.55) / 600); base = [40 + 340 * sc, height - 90];
  if (!wd.done) {
    if (autoOp) { if (!opPlan) opPlan = makePlan(wd); let [t, g] = planStep(wd, opPlan); worldStep(wd, t, g); }
    else worldStep(wd, [(mouseX - base[0]) / sc, (base[1] - mouseY) / sc], wd.grip);
  }
  if (wd.done) { finishEpisode(wd, wd.done); wd = newWorld(); opPlan = null; }
  hudTitle('遠隔操作でデータを集める：人の操作が（観測, 行動）の表になる', 'A 自動のお手本 ' + (autoOp ? 'ON' : 'OFF（マウスで操作、スペースでつかむ）') + '　クリック 自分で操作　N あきらめて次へ　D 最後の 1 回を消す　C 全部消す');
  let S = (p) => [base[0] + p[0] * sc, base[1] - p[1] * sc];
  // 机と箱
  noStroke(); fill(214, 206, 192); rect(base[0] - 330 * sc, base[1], 560 * sc, 18);
  stroke(...INK); strokeWeight(4); noFill(); let b0 = S([BOX.x - BOX.w / 2, BOX.h]), b1 = S([BOX.x + BOX.w / 2, -20]);
  line(b0[0], b0[1], b0[0], b1[1]); line(b0[0], b1[1], b1[0], b1[1]); line(b1[0], b1[1], b1[0], b0[1]);
  // これまでの手先の道
  for (let e of episodes.slice(-25)) { stroke(...(e.ok ? TEAL : CRIM), 60); strokeWeight(1.5); polyline(e.path.map(S)); }
  stroke(...ORANGE); strokeWeight(2); polyline(wd.path.map(S));
  // アーム
  let e1 = S([L1 * Math.cos(wd.q[0]), L1 * Math.sin(wd.q[0])]), h = S(wd.hand);
  stroke(...INK); strokeWeight(9); line(base[0], base[1], e1[0], e1[1]); line(e1[0], e1[1], h[0], h[1]);
  stroke(...(wd.grip ? ORANGE : STEEL)); strokeWeight(5); let gw = (wd.grip ? 10 : 22) * sc; line(h[0] - gw, h[1] - 6 * sc, h[0] - gw, h[1] + 14 * sc); line(h[0] + gw, h[1] - 6 * sc, h[0] + gw, h[1] + 14 * sc);
  let bq = S([wd.block.x, wd.block.y]); noStroke(); fill(...GOLD); rect(bq[0] - (BLOCK / 2) * sc, bq[1] - (BLOCK / 2) * sc, BLOCK * sc, BLOCK * sc, 3);
  fill(...STEEL); rect(base[0] - 24, base[1] - 10, 48, 20, 4);
  // ---- 右：記録の表と数字
  let px = width * 0.6, pw = width - px - 30, n = episodes.length, ok = episodes.filter((e) => e.ok).length, steps = sumOf(episodes.map((e) => e.rec.length));
  note('いまの試行：' + wd.rec.length + ' 組を記録（' + fmtN(wd.t / 60, 1) + ' 秒）', px, 110, ORANGE, 15);
  note('観測 [q1, q2, つかむ, ブロック x, y]　→　行動 [Δx, Δy, つかむ]', px, 136, DIMC, 12);
  let rows = wd.rec.slice(-9);
  rows.forEach((r, i) => { note('[' + r.obs.map((v, k) => fmtN(v, k < 2 ? 2 : 0)).join(', ') + ']', px, 160 + i * 21, INK, 12); note('→ [' + r.act.map((v, k) => fmtN(v, k < 2 ? 1 : 0)).join(', ') + ']', px + pw * 0.58, 160 + i * 21, ORANGE, 12); });
  let sy = 370; panelBox(px - 10, sy, pw + 10, 190);
  note('集めたデータ', px, sy + 26, INK, 16);
  note('試行 ' + n + ' 回（成功 ' + ok + '・失敗 ' + (n - ok) + '）　失敗の割合 ' + (n ? Math.round((100 * (n - ok)) / n) : 0) + ' %', px, sy + 54, INK, 14);
  note('（観測, 行動）の組：全部で ' + steps + ' 組', px, sy + 80, INK, 14);
  let lens = episodes.map((e) => e.rec.length), mean = n ? sumOf(lens) / n : 0, sd = n ? Math.sqrt(sumOf(lens.map((v) => (v - mean) ** 2)) / n) : 0;
  note('1 回の長さ：平均 ' + fmtN(mean, 1) + ' 組、ばらつき（標準偏差）' + fmtN(sd, 1), px, sy + 106, INK, 14);
  let acts = []; for (let e of episodes) for (let r of e.rec) acts.push(Math.hypot(r.act[0], r.act[1]));
  let am = acts.length ? sumOf(acts) / acts.length : 0; note('行動の大きさ |Δx|：平均 ' + fmtN(am, 1) + ' px / 記録', px, sy + 132, INK, 14);
  note('失敗した試行もデータに入っている。そのまままねると、失敗もまねる', px, sy + 166, CRIM, 13);
  // 成功・失敗の帯
  for (let i = 0; i < Math.min(n, 40); i++) { let e = episodes[n - Math.min(n, 40) + i]; noStroke(); fill(...(e.ok ? TEAL : CRIM)); rect(px + i * 9, sy + 210, 7, 14, 2); }
  drawSelfTest();
}

function mousePressed() { if (mouseX < width * 0.58 && mouseY > 90) { if (autoOp) { autoOp = false; opPlan = null; } else wd.grip = wd.grip ? 0 : 1; } }
function keyPressed() {
  if (key === 'a' || key === 'A') { autoOp = !autoOp; opPlan = null; }
  if (key === ' ' && !autoOp) wd.grip = wd.grip ? 0 : 1;
  if (key === 'n' || key === 'N') { if (wd.rec.length) finishEpisode(wd, 'あきらめた'); wd = newWorld(); opPlan = null; }
  if (key === 'd' || key === 'D') episodes.pop();
  if (key === 'c' || key === 'C') episodes = [];
  return false;
}

// やってみよう
// 1. クリックして自分で操作し、ブロックを箱に入れよう。1 回で何組のデータになった？
// 2. 自動のお手本を 20 回ほど走らせて、失敗の割合と 1 回の長さのばらつきを見よう
// 3. 自分の操作とお手本の操作では、行動の大きさ |Δx| やばらつきがどうちがう？
// 4. 失敗した試行を D で消すべきか、残すべきか考えよう（シリーズ 74 の模倣学習につながる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7110);
  let okIK = true; for (let k = 0; k < 50; k++) { let a = Math.PI * rnd(), r = 60 + 240 * rnd(), p = [r * Math.cos(a), r * Math.sin(a)], q = fk2(ik2(p[0], p[1])); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-9) okIK = false; }
  check('2 リンクの逆運動学：FK(IK(p)) = p（届く 50 点）', okIK);
  let w = newWorld(), pl = makePlan(w); pl.early = false; let frames = 0;
  while (!w.done && frames < 3000) { let [t, g] = planStep(w, pl); worldStep(w, t, g); frames++; }
  check('早くはなさないお手本は、ブロックを箱に入れる（' + frames + ' フレーム）', w.done === 'ok');
  check('記録の数 = 記録した回数（' + w.rec.length + ' = ' + Math.floor(w.t / REC_EVERY) + '）', w.rec.length === Math.floor(w.t / REC_EVERY));
  let sx = 0, sy = 0; for (let r of w.rec) { sx += r.act[0]; sy += r.act[1]; }
  let last = w.path[w.path.length - 1];
  check('行動 Δx を全部足すと、最初の手先から最後に記録した手先までの移動になる', near(sx, last[0] - (-60), 1e-9) && near(sy, last[1] - 200, 1e-9));
  let w2 = newWorld(), pl2 = makePlan(w2); pl2.early = true; frames = 0;
  while (!w2.done && frames < 3000) { let [t, g] = planStep(w2, pl2); worldStep(w2, t, g); frames++; }
  check('早くはなすお手本は失敗する（ブロックは机に落ちる）', w2.done === '落とした' && Math.abs(w2.block.y - BLOCK / 2) < 1e-9);
  let w3 = newWorld(); w3.block = { x: BOX.x, y: 150, vy: 0, held: false }; for (let k = 0; k < 120; k++) worldStep(w3, [-60, 200], 0);
  check('箱の上ではなしたブロックは、重力で落ちて箱の底で止まり「成功」になる', w3.done === 'ok' && near(w3.block.y, BLOCK / 2 - 20, 1e-9));
  check('自己テストは本物のデータに何も足していない', episodes.length === 0);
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
