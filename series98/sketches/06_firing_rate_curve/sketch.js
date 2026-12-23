// ============================================
// 06 入力と発火の速さ（f–I 曲線）─ 電流 I を強くすると、スパイクは速くなる。その関係をグラフにする。
// 積分発火（LIF）モデル：膜は RC 回路（02）。τ·dV/dt = −V + R·I（V は静止からの差）。V がしきい値 V_th に届いたら
// スパイク 1 発と数えて V を 0 にもどし、不応期 t_ref のあいだ休む。このとき発火の速さは式で書ける：
//   f = 1 / (t_ref + τ·ln(RI / (RI − V_th)))　（RI ≤ V_th なら 0。RI = V_th になる電流を「基電流」という）
// 下にホジキン–ハクスリー（04）の f–I も計算して重ねる。HH は 0 からなめらかには上がらず、約 6.3 µA/cm² でいきなり 50 Hz 台で始まる。
// 積分：LIF は RK4（きざみ 0.05 ms、しきい値をこえた時刻は直線でおぎなう）、HH は RK4（きざみ 0.01 ms）。
// 式をつなげて「考える回路」にする話はシリーズ 68・51。ここでは 1 個の細胞の入力と出力。
// ← → LIF の電流 I　T 不応期（2 / 5 / 0 ms）　R HH を計算し直す　S 画像を保存
// ============================================

const TAU6 = 10;                         // ★ 膜の時定数 τ [ms]
const RM6 = 10;                          // ★ 膜の抵抗 R [MΩ]（電流 nA × MΩ = mV）
const VTH6 = 15;                         // ★ しきい値 [mV]（静止 −65 mV から +15 mV = −50 mV）
const TREFS6 = [2, 5, 0];                // ★ 不応期 [ms]
const LIF_DT = 0.05;                     // LIF のきざみ [ms]
const IMAX6 = 6, HMAX6 = 20;             // グラフの横の端：LIF [nA]、HH [µA/cm²]
const HH_LEN6 = 300, HH_SKIP6 = 100;     // HH：1 つの電流につき 300 ms、最初の 100 ms は数えない
let iLif6 = 2.5, refIdx6 = 0, simPts6 = [];
let vLif6 = 0, tLif6 = 0, holdUntil6 = -1, recT6 = [], recV6 = [], spikeT6 = [];
let hhPts6 = [], hhJob6 = null;

function lifFormula(iInj, tRef) {        // 式による発火の速さ [Hz]
  let ri = RM6 * iInj; if (!(ri > VTH6)) return 0;
  return 1000 / (tRef + TAU6 * Math.log(ri / (ri - VTH6)));
}
function lifNext(v, iInj) {              // RK4 で LIF_DT だけ進めた V
  let f = (u) => (-u + RM6 * iInj) / TAU6, h = LIF_DT;
  let k1 = f(v), k2 = f(v + 0.5 * h * k1), k3 = f(v + 0.5 * h * k2), k4 = f(v + h * k3);
  return v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
}
function lifSpikeTimes(iInj, tRef, tEnd, nMax) {   // シミュレーション：スパイクの時刻の列
  let v = 0, t = 0, times = [];
  while (t < tEnd && times.length < nMax) {
    let v1 = lifNext(v, iInj);
    if (v1 >= VTH6) { let tc = t + (LIF_DT * (VTH6 - v)) / (v1 - v); times.push(tc); t = tc + tRef; v = 0; }   // こえた時刻を直線でおぎない、不応期のあと 0 から再開
    else { v = v1; t += LIF_DT; }
  }
  return times;
}
function rateFromTimes(times) { let n = times.length; return n >= 2 ? (1000 * (n - 1)) / (times[n - 1] - times[0]) : 0; }   // 間隔の平均から [Hz]
function lifSimRate(iInj, tRef) { return rateFromTimes(lifSpikeTimes(iInj, tRef, 3000, 21)); }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuildLif(); startHH();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuildLif() { simPts6 = []; for (let k = 0; k <= 24; k++) simPts6.push([k * 0.25, lifSimRate(k * 0.25, TREFS6[refIdx6])]); }
function startHH() { hhPts6 = []; hhJob6 = { k: 0, s: hhRestState(), n: 0, times: [], armed: true }; }
function workHH() {                      // HH の f–I を少しずつ計算（1 フレームに 6 ms まで）
  let t0 = performance.now(), total = Math.round(HH_LEN6 / HH_DT);
  while (hhJob6 && performance.now() - t0 < 6) {
    let j = hhJob6, iNow = j.k * 0.5;
    for (let q = 0; q < 500 && j.n < total; q++, j.n++) {
      let v0 = j.s[0]; hhStep(j.s, iNow, HH_DT);
      if (j.armed && v0 < -20 && j.s[0] >= -20) { j.times.push(j.n * HH_DT); j.armed = false; }
      if (!j.armed && j.s[0] < -50) j.armed = true;
    }
    if (j.n >= total) {
      let late = j.times.filter((t) => t > HH_SKIP6);
      hhPts6.push([iNow, late.length >= 3 ? rateFromTimes(late) : 0, j.times.length]);
      hhJob6 = iNow >= HMAX6 ? null : { k: j.k + 1, s: hhRestState(), n: 0, times: [], armed: true };
    }
  }
}
function advanceLif() {                  // 下の波形：LIF を 1 フレームに 0.5 ms 進める
  let tEnd = tLif6 + 0.5, tRef = TREFS6[refIdx6];
  while (tLif6 < tEnd) {
    if (tLif6 < holdUntil6) { vLif6 = 0; tLif6 += LIF_DT; }
    else { let v1 = lifNext(vLif6, iLif6); if (v1 >= VTH6) { spikeT6.push(tLif6); holdUntil6 = tLif6 + tRef; vLif6 = 0; } else vLif6 = v1; tLif6 += LIF_DT; }
    recT6.push(tLif6); recV6.push(vLif6);
  }
  while (recT6.length && recT6[0] < tLif6 - 100) { recT6.shift(); recV6.shift(); }
  while (spikeT6.length && spikeT6[0] < tLif6 - 100) spikeT6.shift();
}

function draw() {
  darkBg();
  hudTitle('入力と発火の速さ：f–I 曲線（積分発火モデルとホジキン–ハクスリー）', '← → LIF の電流 I　T 不応期（2 / 5 / 0 ms）　R HH を計算し直す　S 画像を保存');
  workHH(); advanceLif();
  let tRef = TREFS6[refIdx6], gw = (width - 200) / 2, gh = height * 0.4;
  // ---- 左上：LIF の f–I（線 = 式、点 = シミュレーション）
  let g1 = { x: 70, y: 124, w: gw, h: gh, x0: 0, x1: IMAX6, y0: 0, y1: 300 };
  plotAxes(g1, '電流 I [nA]', 'LIF の発火の速さ f [Hz]', [0, 1, 2, 3, 4, 5, 6], [0, 100, 200, 300]);
  let fx = [], fy = []; for (let k = 0; k <= 300; k++) { fx.push((k * IMAX6) / 300); fy.push(lifFormula(fx[k], tRef)); }
  drawCurve(g1, fy, CYA, 2, fx);
  noStroke(); fill(...YEL); for (let p of simPts6) circle(gX(g1, p[0]), gY(g1, p[1]), 7);
  let rheo = VTH6 / RM6; stroke(...MAG); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(gX(g1, rheo), g1.y, gX(g1, rheo), g1.y + g1.h); drawingContext.setLineDash([]);
  note('基電流 ' + fmtN(rheo, 1) + ' nA', gX(g1, rheo) + 6, g1.y + g1.h - 8, MAG, 12);
  if (tRef > 0 && 1000 / tRef <= g1.y1) hLine(g1, 1000 / tRef, DIMC, '上限 1 / t_ref = ' + fmtN(1000 / tRef, 0) + ' Hz');
  stroke(...INK); strokeWeight(1); line(gX(g1, iLif6), g1.y, gX(g1, iLif6), g1.y + g1.h);
  legend(g1.x + 14, g1.y + 18, [[CYA, '式'], [YEL, 'シミュレーション（点）']]);
  // ---- 右上：HH の f–I（計算できたところから出てくる）
  let g2 = { x: 70 + gw + 80, y: 124, w: gw, h: gh, x0: 0, x1: HMAX6, y0: 0, y1: 100 };
  plotAxes(g2, '電流 I [µA/cm²]', 'ホジキン–ハクスリーの発火の速さ f [Hz]', [0, 5, 10, 15, 20], [0, 25, 50, 75, 100]);
  stroke(...YEL); strokeWeight(2); let fired = hhPts6.filter((p) => p[1] > 0); polyline(fired.map((p) => [gX(g2, p[0]), gY(g2, p[1])]));
  for (let p of hhPts6) {
    if (p[1] > 0) { noStroke(); fill(...YEL); } else if (p[2] > 0) { noFill(); stroke(...VIO); strokeWeight(2); } else { noStroke(); fill(...DIMC); }
    circle(gX(g2, p[0]), gY(g2, p[1]), 7);
  }
  note(hhJob6 ? '計算中… ' + hhPts6.length + ' / 41' : '● くり返し発火　○ 最初に数発だけ　・ 発火なし', g2.x + 14, g2.y + 22, hhJob6 ? OKC : INK, 13);
  if (fired.length) note('いきなり ' + fmtN(fired[0][1], 0) + ' Hz で始まる（I = ' + fmtN(fired[0][0], 1) + '）', gX(g2, fired[0][0]) + 10, gY(g2, fired[0][1]) + 26, YEL, 13);
  // ---- 下：LIF の膜電位（静止からの差）
  let g3 = { x: 70, y: g1.y + gh + 74, w: width - 420, h: height - (g1.y + gh + 74) - 60, x0: tLif6 - 100, x1: tLif6, y0: -3, y1: 28 };
  plotAxes(g3, '時間 [ms]（最近の 100 ms）', 'LIF の膜電位（静止からの差）[mV]', [], [0, 15]);
  hLine(g3, VTH6, MAG, 'しきい値 V_th');
  stroke(...INK); strokeWeight(2); for (let t of spikeT6) line(gX(g3, t), gY(g3, VTH6), gX(g3, t), gY(g3, 26));   // スパイクは「しるし」の縦線（LIF は形をつくらない）
  drawCurve(g3, recV6, YEL, 2, recT6);
  let rx = g3.x + g3.w + 26, ry = g3.y + 10;
  note('LIF の電流 I', rx, ry, DIMC, 13); note(fmtN(iLif6, 1) + ' nA', rx, ry + 28, YEL, 22);
  note('式 ' + fmtN(lifFormula(iLif6, tRef), 1) + ' Hz', rx, ry + 58, CYA, 16);
  note('シミュレーション ' + fmtN(lifSimRate(iLif6, tRef), 1) + ' Hz', rx, ry + 82, YEL, 16);
  note('τ = ' + TAU6 + ' ms　R = ' + RM6 + ' MΩ　V_th = ' + VTH6 + ' mV', rx, ry + 110, DIMC, 13);
  note('不応期 t_ref = ' + tRef + ' ms', rx, ry + 130, DIMC, 13);
  note('LIF：RK4・きざみ ' + LIF_DT + ' ms　HH：RK4・きざみ ' + HH_DT + ' ms（最初の ' + HH_SKIP6 + ' ms は数えない）', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) iLif6 = clampv(Math.round((iLif6 + 0.1) * 10) / 10, 0, IMAX6);
  if (key === LEFT_ARROW) iLif6 = clampv(Math.round((iLif6 - 0.1) * 10) / 10, 0, IMAX6);
  if (key === 't' || key === 'T') { refIdx6 = (refIdx6 + 1) % TREFS6.length; rebuildLif(); }
  if (key === 'r' || key === 'R') startHH();
  if (key === 's' || key === 'S') saveCanvas('firing_rate_curve', 'png');
  return false;
}

// やってみよう
// 1. LIF の電流を 1.4 → 1.5 → 1.6 nA と変える。発火が始まるのはどこ？ 始まりの速さは 0 に近い？
// 2. T で不応期を 0 ms にすると、曲線の右のほうはどう変わる？ 5 ms では？（上限 1 / t_ref）
// 3. HH の f–I は、LIF とちがって「いきなり」始まる。○（最初に数発だけ）の点は、04 で I = 3〜6 にしたときの何にあたる？
// 4. ★ TAU6 を 20 にすると、基電流は変わる？ 曲線の形は？（基電流 = V_th / R）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let worst = 0, cnt = 0;
  for (let iInj of [2, 3, 5]) { let a = lifSimRate(iInj, 2), b = lifFormula(iInj, 2); if (b > 0) cnt++; worst = Math.max(worst, Math.abs(a - b) / b); }
  check('LIF：I = 2・3・5 nA でシミュレーションの速さ = 式（2 % 以内、最大のずれ ' + fmtN(worst * 100, 3) + ' %）', cnt === 3 && worst < 0.02);
  check('基電流（V_th / R = 1.5 nA）より下では 0：式もシミュレーションも', lifFormula(1.4, 2) === 0 && lifFormula(1.5, 2) === 0 && lifSpikeTimes(1.4, 2, 3000, 21).length === 0 && lifSpikeTimes(1.6, 2, 3000, 21).length >= 2);
  let mono = true, prev = 0; for (let k = 16; k <= 60; k++) { let f = lifFormula(k / 10, 2); if (!(f > prev)) mono = false; prev = f; }
  check('式の f は I とともに増え、上限 1 / t_ref = 500 Hz はこえない（I = 1000 nA で ' + fmtN(lifFormula(1000, 2), 0) + ' Hz）', mono && lifFormula(1000, 2) < 500 && lifFormula(1000, 2) > 450);
  check('不応期 0 ms、I = 3 nA：周期は τ·ln 2 = 6.931 ms（± 0.01）', near(1000 / lifSimRate(3, 0), TAU6 * Math.LN2, 0.01));
  let v = 0; for (let k = 0; k < 200; k++) v = lifNext(v, 1);
  check('しきい値より下の入力では、V は R·I·(1 − e^(−t/τ)) にしたがう（t = 10 ms で 6.321 mV ± 0.001）', near(v, 10 * (1 - Math.exp(-1)), 1e-3));
  let lo = hhRun(() => 5, 120), hi = hhRun(() => 8, 160), late = hi.times.filter((t) => t > 60);
  check('HH：I = 5 µA/cm² は最初に 1 発だけ（くり返さない）', lo.times.length === 1 && lo.times[0] < 20);
  check('HH：I = 8 µA/cm² はくり返し発火で 50 Hz より速い（' + fmtN(rateFromTimes(late), 1) + ' Hz）→ 0 からなめらかには始まらない', late.length >= 3 && rateFromTimes(late) > 50 && rateFromTimes(late) < 90);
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
