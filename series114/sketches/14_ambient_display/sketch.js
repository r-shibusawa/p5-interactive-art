// ============================================
// 14 目のすみで知らせる 🔊 ─ 読書のじゃまをせずに、「雨が近い」を伝えたい。窓の空・植木の葉・ランプの色が、見ていないあいだに、ゆっくり変わる。
// 変わる速さが、気づく境目 θ より小さければ、目を奪わない。ちらっと見たときには、いまの様子がわかる。急ぎのときだけ、速く変えて気づかせる。
// 気づきやすさの曲線と θ は、この教材で決めた模型。本当の気づきやすさは、人・場所・見ている所で変わり、きっぱりした境目もない。
// 1〜3 変え方　← → 変える速さ　U 急な雨　Q 音の入／切　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const LIM14 = 0.05;                      // ★ 気づく境目 θ（1 秒に、全体の 5 % の変化。この教材で決めた数）
const WAY14 = ['すぐに変える', '静かに変える', 'とてもゆっくり'], SPD14 = [40, 0.8, 0.15];   // θ の何倍の速さまで変えてよいか
const LOOK14 = 7;                        // 読書中の人が、自分からちらっと見る間隔（秒）
let way14 = 1, rate14 = 0.8, clock14 = 0, sim14 = null, past14 = [], sum14 = [], stepLeft14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); sum14 = sum14.length ? sum14 : SPD14.map((r) => report14(r)); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { way14 = 1; rate14 = SPD14[1]; clock14 = 0; stepLeft14 = 0; sim14 = begin14(6); past14 = []; }

// ---- 模型。x = 本当の情報（雨の近さ 0〜1）、y = 画面に出ている量
function begin14(seed) { rngPush(seed); let s = { x: 0.2, y: 0.2, goal: 0.2, t: 0, next: 1.5, urgent: 0, v: 0, up: 0, look: LOOK14, caught: 0, seen: 0, err: 0, n: 0, st: 0 }; s.st = rngState; rngPop(); return s; }
function notice14(v) { return 0.9 / (1 + Math.exp(-(v - LIM14) / (0.04 * LIM14))); }   // 変わる速さ v のとき、1 秒あたり気づくわりあい
function step14(s, dt, mult) {           // 1 きざみ（固定 1/60 秒）
  rngSaved.push(rngState); rngState = s.st; s.t += dt; if (s.t >= s.next) { s.goal = rnd(); s.next = s.t + 14 + 10 * rnd(); if (s.urgent <= 0) s.jump = true; } s.urgent = Math.max(0, s.urgent - dt); let want = s.urgent > 0 ? 1 : s.goal; s.x += clampv(want - s.x, -0.25 * dt, 0.25 * dt);   // 雨の近さは、数秒で変わる
  let top = s.urgent > 0 ? 8 : mult, old = s.y; s.y += clampv(s.x - s.y, -top * LIM14 * dt, top * LIM14 * dt); s.v = Math.abs(s.y - old) / dt; s.up = Math.max(0, s.up - dt); if (s.up <= 0 && rnd() < notice14(s.v) * dt) { s.up = 2.2; s.caught++; s.why = '気づいた'; }
  s.look -= dt; if (s.look <= 0) { s.look = LOOK14; s.seen++; s.err += Math.abs(s.y - s.x); if (s.up <= 0) { s.up = 0.9; s.why = 'ちらっと見た'; } } s.st = rngState; rngPop();
}
function report14(mult) { let s = begin14(41); for (let i = 0; i < 60 * 600; i++) step14(s, 1 / 60, mult); return { caught: s.caught / 10, err: s.err / s.seen }; }   // 10 分ぶん：1 分あたり気を取られた回数と、見たときのずれ

function draw() {
  let dt = frameSec(); if (autoOn) { let a = Math.floor(clock14 / 14); clock14 += dt; let b = Math.floor(clock14 / 14); if (a !== b) { way14 = [1, 0, 2][b % 3]; rate14 = SPD14[way14]; } if (Math.floor((clock14 - dt) / 42) !== Math.floor(clock14 / 42)) sim14.urgent = 5; }
  stepLeft14 += dt; while (stepLeft14 >= 1 / 60) { step14(sim14, 1 / 60, rate14); stepLeft14 -= 1 / 60; if (Math.round(sim14.t * 60) % 6 === 0) { past14.push([sim14.x, sim14.y, sim14.v, sim14.up > 0 && sim14.why === '気づいた' ? 1 : 0]); if (past14.length > 400) past14.shift(); } }
  if (audioCtx) setBank([[196, 1], [294, 0.6 + 0.2 * (1 - sim14.y)], [392 - 24 * sim14.y, 0.35], [98, 0.3 + 0.7 * sim14.y]], 0.3);
  yoruBg(); hudTitle('目のすみで知らせる', '1〜3 変え方　← → 変える速さ　U 急な雨　Q・クリック 音　A 自動　R はじめから　S 画像を保存'); drawChips(WAY14, way14, 30, 84);
  let x = 30, y = 124, w = width * 0.6, h = height - 170; clipBox(x, y, w, h, 8, () => room14(x, y, w, h, sim14)); side14(x + w + 22, y, width - x - w - 52, h); soundBadge(30); say('気づく境目 θ と曲線は、この教材で決めた模型', 420, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function room14(x, y, w, h, s) {
  let c = drawingContext, v = s.y; gradBox(x, y, w, h, [58, 50, 60], [44, 38, 48]); let wx = x + w * 0.05, wy = y + h * 0.08, ww = w * 0.5, wh = h * 0.52; clipBox(wx, wy, ww, wh, 6, () => {   // 窓の空：晴れた星空 → 雨雲
    gradBox(wx, wy, ww, wh, mixCol([22, 34, 74], [58, 64, 78], v), mixCol([70, 92, 140], [98, 104, 114], v)); for (let i = 0; i < 46; i++) { let a = (Math.sin(i * 12.9898) * 43758.5) % 1, b = (Math.sin(i * 78.233) * 24634.6) % 1; a -= Math.floor(a); b -= Math.floor(b); noStroke(); fill(255, 246, 220, 220 * (1 - v)); ellipse(wx + a * ww, wy + b * wh * 0.7, 2 + (i % 3) * 0.6, 2 + (i % 3) * 0.6); } softDot(wx + ww * 0.8, wy + wh * 0.22, 44, [255, 244, 210], 0.9 * (1 - v)); noStroke(); fill(255, 246, 220, 255 * (1 - 0.9 * v)); ellipse(wx + ww * 0.8, wy + wh * 0.22, 32, 32);
    for (let i = 0; i < 12; i++) { let a = (i * 0.29 + s.t * 0.004) % 1.2 - 0.1; softDot(wx + a * ww, wy + wh * (0.12 + 0.2 * ((i * 0.41) % 1)), wh * 0.34, [150, 156, 168], 0.62 * v); } noStroke(); fill(...mixCol([24, 40, 44], [40, 48, 50], v)); for (let i = 0; i < 9; i++) ellipse(wx + (ww * i) / 8, wy + wh, ww * 0.2, wh * (0.3 + 0.12 * ((i * 5) % 3)));
    if (v > 0.55) { stroke(190, 206, 224, 170 * clampv((v - 0.55) / 0.3, 0, 1)); strokeWeight(1.3); for (let i = 0; i < 60; i++) { let a = (i * 0.618) % 1, b = (i * 0.377 + s.t * 0.7) % 1; line(wx + a * ww, wy + b * wh, wx + a * ww - 3, wy + b * wh + 13); } } });
  noFill(); stroke(120, 90, 60); strokeWeight(9); rect(wx, wy, ww, wh, 6); strokeWeight(5); line(wx + ww / 2, wy, wx + ww / 2, wy + wh); line(wx, wy + wh * 0.5, wx + ww, wy + wh * 0.5); let fl = y + h * 0.84; noStroke(); fill(104, 74, 48); rect(x, fl, w, h * 0.05); fill(74, 52, 38); rect(x, fl + h * 0.05, w, h * 0.12);
  let px = x + w * 0.16; fill(170, 96, 66); quad(px - 28, fl - 44, px + 28, fl - 44, px + 20, fl, px - 20, fl); for (let i = 0; i < 9; i++) { let u = (i - 4) / 4, a = -Math.PI / 2 + u * (0.55 + 0.75 * v), L = h * 0.19 * (1 - 0.2 * Math.abs(u)); push(); translate(px, fl - 42); rotate(a); fill(...mixCol([96, 160, 88], [128, 138, 84], v)); beginShape(); vertex(0, 0); vertex(L * 0.45, -L * 0.13); vertex(L, 0); vertex(L * 0.45, L * 0.13); endShape(CLOSE); pop(); }   // 雨が近いと、葉が開く
  lampShape(x + w * 0.88, fl, h * 0.34, 0.75, mixCol([255, 204, 120], [140, 176, 236], v)); let ox = x + w * 0.62, oy = fl, S = h * 0.36, up = s.up > 0, lx = up ? -1 : 0;   // 本を読む、ふくろう
  noStroke(); fill(132, 104, 82); ellipse(ox, oy - S * 0.42, S * 0.66, S * 0.86); fill(214, 190, 156); ellipse(ox, oy - S * 0.3, S * 0.4, S * 0.52); fill(110, 84, 66); ellipse(ox - S * 0.3, oy - S * 0.38, S * 0.16, S * 0.5); ellipse(ox + S * 0.3, oy - S * 0.38, S * 0.16, S * 0.5); triangle(ox - S * 0.26, oy - S * 0.72, ox - S * 0.22, oy - S * 0.94, ox - S * 0.08, oy - S * 0.8); triangle(ox + S * 0.26, oy - S * 0.72, ox + S * 0.22, oy - S * 0.94, ox + S * 0.08, oy - S * 0.8);
  for (let q of [-1, 1]) { let ex = ox + q * S * 0.13 + lx * S * 0.03, ey = oy - S * (up ? 0.66 : 0.62); fill(246, 236, 212); ellipse(ex, ey, S * 0.22, S * 0.22); fill(40, 34, 40); ellipse(ex + lx * S * 0.045, ey + (up ? -S * 0.01 : S * 0.055), S * 0.1, S * 0.1); } fill(226, 168, 70); triangle(ox - S * 0.035 + lx * S * 0.04, oy - S * 0.56, ox + S * 0.035 + lx * S * 0.04, oy - S * 0.56, ox + lx * S * 0.05, oy - S * 0.48); fill(...ENJI); quad(ox - S * 0.36, oy - S * 0.26, ox, oy - S * 0.18, ox, oy, ox - S * 0.36, oy - S * 0.08); quad(ox + S * 0.36, oy - S * 0.26, ox, oy - S * 0.18, ox, oy, ox + S * 0.36, oy - S * 0.08); fill(...KAMI); quad(ox - S * 0.33, oy - S * 0.29, ox, oy - S * 0.21, ox, oy - S * 0.17, ox - S * 0.33, oy - S * 0.25); quad(ox + S * 0.33, oy - S * 0.29, ox, oy - S * 0.21, ox, oy - S * 0.17, ox + S * 0.33, oy - S * 0.25);
  if (up) { fill(...KAMI); rect(ox - S * 0.42, oy - S * 1.22, 150, 30, 15); say(s.why === '気づいた' ? '！ 気を取られた' : '… ちらっと見た', ox - S * 0.42 + 75, oy - S * 1.22 + 20, s.why === '気づいた' ? ENJI : LEAF, 14, CENTER); } if (s.urgent > 0) say('急ぎ：もうすぐ雨。すぐ気づくように、速く変える', x + 18, y + h - 16, [255, 214, 130], 15);
}
function side14(x, y, w, h) {
  sheet(x, y, w, h, '本当の様子と、画面に出ている量'); let g = { x: x + 40, y: y + 58, w: w - 58, h: h * 0.22, x0: 0, x1: 400, y0: 0, y1: 1 }; plotAxes(g, '', '雨の近さ', [], [0, 1]); past14.forEach((p, i) => { if (p[3]) { stroke(...ENJI, 40); strokeWeight(2); line(gX(g, i), g.y, gX(g, i), g.y + g.h); } }); drawCurve(g, past14.map((p) => p[0]), DIMC, 1.5); drawCurve(g, past14.map((p) => p[1]), AIZOME, 3.5); say('灰 = 本当　青 = 画面　40 秒ぶん', x + 16, g.y + g.h + 20, DIMC, 13);
  let g2 = { x: g.x, y: g.y + g.h + 58, w: g.w, h: h * 0.17, x0: 0, x1: 2.4, y0: 0, y1: 1 }; plotAxes(g2, '変わる速さ ÷ θ', '1 秒に気づくわりあい（模型）', [0, 0.5, 1, 1.5, 2], [0, 1]); let xs = rangeN(97).map((i) => i / 40); drawCurve(g2, xs.map((u) => notice14(u * LIM14)), ENJI, 3, xs); let u = sim14.v / LIM14; stroke(...INK); strokeWeight(1); line(gX(g2, 1), g2.y, gX(g2, 1), g2.y + g2.h); noStroke(); fill(...AIZOME); ellipse(gX(g2, Math.min(2.4, u)), gY(g2, notice14(sim14.v)), 14, 14);
  let yy = g2.y + g2.h + 62; say('合成の 10 分ぶんでくらべる', x + 16, yy, INK, 15); say('気を取られた（回／分）', x + 60, yy + 22, ENJI, 12); say('見たときのずれ', x + w * 0.62, yy + 22, AIZOME, 12); sum14.forEach((r, k) => { let Y = yy + 46 + k * 26; say(k + 1, x + 16, Y, k === way14 ? ENJI : INK, 15); hbar(x + 36, Y - 11, w * 0.4 - 30, 12, r.caught / 5, ENJI); say(fmtN(r.caught, 1), x + w * 0.4 + 14, Y, INK, 13); hbar(x + w * 0.62, Y - 11, w * 0.38 - 66, 12, r.err / 0.4, AIZOME); say(fmtN(r.err), x + w - 14, Y, INK, 13, RIGHT); });
  say('いまの速さの上限　θ の ' + fmtN(rate14, 2) + ' 倍', x + 16, yy + 132, INK, 14); sayBox('速いと気を取られ、遅すぎると古い様子を見せてしまう。', x + 16, yy + 142, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way14 = c; rate14 = SPD14[c]; autoOn = false; } firstClick(); return false; }
function keyPressed() {
  if (commonKey('ambient-display', restart14)) return false; if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (key === 'u' || key === 'U') { sim14.urgent = 5; return false; }
  if (key >= '1' && key <= '3') { way14 = +key - 1; rate14 = SPD14[way14]; } else if (key === RIGHT_ARROW) { rate14 = Math.min(40, rate14 * 1.25); way14 = -1; } else if (key === LEFT_ARROW) { rate14 = Math.max(0.05, rate14 / 1.25); way14 = -1; } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 で、ふくろうが本から目を上げる回数をくらべよう
// 2. ← → で、気を取られず、ずれも小さい速さをさがそう
// 3. U を押すと、なぜ速く変える？ 何でも「急ぎ」にすると、どうなる？
// 4. 自分の部屋で、目のすみに置きたい知らせは何？ 何を使って見せる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let run = (m, sec, f) => { let s = begin14(8), top = 0; for (let i = 0; i < sec * 60; i++) { if (f) f(s, i); step14(s, 1 / 60, m); top = Math.max(top, s.v); } return [top, s]; };
  check('静かな変え方では、変わる速さがいつも境目 θ より小さい', run(SPD14[1], 200)[0] < LIM14 && run(SPD14[2], 200)[0] < LIM14); check('すぐに変えると、境目 θ をこえる', run(SPD14[0], 200)[0] > 2 * LIM14); check('急ぎのときだけは、静かな変え方でも境目をこえる', run(SPD14[1], 60, (s, i) => { if (i === 900) s.urgent = 5; })[0] > 2 * LIM14);
  check('気づきやすさは速いほど上がり、θ でちょうど半分', near(notice14(LIM14), 0.45, 1e-9) && rangeN(30).every((i) => !i || notice14(i * 0.005) >= notice14((i - 1) * 0.005))); sum14 = SPD14.map((r) => report14(r)); check('気を取られる回数は、すぐ ＞ 静か（5 分の 1 より少ない）', sum14[1].caught < 0.2 * sum14[0].caught && sum14[0].caught > 1);
  check('見たときのずれは、すぐ ＜ 静か ＜ とてもゆっくり', sum14[0].err < sum14[1].err && sum14[1].err < sum14[2].err && sum14[0].err < 0.02); let a = run(0.8, 50)[1], b = run(0.8, 50)[1]; check('同じ種なら同じ結果。画面の量は 0〜1 の中', a.y === b.y && a.caught === b.caught && a.y >= 0 && a.y <= 1); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? HOSHI : DIMY, 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
