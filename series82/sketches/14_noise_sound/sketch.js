// ============================================
// 14 ノイズを聞く 🔊 ─ 13 と同じ作り方（白色雑音 → FFT → 振幅を f^(−β/2) 倍 → 逆 FFT）で、ノイズの「音」を作って鳴らす。
// 白色は「シャー」、ピンクは「ザー」（雨の音）、ブラウンは「ゴー」（遠くの滝）。FFT で作った音は輪のようにつながっているので、くり返してもつなぎ目がない。
// メロディ：なめらかなノイズ（00 の値ノイズ）で音の高さを決めると、歌のように上り下りする。でたらめな乱数で決めると、とびとびになる
// 1 白色 / 2 ピンク / 3 ブラウン / 4 ノイズのメロディ / 5 でたらめのメロディ / 0 スペース 止める / ↑↓ メロディの速さ / N 新しい種（音は小さめ）
// ============================================

const LEN14 = 65536;                       // ★ ノイズの音の長さ（2 のべき。44100 で約 1.5 秒をくり返す）
const VOL14 = 0.5;                         // ★ ノイズの音量（MASTER のさらに何倍か）
const PENTA = [0, 2, 4, 7, 9];             // ★ 使う音階（ド レ ミ ソ ラ の 5 音）
const BASE14 = 57;                         // ★ いちばん低い音（MIDI 番号。57 = ラ）
const SPEEDS14 = [0.12, 0.25, 0.5];        // ★ メロディの速さ（1 音ごとに進むノイズの座標）
const NAMES14 = ['白色（1/f⁰）', 'ピンク（1/f）', 'ブラウン（1/f²）'];
let seed14 = 1, buf14 = [], mode14 = -1, spI14 = 1, mel14 = [], rnd14 = [], tm14 = 0, beat14 = 0, fits14 = [], specs14 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  make14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function noiseClip(beta, n) {              // 色つきノイズを、いちばん大きい |値| が 0.9 になるように
  let x = colorNoise1(n, beta), mx = 0; for (let v of x) mx = Math.max(mx, Math.abs(v));
  for (let i = 0; i < n; i++) x[i] *= 0.9 / mx;
  return x;
}
function noteIdx(v) { return Math.round(((clampv(v, -1, 1) + 1) / 2) * (3 * PENTA.length - 1)); }   // −1〜1 → 音の番号 0〜14
function noteFreq(i) { let m = BASE14 + 12 * Math.floor(i / PENTA.length) + PENTA[i % PENTA.length]; return 440 * Math.pow(2, (m - 69) / 12); }
function smoothMelody(k, sp) { return noteIdx(1.6 * vnoise1(k * sp)); }   // k 音目：なめらかなノイズ（少し強めてから音にする）
function make14() {
  buf14 = []; fits14 = []; specs14 = [];
  for (let b = 0; b < 3; b++) { seedRng(seed14 * 31 + b); buf14.push(noiseClip(b, LEN14)); let P = powerSpec(buf14[b].slice(0, 8192)); specs14.push(P); fits14.push(specSlope(P)); }
  nzSeed(seed14); nzFade = fade5; seedRng(seed14 * 7); mel14 = []; rnd14 = []; tm14 = 0;
}
function play14(m) {
  startAudio(); mode14 = m;
  if (m >= 0 && m <= 2) playLoop(buf14[m], VOL14); else stopLoop();
}

function draw() {
  background(...BG);
  hudTitle('ノイズを聞く 🔊：白色・ピンク・ブラウンの音と、ノイズで作るメロディ', '1 白色　2 ピンク　3 ブラウン　4 ノイズのメロディ　5 でたらめのメロディ　0 スペース 止める　↑↓ メロディの速さ　N 新しい種　（最初にキャンバスをクリック。音は小さめ）');
  // ---- メロディ：12 フレームに 1 音
  if (mode14 >= 3 && frameCount % 12 === 0) {
    let i = mode14 === 3 ? smoothMelody(tm14, SPEEDS14[spI14]) : rndInt(3 * PENTA.length);
    (mode14 === 3 ? mel14 : rnd14).push(i); tm14++; beat14 = 8;
    playTone(noteFreq(i), 0.25, 0.32, 'triangle');
    if (mel14.length > 64) mel14.shift(); if (rnd14.length > 64) rnd14.shift();
  }
  if (beat14 > 0) beat14--;
  let sel = mode14 >= 0 && mode14 <= 2 ? mode14 : 1, x = buf14[sel];
  // ---- 左上：波形（はじめの 2048 個）
  let g = { x: 70, y: 130, w: Math.floor((width - 180) / 2), h: 200, x0: 0, x1: 2047, y0: -1, y1: 1 };
  plotAxes(g, '時間（2048 個 ≈ 0.05 秒）', '波形：' + NAMES14[sel] + (mode14 === sel ? '　♪ 鳴っている' : '　（' + (sel + 1) + ' で鳴らす）'), [], [-1, 0, 1]);
  drawCurve(g, Array.from(x.slice(0, 2048)), [SLATE, RUST, MOSS][sel], 1.2);
  // ---- 右上：3 つのパワースペクトルの傾き
  let s = { x: g.x + g.w + 60, y: 130, w: width - (g.x + g.w + 60) - 40, h: 200, x0: 0, x1: Math.log10(4096), y0: -3, y1: 4 };
  plotAxes(s, 'log 周波数', 'パワー（log）と、当てはめた直線', [], []);
  for (let b = 0; b < 3; b++) {
    let P = specs14[b], f = fits14[b], col = [SLATE, RUST, MOSS][b];
    noStroke(); fill(...col, b === sel ? 150 : 50); for (let k = 1; k < 4096; k += Math.max(1, Math.floor(k / 20))) circle(gX(s, Math.log10(k)), gY(s, Math.log10(P[k] + 1e-12) - 1.5 * b), 3);
    stroke(...col); strokeWeight(2); line(gX(s, 0), gY(s, f.icpt - 1.5 * b), gX(s, s.x1), gY(s, f.icpt + f.slope * s.x1 - 1.5 * b));
    note(NAMES14[b] + '　傾き ' + fmtN(f.slope, 2), s.x + 10, s.y + s.h - 50 + 18 * b, col, 13);
  }
  // ---- 下：メロディ（ピアノロール）
  let my = 400, mh = Math.max(140, height - my - 70), mw = Math.floor((width - 140) / 2);
  [[mel14, 'ノイズのメロディ（4）：となりの音は近い', MOSS, 3], [rnd14, 'でたらめのメロディ（5）：毎回ばらばら', RUST, 4]].forEach(([arr, t, col, m], k) => {
    let px = 40 + k * (mw + 60), n = 3 * PENTA.length;
    noStroke(); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(px, my, mw, mh);
    for (let i = 0; i < n; i++) if (i % PENTA.length === 0) { stroke(...GRIDC); line(px, my + mh - ((i + 0.5) / n) * mh, px + mw, my + mh - ((i + 0.5) / n) * mh); }
    noStroke(); fill(...col);
    arr.forEach((v, j) => rect(px + 4 + (j * (mw - 8)) / 64, my + mh - ((v + 1) / n) * mh + 2, (mw - 8) / 64 - 2, mh / n - 4, 2));
    if (arr.length === 0) note((m + 1) + ' を押すと、鳴らしながらここに音の高さを描く', px + 20, my + mh / 2, DIMC, 14);
    let jump = 0; for (let j = 1; j < arr.length; j++) jump += Math.abs(arr[j] - arr[j - 1]);
    note(t + (mode14 === m ? '　♪' : ''), px, my - 10, mode14 === m ? col : INK, 15);
    note('となりの音との差の平均 ' + (arr.length > 1 ? fmtN(jump / (arr.length - 1), 2) : '—') + ' 段', px, my + mh + 22, col, 13);
  });
  note('メロディの速さ ' + SPEEDS14[spI14] + '（↑↓）　種 ' + seed14 + '　全体の音量 ' + MASTER, 40, height - 14, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') play14(+key - 1);
  if (key === '4') { play14(3); mel14 = []; tm14 = 0; }
  if (key === '5') { play14(4); rnd14 = []; }
  if (key === '0' || key === ' ') { mode14 = -1; stopLoop(); }
  if (key === UP_ARROW) spI14 = Math.min(SPEEDS14.length - 1, spI14 + 1);
  if (key === DOWN_ARROW) spI14 = Math.max(0, spI14 - 1);
  if (key === 'n' || key === 'N') { seed14++; let m = mode14; make14(); if (m >= 0) play14(m); }
  return false;
}

// やってみよう
// 1. 1 2 3 を順に聞いて、どれが雨・風・滝・テレビの砂あらしに近いか話し合おう
// 2. 4 と 5 のメロディをくらべよう。どちらが「歌」っぽい？ ↑↓ で速さを変えると？
// 3. ★ PENTA を [0, 2, 3, 5, 7, 8, 10]（短調の音階）に変えると、気分はどう変わる？
// 4. 13 の傾きと、ここの傾きは同じ？（同じ作り方だから）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sl = [0, 1, 2].map((b) => { seedRng(300 + b); return specSlope(powerSpec(noiseClip(b, 8192))).slope; });
  let closest = (s) => [0, -1, -2].reduce((best, t) => (Math.abs(s - t) < Math.abs(s - best) ? t : best), 99);
  check('音のノイズの傾き：白色 ' + fmtN(sl[0], 2) + ' → 0、ピンク ' + fmtN(sl[1], 2) + ' → −1、ブラウン ' + fmtN(sl[2], 2) + ' → −2 がいちばん近い', closest(sl[0]) === 0 && closest(sl[1]) === -1 && closest(sl[2]) === -2);
  seedRng(9); let c = noiseClip(2, 8192), mx = 0, ss = 0; for (let i = 0; i < c.length; i++) { mx = Math.max(mx, Math.abs(c[i])); if (i) ss += (c[i] - c[i - 1]) ** 2; }
  let rms = Math.sqrt(ss / (c.length - 1)), seam = Math.abs(c[c.length - 1] - c[0]);
  check('音の大きさはいつも 0.9 以下（いちばん大きい |値| = 0.9）', near(mx, 0.9, 1e-12));
  check('FFT で作った音は輪になっている：つなぎ目のとび |x[n−1] − x[0]| = ' + fmtN(seam, 4) + ' は、となりの差の大きさ（2 乗平均 ' + fmtN(rms, 4) + '）の 4 倍以下', seam <= 4 * rms && rms > 0);
  nzSeed(17); nzFade = fade5; let sm = [], rd = []; seedRng(17);
  for (let k = 0; k < 400; k++) { sm.push(smoothMelody(k, 0.25)); rd.push(rndInt(15)); }
  let inScale = sm.concat(rd).every((i) => Number.isInteger(i) && i >= 0 && i < 15);
  check('メロディの音は、全部 音階の 15 音のどれか', inScale && PENTA.every((p, i) => i === 0 || p > PENTA[i - 1]));
  let jm = (a) => { let s = 0; for (let k = 1; k < a.length; k++) s += Math.abs(a[k] - a[k - 1]); return s / (a.length - 1); };
  check('となりの音との差の平均：ノイズ ' + fmtN(jm(sm), 2) + ' 段 < でたらめ ' + fmtN(jm(rd), 2) + ' 段の半分', jm(sm) < 0.5 * jm(rd));
  check('音の高さ：音の番号 0 = ラ（220 Hz）、5 つ上 = 1 オクターブ上（440 Hz）', near(noteFreq(0), 220, 1e-9) && near(noteFreq(5), 440, 1e-9));
  let run = (sd) => { nzSeed(sd); let a = []; for (let k = 0; k < 64; k++) a.push(smoothMelody(k, 0.25)); return hashNums(a); };
  check('同じ種 → 同じメロディ（指紋）、ちがう種 → ちがう', run(5) === run(5) && run(5) !== run(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「ノイズの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（「霧と苔」：うすい灰緑の地、濃い炭色の文字、苔の緑とさびの橙。明るさもはっきり変える）
const BG = [232, 236, 228];              // 背景（霧のような灰緑）
const INK = [36, 40, 42];                // 文字（炭色）
const MOSS = [78, 116, 52], RUST = [184, 86, 43], SLATE = [58, 98, 128], SAND = [196, 160, 88], PLUM = [126, 84, 118];
const DIMC = [104, 112, 106], PANEL = [246, 248, 243], LINEC = [192, 200, 188], GRIDC = [220, 226, 216];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function meanArr(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h); }
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自作のノイズ（p5 の noise() は使わない）。格子点ごとの乱数の表を、種から作る
// nzP：0〜255 を混ぜた並び（2 回くり返して 512 個）、nzV：格子点の値（−1〜1）、nzGx・nzGy：格子点の傾き（8 方向の長さ 1 の矢印）
const nzP = new Uint16Array(512), nzV = new Float64Array(256), nzGx = new Float64Array(256), nzGy = new Float64Array(256);
let nzSeedNow = null;
function nzSeed(s) {                   // 種 s から表を作る（ふだんの乱数の列はずらさない）
  rngPush(s);
  for (let i = 0; i < 256; i++) nzP[i] = i;
  for (let i = 255; i > 0; i--) { let j = rndInt(i + 1), t = nzP[i]; nzP[i] = nzP[j]; nzP[j] = t; }   // フィッシャー–イェーツで混ぜる
  for (let i = 0; i < 256; i++) nzP[i + 256] = nzP[i];
  for (let i = 0; i < 256; i++) nzV[i] = rnd() * 2 - 1;
  for (let i = 0; i < 256; i++) { let k = rndInt(8); nzGx[i] = Math.cos((k * Math.PI) / 4); nzGy[i] = Math.sin((k * Math.PI) / 4); }
  rngPop(); nzSeedNow = s;
}
function fadeLin(t) { return t; }                                  // つなぎ方：直線（かどができる）
function fade3(t) { return t * t * (3 - 2 * t); }                  // 3 次：3t² − 2t³（傾きが 0 でつながる）
function fade5(t) { return t * t * t * (t * (t * 6 - 15) + 10); }  // 5 次：6t⁵ − 15t⁴ + 10t³（曲がり方も 0 でつながる）
let nzFade = fade5;                    // 値ノイズのつなぎ方（00・01 で切りかえる）
function hash1(i) { return nzP[i & 255]; }
function hash2(i, j) { return nzP[nzP[i & 255] + (j & 255)]; }
function hash3(i, j, k) { return nzP[nzP[nzP[i & 255] + (j & 255)] + (k & 255)]; }
function vnoise1(x) {                  // 1 次元の値ノイズ（−1〜1）。整数の点ではその格子点の値そのもの
  let i = Math.floor(x), a = nzV[hash1(i)], b = nzV[hash1(i + 1)];
  return a + (b - a) * nzFade(x - i);
}
function vnoise2(x, y) {               // 2 次元の値ノイズ（−1〜1）：4 すみの値を、なめらかな重みでまぜる
  let i = Math.floor(x), j = Math.floor(y), u = nzFade(x - i), v = nzFade(y - j);
  let a = nzV[hash2(i, j)], b = nzV[hash2(i + 1, j)], c = nzV[hash2(i, j + 1)], d = nzV[hash2(i + 1, j + 1)];
  let top = a + (b - a) * u, bot = c + (d - c) * u;
  return top + (bot - top) * v;
}
function vnoise3(x, y, z) {            // 3 次元の値ノイズ（−1〜1）。8 すみ。10 のループで使う
  let i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = fade5(x - i), v = fade5(y - j), w = fade5(z - k);
  let c = (di, dj, dk) => nzV[hash3(i + di, j + dj, k + dk)];
  let x00 = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * u, x10 = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * u;
  let x01 = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * u, x11 = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * u;
  let y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}
function gnoise2(x, y) {               // 2 次元の勾配ノイズ（パーリンノイズのしくみ、−1〜1）：すみの傾きと、すみからの向きの内積をまぜる
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fade5(fx), v = fade5(fy);
  let h00 = hash2(i, j), h10 = hash2(i + 1, j), h01 = hash2(i, j + 1), h11 = hash2(i + 1, j + 1);
  let n00 = nzGx[h00] * fx + nzGy[h00] * fy, n10 = nzGx[h10] * (fx - 1) + nzGy[h10] * fy;
  let n01 = nzGx[h01] * fx + nzGy[h01] * (fy - 1), n11 = nzGx[h11] * (fx - 1) + nzGy[h11] * (fy - 1);
  let top = n00 + (n10 - n00) * u, bot = n01 + (n11 - n01) * u;
  return Math.SQRT2 * (top + (bot - top) * v);   // 2 次元では最大 √½ なので √2 倍して −1〜1 に
}
function fbm2(x, y, oct, lac, gain, nf) {   // fBm：周波数を lac 倍・振幅を gain 倍にして oct 枚重ねる。振幅の合計で割るので −1〜1
  nf = nf || gnoise2; let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * nf(x * f + o * 31.7, y * f - o * 17.3); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
function fbm3(x, y, z, oct, lac, gain) {    // 3 次元の値ノイズを重ねた fBm（−1〜1）
  let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise3(x * f + o * 31.7, y * f - o * 17.3, z * f + o * 11.1); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
// ---- 高速フーリエ変換（長さは 2 のべき）と、ノイズの「色」：白色雑音の周波数ごとの強さを 1/f^β にする
function fftInPlace(re, im, inv) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = ((inv ? 2 : -2) * Math.PI) / len, half = len >> 1;
    for (let k = 0; k < half; k++) {
      let wr = Math.cos(ang * k), wi = Math.sin(ang * k);
      for (let i = k; i < n; i += len) { let j = i + half, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function powerSpec(x) {                // パワースペクトル P[k] = |X_k|²（k = 0〜n/2）
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n); fftInPlace(re, im, false);
  let P = new Float64Array(n / 2 + 1); for (let k = 0; k <= n / 2; k++) P[k] = re[k] * re[k] + im[k] * im[k];
  return P;
}
function specSlope(P) {                // log P と log k に直線を当てはめた傾き。k を 1.25 倍ずつの組にまとめて平均してから
  let xs = [], ys = [], k0 = 1;
  while (k0 < P.length - 1) { let k1 = Math.max(k0 + 1, Math.floor(k0 * 1.25)), s = 0, c = 0, lk = 0; for (let k = k0; k < Math.min(k1, P.length - 1); k++) { s += P[k]; lk += Math.log10(k); c++; } if (c && s > 0) { xs.push(lk / c); ys.push(Math.log10(s / c)); } k0 = k1; }
  let n = xs.length, mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  return { slope: sxx > 0 ? sxy / sxx : 0, icpt: my - (sxx > 0 ? sxy / sxx : 0) * mx };
}
function colorNoise1(n, beta) {        // 長さ n の色つきノイズ：白色雑音 → FFT → 振幅を k^(−β/2) 倍 → 逆 FFT。平均 0・標準偏差 1 にそろえる
  let re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = randn();
  fftInPlace(re, im, false);
  for (let k = 0; k < n; k++) { let f = Math.min(k, n - k), a = f === 0 ? 0 : Math.pow(f, -beta / 2); re[k] *= a; im[k] *= a; }
  fftInPlace(re, im, true);
  let m = meanArr(re), v = 0; for (let i = 0; i < n; i++) v += (re[i] - m) ** 2; let sd = Math.sqrt(v / n) || 1;
  for (let i = 0; i < n; i++) re[i] = (re[i] - m) / sd;
  return re;
}
function colorNoise2(n, beta) {        // n × n の色つきノイズ（2 次元の周波数の大きさ |k| で振幅を |k|^(−β/2) 倍）。0〜1 に広げる
  let re = new Float64Array(n * n), im = new Float64Array(n * n), r = new Float64Array(n), i2 = new Float64Array(n);
  for (let i = 0; i < n * n; i++) re[i] = randn();
  let pass = (inv) => {
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { r[x] = re[y * n + x]; i2[x] = im[y * n + x]; } fftInPlace(r, i2, inv); for (let x = 0; x < n; x++) { re[y * n + x] = r[x]; im[y * n + x] = i2[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { r[y] = re[y * n + x]; i2[y] = im[y * n + x]; } fftInPlace(r, i2, inv); for (let y = 0; y < n; y++) { re[y * n + x] = r[y]; im[y * n + x] = i2[y]; } }
  };
  pass(false);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let fx = Math.min(x, n - x), fy = Math.min(y, n - y), f = Math.hypot(fx, fy), a = f === 0 ? 0 : Math.pow(f, -beta / 2); re[y * n + x] *= a; im[y * n + x] *= a; }
  pass(true);
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n * n; i++) { lo = Math.min(lo, re[i]); hi = Math.max(hi, re[i]); }
  for (let i = 0; i < n * n; i++) re[i] = (re[i] - lo) / Math.max(1e-12, hi - lo);
  return re;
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 800 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 800)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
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
  let o = audioCtx.createOscillator(); o.type = wave || 'sine'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
}
let loopSrc = null, loopGain = null;
function playLoop(data, vol) {         // 数の列（−1〜1）をくり返し鳴らす。前の音は止める
  stopLoop(); if (!audioCtx || audioCtx.state !== 'running') return;
  let buf = audioCtx.createBuffer(1, data.length, audioCtx.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) ch[i] = clampv(data[i], -1, 1);
  loopGain = audioCtx.createGain(); loopGain.gain.setValueAtTime(0.0005, audioCtx.currentTime); loopGain.gain.exponentialRampToValueAtTime(clampv(vol, 0.001, 1), audioCtx.currentTime + 0.15); loopGain.connect(masterOut);
  loopSrc = audioCtx.createBufferSource(); loopSrc.buffer = buf; loopSrc.loop = true; loopSrc.connect(loopGain); loopSrc.start();
}
function stopLoop() {
  if (loopSrc && audioCtx) { let g = loopGain, s = loopSrc, t = audioCtx.currentTime; g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.12); s.stop(t + 0.15); }
  loopSrc = null; loopGain = null;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MOSS : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function hashNums(arr) {               // 数の列を 1e-6 に丸めた整数にして混ぜた「指紋」（同じ列なら同じ数）
  let h = 2166136261;
  for (let v of arr) { let q = Math.round(v * 1e6); h = Math.imul(h ^ (q | 0), 16777619) >>> 0; h = Math.imul(h ^ Math.floor(q / 4294967296), 16777619) >>> 0; }
  return h;
}
