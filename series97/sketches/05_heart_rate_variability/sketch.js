// ============================================
// 05 心拍のゆらぎ ─ 心臓は時計のように正確には打たない。R 波から次の R 波までの時間（RR 間隔）は、呼吸などで 1 拍ごとに少し変わる。
// RR 間隔の列から、ゆらぎの大きさを数にする：SDNN = 標準偏差（全体のゆらぎ）、RMSSD = となり合う差の 2 乗平均の平方根（速いゆらぎ）。
// ポアンカレ・プロット = 横に RR[n]、縦に RR[n+1] を打った図。斜めの線に直角な向きの広がりが SD1、線にそった広がりが SD2。
// RR 間隔は模型で作る：平均 + 呼吸のゆらぎ（0.25 Hz）+ 遅いゆらぎ（0.1 Hz）+ ゆっくりした変化 + 種つきの雑音。本物の記録ではない
// ← → 呼吸によるゆらぎの大きさ　N 種を変える　スペース 止める／動かす　0 もとに戻す　S 画像を保存
// ============================================

const NBEAT5 = 300;                      // ★ 拍の数
const MEAN5 = 0.85;                      // ★ 平均の RR 間隔 [s]（0.85 s ≒ 71 拍/分）
const FRESP5 = 0.25;                     // ★ 呼吸の速さ [Hz]（0.25 Hz = 1 分に 15 回）
let resp5 = 0.04, seed5 = 5, paused5 = false, cur5 = 0;   // resp5 = 呼吸によるゆらぎの大きさ [s]
let rrMs5 = [], stat5 = null, ecg5 = null;
const FS5 = 250;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeRrMs5(resp, seed) {         // RR 間隔の列 [ms]
  return makeRR(NBEAT5, { mean: MEAN5, resp: resp, fResp: FRESP5, lf: 0.025, fLf: 0.1, drift: 0.02, sd: 0.008 }, seed).map((v) => v * 1000);
}
function hrvStats(rr) {                  // RR 間隔の列 [ms] → ゆらぎの指標 [ms]
  let xs = rr.slice(0, -1), ys = rr.slice(1);
  let u = xs.map((x, i) => (ys[i] - x) / Math.SQRT2), v = xs.map((x, i) => (ys[i] + x) / Math.SQRT2);   // 点の集まりを 45° 回す
  return { mean: meanOf(rr), sdnn: sdOf(rr), rmssd: rmssdOf(rr), sd1: sdOf(u), sd2: sdOf(v) };
}
function rebuild5() {
  rrMs5 = makeRrMs5(resp5, seed5); stat5 = hrvStats(rrMs5);
  ecg5 = ecgRecord(beatTimes(rrMs5.slice(0, 10).map((v) => v / 1000), 0.5).map((t) => ({ t })), FS5, 7, 1);
}

function draw() {
  monitorBg();
  hudTitle('心拍のゆらぎ：RR 間隔の列を、数と図にする', '← → 呼吸によるゆらぎの大きさ（今 ±' + fmtN(resp5 * 1000, 0) + ' ms）　N 種を変える　スペース 止める／動かす　0 もとに戻す　S 画像を保存');
  if (!paused5) cur5 = (cur5 + Math.min(deltaTime, 50) / 1000 * 5) % (NBEAT5 - 1);
  let k = Math.floor(cur5), s = stat5, lo = 600, hi = 1100;
  // ---- 左上：RR 間隔の列
  let g1 = { x: 70, y: 130, w: 640, h: 170, x0: 0, x1: NBEAT5, y0: lo, y1: hi };
  plotAxes(g1, '拍の番号 n', 'RR 間隔 [ms]', [0, 50, 100, 150, 200, 250, 300], [600, 700, 800, 900, 1000, 1100]);
  stroke(...DIMC); strokeWeight(1); line(g1.x, gY(g1, s.mean), g1.x + g1.w, gY(g1, s.mean));
  noStroke(); fill(REDC[0], REDC[1], REDC[2], 40); rect(g1.x, gY(g1, s.mean + s.sdnn), g1.w, gY(g1, s.mean - s.sdnn) - gY(g1, s.mean + s.sdnn));
  drawCurve(g1, rrMs5, CYANC, 1.5);
  noStroke(); fill(...AMBC); circle(gX(g1, k), gY(g1, rrMs5[k]), 8);
  note('赤い帯 = 平均 ± SDNN', g1.x + g1.w - 138, g1.y + 18, REDC, 12);
  // ---- 左中：となり合う差
  let g2 = { x: 70, y: 372, w: 640, h: 130, x0: 0, x1: NBEAT5, y0: -150, y1: 150 };
  plotAxes(g2, '拍の番号 n', 'となりとの差 RR[n+1] − RR[n] [ms]', [0, 50, 100, 150, 200, 250, 300], [-100, 0, 100]);
  let df = []; for (let i = 0; i + 1 < rrMs5.length; i++) df.push(rrMs5[i + 1] - rrMs5[i]);
  noStroke(); fill(GRNC[0], GRNC[1], GRNC[2], 40); rect(g2.x, gY(g2, s.rmssd), g2.w, gY(g2, -s.rmssd) - gY(g2, s.rmssd));
  drawCurve(g2, df, GRNC, 1.2);
  note('緑の帯 = ± RMSSD', g2.x + g2.w - 124, g2.y + 18, GRNC, 12);
  // ---- 左下：最初の 7 秒の心電図（合成）と RR 間隔
  let g3 = { x: 70, y: 580, w: 640, h: 110, x0: 0, x1: 7, y0: -0.5, y1: 1.4 };
  plotAxes(g3, '時間 [s]', '最初の 7 秒の心電図（合成、II 誘導）[mV] と RR 間隔 [ms]', [0, 1, 2, 3, 4, 5, 6, 7], [0, 1]);
  drawFn(g3, (t) => ecg5[Math.min(ecg5.length - 1, Math.round(t * FS5))], GRNC, 1.5, 640);
  let bt = beatTimes(rrMs5.slice(0, 9).map((v) => v / 1000), 0.5);
  for (let i = 0; i + 1 < bt.length && bt[i + 1] < 7; i++) {
    let xa = gX(g3, bt[i]), xb = gX(g3, bt[i + 1]), yy = g3.y + 16;
    stroke(...AMBC); strokeWeight(1); line(xa + 3, yy, xb - 3, yy); line(xa + 3, yy - 4, xa + 3, yy + 4); line(xb - 3, yy - 4, xb - 3, yy + 4);
    noteC(fmtN(rrMs5[i], 0), (xa + xb) / 2, yy + 16, AMBC, 12);
  }
  // ---- 右：ポアンカレ・プロット
  let g4 = { x: 800, y: 130, w: 400, h: 400, x0: lo, x1: hi, y0: lo, y1: hi };
  plotAxes(g4, 'RR[n] [ms]', 'ポアンカレ・プロット：縦は RR[n+1] [ms]', [600, 700, 800, 900, 1000, 1100], [600, 700, 800, 900, 1000, 1100]);
  stroke(...LINEC); strokeWeight(1); line(gX(g4, lo), gY(g4, lo), gX(g4, hi), gY(g4, hi));
  noStroke(); fill(CYANC[0], CYANC[1], CYANC[2], 150);
  for (let i = 0; i + 1 < rrMs5.length; i++) circle(gX(g4, rrMs5[i]), gY(g4, rrMs5[i + 1]), 5);
  // 広がりを表すだ円（半径 SD1 と SD2）。画面では 45° かたむく
  let sc = g4.w / (hi - lo), cx = gX(g4, s.mean), cy = gY(g4, s.mean);
  push(); translate(cx, cy); rotate(-Math.PI / 4); noFill(); stroke(...AMBC); strokeWeight(2); ellipse(0, 0, 2 * s.sd2 * sc, 2 * s.sd1 * sc);
  stroke(...REDC); line(0, 0, s.sd2 * sc, 0); stroke(...GRNC); line(0, 0, 0, -s.sd1 * sc); pop();
  noStroke(); fill(...AMBC); circle(gX(g4, rrMs5[k]), gY(g4, rrMs5[k + 1]), 9);
  note('緑 = SD1（速いゆらぎ）', g4.x + 12, g4.y + 22, GRNC, 12); note('赤 = SD2（遅いゆらぎもふくむ）', g4.x + 12, g4.y + 40, REDC, 12);
  // ---- 右下：数値
  let x0 = 800, y0 = 606;
  note('平均の RR 間隔 = ' + fmtN(s.mean, 0) + ' ms（心拍数 ' + fmtN(60000 / s.mean, 1) + ' 拍/分）', x0, y0, INK, 15);
  note('SDNN = ' + fmtN(s.sdnn, 1) + ' ms', x0, y0 + 30, REDC, 17); note('RMSSD = ' + fmtN(s.rmssd, 1) + ' ms', x0 + 210, y0 + 30, GRNC, 17);
  note('SD1 = ' + fmtN(s.sd1, 1) + ' ms', x0, y0 + 60, GRNC, 15); note('SD2 = ' + fmtN(s.sd2, 1) + ' ms', x0 + 210, y0 + 60, REDC, 15);
  note('RMSSD / √2 = ' + fmtN(s.rmssd / Math.SQRT2, 1) + ' ms（SD1 とほぼ同じ）', x0, y0 + 88, DIMC, 13);
  note('呼吸のゆらぎは 1 拍ごとの速い変化なので、RMSSD と SD1 に強く出る', x0, y0 + 112, DIMC, 13);
  note('黄色の点 = 今見ている拍 n = ' + k, x0, y0 + 136, AMBC, 13);
  toyNote(); drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) { resp5 = Math.max(0, +(resp5 - 0.01).toFixed(2)); rebuild5(); }
  if (key === RIGHT_ARROW) { resp5 = Math.min(0.1, +(resp5 + 0.01).toFixed(2)); rebuild5(); }
  if (key === 'n' || key === 'N') { seed5++; rebuild5(); }
  if (key === '0') { resp5 = 0.04; seed5 = 5; rebuild5(); }
  if (key === ' ') paused5 = !paused5;
  if (key === 's' || key === 'S') saveCanvas('heart_rate_variability', 'png');
  return false;
}

// やってみよう
// 1. ← で呼吸のゆらぎを 0 にしよう。SDNN と RMSSD のどちらが大きく減る？ ポアンカレ・プロットの形は？
// 2. → でゆらぎを ±100 ms にしよう。点の集まりは、斜めの線に対してどちら向きに広がる？
// 3. 紙で計算：RR = 800, 900, 800, 900 ms のとき、RMSSD と SDNN はいくつ？（自己テストに答えがある）
// 4. ★ FRESP5 を 0.25 から 0.1（ゆっくりした呼吸）にすると、RMSSD はどうなる？ 同じ大きさのゆらぎでも、なぜ変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = hrvStats([850, 850, 850, 850, 850, 850]);
  check('RR 間隔が全部同じ（850 ms）なら SDNN = RMSSD = SD1 = SD2 = 0', c.sdnn === 0 && c.rmssd === 0 && c.sd1 === 0 && c.sd2 === 0 && c.mean === 850);
  let a = hrvStats([800, 900, 800, 900]);
  check('800, 900, 800, 900 ms：RMSSD = 100 ms、SDNN = √(10000/3) = 57.735 ms（手計算）', near(a.rmssd, 100, 1e-9) && near(a.sdnn, Math.sqrt(10000 / 3), 1e-9));
  let rr = makeRrMs5(0.04, 5), s = hrvStats(rr), df = []; for (let i = 0; i + 1 < rr.length; i++) df.push(rr[i + 1] - rr[i]);
  check('SD1 = （となり合う差の標準偏差）/ √2 は正確に成り立つ（差 < 1e-9 ms）', near(s.sd1, sdOf(df) / Math.SQRT2, 1e-9) && s.sd1 > 5);
  check('SD1 ≈ RMSSD / √2（差の平均がほぼ 0 なので、2% 以内で一致）', Math.abs(s.sd1 - s.rmssd / Math.SQRT2) < 0.02 * s.sd1);
  let va = sdOf(rr.slice(0, -1)) ** 2 + sdOf(rr.slice(1)) ** 2;
  check('回しても広がりの合計は同じ：SD1² + SD2² = RR[n] の分散 + RR[n+1] の分散（相対誤差 < 1e-9）、ほぼ 2·SDNN²（3% 以内）', Math.abs(s.sd1 ** 2 + s.sd2 ** 2 - va) < 1e-9 * va && Math.abs(va - 2 * s.sdnn ** 2) < 0.03 * va);
  let r0 = hrvStats(makeRrMs5(0, 5)), r8 = hrvStats(makeRrMs5(0.08, 5));
  check('呼吸のゆらぎを 0 → 40 → 80 ms と大きくすると、RMSSD も SDNN も大きくなる（RMSSD ' + fmtN(r0.rmssd, 0) + ' → ' + fmtN(s.rmssd, 0) + ' → ' + fmtN(r8.rmssd, 0) + ' ms）', r0.rmssd < s.rmssd && s.rmssd < r8.rmssd && r0.sdnn < s.sdnn && s.sdnn < r8.sdnn && r8.rmssd > 2 * r0.rmssd);
  check('RR 間隔の模型は種つき：同じ種なら同じ列（ハッシュが一致）、ちがう種ならちがう。平均は 850 ms の 2% 以内', valHash(rr) === valHash(makeRrMs5(0.04, 5)) && valHash(rr) !== valHash(makeRrMs5(0.04, 6)) && rr.length === NBEAT5 && Math.abs(s.mean - 850) < 17);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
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
// ---- RR 間隔（拍と拍の間の時間）を作る模型：平均 + 呼吸のゆらぎ + 遅いゆらぎ + ゆっくりした変化 + 種つきの雑音
// p = { mean [s], resp（呼吸のゆらぎの大きさ [s]）, fResp [Hz], lf（約 0.1 Hz のゆらぎ [s]）, fLf [Hz], drift [s], sd（雑音 [s]） }
function makeRR(n, p, seed) {
  rngPush(seed); let out = [], t = 0, ph = 2 * Math.PI * rnd();
  for (let i = 0; i < n; i++) {
    let v = p.mean + (p.resp || 0) * Math.sin(2 * Math.PI * (p.fResp || 0.25) * t) + (p.lf || 0) * Math.sin(2 * Math.PI * (p.fLf || 0.1) * t + ph)
      + (p.drift || 0) * Math.sin(2 * Math.PI * t / 300) + (p.sd || 0) * randn();
    v = clampv(v, 0.3, 2.5); out.push(v); t += v;
  }
  rngPop(); return out;
}
function sdOf(a) { if (a.length < 2) return 0; let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return Math.sqrt(s / (a.length - 1)); }   // 標準偏差（n − 1 で割る）
function rmssdOf(a) { if (a.length < 2) return 0; let s = 0; for (let i = 1; i < a.length; i++) s += (a[i] - a[i - 1]) ** 2; return Math.sqrt(s / (a.length - 1)); }   // となり合う差の 2 乗平均の平方根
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
