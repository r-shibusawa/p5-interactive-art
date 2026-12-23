// ============================================
// 02 差動増幅 ─ 2 つの電極には、電源のハムが同じように乗り（同相 vcm）、心電図は差（vd）として現れる。
// 差動増幅器の出力は out = Ad·(v+ − v−) + (Ad / CMRR)·(v+ + v−)/2。CMRR（同相除去比）が大きいほど同相のハムは消える。
// ただし電極のインピーダンス Ze1・Ze2 がそろっていないと、入力インピーダンス Zin との分圧 Zin / (Zin + Ze) が左右でずれ、
// 同相が差に変わってしまう（ほぼ vcm·(Ze2 − Ze1) / Zin）。これは CMRR をいくら上げても消えない。心電図は模型、fs = 1000 Hz
// ↑↓ CMRR　← → 電極の不ぞろい ΔZe　Z 入力インピーダンス Zin　V 同相のハムの大きさ　1 / 2 ハム 50 / 60 Hz　S 画像を保存
// ============================================

const FS02 = 1000, DUR02 = 10, AD02 = 1000;    // ★ サンプリング周波数（Hz）、長さ（秒）、差の増幅率 Ad（1000 倍 = 60 dB）
const ZE02 = 10;                               // ★ 電極 1 のインピーダンス（kΩ。抵抗として扱う模型）
const DZ02 = [0, 1, 2, 5, 10, 20, 50, 100];    // ★ 電極 2 がどれだけ大きいか ΔZe（kΩ）
const ZIN02 = [1, 10, 100, 1000], VCM02 = [10, 100, 1000];   // 入力インピーダンス（MΩ）、同相のハムの振幅（mV）
let cmrr02 = 80, dzi02 = 0, zi02 = 1, vi02 = 1, humF02 = 50, tNow02 = 0, ecg02, v1s02, v2s02, ref02, err02;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  ecg02 = ecgWave(FS02 * DUR02, FS02, beatTimes(DUR02, 72, 0.03, 2));
  rebuild02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function divider(zeK, zinM) { return (zinM * 1000) / (zinM * 1000 + zeK); }   // 分圧 Zin / (Zin + Ze)
function diffAmp(v1, v2, p) {            // p = { ad, cmrrDb, ze1, ze2（kΩ）, zinM（MΩ） } → 出力（入力と同じ単位）
  let d1 = divider(p.ze1, p.zinM), d2 = divider(p.ze2, p.zinM), acm = p.ad / Math.pow(10, p.cmrrDb / 20), o = new Float64Array(v1.length);
  for (let i = 0; i < o.length; i++) { let vp = d1 * v1[i], vm = d2 * v2[i]; o[i] = p.ad * (vp - vm) + (acm * (vp + vm)) / 2; }
  return o;
}
function humCoef(p) { let d1 = divider(p.ze1, p.zinM), d2 = divider(p.ze2, p.zinM), c = Math.pow(10, p.cmrrDb / 20); return { imb: d1 - d2, amp: (d1 + d2) / (2 * c) }; }   // 同相 1 あたり、入力換算でどれだけ残るか：不ぞろいの分と、CMRR の分
function diffCoef(p) { let d1 = divider(p.ze1, p.zinM), d2 = divider(p.ze2, p.zinM), c = Math.pow(10, p.cmrrDb / 20); return (d1 + d2) / 2 + (d1 - d2) / (4 * c); }   // 差 1 あたりの出力（÷ Ad）
function effCmrrDb(p) { let h = humCoef(p); return 20 * Math.log10(Math.abs(diffCoef(p)) / Math.max(1e-300, Math.abs(h.imb + h.amp))); }   // 電極までふくめた全体の CMRR
function par02() { return { ad: AD02, cmrrDb: cmrr02, ze1: ZE02, ze2: ZE02 + DZ02[dzi02], zinM: ZIN02[zi02] }; }
function rebuild02() {
  let n = ecg02.length, vc = VCM02[vi02]; v1s02 = new Float64Array(n); v2s02 = new Float64Array(n);
  for (let i = 0; i < n; i++) { let cm = vc * Math.sin((2 * Math.PI * humF02 * i) / FS02); v1s02[i] = cm + ecg02[i] / 2; v2s02[i] = cm - ecg02[i] / 2; }
  let o = diffAmp(v1s02, v2s02, par02()); ref02 = new Float64Array(n); err02 = new Float64Array(n);
  for (let i = 0; i < n; i++) { ref02[i] = o[i] / AD02; err02[i] = 1000 * (ref02[i] - ecg02[i]); }   // 入力換算（mV）と、心電図との差（µV）
}

function draw() {
  screenBg();
  let p = par02(), vc = VCM02[vi02], h = humCoef(p);
  hudTitle('差動増幅：同相のハムを消して、差の心電図だけを増幅する', '↑↓ CMRR = ' + cmrr02 + ' dB　← → 電極の不ぞろい ΔZe = ' + DZ02[dzi02] + ' kΩ　Z 入力インピーダンス Zin = ' + ZIN02[zi02] + ' MΩ　V 同相のハム = ' + vc + ' mV　1 / 2 ハム ' + humF02 + ' Hz　S 画像を保存');
  tNow02 = (tNow02 + deltaTime / 1000) % (DUR02 - 3);
  let i0 = Math.floor(tNow02 * FS02), nW = 3 * FS02, t0 = i0 / FS02, tk = [Math.ceil(t0), Math.ceil(t0) + 1, Math.ceil(t0) + 2];
  let gA = { x: 70, y: 125, w: 640, h: 140, x0: t0, x1: t0 + 0.3, y0: -1.25 * vc, y1: 1.25 * vc };
  plotAxes(gA, '時間（秒）※ ここだけ 0.3 秒ぶんを拡大', '2 つの電極の電位 v1（こはく色）・v2（水色）（mV）：ほとんど同相のハム', [t0, t0 + 0.1, t0 + 0.2, t0 + 0.3].map((v) => +v.toFixed(3)), [-vc, 0, vc]);
  drawTrace(gA, v1s02, AMBER, 2.5, i0, 300, FS02, t0); drawTrace(gA, v2s02, CYAN, 1.2, i0, 300, FS02, t0);
  let gB = { x: 70, y: 330, w: 640, h: 150, x0: t0, x1: t0 + 3, y0: -0.7, y1: 1.4 };
  plotAxes(gB, '時間（秒）', '増幅器の出力 ÷ Ad（入力換算、mV）　うすい線 = もとの心電図（模型）', tk, [-0.5, 0, 0.5, 1]);
  drawTrace(gB, ecg02, DIMC, 1, i0, nW, FS02, t0); drawTrace(gB, ref02, GREEN, 1.5, i0, nW, FS02, t0);
  let em = 1; for (let i = i0; i < i0 + nW; i++) em = Math.max(em, Math.abs(err02[i]));
  let top = Math.pow(10, Math.ceil(Math.log10(em))); if (top / 2 >= em) top /= 2;
  let gC = { x: 70, y: 545, w: 640, h: 130, x0: t0, x1: t0 + 3, y0: -top, y1: top };
  plotAxes(gC, '時間（秒）', '出力 ÷ Ad − 心電図（µV）= 残ったハム（たての目もりは自動）', tk, [-top, 0, top]);
  drawTrace(gC, err02, ROSE, 1.2, i0, nW, FS02, t0);
  // ---- 右上：回路
  let bx = 790, by = 125; panelBox(bx, by, 430, 200); note('2 つの電極 → 差動増幅器（模型）', bx, by - 8, INK, 13);
  for (let k = 0; k < 2; k++) {
    let y = by + 60 + k * 80, col = k ? CYAN : AMBER, sg = k ? -1 : 1;
    stroke(...col); strokeWeight(1.5); line(bx + 34, y, bx + 90, y); line(bx + 170, y, bx + 300, y);
    stroke(...INK); line(bx + 230, y, bx + 230, y + sg * 40); fill(...PANEL); rect(bx + 90, y - 9, 80, 18); rect(bx + 222, y + (k ? -30 : 8), 16, 22);
    note('v' + (k + 1), bx + 12, y + 5, col, 14); note('Ze' + (k + 1) + ' = ' + (k ? ZE02 + DZ02[dzi02] : ZE02) + ' kΩ', bx + 84, y - 16, INK, 12); note(k ? '−' : '+', bx + 306, y + 5, INK, 14); note('Zin', bx + 244, y + (k ? -14 : 24), DIMC, 12);
  }
  stroke(...INK); strokeWeight(1.5); noFill(); line(bx + 230, by + 100, bx + 196, by + 100); line(bx + 196, by + 90, bx + 196, by + 110); line(bx + 191, by + 94, bx + 191, by + 106); line(bx + 186, by + 97, bx + 186, by + 103);
  triangle(bx + 300, by + 40, bx + 300, by + 160, bx + 380, by + 100); line(bx + 380, by + 100, bx + 415, by + 100);
  note('Ad', bx + 322, by + 105, GREEN, 14); note('out', bx + 392, by + 92, GREEN, 12);
  // ---- 右下：ハムの残り方（入力換算）
  let u1 = Math.abs(h.amp) * vc * 1000, u2 = Math.abs(h.imb) * vc * 1000, tot = Math.abs(h.amp + h.imb) * vc * 1000;
  let gy = 372; note('残るハムの振幅（入力換算、µV）　※ 心電図の R 波は約 1000 µV', bx, gy, INK, 13);
  let bar = (y, v, col, s) => { let w = clampv((Math.log10(Math.max(v, 0.01)) + 2) / 7, 0, 1) * 300; noStroke(); fill(...LINEC); rect(bx, y, 300, 16); fill(...col); rect(bx, y, w, 16); note(s + ' ' + (v < 0.01 ? '0' : v >= 100 ? fmtN(v, 0) : fmtN(v, 2)) + ' µV', bx + 310 - 310, y + 34, col, 13); };
  bar(gy + 14, u1, AMBER, '増幅器の CMRR の分：vcm / CMRR ≈'); bar(gy + 72, u2, ROSE, '電極の不ぞろいの分：vcm·|Zin/(Zin+Ze1) − Zin/(Zin+Ze2)| =');
  note('（棒は対数：0.01 µV 〜 100000 µV）', bx, gy + 136, DIMC, 12);
  note('合計のハム = ' + (tot >= 100 ? fmtN(tot, 0) : fmtN(tot, 2)) + ' µV', bx, gy + 172, INK, 15);
  note('電極までふくめた全体の CMRR = ' + fmtN(effCmrrDb(p), 1) + ' dB（増幅器だけなら ' + cmrr02 + ' dB）', bx, gy + 198, INK, 14);
  note('心電図に対する SNR = ' + fmtN(snrDb(ecg02, ref02), 1) + ' dB', bx, gy + 224, GREEN, 14);
  note('不ぞろいの分 ≈ vcm·ΔZe / Zin = ' + fmtN((vc * 1000 * DZ02[dzi02]) / (ZIN02[zi02] * 1000), 2) + ' µV（Ze が Zin よりずっと小さいとき）', bx, gy + 256, DIMC, 13);
  note('→ 電極をていねいに付けてそろえる、Zin を大きくする、同相そのものを減らす', bx, gy + 278, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) cmrr02 = Math.min(120, cmrr02 + 10);
  if (key === DOWN_ARROW) cmrr02 = Math.max(20, cmrr02 - 10);
  if (key === RIGHT_ARROW) dzi02 = Math.min(DZ02.length - 1, dzi02 + 1);
  if (key === LEFT_ARROW) dzi02 = Math.max(0, dzi02 - 1);
  if (key === 'z' || key === 'Z') zi02 = (zi02 + 1) % ZIN02.length;
  if (key === 'v' || key === 'V') vi02 = (vi02 + 1) % VCM02.length;
  if (key === '1') humF02 = 50;
  if (key === '2') humF02 = 60;
  if (key === 's' || key === 'S') saveCanvas('differential_amplifier', 'png');
  rebuild02();
  return false;
}

// やってみよう
// 1. ↓ で CMRR を 40 dB まで下げよう。出力のハムは何 µV になる？ CMRR が 20 dB 上がるごとに何分の 1 になる？
// 2. CMRR を 120 dB にしてから → で ΔZe を 50 kΩ にしよう。ハムは消える？ 全体の CMRR は何 dB？
// 3. そのまま Z で Zin を 1000 MΩ にすると？（増幅器の入力インピーダンスが大きいと、何がうれしいのか）
// 4. ★ ZE02 を 100（乾いた電極）にして、ΔZe が同じ 10 % だけずれたらどうなるか考えてから確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 1000, one = new Float64Array(n).fill(1), neg = new Float64Array(n).fill(-1);
  let p0 = { ad: 1000, cmrrDb: 80, ze1: 0, ze2: 0, zinM: 10 };
  let oc = diffAmp(one, one, p0), od = diffAmp(one.map((v) => v / 2), neg.map((v) => v / 2), p0);
  check('完全にそろっているとき、同相の増幅率 = Ad / CMRR（1000 / 10^(80/20) = 0.1、1e-12 以内）', near(oc[0], 0.1, 1e-12) && near(oc[n - 1], 1000 / Math.pow(10, 4), 1e-12));
  check('差だけを入れたときの増幅率 = Ad（1e-9 以内）', near(od[0], 1000, 1e-9));
  let pb = { ad: 1000, cmrrDb: 80, ze1: 10, ze2: 10, zinM: 10 }, hb = humCoef(pb);
  check('電極が同じ（10 kΩ と 10 kΩ）なら、不ぞろいの分は 0 で、全体の CMRR は増幅器の 80 dB のまま（± 0.01 dB）', hb.imb === 0 && near(effCmrrDb(pb), 80, 0.01));
  let pi2 = { ad: 1000, cmrrDb: 200, ze1: 10, ze2: 20, zinM: 10 }, hi = humCoef(pi2), approx = 10 / 10000;
  check('不ぞろい 10 kΩ・Zin = 10 MΩ：同相の ' + fmtN(100 * hi.imb, 4) + ' % が差に変わる ≈ ΔZe / Zin = 0.1 %（相対 1 % 以内）', near(hi.imb / approx, 1, 0.01) && hi.imb > 0);
  let e1 = effCmrrDb({ ad: 1000, cmrrDb: 120, ze1: 10, ze2: 12, zinM: 10 }), e2 = effCmrrDb({ ad: 1000, cmrrDb: 120, ze1: 10, ze2: 60, zinM: 10 }), e3 = effCmrrDb({ ad: 1000, cmrrDb: 120, ze1: 10, ze2: 60, zinM: 1000 });
  check('増幅器が 120 dB でも、不ぞろいが大きいほど全体の CMRR は下がり（' + fmtN(e1, 0) + ' → ' + fmtN(e2, 0) + ' dB）、Zin を 100 倍にすると約 40 dB もどる（' + fmtN(e3, 0) + ' dB）', e1 < 120 && e2 < e1 - 20 && near(e3 - e2, 40, 1));
  let pm = { ad: 1000, cmrrDb: 60, ze1: 10, ze2: 30, zinM: 10 }, cm = new Float64Array(n), s = 0;
  for (let i = 0; i < n; i++) cm[i] = 100 * Math.sin((2 * Math.PI * 50 * i) / 1000);
  let om = diffAmp(cm, cm, pm); for (let i = 0; i < n; i++) s += (om[i] / 1000) * Math.sin((2 * Math.PI * 50 * i) / 1000);
  let hm = humCoef(pm), meas = (2 * s) / n;
  check('100 mV のハムだけを入れて出力から測った振幅（' + fmtN(1000 * meas, 1) + ' µV）= 式（不ぞろいの分 + CMRR の分）× 100 mV（1e-9 以内）', near(meas, 100 * (hm.imb + hm.amp), 1e-9) && meas > 0.1);
  let ec = ecgWave(3000, 1000, beatTimes(3, 72, 0, 1)), a = new Float64Array(3000), b = new Float64Array(3000);
  for (let i = 0; i < 3000; i++) { let c = 100 * Math.sin((2 * Math.PI * 50 * i) / 1000); a[i] = c + ec[i] / 2; b[i] = c - ec[i] / 2; }
  let good = diffAmp(a, b, { ad: 1000, cmrrDb: 100, ze1: 10, ze2: 10, zinM: 100 }).map((v) => v / 1000), bad = diffAmp(a, b, { ad: 1000, cmrrDb: 40, ze1: 10, ze2: 10, zinM: 100 }).map((v) => v / 1000);
  let sg = snrDb(ec, good), sb = snrDb(ec, bad);
  check('心電図 + ハム 100 mV：CMRR 100 dB なら SNR ' + fmtN(sg, 1) + ' dB、40 dB なら ' + fmtN(sb, 1) + ' dB（差は 60 dB ± 1）', near(sg - sb, 60, 1) && sg > 40);
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 合成の心電図（模型）：1 拍 = P・Q・R・S・T の 5 つの山（ガウス関数）の和。高さは mV、時刻は R 波の頂点から（秒）
const ECG_BUMPS = [[0.15, -0.20, 0.025], [-0.10, -0.040, 0.010], [1.00, 0, 0.011], [-0.20, 0.035, 0.012], [0.30, 0.25, 0.045]];   // [高さ, 中心, 幅 σ]
function ecgBeat(dt) { let v = 0; for (let [a, c, s] of ECG_BUMPS) { let u = (dt - c) / s; if (u > -6 && u < 6) v += a * Math.exp(-0.5 * u * u); } return v; }
function beatTimes(dur, bpm, jitter, seed) {   // R 波の時刻の列（秒）。jitter = 間隔のゆらぎ（割合）。最初の拍は 0.5 秒
  let out = [], t = 0.5; rngPush(seed || 1);
  while (t < dur - 0.45) { out.push(t); t += (60 / bpm) * (1 + (jitter || 0) * clampv(randn(), -2.5, 2.5)); }
  rngPop(); return out;
}
function ecgAt(t, beats) { let v = 0; for (let tb of beats) if (t - tb > -0.4 && t - tb < 0.6) v += ecgBeat(t - tb); return v; }   // 好きな時刻 t の値（mV）
function ecgWave(n, fs, beats) {       // サンプリング周波数 fs で n 点（mV）
  let o = new Float64Array(n);
  for (let tb of beats) { let a = Math.max(0, Math.ceil((tb - 0.4) * fs)), b = Math.min(n - 1, Math.floor((tb + 0.6) * fs)); for (let i = a; i <= b; i++) o[i] += ecgBeat(i / fs - tb); }
  return o;
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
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
