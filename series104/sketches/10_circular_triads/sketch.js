// ============================================
// 10 堂々めぐり ─ 1 人に全部の組を聞くと、A > B、B > C、なのに C > A、という「一巡三角形」が出ることがある。
// 一巡三角形の数 d = n(n−1)(n−2)/6 − Σ ai(ai − 1)/2　（ai は模様 i の勝ち数）。3 つずつ全部を調べなくても、勝ち数だけで分かる
// 一貫性の係数 ζ = 1 − d / dmax　（dmax = (n³ − n)/24：n が奇数、(n³ − 4n)/24：n が偶数）。1 なら矛盾なし
// でたらめに答えても ζ は 0 にならない：d の平均は「3 つ組の数 ÷ 4」。矛盾 = うその答え、ではない（差が小さい組では自然に起こる）
// ↑↓ 感じ方のばらつき　← → 模様の数　クリック 矢印を逆に　G でたらめな答え　N 次の人　R 最初から　S 画像を保存
// ============================================

const PICKS10 = [6, 2, 1, 5, 4, 3, 7, 0];     // 輪に並べる模様の順
const TRY10 = 4000;                      // でたらめな答えを作る回数
let n10 = 7, sd10 = 1.2, rand10 = false, seed10 = 10, win10 = null, clk10 = 0, hist10 = null, cyc10 = [], note10 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { n10 = 7; sd10 = 1.2; rand10 = false; seed10 = 10; rebuild10(); }
function truth10(n) { return PICKS10.slice(0, n).map((k) => livelyOf(MONS[k])); }
function judge10(v, sd) { let n = v.length, w = winZero(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (v[i] + sd * randn() > v[j] + sd * randn()) w[i][j] = 1; else w[j][i] = 1; return w; }     // どの組でも、その場の感じでくらべる
function coin10(n) { let w = winZero(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rnd() < 0.5) w[i][j] = 1; else w[j][i] = 1; return w; }
function triadsBy(w) { let n = w.length, s = 0; for (let r of w) { let a = sumOf(r); s += (a * (a - 1)) / 2; } return (n * (n - 1) * (n - 2)) / 6 - s; }     // 勝ち数だけから
function triadList(w) { let n = w.length, o = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) if (w[i][j] && w[j][k] && w[k][i]) o.push([i, j, k]); else if (w[j][i] && w[k][j] && w[i][k]) o.push([i, k, j]); return o; }   // 3 つずつ全部を調べる
function maxTriads(n) { return n % 2 ? (n * n * n - n) / 24 : (n * n * n - 4 * n) / 24; }
function zetaOf(w) { return 1 - triadsBy(w) / maxTriads(w.length); }
function refresh10() { cyc10 = triadList(win10); clk10 = 0; }
function rebuild10() {
  rngPush(seed10 * 13 + n10); win10 = rand10 ? coin10(n10) : judge10(truth10(n10), sd10); rngPop(); note10 = false; refresh10();
  if (!hist10 || hist10.n !== n10) { rngPush(1000 + n10); let mx = maxTriads(n10), h = new Array(mx + 1).fill(0), s = 0; for (let k = 0; k < TRY10; k++) { let d = triadsBy(coin10(n10)); h[d]++; s += d; } rngPop(); hist10 = { n: n10, h, mean: s / TRY10 }; }
}
function spots10() { let cx = width * 0.29, cy = Math.max(350, height / 2 + 12), R = Math.min(width * 0.2, height / 2 - 148), o = []; for (let i = 0; i < n10; i++) { let a = (2 * Math.PI * i) / n10 - Math.PI / 2; o.push([cx + R * Math.cos(a), cy + R * Math.sin(a), a]); } return { cx, cy, R, o }; }

function draw() {
  paperBg();
  let sp = spots10(), P = sp.o, d = cyc10.length, mx = maxTriads(n10), z = 1 - d / mx;
  hudTitle('堂々めぐり：A > B > C > A と答えてしまうことは、どのくらいある？', '↑↓ 感じ方のばらつき（' + fmtN(sd10, 1) + '）　← → 模様の数（' + n10 + '）　矢印をクリック 逆にする　G ' + (rand10 ? 'でたらめ → 感じて答える' : 'でたらめに答える') + '　N 次の人　R 最初から　S 画像を保存');
  clk10 += Math.min(deltaTime, 100) / 1000; let cur = d ? cyc10[Math.floor(clk10 / 1.1) % d] : null, ms = Math.min(92, sp.R * 0.44);
  if (cur) { noStroke(); fill(...KIN, 70); triangle(P[cur[0]][0], P[cur[0]][1], P[cur[1]][0], P[cur[1]][1], P[cur[2]][0], P[cur[2]][1]); }
  let hot = (i, j) => cur && ((cur[0] === i && cur[1] === j) || (cur[1] === i && cur[2] === j) || (cur[2] === i && cur[0] === j));
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n10; i++) for (let j = 0; j < n10; j++) if (win10[i][j] && !!hot(i, j) === (pass === 1)) { let dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], L = Math.hypot(dx, dy), q = ms / 2 + 5; stroke(...(pass ? SHU : [150, 140, 128]), pass ? 255 : 150); strokeWeight(pass ? 5 : 1.6); arrowLine(P[i][0] + (dx / L) * q, P[i][1] + (dy / L) * q, P[j][0] - (dx / L) * q, P[j][1] - (dy / L) * q, pass ? 20 : 11); }
  for (let i = 0; i < n10; i++) { monAt(PICKS10[i], P[i][0], P[i][1], ms); note(MONN[PICKS10[i]] + '：' + sumOf(win10[i]) + ' 勝', P[i][0] + (ms / 2 + 34) * Math.cos(P[i][2]), P[i][1] + (ms / 2 + 18) * Math.sin(P[i][2]) + 5, INK, 14, CENTER); }
  note(cur ? '一巡：' + [...cur, cur[0]].map((i) => MONN[PICKS10[i]]).join(' > ') + '　（' + ((Math.floor(clk10 / 1.1) % d) + 1) + ' / ' + d + '）' : '一巡三角形はない：全部を 1 列に並べられる', sp.cx, height - 30, cur ? SHU : MATSU, 18, CENTER);
  // ---- 右：数字
  let gx = width * 0.58 + 10, gw = width - gx - 46; note('一巡三角形の数', gx, 140, INK, 15); note(d + '', gx, 188, SHU, 44); note('/ 最大 ' + mx + '　（3 つ組は全部で ' + (n10 * (n10 - 1) * (n10 - 2)) / 6 + ' 組）', gx + 30 + 24 * String(d).length, 186, DIMC, 14);
  note('一貫性の係数 ζ = 1 − ' + d + ' / ' + mx, gx, 226, INK, 15); hbar(gx, 240, gw - 70, 16, z, MATSU); note(fmtN(z, 2), gx + gw - 58, 255, MATSU, 22);
  let a = win10.map(sumOf); note('勝ち数だけの式：' + (n10 * (n10 - 1) * (n10 - 2)) / 6 + ' − (' + a.map((v) => (v * (v - 1)) / 2).join(' + ') + ') = ' + triadsBy(win10), gx, 292, DIMC, 13);
  let hmax = Math.max(...hist10.h), g = { x: gx + 6, y: 346, w: gw - 6, h: Math.min(200, height - 580), x0: -0.5, x1: mx + 0.5, y0: 0, y1: hmax * 1.12 }; plotAxes(g, '一巡三角形の数', 'でたらめに答える人 ' + TRY10 + ' 人なら', n10 > 6 ? [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].filter((q) => q <= mx) : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((q) => q <= mx), []);
  hist10.h.forEach((c, k) => { noStroke(); fill(...(k === d ? SHU : AIC), k === d ? 230 : 120); let y = gY(g, c), w = g.w / (mx + 1); rect(gX(g, k) - w * 0.42, y, w * 0.84, g.y + g.h - y); }); let me = (n10 * (n10 - 1) * (n10 - 2)) / 24; stroke(...INK); strokeWeight(2); line(gX(g, me), g.y, gX(g, me), g.y + g.h);
  let le = 0; for (let k = 0; k <= d; k++) le += hist10.h[k]; let ty = g.y + g.h + 58; note('黒い線：でたらめの平均 ' + fmtN(me, 2) + '（3 つ組の 1/4） → ζ の平均は ' + fmtN(1 - me / mx, 2), gx, ty, INK, 14); note('でたらめで ' + d + ' 個以下になる割合：' + fmtN((100 * le) / TRY10, 1) + ' %', gx, ty + 26, INK, 14);
  note(d === 0 ? '矛盾は 1 つもない' : le / TRY10 < 0.05 ? 'でたらめでは、めったに出ない少なさ' : 'でたらめに答えた場合と、はっきり区別できない', gx, ty + 58, le / TRY10 < 0.05 ? MATSU : SHU, 17); if (note10) note('（矢印を手で変えた答え）', gx, ty + 84, KIN, 13); else note('矛盾は、差の小さい模様どうしで自然に起こる。まじめさの採点ではない', gx, ty + 84, DIMC, 12);
  note('図の矢印：「こちらのほうがにぎやか」と答えた向き（勝ち → 負け）', gx, ty + 106, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {                // いちばん近い矢印を逆向きに
  let P = spots10().o, b = null, bd = 16; for (let i = 0; i < n10; i++) for (let j = i + 1; j < n10; j++) { let dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], t = clampv(((mouseX - P[i][0]) * dx + (mouseY - P[i][1]) * dy) / (dx * dx + dy * dy), 0.2, 0.8), q = Math.hypot(mouseX - P[i][0] - t * dx, mouseY - P[i][1] - t * dy); if (q < bd) { bd = q; b = [i, j]; } }
  if (b) { let [i, j] = b; win10[i][j] = 1 - win10[i][j]; win10[j][i] = 1 - win10[j][i]; note10 = true; refresh10(); }
}
function keyPressed() {
  if (key === UP_ARROW) { sd10 = Math.min(4, Math.round(sd10 * 5 + 1) / 5); rebuild10(); }
  if (key === DOWN_ARROW) { sd10 = Math.max(0, Math.round(sd10 * 5 - 1) / 5); rebuild10(); }
  if (key === RIGHT_ARROW) { n10 = Math.min(8, n10 + 1); rebuild10(); }
  if (key === LEFT_ARROW) { n10 = Math.max(4, n10 - 1); rebuild10(); }
  if (key === 'g' || key === 'G') { rand10 = !rand10; rebuild10(); }
  if (key === 'n' || key === 'N') { seed10++; rebuild10(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('circular_triads', 'png');
  return false;
}

// やってみよう
// 1. ばらつきを 0 にすると、一巡三角形はいくつ？ 上げていくと、どのくらいで出はじめる？
// 2. 矢印を 1 本だけ逆にして、一巡三角形をできるだけ増やそう。どの矢印がいちばん効く？
// 3. 5 つの模様で、一巡三角形を最大の 5 にできる？（ヒント：どれも 2 勝 2 敗）
// 4. G ででたらめな答えにして、N を何度か押そう。ζ はどのくらいになる？ 0 になることは多い？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1010);
  let ok = true, seenPos = 0; for (let k = 0; k < 400; k++) { let w = coin10(4 + (k % 5)), a = triadsBy(w), b = triadList(w).length; if (a !== b) ok = false; if (b > 0) seenPos++; } check('勝ち数だけの式と、3 つずつ全部を調べた数が、でたらめな 400 通り（n = 4〜8）で一致', ok && seenPos > 300);
  let brute = (n) => { let e = (n * (n - 1)) / 2, best = 0; for (let b = 0; b < 1 << e; b++) { let a = new Array(n).fill(0), q = b; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { a[q & 1 ? i : j]++; q >>= 1; } let d = (n * (n - 1) * (n - 2)) / 6; for (let v of a) d -= (v * (v - 1)) / 2; if (d > best) best = d; } return best; };
  check('最大の数の式：n = 4・5・6 の全部の答え方を調べて 2・5・8', [4, 5, 6].every((n) => brute(n) === maxTriads(n)) && maxTriads(5) === 5 && maxTriads(6) === 8);
  let rot = winZero(7); for (let i = 0; i < 7; i++) for (let k = 1; k <= 3; k++) rot[i][(i + k) % 7] = 1; check('n = 7 で「次の 3 つに勝つ」輪なら最大の 14 で ζ = 0、一列に並ぶ答えなら ζ = 1', triadList(rot).length === 14 && near(zetaOf(rot), 0) && near(zetaOf(judge10([5, 3, 1, 0, -2, -4, -6], 0)), 1));
  let m = 0; for (let k = 0; k < 4000; k++) { let q = zetaOf(coin10(7)); if (q < 0 || q > 1) ok = false; m += triadsBy(coin10(7)) / 4000; } check('でたらめな答え（n = 7）：平均は 35 / 4 = 8.75（数えて ' + fmtN(m, 2) + '）、ζ はいつも 0〜1', near(m, 8.75, 0.2) && ok);
  let z = [0.3, 1.2, 4].map((s) => { let t = 0; for (let k = 0; k < 300; k++) t += zetaOf(judge10(truth10(7), s)) / 300; return t; }); check('ばらつきが大きいほど、ζ の平均は下がる（' + z.map((q) => fmtN(q, 2)).join(' > ') + '）', z[0] > z[1] + 0.02 && z[1] > z[2] + 0.05);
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
