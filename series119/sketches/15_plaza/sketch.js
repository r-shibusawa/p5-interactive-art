// ============================================
// 15 広場 ─ 朝の駅前。36 人が門から門へ歩き、配達のロボットたちが店のあいだを走る。人の流れ（03）、不快さの地図（00）、よけ方（05）を 1 つに集めた作品。
// 台数・速さ・人からあける間を変えると、広場の気持ちよさと、仕事の速さが変わる。この 3 つの設定では、片方を上げると、もう片方が下がる。どこがちょうどよいかは、広場を使う人が決める。
// 歩いた跡は、足あとの絵になる。人の足あとの色は、行き先の門。ロボットは、だいだいの線。気持ちよさ = 1 − 不快さの平均、は、この教材で決めた模型。
// 1 いそぐ　2 ほどほど　3 ひかえめ　← → 台数　↑↓ 速さ　Z X あける間　P 足あとだけ　C 足あとを消す　N 別の朝　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const WIDE15 = 18, DEEP15 = 11, DT15 = 1 / 60;   // 広場（m）と、固定のきざみ（秒。先に速さ、次に位置）
const PEOPLE15 = 36;                     // ★ 人の数
const SETS15 = [{ bots: 8, spd: 1.5, room: 0.7 }, { bots: 5, spd: 1.0, room: 0.95 }, { bots: 4, spd: 0.7, room: 1.2 }], NAMES15 = ['いそぐ', 'ほどほど', 'ひかえめ'];
const GATE15 = [[0.4, 3], [0.4, 8.4], [17.6, 2.6], [17.6, 8], [9, 10.6]], SHOP15 = [[3.4, 1.1], [8.9, 1.1], [14.4, 1.1], [4.2, 9.9], [13.8, 9.9]];
const ROCK15 = [[9, 5.4, 1.35], [4.8, 5.6, 0.45], [13.3, 5.2, 0.45]];   // 噴水と、2 本の木 [x, y, 半径]
const GCOL15 = [[66, 128, 182], [92, 150, 90], [198, 74, 112], [130, 104, 160], [40, 150, 150]];
let set15 = null, pick15 = 1, seed15 = 1, sim15 = null, clock15 = 0, left15 = 0, art15 = null, only15 = false, bench15 = null, view15 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); art15 = null; }
function restart15() { pick15 = 1; set15 = { ...SETS15[1] }; seed15 = 1; clock15 = 0; only15 = false; fresh15(); }
function fresh15() { sim15 = makeSim15(seed15, set15); left15 = 0; art15 = null; if (!bench15) bench15 = SETS15.map((s) => makeSim15(77, s)); }

// ---- 広場の模型
function makeSim15(seed, set) { rngPush(seed * 401); let s = { p: [], b: [], t: 0, done: 0, bad: 0, st: 0, seed }; for (let i = 0; i < PEOPLE15; i++) { let q; for (let k = 0; k < 300; k++) { q = { x: 1 + 16 * rnd(), y: 1.6 + 7.8 * rnd() }; if (ROCK15.every((r) => Math.hypot(r[0] - q.x, r[1] - q.y) > r[2] + 0.4) && s.p.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 0.6)) break; } s.p.push({ ...q, vx: 0, vy: 0, v0: 1.0 + 0.4 * rnd(), goal: rndInt(5), aim: 1.6 * (rnd() - 0.5), th: rnd() * 6.2832, walk: rnd() * 0.6 }); } s.st = rngState; rngPop(); bots15(s, set.bots); return s; }
function bots15(s, n) { while (s.b.length > n) s.b.pop(); while (s.b.length < n) { let k = s.b.length, d = SHOP15[k % 5]; s.b.push({ x: d[0] + (k > 4 ? 0.9 : 0), y: d[1] + (d[1] < 5 ? 0.5 : -0.5), vx: 0, vy: 0, goal: (k + 2) % 5, th: 0, wait: 0.3 * k, load: true }); } }
function steer15(a, gx, gy, spd) {       // 行きたい速度。噴水や木が前にあれば、わきへ回る
  let dx = gx - a.x, dy = gy - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; for (let r of ROCK15) { let px = r[0] - a.x, py = r[1] - a.y, f = px * ux + py * uy, c = ux * py - uy * px, R = r[2] + 0.55; if (f > 0 && f < Math.min(L, R + 2) && Math.abs(c) < R) { let k = (1 - Math.abs(c) / R) * 1.4, sg = c >= 0 ? 1 : -1, nx = ux + uy * sg * k, ny = uy - ux * sg * k, m = Math.hypot(nx, ny); ux = nx / m; uy = ny / m; } } return [ux * spd, uy * spd];
}
function step15(s, dt, set) {
  s.t += dt; rngSaved.push(rngState); rngState = s.st; let all = s.p.concat(s.b), nP = s.p.length, n = all.length, fx = new Float64Array(n), fy = new Float64Array(n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let a = all[i], b = all[j], dx = a.x - b.x, dy = a.y - b.y; if (dx * dx + dy * dy > 6.5) continue; let f = pairPush(dx, dy, 0, 0, 0.5); fx[i] += f[0]; fy[i] += f[1]; if (j >= nP) f = pairPush(dx, dy, 0, 0, i < nP ? set.room : 0.75); fx[j] -= f[0]; fy[j] -= f[1]; }   // ロボットは、人から room だけあけようとする
  all.forEach((a, i) => { let bot = i >= nP, g = bot ? SHOP15[a.goal] : GATE15[a.goal], gx = g[0] + (bot || g[1] < 10 ? 0 : a.aim), gy = bot ? g[1] + (g[1] < 5 ? 0.45 : -0.45) : g[1] + (g[1] < 10 ? a.aim * 0.6 : 0), d = Math.hypot(gx - a.x, gy - a.y), w = steer15(a, gx, gy, bot ? Math.min(set.spd, 0.25 + d * 1.2) : a.v0); if (bot && a.wait > 0) { a.wait -= dt; w = [0, 0]; }
    for (let r of ROCK15) { let q = Math.hypot(a.x - r[0], a.y - r[1]) || 1, f = PUSHA * Math.exp((r[2] + 0.25 - q) / 0.2); fx[i] += (f * (a.x - r[0])) / q; fy[i] += (f * (a.y - r[1])) / q; } a.vx += ((w[0] - a.vx) / TAU0 + fx[i]) * dt; a.vy += ((w[1] - a.vy) / TAU0 + fy[i]) * dt; let v = Math.hypot(a.vx, a.vy), top = bot ? set.spd : 1.8; if (v > top) { a.vx *= top / v; a.vy *= top / v; } a.x += a.vx * dt; a.y += a.vy * dt; v = Math.min(v, top); if (v > 0.1) a.th += clampv(angDiff(Math.atan2(a.vy, a.vx), a.th), -5 * dt, 5 * dt); if (!bot) a.walk += v * dt;
    if (bot ? d < 0.45 && a.wait <= 0 : d < 0.7) { if (bot) { if (a.load) s.done++; a.load = !a.load; a.wait = 0.7; a.goal = (a.goal + 1 + rndInt(4)) % 5; } else { a.goal = (a.goal + 1 + rndInt(4)) % 5; a.aim = 1.6 * (rnd() - 0.5); } } });
  for (let k = 0; k < 3; k++) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let a = all[i], b = all[j], dx = a.x - b.x, dy = a.y - b.y, lim = i < nP && j < nP ? 0.4 : i < nP ? 0.48 : 0.58, d2 = dx * dx + dy * dy; if (d2 >= lim * lim) continue; let d = Math.sqrt(d2) || 1e-6, m = (lim - d) / 2 / d; a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; } for (let a of all) { for (let r of ROCK15) { let q = Math.hypot(a.x - r[0], a.y - r[1]) || 1, R = r[2] + 0.2; if (q < R) { a.x = r[0] + ((a.x - r[0]) / q) * R; a.y = r[1] + ((a.y - r[1]) / q) * R; } } a.x = clampv(a.x, 0.25, WIDE15 - 0.25); a.y = clampv(a.y, 0.25, DEEP15 - 0.25); } }   // 重なりをほどく
  s.now = uneasy15(s); s.bad += s.now * dt; s.st = rngState; rngPop();
}
function uneasy15(s) { return meanOf(s.p.map((p) => { let m = 0; for (let b of s.b) { let dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < 25) m = Math.max(m, discomfort(p.x, p.y, p.th, frontFactor(Math.hypot(p.vx, p.vy)), b.x, b.y) * (0.5 + 0.5 * Math.min(1, Math.hypot(b.vx, b.vy) / 1.2))); } return m; })); }   // 速く動くロボットのほうが気になる
function marks15(s) { return { calm: 1 - (s.t > 0 ? s.bad / s.t : 0), work: s.t > 0 ? (s.done / s.t) * 60 : 0 }; }

function draw() {
  let dt = frameSec(); clock15 += dt; if (autoOn && Math.floor((clock15 - dt) / 18) !== Math.floor(clock15 / 18)) use15((pick15 + 1) % 3); let lazy = bench15.find((s) => s.t < 60); if (lazy) for (let k = 0; k < 24 && lazy.t < 60; k++) step15(lazy, DT15, SETS15[bench15.indexOf(lazy)]);
  let h = height - 166, W = Math.min((width - 60) * 0.72, (h * WIDE15) / DEEP15), k = Math.min(W / WIDE15, h / DEEP15), b = [30, 120, W, h], v = { k, x: 30 + (W - WIDE15 * k) / 2, y: 120 + (h - DEEP15 * k) / 2 }; view15 = v; if (!art15) { art15 = createGraphics(Math.ceil(WIDE15 * k), Math.ceil(DEEP15 * k)); art15.noStroke(); }
  left15 = Math.min(left15 + dt, 0.1); while (left15 >= DT15) { step15(sim15, DT15, set15); left15 -= DT15; if (Math.round(sim15.t * 60) % 4 === 0) stamp15(k); }
  asaBg(); hudTitle('広場', '1〜3 設定　← → 台数　↑↓ 速さ　Z X あける間　P 足あとだけ　C 足あとを消す　N 別の朝　A 自動　R はじめから　S 画像を保存'); drawChips(NAMES15, pick15, 30, 80); clipBox(...b, 10, () => place15(b, v)); side15(46 + W, 120, width - 76 - W, h); say('気持ちよさは、この教材で決めた模型の値。人の気持ちを測ったものではない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function use15(i) { pick15 = i; set15 = { ...SETS15[i] }; bots15(sim15, set15.bots); sim15.t = 0; sim15.bad = 0; sim15.done = 0; }
function stamp15(k) {                    // 足あと：人は 0.55 m ごとに左右の足、ロボットは細い線
  for (let p of sim15.p) { let n = Math.floor(p.walk / 0.55); if (n === p.mark) continue; p.mark = n; let s = n % 2 ? 1 : -1; art15.push(); art15.translate((p.x - 0.09 * s * Math.sin(p.th)) * k, (p.y + 0.09 * s * Math.cos(p.th)) * k); art15.rotate(p.th); art15.fill(...GCOL15[p.goal], 90); art15.ellipse(0, 0, 0.24 * k, 0.1 * k); art15.pop(); } for (let r of sim15.b) if (Math.hypot(r.vx, r.vy) > 0.05) { art15.fill(...ORNG, 60); art15.ellipse(r.x * k, r.y * k, 0.13 * k, 0.13 * k); }
}
function place15(b, v) {
  noStroke(); fill(206, 212, 212); rect(...b); let fb = [v.x, v.y, WIDE15 * v.k, DEEP15 * v.k]; clipBox(...fb, 6, () => floorTiles(fb, v, [240, 239, 232])); image(art15, v.x, v.y); noStroke(); GATE15.forEach((g, i) => { fill(...GCOL15[i]); if (g[1] > 10) rect(mX(v, g[0] - 1.2), mY(v, 10.8), 2.4 * v.k, 0.2 * v.k); else rect(mX(v, g[0] < 1 ? 0 : 17.8), mY(v, g[1] - 1.1), 0.2 * v.k, 2.2 * v.k); });
  SHOP15.forEach((s, i) => { let y = s[1] < 5 ? 0 : 10.35; noStroke(); fill(52, 76, 108, 40); rect(mX(v, s[0] - 0.9) + 5, mY(v, y) + 4, 1.8 * v.k, 0.65 * v.k, 5); for (let q = 0; q < 6; q++) { fill(...(q % 2 ? PANEL : [236, 170, 120])); rect(mX(v, s[0] - 0.9 + 0.3 * q), mY(v, y), 0.3 * v.k + 0.5, 0.65 * v.k); } }); let R = ROCK15[0]; fill(206, 210, 210); ellipse(mX(v, R[0]), mY(v, R[1]), 2 * R[2] * v.k, 2 * R[2] * v.k); fill(150, 200, 224); ellipse(mX(v, R[0]), mY(v, R[1]), 1.6 * R[2] * v.k, 1.6 * R[2] * v.k); noFill(); for (let i = 0; i < 4; i++) { let u = (clock15 * 0.35 + i / 4) % 1; stroke(255, 255, 255, 200 * (1 - u)); strokeWeight(2); ellipse(mX(v, R[0]), mY(v, R[1]), 1.55 * R[2] * u * v.k, 1.55 * R[2] * u * v.k); } treeTop(v, ROCK15[1][0], ROCK15[1][1], 0.8); treeTop(v, ROCK15[2][0], ROCK15[2][1], 0.8);
  if (only15) return; for (let p of sim15.p) personTop(v, p.x, p.y, p.th, GCOL15[p.goal], p.walk * 5.5); for (let r of sim15.b) { robotTop(v, r.x, r.y, r.th); if (r.load) { noStroke(); fill(188, 142, 92); rect(mX(v, r.x) - 0.12 * v.k, mY(v, r.y) - 0.12 * v.k, 0.2 * v.k, 0.2 * v.k, 2); } }
}
function side15(x, y, w, h) {
  sheet(x, y, w, h, '気持ちよさと、仕事の速さ'); let g = { x: x + 46, y: y + 56, w: w - 66, h: h * 0.32, x0: 0, x1: 32, y0: 0.88, y1: 1 }; plotAxes(g, '配達（1 分あたりの個数）', '気持ちよさ（模型の値）', [0, 10, 20, 30], [0.9, 0.95, 1]); let M = bench15.map(marks15); if (bench15.every((s) => s.t >= 60)) { stroke(...DIMC, 130); strokeWeight(1.5); polyline(M.map((m) => [gX(g, m.work), gY(g, m.calm)])); } M.forEach((m, i) => { if (bench15[i].t < 8) return; noStroke(); fill(...SORA, bench15[i].t >= 60 ? 255 : 110); ellipse(gX(g, m.work), gY(g, m.calm), 11, 11); say(NAMES15[i], gX(g, m.work) + 10, gY(g, m.calm) - 9, INK, 13); }); let c = marks15(sim15); if (sim15.t > 6) { noFill(); stroke(...ORNG); strokeWeight(3); ellipse(gX(g, c.work), gY(g, c.calm), 17, 17); }
  let yy = g.y + g.h + 56; noStroke(); fill(...SORA); ellipse(x + 22, yy - 4, 10, 10); say('別に計算した 1 分ぶん', x + 34, yy, INK, 13); noFill(); stroke(...ORNG); strokeWeight(3); ellipse(x + 22, yy + 17, 12, 12); say('いまの広場' + (sim15.t > 6 ? '（' + fmtN(c.work, 0) + ' 個、' + fmtN(c.calm) + '）' : '（はかり始め）'), x + 34, yy + 22, INK, 13); yy += 60; drawKnob('bots', x + 20, yy, w - 40, set15.bots, 0, 10, '台数', set15.bots + ' 台'); drawKnob('spd', x + 20, yy + 44, w - 40, set15.spd, 0.3, 1.8, 'ロボットの速さ', fmtN(set15.spd, 1) + ' m/秒'); drawKnob('room', x + 20, yy + 88, w - 40, set15.room, 0.5, 2, '人からあける間', fmtN(set15.room, 2) + ' m'); if (yy + 160 < y + h) sayBox('P で足あとだけにすると、朝の広場の絵になる。', x + 16, yy + 106, w - 32, DIMC, 13);
}
function own15() { pick15 = -1; bots15(sim15, set15.bots); sim15.t = 0; sim15.bad = 0; sim15.done = 0; }
function mousePressed() { let c = chipHit(); if (c >= 0) { use15(c); autoOn = false; } else if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'bots') set15.bots = Math.round(knobValue('bots')); else if (knobHeld === 'spd') set15.spd = knobValue('spd'); else if (knobHeld === 'room') set15.room = knobValue('room'); else return false; own15(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('plaza', restart15)) return false; if (key >= '1' && key <= '3') { use15(+key - 1); autoOn = false; return false; } if (key === 'p' || key === 'P') { only15 = !only15; return false; } if (key === 'c' || key === 'C') { art15 = null; return false; } if (key === 'n' || key === 'N') { seed15++; fresh15(); autoOn = false; return false; }
  if (key === RIGHT_ARROW) set15.bots = Math.min(10, set15.bots + 1); else if (key === LEFT_ARROW) set15.bots = Math.max(0, set15.bots - 1); else if (key === UP_ARROW) set15.spd = Math.min(1.8, set15.spd + 0.1); else if (key === DOWN_ARROW) set15.spd = Math.max(0.3, set15.spd - 0.1); else if (key === 'x' || key === 'X') set15.room = Math.min(2, set15.room + 0.1); else if (key === 'z' || key === 'Z') set15.room = Math.max(0.5, set15.room - 0.1); else return false; own15(); autoOn = false; return false;
}

// やってみよう
// 1. 1・2・3 で、だいだいの輪が、どこへ動く？
// 2. 台数だけ、速さだけ、あける間だけ。どれが気持ちよさにいちばん効く？
// 3. 配達を 1 分に 10 個にしたい。いちばん気持ちよい設定は？ 友だちの答えとくらべよう
// 4. しばらく動かして P。N で別の朝にすると、足あとの絵はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let low = [9, 9, 9], ok = true, run = (i, seed, sec, set) => { let s = makeSim15(seed, set || SETS15[i]), S = set || SETS15[i]; for (let k = 0; k < sec * 60; k++) { step15(s, DT15, S); if (k % 30 === 0) { let a = s.p.concat(s.b); for (let q = 0; q < a.length; q++) { if (!(a[q].x > 0.2 && a[q].x < WIDE15 - 0.2 && a[q].y > 0.2 && a[q].y < DEEP15 - 0.2)) ok = false; for (let r of ROCK15) if (Math.hypot(a[q].x - r[0], a[q].y - r[1]) < r[2] + 0.1) ok = false; for (let r = 0; r < q; r++) { let c = q < PEOPLE15 ? 0 : r < PEOPLE15 ? 1 : 2; low[c] = Math.min(low[c], Math.hypot(a[q].x - a[r].x, a[q].y - a[r].y)); } } } } return s; };
  let a = run(0, 5, 24), c = run(2, 5, 24), A = marks15(a), C = marks15(c); check('人もロボットも、ふえたり消えたりしない', a.p.length === PEOPLE15 && c.p.length === PEOPLE15 && a.b.length === 8 && c.b.length === 4); check('だれも重ならない（決めた間より 5 cm 以上は近づかない）', low[0] > 0.35 && low[1] > 0.43 && low[2] > 0.53); check('広場の外や、噴水の中に入らない', ok); check('仕事は「いそぐ」が、気持ちよさは「ひかえめ」が上', A.work > C.work && C.calm > A.calm);
  check('気持ちよさは 0〜1 の中。ロボットがいなければ、ちょうど 1', A.calm > 0 && A.calm < 1 && marks15(run(0, 5, 2, { bots: 0, spd: 1, room: 1 })).calm === 1); let u = run(1, 8, 3), v = run(1, 8, 3); check('同じ種なら同じ広場', intHash([u.p.map((p) => p.x), u.b.map((p) => p.y)]) === intHash([v.p.map((p) => p.x), v.b.map((p) => p.y)])); check('決めた速さより速いロボットはいない', a.b.every((b) => Math.hypot(b.vx, b.vy) <= SETS15[0].spd + 1e-9)); reportSelfTest();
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
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 不快さの地図（この教材で決めた模型）：人の前だけ ff 倍に長い、たまご形の山。人の場所で 1、遠くで 0
const SIG0 = 0.55;                       // ★ 横と後ろの広がり（m）
function discomfort(px, py, th, ff, x, y) { let dx = x - px, dy = y - py, c = Math.cos(th), s = Math.sin(th), u = dx * c + dy * s, w = -dx * s + dy * c, su = u > 0 ? SIG0 * ff : SIG0; return Math.exp(-0.5 * ((u * u) / (su * su) + (w * w) / (SIG0 * SIG0))); }
function frontFactor(spd) { return 1.6 + 0.7 * Math.max(0, spd); }   // 速く歩く人ほど、前が長い
// ---- 人の流れの力（円形にした簡単な形）：行きたい速さへもどる力 (v0·e − v)/τ と、近い人から押される力 A·exp((r − d)/B)
const TAU0 = 0.5, PUSHA = 2.0, PUSHB = 0.4;   // ★ もどる時間 τ（秒）、押す強さ A（m/s²）と、とどく長さ B（m）。A と B は、この教材で決めた数
function pairPush(ax, ay, bx, by, r) { let dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy); if (d < 1e-6) return [PUSHA * Math.exp(r / PUSHB), 0]; let f = PUSHA * Math.exp((r - d) / PUSHB); return [(f * dx) / d, (f * dy) / d]; }   // a が b から受ける力。入れかえると、ちょうど逆向き
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
