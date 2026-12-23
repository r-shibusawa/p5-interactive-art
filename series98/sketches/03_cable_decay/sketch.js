// ============================================
// 03 ケーブルを伝わると弱まる ─ チャネルが開かない「受け身」の樹状突起は、水もれするホースのようなもの。
// 左はしに電流を入れつづけると、電位は遠くへ行くほど小さくなり、落ち着いたあとは V(x) = V(0)·exp(−x/λ)。
//   長さ定数 λ = √( (d/4) · Rm / Ri )　　d 太さ、Rm 膜の抵抗 [Ω·cm²]、Ri 中の液の抵抗 [Ω·cm]
// 太いほど、膜がもれにくいほど、遠くまで届く。モデル：100 µm の区画を 60 個つないだ鎖（6 mm、両はしは閉じている）。
//   各区画：C·dV/dt = −V/R膜 + (となりとの電位の差)/R軸 + I　　積分は RK4、きざみ 0.02 ms（固定）。V は静止からの差 [mV]
// ← → 太さ d　↑↓ 膜の抵抗 Rm　スペース 電流を入れ直す　R もどす　S 画像を保存
// ============================================

const NSEG3 = 60, DX3 = 100;             // 区画の数と長さ [µm]
const RI3 = 150, CM3 = 1;                // ★ 中の液の抵抗 [Ω·cm]、膜の容量 [µF/cm²]
const IINJ3 = 0.025;                     // ★ 左はしに入れる電流 [nA]
const DT3 = 0.02;                        // RK4 のきざみ [ms]
const STEPS3 = 25;                       // ★ 1 フレームに進める回数（25 × 0.02 = 0.5 ms）
let diam3 = 2, rMem3 = 20000, vSeg3 = new Float64Array(NSEG3), tNow3 = 0;
let cabK1 = new Float64Array(NSEG3), cabK2 = new Float64Array(NSEG3), cabK3 = new Float64Array(NSEG3), cabK4 = new Float64Array(NSEG3), cabTmp = new Float64Array(NSEG3);

function lambdaOf(dUm, rm, ri) { return 1e4 * Math.sqrt(((dUm * 1e-4) / 4) * rm / ri); }   // 長さ定数 [µm]
function cableCoef(dUm, rm) {            // 1 区画の式の係数（単位は ms と mV にそろえる）
  let d = dUm * 1e-4, dx = DX3 * 1e-4, area = Math.PI * d * dx;                 // [cm]、[cm²]
  let cap = CM3 * 1e-6 * area, gLeak = area / rm, gAx = (Math.PI * d * d / 4) / (RI3 * dx);   // [F]、[S]、[S]
  return { leak: (gLeak / cap) * 1e-3, ax: (gAx / cap) * 1e-3, inj: (IINJ3 * 1e-9 / cap) * 1e-3 * 1e3 };   // [1/ms]、[1/ms]、[mV/ms]
}
function cableDeriv(v, co, o) {          // となりとの電位の差で電流が流れる。両はしは閉じている（外へは流れない）
  for (let i = 0; i < NSEG3; i++) {
    let lft = i > 0 ? v[i - 1] - v[i] : 0, rgt = i < NSEG3 - 1 ? v[i + 1] - v[i] : 0;
    o[i] = -co.leak * v[i] + co.ax * (lft + rgt) + (i === 0 ? co.inj : 0);
  }
}
function cableStep(v, co, dt) {          // RK4 で dt だけ進める
  cableDeriv(v, co, cabK1);
  for (let i = 0; i < NSEG3; i++) cabTmp[i] = v[i] + 0.5 * dt * cabK1[i];
  cableDeriv(cabTmp, co, cabK2);
  for (let i = 0; i < NSEG3; i++) cabTmp[i] = v[i] + 0.5 * dt * cabK2[i];
  cableDeriv(cabTmp, co, cabK3);
  for (let i = 0; i < NSEG3; i++) cabTmp[i] = v[i] + dt * cabK3[i];
  cableDeriv(cabTmp, co, cabK4);
  for (let i = 0; i < NSEG3; i++) v[i] = clampv(v[i] + (dt / 6) * (cabK1[i] + 2 * cabK2[i] + 2 * cabK3[i] + cabK4[i]), -1e4, 1e4);
}
function cableSteady(co) {               // 落ち着いたあとの答えを、連立 1 次方程式（3 本の対角線）で直接とく
  let a = new Float64Array(NSEG3), b = new Float64Array(NSEG3), c = new Float64Array(NSEG3), r = new Float64Array(NSEG3);
  for (let i = 0; i < NSEG3; i++) { let nb = (i > 0 ? 1 : 0) + (i < NSEG3 - 1 ? 1 : 0); a[i] = i > 0 ? -co.ax : 0; c[i] = i < NSEG3 - 1 ? -co.ax : 0; b[i] = co.leak + nb * co.ax; r[i] = i === 0 ? co.inj : 0; }
  for (let i = 1; i < NSEG3; i++) { let m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; }
  let v = new Float64Array(NSEG3); v[NSEG3 - 1] = r[NSEG3 - 1] / b[NSEG3 - 1];
  for (let i = NSEG3 - 2; i >= 0; i--) v[i] = (r[i] - c[i] * v[i + 1]) / b[i];
  return v;
}
function valueAt(v, xUm) { let f = clampv(xUm / DX3, 0, NSEG3 - 1.0001), i = Math.floor(f); return v[i] + (v[i + 1] - v[i]) * (f - i); }   // 区画のあいだは直線でつなぐ

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('ケーブルを伝わると弱まる：受け身の樹状突起', '← → 太さ d　↑↓ 膜の抵抗 Rm　スペース 電流を入れ直す　R もどす　S 画像を保存');
  let co = cableCoef(diam3, rMem3), lam = lambdaOf(diam3, rMem3, RI3), tau = rMem3 * CM3 * 1e-3, fin = cableSteady(co);
  for (let k = 0; k < STEPS3; k++) { cableStep(vSeg3, co, DT3); tNow3 += DT3; }
  // ---- 上：樹状突起の絵（明るさ = 電位）
  let x = 90, w = width - 180, ty = 118, th = clampv(8 + diam3 * 5, 10, 48), segW = w / NSEG3, vTop = Math.max(1e-9, fin[0]);
  for (let i = 0; i < NSEG3; i++) { let u = clampv(vSeg3[i] / vTop, 0, 1); noStroke(); fill(40 + 215 * u, 34 + 180 * u, 60 + 4 * u); rect(x + i * segW, ty + 28 - th / 2, segW + 0.6, th); }
  stroke(...CYA); strokeWeight(2); line(x + segW / 2, ty - 6, x + segW / 2, ty + 28 - th / 2); noStroke(); fill(...CYA); triangle(x + segW / 2 - 6, ty + 20 - th / 2, x + segW / 2 + 6, ty + 20 - th / 2, x + segW / 2, ty + 28 - th / 2);
  note('電流 ' + IINJ3 * 1000 + ' pA', x + segW / 2 + 10, ty + 2, CYA, 13);
  // ---- 下：V(x) のグラフ
  let yTop = Math.max(2, Math.ceil(vTop * 1.15 / 2) * 2), g = { x, y: ty + 96, w, h: height - ty - 96 - 150, x0: 0, x1: (NSEG3 - 1) * DX3, y0: 0, y1: yTop };
  let yt = []; for (let v = 0; v <= yTop + 1e-9; v += yTop > 24 ? 8 : yTop > 12 ? 4 : 2) yt.push(v);
  plotAxes(g, '左はしからの距離 x [µm]', '電位（静止からの差）V [mV]', [0, 1000, 2000, 3000, 4000, 5000], yt);
  let xs = [], ex = []; for (let i = 0; i < NSEG3; i++) { xs.push(i * DX3); ex.push(fin[0] * Math.exp(-i * DX3 / lam)); }
  stroke(...CYA); strokeWeight(1.5); drawingContext.setLineDash([6, 5]); let pts = []; for (let i = 0; i < NSEG3; i++) pts.push([gX(g, xs[i]), gY(g, ex[i])]); polyline(pts); drawingContext.setLineDash([]);
  drawCurve(g, vSeg3, YEL, 3, xs);
  if (lam < g.x1) {                       // x = λ の印：ここで 1/e = 36.8%
    stroke(...VIO); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(gX(g, lam), g.y, gX(g, lam), g.y + g.h); drawingContext.setLineDash([]);
    note('x = λ = ' + fmtN(lam, 0) + ' µm', gX(g, lam) + 8, g.y + 18, VIO, 14); note('ここで 36.8%（1/e）', gX(g, lam) + 8, g.y + 38, VIO, 13);
    noStroke(); fill(...VIO); circle(gX(g, lam), gY(g, fin[0] / Math.E), 9);
  }
  legend(g.x + g.w - 330, g.y + 18, [[YEL, '今の V(x)（時刻 ' + fmtN(Math.min(tNow3, 9999), 0) + ' ms）'], [CYA, '式 V(0)·exp(−x/λ)（落ち着いたあと）']]);
  // ---- 数字
  let by = height - 104;
  note('太さ d = ' + fmtN(diam3, 1) + ' µm', 30, by, INK, 16); note('膜の抵抗 Rm = ' + rMem3 + ' Ω·cm²', 220, by, INK, 16); note('中の液の抵抗 Ri = ' + RI3 + ' Ω·cm', 500, by, DIMC, 14);
  note('長さ定数 λ = ' + fmtN(lam, 0) + ' µm', 30, by + 34, YEL, 22); note('時定数 τ = Rm·Cm = ' + fmtN(tau, 0) + ' ms', 330, by + 34, DIMC, 15);
  note('左はしの電位 ' + fmtN(vSeg3[0], 2) + ' mV　→　1000 µm 先では ' + fmtN(valueAt(vSeg3, 1000), 2) + ' mV（' + fmtN(100 * valueAt(vSeg3, 1000) / Math.max(1e-9, vSeg3[0]), 0) + '%）', 620, by + 34, INK, 15);
  note('遠いシナプスの入力は、細胞体に着くまでに小さくなる。太さを 4 倍にして、やっと λ は 2 倍（√d に比例）', 30, by + 62, DIMC, 13);
  drawSelfTest();
}
function restart3() { vSeg3.fill(0); tNow3 = 0; }
function keyPressed() {
  if (key === RIGHT_ARROW) diam3 = clampv(diam3 * 2, 0.5, 8);
  if (key === LEFT_ARROW) diam3 = clampv(diam3 / 2, 0.5, 8);
  if (key === UP_ARROW) rMem3 = clampv(rMem3 * 2, 5000, 40000);
  if (key === DOWN_ARROW) rMem3 = clampv(rMem3 / 2, 5000, 40000);
  if (key === ' ') restart3();
  if (key === 'r' || key === 'R') { diam3 = 2; rMem3 = 20000; restart3(); }
  if (key === 's' || key === 'S') saveCanvas('cable_decay', 'png');
  return false;
}

// やってみよう
// 1. スペースで電流を入れ直す。電位は近くから先に上がり、遠くはおくれて上がる。落ち着くまで何 ms？
// 2. → で太さを 2 倍、4 倍に。λ は何倍になる？ 左はしの電位はどうなる？（太いと電流が逃げやすい）
// 3. ↓ で膜の抵抗を小さく（もれやすく）すると、λ と τ はそれぞれどうなる？
// 4. 1000 µm 先に何 % 届くかを、d = 0.5、2、8 µm でくらべよう
// 5. 弱まらずに遠くまで運ぶには？ → 活動電位（04）と髄鞘（08）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let lam = lambdaOf(2, 20000, 150);
  check('d = 2 µm、Rm = 20000 Ω·cm²、Ri = 150 Ω·cm の長さ定数は 816.5 µm（± 0.1）', near(lam, 816.5, 0.1));
  check('λ は √d と √Rm に比例：太さ 4 倍で 2 倍、Rm 2 倍で √2 倍', near(lambdaOf(8, 20000, 150) / lam, 2, 1e-9) && near(lambdaOf(2, 40000, 150) / lam, Math.SQRT2, 1e-9));
  let co = cableCoef(2, 20000), v = new Float64Array(NSEG3);
  for (let k = 0; k < 12500; k++) cableStep(v, co, DT3);   // 250 ms（τ = 20 ms の 12 倍以上）
  let ratio = valueAt(v, lam) / v[0];
  check('RK4 で落ち着いたあと、x = λ の電位は左はしの 1/e（± 1%）：' + fmtN(ratio, 4), v[0] > 1 && Math.abs(ratio / Math.exp(-1) - 1) < 0.01);
  let fin = cableSteady(co), worst = 0; for (let i = 0; i < NSEG3; i++) worst = Math.max(worst, Math.abs(v[i] - fin[i]) / fin[0]);
  check('時間を進めた答え = 連立方程式を直接といた答え（差は左はしの 0.1% 未満）', worst < 1e-3);
  let len = (NSEG3 - 1) * DX3, w2 = 0; for (let i = 0; i < NSEG3; i++) w2 = Math.max(w2, Math.abs(fin[i] / fin[0] - Math.cosh((len - i * DX3) / lam) / Math.cosh(len / lam)));
  check('閉じたはしのケーブルの式 cosh((L − x)/λ) / cosh(L/λ) と、どの区画でも 1% 以内で合う', w2 < 0.01);
  let mono = true; for (let i = 1; i < NSEG3; i++) if (!(fin[i] < fin[i - 1]) || !(fin[i] > 0)) mono = false;
  check('電位は遠くへ行くほど小さく、マイナスにはならない', mono);
  let rIn = fin[0] / IINJ3, rTheory = (RI3 * lam * 1e-4) / (Math.PI * 1e-8) * 1e-6;   // [MΩ]：Ri·λ / (π·(d/2)²)
  check('入力抵抗 V(0)/I は式 Ri·λ/(π(d/2)²) = ' + fmtN(rTheory, 0) + ' MΩ と 10% 以内（区画に分けた分のずれ）', Math.abs(rIn / rTheory - 1) < 0.1);
  let wide = cableSteady(cableCoef(8, 20000));
  check('太さ 8 µm では 1000 µm 先に届く割合が 2 µm より大きい', wide[10] / wide[0] > fin[10] / fin[0] + 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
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
