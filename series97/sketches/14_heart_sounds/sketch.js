// ============================================
// 14 心音を聞く 🔊 ─ 心臓の「ドッ・クン」は弁が閉じるときの音。I 音 = 心室が縮み始めて、心房との間の弁が閉じる（QRS のすぐあと）。
// II 音 = 心室が血液を送り終えて、動脈との間の弁が閉じる（T 波の終わりごろ）。I 音から II 音までが収縮期、II 音から次の I 音までが拡張期。
// 音は「短い減衰振動」= sin(2πft) × e^(−t/τ) を 2 つ重ねて合成する（I 音は低く長め、II 音は少し高く短め）。本物の録音は使わない。
// 心拍数を上げると、収縮期より拡張期のほうが大きく縮む（Q 波から II 音までの時間 = 546 − 2.1 × 心拍数 [ms] という目安の式を使う）
// クリック 音を出す（音量は小さめ）　↑↓ 心拍数　H 音の高さ（聞きやすい高さ ⇔ 本物に近い低さ）　スペース 止める　S 画像を保存
// ============================================

const FSA14 = 8000;                      // 音を作る標本化周波数 [Hz]
const SOUND14 = [                        // ★ 音の成分：周波数 [Hz]、減衰の時定数 τ [s]、長さ [s]、大きさ
  { name: 'I 音', f: [50, 100], tau: 0.035, dur: 0.14, amp: 1.0 },
  { name: 'II 音', f: [70, 140], tau: 0.022, dur: 0.09, amp: 0.8 },
];
const Q_ON14 = -0.044;                   // Q 波の始まり（R の頂点から）[s]
const Q_TO_S1 = 0.060;                   // Q 波の始まりから I 音まで [s]
let hr14 = 66, pitch14 = 2, tNow14 = 0, paused14 = false;   // ★ 心拍数 [/分]、音の高さの倍率（1 = 本物に近い低さ）
let list14 = [], nextR14 = 0.6, bufs14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  bufs14 = [soundWave(0, pitch14), soundWave(1, pitch14)];
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 模型
function qToS2(hr) { return (546 - 2.1 * hr) / 1000; }             // Q 波の始まりから II 音まで [s]（目安の式）
function soundTimes(hr) { return [Q_ON14 + Q_TO_S1, Q_ON14 + qToS2(hr)]; }   // I 音・II 音の時刻（R の頂点から）[s]
function wavesFor(hr) {                  // 心拍数に合わせて T 波を動かす：QT = 0.394 × √(RR)（目安の式）
  let rr = 60 / hr, qt = 0.394 * Math.sqrt(rr), h = 0.09 * Math.sqrt(rr);
  return wavesWith({ T: { c: Q_ON14 + qt - h, h: h } });
}
function soundEnv(k, t) { let s = SOUND14[k]; return t < 0 || t > s.dur ? 0 : s.amp * (1 - Math.exp(-t / 0.004)) * Math.exp(-t / s.tau) * Math.min(1, (s.dur - t) / 0.01); }   // 音の包絡線
function soundAt(k, t, pitch) {          // 音の波形（−1〜1）：2 つの減衰振動の和
  let s = SOUND14[k]; return soundEnv(k, t) * (Math.sin(2 * Math.PI * s.f[0] * pitch * t) + 0.5 * Math.sin(2 * Math.PI * s.f[1] * pitch * t)) / 1.5;
}
function soundWave(k, pitch) {           // 鳴らすための数の列（FSA14 Hz）
  let n = Math.round(SOUND14[k].dur * FSA14), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = soundAt(k, i / FSA14, pitch);
  return out;
}
function mainFreq(arr) {                 // いちばん強い周波数 [Hz]（2048 点の FFT、きざみ 3.9 Hz）
  let n = 2048, re = new Float64Array(n), im = new Float64Array(n), best = 1, bp = 0;
  for (let i = 0; i < Math.min(n, arr.length); i++) re[i] = arr[i];
  fftRadix2(re, im);
  for (let k = 1; k < n / 2; k++) { let p = re[k] * re[k] + im[k] * im[k]; if (p > bp) { bp = p; best = k; } }
  return best * FSA14 / n;
}

function draw() {
  monitorBg();
  hudTitle('心音を聞く：I 音と II 音は、心電図のどこで鳴るか', 'クリック 音を出す（音量は小さめ）　↑↓ 心拍数　H 音の高さを切りかえ　スペース 止める／動かす　S 画像を保存');
  if (!paused14) {
    tNow14 += Math.min(deltaTime, 50) / 1000;
    while (nextR14 - tNow14 < 0.4) {     // 少し先の拍を用意し、音が出せるなら予約する
      let b = { t: nextR14, hr: hr14, wv: wavesFor(hr14), st: soundTimes(hr14) }; list14.push(b);
      if (audioOn()) for (let k = 0; k < 2; k++) playSamples(bufs14[k], FSA14, audioCtx.currentTime + (b.t + b.st[k] - tNow14));
      nextR14 += 60 / hr14;
    }
    while (list14.length && list14[0].t < tNow14 - 7) list14.shift();
  }
  // ---- 上：流れる心電図と心音図
  let span = 5, t0 = tNow14 - span, ga = { x: 70, y: 150, w: 800, h: 130, x0: t0, x1: tNow14, y0: -0.45, y1: 1.3 }, gb = { x: 70, y: 320, w: 800, h: 110, x0: t0, x1: tNow14, y0: -1.1, y1: 1.1 };
  plotAxes(ga, '', '心電図（II 誘導、模型）[mV]', [], [0, 1]);
  plotAxes(gb, '時間（5 秒ぶんが流れる）', '心音図（音の大きさ。模型）', [], [0]);
  let pts = [];
  for (let px = 0; px <= ga.w; px += 1.5) { let t = t0 + px / ga.w * span, v = 0; for (let b of list14) if (Math.abs(t - b.t) < 0.9) v += ecgBeat(t - b.t, 1, b.wv); pts.push([ga.x + px, gY(ga, v)]); }
  stroke(...GRNC); strokeWeight(2); polyline(pts);
  for (let b of list14) for (let k = 0; k < 2; k++) {
    let ts = b.t + b.st[k], col = k ? CYANC : AMBC; if (ts > tNow14 || ts + SOUND14[k].dur < t0) continue;
    stroke(...col); strokeWeight(1.5);
    for (let px = Math.max(0, (ts - t0) / span * gb.w); px <= Math.min(gb.w, (Math.min(ts + SOUND14[k].dur, tNow14) - t0) / span * gb.w); px += 1.5) { let e = soundEnv(k, t0 + px / gb.w * span - ts); line(gb.x + px, gY(gb, e), gb.x + px, gY(gb, -e)); }
    if (ts > t0 + 0.1) noteC(k ? 'II' : 'I', gX(gb, ts) + 8, gb.y + 16, col, 13);
  }
  // ---- 下：1 拍をくわしく
  let st = soundTimes(hr14), rr = 60 / hr14, wv = wavesFor(hr14), gc = { x: 70, y: 500, w: 800, h: 190, x0: -0.25, x1: 1.0, y0: -1.2, y1: 1.5 };
  plotAxes(gc, 'R の頂点からの時間 [s]', '1 拍をくわしく：緑 = 心電図 [mV]、下 = 心音の波形（高さ × ' + pitch14 + '）', [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1.0], [0, 1]);
  drawFn(gc, (t) => ecgBeat(t, 1, wv) + (t > rr - 0.3 ? ecgBeat(t - rr, 1, wv) : 0), GRNC, 2, 800);
  for (let k = 0; k < 2; k++) for (let rep = 0; rep < 2; rep++) {
    let ts = st[k] + rep * rr, col = k ? CYANC : AMBC, p2 = [];
    if (ts > gc.x1) continue;
    for (let i = 0; i <= 260; i++) { let t = i / 260 * SOUND14[k].dur; if (ts + t <= gc.x1) p2.push([gX(gc, ts + t), gY(gc, -0.75 + 0.42 * soundAt(k, t, pitch14))]); }
    stroke(...col); strokeWeight(1.5); polyline(p2);
    if (rep === 0) noteC(SOUND14[k].name, gX(gc, ts) + 26, gY(gc, -0.75) - 30, col, 13);
  }
  let yb = gc.y + 22, x1 = gX(gc, st[0]), x2 = gX(gc, st[1]), x3 = gX(gc, Math.min(gc.x1, st[0] + rr));
  stroke(...REDC); strokeWeight(3); line(x1, yb, x2, yb); stroke(...VIOC); line(x2, yb, x3, yb);
  noteC('収縮期 ' + fmtN((st[1] - st[0]) * 1000, 0) + ' ms', (x1 + x2) / 2, yb - 7, REDC, 13); noteC('拡張期 ' + fmtN((rr - (st[1] - st[0])) * 1000, 0) + ' ms', (x2 + x3) / 2, yb - 7, VIOC, 13);
  // ---- 右：数値
  let px0 = 910, py = 150, sys = st[1] - st[0], dia = rr - sys;
  panelBox(px0, py - 24, 340, 304);
  note('心拍数', px0 + 16, py + 2, DIMC, 13); note(hr14 + ' /分（1 拍 ' + fmtN(rr * 1000, 0) + ' ms）', px0 + 16, py + 30, INK, 22);
  note('R 波 → I 音', px0 + 16, py + 64, DIMC, 13); note(fmtN(st[0] * 1000, 0) + ' ms', px0 + 16, py + 90, AMBC, 20);
  note('R 波 → II 音', px0 + 176, py + 64, DIMC, 13); note(fmtN(st[1] * 1000, 0) + ' ms', px0 + 176, py + 90, CYANC, 20);
  note('1 拍のうち、収縮期と拡張期の割合', px0 + 16, py + 126, DIMC, 13);
  noStroke(); fill(...REDC); rect(px0 + 16, py + 138, 308 * sys / rr, 16); fill(...VIOC); rect(px0 + 16 + 308 * sys / rr, py + 138, 308 * dia / rr, 16);
  note('収縮期 ' + fmtN(100 * sys / rr, 0) + ' %', px0 + 16, py + 176, REDC, 14); noteR('拡張期 ' + fmtN(100 * dia / rr, 0) + ' %', px0 + 324, py + 176, VIOC, 14);
  note('音の高さ：I 音 ' + SOUND14[0].f[0] * pitch14 + '・' + SOUND14[0].f[1] * pitch14 + ' Hz', px0 + 16, py + 210, DIMC, 13);
  note('　　　　　II 音 ' + SOUND14[1].f[0] * pitch14 + '・' + SOUND14[1].f[1] * pitch14 + ' Hz', px0 + 16, py + 230, DIMC, 13);
  note(pitch14 === 1 ? '本物に近い低さ（ヘッドホン向き）' : '小さなスピーカーでも聞こえるよう 2 倍の高さ', px0 + 16, py + 254, DIMC, 13);
  note(audioOn() ? '♪ 音が出ています（全体の音量 ' + MASTER + '）' : 'クリックすると音が出ます（音量は小さめ）', px0, 470, audioOn() ? GRNC : AMBC, 15);
  note('I 音は QRS のすぐあと、II 音は T 波の', px0, 520, INK, 14); note('終わりごろ。心臓が縮んでいるのは、', px0, 544, INK, 14); note('その間（収縮期）。', px0, 568, INK, 14);
  note('心拍数が上がると、おもに拡張期が', px0, 604, DIMC, 13); note('短くなる（心臓が血液で満ちる時間）。', px0, 624, DIMC, 13);
  note('時刻の式は目安で、人や状態で変わる。', px0, 660, DIMC, 13);
  toyNote(); drawSelfTest();
}

function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === UP_ARROW) hr14 = clampv(hr14 + 4, 42, 138);
  if (key === DOWN_ARROW) hr14 = clampv(hr14 - 4, 42, 138);
  if (key === 'h' || key === 'H') { pitch14 = pitch14 === 1 ? 2 : 1; bufs14 = [soundWave(0, pitch14), soundWave(1, pitch14)]; }
  if (key === ' ') paused14 = !paused14;
  if (key === 's' || key === 'S') saveCanvas('heart_sounds', 'png');
  return false;
}

// やってみよう
// 1. 音を出して、心電図の R 波と「ドッ」（I 音）のどちらが先かを目と耳で確かめよう。「クン」（II 音）は T 波のどこ？
// 2. ↑ で心拍数を 66 から 122 に上げよう。収縮期と拡張期は、それぞれ何 ms 短くなった？ 割合はどう変わった？
// 3. H で本物に近い低さにすると、パソコンのスピーカーでは聞こえにくい。なぜ？ 聴診器はどんな工夫をしているだろう？
// 4. ★ SOUND14 の II 音の τ を 0.022 から 0.06 にすると、音はどう変わる？ 包絡線の式 e^(−t/τ) とくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let s60 = soundTimes(60), sys60 = s60[1] - s60[0], dia60 = 1 - sys60, s120 = soundTimes(120), sys120 = s120[1] - s120[0], dia120 = 0.5 - sys120;
  check('心拍数 60：R 波 → I 音 = 16 ms、I 音 → II 音 = 546 − 126 − 60 = 360 ms、拡張期 640 ms（手計算）', near(s60[0], 0.016, 1e-12) && near(sys60, 0.360, 1e-12) && near(dia60, 0.640, 1e-12));
  let order = true; for (let hr = 42; hr <= 138; hr += 4) { let s = soundTimes(hr), rr = 60 / hr; if (!(s[0] > 0 && s[1] > s[0] + 0.15 && s[1] + SOUND14[1].dur < rr + s[0])) order = false; }
  check('どの心拍数（42〜138）でも、R 波 → I 音 → II 音 → 次の I 音 の順で、音は重ならない', order);
  check('心拍数を 60 → 120 にすると、収縮期（−' + fmtN((sys60 - sys120) * 1000, 0) + ' ms）より拡張期（−' + fmtN((dia60 - dia120) * 1000, 0) + ' ms）のほうが 2 倍以上縮む', sys60 > sys120 && dia60 - dia120 > 2 * (sys60 - sys120));
  let okT = true; for (let hr = 50; hr <= 130; hr += 10) { let wv = wavesFor(hr), tw = wv[4], tEnd = tw.c + tw.h; if (!(Math.abs(soundTimes(hr)[1] - tEnd) < 0.04)) okT = false; }
  check('II 音は T 波の終わりから 40 ms 以内（心拍数 50〜130）', okT);
  let w1 = soundWave(0, 1), w2 = soundWave(1, 1), pk = 0, e1 = 0, e2 = 0;
  for (let i = 0; i < w1.length; i++) { pk = Math.max(pk, Math.abs(w1[i])); if (i < w1.length / 2) e1 += w1[i] * w1[i]; else e2 += w1[i] * w1[i]; }
  check('I 音の波形：0 から始まり 0 で終わる、最大は 1 以下、前半のエネルギーは後半の 5 倍以上（減衰振動）', w1[0] === 0 && Math.abs(w1[w1.length - 1]) < 0.01 && pk > 0.2 && pk <= 1 && e1 > 5 * e2);
  let f1 = mainFreq(w1), f2 = mainFreq(w2), f1h = mainFreq(soundWave(0, 2));
  check('いちばん強い周波数：I 音 ' + fmtN(f1, 0) + ' Hz（50 ± 12）、II 音 ' + fmtN(f2, 0) + ' Hz（70 ± 14）。II 音のほうが高い。高さ × 2 で 2 倍', near(f1, 50, 12) && near(f2, 70, 14) && f2 > f1 && near(f1h, 2 * f1, 16));
  check('II 音は I 音より短い（時定数 22 ms と 35 ms）。全体の音量は 0.1 以下', SOUND14[1].tau < SOUND14[0].tau && SOUND14[1].dur < SOUND14[0].dur && MASTER <= 0.1);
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function audioOn() { return !!audioCtx && audioCtx.state === 'running'; }
function playSamples(arr, fs, when) {   // 数の列 arr（−1〜1、fs Hz）を、時刻 when（audioCtx の時計）に鳴らす
  if (!audioOn()) return;
  let buf = audioCtx.createBuffer(1, arr.length, audioCtx.sampleRate), ch = buf.getChannelData(0), ratio = fs / audioCtx.sampleRate;
  for (let i = 0; i < ch.length; i++) { let p = i * ratio, k = Math.floor(p); ch[i] = k + 1 < arr.length ? arr[k] + (arr[k + 1] - arr[k]) * (p - k) : 0; }
  let src = audioCtx.createBufferSource(); src.buffer = buf; src.connect(masterOut); src.start(Math.max(audioCtx.currentTime, when || 0));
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
