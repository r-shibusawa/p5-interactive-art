// ============================================
// 05 しきい値・全か無か・不応期 ─ ホジキン–ハクスリーのモデル（04 と同じ式、RK4、きざみ 0.01 ms）に、短い刺激（0.5 ms）を入れる実験。
// 上の実験：刺激を少しずつ強くする。弱いうちは小さな山だけ。ある強さ（しきい値）をこえると、突然スパイクが出る。
//           出たスパイクの高さは、刺激を強くしてもほとんど同じ（全か無か）。
// 下の実験：1 発目のあと、間隔をあけて 2 発目の刺激を入れる。間隔が短いと 2 発目は出ない（不応期）。
//           Na⁺ のゲート h がまだ閉じていて、K⁺ のゲート n がまだ開いているから。強い刺激なら、少し早くから出る。
// ↑↓ 上の実験の刺激の強さ　← → 下の実験の間隔　A 2 発目の強さ（しきい値の 1.5 倍 ⇄ 3 倍）　R もどす　S 画像を保存
// ============================================

const PW5 = 0.5;                         // ★ 刺激の長さ [ms]
const T0P5 = 2;                          // 1 発目の刺激の時刻 [ms]
const GAPS5 = []; for (let g = 5; g <= 24; g++) GAPS5.push(g);   // ★ 下のグラフで調べる間隔 [ms]（4 ms まではまだ 1 発目のスパイクの最中）
let thr5 = 0, amp5 = 0, gap5 = 8, mult5 = 1.5, family5 = [], curve5 = { 1.5: [], 3: [] }, todo5 = [];

function pulseRun(amp1, gapMs, amp2, tEnd, every) {   // 刺激 1 発（amp2 = 0）または 2 発。hhRun の結果を返す
  return hhRun((t) => (t >= T0P5 && t < T0P5 + PW5 ? amp1 : 0) + (amp2 > 0 && t >= T0P5 + gapMs && t < T0P5 + gapMs + PW5 ? amp2 : 0), tEnd, { every: every || 0 });
}
function findThreshold() {               // しきい値：スパイクが出る最小の強さを 2 分法で（0.001 µA/cm² まで）
  let lo = 0, hi = 100;
  for (let k = 0; k < 17; k++) { let mid = (lo + hi) / 2; if (pulseRun(mid, 0, 0, 14).times.length > 0) hi = mid; else lo = mid; }
  return hi;
}
function secondPeak(gapMs, mult) {       // 2 発目の刺激のあとの V の最大（刺激が終わって 0.3 ms たってから数える）
  let r = pulseRun(1.5 * thr5, gapMs, mult * thr5, T0P5 + gapMs + 14, 1), k0 = Math.round((T0P5 + gapMs + PW5 + 0.3) / HH_DT), pk = -1e9;
  for (let k = k0; k < r.trace.length; k++) if (r.trace[k] > pk) pk = r.trace[k];
  return { pk, n: r.times.length };
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  thr5 = findThreshold();
  selfTest();
  amp5 = Math.round(thr5 * 0.9 * 2) / 2;
  for (let k = 0; k < 13; k++) { let m = 0.45 + 0.1 * k; family5.push({ m, tr: pulseRun(m * thr5, 0, 0, 14, 5).trace }); }   // 上の実験の 13 本（しきい値の 0.45〜1.65 倍。先に計算しておく）
  for (let mu of [1.5, 3]) for (let g of GAPS5) todo5.push([mu, g]);   // 下のグラフは 1 フレームに 3 点ずつ計算
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('しきい値・全か無か・不応期', '↑↓ 上の実験の刺激の強さ　← → 下の実験の間隔　A 2 発目の強さ（しきい値の 1.5 倍 ⇄ 3 倍）　R もどす　S 画像を保存');
  for (let k = 0; k < 3 && todo5.length; k++) { let [mu, g] = todo5.shift(); curve5[mu].push([g, secondPeak(g, mu).pk]); }
  let lw = width * 0.56 - 90, rx = width * 0.56 + 70, rw = width * 0.44 - 110, top = 118, gh = (height - top - 160) / 2;
  // ---- 上：刺激の強さを変える
  let one = pulseRun(amp5, 0, 0, 14, 5), fired = one.times.length > 0;
  let g1 = { x: 70, y: top, w: lw, h: gh, x0: 0, x1: 14, y0: -90, y1: 60 };
  plotAxes(g1, '時間 [ms]', '膜電位 V [mV]', [0, 2, 4, 6, 8, 10, 12, 14], [-80, -40, 0, 40]);
  let ts = one.trace.map((v, i) => i * 5 * HH_DT);
  for (let f of family5) drawCurve(g1, f.tr, f.m >= 1 ? [120, 104, 50] : [70, 96, 110], 1, ts);
  drawCurve(g1, one.trace, YEL, 2.5, ts);
  noStroke(); fill(...CYA); rect(gX(g1, T0P5), g1.y + g1.h - 8, Math.max(3, gX(g1, T0P5 + PW5) - gX(g1, T0P5)), 8);
  note('刺激 ' + fmtN(amp5, 1) + ' µA/cm² × ' + PW5 + ' ms（しきい値の ' + fmtN(amp5 / thr5, 2) + ' 倍）　→　' + (fired ? 'スパイクが出た。山 ' + fmtN(one.vMax, 1) + ' mV' : '出ない。山 ' + fmtN(one.vMax, 1) + ' mV'), g1.x + 10, g1.y + 20, fired ? YEL : CYA, 14);
  let g2 = { x: rx, y: top, w: rw, h: gh, x0: 0.3, x1: 1.7, y0: -90, y1: 60 };
  plotAxes(g2, '刺激の強さ（しきい値 = 1）', '山の高さ [mV]', [0.5, 1, 1.5], [-80, -40, 0, 40]);
  noStroke(); for (let f of family5) { let pk = Math.max(...f.tr); fill(...(f.m >= 1 ? YEL : CYA)); circle(gX(g2, f.m), gY(g2, pk), 7); }
  stroke(...INK); strokeWeight(1.5); noFill(); circle(gX(g2, amp5 / thr5), gY(g2, one.vMax), 15);
  note('しきい値 ' + fmtN(thr5, 2) + ' µA/cm²', g2.x + 10, g2.y + 20, DIMC, 13); note('全か無か：出るか、出ないか', g2.x + 10, g2.y + 40, DIMC, 13);
  // ---- 下：2 発の間隔を変える
  let two = pulseRun(1.5 * thr5, gap5, mult5 * thr5, 40, 5), sp = secondPeak(gap5, mult5), y2 = top + gh + 66;
  let g3 = { x: 70, y: y2, w: lw, h: gh, x0: 0, x1: 40, y0: -90, y1: 60 };
  plotAxes(g3, '時間 [ms]', '膜電位 V [mV]', [0, 5, 10, 15, 20, 25, 30, 35, 40], [-80, -40, 0, 40]);
  drawCurve(g3, two.trace, YEL, 2.5, two.trace.map((v, i) => i * 5 * HH_DT));
  noStroke(); fill(...CYA); rect(gX(g3, T0P5), g3.y + g3.h - 8, 3, 8); fill(...MAG); rect(gX(g3, T0P5 + gap5), g3.y + g3.h - (mult5 > 2 ? 16 : 8), 3, mult5 > 2 ? 16 : 8);
  note('間隔 ' + gap5 + ' ms、2 発目はしきい値の ' + mult5 + ' 倍　→　' + (two.times.length >= 2 ? '2 発目も出た（山 ' + fmtN(sp.pk, 1) + ' mV）' : '2 発目は出ない（不応期）'), g3.x + 10, g3.y + 20, two.times.length >= 2 ? YEL : MAG, 14);
  let g4 = { x: rx, y: y2, w: rw, h: gh, x0: 0, x1: 25, y0: -90, y1: 60 };
  plotAxes(g4, '2 発の間隔 [ms]', '2 発目の山の高さ [mV]', [0, 5, 10, 15, 20, 25], [-80, -40, 0, 40]);
  for (let mu of [1.5, 3]) { let c = curve5[mu], col = mu === mult5 ? MAG : [110, 70, 100]; stroke(...col); strokeWeight(mu === mult5 ? 2.5 : 1.5); polyline(c.map((p) => [gX(g4, p[0]), gY(g4, p[1])])); }
  noStroke(); fill(LINEC[0], LINEC[1], LINEC[2], 120); rect(g4.x, g4.y, gX(g4, 4.5) - g4.x, g4.h); note('1 発目の', g4.x + 6, g4.y + g4.h - 30, DIMC, 12); note('最中', g4.x + 6, g4.y + g4.h - 12, DIMC, 12);
  if (gap5 >= 5) { stroke(...INK); strokeWeight(1.5); noFill(); circle(gX(g4, gap5), gY(g4, sp.pk), 15); }
  note('太い線：' + mult5 + ' 倍の刺激　細い線：' + (mult5 > 2 ? 1.5 : 3) + ' 倍', g4.x + g4.w - 250, g4.y + g4.h - 12, DIMC, 13);
  note('1 発目の直後は、どんなに強くしても出ない（絶対不応期）。そのあとしばらくは、強い刺激なら出る（相対不応期）', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) amp5 = clampv(amp5 + 0.5, 1, 40);
  if (key === DOWN_ARROW) amp5 = clampv(amp5 - 0.5, 1, 40);
  if (key === RIGHT_ARROW) gap5 = clampv(gap5 + 1, 1, 24);
  if (key === LEFT_ARROW) gap5 = clampv(gap5 - 1, 1, 24);
  if (key === 'a' || key === 'A') mult5 = mult5 > 2 ? 1.5 : 3;
  if (key === 'r' || key === 'R') { amp5 = Math.round(thr5 * 0.9 * 2) / 2; gap5 = 8; mult5 = 1.5; }
  if (key === 's' || key === 'S') saveCanvas('threshold_and_refractory', 'png');
  return false;
}

// やってみよう
// 1. ↑ を 1 回ずつ押す。スパイクが出るのは何 µA/cm² から？ その 1 つ手前とくらべて、山の高さは何 mV ちがう？
// 2. しきい値のすぐ上では、スパイクが出るまでの時間が長く、山も少しだけ低い。なぜ？（待つあいだに h が閉じ、n が開きはじめる）
// 3. → で間隔を広げていく。2 発目が出るのは何 ms から？ A で 3 倍にすると何 ms から？
// 4. 下の右のグラフで、2 発目の山が 1 発目より低い間隔がある。なぜ低い？（h がもどりきっていない）
// 5. 不応期があると、1 秒に出せるスパイクの数には上限がある。間隔 10 ms なら最大で何 Hz？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('しきい値（0.5 ms の刺激）は 5〜30 µA/cm² の中：' + fmtN(thr5, 2), thr5 > 5 && thr5 < 30);
  let sub = pulseRun(0.9 * thr5, 0, 0, 14), at = pulseRun(1.05 * thr5, 0, 0, 14), over = pulseRun(1.5 * thr5, 0, 0, 14);
  check('しきい値の 0.9 倍ではスパイクなし（山 ' + fmtN(sub.vMax, 1) + ' mV < −50）', sub.times.length === 0 && sub.vMax < -50);
  check('1.05 倍と 1.5 倍ではスパイクが 1 発ずつ、山は +20 mV より高い', at.times.length === 1 && over.times.length === 1 && at.vMax > 20 && over.vMax > 20);
  check('全か無か：1.05 倍と 1.5 倍の山の高さの差は 5 mV 以内（' + fmtN(over.vMax - at.vMax, 2) + ' mV）', Math.abs(over.vMax - at.vMax) < 5);
  check('しきい値に近いほど、スパイクが出るまでが長い', at.times[0] > over.times[0] + 0.2);
  let near2 = pulseRun(1.5 * thr5, 2, 1.5 * thr5, 30), strong2 = pulseRun(1.5 * thr5, 2, 3 * thr5, 30);
  check('1 発目の 2 ms あとの刺激では 2 発目は出ない（1.5 倍でも 3 倍でも）', near2.times.length === 1 && strong2.times.length === 1);
  let far = pulseRun(1.5 * thr5, 20, 1.5 * thr5, 45);
  check('20 ms あとなら 2 発目も出る（不応期は終わっている）', far.times.length === 2 && far.times[1] > T0P5 + 20);
  let mid15 = pulseRun(1.5 * thr5, 12, 1.5 * thr5, 40), mid30 = pulseRun(1.5 * thr5, 12, 3 * thr5, 40);
  check('12 ms あと：1.5 倍では出ないが、3 倍なら出る（相対不応期）', mid15.times.length === 1 && mid30.times.length === 2);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- ホジキン–ハクスリーのモデル（1952 年のヤリイカの巨大軸索の値。静止 ≈ −65 mV になる今の符号の書き方、6.3 °C）
// C·dV/dt = I − gNa·m³h·(V − ENa) − gK·n⁴·(V − EK) − gL·(V − EL)　　dm/dt = αm(V)·(1 − m) − βm(V)·m（h, n も同じ形）
// 単位：V は mV、時間は ms、電流は µA/cm²、コンダクタンスは mS/cm²、容量は µF/cm²
// 積分：古典的な 4 次のルンゲ–クッタ（RK4）、きざみは固定で HH_DT = 0.01 ms
const HH_C = 1, HH_GNA = 120, HH_GK = 36, HH_GL = 0.3, HH_ENA = 50, HH_EK = -77, HH_EL = -54.4;
const HH_DT = 0.01;                    // ms
function expRatio(x, y) { let q = x / y; return Math.abs(q) < 1e-7 ? y * (1 - q / 2) : x / (Math.exp(q) - 1); }   // x / (e^(x/y) − 1)。x = 0 でも割り算で困らない
function hhAm(v) { return 0.1 * expRatio(-(v + 40), 10); }
function hhBm(v) { return 4 * Math.exp(-(v + 65) / 18); }
function hhAh(v) { return 0.07 * Math.exp(-(v + 65) / 20); }
function hhBh(v) { return 1 / (1 + Math.exp(-(v + 35) / 10)); }
function hhAn(v) { return 0.01 * expRatio(-(v + 55), 10); }
function hhBn(v) { return 0.125 * Math.exp(-(v + 65) / 80); }
function hhDeriv(s, iInj, o) {         // s = [V, m, h, n] → o = 時間微分
  let v = s[0], m = s[1], h = s[2], n = s[3];
  o[0] = (iInj - HH_GNA * m * m * m * h * (v - HH_ENA) - HH_GK * n * n * n * n * (v - HH_EK) - HH_GL * (v - HH_EL)) / HH_C;
  o[1] = hhAm(v) * (1 - m) - hhBm(v) * m;
  o[2] = hhAh(v) * (1 - h) - hhBh(v) * h;
  o[3] = hhAn(v) * (1 - n) - hhBn(v) * n;
}
let hhK1 = [0, 0, 0, 0], hhK2 = [0, 0, 0, 0], hhK3 = [0, 0, 0, 0], hhK4 = [0, 0, 0, 0], hhTmp = [0, 0, 0, 0];
function hhStep(s, iInj, dt) {         // RK4 で dt だけ進める（s を書きかえる）。電流は 1 きざみのあいだ一定
  hhDeriv(s, iInj, hhK1);
  for (let i = 0; i < 4; i++) hhTmp[i] = s[i] + 0.5 * dt * hhK1[i];
  hhDeriv(hhTmp, iInj, hhK2);
  for (let i = 0; i < 4; i++) hhTmp[i] = s[i] + 0.5 * dt * hhK2[i];
  hhDeriv(hhTmp, iInj, hhK3);
  for (let i = 0; i < 4; i++) hhTmp[i] = s[i] + dt * hhK3[i];
  hhDeriv(hhTmp, iInj, hhK4);
  for (let i = 0; i < 4; i++) s[i] += (dt / 6) * (hhK1[i] + 2 * hhK2[i] + 2 * hhK3[i] + hhK4[i]);
  s[0] = clampv(s[0], -200, 200); for (let i = 1; i < 4; i++) s[i] = clampv(s[i], 0, 1);
}
function hhGateInf(v) { return [hhAm(v) / (hhAm(v) + hhBm(v)), hhAh(v) / (hhAh(v) + hhBh(v)), hhAn(v) / (hhAn(v) + hhBn(v))]; }
function hhRestV() {                   // 静止膜電位：全部の電流の和が 0 になる V を 2 分法で
  let f = (v) => { let g = hhGateInf(v); return -HH_GNA * g[0] ** 3 * g[1] * (v - HH_ENA) - HH_GK * g[2] ** 4 * (v - HH_EK) - HH_GL * (v - HH_EL); };
  let a = -80, b = -50;
  for (let k = 0; k < 60; k++) { let c = (a + b) / 2; if (f(c) > 0) a = c; else b = c; }
  return (a + b) / 2;
}
function hhRestState() { let v = hhRestV(), g = hhGateInf(v); return [v, g[0], g[1], g[2]]; }
function hhRun(iFn, tEnd, opt) {       // 静止から tEnd [ms] まで。iFn(t) = 電流。戻り値：スパイクの時刻（−20 mV を上向きに横切り、−50 mV まで戻ったら次を数える）、最大の V など
  let s = (opt && opt.start) ? opt.start.slice() : hhRestState(), n = Math.round(tEnd / HH_DT), times = [], armed = true, vMax = -1e9, gMin = 1, gMax = 0, trace = opt && opt.every ? [] : null;
  for (let k = 0; k < n; k++) {
    let t = k * HH_DT, v0 = s[0];
    hhStep(s, iFn(t), HH_DT);
    if (armed && v0 < -20 && s[0] >= -20) { times.push(t + HH_DT * (-20 - v0) / (s[0] - v0)); armed = false; }
    if (!armed && s[0] < -50) armed = true;
    if (s[0] > vMax) vMax = s[0];
    for (let i = 1; i < 4; i++) { if (s[i] < gMin) gMin = s[i]; if (s[i] > gMax) gMax = s[i]; }
    if (trace && k % opt.every === 0) trace.push(s[0]);
  }
  return { times, vMax, gMin, gMax, last: s, trace };
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
