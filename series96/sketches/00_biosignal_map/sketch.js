// ============================================
// 00 生体信号の地図 ─ からだが出す電気の信号を、「大きさ（µV〜mV）× 周波数帯（Hz）」の両対数の図に置く。
// 心電図・脳波・筋電図・眼電図・神経の活動電位。箱の位置は教科書に書かれる目安の値。選ぶと、その信号の合成波形（模型）が下に流れ、
// 実際に作った波形の大きさ（山から谷まで）と、パワーのうち箱の周波数帯に入っている割合を数える。信号はすべてコードで合成したもの
// 1〜5 か クリック 信号を選ぶ　スペース 止める／動かす　N 乱数の種を変える　S 画像を保存
// ============================================

const SIGS00 = [                          // ★ 大きさは mV、周波数は Hz。fLo = 0 は「直流（DC）から」。fs = 合成するときのサンプリング周波数、n = 点の数、win = 表示する秒数
  { name: '心電図（ECG）', src: '心臓の筋肉の興奮。約 1 mV', aLo: 0.5, aHi: 4, fLo: 0.05, fHi: 150, fs: 1000, n: 8192, win: 4, at: [0.06, 5.6] },
  { name: '脳波（EEG）', src: '大脳皮質の神経細胞の集まり。頭皮の上で 10〜100 µV', aLo: 0.01, aHi: 0.1, fLo: 0.5, fHi: 100, fs: 250, n: 4096, win: 4, at: [0.6, 0.0052] },
  { name: '筋電図（表面 EMG）', src: '骨格筋の活動電位の重なり。0.1〜5 mV', aLo: 0.1, aHi: 5, fLo: 20, fHi: 500, fs: 1000, n: 8192, win: 3, at: [24, 7.2] },
  { name: '眼電図（EOG）', src: '眼球の前後の電位差。目が動くと変わる。0.05〜3.5 mV', aLo: 0.05, aHi: 3.5, fLo: 0, fHi: 50, fs: 250, n: 8192, win: 8, at: [0.012, 0.027] },
  { name: '神経の活動電位（細胞内）', src: '膜をはさんで約 100 mV、幅 約 1 ms', aLo: 50, aHi: 130, fLo: 10, fHi: 5000, fs: 20000, n: 4096, win: 0.04, at: [10, 185] },
];
const MAP00 = { x: 70, y: 130, w: 640, h: 350, x0: 0.01, x1: 10000, y0: 0.001, y1: 1000, lx: true, ly: true };
function col00(k) { return [GREEN, CYAN, AMBER, ROSE, INK][k]; }   // 信号ごとの色
let sel00 = 0, seed00 = 1, run00 = true, tNow00 = 0, cur00 = null, psd00 = null, stat00 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  choose00(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function apShape(ms) {                    // 活動電位の形の模型（mV、静止 −70 mV からの変化）。しくみ（イオンチャネル）はシリーズ 98
  let up = 100 * Math.exp(-0.5 * (ms / (ms < 0 ? 0.18 : 0.38)) ** 2), ah = ms > 0 ? -12 * Math.exp(-0.5 * ((ms - 2.2) / 1.0) ** 2) : 0;
  return up + ah;
}
function synth00(k, seed) {               // k 番目の信号を合成（mV）。乱数はすべて種つき
  let s = SIGS00[k], n = s.n, fs = s.fs, o = new Float64Array(n);
  if (k === 0) return ecgWave(n, fs, beatTimes(n / fs, 66, 0.04, seed));
  if (k === 1) { let e = eegNoise(n, fs, 100 + seed, 0.6); for (let i = 0; i < n; i++) o[i] = 0.012 * e[i]; return o; }   // RMS 12 µV
  if (k === 2) { let e = emgNoise(n, fs, 200 + seed); for (let i = 0; i < n; i++) { let ph = ((i / fs) % 1.5) / 1.5, env = 0.06 + 0.94 * clampv(Math.min(ph - 0.15, 0.7 - ph) / 0.08, 0, 1); o[i] = 0.5 * env * e[i]; } return o; }   // 1.5 秒ごとに力を入れる
  if (k === 3) {                          // 目が左右に飛ぶ（サッカード）：角度 1° あたり約 16 µV、0.5〜1.6 秒ごとに新しい向き
    rngPush(300 + seed); let lv = 0, next = 0;
    for (let i = 0; i < n; i++) { if (i >= next) { lv = 0.016 * rndRange(-20, 20); next = i + Math.floor(fs * rndRange(0.5, 1.6)); } o[i] = lv; }
    rngPop(); return bqRun(bqMake('lp', fs, 25, 0.6), o, true);
  }
  rngPush(400 + seed); let ts = [], t = 4; while (t < (1000 * n) / fs) { ts.push(t); t += rndRange(7, 13); } rngPop();   // 7〜13 ms ごとに 1 発
  for (let i = 0; i < n; i++) { let ms = (1000 * i) / fs, v = -70; for (let tk of ts) if (Math.abs(ms - tk) < 8) v += apShape(ms - tk); o[i] = v; }
  return o;
}
function measure00(k, x) {                // 山から谷までの大きさ（mV）と、パワーのうち箱の周波数帯に入る割合（直流は fLo = 0 のときだけ数える）
  let s = SIGS00[k], lo = Infinity, hi = -Infinity, m = meanOf(x); for (let v of x) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  let y = new Float64Array(s.n); for (let i = 0; i < s.n; i++) y[i] = x[i] - (s.fLo > 0 ? m : 0);
  let p = periodogram(y, 0, s.n, s.fs, null), tot = 0, inb = 0;
  for (let j = 0; j < p.length; j++) { let f = (j * s.fs) / s.n; tot += p[j]; if (f >= s.fLo && f <= s.fHi) inb += p[j]; }
  return { pp: hi - lo, frac: tot > 0 ? inb / tot : 0, p };
}
function choose00(k) { sel00 = k; cur00 = synth00(k, seed00); stat00 = measure00(k, cur00); psd00 = stat00.p; tNow00 = 0; }
function boxOf(s) { let x1 = gX(MAP00, Math.max(s.fLo, MAP00.x0)), x2 = gX(MAP00, s.fHi), y1 = gY(MAP00, s.aHi), y2 = gY(MAP00, s.aLo); return [x1, y1, x2 - x1, y2 - y1]; }
function amp00(v) { return v < 0.1 ? fmtN(v * 1000, 0) + ' µV' : fmtN(v, v < 10 ? 2 : 0) + ' mV'; }

function draw() {
  screenBg();
  hudTitle('生体信号の地図：大きさ × 周波数帯', '1〜5 か クリック 信号を選ぶ　スペース 止める／動かす　N 乱数の種 = ' + seed00 + '　S 画像を保存　（波形はすべてコードで合成した模型）');
  let s = SIGS00[sel00], sc0 = col00(sel00);
  plotAxes(MAP00, '周波数（Hz）', '大きさ（mV）　0.001 mV = 1 µV', [0.01, 0.1, 1, 10, 100, 1000, 10000], [0.001, 0.01, 0.1, 1, 10, 100, 1000]);
  for (let f of [50, 60]) { stroke(AMBER[0], AMBER[1], AMBER[2], 120); strokeWeight(1); line(gX(MAP00, f), MAP00.y, gX(MAP00, f), MAP00.y + MAP00.h); }
  note('電源のハム 50 / 60 Hz', gX(MAP00, 60) + 6, MAP00.y + MAP00.h - 10, AMBER, 12);
  for (let k = 0; k < SIGS00.length; k++) {
    let q = SIGS00[k], b = boxOf(q), on = k === sel00, qc = col00(k);
    stroke(...qc); strokeWeight(on ? 2.5 : 1); fill(qc[0], qc[1], qc[2], on ? 70 : 22); rect(b[0], b[1], b[2], b[3], 4);
    note((k + 1) + ' ' + q.name + (q.fLo === 0 ? '　直流〜' : ''), gX(MAP00, q.at[0]), gY(MAP00, q.at[1]), on ? qc : DIMC, 13);
  }
  // ---- 右：選んだ信号の説明と、作った波形のスペクトル
  let rx = 770;
  note((sel00 + 1) + ' ' + s.name, rx, 140, sc0, 18);
  note(s.src, rx, 166, INK, 13);
  note('教科書の目安：大きさ ' + amp00(s.aLo) + ' 〜 ' + amp00(s.aHi) + '　周波数 ' + (s.fLo === 0 ? '直流' : s.fLo + ' Hz') + ' 〜 ' + s.fHi + ' Hz', rx, 192, DIMC, 13);
  note('合成した波形：fs = ' + s.fs + ' Hz、' + s.n + ' 点（' + fmtN(s.n / s.fs, s.n / s.fs < 1 ? 3 : 1) + ' 秒）', rx, 218, DIMC, 13);
  note('山から谷まで ' + amp00(stat00.pp) + '　　帯の中のパワー ' + fmtN(100 * stat00.frac, 1) + ' %', rx, 244, INK, 14);
  let pm = 1e-30; for (let j = 1; j < psd00.length; j++) pm = Math.max(pm, psd00[j]);
  let gP = { x: rx + 40, y: 300, w: 420, h: 180, x0: 0.01, x1: 10000, y0: -60, y1: 3, lx: true };
  plotAxes(gP, '周波数（Hz）', 'パワースペクトル（いちばん大きい山を 0 dB）　色の帯 = 箱の周波数帯', [0.01, 1, 100, 10000], [-60, -40, -20, 0]);
  noStroke(); fill(sc0[0], sc0[1], sc0[2], 30); rect(gX(gP, Math.max(s.fLo, gP.x0)), gP.y, gX(gP, s.fHi) - gX(gP, Math.max(s.fLo, gP.x0)), gP.h);
  let pts = [], lastX = -9, best = -999;   // 画面の同じ列に入る点は、いちばん大きいものだけ描く
  for (let j = 1; j < psd00.length; j++) { let X = gX(gP, (j * s.fs) / s.n), d = 10 * Math.log10(Math.max(psd00[j] / pm, 1e-12)); if (X - lastX < 1.5) { best = Math.max(best, d); continue; } if (lastX > 0) pts.push([lastX, gY(gP, best)]); lastX = X; best = d; }
  stroke(...sc0); strokeWeight(1.4); polyline(pts);
  // ---- 下：波形
  if (run00) tNow00 = (tNow00 + deltaTime / 1000 * (s.win / 4)) % Math.max(1e-6, s.n / s.fs - s.win);
  let nW = Math.floor(s.win * s.fs), i0 = Math.min(s.n - nW, Math.floor(tNow00 * s.fs)), t0 = i0 / s.fs, micro = s.aHi <= 0.1, ms = s.win < 1, sc = micro ? 1000 : 1;
  let lo = Infinity, hi = -Infinity; for (let v of cur00) { lo = Math.min(lo, v); hi = Math.max(hi, v); } let pad = 0.12 * (hi - lo);
  let gW = { x: 70, y: 560, w: 1150, h: 150, x0: t0, x1: t0 + s.win, y0: lo - pad, y1: hi + pad }, tk = [];
  for (let j = 0; j <= 4; j++) { let v = Math.ceil((t0 + 1e-9) / (s.win / 4)) * (s.win / 4) + j * (s.win / 4); if (v <= t0 + s.win) tk.push(v); }
  let yt = [lo, (lo + hi) / 2, hi];
  plotAxes({ ...gW, x0: t0 * (ms ? 1000 : 1), x1: (t0 + s.win) * (ms ? 1000 : 1), y0: gW.y0 * sc, y1: gW.y1 * sc }, '時間（' + (ms ? 'ms' : '秒') + '）', s.name + ' の合成波形（' + (micro ? 'µV' : 'mV') + '）' + (sel00 === 4 ? '　静止 −70 mV から +30 mV 近くまで' : ''), tk.map((v) => +(v * (ms ? 1000 : 1)).toFixed(3)), yt.map((v) => +(v * sc).toPrecision(2)));
  drawTrace(gW, cur00, sc0, 1.5, i0, nW, s.fs, t0);
  drawSelfTest();
}
function mousePressed() {
  let best = -1, area = Infinity;
  for (let k = 0; k < SIGS00.length; k++) { let b = boxOf(SIGS00[k]); if (mouseX >= b[0] && mouseX <= b[0] + b[2] && mouseY >= b[1] && mouseY <= b[1] + b[3] && b[2] * b[3] < area) { best = k; area = b[2] * b[3]; } }
  if (best >= 0) choose00(best);
}
function keyPressed() {
  if (key >= '1' && key <= '5') choose00(+key - 1);
  if (key === ' ') run00 = !run00;
  if (key === 'n' || key === 'N') { seed00 = (seed00 % 99) + 1; choose00(sel00); }
  if (key === 's' || key === 'S') saveCanvas('biosignal_map', 'png');
  return false;
}

// やってみよう
// 1. いちばん小さい信号はどれ？ 心電図の何分の 1 くらい？（たて軸は 1 目もりで 10 倍）
// 2. 電源のハム（50 / 60 Hz）の線は、どの信号の箱を通っている？ ハムがやっかいな理由を説明しよう
// 3. 筋電図と心電図は周波数帯が重なっている。胸の心電図に腕の力みが混ざると、フィルタで分けられるだろうか（03 と 06 へ）
// 4. ★ SIGS00 に自分で調べた信号（たとえば 胃電図）を 1 行足してみよう。合成波形は synth00 に 1 行足す

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let xs = SIGS00.map((s, k) => synth00(k, 1)), ms = xs.map((x, k) => measure00(k, x));
  check('5 つの合成波形の大きさ（山から谷まで）が、どれも自分の箱の範囲に入っている', ms.length === 5 && ms.every((m, k) => m.pp >= SIGS00[k].aLo && m.pp <= SIGS00[k].aHi));
  check('5 つとも、パワーの 90 % 以上が箱の周波数帯の中にある（最小 ' + fmtN(100 * Math.min(...ms.map((m) => m.frac)), 1) + ' %）', ms.every((m) => m.frac >= 0.9 && m.frac <= 1 + 1e-9));
  check('脳波の箱の上（100 µV）は心電図の箱の下（0.5 mV）より小さく、活動電位は心電図の 10 倍以上', SIGS00[1].aHi < SIGS00[0].aLo && ms[4].pp > 10 * ms[0].pp);
  let d1 = gX(MAP00, 1) - gX(MAP00, 0.1), d2 = gX(MAP00, 1000) - gX(MAP00, 100), e1 = gY(MAP00, 0.01) - gY(MAP00, 0.1);
  check('両対数の図：10 倍はどこでも同じ長さ（横 ' + fmtN(d1, 1) + ' px）', near(d1, d2, 1e-9) && near(d1, MAP00.w / 6, 1e-9) && near(e1, MAP00.h / 6, 1e-9));
  let nb = beatTimes(8.192, 66, 0.04, 1).length, cnt = 0; for (let i = 1; i < 8191; i++) if (xs[0][i] > 0.6 && xs[0][i] >= xs[0][i - 1] && xs[0][i] > xs[0][i + 1]) cnt++;
  check('心電図の R 波の数 = 作った拍の数（' + nb + ' 拍）', cnt === nb && nb >= 7);
  let apMax = Math.max(...xs[4]), apMin = Math.min(...xs[4]);
  check('活動電位の模型：静止 −70 mV、頂点は +20〜+40 mV、あとで −70 mV より少し下がる', near(xs[4][0], -70, 0.5) && apMax > 20 && apMax < 40 && apMin < -75 && apMin > -90);
  let h1 = intHash(xs), h2 = intHash(SIGS00.map((s, k) => synth00(k, 1))), h3 = intHash(SIGS00.map((s, k) => synth00(k, 2)));
  check('同じ種なら同じ波形（ハッシュが一致）、種を変えると変わる', h1 === h2 && h1 !== h3);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
