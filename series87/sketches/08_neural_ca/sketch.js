// ============================================
// 08 ニューラル・セル・オートマトン（おもちゃ版）─ 20 × 20 のマスがそれぞれ 8 つの数（チャンネル）をもち、
// 周りの様子（自分の値・横の変化・縦の変化 = 決まった 3 × 3 のフィルタ）を小さなネットワーク（隠れ 12）に入れて、次の変化を決める。
// どのマスも同じネットワーク。1 マスの「種」から 24 ステップ育てた形（チャンネル 3 = 生きている度合い）が目標の花の形に近づくように、
// 重み 396 個を進化戦略（対になる ± のゆらぎで勾配を見積もる）で少しずつ調整する。元の研究（Growing Neural Cellular Automata, 2020）は
// 誤差逆伝播（勾配）で学習した。ここは進化戦略で調整する、しくみを小さくしたおもちゃ版。ふつうのセル・オートマトンはシリーズ 3 へ
// スペース 学習を止める・動かす / クリック 育っている形をこわす / R 重みを最初から / N 種 / S 保存
// ============================================

const N8 = 20, CH8 = 8, HID8 = 12, T8 = 24;   // ★ マスの数、チャンネル数、隠れ層の大きさ、育てるステップ数
const PAIRS8 = 6, SIG8 = 0.04, LR8 = 0.02;    // ★ 進化戦略：± の対の数、ゆらぎの大きさ、学習率（Adam）
const NIN8 = CH8 * 3, NPAR8 = HID8 * NIN8 + HID8 + CH8 * HID8;
const SOBX = [-1, 0, 1, -2, 0, 2, -1, 0, 1], SOBY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
let seed8 = 1, run8 = true, es8 = null, tgt8 = null, show8 = null, showT8 = 0, hold8 = 0, loss8 = [], it8 = 0, cfg8 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cfg8 = { n: N8, T: T8, tgt: flowerMask(N8) };
  restart8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function flowerMask(n) {                // 目標の形：花びら 4 枚の花（1 = 生きている、0 = 空）
  let m = new Float32Array(n * n), c = (n - 1) / 2, sc = n / 20;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let dx = i - c, dy = j - c, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx); m[j * n + i] = r < sc * (3 + 4.5 * Math.pow(Math.cos(2 * th), 2)) ? 1 : 0; }
  return m;
}
function discMask(n, rad) { let m = new Float32Array(n * n), c = (n - 1) / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m[j * n + i] = Math.hypot(i - c, j - c) < rad ? 1 : 0; return m; }
function seedState(n) { let s = new Float32Array(n * n * CH8), c = ((n >> 1) * n + (n >> 1)) * CH8; for (let k = 3; k < CH8; k++) s[c + k] = 1; return s; }   // 真ん中の 1 マスだけ
function aliveOf(s, n) {                // 周り 3 × 3 のどこかでチャンネル 3 が 0.1 より大きければ「生きている」
  let a = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let m = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let jj = j + dy, ii = i + dx; if (jj >= 0 && jj < n && ii >= 0 && ii < n) m = Math.max(m, s[(jj * n + ii) * CH8 + 3]); }
    a[j * n + i] = m > 0.1 ? 1 : 0;
  }
  return a;
}
function ncaStep(th, s, n) {            // 1 ステップ：知覚（自分・横・縦の変化）→ 隠れ層（tanh）→ 変化量を足す
  let pre = aliveOf(s, n), out = new Float32Array(s.length), p = new Float64Array(NIN8), h = new Float64Array(HID8), o1 = HID8 * NIN8, o2 = o1 + HID8;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let idx = j * n + i, base = idx * CH8; if (!pre[idx]) continue;
    for (let c = 0; c < CH8; c++) {
      let gx = 0, gy = 0;
      for (let k = 0; k < 9; k++) { let jj = j + Math.floor(k / 3) - 1, ii = i + (k % 3) - 1; if (jj < 0 || jj >= n || ii < 0 || ii >= n) continue; let v = s[(jj * n + ii) * CH8 + c]; gx += SOBX[k] * v; gy += SOBY[k] * v; }
      p[c] = s[base + c]; p[CH8 + c] = gx / 8; p[2 * CH8 + c] = gy / 8;
    }
    for (let u = 0; u < HID8; u++) { let z = th[o1 + u], r = u * NIN8; for (let q = 0; q < NIN8; q++) z += th[r + q] * p[q]; h[u] = Math.tanh(z); }
    for (let c = 0; c < CH8; c++) { let d = 0, r = o2 + c * HID8; for (let u = 0; u < HID8; u++) d += th[r + u] * h[u]; out[base + c] = clampv(s[base + c] + d, -3, 3); }
  }
  let post = aliveOf(out, n);
  for (let idx = 0; idx < n * n; idx++) if (!post[idx]) for (let c = 0; c < CH8; c++) out[idx * CH8 + c] = 0;
  return out;
}
function ncaLoss(th, cfg) {             // 種から T ステップ育てて、生きている度合い（0〜1 に切る）と目標の 2 乗誤差の平均
  let s = seedState(cfg.n); for (let t = 0; t < cfg.T; t++) s = ncaStep(th, s, cfg.n);
  let e = 0; for (let k = 0; k < cfg.n * cfg.n; k++) e += (clampv(s[k * CH8 + 3], 0, 1) - cfg.tgt[k]) ** 2;
  return e / (cfg.n * cfg.n);
}
function esMake() {                     // 重み：最初の層はランダム、最後の層は 0（最初は何も変わらない）
  let th = new Float64Array(NPAR8); for (let i = 0; i < HID8 * NIN8; i++) th[i] = 0.3 * randn();
  return { th, m: new Float64Array(NPAR8), v: new Float64Array(NPAR8), t: 0, eps: [], lp: [], lm: [], k: 0 };
}
function esBegin(es) { es.eps = []; for (let p = 0; p < PAIRS8; p++) { let e = new Float64Array(NPAR8); for (let i = 0; i < NPAR8; i++) e[i] = randn(); es.eps.push(e); } es.lp = []; es.lm = []; es.k = 0; }
function esEvalNext(es, cfg) {          // 2 × PAIRS8 回のうち 1 回：θ + σε か θ − σε で育てて誤差を測る
  let p = es.k >> 1, sg = es.k % 2 ? -1 : 1, th = new Float64Array(NPAR8);
  for (let i = 0; i < NPAR8; i++) th[i] = es.th[i] + sg * SIG8 * es.eps[p][i];
  (sg > 0 ? es.lp : es.lm).push(ncaLoss(th, cfg)); es.k++;
}
function esFinish(es) {                 // 勾配の見積もり g = Σ (L+ − L−) ε / (2σ·対の数) → Adam で 1 歩
  let g = new Float64Array(NPAR8);
  for (let p = 0; p < PAIRS8; p++) { let d = (es.lp[p] - es.lm[p]) / (2 * SIG8 * PAIRS8); for (let i = 0; i < NPAR8; i++) g[i] += d * es.eps[p][i]; }
  es.t++; let c1 = 1 - Math.pow(0.9, es.t), c2 = 1 - Math.pow(0.999, es.t);
  for (let i = 0; i < NPAR8; i++) { es.m[i] = 0.9 * es.m[i] + 0.1 * g[i]; es.v[i] = 0.999 * es.v[i] + 0.001 * g[i] * g[i]; es.th[i] -= LR8 / (1 + es.t / 400) * (es.m[i] / c1) / (Math.sqrt(es.v[i] / c2) + 1e-8); }
  return (sumOf(es.lp) + sumOf(es.lm)) / (2 * PAIRS8);   // このあたりの誤差の平均
}
function esIter(es, cfg) { esBegin(es); while (es.k < 2 * PAIRS8) esEvalNext(es, cfg); return esFinish(es); }
function restart8() { rngPush(seed8); es8 = esMake(); rngPop(); it8 = 0; loss8 = []; show8 = seedState(N8); showT8 = 0; hold8 = 0; }

function draw() {
  greenBoard();
  hudTitle('ニューラル・セル・オートマトン（おもちゃ版）：どのマスも同じ小さなネットワークで育つ', 'スペース 学習を止める・動かす　クリック 育っている形をこわす　R 重みを最初から　N 種　S 保存');
  if (run8) {                                   // 学習：1 コマ 10 ms まで、誤差の計算を進める
    let t0 = performance.now();
    rngPush(seed8 * 1000003 + it8 + 1);
    if (es8.k === 0 && !es8.eps.length) esBegin(es8);
    while (es8.k < 2 * PAIRS8 && performance.now() - t0 < 10) esEvalNext(es8, cfg8);
    if (es8.k >= 2 * PAIRS8) { loss8.push(esFinish(es8)); it8++; es8.eps = []; es8.k = 0; }
    rngPop();
  }
  if (frameCount % 3 === 0) {                   // 表示：今の重みで、種から少しずつ育てる
    if (showT8 < 2 * T8) { show8 = ncaStep(es8.th, show8, N8); showT8++; } else if (++hold8 > 30) { show8 = seedState(N8); showT8 = 0; hold8 = 0; }
  }
  let gx = 40, gy = 110, cs = 22;
  noStroke(); fill(...PANEL); rect(gx, gy, N8 * cs, N8 * cs);
  for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) {
    let b = (j * N8 + i) * CH8, a = clampv(show8[b + 3], 0, 1); if (a <= 0.02) continue;
    let c = cosPal(0.55 + 0.25 * Math.tanh(show8[b]), 0.62 + 0.1 * Math.tanh(show8[b + 1]));
    fill(c[0] * 255, c[1] * 255, c[2] * 255, 255 * a); rect(gx + i * cs + 1, gy + j * cs + 1, cs - 2, cs - 2, 3);
  }
  note('育てたステップ ' + showT8 + ' / ' + 2 * T8 + (showT8 > T8 ? '（学習した ' + T8 + ' より先：保証なし）' : ''), gx, gy + N8 * cs + 24, showT8 > T8 ? CORAL : INK, 14);
  note('色 = チャンネル 0・1、濃さ = チャンネル 3（生きている度合い）', gx, gy + N8 * cs + 46, DIMC, 13);
  let tx = 530; note('目標の形', tx, 122, INK, 15);
  for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) { noStroke(); fill(...(cfg8.tgt[j * N8 + i] ? ORC : PANEL)); rect(tx + i * 10, 132 + j * 10, 9, 9); }
  let g = { x: tx + 20, y: 380, w: 660, h: 170, x0: 0, x1: Math.max(50, loss8.length), y0: 0, y1: Math.max(0.05, ...loss8.slice(0, 5), 0.05) };
  plotAxes(g, '進化戦略の回数', '目標との 2 乗誤差（± の対で測った平均）', [0, g.x1], [0, +g.y1.toFixed(3)]);
  drawCurve(g, loss8, SUN, 2);
  let px = 760;
  note('回数 ' + it8 + '　今の誤差 ' + (loss8.length ? fmtN(loss8[loss8.length - 1], 4) : '…') + (run8 ? '' : '（止めている）'), px, 140, SUN, 15);
  note('重み ' + NPAR8 + ' 個　種 ' + seed8, px, 166, INK, 14);
  note('1 回 = ゆらぎ ε を ' + PAIRS8 + ' 本引いて、θ + σε と θ − σε で', px, 200, DIMC, 13);
  note('それぞれ 24 ステップ育てて誤差を測る（計 ' + 2 * PAIRS8 + ' 回）', px, 220, DIMC, 13);
  note('勾配 ≈ Σ (L+ − L−)·ε / (2σ·' + PAIRS8 + ')、Adam で重みを動かす', px, 240, DIMC, 13);
  note('最後の層を 0 から始めるので、はじめは種のまま', px, 270, DIMC, 13);
  note('クリックで形をこわすと、どう直る？（直る力も学ばせると良くなる）', px, 300, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let i = Math.floor((mouseX - 40) / 22), j = Math.floor((mouseY - 110) / 22);
  if (i >= 0 && i < N8 && j >= 0 && j < N8) for (let jj = j - 2; jj <= j + 2; jj++) for (let ii = i - 2; ii <= i + 2; ii++) if (jj >= 0 && jj < N8 && ii >= 0 && ii < N8) for (let c = 0; c < CH8; c++) show8[(jj * N8 + ii) * CH8 + c] = 0;
}
function keyPressed() {
  if (key === ' ') run8 = !run8;
  if (key === 'r' || key === 'R') restart8();
  if (key === 'n' || key === 'N') { seed8++; restart8(); }
  if (key === 's' || key === 'S') saveCanvas('neural_ca', 'png');
  return false;
}

// やってみよう
// 1. 学習を数分つづけて、形がどう変わるか見よう。24 ステップを過ぎると形はどうなる？
// 2. 育っている途中でクリックしてこわすと、直る？ 直らない？
// 3. ★ HID8 を 6 にすると、学習は速くなる？ 形は目標に近づける？
// 4. flowerMask を自分の形（例：星、文字）に変えてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let zero = new Float64Array(NPAR8), s0 = seedState(12), s1 = ncaStep(zero, s0, 12);
  rngPush(81); let blob = new Float32Array(12 * 12 * CH8); for (let j = 4; j < 8; j++) for (let i = 3; i < 9; i++) { let b = (j * 12 + i) * CH8; for (let c = 0; c < CH8; c++) blob[b + c] = c === 3 ? 1 : rndRange(-1, 1); } rngPop();
  let b1 = ncaStep(zero, blob, 12);
  check('重みがすべて 0 なら、1 ステップ後も状態はまったく同じ（種と、ランダムなかたまり）', s1.every((v, i) => v === s0[i]) && b1.every((v, i) => v === blob[i]));
  let sm = seedState(12), cnt = 0; for (let k = 0; k < 144; k++) if (sm[k * CH8 + 3] === 1) cnt++;
  check('種は真ん中の 1 マスだけ（生きている度合い 1 のマスが 1 つ）', cnt === 1);
  let cfg = { n: 12, T: 10, tgt: discMask(12, 3.2) };
  rngPush(82); let es = esMake(); let l0 = ncaLoss(es.th, cfg); for (let k = 0; k < 15; k++) esIter(es, cfg); let l1 = ncaLoss(es.th, cfg), h1 = hashQ(Array.from(es.th)); rngPop();
  check('進化戦略 15 回で、目標との誤差が大きく下がる（' + fmtN(l0, 4) + ' → ' + fmtN(l1, 4) + '、半分未満）', l1 < 0.5 * l0);
  rngPush(82); let es2 = esMake(); for (let k = 0; k < 15; k++) esIter(es2, cfg); rngPop();
  check('同じ種 → 15 回後の重みの指紋が一致', hashQ(Array.from(es2.th)) === h1);
  rngPush(83); let th = new Float64Array(NPAR8); for (let i = 0; i < NPAR8; i++) th[i] = 3 * randn(); let s = seedState(12), fin = true; for (let t = 0; t < 40; t++) { s = ncaStep(th, s, 12); if (!s.every((v) => v >= -3 && v <= 3)) fin = false; } rngPop();
  check('大きな重みで 40 ステップ動かしても、値は −3〜3 に収まる（暴れない）', fin);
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
