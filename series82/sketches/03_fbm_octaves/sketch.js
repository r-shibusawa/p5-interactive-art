// ============================================
// 03 重ねて細かく（fBm）─ 同じノイズを、周波数をラクナリティ倍（ふつう 2 倍）、振幅をゲイン倍（ふつう半分）にしながら何枚も重ねる。
// 1 枚目が大きな形、2 枚目からが細かいでこぼこ。重ねた枚数をオクターブ数という。上に 1 枚ずつ、下に足し合わせた絵と断面
// ↑↓ オクターブ数 / ← → ゲイン（振幅の倍率）/ L ラクナリティ（周波数の倍率）/ N 新しい種 / S 画面を保存
// ============================================

const GAINS = [0.3, 0.4, 0.5, 0.6, 0.7];   // ★ ゲインの候補
const LACS = [1.5, 2, 2.5, 3];             // ★ ラクナリティの候補
const SCALE3 = 3.2;                        // ★ 絵の横はばに入る、1 枚目のマスの数
const MAXO = 8;                            // ★ いちばん多いオクターブ数
let seed3 = 1, oct3 = 5, gI3 = 2, lI3 = 1, job3 = null, layers3 = [], dirty3 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed3);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty3 = true; }
function layerVal(x, y, o, lac, gain) { return Math.pow(gain, o) * gnoise2(x * Math.pow(lac, o) + o * 31.7, y * Math.pow(lac, o) - o * 17.3); }   // fbm2 の中の o 枚目（振幅つき）
function rebuild3() {
  let gain = GAINS[gI3], lac = LACS[lI3], o3 = oct3, bw = Math.min(560, Math.round(width * 0.46)), bh = Math.round(bw * 0.62);
  job3 = jobNew(Math.round(bw / 3), Math.round(bh / 3), (x, y, out) => rampCol(RAMP_FOG, (1.5 * fbm2((x / (bw / 3)) * SCALE3, (y / (bw / 3)) * SCALE3, o3, lac, gain) + 1) / 2, out), job3);
  job3.bw = bw; job3.bh = bh;
  layers3 = [];                            // 上の小さな絵：1 枚ずつ（振幅も見えるように、同じ色の目盛りで）
  for (let o = 0; o < Math.min(o3, 6); o++) {
    let w = 72, h = 44, img = createImage(w, h), out = [0, 0, 0]; img.loadPixels();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { rampCol(RAMP_FOG, (layerVal((x / w) * SCALE3, (y / w) * SCALE3, o, lac, gain) + 1) / 2, out); let q = 4 * (y * w + x); img.pixels[q] = out[0]; img.pixels[q + 1] = out[1]; img.pixels[q + 2] = out[2]; img.pixels[q + 3] = 255; }
    img.updatePixels(); layers3.push(img);
  }
  dirty3 = false;
}

function draw() {
  background(...BG);
  hudTitle('重ねて細かく（fBm）：周波数を上げ、振幅を下げながらノイズを重ねる', '↑↓ オクターブ数　← → ゲイン（振幅の倍率）　L ラクナリティ（周波数の倍率）　N 新しい種　S 画面を保存');
  if (dirty3) rebuild3();
  jobRun(job3, 10);
  let gain = GAINS[gI3], lac = LACS[lI3];
  // ---- 上：1 枚ずつ
  let n = layers3.length, pw = Math.min(180, (width - 80 - (n - 1) * 16) / Math.max(1, n)), ph = pw * 0.61;
  for (let o = 0; o < n; o++) {
    let x = 40 + o * (pw + 16), y = 118;
    image(layers3[o], x, y, pw, ph); frameBox(x, y, pw, ph);
    note((o + 1) + ' 枚目', x, y + ph + 17, INK, 13); note('周波数 ×' + fmtN(Math.pow(lac, o), 2) + '　振幅 ×' + fmtN(Math.pow(gain, o), 3), x, y + ph + 34, DIMC, 12);
    if (o < n - 1) note('+', x + pw + 3, y + ph / 2 + 5, RUST, 16);
  }
  if (oct3 > 6) note('（7 枚目より先は省略。合計にはふくまれている）', 40 + 6 * (pw + 16), 118 + ph / 2, DIMC, 12);
  // ---- 下左：合計の絵
  let by = 118 + ph + 74, bw = job3.bw, bh = job3.bh;
  jobShow(job3, 40, by, bw, bh); frameBox(40, by, bw, bh);
  note('合計 ÷ 振幅の合計（' + oct3 + ' 枚）= fBm（色は 1.5 倍に強めて表示）', 40, by - 8, INK, 15);
  // ---- 下右：断面（まん中の高さ）。1 枚ずつ足していくと形が細かくなる
  let gx = 40 + bw + 70, g = { x: gx, y: by, w: width - gx - 40, h: bh, x0: 0, x1: SCALE3, y0: -1, y1: 1 };
  plotAxes(g, '横の位置', '断面：1 枚目だけ（点線）→ 足していく（濃いほど枚数が多い）', [0, 1, 2, 3], [-1, 0, 1]);
  let yy = (bh / 2) / (bw) * SCALE3, xs = [], tot = 0;
  for (let k = 0; k <= 400; k++) xs.push((SCALE3 * k) / 400);
  let acc = xs.map(() => 0);
  for (let o = 0; o < oct3; o++) {
    tot += Math.pow(gain, o);
    for (let k = 0; k < xs.length; k++) acc[k] += layerVal(xs[k], yy, o, lac, gain);
    let col = o === oct3 - 1 ? RUST : [SLATE[0], SLATE[1], SLATE[2], 60 + (150 * o) / Math.max(1, oct3 - 1)];
    stroke(...col); strokeWeight(o === oct3 - 1 ? 2.5 : 1.5);
    let pts = []; for (let k = 0; k < xs.length; k++) pts.push([gX(g, xs[k]), gY(g, acc[k] / tot)]);
    if (o === 0) { for (let k = 0; k + 1 < pts.length; k += 2) line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]); } else polyline(pts);
  }
  let ty = by + bh + 34;
  note('オクターブ ' + oct3 + '　ラクナリティ ' + lac + '（周波数の倍率）　ゲイン ' + gain + '（振幅の倍率）　種 ' + seed3, 40, ty, INK, 15);
  note('ゲインが大きいほど細かいでこぼこが強い（ざらざら）、小さいほどなめらか。ゲイン 0.5・ラクナリティ 2 がよく使われる組', 40, ty + 24, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { oct3 = Math.min(MAXO, oct3 + 1); dirty3 = true; }
  if (key === DOWN_ARROW) { oct3 = Math.max(1, oct3 - 1); dirty3 = true; }
  if (key === RIGHT_ARROW) { gI3 = Math.min(GAINS.length - 1, gI3 + 1); dirty3 = true; }
  if (key === LEFT_ARROW) { gI3 = Math.max(0, gI3 - 1); dirty3 = true; }
  if (key === 'l' || key === 'L') { lI3 = (lI3 + 1) % LACS.length; dirty3 = true; }
  if (key === 'n' || key === 'N') { seed3++; nzSeed(seed3); dirty3 = true; }
  if (key === 's' || key === 'S') saveCanvas('fbm_octaves', 'png');
  return false;
}

// やってみよう
// 1. オクターブを 1 → 8 にふやしていくと、どこから先は見た目が変わらなくなる？（画面の画素より細かい）
// 2. ゲイン 0.7 と 0.3 で、山の地図・雲・岩肌のどれに見える？
// 3. L でラクナリティを 1.5 にすると、1 枚ずつの大きさが近くなる。どう見える？
// 4. ★ SCALE3 を変えて、1 枚目の大きさを変えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(41); seedRng(4); let same = true, cnt = 0;
  for (let k = 0; k < 2000; k++) { let x = rnd() * 100, y = rnd() * 100; cnt++; if (fbm2(x, y, 1, 2, 0.5) !== gnoise2(x, y)) same = false; }
  check('1 オクターブの fBm = もとのノイズそのもの（2000 点でぴったり）', same && cnt === 2000);
  let sumOk = true;
  for (let k = 0; k < 500; k++) { let x = rnd() * 50, y = rnd() * 50, s = 0, t = 0; for (let o = 0; o < 6; o++) { s += layerVal(x, y, o, 2.5, 0.6); t += Math.pow(0.6, o); } if (!near(fbm2(x, y, 6, 2.5, 0.6), s / t, 1e-12)) sumOk = false; }
  check('fBm = 1 枚ずつの和 ÷ 振幅の和（6 枚、500 点、1e-12）', sumOk);
  let inR = true;
  for (let k = 0; k < 100000; k++) { let v = fbm2(rnd() * 400, rnd() * 400, 1 + (k % MAXO), LACS[k % 4], GAINS[k % 5]); if (!(Math.abs(v) <= 1 + 1e-12)) inR = false; }
  check('10 万点で、fBm はいつも −1〜1 の中（いろいろな組み合わせ）', inR);
  let rough = (o) => { let s = 0, h = 0.01; for (let k = 0; k < 4000; k++) { let x = k * 0.013, y = 7.7; s += Math.abs(fbm2(x + h, y, o, 2, 0.5) - 2 * fbm2(x, y, o, 2, 0.5) + fbm2(x - h, y, o, 2, 0.5)); } return s; };
  let r1 = rough(1), r3 = rough(3), r6 = rough(6);
  check('オクターブを増やすほど細かくでこぼこ（曲がり方 = 2 階の差の和：1 枚 < 3 枚 < 6 枚、6 枚は 1 枚の 2 倍より大きい）', r1 < r3 && r3 < r6 && r6 > 2 * r1);
  check('ゲイン 0 なら、何枚重ねても 1 枚目と同じ', [[1.3, 2.2], [5.5, 0.4]].every(([x, y]) => near(fbm2(x, y, 5, 2, 0), gnoise2(x, y), 1e-15)));
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) a.push(fbm2(i * 0.05, j * 0.05, 5, 2, 0.5)); return hashNums(a); };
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
