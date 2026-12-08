// ============================================
// 05 潜在空間を歩く ─ 小さな VAE（変分オートエンコーダ）で、12 × 12 の図形を 8 個の数（潜在ベクトル z）にまとめ、z から図形に戻す。
// 2 つの z のあいだを、まっすぐ（直線補間 lerp）と、球の表面に沿って（球面補間 slerp）歩き、途中の画像を並べる。
// ランダムに選んだ z（P で切りかえ）では、まっすぐ歩くと途中で z が短くなり、うすくぼやけた絵になりやすい。球面補間は長さを保つ
// 画像生成 AI の多くも、画像そのものではなく、こうした小さな潜在空間の中で生成している（潜在拡散モデル）
// オートエンコーダと GAN の基本はシリーズ 87 の 09。ここでは潜在空間の「歩き方」をくらべる
// クリック 上の列の画像で A・B を選ぶ　P ランダムな z ／ 画像の z を切りかえ　N 新しい組　スペース 学習を止める／再開　S 画像を保存
// ============================================

const RES5 = 12, ZD5 = 8, HID5 = 96, LR5 = 2e-3, BATCH5 = 16;   // ★ 画像の大きさ、潜在ベクトルの長さ、かくれ層、学習率、1 回の枚数
const KLW5 = 1;                          // ★ KL の重み（大きいほど z が標準正規分布に近づく）
const NPATH5 = 9;                        // 途中の画像の数（両端をふくむ）
let set5, enc5, dec5, steps5 = 0, hist5 = [], run5 = true, ia5 = 0, ib5 = 3, priorMode5 = false, pair5 = 1, clickNext5 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set5 = makeShapeSet(1000, 5, { res: RES5 });
  enc5 = mlpNew([RES5 * RES5, HID5, 2 * ZD5], 51); dec5 = mlpNew([ZD5, HID5, RES5 * RES5], 52);
  seedRng(505);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function vaeLoss5(enc, dec, x, eps, accumulate) {   // 1 枚の損失 = 復元の誤差の和 + KL。accumulate なら勾配を足す
  let ea = mlpForward(enc, x), h = ea[ea.length - 1], z = new Float64Array(ZD5), kl = 0;
  for (let k = 0; k < ZD5; k++) { let mu = h[k], lv = clampv(h[ZD5 + k], -8, 8); z[k] = mu + Math.exp(lv / 2) * eps[k]; kl += 0.5 * (mu * mu + Math.exp(lv) - 1 - lv); }
  let da = mlpForward(dec, z), y = da[da.length - 1], rec = 0, gy = new Float64Array(y.length);
  for (let i = 0; i < y.length; i++) { let e = y[i] - x[i]; rec += e * e; gy[i] = 2 * e; }
  if (accumulate) {
    let gz = mlpBackward(dec, da, gy), gh = new Float64Array(2 * ZD5);
    for (let k = 0; k < ZD5; k++) {
      let mu = h[k], lv = h[ZD5 + k], inside = lv > -8 && lv < 8;
      gh[k] = gz[k] + KLW5 * mu;
      gh[ZD5 + k] = inside ? gz[k] * eps[k] * 0.5 * Math.exp(lv / 2) + KLW5 * 0.5 * (Math.exp(lv) - 1) : 0;
    }
    mlpBackward(enc, ea, gh);
  }
  return { rec, kl, L: rec + KLW5 * kl };
}
function trainStep5() {
  let s = 0;
  for (let b = 0; b < BATCH5; b++) s += vaeLoss5(enc5, dec5, set5.xs[rndInt(set5.xs.length)], randnVec(ZD5), true).L;
  mlpAdam(enc5, LR5, 1 / BATCH5); mlpAdam(dec5, LR5, 1 / BATCH5); steps5++;
  return s / BATCH5;
}
function muOf5(x) { return mlpOut(enc5, x).slice(0, ZD5); }
function decode5(z) { return mlpOut(dec5, z); }
function lerpV(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }
function normV(a) { return Math.sqrt(a.reduce((s, v) => s + v * v, 0)); }
function slerpV(a, b, t) {               // 球面補間：a と b のなす角 θ を、t の割合で回る
  let na = normV(a), nb = normV(b), c = clampv(a.reduce((s, v, i) => s + v * b[i], 0) / Math.max(1e-12, na * nb), -1, 1), th = Math.acos(c);
  if (th < 1e-6) return lerpV(a, b, t);
  let sa = Math.sin((1 - t) * th) / Math.sin(th), sb = Math.sin(t * th) / Math.sin(th);
  return a.map((v, i) => sa * v + sb * b[i]);
}
function endpoints5() {                  // 歩く両端：画像の z か、ランダムな z
  if (priorMode5) { rngPush(5000 + pair5); let a = randnVec(ZD5), b = randnVec(ZD5); rngPop(); return [a, b]; }
  return [muOf5(set5.xs[ia5]), muOf5(set5.xs[ib5])];
}

function draw() {
  wallBg();
  hudTitle('潜在空間を歩く：直線補間（lerp）と球面補間（slerp）', 'クリック 上の列で A・B を選ぶ　P ランダムな z ／ 画像の z（今：' + (priorMode5 ? 'ランダムな z' : '画像の z') + '）　N 新しい組　スペース 学習を止める／再開　S 画像を保存');
  if (run5) for (let k = 0; k < 4; k++) hist5.push(trainStep5());
  // ---- 上：選べる画像
  note('学習データから選ぶ（クリックで A → B の順に入れかわる）', 30, 112, INK, 14);
  for (let i = 0; i < 16; i++) {
    drawPix(set5.xs[i], 30 + i * 56, 122, 48, RES5);
    if (!priorMode5 && (i === ia5 || i === ib5)) { noFill(); stroke(...ORANGE); strokeWeight(3); rect(28 + i * 56, 120, 52, 52); note(i === ia5 ? 'A' : 'B', 48 + i * 56, 190, ORANGE, 14); }
  }
  // ---- 中：2 つの歩き方
  let [za, zb] = endpoints5(), cs = 72, x0 = 150, rows = [['直線補間 lerp', (t) => lerpV(za, zb, t), BLUE], ['球面補間 slerp', (t) => slerpV(za, zb, t), ORANGE]], norms = [];
  for (let r = 0; r < 2; r++) {
    let y = 222 + r * (cs + 36), nr = [];
    note(rows[r][0], 30, y + cs / 2, rows[r][2], 15);
    for (let k = 0; k < NPATH5; k++) { let t = k / (NPATH5 - 1), z = rows[r][1](t); nr.push(normV(z)); drawPix(decode5(z), x0 + k * (cs + 10), y, cs, RES5); }
    for (let k = 0; k < NPATH5; k++) note('|z| ' + fmtN(nr[k], 2), x0 + k * (cs + 10) + 6, y + cs + 16, DIMC, 12);
    norms.push(nr);
  }
  note(priorMode5 ? 'A・B = 標準正規分布から引いたランダムな z（種 ' + pair5 + '）' : 'A・B = 選んだ 2 枚の画像の z（エンコーダの平均）', x0, 214, DIMC, 13);
  // ---- 下左：|z| のグラフ
  let g = { x: 80, y: 470, w: 420, h: 190, x0: 0, x1: 1, y0: 0, y1: Math.max(3.6, ...norms[0], ...norms[1]) * 1.15 };
  plotAxes(g, '歩いた割合 t', '|z|（潜在ベクトルの長さ）', [0, 0.5, 1], [0, +g.y1.toFixed(1)]);
  let ts = []; for (let k = 0; k < NPATH5; k++) ts.push(k / (NPATH5 - 1));
  drawCurve(g, norms[0], BLUE, 3, ts); drawCurve(g, norms[1], ORANGE, 3, ts);
  stroke(...DIMC); strokeWeight(1); let sq = Math.sqrt(ZD5); line(g.x, gY(g, sq), g.x + g.w, gY(g, sq)); note('√8 ≈ 2.83（ランダムな z のふつうの長さ）', g.x + 6, gY(g, sq) + 16, DIMC, 12);
  legend(g.x + g.w - 110, g.y + g.h - 46, [[BLUE, '直線補間'], [ORANGE, '球面補間']]);
  // ---- 下右：説明と学習
  let rx = 570;
  note('8 次元の標準正規分布から引いた z は、ほとんどが長さ √8 くらいの「球の表面」の近くにある', rx, 500, INK, 14);
  note('2 つの z をまっすぐ結ぶと、まん中で長さが √8 × 0.7 くらいに縮む → そこはデータが少ない場所', rx, 524, INK, 14);
  note('球面補間 slerp(a, b, t) = sin((1 − t)θ)/sin θ · a + sin(tθ)/sin θ · b（θ = a と b のなす角）', rx, 548, INK, 14);
  note('学習 ' + steps5 + ' 回' + (run5 ? '' : '（止めています）') + '　損失（復元 + KL）' + fmtN(meanOf(hist5.slice(-50)), 2) + '　目安 4000 回', rx, 590, DIMC, 13);
  progressBar(rx, 604, 420, steps5 / 4000);
  note('VAE の損失 = 復元の誤差 Σ(戻した画像 − 画像)² + KL（z の分布と標準正規分布のずれ）', rx, 650, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let i = 0; i < 16; i++) if (mouseX >= 30 + i * 56 && mouseX <= 78 + i * 56 && mouseY >= 122 && mouseY <= 170) {
    if (clickNext5 === 0) ia5 = i; else ib5 = i; clickNext5 = 1 - clickNext5; priorMode5 = false;
  }
}
function keyPressed() {
  if (key === 'p' || key === 'P') priorMode5 = !priorMode5;
  if (key === 'n' || key === 'N') { pair5++; if (!priorMode5) { ia5 = (ia5 + 5) % 16; ib5 = (ib5 + 7) % 16; if (ia5 === ib5) ib5 = (ib5 + 1) % 16; } }
  if (key === ' ') run5 = !run5;
  if (key === 's' || key === 'S') saveCanvas('latent_walk', 'png');
  return false;
}

// やってみよう
// 1. 円と十字を A・B にして歩こう。途中はどんな形？ 2 つの歩き方で、ちがいはある？
// 2. P でランダムな z にすると、直線補間のまん中の絵はどうなる？ |z| のグラフと見くらべよう
// 3. ★ ZD5 を 2 にすると？（2 次元なら、長さの縮み方はどう変わる？）
// 4. ★ KLW5 を 0 にすると（ふつうのオートエンコーダ）、ランダムな z からの絵はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(55); let a = randnVec(ZD5), b = randnVec(ZD5); rngPop();
  let s0 = slerpV(a, b, 0), s1 = slerpV(a, b, 1), e0 = 0, e1 = 0; for (let i = 0; i < ZD5; i++) { e0 = Math.max(e0, Math.abs(s0[i] - a[i])); e1 = Math.max(e1, Math.abs(s1[i] - b[i])); }
  check('球面補間：t = 0 で A、t = 1 で B そのもの（ずれ < 1e-12）', e0 < 1e-12 && e1 < 1e-12);
  let nb = normV(b), a2 = a.map((v) => (v * nb) / normV(a)), worst = 0;
  for (let k = 0; k <= 10; k++) worst = Math.max(worst, Math.abs(normV(slerpV(a2, b, k / 10)) - nb));
  let lm = normV(lerpV(a2, b, 0.5));
  check('長さの同じ 2 つなら、球面補間は途中もずっと同じ長さ（ずれ ' + worst.toExponential(1) + '）。直線補間のまん中は短い（' + fmtN(lm, 2) + ' < ' + fmtN(nb, 2) + '）', worst < 1e-9 && lm < nb - 1e-6);
  // KL の閉じた式 = モンテカルロの平均 E[log q(z) − log p(z)]（1 次元、μ = 0.7、log σ² = −0.6）
  let mu = 0.7, lv = -0.6, sd = Math.exp(lv / 2), klc = 0.5 * (mu * mu + Math.exp(lv) - 1 - lv), mc = 0; rngPush(56);
  for (let k = 0; k < 40000; k++) { let e = randn(), z = mu + sd * e; mc += (-0.5 * e * e - Math.log(sd)) - (-0.5 * z * z); }
  rngPop(); mc /= 40000;
  check('KL の閉じた式 ½(μ² + σ² − 1 − log σ²) = ' + fmtN(klc, 4) + ' と、4 万回のモンテカルロ ' + fmtN(mc, 4) + ' が ±0.01 で一致', Math.abs(mc - klc) < 0.01);
  let ds = makeShapeSet(200, 57, { res: RES5 }), en = mlpNew([RES5 * RES5, 12, 2 * ZD5], 3), de = mlpNew([ZD5, 12, RES5 * RES5], 4);
  rngPush(58); let ep = randnVec(ZD5); rngPop();
  mlpZeroGrad(en); mlpZeroGrad(de); vaeLoss5(en, de, ds.xs[3], ep, true);
  let lf = () => vaeLoss5(en, de, ds.xs[3], ep, false).L, ge = 0;
  for (let [net, l, k] of [[en, 0, 5], [en, 0, 700], [en, 1, 7], [en, 1, 100], [de, 0, 3], [de, 0, 50], [de, 1, 9], [de, 1, 1000]]) {
    let La = net.L[l], w0 = La.W[k]; La.W[k] = w0 + 1e-5; let lp = lf(); La.W[k] = w0 - 1e-5; let lq = lf(); La.W[k] = w0;
    let fd = (lp - lq) / 2e-5; if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) ge = Math.max(ge, relErr(fd, La.gW[k]));
  }
  check('VAE の勾配（ずらし ε を固定して）= 差分（相対誤差 ' + ge.toExponential(1) + ' < 1e-4）', ge < 1e-4);
  let keep = [set5, enc5, dec5, steps5]; set5 = ds; enc5 = mlpNew([RES5 * RES5, 48, 2 * ZD5], 5); dec5 = mlpNew([ZD5, 48, RES5 * RES5], 6);
  rngPush(59); let ls = []; for (let k = 0; k < 60; k++) ls.push(trainStep5()); rngPop();
  [set5, enc5, dec5, steps5] = keep;
  check('学習すると損失が下がる（最初の 10 回 ' + fmtN(meanOf(ls.slice(0, 10)), 1) + ' → 60 回目まで ' + fmtN(meanOf(ls.slice(-10)), 1) + '、半分以下）', meanOf(ls.slice(-10)) < 0.5 * meanOf(ls.slice(0, 10)));
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな図形の画像（学習データ）。本物の画像は使わず、ここで 1 枚ずつ描いて作る
// 値は −1（紙の白）〜 +1（インク）。色つきは R, G, B の 3 面（白い紙 = +1, +1, +1）
const SHAPE_NAMES = ['円', '四角', '三角', '十字', '線'];
const SIZE_NAMES = ['小さい', '大きい'];
const COLOR_NAMES = ['赤い', '青い', '緑の', '黄色い'];
const INK_RGB = [[0.80, 0.16, 0.13], [0.14, 0.32, 0.74], [0.10, 0.56, 0.30], [0.94, 0.72, 0.06]];   // 0〜1
function randomSpec(nShape) {          // 乱数を引く順番はいつも同じ：形 → 大きさ → 色 → ずれ x → ずれ y → 向き
  return { shape: rndInt(nShape || 5), size: rndInt(2), col: rndInt(4), jx: rndRange(-1, 1), jy: rndRange(-1, 1), ang: rndInt(4) };
}
function insideShape(sp, dx, dy, s) {  // 中心からのずれ (dx, dy)（y は下向き）、半分の大きさ s
  if (sp.shape === 0) return dx * dx + dy * dy <= s * s;
  if (sp.shape === 1) return Math.abs(dx) <= 0.82 * s && Math.abs(dy) <= 0.82 * s;
  if (sp.shape === 2) return dy >= -s && dy <= 0.8 * s && Math.abs(dx) <= (dy + s) / 1.8;
  if (sp.shape === 3) return (Math.abs(dx) <= 0.32 * s && Math.abs(dy) <= s) || (Math.abs(dy) <= 0.32 * s && Math.abs(dx) <= s);
  if (sp.shape === 5) { let r2 = dx * dx + dy * dy; return r2 <= s * s && r2 >= 0.36 * s * s; }   // 輪（08 の「新しい作風」でだけ使う）
  let a = (sp.ang * Math.PI) / 4, al = dx * Math.cos(a) + dy * Math.sin(a), pe = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(al) <= 1.1 * s && Math.abs(pe) <= Math.max(0.6, 0.26 * s);
}
function coverOf(sp, res) {            // 各ピクセルのうち図形がおおう割合（4 × 4 の点で数える）→ 長さ res × res
  let c = new Float64Array(res * res), s = res * (sp.size ? 0.36 : 0.23), cx = res / 2 + sp.jx, cy = res / 2 + sp.jy;
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    let n = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (insideShape(sp, x + (sx + 0.5) / 4 - cx, y + (sy + 0.5) / 4 - cy, s)) n++;
    c[y * res + x] = n / 16;
  }
  return c;
}
function makeSprite(sp, res, rgb) {    // rgb なら長さ 3·res²（R の面、G の面、B の面）
  let c = coverOf(sp, res), P = res * res;
  if (!rgb) { let o = new Float64Array(P); for (let i = 0; i < P; i++) o[i] = 2 * c[i] - 1; return o; }
  let o = new Float64Array(3 * P), ink = INK_RGB[sp.col];
  for (let ch = 0; ch < 3; ch++) for (let i = 0; i < P; i++) o[ch * P + i] = 2 * ((1 - c[i]) + c[i] * ink[ch]) - 1;
  return o;
}
function makeShapeSet(n, seed, opt) {  // opt = { res, rgb, nShape, weights（形ごとの割合）, allow(spec) → 使うか }
  opt = opt || {}; let res = opt.res || 12, out = [], specs = [];
  rngPush(seed);
  for (let tries = 0; out.length < n && tries < n * 50; tries++) {
    let sp = randomSpec(opt.nShape);
    if (opt.weights) {                 // 形を割合で選び直す（乱数を 1 つ余分に引く）
      let u = rnd(), acc = 0, tot = sumOf(opt.weights);
      for (let k = 0; k < opt.weights.length; k++) { acc += opt.weights[k] / tot; if (u < acc || k === opt.weights.length - 1) { sp.shape = k; break; } }
    }
    if (opt.allow && !opt.allow(sp)) continue;
    specs.push(sp); out.push(makeSprite(sp, res, opt.rgb));
  }
  rngPop();
  return { xs: out, specs, res, rgb: !!opt.rgb, dim: out.length ? out[0].length : 0 };
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 小さな画像を大きく描く（1 ピクセル = 1 マス。ぼかさない）
let pixBuf = {};
function drawPix(arr, x, y, sz, res, rgb) {
  let k = res + (rgb ? 'c' : 'g'), im = pixBuf[k], P = res * res;
  if (!im) { im = pixBuf[k] = createImage(res, res); }
  im.loadPixels();
  for (let i = 0; i < P; i++) {
    let r, g, b;
    if (rgb) { r = (arr[i] + 1) * 127.5; g = (arr[P + i] + 1) * 127.5; b = (arr[2 * P + i] + 1) * 127.5; }
    else { let t = clampv((arr[i] + 1) / 2, 0, 1); r = PAPER[0] + (INK[0] - PAPER[0]) * t; g = PAPER[1] + (INK[1] - PAPER[1]) * t; b = PAPER[2] + (INK[2] - PAPER[2]) * t; }
    im.pixels[4 * i] = clampv(r, 0, 255); im.pixels[4 * i + 1] = clampv(g, 0, 255); im.pixels[4 * i + 2] = clampv(b, 0, 255); im.pixels[4 * i + 3] = 255;
  }
  im.updatePixels();
  drawingContext.imageSmoothingEnabled = false; image(im, x, y, sz, sz); drawingContext.imageSmoothingEnabled = true;
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x - 0.5, y - 0.5, sz + 1, sz + 1);
}
// ---- 小さなニューラルネット（全結合、かくれ層は ReLU、出力はそのまま）。逆伝播は手書き、学習は Adam
function mlpNew(sizes, seed) {
  let m = { sizes: sizes.slice(), L: [], t: 0 };
  rngPush(seed);
  for (let l = 0; l + 1 < sizes.length; l++) {
    let ni = sizes[l], no = sizes[l + 1], W = new Float64Array(no * ni), sc = Math.sqrt(2 / ni);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    m.L.push({ ni, no, W, b: new Float64Array(no), gW: new Float64Array(no * ni), gb: new Float64Array(no),
      mW: new Float64Array(no * ni), vW: new Float64Array(no * ni), mb: new Float64Array(no), vb: new Float64Array(no) });
  }
  rngPop();
  return m;
}
function mlpForward(m, x) {            // 戻り値：各層の出力の列（最後が答え）。逆伝播で使う
  let acts = [x];
  for (let l = 0; l < m.L.length; l++) {
    let La = m.L[l], a = acts[l], o = new Float64Array(La.no), last = l === m.L.length - 1;
    for (let j = 0; j < La.no; j++) {
      let s = La.b[j], r = j * La.ni;
      for (let i = 0; i < La.ni; i++) s += La.W[r + i] * a[i];
      o[j] = last || s > 0 ? s : 0;
    }
    acts.push(o);
  }
  return acts;
}
function mlpOut(m, x) { let a = mlpForward(m, x); return a[a.length - 1]; }
function mlpBackward(m, acts, dOut) {  // 出力の勾配 dOut から、重みの勾配を足しこむ。戻り値は入力の勾配
  let d = dOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let La = m.L[l], a = acts[l], dIn = new Float64Array(La.ni);
    for (let j = 0; j < La.no; j++) {
      let g = d[j]; if (g === 0) continue;
      let r = j * La.ni; La.gb[j] += g;
      for (let i = 0; i < La.ni; i++) { La.gW[r + i] += g * a[i]; dIn[i] += g * La.W[r + i]; }
    }
    if (l > 0) for (let i = 0; i < La.ni; i++) if (!(a[i] > 0)) dIn[i] = 0;   // ReLU
    d = dIn;
  }
  return d;
}
function mlpZeroGrad(m) { for (let La of m.L) { La.gW.fill(0); La.gb.fill(0); } }
function adamUpdate(p, g, mm, vv, lr, t, sc) {   // 1 つの配列を Adam で更新（sc = 勾配にかける数）
  let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
  for (let i = 0; i < p.length; i++) {
    let gi = g[i] * sc; mm[i] = b1 * mm[i] + (1 - b1) * gi; vv[i] = b2 * vv[i] + (1 - b2) * gi * gi;
    p[i] -= (lr * mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
  }
}
function mlpAdam(m, lr, sc) { m.t++; for (let La of m.L) { adamUpdate(La.W, La.gW, La.mW, La.vW, lr, m.t, sc); adamUpdate(La.b, La.gb, La.mb, La.vb, lr, m.t, sc); } mlpZeroGrad(m); }
function mlpCopy(m) { let c = { sizes: m.sizes.slice(), t: m.t, L: [] }; for (let La of m.L) { let o = {}; for (let k in La) o[k] = La[k] && La[k].slice ? La[k].slice() : La[k]; c.L.push(o); } return c; }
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
