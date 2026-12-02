// ============================================
// 05 見たことのない状況に気づく ─ ロボットが学習で見た状況（2 つの特徴：物の大きさ・すべりやすさ）からはずれた「いつもとちがう」を見つける。
// 点数 ①：マハラノビス距離 = 学習データの平均からの距離を、ばらつきの形（共分散）で割ったもの
// 点数 ②：アンサンブルのばらつき = 少しずつちがう 5 つの回帰モデル（ランダムな特徴 + リッジ回帰）の予測の標準偏差
// しきい値より点数が大きければ「異常」。しきい値を下げると見のがしは減るが、ふつうを異常とまちがえる。全部のしきい値を並べたのが ROC 曲線、その下の面積が AUC
// （分布の外で失敗すること自体はシリーズ 71 の 13、アンサンブルのばらつきのしくみはシリーズ 64 の 13 へ）
// 1 2 3 ちがい方（遠い・すき間・すぐ横）/ M 地図の点数 ① ⇔ ② / ← → しきい値 / N データを引き直す
// ============================================

const NTR5 = 300, NTE5 = 200, NENS = 5, NFEAT5 = 30, LAM5 = 0.1;   // ★ 学習データ、テスト（ふつう・異常それぞれ）、モデルの数、特徴の数、リッジの強さ
const PCTS = [0.8, 0.85, 0.9, 0.95, 0.99];  // ★ しきい値の候補（ふつうのテストデータの何 % を「ふつう」と言うか）
const KIND5 = ['遠い（ずれた場所）', 'すき間（2 つのかたまりの間）', 'すぐ横（相関の向きからはずれる）'];
let kind5 = 0, mapSc = 0, pIdx = 2, dataNo = 0, tr5 = null, mah5 = null, ens5 = [], te5 = null, sc5 = null, roc5 = null, mapBuf5 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  mapBuf5 = createGraphics(64, 48); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function sampleIn() {                     // ふつうの状況：2 つのかたまり（どちらも右上がりの相関）
  let c = rnd() < 0.5 ? [-1.7, -1.0] : [1.5, 1.0], u = randn(), w = randn();
  return [c[0] + 0.45 * u + 0.1 * w, c[1] + 0.25 * u + 0.3 * w];
}
function sampleOut(k) {                   // いつもとちがう状況
  if (k === 0) return [2.6 + 0.35 * randn(), -1.6 + 0.35 * randn()];
  if (k === 1) return [0.35 * randn(), 0.35 * randn()];
  let s = rnd() < 0.5 ? 0 : 1, c = s ? [1.5, 1.0] : [-1.7, -1.0], q = (s ? 1 : -1) * 0.6; return [c[0] - 0.49 * q + 0.15 * randn(), c[1] + 0.87 * q + 0.15 * randn()];   // かたまりのすぐ横
}
function taskY(x) { return Math.sin(1.3 * x[0]) + 0.5 * x[1] * x[1]; }   // モデルが学ぶ値（例：つかむ力の調整）
function fitMah(X) {                      // 平均と共分散（1/n）→ 逆行列
  let n = X.length, m = [0, 0]; for (let x of X) { m[0] += x[0] / n; m[1] += x[1] / n; }
  let a = 0, b = 0, c = 0; for (let x of X) { let u = x[0] - m[0], v = x[1] - m[1]; a += (u * u) / n; b += (u * v) / n; c += (v * v) / n; }
  let det = a * c - b * b; return { m, inv: [c / det, -b / det, a / det] };
}
function mahal(M, x) { let u = x[0] - M.m[0], v = x[1] - M.m[1]; return Math.sqrt(Math.max(0, M.inv[0] * u * u + 2 * M.inv[1] * u * v + M.inv[2] * v * v)); }
function tanhFeat(x, P) { let f = [1]; for (let p of P) f.push(Math.tanh(p[0] * x[0] + p[1] * x[1] + p[2])); return f; }
function fitEns(X, Y) {                   // 5 つのモデル：それぞれ、データを引き直し（ブートストラップ）、ランダムな特徴も別々
  let out = [];
  for (let e = 0; e < NENS; e++) {
    let P = []; for (let j = 0; j < NFEAT5; j++) P.push([randn() * 1.2, randn() * 1.2, randn() * 1.5]);
    let F = [], y = []; for (let i = 0; i < X.length; i++) { let k = rndInt(X.length); F.push(tanhFeat(X[k], P)); y.push(Y[k]); }
    out.push({ P, th: ridgeFit(F, y, LAM5), F, y });
  }
  return out;
}
function ensStd(E, x) { let p = E.map((m) => dotv(m.th, tanhFeat(x, m.P))), mu = meanOf(p); return Math.sqrt(meanOf(p.map((v) => (v - mu) ** 2))); }
function makeData(seed, k) {
  rngPush(seed); let tr = []; for (let i = 0; i < NTR5; i++) tr.push(sampleIn());
  let ty = tr.map((x) => taskY(x) + 0.1 * randn()), M = fitMah(tr), E = fitEns(tr, ty);
  let tin = [], tout = []; for (let i = 0; i < NTE5; i++) tin.push(sampleIn()); for (let i = 0; i < NTE5; i++) tout.push(sampleOut(k));
  rngPop(); return { tr, M, E, tin, tout };
}
function scoresFor(d) {
  let f = [(x) => mahal(d.M, x), (x) => ensStd(d.E, x)];
  return f.map((g) => ({ neg: d.tin.map(g), pos: d.tout.map(g) }));
}
function rebuild() {
  let d = makeData(500 + dataNo * 31 + kind5, kind5); tr5 = d.tr; mah5 = d.M; ens5 = d.E; te5 = d; sc5 = scoresFor(d); roc5 = sc5.map((s) => rocCurve(s.neg, s.pos)); drawMap();
}
function drawMap() {                      // 地図：選んだ点数を色の濃さで（64 × 48 のマス、変わったときだけ計算）
  let vals = [], mx = 0;
  for (let j = 0; j < 48; j++) for (let i = 0; i < 64; i++) { let x = [-4 + (i + 0.5) / 8, 3 - (j + 0.5) / 8], v = mapSc === 0 ? mahal(mah5, x) : ensStd(ens5, x); vals.push(v); }
  let s = sc5[mapSc].neg.slice().sort((a, b) => a - b); mx = s[Math.floor(0.9 * (s.length - 1))];
  mapBuf5.noStroke(); vals.forEach((v, k) => { let t = (v * v) / (v * v + 4 * mx * mx); mapBuf5.fill(BG[0] + (LILAC[0] - BG[0]) * t * 0.55, BG[1] + (LILAC[1] - BG[1]) * t * 0.55, BG[2] + (LILAC[2] - BG[2]) * t * 0.55); mapBuf5.rect(k % 64, Math.floor(k / 64), 1, 1); });
}
function thrOf(s) { let a = s.neg.slice().sort((p, q) => p - q); return a[Math.min(a.length - 1, Math.floor(PCTS[pIdx] * a.length))]; }

function draw() {
  navyBoard();
  hudTitle('見たことのない状況に気づく：マハラノビス距離とアンサンブルのばらつき、ROC 曲線と AUC', '1 2 3 ちがい方（遠い・すき間・すぐ横）　M 地図の点数 ① ⇔ ②　← → しきい値　N データを引き直す');
  let g = { x: 30, y: 120, w: 640, h: 480 }, sx = (x) => g.x + ((x + 4) / 8) * g.w, sy = (y) => g.y + ((3 - y) / 6) * g.h;
  noSmooth(); image(mapBuf5, g.x, g.y, g.w, g.h); smooth(); noFill(); stroke(...LINEC); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...INK, 90); for (let x of tr5) circle(sx(x[0]), sy(x[1]), 3);
  let scS = sc5[mapSc], th = thrOf(scS);
  let ctx = drawingContext; push(); ctx.save(); ctx.beginPath(); ctx.rect(g.x, g.y, g.w, g.h); ctx.clip();
  te5.tin.forEach((x, i) => { let flag = scS.neg[i] > th; noFill(); stroke(...(flag ? CORAL : GRN)); strokeWeight(1.5); circle(sx(x[0]), sy(x[1]), 8); });
  te5.tout.forEach((x, i) => { let flag = scS.pos[i] > th, px = sx(x[0]), py = sy(x[1]); stroke(...(flag ? AMB : CORAL)); strokeWeight(2); line(px - 4, py - 4, px + 4, py + 4); line(px - 4, py + 4, px + 4, py - 4); });
  ctx.restore(); pop();
  note('地図の色 = 点数 ' + (mapSc === 0 ? '① マハラノビス距離' : '② アンサンブルのばらつき') + '（明るい紫ほど異常っぽい）', g.x, g.y + g.h + 24, INK, 14);
  note('小さな白い点 = 学習データ　○ = ふつうのテスト（緑 = 正しく「ふつう」と言えた）', g.x, g.y + g.h + 48, DIMC, 13);
  note('× = 異常：' + KIND5[kind5] + '（黄 = 見つけた）', g.x, g.y + g.h + 70, DIMC, 13);
  note('赤みの ○ = まちがえて異常と言った、赤みの × = 見のがした', g.x, g.y + g.h + 92, DIMC, 13);
  // ---- 右：ROC 曲線
  let r = { x: 760, y: 130, w: 300, h: 300, x0: 0, x1: 1, y0: 0, y1: 1 };
  plotAxes(r, 'ふつうを異常とまちがえた割合', '異常を見つけた割合', [0, 0.5, 1], [0, 0.5, 1]);
  stroke(...DIMC); strokeWeight(1); dashLine(gX(r, 0), gY(r, 0), gX(r, 1), gY(r, 1), 4, 4);
  for (let k = 0; k < 2; k++) {
    let pts = roc5[k].map((p) => [gX(r, p.fpr), gY(r, p.tpr)]);
    stroke(...(k === 0 ? SKY : AMB)); strokeWeight(k === mapSc ? 3 : 2);
    if (k === 0) polyline(pts); else for (let i = 0; i + 1 < pts.length; i++) if (i % 2 === 0) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  let fp = scS.neg.filter((v) => v > th).length / scS.neg.length, tp = scS.pos.filter((v) => v > th).length / scS.pos.length;
  noStroke(); fill(...INK); circle(gX(r, fp), gY(r, tp), 12);
  legend(r.x + r.w + 16, r.y + 20, [[SKY, '① マハラノビス'], [AMB, '② アンサンブル', true]]);
  panelBox(760, 480, 480, 230);
  let auc = sc5.map((s, k) => [aucTrap(roc5[k]), mannWhitney(s.neg, s.pos)]);
  note('AUC（ROC の下の面積）', 776, 508, INK, 16);
  note('① マハラノビス = ' + fmtN(auc[0][0], 3) + '　（組で数えた値 ' + fmtN(auc[0][1], 3) + '）', 776, 536, SKY, 15);
  note('② アンサンブル = ' + fmtN(auc[1][0], 3) + '　（組で数えた値 ' + fmtN(auc[1][1], 3) + '）', 776, 562, AMB, 15);
  note('AUC = 異常 1 つ・ふつう 1 つを選んだとき、異常のほうが高い点数の確率', 776, 590, DIMC, 13);
  note('しきい値：ふつうの ' + Math.round(PCTS[pIdx] * 100) + '% を「ふつう」と言う高さ（白い点）', 776, 622, INK, 14);
  note('→ 異常を見つけた ' + fmtN(tp * 100, 0) + '%、ふつうをまちがえた ' + fmtN(fp * 100, 0) + '%', 776, 648, INK, 15);
  note('ちがい方：' + KIND5[kind5] + '　データ ' + (dataNo + 1) + ' 組め', 776, 680, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { kind5 = +key - 1; rebuild(); }
  if (key === 'm' || key === 'M') { mapSc = 1 - mapSc; drawMap(); }
  if (key === RIGHT_ARROW) pIdx = Math.min(PCTS.length - 1, pIdx + 1);
  if (key === LEFT_ARROW) pIdx = Math.max(0, pIdx - 1);
  if (key === 'n' || key === 'N') { dataNo++; rebuild(); }
  return false;
}

// やってみよう
// 1. 1 2 3 を順に押して、AUC をくらべよう。① が強いちがい方、② が強いちがい方はどれ？
// 2. 「すき間」では、マハラノビス距離はなぜ見のがす？（平均がどこにあるか考えよう）
// 3. しきい値を 99% にすると、まちがいは減るが見のがしは？ ロボットの安全ではどちらを優先する？
// 4. ★ NENS を 2 にすると、② の地図はどう変わる？ 10 にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let d = makeData(500, 0), sc = scoresFor(d);
  check('AUC：ROC の台形の面積 = 異常とふつうの全部の組で数えた割合（マン・ホイットニー）、① ② とも（1e-12）', sc.every((s) => near(aucTrap(rocCurve(s.neg, s.pos)), mannWhitney(s.neg, s.pos), 1e-12)));
  let s2 = sumOf(d.tr.map((x) => mahal(d.M, x) ** 2));
  check('マハラノビス距離の 2 乗を学習データ全部で足すと、ちょうど n × 次元 = ' + NTR5 * 2 + '（1e-8）', near(s2, NTR5 * 2, 1e-8));
  check('学習データの平均のマハラノビス距離は 0', near(mahal(d.M, d.M.m), 0, 1e-12));
  let m0 = d.E[0], g = ridgeGrad(m0.th, m0.F, m0.y, LAM5);
  check('アンサンブルの 1 つ（リッジ回帰）：解での損失の勾配がほぼ 0（1e-7）', Math.max(...g.map(Math.abs)) < 1e-7);
  let rc = rocCurve(sc[0].neg, sc[0].pos), mono = rc.every((p, i) => i === 0 || (p.fpr >= rc[i - 1].fpr && p.tpr >= rc[i - 1].tpr));
  check('ROC は (0, 0) から (1, 1) まで、右上へ進むだけ', mono && rc[0].fpr === 0 && rc[0].tpr === 0 && rc[rc.length - 1].fpr === 1 && rc[rc.length - 1].tpr === 1);
  check('完全に分かれていれば AUC = 1、同じ点数なら 0.5', mannWhitney([1, 2, 3], [4, 5]) === 1 && aucTrap(rocCurve([1, 2, 3], [4, 5])) === 1 && aucTrap(rocCurve([2, 2], [2, 2])) === 0.5);
  check('遠いずれは、どちらの点数でもよく見つかる（AUC > 0.9）', sc.every((s) => mannWhitney(s.neg, s.pos) > 0.9));
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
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
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな回帰：ガウス型の山（RBF）を並べた特徴 → リッジ回帰（正規方程式をコレスキー分解で解く）
function rbfFeat(x, centers, w) {       // x と各中心はどちらも数の配列（1 次元なら長さ 1）。先頭は 1（切片）
  let f = [1];
  for (let c of centers) { let d2 = 0; for (let i = 0; i < c.length; i++) d2 += (x[i] - c[i]) ** 2; f.push(Math.exp(-d2 / (2 * w * w))); }
  return f;
}
function cholSolve(A, b) {              // A（対称・正定値）x = b
  let n = b.length, L = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
  }
  let y = new Array(n).fill(0), x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
function ridgeFit(F, y, lam) {          // 損失 ½Σ(θ·f − y)² + ½λ|θ|² を最小にする θ：(FᵀF + λI) θ = Fᵀy
  let m = F[0].length, A = [], b = new Array(m).fill(0);
  for (let i = 0; i < m; i++) A.push(new Array(m).fill(0));
  for (let r = 0; r < F.length; r++) for (let i = 0; i < m; i++) { b[i] += F[r][i] * y[r]; for (let j = 0; j < m; j++) A[i][j] += F[r][i] * F[r][j]; }
  for (let i = 0; i < m; i++) A[i][i] += lam;
  return cholSolve(A, b);
}
function ridgeGrad(th, F, y, lam) {     // その損失の勾配（解では 0 になるはず）
  let g = th.map((v) => lam * v);
  for (let r = 0; r < F.length; r++) { let e = dotv(th, F[r]) - y[r]; for (let i = 0; i < th.length; i++) g[i] += e * F[r][i]; }
  return g;
}
function dotv(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
// ---- ROC 曲線と AUC：しきい値を下げていき、「異常を異常と言えた割合」と「ふつうを異常とまちがえた割合」を数える
function rocCurve(neg, pos) {           // 点数が大きいほど「異常っぽい」。戻り値 [{fpr, tpr, thr}]（(0,0) から (1,1) まで）
  let all = neg.map((s) => [s, 0]).concat(pos.map((s) => [s, 1])).sort((a, b) => b[0] - a[0]);
  let pts = [{ fpr: 0, tpr: 0, thr: Infinity }], fp = 0, tp = 0;
  for (let i = 0; i < all.length; i++) {
    if (all[i][1]) tp++; else fp++;
    if (i === all.length - 1 || all[i + 1][0] !== all[i][0]) pts.push({ fpr: fp / neg.length, tpr: tp / pos.length, thr: all[i][0] });   // 同じ点数はまとめて
  }
  return pts;
}
function aucTrap(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += (pts[i].fpr - pts[i - 1].fpr) * (pts[i].tpr + pts[i - 1].tpr) / 2; return s; }   // 台形の面積の和
function mannWhitney(neg, pos) {        // 異常 1 つ・ふつう 1 つを組にして、異常のほうが点数が高い割合（同点は 1/2）
  let c = 0; for (let p of pos) for (let n of neg) c += p > n ? 1 : p === n ? 0.5 : 0;
  return c / (neg.length * pos.length);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
