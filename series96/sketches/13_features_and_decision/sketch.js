// ============================================
// 13 特徴量と判別 ─ 波形そのものではなく、波形から取り出した数（特徴量）で 2 種類を見分ける。
// 筋電図の模型を 2 種類（A：疲れていない筋、B：疲れた筋。疲れると振幅が少し増え、低い周波数へ寄る という傾向の模型）100 本ずつ合成し、
// RMS・平均周波数・ゼロ交差数を計算して散布図に置く。フィッシャーの線形判別で 1 本の軸に射影し、しきい値を動かすと
// 「B を B と言えた割合（感度）」と「A を B とまちがえた割合」が動く。しきい値を全部ためした曲線が ROC 曲線、その下の面積が AUC
// ← → しきい値　X / Y 軸の特徴量を変える　クリック その 1 本の波形を見る　↑↓ 2 種類の差　N 乱数の種　S 画像を保存
// ============================================

const FS13 = 1000, LEN13 = 256, NPER13 = 100;   // ★ サンプリング周波数（Hz）、1 本の長さ（点）、1 種類あたりの本数
const FEAT13 = ['RMS（mV）', '平均周波数（Hz）', 'ゼロ交差数（回 / 秒）'];
let fx13 = 0, fy13 = 1, sep13 = 1, seed13 = 1, data13 = [], lda13 = null, roc13 = null, thr13 = 0, pick13 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  rebuild13(true);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeSeg13(cls, sep) {            // 1 本を合成（mV）。sep = 2 種類の差の大きさ（0 なら同じ分布）。乱数を引く順：大きさ → 中心周波数 → 雑音
  let a = 0.22 * Math.exp(0.28 * randn()) * (cls ? 1 + 0.55 * sep : 1), fc = (cls ? 110 - 22 * sep : 110) + 14 * randn(), w = new Float64Array(LEN13 + 200);
  for (let i = 0; i < w.length; i++) w[i] = randn();
  let y = bqRun(bqMake('bp', FS13, clampv(fc, 40, 300), 0.9), bqRun(bqMake('hp', FS13, 20, 0.707), w)).slice(200);   // 最初の 200 点（フィルタの立ち上がり）は捨てる
  unitRms(y); for (let i = 0; i < LEN13; i++) y[i] *= a;
  return y;
}
function featRms(x) { return rmsOf(x); }
function featMeanFreq(x, fs) {            // 平均周波数 = Σ f·P(f) ÷ Σ P(f)（直流はのぞく）
  let p = periodogram(x, 0, x.length, fs, null), s = 0, t = 0; for (let k = 1; k < p.length; k++) { s += ((k * fs) / x.length) * p[k]; t += p[k]; }
  return t > 0 ? s / t : 0;
}
function featZeroCross(x, fs) { let c = 0; for (let i = 1; i < x.length; i++) if ((x[i - 1] < 0) !== (x[i] < 0)) c++; return (c * fs) / (x.length - 1); }   // 符号が変わった回数 ÷ 時間
function features13(x) { return [featRms(x), featMeanFreq(x, FS13), featZeroCross(x, FS13)]; }
function makeData13(seed, sep, nPer) {
  rngPush(1300 + seed); let out = [];
  for (let c = 0; c < 2; c++) for (let i = 0; i < nPer; i++) { let x = makeSeg13(c, sep); out.push({ cls: c, x, f: features13(x) }); }
  rngPop(); return out;
}
function fisher2(pts) {                   // フィッシャーの線形判別（2 次元）：w = Sw⁻¹ (mB − mA)。pts = [{ u, v, cls }]。軸ごとに標準偏差でそろえてから計算
  let n = pts.length, mu = meanOf(pts.map((p) => p.u)), mv = meanOf(pts.map((p) => p.v));
  let su = Math.sqrt(meanOf(pts.map((p) => (p.u - mu) ** 2))) || 1, sv = Math.sqrt(meanOf(pts.map((p) => (p.v - mv) ** 2))) || 1;
  let z = pts.map((p) => ({ a: (p.u - mu) / su, b: (p.v - mv) / sv, cls: p.cls })), m = [[0, 0], [0, 0]], cnt = [0, 0], S = [1e-9, 0, 1e-9];
  for (let q of z) { m[q.cls][0] += q.a; m[q.cls][1] += q.b; cnt[q.cls]++; }
  for (let c = 0; c < 2; c++) { m[c][0] /= Math.max(1, cnt[c]); m[c][1] /= Math.max(1, cnt[c]); }
  for (let q of z) { let da = q.a - m[q.cls][0], db = q.b - m[q.cls][1]; S[0] += da * da; S[1] += da * db; S[2] += db * db; }
  let det = S[0] * S[2] - S[1] * S[1], d0 = m[1][0] - m[0][0], d1 = m[1][1] - m[0][1], wa = (S[2] * d0 - S[1] * d1) / det, wb = (-S[1] * d0 + S[0] * d1) / det, nr = Math.hypot(wa, wb) || 1;
  wa /= nr; wb /= nr;
  return { mu, mv, su, sv, wa, wb, score: (u, v) => (wa * (u - mu)) / su + (wb * (v - mv)) / sv, n };
}
function rocCurve(scores, labels) {       // しきい値を高いほうから下げていく。点 = [まちがえて B と言った割合, 感度]。同じ点数はまとめて動かす
  let idx = scores.map((s, i) => i).sort((i, j) => scores[j] - scores[i] || i - j), P = labels.filter((l) => l === 1).length, Nn = labels.length - P, tp = 0, fp = 0, pts = [[0, 0]], ths = [Infinity];
  for (let k = 0; k < idx.length; k++) {
    if (labels[idx[k]] === 1) tp++; else fp++;
    if (k === idx.length - 1 || scores[idx[k + 1]] !== scores[idx[k]]) { pts.push([Nn ? fp / Nn : 0, P ? tp / P : 0]); ths.push(scores[idx[k]]); }
  }
  let auc = 0; for (let k = 1; k < pts.length; k++) auc += ((pts[k][0] - pts[k - 1][0]) * (pts[k][1] + pts[k - 1][1])) / 2;   // 台形の面積
  return { pts, ths, auc };
}
function aucByPairs(scores, labels) {     // AUC のもう 1 つの意味：B から 1 本、A から 1 本選んだとき、B の点数のほうが高い割合（同点は半分）
  let s = 0, c = 0; for (let i = 0; i < scores.length; i++) if (labels[i] === 1) for (let j = 0; j < scores.length; j++) if (labels[j] === 0) { s += scores[i] > scores[j] ? 1 : scores[i] === scores[j] ? 0.5 : 0; c++; }
  return c ? s / c : 0;
}
function confusion(scores, labels, thr) { let tp = 0, fp = 0, fn = 0, tn = 0; for (let i = 0; i < scores.length; i++) { let say = scores[i] >= thr; if (labels[i] === 1) say ? tp++ : fn++; else say ? fp++ : tn++; } return { tp, fp, fn, tn }; }
function rebuild13(newData) {
  if (newData) { data13 = makeData13(seed13, sep13, NPER13); pick13 = 0; }
  lda13 = fisher2(data13.map((d) => ({ u: d.f[fx13], v: d.f[fy13], cls: d.cls })));
  for (let d of data13) d.s = lda13.score(d.f[fx13], d.f[fy13]);
  roc13 = rocCurve(data13.map((d) => d.s), data13.map((d) => d.cls));
  thr13 = clampv(thr13, -4, 4);
}
function range13(k) { let lo = Infinity, hi = -Infinity; for (let d of data13) { lo = Math.min(lo, d.f[k]); hi = Math.max(hi, d.f[k]); } let p = 0.08 * (hi - lo || 1); return [lo - p, hi + p]; }
function nice13(lo, hi) { let st = Math.pow(10, Math.floor(Math.log10((hi - lo) / 3))), m = (hi - lo) / st, q = m > 15 ? 5 : m > 6 ? 2 : 1, out = []; for (let v = Math.ceil(lo / (q * st)) * q * st; v <= hi; v += q * st) out.push(+v.toPrecision(6)); return out; }

function draw() {
  screenBg();
  hudTitle('特徴量と判別：波形 → 数 → 直線で分ける → ROC 曲線', '← → しきい値　X / Y 軸の特徴量　クリック その波形を見る　↑↓ 2 種類の差 = ' + fmtN(sep13, 2) + '　N 乱数の種 = ' + seed13 + '　S 画像を保存　（主成分分析・クラスタリングはシリーズ 60・61）');
  let rx = range13(fx13), ry = range13(fy13), g = { x: 80, y: 130, w: 520, h: 400, x0: rx[0], x1: rx[1], y0: ry[0], y1: ry[1] };
  plotAxes(g, FEAT13[fx13], FEAT13[fy13], nice13(rx[0], rx[1]), nice13(ry[0], ry[1]));
  note('● A 疲れていない筋（模型）', 300, 122, CYAN, 13); note('● B 疲れた筋（模型）', 470, 122, AMBER, 13);
  // 判別の境界：score(u, v) = thr13 の直線を、枠の中だけ描く
  let L = lda13, seg = [];
  for (let k = 0; k <= 200; k++) { let u = rx[0] + ((rx[1] - rx[0]) * k) / 200, v = L.mv + (L.sv * (thr13 - (L.wa * (u - L.mu)) / L.su)) / (Math.abs(L.wb) < 1e-9 ? 1e-9 : L.wb); if (v >= ry[0] && v <= ry[1]) seg.push([gX(g, u), gY(g, v)]); }
  if (seg.length < 2) for (let k = 0; k <= 200; k++) { let v = ry[0] + ((ry[1] - ry[0]) * k) / 200, u = L.mu + (L.su * (thr13 - (L.wb * (v - L.mv)) / L.sv)) / (Math.abs(L.wa) < 1e-9 ? 1e-9 : L.wa); if (u >= rx[0] && u <= rx[1]) seg.push([gX(g, u), gY(g, v)]); }
  stroke(...INK); strokeWeight(1.5); polyline(seg);
  for (let i = 0; i < data13.length; i++) { let d = data13[i], c = d.cls ? AMBER : CYAN, wrong = (d.s >= thr13) !== (d.cls === 1); noStroke(); fill(c[0], c[1], c[2], wrong ? 255 : 150); circle(gX(g, d.f[fx13]), gY(g, d.f[fy13]), i === pick13 ? 12 : 7); if (wrong) { noFill(); stroke(...ROSE); strokeWeight(1.2); circle(gX(g, d.f[fx13]), gY(g, d.f[fy13]), 12); } }
  note('白い線 = 判別の境界（線より B の側を「B」と言う）。赤い輪 = まちがい', 80, 590, DIMC, 13);
  // ---- 左下：選んだ 1 本の波形
  let d = data13[pick13], gW = { x: 80, y: 630, w: 520, h: 90, x0: 0, x1: LEN13, y0: -0.9, y1: 0.9 };
  plotAxes(gW, '時間（ms）', 'クリックした 1 本（' + (d.cls ? 'B' : 'A') + '）：RMS ' + fmtN(d.f[0], 3) + ' mV　平均周波数 ' + fmtN(d.f[1], 0) + ' Hz　ゼロ交差 ' + fmtN(d.f[2], 0) + ' 回/秒', [0, 100, 200], [-0.5, 0, 0.5]);
  drawTrace(gW, d.x, d.cls ? AMBER : CYAN, 1.2, 0, LEN13, 1, 0);
  // ---- 右上：射影した点数のヒストグラム
  let gH = { x: 690, y: 130, w: 530, h: 170, x0: -4, x1: 4, y0: 0, y1: 1 }, bins = 32, hA = new Array(bins).fill(0), hB = new Array(bins).fill(0), top = 1;
  for (let q of data13) { let b = Math.floor(((q.s + 4) / 8) * bins); if (b >= 0 && b < bins) (q.cls ? hB : hA)[b]++; }
  for (let b = 0; b < bins; b++) top = Math.max(top, hA[b], hB[b]); gH.y1 = top * 1.15;
  plotAxes(gH, '判別の点数（境界に垂直な向きへの射影）', '点数ごとの本数', [-4, -2, 0, 2, 4], [0, Math.round(top / 2), top]);
  for (let b = 0; b < bins; b++) { let x1 = gX(gH, -4 + (8 * b) / bins), bw = gH.w / bins; noStroke(); fill(CYAN[0], CYAN[1], CYAN[2], 150); rect(x1, gY(gH, hA[b]), bw / 2 - 1, gH.y + gH.h - gY(gH, hA[b])); fill(AMBER[0], AMBER[1], AMBER[2], 170); rect(x1 + bw / 2, gY(gH, hB[b]), bw / 2 - 1, gH.y + gH.h - gY(gH, hB[b])); }
  stroke(...INK); strokeWeight(1.5); line(gX(gH, thr13), gH.y, gX(gH, thr13), gH.y + gH.h); note('しきい値 ' + fmtN(thr13, 2), Math.min(gX(gH, thr13) + 6, gH.x + gH.w - 90), gH.y + 14, INK, 12);
  // ---- 右下：ROC 曲線と数
  let gR = { x: 690, y: 380, w: 250, h: 250, x0: 0, x1: 1, y0: 0, y1: 1 }, cf = confusion(data13.map((q) => q.s), data13.map((q) => q.cls), thr13);
  plotAxes(gR, 'A を「B」とまちがえた割合', 'ROC 曲線：感度（B を「B」と言えた割合）', [0, 0.5, 1], [0, 0.5, 1]);
  stroke(...LINEC); strokeWeight(1); line(gX(gR, 0), gY(gR, 0), gX(gR, 1), gY(gR, 1));
  stroke(...GREEN); strokeWeight(2); polyline(roc13.pts.map((p) => [gX(gR, p[0]), gY(gR, p[1])]));
  let sens = cf.tp / Math.max(1, cf.tp + cf.fn), fpr = cf.fp / Math.max(1, cf.fp + cf.tn);
  noStroke(); fill(...INK); circle(gX(gR, fpr), gY(gR, sens), 10);
  let tx = 975;
  note('AUC（曲線の下の面積）= ' + fmtN(roc13.auc, 3), tx, 400, GREEN, 16);
  note('0.5 = でたらめ、1 = 完全に分かれる', tx, 422, DIMC, 12);
  note('今のしきい値での数（全 ' + data13.length + ' 本）', tx, 462, INK, 13);
  note('B を「B」 ' + cf.tp + '　　B を「A」 ' + cf.fn, tx, 486, AMBER, 13);
  note('A を「B」 ' + cf.fp + '　　A を「A」 ' + cf.tn, tx, 508, CYAN, 13);
  note('感度 = ' + fmtN(100 * sens, 1) + ' %', tx, 544, INK, 14);
  note('特異度 = ' + fmtN(100 * (1 - fpr), 1) + ' %', tx, 568, INK, 14);
  note('正解率 = ' + fmtN((100 * (cf.tp + cf.tn)) / data13.length, 1) + ' %', tx, 592, INK, 14);
  note('しきい値を下げると感度は上がるが、まちがって「B」と言う数も増える。', 690, 690, DIMC, 13);
  note('どこに置くかは、何に使うかで決める', 690, 712, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let rx = range13(fx13), ry = range13(fy13), g = { x: 80, y: 130, w: 520, h: 400, x0: rx[0], x1: rx[1], y0: ry[0], y1: ry[1] }, best = -1, bd = 400;
  for (let i = 0; i < data13.length; i++) { let dd = (gX(g, data13[i].f[fx13]) - mouseX) ** 2 + (gY(g, data13[i].f[fy13]) - mouseY) ** 2; if (dd < bd) { bd = dd; best = i; } }
  if (best >= 0) pick13 = best;
}
function keyPressed() {
  if (key === RIGHT_ARROW) thr13 += 0.1;
  if (key === LEFT_ARROW) thr13 -= 0.1;
  if (key === 'x' || key === 'X') { fx13 = (fx13 + 1) % 3; if (fx13 === fy13) fx13 = (fx13 + 1) % 3; }
  if (key === 'y' || key === 'Y') { fy13 = (fy13 + 1) % 3; if (fy13 === fx13) fy13 = (fy13 + 1) % 3; }
  if (key === UP_ARROW) { sep13 = Math.min(2, +(sep13 + 0.25).toFixed(2)); rebuild13(true); }
  if (key === DOWN_ARROW) { sep13 = Math.max(0, +(sep13 - 0.25).toFixed(2)); rebuild13(true); }
  if (key === 'n' || key === 'N') { seed13 = (seed13 % 99) + 1; rebuild13(true); }
  if (key === 's' || key === 'S') saveCanvas('features_and_decision', 'png');
  rebuild13(false);
  return false;
}

// やってみよう
// 1. ↓ で「2 種類の差」を 0 にしよう。AUC はいくつになる？ 散布図はどう見える？
// 2. X・Y で特徴量の組を変えよう。平均周波数とゼロ交差数の組だと、点はどう並ぶ？ なぜ？（似た情報を持つ特徴量）
// 3. 感度を 95 % 以上にしたい。しきい値をどこに置く？ そのとき A を「B」とまちがえる割合は？
// 4. ★ features13 に自分の特徴量（たとえば 山から谷までの大きさ）を足して、FEAT13 に名前を足そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let n = 1000, sn = new Float64Array(n); for (let i = 0; i < n; i++) sn[i] = 0.8 * Math.sin((2 * Math.PI * 50 * i) / 1000 + 0.3);
  check('正弦波（振幅 0.8、50 Hz、1 秒）：RMS = 0.8/√2、ゼロ交差 = 100 ± 1 回 / 秒', near(featRms(sn), 0.8 / Math.SQRT2, 1e-9) && near(featZeroCross(sn, 1000), 100, 1.2));
  let s2 = new Float64Array(256); for (let i = 0; i < 256; i++) s2[i] = Math.sin((2 * Math.PI * 32 * i) / 256);
  check('32 周期ちょうどの正弦波の平均周波数 = 32 × fs / 256 = 125 Hz', near(featMeanFreq(s2, 1000), 125, 1e-6));
  let same = makeData13(3, 0, 200), ss = same.map((d) => d.f[0]), ls = same.map((d) => d.cls), a0 = rocCurve(ss, ls).auc;
  check('2 種類が同じ分布（差 0、200 本ずつ）なら AUC ≈ 0.5（' + fmtN(a0, 3) + '、± 0.08）', near(a0, 0.5, 0.08));
  let far = makeData13(5, 2, 100), lf = far.map((d) => d.cls), L = fisher2(far.map((d) => ({ u: d.f[0], v: d.f[1], cls: d.cls }))), sf = far.map((d) => L.score(d.f[0], d.f[1])), rf = rocCurve(sf, lf);
  check('はっきり差をつける（差 2）と AUC > 0.95（' + fmtN(rf.auc, 3) + '）', rf.auc > 0.95 && rf.auc <= 1);
  check('台形で求めた面積 = 「B の点数が A より高い組の割合」（差 < 1e-12）', near(rf.auc, aucByPairs(sf, lf), 1e-12) && near(a0, aucByPairs(ss, ls), 1e-12));
  let mono = true; for (let k = 1; k < rf.pts.length; k++) if (rf.pts[k][0] < rf.pts[k - 1][0] || rf.pts[k][1] < rf.pts[k - 1][1]) mono = false;
  let last = rf.pts[rf.pts.length - 1];
  check('ROC 曲線は (0, 0) から (1, 1) まで、右か上にしか進まない', mono && rf.pts[0][0] === 0 && rf.pts[0][1] === 0 && last[0] === 1 && last[1] === 1 && rf.pts.length > 20);
  let cf = confusion(sf, lf, 0.2), onCurve = rf.pts.some((p) => near(p[0], cf.fp / 100, 1e-12) && near(p[1], cf.tp / 100, 1e-12));
  check('しきい値で数えた 4 つの数の合計 = 200 本、その点は ROC 曲線の上にある', cf.tp + cf.fp + cf.fn + cf.tn === 200 && cf.tp + cf.fn === 100 && onCurve);
  let mA = meanOf(sf.filter((v, i) => lf[i] === 0)), mB = meanOf(sf.filter((v, i) => lf[i] === 1));
  check('線形判別：B の点数の平均 > A の点数の平均。同じ種なら同じデータ', mB > mA + 1 && intHash(far.map((d) => d.f)) === intHash(makeData13(5, 2, 100).map((d) => d.f)) && intHash(far.map((d) => d.f)) !== intHash(makeData13(6, 2, 100).map((d) => d.f)));
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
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
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 2 次の IIR フィルタ（バイカッド）。係数は RBJ の式。y[n] = b0·x[n] + b1·x[n−1] + b2·x[n−2] − a1·y[n−1] − a2·y[n−2]
function bqMake(kind, fs, f0, Q) {     // kind = 'lp' ローパス / 'hp' ハイパス / 'bp' バンドパス（山の高さ 1）/ 'notch' ノッチ
  let w = (2 * Math.PI * f0) / fs, cw = Math.cos(w), al = Math.sin(w) / (2 * Q), b0, b1, b2, a0 = 1 + al;
  if (kind === 'lp') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
  else if (kind === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; }
  else if (kind === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1; b1 = -2 * cw; b2 = 1; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - al) / a0 };
}
function bqRun(c, x, warm) {           // 1 サンプルずつ計算（転置直接形 II）。warm = true なら、x[0] がずっと続いていたものとして始める
  let n = x.length, y = new Float64Array(n), z1 = 0, z2 = 0;
  if (warm && n) { let g = (c.b0 + c.b1 + c.b2) / (1 + c.a1 + c.a2), y0 = g * x[0]; z1 = y0 - c.b0 * x[0]; z2 = z1 - c.b1 * x[0] + c.a1 * y0; }
  for (let i = 0; i < n; i++) { let v = x[i], o = c.b0 * v + z1; z1 = c.b1 * v - c.a1 * o + z2; z2 = c.b2 * v - c.a2 * o; y[i] = o; }
  return y;
}
function bqMag(c, f, fs) {             // 周波数 f での通しやすさ |H(f)|（上と同じ係数から計算）
  let w = (2 * Math.PI * f) / fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = c.b0 + c.b1 * c1 + c.b2 * c2, ni = -(c.b1 * s1 + c.b2 * s2), dr = 1 + c.a1 * c1 + c.a2 * c2, di = -(c.a1 * s1 + c.a2 * s2);
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di));
}
// ---- 大きさをはかる道具
function rmsOf(a, i0, n) { i0 = i0 || 0; n = n === undefined ? a.length - i0 : n; let s = 0; for (let i = i0; i < i0 + n; i++) s += a[i] * a[i]; return n > 0 ? Math.sqrt(s / n) : 0; }
function unitRms(a) { let r = rmsOf(a); if (r > 0) for (let i = 0; i < a.length; i++) a[i] /= r; return a; }
function snrDb(clean, noisy) {         // 信号対雑音比（dB）= 10·log10（きれいな信号のパワー ÷ 差のパワー）
  let ps = 0, pn = 0; for (let i = 0; i < clean.length; i++) { ps += clean[i] * clean[i]; let d = noisy[i] - clean[i]; pn += d * d; }
  return 10 * Math.log10(ps / Math.max(pn, 1e-300));
}
// ---- 高速フーリエ変換（基数 2。長さは 2 のべき）。re, im を書きかえる。X[k] = Σ x[n]·exp(−2πi·kn/N)
function fftInPlace(re, im) {
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        let ur = re[i + k], ui = im[i + k], vr = re[i + k + half] * cr - im[i + k + half] * ci, vi = re[i + k + half] * ci + im[i + k + half] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + half] = ur - vr; im[i + k + half] = ui - vi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function hannWin(n) { let w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); return w; }
function periodogram(x, i0, n, fs, win) {   // x[i0 .. i0+n) のパワースペクトル密度（片側、単位² / Hz）。長さ n/2 + 1、k 番目の周波数は k·fs/n
  let re = new Float64Array(n), im = new Float64Array(n), ws = 0;
  for (let i = 0; i < n; i++) { let w = win ? win[i] : 1; re[i] = x[i0 + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) p[k] = ((k === 0 || k === n / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (fs * ws);
  return p;
}
// ---- 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
function intHash(arrs) {
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
