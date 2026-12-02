// ============================================
// 00 シミュレータの 1 ステップ ─ 力を集める → 速度を更新 → 位置を更新、を決まった時間刻み dt でくり返すだけ
// かたいばね（k が大きい）に重りをつるし、同じ dt で 2 つの積分法を並べる。左 = 陽的オイラー（位置を古い速度で進める）、右 = 半陰的オイラー（新しい速度で進める）
// ω·dt（ω = √(k/m)）が 2 をこえると半陰的オイラーも爆発する（剛性と安定性）。画面のコマの時間がばらついても、物理は固定の dt で進める（固定時間刻みのループ）
// ↑↓ 刻み幅 dt / ← → ばねの硬さ k / F わざとカクカク（コマの時間をばらつかせる）/ スペース 止める / R やり直し
// 積分法の誤差とエネルギーの比較はシリーズ 24 の 01 へ
// ============================================

const DT_LIST = [0.001, 0.002, 0.004, 0.008, 1 / 60, 0.025, 0.033];   // ★ えらべる時間刻み dt [秒]
const K_LIST = [50, 200, 800, 2000, 5000, 10000, 20000, 40000];        // ★ ばねの硬さ k [N/m]
const MASS = 1, DAMP = 1.0, REST = 1.0;   // ★ 重り [kg]、ダンパ c [N·s/m]、ばねの自然長 [m]
let dtIdx = 4, kIdx = 1, running = true, jitter = false, acc = 0, stepsThisFrame = 0, phase = 0, simT = 0;
let ms = [];                               // 2 つの重り：{ y（ばねの伸び [m]、下が正）, v, boom, trace }
const METHODS = ['陽的オイラー', '半陰的オイラー'];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(73); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { ms = [0, 1].map(() => ({ y: 0.25, v: 0, boom: false, boomAt: 0, trace: [] })); acc = 0; simT = 0; }
function springForce(y, v, k) { return -k * y - DAMP * v; }      // ① 力を集める（重力とつり合う位置からのずれ y で書く）
function advance(s, method, dt, k) {      // ★ 1 ステップ。method 0 = 陽的、1 = 半陰的
  let a = springForce(s.y, s.v, k) / MASS;
  if (method === 0) { s.y += s.v * dt; s.v += a * dt; }        // 古い速度で位置を進める
  else { s.v += a * dt; s.y += s.v * dt; }                     // ② 速度を更新 → ③ 新しい速度で位置を更新
}
function fixedLoop(frameSec, dt, fn) {    // ★ 固定時間刻みのループ：たまった時間 acc から dt ずつ取り出す（1 コマ最大 400 回）
  acc = Math.min(acc + frameSec, 400 * dt); let n = 0;
  while (acc >= dt && n < 400) { fn(); acc -= dt; n++; }
  return n;
}

function draw() {
  blueprint();
  let dt = DT_LIST[dtIdx], k = K_LIST[kIdx], om = Math.sqrt(k / MASS);
  hudTitle('シミュレータの 1 ステップ：固定の時間刻みで「力 → 速度 → 位置」', '↑↓ 刻み幅 dt　← → ばねの硬さ k　F わざとカクカク　スペース 止める　R やり直し');
  if (running) {
    let frameSec = Math.min(0.1, deltaTime / 1000); if (jitter) frameSec = 0.005 + rnd() * 0.08;   // 本当のコマの時間（カクカクならばらばらに）
    stepsThisFrame = fixedLoop(frameSec, dt, () => {
      for (let i = 0; i < 2; i++) { let s = ms[i]; if (s.boom) continue; advance(s, i, dt, k); if (!(Math.abs(s.y) < 3)) { s.boom = true; s.boomAt = millis(); s.y = clampv(s.y, -3, 3); } }
      simT += dt;
      for (let s of ms) { s.trace.push(s.y); if (s.trace.length > 2400) s.trace.shift(); }
    });
    phase = (phase + 1) % 120;
  }
  for (let s of ms) if (s.boom && millis() - s.boomAt > 2500) { s.boom = false; s.y = 0.25; s.v = 0; s.trace = []; }
  // ---- 左：ループの図
  let lx = 40, ly = 120;
  panelBox(lx - 10, ly - 10, 330, 380);
  note('1 ステップの中身（dt ごとにくり返す）', lx, ly + 14, INK, 15);
  let boxes = ['① 力を集める  F = −k y − c v', '② 速度を更新  v ← v + (F/m)·dt', '③ 位置を更新  y ← y + v·dt', '④ 時刻を進める  t ← t + dt'], hl = Math.floor(phase / 30);
  for (let i = 0; i < 4; i++) {
    let by = ly + 40 + i * 78; noStroke(); fill(...(i === hl ? YEL : LINEC)); rect(lx + 10, by, 290, 48, 6);
    fill(...(i === hl ? BG : INK)); textSize(14); textAlign(LEFT, CENTER); text(boxes[i], lx + 22, by + 24);
    stroke(...DIMC); strokeWeight(2); fill(...DIMC); if (i < 3) arrowLine(lx + 150, by + 50, lx + 150, by + 74, 7);
  }
  stroke(...DIMC); noFill(); strokeWeight(2); line(lx + 300, ly + 304, lx + 316, ly + 304); line(lx + 316, ly + 304, lx + 316, ly + 64); fill(...DIMC); arrowLine(lx + 316, ly + 64, lx + 302, ly + 64, 7);
  note('陽的オイラーは ③ を ② の前の速度で計算する', lx + 10, ly + 356, DIMC, 12);
  // 固定時間刻みのメーター
  let my = ly + 400; panelBox(lx - 10, my, 330, 150);
  note('このコマで回したステップ数：' + stepsThisFrame + (jitter ? '（カクカク中）' : ''), lx, my + 26, INK, 14);
  note('たまっている時間 acc（dt より小さい残り）', lx, my + 54, DIMC, 12);
  noStroke(); fill(...LINEC); rect(lx, my + 64, 300, 14, 3); fill(...SKY); rect(lx, my + 64, 300 * clampv(acc / dt, 0, 1), 14, 3);
  note('シミュレーションの時刻 ' + fmtN(simT, 2) + ' 秒', lx, my + 104, DIMC, 13);
  note('コマの時間がばらついても物理の dt は同じ', lx, my + 128, MINT, 13);
  // ---- 中央：2 つのばねと重り
  let cx0 = 470, top = 130, sc = 140;
  for (let i = 0; i < 2; i++) {
    let s = ms[i], cx = cx0 + i * 200, yy = top + (REST + clampv(s.y, -0.8, 1.6)) * sc;
    stroke(...LINEC); strokeWeight(6); line(cx - 50, top, cx + 50, top);
    drawSpring(cx, top, yy - 24, s.boom ? CORAL : INK);
    noStroke(); fill(...(s.boom ? CORAL : i === 0 ? ORNG : SKY)); rect(cx - 30, yy - 24, 60, 48, 6);
    note(METHODS[i], cx - 52, top + 3.4 * sc + 30, i === 0 ? ORNG : SKY, 15);
    if (s.boom) note('爆発！', cx - 26, yy + 50, CORAL, 20);
  }
  stroke(...MINT); strokeWeight(1); line(cx0 - 60, top + REST * sc, cx0 + 260, top + REST * sc); note('つり合いの位置', cx0 + 268, top + REST * sc + 4, MINT, 12);
  // ---- 右：数字とグラフ
  let rx = Math.max(940, width - 340), stable = om * dt < 2;
  panelBox(rx - 16, 110, 330, 205);
  note('dt = ' + fmtN(dt * 1000, 1) + ' ms　k = ' + k + ' N/m', rx, 138, INK, 15);
  note('ω = √(k/m) = ' + fmtN(om, 1) + ' rad/s', rx, 164, INK, 15);
  note('ω·dt = ' + fmtN(om * dt, 3), rx, 196, stable ? MINT : CORAL, 22);
  note('半陰的オイラーが安定：ω·dt < 2', rx, 224, DIMC, 13);
  note(stable ? '→ この dt なら半陰的オイラーは大丈夫' : '→ 半陰的オイラーも爆発する（dt を小さく）', rx, 248, stable ? MINT : CORAL, 13);
  note('陽的オイラーは、ダンパが弱いと', rx, 278, DIMC, 12); note('dt が小さくても少しずつ大きくなる', rx, 296, DIMC, 12);
  let g = { x: rx, y: 340, w: 290, h: 220, x0: 0, x1: 2400, y0: -0.5, y1: 0.5 };
  plotAxes(g, '最近のステップ', 'ばねの伸び y [m]', [0, 1200, 2400], [-0.5, 0, 0.5]);
  for (let i = 0; i < 2; i++) drawCurve(g, ms[i].trace, i === 0 ? ORNG : SKY, 1.5);
  legend(rx, 610, [[ORNG, '陽的オイラー'], [SKY, '半陰的オイラー']]);
  drawSelfTest();
}
function drawSpring(x, y0, y1, col) {    // ばねのジグザグ
  let n = 14, pts = [[x, y0]];
  for (let i = 1; i < n; i++) pts.push([x + (i % 2 ? -14 : 14), y0 + ((y1 - y0) * i) / n]);
  pts.push([x, y1]); stroke(...col); strokeWeight(2); polyline(pts);
}
function keyPressed() {
  if (key === UP_ARROW) dtIdx = Math.min(DT_LIST.length - 1, dtIdx + 1);
  if (key === DOWN_ARROW) dtIdx = Math.max(0, dtIdx - 1);
  if (key === RIGHT_ARROW) kIdx = Math.min(K_LIST.length - 1, kIdx + 1);
  if (key === LEFT_ARROW) kIdx = Math.max(0, kIdx - 1);
  if (key === 'f' || key === 'F') jitter = !jitter;
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. k = 20000 のまま ↑ で dt を大きくしていくと、どこで半陰的オイラーが爆発する？ ω·dt はいくつ？
// 2. DAMP を 0 にすると、陽的オイラーはどんな dt でも少しずつ大きくなる。たしかめよう
// 3. F でカクカクにしても重りの動きが変わらないのはなぜ？「1 コマ = 1 ステップ」にしたらどうなる？
// 4. ゲームや物理エンジンが dt を 1/60 や 1/240 に固定するのはなぜだろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g = 9.8, dt = 1 / 60, y = 10, v = 0, n = 60;   // 自由落下（半陰的オイラー）
  for (let i = 0; i < n; i++) { v -= g * dt; y += v * dt; }
  check('自由落下：数値 = 離散の式 y0 − g·dt²·n(n+1)/2', near(y, 10 - (g * dt * dt * n * (n + 1)) / 2, 1e-9));
  check('自由落下：連続の式 y0 − g t²/2 とのずれ = g·dt·t/2（半陰的オイラーの既知の誤差）', near(y - (10 - (g * (n * dt) ** 2) / 2), (-g * dt * (n * dt)) / 2, 1e-9));
  let k = 400, om = Math.sqrt(k), s = { y: 0.1, v: 0 }, en0 = s.y * s.y * om * om + s.v * s.v, okGrow = true;
  for (let i = 0; i < 10; i++) { let e0 = s.y * s.y * om * om + s.v * s.v; let a = -k * s.y; s.y += s.v * 0.01; s.v += a * 0.01; let e1 = s.y * s.y * om * om + s.v * s.v; if (!near(e1 / e0, 1 + om * om * 1e-4, 1e-9)) okGrow = false; }
  check('陽的オイラー（ダンパなし）：エネルギーは 1 歩ごとに (1 + ω²dt²) 倍', okGrow && en0 > 0);
  let amp = (wdt) => { let q = { y: 0.1, v: 0 }, kk = (wdt / 0.01) ** 2, mx = 0; for (let i = 0; i < 2000; i++) { q.v += -kk * q.y * 0.01; q.y += q.v * 0.01; mx = Math.max(mx, Math.abs(q.y)); if (mx > 1e6) break; } return mx; };
  check('半陰的オイラー（ダンパなし）：ω·dt = 1.9 なら有界、2.1 なら爆発', amp(1.9) < 1 && amp(2.1) > 1e3);
  let q1 = { y: 0.25, v: 0 }; for (let i = 0; i < 2000; i++) advance(q1, 1, 0.01, 800);
  check('ダンパつき・ω·dt < 2 の半陰的オイラーは止まっていく', Math.abs(q1.y) < 0.01 && Math.abs(q1.v) < 0.1);
  seedRng(5); acc = 0; let total = 0, steps = 0, qa = { y: 0.25, v: 0 }, qb = { y: 0.25, v: 0 };
  for (let f = 0; f < 200; f++) { let fs = 0.005 + rnd() * 0.05; total += fs; steps += fixedLoop(fs, 0.004, () => advance(qa, 1, 0.004, 2000)); }
  for (let i = 0; i < steps; i++) advance(qb, 1, 0.004, 2000);
  check('固定時間刻み：ステップ数 × dt + 残り = コマの時間の合計', near(steps * 0.004 + acc, total, 1e-9));
  check('固定時間刻み：コマがばらついても、同じ回数ふつうに回した結果とぴったり同じ', qa.y === qb.y && qa.v === qb.v);
  acc = 0;
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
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
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
