// ============================================
// 00 でたらめとなめらか ─ 同じ横 1 本の線を、2 つのやり方で描きくらべる。
// 上：1 点ごとに新しい乱数（白色雑音）。となりどうしに関係がないので、ギザギザ。
// 下：とびとびの「格子点」にだけ乱数を置き、間をなめらかにつなぐ（ノイズ）。つなぎ方（直線・3 次・5 次）で、つなぎ目の見た目が変わる
// 1 2 3 つなぎ方（直線・3 次・5 次）/ ← → 格子の間隔 / スペース 流す ⇔ 止める / N 新しい種 / S 画面を保存
// ============================================

const CELLS = [30, 60, 120, 240];          // ★ 格子点の間隔（画素）
const STEP0 = 4;                           // ★ 白色雑音の 1 点の幅（画素）
const SPEED0 = 1.2;                        // ★ 流れる速さ（画素 / フレーム）
const FADES = [['直線', fadeLin, 1], ['3 次 3t² − 2t³', fade3, 1.5], ['5 次 6t⁵ − 15t⁴ + 10t³', fade5, 1.875]];   // [名前, 関数, 傾きのいちばん大きい値]
let seed0 = 1, cellI = 2, fadeI = 2, run0 = true, scroll0 = 0, white0 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  newSeed0(seed0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newSeed0(s) {                     // 種から、白色雑音の列と、ノイズの格子点の値を作る
  seed0 = s; seedRng(s); white0 = []; for (let i = 0; i < 4096; i++) white0.push(rnd() * 2 - 1);
  nzSeed(s);
}

function draw() {
  background(...BG);
  hudTitle('でたらめとなめらか：1 点ごとの乱数と、格子点の乱数をなめらかにつないだノイズ', '1 2 3 つなぎ方（直線・3 次・5 次）　← → 格子の間隔　スペース 流す ⇔ 止める　N 新しい種　S 画面を保存');
  nzFade = FADES[fadeI][1];
  if (run0) scroll0 += SPEED0;
  let x0 = 40, x1 = width - 40, cell = CELLS[cellI];
  // ---- 上：白色雑音
  let g1 = { x: x0, y: 120, w: x1 - x0, h: 150 }, mid1 = g1.y + g1.h / 2;
  frameBox(g1.x, g1.y, g1.w, g1.h);
  note('上：1 点ごとに新しい乱数（白色雑音）　となりの点と関係がない', g1.x, g1.y - 8, INK, 15);
  stroke(...RUST); strokeWeight(1.5); noFill(); beginShape();
  let sh = Math.floor(scroll0 / STEP0);
  for (let x = x0; x <= x1; x += STEP0) { let i = ((Math.floor((x - x0) / STEP0) + sh) % 4096 + 4096) % 4096; vertex(x, mid1 - white0[i] * (g1.h / 2 - 6)); }
  endShape();
  // ---- 下：なめらかなノイズ
  let g2 = { x: x0, y: 330, w: x1 - x0, h: 220 }, mid2 = g2.y + g2.h / 2, amp = g2.h / 2 - 8;
  frameBox(g2.x, g2.y, g2.w, g2.h);
  note('下：格子点（●）にだけ乱数を置き、間をつなぐ（ノイズ）　つなぎ方：' + FADES[fadeI][0] + '　格子の間隔 ' + cell + ' 画素', g2.x, g2.y - 8, INK, 15);
  let off = scroll0 / cell;                // 画面の左はしのノイズの座標
  stroke(...GRIDC); strokeWeight(1);
  for (let k = Math.ceil(off); k <= off + g2.w / cell; k++) { let x = x0 + (k - off) * cell; line(x, g2.y, x, g2.y + g2.h); }
  stroke(...MOSS); strokeWeight(3); noFill(); beginShape();
  for (let x = x0; x <= x1; x += 2) vertex(x, mid2 - vnoise1(off + (x - x0) / cell) * amp);
  endShape();
  for (let k = Math.ceil(off); k <= off + g2.w / cell; k++) { let x = x0 + (k - off) * cell; noStroke(); fill(...INK); circle(x, mid2 - nzV[hash1(k)] * amp, 9); }
  // ---- いちばん下：傾き（となりとの差 ÷ 幅）。直線つなぎは格子点で傾きがとぶ
  let g3 = { x: x0, y: 600, w: x1 - x0, h: 120 }, mid3 = g3.y + g3.h / 2;
  frameBox(g3.x, g3.y, g3.w, g3.h);
  note('ノイズの傾き（グラフの坂の急さ）：直線つなぎは格子点で急にとぶ、3 次・5 次はつながる', g3.x, g3.y - 8, INK, 15);
  stroke(...LINEC); line(g3.x, mid3, g3.x + g3.w, mid3);
  stroke(...SLATE); strokeWeight(2); noFill(); beginShape();
  let h = 0.5 / cell, sc = (g3.h / 2 - 6) / (1.3 * FADES[fadeI][2]);
  for (let x = x0; x <= x1; x += 2) { let u = off + (x - x0) / cell, d = (vnoise1(u + h) - vnoise1(u - h)) / (2 * h); vertex(x, clampv(mid3 - d * sc, g3.y + 2, g3.y + g3.h - 2)); }
  endShape();
  note('種 ' + seed0 + '　白色雑音はどこを拡大してもギザギザ。ノイズは「近い場所は近い値」なので、山や雲のような形に見える', x0, height - 46, DIMC, 14);
  note('格子点の上では、ノイズの値はその格子点の乱数そのもの（●の上を線が必ず通る）', x0, height - 24, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1') fadeI = 0;
  if (key === '2') fadeI = 1;
  if (key === '3') fadeI = 2;
  if (key === RIGHT_ARROW) cellI = Math.min(CELLS.length - 1, cellI + 1);
  if (key === LEFT_ARROW) cellI = Math.max(0, cellI - 1);
  if (key === ' ') run0 = !run0;
  if (key === 'n' || key === 'N') newSeed0(seed0 + 1);
  if (key === 's' || key === 'S') saveCanvas('white_vs_smooth', 'png');
  return false;
}

// やってみよう
// 1. 1 2 3 でつなぎ方を変えて、下の「傾き」のグラフをくらべよう。直線つなぎのとびは、目で見てもわかる？
// 2. ← → で格子の間隔を変えると、山の大きさはどう変わる？ いちばん小さい間隔だと、白色雑音に近づく？
// 3. ★ STEP0 を 1 にすると、上の線はどう見える？
// 4. N で種を変えても、同じ種にもどせば同じ線になることを確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(11); let saveF = nzFade;
  check('格子点（整数）の上では、ノイズの値 = その格子点の乱数（3 つのつなぎ方とも、ぴったり）', FADES.every((f) => { nzFade = f[1]; for (let k = -50; k <= 50; k++) if (vnoise1(k) !== nzV[hash1(k)]) return false; return true; }));
  let inR = true; seedRng(5); nzFade = fade5;
  for (let i = 0; i < 100000; i++) { let v = vnoise1(rnd() * 2000 - 1000); if (!(v >= -1 && v <= 1)) inR = false; }
  check('10 万点で、値ノイズはいつも −1〜1 の中', inR);
  let dmax = 0; for (let i = 0; i < 256; i++) dmax = Math.max(dmax, Math.abs(nzV[hash1(i + 1)] - nzV[hash1(i)]));
  let cont = true, cnt = 0;
  for (let f of FADES) {                   // 傾きの上限 L = （となりの格子点の差の最大）×（つなぎ方の傾きの最大）
    nzFade = f[1]; let L = dmax * f[2], h = 1e-3;
    for (let i = 0; i < 20000; i++) { let x = rnd() * 400 - 200; cnt++; if (Math.abs(vnoise1(x + h) - vnoise1(x)) > L * h + 1e-12) cont = false; }
  }
  check('つながっている：|f(x + h) − f(x)| ≤ L·h（L は格子点の差とつなぎ方から計算、6 万組）', cont && cnt === 60000);
  check('つなぎ方：f(0) = 0、f(1) = 1、f(½) = ½（3 つとも）', FADES.every((f) => f[1](0) === 0 && f[1](1) === 1 && near(f[1](0.5), 0.5, 1e-15)));
  let sl = (fn, t) => (fn(t + 1e-6) - fn(t - 1e-6)) / 2e-6;
  check('3 次・5 次のつなぎ方は、はし（t = 0, 1）で傾き 0。直線は 1', near(sl(fade3, 0), 0, 1e-5) && near(sl(fade3, 1), 0, 1e-5) && near(sl(fade5, 0), 0, 1e-5) && near(sl(fade5, 1), 0, 1e-5) && near(sl(fadeLin, 0.5), 1, 1e-6));
  let grid = (s) => { nzSeed(s); let a = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) a.push(vnoise1(i * 0.37 + j * 23.1)); return hashNums(a); };
  let h1 = grid(3), h2 = grid(3), h3 = grid(4);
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
