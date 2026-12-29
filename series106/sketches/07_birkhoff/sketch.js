// ============================================
// 07 美を 1 つの式で？ ─ バーコフ『Aesthetic Measure』（1933）は、美の度合い M = 秩序 O ÷ 複雑さ C という式を考えた。
// 多角形では　O = V + E + R + HV − F　（左右対称・つりあい・回転対称・水平垂直の網・こまった形）、
// 　　　　　　C = 辺をのせる直線の本数。　正方形なら O = 1 + 1 + 2 + 2 = 6、C = 4、M = 1.5。
// E・R・HV・F の細かい決まりは簡単にした（README に数え方）。傾けると、とたんに点が下がる。
// ← → 傾ける　↑↓ 形　0 傾きを戻す　A 自動　R 最初から　S 画像を保存
// ============================================

const POLY7 = [['正方形', rot7(regular7(4), 45)], ['長方形', [[-1.2, -0.7], [1.2, -0.7], [1.2, 0.7], [-1.2, 0.7]]], ['正三角形', regular7(3)], ['ひし形', [[0, -1.15], [0.72, 0], [0, 1.15], [-0.72, 0]]], ['正五角形', regular7(5)], ['正六角形', rot7(regular7(6), 30)],
  ['正八角形', rot7(regular7(8), 22.5)], ['十字', [[-0.4, -1.2], [0.4, -1.2], [0.4, -0.4], [1.2, -0.4], [1.2, 0.4], [0.4, 0.4], [0.4, 1.2], [-0.4, 1.2], [-0.4, 0.4], [-1.2, 0.4], [-1.2, -0.4], [-0.4, -0.4]]], ['五角の星', star7(5, 0.381966, 90)], ['六角の星', star7(6, 0.57735, 0)],
  ['L の字', [[-0.9, -1.1], [0.9, -1.1], [0.9, -0.3], [0, -0.3], [0, 1.1], [-0.9, 1.1]]], ['いびつな四角', [[-0.95, -0.9], [1.05, -0.9], [0.85, 0.95], [-0.8, 1.1]]]];   // ★ 形を足せる（反時計回り、y は上向き）
let pi7 = 0, tilt7 = 0, auto7 = true, tm7 = 0, all7 = [], curve7 = [];

function regular7(n) { let o = []; for (let i = 0; i < n; i++) { let a = Math.PI / 2 + (2 * Math.PI * i) / n; o.push([1.2 * Math.cos(a), 1.2 * Math.sin(a)]); } return o; }
function star7(n, k, deg) { let o = []; for (let i = 0; i < 2 * n; i++) { let a = (deg * Math.PI) / 180 + (Math.PI * i) / n, r = 1.25 * (i % 2 ? k : 1); o.push([r * Math.cos(a), r * Math.sin(a)]); } return o; }
function rot7(v, deg) { let c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return v.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  all7 = POLY7.map((p, i) => [i, birk7(p[1])]).sort((a, b) => b[1].M - a[1].M || a[0] - b[0]); resetAll7();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll7() { pi7 = 0; tilt7 = 0; auto7 = true; tm7 = 0; sweep7(); }
function sweep7() { curve7 = []; for (let d = -45; d <= 45; d++) curve7.push([d, birk7(rot7(POLY7[pi7][1], d)).M]); }
function centroid7(v) { let A = 0, x = 0, y = 0; for (let i = 0; i < v.length; i++) { let p = v[i], q = v[(i + 1) % v.length], c = p[0] * q[1] - q[0] * p[1]; A += c / 2; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; } return [x / (6 * A), y / (6 * A)]; }
function sameSet7(a, b) { return a.every((p) => b.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3)); }    // 頂点がぴったり重なるか
function lines7(v) {                     // 辺をのせる直線を数える（同じ直線にのる辺は 1 本）
  let o = []; for (let i = 0; i < v.length; i++) { let p = v[i], q = v[(i + 1) % v.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; if (n[0] < -1e-6 || (Math.abs(n[0]) <= 1e-6 && n[1] < 0)) n = [-n[0], -n[1]]; let d = n[0] * p[0] + n[1] * p[1]; if (!o.some((l) => Math.hypot(l[0] - n[0], l[1] - n[1]) < 1e-3 && Math.abs(l[2] - d) < 1e-3)) o.push([n[0], n[1], d]); }
  return o;
}
function birk7(v) {
  let c = centroid7(v), w = v.map((p) => [p[0] - c[0], p[1] - c[1]]), n = v.length, ln = lines7(w);
  let V = sameSet7(w.map((p) => [-p[0], p[1]]), w) ? 1 : 0, q = 1; for (let k = 2; k <= 12; k++) if (sameSet7(rot7(w, 360 / k), w)) q = k;
  let R = q > 6 ? 3 : q > 1 ? q / 2 : 0;                                         // R：回転対称の位数 q の半分（最大 3）
  let lo = Math.min(...w.map((p) => p[1])), foot = w.filter((p) => p[1] < lo + 1e-3).map((p) => p[0]), a = Math.min(...foot), b = Math.max(...foot), wide = Math.max(...w.map((p) => p[0])) - Math.min(...w.map((p) => p[0]));
  let E = b - a < 1e-3 ? (Math.abs(a) < 1e-3 ? 0 : -1) : a < -wide / 6 && b > wide / 6 ? 1 : a <= 1e-3 && b >= -1e-3 ? 0 : -1;   // E：重心が底の上に、ゆとりをもってのっていれば 1
  let ang = ln.map((l) => ((Math.atan2(l[1], l[0]) * 180) / Math.PI + 360) % 180), dirs = []; for (let t of ang) { let d = dirs.find((e) => Math.abs(((e[0] - t + 270) % 180) - 90) < 0.1); if (d) d[1]++; else dirs.push([t, 1]); }
  let has = (t) => dirs.some((e) => Math.abs(((e[0] - t + 270) % 180) - 90) < 0.1), hv = dirs.every((e) => e[0] < 0.1 || e[0] > 179.9 || Math.abs(e[0] - 90) < 0.1);
  let HV = hv ? 2 : dirs.length <= 3 && dirs.every((e) => e[1] >= 2 && has(180 - e[0])) ? 1 : 0;      // HV：全部が水平・垂直なら 2、左右に同じ傾きの平行線の網なら 1
  let bad = 0, far = 0, close = 1e9; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let d = Math.hypot(w[i][0] - w[j][0], w[i][1] - w[j][1]); far = Math.max(far, d); close = Math.min(close, d); } if (close < far / 10) bad++;
  for (let i = 0; i < n; i++) { let p = w[(i + n - 1) % n], s = w[(i + 1) % n], t = Math.abs(Math.atan2((p[0] - w[i][0]) * (s[1] - w[i][1]) - (p[1] - w[i][1]) * (s[0] - w[i][0]), (p[0] - w[i][0]) * (s[0] - w[i][0]) + (p[1] - w[i][1]) * (s[1] - w[i][1]))) * 180 / Math.PI; if (t < 20 || t > 160) { bad++; break; } }
  let F = Math.min(2, bad), O = V + E + R + HV - F, C = ln.length; return { V, E, R, HV, F, O, C, M: O / C, q, ln, c, foot: [a, b, lo] };
}

function draw() {
  glazeBg();
  if (auto7) { tm7 += Math.min(0.05, deltaTime / 1000); let t = tm7 % 6; let d = t < 2.4 ? 0 : Math.round(16 * Math.sin(((t - 2.4) / 3.6) * Math.PI)); tilt7 = d; if (tm7 > 6) { tm7 = 0; tilt7 = 0; pi7 = (pi7 + 1) % POLY7.length; sweep7(); } }
  let v = rot7(POLY7[pi7][1], tilt7), b = birk7(v);
  hudTitle('美を 1 つの式で？：バーコフの M = O / C', '← → 傾ける（' + tilt7 + '°）　↑↓ 形（' + POLY7[pi7][0] + '）　0 傾きを戻す　A 自動' + (auto7 ? '（動いています）' : '') + '　R 最初から　S 画像を保存');
  let s = Math.min(height * 0.5, width * 0.33), cx = 46 + s / 2, cy = 104 + s / 2, k = s * 0.32, c0 = b.c, X = (x) => cx + (x - c0[0]) * k, Y = (y) => cy - (y - c0[1]) * k;
  panelBox(46, 104, s, s);
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(46, 104, s, s); drawingContext.clip();
  stroke(...COBALT, 110); strokeWeight(1.2); for (let l of b.ln) { let px = cx + l[0] * l[2] * k, py = cy - l[1] * l[2] * k, dx = -l[1] * s, dy = -l[0] * s; line(px - dx, py - dy, px + dx, py + dy); }   // 辺をのせる直線（C を数える）
  drawingContext.restore();
  noStroke(); fill(...CELADON); beginShape(); for (let p of v) vertex(X(p[0]), Y(p[1])); endShape(CLOSE);
  if (b.V) { stroke(255); strokeWeight(1.5); drawingContext.setLineDash([6, 6]); line(cx, 112, cx, 104 + s - 8); drawingContext.setLineDash([]); }
  noStroke(); fill(...INK); circle(cx, cy, 8); stroke(...IRON); strokeWeight(6); let fy = cy - b.foot[2] * k + 5; line(cx + b.foot[0] * k - 1, fy, cx + b.foot[1] * k + 1, fy);
  // ---- 左下：項の表
  let y = 104 + s + 32, rows = [['V 左右対称', b.V], ['E つりあい', b.E], ['R 回転対称（' + (b.q > 1 ? b.q + ' 回で 1 周' : 'なし') + '）', b.R], ['HV 水平垂直の網', b.HV], ['F こまった形', -b.F]];
  rows.forEach((r, i) => { let yy = y + i * 25; note(r[0], 50, yy, INK, 14); noteR((r[1] > 0 ? '+' : '') + fmtN(r[1], 1), 50 + s * 0.56, yy, r[1] > 0 ? IRON : DIMC, 15); });
  note('O = ' + fmtN(b.O, 1), 50 + s * 0.64, y + 8, IRON, 18); note('C = ' + b.C + '（青い線）', 50 + s * 0.64, y + 38, COBALT, 16); note('M = ' + fmtN(b.M, 2), 50 + s * 0.64, y + 84, INK, 30);
  note('● 重心　茶色の線 = 底　点線 = 左右対称の軸', 50, y + 138);
  // ---- 右上：12 の形を M の順に
  let gx = 46 + s + 60, w = width - gx - 40, cw = w / 6, ch = Math.min(122, (height * 0.5) / 2); note('M の大きい順（傾けないとき）', gx, 112, INK, 15);
  all7.forEach((a, i) => { let px = gx + ((i % 6) + 0.5) * cw, py = 128 + Math.floor(i / 6) * ch + ch * 0.4, on = a[0] === pi7, q = POLY7[a[0]][1]; if (on) { fill(...PANEL); stroke(...IRON); strokeWeight(2); rect(px - cw * 0.47, py - ch * 0.38, cw * 0.94, ch * 0.94, 8); } noStroke(); fill(...(on ? IRON : [150, 178, 164])); beginShape(); for (let p of q) vertex(px + p[0] * ch * 0.2, py - p[1] * ch * 0.2 - 2); endShape(CLOSE); noteC(POLY7[a[0]][0], px, py + ch * 0.39, on ? INK : DIMC, 12); noteC(fmtN(a[1].M, 2), px, py + ch * 0.52, INK, 14); });
  // ---- 右下：傾けると M がどう変わるか
  let g = { x: gx + 36, y: 128 + 2 * ch + 46, w: w * 0.52, h: height - (128 + 2 * ch + 46) - 100, x0: -45, x1: 45, y0: -0.5, y1: 1.6 }; plotAxes(g, '傾き [°]', 'M（この形を傾けたとき）', [-45, -30, -15, 0, 15, 30, 45], [0, 0.5, 1, 1.5]);
  stroke(...DIMC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0)); for (let p of curve7) { noStroke(); fill(...COBALT); circle(gX(g, p[0]), gY(g, p[1]), 5); } fill(...IRON); circle(gX(g, clampv(tilt7, -45, 45)), gY(g, b.M), 14);
  let tx = gx + w * 0.52 + 64, ty = g.y + 14; note('式が見ないもの', tx, ty, INK, 16);
  ['色・大きさ・質感', 'なにに使う形か', '少しの傾きやゆがみは', '目には小さな差なのに、', '点は大きく落ちる'].forEach((t, i) => note((i < 3 ? '・' : '　') + t, tx, ty + 28 + i * 22, DIMC, 14));
  [[58, COBALT], [44, AMBERC], [30, IRON]].forEach((q, i) => { noStroke(); fill(...q[1]); rect(tx + i * 66 + (58 - q[0]) / 2, ty + 142 + (58 - q[0]) / 2, q[0], q[0]); }); note('どれも M = 1.50', tx, ty + 222, INK, 14);
  drawSelfTest();
}
function mousePressed() { auto7 = false; go7(1); }
function go7(d) { pi7 = (pi7 + d + POLY7.length) % POLY7.length; tilt7 = 0; tm7 = 0; sweep7(); }
function keyPressed() {
  if (key === LEFT_ARROW) { tilt7 = Math.min(45, tilt7 + 1); auto7 = false; }
  if (key === RIGHT_ARROW) { tilt7 = Math.max(-45, tilt7 - 1); auto7 = false; }
  if (key === UP_ARROW) { go7(-1); auto7 = false; }
  if (key === DOWN_ARROW) { go7(1); auto7 = false; }
  if (key === '0') { tilt7 = 0; auto7 = false; }
  if (key === 'a' || key === 'A') { auto7 = !auto7; tm7 = 0; }
  if (key === 'r' || key === 'R') resetAll7();
  if (key === 's' || key === 'S') saveCanvas('birkhoff', 'png');
  return false;
}

// やってみよう
// 1. 正方形を 1° だけ傾けよう。見た目はほとんど同じなのに、M はどうなる？　45° では？
// 2. M の順番は、あなたの好きな順番と合う？　合わない形はどれ？　式はそれをなぜ低く（高く）見る？
// 3. 辺が少ないほど M は大きくなりやすい。「単純なほど美しい」と言ってよいだろうか
// 4. ★ POLY7 に自分の多角形を足して、M がいちばん大きい形をさがそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let b = POLY7.map((p) => birk7(p[1])), is = (i, O, C) => near(b[i].O, O, 1e-9) && b[i].C === C;
  check('正方形：O = 6、C = 4、M = 1.5', is(0, 6, 4) && near(b[0].M, 1.5, 1e-12) && b[0].V === 1 && b[0].E === 1 && b[0].R === 2 && b[0].HV === 2 && b[0].F === 0);
  check('この教材の数え方：長方形 5/4、正三角形 3.5/3、正五角形 4.5/5、正六角形 6/6', is(1, 5, 4) && is(2, 3.5, 3) && is(4, 4.5, 5) && is(5, 6, 6));
  check('辺が同じ直線にのると C が減る：十字は 12 辺で 8 本、五角の星は 10 辺で 5 本、六角の星は 12 辺で 6 本', b[7].C === 8 && b[8].C === 5 && b[9].C === 6 && POLY7[7][1].length === 12);
  let r90 = birk7(rot7(POLY7[0][1], 90)), r1 = birk7(rot7(POLY7[0][1], 1)); check('正方形は 90° 回しても 1.5、1° だけ傾けると 1 以下に落ちる', near(r90.M, 1.5, 1e-9) && r1.M < 1 && near(r1.R, 2, 0));
  let sc = POLY7.every((p, i) => near(birk7(p[1].map((q) => [q[0] * 3 + 5, q[1] * 3 - 2])).M, b[i].M, 1e-9)); check('大きさを 3 倍にして動かしても、M は変わらない（式は大きさを見ない）', sc);
  check('いびつな四角は対称の点が 0 で、正方形より M が低い', b[11].V === 0 && b[11].R === 0 && b[11].M < 0.6);
  let thin = birk7([[-1, 0], [1, 0], [0.98, 0.1], [-1, 0.08]]); check('頂点が近すぎる形には、F（こまった形）の減点がつく', thin.F >= 1);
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
