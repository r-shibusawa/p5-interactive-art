// ============================================
// 05 丸みと角 ─ 角を半径 r の円の弧に置きかえた形で、「曲がりの大きさ」を計算する。
//   曲率 κ = 向きの変わる速さ（弧の上では 1/r、まっすぐな辺では 0）。1 周の向きの変化は、丸さによらず 2π（360°）
//   曲げエネルギー ∫κ² ds：かどのある形ほど大きい。角を丸くすると小さくなる
// 「丸いほどやわらかい」は、この教材で決めた模型。合成の評価者 30 人の点を重ねる。
// 1〜4 形　← → 丸さ　K 曲率のとげ　A 自動　R 最初から　S 画像を保存
// ============================================

const SHAPE5 = ['三角', '四角', '六角', '星'];
const SOFT5 = 2.2;                       // ★ 模型：丸さに対する「やわらかさ」の頭打ちの急さ
let sh5 = 1, rho5 = 0.3, comb5 = true, auto5 = true, tm5 = 0, panel5 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  panel5 = makePanel5(); resetAll5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll5() { sh5 = 1; rho5 = 0.3; comb5 = true; auto5 = true; tm5 = 0; }
function corners5(k) {                   // もとの多角形の頂点（反時計回り、辺の内側の半径がだいたい 1）
  let o = [];
  if (k === 3) { for (let i = 0; i < 10; i++) { let a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.72 : 1.35; o.push([r * Math.cos(a), r * Math.sin(a)]); } return o; }
  let n = [3, 4, 6][k], R = 1 / Math.cos(Math.PI / n), a0 = n === 3 ? Math.PI / 2 : Math.PI / n; if (n === 3) R *= 0.8;
  for (let i = 0; i < n; i++) o.push([R * Math.cos(a0 + (2 * Math.PI * i) / n), R * Math.sin(a0 + (2 * Math.PI * i) / n)]); return o;
}
function turnAt5(v, i) {                 // 頂点 i で向きが変わる角度（左へ曲がると ＋）
  let n = v.length, p = v[(i + n - 1) % n], q = v[i], s = v[(i + 1) % n], a = [q[0] - p[0], q[1] - p[1]], b = [s[0] - q[0], s[1] - q[1]];
  return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
}
function rMax5(v) {                      // 弧が辺からはみ出さない、いちばん大きい半径
  let n = v.length, t = v.map((q, i) => Math.tan(Math.abs(turnAt5(v, i)) / 2)), m = 1e9;
  for (let i = 0; i < n; i++) { let j = (i + 1) % n; m = Math.min(m, Math.hypot(v[j][0] - v[i][0], v[j][1] - v[i][1]) / (t[i] + t[j])); } return m;
}
function rounded5(v, r, m) {             // 角を半径 r の弧にした輪郭の点の列（1 つの弧を m 等分）
  let n = v.length, o = [];
  for (let i = 0; i < n; i++) {
    let q = v[i], p = v[(i + n - 1) % n], th = turnAt5(v, i), t = r * Math.tan(Math.abs(th) / 2), L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], sg = th >= 0 ? 1 : -1;
    let sx = q[0] - u[0] * t, sy = q[1] - u[1] * t, cx = sx - u[1] * r * sg, cy = sy + u[0] * r * sg, a0 = Math.atan2(sy - cy, sx - cx);
    for (let k = 0; k <= m; k++) { let a = a0 + (th * k) / m; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), sg / r]); }   // [x, y, 曲率]
  }
  return o;
}
function measure5(pts) {                 // 点の列だけから数える：向きの変化の合計、曲げエネルギー、長さ
  let q = pts.filter((p, i) => { let s = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - s[0], p[1] - s[1]) > 1e-9; }), n = q.length, turn = 0, en = 0, len = 0;
  let seg = q.map((p, i) => { let s = q[(i + 1) % n]; return [s[0] - p[0], s[1] - p[1], Math.hypot(s[0] - p[0], s[1] - p[1])]; });
  for (let i = 0; i < n; i++) { let a = seg[(i + n - 1) % n], b = seg[i], d = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); turn += d; en += (d * d) / Math.min(a[2], b[2]); len += b[2]; }
  return { turn, en, len };
}
function exactE5(v, r) { let s = 0; for (let i = 0; i < v.length; i++) s += Math.abs(turnAt5(v, i)); return s / r; }    // ∫κ² ds = Σ|曲がる角度| / r
function soft5(rho) { return 1.5 + 4.6 * (1 - Math.exp(-SOFT5 * rho)) / (1 - Math.exp(-SOFT5)); }                       // 模型：丸さ 0〜1 → やわらかさ 1.5〜6.1
function makePanel5() { rngPush(500); let o = []; for (let i = 0; i <= 10; i++) { let v = []; for (let k = 0; k < 30; k++) v.push(clampv(soft5(i / 10) + 0.9 * randn(), 1, 7)); o.push([i / 10, v]); } rngPop(); return o; }
function drawShape5(pts, cx, cy, s, col) { noStroke(); fill(...col); beginShape(); for (let p of pts) vertex(cx + p[0] * s, cy - p[1] * s); endShape(CLOSE); }

function draw() {
  glazeBg();
  if (auto5) { tm5 += Math.min(0.05, deltaTime / 1000); rho5 = 0.5 - 0.46 * Math.cos(tm5 * 0.7); if (tm5 > (2 * Math.PI) / 0.7) { tm5 = 0; sh5 = (sh5 + 1) % 4; } }
  let v = corners5(sh5), rm = rMax5(v), r = rho5 * rm, pts = rounded5(v, r, 24), M = measure5(pts), E = exactE5(v, r);
  hudTitle('丸みと角：曲がりの大きさを計算する', '1〜4 形（' + SHAPE5[sh5] + '）　← → 丸さ ' + fmtN(rho5, 2) + '　K 曲率のとげ　A 自動' + (auto5 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let big = Math.min(height - 330, width * 0.42), cx = 50 + big / 2, cy = 104 + big / 2, s = big * 0.31;
  drawShape5(pts, cx + 5, cy + 9, s, LINEC); drawShape5(pts, cx, cy, s, CELADON);
  let inner = rounded5(v, r, 8); noFill(); stroke(190, 216, 200); strokeWeight(2); beginShape(); for (let p of inner) vertex(cx + p[0] * s * 0.86, cy - p[1] * s * 0.86); endShape(CLOSE);
  if (comb5) {                           // 曲率のとげ：曲がっている所から、曲率に比例した長さ（長すぎるときは切る）
    let n = pts.length, m = 25; strokeWeight(1.4);
    for (let i = 0; i < n; i += 2) { let c = Math.floor(i / m) * m, a = pts[i], q = pts[Math.min(c + m - 1, i + 1)], p = pts[Math.max(c, i - 1)], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, h = Math.sign(a[2]) * Math.min(1.1, Math.abs(a[2]) * 0.16); stroke(...(a[2] > 0 ? IRON : COBALT)); line(cx + a[0] * s, cy - a[1] * s, cx + (a[0] + (dy / L) * h) * s, cy - (a[1] - (dx / L) * h) * s); }
  }
  // ---- 下：丸さの家族
  let fw = big / 6, fy = 104 + big + 62; for (let i = 0; i < 6; i++) { let q = Math.max(0.03, i / 5), near5 = Math.abs(q - rho5) < 0.1; drawShape5(rounded5(v, q * rm, 10), 50 + fw * (i + 0.5), fy, fw * 0.31, near5 ? IRON : [178, 196, 184]); noteC(fmtN(i / 5, 1), 50 + fw * (i + 0.5), fy + fw * 0.62 + 6, near5 ? INK : DIMC, 13); }
  note('丸さ 0（とがった角）→ 1（弧がいっぱい' + (sh5 === 3 ? '' : '＝ 円') + '）', 50, fy + fw * 0.62 + 34);
  // ---- 右上：数
  let x0 = 50 + big + 80, w = width - x0 - 40;
  note('1 周の向きの変化　' + fmtN((M.turn * 180) / Math.PI, 1) + '°（いつも 360°）', x0, 118, INK, 17);
  note('曲げエネルギー ∫κ² ds　' + fmtN(E, 1), x0, 148, IRON, 17); note('長さをかけて大きさをそろえた値 ÷ 4π²　' + fmtN((E * M.len) / (4 * Math.PI * Math.PI), 2) + '（円なら 1）', x0, 174, INK, 14);
  // ---- 右中：輪郭にそった曲率
  let g = { x: x0 + 34, y: 218, w: w - 44, h: height * 0.2, x0: 0, x1: 1, y0: -5, y1: 10 }; plotAxes(g, '輪郭にそって 1 周', '曲率 κ（−：へこむ向き、10 をこえる分は上で切る）', [], [-5, 0, 5, 10]);
  let acc = 0, cur = [[gX(g, 0), gY(g, 0)]]; pts.forEach((p, i) => { let q = pts[(i + 1) % pts.length], same = i % 25 < 24; cur.push([gX(g, acc / M.len), gY(g, same || i % 25 === 24 ? p[2] : 0)]); let L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!same) { cur.push([gX(g, acc / M.len), gY(g, 0)]); cur.push([gX(g, (acc + L) / M.len), gY(g, 0)]); } acc += L; }); stroke(...IRON); strokeWeight(2); polyline(cur);
  // ---- 右下：エネルギーと評価
  let y2 = g.y + g.h + 78, h2 = height - y2 - 92, w2 = (w - 70) / 2, e1 = { x: x0 + 34, y: y2, w: w2 - 20, h: h2, x0: 0, x1: 1, y0: 0, y1: 3 }, e2 = { x: x0 + 70 + w2, y: y2, w: w2 - 20, h: h2, x0: 0, x1: 1, y0: 1, y1: 7 };
  plotAxes(e1, '丸さ', '曲げエネルギー（10 の何乗）', [0, 0.5, 1], [0, 1, 2, 3]); let ce = []; for (let i = 2; i <= 100; i++) ce.push([gX(e1, i / 100), gY(e1, Math.log10(exactE5(v, (rm * i) / 100)))]); stroke(...COBALT); strokeWeight(2.5); polyline(ce); noStroke(); fill(...IRON); circle(gX(e1, rho5), gY(e1, Math.log10(E)), 13);
  plotAxes(e2, '丸さ', 'やわらかさの評価（1〜7）', [0, 0.5, 1], [1, 3, 5, 7]);
  panel5.forEach((q, i) => q[1].forEach((t, k) => { noStroke(); fill(92, 142, 124, 70); circle(gX(e2, q[0]) + ((k % 7) - 3) * 1.6, gY(e2, t), 5); })); stroke(...INK); strokeWeight(2); polyline(panel5.map((q) => [gX(e2, q[0]), gY(e2, meanOf(q[1]))])); noStroke(); fill(...IRON); circle(gX(e2, rho5), gY(e2, soft5(rho5)), 13);
  note('点：合成の評価者 30 人、線：平均。「丸いほどやわらかい」はこの教材で決めた模型', x0, height - 38);
  drawSelfTest();
}
function mousePressed() { auto5 = false; sh5 = (sh5 + 1) % 4; }
function keyPressed() {
  if (key >= '1' && key <= '4') { sh5 = +key - 1; auto5 = false; }
  if (key === LEFT_ARROW) { rho5 = Math.max(0.04, rho5 - 0.04); auto5 = false; }
  if (key === RIGHT_ARROW) { rho5 = Math.min(1, rho5 + 0.04); auto5 = false; }
  if (key === 'k' || key === 'K') comb5 = !comb5;
  if (key === 'a' || key === 'A') { auto5 = !auto5; tm5 = 0; }
  if (key === 'r' || key === 'R') resetAll5();
  if (key === 's' || key === 'S') saveCanvas('roundness', 'png');
  return false;
}

// やってみよう
// 1. 丸さを変えても、1 周の向きの変化が 360° のままなのはなぜ？　星（へこむ角がある）でも？
// 2. 四角と三角、同じ丸さ 0.3 では、どちらがやわらかく見える？　模型は同じ点をつけている
// 3. 身のまわりの「角の丸いもの」をさがそう。やわらかく見せたいから？　安全のため？　作りやすいから？
// 4. ★ SOFT5 を −2.2 にすると、評価のグラフはどう曲がる？　合成の評価は、植えた模型のとおりになる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let turn = true, en = true, dec = true, iso = true;
  for (let k = 0; k < 4; k++) {
    let v = corners5(k), rm = rMax5(v), prev = 1e9;
    for (let i = 1; i <= 20; i++) { let r = (rm * i) / 20, m = measure5(rounded5(v, r, 80)), E = exactE5(v, r); if (!near(m.turn, 2 * Math.PI, 1e-6)) turn = false; if (Math.abs(m.en / E - 1) > 0.03) en = false; if (!(E < prev)) dec = false; prev = E; if ((m.en * m.len) / (4 * Math.PI ** 2) < 0.97) iso = false; }
  }
  check('4 つの形 × 20 通りの丸さで、1 周の向きの変化は 2π', turn);
  check('点の列から数えた曲げエネルギーが、式 Σ|角度| / r と 3 % 以内で合う', en);
  check('丸さを増やすと、曲げエネルギーは必ず減る', dec);
  let c = rounded5(corners5(1), rMax5(corners5(1)), 80), mc = measure5(c); check('四角の丸さ 1 は半径 1 の円：長さ 2π、エネルギー × 長さ = 4π²', c.every((p) => near(Math.hypot(p[0], p[1]), 1, 1e-9)) && Math.abs(mc.len / (2 * Math.PI) - 1) < 1e-3 && Math.abs((mc.en * mc.len) / (4 * Math.PI ** 2) - 1) < 0.02);
  check('大きさをそろえた値は、どの形でも円より小さくならない', iso);
  let P = makePanel5(), X = [], y = []; P.forEach((q) => q[1].forEach((t) => { X.push([1, (1 - Math.exp(-SOFT5 * q[0])) / (1 - Math.exp(-SOFT5))]); y.push(t); })); let f = lsFit(X, y);
  check('合成の評価から、植えた係数 4.6 を取りもどす', Math.abs(f[1] - 4.6) < 0.5 && y.length === 330);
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
