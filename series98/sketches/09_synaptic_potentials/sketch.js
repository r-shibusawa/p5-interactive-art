// ============================================
// 09 シナプス電位 ─ 1 つの入力がつくる電位の変化は数 mV と小さい。細胞はそれを時間と場所で足し合わせる。
// 興奮性の入力（EPSP）は膜電位を上げ、抑制性の入力（IPSP）は下げる（または上がりにくくする）。
// 足し合わせた電位がしきい値をこえたときだけ、活動電位が出る。
// 模型：受け身の膜（02 の RC 回路）+ シナプスのコンダクタンス。
//   C·dV/dt = −gL·(V − EL) − gE(t)·(V − EE) − gI(t)·(V − EI)　　gE, gI は入力のたびに (t/τs)·e^(1 − t/τs) の形で開いて閉じる
// 膜は受け身なので、しきい値をこえた所には「発火」のしるしをつけるだけ（スパイクの形は 04）。積分は RK4、きざみ 0.05 ms（固定）。
// 下の 3 本の帯をクリック：入力を置く／消す（A 近いシナプス、B 遠いシナプス、抑制性）　N 別の並び　C 全部消す　R 最初の並び　S 画像を保存
// ============================================

const CM9 = 200, GL9 = 10;               // ★ 膜の容量 [pF] と、もれのコンダクタンス [nS] → 時定数 τ = C / gL = 20 ms
const EL9 = -65, EE9 = 0, EI9 = -75;     // ★ 静止、興奮性・抑制性シナプスの反転電位 [mV]
const TAUS9 = 2;                         // ★ シナプスが開いて閉じる速さ τs [ms]
const WSYN9 = [3.2, 1.6, 8];               // ★ コンダクタンスの山の高さ [nS]：A（近い）、B（遠い。樹状突起で弱まる → 03）、抑制性
const VTH9 = -55;                        // ★ しきい値 [mV]
const WIN9 = 120, DT9 = 0.05;            // 時間の幅 [ms] と、きざみ [ms]
const ROWS9 = ['興奮性 A（近い）', '興奮性 B（遠い）', '抑制性'];
let events9 = [], trace9 = [], traceT9 = [], cross9 = [], play9 = 0, seed9 = 1;

function synG(events, kind, t) {         // 時刻 t の、種類 kind のシナプスのコンダクタンスの合計 [nS]
  let g = 0;
  for (let e of events) if (e.kind === kind && t > e.t) { let u = (t - e.t) / TAUS9; if (u < 40) g += WSYN9[kind] * u * Math.exp(1 - u); }
  return g;
}
function synDeriv(events, v, t) {        // dV/dt [mV/ms]（nS·mV / pF = mV/ms）
  let ge = synG(events, 0, t) + synG(events, 1, t), gi = synG(events, 2, t);
  return (-GL9 * (v - EL9) - ge * (v - EE9) - gi * (v - EI9)) / CM9;
}
function synRun(events, tEnd) {          // 静止から tEnd まで RK4。戻り値：V の列（DT9 ごと）、最大、しきい値を上向きにこえた時刻
  let n = Math.round(tEnd / DT9), v = EL9, vs = [v], vMax = v, vMin = v, crossT = [];
  for (let k = 0; k < n; k++) {
    let t = k * DT9, k1 = synDeriv(events, v, t), k2 = synDeriv(events, v + 0.5 * DT9 * k1, t + 0.5 * DT9), k3 = synDeriv(events, v + 0.5 * DT9 * k2, t + 0.5 * DT9), k4 = synDeriv(events, v + DT9 * k3, t + DT9);
    let v1 = clampv(v + (DT9 / 6) * (k1 + 2 * k2 + 2 * k3 + k4), -200, 200);
    if (v < VTH9 && v1 >= VTH9) crossT.push(t + DT9);
    v = v1; vs.push(v); if (v > vMax) vMax = v; if (v < vMin) vMin = v;
  }
  return { vs, vMax, vMin, crossT };
}
function ev9(kind, t) { return { kind, t }; }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  defaultEvents();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function defaultEvents() {               // 最初の並び：1 発だけ／2 発つづけて／抑制性といっしょ／A と B を合わせて 4 発
  events9 = [ev9(0, 8), ev9(0, 30), ev9(0, 32), ev9(2, 56), ev9(0, 57), ev9(0, 86), ev9(1, 87), ev9(0, 88), ev9(1, 89)];
  recompute9();
}
function randomEvents() {                // 種つきの乱数で入力を置く
  rngPush(900 + seed9); events9 = [];
  for (let k = 0; k < 14; k++) { let u = rnd(); events9.push(ev9(u < 0.5 ? 0 : u < 0.8 ? 1 : 2, Math.round(4 + rnd() * (WIN9 - 20)))); }
  rngPop(); recompute9();
}
function recompute9() { let r = synRun(events9, WIN9); trace9 = r.vs; traceT9 = r.vs.map((_, i) => i * DT9); cross9 = r.crossT; }
function rowBox(k) { let x = 80, w = width - 370, y0 = height - 196; return { x, y: y0 + k * 44, w, h: 34 }; }

function draw() {
  darkBg();
  hudTitle('シナプス電位：小さな電位を時間と場所で足し合わせる', '下の帯をクリック：入力を置く／消す　N 別の並び　C 全部消す　R 最初の並び　S 画像を保存');
  play9 = (play9 + 0.4) % WIN9;
  let b0 = rowBox(0), g = { x: b0.x, y: 118, w: b0.w, h: b0.y - 118 - 56, x0: 0, x1: WIN9, y0: -72, y1: -46 };
  plotAxes(g, '時間 [ms]', '膜電位 V [mV]', [0, 20, 40, 60, 80, 100, 120], [-70, -65, -60, -55, -50]);
  hLine(g, VTH9, MAG, 'しきい値 ' + fmtN(VTH9, 0) + ' mV'); hLine(g, EL9, DIMC, '静止 ' + fmtN(EL9, 0) + ' mV');
  drawCurve(g, trace9, YEL, 2.5, traceT9);
  for (let t of cross9) {                // しきい値をこえた所：発火のしるし
    stroke(...INK); strokeWeight(2); line(gX(g, t), gY(g, VTH9), gX(g, t), g.y + 6);
    noStroke(); fill(...INK); textSize(13); textAlign(LEFT, TOP); text('発火', gX(g, t) + 6, g.y + 8); textAlign(LEFT, BASELINE);
  }
  let pi = Math.min(trace9.length - 1, Math.round(play9 / DT9)), px = gX(g, play9);
  stroke(INK[0], INK[1], INK[2], 90); strokeWeight(1); line(px, g.y, px, rowBox(2).y + 34);
  noStroke(); fill(...YEL); circle(px, gY(g, trace9[pi]), 10);
  // ---- 入力の帯
  let cols = [CYA, VIO, MAG];
  for (let k = 0; k < 3; k++) {
    let b = rowBox(k); panelBox(b.x, b.y, b.w, b.h);
    noStroke(); fill(...cols[k]); textSize(13); textAlign(RIGHT, CENTER); text(k === 2 ? 'I' : k === 0 ? 'A' : 'B', b.x - 10, b.y + b.h / 2); textAlign(LEFT, BASELINE);
    for (let e of events9) if (e.kind === k) { let ex = b.x + (e.t / WIN9) * b.w, lit = play9 >= e.t && play9 < e.t + 6; stroke(...cols[k]); strokeWeight(lit ? 5 : 3); line(ex, b.y + 5, ex, b.y + b.h - 5); }
  }
  // ---- 右の欄
  let rx = g.x + g.w + 28, ry = g.y + 12, vNow = trace9[pi];
  note('今の膜電位', rx, ry, DIMC, 13); note(fmtN(vNow, 1) + ' mV', rx, ry + 30, YEL, 24);
  let vm = -1e9; for (let v of trace9) if (v > vm) vm = v;
  note('いちばん高い所', rx, ry + 62, DIMC, 13); note(fmtN(vm, 1) + ' mV（静止 +' + fmtN(vm - EL9, 1) + '）', rx, ry + 88, INK, 17);
  note(cross9.length ? 'しきい値をこえた → 発火 ' + cross9.length + ' 回' : 'しきい値に届かない → 発火なし', rx, ry + 116, cross9.length ? OKC : DIMC, 14);
  note('入力 1 発の山（コンダクタンス）', rx, ry + 152, DIMC, 13);
  for (let k = 0; k < 3; k++) note(ROWS9[k] + '　' + WSYN9[k] + ' nS', rx, ry + 174 + k * 20, cols[k], 13);
  note('反転電位：興奮性 ' + EE9 + ' mV', rx, ry + 244, DIMC, 13); note('　　　　　抑制性 ' + fmtN(EI9, 0) + ' mV', rx, ry + 264, DIMC, 13);
  note('膜の時定数 τ = ' + CM9 / GL9 + ' ms、τs = ' + TAUS9 + ' ms', rx, ry + 284, DIMC, 13);
  note('近い時刻の入力ほど、前の電位が', rx, rowBox(0).y + 14, INK, 13); note('残っているうちに重なる（時間的加重）。', rx, rowBox(0).y + 34, INK, 13);
  note('A と B は別の場所のシナプス', rx, rowBox(0).y + 60, INK, 13); note('（空間的加重）。', rx, rowBox(0).y + 80, INK, 13);
  note('受け身の膜 + シナプスのコンダクタンス。RK4・きざみ ' + DT9 + ' ms', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {                // 帯をクリック：近くに入力があれば消す、なければ置く
  for (let k = 0; k < 3; k++) {
    let b = rowBox(k);
    if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) {
      let t = Math.round(((mouseX - b.x) / b.w) * WIN9), hit = events9.findIndex((e) => e.kind === k && Math.abs(e.t - t) <= 1);
      if (hit >= 0) events9.splice(hit, 1); else if (events9.length < 60) events9.push(ev9(k, t));
      recompute9();
    }
  }
}
function keyPressed() {
  if (key === 'n' || key === 'N') { seed9++; randomEvents(); }
  if (key === 'c' || key === 'C') { events9 = []; recompute9(); }
  if (key === 'r' || key === 'R') defaultEvents();
  if (key === 's' || key === 'S') saveCanvas('synaptic_potentials', 'png');
  return false;
}

// やってみよう
// 1. C で全部消して、A を 1 発だけ置く。山は何 mV？ しきい値まであと何 mV？
// 2. A を 2 発、間隔を 2 ms・10 ms・40 ms と変える。山の高さはどう変わる？（膜の時定数 20 ms とくらべよう）
// 3. A を何発、どれくらい近づけるとしきい値をこえる？ B だけなら何発いる？
// 4. しきい値をこえる並びの直前に、抑制性を 1 発置く。発火は止まる？ 抑制性を 20 ms 前に置くと？
// 5. 抑制性 1 発だけの電位の変化は小さいのに、発火を止める力は大きい。なぜ？（V が上がるほど、EI との差が大きくなる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let none = synRun([], 60), one = synRun([ev9(0, 5)], 80), two = synRun([ev9(0, 5), ev9(0, 7)], 80);
  check('入力がなければ、静止 −65 mV のまま動かない', none.vMax === EL9 && none.vMin === EL9 && none.vs.length === 1201);
  let a1 = one.vMax - EL9, a2 = two.vMax - EL9;
  check('EPSP 1 発の山は 2〜6 mV（' + fmtN(a1, 2) + ' mV）で、しきい値（+10 mV）には届かない', a1 > 2 && a1 < 6 && one.crossT.length === 0);
  check('2 ms あけた EPSP 2 発の山は、1 発より高い（' + fmtN(a2, 2) + ' mV）。ただし 2 倍よりは少し低い（V が EE に近づくぶん）', a2 > 1.5 * a1 && a2 < 2 * a1);
  let withI = synRun([ev9(0, 5), ev9(2, 5)], 80), onlyI = synRun([ev9(2, 5)], 80);
  check('EPSP + IPSP の山は EPSP だけより低い（' + fmtN(withI.vMax - EL9, 2) + ' mV）。IPSP だけなら静止より下がる', withI.vMax < one.vMax - 0.5 && onlyI.vMin < EL9 - 0.2 && onlyI.vMax === EL9);
  let far = synRun([ev9(0, 5), ev9(0, 105)], 180), second = -1e9; for (let i = Math.round(105 / DT9); i < far.vs.length; i++) second = Math.max(second, far.vs[i]);
  check('100 ms はなれた 2 発は、ほとんど足し合わさらない（2 発目の山は 1 発目の +5 % 以内）', second - EL9 > a1 * 0.99 && second - EL9 < a1 * 1.05);
  let four = synRun([ev9(0, 5), ev9(1, 6), ev9(0, 7), ev9(1, 8)], 80), blocked = synRun([ev9(2, 4), ev9(0, 5), ev9(1, 6), ev9(0, 7), ev9(1, 8)], 80);
  check('A 2 発 + B 2 発が近くに重なるとしきい値をこえる。直前に抑制性 1 発を置くと、こえない', four.crossT.length === 1 && blocked.crossT.length === 0);
  let i40 = Math.round(45 / DT9), i50 = Math.round(55 / DT9), ratio = (one.vs[i50] - EL9) / (one.vs[i40] - EL9);
  check('シナプスが閉じたあとは、膜の時定数 20 ms で静止にもどる（10 ms で e^(−0.5) = 0.607 倍、± 0.01）', one.vs[i40] - EL9 > 0.05 && near(ratio, Math.exp(-0.5), 0.01));
  check('V はいつも EI（−75）と EE（0）のあいだ', four.vMin >= EI9 && four.vMax <= EE9 && onlyI.vMin >= EI9);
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
