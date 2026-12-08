// ============================================
// 08 自分の作風を少しだけ足す（LoRA）─ まず 5 つの形（条件 1〜5）を描く拡散モデルを学習する（もとのモデル）。
// つぎに、もとの重み W は固定したまま、条件が入る最初の層に小さな差分 ΔW = B·A（B は 出力 × r、A は r × 入力。r はとても小さい）だけを足して、
// 新しい作風「輪」（条件 6）の例 6 枚だけで学習する。B は 0 から始めるので、学習の前はもとのモデルとまったく同じ。
// 学習する数は全部の重みのごく一部。F で「全部の重みを学習」に切りかえると、6 枚に引っぱられて、もとの形がくずれやすい
// L 今すぐ微調整を始める　1〜4 ランク r（1・2・4・8）　F LoRA ／ 全部を学習　R 微調整をやり直す　S 画像を保存
// ============================================

const RES8 = 12, HID8 = 128, LR8 = 2e-3, BASE8 = 6000, TUNE8 = 1200;   // ★ 画像の大きさ、かくれ層、学習率、もとのモデルの学習回数、微調整の回数
const LRL8 = 2e-3, LRF8 = 1e-3;          // ★ 微調整の学習率（LoRA、全部を学習）
const RANKS8 = [1, 2, 4, 8], NEW8 = 6, GW8 = 2;   // ★ ランクの候補、新しい例の数、生成のガイダンスの強さ
const NCOND8 = 6;                        // 条件の数（5 つの形 + 新しい作風）
let set8, conds8, newSet8, newConds8, base8, tuned8 = null, phase8 = 0, steps8 = 0, tsteps8 = 0, rk8 = 1, full8 = false;
let hist8 = [], oldLoss8 = [], oldRef8 = 0, probe8 = null, gens8 = { base: [], tuned: [] }, baseDone8 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set8 = makeShapeSet(1000, 8, { res: RES8 }); conds8 = set8.specs.map((s) => hot8(s.shape));
  rngPush(808); let sp = []; for (let k = 0; k < NEW8; k++) { let s = randomSpec(5); s.shape = 5; sp.push(s); } rngPop();   // 新しい作風：輪
  newSet8 = sp.map((s) => makeSprite(s, RES8)); newConds8 = sp.map(() => hot8(5));
  base8 = mlpNew([RES8 * RES8 + TFEAT + NCOND8, HID8, HID8, RES8 * RES8], 81);
  rngPush(809); probe8 = []; for (let k = 0; k < 64; k++) { let i = rndInt(1000), t = 1 + rndInt(TSTEPS); probe8.push({ x: set8.xs[i], c: conds8[i], t, e: randnVec(RES8 * RES8) }); } rngPop();
  seedRng(880); startGen8('base');
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function hot8(k) { let v = new Float64Array(NCOND8); if (k >= 0) v[k] = 1; return v; }
function loraNew(base, r, seed) {        // LoRA は条件が入る最初の層だけに入れる。もとの重みを W0 として預け、A（小さな乱数）と B（0）を用意する
  let net = mlpCopy(base), La = net.L[0]; net.r = r; net.W0 = La.W.slice(); rngPush(seed);
  net.A = new Float64Array(r * La.ni); for (let i = 0; i < net.A.length; i++) net.A[i] = randn() / Math.sqrt(La.ni);
  rngPop(); net.B = new Float64Array(La.no * r);
  net.opt = { mA: new Float64Array(r * La.ni), vA: new Float64Array(r * La.ni), mB: new Float64Array(La.no * r), vB: new Float64Array(La.no * r) }; net.lt = 0;
  loraApply(net); return net;
}
function loraApply(net) {                // 最初の層の W = W0 + B·A（ほかの層はもとのまま）
  let La = net.L[0], A = net.A, B = net.B, r = net.r;
  for (let j = 0; j < La.no; j++) for (let i = 0; i < La.ni; i++) { let s = 0; for (let q = 0; q < r; q++) s += B[j * r + q] * A[q * La.ni + i]; La.W[j * La.ni + i] = net.W0[j * La.ni + i] + s; }
}
function loraGrads(net) {                // W の勾配 G から：B の勾配 = G·Aᵀ、A の勾配 = Bᵀ·G
  let La = net.L[0], A = net.A, B = net.B, r = net.r, gA = new Float64Array(r * La.ni), gB = new Float64Array(La.no * r);
  for (let j = 0; j < La.no; j++) for (let i = 0; i < La.ni; i++) { let g = La.gW[j * La.ni + i]; if (g === 0) continue; for (let q = 0; q < r; q++) { gB[j * r + q] += g * A[q * La.ni + i]; gA[q * La.ni + i] += B[j * r + q] * g; } }
  return { gA, gB };
}
function lossBatch8(net, xs, cs, B) {    // 勾配を W に足しこむ（重みはまだ動かさない）
  let L = 0, D = xs[0].length;
  for (let b = 0; b < B; b++) {
    let i = rndInt(xs.length), t = 1 + rndInt(TSTEPS), eps = randnVec(D), acts = mlpForward(net, denoiserIn(noisyAt(xs[i], t, eps), t, cs[i])), out = acts[acts.length - 1], g = new Float64Array(D);
    for (let k = 0; k < D; k++) { let e = out[k] - xs[i][k]; L += (e * e) / D / B; g[k] = (2 * e) / D; }
    mlpBackward(net, acts, g);
  }
  return L;
}
function loraTrain8(net, xs, cs, B, lr) { // LoRA：A と B だけを Adam で動かし、W を作り直す。もとの W0 とかたより b は動かさない
  let L = lossBatch8(net, xs, cs, B), gs = loraGrads(net), o = net.opt; net.lt++;
  adamUpdate(net.A, gs.gA, o.mA, o.vA, lr, net.lt, 1 / B); adamUpdate(net.B, gs.gB, o.mB, o.vB, lr, net.lt, 1 / B);
  mlpZeroGrad(net); loraApply(net); return L;
}
function fullTrain8(net, xs, cs, B, lr) { let L = lossBatch8(net, xs, cs, B); mlpAdam(net, lr, 1 / B); return L; }
function countParams8(net, r) { let full = 0; for (let La of net.L) full += La.no * La.ni + La.no; return { full, lo: r * (net.L[0].ni + net.L[0].no) }; }
function probeLoss8(net) { let s = 0; for (let p of probe8) { let o = mlpOut(net, denoiserIn(noisyAt(p.x, p.t, p.e), p.t, p.c)); for (let k = 0; k < o.length; k++) s += (o[k] - p.x[k]) ** 2 / o.length; } return s / probe8.length; }
function startGen8(which) {              // 6 行（条件 1〜6）× 4 枚。ガイダンス w = GW8
  let g = []; for (let c = 0; c < NCOND8; c++) for (let k = 0; k < 4; k++) { let ch = chainNew(RES8 * RES8, 800 + c * 10 + k); ch.c = c; g.push(ch); }
  gens8[which] = g;
}
function startTune8() { tuned8 = full8 ? mlpCopy(base8) : loraNew(base8, rk8, 820); tsteps8 = 0; hist8 = []; oldLoss8 = []; oldRef8 = probeLoss8(base8); phase8 = 1; startGen8('tuned'); }

function draw() {
  wallBg();
  hudTitle('自分の作風を少しだけ足す（LoRA）：もとの重みは固定して、小さな差分 B·A だけを学習', 'L 今すぐ微調整を始める　1〜4 ランク r（今 ' + rk8 + '）　F LoRA ／ 全部を学習（今：' + (full8 ? '全部を学習' : 'LoRA') + '）　R 微調整をやり直す　S 画像を保存');
  if (phase8 === 0) { for (let k = 0; k < 3; k++) { diffTrainBatch(base8, set8.xs, conds8, 16, steps8 < 4500 ? LR8 : LR8 / 3, { drop: 0.15 }); steps8++; } if (steps8 >= BASE8) startTune8(); }
  else if (tsteps8 < TUNE8) { for (let k = 0; k < 3; k++) { hist8.push(full8 ? fullTrain8(tuned8, newSet8, newConds8, 6, LRF8) : loraTrain8(tuned8, newSet8, newConds8, 6, LRL8)); tsteps8++; } if (frameCount % 20 === 0) oldLoss8.push(probeLoss8(tuned8)); }
  let epsFor = (net) => (ch) => (x, t) => cfgEps(predEps(net, x, t, hot8(-1)), predEps(net, x, t, hot8(ch.c)), GW8);
  let adv = (g, net, n) => { let k = 0; for (let ch of g) if (ch.t > 0 && k < n) { chainStep(ch, epsFor(net)(ch)); k++; } return g.every((ch) => ch.t === 0); };
  if (adv(gens8.base, base8, phase8 === 0 ? 24 : 12)) { if (phase8 === 0) startGen8('base'); else baseDone8 = true; }
  if (phase8 === 1 && adv(gens8.tuned, tuned8, 16)) startGen8('tuned');
  // ---- 生成の表（左：もとのモデル、右：微調整したモデル）
  let rowsName = ['円', '四角', '三角', '十字', '線', '輪（新）'], cs = 44;
  for (let side = 0; side < 2; side++) {
    let g = side ? gens8.tuned : gens8.base, x0 = 140 + side * 250, y0 = 140;
    note(side ? (phase8 ? (full8 ? '全部を学習したモデル' : 'LoRA で微調整したモデル') : '微調整はまだ') : 'もとのモデル', x0, y0 - 14, side ? ORANGE : BLUE, 14);
    if (side && !phase8) continue;
    for (let c = 0; c < NCOND8; c++) for (let k = 0; k < 4; k++) drawPix(g[c * 4 + k].x, x0 + k * (cs + 6), y0 + c * (cs + 10), cs, RES8);
  }
  for (let c = 0; c < NCOND8; c++) note('条件 ' + (c + 1) + ' ' + rowsName[c], 20, 140 + c * 54 + 27, c === 5 ? ORANGE : INK, 13);
  note('新しい作風の例（これだけで学習）', 140, 482, INK, 13);
  for (let k = 0; k < NEW8; k++) drawPix(newSet8[k], 140 + k * 50, 492, 42, RES8);
  // ---- 右：数とグラフ
  let rx = 680, pc = countParams8(base8, rk8);
  if (phase8 === 0) {
    note('① もとのモデルを学習中：' + steps8 + ' / ' + BASE8 + ' 回（5 つの形。条件 6 はまだ一度も使っていない）', rx, 150, INK, 14);
    progressBar(rx, 164, 500, steps8 / BASE8);
    note('終わると自動で ② 微調整へ進む（L ですぐ進めてもよい）', rx, 196, DIMC, 13);
  } else {
    note('② 微調整：' + tsteps8 + ' / ' + TUNE8 + ' 回（新しい例 ' + NEW8 + ' 枚だけを使う）' + (tsteps8 >= TUNE8 ? '　終わり' : ''), rx, 150, INK, 14);
    note('学習する数：' + (full8 ? pc.full.toLocaleString() + '（全部）' : pc.lo.toLocaleString() + '（全部 ' + pc.full.toLocaleString() + ' の ' + fmtN((100 * pc.lo) / pc.full, 2) + '%）'), rx, 174, full8 ? ORANGE : BLUE, 15);
    note(full8 ? '全部の層の重みが動く' : 'r = ' + rk8 + '：条件が入る最初の層に r × (入力 + 出力) 個。もとの W は 1 つも変わらない', rx, 196, DIMC, 13);
  }
  let g1 = { x: rx + 40, y: 240, w: 480, h: 150, x0: 0, x1: TUNE8, y0: 0, y1: 0.4 };
  plotAxes(g1, '微調整の回数', '新しい例（輪）での損失', [0, g1.x1], [0, 0.2, 0.4]);
  drawCurve(g1, smooth8(hist8, 30), ORANGE, 2);
  let g2 = { x: rx + 40, y: 450, w: 480, h: 150, x0: 0, x1: Math.max(10, Math.ceil(TUNE8 / 60)), y0: 0, y1: Math.max(0.1, oldRef8 * 2.5, ...oldLoss8) };
  plotAxes(g2, '時間', 'もとの 5 つの形での損失（もとの能力）', [0, g2.x1], [0, +g2.y1.toFixed(2)]);
  if (phase8) { stroke(...BLUE); strokeWeight(1); line(g2.x, gY(g2, oldRef8), g2.x + g2.w, gY(g2, oldRef8)); drawCurve(g2, oldLoss8, ORANGE, 2); note('青い線 = 微調整の前', g2.x + 8, gY(g2, oldRef8) - 6, BLUE, 12); }
  note('LoRA は「W + B·A」。B を 0 から始めるので、学習の前はもとのモデルとまったく同じ', rx, 664, INK, 14);
  note('動かす数が少ないので、もとの能力をこわしにくい。r が大きいほど覚えやすいが、こわしやすい', rx, 686, DIMC, 13);
  note('（F で全部を学習とくらべよう。本物では、言葉が入るアテンションの層に入れることが多い）', rx, 706, DIMC, 13);
  drawSelfTest();
}
function smooth8(a, w) { let o = [], s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= w) s -= a[i - w]; o.push(s / Math.min(i + 1, w)); } return o; }
function keyPressed() {
  if ((key === 'l' || key === 'L') && phase8 === 0) startTune8();
  if (key >= '1' && key <= '4') { rk8 = RANKS8[+key - 1]; if (phase8) startTune8(); }
  if (key === 'f' || key === 'F') { full8 = !full8; if (phase8) startTune8(); }
  if ((key === 'r' || key === 'R') && phase8) startTune8();
  if (key === 's' || key === 'S') saveCanvas('lora_finetune', 'png');
  return false;
}

// やってみよう
// 1. r = 1 と r = 8 で、「輪」の描け方と、もとの 5 つの形の損失をくらべよう
// 2. F で全部を学習にすると、もとの形（とくに円）はどうなる？ 学習する数は何倍？
// 3. ★ NEW8 を 2 にすると？ 例が少なすぎると、何が起きる？
// 4. 作家が「自分の絵」だけで小さな差分を学習する ─ 便利だが、他人の絵で同じことをすると？（スライドの「作品・データ・権利」）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ds = makeShapeSet(60, 80, { res: RES8 }), cs = ds.specs.map((s) => hot8(s.shape)), bn = mlpNew([RES8 * RES8 + TFEAT + NCOND8, 16, 16, RES8 * RES8], 9);
  let tn = loraNew(bn, 2, 3), inp = denoiserIn(ds.xs[0], 10, cs[0]), o1 = mlpOut(bn, inp), o2 = mlpOut(tn, inp);
  check('B = 0 のとき、LoRA のモデルの出力はもとのモデルとまったく同じ', intHash([o1]) === intHash([o2]) && o1.every((v, i) => v === o2[i]));
  let wb = intHash([bn.L[0].W]), w0 = intHash([tn.W0]), b0 = intHash(tn.L.map((La) => La.b)), w12 = intHash([tn.L[1].W, tn.L[2].W]), a0 = intHash([tn.A]), bb0 = intHash([tn.B]); rngPush(81);
  let l0 = [], l1 = []; for (let k = 0; k < 40; k++) (k < 5 ? l0 : l1).push(loraTrain8(tn, ds.xs.slice(0, 6), cs.slice(0, 6), 6, 3e-3)); rngPop();
  check('微調整で動くのは A と B だけ（もとの W0・ほかの層・かたよりは同じ、A と B は変わる）', intHash([tn.W0]) === w0 && intHash(tn.L.map((La) => La.b)) === b0 && intHash([tn.L[1].W, tn.L[2].W]) === w12 && intHash([tn.A]) !== a0 && intHash([tn.B]) !== bb0);
  let we = 0, ni = tn.L[0].ni; for (let i = 0; i < 400; i += 7) { let j = Math.floor(i / ni), c = i % ni, s = 0; for (let q = 0; q < 2; q++) s += tn.B[j * 2 + q] * tn.A[q * ni + c]; we = Math.max(we, Math.abs(tn.L[0].W[i] - tn.W0[i] - s)); }
  check('使う重み W = W0 + B·A（ずれ ' + we.toExponential(1) + '）。もとのモデルの W は書きかわらない', we < 1e-12 && wb === intHash([bn.L[0].W]));
  check('微調整すると、新しい例での損失が下がる（' + fmtN(meanOf(l0), 3) + ' → ' + fmtN(meanOf(l1.slice(-5)), 3) + '）', meanOf(l1.slice(-5)) < 0.8 * meanOf(l0));
  // A・B の勾配 = 差分
  let tn2 = loraNew(bn, 2, 4); for (let i = 0; i < tn2.B.length; i++) tn2.B[i] = 0.05 * Math.sin(i); loraApply(tn2);
  rngPush(82); let ep = randnVec(RES8 * RES8); rngPop(); let xin = denoiserIn(noisyAt(ds.xs[1], 9, ep), 9, cs[1]);
  let lf = () => { loraApply(tn2); let o = mlpOut(tn2, xin), s = 0; for (let k = 0; k < o.length; k++) s += (o[k] - ds.xs[1][k]) ** 2; return s; };
  mlpZeroGrad(tn2); lf(); let ac = mlpForward(tn2, xin); mlpBackward(tn2, ac, ac[3].map((v, k) => 2 * (v - ds.xs[1][k]))); let gs = loraGrads(tn2), ge = 0;
  for (let [arr, k, g] of [[tn2.A, 7, gs.gA], [tn2.A, 150, gs.gA], [tn2.B, 11, gs.gB], [tn2.B, 3, gs.gB], [tn2.A, 300, gs.gA]]) {
    let v0 = arr[k]; arr[k] = v0 + 1e-6; let lp = lf(); arr[k] = v0 - 1e-6; let lm = lf(); arr[k] = v0; lf();
    let fd = (lp - lm) / 2e-6; if (Math.abs(fd) + Math.abs(g[k]) > 1e-8) ge = Math.max(ge, relErr(fd, g[k]));
  }
  check('A と B の勾配（G·Aᵀ と Bᵀ·G）= 差分（相対誤差 ' + ge.toExponential(1) + ' < 1e-4）', ge < 1e-4);
  let pc = countParams8(bn, 2), want = 2 * (RES8 * RES8 + TFEAT + NCOND8 + 16);
  check('学習する数 = r ×（最初の層の入力 + 出力）= ' + want + '（全部の ' + pc.full + ' よりずっと少ない）', pc.lo === want && pc.lo < pc.full / 3);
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
