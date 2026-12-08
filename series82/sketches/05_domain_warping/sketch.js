// ============================================
// 05 空間をゆがめる（ドメイン・ワーピング）─ ノイズを読む「場所」そのものを、別のノイズでずらす。
// 1 回：q = (fbm(p + a), fbm(p + b))、色 = fbm(p + k·q)。2 回：さらに r = (fbm(p + k·q + c), fbm(p + k·q + d)) で、色 = fbm(p + k·r)。
// ゆがみの強さ k と回数を変えると、大理石の筋や、煙が流れたような模様になる
// ↑↓ ゆがみの強さ k / 0 1 2 ゆがめる回数 / A ずらしの矢印 / T ゆっくり動かす / N 新しい種 / S 画面を保存
// ============================================

const KS5 = [0, 0.5, 1, 2, 4];             // ★ ゆがみの強さ k の候補
const SC5 = 2.2;                           // ★ 絵の横はばに入るノイズの大きさ
const OCT5 = 4;                            // ★ fBm のオクターブ数
const RES5 = 4;                            // ★ 1 画素ぶんの計算を何画素に広げるか
const RAMP5 = [[0, [34, 30, 36]], [0.3, [92, 58, 52]], [0.55, [184, 112, 70]], [0.75, [222, 196, 150]], [1, [248, 244, 232]]];   // ★ 色の道
let seed5 = 1, kI5 = 2, nw5 = 2, arrows5 = false, anim5 = false, t5 = 0, job5 = null, dirty5 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed5);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty5 = true; }
function fb5(x, y) { return fbm2(x, y, OCT5, 2, 0.5); }
function warpQ(x, y, t) { return [fb5(x + 0.0 + t, y + 0.0), fb5(x + 5.2, y + 1.3 - t)]; }   // 1 回目のずらし q
function warped(x, y, k, n, t, info) {     // ゆがめた値。info があれば q の大きさを入れる
  if (n === 0 || k === 0) { if (info) info.q = 0; return fb5(x, y); }
  let q = warpQ(x, y, t), px = x + k * q[0], py = y + k * q[1];
  if (n >= 2) { let r = [fb5(px + 1.7, py + 9.2), fb5(px + 8.3, py + 2.8)]; px = x + k * r[0]; py = y + k * r[1]; }
  if (info) info.q = Math.hypot(q[0], q[1]);
  return fb5(px, py);
}
function layout5() { let w = Math.min(width - 470, Math.round((height - 180) * 1.6)); return { x: 40, y: 100, w, h: Math.round(w / 1.6) }; }
function rebuild5() {
  let v = layout5(), w = Math.round(v.w / RES5), h = Math.round(v.h / RES5), k = KS5[kI5], n = nw5, t = t5, info = {};
  job5 = jobNew(w, h, (x, y, out) => {
    let f = warped((x / w) * SC5, (y / w) * SC5, k, n, t, info);
    rampCol(RAMP5, 0.5 + 0.8 * f, out);
    let m = clampv(info.q * 0.9, 0, 1);        // ずらしが大きい所は、少し青みがかった灰色をまぜる
    out[0] += (SLATE[0] - out[0]) * m * 0.35; out[1] += (SLATE[1] - out[1]) * m * 0.35; out[2] += (SLATE[2] - out[2]) * m * 0.35;
  }, job5);
  dirty5 = false;
}

function draw() {
  background(...BG);
  hudTitle('空間をゆがめる：ノイズを読む場所を、別のノイズでずらす f(p + k·q(p))', '↑↓ ゆがみの強さ k　0 1 2 ゆがめる回数　A ずらしの矢印　T ゆっくり動かす　N 新しい種　S 画面を保存');
  if (dirty5) rebuild5();
  jobRun(job5, 11);
  if (job5.done && anim5) { t5 += 0.04; dirty5 = true; }
  let v = layout5();
  jobShow(job5, v.x, v.y, v.w, v.h); frameBox(v.x, v.y, v.w, v.h);
  let k = KS5[kI5];
  if (arrows5) {                           // 1 回目のずらし k·q を矢印で（12 × 8 か所）
    stroke(...INK, 200); strokeWeight(1.5);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
      let px = v.x + ((i + 0.5) / 12) * v.w, py = v.y + ((j + 0.5) / 8) * v.h, nx = ((px - v.x) / v.w) * SC5, ny = ((py - v.y) / v.w) * SC5, q = warpQ(nx, ny, t5);
      let s = v.w / SC5;                      // ノイズの座標 1 → 画素
      noStroke(); fill(...INK); circle(px, py, 4); stroke(...INK, 200); arrowLine(px, py, px + k * q[0] * s, py + k * q[1] * s, 7);
    }
  }
  let rx = v.x + v.w + 30, rw = width - rx - 30;
  panelBox(rx, v.y, rw, 360);
  note('ゆがみの強さ k = ' + k + '　ゆがめる回数 ' + nw5, rx + 16, v.y + 32, RUST, 17);
  let lines = [
    ['0 回', 'f(p)　ふつうの fBm（03）'],
    ['1 回', 'q = (fbm(p + a), fbm(p + b))'],
    ['', 'f(p + k·q)　ずらした場所の値'],
    ['2 回', 'r = (fbm(p + k·q + c), …(+ d))'],
    ['', 'f(p + k·r)　ずらしをもう 1 回'],
  ];
  lines.forEach((l, i) => { let on = (nw5 === 0 && i === 0) || (nw5 >= 1 && (i === 1 || i === 2) && nw5 === 1) || (nw5 === 2 && i >= 1); note(l[0], rx + 16, v.y + 66 + i * 26, on ? INK : DIMC, 14); note(l[1], rx + 64, v.y + 66 + i * 26, on ? INK : DIMC, 14); });
  note('a〜d：ずらしどうしを似せない定数', rx + 16, v.y + 206, DIMC, 13);
  note('ずらしの大きさ |k·q| は k·√2 以下', rx + 16, v.y + 230, DIMC, 13);
  note('色：値が大きいほど明るい', rx + 16, v.y + 254, DIMC, 12);
  note(anim5 ? 'T：動かしている（a, b を少しずつ）' : 'T：描き終わるたびに 1 歩動かす', rx + 16, v.y + 286, anim5 ? MOSS : DIMC, 13);
  note('種 ' + seed5 + (job5.done ? '　描き終わり' : '　描いている… ' + Math.round((100 * job5.y) / job5.h) + '%'), rx + 16, v.y + 314, DIMC, 13);
  note('k = 0 か 0 回なら、03 の fBm そのもの。k を大きくするほど、模様が引きのばされて渦や筋になる', v.x, v.y + v.h + 30, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { kI5 = Math.min(KS5.length - 1, kI5 + 1); dirty5 = true; }
  if (key === DOWN_ARROW) { kI5 = Math.max(0, kI5 - 1); dirty5 = true; }
  if (key === '0' || key === '1' || key === '2') { nw5 = +key; dirty5 = true; }
  if (key === 'a' || key === 'A') arrows5 = !arrows5;
  if (key === 't' || key === 'T') anim5 = !anim5;
  if (key === 'n' || key === 'N') { seed5++; nzSeed(seed5); dirty5 = true; }
  if (key === 's' || key === 'S') saveCanvas('domain_warping', 'png');
  return false;
}

// やってみよう
// 1. k を 0 → 4 に上げながら、1 回と 2 回をくらべよう。どれが大理石、どれが煙に見える？
// 2. A で矢印を出して、矢印が長い所の模様がどう引きのばされているか見よう
// 3. ★ RAMP5 の色を変えて、木の皮・岩・水面のような色にしてみよう
// 4. warped の中の fb5 を、02 の gnoise2 だけ（1 オクターブ）にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(61); seedRng(6); let same = true;
  for (let i = 0; i < 1000; i++) { let x = rnd() * 10, y = rnd() * 10; if (warped(x, y, 0, 2, 0) !== fb5(x, y) || warped(x, y, 3, 0, 0) !== fb5(x, y)) same = false; }
  check('k = 0 か 0 回なら、ゆがめた値 = もとの fBm（1000 点でぴったり）', same);
  let bound = true;
  for (let i = 0; i < 2000; i++) { let x = rnd() * 10, y = rnd() * 10, q = warpQ(x, y, 0); if (Math.hypot(4 * q[0], 4 * q[1]) > 4 * Math.SQRT2 + 1e-12) bound = false; }
  check('ずらしの大きさ |k·q| ≤ k·√2（k = 4、2000 点）', bound);
  let inR = true; for (let i = 0; i < 20000; i++) { let v = warped(rnd() * 10, rnd() * 10, KS5[i % 5], i % 3, 0); if (!(Math.abs(v) <= 1 + 1e-12)) inR = false; }
  check('ゆがめても値は −1〜1 の中（2 万点）', inR);
  let Lf = 9 * (OCT5 / (2 - Math.pow(0.5, OCT5 - 1))), cont = true, e = 1e-4;   // fBm の傾きの上限（02 の 9 × Σ振幅×周波数 ÷ Σ振幅）
  for (let i = 0; i < 3000; i++) { let x = rnd() * 10, y = rnd() * 10, k = 2, L = Lf * (1 + k * 2 * Lf); if (Math.abs(warped(x + e, y, k, 1, 0) - warped(x, y, k, 1, 0)) > L * e + 1e-12) cont = false; }
  check('ゆがめてもつながっている：|f(p + δ) − f(p)| ≤ L·|δ|（L は式から計算、3000 組）', cont);
  let d = 0; for (let i = 0; i < 2000; i++) { let x = rnd() * 10, y = rnd() * 10; d += Math.abs(warped(x, y, 1, 1, 0) - fb5(x, y)); }
  check('k = 1 でゆがめると、絵は本当に変わる（差の平均 > 0.05）', d / 2000 > 0.05);
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) a.push(warped(i * 0.07, j * 0.07, 2, 2, 0)); return hashNums(a); };
  let h1 = grid(5), h2 = grid(5), h3 = grid(6);
  check('同じ種 → 32 × 32 点の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
// ---- 少しずつ描く：1 フレームに ms ミリ秒まで、上の行から順に画素を計算する（画面が止まらない）
// fn(x, y, out) が out = [r, g, b] を書く。描きかけの間は、前の絵を下に見せる
function jobNew(w, h, fn, prev) {
  let img = createImage(w, h); img.loadPixels();
  return { img, w, h, fn, y: 0, done: false, prevImg: prev ? (prev.done ? prev.img : prev.prevImg) : null };
}
function jobRun(job, ms) {
  if (job.done) return;
  let t0 = performance.now(), px = job.img.pixels, out = [0, 0, 0];
  while (job.y < job.h && performance.now() - t0 < ms) {
    for (let x = 0; x < job.w; x++) { job.fn(x, job.y, out); let q = 4 * (job.y * job.w + x); px[q] = out[0]; px[q + 1] = out[1]; px[q + 2] = out[2]; px[q + 3] = 255; }
    job.y++;
  }
  job.img.updatePixels();
  if (job.y >= job.h) job.done = true;
}
function jobShow(job, x, y, w, h) {    // 前の絵の上に、描けたところまで重ねる。下に進み具合
  if (!job.done && job.prevImg) image(job.prevImg, x, y, w, h);
  image(job.img, x, y, w, h);
  if (!job.done) { noStroke(); fill(...RUST); rect(x, y + h + 3, (w * job.y) / job.h, 4); }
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
