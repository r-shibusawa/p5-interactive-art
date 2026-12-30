// ============================================
// 13 ドアの前のゆずり合い ─ エレベーターのドアは、1 度に 1 人しか通れない。降りる人が先、かわりばんこ、われ先に。順番の決まりで、終わるまでの時間が変わる。
// 向きが入れかわるたびに「お先にどうぞ」の間が 1 回。先に乗った人が中にいると、降りる人は通りにくい。だから、降りる人が先がいちばん早い。
// ロボットがドアの正面で待つと、通り道が細くなる。わきで待ち、いちばん後に乗り、いっぱいなら次を待つ。
// 1 人にかかる秒数などは、この教材で決めた模型。体の状態や荷物で、かかる時間はひとりひとりちがう。急がせないことも、作法のうち。
// 1 降りる人が先　2 かわりばんこ　3 われ先に　P ロボットの待つ場所　← → 降りる人　↑↓ 乗る人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const CROSS13 = 0.9, SWAP13 = 0.7, SQUEEZE13 = 0.25, NARROW13 = 1.6;   // ★ 1 人が通る秒、向きが変わるときの間（秒）、中にいる新しい人 1 人ごとの遅れ（秒）、正面をふさがれたときの倍率
const CAP13 = 8, OPEN13 = 1.2;           // 定員（ロボットも 1 人分）、ドアが開くまでの秒
const RULE13 = ['降りる人が先', 'かわりばんこ', 'われ先に'], TINTO13 = [66, 128, 182], TINTI13 = [92, 150, 90];
let rule13 = 0, front13 = false, out13 = 4, in13 = 4, play13 = null, clock13 = 0, demo13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { rule13 = 0; front13 = false; out13 = 4; in13 = 4; clock13 = 0; demo13 = 0; fresh13(); }
function fresh13() { play13 = plan13(rule13, out13, in13, 1, front13); clock13 = 0; }

// ---- 順番の決まり → 通る順の列（'o' 降りる、'i' 乗る、'r' ロボット）
function order13(rule, nO, nI, stay) { let s = [], occ = nO + stay, o = nO, i = nI, last = 'i'; while (o > 0 || (i > 0 && occ < CAP13)) { let canI = i > 0 && occ < CAP13, take = rule === 0 ? (o > 0 ? 'o' : 'i') : rule === 1 ? (o > 0 && (last === 'i' || !canI) ? 'o' : canI ? 'i' : 'o') : canI ? 'i' : 'o'; if (take === 'o') { o--; occ--; } else { i--; occ++; } s.push(take); last = take; } return { s, left: i, occ }; }
function clockSeq13(seq, front) {        // それぞれが通る時刻 [始め, 終わり]
  let t = OPEN13, prev = null, fresh = 0, rows = [], swaps = 0; for (let k of seq) { let way = k === 'o' ? 'o' : 'i'; if (prev && way !== prev) { t += SWAP13; swaps++; } let d = CROSS13 * (front && k !== 'r' ? NARROW13 : 1) + (way === 'o' ? SQUEEZE13 * fresh : 0); rows.push([k, t, t + d]); t += d; if (way === 'i') fresh++; prev = way; } return { rows, t, swaps };
}
function plan13(rule, nO, nI, stay, front) { let q = order13(rule, nO, nI, stay), robotIn = q.left === 0 && q.occ < CAP13, seq = q.s.concat(robotIn ? ['r'] : []), c = clockSeq13(seq, front); return { ...c, seq, left: q.left, robotIn, nO, nI, stay, rule, front, people: c.rows.filter((r) => r[0] !== 'r').reduce((a, r) => Math.max(a, r[2]), 0) }; }

// ---- 動きの絵：時刻 t に、だれがどこにいるか（m）
function slot13(i) { return [3.12 + 0.58 * (i % 4), 0.85 + 0.72 * Math.floor(i / 4)]; }
function waitAt13(p, j) { if (p.rule === 2) return [3.55 + 0.45 * (j % 3), 4.15 + 0.62 * Math.floor(j / 3)]; let s = j % 2 ? 1 : -1; return [4 + s * (1.15 + 0.1 * (j >> 1)), 3.35 + 0.62 * (j >> 1)]; }
function where13(p, t) {
  let out = [], o = 0, i = 0, spare = rangeN(CAP13).filter((k) => k >= p.nO + p.stay), along = (a, b, u) => [a[0] + (b[0] - a[0]) * smooth01(u), a[1] + (b[1] - a[1]) * smooth01(u)], push13 = (kind, pts, ts, col) => { let k = 0; while (k < ts.length - 1 && t > ts[k + 1]) k++; let a = pts[k], b = pts[Math.min(pts.length - 1, k + 1)], u = k < ts.length - 1 ? (t - ts[k]) / Math.max(1e-6, ts[k + 1] - ts[k]) : 1, q = k < ts.length - 1 ? along(a, b, u) : pts[pts.length - 1], mv = t > ts[0] && k < ts.length - 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05; out.push({ kind, x: q[0], y: q[1], th: mv ? Math.atan2(b[1] - a[1], b[0] - a[0]) : t > ts[ts.length - 1] || kind === 'o' ? Math.PI / 2 : -Math.PI / 2, walk: mv, col }); };
  let side = p.front || p.rule === 2 ? 0.42 : 0; for (let r of p.rows) { let [k, s, e] = r; if (k === 'o') { let q = slot13(o), x = o % 2 ? 7.4 : 0.6; push13('o', [q, [4 + side, 2.2], [4 + side, 3.0], [o % 2 ? 4.3 : 3.7, 5.1], [x, 7.4]], [s - 0.6, s, e, e + 1.3, e + 2.6], o); spare.push(o); o++; } else if (k === 'i') { let q = spare.shift(); push13('i', [waitAt13(p, i), [4 - side, 3.0], [4 - side, 2.2], slot13(q === undefined ? 7 : q)], [s - 0.8, s, e, e + 0.6], i + 3); i++; } else { let q = spare.shift(); push13('r', [p.front ? [4, 3.5] : [6.4, 3.3], [4, 3.0], [4, 2.2], slot13(q === undefined ? 7 : q)], [s - (p.front ? 0.4 : 1.1), s, e, e + 0.6], 0); } }
  for (let j = 0; j < p.stay; j++) push13('s', [slot13(p.nO + j)], [0], 6); for (let j = 0; j < p.left; j++) push13('i', [waitAt13(p, i + j)], [0], i + j + 3); if (!p.robotIn) push13('r', [p.front ? [4, 3.5] : [6.4, 3.3]], [0], 0); return out;
}

const DEMO13 = [[0, false, 4, 4], [2, false, 4, 4], [1, false, 4, 4], [0, true, 4, 4], [0, false, 2, 6]];
function draw() {
  let dt = frameSec(), p = play13; clock13 += dt; if (clock13 > p.t + 3.6) { if (autoOn) { demo13 = (demo13 + 1) % DEMO13.length; [rule13, front13, out13, in13] = DEMO13[demo13]; } fresh13(); p = play13; }
  asaBg(); hudTitle('ドアの前のゆずり合い', '1〜3 順番の決まり　P ロボットの待つ場所　← → 降りる人　↑↓ 乗る人　A 自動　R はじめから　S 画像を保存'); drawChips(RULE13, rule13, 30, 80); let h = height - 166, w1 = Math.min((width - 60) * 0.46, h * 1.12), b = [30, 120, w1, h], k = Math.min(w1 / 8, h / 7.2), v = { k, x: 30 + (w1 - 8 * k) / 2, y: 120 + (h - 7.2 * k) / 2 }; clipBox(...b, 10, () => lift13(b, v)); let x = 46 + w1, w = width - 30 - x; bars13(x, 120, w, h * 0.56); info13(x, 120 + h * 0.56 + 14, w, h * 0.44 - 14);
  say('1 人にかかる秒数は、この教材で決めた模型。かかる時間は、人でちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function lift13(b, v) {
  floorTiles(b, v); noStroke(); fill(172, 182, 188); rect(b[0], b[1], b[2], mY(v, 2.62) - b[1]); fill(238, 232, 218); rect(mX(v, 2.75), mY(v, 0.35), 2.5 * v.k, 2.25 * v.k, 6); let u = smooth01(clock13 / OPEN13) * (1 - smooth01((clock13 - play13.t - 1.2) / 1.2)); fill(236, 236, 230); rect(mX(v, 3.35), mY(v, 2.48), 1.3 * v.k, 0.18 * v.k); fill(120, 134, 146); rect(mX(v, 3.35 - 0.62 * u), mY(v, 2.5), 0.65 * v.k, 0.12 * v.k); rect(mX(v, 4 + 0.62 * u), mY(v, 2.5), 0.65 * v.k, 0.12 * v.k);
  noFill(); stroke(...YAMA); strokeWeight(3); drawingContext.setLineDash([8, 6]); rect(mX(v, 3.35), mY(v, 2.75), 1.3 * v.k, 1.3 * v.k); drawingContext.setLineDash([]); say('あけておく所', mX(v, 4), mY(v, 4.3), [140, 104, 16], 13, CENTER); treeTop(v, 0.7, 3.6, 0.45); for (let q of where13(play13, clock13)) { if (q.y > 7.3) continue; if (q.kind === 'r') robotTop(v, q.x, q.y, q.th); else personTop(v, q.x, q.y, q.th, q.kind === 'o' ? TINTO13 : q.kind === 's' ? [150, 150, 156] : TINTI13, q.walk ? clock13 * 9 : null); }
  let now = play13.rows.find((r) => clock13 >= r[1] && clock13 < r[2]); if (clock13 > play13.t) say(play13.robotIn ? 'みんな終わり：' + fmtN(play13.t - OPEN13, 1) + ' 秒' : 'ロボットは、次を待つ', b[0] + 14, b[1] + b[3] - 16, play13.robotIn ? OKC : SORAD, 15); else say(now ? { o: '降りる人が通る', i: '乗る人が通る', r: 'ロボットが、いちばん後に乗る' }[now[0]] : 'どうぞ、どうぞ（通る向きの入れかえ）', b[0] + 14, b[1] + b[3] - 16, INK, 15);
}
function bars13(x, y, w, h) {
  sheet(x, y, w, h, 'ドアを通った順（青 = 降りる、緑 = 乗る、だいだい = ロボット）'); let A = [0, 1, 2].map((r) => plan13(r, out13, in13, 1, front13)), top = Math.max(16, ...A.map((p) => p.t)), X = (t) => x + 126 + (t / top) * (w - 190), rh = (h - 88) / 3; A.forEach((p, i) => { let Y = y + 50 + i * rh; say(RULE13[i], x + 16, Y + rh * 0.42, i === rule13 ? ORND : INK, 14); noStroke(); fill(240, 242, 240); rect(X(0), Y, w - 190, rh * 0.66, 5); for (let r of p.rows) { fill(...(r[0] === 'o' ? TINTO13 : r[0] === 'i' ? TINTI13 : ORNG)); rect(X(r[1]) + 1, Y + 3, X(r[2]) - X(r[1]) - 2, rh * 0.66 - 6, 4); } say(fmtN(p.t - OPEN13, 1) + ' 秒', x + w - 14, Y + rh * 0.42, INK, 14, RIGHT); if (i === rule13) { stroke(...INK); strokeWeight(2); let c = X(Math.min(clock13, top)); line(c, Y - 3, c, Y + rh * 0.66 + 3); } }); say('秒 = ドアが開ききってから。横 = 開き始めてからの時間 →', x + w - 60, y + h - 14, DIMC, 13, RIGHT);
}
function info13(x, y, w, h) {
  sheet(x, y, w, h, 'なぜ、ちがう？'); let p = play13; ['降りる ' + out13 + ' 人　乗る ' + in13 + ' 人　中に残る 1 人　定員 ' + CAP13, '通る向きの入れかえ　' + p.swaps + ' 回 × ' + SWAP13 + ' 秒', 'ロボットの待つ場所（P）　' + (front13 ? 'ドアの正面 → 通る時間が ' + NARROW13 + ' 倍' : 'わき'), p.left > 0 ? '乗れなかった人　' + p.left + ' 人' : '乗りたい人は、みんな乗れた'].forEach((s, i) => say(s, x + 16, y + 54 + i * 26, i === 2 && front13 ? BADC : INK, 14));
  if (h > 200) sayBox('すいていれば、「われ先に」でも入れかえは 1 回だけ。それでも、降りる人は、乗った人の間をぬけるので時間がかかる。', x + 16, y + 144, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { rule13 = c; autoOn = false; fresh13(); } return false; }
function keyPressed() {
  if (commonKey('elevator', restart13)) return false; if (key >= '1' && key <= '3') rule13 = +key - 1; else if (key === 'p' || key === 'P') front13 = !front13; else if (key === RIGHT_ARROW) out13 = Math.min(7, out13 + 1); else if (key === LEFT_ARROW) out13 = Math.max(0, out13 - 1); else if (key === UP_ARROW) in13 = Math.min(8, in13 + 1); else if (key === DOWN_ARROW) in13 = Math.max(0, in13 - 1); else return false; autoOn = false; fresh13(); return false;
}

// やってみよう
// 1. 3 つの決まりで、色の入れかわりの回数と、終わる時間をくらべよう
// 2. P でロボットを正面に立たせると、何秒のびる？
// 3. → で降りる人を 7 人に。「われ先に」では、だれが乗れなくて困る？
// 4. 急いでいる人、荷物の多い人、車いすの人。順番の決まりに、何を足す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let cases = []; for (let o = 0; o <= 7; o++) for (let i = 0; i <= 8; i++) cases.push([o, i]); let P = cases.flatMap((c) => [0, 1, 2].map((r) => plan13(r, c[0], c[1], 1, false))); check('「降りる人が先」では、全員が降りるまで、だれも乗らない', cases.every((c) => { let s = order13(0, c[0], c[1], 1).s; return s.lastIndexOf('o') < (s.indexOf('i') < 0 ? 99 : s.indexOf('i')); }));
  check('人の数は変わらない：乗った人 + 残った人 = 乗りたい人、降りた人は全員', P.every((p) => p.seq.filter((k) => k === 'i').length + p.left === p.nI && p.seq.filter((k) => k === 'o').length === p.nO)); check('どの瞬間も、定員をこえない', P.every((p) => { let n = p.nO + p.stay; return p.seq.every((k) => { n += k === 'o' ? -1 : 1; return n <= CAP13 && n >= 0; }); }));
  let bestOf = (o, i) => { let low = Infinity, cnt = 0, go = (s, a, b, occ) => { if (!a && !b) { let t = clockSeq13(s, false).t; if (t < low - 1e-9) { low = t; cnt = 1; } else if (near(t, low, 1e-9)) cnt++; return; } if (a) go(s.concat('o'), a - 1, b, occ - 1); if (b && occ < CAP13) go(s.concat('i'), a, b - 1, occ + 1); }; go([], o, i, o + 1); return [low, cnt]; };
  check('すべての順番（最大 252 通り）を調べても、「降りる人が先」がただ 1 つの最短', [[2, 2], [3, 4], [5, 5]].every((c) => { let b = bestOf(...c); return near(b[0], clockSeq13(order13(0, c[0], c[1], 1).s, false).t, 1e-9) && b[1] === 1; })); check('入れかえは、降りる人が先なら 1 回、かわりばんこ（4 人ずつ）なら 7 回', plan13(0, 4, 4, 1, false).swaps === 1 && plan13(1, 4, 4, 1, false).swaps === 7);
  check('正面で待つと、わきで待つより、人が通り終わるのがおそい', cases.every((c) => c[0] + c[1] === 0 || plan13(0, c[0], c[1], 1, true).people > plan13(0, c[0], c[1], 1, false).people)); check('ロボットは、乗れない人がいるときは乗らず、乗るなら最後', P.every((p) => (p.left > 0 ? !p.robotIn : true) && (!p.robotIn || p.seq[p.seq.length - 1] === 'r'))); reportSelfTest();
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
