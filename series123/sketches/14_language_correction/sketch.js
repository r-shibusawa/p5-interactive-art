// ============================================
// 14 「もう少し左、ゆっくり」 ─ ことばの手直しを、動きの数字の変化になおす。「左」「右」「ゆっくり」「速く」は向き、「もう少し」「もっと」「ずっと」は大きさ。知らないことばは、何も変えない。
// でも、「もう少し」が何 cm かは、人によってちがう。いつも同じ幅で動くロボットは、大またの人にはおそすぎ、小またの人には行きすぎる。
// 青いロボットは、次に言われたことばから「この人のもう少しは、どれくらい？」も推し量る。横の動きで分かった大きさは、速さの手直しにも役立つ。ことばの選び方は、この教材で決めた模型。
// 1〜4 左・右・ゆっくり・速く　Z X 大きさのことば　← → 先生の「もう少し」　N 別の先生　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const DEGREE14 = { もう少し: 1, もっと: 2, ずっと: 4 }, TURN14 = { 左: [0, 1], 右: [0, -1], ゆっくり: [1, -1], 速く: [1, 1] };   // ことばの表：[どの数字か、向き]。数字 0 = 道のふくらみ、1 = 速さ
const SAY14 = [-4, -2, -1, 0, 1, 2, 4], NAME14 = [['右', '左'], ['ゆっくり', '速く']], FIXED14 = 0.12, FUZZ14 = 0.6;   // ★ いつも同じロボットの「もう少し」、ことばの選び方のゆらぎ
const NG14 = 14, NT14 = 61, GS14 = Array.from({ length: NG14 }, (_, i) => 0.04 * Math.pow(9, i / (NG14 - 1))), TS14 = Array.from({ length: NT14 }, (_, i) => -1 + i / 30);
let size14 = 0.24, seed14 = 1, want14 = [0, 0], bots14 = [], lap14 = 0, clock14 = 0, race14 = null, own14 = false, word14 = 0, said14 = '', turn14 = 0, wait14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { size14 = 0.24; seed14 = 1; turn14 = 0; own14 = false; word14 = 0; race14 = newRace14(); begin14(); }
function begin14() { seedRng(seed14 * 83 + 1); want14 = wish14(); bots14 = [newBot14(true), newBot14(false)]; lap14 = 0; clock14 = 0; said14 = ''; wait14 = 0; }
function wish14() { let a = rnd() < 0.5 ? 1 : -1, b = rnd() < 0.5 ? 1 : -1; return [a * (0.35 + 0.5 * rnd()), b * (0.3 + 0.5 * rnd())]; }
function newBot14(smart) { return { smart, x: [0, 0], W: [0, 1].map(() => GS14.map(() => new Array(NT14).fill(1))), log: [[0, 0]], heard: [] }; }

// ---- ことば → 数字の変化
function parse14(s) {                    // 「もう少し左、もっとゆっくり」→ [ふくらみの変化, 速さの変化]（単位は「もう少し」）
  let out = [0, 0]; for (let part of s.split('、')) { let k = 1; for (let d in DEGREE14) if (part.includes(d)) k = DEGREE14[d]; for (let t in TURN14) if (part.includes(t)) out[TURN14[t][0]] += k * TURN14[t][1]; } return out;
}
function phrase14(a) { let L = []; a.forEach((v, d) => { if (v) L.push(['', 'もう少し', 'もっと', '', 'ずっと'][Math.abs(v)] + NAME14[d][v > 0 ? 1 : 0]); }); return L.length ? L.join('、') : 'いいね'; }
// ---- 先生（合成）：のこりのずれ gap を、自分の「もう少し」size で数えて、近いことばを選ぶ
function wordP14(gap, size) { let e = SAY14.map((a) => Math.exp(-((gap / size - a) * (gap / size - a)) / (2 * FUZZ14 * FUZZ14))), s = sumOf(e); return s > 1e-200 ? e.map((v) => v / s) : SAY14.map((a) => (a === (gap > 0 ? 4 : -4) ? 1 : 0)); }
function speak14(x, want, size) { return [0, 1].map((d) => { let p = wordP14(want[d] - x[d], size), u = rnd(), k = 0; while (k < 6 && u > p[k]) { u -= p[k]; k++; } return SAY14[k]; }); }
let memo14 = null;                       // ことばの確率の表（計算しておく）：[大きさ][ずれの番号][ことば]
function memoP14(gi, gap) { if (!memo14) memo14 = GS14.map((g) => rangeN(401).map((i) => wordP14((i - 200) / 100, g))); return memo14[gi][Math.round(clampv(gap, -2, 2) * 100) + 200]; }
// ---- ロボット：「もう少し」の大きさと、望みの場所を、いっしょに推し量る
function hear14(q, a) {
  if (!q.smart) { q.x = q.x.map((v, d) => clampv(v + (a[d] || 0) * FIXED14, -1, 1)); } else { for (let d of [0, 1]) { if (a[d] === null) continue; let k = SAY14.indexOf(clampv(a[d], -4, 4)), top = 0; if (k < 0) k = SAY14.indexOf(a[d] > 0 ? 2 : -2); for (let g = 0; g < NG14; g++) for (let t = 0; t < NT14; t++) { q.W[d][g][t] *= memoP14(g, TS14[t] - q.x[d])[k] + 1e-6; top = Math.max(top, q.W[d][g][t]); } for (let g = 0; g < NG14; g++) for (let t = 0; t < NT14; t++) q.W[d][g][t] /= top; } let b = belief14(q); q.x = b.x; } q.log.push(q.x.slice()); q.heard.push(a);
}
function belief14(q) { let S = [0, 1].map((d) => q.W[d].map(sumOf)), g = GS14.map((_, i) => S[0][i] * S[1][i]), z = sumOf(g); g = g.map((v) => v / z); return { g, size: Math.exp(sumOf(g.map((v, i) => v * Math.log(GS14[i])))), x: [0, 1].map((d) => clampv(sumOf(g.map((v, i) => (v * sumOf(q.W[d][i].map((w, t) => w * TS14[t]))) / S[d][i])), -1, 1)) }; }
function miss14(x, want) { return Math.hypot(x[0] - want[0], x[1] - want[1]); }
function newRace14() { return { n: 0, sum: [0, 1].map(() => new Array(9).fill(0)) }; }
function run14(R, size) { for (let m of [0, 1]) { rngPush(R.n * 17 + 300); let w = wish14(), q = newBot14(m === 0); R.sum[m][0] += miss14(q.x, w); for (let k = 1; k <= 8; k++) { hear14(q, speak14(q.x, w, size)); R.sum[m][k] += miss14(q.x, w); } rngPop(); } R.n++; }

function lapSec14(v) { return 2.7 * Math.pow(2, -0.9 * v); }
function draw() {
  let dt = frameSec(); clock14 += dt; if (race14.n < 40) run14(race14, size14); let T = Math.max(...bots14.map((q) => lapSec14(q.x[1]))) + 0.35; if (clock14 > T && !own14) { if (!said14) { bots14.forEach((q, i) => (q.next = speak14(q.x, want14, size14))); said14 = phrase14(bots14[0].next); wait14 = 0; } wait14 += dt; if (wait14 > 1.5) { bots14.forEach((q) => hear14(q, q.next)); said14 = ''; clock14 = 0; lap14++; if (lap14 >= 7) { if (autoOn) { turn14++; size14 = [0.24, 0.05, 0.14][turn14 % 3]; race14 = newRace14(); seed14++; } begin14(); } } } else if (own14 && clock14 > T + 0.6) clock14 = 0;
  roomBg(); hudTitle('「もう少し左、ゆっくり」', '1〜4 左・右・ゆっくり・速く　Z X 大きさのことば　← → 先生の「もう少し」　N 別の先生　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h = height - 124, hs = h * 0.56; garden14(30, 84, w, hs); board(30, 84 + hs + 12, w, h - hs - 12); board14(30, 84 + hs + 12, w, h - hs - 12); say(own14 ? '1〜4 で、ことばを言う（いまの大きさ：' + ['もう少し', 'もっと', 'ずっと'][word14] + '）。あなたの記録は保存しない' : '先生は合成。ことばの選び方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function garden14(x, y, w, h) {
  let X = (u) => x + 90 + u * (w - 230), Y = (b, u) => y + h * 0.5 - b * h * 0.36 * Math.sin(Math.PI * u), line14 = (b) => rangeN(41).map((i) => [X(i / 40), Y(b, i / 40)]); clipBox(x, y, w, h, 10, () => { noStroke(); fill(188, 206, 150); rect(x, y, w, h); fill(226, 210, 176); rect(x, y + h * 0.1, w, h * 0.8); for (let i = 0; i < 60; i++) { fill(...(i % 2 ? [216, 198, 162] : [234, 220, 190])); ellipse(x + ((i * 173.3) % w), y + h * 0.14 + ((i * 61.7) % (h * 0.72)), 16, 8); } for (let s of [0, 1]) for (let i = 0; i < w / 34; i++) { let px = x + 16 + i * 34, py = y + (s ? h * 0.955 : h * 0.045); blob(px, py, 30, 24, MOSS); blob(px + 7 * Math.sin(i * 2), py - 3, 13, 13, [[232, 130, 140], [250, 214, 120], [240, 236, 224]][i % 3]); }
    say('左', x + 40, y + h * 0.24, DIMC, 15); say('右', x + 40, y + h * 0.82, DIMC, 15); if (!own14) { let P = line14(want14[0]); stroke(...MUSTD, 210); strokeWeight(3); drawingContext.setLineDash([4, 9]); polyline(P); drawingContext.setLineDash([]); say('先生の望む道', X(0.5), Y(want14[0], 0.5) + (want14[0] > 0 ? -12 : 24), MUSTD, 14, CENTER); }
    bots14.slice().reverse().forEach((q) => { let col = q.smart ? COB : ASH, T = lapSec14(q.x[1]), u = clampv(clock14 / T, 0, 1); q.log.slice(-5, -1).forEach((o, k) => { stroke(...col, 26 + k * 16); strokeWeight(3); polyline(line14(o[0])); }); stroke(...col, 170); strokeWeight(4); polyline(line14(q.x[0])); for (let t = 0; t < T; t += 0.2) { noStroke(); fill(...col); ellipse(X(t / T), Y(q.x[0], t / T), 8, 8); } let a = [X(u), Y(q.x[0], u)], b = [X(Math.min(1, u + 0.01)), Y(q.x[0], Math.min(1, u + 0.01))]; if (q.smart || !own14) botTop(a[0], a[1], u >= 1 ? 0 : Math.atan2(b[1] - a[1], b[0] - a[0]), q.smart ? 50 : 38, q.smart ? 1 : 0.2); if (!q.smart && !own14) { drawingContext.save(); drawingContext.globalAlpha = 0.5; blob(a[0], a[1], 38, 38, ASH); drawingContext.restore(); } });
    manTop(x + w - 62, y + h * 0.5, Math.PI, 60, NENDO[0]); if (said14) bubble(said14, x + w - 70, y + h * 0.5 - 38, INK, PAPER, 19, -0.85); say('点は 0.2 秒ごと（間が広いほど速い）', x + 20, y + h * 0.88, DIMC, 13); say(lap14 + 1 + ' 周目', x + w - 24, y + h * 0.88, INK, 15, RIGHT); });
}
function board14(x, y, w, h) {
  let gh = h - 100, g = { x: x + 54, y: y + 44, w: w * 0.26, h: gh, x0: 0, x1: 8, y0: 0, y1: 0.9 }, n = Math.max(1, race14.n); plotAxes(g, '直した回数 →', '望みとのずれ（先生 ' + race14.n + ' 人の平均）', [0, 2, 4, 6, 8], [0, 0.3, 0.6, 0.9]); drawCurve(g, race14.sum[1].map((v) => v / n), CHALKD, 3); drawCurve(g, race14.sum[0].map((v) => v / n), CHB, 4); legend(g.x + g.w * 0.3, g.y + 14, [[CHB, '「もう少し」も学ぶ'], [CHALKD, 'いつも同じ幅']]);
  let b = belief14(bots14[0]), x2 = g.x + g.w + 70, g2 = { x: x2, y: g.y, w: w * 0.24, h: gh, x0: Math.log(0.036), x1: Math.log(0.4), y0: 0, y1: 1 }, top = Math.max(...b.g); noStroke(); plotAxes(g2, '「もう少し」の大きさ →', 'この先生の「もう少し」は？', [], []); let bw = g2.w / 15; b.g.forEach((v, i) => { noStroke(); fill(...CHB); let H = (v / top) * gh * 0.86; rect(gX(g2, Math.log(GS14[i])) - bw * 0.42, g2.y + gh - H, bw * 0.84, H, 2); }); for (let v of [0.05, 0.1, 0.2, 0.35]) say(v, gX(g2, Math.log(v)), g2.y + gh + 17, CHALKD, 12, CENTER); dashLine(gX(g2, Math.log(FIXED14)), g2.y, gX(g2, Math.log(FIXED14)), g2.y + gh, CHALKD, 2); if (!own14) { noStroke(); fill(...CHY); starAt(gX(g2, Math.log(size14)), g2.y + 14, 10); }
  let X = x2 + g2.w + 46, W = x + w - 26 - X, q = bots14[0]; say('ことばの表', X, y + 36, CHALK, 15); say('もう少し ×1　もっと ×2　ずっと ×4', X, y + 60, CHALKD, 13); say('左 ＋　右 −　／　速く ＋　ゆっくり −', X, y + 80, CHALKD, 13); say('青いロボットが聞いたことば', X, y + 110, CHALK, 14); q.heard.slice(-4).forEach((a, i) => say(phrase14(a), X, y + 133 + i * 21, i === Math.min(3, q.heard.length - 1) ? CHY : CHALKD, 14)); say('ふくらみ ' + fmtN(q.x[0]) + '　速さ ' + fmtN(q.x[1]) + (own14 ? '' : '　望み ' + fmtN(want14[0]) + '、' + fmtN(want14[1])), X, y + 230, CHB, 14); if (h > 262 && !own14) say('先生の「もう少し」 ' + fmtN(size14) + '（← →）　見積もり ' + fmtN(b.size), X, y + 252, CHALK, 14);
}
function keyPressed() {
  if (commonKey('language-correction', restart14)) { if (autoOn && own14) restart14(); return false; } if (key >= '1' && key <= '4') { let a = [null, null], t = TURN14[['左', '右', 'ゆっくり', '速く'][+key - 1]]; if (!own14) { own14 = true; begin14(); } a[t[0]] = t[1] * [1, 2, 4][word14]; bots14.forEach((q) => hear14(q, a)); clock14 = 0; } else if (key === 'x' || key === 'X') word14 = Math.min(2, word14 + 1); else if (key === 'z' || key === 'Z') word14 = Math.max(0, word14 - 1); else if (key === RIGHT_ARROW || key === LEFT_ARROW) { size14 = clampv(size14 * (key === RIGHT_ARROW ? 1.25 : 0.8), 0.04, 0.36); own14 = false; race14 = newRace14(); begin14(); } else if (key === 'n' || key === 'N') { seed14++; own14 = false; begin14(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. ← で先生の「もう少し」を小さく。灰色のロボットは、どうなる？
// 2. 1〜4 で自分のことばを言ってみよう。「もう少し」は、思ったとおりの大きさだった？
// 3. TURN14 に「高く」「低く」を足すには、何を決めればいい？
// 4. となりの人と、「もう少し」「かなり」を同じ長さの線でかいて、くらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let eq = (a, b) => a.every((v, i) => near(v, b[i], 1e-12)); check('ことばの表：「もう少し左、もっとゆっくり」→ [+1, −2]', eq(parse14('もう少し左、もっとゆっくり'), [1, -2])); check('反対のことばは、打ち消しあう', eq(parse14('もっと左、もっと右'), [0, 0]) && eq(parse14('もう少し速く、もう少しゆっくり'), [0, 0])); check('知らないことばは、何も変えない', eq(parse14('もう少しふわっと、きらきら'), [0, 0]) && (() => { let q = newBot14(false); hear14(q, parse14('ずっとふわふわ')); return eq(q.x, [0, 0]); })());
  check('ことばの確率の合計は 1。ずれが 0 なら「いいね」がいちばん', [0.05, 0.12, 0.3].every((g) => [-1.5, -0.2, 0, 0.4].every((d) => near(sumOf(wordP14(d, g)), 1, 1e-9)) && argMax(wordP14(0, g)) === 3)); let sizes = [0.06, 0.12, 0.25], est = sizes.map((g) => { let s = 0; for (let k = 0; k < 20; k++) { seedRng(k * 9 + 4); let w = wish14(), q = newBot14(true); for (let i = 0; i < 6; i++) hear14(q, speak14(q.x, w, g)); s += Math.log(belief14(q).size); } return Math.exp(s / 20); }); check('植えた「もう少し」の大きさが、6 回の手直しでおよそもどる（1.6 倍以内、大小の順も同じ）', est.every((v, i) => v / sizes[i] < 1.6 && v / sizes[i] > 1 / 1.6) && est[0] < est[1] && est[1] < est[2]);
  let race = (g) => { let R = newRace14(); while (R.n < 30) run14(R, g); return R.sum.map((a) => a.map((v) => v / 30)); }, big = race(0.3), small = race(0.05), same = race(FIXED14); check('大また・小またの先生では、大きさも学ぶほうが、4 回の手直しのあと近い', big[0][4] < big[1][4] * 0.75 && small[0][4] < small[1][4] * 0.9); check('先生の「もう少し」が、ロボットの決めた幅とちょうど同じなら、差は小さい（0.06 より下）', Math.abs(same[0][6] - same[1][6]) < 0.06); let b = belief14(newBot14(true)); check('何も聞いていないとき、望みの見積もりはまん中', near(b.x[0], 0, 1e-9) && near(sumOf(b.g), 1, 1e-9)); reportSelfTest();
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
