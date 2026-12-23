// ============================================
// 13 遅れて来る血流の信号（BOLD）─ fMRI がはかるのは神経の電気そのものではなく、活動のあとに増える血流による信号の変化（BOLD）。
// 短い活動のあと、信号は約 5 秒おくれて山になり、そのあと少し下がって（アンダーシュート）、20〜30 秒かけて元にもどる。
// この形を血行動態応答関数（HRF）と呼ぶ。ここでは 2 つのガンマ関数の差の形 h(t) ∝ t⁵e^(−t)/5! − (1/6)·t¹⁵e^(−t)/15! を使う。
// 課題のブロック（する／休む）と HRF のたたみこみで「予想される信号」を作り、ノイズ入りのデータに当てはめて（回帰）、
// 活動の強さ β を推定する：y = β·x + 定数 + ゆっくりした変動 + ノイズ（一般線形モデル、最小 2 乗法）
// MRI そのもののしくみ（磁気共鳴）はシリーズ 102。ここは信号の時間変化だけ。データはすべて合成
// ↑↓ ノイズの大きさ　← → ブロックの長さ　N ノイズを引き直す　スペース はかり直す（1 枚ずつ）　R 最初から　S 画像を保存
// ============================================

const TR13 = 1;                          // 撮像の間隔 [秒]（1 秒に 1 枚、頭の画像をとる）
const NSCAN13 = 240;                     // ★ 撮像の枚数（240 枚 = 4 分）
const DT13 = 0.1;                        // たたみこみの時間の刻み [秒]
const AMP_TRUE13 = 1;                    // ★ 本当の活動の強さ β [%]（信号の変化率）
const DRIFT13 = 0.5;                     // ★ ゆっくりした変動（4 分で何 % ずれるか）
const BLOCKS13 = [2, 4, 8, 12, 20, 30];  // ブロックの長さの候補 [秒]（する x 秒 → 休む x 秒）
const NOISES13 = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6];   // ノイズの標準偏差の候補 [%]
let blockIx13 = 4, noiseIx13 = 2, seed13 = 1, shown13 = NSCAN13, reg13 = null, data13 = null, fit13 = null, hrfPeak13 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  hrfPeak13 = hrfPeakTime13();
  remake();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function remake() { reg13 = regressor13(BLOCKS13[blockIx13], NSCAN13); data13 = makeData13(reg13, AMP_TRUE13, NOISES13[noiseIx13], seed13); refit(); }
function refit() { fit13 = shown13 >= 12 ? glmFit13(reg13.slice(0, shown13), data13.slice(0, shown13)) : null; }

// ---- モデル（p5 の関数は使わない）
function hrf13(t) {                      // 血行動態応答関数。面積が 1 になるように 5/6 で割る（長いブロックでは、信号がちょうど β に届く）
  if (!(t > 0)) return 0;
  let e = Math.exp(-t); return ((Math.pow(t, 5) * e) / 120 - (Math.pow(t, 15) * e) / 1307674368000 / 6) / (5 / 6);   // 5! = 120、15! = 1307674368000
}
function hrfPeakTime13() { let bt = 0, bv = -1; for (let t = 0; t <= 30; t += 0.01) { let v = hrf13(t); if (v > bv) { bv = v; bt = t; } } return bt; }
function boxcar13(blockSec, tSec) { return Math.floor(tSec / blockSec + 1e-9) % 2 === 1 ? 1 : 0; }   // 休む → する → 休む → …（最初は休み）
function convolveHrf13(u) {              // u（刻み DT13）と HRF のたたみこみ：x[k] = Σ u[j]·h((k − j)·DT13)·DT13
  let nh = Math.round(32 / DT13), h = new Float64Array(nh), x = new Float64Array(u.length);
  for (let i = 0; i < nh; i++) h[i] = hrf13(i * DT13) * DT13;
  for (let j = 0; j < u.length; j++) { let a = u[j]; if (a === 0) continue; for (let i = 0; i < nh && j + i < u.length; i++) x[j + i] += a * h[i]; }
  return x;
}
function regressor13(blockSec, nscan) {  // 予想される信号（撮像ごと、TR13 秒おき）
  let per = Math.round(TR13 / DT13), u = new Float64Array(nscan * per);
  for (let j = 0; j < u.length; j++) u[j] = boxcar13(blockSec, j * DT13);
  let x = convolveHrf13(u), o = new Float64Array(nscan); for (let k = 0; k < nscan; k++) o[k] = x[k * per];
  return o;
}
function makeData13(x, amp, sd, seed) {  // データ = β·x + ゆっくりした変動（直線）+ ノイズ（白色。本物のノイズはもっと複雑）
  rngPush(1300 + seed); let y = new Float64Array(x.length);
  for (let k = 0; k < x.length; k++) y[k] = amp * x[k] + (DRIFT13 * k) / x.length + sd * randn();
  rngPop(); return y;
}
function glmFit13(x, y) {                // 最小 2 乗法：説明変数は [x, 1, 時間]。正規方程式 (XᵀX)·b = Xᵀy を解く
  let n = x.length, xtx = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], xty = [0, 0, 0];
  for (let k = 0; k < n; k++) { let r = [x[k], 1, k / n]; for (let i = 0; i < 3; i++) { xty[i] += r[i] * y[k]; for (let j = 0; j < 3; j++) xtx[i][j] += r[i] * r[j]; } }
  let b = solveLin(xtx, xty), iv = solveLin(xtx, [1, 0, 0]); if (!b || !iv) return null;
  let rss = 0, pred = new Float64Array(n);
  for (let k = 0; k < n; k++) { pred[k] = b[0] * x[k] + b[1] + (b[2] * k) / n; rss += (y[k] - pred[k]) ** 2; }
  let s2 = rss / Math.max(1, n - 3), se = Math.sqrt(Math.max(0, s2 * iv[0]));
  return { b, pred, sd: Math.sqrt(s2), se, ratio: se > 0 ? b[0] / se : Infinity };   // ratio = β′ / 標準誤差（大きいほど「たまたまではない」）
}
function swing13(x, k0) { let a = Infinity, b = -Infinity; for (let k = k0; k < x.length; k++) { a = Math.min(a, x[k]); b = Math.max(b, x[k]); } return b - a; }   // 予想される信号のふれ幅

function draw() {
  nightBg();
  hudTitle('遅れて来る血流の信号（BOLD）：ブロックと応答関数のたたみこみ', '↑↓ ノイズの大きさ　← → ブロックの長さ　N ノイズを引き直す　スペース はかり直す（1 枚ずつ）　R 最初から　S 画像を保存');
  if (shown13 < NSCAN13) { shown13 = Math.min(NSCAN13, shown13 + 1); refit(); }
  let bs = BLOCKS13[blockIx13], gx = 80, gw = Math.min(700, width - 520), tt = [0, 60, 120, 180, 240];
  // ---- 1 段目：課題（する = 1、休む = 0）
  let g1 = { x: gx, y: 128, w: gw, h: 44, x0: 0, x1: NSCAN13, y0: -0.1, y1: 1.2 };
  plotAxes(g1, '', '課題のブロック（する ' + bs + ' 秒 → 休む ' + bs + ' 秒）', [], [0, 1]);
  let bx = [], bv = []; for (let t = 0; t <= NSCAN13; t += 0.5) { bx.push(t); bv.push(boxcar13(bs, t)); }
  drawCurve(g1, bv, ORANGE, 2, bx);
  // ---- 2 段目：予想される信号 x = ブロック ⊛ HRF
  let g2 = { x: gx, y: 222, w: gw, h: 90, x0: 0, x1: NSCAN13, y0: -0.25, y1: 1.2 }, ts = []; for (let k = 0; k < NSCAN13; k++) ts.push(k * TR13);
  plotAxes(g2, '', '予想される信号 x（ブロックと HRF のたたみこみ。活動の強さ 1 % のとき）', [], [0, 1]);
  stroke(...LINEC); strokeWeight(1); line(g2.x, gY(g2, 0), g2.x + g2.w, gY(g2, 0));
  drawCurve(g2, reg13, LAV, 2, ts);
  // ---- 3 段目：データと当てはめ
  let ym = 1.2; for (let k = 0; k < NSCAN13; k++) ym = Math.max(ym, Math.abs(data13[k]));
  ym = Math.ceil(ym * 2.2) / 2; let g3 = { x: gx, y: 362, w: gw, h: 290, x0: 0, x1: NSCAN13, y0: -ym / 2, y1: ym };
  plotAxes(g3, '時間 [秒]（1 秒に 1 枚）', 'はかった信号の変化 [%]（点）と、当てはめた線', tt, [-ym / 2, 0, ym]);
  stroke(...LINEC); strokeWeight(1); line(g3.x, gY(g3, 0), g3.x + g3.w, gY(g3, 0));
  noStroke(); fill(...TEAL); for (let k = 0; k < shown13; k++) ellipse(gX(g3, ts[k]), gY(g3, data13[k]), 4, 4);
  if (fit13) drawCurve(g3, fit13.pred, INK, 2, ts.slice(0, shown13));
  legend(gx + 12, g3.y + 16, [[TEAL, 'データ（' + shown13 + ' 枚）'], [INK, '当てはめ：β′·x + 定数 + 直線']]);
  // ---- 右：HRF
  let hx = gx + gw + 90, g4 = { x: hx, y: 128, w: Math.max(240, width - hx - 50), h: 184, x0: 0, x1: 30, y0: -0.06, y1: 0.24 };
  plotAxes(g4, '活動からの時間 [秒]', '応答関数 HRF（一瞬の活動への応答）', [0, 5, 10, 15, 20, 30], [0, 0.2]);
  stroke(...LINEC); strokeWeight(1); line(g4.x, gY(g4, 0), g4.x + g4.w, gY(g4, 0));
  let hx2 = [], hv = []; for (let t = 0; t <= 30; t += 0.1) { hx2.push(t); hv.push(hrf13(t)); }
  drawCurve(g4, hv, LAV, 2.5, hx2);
  stroke(...ORANGE); strokeWeight(1.5); line(gX(g4, hrfPeak13), g4.y + 14, gX(g4, hrfPeak13), g4.y + g4.h);
  note('山は ' + fmtN(hrfPeak13, 1) + ' 秒後', gX(g4, hrfPeak13) + 6, g4.y + 18, ORANGE, 13);
  note('アンダーシュート', gX(g4, 12), gY(g4, -0.02) + 20, DIMC, 12);
  // ---- 右下：推定の結果
  let ty = 392;
  note('本当の活動の強さ β = ' + fmtN(AMP_TRUE13, 2) + ' %（モデルで決めた値）', hx, ty, INK, 14);
  if (fit13) {
    note('推定 β′ = ' + fmtN(fit13.b[0], 3) + ' %　± ' + fmtN(fit13.se, 3) + '（標準誤差）', hx, ty + 28, ORANGE, 16);
    note('β′ ÷ 標準誤差 = ' + fmtN(fit13.ratio, 1) + (Math.abs(fit13.ratio) < 2 ? '　← ノイズと区別がつかない' : ''), hx, ty + 54, INK, 14);
    note('残りのばらつき ' + fmtN(fit13.sd, 2) + ' %（決めたノイズ ' + NOISES13[noiseIx13] + ' %）', hx, ty + 78, DIMC, 13);
  } else note('データが 12 枚たまったら当てはめを始める', hx, ty + 28, DIMC, 14);
  note('予想される信号のふれ幅 ' + fmtN(swing13(reg13, 40), 2) + '（ブロック ' + bs + ' 秒）', hx, ty + 112, INK, 14);
  note('短いブロックは、おそい HRF でならされて、', hx, ty + 136, DIMC, 13);
  note('ふれ幅が小さくなる → 推定があいまいになる', hx, ty + 156, DIMC, 13);
  note('データが増えるほど、標準誤差は小さくなる', hx, ty + 186, DIMC, 13);
  note('合成データ：ノイズは白色、変動は直線と仮定', hx, ty + 206, DIMC, 13);
  note('ノイズの種 ' + seed13, hx, ty + 236, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) noiseIx13 = Math.min(NOISES13.length - 1, noiseIx13 + 1);
  if (key === DOWN_ARROW) noiseIx13 = Math.max(0, noiseIx13 - 1);
  if (key === RIGHT_ARROW) blockIx13 = Math.min(BLOCKS13.length - 1, blockIx13 + 1);
  if (key === LEFT_ARROW) blockIx13 = Math.max(0, blockIx13 - 1);
  if (key === 'n' || key === 'N') seed13++;
  if (key === ' ') shown13 = 0;
  if (key === 'r' || key === 'R') { blockIx13 = 4; noiseIx13 = 2; seed13 = 1; shown13 = NSCAN13; }
  if (key === 's' || key === 'S') saveCanvas('bold_response', 'png');
  remake();
  return false;
}

// やってみよう
// 1. ブロックが始まってから、予想される信号が上がりきるまで何秒かかる？ ブロックが終わってからは？
// 2. ← でブロックを 2 秒にしよう。予想される信号のふれ幅と、β′ の標準誤差はどうなる？
// 3. ↑ でノイズを 1.6 % にして、N で何度かノイズを引き直そう。β′ はどのくらいばらつく？ 標準誤差とくらべよう
// 4. ★ NSCAN13 を 60（1 分）にすると、同じノイズでも推定はどのくらいあいまいになる？

// ---- 自己テスト（合成データだけ。乱数は makeData13 の中の rngPush / rngPop で元にもどる）
function selfTest() {
  selfTestResults = [];
  let pk = hrfPeakTime13(), area = 0, mn = 0, mt = 0; for (let t = 0; t < 40; t += 0.01) { let v = hrf13(t); area += v * 0.01; if (v < mn) { mn = v; mt = t; } }
  check('HRF の山は活動の 4〜6 秒後（' + fmtN(pk, 2) + ' 秒）、そのあと 0 より下がる（' + fmtN(mt, 1) + ' 秒で最小）、面積は 1（' + fmtN(area, 4) + '）', pk > 4 && pk < 6 && mn < 0 && mt > 10 && mt < 20 && near(area, 1, 1e-3));
  let imp = new Float64Array(400); imp[30] = 1 / DT13; let ci = convolveHrf13(imp), okImp = true;
  for (let i = 0; i < 300; i++) if (!near(ci[30 + i], hrf13(i * DT13), 1e-12)) okImp = false;
  check('一瞬の活動（インパルス）と HRF のたたみこみは、HRF そのもの（3 秒おくれて始まる、誤差 1e-12 以内）', okImp && near(ci[20], 0, 1e-15) && ci[80] > 0.1);
  let u1 = new Float64Array(600), u2 = new Float64Array(600), u3 = new Float64Array(600);
  for (let j = 0; j < 600; j++) { u1[j] = boxcar13(8, j * DT13); u2[j] = boxcar13(3, j * DT13); u3[j] = 2 * u1[j] - 3 * u2[j]; }
  let c1 = convolveHrf13(u1), c2 = convolveHrf13(u2), c3 = convolveHrf13(u3), okLin = true;
  for (let j = 0; j < 600; j++) if (!near(c3[j], 2 * c1[j] - 3 * c2[j], 1e-9)) okLin = false;
  check('たたみこみは線形：2·a − 3·b のたたみこみ = 2·(a のたたみこみ) − 3·(b のたたみこみ)', okLin && Math.max(...c1) > 0.5);
  let x = regressor13(20, NSCAN13), y0 = new Float64Array(NSCAN13); for (let k = 0; k < NSCAN13; k++) y0[k] = 1.7 * x[k] + 0.4 - (0.9 * k) / NSCAN13;
  let f0 = glmFit13(x, y0);
  check('ノイズなしのデータでは、当てはめが決めた値（β = 1.7、定数 0.4、直線 −0.9）を取りもどす（誤差 1e-9 以内）', f0 && near(f0.b[0], 1.7, 1e-9) && near(f0.b[1], 0.4, 1e-9) && near(f0.b[2], -0.9, 1e-9));
  let f1 = glmFit13(x, makeData13(x, AMP_TRUE13, 0.2, 1)), sum = 0, worst = 0;
  for (let s = 1; s <= 30; s++) { let b = glmFit13(x, makeData13(x, AMP_TRUE13, 0.2, s)).b[0]; sum += b; worst = Math.max(worst, Math.abs(b - AMP_TRUE13)); }
  check('はじめの設定（ノイズ 0.2 %、240 枚）で β′ = ' + fmtN(f1.b[0], 3) + '（本当は 1、±5 % 以内）。種 30 通りの平均 ' + fmtN(sum / 30, 3) + '（±2 %）、いちばん外れても ' + fmtN(worst, 3), Math.abs(f1.b[0] - 1) < 0.05 && Math.abs(sum / 30 - 1) < 0.02 && worst < 0.15);
  check('標準誤差の見積もり ' + fmtN(f1.se, 3) + ' は、決めたノイズから計算した値の ±25 % 以内。残りのばらつき ' + fmtN(f1.sd, 3) + '（決めた値 0.2 の ±15 %）', Math.abs(f1.sd - 0.2) < 0.03 && f1.se > 0.02 && f1.se < 0.045);
  let sw20 = swing13(x, 40), sw2 = swing13(regressor13(2, NSCAN13), 40);
  check('2 秒のブロックのふれ幅（' + fmtN(sw2, 3) + '）は、20 秒のブロック（' + fmtN(sw20, 2) + '）の 1/5 未満', sw2 < 0.2 * sw20 && sw20 > 0.9 && sw20 < 1.3);
  check('同じ種なら同じデータ（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', intHash([makeData13(x, 1, 0.2, 4)]) === intHash([makeData13(x, 1, 0.2, 4)]) && intHash([makeData13(x, 1, 0.2, 4)]) !== intHash([makeData13(x, 1, 0.2, 5)]));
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
