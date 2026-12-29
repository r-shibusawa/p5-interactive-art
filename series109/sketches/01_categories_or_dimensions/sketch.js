// ============================================
// 01 箱か、地図か ─ 気持ちを「喜び・怒り・悲しみ…」の箱に入れる見方と、「快・不快 × 覚醒」の数で表す見方。
// 40 人の合成の評価者が、同じ場面に「どの箱？」と「どれくらい快い？」の両方で答える。箱と箱の境目で、答えはどう割れる？
// ← → 場面をずらす　↑↓ 通り道（どの箱からどの箱へ）　Z X 箱の境目のぼやけ　マウスを押す 場面を置く　A 自動　R 最初から　S 保存
// 選び方の模型：箱 c を選ぶ確率 ∝ exp(−(場面と箱の中心の距離)² ÷ 2s²)（この教材で決めた模型）
// ============================================

const BOX1 = [                           // ★ 箱の名前と、平面での中心 [快・不快, 覚醒]
  { nm: '喜び', p: [0.75, 0.45], c: [255, 192, 96] }, { nm: '怒り', p: [-0.7, 0.65], c: [255, 118, 104] }, { nm: '悲しみ', p: [-0.65, -0.6], c: [120, 172, 240] },
  { nm: 'おだやか', p: [0.65, -0.6], c: [150, 222, 180] }, { nm: 'おどろき', p: [0.05, 0.95], c: [206, 164, 244] },
];
const ROUTE1 = [[1, 2], [0, 3], [2, 3], [4, 0], [0, 2]];   // ★ 通り道：箱 → 箱
const NPAN1 = 40;                        // ★ 合成の評価者の人数
let way1 = 0, tt1 = 0, soft1 = 0.3, pos1 = null, tm1 = 0, img1 = null, crowd1 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); crowd1 = people1(1); reset1(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset1() { way1 = 0; tt1 = 0; soft1 = 0.3; pos1 = null; tm1 = 0; paint1(); }
function prob1(x, y, s) {                // 5 つの箱を選ぶ確率（合計 1）
  let e = BOX1.map((b) => -((x - b.p[0]) ** 2 + (y - b.p[1]) ** 2) / (2 * s * s)), m = Math.max(...e), w = e.map((v) => Math.exp(v - m)), z = sumOf(w); return w.map((v) => v / z);
}
function route1(k, t) { let a = BOX1[ROUTE1[k][0]].p, b = BOX1[ROUTE1[k][1]].p; return [mixv(a[0], b[0], t), mixv(a[1], b[1], t)]; }
function people1(seed) { rngPush(seed * 31 + 9); let o = []; for (let i = 0; i < NPAN1; i++) o.push({ u: rnd(), e: 0.18 * randn() }); rngPop(); return o; }   // u 箱を選ぶときの乱数、e 数で答えるときのくせ
function answer1(P, u) { let s = 0; for (let i = 0; i < P.length; i++) { s += P[i]; if (u < s) return i; } return P.length - 1; }
function agree1(P) { return Math.max(...P); }   // いちばん多い箱を選ぶ人の割合（見こみ）
function paint1() {                      // 平面を、箱の色で塗る（確率で混ぜる）
  let n = 72; img1 = createImage(n, n); img1.loadPixels();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let P = prob1(((i + 0.5) / n) * 2.4 - 1.2, 1.2 - ((j + 0.5) / n) * 2.4, soft1), k = 4 * (j * n + i); for (let q = 0; q < 3; q++) img1.pixels[k + q] = sumOf(P.map((v, b) => v * BOX1[b].c[q])); img1.pixels[k + 3] = 40 + 190 * (agree1(P) - 0.2) / 0.8; }
  img1.updatePixels();
}

function draw() {
  duskBg(); let dt = frameDt();
  if (autoOn) { pos1 = null; tm1 += dt; tt1 = 0.5 - 0.5 * Math.cos(tm1 * 0.32); if (tm1 > (2 * Math.PI) / 0.32) { tm1 = 0; way1 = (way1 + 1) % ROUTE1.length; } }
  let q = pos1 || route1(way1, tt1), P = prob1(q[0], q[1], soft1), nA = BOX1[ROUTE1[way1][0]], nB = BOX1[ROUTE1[way1][1]];
  hudTitle('箱か、地図か：境目の場面に、どう答える？', '← → 場面をずらす　↑↓ 通り道（' + nA.nm + ' → ' + nB.nm + '）　Z X 境目のぼやけ ' + fmtN(soft1, 2) + '　マウスを押す 場面を置く　A 自動　R 最初から　S 保存');
  let sz = Math.min(height - 180, width * 0.44), x0 = 40, y0 = 104, X = (v) => x0 + ((v + 1.2) / 2.4) * sz, Y = (v) => y0 + ((1.2 - v) / 2.4) * sz;
  panelBox(x0, y0, sz, sz); image(img1, x0, y0, sz, sz);
  stroke(255, 255, 255, 60); strokeWeight(1); line(X(-1.2), Y(0), X(1.2), Y(0)); line(X(0), Y(-1.2), X(0), Y(1.2));
  note('不快', x0 + 8, Y(0) - 7, CREAM, 13); noteR('快', x0 + sz - 8, Y(0) - 7, CREAM, 13); note('覚醒 ↑', X(0) + 7, y0 + 18, CREAM, 13);
  let a = route1(way1, 0), b = route1(way1, 1); stroke(...CREAM, 160); strokeWeight(2); drawingContext.setLineDash([6, 7]); line(X(a[0]), Y(a[1]), X(b[0]), Y(b[1])); drawingContext.setLineDash([]);
  for (let e of BOX1) { noStroke(); fill(30, 22, 50, 190); rect(X(e.p[0]) - 46, Y(e.p[1]) - 19, 92, 34, 8); noteC(e.nm, X(e.p[0]), Y(e.p[1]) + 5, e.c, 18); }
  glowAt(X(q[0]), Y(q[1]), 54, [255, 244, 214], 0.9); noStroke(); fill(255, 250, 235); circle(X(q[0]), Y(q[1]), 18);
  // ---- 右上：40 人の灯り
  let gx = x0 + sz + 40, gw = width - gx - 40, ans = crowd1.map((e) => answer1(P, e.u)), cnt = BOX1.map((_, i) => ans.filter((v) => v === i).length), nc = 10, cw = gw / nc;
  note('「どの箱？」40 人の答え（灯りの色 = 選んだ箱）', gx, 118, CREAM, 15);
  ans.forEach((v, i) => { let x = gx + ((i % nc) + 0.5) * cw, y = 146 + Math.floor(i / nc) * 32; glowAt(x, y, 21, BOX1[v].c, 0.5); noStroke(); fill(...BOX1[v].c); ellipse(x, y, 13, 17); });
  let tx = gx; BOX1.forEach((e, i) => { if (cnt[i]) { note(e.nm + ' ' + cnt[i], tx, 282, e.c, 15); tx += 30 + e.nm.length * 15 + 26; } });
  let top = argMax(cnt); note('いちばん多い箱：' + BOX1[top].nm + '　一致 ' + Math.round((100 * cnt[top]) / NPAN1) + ' %', gx, 308, CREAM, 16);
  // ---- 右中：通り道にそった、箱の割合（積み上げ）
  let g = { x: gx + 36, y: 350, w: gw - 40, h: (height - 350 - 150) / 2, x0: 0, x1: 1, y0: 0, y1: 1 }, n = 80, g2 = { x: g.x, y: g.y + g.h + 62, w: g.w, h: g.h, x0: 0, x1: 1, y0: -1, y1: 1 };
  plotAxes(g, '', '箱を選ぶ割合（通り道にそって）', [], [0, 0.5, 1]); noStroke();
  for (let i = 0; i < n; i++) { let r = route1(way1, (i + 0.5) / n), p = prob1(r[0], r[1], soft1), y = g.y + g.h; p.forEach((v, k) => { fill(...BOX1[k].c, 215); rect(g.x + (i / n) * g.w, y - v * g.h, g.w / n + 0.6, v * g.h); y -= v * g.h; }); }
  let ax = Math.abs(nA.p[0] - nB.p[0]) > 0.4 ? 0 : 1;      // 通り道で大きく変わるほうの軸
  plotAxes(g2, nA.nm + ' ← 通り道 → ' + nB.nm, ['「どれくらい快い？」', '「どれくらい起きた感じ？」（覚醒）'][ax] + 'の答え（−1〜1）', [], [-1, 0, 1]);
  let c1 = []; for (let i = 0; i <= n; i++) c1.push(route1(way1, i / n)[ax]); drawCurve(g2, c1, AMBERC, 3, c1.map((_, i) => i / n));
  if (!pos1) { stroke(...CREAM); strokeWeight(1.5); line(gX(g, tt1), g.y, gX(g, tt1), g2.y + g2.h); noStroke(); fill(...CREAM, 130); crowd1.forEach((e) => circle(gX(g2, tt1) + e.u * 16 - 8, gY(g2, clampv(q[ax] + e.e, -1, 1)), 5)); }
  note('箱の答えは境目で急に入れかわり、数の答えはなめらかに変わる', gx, height - 40, AMBERC, 14);
  note('合成の評価データ。箱の中心もぼやけも、この教材で決めた模型', x0, y0 + sz + 26, DIMC, 13); autoBadge(); drawSelfTest();
}
function place1() { let sz = Math.min(height - 180, width * 0.44), x = ((mouseX - 40) / sz) * 2.4 - 1.2, y = 1.2 - ((mouseY - 104) / sz) * 2.4; if (Math.abs(x) <= 1.2 && Math.abs(y) <= 1.2) { pos1 = [x, y]; autoOn = false; } }
function mousePressed() { place1(); }
function mouseDragged() { place1(); }
function keyPressed() {
  if (commonKey('categories_or_dimensions', reset1)) return false;
  if (key === LEFT_ARROW) { tt1 = Math.max(0, tt1 - 0.04); pos1 = null; autoOn = false; }
  if (key === RIGHT_ARROW) { tt1 = Math.min(1, tt1 + 0.04); pos1 = null; autoOn = false; }
  if (key === UP_ARROW || key === DOWN_ARROW) { way1 = (way1 + (key === UP_ARROW ? ROUTE1.length - 1 : 1)) % ROUTE1.length; pos1 = null; tm1 = 0; }
  if (key === 'z' || key === 'Z') { soft1 = Math.max(0.1, soft1 - 0.05); paint1(); }
  if (key === 'x' || key === 'X') { soft1 = Math.min(0.8, soft1 + 0.05); paint1(); }
  return false;
}

// やってみよう
// 1. 場面を境目に置こう。「いちばん多い箱」だけを記録すると、何が消えてしまう？
// 2. X で境目をぼやかすと、一致はどう変わる？　Z ではっきりさせると？
// 3. 通り道「喜び → 悲しみ」（↑↓）では、まん中あたりで別の箱が選ばれないだろうか
// 4. ★ BOX1 に「なつかしさ」の箱を足そう。箱が 6 つになると、ほかの箱の境目は動く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let sum = true, half = true, low = true, far = 0;
  for (let i = 0; i < 400; i++) { let P = prob1(((i % 20) / 19) * 2.4 - 1.2, (Math.floor(i / 20) / 19) * 2.4 - 1.2, 0.3); if (!near(sumOf(P), 1, 1e-12) || P.some((v) => v < 0)) sum = false; if (agree1(P) < 0.6) far++; }
  check('どの場所でも、5 つの箱の確率の合計は 1', sum && far > 5);
  check('箱の中心では、9 割近く以上がその箱を選ぶ', BOX1.every((b, i) => prob1(b.p[0], b.p[1], 0.3)[i] > 0.85));
  ROUTE1.forEach((r, k) => { let m = route1(k, 0.5), P = prob1(m[0], m[1], 0.3); if (!near(P[r[0]], P[r[1]], 1e-12)) half = false; });
  check('通り道のまん中では、両はしの箱の確率がちょうど等しい', half);
  for (let k = 0; k < 2; k++) { let b = 0, best = 2; for (let i = 0; i <= 200; i++) { let r = route1(k, i / 200), v = agree1(prob1(r[0], r[1], 0.3)); if (v < best) { best = v; b = i / 200; } } if (Math.abs(b - 0.5) > 0.02 || best > 0.55) low = false; }
  check('一致がいちばん低いのは、箱と箱の境目（まん中）', low);
  let P = prob1(...route1(0, 0.45), 0.3), big = people1(5), c = 0, tot = 0; for (let s = 1; s <= 50; s++) for (let e of people1(s)) { tot++; if (answer1(P, e.u) === ROUTE1[0][0]) c++; }
  check('合成の評価者 2000 人の割合が、式の確率に近い', tot === 2000 && Math.abs(c / tot - P[ROUTE1[0][0]]) < 0.05);
  let d1 = Math.abs(prob1(...route1(0, 0.55), 0.3)[1] - prob1(...route1(0, 0.45), 0.3)[1]), d0 = Math.abs(prob1(...route1(0, 0.1), 0.3)[1] - prob1(...route1(0, 0), 0.3)[1]);
  check('同じ 0.1 だけ動かしても、箱の答えは境目で大きく、中心では少ししか変わらない', d1 > 10 * d0 && d1 > 0.2);
  check('境目をぼやかすほど、箱の中心での一致は下がる', agree1(prob1(...BOX1[0].p, 0.7)) < agree1(prob1(...BOX1[0].p, 0.3)) - 0.1 && big.length === NPAN1);
  reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...CREAM); textSize(13);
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CREAM); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
