// ============================================
// 07 先生が何人も ─ 池の右を通るお手本を見せる先生と、左を通る先生がいる。全部のお手本を平均すると……池のまん中を通る道になる。だれも、そんな道は望んでいない。
// だれがどの群れかは、ロボットに教えていない。「群れごとに、まん中のまわりへ散らばる」という模型に、くり返し計算（EM 法）であてはめ、先生を群れに分けてから学ぶ。
// 新しい先生が 1 回お手本を見せたら、どちらの群れに近いかを見て、その群れの道で動く。群れは「通りたい道の好み」だけのこと。どんな人たちかは決めていない。
// 1 全部の平均　2 群れごと　← → 群れの数　↑↓ 好みのへだたり　N 別の先生たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const PEOPLE07 = 26, SHOW07 = 3, IN07 = 0.13, SHAKE07 = 0.1;   // ★ 先生の数、1 人のお手本の数、群れの中のちがい、1 回ごとのゆらぎ
const POND07 = [0.56, 0.4];              // 池の半径（横、たて。道のふくらみと同じ目盛り）
const TINT07 = [[204, 108, 70], [56, 92, 182], [112, 152, 92], [160, 110, 160]];
let split07 = true, kinds07 = 2, gap07 = 0.85, seed07 = 1, folk07 = [], fit07 = null, clock07 = 0, lap07 = 0, guest07 = null, demo07 = 0, scores07 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { split07 = true; kinds07 = 2; gap07 = 0.85; seed07 = 1; demo07 = 0; begin07(); }
function begin07() { folk07 = makeFolk07(seed07, PEOPLE07, gap07); fit07 = startFit07(folk07, split07 ? kinds07 : 1); scores07 = [1, 2, 3, 4].map((k) => bic07(solve07(folk07, k), folk07.length)); clock07 = 0; lap07 = 0; guest07 = visitor07(0); }
function visitor07(n) { rngPush(seed07 * 31 + n * 7 + 900); let q = person07(n % 2, gap07); rngPop(); return q; }

// ---- 合成の先生：2 つの隠れた群れ（右を通る／左を通る）。動き = （道のふくらみ、速さ）
function person07(g, gap) { let c = g ? [-gap, -0.35 * gap] : [gap, 0.35 * gap], want = [c[0] + IN07 * randn(), c[1] + IN07 * randn()], shows = rangeN(SHOW07).map(() => [want[0] + SHAKE07 * randn(), want[1] + SHAKE07 * randn()]); return { g, want, shows, x: [meanOf(shows.map((s) => s[0])), meanOf(shows.map((s) => s[1]))] }; }
function makeFolk07(seed, n, gap) { rngPush(seed * 211); let a = rangeN(n).map(() => person07(rnd() < 0.6 ? 0 : 1, gap)); rngPop(); return a; }
// ---- 群れに分ける：E = だれがどの群れらしいか、M = 群れのまん中・割合・広がりを直す。もっともらしさは下がらない
function startFit07(folk, K) {           // はじめは、全体の平均のすぐそば（いちばんはなれた先生たちのほうへ、少しだけずらす）
  let all = [0, 1].map((d) => meanOf(folk.map((q) => q.x[d]))), m = [folk[argMax(folk.map((q) => dist2of07(q.x, all)))].x]; while (m.length < K) m.push(folk[argMax(folk.map((q) => Math.min(...m.map((c) => dist2of07(q.x, c)))))].x); if (K === 1) m = [all]; return { K, m: m.map((c) => [0, 1].map((d) => all[d] + 0.25 * (c[d] - all[d]))), w: new Array(K).fill(1 / K), v: 0.6, r: null, ll: -Infinity, log: [] };
}
function dist2of07(a, b) { return (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]); }
function share07(f, x) { let e = f.m.map((c, k) => (f.w[k] * Math.exp(-dist2of07(x, c) / (2 * f.v))) / (2 * Math.PI * f.v)), s = sumOf(e); return { r: s > 1e-300 ? e.map((v) => v / s) : f.w.slice(), l: Math.log(Math.max(1e-300, s)) }; }
function em07(f, folk) {
  let S = folk.map((q) => share07(f, q.x)), n = folk.length, w = f.w.map((_, k) => sumOf(S.map((s) => s.r[k]))), m = w.map((nk, k) => (nk < 1e-9 ? f.m[k] : [0, 1].map((d) => sumOf(S.map((s, i) => s.r[k] * folk[i].x[d])) / nk))), v = sumOf(S.map((s, i) => sumOf(s.r.map((r, k) => r * dist2of07(folk[i].x, m[k]))))) / (2 * n);
  let g = { K: f.K, m, w: w.map((x) => x / n), v: Math.max(1e-4, v), r: null, log: f.log }; let T = folk.map((q) => share07(g, q.x)); g.r = T.map((s) => s.r); g.ll = sumOf(T.map((s) => s.l)); g.log = f.log.concat([g.ll]); return g;
}
function solve07(folk, K) { let f = startFit07(folk, K); for (let i = 0; i < 60; i++) { let g = em07(f, folk); if (g.ll - f.ll < 1e-9 && i > 3) return g; f = g; } return f; }
function bic07(f, n) { return -2 * f.ll + (3 * f.K) * Math.log(n); }   // 小さいほどよい。群れをふやす手間（まん中 2 + 割合）の分を足す
function way07(b, u) { return [b * Math.sin(Math.PI * u), 2 * u - 1]; }   // ふくらみ b の道（横、たて −1〜1）
function wet07(b) { for (let i = 0; i <= 40; i++) { let p = way07(b, i / 40); if ((p[0] / POND07[0]) ** 2 + (p[1] / POND07[1]) ** 2 < 1) return true; } return false; }   // 池に入る？

function draw() {
  let dt = frameSec(); clock07 += dt; lap07 += dt / 5; if (clock07 > 0.45 * (fit07.log.length + 1) && fit07.log.length < 14) fit07 = em07(fit07, folk07); if (lap07 >= 1.15) { lap07 = 0; demo07++; guest07 = visitor07(demo07); if (autoOn && demo07 % 3 === 0) { split07 = !split07; if (split07) seed07++; begin07(); } }
  roomBg(); hudTitle('先生が何人も', '1 全部の平均　2 群れごと　← → 群れの数　↑↓ 好みのへだたり　N 別の先生たち　A 自動　R はじめから　S 画像を保存'); drawChips(['全部の平均', '群れごと'], split07 ? 1 : 0, 30, 84); let w = width - 60, h = height - 164, wl = w * 0.52; garden07(30, 122, wl, h); board07(30 + wl + 16, 122, w - wl - 16, h); say('先生は合成。群れは「道の好み」の集まりで、中の個人差もある', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function mainOf07(x) { let r = share07(fit07, x).r; return argMax(r); }
function garden07(x, y, w, h) {
  let c = drawingContext, cx = x + w / 2, cy = y + h * 0.51, sx = Math.min(w * 0.36, h * 0.44), sy = h * 0.4, P = (p) => [cx + p[0] * sx, cy - p[1] * sy], path = (b) => rangeN(33).map((i) => P(way07(b, i / 32))); clipBox(x, y, w, h, 10, () => { noStroke(); fill(186, 204, 148); rect(x, y, w, h); for (let i = 0; i < 90; i++) { fill(...(i % 2 ? [174, 194, 134] : [198, 214, 160])); ellipse(x + ((i * 137.5) % w), y + ((i * 83.7) % h), 26 + (i % 5) * 8, 14 + (i % 4) * 5); }
    fill(150, 140, 120); ellipse(cx, cy, 2 * POND07[0] * sx + 22, 2 * POND07[1] * sy + 22); fill(112, 172, 200); ellipse(cx, cy, 2 * POND07[0] * sx, 2 * POND07[1] * sy); noFill(); stroke(255, 255, 255, 90); strokeWeight(2); for (let i = 0; i < 3; i++) ellipse(cx + (i - 1) * 46, cy + ((i * 37) % 40) - 18, 44 + 8 * Math.sin(clock07 * 1.5 + i), 14); for (let i = 0; i < 3; i++) blob(cx + (i - 1) * 60 + 20, cy + (i % 2 ? 30 : -34), 26, 18, [120, 170, 96]); say('池', cx, cy + 6, [30, 70, 96], 18, CENTER);
    for (let q of folk07) { let col = split07 && fit07.r ? q.x && TINT07[mainOf07(q.x)] : ASH; for (let s of q.shows) { stroke(...col, 70); strokeWeight(2.5); polyline(path(s[0])); } } fit07.m.forEach((m, k) => { if (fit07.w[k] > 0.02) { stroke(...PAPER, 220); strokeWeight(11); polyline(path(m[0])); stroke(...(split07 ? TINT07[k] : BADC)); strokeWeight(6); polyline(path(m[0])); } });
    let k = mainOf07(guest07.shows[0]), b = fit07.m[k], u = clampv(lap07, 0, 1), p = way07(b[0], u), q = way07(b[0], Math.min(1, u + 0.02)), a = P(p), a2 = P(q), wetNow = (p[0] / POND07[0]) ** 2 + (p[1] / POND07[1]) ** 2 < 1; botTop(a[0], a[1], Math.atan2(a2[1] - a[1], a2[0] - a[0] + 1e-6), 44, wetNow ? 0.1 : 1); if (wetNow) { noFill(); stroke(255, 255, 255, 200); strokeWeight(3); ellipse(a[0], a[1], 62 + 8 * Math.sin(clock07 * 8), 40); } let s0 = P([0, -1]), g0 = P([0, 1]); noStroke(); fill(...MUST); starAt(g0[0], g0[1] - 4, 15); manTop(s0[0] + 44, s0[1] + 6, -Math.PI / 2, 40, NENDO[1]);
    let msg = wetNow ? '池の中……' : u < 0.25 ? 'この先生は「' + (guest07.shows[0][0] > 0 ? '右' : '左') + 'を通って」' : wet07(b[0]) ? 'だれの望みとも、ちがう道' : 'この先生の群れの道で'; bubble(msg, a[0], a[1] - 28, wetNow ? BADC : INK, wetNow ? [252, 222, 214] : PAPER, 15, a[0] > cx + sx * 0.4 ? -0.6 : a[0] < cx - sx * 0.4 ? 0.6 : 0); });
}
function board07(x, y, w, h) {
  board(x, y, w, h, '26 人の先生の、お手本の平均'); let s = Math.min(w * 0.5, h * 0.44), g = { x: x + 50, y: y + 70, w: w * 0.55, h: s * 0.84, x0: -1.4, x1: 1.4, y0: -1, y1: 1 }; plotAxes(g, '左 ← 通る側 → 右', '速さ（速い ↑）', [], []); noStroke(); fill(112, 172, 200, 60); rect(gX(g, -0.56), g.y, gX(g, 0.56) - gX(g, -0.56), g.h); say('池', gX(g, 0), g.y + g.h - 10, CHB, 13, CENTER);
  let sd = Math.sqrt(fit07.v); clipBox(g.x, g.y, g.w, g.h, 3, () => fit07.m.forEach((m, k) => { let col = mixCol(TINT07[k], [255, 255, 255], 0.4); noFill(); stroke(...col); strokeWeight(2.5); if (fit07.w[k] > 0.02) for (let t of [1, 2]) ellipse(gX(g, m[0]), gY(g, m[1]), (2 * t * sd * g.w) / 2.8, (2 * t * sd * g.h) / 2); noStroke(); fill(...col); starAt(gX(g, m[0]), gY(g, m[1]), 9); })); for (let q of folk07) { let r = share07(fit07, q.x).r, c = [0, 1, 2].map((d) => sumOf(r.map((v, k) => v * mixCol(TINT07[k], [255, 255, 255], 0.35)[d]))); stroke(...BOARD); strokeWeight(1); fill(...(split07 ? c : CHALKD)); ellipse(gX(g, q.x[0]), gY(g, q.x[1]), 11, 11); }
  let X = g.x + g.w + 26, W = x + w - 22 - X; say('群れの数を変えると', X, y + 72, CHALK, 13); let lo = Math.min(...scores07), hi = Math.max(...scores07); scores07.forEach((v, i) => { let yy = y + 100 + i * 32, best = v === lo; say(i + 1 + (best ? ' ★' : ''), X, yy, best ? CHY : CHALKD, 14); hbar(X + 36, yy - 10, W - 36, 10, 0.08 + (0.92 * (v - lo)) / (hi - lo + 1e-9), best ? CHY : CHALKD, BOARDL); }); sayBox('棒が短いほど、手間のわりに、よく説明できる（BIC）', X, y + 236, W, CHALKD, 12);
  let y2 = g.y + g.h + 78, g2 = { x: g.x, y: y2, w: w * 0.36, h: Math.max(40, y + h - 46 - y2), x0: 1, x1: 14, y0: -60, y1: 30 }; plotAxes(g2, 'くり返し →', 'もっともらしさ', [1, 14], []); drawCurve(g2, fit07.log, CHG, 3, fit07.log.map((_, i) => i + 1)); let all = [meanOf(folk07.map((q) => q.x[0])), meanOf(folk07.map((q) => q.x[1]))], loss = [0, 1].map((k) => { let F = folk07.filter((q) => q.g === k); return [meanOf(F.map((q) => dist2of07(q.want, all))), meanOf(F.map((q) => dist2of07(q.want, fit07.m[mainOf07(q.x)])))]; }), X2 = g2.x + g2.w + 36, W2 = x + w - 24 - X2;
  say('望みとのずれ（2 乗の平均）', X2, y2 - 9, CHALK, 13); ['右の群れ', '左の群れ'].forEach((t, k) => { let yy = y2 + 20 + k * 46; say(t, X2, yy, CHALKD, 13); hbar(X2 + 66, yy - 11, W2 - 110, 9, loss[k][0] / 1.6, CHR, BOARDL); say(fmtN(loss[k][0]), X2 + W2, yy - 1, CHR, 13, RIGHT); hbar(X2 + 66, yy + 6, W2 - 110, 9, loss[k][1] / 1.6, CHG, BOARDL); say(fmtN(loss[k][1]), X2 + W2, yy + 16, CHG, 13, RIGHT); }); say('赤 = 全部の平均　緑 = いまの学び方', X2, y2 + 122, CHALKD, 12);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { split07 = c === 1; autoOn = false; begin07(); } return false; }
function keyPressed() {
  if (commonKey('many-teachers', restart07)) return false; if (key === '1' || key === '2') split07 = key === '2'; else if (key === RIGHT_ARROW) { kinds07 = Math.min(4, kinds07 + 1); split07 = true; } else if (key === LEFT_ARROW) { kinds07 = Math.max(1, kinds07 - 1); split07 = true; } else if (key === UP_ARROW) gap07 = Math.min(1.15, gap07 + 0.1); else if (key === DOWN_ARROW) gap07 = Math.max(0, gap07 - 0.1 < 0.05 ? 0 : gap07 - 0.1); else if (key === 'n' || key === 'N') seed07++; else return false; autoOn = false; begin07(); return false;
}

// やってみよう
// 1. 1（平均）のロボットは、どこを通る？ その道を望んだ先生は、何人いる？
// 2. ↓ でへだたりを 0 に。群れの数は、いくつがよいと出る？
// 3. → で群れを 4 つに。分けすぎると、何が困る？
// 4. 少ない側の先生の望みは、「多数決」だとどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let F = [1, 2, 3, 4, 5].map((s) => makeFolk07(s, PEOPLE07, 0.85)), S = F.map((f) => solve07(f, 2)); check('くり返すたび、もっともらしさは下がらない（群れ 2〜4）', F.every((f) => [2, 3, 4].every((K) => solve07(f, K).log.every((v, i, a) => i === 0 || v >= a[i - 1] - 1e-9)))); check('「どの群れらしいか」の合計は、いつも 1', S.every((s) => s.r.every((r) => near(sumOf(r), 1, 1e-9)) && near(sumOf(s.w), 1, 1e-9)));
  let pairUp = (s) => (s.m[0][0] > s.m[1][0] ? [0, 1] : [1, 0]); check('植えた 2 つの群れのまん中がもどる（番号の入れかえは自由）', S.every((s) => { let [a, b] = pairUp(s); return near(s.m[a][0], 0.85, 0.2) && near(s.m[b][0], -0.85, 0.2) && near(s.m[a][1], 0.3, 0.2); })); check('先生の分け方も、植えた群れと合う', F.every((f, j) => { let o = pairUp(S[j]); return f.every((q, i) => argMax(S[j].r[i]) === o[q.g]); }));
  let bad = F.every((f, j) => { let m = [meanOf(f.map((q) => q.x[0])), meanOf(f.map((q) => q.x[1]))], o = pairUp(S[j]); return [0, 1].every((g) => { let L = f.filter((q) => q.g === g); return meanOf(L.map((q) => dist2of07(q.want, m))) > 3 * meanOf(L.map((q) => dist2of07(q.want, S[j].m[o[g]]))); }); }); check('全部の平均は、どちらの群れにとっても悪い（ずれの 2 乗が 3 倍より大きい）', bad); check('平均の道は池に入り、群れごとの道はどちらも入らない', F.every((f, j) => wet07(meanOf(f.map((q) => q.x[0]))) && S[j].m.every((m) => !wet07(m[0]))));
  let b1 = [1, 2, 3, 4, 5].filter((s) => { let f = makeFolk07(s, PEOPLE07, 0.85); return bic07(solve07(f, 2), 26) < bic07(solve07(f, 1), 26); }).length, b0 = [1, 2, 3, 4, 5].filter((s) => { let f = makeFolk07(s, PEOPLE07, 0); return bic07(solve07(f, 1), 26) < bic07(solve07(f, 2), 26); }).length; check('2 つの群れなら 2 を、へだたりを 0 にすると 1 をえらぶ（5 組のうち 4 組以上）', b1 === 5 && b0 >= 4); let g = solve07(F[0].slice().reverse(), 2); check('先生の順番を変えても、同じもっともらしさ', near(g.ll, S[0].ll, 1e-4)); reportSelfTest();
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
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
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
