// ============================================
// 10 音の波に合わせて発火する ─ 低い音では、聴神経は波の決まった位相（山のあたり）で発火する（位相固定）。
// 毎回の波で発火しなくても、発火の間隔は「音の周期の整数倍」になるので、時刻のならびに音の高さが残る。
// 発火の時刻には小さなばらつき σ があるので、周期がばらつきと同じくらい短くなる（高い音）と、そろわなくなる。
// そろい方の指標（ベクトル強度）= 位相の矢印の平均の長さ：1 = 完全にそろう、0 = ばらばら。モデルの式は exp(−(2πfσ)²/2)
// ← → 音の高さ　↑↓ 時刻のばらつき σ　0 ばらつきなし　N 引き直す　S 画像を保存
// ============================================

const MAXRATE = 200;                     // ★ 1 本の神経の発火の速さの上限 [回/秒]
const REFR = 0.001;                      // 不応期 [秒]（1 回発火したら 1 ms は休む）
const NFIB = 8;                          // 並べて見せる神経の本数
let tone10 = 500, jitMs = 0.08, seed10 = 1, fib10 = null, stat10 = null, curve10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fiberSpikes(f, sig, dur) {      // 1 本の神経：波の山ごとに確率 p で発火。時刻 = 山の時刻 + ばらつき。不応期のあいだは発火しない
  let p = Math.min(0.7, MAXRATE / f), out = [], last = -1, n = Math.floor(dur * f);
  for (let k = 0; k < n; k++) {
    let u = rnd(), z = randn();          // 乱数を引く数はいつも同じ（どの設定でも列がずれない）
    if (u >= p) continue;
    let t = (k + 0.25) / f + sig * z; if (t < 0 || t - last < REFR) continue;
    out.push(t); last = t;
  }
  return out;
}
function vecStrength(ts, f) { let c = 0, s = 0; for (let t of ts) { let a = 2 * Math.PI * f * t; c += Math.cos(a); s += Math.sin(a); } return ts.length ? [Math.hypot(c, s) / ts.length, Math.atan2(s, c)] : [0, 0]; }
function lockTheory(f, sig) { let q = 2 * Math.PI * f * sig; return Math.exp((-q * q) / 2); }
function phaseHist(ts, f, nb) { let h = new Array(nb).fill(0); for (let t of ts) { let ph = (t * f) % 1; if (ph < 0) ph += 1; h[Math.min(nb - 1, Math.floor(ph * nb))]++; } return h; }
function rebuild10() {
  let sg = jitMs / 1000; rngPush(1000 + seed10); fib10 = []; let all = [], isi = [];
  for (let i = 0; i < NFIB; i++) { let ts = fiberSpikes(tone10, sg, 2); fib10.push(ts); for (let j = 0; j < ts.length; j++) { all.push(ts[j]); if (j) isi.push(ts[j] - ts[j - 1]); } }
  curve10 = [100, 200, 500, 1000, 1500, 2000, 3000, 4000, 5000].map((f) => { let a = []; for (let i = 0; i < 6; i++) a.push(...fiberSpikes(f, sg, 1)); return [f, vecStrength(a, f)[0]]; });
  rngPop(); stat10 = { vs: vecStrength(all, tone10), hist: phaseHist(all, tone10, 24), n: all.length, isi };
}

function draw() {
  tankBg();
  hudTitle('音の波に合わせて発火する（位相固定）', '← → 音の高さ　↑↓ 時刻のばらつき σ　0 ばらつきなし　N 引き直す　S 画像を保存');
  // ---- 上：波と 8 本の神経のスパイク（ゆっくり流れる）
  let x0 = 90, w = width - 150, cyc = clampv(tone10 * 0.02, 6, 24), span = cyc / tone10, t0 = ((millis() / 1000) * span * 0.12) % (2 - span);
  let pts = []; for (let i = 0; i <= 600; i++) { let t = t0 + (span * i) / 600; pts.push([x0 + (w * i) / 600, 148 - 28 * Math.sin(2 * Math.PI * tone10 * t)]); }
  for (let k = Math.ceil(t0 * tone10 - 0.25); (k + 0.25) / tone10 < t0 + span; k++) { let px = x0 + (((k + 0.25) / tone10 - t0) / span) * w; stroke(...LINEC); strokeWeight(1); line(px, 118, px, 348); }
  stroke(...GOLD); strokeWeight(2); polyline(pts); note('音', 40, 152, GOLD, 14);
  fib10.forEach((ts, i) => { note('神経 ' + (i + 1), 30, 206 + i * 19, DIMC, 12); drawRaster(ts, x0, 194 + i * 19, w, 14, t0, t0 + span, CORAL); });
  note('横は ' + fmtN(span * 1000, 1) + ' ms（スローモーション）。たての線 = 波の山。1 本ずつは波をとばすが、何本か合わせると、どの波にもだれかが発火する', x0, 368, DIMC, 13);
  // ---- 左下：位相のヒストグラム（円）
  let cx = 200, cy = 545, R = 112, mx = Math.max(...stat10.hist, 1), nb = stat10.hist.length;
  noFill(); stroke(...LINEC); strokeWeight(1); ellipse(cx, cy, 2 * R, 2 * R); ellipse(cx, cy, R, R);
  stat10.hist.forEach((h, i) => { let a0 = (2 * Math.PI * i) / nb, a1 = (2 * Math.PI * (i + 1)) / nb, r = R * Math.sqrt(h / mx); noStroke(); fill(CORAL[0], CORAL[1], CORAL[2], 150); beginShape(); vertex(cx, cy); for (let q = 0; q <= 4; q++) { let a = a0 + ((a1 - a0) * q) / 4; vertex(cx + r * Math.cos(a), cy - r * Math.sin(a)); } endShape(CLOSE); });
  stroke(...GOLD); strokeWeight(4); arrowLine(cx, cy, cx + stat10.vs[0] * R * Math.cos(stat10.vs[1]), cy - stat10.vs[0] * R * Math.sin(stat10.vs[1]), 12);
  note('発火の位相（1 周 = 波 1 つぶん、上 = 波の山）', 60, 415, INK, 13);
  note('そろい方（ベクトル強度）' + fmtN(stat10.vs[0], 2), 90, 690, GOLD, 16); note('スパイク ' + stat10.n + ' 個から計算', 90, 712, DIMC, 13);
  // ---- 中下：発火の間隔
  let gi = { x: 400, y: 430, w: Math.max(200, width * 0.27), h: 200, x0: 0, x1: Math.min(20, 8000 / tone10), y0: 0, y1: 1.05 }, nbi = 60, hi = new Array(nbi).fill(0);
  for (let v of stat10.isi) { let b = Math.floor(((v * 1000) / gi.x1) * nbi); if (b < nbi) hi[b]++; }
  let mi = Math.max(...hi, 1); plotAxes(gi, '発火の間隔 [ms]', '間隔のヒストグラム（1 本の神経の中で）', [0, gi.x1 / 2, gi.x1], []);
  for (let k = 1; k <= 8; k++) { let v = (1000 * k) / tone10; if (v < gi.x1) { stroke(GOLD[0], GOLD[1], GOLD[2], 110); strokeWeight(1); line(gX(gi, v), gi.y, gX(gi, v), gi.y + gi.h); } }
  noStroke(); fill(...CORAL); hi.forEach((h, i) => rect(gi.x + (i / nbi) * gi.w, gi.y + gi.h * (1 - h / mi), gi.w / nbi, (gi.h * h) / mi));
  note('金色の線 = 周期の整数倍', gi.x, gi.y + gi.h + 56, DIMC, 13);
  // ---- 右下：音の高さとそろい方
  let gx = gi.x + gi.w + 80, g = { x: gx, y: 430, w: Math.max(200, width - gx - 50), h: 200, x0: 2, x1: Math.log10(5000), y0: 0, y1: 1.05 };
  plotAxes(g, '音の高さ [Hz]（対数めもり）', 'そろい方', [], [0, 0.5, 1]);
  for (let f of [100, 300, 1000, 3000]) { noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); text(f, gX(g, Math.log10(f)), g.y + g.h + 4); }
  let xs = [], ys = []; for (let q = 2; q <= g.x1 + 1e-9; q += 0.01) { xs.push(q); ys.push(lockTheory(Math.pow(10, q), jitMs / 1000)); }
  drawCurve(g, ys, TEAL, 2.5, xs); for (let c of curve10) { noStroke(); fill(...CORAL); ellipse(gX(g, Math.log10(c[0])), gY(g, c[1]), 9, 9); }
  stroke(...GOLD); strokeWeight(1.5); line(gX(g, Math.log10(tone10)), g.y, gX(g, Math.log10(tone10)), g.y + g.h);
  note('音 ' + tone10 + ' Hz（周期 ' + fmtN(1000 / tone10, 2) + ' ms）　ばらつき σ = ' + fmtN(jitMs, 2) + ' ms', gx, g.y + g.h + 60, INK, 14);
  note('点 = 数えた値、線 = 式 exp(−(2πfσ)²/2)', gx, g.y + g.h + 82, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let fs = [100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 4000, 5000], i = fs.indexOf(tone10);
  if (key === LEFT_ARROW) tone10 = fs[Math.max(0, i - 1)];
  if (key === RIGHT_ARROW) tone10 = fs[Math.min(fs.length - 1, i + 1)];
  if (key === UP_ARROW) jitMs = Math.min(0.4, Math.round(jitMs * 100 + 2) / 100);
  if (key === DOWN_ARROW) jitMs = Math.max(0, Math.round(jitMs * 100 - 2) / 100);
  if (key === '0') jitMs = jitMs === 0 ? 0.08 : 0;
  if (key === 'n' || key === 'N') seed10++;
  if (key === 's' || key === 'S') { saveCanvas('phase_locking', 'png'); return false; }
  rebuild10(); return false;
}

// やってみよう
// 1. → で音を高くしていこう。円の図の矢印が短くなりはじめるのは何 Hz？
// 2. 500 Hz で、発火の間隔のヒストグラムの山はどこに並ぶ？ 1 本の神経が全部の波で発火しなくても、周期がわかるのはなぜ？
// 3. 高い音では「いつ発火したか」が使えない。では脳は何を使って高さを知る？（09 の場所の地図）
// 4. ★ MAXRATE を 50 にすると、そろい方の値は変わる？ 変わらない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(10);
  let many = (f, sg, n) => { let a = []; while (a.length < n) a.push(...fiberSpikes(f, sg, 2)); return a; };
  let p0 = many(500, 0, 1000);
  check('ばらつき 0 なら完全にそろう（ベクトル強度 = 1、位相は波の山 = 90°）', p0.length >= 1000 && near(vecStrength(p0, 500)[0], 1, 1e-9) && near(vecStrength(p0, 500)[1], Math.PI / 2, 1e-6));
  let okv = true, vals = []; for (let f of [500, 1000, 2000]) { let v = vecStrength(many(f, 8e-5, 4000), f)[0]; vals.push(v); if (!near(v, lockTheory(f, 8e-5), 0.04)) okv = false; }
  check('数えた値が式 exp(−(2πfσ)²/2) と ±0.04 で一致（500・1000・2000 Hz：' + vals.map((v) => fmtN(v, 2)).join('、') + '）', okv);
  let v5 = vecStrength(many(5000, 8e-5, 3000), 5000)[0];
  check('モデルのいちばん高い音（5000 Hz）では、ほとんどそろわない（' + fmtN(v5, 2) + ' < 0.2）', v5 < 0.2);
  let one = fiberSpikes(500, 0, 10), okI = one.length > 500, ref = true; for (let j = 1; j < one.length; j++) { let k = (one[j] - one[j - 1]) * 500; if (Math.abs(k - Math.round(k)) > 1e-6) okI = false; }
  check('ばらつき 0 のとき、発火の間隔はどれも周期の整数倍（' + one.length + ' 個）', okI);
  let q = fiberSpikes(3000, 8e-5, 5); for (let j = 1; j < q.length; j++) if (q[j] - q[j - 1] < REFR - 1e-12) ref = false;
  check('不応期 1 ms を守り、速さは上限 ' + MAXRATE + ' 回/秒をこえない（3000 Hz で ' + fmtN(q.length / 5, 0) + ' 回/秒）', ref && q.length > 400 && q.length / 5 < MAXRATE * 1.1);
  let un = []; for (let i = 0; i < 4000; i++) un.push(rnd());
  check('音と関係のない発火では、そろい方はほぼ 0（1/√N くらい）', vecStrength(un, 500)[0] < 0.06);
  let h = phaseHist(p0, 500, 24); check('位相のヒストグラムの合計 = スパイクの数', sumOf(h) === p0.length);
  rngPop(); reportSelfTest();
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
// ---- 発火の速さ [回/秒] → スパイクの時刻。速さを足しこんで、1 たまるごとに 1 回発火する
function rateToSpikes(rate, dt) {        // rate[i] は i·dt 秒の速さ → 時刻 [秒] の配列
  let acc = 0, out = [];
  for (let i = 0; i < rate.length; i++) { acc += Math.max(0, rate[i]) * dt; if (acc >= 1) { acc -= Math.floor(acc); out.push((i + 1) * dt); } }
  return out;
}
function drawRaster(ts, x, y, w, h, t0, t1, col) {   // スパイクの時刻をたて線で並べる
  stroke(...col); strokeWeight(1.6);
  for (let t of ts) if (t >= t0 && t <= t1) { let px = x + ((t - t0) / (t1 - t0)) * w; line(px, y, px, y + h); }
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
