// ============================================
// 12 人が変わると当たらない ─ からだの信号（心拍・皮ふの電気・呼吸）から「しずかな場面」か「起きぐあいの高い場面」かをあてる。
// 同じ人の別の記録ならよく当たる。でも、はじめての人では下がる。ふだんの値が、人によってちがうから。
// 1 同じ人の記録で学ぶ　2 はじめての人　3 はじめての人 + 個人の基準で直す　← → 人をえらぶ　↑↓ 個人差の大きさ　N 別の 10 人　A 自動　R 最初から　S 保存
// （合成の信号。あてているのは場面の「起きぐあい」で、気持ちの種類ではない。あて方は k 近傍法：近い 5 つの多数決）
// ============================================

const NPER12 = 10, NTRY12 = 40;          // ★ 合成の人の数、1 人の記録の数（半分ずつ 2 つの場面）
const BASE12 = [70, 6, 15], SPREAD12 = [9, 1.9, 2.4], RISE12 = [9, 1.5, 2.6], NOISE12 = [5, 0.8, 1.5];   // 心拍 [回/分]、皮ふ [μS]、呼吸 [回/分] の ふだん・個人差・上がり方・1 回ごとのゆれ
const COL12 = [[255, 192, 96], [255, 134, 116], [150, 204, 242], [190, 160, 232], [150, 224, 180], [255, 170, 200], [240, 230, 140], [130, 200, 200], [230, 150, 90], [170, 180, 255]];
const MODE12 = ['同じ人の別の記録', 'はじめての人', 'はじめての人 + 個人の基準'];
let data12 = null, acc12 = [], mode12 = 0, who12 = 0, gap12 = 1, seed12 = 1, tm12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset12() { mode12 = 0; who12 = 0; gap12 = 1; seed12 = 1; tm12 = 0; build12(); }
function build12() { data12 = people12(seed12, gap12); acc12 = [0, 1, 2].map((m) => judge12(data12, m)); }
function people12(seed, gap) {           // 10 人分の合成の信号。rest は「何もしていないとき」の 12 回（基準を作るためだけに使う）
  rngPush(seed * 419 + 12); let all = [];
  for (let p = 0; p < NPER12; p++) {
    let mu = BASE12.map((b, k) => b + gap * SPREAD12[k] * clampv(randn(), -2, 2)), up = RISE12.map((r) => r * rndRange(0.75, 1.25)), one = (s) => mu.map((m, k) => m + s * up[k] + NOISE12[k] * randn()), rest = [], tr = [];
    for (let i = 0; i < 12; i++) rest.push(one(0)); for (let i = 0; i < NTRY12; i++) tr.push({ p, y: i % 2, half: i < NTRY12 / 2 ? 0 : 1, x: one(i % 2) });
    let m0 = [0, 1, 2].map((k) => meanOf(rest.map((r) => r[k]))), s0 = [0, 1, 2].map((k) => Math.sqrt(varOf(rest.map((r) => r[k])) + 1e-9)); for (let e of tr) e.z = e.x.map((v, k) => (v - m0[k]) / s0[k]); all.push(...tr);
  }
  rngPop(); return all;
}
function scaler12(tr, f) { let m = [0, 1, 2].map((k) => meanOf(tr.map((e) => e[f][k]))), s = [0, 1, 2].map((k) => Math.sqrt(varOf(tr.map((e) => e[f][k])) + 1e-9)); return (e) => e[f].map((v, k) => (v - m[k]) / s[k]); }
function knn12(tr, te, f) {              // 近い 5 つの多数決（単位をそろえるために、学習データの平均と標準偏差でわる）
  let sc = scaler12(tr, f), T = tr.map((e) => ({ y: e.y, q: sc(e) })); return te.map((e) => { let q = sc(e), best = []; for (let t of T) { let d = (t.q[0] - q[0]) ** 2 + (t.q[1] - q[1]) ** 2 + (t.q[2] - q[2]) ** 2; if (best.length < 5 || d < best[4][0]) { best.push([d, t.y]); best.sort((a, b) => a[0] - b[0]); if (best.length > 5) best.pop(); } } return sumOf(best.map((b) => b[1])) >= 3 ? 1 : 0; });
}
function judge12(all, m) {               // 1 人ずつ：前半か他人で学び、その人の後半をあてる → 正しい割合と、1 回ごとの答え
  let o = { by: [], ans: [] }; for (let p = 0; p < NPER12; p++) { let te = all.filter((e) => e.p === p && e.half === 1), tr = m === 0 ? all.filter((e) => e.p === p && e.half === 0) : all.filter((e) => e.p !== p), a = knn12(tr, te, m === 2 ? 'z' : 'x'); o.ans.push(te.map((e, i) => ({ e, ok: a[i] === e.y }))); o.by.push(meanOf(te.map((e, i) => (a[i] === e.y ? 1 : 0)))); } o.all = meanOf(o.by); return o;
}

function draw() {
  duskBg(); let t = millis() / 1000; if (autoOn) { tm12 += frameDt(); if (tm12 > 3.6) { tm12 = 0; mode12 = (mode12 + 1) % 3; if (!mode12) who12 = (who12 + 3) % NPER12; } }
  hudTitle('人が変わると当たらない：からだの信号と、個人差', '1〜3 学び方（' + MODE12[mode12] + '）　← → 人 ' + (who12 + 1) + '　↑↓ 個人差の大きさ ' + fmtN(gap12, 1) + '　N 別の 10 人　A 自動　R 最初から　S 保存');
  let f = mode12 === 2 ? 'z' : 'x', w = width * 0.5, g = { x: 84, y: 124, w: w - 60, h: height - 124 - 220, x0: 0, x1: 1, y0: 0, y1: 1 }, xs = data12.map((e) => e[f][0]), ys = data12.map((e) => e[f][1]), pad = (a) => { let lo = Math.min(...a), hi = Math.max(...a), d = (hi - lo) * 0.06; return [lo - d, hi + d]; }; [g.x0, g.x1] = pad(xs); [g.y0, g.y1] = pad(ys);
  let tk = (a, b, n) => { let o = []; for (let i = 0; i <= n; i++) o.push(Math.round(a + ((b - a) * (i + 0.5)) / (n + 1))); return [...new Set(o)]; }; plotAxes(g, mode12 === 2 ? '心拍（自分のふだんから、何個分のゆれだけ高いか）' : '心拍 [回/分]', mode12 === 2 ? '皮ふの電気（自分のふだんとの差）' : '皮ふの電気 [μS]', tk(g.x0, g.x1, 4), tk(g.y0, g.y1, 3));
  let use = (e) => (mode12 === 0 ? e.p === who12 && e.half === 0 : e.p !== who12); for (let e of data12) { if (e.p === who12 && e.half === 1) continue; let x = gX(g, e[f][0]), y = gY(g, e[f][1]), a = use(e) ? 210 : 40; if (e.y) { noStroke(); fill(...COL12[e.p], a); circle(x, y, 9); } else { noFill(); stroke(...COL12[e.p], a); strokeWeight(1.8); circle(x, y, 8); } }
  for (let q of acc12[mode12].ans[who12]) { let x = gX(g, q.e[f][0]), y = gY(g, q.e[f][1]); glowAt(x, y, 20, q.ok ? OKC : BADC, 0.55); if (q.e.y) { noStroke(); fill(...CREAM); circle(x, y, 12); } else { noFill(); stroke(...CREAM); strokeWeight(2.5); circle(x, y, 11); } if (!q.ok) { stroke(...BADC); strokeWeight(3); line(x - 9, y - 9, x + 9, y + 9); line(x - 9, y + 9, x + 9, y - 9); } }
  let ly = g.y + g.h + 60; note('● 起きぐあいの高い場面　○ しずかな場面　色 = 人（うすい点は、学ぶのに使っていない）', 60, ly, DIMC, 13); note('白 = あてる記録（人 ' + (who12 + 1) + ' の後半 20 回）。緑の光 = 当たり、× = はずれ', 60, ly + 22, CREAM, 14);
  note(['その人自身の前半 20 回で学ぶ。ふだんの値を知っているので、よく当たる', 'ほかの 9 人で学ぶ。この人のふだんの値が、ほかの人の「高い」に見えてしまうことがある', '「何もしていないとき」の 12 回を使い、自分のふだんとの差に直す。点が 2 つの山にまとまる'][mode12], 60, ly + 52, AMBERC, 14); note('基準を作るには、その人の協力と時間がいる。はかる前に、同意が必要', 60, ly + 76, DIMC, 13);
  // ---- 右：3 つの学び方の成績
  let x0 = w + 80, rw = width - x0 - 40; acc12.forEach((a, m) => { let y = 116 + m * 52, on = m === mode12; note(m + 1 + ' ' + MODE12[m], x0, y + 8, on ? CREAM : DIMC, on ? 16 : 14); noStroke(); fill(...LINEC); rect(x0, y + 16, rw, 14, 7); fill(...[OKC, CORAL, AMBERC][m], on ? 255 : 130); rect(x0, y + 16, rw * a.all, 14, 7); noteR(Math.round(100 * a.all) + ' %', x0 + rw, y + 8, on ? CREAM : DIMC, 17); }); let cx = x0 + rw * 0.5; stroke(...CREAM, 160); strokeWeight(1.5); drawingContext.setLineDash([4, 5]); line(cx, 126, cx, 254); drawingContext.setLineDash([]); noteC('当てずっぽう 50 %', cx, 272, DIMC, 12);
  // ---- 右下：人ごと
  let y3 = 318, rh = Math.min(38, (height - y3 - 70) / NPER12); note('人ごとの当たり方（緑 1・さんご 2・こはく 3）', x0, y3 - 12, CREAM, 14); for (let p = 0; p < NPER12; p++) { let y = y3 + p * rh, sel = p === who12; if (sel) { noStroke(); fill(255, 255, 255, 26); rect(x0 - 8, y, rw + 16, rh, 8); } lampCritter(x0 + 12, y + rh * 0.48, rh * 0.62, 0, sel ? 0.8 : -0.8, sel ? t : 0, COL12[p]); note('人 ' + (p + 1), x0 + 34, y + rh * 0.62, sel ? CREAM : DIMC, 13); let X = (v) => x0 + 90 + (rw - 100) * v; stroke(...LINEC); strokeWeight(2); line(X(0), y + rh / 2, X(1), y + rh / 2); acc12.forEach((a, m) => { noStroke(); fill(...[OKC, CORAL, AMBERC][m], m === mode12 ? 255 : 120); circle(X(a.by[p]), y + rh / 2 + (m - 1) * 5, m === mode12 ? 12 : 8); }); }
  noteC('0 %', x0 + 90, y3 + rh * NPER12 + 14, DIMC, 12); noteC('100 %', x0 + rw - 14, y3 + rh * NPER12 + 14, DIMC, 12); autoBadge(); drawSelfTest();
}
function mousePressed() { who12 = (who12 + 1) % NPER12; autoOn = false; }
function keyPressed() {
  if (commonKey('person_dependence', reset12)) return false;
  if (/^[1-3]$/.test(key)) { mode12 = +key - 1; autoOn = false; }
  if (key === LEFT_ARROW) { who12 = (who12 + NPER12 - 1) % NPER12; autoOn = false; }
  if (key === RIGHT_ARROW) { who12 = (who12 + 1) % NPER12; autoOn = false; }
  if (key === UP_ARROW) { gap12 = Math.min(3, Math.round(gap12 * 5 + 1) / 5); build12(); }
  if (key === DOWN_ARROW) { gap12 = Math.max(0, Math.round(gap12 * 5 - 1) / 5); build12(); }
  if (key === 'n' || key === 'N') { seed12++; build12(); }
  return false;
}

// やってみよう
// 1. 2 番の学び方で、いちばん当たらない人をさがそう。その人のふだんの値は、ほかの人とどうちがう？
// 2. ↓ で個人差を 0 にすると、2 番の成績はどうなる？　↑ で大きくすると？
// 3. 「95 % 当たる装置です」と書いてあったら、1〜3 のどの学び方で調べた数か、聞いてみよう
// 4. ★ 個人の基準がまちがっていた（きんちょうしたまま測った）ら？　rest の one(0) を one(0.5) にしてためそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = [[], [], []], z = [[], [], []]; for (let s = 1; s <= 4; s++) { let d = people12(s, 1), e = people12(s, 0); for (let m = 0; m < 3; m++) { a[m].push(judge12(d, m).all); if (m < 2) z[m].push(judge12(e, m).all); } } let [w, n, c] = a.map(meanOf);
  check('同じ人の別の記録なら、9 割以上当たる', w > 0.9 && w <= 1); check('はじめての人では、はっきり下がる（12 ポイント以上）', n < w - 0.12); check('それでも、当てずっぽう（50 %）よりは当たる', n > 0.58);
  check('個人の基準で直すと、はじめての人でも上がる（8 ポイント以上）', c > n + 0.08); check('個人差を 0 にすると、はじめての人でも同じ人とほぼ同じくらい当たる', Math.abs(meanOf(z[0]) - meanOf(z[1])) < 0.05 && meanOf(z[1]) > 0.9);
  let d = people12(1, 1), t = d.filter((e) => e.p === 3 && e.half === 1), r = d.filter((e) => e.p !== 3); check('学ぶデータに、あてる記録は 1 つも入っていない。場面は半分ずつ', d.length === 400 && t.length === 20 && r.length === 360 && sumOf(t.map((e) => e.y)) === 10 && !r.some((e) => t.includes(e)));
  check('同じ種なら、同じ 10 人', intHash(d.map((e) => e.x)) === intHash(people12(1, 1).map((e) => e.x)) && intHash(d.map((e) => e.x)) !== intHash(people12(2, 1).map((e) => e.x))); reportSelfTest();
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
