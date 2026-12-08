// ============================================
// 02 勾配ノイズ ─ 格子点に「値」ではなく「傾き（矢印）」を置くノイズ。パーリンノイズのしくみを自分で書く。
// マスの中の点では、4 すみそれぞれで「すみの矢印」と「すみからその点への向き」の内積をとり、5 次の重み 6t⁵ − 15t⁴ + 10t³ でまぜる。
// 格子点の上では、すみからの向きが 0 なので値はいつも 0。山と谷が格子点の間にできるので、値ノイズより格子が目立たない
// マウス 断面の高さ / ← → 格子の細かさ / G 矢印と格子 / N 新しい種 / S 画面を保存
// ============================================

const NCELL2 = [3, 5, 8, 14];              // ★ 絵の横に並ぶマスの数
const RES2 = 4;                            // ★ 1 画素ぶんの計算を何画素に広げるか
let seed2 = 1, nI2 = 1, arrows2 = true, imgV2 = null, imgG2 = null, dirty2 = true, row2 = 0.37;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed2);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty2 = true; }
function layout2() { let w = Math.floor((width - 110) / 2), h = Math.round(Math.min(w * 0.6, height - 440)); return { y: 150, w, h, xa: 40, xb: 70 + w, cell: w / NCELL2[nI2] }; }
function renderOne(v, fn) {
  let w = Math.max(1, Math.round(v.w / RES2)), h = Math.max(1, Math.round(v.h / RES2)), out = [0, 0, 0], img = createImage(w, h); img.loadPixels();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    rampCol(RAMP_MOSS, (fn(((x + 0.5) * RES2) / v.cell, ((y + 0.5) * RES2) / v.cell) + 1) / 2, out);
    let q = 4 * (y * w + x); img.pixels[q] = out[0]; img.pixels[q + 1] = out[1]; img.pixels[q + 2] = out[2]; img.pixels[q + 3] = 255;
  }
  img.updatePixels(); return img;
}

function draw() {
  background(...BG);
  hudTitle('勾配ノイズ：格子点に「傾き」を置く（パーリンノイズのしくみ）', 'マウス 断面の高さ　← → 格子の細かさ　G 矢印と格子　N 新しい種　S 画面を保存');
  let v = layout2(); nzFade = fade5;
  if (dirty2) { imgV2 = renderOne(v, vnoise2); imgG2 = renderOne(v, gnoise2); dirty2 = false; }
  if (mouseY > v.y && mouseY < v.y + v.h && ((mouseX > v.xa && mouseX < v.xa + v.w) || (mouseX > v.xb && mouseX < v.xb + v.w))) row2 = (mouseY - v.y) / v.cell;
  image(imgV2, v.xa, v.y, v.w, v.h); frameBox(v.xa, v.y, v.w, v.h);
  image(imgG2, v.xb, v.y, v.w, v.h); frameBox(v.xb, v.y, v.w, v.h);
  note('値ノイズ（01）：格子点に値', v.xa, v.y - 44, INK, 15);
  note('勾配ノイズ：格子点に傾き（矢印）、格子点の値は 0', v.xb, v.y - 44, INK, 15);
  let nx = NCELL2[nI2];
  if (arrows2) for (let px of [v.xa, v.xb]) {
    stroke(...INK, 60); strokeWeight(1);
    for (let i = 1; i < nx; i++) line(px + i * v.cell, v.y, px + i * v.cell, v.y + v.h);
    for (let j = 1; j * v.cell < v.h; j++) line(px, v.y + j * v.cell, px + v.w, v.y + j * v.cell);
  }
  if (arrows2) for (let j = 0; j * v.cell <= v.h + 0.5; j++) for (let i = 0; i <= nx; i++) {
    let h = hash2(i, j), x = v.xb + i * v.cell, y = v.y + j * v.cell, L = Math.min(30, v.cell * 0.35);
    stroke(...RUST); strokeWeight(2.5); arrowLine(x, y, x + nzGx[h] * L, y + nzGy[h] * L, 9);
    noStroke(); fill(...PANEL); circle(x, y, 7);
  }
  stroke(...SLATE); strokeWeight(2); dashLine(v.xa, v.y + row2 * v.cell, v.xa + v.w, v.y + row2 * v.cell, 6, 4); dashLine(v.xb, v.y + row2 * v.cell, v.xb + v.w, v.y + row2 * v.cell, 6, 4);
  // ---- 下：断面（点線の高さで横に切った値）
  let g = { x: v.xa + 30, y: v.y + v.h + 70, w: width - v.xa - 70, h: Math.max(120, height - (v.y + v.h + 70) - 80), x0: 0, x1: nx, y0: -1, y1: 1 };
  let xt = []; for (let i = 0; i <= nx; i++) xt.push(i);
  plotAxes(g, '横の位置（格子点 = 整数）', '断面：値ノイズ（緑）と勾配ノイズ（橙）、縦の線 = 格子点', xt, [-1, 0, 1]);
  stroke(...GRIDC); strokeWeight(1); for (let i = 0; i <= nx; i++) line(gX(g, i), g.y, gX(g, i), g.y + g.h);
  stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  let xs = [], a = [], b = []; for (let k = 0; k <= 600; k++) { let x = (nx * k) / 600; xs.push(x); a.push(vnoise2(x, row2)); b.push(gnoise2(x, row2)); }
  drawCurve(g, a, MOSS, 2.5, xs); drawCurve(g, b, RUST, 2.5, xs);
  if (Math.abs(row2 - Math.round(row2)) < 0.02) note('いま格子の線の上：勾配ノイズは格子点（縦の線）で 0 を通る', g.x + 10, g.y + 18, RUST, 13);
  note('種 ' + seed2 + '　断面の高さ y = ' + fmtN(row2, 2) + '（マウスを絵の上で上下に動かす。整数の高さに合わせると、勾配ノイズは格子点で 0）', v.xa, height - 22, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { nI2 = Math.min(NCELL2.length - 1, nI2 + 1); dirty2 = true; }
  if (key === LEFT_ARROW) { nI2 = Math.max(0, nI2 - 1); dirty2 = true; }
  if (key === 'g' || key === 'G') arrows2 = !arrows2;
  if (key === 'n' || key === 'N') { seed2++; nzSeed(seed2); dirty2 = true; }
  if (key === 's' || key === 'S') saveCanvas('gradient_noise', 'png');
  return false;
}

// やってみよう
// 1. 右の絵で、矢印の向いている側は明るく、反対側は暗くなっている？
// 2. マウスを格子の横線の高さに合わせて、断面の橙の線が格子点で 0 を通るのを確かめよう
// 3. 左右の絵をくらべて、格子の向き（縦・横）が目立つのはどちら？
// 4. kit の nzSeed で、矢印を 8 方向から 4 方向（上下左右）だけにすると、模様はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(31); let zero = true, cnt = 0;
  for (let j = -20; j <= 20; j++) for (let i = -20; i <= 20; i++) { cnt++; if (gnoise2(i, j) !== 0) zero = false; }
  check('格子点（整数の点）では、勾配ノイズはいつも 0（41 × 41 点でぴったり）', zero && cnt === 1681);
  seedRng(12); let inR = true, mx = 0;
  for (let k = 0; k < 100000; k++) { let v = gnoise2(rnd() * 600 - 300, rnd() * 600 - 300); mx = Math.max(mx, Math.abs(v)); if (!(Math.abs(v) <= 1 + 1e-12)) inR = false; }
  check('10 万点で、値はいつも −1〜1 の中（いちばん大きい |値| = ' + fmtN(mx, 3) + '）', inR && mx > 0.3);
  let gOk = true;                          // 格子点での傾き（数値微分）= その格子点の矢印 × √2
  for (let k = 0; k < 40; k++) { let i = k * 7 - 140, j = 13 - k * 3, h = hash2(i, j), e = 1e-5; let gx = (gnoise2(i + e, j) - gnoise2(i - e, j)) / (2 * e), gy = (gnoise2(i, j + e) - gnoise2(i, j - e)) / (2 * e); if (Math.hypot(gx - Math.SQRT2 * nzGx[h], gy - Math.SQRT2 * nzGy[h]) > 1e-4 * Math.SQRT2) gOk = false; }
  check('格子点での傾き（中心差分）= その格子点の矢印 × √2（相対誤差 1e-4 未満、40 点）', gOk);
  let L = 9, cont = true, e = 1e-3;          // 傾きの上限：重みの傾きの和 ≤ 2·1.875、内積 ≤ √2、矢印 1 → (3.75·√2 + 1)·√2 < 9
  for (let k = 0; k < 30000; k++) { let x = rnd() * 200, y = rnd() * 200, dx = (rnd() - 0.5) * 2 * e, dy = (rnd() - 0.5) * 2 * e; if (Math.abs(gnoise2(x + dx, y + dy) - gnoise2(x, y)) > L * (Math.abs(dx) + Math.abs(dy)) + 1e-12) cont = false; }
  check('つながっている：|f(p + δ) − f(p)| ≤ 9·(|δx| + |δy|)（上限は式から計算、3 万組）', cont);
  let s = 0; for (let k = 0; k < 40000; k++) s += gnoise2(rnd() * 1000, rnd() * 1000);
  check('広い範囲の平均はほぼ 0（4 万点の平均の大きさ < 0.03）', Math.abs(s / 40000) < 0.03);
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) a.push(gnoise2(i * 0.173, j * 0.211)); return hashNums(a); };
  let h1 = grid(5), h2 = grid(5), h3 = grid(6);
  check('同じ種 → 64 × 64 点の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
