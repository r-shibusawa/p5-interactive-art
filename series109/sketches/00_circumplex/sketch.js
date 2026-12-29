// ============================================
// 00 感情の輪 ─ 気持ちのことばを「快・不快」（よこ）と「覚醒 = 起きぐあい」（たて）の平面に置く。
// 近い角度のことばほど似ていて、向かい合うことばは反対。ラッセルが 1980 年に出した「円環モデル」の考え方。
// 右：合成の評価者に「2 つのことばは、どれくらい違う？」だけを聞き、その答えだけから地図を作り直す（多次元尺度構成法）
// マウスを押す 灯りを置く　← → 輪の上を動かす　↑↓ 評価のばらつき　N 別の評価者　A 自動　R 最初から　S 画像を保存
// （ことばの角度は、この教材で決めたおおよその値。言語・人・調べ方によって場所は変わる）
// ============================================

const WORDS0 = [                         // ★ [ことば, 角度（右が 0°、上が 90°）]。向かい合う 7 組
  ['うれしい', 10], ['わくわく', 35], ['はしゃぐ', 60], ['びっくり', 85], ['きんちょう', 110], ['こわい', 130], ['いらいら', 155],
  ['かなしい', 190], ['しょんぼり', 215], ['たいくつ', 240], ['ねむい', 265], ['ゆったり', 290], ['ほっとする', 310], ['おだやか', 335],
];
const RATERS0 = 30;                      // ★ 合成の評価者の人数
let ang0 = 20, rad0 = 0.85, noise0 = 0.4, seed0 = 1, map0 = null, tm0 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset0(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset0() { ang0 = 20; rad0 = 0.85; noise0 = 0.4; seed0 = 1; tm0 = 0; remap0(); }
function xy0(deg, r) { let a = (deg * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; }
function near0(x, y) {                   // 灯りの場所に近い順のことば（近さ = 向きの近さ cos）
  let r = Math.hypot(x, y); return WORDS0.map((w) => { let p = xy0(w[1], 1); return { w: w[0], c: r < 1e-6 ? 0 : (p[0] * x + p[1] * y) / r }; }).sort((a, b) => b.c - a.c);
}
function panel0(sd, seed) {              // 合成の評価：本当の違い（平面での距離）+ ばらつき を人数分平均する
  rngPush(seed * 977 + 5); let n = WORDS0.length, d = WORDS0.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    let p = xy0(WORDS0[i][1], 1), q = xy0(WORDS0[j][1], 1), t = Math.hypot(p[0] - q[0], p[1] - q[1]), s = 0;
    for (let k = 0; k < RATERS0; k++) s += clampv(t + sd * randn(), 0, 3); d[i][j] = d[j][i] = s / RATERS0;
  }
  rngPop(); return d;
}
function mds0(d) {                       // 古典的多次元尺度構成法：B = −½ J D² J の大きい固有値 2 つ
  let n = d.length, q = d.map((r) => r.map((v) => v * v)), rm = q.map(meanOf), gm = meanOf(rm);
  let e = eigSym(q.map((r, i) => r.map((v, j) => -0.5 * (v - rm[i] - rm[j] + gm))));
  return { p: d.map((_, i) => [0, 1].map((k) => e[k].vec[i] * Math.sqrt(Math.max(0, e[k].val)))), val: e.map((v) => v.val) };
}
function align0(p, t) {                  // 地図は回転と裏返しが決まらない → 本当の場所にいちばん合うように回す（大きさは変えない）
  let best = null; for (let m of [1, -1]) {
    let a = 0, b = 0; p.forEach((u, i) => { let y = u[1] * m; a += u[0] * t[i][0] + y * t[i][1]; b += u[0] * t[i][1] - y * t[i][0]; });
    let h = Math.atan2(b, a), o = p.map((u) => [u[0] * Math.cos(h) - u[1] * m * Math.sin(h), u[0] * Math.sin(h) + u[1] * m * Math.cos(h)]);
    let e = Math.sqrt(meanOf(o.map((u, i) => (u[0] - t[i][0]) ** 2 + (u[1] - t[i][1]) ** 2))); if (!best || e < best.e) best = { o, e };
  }
  return best;
}
function truth0() { let p = WORDS0.map((w) => xy0(w[1], 1)), m = [meanOf(p.map((q) => q[0])), meanOf(p.map((q) => q[1]))]; return p.map((q) => [q[0] - m[0], q[1] - m[1]]); }
function remap0() { let m = mds0(panel0(noise0, seed0)); map0 = align0(m.p, truth0()); map0.val = m.val; }

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000;
  if (autoOn) { tm0 += dt; ang0 = 20 + tm0 * 14; rad0 = 0.78 + 0.14 * Math.sin(tm0 * 0.7); }
  hudTitle('感情の輪：気持ちのことばを、平面に置く', 'マウスを押す 灯りを置く　← → 輪の上を動かす　↑↓ 評価のばらつき ' + fmtN(noise0, 1) + '　N 別の評価者　A 自動　R 最初から　S 保存');
  let R0 = Math.min((height - 260) / 2, width * 0.21), cx = 120 + R0, cy = 138 + R0, [x, y] = xy0(ang0, rad0);
  for (let i = 0; i < 36; i++) { let p = xy0(i * 10, 0.72); glowAt(cx + p[0] * R0, cy - p[1] * R0, R0 * 0.5, moodCol(p[0] * 1.2), 0.05 + 0.07 * (p[1] + 0.72)); }   // 右ほどこはく色、上ほど明るい
  noFill(); stroke(...LINEC); strokeWeight(1); circle(cx, cy, 2 * R0); line(cx - R0, cy, cx + R0, cy); line(cx, cy - R0, cx, cy + R0);
  noteC('覚醒 高い（はっきり起きている）', cx, cy - R0 + 34, DIMC, 13); noteC('覚醒 低い（ぼんやり・しずか）', cx, cy + R0 - 24, DIMC, 13);
  note('不快', cx - R0 + 16, cy - 8, SKYC, 15); noteR('快', cx + R0 - 12, cy - 8, AMBERC, 15);
  let nb = near0(x, y), px = cx + x * R0, py = cy - y * R0;
  for (let w of WORDS0) {
    let p = xy0(w[1], 1), c = Math.max(0, (p[0] * x + p[1] * y) / Math.max(1e-6, Math.hypot(x, y))), k = c ** 6, wx = cx + p[0] * R0 * 0.99, wy = cy - p[1] * R0;
    glowAt(wx, wy, 60, moodCol(p[0]), 0.5 * k); noStroke(); fill(...moodCol(p[0])); circle(wx, wy, 9 + 7 * k);
    textSize(15 + 7 * k); textAlign(p[0] > 0.25 ? LEFT : p[0] < -0.25 ? RIGHT : CENTER, CENTER); fill(...mixCol(DIMC, CREAM, k)); text(w[0], wx + p[0] * 20, wy - p[1] * 22);
  }
  stroke(...CREAM, 70); strokeWeight(2); line(cx, cy, px, py);
  let far = nb[nb.length - 1]; lampCritter(px, py, R0 * 0.26, x, y, t);
  textAlign(LEFT, BASELINE); note('近いことば：' + nb[0].w + '・' + nb[1].w + '　　いちばん遠いことば：' + far.w, 60, height - 44, CREAM, 17);
  // ---- 右：違いの評価だけから作り直した地図
  let gx = cx + R0 + 120, gw = width - gx - 40, r2 = Math.min(gw * 0.33, (height - 330) / 2), mx = gx + gw / 2, my = 160 + r2 * 1.12;
  panelBox(gx, 100, gw, height - 150); note('「どれくらい違う？」の答えだけから作った地図', gx + 20, 128, CREAM, 16);
  noFill(); stroke(...LINEC); circle(mx, my, 2 * r2);
  let tr = truth0(); map0.o.forEach((p, i) => {
    let a = [mx + p[0] * r2, my - p[1] * r2], b = [mx + tr[i][0] * r2, my - tr[i][1] * r2]; noFill(); stroke(...DIMC); strokeWeight(1); circle(b[0], b[1], 11); line(a[0], a[1], b[0], b[1]);
    noStroke(); fill(...moodCol(tr[i][0])); circle(a[0], a[1], 9); let q = xy0(WORDS0[i][1], 1); noStroke(); fill(...CREAM); textSize(12); textAlign(q[0] > 0.3 ? LEFT : q[0] < -0.3 ? RIGHT : CENTER, CENTER); text(WORDS0[i][0], a[0] + q[0] * 13, a[1] - q[1] * 15);
  });
  textAlign(LEFT, BASELINE); let ey = my + r2 + 58, v0 = Math.max(1e-9, map0.val[0]);
  note('● 作り直した場所　○ 植えた場所　ずれの平均 ' + fmtN(map0.e, 2) + '（輪の半径 = 1）', gx + 20, ey, DIMC, 13);
  note('固有値（大きいのは 2 つ = 平面でほぼ足りる）', gx + 20, ey + 28, DIMC, 13);
  for (let i = 0; i < 8; i++) { let h = 46 * clampv(map0.val[i] / v0, 0, 1); noStroke(); fill(...(i < 2 ? AMBERC : LILAC)); rect(gx + 24 + i * 34, ey + 88 - h, 22, Math.max(1.5, h), 3); }
  note('合成の評価データ（' + RATERS0 + ' 人）', gx + 20, ey + 116, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function put0() { let R0 = Math.min((height - 260) / 2, width * 0.21), x = (mouseX - 120 - R0) / R0, y = -(mouseY - 138 - R0) / R0, r = Math.hypot(x, y); if (r > 1.25) return; ang0 = (Math.atan2(y, x) * 180) / Math.PI; rad0 = clampv(r, 0.05, 1); autoOn = false; }
function mousePressed() { put0(); }
function mouseDragged() { put0(); }
function keyPressed() {
  if (commonKey('circumplex', reset0)) return false;
  if (key === LEFT_ARROW) { ang0 += 5; autoOn = false; }
  if (key === RIGHT_ARROW) { ang0 -= 5; autoOn = false; }
  if (key === UP_ARROW) { noise0 = Math.min(3, noise0 + 0.2); remap0(); }
  if (key === DOWN_ARROW) { noise0 = Math.max(0, noise0 - 0.2); remap0(); }
  if (key === 'n' || key === 'N') { seed0++; remap0(); }
  return false;
}

// やってみよう
// 1. 灯りを「きんちょう」と「わくわく」の間に置こう。快・不快の軸で反対でも、共通しているのは何？
// 2. ↑ でばらつきを大きくすると、地図はどう崩れる？　輪のかたちは、いつまで残る？
// 3. ★ WORDS0 に自分のことばを足そう（反対のことばも 180° 向かいに）。置き場所は、となりの人と同じ？
// 4. 「なつかしい」は輪のどこに置く？　1 か所に決まらないことばがあれば、02 へ

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let n = WORDS0.length;
  check('ことばは 7 組で、どの組も平面の反対側にある', n === 14 && WORDS0.slice(0, 7).every((w, i) => { let p = xy0(w[1], 1), q = xy0(WORDS0[i + 7][1], 1); return near(p[0] + q[0], 0, 1e-9) && near(p[1] + q[1], 0, 1e-9); }));
  check('平面の座標から測り直した角度が、表の角度と同じ', WORDS0.every((w) => { let p = xy0(w[1], 0.7), a = (Math.atan2(p[1], p[0]) * 180) / Math.PI; return near((a + 360) % 360, w[1], 1e-6); }));
  check('ことばの真上に置くと、いちばん近いのはそのことば、いちばん遠いのは反対のことば', WORDS0.every((w, i) => { let p = xy0(w[1], 0.8), q = near0(p[0], p[1]); return q[0].w === w[0] && q[n - 1].w === WORDS0[(i + 7) % n][0]; }));
  let t = truth0(), m0 = mds0(panel0(0, 1)), a0 = align0(m0.p, t);
  check('ばらつき 0 なら、違いの表だけから地図がぴったりもどる（回転と裏返しをのぞく）', a0.e < 1e-6);
  check('固有値は 2 つだけが大きく、残りは 0（平面で足りる）', m0.val[1] > 1 && Math.abs(m0.val[2]) < 1e-6);
  let a1 = align0(mds0(panel0(0.4, 1)).p, t), a2 = align0(mds0(panel0(3, 1)).p, t);
  check('ばらつき 0.4・30 人でも、ずれは輪の半径の 1/5 より小さい', a1.e > 1e-4 && a1.e < 0.2);
  check('ばらつきが大きいほど、地図は崩れる', a2.e > 2 * a1.e);
  check('同じ種なら、同じ評価', intHash(panel0(0.4, 3)) === intHash(panel0(0.4, 3)) && intHash(panel0(0.4, 3)) !== intHash(panel0(0.4, 4)));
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
// ---- 灯りの生きもの（ちょうちんのような体。顔の表情ではなく、灯りの色・明るさ・体ののびで気分を表す：この教材の決めごと）
function lampCritter(x, y, s, v, a, t, col) {   // s 大きさ、v 快・不快（−1〜1）、a 覚醒（−1〜1）、t 時刻
  let k = 0.5 + 0.5 * clampv(a, -1, 1), hop = Math.abs(Math.sin(t * (1.5 + 2 * k))) * s * 0.16 * k, st = 1 + 0.12 * (k - 0.5) + 0.03 * Math.sin(t * (1.5 + 3 * k)), c = col || moodCol(clampv(v, -1, 1));
  let yy = y - hop; glowAt(x, yy, s * (1.1 + 0.7 * k), c, 0.25 + 0.35 * k);
  noStroke(); fill(16, 12, 34, 90); ellipse(x, y + s * 0.56, s * (0.8 - 0.2 * (hop / s)), s * 0.12);
  fill(...mixCol(c, [255, 255, 255], 0.15)); ellipse(x, yy, s * 0.86 / st, s * st);
  stroke(...mixCol(c, NIGHT, 0.35)); strokeWeight(Math.max(1, s * 0.012)); noFill();
  for (let i = -1; i <= 1; i++) ellipse(x, yy, (s * 0.86 / st) * Math.abs(i * 0.5 + 0.001), s * st * 0.98);
  noStroke(); fill(...mixCol(c, NIGHT, 0.6)); rect(x - s * 0.17, yy - s * st * 0.55, s * 0.34, s * 0.09, 3); rect(x - s * 0.15, yy + s * st * 0.46, s * 0.3, s * 0.08, 3);
  fill(40, 28, 56); circle(x - s * 0.14, yy - s * 0.02, s * 0.075); circle(x + s * 0.14, yy - s * 0.02, s * 0.075);
}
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
function eigSym(m) {                     // 対称行列の固有値と固有ベクトル（ヤコビ法）→ 大きい順の [{ val, vec }, …]
  let n = m.length, a = m.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: v.map((u) => u[i]) })).sort((p, q) => q.val - p.val);
}
function normCdf(z) {                    // 標準正規分布の累積確率（誤差 1.5e-7 以下の近似式）
  let t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
