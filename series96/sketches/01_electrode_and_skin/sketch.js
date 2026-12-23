// ============================================
// 01 電極と皮膚 ─ 電極と皮膚の境目を「半電池の電圧 E + （抵抗 Rp と容量 Cp の並列）+ 直列抵抗 Rs」の回路（模型）で表す。
// インピーダンスは Z(f) = Rs + Rp / (1 + j·2πf·Rp·Cp)。低い周波数では Rs + Rp、高い周波数では Rs だけになる（低いほど通りにくい）。
// 増幅器の入力インピーダンス Zin との分圧 Zin / (Zin + Z) で、信号がどれだけ増幅器に届くかも計算する。値は模型の目安
// G ゲルあり／乾いた電極　↑↓ Rp　Z 増幅器の Zin　← → 読み取る周波数　S 画像を保存
// ============================================

const PRE01 = [{ name: 'ゲルあり（Ag/AgCl）', rs: 0.3, rp: 50, cp: 47 }, { name: '乾いた電極', rs: 1, rp: 1000, cp: 10 }];   // ★ Rs（kΩ）、Rp（kΩ）、Cp（nF）。模型の目安
const ZIN01 = [1, 10, 100];              // ★ 増幅器の入力インピーダンス（MΩ）
const EHC01 = 0.22;                      // 半電池の電圧（V）。Ag/AgCl 電極でおよそ 0.2 V
let pre01 = 0, rs01 = 0.3, rp01 = 50, cp01 = 47, zi01 = 1, fq01 = 10;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  loadPre01(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function loadPre01(k) { pre01 = k; rs01 = PRE01[k].rs; rp01 = PRE01[k].rp; cp01 = PRE01[k].cp; }
function zElec(f, rs, rp, cp) {          // 電極と皮膚のインピーダンス（kΩ、複素数）。rs, rp は kΩ、cp は nF
  let wt = 2 * Math.PI * f * rp * 1e3 * cp * 1e-9, d = 1 + wt * wt;
  return { re: rs + rp / d, im: (-rp * wt) / d };
}
function zAbs(f, rs, rp, cp) { let z = zElec(f, rs, rp, cp); return Math.hypot(z.re, z.im); }
function cornerHz(rp, cp) { return 1 / (2 * Math.PI * rp * 1e3 * cp * 1e-9); }   // Rp と Cp の並列が Rp/√2 になる周波数
function reach01(f, rs, rp, cp, zinM) {  // 増幅器に届く割合 Zin / (Zin + Z)（複素数）。zinM は MΩ
  let z = zElec(f, rs, rp, cp), zin = zinM * 1000, dr = zin + z.re, den = dr * dr + z.im * z.im;
  return { re: (zin * dr) / den, im: (-zin * z.im) / den };
}
function fmtR(k) { return k >= 1000 ? fmtN(k / 1000, 2) + ' MΩ' : fmtN(k, k < 10 ? 2 : 1) + ' kΩ'; }
function resBox(x, y, w, s) { stroke(...INK); strokeWeight(1.5); fill(...PANEL); rect(x, y - 9, w, 18); note(s, x + w / 2 - textWidth(s) / 2, y - 16, AMBER, 13); }

function draw() {
  screenBg();
  let P = PRE01[pre01], zin = ZIN01[zi01];
  hudTitle('電極と皮膚：低い周波数ほど通りにくい（インピーダンス |Z(f)|）', 'G ' + P.name + '　↑↓ Rp = ' + fmtR(rp01) + '　Z 増幅器の Zin = ' + zin + ' MΩ　← → 読み取る周波数 = ' + fmtN(fq01, fq01 < 10 ? 2 : 0) + ' Hz　S 画像を保存');
  // ---- 左上：回路（模型）
  panelBox(60, 125, 510, 230); note('電極と皮膚の境目の回路（模型）', 60, 117, INK, 13);
  let y = 225; stroke(...INK); strokeWeight(1.5); noFill();
  circle(105, y, 34); line(122, y, 160, y); line(160, y - 14, 160, y + 14); strokeWeight(3); line(168, y - 7, 168, y + 7); strokeWeight(1.5);
  line(168, y, 205, y); line(265, y, 300, y); line(300, y - 35, 300, y + 35); line(300, y - 35, 330, y - 35); line(300, y + 35, 348, y + 35);
  line(356, y + 35, 420, y + 35); line(348, y + 23, 348, y + 47); line(356, y + 23, 356, y + 47); line(390, y - 35, 420, y - 35); line(420, y - 35, 420, y + 35); line(420, y, 500, y);
  line(460, y, 460, y + 30); line(460, y + 66, 460, y + 84); line(448, y + 84, 472, y + 84); line(453, y + 89, 467, y + 89);
  triangle(500, y - 24, 500, y + 24, 544, y);
  let ph = frameCount * 0.08, sp = []; for (let k = 0; k <= 20; k++) sp.push([94 + k * 1.1, y - 6 * Math.sin((k / 20) * 2 * Math.PI + ph)]);
  stroke(...GREEN); polyline(sp);
  resBox(205, y, 60, 'Rs'); resBox(330, y - 35, 60, 'Rp'); stroke(...INK); fill(...PANEL); rect(451, y + 30, 18, 36);
  note('Cp', 342, y + 64, AMBER, 13); note('E', 158, y - 22, AMBER, 13); note('Zin', 476, y + 52, CYAN, 13); note('増幅器', 500, y - 32, DIMC, 12); note('からだ', 86, y + 36, DIMC, 12);
  note('E ≈ ' + EHC01 + ' V（直流）　Rs = ' + fmtR(rs01) + '　Rp = ' + fmtR(rp01) + '　Cp = ' + cp01 + ' nF', 76, 150, INK, 13);
  note('Z(f) = Rs + Rp / (1 + j·2πf·Rp·Cp)　　折れ点 fc = 1/(2π·Rp·Cp) = ' + fmtN(cornerHz(rp01, cp01), 1) + ' Hz', 76, 340, INK, 13);
  // ---- 右上：|Z(f)|（両対数）
  let gZ = { x: 660, y: 125, w: 560, h: 230, x0: 0.1, x1: 10000, y0: 0.1, y1: 10000, lx: true, ly: true };
  plotAxes(gZ, '周波数（Hz）', 'インピーダンス |Z(f)|（kΩ）　緑 = 今の電極、うすい線 = もう一方', [0.1, 1, 10, 100, 1000, 10000], [0.1, 1, 10, 100, 1000, 10000]);
  noStroke(); fill(GREEN[0], GREEN[1], GREEN[2], 22); rect(gX(gZ, 0.1), gZ.y, gX(gZ, 150) - gX(gZ, 0.1), gZ.h); note('心電図の帯（0.05〜150 Hz）', gZ.x + 8, gZ.y + gZ.h - 8, DIMC, 12);
  let fs = []; for (let k = 0; k <= 200; k++) fs.push(0.1 * Math.pow(10, k / 40));
  let O = PRE01[1 - pre01];
  drawCurve(gZ, fs.map((f) => zAbs(f, O.rs, O.rp, O.cp)), DIMC, 1.2, fs);
  drawCurve(gZ, fs.map((f) => zAbs(f, rs01, rp01, cp01)), GREEN, 2.5, fs);
  let zc = zElec(fq01, rs01, rp01, cp01), za = Math.hypot(zc.re, zc.im);
  stroke(...AMBER); strokeWeight(1); line(gX(gZ, fq01), gZ.y, gX(gZ, fq01), gZ.y + gZ.h); noStroke(); fill(...AMBER); circle(gX(gZ, fq01), gY(gZ, za), 9);
  // ---- 右下：増幅器に届く割合
  let gR = { x: 660, y: 440, w: 560, h: 200, x0: 0.1, x1: 10000, y0: 0, y1: 100, lx: true };
  plotAxes(gR, '周波数（Hz）', '増幅器に届く大きさ |Zin / (Zin + Z)|（%）　Zin = ' + zin + ' MΩ', [0.1, 1, 10, 100, 1000, 10000], [0, 25, 50, 75, 100]);
  drawCurve(gR, fs.map((f) => { let r = reach01(f, O.rs, O.rp, O.cp, zin); return 100 * Math.hypot(r.re, r.im); }), DIMC, 1.2, fs);
  drawCurve(gR, fs.map((f) => { let r = reach01(f, rs01, rp01, cp01, zin); return 100 * Math.hypot(r.re, r.im); }), GREEN, 2.5, fs);
  let rc = reach01(fq01, rs01, rp01, cp01, zin), ra = Math.hypot(rc.re, rc.im), rph = Math.atan2(rc.im, rc.re);
  stroke(...AMBER); strokeWeight(1); line(gX(gR, fq01), gR.y, gX(gR, fq01), gR.y + gR.h); noStroke(); fill(...AMBER); circle(gX(gR, fq01), gY(gR, 100 * ra), 9);
  // ---- 左下：読み取る周波数の正弦波（からだの 1 mV → 増幅器の入口）
  let gT = { x: 70, y: 440, w: 500, h: 130, x0: 0, x1: 3, y0: -1.2, y1: 1.2 };
  plotAxes(gT, '時間（周期）', fmtN(fq01, fq01 < 10 ? 2 : 0) + ' Hz の 1 mV：うすい線 = からだ、緑 = 増幅器の入口（mV）', [0, 1, 2, 3], [-1, 0, 1]);
  let a = [], b = [], xs = [], sh = (frameCount * 0.01) % 1;
  for (let k = 0; k <= 240; k++) { let u = (3 * k) / 240; xs.push(u); a.push(Math.sin(2 * Math.PI * (u + sh))); b.push(ra * Math.sin(2 * Math.PI * (u + sh) + rph)); }
  drawCurve(gT, a, DIMC, 1.2, xs); drawCurve(gT, b, GREEN, 2, xs);
  note('読み取り（' + fmtN(fq01, fq01 < 10 ? 2 : 0) + ' Hz）：|Z| = ' + fmtR(za) + '　位相 ' + fmtN((Math.atan2(zc.im, zc.re) * 180) / Math.PI, 1) + '°　届く大きさ ' + fmtN(100 * ra, 2) + ' %', 70, 632, AMBER, 14);
  note('f → 0 で |Z| → Rs + Rp = ' + fmtR(rs01 + rp01) + '　　f → ∞ で |Z| → Rs = ' + fmtR(rs01), 70, 658, INK, 13);
  note('半電池の電圧 E は直流で、心電図（約 1 mV）の約 ' + Math.round(EHC01 * 1000) + ' 倍。2 つの電極で差し引いても残るずれは、ハイパスで取る（06）', 70, 700, DIMC, 13);
  note('Z が大きく、左右の電極でそろっていないと、同相のハムが差に変わる（02）。Zin は Z よりずっと大きくしておく', 70, 722, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'g' || key === 'G') loadPre01(1 - pre01);
  if (key === UP_ARROW) rp01 = Math.min(5000, +(rp01 * 2).toPrecision(3));
  if (key === DOWN_ARROW) rp01 = Math.max(5, +(rp01 / 2).toPrecision(3));
  if (key === 'z' || key === 'Z') zi01 = (zi01 + 1) % ZIN01.length;
  if (key === RIGHT_ARROW) fq01 = Math.min(10000, +(fq01 * Math.pow(10, 0.25)).toPrecision(3));
  if (key === LEFT_ARROW) fq01 = Math.max(0.1, +(fq01 / Math.pow(10, 0.25)).toPrecision(3));
  if (key === 's' || key === 'S') saveCanvas('electrode_and_skin', 'png');
  return false;
}

// やってみよう
// 1. G でゲルあり・乾いた電極を切りかえよう。10 Hz での |Z| は何倍ちがう？ 1000 Hz では？
// 2. 乾いた電極で Z を押して Zin を 1 MΩ にすると、低い周波数の信号は何 % しか届かない？ 100 MΩ なら？
// 3. ↑↓ で Rp を変えると、折れ点 fc はどちらへ動く？ 式 fc = 1/(2π·Rp·Cp) で確かめよう
// 4. ★ PRE01 に自分の電極（たとえば Rp = 200 kΩ、Cp = 22 nF）を足して、心電図の帯でのようすをくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok0 = true, okI = true, mono = true;
  for (let p of PRE01) {
    if (!near(zAbs(1e-7, p.rs, p.rp, p.cp) / (p.rs + p.rp), 1, 1e-9)) ok0 = false;
    if (!near(zAbs(1e10, p.rs, p.rp, p.cp) / p.rs, 1, 1e-6)) okI = false;
    let prev = Infinity; for (let k = 0; k <= 100; k++) { let v = zAbs(0.01 * Math.pow(10, k / 12), p.rs, p.rp, p.cp); if (!(v < prev)) mono = false; prev = v; }
  }
  check('f → 0 で |Z| = Rs + Rp（相対誤差 1e-9 以内。ゲルあり・乾いた電極の両方）', ok0);
  check('f → ∞ で |Z| = Rs（相対誤差 1e-6 以内）', okI);
  check('|Z(f)| は周波数が上がると必ず小さくなる（0.01 Hz〜2 MHz の 101 点）', mono);
  let p = PRE01[0], fc = cornerHz(p.rp, p.cp), z = zElec(fc, p.rs, p.rp, p.cp);
  check('折れ点 fc = ' + fmtN(fc, 1) + ' Hz では、並列の部分が Rp/2 − j·Rp/2（大きさ Rp/√2、位相 −45°）', near(z.re - p.rs, p.rp / 2, 1e-9) && near(z.im, -p.rp / 2, 1e-9) && fc > 60 && fc < 75);
  let closed = (f) => Math.sqrt(Math.pow(p.rs + p.rp / (1 + Math.pow(2 * Math.PI * f * p.rp * p.cp * 1e-6, 2)), 2) + Math.pow((p.rp * 2 * Math.PI * f * p.rp * p.cp * 1e-6) / (1 + Math.pow(2 * Math.PI * f * p.rp * p.cp * 1e-6, 2)), 2));
  check('複素数の計算 = 閉じた式（3 Hz・68 Hz・900 Hz、相対誤差 1e-12 以内）', [3, 68, 900].every((f) => near(zAbs(f, p.rs, p.rp, p.cp) / closed(f), 1, 1e-12)));
  let d = PRE01[1], r1 = reach01(1, d.rs, d.rp, d.cp, 1), r2 = reach01(1000, d.rs, d.rp, d.cp, 1), m1 = Math.hypot(r1.re, r1.im), m2 = Math.hypot(r2.re, r2.im);
  check('乾いた電極・Zin = 1 MΩ：1 Hz では約半分（' + fmtN(100 * m1, 1) + ' %）しか届かず、1000 Hz ではほぼ全部（' + fmtN(100 * m2, 1) + ' %）', near(m1, 0.5, 0.02) && m2 > 0.98 && m2 < 1);
  let r0 = reach01(1e-7, d.rs, d.rp, d.cp, 10);
  check('直流での分圧 = Zin / (Zin + Rs + Rp)（1e-9 以内）、10 Hz では乾いた電極の |Z| がゲルありより大きい', near(r0.re, 10000 / (10000 + d.rs + d.rp), 1e-9) && zAbs(10, d.rs, d.rp, d.cp) > 5 * zAbs(10, p.rs, p.rp, p.cp));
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
