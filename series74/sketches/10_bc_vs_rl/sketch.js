// ============================================
// 10 まねるか、試行錯誤か ─ 同じ迷路を 3 つのやり方で解く。報酬はゴールに着いたときの +1 だけ（割引 γ で「早く着くほどよい」）。
//   まねる（行動クローニング）：お手本の行動を表に写すだけ。すぐできるが、お手本どまり
//   試行錯誤（Q 学習）：何もないところから。遅いが、お手本の知らない近道を見つけうる
//   まねてから試行錯誤：お手本の道の Q をはじめに入れておき、そこから Q 学習で仕上げる
// お手本の人は「古い地図」で計画するので、壁の扉（○）が開いていることを知らず、遠回りする。強化学習はシリーズ 63（05 Q 学習）。
// スペース 一時停止 / F 速さ / D 扉を閉める・開ける / ↑↓ 探索の ε / R やり直す
// ============================================

const GW10 = 11, GH10 = 9, NS10 = GW10 * GH10, MAX_EP = 60, EPISODES = 600;   // ★ 迷路の大きさ、1 回の最大歩数、試行の回数
const ALPHA = 0.5, GAMMA10 = 0.95;       // ★ Q 学習の学習率と割引率
// 壁：x = 5 の列（下のはしだけ通れる）。まん中の扉 (5, 4) は本当の地図では開いている
const WALL_X = 5, DOOR_Y = 4;
const START10 = WALL_X - 1, GOAL10 = WALL_X + 1;   // 壁の左上から右上へ
const ACTS = [[1, 0], [-1, 0], [0, 1], [0, -1]];   // 右・左・下・上
let doorOpen = true, eps10 = 0.3, learners = [], demo10 = [], bcTable = [], optG = 0, expG = 0, paused = false, fast = false, seedNo = 1, learnerCols = [];

function setup() {
  createCanvas(windowWidth, windowHeight); learnerCols = [CHALK, SKY, PINK];
  selfTest();
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// 壁：x = 5 の列（下のはしだけ通れる）。まん中の扉 (5, 4) は本当の地図では開いている
function isWall(x, y, open) { return x === WALL_X && y < GH10 - 1 && !(open && y === DOOR_Y); }
function move10(s, a, open) { let x = (s % GW10) + ACTS[a][0], y = Math.floor(s / GW10) + ACTS[a][1]; return x < 0 || x >= GW10 || y < 0 || y >= GH10 || isWall(x, y, open) ? s : y * GW10 + x; }
function bfsDist(open) {                // ゴールからの最短歩数（幅優先探索）
  let d = new Array(NS10).fill(Infinity), q = [GOAL10]; d[GOAL10] = 0;
  while (q.length) { let u = q.shift(); for (let s = 0; s < NS10; s++) if (d[s] === Infinity && s !== GOAL10) for (let a = 0; a < 4; a++) if (move10(s, a, open) === u && move10(s, a, open) !== s) { d[s] = d[u] + 1; q.push(s); break; } }
  return d;
}
// ★ お手本：古い地図（扉は閉まっている）で最短路を計画する
function expertDemo() { let d = bfsDist(false), s = START10, path = [s], acts = []; while (s !== GOAL10 && path.length < 100) { let a = [0, 1, 2, 3].find((k) => { let n = move10(s, k, false); return n !== s && d[n] === d[s] - 1; }); acts.push(a); s = move10(s, a, false); path.push(s); } return { path, acts }; }
function greedyA(Q, s) { let b = 0; for (let a = 1; a < 4; a++) if (Q[s][a] > Q[s][b]) b = a; return b; }
function evalGreedy(Q, open) {           // 貪欲に走らせて、ゴールまでの歩数（着かなければ MAX_EP）
  let s = START10, path = [s];
  for (let t = 0; t < MAX_EP; t++) { s = move10(s, greedyA(Q, s), open); path.push(s); if (s === GOAL10) return { G: t + 1, path }; }
  return { G: MAX_EP, path };
}
function newQ(fill) { let Q = []; for (let s = 0; s < NS10; s++) Q.push([fill, fill, fill, fill]); return Q; }
// ★ Q 学習の 1 歩：Q(s, a) ← Q(s, a) + α (r + γ max Q(s′, ·) − Q(s, a))（ゴールでは max の項なし）
function qUpdate(Q, s, a, r, s2, done) { let target = r + (done ? 0 : GAMMA10 * Math.max(...Q[s2])); Q[s][a] += ALPHA * (target - Q[s][a]); return Q[s][a]; }
function runEpisode(L) {
  let s = START10;
  for (let t = 0; t < MAX_EP; t++) {
    let a = rnd() < eps10 ? Math.floor(rnd() * 4) : (() => { let m = Math.max(...L.Q[s]), c = [0, 1, 2, 3].filter((k) => L.Q[s][k] === m); return c[Math.floor(rnd() * c.length)]; })();
    let s2 = move10(s, a, doorOpen), done = s2 === GOAL10;
    qUpdate(L.Q, s, a, done ? 1 : 0, s2, done); s = s2; if (done) break;
  }
}
function restart() {
  seedRng(7410 + seedNo); let dm = expertDemo(); demo10 = dm.path;
  bcTable = new Array(NS10).fill(-1); dm.path.slice(0, -1).forEach((s, t) => (bcTable[s] = dm.acts[t]));   // ★ まねる：訪れた状態 → お手本の行動
  let Qbc = newQ(0); for (let s = 0; s < NS10; s++) if (bcTable[s] >= 0) Qbc[s][bcTable[s]] = 1;   // 表の方策を Q の形に（貪欲 = お手本の行動）
  let Qmix = newQ(0), n = dm.acts.length;                  // ★ まねてから：お手本の道の Q に「そこからの収益」を入れておく
  dm.path.slice(0, -1).forEach((s, t) => (Qmix[s][dm.acts[t]] = Math.pow(GAMMA10, n - t - 1)));
  learners = [{ name: 'まねる（行動クローニング）', Q: Qbc, learn: false, hist: [], solved: -1 }, { name: '試行錯誤（Q 学習）', Q: newQ(0), learn: true, hist: [], solved: -1 }, { name: 'まねてから試行錯誤', Q: Qmix, learn: true, hist: [], solved: -1 }];
  let d = bfsDist(doorOpen); optG = d[START10]; expG = n;
}

function draw() {
  background(...BG);
  let reps = fast ? 4 : 1;
  if (!paused) for (let k = 0; k < reps; k++) for (let L of learners) {
    if (L.hist.length >= EPISODES) continue;
    if (L.learn) runEpisode(L);
    let G = evalGreedy(L.Q, doorOpen).G; L.hist.push(G);
    if (L.solved < 0 && G <= optG) L.solved = L.hist.length;
  }
  hudTitle('まねるか、試行錯誤か：お手本の遠回りを超えられる？', 'スペース 一時停止　F 速さ ' + (fast ? '×4' : '×1') + '　D 扉を ' + (doorOpen ? '閉める' : '開ける') + '　↑↓ 探索の ε = ' + fmtN(eps10, 2) + '　R やり直す');
  // ---- 迷路
  let cell = Math.min((width * 0.45) / GW10, (height - 260) / GH10), x0 = 30, y0 = 110;
  for (let s = 0; s < NS10; s++) {
    let x = s % GW10, y = Math.floor(s / GW10); noStroke();
    fill(...(isWall(x, y, doorOpen) ? [70, 60, 55] : PANEL)); rect(x0 + x * cell, y0 + y * cell, cell - 2, cell - 2, 3);
    if (x === WALL_X && y === DOOR_Y) { noFill(); stroke(...(doorOpen ? LEAF : [255, 110, 110])); strokeWeight(3); circle(x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell, cell * 0.5); }
  }
  let cc = (s, o) => [x0 + (s % GW10 + 0.5) * cell + o, y0 + (Math.floor(s / GW10) + 0.5) * cell + o];
  stroke(CHALK[0], CHALK[1], CHALK[2], 90); strokeWeight(10); polyline(demo10.map((s) => cc(s, 0)));
  learners.forEach((L, i) => { stroke(...learnerCols[i]); strokeWeight(3); polyline(evalGreedy(L.Q, doorOpen).path.map((s) => cc(s, (i - 1) * 5))); });
  noStroke(); fill(...INK); textAlign(CENTER, CENTER); textSize(cell * 0.35); text('S', ...cc(START10, 0)); fill(...LEAF); text('G', ...cc(GOAL10, 0));
  note('太い黄 = お手本の道（古い地図で計画）　細い線 = それぞれのいまの貪欲な道', x0, y0 + GH10 * cell + 24, INK, 13);
  // ---- 成績の表
  let ty = y0 + GH10 * cell + 60;
  note('やり方', x0, ty, DIMC, 13); note('いまの歩数', x0 + 230, ty, DIMC, 13); note('最適に届いた回', x0 + 330, ty, DIMC, 13);
  learners.forEach((L, i) => { let y = ty + 24 + i * 22, last = L.hist.length ? L.hist[L.hist.length - 1] : 0; note(L.name, x0, y, learnerCols[i], 14); note(String(last), x0 + 230, y, INK, 14); note(L.solved > 0 ? L.solved + ' 回め' : '—', x0 + 330, y, INK, 14); });
  note('お手本 ' + expG + ' 歩　最適（本当の地図）' + optG + ' 歩', x0, ty + 24 + 3 * 22 + 6, DIMC, 13);
  // ---- 学習曲線
  let px = x0 + GW10 * cell + 50, g = { x: px + 30, y: 130, w: width - px - 70, h: height - 260, x0: 0, x1: EPISODES, y0: 0, y1: MAX_EP };
  plotAxes(g, 'エピソード（試行の回数）', '貪欲に走らせたときのゴールまでの歩数（着かなければ ' + MAX_EP + '）', [0, 200, 400, 600], [0, 10, 20, 30, 40, 50, 60]);
  stroke(...LEAF); strokeWeight(1); drawingContext.setLineDash([5, 6]); line(g.x, gY(g, optG), g.x + g.w, gY(g, optG)); stroke(...CHALK); line(g.x, gY(g, expG), g.x + g.w, gY(g, expG)); drawingContext.setLineDash([]);
  noStroke(); fill(...LEAF); textSize(12); textAlign(RIGHT, BOTTOM); text('最適 ' + optG + ' 歩', g.x + g.w - 4, gY(g, optG) - 2); fill(...CHALK); text('お手本 ' + expG + ' 歩', g.x + g.w - 4, gY(g, expG) - 2);
  learners.forEach((L, i) => drawCurve(g, L.hist, learnerCols[i], i === 0 ? 4 : 2));
  legend(g.x + 10, g.y + g.h + 50, learners.map((L, i) => [learnerCols[i], L.name]));
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') paused = !paused;
  if (key === 'f' || key === 'F') fast = !fast;
  if (key === 'd' || key === 'D') { doorOpen = !doorOpen; restart(); }
  if (key === 'r' || key === 'R') { seedNo++; restart(); }
  if (key === UP_ARROW) { eps10 = Math.min(0.5, Math.round((eps10 + 0.05) * 100) / 100); restart(); }
  if (key === DOWN_ARROW) { eps10 = Math.max(0, Math.round((eps10 - 0.05) * 100) / 100); restart(); }
  return false;
}

// やってみよう
// 1. 3 本の曲線：最初から高いのは？ 最後にいちばん高いのは？ 「最適に届いた回」をくらべよう
// 2. D で扉を閉めると、お手本の道が最適になる。そのときの試行錯誤は何のため？
// 3. ε = 0 にすると、まねてから試行錯誤は近道を見つけられる？
// 4. 本物のロボットで「試行錯誤」が高くつくのはなぜ？ まねてから仕上げる理由を考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(7410);
  let dm = expertDemo(), tbl = new Array(NS10).fill(-1); dm.path.slice(0, -1).forEach((s, t) => (tbl[s] = dm.acts[t]));
  check('まねる表：お手本が訪れたどの状態でも、表の行動 = お手本の行動（' + dm.acts.length + ' 歩）', dm.path.slice(0, -1).every((s, t) => tbl[s] === dm.acts[t]));
  let dOld = bfsDist(false), dNew = bfsDist(true);
  check('お手本の道の長さ = 古い地図での最短歩数（' + dm.acts.length + ' = ' + dOld[START10] + '）', dm.acts.length === dOld[START10] && dm.path[dm.path.length - 1] === GOAL10);
  check('扉が開いた本当の地図の最短（' + dNew[START10] + ' 歩）はお手本より短い', dNew[START10] < dOld[START10]);
  // 価値反復（γ = 1、ゴールで終わり）の最適値 = 幅優先探索の最短歩数から計算した収益
  let V = new Array(NS10).fill(0);
  for (let k = 0; k < 200; k++) for (let s = 0; s < NS10; s++) if (s !== GOAL10) V[s] = Math.max(...[0, 1, 2, 3].map((a) => { let n = move10(s, a, true); return n === GOAL10 ? 1 : GAMMA10 * V[n]; }));
  let okV = true; for (let s = 0; s < NS10; s++) if (s !== GOAL10 && dNew[s] < Infinity && !near(V[s], Math.pow(GAMMA10, dNew[s] - 1), 1e-9)) okV = false;
  check('価値反復の最適値 V(s) = γ^(最短歩数 − 1)（全部の通れるマスで一致）', okV);
  let Q = newQ(0); Q[5][2] = 3; Q[14] = [1, 4, -2, 0];
  let v = qUpdate(Q, 5, 2, 0, 14, false);
  check('Q 学習の 1 歩 = 3 + 0.5 (0 + 0.95 × max(1, 4, −2, 0) − 3) = 2.4', near(v, 3 + 0.5 * (0.95 * 4 - 3), 1e-12));
  check('ゴールに着いた歩では次の Q を足さない：0 + 0.5 (1 − 0) = 0.5', near(qUpdate(newQ(0), 7, 0, 1, GOAL10, true), 0.5, 1e-12));
  let Qm = newQ(0), n = dm.acts.length; dm.path.slice(0, -1).forEach((s, t) => (Qm[s][dm.acts[t]] = Math.pow(GAMMA10, n - t - 1)));
  check('まねてから：はじめの貪欲な道 = お手本の道（' + evalGreedy(Qm, true).G + ' 歩 = ' + n + ' 歩）', evalGreedy(Qm, true).G === n);
  reportSelfTest();
}

// ==================================================
// ここから下は「模倣学習の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板とチョーク：黄 = お手本（専門家）、桃 = まねした方策（学習したロボット））
const BG = [24, 36, 31];                // 背景（深い緑の黒板）
const INK = [238, 238, 228];            // 文字（チョークの白）
const CHALK = [246, 220, 110], PINK = [242, 140, 168], SKY = [128, 196, 232], LEAF = [150, 214, 134], ORNG = [240, 168, 96], LILAC = [184, 164, 236];
const DIMC = [150, 166, 158], PANEL = [34, 50, 44], LINEC = [72, 94, 84];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wrapAng(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
