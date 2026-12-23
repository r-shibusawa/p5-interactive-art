// ============================================
// 07 位相平面で見る ─ フィッツヒュー–南雲モデル。ホジキン–ハクスリーの 4 つの式を、2 つの変数にまとめた模型。
//   dv/dt = v − v³/3 − w + I　　（v：膜電位の役。速い）
//   dw/dt = ε·(v + a − b·w)　　（w：回復の役。ゆっくり。K⁺ のゲートや Na⁺ の不活性化をまとめたもの）
// 2 つしか変数がないので、横 v・縦 w の平面にぜんぶ描ける。dv/dt = 0 の曲線と dw/dt = 0 の直線（ヌルクライン）の交点が
// つり合いの点。I を上げると交点が動き、約 0.33 で不安定になって、まわりをぐるぐる回り始める（= くり返し発火）。
// 値は a = 0.7、b = 0.8、ε = 0.08（単位のない模型）。積分は RK4、きざみ 0.05（固定）。
// ↑↓ 入力 I（0.05 ずつ）　P つつく（v を +0.7）　クリック その点から出発　R つり合いの点にもどす　S 画像を保存
// ============================================

const FA7 = 0.7, FB7 = 0.8, FEPS7 = 0.08;   // ★ a、b、ε
const FHN_DT = 0.05;                     // きざみ（固定）
const STEPS7 = 8;                        // ★ 1 フレームに進める回数
const KICK7 = 0.7;                       // ★ P キーでつつく大きさ
const WIN7 = 240;                        // 右のグラフに出す時間の幅
let iIn7 = 0.5, st7 = [0, 0], tNow7 = 0, trail7 = [], recT7 = [], recV7 = [], recW7 = [];

function fhnDeriv(v, w, iIn) { return [v - (v * v * v) / 3 - w + iIn, FEPS7 * (v + FA7 - FB7 * w)]; }
function fhnStep(s, iIn, h) {            // RK4 で h だけ進める → 新しい [v, w]
  let k1 = fhnDeriv(s[0], s[1], iIn), k2 = fhnDeriv(s[0] + 0.5 * h * k1[0], s[1] + 0.5 * h * k1[1], iIn);
  let k3 = fhnDeriv(s[0] + 0.5 * h * k2[0], s[1] + 0.5 * h * k2[1], iIn), k4 = fhnDeriv(s[0] + h * k3[0], s[1] + h * k3[1], iIn);
  return [clampv(s[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), -10, 10), clampv(s[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]), -10, 10)];
}
function fhnCubicGap(v, iIn) { return v - (v * v * v) / 3 + iIn - (v + FA7) / FB7; }   // 2 本のヌルクラインの差（0 になる v が交点）
function fhnFixed(iIn) {                 // つり合いの点（2 分法。差は v について減るいっぽうなので、交点は 1 つだけ）
  let lo = -4, hi = 4;
  for (let k = 0; k < 70; k++) { let c = (lo + hi) / 2; if (fhnCubicGap(c, iIn) > 0) lo = c; else hi = c; }
  let v = (lo + hi) / 2; return [v, (v + FA7) / FB7];
}
function fhnStability(v) {               // ヤコビ行列 [[1 − v², −1], [ε, −ε·b]] の跡と行列式 → 安定かどうか
  let tr = 1 - v * v - FEPS7 * FB7, det = -(1 - v * v) * FEPS7 * FB7 + FEPS7;
  return { tr, det, stable: tr < 0 && det > 0 };
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  restart7(fhnFixed(0));                 // I = 0 のつり合いの点から出発（I = 0.5 ではもう安定でないので、回り始める）
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart7(s) { st7 = [s[0], s[1]]; trail7 = []; }
function planeBox() { let sz = Math.min(width * 0.46, height - 170); return { x: 70, y: 124, w: sz, h: height - 190, x0: -2.6, x1: 2.6, y0: -1.2, y1: 2.8 }; }

function draw() {
  darkBg();
  hudTitle('位相平面で見る：フィッツヒュー–南雲モデル', '↑↓ 入力 I　P つつく（v を +' + KICK7 + '）　クリック その点から出発　R つり合いの点にもどす　S 画像を保存');
  for (let k = 0; k < STEPS7; k++) {
    st7 = fhnStep(st7, iIn7, FHN_DT); tNow7 += FHN_DT;
    if (k % 2 === 1) { trail7.push([st7[0], st7[1]]); recT7.push(tNow7); recV7.push(st7[0]); recW7.push(st7[1]); }
  }
  while (trail7.length > 700) trail7.shift();
  while (recT7.length && recT7[0] < tNow7 - WIN7) { recT7.shift(); recV7.shift(); recW7.shift(); }
  let g = planeBox(), fp = fhnFixed(iIn7), sb = fhnStability(fp[0]);
  plotAxes(g, 'v（膜電位の役）', 'w（回復の役）', [-2, -1, 0, 1, 2], [-1, 0, 1, 2]);
  // 流れの向き（短い線）
  stroke(LINEC[0] + 40, LINEC[1] + 40, LINEC[2] + 50); strokeWeight(1);
  for (let a = 0; a < 15; a++) for (let b = 0; b < 12; b++) {
    let v = g.x0 + ((a + 0.5) * (g.x1 - g.x0)) / 15, w = g.y0 + ((b + 0.5) * (g.y1 - g.y0)) / 12, d = fhnDeriv(v, w, iIn7);
    let px = (d[0] * g.w) / (g.x1 - g.x0), py = (-d[1] * g.h) / (g.y1 - g.y0), L = Math.hypot(px, py) || 1, cx = gX(g, v), cy = gY(g, w);
    line(cx - (6 * px) / L, cy - (6 * py) / L, cx + (6 * px) / L, cy + (6 * py) / L); noStroke(); fill(LINEC[0] + 40, LINEC[1] + 40, LINEC[2] + 50); circle(cx + (6 * px) / L, cy + (6 * py) / L, 3); stroke(LINEC[0] + 40, LINEC[1] + 40, LINEC[2] + 50);
  }
  // ヌルクライン（枠の中だけ）
  let cub = [], lin = [];
  for (let k = 0; k <= 200; k++) { let v = g.x0 + (k * (g.x1 - g.x0)) / 200, wc = v - (v * v * v) / 3 + iIn7, wl = (v + FA7) / FB7; if (wc >= g.y0 && wc <= g.y1) cub.push([gX(g, v), gY(g, wc)]); if (wl >= g.y0 && wl <= g.y1) lin.push([gX(g, v), gY(g, wl)]); }
  stroke(...CYA); strokeWeight(2); polyline(cub); stroke(...MAG); polyline(lin);
  // 軌道と今の点
  stroke(YEL[0], YEL[1], YEL[2], 200); strokeWeight(2); polyline(trail7.filter((p) => p[0] > g.x0 && p[0] < g.x1 && p[1] > g.y0 && p[1] < g.y1).map((p) => [gX(g, p[0]), gY(g, p[1])]));
  stroke(...INK); strokeWeight(2); fill(...(sb.stable ? INK : BGC)); circle(gX(g, fp[0]), gY(g, fp[1]), 12);   // つり合いの点：● 安定、○ 不安定
  noStroke(); fill(...YEL); circle(gX(g, st7[0]), gY(g, st7[1]), 12);
  legend(g.x + 52, g.y + 18, [[CYA, 'dv/dt = 0（w = v − v³/3 + I）'], [MAG, 'dw/dt = 0（w = (v + a) / b）'], [YEL, '軌道']]);
  // ---- 右：時間の波形
  let rx = g.x + g.w + 90, rw = width - rx - 40;
  let g2 = { x: rx, y: 124, w: rw, h: (height - 190) * 0.42, x0: tNow7 - WIN7, x1: tNow7, y0: -2.6, y1: 2.8 };
  plotAxes(g2, '時間（最近の ' + WIN7 + '）', 'v（黄）と w（紫）', [], [-2, -1, 0, 1, 2]);
  drawCurve(g2, recW7, VIO, 1.5, recT7); drawCurve(g2, recV7, YEL, 2, recT7);
  let ty = g2.y + g2.h + 62, firing = !sb.stable;
  note('入力 I = ' + fmtN(iIn7, 2), rx, ty, YEL, 24);
  note('つり合いの点　v = ' + fmtN(fp[0], 3) + '、w = ' + fmtN(fp[1], 3), rx, ty + 34, INK, 15);
  note(sb.stable ? '● 安定（つついても、もどってくる）' : '○ 不安定（まわりを回り続ける = くり返し発火）', rx, ty + 58, sb.stable ? OKC : YEL, 15);
  note('ヤコビ行列の跡 ' + fmtN(sb.tr, 3) + '（負なら安定）、行列式 ' + fmtN(sb.det, 3), rx, ty + 82, DIMC, 13);
  note('今の点　v = ' + fmtN(st7[0], 2) + '、w = ' + fmtN(st7[1], 2), rx, ty + 106, DIMC, 13);
  note(firing ? 'I が約 0.33〜1.42 のあいだは、くり返し発火' : iIn7 < 0.33 ? '静止。P で強くつつくと、大きく 1 周して（スパイク 1 発）もどる' : 'I が大きすぎると、高い電位で止まったまま（発火しない）', rx, ty + 136, INK, 14);
  note('a = ' + FA7 + '、b = ' + FB7 + '、ε = ' + FEPS7 + '　RK4・きざみ ' + FHN_DT, rx, ty + 160, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {                // 平面の中をクリック → その点から出発
  let g = planeBox();
  if (mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y && mouseY < g.y + g.h) restart7([g.x0 + ((mouseX - g.x) / g.w) * (g.x1 - g.x0), g.y0 + ((g.y + g.h - mouseY) / g.h) * (g.y1 - g.y0)]);
}
function keyPressed() {
  if (key === UP_ARROW) iIn7 = clampv(Math.round((iIn7 + 0.05) * 100) / 100, 0, 1.6);
  if (key === DOWN_ARROW) iIn7 = clampv(Math.round((iIn7 - 0.05) * 100) / 100, 0, 1.6);
  if (key === 'p' || key === 'P') st7[0] = clampv(st7[0] + KICK7, -10, 10);
  if (key === 'r' || key === 'R') restart7(fhnFixed(iIn7));
  if (key === 's' || key === 'S') saveCanvas('phase_plane', 'png');
  return false;
}

// やってみよう
// 1. ↓ で I = 0 にして、止まるのを待つ。P を 1 回押すと？ ★ KICK7 を 0.4 にすると？（しきい値は「全か無か」）
// 2. I を 0.05 ずつ上げる。回り始めるのはいくつ？ そのとき ● が ○ に変わるのを確かめよう
// 3. I を 1.5 まで上げると、また止まる。交点は曲線のどの部分にある？（まん中の「上り坂」にあるときだけ回る）
// 4. 平面のいろいろな点をクリック。どこから出発しても、同じ輪（リミットサイクル）に巻きつく？
// 5. ★ FEPS7 を 0.02 にすると、w がもっとゆっくりになる。波形はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let fp0 = fhnFixed(0), d0 = fhnDeriv(fp0[0], fp0[1], 0), signs = 0;
  for (let k = 0; k < 800; k++) if (fhnCubicGap(-4 + k * 0.01, 0) > 0 !== fhnCubicGap(-4 + (k + 1) * 0.01, 0) > 0) signs++;
  check('I = 0 のつり合いの点は 1 つだけ：v = −1.199、w = −0.624（± 0.001）で、2 つの式がどちらも 0', signs === 1 && near(fp0[0], -1.1994, 1e-3) && near(fp0[1], -0.6243, 1e-3) && Math.abs(d0[0]) < 1e-9 && Math.abs(d0[1]) < 1e-9);
  let s0 = fhnStability(fp0[0]);
  check('I = 0 では安定（ヤコビ行列の跡 ' + fmtN(s0.tr, 3) + ' < 0、行列式 ' + fmtN(s0.det, 3) + ' > 0）', s0.stable && s0.tr < -0.3);
  let s = [fp0[0] + 0.3, fp0[1]], mx = -9; for (let k = 0; k < 6000; k++) { s = fhnStep(s, 0, FHN_DT); mx = Math.max(mx, s[0]); }
  check('I = 0：小さくつつく（+0.3）と、スパイクなしでつり合いの点にもどる', mx < -0.8 && Math.hypot(s[0] - fp0[0], s[1] - fp0[1]) < 1e-4);
  s = [fp0[0] + 0.7, fp0[1]]; mx = -9; for (let k = 0; k < 6000; k++) { s = fhnStep(s, 0, FHN_DT); mx = Math.max(mx, s[0]); }
  check('I = 0：強くつつく（+0.7）と、大きく 1 周（v の最大 ' + fmtN(mx, 2) + ' > 1.5）してからもどる', mx > 1.5 && Math.hypot(s[0] - fp0[0], s[1] - fp0[1]) < 1e-4);
  let fp5 = fhnFixed(0.5), s5 = fhnStability(fp5[0]), lo = 9, hi = -9, ups = [];
  s = [fp5[0] + 0.01, fp5[1]];
  for (let k = 0; k < 16000; k++) { let n = fhnStep(s, 0.5, FHN_DT); if (k > 8000) { lo = Math.min(lo, n[0]); hi = Math.max(hi, n[0]); if (s[0] < 0 && n[0] >= 0) ups.push(k * FHN_DT); } s = n; }
  let period = ups.length >= 3 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : 0;
  check('I = 0.5：つり合いの点は不安定（跡 > 0）で、リミットサイクルになる（v の振れ幅 ' + fmtN(hi - lo, 2) + ' > 3、周期 ' + fmtN(period, 1) + '）', !s5.stable && s5.tr > 0 && hi - lo > 3 && period > 30 && period < 50);
  check('切りかわりは I ≈ 0.33 と 1.42：I = 0.30 と 1.45 は安定、I = 0.35 と 1.40 は不安定', fhnStability(fhnFixed(0.3)[0]).stable && fhnStability(fhnFixed(1.45)[0]).stable && !fhnStability(fhnFixed(0.35)[0]).stable && !fhnStability(fhnFixed(1.4)[0]).stable);
  let a = [0.5, 0.2], b = [0.5, 0.2]; for (let k = 0; k < 400; k++) a = fhnStep(a, 0.5, FHN_DT); for (let k = 0; k < 800; k++) b = fhnStep(b, 0.5, FHN_DT / 2);
  check('きざみを半分にしても、時刻 20 の点は 1e-5 以内で同じ（RK4 は十分に細かい）', Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5 && Math.abs(a[0]) < 5);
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
