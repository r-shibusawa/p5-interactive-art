// ============================================
// 14 信号を音で聞く ─ 合成した心電図・筋電図・脳波（模型、8 秒）を、3 つのやり方で音にする。
// ① そのまま：1 秒を 1 秒で鳴らす。筋電図（20〜450 Hz）はザーッと聞こえるが、心電図や脳波は周波数が低すぎてほとんど聞こえない。
// ② 速度を上げる：k 倍の速さで鳴らすと、周波数も k 倍になる（10 Hz のアルファ波 × 40 = 400 Hz）。
// ③ 音の高さに変える：値が大きいほど高い音（220〜880 Hz）にする。速さはそのまま
// 🔊 音が出ます。音量は小さめ（MASTER）。最初にキャンバスをクリック
// クリック / スペース 鳴らす・止める　1〜3 信号　← → 聞き方　↑↓ 速度 k　S 画像を保存
// ============================================

const SR14 = 16000, DUR14 = 8;             // ★ 音のサンプリング周波数（Hz）、信号の長さ（秒）
const SPEEDS14 = [5, 10, 20, 40, 80];      // ★ えらべる速度
const PITCH14 = [220, 880];                // ★ ③ の音の高さの範囲（Hz）
const NAMES14 = ['心電図（fs = 1000 Hz、mV）', '筋電図（fs = 1000 Hz、mV）', '脳波（fs = 250 Hz、µV）'], FSS14 = [1000, 1000, 250];
const WAYS14 = ['① そのまま（1 倍）', '② 速度を上げる', '③ 音の高さに変える'];
let src14 = 0, way14 = 0, si14 = 2, on14 = false, x14, aud14, psd14, frac14 = 0, t014 = 0, started14 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function synth14(k) {                      // k 番目の信号（模型）
  let fs = FSS14[k], n = fs * DUR14, o = new Float64Array(n);
  if (k === 0) return ecgWave(n, fs, beatTimes(DUR14, 70, 0.05, 14));
  if (k === 1) { let e = emgNoise(n, fs, 141); for (let i = 0; i < n; i++) { let ph = ((i / fs) % 2) / 2; o[i] = 0.5 * (0.05 + 0.95 * clampv(Math.min(ph - 0.1, 0.6 - ph) / 0.1, 0, 1)) * e[i]; } return o; }   // 2 秒ごとに力を入れる
  let e = eegNoise(n, fs, 142, 0.8); for (let i = 0; i < n; i++) o[i] = 15 * e[i]; return o;
}
function speedUp(x, fs, k) {               // k 倍の速さで鳴らす音（−0.9〜0.9）。あいだの値は直線でつなぐ
  let m = Math.max(1, Math.floor((x.length / fs / k) * SR14)), o = new Float64Array(m), pk = 1e-12, mean = meanOf(x);
  for (let v of x) pk = Math.max(pk, Math.abs(v - mean));
  for (let i = 0; i < m; i++) { let p = Math.min(x.length - 1.000001, (i * k * fs) / SR14), j = Math.floor(p), u = p - j; o[i] = (0.9 * ((1 - u) * x[j] + u * x[j + 1] - mean)) / pk; }
  return o;
}
function pitchMap(x, fs) {                 // 値 → 音の高さ（いちばん小さい値 = PITCH14[0]、いちばん大きい値 = PITCH14[1]、あいだは音程で等間隔）
  let lo = Infinity, hi = -Infinity; for (let v of x) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  let m = Math.floor((x.length / fs) * SR14), o = new Float64Array(m), ph = 0, oct = Math.log2(PITCH14[1] / PITCH14[0]);
  for (let i = 0; i < m; i++) { let p = Math.min(x.length - 1.000001, (i * fs) / SR14), j = Math.floor(p), u = p - j, v = (1 - u) * x[j] + u * x[j + 1]; ph += (2 * Math.PI * PITCH14[0] * Math.pow(2, (oct * (v - lo)) / Math.max(hi - lo, 1e-12))) / SR14; o[i] = 0.5 * Math.sin(ph); }
  return o;
}
function makeAudio14(x, fs, way, k) { return way === 2 ? pitchMap(x, fs) : speedUp(x, fs, way === 1 ? k : 1); }
function audioPsd(a) {                     // 音のスペクトル（長さを 2 のべきにそろえて FFT）
  let n = 1; while (n < a.length) n *= 2; let z = new Float64Array(n); z.set(a);
  return { p: periodogram(z, 0, n, SR14, null), n };
}
function fracAbove(ps, f0) { let t = 0, s = 0; for (let k = 1; k < ps.p.length; k++) { t += ps.p[k]; if ((k * SR14) / ps.n >= f0) s += ps.p[k]; } return t > 0 ? s / t : 0; }   // f0 より上にあるパワーの割合
function peakFreq(ps) { return (argMax(ps.p) * SR14) / ps.n; }
function rebuild14() {
  x14 = synth14(src14); aud14 = makeAudio14(x14, FSS14[src14], way14, SPEEDS14[si14]);
  psd14 = audioPsd(aud14); frac14 = fracAbove(psd14, 20);
  if (on14) play14();
}
function play14() { startAudio(); on14 = playSamples(aud14, SR14, true); started14 = audioCtx ? audioCtx.currentTime : 0; }
function speed14() { return way14 === 1 ? SPEEDS14[si14] : 1; }

function draw() {
  screenBg();
  hudTitle('信号を音で聞く：そのまま ／ 速度を上げる ／ 音の高さに変える', 'クリック / スペース 鳴らす・止める　1〜3 信号　← → 聞き方　↑↓ 速度 k = ' + SPEEDS14[si14] + '（② のとき）　S 画像を保存　🔊 音量は小さめ（MASTER = ' + MASTER + '）');
  let fs = FSS14[src14], lo = Infinity, hi = -Infinity; for (let v of x14) { lo = Math.min(lo, v); hi = Math.max(hi, v); } let pad = 0.1 * (hi - lo);
  let gA = { x: 70, y: 150, w: 1150, h: 170, x0: 0, x1: DUR14, y0: lo - pad, y1: hi + pad };
  plotAxes(gA, '時間（秒）', '信号（模型）：' + NAMES14[src14], [0, 2, 4, 6, 8], [+lo.toPrecision(2), 0, +hi.toPrecision(2)]);
  drawTrace(gA, x14, GREEN, 1.3, 0, x14.length, fs, 0);
  if (on14 && audioCtx) { let tp = ((audioCtx.currentTime - started14) * speed14()) % DUR14; stroke(...AMBER); strokeWeight(2); line(gX(gA, tp), gA.y, gX(gA, tp), gA.y + gA.h); }
  for (let k = 0; k < 3; k++) { let on = k === way14; panelBox(70 + k * 250, 380, 236, 40); note(WAYS14[k] + (k === 1 ? '（' + SPEEDS14[si14] + ' 倍）' : ''), 84 + k * 250, 405, on ? AMBER : DIMC, 14); if (on) { noFill(); stroke(...AMBER); strokeWeight(2); rect(70 + k * 250, 380, 236, 40, 6); } }
  note(on14 ? '♪ 鳴らしています（くり返し ' + fmtN(aud14.length / SR14, 2) + ' 秒）' : 'クリックかスペースで鳴らす', 840, 405, on14 ? GREEN : AMBER, 14);
  // ---- 下：音のスペクトル
  let gP = { x: 70, y: 480, w: 640, h: 220, x0: 5, x1: 8000, y0: -70, y1: 3, lx: true }, pm = 1e-30;
  for (let k = 1; k < psd14.p.length; k++) pm = Math.max(pm, psd14.p[k]);
  plotAxes(gP, '音の周波数（Hz）', '鳴らす音のスペクトル（いちばん大きい山を 0 dB）', [10, 20, 100, 1000, 8000], [-60, -40, -20, 0]);
  noStroke(); fill(ROSE[0], ROSE[1], ROSE[2], 36); rect(gP.x, gP.y, gX(gP, 20) - gP.x, gP.h); note('20 Hz より下はほぼ聞こえない', gP.x + 6, gP.y + gP.h - 10, ROSE, 12);
  let pts = [], lastX = -9, best = -999;
  for (let k = 1; k < psd14.p.length; k++) { let X = gX(gP, (k * SR14) / psd14.n), d = 10 * Math.log10(Math.max(psd14.p[k] / pm, 1e-12)); if (X - lastX < 1.5) { best = Math.max(best, d); continue; } if (lastX > 0) pts.push([lastX, gY(gP, best)]); lastX = X; best = d; }
  stroke(...GREEN); strokeWeight(1.4); polyline(pts);
  let tx = 760;
  note('聞き方：' + WAYS14[way14], tx, 500, INK, 15);
  if (way14 === 2) { note('値が大きいほど高い音：' + PITCH14[0] + ' Hz（いちばん小さい値）〜 ' + PITCH14[1] + ' Hz（いちばん大きい値）', tx, 530, DIMC, 13); note('波形の形が、メロディのような上がり下がりとして聞こえる', tx, 554, DIMC, 13); }
  else { note('音の周波数 = もとの周波数 × ' + speed14() + '　　8 秒の信号を ' + fmtN(DUR14 / speed14(), 2) + ' 秒で鳴らす', tx, 530, DIMC, 13); note(way14 === 0 ? 'もとの周波数帯のまま。低い成分は聞こえない' : '例：10 Hz のリズム → ' + 10 * speed14() + ' Hz の音', tx, 554, DIMC, 13); }
  note('20 Hz より上にあるパワー = ' + fmtN(100 * frac14, 1) + ' %', tx, 596, frac14 > 0.5 ? GREEN : ROSE, 16);
  note('いちばん強い周波数 = ' + fmtN(peakFreq(psd14), 0) + ' Hz', tx, 624, INK, 14);
  note('小さなスピーカーは 100 Hz より下の音をほとんど出せないので、', tx, 664, DIMC, 13);
  note('実際に聞こえる範囲はもっとせまい。音量は上げずに、聞き方を変えよう', tx, 686, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { if (on14) { stopSamples(); on14 = false; } else play14(); }
function keyPressed() {
  let ch = false;
  if (key === ' ') { if (on14) { stopSamples(); on14 = false; } else play14(); }
  if (key >= '1' && key <= '3') { src14 = +key - 1; ch = true; }
  if (key === RIGHT_ARROW) { way14 = (way14 + 1) % 3; ch = true; }
  if (key === LEFT_ARROW) { way14 = (way14 + 2) % 3; ch = true; }
  if (key === UP_ARROW) { si14 = Math.min(SPEEDS14.length - 1, si14 + 1); ch = true; }
  if (key === DOWN_ARROW) { si14 = Math.max(0, si14 - 1); ch = true; }
  if (key === 's' || key === 'S') saveCanvas('listen_to_signals', 'png');
  if (ch) rebuild14();
  return false;
}

// やってみよう
// 1. 3 つの信号を ① そのまま で聞きくらべよう。聞こえるのはどれ？「20 Hz より上にあるパワー」の数字とくらべよう
// 2. 脳波を ② で 40 倍にすると、アルファ波（10 Hz）は何 Hz の音になる？ 80 倍では？
// 3. 心電図を ③ で聞こう。R 波はどんな音？ 拍の間隔のゆらぎは聞き取れる？
// 4. ★ PITCH14 を [110, 1760] にすると、聞き分けやすくなる？ 耳は音の高さを「比」で感じる（シリーズ 52）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sn = new Float64Array(2000); for (let i = 0; i < 2000; i++) sn[i] = Math.sin((2 * Math.PI * 5 * i) / 250);   // 5 Hz、fs = 250 Hz、8 秒
  let a40 = speedUp(sn, 250, 40), f40 = peakFreq(audioPsd(a40)), a1 = speedUp(sn, 250, 1);
  check('5 Hz の正弦波を 40 倍の速さで鳴らすと 200 Hz の音になる（' + fmtN(f40, 1) + ' Hz、± 4 Hz）', near(f40, 200, 4));
  check('音の長さ = 8 秒 ÷ k（k = 40 で 0.2 秒 = 3200 点、k = 1 で 128000 点）', a40.length === 3200 && a1.length === 128000);
  let ok = true, cnt = 0;
  for (let s = 0; s < 3; s++) for (let w = 0; w < 3; w++) { let a = makeAudio14(synth14(s), FSS14[s], w, 20), pk = 0; for (let v of a) pk = Math.max(pk, Math.abs(v)); if (!(pk <= 0.9 + 1e-9 && pk >= 0.45)) ok = false; cnt++; }
  check('3 つの信号 × 3 つの聞き方：どの音も大きさが 0.45〜0.9 におさまる（1 をこえない）。全体の音量 MASTER ≤ 0.1', ok && cnt === 9 && MASTER <= 0.1);
  let st = new Float64Array(2000); for (let i = 1000; i < 2000; i++) st[i] = 1;   // 前半 0、後半 1
  let pm = pitchMap(st, 250), zc = (i0, n) => { let c = 0; for (let i = i0 + 1; i < i0 + n; i++) if ((pm[i - 1] < 0) !== (pm[i] < 0)) c++; return (c * SR14) / n / 2; };
  let fl = zc(16000, 32000), fh = zc(80000, 32000);
  check('③ 音の高さ：いちばん小さい値は ' + PITCH14[0] + ' Hz、いちばん大きい値は ' + PITCH14[1] + ' Hz（ゼロ交差で数えて ± 1 %）', near(fl, PITCH14[0], 0.01 * PITCH14[0]) && near(fh, PITCH14[1], 0.01 * PITCH14[1]));
  let e = synth14(0), fe1 = fracAbove(audioPsd(speedUp(e, 1000, 1)), 20), fe20 = fracAbove(audioPsd(speedUp(e, 1000, 20)), 20), fm = fracAbove(audioPsd(speedUp(synth14(1), 1000, 1)), 20);
  check('20 Hz より上のパワー：心電図はそのままだと半分以下（' + fmtN(100 * fe1, 0) + ' %）、20 倍にすると 90 % 以上（' + fmtN(100 * fe20, 0) + ' %）。筋電図はそのままで 95 % 以上', fe1 < 0.5 && fe20 > 0.9 && fm > 0.95);
  let g = synth14(2), fg = fracAbove(audioPsd(speedUp(g, 250, 1)), 20), fg40 = fracAbove(audioPsd(speedUp(g, 250, 40)), 20);
  check('脳波はそのままだとほとんど 20 Hz より下（' + fmtN(100 * fg, 0) + ' %）、40 倍で 90 % 以上が聞こえる帯に入る', fg < 0.2 && fg40 > 0.9);
  check('同じ信号・同じ聞き方なら、同じ音（ハッシュが一致）。聞き方を変えると変わる', intHash([makeAudio14(e, 1000, 1, 20)]) === intHash([makeAudio14(synth14(0), 1000, 1, 20)]) && intHash([makeAudio14(e, 1000, 1, 20)]) !== intHash([makeAudio14(e, 1000, 1, 40)]));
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
// ---- 2 次の IIR フィルタ（バイカッド）。係数は RBJ の式。y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
function bqMake(kind, fs, f0, Q) {     // kind = 'lp' ローパス / 'hp' ハイパス / 'bp' バンドパス（山の高さ 1）/ 'notch' ノッチ
  let w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), b0, b1, b2, a0 = 1 + al;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cw; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - al) / a0 };
}
function bqRun(c, x, warm) {           // 1 サンプルずつ計算（転置直接形 II）。warm = true なら、x[0] がずっと続いていたものとして始める
  let n = x.length, y = new Float64Array(n), z1 = 0, z2 = 0;
  if (warm && n) { let g = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2), y0 = g * x[0]; z1 = y0 - c.b0 * x[0]; z2 = z1 - c.b1 * x[0] + c.a1 * y0; }
  for (let i = 0; i < n; i++) { let v = x[i], o = c.b0 * v + z1; z1 = c.b1 * v - c.a1 * o + z2; z2 = c.b2 * v - c.a2 * o; y[i] = o; }
  return y;
}
function bqMag(c, f, fs) {             // 周波数 f での通しやすさ |H(f)|（上と同じ係数から計算）
  let w = (2 * Math.PI * f) / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- ほかの合成信号（模型）。どれも RMS = 1 にそろえて返すので、使う側で大きさ（mV・µV）を掛ける
function emgNoise(n, fs, seed) {       // 筋電図らしい雑音：白色雑音を 20 Hz〜（fs の 0.45 倍か 450 Hz）の帯だけ通す
  return unitRms(bqRun(bqMake('lp', fs, Math.min(450, 0.45 * fs), 0.707), bqRun(bqMake('hp', fs, 20, 0.707), whiteNoise(n, seed))));
}
function eegNoise(n, fs, seed, alpha) { // 脳波らしい信号：低い周波数ほど大きい雑音 + 10 Hz のアルファ波（alpha = 混ぜる強さ 0〜1）
  let w = bqRun(bqMake('hp', fs, 0.5, 0.707), bqRun(bqMake('lp', fs, 4, 0.5), whiteNoise(n, seed))), hi = bqRun(bqMake('lp', fs, 30, 0.707), whiteNoise(n, seed + 1));
  let al = unitRms(bqRun(bqMake('bp', fs, 10, 8), whiteNoise(n, seed + 2))); unitRms(w); unitRms(hi);
  let o = new Float64Array(n), a = alpha === undefined ? 0.6 : alpha;
  for (let i = 0; i < n; i++) o[i] = w[i] + 0.35 * hi[i] + 2 * a * al[i];
  return unitRms(o);
}
// ---- 高速フーリエ変換（基数 2。長さは 2 のべき）。re, im を書きかえる。X[k] = Σ x[n]·exp(−2πi·kn/N)
function fftInPlace(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        let ur = re[i + k], ui = im[i + k], vr = re[i + k + half] * cr - im[i + k + half] * ci, vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function hannWin(n) { let w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); return w; }
function periodogram(x, i0, n, fs, win) {   // x[i0 .. i0+n) のパワースペクトル密度（片側、単位² / Hz）。長さ n/2 + 1、k 番目の周波数は k·fs/n
  let re = new Float64Array(n), im = new Float64Array(n), ws = 0;
  for (let i = 0; i < n; i++) { let w = win ? win[i] : 1; re[i] = x[i0 + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) p[k] = ((k === 0 || k === n / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (fs * ws);
  return p;
}
// ---- 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
function intHash(arrs) {
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, playingSrc = null;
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
function stopSamples() { if (playingSrc) { try { playingSrc.stop(); } catch (e) {} playingSrc = null; } }
function playSamples(arr, sr, repeat) {   // −1〜1 の数の列を、1 秒あたり sr 個の速さでそのまま鳴らす（前の音は止める）
  stopSamples();
  if (!audioCtx || arr.length < 2) return false;   // 鳴らす準備（resume）が終わりしだい音が出る
  let buf = audioCtx.createBuffer(1, arr.length, clampv(sr, 8000, 96000)), d = buf.getChannelData(0);
  for (let i = 0; i < arr.length; i++) d[i] = clampv(arr[i], -1, 1);
  let src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = !!repeat; src.connect(masterOut); src.start(); playingSrc = src;
  return true;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
