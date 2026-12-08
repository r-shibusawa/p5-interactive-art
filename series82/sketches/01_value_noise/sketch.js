// ============================================
// 01 値ノイズ ─ 2 次元の格子点に乱数（−1〜1）を置き、マスの中は 4 すみの値をなめらかな重みでまぜる。
// まず横に 2 回まぜ（上の辺と下の辺）、その 2 つを縦にまぜる。マウスをのせたマスで、その計算を 1 つずつ見せる。
// 弱点：値の山と谷が格子点に乗るので、とくに直線つなぎでは格子の向き（縦・横）が見えてしまう
// マウス マスの計算を見る / 1 2 3 つなぎ方 / ← → 格子の細かさ / G 格子の表示 / N 新しい種 / S 画面を保存
// ============================================

const NCELL = [3, 6, 12, 24];              // ★ 絵の横に並ぶマスの数
const RES1 = 4;                            // ★ 1 画素ぶんの計算を何画素に広げるか（大きいほど速いが粗い）
const FADE1 = [['直線', fadeLin], ['3 次', fade3], ['5 次', fade5]];
let seed1 = 1, nI = 1, fI = 2, grid1 = true, img1 = null, dirty1 = true, view1 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty1 = true; }
function layout1() { let w = Math.min(760, width - 520), h = Math.round(w * 0.62); return { x: 40, y: 110, w, h, cell: w / NCELL[nI] }; }
function render1(v) {                      // 小さな画像に計算して、あとで広げて表示
  let w = Math.max(1, Math.round(v.w / RES1)), h = Math.max(1, Math.round(v.h / RES1)), out = [0, 0, 0];
  img1 = createImage(w, h); img1.loadPixels(); nzFade = FADE1[fI][1];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = vnoise2(((x + 0.5) * RES1) / v.cell, ((y + 0.5) * RES1) / v.cell); rampCol(RAMP_MOSS, (n + 1) / 2, out);
    let q = 4 * (y * w + x); img1.pixels[q] = out[0]; img1.pixels[q + 1] = out[1]; img1.pixels[q + 2] = out[2]; img1.pixels[q + 3] = 255;
  }
  img1.updatePixels(); dirty1 = false;
}

function draw() {
  background(...BG);
  hudTitle('値ノイズ：格子点の乱数を、マスの中でなめらかにまぜる', 'マウス マスの計算を見る　1 2 3 つなぎ方　← → 格子の細かさ　G 格子の表示　N 新しい種　S 画面を保存');
  let v = layout1(); view1 = v;
  if (dirty1) render1(v);
  image(img1, v.x, v.y, v.w, v.h); frameBox(v.x, v.y, v.w, v.h);
  let nx = NCELL[nI], ny = Math.ceil(v.h / v.cell - 1e-9);
  if (grid1) {
    stroke(...INK, 70); strokeWeight(1);
    for (let i = 1; i < nx; i++) line(v.x + i * v.cell, v.y, v.x + i * v.cell, v.y + v.h);
    for (let j = 1; j * v.cell < v.h; j++) line(v.x, v.y + j * v.cell, v.x + v.w, v.y + j * v.cell);
    if (nx <= 12) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let py = v.y + j * v.cell; if (py > v.y + v.h + 0.5) continue; let c = rampCol(RAMP_MOSS, (nzV[hash2(i, j)] + 1) / 2); stroke(...PANEL); strokeWeight(2); fill(...c); circle(v.x + i * v.cell, py, nx <= 6 ? 16 : 10); }
  }
  // ---- 右：マウスの下のマスの計算
  let rx = v.x + v.w + 30, rw = width - rx - 30; panelBox(rx, v.y, rw, 500);
  let inside = mouseX >= v.x && mouseX < v.x + v.w && mouseY >= v.y && mouseY < v.y + v.h;
  let px = inside ? (mouseX - v.x) / v.cell : 1.37, py = inside ? (mouseY - v.y) / v.cell : 0.62;
  nzFade = FADE1[fI][1];
  let i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j, u = nzFade(fx), w = nzFade(fy);
  let a = nzV[hash2(i, j)], b = nzV[hash2(i + 1, j)], c = nzV[hash2(i, j + 1)], d = nzV[hash2(i + 1, j + 1)];
  let top = a + (b - a) * u, bot = c + (d - c) * u, val = top + (bot - top) * w;
  noFill(); stroke(...RUST); strokeWeight(3); rect(v.x + i * v.cell, v.y + j * v.cell, v.cell, v.cell);
  noStroke(); fill(...RUST); circle(v.x + px * v.cell, v.y + py * v.cell, 10);
  note(inside ? 'マウスの下のマス（' + i + ', ' + j + '）' : 'マウスを絵の上にのせてみよう（例のマス）', rx + 16, v.y + 30, INK, 16);
  let bx = rx + 50, by = v.y + 84, bs = Math.min(200, rw - 220);   // 2 × 2 の図
  noStroke(); fill(...PANEL); stroke(...LINEC); rect(bx, by, bs, bs);
  let dotV = (x, y, s, val) => { stroke(...INK); strokeWeight(1); fill(...rampCol(RAMP_MOSS, (val + 1) / 2)); circle(x, y, 18); noStroke(); fill(...INK); textSize(13); textAlign(CENTER, CENTER); text(s + ' ' + fmtN(val, 2), x, y + (y > by + bs / 2 ? 22 : -22)); };
  stroke(...SLATE); strokeWeight(2); line(bx + fx * bs, by, bx + fx * bs, by + bs);
  dotV(bx, by, "a", a); dotV(bx + bs, by, "b", b); dotV(bx, by + bs, "c", c); dotV(bx + bs, by + bs, "d", d);
  noStroke(); fill(...SLATE); circle(bx + fx * bs, by, 10); circle(bx + fx * bs, by + bs, 10); fill(...RUST); circle(bx + fx * bs, by + fy * bs, 12);
  let ty = by + bs + 60, tx = rx + 16;
  note('マスの中の位置 (fx, fy) = (' + fmtN(fx, 2) + ', ' + fmtN(fy, 2) + ')　つなぎ方：' + FADE1[fI][0], tx, ty, INK, 14);
  note('重み u = fade(fx) = ' + fmtN(u, 3) + '　w = fade(fy) = ' + fmtN(w, 3), tx, ty + 24, INK, 14);
  note('上の辺：a + (b − a)·u = ' + fmtN(top, 3), tx, ty + 52, SLATE, 14);
  note('下の辺：c + (d − c)·u = ' + fmtN(bot, 3), tx, ty + 76, SLATE, 14);
  note('縦にまぜる：上 + (下 − 上)·w = ' + fmtN(val, 3), tx, ty + 104, RUST, 16);
  note('（関数で計算した値 vnoise2 = ' + fmtN(vnoise2(px, py), 3) + '）', tx, ty + 128, DIMC, 13);
  note('種 ' + seed1 + '　マスの数 ' + nx + '　つなぎ方 ' + FADE1[fI][0] + '（1 にすると、格子の縦横の線やひし形が見えてくる）', v.x, v.y + v.h + 30, DIMC, 14);
  note('弱点：山と谷が格子点の上にしかできないので、形が格子の向きにそろいやすい。02 の勾配ノイズでくらべよう', v.x, v.y + v.h + 54, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { fI = +key - 1; dirty1 = true; }
  if (key === RIGHT_ARROW) { nI = Math.min(NCELL.length - 1, nI + 1); dirty1 = true; }
  if (key === LEFT_ARROW) { nI = Math.max(0, nI - 1); dirty1 = true; }
  if (key === 'g' || key === 'G') grid1 = !grid1;
  if (key === 'n' || key === 'N') { seed1++; nzSeed(seed1); dirty1 = true; }
  if (key === 's' || key === 'S') saveCanvas('value_noise', 'png');
  return false;
}

// やってみよう
// 1. マウスをマスのすみに近づけると、値はそのすみの格子点の値に近づく？ まん中では 4 つの平均？
// 2. 1（直線つなぎ）にして、格子の線が見えるか探そう。3（5 次）とくらべる
// 3. ← → でマスを細かくすると、どんな模様に見える？（雲？ 砂？）
// 4. ★ RAMP_MOSS の代わりに RAMP_FOG や RAMP_RUST を使ってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let saveF = nzFade; nzSeed(21);
  check('格子点（整数の点）では、値 = その格子点の乱数（3 つのつなぎ方、21 × 21 点でぴったり）', FADE1.every((f) => { nzFade = f[1]; for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) if (vnoise2(i, j) !== nzV[hash2(i, j)]) return false; return true; }));
  check('マスのまん中の値 = 4 すみの平均（どのつなぎ方も fade(½) = ½ なので）', FADE1.every((f) => { nzFade = f[1]; for (let k = 0; k < 50; k++) { let i = k - 25, j = 3 * k - 70; if (!near(vnoise2(i + 0.5, j + 0.5), (nzV[hash2(i, j)] + nzV[hash2(i + 1, j)] + nzV[hash2(i, j + 1)] + nzV[hash2(i + 1, j + 1)]) / 4, 1e-12)) return false; } return true; }));
  nzFade = fade5; seedRng(8); let inR = true;
  for (let k = 0; k < 100000; k++) { let v = vnoise2(rnd() * 600 - 300, rnd() * 600 - 300); if (!(v >= -1 && v <= 1)) inR = false; }
  check('10 万点で、値はいつも −1〜1 の中', inR);
  let lo = Math.min(...nzV), hi = Math.max(...nzV), L = (hi - lo) * 1.875, cont = true, h = 1e-3;
  for (let k = 0; k < 30000; k++) { let x = rnd() * 200, y = rnd() * 200, dx = (rnd() - 0.5) * 2 * h, dy = (rnd() - 0.5) * 2 * h; if (Math.abs(vnoise2(x + dx, y + dy) - vnoise2(x, y)) > L * (Math.abs(dx) + Math.abs(dy)) + 1e-12) cont = false; }
  check('つながっている：|f(p + δ) − f(p)| ≤ L·(|δx| + |δy|)、L = （値の幅）× 1.875（3 万組）', cont && L > 0);
  check('表は 256 マスでくり返す：f(x + 256, y) = f(x, y)', [[0.3, 0.7], [12.25, -5.5], [-40.1, 9.9]].every(([x, y]) => near(vnoise2(x + 256, y), vnoise2(x, y), 1e-9)));
  let grid = (s) => { nzSeed(s); let a = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) a.push(vnoise2(i * 0.173, j * 0.211)); return hashNums(a); };
  let h1 = grid(5), h2 = grid(5), h3 = grid(6);
  check('同じ種 → 64 × 64 点の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
  nzFade = saveF;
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
