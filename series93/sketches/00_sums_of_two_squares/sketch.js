// ============================================
// 00 2 つの平方数の和 ─ 【古典】 r2(n) = 「x² + y² = n となる整数の組 (x, y) の数」（符号と順番も区別して数える）。
// これは、半径 √n の円の上にちょうど乗っている格子点（座標が整数の点）の数。n によって 0 個だったり 12 個だったりする。
// 円の中（周も含む）の格子点の総数は 1 + r2(1) + … + r2(n) で、ほぼ円の面積 πn（ずれの大きさを調べるのが「ガウスの円問題」）
// ← → n を 1 ずつ　↑ ↓ 10 ずつ　下のグラフをクリック その n へ　S 画像を保存
// ============================================

const NMAX00 = 400;                      // ★ n の上限
let n00 = 25;                            // ★ 最初の n
let tab00 = [], cum00 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  tab00 = r2Table(NMAX00); cum00 = cumCounts(tab00);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function cumCounts(tab) { let c = [], s = 0; for (let k = 0; k < tab.length; k++) { s += tab[k]; c.push(s); } return c; }   // c[n] = 円の中の格子点の数（r2(0) = 1 を含む）
function pointsOn(n) {                   // 円の上の格子点を全部
  let o = [], m = Math.floor(Math.sqrt(n));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === n) o.push([x, y]);
  return o;
}
function discBrute(n) { let c = 0, m = Math.floor(Math.sqrt(n)); for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y <= n) c++; return c; }

function draw() {
  nightBg();
  hudTitle('2 つの平方数の和：円の上の格子点を数える', '← → n を 1 ずつ　↑ ↓ 10 ずつ　下のグラフをクリック その n へ　S 画像を保存');
  let cx = 330, cy = 400, R = Math.sqrt(n00), u = Math.min(46, 250 / (R + 0.8)), m = Math.floor(260 / u);
  // 格子点（円の中は少し明るく）
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) {
    let s = x * x + y * y; if (s === n00) continue;
    stroke(...(s < n00 ? [120, 128, 190] : LINEC)); strokeWeight(u > 14 ? 3 : 2); point(cx + x * u, cy - y * u);
  }
  stroke(...LINEC); strokeWeight(1); line(cx - 265, cy, cx + 265, cy); line(cx, cy - 265, cx, cy + 265);
  noFill(); stroke(...GOLD); strokeWeight(2); circle(cx, cy, 2 * R * u);
  let on = pointsOn(n00);
  for (let [x, y] of on) { noStroke(); fill(...AQUA); circle(cx + x * u, cy - y * u, Math.max(7, Math.min(12, u * 0.4))); }
  if (on.length <= 12 && u > 16) for (let [x, y] of on) noteC('(' + x + ', ' + y + ')', cx + x * u * 1.0 + (x >= 0 ? 30 : -30), cy - y * u + (y >= 0 ? -13 : 13), AQUA, 12);
  note('半径 √' + n00 + ' = ' + fmtN(R, 3), cx - 265, cy + 290, GOLD, 14);
  // 右：数
  let px = 660, py = 104;
  panelBox(px, py, 580, 236);
  note('n = ' + n00, px + 20, py + 40, INK, 30);
  note('r2(n) = ' + tab00[n00], px + 200, py + 40, AQUA, 30);
  note('円の上の格子点（x² + y² = ' + n00 + ' の整数解）の数', px + 20, py + 68, DIMC, 14);
  let half = on.filter((p) => p[0] >= p[1] && p[1] >= 0);
  note(half.length ? '本質的にちがう書き方：' + half.map((p) => n00 + ' = ' + p[0] + '² + ' + p[1] + '²').join('、　') : 'この n は 2 つの平方数の和では書けない（円は格子点のあいだをすり抜ける）', px + 20, py + 98, half.length ? INK : ROSE, 14);
  note('円の中の格子点の数　1 + r2(1) + … + r2(' + n00 + ') = ' + cum00[n00], px + 20, py + 138, INK, 16);
  note('円の面積　πn = ' + fmtN(Math.PI * n00, 2), px + 20, py + 164, GOLD, 16);
  note('ずれ　' + fmtN(cum00[n00] - Math.PI * n00, 2) + '　（ずれ ÷ √n = ' + fmtN((cum00[n00] - Math.PI * n00) / R, 2) + '）', px + 20, py + 190, ROSE, 16);
  note('【古典】ずれの大きさは 4.45·√n + 1.6 より小さい（下のグラフの細い線）。本当はどこまで小さいかは未解決', px + 20, py + 218, DIMC, 12);
  // 右下：r2(k) の棒グラフと、ずれのグラフ
  let g = { x: 690, y: 386, w: 540, h: 130, x0: 0, x1: NMAX00, y0: 0, y1: 26 };
  plotAxes(g, 'n', 'r2(n)：n ごとにばらばら', [0, 100, 200, 300, 400], [0, 8, 16, 24]);
  for (let k = 1; k <= NMAX00; k++) if (tab00[k]) { stroke(...(k === n00 ? GOLD : AQUA)); strokeWeight(1); line(gX(g, k), gY(g, 0), gX(g, k), gY(g, tab00[k])); }
  stroke(...GOLD); strokeWeight(1); line(gX(g, n00), g.y, gX(g, n00), g.y + g.h);
  let g2 = { x: 690, y: 590, w: 540, h: 130, x0: 0, x1: NMAX00, y0: -30, y1: 30 };
  plotAxes(g2, 'n', '円の中の点の数 − πn：足し合わせるとなめらか（ずれは小さい）', [0, 100, 200, 300, 400], [-30, 0, 30]);
  let xs = [], ys = [], up = [], lo = [];
  for (let k = 1; k <= NMAX00; k++) { xs.push(k); ys.push(cum00[k] - Math.PI * k); up.push(Math.PI * (Math.SQRT2 * Math.sqrt(k) + 0.5)); lo.push(-Math.PI * (Math.SQRT2 * Math.sqrt(k) - 0.5)); }
  drawCurve(g2, xs, up, LINEC, 1); drawCurve(g2, xs, lo, LINEC, 1); drawCurve(g2, xs, ys, ROSE, 1.5);
  stroke(...GOLD); strokeWeight(1); line(gX(g2, n00), g2.y, gX(g2, n00), g2.y + g2.h);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) n00++; else if (key === LEFT_ARROW) n00--;
  else if (key === UP_ARROW) n00 += 10; else if (key === DOWN_ARROW) n00 -= 10;
  else if (key === 's' || key === 'S') saveCanvas('sums_of_two_squares', 'png');
  n00 = clampv(n00, 1, NMAX00);
  return false;
}
function mousePressed() { if (mouseX >= 690 && mouseX <= 1230 && mouseY > 380 && mouseY < 730) n00 = clampv(Math.round((mouseX - 690) / 540 * NMAX00), 1, NMAX00); }

// やってみよう
// 1. n = 1, 2, 3, … と進めよう。r2(n) = 0 になる n はどれ？ 3, 6, 7, 11, 12, … に共通することは？（03 で調べる）
// 2. n = 25, 65, 325 は r2 が大きい。どれも 5 や 13（4 で割って 1 余る素数）で割り切れる。02 のヤコビの公式で理由が分かる
// 3. 下のグラフ：r2(n) はばらばらなのに、足し合わせた「円の中の点の数」は πn にとても近い。なぜ面積になる？（1 点 = 1 × 1 の正方形 1 枚）
// 4. ★ NMAX00 を 2000 にして、ずれ ÷ √n がどのくらいの大きさで動くかを見よう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tab = r2Table(500), bad = 0;
  for (let n = 0; n <= 500; n++) if (tab[n] !== r2Brute(n) || tab[n] !== pointsOn(n).length) bad++;
  check('r2(n)：まとめて数えた表 = 1 つずつ数えた数 = 円の上の点の数（n = 0…500）', bad === 0 && tab.length === 501);
  check('r2(1) = 4、r2(3) = 0、r2(5) = 8、r2(25) = 12、r2(65) = 16', tab[1] === 4 && tab[3] === 0 && tab[5] === 8 && tab[25] === 12 && tab[65] === 16);
  let cum = cumCounts(tab), bad2 = 0, bad3 = 0;
  for (let n = 1; n <= 500; n++) {
    if (cum[n] !== discBrute(n)) bad2++;
    let R = Math.sqrt(n); if (!(cum[n] <= Math.PI * (R + Math.SQRT1_2) ** 2 && cum[n] >= Math.PI * (R - Math.SQRT1_2) ** 2)) bad3++;
  }
  check('円の中の格子点の数 = 1 + r2(1) + … + r2(N)（N = 1…500、直接数えたものと一致）', bad2 === 0);
  check('π(√N − 1/√2)² ≤ 点の数 ≤ π(√N + 1/√2)²（各点に 1 × 1 の正方形をかぶせる議論。N = 1…500）', bad3 === 0);
  check('r2(n) の平均（n = 1…500）は π に近い（' + fmtN((cum[500] - 1) / 500, 4) + '）', Math.abs((cum[500] - 1) / 500 - Math.PI) < 0.05);
  let sym = true; for (let n of [25, 50, 65, 200]) for (let [x, y] of pointsOn(n)) if (!pointsOn(n).some((p) => p[0] === -y && p[1] === x)) sym = false;
  check('円の上の点は 90° 回しても円の上の点（だから r2(n) は 4 の倍数）', sym && tab.slice(1).every((v) => v % 4 === 0));
  reportSelfTest();
}

// ==================================================
// ここから下は「テータ関数の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の格子：深い藍の地、やわらかい白の文字、金と水色のしるし）
const NIGHT = [17, 19, 46];              // 背景（夜の藍）
const INK = [234, 236, 247];             // 文字（やわらかい白）
const GOLD = [244, 200, 92], AQUA = [96, 216, 208], ROSE = [246, 138, 156], OKC = [130, 224, 154], BADC = [255, 120, 110];
const DIMC = [160, 165, 202], PANEL = [27, 30, 66], LINEC = [64, 69, 122];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function fmtE(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (v === 0) return '0'; return v.toExponential(d === undefined ? 1 : d).replace('e-', ' × 10^−').replace('e+', ' × 10^'); }
function nightBg() { background(...NIGHT); }
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...GOLD); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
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
// ---- 整数の道具（どれも 2^53 より小さい整数だけを使うので、JavaScript の数でも正確）
function gcdN(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function divisorsOf(n) { let d = []; for (let k = 1; k * k <= n; k++) if (n % k === 0) { d.push(k); if (k * k !== n) d.push(n / k); } return d.sort((x, y) => x - y); }
function isPrimeN(n) { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; }
function primesBelow(n) { let o = []; for (let k = 2; k < n; k++) if (isPrimeN(k)) o.push(k); return o; }
function r2Brute(n) {                  // x² + y² = n となる整数の組 (x, y) を全部数える（符号と順番も区別）
  let c = 0, m = Math.floor(Math.sqrt(n)) + 1;
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === n) c++;
  return c;
}
function r2Table(N) {                  // r2(0)…r2(N) をまとめて数える
  let t = new Array(N + 1).fill(0), m = Math.floor(Math.sqrt(N));
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) { let s = x * x + y * y; if (s <= N) t[s]++; }
  return t;
}
function r2Jacobi(n) {                 // ヤコビの公式：4 ×（4 で割って 1 余る約数の数 − 3 余る約数の数）
  let d1 = 0, d3 = 0; for (let d of divisorsOf(n)) { if (d % 4 === 1) d1++; else if (d % 4 === 3) d3++; }
  return 4 * (d1 - d3);
}
function r4Jacobi(n) { let s = 0; for (let d of divisorsOf(n)) if (d % 4 !== 0) s += d; return 8 * s; }   // 8 ×（4 で割れない約数の和）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function drawCurve(g, xs, ys, col, sw) {
  let pts = []; for (let i = 0; i < xs.length; i++) if (isFinite(ys[i])) pts.push([gX(g, xs[i]), gY(g, ys[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
