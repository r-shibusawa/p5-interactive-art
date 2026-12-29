// ============================================
// 05 気分はうつる ─ 町の灯りが、つながった近所の灯りの気分に、少しずつ引かれていく。みんなは最後にどんな気分になる？
//   規則 1「差の合計」 dx_i/dt = (c/4) Σ (x_j − x_i)　　規則 2「近所の平均」 dx_i/dt = c (近所の平均 − x_i)　　規則 3 = 規則 1 + 1 つだけ、ゆずらない灯り
// 1〜3 規則　マウスを押す 灯りの気分をかえる　← → うつりやすさ　N 別の町　スペース 気分をまき直す　A 自動　R 最初から　S 保存
// （ルンゲ–クッタ法 RK4、1 歩 0.025。自己テストは 0.05。この教材で決めた模型。本物のつながりでは、うつったのか、もともと似ていたのかを見分けにくい）
// ============================================

const NLAMP5 = 26, DT5 = 0.05;           // ★ 灯りの数、計算の 1 歩（自己テスト用。画面ではその半分の 0.025）
let town5 = null, xs5 = [], init5 = [], rule5 = 0, rate5 = 1, seed5 = 1, clock5 = 0, acc5 = 0, log5 = [], pred5 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset5(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset5() { rule5 = 0; rate5 = 1; seed5 = 1; town5 = makeTown5(seed5); scatter5(); }
function makeTown5(seed) {               // 近い灯りどうしをつなぐ。はじめに全部がつながるように木を作り、近い組を足す
  rngPush(seed * 131 + 7); let p = [], tries = 0; while (p.length < NLAMP5 && tries++ < 5000) { let q = [rnd(), rnd()]; if (p.every((o) => Math.hypot((o[0] - q[0]) * 1.3, o[1] - q[1]) > 0.155)) p.push(q); } while (p.length < NLAMP5) p.push([rnd(), rnd()]);
  let n = NLAMP5, adj = p.map(() => new Array(n).fill(0)), D = (i, j) => Math.hypot((p[i][0] - p[j][0]) * 1.3, p[i][1] - p[j][1]);
  for (let i = 1; i < n; i++) { let b = 0; for (let j = 1; j < i; j++) if (D(i, j) < D(i, b)) b = j; adj[i][b] = adj[b][i] = 1; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (D(i, j) < 0.28) adj[i][j] = adj[j][i] = 1;
  let hub = 0; for (let j = 1; j < n; j++) if (rnd() < 0.3) adj[hub][j] = adj[j][hub] = 1;   // 灯り 0 は知り合いが多い
  rngPop(); return { p, adj, nb: adj.map((r) => r.map((v, j) => (v ? j : -1)).filter((j) => j >= 0)) };
}
function deg5(T) { return T.nb.map((b) => b.length); }
function rhs5(T, x, rule, c) { return x.map((v, i) => { if (rule === 2 && i === 0) return 0; let s = 0; for (let j of T.nb[i]) s += x[j] - v; return rule === 1 ? (c * s) / T.nb[i].length : 0.25 * c * s; }); }
function rk5(T, x, rule, c, h) { let a = rhs5(T, x, rule, c), b = rhs5(T, x.map((v, i) => v + (h / 2) * a[i]), rule, c), d = rhs5(T, x.map((v, i) => v + (h / 2) * b[i]), rule, c), e = rhs5(T, x.map((v, i) => v + h * d[i]), rule, c); return x.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * d[i] + e[i])); }
function wmean5(x, w) { return sumOf(x.map((v, i) => v * w[i])) / sumOf(w); }
function goalOf5(T, x, rule) { return rule === 0 ? meanOf(x) : rule === 1 ? wmean5(x, deg5(T)) : x[0]; }   // 行き先の予言
function start5(T, seed) { rngPush(seed * 17 + 3); let x = T.p.map((q) => clampv((q[0] - 0.55) * 1.6 + 0.45 * randn(), -1, 1)); x[0] = 0.95; rngPop(); return x; }   // 左の町は沈みがち、右の町は明るめ。知り合いの多い灯り 0 は明るい
function scatter5() { xs5 = start5(town5, seed5); clock5 = 0; log5 = []; pred5 = goalOf5(town5, xs5, rule5); }
function geo5() { let w = width * 0.6; return (q) => [60 + q[0] * (w - 80), 130 + q[1] * (height - 270)]; }

function draw() {
  duskBg(); acc5 += frameDt(); while (acc5 >= 1 / 60) { acc5 -= 1 / 60; if (clock5 < 40) { xs5 = rk5(town5, xs5, rule5, rate5, DT5 / 2); clock5 += DT5 / 2; if (Math.round(clock5 / (DT5 / 2)) % 4 === 0) log5.push({ t: clock5, x: xs5.slice() }); } else if (autoOn) { rule5 = (rule5 + 1) % 3; scatter5(); } }
  if (autoOn && clock5 > 22) { rule5 = (rule5 + 1) % 3; scatter5(); }
  let names = ['差の合計に引かれる', '近所の平均に引かれる', 'ゆずらない灯りが 1 つ'], pos = geo5(), t = millis() / 1000, d = deg5(town5);
  hudTitle('気分はうつる：みんなの行き先は？', '1〜3 規則（' + names[rule5] + '）　マウスを押す 灯りの気分をかえる　← → うつりやすさ ' + fmtN(rate5, 1) + '　N 別の町　スペース まき直す　A 自動　R 最初から　S 保存');
  strokeWeight(1.5); for (let i = 0; i < NLAMP5; i++) for (let j of town5.nb[i]) if (j > i) { let a = pos(town5.p[i]), b = pos(town5.p[j]), pull = Math.min(1, Math.abs(xs5[i] - xs5[j])); stroke(...mixCol(LINEC, CREAM, pull), 110 + 120 * pull); line(a[0], a[1], b[0], b[1]); }
  for (let i = 0; i < NLAMP5; i++) { let a = pos(town5.p[i]), s = 24 + 3.2 * Math.sqrt(d[i]) * 2; lampCritter(a[0], a[1], s, xs5[i], xs5[i] * 0.5, t * 0.6 + i); if (rule5 === 2 && i === 0) { noFill(); stroke(...CORAL); strokeWeight(3); circle(a[0], a[1], s * 1.7); noteC('ゆずらない', a[0], a[1] - s - 4, CORAL, 14); } }
  // ---- 右：時間の記録
  let x0 = width * 0.6 + 60, g = { x: x0 + 20, y: 126, w: width - x0 - 60, h: height * 0.36, x0: 0, x1: Math.max(12, clock5), y0: -1, y1: 1 }; plotAxes(g, '時間', 'それぞれの灯りの気分', [0, 5, 10, 15, 20, 30, 40].filter((v) => v <= g.x1), [-1, 0, 1]);
  let ts = log5.map((e) => e.t); for (let i = 0; i < NLAMP5; i++) drawCurve(g, log5.map((e) => e.x[i]), [...moodCol(log5.length ? log5[0].x[i] : 0), 120], 1.2, ts);
  drawCurve(g, log5.map((e) => meanOf(e.x)), CREAM, 3.5, ts); if (rule5 === 1) drawCurve(g, log5.map((e) => wmean5(e.x, d)), CORAL, 3, ts);
  stroke(...AMBERC); strokeWeight(1.5); drawingContext.setLineDash([5, 6]); line(g.x, gY(g, pred5), g.x + g.w, gY(g, pred5)); drawingContext.setLineDash([]);
  let y = g.y + g.h + 62, m = meanOf(xs5); legend(x0 + 20, y - 4, [[CREAM, 'ふつうの平均　' + fmtN(m, 2)], [AMBERC, '行き先の予言（点線）　' + fmtN(pred5, 2)]].concat(rule5 === 1 ? [[CORAL, 'つながりの数で重みをつけた平均　' + fmtN(wmean5(xs5, d), 2)]] : []));
  let yy = y + 74; note(['ふつうの平均は、ずっと変わらない（引き合う力が同じ）', '知り合いの多い灯りほど、行き先への重みが大きい', 'みんな、ゆずらない灯りの気分に近づいていく'][rule5], x0 + 20, yy, AMBERC, 14);
  let v0 = log5.length ? varOf(log5[0].x) : 1, v = varOf(xs5), h = { x: x0 + 50, y: yy + 38, w: width - x0 - 90, h: Math.max(60, height - yy - 38 - 90), x0: 0, x1: g.x1, y0: -4, y1: 0 }; plotAxes(h, '時間', '気分のばらつき（分散、はじめを 1 とした対数）', [0, 5, 10, 15, 20, 30, 40].filter((q) => q <= g.x1), []);
  textAlign(RIGHT, CENTER); noStroke(); fill(...DIMC); textSize(12); text('1', h.x - 5, h.y); text('0.01', h.x - 5, gY(h, -2)); textAlign(LEFT, BASELINE); drawCurve(h, log5.map((e) => Math.log10(Math.max(1e-6, varOf(e.x) / Math.max(1e-9, v0)))), LILAC, 3, ts);
  note('灯りが大きい = 知り合いが多い　こはく 快・空色 不快　いまの分散 ' + fmtN(v, 3), 44, height - 58, DIMC, 13); note('平均が保たれるかどうかは、「だれに、どんな重みで引かれるか」で決まる', 44, height - 38, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let pos = geo5(); town5.p.forEach((q, i) => { let a = pos(q); if (Math.hypot(a[0] - mouseX, a[1] - mouseY) < 26) { xs5[i] = xs5[i] > 0 ? -1 : 1; log5 = []; clock5 = 0; pred5 = goalOf5(town5, xs5, rule5); autoOn = false; } }); }
function keyPressed() {
  if (commonKey('contagion', reset5)) return false;
  if (key === '1' || key === '2' || key === '3') { rule5 = +key - 1; scatter5(); autoOn = false; }
  if (key === LEFT_ARROW) rate5 = Math.max(0.2, rate5 - 0.2);
  if (key === RIGHT_ARROW) rate5 = Math.min(4, rate5 + 0.2);
  if (key === 'n' || key === 'N') { seed5++; town5 = makeTown5(seed5); scatter5(); }
  if (key === ' ') scatter5();
  return false;
}

// やってみよう
// 1. 規則 1 と 2 で、行き先（点線）はどうちがう？　知り合いの多い、いちばん大きな灯りの気分を押してかえてみよう
// 2. 規則 3 で、うつりやすさを変えると、行き先は変わる？　着くまでの時間は？
// 3. ★ makeTown5 の 0.28 を小さくして、つながりをへらそう。ばらつきの消え方は？
// 4. 「気分がうつった」のか「もともと似た人がつながっていた」のか、記録だけから見分けられる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = makeTown5(1), x = start5(T, 1), d = deg5(T), run = (rule, n, c) => { let y = x.slice(), v = [varOf(y)]; for (let i = 0; i < n; i++) { y = rk5(T, y, rule, c || 1, DT5); v.push(varOf(y)); } return { y, v }; };
  check('つながりは左右対称で、つながりの数はばらばら', T.adj.every((r, i) => r.every((v, j) => v === T.adj[j][i])) && Math.max(...d) > Math.min(...d) + 2);
  let a = run(0, 400), b = run(1, 400), c = run(2, 4000);
  check('差の合計の規則では、ふつうの平均が保たれる', near(meanOf(a.y), meanOf(x), 1e-10) && Math.abs(meanOf(x)) > 0.005);
  check('ばらつき（分散）は、へりつづける', a.v.every((v, i) => !i || v <= a.v[i - 1] + 1e-15) && a.v[400] < 0.2 * a.v[0]);
  check('近所の平均の規則では、保たれるのは「つながりの数で重みをつけた平均」。ふつうの平均はずれる', near(wmean5(b.y, d), wmean5(x, d), 1e-10) && Math.abs(meanOf(b.y) - meanOf(x)) > 0.03);
  check('ゆずらない灯りが 1 つあると、みんなの平均はその気分に行きつく', Math.abs(meanOf(c.y) - x[0]) < 0.01 && c.y[0] === x[0] && Math.abs(meanOf(x) - x[0]) > 0.5);
  let L = T.adj.map((r, i) => r.map((v, j) => 0.25 * (i === j ? d[i] : -v))), e = eigSym(L), l2 = e[e.length - 2].val, y = x.slice(); for (let i = 0; i < 1500; i++) y = rk5(T, y, 0, 1, DT5); let v1 = varOf(y); for (let i = 0; i < 100; i++) y = rk5(T, y, 0, 1, DT5);
  check('ばらつきが消える速さは、つながりの行列の 2 番目に小さい固有値で決まる（e^(−2λt)）', near(e[e.length - 1].val, 0, 1e-9) && l2 > 0.01 && Math.abs(varOf(y) / v1 / Math.exp(-2 * l2 * 5) - 1) < 0.03);
  let q = x.map((v) => v + 0.3), z = rk5(T, q, 0, 1, DT5), w = rk5(T, x, 0, 1, DT5); check('全員の気分を同じだけずらすと、結果も同じだけずれる', z.every((v, i) => near(v, w[i] + 0.3, 1e-12)));
  reportSelfTest();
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
