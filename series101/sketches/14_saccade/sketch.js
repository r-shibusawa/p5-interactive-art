// ============================================
// 14 視線の跳び方 ─ 目は 1 秒に数回、すばやく跳ぶ（サッカード）。細かく見えるのは視線の中心だけなので、跳んで見てまわる。
// 跳ぶ角度が大きいほど最高速度は上がるが、やがて頭打ちになる。この関係を「主系列」という。
// モデル：脳の指令 = Vm·(1 − exp(−残りの角度 / C))（残りが大きいと頭打ち）を、目が時定数 Tp でおくれて追う。
//   de/dt = v、dv/dt = (指令 − v) / Tp　（RK4、dt = 0.5 ms）。まとが動いてから約 0.2 秒の反応時間のあとに跳ぶ。
// マウス まと　A 自動のまと　M スローモーション　C 記録を消す　S 画像を保存
// （視線をはかってはいません。まとを追う「視線の模型」です）
// ============================================

const VM14 = 600;                        // ★ 指令の速さの上限 [°/秒]
const CC14 = 12;                         // ★ 頭打ちになりはじめる角度 [°]
const TP14 = 0.004;                      // 目の動きのおくれの時定数 [秒]
const DT14 = 0.0005;                     // RK4 の刻み [秒]
const PXD = 22;                          // 画面の 1° の大きさ [ピクセル]
const REACT14 = 0.2;                     // ★ 反応時間 [秒]
let aim14 = { x: 0, y: 0 }, eye14 = { x: 0, y: 0 }, jump14 = null, wait14 = 0, auto14 = true, slow14 = false, tick14 = 0, trail14 = [], rec14 = [], lastRun = null, main14 = null, now14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(14);
  main14 = [[], []]; for (let a = 1; a <= 45; a += 2) { main14[0].push(a); main14[1].push(saccade(a).peak); }
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function saccStep(s, amp) { return rk4Step((q, goal) => { let m = goal - q[0], cmd = Math.sign(m) * VM14 * (1 - Math.exp(-Math.abs(m) / CC14)); return [q[1], (cmd - q[1]) / TP14]; }, s, amp, DT14); }
function saccade(amp) {                  // 角度 amp のサッカードを最後まで計算 → 位置・速さの列、最高速度、つづいた時間（30 °/秒 をこえていた長さ）
  let s = [0, 0], pos = [0], vel = [0], peak = 0, on = -1, end = 0;
  for (let i = 1; i <= 600; i++) { s = saccStep(s, amp); pos.push(s[0]); vel.push(s[1]); peak = Math.max(peak, s[1]); if (s[1] > 30) { if (on < 0) on = i; end = i; } }
  return { amp, pos, vel, peak, dur: on < 0 ? 0 : (end - on) * DT14 };
}

function draw() {
  tankBg();
  hudTitle('視線の跳び方：遠くへ跳ぶほど速い（でも頭打ち）', 'マウス まと　A 自動のまと（' + (auto14 ? '入' : '切') + '）　M スローモーション（' + (slow14 ? '1/10' : 'なし') + '）　C 記録を消す　S 画像を保存');
  let fy = 90, fh = Math.max(200, height - 420), cx = width / 2, cy = fy + fh / 2, hx = width / 2 / PXD - 2, hy = fh / 2 / PXD - 1, dt = Math.min(deltaTime, 60) / 1000;
  if (auto14) { tick14 += dt * (jump14 && slow14 ? 0.1 : 1); if (tick14 > 1.1) { tick14 = 0; aim14 = { x: rndRange(-hx, hx), y: rndRange(-hy, hy) }; } }
  else if (mouseY > fy && mouseY < fy + fh) aim14 = { x: (mouseX - cx) / PXD, y: (mouseY - cy) / PXD };
  // ---- 視線の模型
  let adv = dt * (jump14 && slow14 ? 0.1 : 1); now14 += adv;
  if (jump14) {
    jump14.k = Math.min(600, jump14.k + adv / DT14); let q = jump14.run.pos[Math.floor(jump14.k)] / jump14.run.amp;
    eye14 = { x: jump14.from.x + (jump14.to.x - jump14.from.x) * q, y: jump14.from.y + (jump14.to.y - jump14.from.y) * q };
    if (jump14.k * DT14 > jump14.run.dur + 0.06) { eye14 = jump14.to; rec14.push([jump14.run.amp, jump14.run.peak]); if (rec14.length > 80) rec14.shift(); jump14 = null; wait14 = 0; }
  } else {
    let d = Math.hypot(aim14.x - eye14.x, aim14.y - eye14.y); wait14 = d > 1.2 ? wait14 + adv : 0;
    if (wait14 > REACT14) { let run = saccade(d); lastRun = run; jump14 = { from: eye14, to: { x: aim14.x, y: aim14.y }, run, k: 0 }; }
  }
  trail14.push([eye14.x, eye14.y, !!jump14]); if (trail14.length > 90) trail14.shift();
  noStroke(); fill(...PANEL); rect(20, fy, width - 40, fh, 8);
  for (let i = 1; i < trail14.length; i++) { let a = trail14[i - 1], b = trail14[i]; stroke(CORAL[0], CORAL[1], CORAL[2], (200 * i) / trail14.length); strokeWeight(2); line(cx + a[0] * PXD, cy + a[1] * PXD, cx + b[0] * PXD, cy + b[1] * PXD); }
  noFill(); stroke(...GOLD); strokeWeight(2); ellipse(cx + aim14.x * PXD, cy + aim14.y * PXD, 26, 26); noStroke(); fill(...GOLD); ellipse(cx + aim14.x * PXD, cy + aim14.y * PXD, 7, 7);
  fill(CORAL[0], CORAL[1], CORAL[2], 50); ellipse(cx + eye14.x * PXD, cy + eye14.y * PXD, 2 * PXD, 2 * PXD); fill(...CORAL); ellipse(cx + eye14.x * PXD, cy + eye14.y * PXD, 11, 11);
  note('金 = まと　サンゴ = 視線の模型（円は、細かく見える中心の約 2°）', 34, fy + 22, INK, 13);
  stroke(...INK); strokeWeight(2); line(34, fy + fh - 16, 34 + 10 * PXD, fy + fh - 16); note('10°', 34 + 10 * PXD + 8, fy + fh - 11, INK, 13);
  // ---- 左下：いちばん新しいサッカード
  let gy = fy + fh + 44, gh = height - gy - 86, g1 = { x: 80, y: gy, w: width * 0.36, h: gh, x0: 0, x1: 160, y0: 0, y1: 45 };
  plotAxes(g1, '跳び始めてからの時間 [ms]', '最後の 1 回：位置 [°]（金）と速さ（サンゴ）', [0, 40, 80, 120, 160], [0, 20, 40]);
  if (lastRun) {
    let xs = lastRun.pos.map((_, i) => i * DT14 * 1000).filter((v) => v <= 160), n = xs.length, g2 = { ...g1, y1: 650 };
    drawCurve(g1, lastRun.pos.slice(0, n), GOLD, 2.5, xs); drawCurve(g2, lastRun.vel.slice(0, n), CORAL, 2.5, xs);
    note('角度 ' + fmtN(lastRun.amp, 1) + '°　最高速度 ' + fmtN(lastRun.peak, 0) + ' °/秒', g1.x + g1.w * 0.5, g1.y + 22, INK, 14); note('つづいた時間 ' + fmtN(lastRun.dur * 1000, 0) + ' ms', g1.x + g1.w * 0.5, g1.y + 44, INK, 14);
  }
  // ---- 右下：主系列
  let gx = g1.x + g1.w + 90, g = { x: gx, y: gy, w: width - gx - 260, h: gh, x0: 0, x1: 45, y0: 0, y1: 650 };
  plotAxes(g, '跳ぶ角度 [°]', '主系列：最高速度 [°/秒]', [0, 10, 20, 30, 40], [0, 200, 400, 600]);
  drawCurve(g, main14[1], TEAL, 2, main14[0]); for (let r of rec14) { noStroke(); fill(CORAL[0], CORAL[1], CORAL[2], 200); ellipse(gX(g, r[0]), gY(g, r[1]), 8, 8); }
  note('青緑 = モデルの曲線', g.x + g.w + 16, gy + 16, TEAL, 13); note('点 = 跳んだ記録', g.x + g.w + 16, gy + 36, CORAL, 13); note('（' + rec14.length + ' 回）', g.x + g.w + 16, gy + 54, DIMC, 13);
  note('5° で ' + fmtN(main14[1][2], 0) + '、41° で', g.x + g.w + 16, gy + 84, INK, 13); note(fmtN(main14[1][20], 0) + ' °/秒。角度は約 8 倍でも', g.x + g.w + 16, gy + 103, INK, 13); note('速さは約 ' + fmtN(main14[1][20] / main14[1][2], 1) + ' 倍', g.x + g.w + 16, gy + 122, INK, 13);
  note('本物の大きなサッカードは、少し手前で止まって小さく跳び直すことが多い。学習用の模型で、視線をはかってはいません', 80, height - 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'a' || key === 'A') auto14 = !auto14;
  if (key === 'm' || key === 'M') slow14 = !slow14;
  if (key === 'c' || key === 'C') rec14 = [];
  if (key === 's' || key === 'S') saveCanvas('saccade', 'png');
  return false;
}

// やってみよう
// 1. A を切って、まとをゆっくり動かそう。視線はなめらかに追う？ それとも小さく跳ぶ？（この模型には、なめらかに追う動きは入っていない）
// 2. M のスローモーションで、大きく跳ぶときと小さく跳ぶときの速さの形をくらべよう
// 3. 10° と 40° では、つづく時間はどのくらいちがう？
// 4. ★ VM14 を 300 にすると、主系列の曲線はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let am = [1, 2, 5, 10, 15, 20, 30, 40], rs = am.map(saccade), up = true, conc = true;
  check('どの角度でも、まとの位置で止まる（1° 〜 40°、ずれ 0.1 % 以内、行きすぎなし）', rs.every((r) => near(r.pos[600] / r.amp, 1, 1e-3) && Math.max(...r.pos) <= r.amp * 1.001));
  for (let i = 1; i < rs.length; i++) if (!(rs[i].peak > rs[i - 1].peak)) up = false;
  check('最高速度は、跳ぶ角度が大きいほど高い（' + fmtN(rs[0].peak, 0) + ' → ' + fmtN(rs[7].peak, 0) + ' °/秒）', up);
  for (let i = 2; i < rs.length; i++) { let a = (rs[i].peak - rs[i - 1].peak) / (am[i] - am[i - 1]), b = (rs[i - 1].peak - rs[i - 2].peak) / (am[i - 1] - am[i - 2]); if (!(a < b)) conc = false; }
  check('ふえ方はだんだん小さくなり（頭打ち）、上限 ' + VM14 + ' °/秒 をこえない', conc && rs[7].peak < VM14 && rs[7].peak / rs[6].peak < 1.12);
  let dur = true; for (let i = 1; i < rs.length; i++) if (!(rs[i].dur > rs[i - 1].dur)) dur = false;
  check('つづく時間は角度とともに長くなり、10° で ' + fmtN(rs[3].dur * 1000, 0) + ' ms、40° でも 0.2 秒より短い', dur && rs[3].dur > 0.03 && rs[3].dur < 0.1 && rs[7].dur < 0.2);
  let bound = am.every((a, i) => rs[i].peak <= VM14 * (1 - Math.exp(-a / CC14)) + 1e-9);
  check('最高速度は、最初の指令 Vm·(1 − exp(−角度/C)) をこえない（目のおくれの分だけ低い）', bound);
  let s = [0, 0]; for (let i = 0; i < 600; i++) s = saccStep(s, -10); let q = saccade(10);
  check('左右は対称：−10° は +10° の符号を逆にしたもの', near(s[0], -q.pos[600], 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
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
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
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
// ---- 微分方程式を解く：4 次のルンゲ–クッタ法（RK4、刻み dt は固定）
// 入力（刺激）は 1 刻みのあいだ一定とみなし、刻みのまん中の時刻の値を使う。f(y, 入力) は dy/dt の配列を返す
function rk4Step(f, y, u, dt) {
  let n = y.length, add = (k, h) => { let o = new Array(n); for (let i = 0; i < n; i++) o[i] = y[i] + h * k[i]; return o; };
  let k1 = f(y, u), k2 = f(add(k1, dt / 2), u), k3 = f(add(k2, dt / 2), u), k4 = f(add(k3, dt), u), o = new Array(n);
  for (let i = 0; i < n; i++) o[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return o;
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
