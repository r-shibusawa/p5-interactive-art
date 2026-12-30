// ============================================
// 10 慣れの曲線 ─ くり返すほど速くなる。1 人ずつは指数の曲線でも、おおぜいを平均すると、べき乗の曲線に見えることがある。
// 1 人ぶん：T(n) = A + B·e^(−α(n − 1))。慣れる速さ α は人によってちがう（合成の 200 人、1 人も「べき乗」の人はいない）。
// 平均に、指数 A + B·e^(−α(n − 1)) と、べき乗 A + B·n^(−c) をあてはめて、残りの 2 乗和でくらべる（どちらも、決める数は 3 つ）。
// α のちがいが小さいと指数が、大きいとべき乗が勝つ。グラフの形だけでは、1 人の慣れ方はわからない。数の範囲は、この教材で決めた模型。
// ← → α の散らばり　Z めもり（ふつう / 対数）　M 平均 / 1 人　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const PEOPLE10 = 200, TRY10 = 60;          // 人数と、くり返しの回数
const SPREAD10 = [1, 2, 3, 6, 9];          // ★ α の散らばり：いちばん速く慣れる人の α は、まん中の人の何倍か
const MID10 = 0.17;                        // ★ まん中の人の α
let wide10, log10, one10, seed10, crew10, fits10, clock10, demo10;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { wide10 = 4; log10 = false; one10 = false; seed10 = 1; clock10 = 0; demo10 = 0; renew10(); }
function person10(p, n) { return p.A + p.B * Math.exp(-p.al * (n - 1)); }
function crowd10(s, seed, n) { rngPush(1210 + seed); let a = []; for (let i = 0; i < n; i++) { let u = (i + rnd()) / n; a.push({ al: MID10 * Math.pow(s, 2 * u - 1), A: 1 + rnd(), B: 6 + 4 * rnd() }); } for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } rngPop(); return a; }
const phiE10 = (n, p) => Math.exp(-p * (n - 1)), phiP10 = (n, p) => Math.pow(n, -p);
function fitCurve10(y, phi) {              // y(n) ≒ A + B·φ(n; p)。p は 0.01〜3 をしらみつぶし → まわりを細かく
  let best = { rss: Infinity }, test = (p) => { let x = y.map((_, i) => phi(i + 1, p)), L = fitLine(x, y), r = 0; for (let i = 0; i < y.length; i++) { let e = y[i] - L.a - L.b * x[i]; r += e * e; } if (r < best.rss) best = { rss: r, p, a: L.a, b: L.b }; }; for (let i = 0; i <= 120; i++) test(0.01 * Math.pow(300, i / 120)); for (let w = 0.05; w > 1e-5; w /= 3) { let c = best.p; for (let k = -6; k <= 6; k++) test(c * Math.exp((k * w) / 3)); } return best;
}
function renew10() { crew10 = crowd10(SPREAD10[wide10], seed10, PEOPLE10); let y = one10 ? tries10(crew10[0]) : average10(crew10); fits10 = { y, e: fitCurve10(y, phiE10), p: fitCurve10(y, phiP10) }; clock10 = 0; }
function tries10(p) { return Array.from({ length: TRY10 }, (_, i) => person10(p, i + 1)); }
function average10(c) { return Array.from({ length: TRY10 }, (_, i) => meanOf(c.map((p) => person10(p, i + 1)))); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock10 += dt; let n = Math.min(TRY10, 1 + clock10 * 7); if (autoOn && clock10 > 13) { demo10++; wide10 = [4, 0, 2, 4][demo10 % 4]; one10 = demo10 % 4 === 3; log10 = demo10 % 2 === 1; renew10(); n = 1; }
  kamiBg(); hudTitle('慣れの曲線', '← → α の散らばり　Z めもり（ふつう / 対数）　M 平均 / 1 人　N 別の人たち　A 自動　R はじめから　S 画像を保存'); folk10(40, 92, width * 0.36, height - 134, n); graph10(40 + width * 0.36 + 24, 92, width * 0.64 - 104, height - 134, n); autoBadge(); drawSelfTest();
}
function folk10(x, y, w, h, n) {           // 左：24 人が同じ折り紙をくり返す。輪 1 周 = 1 回ぶんの作業
  panelBox(x, y, w, h); say('合成の 24 人が、同じ作業をくり返す', x + 18, y + 28, INK, 15); say(Math.floor(n) + ' 回目', x + w - 18, y + 28, SHU, 17, RIGHT); let c = 4, r = 6, cw = (w - 24) / c, ch = (h - 86) / r; for (let i = 0; i < 24; i++) { let p = crew10[i], X = x + 12 + (i % c + 0.5) * cw, Y = y + 42 + (Math.floor(i / c) + 0.42) * ch, T = person10(p, n), R = Math.min(cw, ch) * 0.34, u = (clock10 * 6 / T + i * 0.13) % 1, q = 1 - (T - p.A) / p.B; noFill(); stroke(...LINEC); strokeWeight(5); ellipse(X, Y, R * 2, R * 2); stroke(...mixCol(NAMARI, SHU, q)); arc(X, Y, R * 2, R * 2, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, u * 2 * Math.PI)); crane10(X, Y, R * 0.72, u, mixCol([190, 200, 205], SHU, q)); say(fmtN(T, 1) + ' 秒', X, Y + R + 17, i === 0 && one10 ? SHU : DIMC, 12, CENTER); if (i === 0 && one10) { noFill(); stroke(...AOI); strokeWeight(2.5); rect(X - cw * 0.46, Y - ch * 0.42, cw * 0.92, ch * 0.92, 8); } }
  say('色がこいほど、その人の最速に近い（輪は 6 倍はやく再生）', x + 18, y + h - 16, DIMC, 12);
}
function crane10(x, y, s, u, c) {          // 紙が折られて、小さな鳥になる
  let k = smooth01(u * 1.25), P = [[-1, -0.7], [1, -0.7], [1, 0.7], [-1, 0.7]], Q = [[-1.05, -0.35], [0.15, -0.95], [0.75, 0.15], [-0.15, 0.55]]; noStroke(); fill(...c); beginShape(); for (let i = 0; i < 4; i++) vertex(x + s * (P[i][0] + (Q[i][0] - P[i][0]) * k), y + s * (P[i][1] + (Q[i][1] - P[i][1]) * k)); endShape(CLOSE); fill(...mixCol(c, INK, 0.25)); triangle(x + s * 0.75 * k, y + s * 0.15 * k, x + s * 1.1 * k, y - s * 0.45 * k, x + s * 0.3 * k, y + s * 0.3 * k);
}
function graph10(x, y, w, h, n) {
  let e = fits10.e, p = fits10.p, win = e.rss < p.rss ? 0 : 1; panelBox(x, y, w, h); say(one10 ? '1 人ぶんの時間' : PEOPLE10 + ' 人の平均の時間', x + 18, y + 28, INK, 16); say('α の散らばり ×' + SPREAD10[wide10], x + w - 18, y + 28, INK, 15, RIGHT); let lx = (v) => (log10 ? Math.log10(v) : v), g = { x: x + 50, y: y + 58, w: w - 70, h: h * 0.55, x0: lx(1) - (log10 ? 0.03 : 1), x1: lx(TRY10), y0: log10 ? Math.log10(0.9) : 0, y1: log10 ? Math.log10(13) : 12 }, X = (v) => gX(g, lx(v)), Y = (v) => gY(g, log10 ? Math.log10(Math.max(0.5, v)) : v);
  plotAxes(g, 'くり返した回数 n' + (log10 ? '（対数めもり）' : ''), '1 回の時間 [秒]' + (log10 ? '（対数めもり）' : ''), log10 ? [] : [1, 10, 20, 30, 40, 50, 60], log10 ? [] : [0, 4, 8, 12]); if (log10) { for (let v of [1, 2, 5, 10, 20, 50]) say(v, X(v), g.y + g.h + 16, DIMC, 12, CENTER); for (let v of [1, 2, 5, 10]) say(v, g.x - 6, Y(v) + 4, DIMC, 12, RIGHT); }
  let ns = []; for (let k = 0; k <= 118; k++) ns.push(1 + k / 2); if (!one10) for (let i = 0; i < 40; i++) { stroke(...NAMARI, 70); strokeWeight(1); polyline(ns.map((v) => [X(v), Y(person10(crew10[i], v))])); } let cur = (q, phi) => ns.map((v) => [X(v), Y(q.a + q.b * phi(v, q.p))]); stroke(...AOI); strokeWeight(3); polyline(cur(e, phiE10)); stroke(...SHU); strokeWeight(3); dashed([9, 6]); polyline(cur(p, phiP10)); dashed(); fits10.y.forEach((v, i) => { if (i + 1 > n) return; noStroke(); fill(...INK); ellipse(X(i + 1), Y(v), 6.5, 6.5); }); legend(g.x + g.w - 178, g.y + 18, [[INK, one10 ? '1 人の時間' : '平均の時間'], [AOI, '指数のあてはめ'], [SHU, 'べき乗のあてはめ']]);
  let q = g.y + g.h + 62, m = Math.max(e.rss, p.rss, 1e-9); say('あてはめの残り（2 乗和。小さいほど合っている）', x + 18, q, INK, 15); [['指数', e, AOI], ['べき乗', p, SHU]].forEach(([s, f, c], i) => { let yy = q + 12 + i * 28; say(s, x + 18, yy + 16, INK, 14); hbar(x + 90, yy + 6, w - 220, 12, f.rss / m, c); say(fmtN(f.rss, 3) + (i === win ? ' ★' : ''), x + w - 18, yy + 17, i === win ? SHU : INK, 14, RIGHT); });
  sayBox(one10 ? '1 人ずつ見れば、指数がぴったり合う。どの人もそう作ってあるから。' : win ? 'べき乗が勝った。でも、べき乗の人は 1 人もいない。速く慣れる人がはじめの急な坂を、ゆっくりの人が長いすそを作っている。' : 'みんなの α が近いと、平均も指数のまま。べき乗に見えるのは、人のちがいが大きいとき。', x + 18, q + 94, w - 36, DIMC, 14);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('learning_curve', restart10)) return false;
  if (key === LEFT_ARROW) wide10 = Math.max(0, wide10 - 1); else if (key === RIGHT_ARROW) wide10 = Math.min(4, wide10 + 1); else if (key === 'm' || key === 'M') one10 = !one10; else if (key === 'n' || key === 'N') seed10++; else if (key === 'z' || key === 'Z') { log10 = !log10; autoOn = false; return false; } else return false;
  autoOn = false; renew10(); return false;
}

// やってみよう
// 1. ← → で α の散らばりを変えると、勝つ曲線はどこで入れかわる？
// 2. M で 1 人だけを見よう。平均と、形はどうちがう？
// 3. 「平均の人は 30 回で慣れる」という文は、何を見落としている？
// 4. ★ crowd10 の A を全員 0 にすると、残りはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let c = crowd10(9, 11, 200), y = average10(c), e = fitCurve10(y, phiE10), p = fitCurve10(y, phiP10), one = c.slice(0, 12).map((q) => { let t = tries10(q); return [q, fitCurve10(t, phiE10), fitCurve10(t, phiP10)]; }); check('1 人ずつなら、12 人とも指数の勝ち', one.every(([, a, b]) => a.rss < b.rss)); check('1 人のあてはめから、植えつけた α がもどる（1 % 以内）', one.every(([q, a]) => near(a.p / q.al, 1, 0.01)));
  check('α の散らばりが大きい（×9）と、平均にはべき乗のほうがずっと合う', p.rss < 0.3 * e.rss); let n = average10(crowd10(1, 11, 200)), n1 = fitCurve10(n, phiE10), n2 = fitCurve10(n, phiP10); check('α がみんな同じなら、平均も指数。べき乗は合わない（原因を消すと、消える）', n1.rss < 1e-3 && n2.rss > 1); let s = [1, 2, 3, 6, 9].map((v) => { let t = average10(crowd10(v, 12, 200)); return fitCurve10(t, phiE10).rss - fitCurve10(t, phiP10).rss; }); check('散らばりを広げると、勝つ曲線が、指数からべき乗へ 1 回だけ入れかわる', s[0] < 0 && s[4] > 0 && s.every((v, i) => !i || v > s[i - 1]));
  check('平均の時間は、くり返すほど短くなる', y.every((v, i) => !i || v < y[i - 1])); check('平均の曲線は、平均の α を持つ 1 人の曲線とは一致しない', (() => { let m = { A: meanOf(c.map((q) => q.A)), B: meanOf(c.map((q) => q.B)), al: meanOf(c.map((q) => q.al)) }; return Math.abs(person10(m, 20) - y[19]) > 0.3; })()); reportSelfTest();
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
