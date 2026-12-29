// ============================================
// 13 点が生きて見える ─ 2 つの点だけの動き。赤茶の点の「動きの規則」を変えると、追う・逃げる・ためらうように見える。
// 指標を動きから計算する：反応 = 進む向きと相手の向きのそろい方（+1 まっすぐ相手へ、−1 反対へ、0 無関係）、
//   速さの変化 = 速さの標準偏差 ÷ 平均、向きの変え方 = 1 秒あたりの曲がり。生きもの度は、この教材で決めた模型。
// 1 追う　2 逃げる　3 ためらう　4 でたらめ歩き　5 別の録画を再生（追う動きのまま、相手だけ別人）
// マウス 押しているあいだ、青い点を動かす　N 新しい道　V 軌跡　A 自動　R 最初から　S 画像を保存
// （動きの規則は 1/60 秒ごとの更新。速度は「ねらいの速度」へ時定数 0.15 秒で近づく厳密な式）
// ============================================

const RULE13 = ['追う', '逃げる', 'ためらう', 'でたらめ歩き', '別の録画'];
const DT13 = 1 / 60, SPD13 = 0.32, TAU13 = 0.15;                       // ★ 刻み [秒]、速さ [画面の高さ/秒]、速度の追いつきの時定数 [秒]
let rule13 = 0, seed13 = 1, auto13 = true, tm13 = 0, trail13 = true, sim13 = null, acc13 = 0, table13 = [], live13 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll13() { rule13 = 0; seed13 = 1; auto13 = true; tm13 = 0; trail13 = true; start13(); table13 = RULE13.map((r, k) => { let v = [1, 2, 3].map((s) => index13(run13(k, 40 + s, 20).log)); return ['react', 'vary', 'turn', 'life'].map((q) => meanOf(v.map((e) => e[q]))); }); }
function start13() { sim13 = newSim13(rule13, seed13); acc13 = 0; live13 = index13([]); }
function newSim13(rule, seed) {          // A = 赤茶（規則で動く）、B = 青（なめらかに歩き回る）、G = 録画の中の相手（規則 5 だけで使う）。広さは 1.4 × 1
  return { rule, st: (1300 + seed * 7) >>> 0, t: 0, a: { x: 0.35, y: 0.3, vx: 0, vy: 0, h: 0.5 }, b: { x: 0.95, y: 0.65, vx: 0, vy: 0, h: 2 }, g: { x: 0.95, y: 0.65, vx: 0, vy: 0, h: 4 }, mood: 0, left: 0, log: [] };
}
function wander13(p, sd, sp) {           // 向きを少しずつ変えて歩く。かべの近くでは、まん中へ向き直る
  p.h += sd * Math.sqrt(DT13) * randn(); let mx = 0.7 - p.x, my = 0.5 - p.y, near13 = p.x < 0.14 || p.x > 1.26 || p.y < 0.14 || p.y > 0.86;
  if (near13) { let d = Math.atan2(my, mx) - p.h; d = Math.atan2(Math.sin(d), Math.cos(d)); p.h += d * Math.min(1, 6 * DT13); } return [sp * Math.cos(p.h), sp * Math.sin(p.h)];
}
function move13(p, v) { let k = 1 - Math.exp(-DT13 / TAU13); p.vx += (v[0] - p.vx) * k; p.vy += (v[1] - p.vy) * k; p.x = clampv(p.x + p.vx * DT13, 0.03, 1.37); p.y = clampv(p.y + p.vy * DT13, 0.03, 0.97); }
function stepSim13(s, hand) {            // 1/60 秒ぶん進める。hand があれば、青い点はマウスの場所へ
  rngPush(1); rngState = s.st; let A = s.a, B = s.b, vb = wander13(B, 1.6, SPD13 * 0.8), vg = wander13(s.g, 1.6, SPD13 * 0.8), rw = wander13(A, s.rule === 3 ? 2.6 : 1.2, SPD13), u = rnd();
  if (hand) { let dx = hand[0] - B.x, dy = hand[1] - B.y, d = Math.hypot(dx, dy), q = Math.min(1.1, d * 5); vb = d > 0.005 ? [(dx / d) * q, (dy / d) * q] : [0, 0]; }
  let to = s.rule === 4 ? s.g : B, dx = to.x - A.x, dy = to.y - A.y, d = Math.max(1e-6, Math.hypot(dx, dy)), e = [dx / d, dy / d], v = rw;
  if (s.rule === 0 || s.rule === 4) { let q = SPD13 * clampv((d - 0.05) / 0.08, 0, 1); v = [e[0] * q, e[1] * q]; }                     // 追う：相手へまっすぐ
  if (s.rule === 1) { let near13 = d < 0.5, wx = (A.x < 0.2 ? 1 : A.x > 1.2 ? -1 : 0), wy = (A.y < 0.2 ? 1 : A.y > 0.8 ? -1 : 0), fx = -e[0] + 1.1 * wx, fy = -e[1] + 1.1 * wy, L = Math.hypot(fx, fy) || 1, q = SPD13 * (near13 ? 1.25 : 0.12); v = [(fx / L) * q, (fy / L) * q]; }   // 逃げる：近いと速く反対へ
  if (s.rule === 2) { s.left -= DT13; if (s.left <= 0) { s.mood = d < 0.16 ? 2 : s.mood === 0 ? 1 : s.mood === 1 ? (u < 0.4 ? 2 : 0) : 1; s.left = [0.9, 0.55, 0.45][s.mood] * (0.7 + 0.6 * u); } let q = [0.9, 0, -0.55][s.mood] * SPD13; v = [e[0] * q, e[1] * q]; }   // ためらう：近づく・止まる・少し下がる
  move13(A, v); move13(B, vb); move13(s.g, vg); s.t += DT13; s.st = rngState; rngPop();
  s.log.push([A.x, A.y, A.vx, A.vy, B.x, B.y]); if (s.log.length > 1200) s.log.shift();
}
function run13(rule, seed, sec) { let s = newSim13(rule, seed), n = Math.round(sec / DT13); for (let i = 0; i < n; i++) stepSim13(s, null); return s; }
function index13(log) {                  // 動きの記録だけから指標を計算（規則は知らない）
  let c = 0, n = 0, sp = [], tn = 0, mt = 0; for (let i = 0; i < log.length; i++) { let q = log[i], v = Math.hypot(q[2], q[3]), dx = q[4] - q[0], dy = q[5] - q[1], d = Math.hypot(dx, dy); sp.push(v); if (v > 0.03 && d > 1e-6) { c += (q[2] * dx + q[3] * dy) / (v * d); n++; if (i) { let p = log[i - 1]; if (Math.hypot(p[2], p[3]) > 0.03) { tn += Math.abs(Math.atan2(p[2] * q[3] - p[3] * q[2], p[2] * q[2] + p[3] * q[3])); mt += DT13; } } } }
  let react = n ? c / n : 0, vary = meanOf(sp) > 1e-6 ? Math.sqrt(varOf(sp)) / meanOf(sp) : 0, turn = mt > 0 ? tn / mt : 0; return { react, vary, turn, life: 100 * (0.7 * Math.min(1, Math.abs(react)) + 0.3 * Math.min(1, vary / 0.8)) };   // 模型：反応 7 割 + 速さの変化 3 割
}
function box13() { let h = Math.min(height - 190, (width * 0.6) / 1.4); return { x: 44, y: 100, h, w: h * 1.4 }; }

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000), b = box13(), hand = mouseIsPressed && mouseX > b.x && mouseX < b.x + b.w && mouseY > b.y && mouseY < b.y + b.h ? [(mouseX - b.x) / b.h, (mouseY - b.y) / b.h] : null;
  if (auto13) { tm13 += dt; if (tm13 > 9) { tm13 = 0; rule13 = (rule13 + 1) % 5; seed13++; start13(); } }
  acc13 += dt; while (acc13 >= DT13) { stepSim13(sim13, hand); acc13 -= DT13; } if (frameCount % 10 === 0) live13 = index13(sim13.log.slice(-480));
  hudTitle('点が生きて見える：動きだけで「追う・逃げる・ためらう」', '1〜5 赤茶の点の規則（' + RULE13[rule13] + '）　マウスを押す 青い点を動かす　N 新しい道　V 軌跡　A 自動' + (auto13 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  noStroke(); fill(...PANEL); rect(b.x, b.y, b.w, b.h, 12); let X = (x) => b.x + x * b.h, Y = (y) => b.y + y * b.h, L = sim13.log.slice(-170);
  if (trail13) L.forEach((q, i) => { if (i % 5) return; let t = i / L.length; fill(166, 88, 48, 110 * t); circle(X(q[0]), Y(q[1]), 4 + 9 * t); fill(40, 82, 150, 90 * t); circle(X(q[4]), Y(q[5]), 4 + 9 * t); });
  let A = sim13.a, B = sim13.b; fill(...COBALT); circle(X(B.x), Y(B.y), 30); fill(...IRON); circle(X(A.x), Y(A.y), 30);
  let v = Math.hypot(A.vx, A.vy); if (v > 0.03) { stroke(...IRON); strokeWeight(2); line(X(A.x), Y(A.y), X(A.x + A.vx * 0.22), Y(A.y + A.vy * 0.22)); }
  note('点には目も顔もない。「気持ち」は、見る人が動きから読みとったもの', b.x, b.y + b.h + 28, INK, 14); if (rule13 === 4) note('赤茶の点は「追う」とまったく同じ規則で、見えない別の相手を追っている', b.x, b.y + b.h + 50, IRON, 14); else note('赤茶の点と青い点の、直前 8 秒の動きから指標を計算している', b.x, b.y + b.h + 50, DIMC, 13);
  // ---- 右：指標
  let x0 = b.x + b.w + 54, w = width - x0 - 40, q = live13, rows = [['反応（相手の向きとのそろい方）', q.react, -1, 1, IRON], ['速さの変化（標準偏差 ÷ 平均）', q.vary, 0, 1.6, AMBERC], ['向きの変え方 [ラジアン/秒]', q.turn, 0, 5, CELADON], ['生きもの度（模型、0〜100）', q.life, 0, 100, COBALT]];
  rows.forEach((r, i) => { let y = 122 + i * 56; note(r[0], x0, y, INK, 14); noteR(fmtN(r[1], i === 3 ? 0 : 2), x0 + w, y, INK, 16); noStroke(); fill(...LINEC); rect(x0, y + 10, w, 12, 6); let p = clampv((r[1] - r[2]) / (r[3] - r[2]), 0, 1), z = r[2] < 0 ? 0.5 : 0; fill(...r[4]); rect(x0 + w * Math.min(p, z), y + 10, Math.max(3, w * Math.abs(p - z)), 12, 4); if (z) { fill(...DIMC); rect(x0 + w / 2 - 1, y + 6, 2, 20); } });
  let y1 = 372; note('5 つの規則をくらべる（20 秒 × 3 回の平均）', x0, y1, INK, 14); let g = { x: x0 + 30, y: y1 + 30, w: w - 32, h: height - y1 - 30 - 130, x0: -0.6, x1: 4.6, y0: -1.05, y1: 1.05 }; plotAxes(g, '', '反応（茶）と 生きもの度 ÷ 100（青）', [], [-1, 0, 1]); stroke(...DIMC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  let cw = g.w / 5.2; table13.forEach((r, i) => { noStroke(); let on = i === rule13 ? 255 : 120, z = gY(g, 0), a = gY(g, r[0]), l = gY(g, r[3] / 100); fill(166, 88, 48, on); rect(gX(g, i) - cw * 0.34, Math.min(z, a), cw * 0.32, Math.max(2, Math.abs(a - z))); fill(40, 82, 150, on); rect(gX(g, i) + cw * 0.02, l, cw * 0.32, Math.max(2, z - l)); noteC(['追う', '逃げる', 'ためらう', 'でたらめ', '別の録画'][i], gX(g, i), g.y + g.h + 18, i === rule13 ? INK : DIMC, 12); });
  note('「別の録画」は追う動きそのもの。', x0, height - 82); note('相手が変わるだけで、反応は 0 に近づく', x0, height - 62);
  drawSelfTest();
}
function setRule13(k) { rule13 = k; tm13 = 0; auto13 = false; start13(); }
function mousePressed() { auto13 = false; }
function keyPressed() {
  if (key >= '1' && key <= '5') setRule13(+key - 1);
  if (key === 'n' || key === 'N') { seed13++; start13(); }
  if (key === 'v' || key === 'V') trail13 = !trail13;
  if (key === 'a' || key === 'A') { auto13 = !auto13; tm13 = 0; }
  if (key === 'r' || key === 'R') resetAll13();
  if (key === 's' || key === 'S') saveCanvas('animacy', 'png');
  return false;
}

// やってみよう
// 1. 数字を見ないで 1〜4 を見くらべ、1 つずつ物語をつけてみよう。となりの人と同じ物語になった？
// 2. マウスを押して青い点を動かそう。3（ためらう）は、近づくとどうする？
// 3. 5 は、動きだけなら 1 と同じ規則。それでも「追っている」と見えない瞬間があるのはなぜ？
// 4. ★ 規則 3 の 0.9・0.55・0.45（近づく・止まる・下がる時間）を変えて、「こわがり」「図太い」点を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let I = RULE13.map((r, k) => [1, 2, 3, 4, 5, 6].map((s) => index13(run13(k, s, 20).log))), all = (k, f) => I[k].every(f), mean13 = (k, q) => meanOf(I[k].map((e) => e[q]));
  check('追う点は、相手のほうを向きつづける（6 回とも反応 0.8 以上）', all(0, (e) => e.react > 0.8)); check('逃げる点の反応は、6 回とも −0.3 以下', all(1, (e) => e.react < -0.3));
  check('でたらめ歩きの反応は、平均で 0 に近い（±0.25）', Math.abs(mean13(3, 'react')) < 0.25);
  check('生きもの度：追う点はいつも、でたらめ歩きのどの回よりも高い', Math.min(...I[0].map((e) => e.life)) > Math.max(...I[3].map((e) => e.life)));
  check('ためらう点は、追う点より速さの変化が大きい', Math.min(...I[2].map((e) => e.vary)) > Math.max(...I[0].map((e) => e.vary)));
  check('追う規則のままでも、相手が別人なら反応は半分以下になる', Math.abs(mean13(4, 'react')) < 0.5 * mean13(0, 'react'));
  let h = (s) => intHash(run13(2, s, 5).log), inside = [0, 1, 2, 3, 4].every((k) => run13(k, 9, 20).log.every((q) => q[0] >= 0.03 && q[0] <= 1.37 && q[1] >= 0.03 && q[1] <= 0.97)); check('同じ種なら同じ動き、点は画面から出ない', h(3) === h(3) && h(3) !== h(4) && inside);
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
