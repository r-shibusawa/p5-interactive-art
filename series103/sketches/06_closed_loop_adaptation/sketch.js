// ============================================
// 06 使いながら直す ─ 電極がとらえる細胞の信号は、日ごとに少しずつ変わる（好みの向きや強さがずれていく模型）。
// 1 日目に練習した重みのまま（固定）だと、成績がだんだん落ちる。使うたびに重みを少し直す（適応）と、成績を保てる。
// 適応の方法：忘却係数 λ つきの逐次最小 2 乗法（RLS）。λ が小さいほど早く昔を忘れて新しい信号に合わせるが、ノイズにも合わせてしまう。
// 本物では「本当の意図」は分からない。ここでは、課題のねらい（光ったまと）を本当の意図とみなして直す、という簡単な設定
// ↑↓ 信号の変わる速さ　← → 直す速さ λ　スペース 止める　N 別の細胞たち　R 最初から　S 画像を保存
// ============================================

const DT6 = 0.5, NC6 = 24, PER6 = 40, DAYS6 = 24;     // 1 回の試行 [秒]、細胞の数、1 日の試行の数、日数
const DRIFTS6 = [0, 5, 10, 15, 25, 40];  // ★ 1 日に好みの向きがずれる大きさ [°]（標準偏差）
const LAMS6 = [0.9, 0.95, 0.98, 0.99, 0.995, 1];      // ★ 忘却係数 λ（1 = 忘れない）
let see6 = null, seeMs6 = 0, di6 = 4, li6 = 2, seed6 = 1036, sim6 = null, run6 = true, sweep6 = [], wait6 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { di6 = 4; li6 = 2; seed6 = 1036; run6 = true; rebuild6(); }
function rebuild6() { seedRng(seed6); sim6 = simNew6(NC6, DRIFTS6[di6], LAMS6[li6]); sweep6 = []; wait6 = 0; }
function inVec6(cnt) { let o = normRates(cnt, DT6); o.push(1); return o; }     // 入力：基準からのずれ + 切片の 1
function dirVec6(k) { return [Math.cos((2 * Math.PI * k) / 8), Math.sin((2 * Math.PI * k) / 8)]; }
function pickDir6(v) { let a = Math.atan2(v[1], v[0]); return ((Math.round((a * 8) / (2 * Math.PI)) % 8) + 8) % 8; }   // 復号した向き → いちばん近い 8 方向
function simNew6(m, driftDeg, lam) {     // 1 日目の朝に 160 回の練習で重みを求める（固定・適応とも同じ重みから始める）
  let cs = cellsNew(m), xs = [], ys = [];
  for (let k = 0; k < 160; k++) { let d = dirVec6(k % 8); xs.push(inVec6(cellCounts(cs, d[0], d[1], DT6))); ys.push(d); }
  let a = xs[0].map((_, i) => xs[0].map((_, j) => (i === j ? 1 : 0))); for (let x of xs) for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) a[i][j] += x[i] * x[j];
  let w = fitLinear(xs, ys, 1);
  return { cs, th0: cs.map((c) => c.th), drift: ((driftDeg * Math.PI) / 180) / Math.sqrt(PER6), lam, wF: w.map((r) => r.slice()), wA: w.map((r) => r.slice()), P: matInv(a), n: 0, okF: [], okA: [], cF: 0, cA: 0, last: null };
}
function rlsStep6(w, P, x, y, lam) {     // 逐次最小 2 乗：g = P·x / (λ + xᵀPx)、w ← w + g·(y − w·x)、P ← (P − g·xᵀP) / λ
  let px = matVec(P, x), den = lam + vecDot(x, px), n = x.length;
  for (let k = 0; k < w.length; k++) { let e = (y[k] - vecDot(w[k], x)) / den; for (let i = 0; i < n; i++) w[k][i] += px[i] * e; }
  let tr = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { P[i][j] = (P[i][j] - (px[i] * px[j]) / den) / lam; if (i === j) tr += P[i][i]; }
  if (tr > 50 * n) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P[i][j] *= (50 * n) / tr;   // P がふくらみすぎないように
}
function simTrial6(s) {                  // 1 回：信号が少しずれる → 意図（8 方向の 1 つ）→ 発火 → 2 つの復号器の判定 → 適応だけ重みを直す
  for (let c of s.cs) { c.th += s.drift * randn(); c.gn = clampv(c.gn + 0.3 * s.drift * randn(), 0.3, 1.6); }
  let k = rndInt(8), d = dirVec6(k), x = inVec6(cellCounts(s.cs, d[0], d[1], DT6)), vF = [vecDot(s.wF[0], x), vecDot(s.wF[1], x)], vA = [vecDot(s.wA[0], x), vecDot(s.wA[1], x)];
  let f = pickDir6(vF) === k, a = pickDir6(vA) === k; if (f) s.cF++; if (a) s.cA++; rlsStep6(s.wA, s.P, x, d, s.lam); s.last = { k, vF, vA, f, a }; s.n++;
  if (s.n % PER6 === 0) { s.okF.push(s.cF / PER6); s.okA.push(s.cA / PER6); s.cF = s.cA = 0; }
}
function runAll6(seed, driftDeg, lam, days) { rngPush(seed); let s = simNew6(NC6, driftDeg, lam); for (let k = 0; k < days * PER6; k++) simTrial6(s); rngPop(); let h = Math.floor(days / 2); return { fix: meanOf(s.okF.slice(h)), ada: meanOf(s.okA.slice(h)), s }; }   // 後半の日の平均

function draw() {
  dawnBg();
  let s = sim6, day6 = Math.min(DAYS6, Math.floor(s.n / PER6) + 1);
  hudTitle('使いながら直す：変わっていく信号に、復号器を合わせつづける（模型）', '↑↓ 信号の変わる速さ（1 日 ' + DRIFTS6[di6] + '°）　← → 直す速さ λ（' + LAMS6[li6] + '）　スペース 止める　N 別の細胞たち　R 最初から　S 画像を保存');
  if (run6 && s.n < DAYS6 * PER6 && ++wait6 % 4 === 0) simTrial6(s);
  if (sweep6.length < LAMS6.length && frameCount % 3 === 0) { let r = runAll6(91, DRIFTS6[di6], LAMS6[sweep6.length], 16); sweep6.push(r); }
  // ---- 上：日ごとの成績
  let g = { x: 90, y: 130, w: width - 500, h: 250, x0: 0, x1: DAYS6, y0: 0, y1: 1 };
  plotAxes(g, '使いはじめてからの日数', '8 方向の正答率（1 日 ' + PER6 + ' 回）', [0, 6, 12, 18, 24], [0, 0.125, 0.5, 1]);
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0.125), g.x + g.w, gY(g, 0.125)); note('でたらめ（1/8）', g.x + 6, gY(g, 0.125) - 5, DIMC, 11);
  let xs = s.okF.map((_, i) => i + 0.5); drawCurve(g, s.okF, AMBR, 2.5, xs); drawCurve(g, s.okA, MINT, 2.5, xs);
  noStroke(); for (let i = 0; i < xs.length; i++) { fill(...AMBR); circle(gX(g, xs[i]), gY(g, s.okF[i]), 7); fill(...MINT); circle(gX(g, xs[i]), gY(g, s.okA[i]), 7); }
  stroke(...INK); strokeWeight(1); line(gX(g, s.n / PER6), g.y, gX(g, s.n / PER6), g.y + g.h);
  // ---- 右上：いまの数字
  let tx = width - 370, lf = s.okF.length ? s.okF[s.okF.length - 1] : NaN, la = s.okA.length ? s.okA[s.okA.length - 1] : NaN;
  note(day6 + ' 日め（' + (s.n >= DAYS6 * PER6 ? '終わり。R か N でもう一度' : s.n % PER6 + ' / ' + PER6 + ' 回') + '）', tx, 146, INK, 16);
  legend(tx, 176, [[AMBR, '固定の復号器（1 日めの重みのまま）'], [MINT, '適応する復号器（1 回ごとに直す）']]);
  note('前の日の成績と情報転送率（1 回 ' + (DT6 + 1) + ' 秒）', tx, 240, DIMC, 13);
  note('固定　' + (lf === lf ? fmtN(100 * lf, 0) + ' %　' + fmtN(itrPerMin(8, lf, DT6 + 1), 0) + ' ビット/分' : '―'), tx, 268, AMBR, 16);
  note('適応　' + (la === la ? fmtN(100 * la, 0) + ' %　' + fmtN(itrPerMin(8, la, DT6 + 1), 0) + ' ビット/分' : '―'), tx, 294, MINT, 16);
  note('直すときは、課題のねらい（光ったまと）を', tx, 330, DIMC, 12); note('「本当の意図」とみなしている', tx, 348, DIMC, 12);
  // ---- 左下：細胞の好みの向きのずれ
  let cx = 200, cy = 590, R = 112; note('細胞の好みの向き（内：1 日め、外：いま）', 90, 456, INK, 14); noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, 2 * R); circle(cx, cy, 1.3 * R);
  for (let i = 0; i < NC6; i++) { let a = s.th0[i], b = s.cs[i].th, p = [cx + 0.65 * R * Math.cos(a), cy + 0.65 * R * Math.sin(a)], q = [cx + R * Math.cos(b), cy + R * Math.sin(b)]; stroke(...SKYC, 130); strokeWeight(1.5); line(...p, ...q); noStroke(); fill(...DIMC); circle(...p, 6); fill(...SKYC); circle(...q, 8); }
  // ---- 中下：1 回の例。計算は 1 秒に 15 回進むが、ちらつかないように 0.8 秒に 1 回だけ描きかえる
  if (!see6 || millis() - seeMs6 > 800) { see6 = s.last; seeMs6 = millis(); }
  let ux = 480; note('1 回の例：意図と 2 つの復号', 380, 456, INK, 14); noFill(); stroke(...LINEC); circle(ux, cy, 2 * R);
  for (let k = 0; k < 8; k++) { let d = dirVec6(k); noStroke(); fill(...(see6 && see6.k === k ? MAGE : LINEC)); circle(ux + d[0] * R, cy + d[1] * R, see6 && see6.k === k ? 16 : 9); }
  if (see6) { let ar = (v, c) => { let l = Math.max(1, Math.hypot(v[0], v[1]) / 1.1); stroke(...c); strokeWeight(3); arrowLine(ux, cy, ux + (v[0] / l) * 90, cy + (v[1] / l) * 90, 10); }; ar(see6.vF, AMBR); ar(see6.vA, MINT); }
  // ---- 右下：λ を変えたときの成績
  let g2 = { x: 710, y: 480, w: Math.max(240, width - 790), h: 190, x0: 0, x1: LAMS6.length - 1, y0: 0, y1: 1 };
  plotAxes(g2, '忘却係数 λ', '後半 8 日の平均の正答率（別の種の 16 日ぶん）', [], [0, 0.5, 1]);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let i = 0; i < LAMS6.length; i++) text(LAMS6[i], gX(g2, i), g2.y + g2.h + 4);
  drawCurve(g2, sweep6.map((r) => r.ada), MINT, 2.5); drawCurve(g2, sweep6.map((r) => r.fix), AMBR, 1.5); noStroke(); fill(...MINT); sweep6.forEach((r, i) => circle(gX(g2, i), gY(g2, r.ada), 8));
  stroke(...INK); strokeWeight(1); line(gX(g2, li6), g2.y, gX(g2, li6), g2.y + g2.h);
  note('← 早く忘れる（ノイズに弱い）　　　　忘れない（変化に弱い）→', 710, 728, DIMC, 13);
  note('合成した発火の模型です', 90, 748, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { di6 = Math.min(DRIFTS6.length - 1, di6 + 1); rebuild6(); }
  if (key === DOWN_ARROW) { di6 = Math.max(0, di6 - 1); rebuild6(); }
  if (key === RIGHT_ARROW) { li6 = Math.min(LAMS6.length - 1, li6 + 1); rebuild6(); }
  if (key === LEFT_ARROW) { li6 = Math.max(0, li6 - 1); rebuild6(); }
  if (key === ' ') run6 = !run6;
  if (key === 'n' || key === 'N') { seed6++; rebuild6(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('closed_loop_adaptation', 'png');
  return false;
}

// やってみよう
// 1. 固定の復号器の成績は、何日めにでたらめ（1/8）の近くまで落ちる？
// 2. ↓ で変化を 0° にすると、固定と適応はどちらがよい？ λ が 0.9 だと？
// 3. 変化の速さを変えて、右下のグラフで一番よい λ がどう動くか見よう
// 4. ★ rlsStep6 に渡す d（本当の意図）を、復号した向き dirVec6(pickDir6(vA)) に変えると？（自分の答えを正解とみなす）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let r = runAll6(71, 15, 0.98, 20);
  check('信号が変わると（1 日 15°、後半 10 日）、適応の誤り（' + fmtN(100 * (1 - r.ada), 0) + ' %）は固定（' + fmtN(100 * (1 - r.fix), 0) + ' %）の半分より少ない', 1 - r.ada < 0.5 * (1 - r.fix) && r.ada > 0.6);
  let z = runAll6(72, 0, 1, 10);
  check('信号が変わらなければ、固定のままでもよく当たる（固定 ' + fmtN(100 * z.fix, 0) + ' %、忘れない適応 ' + fmtN(100 * z.ada, 0) + ' %）', z.fix > 0.75 && z.ada >= z.fix - 0.05);
  rngPush(73); let n = 6, xs = [], ys = []; for (let k = 0; k < 40; k++) { let x = []; for (let i = 0; i < n; i++) x.push(randn()); xs.push(x); ys.push([x[0] - 2 * x[3] + 0.1 * randn(), x[1] + 0.1 * randn()]); } rngPop();
  let w = [new Array(n).fill(0), new Array(n).fill(0)], P = w[0].map((_, i) => w[0].map((_, j) => (i === j ? 1 : 0))); for (let k = 0; k < 40; k++) rlsStep6(w, P, xs[k], ys[k], 1);
  let b = fitLinear(xs, ys, 1);
  check('λ = 1 の逐次の更新は、全部のデータをまとめて解いた答え（リッジ 1）と同じ（1e-9 以内）', w.every((q, k) => q.every((v, i) => near(v, b[k][i], 1e-9))));
  let a = runAll6(74, 40, 0.95, 16), c = runAll6(74, 40, 1, 16);
  check('速く変わるとき（1 日 40°）は、忘れない（' + fmtN(100 * c.ada, 0) + ' %）より忘れる（λ = 0.95、' + fmtN(100 * a.ada, 0) + ' %）ほうがよい', a.ada > c.ada + 0.1);
  check('向きの丸め：8 方向の矢印は自分の番号に、間の 20° 以内のずれも同じ番号に', [0, 1, 2, 3, 4, 5, 6, 7].every((k) => { let t = (2 * Math.PI * k) / 8 + 0.34; return pickDir6(dirVec6(k)) === k && pickDir6([Math.cos(t), Math.sin(t)]) === k; }));
  check('同じ種なら同じ成績、ちがう種なら別の記録', intHash([r.s.okA]) === intHash([runAll6(71, 15, 0.98, 20).s.okA]) && intHash([r.s.cs.map((q) => q.th)]) !== intHash([a.s.cs.map((q) => q.th)]));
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
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
function matInv(a) {                    // 逆行列（1 列ずつ連立方程式を解く）
  let n = a.length, cols = []; for (let j = 0; j < n; j++) { let e = new Array(n).fill(0); e[j] = 1; cols.push(solveLin(a, e) || new Array(n).fill(0)); }
  return matT(cols);
}
function matAdd(a, b, s) { return a.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * b[i][j])); }   // a + s·b
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
// ---- 向きの好みをもつ細胞の集団（模型）：発火率 = 基準 + 深さ × |v| × cos(動きの向き − 好みの向き)、発火の数はポアソン分布
const F_BASE = 20, F_MOD = 16;         // 基準の発火率と、向きによる変化の大きさ [スパイク/秒]（|v| = 1 のとき）
function poisson(lam) {                // ポアソン乱数（クヌースの方法。lam が大きいときは半分ずつに分ける）
  if (!(lam > 0)) return 0; if (lam > 30) return poisson(lam / 2) + poisson(lam / 2);
  let L = Math.exp(-lam), k = 0, p = rnd(); while (p > L) { k++; p *= rnd(); } return k;
}
function cellsNew(m) { let c = []; for (let i = 0; i < m; i++) c.push({ th: 2 * Math.PI * rnd(), gn: rndRange(0.7, 1.3) }); return c; }   // th 好みの向き、gn 個性
function cellHz(c, vx, vy) { return Math.max(0, F_BASE + F_MOD * c.gn * (vx * Math.cos(c.th) + vy * Math.sin(c.th))); }
function cellCounts(cs, vx, vy, dt) { return cs.map((c) => poisson(cellHz(c, vx, vy) * dt)); }                 // dt 秒のあいだの発火の数
function fitLinear(xs, ys, lam) {      // 線形回帰：ys の各列 ≈ xs·w（リッジ lam つき正規方程式）。返り値は [出力の番号][入力の番号]
  let n = xs[0].length, a = []; for (let i = 0; i < n; i++) a.push(new Array(n).fill(0));
  for (let x of xs) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a[i][j] += x[i] * x[j];
  for (let i = 0; i < n; i++) a[i][i] += lam;
  let out = []; for (let k = 0; k < ys[0].length; k++) { let b = new Array(n).fill(0); for (let t = 0; t < xs.length; t++) for (let i = 0; i < n; i++) b[i] += xs[t][i] * ys[t][k]; out.push(solveLin(a, b) || new Array(n).fill(0)); }
  return out;
}
function normRates(cnt, dt) { return cnt.map((c) => (c / dt - F_BASE) / F_MOD); }   // 発火の数 → 基準からのずれ（だいたい −1〜1）
function calibrate(cs, dt, nTrial) {   // 較正：いろいろな向きと速さの「意図」を見せて、細胞ごとに ずれ ≈ c1·vx + c2·vy + c0 を回帰 → 逆向きに解いて速度の重みを作る
  let xs = [], ys = [], m = cs.length;
  for (let k = 0; k < nTrial; k++) { let a = 2 * Math.PI * rnd(), s = Math.sqrt(rnd()), v = [s * Math.cos(a), s * Math.sin(a), 1]; xs.push(v); ys.push(normRates(cellCounts(cs, v[0], v[1], dt), dt)); }
  let C = fitLinear(xs, ys, 1e-6), rv = new Array(m).fill(0), J = [[1e-9, 0], [0, 1e-9]];
  for (let k = 0; k < nTrial; k++) for (let i = 0; i < m; i++) rv[i] += (ys[k][i] - vecDot(C[i], xs[k])) ** 2 / nTrial;   // 細胞ごとのばらつき
  for (let i = 0; i < m; i++) for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) J[p][q] += (C[i][p] * C[i][q]) / Math.max(1e-6, rv[i]);
  let cv = matInv(J), w = [0, 1].map((p) => C.map((c, i) => (cv[p][0] * c[0] + cv[p][1] * c[1]) / Math.max(1e-6, rv[i])));   // W = (CᵀR⁻¹C)⁻¹CᵀR⁻¹
  return { w, c0: C.map((c) => c[2]), cv };   // cv = 復号した速度の誤差の共分散（2 × 2）
}
function linDecode(cal, cnt, dt) { let r = normRates(cnt, dt).map((v, i) => v - cal.c0[i]); return [vecDot(cal.w[0], r), vecDot(cal.w[1], r)]; }
function popVector(cs, cnt, dt) {      // 集団ベクトル：好みの向きの矢印を、基準からのずれで重みづけして足す（2/M 倍で大きさをそろえる）
  let x = 0, y = 0; for (let i = 0; i < cs.length; i++) { let r = (cnt[i] / dt - F_BASE) / F_MOD; x += r * Math.cos(cs[i].th); y += r * Math.sin(cs[i].th); }
  return [(2 * x) / cs.length, (2 * y) / cs.length];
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
