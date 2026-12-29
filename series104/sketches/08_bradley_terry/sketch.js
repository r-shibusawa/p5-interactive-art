// ============================================
// 08 勝ち負けから強さを ─ ブラッドリー–テリーのモデル：どの模様にも「強さ」π があり、P(i が j に勝つ) = πi / (πi + πj)。
// 手もとの勝ち負けがいちばん起こりやすくなる π（最尤推定）を、くり返し計算（MM 法）で求める：
//   πi ← （i の勝ち数）÷ Σj（i と j の対戦数）/ (πi + πj)　　1 回ごとに、尤度は必ず上がる（下がらない）
// 強さは「比」だけに意味がある（全部を 2 倍しても同じ勝率）。ここでは幾何平均を 1 にそろえる
// ↑↓ 1 組あたりの回数　スペース 止める　→ 1 回だけ計算　P 全勝の模様を作る　N 別の勝ち負け　R 最初から　S 画像を保存
// ============================================

const TIMES8 = [3, 5, 10, 20, 50, 100, 300];
let ti8 = 3, perfect8 = false, seed8 = 8, run8 = true, clk8 = 0, dat8 = null, pw8 = null, ll8 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ti8 = 3; perfect8 = false; seed8 = 8; run8 = true; rebuild8(); }
function truth8() { return centred(MONS.map(livelyOf)); }                      // 仕込んだ log π
function rebuild8() {
  rngPush(seed8 * 83); let wn = winSim(truth8(), TIMES8[ti8], logistic); rngPop();
  if (perfect8) for (let j = 0; j < 8; j++) if (j !== 6) { wn[6][j] += wn[j][6]; wn[j][6] = 0; }      // G は全勝にする
  dat8 = { wn, th: thurstoneV(wn, true).sv }; pw8 = new Array(8).fill(1); ll8 = [btLogLik(wn, pw8)]; clk8 = 0;
}
function iterate8() { pw8 = btStep(dat8.wn, pw8); ll8.push(btLogLik(dat8.wn, pw8)); if (ll8.length > 400) ll8.splice(1, 1); }
function linked(wn) {                    // 「勝った」の矢印をたどって、どの模様からどの模様へも行けるか（行けないと、最尤推定は有限の値にならない）
  let n = wn.length; for (let s = 0; s < n; s++) { let seen = new Set([s]), q = [s]; while (q.length) { let i = q.pop(); for (let j = 0; j < n; j++) if (wn[i][j] > 0 && !seen.has(j)) { seen.add(j); q.push(j); } } if (seen.size < n) return false; } return true;
}

function draw() {
  paperBg();
  hudTitle('勝ち負けから強さを：ブラッドリー–テリーのモデルを、くり返し計算で当てはめる', '↑↓ 1 組あたりの回数（' + TIMES8[ti8] + ' 回）　スペース ' + (run8 ? '止める' : '動かす') + '　→ 1 回だけ計算　P 全勝の模様（' + (perfect8 ? 'G が全勝' : 'なし') + '）　N 別の勝ち負け　R 最初から　S 画像を保存');
  if (run8) { clk8 += Math.min(deltaTime, 100) / 1000; let gap = ll8.length < 8 ? 0.5 : 0.12, go = ll8.length < 60 || perfect8; if (go && clk8 > gap) { clk8 = 0; iterate8(); } }
  // ---- 左：輪に並べた 8 つ。大きさ = 強さ、線 = 勝ち越し
  let cx = width * 0.25, cy = 402, R = Math.min(width * 0.148, 192), P = MONS.map((_, i) => [cx + R * Math.cos((i * Math.PI) / 4 - Math.PI / 2), cy + R * Math.sin((i * Math.PI) / 4 - Math.PI / 2)]), lp = pw8.map((q) => Math.log(q)), sz = lp.map((q) => clampv(66 * Math.exp(q * 0.24), 26, 118));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i !== j) { let t = dat8.wn[i][j] + dat8.wn[j][i], p = dat8.wn[i][j] / t; if (p > 0.5) { let dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], L = Math.hypot(dx, dy), a = sz[i] / 2 + 5, b = sz[j] / 2 + 6; stroke(...mixCol(LINEC, SHU, clampv((p - 0.5) * 1.8, 0, 1))); strokeWeight(1 + (p - 0.5) * 7); arrowLine(P[i][0] + (dx / L) * a, P[i][1] + (dy / L) * a, P[j][0] - (dx / L) * b, P[j][1] - (dy / L) * b, 12); } }
  for (let i = 0; i < 8; i++) { monAt(i, P[i][0], P[i][1], sz[i]); let a = (i * Math.PI) / 4 - Math.PI / 2; note(MONN[i] + '  ' + fmtN(pw8[i], pw8[i] < 10 ? 2 : 0), P[i][0] + (sz[i] / 2 + 36) * Math.cos(a), P[i][1] + (sz[i] / 2 + 20) * Math.sin(a) + 5, INK, 15, CENTER); }
  note('矢印：勝ち越した相手へ（濃いほど大差）　大きさと数字：強さ π', 36, cy + R + 106, DIMC, 13);
  // ---- 右上：対数尤度
  let gx = width * 0.5 + 40, g = { x: gx, y: 142, w: width - gx - 50, h: 170, x0: 0, x1: Math.max(20, ll8.length - 1), y0: ll8[0], y1: 0 }; let best = Math.max(...ll8); g.y1 = best + (best - g.y0) * 0.08 + 1e-6;
  plotAxes(g, 'くり返しの回数', '対数尤度（この勝ち負けの起こりやすさ）', perfect8 ? [] : [0, 5, 10, 15, 20, 30, 40, 50, 60].filter((q) => q <= g.x1), []); drawCurve(g, ll8.map((_, i) => i), ll8, SHU, 3); noStroke(); fill(...SHU); circle(gX(g, ll8.length - 1), gY(g, ll8[ll8.length - 1]), 10);
  note(fmtN(ll8[0], 1), g.x - 6, g.y + g.h - 2, DIMC, 12, RIGHT); note(fmtN(best, 1), g.x - 6, g.y + 16, DIMC, 12, RIGHT);
  let last = ll8.length > 1 ? ll8[ll8.length - 1] - ll8[ll8.length - 2] : 0; note((ll8.length - 1) + ' 回め：前の回から +' + fmtN(Math.max(0, last), 6), g.x + g.w - 12, g.y + g.h - 14, INK, 14, RIGHT);
  // ---- 右下：log π と、仕込んだ値・サーストン
  let ty = 390, tr = truth8(), h2 = Math.min(230, height - ty - 170), g2 = { x: gx, y: ty, w: Math.min(260, g.w * 0.46), h: h2, x0: -3, x1: 3, y0: -3.4, y1: 3.4 };
  plotAxes(g2, '仕込んだ log π', '推定した log π', [-2, 0, 2], [-2, 0, 2]); stroke(...LINEC); strokeWeight(2); line(gX(g2, -3), gY(g2, -3), gX(g2, 3), gY(g2, 3)); lp.forEach((q, i) => monAt(i, gX(g2, tr[i]), gY(g2, q), 26));
  let g3 = { x: g2.x + g2.w + 66, y: ty, w: g2.x + g.w - (g2.x + g2.w + 66), h: h2, x0: -1.9, x1: 1.9, y0: -3.4, y1: 3.4 }, k = sumOf(lp.map((q, i) => q * dat8.th[i])) / sumOf(dat8.th.map((q) => q * q));
  plotAxes(g3, 'サーストンの物差し（07）', '', [-1, 0, 1], [-2, 0, 2]); stroke(...LINEC); strokeWeight(2); line(gX(g3, -1.9), gY(g3, clampv(-1.9 * k, -3.4, 3.4)), gX(g3, 1.9), gY(g3, clampv(1.9 * k, -3.4, 3.4))); lp.forEach((q, i) => monAt(i, gX(g3, dat8.th[i]), gY(g3, q), 26));
  let y = ty + h2 + 58; note('サーストンとの相関 ' + fmtN(corrOf(lp, dat8.th), 3) + '。log π ≈ ' + fmtN(k, 2) + ' × サーストンの値', gx, y, INK, 14); note('（単位がちがうだけで、ほぼ同じ物差し）', gx, y + 20, DIMC, 13);
  let ok = linked(dat8.wn); note(ok ? '「勝った」の矢印で全部がつながっている → 答えはただ 1 つに決まる' : '全勝・全敗などで矢印がつながらない → 強さはどこまでも大きくなり、決まらない', gx, y + 48, ok ? MATSU : BADC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { ti8 = Math.min(TIMES8.length - 1, ti8 + 1); rebuild8(); }
  if (key === DOWN_ARROW) { ti8 = Math.max(0, ti8 - 1); rebuild8(); }
  if (key === ' ') run8 = !run8;
  if (key === RIGHT_ARROW) { run8 = false; iterate8(); }
  if (key === 'p' || key === 'P') { perfect8 = !perfect8; rebuild8(); }
  if (key === 'n' || key === 'N') { seed8++; rebuild8(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('bradley_terry', 'png');
  return false;
}

// やってみよう
// 1. R を押してからスペースで止め、→ で 1 回ずつ計算しよう。何回めで、ほとんど動かなくなる？
// 2. P で G を全勝にすると、G の強さはどうなる？ 対数尤度は上がりつづける？
// 3. ↓ で 1 組 3 回にすると、推定はどのくらいずれる？ 全勝の模様が自然に出てくることは？
// 4. πG = 8、πE = 4 なら、G が E に勝つ確率は？ 両方を 10 倍しても同じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(808);
  let v = truth8(), wn = winSim(v, 2000, logistic), p = new Array(8).fill(1), L = [btLogLik(wn, p)]; for (let k = 0; k < 200; k++) { p = btStep(wn, p); L.push(btLogLik(wn, p)); }
  check('MM 法の 200 回のあいだ、尤度は 1 度も下がらない（はじめの 1 回で大きく上がる）', L.every((q, i) => i === 0 || q >= L[i - 1] - 1e-7) && L[1] > L[0] + 100);
  let ok = true; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i !== j && !near(p[i] / (p[i] + p[j]), logistic(v[i] - v[j]), 0.03)) ok = false; check('どの組も 2000 回：推定した勝つ確率は、仕込んだ確率と ±0.03', ok);
  let bal = p.every((q, i) => { let e = 0, w = 0; for (let j = 0; j < 8; j++) if (j !== i) { e += ((wn[i][j] + wn[j][i]) * q) / (q + p[j]); w += wn[i][j]; } return near(e / w, 1, 1e-6); }); check('最尤推定では、「期待される勝ち数 = 実際の勝ち数」がどの模様でも成り立つ', bal);
  check('全部の強さを 7 倍しても尤度は同じ（比だけに意味がある）。そろえ方：幾何平均 = 1', near(btLogLik(wn, p.map((q) => q * 7)), L[200], 1e-6) && near(meanOf(p.map(Math.log)), 0, 1e-9));
  let w2 = [[0, 30], [10, 0]], q = [1, 1]; for (let k = 0; k < 60; k++) q = btStep(w2, q); check('2 つだけで 30 勝 10 敗なら、強さの比はちょうど 3', near(q[0] / q[1], 3, 1e-6));
  let th = thurstoneV(wn, true).sv; check('サーストンの物差しとの相関は 0.99 以上（順番も同じ）', corrOf(p.map(Math.log), th) > 0.99 && spearman(p, th) > 0.999);
  let wp = wn.map((r) => r.slice()); for (let j = 0; j < 8; j++) { wp[6][j] += wp[j][6]; wp[j][6] = 0; } wp[6][6] = 0; let a = new Array(8).fill(1), a50 = 0; for (let k = 0; k < 400; k++) { a = btStep(wp, a); if (k === 49) a50 = a[6]; } check('全勝の模様がいると、つながりの条件がくずれ、その強さは増えつづける', linked(wn) && !linked(wp) && a[6] > 1.5 * a50);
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
// ---- 標準正規分布：密度 φ、累積 Φ、逆関数（z 得点）
function gaussPdf(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
function gaussCdf(x) {                 // Φ(x) = 1/2 + φ(x)·(x + x³/3 + x⁵/(3·5) + …)
  if (x > 7) return 1; if (x < -7) return 0;
  let t = x, s = x; for (let k = 3; k < 220; k += 2) { t *= (x * x) / k; s += t; if (Math.abs(t) < 1e-17 * Math.abs(s)) break; }
  return 0.5 + gaussPdf(x) * s;
}
function probit(p) {                   // Φ(z) = p になる z（二分法のあとニュートン法で仕上げ）
  if (!(p > 0)) return -Infinity; if (p >= 1) return Infinity;
  let a = -7, b = 7; for (let k = 0; k < 14; k++) { let m = (a + b) / 2; if (gaussCdf(m) < p) a = m; else b = m; }
  let z = (a + b) / 2; for (let k = 0; k < 4; k++) z = clampv(z - (gaussCdf(z) - p) / Math.max(1e-12, gaussPdf(z)), a, b);
  return z;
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
// ---- 一対比較の道具：wn[i][j] = i が j に勝った回数
function winZero(n) { let o = []; for (let i = 0; i < n; i++) o.push(new Array(n).fill(0)); return o; }
function winSim(v, m, pf) { let n = v.length, wn = winZero(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = 0; k < m; k++) if (rnd() < pf(v[i] - v[j])) wn[i][j]++; else wn[j][i]++; return wn; }   // どの組も m 回ずつ
function logistic(x) { return 1 / (1 + Math.exp(-x)); }
function thurstoneV(wn, fix) {         // サーストンの比較判断の法則（ケース V）：勝率 → z 得点 → 行の平均。単位は「差のばらつき」√2·σ = 1、平均 0
  let n = wn.length, zz = winZero(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { let t = wn[i][j] + wn[j][i], p = fix ? (wn[i][j] + 0.5) / (t + 1) : t ? wn[i][j] / t : 0.5; zz[i][j] = probit(p); }
  return { zz, sv: zz.map((r) => sumOf(r) / n) };
}
function btLogLik(wn, pw) { let s = 0; for (let i = 0; i < wn.length; i++) for (let j = 0; j < wn.length; j++) if (i !== j && wn[i][j]) s += wn[i][j] * Math.log(pw[i] / (pw[i] + pw[j])); return s; }
function btStep(wn, pw) {              // MM 法の 1 回：πi ← （i の勝ち数）÷ Σj（ij の対戦数）/(πi + πj)。そのあと幾何平均を 1 にそろえる
  let n = wn.length, o = new Array(n);
  for (let i = 0; i < n; i++) { let w = 0, d = 0; for (let j = 0; j < n; j++) if (j !== i) { w += wn[i][j]; d += (wn[i][j] + wn[j][i]) / (pw[i] + pw[j]); } o[i] = d > 0 ? Math.max(1e-12, w / d) : 1; }
  let g = Math.exp(meanOf(o.map(Math.log))); return o.map((v) => v / g);
}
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
