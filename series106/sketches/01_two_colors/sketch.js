// ============================================
// 01 2 つの色を並べると ─ 組の印象を「2 色それぞれの印象の平均」で見積もる模型と、2 色の差（明るさ・あざやかさ・色あい）。
// 平均で足りるのか？　合成の評価者に、2 通りの「本当の答え」を植えて確かめる。
//   評価者 1 = 平均だけで決まる　　評価者 2 = 平均に加えて、明るさの差が大きいほど活動的に感じる（この教材で決めた模型）
// スペース 次の組　← → 色あいをずらす　↑↓ 右の色の明るさ　P 評価者　A 自動　R 最初から　S 画像を保存
// （平均でだいたい合うという報告は、あたたかさや重さなどの印象についてのもの。「好き・きらい」は平均では決まらないと報告されている）
// ============================================

const EXTRA1 = 0.035;                    // ★ 評価者 2 に植えた「明るさの差 1 あたりの、活動の増え方」
const PAIRS1 = [[[78, 18, 150], [42, 38, 265]], [[88, 10, 85], [38, 45, 45]], [[70, 48, 65], [70, 40, 245]], [[30, 30, 275], [86, 14, 95]], [[62, 30, 160], [66, 34, 120]], [[52, 55, 32], [82, 20, 20]]];   // ★ [L*, C*, h] の組
let pi1 = 0, colA1 = [70, 0, 0], colB1 = [70, 0, 0], goA1, goB1, dh1 = 0, dl1 = 0, panel1 = 1, auto1 = true, tm1 = 0, data1 = [[], []];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  data1 = [makePanel1(0), makePanel1(EXTRA1)]; resetAll1();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll1() { pi1 = 0; dh1 = 0; dl1 = 0; panel1 = 1; auto1 = true; tm1 = 0; aim1(); colA1 = goA1.slice(); colB1 = goB1.slice(); }
function aim1() { let p = PAIRS1[pi1]; goA1 = safeLch(...p[0]); goB1 = safeLch(clampv(p[1][0] + dl1, 12, 94), p[1][1], p[1][2] + dh1); }
function pairMean1(p, q) { let a = ouAll(p), b = ouAll(q); return a.map((v, i) => (v + b[i]) / 2); }     // 組の印象 = 2 色の平均
function diff1(p, q) {                   // 色の差を 3 つに分ける：ΔE² = ΔL² + ΔC² + ΔH²
  let dL = q[0] - p[0], dC = chromaOf(q) - chromaOf(p), dE = deltaE(p, q); return { dL, dC, dH: Math.sqrt(Math.max(0, (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 - dC * dC)), dE };
}
function makePanel1(extra) {             // 合成の評価者 20 人の平均（80 組）：活動 = 平均の見積もり + extra × |ΔL| + ばらつき
  rngPush(101); let o = [];
  for (let k = 0; k < 80; k++) {
    let p = safeLch(rndRange(20, 90), rndRange(5, 60), rnd() * 360), q = safeLch(rndRange(20, 90), rndRange(5, 60), rnd() * 360), m = pairMean1(p, q)[0], s = 0;
    for (let j = 0; j < 20; j++) s += m + extra * Math.abs(q[0] - p[0]) + 0.8 * randn();
    o.push({ p, q, est: m, got: s / 20, dl: Math.abs(q[0] - p[0]) });
  }
  rngPop(); return o;
}
function residFit1(d) { return lsFit(d.map((e) => [1, e.dl]), d.map((e) => e.got - e.est)); }   // ずれ = 切片 + かたむき × |ΔL|

function draw() {
  glazeBg();
  let dt = Math.min(0.05, deltaTime / 1000);
  if (auto1) { tm1 += dt; if (tm1 > 5) { tm1 = 0; pi1 = (pi1 + 1) % PAIRS1.length; dh1 = 0; dl1 = 0; aim1(); } }
  for (let i = 0; i < 3; i++) { colA1[i] += (goA1[i] - colA1[i]) * Math.min(1, dt * 4); colB1[i] += (goB1[i] - colB1[i]) * Math.min(1, dt * 4); }
  hudTitle('2 つの色を並べると：組の印象は「平均」で見積もれるか', 'スペース 次の組　← → 右の色の色あい　↑↓ 右の色の明るさ　P 評価者 ' + (panel1 + 1) + '（' + ['平均だけ', '平均 + 明るさの差'][panel1] + '）　A 自動' + (auto1 ? '（動いています）' : '') + '　R 最初から　S 保存');
  let w = width * 0.44, h = height - 380, x = 40, y = 96;
  noStroke(); fill(...labCol(colA1)); rect(x, y, w / 2, h); fill(...labCol(colB1)); rect(x + w / 2, y, w / 2, h);
  fill(...labCol(colB1)); circle(x + w / 4, y + h / 2, h * 0.3); fill(...labCol(colA1)); circle(x + (3 * w) / 4, y + h / 2, h * 0.3);   // たがいの色を入れ子に
  let va = ouAll(colA1), vb = ouAll(colB1), vm = pairMean1(colA1, colB1), y2 = y + h + 50;
  for (let k = 0; k < 3; k++) {          // ○ 左の色、□ 右の色、◆ 平均
    let yy = y2 + k * 62, P = (v) => x + 10 + (w - 20) * clampv(0.5 + v / 6, 0, 1);
    noStroke(); fill(...LINEC); rect(x + 10, yy - 2, w - 20, 4, 2); fill(...DIMC); rect(x + w / 2 - 1, yy - 8, 2, 16);
    note(OUWORDS[k][0], x + 10, yy - 14, DIMC, 14); noteR(OUWORDS[k][1], x + w - 10, yy - 14, DIMC, 14);
    stroke(...INK); strokeWeight(1.5); fill(...labCol(colA1)); circle(P(va[k]), yy, 18); fill(...labCol(colB1)); rect(P(vb[k]) - 8, yy - 8, 16, 16);
    fill(...IRON); noStroke(); let m = P(vm[k]); quad(m, yy - 13, m + 9, yy, m, yy + 13, m - 9, yy);
  }
  note('○ 左の色　□ 右の色　◆ 組の印象の見積もり（平均）', x + 10, y2 + 170, INK, 14);
  // ---- 右上：色の差を 3 つに分ける
  let x0 = x + w + 60, w0 = width - x0 - 50, d = diff1(colA1, colB1), it = [['明るさの差 |ΔL|', Math.abs(d.dL), INK], ['あざやかさの差 |ΔC|', Math.abs(d.dC), IRON], ['色あいの差 ΔH', d.dH, COBALT], ['全体の差 ΔE', d.dE, CELADON]];
  it.forEach((q, k) => { let yy = 116 + k * 36; note(q[0], x0, yy, INK, 14); noStroke(); fill(...LINEC); rect(x0 + 170, yy - 12, w0 - 230, 14, 7); fill(...q[2]); rect(x0 + 170, yy - 12, Math.max(3, (w0 - 230) * clampv(q[1] / 130, 0, 1)), 14, 7); noteR(fmtN(q[1], 0), x0 + w0, yy, INK, 14); });
  note('ΔE² = ΔL² + ΔC² + ΔH²（色あいの差 ΔH は、角度ではなく色の平面の上の長さ）', x0, 262);
  // ---- 右下：平均の見積もりからのずれと、明るさの差
  let D = data1[panel1], f = residFit1(D), g = { x: x0 + 40, y: 320, w: w0 - 50, h: height - 320 - 150, x0: 0, x1: 75, y0: -1.2, y1: 3 };
  plotAxes(g, '2 色の明るさの差 |ΔL|', '評価（活動）− 平均の見積もり', [0, 20, 40, 60], [-1, 0, 1, 2, 3]);
  stroke(...DIMC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  for (let e of D) { let cx = gX(g, e.dl), cy = gY(g, e.got - e.est); noStroke(); fill(...labCol(e.p)); arc(cx, cy, 13, 13, HALF_PI, PI + HALF_PI); fill(...labCol(e.q)); arc(cx, cy, 13, 13, -HALF_PI, HALF_PI); noFill(); stroke(...DIMC); strokeWeight(0.7); circle(cx, cy, 13); }
  stroke(...IRON); strokeWeight(3); line(gX(g, 0), gY(g, f[0]), gX(g, 75), gY(g, f[0] + 75 * f[1]));
  note('合成の評価データ：評価者 20 人の平均、80 組', x0, height - 92, INK, 14);
  note('線のかたむき ' + fmtN(f[1], 3) + '（植えた値 ' + fmtN(panel1 ? EXTRA1 : 0, 3) + '）→ ' + (panel1 ? '平均だけでは足りない' : '平均で足りている'), x0, height - 70, IRON, 15);
  drawSelfTest();
}
function mousePressed() { step1(); auto1 = false; }
function step1() { pi1 = (pi1 + 1) % PAIRS1.length; dh1 = 0; dl1 = 0; tm1 = 0; aim1(); }
function keyPressed() {
  if (key === ' ') { step1(); auto1 = false; }
  if (key === LEFT_ARROW) { dh1 -= 15; auto1 = false; }
  if (key === RIGHT_ARROW) { dh1 += 15; auto1 = false; }
  if (key === UP_ARROW) { dl1 = Math.min(60, dl1 + 5); auto1 = false; }
  if (key === DOWN_ARROW) { dl1 = Math.max(-60, dl1 - 5); auto1 = false; }
  if (key === 'p' || key === 'P') panel1 = 1 - panel1;
  if (key === 'a' || key === 'A') auto1 = !auto1;
  if (key === 'r' || key === 'R') resetAll1();
  if (key === 's' || key === 'S') saveCanvas('two_colors', 'png');
  aim1(); return false;
}

// やってみよう
// 1. ← → で色あいだけを変えよう。ΔL と ΔC は変わらないのに、印象のどれが動く？
// 2. P で評価者を切りかえよう。点のならびの、どこがちがう？　「平均で足りる」とはどういうこと？
// 3. 平均の見積もりは、左右を入れかえても同じ。本物の組でも、いつも同じだろうか
// 4. ★ PAIRS1 に自分の組を足そう（[明るさ, あざやかさ, 色あいの角度]）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(111);
  let sym = true, split = true, big = 0;
  for (let k = 0; k < 200; k++) {
    let p = safeLch(rndRange(15, 92), rnd() * 60, rnd() * 360), q = safeLch(rndRange(15, 92), rnd() * 60, rnd() * 360), a = pairMean1(p, q), b = pairMean1(q, p), d = diff1(p, q);
    if (!a.every((v, i) => near(v, b[i], 1e-12))) sym = false; if (!near(d.dL ** 2 + d.dC ** 2 + d.dH ** 2, d.dE ** 2, 1e-8)) split = false; if (d.dH > 10) big++;
  }
  check('組の見積もりは、左右を入れかえても同じ', sym);
  check('ΔE² = ΔL² + ΔC² + ΔH² が 200 組で成り立つ', split && big > 100);
  let p = [60, 20, 30], s = pairMean1(p, p), o = ouAll(p); check('同じ色どうしの組は、1 色のときと同じ印象', s.every((v, i) => near(v, o[i], 1e-12)) && diff1(p, p).dE === 0);
  let r1 = diff1(lchLab(60, 40, 10), lchLab(60, 40, 70)); check('同じあざやかさで色あいが 60° ちがう → ΔH = 2·40·sin 30° = 40', near(r1.dH, 40, 1e-6) && near(r1.dC, 0, 1e-9));
  let f0 = residFit1(makePanel1(0)), f1 = residFit1(makePanel1(EXTRA1));
  check('評価者 1：ずれのかたむきはほぼ 0（平均で足りる）', Math.abs(f0[1]) < 0.006);
  check('評価者 2：植えたかたむき ' + EXTRA1 + ' を回帰で取りもどす', Math.abs(f1[1] - EXTRA1) < 0.006 && EXTRA1 > 0.02);
  check('用意した組はすべて画面で出せる色になる', PAIRS1.every((q) => inGamut(safeLch(...q[0])) && inGamut(safeLch(...q[1]))));
  rngPop(); reportSelfTest();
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
// ---- 1 色の印象の 3 つの式（オウ、ルオら 2004。実験室で色の紙を見た英国と中国の参加者の評価から作られた式）
function ouActivity(q) { return -2.1 + 0.06 * Math.sqrt((q[0] - 50) ** 2 + (q[1] - 3) ** 2 + ((q[2] - 17) / 1.4) ** 2); }   // ＋ 活動的　− おとなしい
function ouWeight(q) {                   // ＋ 重い　− 軽い。無彩色（C* ≒ 0）は色あい h が決まらないので、cos の項を 0 とした（この教材の決めごと）
  let c = chromaOf(q), hue = c < 1e-3 ? 0 : 0.45 * Math.cos(((hueDeg(q) - 100) * Math.PI) / 180);
  return -1.8 + 0.04 * (100 - q[0]) + hue;
}
function ouHeat(q) { return -0.5 + 0.02 * Math.pow(chromaOf(q), 1.07) * Math.cos(((hueDeg(q) - 50) * Math.PI) / 180); }   // ＋ あたたかい　− つめたい
function ouAll(q) { return [ouActivity(q), ouWeight(q), ouHeat(q)]; }
const OUWORDS = [['おとなしい', '活動的', IRON], ['軽い', '重い', INK], ['つめたい', 'あたたかい', COBALT]];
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
