// ============================================
// 06 すれちがいの作法 ─ 廊下で、向こうから人が来る。左か右か。2 人が「自分から見て同じ側」によければ通れる。ちがう側なら、鏡のように向きあってしまう。
// 早めに、はっきり片側へ寄ると、相手は迷わずに決められる。ぎりぎりまでまっすぐだと、相手は当てずっぽうになる。
// 相手の読み方（横の位置を、ゆらぎつきで何度も見て、ならした見積もりがはっきりしたら動く）は、この教材で決めた模型。
// どちら側が作法かは、場所や決まりでちがう。右でも左でも、そろっていればつり合う（調整ゲーム）。
// ← → 寄り始める距離　↑↓ 寄る幅　Z X 右どうしの得　N もう 1 人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const EYE06 = 0.25, SURE06 = 0.2;        // ★ 1 回見るときのゆらぎ（m）と、「こちらへ寄っている」と決める見積もりの大きさ（m）
const MEET06 = 12, CLEAR06 = 0.6;        // はじめの間（m）と、通るのに要る横の間（m）
let begin06 = 6, lean06 = 0.35, gainR06 = 1, scene06 = null, clock06 = 0, curve06 = null, seed06 = 1, tally06 = [0, 0], wait06 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { begin06 = 7; lean06 = 0.35; gainR06 = 1; clock06 = 0; seed06 = 1; tally06 = [0, 0]; curve06 = null; fresh06(); }
function fresh06() { scene06 = start06(seed06); wait06 = 0; }

// ---- すれちがい：ロボットは自分の右へ寄る（画面では下）。人は見て、同じく自分の右（画面では上）へ寄りたい
function start06(seed) { return { xr: 0, yr: 0, xp: MEET06, yp: 0, guess: 0, look: 0, pick: 0, at: null, done: null, t: 0, st: (seed * 7919 + 13) >>> 0, see: [] }; }
function step06(s, dt, begin, lean) {    // 0.8 m/秒 のロボットと、1.2 m/秒 の人。固定 0.05 秒
  if (s.done !== null) return; s.t += dt; s.xr += 0.8 * dt; s.xp -= 1.2 * dt; let gap = s.xp - s.xr; if (gap <= begin) s.yr = Math.min(lean, s.yr + 0.4 * dt);
  s.look -= dt; if (s.look <= 1e-9 && !s.pick && gap > 0) { s.look = 0.1; rngSaved.push(rngState); rngState = s.st; let y = s.yr + EYE06 * randn(); s.st = rngState; rngPop(); s.see.push([s.xr, y]); s.guess += 0.15 * (y - s.guess); if (Math.abs(s.guess) > SURE06 || gap < 2.2) { s.pick = s.guess >= 0 ? 1 : -1; s.at = gap; } }   // 見た位置をならす。2.2 m まで来たら、そのときの符号で決めるしかない
  if (s.pick) s.yp += clampv(-0.35 * s.pick - s.yp, -0.5 * dt, 0.5 * dt); if (gap <= 0.7) s.done = s.yr - s.yp >= CLEAR06 - 1e-9 ? 1 : 0;   // y は下が正。人が上（−）なら、横の間があく
}
function rate06(begin, lean, n) { let ok = 0, far = 0; for (let k = 0; k < n; k++) { let s = start06(1000 + k); while (s.done === null) step06(s, 0.05, begin, lean); ok += s.done; far += s.at; } return [ok / n, far / n]; }

// ---- 調整ゲーム：[自分][相手] の得。どちらも、相手だけを変えずに自分を変えて得をしないなら、つり合い
function pureEq06(m) { let out = []; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (m[i][j] >= m[1 - i][j] && m[j][i] >= m[1 - j][i]) out.push([i, j]); return out; }   // 2 人は同じ得の表
function mixEq06(m) { let u = m[0][0] - m[1][0], v = m[1][1] - m[0][1], p = v / (u + v); return p > 0 && p < 1 ? p : null; }   // 右を選ぶ割合 p が、どちらを選んでも同じ得になる点
function share06(p, m, T) { let f = (q) => q * (1 - q) * (q * (m[0][0] - m[1][0]) - (1 - q) * (m[1][1] - m[0][1])), h = 0.05, out = [p]; for (let i = 0; i < Math.round(T / h); i++) { let a = f(p), b = f(p + (h * a) / 2), c = f(p + (h * b) / 2), d = f(p + h * c); p += (h / 6) * (a + 2 * b + 2 * c + d); out.push(p); } return out; }   // 得の多い側がふえる（ルンゲ・クッタ法、きざみ 0.05）

function draw() {
  let dt = frameSec(), s = scene06; clock06 += dt; for (let k = 0; k < 2; k++) step06(s, Math.min(dt, 0.05) / 1.4, begin06, lean06); if (s.done !== null) { if (wait06 === 0) tally06[s.done]++; wait06 += dt; if (wait06 > 1.5) { seed06++; if (autoOn) { let q = seed06 % 4; begin06 = [7, 2.5, 4, 1.5][(seed06 - 1) % 4]; } fresh06(); } }
  if (!curve06 || curve06.lean !== lean06) curve06 = { lean: lean06, pts: [] }; if (curve06.pts.length < 15) { let d = 1 + curve06.pts.length * 0.5; curve06.pts.push([d, ...rate06(d, lean06, 160)]); }
  asaBg(); hudTitle('すれちがいの作法', '← → 寄り始める距離　↑↓ 寄る幅　Z X 右どうしの得　N もう 1 人　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h1 = (height - 130) * 0.42, y2 = 82 + h1 + 14, h2 = height - 44 - y2, w3 = (w - 28) / 3;
  clipBox(30, 82, w, h1, 10, () => hall06([30, 82, w, h1])); early06(30, y2, w3, h2); table06(44 + w3, y2, w3, h2); town06(58 + 2 * w3, y2, w3, h2); say('相手の読み方と、得の数は、この教材で決めた模型。作法は、場所や決まりでちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function hall06(b) {
  let s = scene06, k = Math.min(b[2] / 13, b[3] / 3.4), v = { x: 0, y: b[1] + b[3] * 0.46, k }, mid = (s.xr + s.xp) / 2; v.x = b[0] + b[2] / 2 - 4.8 * k; floorTiles(b, v); noStroke(); fill(176, 186, 190); rect(b[0], v.y - 1.3 * k - 8, b[2], 8); rect(b[0], v.y + 1.3 * k, b[2], 8); dashLine(b[0], v.y, b[0] + b[2], v.y, [...LINEC], 2, [10, 10]);
  let gap = s.xp - s.xr; for (let q of s.see.slice(-26)) { noStroke(); fill(...SORA, 90); ellipse(mX(v, q[0]), mY(v, clampv(q[1], -1.2, 1.2)), 7, 7); } noStroke(); fill(...ORNG, 40); if (gap > 0) rect(mX(v, s.xr), mY(v, lean06 - 0.3), gap * k, 0.6 * k); robotTop(v, s.xr, s.yr, s.yr < lean06 && s.yr > 0 ? 0.4 : 0); personTop(v, s.xp, s.yp, Math.PI, FUKU[seed06 % 8], s.done === null ? s.t * 8 : null);
  if (gap > 0.7 && !s.pick) sayTag(Math.abs(s.guess) < 0.08 ? 'どちらへ寄る？' : (s.guess > 0 ? '画面の下' : '画面の上') + 'へ寄ってる？', mX(v, s.xp), mY(v, s.yp) - 0.34 * k, SORAD); else if (s.pick && s.done === null) sayTag(fmtN(s.at, 1) + ' m 手前で決めた', mX(v, s.xp), mY(v, s.yp) - 0.34 * k, INK); if (s.done !== null) sayTag(s.done ? 'すっと通れた' : 'おっと、同じほうへ', b[0] + b[2] / 2, b[1] + 44, s.done ? OKC : BADC);
  say('通れた ' + tally06[1] + '　おっと ' + tally06[0], b[0] + b[2] - 16, b[1] + b[3] - 12, INK, 14, RIGHT); say('青い点 = 人が見た、ロボットの横の位置', b[0] + 16, b[1] + b[3] - 12, DIMC, 13);
}
function early06(x, y, w, h) {
  sheet(x, y, w, h, '早く寄るほど、通れる'); let g = { x: x + 44, y: y + 52, w: w - 64, h: h - 194, x0: 0, x1: 8, y0: 0, y1: 1 }; plotAxes(g, '寄り始める距離（m）', '', [0, 2, 4, 6, 8], [0, 0.5, 1]); let P = curve06.pts; drawCurve(g, P.map((q) => q[1]), LEAFD, 3.5, P.map((q) => q[0])); drawCurve(g, P.map((q) => q[2] / 8), SORA, 2, P.map((q) => q[0])); stroke(...ORNG); strokeWeight(2.5); line(gX(g, begin06), g.y, gX(g, begin06), g.y + g.h); say('緑 = 通れた割合　青 = 相手が決めた距離（÷ 8 m）', x + 16, y + 44, DIMC, 12);
  drawKnob('begin', x + 20, y + h - 66, w - 40, begin06, 1, 8, '寄り始める距離', fmtN(begin06, 1) + ' m'); drawKnob('lean', x + 20, y + h - 20, w - 40, lean06, 0.25, 0.5, '寄る幅', fmtN(lean06) + ' m');
}
function table06(x, y, w, h) {
  let m = [[gainR06, 0], [0, 1]], eq = pureEq06(m), p = mixEq06(m); sheet(x, y, w, h, '得の表とつり合い'); let s = Math.min((w - 90) / 2, (h - 190) / 2, 100), x0 = x + 74, y0 = y + 66; say('相手が右', x0 + s / 2, y0 - 10, DIMC, 13, CENTER); say('相手が左', x0 + s * 1.5, y0 - 10, DIMC, 13, CENTER); for (let i = 0; i < 2; i++) { say(i ? '自分が左' : '自分が右', x0 - 8, y0 + s * (i + 0.5) + 5, DIMC, 13, RIGHT); for (let j = 0; j < 2; j++) { let e = eq.some((q) => q[0] === i && q[1] === j); stroke(...PANEL); strokeWeight(3); fill(...(e ? [214, 234, 212] : [238, 238, 236])); rect(x0 + j * s, y0 + i * s, s, s, 8); say(fmtN(m[i][j], 1), x0 + (j + 0.5) * s, y0 + (i + 0.5) * s + 7, e ? OKC : DIMC, 20, CENTER); } }
  let Y = y0 + 2 * s + 24; say('緑 = つり合い：自分だけ変えると損', x + 16, Y, OKC, 13); sayBox('もう 1 つ：右を ' + (p === null ? '—' : Math.round(p * 100) + ' %') + ' の割合で選ぶ点。少しずれると、どちらかへ流れる。', x + 16, Y + 8, w - 32, DIMC, 13); drawKnob('gain', x + 20, y + h - 20, w - 40, gainR06, 0.2, 3, '右どうしの得（左どうしは 1）', fmtN(gainR06, 1));
}
function town06(x, y, w, h) {
  sheet(x, y, w, h, '町の作法は、どちらに決まる？'); let m = [[gainR06, 0], [0, 1]], p = mixEq06(m), g = { x: x + 44, y: y + 52, w: w - 64, h: h - 166, x0: 0, x1: 16, y0: 0, y1: 1 }; plotAxes(g, '時間', '右を選ぶ人の割合', [0, 4, 8, 12, 16], [0, 0.5, 1]); let ts = rangeN(321).map((i) => i * 0.05); for (let k = 1; k < 10; k++) { let c = share06(k / 10, m, 16); drawCurve(g, c, c[320] > 0.5 ? ORNG : SORA, 2, ts); } if (p !== null) dashLine(g.x, gY(g, p), g.x + g.w, gY(g, p), INK, 1.5);
  sayBox('通れた人の側をまねる人がふえる、と考えた模型。はじめの割合が点線（' + (p === null ? '—' : fmtN(p)) + '）より上なら右、下なら左にそろう。', x + 16, y + h - 70, w - 32, DIMC, 13);
}
function mousePressed() { if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'begin') begin06 = knobValue('begin'); else if (knobHeld === 'lean') lean06 = Math.round(knobValue('lean') * 20) / 20; else if (knobHeld === 'gain') gainR06 = knobValue('gain'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('pass-side', restart06)) return false; if (key === RIGHT_ARROW) begin06 = Math.min(8, begin06 + 0.5); else if (key === LEFT_ARROW) begin06 = Math.max(1, begin06 - 0.5); else if (key === UP_ARROW) lean06 = Math.min(0.5, Math.round(lean06 * 20 + 1) / 20); else if (key === DOWN_ARROW) lean06 = Math.max(0.25, Math.round(lean06 * 20 - 1) / 20); else if (key === 'z' || key === 'Z') gainR06 = Math.max(0.2, gainR06 - 0.2); else if (key === 'x' || key === 'X') gainR06 = Math.min(3, gainR06 + 0.2); else if (key === 'n' || key === 'N') { seed06++; fresh06(); autoOn = false; return false; } else return false; autoOn = false; fresh06(); return false;
}

// やってみよう
// 1. 寄り始める距離を 1.5 m と 7 m に。「おっと」の数をくらべよう
// 2. 相手が「決めた」のは何 m 手前？ 寄る幅を大きくすると？
// 3. X で右どうしの得をふやすと、点線はどちらへ動く？
// 4. あなたの町のエスカレーターや廊下の作法は、だれがいつ決めた？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let e = pureEq06([[1, 0], [0, 1]]); check('そのままのつり合いは 2 つ：右どうしと左どうし', e.length === 2 && e.every((q) => q[0] === q[1])); let ms = [[[1, 0], [0, 1]], [[2, 0], [0, 1]], [[0.4, 0], [0, 1]]];
  check('まぜて選ぶつり合いでは、右でも左でも同じ得（p = 左の得 ÷ 合計）', ms.every((m) => { let p = mixEq06(m); return near(p * m[0][0] + (1 - p) * m[0][1], p * m[1][0] + (1 - p) * m[1][1], 1e-12) && near(p, m[1][1] / (m[0][0] + m[1][1]), 1e-12); })); check('どちらを選んでも左が得な表なら、つり合いは左どうしだけ', pureEq06([[1, 0], [2, 1]]).length === 1 && pureEq06([[1, 0], [2, 1]])[0][0] === 1 && mixEq06([[1, 0], [2, 1]]) === null);
  check('町の割合は、点線の上なら右へ、下なら左へ、ちょうどなら動かない', ms.every((m) => { let p = mixEq06(m), up = share06(p + 0.05, m, 40), dn = share06(p - 0.05, m, 40); return up[800] > 0.95 && dn[800] < 0.05 && near(share06(p, m, 10)[200], p, 1e-9); })); let r = [1.5, 2.4, 3.6, 7].map((d) => rate06(d, 0.35, 200)); check('早く寄るほど、通れる割合が高い', r[1][0] < r[2][0] && r[2][0] < r[3][0] + 0.02 && r[3][0] > 0.9); check('ぎりぎりまで寄らないと、相手は当てずっぽう（半分くらい）。もっとおそいと、横の間が足りない', r[1][0] > 0.35 && r[1][0] < 0.7 && r[0][0] === 0);
  check('早く寄ると、相手も早く決められる', r[3][1] > r[1][1] + 0.5); let a = start06(5), b = start06(5); for (let i = 0; i < 90; i++) { step06(a, 0.05, 6, 0.35); step06(b, 0.05, 6, 0.35); } check('同じ種なら同じ動き', a.yp === b.yp && a.guess === b.guess); reportSelfTest();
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
