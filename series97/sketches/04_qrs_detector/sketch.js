// ============================================
// 04 QRS を見つける ─ 心電図から R 波（拍）を自動で見つける。パン–トンプキンス法の考え方を、5 つの段に分けて上から順に見せる。
// ① 帯域通過（5〜15 Hz：QRS の力が多い帯だけ残す）→ ② 微分（急な変化を強める）→ ③ 2 乗（全部を正に）
// → ④ 移動積分（150 ms の平均で 1 拍を 1 つの山に）→ ⑤ 自動で変わるしきい値（信号の山と雑音の山の見積もりから決める）。
// 心電図は合成した模型（60 拍、標本化 200 Hz）。雑音 = 白色雑音 + 基線のゆれ 0.3 Hz + 電源 50 Hz + 筋電のようなかたまり（種つき）
// フィルタとピーク検出の基本はシリーズ 96、フィルタのしくみはシリーズ 5。ここでは 5 段をつないだ全体を見る
// ↑ ↓ 雑音の大きさ　N 雑音の種を変える　スペース 止める／動かす　S 画像を保存
// ============================================

const FS4 = 200;                         // ★ 標本化周波数 [Hz]
const NBEAT4 = 60;                       // ★ 記録の拍の数
const RRP4 = { mean: 0.85, resp: 0.04, fResp: 0.25, lf: 0.02, sd: 0.012 };   // ★ RR 間隔の模型（平均 0.85 s ≒ 71 拍/分）
const SPAN4 = 6;                         // 画面に出す時間の長さ [s]
const TOL4 = 0.030;                      // 正解の R から 30 ms 以内なら「当たり」
let noise4 = 1, seed4 = 104, paused4 = false, tNow4 = SPAN4;
let rec4 = null, det4 = null, true4 = [], score4 = null, dur4 = 1, top4 = [1, 1, 1, 1, 1];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeRecord4(level, seed) {     // 合成した心電図（II 誘導）+ 雑音 → { x, bt（正解の R の時刻） }
  let bt = beatTimes(makeRR(NBEAT4, RRP4, 4), 0.8), dur = bt[NBEAT4 - 1] + 1.2;
  let x = ecgRecord(bt.map((t) => ({ t })), FS4, dur, 1), nz = ecgNoise(x.length, FS4, level, seed);
  for (let i = 0; i < x.length; i++) x[i] += nz[i];
  return { x, bt };
}
function rebuild4() {
  let r = makeRecord4(noise4, seed4); rec4 = r.x; true4 = r.bt; dur4 = rec4.length / FS4;
  det4 = qrsDetect(rec4, FS4); score4 = qrsScore(det4.rIdx, true4, FS4, TOL4);
  let arrs = [rec4, det4.st.bp, det4.st.der, det4.st.sq, det4.st.mwi];
  top4 = arrs.map((a) => { let m = 1e-9; for (let v of a) m = Math.max(m, Math.abs(v)); return m; });
}

function draw() {
  monitorBg();
  hudTitle('QRS を見つける：5 つの段で、心電図から拍を取り出す', '↑ ↓ 雑音の大きさ（今 ' + fmtN(noise4, 1) + '）　N 雑音の種を変える　スペース 止める／動かす　S 画像を保存');
  if (!paused4) tNow4 += Math.min(deltaTime, 50) / 1000;
  let names = ['入力：合成した心電図 + 雑音 [mV]　（赤い線 = 見つけた R 波、下の白い印 = 正解）', '① 帯域通過 ' + QRS_LO + '〜' + QRS_HI + ' Hz [mV]', '② 微分 [mV/s]', '③ 2 乗 [(mV/s)²]', '④ 移動積分 150 ms（緑）と ⑤ しきい値（黄）　（赤い線 = しきい値をこえた山）'];
  let arrs = [rec4, det4.st.bp, det4.st.der, det4.st.sq, det4.st.mwi], cols = [GRNC, CYANC, CYANC, VIOC, GRNC];
  for (let k = 0; k < 5; k++) {
    let sym = k < 3, tp = top4[k] * 1.1;
    let g = { x: 70, y: 124 + k * 126, w: 900, h: 92, x0: 0, x1: SPAN4, y0: sym ? -tp : 0, y1: tp };
    plotAxes(g, k === 4 ? '時間 [s]（右はしが今）' : '', names[k], [0, 1, 2, 3, 4, 5, 6], sym ? [0] : []);
    noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); text(fmtN(tp, tp < 10 ? 2 : 0), g.x - 5, g.y + 6); textAlign(LEFT, BASELINE);
    drawStrip(g, arrs[k], FS4, tNow4, cols[k], 1.6);
    if (k === 4) drawStrip(g, det4.thr, FS4, tNow4, AMBC, 1.4);
    if (k === 0) { marks4(g, det4.rIdx.map((i) => i / FS4), REDC, 0, g.h); marks4(g, true4, INK, g.h - 9, g.h); }
    if (k === 4) marks4(g, det4.marks.map((i) => i / FS4), REDC, 0, g.h);
  }
  // ---- 右：成績
  let x0 = 1000, s = score4, hrs = [];
  for (let i = 1; i < det4.rIdx.length; i++) hrs.push((det4.rIdx[i] - det4.rIdx[i - 1]) / FS4);
  panelBox(x0, 124, 250, 380);
  note('成績（' + fmtN(dur4, 0) + ' 秒の記録）', x0 + 16, 152, INK, 15);
  let rows = [['標本化', FS4 + ' Hz'], ['正解の拍', true4.length + ' 拍'], ['見つけた数', det4.rIdx.length + ' 個'], ['当たり（30 ms 以内）', s.tp + ''], ['見のがし', s.fn + ''], ['まちがい', s.fp + ''],
    ['感度', fmtN(100 * s.se, 1) + ' %'], ['陽性的中率', fmtN(100 * s.pp, 1) + ' %'], ['ずれの最大', fmtN(1000 * s.maxErr, 1) + ' ms'], ['平均の RR 間隔', fmtN(1000 * meanOf(hrs), 0) + ' ms'], ['平均の心拍数', fmtN(hrs.length ? 60 / meanOf(hrs) : NaN, 1) + ' 拍/分']];
  for (let i = 0; i < rows.length; i++) { note(rows[i][0], x0 + 16, 184 + i * 28, DIMC, 13); noteR(rows[i][1], x0 + 234, 184 + i * 28, i === 6 || i === 7 ? CYANC : INK, 14); }
  note('感度 = 当たり ÷ 正解の拍', x0, 534, DIMC, 13);
  note('陽性的中率 = 当たり ÷ 見つけた数', x0, 556, DIMC, 13);
  note('しきい値 = 雑音の山 + 0.25 ×', x0, 600, AMBC, 13);
  note('（信号の山 − 雑音の山）', x0 + 14, 620, AMBC, 13);
  note('山を 1 つ調べるたびに、どちらかの', x0, 646, DIMC, 13);
  note('見積もりを 1/8 だけ動かす。', x0, 666, DIMC, 13);
  note('見つけたあと 200 ms は探さない', x0, 686, DIMC, 13);
  note('（心筋の不応期より短い）', x0, 706, DIMC, 13);
  toyNote(); drawSelfTest();
}
function marks4(g, times, col, ya, yb) {   // 時刻の列を、流れる波形の上に縦の線で（記録はくり返す）
  stroke(...col); strokeWeight(1.5);
  for (let t of times) {
    let rel = (((t - (tNow4 - SPAN4)) % dur4) + dur4) % dur4;
    if (rel <= SPAN4) line(g.x + rel / SPAN4 * g.w, g.y + ya, g.x + rel / SPAN4 * g.w, g.y + yb);
  }
}
function keyPressed() {
  if (key === UP_ARROW) { noise4 = Math.min(5, noise4 + 0.5); rebuild4(); }
  if (key === DOWN_ARROW) { noise4 = Math.max(0, noise4 - 0.5); rebuild4(); }
  if (key === 'n' || key === 'N') { seed4++; rebuild4(); }
  if (key === ' ') paused4 = !paused4;
  if (key === 's' || key === 'S') saveCanvas('qrs_detector', 'png');
  return false;
}

// やってみよう
// 1. ↑ で雑音を大きくしていこう。先に増えるのは「見のがし」と「まちがい」のどちら？ それは 5 段のどこで起きている？
// 2. 入力では基線が大きくゆれているのに、① のあとでは消えている。なぜ？（0.3 Hz と 5 Hz の関係）
// 3. ★ QRS_WIN（道具の中）を 0.150 から 0.050 にすると、④ の山はどうなる？ 1 拍で山が 2 つになることはある？
// 4. ★ QRS_LO と QRS_HI を 0.5 と 40 にすると、雑音に強くなる？ 弱くなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = makeRecord4(0, 1), d = qrsDetect(c.x, FS4), s = qrsScore(d.rIdx, c.bt, FS4, TOL4);
  check('雑音なしの 60 拍：見つけた数 = 60、全部が正解から 30 ms 以内（最大 ' + fmtN(1000 * s.maxErr, 1) + ' ms）', c.bt.length === 60 && d.rIdx.length === 60 && s.tp === 60 && s.maxErr <= TOL4);
  let rrT = (c.bt[59] - c.bt[0]) / 59, rrD = (d.rIdx[d.rIdx.length - 1] - d.rIdx[0]) / FS4 / (d.rIdx.length - 1);
  check('見つけた R から求めた平均の RR 間隔 = 作った RR 間隔の平均（差 < 2 ms）', near(rrD, rrT, 0.002) && rrT > 0.6);
  let okN = true, worst = 1;
  for (let sd of [104, 105, 106]) { let r = makeRecord4(1, sd), q = qrsScore(qrsDetect(r.x, FS4).rIdx, r.bt, FS4, TOL4); worst = Math.min(worst, q.se, q.pp); if (!(q.se >= 0.95 && q.pp >= 0.95)) okN = false; }
  check('ふつうの雑音（大きさ 1、種 3 つ）でも、感度と陽性的中率が 95% 以上（いちばん悪い値 ' + fmtN(100 * worst, 1) + '%）', okN);
  let hp = biquadCoef('hp', QRS_LO, FS4), lp = biquadCoef('lp', QRS_HI, FS4), gn = (f) => biquadGain(hp, f, FS4) * biquadGain(lp, f, FS4);
  check('帯域通過：10 Hz は 0.8 倍以上で通し、基線のゆれ 0.3 Hz は 0.02 倍未満、電源 50 Hz は 0.1 倍未満', gn(10) > 0.8 && gn(10) < 1.01 && gn(0.3) < 0.02 && gn(50) < 0.1);
  let der = (a) => (2 * a[4] + a[3] - a[1] - 2 * a[0]) * FS4 / 10, ramp = [0, 1, 2, 3, 4].map((i) => 0.5 + 3 * i / FS4);
  check('5 点の微分：傾き 3 mV/s の直線で 3 を返し、一定の値では 0', near(der(ramp), 3, 1e-9) && near(der([2, 2, 2, 2, 2]), 0, 1e-12));
  let st = qrsStages(c.x, FS4), mn = Infinity, mxv = 0; for (let v of st.mwi) { mn = Math.min(mn, v); mxv = Math.max(mxv, v); }
  check('2 乗と移動積分のあとは負にならない。平らな入力（全部 0）では 1 つも見つけない', mn >= 0 && mxv > 0 && qrsDetect(new Float64Array(2000), FS4).rIdx.length === 0);
  let n1 = ecgNoise(2000, FS4, 1, 7), n2 = ecgNoise(2000, FS4, 1, 7), n3 = ecgNoise(2000, FS4, 1, 8);
  check('雑音は種つき：同じ種なら同じ列（丸めた値のハッシュが一致）、ちがう種ならちがう', valHash(n1) === valHash(n2) && valHash(n1) !== valHash(n3));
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
// ---- 信号処理の道具：2 次の IIR フィルタ（RBJ の式）、移動平均、FFT（基数 2）
function biquadCoef(kind, f0, fs, q) {  // kind = 'lp' | 'hp' | 'bp' | 'notch'
  let w0 = 2 * Math.PI * f0 / fs, cs = Math.cos(w0), al = Math.sin(w0) / (2 * (q || Math.SQRT1_2)), b0, b1, b2;
  if (kind === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
  else if (kind === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cs; b2 = 1; }
  let a0 = 1 + al;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: -2 * cs / a0, a2: (1 - al) / a0 };
}
function biquadRun(c, x) {             // y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = new Float64Array(x.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { let v = c.b0 * x[i] + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function biquadGain(c, f, fs) {        // 周波数 f での |H|
  let w = 2 * Math.PI * f / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
function movAvg(x, m) {                // 後ろ m 点の平均（最初は 0 が入っているとして）
  let y = new Float64Array(x.length), s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= m) s -= x[i - m]; y[i] = s / m; }
  return y;
}
function fftRadix2(re, im) {           // その場で書きかえる FFT。長さは 2 のべき
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = -2 * Math.PI / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      let wr = Math.cos(ang * k), wi = Math.sin(ang * k), a = i + k, b = a + len / 2;
      let xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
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
// ---- QRS を見つける道具（パン–トンプキンス法の考え方：帯域通過 → 微分 → 2 乗 → 移動積分 → 自動で変わるしきい値）
const QRS_LO = 5, QRS_HI = 15;           // ★ 帯域通過の下と上の遮断周波数 [Hz]（QRS の力が多い帯）
const QRS_WIN = 0.150, QRS_REFR = 0.200; // ★ 移動積分の窓 [s]、1 回見つけたあと次を探さない時間 [s]
function qrsStages(x, fs) {            // 記録 x（mV）→ 4 つの段の波形
  let bp = biquadRun(biquadCoef('lp', QRS_HI, fs), biquadRun(biquadCoef('hp', QRS_LO, fs), x));   // ① 帯域通過（高域通過 5 Hz のあと低域通過 15 Hz）
  let n = x.length, der = new Float64Array(n), sq = new Float64Array(n);
  for (let i = 4; i < n; i++) der[i] = (2 * bp[i] + bp[i - 1] - bp[i - 3] - 2 * bp[i - 4]) * fs / 10;  // ② 5 点の微分 [mV/s]（直線の傾きを正しく返す。2 サンプル遅れる）
  for (let i = 0; i < n; i++) sq[i] = der[i] * der[i];                                                 // ③ 2 乗（全部が正になり、急な変化が目立つ）
  let mwi = movAvg(sq, Math.round(QRS_WIN * fs));                                                      // ④ 移動積分（150 ms の平均）
  return { bp, der, sq, mwi };
}
function qrsDetect(x, fs) {            // → { st: 段の波形, thr: しきい値の列, marks: 見つけた山の位置, rIdx: R 波の位置（サンプル番号） }
  let st = qrsStages(x, fs), m = st.mwi, n = x.length, thr = new Float64Array(n), marks = [], rIdx = [];
  let n2 = Math.min(n, Math.round(2 * fs)), mx = 0, mn = 0;
  for (let i = 0; i < n2; i++) { mx = Math.max(mx, m[i]); mn += m[i] / n2; }
  let spk = 0.5 * mx, npk = 0.5 * mn, refr = Math.round(QRS_REFR * fs), last = -refr, back = Math.round(0.24 * fs), half = Math.round(0.05 * fs);
  for (let i = 1; i < n - 1; i++) {
    let th = npk + 0.25 * (spk - npk); thr[i] = th;
    if (!(m[i] > m[i - 1] && m[i] >= m[i + 1])) continue;          // 移動積分の山（前より大きく、次より小さくない）だけを調べる
    if (m[i] > th && i - last >= refr) {                           // しきい値より高い → QRS。信号の山の見積もり spk を少し動かす
      spk = 0.125 * m[i] + 0.875 * spk; last = i; marks.push(i);
      let b = Math.max(0, i - back); for (let k = b; k <= i; k++) if (Math.abs(st.bp[k]) > Math.abs(st.bp[b])) b = k;     // 帯域通過の波形で、手前 240 ms のいちばん大きいところ
      let r = Math.max(0, b - half); for (let k = r; k <= Math.min(n - 1, b + 1); k++) if (x[k] > x[r]) r = k;            // もとの波形で、その少し手前（フィルタの遅れのぶん）の頂点
      rIdx.push(r);
    } else if (m[i] <= th) npk = 0.125 * m[i] + 0.875 * npk;       // 低い → 雑音。雑音の山の見積もり npk を少し動かす
  }
  thr[0] = thr[1]; thr[n - 1] = thr[n - 2];
  return { st, thr, marks, rIdx };
}
function qrsScore(rIdx, trueT, fs, tolS) {   // 見つけた位置と正解をくらべる：tp 当たり、fn 見のがし、fp まちがい、maxErr 当たりのずれの最大 [s]
  let used = new Array(rIdx.length).fill(false), tp = 0, maxErr = 0;
  for (let t of trueT) {
    let bi = -1, bd = tolS;
    for (let k = 0; k < rIdx.length; k++) { let d = Math.abs(rIdx[k] / fs - t); if (!used[k] && d <= bd) { bd = d; bi = k; } }
    if (bi >= 0) { used[bi] = true; tp++; maxErr = Math.max(maxErr, bd); }
  }
  return { tp, fn: trueT.length - tp, fp: rIdx.length - tp, maxErr, se: tp / Math.max(1, trueT.length), pp: tp / Math.max(1, rIdx.length) };
}
function ecgNoise(n, fs, level, seed) {  // 雑音 [mV]：白色雑音 + 基線のゆれ 0.3 Hz + 電源の 50 Hz + 筋電のようなかたまり。level = 1 がふつう
  rngPush(seed); let out = new Float64Array(n), p1 = 2 * Math.PI * rnd(), p2 = 2 * Math.PI * rnd(), burst = 0;
  for (let i = 0; i < n; i++) {
    let t = i / fs;
    if (i % Math.round(0.5 * fs) === 0) burst = rnd() < 0.25 ? 1 : 0;        // 0.5 秒ごとに、4 回に 1 回くらい筋電のかたまり
    out[i] = level * (0.03 * randn() + 0.25 * Math.sin(2 * Math.PI * 0.3 * t + p1) + 0.05 * Math.sin(2 * Math.PI * 50 * t + p2) + burst * 0.08 * randn());
  }
  rngPop(); return out;
}
