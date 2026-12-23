// ============================================
// 12 光で血の色を読む（fNIRS）─ 近赤外の光（700〜900 nm）は、皮ふや骨をある程度通りぬける。
// 頭皮に光源と検出器を 3 cm はなして置くと、脳の表面をかすめてもどってきた光がはかれる。
// 脳が働くと血流が増え、酸素化ヘモグロビン（HbO）が増えて、脱酸素化ヘモグロビン（HbR）が少し減る。
// HbO と HbR は「色」（波長ごとの光の吸い方 ε）がちがうので、2 つの波長の光の弱まり方から、2 つの変化を連立方程式で解ける：
//   ΔOD(λ) = (ε_HbO(λ)·ΔHbO + ε_HbR(λ)·ΔHbR)·d·DPF　（修正ランベルト–ベール則。ΔOD = −log10(I / I0)）
// ε の表は学習用のおおよその値。信号はすべて合成（本物の計測ではない）
// スペース 課題の開始／終了　← → 波長 1　↑↓ 波長 2　N ノイズの大きさ　R 最初から
// ============================================

// 学習用の表：[波長 nm, ε_HbO, ε_HbR]（単位 mM⁻¹·cm⁻¹、おおよその値）。約 800 nm より短いと HbR、長いと HbO のほうがよく吸う
const EXT12 = [[690, 0.28, 2.05], [730, 0.39, 1.10], [760, 0.59, 1.55], [780, 0.71, 1.08], [800, 0.82, 0.76], [830, 0.97, 0.69], [850, 1.06, 0.69]];
const DIST12 = 3;                        // ★ 光源と検出器の距離 d [cm]
const DPF12 = 6;                         // ★ 光が散乱で遠回りする倍率（光路長因子 DPF）
const FS12 = 10;                         // 標本化 [Hz]（血流の変化はゆっくりなので 10 Hz で足りる）
const TAU12 = 2.5;                       // ★ 血流の応答のおそさ [秒]（1 次おくれを 2 段）
const TARGET12 = [1.5, -0.5];            // ★ 課題中の変化のめやす [µM]：ΔHbO、ΔHbR
const NOISE_LEVELS12 = [0.002, 0.0005, 0.006];   // ★ 光の強さのノイズ（割合）
const COL_O12 = [255, 132, 110], COL_R12 = [122, 150, 255];
const NBUF12 = 60 * FS12;                // 画面に出す長さ（60 秒）
let lam1x12 = 2, lam2x12 = 6, taskOn12 = false, noiseIx12 = 0, acc12 = 0, tNow12 = 0;
let hemo12 = null, bufs12 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  seedRng(12); lam1x12 = 2; lam2x12 = 6; noiseIx12 = 0; tNow12 = 0; hemo12 = hemoNew12(); clearBufs();
  for (let i = 0; i < NBUF12; i++) { taskOn12 = i >= 150 && i < 350; stepSample(); }   // はじめに 60 秒ぶん（課題 20 秒を 1 回ふくむ）を作っておく
  taskOn12 = false;
}
function clearBufs() { bufs12 = { i1: [], i2: [], recO: [], recR: [], truO: [], truR: [], task: [] }; }

// ---- モデル（p5 の関数は使わない）
function odFromConc12(ix, dO, dR) { return ((EXT12[ix][1] * dO + EXT12[ix][2] * dR) / 1000) * DIST12 * DPF12; }   // 濃度の変化 [µM] → ΔOD（1 µM = 0.001 mM）
function solveConc12(ia, ib, odA, odB) { // 2 つの波長の ΔOD → [ΔHbO, ΔHbR]（µM）。2 × 2 の連立方程式をクラメルの公式で解く
  let k = (DIST12 * DPF12) / 1000, a = EXT12[ia][1] * k, b = EXT12[ia][2] * k, c = EXT12[ib][1] * k, d = EXT12[ib][2] * k, det = a * d - b * c;
  if (!(Math.abs(det) > 1e-300)) return [NaN, NaN];
  return [(odA * d - b * odB) / det, (a * odB - odA * c) / det];
}
function condPair12(ia, ib) {            // 2 × 2 の行列の条件数（大きいほど、ノイズが大きく増える）
  let a = EXT12[ia][1], b = EXT12[ia][2], c = EXT12[ib][1], d = EXT12[ib][2], t = a * a + b * b + c * c + d * d, det = Math.abs(a * d - b * c);
  let rt = Math.sqrt(Math.max(0, t * t - 4 * det * det)); return Math.sqrt((t + rt) / Math.max(1e-300, t - rt));
}
function hemoNew12() { return { o1: 0, o2: 0, r1: 0, r2: 0 }; }
function hemoStep12(h, on, dt) {         // 血流の応答：目標へ向かう 1 次おくれを 2 段（入力が一定のあいだの厳密な式 1 − exp(−dt/τ) で 1 歩ずつ）
  let k = 1 - Math.exp(-dt / TAU12), to = on ? TARGET12[0] : 0, tr = on ? TARGET12[1] : 0;
  h.o1 += (to - h.o1) * k; h.o2 += (h.o1 - h.o2) * k; h.r1 += (tr - h.r1) * k; h.r2 += (h.r1 - h.r2) * k;
}
function measure12(ix, dO, dR, sd) { return Math.pow(10, -odFromConc12(ix, dO, dR)) * (1 + sd * randn()); }   // 検出器に届く光の強さ I / I0（ノイズつき）
function noiseRms12(ia, ib, sd, n) {     // 変化がないときに、ノイズだけで ΔHbO がどれだけゆれるか [µM]（n 回の RMS）
  let s = 0; for (let i = 0; i < n; i++) { let c = solveConc12(ia, ib, -Math.log10(measure12(ia, 0, 0, sd)), -Math.log10(measure12(ib, 0, 0, sd))); s += c[0] * c[0]; }
  return Math.sqrt(s / n);
}

function stepSample() {                  // 1 点（0.1 秒）進める
  hemoStep12(hemo12, taskOn12, 1 / FS12); tNow12 += 1 / FS12;
  let pulse = 0.05 * Math.sin(2 * Math.PI * 1.1 * tNow12), dO = hemo12.o2 + pulse, dR = hemo12.r2, sd = NOISE_LEVELS12[noiseIx12];   // 心拍による小さなゆれ（約 1.1 Hz）
  let ma = measure12(lam1x12, dO, dR, sd), mb = measure12(lam2x12, dO, dR, sd), rec = solveConc12(lam1x12, lam2x12, -Math.log10(ma), -Math.log10(mb));
  let add = (k, v) => { bufs12[k].push(v); if (bufs12[k].length > NBUF12) bufs12[k].shift(); };
  add('i1', (ma - 1) * 100); add('i2', (mb - 1) * 100); add('recO', rec[0]); add('recR', rec[1]); add('truO', dO); add('truR', dR); add('task', taskOn12 ? 1 : 0);
}
function taskShade(g) {                  // 課題をしていた時間を、うすい帯で示す
  let t = bufs12.task, n = t.length; noStroke(); fill(255, 160, 88, 30);
  for (let i = 0; i < n; i++) if (t[i]) rect(g.x + (i / NBUF12) * g.w, g.y, g.w / NBUF12 + 1, g.h);
}

function draw() {
  nightBg();
  hudTitle('光で血の色を読む（fNIRS）：2 つの波長で HbO と HbR を解く', 'スペース 課題の開始／終了　← → 波長 1　↑↓ 波長 2　N ノイズの大きさ　R 最初から　信号はすべて合成');
  acc12 += (FS12 * Math.min(deltaTime, 100)) / 1000; while (acc12 >= 1) { stepSample(); acc12 -= 1; }
  let la = EXT12[lam1x12], lb = EXT12[lam2x12];
  // ---- 左上：頭皮の上の光源と検出器、光の通り道（バナナの形）
  let dx = 60, dy = 210;
  noFill(); stroke(...DIMC); strokeWeight(2); line(dx, dy, dx + 380, dy);
  note('頭皮', dx + 384, dy + 4, DIMC, 12); note('脳の表面', dx + 384, dy + 62, DIMC, 12);
  stroke(...LINEC); strokeWeight(1); line(dx, dy + 58, dx + 380, dy + 58);
  let act = clampv(hemo12.o2 / TARGET12[0], 0, 1);
  noStroke(); fill(255, 132, 110, 40 + 150 * act); ellipse(dx + 190, dy + 74, 150, 44);
  for (let q = 0; q < 2; q++) { noFill(); stroke(...(q ? COL_R12 : COL_O12), 150); strokeWeight(7); arc(dx + 190, dy, 180, 150 - q * 26, 0, Math.PI); }
  noStroke(); fill(...ORANGE); rect(dx + 88, dy - 26, 24, 26, 3); fill(...TEAL); rect(dx + 268, dy - 26, 24, 26, 3);
  note('光源', dx + 84, dy - 34, ORANGE, 13); note('検出器', dx + 260, dy - 34, TEAL, 13);
  note('d = ' + DIST12 + ' cm', dx + 166, dy - 8, INK, 12);
  note(taskOn12 ? '課題中：血流が増えていく（HbO ↑、HbR ↓）' : '安静：課題をやめると、ゆっくり元にもどる', dx, dy + 124, taskOn12 ? ORANGE : DIMC, 13);
  // ---- 左下：吸い方 ε の表（学習用）をグラフに
  let g = { x: 70, y: 400, w: 380, h: 170, x0: 680, x1: 860, y0: 0, y1: 2.2 };
  plotAxes(g, '波長 [nm]', '光の吸い方 ε [mM⁻¹·cm⁻¹]（学習用の表、おおよその値）', [690, 730, 760, 800, 830, 850], [0, 1, 2]);
  for (let q = 0; q < 2; q++) { let ix = q ? lam2x12 : lam1x12; stroke(...INK, 120); strokeWeight(q ? 1 : 2); line(gX(g, EXT12[ix][0]), g.y, gX(g, EXT12[ix][0]), g.y + g.h); }
  drawCurve(g, EXT12.map((r) => r[1]), COL_O12, 2.5, EXT12.map((r) => r[0])); drawCurve(g, EXT12.map((r) => r[2]), COL_R12, 2.5, EXT12.map((r) => r[0]));
  for (let r of EXT12) { noStroke(); fill(...COL_O12); ellipse(gX(g, r[0]), gY(g, r[1]), 7, 7); fill(...COL_R12); ellipse(gX(g, r[0]), gY(g, r[2]), 7, 7); }
  note('HbO', gX(g, 850) - 30, gY(g, 1.06) - 10, COL_O12, 13); note('HbR', gX(g, 690) + 8, gY(g, 2.05) + 4, COL_R12, 13);
  let ty = 636, cn = condPair12(lam1x12, lam2x12);
  note('波長 1：' + la[0] + ' nm（ε_HbO ' + fmtN(la[1], 2) + '、ε_HbR ' + fmtN(la[2], 2) + '）', 40, ty, INK, 14);
  note('波長 2：' + lb[0] + ' nm（ε_HbO ' + fmtN(lb[1], 2) + '、ε_HbR ' + fmtN(lb[2], 2) + '）', 40, ty + 24, INK, 14);
  note('連立方程式の条件数 ' + fmtN(cn, 1) + (cn > 8 ? '　← 2 つの波長の「色のちがい」が小さい' : '　（小さいほどノイズに強い）'), 40, ty + 50, cn > 8 ? ORANGE : INK, 14);
  note('800 nm あたりで 2 本が交わる。両がわから 1 つずつ選ぶと解きやすい', 40, ty + 78, DIMC, 13);
  note('光のノイズ ' + fmtN(NOISE_LEVELS12[noiseIx12] * 100, 2) + ' %　光路 d·DPF = ' + DIST12 * DPF12 + ' cm', 40, ty + 98, DIMC, 13);
  // ---- 右上：検出器に届く光の強さ
  let gx = 570, gw = Math.max(300, width - gx - 50), n = bufs12.i1.length, xs = []; for (let i = 0; i < n; i++) xs.push(i);
  let im = 1; for (let i = 0; i < n; i++) im = Math.max(im, Math.abs(bufs12.i1[i]), Math.abs(bufs12.i2[i]));
  im = Math.ceil(im * 1.1); let g1 = { x: gx, y: 130, w: gw, h: 180, x0: 0, x1: NBUF12 - 1, y0: -im, y1: im };
  plotAxes(g1, '時間（横は 60 秒ぶん）', '検出器に届く光の強さの変化 [%]（安静のときを 0 として）', [], [-im, 0, im]);
  taskShade(g1); stroke(...LINEC); strokeWeight(1); line(g1.x, gY(g1, 0), g1.x + g1.w, gY(g1, 0));
  drawCurve(g1, bufs12.i1, LAV, 1.5, xs); drawCurve(g1, bufs12.i2, TEAL, 1.5, xs);
  legend(gx + 12, g1.y + 16, [[LAV, la[0] + ' nm'], [TEAL, lb[0] + ' nm']]);
  // ---- 右下：解いた ΔHbO・ΔHbR
  let cm = 2.5; for (let i = 0; i < n; i++) cm = Math.max(cm, Math.abs(bufs12.recO[i]) * 0.8, Math.abs(bufs12.recR[i]) * 0.8);
  cm = Math.min(12, Math.ceil(cm * 2) / 2); let g2 = { x: gx, y: 400, w: gw, h: 270, x0: 0, x1: NBUF12 - 1, y0: -cm, y1: cm };
  plotAxes(g2, '時間（うすいオレンジの帯 = 課題中）', '連立方程式で解いたヘモグロビンの変化 [µM]', [], [-cm, 0, cm]);
  taskShade(g2); stroke(...LINEC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  drawCurve(g2, bufs12.recO, COL_O12, 1.5, xs); drawCurve(g2, bufs12.recR, COL_R12, 1.5, xs);
  drawCurve(g2, bufs12.truO, INK, 1, xs); drawCurve(g2, bufs12.truR, INK, 1, xs);
  legend(gx + 12, g2.y + 16, [[COL_O12, 'ΔHbO（解いた値）'], [COL_R12, 'ΔHbR（解いた値）'], [INK, 'モデルで決めた本当の値']]);
  if (n > 0) note('今：ΔHbO ' + fmtN(bufs12.recO[n - 1], 2) + ' µM（本当は ' + fmtN(bufs12.truO[n - 1], 2) + '）　ΔHbR ' + fmtN(bufs12.recR[n - 1], 2) + ' µM（本当は ' + fmtN(bufs12.truR[n - 1], 2) + '）', gx, g2.y + g2.h + 58, INK, 14);
  note('細かいゆれは心拍（合成）。標本化 ' + FS12 + ' Hz', gx, g2.y + g2.h + 80, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let old = [lam1x12, lam2x12];
  if (key === ' ') taskOn12 = !taskOn12;
  if (key === RIGHT_ARROW) lam1x12 = nextLam(lam1x12, 1, lam2x12);
  if (key === LEFT_ARROW) lam1x12 = nextLam(lam1x12, -1, lam2x12);
  if (key === UP_ARROW) lam2x12 = nextLam(lam2x12, 1, lam1x12);
  if (key === DOWN_ARROW) lam2x12 = nextLam(lam2x12, -1, lam1x12);
  if (key === 'n' || key === 'N') noiseIx12 = (noiseIx12 + 1) % NOISE_LEVELS12.length;
  if (key === 'r' || key === 'R') { resetAll(); return false; }
  if (old[0] !== lam1x12 || old[1] !== lam2x12) clearBufs();   // 波長を変えたら、グラフは描き直し
  return false;
}
function nextLam(ix, dir, other) { let k = ix; for (let t = 0; t < EXT12.length; t++) { k = (k + dir + EXT12.length) % EXT12.length; if (k !== other) return k; } return ix; }   // もう一方と同じ波長は選ばない

// やってみよう
// 1. スペースで課題を始めよう。2 つの波長の光の強さは、それぞれ増える？ 減る？ なぜ波長で動き方がちがう？
// 2. 課題を始めてから ΔHbO が上がりきるまで、何秒くらいかかる？（脳の電気の活動はミリ秒、血流は秒の単位）
// 3. ← → と ↑↓ で 830 nm と 850 nm の組にしよう。解いた値のノイズはどうなる？ 条件数は？
// 4. ★ DPF12 を 3 にすると（光があまり遠回りしない）、光の強さの変化と、解いた値のノイズはどう変わる？

// ---- 自己テスト（合成した値だけ。乱数は rngPush / rngPop の中で使う）
function selfTest() {
  selfTestResults = [];
  let worst = 0, pairs = 0;
  for (let a = 0; a < EXT12.length; a++) for (let b = 0; b < EXT12.length; b++) if (a !== b) { let c = solveConc12(a, b, odFromConc12(a, 1.5, -0.5), odFromConc12(b, 1.5, -0.5)); worst = Math.max(worst, Math.abs(c[0] - 1.5), Math.abs(c[1] + 0.5)); pairs++; }
  check('2 × 2 の連立方程式が、決めた ΔHbO = 1.5・ΔHbR = −0.5 µM を取りもどす（波長の組 ' + pairs + ' 通り、誤差 ' + worst.toExponential(1) + ' < 1e-9）', worst < 1e-9 && pairs === 42);
  check('学習用の表の大小：800 nm より短い波長では HbR、800 nm 以上では HbO のほうがよく吸う', EXT12.every((r) => (r[0] < 800 ? r[2] > r[1] : r[1] > r[2])) && EXT12.length === 7);
  let hand = 1.06e-3 * 18;
  check('手計算と一致：850 nm で ΔHbO = 1 µM だけなら ΔOD = 1.06 × 0.001 × 3 × 6 = ' + fmtN(hand, 5), near(odFromConc12(6, 1, 0), hand, 1e-12));
  let z = solveConc12(2, 6, 0, 0), lin = near(odFromConc12(2, 2 * 1.5 + 3 * 0.2, 2 * -0.5 + 3 * 0.7), 2 * odFromConc12(2, 1.5, -0.5) + 3 * odFromConc12(2, 0.2, 0.7), 1e-12);
  check('変化がなければ答えも 0、濃度の変化と ΔOD は比例して足し算できる（線形）', z[0] === 0 && z[1] === 0 && lin);
  let i1 = Math.pow(10, -odFromConc12(2, 0.8, -0.3)), i2 = Math.pow(10, -odFromConc12(6, 0.8, -0.3)), rt = solveConc12(2, 6, -Math.log10(i1), -Math.log10(i2));
  check('光の強さ → ΔOD → 濃度の往復で元にもどる（HbO が増えると 850 nm の光は弱まる：I / I0 = ' + fmtN(i2, 4) + '）', near(rt[0], 0.8, 1e-9) && near(rt[1], -0.3, 1e-9) && i2 < 1);
  let c1 = condPair12(2, 6), c2 = condPair12(5, 6);
  rngPush(121); let n1 = noiseRms12(2, 6, 0.002, 2000), n2 = noiseRms12(5, 6, 0.002, 2000); rngPop();
  check('760 と 850 nm の組は、830 と 850 nm の組より条件数が小さく（' + fmtN(c1, 1) + ' < ' + fmtN(c2, 1) + '）、ノイズによるゆれも 1/3 未満（' + fmtN(n1, 3) + ' と ' + fmtN(n2, 3) + ' µM）', c1 < c2 && n1 < n2 / 3 && n1 > 0);
  let h = hemoNew12(), at1 = 0; for (let i = 0; i < 300; i++) { hemoStep12(h, true, 0.1); if (i === 9) at1 = h.o2; }
  check('血流の応答はおそい：課題の開始から 1 秒では ' + fmtN((100 * at1) / TARGET12[0], 0) + ' %（30 % 未満）、30 秒でめやすの ±1 % 以内', at1 < 0.3 * TARGET12[0] && at1 > 0 && Math.abs(h.o2 - TARGET12[0]) < 0.01 * TARGET12[0] && Math.abs(h.r2 - TARGET12[1]) < 0.01 * Math.abs(TARGET12[1]));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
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
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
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
