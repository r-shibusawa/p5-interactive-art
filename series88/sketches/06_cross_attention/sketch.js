// ============================================
// 06 どの言葉がどこを描くか（クロスアテンション）─ 24 × 24 の色つきの絵（図形が 2 つ）を 6 × 6 の区画 16 個に分け、説明文の 5 つの単語
// 「赤い 円 青い 四角 背景」とのあいだのアテンションの重みを計算する。区画ごとに「どの単語を見るか」の重みは合計 1（ソフトマックス）。
// 区画のベクトル q = Wq·（区画の画素）、単語のベクトル k = 単語の表、重み = softmax(q·k / √8)。Wq と単語の表を、
// 「図形のある区画はその色と形の単語を、何もない区画は『背景』を見る」ように学習する。単語をクリックすると、その単語に注目している区画が光る
// 画像生成 AI では、こうして単語ごとに「どこを描くか」が決まる（重みで単語の情報 v を混ぜて、絵の各部分に足す）。アテンションの基本はシリーズ 77
// クリック 単語を選ぶ　N 新しい絵　スペース 学習を止める／再開　R 最初から　S 画像を保存
// ============================================

const SZ6 = 24, PS6 = 6, NP6 = 16, DQ6 = 8, LR6 = 3e-3;   // ★ 絵の大きさ、区画の大きさ、区画の数、ベクトルの長さ、学習率
const VOC6 = ['赤い', '青い', '緑の', '黄色い', '円', '四角', '三角', '十字', '背景'];
let wq6, tok6, opt6, steps6 = 0, hist6 = [], run6 = true, scene6 = null, sceneNo6 = 1, sel6 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  reset6(); scene6 = makeScene6(9000 + sceneNo6);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset6() {
  rngPush(61); wq6 = new Float64Array(DQ6 * (PS6 * PS6 * 3 + 1)); for (let i = 0; i < wq6.length; i++) wq6[i] = randn() * 0.1;
  tok6 = VOC6.map(() => { let v = new Float64Array(DQ6); for (let k = 0; k < DQ6; k++) v[k] = randn() * 0.5; return v; }); rngPop();
  opt6 = { m: new Float64Array(wq6.length), v: new Float64Array(wq6.length), tm: tok6.map(() => new Float64Array(DQ6)), tv: tok6.map(() => new Float64Array(DQ6)), t: 0 };
  steps6 = 0; hist6 = []; seedRng(606);
}
function makeScene6(seed) {              // 4 つの区域のうち 2 つに、色も形もちがう図形を 1 つずつ
  rngPush(seed);
  let q1 = rndInt(4), q2 = (q1 + 1 + rndInt(3)) % 4, s1 = randomSpec(4), s2 = randomSpec(4);
  while (s2.col === s1.col) s2.col = rndInt(4);
  while (s2.shape === s1.shape) s2.shape = rndInt(4);
  s1.size = 1; s2.size = 1; rngPop();
  let P = SZ6 * SZ6, img = new Float64Array(3 * P).fill(1), owner = new Int8Array(P).fill(-1);
  [[q1, s1], [q2, s2]].forEach(([q, sp], n) => {
    let c = coverOf(sp, 12), ox = (q % 2) * 12, oy = Math.floor(q / 2) * 12;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { let v = c[y * 12 + x], i = (oy + y) * SZ6 + ox + x; if (v > 0.5) owner[i] = n; for (let ch = 0; ch < 3; ch++) img[ch * P + i] = 2 * ((1 - v) + v * INK_RGB[sp.col][ch]) - 1; }
  });
  let toks = [s1.col, 4 + s1.shape, s2.col, 4 + s2.shape, 8], feats = [], target = [];
  for (let p = 0; p < NP6; p++) {
    let px = (p % 4) * PS6, py = Math.floor(p / 4) * PS6, f = new Float64Array(PS6 * PS6 * 3 + 1), cnt = [0, 0];
    for (let y = 0; y < PS6; y++) for (let x = 0; x < PS6; x++) { let i = (py + y) * SZ6 + px + x; for (let ch = 0; ch < 3; ch++) f[ch * PS6 * PS6 + y * PS6 + x] = img[ch * P + i]; if (owner[i] >= 0) cnt[owner[i]]++; }
    f[f.length - 1] = 1;                  // かたより（定数 1）
    let tg = [0, 0, 0, 0, 0], n = cnt[0] >= cnt[1] ? 0 : 1;
    if (cnt[n] >= 3) { tg[2 * n] = 0.5; tg[2 * n + 1] = 0.5; } else tg[4] = 1;   // 図形の区画 → その色と形の単語、空の区画 → 背景
    feats.push(f); target.push(tg);
  }
  return { img, toks, feats, target, specs: [s1, s2] };
}
function attnOf6(sc) {                   // 区画 16 × 単語 5 の重み（行ごとに合計 1）と、途中の q
  let D = sc.feats[0].length, qs = [], A = [];
  for (let p = 0; p < NP6; p++) {
    let q = new Float64Array(DQ6); for (let j = 0; j < DQ6; j++) { let s = 0; for (let i = 0; i < D; i++) s += wq6[j * D + i] * sc.feats[p][i]; q[j] = s; }
    let z = sc.toks.map((w) => tok6[w].reduce((s, v, k) => s + v * q[k], 0) / Math.sqrt(DQ6)), m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), se = sumOf(e);
    qs.push(q); A.push(e.map((v) => v / se));
  }
  return { A, qs };
}
function lossGrad6(sc, gq, gt) {         // 交差エントロピー −Σ 目標·log 重み。gq, gt があれば勾配を足す
  let { A, qs } = attnOf6(sc), D = sc.feats[0].length, L = 0;
  for (let p = 0; p < NP6; p++) {
    for (let w = 0; w < 5; w++) if (sc.target[p][w] > 0) L -= sc.target[p][w] * Math.log(Math.max(1e-300, A[p][w]));
    if (!gq) continue;
    let dq = new Float64Array(DQ6);
    for (let w = 0; w < 5; w++) { let ds = (A[p][w] - sc.target[p][w]) / Math.sqrt(DQ6), id = sc.toks[w]; for (let k = 0; k < DQ6; k++) { dq[k] += ds * tok6[id][k]; gt[id][k] += ds * qs[p][k]; } }
    for (let j = 0; j < DQ6; j++) for (let i = 0; i < D; i++) gq[j * D + i] += dq[j] * sc.feats[p][i];
  }
  return L / NP6;
}
function trainStep6() {
  let gq = new Float64Array(wq6.length), gt = tok6.map(() => new Float64Array(DQ6)), L = 0;
  for (let b = 0; b < 4; b++) L += lossGrad6(makeScene6(1e6 + steps6 * 4 + b), gq, gt) / 4;
  opt6.t++; adamUpdate(wq6, gq, opt6.m, opt6.v, LR6, opt6.t, 1 / (4 * NP6));
  for (let w = 0; w < VOC6.length; w++) adamUpdate(tok6[w], gt[w], opt6.tm[w], opt6.tv[w], LR6, opt6.t, 1 / (4 * NP6));
  steps6++; return L;
}

function draw() {
  wallBg();
  hudTitle('どの言葉がどこを描くか：区画と単語のあいだのアテンションの重み', 'クリック 単語を選ぶ　N 新しい絵　スペース 学習を止める／再開　R 最初から　S 画像を保存');
  if (run6) for (let k = 0; k < 4; k++) hist6.push(trainStep6());
  let { A } = attnOf6(scene6), cs = 16, ox = 40, oy = 150;
  // ---- 左：絵と、選んだ単語への重み
  note('絵（24 × 24）と、「' + VOC6[scene6.toks[sel6]] + '」への重み（オレンジが濃いほど注目）', ox, oy - 14, INK, 14);
  push(); drawPix(scene6.img, ox, oy, SZ6 * cs, SZ6, true); pop();
  for (let p = 0; p < NP6; p++) {
    let px = ox + (p % 4) * PS6 * cs, py = oy + Math.floor(p / 4) * PS6 * cs, a = A[p][sel6];
    noStroke(); fill(...ORANGE, 230 * a); rect(px, py, PS6 * cs, PS6 * cs);
    stroke(...LINEC); strokeWeight(1); noFill(); rect(px, py, PS6 * cs, PS6 * cs);
    noStroke(); fill(...INK); textSize(12); textAlign(LEFT, TOP); text(fmtN(a, 2), px + 4, py + 4);
  }
  // 単語のボタン
  for (let w = 0; w < 5; w++) {
    let x = ox + w * 78, y = oy + SZ6 * cs + 18, on = sel6 === w;
    stroke(...(on ? ORANGE : LINEC)); strokeWeight(on ? 2 : 1); fill(...(on ? ORANGE : PANEL)); rect(x, y, 70, 32, 16);
    noStroke(); fill(...(on ? PANEL : INK)); textSize(15); textAlign(CENTER, CENTER); text(VOC6[scene6.toks[w]], x + 35, y + 16);
  }
  note('説明文：「' + scene6.toks.slice(0, 4).map((w) => VOC6[w]).join(' ') + '」+ 背景', ox, oy + SZ6 * cs + 72, DIMC, 13);
  // ---- 右：重みの表
  let tx = 520, ty = 150, cw = 64, rh = 23;
  note('重みの表（行 = 区画 16 個、列 = 単語 5 つ。各行の合計 = 1）', tx, ty - 14, INK, 14);
  for (let w = 0; w < 5; w++) { noStroke(); fill(...(w === sel6 ? ORANGE : INK)); textSize(13); textAlign(CENTER, BASELINE); text(VOC6[scene6.toks[w]], tx + 50 + w * cw + cw / 2, ty + 12); }
  for (let p = 0; p < NP6; p++) {
    let y = ty + 20 + p * rh, rs = sumOf(A[p]);
    note('区画 ' + (p + 1), tx, y + 16, DIMC, 12);
    for (let w = 0; w < 5; w++) {
      let a = A[p][w], tg = scene6.target[p][w] > 0; noStroke(); fill(...ORANGE, 30 + 225 * a); rect(tx + 50 + w * cw, y, cw - 3, rh - 3);
      if (tg) { noFill(); stroke(...BLUE); strokeWeight(2); rect(tx + 50 + w * cw, y, cw - 3, rh - 3); }
      noStroke(); fill(...INK); textSize(11); textAlign(CENTER, CENTER); text(fmtN(a, 2), tx + 50 + w * cw + cw / 2, y + rh / 2 - 1);
    }
    note('= ' + fmtN(rs, 3), tx + 50 + 5 * cw + 6, y + 16, DIMC, 12);
  }
  note('青い枠 = 学習の目標（図形の区画はその色と形、空の区画は背景）', tx, ty + 20 + NP6 * rh + 18, DIMC, 13);
  // 学習
  let bx = 975;
  note('重み = softmax(q·k / √8)', bx, 170, INK, 15);
  note('q = Wq ×（区画の 108 個の画素）', bx, 196, DIMC, 13);
  note('k = 単語の表（単語ごとに 8 個の数）', bx, 216, DIMC, 13);
  note('学習 ' + steps6 + ' 回' + (run6 ? '' : '（止めています）'), bx, 260, INK, 14);
  note('損失 ' + fmtN(meanOf(hist6.slice(-30)), 3), bx, 282, INK, 14);
  progressBar(bx, 296, 260, steps6 / 3000);
  note('目安 3000 回', bx, 324, DIMC, 12);
  note('本物では、重みで単語の情報 v を', bx, 380, DIMC, 13);
  note('混ぜて、絵の各部分の計算に足す。', bx, 400, DIMC, 13);
  note('どの単語がどこを描くかは、', bx, 420, DIMC, 13);
  note('この重みで決まる', bx, 440, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  for (let w = 0; w < 5; w++) { let x = 40 + w * 78, y = 150 + SZ6 * 16 + 18; if (mouseX >= x && mouseX <= x + 70 && mouseY >= y && mouseY <= y + 32) sel6 = w; }
}
function keyPressed() {
  if (key === 'n' || key === 'N') { sceneNo6++; scene6 = makeScene6(9000 + sceneNo6); }
  if (key === ' ') run6 = !run6;
  if (key === 'r' || key === 'R') reset6();
  if (key === 's' || key === 'S') saveCanvas('cross_attention', 'png');
  return false;
}

// やってみよう
// 1. 色の単語と形の単語、どちらのほうがはっきり図形の区画に注目する？ なぜだろう？
// 2. 図形のふちの区画（少しだけ図形がかかる）は、どの単語を見ている？
// 3. ★ DQ6 を 2 にすると、学習はうまくいく？
// 4. 学習していない最初の状態（R）では、重みの表はどう見える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  reset6();
  let sc = makeScene6(77), sc2 = makeScene6(77), { A } = attnOf6(sc), worst = 0;
  for (let p = 0; p < NP6; p++) worst = Math.max(worst, Math.abs(sumOf(A[p]) - 1));
  check('重みの各行（区画 ' + A.length + ' 個）の合計は 1（ずれ ' + worst.toExponential(1) + '）', A.length === NP6 && A.every((r) => r.length === 5 && r.every((v) => v > 0)) && worst < 1e-12);
  check('同じ種なら同じ絵（整数のハッシュ）', intHash([sc.img]) === intHash([sc2.img]) && sc.target.some((t) => t[4] === 1) && sc.target.some((t) => t[4] === 0));
  let gq = new Float64Array(wq6.length), gt = tok6.map(() => new Float64Array(DQ6)); lossGrad6(sc, gq, gt);
  let ge = 0;
  for (let k of [3, 50, 222, 700]) { let w0 = wq6[k]; wq6[k] = w0 + 1e-6; let lp = lossGrad6(sc); wq6[k] = w0 - 1e-6; let lm = lossGrad6(sc); wq6[k] = w0; ge = Math.max(ge, relErr((lp - lm) / 2e-6 * NP6, gq[k])); }
  for (let [w, k] of [[sc.toks[0], 1], [sc.toks[1], 5], [8, 2]]) { let w0 = tok6[w][k]; tok6[w][k] = w0 + 1e-6; let lp = lossGrad6(sc); tok6[w][k] = w0 - 1e-6; let lm = lossGrad6(sc); tok6[w][k] = w0; ge = Math.max(ge, relErr((lp - lm) / 2e-6 * NP6, gt[w][k])); }
  check('Wq と単語の表の勾配 = 差分（相対誤差 ' + ge.toExponential(1) + ' < 1e-4）', ge < 1e-4);
  let mass = (n) => { let s = 0, c = 0; for (let k = 0; k < 20; k++) { let z = makeScene6(5e5 + k), a = attnOf6(z).A; for (let p = 0; p < NP6; p++) for (let w = 0; w < 5; w++) if (z.target[p][w] > 0) { s += a[p][w]; c++; } } return s / c; };
  let m0 = mass(); for (let k = 0; k < 300; k++) trainStep6(); let m1 = mass();
  check('300 回学習すると、目標の単語への重みの平均が上がる（' + fmtN(m0, 2) + ' → ' + fmtN(m1, 2) + '、0.35 以上）', m1 > m0 + 0.1 && m1 > 0.35);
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
