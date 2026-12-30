// ============================================
// 10 線をたばねる ─ 80 冊の本の「いっしょに借りられた」つながりが 280 本。まっすぐ結ぶと、もつれた毛糸玉になる。分野ごとに線をたばねると、流れが見えてくる。
// 1 本の線は、本 → 分野 → まん中 → 分野 → 本 を通る、なめらかな曲線（B スプライン）。たばねる強さ β を 0 にすると、点を直線の上に引きもどして、まっすぐになる。
// その代わり、重なった線は 1 本ずつ追えなくなる。追える割合（線のまん中の近くにいる線の数から計算）は、この教材で決めた模型。
// ← → たばねる強さ　マウス 分野か本を選ぶとその線だけ　↑↓ 分野をえらぶ　N 新しいつながり　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const GR10 = 8, LF10 = 10, LK10 = 280;    // 分野、分野ごとの本、線の数
const FIELD10 = ['物語', '自然', '歴史', 'くらし', '芸術', '地図', '科学', '旅'];
const TINT10 = [[232, 116, 96], [136, 196, 116], [122, 170, 226], [236, 190, 92], [196, 150, 214], [104, 186, 184], [226, 150, 120], [170, 190, 120]];
let link10 = [], beta10 = 0, goal10 = 0.85, sel10 = -1, hot10 = -1, clock10 = 0, seed10 = 1, curve10 = [], met10 = [], now10 = null, made10 = -1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { seed10 = 1; beta10 = 0; goal10 = 0.85; sel10 = -1; hot10 = -1; clock10 = 0; load10(); }
function load10() { link10 = makeLinks10(seed10); met10 = rangeN(11).map((i) => measure10(link10.map((l) => path10(l, i / 10 * 0.99, 17)))); made10 = -1; }
function makeLinks10(s) {                // 太い流れを 4 組植える。残りはでたらめ
  seedRng(2200 + s); let out = [], big = [[0, 3], [1, 6], [2, 5], [4, 7]]; for (let i = 0; i < LK10; i++) { let u = rnd(), g = u < 0.6 ? big[rndInt(4)] : [rndInt(GR10), rndInt(GR10)], a = g[0] * LF10 + rndInt(LF10), b = g[1] * LF10 + rndInt(LF10); if (a === b) b = g[1] * LF10 + ((b + 1) % LF10); out.push([a, b]); } return out;
}
// ---- 円の上の場所と、たばねた曲線（円の半径を 1 とする）
function ang10(i) { let g = Math.floor(i / LF10), k = i % LF10; return ((g + 0.08 + (0.84 * (k + 0.5)) / LF10) / GR10) * 2 * Math.PI - Math.PI / 2; }
function leaf10(i) { let a = ang10(i); return [Math.cos(a), Math.sin(a)]; }
function hub10(g) { let a = ((g + 0.5) / GR10) * 2 * Math.PI - Math.PI / 2; return [0.55 * Math.cos(a), 0.55 * Math.sin(a)]; }
function ctrl10(l, beta) {               // 通り道の点を、β の分だけ残し、のこりは直線の上へ
  let g = l.map((i) => Math.floor(i / LF10)), p = leaf10(l[0]), q = leaf10(l[1]), c = g[0] === g[1] ? [p, hub10(g[0]), q] : [p, hub10(g[0]), [0, 0], hub10(g[1]), q], n = c.length - 1;
  return c.map((v, i) => [0, 1].map((k) => (i === 0 || i === n ? v[k] : beta * v[k] + (1 - beta) * (p[k] + ((q[k] - p[k]) * i) / n))));
}
function spline10(c, t) {                // はしを通る B スプライン（となりの点を、くり返しまぜて求める。点が 3 つなら 2 次、5 つなら 3 次）
  let n = c.length, p = Math.min(3, n - 1), kn = (i) => clampv(i - p, 0, n - p) / (n - p), k = p; while (k < n - 1 && t >= kn(k + 1)) k++; let d = rangeN(p + 1).map((j) => c[j + k - p].slice());
  for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) { let a = kn(j + k - p), b = kn(j + 1 + k - r), u = b > a ? (t - a) / (b - a) : 0; d[j] = [d[j - 1][0] * (1 - u) + d[j][0] * u, d[j - 1][1] * (1 - u) + d[j][1] * u]; } return d[p];
}
function path10(l, beta, n) { let c = ctrl10(l, beta); return rangeN(n).map((i) => spline10(c, i / (n - 1))); }
// ---- はかる：ぬった広さ、線の集まり具合、1 本を追える割合
function measure10(ps) {
  let M = 90, cell = new Float64Array(M * M), tot = 0; for (let p of ps) for (let i = 1; i < p.length; i++) { let L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), m = Math.max(1, Math.ceil(L * 45)); for (let k = 0; k < m; k++) { let u = (k + 0.5) / m, x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u; cell[Math.floor(((y + 1.01) / 2.02) * M) * M + Math.floor(((x + 1.01) / 2.02) * M)] += L / m; tot += L / m; } }
  let v = Array.from(cell).filter((q) => q > 0).sort((a, b) => b - a), disc = (Math.PI / 4) * M * M, mid = ps.map((p) => p[(p.length - 1) / 2]), s = 0; mid.forEach((a) => { let k = 0; for (let b of mid) if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03) k++; s += 1 / k; });
  return { ink: v.length / disc, top: sumOf(v.slice(0, Math.round(disc * 0.05))) / tot, trace: s / ps.length };   // ぬられたます目の割合、いちばんこい 5 % のます目に入る線の割合、まん中で見分けられる割合
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock10 += dt; let t = clock10 % 15; goal10 = t < 2 ? 0 : t < 6 ? (0.92 * (t - 2)) / 4 : 0.92; sel10 = t > 9 && t < 14 ? [0, 2, 4][Math.floor(clock10 / 15) % 3] + (t > 11.5 ? 1 : 0) : -1; } beta10 += (goal10 - beta10) * (1 - Math.exp(-dt / 0.12)); if (Math.abs(goal10 - beta10) < 0.002) beta10 = goal10;
  if (made10 !== beta10) { curve10 = link10.map((l) => path10(l, beta10, 25)); if (frameCount % 6 === 0 || beta10 === goal10 || !now10) now10 = measure10(link10.map((l) => path10(l, beta10, 17))); made10 = beta10; }
  yoruBg(); hudTitle('線をたばねる', '← → たばねる強さ　マウス・↑↓ 分野をえらぶ　N 新しいつながり　A 自動　R はじめから　S 画像を保存');
  let x = 30, y = 84, w = width * 0.62, h = height - 130, cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) / 2 - 58, c = drawingContext; noStroke(); fill(10, 15, 30); rect(x, y, w, h, 8); softDot(cx, cy, R * 1.2, [90, 110, 170], 0.16); hot10 = -1;
  let mx = (mouseX - cx) / R, my = (mouseY - cy) / R, md = Math.hypot(mx, my); if (md > 0.93 && md < 1.25) { let u = ((Math.atan2(my, mx) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI); let g = Math.floor(u * GR10); if (md > 1.07) hot10 = 100 + g; else { let best = 9; for (let i = 0; i < GR10 * LF10; i++) { let p = leaf10(i), d = Math.hypot(p[0] - mx, p[1] - my); if (d < best) { best = d; hot10 = i; } } } }
  let on = (l) => (hot10 >= 100 ? l.some((i) => Math.floor(i / LF10) === hot10 - 100) : hot10 >= 0 ? l.includes(hot10) : sel10 >= 0 ? l.some((i) => Math.floor(i / LF10) === sel10) : true), pickd = hot10 >= 0 || sel10 >= 0;
  for (let pass = 0; pass < 2; pass++) link10.forEach((l, i) => { let f = on(l); if ((f ? 1 : 0) !== pass) return; let p = curve10[i], a = TINT10[Math.floor(l[0] / LF10)], b = TINT10[Math.floor(l[1] / LF10)], al = f ? (pickd ? 0.85 : 0.34) : 0.05; c.lineWidth = f && pickd ? 1.8 : 1.3; for (let q = 0; q < 3; q++) { c.strokeStyle = css(mixCol(a, b, q / 2), al); c.beginPath(); for (let k = q * 8; k <= q * 8 + 8; k++) { let X = cx + p[k][0] * R, Y = cy + p[k][1] * R; if (k === q * 8) c.moveTo(X, Y); else c.lineTo(X, Y); } c.stroke(); } });
  for (let i = 0; i < GR10 * LF10; i++) { let p = leaf10(i), g = Math.floor(i / LF10); push(); translate(cx + p[0] * R * 1.03, cy + p[1] * R * 1.03); rotate(ang10(i)); noStroke(); fill(...TINT10[g], hot10 === i ? 255 : 200); rect(0, -R * 0.028, R * 0.055, R * 0.05, 1); pop(); }
  FIELD10.forEach((s, g) => { let a = ((g + 0.5) / GR10) * 2 * Math.PI - Math.PI / 2; say(s, cx + Math.cos(a) * R * 1.19, cy + Math.sin(a) * R * 1.16 + 5, sel10 === g || hot10 === 100 + g ? HOSHI : TINT10[g], 15, CENTER); });
  side10(x + w + 22, y, width - x - w - 52, h); let n = link10.filter(on).length; say(pickd ? 'いま光っている線　' + n + ' 本' : '太い流れを 4 組植えてある。たばねると、どれだかわかる？', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, 'たばねる強さ β'); knobBox = {}; drawKnob('beta', x + 20, y + 66, w - 40, goal10, 0, 0.99, '0 = まっすぐ', fmtN(beta10), false); let g = { x: x + 44, y: y + 118, w: w - 64, h: h * 0.3, x0: 0, x1: 1, y0: 0, y1: 1 }, xs = rangeN(11).map((i) => i / 10 * 0.99); plotAxes(g, 'たばねる強さ β', '割合', [0, 0.5, 1], [0, 0.5, 1]);
  [['ink', AIZOME], ['top', LEAF], ['trace', ENJI]].forEach(([k, col]) => { drawCurve(g, met10.map((m) => m[k]), col, 3, xs); noStroke(); fill(...col); ellipse(gX(g, beta10), gY(g, now10[k]), 11, 11); });
  let yy = g.y + g.h + 62; [['ぬられた広さ', now10.ink, AIZOME], ['こい所（5 %）に集まった線', now10.top, LEAF], ['1 本を追える割合（模型）', now10.trace, ENJI]].forEach(([s, v, col], k) => { say(s, x + 16, yy + k * 42, col, 14); say(fmtN(v * 100, 0) + ' %', x + w - 16, yy + k * 42, INK, 15, RIGHT); hbar(x + 16, yy + 8 + k * 42, w - 32, 9, v, col); });
  sayBox('たばねると、流れが太く見える代わりに、どの線がどこへ行くかは読めない。選んだ線だけ光らせる操作と、組にして使う。', x + 16, yy + 140, w - 32, DIMC, 13);
}
function mousePressed() { if (knobGrab()) { autoOn = false; goal10 = knobValue('beta'); } else if (hot10 >= 0) { autoOn = false; sel10 = hot10 >= 100 ? hot10 - 100 : Math.floor(hot10 / LF10); } return false; }
function mouseDragged() { if (knobHeld) goal10 = knobValue('beta'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('edge-bundling', restart10)) return false;
  if (key === RIGHT_ARROW) goal10 = Math.min(0.99, goal10 + 0.1); else if (key === LEFT_ARROW) goal10 = Math.max(0, goal10 - 0.1); else if (key === UP_ARROW) sel10 = sel10 >= GR10 - 1 ? -1 : sel10 + 1; else if (key === DOWN_ARROW) sel10 = sel10 < 0 ? GR10 - 1 : sel10 - 1; else if (key === 'n' || key === 'N') { seed10++; load10(); return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. β を 0 から上げて、4 組の太い流れが見えはじめる所をさがそう
// 2. 1 冊の本にマウスをのせると、たばねたままでも行き先がわかる？
// 3. 「線が多くて読めない」とき、たばねる・しぼる・数にまとめる。どれを選ぶ？
// 4. ★ hub10 の 0.55 を 0.8 にすると、たばはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let L = makeLinks10(1), ends = true, flat = true, uni = true;
  for (let l of L) for (let b of [0, 0.5, 0.95]) { let p = path10(l, b, 17), a = leaf10(l[0]), z = leaf10(l[1]), D = Math.hypot(z[0] - a[0], z[1] - a[1]); if (Math.hypot(p[0][0] - a[0], p[0][1] - a[1]) > 1e-12 || Math.hypot(p[16][0] - z[0], p[16][1] - z[1]) > 1e-12) ends = false; if (b === 0) for (let q of p) if (Math.abs((q[0] - a[0]) * (z[1] - a[1]) - (q[1] - a[1]) * (z[0] - a[0])) / D > 1e-9) flat = false; }
  check('どの強さでも、線の両はしは本の場所のまま', ends); check('強さ 0 では、280 本とも完全にまっすぐ', flat); for (let i = 0; i <= 20; i++) for (let n of [3, 5]) { let s = spline10(rangeN(n).map(() => [2, -3]), i / 20); if (!near(s[0], 2, 1e-12) || !near(s[1], -3, 1e-12)) uni = false; } check('曲線の重みの合計は 1（同じ点だけなら、その点のまま）', uni);
  let A = leaf10(0), c = ctrl10([0, 45], 1); check('強さ 1 では、分野の点とまん中をめざす', near(c[1][0], hub10(0)[0], 1e-12) && near(c[2][0], 0, 1e-12) && near(c[0][0], A[0], 1e-12)); let ok = [true, true, true]; for (let s = 1; s <= 3; s++) { let ls = makeLinks10(s), m = [0, 0.5, 0.92].map((b) => measure10(ls.map((l) => path10(l, b, 17)))); if (!(m[2].ink < m[0].ink)) ok[0] = false; if (!(m[2].top > m[1].top && m[1].top > m[0].top)) ok[1] = false; if (!(m[2].trace < m[1].trace && m[1].trace < m[0].trace)) ok[2] = false; }
  check('たばねると、ぬる広さがへる', ok[0]); check('たばねるほど、線はこい所に集まる', ok[1]); check('たばねるほど、1 本を追える割合は下がる', ok[2]); reportSelfTest();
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
