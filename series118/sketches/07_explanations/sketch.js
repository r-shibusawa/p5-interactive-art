// ============================================
// 07 説明は助けになる？ ─ しくみが「出口は B」と言う。3 つのうち、つながっている出口は 1 つだけ。うのみにする？ 自分で確かめる？
// 説明は 3 通り：なし・もっともらしい話・道すじを見せる。話は「なるほど」と信じさせるだけで、正しいときも、まちがいのときも、同じように従わせてしまう。道すじは、たどれば確かめられる（まちがいなら、かならず壁をまたいでいる）。
// この教材で決めた模型：人は「まちがいだと思う割合 × 正解のうれしさ」が「確かめる手間 × その人のおっくうさ」より大きいときだけ確かめる。説明が効くのは、確かめる手間がへるときだけ、という考え方。本当の人で説明が役に立つかは、課題や見せ方で結果が分かれている。
// 1〜3 説明の種類　← → 信じこませる強さ　↑↓ しくみの当たる割合　Z X 迷路の大きさ　N 次の迷路　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const SIZE07 = [[9, 7], [13, 9], [17, 13], [23, 17]], JOY07 = 150;   // ★ 迷路の大きさ、正解のうれしさ（いちばんおっくうな人の、1 ますの手間を 1 とする）
const KIND07 = ['説明なし', 'もっともらしい話', '道すじを見せる'], DOOR07 = ['A', 'B', 'C'], TALK07 = ['右のほうが明るく見えるので', '出口は、角の近くに多いので', '似た迷路でも、そうだったので'];
let kind07 = 0, sway07 = 0.15, sure07 = 0.7, size07 = 2, seed07 = 1, clock07 = 0, age07 = 0, maze07 = null, turn07 = null, pool07 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { kind07 = 0; sway07 = 0.15; sure07 = 0.7; size07 = 2; seed07 = 1; clock07 = 0; many07(); next07(); }
function many07() { pool07 = rangeN(40).map((i) => costs07(make07(900 + i, ...SIZE07[size07]))); }

// ---- 迷路：穴ほり（深さ優先）で 1 本の木を作り、正しくない出口への道を 1 か所ずつ壁でふさぐ
function make07(seed, nx, ny) {
  rngPush(seed * 53 + 7); for (let tries = 0; tries < 60; tries++) {
    let n = nx * ny, open = new Set(), seen = new Uint8Array(n), st = [rndInt(n)]; seen[st[0]] = 1; while (st.length) { let c = st[st.length - 1], o = next4(c, nx, ny).filter((d) => !seen[d]); if (!o.length) { st.pop(); continue; } let d = o[rndInt(o.length)]; seen[d] = 1; open.add(edge07(c, d)); st.push(d); }
    let m = { nx, ny, open, start: Math.floor(ny / 2) * nx, doors: [0, Math.floor(ny / 2), ny - 1].map((r) => r * nx + nx - 1), yes: rndInt(3) }, ways = m.doors.map((d) => way07(m, m.start, d)), good = ways[m.yes], bad = [0, 1, 2].filter((k) => k !== m.yes); if (bad.some((k) => good.includes(m.doors[k]))) continue;
    bad.forEach((k) => { let w = ways[k], j = 1; while (good.includes(w[j])) j++; let q = j + rndInt(w.length - j); open.delete(edge07(w[q - 1], w[q])); }); m.ways = ways; rngPop(); return m;
  } rngPop(); return null;
}
function next4(c, nx, ny) { let x = c % nx, y = Math.floor(c / nx), r = []; if (x > 0) r.push(c - 1); if (x < nx - 1) r.push(c + 1); if (y > 0) r.push(c - nx); if (y < ny - 1) r.push(c + nx); return r; }
function edge07(a, b) { return Math.min(a, b) * 100000 + Math.max(a, b); }
function look07(m, from, to) {           // 近い順に調べる（幅優先）。order = 見た順、from ごとの前のます
  let prev = new Map([[from, -1]]), order = [from]; for (let i = 0; i < order.length && order[i] !== to; i++) for (let d of next4(order[i], m.nx, m.ny)) if (!prev.has(d) && m.open.has(edge07(order[i], d))) { prev.set(d, order[i]); order.push(d); } return { prev, order, found: prev.has(to) };
}
function way07(m, a, b) { let l = look07(m, a, b); if (!l.found) return null; let p = [], c = b; while (c !== -1) { p.unshift(c); c = l.prev.get(c); } return p; }
function wall07(m, w) { for (let i = 1; i < w.length; i++) if (!m.open.has(edge07(w[i - 1], w[i]))) return i; return -1; }   // 道すじが、はじめて壁をまたぐ場所（なければ −1）
function costs07(m) { return { self: look07(m, m.start, m.doors[m.yes]).order.length, path: m.ways.map((w) => { let k = wall07(m, w); return k < 0 ? w.length : k + 1; }), yes: m.yes }; }   // 自分で解く手間と、見せられた道をたどる手間（ますの数）

// ---- 人の模型：おっくうさ e は 0〜1 の一様。確かめるのは (1 − 信じる強さ) × うれしさ ＞ e × 手間 のとき
function belief07(kind, sure, sway) { return clampv(sure + (kind ? sway : 0), 0, 0.99); }
function checks07(kind, cost, sure, sway) { return clampv(((1 - belief07(kind, sure, sway)) * JOY07) / Math.max(1, cost), 0, 1); }   // 確かめる人の割合
function effort07(kind, c, claim) { return kind === 2 ? c.path[claim] : c.self; }
function result07(kind, sure, sway) {    // たくさんの迷路での期待値：正解の割合と、まちがいをうのみにする割合
  let ok = 0, bad = 0, n = 0; for (let c of pool07) for (let k = 0; k < 3; k++) if (k !== c.yes) { let v = checks07(kind, effort07(kind, c, k), sure, sway); bad += 1 - v; n++; } bad /= n; ok = sure + (1 - sure) * (1 - bad); return { ok, bad, cost: meanOf(pool07.map((c) => (kind === 2 ? meanOf(c.path) : c.self))) };
}
function next07() { seedRng(7000 + seed07++ * 11); maze07 = make07(seed07, ...SIZE07[size07]); let right = rnd() < sure07, o = [0, 1, 2].filter((k) => k !== maze07.yes), claim = right ? maze07.yes : o[rndInt(2)], c = costs07(maze07), e = rnd(), cost = effort07(kind07, c, claim); turn07 = { claim, e, cost, checks: (1 - belief07(kind07, sure07, sway07)) * JOY07 > e * cost, order: look07(maze07, maze07.start, maze07.doors[maze07.yes]).order, talk: TALK07[rndInt(3)] }; age07 = 0; }

function draw() {
  let dt = frameSec(); age07 += dt; if (autoOn) clock07 += dt; if (age07 > 8) { if (autoOn) kind07 = (kind07 + 1) % 3; next07(); } printBg(); hudTitle('説明は助けになる？', '1〜3 説明の種類　← → 信じこませる強さ　↑↓ しくみの当たる割合　Z X 迷路の大きさ　N 次の迷路　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; drawChips(KIND07, kind07, 30, 80); board07(30, 118, lw, h - 34); side07(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function board07(x, y, w, h) {
  sheet(x, y, w, h); let m = maze07, s = Math.min((w - 120) / m.nx, (h - 146) / m.ny), x0 = x + (w - s * m.nx) / 2 - 12, y0 = y + 118, C = (c) => [x0 + ((c % m.nx) + 0.5) * s, y0 + (Math.floor(c / m.nx) + 0.5) * s], t = turn07, u = clampv((age07 - 2) / 3.6, 0, 1), done = age07 > 5.7, way = m.ways[t.claim], hit = wall07(m, way), right = t.claim === m.yes;
  machineMark(x + 46, y + 92, 66); let s1 = '「出口は ' + DOOR07[t.claim] + ' です。' + (kind07 ? '' : '」'), s2 = kind07 === 0 ? '' : kind07 === 1 ? t.talk + '。」' : '道すじは、青い線のとおりです。」'; bubble(x + 96, y + 20, 330, 62, PALB, -1); say(s1, x + 112, y + 46, INK, 17); say(s2, x + 112, y + 70, kind07 === 1 ? TXO : INKB, 14); personMark(x + w - 46, y + 92, 66);
  let think = age07 < 1.4 ? '……' : t.checks ? (done ? (right ? 'たしかに ' + DOOR07[m.yes] + ' だ' : 'ちがう。' + DOOR07[m.yes] + ' だ') : '確かめよう') : 'じゃあ ' + DOOR07[t.claim] + ' で'; bubble(x + w - 262, y + 20, 178, 62, PALO, 1); say(think, x + w - 173, y + 46, INK, 16, CENTER); say(age07 < 1.4 ? '' : t.checks ? '確かめる手間 ' + t.cost + ' ます' : '確かめるのは ' + t.cost + ' ます…', x + w - 173, y + 70, DIMC, 13, CENTER);
  noStroke(); fill(255, 253, 247); rect(x0, y0, s * m.nx, s * m.ny); let full = t.checks && !(kind07 === 2 && right); if (t.checks && (kind07 < 2)) { let n = Math.floor(u * t.order.length); fill(...PALO); for (let i = 0; i < n; i++) { let [X, Y] = C(t.order[i]); rect(X - s / 2, Y - s / 2, s + 0.5, s + 0.5); } }
  if (kind07 === 2) { stroke(...INKB); strokeWeight(Math.max(3, s * 0.22)); let q = clampv(age07 / 1.2, 0, 1) * (way.length - 1); polyline(way.slice(0, Math.floor(q) + 1).map(C)); if (t.checks) { let end = hit < 0 ? way.length - 1 : hit, k = Math.floor(u * end); stroke(...INKO); strokeWeight(Math.max(2, s * 0.12)); polyline(way.slice(0, k + 1).map(C)); let [X, Y] = C(way[k]); noStroke(); fill(...INKO); ellipse(X, Y, s * 0.6, s * 0.6); if (hit >= 0 && u >= 1) { let a = C(way[hit - 1]), b = C(way[hit]); noFill(); stroke(...BADC); strokeWeight(3); ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s * 1.5, s * 1.5); } } }
  if (done && full && kind07 < 2) { stroke(...INKO); strokeWeight(Math.max(2.5, s * 0.18)); polyline(m.ways[m.yes].map(C)); } stroke(...INK); strokeWeight(2); for (let r = 0; r < m.ny; r++) for (let c = 0; c < m.nx; c++) { let i = r * m.nx + c, X = x0 + c * s, Y = y0 + r * s; if (c < m.nx - 1 && !m.open.has(edge07(i, i + 1))) line(X + s, Y, X + s, Y + s); if (r < m.ny - 1 && !m.open.has(edge07(i, i + m.nx))) line(X, Y + s, X + s, Y + s); if (c === 0 && i !== m.start) line(X, Y, X, Y + s); if (c === m.nx - 1 && !m.doors.includes(i)) line(X + s, Y, X + s, Y + s); if (r === 0) line(X, Y, X + s, Y); if (r === m.ny - 1) line(X, Y + s, X + s, Y + s); }
  let [sx, sy] = C(m.start); personMark(sx - s * 0.5 - 16, sy + 12, 28); m.doors.forEach((d, k) => { let [X, Y] = C(d); noStroke(); fill(...(k === t.claim ? INKB : [214, 206, 190])); rect(X + s / 2 + 6, Y - 13, 28, 26, 6); say(DOOR07[k], X + s / 2 + 20, Y + 6, k === t.claim ? KAMI : INK, 16, CENTER); if (done && k === m.yes) { noFill(); stroke(...INKO); strokeWeight(3); ellipse(X + s / 2 + 20, Y, 42, 42); } });
  if (done) { let ok = t.checks || right; say(ok ? '着いた（丸がほんとうの出口）' : 'まちがいを、うのみにした', x + w / 2, y + h - 10, ok ? INKB : BADC, 15, CENTER); }
}
function side07(x, y, w, h) {
  sheet(x, y, w, h, 'たくさんの迷路と人での期待値（模型）'); let R = KIND07.map((_, k) => result07(k, sure07, sway07)); say('最後に正しい出口を選んだ割合', x + 18, y + 56, INK, 14); let bw = w - 100, X = x + 18; R.forEach((r, k) => { let Y = y + 78 + k * 48; if (k === kind07) { noStroke(); fill(...PALO); rect(x + 10, Y - 16, w - 20, 44, 8); } say(k + 1 + ' ' + KIND07[k], X, Y, INK, 14); noStroke(); fill(...LINEC); rect(X, Y + 7, bw, 13, 6); fill(...[DIMC, INKO, INKB][k]); rect(X, Y + 7, bw * r.ok, 13, 6); say(fmtN(r.ok * 100, 0) + ' %', x + w - 18, Y + 18, INK, 15, RIGHT); }); stroke(...INK); strokeWeight(1.5); line(X + bw * sure07, y + 64, X + bw * sure07, y + 200); say('しくみだけ ' + fmtN(sure07 * 100, 0) + ' %', X + bw * sure07, y + 216, INK, 13, CENTER);
  let Y = y + 248; say('まちがいをうのみにした割合', X, Y, INK, 14); R.forEach((r, k) => { let yy = Y + 24 + k * 24; say(KIND07[k], X, yy, k === kind07 ? TXO : DIMC, 13); hbar(X + 130, yy - 10, w - 210, 11, r.bad, k === 2 ? INKB : k ? INKO : DIMC); say(fmtN(r.bad * 100, 0) + ' %', x + w - 18, yy, INK, 14, RIGHT); });
  let y2 = Y + 116; say('確かめる手間の平均', X, y2, INK, 14); say('自分で解く ' + fmtN(R[0].cost, 0) + ' ます　　道すじをたどる ' + fmtN(R[2].cost, 0) + ' ます', X, y2 + 24, DIMC, 14); let y3 = y2 + 62; [['信じこませる強さ（2・3 に効く）', fmtN(sway07)], ['しくみの当たる割合', fmtN(sure07)], ['迷路の大きさ', SIZE07[size07].join(' × ')]].forEach(([a, b], i) => { say(a, X, y3 + i * 26, DIMC, 14); say(b, x + w - 18, y3 + i * 26, INK, 15, RIGHT); });
  let d = R[2].ok - R[0].ok; sayBox('もっともらしい話は、手間をへらさずに信じさせるだけ。' + (d > 0.005 ? '道すじは、たどって確かめられるので、この大きさでは ' + fmtN(d * 100, 0) + ' 点ぶん良くなる。' : 'この条件では、道すじを見せても良くならない。'), X, y3 + 98, w - 36, INK, 14);
}
function mousePressed() { let k = chipHit(); if (k >= 0) { autoOn = false; kind07 = k; next07(); } return false; }
function keyPressed() {
  if (commonKey('explanations', restart07)) return false;
  if (key >= '1' && key <= '3') { kind07 = +key - 1; next07(); } else if (key === RIGHT_ARROW) sway07 = Math.min(0.3, sway07 + 0.05); else if (key === LEFT_ARROW) sway07 = Math.max(0, sway07 - 0.05); else if (key === UP_ARROW) sure07 = Math.min(0.95, sure07 + 0.05); else if (key === DOWN_ARROW) sure07 = Math.max(0.4, sure07 - 0.05);
  else if (key === 'z' || key === 'Z' || key === 'x' || key === 'X') { size07 = clampv(size07 + (key === 'x' || key === 'X' ? 1 : -1), 0, 3); many07(); next07(); } else if (key === 'n' || key === 'N') next07(); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← で信じこませる強さを 0 にすると、「もっともらしい話」と「説明なし」はどうなる？
// 2. Z でいちばん小さい迷路にすると、道すじを見せる得はへる？ なぜ？
// 3. 3 で、道すじが壁をまたぐ場所を、自分でさがしてみよう。話だけのときと、どちらが早い？
// 4. 文章の要約や、計算の答えなら、「道すじ」にあたるものは何だろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let one = true, cross = true, short = 0, all = true, n = 0, keepS = size07, keepP = pool07;
  for (let s = 0; s < 4; s++) for (let i = 0; i < 25; i++) { let m = make07(300 + i, ...SIZE07[s]); if (!m) { all = false; continue; } n++; m.doors.forEach((d, k) => { let f = look07(m, m.start, d).found; if (f !== (k === m.yes)) one = false; if (wall07(m, m.ways[k]) >= 0 !== (k !== m.yes)) cross = false; if (m.ways[k][0] !== m.start || m.ways[k][m.ways[k].length - 1] !== d) cross = false; }); let c = costs07(m); if (meanOf(c.path) < c.self) short++; }
  check('どの迷路も作れて、つながる出口はちょうど 1 つ（100 個）', all && one && n === 100); check('正しい道すじは壁をまたがず、まちがいの道すじはかならずまたぐ', cross); check('道すじをたどる手間は、ほとんどの迷路で、自分で解くより小さい', short > 80);
  size07 = 2; many07(); let b0 = result07(0, 0.7, 0), t0 = result07(1, 0.7, 0), t1 = result07(1, 0.7, 0.15), t2 = result07(1, 0.7, 0.25), p0 = result07(2, 0.7, 0); check('手間が変わらず、信じこませもしない話の効き目は、ちょうど 0', b0.ok === t0.ok && b0.bad === t0.bad); check('手間が変わらない話が信じこませるほど、うのみが増えて、成績は下がる', t1.ok < b0.ok && t2.ok < t1.ok && t2.bad > t1.bad); check('確かめる手間がへる説明は、成績を上げる', p0.ok > b0.ok + 0.03);
  let same = pool07.map((c) => ({ self: c.self, path: [c.self, c.self, c.self], yes: c.yes })), P = pool07; pool07 = same; let q = result07(2, 0.7, 0); pool07 = P; check('道すじでも、たどる手間が自分で解くのと同じなら、効き目は 0', near(q.ok, b0.ok, 1e-12)); let v = checks07(0, 200, 0.7, 0), N = 30000, k = 0; rngPush(17); for (let i = 0; i < N; i++) if (0.3 * JOY07 > rnd() * 200) k++; rngPop(); check('確かめる人の割合が、1 人ずつのくじで数えたものと合う', near(k / N, v, 0.012) && v > 0.1 && v < 0.9);
  size07 = keepS; pool07 = keepP; reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...INKB); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : INKB)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(249, 245, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
