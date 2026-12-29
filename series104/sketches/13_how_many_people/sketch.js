// ============================================
// 13 何人に聞けばよいか ─ 平均のばらつきは 1/√n。人数を 4 倍にして、やっと半分になる。
// n 人に「2 つの模様の点の差」を聞く調査を、何百回もやり直してみる。本当の差は d（個人差の標準偏差を 1 とした大きさ）
// 95 % の幅 = 平均 ± 1.96/√n が 0 をまたがなければ「差がある」と判断する。本当に差があるとき、そう判断できる割合を検出力という
//   検出力 = Φ(d√n − 1.96) + Φ(−d√n − 1.96)　（個人差の大きさが分かっているときの式。分からずデータから見積もるときは、少し低くなる）
// ← → 人数 n　↑↓ 本当の差 d　スペース 止める　N 数え直す　R 最初から　S 画像を保存
// ============================================

const NS13 = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 200, 300, 400], Z95 = 1.959964;
let ni13 = 6, eff13 = 0.5, run13 = true, clk13 = 0, bars13 = [], tot13 = 0, hit13 = 0, cov13 = 0, side13 = null, turn13 = 0, seed13 = 13;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { ni13 = 6; eff13 = 0.5; run13 = true; seed13 = 13; fresh13(); }
function fresh13() { seedRng(seed13 * 131); bars13 = []; tot13 = hit13 = cov13 = 0; side13 = NS13.map(() => [0, 0]); turn13 = 0; clk13 = 0; }
function survey13(n, d) { let s = 0; for (let i = 0; i < n; i++) s += d + randn(); return s / n; }        // n 人の「差」の平均
function found13(m, n) { return Math.abs(m) > Z95 / Math.sqrt(n); }                                        // 95 % の幅が 0 をまたがない
function power13(n, d) { let q = d * Math.sqrt(n); return gaussCdf(q - Z95) + gaussCdf(-q - Z95); }
function need13(d, p) { for (let n = 2; n < 100000; n++) if (power13(n, d) >= p) return n; return Infinity; }

function draw() {
  paperBg();
  let n = NS13[ni13], th = power13(n, eff13), nd = eff13 > 0 ? need13(eff13, 0.8) : Infinity;
  hudTitle('何人に聞けばよいか：平均の幅と、差を見つける力（検出力）', '← → 人数 n（' + n + ' 人）　↑↓ 本当の差 d（' + fmtN(eff13, 1) + '）　スペース ' + (run13 ? '止める' : '動かす') + '　N 数え直す　R 最初から　S 画像を保存');
  if (run13) {
    clk13 += Math.min(deltaTime, 100) / 1000; let k = clk13 > 0.09 ? 1 : 0; if (tot13 > 40) k = 3;                    // はじめはゆっくり、あとは 1 コマに 3 回
    while (k-- > 0 && tot13 < 3000) { clk13 = 0; let m = survey13(n, eff13); tot13++; if (found13(m, n)) hit13++; if (Math.abs(m - eff13) <= Z95 / Math.sqrt(n)) cov13++; bars13.push(m); if (bars13.length > 34) bars13.shift(); }
    for (let b = 0; b < 900;) { let i = turn13 % NS13.length; turn13++; b += NS13[i]; if (side13[i][1] >= 600) { if (side13.every((q) => q[1] >= 600)) break; continue; } side13[i][1]++; if (found13(survey13(NS13[i], eff13), NS13[i])) side13[i][0]++; }     // ほかの人数も少しずつ数える
  }
  // ---- 左上：くらべる 2 つの模様
  let ms = 118; monAt(4, 104, 172, ms); monAt(2, 104 + ms + 74, 172, ms); note('E の点 − C の点', 104 + ms / 2 + 37, 262, INK, 14, CENTER); note(eff13 === 0 ? '本当は差がない' : '本当の差 d = ' + fmtN(eff13, 1), 104 + ms + 74 + ms / 2 + 34, 156, SHU, 19); note('（1 人 1 人の差のばらつきを 1 とする）', 104 + ms + 74 + ms / 2 + 34, 180, DIMC, 12); note('幅 1.96/√' + n + ' = ' + fmtN(Z95 / Math.sqrt(n), 2), 104 + ms + 74 + ms / 2 + 34, 208, INK, 16);
  // ---- 左下：調査 1 回 = 横棒 1 本
  let g = { x: 50, y: 306, w: width * 0.46 - 50, h: height - 306 - 130, x0: -1.2, x1: 2, y0: 0, y1: 1 }; plotAxes(g, '差の平均と、95 % の幅', '同じ調査を何度もやり直す（1 本 = ' + n + ' 人の調査 1 回）', [-1, -0.5, 0, 0.5, 1, 1.5, 2], []);
  stroke(...INK); strokeWeight(2); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); drawingContext.setLineDash([6, 5]); stroke(...KIN); line(gX(g, eff13), g.y, gX(g, eff13), g.y + g.h); drawingContext.setLineDash([]); let hw = Z95 / Math.sqrt(n);
  bars13.forEach((m, i) => { let y = g.y + 8 + (i + 0.5) * ((g.h - 16) / 34), f = found13(m, n); stroke(...(f ? SHU : AIC), f ? 220 : 130); strokeWeight(3); line(gX(g, m - hw), y, gX(g, m + hw), y); noStroke(); fill(...(f ? SHU : AIC)); circle(gX(g, m), y, 6); });
  note('朱：0 をまたがない → 「差がある」と判断　藍：またぐ → 差があるとは言えない', 50, g.y + g.h + 56, INK, 13); note('（「差がない」と証明されたわけではない）　金の点線：本当の差', 50, g.y + g.h + 76, DIMC, 13);
  // ---- 右上：検出力の曲線
  let gx = width * 0.53, g2 = { x: gx, y: 142, w: width - gx - 46, h: Math.min(300, height - 480), x0: Math.log2(3.4), x1: Math.log2(470), y0: 0, y1: 1 }; plotAxes(g2, '人数 n（対数めもり）', eff13 === 0 ? 'まちがって「差がある」と言う割合' : '検出力：差を見つけられる割合', [], [0, 0.2, 0.4, 0.6, 0.8, 1]); for (let q of [4, 8, 16, 32, 64, 128, 256]) note(q + '', gX(g2, Math.log2(q)), g2.y + g2.h + 18, DIMC, 12, CENTER);
  stroke(...LINEC); strokeWeight(1.5); line(g2.x, gY(g2, 0.8), g2.x + g2.w, gY(g2, 0.8)); [0.2, 0.5, 0.8].forEach((d, k) => { let xs = [], ys = []; for (let q = g2.x0; q <= g2.x1; q += 0.05) { xs.push(q); ys.push(power13(Math.pow(2, q), d)); } drawCurve(g2, xs, ys, LINEC, 1.8); let q = [Math.log2(205), Math.log2(17), Math.log2(7.2)][k]; note('d=' + d, gX(g2, q) + 4, gY(g2, power13(Math.pow(2, q), d)) + 14, DIMC, 11); });
  let xs = [], ys = []; for (let q = g2.x0; q <= g2.x1; q += 0.04) { xs.push(q); ys.push(power13(Math.pow(2, q), eff13)); } drawCurve(g2, xs, ys, SHU, 3); side13.forEach(([h, t], i) => { if (t > 20) { noStroke(); fill(...INK); circle(gX(g2, Math.log2(NS13[i])), gY(g2, h / t), 8); } }); noFill(); stroke(...KIN); strokeWeight(3); circle(gX(g2, Math.log2(n)), gY(g2, th), 20);
  note('線：式　黒い点：600 回ずつ試して数えた割合　金の丸：いまの n', gx, g2.y + g2.h + 56, DIMC, 13);
  // ---- 右下：数字
  let ty = g2.y + g2.h + 98; note(n + ' 人の調査を ' + tot13 + ' 回：「差がある」と判断 ' + fmtN(tot13 ? (100 * hit13) / tot13 : 0, 1) + ' %（式 ' + fmtN(100 * th, 1) + ' %）', gx, ty, SHU, 16); note('95 % の幅が本当の差をふくんだ割合 ' + fmtN(tot13 ? (100 * cov13) / tot13 : 0, 1) + ' %', gx, ty + 28, INK, 14);
  note(eff13 === 0 ? '差がないのに「ある」と言うまちがいは、人数によらず約 5 %' : 'd = ' + fmtN(eff13, 1) + ' を 80 % の確率で見つけるには ' + nd + ' 人', gx, ty + 60, MATSU, 17); note('差が半分なら、必要な人数は約 4 倍（人数は 1/d² に比例）', gx, ty + 88, INK, 14); note('調べる前に人数を決める。結果を見ながら足していくと、まちがいは 5 % をこえる', gx, ty + 112, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) { ni13 = Math.min(NS13.length - 1, ni13 + 1); fresh13(); }
  if (key === LEFT_ARROW) { ni13 = Math.max(0, ni13 - 1); fresh13(); }
  if (key === UP_ARROW) { eff13 = Math.min(1.2, Math.round(eff13 * 10 + 1) / 10); fresh13(); }
  if (key === DOWN_ARROW) { eff13 = Math.max(0, Math.round(eff13 * 10 - 1) / 10); fresh13(); }
  if (key === ' ') run13 = !run13;
  if (key === 'n' || key === 'N') { seed13++; fresh13(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('how_many_people', 'png');
  return false;
}

// やってみよう
// 1. 人数を 8 → 32 → 128 と 4 倍ずつにすると、横棒の長さはどう変わる？
// 2. d = 0.2（小さな差）を 80 % の確率で見つけるには何人？ d = 0.8 なら？
// 3. ↓ で d = 0 にしよう。差がないのに「差がある」となる朱の棒は、人数を増やすと減る？
// 4. 12 人の調査で「差があるとは言えない」だった。「差はなかった」と書いてよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1313);
  let sdm = [9, 36].map((n) => { let a = []; for (let k = 0; k < 2000; k++) a.push(survey13(n, 0.5)); return Math.sqrt(varOf(a)); }); check('平均のばらつきは 1/√n：9 人で 0.33、36 人で 0.17（±6 %）→ 4 倍の人数で半分', near(sdm[0] * 3, 1, 0.06) && near(sdm[1] * 6, 1, 0.06) && near(sdm[0] / sdm[1], 2, 0.15));
  let emp = (n, d, t) => { let h = 0; for (let k = 0; k < t; k++) if (found13(survey13(n, d), n)) h++; return h / t; }, cs = [[8, 0.5], [32, 0.5], [16, 0.8], [64, 0.2]], ok = cs.every(([n, d]) => near(emp(n, d, 2500), power13(n, d), 0.04)); check('2500 回ずつ試して数えた検出力は、式と ±0.04（4 つの条件）', ok);
  check('差がないとき「差がある」と言う割合は、式で 5 %、数えても 5 % ±1.5', near(power13(20, 0), 0.05, 1e-6) && near(emp(20, 0, 4000), 0.05, 0.015));
  let up = true; for (let i = 1; i < NS13.length; i++) if (!(power13(NS13[i], 0.4) > power13(NS13[i - 1], 0.4))) up = false; check('人数が増えると検出力は必ず上がり、差の向き（+ と −）にはよらない', up && near(power13(30, 0.4), power13(30, -0.4), 1e-12));
  let a = need13(0.5, 0.8), b = need13(0.25, 0.8), f = Math.ceil(((Z95 + probit(0.8)) / 0.5) ** 2); check('80 % に必要な人数：d = 0.5 で ' + a + ' 人（近い式 (1.96 + 0.84)²/d² と同じ）、d が半分なら約 4 倍（' + b + ' 人）', a === f && near(b / a, 4, 0.1));
  let c = 0; for (let k = 0; k < 4000; k++) if (Math.abs(survey13(12, 0.3) - 0.3) <= Z95 / Math.sqrt(12)) c++; check('95 % の幅は、95 % の回で本当の差をふくむ（±1.5）', near(c / 4000, 0.95, 0.015));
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
