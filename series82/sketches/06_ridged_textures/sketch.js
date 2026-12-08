// ============================================
// 06 尾根と質感 ─ 同じ勾配ノイズ（02）に、ちょっとした関数をかけるだけで、ちがう質感になる。
// 乱流 Σ|n|：0 の所が谷の筋になって煙のよう。尾根 Σ(1 − |n|)²：0 の所が鋭い尾根になって山脈のよう。
// 年輪：中心からの距離にノイズを足して、小数の部分をとる（木目）。縞：sin(x + 乱流) で、ゆれる縞（大理石）
// （細胞のような模様のウォーリーノイズは、シリーズ 22 の 10 へ）
// 1〜4 断面を見る質感 / ↑↓ ゆがみの強さ / ← → 模様の大きさ / N 新しい種 / S 画面を保存
// ============================================

const NAMES6 = ['乱流 Σ|n|', '尾根 Σ(1 − |n|)²', '年輪（木目）', '縞（大理石）'];
const SCS6 = [2, 3, 4.5, 7];               // ★ 模様の大きさの候補（絵の横はばに入るノイズのマス数）
const AMPS6 = [0, 0.25, 0.5, 1, 2];        // ★ ゆがみの強さの候補（年輪と縞で使う）
const OCT6 = 5;                            // ★ 重ねる枚数
const WOOD6 = [[0, [92, 54, 30]], [0.5, [168, 110, 62]], [0.85, [214, 170, 112]], [1, [232, 196, 140]]], MARBLE6 = [[0, [58, 66, 78]], [0.25, [130, 140, 150]], [0.6, [224, 226, 222]], [1, [250, 250, 246]]];   // ★ 年輪と大理石の色の道
let seed6 = 1, sel6 = 0, aI6 = 2, sI6 = 1, jobs6 = [], dirty6 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed6);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty6 = true; }
function turb6(x, y, oct) { let s = 0, a = 1, f = 1, t = 0; for (let o = 0; o < oct; o++) { s += a * Math.abs(gnoise2(x * f + o * 31.7, y * f - o * 17.3)); t += a; a *= 0.5; f *= 2; } return s / t; }   // 0〜1
function ridge6(x, y, oct) { let s = 0, a = 1, f = 1, t = 0; for (let o = 0; o < oct; o++) { let r = 1 - Math.abs(gnoise2(x * f + o * 31.7, y * f - o * 17.3)); s += a * r * r; t += a; a *= 0.5; f *= 2; } return s / t; }   // 0〜1
function wood6(x, y, amp, cx, cy) { let d = Math.hypot(x - cx, y - cy) * 2.2 + amp * fbm2(x, y, 3, 2, 0.5); return d - Math.floor(d); }   // 0〜1 未満
function marble6(x, y, amp) { return 0.5 + 0.5 * Math.sin(x * 4 + y * 1.5 + amp * 6 * turb6(x, y, OCT6)); }   // 0〜1
function tex6(kind, x, y, amp) {
  if (kind === 0) return turb6(x, y, OCT6);
  if (kind === 1) return ridge6(x, y, OCT6);
  if (kind === 2) { let w = wood6(x, y, amp, 1.1, 0.7); return 0.55 + 0.45 * Math.pow(w, 3) - 0.25 * Math.pow(1 - w, 8); }   // 年輪の明るい所・暗い所の形
  return Math.pow(marble6(x, y, amp), 0.6);
}
function layout6() { let pw = Math.floor((width - 430) / 2), ph = Math.round(Math.min(pw * 0.62, (height - 200) / 2)); return { pw, ph, x0: 40, y0: 110, gap: 50 }; }
function rebuild6() {
  let L = layout6(), w = Math.round(L.pw / 3), h = Math.round(L.ph / 3), sc = SCS6[sI6], amp = AMPS6[aI6];
  jobs6 = [0, 1, 2, 3].map((k) => jobNew(w, h, (x, y, out) => rampCol([RAMP_FOG, RAMP_MOSS, WOOD6, MARBLE6][k], tex6(k, (x / w) * sc, (y / w) * sc, amp), out), jobs6[k]));
  dirty6 = false;
}

function draw() {
  background(...BG);
  hudTitle('尾根と質感：|n| や 1 − |n|、年輪、縞で、ノイズの見た目を作り分ける', '1〜4 断面を見る質感　↑↓ ゆがみの強さ（年輪・縞）　← → 模様の大きさ　N 新しい種　S 画面を保存');
  if (dirty6) rebuild6();
  for (let k = 0; k < 4; k++) jobRun(jobs6[k], 3);
  let L = layout6();
  for (let k = 0; k < 4; k++) {
    let x = L.x0 + (k % 2) * (L.pw + 24), y = L.y0 + Math.floor(k / 2) * (L.ph + L.gap);
    jobShow(jobs6[k], x, y, L.pw, L.ph);
    noFill(); stroke(...(k === sel6 ? RUST : LINEC)); strokeWeight(k === sel6 ? 3 : 1); rect(x, y, L.pw, L.ph);
    note((k + 1) + '  ' + NAMES6[k], x, y - 8, k === sel6 ? RUST : INK, 15);
  }
  // ---- 右：選んだ質感の断面と式
  let rx = L.x0 + 2 * L.pw + 54, rw = width - rx - 30, sc = SCS6[sI6], amp = AMPS6[aI6];
  let g = { x: rx + 30, y: L.y0 + 20, w: rw - 40, h: 170, x0: 0, x1: sc, y0: -1, y1: 1 };
  plotAxes(g, '横の位置', '断面（まん中の高さ）', [0, sc], [-1, 0, 1]);
  let xs = [], base = [], tx = []; for (let k = 0; k <= 300; k++) { let x = (sc * k) / 300, y = (0.31 * sc); xs.push(x); base.push(gnoise2(x, y)); tx.push(tex6(sel6, x, y, amp)); }
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  drawCurve(g, base, SLATE, 1.5, xs); drawCurve(g, tx, RUST, 2.5, xs);
  legend(g.x, g.y + g.h + 50, [[SLATE, 'もとのノイズ n（1 枚目）'], [RUST, NAMES6[sel6]]]);
  let fy = g.y + g.h + 110;
  let F = [['乱流', 'Σ a·|n(f·p)| ÷ Σ a　（0〜1）', 'n = 0 の所が、細い谷の筋になる'], ['尾根', 'Σ a·(1 − |n(f·p)|)² ÷ Σ a　（0〜1）', 'n = 0 の所が、とがった尾根になる'],
           ['年輪', 'd = 距離·2.2 + k·fbm(p)、d − ⌊d⌋', 'k = 0 なら、まん丸の輪'], ['縞', '½ + ½·sin(4x + 1.5y + 6k·乱流)', 'k = 0 なら、まっすぐな縞']];
  F.forEach((f, i) => { let on = i === sel6; note(f[0] + '：' + f[1], rx, fy + i * 46, on ? RUST : INK, on ? 14 : 13); note(f[2], rx + 16, fy + i * 46 + 20, DIMC, 12); });
  note('ゆがみの強さ k = ' + amp + '（年輪・縞）', rx, fy + 196, INK, 13); note('模様の大きさ ' + sc + '　種 ' + seed6, rx, fy + 218, INK, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4'].includes(key)) sel6 = +key - 1;
  if (key === UP_ARROW) { aI6 = Math.min(AMPS6.length - 1, aI6 + 1); dirty6 = true; }
  if (key === DOWN_ARROW) { aI6 = Math.max(0, aI6 - 1); dirty6 = true; }
  if (key === RIGHT_ARROW) { sI6 = Math.min(SCS6.length - 1, sI6 + 1); dirty6 = true; }
  if (key === LEFT_ARROW) { sI6 = Math.max(0, sI6 - 1); dirty6 = true; }
  if (key === 'n' || key === 'N') { seed6++; nzSeed(seed6); dirty6 = true; }
  if (key === 's' || key === 'S') saveCanvas('ridged_textures', 'png');
  return false;
}

// やってみよう
// 1. 1 と 2 の断面で、もとのノイズが 0 を横切る所に、谷（乱流）と尾根（尾根）ができているのを確かめよう
// 2. ↓ で k = 0 にすると、年輪と縞はどんな形になる？ そこから少しずつ上げよう
// 3. ★ WOOD6・MARBLE6 の色を変えて、石・氷・溶岩のような質感を作ろう
// 4. 尾根の (1 − |n|)² の 2 乗を 4 乗にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(71); let lat = true;
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (turb6(i, j, 1) !== 0 || ridge6(i, j, 1) !== 1) lat = false;
  check('格子点では n = 0 なので、乱流（1 枚）= 0、尾根（1 枚）= 1（ぴったり、169 点）', lat);
  seedRng(7); let inR = true;
  for (let k = 0; k < 20000; k++) { let x = rnd() * 50, y = rnd() * 50, a = turb6(x, y, OCT6), b = ridge6(x, y, OCT6), w = wood6(x, y, 1, 0, 0), m = marble6(x, y, 1); if (!(a >= 0 && a <= 1 + 1e-12 && b >= 0 && b <= 1 + 1e-12 && w >= 0 && w < 1 && m >= 0 && m <= 1)) inR = false; }
  check('乱流・尾根・縞は 0〜1、年輪は 0 以上 1 未満（2 万点）', inR);
  let ring = true;
  for (let k = 0; k < 200; k++) { let r = 0.1 + rnd() * 2, a1 = rnd() * 6.28, a2 = rnd() * 6.28; if (!near(wood6(r * Math.cos(a1), r * Math.sin(a1), 0, 0, 0), wood6(r * Math.cos(a2), r * Math.sin(a2), 0, 0, 0), 1e-9)) ring = false; }
  check('ゆがみ 0 の年輪は、中心からの距離だけで決まる（まん丸の輪、200 組）', ring);
  let stripe = true;
  for (let k = 0; k < 200; k++) { let x = rnd() * 5, y = rnd() * 5, t = rnd(); if (!near(marble6(x + 1.5 * t, y - 4 * t, 0), marble6(x, y, 0), 1e-9)) stripe = false; }
  check('ゆがみ 0 の縞は、縞の向き (1.5, −4) に動いても同じ値（まっすぐな縞、200 組）', stripe);
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) for (let k = 0; k < 4; k++) a.push(tex6(k, i * 0.09, j * 0.09, 0.5)); return hashNums(a); };
  let h1 = grid(5), h2 = grid(5), h3 = grid(6);
  check('同じ種 → 4 つの質感 × 32 × 32 点の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
