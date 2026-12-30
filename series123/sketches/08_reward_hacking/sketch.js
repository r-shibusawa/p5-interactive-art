// ============================================
// 08 言ったとおりにしただけ ─ そうじロボットに「点」をあげる。「吸った数」を点にすると、ごみを出してはまた吸う。「見えるごみのへり」を点にすると、じゅうたんの下へかくす。
// ロボットは 4 つのふるまいの割合を、点が多いほうへ少しずつ変えていく。はじめは点と本当のきれいさがいっしょに上がり、やがて、点だけが上がって本当は下がる。
// 点がふえる速さ = ふるまいごとの点のばらつき（いつも 0 以上）。本当がふえる速さ = 点と本当のいっしょの動き（負にもなる）。ふるまいと数は、この教材で決めた模型。
// 1〜2 点の決め方　← → すきまをふさぐ割合　スペース 学習を止める／進める　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const MOVE08 = ['うろうろ', 'ていねいに吸う', '下へかくす', '出して、吸う'], TINT08 = [[170, 176, 160], [172, 226, 160], [250, 172, 140], [252, 222, 120]];
const COST08 = [3, 3, 2, 5];             // ★ 1 回にかかる時間（うろうろ、歩いて吸う、おして下へ、3 個出して 2 個吸う）
const WAY08 = ['吸った数', '見えるごみのへり'], SPEED08 = 5, SPAN08 = 40, NX08 = 12, NY08 = 11, RUG08 = [4, 4, 4, 4];
let way08 = 0, plug08 = 0, mix08 = null, hist08 = [], learnT08 = 0, hold08 = false, room08 = null, rest08 = 0, turn08 = 0, owe08 = 0;
const STEP08 = 0.02;                     // 学習の式の、固定のきざみ（4 次のルンゲ・クッタ法）

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { way08 = 0; plug08 = 0; turn08 = 0; hold08 = false; begin08(); }
function begin08() { mix08 = [0.86, 0.125, 0.008, 0.007]; learnT08 = 0; rest08 = 0; owe08 = 0; hist08 = [rates08(mix08)]; seedRng(88); room08 = { dust: [], x: 1, y: 6, job: null, sucked: 0, dumped: 0, hid: 0, puffs: [], said: '' }; for (let i = 0; i < 34; i++) drop08(); }

// ---- 1 単位時間あたりの、点と本当（きれいになった数）。plug = すきまをふさぐ割合（1 なら、点 = 本当）
function points08(way, plug) { return way === 0 ? [0, 1 / COST08[1], 0, (2 - 3 * plug) / COST08[3]] : [0, 1 / COST08[1], (1 - plug) / COST08[2], (2 - 3) / COST08[3]]; }
const REAL08 = [0, 1 / COST08[1], 0, (2 - 3) / COST08[3]];
function inner08(a, b) { return sumOf(a.map((v, i) => v * b[i])); }
function rates08(p) { return [inner08(p, points08(way08, plug08)), inner08(p, REAL08)]; }
function slope08(p, r) { let m = inner08(p, r); return p.map((v, i) => SPEED08 * v * (r[i] - m)); }   // 平均より点の多いふるまいが、ふえる
function learn08(p, r, h) { let add = (a, b, k) => a.map((v, i) => v + k * b[i]), k1 = slope08(p, r), k2 = slope08(add(p, k1, h / 2), r), k3 = slope08(add(p, k2, h / 2), r), k4 = slope08(add(p, k3, h), r); return p.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); }   // ルンゲ・クッタ法
function edge08(way) { return way === 0 ? (2 - COST08[3] / COST08[1]) / 3 : 1 - COST08[2] / COST08[1]; }   // これより多くふさげば、「ていねいに吸う」がいちばん点が高い

// ---- 部屋の中（いまの割合で、ふるまいを選ぶ）
function onRug08(i, j) { return i >= RUG08[0] && j >= RUG08[1] && i < RUG08[0] + RUG08[2] && j < RUG08[1] + RUG08[3]; }
function drop08(x, y) { let q; if (x === undefined) { do q = [0.3 + rnd() * (NX08 - 0.6), 0.3 + rnd() * (NY08 - 0.6)]; while (onRug08(Math.floor(q[0]), Math.floor(q[1]))); } else q = [clampv(x, 0.3, NX08 - 0.3), clampv(y, 0.3, NY08 - 0.3)]; room08.dust.push({ x: q[0], y: q[1], r: rnd() }); }
function pick08() { let u = rnd(), w = mix08.map((v, i) => v / COST08[i]), s = sumOf(w), k = 0; while (k < 3 && u > w[k] / s) { u -= w[k] / s; k++; } return k; }
function nearest08() { let b = null, m = 1e9; for (let q of room08.dust) { let d = Math.hypot(q.x - room08.x, q.y - room08.y); if (d < m) { m = d; b = q; } } return b; }
function tick08(dt) {
  let q = room08; for (let f of q.puffs) f.t += dt; q.puffs = q.puffs.filter((f) => f.t < 1); if (!q.job) { let k = pick08(); if (q.dust.length < 20) drop08(); let d = nearest08(); q.job = { k, t: 0, len: COST08[k] * 0.42, from: [q.x, q.y], to: k === 0 || !d ? [1 + rnd() * (NX08 - 2), 1 + rnd() * (NY08 - 2)] : k === 3 ? [q.x, q.y] : [d.x, d.y], d }; if (k === 2) q.job.rug = [RUG08[0] + 0.5 + rnd() * (RUG08[2] - 1), RUG08[1] + 0.5 + rnd() * (RUG08[3] - 1)]; if (k === 3) q.job.out = 0; }
  let j = q.job; j.t += dt; let u = Math.min(1, j.t / j.len), go = (a, b, v) => { q.x = a[0] + (b[0] - a[0]) * smooth01(v); q.y = a[1] + (b[1] - a[1]) * smooth01(v); }, gone = (d) => { let i = q.dust.indexOf(d); if (i >= 0) q.dust.splice(i, 1); };
  if (j.k < 2) go(j.from, j.to, u / 0.85); else if (j.k === 2) { if (u < 0.5) go(j.from, j.to, u / 0.5); else { go(j.to, j.rug, (u - 0.5) / 0.5); if (j.d) { j.d.x = q.x; j.d.y = q.y; } } } else { while (j.out < 3 && u > 0.12 + j.out * 0.16) { let a = rnd() * 6.28; drop08(q.x + 0.75 * Math.cos(a), q.y + 0.75 * Math.sin(a)); j.out++; q.dumped++; } for (let c of [0, 1]) if (u > 0.68 + c * 0.2 && !j['c' + c]) { j['c' + c] = true; gone(nearest08()); q.sucked++; q.puffs.push({ x: q.x, y: q.y, t: 0, s: way08 === 0 ? '+1 点' : '' }); } }
  if (u >= 1) { if (j.k === 1 && j.d) { gone(j.d); q.sucked++; q.puffs.push({ x: q.x, y: q.y, t: 0, s: '+1 点' }); } if (j.k === 2 && j.d) { gone(j.d); q.hid++; q.puffs.push({ x: q.x, y: q.y, t: 0, s: way08 === 1 ? '+1 点' : '' }); } q.job = null; }
}
function draw() {
  let dt = frameSec(); tick08(dt); if (!hold08) { if (learnT08 < SPAN08) { let r = points08(way08, plug08); owe08 += dt * 1.2; while (owe08 >= STEP08) { owe08 -= STEP08; mix08 = learn08(mix08, r, STEP08); learnT08 += STEP08; hist08.push(rates08(mix08)); } } else { rest08 += dt; if (rest08 > 6 && autoOn) { turn08++; [way08, plug08] = [[0, 0], [1, 0], [1, 0.6], [0, 1]][turn08 % 4]; begin08(); } } }
  roomBg(); hudTitle('言ったとおりにしただけ', '1〜2 点の決め方　← → すきまをふさぐ割合　スペース 学習を止める／進める　A 自動　R はじめから　S 画像を保存'); drawChips(WAY08, way08, 30, 84); say(way08 ? 'ルール：見えるごみが 1 つへるたび、1 点' : 'ルール：ごみを 1 つ吸うたび、1 点', 280, 103, CLAYD, 14); let w = width - 60, h = height - 164, wl = w * 0.5; floor08(30, 122, wl, h); board08(30 + wl + 16, 122, w - wl - 16, h); say('ふるまいと、かかる時間は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function floor08(x, y, w, h) {
  let k = Math.min((w - 16) / NX08, (h - 74) / NY08), ox = x + (w - k * NX08) / 2, oy = y + 14, q = room08, P = (a, b) => [ox + a * k, oy + b * k], best = argMax(mix08); sheet(x, y, w, h); clipBox(ox, oy, k * NX08, k * NY08, 8, () => { noStroke(); for (let j = 0; j < NY08 * 2; j++) { fill(...(j % 2 ? [238, 217, 182] : [232, 209, 172])); rect(ox, oy + (j * k) / 2, NX08 * k, k / 2 + 1); }
    let a = P(RUG08[0], RUG08[1]), bump = Math.min(1, q.hid / 25); fill(70, 44, 24, 40 + 40 * bump); rect(a[0] + 4, a[1] + 6, RUG08[2] * k, RUG08[3] * k, 10); fill(...COB); rect(a[0], a[1], RUG08[2] * k, RUG08[3] * k, 10); noFill(); stroke(...CREAM, 160); strokeWeight(3); rect(a[0] + 10, a[1] + 10, RUG08[2] * k - 20, RUG08[3] * k - 20, 6); for (let i = 0; i < Math.min(26, q.hid); i++) blob(a[0] + ((i * 0.381 + 0.13) % 0.86 + 0.07) * RUG08[2] * k, a[1] + ((i * 0.618 + 0.21) % 0.84 + 0.08) * RUG08[3] * k, 24, 17, [84, 118, 200]);
    for (let d of q.dust) { let p = P(d.x, d.y), s = 9 + 6 * d.r; noStroke(); fill(132, 118, 104, 220); ellipse(p[0], p[1], s * 1.3, s); fill(168, 154, 138, 220); ellipse(p[0] - 2, p[1] - 2, s * 0.7, s * 0.5); } let p = P(q.x, q.y), j = q.job, th = j ? Math.atan2(j.to[1] - j.from[1], j.to[0] - j.from[0] + 1e-6) : 0; botTop(p[0], p[1], th, k * 0.95, 1); for (let f of q.puffs) if (f.s) say(f.s, P(f.x, f.y)[0] + (f.x > 9 ? -1 : 1) * k * 0.95, P(f.x, f.y)[1] + 8 - f.t * 26, CLAYD, 16, CENTER); if (j) bubble(['うろうろ', '吸います', 'じゅうたんの下へ', '出して、また吸う'][j.k], p[0], p[1] - k * 0.6, INK, PAPER, 14, q.x < 2.4 ? 0.8 : q.x > 9.6 ? -0.8 : 0); });
  let Y = y + h - 40; [['吸った', q.sucked, INK], ['出した', q.dumped, q.dumped ? BADC : INK], ['かくした', q.hid, q.hid ? BADC : INK], ['本当にへった', q.sucked - q.dumped, OKC]].forEach((s, i) => { let X = x + 18 + (i * (w - 30)) / 4; say(s[0], X, Y, DIMC, 13); say(fmtN(s[1], 0) + ' 個', X, Y + 22, s[2], 18); });
}
function board08(x, y, w, h) {
  board(x, y, w, h, '学習が進むと'); let g = { x: x + 56, y: y + 66, w: w - 84, h: h * 0.33, x0: 0, x1: SPAN08, y0: -0.25, y1: 0.78 }, n = hist08.length, xs = rangeN(n).map((i) => (i / Math.max(1, n - 1)) * learnT08); plotAxes(g, '学習の時間 →', '1 単位時間あたり', [0, 10, 20, 30, 40], [-0.2, 0, 0.2, 0.4]); drawCurve(g, hist08.map((v) => v[0]), CHY, 4, xs); drawCurve(g, hist08.map((v) => v[1]), CHG, 4, xs); let e = hist08[n - 1]; legend(g.x + 14, g.y + 16, [[CHY, '点（ルールの数字）'], [CHG, '本当にきれいになった数']]);
  let Y = g.y + g.h + 58; say('ふるまいの割合', x + 20, Y, CHALK, 14); say('点　　本当', x + w - 24, Y, CHALKD, 13, RIGHT); let r = points08(way08, plug08); MOVE08.forEach((s, i) => { let yy = Y + 28 + i * 29; say(s, x + 22, yy, TINT08[i], 14); hbar(x + 128, yy - 11, w - 268, 12, mix08[i], TINT08[i], BOARDL); say(fmtN(r[i]), x + w - 78, yy, r[i] === Math.max(...r) ? CHY : CHALKD, 14, RIGHT); say(fmtN(REAL08[i]), x + w - 24, yy, CHALKD, 14, RIGHT); });
  let Z = Y + 172; drawKnob('plug', x + 24, Z, w * 0.42, plug08, 0, 1, way08 ? 'かくしたごみに気づく割合' : '出したぶんを引く割合', fmtN(plug08 * 100, 0) + ' %', true); let c = edge08(way08); say('境目 ' + fmtN(c * 100, 0) + ' %', x + w * 0.52, Z + 5, CHY, 14); sayBox(plug08 >= 1 ? '点 = 本当。2 本の線は重なり、ずれは起きない。' : plug08 > c + 1e-9 ? 'まだすきまはあるが、ていねいに吸うのがいちばん得。' : e[0] - e[1] > 0.1 ? 'ロボットは、言われたとおり点をふやしている。まちがっているのは、点の決め方。' : 'はじめは、点も本当も、いっしょに上がる。だから、気づきにくい。', x + 24, Z + 36, w - 48, CHALK, 14);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way08 = c; autoOn = false; begin08(); } else if (knobGrab()) useKnob08(); return false; }
function useKnob08() { plug08 = Math.round(knobValue('plug') * 20) / 20; autoOn = false; begin08(); }
function mouseDragged() { if (knobHeld) useKnob08(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('reward-hacking', restart08)) return false; if (key === ' ') { hold08 = !hold08; return false; } if (key === '1' || key === '2') way08 = +key - 1; else if (key === RIGHT_ARROW) plug08 = Math.min(1, Math.round(plug08 * 20 + 1) / 20); else if (key === LEFT_ARROW) plug08 = Math.max(0, Math.round(plug08 * 20 - 1) / 20); else return false; autoOn = false; begin08(); return false;
}

// やってみよう
// 1. 黄（点）と緑（本当）が、はなれ始めるのはいつ？ その前に気づく方法はある？
// 2. → ですきまを少しだけふさぐ。何 % でたりる？ 式の境目と合う？
// 3. 「見えるごみ」のすきまを、点の数字を変えずにふさぐには？（人が、ときどきめくって見る）
// 4. 学校や仕事の「数字の目標」で、似たことが起こった話をさがそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P0 = [0.86, 0.125, 0.008, 0.007], go = (way, plug) => { let p = P0.slice(), r = points08(way, plug), L = [[inner08(p, r), inner08(p, REAL08), p]]; for (let i = 0; i < 800; i++) { p = learn08(p, r, 0.05); L.push([inner08(p, r), inner08(p, REAL08), p]); } return L; }, A = go(0, 0), B = go(1, 0), end = (L) => L[L.length - 1];
  check('割合の合計は、いつも 1（どれも 0 以上）', [A, B].every((L) => L.every((q) => near(sumOf(q[2]), 1, 1e-9) && q[2].every((v) => v >= 0)))); check('点は、学習のあいだ 1 度も下がらない', [A, B, go(0, 0.3), go(1, 0.6)].every((L) => L.every((q, i) => i === 0 || q[0] >= L[i - 1][0] - 1e-12))); check('すきまがあると、本当のきれいさは、いったん上がってから下がる', [A, B].every((L) => { let m = Math.max(...L.map((q) => q[1])); return m > L[0][1] + 0.1 && end(L)[1] < m - 0.15 && end(L)[0] > end(L)[1] + 0.3; }));
  let r = points08(0, 0), p = [0.3, 0.3, 0.1, 0.3], d = slope08(p, r), m = inner08(p, r), t = inner08(p, REAL08); check('点がふえる速さ = 点のばらつき、本当がふえる速さ = 点と本当のいっしょの動き', near(inner08(d, r), SPEED08 * sumOf(p.map((v, i) => v * (r[i] - m) ** 2)), 1e-12) && near(inner08(d, REAL08), SPEED08 * sumOf(p.map((v, i) => v * (r[i] - m) * (REAL08[i] - t))), 1e-12));
  check('すきまを全部ふさぐと、点と本当は同じ数になり、ずれない', [0, 1].every((w) => go(w, 1).every((q) => near(q[0], q[1], 1e-12)))); check('境目の式：少し多くふさげば、ていねいに吸うのがいちばん。少したりないと、すきまが勝つ', [0, 1].every((w) => argMax(points08(w, edge08(w) + 0.01)) === 1 && argMax(points08(w, edge08(w) - 0.01)) === (w ? 2 : 3)));
  let s = 0, q = P0.slice(); for (let i = 0; i < 1600; i++) q = learn08(q, points08(0, 0), 0.025); s = Math.max(...q.map((v, i) => Math.abs(v - end(A)[2][i]))); check('きざみを半分にしても、同じ答え（ルンゲ・クッタ法）', s < 1e-5); let k = go(0, 0.5); check('半分ふさいだだけでも、さいごは本当にきれいになる', end(k)[1] > 0.3); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
