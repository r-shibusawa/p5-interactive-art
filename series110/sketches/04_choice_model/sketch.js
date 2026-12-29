// ============================================
// 04 選ぶ行動から価値を（多項ロジット）─ 点数は聞かない。3 つのランプから 1 つ選んでもらう記録だけから、部品の価値を見積もる。
// 模型：それぞれのランプの「ひかれ度」= 部品の価値の合計 + その場のゆらぎ。いちばん高いものを選ぶ → 選ぶ確率 = e^(価値) ÷ Σ e^(価値)
// 記録がいちばん起こりやすくなる価値をさがす（最尤推定。ニュートン法）。対数尤度は山が 1 つだけなので、頂上は 1 つに決まる。
// 限界：この模型では、2 つのランプの「選ばれやすさの比」は、ほかに何が並んでいても変わらない（IIA）。そっくりなランプを足すと、これがおかしくなる。
// M 見積もる／似たものを足す　↑↓ 記録の数　← →（足す画面）そっくりさ　スペース 別の記録　A 自動　R 最初から　S 画像を保存
// ============================================

const CM = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['かさの色', ['生成り', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']]];
const PLANTM = [[0.7, 0.1, -0.8], [0.2, 0.5, -0.7], [0.9, 0, -0.9]];   // ★ 植えた価値（この教材で決めた模型）。項目ごとの合計は 0
const MAXN = 1200, NSET = [30, 100, 300, 600, 1200];                   // 記録の数
let mode4 = 0, n4 = 30, seed4 = 1, log4 = [], fit4 = null, show4 = null, trail4 = [], lam4 = 1, clock4 = 0, autoOn = true, page4 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart4(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart4() { mode4 = 0; seed4 = 1; lam4 = 1; clock4 = 0; page4 = 0; autoOn = true; begin4(); }
function begin4() { log4 = makeChoices(PLANTM, MAXN, 400 + seed4); trail4 = []; setN(30); show4 = fit4.pw.map((r) => r.slice()); }
function setN(n) { n4 = n; fit4 = fitMnl(log4.slice(0, n4), 30); let e = far4(fit4.pw, PLANTM); trail4 = trail4.filter((t) => t[0] < n4); trail4.push([n4, e]); }
function far4(a, b) { let s = 0, c = 0; a.forEach((r, i) => r.forEach((v, j) => { s += (v - b[i][j]) ** 2; c++; })); return Math.sqrt(s / c); }
function soft(vs) { let m = Math.max(...vs), e = vs.map((v) => Math.exp(v - m)), t = sumOf(e); return e.map((v) => v / t); }          // 価値 → 選ぶ確率
function makeChoices(pw, n, seed) {        // 合成の記録：3 つの別々のランプを見せ、確率 soft(価値) で 1 つ選ぶ
  rngPush(seed); let out = []; while (out.length < n) { let ds = [0, 1, 2].map(() => [rndInt(3), rndInt(3), rndInt(3)]); if (new Set(ds.map((d) => d.join())).size < 3) continue; let p = soft(ds.map((d) => sumParts(pw, d))), r = rnd(), c = r < p[0] ? 0 : r < p[0] + p[1] ? 1 : 2; out.push({ ds, c }); } rngPop(); return out;
}
function dum(d) { return [d[0] === 1, d[0] === 2, d[1] === 1, d[1] === 2, d[2] === 1, d[2] === 2].map((v) => (v ? 1 : 0)); }        // 0 番の種類を基準（価値 0）にした 6 個の列
function slopeOf(rec, b) {                 // 対数尤度と、その傾き・曲がり（−2 階微分）
  let g = new Array(6).fill(0), H = g.map(() => new Array(6).fill(0)), ll = 0;
  for (let { xs, c } of rec) { let v = xs.map((x) => x.reduce((s, q, i) => s + q * b[i], 0)), p = soft(v), m = new Array(6).fill(0); ll += Math.log(p[c]); xs.forEach((x, k) => x.forEach((q, i) => (m[i] += p[k] * q))); for (let i = 0; i < 6; i++) { g[i] += xs[c][i] - m[i]; for (let j = 0; j <= i; j++) { let s = 0; for (let k = 0; k < 3; k++) s += p[k] * xs[k][i] * xs[k][j]; H[i][j] += s - m[i] * m[j]; } } }
  for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) H[j][i] = H[i][j]; return { ll, g, H };
}
function fitMnl(rows, iters) {             // ニュートン法：b ← b + H⁻¹ g。上がらないときは歩幅を半分に
  let rec = rows.map((r) => ({ xs: r.ds.map(dum), c: r.c })), b = new Array(6).fill(0), s = slopeOf(rec, b), it = 0;
  for (; it < iters; it++) { if (Math.max(...s.g.map(Math.abs)) < 1e-9 * rec.length) break; let d = solveLin(s.H.map((r, i) => r.map((v, j) => v + (i === j ? 1e-9 : 0))), s.g); if (!d) break; let t = 1, nb, ns; do { nb = b.map((v, i) => clampv(v + t * d[i], -8, 8)); ns = slopeOf(rec, nb); t /= 2; } while (ns.ll < s.ll - 1e-12 && t > 1e-6); b = nb; s = ns; }
  let pw = [[0, b[0], b[1]], [0, b[2], b[3]], [0, b[4], b[5]]].map((r) => { let m = meanOf(r); return r.map((v) => v - m); }); return { b, pw, ll: s.ll, g: s.g, rec, it };
}
function nested(vA, vB, lam) { let S = 2 * Math.exp(vA / lam), a = Math.pow(S, lam), b = Math.exp(vB); return [a / (a + b) / 2, a / (a + b) / 2, b / (a + b)]; }   // そっくりな A と A' を 1 つの「なかま」にまとめる模型。lam = 1 なら多項ロジット、0 に近いほど「同じもの」扱い
function lamp4(d) { return lampOfD([d[0], 1, [0, 2, 3][d[1]], d[2], 1, 1]); }

function draw() {
  hudTitle(mode4 ? '選ぶ行動から価値を：そっくりなものを足すと？' : '選ぶ行動から、部品の価値を（多項ロジット）', 'M 画面（' + (mode4 ? '似たものを足す' : '見積もる') + '）　' + (mode4 ? '← → そっくりさ' : '↑↓ 記録の数（' + n4 + '）　スペース 別の記録') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock4 += secStep(); if (autoOn) auto4(); if (mode4) drawClone(); else drawFit4(); footNote('合成の選択の記録。価値は、この教材で決めた模型'); drawSelfTest();
}
function auto4() { if (mode4) { lam4 = 0.02 + 0.98 * (0.5 + 0.5 * Math.cos(clock4 * 0.7)); if (clock4 > 14) { clock4 = 0; mode4 = 0; seed4++; begin4(); } } else if (clock4 > 0.32) { clock4 = 0; if (n4 < 600) setN(Math.min(MAXN, n4 + Math.max(6, Math.round(n4 * 0.09)))); else if (++page4 > 12) { page4 = 0; mode4 = 1; } } }
function drawFit4() {
  let k = 1 - Math.exp(-secStep() * 6); show4 = show4.map((r, i) => r.map((v, j) => v + (fit4.pw[i][j] - v) * k)); let w1 = width * 0.5, y = 128, h = height * 0.4, rec = log4[n4 - 1], cw = w1 / 3, p = soft(rec.ds.map((d) => sumParts(fit4.pw, d)));
  note(n4 + ' 回目：どれがほしい？', 32, y - 10, INK, 15); wallBox(32, y, w1, h, y + h - 54, () => rec.ds.forEach((d, i) => drawLamp(lamp4(d), 32 + (i + 0.5) * cw, y + h - 36, Math.min(cw * 1.05, h * 0.72), false, i === rec.c ? 1 : 0.55)));
  frameSel(32 + rec.c * cw + 6, y + 6, cw - 12, h - 12, GLOWC, 3); rec.ds.forEach((d, i) => { note((i === rec.c ? '選んだ ✓' : ''), 32 + (i + 0.5) * cw, y + 30, GLOWC, 16, CENTER); note('模型の確率 ' + fmtN(100 * p[i], 0) + ' %', 32 + (i + 0.5) * cw, y + h - 10, INK, 14, CENTER); });
  let y2 = y + h + 46, g = { x: 74, y: y2, w: w1 - 42, h: height - y2 - 76, x0: Math.log10(25), x1: Math.log10(MAXN), y0: 0, y1: 0.6 }; boardBox(g.x, g.y, g.w, g.h); note('植えた価値とのずれ（記録がふえるほど小さくなる）', g.x, g.y - 10, INK, 15); for (let n of NSET) note(n, gX(g, Math.log10(n)), g.y + g.h + 18, DIMC, 12, CENTER); note('記録の数', g.x + g.w, g.y + g.h + 34, DIMC, 13, RIGHT); note('0', g.x - 6, g.y + g.h, DIMC, 12, RIGHT); note('0.6', g.x - 6, g.y + 10, DIMC, 12, RIGHT);
  stroke(...GLOWC); strokeWeight(2.5); polyline(trail4.map(([n, e]) => [gX(g, Math.log10(n)), gY(g, e)])); let q = trail4[trail4.length - 1]; noStroke(); fill(...GLOWC); circle(gX(g, Math.log10(q[0])), gY(g, q[1]), 11); note(fmtN(q[1], 2), gX(g, Math.log10(q[0])) - 12, gY(g, q[1]) - 12, INK, 15, CENTER);
  let x = 32 + w1 + 36, w = width - x - 32, st = Math.min(36, (height - 330) / 9), yy = y, zx = x + 92 + (w - 100) / 2, U = (w - 116) / 2 / 1.6; note('記録から見積もった部品の価値', x, y - 10, INK, 15);
  CM.forEach(([n, lv], i) => { let hh = 3 * st + 8; boardBox(x, yy, w, hh); stroke(...RIMC); line(zx, yy + 3, zx, yy + hh - 3); note(n, x + w - 8, yy + 16, DIMC, 12, RIGHT); lv.forEach((t, j) => { let cy = yy + 4 + (j + 0.5) * st, v = clampv(show4[i][j], -1.6, 1.6); note(t, x + 86, cy + 5, INK, 14, RIGHT); barH(zx, cy - st * 0.28, v * U, st * 0.56, v > 0 ? GLOWC : MISTC); stroke(...CLAYC); strokeWeight(3); let q2 = zx + PLANTM[i][j] * U; line(q2, cy - st * 0.4, q2, cy + st * 0.4); }); yy += hh + 10; });
  note('■ 見積もり', x, yy + 12, GLOWC, 13); note('┃ 植えた価値', x + 96, yy + 12, CLAYC, 13); note('対数尤度 ' + fmtN(fit4.ll, 1) + '（でたらめに選ぶなら ' + fmtN(n4 * Math.log(1 / 3), 1) + '）', x, yy + 42, INK, 15); para('頂上では傾きが 0。ニュートン法は ' + fit4.it + ' 歩で着いた。決まるのは価値の「差」だけなので、項目の中の平均を 0 にそろえてくらべる', x, yy + 66, w, DIMC, 13);
  let y3 = yy + 116, h3 = height - 52 - y3; if (h3 > 100) { wallBox(x, y3, w, h3, y3 + h3 - 34, () => { let q3 = []; for (let i = 0; i < 27; i++) q3.push([Math.floor(i / 9), Math.floor(i / 3) % 3, i % 3]); q3.sort((a, b) => sumParts(fit4.pw, b) - sumParts(fit4.pw, a)).slice(0, 5).forEach((d, i) => stampLamp(lamp4(d), x + ((i + 0.5) * w) / 5, y3 + h3 - 24, Math.min(w / 5, h3 * 0.72))); }); note('価値の合計が高い順（27 通りの上から 5 つ）', x + 10, y3 + 18, INK, 13); }
}
function drawClone() {
  let dA = [0, 0, 0], dB = [2, 2, 2], y = 128, h = height * 0.36, w = (width - 96) / 2; note('はじめは 2 つ：A と B', 32, y - 10, INK, 15); note('A とそっくりな A′ を足す（色がほんの少しちがう）', 64 + w, y - 10, INK, 15); let twin = lamp4(dA); twin.col = mixCol(SHADEC[0], [196, 92, 58], 0.55 * lam4);
  wallBox(32, y, w, h, y + h - 54, () => { drawLamp(lamp4(dA), 32 + w * 0.3, y + h - 36, h * 0.7); drawLamp(lamp4(dB), 32 + w * 0.7, y + h - 36, h * 0.7); }); wallBox(64 + w, y, w, h, y + h - 54, () => { drawLamp(lamp4(dA), 64 + w * 1.18, y + h - 36, h * 0.7); drawLamp(twin, 64 + w * 1.5, y + h - 36, h * 0.7); drawLamp(lamp4(dB), 64 + w * 1.82, y + h - 36, h * 0.7); });
  let bar = (x, yy, ww, ps, names, cols) => { let xx = x; ps.forEach((p, i) => { noStroke(); fill(...cols[i]); rect(xx, yy, p * ww - 2, 40, 4); note(names[i] + ' ' + fmtN(100 * p, 0) + ' %', xx + (p * ww) / 2, yy + 26, WALNUT, 16, CENTER); xx += p * ww; }); }, y2 = y + h + 46, c3 = [GLOWC, mixCol(GLOWC, CLAYC, 0.5), MISTC];
  note('選ばれる割合（A と B の価値は同じ、とする）', 32, y2 - 12, INK, 15); bar(32, y2, w, soft([0, 0]), ['A', 'B'], [GLOWC, MISTC]); note('多項ロジットの予言', 64 + w, y2 - 12, INK, 15); bar(64 + w, y2, w, soft([0, 0, 0]), ['A', 'A′', 'B'], c3); note('そっくりさを考えに入れた模型（同じなかまの A と A′ は、ゆらぎを分けあう）', 64 + w, y2 + 74, INK, 15); let q = nested(0, 0, lam4); bar(64 + w, y2 + 86, w, q, ['A', 'A′', 'B'], c3);
  note('A と B の比', 32, y2 + 74, DIMC, 14); note('多項ロジット：何を足しても 1 : 1 のまま（IIA）', 32, y2 + 100, INK, 16); note('なかま模型：1 : ' + fmtN(q[2] / q[0], 2) + ' に変わる', 32, y2 + 126, GLOWC, 16);
  note('ちがうもの', 64 + w, y2 + 166, DIMC, 13); note('そっくり', 64 + 2 * w, y2 + 166, DIMC, 13, RIGHT); stroke(...RIMC); strokeWeight(4); line(150 + w, y2 + 161, 2 * w - 4, y2 + 161); noStroke(); fill(...GLOWC); circle(150 + w + (w - 154) * (1 - lam4), y2 + 161, 14);
  para('そっくりなものが増えただけなのに、多項ロジットは B の割合まで 50 % から 33 % へへらしてしまう。本当に取り合うのは A と A′ のはず。似たものを並べる場面では、似ていることを模型に入れる', 32, y2 + 166, w, DIMC, 14);
}
function keyPressed() {
  if (key === 'm' || key === 'M') { mode4 = 1 - mode4; autoOn = false; if (mode4) lam4 = 0.05; }
  if (key === UP_ARROW || key === DOWN_ARROW) { let i = NSET.findIndex((n) => n >= n4); if (i < 0) i = 4; if (key === UP_ARROW) i = NSET[i] === n4 ? i + 1 : i; else i--; mode4 = 0; autoOn = false; setN(NSET[clampv(i, 0, 4)]); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { mode4 = 1; autoOn = false; lam4 = clampv(lam4 + (key === RIGHT_ARROW ? -0.07 : 0.07), 0.02, 1); }
  if (key === ' ') { seed4++; mode4 = 0; autoOn = false; let n = n4; log4 = makeChoices(PLANTM, MAXN, 400 + seed4); trail4 = []; setN(n); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock4 = 0; }
  if (key === 'r' || key === 'R') restart4();
  if (key === 's' || key === 'S') saveCanvas('choice_model', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で記録を 30 回と 1200 回にして、棒と ┃ のずれをくらべよう
// 2. スペースで別の 30 回にすると、価値はどれくらい変わる？
// 3. M の画面で → を押し、A′ を A とそっくりにしていくと、B の割合はどうなる？　どちらの模型が自然？
// 4. ★ PLANTM の光の色を全部 0 にすると、記録からそれが読みとれる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(4); let ok = true; for (let i = 0; i < 50; i++) { let v = [3 * randn(), 3 * randn(), 3 * randn()], p = soft(v), q = soft(v.slice(0, 2)); if (!near(sumOf(p), 1, 1e-12) || p.some((x) => x < 0) || Math.abs(Math.log(p[0] / p[1]) - (v[0] - v[1])) > 1e-9 || Math.abs(Math.log(q[0] / q[1]) - (v[0] - v[1])) > 1e-9) ok = false; } rngPop(); check('選ぶ確率の合計は 1。2 つの比は e^(価値の差) で、3 つめがあってもなくても同じ（IIA）', ok);
  let L = makeChoices(PLANTM, MAXN, 444), f = fitMnl(L, 30), mx = Math.max(...f.pw.map((r, i) => Math.max(...r.map((v, j) => Math.abs(v - PLANTM[i][j]))))); check('頂上で、対数尤度の傾きは 0（1 件あたり 1e-8 以内）', f.g.every((v) => Math.abs(v) < 1e-8 * MAXN) && f.it < 20);
  check(MAXN + ' 回の記録から、植えた価値が 0.2 以内で戻る（最大のずれ ' + fmtN(mx, 2) + '）', mx < 0.2 && mx > 0);
  rngPush(5); let rec = f.rec.slice(0, 300), con = true, low = true; for (let i = 0; i < 12; i++) { let a = f.b.map(() => 1.5 * randn()), b = f.b.map(() => 1.5 * randn()), m = a.map((v, k) => (v + b[k]) / 2); if (slopeOf(rec, m).ll < (slopeOf(rec, a).ll + slopeOf(rec, b).ll) / 2 - 1e-9) con = false; if (slopeOf(f.rec, f.b.map((v) => v + 0.2 * randn())).ll >= f.ll) low = false; } rngPop(); check('対数尤度は上にふくらんだ形（まん中 ≧ 両はしの平均）', con); check('頂上から少しずらすと、どの向きでも対数尤度は下がる', low);
  let e1 = 0, e2 = 0; for (let s = 0; s < 8; s++) { let q = makeChoices(PLANTM, 400, 600 + s); e1 += far4(fitMnl(q.slice(0, 50), 30).pw, PLANTM) / 8; e2 += far4(fitMnl(q, 30).pw, PLANTM) / 8; } check('記録が 8 倍なら、ずれは平均で半分以下（' + fmtN(e1, 2) + ' → ' + fmtN(e2, 2) + '）', e2 < e1 / 2);
  let a = nested(0.4, -0.2, 1), b = soft([0.4, 0.4, -0.2]), c = nested(0, 0, 0.001); check('なかま模型は、そっくりさ 0 なら多項ロジットと同じ。そっくりなら B はほぼ 50 % のまま', a.every((v, i) => near(v, b[i], 1e-12)) && near(c[2], 0.5, 0.001) && near(sumOf(c), 1, 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 連立 1 次方程式と最小二乗法
function solveLin(A, b) {              // A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y, ridge) {          // 最小二乗法：(XᵀX + ridge·I) b = Xᵀy。返すのは { b 係数, pred 予測, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) { A.push(new Array(p).fill(0)); A[i][i] = ridge || 0; }
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), sse = 0; pred.forEach((v, i) => (sse += (y[i] - v) ** 2));
  return { b, pred, sse };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
// ---- 植えた答え：ことばごとの、部品の点数（この教材で決めた模型。人についての事実ではない）。項目ごとの合計は 0
const WORD4 = ['落ちついた', '高級な', '親しみやすい', '新しい'];
const PLANT4 = [
  [[0.45, -0.1, -0.35], [0.4, 0, -0.4], [0.35, 0.15, -0.6, 0.1], [0.6, 0, -0.6], [0.5, -0.5], [0.3, -0.3, 0]],
  [[-0.35, 0.05, 0.3], [-0.5, 0.05, 0.45], [-0.25, 0, -0.2, 0.45], [0.25, 0.05, -0.3], [0.3, -0.3], [-0.55, 0.35, 0.2]],
  [[0.5, 0, -0.5], [0.35, 0.1, -0.45], [0.3, -0.05, 0.25, -0.5], [0.45, 0.05, -0.5], [-0.2, 0.2], [0.45, -0.2, -0.25]],
  [[-0.3, -0.25, 0.55], [-0.2, 0, 0.2], [-0.35, 0.4, -0.25, 0.2], [-0.5, 0.05, 0.45], [-0.25, 0.25], [-0.35, 0.1, 0.25]]];   // ★
function sumParts(pw, d) { let s = 0; for (let k = 0; k < d.length; k++) s += pw[k][d[k]]; return s; }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
