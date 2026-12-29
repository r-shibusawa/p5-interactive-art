// ============================================
// 15 その予測は本物か ─ 20 人 × 12 個 = 240 件の評価を 6 つに分け、5 つで学び、残り 1 つを予測する（交差検証）。分け方で、答えの意味が変わる。
//   件ごとに分ける：同じカップ・同じ人が、学習とテストの両方に入る → 「そのカップの評判」を覚えているだけでも当たる
//   人ごと → 知らない人に当たるか　カップごと → 知らないカップに当たるか　両方 → 知らない人の、知らないカップに当たるか
// 予測の方法は k 近傍法（似たカップ・似た人の評価を 7 件集めて平均）。決定係数 R²：1 = 完全、0 = 全体の平均を答えるのと同じ、マイナス = それより悪い。
// 1〜4 分け方　W 合成の世界（特徴が効く／特徴は無関係／すべてでたらめ）　スペース 別のデータ　A 自動　R 最初から　S 画像を保存
// ============================================

const NR15 = 20, FOLD = 6;
const KNN = 7;                             // ★ 平均する近い評価の数
const WAYS = [['件ごと', '同じ人・同じカップがまたがる'], ['人ごと', '知らない人に当たるか'], ['カップごと', '知らないカップに当たるか'], ['両方', '知らない人の、知らないカップ']];
const WORLDS = [['特徴が効く世界', [1, 0.35, 0.7, 0.6]], ['特徴は無関係の世界', [0, 1, 0.3, 0.6]], ['すべてでたらめの世界', [0, 0, 0, 1]]];   // [形・色・素材の効き目, そのカップだけの評判, その人のくせ, 1 件ごとのゆれ]
let way15 = 0, wld15 = 0, seed15 = 1, set15 = null, res15 = null, clock15 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { way15 = 0; wld15 = 0; seed15 = 1; autoOn = true; begin15(); }
function begin15() { set15 = makeSet(WORLDS[wld15][1], 15000 + seed15); res15 = [0, 1, 2, 3].map((w) => crossVal(set15, w)); clock15 = 0; }
function makeSet(m, seed) {                // 合成の評価。人の特徴は 2 つの数（年齢などではなく、ただの目印）
  rngPush(seed); let rf = [], bias = [], own = [], y = []; for (let r = 0; r < NR15; r++) { rf.push([rnd(), rnd()]); bias.push(m[2] * randn()); } for (let o = 0; o < 12; o++) own.push(m[1] * randn());
  for (let r = 0; r < NR15; r++) { y.push([]); for (let o = 0; o < 12; o++) { let c = cupOf(o); y[r].push(m[0] * (0.9 * (1 - c.form) + 0.5 * (1 - 2 * c.colr) + 0.6 * (1 - 2 * c.mat)) + own[o] + bias[r] + m[3] * randn()); } }
  let pr = shuffled(NR15), po = shuffled(12), pc = shuffled(NR15 * 12); rngPop(); return { y, rf, foldR: pr.map((v) => v % FOLD), foldO: po.map((v) => v % FOLD), foldC: pc.map((v) => v % FOLD) };
}
function roleOf(S, way, k, r, o) {         // k 回目のとき、この 1 件は：2 テスト、1 学習、0 使わない
  if (way === 0) return S.foldC[r * 12 + o] === k ? 2 : 1; if (way === 1) return S.foldR[r] === k ? 2 : 1; if (way === 2) return S.foldO[o] === k ? 2 : 1;
  let a = S.foldR[r] === k % FOLD, b = S.foldO[o] === Math.floor(k / FOLD); return a && b ? 2 : a || b ? 0 : 1;   // 両方：同じ人も同じカップも、学習から外す
}
function foldsOf(way) { return way === 3 ? FOLD * FOLD : FOLD; }
function gapOf(S, r, o, q, p) { let a = cupOf(o), b = cupOf(p), d = (a.form !== b.form ? 1 : 0) + (a.colr !== b.colr ? 1 : 0) + (a.mat !== b.mat ? 1 : 0), u = S.rf[r][0] - S.rf[q][0], v = S.rf[r][1] - S.rf[q][1]; return d + 3 * Math.hypot(u, v); }   // 2 件の遠さ：カップの特徴のちがう数 + 人の目印の遠さ
function crossVal(S, way) {
  let P = S.y.map((r) => r.map(() => 0));
  for (let k = 0; k < foldsOf(way); k++) {
    let tr = []; for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (roleOf(S, way, k, r, o) === 1) tr.push([r, o]);
    for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (roleOf(S, way, k, r, o) === 2) { let bd = [], bv = []; for (let [q, p] of tr) { let d = gapOf(S, r, o, q, p); if (bd.length === KNN && d >= bd[KNN - 1]) continue; let i = bd.length < KNN ? bd.length : KNN - 1; while (i > 0 && bd[i - 1] > d) { bd[i] = bd[i - 1]; bv[i] = bv[i - 1]; i--; } bd[i] = d; bv[i] = S.y[q][p]; } P[r][o] = meanOf(bv); }
  }
  let a = [].concat(...S.y), b = [].concat(...P), sse = 0; a.forEach((v, i) => (sse += (v - b[i]) ** 2)); return { P, r2: 1 - sse / (varOf(a) * a.length) };
}

function draw() {
  hudTitle('その予測は本物か：分け方をまちがえると、よく当たって見える', '1〜4 分け方（' + WAYS[way15][0] + '）　W ' + WORLDS[wld15][0] + '　スペース 別のデータ　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock15 += secStep(); let nf = foldsOf(way15), T = 5, fk = Math.min(nf, Math.floor((clock15 / T) * nf)), seen = clock15 >= T; if (autoOn && clock15 > T + 2) { clock15 = 0; way15++; if (way15 > 3) { way15 = 0; wld15 = (wld15 + 1) % 3; seed15++; begin15(); } }
  let k = Math.min(nf - 1, fk), c = Math.min(27, (height - 270) / NR15), x = 100, y = 176; drawFold15(x, y, c, k, seen); drawScat15(x + 12 * c + 130, 156, Math.min(330, width - x - 12 * c - 520), k, seen); drawBars15(width - 330, 156, 290, seen);
  footNote('合成の評価データ。人の特徴は、ただの目印の数（年齢や性別ではない）。世界の設定は、この教材で決めた模型'); drawSelfTest();
}
function drawFold15(x, y, c, k, seen) {
  note('評価の表（たて ' + NR15 + ' 人 × よこ 12 個）', x - 40, y - 58, INK, 15); sheetBox(x - 1, y - 1, 12 * c + 1, NR15 * c + 1);
  heatGrid(x, y, c, c, NR15, 12, (r, o) => { let q = signCol(set15.y[r][o] / 2.6), z = seen ? 1 : roleOf(set15, way15, k, r, o); return z === 0 ? PAPER : z === 1 ? q : mixCol(q, SHEET, 0.75); }); for (let o = 0; o < 12; o++) drawCup(o, x + (o + 0.5) * c, y - 20, c * 1.05);
  if (!seen) { noFill(); stroke(...BADC); strokeWeight(2); for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (roleOf(set15, way15, k, r, o) === 2) rect(x + o * c + 1, y + r * c + 1, c - 3, c - 3); }
  let b = y + NR15 * c + 24; note(seen ? '全部の件を 1 回ずつ予測した' : (k + 1) + ' / ' + foldsOf(way15) + ' 回目：赤わく = テスト、色つき = 学習', x - 40, b, seen ? INK : BADC, 14); if (way15 === 3 && !seen) note('空白 = 同じ人・同じカップなので使わない', x - 40, b + 20, DIMC, 13);
}
function drawScat15(x, y, s, k, seen) {
  let g = { x, y, w: s, h: s, x0: -4, x1: 4, y0: -4, y1: 4 }, R = res15[way15]; plotAxes(g, '予測（たて）と本当の評価（よこ）', '→ 本当の評価', [-2, 0, 2], [-2, 0, 2]); stroke(...RULE); strokeWeight(1.5); line(gX(g, -4), gY(g, -4), gX(g, 4), gY(g, 4)); noStroke(); fill(...PLUM, 130);
  let done = (r, o) => { if (seen) return true; let f = way15 === 0 ? set15.foldC[r * 12 + o] : way15 === 1 ? set15.foldR[r] : way15 === 2 ? set15.foldO[o] : set15.foldO[o] * FOLD + set15.foldR[r]; return f <= k; }; for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (done(r, o)) ellipse(gX(g, set15.y[r][o]), gY(g, R.P[r][o]), 8, 8);
  let ty = y + s + 66; note(seen ? '決定係数 R² = ' + fmtN(R.r2, 2) : '予測しているところ…', x, ty, seen ? (R.r2 > 0.1 ? MOSS : BADC) : DIMC, 22); para(tell15(), x, ty + 30, s + 10, INK, 14);
}
function tell15() {
  if (wld15 === 2) return '評価がすべてでたらめなら、どの分け方でも当たらない。R² が 0 より小さいのは、「全体の平均を答える」より悪いということ'; if (wld15 === 1) return way15 < 2 ? 'カップの評判は、形・色・素材と無関係に決めてある。それでも当たって見えるのは、同じカップの評価を、ほかの件から覚えたから' : '知らないカップになったとたん、当たらない。特徴から印象を予測する力は、はじめからなかった';
  return ['いちばんよく見える分け方。人のくせと、カップの評判を覚えた分も入っている', 'カップは学習で見ているので、まだ高い。「知らない人」への予測としては正直な数字', '下がったけれど 0 より上。形・色・素材から、知らないカップの印象をある程度は予測できている', 'いちばんきびしい分け方。新しい商品を、新しいお客さんに出すときの予測は、この数字で考える'][way15];
}
function drawBars15(x, y, w, seen) {
  let zx = x + 90, U = (w - 130) / 0.8; note('分け方ごとの R²', x, y - 10, INK, 16); WAYS.forEach(([n, s], i) => { let yy = y + 14 + i * 76, v = res15[i].r2, on = i === way15; if (on) { noStroke(); fill(...OCHRE, 40); rect(x - 10, yy - 6, w + 20, 68, 5); } note(i + 1 + '　' + n, x, yy + 14, on ? INK : DIMC, 15); note(s, x, yy + 56, DIMC, 12); let sh = on && !seen ? 0 : 1; noStroke(); fill(...(v > 0 ? (i === 0 ? OCHRE : MOSS) : BADC)); rect(Math.min(zx, zx + clampv(v, -0.3, 0.8) * U), yy + 22, Math.abs(clampv(v, -0.3, 0.8) * U) * sh, 18, 2); stroke(...DIMC); strokeWeight(1.4); line(zx, yy + 19, zx, yy + 43); note(on && !seen ? '？' : fmtN(v, 2), x + w, yy + 16, on ? INK : DIMC, 17, RIGHT); });
  note('たての線 = 0', x, y + 326, DIMC, 12); para('「どんな場面の予測か」を先に決めて、その場面と同じように分ける。件ごとの分け方が正しいのは、同じ人・同じカップの空らんを埋めるときだけ', x, y + 358, w, DIMC, 13);
}
function keyPressed() {
  if ('1234'.includes(key) && key.length === 1) { way15 = +key - 1; autoOn = false; clock15 = 0; }
  if (key === 'w' || key === 'W') { wld15 = (wld15 + 1) % 3; begin15(); }
  if (key === ' ') { seed15++; begin15(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock15 = 0; }
  if (key === 'r' || key === 'R') restart15();
  if (key === 's' || key === 'S') saveCanvas('honest_validation', 'png');
  return false;
}

// やってみよう
// 1. W で「特徴は無関係の世界」にして、1 と 3 をくらべよう。1 の数字だけを見せられたら、信じてしまいそう？
// 2. 「すべてでたらめの世界」で R² がマイナスになるのはなぜ？（全体の平均を答えると 0）
// 3. 感性の予測の記事や発表を読むとき、「どう分けて確かめたか」をさがしてみよう
// 4. ★ KNN を 1 にすると、4 つの R² はどう変わる？ 30 にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let S = makeSet(WORLDS[0][1], 1), each = true, clean = true; for (let w = 0; w < 4; w++) for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) { let n = 0; for (let k = 0; k < foldsOf(w); k++) if (roleOf(S, w, k, r, o) === 2) n++; if (n !== 1) each = false; } check('どの分け方でも、240 件がちょうど 1 回ずつテストになる', each);
  for (let k = 0; k < 36; k++) { let tR = {}, tO = {}; for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (roleOf(S, 3, k, r, o) === 2) { tR[r] = 1; tO[o] = 1; } for (let r = 0; r < NR15; r++) for (let o = 0; o < 12; o++) if (roleOf(S, 3, k, r, o) === 1 && (tR[r] || tO[o])) clean = false; if (!Object.keys(tR).length) clean = false; } check('「両方」では、テストの人もカップも学習に 1 件も入らない', clean);
  let av = WORLDS.map((w, i) => { let m = [0, 0, 0, 0]; for (let t = 0; t < 6; t++) { let D = makeSet(w[1], 400 + t + 50 * i); for (let j = 0; j < 4; j++) m[j] += crossVal(D, j).r2 / 6; } return m; }), s = (a) => a.map((v) => fmtN(v, 2)).join('、');
  check('特徴が効く世界：件ごと > 人ごと > カップごと > 両方 > 0（' + s(av[0]) + '。6 組の平均）', av[0][0] > av[0][1] && av[0][1] > av[0][2] && av[0][2] > av[0][3] && av[0][3] > 0.05);
  check('特徴は無関係の世界：件ごとなら当たって見えるのに（' + fmtN(av[1][0], 2) + '）、カップごとに分けると 0 以下（' + fmtN(av[1][2], 2) + '）', av[1][0] > 0.3 && av[1][2] < 0.02 && av[1][3] < 0.02);
  check('すべてでたらめの世界：どの分け方でも 0 以下（' + s(av[2]) + '）', av[2].every((v) => v < 0.02 && v > -0.6));
  let D = makeSet(WORLDS[0][1], 9), a = [].concat(...D.y), m = meanOf(a); check('全体の平均を答えると R² = 0、正解を答えると 1（ものさしの確認）', near(1 - a.reduce((q, v) => q + (v - m) ** 2, 0) / (varOf(a) * a.length), 0, 1e-9) && varOf(a) > 0.5);
  reportSelfTest();
}

// ==================================================
// ここから下は「感性データの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（植物標本：生成りの台紙、深い苔の緑、黄土、梅紫）
const PAPER = [246, 240, 224], SHEET = [253, 250, 241], RULE = [208, 198, 172];   // 台紙・標本カード・けい線
const INK = [40, 48, 38], DIMC = [104, 106, 88];                                  // 文字・うすい文字
const MOSS = [58, 94, 62], OCHRE = [190, 128, 34], PLUM = [128, 54, 94], SLATE = [70, 108, 128], BADC = [196, 50, 40];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // 台紙と、左上の見出し・操作の説明
  background(...PAPER); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function sheetBox(x, y, w, h) {         // 標本カード（うすい影と、紙の色の四角）
  noStroke(); fill(120, 104, 70, 26); rect(x + 3, y + 4, w, h, 5); stroke(...RULE); strokeWeight(1); fill(...SHEET); rect(x, y, w, h, 5);
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c, i) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45));
}
function noteApart(used, s, x, y, col, sz, al) {   // 前に書いた名札（used）と重ならない高さまで、少しずつ下へずらして書く
  textSize(sz); let w = textWidth(s), x0 = al === RIGHT ? x - w : x, t = 0; while (t++ < 12 && used.some((q) => x0 < q[0] + q[2] + 4 && q[0] < x0 + w + 4 && Math.abs(y - q[1]) < sz + 1)) y += 4; used.push([x0, y, w]); note(s, x, y, col, sz, al);
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function signCol(t) {                   // −1〜+1 → 苔の緑（−）・紙の色（0）・梅紫（+）
  t = clampv(t, -1, 1); return t < 0 ? mixCol(SHEET, [44, 92, 66], -t) : mixCol(SHEET, [134, 44, 92], t);
}
function cellText(t) { return Math.abs(t) > 0.55 ? SHEET : INK; }                // こい升目の上は白い文字
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function arrowTo(x1, y1, x2, y2, hs) {   // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 1)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L, c = drawingContext; hs = Math.min(hs || 9, L);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  c.save(); c.setLineDash([]); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); c.closePath(); c.fill(); c.restore();
}
function heatGrid(x, y, cw, ch, nr, nc, colAt) {   // 色の表：colAt(行, 列) が [r, g, b] を返す（速く描くために drawingContext を直接使う）
  let c = drawingContext; c.save(); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { let q = colAt(i, j); if (!q) continue; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.fillRect(x + j * cw, y + i * ch, cw - 1, ch - 1); } c.restore();
}
function quadCell(ax, ay, bx, by, dx, dy, ex, ey, q) { let c = drawingContext; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(dx, dy); c.lineTo(ex, ey); c.closePath(); c.fill(); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function corrMatrix(rows) {            // rows[i][j]（i = 評価 1 件、j = ことば）→ ことばどうしの相関の表
  let n = rows.length, p = rows[0].length, m = new Array(p).fill(0), s = new Array(p).fill(0), R = [];
  for (let r of rows) for (let j = 0; j < p; j++) m[j] += r[j] / n;
  for (let r of rows) for (let j = 0; j < p; j++) s[j] += (r[j] - m[j]) * (r[j] - m[j]);
  for (let a = 0; a < p; a++) { R.push(new Array(p).fill(0)); for (let b = 0; b <= a; b++) { let c = 0; for (let i = 0; i < n; i++) c += (rows[i][a] - m[a]) * (rows[i][b] - m[b]); R[a][b] = R[b][a] = a === b ? 1 : c / Math.sqrt(s[a] * s[b]); } }
  return R;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 合成の評価データ：12 個のカップ × 10 組のことば × 30 人（この教材で決めた模型。人についての事実ではない）
const FORMN = ['丸い', 'まっすぐ', '角ばった'], COLN = ['淡い', '深い'], MATN = ['土もの', 'ガラス'];
const WORDS = ['あたたかい', 'やわらかい', '親しみやすい', '素朴な', '落ち着いた', 'はなやかな', '個性的な', '動きのある', '軽やかな', '新しい'];
const ANTIS = ['つめたい', 'かたい', 'よそよそしい', '手のこんだ', '落ち着かない', '地味な', 'ふつうの', '静かな', '重々しい', '古風な'];
const LOADT = [[0.85, 0.05], [0.78, -0.05], [0.72, 0.15], [0.66, -0.2], [0.58, -0.45], [0.1, 0.84], [-0.1, 0.74], [0.05, 0.78], [0.35, 0.55], [-0.3, 0.62]];   // ★ 植えた答え：軸 1「温かみ」と軸 2「はなやかさ」への負荷量
function cupOf(o) { return { form: Math.floor(o / 4), colr: Math.floor(o / 2) % 2, mat: o % 2 }; }   // カップの番号 0〜11 → 形・色・素材
function cupName(o) { let c = cupOf(o); return ['丸', '直', '角'][c.form] + '・' + ['淡', '深'][c.colr] + '・' + ['土', '硝'][c.mat]; }
function cupTruth() {                  // 植えた答え：12 個のカップの [温かみ, はなやかさ]。それぞれ平均 0・分散 1、たがいに無相関
  let f = [], s1 = Math.sqrt(2 / 3 + 0.64), s2 = Math.sqrt(0.5 + 1);
  for (let o = 0; o < 12; o++) { let c = cupOf(o); f.push([([1, 0, -1][c.form] + 0.8 * [1, -1][c.mat]) / s1, ([0.5, -1, 0.5][c.form] + [-1, 1][c.colr]) / s2]); }
  return f;
}
function makePanel(seed, nR) {         // x[人][カップ][ことば]：平均 0・分散 1 の連続の目もり
  rngPush(seed); let F = cupTruth(), x = [], h = Math.SQRT1_2;
  for (let r = 0; r < nR; r++) {
    let one = [];
    for (let o = 0; o < 12; o++) {     // 共通の軸 = カップの印象（半分）+ その人がそのカップに感じたずれ（半分）
      let f = [h * F[o][0] + h * randn(), h * F[o][1] + h * randn()];
      one.push(LOADT.map((l) => l[0] * f[0] + l[1] * f[1] + Math.sqrt(1 - l[0] * l[0] - l[1] * l[1]) * randn()));   // 共通の分 + そのことばだけの分
    }
    x.push(one);
  }
  rngPop(); return x;
}
function panelRows(x) { let rows = []; for (let r of x) for (let o of r) rows.push(o); return rows; }   // 人 × カップの 1 件ずつを縦に積む
// ---- カップの絵（形 0 丸い・1 まっすぐ・2 角ばった、色 0 淡い・1 深い、素材 0 土もの・1 ガラス）。s は高さ [px]
const CUPC = [[219, 178, 104], [122, 52, 90]];
function drawCup(o, x, y, s, al) { let c = cupOf(o); drawCupF(c.form, c.colr, c.mat, x, y, s, al); }
function drawCupF(form, colr, mat, x, y, s, al) {
  let c = drawingContext, b = CUPC[colr], tw = [0.44, 0.33, 0.45][form], bw = [0.2, 0.31, 0.27][form], top = -0.36, bot = 0.42, rh = form === 2 ? 0.07 : 0.085, css = (q, a) => 'rgba(' + q.map((v) => Math.round(clampv(v, 0, 255))).join(',') + ',' + a + ')';
  let lite = mixCol(b, [255, 250, 235], 0.42), dark = mixCol(b, [30, 22, 26], 0.38);
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = al === undefined ? 1 : al; c.setLineDash([]); c.lineJoin = 'round';
  c.fillStyle = 'rgba(80,66,40,0.16)'; c.beginPath(); c.ellipse(0.04, bot + 0.02, bw + 0.14, 0.05, 0, 0, 7); c.fill();
  if (form < 2) { c.lineWidth = form === 0 ? 0.075 : 0.045; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.35) : mixCol(b, dark, 0.35), mat ? 0.75 : 1); c.beginPath(); if (form === 0) c.ellipse(0.42, -0.08, 0.15, 0.17, 0.2, -1.9, 2.2); else { c.moveTo(tw - 0.01, -0.22); c.lineTo(tw + 0.17, -0.18); c.lineTo(tw + 0.13, 0.18); c.lineTo(tw - 0.02, 0.2); } c.stroke(); }
  let body = () => { c.beginPath(); c.moveTo(-tw, top); if (form === 0) { c.bezierCurveTo(-tw - 0.02, 0.12, -bw - 0.13, bot - 0.02, -bw, bot); c.lineTo(bw, bot); c.bezierCurveTo(bw + 0.13, bot - 0.02, tw + 0.02, 0.12, tw, top); } else { c.lineTo(-bw, bot); if (form === 1) c.quadraticCurveTo(0, bot + 0.05, bw, bot); else { c.lineTo(-bw * 0.45, bot + 0.035); c.lineTo(bw * 0.45, bot + 0.035); c.lineTo(bw, bot); } c.lineTo(tw, top); } c.closePath(); };
  let g = c.createLinearGradient(-tw, 0, tw, 0);
  if (mat === 0) { g.addColorStop(0, css(mixCol(b, dark, 0.35), 1)); g.addColorStop(0.3, css(lite, 1)); g.addColorStop(0.62, css(b, 1)); g.addColorStop(1, css(dark, 1)); }
  else { g.addColorStop(0, css(b, 0.75)); g.addColorStop(0.16, css(b, 0.36)); g.addColorStop(0.75, css(b, 0.42)); g.addColorStop(1, css(b, 0.85)); }
  body(); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  if (form === 2) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top); c.lineTo(-bw * 0.45, 0.5); c.lineTo(-bw, 0.5); c.fill(); c.fillStyle = 'rgba(30,15,25,0.2)'; c.beginPath(); c.moveTo(tw, top); c.lineTo(tw * 0.45, top); c.lineTo(bw * 0.45, 0.5); c.lineTo(bw, 0.5); c.fill(); }
  if (mat === 0) { c.fillStyle = css(dark, 0.5); for (let i = 0; i < 26; i++) { let u = (i * 0.618034) % 1, v = (i * 0.754877) % 1; c.fillRect(-0.44 + 0.88 * u, top + 0.06 + 0.7 * v, 0.014, 0.012); } c.fillStyle = css(mixCol(lite, [255, 255, 255], 0.3), 0.55); c.fillRect(-0.5, top, 1, 0.11); }
  else { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(-tw * 0.72, top + 0.1); c.lineTo(-tw * 0.55, top + 0.1); c.lineTo(-bw * 0.62, bot - 0.1); c.lineTo(-bw * 0.8, bot - 0.1); c.fill(); }
  c.restore();
  c.beginPath(); if (form === 2) { c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top - rh); c.lineTo(tw * 0.45, top - rh); c.lineTo(tw, top); c.lineTo(tw * 0.45, top + rh); c.lineTo(-tw * 0.45, top + rh); c.closePath(); } else c.ellipse(0, top, tw, rh, 0, 0, 7);
  c.fillStyle = mat ? css(mixCol(b, [255, 255, 255], 0.6), 0.55) : css(mixCol(b, [20, 14, 16], 0.55), 1); c.fill(); c.lineWidth = 0.022; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.25) : lite, 1); c.stroke();
  c.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // カード・題（左上）・横軸の名前（右下）・目もり
  sheetBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
