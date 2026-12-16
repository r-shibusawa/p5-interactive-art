// ============================================
// 07 ドゥワークの級数 ─ 計算は【古典】（ドゥワーク 1962）／証明での使い方（タグ）は【主張】
// π^(p−1) = −p をみたす数 π をとる（π の付値は 1/(p − 1)）。級数 exp(π·(Z − Z^p)) の Z^k の係数は
//   π^k · Σ_j p^(−j) / ((k − p·j)!·j!)　→　付値 = k/(p − 1) + v_p(かっこの中の有理数の和)
// ・ただの exp(π·Z) の係数 π^k/k! の付値は k/(p − 1) − v_p(k!) = (k の p 進法の桁の和)/(p − 1)。のびない（傾き 0）
// ・補正 Z^p を入れると、付値は k·d_p 以上（d_p = (p − 1)/p²）。正の傾きでのびつづける
// 【主張】OpenAI の原稿の筋書きでは、この「k 次の係数が p で k·d_p 回ぶん割れる」ことを、素数 p での「タグ」1 個ぶんの
//   割り切れとして使う。付値は BigInt の分数で正確に計算している
// 1〜4 素数 p = 2, 3, 5, 7　← → 見る次数 k　↑ ↓ 範囲　S 画像を保存
// ============================================

const PLIST07 = [2, 3, 5, 7];
const KMAX07 = 200;                      // ★ 計算する次数の上限
let pIdx07 = 1, kSel07 = 9, kShow07 = 60, tab07 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  let fact = [1n]; for (let k = 1; k <= KMAX07; k++) fact.push(fact[k - 1] * BigInt(k));
  for (let p of PLIST07) tab07[p] = dworkTable(p, KMAX07, fact);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function dworkTable(p, kMax, fact) {     // 各 k について、和 Σ_j p^(−j)/((k − pj)!·j!) の付値 w を正確に求める
  let out = [], bp = BigInt(p);
  for (let k = 0; k <= kMax; k++) {
    let top = Math.floor(k / p), num = 0n;                     // 和 = num / (p^top · k!)、num = Σ_j p^(top − j)·k!/((k − pj)!·j!)（整数）
    for (let j = 0; j <= top; j++) num += (bp ** BigInt(top - j) * fact[k]) / (fact[k - p * j] * fact[j]);
    let vk = bigVal(fact[k], p), w = bigVal(num, p) - top - vk, ds = 0;
    for (let d of digitsBase(BigInt(k), p)) ds += d;
    out.push({ k, w, numer: k + w * (p - 1), plainNumer: k - vk * (p - 1), digitSum: ds });   // 付値 = numer/(p − 1)、ただの exp は plainNumer/(p − 1)
  }
  return out;
}

function draw() {
  boardBg();
  let p = PLIST07[pIdx07], t = tab07[p], dp = (p - 1) / (p * p);
  hudTitle('ドゥワークの級数：k 次の係数は p で k·d_p 回ぶん以上割れる', '1〜4 素数 p = 2, 3, 5, 7　← → 見る次数 k　↑ ↓ グラフの範囲　S 画像を保存', '計算は【古典】ドゥワーク 1962／使い方は【主張】');
  let yTop = Math.max(4, Math.ceil((kShow07 / (p - 1)) * 0.75)), g = { x: 80, y: 120, w: width - 470, h: height - 230, x0: 0, x1: kShow07, y0: 0, y1: yTop };
  let xt = [], yt = []; for (let v = 0; v <= kShow07; v += kShow07 / 6) xt.push(Math.round(v)); for (let v = 0; v <= yTop; v += Math.max(1, Math.round(yTop / 6))) yt.push(v);
  plotAxes(g, '次数 k', '係数の p 進付値（p = ' + p + '）', xt, yt);
  let ks = t.slice(0, kShow07 + 1).map((e) => e.k);
  drawCurve(g, [0, kShow07], [0, kShow07 / (p - 1)], DIMC, 1.2);
  drawCurve(g, [0, kShow07], [0, kShow07 * dp], PINK, 2);
  noStroke();
  for (let e of t) { if (e.k > kShow07) break; fill(...SKY); circle(gX(g, e.k), gY(g, e.plainNumer / (p - 1)), 4.5); fill(...YEL); circle(gX(g, e.k), gY(g, e.numer / (p - 1)), 5.5); }
  let e = t[Math.min(kSel07, kShow07)];
  stroke(...CHALK); strokeWeight(1); noFill(); circle(gX(g, e.k), gY(g, e.numer / (p - 1)), 13);
  legend(g.x + 16, g.y + 18, [[YEL, 'exp(π(Z − Z^p)) の係数の付値'], [PINK, '下からの線 k·d_p（d_p = (p − 1)/p² = ' + fmtN(dp, 4) + '）'], [SKY, 'ただの exp(πZ) の係数：桁の和/(p − 1)'], [DIMC, 'π^k だけの付値 k/(p − 1)']]);
  // 右：選んだ k の内わけ
  let px = width - 360, py = 120; panelBox(px, py, 330, height - py - 50);
  let rows = [['素数 p = ' + p + '　　次数 k = ' + e.k, CHALK, 16], ['', DIMC, 8],
    ['π^k の付値：k/(p − 1) = ' + e.k + '/' + (p - 1), DIMC, 13], ['和 Σ_j p^(−j)/((k − pj)!·j!) の付値：' + fmtN(e.w, 0), DIMC, 13],
    ['係数の付値 = ' + e.numer + '/' + (p - 1) + ' = ' + fmtN(e.numer / (p - 1), 4), YEL, 15], ['下からの線 k·d_p = ' + fmtN(e.k * dp, 4), PINK, 15],
    ['余裕 = ' + fmtN(e.numer / (p - 1) - e.k * dp, 4) + (e.numer * p * p >= e.k * (p - 1) * (p - 1) ? '　✓' : '　✗'), OKC, 15], ['', DIMC, 8],
    ['ただの exp(πZ) の係数 π^k/k!：', SKY, 13], ['k/(p − 1) − v_p(k!) = ' + e.plainNumer + '/' + (p - 1), SKY, 13], ['k の ' + p + ' 進法の桁の和 = ' + e.digitSum + '（同じ数）', SKY, 13], ['', DIMC, 8],
    ['k! が p でたくさん割れるので、ただの', DIMC, 13], ['exp では付値がのびない。−π·Z^p の', DIMC, 13], ['補正が 1/k! の分母を打ち消して、', DIMC, 13], ['付値が k に比例してのびるようになる', DIMC, 13], ['', DIMC, 8],
    ['【主張】原稿では、この傾き d_p が', YEL, 13], ['素数 p での重み d_p·log p になる（02）', YEL, 13]];
  let yy = py + 30; for (let [s, c, sz] of rows) { if (s) note(s, px + 16, yy, c, sz); yy += sz + 9; }
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') pIdx07 = Number(key) - 1;
  else if (key === RIGHT_ARROW) kSel07 = Math.min(kShow07, kSel07 + 1);
  else if (key === LEFT_ARROW) kSel07 = Math.max(0, kSel07 - 1);
  else if (key === UP_ARROW) kShow07 = Math.min(KMAX07, kShow07 === 60 ? 120 : 200);
  else if (key === DOWN_ARROW) { kShow07 = kShow07 === 200 ? 120 : 60; kSel07 = Math.min(kSel07, kShow07); }
  else if (key === 's' || key === 'S') saveCanvas('dwork_series', 'png');
  return false;
}

// やってみよう
// 1. p = 3 で k = 3, 9, 27 を見よう。ただの exp（水色）は k が p のべきのとき、どこまで下がる？
// 2. 黄色の点はピンクの線の上にいる。いちばん線に近づくのは、どんな k のとき？（↑ で範囲を広げて探そう）
// 3. p を大きくすると d_p = (p − 1)/p² は小さくなる。p = 2, 3, 5, 7 の d_p をくらべよう。1/p とのちがいは 1/p²
// 4. k = p のとき、和は 1/p! + 1/p。これが p で割れすぎないのは「(p − 1)! ≡ −1（mod p）」（ウィルソンの定理）のおかげ。確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, okD = true, okW = true, okM = true, n = 0, info = [];
  for (let p of PLIST07) {
    let t = tab07[p], minM = Infinity, at = 0, eq = [];
    for (let e of t) {
      n++;
      let lhs = e.numer * p * p, rhs = e.k * (p - 1) * (p - 1);          // numer/(p − 1) ≥ k·(p − 1)/p² を整数でくらべる
      if (lhs < rhs) ok = false;
      if (lhs === rhs) eq.push(e.k);
      if (e.k > 0 && (lhs - rhs) / (p * p * (p - 1) * e.k) < minM) { minM = (lhs - rhs) / (p * p * (p - 1) * e.k); at = e.k; }
      if (e.plainNumer !== e.digitSum) okD = false;
    }
    info.push('p = ' + p + '：k = ' + at + ' で ' + fmtN(minM, 4));
    if (!(minM > 0)) okM = false;
    if (eq.length !== 1 || eq[0] !== 0) ok = false;
    if (t[p].w < 0 || t[1].w !== 0) okW = false;
  }
  check('付値 ≥ k·(p − 1)/p²：p = 2, 3, 5, 7、k = 0〜' + KMAX07 + ' の ' + n + ' 個すべて（等号は k = 0 だけ。正確な分数で）', ok && n === 4 * (KMAX07 + 1));
  check('1 次数あたりの余裕（付値/k − d_p）の最小：' + info.join('、') + '（どれも正）', okM && info.length === 4);
  check('ただの exp：k/(p − 1) − v_p(k!) = (k の p 進法の桁の和)/(p − 1)（ルジャンドルの公式）', okD);
  check('k = 1 の係数は π（和の付値 0）、k = p では 1/p! + 1/p の分母の p が消える（ウィルソンの定理）', okW);
  let okWil = PLIST07.every((p) => (bigFact(p - 1) + 1n) % BigInt(p) === 0n);
  check('(p − 1)! + 1 は p の倍数（p = 2, 3, 5, 7）', okWil);
  check('d_p = 1/p − 1/p²：p = 2 → 1/4、p = 3 → 2/9、p = 5 → 4/25、p = 7 → 6/49', near((2 - 1) / 4, 0.25, 1e-15) && near(2 / 9, 1 / 3 - 1 / 9, 1e-15) && near(4 / 25, 1 / 5 - 1 / 25, 1e-15) && near(6 / 49, 1 / 7 - 1 / 49, 1e-15));
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
// ---- 正確な整数の道具（BigInt）。付値 v_p(n) = n が p で割り切れる回数
function bigAbs(a) { return a < 0n ? -a : a; }
function bigGcd(a, b) { a = bigAbs(a); b = bigAbs(b); while (b) { let r = a % b; a = b; b = r; } return a; }
function bigVal(n, p) { n = bigAbs(BigInt(n)); p = BigInt(p); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function bigFact(n) { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; }
function bigLog(n) {                   // 大きな BigInt の自然対数（上の 15 桁だけを使う）
  let s = bigAbs(n).toString(); if (s === '0') return -Infinity;
  let head = s.slice(0, 15); return Math.log(Number(head)) + (s.length - head.length) * Math.LN10;
}
function modPow(b, e, m) { b = BigInt(b) % BigInt(m); e = BigInt(e); m = BigInt(m); let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function digitsBase(n, q) { let out = [], b = BigInt(q); n = bigAbs(n); while (n > 0n) { out.push(Number(n % b)); n /= b; } return out; }   // 下の桁から
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  stroke(...LINEC); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); textAlign(LEFT, BASELINE); fill(...CHALK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CHALK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
