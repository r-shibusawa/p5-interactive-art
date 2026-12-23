// ============================================
// 11 チューニング曲線 ─ 刺激の「向き」によって、細胞の発火の速さが変わる。ここでは動きの方向（0〜360°、1 周で元にもどる）。
// 余弦型：r(θ) = max(0, b + a·cos(θ − θ₀))　　山型：r(θ) = b + a·exp(κ·(cos(θ − θ₀) − 1))（κ が大きいほど細い山）
// 同じ刺激を見せても、スパイクの数は毎回ちがう（ここではポアソン過程：平均 r·T、分散も r·T）。
// 20 回くり返したラスター図と、12 方向の平均 ± 標準偏差を、もとの曲線に重ねる。乱数は種つき。
// マウス左右 刺激の方向（動かすまでは自動で回る）　1 余弦型　2 山型　← → 好みの方向 θ₀　↑↓ 山の細さ κ　N 新しい種　S 画像を保存
// ============================================

const TOBS11 = 1.0;                      // ★ 1 回の試行の長さ T [s]
const NTRIAL11 = 20;                     // ★ くり返す回数
const COS11 = { base: 15, amp: 25 };     // ★ 余弦型：b, a [Hz]（b < a なので、反対向きでは 0 に切りすてられる）
const BUMP11 = { base: 3, amp: 37 };     // ★ 山型：b, a [Hz]
let kind11 = 0, pref11 = 90, kappa11 = 4, seed11 = 1, stim11 = 0, moved11 = false;
let trials11 = [], trialsBin11 = -1, est11 = [];

function tuneRate(kind, th, pref, kappa) {   // 発火の速さ [Hz]。角度は度
  let c = Math.cos(((th - pref) * Math.PI) / 180);
  return kind === 0 ? Math.max(0, COS11.base + COS11.amp * c) : BUMP11.base + BUMP11.amp * Math.exp(kappa * (c - 1));
}
function poissonTrain(hz, tEnd) {        // 一定の速さのポアソン過程：次のスパイクまでの間隔は指数分布
  let out = []; if (!(hz > 0)) return out;
  for (let t = rndExp(hz); t < tEnd; t += rndExp(hz)) out.push(t);
  return out;
}
function makeTrials(hz, n, seed) { rngPush(seed); let o = []; for (let i = 0; i < n; i++) o.push(poissonTrain(hz, TOBS11)); rngPop(); return o; }
function countStats(trs) { let c = trs.map((t) => t.length); return { mean: meanOf(c), sd: Math.sqrt(varOf(c)) }; }
function measureCurve() {                // 12 方向 × NTRIAL11 回の「実験」
  est11 = [];
  for (let k = 0; k < 12; k++) { let st = countStats(makeTrials(tuneRate(kind11, k * 30, pref11, kappa11), NTRIAL11, seed11 * 1000 + k)); est11.push({ th: k * 30, mean: st.mean / TOBS11, sd: st.sd / TOBS11 }); }
  trialsBin11 = -1;
}
function vectorPref(es) {                // 測った平均から好みの方向を見積もる（ベクトルの和の向き）
  let x = 0, y = 0; for (let e of es) { x += e.mean * Math.cos((e.th * Math.PI) / 180); y += e.mean * Math.sin((e.th * Math.PI) / 180); }
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  measureCurve();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('チューニング曲線：刺激の方向で発火の速さが変わる', 'マウス左右 刺激の方向（動かすまでは自動）　1 余弦型　2 山型　← → 好みの方向　↑↓ 山の細さ κ（山型）　N 新しい種　S 画像を保存');
  stim11 = moved11 ? clampv((mouseX / width) * 360, 0, 359.99) : (frameCount * 0.4) % 360;
  let bin = Math.floor(stim11 / 5), thq = bin * 5, hz = tuneRate(kind11, thq, pref11, kappa11);
  if (bin !== trialsBin11) { trials11 = makeTrials(hz, NTRIAL11, seed11 * 7919 + 100 + bin); trialsBin11 = bin; }
  // ---- 左：チューニング曲線
  let g = { x: 80, y: 128, w: width * 0.5 - 120, h: height * 0.46, x0: 0, x1: 360, y0: 0, y1: 60 };
  plotAxes(g, '刺激の方向 θ [°]', '発火の速さ [Hz]', [0, 90, 180, 270, 360], [0, 20, 40, 60]);
  let xs = [], ys = []; for (let d = 0; d <= 360; d += 2) { xs.push(d); ys.push(tuneRate(kind11, d, pref11, kappa11)); }
  drawCurve(g, ys, YEL, 2.5, xs);
  for (let e of est11) {                 // 測った平均 ± 標準偏差
    stroke(...CYA); strokeWeight(1.5); line(gX(g, e.th), gY(g, e.mean - e.sd), gX(g, e.th), gY(g, e.mean + e.sd));
    noStroke(); fill(...CYA); circle(gX(g, e.th), gY(g, e.mean), 7);
  }
  stroke(...MAG); strokeWeight(1.5); line(gX(g, thq), g.y, gX(g, thq), g.y + g.h);
  noStroke(); fill(...MAG); circle(gX(g, thq), gY(g, hz), 11);
  legend(g.x + 12, g.y + 16, [[YEL, 'もとの曲線 r(θ)'], [CYA, NTRIAL11 + ' 回の平均 ± 標準偏差'], [MAG, '今の刺激']]);
  // ---- 左下：刺激の矢印と数字
  let cx = 130, cy = g.y + g.h + 120, rad = 46, a = (thq * Math.PI) / 180, ap = (pref11 * Math.PI) / 180;
  noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, rad * 2);
  stroke(...YEL); strokeWeight(1.5); drawingContext.setLineDash([4, 4]); line(cx, cy, cx + rad * Math.cos(ap), cy - rad * Math.sin(ap)); drawingContext.setLineDash([]);
  stroke(...MAG); strokeWeight(3); line(cx, cy, cx + rad * Math.cos(a), cy - rad * Math.sin(a));
  noStroke(); fill(...MAG); circle(cx + rad * Math.cos(a), cy - rad * Math.sin(a), 9);
  let tx = cx + rad + 34, st = countStats(trials11);
  note('刺激の方向 θ = ' + thq + '°　（好みの方向 θ₀ = ' + pref11 + '°、点線）', tx, cy - 34, INK, 15);
  note('式の発火の速さ r = ' + fmtN(hz, 1) + ' Hz', tx, cy - 8, YEL, 18);
  note(NTRIAL11 + ' 回の平均 ' + fmtN(st.mean / TOBS11, 1) + ' Hz　標準偏差 ' + fmtN(st.sd / TOBS11, 1) + ' Hz　（ポアソンなら √(r·T)/T = ' + fmtN(Math.sqrt(hz * TOBS11) / TOBS11, 1) + '）', tx, cy + 18, CYA, 14);
  note((kind11 === 0 ? '余弦型　r = max(0, ' + COS11.base + ' + ' + COS11.amp + '·cos(θ − θ₀))' : '山型　r = ' + BUMP11.base + ' + ' + BUMP11.amp + '·exp(κ·(cos(θ − θ₀) − 1))、κ = ' + kappa11) + '　種 ' + seed11, tx, cy + 44, DIMC, 13);
  note('12 方向の平均から見積もった好みの方向（ベクトルの和）：' + fmtN(vectorPref(est11), 0) + '°', tx, cy + 66, DIMC, 13);
  // ---- 右：ラスター図（1 行 = 1 回の試行、1 本の線 = 1 個のスパイク）
  let rx = width * 0.5 + 40, ry = 128, rw = width * 0.5 - 150, rh = height * 0.46, rowH = rh / NTRIAL11;
  panelBox(rx, ry, rw, rh); note('ラスター図：同じ刺激（θ = ' + thq + '°）を ' + NTRIAL11 + ' 回', rx, ry - 7, INK, 13);
  stroke(...YEL); strokeWeight(1.5);
  for (let i = 0; i < trials11.length; i++) for (let t of trials11[i]) { let x = rx + (t / TOBS11) * rw; line(x, ry + i * rowH + 2, x, ry + (i + 1) * rowH - 2); }
  noStroke(); fill(...DIMC); textSize(12); textAlign(LEFT, CENTER);
  for (let i = 0; i < trials11.length; i++) text(trials11[i].length + ' 個', rx + rw + 8, ry + (i + 0.5) * rowH);
  textAlign(CENTER, TOP); for (let t = 0; t <= 1.0001; t += 0.25) text(fmtN(t * TOBS11, 2), rx + t * rw, ry + rh + 4);
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text('時間 [s]', rx + rw, ry + rh + 20); textAlign(LEFT, BASELINE);
  note('同じ刺激でも、スパイクの数は毎回ちがう（右はしの「個」の数字）', rx, ry + rh + 60, INK, 14);
  note('細胞 1 個・1 回だけでは方向を決めにくい → たくさんの細胞を合わせて読む（次の 12）', rx, ry + rh + 84, DIMC, 13);
  note('余弦型は反対向きで 0 Hz に切りすて。山型は好みの近くだけで強く発火し、遠くでは b Hz', rx, ry + rh + 108, DIMC, 13);
  drawSelfTest();
}
function mouseMoved() { moved11 = true; }
function keyPressed() {
  if (key === '1') kind11 = 0;
  if (key === '2') kind11 = 1;
  if (key === LEFT_ARROW) pref11 = (pref11 + 345) % 360;
  if (key === RIGHT_ARROW) pref11 = (pref11 + 15) % 360;
  if (key === UP_ARROW) kappa11 = clampv(kappa11 * 2, 0.5, 32);
  if (key === DOWN_ARROW) kappa11 = clampv(kappa11 / 2, 0.5, 32);
  if (key === 'n' || key === 'N') seed11++;
  if (key === 's' || key === 'S') saveCanvas('tuning_curve', 'png');
  measureCurve();
  return false;
}

// やってみよう
// 1. マウスを左右に動かして、ラスター図がいちばん混むところをさがす。好みの方向 θ₀ と合っている？
// 2. 水色の点（20 回の平均）は黄色の曲線にどれくらい近い？ N で種を変えると、どれくらい動く？
// 3. 2 で山型に。↑↓ で κ を変えると、「この方向だけに答える細胞」と「広く答える細胞」になる
// 4. ★ NTRIAL11 を 5 や 100 にすると、水色の点のばらつきはどうなる？
// 5. ★ TOBS11 を 0.1 秒にすると、1 回の試行で方向を言い当てられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let best = [0, 1].map((kd) => { let b = 0; for (let d = 0; d < 360; d++) if (tuneRate(kd, d, 135, 4) > tuneRate(kd, b, 135, 4)) b = d; return b; });
  check('余弦型も山型も、いちばん速いのは好みの方向（135°）で 40 Hz', best[0] === 135 && best[1] === 135 && near(tuneRate(0, 135, 135, 4), 40, 1e-9) && near(tuneRate(1, 135, 135, 4), 40, 1e-9));
  let okPos = true, okSym = true;
  for (let d = 0; d < 360; d += 7) for (let kd = 0; kd < 2; kd++) { if (!(tuneRate(kd, d, 60, 2) >= 0)) okPos = false; if (!near(tuneRate(kd, 60 + d, 60, 2), tuneRate(kd, 60 - d, 60, 2), 1e-9) || !near(tuneRate(kd, d + 360, 60, 2), tuneRate(kd, d, 60, 2), 1e-9)) okSym = false; }
  check('発火の速さは負にならず、好みの方向について左右対称、360° で元にもどる', okPos && okSym && tuneRate(0, 240, 60, 2) === 0);
  check('山型：反対向きでは b + a·exp(−2κ)、κ が大きいほど細い', near(tuneRate(1, 180, 0, 4), BUMP11.base + BUMP11.amp * Math.exp(-8), 1e-9) && tuneRate(1, 30, 0, 8) < tuneRate(1, 30, 0, 2));
  let many = makeTrials(40, 800, 5), cs = many.map((t) => t.length), mu = meanOf(cs), fano = varOf(cs) / mu;
  check('40 Hz × 1 秒を 800 回：平均のスパイク数は 40 ± 5%（' + fmtN(mu, 2) + '）、分散 / 平均は 1 ± 0.25（' + fmtN(fano, 2) + '）', near(mu, 40 * TOBS11, 2 * TOBS11) && near(fano, 1, 0.25));
  check('スパイクの時刻は 0〜T の中で、小さい順。速さ 0 ならスパイクなし', many.every((t) => t.every((v, i) => v >= 0 && v < TOBS11 && (i === 0 || v > t[i - 1]))) && makeTrials(0, 5, 3).every((t) => t.length === 0));
  let ha = intHash(makeTrials(25, 10, 77)), hb = intHash(makeTrials(25, 10, 77)), hc = intHash(makeTrials(25, 10, 78));
  check('同じ種なら同じスパイク列、ちがう種ならちがう列', ha === hb && ha !== hc);
  let es = []; for (let k = 0; k < 12; k++) { let st = countStats(makeTrials(tuneRate(1, k * 30, 200, 4), 50, 900 + k)); es.push({ th: k * 30, mean: st.mean / TOBS11, sd: st.sd / TOBS11 }); }
  let pv = vectorPref(es), dd = Math.abs(((pv - 200 + 540) % 360) - 180);
  check('12 方向 × 50 回の平均から見積もった好みの方向は、本当の値（200°）から 10° 以内（' + fmtN(pv, 1) + '°）', dd < 10);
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
