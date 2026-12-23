// ============================================
// 12 集団で表す ─ 好みの方向がちがう N 個の細胞のスパイク数から、もとの方向を読み出す（復号）。
// 細胞 i の発火の速さ：r_i = b + a·cos(θ − θ_i)（好みの方向 θ_i は 360° を N 等分）。T 秒間のスパイク数 n_i はポアソン分布。
// 集団ベクトル：各細胞の好みの方向の矢印を、スパイク数 n_i 倍して全部足す。その和の向きが、読み出した方向。
// （サルの運動野の細胞で、腕を動かす方向をこの方法で読み出した報告が 1986 年にある：ゲオルゴポウロスら）
// 誤差の目安は √(2b / (N·T)) / a [rad]。N や T を 4 倍にすると、誤差はおよそ半分。
// マウス 本当の方向（円の中心から見た向き。動かすまでは自動で回る）　↑↓ 細胞の数 N　← → 観測時間 T　N キー 新しい種　スペース 止める　S 画像を保存
// ============================================

const BASE12 = 20, AMP12 = 15;           // ★ b, a [Hz]（b ≥ a なので発火の速さは負にならない）
const NLIST12 = [4, 8, 16, 32, 64, 128]; // 細胞の数の候補
const TLIST12 = [0.1, 0.25, 0.5, 1, 2];  // 観測時間の候補 [s]
const MC12 = 300;                        // ★ 誤差のグラフ 1 点あたりの試行の数
let nIdx12 = 2, tIdx12 = 2, seed12 = 1, truth12 = 60, moved12 = false, run12 = true;
let counts12 = [], decoded12 = 0, trialNo12 = 0, curve12 = [], curveJob12 = 0;

function prefDir(i, n) { return (360 * i) / n; }
function popRates(th, n) { let o = []; for (let i = 0; i < n; i++) o.push(BASE12 + AMP12 * Math.cos(((th - prefDir(i, n)) * Math.PI) / 180)); return o; }
function poissonCount(mu) {              // 平均 mu のポアソン分布の数（一様乱数をかけていき、e^(−mu) を下回るまでの回数）
  let lim = Math.exp(-mu), p = rnd(), k = 0;
  while (p > lim && k < 2000) { p *= rnd(); k++; }
  return k;
}
function sampleCounts(th, n, tObs) { return popRates(th, n).map((r) => poissonCount(r * tObs)); }
function popVector(cs) {                 // 集団ベクトルの向き [°]（0〜360）
  let x = 0, y = 0, n = cs.length;
  for (let i = 0; i < n; i++) { let a = (prefDir(i, n) * Math.PI) / 180; x += cs[i] * Math.cos(a); y += cs[i] * Math.sin(a); }
  return { deg: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, x, y };
}
function angDiff(a, b) { return ((a - b + 540) % 360) - 180; }   // 角度の差（−180〜180°）
function meanAbsError(n, tObs, trials, seed) {   // 方向も毎回変えて、誤差の絶対値の平均と 2 乗平均の平方根 [°]
  rngPush(seed); let s = 0, s2 = 0;
  for (let k = 0; k < trials; k++) { let th = rnd() * 360, e = angDiff(popVector(sampleCounts(th, n, tObs)).deg, th); s += Math.abs(e); s2 += e * e; }
  rngPop(); return { abs: s / trials, rms: Math.sqrt(s2 / trials) };
}
function theoryRms(n, tObs) { return (Math.sqrt((2 * BASE12) / (n * tObs)) / AMP12) * (180 / Math.PI); }   // 誤差が小さいときの目安 [°]

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(1200 + seed12); newTrial(); restartCurve();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newTrial() { counts12 = sampleCounts(truth12, NLIST12[nIdx12], TLIST12[tIdx12]); decoded12 = popVector(counts12).deg; trialNo12++; }
function restartCurve() { curve12 = []; curveJob12 = 0; }

function draw() {
  darkBg();
  hudTitle('集団で表す：N 個の細胞のスパイク数から方向を読み出す', 'マウス 本当の方向（動かすまでは自動）　↑↓ 細胞の数 N　← → 観測時間 T　N キー 新しい種　スペース 止める／動かす　S 画像を保存');
  let n = NLIST12[nIdx12], tObs = TLIST12[tIdx12], cx = width * 0.26, cy = height * 0.5 + 20, rad = Math.min(width * 0.2, height * 0.3);
  if (run12) {
    truth12 = moved12 ? ((Math.atan2(cy - mouseY, mouseX - cx) * 180) / Math.PI + 360) % 360 : (frameCount * 0.25) % 360;
    if (frameCount % 20 === 0) newTrial();   // 20 フレームごとに新しい観測
  }
  if (curveJob12 < NLIST12.length) { let m = NLIST12[curveJob12]; curve12.push(meanAbsError(m, tObs, MC12, 5000 + seed12 * 100 + curveJob12).rms); curveJob12++; }   // グラフは 1 フレームに 1 点ずつ計算
  // ---- 左：細胞の輪。線の長さ = スパイク数
  noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, rad * 2);
  let top = Math.max(1, (BASE12 + AMP12) * tObs * 1.6);
  for (let i = 0; i < counts12.length; i++) {
    let a = (prefDir(i, counts12.length) * Math.PI) / 180, len = clampv(counts12[i] / top, 0, 1) * rad * 0.55, ux = Math.cos(a), uy = -Math.sin(a);
    stroke(...VIO); strokeWeight(n > 64 ? 2 : 3); line(cx + ux * rad, cy + uy * rad, cx + ux * (rad + len), cy + uy * (rad + len));
    noStroke(); fill(...VIO); circle(cx + ux * rad, cy + uy * rad, n > 64 ? 4 : 7);
  }
  let at = (truth12 * Math.PI) / 180, ad = (decoded12 * Math.PI) / 180;
  stroke(...CYA); strokeWeight(3); line(cx, cy, cx + rad * 0.9 * Math.cos(at), cy - rad * 0.9 * Math.sin(at));
  noStroke(); fill(...CYA); circle(cx + rad * 0.9 * Math.cos(at), cy - rad * 0.9 * Math.sin(at), 10);
  stroke(...YEL); strokeWeight(3); line(cx, cy, cx + rad * 0.75 * Math.cos(ad), cy - rad * 0.75 * Math.sin(ad));
  noStroke(); fill(...YEL); circle(cx + rad * 0.75 * Math.cos(ad), cy - rad * 0.75 * Math.sin(ad), 10);
  legend(30, 108, [[CYA, '本当の方向 ' + fmtN(truth12, 0) + '°'], [YEL, '読み出した方向 ' + fmtN(decoded12, 0) + '°'], [VIO, '細胞（線の長さ = スパイク数）']]);
  note('今回の誤差 ' + fmtN(angDiff(decoded12, truth12), 1) + '°', 30, 184, INK, 16);
  note('細胞 N = ' + n + ' 個　観測時間 T = ' + tObs + ' 秒　スパイクの合計 ' + counts12.reduce((p, c) => p + c, 0) + ' 個　観測 ' + trialNo12 + ' 回目' + (run12 ? '' : '（止めています）'), 30, height - 40, INK, 14);
  note('r_i = ' + BASE12 + ' + ' + AMP12 + '·cos(θ − θ_i) [Hz]、スパイク数はポアソン分布、種 ' + seed12, 30, height - 16, DIMC, 13);
  // ---- 右：誤差と細胞の数（両対数）
  let g = { x: width * 0.56 + 40, y: 150, w: width * 0.44 - 100, h: height * 0.5, x0: Math.log2(NLIST12[0]), x1: Math.log2(NLIST12[NLIST12.length - 1]), y0: 0, y1: 2 };
  plotAxes(g, '細胞の数 N（2 の何乗か）', '誤差（2 乗平均の平方根）[°]、たて軸は 10 の何乗か', NLIST12.map((v) => Math.log2(v)), [0, 0.5, 1, 1.5, 2]);
  let lx = NLIST12.map((v) => Math.log2(v));
  drawCurve(g, NLIST12.map((v) => Math.log10(theoryRms(v, tObs))), CYA, 1.5, lx);
  drawCurve(g, curve12.map((v) => Math.log10(Math.max(v, 1e-3))), YEL, 2.5, lx.slice(0, curve12.length));
  noStroke(); for (let i = 0; i < curve12.length; i++) { fill(...(i === nIdx12 ? MAG : YEL)); circle(gX(g, lx[i]), gY(g, Math.log10(Math.max(curve12[i], 1e-3))), i === nIdx12 ? 12 : 8); }
  legend(g.x + g.w - 250, g.y + 18, [[YEL, MC12 + ' 回の試行で測った誤差'], [CYA, '目安 √(2b/(N·T))/a']]);
  let ty = g.y + g.h + 62;
  note('N = ' + n + '、T = ' + tObs + ' 秒の誤差：測った値 ' + (curve12.length > nIdx12 ? fmtN(curve12[nIdx12], 1) + '°' : '計算中') + '　目安 ' + fmtN(theoryRms(n, tObs), 1) + '°', g.x, ty, INK, 15);
  note('N を 4 倍にすると誤差は約半分（グラフの傾き −1/2）。T を 4 倍にしても同じ', g.x, ty + 26, DIMC, 13);
  note('1 個ずつはあてにならない細胞でも、たくさん集めると正確になる', g.x, ty + 48, DIMC, 13);
  note('N が小さく T も短いと、目安の式（誤差が小さいときの近似）より大きくずれる', g.x, ty + 70, DIMC, 13);
  drawSelfTest();
}
function mouseMoved() { moved12 = true; }
function keyPressed() {
  if (key === UP_ARROW) { nIdx12 = clampv(nIdx12 + 1, 0, NLIST12.length - 1); newTrial(); }
  if (key === DOWN_ARROW) { nIdx12 = clampv(nIdx12 - 1, 0, NLIST12.length - 1); newTrial(); }
  if (key === RIGHT_ARROW) { tIdx12 = clampv(tIdx12 + 1, 0, TLIST12.length - 1); newTrial(); restartCurve(); }
  if (key === LEFT_ARROW) { tIdx12 = clampv(tIdx12 - 1, 0, TLIST12.length - 1); newTrial(); restartCurve(); }
  if (key === 'n' || key === 'N') { seed12++; seedRng(1200 + seed12); newTrial(); restartCurve(); }
  if (key === ' ') run12 = !run12;
  if (key === 's' || key === 'S') saveCanvas('population_code', 'png');
  return false;
}

// やってみよう
// 1. ↓ で N = 4 に。黄色の矢印（読み出し）はどれくらいふらつく？ ↑ で N = 128 にすると？
// 2. ← で T = 0.1 秒に。スパイクが少ないと、読み出しはどうなる？
// 3. 右のグラフで、N が 4 倍になると誤差は何分の 1？ 目安の式と合っている？
// 4. ★ BASE12 を 40 にする（方向に関係ない発火が増える）と、誤差は増える？ 減る？ 式の b を見て予想してから試そう
// 5. ★ AMP12 を 5 にする（方向による差が小さい）と？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let exact = true;
  for (let n of [3, 8, 64]) for (let th of [0, 37.5, 181, 300]) if (Math.abs(angDiff(popVector(popRates(th, n)).deg, th)) > 1e-9) exact = false;
  check('ノイズがなければ（スパイク数 = 発火の速さそのもの）、集団ベクトルは本当の方向とぴったり同じ（N = 3、8、64）', exact);
  check('発火の速さは負にならず、いちばん速い細胞の好みの方向は刺激の方向', popRates(123, 64).every((r) => r >= 0) && near(popRates(90, 8)[2], BASE12 + AMP12, 1e-9));
  check('角度の差は −180〜180° に折り返す（350° と 10° の差は −20°）', angDiff(350, 10) === -20 && angDiff(10, 350) === 20 && angDiff(90, 90) === 0);
  let e8 = meanAbsError(8, 0.5, 400, 11).abs, e64 = meanAbsError(64, 0.5, 400, 12).abs;
  check('N = 8 → 64 で誤差の平均が 1.8 倍以上小さくなる（' + fmtN(e8, 2) + '° → ' + fmtN(e64, 2) + '°、目安は √8 ≈ 2.8 倍）', e8 > 1.8 * e64 && e64 > 0);
  let ta = meanAbsError(16, 0.25, 400, 13).abs, tb = meanAbsError(16, 2, 400, 14).abs;
  check('T = 0.25 → 2 秒でも誤差の平均が 1.8 倍以上小さくなる（' + fmtN(ta, 2) + '° → ' + fmtN(tb, 2) + '°）', ta > 1.8 * tb && tb > 0);
  let r64 = meanAbsError(64, 1, 600, 15).rms, th64 = theoryRms(64, 1);
  check('N = 64、T = 1 秒の誤差は目安 √(2b/(N·T))/a と ± 25% で合う（' + fmtN(r64, 2) + '° と ' + fmtN(th64, 2) + '°）', Math.abs(r64 / th64 - 1) < 0.25);
  rngPush(21); let pc = []; for (let k = 0; k < 4000; k++) pc.push(poissonCount(10)); rngPop();
  check('ポアソン分布の数：平均 10 ± 0.3、分散 / 平均 = 1 ± 0.15（4000 個）', near(meanOf(pc), 10, 0.3) && near(varOf(pc) / meanOf(pc), 1, 0.15));
  rngPush(31); let ca = sampleCounts(50, 32, 1); rngPop(); rngPush(31); let cb = sampleCounts(50, 32, 1); rngPop(); rngPush(32); let cc = sampleCounts(50, 32, 1); rngPop();
  check('同じ種なら同じスパイク数、ちがう種ならちがう', intHash([ca]) === intHash([cb]) && intHash([ca]) !== intHash([cc]));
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
