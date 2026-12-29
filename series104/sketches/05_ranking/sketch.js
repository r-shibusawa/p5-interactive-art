// ============================================
// 05 順位をつけてもらう ─ 点数の代わりに、8 つの模様を「にぎやかな順」に並べてもらう。順位なら、点数のつけ方のくせは入らない。
// 評価者のそろいぐあい：ケンドールの一致係数 W = 12·S / (m²(n³ − n))　（S = 順位の合計のばらつき、m 人、n 個。0〜1）
// 全員が同じ順位なら W = 1。でたらめでも 0 ではなく、平均すると 1/m になる（人数が少ないほど大きく見える）
// ↑↓ 評価者の人数　← → 感じ方のばらつき　Z X 追いかける模様　G でたらめな人たち　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const N5 = 8, TRY5 = 1500;               // 模様の数、でたらめな人たちを作る回数
let m5 = 9, sd5 = 0.8, foc5 = 6, rand5 = false, seed5 = 5, dat5 = null, hist5 = null, grow5 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { m5 = 9; sd5 = 0.8; foc5 = 6; rand5 = false; seed5 = 5; rebuild5(); }
function rankPanel(v, m, sd) { let o = []; for (let j = 0; j < m; j++) o.push(rankAvg(v.map((q) => -(q + sd * randn())))); return o; }     // 1 = いちばんにぎやか
function rankSums(rk) { return rk[0].map((_, i) => sumOf(rk.map((r) => r[i]))); }
function kendallW(rk) { let m = rk.length, n = rk[0].length, R = rankSums(rk), mr = (m * (n + 1)) / 2, s = 0; for (let v of R) s += (v - mr) ** 2; return (12 * s) / (m * m * (n * n * n - n)); }
function randomWs(m, times) { let o = []; for (let k = 0; k < times; k++) o.push(kendallW(rankPanel(new Array(N5).fill(0), m, 1))); return o; }
function rebuild5() {
  rngPush(seed5 * 37 + 1); let v = MONS.map(livelyOf); dat5 = { v, rk: rankPanel(rand5 ? v.map(() => 0) : v, m5, rand5 ? 1 : sd5) }; rngPop();
  rngPush(55); let ws = randomWs(m5, TRY5); rngPop(); hist5 = { h: new Array(40).fill(0), mean: meanOf(ws), top: ws.sort((a, b) => a - b)[Math.floor(TRY5 * 0.95)] }; for (let w of ws) hist5.h[Math.min(39, Math.floor(w * 40))]++; grow5 = 0;
}

function draw() {
  paperBg();
  hudTitle('順位をつけてもらう：順位の平均と、評価者の一致（ケンドールの W）', '↑↓ 評価者（' + m5 + ' 人）　← → 感じ方のばらつき（' + fmtN(sd5, 1) + '）　Z X 追いかける模様（' + MONN[foc5] + '）　G ' + (rand5 ? 'でたらめ → ふつうの評価者' : 'でたらめな人たちにする') + '　N 別の評価者　R 最初から　S 画像を保存');
  grow5 += Math.min(deltaTime, 100) / 1000;
  // ---- 左：1 列 = 1 人。上から 1 位、2 位、…
  let x0 = 70, aw = width * 0.62, cw = (aw - x0 - 110) / Math.max(6, m5), y0 = 158, ch = Math.min(66, (height - 270) / 8), s = Math.min(cw * 0.92, ch * 0.9);
  for (let r = 1; r <= 8; r++) note(r + ' 位', 34, y0 + (r - 0.5) * ch + 5, DIMC, 13);
  let show = Math.min(m5, Math.floor(grow5 / 0.1) + 1), px = [];
  for (let j = 0; j < show; j++) px.push([x0 + (j + 0.5) * cw, y0 + (dat5.rk[j][foc5] - 0.5) * ch]);
  let R = rankSums(dat5.rk).map((v) => v / m5), ax = x0 + m5 * cw + 74;
  stroke(...KIN); strokeWeight(s * 0.5); strokeJoin(ROUND); polyline(px); strokeJoin(MITER);
  for (let j = 0; j < show; j++) { note((j + 1) + '', x0 + (j + 0.5) * cw, y0 - 12, DIMC, 12, CENTER); for (let i = 0; i < 8; i++) monAt(i, x0 + (j + 0.5) * cw, y0 + (dat5.rk[j][i] - 0.5) * ch, i === foc5 ? s * 1.05 : s * 0.86); }
  if (show === m5) { stroke(...INK); strokeWeight(1.5); line(ax, y0, ax, y0 + 8 * ch); note('平均', ax, y0 - 12, SHU, 14, CENTER); let ord = R.map((_, i) => i).sort((a, b) => R[a] - R[b]); ord.forEach((i, k) => { let y = y0 + (R[i] - 0.5) * ch, sx = k % 2 ? 20 : -20; monAt(i, ax + sx, y, 34); note(fmtN(R[i], 1), ax + (k % 2 ? 42 : -42), y + 5, i === foc5 ? SHU : INK, 12, k % 2 ? LEFT : RIGHT); }); }
  note('1 列が 1 人の答え。金の帯：模様 ' + MONN[foc5] + ' の順位の動き', 34, y0 + 8 * ch + 28, INK, 14);
  // ---- 右：W
  let gx = Math.max(aw + 30, ax + 100), gw = width - gx - 36, W = kendallW(dat5.rk), rs = (m5 * W - 1) / (m5 - 1);
  note('一致係数 W', gx, 150, INK, 15); note(fmtN(W, 2), gx, 196, SHU, 42); hbar(gx, 212, gw, 14, W, SHU); note('0：ばらばら', gx, 244, DIMC, 12); note('1：全員同じ', gx + gw, 244, DIMC, 12, RIGHT);
  note('2 人ずつの順位の相関の平均', gx, 280, INK, 13); note('= (m·W − 1) / (m − 1) = ' + fmtN(rs, 2), gx, 300, AIC, 15);
  let g = { x: gx + 6, y: 356, w: gw - 6, h: Math.min(170, height - 560), x0: 0, x1: 1, y0: 0, y1: Math.max(...hist5.h) * 1.1 };
  plotAxes(g, 'W', 'でたらめな ' + m5 + ' 人なら（' + TRY5 + ' 回）', [0, 0.25, 0.5, 0.75, 1], []); hist5.h.forEach((c, k) => { noStroke(); fill(...(k / 40 >= hist5.top ? KIN : AIC), 130); let y = gY(g, c); rect(gX(g, k / 40), y, g.w / 40 - 1, g.y + g.h - y); });
  stroke(...SHU); strokeWeight(3); line(gX(g, W), g.y, gX(g, W), g.y + g.h); stroke(...INK); strokeWeight(1.5); line(gX(g, 1 / m5), g.y + g.h * 0.2, gX(g, 1 / m5), g.y + g.h);
  let ty = g.y + g.h + 60; note('黒い線：1/m = ' + fmtN(1 / m5, 2) + '（でたらめの平均 ' + fmtN(hist5.mean, 2) + '）', gx, ty, INK, 13); note('金：でたらめで上から 5 % に入る W（' + fmtN(hist5.top, 2) + ' 以上）', gx, ty + 22, INK, 13);
  note(W > hist5.top ? 'でたらめでは、めったに出ない一致' : 'でたらめでも、ふつうに出る値', gx, ty + 52, W > hist5.top ? MATSU : SHU, 16);
  note('順位は「どのくらい上か」を答えていない。', gx, ty + 84, DIMC, 12); note('1 位と 2 位の差が大きいかどうかは、分からない。', gx, ty + 101, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { m5 = Math.min(16, m5 + 1); rebuild5(); }
  if (key === DOWN_ARROW) { m5 = Math.max(2, m5 - 1); rebuild5(); }
  if (key === RIGHT_ARROW) { sd5 = Math.min(5, Math.round(sd5 * 5 + 1) / 5); rebuild5(); }
  if (key === LEFT_ARROW) { sd5 = Math.max(0, Math.round(sd5 * 5 - 1) / 5); rebuild5(); }
  if (key === 'x' || key === 'X') foc5 = (foc5 + 1) % 8;
  if (key === 'z' || key === 'Z') foc5 = (foc5 + 7) % 8;
  if (key === 'g' || key === 'G') { rand5 = !rand5; rebuild5(); }
  if (key === 'n' || key === 'N') { seed5++; rebuild5(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('ranking', 'png');
  return false;
}

// やってみよう
// 1. ← でばらつきを 0 にすると W はいくつ？ → で大きくすると？
// 2. G ででたらめな人たちにして、↓ で 2〜3 人に。W は 0 に近い？ N を何度か押そう
// 3. Z X で模様を選び、順位がいちばん動く模様をさがそう。上位・下位・まん中のどこに多い？
// 4. 8 個より多い模様を 1 度に並べてもらうのは大変。どうすればよい？（06 のベスト・ワースト法へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(505); let v = MONS.map(livelyOf);
  let one = rankPanel(v, 6, 0); check('全員が同じ順位なら W = 1、正反対の 2 人なら W = 0', near(kendallW(one), 1) && near(kendallW([one[0], one[0].map((r) => 9 - r)]), 0));
  let a = rankPanel(v, 7, 1.2), n = 8, m = 7, tot = m * n * (n * n - 1) / 12, R = rankSums(a), bet = sumOf(R.map((r) => m * (r / m - 4.5) ** 2)); check('W = 模様の間の平方和 ÷ 全体の平方和（分散分析の形と同じ値）', near(kendallW(a), bet / tot, 1e-9) && kendallW(a) > 0 && kendallW(a) < 1);
  let s = 0, c = 0; for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { s += spearman(a[i], a[j]); c++; } check('2 人ずつの順位相関の平均 = (m·W − 1) / (m − 1)', near(s / c, (m * kendallW(a) - 1) / (m - 1), 1e-9));
  let w3 = meanOf(randomWs(3, 3000)), w12 = meanOf(randomWs(12, 3000)); check('でたらめな順位の W の平均は、0 ではなく 1/m（3 人 ' + fmtN(w3, 3) + '、12 人 ' + fmtN(w12, 3) + '）', near(w3, 1 / 3, 0.02) && near(w12, 1 / 12, 0.01));
  let big = rankPanel(v, 200, 0.8), Rb = rankSums(big).map((q) => -q); check('200 人の平均順位は、仕込んだ順番を取りもどす', spearman(Rb, v) > 0.999);
  let w = [0.2, 1, 3].map((q) => kendallW(rankPanel(v, 60, q))); check('ばらつきが大きいほど W は小さい（' + w.map((q) => fmtN(q, 2)).join(' > ') + '）', w[0] > w[1] && w[1] > w[2]);
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感性をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（和紙と墨と朱：あたたかい紙の色の地に、墨の文字、朱と藍のしるし）
const WASHI = [244, 237, 222];           // 背景（和紙）
const INK = [44, 39, 41];                // 文字（墨）
const SHU = [200, 62, 38], AIC = [38, 74, 122], KIN = [176, 124, 32], MATSU = [62, 108, 80], FUJI = [116, 88, 146], OKC = [42, 104, 66], BADC = [190, 30, 50];
const DIMC = [112, 101, 92], PANEL = [252, 248, 239], LINEC = [208, 195, 172];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }   // 2 つの色のあいだ
let paperImg = null;
function paperBg() {                     // 和紙の地：うすい繊維を 1 回だけ描いて使いまわす
  if (!paperImg || paperImg.width !== width || paperImg.height !== height) {
    if (paperImg) paperImg.remove();
    paperImg = createGraphics(width, height); paperImg.pixelDensity(1); paperImg.background(...WASHI);
    let c = paperImg.drawingContext; rngPush(104);
    for (let i = 0; i < 380; i++) { let x = rnd() * width, y = rnd() * height, a = rnd() * 6.283, L = 10 + 26 * rnd(), b = a + (rnd() - 0.5) * 1.6; c.strokeStyle = rnd() < 0.5 ? 'rgba(255,253,246,0.75)' : 'rgba(176,156,122,0.16)'; c.lineWidth = 0.6 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * Math.cos(a), y + L * Math.sin(a), x + L * (Math.cos(a) + Math.cos(b)), y + L * (Math.sin(a) + Math.sin(b))); c.stroke(); }
    rngPop();
  }
  image(paperImg, 0, 0, width, height);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 18, 14, 26);
  textWrap(CHAR); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext; c.save(); c.fillStyle = c.strokeStyle; c.beginPath();
  c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  c.closePath(); c.fill(); c.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「合成の評価者」をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { let r = rndInt(k + 1), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }   // 分散（n で割る）
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankAvg(a) {                  // 小さい順の順位 1〜n（同じ値は、順位の平均）
  let o = a.map((_, i) => i).sort((i, j) => a[i] - a[j] || i - j), r = new Array(a.length);
  for (let s = 0; s < o.length;) { let e = s; while (e + 1 < o.length && a[o[e + 1]] === a[o[s]]) e++; for (let k = s; k <= e; k++) r[o[k]] = (s + e) / 2 + 1; s = e + 1; }
  return r;
}
function spearman(a, b) { return corrOf(rankAvg(a), rankAvg(b)); }     // 順位の相関
function centred(a) { let m = meanOf(a); return a.map((v) => v - m); } // 平均を 0 にそろえる
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 8 つの模様：1 つの家族。特徴は「まるみ」「こまかさ」「あたたかさ」の 3 つだけ（どれも 0〜1）
const MONS = [[0.90, 0.05, 0.65], [0.10, 0.85, 0.25], [0.70, 0.40, 0.20], [0.20, 0.25, 0.85], [1.00, 0.90, 0.55], [0.35, 0.10, 0.10], [0.55, 0.95, 0.90], [0.00, 0.58, 0.45]];   // ★ A〜H の [まるみ, こまかさ, あたたかさ]
const MONN = 'ABCDEFGHIJKL';
function monPaint(c, f, x, y, s) {     // c = drawingContext。中心 (x, y)、直径 s に模様を描く
  let [ro, de, wa] = f, R = s / 2, col = [mixCol([38, 74, 122], [200, 62, 38], wa), mixCol([112, 166, 178], [230, 166, 62], wa), mixCol([54, 104, 96], [140, 44, 66], wa)], css = (v) => 'rgb(' + v.map((q) => Math.round(q)).join(',') + ')';
  c.save(); c.translate(x, y);
  c.fillStyle = css(mixCol([221, 232, 231], [250, 227, 202], wa)); c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill();
  c.strokeStyle = css(col[0]); c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(0, 0, R * 0.965, 0, 2 * Math.PI); c.stroke();
  let nr = 2 + Math.round(3 * de), base = 6 + Math.round(6 * de), p = 0.72 + 1.4 * ro, un = R * 0.93 / (nr + 0.45);   // 輪の数、花びらの数、花びらの角ばり（|x|^p + |y|^p = 1）
  for (let r = nr - 1; r >= 0; r--) {
    let rc = un * (r + 0.95), n = base + r * Math.max(2, Math.round(base / 2)), a = un * 0.56, b = Math.min((Math.PI * rc / n) * 0.96, un * 0.62);
    c.fillStyle = css(col[r % 3]); 
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((2 * Math.PI * (i + (r % 2) / 2)) / n); c.beginPath();
      for (let k = 0; k < 28; k++) { let t = (2 * Math.PI * k) / 28, u = Math.cos(t), v = Math.sin(t), px = Math.sign(u) * Math.pow(Math.abs(u), 2 / p), py = Math.sign(v) * Math.pow(Math.abs(v), 2 / p); if (k) c.lineTo(rc + a * px, b * py); else c.moveTo(rc + a * px, b * py); }
      c.closePath(); c.fill(); c.restore();
    }
  }
  c.fillStyle = css(col[1]); c.beginPath(); c.arc(0, 0, un * 0.3, 0, 2 * Math.PI); c.fill(); c.restore();
}
let monCache = {};
function monAt(k, x, y, s, lab) {      // k 番目の模様（または [まるみ, こまかさ, あたたかさ]）を中心 (x, y)、直径 s で。同じ模様は 1 回だけ描いて使いまわす
  let f = typeof k === 'number' ? MONS[k] : k, id = f.join(','), g = monCache[id];
  if (!g) { g = createGraphics(320, 320); g.pixelDensity(1); monPaint(g.drawingContext, f, 160, 160, 316); monCache[id] = g; }
  drawingContext.imageSmoothingQuality = 'high'; image(g, x - s / 2, y - s / 2, s, s);
  if (lab !== undefined) note(lab, x, y + s / 2 + 16, INK, 14, CENTER);
}
// ---- 特徴 → 印象の対応（この教材で決めた模型。人についての事実ではない）。x = 2·特徴 − 1 を −1〜1 として、印象 = 重みつきの和（0 がまん中）
const IMPR = [                           // [左のことば, 右のことば, まるみ・こまかさ・あたたかさの重み] ★
  ['かたい', 'やわらかい', [1.9, -0.2, 0.5]], ['つめたい', 'あたたかい', [0.3, 0, 1.9]], ['しずかな', 'にぎやかな', [0, 1.7, 0.8]], ['単純な', '複雑な', [-0.3, 2.0, 0]],
  ['地味な', '派手な', [-0.3, 0.8, 1.5]], ['おちつかない', 'おちつく', [1.0, -1.1, -0.6]], ['好ましくない', '好ましい', [0.8, 0.5, 0.2]]];
function imprOf(q, f) { let w = IMPR[q][2]; return w[0] * (2 * f[0] - 1) + w[1] * (2 * f[1] - 1) + w[2] * (2 * f[2] - 1); }
function livelyOf(f) { return imprOf(2, f); }        // 「にぎやかさ」の本当の値（仕込んだ値）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, xs, ys, col, sw) { let pts = []; for (let i = 0; i < ys.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function legendRow(x, y, its) {        // its = [[色, 名前], …] を横に並べる
  for (let [c, s] of its) { stroke(...c); strokeWeight(4); line(x, y - 5, x + 18, y - 5); note(s, x + 24, y, INK, 13); textSize(13); x += 44 + textWidth(s); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
