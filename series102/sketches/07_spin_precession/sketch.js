// ============================================
// 07 スピンの歳差運動 ─ 水素の原子核は小さな磁石のようにふるまう。強い磁場 B0 の中で、たくさんの核を合わせた「磁化 M」は、
// ふつうは磁場の向き（z）にそろっている。90°パルスで横に倒すと、ラーモア周波数 f = 42.58 MHz/T × B0 で首を振りながら回り、
// まわりのコイルに信号を出す。そして 横の成分は T2 で消え、縦の成分は T1 でもとにもどる（ブロッホ方程式）。
// ここでは 1 本の矢印（古典的な磁化ベクトル）で考える。量子の「スピン」とブロッホ球は series25 へ
// スペース 90°パルス　1 30°　2 180°　↑↓ 磁場 B0　V いっしょに回る座標　A 自動　R 最初から　S 保存
// ============================================

const T1A = 900, T2A = 200;              // ★ 緩和の時間 [ms]（学習用の値。いつも T2 ≦ T1）
const BLIST07 = [0.5, 1, 1.5, 3, 7];     // 磁場の強さ [T]
const SLOW07 = 0.1;                      // ★ 緩和の時間の進み方（画面の 1 秒 = 100 ms）
const TURN07 = 1.5;                      // 1.5 T のとき、画面で 1 秒に何回まわすか（本物は 1 秒に約 6400 万回）
let ib07 = 2, mag07 = [0, 0, 1], time07 = 0, turn07 = 0, trace07 = [], flip07 = null, rotView07 = false, auto07 = true, since07 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { mag07 = [0, 0, 1]; time07 = 0; turn07 = 0; trace07 = []; flip07 = null; since07 = 0; startFlip(90); }
function larmorMHz(b) { return GAMMA * b; }
function startFlip(deg) { if (!flip07) flip07 = { deg, done: 0 }; }       // パルス。画面では 0.5 秒かけて倒して見せる（本物は 1 ミリ秒ほどで、そのあいだの緩和は無視する）
function stepAll(sec) {
  turn07 = (turn07 + (2 * Math.PI * TURN07 * BLIST07[ib07] * sec) / 1.5) % (2 * Math.PI);
  if (flip07) { let d = Math.min(flip07.deg - flip07.done, (flip07.deg * sec) / 0.5); mag07 = rotMy(mag07, (d * Math.PI) / 180); flip07.done += d; if (flip07.done >= flip07.deg - 1e-9) { flip07 = null; since07 = 0; } }
  else { let ms = sec * 1000 * SLOW07; mag07 = freeM(mag07, ms, T1A, T2A, 0); time07 += ms; since07 += ms; trace07.push([time07, Math.hypot(mag07[0], mag07[1]), mag07[2], mag07[0] * Math.cos(turn07) + mag07[1] * Math.sin(turn07)]); while (trace07.length && trace07[0][0] < time07 - 1500) trace07.shift(); }
  if (auto07 && !flip07 && since07 > 1100) startFlip(90);
}

function draw() {
  roomBg();
  hudTitle('スピンの歳差運動：倒した磁化が、回りながらもどる', 'スペース 90°パルス　1 30°　2 180°　↑↓ 磁場 B0　V いっしょに回る座標　A 自動　R 最初から　S 保存');
  stepAll(Math.min(deltaTime, 50) / 1000);
  let cx = width * 0.23, cy = height * 0.46, r = Math.min(200, width * 0.18, height * 0.28);
  let az = 0.6, el = 0.35, P = (v) => { let x = v[0] * Math.cos(az) - v[1] * Math.sin(az), y = v[0] * Math.sin(az) + v[1] * Math.cos(az); return [cx + r * x, cy - r * (v[2] * Math.cos(el) - y * Math.sin(el))]; };
  noFill(); stroke(...LINEC); strokeWeight(1.5); ellipse(cx, cy, 2 * r, 2 * r); let eq = []; for (let k = 0; k <= 72; k++) eq.push(P([Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36), 0])); stroke(...LINEC); polyline(eq);
  // 水素の磁化は、磁場の先（+z）から見て時計まわりに首を振る
  let ph = rotView07 ? 0 : -turn07, rot = (m) => [m[0] * Math.cos(ph) - m[1] * Math.sin(ph), m[0] * Math.sin(ph) + m[1] * Math.cos(ph), m[2]];
  stroke(...DIMC); strokeWeight(1.5); arrowLine(...P([0, 0, -1.1]), ...P([0, 0, 1.25]), 12); arrowLine(cx, cy, ...P([1.15, 0, 0]), 9); arrowLine(cx, cy, ...P([0, 1.15, 0]), 9);
  let zt = P([0, 0, 1.32]), xt = P([1.27, 0, 0]), yt = P([0, 1.27, 0]); note('z（磁場 B0）', zt[0] + 10, zt[1] + 8, DIMC, 14); note(rotView07 ? "x'" : 'x', xt[0] - 4, xt[1] + 5, DIMC, 14); note(rotView07 ? "y'" : 'y', yt[0] - 4, yt[1], DIMC, 14);
  let M = rot(mag07), tip = P(M), sh = P([M[0], M[1], 0]); stroke(ICE[0], ICE[1], ICE[2], 150); strokeWeight(2); line(cx, cy, ...sh); stroke(ICE[0], ICE[1], ICE[2], 70); line(...sh, ...tip); stroke(...AMB); strokeWeight(5); arrowLine(cx, cy, ...tip, 16);
  // ---- コイル：横の成分が回ると電圧が出る
  let co = P([1.5, 0, 0]); noFill(); stroke(...MINT); strokeWeight(3); for (let k = 0; k < 3; k++) ellipse(co[0] + k * 7, co[1] + 4, 16, 54); note('コイル', co[0] - 14, co[1] + 50, MINT, 13);
  let f = larmorMHz(BLIST07[ib07]);
  note('磁場 ' + BLIST07[ib07] + ' T（↑↓）→ ラーモア周波数 ' + fmtN(f, 2) + ' MHz', 50, height - 168, AMB, 17);
  note('横の成分 Mxy = ' + fmtN(Math.hypot(mag07[0], mag07[1]), 2) + '　縦の成分 Mz = ' + fmtN(mag07[2], 2) + '　長さ |M| = ' + fmtN(lenM(mag07), 2), 50, height - 142, INK, 14);
  note('T1 = ' + T1A + ' ms、T2 = ' + T2A + ' ms（学習用の値）　' + (flip07 ? flip07.deg + '°パルスで倒している' : '自由にもどっている'), 50, height - 118, INK, 14);
  note('絵の回転は、本物の約 ' + fmtN(f * 1e2 / ((TURN07 * BLIST07[ib07]) / 1.5), 0) + ' 万分の 1 の速さ。緩和は 10 分の 1 の速さで描く', 50, height - 94, DIMC, 13);
  note(rotView07 ? "いっしょに回る座標（x'・y'）で見ているので、首振りは止まって見える" : 'V で、磁化といっしょに回る座標に切りかえ', 50, height - 72, DIMC, 13);
  // ---- 右：時間の変化
  let gx = width * 0.5, gw = width - gx - 50, gh = (height - 320) / 2, t0 = Math.max(0, time07 - 1500), ga = { x: gx, y: 130, w: gw, h: gh, x0: t0, x1: t0 + 1500, y0: -1, y1: 1.05 }, gb = { x: gx, y: 130 + gh + 80, w: gw, h: gh, x0: t0, x1: t0 + 1500, y0: -1, y1: 1.05 };
  let tt = []; for (let q = Math.ceil(t0 / 300) * 300; q <= t0 + 1500; q += 300) tt.push(q);
  plotAxes(ga, '時間 [ms]', 'コイルに出る信号（回る横の成分。回転はゆっくりに描いてある）', tt, [-1, 0, 1]); plotAxes(gb, '時間 [ms]', '横の成分 Mxy と 縦の成分 Mz（M0 = 1）', tt, [-1, 0, 1]);
  for (let g of [ga, gb]) { stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); }
  let tx = trace07.map((q) => q[0]); drawCurve(ga, trace07.map((q) => q[3]), MINT, 1.8, tx); drawCurve(ga, trace07.map((q) => q[1]), ICE, 1, tx); drawCurve(ga, trace07.map((q) => -q[1]), ICE, 1, tx);
  drawCurve(gb, trace07.map((q) => q[1]), ICE, 2.5, tx); drawCurve(gb, trace07.map((q) => q[2]), AMB, 2.5, tx); legend(gb.x + gb.w - 230, gb.y + gb.h - 42, [[ICE, 'Mxy：T2 で消える'], [AMB, 'Mz：T1 でもどる']]);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { auto07 = false; startFlip(90); }
  if (key === '1') { auto07 = false; startFlip(30); }
  if (key === '2') { auto07 = false; startFlip(180); }
  if (key === UP_ARROW) ib07 = Math.min(BLIST07.length - 1, ib07 + 1);
  if (key === DOWN_ARROW) ib07 = Math.max(0, ib07 - 1);
  if (key === 'v' || key === 'V') rotView07 = !rotView07;
  if (key === 'a' || key === 'A') auto07 = !auto07;
  if (key === 'r' || key === 'R') { ib07 = 2; rotView07 = false; auto07 = true; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('precession', 'png');
  return false;
}

// やってみよう
// 1. スペースで倒してから、Mz が 0.63 になるまで何 ms？（T1 と同じはず）Mxy が 0.37 になるのは？（T2）
// 2. Mz がもどりきる前にもう一度 90°パルスを打つと、信号の大きさはどうなる？（08 の TR の話）
// 3. V で「いっしょに回る座標」にすると、何が見えなくなって、何が見やすくなる？
// 4. ★ T2A を 60 にすると？ 矢印の長さ |M| は、とちゅうで 1 より短くなる。なぜ？（向きがばらばらになるから）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('ラーモア周波数：1 T で 42.58 MHz、1.5 T で 63.87 MHz（±0.01）、磁場に比例', near(larmorMHz(1), 42.58, 0.01) && near(larmorMHz(1.5), 63.87, 0.01) && near(larmorMHz(3), 2 * larmorMHz(1.5), 1e-9));
  let m = rotMy([0, 0, 1], Math.PI / 2); check('90°パルスのあと：Mz = 0、Mxy = 1（1e-9）', near(m[2], 0) && near(Math.hypot(m[0], m[1]), 1));
  let a = freeM(m, T1A, T1A, T2A, 0.3), b = freeM(m, T2A, T1A, T2A, 0.3); check('t = T1 で Mz = 63.2 %、t = T2 で Mxy = 36.8 %', near(a[2], 1 - Math.exp(-1), 1e-12) && near(Math.hypot(b[0], b[1]), Math.exp(-1), 1e-12));
  let s = m; for (let k = 0; k < 500; k++) s = freeM(s, 0.7, T1A, T2A, 0.05); let w = freeM(m, 350, T1A, T2A, 0.05); check('500 回に刻んで進めても、1 回で進めても同じ（厳密な解だから。1e-9）', s.every((v, i) => near(v, w[i], 1e-9)) && lenM(s) > 0.2);
  rngPush(77); let q = [0, 0, 1], top = 0; for (let k = 0; k < 3000; k++) { q = rnd() < 0.5 ? rotMx(q, rndRange(-3, 3)) : rotMy(q, rndRange(-3, 3)); q = freeM(q, rndRange(0, 300), T1A, T2A, rndRange(-1, 1)); top = Math.max(top, lenM(q)); } rngPop();
  check('でたらめなパルスと待ち時間を 3000 回くり返しても、長さ |M| は 1 をこえない（最大 ' + fmtN(top, 3) + '）', top <= 1 + 1e-9 && top > 0.5 && T2A <= T1A);
  let h = 1e-4, d = freeM([0.3, -0.5, 0.2], h, T1A, T2A, 0.1), eq = [-0.3 / T2A + 0.05, 0.5 / T2A + 0.03, 0.8 / T1A]; check('式はブロッホ方程式を満たす（微小な時間の変化 = 右辺、差 < 1e-5）', [0.3, -0.5, 0.2].every((v, i) => near((d[i] - v) / h, eq[i], 1e-5)));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 磁化の道具（ブロッホ方程式を、磁場といっしょに回る座標で）。M = [Mx, My, Mz]、つり合いは [0, 0, 1]
// 積分器は使わない：パルスは一瞬の回転、パルスのあいだは「厳密な解」（回転 + 指数関数の緩和）で進める
const GAMMA = 42.577;                    // 水素の原子核の γ/2π [MHz/T]
function rotMx(m, a) { let c = Math.cos(a), s = Math.sin(a); return [m[0], c * m[1] - s * m[2], s * m[1] + c * m[2]]; }    // x 軸のまわりに a [rad]
function rotMy(m, a) { let c = Math.cos(a), s = Math.sin(a); return [c * m[0] + s * m[2], m[1], -s * m[0] + c * m[2]]; }   // y 軸のまわりに a [rad]
function freeM(m, t, t1, t2, w) {        // 時間 t [ms] の自由な動き：横は角速度 w [rad/ms] で回りながら T2 で消え、縦は T1 で 1 にもどる
  let e1 = Math.exp(-t / t1), e2 = Math.exp(-t / t2), c = Math.cos(w * t), s = Math.sin(w * t);
  return [e2 * (c * m[0] - s * m[1]), e2 * (s * m[0] + c * m[1]), 1 + (m[2] - 1) * e1];
}
function lenM(m) { return Math.hypot(m[0], m[1], m[2]); }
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
