// ============================================
// 07 点滅に引きこまれる脳波 ─ 一定の速さで点滅する光を見つめると、後頭部の脳波に、同じ周波数（とその 2 倍）の成分が出る
// （定常状態視覚誘発電位 SSVEP の模型）。4 つのまとが別々の速さで点滅していれば、脳波から「どれを見ているか」を当てられる。
// 当て方：候補の周波数 f ごとに、脳波に sin・cos（f と 2f）を最小 2 乗で当てはめ、説明できたパワーがいちばん大きい f を選ぶ。
// 配慮：光の点滅が苦手な人のために、画面のまとは本当の速さでは点滅させない（ゆっくり・うすく明るさが変わるだけ）
// 1〜4 見つめるまとを選ぶ　↑↓ 引きこまれた成分の振幅　← → はかる時間の長さ　A まとを自動で変える　R 最初から　S 画像を保存
// ============================================

const FREQS7 = [13, 15, 17, 19];         // ★ 4 つのまとの点滅の周波数 [Hz]（背景の α の山 10 Hz を避け、たがいの 2 倍にもならない組）
const AMP7 = 3;                          // ★ 引きこまれた成分の振幅 [µV]（はじめの値）
const HARM7 = 0.4;                       // 2 倍の周波数の成分の大きさ（1 倍に対する比）
const BG_A7 = 6, BG_P7 = 8;              // 背景の脳波：α の量と 1/f ノイズの量 [µV]
const WIN_START7 = 3;                    // ★ 1 回の判定に使う長さ [秒]（はじめの値）
let st7 = null, amp7 = AMP7, winSec7 = WIN_START7, target7 = 1, auto7 = false, acc7 = 0;
let cur7 = [], lastWin7 = null, scores7 = [0, 0, 0, 0], guess7 = -1, nOk7 = 0, nAll7 = 0, log7 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { seedRng(707); st7 = genNew7(); amp7 = AMP7; winSec7 = WIN_START7; target7 = 1; clearCount7(); }
function clearCount7() { cur7 = []; nOk7 = 0; nAll7 = 0; log7 = []; guess7 = -1; scores7 = [0, 0, 0, 0]; lastWin7 = null; }
// ---- 模型：後頭部の電極 1 つ。背景（α + 1/f ノイズ）+ 見つめているまとの周波数の正弦波 + その 2 倍
function genNew7() { let s = { al: bandRhythm(2), pk: pinkNew(), n: 0, ph: 0, ph2: 0 }; for (let i = 0; i < 500; i++) { rhythmStep(s.al); pinkStep(s.pk); } return s; }
function genStep7(s, f, amp) {           // 1 点進める。f = 見つめているまとの周波数（0 以下なら、どれも見ていない）
  let t = s.n++ / FS, v = BG_A7 * rhythmStep(s.al) + BG_P7 * pinkStep(s.pk);
  if (f > 0) v += amp * Math.sin(2 * Math.PI * f * t + s.ph) + HARM7 * amp * Math.sin(4 * Math.PI * f * t + s.ph2);
  return v;
}
function genTrial7(s, f, amp, n) {       // n 点ぶんの 1 回の記録。はじめに位相を乱数で決める（順番：1 倍の位相 → 2 倍の位相 → 背景）
  s.ph = rndRange(0, 2 * Math.PI); s.ph2 = rndRange(0, 2 * Math.PI);
  let y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = genStep7(s, f, amp); return y;
}
function fitSines7(y, freqs) {           // 最小 2 乗：y ≈ Σ (a_k·sin 2πf_k t + b_k·cos 2πf_k t)。正規方程式 (XᵀX)·c = Xᵀy を解く
  let n = y.length, m = 2 * freqs.length, cols = [], mu = meanOf(y);
  for (let f of freqs) { let s = new Float64Array(n), c = new Float64Array(n); for (let i = 0; i < n; i++) { let w = (2 * Math.PI * f * i) / FS; s[i] = Math.sin(w); c[i] = Math.cos(w); } cols.push(s, c); }
  let a = [], b = [];
  for (let p = 0; p < m; p++) { let row = []; for (let q = 0; q < m; q++) row.push(vecDot(cols[p], cols[q])); a.push(row); let sb = 0; for (let i = 0; i < n; i++) sb += cols[p][i] * (y[i] - mu); b.push(sb); }
  let coef = solveLin(a, b) || new Array(m).fill(0);
  return { coef, pw: vecDot(coef, b) / n };   // pw = 当てはめで説明できたパワー [µV²]
}
function scoreAll7(y) { return FREQS7.map((f) => fitSines7(y, [f, 2 * f]).pw); }   // 4 つの候補それぞれの点数
function classify7(y) { return argMax(scoreAll7(y)); }
function accuracy7(seed, amp, n, nTrial) {   // 種つきの nTrial 回で、正しく当てた回数（まとは 0, 1, 2, 3, 0, … の順）
  rngPush(seed); let s = genNew7(), ok = 0;
  for (let k = 0; k < nTrial; k++) if (classify7(genTrial7(s, FREQS7[k % 4], amp, n)) === k % 4) ok++;
  rngPop(); return ok;
}

function draw() {
  nightBg();
  hudTitle('点滅に引きこまれる脳波：どのまとを見ているかを、sin・cos の当てはめで当てる（SSVEP の模型）', '1〜4 見つめるまとを選ぶ　↑↓ 引きこまれた成分の振幅　← → はかる時間の長さ　A まとを自動で変える（' + (auto7 ? '入' : '切') + '）　R 最初から　S 画像を保存');
  let nWin = Math.round(winSec7 * FS);
  acc7 += (FS * Math.min(deltaTime, 100)) / 1000;
  while (acc7 >= 1) {
    acc7 -= 1;
    if (cur7.length === 0) { st7.ph = rndRange(0, 2 * Math.PI); st7.ph2 = rndRange(0, 2 * Math.PI); }
    cur7.push(genStep7(st7, FREQS7[target7], amp7));
    if (cur7.length >= nWin) {           // 1 回ぶんたまったら判定
      lastWin7 = Float64Array.from(cur7); scores7 = scoreAll7(lastWin7); guess7 = argMax(scores7);
      let ok = guess7 === target7; nAll7++; if (ok) nOk7++; log7.push(ok); if (log7.length > 30) log7.shift();
      cur7 = []; if (auto7) target7 = rndInt(4);
    }
  }
  // ---- 左上：4 つのまと（本当の速さでは点滅させない。明るさは 0.4 Hz でゆっくり・うすく変わるだけ）
  for (let k = 0; k < 4; k++) {
    let bx = 40 + (k % 2) * 170, by = 120 + Math.floor(k / 2) * 150, slow = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.4 * (millis() / 1000) + k * 1.6);
    stroke(...(k === target7 ? ORANGE : LINEC)); strokeWeight(k === target7 ? 4 : 1); fill(46 + 14 * slow, 50 + 14 * slow, 92 + 18 * slow); rect(bx, by, 150, 130, 10);
    noStroke(); fill(...INK); textSize(24); textAlign(CENTER, CENTER); text(FREQS7[k] + ' Hz', bx + 75, by + 44);
    fill(...DIMC); textSize(12); text('まと ' + (k + 1), bx + 75, by + 16);
    let pts = []; for (let i = 0; i <= 60; i++) pts.push([bx + 20 + (110 * i) / 60, by + 84 - 12 * Math.sign(Math.sin((2 * Math.PI * FREQS7[k] * i) / 60 / 4))]);   // 0.25 秒ぶんの点滅のようす（図）
    stroke(...(k === target7 ? ORANGE : DIMC)); strokeWeight(1.5); polyline(pts);
    noStroke(); textSize(12);
    if (k === target7) { fill(...ORANGE); text('見つめている', bx + 75, by + 112); }
    if (k === guess7) { fill(...OKC); textAlign(LEFT, CENTER); text('◆ 判定', bx + 8, by + 16); textAlign(CENTER, CENTER); }
  }
  note('まとは本当の速さでは点滅させていません', 40, 440, DIMC, 12);
  note('（四角い波の図は 0.25 秒ぶんの点滅のようす）', 40, 458, DIMC, 12);
  // ---- 右上：いま集めている脳波
  let tx = 430, tw = width - tx - 50, ty = 190, show = new Float64Array(nWin); show.fill(NaN); for (let i = 0; i < cur7.length; i++) show[i] = cur7[i];
  note('後頭部の電極の脳波（模型）：いま集めている 1 回ぶん　' + fmtN(cur7.length / FS, 1) + ' / ' + fmtN(winSec7, 1) + ' 秒', tx, 122, INK, 14);
  stroke(...LINEC); strokeWeight(1); line(tx, ty, tx + tw, ty);
  traceRow(show, tx, ty, tw, 1.0, LAV, 1.4);
  scaleBar(tx + 6, ty + 62, 20, 1.0, 1, tw / winSec7);
  note('背景 約 ' + fmtN(Math.hypot(BG_A7, BG_P7), 0) + ' µV の中に、振幅 ' + fmtN(amp7, 1) + ' µV の ' + FREQS7[target7] + ' Hz がかくれている（目では見えない）', tx, ty + 98, DIMC, 13);
  // ---- 右中：前の 1 回のスペクトル（0 を足して 1024 点にしてから FFT）
  let g = { x: tx + 30, y: 340, w: tw - 30, h: 160, x0: 5, x1: 45, y0: 0, y1: 1 };
  let pad = new Float64Array(1024), ps = [], fs = [], mx = 1e-6;
  if (lastWin7) { let mu = meanOf(lastWin7); for (let i = 0; i < Math.min(1024, lastWin7.length); i++) pad[i] = lastWin7[i] - mu; }
  let pp = segPsd(pad, 0, 1024, false);
  for (let k = 0; k < pp.length; k++) { let f = (k * FS) / 1024; if (f >= 5 && f <= 45) { fs.push(f); ps.push(pp[k]); mx = Math.max(mx, pp[k]); } }
  g.y1 = mx * 1.1;
  plotAxes(g, '周波数 [Hz]', '前の 1 回ぶんのスペクトル（たての線：候補の周波数 f、点線：2f）', [5, 10, 13, 15, 17, 19, 26, 30, 34, 38, 45], []);
  for (let k = 0; k < 4; k++) {
    stroke(...(k === guess7 ? OKC : DIMC)); strokeWeight(k === guess7 ? 2 : 1); line(gX(g, FREQS7[k]), g.y, gX(g, FREQS7[k]), g.y + g.h);
    drawingContext.setLineDash([4, 4]); line(gX(g, 2 * FREQS7[k]), g.y, gX(g, 2 * FREQS7[k]), g.y + g.h); drawingContext.setLineDash([]);
  }
  if (lastWin7) drawCurve(g, ps, INK, 1.5, fs);
  // ---- 下：点数と成績
  let by = 560, smx = Math.max(1e-6, ...scores7);
  note('当てはめで説明できたパワー [µV²]（候補ごと。いちばん大きいものを選ぶ）', 40, by, INK, 14);
  for (let k = 0; k < 4; k++) {
    let yy = by + 18 + k * 30;
    noStroke(); fill(...(k === target7 ? ORANGE : DIMC)); textSize(14); textAlign(LEFT, CENTER); text(FREQS7[k] + ' Hz', 40, yy + 9);
    fill(...LINEC); rect(100, yy + 2, 300, 14, 3); fill(...(k === guess7 ? OKC : LAV)); rect(100, yy + 2, (300 * Math.max(0, scores7[k])) / smx, 14, 3);
    fill(...INK); textSize(13); text(fmtN(scores7[k], 2) + (k === guess7 ? '　← 判定' : ''), 410, yy + 9);
  }
  let rx = 640;
  note('成績：' + nAll7 + ' 回のうち ' + nOk7 + ' 回正解' + (nAll7 ? '（' + fmtN((100 * nOk7) / nAll7, 0) + ' %）' : '') + '　でたらめに選ぶと 25 %', rx, by, INK, 14);
  for (let i = 0; i < log7.length; i++) { noStroke(); fill(...(log7[i] ? OKC : BADC)); rect(rx + i * 16, by + 14, 12, 12, 2); }
  note('1 回の長さ ' + fmtN(winSec7, 1) + ' 秒（' + nWin + ' 点）。長いほど当たりやすいが、答えが出るまで待たされる', rx, by + 58, DIMC, 13);
  note('1 分あたりに選べる回数 = ' + fmtN(60 / winSec7, 0) + ' 回。速さと正確さは取り引き', rx, by + 78, DIMC, 13);
  note('振幅や長さを変えたら、成績は数え直し。合成データの模型です（標本化 ' + FS + ' Hz）', rx, by + 98, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { target7 = +key - 1; cur7 = []; }
  if (key === UP_ARROW) { amp7 = Math.min(8, +(amp7 + 0.5).toFixed(1)); clearCount7(); }
  if (key === DOWN_ARROW) { amp7 = Math.max(0, +(amp7 - 0.5).toFixed(1)); clearCount7(); }
  if (key === RIGHT_ARROW) { winSec7 = Math.min(4, +(winSec7 + 0.5).toFixed(1)); clearCount7(); }
  if (key === LEFT_ARROW) { winSec7 = Math.max(0.5, +(winSec7 - 0.5).toFixed(1)); clearCount7(); }
  if (key === 'a' || key === 'A') auto7 = !auto7;
  if (key === 'r' || key === 'R') { auto7 = false; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('ssvep', 'png');
  return false;
}

// やってみよう
// 1. 1〜4 でまとを変えよう。波形を見て分かる？ スペクトルと点数の棒では？
// 2. ← で 1 回の長さを 0.5 秒にすると、成績はどうなる？ → で 4 秒にすると？（A で自動にして 30 回ぶん見よう）
// 3. ↓ で振幅を 0 にすると、成績は何 % くらいになる？ どの周波数が選ばれやすい？（α のすそに近いのはどれ？）
// 4. ★ FREQS7 を [10, 15, 20, 30] にすると、何が困る？（10 Hz は背景の α と、20 と 30 は 10 と 15 の 2 倍と重なる）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let nDef = Math.round(WIN_START7 * FS), ok40 = accuracy7(71, AMP7, nDef, 40);
  check('種つきの 40 回（振幅 ' + AMP7 + ' µV、' + WIN_START7 + ' 秒）で、見ているまとを 90 % 以上当てる（' + ok40 + ' / 40）', ok40 >= 36);
  let y = new Float64Array(500); for (let i = 0; i < 500; i++) y[i] = 2.5 * Math.sin((2 * Math.PI * 15 * i) / FS + 0.7);
  let ft = fitSines7(y, [15, 30]), am = Math.hypot(ft.coef[0], ft.coef[1]), ph = Math.atan2(ft.coef[1], ft.coef[0]);
  check('きれいな正弦波（振幅 2.5、位相 0.7 rad、15 Hz）を当てはめると、振幅と位相がもどる（誤差 1e-9 以内）、2 倍の成分は 0', near(am, 2.5, 1e-9) && near(ph, 0.7, 1e-9) && Math.hypot(ft.coef[2], ft.coef[3]) < 1e-9 && near(ft.pw, 2.5 * 2.5 / 2, 1e-9));
  let ok0 = accuracy7(72, 0, nDef, 40);
  check('振幅 0（どのまとも見ていない）なら、当たるのはでたらめと同じくらい（' + ok0 + ' / 40、60 % 未満）', ok0 < 24);
  let okS = accuracy7(73, 1.5, Math.round(0.5 * FS), 40), okL = accuracy7(73, 1.5, 4 * FS, 40);
  check('弱い信号（1.5 µV）では、長くはかるほうが当たる（0.5 秒：' + okS + ' / 40、4 秒：' + okL + ' / 40）', okL > okS && okL >= 26);
  let clash = false;
  for (let a of FREQS7) { if (a >= BAND_LO[2] && a < BAND_HI[2] - 1) clash = true; for (let b of FREQS7) if (a !== b && (near(b, 2 * a, 0.5) || Math.abs(a - b) < 1)) clash = true; }
  check('候補の周波数は、α の山（10 Hz）から 3 Hz 以上はなれ、たがいに 1 Hz 以上ちがい、どれも別の候補の 2 倍ではない', !clash && FREQS7.every((f) => Math.abs(f - 10) >= 3 && 2 * f < FS / 2));
  rngPush(74); let s = genNew7(), yy = genTrial7(s, 17, 6, 1000), sc = scoreAll7(yy); rngPop();
  check('点数は 0 以上で、強い信号（6 µV・17 Hz）では正しい候補の点数（' + fmtN(sc[2], 1) + ' µV²）がほかの 3 倍より大きい', sc.every((v) => v >= 0) && sc[2] > 3 * Math.max(sc[0], sc[1], sc[3]));
  let mk = (seed) => { rngPush(seed); let q = genNew7(), o = genTrial7(q, 15, 3, 300); rngPop(); return intHash([o]); };
  check('同じ種なら同じ記録（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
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
// ---- 高速フーリエ変換（基数 2）と、パワースペクトル（ウェルチ法：ハン窓、半分ずつ重ねて平均）
function fftInPlace(re, im) {          // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function segPsd(x, start, nseg, useHann) {   // 1 区間の片側パワースペクトル密度 [単位²/Hz]。全部の周波数で足して df をかけると、区間の 2 乗平均（窓の重みつき）
  let re = new Float64Array(nseg), im = new Float64Array(nseg), ws = 0;
  for (let i = 0; i < nseg; i++) { let w = useHann ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg) : 1; re[i] = x[start + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(nseg / 2 + 1);
  for (let k = 0; k <= nseg / 2; k++) p[k] = ((k === 0 || k === nseg / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (ws * FS);
  return p;
}
function welchPsd(x, nseg) {           // 長い記録を nseg 点の区間（半分ずつ重ねる）に分け、スペクトルを平均する。p[k] は周波数 k·FS/nseg
  let p = new Float64Array(nseg / 2 + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += nseg / 2) { let q = segPsd(x, s, nseg, true); for (let k = 0; k < p.length; k++) p[k] += q[k]; cnt++; }
  if (cnt) for (let k = 0; k < p.length; k++) p[k] /= cnt;
  return p;
}
function psdBand(p, nseg, f1, f2) {    // f1 ≤ f < f2 の帯域のパワー [単位²]（密度 × 周波数の刻み df の和）
  let df = FS / nseg, s = 0;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f < f2) s += p[k] * df; }
  return s;
}
function psdPeak(p, nseg, f1, f2) {    // f1〜f2 でいちばん強い周波数 [Hz]
  let df = FS / nseg, bk = -1;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f <= f2 && (bk < 0 || p[k] > p[bk])) bk = k; }
  return bk * df;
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
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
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
