// ============================================
// 02 端と角のボタン ─ カーソルは画面の端で止まる。だから端と角のボタンは、行きすぎても外れない。
// 散らばりは、進む向きに SD σ、横向きに κσ。ボタンのどの辺からも 2.07 SD 以上はなれるように、できるだけ大きい σ（＝速い動き）を選ぶ。
// 時間 = a + b·log₂(A/We + 1)、We = 4.133σ、A = めざす距離（端なら、わざと画面の外をめざしてよい）。
// 宙に浮いた正方形をまっすぐ指すときは、ふつうのフィッツの式と同じ。端の使い方・κ・行きすぎの上限は、この教材で決めた模型。
// Z 画面 / メニュー　← → ボタンの大きさ　↑↓ 行きすぎてよい長さ　クリック はじめの場所　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const CUT02 = 0.05, SLOPE02 = 0.16;        // ★ フィッツの式の a [秒] と b [秒/ビット]
const SIDE02 = 0.4;                        // ★ κ：横向きの散らばり ÷ 進む向きの散らばり
const EDGE02 = 4.1327 / 2;                 // 辺から、何 SD はなれるか
const DESK02 = [960, 710];                 // 画面の大きさ（この中の数で計算する）
let wide02, over02, menu02, from02, clock02, demo02, dots02, list02, pie02;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { wide02 = 46; over02 = 240; menu02 = false; from02 = [480, 430]; clock02 = 0; demo02 = 0; renew02(); }
function boxSides02(x, y, w, h) { return [[1, 0, x + w], [-1, 0, -x], [0, 1, y + h], [0, -1, -y]]; }   // 四角を 4 つの辺（nx·x + ny·y ≤ c）で表す
function openSides02(x, y, w, h) { return boxSides02(x, y, w, h).filter((s, i) => !((i === 0 && x + w >= DESK02[0]) || (i === 1 && x <= 0) || (i === 2 && y + h >= DESK02[1]) || (i === 3 && y <= 0))); }   // 画面の端にくっついた辺は、なくなる
function plan02(sides, from, to, over) {   // いちばん速い動きを選ぶ → { r: A/We の最小, aim: めざす距離, sd, u: 向き, t: 時間 }
  let dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy), u = [dx / d, dy / d], best = { r: Infinity, aim: d, sd: 0, u, d };
  for (let i = 0; i <= 120; i++) { let A = d + (over * i) / 120, px = from[0] + u[0] * A, py = from[1] + u[1] * A, sd = Infinity; for (let [nx, ny, c] of sides) { let q = Math.hypot(nx * u[0] + ny * u[1], SIDE02 * (ny * u[0] - nx * u[1])); sd = Math.min(sd, (c - nx * px - ny * py) / (EDGE02 * q)); } if (sd > 0 && A / (2 * EDGE02 * sd) < best.r - 1e-9) best = { r: A / (2 * EDGE02 * sd), aim: A, sd, u, d }; }
  best.t = CUT02 + SLOPE02 * Math.log2(best.r + 1); return best;
}
function shots02(p, from, n, seed, clampOn) { rngPush(1200 + seed); let a = []; for (let i = 0; i < n; i++) { let v = p.aim + p.sd * randn(), s = SIDE02 * p.sd * randn(), x = from[0] + p.u[0] * v - p.u[1] * s, y = from[1] + p.u[1] * v + p.u[0] * s; a.push(clampOn ? [clampv(x, 0, DESK02[0]), clampv(y, 0, DESK02[1])] : [x, y]); } rngPop(); return a; }
function spots02(w) { let [W, H] = DESK02; return [['宙', 700, 170, SHU], ['上の端', 457 + 23 - w / 2, 0, AOI], ['右の端', W - w, 560, AOI], ['角', 0, H - w, OKC], ['角の近く', W - w - 8, 8, KIN]]; }   // 「角の近く」は、端から 8 だけはなれている
function renew02() {
  list02 = spots02(wide02).map(([name, x, y, col], i) => { let c = [x + wide02 / 2, y + wide02 / 2], real = plan02(openSides02(x, y, wide02, wide02), from02, c, over02), free = plan02(boxSides02(x, y, wide02, wide02), from02, c, over02), dots = shots02(real, from02, 120, i, true); let miss = dots.filter((p) => p[0] < x - 1e-9 || p[0] > x + wide02 + 1e-9 || p[1] < y - 1e-9 || p[1] > y + wide02 + 1e-9).length / dots.length; return { name, x, y, col, real, free, dots, miss }; });
  pie02 = menus02(30, 26, over02); clock02 = 0;
}
function menus02(row, r0, over) {          // 8 つの項目：縦のメニュー（1 行の高さ row）と、丸いメニュー（内側の半径 r0）→ 項目ごとの時間
  let list = [], pie = []; for (let k = 0; k < 8; k++) { list.push(plan02(boxSides02(-90, (k + 0) * row, 180, row), [0, 0], [0, (k + 0.5) * row], 0)); let a = (k * Math.PI) / 4, s = [[-Math.cos(a), -Math.sin(a), -r0], ...[1, -1].map((q) => { let e = a + (q * Math.PI) / 8; return [-q * Math.sin(e), q * Math.cos(e), 0]; })]; pie.push(plan02(s, [0, 0], [Math.cos(a) * (r0 + 4), Math.sin(a) * (r0 + 4)], over)); } return { list, pie };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock02 += dt; if (autoOn && clock02 > 9) { demo02 = (demo02 + 1) % 4; menu02 = demo02 % 2 === 1; from02 = demo02 === 2 ? [250, 520] : [480, 430]; wide02 = demo02 === 2 ? 30 : 46; renew02(); }
  kamiBg(); hudTitle('端と角のボタン', 'Z 画面 / メニュー　← → ボタンの大きさ　↑↓ 行きすぎてよい長さ　クリック はじめの場所　A 自動　R はじめから　S 画像を保存');
  let w = width * 0.64, x = 40, y = 92; if (menu02) drawMenus02(x, y, w, height - 134); else drawDesk02(x, y, w, height - 134); side02(x + w + 24, y, width - w - 104, height - 134); autoBadge(); drawSelfTest();
}
function deskAt02() { let w = width * 0.64, h = height - 134, k = Math.min(w / DESK02[0], (h - 60) / DESK02[1]); return { x: 40 + (w - DESK02[0] * k) / 2, y: 96, k }; }
function drawDesk02() {
  let { x, y, k } = deskAt02(), X = (v) => x + v * k, Y = (v) => y + v * k; noStroke(); fill(46, 51, 59, 26); rect(x + 4, y + 8, DESK02[0] * k, DESK02[1] * k, 4); stroke(...INK); strokeWeight(3); fill(...PANEL); rect(x, y, DESK02[0] * k, DESK02[1] * k, 3); let i0 = Math.floor(clock02 / 0.9) % 5;
  list02.forEach((q, i) => { btn(X(q.x), Y(q.y), wide02 * k, wide02 * k, '', q.col, false); noStroke(); fill(...q.col, 60); rect(X(q.x), Y(q.y), wide02 * k, wide02 * k, 4); let left = q.x > DESK02[0] / 2, ly = Y(q.y) + (q.y < 60 ? wide02 * k + 20 : -10); say(q.name, clampv(X(q.x + wide02 / 2), x + 30, x + DESK02[0] * k - 34), ly, INK, 14, CENTER); stroke(...q.col, 70); strokeWeight(1.5); line(X(from02[0]), Y(from02[1]), X(clampv(q.x + wide02 / 2, 0, DESK02[0])), Y(q.y + wide02 / 2)); noStroke(); let n = Math.min(q.dots.length, Math.floor(clock02 * 22)); for (let j = 0; j < n; j++) { let p = q.dots[j], bad = p[0] < q.x - 1e-9 || p[0] > q.x + wide02 + 1e-9 || p[1] < q.y - 1e-9 || p[1] > q.y + wide02 + 1e-9; fill(...(bad ? BADC : q.col), 150); ellipse(X(p[0]), Y(p[1]), 5, 5); } });
  let q = list02[i0], u = clampv(((clock02 % 0.9) - 0.1) / q.real.t, 0, 1), e = q.dots[Math.floor(clock02 / 4.5) % 120], ax = from02[0] + q.real.u[0] * q.real.aim, ay = from02[1] + q.real.u[1] * q.real.aim, s = minJerk(u), px = clampv(from02[0] + (ax - from02[0]) * s, 0, DESK02[0]), py = clampv(from02[1] + (ay - from02[1]) * s, 0, DESK02[1]); if (u >= 1) [px, py] = e; noStroke(); fill(...INK); ellipse(X(from02[0]), Y(from02[1]), 12, 12); say('はじめ', X(from02[0]) - 12, Y(from02[1]) + 5, DIMC, 13, RIGHT); cursorIcon(X(px), Y(py), 22, INK, u >= 1);
  say('点 = 合成の 120 回の着いた所。画面の外へ行きすぎたぶんは、端で止まる。どれも同じ大きさ（' + wide02 + '）のボタン', x, Y(DESK02[1]) + 26, DIMC, 13);
}
function drawMenus02(x, y, w, h) {
  let cx = x + w * 0.27, cy = y + h * 0.16, row = 30 * Math.min(1.5, h / 400), k = row / 30, it = Math.floor(clock02 / 1) % 8, u = clampv((clock02 % 1) / 0.6, 0, 1), names = ['コピー', '貼る', '切る', 'もどす', 'さがす', '名前', '印', '消す']; frameBox(x, y, w, h, 'メニュー 2 つ：8 つの項目');
  for (let i = 0; i < 8; i++) { stroke(...LINEC); strokeWeight(1); fill(...(i === it ? [253, 226, 216] : PANEL)); rect(cx - 90 * k, cy + i * row, 180 * k, row); say(names[i], cx - 74 * k, cy + (i + 0.65) * row, i === it ? SHU : INK, 15); say(fmtN(pie02.list[i].t, 2) + ' 秒', cx + 80 * k, cy + (i + 0.65) * row, DIMC, 13, RIGHT); } noStroke(); fill(...INK); ellipse(cx, cy, 10, 10); let q = pie02.list[it]; cursorIcon(cx, cy + q.aim * k * minJerk(u), 22, INK, u >= 1); say('縦のメニュー', cx, cy - 18, INK, 16, CENTER);
  let px = x + w * 0.73, py = y + h * 0.5, R = Math.min(w * 0.23, h * 0.38), r0 = 26 * k; for (let i = 0; i < 8; i++) { let a = (i * Math.PI) / 4 - Math.PI / 2; stroke(...LINEC); strokeWeight(1.5); fill(...(i === it ? [253, 226, 216] : PANEL)); arc(px, py, R * 2, R * 2, a - Math.PI / 8, a + Math.PI / 8, PIE); say(names[i], px + R * 0.7 * Math.cos(a), py + R * 0.7 * Math.sin(a) + 2, i === it ? SHU : INK, 15, CENTER); say(fmtN(pie02.pie[i].t, 2) + ' 秒', px + R * 0.7 * Math.cos(a), py + R * 0.7 * Math.sin(a) + 19, DIMC, 12, CENTER); } fill(...KAMI); stroke(...LINEC); ellipse(px, py, r0 * 2, r0 * 2); let p = pie02.pie[it], a = (it * Math.PI) / 4 - Math.PI / 2, v = Math.min(p.aim * k, R * 0.95) * minJerk(u); cursorIcon(px + v * Math.cos(a), py + v * Math.sin(a), 22, INK, u >= 1); say('丸いメニュー（向きだけ合えばよい）', px, y + h * 0.5 - R - 14, INK, 16, CENTER);
}
function side02(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, bw = w - 36, q = y + 28;
  if (menu02) { let a = pie02.list.map((p) => p.t), b = pie02.pie.map((p) => p.t), top = Math.max(...a, ...b); say('項目ごとの時間 [秒]', bx, q, INK, 16); let lh = Math.min(44, (h - 210) / 8); for (let i = 0; i < 8; i++) { let yy = q + 16 + i * lh; say(i + 1, bx, yy + 20, DIMC, 13); hbar(bx + 22, yy + 4, bw - 76, 10, a[i] / top, AOI); hbar(bx + 22, yy + 18, bw - 76, 10, b[i] / top, SHU); say(fmtN(a[i], 2), bx + bw, yy + 13, AOI, 12, RIGHT); say(fmtN(b[i], 2), bx + bw, yy + 27, SHU, 12, RIGHT); } let yy = q + 42 + 8 * lh; say('平均：縦 ' + fmtN(meanOf(a), 2) + '　丸 ' + fmtN(meanOf(b), 2) + ' 秒', bx, yy, INK, 16); sayBox('丸いメニューは、どの項目も同じ近さで、遠くへ行きすぎてもよい。でも、縦のメニューのいちばん上は、もっと近い。よく使うものが 1 つなら、縦でも負けない。', bx, yy + 28, bw, DIMC, 13); return; }
  say('時間 [秒]：宙に浮いていたら → いま', bx, q, INK, 15); let lh = Math.min(74, (h - 190) / 5), top = Math.max(...list02.map((r) => r.free.t)); list02.forEach((r, i) => { let yy = q + 16 + i * lh; say(r.name, bx, yy + 17, r.col, 15); say('外れ ' + fmtN(r.miss * 100, 0) + ' %', bx + bw, yy + 17, DIMC, 12, RIGHT); hbar(bx, yy + 25, bw - 50, 9, r.free.t / top, NAMARI); hbar(bx, yy + 38, bw - 50, 11, r.real.t / top, r.col); say(fmtN(r.free.t, 2), bx + bw, yy + 34, DIMC, 12, RIGHT); say(fmtN(r.real.t, 2), bx + bw, yy + 49, INK, 13, RIGHT); });
  sayBox('上の端が効くのは、まっすぐ上へ進むとき。ななめだと、端にそってすべって外れる。角は、どの向きから来ても受けとめる。端から 8 はなれただけの「角の近く」は、得がない。', bx, q + 40 + 5 * lh, bw, DIMC, 13);
}
function mousePressed() { let d = deskAt02(), px = (mouseX - d.x) / d.k, py = (mouseY - d.y) / d.k; if (!menu02 && px > 120 && px < DESK02[0] - 120 && py > 120 && py < DESK02[1] - 100) { from02 = [px, py]; autoOn = false; renew02(); } return false; }
function keyPressed() {
  if (commonKey('edges_and_corners', restart02)) return false;
  if (key === 'z' || key === 'Z') menu02 = !menu02; else if (key === LEFT_ARROW) wide02 = Math.max(16, wide02 - 6); else if (key === RIGHT_ARROW) wide02 = Math.min(76, wide02 + 6); else if (key === UP_ARROW) over02 = Math.min(480, over02 + 60); else if (key === DOWN_ARROW) over02 = Math.max(0, over02 - 60); else return false;
  autoOn = false; renew02(); return false;
}

// やってみよう
// 1. はじめの場所をクリックで動かそう。「上の端」が速くなるのは、どこから来るとき？
// 2. ↑↓ で行きすぎてよい長さを 0 にすると、端の得はどれだけ残る？
// 3. Z でメニューを見よう。いつも同じ 1 つを選ぶ人には、どちらがよい？
// 4. ★ SIDE02（横向きの散らばり）を 1 にすると、何が変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let W = DESK02[0], H = DESK02[1], S = [480, 430], t0 = (d, w) => CUT02 + SLOPE02 * Math.log2(d / w + 1); check('宙に浮いた正方形をまっすぐ指す時間は、フィッツの式と同じ', [[300, 40], [200, 16], [440, 70]].every(([d, w]) => near(plan02(boxSides02(100 + d - w / 2, 300 - w / 2, w, w), [100, 300], [100 + d, 300], 300).t, t0(d, w), 1e-9)));
  let ok = true, corner = true; for (let k = 0; k < 40; k++) { let from = [150 + (k % 8) * 90, 130 + Math.floor(k / 8) * 70]; for (let w of [20, 46, 70]) for (let [, x, y] of spots02(w)) { let c = [x + w / 2, y + w / 2], a = plan02(openSides02(x, y, w, w), from, c, 240).t, b = plan02(boxSides02(x, y, w, w), from, c, 240).t; if (a > b + 1e-12) ok = false; if (x === 0 && y === H - w && a > b - 0.02) corner = false; } } check('端や角にくっつけて、遅くなることはない（どこから来ても）', ok); check('角は、試した 40 か所のどこから来ても、宙より速い', corner);
  let far = plan02(openSides02(0, H - 46, 46, 46), S, [23, H - 23], 1e6), lim = Math.max(...[[1, 0], [0, 1]].map(([nx, ny]) => { let p = nx * far.u[0] + ny * far.u[1]; return Math.hypot(p, SIDE02 * (ny * far.u[0] - nx * far.u[1])) / (2 * Math.abs(p)); })); check('角へ、いくら行きすぎてよくても、時間は 0 や a にはならない（下の限りは a + b·log₂(1.5) 以上）', lim >= 0.5 && near(far.t, CUT02 + SLOPE02 * Math.log2(lim + 1), 0.002) && far.t > CUT02 + SLOPE02 * Math.log2(1.5) - 1e-9);
  let side = plan02(openSides02(700, 0, 46, 46), S, [723, 23], 240), fr = plan02(boxSides02(700, 0, 46, 46), S, [723, 23], 240), g0 = plan02(boxSides02(457, 0, 46, 46), S, [480, 23], 240).t - plan02(openSides02(457, 0, 46, 46), S, [480, 23], 240).t; check('端の得は、ななめから来ると小さくなる', g0 > 0.1 && fr.t - side.t < 0.5 * g0);
  let miss = spots02(46).map(([, x, y], i) => { let p = plan02(openSides02(x, y, 46, 46), S, [x + 23, y + 23], 240); return shots02(p, S, 4000, 50 + i, true).filter((q) => q[0] < x - 1e-9 || q[0] > x + 46 + 1e-9 || q[1] < y - 1e-9 || q[1] > y + 46 + 1e-9).length / 4000; }); check('どのボタンも、選んだ速さで外れは 7 % 以下。角がいちばん少ない', miss.every((m) => m < 0.07) && argMin(miss) === 3);
  let m = menus02(30, 26, 240), a = m.list.map((p) => p.t), b = m.pie.map((p) => p.t); check('丸いメニューは 8 つとも同じ時間。平均は縦より短いが、いちばん上の項目は縦のほうが速い', b.every((v) => near(v, b[0], 1e-6)) && meanOf(b) < meanOf(a) - 0.05 && a[0] < b[0]); check('縦のメニューは、下の項目ほど時間がかかる', a.every((v, i) => !i || v > a[i - 1])); reportSelfTest();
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
