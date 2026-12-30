// ============================================
// 11 不確かさを見せる ─ 2 つの館の、明日の来館者の予想。1 つの数だけなら「B が多い」、でも予想には幅がある。同じ 2 つの分布を 5 通りで見せる。
// 5 は、ありうる結果を 1 つずつ、次々に見せる方法（1 秒に約 2 枚）。B が高い回を数えると、「B のほうが多い確率」が体でわかる。
// 下は 95 % 区間の意味：同じ実験を 100 回くり返すと、区間が本当の平均をふくむのは、およそ 95 回（1 回ごとの区間についての確率ではない）。
// 1〜5 見せ方　← → 平均の差　↑↓ ばらつき　Z 区間の作り方（t ／ 1.96）　N 100 回やり直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const WAY11 = ['1 つの数だけ', '誤差棒（95 %）', 'ぼかし', '20 個の玉', '次々に見せる'];
const MA11 = 100, NS11 = 8;              // 館 A の平均、1 回の実験ではかる日数
const T11 = 2.3646;                      // 自由度 7 の t 分布の、両側 5 % の点
let way11 = 0, gap11 = 14, sd11 = 12, tcrit11 = true, seed11 = 1, clock11 = 0, hop11 = { a: 100, b: 110, n: 0, win: 0, t: 0 }, runs11 = [], grown11 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; gap11 = 14; sd11 = 12; tcrit11 = true; seed11 = 1; clock11 = 0; fresh11(); again11(); }
function fresh11() { rngPush(77); hop11 = { a: 0, b: 0, n: 0, win: 0, t: 0, st: 0 }; hop11.st = rngState; rngPop(); hopStep11(); }
function hopStep11() { rngSaved.push(rngState); rngState = hop11.st; hop11.a = MA11 + sd11 * randn(); hop11.b = MA11 + gap11 + sd11 * randn(); hop11.st = rngState; rngPop(); hop11.n++; if (hop11.b > hop11.a) hop11.win++; }
function again11() { runs11 = runs95(400 + seed11, 100, tcrit11); grown11 = 0; }

function chance11(gap, sd) { return normCdf(gap / (sd * Math.SQRT2)); }   // 独立な 2 つの正規分布で、B が A より大きい確率
function balls11(m, sd) { return rangeN(20).map((i) => m + sd * normInv((i + 0.5) / 20)); }   // 分布を同じ確率の 20 個に分けた、まん中の値
function runs95(seed, n, useT) {         // n 回の実験：NS11 日ぶんの平均と区間（本当の平均は 0、ばらつき 1）
  rngPush(seed); let out = rangeN(n).map(() => { let x = rangeN(NS11).map(() => randn()), m = meanOf(x), s = Math.sqrt((varOf(x) * NS11) / (NS11 - 1)), h = ((useT ? T11 : 1.96) * s) / Math.sqrt(NS11); return { m, h, hit: Math.abs(m) <= h }; }); rngPop(); return out;
}

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock11 / 3.4); clock11 += dt; let r = Math.floor(clock11 / 3.4); way11 = [0, 1, 2, 3, 4, 4][r % 6]; if (q !== r && r % 6 === 0) { gap11 = [14, 5, 24][Math.floor(r / 6) % 3]; fresh11(); if (r % 12 === 0) { seed11++; again11(); } } } hop11.t += dt; if (hop11.t > 0.48) { hop11.t = 0; if (hop11.n < 5000) hopStep11(); } grown11 = Math.min(100, grown11 + dt * 40);
  yoruBg(); hudTitle('不確かさを見せる', '1〜5 見せ方　← → 平均の差　↑↓ ばらつき　Z 区間の作り方　N 100 回やり直す　A 自動　R はじめから　S 画像を保存'); drawChips(WAY11, way11, 30, 84);
  let y = 124, h = height * 0.46, bw = width * 0.44; sheet(30, y, bw, h, '明日の来館者（予想）'); look11(way11, 30 + 60, y + 46, bw - 90, h - 84, true);
  let sx = 30 + bw + 20, tw = (width - sx - 30 - 24) / 2, th = (h - 16) / 2; [0, 1, 2, 3, 4].filter((k) => k !== way11).forEach((k, i) => { let X = sx + (i % 2) * (tw + 24), Y = y + Math.floor(i / 2) * (th + 16); sheet(X, Y, tw, th); say((k + 1) + ' ' + WAY11[k], X + 12, Y + 20, DIMC, 13); look11(k, X + 40, Y + 30, tw - 60, th - 52, false); });
  // ---- 下左：B が多い確率
  let yy = y + h + 18, hh = height - yy - 40; sheet(30, yy, bw, hh, 'B のほうが多い確率は？'); let p = chance11(gap11, sd11), est = hop11.win / hop11.n, qa = balls11(MA11, sd11), qb = balls11(MA11 + gap11, sd11), pb = meanOf(qa.map((a) => meanOf(qb.map((b) => (b > a ? 1 : b === a ? 0.5 : 0)))));
  [['計算した答え', p, LEAF], ['20 個の玉を全部くらべる', pb, AIZOME], ['次々に：' + hop11.n + ' 枚で数えた', est, ENJI]].forEach(([s, v, c], k) => { let Y = yy + 56 + k * 34; say(s, 46, Y, INK, 14); hbar(230, Y - 11, bw - 290, 13, v, c); say(fmtN(100 * v, 0) + ' %', bw + 18, Y, INK, 15, RIGHT); });
  let over = gap11 < 2 * 1.96 * sd11; sayBox('平均の差 ' + fmtN(gap11, 0) + ' 人、ばらつき（標準偏差）' + fmtN(sd11, 0) + ' 人。' + (over ? '95 % の棒は重なっている。それでも B が多い確率は ' + fmtN(100 * p, 0) + ' %。重なり = 差がない、ではない。' : '95 % の棒は重なっていない。'), 46, yy + 170, bw - 32, DIMC, 14);
  // ---- 下右：区間を 100 回
  let cw = width - sx - 30, n = Math.floor(grown11), hit = runs11.slice(0, n).filter((r) => r.hit).length, my = yy + 40 + (hh - 92) / 2, sc = (hh - 92) / 2 / 2.4; sheet(sx, yy, cw, hh, '同じ実験を 100 回：95 % 区間 ' + n + ' 本'); clipBox(sx + 14, yy + 36, cw - 28, hh - 84, 4, () => { runs11.slice(0, n).forEach((r, i) => { let X = sx + 24 + ((cw - 48) * (i + 0.5)) / 100; stroke(...(r.hit ? AIZOME : ENJI)); strokeWeight(r.hit ? 2 : 4); line(X, my - (r.m - r.h) * sc, X, my - (r.m + r.h) * sc); noStroke(); fill(...(r.hit ? AIZOME : ENJI)); ellipse(X, my - r.m * sc, 4, 4); }); }); stroke(...INK); strokeWeight(1.5); line(sx + 16, my, sx + cw - 16, my);
  say('横線 = 本当の平均　赤 = 外れた区間 ' + (n - hit) + ' 本', sx + 16, yy + hh - 30, ENJI, 14); say('作り方：平均 ± ' + (tcrit11 ? '2.36（8 日ぶんの t）' : '1.96（日数が少ないと短すぎる。当たりは約 91 %）') + ' × 標準誤差', sx + 16, yy + hh - 10, DIMC, 13);
  say('棒が標準偏差か、標準誤差か、95 % 区間かで、長さはまるでちがう。いつも書いておこう。数はすべて合成', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function look11(k, x, y, w, h, big) {    // 1 つの見せ方
  let lo = 55, hi = 165, Y = (v) => y + h - ((clampv(v, lo, hi) - lo) / (hi - lo)) * h, c = drawingContext, sz = big ? 14 : 12; stroke(...LINEC); strokeWeight(1); for (let v = 60; v <= 160; v += big ? 20 : 50) { line(x, Y(v), x + w, Y(v)); say(v, x - 6, Y(v) + 4, DIMC, 12, RIGHT); stroke(...LINEC); }
  [['A', MA11, AIZOME], ['B', MA11 + gap11, ENJI]].forEach(([s, m, col], i) => {
    let X = x + w * (0.27 + 0.46 * i), W = w * 0.24; if (big || k === 4) say(s + ' 館', X, y + h + (big ? 24 : 17), INK, sz, CENTER);
    if (k === 0) { noStroke(); fill(...col); ellipse(X, Y(m), big ? 26 : 13, big ? 26 : 13); if (big) say(fmtN(m, 0) + ' 人', X, Y(m) - 24, INK, 22, CENTER); }
    if (k === 1) { stroke(...col); strokeWeight(big ? 4 : 2.5); line(X, Y(m - 1.96 * sd11), X, Y(m + 1.96 * sd11)); for (let q of [-1, 1]) line(X - W * 0.2, Y(m + q * 1.96 * sd11), X + W * 0.2, Y(m + q * 1.96 * sd11)); noStroke(); fill(...col); ellipse(X, Y(m), big ? 16 : 9, big ? 16 : 9); }
    if (k === 2) { let g = c.createLinearGradient(0, Y(m + 3 * sd11), 0, Y(m - 3 * sd11)); for (let q = 0; q <= 24; q++) { let z = -3 + q / 4; g.addColorStop(q / 24, css(col, 0.95 * Math.exp((-z * z) / 2))); } c.fillStyle = g; c.fillRect(X - W / 2, Y(m + 3 * sd11), W, Y(m - 3 * sd11) - Y(m + 3 * sd11)); }
    if (k === 3) { let r = Math.min(h / 26, w / 26), bins = {}; noStroke(); fill(...col); for (let v of balls11(m, sd11)) { let b = Math.round(((v - m) * h) / (hi - lo) / (2 * r)), q = (bins[b] = (bins[b] || 0) + 1); ellipse(X - W * 0.5 + (q - 0.5) * 2 * r, Y(m) - b * 2 * r, 1.85 * r, 1.85 * r); } }
    if (k === 4) { let v = i ? hop11.b : hop11.a; stroke(...col); strokeWeight(big ? 8 : 5); line(X - W / 2, Y(v), X + W / 2, Y(v)); if (big) say(fmtN(v, 0), X, Y(v) - 14, INK, 16, CENTER); }
  }); if (k === 4 && big) say(hop11.b > hop11.a ? 'この 1 枚では B が多い' : 'この 1 枚では A が多い', x + w / 2, y + 6, INK, 14, CENTER);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way11 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('uncertainty', restart11)) return false;
  if (key >= '1' && key <= '5') way11 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { gap11 = clampv(gap11 + (key === RIGHT_ARROW ? 2 : -2), 0, 34); fresh11(); } else if (key === UP_ARROW || key === DOWN_ARROW) { sd11 = clampv(sd11 + (key === UP_ARROW ? 2 : -2), 4, 20); fresh11(); } else if (key === 'z' || key === 'Z') { tcrit11 = !tcrit11; again11(); } else if (key === 'n' || key === 'N') { seed11++; again11(); return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 だけを見たときと、5 を 20 枚見たときで、「B が多い」への自信は変わる？
// 2. 平均の差を 0 にしよう。5 では、どちらが多い回が続く？
// 3. Z で 1.96 に変えて N を何度も。外れる本数は、平均して何本？
// 4. 天気予報の「降水確率 30 %」を、4 の玉で描くと？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('正規分布の計算：0 なら 0.5、1.96 なら 0.975。逆の計算でもどる', near(normCdf(0), 0.5, 1e-6) && near(normCdf(1.96), 0.975, 1e-4) && [0.01, 0.3, 0.9].every((p) => near(normCdf(normInv(p)), p, 1e-6)));
  let c = (t) => meanOf(runs95(5, 20000, t).map((r) => (r.hit ? 1 : 0))); check('t で作った 95 % 区間は、2 万回の 94〜96 % で本当の平均をふくむ', near(c(true), 0.95, 0.01)); check('8 日ぶんを 1.96 で作ると、当たりは約 91 % に下がる', near(c(false), 0.909, 0.012));
  rngPush(12); let ok = true; for (let [g, s] of [[0, 10], [14, 12], [24, 12]]) { let w = 0; for (let i = 0; i < 20000; i++) if (g + s * randn() > s * randn()) w++; if (!near(w / 20000, chance11(g, s), 0.015)) ok = false; } rngPop(); check('B が多い確率の式は、2 万枚を次々に見せて数えた割合と合う', ok);
  let b = balls11(100, 12), s = b.filter((v) => Math.abs(v - 100) <= 1.96 * 12).length; check('20 個の玉の平均は、もとの平均。95 % の幅の中に 19〜20 個', near(meanOf(b), 100, 1e-6) && s >= 19 && b.every((v, i) => !i || v > b[i - 1])); check('平均が同じなら、確率は 50 %', near(chance11(0, 12), 0.5, 1e-6)); check('差が 24・ばらつき 12 なら、95 % の棒は重なるのに、確率は 90 % より高い', 24 < 2 * 1.96 * 12 && chance11(24, 12) > 0.9); reportSelfTest();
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
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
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
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
