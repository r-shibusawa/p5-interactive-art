// ============================================
// 06 ゆらぎの周波数 ─ RR 間隔のゆらぎを「どの速さのゆらぎがどれだけあるか」に分ける（スペクトル）。
// RR 間隔は拍が来たときにしか分からないので、時間の間隔がそろっていない。そこで、まず直線でつないで 4 Hz の等間隔に直し、
// 平均を引き、ハン窓をかけて、FFT（1024 点 = 256 秒、周波数のきざみ 4/1024 ≒ 0.0039 Hz）でパワーを出す。
// 低周波 LF = 0.04〜0.15 Hz、高周波 HF = 0.15〜0.4 Hz。呼吸のゆらぎは呼吸の速さのところに山を作る。
// RR 間隔は模型（平均 + 呼吸のゆらぎ + 0.1 Hz のゆらぎ + 種つきの雑音）。FFT のしくみはシリーズ 5
// ← → 呼吸の速さ　↑ ↓ 呼吸によるゆらぎの大きさ　L 0.1 Hz のゆらぎを入れる／消す　N 種を変える　0 もとに戻す　S 画像を保存
// ============================================

const FSR6 = 4;                          // ★ 等間隔に直すときの標本化周波数 [Hz]
const NFFT6 = 1024;                      // ★ FFT の点の数（2 のべき）。4 Hz で 256 秒ぶん
const MEAN6 = 0.85, NBEAT6 = 340;        // ★ 平均の RR 間隔 [s] と拍の数（256 秒より長くなるように）
const BANDS6 = { lf: [0.04, 0.15], hf: [0.15, 0.4] };   // 帯の区切り [Hz]
let fResp6 = 0.25, resp6 = 0.04, lfOn6 = true, seed6 = 6, sp6 = null, phase6 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function makeRr6(fResp, resp, lf, seed) { return makeRR(NBEAT6, { mean: MEAN6, resp: resp, fResp: fResp, lf: lf, fLf: 0.1, sd: 0.006 }, seed); }   // RR 間隔 [s]
function resampleRR(rr, fsr, n) {        // 不等間隔 → 等間隔。RR[i] を「その拍が終わった時刻」に置き、直線でつなぐ → n 点 [ms]
  let ts = [], t = 0; for (let v of rr) { t += v; ts.push(t); }
  let out = new Float64Array(n), j = 0;
  for (let i = 0; i < n; i++) {
    let tq = ts[0] + i / fsr;
    while (j + 2 < ts.length && ts[j + 1] < tq) j++;
    let f = clampv((tq - ts[j]) / (ts[j + 1] - ts[j]), 0, 1);
    out[i] = 1000 * (rr[j] + f * (rr[j + 1] - rr[j]));
  }
  return out;
}
function hrvSpectrum(x, fsr) {           // 等間隔の列 x [ms] → { f: 周波数 [Hz], p: パワー [ms²/Hz], df }（片側。平均を引いてハン窓）
  let n = x.length, m = meanOf(x), re = new Float64Array(n), im = new Float64Array(n), w2 = 0;
  for (let i = 0; i < n; i++) { let w = 0.5 * (1 - Math.cos(2 * Math.PI * i / n)); re[i] = (x[i] - m) * w; w2 += w * w; }
  fftRadix2(re, im);
  let f = [], p = [];
  for (let k = 0; k <= n / 2; k++) { f.push(k * fsr / n); p.push((k === 0 || k === n / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k]) / (fsr * w2)); }
  return { f, p, df: fsr / n };
}
function bandPower(s, lo, hi) { let v = 0; for (let k = 0; k < s.f.length; k++) if (s.f[k] >= lo && s.f[k] < hi) v += s.p[k] * s.df; return v; }   // 帯の中のパワー [ms²]
function peakFreq(s, lo, hi) { let b = -1; for (let k = 0; k < s.f.length; k++) if (s.f[k] >= lo && s.f[k] <= hi && (b < 0 || s.p[k] > s.p[b])) b = k; return b < 0 ? NaN : s.f[b]; }
function rebuild6() {
  let rr = makeRr6(fResp6, resp6, lfOn6 ? 0.03 : 0, seed6), x = resampleRR(rr, FSR6, NFFT6);
  sp6 = { rr, x, s: hrvSpectrum(x, FSR6) };
  sp6.lf = bandPower(sp6.s, ...BANDS6.lf); sp6.hf = bandPower(sp6.s, ...BANDS6.hf); sp6.pk = peakFreq(sp6.s, 0.04, 0.5);
}

function draw() {
  monitorBg();
  hudTitle('ゆらぎの周波数：RR 間隔のゆらぎを、速さごとに分ける', '← → 呼吸の速さ（今 ' + fmtN(fResp6, 2) + ' Hz = 1 分に ' + fmtN(fResp6 * 60, 0) + ' 回）　↑ ↓ 呼吸のゆらぎの大きさ（±' + fmtN(resp6 * 1000, 0) + ' ms）　L 0.1 Hz のゆらぎ（' + (lfOn6 ? 'あり' : 'なし') + '）　N 種　0 もとに戻す　S 画像を保存');
  phase6 += Math.min(deltaTime, 50) / 1000;
  // ---- 上：最初の 60 秒。拍ごとの点（不等間隔）と、4 Hz に直した線
  let g1 = { x: 70, y: 130, w: 1150, h: 170, x0: 0, x1: 60, y0: 650, y1: 1050 };
  plotAxes(g1, '時間 [s]（最初の 60 秒）', 'RR 間隔 [ms]　点 = 拍ごとの値（間隔がそろっていない）、線 = 直線でつないで 4 Hz に直した列', [0, 10, 20, 30, 40, 50, 60], [700, 800, 900, 1000]);
  let ts = [], xs = [], t = 0; for (let i = 0; i < 240; i++) ts.push(sp6.rr[0] + i / FSR6);
  drawCurve(g1, Array.from(sp6.x.slice(0, 240)), GRNC, 1.5, ts);
  noStroke(); fill(...CYANC);
  for (let v of sp6.rr) { t += v; if (t > 60) break; circle(gX(g1, t), gY(g1, v * 1000), 5); }
  let tc = (phase6 * 6) % 60; stroke(...DIMC); strokeWeight(1); line(gX(g1, tc), g1.y, gX(g1, tc), g1.y + g1.h);   // 流れる線（見ているだけ）
  // ---- 下：スペクトル
  let top = 1; for (let k = 0; k < sp6.s.f.length; k++) if (sp6.s.f[k] >= 0.03 && sp6.s.f[k] <= 0.5) top = Math.max(top, sp6.s.p[k]);
  top = Math.pow(10, Math.ceil(Math.log10(top) * 4) / 4);
  let g2 = { x: 70, y: 380, w: 760, h: 300, x0: 0, x1: 0.5, y0: 0, y1: top };
  plotAxes(g2, '周波数 [Hz]', 'パワー [ms²/Hz]（256 秒ぶん、きざみ ' + fmtN(sp6.s.df, 4) + ' Hz）', [0, 0.04, 0.15, 0.25, 0.4, 0.5], [0, top / 2, top]);
  noStroke(); fill(AMBC[0], AMBC[1], AMBC[2], 28); rect(gX(g2, 0.04), g2.y + 1, gX(g2, 0.15) - gX(g2, 0.04), g2.h - 2);
  fill(CYANC[0], CYANC[1], CYANC[2], 28); rect(gX(g2, 0.15), g2.y + 1, gX(g2, 0.4) - gX(g2, 0.15), g2.h - 2);
  note('LF（低周波）', gX(g2, 0.04) + 8, g2.y + 20, AMBC, 13); note('HF（高周波）', gX(g2, 0.15) + 8, g2.y + 20, CYANC, 13);
  drawCurve(g2, sp6.s.p, INK, 1.8, sp6.s.f);
  let xr = gX(g2, fResp6); stroke(...REDC); strokeWeight(1.5); line(xr, g2.y + 44, xr, g2.y + 58);   // 設定した呼吸の速さの印
  noteC('呼吸の設定', xr, g2.y + 40, REDC, 12);
  // ---- 右下：数値
  let x0 = 870, y0 = 396;
  note('LF（0.04〜0.15 Hz）のパワー = ' + fmtN(sp6.lf, 0) + ' ms²', x0, y0, AMBC, 15);
  note('HF（0.15〜0.4 Hz）のパワー = ' + fmtN(sp6.hf, 0) + ' ms²', x0, y0 + 28, CYANC, 15);
  note('LF / HF = ' + fmtN(sp6.lf / Math.max(1e-9, sp6.hf), 2), x0, y0 + 56, INK, 15);
  note('いちばん高い山 = ' + fmtN(sp6.pk, 3) + ' Hz（呼吸の設定 ' + fmtN(fResp6, 2) + ' Hz）', x0, y0 + 84, INK, 14);
  let inLf = fResp6 < 0.15;
  note(inLf ? '今、呼吸の山は LF の帯に入っている' : '今、呼吸の山は HF の帯にある', x0, y0 + 124, inLf ? AMBC : CYANC, 14);
  note('ゆっくり呼吸する（0.15 Hz 未満 = 1 分に 9 回未満）と、', x0, y0 + 150, DIMC, 13);
  note('呼吸のゆらぎが LF に数えられる。LF / HF の数字だけ', x0, y0 + 170, DIMC, 13);
  note('を見ても、何が起きたかは分からない', x0, y0 + 190, DIMC, 13);
  note('大きさ ±A ms の正弦波のパワーは A²/2 ms²。', x0, y0 + 226, DIMC, 13);
  note('±' + fmtN(resp6 * 1000, 0) + ' ms なら ' + fmtN((resp6 * 1000) ** 2 / 2, 0) + ' ms²。直線でつなぐと速い', x0, y0 + 246, DIMC, 13);
  note('ゆらぎが少し削られるので、これより小さく出る', x0, y0 + 266, DIMC, 13);
  toyNote(); drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) fResp6 = Math.max(0.08, +(fResp6 - 0.01).toFixed(2));
  if (key === RIGHT_ARROW) fResp6 = Math.min(0.45, +(fResp6 + 0.01).toFixed(2));
  if (key === UP_ARROW) resp6 = Math.min(0.08, +(resp6 + 0.01).toFixed(2));
  if (key === DOWN_ARROW) resp6 = Math.max(0, +(resp6 - 0.01).toFixed(2));
  if (key === 'l' || key === 'L') lfOn6 = !lfOn6;
  if (key === 'n' || key === 'N') seed6++;
  if (key === '0') { fResp6 = 0.25; resp6 = 0.04; lfOn6 = true; seed6 = 6; }
  if (key === 's' || key === 'S') saveCanvas('hrv_spectrum', 'png');
  rebuild6();
  return false;
}

// やってみよう
// 1. ← → で呼吸の速さを変えよう。山はどこへ動く？ 0.15 Hz より下にすると、LF と HF の数字はどうなる？
// 2. L で 0.1 Hz のゆらぎを消そう。LF のパワーはどれだけ減る？
// 3. 呼吸のゆらぎを ±40 ms にすると、HF のパワーは 40²/2 = 800 ms² より少し小さい。呼吸を速くすると、もっと小さくなる。なぜ？
// 4. ★ NFFT6 を 256（64 秒ぶん）にすると、山の幅はどうなる？ 周波数のきざみは何 Hz？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okP = true, worst = 0, df = FSR6 / NFFT6;
  for (let f of [0.1, 0.17, 0.25, 0.33, 0.4]) { let pk = peakFreq(hrvSpectrum(resampleRR(makeRr6(f, 0.04, 0, 6), FSR6, NFFT6), FSR6), 0.02, 1.0); worst = Math.max(worst, Math.abs(pk - f)); if (!(Math.abs(pk - f) <= df + 1e-12)) okP = false; }
  check('スペクトルのいちばん高い山 = 設定した呼吸の速さ（0.1・0.17・0.25・0.33・0.4 Hz、きざみ 1 つ = ' + fmtN(df, 4) + ' Hz 以内。最大のずれ ' + fmtN(worst, 4) + '）', okP);
  let n = 256, re = new Float64Array(n), im = new Float64Array(n), e1 = 0, e2 = 0;
  rngPush(61); for (let i = 0; i < n; i++) { re[i] = randn(); e1 += re[i] * re[i]; } rngPop();
  fftRadix2(re, im); for (let i = 0; i < n; i++) e2 += re[i] * re[i] + im[i] * im[i];
  check('FFT のパーセバルの等式：Σ|x|² = (1/N)·Σ|X|²（256 点の乱数、相対誤差 < 1e-10）', Math.abs(e1 - e2 / n) < 1e-10 * e1 && e1 > 100);
  let r2 = new Float64Array(64), i2 = new Float64Array(64); for (let i = 0; i < 64; i++) r2[i] = 3 * Math.cos(2 * Math.PI * 5 * i / 64);
  fftRadix2(r2, i2); let mags = Array.from(r2, (v, i) => Math.hypot(v, i2[i])), rest = 0; for (let i = 0; i < 64; i++) if (i !== 5 && i !== 59) rest = Math.max(rest, mags[i]);
  check('FFT：64 点にちょうど 5 回入る振幅 3 の波 → 5 番目だけが 3·64/2 = 96、ほかは 0', near(mags[5], 96, 1e-9) && near(mags[59], 96, 1e-9) && rest < 1e-9);
  let x = resampleRR(makeRr6(0.25, 0.04, 0, 6), FSR6, NFFT6), s = hrvSpectrum(x, FSR6), hf = bandPower(s, ...BANDS6.hf), lf = bandPower(s, ...BANDS6.lf);
  let mx = meanOf(Array.from(x)), va = 0; for (let v of x) va += (v - mx) ** 2 / x.length;
  let tot = bandPower(s, 0, 99);
  check('スペクトルを全部足すと、もとの列の分散とほぼ同じ（ハン窓をかけても 15% 以内：' + fmtN(tot, 0) + ' と ' + fmtN(va, 0) + ' ms²）', Math.abs(tot - va) < 0.15 * va && va > 100);
  check('呼吸 0.25 Hz・±40 ms：HF のパワーは A²/2 = 800 ms² の 55〜100%（直線でつなぐぶん小さい：' + fmtN(hf, 0) + ' ms²）で、LF の 10 倍以上', hf > 0.55 * 800 && hf < 800 && hf > 10 * lf);
  let s1 = hrvSpectrum(resampleRR(makeRr6(0.1, 0.04, 0, 6), FSR6, NFFT6), FSR6);
  check('呼吸を 0.1 Hz にすると、同じゆらぎが LF に入る（LF が HF の 10 倍以上）', bandPower(s1, ...BANDS6.lf) > 10 * bandPower(s1, ...BANDS6.hf));
  let lin = []; for (let i = 0; i < 40; i++) lin.push(0.8); let xl = resampleRR(lin, FSR6, 64), flat = true; for (let v of xl) if (!near(v, 800, 1e-9)) flat = false;
  let sf = hrvSpectrum(xl, FSR6), pmax = 0; for (let v of sf.p) pmax = Math.max(pmax, v);
  check('RR 間隔が全部 800 ms なら、直した列も全部 800 ms で、スペクトルは 0', flat && pmax < 1e-12);
  check('同じ種なら同じ列（ハッシュが一致）、ちがう種ならちがう', valHash(x) === valHash(resampleRR(makeRr6(0.25, 0.04, 0, 6), FSR6, NFFT6)) && valHash(x) !== valHash(resampleRR(makeRr6(0.25, 0.04, 0, 7), FSR6, NFFT6)));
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
