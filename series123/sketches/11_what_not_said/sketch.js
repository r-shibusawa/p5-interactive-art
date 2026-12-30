// ============================================
// 11 言わなかったことも手がかり ─ ロボットがはじめて来た部屋に、花びんが無事に立っている。人はここで何日もくらしていた。通り道のまん中なのに、割れていない……よけて通ってきたのだろう。大事なのかもしれない。
// 人が 1 回通るときの道の選び方を模型にして、「大事にしている人なら」「気にしない人なら」、いまの部屋のようすになる確率をくらべる（ベイズの式）。通った回数が多いほど、無事なことが強い手がかりになる。
// 高い棚の皿も無事だけれど、だれも近くを通らないので、何も分からない。選び方の式も数も、この教材で決めた模型。
// ← → 通った回数　↑↓ 人の気まぐれ　1〜3 本当に大事かを切りかえ　N 別のくらし　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const HARD11 = 1.1, DETOUR11 = 2, SAD11 = 6, HIT11 = 0.25;   // ★ 選び方のはっきりさ、よける手間、こわした悲しさ、まっすぐ行ったときにぶつかる割合
const ITEM11 = ['花びん', '積み木の塔', '棚の皿'], NEAR11 = [true, true, false];   // 通り道にあるか
let care11 = [true, false, true], trips11 = 12, whim11 = 1, seed11 = 1, life11 = null, clock11 = 0, turn11 = 0, post11 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { care11 = [true, false, true]; trips11 = 12; whim11 = 1; seed11 = 1; turn11 = 0; begin11(); }
function begin11() { life11 = live11(care11, trips11, HARD11 / whim11, seed11); post11 = marginal11(infer11(life11.end, trips11, HARD11 / whim11)); clock11 = 0; }

// ---- 人のくらしの模型：1 回通るたび、物ごとに「まっすぐ」か「よける」かを選ぶ。大事な物は、こわすと悲しい。もうこわれた物は、よけない
function throughP11(cares, hard) { return 1 / (1 + Math.exp(hard * ((cares ? SAD11 : 0) - DETOUR11))); }   // よけずに、まっすぐ行く確率
function breakP11(cares, hard) { return HIT11 * throughP11(cares, hard); }   // 1 回通って、こわす確率
function live11(care, trips, hard, seed) { rngPush(seed * 57 + 3); let ok = [true, true, true], log = []; for (let t = 0; t < trips; t++) { let way = [0, 1, 2].map((k) => { let u = rnd(), v = rnd(), w = NEAR11[k] && (!ok[k] || u < throughP11(care[k], hard)); if (w && v < HIT11) ok[k] = false; return w; }); log.push({ way, ok: ok.slice() }); } rngPop(); return { log, end: ok }; }
function sameP11(ok, k, cares, trips, hard) { let stay = NEAR11[k] ? Math.pow(1 - breakP11(cares, hard), trips) : 1; return ok ? stay : 1 - stay; }   // 物 k が、いまのようすになっている確率
function infer11(end, trips, hard) { let p = []; for (let c = 0; c < 8; c++) { let v = 1 / 8; for (let k = 0; k < 3; k++) v *= sameP11(end[k], k, !!((c >> k) & 1), trips, hard); p.push(v); } let s = sumOf(p); return p.map((v) => v / s); }   // 8 通りの望み（大事／気にしない の組）の確からしさ
function marginal11(p) { return [0, 1, 2].map((k) => sumOf(p.filter((_, c) => (c >> k) & 1))); }   // 「k が大事」の確からしさ
function careful11(m) { return m * SAD11 > DETOUR11; }   // 悲しさの見こみが、よける手間より大きければ、よける

function draw() {
  let dt = frameSec(); clock11 += dt; let pace = pace11(), T1 = trips11 * pace, T = T1 + 8.5; if (clock11 > T) { if (autoOn) { turn11++; let d = [[[true, false, true], 12], [[true, true, false], 30], [[false, false, true], 12], [[true, false, false], 2]][turn11 % 4]; care11 = d[0].slice(); trips11 = d[1]; seed11 = turn11 + 1; } begin11(); }
  roomBg(); hudTitle('言わなかったことも手がかり', '← → 通った回数　↑↓ 人の気まぐれ　1〜3 本当に大事かを切りかえ　N 別のくらし　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h = height - 124, wl = w * 0.6; home11(30, 84, wl, h, T1, pace); board11(30 + wl + 16, 84, w - wl - 16, h); say('人のくらしは合成。物ごとの選び方の式は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function pace11() { return Math.max(0.16, Math.min(0.9, 7 / Math.max(1, trips11))); }
function trail11(way, ltr) { let xs = [0.06, 0.2, 0.34, 0.48, 0.6, 0.72, 0.94], b = [0, 0, way[0] ? 0 : 1, 0, way[1] ? 0 : 1, 0, 0], p = []; for (let i = 0; i <= 48; i++) { let u = i / 48, x = 0.06 + 0.88 * u, j = 0; while (j < 5 && x > xs[j + 1]) j++; let v = smooth01((x - xs[j]) / (xs[j + 1] - xs[j])); p.push([x, b[j] + (b[j + 1] - b[j]) * v]); } return ltr ? p : p.slice().reverse(); }
function home11(x, y, w, h, T1, pace) {
  let past = clock11 < T1, n = past ? Math.min(trips11 - 1, Math.floor(clock11 / pace)) : trips11, ok = n > 0 ? life11.log[n - 1].ok : [true, true, true], Y0 = y + h * 0.62, amp = h * 0.2, P = (p) => [x + p[0] * w, Y0 - p[1] * amp]; clipBox(x, y, w, h, 10, () => {
    let s = 44; noStroke(); for (let j = 0; j * s < h; j++) { fill(...(j % 2 ? [238, 217, 182] : [232, 209, 172])); rect(x, y + j * s, w, s + 1); } fill(196, 170, 132); rect(x, y, w, h * 0.2); fill(214, 190, 152); rect(x, y, w, h * 0.17); fill(206, 228, 240); rect(x + w * 0.08, y + 22, w * 0.2, h * 0.11, 4); fill(...PAPER); rect(x + w * 0.175, y + 22, 5, h * 0.11); fill(...mixCol(MOSS, PAPER, 0.5)); ellipse(x + w * 0.45, y + h * 0.84, w * 0.5, h * 0.2); fill(...mixCol(MOSS, PAPER, 0.7)); ellipse(x + w * 0.45, y + h * 0.84, w * 0.42, h * 0.15);
    let sx = x + w * 0.7, sy = y + h * 0.1; fill(...WOOD); rect(sx, sy, w * 0.24, 9, 3); for (let i = 0; i < 3; i++) { blob(sx + w * (0.045 + i * 0.075), sy - 17, 38, 34, i === 1 ? [240, 236, 222] : [206, 214, 226]); noFill(); stroke(...COB, 150); strokeWeight(2); ellipse(sx + w * (0.045 + i * 0.075), sy - 17, 22, 20); } say('棚の皿（だれも通らない高い所）', sx + w * 0.12, sy + 28, INK, 13, CENTER);
    for (let [i, t] of [[0, '入口'], [1, '机']]) { let bx = x + (i ? w - 26 : 26); if (i) deskTop(bx - 30, Y0 - 60, 70, 120); else { noStroke(); fill(...CLAYD); rect(x, Y0 - 62, 14, 124, 0, 6, 6, 0); } say(t, bx, Y0 + 84, DIMC, 13, CENTER); }
    if (past) life11.log.slice(0, n).forEach((q, i) => { stroke(...NENDO[2], 46); strokeWeight(3); polyline(trail11(q.way, i % 2 === 0).map((p) => { let a = P(p); return [a[0], a[1] + ((i * 37) % 13) - 6]; })); }); let v = P([0.34, 0]), b = P([0.6, 0]); for (let [q, f, o, t] of [[v, vase11, ok[0], '花びん'], [b, tower11, ok[1], '積み木の塔']]) { push(); translate(q[0], q[1]); scale(1.55); f(0, 0, o); pop(); say(t, q[0], q[1] + 68, INK, 14, CENTER); }
    if (past) { let q = life11.log[n], u = (clock11 / pace) % 1, T = trail11(q.way, n % 2 === 0), i = Math.min(47, Math.floor(u * 48)), a = P(T[i]), c = P(T[i + 1]); manTop(a[0], a[1], Math.atan2(c[1] - a[1], c[0] - a[0]), 62, NENDO[0]); noStroke(); fill(206, 170, 110, 40); rect(x, y, w, h); say('ロボットが来る前の、くらし　' + (n + 1) + ' 回目', x + w * 0.45, y + h * 0.85, INK, 16, CENTER); }
    else { let t = clock11 - T1, plan = [0, 1].map((k) => !(ok[k] && careful11(post11[k]))), T = trail11(plan, true), u = clampv((t - 3) / 3.6, 0, 1), i = Math.min(47, Math.floor(u * 48)), a = P(T[i]), c = P(T[i + 1]); if (u > 0) { stroke(...COB, 130); strokeWeight(5); polyline(T.slice(0, i + 2).map(P)); } botTop(a[0], a[1], Math.atan2(c[1] - a[1], c[0] - a[0]), 62, 1); if (u >= 1 || t < 3) { let m = t < 3 ? (ok[0] && post11[0] > 0.6 ? '花びんが無事だ。よけていたのかな' : ok[0] ? '花びんは、まだ分からないな' : '花びんは、割れたままだ') : '何も言われていないけれど、' + (plan[0] ? 'まっすぐ来ました' : 'よけてきました'); bubble(m, a[0], a[1] - 38, INK, PAPER, 15, u >= 1 ? -0.85 : 0.85); } say('ロボットに見えるのは、いまのようすだけ', x + w * 0.45, y + h * 0.85, COBD, 16, CENTER); }
  });
}
function vase11(x, y, ok) { noStroke(); fill(70, 44, 24, 40); ellipse(x + 3, y + 20, 48, 16); if (ok) { blob(x, y + 4, 38, 42, [96, 140, 190]); limb([[x, y - 12], [x - 9, y - 34]], 3, MOSS); limb([[x, y - 12], [x + 10, y - 30]], 3, MOSS); blob(x - 10, y - 36, 18, 18, [232, 130, 140]); blob(x + 11, y - 32, 16, 16, [250, 210, 110]); } else for (let q = 0; q < 8; q++) { let a = q * 0.8, r = 9 + (q % 3) * 9; noStroke(); fill(...mixCol([96, 140, 190], [40, 60, 90], (q % 3) * 0.2)); push(); translate(x + r * Math.cos(a) * 1.3, y + 6 + r * Math.sin(a) * 0.7); rotate(a * 2); triangle(-7, 5, 8, 4, 0, -7); pop(); } }
function tower11(x, y, ok) { noStroke(); fill(70, 44, 24, 40); ellipse(x + 3, y + 22, 50, 16); let C = [[204, 108, 70], [228, 176, 66], [112, 152, 92], [56, 92, 182]]; for (let i = 0; i < 4; i++) { let c = mixCol(C[i], [255, 250, 235], 0.15); if (ok) blob(x + (i % 2 ? 3 : -2), y + 12 - i * 17, 30 - i * 3, 17, c, 4); else { push(); translate(x + [-26, 4, 26, -4][i], y + [10, 18, 4, -8][i]); rotate(i * 0.9); blob(0, 0, 28 - i * 2, 17, c, 4); pop(); } } }
function board11(x, y, w, h) {
  board(x, y, w, h, 'これは、大事な物？（ロボットの推し量り）'); let open = clock11 > trips11 * pace11(), end = life11.end; ITEM11.forEach((t, k) => { let Y = y + 64 + k * 62, m = open ? post11[k] : 0.5; say(t + (open ? (end[k] ? '：無事' : '：こわれている') : ''), x + 20, Y, CHALK, 15); hbar(x + 20, Y + 10, w - 120, 13, m, m > 0.6 ? CHG : m < 0.4 ? CHR : CHY, BOARDL); say(fmtN(m * 100, 0) + ' %', x + w - 24, Y + 22, CHALK, 16, RIGHT); say('植えた答え：' + (care11[k] ? '大事' : '気にしない'), x + w - 24, Y, CHY, 12, RIGHT); });
  let g = { x: x + 56, y: y + 282, w: w - 82, h: h * 0.24, x0: 0, x1: 40, y0: 0, y1: 1 }, H = HARD11 / whim11, xs = rangeN(41), F = (k, ok) => xs.map((t) => marginal11(infer11([0, 1, 2].map((j) => (j === k ? ok : true)), t, H))[k]); plotAxes(g, 'ロボットが来る前に、通った回数 →', '「大事」の確からしさ', [0, 10, 20, 30, 40], [0, 0.5, 1]); drawCurve(g, F(0, true), CHG, 3.5, xs); drawCurve(g, xs.map((t) => (t ? marginal11(infer11([false, true, true], t, H))[0] : NaN)), CHR, 3.5, xs); drawCurve(g, F(2, true), CHB, 3, xs); stroke(...CHY); strokeWeight(2); line(gX(g, trips11), g.y, gX(g, trips11), g.y + g.h); legend(x + 24, g.y + g.h + 54, [[CHG, '通り道にあって、無事'], [CHR, '通り道にあって、こわれている'], [CHB, '通り道にない（いつも 50 %）']]);
  let Z = g.y + g.h + 128; say('1 回通ると、こわす確率：大事 ' + fmtN(breakP11(true, H) * 100, 1) + ' %　気にしない ' + fmtN(breakP11(false, H) * 100, 0) + ' %', x + 20, Z, CHALKD, 13); say('人の気まぐれ ' + fmtN(whim11, 1), x + 20, Z + 22, CHALKD, 13); if (h > 620) sayBox('推し量りは、まちがうこともある。大事な物かどうかは、やはり聞くのがいちばん。', x + 20, Z + 48, w - 40, CHALK, 13);
}
function keyPressed() {
  if (commonKey('what-not-said', restart11)) return false; if (key === RIGHT_ARROW) trips11 = Math.min(40, trips11 < 6 ? trips11 + 1 : trips11 + 2); else if (key === LEFT_ARROW) trips11 = Math.max(0, trips11 <= 6 ? trips11 - 1 : trips11 - 2); else if (key === UP_ARROW) whim11 = Math.min(8, whim11 * 1.5); else if (key === DOWN_ARROW) whim11 = Math.max(0.5, whim11 / 1.5); else if (key >= '1' && key <= '3') care11[+key - 1] = !care11[+key - 1]; else if (key === 'n' || key === 'N') seed11++; else return false; autoOn = false; begin11(); return false;
}

// やってみよう
// 1. ← で通った回数を 0 に。花びんが無事でも、何も分からないのはなぜ？
// 2. ↑ で気まぐれをふやす。無事なことの手がかりは、強くなる？ 弱くなる？
// 3. こわれている物は、「気にしない」といえる？ 直すつもりだったのかもしれない
// 4. あなたの机の上から、はじめて見た人に推し量れることを 3 つ。外れそうなことも 3 つ

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let H = HARD11, all = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [0, 1, 2].map((k) => !!((c >> k) & 1))); check('8 通りの望みの確からしさは、合計 1', all.every((e) => near(sumOf(infer11(e[2] ? e : [e[0], e[1], true], 12, H)), 1, 1e-9))); check('どの望みでも、起こりうるようすの確率を全部足すと 1', all.every((c) => near(sumOf(all.map((e) => e.reduce((v, ok, k) => v * sameP11(ok, k, c[k], 9, H), 1))), 1, 1e-9)));
  check('通った回数 0 なら、無事を見ても何も分からない（50 % のまま）', marginal11(infer11([true, true, true], 0, H)).every((v) => near(v, 0.5, 1e-12))); let up = [1, 2, 5, 10, 20].map((t) => marginal11(infer11([true, true, true], t, H))[0]); check('無事な花びんは、通った回数が多いほど「大事」に近づく', up.every((v, i) => v > 0.5 && (i === 0 || v > up[i - 1])) && up[0] < 0.65 && up[4] > 0.95); check('こわれた物は「気にしない」に近づき、棚の皿は、いつも 50 % のまま', marginal11(infer11([true, false, true], 12, H))[1] < 0.25 && [1, 12, 40].every((t) => near(marginal11(infer11([true, false, true], t, H))[2], 0.5, 1e-12)));
  let hit = 0, n = 0; for (let s = 1; s <= 60; s++) for (let c of [[true, false, true], [false, true, false]]) { let e = live11(c, 12, H, s).end, m = marginal11(infer11(e, 12, H)); for (let k of [0, 1]) { n++; if (m[k] > 0.5 === c[k]) hit++; } } check('植えた望みを、9 割以上で当てる（くらし 120 回分）', hit / n > 0.9); let a = 0; for (let s = 1; s <= 4000; s++) if (live11([true, true, true], 12, H, s).end[0]) a++; check('無事でいる確率は、式 (1 − p)^回数 と合う', near(a / 4000, Math.pow(1 - breakP11(true, H), 12), 0.02) && a < 4000);
  check('まったくの気まぐれ（はっきりさ 0）なら、何も分からない', marginal11(infer11([true, false, true], 5, 0)).every((v) => near(v, 0.5, 1e-12))); reportSelfTest();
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
