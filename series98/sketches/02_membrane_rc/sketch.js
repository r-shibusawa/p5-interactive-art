// ============================================
// 02 膜は RC 回路 ─ 膜はイオンを少し通す抵抗 R と、電気をためるコンデンサ C を並べた回路と同じはたらきをする。
//   C · dV/dt = −(V − V静止) / R + I(t)　　時定数 τ = R·C
// 電流を流しても電位はすぐには上がらず、τ だけたって 63.2% に届く。短い入力は小さく、続けて入れると足し合わさる。
// 値：R = 100 MΩ、C = 100 pF → τ = 10 ms。電流 0.1 nA で最後は R·I = 10 mV 上がる。積分は RK4、きざみ 0.05 ms（固定）。
// マウスを押しているあいだ電流を流す　↑↓ 電流の大きさ　← → 容量 C（τ が変わる）　スペース 自動の入力を止める／動かす　R もどす　S 画像を保存
// ============================================

const RMEM2 = 100;                       // ★ 膜の抵抗 [MΩ]
const VREST2 = -65;                      // 静止膜電位 [mV]
const DT2 = 0.05;                        // RK4 のきざみ [ms]
const STEPS2 = 20;                       // ★ 1 フレームに進める回数（20 × 0.05 = 1 ms）
const WIN2 = 320;                        // 画面に出す時間の幅 [ms]
let cMem2 = 100, iAmp2 = 0.1, auto2 = true, vNow2 = VREST2, tNow2 = 0, recT2 = [], recV2 = [], recI2 = [];

function tauOf(rMohm, cPf) { return rMohm * cPf * 1e-3; }   // MΩ × pF = µs → ms
function rcDeriv(v, iNa, rMohm, cPf) { return (-(v - VREST2) + rMohm * iNa) / tauOf(rMohm, cPf); }   // [mV/ms]（MΩ × nA = mV）
function rcStep(v, iNa, rMohm, cPf, dt) {  // RK4 で dt だけ進める（電流は 1 きざみのあいだ一定）
  let k1 = rcDeriv(v, iNa, rMohm, cPf), k2 = rcDeriv(v + 0.5 * dt * k1, iNa, rMohm, cPf), k3 = rcDeriv(v + 0.5 * dt * k2, iNa, rMohm, cPf), k4 = rcDeriv(v + dt * k3, iNa, rMohm, cPf);
  return clampv(v + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4), -500, 500);
}
function autoInput(t) {                  // 自動の入力（320 ms でくり返す）：長い入力 → 短い入力 1 発 → 短い入力 6 連発
  let u = t % WIN2;
  if (u >= 20 && u < 90) return 1;
  if (u >= 150 && u < 152) return 1;
  for (let k = 0; k < 6; k++) if (u >= 220 + 6 * k && u < 222 + 6 * k) return 1;
  return 0;
}
function rcRun(iFn, tEnd, rMohm, cPf, every) {   // 静止から tEnd まで。every きざみごとに V を記録
  let v = VREST2, n = Math.round(tEnd / DT2), out = [];
  for (let k = 0; k < n; k++) { v = rcStep(v, iFn(k * DT2), rMohm, cPf, DT2); if ((k + 1) % every === 0) out.push(v); }
  return out;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('膜は RC 回路：ゆっくり上がり、足し合わさる', 'マウスを押しているあいだ電流を流す　↑↓ 電流の大きさ　← → 容量 C（τ が変わる）　スペース 自動の入力　R もどす　S 画像を保存');
  for (let k = 0; k < STEPS2; k++) {
    let on = (mouseIsPressed ? 1 : 0) + (auto2 ? autoInput(tNow2) : 0), iNa = iAmp2 * Math.min(1, on);
    vNow2 = rcStep(vNow2, iNa, RMEM2, cMem2, DT2); tNow2 += DT2;
    if (k % 4 === 3) { recT2.push(tNow2); recV2.push(vNow2); recI2.push(iNa); }
  }
  while (recT2.length && recT2[0] < tNow2 - WIN2) { recT2.shift(); recV2.shift(); recI2.shift(); }
  let tau = tauOf(RMEM2, cMem2), vInf = RMEM2 * iAmp2, t1 = Math.max(WIN2, tNow2), t0 = t1 - WIN2;
  let x = 80, w = width - 400, top = 112, hAll = height - top - 80, ticks = []; for (let t = Math.ceil(t0 / 40) * 40; t <= t1; t += 40) ticks.push(t);
  let yTop = Math.max(12, Math.ceil(vInf * 1.15 / 4) * 4);
  let g1 = { x, y: top, w, h: hAll * 0.66, x0: t0, x1: t1, y0: VREST2 - 2, y1: VREST2 + yTop };
  let g2 = { x, y: top + hAll * 0.66 + 46, w, h: hAll * 0.34 - 60, x0: t0, x1: t1, y0: 0, y1: 0.42 };
  let yt = []; for (let v = VREST2; v <= VREST2 + yTop; v += yTop > 24 ? 8 : 4) yt.push(v);
  plotAxes(g1, '', '膜電位 V [mV]', ticks, yt);
  hLine(g1, VREST2 + vInf, CYA, '最後の値 V静止 + R·I = ' + fmtN(VREST2 + vInf, 1) + ' mV');
  hLine(g1, VREST2 + 0.632 * vInf, VIO, '63.2%（τ だけたつと、ここ）');
  drawCurve(g1, recV2, YEL, 2.5, recT2);
  plotAxes(g2, '時間 [ms]', '電流 I [nA]', ticks, [0, 0.2, 0.4]);
  drawCurve(g2, recI2, CYA, 2, recT2);
  // ---- 右：回路の絵と数字
  let rx = x + w + 40, ry = top + 10;
  drawCircuit(rx, ry, 230, 170);
  note('抵抗 R = ' + RMEM2 + ' MΩ', rx, ry + 210, INK, 15);
  note('容量 C = ' + fmtN(cMem2, 0) + ' pF', rx, ry + 234, INK, 15);
  note('時定数 τ = R·C', rx, ry + 270, DIMC, 13); note(fmtN(tau, 1) + ' ms', rx, ry + 300, YEL, 26);
  note('電流 I = ' + fmtN(iAmp2, 2) + ' nA', rx, ry + 336, CYA, 15);
  note('R·I = ' + fmtN(vInf, 1) + ' mV', rx, ry + 360, CYA, 15);
  note('今の V = ' + fmtN(vNow2, 2) + ' mV', rx, ry + 396, INK, 15);
  note(auto2 ? '自動の入力：長い → 短い 1 発 → 短い 6 連発' : '自動の入力は止めています（マウスを押してみよう）', 30, height - 36, DIMC, 13);
  note('短い 1 発（2 ms）は小さいが、6 連発は前の分が消える前に次が来るので足し合わさる（時間的加重）', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function drawCircuit(x, y, w, h) {       // 膜の回路：抵抗 R と電池（V静止）の枝、コンデンサ C の枝が、外と内のあいだに並ぶ
  panelBox(x, y, w, h);
  let xa = x + w * 0.3, xb = x + w * 0.7, yt = y + 30, yb = y + h - 30, ym = (yt + yb) / 2;
  stroke(...INK); strokeWeight(2); noFill();
  line(x + 20, yt, x + w - 20, yt); line(x + 20, yb, x + w - 20, yb);
  line(xa, yt, xa, yt + 12); beginShape(); for (let k = 0; k <= 6; k++) vertex(xa + (k === 0 || k === 6 ? 0 : k % 2 ? 8 : -8), yt + 12 + k * 7); endShape();   // 抵抗
  line(xa, yt + 54, xa, ym + 22); line(xa - 12, ym + 22, xa + 12, ym + 22); strokeWeight(4); line(xa - 6, ym + 30, xa + 6, ym + 30); strokeWeight(2); line(xa, ym + 30, xa, yb);   // 電池
  line(xb, yt, xb, ym - 5); line(xb - 14, ym - 5, xb + 14, ym - 5); line(xb - 14, ym + 5, xb + 14, ym + 5); line(xb, ym + 5, xb, yb);   // コンデンサ
  note('細胞の外', x + 8, y + 18, DIMC, 12); note('細胞の内', x + 8, y + h - 8, DIMC, 12);
  note('R', xa + 16, yt + 38, YEL, 15); note('V静止', xa + 16, ym + 32, DIMC, 12); note('C', xb + 20, ym + 5, YEL, 15);
}
function keyPressed() {
  if (key === UP_ARROW) iAmp2 = clampv(iAmp2 + 0.02, 0.02, 0.4);
  if (key === DOWN_ARROW) iAmp2 = clampv(iAmp2 - 0.02, 0.02, 0.4);
  if (key === RIGHT_ARROW) cMem2 = clampv(cMem2 + 20, 20, 400);
  if (key === LEFT_ARROW) cMem2 = clampv(cMem2 - 20, 20, 400);
  if (key === ' ') auto2 = !auto2;
  if (key === 'r' || key === 'R') { cMem2 = 100; iAmp2 = 0.1; auto2 = true; vNow2 = VREST2; tNow2 = 0; recT2 = []; recV2 = []; recI2 = []; }
  if (key === 's' || key === 'S') saveCanvas('membrane_rc', 'png');
  return false;
}

// やってみよう
// 1. 長い入力のとき、V が 63.2% の線に届くまでの時間を目盛りで読もう。τ と合っている？
// 2. → で C を大きくすると、上がり方と下がり方はどう変わる？ 最後の値（R·I）は変わる？
// 3. 短い 1 発と 6 連発で、山の高さは何倍ちがう？ C を小さく（τ を短く）すると、足し合わせはどうなる？
// 4. スペースで自動を止めて、マウスを「トン・トン・トン」と押す。どのくらいの速さで押すと足し合わさる？
// 5. ★ RMEM2 を 50 にすると、τ と R·I はそれぞれどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tau = tauOf(100, 100), every = Math.round(1 / DT2);   // 1 ms ごとに記録
  check('R = 100 MΩ、C = 100 pF の時定数は 10 ms', near(tau, 10, 1e-12));
  let up = rcRun(() => 0.1, 100, 100, 100, every), fr = (up[9] - VREST2) / 10;
  check('入力を入れつづけると、t = τ で最後の値の 63.2%（± 0.5%）：' + fmtN(fr * 100, 2) + '%', near(fr, 0.632, 0.005));
  let worst = 0; for (let k = 0; k < up.length; k++) worst = Math.max(worst, Math.abs(up[k] - (VREST2 + 10 * (1 - Math.exp(-(k + 1) / 10)))));
  check('RK4 の答え = 式 R·I·(1 − e^(−t/τ))（差 1e-6 mV 未満）、最後は R·I = 10 mV 上がる', worst < 1e-6 && near(up[99] - VREST2, 10, 1e-3));
  let dn = rcRun((t) => (t < 100 ? 0.1 : 0), 110, 100, 100, every), keep = (dn[109] - VREST2) / (dn[99] - VREST2);
  check('入力を切ると、τ だけたって 36.8%（1/e、± 0.5%）に下がる', near(keep, Math.exp(-1), 0.005));
  let one = rcRun((t) => (t < 2 ? 0.1 : 0), 40, 100, 100, 1), pk1 = Math.max(...one) - VREST2;
  check('短い入力（2 ms）の山は R·I·(1 − e^(−0.2)) = 1.813 mV（± 0.001）', near(pk1, 10 * (1 - Math.exp(-0.2)), 1e-3));
  let two = rcRun((t) => (t < 2 || (t >= 6 && t < 8) ? 0.1 : 0), 40, 100, 100, 1), late = rcRun((t) => (t >= 6 && t < 8 ? 0.1 : 0), 40, 100, 100, 1), sup = 0;
  for (let k = 0; k < two.length; k++) sup = Math.max(sup, Math.abs(two[k] - VREST2 - (one[k] - VREST2) - (late[k] - VREST2)));
  check('2 発の答え = 1 発ずつの答えの和（重ね合わせ、差 1e-9 未満）で、山は 1 発より高い', sup < 1e-9 && Math.max(...two) - VREST2 > pk1 * 1.5);
  let six = rcRun((t) => (autoInput(t + 200) ? 0.1 : 0), 80, 100, 100, 1);
  check('自動の入力の 6 連発の山は、1 発の山の 2 倍より高く、R·I はこえない', Math.max(...six) - VREST2 > 2 * pk1 && Math.max(...six) - VREST2 < 10);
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
