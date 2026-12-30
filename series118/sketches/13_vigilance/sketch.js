// ============================================
// 13 見守りはむずかしい ─ しくみが札を刷り、人は「まちがいがないか見ているだけ」。まちがいがまれなほど、見つけたときの手ごたえも減り、いざというときに見のがす。
// この教材で決めた模型：注意 A は、まちがいを見つけるたびに少し上がり、何もないとゆっくり下がる。見つける確率 = 0.35 + 0.62·A ÷ (A + 0.06)。1 枚ごとに A ← A + 0.02·(見つけた − A)。
// 手だて：わざと「確認用の札」をまぜる（見つけたかどうかで、見のがしの割合も見積もれる）。2 人で別々に見る。ただし、2 人が同じ理由で見のがすなら、かけ算のようには減らない。
// ← → 確認用の札の割合　↑↓ ほんとうのまちがいの割合　1・2 見る人の数　Z X 見のがす理由の重なり　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const LO13 = 0.35, HI13 = 0.97, HALF13 = 0.06, RATE13 = 0.02;      // ★ 注意が 0 と満タンのときの見つける確率、半分になる A、変わる速さ
const MIX13 = [0, 0.02, 0.04, 0.06, 0.08, 0.12, 0.16, 0.2], ERR13 = [0.003, 0.005, 0.01, 0.02, 0.04, 0.08];
let im13 = 3, ie13 = 2, pair13 = 1, share13 = 0.3, clock13 = 0, belt13 = [], roll13 = 0, live13 = null, sum13 = null, hist13 = [], curve13 = null, mark13 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { im13 = 3; ie13 = 2; pair13 = 1; share13 = 0.3; clock13 = 0; fresh13(); }
function fresh13() { seedRng(1300 + im13 * 11 + ie13 * 101 + pair13); live13 = new13(); sum13 = new13(); for (let i = 0; i < 4000; i++) step13(sum13, ERR13[ie13], MIX13[im13], share13, pair13); belt13 = []; roll13 = 0; hist13 = []; mark13 = []; for (let i = 0; i < 160; i++) next13(); curve13 = MIX13.map((s) => { let m = 1 - steady13(ERR13[ie13], s); return [m, both13(m, m, share13)]; }); }

function next13() {                      // ベルトに 1 枚足す。まん中（見る人の前）に来た札を、記録に残す
  belt13.push(step13(live13, ERR13[ie13], MIX13[im13], share13, pair13)); if (belt13.length > 16) belt13.shift(); let now = belt13[belt13.length - 9]; if (now) { hist13.push(now.d.slice(0, pair13)); mark13.push(now.kind ? (now.found ? 1 : 2) + (now.kind === 2 ? 2 : 0) : 0); if (hist13.length > 160) { hist13.shift(); mark13.shift(); } }
}
// ---- 模型
function new13() { return { A: [0.12, 0.12], n: 0, err: 0, miss: 0, test: 0, testMiss: 0 }; }
function sees13(A) { return LO13 + ((HI13 - LO13) * A) / (A + HALF13); }
function step13(w, r, s, rho, people) {  // 札 1 枚。kind 0 正しい、1 まちがい、2 確認用。2 人のくじは、確率 rho で同じもの（同じ理由で見のがす）
  let u = rnd(), kind = u < r ? 1 : u < r + s ? 2 : 0, a = rnd(), b = rnd() < rho ? a : rnd(), hit = [a, b].map((v, k) => k < people && kind > 0 && v < sees13(w.A[k])), found = hit[0] || hit[1]; for (let k = 0; k < 2; k++) w.A[k] += RATE13 * ((hit[k] ? 1 : 0) - w.A[k]); w.n++; if (kind === 1) { w.err++; if (!found) w.miss++; } if (kind === 2) { w.test++; if (!found) w.testMiss++; } return { kind, hit, found, j: rnd(), d: [sees13(w.A[0]), sees13(w.A[1])] };
}
function steady13(r, s) { let A = 0.12; for (let i = 0; i < 400; i++) A += 0.2 * ((r + s) * sees13(A) - A); return sees13(A); }   // 長く続けたときの見つける確率の目安（A の平均がつりあう所）
function both13(m1, m2, rho) { return rho * Math.min(m1, m2) + (1 - rho) * m1 * m2; }   // 2 人とも見のがす確率

function draw() {
  let dt = frameSec(); if (autoOn) { clock13 += dt; let u = [[3, 2, 1], [0, 2, 1], [0, 4, 1], [5, 2, 2], [0, 1, 2]][Math.floor(clock13 / 10) % 5]; if (u[0] !== im13 || u[1] !== ie13 || u[2] !== pair13) { im13 = u[0]; ie13 = u[1]; pair13 = u[2]; fresh13(); } }
  let r = ERR13[ie13], s = MIX13[im13]; for (let i = 0; i < 60; i++) if (sum13.n < 400000) step13(sum13, r, s, share13, pair13); roll13 += dt * 2.6; while (roll13 >= 1) { roll13--; next13(); }
  printBg(); hudTitle('見守りはむずかしい', '← → 確認用の札の割合　↑↓ ほんとうのまちがいの割合　1・2 見る人の数　Z X 見のがす理由の重なり　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.62, h = height - 124; belt13draw(30, 84, lw, h * 0.6); time13(30, 84 + h * 0.6 + 14, lw, h * 0.4 - 14); side13(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function card13(x, y, s, q) {            // 刷った札。まちがいは、だいだいの版が大きくずれている。確認用は、そのとなりに小さな旗
  noStroke(); fill(80, 60, 40, 40); rect(x - s / 2 + 3, y - s / 2 + 4, s, s, 5); fill(255, 253, 247); stroke(...LINEC); strokeWeight(1); rect(x - s / 2, y - s / 2, s, s, 5); let o = q.kind ? s * 0.17 : 0; inkOver(() => { noStroke(); fill(122, 156, 216); for (let k = 0; k < 6; k++) { let a = (k * Math.PI) / 3 + q.j; ellipse(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2, s * 0.27, s * 0.27); } fill(247, 168, 98); ellipse(x + o, y - o, s * 0.34, s * 0.34); });
}
function belt13draw(x, y, w, h) {
  sheet(x, y, w, h); let by = y + h * 0.66, gap = (w + 80) / 11, eye = x + w * 0.5; clipBox(x, y, w, h, 8, () => { noStroke(); fill(...PALM); rect(x, by - 46, w, 92); fill(...mixCol(PALM, INKM, 0.45)); for (let i = 0; i < 40; i++) rect(x + ((i * 34 + roll13 * gap) % (w + 34)) - 34, by + 46, 20, 8, 3); rect(x, by + 46, w, 3); let glow = belt13[belt13.length - 9]; for (let k = 0; k < pair13; k++) { let d = glow ? glow.d[k] : 0.5, px = eye + (pair13 === 2 ? (k ? 70 : -70) : 0); fill(...INKO, 20 + 120 * d); triangle(px, y + h * 0.3, eye - 58, by + 46, eye + 58, by + 46); }
    belt13.forEach((q, i) => { let at = belt13.length - 1 - i + roll13, X = x - 40 + at * gap, past = X > eye + 4; card13(X, by, 74, q); if (past && q.kind) { noFill(); stroke(...(q.found ? INKB : BADC)); strokeWeight(3.5); rect(X - 41, by - 41, 82, 82, 8); say(q.found ? '見つけた' : '見のがし', X, by - 52, q.found ? INKB : BADC, 14, CENTER); if (q.kind === 2) say('（確認用）', X, by + 72, DIMC, 13, CENTER); } }); });
  for (let k = 0; k < pair13; k++) { let px = eye + (pair13 === 2 ? (k ? 70 : -70) : 0), d = belt13[belt13.length - 9] ? belt13[belt13.length - 9].d[k] : 0.5; personMark(px, y + h * 0.34, 84); say('いま見つける確率 ' + fmtN(d * 100, 0) + ' %', pair13 === 2 ? px + (k ? 40 : -40) : px + 40, y + h * 0.13, TXO, 14, pair13 === 2 && !k ? RIGHT : LEFT); } machineMark(x + 58, by - 50, 72); say('刷るしくみ', x + 58, by - 130, INKB, 13, CENTER); say('ふつうの札が何枚もつづく中に、まちがいは ' + fmtN(ERR13[ie13] * 100, 1) + ' %、確認用は ' + fmtN(MIX13[im13] * 100, 0) + ' %', x + 16, y + h - 14, INK, 14);
}
function time13(x, y, w, h) {
  sheet(x, y, w, h, '見つける確率のうつりかわり（最近の 160 枚）'); let g = { x: x + 52, y: y + 40, w: w - 74, h: h - 84, x0: 0, x1: 160, y0: 0.3, y1: 1 }; plotAxes(g, '札の枚数', '', [], [0.4, 0.6, 0.8, 1]); for (let k = 0; k < pair13; k++) drawCurve(g, hist13.map((v) => (v[k] === undefined ? NaN : v[k])), [INKO, INKM][k], 2.5); mark13.forEach((m, i) => { if (!m) return; let X = gX(g, i); noStroke(); fill(...(m % 2 ? INKB : BADC), m > 2 ? 110 : 255); if (m % 2) ellipse(X, g.y + 10, 9, 9); else { triangle(X - 6, g.y + 5, X + 6, g.y + 5, X, g.y + 16); } }); say('● 見つけた　▼ 見のがし（うすい色 = 確認用）', g.x, g.y + g.h + 26, DIMC, 13);
}
function side13(x, y, w, h) {
  sheet(x, y, w, h, 'まちがいを見のがす割合'); let g = { x: x + 48, y: y + 46, w: w - 68, h: h * 0.3, x0: 0, x1: 0.2, y0: 0, y1: 0.7 }, r = ERR13[ie13], s = MIX13[im13]; plotAxes(g, '確認用の札の割合', '', [0, 0.05, 0.1, 0.15, 0.2], [0, 0.2, 0.4, 0.6]); drawCurve(g, curve13.map((v) => v[0]), INKO, 3, MIX13); drawCurve(g, curve13.map((v) => v[1]), INKB, 3, MIX13); drawingContext.setLineDash([5, 5]); drawCurve(g, curve13.map((v) => v[0] * v[0]), [150, 176, 218], 1.5, MIX13); drawingContext.setLineDash([]); let c = curve13[im13][pair13 - 1], m = sum13.miss / Math.max(1, sum13.err); noFill(); stroke(...INK); strokeWeight(2); ellipse(gX(g, s), gY(g, c), 16, 16);
  legend(x + 22, g.y + g.h + 50, [[INKO, '1 人で見る'], [INKB, '2 人で見る（理由の重なり ' + fmtN(share13, 1) + '）'], [[150, 176, 218], '2 人がまったく別々なら（かけ算）']]); let Y = g.y + g.h + 126; [['ほんとうのまちがい', fmtN(r * 100, 1) + ' %'], ['確認用の札', fmtN(s * 100, 0) + ' %'], ['刷った枚数（早回し）', fmtN(sum13.n / 1000, 0) + ' 千枚'], ['見のがした割合', fmtN(m * 100, 0) + ' %'], ['確認用だけから見積もると', sum13.test ? fmtN((100 * sum13.testMiss) / sum13.test, 0) + ' %' : 'わからない']].forEach(([a, b], i) => { say(a, x + 18, Y + i * 27, i > 2 ? INK : DIMC, 14); say(b, x + w - 18, Y + i * 27, i === 3 ? BADC : i === 4 ? INKB : INK, 16, RIGHT); });
  sayBox('しくみがよくなって、まちがいがまれになるほど、見つける人の仕事はむずかしくなる（自動化の皮肉）。見のがすのは、人のせいではなく、仕事の作り方のせい。', x + 18, Y + 148, w - 36, INK, 14); if (Y + 250 < y + h) sayBox('確認用の札をまぜることは、見る人に先に伝えておく。だましの試験にはしない。', x + 18, Y + 226, w - 36, DIMC, 13);
}
function keyPressed() {
  if (commonKey('vigilance', restart13)) return false;
  if (key === RIGHT_ARROW) im13 = Math.min(MIX13.length - 1, im13 + 1); else if (key === LEFT_ARROW) im13 = Math.max(0, im13 - 1); else if (key === UP_ARROW) ie13 = Math.min(ERR13.length - 1, ie13 + 1); else if (key === DOWN_ARROW) ie13 = Math.max(0, ie13 - 1); else if (key === '1' || key === '2') pair13 = +key; else if (key === 'x' || key === 'X') share13 = Math.min(1, Math.round(share13 * 10 + 1) / 10); else if (key === 'z' || key === 'Z') share13 = Math.max(0, Math.round(share13 * 10 - 1) / 10); else return false;
  autoOn = false; fresh13(); return false;
}

// やってみよう
// 1. ↓ でまちがいをまれにすると、見のがしの割合は？ 見のがした「枚数」はどうなる？
// 2. 確認用を 8 % まぜると、どれだけ変わる？ その分、見る枚数もふえることをどう考える？
// 3. 2 人にして、X で理由の重なりを 1 にすると？ 「二重の確認」がきかないのは、どんなとき？
// 4. 人は見守るだけ、ではない分け方を考えよう（12 の旗、05 の見分ける力）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(131); let sim = (r, s, rho, p, n) => { let w = new13(); for (let i = 0; i < 1000; i++) step13(w, r, s, rho, p); w.n = w.err = w.miss = w.test = w.testMiss = 0; for (let i = 0; i < n; i++) step13(w, r, s, rho, p); return w; }, far = 0;
  let a = sim(0.02, 0.08, 0, 1, 150000), b = sim(0.02, 0, 0, 1, 150000), ma = a.miss / a.err, mb = b.miss / b.err; check('確認用の札をまぜると、ほんとうのまちがいの見のがしが減る', ma < mb - 0.1); check('確認用だけから見積もった見のがしの割合が、ほんとうの割合と合う', near(a.testMiss / a.test, ma, 0.03)); for (let [r, s, m] of [[0.02, 0.08, ma], [0.02, 0, mb]]) if (Math.abs(1 - steady13(r, s) - m) > 0.07) far++; check('つりあいの式の目安が、15 万枚の試しと近い（差 0.07 まで）', far === 0);
  let v = ERR13.map((r) => steady13(r, 0)), z = MIX13.map((s) => steady13(0.01, s)); check('まちがいがまれなほど、見つける確率は低い。確認用を足すほど高い', v.every((q, i) => !i || q > v[i - 1]) && z.every((q, i) => !i || q > z[i - 1])); check('見つける確率は、いつも決めた下と上の間', [0, 0.01, 0.1, 1].every((A) => sees13(A) >= LO13 && sees13(A) < HI13));
  let pair = (rho, m1, m2) => { let n = 60000, k = 0; for (let i = 0; i < n; i++) { let p = rnd(), q = rnd() < rho ? p : rnd(); if (p >= 1 - m1 && q >= 1 - m2) k++; } return k / n; }; check('2 人が別々なら、2 人とも見のがす割合は、かけ算になる', near(pair(0, 0.4, 0.3), 0.12, 0.008) && near(both13(0.4, 0.3, 0), 0.12)); check('同じ理由が重なると、かけ算より大きくなり、式と合う', near(pair(0.5, 0.4, 0.3), both13(0.4, 0.3, 0.5), 0.01) && both13(0.4, 0.3, 0.5) > 0.15); check('理由がまったく同じなら、2 人めは役に立たない', near(both13(0.4, 0.4, 1), 0.4)); rngPop(); reportSelfTest();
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
