// ============================================
// 01 ねらいと散らばり ─ 急ぐほど、速く着くが、散らばる。4 人の合成の利用者が、同じねらいを、ちがう急ぎ方で指す。
// 有効幅 We = 4.133 × SD：「実際に使った幅」。散らばりが We = W のとき、外れは約 4 %（正確には 3.9 %）。
// 時間 MT = a + b·log₂(D/We + 1)、スループット = log₂(D/We + 1) ÷ MT。a = 0 なら急ぎ方によらず 1/b。a > 0 だと、急ぐほど下がる（これが限界）。
// 式はフィッツの法則（シャノン形、有効幅つき）。a、b、急ぎ方の 4 段階は、この教材で決めた模型。
// ← → ねらいまでの距離　↑↓ ねらいの幅　Z a を切りかえ　N 別の試行　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const HURRY01 = [['ていねいに', 0.6], ['ふつうに', 1.0], ['急いで', 1.7], ['とても急いで', 2.6]];   // ★ We ÷ W
const SLOPE01 = 0.18;                      // ★ b [秒/ビット]
const CUT01 = [0.04, 0, 0.2];              // ★ a [秒]（Z で切りかえ）
const KE01 = Math.sqrt(2 * Math.PI * Math.E);   // 4.1327…
const SHOT01 = 240;                        // 1 人の試行の数
let dist01, wide01, cut01, seed01, clock01, demo01, set01;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { dist01 = 420; wide01 = 60; cut01 = 0; seed01 = 1; clock01 = 0; demo01 = 0; renew01(); }
function renew01() { set01 = HURRY01.map((h, i) => trials01(dist01, wide01, h[1], CUT01[cut01], seed01 * 10 + i, SHOT01)); clock01 = 0; }
function idx01(d, w) { return Math.log2(d / w + 1); }                          // むずかしさ [ビット]
function time01(d, we, a) { return a + SLOPE01 * idx01(d, we); }               // 平均の時間 [秒]
function missP01(h) { return 2 * (1 - phiCdf(KE01 / 2 / h)); }                 // 外れる確率（まん中をねらう正規分布）
function trials01(d, w, h, a, seed, n) {   // 合成の試行 → { xs: 着いた所のずれ, ts: 時間, sd, we, mt, miss, tpN: 名目の幅で, tpE: 有効幅で }
  rngPush(1100 + seed); let sd = (h * w) / KE01, m = time01(d, h * w, a), xs = [], ts = []; for (let i = 0; i < n; i++) { xs.push(sd * randn()); ts.push(m * clampv(1 + 0.12 * randn(), 0.6, 1.4)); } rngPop();
  let s = sdOf(xs), we = KE01 * s, mt = meanOf(ts), miss = xs.filter((x) => Math.abs(x) > w / 2).length / n; return { xs, ts, sd: s, we, mt, miss, tpN: idx01(d, w) / mt, tpE: idx01(d, we) / mt };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock01 += dt; if (autoOn && clock01 > 14) { demo01 = (demo01 + 1) % 4; wide01 = [60, 60, 30, 90][demo01]; cut01 = [0, 1, 2, 0][demo01]; renew01(); }
  kamiBg(); hudTitle('ねらいと散らばり', '← → ねらいまでの距離　↑↓ ねらいの幅　Z a を切りかえ　N 別の試行　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.6, h = height - 128, lh = h / 4, k = (w - 250) / 560, x0 = x + 110; HURRY01.forEach((q, i) => lane01(i, x, y + i * lh, w, lh - 10, x0, k)); side01(x + w + 24, y, width - w - 104, h - 10); autoBadge(); drawSelfTest();
}
function lane01(i, x, y, w, h, x0, k) {    // 1 人ぶんのレーン：左の丸から、右のねらいへ
  let s = set01[i], tx = x0 + dist01 * k, cy = y + h * 0.46, col = [AOI, OKC, KIN, SHU][i], bh = h * 0.5; panelBox(x, y, w, h); noStroke(); fill(...MIZU); rect(tx - (wide01 * k) / 2, cy - bh / 2, wide01 * k, bh, 3); stroke(...AOI); strokeWeight(1.5); noFill(); rect(tx - (wide01 * k) / 2, cy - bh / 2, wide01 * k, bh, 3); fill(...PANEL); ellipse(x0, cy, 26, 26);
  let acc = 0, n = 0, cyc = clock01 * 1.0; while (n < s.ts.length && acc + s.ts[n] + 0.12 < cyc) acc += s.ts[n++] + 0.12; let shown = Math.min(s.xs.length, n + Math.floor(clock01 * clock01 * 2)); noStroke();
  for (let j = 0; j < shown; j++) { let out = Math.abs(s.xs[j]) > wide01 / 2; fill(...(out ? BADC : col), out ? 210 : 105); ellipse(clampv(tx + s.xs[j] * k, x0, x + w - 8), cy + (((j * 37) % 100) / 100 - 0.5) * bh * 0.86, 5, 5); }
  if (n < s.ts.length) { let u = clampv((cyc - acc) / s.ts[n], 0, 1), cx = x0 + (dist01 + s.xs[n]) * k * minJerk(u); stroke(...col, 90); strokeWeight(2); line(x0, cy, cx, cy); cursorIcon(cx, cy, 20, INK, u >= 1); }
  let we = s.we * k, by = cy + bh / 2 + 13; stroke(...col); strokeWeight(3); line(tx - we / 2, by, tx + we / 2, by); line(tx - we / 2, by - 5, tx - we / 2, by + 5); line(tx + we / 2, by - 5, tx + we / 2, by + 5);
  say(HURRY01[i][0], x + 14, y + 22, col, 16); say('時間 ' + fmtN(s.mt, 2) + ' 秒', x + 14, y + h - 12, INK, 14); say('SD ' + fmtN(s.sd, 1) + '　We = 4.133 × SD = ' + fmtN(s.we, 0) + '（W = ' + wide01 + '）', x + 130, y + h - 12, DIMC, 13); say('外れ ' + fmtN(s.miss * 100, 1) + ' %', x + w - 12, y + h - 12, s.miss > 0.06 ? BADC : INK, 14, RIGHT);
}
function side01(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 20, a = CUT01[cut01]; say('D = ' + dist01 + '　W = ' + wide01 + '　a = ' + fmtN(a, 2) + ' 秒', bx, y + 28, INK, 16); say('名目のむずかしさ log₂(D/W + 1) = ' + fmtN(idx01(dist01, wide01), 2) + ' ビット', bx, y + 50, DIMC, 13);
  let g = { x: bx + 24, y: y + 92, w: w - 64, h: h * 0.4, x0: 0.4, x1: 3, y0: 0, y1: 10 }, xs = [], e = [], m = []; for (let k = 0; k <= 60; k++) { let q = 0.4 + (2.6 * k) / 60, t = time01(dist01, q * wide01, a); xs.push(q); e.push(idx01(dist01, q * wide01) / t); m.push(idx01(dist01, wide01) / t); } g.y1 = Math.ceil(Math.max(8, ...m)); plotAxes(g, '急ぎ方 We ÷ W', 'スループット [ビット/秒]', [0.5, 1, 1.5, 2, 2.5, 3], [0, 2, 4, 6, 8, 10, 12, 16, 20].filter((v) => v <= g.y1));
  stroke(...NAMARI); strokeWeight(1); dashed([4, 5]); line(g.x, gY(g, 1 / SLOPE01), g.x + g.w, gY(g, 1 / SLOPE01)); dashed(); say('1/b', g.x + g.w - 4, gY(g, 1 / SLOPE01) - 5, DIMC, 12, RIGHT); drawCurve(g, m, NAMARI, 2.5, xs); drawCurve(g, e, SHU, 3, xs); set01.forEach((s, i) => { let X = gX(g, HURRY01[i][1]); noStroke(); fill(...NAMARI); rect(X - 5, gY(g, s.tpN) - 5, 10, 10); fill(...SHU); ellipse(X, gY(g, s.tpE), 12, 12); }); legend(g.x + 12, g.y + 16, [[SHU, '有効幅 We で計算'], [NAMARI, '名目の幅 W で計算']]);
  let q = g.y + g.h + 62; say('外れる割合（計算 → 今回の ' + SHOT01 + ' 回）', bx, q, INK, 14); HURRY01.forEach((r, i) => { let yy = q + 12 + i * 24; say(r[0], bx, yy + 14, DIMC, 13); hbar(bx + 100, yy + 4, w - 260, 12, missP01(r[1]) / 0.5, [AOI, OKC, KIN, SHU][i]); say(fmtN(missP01(r[1]) * 100, 1) + ' → ' + fmtN(set01[i].miss * 100, 1) + ' %', x + w - 16, yy + 15, INK, 13, RIGHT); });
  sayBox(a === 0 ? 'a = 0 なので、急いでも、ていねいでも、スループットは 1/b のまま。名目の幅で計算すると、急いだ人ほど良く見えてしまう。' : 'a = ' + fmtN(a, 2) + ' 秒は、どんなに急いでも縮まない。だから急ぐほど、赤い線も下がっていく。「一定」は、近い範囲だけの近似。', bx, q + 128, w - 40, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('fitts_effective', restart01)) return false;
  if (key === LEFT_ARROW) dist01 = Math.max(180, dist01 - 40); else if (key === RIGHT_ARROW) dist01 = Math.min(500, dist01 + 40); else if (key === UP_ARROW) wide01 = Math.min(110, wide01 + 10); else if (key === DOWN_ARROW) wide01 = Math.max(20, wide01 - 10); else if (key === 'z' || key === 'Z') cut01 = (cut01 + 1) % 3; else if (key === 'n' || key === 'N') seed01++; else return false;
  autoOn = false; renew01(); return false;
}

// やってみよう
// 1. Z で a を 0 にすると、赤い線はどうなる？ 0.2 にすると？
// 2. 急いだ人の「名目の」スループットが高いのは、本当に上手だから？
// 3. ねらいの幅を変えないで、外れを 4 % くらいにするには、We をどうすればいい？
// 4. ★ HURRY01 に、5 人目（We ÷ W = 0.3）を足すと、時間はどれだけのびる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let d = 420, w = 60; check('√(2πe) = 4.133（正規分布の情報の量から来る数）', near(KE01, 4.133, 0.001)); check('We = W なら、外れは約 4 %。ちょうど 4 % になるのは 4.107 × SD', near(missP01(1), 0.04, 0.002) && missP01(1) < 0.04 && near(missP01(KE01 / 4.1075), 0.04, 2e-5));
  let big = [0.6, 1, 1.7, 2.6].map((h, i) => trials01(d, w, h, 0, 500 + i, 4000)); check('4000 回の SD から、植えつけた有効幅がもどる（5 % 以内）', big.every((s, i) => near(s.we / w / [0.6, 1, 1.7, 2.6][i], 1, 0.05))); check('4000 回の外れの割合は、正規分布の計算と合う', big.every((s, i) => near(s.miss, missP01([0.6, 1, 1.7, 2.6][i]), 0.03)));
  let tp = big.map((s) => s.tpE), tn = big.map((s) => s.tpN); check('a = 0 なら、有効幅のスループットは、急ぎ方によらず 1/b（4 % 以内）', tp.every((v) => near(v * SLOPE01, 1, 0.04))); check('名目の幅で計算すると、急ぐほど大きく出てしまう（4 人で 1.5 倍以上の差）', tn[0] < tn[1] && tn[1] < tn[2] && tn[2] < tn[3] && tn[3] > 1.5 * tn[0]);
  let f = (h) => idx01(d, h * w) / time01(d, h * w, 0.2), ok = true; for (let h = 0.4; h < 3; h += 0.1) if (f(h + 0.1) >= f(h)) ok = false; check('a > 0 なら、スループットは急ぐほど下がる（一定なのは a = 0 だけ）', ok && f(2.6) < 0.88 * f(0.6)); check('距離と幅を同じ倍率にしても、時間は同じ', near(time01(3 * d, 3 * w, 0.04), time01(d, w, 0.04), 1e-12)); reportSelfTest();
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
