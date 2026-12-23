// ============================================
// 08 伝導と髄鞘 ─ 活動電位は、となりの膜を次つぎに興奮させながら軸索を伝わる（弱まらない。03 の受け身のケーブルとのちがい）。
// 髄鞘（ミエリン）は軸索に巻きついた絶縁のさや。膜がむき出しなのは「節」（ランヴィエ絞輪）だけなので、
// 興奮は節から節へ跳ぶように伝わる（跳躍伝導）。同じ太さでも、ずっと速い。
// 上：髄鞘なし（0.2 mm ごとの区画がすべて興奮する）　下：髄鞘あり（節だけが興奮する。節の間は太さの 100 倍）
// 模型：区画をつないだ鎖で、各区画は 04 と同じホジキン–ハクスリー。となりとは軸索の中の抵抗でつながる。
// 髄鞘ありは「1 区画 = 節 1 個」で、節間の髄鞘の小さな容量を節にまとめて足した、いちばん簡単な区画モデル。
// 値はヤリイカ（6.3 °C）のチャネルなので、速さの数字は体温のほ乳類の神経より小さい。見るのは「くらべたときの比」。
// 積分は RK4、きざみ 0.0025 ms（固定）。
// 1 2 3 太さ（5 / 10 / 20 µm）　スペース もう一度刺激　S 画像を保存
// ============================================

const DIAMS8 = [5, 10, 20];              // ★ 太さ [µm]
const LEN8 = 40;                         // ★ 軸索の長さ [mm]
const STEPS8 = 24;                       // ★ 1 フレームに進める回数（24 回 × 0.0025 ms = 0.06 ms）
let dIdx8 = 1, plainAx8, myelAx8, done8 = 0, speedPlain8 = 0, speedMyel8 = 0;

// ---- 軸索の模型：区画をつないだ鎖。各区画はホジキン–ハクスリー（04 と同じ式）。y = [V…, m…, h…, n…]
const AX_RI = 35.4;                      // 軸索の中の液の抵抗率 [Ω·cm]
const AX_DT = 0.0025;                    // きざみ [ms]（固定、RK4）
const AX_DX = 0.2;                       // 髄鞘なし：1 区画の長さ [mm]
const NODE_LEN = 5;                      // ★ 髄鞘あり：節（ランヴィエ絞輪）の長さ [µm]（模型の値。実物は約 1 µm）
const INTERNODE_PER_D = 100;             // ★ 節と節の間隔 = 太さ × 100（太さ 10 µm なら 1 mm）
const MYELIN_CAP = 2.5;                  // ★ 髄鞘の部分の容量を、節の容量の何倍ぶんとして節に足すか
function axonNew(dUm, myelin, lenMm) {   // dUm：太さ [µm]。結合 g = d / (4·Ri·区画の長さ·となりまでの距離) [mS/cm²]
  let dCm = dUm * 1e-4, hop = myelin ? (INTERNODE_PER_D * dUm) / 1000 : AX_DX;   // となりの区画までの距離 [mm]
  let patch = myelin ? NODE_LEN * 1e-4 : AX_DX * 0.1;                            // 膜のある区画の長さ [cm]
  let n = Math.max(4, Math.round(lenMm / hop)), r = hhRestState(), y = new Float64Array(4 * n);
  for (let i = 0; i < n; i++) { y[i] = r[0]; y[n + i] = r[1]; y[2 * n + i] = r[2]; y[3 * n + i] = r[3]; }
  let ax = { n, hop, myelin, dUm, gAx: (1000 * dCm) / (4 * AX_RI * patch * hop * 0.1), cMem: HH_C * (myelin ? 1 + MYELIN_CAP : 1), y, t: 0 };
  for (let k of ['k1', 'k2', 'k3', 'k4', 'tmp']) ax[k] = new Float64Array(4 * n);
  ax.crossT = new Float64Array(n).fill(-1); ax.peakV = new Float64Array(n).fill(-100);
  ax.stim = 10 * ax.gAx;                 // はじの区画に入れる刺激 [µA/cm²]（0.5 ms）
  return ax;
}
function axonDeriv(ax, y, iStim, o) {
  let n = ax.n;
  for (let i = 0; i < n; i++) {
    let v = y[i], m = y[n + i], h = y[2 * n + i], q = y[3 * n + i];
    let vl = i > 0 ? y[i - 1] : v, vr = i < n - 1 ? y[i + 1] : v;      // 両はじは閉じている
    let ion = HH_GNA * m * m * m * h * (v - HH_ENA) + HH_GK * q * q * q * q * (v - HH_EK) + HH_GL * (v - HH_EL);
    o[i] = ((i === 0 ? iStim : 0) - ion + ax.gAx * (vl - 2 * v + vr)) / ax.cMem;   // となりとの電位の差で電流が流れこむ
    o[n + i] = hhAm(v) * (1 - m) - hhBm(v) * m;
    o[2 * n + i] = hhAh(v) * (1 - h) - hhBh(v) * h;
    o[3 * n + i] = hhAn(v) * (1 - q) - hhBn(v) * q;
  }
}
function axonStep(ax) {                  // RK4 で AX_DT だけ進める。各区画が −20 mV を上向きにこえた時刻と、最大の V を記録
  let n = ax.n, nn = 4 * n, y = ax.y, tmp = ax.tmp, h = AX_DT, iStim = ax.t < 0.5 ? ax.stim : 0;
  axonDeriv(ax, y, iStim, ax.k1);
  for (let i = 0; i < nn; i++) tmp[i] = y[i] + 0.5 * h * ax.k1[i];
  axonDeriv(ax, tmp, iStim, ax.k2);
  for (let i = 0; i < nn; i++) tmp[i] = y[i] + 0.5 * h * ax.k2[i];
  axonDeriv(ax, tmp, iStim, ax.k3);
  for (let i = 0; i < nn; i++) tmp[i] = y[i] + h * ax.k3[i];
  axonDeriv(ax, tmp, iStim, ax.k4);
  for (let i = 0; i < nn; i++) {
    let v1 = y[i] + (h / 6) * (ax.k1[i] + 2 * ax.k2[i] + 2 * ax.k3[i] + ax.k4[i]);
    if (i < n) {
      v1 = clampv(v1, -200, 200);
      if (ax.crossT[i] < 0 && y[i] < -20 && v1 >= -20) ax.crossT[i] = ax.t + (h * (-20 - y[i])) / (v1 - y[i]);
      if (v1 > ax.peakV[i]) ax.peakV[i] = v1;
    } else v1 = clampv(v1, 0, 1);
    y[i] = v1;
  }
  ax.t += h;
}
function axonSpeed(ax, ia, ib) { return ax.crossT[ia] >= 0 && ax.crossT[ib] > ax.crossT[ia] ? ((ib - ia) * ax.hop) / (ax.crossT[ib] - ax.crossT[ia]) : 0; }   // [mm/ms] = [m/s]
function measureSpeed(dUm, myelin, stimScale) {   // 自己テスト用：40 区画の鎖で、10 番から 30 番までの速さ [m/s] と、山の高さ
  let ax = axonNew(dUm, myelin, 40 * (myelin ? (INTERNODE_PER_D * dUm) / 1000 : AX_DX));
  if (stimScale !== undefined) ax.stim *= stimScale;
  for (let k = 0; k < 4000 && ax.crossT[39] < 0; k++) axonStep(ax);
  let ordered = true; for (let i = 6; i <= 35; i++) if (!(ax.crossT[i] > ax.crossT[i - 1])) ordered = false;
  return { v: axonSpeed(ax, 10, 30), pa: ax.peakV[10], pb: ax.peakV[30], ordered };
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart8() { plainAx8 = axonNew(DIAMS8[dIdx8], false, LEN8); myelAx8 = axonNew(DIAMS8[dIdx8], true, LEN8); done8 = 0; }
function midSpeed(ax) { return axonSpeed(ax, Math.round(0.3 * ax.n), Math.round(0.7 * ax.n)); }   // 長さの 30 % から 70 % までで測る
function voltColor(v) {                  // 電位 → 色（静止は暗い紫、山は黄色）
  let u = clampv((v + 70) / 100, 0, 1);
  return [PANEL[0] + (YEL[0] - PANEL[0]) * u + 30, PANEL[1] + (YEL[1] - PANEL[1]) * u + 24, PANEL[2] + (YEL[2] - PANEL[2]) * u * 0.6 + 50];
}

function draw() {
  darkBg();
  hudTitle('伝導と髄鞘：節から節へ跳ぶと速い（跳躍伝導）', '1 2 3 太さ（5 / 10 / 20 µm）　スペース もう一度刺激　S 画像を保存');
  if (!done8) {
    for (let k = 0; k < STEPS8; k++) { axonStep(plainAx8); axonStep(myelAx8); }
    if (midSpeed(plainAx8) > 0) speedPlain8 = midSpeed(plainAx8);
    if (midSpeed(myelAx8) > 0) speedMyel8 = midSpeed(myelAx8);
    if (plainAx8.crossT[plainAx8.n - 1] >= 0 && plainAx8.t > plainAx8.crossT[plainAx8.n - 1] + 2) done8 = frameCount;
    if (plainAx8.t > 80) done8 = frameCount;
  } else if (frameCount - done8 > 120) restart8();          // 2 秒待って、もう一度
  let x = 80, w = width - 370, top = 120, hh = (height - top - 70) / 2 - 20, d = DIAMS8[dIdx8];
  drawAxon(plainAx8, { x, y: top, w, h: hh - 70, x0: 0, x1: LEN8, y0: -90, y1: 60 }, '髄鞘なし', speedPlain8, CYA);
  drawAxon(myelAx8, { x, y: top + hh + 40, w, h: hh - 70, x0: 0, x1: LEN8, y0: -90, y1: 60 }, '髄鞘あり', speedMyel8, YEL);
  // ---- 右の欄
  let rx = x + w + 28, ry = top + 10;
  note('太さ', rx, ry, DIMC, 13); note(d + ' µm', rx, ry + 30, INK, 24);
  note('時刻', rx, ry + 62, DIMC, 13); note(fmtN(plainAx8.t, 2) + ' ms', rx, ry + 92, INK, 24);
  note('髄鞘なしの速さ', rx, ry + 132, DIMC, 13); note(speedPlain8 > 0 ? fmtN(speedPlain8, 2) + ' m/s' : '—', rx, ry + 162, CYA, 24);
  note('髄鞘ありの速さ', rx, ry + 194, DIMC, 13); note(speedMyel8 > 0 ? fmtN(speedMyel8, 2) + ' m/s' : '—', rx, ry + 224, YEL, 24);
  if (speedPlain8 > 0 && speedMyel8 > 0) note('→ ' + fmtN(speedMyel8 / speedPlain8, 1) + ' 倍', rx, ry + 258, OKC, 20);
  note('節の間隔 ' + fmtN(myelAx8.hop, 1) + ' mm（節 ' + myelAx8.n + ' 個）', rx, ry + 296, DIMC, 13);
  note('髄鞘なしの区画 ' + AX_DX + ' mm（' + plainAx8.n + ' 個）', rx, ry + 316, DIMC, 13);
  note('太さを 2 倍にすると…', rx, ry + 352, INK, 13);
  note('髄鞘なし：約 1.4 倍（√2）', rx, ry + 372, CYA, 13);
  note('髄鞘あり：2 倍（節の間隔が 2 倍）', rx, ry + 392, YEL, 13);
  note('RK4・きざみ ' + AX_DT + ' ms。チャネルはヤリイカ（6.3 °C）の値なので、数字は体温のほ乳類より小さい。比を見よう', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function drawAxon(ax, g, name, speed, col) {   // 上：場所ごとの膜電位、下：軸索の絵（色 = 電位）
  plotAxes(g, '場所 x [mm]', name + '：膜電位 V [mV]', [0, 10, 20, 30, 40], [-80, -40, 0, 40]);
  let pts = []; for (let i = 0; i < ax.n; i++) pts.push([gX(g, (i + 0.5) * ax.hop), gY(g, ax.y[i])]);
  stroke(...col); strokeWeight(2); polyline(pts);
  if (ax.myelin) { noStroke(); fill(...col); for (let p of pts) circle(p[0], p[1], 6); }
  let by = g.y + g.h + 44, bw = (g.w * ax.hop) / LEN8;
  noStroke();
  for (let i = 0; i < ax.n; i++) {
    let c = voltColor(ax.y[i]), bx = g.x + i * bw;
    if (ax.myelin) {                     // 細い軸索の上に、節（まん中）をはさんで左右に髄鞘の半分ずつ
      fill(...c); rect(bx, by + 4, bw + 0.5, 4); rect(bx + bw / 2 - 2.5, by - 1, 5, 14, 2);
      fill(218, 212, 196); rect(bx - 0.5, by - 4, bw / 2 - 3, 20, i === 0 ? 8 : 0, 8, 8, i === 0 ? 8 : 0); rect(bx + bw / 2 + 3.5, by - 4, bw / 2 - 3, 20, 8, i === ax.n - 1 ? 8 : 0, i === ax.n - 1 ? 8 : 0, 8);
    } else { fill(...c); rect(bx, by, bw + 0.5, 12); }
  }
  let env = []; for (let i = 0; i < ax.n; i++) if (ax.peakV[i] > -20) env.push([gX(g, (i + 0.5) * ax.hop), gY(g, ax.peakV[i])]);
  stroke(col[0], col[1], col[2], 70); strokeWeight(1); polyline(env);          // うすい線 = 通りすぎた山の高さ（弱まっていない）
  let tArr = ax.crossT[ax.n - 1];
  if (tArr >= 0) { noStroke(); fill(...OKC); textSize(14); textAlign(RIGHT, BASELINE); text('右はじに到着：' + fmtN(tArr, 2) + ' ms', g.x + g.w - 10, g.y + g.h - 10); textAlign(LEFT, BASELINE); }
  note(ax.myelin ? '白いさや = 髄鞘、すきま = 節（ここだけが興奮する）' : 'どの場所の膜も興奮する', g.x, by + 34, DIMC, 12);
  let ia = Math.round(0.3 * ax.n), ib = Math.round(0.7 * ax.n);
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([3, 4]);
  for (let i of [ia, ib]) line(gX(g, (i + 0.5) * ax.hop), g.y, gX(g, (i + 0.5) * ax.hop), g.y + g.h);
  drawingContext.setLineDash([]);
  note('この 2 本の点線のあいだで速さを測る', gX(g, (ia + 0.5) * ax.hop) + 6, g.y + 16, DIMC, 12);
}
function keyPressed() {
  if (key >= '1' && key <= '3') { dIdx8 = +key - 1; speedPlain8 = 0; speedMyel8 = 0; restart8(); }
  if (key === ' ') restart8();
  if (key === 's' || key === 'S') saveCanvas('conduction_and_myelin', 'png');
  return false;
}

// やってみよう
// 1. 髄鞘ありは、髄鞘なしの何倍速い？ 太さ 5・10・20 µm でくらべよう
// 2. 太さを 2 倍にすると、髄鞘なしの速さは何倍？ 髄鞘ありは？（太い軸索で速くするより、髄鞘のほうが場所をとらない）
// 3. 波の山の高さは、はじからはじまで同じ？ 03 の受け身のケーブル（exp(−x/λ) で弱まる）とくらべよう
// 4. ★ MYELIN_CAP を 0 にすると（髄鞘の容量が 0 の理想的な絶縁）、速さはどうなる？ 8 にすると？
// 5. ★ INTERNODE_PER_D を 200 にすると、節の間隔が 2 倍。速くなる？ もっと大きくすると、伝わらなくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p10 = measureSpeed(10, false), m10 = measureSpeed(10, true), p5 = measureSpeed(5, false), p20 = measureSpeed(20, false), m20 = measureSpeed(20, true);
  check('髄鞘なし・10 µm：興奮がはじからはじへ順番に伝わる（' + fmtN(p10.v, 2) + ' m/s、1〜3 m/s の範囲）', p10.ordered && p10.v > 1 && p10.v < 3);
  check('髄鞘あり・10 µm：節から節へ順番に伝わり、髄鞘なしの 3 倍より速い（' + fmtN(m10.v, 2) + ' m/s、' + fmtN(m10.v / p10.v, 1) + ' 倍）', m10.ordered && m10.v > 3 * p10.v);
  check('伝わっても弱まらない：10 番と 30 番の区画で山の高さが同じ（1 mV 以内。髄鞘なし ' + fmtN(p10.pa, 1) + ' mV、あり ' + fmtN(m10.pa, 1) + ' mV）', Math.abs(p10.pa - p10.pb) < 1 && Math.abs(m10.pa - m10.pb) < 1 && p10.pa > 20 && m10.pa > 0);
  check('髄鞘なし：太さ 4 倍（5 → 20 µm）で速さは 2 倍（√4、± 10 %）：' + fmtN(p20.v / p5.v, 3) + ' 倍', p5.ordered && p20.ordered && near(p20.v / p5.v, 2, 0.2));
  check('髄鞘あり：太さ 2 倍（10 → 20 µm）で速さは 2 倍（節の式は同じで、間隔だけが 2 倍）', m20.ordered && near(m20.v / m10.v, 2, 1e-6));
  let weak = measureSpeed(10, false, 0.05);
  check('弱すぎる刺激（1/20）では伝わらない：10 番の区画の V の最大 ' + fmtN(weak.pa, 1) + ' mV < −60', weak.v === 0 && weak.pa < -60 && weak.pa > -66);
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
