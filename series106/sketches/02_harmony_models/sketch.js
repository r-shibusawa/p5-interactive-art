// ============================================
// 02 調和の「理論」はいくつもある ─ 同じ配色に、3 つの模型がちがう点をつける（どれも、この教材で決めた模型）。
//   型 = 色相の輪の上で、決まった型（となり・向かい・三つ）にはまるほどよい
//   近さ = 色の差（ΔE）が小さいほどよい　　はっきり = となりどうしの明るさの差が大きいほどよい
// ムーンとスペンサー（1944）は「あいまいな差」をさけると調和すると考えた。のちに、その区分には異論も出た。
// スペース 次の配色　← → 色あいを回す　1〜3 ならべかえに使う模型　A 自動　R 最初から　S 画像を保存
// （調和の感じ方は、人・時代・使う場所で変わる。正解の点数ではない。配色の作り方は series84）
// ============================================

// ★ 配色：[名前, [L*, C*, h] × 4]
const PAL2 = [['青磁のなか', [[82, 14, 165], [70, 20, 168], [57, 22, 172], [44, 20, 176]]], ['夕やけ', [[80, 38, 80], [66, 50, 58], [50, 48, 36], [34, 34, 15]]], ['コバルトと灰白', [[92, 5, 90], [28, 44, 285], [86, 12, 265], [40, 46, 283]]],
  ['鉄と青磁', [[72, 24, 170], [42, 38, 50], [80, 16, 168], [32, 26, 48]]], ['三つの釉', [[62, 42, 30], [62, 42, 150], [62, 42, 270], [74, 30, 30]]], ['砂の色', [[74, 14, 78], [71, 17, 72], [77, 12, 84], [73, 16, 66]]],
  ['まちまち', [[70, 48, 100], [55, 44, 325], [62, 34, 205], [48, 46, 20]]], ['はっきり段々', [[95, 6, 85], [68, 30, 75], [42, 32, 255], [14, 14, 280]]]];
const HUETYPE2 = [['となり', [[0, 18]]], ['向かい', [[0, 8], [180, 8]]], ['三つ', [[0, 6], [120, 6], [240, 6]]]];   // 色相の型：[中心, 半分の幅]
const MODEL2 = ['型にはまる', '差が近い', 'はっきり'], MCOL2 = [[40, 82, 150], [92, 142, 124], [166, 88, 48]];
let cur2 = 0, rot2 = 0, by2 = 0, auto2 = true, tm2 = 0, tab2 = [], pos2 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  resetAll2();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll2() { cur2 = 0; rot2 = 0; by2 = 0; auto2 = true; tm2 = 0; tab2 = PAL2.map((p) => score2(cols2(p, 0))); pos2 = PAL2.map((p, i) => i); }
function cols2(p, rot) { return p[1].map((c) => safeLch(c[0], c[1], c[2] + rot)); }
function angGap(a, b) { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }                   // 角度の差（0〜180）
function fitHue2(cs) {                   // 型を 1° ずつ回して、いちばんよくはまる向きをさがす。はみ出しは、あざやかさで重みづけた平均の角度
  let hs = cs.map(hueDeg), ws = cs.map(chromaOf), W = sumOf(ws) || 1, best = { out: 1e9, type: 0, turn: 0 };
  HUETYPE2.forEach((t, k) => { for (let r = 0; r < 360; r++) { let s = 0; hs.forEach((h, i) => { let m = 1e9; for (let c of t[1]) m = Math.min(m, Math.max(0, angGap(h, c[0] + r) - c[1])); s += ws[i] * m; }); s /= W; if (s < best.out - 1e-9) best = { out: s, type: k, turn: r }; } });
  return best;
}
function pairsOf(cs) { let o = []; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) o.push([cs[i], cs[j]]); return o; }
function score2(cs) {                    // 3 つの点（0〜100）
  let ps = pairsOf(cs), L = cs.map((c) => c[0]).sort((a, b) => a - b), gap = 1e9; for (let i = 1; i < L.length; i++) gap = Math.min(gap, L[i] - L[i - 1]);
  return [100 * Math.exp(-fitHue2(cs).out / 12), 100 * Math.exp(-meanOf(ps.map((p) => deltaE(p[0], p[1]))) / 40), 100 * (1 - Math.exp(-gap / 10))];
}
function order2(k) { let o = tab2.map((t, i) => i); o.sort((a, b) => tab2[b][k] - tab2[a][k] || a - b); return o; }
function zone2(d) { return d < 25 ? 1 : d < 43 ? 2 : d < 100 ? 1 : 3; }    // 色あいの差：1 あいまい、2 似ている、3 はっきりちがう（ムーン–スペンサーの考え方をまねた、この教材の区切り）

function draw() {
  glazeBg();
  if (auto2) { tm2 += Math.min(0.05, deltaTime / 1000); if (tm2 > 4) { tm2 = 0; cur2 = (cur2 + 1) % PAL2.length; if (cur2 === 0) by2 = (by2 + 1) % 3; } }
  let cs = cols2(PAL2[cur2], rot2), sc = score2(cs), fh = fitHue2(cs);
  hudTitle('調和の「理論」はいくつもある：同じ配色に、ちがう点がつく', 'スペース 次の配色　← → 色あいを回す（' + rot2 + '°）　1〜3 ならべかえ（' + MODEL2[by2] + '）　A 自動' + (auto2 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  // ---- 左上：配色を焼きもののしま模様に
  let x = 40, y = 100, w = width * 0.4, h = height * 0.36; noStroke();
  cs.forEach((c, i) => { fill(...labCol(c)); rect(x + (i * w) / 4, y, w / 4 + 1, h); });
  cs.forEach((c, i) => { fill(...labCol(cs[(i + 2) % 4])); circle(x + ((i + 0.5) * w) / 4, y + h * 0.5, w / 6); fill(...labCol(cs[(i + 1) % 4])); circle(x + ((i + 0.5) * w) / 4, y + h * 0.5, w / 13); });
  note(PAL2[cur2][0], x, y + h + 28, INK, 19);
  sc.forEach((v, k) => { let yy = y + h + 60 + k * 30; note(MODEL2[k], x, yy, INK, 14); noStroke(); fill(...LINEC); rect(x + 92, yy - 12, w - 140, 14, 7); fill(...MCOL2[k]); rect(x + 92, yy - 12, Math.max(4, ((w - 140) * v) / 100), 14, 7); noteR(fmtN(v, 0), x + w, yy, INK, 16); });
  // ---- 左下：色相の輪と型
  let cy = height - 118, cx = x + 100, R = 78; noFill(); strokeWeight(7);
  for (let a = 0; a < 360; a += 6) { stroke(...labCol(safeLch(70, 40, a))); arc(cx, cy, 2 * R, 2 * R, (-(a + 6.6) * PI) / 180, (-a * PI) / 180); }
  for (let c of HUETYPE2[fh.type][1]) { let a = c[0] + fh.turn; noStroke(); fill(40, 82, 150, 50); arc(cx, cy, 2 * R - 12, 2 * R - 12, (-(a + c[1]) * PI) / 180, (-(a - c[1]) * PI) / 180, PIE); }
  for (let c of cs) { let a = (-hueDeg(c) * PI) / 180, r = R * clampv(chromaOf(c) / 55, 0.2, 0.92); stroke(...INK); strokeWeight(1.5); fill(...labCol(c)); circle(cx + r * Math.cos(a), cy + r * Math.sin(a), 17); }
  note('いちばん合う型：' + HUETYPE2[fh.type][0], x + 200, cy - 62, COBALT, 15); note('はみ出し ' + fmtN(fh.out, 1) + '°', x + 200, cy - 40);
  let zs = pairsOf(cs).map((p) => zone2(angGap(hueDeg(p[0]), hueDeg(p[1])))), ct = [1, 2, 3].map((k) => zs.filter((z) => z === k).length);
  note('6 組の色あいの差をムーン–スペンサー風に分けると', x + 200, cy - 8, INK, 13); note('似ている ' + ct[1] + '　はっきりちがう ' + ct[2] + '　あいまい ' + ct[0], x + 200, cy + 14, INK, 15); note('（区切りの角度は、この教材の簡略版）', x + 200, cy + 36, DIMC, 12);
  // ---- 右：8 つの配色の順位が、模型ごとに入れかわる
  let gx = width * 0.4 + 100, gw = width - gx - 40, top = 142, rh = (height - top - 96) / 8, od = [0, 1, 2].map(order2), cw = (gw - 50) / 3;
  od[by2].forEach((p, r) => { pos2[p] += (r - pos2[p]) * 0.12; });
  let RY = (r) => top + (r + 0.5) * rh, colx = (k) => gx + 30 + k * cw + cw * 0.16, tw = cw * 0.66;
  [0, 1, 2].forEach((k) => noteC(MODEL2[k], colx(k) + tw / 2, top - 14, k === by2 ? MCOL2[k] : DIMC, k === by2 ? 18 : 15));
  for (let i = 0; i < PAL2.length; i++) { noFill(); stroke(...(i === cur2 ? INK : LINEC)); strokeWeight(i === cur2 ? 3 : 1.5); for (let k = 0; k < 2; k++) { let a = RY(od[k].indexOf(i)), b = RY(od[k + 1].indexOf(i)), xa = colx(k) + tw, xb = colx(k + 1); bezier(xa, a, xa + (xb - xa) / 2, a, xa + (xb - xa) / 2, b, xb, b); } }
  for (let k = 0; k < 3; k++) od[k].forEach((p, r) => {
    let q = cols2(PAL2[p], 0), X = colx(k), Y = RY(r) - rh * 0.34, H = rh * 0.6; noStroke(); q.forEach((c, i) => { fill(...labCol(c)); rect(X + (i * tw) / 4, Y, tw / 4 + 0.6, H); });
    if (p === cur2) { noFill(); stroke(...INK); strokeWeight(3); rect(X - 2, Y - 2, tw + 4, H + 4, 3); } note(fmtN(tab2[p][k], 0), X + 2, Y + H + 14, DIMC, 11);
  });
  for (let r = 0; r < 8; r++) noteR((r + 1) + ' 位', gx + 26, RY(r) + 4, DIMC, 13);
  note('上ほど点が高い。模型が変われば 1 位も変わる ＝ どの点も「調和の正解」ではない', gx, height - 60, INK, 14);
  drawSelfTest();
}
function mousePressed() { cur2 = (cur2 + 1) % PAL2.length; rot2 = 0; auto2 = false; }
function keyPressed() {
  if (key === ' ') { cur2 = (cur2 + 1) % PAL2.length; rot2 = 0; auto2 = false; }
  if (key >= '1' && key <= '3') by2 = +key - 1;
  if (key === LEFT_ARROW) { rot2 = (rot2 + 350) % 360; auto2 = false; }
  if (key === RIGHT_ARROW) { rot2 = (rot2 + 10) % 360; auto2 = false; }
  if (key === 'a' || key === 'A') auto2 = !auto2;
  if (key === 'r' || key === 'R') resetAll2();
  if (key === 's' || key === 'S') saveCanvas('harmony_models', 'png');
  return false;
}

// やってみよう
// 1. 3 つの模型の点が、いちばんばらばらになる配色はどれ？　3 つとも高い配色はある？
// 2. ← → で全体の色あいを回そう。「型」の点がほとんど変わらないのはなぜ？
//    （少し変わるのは、画面で出せない色のあざやかさを下げるから）
// 3. 自分が好きな配色を PAL2 に足そう。どの模型があなたの回答に近い？　それは「正しい」という意味だろうか
// 4. ★ HUETYPE2 に自分の型（たとえば 4 方向）を足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  tab2 = PAL2.map((p) => score2(cols2(p, 0)));
  check('用意した 8 つの配色は、すべてそのまま画面で出せる色', PAL2.every((p) => p[1].every((c) => inGamut(lchLab(c[0], c[1], c[2])))));
  check('どの点も 0〜100', tab2.every((t) => t.every((v) => v >= 0 && v <= 100 + 1e-9)));
  // それぞれの模型の理想：型 = ぴったりの三角（はみ出し 0）、近さ = 4 色とも同じ、はっきり = 明るさを等間隔に大きく離す
  let ideal = [[0, 120, 240, 0].map((h, i) => lchLab(60 + 4 * i, 25, h + 10)), [0, 1, 2, 3].map(() => [60, 10, 10]), [5, 35, 65, 95].map((l) => [l, 0, 0])];
  let top = [0, 1, 2].every((k) => { let me = score2(ideal[k])[k]; return tab2.every((t) => t[k] <= me + 1e-9); });
  check('それぞれの模型は、自分の理想の配色にいちばん高い点をつける', top && near(score2(ideal[0])[0], 100, 1e-6) && near(score2(ideal[1])[1], 100, 1e-6));
  let o = [0, 1, 2].map(order2), diff = (a, b) => { let m = 0; for (let i = 0; i < 8; i++) m = Math.max(m, Math.abs(a.indexOf(i) - b.indexOf(i))); return m; };
  check('模型を変えると、4 位以上も順位が動く配色がある', diff(o[1], o[2]) >= 4 && diff(o[0], o[2]) >= 4);
  let q = PAL2[4][1].map((c) => lchLab(c[0], 20, c[2])), q2 = PAL2[4][1].map((c) => lchLab(c[0], 20, c[2] + 37)), a = score2(q), b = score2(q2);
  check('全部の色あいを同じだけ回しても、3 つの点は変わらない', a.every((v, i) => near(v, b[i], 1e-6)));
  let c = score2([q[2], q[0], q[3], q[1]]); check('色の順番を入れかえても、点は変わらない', a.every((v, i) => near(v, c[i], 1e-9)));
  check('色あいの差の区分：10° と 70° はあいまい、35° は似ている、150° ははっきり', zone2(10) === 1 && zone2(70) === 1 && zone2(35) === 2 && zone2(150) === 3);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
