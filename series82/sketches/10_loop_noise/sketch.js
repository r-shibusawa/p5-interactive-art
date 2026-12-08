// ============================================
// 10 最初と最後がつながる動き（ループするノイズ）─ ノイズを「時間 t」でそのまま読むと、元にもどらない。
// そこで、時間を円の上の角度 θ = 2π·t / T にして、ノイズを円周 (R·cos θ, R·sin θ) の上で読む。円を 1 周すると同じ点にもどるので、周期 T で必ず元どおり。
// ここでは輪の形も円周の上で読む：f(ρ·cos φ, ρ·sin φ + R·cos θ, R·sin θ)（φ = 輪の上の角度）。輪も時間も、どちらもとぎれずにつながる
// ↑↓ 周期 T / ← → 時間の円の半径 R / スペース 止める ⇔ 動かす / N 新しい種 / S 画面を保存
// ============================================

const PERIODS10 = [60, 120, 240, 480];     // ★ 周期 T（フレーム。60 フレーム = 1 秒）
const RADII10 = [0, 0.3, 0.6, 1.2, 2];     // ★ 時間の円の半径 R（大きいほど 1 周の間に大きく変わる）
const RINGS10 = 9;                         // ★ 輪の数
const RHO10 = 1.1;                         // ★ 輪の形を読む円の半径（大きいほどでこぼこが細かい）
const AMP10 = 0.45;                        // ★ でこぼこの大きさ（輪の半径に対する割合）
let seed10 = 1, pI10 = 2, rI10 = 2, run10 = true, t10 = 0, hist10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed10);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function loopVal(phi, theta, R, ring) {    // 輪 ring の角度 phi、時間の角度 theta でのノイズ（−1〜1）
  return fbm3(RHO10 * Math.cos(phi) + ring * 7.3, RHO10 * Math.sin(phi) + R * Math.cos(theta), R * Math.sin(theta) + ring * 3.1, 3, 2, 0.5);
}

function draw() {
  background(...BG);
  hudTitle('最初と最後がつながる動き：時間を円にして、ノイズを円周の上で読む', '↑↓ 周期 T　← → 時間の円の半径 R　スペース 止める ⇔ 動かす　N 新しい種　S 画面を保存');
  let T = PERIODS10[pI10], R = RADII10[rI10];
  if (run10) t10 = (t10 + 1) % T;
  let th = (2 * Math.PI * t10) / T;
  // ---- 左：輪
  let size = Math.min(height - 150, width - 520), cx = 40 + size / 2, cy = 100 + size / 2;
  noStroke(); fill(...PANEL); rect(40, 100, size, size); frameBox(40, 100, size, size);
  let cols = [SLATE, MOSS, RUST, PLUM, SAND];
  for (let r = RINGS10 - 1; r >= 0; r--) {
    let base = (size * 0.35 * (r + 1)) / RINGS10, pts = [];
    for (let k = 0; k <= 180; k++) { let phi = (2 * Math.PI * k) / 180, rad = base * (1 + AMP10 * loopVal(phi, th, R, r) * (0.4 + 0.6 * r / RINGS10)); pts.push([cx + rad * Math.cos(phi), cy + rad * Math.sin(phi)]); }
    let c = cols[r % cols.length]; stroke(...c); strokeWeight(2.2); fill(...c, 26); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE);
  }
  // ---- 右上：時間の円（ノイズを読む場所）
  let rx = 40 + size + 40, rw = width - rx - 30, dcx = rx + 100, dcy = 210, dr = 80;
  panelBox(rx, 100, rw, 230);
  note('時間の円：θ = 2π·t / T', rx + 16, 126, INK, 15);
  stroke(...LINEC); strokeWeight(1); line(dcx - dr - 10, dcy, dcx + dr + 10, dcy); line(dcx, dcy - dr - 10, dcx, dcy + dr + 10);
  let rd = R > 0 ? (dr * R) / 2 : 0;
  noFill(); stroke(...RUST); strokeWeight(2.5); circle(dcx, dcy, 2 * rd);
  noStroke(); fill(...RUST); circle(dcx + rd * Math.cos(th), dcy + rd * Math.sin(th), 12);
  stroke(...INK); strokeWeight(2); line(dcx + rd, dcy - 8, dcx + rd, dcy + 8);
  note('｜= つなぎ目（θ = 0 = 2π）', rx + 200, 170, INK, 13);
  note('T = ' + T + ' フレーム（' + fmtN(T / 60, 1) + ' 秒）', rx + 200, 196, INK, 13);
  note('R = ' + R + (R === 0 ? '（止まったまま）' : ''), rx + 200, 220, INK, 13);
  note('t = ' + t10 + ' / ' + T, rx + 200, 244, RUST, 13);
  note('点が 1 周すると、同じ場所にもどる', rx + 200, 276, DIMC, 12);
  note('→ 絵も必ず同じにもどる', rx + 200, 296, DIMC, 12);
  // ---- 右下：1 か所の値の 1 周ぶん（はしとはしが同じ高さ）
  let g = { x: rx + 40, y: 380, w: rw - 60, h: Math.max(120, height - 380 - 110), x0: 0, x1: T, y0: -1, y1: 1 };
  plotAxes(g, '時間 t（フレーム）', '輪 1 つの 1 か所（φ = 0）の値の 1 周ぶん', [0, T / 2, T], [-1, 0, 1]);
  let ys = [], dmax = 0; for (let k = 0; k <= T; k++) ys.push(loopVal(0, (2 * Math.PI * k) / T, R, 4));
  for (let k = 1; k <= T; k++) dmax = Math.max(dmax, Math.abs(ys[k] - ys[k - 1]));
  drawCurve(g, ys, SLATE, 2.5);
  noStroke(); fill(...RUST); circle(gX(g, t10), gY(g, ys[t10]), 10);
  stroke(...INK); strokeWeight(1); dashLine(g.x, gY(g, ys[0]), g.x + g.w, gY(g, ys[0]), 4, 4);
  note('|f(0) − f(T)| = ' + Math.abs(ys[0] - ys[T]).toExponential(1) + '　（点線 = f(0) の高さ。右はしもここにもどる）', rx, g.y + g.h + 50, INK, 13);
  note('となりのフレームとの差のいちばん大きい値 ' + fmtN(dmax, 3) + '（つなぎ目でもとばない）', rx, g.y + g.h + 72, DIMC, 13);
  note('種 ' + seed10, 40, height - 16, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { pI10 = Math.min(PERIODS10.length - 1, pI10 + 1); t10 = 0; }
  if (key === DOWN_ARROW) { pI10 = Math.max(0, pI10 - 1); t10 = 0; }
  if (key === RIGHT_ARROW) rI10 = Math.min(RADII10.length - 1, rI10 + 1);
  if (key === LEFT_ARROW) rI10 = Math.max(0, rI10 - 1);
  if (key === ' ') run10 = !run10;
  if (key === 'n' || key === 'N') { seed10++; nzSeed(seed10); }
  if (key === 's' || key === 'S') saveCanvas('loop_noise', 'png');
  return false;
}

// やってみよう
// 1. R = 0 にすると止まる。R を大きくすると、1 周の間の動きはどう変わる？
// 2. T を短くすると、同じ R でも速く動く。気持ちのよいループの T と R を探そう
// 3. loopVal の時間の部分を、円ではなく t そのもの（R·t / T）にすると、つなぎ目で何が起きる？
// 4. ★ RHO10 と AMP10 を変えて、花・アメーバ・波紋のような輪にしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(111); seedRng(11); let closeT = true, closeP = true, worst = 0;
  for (let k = 0; k < 400; k++) {
    let phi = rnd() * 6.3, R = RADII10[1 + (k % 4)], r = k % RINGS10, T = PERIODS10[k % 4];
    let a = loopVal(phi, 0, R, r), b = loopVal(phi, (2 * Math.PI * T) / T, R, r); worst = Math.max(worst, Math.abs(a - b)); if (!near(a, b, 1e-12)) closeT = false;
    let th = rnd() * 6.3; if (!near(loopVal(0, th, R, r), loopVal(2 * Math.PI, th, R, r), 1e-12)) closeP = false;
  }
  check('時間のループ：f(0) = f(T)（400 か所、1e-12。いちばん大きい差 ' + worst.toExponential(1) + '）', closeT);
  check('輪の形も閉じている：φ = 0 と φ = 2π で同じ値（1e-12）', closeP);
  let still = true; for (let k = 0; k < 200; k++) { let phi = rnd() * 6.3; if (loopVal(phi, 0, 0, 2) !== loopVal(phi, rnd() * 6.3, 0, 2)) still = false; }
  check('R = 0 なら時間で変わらない（ぴったり同じ値）', still);
  let change = (R) => { let s = 0; for (let k = 0; k < 300; k++) { let phi = (k * 0.37) % 6.28; s += Math.abs(loopVal(phi, Math.PI, R, k % RINGS10) - loopVal(phi, 0, R, k % RINGS10)); } return s / 300; };
  let c1 = change(0.3), c2 = change(1.2);
  check('半径 R が大きいほど、半周で大きく変わる（R = 0.3：' + fmtN(c1, 3) + ' < R = 1.2：' + fmtN(c2, 3) + '）', c1 < c2 && c1 > 0);
  let inR = true; for (let k = 0; k < 20000; k++) { let v = loopVal(rnd() * 6.3, rnd() * 6.3, 2, k % RINGS10); if (!(Math.abs(v) <= 1 + 1e-12)) inR = false; }
  check('値はいつも −1〜1 の中（2 万点）', inR);
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) a.push(loopVal(i * 0.2, j * 0.2, 0.6, 3)); return hashNums(a); };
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
