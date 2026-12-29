// ============================================
// 03 気分のばね ─ 気分は出来事でゆれて、いつもの所へもどっていく。もどる速さ k と、ゆらぎ σ の 2 つの数で動く 1 次の模型。
//   dx = −k (x − いつもの所) dt + σ dW　　厳密な更新：x' = m + (x − m) e^(−k h) + σ √((1 − e^(−2kh)) / 2k) × 正規乱数（h = 1/30 時間）
// ← → もどる速さ k　↑↓ ゆらぎ σ　スペース よい出来事　D いやな出来事　Z X いつもの所　A 自動　R 最初から　S 画像を保存
// （この教材で決めた模型。空にうかぶ灯りの高さが気分の数。だれかの本当の気分ではない）
// ============================================

const HSTEP3 = 1 / 30;                   // 計算の 1 歩 [時間]。画面の速さによらない
const PACE3 = 2.4;                       // ★ 画面の 1 秒で進む時間
const NGHOST3 = 60;                      // ★ 同じ規則・ちがう運の仲間の数
let kk3 = 0.5, sg3 = 0.35, mu3 = 0.1, xs3 = [], hist3 = [], acc3 = 0, clock3 = 0, evs3 = [], nextEv3 = 4;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset3(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset3() { seedRng(33); kk3 = 0.5; sg3 = 0.35; mu3 = 0.1; xs3 = new Array(NGHOST3 + 1).fill(mu3); hist3 = []; acc3 = 0; clock3 = 0; evs3 = []; nextEv3 = 2; for (let i = 0; i < 360; i++) tick3(); }
function ouMove3(x, k, s, m, h, z) { return m + (x - m) * Math.exp(-k * h) + s * Math.sqrt((1 - Math.exp(-2 * k * h)) / (2 * k)) * z; }   // 厳密な更新
function kick3(v, nm) { for (let i = 0; i < xs3.length; i++) xs3[i] = clampv(xs3[i] + v, -3, 3); evs3.push({ t: clock3, v, nm }); if (evs3.length > 30) evs3.shift(); }
function tick3() {
  clock3 += HSTEP3; for (let i = 0; i < xs3.length; i++) xs3[i] = ouMove3(xs3[i], kk3, sg3, mu3, HSTEP3, randn());
  if (autoOn && clock3 > nextEv3) { let g = rnd() < 0.5; kick3((g ? 1 : -1) * (0.7 + 0.5 * rnd()), g ? ['思わぬ手紙', '青空', '好きな曲'][rndInt(3)] : ['にわか雨', '電車のおくれ', '落としもの'][rndInt(3)]); nextEv3 = clock3 + 5 + 4 * rnd(); }
  hist3.push([clock3, xs3[0], Math.min(...xs3.slice(1, 21)), Math.max(...xs3.slice(1, 21))]); if (hist3.length > 720) hist3.shift();
}

function draw() {
  duskBg(); acc3 += frameDt() * PACE3; while (acc3 >= HSTEP3) { acc3 -= HSTEP3; tick3(); }
  hudTitle('気分のばね：ゆれて、もどる', '← → もどる速さ k = ' + fmtN(kk3, 2) + '　↑↓ ゆらぎ σ = ' + fmtN(sg3, 2) + '　スペース よい出来事　D いやな出来事　Z X いつもの所 ' + fmtN(mu3, 1) + '　A 自動　R 最初から　S 保存');
  let w = width * 0.66, g = { x: 40, y: 108, w: w - 20, h: height - 108 - 150, x0: clock3 - 24, x1: clock3 + 3, y0: -1.8, y1: 1.8 }, Y = (v) => gY(g, v), sd = sg3 / Math.sqrt(2 * kk3);
  noStroke(); fill(...LILAC, 26); rect(g.x, Y(mu3 + sd), g.w + 20, Y(mu3 - sd) - Y(mu3 + sd)); stroke(...LILAC, 150); strokeWeight(1.5); drawingContext.setLineDash([8, 8]); line(g.x, Y(mu3), g.x + g.w + 20, Y(mu3)); drawingContext.setLineDash([]);
  note('いつもの所', g.x + 4, Y(mu3) - 8, LILAC, 13); note('うかぶ ↑', g.x + 4, g.y + 46, AMBERC, 13); note('しずむ ↓', g.x + 4, g.y + g.h - 34, SKYC, 13);
  for (let e of evs3) if (e.t > g.x0 + 0.5) { let x = gX(g, e.t); stroke(...(e.v > 0 ? AMBERC : SKYC), 110); strokeWeight(1); line(x, g.y + 24, x, g.y + g.h - 24); noteC(e.nm, clampv(x, g.x + 40, g.x + g.w - 40), e.v > 0 ? g.y + 18 : g.y + g.h - 8, e.v > 0 ? AMBERC : SKYC, 13); }
  strokeWeight(3); for (let i = 3; i < hist3.length; i += 3) { let p = hist3[i - 3], q = hist3[i]; if (p[0] < g.x0) continue; stroke(...moodCol(clampv(q[1], -1, 1)), 60 + 195 * ((q[0] - g.x0) / 24)); line(gX(g, p[0]), Y(p[1]), gX(g, q[0]), Y(q[1])); }
  let bx = gX(g, clock3); for (let i = 1; i <= NGHOST3; i++) { noStroke(); fill(...moodCol(clampv(xs3[i], -1, 1)), 130); circle(bx + 30 + ((i * 37) % 52), Y(xs3[i]), 5); }
  lampCritter(bx, Y(xs3[0]), 62, xs3[0], 0.1, clock3 * 0.5);
  // ---- 右：分布と、覚えている長さ
  let x0 = w + 70, gw = width - x0 - 40, h1 = { x: x0, y: 126, w: gw, h: (height - 420) / 2 + 30, x0: -1.8, x1: 1.8, y0: 0, y1: 1.25 }; plotAxes(h1, '気分 x', '長い目で見た気分の広がり', [-1, 0, 1], []);
  let bins = new Array(24).fill(0); for (let e of hist3) { let b = Math.floor(((e[1] + 1.8) / 3.6) * 24); if (b >= 0 && b < 24) bins[b]++; } let bm = Math.max(1, ...bins); noStroke(); bins.forEach((v, i) => { fill(...moodCol(((i + 0.5) / 24) * 3.6 - 1.8), 170); let hh = (v / bm) * h1.h * 0.8; rect(h1.x + (i / 24) * gw + 1, h1.y + h1.h - hh, gw / 24 - 2, hh); });
  let px = [], py = []; for (let i = 0; i <= 90; i++) { let v = -1.8 + i * 0.04; px.push(v); py.push(Math.exp(-((v - mu3) ** 2) / (2 * sd * sd))); } drawCurve(h1, py, CREAM, 2, px);
  let yy = h1.y + h1.h + 58; note('式：標準偏差 σ/√(2k) = ' + fmtN(sd, 2), x0, yy, CREAM, 15); note('（棒は出来事も入った記録。式は出来事なし）', x0, yy + 20, DIMC, 12);
  let h2 = { x: x0 + 26, y: yy + 58, w: gw - 26, h: height - yy - 58 - 128, x0: 0, x1: 8, y0: 0, y1: 1 }; plotAxes(h2, 'たった時間', '前の気分が残っている割合 e^(−k 時間)', [0, 2, 4, 6, 8], [0, 0.5, 1]);
  let ax = [], ay = []; for (let i = 0; i <= 80; i++) { ax.push(i / 10); ay.push(Math.exp((-kk3 * i) / 10)); } drawCurve(h2, ay, AMBERC, 3, ax); let hf = Math.log(2) / kk3; if (hf < 8) { stroke(...CREAM); strokeWeight(1); line(gX(h2, hf), gY(h2, 0.5), gX(h2, hf), h2.y + h2.h); line(h2.x, gY(h2, 0.5), gX(h2, hf), gY(h2, 0.5)); }
  note('半分もどるまで ' + fmtN(hf, 1) + ' 時間', x0, height - 66, AMBERC, 15);
  note('線 = 1 つの灯り。右の小さな点 = 同じ規則で、運だけがちがう ' + NGHOST3 + ' の仲間（出来事はみんな同じ）', 44, height - 112, DIMC, 13);
  note('むらさきの帯 = いつもの所 ± 標準偏差。ばねを強く（k を大きく）すると、早くもどり、ゆれの幅も小さくなる', 44, height - 90, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { kick3(mouseY < height / 2 ? 0.8 : -0.8, 'クリック'); }
function keyPressed() {
  if (commonKey('mood_dynamics', reset3)) return false;
  if (key === LEFT_ARROW) kk3 = Math.max(0.1, kk3 - 0.1);
  if (key === RIGHT_ARROW) kk3 = Math.min(3, kk3 + 0.1);
  if (key === UP_ARROW) sg3 = Math.min(1, sg3 + 0.05);
  if (key === DOWN_ARROW) sg3 = Math.max(0.05, sg3 - 0.05);
  if (key === ' ') kick3(0.9, 'よい出来事');
  if (key === 'd' || key === 'D') kick3(-0.9, 'いやな出来事');
  if (key === 'z' || key === 'Z') mu3 = Math.max(-1, mu3 - 0.1);
  if (key === 'x' || key === 'X') mu3 = Math.min(1, mu3 + 0.1);
  return false;
}

// やってみよう
// 1. k を小さくして、いやな出来事（D）を 1 つ。もどるまで何時間かかる？　k を大きくすると？
// 2. ゆらぎ σ は同じでも、k が小さいと灯りの上下の幅は広がる。右上の式 σ/√(2k) でたしかめよう
// 3. ここでは「いつもの所」は動かない。本当は、長い時間のうちに動くかもしれない。どんな規則を足す？
// 4. ★ よい出来事と、いやな出来事で、もどる速さを変えたらどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(303); let k = 0.8, s = 0.5, m = 0.2, x = m, a = [], h = 0.25; for (let i = 0; i < 40000; i++) { x = ouMove3(x, k, s, m, h, randn()); a.push(x); }
  let v = varOf(a), vt = (s * s) / (2 * k); check('長く動かすと、分散は σ²/(2k)、平均はいつもの所', Math.abs(v / vt - 1) < 0.08 && Math.abs(meanOf(a) - m) < 0.04);
  let ac = (l) => corrOf(a.slice(0, a.length - l), a.slice(l)); check('時間 τ だけはなれた気分の相関は e^(−kτ)（τ = 0.5, 1, 2）', [2, 4, 8].every((l) => Math.abs(ac(l) - Math.exp(-k * l * h)) < 0.05) && ac(4) > 0.3);
  check('ゆらぎがなければ、ずれは ln2/k の時間でちょうど半分', near(ouMove3(1.2, k, 0, m, Math.log(2) / k, 0), m + 0.5, 1e-12));
  let f = (h2) => 1 - Math.exp(-2 * k * h2); check('半分の歩幅で 2 歩進んでも、広がりは 1 歩のときと同じ（厳密な更新）', near(f(0.1) * Math.exp(-2 * k * 0.1) + f(0.1), f(0.2), 1e-12));
  let em = (h2) => { let n = Math.round(2 / h2), r = 1 - k * h2; return [Math.pow(r, n), (s * s * h2 * (1 - Math.pow(r, 2 * n))) / (1 - r * r)]; }, ex = [Math.exp(-2 * k), vt * (1 - Math.exp(-4 * k))], gap = (h2) => { let e = em(h2); return Math.max(Math.abs(e[0] - ex[0]), Math.abs(e[1] - ex[1])); };
  check('こまかい歩幅の素朴な更新（オイラー–丸山法）の平均と分散が、厳密な式に近づく', gap(0.001) < 0.001 && gap(0.1) > 50 * gap(0.001));
  let y = 1.2, h3 = 0.004, e1 = []; for (let j = 0; j < 1500; j++) { y = 1.2; for (let i = 0; i < 250; i++) y += -k * (y - m) * h3 + s * Math.sqrt(h3) * randn(); e1.push(y); }
  check('素朴な更新 1500 本を実際に走らせても、1 時間後の平均と分散が式と合う', Math.abs(meanOf(e1) - (m + Math.exp(-k))) < 0.05 && Math.abs(varOf(e1) / (vt * (1 - Math.exp(-2 * k))) - 1) < 0.15);
  check('もどる速さが 4 倍なら、広がり（標準偏差）は半分', near(Math.sqrt(1 / (2 * 4 * k)) / Math.sqrt(1 / (2 * k)), 0.5, 1e-12) && vt > 0.1);
  rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
// ---- 灯りの生きもの（ちょうちんのような体。顔の表情ではなく、灯りの色・明るさ・体ののびで気分を表す：この教材の決めごと）
function lampCritter(x, y, s, v, a, t, col) {   // s 大きさ、v 快・不快（−1〜1）、a 覚醒（−1〜1）、t 時刻
  let k = 0.5 + 0.5 * clampv(a, -1, 1), hop = Math.abs(Math.sin(t * (1.5 + 2 * k))) * s * 0.16 * k, st = 1 + 0.12 * (k - 0.5) + 0.03 * Math.sin(t * (1.5 + 3 * k)), c = col || moodCol(clampv(v, -1, 1));
  let yy = y - hop; glowAt(x, yy, s * (1.1 + 0.7 * k), c, 0.25 + 0.35 * k);
  noStroke(); fill(16, 12, 34, 90); ellipse(x, y + s * 0.56, s * (0.8 - 0.2 * (hop / s)), s * 0.12);
  fill(...mixCol(c, [255, 255, 255], 0.15)); ellipse(x, yy, s * 0.86 / st, s * st);
  stroke(...mixCol(c, NIGHT, 0.35)); strokeWeight(Math.max(1, s * 0.012)); noFill();
  for (let i = -1; i <= 1; i++) ellipse(x, yy, (s * 0.86 / st) * Math.abs(i * 0.5 + 0.001), s * st * 0.98);
  noStroke(); fill(...mixCol(c, NIGHT, 0.6)); rect(x - s * 0.17, yy - s * st * 0.55, s * 0.34, s * 0.09, 3); rect(x - s * 0.15, yy + s * st * 0.46, s * 0.3, s * 0.08, 3);
  fill(40, 28, 56); circle(x - s * 0.14, yy - s * 0.02, s * 0.075); circle(x + s * 0.14, yy - s * 0.02, s * 0.075);
}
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
// ---- 統計の小さな道具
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function eigSym(m) {                     // 対称行列の固有値と固有ベクトル（ヤコビ法）→ 大きい順の [{ val, vec }, …]
  let n = m.length, a = m.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: v.map((u) => u[i]) })).sort((p, q) => q.val - p.val);
}
function normCdf(z) {                    // 標準正規分布の累積確率（誤差 1.5e-7 以下の近似式）
  let t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...CREAM); textSize(13);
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CREAM); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
