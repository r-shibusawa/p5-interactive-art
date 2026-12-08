// ============================================
// 01 小さな画像の拡散モデル ─ 12 × 12 の図形の画像（円・四角・三角・十字・線、ここで描いて作る）を 1000 枚用意し、
// 「ノイズを足した画像 → もとの画像」を当てる小さなネット（MLP：かくれ層 128 × 2）を、毎フレーム少しずつ学習する。
// 生成は逆向き：まっ白なノイズから 40 段かけて少しずつノイズを取りのぞく（DDPM）。右に、生成の途中の 10 段を並べる。
// ネットは x0′（もとの画像の予想）を出し、そこから ε′（足されたノイズの予想）を計算する（道具の「拡散モデルの道具」）
// 2 次元の点で同じしくみを見るのはシリーズ 75（拡散モデルで動きをつくる）。ここではそれを画像でやってみる
// スペース 学習を止める／再開　↑↓ 1 フレームの学習の回数　N 新しい種で生成　R 最初から学習　S 画像を保存
// ============================================

const RES1 = 12, NDATA1 = 1000;          // ★ 画像の大きさ、学習データの数
const HID1 = 128, LR1 = 2e-3, BATCH1 = 16;   // ★ かくれ層の大きさ、学習率、1 回に使う枚数
const SNAP_T = [40, 35, 30, 25, 20, 15, 10, 6, 3, 0];   // 途中のどの段を並べるか
const NCHAIN1 = 6;                       // 同時に生成する枚数
let set1 = null, net1 = null, losses1 = [], steps1 = 0, perFrame1 = 3, running1 = true;
let chains1 = [], genSeed1 = 1, holdUntil1 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set1 = makeShapeSet(NDATA1, 1, { res: RES1 });
  resetTraining();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetTraining() {
  net1 = mlpNew([RES1 * RES1 + TFEAT, HID1, HID1, RES1 * RES1], 11);
  losses1 = []; steps1 = 0; seedRng(101); newChains();
}
function newChains() {                   // 種 genSeed1 から、6 本の生成の鎖を作る
  chains1 = [];
  for (let k = 0; k < NCHAIN1; k++) { let c = chainNew(RES1 * RES1, genSeed1 * 1000 + k); c.snaps = [c.x.slice()]; chains1.push(c); }
}
function eps1(x, t) { return predEps(net1, x, t, null); }

function draw() {
  wallBg();
  hudTitle('小さな画像の拡散モデル：ノイズから、少しずつ図形を取り出す', 'スペース 学習を止める／再開　↑↓ 1 フレームの学習の回数（' + perFrame1 + '）　N 新しい種で生成　R 最初から学習　S 画像を保存');
  if (running1) for (let k = 0; k < perFrame1; k++) { losses1.push(diffTrainBatch(net1, set1.xs, null, BATCH1, steps1 < 6000 ? LR1 : LR1 / 3)); steps1++; }
  // 生成を少しずつ進める（1 フレームに 2 段）。全部終わったら 1.5 秒見せて、次の種へ
  let done = chains1.every((c) => c.t === 0);
  if (!done) for (let s = 0; s < 2; s++) for (let c of chains1) { chainStep(c, eps1); if (SNAP_T.indexOf(c.t) >= 0 && c.snaps.length < SNAP_T.length) c.snaps.push(c.x.slice()); }
  else if (holdUntil1 === 0) holdUntil1 = millis() + 1500;
  else if (millis() > holdUntil1) { holdUntil1 = 0; genSeed1++; newChains(); }
  // ---- 左上：学習データ
  note('学習データ（1000 枚のうち 16 枚。ここで描いて作った図形）', 30, 112, INK, 14);
  for (let i = 0; i < 16; i++) drawPix(set1.xs[i], 30 + (i % 8) * 50, 124 + Math.floor(i / 8) * 50, 42, RES1);
  // ---- 左下：損失
  let sm = smooth1(losses1, 50), ym = Math.max(0.05, ...sm.slice(Math.min(sm.length - 1, 20)));
  let g = { x: 70, y: 300, w: 360, h: 230, x0: 0, x1: Math.max(500, losses1.length), y0: 0, y1: ym };
  plotAxes(g, '学習の回数', '損失（予想した画像と正解の差の 2 乗、50 回の平均）', [0, g.x1], [0, +ym.toFixed(2)]);
  drawCurve(g, sm, BLUE, 2);
  note('学習 ' + steps1 + ' 回（' + steps1 * BATCH1 + ' 枚ぶん）' + (running1 ? '' : '　― 止めています'), 30, 590, INK, 14);
  note('損失 = ' + fmtN(sm.length ? sm[sm.length - 1] : NaN, 4), 30, 612, INK, 14);
  progressBar(30, 632, 400, steps1 / 8000, '目安：8000 回くらいで形が見えてくる');
  note('学習するのは「ノイズの入った画像から、もとの画像を当てる」こと', 30, 680, DIMC, 13);
  note('1 回 = ランダムな画像 16 枚に、ランダムな強さ t のノイズを足して当てさせる', 30, 700, DIMC, 13);
  // ---- 右：生成の途中
  let x0 = 470, y0 = 132, cs = 64;
  note('生成の途中（左がまっ白なノイズ、右へ 1 段ずつノイズを取る）　種 ' + genSeed1, x0, 112, INK, 14);
  for (let j = 0; j < SNAP_T.length; j++) { noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, BASELINE); text('t = ' + SNAP_T[j], x0 + j * (cs + 8) + cs / 2, y0 + 10); }
  for (let k = 0; k < NCHAIN1; k++) {
    let c = chains1[k];
    for (let j = 0; j < c.snaps.length; j++) drawPix(c.snaps[j], x0 + j * (cs + 8), y0 + 20 + k * (cs + 10), cs, RES1);
  }
  let yb = y0 + 20 + NCHAIN1 * (cs + 10) + 18;
  note('1 段 = ネットでもとの画像を予想 → 足されたノイズを計算 → 少しだけ予想の側へ（+ 小さなノイズ）。t = 40 から 0 まで 40 段', x0, yb, DIMC, 13);
  note('学習のはじめは、ノイズのまま。学習が進むと、どの種からも図形らしいものが出てくる（同じ種なら同じ絵）', x0, yb + 20, DIMC, 13);
  drawSelfTest();
}
function smooth1(a, w) { let o = [], s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= w) s -= a[i - w]; o.push(s / Math.min(i + 1, w)); } return o; }
function keyPressed() {
  if (key === ' ') running1 = !running1;
  if (key === UP_ARROW) perFrame1 = Math.min(6, perFrame1 + 1);
  if (key === DOWN_ARROW) perFrame1 = Math.max(1, perFrame1 - 1);
  if (key === 'n' || key === 'N') { genSeed1++; holdUntil1 = 0; newChains(); }
  if (key === 'r' || key === 'R') { genSeed1 = 1; holdUntil1 = 0; resetTraining(); }
  if (key === 's' || key === 'S') saveCanvas('pixel_diffusion', 'png');
  return false;
}

// やってみよう
// 1. 学習の回数が 500・2000・8000 回のとき、生成される絵はどう変わる？（損失のグラフと見くらべよう）
// 2. N で種を変えよう。同じ種に戻すと（R で最初から）、同じ絵になる？
// 3. ★ TSTEPS（道具の中）を 10 にすると？ 段が少ないと、何がむずかしくなる？
// 4. ★ HID1 を 32 にすると、学習の速さと絵はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeShapeSet(300, 5, { res: RES1 }), b = makeShapeSet(300, 5, { res: RES1 }), c = makeShapeSet(300, 6, { res: RES1 });
  check('学習データ：同じ種なら同じ（整数のハッシュが一致）、ちがう種ならちがう', intHash(a.xs) === intHash(b.xs) && intHash(a.xs) !== intHash(c.xs));
  let cnt = [0, 0, 0, 0, 0]; for (let s of a.specs) cnt[s.shape]++;
  check('5 種類の形がどれも入っている（300 枚で ' + cnt.join('・') + '）', cnt.every((v) => v > 0) && sumOf(cnt) === 300);
  let dec = true; for (let t = 1; t <= TSTEPS; t++) if (!(ABAR[t] < ABAR[t - 1] && ABAR[t] > 0)) dec = false;
  check('ᾱ_t は 1 から始まり、0 より大きいまま減っていく（t = 1〜' + TSTEPS + '）', ABAR[0] === 1 && dec && ABAR[TSTEPS] < 0.01);
  // 閉じた式 q(x_t | x0) と、1 段ずつノイズを足す方法をくらべる（4000 回の平均と分散）
  rngPush(77); let okq = true;
  for (let t of [5, 20, 35]) {
    let M = 4000, sm = 0, sq = 0;
    for (let k = 0; k < M; k++) { let v = 0.8; for (let s = 1; s <= t; s++) v = Math.sqrt(1 - BETA_T[s]) * v + Math.sqrt(BETA_T[s]) * randn(); sm += v; sq += v * v; }
    let mu = sm / M, va = sq / M - mu * mu, mu0 = Math.sqrt(ABAR[t]) * 0.8, va0 = 1 - ABAR[t];
    if (!(Math.abs(mu - mu0) < 5 * Math.sqrt(va0 / M) && Math.abs(va - va0) < 0.08 * va0 + 0.002)) okq = false;
  }
  rngPop();
  check('閉じた式 √ᾱ·x0 + √(1 − ᾱ)·ε と、1 段ずつ足したときの平均・分散が一致（t = 5, 20, 35、4000 回）', okq);
  // 逆伝播の勾配 = 差分
  let tn = mlpNew([RES1 * RES1 + TFEAT, 16, 16, RES1 * RES1], 3); rngPush(8); let ep = randnVec(RES1 * RES1); rngPop();
  let inp = denoiserIn(noisyAt(a.xs[0], 12, ep), 12, null), lf = () => { let o = mlpOut(tn, inp), s = 0; for (let i = 0; i < o.length; i++) s += (o[i] - a.xs[0][i]) ** 2; return s; };
  mlpZeroGrad(tn); let ac = mlpForward(tn, inp), gd = ac[3].map((v, i) => 2 * (v - a.xs[0][i])); mlpBackward(tn, ac, gd);
  let picks = []; for (let l = 0; l < 3; l++) for (let q = 0; q < 6; q++) picks.push([l, (q * 977 + l * 31) % tn.L[l].W.length]);
  let ge = gradCheckMlp(tn, lf, picks);
  check('逆伝播の勾配 = 差分 (L(w + h) − L(w − h)) / 2h（相対誤差 ' + ge.toExponential(1) + ' < 1e-4）', ge < 1e-4);
  let tn2 = mlpNew([RES1 * RES1 + TFEAT, 48, 48, RES1 * RES1], 4), ls = []; rngPush(9);
  for (let k = 0; k < 80; k++) ls.push(diffTrainBatch(tn2, a.xs, null, 8, 2e-3));
  rngPop();
  let l0 = meanOf(ls.slice(0, 10)), l1 = meanOf(ls.slice(-10));
  check('学習すると損失が下がる（最初の 10 回 ' + fmtN(l0, 3) + ' → 80 回目まで ' + fmtN(l1, 3) + '、半分以下）', l1 < 0.5 * l0);
  // DDIM の 1 段を手計算と照合（予想 ε′ = 0.3 に固定、x_t = 0.5 → t = 20 から 10 へ）
  let t = 20, tp = 10, xh = (0.5 - Math.sqrt(1 - ABAR[t]) * 0.3) / Math.sqrt(ABAR[t]), hand = Math.sqrt(ABAR[tp]) * xh + Math.sqrt(1 - ABAR[tp]) * 0.3;
  let got = ddimStep(new Float64Array([0.5]), new Float64Array([0.3]), t, tp)[0];
  check('DDIM の 1 段 = 手計算 √ᾱ_10·x0′ + √(1 − ᾱ_10)·ε′（' + fmtN(hand, 6) + '）', near(got, hand, 1e-12));
  let z1 = ddpmStep(new Float64Array([0.2]), new Float64Array([0.1]), 1, new Float64Array([5])), z2 = ddpmStep(new Float64Array([0.2]), new Float64Array([0.1]), 1, new Float64Array([-5]));
  check('最後の段（t = 1）はノイズを足さない（ノイズを変えても同じ答え）', z1[0] === z2[0]);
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
// ---- 拡散モデルの道具：ノイズの予定表、時刻の特徴、学習 1 回、生成（DDPM と DDIM）
// ネットは「もとの画像 x0′」を予想し、そこから ε′ = (x_t − √ᾱ_t·x0′) / √(1 − ᾱ_t) を計算する
// （小さなネットでは、ε をそのまま当てるより、x0′ を当てるほうがずっと早く学習できる。式の上では同じもの）
const TSTEPS = 40;                     // ★ ノイズを足す段数 T
const TFEAT = 8;                       // 時刻の特徴の数（sin と cos を 4 組）
let BETA_T = [0], ABAR = [1];          // ABAR[t] = ᾱ_t = (1 − β_1)…(1 − β_t)
(function () {                         // コサインの予定表：ᾱ がなめらかに 1 → 0 へ
  let f = (t) => Math.cos(((t / TSTEPS + 0.008) / 1.008) * Math.PI / 2) ** 2;
  for (let t = 1; t <= TSTEPS; t++) { let b = Math.min(0.999, 1 - f(t) / f(t - 1)); BETA_T.push(b); ABAR.push(ABAR[t - 1] * (1 - b)); }
})();
function timeFeat(t) { let o = []; for (let k = 0; k < 4; k++) { let w = Math.PI * (1 << k) * t / TSTEPS; o.push(Math.sin(w), Math.cos(w)); } return o; }
function denoiserIn(xt, t, cond) {     // ネットへの入力 = ノイズ入りの画像 + 時刻の特徴 + 条件（なければ空）
  let D = xt.length, c = cond || [], v = new Float64Array(D + TFEAT + c.length), tf = timeFeat(t);
  v.set(xt, 0); for (let k = 0; k < TFEAT; k++) v[D + k] = tf[k]; for (let k = 0; k < c.length; k++) v[D + TFEAT + k] = c[k];
  return v;
}
function noisyAt(x0, t, eps) {         // 閉じた式：x_t = √ᾱ_t·x0 + √(1 − ᾱ_t)·ε
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(x0.length);
  for (let i = 0; i < x0.length; i++) o[i] = a * x0[i] + s * eps[i];
  return o;
}
function predEps(net, xt, t, cond) {   // ε′ の予想（x0′ から計算）
  let x0 = mlpOut(net, denoiserIn(xt, t, cond)), a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = (xt[i] - a * x0[i]) / s;
  return o;
}
function diffTrainBatch(net, xs, conds, B, lr, opt) {   // 学習を 1 回（B 枚）。戻り値は平均の損失 |x0′ − x0|²
  opt = opt || {}; let loss = 0, D = xs[0].length, wsum = 0;
  for (let b = 0; b < B; b++) {
    let i = opt.pick ? opt.pick() : rndInt(xs.length), t = 1 + rndInt(TSTEPS), eps = randnVec(D), w = opt.wts ? opt.wts[i] : 1;
    let c = conds ? conds[i] : null;
    if (opt.drop && rnd() < opt.drop) c = new Float64Array(c.length);   // 条件を消す（0 のベクトル = 「条件なし」）
    let acts = mlpForward(net, denoiserIn(noisyAt(xs[i], t, eps), t, c)), out = acts[acts.length - 1], g = new Float64Array(D);
    for (let k = 0; k < D; k++) { let e = out[k] - xs[i][k]; loss += (w * e * e) / D; g[k] = (2 * w * e) / D; }
    let dIn = mlpBackward(net, acts, g); wsum += w;
    if (opt.onCondGrad) opt.onCondGrad(i, dIn.subarray(D + TFEAT));      // 条件の勾配（03：単語ベクトルの学習）
  }
  mlpAdam(net, lr, 1 / B);
  return loss / Math.max(1e-12, wsum);
}
function x0FromEps(xt, eps, t) {       // ε′ から、もとの画像の予想 x0′（−1〜1 に切りそろえる）
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = Math.max(-1, Math.min(1, (xt[i] - s * eps[i]) / a));
  return o;
}
function ddpmStep(xt, eps, t, z) {     // 1 段もどす（DDPM）：x0′ と x_t の重みつきの和 + ノイズ（t = 1 ならノイズなし）
  let x0 = x0FromEps(xt, eps, t), ab = ABAR[t], abp = ABAR[t - 1], bt = BETA_T[t];
  let c0 = (Math.sqrt(abp) * bt) / (1 - ab), ct = (Math.sqrt(1 - bt) * (1 - abp)) / (1 - ab), sd = Math.sqrt((bt * (1 - abp)) / (1 - ab));
  let o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = c0 * x0[i] + ct * xt[i] + (t > 1 ? sd * z[i] : 0);
  return o;
}
function ddimStep(xt, eps, t, tp) {    // DDIM（ノイズを足さない）：t → tp（tp < t）へ一気に。tp = 0 なら x0′
  let x0 = x0FromEps(xt, eps, t), o = new Float64Array(xt.length), a = Math.sqrt(ABAR[tp]), s = Math.sqrt(1 - ABAR[tp]);
  for (let i = 0; i < xt.length; i++) o[i] = a * x0[i] + s * eps[i];
  return tp === 0 ? x0 : o;
}
function cfgEps(eu, ec, w) { let o = new Float64Array(eu.length); for (let i = 0; i < eu.length; i++) o[i] = eu[i] + w * (ec[i] - eu[i]); return o; }   // ガイダンスの混ぜ方
function chainNew(D, seed, tStart, x0) {   // 生成の鎖：t = tStart から 1 段ずつもどす。x0 があれば「そこにノイズを足した点」から（07・09・15）
  rngPush(seed); let z = randnVec(D), zs = []; for (let t = 0; t <= TSTEPS; t++) zs.push(randnVec(D)); rngPop();
  tStart = tStart === undefined ? TSTEPS : tStart;
  return { x: x0 ? (tStart > 0 ? noisyAt(x0, tStart, z) : x0.slice()) : z, t: tStart, zs, snaps: [] };
}
function chainStep(ch, epsFn) {        // 1 段もどす。epsFn(x, t) → ε′。終わったら ch.t = 0
  if (ch.t <= 0) return;
  ch.x = ddpmStep(ch.x, epsFn(ch.x, ch.t), ch.t, ch.zs[ch.t]); ch.t--;
}
function chainsAdvance(chs, epsFn, budget) {   // たくさんの鎖を、合わせて budget 段だけ進める（1 フレームに少しずつ）。全部終わったら true
  let used = 0, left = true;
  while (used < budget && left) { left = false; for (let c of chs) if (c.t > 0 && used < budget) { chainStep(c, epsFn); used++; left = left || c.t > 0; } }
  return chs.every((c) => c.t === 0);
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
