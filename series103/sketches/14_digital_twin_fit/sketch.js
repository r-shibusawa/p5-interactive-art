// ============================================
// 14 自分用のモデルを合わせる ─ 血圧の波を、ふくらむ管（コンプライアンス C）と細い出口（抵抗 R）だけの小さなモデル（ウィンドケッセル）で表す。
// 合成した「その人のデータ」に合うように、R と C を最小 2 乗法（ガウス–ニュートン法に、ふみ出しすぎを防ぐ減衰をつけたもの）でさがす。
// 合わせたモデルで「次の場面」（脈が速くなったとき）を予測する。データが少ない・雑音が多いと、予測が外れやすい
// モデル：C·dP/dt = Q(t) − P/R。Q は心臓が送り出す血流（半分の正弦波）。4 次のルンゲ–クッタ法、刻み 5 ms。心臓の話は series97 へ
// ↑↓ 測った点の数　← → 測定の雑音　D 測り直す　T 別の「人」　スペース もう一度さがす　R 最初から　S 画像を保存
// ============================================

const DT14 = 0.005, TS14 = 0.3;          // RK4 の刻み [秒]、心臓が血液を送り出している時間 [秒]
const NOW14 = [0.85, 70], NEXT14 = [0.65, 65];         // ★ いまの場面と次の場面：[1 拍の長さ 秒, 1 拍の量 mL]
const NPT14 = [4, 6, 10, 20, 40, 80], NZ14 = [0, 1, 2, 4, 8, 12];   // ★ 測った点の数、雑音 [mmHg]
let ni14 = 2, zi14 = 3, pSeed14 = 1, dSeed14 = 1, truth14 = [1.1, 1.3], data14 = null, fit14 = null, show14 = 0, clk14 = 0, cloud14 = [], map14 = null, row14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); map14 = createImage(48, 40); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ni14 = 2; zi14 = 3; pSeed14 = 1; dSeed14 = 1; newData14(); }
function person14(k) { if (k === 1) return [1.1, 1.3]; rngPush(1400 + k); let o = [rndRange(0.8, 1.6), rndRange(0.8, 2)]; rngPop(); return o; }   // [R mmHg·s/mL, C mL/mmHg]
function newData14() { truth14 = person14(pSeed14); data14 = measure14(truth14, NPT14[ni14], NZ14[zi14], 100 * pSeed14 + dSeed14); fit14 = fitRC14(data14); show14 = 0; clk14 = 0; cloud14 = []; row14 = 0; }
// ---- 模型：1 拍を RK4 で解く。くり返しの拍（はじめ = おわり）になる初期値は、P の式が線形なので 2 回解けば求まる
function flow14(t, sv) { return t < TS14 ? ((sv * Math.PI) / (2 * TS14)) * Math.sin((Math.PI * t) / TS14) : 0; }   // 血流 [mL/秒]。1 拍の合計が sv [mL]
function solve14(P0, R, C, T, sv) {      // 1 変数の RK4
  let n = Math.round(T / DT14), o = new Float64Array(n + 1), P = P0, f = (t, p) => (flow14(t, sv) - p / R) / C; o[0] = P;
  for (let k = 0; k < n; k++) { let t = k * DT14, a = f(t, P), b = f(t + DT14 / 2, P + (DT14 / 2) * a), c = f(t + DT14 / 2, P + (DT14 / 2) * b), d = f(t + DT14, P + DT14 * c); P += (DT14 / 6) * (a + 2 * b + 2 * c + d); o[k + 1] = P; }
  return o;
}
function beat14(R, C, T, sv) { let a = solve14(0, R, C, T, sv), b = solve14(1, R, C, T, sv), n = a.length - 1, g = b[n] - a[n]; return solve14(a[n] / (1 - g), R, C, T, sv); }
function at14(curve, t) { let u = clampv(t / DT14, 0, curve.length - 1), i = Math.min(curve.length - 2, Math.floor(u)); return curve[i] + (u - i) * (curve[i + 1] - curve[i]); }
function measure14(rc, n, sd, seed) { rngPush(5000 + seed); let c = beat14(rc[0], rc[1], NOW14[0], NOW14[1]), o = []; for (let k = 0; k < n; k++) { let t = ((k + rnd()) / n) * NOW14[0]; o.push({ t, p: at14(c, t) + sd * randn() }); } rngPop(); return o; }   // 1 拍の中の n 点（少しずつずらした時刻）
function resid14(dt, R, C) { let c = beat14(R, C, NOW14[0], NOW14[1]); return dt.map((q) => q.p - at14(c, q.t)); }
function sse14(dt, R, C) { let r = resid14(dt, R, C); return vecDot(r, r); }
// ---- 最小 2 乗：log R、log C を少しずつ直す（正の値のままにするため対数で）。傾きは数値微分
function fitRC14(dt) {
  let u = [Math.log(0.6), Math.log(3)], lam = 1e-2, s = sse14(dt, 0.6, 3), tr = [[0.6, 3, s]];
  for (let it = 0; it < 60; it++) {
    let R = Math.exp(u[0]), C = Math.exp(u[1]), r = resid14(dt, R, C), h = 1e-4, r1 = resid14(dt, R * Math.exp(h), C), r2 = resid14(dt, R, C * Math.exp(h)), J = [r1.map((v, i) => (r[i] - v) / h), r2.map((v, i) => (r[i] - v) / h)];
    let a = vecDot(J[0], J[0]), b = vecDot(J[0], J[1]), d = vecDot(J[1], J[1]), g0 = vecDot(J[0], r), g1 = vecDot(J[1], r), A = a * (1 + lam) + 1e-12, D = d * (1 + lam) + 1e-12, det = A * D - b * b; if (!(Math.abs(det) > 1e-30)) break;
    let du = [clampv((D * g0 - b * g1) / det, -1, 1), clampv((A * g1 - b * g0) / det, -1, 1)], v = [clampv(u[0] + du[0], -3, 3), clampv(u[1] + du[1], -3, 4)], s2 = sse14(dt, Math.exp(v[0]), Math.exp(v[1]));
    if (s2 <= s) { let small = Math.hypot(v[0] - u[0], v[1] - u[1]) < 1e-9; u = v; s = s2; lam = Math.max(1e-9, lam / 5); tr.push([Math.exp(u[0]), Math.exp(u[1]), s]); if (small) break; } else { lam *= 5; if (lam > 1e8) break; }
  }
  return { R: Math.exp(u[0]), C: Math.exp(u[1]), sse: s, tr };
}
function nextErr14(rc, f) { let a = beat14(rc[0], rc[1], ...NEXT14), b = beat14(f.R, f.C, ...NEXT14), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length); }   // 次の場面の予測の誤差 [mmHg]

const MR14 = [0.4, 2.2], MC14 = [0.4, 4];             // 地図の範囲（R と C）
function mapXY14(g, R, C) { return [gX(g, R), gY(g, C)]; }
function draw() {
  dawnBg();
  let n = NPT14[ni14], sd = NZ14[zi14];
  hudTitle('自分用のモデルを合わせる：R と C をさがして、次の場面を予測する（模型）', '↑↓ 測った点の数（' + n + '）　← → 測定の雑音（' + sd + ' mmHg）　D 測り直す　T 別の「人」　スペース もう一度さがす　R 最初から　S 画像を保存');
  clk14 += Math.min(deltaTime, 100) / 1000; if (clk14 > 0.45 && show14 < fit14.tr.length - 1) { show14++; clk14 = 0; }
  if (cloud14.length < 40 && frameCount % 3 === 0) { let f = fitRC14(measure14(truth14, n, sd, 9000 + 100 * pSeed14 + cloud14.length)); cloud14.push({ f, e: nextErr14(truth14, f) }); }   // 同じ人を 40 回測り直したら？
  if (row14 < 40) { map14.loadPixels(); for (let q = 0; q < 2 && row14 < 40; q++, row14++) for (let i = 0; i < 48; i++) { let R = MR14[0] + ((i + 0.5) / 48) * (MR14[1] - MR14[0]), C = MC14[0] + ((row14 + 0.5) / 40) * (MC14[1] - MC14[0]), e = Math.sqrt(sse14(data14, R, C) / n), v = Math.exp(-e / 12), p = 4 * ((39 - row14) * 48 + i); map14.pixels[p] = 20 + 60 * v; map14.pixels[p + 1] = 30 + 130 * v; map14.pixels[p + 2] = 46 + 120 * v; map14.pixels[p + 3] = 255; } map14.updatePixels(); }
  let cur = fit14.tr[show14], done = show14 === fit14.tr.length - 1;
  // ---- 左上：いまの場面のデータと当てはめ
  let g = { x: 80, y: 130, w: 480, h: 240, x0: 0, x1: NOW14[0], y0: 40, y1: 160 }, cT = beat14(...truth14, ...NOW14), cF = beat14(cur[0], cur[1], ...NOW14), xs = Array.from(cT, (_, i) => i * DT14);
  plotAxes(g, '時間 [秒]（1 拍ぶん）', 'いまの場面の圧 P [mmHg]（1 拍 ' + NOW14[0] + ' 秒）', [0, 0.3, 0.6], [40, 80, 120, 160]); drawCurve(g, cT, [...DIMC, 150], 1.5, xs); drawCurve(g, cF, MINT, 2.5, xs);
  for (let q of data14) { noStroke(); fill(...MAGE); circle(gX(g, q.t), gY(g, q.p), n > 40 ? 5 : 8); }
  legend(90, 420, [[MAGE, '測ったデータ（合成 + 雑音）'], [MINT, 'モデル：' + show14 + ' 回直したところ' + (done ? '（終わり）' : '')], [DIMC, '本当の波（ふつうは分からない）']]);
  // ---- 左下：次の場面の予測
  let g2 = { x: 80, y: 510, w: 480, h: 180, x0: 0, x1: NEXT14[0], y0: 60, y1: 160 }, nT = beat14(...truth14, ...NEXT14), nx = Array.from(nT, (_, i) => i * DT14);
  let all = nT.reduce((a, b) => Math.max(a, b), 0); g2.y1 = Math.max(160, all + 20);
  plotAxes(g2, '時間 [秒]', '次の場面の予測 [mmHg]（1 拍 ' + NEXT14[0] + ' 秒・' + NEXT14[1] + ' mL。R と C は同じとする）', [0, 0.2, 0.4, 0.6], [60, 80, 100, 120, 140]);
  cloud14.slice(0, 25).forEach((c) => drawCurve(g2, beat14(c.f.R, c.f.C, ...NEXT14), [...SKYC, 50], 1, nx)); drawCurve(g2, nT, INK, 2, nx); drawCurve(g2, beat14(cur[0], cur[1], ...NEXT14), MINT, 2.5, nx);
  note('白：本当　緑：予測　うすい青：同じ人を測り直したときの予測', 80, 742, DIMC, 13);
  // ---- 右上：誤差の地図
  let g3 = { x: 680, y: 130, w: Math.max(320, Math.min(420, width - 900)), h: 330, x0: MR14[0], x1: MR14[1], y0: MC14[0], y1: MC14[1] };
  plotAxes(g3, '抵抗 R [mmHg·秒/mL]', 'やわらかさ C [mL/mmHg]', [0.5, 1, 1.5, 2], [1, 2, 3, 4]); image(map14, g3.x, g3.y, g3.w, g3.h);
  noStroke(); fill(...SKYC, 150); for (let c of cloud14) if (c.f.R < MR14[1] && c.f.C < MC14[1]) circle(...mapXY14(g3, c.f.R, c.f.C), 5);
  stroke(...MINT); strokeWeight(2); polyline(fit14.tr.slice(0, show14 + 1).map((t) => mapXY14(g3, t[0], t[1]))); noStroke(); fill(...MINT); circle(...mapXY14(g3, cur[0], cur[1]), 12); noFill(); stroke(...INK); strokeWeight(2.5); circle(...mapXY14(g3, ...truth14), 16);
  note('明るいほどデータに合う。白い輪：本当の値　青い点：40 回測り直したときの答え', 680, 516, DIMC, 13);
  // ---- 右下：数字
  let tx = 680, es = cloud14.map((c) => c.e), sdR = Math.sqrt(varOf(cloud14.map((c) => c.f.R))), sdC = Math.sqrt(varOf(cloud14.map((c) => c.f.C)));
  note('R ＝ ' + fmtN(cur[0], 3) + '（本当 ' + fmtN(truth14[0], 3) + '）　C ＝ ' + fmtN(cur[1], 3) + '（本当 ' + fmtN(truth14[1], 3) + '）', tx, 548, INK, 16);
  note('データとの差（RMS） ' + fmtN(Math.sqrt(cur[2] / n), 2) + ' mmHg', tx, 574, DIMC, 14); note('次の場面の予測の誤差 ' + fmtN(nextErr14(truth14, { R: cur[0], C: cur[1] }), 2) + ' mmHg', tx, 600, MINT, 16);
  note('40 回測り直したときの予測の誤差：平均 ' + fmtN(meanOf(es), 2) + '、最大 ' + fmtN(Math.max(0, ...es), 2) + ' mmHg', tx, 626, INK, 14); note('答えのばらつき（標準偏差）：R ±' + fmtN(sdR, 3) + '、C ±' + fmtN(sdC, 3), tx, 650, DIMC, 13);
  note('小さなモデルは「その人」の全部ではない。本物の体では、場面が変わると R や C も変わる', tx, 690, DIMC, 13); note('学習用の模型です。診断や健康の判断には使えません', tx, 712, AMBR, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { ni14 = Math.min(NPT14.length - 1, ni14 + 1); newData14(); }
  if (key === DOWN_ARROW) { ni14 = Math.max(0, ni14 - 1); newData14(); }
  if (key === RIGHT_ARROW) { zi14 = Math.min(NZ14.length - 1, zi14 + 1); newData14(); }
  if (key === LEFT_ARROW) { zi14 = Math.max(0, zi14 - 1); newData14(); }
  if (key === 'd' || key === 'D') { dSeed14++; newData14(); }
  if (key === 't' || key === 'T') { pSeed14++; newData14(); }
  if (key === ' ') { show14 = 0; clk14 = 0; }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('digital_twin_fit', 'png');
  return false;
}

// やってみよう
// 1. 点を 4 個・雑音を 12 mmHg にして D を何度も押そう。予測はどれくらいばらつく？
// 2. 点を 80 個に増やすのと、雑音を半分にするのとでは、どちらが効く？
// 3. 地図の明るい谷は、R の方向と C の方向のどちらに長い？ どちらが決まりにくい？
// 4. ★ NEXT14 の 1 拍を 0.4 秒にすると（脈が速い場面）？ 測った場面から遠いほど、予測は信じられる？

// ---- 自己テスト（合成したデータだけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let c = beat14(1.1, 1.3, ...NOW14), i0 = Math.round(0.35 / DT14), i1 = Math.round(0.8 / DT14);
  check('血流が止まっている間の圧は exp(−t/RC) で下がる（RK4 と式の差 1e-8 以内）', near(c[i1] / c[i0], Math.exp(-0.45 / (1.1 * 1.3)), 1e-8));
  let m = 0; for (let i = 0; i < c.length - 1; i++) m += (c[i] + c[i + 1]) / 2 / (c.length - 1);
  check('くり返しの拍では、平均の圧 = R × 平均の血流（' + fmtN(m, 2) + ' mmHg）、はじめ = おわり', near(m, (1.1 * NOW14[1]) / NOW14[0], 0.02) && near(c[0], c[c.length - 1], 1e-9));
  let f = fitRC14(measure14([1.1, 1.3], 40, 0.2, 1));
  check('雑音が小さければ（0.2 mmHg、40 点）、R と C が 2 % 以内でもどる（R ' + fmtN(f.R, 3) + '、C ' + fmtN(f.C, 3) + '）', near(f.R / 1.1, 1, 0.02) && near(f.C / 1.3, 1, 0.02));
  let z = fitRC14(measure14([1.5, 0.9], 20, 0, 2));
  check('雑音がなければ、別の人の R = 1.5・C = 0.9 も 1e-5 以内でもどる', near(z.R, 1.5, 1e-5) && near(z.C, 0.9, 1e-5));
  let avg = (n, sd) => { let s = 0; for (let k = 0; k < 20; k++) s += nextErr14([1.1, 1.3], fitRC14(measure14([1.1, 1.3], n, sd, 200 + k))) / 20; return s; }, a = avg(40, 2), b = avg(4, 2), d = avg(40, 8);
  check('次の場面の予測の誤差（20 回の平均）：40 点・2 mmHg（' + fmtN(a, 2) + '）より、4 点（' + fmtN(b, 2) + '）や雑音 8 mmHg（' + fmtN(d, 2) + '）のほうが 1.5 倍以上大きい', b > 1.5 * a && d > 1.5 * a);
  check('さがす途中で、データとの差は 1 回ごとに増えない', f.tr.length > 2 && f.tr.every((t, i) => i === 0 || t[2] <= f.tr[i - 1][2]));
  check('同じ種なら同じデータ（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', ((k) => k(5) === k(5) && k(5) !== k(6))((s) => intHash([measure14([1, 1], 10, 1, s).map((q) => q.p)])));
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
