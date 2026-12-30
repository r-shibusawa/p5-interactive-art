// ============================================
// 05 目でさがす ─ 朱色の丸はどこ？ 色だけちがうと、数がふえてもすぐ見つかる。色と形の組み合わせだと、数に比例して時間がかかる。
// 逐次打ち切りの模型：1 個 s 秒で順に調べ、見つけたら止まる。「ある」とき平均 (n + 1)/2 個、「ない」とき n 個 → 傾きの比は 1 : 2。
// 合成の利用者の時間に直線をあてはめて、植えつけた s を取りもどす。
// 組み合わせでも速く見つかる例外はある。手がかり（色が同じものだけを調べる）を入れると、傾きは 2 つとも半分になる。
// 1 色だけ　2 組み合わせ　3 組み合わせ + 手がかり　← → 個数　Z ある / ない　N 別の絵　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const EACH05 = 0.05;                       // ★ 1 個を調べる時間 s [秒]
const BASE05 = 0.45, WOB05 = 0.06;         // ★ 調べるほかにかかる時間と、ばらつき [秒]
const SIZES05 = [8, 16, 24, 32, 40];
const MODE05 = ['色だけちがう', '組み合わせ', '組み合わせ + 手がかり'];
let mode05, num05, has05, seed05, clock05, pic05, data05, fits05;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { mode05 = 1; num05 = 24; has05 = true; seed05 = 1; clock05 = 0; data05 = MODE05.map((_, m) => runs05(m, 40, 5, EACH05)); fits05 = data05.map(fitBoth05); newPic05(); }
function makePic05(m, n, has, seed) {      // 絵を 1 枚：朱の丸 = ねらい。色だけ → まわりは水色の丸。組み合わせ → 朱の四角と水色の丸が半分ずつ
  rngPush(5000 + seed * 13 + m); let cells = Array.from({ length: 60 }, (_, i) => i); for (let i = 59; i > 0; i--) { let j = rndInt(i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]; } let a = [], half = Math.floor(n / 2);
  for (let i = 0; i < n; i++) { let c = cells[i], goal = has && i === 0, red = m ? i % 2 === 0 : false; a.push({ u: ((c % 10) + 0.5 + 0.44 * (rnd() - 0.5)) / 10, v: (Math.floor(c / 10) + 0.5 + 0.44 * (rnd() - 0.5)) / 6, red: goal || red, round: goal || !red, goal }); }
  let ord = Array.from({ length: n }, (_, i) => i); if (m === 2) ord = ord.filter((i) => a[i].red); for (let i = ord.length - 1; i > 0; i--) { let j = rndInt(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; } if (m === 0) ord = has ? [0] : []; let k = has ? ord.indexOf(0) + 1 : ord.length; rngPop(); return { items: a, ord, looks: k, half };   // ord = 目を動かす順、looks = 調べる個数
}
function runs05(m, reps, seed, s) {        // 合成の試行：{ n, has, t } の列
  rngPush(1205 + seed * 7 + m); let r = []; for (let n of SIZES05) for (let has of [true, false]) for (let i = 0; i < reps; i++) { let pool = m === 0 ? 0 : m === 1 ? n : n / 2, k = has ? (pool ? 1 + rndInt(pool) : 1) : pool; r.push({ n, has, t: BASE05 + s * k + WOB05 * randn() }); } rngPop(); return r;
}
function fitBoth05(d) { return [true, false].map((h) => { let q = d.filter((r) => r.has === h); return fitLine(q.map((r) => r.n), q.map((r) => r.t)); }); }   // ある・ない、それぞれの直線
function newPic05() { pic05 = makePic05(mode05, num05, has05, seed05); clock05 = 0; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, slow = 2.5; clock05 += dt / slow; let need = 0.25 + EACH05 * pic05.looks; if (clock05 > need + 0.55) { seed05++; if (autoOn) { let k = seed05 % 6; mode05 = [0, 0, 1, 1, 2, 2][k]; has05 = k % 2 === 0; num05 = SIZES05[(seed05 * 2) % 5]; } newPic05(); need = 0.25 + EACH05 * pic05.looks; }
  kamiBg(); hudTitle('目でさがす', '1〜3 さがし方　← → 個数　Z ある / ない　N 別の絵　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 92, w = width * 0.56, h = height - 134; frameBox(x, y, w, h, MODE05[mode05] + '　' + num05 + ' 個　朱色の丸は' + (has05 ? 'ある' : 'ない'));
  let k = clampv(Math.floor((clock05 - 0.25) / EACH05), -1, pic05.looks), px = (q) => x + 20 + q.u * (w - 40), py = (q) => y + 40 + q.v * (h - 100), done = clock05 >= need, sz = Math.min(34, w / 22); if (clock05 < 0.25) k = -1;
  let tr = pic05.ord.slice(0, Math.max(0, Math.min(k + 1, pic05.looks))); stroke(...KIN, 150); strokeWeight(2); if (mode05) polyline(tr.map((i) => [px(pic05.items[i]), py(pic05.items[i])]));
  pic05.items.forEach((q, i) => { let X = px(q), Y = py(q), c = q.red ? SHU : [74, 160, 188], old = mode05 && tr.includes(i); if (old) { noStroke(); fill(...KIN, 46); ellipse(X, Y, sz * 1.9, sz * 1.9); } noStroke(); fill(...c); if (q.round) ellipse(X, Y, sz, sz); else rect(X - sz * 0.45, Y - sz * 0.45, sz * 0.9, sz * 0.9, 3); });
  if (mode05 && tr.length && !done) { let q = pic05.items[tr[tr.length - 1]]; noFill(); stroke(...INK); strokeWeight(3); ellipse(px(q), py(q), sz * 1.9, sz * 1.9); } if (has05 && (done || (mode05 === 0 && clock05 > 0.25))) { let q = pic05.items[0]; noFill(); stroke(...OKC); strokeWeight(4); ellipse(px(q), py(q), sz * 2.1, sz * 2.1); }
  say(done ? (has05 ? 'あった！' : 'なかった') + '　調べた数 ' + pic05.looks : mode05 ? '調べた数 ' + tr.length : '全体をいちどに見る', x + 20, y + h - 18, done ? OKC : INK, 17); say(slow + ' 倍ゆっくり', x + w - 16, y + h - 18, DIMC, 13, RIGHT); side05(x + w + 24, y, width - w - 104, h); autoBadge(); drawSelfTest();
}
function side05(x, y, w, h) {
  panelBox(x, y, w, h); let g = { x: x + 52, y: y + 58, w: w - 72, h: h * 0.44, x0: 0, x1: 44, y0: 0, y1: 2.8 }, f = fits05[mode05], bx = x + 18; say('合成の 400 回：個数と時間（' + MODE05[mode05] + '）', bx, y + 28, INK, 15); plotAxes(g, '個数 n', '時間 [秒]', SIZES05, [0, 1, 2]);
  data05[mode05].forEach((r, i) => { noStroke(); fill(...(r.has ? SHU : AOI), 70); ellipse(gX(g, r.n + (r.has ? -0.7 : 0.7) + ((i % 9) - 4) * 0.08), gY(g, r.t), 5, 5); }); f.forEach((q, j) => { stroke(...(j ? AOI : SHU)); strokeWeight(3); line(gX(g, 4), gY(g, q.a + 4 * q.b), gX(g, 43), gY(g, q.a + 43 * q.b)); }); legend(g.x + 12, g.y + 16, [[AOI, 'ない'], [SHU, 'ある']]);
  let q = g.y + g.h + 62; say('あてはめた傾き [ミリ秒/個]', bx, q, INK, 15); MODE05.forEach((s, m) => { let yy = q + 12 + m * 46, a = fits05[m][0].b, b = fits05[m][1].b; say(m + 1 + ' ' + s, bx, yy + 15, m === mode05 ? SHU : INK, 14); hbar(bx, yy + 21, w - 170, 8, a / 0.055, SHU); hbar(bx, yy + 31, w - 170, 8, b / 0.055, AOI); say('ある ' + fmtN(a * 1000, 1) + '　ない ' + fmtN(b * 1000, 1), x + w - 16, yy + 15, DIMC, 13, RIGHT); if (m) say('比 ' + fmtN(b / a, 2), x + w - 16, yy + 36, INK, 14, RIGHT); });
  sayBox(['傾きはほぼ 0。数がふえても、時間は変わらない。', '「ない」と言うには、全部を調べる。だから傾きは 2 倍。植えつけた ' + EACH05 * 1000 + ' ミリ秒/個がもどる。', '朱色のものだけを調べれば、半分ですむ。本当の人でも、組み合わせなのに速い例外が知られている。'][mode05], bx, q + 170, w - 36, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('visual_search', restart05)) return false;
  if (key >= '1' && key <= '3') mode05 = +key - 1; else if (key === LEFT_ARROW) num05 = Math.max(8, num05 - 8); else if (key === RIGHT_ARROW) num05 = Math.min(40, num05 + 8); else if (key === 'z' || key === 'Z') has05 = !has05; else if (key === 'n' || key === 'N') seed05++; else return false;
  autoOn = false; newPic05(); return false;
}

// やってみよう
// 1. 2 で、自分の目でも朱色の丸をさがそう。輪（合成の目）とどちらが速い？
// 2. 「ない」と答えるほうが時間がかかるのは、なぜ？ 調べた数を見よう。
// 3. 大事な知らせを目立たせるには、色・形・動きのどれを、いくつ使う？ 色が見分けにくい人にも伝わる？
// 4. ★ EACH05 を 0.02 にすると、2 つの直線の傾きは？ 比は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let f = [0, 1, 2].map((m) => fitBoth05(runs05(m, 400, 90, EACH05))); check('色だけちがうとき、傾きはほぼ 0（1 個 1 ミリ秒より小さい）', Math.abs(f[0][0].b) < 0.001 && Math.abs(f[0][1].b) < 0.001); check('組み合わせ：「ない」の傾きから、植えつけた s がもどる（3 % 以内）', near(f[1][1].b / EACH05, 1, 0.03)); check('組み合わせ：「ある」と「ない」の傾きの比は、およそ 1 : 2', near(f[1][1].b / f[1][0].b, 2, 0.25)); check('手がかりを入れると、傾きは 2 つとも約半分。比は 1 : 2 のまま', near(f[2][1].b / f[1][1].b, 0.5, 0.03) && near(f[2][0].b / f[1][0].b, 0.5, 0.08) && near(f[2][1].b / f[2][0].b, 2, 0.3));
  let z = fitBoth05(runs05(1, 400, 91, 0)); check('植えつけた s を 0 にすると、組み合わせでも傾きは消える', z.every((q) => Math.abs(q.b) < 0.001)); let ok = true; for (let s = 0; s < 30; s++) for (let m of [0, 1, 2]) for (let has of [true, false]) for (let n of [8, 24, 40]) { let p = makePic05(m, n, has, s), g = p.items.filter((q) => q.red && q.round).length; if (g !== (has ? 1 : 0) || p.items.length !== n || (m && !has && p.looks !== p.ord.length)) ok = false; } check('絵の中の朱色の丸は、「ある」なら 1 つだけ、「ない」なら 0', ok);
  let c = 0; for (let s = 0; s < 1500; s++) c += makePic05(1, 24, true, s).looks; check('「ある」絵で調べる数の平均は (n + 1) ÷ 2', near(c / 1500, 12.5, 0.8)); let v = (s) => intHash([runs05(1, 20, s, EACH05).map((r) => r.t)]); check('同じ種なら同じ結果、別の種なら別の結果', v(3) === v(3) && v(3) !== v(4)); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 直線のあてはめ（最小二乗法）と正規分布
function fitLine(xs, ys) {               // y ≒ a + b·x → { a, b, r2 }
  let mx = meanOf(xs), my = meanOf(ys), sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < xs.length; i++) { let u = xs[i] - mx, v = ys[i] - my; sxy += u * v; sxx += u * u; syy += v * v; }
  let b = sxx > 0 ? sxy / sxx : 0; return { a: my - b * mx, b, r2: sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0 };
}
function sdOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length > 1 ? Math.sqrt(s / (a.length - 1)) : 0; }
function quantOf(a, q) { let b = Array.from(a).sort((x, y) => x - y), i = clampv(q, 0, 1) * (b.length - 1), k = Math.floor(i); return b.length ? b[k] + (i - k) * (b[Math.min(b.length - 1, k + 1)] - b[k]) : 0; }
// ---- 結果が毎回同じかを見る、数の列のハッシュ
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
