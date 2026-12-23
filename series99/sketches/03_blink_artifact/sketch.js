// ============================================
// 03 まばたきの混入 ─ 眼球は小さな電池（角膜がプラス）。まばたきでまぶたが動くと、眼の近くの電極に 100 µV をこえる
// 大きな山が出る（眼電図 EOG）。脳波（数十 µV）より 1 桁大きく、額の電極 Fp1 に強く、後ろへ行くほど弱く混ざる。
// 眼のすぐ上に EOG 用の電極を 1 つ置いておけば、「脳波の電極 = 脳波 + b × EOG」の b を回帰（最小二乗法）で求めて引き算できる。
// 左：引く前（うすい線）と引いたあと（こい線）。右：EOG と Fp1 の散布図と、回帰の直線（傾き b）
// スペース 引き算の入／切　↑↓ まばたきの大きさ　N 新しい種　P 止める　R 最初から
// ============================================

const CH3 = ['Fp1', 'Cz', 'O1'];          // 脳波の電極（前 → 後ろ）
const MIX3 = [0.4, 0.1, 0.02];            // ★ まばたきが混ざる割合 b（EOG の電極を 1 として）
const EEG_UV3 = [14, 16, 22];             // ★ 脳波そのものの大きさ [µV]（RMS）
const EOG_NOISE3 = 1;                     // ★ EOG の電極のノイズ [µV]
const NBUF3 = 3000;                       // 画面と回帰に使う長さ（3000 点 = 12 秒）
let blinkUv3 = 300, correct3 = true, running3 = true, seed3 = 1, acc3 = 0;
let rec3 = null, eogBuf3 = null, rawBuf3 = [], coef3 = [0, 0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 合成の記録：まばたき（すばやく閉じて、ゆっくり開く山）と、3 つの電極の脳波
function recNew(blinkUv) {
  let gens = []; for (let c = 0; c < 3; c++) gens.push([bandRhythm(2), bandRhythm(3), pinkNew()]);
  return { gens, blinkUv, t: 0, next: 0.8 + 1.5 * rnd(), amp: 1 };
}
function blinkShape(dt) { let tau = dt < 0 ? 0.05 : 0.11; return Math.exp(-(dt / tau) * (dt / tau)); }   // 山の形（中心からの時間 dt [秒]）
function recStep(r) {                    // 1 点進める → { eog, raw[3], brain[3], blink }
  let dt = r.t - r.next, bl = Math.abs(dt) < 0.6 ? r.blinkUv * r.amp * blinkShape(dt) : 0;
  if (dt > 0.6) { r.next = r.t + 1.4 + 3 * rnd(); r.amp = 0.8 + 0.4 * rnd(); }   // 次のまばたき（1.4〜4.4 秒後、大きさは 0.8〜1.2 倍）
  let brain = [], raw = [];
  for (let c = 0; c < 3; c++) {
    let g = r.gens[c], k = EEG_UV3[c] / Math.sqrt(0.5 * 0.5 + 0.25 * 0.25 + 0.83 * 0.83);
    let v = k * ((c === 2 ? 0.83 : 0.5) * rhythmStep(g[0]) + 0.25 * rhythmStep(g[1]) + (c === 2 ? 0.5 : 0.83) * pinkStep(g[2]));
    brain.push(v); raw.push(v + MIX3[c] * bl);
  }
  r.t += 1 / FS;
  return { eog: bl + EOG_NOISE3 * randn(), raw, brain, blink: bl };
}
function regressOut(eog, x) {            // x ≈ a + b·eog の b を最小二乗法で：b = Σ(eog − 平均)(x − 平均) / Σ(eog − 平均)²
  let me = meanOf(eog), mx = meanOf(x), sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += (eog[i] - me) * (x[i] - mx); sxx += (eog[i] - me) * (eog[i] - me); }
  let b = sxx > 0 ? sxy / sxx : 0, clean = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) clean[i] = x[i] - b * eog[i];   // まばたきのないとき EOG は 0 のまわり → そこはほとんど変えない
  return { b, clean };
}
function resetAll() {
  seedRng(300 + seed3); rec3 = recNew(blinkUv3);
  eogBuf3 = new Float64Array(NBUF3); rawBuf3 = [new Float64Array(NBUF3), new Float64Array(NBUF3), new Float64Array(NBUF3)];
  for (let n = 0; n < NBUF3; n++) pushSample();
}
function pushSample() {
  rec3.blinkUv = blinkUv3; let s = recStep(rec3);
  eogBuf3.copyWithin(0, 1); eogBuf3[NBUF3 - 1] = s.eog;
  for (let c = 0; c < 3; c++) { rawBuf3[c].copyWithin(0, 1); rawBuf3[c][NBUF3 - 1] = s.raw[c]; }
}

function draw() {
  nightBg();
  hudTitle('まばたきの混入：眼の電極を使って、回帰で引き算する', 'スペース 引き算の入／切（今：' + (correct3 ? '入' : '切') + '）　↑↓ まばたきの大きさ（' + blinkUv3 + ' µV）　N 新しい種　P 止める　R 最初から');
  if (running3) { acc3 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc3 >= 1) { pushSample(); acc3 -= 1; } }
  let fits = rawBuf3.map((x) => regressOut(eogBuf3, x)); coef3 = fits.map((f) => f.b);
  // ---- 左：波形（12 秒）
  let x0 = 110, w = Math.min(720, width - 520), uvpp = 3.2, ys = [170, 330, 460, 590];
  noStroke(); fill(...ORANGE); textSize(15); textAlign(RIGHT, CENTER); text('EOG', x0 - 14, ys[0] - 8);
  fill(...DIMC); textSize(11); text('（眼の上）', x0 - 10, ys[0] + 10);
  stroke(...LINEC); strokeWeight(1); line(x0, ys[0], x0 + w, ys[0]);
  traceRow(eogBuf3, x0, ys[0], w, uvpp * 1.6, ORANGE, 1.5);
  for (let c = 0; c < 3; c++) {
    let y = ys[c + 1];
    noStroke(); fill(...INK); textSize(15); textAlign(RIGHT, CENTER); text(CH3[c], x0 - 14, y - 8);
    fill(...DIMC); textSize(11); text('b = ' + fmtN(coef3[c], 3), x0 - 10, y + 10);
    stroke(...LINEC); strokeWeight(1); line(x0, y, x0 + w, y);
    traceRow(rawBuf3[c], x0, y, w, uvpp, correct3 ? [96, 92, 140] : LAV, 1.3);
    if (correct3) traceRow(fits[c].clean, x0, y, w, uvpp, LAV, 1.4);
  }
  scaleBar(x0 + 10, ys[3] + 110, 100, uvpp, 1, w / 12);
  note('EOG の行だけ、たてを 1.6 倍に縮めて描いています。横は 12 秒', x0 + 130, ys[3] + 110, DIMC, 13);
  note(correct3 ? 'うすい線 = 引く前、こい線 = b × EOG を引いたあと' : '引き算を切っています（スペースで入れる）', x0 + 130, ys[3] + 132, correct3 ? INK : ORANGE, 13);
  // ---- 右：散布図（EOG と Fp1）と回帰の直線
  let gx = x0 + w + 90, g = { x: gx, y: 140, w: Math.max(200, width - gx - 40), h: 250, x0: -60, x1: 420, y0: -80, y1: 200 };
  plotAxes(g, 'EOG [µV]', 'Fp1 [µV]（引く前）', [0, 200, 400], [0, 100, 200]);
  noStroke(); fill(LAV[0], LAV[1], LAV[2], 120);
  for (let i = 0; i < NBUF3; i += 3) ellipse(gX(g, eogBuf3[i]), gY(g, rawBuf3[0][i]), 3, 3);
  let me = meanOf(eogBuf3), mf = meanOf(rawBuf3[0]);
  stroke(...ORANGE); strokeWeight(2); line(gX(g, -60), gY(g, mf + coef3[0] * (-60 - me)), gX(g, 420), gY(g, mf + coef3[0] * (420 - me)));
  let ty = g.y + g.h + 64;
  note('直線の傾き = b（最小二乗法）', gx, ty, ORANGE, 14);
  note('求めた b と、決めておいた b（答え）', gx, ty + 34, INK, 14);
  for (let c = 0; c < 3; c++) note(CH3[c] + '　' + fmtN(coef3[c], 3) + '　（答え ' + MIX3[c] + '）', gx, ty + 58 + c * 22, INK, 14);
  note('まばたきの山：EOG で約 ' + blinkUv3 + ' µV、Fp1 で約 ' + Math.round(blinkUv3 * MIX3[0]) + ' µV', gx, ty + 140, DIMC, 13);
  note('脳波の大きさ（Fp1）：RMS ' + EEG_UV3[0] + ' µV', gx, ty + 160, DIMC, 13);
  note('合成した信号です。本物では EOG の電極にも脳波が', gx, ty + 190, DIMC, 13);
  note('少し入るので、引きすぎに注意が必要', gx, ty + 210, DIMC, 13);
  if (!running3) note('止めています', x0, 118, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') correct3 = !correct3;
  if (key === UP_ARROW) blinkUv3 = Math.min(400, blinkUv3 + 50);
  if (key === DOWN_ARROW) blinkUv3 = Math.max(0, blinkUv3 - 50);
  if (key === 'n' || key === 'N') { seed3++; resetAll(); }
  if (key === 'p' || key === 'P') running3 = !running3;
  if (key === 'r' || key === 'R') { seed3 = 1; blinkUv3 = 300; correct3 = true; running3 = true; resetAll(); }
  return false;
}

// やってみよう
// 1. スペースで引き算を切ったり入れたりしよう。Fp1・Cz・O1 のどれがいちばん変わる？
// 2. ↓ でまばたきを 0 µV にすると、求めた b はどうなる？（手がかりがないと、b は決まらない）
// 3. ★ EOG_NOISE3 を 20 にすると、引いたあとの波形（まばたきのないところ）はどうなる？
// 4. ★ MIX3 の Cz を 0.3 にしてみよう。回帰はそれでも b を当てられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let make = (seed, n) => {
    rngPush(seed); let r = recNew(300), o = { eog: new Float64Array(n), blink: new Float64Array(n), raw: [], brain: [] };
    for (let c = 0; c < 3; c++) { o.raw.push(new Float64Array(n)); o.brain.push(new Float64Array(n)); }
    for (let i = 0; i < n; i++) { let s = recStep(r); o.eog[i] = s.eog; o.blink[i] = s.blink; for (let c = 0; c < 3; c++) { o.raw[c][i] = s.raw[c]; o.brain[c][i] = s.brain[c]; } }
    rngPop(); return o;
  };
  let d = make(41, 7500), fits = d.raw.map((x) => regressOut(d.eog, x));
  let inB = [], outB = []; for (let i = 0; i < 7500; i++) (d.blink[i] > 5 ? inB : d.blink[i] < 0.5 ? outB : []).push(i);
  let pw = (arr, ref, idx) => { let s = 0; for (let i of idx) s += (arr[i] - ref[i]) ** 2; return s / Math.max(1, idx.length); };
  let peak = Math.max(...d.blink) * MIX3[0], eegRms = rmsOf(d.brain[0]);
  check('まばたきの山は脳波より 1 桁近く大きい（Fp1 で山 ' + fmtN(peak, 0) + ' µV、脳波の RMS ' + fmtN(eegRms, 1) + ' µV、5 倍以上）', peak > 5 * eegRms && inB.length > 300);
  let rem = [0, 1].map((c) => 1 - pw(fits[c].clean, d.brain[c], inB) / pw(d.raw[c], d.brain[c], inB));
  check('回帰の引き算で、まばたきのパワーの 90 % 以上が消える（Fp1 ' + fmtN(100 * rem[0], 1) + ' %、Cz ' + fmtN(100 * rem[1], 1) + ' %）', rem.every((v) => v > 0.9));
  let chg = [0, 1, 2].map((c) => Math.sqrt(pw(fits[c].clean, d.raw[c], outB)) / rmsOf(d.brain[c]));
  check('まばたきのない区間は、ほとんど変えない（変化の RMS は脳波の ' + chg.map((v) => fmtN(100 * v, 1)).join('・') + ' %、5 % 未満）', chg.every((v) => v < 0.05) && outB.length > 2000);
  check('求めた b が答えの ±5 % 以内（Fp1 ' + fmtN(fits[0].b, 3) + '、Cz ' + fmtN(fits[1].b, 3) + '）', Math.abs(fits[0].b - MIX3[0]) < 0.05 * MIX3[0] && Math.abs(fits[1].b - MIX3[1]) < 0.05 * MIX3[1]);
  let me = meanOf(d.eog), dotc = 0, sc = 0; for (let i = 0; i < 7500; i++) { dotc += (d.eog[i] - me) * fits[0].clean[i]; sc += Math.abs((d.eog[i] - me) * d.raw[0][i]); }
  check('最小二乗法の条件：引いたあとの波形は EOG と相関がない（Σ(EOG − 平均)·残り = 0、相対 1e-9 以内）', Math.abs(dotc) < 1e-9 * sc);
  let c0 = corrOf(d.raw[0], d.brain[0]), c1 = corrOf(fits[0].clean, d.brain[0]);
  check('Fp1 と「本当の脳波」の相関：引く前 ' + fmtN(c0, 2) + ' → 引いたあと ' + fmtN(c1, 3) + '（0.99 以上）', c1 > 0.99 && c0 < 0.8);
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', intHash([make(5, 600).eog]) === intHash([make(5, 600).eog]) && intHash([make(5, 600).eog]) !== intHash([make(6, 600).eog]));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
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
