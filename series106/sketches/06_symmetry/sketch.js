// ============================================
// 06 対称らしさ ─ 模様を鏡に映して、もとの模様とどれだけ合うかを相関係数ではかる。
//   対称らしさ = マスの値と、鏡に映した相手のマスの値の相関（ぴったり同じなら 1、でたらめならほぼ 0）
// 右半分のマスを、割合 q だけ乱数に置きかえて「わざと崩す」と、左右の対称らしさは平均して 1 − q になる。
// 1 左右対称　2 上下も左右も　3 半回転　4 でたらめ　← → 崩す割合　N 新しい模様　A 自動　R 最初から　S 画像を保存
// （「少し崩したほうが好き」というグループ B は、この教材で決めた模型）
// ============================================

const N6 = 24, LEV6 = 5;                 // 24 × 24 マス、値は 0〜4
const KIND6 = ['左右対称', '上下も左右も対称', '半回転の対称', 'でたらめ'];
const AX6 = ['左右の鏡', '上下の鏡', 'ななめ ＼', 'ななめ ／', '半回転'];
const PEAK6 = [0, 0.18];                 // ★ 模型：グループ A・B がいちばん好む「崩す割合」
let kind6 = 0, q6 = 0, seed6 = 1, auto6 = true, tm6 = 0, cells6 = [], base6 = [], hist6 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll6() { kind6 = 0; q6 = 0; seed6 = 1; auto6 = true; tm6 = 0; rebuild6(); }
function rebuild6() {
  base6 = makePat6(kind6, seed6); cells6 = breakPat6(base6, q6, seed6); hist6 = [];
  for (let i = 0; i <= 20; i++) hist6.push([i / 20, scores6(breakPat6(base6, i / 20, seed6))[0]]);
}
function mate6(i, j, k) { let n = N6 - 1; return k === 0 ? [n - i, j] : k === 1 ? [i, n - j] : k === 2 ? [j, i] : k === 3 ? [n - j, n - i] : [n - i, n - j]; }   // 相手のマス
function makePat6(kind, seed) {          // 値はどのマスも同じ分布の乱数。対称な型では、相手のマスに写す
  rngPush(600 + seed); let a = []; for (let k = 0; k < N6 * N6; k++) a.push(rndInt(LEV6)); rngPop();
  let o = a.slice();
  for (let j = 0; j < N6; j++) for (let i = 0; i < N6; i++) {
    let x = i, y = j;
    if (kind === 0 || kind === 1) x = Math.min(i, N6 - 1 - i);
    if (kind === 1) y = Math.min(j, N6 - 1 - j);
    if (kind === 2 && i >= N6 / 2) { x = N6 - 1 - i; y = N6 - 1 - j; }
    o[j * N6 + i] = a[y * N6 + x];
  }
  return o;
}
function breakPat6(p, q, seed) {         // 右半分のマスを、確率 q で新しい乱数に。同じ種なら、q を増やすと崩れるマスが増えていく
  rngPush(6600 + seed); let o = p.slice();
  for (let j = 0; j < N6; j++) for (let i = N6 / 2; i < N6; i++) { let u = rnd(), v = rndInt(LEV6); if (u < q) o[j * N6 + i] = v; }
  rngPop(); return o;
}
function scores6(p) { return AX6.map((s, k) => { let b = []; for (let j = 0; j < N6; j++) for (let i = 0; i < N6; i++) { let m = mate6(i, j, k); b.push(p[m[1] * N6 + m[0]]); } return corrOf(p, b); }); }
function like6(q, g) { return 6 - 9 * (q - PEAK6[g]) * (q - PEAK6[g]) / (0.5 + Math.abs(q - PEAK6[g])); }    // 模型：好みは山の場所からはなれるほど下がる

function draw() {
  glazeBg();
  if (auto6) { tm6 += Math.min(0.05, deltaTime / 1000); let old = q6; q6 = Math.round(50 * (0.35 - 0.35 * Math.cos(tm6 * 0.6))) / 50; if (old !== q6) cells6 = breakPat6(base6, q6, seed6); if (tm6 > (2 * Math.PI) / 0.6) { tm6 = 0; kind6 = (kind6 + 1) % 3; seed6++; q6 = 0; rebuild6(); } }
  hudTitle('対称らしさ：鏡に映した自分と、どれだけ合うか', '1〜4 型（' + KIND6[kind6] + '）　← → 崩す割合 ' + fmtN(q6 * 100, 0) + ' %　N 新しい模様　A 自動' + (auto6 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let s = Math.min(height - 190, width * 0.46), x0 = 46, y0 = 104, c = s / N6, cols = [null, [150, 184, 168], [92, 142, 124], [40, 82, 150], [166, 88, 48]];
  noStroke(); fill(...PANEL); rect(x0 - 8, y0 - 8, s + 16, s + 16, 10);
  for (let j = 0; j < N6; j++) for (let i = 0; i < N6; i++) { let v = cells6[j * N6 + i], X = x0 + (i + 0.5) * c, Y = y0 + (j + 0.5) * c; if (v === 0) continue; fill(...cols[v]); if (v === 1) circle(X, Y, c * 0.42); else if (v === 2) rect(X - c / 2, Y - c / 2, c, c); else if (v === 3) circle(X, Y, c * 0.92); else quad(X, Y - c / 2, X + c / 2, Y, X, Y + c / 2, X - c / 2, Y); }
  stroke(...INK); strokeWeight(1); drawingContext.setLineDash([5, 6]); line(x0 + s / 2, y0 - 8, x0 + s / 2, y0 + s + 8); drawingContext.setLineDash([]);
  let chg = 0; for (let k = 0; k < cells6.length; k++) if (cells6[k] !== base6[k]) chg++; note('点線の右半分だけを崩している（いま ' + chg + ' マスが、もとの模様とちがう）', x0, y0 + s + 34);
  // ---- 右上：5 つの動かし方で合わせてみた値
  let gx = x0 + s + 60, w = width - gx - 40, sc = scores6(cells6), best = argMax(sc);
  note('動かして重ねたときの合い方（相関係数）', gx, 118, INK, 16);
  sc.forEach((v, k) => { let y = 150 + k * 32, bx = gx + 100, bw = w - 160; note(AX6[k], gx, y, k === best && v > 0.3 ? IRON : INK, 14); noStroke(); fill(...LINEC); rect(bx, y - 12, bw, 14, 7); fill(...(k === best && v > 0.3 ? IRON : CELADON)); let z = bx + bw * 0.2; rect(Math.min(z, z + v * bw * 0.8), y - 12, Math.max(2, Math.abs(v) * bw * 0.8), 14); stroke(...DIMC); strokeWeight(1); line(z, y - 15, z, y + 5); noteR(fmtN(v, 2), gx + w, y, INK, 15); });
  // ---- 右中：崩す割合と、左右の対称らしさ
  let h2 = (height - 330 - 190) / 2 + 30, g = { x: gx + 40, y: 342, w: w - 50, h: h2, x0: 0, x1: 1, y0: -0.2, y1: 1.05 }; plotAxes(g, '', '左右の対称らしさ', [], [0, 0.5, 1]);
  if (kind6 < 2) { stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([6, 5]); line(gX(g, 0), gY(g, 1), gX(g, 1), gY(g, 0)); drawingContext.setLineDash([]); noteR('平均では 1 − q', gX(g, 0.98), gY(g, 0.8), DIMC, 13); }
  stroke(...COBALT); strokeWeight(2.5); polyline(hist6.map((p) => [gX(g, p[0]), gY(g, p[1])])); noStroke(); fill(...IRON); circle(gX(g, q6), gY(g, sc[0]), 13);
  let e = { x: gx + 40, y: g.y + g.h + 44, w: w - 50, h: h2, x0: 0, x1: 1, y0: 1, y1: 7 }; plotAxes(e, '崩す割合 q', '好み（模型）', [0, 0.25, 0.5, 0.75, 1], [1, 4, 7]);
  [0, 1].forEach((k) => { let p = []; for (let i = 0; i <= 50; i++) p.push([gX(e, i / 50), gY(e, like6(i / 50, k))]); stroke(...(k ? AMBERC : CELADON)); strokeWeight(2.5); polyline(p); noStroke(); fill(...(k ? AMBERC : CELADON)); circle(gX(e, PEAK6[k]), gY(e, 6), 10); });
  stroke(...IRON); strokeWeight(1.5); line(gX(e, q6), e.y, gX(e, q6), e.y + e.h);
  legend(gx + w - 220, e.y + 16, [[CELADON, 'グループ A：ぴったりが好き'], [AMBERC, 'グループ B：少し崩すと好き']]);
  note('グループの好みは、この教材で決めた模型', gx, height - 40);
  drawSelfTest();
}
function mousePressed() { auto6 = false; seed6++; rebuild6(); }
function keyPressed() {
  if (key >= '1' && key <= '4') { kind6 = +key - 1; auto6 = false; rebuild6(); }
  if (key === LEFT_ARROW) { q6 = Math.max(0, Math.round(q6 * 50 - 1) / 50); auto6 = false; rebuild6(); }
  if (key === RIGHT_ARROW) { q6 = Math.min(1, Math.round(q6 * 50 + 1) / 50); auto6 = false; rebuild6(); }
  if (key === 'n' || key === 'N') { seed6++; rebuild6(); }
  if (key === 'a' || key === 'A') { auto6 = !auto6; if (auto6) { if (kind6 > 2) { kind6 = 0; seed6++; } tm6 = 0; q6 = 0; rebuild6(); } }
  if (key === 'r' || key === 'R') resetAll6();
  if (key === 's' || key === 'S') saveCanvas('symmetry', 'png');
  return false;
}

// やってみよう
// 1. 左右対称の模様を少しずつ崩そう。何 % くらいで「崩れている」と気づく？　数ではどれだけ下がっている？
// 2. 3（半回転）は、左右の鏡ではほぼ 0 なのに、でたらめには見えない？　どの動かし方で合う？
// 3. 4（でたらめ）で N を何度か押そう。ぴったり 0 にならないのはなぜ？
// 4. ★ PEAK6 を変えて、自分の好みに近い山の場所をさがそう。理由をことばにできる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = scores6(makePat6(0, 1)), b = scores6(makePat6(1, 1)), c = scores6(makePat6(2, 1));
  check('左右対称の模様は、左右の対称らしさが 1。ほかの向きは 0.3 未満', near(a[0], 1, 1e-12) && a.slice(1).every((v) => Math.abs(v) < 0.3));
  check('上下も左右も対称なら、半回転でも必ず 1 になる', near(b[0], 1, 1e-12) && near(b[1], 1, 1e-12) && near(b[4], 1, 1e-12));
  check('半回転の模様は、半回転だけが 1 で、左右の鏡では 0.3 未満', near(c[4], 1, 1e-12) && Math.abs(c[0]) < 0.3);
  let r = []; for (let s = 1; s <= 40; s++) r.push(scores6(makePat6(3, s))[0]); check('でたらめな模様 40 枚：平均は 0 ± 0.05、どれも ±0.3 の中', Math.abs(meanOf(r)) < 0.05 && r.every((v) => Math.abs(v) < 0.3) && varOf(r) > 1e-5);
  let line6 = [0.2, 0.5, 0.8].every((q) => { let v = []; for (let s = 1; s <= 40; s++) v.push(scores6(breakPat6(makePat6(0, s), q, s))[0]); return Math.abs(meanOf(v) - (1 - q)) < 0.04; });
  check('割合 q だけ崩すと、対称らしさは平均で 1 − q（q = 0.2、0.5、0.8）', line6);
  let p = makePat6(3, 9); check('明るさを 2 倍にして 3 を足しても、対称らしさは変わらない', scores6(p).every((v, k) => near(v, scores6(p.map((t) => 2 * t + 3))[k], 1e-9)));
  let pk = [0, 1].map((g) => { let m = []; for (let i = 0; i <= 100; i++) m.push(like6(i / 100, g)); return argMax(m) / 100; }); check('好みの模型の山は、植えた場所にある', near(pk[0], PEAK6[0], 0.011) && near(pk[1], PEAK6[1], 0.011));
  reportSelfTest();
}

// ==================================================
// ここから下は「印象の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（釉薬：灰白の地、鉄の茶色の文字、青磁とコバルト）
const ASHW = [238, 234, 224];            // 背景（灰白の釉薬）
const INK = [58, 42, 34];                // 文字（濃い鉄の茶色）
const CELADON = [92, 142, 124], COBALT = [40, 82, 150], IRON = [166, 88, 48], AMBERC = [196, 148, 62], OKC = [46, 118, 86], BADC = [190, 40, 40];
const DIMC = [112, 97, 85], PANEL = [249, 246, 239], LINEC = [208, 200, 185];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function glazeBg() { background(...ASHW); }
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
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
