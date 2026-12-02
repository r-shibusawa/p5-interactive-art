// ============================================
// 12 操作できる動画 ─ 「いまの画像・1 つ前の画像・行動（パドルを左 / そのまま / 右）」から次の画像を予測するモデルを学び、そのモデルだけでゲームを動かす（操作できる世界のおもちゃ版）
// モデル：画素ごとに、まわり 7 × 7 マス（2 コマぶん）と行動から「次にその画素が光るか」を小さな MLP（隠れ 32）で予測。どの画素も同じ MLP（たたみこみと同じ考え方）
// 左 = 本物のゲーム、まん中 = 本物の画像から 1 コマ先を予測、右 = モデルの夢：自分の予測だけを次の入力にして、同じ操作で進む
// ← → パドルを動かす（さわらなければ自動）/ D 夢を本物に合わせ直す / スペース モデルを最初から学び直す / R やり直し
// ============================================

const PADW = 2, PR = 3, PIN = 2 * (2 * PR + 1) ** 2 + 3, TICK = 6;   // ★ パドルの半分の幅・見るまわりの半径・入力の数・何コマごとにゲームを進めるか
const HID12 = 32, BUF12 = 4000, PER_FRAME12 = 6, PATCH_BATCH = 48, LR12 = 2e-3;  // ★ 隠れ層・データの最大数・1 コマに学ぶ回数・ミニバッチ（画素の数）・学習率
let game, prevPx, curPx, dreamCur, dreamPrev, net12, trans = [], steps12 = 0, imgs12 = [], lastAct = 1, hits = [0, 0], accHist = [], runNo = 0, autoNoise = 0, dreamAge = 0;
const DREAM_LEN = 16;   // ★ 夢を何コマ見たら本物に合わせ直すか

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let k = 0; k < 4; k++) imgs12.push(createImage(PIX, PIX));
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 本物のゲーム：2 × 2 画素のボールが 1 コマに 1 画素ずつ斜めに動く。下の段のパドルで打ち返す。落としたら上から
function pongNew() { return { bx: 2 + rndInt(11), by: 1 + rndInt(5), vx: rnd() < 0.5 ? -1 : 1, vy: 1, px: 8 }; }
function pongStep(g, a) {               // a：0 = 左、1 = そのまま、2 = 右
  g.hit = 0; g.fresh = Math.max(0, (g.fresh || 0) - 1);
  g.px = clampv(g.px + (a - 1), PADW, PIX - PADW);
  let nx = g.bx + g.vx, ny = g.by + g.vy;
  if (nx < 0 || nx > PIX - 2) { g.vx = -g.vx; nx = g.bx + g.vx; }
  if (ny < 0) { g.vy = -g.vy; ny = g.by + g.vy; }
  if (ny > PIX - 3) {
    if (g.bx + 1 >= g.px - PADW && g.bx <= g.px + PADW - 1) { g.vy = -g.vy; ny = g.by + g.vy; g.hit = 1; }   // パドルに当たった
    else if (ny > PIX - 2) { ny = 0; nx = 2 + rndInt(11); g.vy = 1; g.hit = -1; g.fresh = 2; }                          // 落とした → 上から
  }
  g.bx = nx; g.by = ny;
}
function pongPixels(g) {
  let px = new Float64Array(NPIX);
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { let r = g.by + dy, c = g.bx + dx; if (r >= 0 && r < PIX && c >= 0 && c < PIX) px[r * PIX + c] = 1; }
  for (let c = g.px - PADW; c < g.px + PADW; c++) px[(PIX - 1) * PIX + c] = 1;
  return px;
}
// ---- モデル：画素 (r, c) のまわり 7 × 7 を 2 コマぶん（外は −1 = 壁）+ 行動 3 個 → 次のその画素
function patchIn(cur, prev, a, r, c) {
  let x = new Float64Array(PIN), k = 0;
  for (let im of [cur, prev]) for (let dr = -PR; dr <= PR; dr++) for (let dc = -PR; dc <= PR; dc++) { let rr = r + dr, cc = c + dc; x[k++] = rr < 0 || rr >= PIX || cc < 0 || cc >= PIX ? -1 : im[rr * PIX + cc]; }
  x[k + a] = 1; return x;
}
function predictFrame(net, cur, prev, a) { let o = new Float64Array(NPIX); for (let r = 0; r < PIX; r++) for (let c = 0; c < PIX; c++) o[r * PIX + c] = mlpOut(net, patchIn(cur, prev, a, r, c))[0]; return o; }
function samplePatch(tr) {              // 半分は「何かが光っている近く」から、半分はどこでも（真っ黒な画素ばかりにならないように）
  let [cur, prev, a, nxt] = tr, r, c;
  if (rnd() < 0.5) { let act = []; for (let k = 0; k < NPIX; k++) if (cur[k] || prev[k] || nxt[k]) act.push(k); let k = act[rndInt(act.length)]; r = clampv(Math.floor(k / PIX) + rndInt(3) - 1, 0, PIX - 1); c = clampv((k % PIX) + rndInt(3) - 1, 0, PIX - 1); }
  else { r = rndInt(PIX); c = rndInt(PIX); }
  return [patchIn(cur, prev, a, r, c), Float64Array.from([nxt[r * PIX + c]])];
}
function trainStep() { let xs = [], ys = []; for (let q = 0; q < PATCH_BATCH; q++) { let s = samplePatch(trans[rndInt(trans.length)]); xs.push(s[0]); ys.push(s[1]); } mlpTrain(net12, xs, ys, xs.map((_, i) => i), LR12); steps12++; }
function binarize(px) { return px.map((v) => (v > 0.5 ? 1 : 0)); }
function exactRate(n) { let ok = 0; for (let q = 0; q < n; q++) { let [cur, prev, a, nxt] = trans[(q * 131) % trans.length], p = binarize(predictFrame(net12, cur, prev, a)); if (p.every((v, i) => v === nxt[i])) ok++; } return ok / n; }
function restart() {
  seedRng(76 + runNo++); net12 = mlpNew([PIN, HID12, 1]); steps12 = 0; accHist = []; trans = []; hits = [0, 0];
  let g = pongNew(), p = pongPixels(g), c = p;   // はじめに、でたらめな操作で 1500 コマぶんのデータ
  for (let t = 0; t < 1500; t++) { let a = rndInt(3); pongStep(g, a); let n = pongPixels(g); if (!g.fresh) trans.push([c, p, a, n]); p = c; c = n; }
  game = pongNew(); prevPx = pongPixels(game); pongStep(game, 1); curPx = pongPixels(game); syncDream();
}
function syncDream() { dreamCur = curPx; dreamPrev = prevPx; dreamAge = 0; }
function chooseAction() {
  if (keyIsDown(LEFT_ARROW)) return 0; if (keyIsDown(RIGHT_ARROW)) return 2;
  if (frameCount % 60 === 0) autoNoise = rndInt(5) - 2;   // 自動：ボールを追いかける（ときどきずれる）
  let target = game.bx + 1 + game.vx * Math.max(0, PIX - 2 - game.by) * 0.5 + autoNoise;
  return target > game.px + 0.5 ? 2 : target < game.px - 0.5 ? 0 : 1;
}

function draw() {
  tankBg();
  hudTitle('操作できる動画：次の画像を予測するモデルの中で、パドルを動かして遊ぶ（おもちゃ版）', '← → パドルを動かす（さわらなければ自動）　D 夢を本物に合わせ直す　スペース モデルを最初から学び直す　R やり直し');
  for (let k = 0; k < PER_FRAME12; k++) trainStep();
  if (frameCount % TICK === 0) {          // ゲームを 1 コマ進める：本物と夢に同じ操作
    let a = chooseAction(); lastAct = a; game.hit = 0; pongStep(game, a);
    let n = pongPixels(game); if (!game.fresh) { trans.push([curPx, prevPx, a, n]); if (trans.length > BUF12) trans.shift(); }   // 上から出直した直後の 2 コマは学ばない（でたらめで予測できない）
    if (game.hit === 1) hits[0]++; if (game.hit === -1) hits[1]++;
    prevPx = curPx; curPx = n;
    let d = binarize(predictFrame(net12, dreamCur, dreamPrev, a)); dreamPrev = dreamCur; dreamCur = d; dreamAge++;   // 夢：自分の予測（0 / 1 にそろえる）を次の入力に
    if (dreamAge >= DREAM_LEN) syncDream();
  }
  if (frameCount % 60 === 1) { accHist.push(exactRate(40)); if (accHist.length > 120) accHist.shift(); }
  let one = predictFrame(net12, curPx, prevPx, lastAct), s = clampv(Math.floor((width - 200) / 3 / PIX), 8, 16), y0 = 130, gap = PIX * s + 40;
  drawPixels(imgs12[0], curPx, 40, y0, s, INK); drawPixels(imgs12[1], one.map((v) => clampv(v, 0, 1)), 40 + gap, y0, s, AQUA); drawPixels(imgs12[2], dreamCur, 40 + 2 * gap, y0, s, GOLD);
  note('本物のゲーム', 40, y0 - 10, INK, 15); note('本物の画像から 1 コマ先を予測', 40 + gap, y0 - 10, AQUA, 15); note('モデルの夢（予測だけで進む）', 40 + 2 * gap, y0 - 10, GOLD, 15);
  let by = y0 + PIX * s + 30;
  note('操作：' + ['← 左', '・ そのまま', '右 →'][lastAct] + '（夢にも同じ操作が入る）', 40, by, INK, 14);
  note('打ち返した ' + hits[0] + ' 回　落とした ' + hits[1] + ' 回', 40, by + 24, DIMC, 13);
  note('夢 ' + dreamAge + ' コマ目（' + DREAM_LEN + ' コマごと / D で合わせ直す）', 40 + 2 * gap, by, DIMC, 13);
  let g = { x: 40 + gap, y: by + 70, w: Math.min(520, width - gap - 120), h: 140, x0: 0, x1: 119, y0: 0, y1: 1 };
  plotAxes(g, '時間 →（1 秒ごと）', '1 コマ先がぴったり全部当たる割合（40 コマで）', [], [0, 0.5, 1]);
  drawCurve(g, accHist, AQUA, 2);
  panelBox(40, by + 60, gap - 40, 160);
  note('学んだ回数 ' + steps12, 56, by + 88, INK, 14);
  note('データ ' + trans.length + ' コマ', 56, by + 112, DIMC, 13);
  note('どの画素にも同じ小さな MLP', 56, by + 140, DIMC, 13);
  note('→ 場所が変わっても同じルール', 56, by + 160, DIMC, 13);
  note('（ボールの動き・壁・パドル）', 56, by + 180, DIMC, 13);
  note('落としたあとのボールの出る場所はでたらめ → その 2 コマは学ばない', 40, height - 40, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'd' || key === 'D') syncDream();
  if (key === ' ' || key === 'r' || key === 'R') restart();
  return false;
}

// やってみよう
// 1. 学び始めの夢はどんな絵？ ボールが消えたり増えたりするのはいつ？
// 2. 夢の中でパドルを動かすと、夢のボールも打ち返される？
// 3. PR を 2 にすると（まわり 5 × 5 だけ見る）、壁やパドルではね返れる？（壁が見えない画素が出る）
// 4. 夢を合わせ直さずに長く進めると、何が起きる？（03 の「予測を重ねるとずれる」）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g = { bx: 7, by: PIX - 3, vx: 1, vy: 1, px: 8 }; pongStep(g, 1);
  check('パドルの上ではね返る：下向き → 上向き', g.vy === -1 && g.by === PIX - 4 && g.hit === 1);
  seedRng(121); let g2 = { bx: 0, by: PIX - 2, vx: 1, vy: 1, px: 12 }; pongStep(g2, 1);
  check('落としたら上から出直す（y = 0、下向き）', g2.hit === -1 && g2.by === 0 && g2.vy === 1);
  let g3 = { bx: 5, by: 5, vx: 1, vy: 1, px: PADW }; pongStep(g3, 0);
  check('パドルは画面の外へ出ない', g3.px === PADW);
  let cur = pongPixels({ bx: 6, by: 5, px: 8 }), x = patchIn(cur, cur, 2, 0, 0);
  check('まわりの入力：7 × 7 × 2 + 3 = 101 個、画面の外は −1、行動「右」は最後の 1', x.length === PIN && x[0] === -1 && x[PIN - 1] === 1 && x[PIN - 3] === 0);
  seedRng(122); let n1 = mlpNew([PIN, 4, 1]), xs = [], ys = []; trans = [[cur, cur, 1, pongPixels({ bx: 7, by: 6, px: 8 })]];
  for (let q = 0; q < 6; q++) { let s = samplePatch(trans[0]); xs.push(s[0]); ys.push(s[1]); }
  check('画素の MLP の逆伝播の勾配 = 中心差分（相対 1e-4）', mlpGradCheck(n1, xs, ys) < 1e-4);
  let a = pongPixels({ bx: 5, by: 5, px: 8 }), b = pongPixels({ bx: 6, by: 5, px: 9 }), pa = predictFrame(n1, a, a, 1), pb = predictFrame(n1, b, b, 1);
  check('同じ MLP をどの画素にも：ボールとパドルを 1 画素右にずらすと、予測も 1 画素右にずれる（はし以外）', [3, 4, 5, 6, 7].every((r) => [3, 4, 5, 6, 7, 8].every((c) => near(pb[r * PIX + c + 1], pa[r * PIX + c], 1e-12))));
  seedRng(123); net12 = mlpNew([PIN, 16, 1]); trans = []; let gg = pongNew(), p = pongPixels(gg), c = p, ac = 1;
  for (let t = 0; t < 300; t++) { if (rnd() < 0.2) ac = rndInt(3); pongStep(gg, ac); let n = pongPixels(gg); trans.push([c, p, ac, n]); p = c; c = n; }
  let fx = [], fy = []; for (let q = 0; q < 200; q++) { let s = samplePatch(trans[rndInt(trans.length)]); fx.push(s[0]); fy.push(s[1]); }
  let l0 = mlpLoss(net12, fx, fy); for (let k = 0; k < 200; k++) trainStep();
  check('200 回学ぶと、画素の予測の損失が半分より小さくなる', mlpLoss(net12, fx, fy) < 0.5 * l0);
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
// ---- 小さなニューラルネット（tanh の隠れ層、出力は線形）。勾配は手で書いた逆伝播
function mlpNew(sizes, wscale) {
  let layers = [];
  for (let k = 0; k + 1 < sizes.length; k++) {
    let nin = sizes[k], nout = sizes[k + 1], W = new Float64Array(nout * nin), sc = (wscale || 1) / Math.sqrt(nin);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    layers.push({ nin, nout, W, b: new Float64Array(nout), gW: new Float64Array(nout * nin), gb: new Float64Array(nout),
      mW: new Float64Array(nout * nin), vW: new Float64Array(nout * nin), mb: new Float64Array(nout), vb: new Float64Array(nout) });
  }
  return { layers, t: 0 };
}
function mlpForward(net, x) {           // 戻り値 acts：acts[0] = 入力、acts[k] = k 層目の出力（最後が答え）
  let acts = [x], h = x, nl = net.layers.length;
  for (let li = 0; li < nl; li++) {
    let L = net.layers[li], o = new Float64Array(L.nout);
    for (let j = 0; j < L.nin; j++) { let hj = h[j]; if (hj === 0) continue; for (let i = 0, r = j; i < L.nout; i++, r += L.nin) o[i] += L.W[r] * hj; }   // 0 の入力は飛ばす（画像は 0 が多い）
    for (let i = 0; i < L.nout; i++) { o[i] += L.b[i]; if (li < nl - 1) o[i] = Math.tanh(o[i]); }
    acts.push(o); h = o;
  }
  return acts;
}
function mlpOut(net, x) { let a = mlpForward(net, x); return a[a.length - 1]; }
function mlpBackward(net, acts, dy, noParam) {   // dy = ∂損失/∂出力。勾配 gW, gb に足し込み、∂損失/∂入力 を返す（noParam なら足し込まない）
  let g = Float64Array.from(dy);
  for (let li = net.layers.length - 1; li >= 0; li--) {
    let L = net.layers[li], inp = acts[li], gin = new Float64Array(L.nin);
    for (let i = 0; i < L.nout; i++) {
      let gi = g[i], r = i * L.nin; if (gi === 0) continue;
      if (!noParam) { L.gb[i] += gi; for (let j = 0; j < L.nin; j++) if (inp[j] !== 0) L.gW[r + j] += gi * inp[j]; }
      for (let j = 0; j < L.nin; j++) gin[j] += L.W[r + j] * gi;
    }
    if (li > 0) for (let j = 0; j < L.nin; j++) gin[j] *= 1 - inp[j] * inp[j];   // tanh の微分 = 1 − tanh²
    g = gin;
  }
  return g;
}
function mlpZero(net) { for (let L of net.layers) { L.gW.fill(0); L.gb.fill(0); } }
function adamStep(net, lr, nb) {        // Adam（勾配は nb 個の平均にする）
  net.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
  for (let L of net.layers) for (let [P, G, M, V] of [[L.W, L.gW, L.mW, L.vW], [L.b, L.gb, L.mb, L.vb]])
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
}
function mlpLoss(net, xs, ys) {         // 平均二乗誤差 ½ mean Σ (y − ŷ)²
  let s = 0; for (let k = 0; k < xs.length; k++) { let o = mlpOut(net, xs[k]); for (let i = 0; i < o.length; i++) s += 0.5 * (o[i] - ys[k][i]) ** 2; }
  return xs.length ? s / xs.length : 0;
}
function mlpTrain(net, xs, ys, idx, lr) { // ミニバッチ idx で 1 回学習
  mlpZero(net);
  for (let k of idx) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = o[i] - ys[k][i]; mlpBackward(net, a, dy); }
  adamStep(net, lr, Math.max(1, idx.length));
}
function mlpGradCheck(net, xs, ys) {    // 逆伝播の勾配 = 中心差分（相対誤差の最大）
  mlpZero(net); for (let k = 0; k < xs.length; k++) { let a = mlpForward(net, xs[k]), o = a[a.length - 1], dy = new Float64Array(o.length); for (let i = 0; i < o.length; i++) dy[i] = (o[i] - ys[k][i]) / xs.length; mlpBackward(net, a, dy); }
  let worst = 0;
  for (let L of net.layers) for (let [P, G] of [[L.W, L.gW], [L.b, L.gb]]) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 7))) {
    let fd = fdParam(P, i, () => mlpLoss(net, xs, ys));
    worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  mlpZero(net); return worst;
}
function netParams(net) { let out = []; for (let L of net.layers) out.push([L.W, L.gW], [L.b, L.gb]); return out; }   // [値, 勾配] の組
// ---- 16 × 16 の「ボールが跳ねる」動画。ボール = やわらかい丸（ガウスのふくらみ）、壁ではね返る
const PIX = 16, NPIX = PIX * PIX, BALL_R = 2.2;     // ★ 画像の大きさとボールの半径（画素）
function ballNew() { return { x: 2 + rnd() * (PIX - 4), y: 2 + rnd() * (PIX - 4), vx: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), vy: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7) }; }
function ballStep(b) {                  // 1 コマ進める（壁で鏡のようにはね返る）
  b.x += b.vx; b.y += b.vy;
  if (b.x < 1.5) { b.x = 3 - b.x; b.vx = Math.abs(b.vx); } if (b.x > PIX - 1.5) { b.x = 2 * (PIX - 1.5) - b.x; b.vx = -Math.abs(b.vx); }
  if (b.y < 1.5) { b.y = 3 - b.y; b.vy = Math.abs(b.vy); } if (b.y > PIX - 1.5) { b.y = 2 * (PIX - 1.5) - b.y; b.vy = -Math.abs(b.vy); }
}
function renderBall(px, x, y, amp) {    // px（長さ 256）にボールを足す。明るさ = exp(−d²/(2R²))
  for (let r = Math.max(0, Math.floor(y - 4)); r <= Math.min(PIX - 1, Math.ceil(y + 4)); r++)
    for (let c = Math.max(0, Math.floor(x - 4)); c <= Math.min(PIX - 1, Math.ceil(x + 4)); c++) {
      let d2 = (c + 0.5 - x) ** 2 + (r + 0.5 - y) ** 2; if (d2 < 16) px[r * PIX + c] += (amp || 1) * Math.exp(-d2 / (2 * BALL_R * BALL_R));
    }
  return px;
}
function ballPixels(b) { return renderBall(new Float64Array(NPIX), b.x, b.y, 1); }
function ballClips(nClip, len) {        // 動画の切れはし nClip 本 × len コマ（種は呼ぶ前に決める）
  let clips = [];
  for (let k = 0; k < nClip; k++) { let b = ballNew(), c = []; for (let t = 0; t < len; t++) { c.push(ballPixels(b)); ballStep(b); } clips.push(c); }
  return clips;
}
// ---- 画素の配列を拡大して描く（0〜1 → 色）。im は createImage(PIX, PIX) などで作っておく
function drawPixels(im, px, x, y, s, tint, signed) {
  im.loadPixels(); let n = im.width * im.height;
  for (let k = 0; k < n; k++) {
    let v = px[k], a = clampv(Math.abs(v), 0, 1), i = 4 * k;
    if (signed) { im.pixels[i] = v > 0 ? 40 + a * 215 : 20 + a * 60; im.pixels[i + 1] = v > 0 ? 50 + a * 70 : 50 + a * 170; im.pixels[i + 2] = v > 0 ? 60 + a * 40 : 60 + a * 190; }
    else { a = clampv(v, 0, 1); im.pixels[i] = 6 + a * (tint[0] - 6); im.pixels[i + 1] = 30 + a * (tint[1] - 30); im.pixels[i + 2] = 40 + a * (tint[2] - 40); }
    im.pixels[i + 3] = 255;
  }
  im.updatePixels(); noSmooth(); image(im, x, y, s * im.width, s * im.height); smooth();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, s * im.width, s * im.height);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
