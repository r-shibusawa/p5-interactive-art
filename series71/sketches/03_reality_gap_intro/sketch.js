// ============================================
// 03 画面の中と外 ─ 同じ制御則を「理想の世界」と「現実風の世界」で走らせ、成功の割合をくらべる
// ロボット（2D の質点）がゲートの柱の間を通って、ゴールの丸の中で止まれば成功。理想の世界で調子よく合わせた制御は、
// センサのノイズ・遅れ・床の摩擦のばらつき・モータの強さのばらつきがあると失敗しはじめる（リアリティギャップ → シリーズ 73）
// 1〜4 現実らしさをそれぞれ入れる/外す / G 制御を切りかえ（理想向き ↔ 現実を見越した）/ F 早送り / R 数え直し
// ============================================

const GATE_X = 60, GATE_Y = 50, GATE_HALF = 9, POST_R = 2.5;   // ★ ゲートの柱（cm）
const GOAL = [90, 50], GOAL_R = 3, BOT_R = 3;                   // ★ ゴールと、ロボットの半径
const SIM_DT = 0.01, MAX_STEPS = 700;                            // 物理の 1 歩 = 0.01 秒、1 回の試行は 7 秒まで
const FACTORS = ['センサのノイズ', '遅れ（40〜90 ms）', '床の摩擦のばらつき', 'モータの強さのばらつき'];
const SHORT = ['ノイズ', '遅れ', '摩擦', 'モータ'];
const GAINS = [{ kp: 100, kd: 14, name: '理想の世界で速く調整した制御' }, { kp: 12, kd: 6, name: '現実を見越して、ゆっくりにした制御' }];
let realOn = [true, true, true, true], gainIx = 0, fast = false;
let worlds = [], factorTable = [], tableJobs = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(73); resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  worlds = [{ name: '理想の世界（シミュレーション）', on: [false, false, false, false] }, { name: '現実風の世界', on: realOn.slice() }];
  for (let w of worlds) { w.ok = 0; w.n = 0; w.paths = []; w.why = {}; w.sim = simNew(makeTrial(w.on), GAINS[gainIx]); }
  factorTable = []; tableJobs = [];
  for (let f = 0; f < 5; f++) { let on = [false, false, false, false]; if (f < 4) on[f] = true; else on = [true, true, true, true]; factorTable.push({ ok: 0, n: 0 }); for (let k = 0; k < 100; k++) tableJobs.push([f, on]); }
}
// ★ 1 回の試行の「世界の性質」を乱数で決める。on[i] = その現実らしさを入れるか（入れないと理想の値のまま）
function makeTrial(on) {
  let start = [8 + 6 * rnd(), 50 + 24 * (rnd() - 0.5)];
  let fr = 1.2 * (on[2] ? 0.2 + 0.8 * rnd() : 1), gain = on[3] ? 0.8 + 0.6 * rnd() : 1, lagN = on[1] ? rndInt(4, 9) : 0;
  return { start, fr, gain, sd: on[0] ? 1.2 : 0, lagN };
}
// ★ 制御則（どちらの世界でも同じ式）：目標点へ PD で引っぱる
function ctrlLaw(est, vel, wp, g) { return [g.kp * (wp[0] - est[0]) - g.kd * vel[0], g.kp * (wp[1] - est[1]) - g.kd * vel[1]]; }
function simNew(tr, g) { return { tr, g, p: tr.start.slice(), v: [0, 0], lag: lagNew(tr.lagN, tr.start.concat([0, 0])), stage: 0, k: 0, done: '', path: [tr.start.slice()] }; }
function simStep(sm) {
  let tr = sm.tr, p = sm.p, v = sm.v;
  let seen = lagPush(sm.lag, [p[0] + tr.sd * randn(), p[1] + tr.sd * randn(), v[0] + 4 * tr.sd * randn(), v[1] + 4 * tr.sd * randn()]);   // 見る（ノイズ → 遅れ）
  let est = [seen[0], seen[1]], vel = [seen[2], seen[3]];
  let wp = sm.stage === 0 ? [GATE_X - 14, GATE_Y] : sm.stage === 1 ? [GATE_X + 6, GATE_Y] : GOAL;   // ゲートの手前 → ゲートの先 → ゴール
  if (sm.stage < 2 && Math.hypot(wp[0] - est[0], wp[1] - est[1]) < 4) sm.stage++;
  let u = ctrlLaw(est, vel, wp, sm.g), un = Math.hypot(u[0], u[1]);
  if (un > 400) u = [(u[0] / un) * 400, (u[1] / un) * 400];   // モータの限界
  sm.v = [v[0] + SIM_DT * (tr.gain * u[0] - tr.fr * v[0]), v[1] + SIM_DT * (tr.gain * u[1] - tr.fr * v[1])];   // 動く（半陰的オイラー）
  sm.p = [p[0] + SIM_DT * sm.v[0], p[1] + SIM_DT * sm.v[1]]; sm.k++;
  if (sm.k % 3 === 0) sm.path.push(sm.p.slice());
  for (let sg of [-1, 1]) if (Math.hypot(sm.p[0] - GATE_X, sm.p[1] - (GATE_Y + sg * GATE_HALF)) < POST_R + BOT_R) sm.done = 'ぶつかった';
  if (!sm.done && sm.stage === 2 && Math.hypot(sm.p[0] - GOAL[0], sm.p[1] - GOAL[1]) < GOAL_R && Math.hypot(sm.v[0], sm.v[1]) < 3) sm.done = 'ok';
  if (!sm.done && sm.k >= MAX_STEPS) sm.done = '止まれない';
}
function runTrial(tr, g) { let sm = simNew(tr, g); while (!sm.done) simStep(sm); return sm; }

function draw() {
  background(...BG);
  for (let w of worlds) {
    for (let k = 0; k < (fast ? 120 : 4) && !w.sim.done; k++) simStep(w.sim);
    if (w.sim.done) { w.n++; if (w.sim.done === 'ok') w.ok++; else w.why[w.sim.done] = (w.why[w.sim.done] || 0) + 1; w.paths.push([w.sim.path, w.sim.done === 'ok']); if (w.paths.length > 30) w.paths.shift(); w.sim = simNew(makeTrial(w.on), GAINS[gainIx]); }
  }
  for (let k = 0; k < 6 && tableJobs.length; k++) { let [f, on] = tableJobs.shift(), sm = runTrial(makeTrial(on), GAINS[gainIx]); factorTable[f].n++; if (sm.done === 'ok') factorTable[f].ok++; }
  hudTitle('リアリティギャップ：シミュレーションでうまくいった制御は、現実でもうまくいく？', '1〜4 現実らしさを入れる/外す　G 制御：' + GAINS[gainIx].name + '　F 早送り ' + (fast ? 'ON' : 'OFF') + '　R 数え直し');
  let aw = Math.min((width - 100) / 2, (height - 330) * 1.6), ah = aw / 1.6;
  worlds.forEach((w, i) => drawWorld(w, 40 + i * (aw + 20), 120, aw, ah));
  // ---- 要因ごとの表
  let ty = 120 + ah + 90, cw = Math.min(170, (width - 280) / 5);
  note('現実らしさを 1 つずつ入れたら（各 100 回、いまの制御）', 40, ty, INK, 15);
  FACTORS.concat(['全部']).forEach((nm, f) => {
    let x = 40 + f * (cw + 10), t = factorTable[f], rate = t.n ? t.ok / t.n : 0;
    panelBox(x, ty + 12, cw, 64); noStroke(); fill(...(rate > 0.9 ? TEAL : rate > 0.6 ? GOLD : CRIM)); rect(x, ty + 70, cw * rate, 6, 3);
    note(nm, x + 10, ty + 34, DIMC, 12); note(t.n ? Math.round(100 * rate) + ' %' : '計算中…', x + 10, ty + 62, INK, 20);
  });
  note('組み合わせると、効き方が変わることもある（1〜4 で 1 つずつ外して確かめよう）。G で制御を変えると表も計算し直す', 40, ty + 104, DIMC, 13);
  drawSelfTest();
}
function drawWorld(w, x, y, ww, hh) {
  let s = ww / 100, oy = y - 50 * s + hh / 2, P = (p) => [x + p[0] * s, oy + p[1] * s];
  note(w.name + (w.on.some((v) => v) ? '：' + SHORT.filter((_, i) => w.on[i]).join('・') + ' あり' : '：ノイズなし・遅れなし・ばらつきなし'), x, y - 12, w.on.some((v) => v) ? ORANGE : STEEL, 14);
  noStroke(); fill(250, 248, 244); rect(x, y, ww, hh);
  for (let [pts, ok] of w.paths) { stroke(...(ok ? TEAL : CRIM), 70); strokeWeight(1.2); polyline(pts.map(P)); }
  stroke(...ORANGE); strokeWeight(2); polyline(w.sim.path.map(P));
  noStroke(); fill(...INK); for (let sg of [-1, 1]) { let q = P([GATE_X, GATE_Y + sg * GATE_HALF]); circle(q[0], q[1], POST_R * 2 * s); }
  let gq = P(GOAL); noFill(); stroke(...TEAL); strokeWeight(2); circle(gq[0], gq[1], GOAL_R * 2 * s);
  let bq = P(w.sim.p); noStroke(); fill(...ORANGE); circle(bq[0], bq[1], BOT_R * 2 * s);
  let rate = w.n ? w.ok / w.n : 0;
  note('成功 ' + w.ok + ' / ' + w.n + (w.n ? '（' + Math.round(100 * rate) + ' %）' : ''), x, y + hh + 26, INK, 18);
  note(Object.keys(w.why).map((k) => k + ' ' + w.why[k]).join('　'), x + 190, y + hh + 26, CRIM, 13);
  note('線 = 最近 30 回の道（緑 = 成功、赤 = 失敗）', x, y + hh + 48, DIMC, 12);
}

function keyPressed() {
  for (let i = 0; i < 4; i++) if (key === String(i + 1)) { realOn[i] = !realOn[i]; resetAll(); }
  if (key === 'g' || key === 'G') { gainIx = 1 - gainIx; resetAll(); }
  if (key === 'f' || key === 'F') fast = !fast;
  if (key === 'r' || key === 'R') resetAll();
  return false;
}

// やってみよう
// 1. F で早送りして、理想の世界と現実風の世界の成功の割合をくらべよう
// 2. 1〜4 で現実らしさを 1 つだけにすると、どれがいちばん効く？
// 3. G で「ゆっくりにした制御」にすると、現実でも成功するが、理想の世界では時間がかかる。どちらを選ぶ？
// 4. GAINS の kp を 60 や 150 にして、理想の世界と現実風の世界の差がどう変わるか見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(730);
  let lg = lagNew(4, 0), outs = []; for (let k = 1; k <= 8; k++) outs.push(lagPush(lg, k));
  check('遅れの箱：4 回前に入れた値が出てくる', outs.join(',') === '0,0,0,0,1,2,3,4');
  let ideal = makeTrial([false, false, false, false]);
  check('理想の世界の設定：ノイズ 0・遅れ 0・摩擦と強さは基準どおり', ideal.sd === 0 && ideal.lagN === 0 && ideal.fr === 1.2 && ideal.gain === 1);
  let okR = true; for (let k = 0; k < 200; k++) { let t = makeTrial([true, true, true, true]); if (!(t.fr >= 0.24 && t.fr <= 1.2 && t.gain >= 0.8 && t.gain <= 1.4 && t.lagN >= 4 && t.lagN <= 9)) okR = false; }
  check('現実風の世界の設定は、決めた範囲の中に入っている（200 回）', okR);
  let a = runTrial({ start: [10, 45], fr: 1.2, gain: 1, sd: 0, lagN: 0 }, GAINS[0]), b = runTrial({ start: [10, 45], fr: 1.2, gain: 1, sd: 0, lagN: 0 }, GAINS[0]);
  check('ノイズも遅れもなければ、同じ出発点から毎回まったく同じ道（決定的）', a.k === b.k && a.p[0] === b.p[0] && a.p[1] === b.p[1]);
  let okI = 0; for (let k = 0; k < 60; k++) if (runTrial(makeTrial([false, false, false, false]), GAINS[0]).done === 'ok') okI++;
  let okReal = 0; for (let k = 0; k < 200; k++) if (runTrial(makeTrial([true, true, true, true]), GAINS[0]).done === 'ok') okReal++;
  check('理想の世界では、速い制御が 60 回中 ' + okI + ' 回成功（95% 以上）', okI >= 57);
  check('同じ制御でも、現実風の世界では成功が減る：' + Math.round(okReal / 2) + ' %（90% 未満）', okReal < 180);
  let okSlow = 0; for (let k = 0; k < 100; k++) if (runTrial(makeTrial([true, true, true, true]), GAINS[1]).done === 'ok') okSlow++;
  check('ゆっくりにした制御は、現実風の世界で ' + okSlow + ' / 100 成功（速い制御より多い）', okSlow / 100 > okReal / 200 + 0.05);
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
// ---- 物理の道具
function rk4(f, x, dt) {               // ★ 4 次のルンゲ–クッタ：x' = f(x) を dt だけ進める
  let k1 = f(x), k2 = f(x.map((v, i) => v + 0.5 * dt * k1[i])), k3 = f(x.map((v, i) => v + 0.5 * dt * k2[i])), k4 = f(x.map((v, i) => v + dt * k3[i]));
  return x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
function lagNew(n, v0) { return { buf: new Array(Math.max(1, n + 1)).fill(v0), k: 0 }; }   // 遅れの箱：n 回前に入れた値が出てくる
function lagPush(d, v) { d.buf[d.k] = v; d.k = (d.k + 1) % d.buf.length; return d.buf[d.k]; }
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
