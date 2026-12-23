// ============================================
// 12 脈波の伝わる速さ ─ 心臓が血液を送り出すと、血管の壁のふくらみが波（脈波）として伝わる。血液そのものの流れ（毎秒数十 cm）よりずっと速い。
// モーエンス–コルテベークの式：脈波の速さ c = √(E·h / (ρ·D))。E = 壁のかたさ（ヤング率）、h = 壁の厚さ、D = 管の内径、ρ = 血液の密度。
// 管がかたいほど速い。心電図の R 波から指先の脈波の立ち上がりまでの時間（脈波到達時間）は、
// 「心臓が血液を押し出し始めるまでの時間（前駆出期）+ 伝わる時間（脈波伝播時間 = 道のり ÷ c）」。
// 速さを測るには、2 か所のセンサで立ち上がりの時刻の差をとる：速さ = 距離の差 ÷ 時刻の差。信号はすべてここで合成した模型
// ← → 壁のかたさ E　↑↓ 壁の厚さ h　スペース 止める　S 画像を保存
// ============================================

const RHO12 = 1060;                      // 血液の密度 [kg/m³]
const DIAM12 = 4.0;                      // ★ 管の内径 D [mm]（腕の動脈くらい）
const PEP12 = 0.080;                     // ★ 前駆出期 [s]（R 波から、心臓が血液を押し出し始めるまで）
const SITE12 = [0.35, 0.90];             // ★ 2 つのセンサの位置：心臓からの道のり [m]（上腕、指先）
const RISE12 = 0.10;                     // 脈波が立ち上がるのにかかる時間 [s]
const FS12 = 1000, SLOW12 = 0.16;        // センサの標本化周波数 [Hz]、時間の進む速さ（1 = 本物と同じ）
const T0_12 = -0.10, T1_12 = 0.70;       // 見せる時間の範囲 [s]（R の頂点が 0）
let young12 = 0.6, wall12 = 0.4;         // ★ かたさ E [MPa]、壁の厚さ h [mm]
let tNow12 = T0_12, paused12 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 模型
function mkSpeed(eMPa, hmm, dmm) { return Math.sqrt(eMPa * 1e6 * hmm / (RHO12 * dmm)); }   // モーエンス–コルテベークの式 [m/s]
function pulseShape(tau) {               // 脈波の形（0〜1）。tau = 立ち上がりからの時間 [s]
  if (tau <= 0) return 0;
  if (tau < RISE12) return Math.sin(Math.PI * tau / (2 * RISE12)) ** 2;
  let d = tau - RISE12; return Math.exp(-d / 0.22) * (1 + 0.18 * Math.exp(-(((d - 0.16) / 0.035) ** 2)));
}
function pulseAt(x, t, c) { return pulseShape(t - PEP12 - x / c); }   // 位置 x [m]、時刻 t [s]（形を変えずに速さ c で進む）
function sensorRecord(x, c) {            // 位置 x のセンサの記録（T0〜T1、FS12 Hz）
  let n = Math.round((T1_12 - T0_12) * FS12) + 1, out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = pulseAt(x, T0_12 + i / FS12, c);
  return out;
}
function footTime(rec) {                 // 立ち上がりの時刻：いちばん急なところの接線が、もとの高さと交わる時刻（接線法）
  let best = 1, slope = 0;
  for (let i = 1; i < rec.length; i++) { let s = (rec[i] - rec[i - 1]) * FS12; if (s > slope) { slope = s; best = i; } }
  if (!(slope > 0)) return NaN;
  let tm = T0_12 + (best - 0.5) / FS12, vm = (rec[best] + rec[best - 1]) / 2;
  return tm - (vm - rec[0]) / slope;
}
function measuredSpeed(c) { let f1 = footTime(sensorRecord(SITE12[0], c)), f2 = footTime(sensorRecord(SITE12[1], c)); return (SITE12[1] - SITE12[0]) / (f2 - f1); }

function draw() {
  monitorBg();
  hudTitle('脈波の伝わる速さ：かたい管ほど、脈は速く伝わる', '← → 壁のかたさ E　↑↓ 壁の厚さ h　スペース 止める／動かす　S 画像を保存');
  if (!paused12) { tNow12 += SLOW12 * Math.min(deltaTime, 50) / 1000; if (tNow12 > T1_12) tNow12 = T0_12; }
  let c = mkSpeed(young12, wall12, DIAM12), ptt = SITE12[1] / c, pat = PEP12 + ptt;
  let ticks = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
  // ---- 上：心電図
  let ga = { x: 70, y: 140, w: 800, h: 110, x0: T0_12, x1: T1_12, y0: -0.4, y1: 1.3 };
  plotAxes(ga, '', '心電図（II 誘導、模型）[mV]', ticks, [0, 1]);
  drawFn(ga, (t) => ecgBeat(t, 1), GRNC, 2, 800);
  // ---- 中：管（左 = 心臓、右 = 指先）
  let x0 = 110, x1 = 830, yc = 345, X = (m) => x0 + (x1 - x0) * m / SITE12[1], top = [], bot = [];
  for (let px = x0; px <= x1; px += 4) { let p = pulseAt((px - x0) / (x1 - x0) * SITE12[1], tNow12, c), r = 16 + 14 * p; top.push([px, yc - r]); bot.push([px, yc + r]); }
  noStroke(); fill(REDC[0], REDC[1], REDC[2], 60); beginShape(); for (let p of top) vertex(p[0], p[1]); for (let i = bot.length - 1; i >= 0; i--) vertex(bot[i][0], bot[i][1]); endShape(CLOSE);
  stroke(...REDC); strokeWeight(3); polyline(top); polyline(bot);
  noStroke(); fill(...REDC); circle(x0 - 22, yc, 40); noteC('心臓', x0 - 22, yc + 44, REDC, 13);
  for (let k = 0; k < 2; k++) {
    let xs = X(SITE12[k]), col = k ? CYANC : AMBC;
    stroke(...col); strokeWeight(2); line(xs, yc - 44, xs, yc + 44);
    noteC((k ? '指先' : '上腕') + 'のセンサ（' + fmtN(SITE12[k], 2) + ' m）', xs - (k ? 50 : 0), yc - 52, col, 13);
  }
  note('脈波（壁のふくらみ）が ' + fmtN(c, 1) + ' m/s で右へ進む。ふくらみは見やすいように大きく描いてある', x0, yc + 72, DIMC, 13);
  // ---- 下：2 つのセンサの記録
  let gb = { x: 70, y: 470, w: 800, h: 190, x0: T0_12, x1: T1_12, y0: -0.5, y1: 1.15 };
  plotAxes(gb, '時間 [s]（R の頂点 = 0）', 'センサの記録（脈波の大きさ、最大 = 1）', ticks, [0, 0.5, 1]);
  let recs = [sensorRecord(SITE12[0], c), sensorRecord(SITE12[1], c)], ts = [], foots = recs.map(footTime);
  for (let i = 0; i < recs[0].length; i++) ts.push(T0_12 + i / FS12);
  drawCurve(gb, recs[0], AMBC, 2, ts); drawCurve(gb, recs[1], CYANC, 2, ts);
  for (let k = 0; k < 2; k++) { let col = k ? CYANC : AMBC, xf = gX(gb, foots[k]); stroke(...col); strokeWeight(1); line(xf, gb.y + 20, xf, gb.y + gb.h); noStroke(); fill(...col); circle(xf, gY(gb, 0), 8); }
  let yb = gb.y + gb.h - 12, xa = gX(gb, 0), xp = gX(gb, PEP12), xf2 = gX(gb, PEP12 + ptt);
  stroke(...VIOC); strokeWeight(2); line(xa, yb, xp, yb); line(xa, yb - 5, xa, yb + 5); line(xp, yb - 5, xp, yb + 5);
  stroke(...CYANC); line(xp, yb, xf2, yb); line(xf2, yb - 5, xf2, yb + 5);
  noteC('前駆出期', (xa + xp) / 2, yb - 10, VIOC, 12); noteC('伝播時間 ' + fmtN(ptt * 1000, 0) + ' ms', Math.max((xp + xf2) / 2, xp + 62), yb - 10, CYANC, 12);
  for (let g of [ga, gb]) { stroke(...DIMC); strokeWeight(1); line(gX(g, tNow12), g.y, gX(g, tNow12), g.y + g.h); }
  stroke(...GRNC); strokeWeight(1); line(gX(ga, 0), ga.y, gX(ga, 0), ga.y + ga.h); note('R', gX(ga, 0) + 6, ga.y + 16, GRNC, 13);
  // ---- 右：数値
  let px0 = 910, py = 150;
  panelBox(px0, py - 24, 340, 330);
  note('壁のかたさ E', px0 + 16, py + 2, DIMC, 13); note(fmtN(young12, 1) + ' MPa', px0 + 16, py + 28, INK, 22);
  note('壁の厚さ h ／ 内径 D', px0 + 176, py + 2, DIMC, 13); note(fmtN(wall12, 1) + ' ／ ' + fmtN(DIAM12, 1) + ' mm', px0 + 176, py + 28, INK, 22);
  note('式の速さ c = √(E·h / (ρ·D))', px0 + 16, py + 64, DIMC, 13); note(fmtN(c, 2) + ' m/s', px0 + 16, py + 94, REDC, 26);
  note('2 つのセンサから測った速さ', px0 + 16, py + 130, DIMC, 13);
  note(fmtN((SITE12[1] - SITE12[0]) * 100, 0) + ' cm ÷ ' + fmtN((foots[1] - foots[0]) * 1000, 1) + ' ms = ' + fmtN(measuredSpeed(c), 2) + ' m/s', px0 + 16, py + 158, CYANC, 18);
  note('指先までの脈波伝播時間（0.90 m ÷ c）', px0 + 16, py + 194, DIMC, 13); note(fmtN(ptt * 1000, 0) + ' ms', px0 + 16, py + 222, INK, 22);
  note('R 波から指先までの脈波到達時間', px0 + 16, py + 256, DIMC, 13); note(fmtN(PEP12 * 1000, 0) + ' + ' + fmtN(ptt * 1000, 0) + ' = ' + fmtN(pat * 1000, 0) + ' ms', px0 + 16, py + 284, INK, 22);
  // 速さとかたさのグラフ
  let gc = { x: 950, y: 520, w: 290, h: 140, x0: 0, x1: 3, y0: 0, y1: 20 };
  plotAxes(gc, 'E [MPa]', '速さ c [m/s]', [0, 1, 2, 3], [0, 10, 20]);
  drawFn(gc, (e) => mkSpeed(e, wall12, DIAM12), REDC, 2, 120);
  noStroke(); fill(...INK); circle(gX(gc, young12), gY(gc, c), 10);
  note('E が 4 倍で、速さは 2 倍（√ の形）', 950, 712, DIMC, 13);
  note('式は、うすくてよくのびる管と、ねばりのない液体を仮定した近似', 70, 724, DIMC, 13);
  note('立ち上がりの時刻は接線法で決めるので、どちらのセンサも同じだけ遅れて出る → 差をとれば消える', 70, 744, DIMC, 13);
  toyNote(); drawSelfTest();
}

function keyPressed() {
  if (key === LEFT_ARROW) young12 = clampv(+(young12 - 0.1).toFixed(1), 0.2, 3);
  if (key === RIGHT_ARROW) young12 = clampv(+(young12 + 0.1).toFixed(1), 0.2, 3);
  if (key === UP_ARROW) wall12 = clampv(+(wall12 + 0.1).toFixed(1), 0.2, 1);
  if (key === DOWN_ARROW) wall12 = clampv(+(wall12 - 0.1).toFixed(1), 0.2, 1);
  if (key === ' ') paused12 = !paused12;
  if (key === 's' || key === 'S') saveCanvas('pulse_wave_velocity', 'png');
  return false;
}

// やってみよう
// 1. → でかたさ E を 0.6 から 2.4 MPa（4 倍）にしよう。速さと伝播時間は、それぞれ何倍になった？
// 2. E を変えても変わらない時間はどれ？ R 波からの時間だけを見て「管のかたさ」を知ろうとすると、何がじゃまになる？
// 3. ↑ で壁を厚くすると速さはどうなる？ 式のどの文字が変わった？
// 4. ★ SITE12 の上腕のセンサを 0.35 から 0.60 m にすると、測った速さは変わる？ 時刻の差は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c0 = mkSpeed(0.6, 0.4, 4);
  check('式の値：E = 0.6 MPa、h/D = 0.1 で c = √(60000 / 1060) = 7.52 m/s（手計算）', near(c0, Math.sqrt(60000 / 1060), 1e-12) && near(c0, 7.52, 0.01));
  check('E を 4 倍にすると速さはちょうど 2 倍、壁の厚さを 2 倍にすると √2 倍', near(mkSpeed(2.4, 0.4, 4) / c0, 2, 1e-12) && near(mkSpeed(0.6, 0.8, 4) / c0, Math.SQRT2, 1e-12));
  let okM = true, worst = 0;
  for (let e of [0.3, 0.6, 1.2, 2.4]) { let c = mkSpeed(e, 0.4, 4), r = Math.abs(measuredSpeed(c) / c - 1); worst = Math.max(worst, r); if (!(r < 0.01)) okM = false; }
  check('2 つのセンサの時刻の差から測った速さ = 式の速さ（4 通りのかたさで、ずれ 1% 以内。最大 ' + (worst * 100).toFixed(2) + '%）', okM);
  let bias = [];
  for (let e of [0.3, 0.6, 2.4]) { let c = mkSpeed(e, 0.4, 4); bias.push(footTime(sensorRecord(SITE12[1], c)) - (PEP12 + SITE12[1] / c)); }
  check('接線法の立ち上がりの時刻は、本当の始まりよりいつも同じだけ遅い（' + fmtN(bias[0] * 1000, 1) + ' ms、ばらつき 1 ms 以内、30 ms 未満）', bias.every((b) => b > 0 && b < 0.03 && Math.abs(b - bias[0]) < 0.001));
  let pats = [0.3, 0.6, 1.2, 2.4].map((e) => PEP12 + SITE12[1] / mkSpeed(e, 0.4, 4));
  check('かたいほど脈波到達時間は短いが、前駆出期（80 ms）より短くはならない', pats.every((v, i) => (i === 0 || v < pats[i - 1]) && v > PEP12));
  check('脈波は形を変えずに進む：0.9 m 先では、ちょうど 0.9/c 秒おくれた同じ値', near(pulseAt(0.9, 0.3, c0), pulseAt(0, 0.3 - 0.9 / c0, c0), 1e-12) && pulseAt(0, 0.3 - 0.9 / c0, c0) > 0.1);
  check('R 波より前と、前駆出期のあいだは、心臓の出口でも脈波は 0', pulseAt(0, -0.05, c0) === 0 && pulseAt(0, PEP12 - 0.001, c0) === 0 && pulseAt(0, PEP12 + 0.05, c0) > 0.3);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function monitorBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 心電図を合成する道具（心臓ベクトルの模型）
// 心臓の電気を、正面から見た平面の 1 本の矢印 H(t) で表す。H は P・Q・R・S・T の「なめらかな山」の和。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h のときだけ。c = 山の中心の時刻、h = 半分の幅）
// 時刻 t は R 波の頂点を 0 とする秒。a = 大きさ [mV]、ax = 向き [度]（右向きが 0°、下向きが +90°）
const ECG_WAVES = [
  { name: 'P', c: -0.160, h: 0.045, a: 0.15, ax: 50 },
  { name: 'Q', c: -0.030, h: 0.014, a: 0.12, ax: -130 },
  { name: 'R', c: 0.000, h: 0.022, a: 1.10, ax: 60 },
  { name: 'S', c: 0.030, h: 0.016, a: 0.25, ax: -110 },
  { name: 'T', c: 0.260, h: 0.090, a: 0.32, ax: 45 },
];
const LEAD_NAMES = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
function hannBump(t, c, h) { let d = (t - c) / h; return d <= -1 || d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)); }
function heartVec(t, wv, turnDeg) {    // 時刻 t の心臓ベクトル [mV]。turnDeg で全体を回す（電気軸を変える）
  let hx = 0, hy = 0;
  for (let w of wv || ECG_WAVES) {
    let b = hannBump(t, w.c, w.h); if (b === 0) continue;
    let th = (w.ax + (turnDeg || 0)) * Math.PI / 180;
    hx += w.a * b * Math.cos(th); hy += w.a * b * Math.sin(th);
  }
  return [hx, hy];
}
// アイントホーフェンの三角形：右手 RA・左手 LA・左足 LL を正三角形の頂点に置く。
// 電極の電位は「心臓ベクトル · 電極の方向」に比例。誘導は電位の差なので、I + III = II は作り方から必ず成り立つ
const LIMB_K = 1 / Math.sqrt(3);         // 誘導ベクトルの長さを 1 にする係数
const LIMB_DIR = [[-Math.sqrt(3) / 2, -0.5], [Math.sqrt(3) / 2, -0.5], [0, 1]];   // RA, LA, LL の方向（y は下向きが正）
function limbPot(hx, hy) { return LIMB_DIR.map((u) => LIMB_K * (hx * u[0] + hy * u[1])); }   // [ΦRA, ΦLA, ΦLL]
function leadsOf(hx, hy) {             // → [I, II, III, aVR, aVL, aVF]（mV）
  let [ra, la, ll] = limbPot(hx, hy);
  return [la - ra, ll - ra, ll - la, ra - (la + ll) / 2, la - (ra + ll) / 2, ll - (ra + la) / 2];
}
function ecgBeat(t, li, wv, turnDeg) { let h = heartVec(t, wv, turnDeg); return leadsOf(h[0], h[1])[li === undefined ? 1 : li]; }   // 1 拍ぶん（t は R からの秒）
function ecgRecord(beatList, fs, dur, li, turnDeg) {   // 拍のリスト [{ t: R の時刻, wv: 波の組（省略可） }] → 長さ dur 秒の記録（mV、fs Hz）
  let n = Math.round(dur * fs), out = new Float64Array(n);
  for (let b of beatList) {
    let i0 = Math.max(0, Math.ceil((b.t - 0.45) * fs)), i1 = Math.min(n - 1, Math.floor((b.t + 0.75) * fs));
    for (let i = i0; i <= i1; i++) out[i] += ecgBeat(i / fs - b.t, li, b.wv, turnDeg);
  }
  return out;
}
function wavesWith(changes) {          // もとの波の組を写して、一部だけ変える：wavesWith({ P: { a: 0 }, T: { c: 0.3 } })
  return ECG_WAVES.map((w) => Object.assign({}, w, changes[w.name] || {}));
}
function beatTimes(rr, t0) { let out = [], t = t0 || 0; for (let v of rr) { out.push(t); t += v; } return out; }   // RR 間隔の列 → R の時刻の列
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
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
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
