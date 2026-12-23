// ============================================
// 03 心電図を組み立てる ─ 心電図の 1 拍は、P（心房の興奮）・Q R S（心室の興奮）・T（心室の回復）の山の和でできている。
// 5 つの山を 1 つずつ足して II 誘導の 1 拍をつくり、できた波形から PR 間隔・QRS 幅・QT 間隔を測る。
// 山 = 0.5·(1 + cos(π·(t − c)/h))（|t − c| < h）。c = 中心の時刻、h = 半分の幅、a = 高さ。始まりは c − h、終わりは c + h。
// 測り方：1000 Hz で標本化した波形が 0 でない区間をさがす（雑音のない模型だからできる、いちばん単純な測り方）
// 1〜5 山を選ぶ（P Q R S T）　← → 位置　↑↓ 高さ　Z X 幅　スペース その山を消す／出す　B もう一度 1 つずつ足す　R もとに戻す　S 画像を保存
// ============================================

const FS3 = 1000;                        // ★ 標本化周波数 [Hz]（1 標本 = 1 ms）
const T0_3 = -0.36, T1_3 = 0.56;         // 見せる時間の範囲 [s]（R の頂点が 0）
const THR3 = 2e-6;                       // これより大きければ「波がある」とみなす [mV]
let COLS3 = [];                         // 山の色（setup で決める）
let waves3 = [], on3 = [true, true, true, true, true], sel3 = 2, built3 = 0, buildT3 = 0;
const G3A = { x: 70, y: 150, w: 800, h: 190, x0: T0_3, x1: T1_3, y0: -0.5, y1: 1.3 };
const G3B = { x: 70, y: 420, w: 800, h: 230, x0: T0_3, x1: T1_3, y0: -0.9, y1: 1.3 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  COLS3 = [AMBC, VIOC, REDC, CYANC, GRNC];
  selfTest();
  resetWaves3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetWaves3() { waves3 = ECG_WAVES.map((w) => Object.assign({}, w)); on3 = [true, true, true, true, true]; built3 = 0; buildT3 = 0; }

// ---- 山の和と、区間の計算
function activeWaves(wv, flags, upTo) { return wv.filter((w, i) => flags[i] && i < (upTo === undefined ? 5 : upTo)); }
function sampleBeat(wv, fs) {            // II 誘導の 1 拍を fs Hz で標本化（t = −0.5〜0.7 s）
  let n = Math.round(1.2 * fs) + 1, out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = ecgBeat(-0.5 + i / fs, 1, wv);
  return out;
}
function setIntervals(wv) {              // 山の始まりと終わりから決まる値 [s]（P・QRS・T がそろっているとき）
  let p = wv.find((w) => w.name === 'P'), t = wv.find((w) => w.name === 'T'), q = wv.filter((w) => 'QRS'.indexOf(w.name) >= 0);
  if (!p || !t || !q.length) return null;
  let q0 = Math.min(...q.map((w) => w.c - w.h)), q1 = Math.max(...q.map((w) => w.c + w.h));
  return { pr: q0 - (p.c - p.h), qrs: q1 - q0, qt: t.c + t.h - q0, q0: q0 };
}
function measureBeat(x, fs) {            // 波形から測る：0 でない区間が 3 つ（P、QRS、T）あれば、その始まりと終わりから
  let runs = [], gapMax = Math.round(0.003 * fs), i = 0;
  while (i < x.length) {
    if (Math.abs(x[i]) > THR3) {
      let j = i, last = i;
      while (j < x.length && j - last <= gapMax) { if (Math.abs(x[j]) > THR3) last = j; j++; }   // 3 ms 以内のすき間はつなぐ
      runs.push([i - 1, last + 1]); i = last + 1;   // 始まり = 最初に 0 でなくなる 1 つ前、終わり = 最後の 1 つあと
    } else i++;
  }
  if (runs.length !== 3) return null;
  let t = (k) => -0.5 + k / fs;
  return { pr: t(runs[1][0]) - t(runs[0][0]), qrs: t(runs[1][1]) - t(runs[1][0]), qt: t(runs[2][1]) - t(runs[1][0]), q0: t(runs[1][0]), p0: t(runs[0][0]), q1: t(runs[1][1]), t1: t(runs[2][1]) };
}

function draw() {
  monitorBg();
  hudTitle('心電図を組み立てる：P・Q・R・S・T の山を足して 1 拍をつくり、間隔を測る', '1〜5 山を選ぶ　← → 位置　↑↓ 高さ　Z X 幅　スペース その山を消す／出す　B もう一度 1 つずつ足す　R もとに戻す　S 画像を保存');
  if (built3 < 5) { buildT3 += Math.min(deltaTime, 50); if (buildT3 > 550) { buildT3 = 0; built3++; } }
  let act = activeWaves(waves3, on3, built3);
  // ---- 上：1 つずつの山（II 誘導に射影したもの）
  plotAxes(G3A, '', '1 つずつの山 [mV]（II 誘導）', [-0.2, 0, 0.2, 0.4], [0, 0.5, 1]);
  for (let i = 0; i < 5; i++) {
    if (!on3[i] || i >= built3) continue;
    drawFn(G3A, (t) => ecgBeat(t, 1, [waves3[i]]), COLS3[i], i === sel3 ? 3.5 : 1.8, 800);
    let w = waves3[i], pk = ecgBeat(w.c, 1, [w]);
    noteC(w.name, gX(G3A, w.c), gY(G3A, pk) + (pk >= 0 ? -8 : 18), COLS3[i], 15);
  }
  // ---- 下：和
  plotAxes(G3B, '時間 [s]（R の頂点 = 0）', '山の和 = 心電図の 1 拍 [mV]（II 誘導）', [-0.2, 0, 0.2, 0.4], [0, 0.5, 1]);
  drawFn(G3B, (t) => ecgBeat(t, 1, act), GRNC, 2.5, 800);
  let m = measureBeat(sampleBeat(act, FS3), FS3), st = setIntervals(act);
  if (m) {
    dimBar3(m.p0, m.q0, 'PR ' + fmtN(m.pr * 1000, 0) + ' ms', G3B.y + G3B.h - 54, AMBC);
    dimBar3(m.q0, m.q1, 'QRS ' + fmtN(m.qrs * 1000, 0) + ' ms', G3B.y + G3B.h - 32, REDC);
    dimBar3(m.q0, m.t1, 'QT ' + fmtN(m.qt * 1000, 0) + ' ms', G3B.y + G3B.h - 10, CYANC);
  }
  // ---- 右：山の表と、測った値
  let x0 = 910, y0 = 150;
  panelBox(x0, y0 - 24, 340, 196);
  note('山　　中心 [ms]　半分の幅 [ms]　高さ [mV]', x0 + 14, y0, DIMC, 12);
  for (let i = 0; i < 5; i++) {
    let w = waves3[i], yy = y0 + 28 + i * 28, shown = on3[i] && i < built3;
    if (i === sel3) { noStroke(); fill(...FAINT); rect(x0 + 6, yy - 19, 328, 26, 4); }
    note((i + 1) + '  ' + w.name, x0 + 14, yy, shown ? COLS3[i] : DIMC, 16);
    noteR(fmtN(w.c * 1000, 0), x0 + 128, yy, shown ? INK : DIMC, 15); noteR(fmtN(w.h * 1000, 0), x0 + 218, yy, shown ? INK : DIMC, 15); noteR(fmtN(w.a, 2), x0 + 306, yy, shown ? INK : DIMC, 15);
    if (!on3[i]) note('消', x0 + 314, yy, REDC, 12);
  }
  let y1 = 372;
  panelBox(x0, y1 - 24, 340, 190);
  note('　　　　　波形から測った値　　山の設定から', x0 + 14, y1, DIMC, 12);
  let rows = [['PR 間隔', 'pr', AMBC], ['QRS 幅', 'qrs', REDC], ['QT 間隔', 'qt', CYANC]];
  for (let k = 0; k < 3; k++) {
    let yy = y1 + 34 + k * 34;
    note(rows[k][0], x0 + 14, yy, rows[k][2], 16);
    noteR(m ? fmtN(m[rows[k][1]] * 1000, 0) + ' ms' : '測れない', x0 + 196, yy, INK, 18);
    noteR(st ? fmtN(st[rows[k][1]] * 1000, 0) + ' ms' : '―', x0 + 314, yy, DIMC, 16);
  }
  note(m ? '1 標本 = ' + fmtN(1000 / FS3, 0) + ' ms（' + FS3 + ' Hz）' : '山が重なったか、足りないので測れない', x0 + 14, y1 + 148, DIMC, 13);
  note('目安として教科書に書かれる値：', x0, 572, DIMC, 13);
  note('PR 0.12〜0.20 s、QRS 0.06〜0.10 s、', x0, 592, DIMC, 13);
  note('QT 0.35〜0.44 s（心拍数で変わる）', x0, 612, DIMC, 13);
  note('PR = 心房から心室へ伝わる時間（01）', x0, 648, INK, 13);
  note('QRS = 心室に興奮が広がる時間', x0, 668, INK, 13);
  note('QT = 心室が興奮している時間（00）', x0, 688, INK, 13);
  if (built3 < 5) note('山を 1 つずつ足しています … ' + built3 + ' / 5', G3B.x + 12, G3B.y + 22, AMBC, 14);
  toyNote(); drawSelfTest();
}
function dimBar3(ta, tb, s, yy, col) {   // 区間の印（両はしに短い縦線）
  let xa = gX(G3B, ta), xb = gX(G3B, tb);
  stroke(...col); strokeWeight(2); line(xa, yy, xb, yy); line(xa, yy - 5, xa, yy + 5); line(xb, yy - 5, xb, yy + 5);
  note(s, xb + 8, yy + 5, col, 13);
}

function keyPressed() {
  let w = waves3[sel3];
  if (key >= '1' && key <= '5') sel3 = +key - 1;
  if (key === LEFT_ARROW) w.c = clampv(+(w.c - 0.005).toFixed(3), -0.3, 0.42);
  if (key === RIGHT_ARROW) w.c = clampv(+(w.c + 0.005).toFixed(3), -0.3, 0.42);
  if (key === UP_ARROW) w.a = clampv(+(w.a + 0.05).toFixed(2), 0, 1.6);
  if (key === DOWN_ARROW) w.a = clampv(+(w.a - 0.05).toFixed(2), 0, 1.6);
  if (key === 'z' || key === 'Z') w.h = clampv(+(w.h - 0.002).toFixed(3), 0.006, 0.12);
  if (key === 'x' || key === 'X') w.h = clampv(+(w.h + 0.002).toFixed(3), 0.006, 0.12);
  if (key === ' ') on3[sel3] = !on3[sel3];
  if (key === 'b' || key === 'B') { built3 = 0; buildT3 = 0; }
  if (key === 'r' || key === 'R') resetWaves3();
  if (key === 's' || key === 'S') saveCanvas('build_an_ecg', 'png');
  if (key !== 'b' && key !== 'B' && key !== 'r' && key !== 'R') built3 = Math.max(built3, 5);
  return false;
}

// やってみよう
// 1. 1 で P を選び、← で左へ動かそう。PR 間隔はどう変わる？（01 の房室結節の遅れと同じこと）
// 2. 3 で R を選び、X で幅を広げよう。QRS 幅は何 ms になった？ 山の高さは QRS 幅に関係する？
// 3. 5 で T を選び、→ で遅らせよう。QT 間隔が 440 ms をこえるのは、中心が何 ms のとき？
// 4. P を QRS に重なるまで右へ動かすと「測れない」になる。なぜ？ どう測れば直せるだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = setIntervals(ECG_WAVES), m = measureBeat(sampleBeat(ECG_WAVES, FS3), FS3), tol = 2 / FS3 + 1e-9;
  check('もとの山の設定：PR = 161 ms、QRS = 90 ms、QT = 394 ms（手計算）', near(st.pr, 0.161, 1e-9) && near(st.qrs, 0.090, 1e-9) && near(st.qt, 0.394, 1e-9));
  check('波形から測った PR・QRS・QT が、設定と 2 標本（2 ms）以内で一致', !!m && near(m.pr, st.pr, tol) && near(m.qrs, st.qrs, tol) && near(m.qt, st.qt, tol));
  rngPush(3); let okAll = true, cnt = 0;
  for (let k = 0; k < 20; k++) {         // 山を 1 ms きざみで動かした 20 通り（重ならない範囲で）
    let ms = (lo, hi) => Math.round(lo + (hi - lo) * rnd()) / 1000;   // 1 ms きざみの値（キー操作と同じ）
    let wv = wavesWith({ P: { c: -ms(160, 220), h: ms(30, 50) }, R: { h: ms(18, 26), a: 0.6 + 0.8 * rnd() }, S: { c: ms(30, 38) }, T: { c: ms(240, 300), h: ms(70, 100) } });
    let s2 = setIntervals(wv), m2 = measureBeat(sampleBeat(wv, FS3), FS3);
    if (m2) cnt++;
    if (!(m2 && near(m2.pr, s2.pr, tol) && near(m2.qrs, s2.qrs, tol) && near(m2.qt, s2.qt, tol))) okAll = false;
  }
  rngPop();
  check('山を動かした 20 通りでも、測った値 = 設定（2 標本以内。20 通りとも測れた）', okAll && cnt === 20);
  let m5 = measureBeat(sampleBeat(ECG_WAVES, 500), 500);
  check('500 Hz で標本化しても 2 標本（4 ms）以内', !!m5 && near(m5.pr, st.pr, 2 / 500 + 1e-9) && near(m5.qrs, st.qrs, 2 / 500 + 1e-9) && near(m5.qt, st.qt, 2 / 500 + 1e-9));
  let worst = 0;
  for (let i = -300; i <= 500; i += 7) { let s = 0; for (let w of ECG_WAVES) s += ecgBeat(i / 1000, 1, [w]); worst = Math.max(worst, Math.abs(s - ecgBeat(i / 1000, 1, ECG_WAVES))); }
  check('1 つずつの山の和 = 全部いっしょに作った波形（ずれ < 1e-12 mV）', worst < 1e-12);
  check('P を消すと PR は測れない（区間が 3 つにならない）', measureBeat(sampleBeat(wavesWith({ P: { a: 0 } }), FS3), FS3) === null && setIntervals(ECG_WAVES.filter((w) => w.name !== 'P')) === null);
  let wide = wavesWith({ S: { h: 0.036 } }), mw = measureBeat(sampleBeat(wide, FS3), FS3);
  check('S の幅を 20 ms 広げると、QRS 幅だけが 20 ms のびる（PR は変わらない）', !!mw && near(mw.qrs - m.qrs, 0.020, tol) && near(mw.pr, m.pr, 1e-9));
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
