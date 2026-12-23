// ============================================
// 09 混ざった信号を分ける ─ 1 つの電極には、脳波（α）・まばたき・筋電（あごや首の筋肉）が混ざって届く。
// 3 つの電極の信号 x = A·s（s が 3 つの源、A が混ざり方）から、A も s も知らずに s を取り出すのが独立成分分析（ICA）。
// 手がかりは「源どうしは独立で、正規分布（ガウス）らしくない」こと。ここでは FastICA（tanh を使う形）を自分で書く：
// ① 平均を引く ② 白色化（固有値分解で、分散 1・相関 0 にする）③ 回転 W を「ガウスらしくない向き」へくり返し直す。
// ガウスらしい源が 2 つ以上あると分けられない（ここではガウスに近いのは α だけ）。取り出した成分の順番・符号・大きさは決まらない
// 相関をなくすだけの主成分分析（PCA）はシリーズ 60。ICA は白色化のあとの「回転」まで決める
// スペース 分け直す（別の初期値から）　N 混ざり方を変える　↑↓ くり返しの速さ　R 最初から　信号はすべて合成
// ============================================

const NS9 = 5000;                        // 記録の長さ（5000 点 = 20 秒、標本化 250 Hz）
const SRC_NAMES9 = ['脳波（α）', 'まばたき', '筋電'];
const MIX_START9 = [[0.3, 1.0, 0.3], [0.5, 0.3, 1.0], [1.0, 0.1, 0.3]];   // ★ 混ざり方 A（行 = 電極 Fp1・T3・O1、列 = 源）
const ELEC_NAMES9 = ['Fp1（ひたい）', 'T3（こめかみ）', 'O1（後頭部）'];
let srcs9 = null, mixA9 = null, obs9 = null, wh9 = null, rotW9 = null, outs9 = null, iter9 = 0, done9 = false;
let mixSeed9 = 0, initSeed9 = 1, every9 = 12, hist9 = [], match9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  srcs9 = makeSources9(9);
  newProblem();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newProblem() {                  // 混ぜる → 白色化 → 回転の初期値
  mixA9 = mixSeed9 === 0 ? MIX_START9.map((r) => r.slice()) : randomMix9(mixSeed9);
  obs9 = mixSignals9(mixA9, srcs9); wh9 = whiten9(obs9);
  restartIca();
}
function restartIca() { rotW9 = icaInit9(initSeed9); iter9 = 0; done9 = false; hist9 = []; refreshOut(); }
function refreshOut() { outs9 = icaOut9(rotW9, wh9.z); match9 = matchCorr9(outs9, srcs9); hist9.push(match9.worst); }

// ---- 源を作る（単位は µV）
function makeSources9(seed) {
  rngPush(seed);
  let a = new Float64Array(NS9), b = new Float64Array(NS9), m = new Float64Array(NS9), r = bandRhythm(2);
  for (let i = 0; i < 500; i++) rhythmStep(r);                       // フィルタが落ち着くまで捨てる
  for (let i = 0; i < NS9; i++) a[i] = 15 * rhythmStep(r);           // α：RMS 15 µV
  for (let t = 1 + rnd(); t < NS9 / FS - 0.5; t += rndRange(1.5, 4)) {   // まばたき：0.3 秒の山が、ときどき
    let amp = 100 * rndRange(0.8, 1.2), i0 = Math.round(t * FS), w = Math.round(0.3 * FS);
    for (let k = 0; k < w && i0 + k < NS9; k++) b[i0 + k] += amp * 0.5 * (1 - Math.cos((2 * Math.PI * k) / w));
  }
  let hp = bqMake('hp', 20, 0.707), i = 0, on = false;               // 筋電：20 Hz より上のノイズが、力を入れたときだけ大きくなる
  while (i < NS9) {
    let len = Math.round(FS * (on ? rndRange(0.4, 1.2) : rndRange(1, 3)));
    for (let k = 0; k < len && i < NS9; k++, i++) m[i] = (on ? 20 : 2) * bqStep(hp, randn());
    on = !on;
  }
  rngPop();
  return [a, b, m];
}
function det3(q) { return q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]); }
function randomMix9(seed) {              // 種から混ざり方を作る（ほとんど同じ行ができたら作り直す）
  rngPush(1000 + seed); let q = null;
  for (let tries = 0; tries < 200; tries++) {
    q = []; for (let i = 0; i < 3; i++) { let r = [rndRange(0.1, 1), rndRange(0.1, 1), rndRange(0.1, 1)], l = Math.hypot(...r); q.push(r.map((v) => v / l)); }
    if (Math.abs(det3(q)) > 0.25) break;
  }
  rngPop(); return q;
}
function mixSignals9(am, s) {            // x = A·s
  let x = [0, 1, 2].map(() => new Float64Array(s[0].length));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let t = 0; t < x[i].length; t++) x[i][t] += am[i][j] * s[j][t];
  return x;
}
// ---- FastICA
function covOf9(x) {                     // 平均を引いた共分散行列（3 × 3）
  let n = x[0].length, mu = x.map((r) => meanOf(r)), c = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) { let s = 0; for (let t = 0; t < n; t++) s += (x[i][t] - mu[i]) * (x[j][t] - mu[j]); c[i][j] = c[j][i] = s / n; }
  return c;
}
function whiten9(x) {                    // 白色化：z = V·(x − 平均)、V = D^(−1/2)·Eᵀ（E・D は共分散行列の固有ベクトル・固有値）
  let n = x[0].length, mu = x.map((r) => meanOf(r)), eg = symEig(covOf9(x));
  let vm = eg.vec.map((e, k) => e.map((v) => v / Math.sqrt(Math.max(eg.val[k], 1e-300))));
  let z = [0, 1, 2].map(() => new Float64Array(n));
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) for (let t = 0; t < n; t++) z[k][t] += vm[k][j] * (x[j][t] - mu[j]);
  return { z, vm, eg };
}
function symDecor9(w) {                  // 行どうしを直交させる：W ← (W·Wᵀ)^(−1/2)·W
  let eg = symEig(matMul(w, matT(w))), inv = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) inv[i][j] += (eg.vec[k][i] * eg.vec[k][j]) / Math.sqrt(Math.max(eg.val[k], 1e-300));
  return matMul(inv, w);
}
function icaInit9(seed) { rngPush(2000 + seed); let w = []; for (let i = 0; i < 3; i++) w.push([randn(), randn(), randn()]); rngPop(); return symDecor9(w); }
function icaIter9(w, z) {                // 1 回のくり返し：w ← E[z·g(wᵀz)] − E[g′(wᵀz)]·w（g = tanh）を 3 行ぶん、そのあと直交させる
  let n = z[0].length, nw = [];
  for (let i = 0; i < 3; i++) {
    let a0 = 0, a1 = 0, a2 = 0, gp = 0;
    for (let t = 0; t < n; t++) {
      let u = w[i][0] * z[0][t] + w[i][1] * z[1][t] + w[i][2] * z[2][t], g = Math.tanh(u);
      a0 += z[0][t] * g; a1 += z[1][t] * g; a2 += z[2][t] * g; gp += 1 - g * g;
    }
    nw.push([(a0 - gp * w[i][0]) / n, (a1 - gp * w[i][1]) / n, (a2 - gp * w[i][2]) / n]);
  }
  nw = symDecor9(nw);
  let ch = 0; for (let i = 0; i < 3; i++) ch = Math.max(ch, 1 - Math.abs(vecDot(nw[i], w[i])));
  return { w: nw, change: ch };          // change：向きがどれだけ変わったか（0 なら止まった）
}
function icaOut9(w, z) { let y = [0, 1, 2].map(() => new Float64Array(z[0].length)); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let t = 0; t < y[i].length; t++) y[i][t] += w[i][j] * z[j][t]; return y; }
function icaRun9(z, seed, maxIter) { let w = icaInit9(seed), k = 0; for (; k < maxIter; k++) { let r = icaIter9(w, z); w = r.w; if (r.change < 1e-10) break; } return { w, iters: k }; }
function matchCorr9(y, s) {              // 成分 i と源 j の相関の大きさ。源ごとに、いちばん似ている成分をさがす
  let c = y.map((yi) => s.map((sj) => Math.abs(corrOf(yi, sj)))), pick = [0, 1, 2].map((j) => argMax(c.map((r) => r[j])));
  return { c, pick, worst: Math.min(...pick.map((i, j) => c[i][j])), distinct: new Set(pick).size === 3 };
}
function kurtOf9(a) { let m = meanOf(a), v = varOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) ** 4; return s / a.length / (v * v) - 3; }   // 尖度 − 3（正規分布なら 0）

function draw() {
  nightBg();
  hudTitle('混ざった信号を分ける：独立成分分析（ICA）', 'スペース 分け直す（別の初期値から）　N 混ざり方を変える　↑↓ くり返しの速さ　R 最初から　信号はすべて合成');
  if (!done9 && frameCount % every9 === 0) {
    let r = icaIter9(rotW9, wh9.z); rotW9 = r.w; iter9++; refreshOut();
    if (r.change < 1e-9 || iter9 >= 60) done9 = true;
  }
  let cw = Math.min(360, (width - 160) / 3), cx = [40, 40 + cw + 40, 40 + 2 * (cw + 40)], n = 8 * FS;
  let heads = ['電極の信号（混ざっている）', 'ICA が取り出した成分（くり返し ' + iter9 + ' 回' + (done9 ? '・止まった' : '') + '）', '本当の源（ICA は知らない）'];
  for (let c = 0; c < 3; c++) note(heads[c], cx[c], 112, INK, 14);
  for (let i = 0; i < 3; i++) {
    let y = 168 + i * 82;
    for (let c = 0; c < 3; c++) { stroke(...LINEC); strokeWeight(1); line(cx[c], y, cx[c] + cw, y); }
    traceRow(obs9[i], cx[0], y, cw, 4, INK, 1.2, 0, n); note(ELEC_NAMES9[i], cx[0], y - 30, DIMC, 12);
    let j = match9.pick.indexOf(i), col = j >= 0 && match9.c[i][j] > 0.9 ? BAND_COL[[2, 3, 4][j]] : DIMC;   // 源に似てきたら、その源の色に
    traceRow(outs9[i], cx[1], y, cw, 1 / 7, col, 1.2, 0, n); note('成分 ' + (i + 1), cx[1], y - 30, DIMC, 12);
    traceRow(srcs9[i], cx[2], y, cw, rmsOf(srcs9[i]) / 7, BAND_COL[[2, 3, 4][i]], 1.2, 0, n); note(SRC_NAMES9[i], cx[2], y - 30, BAND_COL[[2, 3, 4][i]], 12);
  }
  scaleBar(cx[0] + 4, 400, 100, 4, 1, cw / 8);
  note('横は 8 秒ぶん。成分と源は大きさをそろえて表示', cx[1], 400, DIMC, 12);
  // ---- 左下：混ざり方
  let ty = 462;
  note('混ざり方 A（電極 = A × 源）' + (mixSeed9 ? '　種 ' + mixSeed9 : ''), cx[0], ty, INK, 14);
  for (let j = 0; j < 3; j++) note(['α', 'まばたき', '筋電'][j], cx[0] + 120 + j * 72, ty + 26, BAND_COL[[2, 3, 4][j]], 12);
  for (let i = 0; i < 3; i++) { note(ELEC_NAMES9[i].split('（')[0], cx[0], ty + 50 + i * 24, DIMC, 13); for (let j = 0; j < 3; j++) note(fmtN(mixA9[i][j], 2), cx[0] + 120 + j * 72, ty + 50 + i * 24, INK, 13); }
  note('白色化のあとは、残りは「回転」だけ。', cx[0], ty + 140, DIMC, 13);
  note('相関 0 にしただけ（PCA）では、まだ混ざっている', cx[0], ty + 160, DIMC, 13);
  note('tanh を使って「ガウスらしくない向き」へ回す', cx[0], ty + 180, DIMC, 13);
  // ---- まん中下：成分と源の相関
  note('成分と源の相関の大きさ |r|（1 に近い = 同じ波形）', cx[1], ty, INK, 14);
  let cs = 62, mx0 = cx[1] + 70, my0 = ty + 36;
  for (let j = 0; j < 3; j++) { noStroke(); fill(...BAND_COL[[2, 3, 4][j]]); textSize(12); textAlign(CENTER, BASELINE); text(['α', 'まばたき', '筋電'][j], mx0 + j * cs + cs / 2, my0 - 6); }
  for (let i = 0; i < 3; i++) {
    note('成分 ' + (i + 1), cx[1], my0 + i * cs + cs / 2 + 4, DIMC, 13);
    for (let j = 0; j < 3; j++) {
      let v = match9.c[i][j]; stroke(...NIGHT); strokeWeight(2); fill(30 + 148 * v, 33 + 127 * v, 62 + 193 * v); rect(mx0 + j * cs, my0 + i * cs, cs, cs, 4);
      noStroke(); fill(...(v > 0.6 ? NIGHT : INK)); textSize(15); textAlign(CENTER, CENTER); text(fmtN(v, 2), mx0 + j * cs + cs / 2, my0 + i * cs + cs / 2);
    }
  }
  note('どの行にも、どの列にも、大きい数が 1 つずつ → 分けられた', cx[1], my0 + 3 * cs + 26, DIMC, 13);
  note('（成分の順番と符号は、初期値によって変わる）', cx[1], my0 + 3 * cs + 46, DIMC, 13);
  // ---- 右下：くり返しで相関が上がるようす
  let g = { x: cx[2] + 36, y: ty + 22, w: cw - 46, h: 170, x0: 0, x1: Math.max(10, hist9.length - 1), y0: 0, y1: 1 };
  plotAxes(g, 'くり返しの回数', '3 つの源のうち、いちばん分けにくい源の |r|', [0, g.x1], [0, 0.5, 1]);
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0.95), g.x + g.w, gY(g, 0.95));
  drawCurve(g, hist9, ORANGE, 2.5);
  note('今 ' + fmtN(match9.worst, 3) + (done9 ? '　（回転が動かなくなったので終わり）' : ''), g.x, g.y + g.h + 58, INK, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { initSeed9++; restartIca(); }
  if (key === 'n' || key === 'N') { mixSeed9++; newProblem(); }
  if (key === UP_ARROW) every9 = Math.max(2, every9 - 4);
  if (key === DOWN_ARROW) every9 = Math.min(40, every9 + 4);
  if (key === 'r' || key === 'R') { mixSeed9 = 0; initSeed9 = 1; every9 = 12; newProblem(); }
  return false;
}

// やってみよう
// 1. スペースで何度か分け直そう。成分 1〜3 と源の対応（順番）や波形の上下（符号）は、毎回同じ？
// 2. N で混ざり方を変えても分けられる？ 電極の波形を見て、自分の目で 3 つの源を言い当てられる？
// 3. くり返し 0 回（白色化しただけ）のとき、相関の表はどうなっている？ 何回くらいで分かれる？
// 4. ★ makeSources9 の筋電の (on ? 20 : 2) を 8 にして、いつも同じ大きさのノイズにすると？（ガウスらしい源が 2 つになる）

// ---- 自己テスト（合成した信号だけ。乱数の位置は rngPush / rngPop で元に戻る）
function selfTest() {
  selfTestResults = [];
  let s = makeSources9(9), x = mixSignals9(MIX_START9, s), wh = whiten9(x), cz = covOf9(wh.z), okI = true;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!near(cz[i][j], i === j ? 1 : 0, 1e-9)) okI = false;
  check('白色化のあとの共分散行列は単位行列（分散 1・相関 0、誤差 1e-9 以内）', okI);
  let c0 = covOf9(x), rec = 0, tot = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let v = 0; for (let k = 0; k < 3; k++) v += wh.eg.val[k] * wh.eg.vec[k][i] * wh.eg.vec[k][j]; rec += (v - c0[i][j]) ** 2; tot += c0[i][j] ** 2; }
  check('固有値分解 E·D·Eᵀ がもとの共分散行列にもどる（相対誤差 1e-9 以内）、固有値はどれも正', Math.sqrt(rec / tot) < 1e-9 && wh.eg.val[2] > 0);
  let run = icaRun9(wh.z, 1, 100), y = icaOut9(run.w, wh.z), mt = matchCorr9(y, s);
  let wwt = matMul(run.w, matT(run.w)), okO = true;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!near(wwt[i][j], i === j ? 1 : 0, 1e-9)) okO = false;
  check('取り出した成分は、順番と符号をのぞいて本当の源と相関 0.95 以上（いちばん低いもので ' + fmtN(mt.worst, 3) + '、くり返し ' + run.iters + ' 回）。回転 W は直交行列', mt.worst > 0.95 && mt.distinct && run.iters > 0 && okO);
  let gm = matMul(matMul(run.w, wh.vm), MIX_START9), worst = 0, cols = [];
  for (let i = 0; i < 3; i++) { let ab = gm[i].map(Math.abs), k = argMax(ab), rest = Math.max(...ab.filter((v, j) => j !== k)); worst = Math.max(worst, rest / ab[k]); cols.push(k); }
  check('（分ける行列）×（混ぜる行列）は、各行・各列に大きい数が 1 つだけ（ほかはその ' + fmtN(worst, 3) + ' 倍以下、0.15 未満）', worst < 0.15 && new Set(cols).size === 3);
  let ku = s.map(kurtOf9);
  check('源の「ガウスらしくなさ」（尖度 − 3）：α ' + fmtN(ku[0], 2) + '（0 に近い）、まばたき ' + fmtN(ku[1], 1) + '・筋電 ' + fmtN(ku[2], 1) + '（1 より大きい）', Math.abs(ku[0]) < 0.6 && ku[1] > 1 && ku[2] > 1);
  let run2 = icaRun9(whiten9(mixSignals9(randomMix9(3), s)).z, 2, 100), mt2 = matchCorr9(icaOut9(run2.w, whiten9(mixSignals9(randomMix9(3), s)).z), s);
  check('混ざり方と初期値を変えても分けられる（いちばん低い相関 ' + fmtN(mt2.worst, 3) + ' > 0.95）', mt2.worst > 0.95 && mt2.distinct);
  let raw = matchCorr9(x, s);
  check('分ける前の電極の信号は、どれかの源とは相関 0.9 未満（' + fmtN(raw.worst, 2) + '）＝ まだ混ざっている', raw.worst < 0.9);
  check('同じ種なら同じ源（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', intHash(makeSources9(9)) === intHash(s) && intHash(makeSources9(10)) !== intHash(s));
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。標本化周波数 FS = 250 Hz
const FS = 250;                        // 脳波計の標本化周波数 [Hz]（1 秒に 250 点）
function bqMake(type, f0, q) {         // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過／'notch' f0 だけ消す
  let w0 = (2 * Math.PI * f0) / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  else { b0 = 1; b1 = -2 * c; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function bqStep(f, x) {                // 1 点入れて 1 点出す：y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqRun(f, arr) { bqReset(f); let o = new Float64Array(arr.length); for (let i = 0; i < arr.length; i++) o[i] = bqStep(f, arr[i]); bqReset(f); return o; }
function bqGain(f, freq) {             // 周波数 freq [Hz] での利得 |H|
  let w = (2 * Math.PI * freq) / FS, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
function bqNoiseGain(f) {              // 白色ノイズ（RMS 1）を通したときの出力の RMS = √(Σ h[n]²)（h はインパルス応答）
  let g = { b0: f.b0, b1: f.b1, b2: f.b2, a1: f.a1, a2: f.a2, x1: 0, x2: 0, y1: 0, y2: 0 }, s = 0;
  for (let n = 0; n < 6000; n++) { let h = bqStep(g, n === 0 ? 1 : 0); s += h * h; }
  return Math.sqrt(s);
}
// ---- 合成の脳波：リズム = 白色ノイズを共振するバイカッド（帯域通過）に通したもの。背景 = 1/f に近いノイズ
// （本物の記録は使わない。振幅の単位は µV）
const BAND_NAMES = ['δ', 'θ', 'α', 'β', 'γ'];
const BAND_LO = [0.5, 4, 8, 13, 30], BAND_HI = [4, 8, 13, 30, 45];   // 帯域の境目 [Hz]（教科書によって少しちがう）
const BAND_F0 = [2, 6, 10, 20, 38], BAND_Q = [1.5, 4, 6, 4, 6];      // 各リズムの中心の周波数と鋭さ Q
const BAND_COL = [[122, 150, 255], [104, 204, 222], [178, 160, 255], [255, 160, 88], [255, 118, 160]];
function rhythmNew(f0, q) { let f = bqMake('bp', f0, q); return { f, g: 1 / bqNoiseGain(f) }; }
function rhythmStep(r) { return bqStep(r.f, randn()) * r.g; }        // RMS がほぼ 1 のリズムを 1 点
function bandRhythm(b) { return rhythmNew(BAND_F0[b], BAND_Q[b]); }
function pinkNew() {                   // 1/f に近いノイズ（1 次の低域通過 3 つの和）+ 0.5 Hz の高域通過（アンプの時定数のかわり）
  let p = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 };
  let q = { s0: 0, s1: 0, s2: 0, hp: bqMake('hp', 0.5, 0.707), g: 1 }, s = 0;
  for (let n = 0; n < 20000; n++) { let h = pinkRaw(q, n === 0 ? 1 : 0); s += h * h; }
  p.g = 1 / Math.sqrt(s); return p;
}
function pinkRaw(p, w) {
  p.s0 = 0.99765 * p.s0 + w * 0.099046; p.s1 = 0.963 * p.s1 + w * 0.2965164; p.s2 = 0.57 * p.s2 + w * 1.0526913;
  return bqStep(p.hp, p.s0 + p.s1 + p.s2 + w * 0.1848);
}
function pinkStep(p) { return pinkRaw(p, randn()) * p.g; }           // RMS がほぼ 1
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
