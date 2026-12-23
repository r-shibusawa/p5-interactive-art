// ============================================
// 04 ホジキン–ハクスリー ─ 活動電位（スパイク）を 4 つの式でつくる。膜電位 V と、3 種類のゲート m・h・n。
//   C·dV/dt = I − gNa·m³h·(V − ENa) − gK·n⁴·(V − EK) − gL·(V − EL)
// m が開くと Na⁺ が流れこんで V が急に上がり、少し遅れて h が閉じ、n が開いて K⁺ が出ていき、V がもどる。
// 値は 1952 年のヤリイカの巨大軸索（6.3 °C）のもの。EK = −77 mV は、00 のほ乳類の値（−89 mV）とは少しちがう。
// 積分は RK4、きざみ 0.01 ms（固定）。式をつなげて「考える回路」にする話はシリーズ 68、ここでは 1 個の細胞の物理。
// ↑↓ 電流 I（1 µA/cm² ずつ）　P 短い刺激（1 ms）を 1 発　スペース 止める／動かす　R 静止にもどす　S 画像を保存
// ============================================

const STEPS4 = 20;                       // ★ 1 フレームに進める回数（20 回 × 0.01 ms = 0.2 ms）
const WIN4 = 80;                         // ★ 画面に出す時間の幅 [ms]
const PULSE4 = 15;                       // ★ P キーの短い刺激の強さ [µA/cm²]（1 ms のあいだ）
let hs4, tNow4 = 0, iInj4 = 0, run4 = true, pulseEnd4 = -1, lastSpikes4 = [], armed4 = true;
let recT4 = [], recV4 = [], recNa4 = [], recK4 = [], recM4 = [], recH4 = [], recN4 = [], recI4 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetHH();
  iInj4 = 10;
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetHH() { hs4 = hhRestState(); tNow4 = 0; pulseEnd4 = -1; lastSpikes4 = []; armed4 = true; for (let a of [recT4, recV4, recNa4, recK4, recM4, recH4, recN4, recI4]) a.length = 0; }
function advance4() {                    // STEPS4 回だけ進め、5 回に 1 回（0.05 ms ごと）記録する
  for (let k = 0; k < STEPS4; k++) {
    let iNow = iInj4 + (tNow4 < pulseEnd4 ? PULSE4 : 0), v0 = hs4[0];
    hhStep(hs4, iNow, HH_DT); tNow4 += HH_DT;
    if (armed4 && v0 < -20 && hs4[0] >= -20) { lastSpikes4.push(tNow4); if (lastSpikes4.length > 3) lastSpikes4.shift(); armed4 = false; }
    if (!armed4 && hs4[0] < -50) armed4 = true;
    if (k % 5 === 4) {
      recT4.push(tNow4); recV4.push(hs4[0]); recI4.push(iNow);
      recNa4.push(HH_GNA * hs4[1] ** 3 * hs4[2]); recK4.push(HH_GK * hs4[3] ** 4);
      recM4.push(hs4[1]); recH4.push(hs4[2]); recN4.push(hs4[3]);
    }
  }
  while (recT4.length && recT4[0] < tNow4 - WIN4) for (let a of [recT4, recV4, recNa4, recK4, recM4, recH4, recN4, recI4]) a.shift();
}

function draw() {
  darkBg();
  hudTitle('ホジキン–ハクスリー：4 つの式でつくる活動電位', '↑↓ 電流 I　P 短い刺激を 1 発　スペース 止める／動かす　R 静止にもどす　S 画像を保存');
  if (run4) advance4();
  let x = 80, w = width - 330, top = 108, hAll = height - top - 70, t1 = Math.max(WIN4, tNow4), t0 = t1 - WIN4;
  let ticks = []; for (let t = Math.ceil(t0 / 10) * 10; t <= t1; t += 10) ticks.push(t);
  let g1 = { x, y: top, w, h: hAll * 0.44, x0: t0, x1: t1, y0: -90, y1: 60 };
  let g2 = { x, y: top + hAll * 0.44 + 44, w, h: hAll * 0.22, x0: t0, x1: t1, y0: 0, y1: 40 };
  let g3 = { x, y: top + hAll * 0.66 + 88, w, h: hAll * 0.34 - 110, x0: t0, x1: t1, y0: 0, y1: 1 };
  plotAxes(g1, '', '膜電位 V [mV]', ticks, [-80, -40, 0, 40]);
  hLine(g1, HH_ENA, CYA, 'ENa = +50 mV'); hLine(g1, HH_EK, MAG, 'EK = −77 mV');
  drawCurve(g1, recV4, YEL, 2.5, recT4);
  plotAxes(g2, '', '通りやすさ（コンダクタンス）[mS/cm²]', ticks, [0, 20, 40]);
  drawCurve(g2, recNa4, CYA, 2, recT4); drawCurve(g2, recK4, MAG, 2, recT4);
  plotAxes(g3, '時間 [ms]', 'ゲートの開きぐあい（0〜1）', ticks, [0, 0.5, 1]);
  drawCurve(g3, recM4, CYA, 2, recT4); drawCurve(g3, recH4, VIO, 2, recT4); drawCurve(g3, recN4, MAG, 2, recT4);
  // ---- 右の欄
  let rx = x + w + 24;
  note('電流 I', rx, top + 14, DIMC, 13); note(fmtN(iInj4, 0) + ' µA/cm²', rx, top + 44, YEL, 24);
  note('膜電位 V', rx, top + 78, DIMC, 13); note(fmtN(hs4[0], 1) + ' mV', rx, top + 108, INK, 24);
  let n = lastSpikes4.length, hz = n >= 2 && tNow4 - lastSpikes4[n - 1] < 60 ? 1000 / (lastSpikes4[n - 1] - lastSpikes4[n - 2]) : 0;
  note('発火の速さ', rx, top + 142, DIMC, 13); note(hz > 0 ? fmtN(hz, 0) + ' Hz' : '—', rx, top + 172, INK, 24);
  note(hz > 0 ? 'くり返し発火' : Math.abs(hs4[0] - (-65)) < 8 ? '静止（発火なし）' : '', rx, top + 196, OKC, 14);
  legend(rx, g2.y + 12, [[CYA, 'gNa·m³h（Na⁺）'], [MAG, 'gK·n⁴（K⁺）']]);
  legend(rx, g3.y + 12, [[CYA, 'm（Na を開く）'], [VIO, 'h（Na を閉じる）'], [MAG, 'n（K を開く）']]);
  note('RK4、きざみ ' + HH_DT + ' ms、時刻 ' + fmtN(tNow4, 0) + ' ms' + (run4 ? '' : '（止めています）'), 30, height - 14, DIMC, 13);
  note('I を 0 → 2 → 6 → 7 → 10 と上げてみよう。約 6.3 µA/cm² より上で、くり返し発火に切りかわる', 330, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) iInj4 = clampv(iInj4 + 1, 0, 40);
  if (key === DOWN_ARROW) iInj4 = clampv(iInj4 - 1, 0, 40);
  if (key === 'p' || key === 'P') pulseEnd4 = tNow4 + 1;
  if (key === ' ') run4 = !run4;
  if (key === 'r' || key === 'R') resetHH();
  if (key === 's' || key === 'S') saveCanvas('hodgkin_huxley', 'png');
  return false;
}

// やってみよう
// 1. I = 0 にして P を押す。1 発だけスパイクが出る。山の高さは？ ENa（+50 mV）まで届く？
// 2. スパイクのあいだ、gNa と gK はどちらが先に上がる？ m・h・n の順番で説明してみよう
// 3. I を 1 ずつ上げていく。くり返し発火が始まるのはいくつ？ 始まったとたんに何 Hz？（0 からなめらかには上がらない）
// 4. スパイクの直後に P を連打しても、すぐには次が出ない。なぜ？（h がまだ閉じ、n がまだ開いている → 05）
// 5. ★ STEPS4 を 5 にすると、ゆっくり見られる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rest = hhRestV();
  check('静止膜電位は −65 mV（± 0.5）：' + fmtN(rest, 2) + ' mV', near(rest, -65, 0.5));
  let st = hhRestState(), dv = [0, 0, 0, 0]; hhDeriv(st, 0, dv);
  check('静止の状態では 4 つの式の時間微分がすべて 0（1e-6 以内）', dv.every((d) => Math.abs(d) < 1e-6));
  let lo = hhRun(() => 2, 80);
  check('I = 2 µA/cm² ではスパイクなし（V の最大 ' + fmtN(lo.vMax, 1) + ' mV < −50）', lo.times.length === 0 && lo.vMax < -50);
  let hi = hhRun(() => 10, 160), late = hi.times.filter((t) => t > 40), hz = late.length >= 3 ? (1000 * (late.length - 1)) / (late[late.length - 1] - late[0]) : 0;
  check('I = 10 µA/cm² ではくり返し発火、50〜90 Hz（' + fmtN(hz, 1) + ' Hz、' + hi.times.length + ' 発）', hi.times.length >= 8 && hz > 50 && hz < 90);
  check('スパイクの山は +20 mV より高く、ENa = +50 mV はこえない（' + fmtN(hi.vMax, 1) + ' mV）', hi.vMax > 20 && hi.vMax < HH_ENA);
  check('ゲート m・h・n はいつも 0〜1 の中（' + fmtN(hi.gMin, 3) + '〜' + fmtN(hi.gMax, 3) + '）', hi.gMin >= 0 && hi.gMax <= 1 && hi.gMax > 0.9);
  check('αm（V = −40）と αn（V = −55）は 0/0 にならない（1 と 0.1）', near(hhAm(-40), 1, 1e-9) && near(hhAn(-55), 0.1, 1e-9) && near(hhAm(-40 + 1e-9), 1, 1e-6));
  let a = hhRun(() => 10, 30), s2 = hhRestState(), tHalf = -1;
  for (let k = 0; k < 6000 && tHalf < 0; k++) { let v0 = s2[0]; hhStep(s2, 10, HH_DT / 2); if (v0 < -20 && s2[0] >= -20) tHalf = (k + (-20 - v0) / (s2[0] - v0)) * HH_DT / 2; }
  check('きざみを半分にしても最初のスパイクの時刻は 0.001 ms 以内で同じ（RK4 は十分に細かい）', a.times.length > 0 && tHalf > 0 && Math.abs(a.times[0] - tHalf) < 1e-3);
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
