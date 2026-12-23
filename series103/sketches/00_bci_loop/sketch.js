// ============================================
// 00 BCI の全体像 ─ 意図 → 脳の信号 → 計測 → 特徴 → 復号 → 機器 → 見て直す。この輪がブレイン・コンピュータ・インタフェース（BCI）
// N 個の選択肢から 1 つを選ぶ模型：ねらった選択肢の「特徴」だけが少し大きくなり、ノイズの中からいちばん大きいものを選ぶ。
// 長くはかるほど当たるが、1 回に時間がかかる。N・正答率 P・時間から、情報転送率（ビット/分、ウォルポーの式）を計算する
// ↑↓ 選択肢の数 N　← → 1 回にはかる時間 T　Z X 信号のはっきりさ　スペース 止める　R 最初から　S 画像を保存
// ============================================

const N_LIST0 = [2, 4, 8, 16, 36];       // ★ 選択肢の数の候補
const GAP0 = 1;                          // ★ 1 回ごとの切りかえの時間 [秒]（結果を見て、次のねらいを決める）
const D_START0 = 1.2;                    // ★ 信号のはっきりさ d1：1 秒はかったときの、特徴の差 ÷ ノイズの標準偏差
const NODES0 = ['意図', '脳の信号', '計測', '特徴', '復号', '機器', '見て直す'];
let last0 = null, nIdx0 = 1, secT0 = 2, d10 = D_START0, clock0 = 0, running0 = true, trial0 = null, nOk0 = 0, nAll0 = 0, curve0 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { nIdx0 = 1; secT0 = 2; d10 = D_START0; running0 = true; restart0(); }
function restart0() { seedRng(1030); nOk0 = nAll0 = 0; last0 = null; clock0 = 0; trial0 = makeTrial0(N_LIST0[nIdx0], sepAt0(d10, secT0)); curve0 = speedCurve0(N_LIST0[nIdx0], d10); }
// ---- 模型：T 秒はかると、ノイズは平均で 1/√T に減る → 差 ÷ ノイズ d は √T に比例する
function sepAt0(d1, sec) { return d1 * Math.sqrt(sec); }
function makeTrial0(n, d) {              // 1 回の選択：n 個の特徴（標準正規のノイズ）+ ねらった 1 つに d を足す → いちばん大きいものを選ぶ
  let want = rndInt(n), feat = []; for (let i = 0; i < n; i++) feat.push(randn() + (i === want ? d : 0));
  return { want, feat, got: argMax(feat) };
}
function probCorrect0(n, d) {            // 当たる確率 P = ∫ φ(x − d)·Φ(x)^(n−1) dx（ねらいの特徴が、ほかの n − 1 個ぜんぶより大きい確率）を台形則で
  let h = 0.02, cdf = 0, p = 0, prev = 0, c = 1 / Math.sqrt(2 * Math.PI);
  for (let x = -8; x <= 8 + d; x += h) { let hf = (h / 2) * c * Math.exp(-0.5 * x * x); cdf += hf; let v = c * Math.exp(-0.5 * (x - d) * (x - d)) * Math.pow(Math.min(1, cdf), n - 1); cdf += hf; p += (h * (v + prev)) / 2; prev = v; }
  return clampv(p, 0, 1);
}
function speedCurve0(n, d1) {            // 時間 T を変えたときの、正答率とビット/分
  let o = []; for (let k = 1; k <= 60; k++) { let sec = k * 0.2, p = probCorrect0(n, sepAt0(d1, sec)); o.push({ sec, p, rpm: itrPerMin(n, p, sec + GAP0) }); }
  return o;
}
function bestOf0(cv) { let b = 0; for (let i = 1; i < cv.length; i++) if (cv[i].rpm > cv[b].rpm) b = i; return cv[b]; }

function nodePos0(i) { return i < 4 ? [50 + i * 300, 110] : [50 + (6 - i) * 300 + 300, 260]; }   // 上の段 4 つ → 下の段を右から左へ 3 つ
function draw() {
  dawnBg();
  let n = N_LIST0[nIdx0], d = sepAt0(d10, secT0), p = probCorrect0(n, d), per = secT0 + GAP0;
  hudTitle('BCI の全体像：意図を読み、機器を動かし、見て直す輪', '↑↓ 選択肢の数 N（' + n + '）　← → はかる時間 T（' + fmtN(secT0, 1) + ' 秒）　Z X 信号のはっきりさ（' + fmtN(d10, 1) + '）　スペース 止める　R 最初から　S 画像を保存');
  if (running0) {
    clock0 += Math.min(deltaTime, 100) / 1000;
    if (clock0 >= per) { clock0 = 0; nAll0++; if (trial0.got === trial0.want) nOk0++; last0 = trial0; trial0 = makeTrial0(n, d); }
  }
  // ---- 輪の図。計測の箱で T 秒待ち、残りの 1 秒でほかの箱を回る
  let u = clock0 < 0.2 ? clock0 / 0.1 : clock0 < 0.2 + secT0 ? 2 : 3 + ((clock0 - 0.2 - secT0) / 0.8) * 4, now = clampv(Math.floor(u), 0, 6), ok = trial0.got === trial0.want;
  let info = ['選択肢 ' + (trial0.want + 1) + ' をねらう', '意図に合う小さな変化', fmtN(clampv(clock0 - 0.2, 0, secT0), 1) + ' / ' + fmtN(secT0, 1) + ' 秒 はかる', now >= 3 ? n + ' 個の点数を計算' : '…', now >= 4 ? 'いちばん大きい → ' + (trial0.got + 1) : '…', now >= 5 ? (trial0.got + 1) + ' を実行' : '…', now >= 6 ? (ok ? 'ねらいどおり' : 'ちがう → もう一度') : '…'];
  for (let i = 0; i < 7; i++) {
    let [x, y] = nodePos0(i), [x2, y2] = nodePos0((i + 1) % 7);
    stroke(...(i === now ? MAGE : DIMC)); strokeWeight(2);
    if (i < 3) arrowLine(x + 232, y + 45, x2 - 4, y2 + 45, 11); else if (i === 3) arrowLine(x + 115, y + 92, x2 + 115, y2 - 4, 11); else if (i < 6) arrowLine(x - 4, y + 45, x2 + 232, y2 + 45, 11);
    else { line(x - 4, y + 45, 165, y + 45); arrowLine(165, y + 45, 165, 110 + 94, 11); }
    stroke(...(i === now ? MAGE : LINEC)); strokeWeight(i === now ? 3 : 1); fill(...PANEL); rect(x, y, 228, 90, 10);
    noStroke(); fill(...(i === now ? MAGE : INK)); textSize(19); textAlign(CENTER, CENTER); text(NODES0[i], x + 114, y + 28); fill(...DIMC); textSize(13); text(info[i], x + 114, y + 62);
  }
  textAlign(LEFT, BASELINE);
  // ---- 左下：いまの特徴の棒
  note('いまの特徴（マゼンタ＝ねらい。うすい棒は前の回）', 50, 400, INK, 14);
  let bw = Math.min(40, 340 / n), base = 560; stroke(...LINEC); strokeWeight(1); line(50, base, 400, base);
  for (let i = 0; i < n; i++) { let sh = now >= 3 || !last0 ? trial0 : last0, v = now >= 3 || last0 ? sh.feat[i] : 0; noStroke(); fill(...(i === sh.want ? MAGE : DIMC), now >= 3 ? 255 : 90); let hh = clampv(v * 20, -60, 130); rect(54 + i * bw, hh > 0 ? base - hh : base, bw * 0.75, Math.abs(hh)); }
  if (now >= 4) note('▲ 選んだ', 54 + trial0.got * bw - 4, 634, ok ? OKC : BADC, 13);
  note('正答率 P（計算）', 50, 672, INK, 15); note(fmtN(100 * p, 1) + ' %　（でたらめなら ' + fmtN(100 / n, 1) + ' %）', 190, 672, INK, 15);
  note('ここまでの成績', 50, 696, DIMC, 14); note(nOk0 + ' / ' + nAll0 + (nAll0 ? '（' + fmtN((100 * nOk0) / nAll0, 0) + ' %）' : ''), 190, 696, DIMC, 14);
  note('1 回の情報 B', 50, 720, INK, 15); note(fmtN(itrBits(n, p), 2) + ' ビット（最大 log2 N = ' + fmtN(Math.log2(n), 2) + '）', 190, 720, INK, 15);
  note('情報転送率', 50, 746, MINT, 17); note(fmtN(itrPerMin(n, p, per), 1) + ' ビット/分（1 回 ' + fmtN(per, 1) + ' 秒）', 190, 746, MINT, 17);
  // ---- 中：正答率 → 1 回の情報
  let g = { x: 520, y: 420, w: 280, h: 230, x0: 0, x1: 1, y0: 0, y1: 5.5 };
  plotAxes(g, '正答率 P', '1 回の選択の情報 [ビット]', [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3, 4, 5]);
  for (let m of N_LIST0) { let a = []; for (let k = 0; k <= 100; k++) a.push(itrBits(m, k / 100)); drawCurve(g, a, m === n ? MINT : LINEC, m === n ? 3 : 1.5, a.map((q, k) => k / 100)); note('N=' + m, g.x + g.w + 5, gY(g, Math.log2(m)) + 4, m === n ? MINT : DIMC, 12); }
  noStroke(); fill(...MAGE); circle(gX(g, p), gY(g, itrBits(n, p)), 11);
  // ---- 右：時間 → ビット/分
  let bs = bestOf0(curve0), top = Math.max(1, bs.rpm * 1.2), g2 = { x: 920, y: 420, w: Math.max(200, width - 970), h: 230, x0: 0, x1: 12, y0: 0, y1: top };
  plotAxes(g2, 'はかる時間 T [秒]', '情報転送率 [ビット/分]', [0, 3, 6, 9, 12], [0, +(top / 2).toPrecision(2)]);
  drawCurve(g2, curve0.map((c) => c.rpm), MINT, 2.5, curve0.map((c) => c.sec));
  drawCurve(g2, curve0.map((c) => c.p * top), SKYC, 1.5, curve0.map((c) => c.sec));
  noStroke(); fill(...MAGE); circle(gX(g2, secT0), gY(g2, itrPerMin(n, p, per)), 11); stroke(...AMBR); strokeWeight(1); line(gX(g2, bs.sec), g2.y, gX(g2, bs.sec), g2.y + g2.h);
  note('いちばん速い T ≒ ' + fmtN(bs.sec, 1) + ' 秒', gX(g2, bs.sec) + 6, g2.y + g2.h - 12, AMBR, 13);
  note('青：正答率（上端 = 100 %）。長くはかると正答率は上がるが、情報転送率には山がある', 520, 716, DIMC, 13);
  note('合成した信号の模型です。式は「まちがいは残りの選択肢に均等」という仮定つき', 520, 738, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { nIdx0 = Math.min(N_LIST0.length - 1, nIdx0 + 1); restart0(); }
  if (key === DOWN_ARROW) { nIdx0 = Math.max(0, nIdx0 - 1); restart0(); }
  if (key === RIGHT_ARROW) { secT0 = Math.min(12, +(secT0 + 0.5).toFixed(1)); restart0(); }
  if (key === LEFT_ARROW) { secT0 = Math.max(0.5, +(secT0 - 0.5).toFixed(1)); restart0(); }
  if (key === 'x' || key === 'X') { d10 = Math.min(3, +(d10 + 0.2).toFixed(1)); restart0(); }
  if (key === 'z' || key === 'Z') { d10 = Math.max(0, +(d10 - 0.2).toFixed(1)); restart0(); }
  if (key === ' ') running0 = !running0;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('bci_loop', 'png');
  return false;
}

// やってみよう
// 1. ← → で時間 T を変えよう。正答率がいちばん高い T と、情報転送率がいちばん高い T は同じ？
// 2. ↑ で選択肢を 36 に増やすと、正答率と情報転送率はどう動く？
// 3. Z で信号を弱くしていくと、いちばん速い T は長くなる？ 短くなる？
// 4. ★ GAP0（切りかえの時間）を 0 にすると、右のグラフの山はどこへ動く？ 3 にすると？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  check('情報転送率の式：P = 1 なら log2 N、P = 1/N なら 0（N = 2, 4, 8, 16, 36）', N_LIST0.every((n) => near(itrBits(n, 1), Math.log2(n), 1e-12) && near(itrBits(n, 1 / n + 1e-9), 0, 1e-6) && itrBits(n, 1 / n) === 0));
  let mono = true; for (let n of N_LIST0) for (let k = 1; k <= 200; k++) { let a = 1 / n, q = (j) => a + ((1 - a) * j) / 200; if (!(itrBits(n, q(k)) > itrBits(n, q(k - 1)))) mono = false; }
  check('でたらめより上（P > 1/N）では、P が上がるほど情報は増える', mono);
  check('手計算と一致：N = 2・P = 0.9 で 0.531 ビット、N = 36・P = 0.9 で 4.188 ビット', near(itrBits(2, 0.9), 0.531, 0.001) && near(itrBits(36, 0.9), 4.188, 0.001));
  let chance = N_LIST0.every((n) => near(probCorrect0(n, 0), 1 / n, 1e-3));
  check('信号がないとき（d = 0）の正答率の計算は 1/N（誤差 0.001 以内）', chance);
  rngPush(5); let ok = 0, m = 6000; for (let k = 0; k < m; k++) { let t = makeTrial0(8, 1.5); if (t.got === t.want) ok++; } rngPop();
  let pp = probCorrect0(8, 1.5);
  check('正答率の計算（' + fmtN(100 * pp, 1) + ' %）と 6000 回の試行（' + fmtN((100 * ok) / m, 1) + ' %）が 3 % 以内で一致', near(ok / m, pp, 0.03));
  let cv = speedCurve0(4, D_START0), b = bestOf0(cv), up = cv.every((c, i) => i === 0 || c.p >= cv[i - 1].p - 1e-9);
  check('長くはかるほど正答率は上がるが、ビット/分は途中（' + fmtN(b.sec, 1) + ' 秒）に山がある', up && b.sec > cv[0].sec && b.sec < cv[cv.length - 1].sec && b.rpm > 1.2 * cv[cv.length - 1].rpm);
  let mk = (s) => { rngPush(s); let o = []; for (let k = 0; k < 20; k++) o.push(...makeTrial0(4, 1).feat); rngPop(); return intHash([o]); };
  check('同じ種なら同じ試行（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(1) === mk(1) && mk(1) !== mk(2));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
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
