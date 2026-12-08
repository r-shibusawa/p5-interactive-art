// ============================================
// 14 次の音を予測して作曲 ─ 自作の短いメロディ 8 曲から、「前の 2 つの音 → 次の音の確率」を小さなモデル（1 層 + ソフトマックス）で学習する。
// 作曲は 1 音ずつ：確率を「温度」τ で調整し（低いと確実な音ばかり、高いと冒険する）、上位 k 個の音の中からだけ選ぶ（上位 k 個）。
// 言葉を 1 語ずつ予測して文を作る大きな言語モデルも、選び方は同じ（温度と上位 k 個）。数え上げの n-gram はシリーズ 65 の 08
// 🔊 音が出ます。音量は小さめ（MASTER）。最初にキャンバスをクリック
// クリック 音を出す　スペース 再生／停止　↑↓ 温度 τ　← → 上位 k 個　N 新しい曲　S 画像を保存
// ============================================

const NOTE14 = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド↑'];
const FREQ14 = [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3];
const SONGS14 = [                        // ★ 自作のメロディ（0 = ド … 7 = 上のド）
  [0, 2, 4, 2, 0, 2, 4, 4, 5, 4, 2, 0], [4, 4, 5, 4, 2, 2, 0, 0, 2, 4, 2, 0], [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0],
  [2, 3, 4, 7, 6, 4, 5, 4, 2, 0], [7, 6, 5, 4, 3, 2, 1, 0, 2, 4, 0], [4, 2, 4, 5, 7, 5, 4, 2, 1, 0],
  [0, 4, 3, 2, 1, 2, 4, 0], [5, 4, 2, 4, 5, 7, 5, 4, 2, 0, 2, 0]];
const START14 = 8, NIN14 = 2 * 9 + 1, LR14 = 0.05;   // 「始め」の印、入力の数（前の 2 音の 1 つだけ 1 のベクトル + かたより）、学習率
let W14, adamM14, adamV14, at14 = 0, hist14 = [], tau14 = 1, topK14 = 8, song14 = [], seed14 = 1, playing14 = true, lastT14 = 0, pairs14 = [], prevBeat14 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  pairs14 = makePairs14(SONGS14); initModel14(141);
  newSong14();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makePairs14(songs) { let out = []; for (let s of songs) for (let i = 0; i < s.length; i++) out.push({ a: i >= 2 ? s[i - 2] : START14, b: i >= 1 ? s[i - 1] : START14, y: s[i] }); return out; }
function initModel14(seed) { rngPush(seed); W14 = new Float64Array(8 * NIN14); for (let i = 0; i < W14.length; i++) W14[i] = 0.1 * randn(); rngPop(); adamM14 = new Float64Array(W14.length); adamV14 = new Float64Array(W14.length); at14 = 0; hist14 = []; }
function feat14(a, b) { let f = new Float64Array(NIN14); f[a] = 1; f[9 + b] = 1; f[NIN14 - 1] = 1; return f; }
function logits14(W, a, b) { let f = feat14(a, b), z = []; for (let k = 0; k < 8; k++) { let s = 0; for (let i = 0; i < NIN14; i++) s += W[k * NIN14 + i] * f[i]; z.push(s); } return z; }
function softmaxT(z, tau) { let m = Math.max(...z), e = z.map((v) => Math.exp((v - m) / tau)), s = sumOf(e); return e.map((v) => v / s); }
function shapeProbs(z, tau, k) {         // 温度 τ で割ってソフトマックス → 上位 k 個だけ残して、合計 1 に
  let p = softmaxT(z, tau), order = p.map((v, i) => [v, i]).sort((u, w) => w[0] - u[0] || u[1] - w[1]), keep = new Array(8).fill(0);
  for (let j = 0; j < k; j++) keep[order[j][1]] = 1;
  let q = p.map((v, i) => v * keep[i]), s = sumOf(q); return q.map((v) => v / s);
}
function sampleFrom(p) { let u = rnd(), acc = 0; for (let i = 0; i < p.length; i++) { acc += p[i]; if (u < acc) return i; } return argMax(p); }
function lossGrad14(W, pairs, g) {       // 交差エントロピーの平均と、その勾配（g に足す）
  let L = 0;
  for (let pr of pairs) {
    let z = logits14(W, pr.a, pr.b), p = softmaxT(z, 1), f = feat14(pr.a, pr.b); L -= Math.log(p[pr.y]) / pairs.length;
    if (g) for (let k = 0; k < 8; k++) { let d = (p[k] - (k === pr.y ? 1 : 0)) / pairs.length; for (let i = 0; i < NIN14; i++) if (f[i]) g[k * NIN14 + i] += d * f[i]; }
  }
  return L;
}
function trainStep14() { let g = new Float64Array(W14.length), L = lossGrad14(W14, pairs14, g); at14++; adamUpdate(W14, g, adamM14, adamV14, LR14, at14, 1); hist14.push(L); }
function newSong14() { song14 = []; rngPush(1400 + seed14); let a = START14, b = START14; for (let i = 0; i < 32; i++) { let n = sampleFrom(shapeProbs(logits14(W14, a, b), tau14, topK14)); song14.push(n); a = b; b = n; } rngPop(); lastT14 = millis(); }

function draw() {
  wallBg();
  hudTitle('次の音を予測して作曲：温度 τ と上位 k 個で「冒険度」を変える', 'クリック 音を出す　スペース 再生／停止　↑↓ 温度 τ = ' + fmtN(tau14, 2) + '　← → 上位 k 個 = ' + topK14 + '　N 新しい曲　S 画像を保存　🔊 音量は小さめ');
  if (hist14.length < 400) for (let k = 0; k < 2; k++) trainStep14();
  if (frameCount % 90 === 0 && hist14.length < 400) newSong14();   // 学習中は、ときどき作り直す
  let beat = Math.floor((millis() - lastT14) / 260) % song14.length;
  if (playing14 && beat !== prevBeat14) { playTone(FREQ14[song14[beat]], 0.5, 0.24, 'triangle'); prevBeat14 = beat; }
  // ---- 上：ピアノロール
  let rx = 60, ry = 120, cw = 36, rh = 22;
  note('作った曲（32 音。種 ' + seed14 + '）', rx, ry - 8, INK, 14);
  for (let n = 0; n < 8; n++) { noStroke(); fill(...(n % 2 ? [238, 235, 229] : PANEL)); rect(rx, ry + (7 - n) * rh, 32 * cw, rh); note(NOTE14[n], rx - 40, ry + (7 - n) * rh + 16, DIMC, 12); }
  for (let i = 0; i < song14.length; i++) { noStroke(); fill(...(i === beat && playing14 ? ORANGE : BLUE)); rect(rx + i * cw + 2, ry + (7 - song14[i]) * rh + 2, cw - 4, rh - 4, 4); }
  // ---- 左下：次の音の確率
  let a = beat > 0 ? song14[beat - 1] : START14, b = song14[beat], z = logits14(W14, a, b), p1 = softmaxT(z, 1), pt = shapeProbs(z, tau14, topK14);
  let bx = 60, by = 340;
  note('前の 2 音「' + NOTE14[a] + ' ' + NOTE14[b] + '」のあとの、次の音の確率', bx, by, INK, 14);
  for (let k = 0; k < 8; k++) {
    let x = bx + k * 62, h1 = 200 * p1[k], h2 = 200 * pt[k];
    noStroke(); fill(...LINEC); rect(x, by + 230 - h1, 24, h1); fill(...BLUE); rect(x + 26, by + 230 - h2, 24, h2);
    note(NOTE14[k], x + 8, by + 250, INK, 12); note(fmtN(pt[k], 2), x + 22, by + 268, DIMC, 11);
  }
  legend(bx, by + 296, [[LINEC, '学習したそのままの確率（τ = 1、全部）'], [BLUE, '温度 τ と上位 k 個で調整した確率（これで選ぶ）']]);
  // ---- 右下：学習と説明
  let gx = 640, g = { x: gx + 30, y: 370, w: 520, h: 150, x0: 0, x1: 400, y0: 0, y1: 2.2 };
  plotAxes(g, '学習の回数', '損失（交差エントロピー）', [0, 200, 400], [0, 1, 2]);
  drawCurve(g, hist14, BLUE, 2);
  note('確率 = softmax(logits / τ)　→ 上位 k 個だけ残して合計 1 にする', gx, 580, INK, 14);
  note('τ を小さく：いちばん確率の高い音ばかり（τ → 0 なら毎回同じ曲）', gx, 604, DIMC, 13);
  note('τ を大きく：確率の低い音も出る（冒険するが、メロディらしさは減る）', gx, 624, DIMC, 13);
  note('k = 1：いつもいちばんの音だけ。k = 8：全部の音から選ぶ', gx, 644, DIMC, 13);
  note('学習データは自作の 8 曲（' + pairs14.length + ' 個の「前の 2 音 → 次の音」）。曲を丸ごと覚えるほど大きくはない', gx, 676, DIMC, 13);
  if (!audioCtx) note('キャンバスをクリックすると音が出ます', 60, 720, ORANGE, 14);
  drawSelfTest();
}
function mousePressed() { startAudio(); }
function keyPressed() {
  startAudio();
  if (key === ' ') playing14 = !playing14;
  if (key === UP_ARROW) { tau14 = Math.min(3, +(tau14 * 1.5).toFixed(3)); newSong14(); }
  if (key === DOWN_ARROW) { tau14 = Math.max(0.05, +(tau14 / 1.5).toFixed(3)); newSong14(); }
  if (key === RIGHT_ARROW) { topK14 = Math.min(8, topK14 + 1); newSong14(); }
  if (key === LEFT_ARROW) { topK14 = Math.max(1, topK14 - 1); newSong14(); }
  if (key === 'n' || key === 'N') { seed14++; newSong14(); }
  if (key === 's' || key === 'S') saveCanvas('ai_melody', 'png');
  return false;
}

// やってみよう
// 1. τ を 0.1 にしよう。N を押しても、曲は変わる？ なぜ？
// 2. τ を 3 にすると？ k を 2 にして τ = 3 だと？（冒険しすぎを、上位 k 個でおさえる）
// 3. ★ SONGS14 に自分のメロディを足すと、作る曲はどう変わる？
// 4. 学習データの曲と同じフレーズがそのまま出てくるのはどんなとき？（11 の「覚えすぎ」とくらべよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pr = makePairs14(SONGS14), W = new Float64Array(8 * NIN14); rngPush(9); for (let i = 0; i < W.length; i++) W[i] = 0.3 * randn(); rngPop();
  let ok = true; for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8; b++) for (let [t, k] of [[1, 8], [0.3, 3], [2, 1]]) if (!near(sumOf(shapeProbs(logits14(W, a, b), t, k)), 1, 1e-12)) ok = false;
  check('どの前の 2 音でも、次の音の確率の合計は 1（81 通り × τ と k の 3 通り）', ok);
  let z = logits14(W, 2, 4), am = argMax(z), allMax = true; rngPush(10); for (let k = 0; k < 200; k++) if (sampleFrom(shapeProbs(z, 1e-3, 8)) !== am) allMax = false; rngPop();
  check('温度 τ → 0（0.001）なら、200 回とも確率がいちばん大きい音（' + NOTE14[am] + '）を選ぶ', allMax);
  let p3 = shapeProbs(z, 1, 3), nz = p3.filter((v) => v > 0).length, p1 = shapeProbs(z, 1, 1);
  check('上位 k 個：k = 3 なら 3 音だけが 0 より大きい。k = 1 ならいちばんの音が確率 1', nz === 3 && p1[am] === 1);
  let g = new Float64Array(W.length); lossGrad14(W, pr, g); let ge = 0;
  for (let i of [0, 5, 20, 41, 77, 100, 151]) { let w0 = W[i]; W[i] = w0 + 1e-6; let lp = lossGrad14(W, pr); W[i] = w0 - 1e-6; let lm = lossGrad14(W, pr); W[i] = w0; let fd = (lp - lm) / 2e-6; if (Math.abs(fd) + Math.abs(g[i]) > 1e-9) ge = Math.max(ge, relErr(fd, g[i])); }
  check('交差エントロピーの勾配 = 差分（相対誤差 ' + ge.toExponential(1) + ' < 1e-4）', ge < 1e-4);
  initModel14(141); pairs14 = pr; for (let k = 0; k < 100; k++) trainStep14();
  check('学習すると損失が下がる（' + fmtN(hist14[0], 3) + ' → ' + fmtN(hist14[99], 3) + '、log 8 ≈ 2.08 より小さく）', hist14[99] < 0.7 * hist14[0] && hist14[99] < Math.log(8));
  rngPush(11); let s1 = []; let a = START14, b = START14; for (let i = 0; i < 16; i++) { let n = sampleFrom(shapeProbs(logits14(W14, a, b), 1e-3, 8)); s1.push(n); a = b; b = n; } rngPop();
  rngPush(12); let s2 = []; a = START14; b = START14; for (let i = 0; i < 16; i++) { let n = sampleFrom(shapeProbs(logits14(W14, a, b), 1e-3, 8)); s2.push(n); a = b; b = n; } rngPop();
  check('τ → 0 なら、乱数の種を変えても同じ曲になる', s1.join() === s2.join());
  initModel14(141);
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function playTone(freq, vol, dur, wave, delay) {   // 1 つの短い音：やわらかく立ち上がって消える
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime + (delay || 0), gn = audioCtx.createGain(), v = clampv(vol, 0.001, 1);
  gn.gain.setValueAtTime(0.0005, now); gn.gain.exponentialRampToValueAtTime(v, now + 0.02); gn.gain.exponentialRampToValueAtTime(0.0005, now + dur); gn.connect(masterOut);
  let o = audioCtx.createOscillator(); o.type = wave || 'triangle'; o.frequency.setValueAtTime(clampv(freq, 60, 4000), now);
  o.connect(gn); o.start(now); o.stop(now + dur + 0.05);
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
