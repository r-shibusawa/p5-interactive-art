// ============================================
// 00 人と機械の輪 ─ 見る → 決める → 動かす → 機械が返事をする。この輪を何周かして、針をねらいの中に入れる。
// 1 周の時間 = 4 つの箱の合計。1 周ごとに、ねらいまでの残りが ε 倍になるとすると、周の数は log(2D/W) ÷ log(1/ε) の切り上げ。
// かかる時間 = 周の数 × 1 周の時間。どの箱を縮めると効くかを、計算してから直す。
// 箱の秒数も、1 周で近づく割合も、この教材で決めた模型。利用者は合成。
// 1〜4 箱を選ぶ　← → 箱の時間　↑↓ ねらいの幅　E 1 周の正確さ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const BOX00 = ['見る', '決める', '動かす', '機械の返事'];
const BASE00 = [0.12, 0.18, 0.16, 0.08];   // ★ 4 つの箱の時間 [秒]
const EPS00 = [0.3, 0.15, 0.5];            // ★ 1 周のあとに残る割合（E で切りかえ）
const DIST00 = 120;                        // はじめの針とねらいの差 [度]
const SLOW00 = 3;                          // 再生は 3 倍ゆっくり
let time00, wide00, eps00, sel00, clock00, run00, path00;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { time00 = BASE00.slice(); wide00 = 10; eps00 = 0; sel00 = 0; clock00 = 0; run00 = 0; path00 = walk00(DIST00, wide00, EPS00[eps00]); }
function loops00(d, w, e) { let n = 0, r = d; while (r > w / 2 + 1e-12 && n < 200) { r *= e; n++; } return n; }   // 数えて求める
function loopsForm00(d, w, e) { return d <= w / 2 ? 0 : Math.ceil(Math.log((2 * d) / w) / Math.log(1 / e) - 1e-9); }   // 式で求める
function total00(t, d, w, e) { return loopsForm00(d, w, e) * sumOf(t); }
function walk00(d, w, e) { let a = [d], s = 1; while (Math.abs(a[a.length - 1]) > w / 2 + 1e-12 && a.length < 200) { s = -s; a.push(s * Math.abs(a[a.length - 1]) * e); } return a; }   // 行きすぎと、もどりすぎをくり返す
function what00(t, d, w, e) {              // 1 か所だけ半分にしたら、全体は何秒縮むか（最後は、残る割合 ε を半分に）
  let all = total00(t, d, w, e), r = t.map((v, i) => all - total00(t.map((u, k) => (k === i ? u / 2 : u)), d, w, e)); r.push(all - total00(t, d, w, e / 2)); return r;
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, show = time00, e0 = EPS00[eps00], half = -1;
  if (autoOn) { half = (run00 % 6) - 1; if (half >= 0 && half < 4) show = time00.map((v, i) => (i === half ? v / 2 : v)); if (half === 4) e0 /= 2; }
  let round = sumOf(show), pts = walk00(DIST00, wide00, e0), n = pts.length - 1; clock00 += dt / SLOW00; if (clock00 > n * round + 0.45) { clock00 = 0; run00++; }
  let done = clock00 >= n * round, k = done ? n : Math.floor(clock00 / round), u = done ? 0 : clock00 - k * round, at = 0; while (at < 3 && u >= show[at]) u -= show[at++]; let part = done ? 0 : clampv(u / show[at], 0, 1);
  let now = done ? pts[n] : at < 2 ? pts[k] : at === 2 ? pts[k] + (pts[k + 1] - pts[k]) * minJerk(part) : pts[k + 1];
  kamiBg(); hudTitle('人と機械の輪', '1〜4 箱を選ぶ　← → 箱の時間　↑↓ ねらいの幅　E 1 周の正確さ　A 自動　R はじめから　S 画像を保存');
  let w = width * 0.56, cx = 40 + w / 2, cy = 90 + (height - 130) / 2, rr = Math.min(w * 0.36, (height - 230) / 2);
  // ---- 左：4 つの駅をまわる輪
  noFill(); stroke(...LINEC); strokeWeight(16); ellipse(cx, cy, rr * 2, rr * 2); stroke(...MIZU); strokeWeight(16); let a0 = -Math.PI / 2, ang = a0 + ((done ? 0 : at + part) * Math.PI) / 2; if (!done && ang - a0 > 0.02) arc(cx, cy, rr * 2, rr * 2, a0, ang);
  for (let i = 0; i < 4; i++) {
    let a = a0 + (i * Math.PI) / 2 + Math.PI / 4, x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a), on = !done && i === at, s = 1 + (on ? 0.06 : 0); push(); translate(x, y); scale(s);
    stroke(...(i === sel00 && !autoOn ? AOI : i === half ? SHU : INK)); strokeWeight(i === sel00 && !autoOn ? 3.5 : on ? 2.6 : 1.4); fill(...(on ? [253, 226, 216] : PANEL)); rect(-70, -48, 140, 96, 14); icon00(i, 0, -12, on); say((i + 1) + ' ' + BOX00[i], 0, 24, INK, 15, CENTER); say(fmtN(show[i], 2) + ' 秒' + (i === half ? '（半分）' : ''), 0, 41, i === half ? SHU : DIMC, 12, CENTER); pop();
  }
  let tx = cx + rr * Math.cos(ang), ty = cy + rr * Math.sin(ang); noStroke(); fill(...SHU); ellipse(tx, ty, 20, 20); fill(255); ellipse(tx, ty, 7, 7);
  // ---- まん中：針とねらい
  let dr = rr * 0.5, D2 = (v) => ((v - 90) * Math.PI) / 180; noStroke(); fill(...PANEL); ellipse(cx, cy, dr * 2, dr * 2); fill(...(done ? [190, 226, 208] : MIZU)); arc(cx, cy, dr * 2, dr * 2, D2(-wide00 / 2), D2(wide00 / 2), PIE); noFill(); stroke(...INK); strokeWeight(1.6); ellipse(cx, cy, dr * 2, dr * 2); for (let q = -150; q <= 180; q += 30) { let a = D2(q); line(cx + dr * 0.93 * Math.cos(a), cy + dr * 0.93 * Math.sin(a), cx + dr * Math.cos(a), cy + dr * Math.sin(a)); }
  for (let j = 0; j <= k && j < pts.length; j++) { stroke(...NAMARI, 110); strokeWeight(2); line(cx, cy, cx + dr * 0.8 * Math.cos(D2(pts[j])), cy + dr * 0.8 * Math.sin(D2(pts[j]))); } stroke(...SHU); strokeWeight(5); line(cx, cy, cx + dr * 0.88 * Math.cos(D2(now)), cy + dr * 0.88 * Math.sin(D2(now))); noStroke(); fill(...INK); ellipse(cx, cy, 16, 16);
  say(done ? '入った！　' + n + ' 周' : k + 1 + ' 周目：' + BOX00[at], cx, cy + dr * 0.55, done ? OKC : INK, 16, CENTER); say('輪は 1 周で 4 つの箱を通る（' + SLOW00 + ' 倍ゆっくり再生）', cx, height - 40, DIMC, 13, CENTER);
  side00(40 + w + 24, 92, width - w - 104, show, e0, n, round); autoBadge(); drawSelfTest();
}
function icon00(i, x, y, on) {             // 目・頭・手・画面の小さな絵
  stroke(...(on ? SHU : INK)); strokeWeight(2); noFill(); if (i === 0) { arc(x, y + 7, 42, 34, Math.PI * 1.13, Math.PI * 1.87); arc(x, y - 7, 42, 34, Math.PI * 0.13, Math.PI * 0.87); fill(...(on ? SHU : INK)); ellipse(x, y, 11, 11); } else if (i === 1) { ellipse(x, y, 28, 28); line(x - 7, y + 1, x - 1, y + 7); line(x - 1, y + 7, x + 8, y - 6); } else if (i === 2) cursorIcon(x - 9, y - 15, 26, on ? SHU : INK); else { rect(x - 21, y - 14, 42, 27, 4); line(x - 8, y + 17, x + 8, y + 17); line(x - 12, y - 1, x - 3, y - 1); line(x + 3, y - 1, x + 12, y - 1); }
}
function side00(x, y, w, t, e, n, round) { // 右：1 周の内訳と、直した時の効き方
  let h = height - y - 40; panelBox(x, y, w, h); let q = y + 30, bx = x + 20, bw = w - 40, c4 = [AOI, KIN, SHU, NAMARI], u = bx; say('1 周 ' + fmtN(round, 2) + ' 秒 × ' + n + ' 周 = ' + fmtN(round * n, 2) + ' 秒', bx, q, INK, 19);
  t.forEach((v, i) => { let d = (v / 0.9) * bw; noStroke(); fill(...c4[i]); rect(u, q + 16, d, 26); if (d > 24) say(i + 1, u + d / 2, q + 34, [255, 255, 255], 14, CENTER); u += d; }); say('1 周の内訳', bx, q + 60, DIMC, 13);
  let r = what00(time00, DIST00, wide00, EPS00[eps00]), top = Math.max(...r, 1e-6), all = total00(time00, DIST00, wide00, EPS00[eps00]), y2 = q + 92, lh = Math.min(34, (h - 330) / 5); say('1 か所だけ半分にすると、何秒縮む？（いま ' + fmtN(all, 2) + ' 秒）', bx, y2, INK, 14);
  r.forEach((v, i) => { let yy = y2 + 12 + i * lh; say(i < 4 ? i + 1 + ' ' + BOX00[i] : '残る割合 ε', bx, yy + 16, DIMC, 13); hbar(bx + 100, yy + 5, bw - 164, 13, v / top, i < 4 ? c4[i] : INK); say('−' + fmtN(v, 2), bx + bw, yy + 17, v === top ? SHU : INK, 14, RIGHT); });
  let g = { x: bx + 30, y: y2 + 5 * lh + 48, w: bw - 34, h: 0, x0: 1, x1: 7, y0: 0, y1: 5 }; g.h = y + h - g.y - 44; let xs = [], a = [], b = []; for (let k = 0; k <= 240; k++) { let v = 1 + k / 40; xs.push(v); a.push(total00(time00, Math.pow(2, v) / 2, 1, EPS00[eps00])); b.push((v * Math.LN2 * sumOf(time00)) / Math.log(1 / EPS00[eps00])); } g.y1 = Math.max(3, Math.ceil(a[240]));
  plotAxes(g, 'log₂(2D/W)：ねらいのむずかしさ', '時間 [秒]', [1, 2, 3, 4, 5, 6, 7], [0, g.y1 / 2, g.y1]); drawCurve(g, a, AOI, 2.5, xs); dashed([5, 5]); drawCurve(g, b, NAMARI, 1.5, xs); dashed(); let v0 = Math.log2((2 * DIST00) / wide00); noStroke(); fill(...SHU); ellipse(gX(g, v0), gY(g, all), 11, 11);
}
function mousePressed() { let w = width * 0.56, cx = 40 + w / 2, cy = 90 + (height - 130) / 2; if (Math.hypot(mouseX - cx, mouseY - cy) < Math.min(w * 0.36, (height - 230) / 2) + 80) { sel00 = Math.floor(((Math.atan2(mouseY - cy, mouseX - cx) + Math.PI * 2.5) % (2 * Math.PI)) / (Math.PI / 2)) % 4; autoOn = false; clock00 = 0; } return false; }
function keyPressed() {
  if (commonKey('interaction_loop', restart00)) return false;
  if (key >= '1' && key <= '4') sel00 = +key - 1; else if (key === LEFT_ARROW) time00[sel00] = Math.max(0.02, +(time00[sel00] - 0.02).toFixed(2)); else if (key === RIGHT_ARROW) time00[sel00] = Math.min(0.3, +(time00[sel00] + 0.02).toFixed(2)); else if (key === UP_ARROW) wide00 = Math.min(60, wide00 + 2); else if (key === DOWN_ARROW) wide00 = Math.max(2, wide00 - 2); else if (key === 'e' || key === 'E') eps00 = (eps00 + 1) % 3; else return false;
  autoOn = false; clock00 = 0; return false;
}

// やってみよう
// 1. ねらいの幅 W を半分にすると、時間も 2 倍になる？ 右のグラフの点を見ながら ↑↓ を押そう。
// 2. 機械の返事を 0.3 秒にすると、全体は何秒のびる？ 1 回の遅れが、周の数だけ効いてくる。
// 3. E で 1 周の正確さを変えよう。いちばん大きい箱を縮めるのと、どちらが効く？
// 4. ★ BASE00 を、スマートフォンやゲーム機を思いうかべて書きかえよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let t = BASE00, ok = true; for (let d = 3; d < 400; d += 7) for (let w of [2, 5, 11, 40]) for (let e of [0.15, 0.3, 0.5]) if (loops00(d, w, e) !== loopsForm00(d, w, e)) ok = false;
  check('周の数：1 周ずつ数えた答えと、対数の式が一致', ok); check('はじめからねらいの中なら、0 周で終わる', loops00(4, 10, 0.3) === 0 && loopsForm00(5, 10, 0.3) === 0 && walk00(4, 10, 0.3).length === 1);
  check('最後の周のあとは中、その前は外', [2, 10, 24].every((w) => { let p = walk00(DIST00, w, 0.3), n = p.length - 1; return Math.abs(p[n]) <= w / 2 + 1e-9 && Math.abs(p[n - 1]) > w / 2; }));
  let r = what00(t, DIST00, 10, 0.3), n = loopsForm00(DIST00, 10, 0.3); check('箱を半分にした得 = 周の数 × その箱の半分', t.every((v, i) => near(r[i], (n * v) / 2, 1e-9))); check('箱の中では、いちばん長い箱を半分にするのがいちばん得', argMax(r.slice(0, 4)) === argMax(t));
  check('距離と幅を同じ倍率で変えても、時間は同じ', [2, 5, 0.5].every((k) => near(total00(t, DIST00 * k, 10 * k, 0.3), total00(t, DIST00, 10, 0.3), 1e-9))); check('ε = 0.5 なら、幅を半分にするごとに、ちょうど 1 周ふえる', [3, 7, 20].every((w) => loopsForm00(DIST00, w / 2, 0.5) - loopsForm00(DIST00, w, 0.5) === 1));
  let q = true, last = 1e9; for (let w = 1; w <= 240; w++) { let v = total00(t, DIST00, w, 0.3); if (v > last + 1e-12) q = false; last = v; } check('ねらいを広くして、時間がのびることはない（広すぎれば 0）', q && last === 0); reportSelfTest();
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
