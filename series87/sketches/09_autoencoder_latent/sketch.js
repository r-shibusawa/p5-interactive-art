// ============================================
// 09 形を 2 つの数に縮める（オートエンコーダ）─ 16 × 16 の自作の図形（円・四角・三角、位置と大きさと向きはいろいろ）360 枚を、
// 符号化側のネットワーク（256 → 32 → 2）で 2 つの数 z に縮め、復号側（2 → 32 → 256）で元にもどすように学習する（勾配は手で書いた逆伝播、Adam）。
// 左は z の地図：点 = 各図形の z（色と形で種類）、背景 = 地図の各場所の z から復号した図形。マウスを動かすと右に大きく復号する。
// 地図の上を動くと、形がなめらかに変わる。確率的なしくみ（VAE）で行動を作る話はシリーズ 75 の 13 へ
// マウス 地図の上で z を選ぶ / スペース 学習を止める・動かす / R 最初から / N 種
// ============================================

const NPER9 = 120, HID9 = 32, BATCH9 = 16, LR9 = 0.003;   // ★ 種類ごとの枚数、隠れ層、バッチの大きさ、学習率
const KIND9 = ['円', '四角', '三角'];
let seed9 = 1, run9 = true, data9 = [], enc9 = null, dec9 = null, ae9 = null, ad9 = null, step9 = 0, loss9 = [], zs9 = [], box9 = [-1, 1, -1, 1], mos9 = null, hov9 = [0, 0], big9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  mos9 = makeBuf(320, 320); big9 = makeBuf(16, 16);
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function glyph(kind, cx, cy, sz, ang) { // 16 × 16 の図形（画素の中を 3 × 3 に分けて、入っている割合 = なめらかなふち）
  let img = new Float64Array(256), ca = Math.cos(ang), sa = Math.sin(ang);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    let c = 0;
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      let x = i + (sx + 0.5) / 3 - cx, y = j + (sy + 0.5) / 3 - cy, u = ca * x + sa * y, v = -sa * x + ca * y, inside;
      if (kind === 0) inside = x * x + y * y < sz * sz;
      else if (kind === 1) inside = Math.abs(u) < sz * 0.85 && Math.abs(v) < sz * 0.85;
      else { let ins = true; for (let k = 0; k < 3; k++) { let a = ang + Math.PI / 2 + (2 * Math.PI * k) / 3; if (Math.cos(a) * x + Math.sin(a) * y > sz * 0.55) ins = false; } inside = ins; }
      if (inside) c++;
    }
    img[j * 16 + i] = c / 9;
  }
  return img;
}
function makeData(n) { let d = []; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) d.push({ x: glyph(k, 7.5 + rndRange(-2, 2), 7.5 + rndRange(-2, 2), rndRange(3.5, 6), rndRange(0, Math.PI)), kind: k }); return d; }
function aeMake() { return { enc: mlpMake([256, HID9, 2], ['tanh', 'lin']), dec: mlpMake([2, HID9, 256], ['tanh', 'sig']) }; }
function aeLoss(ae, x, gE, gD) {        // 1 枚の損失 = 画素の 2 乗誤差の平均。gE, gD があれば勾配を足しこむ
  let fe = mlpFwd(ae.enc, x), fd = mlpFwd(ae.dec, fe.out), y = fd.out, L = 0, g = new Float64Array(256);
  for (let p = 0; p < 256; p++) { let e = y[p] - x[p]; L += e * e; g[p] = (2 * e) / 256; }
  if (gD) { let gz = mlpBwd(ae.dec, fd, g, gD); mlpBwd(ae.enc, fe, gz, gE); }
  return L / 256;
}
function trainStep(ae, ad, data) {      // ミニバッチ 1 回
  let gE = mlpZero(ae.enc), gD = mlpZero(ae.dec), L = 0;
  for (let b = 0; b < BATCH9; b++) L += aeLoss(ae, data[rndInt(data.length)].x, gE, gD);
  adamStep(ae.enc, gE, ad.e, LR9, 1 / BATCH9); adamStep(ae.dec, gD, ad.d, LR9, 1 / BATCH9);
  return L / BATCH9;
}
function fullLoss(ae, data) { let L = 0; for (let d of data) L += aeLoss(ae, d.x); return L / data.length; }
function restart9() { rngPush(seed9); data9 = makeData(NPER9); ae9 = aeMake(); ad9 = { e: adamMake(ae9.enc), d: adamMake(ae9.dec) }; rngPop(); step9 = 0; loss9 = []; refreshMap(); }
function refreshMap() {                 // 全部の z と、地図の範囲と、背景の復号図（10 × 10）
  zs9 = data9.map((d) => mlpFwd(ae9.enc, d.x).out);
  let xs = zs9.map((z) => z[0]), ys = zs9.map((z) => z[1]), mx = 0.1 * (Math.max(...xs) - Math.min(...xs)) + 1e-3, my = 0.1 * (Math.max(...ys) - Math.min(...ys)) + 1e-3;
  box9 = [Math.min(...xs) - mx, Math.max(...xs) + mx, Math.min(...ys) - my, Math.max(...ys) + my];
  mos9.loadPixels();
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
    let z = [box9[0] + (box9[1] - box9[0]) * (a + 0.5) / 10, box9[3] - (box9[3] - box9[2]) * (b + 0.5) / 10], y = mlpFwd(ae9.dec, z).out;
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { let v = y[(j >> 1) * 16 + (i >> 1)], o = 4 * ((b * 32 + j) * 320 + a * 32 + i); mos9.pixels[o] = 22 + 60 * v; mos9.pixels[o + 1] = 40 + 90 * v; mos9.pixels[o + 2] = 31 + 70 * v; mos9.pixels[o + 3] = 255; }
  }
  mos9.updatePixels();
}
function showGlyph(img, x, y, s, col) { noStroke(); for (let p = 0; p < 256; p++) { fill(col[0] * img[p], col[1] * img[p], col[2] * img[p]); rect(x + (p % 16) * s, y + Math.floor(p / 16) * s, s, s); } }

function draw() {
  greenBoard();
  hudTitle('オートエンコーダ：16 × 16 の図形を 2 つの数 z に縮めて、もどす', 'マウス 地図の上で z を選ぶ　スペース 学習を止める・動かす　R 最初から　N 種');
  if (run9 && step9 < 12000) { rngPush(seed9 * 100003 + step9 + 1); let L = 0; for (let k = 0; k < 8; k++) { L += trainStep(ae9, ad9, data9); step9++; } rngPop(); loss9.push(L / 8); if (frameCount % 20 === 0) refreshMap(); }
  let mx0 = 40, my0 = 110, ms = 560, X = (v) => mx0 + (v - box9[0]) / (box9[1] - box9[0]) * ms, Y = (v) => my0 + (box9[3] - v) / (box9[3] - box9[2]) * ms;
  image(mos9, mx0, my0, ms, ms); stroke(...LINEC); noFill(); rect(mx0, my0, ms, ms);
  for (let k = 0; k < zs9.length; k++) {
    let x = X(zs9[k][0]), y = Y(zs9[k][1]), kd = data9[k].kind, col = [SUN, ORC, MINT][kd];
    stroke(...col); strokeWeight(1.5); noFill();
    if (kd === 0) circle(x, y, 7); else if (kd === 1) rect(x - 3, y - 3, 6, 6); else triangle(x, y - 4, x - 4, y + 3, x + 4, y + 3);
  }
  if (mouseX >= mx0 && mouseX < mx0 + ms && mouseY >= my0 && mouseY < my0 + ms) hov9 = [box9[0] + (mouseX - mx0) / ms * (box9[1] - box9[0]), box9[3] - (mouseY - my0) / ms * (box9[3] - box9[2])];
  stroke(...INK); strokeWeight(2); let hx = X(hov9[0]), hy = Y(hov9[1]); line(hx - 10, hy, hx + 10, hy); line(hx, hy - 10, hx, hy + 10);
  note('z の地図（横 z₁、縦 z₂）　点：', mx0, my0 + ms + 24, INK, 14);
  KIND9.forEach((s, k) => note(s, mx0 + 230 + k * 60, my0 + ms + 24, [SUN, ORC, MINT][k], 14));
  note('背景 = その場所の z から復号した図形。似た形が近くに集まる', mx0, my0 + ms + 46, DIMC, 13);
  // ---- 右：復号と再構成
  let px = 650, y = mlpFwd(ae9.dec, hov9).out;
  note('z = (' + fmtN(hov9[0], 2) + ', ' + fmtN(hov9[1], 2) + ') から復号', px, 124, INK, 15);
  showGlyph(y, px, 134, 12, [255, 230, 150]);
  note('入力 → 2 つの数 → もどした図形（学習データから 4 枚）', px + 220, 124, INK, 14);
  for (let k = 0; k < 4; k++) {
    let d = data9[[5, 130, 250, 300][k]], r = mlpFwd(ae9.dec, mlpFwd(ae9.enc, d.x).out).out, yy = 134 + k * 54;
    showGlyph(d.x, px + 220, yy, 3, [230, 246, 236]); note('→', px + 278, yy + 30, DIMC, 16); showGlyph(r, px + 300, yy, 3, [255, 230, 150]);
  }
  let g = { x: px + 30, y: 400, w: 540, h: 170, x0: 0, x1: Math.max(100, loss9.length), y0: 0, y1: Math.max(0.02, ...loss9.slice(0, 3)) };
  plotAxes(g, 'コマ（1 コマ 8 バッチ）', '再構成の誤差（画素の 2 乗誤差の平均）', [0, g.x1], [0, +g.y1.toFixed(3)]);
  drawCurve(g, loss9, SUN, 2);
  note('学習 ' + step9 + ' バッチ' + (run9 ? '' : '（止めている）') + '　種 ' + seed9 + '　256 個の数 → 2 個 → 256 個', px, 640, INK, 14);
  note('2 つの数しか通れないので、ネットワークは「種類・大きさ・位置」のような', px, 664, DIMC, 13);
  note('いちばん大事なちがいを z に詰めこむ。地図のすき間は、どの図形にも似ていない形', px, 686, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run9 = !run9;
  if (key === 'r' || key === 'R') restart9();
  if (key === 'n' || key === 'N') { seed9++; restart9(); }
  return false;
}

// やってみよう
// 1. 円と四角のあいだにマウスを置くと、どんな形が出てくる？
// 2. 学習の最初と最後で、地図の点の並び方はどう変わる？
// 3. ★ HID9 を 8 にすると、もどした図形はどうなる？ 128 にすると？
// 4. z を 3 つの数にすると誤差は下がる？（地図には描けなくなる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(91); let ae = aeMake(), x = glyph(2, 7.3, 8.1, 5, 0.4), gE = mlpZero(ae.enc), gD = mlpZero(ae.dec); aeLoss(ae, x, gE, gD);
  let worst = 0, nchk = 0;
  let fd = (arr, i, an) => { let keep = arr[i], h = 1e-5; arr[i] = keep + h; let lp = aeLoss(ae, x); arr[i] = keep - h; let lm = aeLoss(ae, x); arr[i] = keep; let num = (lp - lm) / (2 * h); if (Math.abs(an) > 1e-5) { worst = Math.max(worst, relErr(an, num)); nchk++; } };
  for (let t = 0; t < 40; t++) { let l = rndInt(2), Ly = ae.enc.L[l], i = rndInt(Ly.w.length); fd(Ly.w, i, gE[l].w[i]); let Ld = ae.dec.L[l], k = rndInt(Ld.w.length); fd(Ld.w, k, gD[l].w[k]); let kb = rndInt(Ld.nout); fd(Ld.b, kb, gD[l].b[kb]); }
  rngPop();
  check('逆伝播の勾配 = 差分で測った勾配（' + nchk + ' か所、相対誤差の最大 ' + worst.toExponential(1) + ' < 1e-4）', nchk >= 30 && worst < 1e-4);
  rngPush(92); let d = makeData(20), a2 = aeMake(), ad = { e: adamMake(a2.enc), d: adamMake(a2.dec) }, l0 = fullLoss(a2, d); for (let k = 0; k < 80; k++) trainStep(a2, ad, d); let l1 = fullLoss(a2, d); rngPop();
  check('80 バッチの学習で、再構成の誤差が下がる（' + fmtN(l0, 4) + ' → ' + fmtN(l1, 4) + '、半分未満）', l1 < 0.5 * l0);
  let full = glyph(0, 7.5, 7.5, 30, 0), emp = glyph(0, 7.4, 7.4, 0.01, 0), cnt = 0;
  for (let k = 0; k < 3; k++) { let g = glyph(k, 7.5, 7.5, 5, 0.3); if (g.every((v) => v >= 0 && v <= 1)) cnt++; }
  check('図形の画素は 0〜1、画面より大きな円はすべて 1、とても小さな円はすべて 0', cnt === 3 && full.every((v) => v === 1) && emp.every((v) => v === 0));
  let h = (s) => { rngPush(s); let d2 = makeData(3); rngPop(); return hashQ(d2.map((e) => Array.from(e.x))); };
  check('同じ種 → 同じ図形のデータ（指紋が一致）、ちがう種 → ちがう', h(5) === h(5) && h(5) !== h(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 小さなニューラルネット（全結合）。順伝播・逆伝播（手で書いた勾配）・Adam
function mlpMake(sizes, acts, sc) {     // sizes = [入力, 隠れ…, 出力]、acts = 層ごとの活性化（'tanh' 'sig' 'lin'）
  let L = [];
  for (let l = 0; l + 1 < sizes.length; l++) {
    let nin = sizes[l], nout = sizes[l + 1], w = new Float64Array(nin * nout), b = new Float64Array(nout);
    for (let i = 0; i < w.length; i++) w[i] = randn() * (sc || 1) / Math.sqrt(nin);
    L.push({ w, b, nin, nout, act: acts[l] });
  }
  return { L };
}
function actFwd(k, z) { return k === 'tanh' ? Math.tanh(z) : k === 'sig' ? 1 / (1 + Math.exp(-z)) : z; }
function actDer(k, y) { return k === 'tanh' ? 1 - y * y : k === 'sig' ? y * (1 - y) : 1; }   // 出力 y で書いた微分
function mlpFwd(m, x) {                 // 戻り値 { hs: 各層の出力（先頭は入力）, out }
  let hs = [x], v = x;
  for (let Ly of m.L) {
    let o = new Float64Array(Ly.nout);
    for (let j = 0; j < Ly.nout; j++) { let s = Ly.b[j], r = j * Ly.nin; for (let i = 0; i < Ly.nin; i++) s += Ly.w[r + i] * v[i]; o[j] = actFwd(Ly.act, s); }
    hs.push(o); v = o;
  }
  return { hs, out: v };
}
function mlpZero(m) { return m.L.map((Ly) => ({ w: new Float64Array(Ly.w.length), b: new Float64Array(Ly.nout) })); }
function mlpBwd(m, fw, gOut, gr) {      // gOut = 損失の出力についての微分 → gr に足しこむ。戻り値は入力についての微分
  let g = gOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let Ly = m.L[l], hin = fw.hs[l], hout = fw.hs[l + 1], gi = new Float64Array(Ly.nin);
    for (let j = 0; j < Ly.nout; j++) {
      let dz = g[j] * actDer(Ly.act, hout[j]), r = j * Ly.nin; if (dz === 0) continue;
      if (gr) { gr[l].b[j] += dz; for (let i = 0; i < Ly.nin; i++) gr[l].w[r + i] += dz * hin[i]; }
      for (let i = 0; i < Ly.nin; i++) gi[i] += dz * Ly.w[r + i];
    }
    g = gi;
  }
  return g;
}
function adamMake(m) { return { t: 0, m: mlpZero(m), v: mlpZero(m) }; }
function adamStep(m, gr, st, lr, sc) {  // sc = 勾配にかける数（バッチの平均なら 1/バッチ数）
  st.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, st.t), c2 = 1 - Math.pow(b2, st.t);
  for (let l = 0; l < m.L.length; l++) for (let key of ['w', 'b']) {
    let p = m.L[l][key], gg = gr[l][key], mm = st.m[l][key], vv = st.v[l][key];
    for (let i = 0; i < p.length; i++) {
      let gv = clampv(gg[i] * sc, -10, 10); mm[i] = b1 * mm[i] + (1 - b1) * gv; vv[i] = b2 * vv[i] + (1 - b2) * gv * gv;
      p[i] -= lr * (mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
    }
  }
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
