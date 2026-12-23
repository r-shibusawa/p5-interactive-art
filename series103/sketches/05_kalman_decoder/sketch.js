// ============================================
// 05 カルマンフィルタで滑らかに ─ 50 ms ごとの復号はガタガタする。「速度は急には変わらない」という動きのモデルと、観測を合わせて推定する。
// 動きのモデル：x[k+1] = a·x[k] + w（w の共分散 Q）、観測：z[k] = x[k] + r（r の共分散 R。z は細胞の発火から線形に復号した速度）
// 予測して（P⁻ = a²P + Q）、カルマンゲイン K = P⁻(P⁻ + R)⁻¹ で観測との差を混ぜる。滑らかにするほど、遅れる
// カルマンフィルタそのもの（観測器）の話は series20、位置の推定は series21 の 11、車を追う使い方は series79 へ
// ↑↓ 動きのモデルのなめらかさ τ　← → 細胞の数　M 自動の動き／マウスの速度　スペース 止める　R 最初から　S 画像を保存
// ============================================

const DT5 = 0.05, SV5 = 0.5;             // 1 回の復号の時間 [秒]、速度の典型的な大きさ（標準偏差）
const TAUS5 = [0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2];   // ★ なめらかさの時定数 τ [秒]：a = exp(−dt/τ)
const MS5 = [8, 16, 24, 48, 96];
let ti5 = 3, mi5 = 1, cells5 = [], cal5 = null, kf5 = null, rec5 = [], tk5 = 0, acc5 = 0, auto5 = true, run5 = true, mv5 = [0, 0], sweep5 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ti5 = 3; mi5 = 1; auto5 = true; run5 = true; rebuild5(); for (let k = 0; k < 200; k++) tick5(); }
function rebuild5() { seedRng(1035); cells5 = cellsNew(MS5[mi5]); cal5 = calibrate(cells5, DT5, 400); sweep5 = TAUS5.map((t) => metrics5(offline5(35, t, cells5, cal5, 600))); rec5 = []; tk5 = 0; kf5 = kfNew5(TAUS5[ti5], cal5.cv); }
// ---- カルマンフィルタ（状態 = 速度の 2 成分）
function kfNew5(tau, R) { let a = Math.exp(-DT5 / tau), q = SV5 * SV5 * (1 - a * a); return { a, Q: [[q, 0], [0, q]], R, x: [0, 0], P: [[SV5 * SV5, 0], [0, SV5 * SV5]], K: [[0, 0], [0, 0]], inn: [0, 0], S: R }; }
function kfStep5(f, z) {
  let xp = f.x.map((v) => f.a * v), Pp = f.P.map((r, i) => r.map((v, j) => f.a * f.a * v + f.Q[i][j]));                   // 予測
  f.S = matAdd(Pp, f.R); f.K = matMul(Pp, matInv(f.S)); f.inn = [z[0] - xp[0], z[1] - xp[1]];                             // 観測とのずれ（イノベーション）とゲイン
  let d = matVec(f.K, f.inn), IK = [[1 - f.K[0][0], -f.K[0][1]], [-f.K[1][0], 1 - f.K[1][1]]];
  f.P = matAdd(matMul(matMul(IK, Pp), matT(IK)), matMul(matMul(f.K, f.R), matT(f.K)));                                    // ジョセフ形：対称で正のまま
  f.P[0][1] = f.P[1][0] = (f.P[0][1] + f.P[1][0]) / 2; f.x = [xp[0] + d[0], xp[1] + d[1]]; return f.x;
}
function path5(t) { return [0.62 * Math.cos(1.3 * t) + 0.2 * Math.sin(3.1 * t), 0.62 * Math.sin(1.9 * t) + 0.15 * Math.cos(2.7 * t)]; }   // 自動の意図の速度（なめらかな動き）
function offline5(seed, tau, cs, cal, n) {   // 種つきの記録で、そのままの復号とカルマンを同じ発火でくらべる
  rngPush(seed); let f = kfNew5(tau, cal.cv), o = []; for (let k = 0; k < n; k++) { let v = path5(k * DT5), z = linDecode(cal, cellCounts(cs, v[0], v[1], DT5), DT5); o.push({ v, z, x: kfStep5(f, z).slice() }); } rngPop(); return o;
}
function lagOf5(rec, key5) {             // 遅れ [秒]：意図を何回ぶん遅らせると、推定といちばん合うか（相関の山。放物線で細かく読む）
  let best = 0, c = []; for (let L = 0; L <= 16; L++) { let a = [], b = []; for (let k = 16; k < rec.length; k++) for (let i = 0; i < 2; i++) { a.push(rec[k][key5][i]); b.push(rec[k - L].v[i]); } c.push(corrOf(a, b)); if (c[L] > c[best]) best = L; }
  let d = 0; if (best > 0 && best < 16) { let p = c[best - 1], q = c[best], r = c[best + 1], den = p - 2 * q + r; if (Math.abs(den) > 1e-12) d = clampv((0.5 * (p - r)) / den, -0.5, 0.5); }
  return (best + d) * DT5;
}
function dirRight5(rec, q) {             // 速度の向きを 8 方向に丸めて、意図の向きと同じだった割合
  let k8 = (v) => ((Math.round((Math.atan2(v[1], v[0]) * 4) / Math.PI) % 8) + 8) % 8, ok = 0; for (let r of rec) if (k8(r[q]) === k8(r.v)) ok++; return ok / rec.length;
}
function metrics5(rec) {                 // 誤差（意図との差の RMS）、ぶれ（となりどうしの差の RMS）、遅れ
  let o = {}; for (let q of ['z', 'x']) { let e = 0, j = 0, n = 0; for (let k = 20; k < rec.length; k++) for (let i = 0; i < 2; i++) { e += (rec[k][q][i] - rec[k].v[i]) ** 2; j += (rec[k][q][i] - rec[k - 1][q][i]) ** 2; n++; } o[q] = { rms: Math.sqrt(e / Math.max(1, n)), jit: Math.sqrt(j / Math.max(1, n)), lag: rec.length > 40 ? lagOf5(rec, q) : 0, dir: rec.length > 40 ? dirRight5(rec, q) : 0 }; }
  return o;
}
function tick5() { let v = auto5 ? path5(tk5 * DT5) : mv5.slice(), z = linDecode(cal5, cellCounts(cells5, v[0], v[1], DT5), DT5); rec5.push({ v, z, x: kfStep5(kf5, z).slice() }); if (rec5.length > 200) rec5.shift(); tk5++; }

function draw() {
  dawnBg();
  let m = MS5[mi5], tau = TAUS5[ti5];
  hudTitle('カルマンフィルタで滑らかに：「速度は急には変わらない」を観測と合わせる', '↑↓ なめらかさ τ（' + tau + ' 秒）　← → 細胞の数（' + m + '）　M ' + (auto5 ? '自動の動き' : 'マウスの速度が意図') + '　スペース 止める　R 最初から　S 画像を保存');
  let sm = Math.min(1, deltaTime / 80); mv5 = [mv5[0] + sm * (clampv((mouseX - pmouseX) / 14, -1, 1) - mv5[0]), mv5[1] + sm * (clampv((mouseY - pmouseY) / 14, -1, 1) - mv5[1])];
  if (run5) { acc5 += Math.min(deltaTime, 100) / 1000; while (acc5 >= DT5) { acc5 -= DT5; tick5(); } }
  // ---- 左：横とたての速度の時間変化
  for (let i = 0; i < 2; i++) {
    let g = { x: 80, y: 130 + i * 190, w: 640, h: 145, x0: 0, x1: 199, y0: -1.6, y1: 1.6 };
    plotAxes(g, i ? '時間（10 秒ぶん、右が今）' : '', i ? 'たての速度 vy' : '横の速度 vx', [], [-1, 0, 1]);
    drawCurve(g, rec5.map((r) => r.z[i]), SKYC, 1); drawCurve(g, rec5.map((r) => r.v[i]), MAGE, 2); drawCurve(g, rec5.map((r) => r.x[i]), MINT, 2.5);
  }
  legend(90, 510, [[MAGE, '意図した速度'], [SKYC, 'そのままの復号 z（50 ms ごと）'], [MINT, 'カルマンフィルタの推定 x']]);
  // ---- 右上：速度の平面。共分散の円
  let cx = 900, cy = 250, R = 125, last = rec5[rec5.length - 1]; stroke(...LINEC); strokeWeight(1); fill(...PANEL); circle(cx, cy, 2 * R); note('速度の平面（矢印 = いまの速度）', 775, 112, INK, 14);
  if (last) {
    noStroke(); fill(...SKYC, 130); for (let k = Math.max(0, rec5.length - 30); k < rec5.length; k++) circle(cx + clampv(rec5[k].z[0], -1.5, 1.5) * 80, cy + clampv(rec5[k].z[1], -1.5, 1.5) * 80, 5);
    let ex = cx + last.x[0] * 80, ey = cy + last.x[1] * 80, sd = (c) => 2 * 2 * Math.sqrt(Math.max(0, c)) * 80; noFill(); stroke(...MINT, 140); strokeWeight(1.5); ellipse(ex, ey, sd(kf5.P[0][0]), sd(kf5.P[1][1]));
    stroke(...MAGE); strokeWeight(3); arrowLine(cx, cy, cx + last.v[0] * 80, cy + last.v[1] * 80, 10); stroke(...MINT); arrowLine(cx, cy, ex, ey, 10);
  }
  note('緑の輪：推定の不確かさ（±2 標準偏差、P の対角から）', 775, 402, DIMC, 12);
  // ---- 右上：行列の中身
  let tx = 1050; note('いまの行列', tx, 150, INK, 14); let mt = (s, M, y) => { note(s, tx, y, DIMC, 13); note(fmtN(M[0][0], 3) + '　' + fmtN(M[0][1], 3), tx + 34, y, INK, 13); note(fmtN(M[1][0], 3) + '　' + fmtN(M[1][1], 3), tx + 34, y + 18, INK, 13); };
  note('a = ' + fmtN(kf5.a, 3) + '', tx, 176, DIMC, 13); mt('Q', kf5.Q, 206); mt('R', kf5.R, 252); mt('P', kf5.P, 298); mt('K', kf5.K, 344);
  // ---- 下：成績
  let mt5 = metrics5(rec5), yy = 600; note('この 10 秒の成績', 80, yy, INK, 15);
  [['', '誤差（RMS）', 'ぶれ', '遅れ', '向きの正答率（8 方向）'], ['そのまま', mt5.z], ['カルマン', mt5.x]].forEach((r, k) => { let y = yy + 28 + k * 26, c = k === 1 ? SKYC : k === 2 ? MINT : DIMC; note(r[0], 80, y, c, 14); if (k === 0) { note(r[1], 180, y, c, 13); note(r[2], 300, y, c, 13); note(r[3], 400, y, c, 13); note(r[4], 490, y, c, 13); } else { note(fmtN(r[1].rms, 3), 180, y, INK, 15); note(fmtN(r[1].jit, 3), 300, y, INK, 15); note(fmtN(1000 * r[1].lag, 0) + ' ms', 400, y, INK, 15); note(fmtN(100 * r[1].dir, 0) + ' %', 490, y, INK, 15); } });
  note('誤差：意図との差　ぶれ：50 ms ごとの変化の大きさ　遅れ：意図とずらして相関が最大になる時間', 80, yy + 110, DIMC, 13);
  note('マウスを止めていると、遅れは測れません（0 や端の値になる）', 80, yy + 130, DIMC, 12);
  // ---- 右下：τ を変えたときの誤差・遅れ（種つきの 30 秒の記録）
  let g3 = { x: 830, y: 470, w: Math.max(220, width - 890), h: 190, x0: 0, x1: TAUS5.length - 1, y0: 0, y1: 1 }, eMax = Math.max(...sweep5.map((s) => s.z.rms), ...sweep5.map((s) => s.x.rms)) * 1.1;
  plotAxes(g3, 'なめらかさ τ [秒]', '誤差（緑、上端 ' + fmtN(eMax, 2) + '）と遅れ（黄、上端 400 ms）', [], []);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let i = 0; i < TAUS5.length; i++) text(TAUS5[i], gX(g3, i), g3.y + g3.h + 4);
  drawCurve(g3, sweep5.map((s) => s.z.rms / eMax), SKYC, 1.5); drawCurve(g3, sweep5.map((s) => s.x.rms / eMax), MINT, 2.5); drawCurve(g3, sweep5.map((s) => s.x.lag / 0.4), AMBR, 2);
  stroke(...INK); strokeWeight(1); line(gX(g3, ti5), g3.y, gX(g3, ti5), g3.y + g3.h);
  note('青：そのままの復号の誤差。なめらかすぎると、遅れて誤差がまた増える', 830, 722, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW || key === DOWN_ARROW) { ti5 = clampv(ti5 + (key === UP_ARROW ? 1 : -1), 0, TAUS5.length - 1); let x = kf5.x; kf5 = kfNew5(TAUS5[ti5], cal5.cv); kf5.x = x; }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { mi5 = clampv(mi5 + (key === RIGHT_ARROW ? 1 : -1), 0, MS5.length - 1); rebuild5(); for (let k = 0; k < 200; k++) tick5(); }
  if (key === 'm' || key === 'M') { auto5 = !auto5; rec5 = []; }
  if (key === ' ') run5 = !run5;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('kalman_decoder', 'png');
  return false;
}

// やってみよう
// 1. ↑ で τ を大きくすると、緑の線のぶれと遅れはどう変わる？ 誤差がいちばん小さい τ は？
// 2. ← で細胞を 8 個にすると、R（観測のばらつき）と K（ゲイン）はどう変わる？ 観測を信じなくなる？
// 3. M にして、マウスを急に動かして急に止めてみよう。τ が大きいとどんな感じ？
// 4. ★ SV5（速度の典型的な大きさ）を 0.1 にすると？ モデルが思いこみすぎると何が起きる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(61); let cs = cellsNew(24), cal = calibrate(cs, DT5, 400); rngPop();
  let f = kfNew5(0.4, cal.cv), ok = true, K1 = null, dK = 1; rngPush(62);
  for (let k = 0; k < 300; k++) { kfStep5(f, [randn(), randn()]); let P = f.P; if (!(P[0][1] === P[1][0] && P[0][0] > 0 && P[0][0] * P[1][1] - P[0][1] * P[1][0] > 0)) ok = false; if (K1) dK = Math.max(...f.K.map((r, i) => Math.max(...r.map((v, j) => Math.abs(v - K1[i][j]))))); K1 = f.K.map((r) => r.slice()); } rngPop();
  check('共分散 P は 300 回ずっと対称で正定値', ok);
  check('ゲイン K は一定の値に落ちつく（最後の 1 回の変化 < 1e-12、値 ' + fmtN(f.K[0][0], 3) + ' は 0〜1）', dK < 1e-12 && f.K[0][0] > 0 && f.K[0][0] < 1);
  let Pp = f.P.map((r, i) => r.map((v, j) => f.a * f.a * v + f.Q[i][j])), rhs = matMul(matAdd([[1, 0], [0, 1]], matMul(Pp, matInv(matAdd(Pp, f.R))), -1), Pp);
  check('落ちついた P はリカッチ方程式 P = (I − K)(a²P + Q) を満たす（1e-10 以内）', rhs.every((r, i) => r.every((v, j) => near(v, f.P[i][j], 1e-10))));
  let rec = offline5(63, 0.4, cs, cal, 600), mm = metrics5(rec);
  check('同じ発火で、カルマンの誤差（' + fmtN(mm.x.rms, 2) + '）とぶれ（' + fmtN(mm.x.jit, 2) + '）は、そのまま（' + fmtN(mm.z.rms, 2) + '、' + fmtN(mm.z.jit, 2) + '）より小さい', mm.x.rms < 0.85 * mm.z.rms && mm.x.jit < 0.5 * mm.z.jit);
  rngPush(64); let h = kfNew5(0.4, cal.cv), x = [0, 0], q = Math.sqrt(h.Q[0][0]), L00 = Math.sqrt(h.R[0][0]), L10 = h.R[1][0] / L00, L11 = Math.sqrt(h.R[1][1] - L10 * L10), s = [0, 0], s2 = 0, n = 5000;
  for (let k = 0; k < n; k++) { x = [h.a * x[0] + q * randn(), h.a * x[1] + q * randn()]; let e0 = randn(), e1 = randn(); kfStep5(h, [x[0] + L00 * e0, x[1] + L10 * e0 + L11 * e1]); s[0] += h.inn[0] / n; s[1] += h.inn[1] / n; s2 += (h.inn[0] * h.inn[0]) / n; } rngPop();
  check('モデルどおりに作ったデータなら、観測とのずれの平均はほぼ 0（' + fmtN(s[0], 3) + '、' + fmtN(s[1], 3) + '）、分散は S と 10 % 以内で一致', Math.abs(s[0]) < 0.05 && Math.abs(s[1]) < 0.05 && Math.abs(s2 / h.S[0][0] - 1) < 0.1);
  let l1 = metrics5(offline5(63, 0.1, cs, cal, 600)).x.lag, l2 = metrics5(offline5(63, 1.6, cs, cal, 600)).x.lag;
  check('なめらかにするほど遅れる（τ = 0.1 秒：' + fmtN(1000 * l1, 0) + ' ms、1.6 秒：' + fmtN(1000 * l2, 0) + ' ms）', l2 > l1 + 0.02);
  rngPush(65); let c0 = kfNew5(0.4, cal.cv), va = [], vb = []; for (let k = 0; k < 600; k++) { let z = linDecode(cal, cellCounts(cs, 0.5, 0.2, DT5), DT5), e = kfStep5(c0, z); if (k > 50) { va.push(z[0]); vb.push(e[0]); } } rngPop();
  check('意図が一定のとき、推定の分散はそのままの復号の半分より小さい（' + fmtN(varOf(vb), 3) + ' < ' + fmtN(varOf(va), 3) + ' ÷ 2）', varOf(vb) < 0.5 * varOf(va) && varOf(vb) > 0);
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
