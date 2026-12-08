// ============================================
// 04 画像と言葉を結ぶ（対照学習）─ 画像（10 × 10 の色つき図形）と説明文（「赤い 大きい 円」）を、それぞれ 16 個の数のベクトルにする。
// 画像の側も言葉の側も、ただの 1 次元の掛け算（線形の変換）+ 長さを 1 にそろえるだけ。
// 16 組ずつ並べて、正しい組（表の対角線）の類似度が高く、ちがう組が低くなるように学習する（InfoNCE の損失、勾配は手書き）。
// 本物の CLIP（2021）のしくみをうんと小さくしたおもちゃ版。言葉から画像を探す検索も作れる
// 言葉と画像と行動を結ぶ大きな話はシリーズ 77。ここでは、いちばん小さな形で手を動かす
// クリック 単語を選んで検索　N 表の組を入れかえる　スペース 学習を止める／再開　R 最初から　S 画像を保存
// ============================================

const RES4 = 10, DIM4 = 16, TAU4 = 0.1, LR4 = 3e-3, BATCH4 = 16;   // ★ 画像の大きさ、ベクトルの長さ、温度 τ、学習率、1 回の組の数
const WORD4 = ['赤い', '青い', '緑の', '黄色い', '小さい', '大きい', '円', '四角', '三角', '十字'];
let pool4, bows4, encI4, encT4, steps4 = 0, hist4 = [], run4 = true, show4 = [], query4 = [1, 1, 2], gal4 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  pool4 = makeShapeSet(800, 4, { res: RES4, rgb: true, nShape: 4 });
  bows4 = pool4.specs.map(bowOf4);
  reset4(); pickShow4(1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function bowOf4(s) { let v = new Float64Array(10); v[s.col] = 1; v[4 + s.size] = 1; v[6 + s.shape] = 1; return v; }   // 単語があれば 1（単語の袋）
function capOf4(s) { return WORD4[s.col] + ' ' + WORD4[4 + s.size] + ' ' + WORD4[6 + s.shape]; }
function linNew4(nIn, seed) { rngPush(seed); let W = new Float64Array(DIM4 * nIn); for (let i = 0; i < W.length; i++) W[i] = randn() * Math.sqrt(1 / nIn); rngPop(); return { W, nIn, g: new Float64Array(W.length), m: new Float64Array(W.length), v: new Float64Array(W.length), t: 0 }; }
function reset4() { encI4 = linNew4(3 * RES4 * RES4, 41); encT4 = linNew4(10, 42); steps4 = 0; hist4 = []; seedRng(404); }
function encode4(E, x) {                  // ベクトル a = W x、長さを 1 にした u = a / |a|
  let a = new Float64Array(DIM4);
  for (let j = 0; j < DIM4; j++) { let s = 0, r = j * E.nIn; for (let i = 0; i < E.nIn; i++) s += E.W[r + i] * x[i]; a[j] = s; }
  let n = Math.sqrt(a.reduce((p, q) => p + q * q, 0)) || 1e-12; return { a, n, u: a.map((v) => v / n) };
}
function simMatrix4(us, vs) { return us.map((u) => vs.map((v) => u.u.reduce((s, q, k) => s + q * v.u[k], 0))); }   // 類似度（cos）
function infoNCE4(xs, bs, E1, E2, accumulate) {   // 両方向の InfoNCE。accumulate なら勾配を E1.g, E2.g に足す
  let B = xs.length, us = xs.map((x) => encode4(E1, x)), vs = bs.map((b) => encode4(E2, b)), S = simMatrix4(us, vs), L = 0;
  let G = S.map((r) => r.map(() => 0));
  for (let dir = 0; dir < 2; dir++) for (let i = 0; i < B; i++) {   // dir 0：画像 → 言葉（行）、dir 1：言葉 → 画像（列）
    let z = []; for (let j = 0; j < B; j++) z.push((dir ? S[j][i] : S[i][j]) / TAU4);
    let m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), se = sumOf(e);
    L += (-(z[i] - m) + Math.log(se)) / (2 * B);
    for (let j = 0; j < B; j++) { let g = (e[j] / se - (i === j ? 1 : 0)) / (2 * B) / TAU4; if (dir) G[j][i] += g; else G[i][j] += g; }
  }
  if (accumulate) {
    let gu = us.map(() => new Float64Array(DIM4)), gv = vs.map(() => new Float64Array(DIM4));
    for (let i = 0; i < B; i++) for (let j = 0; j < B; j++) for (let k = 0; k < DIM4; k++) { gu[i][k] += G[i][j] * vs[j].u[k]; gv[j][k] += G[i][j] * us[i].u[k]; }
    backNorm4(E1, us, gu, xs); backNorm4(E2, vs, gv, bs);
  }
  return { L, S };
}
function backNorm4(E, es, gs, xs) {       // u = a/|a| の逆伝播：da = (gu − u (u·gu)) / |a|、そして dW += da xᵀ
  for (let n = 0; n < es.length; n++) {
    let u = es[n].u, g = gs[n], ug = 0; for (let k = 0; k < DIM4; k++) ug += u[k] * g[k];
    for (let j = 0; j < DIM4; j++) { let da = (g[j] - u[j] * ug) / es[n].n, r = j * E.nIn; if (da !== 0) for (let i = 0; i < E.nIn; i++) E.g[r + i] += da * xs[n][i]; }
  }
}
function batch4(B) {                      // 説明文が重ならない B 組をランダムに
  let idx = [], seen = {};
  for (let k = 0; idx.length < B && k < 500; k++) { let i = rndInt(pool4.xs.length), c = capOf4(pool4.specs[i]); if (!seen[c]) { seen[c] = 1; idx.push(i); } }
  return idx;
}
function trainStep4() {
  let idx = batch4(BATCH4), r = infoNCE4(idx.map((i) => pool4.xs[i]), idx.map((i) => bows4[i]), encI4, encT4, true);
  for (let E of [encI4, encT4]) { E.t++; adamUpdate(E.W, E.g, E.m, E.v, LR4, E.t, 1); E.g.fill(0); }
  steps4++; return r.L;
}
function pickShow4(s) { rngPush(4000 + s); show4 = batch4(8); rngPop(); }
function diagGap4(S) { let d = 0, o = 0, n = S.length; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i === j) d += S[i][j] / n; else o += S[i][j] / (n * n - n); return [d, o]; }

function draw() {
  wallBg();
  hudTitle('画像と言葉を結ぶ：正しい組だけ近くなるように学習する（CLIP のしくみを小さくしたもの）', 'クリック 単語を選んで検索　N 表の組を入れかえる　スペース 学習を止める／再開　R 最初から　S 画像を保存');
  if (run4 && frameCount % 2 === 0) hist4.push(trainStep4());   // ★ 2 フレームに 1 回だけ学習（ゆっくり見るため）
  // ---- 左：類似度の表（8 組）
  let xs = show4.map((i) => pool4.xs[i]), bs = show4.map((i) => bows4[i]), S = infoNCE4(xs, bs, encI4, encT4, false).S, cs = 46, x0 = 200, y0 = 222;
  note('類似度の表（行 = 画像、列 = 説明文。対角線が正しい組）', 30, 116, INK, 14);
  for (let j = 0; j < 8; j++) { push(); translate(x0 + j * cs + cs / 2 + 4, y0 - 8); rotate(-Math.PI / 3); noStroke(); fill(...INK); textSize(11); textAlign(LEFT, CENTER); text(capOf4(pool4.specs[show4[j]]), 0, 0); pop(); }
  for (let i = 0; i < 8; i++) {
    drawPix(xs[i], 30, y0 + 40 + i * cs, cs - 6, RES4, true);
    for (let j = 0; j < 8; j++) {
      let v = S[i][j], t = clampv((v + 1) / 2, 0, 1); noStroke();
      fill(PAPER[0] + (BLUE[0] - PAPER[0]) * t, PAPER[1] + (BLUE[1] - PAPER[1]) * t, PAPER[2] + (BLUE[2] - PAPER[2]) * t); rect(x0 + j * cs, y0 + 40 + i * cs, cs - 3, cs - 3);
      if (i === j) { noFill(); stroke(...ORANGE); strokeWeight(2); rect(x0 + j * cs, y0 + 40 + i * cs, cs - 3, cs - 3); }
      noStroke(); fill(...(t > 0.6 ? PANEL : INK)); textSize(11); textAlign(CENTER, CENTER); text(fmtN(v, 2), x0 + j * cs + cs / 2 - 1, y0 + 40 + i * cs + cs / 2 - 1);
    }
  }
  let [dg, od] = diagGap4(S);
  note('対角線の平均 ' + fmtN(dg, 3) + '　それ以外の平均 ' + fmtN(od, 3), 30, y0 + 40 + 8 * cs + 22, INK, 14);
  note('学習 ' + steps4 + ' 回' + (run4 ? '' : '（止めています）') + '　損失 ' + fmtN(hist4.length ? hist4[hist4.length - 1] : NaN, 3), 30, y0 + 40 + 8 * cs + 44, DIMC, 13);
  // ---- 右上：言葉で検索
  let rx = 660;
  note('言葉で画像を探す（800 枚から、類似度の高い順に 6 枚）', rx, 116, INK, 14);
  for (let g = 0; g < 3; g++) for (let k = 0; k < (g === 1 ? 2 : 4); k++) {
    let x = rx + k * 92, y = 128 + g * 40, on = query4[g] === k;
    stroke(...(on ? BLUE : LINEC)); strokeWeight(1); fill(...(on ? BLUE : PANEL)); rect(x, y, 84, 30, 15);
    noStroke(); fill(...(on ? PANEL : INK)); textSize(14); textAlign(CENTER, CENTER); text(WORD4[[0, 4, 6][g] + k], x + 42, y + 15);
  }
  let qb = new Float64Array(10); qb[query4[0]] = 1; qb[4 + query4[1]] = 1; qb[6 + query4[2]] = 1;
  if (frameCount % 15 === 1 || gal4.length !== pool4.xs.length) gal4 = pool4.xs.map((x) => encode4(encI4, x).u);   // 800 枚のベクトル（ときどき計算し直す）
  let qv = encode4(encT4, qb), sc = gal4.map((u, i) => [u.reduce((s, q, k) => s + q * qv.u[k], 0), i]).sort((p, q) => q[0] - p[0]);
  let hits = 0;
  for (let k = 0; k < 6; k++) {
    let [v, i] = sc[k], sp = pool4.specs[i], ok = sp.col === query4[0] && sp.size === query4[1] && sp.shape === query4[2]; if (ok) hits++;
    drawPix(pool4.xs[i], rx + k * 92, 260, 80, RES4, true);
    note(fmtN(v, 2) + (ok ? '　✓' : ''), rx + k * 92, 360, ok ? OKC : DIMC, 13);
  }
  note('3 つの単語が全部合っている画像：上位 6 枚のうち ' + hits + ' 枚', rx, 386, INK, 14);
  // ---- 右下：学習のグラフ
  let g = { x: rx + 40, y: 440, w: 500, h: 180, x0: 0, x1: Math.max(100, hist4.length), y0: 0, y1: Math.log(BATCH4) + 0.2 };
  plotAxes(g, '学習の回数', '損失（でたらめなら log 16 ≈ 2.77）', [0, g.x1], [0, 1, 2, 2.77]);
  drawCurve(g, hist4, BLUE, 2);
  stroke(...ORANGE); strokeWeight(1); line(g.x, gY(g, Math.log(BATCH4)), g.x + g.w, gY(g, Math.log(BATCH4)));
  note('画像 → ベクトル：u = Wᵢ x / |Wᵢ x|　言葉 → ベクトル：v = Wₜ b / |Wₜ b|　類似度 = u·v（−1〜1）', rx, 690, INK, 13);
  note('損失：各行・各列で「正しい組を選ぶ」ソフトマックスの交差エントロピー（類似度 / τ、τ = ' + TAU4 + '）', rx, 712, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let g = 0; g < 3; g++) for (let k = 0; k < (g === 1 ? 2 : 4); k++) { let x = 660 + k * 92, y = 128 + g * 40; if (mouseX >= x && mouseX <= x + 84 && mouseY >= y && mouseY <= y + 30) query4[g] = k; }
}
function keyPressed() {
  if (key === 'n' || key === 'N') pickShow4(frameCount);
  if (key === ' ') run4 = !run4;
  if (key === 'r' || key === 'R') reset4();
  if (key === 's' || key === 'S') saveCanvas('contrastive_matching', 'png');
  return false;
}

// やってみよう
// 1. 学習の前と後で、類似度の表の対角線はどう変わる？
// 2. 「黄色い 小さい 十字」で検索しよう。上位に来る画像で、合っていない単語はどれ？
// 3. ★ TAU4 を 1 にすると？（類似度の差が小さく見積もられ、学習がゆっくりになる）
// 4. ★ DIM4 を 2 にすると、32 通りの説明文を区別できる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pool = makeShapeSet(300, 44, { res: RES4, rgb: true, nShape: 4 }), E1 = linNew4(3 * RES4 * RES4, 1), E2 = linNew4(10, 2);
  let xs = pool.xs.slice(0, 6), bs = pool.specs.slice(0, 6).map(bowOf4);
  infoNCE4(xs, bs, E1, E2, true);
  let worst = 0;
  for (let [E, k] of [[E1, 5], [E1, 777], [E1, 2400], [E2, 3], [E2, 77], [E2, 150]]) {
    let w0 = E.W[k], h = 1e-6; E.W[k] = w0 + h; let lp = infoNCE4(xs, bs, E1, E2, false).L; E.W[k] = w0 - h; let lm = infoNCE4(xs, bs, E1, E2, false).L; E.W[k] = w0;
    worst = Math.max(worst, relErr((lp - lm) / (2 * h), E.g[k]));
  }
  check('対照学習の損失の勾配（長さをそろえる部分もふくむ）= 差分（相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', worst < 1e-4);
  let S0 = simMatrix4(xs.map((x) => encode4(E1, x)), bs.map((b) => encode4(E2, b)));
  check('類似度は −1〜1（長さ 1 のベクトルの内積）', S0.every((r) => r.every((v) => v >= -1 - 1e-12 && v <= 1 + 1e-12)));
  // 学習すると対角線が上がる（別の重みで 150 回）
  let keep = [pool4, encI4, encT4]; pool4 = pool; encI4 = linNew4(3 * RES4 * RES4, 7); encT4 = linNew4(10, 8);
  rngPush(45); let tb = batch4(8), Sb = simMatrix4(tb.map((i) => pool.xs[i]).map((x) => encode4(encI4, x)), tb.map((i) => bowOf4(pool.specs[i])).map((b) => encode4(encT4, b)));
  let bows = pool.specs.map(bowOf4); bows4 = bows;
  let before = diagGap4(Sb); for (let k = 0; k < 150; k++) trainStep4();
  let Sa = simMatrix4(tb.map((i) => pool.xs[i]).map((x) => encode4(encI4, x)), tb.map((i) => bows[i]).map((b) => encode4(encT4, b))), after = diagGap4(Sa);
  rngPop();
  check('150 回学習すると、対角線（正しい組）の類似度の平均が上がり、それ以外との差が 0.3 以上ひらく（' + fmtN(before[0] - before[1], 2) + ' → ' + fmtN(after[0] - after[1], 2) + '）', after[0] > before[0] && after[0] - after[1] > 0.3 && after[0] - after[1] > before[0] - before[1]);
  [pool4, encI4, encT4] = keep; bows4 = null;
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
