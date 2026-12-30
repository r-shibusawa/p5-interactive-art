// ============================================
// 13 速さと正確さ ─ 証拠を少しずつためて、境界に届いたら決める。境界を遠くすると、遅く、正確になる（ドリフト拡散の模型）。
// 証拠 x は 0 から出て、平均の速さ v、ゆれ s で動く。+a に届けば正解、−a に届けばまちがい（左右は同じ遠さ）。
// まちがいの割合 = 1 ÷ (1 + e^(2av/s²))、決めるまでの平均の時間 = (a/v)·tanh(av/s²)（v = 0 なら a²/s²）。
// 計算は、1 歩 δ = a/12 のでたらめな歩み。右へ進む確率を 1 ÷ (1 + e^(−2vδ/s²))、1 歩の時間を δ·tanh(vδ/s²)/v にすると、上の 2 つの式とぴったり合う。
// 目と手にかかる 0.3 秒は別に足す。v・s・a と、まちがいの罰の秒数は、この教材で決めた模型。
// ← → 境界 a　↑↓ 証拠のはっきりさ v　Z まちがいの罰　N 別の試行　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const WALK13 = 12;                         // 境界までの歩数（a = 12·δ）
const SD13 = 1, BODY13 = 0.3;              // ★ 証拠のゆれ s と、目と手の時間 [秒]
const FINE13 = [0.5, 2, 6];                // ★ まちがえた時に待たされる時間 [秒]
const RUN13 = 400;
let bound13, drift13, fine13, seed13, runs13, clock13, demo13;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { bound13 = 0.8; drift13 = 1; fine13 = 1; seed13 = 1; demo13 = 0; renew13(); }
function wrong13(a, v) { return 1 / (1 + Math.exp((2 * a * v) / (SD13 * SD13))); }
function wait13(a, v) { return Math.abs(v) < 1e-9 ? (a * a) / (SD13 * SD13) : (a / v) * Math.tanh((a * v) / (SD13 * SD13)); }
function pace13(a, v) { let d = a / WALK13, q = (v * d) / (SD13 * SD13); return { d, p: 1 / (1 + Math.exp(-2 * q)), dt: Math.abs(v) < 1e-9 ? (d * d) / (SD13 * SD13) : (d * Math.tanh(q)) / v }; }   // 1 歩の大きさ、右へ進む確率、時間
function walks13(a, v, n, seed, keep) {    // 合成の n 回 → { ok, t, path }
  rngPush(1213 + seed * 11); let { d, p, dt } = pace13(a, v), r = []; for (let i = 0; i < n; i++) { let x = 0, k = 0, path = i < keep ? [0] : null; while (Math.abs(x) < WALK13) { x += rnd() < p ? 1 : -1; k++; if (path) path.push(x * d); } r.push({ ok: x > 0, t: k * dt, path }); } rngPop(); return r;
}
function gain13(a, v, f) { let e = wrong13(a, v); return (1 - e) / (wait13(a, v) + BODY13 + 0.7 + e * f); }     // 1 秒あたりの正解の数（次の問題までの 0.7 秒と、罰を入れる）
function best13(v, f) { let b = 0.02, g = -1; for (let a = 0.02; a <= 3; a += 0.01) { let q = gain13(a, v, f); if (q > g) { g = q; b = a; } } return b; }
function renew13() { runs13 = walks13(bound13, drift13, RUN13, seed13, 60); clock13 = 0; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock13 += dt; if (autoOn && clock13 > 12) { demo13++; bound13 = [0.8, 0.35, 1.5, 0.8][demo13 % 4]; drift13 = [1, 1, 1, 2][demo13 % 4]; seed13++; renew13(); }
  kamiBg(); hudTitle('速さと正確さ', '← → 境界　↑↓ 証拠のはっきりさ　Z まちがいの罰　N 別の試行　A 自動　R はじめから　S 画像を保存'); let w = width * 0.62; race13(40, 92, w, height - 134); side13(40 + w + 24, 92, width - w - 104, height - 134); autoBadge(); drawSelfTest();
}
function race13(x, y, w, h) {
  panelBox(x, y, w, h); let g = { x: x + 150, y: y + 150, w: w - 176, h: h - 310, x0: 0, x1: 2.5, y0: -1.7, y1: 1.7 }, Y0 = gY(g, 0), n = Math.min(RUN13, Math.floor(clock13 * 45)), i0 = Math.floor(clock13 / 2) % 60, pc = pace13(bound13, drift13), run = runs13[i0], tnow = (clock13 % 2) * 1.6, k = Math.min(run.path.length - 1, Math.floor(tnow / pc.dt)), end = k >= run.path.length - 1;
  noStroke(); fill(236, 246, 248); rect(g.x, gY(g, bound13), g.w, gY(g, -bound13) - gY(g, bound13)); stroke(...LINEC); strokeWeight(1.5); line(g.x, Y0, g.x + g.w, Y0); for (let i = 0; i < Math.min(60, n); i++) { let r = runs13[i]; stroke(...(r.ok ? AOI : SHU), 42); strokeWeight(1.2); polyline(r.path.slice(0, Math.floor(2.5 / pc.dt)).map((v, j) => [gX(g, j * pc.dt), gY(g, v)])); }
  stroke(...AOI); strokeWeight(3.5); line(g.x, gY(g, bound13), g.x + g.w, gY(g, bound13)); stroke(...SHU); line(g.x, gY(g, -bound13), g.x + g.w, gY(g, -bound13)); stroke(...INK); strokeWeight(2.6); polyline(run.path.slice(0, Math.min(k + 1, Math.floor(2.5 / pc.dt))).map((v, j) => [gX(g, j * pc.dt), gY(g, v)])); noStroke(); fill(...INK); ellipse(gX(g, k * pc.dt), gY(g, run.path[k]), 12, 12); say('境界 +a：正解', g.x + g.w - 8, gY(g, bound13) - 9, AOI, 14, RIGHT); say('境界 −a：まちがい', g.x + g.w - 8, gY(g, -bound13) + 21, SHU, 14, RIGHT); say('0', g.x - 14, Y0 + 5, DIMC, 13, RIGHT); say('証拠', g.x - 14, Y0 - 16, DIMC, 13, RIGHT); arrowTo(g.x + 6, Y0, g.x + 6 + 70, gY(g, (drift13 * 70 * 2.5) / g.w), KIN, 3, 11); say('v', g.x + 84, gY(g, (drift13 * 70 * 2.5) / g.w) + 5, KIN, 15);
  let bins = 40, H = [new Array(bins).fill(0), new Array(bins).fill(0)]; for (let i = 0; i < n; i++) { let b = Math.floor((runs13[i].t / 2.5) * bins); if (b < bins) H[runs13[i].ok ? 0 : 1][b]++; } let top = Math.max(12, ...H[0], ...H[1]), bw = g.w / bins; for (let b = 0; b < bins; b++) { noStroke(); let u = (H[0][b] / top) * 78, d = (H[1][b] / top) * 78; fill(...AOI, 190); rect(g.x + b * bw, g.y - 8 - u, bw - 1.5, u); fill(...SHU, 190); rect(g.x + b * bw, g.y + g.h + 8, bw - 1.5, d); } say('正解の時間', g.x - 12, g.y - 30, AOI, 13, RIGHT); say('まちがいの時間', g.x - 12, g.y + g.h + 34, SHU, 13, RIGHT); for (let t = 0; t <= 2.5; t += 0.5) say(fmtN(t, 1), gX(g, t), g.y + g.h + 106, DIMC, 12, CENTER); say('決めるまでの時間 [秒]（1.6 倍はやく再生）', g.x + g.w, g.y + g.h + 128, DIMC, 13, RIGHT);
  say('「矢印は、右が多い？ 左が多い？」', x + 20, y + 30, INK, 16); rngPush(77 + i0); for (let i = 0; i < 9; i++) { let r = rnd() < 0.5 + 0.12 * drift13, ax = x + w - 268 + i * 28, on = end || i < (tnow * 9) / Math.max(0.2, run.t); arrowTo(ax + (r ? -9 : 9), y + 25, ax + (r ? 9 : -9), y + 25, on ? INK : LINEC, 3, 10); } rngPop(); btn(x + 24, gY(g, 1.2) - 17, 84, 34, '右', AOI, false, 15); btn(x + 24, gY(g, -1.2) - 17, 84, 34, '左', AOI, false, 15); if (end) { let q = run.ok ? 1.2 : -1.2; noFill(); stroke(...(run.ok ? OKC : SHU)); strokeWeight(4); rect(x + 21, gY(g, q) - 20, 90, 40, 9); say(run.ok ? '正解' : 'まちがい', x + 66, gY(g, q) + 40, run.ok ? OKC : SHU, 14, CENTER); }
}
function side13(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, e = wrong13(bound13, drift13), t = wait13(bound13, drift13), er = runs13.filter((r) => !r.ok).length / RUN13, tm = meanOf(runs13.map((r) => r.t)); say('境界 a = ' + fmtN(bound13, 2) + '　はっきりさ v = ' + fmtN(drift13, 1), bx, y + 28, INK, 16); say('計算 → 合成の ' + RUN13 + ' 回', bx, y + 54, DIMC, 13); say('まちがい', bx, y + 82, INK, 15); say(fmtN(e * 100, 1) + ' → ' + fmtN(er * 100, 1) + ' %', x + w - 18, y + 82, SHU, 16, RIGHT); say('平均の時間', bx, y + 108, INK, 15); say(fmtN(t, 2) + ' → ' + fmtN(tm, 2) + ' 秒', x + w - 18, y + 108, AOI, 16, RIGHT);
  let gh = (h - 330) / 2, g = { x: x + 48, y: y + 150, w: w - 66, h: gh, x0: 0, x1: 2.4, y0: 0.5, y1: 1 }, ts = [], ac = []; for (let k = 1; k <= 120; k++) { let a = k / 50; ts.push(wait13(a, drift13)); ac.push(1 - wrong13(a, drift13)); } plotAxes(g, '平均の時間 [秒]', '正解の割合', [0, 1, 2], [0.5, 0.75, 1]); stroke(...AOI); strokeWeight(3); polyline(ts.map((v, i) => [gX(g, v), gY(g, ac[i])]).filter((p, i) => ts[i] <= 2.4)); noStroke(); fill(...SHU); if (t <= 2.4) ellipse(gX(g, t), gY(g, 1 - e), 12, 12);
  let f = FINE13[fine13], b = best13(drift13, f), g2 = { x: g.x, y: g.y + gh + 64, w: g.w, h: gh, x0: 0, x1: 2.4, y0: 0, y1: 1 }, xs = [], ys = []; for (let k = 1; k <= 120; k++) { xs.push(k / 50); ys.push(gain13(k / 50, drift13, f)); } g2.y1 = Math.ceil(Math.max(...ys) * 11) / 10; plotAxes(g2, '境界 a', '1 秒あたりの正解（まちがいの罰 ' + f + ' 秒）', [0, 1, 2], [0, g2.y1]); drawCurve(g2, ys, KIN, 3, xs); stroke(...KIN); strokeWeight(1.5); dashed([4, 4]); line(gX(g2, b), g2.y, gX(g2, b), g2.y + g2.h); dashed(); noStroke(); fill(...SHU); ellipse(gX(g2, bound13), gY(g2, gain13(bound13, drift13, f)), 12, 12);
  sayBox('いちばん得な境界は a = ' + fmtN(b, 2) + '。急ぎすぎても、慎重すぎても損。罰が重いほど、境界は遠くなる。', bx, y + h - 40, w - 36, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('speed_accuracy', restart13)) return false;
  if (key === LEFT_ARROW) bound13 = Math.max(0.15, +(bound13 - 0.1).toFixed(2)); else if (key === RIGHT_ARROW) bound13 = Math.min(1.6, +(bound13 + 0.1).toFixed(2)); else if (key === UP_ARROW) drift13 = Math.min(3, +(drift13 + 0.2).toFixed(1)); else if (key === DOWN_ARROW) drift13 = Math.max(0, +(drift13 - 0.2).toFixed(1)); else if (key === 'z' || key === 'Z') fine13 = (fine13 + 1) % 3; else if (key === 'n' || key === 'N') seed13++; else return false;
  autoOn = false; renew13(); return false;
}

// やってみよう
// 1. ← → で境界を動かし、右上の曲線の上を赤い点がすべるのを見よう。
// 2. ↓ で v を 0 にすると、どんなに時間をかけても、正解は何 %？
// 3. Z で罰を重くすると、いちばん得な境界はどう動く？ ゲームと、薬の入力画面では？
// 4. ★ WALK13 を 4 にしても、平均の割合と時間は式と合う。なぜだろう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let C = [[0.8, 1], [0.4, 1.5], [1.2, 0.5], [0.7, 0]], ok = true, tk = true; C.forEach(([a, v], i) => { let r = walks13(a, v, 2500, 300 + i, 0), e = r.filter((q) => !q.ok).length / 2500, t = meanOf(r.map((q) => q.t)); if (!near(e, wrong13(a, v), 0.03)) ok = false; if (!near(t / wait13(a, v), 1, 0.05)) tk = false; }); check('まちがいの割合：2500 回の歩みと、式 1/(1 + e^(2av/s²)) が合う', ok); check('平均の時間：2500 回の歩みと、式 (a/v)·tanh(av/s²) が合う', tk);
  let ex = true; for (let [a, v] of C.slice(0, 3)) { let { p, dt } = pace13(a, v), r = (1 - p) / p, e = 1 / (1 + Math.pow(1 / r, WALK13)), n = (WALK13 * (1 - 2 * e)) / (2 * p - 1); if (!near(e, wrong13(a, v), 1e-9) || !near(n * dt, wait13(a, v), 1e-9)) ex = false; } check('でたらめな歩みの答え（破産の問題の式）は、連続の式とぴったり一致', ex); let mono = true; for (let a = 0.2; a < 2; a += 0.1) if (wrong13(a + 0.1, 1) >= wrong13(a, 1) || wait13(a + 0.1, 1) <= wait13(a, 1)) mono = false; check('境界を遠くすると、必ず、遅く、正確になる', mono);
  check('v = 0 なら、いつまでためても五分五分で、時間は a²/s²', [0.3, 1, 2].every((a) => near(wrong13(a, 0), 0.5, 1e-12) && near(wait13(a, 0), a * a, 1e-12) && near(wait13(a, 1e-6), a * a, 1e-6))); let r = walks13(0.6, 0.8, 5000, 7, 0), t1 = meanOf(r.filter((q) => q.ok).map((q) => q.t)), t0 = meanOf(r.filter((q) => !q.ok).map((q) => q.t)); check('この模型では、正解とまちがいの平均の時間は同じ（6 % 以内）', near(t0 / t1, 1, 0.06)); let b = FINE13.map((f) => best13(1, f)); check('いちばん得な境界は、急ぎすぎと慎重すぎの間にあり、罰が重いほど遠い', b[0] > 0.05 && b[2] < 2.9 && b[0] < b[1] && b[1] < b[2]); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
