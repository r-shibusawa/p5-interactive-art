// ============================================
// 05 遅れは制御の敵 ─ 倒立振子（根元にモータのある棒）を PD 制御で立てる。センサから命令までに「遅れ」を入れる
// 遅れ 0 ならすっと立つ。遅れを増やすと、古い情報で押すことになり、ゆれが大きくなって倒れる
// 右のグラフ：遅れごとに 3 秒ずつ試して「最後の 1 秒のゆれ ÷ 最初の 1 秒のゆれ」（1 より大きい = 不安定）。PID の基本はシリーズ 20
// ↑↓ 遅れ（10 ms ずつ）/ ← → 微分ゲイン Kd / 1 2 3 比例ゲイン Kp / スペース・クリック つつく / A 自動でつつく / R 立て直す
// ============================================

const GL = 9.81 / 0.5;                    // ★ g / 棒の長さ（棒 0.5 m）
const DAMP = 0.1, UMAX = 200;             // ★ 根元の摩擦、モータの限界（角加速度に直した値）
const PHYS_DT = 0.001;                    // 物理の 1 歩 = 1 ms（4 次のルンゲ–クッタ）
const KPS = [40, 80, 120];
let kp = 80, kd = 10, delayMs = 40;       // ★ 比例ゲイン、微分ゲイン、遅れ（ms）
let autoPoke = true, pend, lagBox, thHist = [], fallen = 0, mapRes = [], mapK = 0, critMs = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart(); resetMap();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { pend = [0.08, 0]; lagBox = lagNew(delayMs, pend.slice()); thHist = []; fallen = 0; }
function resetMap() { mapRes = []; mapK = 0; critMs = -1; }
function pendDeriv(s, u) { return [s[1], GL * Math.sin(s[0]) - DAMP * s[1] + u]; }   // ★ θ'' = (g/l) sin θ − c θ' + u
function pdLaw(seen, p, d) { return clampv(-p * seen[0] - d * seen[1], -UMAX, UMAX); }   // ★ PD：古い θ と ω を見て押す
// 1 ms 進める：センサの値は遅れの箱を通ってから制御に届く
function pendStep(s, box, p, d) { let seen = lagPush(box, s.slice()), u = pdLaw(seen, p, d); return rk4((x) => pendDeriv(x, u), s, PHYS_DT); }
// 遅れ dms で 3 秒ためし、ゆれの比（最後の 1 秒 ÷ 最初の 1 秒）を返す。倒れたら Infinity
function swayRatio(dms, p, d) {
  let s = [0.05, 0], box = lagNew(dms, s.slice()), a1 = 0, a2 = 0;
  for (let k = 0; k < 3000; k++) {
    s = pendStep(s, box, p, d);
    if (Math.abs(s[0]) > 1.2) return Infinity;
    if (k < 1000) a1 = Math.max(a1, Math.abs(s[0])); if (k >= 2000) a2 = Math.max(a2, Math.abs(s[0]));
  }
  return a2 / a1;
}

function draw() {
  background(...BG);
  if (mapK <= 15) { mapRes.push(swayRatio(mapK * 10, kp, kd)); if (critMs < 0 && mapRes[mapK] > 1) critMs = mapK * 10; mapK++; }
  if (autoPoke && frameCount % 180 === 90) poke();   // 3 秒ごとに自動でつつく
  if (!fallen) { for (let k = 0; k < 16; k++) pend = pendStep(pend, lagBox, kp, kd); if (Math.abs(pend[0]) > 1.2) fallen = millis(); }
  else if (millis() - fallen > 2000) restart();
  thHist.push(pend[0]); if (thHist.length > 300) thHist.shift();
  hudTitle('遅れと安定：同じ PD 制御でも、センサが遅れると倒れる', '↑↓ 遅れ ' + delayMs + ' ms　← → Kd = ' + kd + '　1 2 3 Kp = ' + kp + '　スペース・クリック つつく　A 自動でつつく ' + (autoPoke ? 'ON' : 'OFF') + '　R 立て直す');
  // ---- 倒立振子
  let cx = width * 0.2, cy = height * 0.62, L = Math.min(260, height * 0.4), th = pend[0];
  stroke(...LINEC); strokeWeight(1); line(cx, cy, cx, cy - L - 20);
  stroke(...(fallen ? CRIM : INK)); strokeWeight(10); line(cx, cy, cx + Math.sin(th) * L, cy - Math.cos(th) * L);
  noStroke(); fill(...ORANGE); circle(cx + Math.sin(th) * L, cy - Math.cos(th) * L, 30); fill(...STEEL); rect(cx - 40, cy, 80, 30, 6);
  let seenNow = lagBox.buf[(lagBox.k) % lagBox.buf.length];   // 次に制御へ届く（古い）値
  stroke(...STEEL, 160); strokeWeight(3); drawingContext.setLineDash([6, 6]); line(cx, cy, cx + Math.sin(seenNow[0]) * L, cy - Math.cos(seenNow[0]) * L); drawingContext.setLineDash([]);
  note('実線 = いまの棒　点線 = 制御が見ている ' + delayMs + ' ms 前の棒', cx - 150, cy + 60, DIMC, 13);
  note(fallen ? '倒れた！（2 秒後に立て直す）' : 'θ = ' + fmtN(th, 3) + ' rad', cx - 150, cy + 86, fallen ? CRIM : INK, 16);
  // ---- θ の時間変化
  let px = width * 0.42, pw = width - px - 40, g = { x: px, y: 110, w: pw, h: height * 0.28, x0: 0, x1: 300, y0: -0.4, y1: 0.4 };
  plotAxes(g, '時間（最近 5 秒）', '棒の角度 θ（rad）', [], [-0.4, 0, 0.4]);
  stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); drawCurve(g, thHist, ORANGE, 2);
  // ---- 遅れとゆれの比
  let g2 = { x: px, y: g.y + g.h + 80, w: pw, h: height * 0.28, x0: 0, x1: 150, y0: -4, y1: 2 };
  plotAxes(g2, '遅れ（ms）', 'ゆれの比（対数、10^k）：1 より上 = ゆれが育つ = 不安定', [0, 30, 60, 90, 120, 150], [-4, -2, 0, 2]);
  stroke(...CRIM, 120); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  for (let i = 0; i < mapRes.length; i++) {
    let v = mapRes[i], y = isFinite(v) ? gY(g2, Math.log10(Math.max(v, 1e-4))) : g2.y;
    noStroke(); fill(...(isFinite(v) && v < 1 ? TEAL : CRIM)); circle(gX(g2, i * 10), y, i * 10 === delayMs ? 16 : 9);
    if (!isFinite(v)) { fill(...CRIM); textAlign(CENTER, BOTTOM); textSize(11); text('倒れる', gX(g2, i * 10), g2.y - 2); }
  }
  note(critMs > 0 ? 'Kp = ' + kp + '、Kd = ' + kd + ' では、遅れが約 ' + (critMs - 10) + '〜' + critMs + ' ms をこえると不安定になる' : mapK > 15 ? 'このゲインなら 150 ms まで安定' : '計算中…', px, g2.y + g2.h + 56, INK, 15);
  drawSelfTest();
}

function poke() { if (!fallen) pend[1] += 1.2; }
function mousePressed() { poke(); }
function keyPressed() {
  if (key === UP_ARROW) { delayMs = Math.min(150, delayMs + 10); restart(); }
  if (key === DOWN_ARROW) { delayMs = Math.max(0, delayMs - 10); restart(); }
  if (key === RIGHT_ARROW) { kd = Math.min(30, kd + 2); restart(); resetMap(); }
  if (key === LEFT_ARROW) { kd = Math.max(0, kd - 2); restart(); resetMap(); }
  for (let i = 0; i < 3; i++) if (key === String(i + 1)) { kp = KPS[i]; restart(); resetMap(); }
  if (key === ' ') poke();
  if (key === 'a' || key === 'A') autoPoke = !autoPoke;
  if (key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 遅れを 0 → 40 → 80 → 100 ms と上げて、つついたときのゆれ方を見よう。どこから倒れる？
// 2. Kd を小さく / 大きくすると、倒れはじめる遅れはどう変わる？ 1〜3 で Kp を変えると？
// 3. 強いゲイン（Kp = 120）は遅れ 0 では一番しっかり立つ。遅れがあるときは？
// 4. 人間の反応の遅れは 200 ms くらい。手のひらで長い棒が立てやすく、短い棒が立てにくいのはなぜ？（GL を変えて確かめよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s = [0.7, 0.3], e0 = 0.5 * s[1] * s[1] + GL * Math.cos(s[0]);
  for (let k = 0; k < 1000; k++) s = rk4((x) => [x[1], GL * Math.sin(x[0])], s, PHYS_DT);
  check('制御も摩擦もない振子：1 秒後もエネルギー ½ω² + (g/l) cos θ は保存（相対誤差 < 1e-6）', Math.abs(0.5 * s[1] * s[1] + GL * Math.cos(s[0]) - e0) / Math.abs(e0) < 1e-6);
  // 遅れ 0（制御も連続）・小さな角では、線形の式 θ'' + (Kd + c) θ' + (Kp − g/l) θ = 0 の答えと一致する
  let th0 = 0.001, sg = (10 + DAMP) / 2, wd = Math.sqrt(80 - GL - sg * sg), z = [th0, 0];
  for (let k = 0; k < 300; k++) z = rk4((x) => pendDeriv(x, pdLaw(x, 80, 10)), z, PHYS_DT);
  let exact = Math.exp(-sg * 0.3) * (th0 * Math.cos(wd * 0.3) + ((sg * th0) / wd) * Math.sin(wd * 0.3));
  check('遅れ 0・小さな角：0.3 秒後の θ = 線形の式の答え e^(−σt)(A cos ω_d t + B sin ω_d t)（誤差 < 1e-6 × θ0）', Math.abs(z[0] - exact) < 1e-6 * th0);
  let r0 = swayRatio(0, 80, 10), r120 = swayRatio(120, 80, 10);
  check('Kp = 80、Kd = 10：遅れ 0 ms ではゆれが小さくなる（比 ' + r0.toExponential(1) + ' < 0.3）', r0 < 0.3);
  check('同じゲインで遅れ 120 ms：ゆれが育つか倒れる（比 > 3）', r120 > 3);
  let r40 = swayRatio(40, 80, 10);
  check('遅れ 40 ms ならまだ安定（比 < 0.3）', r40 < 0.3);
  check('モータの限界：どんなに傾いても命令は ±' + UMAX + ' でとまる', pdLaw([5, 50], 120, 30) === -UMAX && pdLaw([-5, -50], 120, 30) === UMAX);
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
