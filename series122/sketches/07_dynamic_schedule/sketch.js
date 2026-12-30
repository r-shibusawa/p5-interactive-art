// ============================================
// 07 予定はずれる ─ 本棚を作る 10 の仕事。ロボットの時間はほぼ決まっているが、人の時間は毎回ちがう。どんな予定の立て方が、ずれに強い？
// 固定：平均の時間で立てた予定。先に終わっても、予定の時刻まで始めない。　その場：手があいた人が、できる仕事のうち先が長いものを取る。　余裕：時間を長めに見て、固定の予定を立てる。
// 「早く終わる」と「約束を守る」は、別のものさし。その場で決めるやり方は、これから何秒かかるかを知らない（自己テストで確かめる）。
// 人の時間のばらつき（対数正規分布）と仕事の数字は、この教材で決めた模型。
// ← → 人のばらつき　↑↓ 余裕　N 次の日　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const JOB07 = [                          // ★ [名前, 人の平均の秒, ロボットの秒, 先にすませる仕事]
  ['板を切る', 9, 5, []], ['棚を切る', 8, 5, []], ['板みがき', 7, 6, [0]], ['棚みがき', 7, 6, [1]], ['みぞ', 9, 6, [2]], ['だぼ穴', 6, 4, [3]], ['飾りほり', 10, 12, [2]], ['組む', 8, 10, [4, 5]], ['裏板', 5, 5, [7]], ['油', 7, 9, [8, 6]]];
const N07 = 10, WAY07 = ['固定の予定', 'その場で決める', '余裕を入れる'], DAYS07 = 240;
let spread07 = 0.35, slack07 = 1.3, day07 = 1, runs07 = [], many07 = null, clock07 = 0, play07 = 0, demo07 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { spread07 = 0.35; slack07 = 1.3; day07 = 1; clock07 = 0; demo07 = 0; all07(); }
function all07() { one07(); many07 = many(spread07, slack07); }
function one07() { let d = chance07(day07, spread07); runs07 = ways07(d, slack07); play07 = 0; }

// ---- 1 日ぶんの時間。人の時間は、平均が決めた秒になる対数正規分布
function chance07(seed, sd) { rngPush(700 + seed * 13); let d = JOB07.map((j) => [j[1] * Math.exp(sd * randn() - (sd * sd) / 2), j[2]]); rngPop(); return d; }
const TAIL07 = JOB07.map(() => 0); for (let i = N07 - 1; i >= 0; i--) TAIL07[i] = Math.min(JOB07[i][1], JOB07[i][2]) + Math.max(0, ...JOB07.map((j, k) => (j[3].includes(i) ? TAIL07[k] : 0)));   // その仕事から終わりまでの長さ（優先の順に使う）
function online07(dur) {                 // 手があいたら、できる仕事のうち先が長いものを取る。dur は「終わったとき」にだけ見る
  let t = 0, free = [0, 0], busy = [-1, -1], done = [], out = [], left = rangeN(N07); while (done.length < N07) { for (let r of [1, 0]) if (busy[r] < 0) { let ok = left.filter((i) => JOB07[i][3].every((p) => done.includes(p))).sort((a, b) => TAIL07[b] - TAIL07[a] || a - b); if (ok.length) { let i = ok[0]; busy[r] = i; left.splice(left.indexOf(i), 1); out.push([r, t, t + dur[i][r], JOB07[i][0], undefined, i]); free[r] = t + dur[i][r]; } } let n = Math.min(...[0, 1].filter((r) => busy[r] >= 0).map((r) => free[r])); t = n; for (let r of [0, 1]) if (busy[r] >= 0 && free[r] <= n + 1e-12) { done.push(busy[r]); busy[r] = -1; } } return out;
}
function draft07(k) { return online07(JOB07.map((j) => [j[1] * k, j[2]])); }   // 予定を立てる：人の時間を k 倍と見て並べる
function follow07(plan, dur) {           // 立てた予定どおりに進める。予定の時刻・先の仕事・手があくのを、全部待つ
  let en = [], free = [0, 0]; return plan.map((q) => { let i = q[5], r = q[0], t = Math.max(q[1], free[r], ...JOB07[i][3].map((p) => en[p])); en[i] = free[r] = t + dur[i][r]; return [r, t, en[i], q[3], undefined, i]; });
}
function end07(run) { return Math.max(...run.map((q) => q[2])); }
function ways07(d, slack) { let a = draft07(1), c = draft07(slack); return [{ run: follow07(a, d), say: end07(a) }, { run: online07(d), say: end07(a) }, { run: follow07(c, d), say: end07(c) }]; }
function many(sd, slack) { let R = WAY07.map(() => ({ T: [], keep: 0 })); for (let s = 0; s < DAYS07; s++) ways07(chance07(1000 + s, sd), slack).forEach((w, k) => { let T = end07(w.run); R[k].T.push(T); if (T <= w.say + 1e-9) R[k].keep++; }); return R; }

function draw() {
  let dt = frameSec(); clock07 += dt; play07 += dt * 7; let last = Math.max(...runs07.map((r) => end07(r.run))); if (play07 > last + 12) { if (autoOn) { day07++; demo07 = (demo07 + 1) % 4; if (demo07 === 2) { spread07 = spread07 > 0.3 ? 0.1 : 0.45; many07 = many(spread07, slack07); } one07(); } else play07 = 0; }
  let h = height - 130, b = [30, 82, width * 0.63, h]; woodBg(); hudTitle('予定はずれる', '← → 人のばらつき　↑↓ 余裕　N 次の日　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene07(b)); side07(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('時間のばらつき方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene07(b) {
  let [x, y, w, h] = b, H = h * 0.225; noStroke(); fill(70, 96, 84); rect(...b); fill(...BUNAD); rect(x, y + h - 10, w, 10); say('黒板の時間表：' + day07 + ' 日目（3 つとも、人の速さは同じ日のもの）', x + 18, y + 26, CHALK, 14); runs07.forEach((r, k) => {
    let Y = y + 42 + k * (H + 12), T = end07(r.run); noStroke(); fill(...CHALK); rect(x + 12, Y, w - 24, H, 6); say(WAY07[k], x + 24, Y + 19, INK, 14); laneChart(x + 22, Y + 28, w - 48, H - 36, 80, r.run, Math.min(play07, 80)); let X = x + 22 + 58 + ((w - 106) * r.say) / 80; dashLine(X, Y + 22, X, Y + H - 22, OKC, 2.5); say('約束 ' + fmtN(r.say, 0), X, Y + 19, OKC, 12, CENTER); if (play07 >= T) say(fmtN(T, 0) + ' 秒　' + (T <= r.say ? '守れた' : '約束におくれた'), x + w - 24, Y + 19, T <= r.say ? OKC : AKAD, 14, RIGHT); });
  let by = y + 42 + 3 * (H + 12) + 6, bh = y + h - 14 - by; WAY07.forEach((_, k) => { let q = runs07[k], cx = x + w * (0.18 + 0.32 * k), n = q.run.filter((r) => r[2] <= play07).length, s = bh / 100; if (bh < 60) return; for (let i = 0; i < 2 && n > i; i++) plank(cx + (i ? 34 : -42) * s, by + 8 * s, 8 * s, 84 * s, BUNA); for (let i = 0; i < 4 && n > 2 + i; i++) plank(cx - 40 * s, by + (10 + i * 25) * s, 80 * s, 6 * s, BUNAL); let on = (r) => q.run.some((z) => z[0] === r && play07 >= z[1] && play07 < z[2]); noStroke(); fill(...(on(0) ? AKA : [120, 130, 120])); ellipse(cx - 66 * s, by + 60 * s, 24 * s, 24 * s); fill(...(on(1) ? TETSU : [120, 130, 120])); rect(cx + 54 * s, by + 48 * s, 24 * s, 24 * s, 4); say(n + '/10', cx + 66 * s, by + 38 * s, CHALK, 13, CENTER); });
}
function side07(x, y, w, h) {
  sheet(x, y, w, h, DAYS07 + ' 日ぶん、くり返すと'); let hh = h * 0.13, gx = x + 20, gw = w - 40, X = (t) => gx + (clampv(t - 20, 0, 70) / 70) * gw; many07.forEach((r, k) => {
    let Y = y + 60 + k * (hh + 44), bins = new Array(35).fill(0); r.T.forEach((t) => bins[clampv(Math.floor((t - 20) / 2), 0, 34)]++); let top = Math.max(...bins, 40); noStroke(); fill(246, 239, 224); rect(gx, Y, gw, hh, 4); bins.forEach((c, i) => { fill(...(20 + i * 2 + 1 <= runs07[k].say ? [112, 160, 126] : [214, 128, 108])); rect(gx + (i / 35) * gw + 1, Y + hh - (c / top) * (hh - 4), gw / 35 - 1.5, (c / top) * (hh - 4)); }); stroke(...OKC); strokeWeight(2); line(X(runs07[k].say), Y, X(runs07[k].say), Y + hh); say(WAY07[k], gx, Y - 7, INK, 13); say('平均 ' + fmtN(meanOf(r.T), 0) + ' 秒　守れた ' + fmtN((r.keep / DAYS07) * 100, 0) + ' %', x + w - 20, Y - 7, INK, 13, RIGHT); if (k === 2) for (let t = 20; t <= 80; t += 20) say(t + ' 秒', X(t), Y + hh + 16, DIMC, 12, t === 20 ? LEFT : CENTER); });
  let yy = y + 60 + 3 * (hh + 44) + 22; drawKnob('spread', x + 20, yy, w - 40, spread07, 0, 0.8, '人の時間のばらつき', '± ' + fmtN(spread07 * 100, 0) + ' % くらい'); drawKnob('slack', x + 20, yy + 48, w - 40, slack07, 1, 2, '予定に入れる余裕', fmtN(slack07, 1) + ' 倍');
}
function mousePressed() { if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'spread') { spread07 = Math.round(knobValue('spread') * 50) / 50; all07(); } if (knobHeld === 'slack') { slack07 = Math.round(knobValue('slack') * 20) / 20; all07(); } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('dynamic-schedule', restart07)) return false; if (key === 'n' || key === 'N') { day07++; one07(); autoOn = false; return false; }
  if (key === RIGHT_ARROW) spread07 = Math.min(0.8, spread07 + 0.05); else if (key === LEFT_ARROW) spread07 = Math.max(0, spread07 - 0.05); else if (key === UP_ARROW) slack07 = Math.min(2, slack07 + 0.1); else if (key === DOWN_ARROW) slack07 = Math.max(1, slack07 - 0.1); else return false; all07(); autoOn = false; return false;
}

// やってみよう
// 1. ばらつきを 0 にすると、3 つはどう見える？ 少しずつ上げると、最初にくずれるのはどれ？
// 2. 余裕を 2 倍にすると、約束は守れる。でも、何が悪くなる？
// 3. その場で決めるやり方は早い。人にとって、こまることはない？（次に何をするか、直前までわからない）
// 4. 約束の時刻を、その場で決めるやり方でも守れるようにするには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let D = rangeN(30).map((s) => chance07(s, 0.5)), W = D.map((d) => ways07(d, 1.3)), ok = (run) => run.length === N07 && new Set(run.map((q) => q[5])).size === N07; check('どのやり方も、10 の仕事を 1 回ずつ', W.every((w) => w.every((q) => ok(q.run))));
  check('先の仕事が終わってから始まる', W.every((w) => w.every((q) => q.run.every((a) => JOB07[a[5]][3].every((p) => a[1] >= q.run.find((z) => z[5] === p)[2] - 1e-9))))); check('1 人は、同時に 1 つだけ', W.every((w) => w.every((q) => q.run.every((a) => q.run.every((z) => a === z || a[0] !== z[0] || a[1] >= z[2] - 1e-9 || z[1] >= a[2] - 1e-9)))));
  let low = (d) => { let L = [], m = d.map((v) => Math.min(...v)); JOB07.forEach((j, i) => (L[i] = m[i] + Math.max(0, ...j[3].map((p) => L[p])))); return Math.max(...L, sumOf(m) / 2); }; check('どんなやり方でも、下の限り（長い道・合計の半分）より早くならない', W.every((w, k) => w.every((q) => end07(q.run) >= low(D[k]) - 1e-9)));
  check('その場のやり方は、先のことを知らない（終わっていない仕事の時間を変えても、それまでの決め方は同じ）', D.every((d) => { let a = online07(d); return [8, 20, 33].every((t) => { let d2 = d.map((v) => v.slice()); for (let q of a) if (q[2] > t) d2[q[5]][q[0]] = q[2] - q[1] + 5; let c = online07(d2), f = (r) => r.filter((q) => q[1] <= t).map((q) => q[5] + ':' + q[0] + ':' + q[1].toFixed(6)).join(); return f(a) === f(c); }); }));
  let z = ways07(chance07(1, 0), 1); check('ばらつきが 0 なら、3 つは同じ', near(end07(z[0].run), end07(z[1].run), 1e-9) && near(end07(z[0].run), end07(z[2].run), 1e-9)); let R = many(0.35, 1.3); check('ばらつくと、その場は平均で早く、余裕は約束を守りやすい', meanOf(R[1].T) < meanOf(R[0].T) && meanOf(R[2].T) > meanOf(R[0].T) && R[2].keep > R[0].keep + 20); check('人の時間の平均は、決めた秒のまま', (() => { let s = 0; for (let i = 0; i < 4000; i++) s += chance07(5000 + i, 0.4)[0][0]; return Math.abs(s / 4000 / JOB07[0][1] - 1) < 0.03; })()); reportSelfTest();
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
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 2 本の帯の時間表：bars = [[だれ 0 人 / 1 ロボット, 始め, 終わり, 名前], …]
function laneChart(x, y, w, h, T, bars, now, names) {   // T = 右はしの時刻（秒）、now = 今の時刻（なければ −1）
  let L = 58, W = w - L, bh = (h - 22) / 2; [names ? names[0] : '人', names ? names[1] : 'ロボット'].forEach((s, i) => { say(s, x, y + bh * (i + 0.5) + 5, i ? TETSUD : AKAD, 13); noStroke(); fill(238, 229, 212); rect(x + L, y + i * bh + 3, W, bh - 6, 4); });
  let gap = T <= 14 ? 2 : T <= 40 ? 5 : T <= 90 ? 10 : 20; for (let t = 0; t <= T + 1e-9; t += gap) { let X = x + L + (t / T) * W; stroke(...LINEC); strokeWeight(1); line(X, y, X, y + 2 * bh); say(String(t), X, y + 2 * bh + 15, DIMC, 12, CENTER); }
  for (let b of bars) { if (b[1] >= T) continue; let X = x + L + (b[1] / T) * W, Q = (Math.min(T, b[2]) - b[1]) / T * W; noStroke(); fill(...(b[4] || (b[0] ? TETSU : AKA))); rect(X, y + b[0] * bh + 5, Math.max(1.5, Q - 1), bh - 10, 3); if (b[3]) { textSize(12); if (textWidth(b[3]) < Q - 4) say(b[3], X + Q / 2, y + b[0] * bh + bh / 2 + 4, [255, 255, 255], 12, CENTER); } }
  if (now >= 0 && now <= T) { let X = x + L + (now / T) * W; stroke(...OUDOD); strokeWeight(2); line(X, y - 4, X, y + 2 * bh + 2); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
