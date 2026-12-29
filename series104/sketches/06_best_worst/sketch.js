// ============================================
// 06 いちばんとびり（ベスト・ワースト法）─ 4 つ見せて「いちばんにぎやか」と「いちばん静か」だけを選んでもらう。並べかえよりずっと楽。
// 1 回の答えから、6 組のうち 5 組の上下が決まる。点数 =（いちばんの回数 − びりの回数）÷ 出てきた回数　（−1〜+1）
// 組の作り方：8 つの模様から 4 つずつの 14 組。どの模様も 7 回、どの 2 つも同じ組に 3 回ずつ出る（釣り合った組）
// スペース 止める　↑↓ 感じ方のばらつき　← → 前後の問い　N 次の評価者たち　R 最初から　S 画像を保存
// ============================================

const N6 = 8, CROWD6 = 30;               // 模様の数、★ 全部で何人に聞くか
let sd6 = 1.0, run6 = true, clk6 = 0, seed6 = 6, dat6 = null, at6 = 0, plan6 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { sd6 = 1.0; run6 = true; seed6 = 6; rebuild6(); }
function blocks6() {                     // 番号 0〜7 を 3 ビットの 2 進数とみて、マスク a（1〜7）との共通ビットの数が偶数か奇数かで 2 つに分ける → 7 × 2 = 14 組
  let o = []; for (let a = 1; a < 8; a++) for (let c = 0; c < 2; c++) o.push([0, 1, 2, 3, 4, 5, 6, 7].filter((x) => { let b = x & a; return ((b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1)) % 2 === c; })); return o;
}
function askBW(bl, v, sd) { let u = bl.map((i) => v[i] + sd * randn()), b = 0, w = 0; for (let k = 1; k < u.length; k++) { if (u[k] > u[b]) b = k; if (u[k] < u[w]) w = k; } return [bl[b], bl[w]]; }   // [いちばん, びり]
function countBW(trials, n) { let c = { best: new Array(n).fill(0), worst: new Array(n).fill(0), seen: new Array(n).fill(0) }; for (let t of trials) { t.bl.forEach((i) => c.seen[i]++); c.best[t.a[0]]++; c.worst[t.a[1]]++; } return c; }
function scoreBW(c) { return c.best.map((b, i) => (c.seen[i] ? (b - c.worst[i]) / c.seen[i] : 0)); }
function simBW(v, sd, people) { let bs = blocks6(), o = []; for (let p = 0; p < people; p++) for (let k of shuffled(bs.map((_, i) => i))) { let bl = shuffled(bs[k]); o.push({ p, k, bl, a: askBW(bl, v, sd) }); } return o; }
function rebuild6() { rngPush(seed6 * 61); dat6 = simBW(MONS.map(livelyOf), sd6, CROWD6); rngPop(); plan6 = blocks6(); at6 = 0; clk6 = 0; }

function draw() {
  paperBg();
  let tot = dat6.length, t = dat6[at6];
  hudTitle('いちばんとびり（ベスト・ワースト法）：4 つのうち、最高と最低だけを選ぶ', 'スペース ' + (run6 ? '止める' : '動かす') + '　↑↓ 感じ方のばらつき（' + fmtN(sd6, 1) + '）　← → 前後の問い　N 次の評価者たち　R 最初から　S 画像を保存');
  if (run6) { clk6 += Math.min(deltaTime, 100) / 1000; let gap = at6 < 6 ? 1.2 : at6 < 28 ? 0.25 : 0.03; if (clk6 > gap) { clk6 = 0; at6 = Math.min(tot - 1, at6 + 1); } }
  // ---- 左上：いまの問い
  let s = Math.min(150, width * 0.118), x0 = 40 + s / 2, gapx = s + 18, y = 218;
  note('評価者 ' + (t.p + 1) + ' への問い ' + ((at6 % 14) + 1) + ' / 14：いちばんにぎやかなのは？ いちばん静かなのは？', 36, 124, INK, 15);
  t.bl.forEach((i, k) => { let x = x0 + k * gapx, b = i === t.a[0], w = i === t.a[1]; if (b || w) { noFill(); stroke(...(b ? SHU : AIC)); strokeWeight(7); circle(x, y, s + 12); } monAt(i, x, y, s); if (b) note('いちばん', x, y + s / 2 + 30, SHU, 17, CENTER); if (w) note('びり', x, y + s / 2 + 30, AIC, 17, CENTER); if (!b && !w) note(MONN[i], x, y + s / 2 + 28, DIMC, 14, CENTER); });
  // ---- 左下：14 組の表
  let ty = y + s / 2 + 76, cw = Math.min(41, (4 * gapx) / 15), rh = Math.min(29, (height - ty - 92) / 8); note('14 組の作り方（縦が 1 組）', 36, ty - 14, INK, 14);
  plan6.forEach((bl, k) => { let x = 76 + (k + 0.5) * cw; if (k === t.k) { noStroke(); fill(...KIN, 60); rect(x - cw / 2, ty - 4, cw, 8 * rh + 8, 4); } for (let i = 0; i < 8; i++) { let yy = ty + (i + 0.5) * rh; if (bl.includes(i)) monAt(i, x, yy, Math.min(rh, cw) * 0.94); else { noStroke(); fill(...LINEC); circle(x, yy, 4); } } });
  for (let i = 0; i < 8; i++) note(MONN[i], 50, ty + (i + 0.5) * rh + 5, DIMC, 13);
  note('どの行も 7 つ（どの模様も 7 回）。どの 2 行をとっても、いっしょに入る組は 3 つ', 36, ty + 8 * rh + 26, DIMC, 13);
  // ---- 右：数え上げの点数
  let c = countBW(dat6.slice(0, at6 + 1), 8), sc = scoreBW(c), gx = x0 + 4 * gapx - s / 2 + 36, gw = width - gx - 36, v = MONS.map(livelyOf), ord = v.map((_, i) => i).sort((a, b) => sc[b] - sc[a] || a - b), mx = gx + 74 + (gw - 74) / 2, hw = (gw - 74) / 2, rh2 = Math.min(56, (height - 330) / 8);
  note('ここまでの ' + (at6 + 1) + ' 問（' + (t.p + 1) + ' 人め）の点数', gx, 124, INK, 15); note('びり', mx - hw, 150, AIC, 13); note('いちばん', mx + hw, 150, SHU, 13, RIGHT);
  ord.forEach((i, k) => {
    let yy = 164 + (k + 0.5) * rh2, u = hw / Math.max(1, c.seen[i]); monAt(i, gx + 24, yy, rh2 * 0.88); note(MONN[i], gx + 54, yy + 5, INK, 13); noStroke(); fill(...SHU, 60); rect(mx, yy - rh2 * 0.3, c.best[i] * u, rh2 * 0.6); fill(...AIC, 60); rect(mx - c.worst[i] * u, yy - rh2 * 0.3, c.worst[i] * u, rh2 * 0.6);
    fill(...(sc[i] >= 0 ? SHU : AIC)); rect(Math.min(mx, mx + sc[i] * hw), yy - 5, Math.abs(sc[i] * hw), 10); note(fmtN(sc[i], 2), sc[i] >= 0 ? mx - 8 : mx + 8, yy + 5, INK, 13, sc[i] >= 0 ? RIGHT : LEFT);
  });
  stroke(...INK); strokeWeight(1.5); line(mx, 158, mx, 164 + 8 * rh2);
  let by = 164 + 8 * rh2 + 30; note('仕込んだ順番との順位相関 ' + fmtN(spearman(sc, v), 2), gx, by, SHU, 18); note('点数の合計はいつも 0（どの問いでも、いちばんとびりが 1 つずつ）', gx, by + 26, DIMC, 13);
  note('1 つの問いで分かる上下：いちばん > ほか 3 つ、ほか 2 つ > びり = 5 組', gx, by + 48, DIMC, 13); note('分からないのは、まん中の 2 つどうし（1 組）だけ', gx, by + 68, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') run6 = !run6;
  if (key === RIGHT_ARROW) { run6 = false; at6 = Math.min(dat6.length - 1, at6 + 1); }
  if (key === LEFT_ARROW) { run6 = false; at6 = Math.max(0, at6 - 1); }
  if (key === UP_ARROW) { sd6 = Math.min(3, Math.round(sd6 * 5 + 1) / 5); rebuild6(); }
  if (key === DOWN_ARROW) { sd6 = Math.max(0, Math.round(sd6 * 5 - 1) / 5); rebuild6(); }
  if (key === 'n' || key === 'N') { seed6++; rebuild6(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('best_worst', 'png');
  return false;
}

// やってみよう
// 1. ← → で 1 問ずつ進めよう。1 人ぶん（14 問）で、順番はどのくらい正しい？
// 2. ばらつきを大きくすると、何人ぶんで順位相関が 0.9 をこえる？
// 3. 8 つを全部並べてもらうのと、4 つから 2 つ選ぶのを 14 回。どちらが楽で、どちらが正確そう？
// 4. ★ blocks6 の 14 組のうち 7 組だけを使うと、どの模様も同じ回数になる？（a ごとの片方だけでは、かたよる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(606);
  let bs = blocks6(), it = new Array(8).fill(0), pr = winZero(8); for (let b of bs) for (let i of b) { it[i]++; for (let j of b) if (i !== j) pr[i][j]++; }
  check('14 組は 4 つずつで、どの模様も 7 回、どの 2 つもいっしょに 3 回（56 = 8 × 7、84 = 28 × 3）', bs.length === 14 && bs.every((b) => b.length === 4) && it.every((q) => q === 7) && pr.every((r, i) => r.every((q, j) => q === (i === j ? 0 : 3))));
  let v = MONS.map(livelyOf), tr = simBW(v, 0, 1), c = countBW(tr, 8), s = scoreBW(c), sum = sumOf(s.map((q, i) => q * c.seen[i]));
  check('ばらつきがなければ、1 人ぶん（14 問）の数え上げだけで、仕込んだ順番がそのまま出る（同点なし）', near(spearman(s, v), 1, 1e-9) && new Set(s.map((q) => fmtN(q, 6))).size === 8);
  check('（いちばん − びり）の合計は 0、点数は −1〜1、いちばんにぎやかな模様は +1', near(sum, 0) && s.every((q) => q >= -1 && q <= 1) && near(Math.max(...s), 1));
  let known = 0, all4 = []; for (let a = 0; a < 256; a++) { let u = [a & 3, (a >> 2) & 3, (a >> 4) & 3, (a >> 6) & 3]; if (new Set(u).size === 4 && u[0] === 3 && u[3] === 0) all4.push(u); }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (new Set(all4.map((u) => u[i] > u[j])).size === 1) known++;      // いちばん = 0 番、びり = 3 番に合う並び方を全部作り、どの並びでも上下が同じ組を数える
  check('1 つの問いで決まる上下は、6 組のうち 5 組', known === 5 && all4.length === 2);
  let f = [], g = []; for (let k = 0; k < 40; k++) { f.push(spearman(scoreBW(countBW(simBW(v, 1.5, 1), 8)), v)); g.push(spearman(scoreBW(countBW(simBW(v, 1.5, 12), 8)), v)); }
  check('ばらつき 1.5 でも、人数を増やすと順番が正しくなる（1 人 ' + fmtN(meanOf(f), 2) + ' → 12 人 ' + fmtN(meanOf(g), 2) + '）', meanOf(g) > meanOf(f) + 0.05 && meanOf(g) > 0.93);
  let z = simBW(v.map(() => 0), 1, 300), cz = countBW(z, 8); check('全部同じ印象なら、点数はどれも 0 に近い（300 人で ±0.08）', scoreBW(cz).every((q) => near(q, 0, 0.08)));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine() + '　合成の評価データ', width - 24, height - 12, selfTestResults.every((r) => r.ok) ? OKC : BADC, 13, RIGHT); }
