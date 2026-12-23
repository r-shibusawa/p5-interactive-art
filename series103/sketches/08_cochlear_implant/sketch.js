// ============================================
// 08 人工内耳のしくみ 🔊 ─ 音を数本の周波数の帯域に分け、帯域ごとの「強さの変化」（包絡）だけを取り出して、それぞれの電極に送る。
// 細かい波の形は捨てる。その様子を耳で確かめるのがボコーダ：帯域ごとのノイズを、包絡で大きくしたり小さくしたりして足す。
// チャンネルの数を 1 → 16 に増やすと、音の高さの動きや和音のちがいが分かりやすくなる。どの音もこの中で合成したもの
// しくみの模型です。本物の機器や、使っている人の聞こえ方は、これよりずっと複雑で、人によってちがいます
// クリック／スペース 元の音 → 変えた音を鳴らす（音量は小さめ）　↑↓ チャンネル数　Z X C V 音の種類　M ノイズ／正弦波　Q 消音　S 画像を保存
// ============================================

const FSA = 16000, DUR8 = 1.6, NS8 = FSA * DUR8;      // 音の標本化周波数 [Hz]、長さ [秒]、点の数
const BAND8 = [200, 6400];               // ★ 使う周波数の範囲 [Hz]（ちょうど 5 オクターブ）
const CHS8 = [1, 2, 4, 8, 16];           // ★ チャンネルの数
const ENV_HZ8 = 60;                      // ★ 包絡のなめらかさ [Hz]（1 次の低域通過の遮断周波数）
const SNDS8 = ['上がる音', '和音 2 つ', 'あ→い→う の模型', 'ミレドレ'];
let ci8 = 3, snd8 = 0, sine8 = false, mute8 = false, src8 = null, out8 = null, env8 = [], specA8 = null, specB8 = null, noise8 = null, nodes8 = [], playT8 = -1, corr8 = [], cw8 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); ci8 = 3; snd8 = 0; sine8 = false; build8(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function build8() { src8 = sound8(snd8); let r = vocode8(src8, CHS8[ci8], sine8); out8 = r.out; env8 = r.env; let a = spec8(src8), b = spec8(out8); specA8 = specImg8(a); specB8 = specImg8(b); corr8 = []; cw8 = 0; }
// ---- 元の音（倍音のある音を式で作る）
function sound8(k) {
  let y = new Float64Array(NS8), ph = 0, notes = [330, 294, 262, 294], F = [[800, 1200, 2500], [300, 2300, 3000], [330, 1300, 2300]];   // F：母音の共鳴の周波数の、おおよその値
  let fs3 = [0, 1, 2].map(() => null);
  for (let i = 0; i < NS8; i++) {
    let t = i / FSA, u = t / DUR8, v = 0, tone = (f0, tt, m) => { let s = 0; for (let h = 1; h <= m; h++) s += Math.sin(2 * Math.PI * f0 * h * tt) / h; return s; };
    if (k === 0) { let f = 220 * Math.pow(8, u); ph += f / FSA; v = Math.sin(2 * Math.PI * ph) + 0.4 * Math.sin(4 * Math.PI * ph); }                 // 220 → 1760 Hz（3 オクターブ）
    else if (k === 1) { let c = u < 0.5 ? [262, 330, 392] : [262, 349, 440], tt = t % (DUR8 / 2); v = (tone(c[0], t, 6) + tone(c[1], t, 6) + tone(c[2], t, 6)) * Math.min(1, tt * 40) * Math.exp(-1.5 * tt); }
    else if (k === 2) { let f = 130 - 15 * u; ph += f / FSA; v = ph % 1 < 0.08 ? 1 : 0; }                                                              // 声帯のパルス列の模型
    else { let q = Math.min(3, Math.floor(u * 4)), tt = t - (q * DUR8) / 4; v = tone(notes[q], t, 8) * Math.min(1, tt * 60) * Math.exp(-3 * tt); }
    y[i] = v;
  }
  if (k === 2) { let o = new Float64Array(NS8), x = 0; for (let s = 0; s < 3; s++) { let a = Math.floor((s * NS8) / 3), b = Math.floor(((s + 1) * NS8) / 3), L = b - a; fs3 = F[s].map((f, j) => bqMake('bp', f, f / (80 + 40 * j), FSA)); for (let i = a; i < b; i++) { x = 0; fs3.forEach((q, j) => { x += bqStep(q, y[i]) * [1, 0.7, 0.4][j]; }); o[i] = x * Math.min(1, (i - a) / 800, (b - i) / 800); } } y = o; }
  for (let i = 0; i < NS8; i++) y[i] *= Math.min(1, i / 400, (NS8 - i) / 800);
  return level8(y);
}
function level8(y) { let r = rmsOf(y) || 1, pk = 0, o = y.map((v) => (0.2 * v) / r); for (let v of o) pk = Math.max(pk, Math.abs(v)); return pk > 1 ? o.map((v) => v / pk) : o; }   // 大きさ（RMS）を 0.2 にそろえる
// ---- 帯域フィルタ：等比の間隔の境目で、高域通過 × 低域通過（どちらも 4 次のバターワース = バイカッド 2 段、Q = 0.541 と 1.307）
function edges8(n) { let e = []; for (let i = 0; i <= n; i++) e.push(BAND8[0] * Math.pow(BAND8[1] / BAND8[0], i / n)); return e; }
function bank8(n) { let e = edges8(n), o = []; for (let i = 0; i < n; i++) o.push({ fs: [0.5412, 1.3066].flatMap((q) => [bqMake('hp', e[i], q, FSA), bqMake('lp', e[i + 1], q, FSA)]), f: Math.sqrt(e[i] * e[i + 1]) }); return o; }
function bankPower8(bk, f) { let s = 0; for (let b of bk) { let g = 1; for (let q of b.fs) g *= bqGain(q, f, FSA); s += g * g; } return s; }   // 全部の帯域の |H|² の和
function noiseOnce8() { if (!noise8) { rngPush(1038); noise8 = new Float64Array(NS8); for (let i = 0; i < NS8; i++) noise8[i] = randn(); rngPop(); } return noise8; }
function band8(b, x) { let y = x; for (let q of b.fs) y = bqRun(q, y); return y; }          // 1 つの帯域に通す
function vocode8(x, n, sine) {           // 音 → 帯域 → 全波整流 + 1 次の低域通過 = 包絡（0 以上）→ 帯域のノイズ（または正弦波）にかけて足す
  let bk = bank8(n), nz = noiseOnce8(), out = new Float64Array(NS8), env = [], a = 1 - Math.exp((-2 * Math.PI * ENV_HZ8) / FSA);
  for (let b of bk) {
    let y = band8(b, x), c = sine ? null : band8(b, nz), g = sine ? Math.SQRT2 : 1 / (rmsOf(c) || 1), e = 0, ev = new Float64Array(NS8);
    for (let i = 0; i < NS8; i++) { e += a * (Math.abs(y[i]) - e); ev[i] = e; out[i] += e * g * (sine ? Math.sin((2 * Math.PI * b.f * i) / FSA) : c[i]); }
    env.push(ev);
  }
  return { out: level8(out), env, bk };
}
// ---- スペクトログラム（1024 点 = 64 ms のハン窓、160 点 = 10 ms ごと。32 本の等比の帯に集める）
function spec8(y) {
  let cols = Math.floor((NS8 - 1024) / 160) + 1, o = []; for (let c = 0; c < cols; c++) { let re = new Float64Array(1024), im = new Float64Array(1024), r = new Array(32).fill(1e-7); for (let i = 0; i < 1024; i++) re[i] = y[c * 160 + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 1024)); fftInPlace(re, im); for (let k = 2; k < 512; k++) { let f = (k * FSA) / 1024, j = Math.floor((32 * Math.log(f / BAND8[0])) / Math.log(BAND8[1] / BAND8[0])); if (j >= 0 && j < 32) r[j] += (re[k] * re[k] + im[k] * im[k]) / 65536; } o.push(r.map((v) => 10 * Math.log10(v))); }
  return o;
}
function specLike8(a, b) { let u = [], v = []; for (let c = 0; c < a.length; c++) for (let j = 0; j < 32; j++) { u.push(Math.pow(10, a[c][j] / 20)); v.push(Math.pow(10, b[c][j] / 20)); } return corrOf(u, v); }   // 2 枚の似ている度合い（振幅の相関）
function specImg8(s) { let im = createImage(s.length, 32); im.loadPixels(); for (let c = 0; c < s.length; c++) for (let j = 0; j < 32; j++) { let v = clampv((s[c][j] + 45) / 35, 0, 1), p = 4 * ((31 - j) * s.length + c); im.pixels[p] = 20 + 110 * v; im.pixels[p + 1] = 30 + 196 * v; im.pixels[p + 2] = 46 + 144 * v; im.pixels[p + 3] = 255; } im.updatePixels(); return im; }

function play8() {                       // 元の音 → 0.4 秒休み → ボコーダの音。前の音は止める
  startAudio(); if (!audioCtx || mute8) return; stop8(); let t0 = audioCtx.currentTime + 0.08;
  [src8, out8].forEach((y, k) => { let b = audioCtx.createBuffer(1, NS8, FSA), d = b.getChannelData(0); for (let i = 0; i < NS8; i++) d[i] = y[i]; let s = audioCtx.createBufferSource(); s.buffer = b; s.connect(masterOut); s.start(t0 + k * (DUR8 + 0.4)); nodes8.push(s); });
  playT8 = millis() + 80;
}
function stop8() { for (let s of nodes8) { try { s.stop(); } catch (e) { /* もう止まっている */ } } nodes8 = []; playT8 = -1; }
function draw() {
  dawnBg();
  let n = CHS8[ci8], tt = playT8 > 0 ? (millis() - playT8) / 1000 : -1, on = tt < 0 ? -1 : tt < DUR8 ? 0 : tt > DUR8 + 0.4 && tt < 2 * DUR8 + 0.4 ? 1 : -1, u = on === 1 ? tt - DUR8 - 0.4 : tt;
  hudTitle('人工内耳のしくみ：帯域ごとの強さだけを電極に送る（しくみの模型）', 'クリック／スペース 鳴らす　↑↓ チャンネル数（' + n + '）　Z X C V 音の種類（' + SNDS8[snd8] + '）　M ' + (sine8 ? '正弦波' : 'ノイズ') + 'で合成　Q 消音（' + (mute8 ? '入' : '切') + '）　S 画像を保存');
  if (cw8 < CHS8.length && frameCount % 6 === 0) { corr8.push(specLike8(spec8(src8), spec8(vocode8(src8, CHS8[cw8], sine8).out))); cw8++; }   // 1 回に 1 つずつ計算
  let x = 90, w = Math.min(700, width - 480), head8 = (yy, h, act) => { if (act && u >= 0) { stroke(...AMBR); strokeWeight(2); line(x + (u / DUR8) * w, yy, x + (u / DUR8) * w, yy + h); } };
  // ---- 上から：元の音、電極の包絡、合成した音
  note('① 元の音のスペクトログラム（たて：200〜6400 Hz、等比）', x, 116, on === 0 ? AMBR : INK, 14); image(specA8, x, 126, w, 150); head8(126, 150, on === 0);
  note('② 電極ごとに送る強さ（' + n + ' チャンネル、上が高い音）', x, 308, INK, 14); panelBox(x, 318, w, 200);
  let mx = 1e-9; for (let e of env8) for (let i = 0; i < NS8; i += 100) mx = Math.max(mx, e[i]);
  let e8 = edges8(n);
  for (let k = 0; k < n; k++) { let rh = 200 / n, yb = 318 + (n - k) * rh - 1, c = [122 + (110 * k) / Math.max(1, n - 1), 226 - (88 * k) / Math.max(1, n - 1), 190]; noStroke(); fill(...c, 170); beginShape(); vertex(x, yb); for (let i = 0; i < NS8; i += 160) vertex(x + (i / NS8) * w, yb - (env8[k][i] / mx) * rh * 0.9); vertex(x + w, yb); endShape(CLOSE); if (n <= 8 || k % 2 === 0) { fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); text(fmtN(e8[k], 0) + '〜', x - 6, yb - rh / 2); } }
  head8(318, 200, on >= 0); textAlign(LEFT, BASELINE);
  note('③ 包絡から合成した音（ボコーダ）', x, 550, on === 1 ? AMBR : INK, 14); image(specB8, x, 560, w, 150); head8(560, 150, on === 1);
  note('0 秒', x, 730, DIMC, 12); note(DUR8 + ' 秒', x + w - 36, 730, DIMC, 12);
  // ---- 右：蝸牛に並ぶ電極の図
  let cx = x + w + 170, cy = 230, sp = (s) => { let a = -Math.PI / 2 + s * 2.3 * 2 * Math.PI, r = 100 - 78 * s; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  note('うずまき（蝸牛）と電極の並び（絵）', x + w + 50, 116, INK, 14); let sl = []; for (let k = 0; k <= 160; k++) sl.push(sp(k / 160)); stroke(...LINEC); strokeWeight(16); polyline(sl);
  let ix = clampv(Math.floor((u >= 0 && on >= 0 ? u : 0.5) * FSA), 0, NS8 - 1);
  for (let k = 0; k < n; k++) { let s = 0.04 + 0.62 * (1 - (k + 0.5) / n), p = sp(s), v = env8[k][ix] / mx; noStroke(); fill(60 + 172 * v, 80 + 58 * v, 110 + 86 * v); circle(p[0], p[1], n > 8 ? 11 : 15); }
  note('入口に近いほど高い音', x + w + 50, 366, DIMC, 13); note('色：その電極に送る強さ', x + w + 50, 386, DIMC, 13);
  // ---- 右下：チャンネル数と似ている度合い
  let g = { x: x + w + 80, y: 440, w: Math.max(200, width - x - w - 130), h: 150, x0: 0, x1: 4, y0: 0, y1: 1 };
  plotAxes(g, 'チャンネル数', '① と ③ の似ている度合い（相関）', [], [0, 0.5, 1]); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); CHS8.forEach((c, i) => text(c, gX(g, i), g.y + g.h + 4));
  drawCurve(g, corr8, MINT, 2.5); stroke(...INK); strokeWeight(1); line(gX(g, ci8), g.y, gX(g, ci8), g.y + g.h);
  note('図の相関は、聞こえ方そのものではない', g.x - 30, 660, DIMC, 12); note('本物では電極の電流がとなりに広がり、', g.x - 30, 682, DIMC, 12); note('聞こえ方は人によって大きくちがう', g.x - 30, 700, DIMC, 12);
  note(on === 0 ? '♪ 元の音' : on === 1 ? '♪ ' + n + ' チャンネルの音' : 'クリックで鳴らす（音量は小さめ）', g.x - 30, 736, on >= 0 ? AMBR : MINT, 16);
  drawSelfTest();
}
function mousePressed() { play8(); }
function keyPressed() {
  let old = snd8;
  if (key === ' ') play8();
  if (key === UP_ARROW || key === DOWN_ARROW) { ci8 = clampv(ci8 + (key === UP_ARROW ? 1 : -1), 0, CHS8.length - 1); stop8(); let c = corr8, k = cw8; build8(); corr8 = c; cw8 = k; }
  if (key === 'z' || key === 'Z') snd8 = 0; if (key === 'x' || key === 'X') snd8 = 1; if (key === 'c' || key === 'C') snd8 = 2; if (key === 'v' || key === 'V') snd8 = 3;
  if (old !== snd8) { stop8(); build8(); }
  if (key === 'm' || key === 'M') { sine8 = !sine8; stop8(); build8(); }
  if (key === 'q' || key === 'Q') { mute8 = !mute8; if (mute8) stop8(); }
  if (key === 's' || key === 'S') saveCanvas('cochlear_implant', 'png');
  return false;
}

// やってみよう
// 1. ↓ で 1 チャンネルにして鳴らそう。「上がる音」だと分かる？ 2、4、8 と増やすと、いつ分かる？
// 2. V の「ミレドレ」のメロディは、C の「あ→い→う」の模型より、たくさんのチャンネルがいる？
// 3. M で正弦波に変えると、どう聞こえる？ どちらが元の音に近い感じ？
// 4. ★ ENV_HZ8 を 5 にすると、音の出だしはどうなる？

// ---- 自己テスト（合成した信号だけを使う。音は鳴らさない）
function selfTest() {
  selfTestResults = [];
  let x = sound8(0), r = vocode8(x, 8, false);
  check('8 チャンネルの包絡は、どの時刻でも 0 以上で、ちゃんと動いている', r.env.length === 8 && r.env.every((e) => e.every((v) => v >= 0) && Math.max(...e.filter((_, i) => i % 50 === 0)) > 1e-4));
  let lo = Infinity, hi = -Infinity; for (let n of CHS8) { let bk = bank8(n); for (let k = 0; k <= 100; k++) { let d = 10 * Math.log10(bankPower8(bk, BAND8[0] * 1.1 * Math.pow(BAND8[1] / BAND8[0] / 1.21, k / 100))); lo = Math.min(lo, d); hi = Math.max(hi, d); } }
  check('1〜16 のどのチャンネル数でも、帯域のパワーの和は 220〜5818 Hz で ±3 dB 以内（' + fmtN(lo, 2) + '〜' + fmtN(hi, 2) + ' dB）', lo > -3 && hi < 3);
  let e = edges8(16);
  check('境目は等比：となりとの比はどこも 2^(5/16)、両はしは 200 Hz と 6400 Hz', e.length === 17 && near(e[0], 200, 1e-9) && near(e[16], 6400, 1e-6) && e.every((v, i) => i === 0 || near(v / e[i - 1], Math.pow(2, 5 / 16), 1e-9)));
  let sa = spec8(x), c1 = specLike8(sa, spec8(vocode8(x, 1, false).out)), c16 = specLike8(sa, spec8(vocode8(x, 16, false).out));
  check('上がる音の図の相関は、16 チャンネル（' + fmtN(c16, 2) + '）が 1 チャンネル（' + fmtN(c1, 2) + '）より 0.3 以上高い', c16 > c1 + 0.3);
  let tn = new Float64Array(NS8); for (let i = 0; i < NS8; i++) tn[i] = Math.sin((2 * Math.PI * 1000 * i) / FSA); let q = vocode8(tn, 8, false), top = argMax(q.env.map((v) => v[NS8 / 2])), ed = edges8(8);
  check('1000 Hz の純音では、1000 Hz をふくむ帯域（' + fmtN(ed[top], 0) + '〜' + fmtN(ed[top + 1], 0) + ' Hz）の電極がいちばん強い', ed[top] <= 1000 && ed[top + 1] > 1000);
  check('音の大きさ：4 つの音とも振幅は 1 以下、全体の音量は 0.1 以下', [0, 1, 2, 3].every((k) => sound8(k).every((v) => Math.abs(v) <= 1)) && MASTER <= 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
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
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数は、書かなければ FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / (fs || FS), c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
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
function bqGain(f, freq, fs) {           // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / (fs || FS), c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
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
