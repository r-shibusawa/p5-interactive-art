// ============================================
// 03 自動の評価と人の好み ─ 同じ「波を重ねた模様」の遺伝子（0〜1 の数 12 個）を、2 つのやり方で進化させてくらべる。
// 左：自動の評価（対称性・複雑さ = エッジの量・色の数 を重みつきで足した点数）で (μ + λ) 進化：親 4 つから子 8 つ、良い 4 つを残す。
// 右：あなたが選ぶ進化（01 と同じ）。それぞれの絵の自動の点数も表示する。重みを変えると、左で育つものががらりと変わる
// 点数を最大にする最適化そのものはシリーズ 49、点数（報酬）から行動を学ぶ強化学習はシリーズ 63 へ
// 1 2 3 重みを選ぶ / ↑↓ その重みを変える / クリック 右で子を選ぶ / R 左をやり直す / N 種 / S 保存
// ============================================

const MU3 = 4, LAM3 = 8;                 // ★ (μ + λ)：残す親の数と、毎世代つくる子の数
const NEV3 = 32;                         // ★ 点数を計算する画像の大きさ（32 × 32）
const WNAME = ['対称性', '複雑さ', '色の数'];
let wts3 = [1, 1, 1], wsel3 = 0, seed3 = 1, pop3 = [], gen3 = 0, best3 = [], hum3 = [], hpar3 = null, hgen3 = 0, cells3 = [], bufCache3 = new Map();

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells3 = cellsOf(9, 3, 690, 150, 450, 450, 8);
  restartAuto(); restartHuman();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function scores3(gn) {                  // [対称性, 複雑さ, 色の数]（どれも 0〜1）
  let n = NEV3, rgb = patRender(gn, n), L = new Float32Array(n * n), bins = new Set();
  for (let p = 0; p < n * n; p++) { L[p] = 0.3 * rgb[3 * p] + 0.59 * rgb[3 * p + 1] + 0.11 * rgb[3 * p + 2]; bins.add(Math.min(3, Math.floor(rgb[3 * p] * 4)) * 16 + Math.min(3, Math.floor(rgb[3 * p + 1] * 4)) * 4 + Math.min(3, Math.floor(rgb[3 * p + 2] * 4))); }
  let sd = 0, ed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    sd += Math.abs(L[j * n + i] - L[j * n + n - 1 - i]);
    if (i + 1 < n) ed += Math.abs(L[j * n + i + 1] - L[j * n + i]);
    if (j + 1 < n) ed += Math.abs(L[(j + 1) * n + i] - L[j * n + i]);
  }
  return [1 - sd / (n * n), Math.min(1, 4 * ed / (2 * n * (n - 1))), Math.min(1, bins.size / 24)];
}
function fitOf(sc, w) { let s = 0, t = 0; for (let k = 0; k < 3; k++) { s += w[k] * sc[k]; t += w[k]; } return t > 0 ? s / t : 0; }
function makeInd(gn) { return { g: gn, sc: scores3(gn) }; }
function restartAuto() { rngPush(seed3); pop3 = []; for (let i = 0; i < MU3; i++) pop3.push(makeInd(randGenes(PAT_N))); rngPop(); gen3 = 0; best3 = []; sortPop(); }
function sortPop() { pop3.sort((a, b) => fitOf(b.sc, wts3) - fitOf(a.sc, wts3)); }
function stepAuto() {                   // (μ + λ)：親 μ と子 λ をまとめて点数順に並べ、上から μ を残す
  rngPush(seed3 * 100003 + gen3 + 1); let kids = [];
  for (let k = 0; k < LAM3; k++) kids.push(makeInd(mutateNums(pop3[rndInt(pop3.length)].g, 0.3, 0.1)));
  rngPop();
  pop3 = pop3.concat(kids); sortPop(); pop3 = pop3.slice(0, MU3); gen3++; best3.push(fitOf(pop3[0].sc, wts3));
}
function restartHuman() { rngPush(seed3 + 5000); hpar3 = randGenes(PAT_N); rngPop(); hgen3 = 0; breedHuman(); }
function breedHuman() { rngPush(seed3 * 31 + hgen3 + 9000); hum3 = []; for (let i = 0; i < 9; i++) hum3.push(makeInd(i === 4 ? hpar3.slice() : mutateNums(hpar3, 0.3, 0.1))); rngPop(); }
function patImg(ind) {                  // 遺伝子 → 64 × 64 の画像（作ったら覚えておく）
  if (!bufCache3.has(ind)) { if (bufCache3.size > 200) bufCache3.clear(); let g = makeBuf(64, 64); putRGB(g, patRender(ind.g, 64), 64, 64); bufCache3.set(ind, g); }
  return bufCache3.get(ind);
}
function bars3(sc, x, y, w) { for (let k = 0; k < 3; k++) { noStroke(); fill(...LINEC); rect(x, y + k * 9, w, 6); fill(...[MINT, SUN, ORC][k]); rect(x, y + k * 9, w * sc[k], 6); } }

function draw() {
  greenBoard();
  hudTitle('自動の評価（左）と人の好み（右）：同じ遺伝子を、ちがう「選び手」で育てる', '1 2 3 重みを選ぶ　↑↓ その重みを変える　クリック 右で子を選ぶ　R 左をやり直す　N 種　S 保存');
  if (gen3 < 400) stepAuto();
  // ---- 左：自動
  note('自動の評価で (μ + λ) 進化　世代 ' + gen3 + (gen3 >= 400 ? '（400 で止める）' : ''), 40, 120, INK, 16);
  image(patImg(pop3[0]), 40, 134, 300, 300); frameSel(40, 134, 300, 300, SUN, 2);
  for (let k = 1; k < MU3; k++) image(patImg(pop3[k]), 356, 134 + (k - 1) * 102, 96, 96);
  note('いちばん良い　点数 ' + fmtN(fitOf(pop3[0].sc, wts3), 3), 40, 456, SUN, 14);
  bars3(pop3[0].sc, 40, 466, 300);
  note('残りの親', 356, 450, DIMC, 13);
  for (let k = 0; k < 3; k++) {
    let y = 520 + k * 34, on = k === wsel3;
    note((k + 1) + ' ' + WNAME[k], 40, y + 12, on ? INK : DIMC, 15);
    noStroke(); fill(...LINEC); rect(150, y, 300, 14, 4); fill(...[MINT, SUN, ORC][k]); rect(150, y, 300 * wts3[k] / 3, 14, 4);
    note('重み ' + fmtN(wts3[k], 1), 462, y + 12, on ? INK : DIMC, 14);
    if (on) { noFill(); stroke(...INK); strokeWeight(1); rect(148, y - 2, 304, 18, 4); }
  }
  let g = { x: 70, y: 650, w: 520, h: 90, x0: 0, x1: Math.max(50, gen3), y0: 0, y1: 1 };
  plotAxes(g, '世代', 'いちばん良い点数（エリートを残すので下がらない）', [0, g.x1], [0, 1]);
  drawCurve(g, best3, SUN, 2);
  // ---- 右：人
  note('あなたが選ぶ進化　世代 ' + hgen3 + '（真ん中が親）', 690, 120, INK, 16);
  let hov = cellAt(cells3, mouseX, mouseY);
  for (let i = 0; i < 9; i++) {
    let c = cells3[i]; image(patImg(hum3[i]), c.x, c.y, c.w, c.h);
    if (i === 4) frameSel(c.x, c.y, c.w, c.h, SUN, 3); else if (i === hov) frameSel(c.x, c.y, c.w, c.h, ORC, 2);
    noStroke(); fill(0, 150); rect(c.x, c.y + c.h - 18, 54, 18); note(fmtN(fitOf(hum3[i].sc, wts3), 2), c.x + 6, c.y + c.h - 5, INK, 12);
  }
  let hb = hum3[4], ab = pop3[0];
  note('同じ重みでの自動の点数：あなたの親 ' + fmtN(fitOf(hb.sc, wts3), 3) + '　自動のいちばん ' + fmtN(fitOf(ab.sc, wts3), 3), 690, 632, INK, 14);
  note('点数が高い = 好き、とは限らない。点数は「何を数えるか」を決めた人の好み', 690, 656, DIMC, 13);
  note('複雑さだけを重くすると、細かすぎる模様に。対称性だけだと、のっぺりした絵が勝つことも', 690, 678, DIMC, 13);
  note('（自動の評価の「ずる」：点数だけ上げて、ねらいとちがうものが育つ）', 690, 700, DIMC, 13);
  drawSelfTest();
}
function mousePressed() { let i = cellAt(cells3, mouseX, mouseY); if (i >= 0 && i !== 4) { hpar3 = hum3[i].g.slice(); hgen3++; breedHuman(); } }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') wsel3 = +key - 1;
  if (key === UP_ARROW || key === DOWN_ARROW) { wts3[wsel3] = clampv(wts3[wsel3] + (key === UP_ARROW ? 0.5 : -0.5), 0, 3); if (wts3[0] + wts3[1] + wts3[2] === 0) wts3[wsel3] = 0.5; sortPop(); best3 = []; gen3 = 0; }
  if (key === 'r' || key === 'R') restartAuto();
  if (key === 'n' || key === 'N') { seed3++; restartAuto(); restartHuman(); }
  if (key === 's' || key === 'S') saveCanvas('fitness_vs_taste', 'png');
  return false;
}

// やってみよう
// 1. 重みを「対称性 3、ほかは 0」にして R。左で何が育つ？ それは「良い絵」？
// 2. 右で好きな絵を 10 世代育ててから、その点数と左の点数をくらべよう。あなたの好みを点数で書けそう？
// 3. ★ MU3 を 1、LAM3 を 1 にすると（(1 + 1) 進化）、育ち方はどう変わる？
// 4. 自分で 4 つ目の評価（例：明るさ、赤の多さ）を scores3 に足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(21); let inr = true; for (let k = 0; k < 40; k++) { let s = scores3(randGenes(PAT_N)); for (let v of s) if (!(v >= 0 && v <= 1)) inr = false; } rngPop();
  check('3 つの評価はどれも 0〜1（40 個の遺伝子で）', inr);
  rngPush(22); let gs = randGenes(PAT_N); gs[0] = 0.9; let s1 = scores3(gs); gs[0] = 0.1; let s0 = scores3(gs); rngPop();
  check('「左右に折る」遺伝子をオンにすると対称性 = 1（' + fmtN(s1[0], 6) + '）、オフでは 1 未満（' + fmtN(s0[0], 3) + '）', near(s1[0], 1, 1e-6) && s0[0] < 0.999);
  let keepW = wts3, keepP = pop3, keepG = gen3, keepB = best3; wts3 = [1, 1, 1];
  let runA = () => { restartAuto(); let f0 = fitOf(pop3[0].sc, wts3), mono = true, prev = f0; for (let k = 0; k < 30; k++) { stepAuto(); let f = fitOf(pop3[0].sc, wts3); if (f < prev - 1e-12) mono = false; prev = f; } return { f0, f: prev, mono, h: hashQ(pop3[0].g) }; };
  let r1 = runA(), r2 = runA();
  check('(μ + λ) では親も残るので、いちばん良い点数は 30 世代で一度も下がらず、上がる（' + fmtN(r1.f0, 3) + ' → ' + fmtN(r1.f, 3) + '）', r1.mono && r1.f > r1.f0);
  check('同じ種 → 30 世代後のいちばん良い遺伝子の指紋が一致', r1.h === r2.h);
  wts3 = keepW; pop3 = keepP; gen3 = keepG; best3 = keepB;
  rngPush(23); let g0 = randGenes(PAT_N), same = 0; for (let k = 0; k < 50; k++) if (hashQ(mutateNums(g0, 0, 0.1)) === hashQ(g0)) same++; rngPop();
  check('変異の確率 0 なら遺伝子は元のまま（50 回中 ' + same + ' 回）', same === 50);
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
// ---- 子どもを並べるマス目：n 個を cols 列に。クリックした位置 → 何番目か
function cellsOf(n, cols, x, y, w, h, gap) {
  let rows = Math.ceil(n / cols), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, s = Math.min(cw, ch), out = [];
  for (let i = 0; i < n; i++) out.push({ x: x + (i % cols) * (s + gap), y: y + Math.floor(i / cols) * (s + gap), w: s, h: s });
  return out;
}
function cellAt(cs, mx, my) { for (let i = 0; i < cs.length; i++) { let c = cs[i]; if (mx >= c.x && mx < c.x + c.w && my >= c.y && my < c.y + c.h) return i; } return -1; }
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
// ---- 波を重ねた模様：遺伝子 = 0〜1 の数 12 個（[0] 左右に折る, [1..9] 波 3 本の 周波数・向き・ずれ, [10] 中心からの波, [11] 色のずれ）
const PAT_N = 12;
function patVal(gn, x, y) {             // (x, y) は −1〜1 → 値は −1〜1
  if (gn[0] > 0.5) x = Math.abs(x);
  let v = 0;
  for (let k = 0; k < 3; k++) { let f = 1 + 11 * gn[1 + 3 * k], th = Math.PI * gn[2 + 3 * k]; v += Math.sin(f * (Math.cos(th) * x + Math.sin(th) * y) + 2 * Math.PI * gn[3 + 3 * k]); }
  v += 2 * gn[10] * Math.sin(10 * gn[10] * Math.hypot(x, y) * 3);
  return Math.tanh(v / 2);
}
function patRender(gn, n) {             // n×n の画像（RGB 0〜1）
  let out = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = patVal(gn, (2 * i + 1) / n - 1, (2 * j + 1) / n - 1), c = cosPal(0.5 + 0.45 * v, gn[11]), o = 3 * (j * n + i);
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2];
  }
  return out;
}
// ---- 数の遺伝子：0〜1 の数の列をつくる・変異させる
function randGenes(n) { let g = []; for (let i = 0; i < n; i++) g.push(rnd()); return g; }
function mutateNums(gn, rate, sd) {     // 各遺伝子を確率 rate で、ずれ sd（正規分布）だけ動かす（0〜1 に折り返す）。rate 0 なら元のまま
  return gn.map((v) => { if (rnd() >= rate) return v; let u = v + sd * randn(); u = u - Math.floor(u); return u; });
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
