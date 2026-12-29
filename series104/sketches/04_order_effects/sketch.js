// ============================================
// 04 見せる順番 ─ 点数は、すぐ前に見たものに引きずられる。前とのちがいが大げさになる「対比」と、前のものに近づく「同化」。
// 模型：点数 = 本当の値 + c ×（本当の値 − 前の値）+ d ×（何番めか）+ ばらつき　（c > 0 が対比、c < 0 が同化。この教材で決めた模型）
// 順番を釣り合わせる：ラテン方格は「どの模様も、どの順番にも 1 回ずつ」。ウィリアムズ計画は、さらに「どの模様の直前にも、ほかの模様が 1 回ずつ」
// 1 全員同じ順番　2 でたらめ　3 ずらすだけのラテン方格　4 ウィリアムズ計画　↑↓ c　← → d　N 別の評価者　R 最初から　S 画像を保存
// ============================================

const PLAN4 = ['全員同じ順番', '1 人ずつでたらめ', 'ずらすだけのラテン方格', 'ウィリアムズ計画'];
const N4 = 8, REP4 = 3, SD4 = 0.5;       // 模様の数、同じ順番を見る人の数、★ ばらつき
const FIXED4 = [5, 6, 0, 4, 2, 1, 3, 7];     // 「全員同じ順番」のときの順番（静かなものと にぎやかなものが交互）
let plan4 = 0, car4 = 0.4, tre4 = 0, seed4 = 4, dat4 = null, clk4 = 0, auto4 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { plan4 = 0; car4 = 0.4; tre4 = 0; seed4 = 4; clk4 = 0; auto4 = 0; rebuild4(); }
function planRows(p, seed) {             // 8 人ぶんの順番の表
  if (p === 0) return FIXED4.map(() => FIXED4.slice());
  if (p === 1) { rngPush(seed * 17); let o = FIXED4.map(() => shuffled(FIXED4)); rngPop(); return o; }
  if (p === 2) return FIXED4.map((_, s) => FIXED4.map((_, t) => FIXED4[(t + s) % N4]));
  return williamsRows(N4).map((r) => r.map((i) => FIXED4[i]));
}
function runPlan(rows, v, c, d, sd, rep) {       // 模様ごとの平均点（0 がまん中の連続の点数）
  let n = v.length, s = new Array(n).fill(0), m = new Array(n).fill(0);
  for (let q = 0; q < rep; q++) for (let r of rows) r.forEach((i, t) => { s[i] += v[i] + (t ? c * (v[i] - v[r[t - 1]]) : 0) + d * (t - (n - 1) / 2) + (sd ? sd * randn() : 0); m[i]++; });
  return s.map((q, i) => q / m[i]);
}
function prevCount(rows, n) { let o = winZero(n); for (let r of rows) for (let t = 1; t < r.length; t++) o[r[t]][r[t - 1]]++; return o; }       // [模様][直前の模様] の回数
function warpOf(est, v) {                // ゆがみ：平均をそろえ、いちばん合う倍率をかけたあとに残るずれ（2 乗平均の平方根）
  let a = centred(est), b = centred(v), sab = 0, sbb = 0; a.forEach((q, i) => { sab += q * b[i]; sbb += b[i] * b[i]; }); let k = sab / sbb; return { k, e: Math.sqrt(meanOf(a.map((q, i) => (q - k * b[i]) ** 2))) };
}
function rebuild4() { let v = MONS.map(livelyOf), rows = planRows(plan4, seed4); rngPush(seed4 * 101 + plan4); dat4 = { rows, v, est: runPlan(rows, v, car4, tre4, SD4, REP4), pure: runPlan(rows, v, car4, tre4, 0, 1), prev: prevCount(rows, N4) }; rngPop(); }

function draw() {
  paperBg();
  hudTitle('見せる順番：前の模様に引きずられるのを、順番の設計で打ち消す', '1〜4 順番の決め方（' + PLAN4[plan4] + '）　↑↓ 前の影響 c（' + fmtN(car4, 1) + (car4 > 0 ? ' 対比' : car4 < 0 ? ' 同化' : ' なし') + '）　← → 後半ほど上がる d（' + fmtN(tre4, 2) + '）　N 別の評価者　R 最初から　S 画像を保存');
  let dt = Math.min(deltaTime, 100) / 1000; clk4 += dt; auto4 += dt; if (auto4 > 8) { auto4 = 0; plan4 = (plan4 + 1) % 4; rebuild4(); }
  // ---- 左：順番の表（行 = 人、列 = 何番め）
  let x0 = 84, cw = Math.min(58, (width * 0.44 - x0) / 8, (height - 260) / 8), y0 = 158, cur = Math.floor(clk4 / 0.28) % 64, cr = Math.floor(cur / 8), cc = cur % 8;
  note('順番の表：横が 1 人の見る順番（1 行を ' + REP4 + ' 人が受けもつ）', 36, 122, INK, 14);
  for (let t = 0; t < 8; t++) note(t + 1 + '', x0 + (t + 0.5) * cw, y0 - 8, DIMC, 12, CENTER);
  dat4.rows.forEach((r, i) => { note('人 ' + (i + 1), 36, y0 + (i + 0.5) * cw + 5, i === cr ? SHU : DIMC, 12); r.forEach((k, t) => { let x = x0 + (t + 0.5) * cw, y = y0 + (i + 0.5) * cw; if (i === cr && (t === cc || t === cc - 1)) { noStroke(); fill(...(t === cc ? SHU : KIN), t === cc ? 90 : 70); rect(x - cw / 2, y - cw / 2, cw, cw, 5); } monAt(k, x, y, cw * 0.86); }); });
  let by = y0 + 8 * cw + 28, now = dat4.rows[cr][cc], pv = cc ? dat4.rows[cr][cc - 1] : -1;
  note(pv < 0 ? '最初の模様 ' + MONN[now] + '：前の影響はない' : '模様 ' + MONN[now] + ' の点数は、直前の ' + MONN[pv] + ' のせいで ' + (car4 * (dat4.v[now] - dat4.v[pv]) >= 0 ? '+' : '') + fmtN(car4 * (dat4.v[now] - dat4.v[pv]), 2), 36, by, INK, 15);
  // ---- 右上：直前に何があったか
  let hx = x0 + 8 * cw + 92, hs = Math.min(23, (width - hx - 40) / 22), hy = 178; note('直前にあった模様（回数）', hx - 24, 122, INK, 14);
  for (let i = 0; i < 8; i++) { monAt(i, hx + (i + 0.5) * hs, hy - 15, hs * 0.9); monAt(i, hx - 13, hy + (i + 0.5) * hs, hs * 0.9); for (let j = 0; j < 8; j++) { let q = dat4.prev[i][j]; stroke(...LINEC); strokeWeight(1); fill(...mixCol(PANEL, SHU, i === j ? 0 : clampv(q / 4, 0, 1))); rect(hx + j * hs, hy + i * hs, hs, hs); if (i !== j) note(q + '', hx + (j + 0.5) * hs, hy + (i + 0.5) * hs + 4, q > 2 ? PANEL : INK, 11, CENTER); } }
  let same = dat4.prev.every((r, i) => r.every((q, j) => i === j || q === 1)), tx = hx + 8 * hs + 24; note(same ? 'どの組も 1 回ずつ' : 'かたよっている', tx, hy + 20, same ? MATSU : SHU, 16); note('横：直前の模様', tx, hy + 50, DIMC, 12); note('縦：点をつける模様', tx, hy + 68, DIMC, 12);
  let pos = [0, 1, 2, 3, 4, 5, 6, 7].every((t) => new Set(dat4.rows.map((r) => r[t])).size === 8); note(pos ? 'どの模様も、どの順番に' : 'いつも同じような順番に', tx, hy + 98, pos ? MATSU : SHU, 13); note(pos ? '1 回ずつ出る' : '出る模様がある', tx, hy + 116, pos ? MATSU : SHU, 13);
  // ---- 右下：本当の値と、平均点
  let w = warpOf(dat4.pure, dat4.v), g = { x: hx - 24, y: 430, w: width - hx - 20, h: Math.max(150, height - 430 - 124), x0: -2.7, x1: 2.9, y0: -4, y1: 4 };
  plotAxes(g, '本当の にぎやかさ', '平均点（' + 8 * REP4 + ' 人）', [-2, -1, 0, 1, 2], [-4, -2, 0, 2, 4]);
  stroke(...LINEC); strokeWeight(2); line(gX(g, -2.6), gY(g, -2.6), gX(g, 2.8), gY(g, 2.8)); let mv = meanOf(dat4.v), mp = meanOf(dat4.pure); drawingContext.setLineDash([6, 5]); stroke(...AIC); line(gX(g, -2.6), gY(g, mp + w.k * (-2.6 - mv)), gX(g, 2.8), gY(g, mp + w.k * (2.8 - mv))); drawingContext.setLineDash([]);
  dat4.v.forEach((v, i) => monAt(i, gX(g, v), gY(g, dat4.est[i]), 30));
  note('灰：影響なし　藍の点線：いちばん合う直線（傾き ' + fmtN(w.k, 2) + '）', g.x, g.y + g.h + 52, DIMC, 12);
  note('直線からのゆがみ ' + fmtN(w.e, 2) + (w.e < 1e-9 ? '：順番も間隔の比も正しい' : '：模様どうしの関係がくずれる') + '（ばらつきを除いた値）', g.x, g.y + g.h + 74, w.e < 1e-9 ? MATSU : SHU, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') { plan4 = +key - 1; auto4 = -60; rebuild4(); }
  if (key === UP_ARROW) { car4 = Math.min(0.8, Math.round(car4 * 10 + 1) / 10); rebuild4(); }
  if (key === DOWN_ARROW) { car4 = Math.max(-0.8, Math.round(car4 * 10 - 1) / 10); rebuild4(); }
  if (key === RIGHT_ARROW) { tre4 = Math.min(0.4, Math.round(tre4 * 20 + 1) / 20); rebuild4(); }
  if (key === LEFT_ARROW) { tre4 = Math.max(-0.4, Math.round(tre4 * 20 - 1) / 20); rebuild4(); }
  if (key === 'n' || key === 'N') { seed4++; rebuild4(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('order_effects', 'png');
  return false;
}

// やってみよう
// 1. 1 → 3 → 4 と切りかえて、「直前にあった模様」の表をくらべよう。3 は何がかたよっている？
// 2. 4 では、藍の点線の傾きが 1 からずれている。それでも「ゆがみ 0」なのはなぜ？
// 3. ↓ で c をマイナス（同化）にすると、4 の傾きはどうなる？
// 4. → で後半ほど点が上がるようにすると、1 と 3 と 4 のどれが強い？ ★ FIXED4 の順番も変えてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okW = [4, 6, 8, 10].every((n) => { let r = williamsRows(n), c = prevCount(r, n); return r.length === n && r.every((q) => new Set(q).size === n) && r[0].every((_, t) => new Set(r.map((q) => q[t])).size === n) && c.every((q, i) => q.every((v, j) => v === (i === j ? 0 : 1))); });
  check('ウィリアムズ計画（n = 4・6・8・10）：どの順番にも 1 回ずつ、となり合う組もちょうど 1 回ずつ', okW);
  let r5 = williamsRows(5), c5 = prevCount(r5, 5); check('n が奇数（5）のときは 2n 行で、どちらも 2 回ずつ', r5.length === 10 && c5.every((q, i) => q.every((v, j) => v === (i === j ? 0 : 2))) && r5[0].every((_, t) => [0, 1, 2, 3, 4].every((i) => r5.filter((q) => q[t] === i).length === 2)));
  let v = MONS.map(livelyOf), m = meanOf(v), y = runPlan(planRows(3, 1), v, 0.5, 0.2, 0, 1);
  check('ウィリアムズ計画なら、前の影響は消えないが、全部の模様で同じ「平均から 1 + c 倍」になる：y = v + c·(v − 平均)', y.every((q, i) => near(q, v[i] + 0.5 * (v[i] - m), 1e-9)));
  let lat = runPlan(planRows(2, 1), v, 0.5, 0, 0, 1), pr = FIXED4.map((k, t) => [k, FIXED4[(t + 7) % 8]]); check('ずらすだけのラテン方格では、直前がいつも同じ模様なので、y = v + c·(7/8)·(v − 前の模様) とゆがむ', pr.every(([k, p]) => near(lat[k], v[k] + 0.5 * (7 / 8) * (v[k] - v[p]), 1e-9)) && warpOf(lat, v).e > 0.05);
  let w0 = warpOf(runPlan(planRows(0, 1), v, 0.4, 0, 0, 1), v).e, w3 = warpOf(runPlan(planRows(3, 1), v, 0.4, 0, 0, 1), v).e; check('ゆがみは、全員同じ順番（' + fmtN(w0, 2) + '）で大きく、ウィリアムズ計画で 0', w0 > 0.1 && near(w3, 0, 1e-9));
  check('影響もばらつきもなければ、どの順番でも平均点は本当の値', [0, 1, 2, 3].every((p) => runPlan(planRows(p, 3), v, 0, 0, 0, 1).every((q, i) => near(q, v[i], 1e-9))));
  reportSelfTest();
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
// ---- 釣り合った並べ方
function williamsRows(n) {             // ウィリアムズ計画：n が偶数なら n 行、奇数なら逆順も足して 2n 行
  let f = [0], lo = 1, hi = n - 1; while (f.length < n) { f.push(lo++); if (f.length < n) f.push(hi--); }
  let o = []; for (let s = 0; s < n; s++) o.push(f.map((x) => (x + s) % n));
  if (n % 2) for (let s = 0; s < n; s++) o.push(f.map((x) => (x + s) % n).reverse());
  return o;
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
