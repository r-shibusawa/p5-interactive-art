// ============================================
// 12 少ない色で濃淡を出す（ディザ）─ 白と黒の 2 色しか使えないとき、灰色をどう表すか。
// しきい値：明るさが t 以上なら白。灰色の面がまっ白かまっ黒になる。ベイヤー：しきい値をマスごとに行列でずらし、規則正しい点の模様にする。
// フロイド–スタインバーグ：丸めたときの誤差を、まだ見ていない右と下の 4 マスに 7・3・5・1（/16）で配る。どれも、もとの絵はコードで描いた自作の絵
// （色の数を減らす量子化はシリーズ 5 の 04 へ）
// 1〜4 大きく見る / B ベイヤー行列の大きさ / ← → しきい値 t / G 絵 ⇔ グラデーション / N 新しい種 / S 画面を保存
// ============================================

const W12 = 200, H12 = 136;                // ★ 絵の大きさ（画素）
const BAYERS = [2, 4, 8];                  // ★ ベイヤー行列の大きさの候補
const NAMES12 = ['もとの絵（0〜1 の灰色）', 'しきい値 t', 'ベイヤー行列のディザ', 'フロイド–スタインバーグ誤差拡散'];
let seed12 = 1, bI12 = 1, thr12 = 0.5, grad12 = false, big12 = -1, src12 = null, outs12 = null, imgs12 = null, dirty12 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function stillLife(w, h, seed) {           // 自作の絵：空のグラデーションと雲（fBm）、かげのついた玉、たてのつつ、床
  nzSeed(seed); let a = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let u = x / w, v = y / h, val;
    if (v < 0.62) val = 0.25 + 0.5 * v + 0.18 * fbm2(u * 4, v * 4, 4, 2, 0.5);      // 空
    else val = 0.35 + 0.35 * (v - 0.62) / 0.38 + 0.04 * Math.sin(u * 60);           // 床（明るさの縞）
    let dx = (u - 0.33) / 0.2, dy = (v - 0.5) / 0.3;                                  // 玉：左上から光
    if (dx * dx + dy * dy < 1) { let z = Math.sqrt(1 - dx * dx - dy * dy); val = 0.08 + 0.85 * clampv(-0.5 * dx - 0.5 * dy + 0.7 * z, 0, 1); }
    if (u > 0.62 && u < 0.82 && v > 0.22 && v < 0.86) val = 0.15 + 0.75 * Math.pow(Math.sin(((u - 0.62) / 0.2) * Math.PI), 2) * (0.6 + 0.4 * (1 - v));   // つつ
    a[y * w + x] = clampv(val, 0, 1);
  }
  return a;
}
function ramp12(w, h) { let a = new Float64Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = x / (w - 1); return a; }   // 左 0 → 右 1 のグラデーション
function toImg(arr, w, h) { let im = createImage(w, h); im.loadPixels(); for (let i = 0; i < w * h; i++) { let v = arr[i] * 255; im.pixels[4 * i] = 28 + v * 0.86; im.pixels[4 * i + 1] = 32 + v * 0.85; im.pixels[4 * i + 2] = 30 + v * 0.84; im.pixels[4 * i + 3] = 255; } im.updatePixels(); return im; }
function rebuild12() {
  src12 = grad12 ? ramp12(W12, H12) : stillLife(W12, H12, seed12);
  outs12 = [src12, ditherThr(src12, W12, H12, thr12), ditherBayer(src12, W12, H12, BAYERS[bI12]), ditherFS(src12, W12, H12)];
  imgs12 = outs12.map((a) => toImg(a, W12, H12)); dirty12 = false;
}

function draw() {
  background(...BG);
  hudTitle('少ない色で濃淡を出す：しきい値・ベイヤー行列・フロイド–スタインバーグ', '1〜4 大きく見る（もう一度でもどる）　B ベイヤー行列の大きさ　← → しきい値 t　G 絵 ⇔ グラデーション　N 新しい種　S 画面を保存');
  if (dirty12) rebuild12();
  let m0 = meanArr(src12), list = big12 >= 0 ? [big12] : [0, 1, 2, 3];
  let pw = big12 >= 0 ? Math.min(width - 80, (height - 190) * (W12 / H12)) : Math.min((width - 110) / 2, ((height - 230) / 2) * (W12 / H12)), ph = pw * (H12 / W12);
  noSmooth();
  list.forEach((k, i) => {
    let x = 40 + (i % 2) * (pw + 30), y = 112 + Math.floor(i / 2) * (ph + 56);
    image(imgs12[k], x, y, pw, ph); frameBox(x, y, pw, ph);
    let m = meanArr(outs12[k]), err = m - m0;
    note((k + 1) + '  ' + NAMES12[k] + (k === 1 ? ' = ' + fmtN(thr12, 2) : k === 2 ? '（' + BAYERS[bI12] + ' × ' + BAYERS[bI12] + '）' : ''), x, y - 8, INK, 15);
    note('平均の明るさ ' + fmtN(m, 3) + (k === 0 ? '' : '　もととの差 ' + (err >= 0 ? '+' : '') + fmtN(err * 100, 1) + '%'), x, y + ph + 20, k === 0 ? INK : Math.abs(err) <= 0.02 ? MOSS : RUST, 14);
  });
  smooth();
  if (big12 < 0) {                          // ベイヤー行列そのもの（数字）
    let M = bayerMat(BAYERS[bI12]), n = BAYERS[bI12], cs = Math.min(26, 200 / n), bx = width - 30 - n * cs, by = height - 40 - n * cs;
    if (bx > 40 + 2 * pw + 50) {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = M[j * n + i]; noStroke(); fill(...rampCol(RAMP_FOG, (v + 0.5) / (n * n))); rect(bx + i * cs, by + j * cs, cs, cs); if (n <= 4) { fill(...INK); textSize(11); textAlign(CENTER, CENTER); text(v, bx + (i + 0.5) * cs, by + (j + 0.5) * cs); } }
      note('ベイヤー行列', width - 250, by - 30, DIMC, 12); note('しきい値 = (数 + ½) / ' + n * n, width - 250, by - 12, DIMC, 12);
    }
  }
  note('種 ' + seed12 + '　' + (grad12 ? 'グラデーション（左 0 → 右 1）' : '自作の絵') + '　' + W12 + ' × ' + H12 + ' 画素　緑 = 平均の差 2% 以内', 40, height - 16, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4'].includes(key)) big12 = big12 === +key - 1 ? -1 : +key - 1;
  if (key === 'b' || key === 'B') { bI12 = (bI12 + 1) % BAYERS.length; dirty12 = true; }
  if (key === RIGHT_ARROW) { thr12 = Math.min(0.9, Math.round((thr12 + 0.05) * 100) / 100); dirty12 = true; }
  if (key === LEFT_ARROW) { thr12 = Math.max(0.1, Math.round((thr12 - 0.05) * 100) / 100); dirty12 = true; }
  if (key === 'g' || key === 'G') { grad12 = !grad12; dirty12 = true; }
  if (key === 'n' || key === 'N') { seed12++; dirty12 = true; }
  if (key === 's' || key === 'S') saveCanvas('dithering', 'png');
  return false;
}

// やってみよう
// 1. G でグラデーションにして、3 つのやり方の平均の明るさをくらべよう。しきい値だけ大きくずれるのはなぜ？
// 2. 4 で大きく見ると、フロイド–スタインバーグには「虫が並んだような」すじが出る所がある。どこ？
// 3. B でベイヤー行列を 2 → 8 にすると、表せる灰色の段階はいくつ？（n × n + 1）
// 4. ★ stillLife の中を書きかえて、自分の絵（月、山、窓…）をディザにしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 200, h = 136, g = ramp12(w, h), m = meanArr(g);
  let fs = ditherFS(g, w, h), by = BAYERS.map((n) => ditherBayer(g, w, h, n));
  check('グラデーションで、フロイド–スタインバーグの平均の明るさ = もと ±2%（' + fmtN(meanArr(fs), 4) + ' / ' + fmtN(m, 4) + '）', Math.abs(meanArr(fs) - m) <= 0.02);
  check('グラデーションで、ベイヤー（2・4・8）の平均の明るさ = もと ±2%', by.every((o) => Math.abs(meanArr(o) - m) <= 0.02));
  let sl = stillLife(w, h, 3), msl = meanArr(sl);
  check('自作の絵でも、フロイド–スタインバーグとベイヤー（4）は平均 ±2%', Math.abs(meanArr(ditherFS(sl, w, h)) - msl) <= 0.02 && Math.abs(meanArr(ditherBayer(sl, w, h, 4)) - msl) <= 0.02);
  let sk = new Float64Array(w * h); for (let i = 0; i < w * h; i++) sk[i] = Math.pow((i % w) / (w - 1), 2);   // 暗い側にかたよったグラデーション（平均 ⅓）
  check('かたよったグラデーション x² では、しきい値 0.5 の平均は 2% より大きくずれる（ディザの意味）', Math.abs(meanArr(ditherThr(sk, w, h, 0.5)) - meanArr(sk)) > 0.02 && Math.abs(meanArr(ditherFS(sk, w, h)) - meanArr(sk)) <= 0.02);
  check('ベイヤー行列 n × n（2・4・8）は 0〜n²−1 を 1 つずつ並べたもの', BAYERS.every((n) => { let M = bayerMat(n).slice().sort((a, b) => a - b); return M.length === n * n && M.every((v, i) => v === i); }));
  let flat = new Float64Array(64 * 64).fill(0.3);
  check('一様な灰色 0.3 をベイヤー 4 × 4 にすると、白の割合はちょうど 5/16（(m + ½)/16 < 0.3 の m の数）', meanArr(ditherBayer(flat, 64, 64, 4)) === 5 / 16);
  check('出力は 0 と 1 だけ（3 つのやり方）', [fs, by[1], ditherThr(g, w, h, 0.5)].every((o) => o.every((v) => v === 0 || v === 1)));
  let h1 = hashNums(Array.from(ditherFS(stillLife(64, 48, 5), 64, 48))), h2 = hashNums(Array.from(ditherFS(stillLife(64, 48, 5), 64, 48))), h3 = hashNums(Array.from(ditherFS(stillLife(64, 48, 6), 64, 48)));
  check('同じ種の絵 → 同じディザの結果（指紋）、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
// ---- 色の道（0〜1 の数を色に）。止まり木の色を直線でつなぐ
const RAMP_MOSS = [[0, [30, 36, 34]], [0.35, [58, 92, 50]], [0.6, [128, 150, 84]], [0.82, [206, 200, 150]], [1, [246, 244, 230]]];
const RAMP_RUST = [[0, [40, 30, 34]], [0.4, [126, 58, 40]], [0.7, [204, 122, 64]], [1, [250, 226, 180]]];
const RAMP_FOG = [[0, [44, 64, 78]], [0.45, [104, 140, 150]], [0.75, [188, 206, 200]], [1, [246, 248, 242]]];
function rampCol(st, t, out) {         // out に [r, g, b] を入れて返す
  out = out || [0, 0, 0]; t = clampv(t, 0, 1);
  let k = 1; while (k < st.length - 1 && st[k][0] < t) k++;
  let a = st[k - 1], b = st[k], s = (t - a[0]) / Math.max(1e-9, b[0] - a[0]);
  for (let c = 0; c < 3; c++) out[c] = a[1][c] + (b[1][c] - a[1][c]) * s;
  return out;
}
// ---- ディザ：0〜1 の明るさ src（w × h）を 0 か 1 だけにする
function bayerMat(n) {                 // ベイヤー行列 n × n（n = 2, 4, 8）：0〜n²−1 を、近い数が離れるように並べる
  let m = [0], s = 1;
  while (s < n) { let t = new Array(4 * s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let v = 4 * m[y * s + x]; t[y * 2 * s + x] = v; t[y * 2 * s + x + s] = v + 2; t[(y + s) * 2 * s + x] = v + 3; t[(y + s) * 2 * s + x + s] = v + 1; } m = t; s *= 2; }
  return m;
}
function ditherThr(src, w, h, thr) { let o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) o[i] = src[i] >= thr ? 1 : 0; return o; }   // しきい値で切るだけ
function ditherBayer(src, w, h, n) {   // マスごとに、しきい値をベイヤー行列でずらす
  let M = bayerMat(n), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + x] = src[y * w + x] > (M[(y % n) * n + (x % n)] + 0.5) / (n * n) ? 1 : 0;
  return o;
}
function ditherFS(src, w, h) {         // フロイド–スタインバーグ：丸めたときの誤差を、右と下の 4 マスに 7・3・5・1（/16）で配る
  let e = Float64Array.from(src), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let i = y * w + x, v = e[i], q = v >= 0.5 ? 1 : 0, err = v - q; o[i] = q;
    if (x + 1 < w) e[i + 1] += (err * 7) / 16;
    if (y + 1 < h) { if (x > 0) e[i + w - 1] += (err * 3) / 16; e[i + w] += (err * 5) / 16; if (x + 1 < w) e[i + w + 1] += err / 16; }
  }
  return o;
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
