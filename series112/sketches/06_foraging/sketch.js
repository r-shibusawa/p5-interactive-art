// ============================================
// 06 情報のにおいをたどる ─ 役に立つことを集めて、ページからページへ。読むほど新しいことは減る。いつあきらめて次へ行く？
// 1 ページで t 秒読んで得る量 g(t) = G·(1 − e^(−t/τ))。次のページまで移る時間は m 秒。平均の得る速さ R = 得た量 ÷（読む + 移る）。
// 限界価値の定理：その場の得る速さ g′(t) が、全体の平均の速さ R まで落ちたら去る。はじめから R より遅いページは、読まずに去る。
// リンクの「におい」が強いほど、良いページへ行ける割合が上がる。g の形、G、τ、においの効き方は、この教材で決めた模型。
// ← → 移る時間　↑↓ においの強さ　1〜4 あきらめ方　N 別のページ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const GOOD06 = 10, POOR06 = 3, TAU06 = 5;  // ★ 良いページ・うすいページの量 G と、読み終わりの速さ τ [秒]
const RULE06 = ['平均の速さで決める', 'いつも 3 秒', 'いつも 20 秒', '全部のページを同じ長さ（最良）'];
let move06, scent06, rule06, seed06, now06, pages06, at06, phase06, clock06, got06, total06, hist06, best06, spin06;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { move06 = 4; scent06 = 0.4; rule06 = 0; seed06 = 1; newWalk06(); }
function gain06(t, G) { return G * (1 - Math.exp(-t / TAU06)); }
function pGood06(s) { return 0.35 + 0.6 * clampv(s, 0, 1); }                    // においの強さ 0〜1 → 良いページへ行ける割合
function stay06(G, R) { return G / TAU06 > R ? TAU06 * Math.log(G / TAU06 / R) : 0; }   // その場の速さが R に落ちるまでの時間
function rate06(p, m, t1, t2) { return (p * gain06(t1, GOOD06) + (1 - p) * gain06(t2, POOR06)) / (m + p * t1 + (1 - p) * t2); }   // 平均の得る速さ
function mvt06(p, m) { let R = 0.01; for (let i = 0; i < 200; i++) R = rate06(p, m, stay06(GOOD06, R), stay06(POOR06, R)); return { R, t: [stay06(GOOD06, R), stay06(POOR06, R)] }; }   // R をくり返しで求める
function same06(p, m) { let G = p * GOOD06 + (1 - p) * POOR06, a = 0, b = 60; for (let i = 0; i < 60; i++) { let t = (a + b) / 2, v = (G / TAU06) * Math.exp(-t / TAU06) * (m + t) - G * (1 - Math.exp(-t / TAU06)); if (v > 0) a = t; else b = t; } return a; }   // 1 種類だけのときの接線の条件（二分法）
function newWalk06() {
  rngPush(1206 + seed06 * 31); pages06 = Array.from({ length: 60 }, () => ({ good: rnd() < pGood06(scent06), lines: Array.from({ length: 9 }, () => 0.45 + 0.5 * rnd()), k: rndInt(5) })); rngPop();
  at06 = 0; phase06 = 'read'; clock06 = 0; got06 = 0; total06 = 0; hist06 = [[0, 0]]; best06 = mvt06(pGood06(scent06), move06); spin06 = 0;
}
function limit06(good) { if (rule06 === 0) return best06.t[good ? 0 : 1]; if (rule06 === 1) return 3; if (rule06 === 2) return 20; return same06(pGood06(scent06), move06); }
function advance06(dt) {                   // dt 秒進める（読む → 移る → 読む …）
  let left = dt; for (let q = 0; q < 50 && left > 1e-9; q++) { let p = pages06[at06 % 60], lim = phase06 === 'read' ? limit06(p.good) : move06, d = Math.min(left, Math.max(0, lim - clock06)); if (phase06 === 'read') got06 += gain06(clock06 + d, p.good ? GOOD06 : POOR06) - gain06(clock06, p.good ? GOOD06 : POOR06); clock06 += d; total06 += d; left -= d; if (clock06 >= lim - 1e-9) { if (phase06 === 'move') at06++; phase06 = phase06 === 'read' ? 'move' : 'read'; clock06 = 0; } }
  let h = hist06[hist06.length - 1]; if (total06 - h[0] > 0.5) hist06.push([total06, got06]);
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; spin06 += dt; advance06(dt * 3); if (total06 > 150) { seed06++; if (autoOn) { rule06 = (rule06 + 1) % 3; move06 = [4, 4, 12, 2][seed06 % 4]; scent06 = [0.4, 0.9, 0.1][seed06 % 3]; } newWalk06(); }
  kamiBg(); hudTitle('情報のにおいをたどる', '← → 移る時間　↑↓ においの強さ　1〜4 あきらめ方　N 別のページ　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 92, w = width * 0.56, h = height - 134; desk06(x, y, w, h); side06(x + w + 24, y, width - w - 104, h); autoBadge(); drawSelfTest();
}
function desk06(x, y, w, h) {
  panelBox(x, y, w, h); let cw = w * 0.36, ch = h * 0.62, cx = x + w * 0.5, cy = y + h * 0.44, u = phase06 === 'move' ? minJerk(clock06 / move06) : 0; clipBox(x + 1, y + 1, w - 2, h - 2, () => {
    for (let k = -1; k <= 2; k++) { let i = at06 + k; if (i < 0) continue; let p = pages06[i % 60], X = cx + (k - u) * w * 0.46, s = 1 - 0.22 * Math.min(1, Math.abs(k - u)), read = k === 0 && phase06 === 'read' ? clock06 : k === 0 && phase06 === 'move' ? limit06(p.good) : k < 0 ? limit06(p.good) : 0; page06(X, cy, cw * s, ch * s, p, 1 - Math.exp(-read / TAU06), k); }
    let x1 = cx + cw * 0.4, x2 = cx + w * 0.46 - cw * 0.3; for (let k = 0; k < 12; k++) { let v = (k / 12 + spin06 * 0.13) % 1, a = scent06 * (1 - Math.abs(2 * v - 1)); softDot(x1 + (x2 - x1) * v, cy - ch * 0.42 + 16 * Math.sin(v * 9 + k), 15, KIN, 0.75 * a); }
  });
  let q = y + h - 104, G = pages06[at06 % 60].good ? GOOD06 : POOR06, inst = phase06 === 'read' ? (G / TAU06) * Math.exp(-clock06 / TAU06) : 0, bx = x + 24, bw = w - 48; say(phase06 === 'read' ? '読んでいる ' + fmtN(clock06, 1) + ' 秒' : '次のページへ ' + fmtN(clock06, 1) + ' 秒', bx, q, INK, 17); say('3 倍はやく再生　' + (at06 + 1) + ' ページ目', bx + bw, q, DIMC, 13, RIGHT);
  say('その場の速さ', bx, q + 32, DIMC, 13); hbar(bx + 100, q + 21, bw - 160, 13, inst / 2, KIN); say(fmtN(inst, 2), bx + bw, q + 33, INK, 14, RIGHT); let R = best06.R, X = bx + 100 + (bw - 160) * (R / 2); stroke(...SHU); strokeWeight(3); line(X, q + 14, X, q + 42); say('ここまで落ちたら去る：平均の速さ ' + fmtN(R, 2), clampv(X, bx + 100, bx + bw - 230), q + 62, SHU, 13); say('においの強さ ' + fmtN(scent06, 1) + '：良いページへ行く割合 ' + fmtN(pGood06(scent06) * 100, 0) + ' %', bx, q + 86, DIMC, 13);
}
function page06(X, Y, w, h, p, read, k) {  // 1 枚のページ：読んだ所は色がつく
  let x = X - w / 2, y = Y - h / 2; noStroke(); fill(46, 51, 59, 24); rect(x + 4, y + 7, w, h, 8); stroke(...(k === 0 ? INK : LINEC)); strokeWeight(k === 0 ? 2 : 1.4); fill(...PANEL); rect(x, y, w, h, 8); noStroke(); fill(...(p.good ? SHU : NAMARI)); rect(x + w * 0.08, y + h * 0.05, w * (0.4 + 0.08 * p.k), h * 0.035, 3); let lh = (h * 0.78) / 9;
  for (let i = 0; i < 9; i++) { let on = clampv(read * 9 - i, 0, 1), L = w * 0.84 * p.lines[i], yy = y + h * 0.15 + i * lh, ink = p.good || i % 3 === 0; fill(226, 231, 233); rect(x + w * 0.08, yy, L, lh * 0.45, 3); if (on > 0) { fill(...(ink ? [243, 176, 146] : [200, 208, 212])); rect(x + w * 0.08, yy, L * on, lh * 0.45, 3); } } say(p.good ? '内容の多いページ' : 'うすいページ', X, y + h + 20, p.good ? SHU : DIMC, 13, CENTER);
}
function side06(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, g = { x: x + 44, y: y + 60, w: w - 64, h: h * 0.36, x0: -14, x1: 24, y0: 0, y1: 10.5 }, xs = [], a = [], b = []; for (let k = 0; k <= 96; k++) { let t = k / 4; xs.push(t); a.push(gain06(t, GOOD06)); b.push(gain06(t, POOR06)); } say('読む時間と、得た量', bx, y + 28, INK, 15); plotAxes(g, '← 移る時間　｜　読む時間 [秒] →', '得た量', [-10, 0, 10, 20], [0, 5, 10]);
  stroke(...LINEC); strokeWeight(1.5); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); drawCurve(g, a, SHU, 3, xs); drawCurve(g, b, NAMARI, 3, xs); let R = best06.R; dashed([6, 5]); best06.t.forEach((t, i) => { if (t <= 0) return; let v = gain06(t, i ? POOR06 : GOOD06), l = Math.max(-14, t - v / R), r = Math.min(24, t + 5); stroke(...AOI); strokeWeight(2); line(gX(g, l), gY(g, v + R * (l - t)), gX(g, r), gY(g, v + R * (r - t))); }); dashed(); best06.t.forEach((t, i) => { noStroke(); fill(...(t > 0 ? AOI : BADC)); ellipse(gX(g, t), gY(g, gain06(t, i ? POOR06 : GOOD06)), 11, 11); }); say('青の点線の傾き = 平均の速さ R。接する所で去る', g.x + g.w, g.y + g.h + 50, AOI, 12, RIGHT);
  let q = g.y + g.h + 84, p = pGood06(scent06), s = same06(p, move06), rs = [best06.R, rate06(p, move06, 3, 3), rate06(p, move06, 20, 20), rate06(p, move06, s, s)]; say('あきらめ方と、平均の得る速さ（計算）', bx, q, INK, 15); RULE06.forEach((n, i) => { let yy = q + 10 + i * 40; say(i + 1 + ' ' + n, bx, yy + 16, i === rule06 ? SHU : INK, 13); hbar(bx, yy + 22, w - 96, 10, rs[i] / 1.4, i === rule06 ? SHU : AOI); say(fmtN(rs[i], 2), x + w - 18, yy + 32, INK, 14, RIGHT); });
  let yy = q + 184; say('この道のりの速さ ' + fmtN(total06 > 0 ? got06 / total06 : 0, 2) + '（' + fmtN(total06, 0) + ' 秒で ' + fmtN(got06, 0) + '）', bx, yy + 4, INK, 14); sayBox('良いページ ' + fmtN(best06.t[0], 1) + ' 秒、うすいページ ' + fmtN(best06.t[1], 1) + ' 秒で去る。移るのが大変なほど長くとどまり、においが頼れるほど、うすいページをすぐ捨てる。', bx, yy + 30, w - 36, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('foraging', restart06)) return false;
  if (key >= '1' && key <= '4') rule06 = +key - 1; else if (key === LEFT_ARROW) move06 = Math.max(1, move06 - 1); else if (key === RIGHT_ARROW) move06 = Math.min(14, move06 + 1); else if (key === UP_ARROW) scent06 = Math.min(1, +(scent06 + 0.1).toFixed(1)); else if (key === DOWN_ARROW) scent06 = Math.max(0, +(scent06 - 0.1).toFixed(1)); else if (key === 'n' || key === 'N') seed06++; else return false;
  autoOn = false; newWalk06(); return false;
}

// やってみよう
// 1. 移る時間を 1 秒と 14 秒にすると、去る時機はどう変わる？
// 2. においを 0 から 1 に上げると、うすいページは何秒読む？ 0 秒になるのはなぜ？
// 3. 2（3 秒）と 3（20 秒）で、いちばん損をするのはどんなとき？
// 4. ★ GOOD06 と POOR06 を両方 2 倍にすると、去る時機は変わる？ 予想してからためそう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true, tan = true, C = [[0.5, 2], [0.5, 6], [0.8, 4], [0.35, 14]]; for (let [p, m] of C) { let b = mvt06(p, m), top = 0, at = [0, 0]; for (let i = 0; i <= 200; i++) for (let j = 0; j <= 100; j++) { let r = rate06(p, m, i * 0.125, j * 0.125); if (r > top) { top = r; at = [i * 0.125, j * 0.125]; } } if (top > b.R + 1e-9 || !near(top, b.R, 2e-3 * b.R) || !near(at[0], b.t[0], 0.3) || !near(at[1], b.t[1], 0.4)) ok = false; for (let k = 0; k < 2; k++) if (b.t[k] > 0 && !near((([GOOD06, POOR06][k] / TAU06) * Math.exp(-b.t[k] / TAU06)) / b.R, 1, 1e-6)) tan = false; }
  check('限界価値の定理の答えは、総当たり（200 × 100 通り）でいちばん速い去り方と一致', ok); check('読む価値のあるページでは、去る時の速さ = 平均の速さ R', tan); let t1 = same06(1, 4); check('1 種類だけなら、移る時間のぶん左の点から引いた接線の接点で去る', near(gain06(t1, GOOD06) / (4 + t1), (GOOD06 / TAU06) * Math.exp(-t1 / TAU06), 1e-9) && near(t1, mvt06(1, 4).t[0], 1e-6));
  let l = [1, 3, 6, 10, 14].map((m) => mvt06(0.6, m)); check('移る時間が長いほど、長くとどまり、平均の速さは下がる', l.every((b, i) => !i || (b.t[0] > l[i - 1].t[0] && b.R < l[i - 1].R))); let s = [0, 0.3, 0.6, 1].map((v) => mvt06(pGood06(v), 4)); check('においが強いほど平均の速さが上がり、うすいページには長くいない', s.every((b, i) => !i || (b.R > s[i - 1].R && b.t[1] <= s[i - 1].t[1])));
  check('はじめの速さが R より遅いページは、読まずに去る', mvt06(0.8, 2).t[1] === 0 && POOR06 / TAU06 < mvt06(0.8, 2).R); check('どの「いつも同じ秒数」も、定理の去り方より速くはならない', C.every(([p, m]) => { let R = mvt06(p, m).R; for (let t = 0.5; t < 40; t += 0.5) if (rate06(p, m, t, t) > R + 1e-9) return false; return true; })); reportSelfTest();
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
