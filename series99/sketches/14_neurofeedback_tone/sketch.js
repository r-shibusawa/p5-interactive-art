// ============================================
// 14 リズムを音で返す 🔊 ─ ニューロフィードバックの模型。脳波の α の強さを、その場で音にして本人に返すしくみ。
// ここでは本物の脳波は測らない：マウスの高さを「リラックスの度合い」の代わりにして、合成の脳波の α の量を変える。
// 合成の脳波 → 8〜13 Hz の帯域通過フィルタ → 2 乗して約 1 秒でならす → α の強さ（RMS）→ 音の高さ（または大きさ）
// α が目標の線をこえているあいだ、2 秒ごとに小さなベルが鳴る。ならす時間が長いほど、音は遅れてついてくる
// クリック 音を始める　マウスの上下 リラックスの度合い　M 高さ／大きさで返す　↑↓ 目標の線　← → ならす時間　Q 音を消す　R 最初から
// ============================================

const TH_START = 24;                     // ★ 目標の線 [µV]（α の RMS）
const TAU_START = 1.0;                   // ★ ならす時間（時定数）[秒]
const BG14 = 6;                          // ★ 背景ノイズ [µV]
const NBUF14 = 1000, NHIST14 = 600;      // 波形 4 秒、α の強さの記録 30 秒（1 秒に 20 点）
let relax14 = 0.3, target14 = TH_START, tau14 = TAU_START, byPitch14 = true, muted14 = false;
let sig14 = null, est14 = null, eegBuf14 = null, alpBuf14 = null, hist14 = [], acc14 = 0, cnt14 = 0, above14 = 0, lastBell14 = 0;
let osc14 = null, oscGain14 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 模型：リラックスの度合い r（0〜1）→ α と β の量
function alphaUv(r) { return 6 + 34 * clampv(r, 0, 1); }               // α：6〜40 µV（r が大きいほど強い）
function betaUv(r) { return 12 - 7 * clampv(r, 0, 1); }                // β：12〜5 µV
function sigNew() { return { a: bandRhythm(2), b: bandRhythm(3), p: pinkNew() }; }
function sigStep(s, r) { return alphaUv(r) * rhythmStep(s.a) + betaUv(r) * rhythmStep(s.b) + BG14 * pinkStep(s.p); }
// ---- α の強さを推定：帯域通過 → 2 乗 → 1 次のならし（時定数 tau）→ 平方根
// ならしは指数移動平均：1 点（1/FS = 1/250 秒）ごとに、差の 1/(FS·tau) を足す。決まった刻みの離散時間の計算で、微分方程式の積分器は使っていない
function estNew() { return { f: bqMake('bp', 10, 2), ms: 0, y: 0 }; }
function estStep(e, x, tau) { e.y = bqStep(e.f, x); e.ms += (e.y * e.y - e.ms) / (FS * tau); return Math.sqrt(e.ms); }
// ---- α の強さ → 音
function toneHz(a) { return 220 * Math.pow(2, 1.5 * clampv((a - 5) / 35, 0, 1)); }   // 220 Hz（ラ）から 1 オクターブ半上まで
function toneVol(a) { return clampv((a - 5) / 35, 0, 1); }                           // 0〜1（このあと全体の音量 MASTER がかかる）
function resetAll() {
  seedRng(1400); sig14 = sigNew(); est14 = estNew(); relax14 = 0.3; target14 = TH_START; tau14 = TAU_START;
  eegBuf14 = new Float64Array(NBUF14); alpBuf14 = new Float64Array(NBUF14); hist14 = []; cnt14 = 0; above14 = 0;
}
function stepAll() {
  let x = sigStep(sig14, relax14), a = estStep(est14, x, tau14);
  eegBuf14.copyWithin(0, 1); eegBuf14[NBUF14 - 1] = x; alpBuf14.copyWithin(0, 1); alpBuf14[NBUF14 - 1] = est14.y;
  if (++cnt14 % 12 === 0) { hist14.push(a); if (hist14.length > NHIST14) hist14.shift(); }
  if (a >= target14) above14 += 1 / FS;
  return a;
}

function draw() {
  nightBg();
  hudTitle('リズムを音で返す：α の強さ → 音（ニューロフィードバックの模型）', 'クリック 音を始める　マウスの上下 リラックスの度合い　M 高さ／大きさで返す　↑↓ 目標の線　← → ならす時間　Q 音を消す　R 最初から');
  let want = clampv(1 - (mouseY - 130) / Math.max(100, height - 230), 0, 1);
  if (mouseX > 0 || mouseY > 0) relax14 += (want - relax14) * 0.08;
  acc14 += (FS * Math.min(deltaTime, 100)) / 1000; let a = Math.sqrt(est14.ms);
  while (acc14 >= 1) { a = stepAll(); acc14 -= 1; }
  let hz = byPitch14 ? toneHz(a) : 330, vol = byPitch14 ? 0.5 : toneVol(a), on = a >= target14;
  updateTone(hz, muted14 ? 0 : vol);
  if (on && millis() - lastBell14 > 2000) { lastBell14 = millis(); if (!muted14) playTone(880, 0.5, 0.5, 'sine'); }
  // ---- 左：「リラックスの度合い」のつまみ（マウスの高さ）
  let sx = 70, sy = 130, sh = Math.max(100, height - 230);
  stroke(...LINEC); strokeWeight(8); line(sx, sy, sx, sy + sh);
  stroke(...LAV); line(sx, sy + sh * (1 - relax14), sx, sy + sh);
  noStroke(); fill(...INK); ellipse(sx, sy + sh * (1 - relax14), 22, 22);
  textAlign(CENTER, BASELINE); textSize(12); fill(...DIMC); text('リラックス', sx, sy - 24); text('（模型のつまみ）', sx, sy - 8); text('緊張', sx, sy + sh + 22);
  // ---- 中：波形と α の強さ
  let x0 = 170, w = Math.min(640, width - 560), uvpp = 2.6;
  note('合成の脳波（4 秒）　α ' + fmtN(alphaUv(relax14), 0) + ' µV・β ' + fmtN(betaUv(relax14), 0) + ' µV・背景 ' + BG14 + ' µV を混ぜたもの', x0, 126, INK, 13);
  stroke(...LINEC); strokeWeight(1); line(x0, 190, x0 + w, 190); traceRow(eegBuf14, x0, 190, w, uvpp, INK, 1.3);
  note('8〜13 Hz の帯域通過フィルタを通したあと（α だけ）', x0, 270, INK, 13);
  stroke(...LINEC); strokeWeight(1); line(x0, 330, x0 + w, 330); traceRow(alpBuf14, x0, 330, w, uvpp, LAV, 1.3);
  scaleBar(x0 + w - 110, 400, 50, uvpp, 1, w / 4);
  let g = { x: x0 + 30, y: 450, w: w - 30, h: Math.max(120, height - 450 - 110), x0: 0, x1: NHIST14 - 1, y0: 0, y1: 50 };
  plotAxes(g, '時間（右はしが今、横は 30 秒）', 'α の強さ [µV]（RMS、ならす時間 ' + fmtN(tau14, 1) + ' 秒）', [], [0, 25, 50]);
  noStroke(); fill(ORANGE[0], ORANGE[1], ORANGE[2], 30); rect(g.x, g.y, g.w, gY(g, target14) - g.y);
  stroke(...ORANGE); strokeWeight(1.5); line(g.x, gY(g, target14), g.x + g.w, gY(g, target14));
  noStroke(); fill(...ORANGE); textSize(12); textAlign(RIGHT, BOTTOM); text('目標 ' + target14 + ' µV', g.x + g.w - 6, gY(g, target14) - 3);
  let xs = hist14.map((v, i) => NHIST14 - hist14.length + i); drawCurve(g, hist14, LAV, 2, xs);
  // ---- 右：音のようす
  let rx = x0 + w + 70, cx = rx + 150, cy = 280, rad = 30 + 2.6 * a;
  noStroke(); fill(on ? ORANGE[0] : LAV[0], on ? ORANGE[1] : LAV[1], on ? ORANGE[2] : LAV[2], 60); ellipse(cx, cy, 2 * rad + 26, 2 * rad + 26);
  fill(...(on ? ORANGE : LAV)); ellipse(cx, cy, 2 * rad, 2 * rad);
  fill(...NIGHT); textAlign(CENTER, CENTER); textSize(22); text(fmtN(a, 0) + ' µV', cx, cy);
  let ty = 450;
  note('返し方（M で切りかえ）：' + (byPitch14 ? '音の高さ' : '音の大きさ'), rx, ty, INK, 15);
  note('今の音：' + fmtN(hz, 0) + ' Hz、大きさ ' + fmtN(vol, 2) + (muted14 ? '（消音中）' : ''), rx, ty + 26, INK, 14);
  note(audioCtx && audioCtx.state === 'running' ? '音：出ています（全体の音量 ' + MASTER + '）' : '音：キャンバスをクリックすると始まります', rx, ty + 52, audioCtx && audioCtx.state === 'running' ? OKC : ORANGE, 14);
  note('目標をこえていた時間：' + fmtN(above14, 1) + ' 秒' + (on ? '　● 今こえている' : ''), rx, ty + 86, on ? ORANGE : INK, 14);
  note('学習用・医療用ではありません', rx, ty + 124, ORANGE, 14);
  note('本物の脳波は測っていません。マウスの高さが', rx, ty + 148, DIMC, 13);
  note('「リラックスの度合い」の代わりです（合成の信号）', rx, ty + 168, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === 'm' || key === 'M') byPitch14 = !byPitch14;
  if (key === UP_ARROW) target14 = Math.min(40, target14 + 2);
  if (key === DOWN_ARROW) target14 = Math.max(8, target14 - 2);
  if (key === RIGHT_ARROW) tau14 = Math.min(4, tau14 * 2);
  if (key === LEFT_ARROW) tau14 = Math.max(0.25, tau14 / 2);
  if (key === 'q' || key === 'Q') muted14 = !muted14;
  if (key === 'r' || key === 'R') { resetAll(); byPitch14 = true; muted14 = false; }
  return false;
}
function updateTone(hz, vol) {           // 鳴りつづける 1 つの音（サイン波）の高さと大きさを、なめらかに変える
  if (!audioCtx || audioCtx.state !== 'running') return;
  if (!osc14) {
    osc14 = audioCtx.createOscillator(); osc14.type = 'sine'; oscGain14 = audioCtx.createGain(); oscGain14.gain.value = 0;
    osc14.connect(oscGain14); oscGain14.connect(masterOut); osc14.start();
  }
  let now = audioCtx.currentTime;
  osc14.frequency.setTargetAtTime(clampv(hz, 100, 1000), now, 0.05); oscGain14.gain.setTargetAtTime(clampv(vol, 0, 1), now, 0.05);
}

// やってみよう
// 1. マウスをゆっくり上げ下げして、音の高さがどのくらい遅れてついてくるか聞こう。← → でならす時間を変えると？
// 2. ならす時間を 0.25 秒にすると、マウスを動かさなくても音がふらつく。なぜ？（α の波そのものが、強くなったり弱くなったりしている）
// 3. M で「大きさで返す」にしよう。高さと大きさ、どちらが変化に気づきやすい？
// 4. ★ toneHz の 1.5（オクターブ）を 3 にすると？ ★ estNew の Q = 2 を 8 にすると、推定はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let mono = true, inr = true;
  for (let k = 0; k < 10; k++) { if (!(alphaUv((k + 1) / 10) > alphaUv(k / 10) && betaUv((k + 1) / 10) < betaUv(k / 10))) mono = false; }
  for (let a = 0; a <= 60; a += 0.5) { let f = toneHz(a), v = toneVol(a); if (!(f >= 220 - 1e-9 && f <= 660 && v >= 0 && v <= 1 && toneHz(a + 0.5) >= f)) inr = false; }
  check('模型：リラックスの度合いが上がると α は増え、β は減る（α ' + alphaUv(0) + ' → ' + alphaUv(1) + ' µV）', mono && alphaUv(0) === 6 && alphaUv(1) === 40);
  check('音の高さは α とともに上がり、いつも 220〜660 Hz。大きさは 0〜1、全体の音量は 0.1 以下', inr && near(toneHz(40), 220 * Math.pow(2, 1.5), 1e-9) && MASTER <= 0.1);
  let run = (r, sec, seed) => { rngPush(seed); let s = sigNew(), e = estNew(), a = 0, sm = 0, c = 0; for (let i = 0; i < sec * FS; i++) { a = estStep(e, sigStep(s, r), 1); if (i >= 5 * FS) { sm += a; c++; } } rngPop(); return sm / c; };
  let hi = run(0.9, 40, 3), lo = run(0.1, 40, 3);
  check('α の強さの推定が、決めた量の ±20 % 以内（r = 0.9：推定 ' + fmtN(hi, 1) + ' µV、決めた量 ' + fmtN(alphaUv(0.9), 1) + ' µV）', Math.abs(hi - alphaUv(0.9)) < 0.2 * alphaUv(0.9));
  check('リラックスの度合いが高いほうが、推定も大きい（r = 0.1：' + fmtN(lo, 1) + ' µV、r = 0.9：' + fmtN(hi, 1) + ' µV、2 倍以上）', hi > 2 * lo && lo > 0);
  let lag = (tau) => { rngPush(9); let s = sigNew(), e = estNew(), t63 = -1, a0 = 0; for (let i = 0; i < 20 * FS; i++) a0 = estStep(e, sigStep(s, 0), tau); for (let i = 0; i < 20 * FS && t63 < 0; i++) { let a = estStep(e, sigStep(s, 1), tau); if (a > a0 + 0.63 * (alphaUv(1) * 0.9 - a0)) t63 = i / FS; } rngPop(); return t63; };
  let l1 = lag(0.5), l2 = lag(4);
  check('ならす時間が長いほど、音は遅れる（度合いを 0 → 1 に変えてから 63 % に届くまで：0.5 秒なら ' + fmtN(l1, 1) + ' 秒、4 秒なら ' + fmtN(l2, 1) + ' 秒）', l1 > 0 && l2 > 2 * l1 && l2 < 15);
  let mk = (seed) => { rngPush(seed); let s = sigNew(), o = []; for (let i = 0; i < 300; i++) o.push(sigStep(s, 0.5)); rngPop(); return intHash([o]); };
  check('同じ種なら同じ信号（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(2) === mk(2) && mk(2) !== mk(3));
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの短い音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
