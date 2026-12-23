// ============================================
// 06 3 種類の錐体と色 ─ 光のスペクトル（波長ごとの強さ）は、眼の中で L・M・S の 3 つの数に縮められる。
// 数 = Σ 光の強さ(λ) × 錐体の感度(λ)。だから、スペクトルがちがっても 3 つの数が同じなら、同じ色に見える（条件等色）。
// 光 A に「3 つの数を変えない模様」を足したのが光 B。光 C は、1 種類の錐体だけに差が出るように作った光。
// 1 種類の錐体が欠けた見え方の模型では、A と C の区別もなくなる。
// 1〜4 光 A の形　← → 光 A の波長　N 足す模様を変える　D 欠ける錐体　S 画像を保存
// （感度の曲線は学習用の近似：440・535・565 nm に山のあるガウス。色空間は series84）
// ============================================

const LAM0 = 400, DLAM = 5, NLAM = 61;   // 波長 400〜700 nm を 5 nm ごとに
const SENS6 = [['L', 565, 42, [255, 127, 107]], ['M', 535, 38, [122, 214, 150]], ['S', 440, 24, [120, 160, 255]]];   // ★ [名前, 山の波長, 幅, 表示の色]
const KIND6 = ['ほぼ一様な光', '1 つの山', '2 つの山', '長い波長ほど強い光'];
let kind6 = 1, shift6 = 580, miss6 = 0, nseed6 = 1, spA = null, spB = null, spC = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lamOf(i) { return LAM0 + DLAM * i; }
function bump6(l, m, s) { return Math.exp(-((l - m) * (l - m)) / (2 * s * s)); }
function sensArr(c) { let o = []; for (let i = 0; i < NLAM; i++) o.push(bump6(lamOf(i), SENS6[c][1], SENS6[c][2])); return o; }
const CONES6 = [sensArr(0), sensArr(1), sensArr(2)];
function vdot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function lmsOf(sp) { return CONES6.map((c) => vdot(c, sp) * DLAM); }      // スペクトル → 3 つの数
function lightA(kind, m) {               // 光 A（どの波長でも 0 より少し大きくしておく）
  let o = []; for (let i = 0; i < NLAM; i++) { let l = lamOf(i); o.push(0.12 + 0.6 * (kind === 0 ? 0.8 + 0.1 * Math.cos((l - m) / 60) : kind === 1 ? bump6(l, m, 40) : kind === 2 ? 0.8 * bump6(l, m, 25) + 0.8 * bump6(l, m - 120, 25) : clampv((l - 400 + (m - 580)) / 300, 0, 1))); }
  return o;
}
function wavyNoise(seed) {               // 種つきの、なめらかな模様
  rngPush(600 + seed); let c = []; for (let k = 0; k < 6; k++) c.push([randn(), rndRange(0.04, 0.11), rnd() * 6.283]); rngPop();
  let o = []; for (let i = 0; i < NLAM; i++) { let s = 0; for (let q of c) s += q[0] * Math.sin(q[1] * lamOf(i) + q[2]); o.push(s); } return o;
}
function hideFrom(v, idx) {              // 模様 v から、idx の錐体に見える成分を取りのぞく（グラム–シュミットの直交化）
  let basis = [], r = v.slice();
  for (let c of idx) { let b = CONES6[c].slice(); for (let q of basis) { let t = vdot(b, q); b = b.map((x, i) => x - t * q[i]); } let n = Math.sqrt(vdot(b, b)); basis.push(b.map((x) => x / n)); }
  for (let pass = 0; pass < 2; pass++) for (let q of basis) { let t = vdot(r, q); r = r.map((x, i) => x - t * q[i]); }
  return r;
}
function addPattern(a, v) {              // a + t·v が負にならない、いちばん大きい t の 95 % で足す
  let t = Infinity; for (let i = 0; i < NLAM; i++) if (v[i] < 0) t = Math.min(t, a[i] / -v[i]);
  let up = Infinity; for (let i = 0; i < NLAM; i++) if (v[i] > 0) up = Math.min(up, (1.3 - a[i]) / v[i]);   // 大きくなりすぎないように
  t = 0.95 * Math.min(t, up); return a.map((x, i) => x + t * v[i]);
}
function partnerB(a, seed) { return addPattern(a, hideFrom(wavyNoise(seed), [0, 1, 2])); }           // 3 種類とも同じ数になる相手
function partnerC(a, m) {                // m 番の錐体にだけ差が出る相手：m の感度から、ほかの 2 種類に見える成分をのぞいた模様を足す
  return addPattern(a, hideFrom(CONES6[m], [0, 1, 2].filter((c) => c !== m)));
}
// ---- 画面の色：同じ 3 つの数を、画面の赤・緑・青の光（模型：山が 610・545・455 nm）の強さで作る
function solve3(m, b) {                  // 3 × 3 の連立方程式（クラメルの公式）
  let det = (a) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  let D = det(m); return [0, 1, 2].map((c) => det(m.map((r, i) => r.map((v, j) => (j === c ? b[i] : v)))) / D);
}
const PRIM6 = [[610, 14], [545, 16], [455, 12]].map((q) => { let o = []; for (let i = 0; i < NLAM; i++) o.push(bump6(lamOf(i), q[0], q[1])); return lmsOf(o); });
const PMAT6 = [0, 1, 2].map((r) => PRIM6.map((p) => p[r]));              // PMAT6[錐体][画面の色]
const WHITE6 = lmsOf(new Array(NLAM).fill(1)), WRGB6 = solve3(PMAT6, WHITE6);
function lmsToRgb(lms, gain) { return solve3(PMAT6, lms).map((v, i) => 255 * Math.pow(clampv((v / WRGB6[i]) * gain, 0, 1), 1 / 2.2)); }   // 画面で出せない分は切りつめる
function missingView(lms, m) {           // 錐体 m が欠けた模型：その数を、残りの錐体から決めた値（白がそのままになる比）で置きかえる
  let o = lms.slice(), w = WHITE6;
  if (m === 0) o[0] = (lms[1] / w[1]) * w[0]; else if (m === 1) o[1] = (lms[0] / w[0]) * w[1]; else o[2] = (0.5 * (lms[0] / w[0] + lms[1] / w[1])) * w[2];
  return o;
}
function rebuild6() { spA = lightA(kind6, shift6); spB = partnerB(spA, nseed6); spC = partnerC(spA, miss6); }

function draw() {
  tankBg();
  let nm = SENS6[miss6][0];
  hudTitle('3 種類の錐体と色：スペクトルを 3 つの数に縮める', '1〜4 光 A の形（' + KIND6[kind6] + '）　← → 光 A の波長　N 足す模様を変える　D 欠ける錐体（' + nm + '）　S 画像を保存');
  let gw = Math.min(520, width * 0.42), xt = [400, 500, 600, 700], lam = []; for (let i = 0; i < NLAM; i++) lam.push(lamOf(i));
  let gc = { x: 70, y: 112, w: gw, h: 120, x0: 400, x1: 700, y0: 0, y1: 1.05 };
  plotAxes(gc, '', '錐体の感度（学習用の近似）', [], [0, 1]);
  CONES6.forEach((c, k) => { drawCurve(gc, c, SENS6[k][3], 2.5, lam); note(SENS6[k][0], gX(gc, SENS6[k][1]) + (k === 0 ? 16 : -18), gc.y + 20, SENS6[k][3], 15); });
  // ---- 虹の帯：欠けていない見え方と、欠けた見え方
  for (let v = 0; v < 2; v++) for (let i = 0; i < NLAM; i++) {
    let one = new Array(NLAM).fill(0.004); for (let j = 0; j < NLAM; j++) one[j] += bump6(lamOf(j), lamOf(i), 6) * 0.9;
    let q = lmsOf(one); if (v) q = missingView(q, miss6); noStroke(); fill(...lmsToRgb(q, 5)); rect(gc.x + (i / NLAM) * gw, gc.y + 128 + v * 26, gw / NLAM + 1, 22);
  }
  note('3 種類', 16, gc.y + 144, INK, 12); note(nm + ' が欠けた', 4, gc.y + 170, INK, 12);
  let trio = [[spA, 'A', GOLD], [spB, 'B', TEAL], [spC, 'C', VIOL]];
  let g = { x: 70, y: 332, w: gw, h: Math.max(140, height - 332 - 250), x0: 400, x1: 700, y0: 0, y1: 1.35 };
  plotAxes(g, '波長 [nm]', '光のスペクトル（A 金、B 青緑、C 紫）', xt, [0, 0.5, 1]);
  trio.forEach((t) => drawCurve(g, t[0], t[2], 2.5, lam));
  note('A = もとの光', 70, g.y + g.h + 66, GOLD, 14);
  note('B = A に、L・M・S のどれにも見えない模様を足した光（条件等色の相手）', 70, g.y + g.h + 90, TEAL, 14);
  note('C = A に、' + nm + ' 錐体にだけ見える模様を足した光', 70, g.y + g.h + 114, VIOL, 14);
  note('見え方の色は、画面の赤・緑・青の光の模型で作ったおおよその色。', 70, g.y + g.h + 148, DIMC, 13);
  note('人の色の見え方はさまざまで、これは 1 つの模型にすぎない。色覚の検査には使えません', 70, g.y + g.h + 168, DIMC, 13);
  // ---- 右：3 つの数と見え方
  let x0 = 70 + gw + 70, cw = Math.max(130, Math.min(190, (width - x0 - 40) / 3)), qA = lmsOf(spA), mx = Math.max(...qA, ...lmsOf(spC)), bright = Math.max(1e-9, ...trio.flatMap((t) => { let q = lmsOf(t[0]); return [q, missingView(q, miss6)].flatMap((v) => solve3(PMAT6, v).map((u, i) => u / WRGB6[i])); })), gain = 1 / bright;   // いちばん明るい成分が、ちょうど画面の最大になるように
  trio.forEach((t, k) => {
    let x = x0 + k * cw, q = lmsOf(t[0]);
    note('光 ' + t[1], x + 8, 126, t[2], 17);
    q.forEach((v, c) => { let h = (v / mx) * 120; noStroke(); fill(...SENS6[c][3]); rect(x + 8 + c * 38, 270 - h, 28, h); note(SENS6[c][0], x + 17 + c * 38, 288, SENS6[c][3], 14); note(fmtN(v, 1), x + 8 + c * 38, 264 - h, INK, 11); });
    noStroke(); fill(...lmsToRgb(q, gain)); rect(x + 8, 344, cw - 22, 100, 8);
    fill(...lmsToRgb(missingView(q, miss6), gain)); rect(x + 8, 530, cw - 22, 100, 8);
  });
  note('3 種類の錐体がある見え方', x0 + 8, 332, INK, 15); note(nm + ' 錐体が欠けた見え方（模型）', x0 + 8, 518, INK, 15);
  let dif = (a, b, v) => { let p = lmsOf(a), q = lmsOf(b); if (v) { p = missingView(p, miss6); q = missingView(q, miss6); } return Math.max(...p.map((u, i) => Math.abs(u - q[i]))); };
  let say = (d) => (d < 1e-6 ? '同じ数 → 同じ色' : '差 ' + fmtN(d, 1) + ' → ちがう色');
  note('A と B：' + say(dif(spA, spB, 0)), x0 + 8, 466, TEAL, 14); note('A と C：' + say(dif(spA, spC, 0)), x0 + 8 + 1.5 * cw, 466, VIOL, 14);
  note('A と B：' + say(dif(spA, spB, 1)), x0 + 8, 654, TEAL, 14); note('A と C：' + say(dif(spA, spC, 1)), x0 + 8 + 1.5 * cw, 654, VIOL, 14);
  note('スペクトル（' + NLAM + ' 個の数）→ L・M・S（3 個の数）。縮めるときに、ちがいが失われる', x0 + 8, 704, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') kind6 = +key - 1;
  if (key === LEFT_ARROW) shift6 = Math.max(450, shift6 - 10);
  if (key === RIGHT_ARROW) shift6 = Math.min(660, shift6 + 10);
  if (key === 'n' || key === 'N') nseed6++;
  if (key === 'd' || key === 'D') miss6 = (miss6 + 1) % 3;
  if (key === 's' || key === 'S') { saveCanvas('three_cones', 'png'); return false; }
  rebuild6(); return false;
}

// やってみよう
// 1. N をくり返し押そう。光 B のスペクトルはどんどん変わるのに、色が変わらないのはなぜ？
// 2. D で欠ける錐体を変えて、虹の帯の 2 段目を見よう。どこの色の差が小さくなる？
// 3. テレビやスマートフォンは、赤・緑・青の 3 つの光だけでたくさんの色を見せる。それができる理由は？
// 4. ★ SENS6 の L の山を 540 にして M に近づけると、虹の帯や A と C の差はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pk = [0, 1, 2].map((c) => lamOf(argMax(CONES6[c])));
  check('感度の山は L 565、M 535、S 440 nm', pk[0] === 565 && pk[1] === 535 && pk[2] === 440);
  let a = lightA(1, 580), same = true, differ = true, pos = true;
  for (let s = 1; s <= 5; s++) { let b = partnerB(a, s), p = lmsOf(a), q = lmsOf(b), d = Math.max(...a.map((v, i) => Math.abs(v - b[i]))); if (!p.every((v, i) => near(v, q[i], 1e-9))) same = false; if (d < 0.05) differ = false; if (Math.min(...b) < 0) pos = false; }
  check('条件等色：5 つの光 B はスペクトルがちがうのに、L・M・S は光 A と 1e-9 以内で同じ', same && differ);
  check('光 B はどの波長でも 0 以上（本当に作れる光）', pos);
  let c3 = [0, 1, 2].every((m) => { let c = partnerC(a, m), p = lmsOf(a), q = lmsOf(c); return Math.abs(p[m] - q[m]) > 0.5 && [0, 1, 2].every((k) => k === m || near(p[k], q[k], 1e-9)); });
  check('光 C は、えらんだ 1 種類の錐体の数だけがちがう', c3);
  let blind = [0, 1, 2].every((m) => { let p = missingView(lmsOf(a), m), q = missingView(lmsOf(partnerC(a, m)), m); return p.every((v, i) => near(v, q[i], 1e-9)); });
  check('その錐体が欠けた模型では、A と C は区別できない', blind);
  let w = lmsToRgb(WHITE6, 1), wm = [0, 1, 2].every((m) => missingView(WHITE6, m).every((v, i) => near(v, WHITE6[i], 1e-9)));
  check('一様な光は白に見え、1 種類欠けた模型でも白のまま', w.every((v) => near(v, 255, 1e-6)) && wm);
  let s2 = lmsOf(a.map((v) => 2 * v)), s1 = lmsOf(a);
  check('光を 2 倍にすると、3 つの数も 2 倍（足し算とかけ算だけの変換）', s2.every((v, i) => near(v, 2 * s1[i], 1e-9)));
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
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
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
