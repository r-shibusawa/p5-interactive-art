// ============================================
// 04 同じ色でも、ものが変わると印象が変わる ─ 6 つの色 × 4 つのもの（かべ・食べもの・標識・服）を、合成の評価者 40 人が
// 「しっくりくる」度合い（1〜7）で評価する。評価の平均を　全体 + 色の効果 + ものの効果 + 組み合わせの効果（交互作用）　に分ける。
// 交互作用が 0 なら 4 本の線は平行になる。植えた値は、この教材で決めた模型（グループ A と B で、好む組み合わせがちがう）。
// ← → 色　↑↓ もの　I 交互作用あり／なし　G グループ　N 評価者を変える　A 自動　R 最初から　S 画像を保存
// ============================================

const COL4 = [['灰白', [90, 5, 88]], ['藤色', [68, 26, 305]], ['朱', [52, 58, 38]], ['黄', [84, 66, 88]], ['青磁', [70, 24, 170]], ['コバルト', [38, 44, 280]]];
const OBJ4 = ['かべ', '食べもの', '標識', '服'], OC4 = [[166, 88, 48], [92, 142, 124], [40, 82, 150], [196, 148, 62]];
// ★ 植えた交互作用（行 = 色、列 = もの）。行・列の平均を引いて使うので、どんな数を書いてもよい
const PLANT4 = [[[1.8, 0.2, -1.6, 0.4], [0.2, -1.4, -0.6, 1.2], [-1.6, 1.2, 1.4, -0.4], [-0.6, 0.8, 1.5, -1.0], [1.0, -0.6, -0.8, 0.2], [-0.8, -1.6, 0.8, 1.0]],
  [[-0.6, 0.4, -1.0, 1.0], [1.4, -0.8, -1.2, 0.4], [0.6, 1.0, 1.0, -1.6], [1.0, -0.4, 1.2, 0.2], [-1.0, 1.2, -0.6, 0.2], [-0.4, -1.4, 1.0, 1.4]]];
const CEFF4 = [0.3, -0.1, 0, -0.1, 0.2, -0.3], OEFF4 = [0.2, -0.2, 0, 0.1];
const NR4 = 40;                          // ★ 評価者の人数
let ci4 = 0, oi4 = 0, inter4 = true, grp4 = 0, seed4 = 4, auto4 = true, tm4 = 0, res4 = null, res4b = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll4() { ci4 = 0; oi4 = 0; inter4 = true; grp4 = 0; seed4 = 4; auto4 = true; tm4 = 0; redo4(); }
function redo4() { res4 = split4(panel4(grp4, inter4, seed4)); }
function center4(t) {                    // 行の平均と列の平均を引く（二重中心化）→ 交互作用だけが残る
  let r = t.map(meanOf), c = t[0].map((v, j) => meanOf(t.map((q) => q[j]))), g = meanOf(r); return t.map((q, i) => q.map((v, j) => v - r[i] - c[j] + g));
}
function panel4(g, on, seed) {           // 合成の評価：data[色][もの][人]
  let it = center4(PLANT4[g]); rngPush(400 + seed); let o = [];
  for (let i = 0; i < 6; i++) { o.push([]); for (let j = 0; j < 4; j++) { let v = []; for (let k = 0; k < NR4; k++) v.push(4 + CEFF4[i] + OEFF4[j] + (on ? it[i][j] : 0) + 1.0 * randn()); o[i].push(v); } }
  rngPop(); return o;
}
function split4(d) {                     // 平均の分解と、分散の比 F（交互作用 ÷ ばらつき）
  let m = d.map((r) => r.map(meanOf)), gm = meanOf(m.map(meanOf)), ce = m.map((r) => meanOf(r) - gm), oe = m[0].map((v, j) => meanOf(m.map((r) => r[j])) - gm), it = center4(m);
  let ssI = 0, ssE = 0, ssC = 0, ssO = 0, ssT = 0, n = d[0][0].length;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { ssI += n * it[i][j] ** 2; ssC += n * ce[i] ** 2; ssO += n * oe[j] ** 2; for (let v of d[i][j]) { ssE += (v - m[i][j]) ** 2; ssT += (v - gm) ** 2; } }
  return { m, gm, ce, oe, it, ssI, ssE, ssC, ssO, ssT, F: ssI / 15 / (ssE / (24 * (n - 1))) };   // 自由度 (6−1)(4−1) = 15 と 24(n−1)
}
function drawThing4(k, x, y, s, c) {     // ものの絵：かべ・食べもの・標識・服（まん中 x, y、大きさ s）
  let dk = c.map((v) => v * 0.8), lt = c.map((v) => 255 - (255 - v) * 0.6);
  noStroke();
  if (k === 0) { fill(...c); rect(x - s / 2, y - s * 0.42, s, s * 0.66); fill(196, 176, 150); rect(x - s / 2, y + s * 0.24, s, s * 0.16); fill(250, 247, 240); rect(x - s / 2, y + s * 0.21, s, s * 0.03); fill(120, 90, 66); rect(x + s * 0.08, y + s * 0.1, s * 0.3, s * 0.03); rect(x + s * 0.11, y + s * 0.13, s * 0.02, s * 0.18); rect(x + s * 0.33, y + s * 0.13, s * 0.02, s * 0.18); fill(250, 247, 240); rect(x - s * 0.36, y - s * 0.28, s * 0.26, s * 0.32); fill(...lt); rect(x - s * 0.33, y - s * 0.25, s * 0.2, s * 0.26); fill(236, 230, 214); ellipse(x + s * 0.22, y + s * 0.04, s * 0.08, s * 0.13); }
  if (k === 1) { fill(222, 214, 198); ellipse(x, y + s * 0.2, s * 0.98, s * 0.34); fill(250, 247, 240); ellipse(x, y + s * 0.17, s * 0.94, s * 0.31); fill(...dk); ellipse(x, y + s * 0.12, s * 0.56, s * 0.19); rect(x - s * 0.28, y - s * 0.1, s * 0.56, s * 0.22); fill(255, 250, 236); rect(x - s * 0.28, y - s * 0.02, s * 0.56, s * 0.05); fill(...c); ellipse(x, y - s * 0.1, s * 0.56, s * 0.19); fill(...lt); ellipse(x - s * 0.06, y - s * 0.12, s * 0.3, s * 0.07); fill(255, 250, 236); circle(x + s * 0.06, y - s * 0.16, s * 0.12); }
  if (k === 2) { fill(140, 132, 122); rect(x - s * 0.025, y, s * 0.05, s * 0.44); fill(250, 247, 240); circle(x, y - s * 0.1, s * 0.66); fill(...c); circle(x, y - s * 0.1, s * 0.6); fill(250, 247, 240); rect(x - s * 0.18, y - s * 0.13, s * 0.22, s * 0.06); triangle(x + s * 0.03, y - s * 0.21, x + s * 0.03, y + s * 0.01, x + s * 0.19, y - s * 0.1); }
  if (k === 3) { fill(...c); beginShape(); for (let p of [[-0.14, -0.36], [-0.42, -0.2], [-0.33, 0.04], [-0.22, -0.02], [-0.24, 0.4], [0.24, 0.4], [0.22, -0.02], [0.33, 0.04], [0.42, -0.2], [0.14, -0.36]]) vertex(x + p[0] * s, y + p[1] * s); endShape(CLOSE); fill(...ASHW); ellipse(x, y - s * 0.36, s * 0.28, s * 0.16); stroke(...dk); strokeWeight(2); line(x - s * 0.22, y, x - s * 0.24, y + s * 0.38); line(x + s * 0.22, y, x + s * 0.24, y + s * 0.38); noStroke(); }
}

function draw() {
  glazeBg();
  if (auto4) { tm4 += Math.min(0.05, deltaTime / 1000); if (tm4 > 2.4) { tm4 = 0; oi4 = (oi4 + 1) % 4; if (oi4 === 0) ci4 = (ci4 + 1) % 6; } }
  hudTitle('同じ色でも、ものが変わると印象が変わる：色 × ものの組み合わせ', '← → 色（' + COL4[ci4][0] + '）　↑↓ もの（' + OBJ4[oi4] + '）　I 交互作用 ' + (inter4 ? 'あり' : 'なし') + '　G グループ ' + 'AB'[grp4] + '　N 評価者を変える　A 自動' + (auto4 ? '（動いています）' : '') + '　R 最初から　S 保存');
  let c = labCol(safeLch(...COL4[ci4][1])), big = Math.min(height * 0.44, width * 0.3), R = res4;
  drawThing4(oi4, 50 + big / 2, 100 + big / 2, big, c);
  let sm = big / 4; for (let j = 0; j < 4; j++) { let x = 50 + sm * (j + 0.5), y = 128 + big + sm / 2; if (j === oi4) { noFill(); stroke(...INK); strokeWeight(2); rect(x - sm / 2 + 1, y - sm / 2, sm - 2, sm, 6); } drawThing4(j, x, y, sm * 0.84, c); noteC(OBJ4[j], x, y + sm / 2 + 18, j === oi4 ? INK : DIMC, 14); }
  let yb = 128 + big + sm + 64;
  note('「' + COL4[ci4][0] + '」×「' + OBJ4[oi4] + '」の平均 ' + fmtN(R.m[ci4][oi4], 2), 50, yb, INK, 19);
  note('= 全体 ' + fmtN(R.gm, 2) + '　+ 色 ' + fmtN(R.ce[ci4], 2) + '　+ もの ' + fmtN(R.oe[oi4], 2), 50, yb + 28, INK, 15); note('　+ 組み合わせ ' + fmtN(R.it[ci4][oi4], 2), 50, yb + 50, IRON, 16);
  note('合成の評価データ（' + NR4 + ' 人）。値はこの教材で決めた模型', 50, yb + 78);
  // ---- 右上：交互作用のグラフ（線が平行なら、組み合わせの効果はない）
  let x0 = 50 + big + 90, w = width - x0 - 40, g = { x: x0, y: 112, w: w - 90, h: height * 0.4, x0: -0.4, x1: 5.4, y0: 1, y1: 7 };
  plotAxes(g, '', '「しっくりくる」の平均（1〜7）', [], [1, 2, 3, 4, 5, 6, 7]);
  let ends = OBJ4.map((o, j) => [j, gY(g, R.m[5][j])]).sort((a, b) => a[1] - b[1]); for (let i = 1; i < 4; i++) ends[i][1] = Math.max(ends[i][1], ends[i - 1][1] + 18);
  for (let j = 0; j < 4; j++) { let pts = R.m.map((r, i) => [gX(g, i), gY(g, r[j])]); stroke(...OC4[j]); strokeWeight(j === oi4 ? 4 : 2); polyline(pts); for (let p of pts) { noStroke(); fill(...OC4[j]); circle(p[0], p[1], 9); } }
  ends.forEach((e) => note(OBJ4[e[0]], g.x + g.w + 8, e[1] + 5, OC4[e[0]], 15));
  for (let i = 0; i < 6; i++) { noStroke(); fill(...labCol(safeLch(...COL4[i][1]))); rect(gX(g, i) - 18, g.y + g.h + 8, 36, 20, 4); noteC(COL4[i][0], gX(g, i), g.y + g.h + 46, i === ci4 ? INK : DIMC, 13); }
  noFill(); stroke(...INK); strokeWeight(2.5); circle(gX(g, ci4), gY(g, R.m[ci4][oi4]), 20);
  // ---- 右下：交互作用の表
  let ty = g.y + g.h + 86, th = Math.min(30, (height - ty - 80) / 4), cw = g.w / 5.8; note('組み合わせの効果（交互作用）の表：行・列の合計は 0', x0, ty - 8, INK, 14);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { let v = R.it[i][j], t = clampv(Math.abs(v) / 2, 0, 1), k = v >= 0 ? IRON : COBALT, X = gX(g, i) - cw / 2; noStroke(); fill(PANEL[0] + (k[0] - PANEL[0]) * t, PANEL[1] + (k[1] - PANEL[1]) * t, PANEL[2] + (k[2] - PANEL[2]) * t); rect(X, ty + j * th, cw - 2, th - 2, 3); noteC((v > 0.05 ? '+' : '') + fmtN(v, 1), X + cw / 2, ty + j * th + th / 2 + 4, t > 0.55 ? [255, 255, 255] : INK, 13); if (i === 5) note(OBJ4[j], g.x + g.w + 20, ty + j * th + th / 2 + 5, OC4[j], 14); }
  note('交互作用の F = ' + fmtN(R.F, 1) + '（組み合わせの効果がなければ 1 くらい）', x0, ty + 4 * th + 26, INK, 15);
  note(inter4 ? '線が平行でない → 「この色の印象」は、ものを決めないと言えない' : '線がほぼ平行 → 色の効果とものの効果の足し算で足りる', x0, ty + 4 * th + 48, IRON, 14);
  drawSelfTest();
}
function mousePressed() { auto4 = false; oi4 = (oi4 + 1) % 4; }
function keyPressed() {
  if (key === LEFT_ARROW) { ci4 = (ci4 + 5) % 6; auto4 = false; }
  if (key === RIGHT_ARROW) { ci4 = (ci4 + 1) % 6; auto4 = false; }
  if (key === UP_ARROW) { oi4 = (oi4 + 3) % 4; auto4 = false; }
  if (key === DOWN_ARROW) { oi4 = (oi4 + 1) % 4; auto4 = false; }
  if (key === 'i' || key === 'I') { inter4 = !inter4; redo4(); }
  if (key === 'g' || key === 'G') { grp4 = 1 - grp4; redo4(); }
  if (key === 'n' || key === 'N') { seed4++; redo4(); }
  if (key === 'a' || key === 'A') auto4 = !auto4;
  if (key === 'r' || key === 'R') resetAll4();
  if (key === 's' || key === 'S') saveCanvas('context', 'png');
  return false;
}

// やってみよう
// 1. I で交互作用を切ると、4 本の線の形はどうなる？　そのとき F は？
// 2. G でグループを変えよう。どちらのグループが「正しい」？　2 つを混ぜて平均すると何が見えなくなる？
// 3. ★ NR4 を 5 にすると、交互作用なしでも線が平行に見えなくなる。なぜ？
// 4. PLANT4 に、あなたの回答を書いてみよう。いちばん大きくちがうのは、どの組み合わせ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let d = panel4(0, true, 4), r = split4(d), back = 0, rows = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) back = Math.max(back, Math.abs(r.gm + r.ce[i] + r.oe[j] + r.it[i][j] - r.m[i][j]));
  check('全体 + 色 + もの + 組み合わせ = セルの平均（24 個すべて）', back < 1e-12);
  for (let q of r.it) rows = Math.max(rows, Math.abs(sumOf(q))); for (let j = 0; j < 4; j++) rows = Math.max(rows, Math.abs(sumOf(r.it.map((q) => q[j]))));
  check('効果の合計は 0（色・もの・交互作用の行と列）', rows < 1e-12 && near(sumOf(r.ce), 0, 1e-12) && near(sumOf(r.oe), 0, 1e-12));
  check('ばらつきの分解：全体 = 色 + もの + 交互作用 + 残り', near(r.ssC + r.ssO + r.ssI + r.ssE, r.ssT, 1e-6 * r.ssT));
  let tr = center4(PLANT4[0]), e = 0, mx = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { e = Math.max(e, Math.abs(tr[i][j] - r.it[i][j])); mx = Math.max(mx, Math.abs(tr[i][j])); }
  check('植えた交互作用を取りもどす（ずれ 0.5 以内、植えた最大は 1 以上）', e < 0.5 && mx > 1);
  let F0 = []; for (let s = 0; s < 40; s++) F0.push(split4(panel4(0, false, 50 + s)).F);
  check('交互作用なしの F は平均で 1 くらい、ありなら 5 以上', Math.abs(meanOf(F0) - 1) < 0.25 && r.F > 5);
  let b = split4(panel4(1, true, 4)); let c = corrOf(r.it.flat(), b.it.flat()); check('グループ A と B の交互作用は、同じではない（相関 0.8 未満）', c < 0.8 && b.F > 5);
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
// ---- 色の計算：sRGB（0〜1）↔ XYZ（D65）↔ CIELAB。画面で出せない色は切りつめず、そのまま返す（inGamut で調べる）
const RGB2XYZ = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.072175], [0.0193339, 0.119192, 0.9503041]];
const XYZW = RGB2XYZ.map((r) => r[0] + r[1] + r[2]);                             // 白 (1, 1, 1) の XYZ
const XYZ2RGB = (function (m) {                                                  // 3 × 3 の逆行列（余因子）
  let c = (i, j) => { let a = (i + 1) % 3, b = (i + 2) % 3, p = (j + 1) % 3, q = (j + 2) % 3; return m[a][p] * m[b][q] - m[a][q] * m[b][p]; };
  let det = m[0][0] * c(0, 0) + m[0][1] * c(0, 1) + m[0][2] * c(0, 2);
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => c(j, i) / det));
})(RGB2XYZ);
function toLin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function fromLin(v) { return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
function rgbToLab(c) {                   // [r, g, b]（0〜1）→ [L*, a*, b*]
  let l = c.map(toLin), f = RGB2XYZ.map((r, i) => { let t = (r[0] * l[0] + r[1] * l[1] + r[2] * l[2]) / XYZW[i]; return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116; });
  return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])];
}
function labToRgb(q) {                   // [L*, a*, b*] → [r, g, b]。0〜1 の外なら、画面で出せない色
  let fy = (q[0] + 16) / 116, x = [fy + q[1] / 500, fy, fy - q[2] / 200].map((f, i) => (f > 6 / 29 ? f * f * f : (116 * f - 16) / (24389 / 27)) * XYZW[i]);
  return XYZ2RGB.map((r) => fromLin(r[0] * x[0] + r[1] * x[1] + r[2] * x[2]));
}
function inGamut(q) { let c = labToRgb(q); return c.every((v) => v >= -1e-6 && v <= 1 + 1e-6); }
function chromaOf(q) { return Math.hypot(q[1], q[2]); }                          // あざやかさ C*
function hueDeg(q) { let h = (Math.atan2(q[2], q[1]) * 180) / Math.PI; return h < 0 ? h + 360 : h; }   // 色あい h [度]
function lchLab(l, c, h) { return [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]; }
function safeLch(l, c, h) {              // 出せない色なら、明るさと色あいはそのままで、あざやかさだけを下げる（二分法）
  let q = lchLab(l, c, h); if (inGamut(q)) return q;
  let lo = 0, hi = c; for (let k = 0; k < 24; k++) { let m = (lo + hi) / 2; if (inGamut(lchLab(l, m, h))) lo = m; else hi = m; }
  return lchLab(l, lo, h);
}
function labCol(q) { return labToRgb(q).map((v) => 255 * clampv(v, 0, 1)); }     // fill 用の [r, g, b]（0〜255）
function deltaE(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差（CIE 1976）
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
