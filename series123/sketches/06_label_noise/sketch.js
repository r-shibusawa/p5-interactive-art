// ============================================
// 06 答えはゆれる ─ 「どちらの塔が高い？」と聞くと、差が小さいほど、人は迷う。ときどき、ボタンの押し間違いもある。何問も続くと、だんだん雑になる。
// 答えの確率 = 押し間違いの分 + ロジスティックの形。高さの差が分かっている問題をならべて、「はっきりさ β」と「押し間違いの割合 ε」を、いちばんよく説明できる数として見つける。
// 押し間違いを考えに入れないと、たった数回の「大差なのに逆の答え」のせいで、人をひどく迷っていると見積もってしまう。先生は合成で、形も数も、この教材で決めた模型。
// ← → はっきりさ β　↑↓ 押し間違い ε　Z X つかれ　N 別の先生　スペース 一時停止　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const FULL06 = 600;                      // ★ 1 人の先生に聞く数
const BETAS06 = Array.from({ length: 22 }, (_, i) => 0.8 * Math.pow(1.16, i)), EPSS06 = [0, 0.01, 0.02, 0.04, 0.06, 0.08, 0.1, 0.13, 0.16, 0.2, 0.25, 0.3], TIRES06 = [0, 0.3, 0.6, 0.9, 1.2, 1.6, 2];   // ためす数
const MODEL06 = ['迷いだけ', '＋押し間違い', '＋つかれ'], TONE06 = [[250, 172, 140], [172, 226, 160], [160, 198, 252]];
let beta06 = 8, slip06 = 0.1, tire06 = 0, seed06 = 1, data06 = [], shown06 = 0, fits06 = [], hold06 = false, clock06 = 0, rest06 = 0, turn06 = 0, table06 = null, due06 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { beta06 = 8; slip06 = 0.1; tire06 = 0; seed06 = 1; turn06 = 0; hold06 = false; begin06(); }
function begin06() { data06 = answers06(FULL06, beta06, slip06, tire06, seed06); shown06 = 0; clock06 = 0; rest06 = 0; due06 = 40; fits06 = []; }

// ---- 答えの模型。d = 高さの差（右 − 左）、when = 何問目か（0〜1）
function rightP06(d, beta, slip, tire, when) { return slip / 2 + (1 - slip) * sigm(beta * Math.exp(-tire * when) * d); }   // 「右が高い」と答える確率。押し間違いは、半分の割合でどちらかを押す
function answers06(n, beta, slip, tire, seed) { rngPush(seed * 613 + 5); let out = []; for (let i = 0; i < n; i++) { let d = 2 * rnd() - 1; out.push({ d, w: i / n, o: rnd() < rightP06(d, beta, slip, tire, i / n) ? 1 : 0 }); } rngPop(); return out; }
function logL06(data, beta, slip, tire) { let s = 0; for (let q of data) { let p = rightP06(q.d, beta, slip, tire, q.w); s += Math.log(q.o ? p : 1 - p); } return s; }   // もっともらしさ（対数）
function fit06(data, model) {            // 表の数を全部ためして、いちばんもっともらしい組を選ぶ
  let best = { ll: -Infinity }, L = tableOf06(data, model === 2 ? TIRES06.length : 1); for (let t = 0; t < L.length; t++) for (let b = 0; b < BETAS06.length; b++) { let a = L[t][b]; for (let e = 0; e < (model >= 1 ? EPSS06.length : 1); e++) { let s = logSum06(a, EPSS06[e]); if (s > best.ll) best = { ll: s, beta: BETAS06[b], slip: EPSS06[e], tire: TIRES06[t] }; } } return best;
}
function logSum06(a, z) { let s = 0, g = 1; for (let i = 0; i < a.length; i++) { g *= z / 2 + (1 - z) * a[i]; if ((i & 7) === 7) { s += Math.log(Math.max(1e-300, g)); g = 1; } } return s + Math.log(Math.max(1e-300, g)); }   // 8 個ずつかけてから log（速くするため）
function tableOf06(data, n) { return TIRES06.slice(0, n).map((t) => BETAS06.map((b) => Float64Array.from(data, (q) => sigm((q.o ? 1 : -1) * b * Math.exp(-t * q.w) * q.d)))); }
let job06 = null;
function* fitting06(data) {              // 重い計算を、何コマかに分ける
  let L = []; for (let t of TIRES06) { L.push(BETAS06.map((b) => Float64Array.from(data, (q) => sigm((q.o ? 1 : -1) * b * Math.exp(-t * q.w) * q.d)))); yield; } let out = [0, 1, 2].map(() => ({ ll: -Infinity }));
  for (let t = 0; t < TIRES06.length; t++) for (let b = 0; b < BETAS06.length; b++) { let a = L[t][b]; for (let e = 0; e < EPSS06.length; e++) { let s = logSum06(a, EPSS06[e]); for (let m = 0; m < 3; m++) if ((m > 0 || e === 0) && (m > 1 || t === 0) && s > out[m].ll) out[m] = { ll: s, beta: BETAS06[b], slip: EPSS06[e], tire: TIRES06[t] }; } if (b % 4 === 3) yield; } return out;
}

function tick06(dt) {
  clock06 += dt; if (shown06 < FULL06) shown06 = Math.min(FULL06, shown06 + dt * 45); else { rest06 += dt; if (rest06 > 6) { if (autoOn) { turn06++; [beta06, slip06, tire06] = [[8, 0.1, 0], [8, 0, 1.2], [3, 0.04, 0], [12, 0.16, 0]][turn06 % 4]; } seed06++; begin06(); } }
  if (!job06 && shown06 >= due06) { job06 = fitting06(data06.slice(0, Math.floor(shown06))); due06 = shown06 >= FULL06 ? Infinity : Math.min(FULL06, due06 + 80); } if (job06) { let r = job06.next(); if (r.done) { fits06 = r.value; job06 = null; } }
}
function draw() {
  if (!hold06) tick06(frameSec()); roomBg(); hudTitle('答えはゆれる', '← → はっきりさ β　↑↓ 押し間違い ε　Z X つかれ　N 別の先生　スペース 一時停止　A 自動　R はじめから　S 画像を保存'); let w = width - 60, h = height - 124, wl = w * 0.44; towers06(30, 84, wl, h); board06(30 + wl + 16, 84, w - wl - 16, h); say('先生は合成。迷い・押し間違い・つかれの形は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function towers06(x, y, w, h) {
  let i = Math.min(FULL06 - 1, Math.floor(shown06)), q = data06[Math.floor(i / 20) * 20], base = y + h * 0.66, u = Math.min(46, h * 0.075); sheet(x, y, w, h, 'どちらの塔が高い？'); deskTop(x + 20, base - 12, w - 40, h * 0.12);
  for (let s of [0, 1]) { let H = (4.6 + (s ? q.d : -q.d) * 1.7) * u, cx = x + w * (s ? 0.68 : 0.32), n = 6, top = 0; for (let j = 0; j < n; j++) { let hh = H / n, ww = u * (2.1 - j * 0.16), yy = base - (j + 0.5) * hh; blob(cx + Math.sin(j * 2.1 + q.w * 90 + s) * u * 0.12, yy, ww, hh * 1.04, NENDO[(j + s * 2 + Math.floor(q.w * 97)) % 6], 8); top = yy - hh / 2; } if (q.o === s) { noStroke(); fill(...MUST); starAt(cx, top - 22, 15); } say(s ? '右' : '左', cx, base + 22, INK, 16, CENTER); }
  let good = q.o === (q.d > 0 ? 1 : 0), by = y + h - 44, s = h * 0.2; clayMan(x + w * 0.5, by, s, NENDO[seed06 % 6], { r: q.o ? 1.3 : 0.3, l: q.o ? 0.3 : 1.3 }); bubble((q.o ? '右' : '左') + ' が高い', x + w * 0.5, by - s * 0.95, INK, PAPER, 15, q.o ? 0.6 : -0.6); say('高さの差 ' + fmtN(Math.abs(q.d)) + (good ? '' : Math.abs(q.d) > 0.5 ? '　大差なのに、逆の答え' : '　わずかな差で、逆の答え'), x + 18, y + h - 16, good ? DIMC : BADC, 14); say(Math.floor(shown06) + ' / ' + FULL06 + ' 問', x + w - 16, y + 25, DIMC, 13, RIGHT);
}
function board06(x, y, w, h) {
  board(x, y, w, h, '高さの差と、「右」と答えた割合'); let g = { x: x + 58, y: y + 66, w: w - 84, h: h * 0.4, x0: -1, x1: 1, y0: 0, y1: 1 }, seen = data06.slice(0, Math.floor(shown06)), xs = rangeN(81).map((i) => i / 40 - 1); plotAxes(g, '右 − 左 の高さの差', '「右」と答えた割合', [-1, -0.5, 0, 0.5, 1], [0, 0.5, 1]);
  for (let b = 0; b < 16; b++) { let L = seen.filter((q) => Math.min(15, Math.floor((q.d + 1) * 8)) === b); if (L.length > 1) { let r = 5 + Math.min(11, Math.sqrt(L.length) * 1.4); noStroke(); fill(...CHY, 210); ellipse(gX(g, -0.9375 + b / 8), gY(g, meanOf(L.map((q) => q.o))), r, r); } } fits06.forEach((f, m) => drawCurve(g, xs.map((d) => meanOf([0.1, 0.3, 0.5, 0.7, 0.9].map((t) => rightP06(d, f.beta, f.slip, f.tire, t * Math.max(0.05, shown06 / FULL06))))), TONE06[m], m === 0 ? 3 : 2.5, xs)); say('黄の点 = 16 に区切った、答えの割合', g.x + 10, g.y + 18, CHY, 12);
  let Y = g.y + g.h + 70, cx = [0.03, 0.36, 0.52, 0.68, 0.83].map((v) => x + 14 + v * (w - 20)); ['', 'β', 'ε', 'つかれ', 'もっともらしさ'].forEach((s, i) => say(s, cx[i], Y, CHALKD, 13)); say('植えた数', cx[0], Y + 26, CHY, 15); [fmtN(beta06, 1), fmtN(slip06), fmtN(tire06, 1)].forEach((s, i) => say(s, cx[i + 1], Y + 26, CHY, 15));
  MODEL06.forEach((s, m) => { let f = fits06[m], yy = Y + 54 + m * 26; stroke(...TONE06[m]); strokeWeight(4); line(cx[0], yy - 5, cx[0] + 16, yy - 5); say(s, cx[0] + 24, yy, TONE06[m], 14); if (f) { say(fmtN(f.beta, 1), cx[1], yy, CHALK, 15); say(m ? fmtN(f.slip) : '0 と決める', cx[2], yy, m ? CHALK : CHALKD, m ? 15 : 12); say(m === 2 ? fmtN(f.tire, 1) : '0 と決める', cx[3], yy, m === 2 ? CHALK : CHALKD, m === 2 ? 15 : 12); say(fmtN(f.ll - fits06[0].ll, 1), cx[4], yy, CHALK, 15); } });
  let bad = seen.filter((q) => Math.abs(q.d) > 0.6 && q.o !== (q.d > 0 ? 1 : 0)).length; if (h > 560) sayBox('大差（0.6 より大きい）なのに逆の答え：' + bad + ' 回。β は大きいほど、わずかな差でも迷わない。もっともらしさは「迷いだけ」との差で、2 くらいより小さい差は、気にしなくてよい（めやす）。', x + 22, Y + 150, w - 44, CHALKD, 13);
}
function keyPressed() {
  if (commonKey('label-noise', restart06)) return false; if (key === ' ') { hold06 = !hold06; return false; } if (key === RIGHT_ARROW) beta06 = Math.min(16, beta06 + 1); else if (key === LEFT_ARROW) beta06 = Math.max(1, beta06 - 1); else if (key === UP_ARROW) slip06 = Math.min(0.3, slip06 + 0.02); else if (key === DOWN_ARROW) slip06 = Math.max(0, slip06 - 0.02); else if (key === 'x' || key === 'X') tire06 = Math.min(2, tire06 + 0.3); else if (key === 'z' || key === 'Z') tire06 = Math.max(0, tire06 - 0.3); else if (key === 'n' || key === 'N') seed06++; else return false; autoOn = false; job06 = null; begin06(); return false;
}

// やってみよう
// 1. ↑ で押し間違いを 0.2 に。「迷いだけ」の β は、どれくらい小さく見積もる？
// 2. ↓ で 0 に。3 つの見積もりは、そろう？
// 3. X でつかれを足す。見分けられるまで、何問くらいいる？
// 4. 答えがゆれるのは「まちがい」？ 好みを聞くときは、何が正解？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let A = answers06(800, 8, 0.1, 0, 4), f = [0, 1, 2].map((m) => fit06(A, m)); check('右と左を入れかえると、確率は 1 から引いた数', [-0.8, -0.1, 0, 0.4].every((d) => near(rightP06(d, 5, 0.1, 0.4, 0.5) + rightP06(-d, 5, 0.1, 0.4, 0.5), 1, 1e-12))); check('どんな大差でも、答えの確率は ε/2 と 1 − ε/2 のあいだ', near(rightP06(60, 9, 0.1, 0, 0), 0.95, 1e-9) && near(rightP06(-60, 9, 0.1, 0, 0), 0.05, 1e-9));
  let T = [1, 2, 3, 4, 5].map((s) => fit06(answers06(800, 8, 0.1, 0, s), 1)); check('植えた β = 8 と ε = 0.1 が、800 問でおよそもどる（5 人の平均）', Math.abs(meanOf(T.map((q) => q.beta)) - 8) < 2 && Math.abs(meanOf(T.map((q) => q.slip)) - 0.1) < 0.035); check('押し間違いを考えないと、β をずっと小さく見積もる（0.65 倍より小さい）', [1, 2, 3].every((s) => fit06(answers06(800, 8, 0.1, 0, s), 0).beta < 8 * 0.65));
  let Z = fit06(answers06(800, 6, 0, 0, 2), 1); check('原因を消す（ε = 0）と、見積もりも 0.03 より小さい', Z.slip < 0.03); check('数を 1 つ足すたび、もっともらしさは下がらない', f[0].ll <= f[1].ll + 1e-9 && f[1].ll <= f[2].ll + 1e-9 && f[1].ll > f[0].ll + 5); let W = fit06(answers06(800, 10, 0, 1.6, 3), 2), V = fit06(answers06(800, 10, 0, 0, 3), 2); check('だんだん雑になる先生（つかれ 1.6）は見分けられ、そうでない先生は 0.3 以下', W.tire >= 0.9 && V.tire <= 0.3 + 1e-9);
  let B = answers06(300, 4, 0.05, 0, 9), H = B.map((q) => ({ d: q.d / 2, w: q.w, o: q.o })); check('差を半分に数えて β を 2 倍にしても、同じもっともらしさ：ものさしが分からなければ、β だけは決められない', near(logL06(B, 4, 0.05, 0), logL06(H, 8, 0.05, 0), 1e-9)); reportSelfTest();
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
