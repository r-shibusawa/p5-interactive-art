// ============================================
// 13 使いながら比べる ─ 来た人を A と B に同じ数だけ分ける試験と、良さそうな方へだんだん寄せる方法（トンプソン抽出）。
// 寄せる方法：それぞれの「うまくいく割合」の分布（ベータ分布）から 1 つずつくじを引き、大きかった方を見せる。まだ迷っていれば半々、差がはっきりすれば片方へ。
// 寄せると、がっかりする人は減る。でも代償がある：たまたま悪く出た方は、それきり見せなくなり、悪いままの数字が残る。だから、割合は低めに、差は大きめに見えやすい。
// ← → 本当の差　↑↓ 来る人の数　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const PA13 = 0.3;                        // ★ 案 A が、うまくいく本当の割合
let gap13 = 0.12, many13 = 200, seed13 = 1, clock13 = 0, runs13 = [], shown13 = 0, sum13 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { gap13 = 0.12; many13 = 200; seed13 = 1; clock13 = 0; fresh13(); }
function fresh13() { runs13 = [false, true].map((t) => serve13(1300 + seed13, many13, PA13, PA13 + gap13, t)); shown13 = 0; sum13 = [0, 1].map(() => ({ n: 0, a: 0, b: 0, d: 0, toB: 0, win: 0, hist: rangeN(25).map(() => 0) })); }

// ---- n 人に見せる。はじめの 2 人は A と B に 1 人ずつ。そのあとは、交互（同数）か、トンプソン抽出
function serve13(s, n, pa, pb, adapt) {
  rngPush(s); let c = [0, 0], w = [0, 0], log = []; for (let t = 0; t < n; t++) { let k = t < 2 || !adapt ? t % 2 : rndBeta(w[1] + 1, c[1] - w[1] + 1) > rndBeta(w[0] + 1, c[0] - w[0] + 1) ? 1 : 0, ok = rnd() < (k ? pb : pa); c[k]++; if (ok) w[k]++; log.push(k * 2 + (ok ? 1 : 0)); } rngPop(); return { log, c, w, rate: [w[0] / c[0], w[1] / c[1]] };
}
function betaShape13(x, a, b) { return Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)); }   // ベータ分布の高さ
function pile13(sum, r, gap) { let d = r.rate[1] - r.rate[0]; sum.n++; sum.a += r.rate[0] - PA13; sum.b += r.rate[1] - PA13 - gap; sum.d += d - gap; sum.toB += r.c[1] / (r.c[0] + r.c[1]); sum.win += r.w[0] + r.w[1]; let k = Math.round((d + 0.3) / 0.04); if (k >= 0 && k < 25) sum.hist[k]++; }

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock13 / 9); clock13 += dt; let r = Math.floor(clock13 / 9); if (q !== r) { gap13 = [0.12, 0.25, 0, 0.12][r % 4]; seed13++; fresh13(); } } shown13 = Math.min(many13, shown13 + (dt * many13) / 6); for (let i = 0; i < Math.round(2400 / many13); i++) if (sum13[0].n < 4000) [0, 1].forEach((k) => pile13(sum13[k], serve13(50000 + 7 * sum13[k].n + k, many13, PA13, PA13 + gap13, k === 1), gap13));
  noteBg(); hudTitle('使いながら比べる', '← → 本当の差　↑↓ 来る人の数　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let y = 86, H = height - y - 34, h = H * 0.6, w = (width - 80) / 2, n = Math.floor(shown13), cols = [AOI, YUKA]; runs13.forEach((r, m) => {
    let x = 32 + m * (w + 18), L = r.log.slice(0, n), c = [0, 0], s = [0, 0]; L.forEach((v) => { c[v >> 1]++; if (v & 1) s[v >> 1]++; }); sheet(x, y, w, h, m ? '良さそうな方へ寄せる（トンプソン抽出）' : 'A と B に、同じ数だけ'); say('うまくいった ' + (s[0] + s[1]) + ' 人 ／ ' + n + ' 人', x + w - 16, y + 26, AKA, 15, RIGHT); let ph = Math.min(150, h * 0.36), pw = ph * 0.56, top = y + 46;
    [0, 1].forEach((k) => { let X = x + (k ? w - 28 - pw : 28), left = k ? X - 14 - (w / 2 - pw - 60) : X + pw + 14, ww = w / 2 - pw - 60, per = 20, cw = ww / per; appPic(X, top, pw, ph, k ? 1 : 3, cols[k], k ? 0 : 0.8); say('案 ' + 'AB'[k], X + pw / 2, top + ph + 24, cols[k], 16, CENTER); let q = 0; for (let i = 0; i < L.length; i++) if (L[i] >> 1 === k) { let row = Math.floor(q / per), col = q % per, rh = Math.min(17, (ph + 4) / Math.ceil(many13 / per)); personPic(left + cw * (k ? per - 0.5 - col : col + 0.5), top + rh * (row + 1), rh * 0.98, L[i] & 1 ? cols[k] : [196, 190, 182]); q++; } say(s[k] + ' ／ ' + c[k] + ' 人（' + (c[k] ? fmtN((100 * s[k]) / c[k], 0) : '−') + ' %）', k ? X - 14 : X + pw + 14, top + ph + 24, INK, 13, k ? RIGHT : LEFT); });
    let g = { x: x + 40, y: top + ph + 58, w: w - 64, h: h - ph - 146, x0: 0, x1: 0.8, y0: 0, y1: 1 }, xs = rangeN(90).map((i) => (0.8 * (i + 0.5)) / 90), cv = [0, 1].map((k) => xs.map((v) => betaShape13(v, s[k] + 1, c[k] - s[k] + 1))), mx = Math.max(...cv[0], ...cv[1]); plotAxes(g, '', '', [0, 0.2, 0.4, 0.6, 0.8], []); [0, 1].forEach((k) => { noStroke(); fill(...cols[k], 70); beginShape(); vertex(g.x, g.y + g.h); xs.forEach((v, i) => vertex(gX(g, v), gY(g, (0.92 * cv[k][i]) / mx))); vertex(g.x + g.w, g.y + g.h); endShape(CLOSE); drawCurve(g, cv[k].map((v) => (0.92 * v) / mx), cols[k], 2.5, xs); let p = PA13 + (k ? gap13 : 0); stroke(...cols[k]); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(gX(g, p), g.y, gX(g, p), g.y + g.h); drawingContext.setLineDash([]); }); say('「うまくいく割合」はどのあたり？（山 = いまの見つもり、点線 = 本当の値）', x + 16, y + h - 10, DIMC, 13); });
  // ---- 下：何度もくり返すと
  let yy = y + h + 16, hh = H - h - 16, bw = width - 62, S = sum13, rows = [['B に見せた割合', (q) => fmtN((100 * q.toB) / q.n, 0) + ' %'], ['うまくいった人（平均）', (q) => fmtN(q.win / q.n, 1) + ' 人'], ['A の割合のずれ', (q) => sg13((100 * q.a) / q.n)], ['B の割合のずれ', (q) => sg13((100 * q.b) / q.n)], ['差（B − A）のずれ', (q) => sg13((100 * q.d) / q.n)]]; sheet(32, yy, bw * 0.5, hh, '同じ試験を ' + S[0].n + ' 回くり返した平均'); let c1 = 32 + bw * 0.31, c2 = 32 + bw * 0.44; say('同じ数', c1, yy + 48, INK, 14, RIGHT); say('寄せる', c2, yy + 48, AKA, 14, RIGHT); let rh = Math.min(26, (hh - 76) / 5); rows.forEach(([s, f], k) => { let Y = yy + 72 + k * rh; if (k > 1) { noStroke(); fill(...PALER, 120); rect(44, Y - 16, bw * 0.5 - 24, rh - 2, 3); } say(s, 50, Y, INK, 14); say(f(S[0]), c1, Y, INK, 14, RIGHT); say(f(S[1]), c2, Y, AKA, 14, RIGHT); }); say('ずれ = 見つもり − 本当の値。0 ならかたよりなし（単位：ポイント）', 50, yy + hh - 9, DIMC, 13);
  let sx = 32 + bw * 0.5 + 18, sw = width - sx - 30, g = { x: sx + 22, y: yy + 44, w: sw * 0.56, h: hh - 88 }, X = (v) => g.x + ((v + 0.32) / 1) * g.w, mx = Math.max(...S.flatMap((q) => q.hist)); sheet(sx, yy, sw, hh, '見つもった差（B − A）の散らばり'); S.forEach((q, k) => q.hist.forEach((v, i) => { let a = X(-0.3 + 0.04 * i), W = (0.04 * g.w) / 2 - 1, u = (g.h * v) / mx; noStroke(); fill(...(k ? AKA : [150, 160, 190])); rect(a + (k ? 0 : -W), g.y + g.h - u, W, u); })); stroke(...INK); strokeWeight(1); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h); stroke(...OKC); strokeWeight(3); line(X(gap13), g.y, X(gap13), g.y + g.h); [-0.2, 0, 0.2, 0.4, 0.6].forEach((v) => say(fmtN(100 * v, 0), X(v), g.y + g.h + 17, DIMC, 12, CENTER)); say('灰 = 同じ数　赤 = 寄せる　緑 = 本当', g.x, yy + hh - 9, DIMC, 13);
  sayBox(gap13 > 0 ? '寄せると、うまくいく人は増える。そのかわり、あまり見せなかった A は低めに出て、差は大きめに見える。「どちらを使うか」なら寄せる、「差はいくつか」なら同じ数で。' : '本当は差がない。それでも寄せる方法は、どちらかに片寄っていくことがある。割合はどちらも低めに出る。', sx + sw * 0.62, yy + 52, sw * 0.38 - 14, INK, 13);
  say('来る人は合成。A の本当の割合 30 %、B は ' + fmtN(100 * (PA13 + gap13), 0) + ' %。時間とともに好みが変わる場合は、別の工夫がいる', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function sg13(v) { return (v > 0.05 ? '+' : '') + fmtN(v, 1); }
function keyPressed() {
  if (commonKey('bandit-test', restart13)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) gap13 = clampv(Math.round(gap13 * 100 + (key === RIGHT_ARROW ? 3 : -3)) / 100, 0, 0.36); else if (key === UP_ARROW || key === DOWN_ARROW) many13 = clampv(many13 + (key === UP_ARROW ? 50 : -50), 50, 300); else if (key === 'n' || key === 'N') seed13++; else return false;
  fresh13(); autoOn = false; return false;
}

// やってみよう
// 1. 差を 0 にして N を何度か。寄せる方法は、どちらかに片寄る？
// 2. 来る人を 50 人に減らすと、「差のずれ」はどう変わる？
// 3. 薬の試験と、広告の見出し。どちらの方法が向いている？ 理由は？
// 4. ★ はじめの 2 人だけでなく、20 人までは交互に見せるように直すと、ずれは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(5); let b = rangeN(20000).map(() => rndBeta(3, 7)), s = rangeN(20000).map(() => rndBeta(1, 1)); rngPop(); check('ベータ分布の乱数：平均 a ÷ (a + b)、ばらつき ab ÷ ((a + b)²(a + b + 1))', near(meanOf(b), 0.3, 0.006) && near(varOf(b) / (21 / 1100), 1, 0.06) && near(meanOf(s), 0.5, 0.01) && near(varOf(s), 1 / 12, 0.004)); let ar = meanOf(rangeN(2000).map((i) => betaShape13((i + 0.5) / 2000, 4, 9))); check('分布の山の面積は 1', near(ar, 1, 1e-4));
  let run = (pb, ad, R, n) => { let q = { a: 0, b: 0, t: 0, w: 0 }; for (let i = 0; i < R; i++) { let r = serve13(2000 + i, n, 0.3, pb, ad); q.a += (r.rate[0] - 0.3) / R; q.b += (r.rate[1] - pb) / R; q.t += r.c[1] / n / R; q.w += (r.w[0] + r.w[1]) / R; } return q; }, f = run(0.45, false, 1500, 150), t = run(0.45, true, 1500, 150), z = run(0.3, true, 1500, 150);
  check('同じ数に分けると、どちらの割合もかたよらない', near(f.a, 0, 0.006) && near(f.b, 0, 0.006)); check('寄せると、悪い方の割合は低めに出る（2 ポイント以上）', t.a < -0.02); check('良い方のずれは、それより小さい。だから差は大きめに見える', t.b < 0.005 && t.b - t.a > 0.02); check('良い方に 6 割より多く見せ、うまくいく人も増える', t.t > 0.6 && t.w > f.w + 2 && near(f.t, 0.5, 1e-9)); check('差がなければ、平均では半々。割合はどちらも低めに出る', near(z.t, 0.5, 0.03) && z.a < -0.01 && z.b < -0.01); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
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
function sdOf(a) { return a.length > 1 ? Math.sqrt((varOf(a) * a.length) / (a.length - 1)) : 0; }   // 標準偏差（n − 1 で割る）
function quantOf(a, q) { let s = Array.from(a).sort((x, y) => x - y), p = clampv(q, 0, 1) * (s.length - 1), i = Math.floor(p); return s.length ? s[i] + (p - i) * ((i + 1 < s.length ? s[i + 1] : s[i]) - s[i]) : NaN; }   // 分位点（0.5 なら中央値）
// ---- t 分布（少ない人数の平均をくらべるための分布）
function lnGamma(z) { let g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5], x = z, t = z + 5.5, s = 1.000000000190015; t -= (z + 0.5) * Math.log(t); for (let v of g) s += v / ++x; return -t + Math.log((2.5066282746310005 * s) / z); }   // ガンマ関数の対数
function betaInc(x, a, b) {              // 不完全ベータ関数（連分数）
  if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(1 - x, b, a);
  let front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a, f = 1, c = 1, d = 0, tiny = 1e-300;
  for (let i = 0; i <= 200; i++) { let m = i >> 1, u = i === 0 ? 1 : i % 2 === 0 ? (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)) : (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; f *= c * d; if (Math.abs(1 - c * d) < 1e-12) break; }
  return front * (f - 1);
}
function tCdf(t, nu) { let p = 0.5 * betaInc(nu / (nu + t * t), nu / 2, 0.5); return t > 0 ? 1 - p : p; }   // 自由度 nu の t 分布の、t より下の確率
function tInv(p, nu) { let a = -400, b = 400; for (let i = 0; i < 70; i++) { let m = (a + b) / 2; if (tCdf(m, nu) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
function tTwo(a, b) {                    // 2 つの組の平均の差（b − a）の t 検定。同じばらつきを仮定。95 % 区間つき
  let na = a.length, nb = b.length, nu = na + nb - 2, sp = Math.sqrt((varOf(a) * na + varOf(b) * nb) / nu), se = sp * Math.sqrt(1 / na + 1 / nb), d = meanOf(b) - meanOf(a), h = tCrit(nu) * se; return { d, se, nu, lo: d - h, hi: d + h, p: se > 0 ? 2 * tCdf(-Math.abs(d / se), nu) : 1 };
}
function tOne(x) { let n = x.length, nu = n - 1, se = sdOf(x) / Math.sqrt(n), d = meanOf(x), h = tCrit(nu) * se; return { d, se, nu, lo: d - h, hi: d + h, p: se > 0 ? 2 * tCdf(-Math.abs(d / se), nu) : 1 }; }   // 1 つの組（同じ人の差）の t 検定
let tCritBox = {};
function tCrit(nu) { return tCritBox[nu] || (tCritBox[nu] = tInv(0.975, nu)); }   // 両側 5 % の点（一度計算したら覚えておく）
// ---- ベータ分布の乱数（ガンマ分布の乱数 2 つから。マルサリアとツァンの方法）
function rndGamma(a) { if (a < 1) return rndGamma(a + 1) * Math.pow(1 - rnd(), 1 / a); let d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x = randn(), v = Math.pow(1 + c * x, 3); if (v > 0 && Math.log(1 - rnd()) < (x * x) / 2 + d - d * v + d * Math.log(v)) return d * v; } }
function rndBeta(a, b) { let x = rndGamma(a), y = rndGamma(b); return x / (x + y); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
