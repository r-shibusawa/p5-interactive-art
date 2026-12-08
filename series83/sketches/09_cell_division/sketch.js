// ============================================
// 09 細胞分裂で区切る ─ 1 つの大きな細胞（多角形）を、くり返し 2 つに分ける。分けるのは、いま いちばん大きな細胞。
// 分け方の規則：1 いちばん長い向きに垂直な線で、重心を通して分ける（細長い細胞を短く切る）/ 2 縦と横を交互に / 3 ランダムな向き。
// 規則を変えるだけで、模様ががらりと変わる。面積は分けても変わらない（点の集まりから区切るボロノイ図はシリーズ 22 へ）
// 1 2 3 分け方の規則 / A 選び方（大きい順 ⇔ ランダム）/ C 入れ物（長方形 ⇔ 円）/ ↑↓ 線のずれ / N 新しい種 / R 最初から / S 保存
// ============================================

const CAP9 = 700;                         // ★ 細胞の数の上限
const JITS = [0, 0.1, 0.25];              // ★ 分ける線を重心からずらす大きさ（細胞の大きさに対する割合）の候補
let rule9 = 0, pickRand9 = false, circ9 = false, jitI = 1, seed9 = 1, cl9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart9(); }
function polyArea(P) { let a = 0; for (let i = 0; i < P.length; i++) { let j = (i + 1) % P.length; a += P[i][0] * P[j][1] - P[j][0] * P[i][1]; } return a / 2; }   // 符号つき（反時計回りで正）
function polyCentroid(P) { let a = polyArea(P), cx = 0, cy = 0; for (let i = 0; i < P.length; i++) { let j = (i + 1) % P.length, c = P[i][0] * P[j][1] - P[j][0] * P[i][1]; cx += (P[i][0] + P[j][0]) * c; cy += (P[i][1] + P[j][1]) * c; } return [cx / (6 * a), cy / (6 * a)]; }
function longAxis(P) {                    // いちばん長い向き：面の 2 次モーメント（重心のまわり）の主軸
  let [gx, gy] = polyCentroid(P), xx = 0, yy = 0, xy = 0;
  for (let i = 0; i < P.length; i++) {
    let j = (i + 1) % P.length, x0 = P[i][0] - gx, y0 = P[i][1] - gy, x1 = P[j][0] - gx, y1 = P[j][1] - gy, c = x0 * y1 - x1 * y0;
    xx += c * (x0 * x0 + x0 * x1 + x1 * x1); yy += c * (y0 * y0 + y0 * y1 + y1 * y1); xy += c * (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0);
  }
  let sg = Math.sign(polyArea(P)) || 1;    // 回る向きが逆なら符号を直す
  return 0.5 * Math.atan2(sg * 2 * (xy / 24), sg * (xx / 12 - yy / 12));   // x 方向の広がり xx、y 方向 yy、ななめ xy から主軸の角度
}
function cutPoly(P, px, py, nx, ny) {     // 点 (px, py) を通り、向き n に垂直な線で、凸多角形 P を 2 つに分ける
  let A = [], B = [], s = P.map((v) => (v[0] - px) * nx + (v[1] - py) * ny);
  for (let i = 0; i < P.length; i++) {
    let j = (i + 1) % P.length; (s[i] <= 0 ? A : B).push(P[i]);
    if ((s[i] < 0 && s[j] > 0) || (s[i] > 0 && s[j] < 0)) { let t = s[i] / (s[i] - s[j]), q = [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t]; A.push(q); B.push(q); }
  }
  return A.length >= 3 && B.length >= 3 ? [A, B] : null;
}
function makeCells(P0, sd, rule, pickRand, jit) { return { L: [{ P: P0, gen: 0, hue: 0.5 }], r: makeRng(sd), rule, pickRand, jit, splits: 0, log: [] }; }
function divide(st) {                     // 細胞を 1 つ選んで 2 つに分ける → 分けられたら true
  let k = 0, areas = st.L.map((c) => Math.abs(polyArea(c.P)));
  if (st.pickRand) { let u = rndOf(st.r) * areas.reduce((s, a) => s + a, 0); while (k < areas.length - 1 && u >= areas[k]) { u -= areas[k]; k++; } }   // 面積に比例した確率
  else for (let i = 1; i < areas.length; i++) if (areas[i] > areas[k]) k = i;                                       // いちばん大きい細胞
  let c = st.L[k], [gx, gy] = polyCentroid(c.P), a;
  if (st.rule === 0) a = longAxis(c.P); else if (st.rule === 1) a = c.gen % 2 ? Math.PI / 2 : 0; else a = rndOf(st.r) * Math.PI;
  let off = (rndOf(st.r) * 2 - 1) * st.jit * Math.sqrt(areas[k]), nx = Math.cos(a), ny = Math.sin(a);   // 長い向き a に垂直な線 = 向き a を法線にした線
  let parts = cutPoly(c.P, gx + nx * off, gy + ny * off, nx, ny); if (!parts) return false;
  let dh = (rndOf(st.r) - 0.5) * 0.3;
  st.L.splice(k, 1, { P: parts[0], gen: c.gen + 1, hue: clampv(c.hue + dh, 0, 1) }, { P: parts[1], gen: c.gen + 1, hue: clampv(c.hue - dh, 0, 1) });
  st.splits++; st.log.push([areas[k], Math.abs(polyArea(parts[0])), Math.abs(polyArea(parts[1]))]); return true;
}
function container9(circle9) {
  let x0 = 40, y0 = 100, w = width - 420, h = height - 140;
  if (!circle9) return [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
  let r = Math.min(w, h) / 2, P = []; for (let i = 0; i < 72; i++) { let t = (2 * Math.PI * i) / 72; P.push([x0 + w / 2 + r * Math.cos(t), y0 + h / 2 + r * Math.sin(t)]); } return P;
}
function restart9() { cl9 = makeCells(container9(circ9), seed9, rule9, pickRand9, JITS[jitI]); }
function cellCol(c) { let base = c.hue < 0.5 ? mixCol(LEAF, OCHRE, c.hue * 2) : mixCol(OCHRE, CORAL, c.hue * 2 - 1); return mixCol(base, PANEL, 0.35 + 0.04 * Math.min(8, c.gen)); }

function draw() {
  paperBoard();
  hudTitle('細胞分裂で区切る：いちばん大きな細胞を、規則で決めた向きの線で 2 つに分ける', '1 2 3 分け方の規則　A 選び方（大きい順 ⇔ ランダム）　C 入れ物（長方形 ⇔ 円）　↑↓ 線のずれ　N 新しい種　R 最初から　S 保存');
  if (frameCount % 2 === 0 && cl9.L.length < CAP9) divide(cl9);
  stroke(...BG); strokeWeight(3); strokeJoin(ROUND);
  for (let c of cl9.L) { fill(...cellCol(c)); beginShape(); for (let v of c.P) vertex(v[0], v[1]); endShape(CLOSE); }
  let tot = 0; for (let c of cl9.L) tot += Math.abs(polyArea(c.P));
  let rx = width - 360; panelBox(rx, 100, 330, 320);
  [['細胞 ' + cl9.L.length + ' / ' + CAP9 + (cl9.L.length >= CAP9 ? '（上限）' : ''), INK, 16],
   ['規則：' + ['いちばん長い向きに垂直', '縦と横を交互に', 'ランダムな向き'][rule9], CORAL, 15],
   ['選び方：' + (pickRand9 ? 'ランダム（面積に比例）' : 'いちばん大きい細胞'), CORAL, 15],
   ['入れ物：' + (circ9 ? '円' : '長方形') + '　線のずれ ' + JITS[jitI] + '　種 ' + seed9, DIMC, 14],
   ['細胞の面積の合計 ' + fmtN(tot, 1), LEAF, 15], ['はじめの面積　　 ' + fmtN(Math.abs(polyArea(container9(circ9))), 1), LEAF, 15],
   ['分けても面積は変わらない（合計 = はじめ）', DIMC, 13], ['色 = 親から少しずつずれて受けつぐ', DIMC, 13]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 134 + i * 36, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { rule9 = +key - 1; restart9(); }
  if (key === 'a' || key === 'A') { pickRand9 = !pickRand9; restart9(); }
  if (key === 'c' || key === 'C') { circ9 = !circ9; restart9(); }
  if (key === UP_ARROW) { jitI = Math.min(JITS.length - 1, jitI + 1); restart9(); }
  if (key === DOWN_ARROW) { jitI = Math.max(0, jitI - 1); restart9(); }
  if (key === 'n' || key === 'N') { seed9++; restart9(); }
  if (key === 'r' || key === 'R') restart9();
  if (key === 's' || key === 'S') saveCanvas('cell_division', 'png');
  return false;
}

// やってみよう
// 1. 規則 1 と 2 をくらべよう。1 は細長い細胞ができにくい。なぜ？
// 2. A でランダムな選び方にすると、大きな細胞と小さな細胞がまざる
// 3. 線のずれを 0 にすると、規則 2 は完全な方眼になる（長方形の入れ物で）
// 4. 細胞の色を「分けた回数」で決めると、どこがよく分かれたかが見える（cellCol）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let rectP = [[0, 0], [500, 0], [500, 300], [0, 300]], A0 = Math.abs(polyArea(rectP)), ok = true, okEach = true, okConv = true;
  for (let rule of [0, 1, 2]) for (let pr of [false, true]) {
    let st = makeCells(rectP, 3, rule, pr, 0.2); for (let k = 0; k < 300; k++) divide(st);
    let tot = 0; for (let c of st.L) tot += Math.abs(polyArea(c.P));
    if (!near(tot / A0, 1, 1e-9) || st.L.length !== 301) ok = false;
    for (let [p, a, b] of st.log) if (!near((a + b) / p, 1, 1e-9)) okEach = false;
    for (let c of st.L) { let P = c.P, sg = 0; for (let i = 0; i < P.length; i++) { let a = P[i], b = P[(i + 1) % P.length], d = P[(i + 2) % P.length], cr = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]); if (Math.abs(cr) > 1e-7) { if (sg === 0) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) okConv = false; } } }
  }
  check('300 回分けたあとの面積の合計 = はじめの面積（相対 1e-9、3 つの規則 × 2 つの選び方）、細胞は 301 個', ok);
  check('1 回ごとに：分けた 2 つの面積の和 = 親の面積（1e-9）', okEach);
  check('細胞はいつも凸多角形（へこみがない）', okConv);
  let st = makeCells([[0, 0], [400, 0], [400, 100], [0, 100]], 1, 0, false, 0); divide(st);
  let xsA = st.L[0].P.map((v) => v[0]), xsB = st.L[1].P.map((v) => v[0]);
  check('規則 1：横長 400 × 100 の細胞は、縦の線（x = 200）で半分ずつに分かれる', near(Math.abs(polyArea(st.L[0].P)), 20000, 1e-6) && [...xsA, ...xsB].every((x) => near(x, 0, 1e-6) || near(x, 200, 1e-6) || near(x, 400, 1e-6)));
  let sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
  check('重心と面積の式：10 × 10 の正方形 → 面積 100、重心 (5, 5)', near(polyArea(sq), 100) && near(polyCentroid(sq)[0], 5) && near(polyCentroid(sq)[1], 5));
  let hh = (s) => { let h = hashStart(); for (let c of s.L) for (let v of c.P) { h = hashInts(h, q6(v[0])); h = hashInts(h, q6(v[1])); } return h; };
  let a = makeCells(rectP, 5, 2, true, 0.2), b = makeCells(rectP, 5, 2, true, 0.2), c = makeCells(rectP, 6, 2, true, 0.2);
  for (let k = 0; k < 50; k++) { divide(a); divide(b); divide(c); }
  check('同じ種 → 同じ区切り（座標を 1e-6 に丸めたハッシュ）、ちがう種 → ちがう区切り', hh(a) === hh(b) && hh(a) !== hh(c));
  reportSelfTest();
}

// ==================================================
// ここから下は「育てる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本箱：あたたかいクリーム色の台紙に、こげ茶の文字。サンゴ色（明るめ）と葉の緑（暗め）で明るさを変える）
const BG = [244, 238, 224];              // 台紙（クリーム色）
const INK = [62, 44, 32];                // 文字（こげ茶）
const CORAL = [222, 104, 80], LEAF = [58, 122, 68], OCHRE = [196, 146, 58], SLATE = [78, 110, 140], PLUM = [140, 84, 120];
const DIMC = [128, 108, 90], PANEL = [250, 246, 236], LINEC = [204, 190, 168], GRIDC = [235, 227, 210];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function paperBoard() {                 // クリーム色の台紙にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 32) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 32) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hashInts(h, v) { return Math.imul((h ^ (v | 0)) >>> 0, 16777619) >>> 0; }   // 整数を 1 つずつ混ぜるハッシュ（FNV 風）
function hashStart() { return 2166136261; }
function q6(v) { return Math.round(v * 1e6); }   // 小数は 1e-6 に丸めてからハッシュに入れる
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ形が育つ）。r = { s } を 1 つずつ持てば、いくつ育てても混ざらない
function makeRng(s) { return { s: (s >>> 0) || 1 }; }
function rndOf(r) {                    // 0〜1 の一様乱数（mulberry32）
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndIntOf(r, n) { return Math.min(n - 1, Math.floor(rndOf(r) * n)); }
function rndRangeOf(r, a, b) { return a + (b - a) * rndOf(r); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
