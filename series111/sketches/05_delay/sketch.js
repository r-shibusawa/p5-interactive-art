// ============================================
// 05 反応の遅れ ─ 指先の動きに、とんぼが少し遅れてついてくる。遅れが長いほど「自分が動かしている感じ」は下がる、という模型。
// 同じ遅れでも、手が速いほど、指先ととんぼのすき間（速さ × 遅れ）は大きくなり、見つかりやすい。
// P：速さから先を読んで（位置 + 速さ × 遅れ）すき間をうめる。急に曲がると、行きすぎる。
// 曲線も答えも、この教材で決めた模型と合成の評価者。境目の数字は、本物の人の値ではない。
// マウス 自分で動かす　← → 遅れ　P 先読み　N 評価をやり直す　A 自動（合成の手）　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const HALF05 = 240, WIDE05 = 55;         // ★ 「自分が動かしている感じ」が半分になる遅れ [ミリ秒] と、下がり方のゆるさ（この教材で決めた数）
const GAP05 = 14;                        // ★ すき間がこれくらい（画素）になると気づきやすい（この教材で決めた数）
const LAGS05 = [0, 80, 160, 240, 320, 400, 480, 560];
let lag05 = 120, ahead05 = false, seed05 = 1, clock05 = 0, tm05 = 0, path05 = [], pan05 = null, errs05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { lag05 = 120; ahead05 = false; seed05 = 1; clock05 = 0; tm05 = 0; path05 = []; errs05 = []; pan05 = survey05(1); }
function hand05(t) { return [0.5 + 0.3 * Math.sin(0.9 * t) + 0.11 * Math.sin(2.3 * t + 1), 0.52 + 0.24 * Math.sin(1.27 * t + 0.6) + 0.1 * Math.sin(3.1 * t)]; }   // 合成の手（0〜1）
function lookBack05(p, t) {              // 記録 p = [[時刻, x, y], …] から、時刻 t の位置を直線で補って読む
  if (!p.length) return [0.5, 0.5]; if (t <= p[0][0]) return [p[0][1], p[0][2]]; let a = 0, b = p.length - 1; if (t >= p[b][0]) return [p[b][1], p[b][2]]; while (b - a > 1) { let m = (a + b) >> 1; if (p[m][0] <= t) a = m; else b = m; } let u = (t - p[a][0]) / (p[b][0] - p[a][0]); return [p[a][1] + (p[b][1] - p[a][1]) * u, p[a][2] + (p[b][2] - p[a][2]) * u];
}
function follow05(p, t, lag, pre) {      // lag 秒前の位置。pre なら、そのときの速さで lag 秒ぶん先を読む
  let q = lookBack05(p, t - lag); if (!pre || lag <= 0) return q; let r = lookBack05(p, t - lag - 0.05); return [q[0] + ((q[0] - r[0]) / 0.05) * lag, q[1] + ((q[1] - r[1]) / 0.05) * lag];
}
function mine05(ms) { return 1 / (1 + Math.exp((ms - HALF05) / WIDE05)); }                 // 「自分が動かしている」と答える割合の模型
function spot05(gap) { return 1 - Math.exp(-Math.pow(gap / GAP05, 2)); }                    // すき間（画素）に気づく割合の模型
function survey05(seed) {                // 合成の評価者 60 人が「はい・いいえ」→ 割合と、ロジスティック曲線のあてはめ（最尤法、ニュートン法）
  rngPush(500 + seed); let ys = LAGS05.map((d) => { let n = 0; for (let i = 0; i < 60; i++) if (rnd() < mine05(d)) n++; return n; }); rngPop(); let a = 0, b = 0;
  for (let it = 0; it < 30; it++) { let g0 = 0, g1 = 0, h00 = 1e-6, h01 = 0, h11 = 1e-6; LAGS05.forEach((d, i) => { let x = d / 100 - 2.8, p = 1 / (1 + Math.exp(-(a + b * x))), w = 60 * p * (1 - p), r = ys[i] - 60 * p; g0 += r; g1 += r * x; h00 += w; h01 += w * x; h11 += w * x * x; }); let det = h00 * h11 - h01 * h01; a += clampv((h11 * g0 - h01 * g1) / det, -2, 2); b += clampv((h00 * g1 - h01 * g0) / det, -2, 2); }
  return { p: ys.map((v) => v / 60), a, b, half: (2.8 - a / b) * 100 };
}
function xcorrLag05(a, b, dt, maxLag) { let best = -2, at = 0; for (let k = 0; k <= maxLag; k++) { let c = corrOf(a.slice(0, a.length - maxLag), b.slice(k, b.length - maxLag + k)); if (c > best) { best = c; at = k; } } return at * dt; }   // b が a より何秒遅れているか（相互相関がいちばん高いずらし方）

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm05 += dt; let x = 40, y = 90, w = width * 0.6, h = height - 138, px;
  if (autoOn) { clock05 += dt; px = hand05(tm05); lag05 = Math.round((20 + 250 * (1 - Math.cos((2 * Math.PI * clock05) / 16))) / 10) * 10; ahead05 = Math.floor(clock05 / 16) % 2 === 1; } else px = [clampv((mouseX - x) / w, 0.03, 0.97), clampv((mouseY - y) / h, 0.05, 0.95)];
  path05.push([tm05, px[0], px[1]]); while (path05.length > 2 && tm05 - path05[0][0] > 4) path05.shift(); let P = (q) => [x + q[0] * w, y + q[1] * h], raw = P(follow05(path05, tm05, lag05 / 1000, false)), q = P(follow05(path05, tm05, lag05 / 1000, ahead05)), H = P(px), back = P(lookBack05(path05, tm05 - 0.1)), spd = Math.hypot(H[0] - back[0], H[1] - back[1]) / 0.1, gap = Math.hypot(q[0] - H[0], q[1] - H[1]); errs05.push([Math.hypot(raw[0] - H[0], raw[1] - H[1]), Math.hypot(...[0, 1].map((i) => P(follow05(path05, tm05, lag05 / 1000, true))[i] - H[i]))]); if (errs05.length > 150) errs05.shift();
  yukaBg(); hudTitle('反応の遅れ', 'マウス 自分で動かす　← → 遅れ　P 先読み　N 評価をやり直す　A 自動（合成の手）　R はじめから　S 画像を保存');
  clipBox(x, y, w, h, 16, () => {        // ---- 池と、指先と、とんぼ
    gradBox(x, y, w, h, [186, 212, 206], [118, 156, 150]); for (let i = 0; i < 7; i++) { let u = (tm05 * 0.12 + i / 7) % 1, cx = x + w * ((i * 0.37 + 0.1) % 1), cy = y + h * ((i * 0.53 + 0.2) % 1); noFill(); stroke(255, 255, 255, 110 * (1 - u)); strokeWeight(1.5); ellipse(cx, cy, 200 * u, 90 * u); }
    for (let i = 0; i < 9; i++) { let cx = x + w * ((i * 0.618 + 0.06) % 1), cy = y + h * (i % 2 ? 0.07 + 0.03 * i : 0.97 - 0.03 * i), s = 70 + 30 * (i % 3); noStroke(); fill(...mixCol(TATAMI, [70, 110, 80], (i % 4) / 4)); arc(cx, cy, s, s * 0.6, 0.3 + i, 0.3 + i + 5.7, PIE); }
    let ribbon = (f, col, sw) => { for (let i = 0; i < 40; i++) { let a = P(f(tm05 - i * 0.03)), b = P(f(tm05 - (i + 1) * 0.03)); stroke(...col, 200 * (1 - i / 40)); strokeWeight(sw * (1 - i / 44)); line(a[0], a[1], b[0], b[1]); } }; ribbon((t) => lookBack05(path05, t), KAKI, 5); ribbon((t) => follow05(path05, t, lag05 / 1000, ahead05), AIIRO, 4);
    stroke(255, 255, 255, 230); strokeWeight(2); drawingContext.setLineDash([5, 6]); line(H[0], H[1], q[0], q[1]); drawingContext.setLineDash([]); softDot(H[0], H[1], 46, KAKI, 0.6); noStroke(); fill(...KAKI); ellipse(H[0], H[1], 22, 22); fill(255, 246, 230); ellipse(H[0], H[1], 9, 9); let q2 = P(follow05(path05, tm05 - 0.05, lag05 / 1000, ahead05)); tombo05(q[0], q[1], Math.atan2(q[1] - q2[1], q[0] - q2[0]));
    noStroke(); fill(...PANEL, 225); rect(x + 14, y + 14, 330, 62, 10); say('● 指先' + (autoOn ? '（合成の手）' : '（マウス）'), x + 28, y + 38, KAKI, 14); say('とんぼ：' + lag05 + ' ミリ秒 遅れ' + (ahead05 ? ' + 先読み' : ''), x + 28, y + 62, AIIRO, 15);
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  // ---- 右上：割合の曲線
  let rx = x + w + 62, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.3, x0: 0, x1: 600, y0: 0, y1: 1 }; plotAxes(g, '遅れ [ミリ秒]', '「自分が動かしている」と答える割合（合成の 60 人）', [0, 200, 400, 600], [0, 0.5, 1]);
  let cv = []; for (let i = 0; i <= 60; i++) cv.push(1 / (1 + Math.exp(-(pan05.a + pan05.b * (i / 10 - 2.8))))); drawCurve(g, cv, AIIRO, 3, cv.map((_, i) => i * 10)); LAGS05.forEach((d, i) => { noStroke(); fill(...AIIRO); ellipse(gX(g, d), gY(g, pan05.p[i]), 10, 10); }); stroke(...KAKI); strokeWeight(2); line(gX(g, lag05), g.y, gX(g, lag05), g.y + g.h); fill(...KAKI); noStroke(); ellipse(gX(g, lag05), gY(g, mine05(lag05)), 13, 13);
  say('半分になる遅れ：評価から ' + fmtN(pan05.half, 0) + '（植えた答え ' + HALF05 + '）', rx, g.y + g.h + 56, INK, 14);
  // ---- 右下：すき間
  let yy = g.y + g.h + 92; say('手の速さ × 遅れ ≒ すき間', rx, yy, INK, 15); say(fmtN(spd, 0) + ' 画素/秒 × ' + fmtN(lag05 / 1000, 2) + ' 秒 ≒ ' + fmtN((spd * lag05) / 1000, 0) + ' 画素', rx, yy + 25, DIMC, 14); say('いまのすき間 ' + fmtN(gap, 0) + ' 画素', rx, yy + 58, AIIRO, 17); say('気づく割合（模型）' + fmtN(spot05(gap) * 100, 0) + ' %', rx, yy + 84, INK, 14); hbar(rx, yy + 92, rw, 10, spot05(gap), AIIRO);
  let e0 = meanOf(errs05.map((e) => e[0])), e1 = meanOf(errs05.map((e) => e[1])); say('最近のすき間の平均：先読みなし ' + fmtN(e0, 0) + ' 画素', rx, yy + 132, ahead05 ? DIMC : KAKI, 14); hbar(rx, yy + 140, rw, 10, e0 / 260, KUWA); say('先読みあり ' + fmtN(e1, 0) + ' 画素', rx, yy + 172, ahead05 ? KAKI : DIMC, 14); hbar(rx, yy + 180, rw, 10, e1 / 260, TATAMI); if (yy + 236 < height - 30) say('遅れが長いと、先読みも外れやすい', rx, yy + 214, DIMC, 13); autoBadge(); drawSelfTest();
}
function tombo05(x, y, a) {              // とんぼ（進む向き a）
  push(); translate(x, y); rotate(a); noStroke(); let f = Math.sin(tm05 * 60) * 0.18; for (let s of [-1, 1]) for (let k = 0; k < 2; k++) { push(); rotate(s * (1.35 + 0.28 * k + f)); fill(248, 252, 255, 170); ellipse(30, 0, 56, 13); stroke(...AIIRO, 120); strokeWeight(1); line(4, 0, 54, 0); noStroke(); pop(); } stroke(...KAKI); strokeWeight(6); line(6, 0, -44, 0); stroke(...mixCol(KAKI, INK, 0.4)); strokeWeight(1.5); for (let i = 0; i < 5; i++) line(-8 - i * 8, -3, -8 - i * 8, 3); noStroke(); fill(...mixCol(KAKI, INK, 0.25)); ellipse(5, 0, 19, 13); fill(...INK); ellipse(15, -4, 8, 8); ellipse(15, 4, 8, 8); pop();
}
function mouseMoved() { if (frameCount > 5) autoOn = false; }
function mouseDragged() { autoOn = false; return false; }
function mousePressed() { autoOn = false; return false; }
function keyPressed() {
  if (commonKey('delay', restart05)) return false;
  if (key === LEFT_ARROW) lag05 = Math.max(0, lag05 - 20); else if (key === RIGHT_ARROW) lag05 = Math.min(600, lag05 + 20); else if (key === 'p' || key === 'P') ahead05 = !ahead05; else if (key === 'n' || key === 'N') { seed05++; pan05 = survey05(seed05); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. マウスでゆっくり・速く動かそう。同じ 100 ミリ秒でも、気づきやすさはどう変わる？
// 2. P の先読みは、まっすぐ動くときと、急に曲がるときで、どちらが当たる？
// 3. 自分で「遅れている」と感じはじめる所をさがそう（画面や端末そのものの遅れも足されている）
// 4. ★ HALF05 を 120 にすると、曲線はどこへ動く？ 遅れを隠せないとき、どう見せるのが親切だろう → 07

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let p = [], dt = 1 / 60; for (let i = 0; i < 1500; i++) { let h = hand05(i * dt); p.push([i * dt, h[0], h[1]]); } let xs = p.map((q) => q[1]).slice(100), at = (lag, pre, k) => p.slice(100).map((q) => follow05(p, q[0], lag, pre)[k]);
  let got = [0, 0.1, 0.25, 0.5].map((L) => xcorrLag05(xs, at(L, false, 0), dt, 40)); check('植えつけた遅れ 0・0.1・0.25・0.5 秒を、相互相関で取りもどす（±1/60 秒）', got.every((v, i) => near(v, [0, 0.1, 0.25, 0.5][i], dt + 1e-9)));
  let err = (L, pre) => meanOf(at(L, pre, 0).map((v, i) => Math.abs(v - xs[i]))); check('0.1 秒の遅れでは、先読みで平均のずれが半分以下になる', err(0.1, true) < 0.5 * err(0.1, false) && err(0.1, false) > 0.01); check('先読みのずれは、遅れが長いほど急に大きくなる（2 倍の遅れで 3 倍以上）', err(0.3, true) > 3 * err(0.15, true));
  let lin = []; for (let i = 0; i < 200; i++) lin.push([i * dt, 0.1 + 0.2 * i * dt, 0.5]); let a = follow05(lin, 3, 0.4, false), b = follow05(lin, 3, 0.4, true); check('一定の速さなら、すき間 = 速さ × 遅れ。先読みならすき間は 0', near(0.7 - a[0], 0.08, 1e-9) && near(b[0], 0.7, 1e-9));
  let hs = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => survey05(s).half); check('合成の 60 人の答えから、半分になる遅れ ' + HALF05 + ' を取りもどす（8 回とも ±35、平均は ±15）', hs.every((v) => near(v, HALF05, 35)) && near(meanOf(hs), HALF05, 15));
  check('模型の曲線：遅れが長いほど下がり、すき間が大きいほど気づく', LAGS05.every((d, i) => !i || mine05(d) < mine05(LAGS05[i - 1])) && spot05(0) === 0 && spot05(10) < spot05(30) && spot05(80) > 0.99); reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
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
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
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
// ---- 統計の小さな道具（相関、最小二乗法など）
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
