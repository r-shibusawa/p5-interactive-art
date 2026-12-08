// ============================================
// 04 等高線の地形 ─ fBm（03）の値を「高さ」と見て、地図をつくる。高さで色を分け、海面より下は海にする。
// 等高線はマーチング・スクエア：格子の 1 マスごとに 4 すみが「その高さ以上か未満か」を調べ（16 通り）、辺の上の通る点を直線の補間で求めてつなぐ。
// （ランダムに真ん中をずらして山を作る中点変位法はシリーズ 2 の 14 へ）
// ↑↓ 海面の高さ / ← → 等高線の間隔 / C 等高線 あり ⇔ なし / マウス その場所の高さ / N 新しい種 / S 画面を保存
// ============================================

const GX4 = 160, GY4 = 100;                // ★ 高さを計算する格子の点の数
const SC4 = 0.028;                         // ★ 格子 1 つぶんのノイズの座標（小さいほど大きな大陸）
const OCT4 = 6;                            // ★ fBm のオクターブ数
const STEPS4 = [0.05, 0.1, 0.2];           // ★ 等高線の間隔の候補
let seed4 = 1, sea4 = 0, stI4 = 1, cont4 = true, hgt4 = null, buf4 = null, dirty4 = true, nseg4 = 0, land4 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  nzSeed(seed4); makeHeights();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); dirty4 = true; }
function makeHeights() {                   // 高さ = fBm を 1.6 倍（−1〜1 に収める）
  hgt4 = new Float64Array(GX4 * GY4);
  for (let j = 0; j < GY4; j++) for (let i = 0; i < GX4; i++) hgt4[j * GX4 + i] = clampv(1.6 * fbm2(i * SC4, j * SC4, OCT4, 2, 0.5), -1, 1);
  dirty4 = true;
}
function landCol(h, sea, shade, out) {     // 高さ → 色。海は深いほど濃く、陸は 砂 → 苔 → 岩 → 雪
  if (h < sea) { let d = clampv((sea - h) / 0.8, 0, 1); out[0] = 120 - 80 * d; out[1] = 160 - 90 * d; out[2] = 176 - 70 * d; return out; }
  let t = (h - sea) / Math.max(0.05, 1 - sea);
  rampCol([[0, [214, 196, 140]], [0.08, [150, 160, 90]], [0.45, [74, 110, 52]], [0.75, [120, 108, 92]], [0.92, [236, 236, 230]], [1, [250, 250, 248]]], t, out);
  for (let c = 0; c < 3; c++) out[c] = clampv(out[c] * shade, 0, 255);
  return out;
}
function rebuild4(dw, dh) {                // 地図の絵と等高線を、バッファに 1 回だけ描く
  let img = createImage(GX4, GY4), out = [0, 0, 0]; img.loadPixels(); land4 = 0;
  for (let j = 0; j < GY4; j++) for (let i = 0; i < GX4; i++) {
    let h = hgt4[j * GX4 + i], hx = hgt4[j * GX4 + Math.min(GX4 - 1, i + 1)] - hgt4[j * GX4 + Math.max(0, i - 1)], hy = hgt4[Math.min(GY4 - 1, j + 1) * GX4 + i] - hgt4[Math.max(0, j - 1) * GX4 + i];
    if (h >= sea4) land4++;
    landCol(h, sea4, clampv(1 - 2.2 * (hx + hy), 0.65, 1.25), out);   // 左上から光が当たったような陰
    let q = 4 * (j * GX4 + i); img.pixels[q] = out[0]; img.pixels[q + 1] = out[1]; img.pixels[q + 2] = out[2]; img.pixels[q + 3] = 255;
  }
  img.updatePixels(); land4 /= GX4 * GY4;
  if (!buf4 || buf4.width !== dw || buf4.height !== dh) { if (buf4) buf4.remove(); buf4 = createGraphics(dw, dh); buf4.pixelDensity(1); }
  buf4.clear(); buf4.image(img, 0, 0, dw, dh); nseg4 = 0;
  let sx = dw / (GX4 - 1), sy = dh / (GY4 - 1), st = STEPS4[stI4];
  if (cont4) for (let k = Math.ceil(-1 / st); k * st <= 1; k++) {
    let lev = k * st; if (lev < sea4) continue;
    let segs = isoSegs(hgt4, GX4, GY4, lev); nseg4 += segs.length;
    let major = Math.abs(lev / (st * 5) - Math.round(lev / (st * 5))) < 1e-6;
    buf4.stroke(40, 46, 40, major ? 150 : 80); buf4.strokeWeight(major ? 1.6 : 0.9);
    for (let s of segs) buf4.line(s[0] * sx, s[1] * sy, s[2] * sx, s[3] * sy);
  }
  let coast = isoSegs(hgt4, GX4, GY4, sea4); nseg4 += coast.length;
  buf4.stroke(...RUST); buf4.strokeWeight(2.2);
  for (let s of coast) buf4.line(s[0] * sx, s[1] * sy, s[2] * sx, s[3] * sy);
  dirty4 = false;
}

function draw() {
  background(...BG);
  hudTitle('等高線の地形：fBm を高さにして、マーチング・スクエアで等高線を引く', '↑↓ 海面の高さ　← → 等高線の間隔　C 等高線 あり ⇔ なし　マウス その場所の高さ　N 新しい種　S 画面を保存');
  let dw = Math.min(width - 400, Math.round((height - 200) * 1.6)), dh = Math.round(dw / 1.6), ox = 40, oy = 100;
  if (dirty4 || !buf4 || buf4.width !== dw) rebuild4(dw, dh);
  image(buf4, ox, oy); frameBox(ox, oy, dw, dh);
  let rx = ox + dw + 30;
  panelBox(rx, oy, width - rx - 30, 300);
  note('海面の高さ ' + fmtN(sea4, 2), rx + 16, oy + 32, SLATE, 17);
  note('陸の割合 ' + fmtN(land4 * 100, 1) + '%', rx + 16, oy + 60, INK, 15);
  note('等高線の間隔 ' + STEPS4[stI4] + '（5 本ごとに太く）', rx + 16, oy + 86, INK, 14);
  note('線分の数 ' + nseg4 + '（橙 = 海岸線）', rx + 16, oy + 110, INK, 14);
  note('種 ' + seed4 + '　格子 ' + GX4 + '×' + GY4 + '　' + OCT4 + ' オクターブ', rx + 16, oy + 136, DIMC, 13);
  if (mouseX >= ox && mouseX < ox + dw && mouseY >= oy && mouseY < oy + dh) {
    let gi = ((mouseX - ox) / dw) * (GX4 - 1), gj = ((mouseY - oy) / dh) * (GY4 - 1), i = Math.min(GX4 - 2, Math.floor(gi)), j = Math.min(GY4 - 2, Math.floor(gj)), fx = gi - i, fy = gj - j;
    let h = (1 - fy) * ((1 - fx) * hgt4[j * GX4 + i] + fx * hgt4[j * GX4 + i + 1]) + fy * ((1 - fx) * hgt4[(j + 1) * GX4 + i] + fx * hgt4[(j + 1) * GX4 + i + 1]);
    note('高さ ' + fmtN(h, 3) + ' → ' + (h >= sea4 ? '陸（海面 +' + fmtN(h - sea4, 2) + '）' : '海（深さ ' + fmtN(sea4 - h, 2) + '）'), rx + 16, oy + 168, h >= sea4 ? MOSS : SLATE, 14);
    noFill(); stroke(...INK); strokeWeight(1.5); circle(mouseX, mouseY, 14);
  } else note('マウスを地図にのせると、高さを表示', rx + 16, oy + 168, DIMC, 13);
  // ---- マーチング・スクエアの 16 通りの例（小さな図）
  let ex = rx + 16, ey = oy + 200, es = 28;
  note('●= 高さ以上、○= 未満 → 線の引き方', ex, ey, INK, 13);
  [[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 1, 1, 0]].forEach((c, k) => {
    let x = ex + 6 + k * (es + 30), y = ey + 18;
    noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, es, es);
    let cs = [[x, y], [x + es, y], [x + es, y + es], [x, y + es]];
    for (let q = 0; q < 4; q++) { stroke(...INK); strokeWeight(1); if (c[q]) fill(...INK); else noFill(); circle(cs[q][0], cs[q][1], 8); }
    stroke(...RUST); strokeWeight(2.5);
    if (k === 0) line(x + es / 2, y, x, y + es / 2);
    if (k === 1) line(x, y + es / 2, x + es, y + es / 2);
    if (k === 2) { line(x + es / 2, y, x + es, y + es / 2); line(x, y + es / 2, x + es / 2, y + es); }
    if (k === 3) line(x + es / 2, y + es, x, y + es / 2);
  });
  note('3 つ目は鞍点：まん中の平均で決める', ex, ey + 72, DIMC, 12);
  note('辺の上の点 = 両はしの高さを直線でつないで、ちょうど その高さ になる所', 40, oy + dh + 30, DIMC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { sea4 = Math.min(0.9, Math.round((sea4 + 0.05) * 100) / 100); dirty4 = true; }
  if (key === DOWN_ARROW) { sea4 = Math.max(-0.9, Math.round((sea4 - 0.05) * 100) / 100); dirty4 = true; }
  if (key === RIGHT_ARROW) { stI4 = Math.min(STEPS4.length - 1, stI4 + 1); dirty4 = true; }
  if (key === LEFT_ARROW) { stI4 = Math.max(0, stI4 - 1); dirty4 = true; }
  if (key === 'c' || key === 'C') { cont4 = !cont4; dirty4 = true; }
  if (key === 'n' || key === 'N') { seed4++; nzSeed(seed4); makeHeights(); }
  if (key === 's' || key === 'S') saveCanvas('noise_landscape', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で海面を上げ下げしよう。島が 2 つに分かれるのは、海面がいくつのとき？
// 2. 等高線がこみ合っている所は、急な坂？ ゆるい坂？
// 3. ★ OCT4 を 1 や 8 にすると、海岸線の形はどう変わる？
// 4. ★ SC4 を小さくすると大陸、大きくすると群島になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(51); let nx = 60, ny = 40, g = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = fbm2(i * 0.07, j * 0.07, 4, 2, 0.5);
  let H = (i, j) => g[j * nx + i], tot = 0, onEdge = true, sameCell = true;
  for (let lev of [-0.3, -0.1, 0, 0.15, 0.3]) for (let s of isoSegs(g, nx, ny, lev)) {
    for (let e = 0; e < 4; e += 2) {
      let x = s[e], y = s[e + 1], h;
      if (Number.isInteger(x)) { let j = Math.min(ny - 2, Math.floor(y)); h = H(x, j) + (H(x, j + 1) - H(x, j)) * (y - j); }
      else if (Number.isInteger(y)) { let i = Math.min(nx - 2, Math.floor(x)); h = H(i, y) + (H(i + 1, y) - H(i, y)) * (x - i); }
      else { onEdge = false; continue; }
      tot++; if (!near(h, lev, 1e-9)) onEdge = false;
    }
    let cx = Math.floor(Math.min(s[0], s[2]) + 1e-9), cy = Math.floor(Math.min(s[1], s[3]) + 1e-9);
    if (Math.max(s[0], s[2]) > cx + 1 + 1e-9 || Math.max(s[1], s[3]) > cy + 1 + 1e-9) sameCell = false;
  }
  check('等高線の線分のはしは全部マスの辺の上、辺の直線の補間でちょうど その高さ（1e-9、はし ' + tot + ' 個）', onEdge && tot > 100);
  check('1 本の線分の両はしは、同じ 1 マスの中', sameCell && tot > 0);
  let pl = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pl[j * nx + i] = i - 23.3;
  let ps = isoSegs(pl, nx, ny, 0);
  check('平らな坂 h = x − 23.3 の高さ 0 の線は、x = 23.3 のまっすぐな縦線（線分 ' + (ny - 1) + ' 本）', ps.length === ny - 1 && ps.every((s) => near(s[0], 23.3, 1e-12) && near(s[2], 23.3, 1e-12)));
  let fr = [-0.5, -0.2, 0, 0.2, 0.5].map((sea) => { let c = 0; for (let v of g) if (v >= sea) c++; return c / g.length; });
  check('海面を上げるほど陸の割合は減る（5 段階）', fr.every((v, i) => i === 0 || v <= fr[i - 1]) && fr[0] > fr[4]);
  let grid = (sd) => { nzSeed(sd); let a = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) a.push(fbm2(i * SC4, j * SC4, OCT4, 2, 0.5)); return hashNums(a); };
  let h1 = grid(5), h2 = grid(5), h3 = grid(6);
  check('同じ種 → 64 × 64 点の高さの指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
// ---- マーチング・スクエア：格子の高さ g（nx × ny）から、高さ lev の等高線を線分の集まりで返す（格子の座標で）
// 4 すみが lev 以上か未満かで 16 通り。辺の上の点は、両はしの高さの直線の補間でちょうど lev になる場所
function isoSegs(g, nx, ny, lev) {
  let segs = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i + 1], d = g[(j + 1) * nx + i];
    let code = (a >= lev ? 8 : 0) | (b >= lev ? 4 : 0) | (c >= lev ? 2 : 0) | (d >= lev ? 1 : 0);
    if (code === 0 || code === 15) continue;
    let T = () => [i + (lev - a) / (b - a), j], R = () => [i + 1, j + (lev - b) / (c - b)];
    let B = () => [i + (lev - d) / (c - d), j + 1], L = () => [i, j + (lev - a) / (d - a)];
    let add = (p, q) => segs.push([p[0], p[1], q[0], q[1]]), mid = (a + b + c + d) / 4 >= lev;
    switch (code) {
      case 1: case 14: add(L(), B()); break;
      case 2: case 13: add(B(), R()); break;
      case 3: case 12: add(L(), R()); break;
      case 4: case 11: add(T(), R()); break;
      case 6: case 9: add(T(), B()); break;
      case 7: case 8: add(L(), T()); break;
      case 5: if (mid) { add(L(), T()); add(B(), R()); } else { add(T(), R()); add(L(), B()); } break;   // 鞍点：まん中の平均で決める
      case 10: if (mid) { add(T(), R()); add(L(), B()); } else { add(L(), T()); add(B(), R()); } break;
    }
  }
  return segs;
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
