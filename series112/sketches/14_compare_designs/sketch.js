// ============================================
// 14 作る前に比べる ─ 注文の画面を 3 案。合成の利用者 200 人に、同じ注文を 1 回 12 件ずつしてもらい、時間と誤りの分布を比べる。
// 1 案「全部を 1 枚」小さいボタン 12 個　2 案「種類 → 品」大きいボタンで 2 段　3 案「よく出る 4 つ」+「ほか」
// 1 件の時間 = 考える + さがす（場所を知らなければ順に見る）+ 指す（フィッツの式）。押しまちがえたら、もどってやり直す。
// 利用者ごとに、見る速さ・指す速さ・場所を知っている割合・急ぎ方がちがう。品の人気のかたより、すべての数は、この教材で決めた模型。
// 模型の利用者は、模型に入れたことしか教えてくれない。最後は本物の人に使ってもらう。
// ← → 人気のかたより　↑↓ 場所を知っている人の多さ　Z 同じ案どうし（確かめ）　N 別の 200 人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const FOLK14 = 200, ORDER14 = 12;
const FOOD14 = ['そば', 'うどん', 'カレー', 'ラーメン', '親子丼', '天丼', 'サラダ', 'みそ汁', '冷やっこ', 'お茶', 'コーヒー', 'ジュース'];
const PLAN14 = [['全部を 1 枚', 40], ['種類 → 品', 92], ['よく出る 4 つ + ほか', 92]];   // ★ [案の名前, ボタンの幅]
const KIND14 = [['めん・ご飯', [0, 1, 2, 3]], ['丼・サラダ', [4, 5, 6, 7]], ['小皿・飲み物', [8, 9, 10, 11]]];
let skew14, know14, same14, seed14, crew14, sum14, clock14, demo14;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { skew14 = 1.5; know14 = 0.4; same14 = false; seed14 = 1; demo14 = 0; renew14(); }
function popular14(s) { let w = FOOD14.map((_, i) => Math.pow(i + 1, -s)), t = sumOf(w); return w.map((v) => v / t); }     // 人気：i 番目の品は (i + 1)^(−s) に比例
function folk14(seed, n, know) { rngPush(1214 + seed * 23); let a = []; for (let i = 0; i < n; i++) a.push({ think: 0.45 * Math.exp(0.25 * randn()), look: 0.3 * Math.exp(0.35 * randn()), b: 0.17 * Math.exp(0.2 * randn()), hurry: 1.0 * Math.exp(0.2 * randn()), know: clampv(know + 0.25 * randn(), 0, 1) }); rngPop(); return a; }   // 合成の利用者
function press14(p, w, n, spot, D, z1, z2, second) {   // ボタン n 個の中から spot 番目をさがして押す → { t, bad }
  let look = p.look * (z1 < p.know ? 1 : spot + 1), t = p.think * (second ? 0.4 : 1) + look + p.b * Math.log2(D / (p.hurry * w) + 1), miss = 2 * (1 - phiCdf(4.1327 / 2 / p.hurry)); return { t, bad: z2 < miss };
}
function order14(plan, p, item, z) {       // 1 件の注文 → { t, bad }。z = 一様乱数 4 個（3 つの案で同じものを使う）
  let w = PLAN14[plan][1], one = (n, s, D, a, b, second) => { let r = press14(p, w, n, s, D, a, b, second); return r.bad ? { t: r.t + 1.2 + press14(p, w, n, s, D, 0, 1).t, bad: 1 } : { t: r.t, bad: 0 }; }; if (plan === 0) return one(12, item, 260, z[0], z[1]);
  let q = plan === 1 ? [one(3, Math.floor(item / 4), 220, z[0], z[1]), one(4, item % 4, 200, z[2], z[3], true)] : item < 4 ? [one(5, item, 220, z[0], z[1])] : [one(5, 4, 220, z[0], z[1]), one(8, item - 4, 220, z[2], z[3], true)]; return { t: sumOf(q.map((r) => r.t)) + 0.2 * (q.length - 1), bad: sumOf(q.map((r) => r.bad)) };
}
function trial14(seed, n, skew, know, plans) {   // 全員に全部の案を使ってもらう → 案ごとに { t: 人ごとの平均の時間, e: 人ごとの誤りの割合 }
  let crew = folk14(seed, n, know), P = popular14(skew), out = plans.map(() => ({ t: [], e: [] })); rngPush(5200 + seed * 29); for (let p of crew) { let T = plans.map(() => 0), E = plans.map(() => 0); for (let k = 0; k < ORDER14; k++) { let u = rnd(), it = 0; while (it < 11 && u >= P[it]) u -= P[it++]; let z = [rnd(), rnd(), rnd(), rnd()]; plans.forEach((d, i) => { let r = order14(d, p, it, z); T[i] += r.t / ORDER14; E[i] += r.bad / ORDER14; }); } plans.forEach((_, i) => { out[i].t.push(T[i]); out[i].e.push(E[i]); }); } rngPop(); return out;
}
function paired14(a, b) { let d = a.map((v, i) => v - b[i]), m = meanOf(d), se = sdOf(d) / Math.sqrt(d.length); return { m, lo: m - 1.97 * se, hi: m + 1.97 * se }; }   // 同じ人どうしの差と、95 % の区間
function plansNow14() { return same14 ? [0, 0, 0] : [0, 1, 2]; }
function renew14() { sum14 = trial14(seed14, FOLK14, skew14, know14, plansNow14()); clock14 = 0; crew14 = folk14(seed14, FOLK14, know14); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock14 += dt; if (autoOn && clock14 > 13) { demo14++; skew14 = [1.5, 2.5, 0, 0.5][demo14 % 4]; know14 = [0.4, 0.2, 0.1, 0.9][demo14 % 4]; seed14++; renew14(); } let n = Math.min(FOLK14, Math.floor(8 + clock14 * 45));
  kamiBg(); hudTitle('作る前に比べる', '← → 人気のかたより　↑↓ 場所を知っている人　Z 同じ案どうし　N 別の 200 人　A 自動　R はじめから　S 画像を保存'); let w = (width - 80 - 40) / 3, h1 = height * 0.42; for (let i = 0; i < 3; i++) phone14(i, 40 + i * (w + 20), 90, w, h1); let y2 = 90 + h1 + 20, w2 = width * 0.6; spread14(40, y2, w2, height - y2 - 40, n); verdict14(40 + w2 + 24, y2, width - w2 - 104, height - y2 - 40); autoBadge(); drawSelfTest();
}
function phone14(i, x, y, w, h) {          // 1 つの案の画面と、いま使っている人
  let d = plansNow14()[i], pl = PLAN14[d], T = 2.6, who = Math.floor(clock14 / T), P = popular14(skew14); rngPush(900 + who); let u0 = rnd(), it = 0; while (it < 11 && u0 >= P[it]) u0 -= P[it++]; rngPop(); let u = (clock14 % T) / T, two = d === 1 || (d === 2 && it >= 4), second = two && u > 0.5; frameBox(x, y, w, h, '案 ' + (i + 1) + '：' + pl[0]); say('ほしい品：' + FOOD14[it], x + 16, y + 48, SHU, 15); let gx = x + 14, gy = y + 60, gw = w - 28, gh = h - 74, cells = [], s;
  if (d === 0) { cells = FOOD14.map((f, k) => [f, k % 3, Math.floor(k / 3), 3, 4]); s = it; } else if (d === 1 && !second) { cells = KIND14.map((q, k) => [q[0], 0, k, 1, 3]); s = Math.floor(it / 4); } else if (d === 1) { cells = KIND14[Math.floor(it / 4)][1].map((q, k) => [FOOD14[q], k % 2, Math.floor(k / 2), 2, 2]); s = it % 4; } else if (!second) { cells = [0, 1, 2, 3].map((q) => [FOOD14[q], q % 2, Math.floor(q / 2), 2, 2.6]); cells.push(['ほか →', 0, 2, 1, 0]); s = Math.min(4, it); } else { cells = [4, 5, 6, 7, 8, 9, 10, 11].map((q, k) => [FOOD14[q], k % 2, Math.floor(k / 2), 2, 4]); s = it - 4; }
  let R = cells.map(([, c, r, nc, nr]) => { if (nr === 0) return [gx, gy + (gh * 2) / 2.6, gw, (gh * 0.6) / 2.6 - 4]; let cw = gw / nc, ch = gh / nr, k = d === 0 ? 0.68 : 1; return [gx + c * cw + (cw * (1 - k)) / 2 + 3, gy + r * ch + (ch * (1 - k)) / 2 + 3, cw * k - 6, ch * k - 6]; }), v = two ? (u % 0.5) / 0.5 : u, hit = v > 0.8; cells.forEach((q, k) => btn(...R[k], q[0], AOI, k === s && hit, 14)); let e = R[s], cx = x + w * 0.5, cy = y + h - 12, k = minJerk((v - 0.25) / 0.5); cursorIcon(cx + (e[0] + e[2] / 2 - cx) * k, cy + (e[1] + e[3] * 0.62 - cy) * k, 22, INK, hit);
}
function spread14(x, y, w, h, n) {         // 1 人 = 1 つの点。人ごとの平均の時間
  panelBox(x, y, w, h); let g = { x: x + 34, y: y + 34, w: w - 60, h: h - 76, x0: 1, x1: 6 }, all = sum14.flatMap((s) => s.t); g.x0 = Math.floor(Math.min(...all) * 2) / 2; g.x1 = Math.ceil(quantOf(all, 0.995) * 2) / 2; let lh = g.h / 3; say('1 件の注文にかかった時間 [秒]（点 1 つ = 合成の 1 人の平均）', x + 18, y + 24, INK, 14); for (let v = g.x0; v <= g.x1 + 1e-9; v += 0.5) { stroke(...LINEC); strokeWeight(1); line(gX(g, v), g.y, gX(g, v), g.y + g.h); say(fmtN(v, 1), gX(g, v), g.y + g.h + 17, DIMC, 12, CENTER); }
  sum14.forEach((s, i) => { let c = [AOI, KIN, SHU][i], y0 = g.y + (i + 0.9) * lh, bins = {}; noStroke(); for (let k = 0; k < n; k++) { let X = gX(g, s.t[k]), b = Math.round(X / 7); bins[b] = (bins[b] || 0) + 1; fill(...c, 150); ellipse(b * 7, y0 - 4 - (bins[b] - 1) * Math.min(6.2, lh / 26), 6, 6); } let m = meanOf(s.t.slice(0, n)); stroke(...INK); strokeWeight(3); line(gX(g, m), y0 - lh * 0.72, gX(g, m), y0 + 3); say('案 ' + (i + 1) + '　平均 ' + fmtN(m, 2) + ' 秒　誤り ' + fmtN(meanOf(s.e.slice(0, n)) * 100, 1) + ' %', x + w - 20, y0 - lh * 0.62, c, 14, RIGHT); });
}
function verdict14(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, m = sum14.map((s) => meanOf(s.t)), b = argMin(m), b2 = argMin(m.map((v, i) => (i === b ? Infinity : v))), tie = paired14(sum14[b2].t, sum14[b].t).lo <= 0, win = [0, 0, 0]; for (let k = 0; k < FOLK14; k++) win[argMin(sum14.map((s) => s.t[k]))]++; say('人気のかたより ' + fmtN(skew14, 1) + '　場所を知っている ' + fmtN(know14 * 100, 0) + ' %', bx, y + 26, INK, 14); say(same14 ? '同じ案どうし：差は出ないはず' : tie ? '案 ' + (Math.min(b, b2) + 1) + ' と案 ' + (Math.max(b, b2) + 1) + ' は、平均では差が見えない' : '平均がいちばん短いのは、案 ' + (b + 1), bx, y + 54, SHU, 17);
  [[0, 1], [0, 2], [1, 2]].forEach(([i, j], r) => { let d = paired14(sum14[i].t, sum14[j].t), yy = y + 82 + r * 24, sure = d.lo > 0 || d.hi < 0; say('案 ' + (i + 1) + ' − 案 ' + (j + 1) + '： ' + fmtN(d.m, 2) + ' 秒（' + fmtN(d.lo, 2) + ' 〜 ' + fmtN(d.hi, 2) + '）', bx, yy, sure ? INK : NAMARI, 14); }); say('（ ）= 同じ人どうしの差の、平均の 95 % の区間', bx, y + 152, DIMC, 12);
  if (!same14) { let X = bx, W = w - 36; say('その人にとって、いちばん速い案', bx, y + 180, INK, 14); win.forEach((v, i) => { let d = (v / FOLK14) * W; noStroke(); fill(...[AOI, KIN, SHU][i]); rect(X, y + 190, d, 24); if (d > 40) say('案' + (i + 1) + ' ' + v, X + d / 2, y + 207, [255, 255, 255], 13, CENTER); X += d; }); }
  sayBox(same14 ? '乱数も品も同じにしてあるので、差はちょうど 0。比べ方がおかしくないかを、はじめに確かめる。' : '平均で勝つ案が、全員に良いとはかぎらない。模型は候補をしぼる道具で、本物の人に使ってもらう代わりにはならない。', bx, y + 240, w - 36, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('compare_designs', restart14)) return false;
  if (key === LEFT_ARROW) skew14 = Math.max(0, +(skew14 - 0.5).toFixed(1)); else if (key === RIGHT_ARROW) skew14 = Math.min(3, +(skew14 + 0.5).toFixed(1)); else if (key === UP_ARROW) know14 = Math.min(1, +(know14 + 0.1).toFixed(1)); else if (key === DOWN_ARROW) know14 = Math.max(0, +(know14 - 0.1).toFixed(1)); else if (key === 'z' || key === 'Z') same14 = !same14; else if (key === 'n' || key === 'N') seed14++; else return false;
  autoOn = false; renew14(); return false;
}

// やってみよう
// 1. 人気のかたよりを 0 と 3 にすると、勝つ案は変わる？
// 2. 場所を知っている人を 100 % にすると、案 1 は？ 毎日使う画面と、一度きりの画面のちがいを考えよう。
// 3. 「平均で 0.2 秒速い」と「いちばん遅い人が 1 秒速い」、どちらをとる？
// 4. ★ PLAN14 の案 1 の幅を 92 にすると？ 画面の広さが足りるかも考えよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = trial14(50, 200, 1, 0.5, [0, 1, 2]), z = trial14(50, 200, 1, 0.5, [0, 0]), P = popular14(1); check('人気の割合は合計 1 で、かたより 0 ならどれも同じ', near(sumOf(P), 1, 1e-12) && popular14(0).every((v) => near(v, 1 / 12, 1e-12))); check('同じ案どうしなら、200 人とも差は 0', z[0].t.every((v, i) => near(v, z[1].t[i], 1e-12))); let same = 0; for (let k = 0; k < 60; k++) { let p = trial14(100 + k, 60, 1, 0.5, [0])[0].t, q = trial14(300 + k, 60, 1, 0.5, [0])[0].t, d = paired14(p, q); if (d.lo > 0 || d.hi < 0) same++; } check('別の人たちで同じ案をくらべると、「差がある」と出るのは、たまに（60 回中 10 回以下）', same <= 10);
  let r = trial14(50, 200, 1, 0.5, [2, 0, 1]); check('案をためす順番を入れかえても、結果は同じ', near(meanOf(r[0].t), meanOf(a[2].t), 1e-12) && near(meanOf(r[1].t), meanOf(a[0].t), 1e-12)); let c = (s) => meanOf(trial14(51, 200, s, 0.3, [2])[0].t); check('人気がかたよるほど、「よく出る 4 つ」の案は速くなる', c(0) > c(1) + 0.1 && c(1) > c(3) + 0.1); let k0 = trial14(52, 200, 1, 0, [0])[0].t, k1 = trial14(52, 200, 1, 1, [0])[0].t; check('場所を知っている人が多いほど、「全部を 1 枚」は速くなる', meanOf(k0) > meanOf(k1) + 0.2);
  let w = [0, 0, 0]; a[0].t.forEach((_, i) => w[argMin(a.map((s) => s.t[i]))]++); check('平均でいちばんの案が、200 人全員にいちばんとはかぎらない', Math.max(...w) < 200 && sumOf(w) === 200); check('同じ種なら、同じ結果', intHash([a[1].t]) === intHash([trial14(50, 200, 1, 0.5, [0, 1, 2])[1].t])); reportSelfTest();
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
// ---- 正規分布の下側の確率 Φ(z)（誤差関数の級数と連分数）
function phiCdf(z) {
  let x = Math.abs(z) / Math.SQRT2, e; if (x < 2.5) { let t = x, s = x; for (let n = 1; n < 80; n++) { t *= (-x * x) / n; s += t / (2 * n + 1); } e = (2 / Math.sqrt(Math.PI)) * s; } else { let f = 0; for (let k = 60; k > 0; k--) f = (k / 2) / (x + f); e = 1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f); }
  return z < 0 ? (1 - e) / 2 : (1 + e) / 2;
}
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
