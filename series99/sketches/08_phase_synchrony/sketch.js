// ============================================
// 08 位相のそろい方 ─ はなれた 2 つの電極の α 波が「いつも同じだけずれて」ゆれているなら、その 2 か所はつながって働いているかもしれない。
// それを数字にする 2 つの方法：
//   位相同期指数 PLV = | 位相差 Δφ の向きの矢印 e^{iΔφ} の平均 |（いつも同じ位相差なら 1、ばらばらなら 0 に近い。
//   時間のおくれが一定でも、位相差は周波数ごとに少しちがうので、帯域に幅があると 1 より少し小さくなる）
//   コヒーレンス = 周波数ごとの「2 つの信号の関係の強さ」（0〜1。区間に分けて平均するウェルチ法で求める）
// 模型：電極 X = 共通の α、電極 Y = 結合 c ×（少しおくれた共通の α）+ √(1 − c²) ×（Y だけの α）。どちらにも背景ノイズ
// ← → 結合の強さ c　↑↓ おくれ（点の数）　N 新しい種　スペース 止める　R 最初から　S 画像を保存
// ============================================

const COUP_START8 = 0.7;                 // ★ 結合の強さ c（0 = 無関係、1 = Y は X のおくれた写し）
const LAG_START8 = 5;                    // ★ おくれ [点]（5 点 = 20 ms。10 Hz なら位相差 72°）
const A_UV8 = 20, BG8 = 6;               // α の量と背景ノイズ [µV]
const NBUF8 = 2048;                      // 解析に使う長さ（2048 点 = 約 8.2 秒）
const NSEG8 = 256;                       // コヒーレンスの 1 区間（256 点 = 約 1 秒、半分ずつ重ねて 15 区間）
let gen8 = null, coup8 = COUP_START8, lag8 = LAG_START8, seed8 = 808, running8 = true, acc8 = 0;
let bx8 = null, by8 = null, res8 = null, coh8 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() {
  seedRng(seed8); gen8 = pairNew8(); bx8 = new Float64Array(NBUF8); by8 = new Float64Array(NBUF8); res8 = null;
  for (let i = 0; i < NBUF8; i++) pushPair8();
}
function pushPair8() { let v = pairStep8(gen8, coup8, lag8); bx8.copyWithin(0, 1); bx8[NBUF8 - 1] = v[0]; by8.copyWithin(0, 1); by8[NBUF8 - 1] = v[1]; }
// ---- 模型
function sharpNew8() {                   // 鋭い α：白色ノイズ → 帯域通過（10 Hz、Q = 4）を 2 回。α の帯域の外にはほとんどもれない。出力の RMS は 1
  let o = { f1: bqMake('bp', 10, 4), f2: bqMake('bp', 10, 4), g: 1 }, a = bqMake('bp', 10, 4), b = bqMake('bp', 10, 4), s = 0;
  for (let n = 0; n < 8000; n++) { let h = bqStep(b, bqStep(a, n === 0 ? 1 : 0)); s += h * h; }
  o.g = 1 / Math.sqrt(s); return o;
}
function sharpStep8(o) { return bqStep(o.f2, bqStep(o.f1, randn())) * o.g; }
function pairNew8() {                    // 乱数を引く順番はいつも同じ：共通の α → Y だけの α → X の背景 → Y の背景
  let g = { com: sharpNew8(), own: sharpNew8(), px: pinkNew(), py: pinkNew(), line: new Float64Array(64), pos: 0 };
  for (let i = 0; i < 500; i++) pairStep8(g, 0, 0);
  return g;
}
function pairStep8(g, c, lag) {          // 1 点進める → [X, Y] [µV]
  let d = sharpStep8(g.com), o = sharpStep8(g.own);
  g.line[g.pos] = d; let dl = g.line[(g.pos - lag + 64) % 64]; g.pos = (g.pos + 1) % 64;   // lag 点前の共通の α
  return [A_UV8 * d + BG8 * pinkStep(g.px), A_UV8 * (c * dl + Math.sqrt(1 - c * c) * o) + BG8 * pinkStep(g.py)];
}
// ---- 解析
function analyticBand8(x, f1, f2) {      // 解析信号（帯域 f1〜f2 だけ）：FFT して、正の周波数の f1〜f2 だけを 2 倍して残し、逆 FFT する
  let n = x.length, re = Float64Array.from(x), im = new Float64Array(n);   // → 実部 = 帯域通過した波、虚部 = そのヒルベルト変換。位相 = atan2(虚部, 実部)
  fftInPlace(re, im);
  for (let k = 0; k < n; k++) { let f = (k * FS) / n; if (k < n / 2 && f >= f1 && f <= f2) { re[k] *= 2; im[k] *= 2; } else { re[k] = 0; im[k] = 0; } }
  for (let k = 0; k < n; k++) im[k] = -im[k];                              // 逆 FFT = 共役 → FFT → 共役 → 1/n
  fftInPlace(re, im);
  for (let k = 0; k < n; k++) { re[k] /= n; im[k] = -im[k] / n; }
  return { re, im };
}
function phaseLock8(x, y, f1, f2) {      // PLV と、平均の位相差 [rad]（X が Y より進んでいれば +）。両はしの 1/16 ずつは使わない
  let a = analyticBand8(x, f1, f2), b = analyticBand8(y, f1, f2), n = x.length, e = n >> 4, sr = 0, si = 0, dphi = [];
  for (let i = e; i < n - e; i++) {
    let d = Math.atan2(a.im[i], a.re[i]) - Math.atan2(b.im[i], b.re[i]);
    sr += Math.cos(d); si += Math.sin(d); if ((i - e) % 8 === 0) dphi.push(d);
  }
  let m = n - 2 * e;
  return { plv: Math.hypot(sr, si) / m, lag: Math.atan2(si, sr), dphi };
}
function coherence8(x, y, nseg) {        // 2 乗コヒーレンス |Σ X·Y*|² / (Σ|X|²·Σ|Y|²)（Σ は区間についての和）。区間が 1 つだけだと必ず 1 になってしまう
  let h = nseg / 2, sxx = new Float64Array(h + 1), syy = new Float64Array(h + 1), cr = new Float64Array(h + 1), ci = new Float64Array(h + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += h) {
    let xr = new Float64Array(nseg), xi = new Float64Array(nseg), yr = new Float64Array(nseg), yi = new Float64Array(nseg);
    for (let i = 0; i < nseg; i++) { let w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg); xr[i] = x[s + i] * w; yr[i] = y[s + i] * w; }
    fftInPlace(xr, xi); fftInPlace(yr, yi); cnt++;
    for (let k = 0; k <= h; k++) { sxx[k] += xr[k] * xr[k] + xi[k] * xi[k]; syy[k] += yr[k] * yr[k] + yi[k] * yi[k]; cr[k] += xr[k] * yr[k] + xi[k] * yi[k]; ci[k] += xi[k] * yr[k] - xr[k] * yi[k]; }
  }
  let c = new Float64Array(h + 1);
  for (let k = 0; k <= h; k++) c[k] = sxx[k] > 0 && syy[k] > 0 ? (cr[k] * cr[k] + ci[k] * ci[k]) / (sxx[k] * syy[k]) : 0;
  return { c, cnt };
}
function bandMean8(c, nseg, f1, f2) { let s = 0, m = 0; for (let k = 0; k < c.length; k++) { let f = (k * FS) / nseg; if (f >= f1 && f <= f2) { s += c[k]; m++; } } return m ? s / m : 0; }

function draw() {
  nightBg();
  hudTitle('位相のそろい方：位相同期指数 PLV とコヒーレンス', '← → 結合の強さ c　↑↓ おくれ（点の数）　N 新しい種　スペース 止める　R 最初から　S 画像を保存');
  if (running8) { acc8 += (FS * Math.min(deltaTime, 100)) / 1000; while (acc8 >= 1) { pushPair8(); acc8 -= 1; } }
  if (frameCount % 8 === 1 || !res8) { res8 = phaseLock8(bx8, by8, 8, 13); coh8 = coherence8(bx8, by8, NSEG8); }
  // ---- 左上：2 つの電極の波形（いちばん新しい 2 秒）
  let tx = 110, tw = Math.min(600, width * 0.48), n = 2 * FS;
  for (let c = 0; c < 2; c++) {
    let y = 160 + c * 90, col = c === 0 ? LAV : ORANGE;
    noStroke(); fill(...col); textSize(16); textAlign(LEFT, CENTER); text(c === 0 ? '電極 X' : '電極 Y', 36, y);
    stroke(...LINEC); strokeWeight(1); line(tx, y, tx + tw, y);
    traceRow(c === 0 ? bx8 : by8, tx, y, tw, 1.6, col, 1.5, NBUF8 - n, n);
  }
  scaleBar(tx + 6, 330, 50, 1.6, 0.5, tw / 2);
  note('結合 c = ' + fmtN(coup8, 1) + '　おくれ ' + lag8 + ' 点 = ' + lag8 * 4 + ' ms（10 Hz で位相差 ' + fmtN(lag8 * 14.4, 0) + '°）' + (running8 ? '' : '　― 止めています'), tx + 190, 330, INK, 14);
  // ---- 左下：コヒーレンスのスペクトル
  let g = { x: 80, y: 420, w: tw + 30, h: 250, x0: 0, x1: 40, y0: 0, y1: 1 };
  plotAxes(g, '周波数 [Hz]', '2 乗コヒーレンス（0〜1。' + NSEG8 + ' 点の区間 ' + coh8.cnt + ' 個の平均）', [0, 8, 13, 20, 30, 40], [0, 0.5, 1]);
  noStroke(); fill(178, 160, 255, 40); rect(gX(g, 8), g.y, gX(g, 13) - gX(g, 8), g.h);
  let fs = [], cs = []; for (let k = 0; k < coh8.c.length; k++) { let f = (k * FS) / NSEG8; if (f <= 40) { fs.push(f); cs.push(coh8.c[k]); } }
  drawCurve(g, cs, TEAL, 2, fs);
  let lvl = 1 - Math.pow(0.05, 1 / (coh8.cnt / 2 - 1));   // 目安：無関係な 2 つの信号でも、たまたまこのくらいは出る（重なりを考えて区間の数を半分に数えた 95 % の線）
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, lvl), g.x + g.w, gY(g, lvl)); drawingContext.setLineDash([]);
  note('点線：無関係でもたまたま出る高さの目安', g.x + g.w - 250, gY(g, lvl) - 6, DIMC, 12);
  // ---- 右：位相差の円
  let cx = tx + tw + 230, cy = 290, rr = 150;
  if (cx + rr + 60 > width) cx = width - rr - 60;
  noFill(); stroke(...LINEC); strokeWeight(1); ellipse(cx, cy, 2 * rr, 2 * rr); line(cx - rr, cy, cx + rr, cy); line(cx, cy - rr, cx, cy + rr);
  noStroke(); fill(...DIMC); textSize(12); textAlign(LEFT, CENTER); text('0°', cx + rr + 6, cy); textAlign(CENTER, BOTTOM); text('+90°（X が先）', cx, cy - rr - 4); textAlign(CENTER, TOP); text('−90°', cx, cy + rr + 4);
  for (let d of res8.dphi) { noStroke(); fill(178, 160, 255, 110); ellipse(cx + rr * Math.cos(d), cy - rr * Math.sin(d), 6, 6); }
  stroke(...ORANGE); strokeWeight(4); arrowLine(cx, cy, cx + rr * res8.plv * Math.cos(res8.lag), cy - rr * res8.plv * Math.sin(res8.lag), 14);
  note('位相差 Δφ = φX − φY（α の帯域 8〜13 Hz、点 1 つ = ある時刻）', cx - rr - 30, cy - rr - 40, INK, 13);
  let ty = cy + rr + 50, lx = cx - rr - 30;
  note('PLV（矢印の長さ）= ' + fmtN(res8.plv, 2), lx, ty, ORANGE, 18);
  note('平均の位相差 = ' + fmtN((res8.lag * 180) / Math.PI, 0) + '°', lx, ty + 28, INK, 14);
  note('α の帯域のコヒーレンス（平均）= ' + fmtN(bandMean8(coh8.c, NSEG8, 8, 13), 2), lx, ty + 52, TEAL, 14);
  note('点が円の 1 か所に集まる → 矢印が長い → PLV が 1 に近い', lx, ty + 86, DIMC, 13);
  note('PLV は振幅を見ない。コヒーレンスは振幅の関係も見る', lx, ty + 106, DIMC, 13);
  note('頭皮の脳波では、1 つの源が 2 つの電極に同時に届くだけでも', lx, ty + 126, DIMC, 13);
  note('そろって見える（おくれ 0）。合成した信号の模型です', lx, ty + 146, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) coup8 = Math.min(1, +(coup8 + 0.1).toFixed(1));
  if (key === LEFT_ARROW) coup8 = Math.max(0, +(coup8 - 0.1).toFixed(1));
  if (key === UP_ARROW) lag8 = Math.min(24, lag8 + 1);
  if (key === DOWN_ARROW) lag8 = Math.max(0, lag8 - 1);
  if (key === 'n' || key === 'N') { seed8++; resetAll(); }
  if (key === ' ') running8 = !running8;
  if (key === 'r' || key === 'R') { seed8 = 808; coup8 = COUP_START8; lag8 = LAG_START8; resetAll(); }
  if (key === 's' || key === 'S') saveCanvas('phase_synchrony', 'png');
  return false;
}

// やってみよう
// 1. ← で c を 0 にしよう（数秒待つ）。円の上の点はどう散らばる？ PLV は 0 になる？ ならないのはなぜ？
// 2. → で c を 1 にして、↑↓ でおくれを変えよう。矢印の向きはどう変わる？ 25 点（1 周期）おくれると？
// 3. c = 0.5 のとき、波形を目で見て「関係がある」と分かる？ PLV とコヒーレンスは？
// 4. ★ NSEG8 を 1024 にすると、区間は 3 個だけ。c = 0 のコヒーレンスはどうなる？（平均が少ないと、無関係でも高く出る）

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(81);
  let n = 2048, r = sharpNew8(), src = new Float64Array(n + 5); for (let i = 0; i < 500; i++) sharpStep8(r); for (let i = 0; i < n + 5; i++) src[i] = sharpStep8(r);
  let x = src.subarray(5), y = src.subarray(0, n), pl = phaseLock8(x, y, 8, 13), want = (2 * Math.PI * 10 * 5) / FS;
  let ax = analyticBand8(x, 8, 13), th = 1.2, yr = new Float64Array(n); for (let i = 0; i < n; i++) yr[i] = ax.re[i] * Math.cos(th) + ax.im[i] * Math.sin(th);
  let pc = phaseLock8(ax.re, yr, 8, 13);
  check('位相をどの時刻でも同じ 1.2 rad だけおくらせた波となら PLV = 1（' + fmtN(pc.plv, 6) + '、誤差 1e-6）、平均の位相差 = 1.2 rad', near(pc.plv, 1, 1e-6) && near(pc.lag, th, 1e-6) && pc.dphi.length > 100);
  check('時間を 5 点（20 ms）おくらせた波とは PLV = ' + fmtN(pl.plv, 3) + '（0.9 より大きいが 1 より小さい：位相差は周波数ごとにちがう）、平均の位相差 ' + fmtN((pl.lag * 180) / Math.PI, 1) + '° は 2π·10 Hz·20 ms = 72° の ±8° 以内', pl.plv > 0.9 && pl.plv < 0.9999 && Math.abs(pl.lag - want) < (8 * Math.PI) / 180);
  let big = 16384, ga = sharpNew8(), gb = sharpNew8(), ia = new Float64Array(big), ib = new Float64Array(big);
  for (let i = 0; i < big; i++) { ia[i] = sharpStep8(ga); ib[i] = sharpStep8(gb); }
  let pi2 = phaseLock8(ia, ib, 8, 13);
  check('無関係な 2 つの α（16384 点 = 約 66 秒）なら PLV < 0.2（' + fmtN(pi2.plv, 3) + '。0 ちょうどにはならない）', pi2.plv < 0.2 && pi2.plv > 0);
  let cs = coherence8(ia, ia, 256), ci = coherence8(ia, ib, 256), inr = true, one = true;
  for (let k = 0; k < ci.c.length; k++) { if (!(ci.c[k] >= 0 && ci.c[k] <= 1 + 1e-12)) inr = false; if (!near(cs.c[k], 1, 1e-9)) one = false; }
  check('コヒーレンスは 0〜1 の中。同じ信号どうしなら全部の周波数で 1（誤差 1e-9）、無関係なら α の帯域で小さい（' + fmtN(bandMean8(ci.c, 256, 8, 13), 3) + ' < 0.1）', inr && one && ci.cnt > 100 && bandMean8(ci.c, 256, 8, 13) < 0.1);
  let one1 = coherence8(ia.subarray(0, 256), ib.subarray(0, 256), 256), all1 = true; for (let k = 1; k < 100; k++) if (!near(one1.c[k], 1, 1e-9)) all1 = false;
  check('区間が 1 つだけだと、無関係な信号でもコヒーレンスは 1 になってしまう（だから平均がいる）', one1.cnt === 1 && all1);
  let runC = (c) => { let g = pairNew8(), a = new Float64Array(8192), b = new Float64Array(8192); for (let i = 0; i < 8192; i++) { let v = pairStep8(g, c, 5); a[i] = v[0]; b[i] = v[1]; } return [phaseLock8(a, b, 8, 13).plv, bandMean8(coherence8(a, b, 256).c, 256, 8, 13)]; };
  let lo = runC(0.2), hi = runC(0.8);
  rngPop();
  check('結合を強くすると PLV もコヒーレンスも上がる（c = 0.2：' + fmtN(lo[0], 2) + '・' + fmtN(lo[1], 2) + '、c = 0.8：' + fmtN(hi[0], 2) + '・' + fmtN(hi[1], 2) + '）', hi[0] > lo[0] + 0.2 && hi[1] > lo[1] + 0.2);
  let sn = new Float64Array(1024); for (let i = 0; i < 1024; i++) sn[i] = 3 * Math.cos((2 * Math.PI * 41 * i) / 1024);
  let an = analyticBand8(sn, 5, 15), okA = true; for (let i = 0; i < 1024; i++) if (!near(Math.hypot(an.re[i], an.im[i]), 3, 1e-9) || !near(an.re[i], sn[i], 1e-9)) okA = false;
  check('解析信号：FFT の刻みにちょうど合う余弦波（振幅 3、約 10 Hz）では、実部 = もとの波、大きさ = 3（誤差 1e-9）', okA);
  let mk = (seed) => { rngPush(seed); let g = pairNew8(), o = []; for (let i = 0; i < 300; i++) o.push(pairStep8(g, 0.7, 5)[1]); rngPop(); return intHash([o]); };
  check('同じ種なら同じ波形（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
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
// ---- 高速フーリエ変換（基数 2）と、パワースペクトル（ウェルチ法：ハン窓、半分ずつ重ねて平均）
function fftInPlace(re, im) {          // 長さは 2 のべき。その場で書きかえる
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        let a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function segPsd(x, start, nseg, useHann) {   // 1 区間の片側パワースペクトル密度 [単位²/Hz]。全部の周波数で足して df をかけると、区間の 2 乗平均（窓の重みつき）
  let re = new Float64Array(nseg), im = new Float64Array(nseg), ws = 0;
  for (let i = 0; i < nseg; i++) { let w = useHann ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / nseg) : 1; re[i] = x[start + i] * w; ws += w * w; }
  fftInPlace(re, im);
  let p = new Float64Array(nseg / 2 + 1);
  for (let k = 0; k <= nseg / 2; k++) p[k] = ((k === 0 || k === nseg / 2 ? 1 : 2) * (re[k] * re[k] + im[k] * im[k])) / (ws * FS);
  return p;
}
function welchPsd(x, nseg) {           // 長い記録を nseg 点の区間（半分ずつ重ねる）に分け、スペクトルを平均する。p[k] は周波数 k·FS/nseg
  let p = new Float64Array(nseg / 2 + 1), cnt = 0;
  for (let s = 0; s + nseg <= x.length; s += nseg / 2) { let q = segPsd(x, s, nseg, true); for (let k = 0; k < p.length; k++) p[k] += q[k]; cnt++; }
  if (cnt) for (let k = 0; k < p.length; k++) p[k] /= cnt;
  return p;
}
function psdBand(p, nseg, f1, f2) {    // f1 ≤ f < f2 の帯域のパワー [単位²]（密度 × 周波数の刻み df の和）
  let df = FS / nseg, s = 0;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f < f2) s += p[k] * df; }
  return s;
}
function psdPeak(p, nseg, f1, f2) {    // f1〜f2 でいちばん強い周波数 [Hz]
  let df = FS / nseg, bk = -1;
  for (let k = 0; k < p.length; k++) { let f = k * df; if (f >= f1 && f <= f2 && (bk < 0 || p[k] > p[bk])) bk = k; }
  return bk * df;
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
