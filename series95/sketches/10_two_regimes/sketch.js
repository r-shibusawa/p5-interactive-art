// ============================================
// 10 2 つの使い方 ─ 09 の結論 κ·(m·ε − c) ≤ E の中で、「補助の対象が消えないこと」をどこで使うかが 2 通りある、という読み方。
// A（不等式の中で使う）：消えない → κ = 1。すると ε ≤ (c + E)/m。重複度 m を大きくすれば ε の上界が下がる。1 本の不等式で終わる。
// B（別の下界として使う）：誤差の項が E ≤ κ·log(e·ℓ/κ) の形のとき、ϱ = m·ε − c とおくと κ/ℓ ≤ e^(1 − ϱ)。
//    負荷 κ は指数的に小さくなるが、0 とは言えない → 矛盾を出すには、別の独立な下界が必要になる。
// 下の B の図は、E = log C(ℓ, k)（ℓ 個から k 個を選ぶ場合の数の対数）の場合を実際に数えたもの。
// 【古典】二項係数の評価 log C(ℓ, k) ≤ k·log(e·ℓ/k)。【読み】2 つの使い方に分けるのは Eto の解説による（A = メルテンス・ボンビエリ・テータの塔、B = テンソル）。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ← → ϱ を動かす　↑ ↓ 重複度 m を動かす　S 画像を保存
// ============================================

const ELL10 = 60;                        // ★ ℓ（選ぶもとの個数）
const C_A10 = 24, E_A10 = 6;             // ★ A の固定費 c と誤差の項 E
let rho10 = 2.0, m10 = 10, logBin10 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  logBin10 = logBinomRow(ELL10);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function binomRowB(n) { let row = [1n]; for (let k = 1; k <= n; k++) row.push(row[k - 1] * BigInt(n - k + 1) / BigInt(k)); return row; }   // C(n, 0), …, C(n, n)（BigInt）
function logBig(v) { let s = v.toString(); return s.length > 15 ? Math.log(Number(s.slice(0, 15))) + (s.length - 15) * Math.LN10 : Math.log(Number(s)); }   // 大きな整数の自然対数
function logBinomRow(n) { return binomRowB(n).map(logBig); }
function entropyCap(k, ell) { return k * Math.log(Math.E * ell / k); }     // k·log(e·ℓ/k)
function maxLoad10(rho, lb) { let best = 0; for (let k = 1; k < lb.length; k++) if (k * rho <= lb[k] + 1e-12) best = k; return best; }   // k·ϱ ≤ log C(ℓ, k) をみたす最大の k
function boundA10(m) { return (C_A10 + E_A10) / m; }

function draw() {
  paperBg();
  hudTitle('2 つの使い方：「消えないこと」を不等式の中で使うか、別の下界として使うか', '← → ϱ を動かす　↑ ↓ 重複度 m を動かす　S 画像を保存');
  tierLine('【古典】二項係数の評価　【読み】2 つの使い方に分けるのは Eto の解説による。どちらが優れているかは述べない');
  let pw = (width - 60 - 24) / 2, py = 104, ph = height - py - 44;
  // ---- A
  let ax = 30; panelBox(ax, py, pw, ph);
  note('A　不等式の中で使う（κ = 1）', ax + 16, py + 30, INK, 18);
  note('ε ≤ (c + E)/m = (' + C_A10 + ' + ' + E_A10 + ') / ' + m10 + ' = ' + fmtN(boundA10(m10), 3), ax + 16, py + 60, INK, 16);
  let gA = { x: ax + 60, y: py + 100, w: pw - 100, h: ph - 290, x0: 0, x1: 60, y0: 0, y1: 10 };
  plotAxes(gA, '重複度 m', 'ε の上界', [0, 20, 40, 60], [0, 5, 10]);
  let xs = [], ys = []; for (let m = 3; m <= 60; m += 0.5) { xs.push(m); ys.push(boundA10(m)); }
  drawCurve(gA, xs, ys, INK, 2.5); noStroke(); fill(...INK); circle(gX(gA, m10), gY(gA, boundA10(m10)), 12);
  let ya = gA.y + gA.h + 56;
  ya = para('対象が 0 でない（κ = 1）と分かれば、すぐに ε の上界が出る。m を大きくするほど上界は 0 に近づく（m がどこまで大きくできるかは費用しだい。11 へ）。', ax + 16, ya, pw - 32, INK, 13, 21);
  para('Eto の解説の読み方では、メルテンス、ボンビエリ、テータの塔の証明がこの使い方。精密な評価がいらないという意味ではなく、「消えないこと」を使う場所の話。', ax + 16, ya + 8, pw - 32, DIMC, 13, 21);
  // ---- B
  let bx = ax + pw + 24; panelBox(bx, py, pw, ph);
  let kmax = maxLoad10(rho10, logBin10), cap = Math.min(1, Math.exp(1 - rho10));
  note('B　別の下界として使う（E ≤ κ·log(e·ℓ/κ)）', bx + 16, py + 30, INK, 18);
  note('ϱ = m·ε − c = ' + fmtN(rho10, 2) + '　→　κ/ℓ ≤ e^(1 − ϱ) = ' + fmtN(Math.exp(1 - rho10), 4), bx + 16, py + 60, INK, 16);
  let gB = { x: bx + 60, y: py + 100, w: pw - 100, h: ph - 290, x0: 0, x1: 8, y0: 0, y1: 1 };
  plotAxes(gB, 'ϱ', '負荷 κ/ℓ', [0, 2, 4, 6, 8], [0, 0.5, 1]);
  let rs = [], cs = [], ks = []; for (let r = 0; r <= 8.001; r += 0.05) { rs.push(r); cs.push(Math.min(1, Math.exp(1 - r))); ks.push(maxLoad10(r, logBin10) / ELL10); }
  drawCurve(gB, rs, cs, DIMC, 2); drawCurve(gB, rs, ks, COBALT, 2.5);
  stroke(...INK); strokeWeight(1); line(gX(gB, rho10), gB.y, gX(gB, rho10), gB.y + gB.h);
  noStroke(); fill(...COBALT); circle(gX(gB, rho10), gY(gB, kmax / ELL10), 12);
  legend(gB.x + gB.w - 250, gB.y + 20, [[DIMC, '上界 e^(1 − ϱ)'], [COBALT, '実際の最大（ℓ = ' + ELL10 + ' で数えた）']]);
  let yb = gB.y + gB.h + 56;
  note('ℓ = ' + ELL10 + '：k·ϱ ≤ log C(ℓ, k) をみたす最大の k = ' + kmax + '　（k/ℓ = ' + fmtN(kmax / ELL10, 4) + ' ≤ ' + fmtN(cap, 4) + '）', bx + 16, yb, COBALT, 14);
  yb = para('ϱ を大きくすると、負荷は指数的に小さくなる。しかし 0 にはならないことがあり、「負荷が小さい」だけでは矛盾にならない。', bx + 16, yb + 24, pw - 32, INK, 13, 21);
  para('Eto の解説の読み方では、テンソルの証明がこの使い方：同じ量を、別に作った下界（シリーズ 92 の 15「両側からはさむ」）とぶつける。', bx + 16, yb + 8, pw - 32, DIMC, 13, 21);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) rho10 = Math.min(8, Math.round((rho10 + 0.1) * 10) / 10);
  else if (key === LEFT_ARROW) rho10 = Math.max(0, Math.round((rho10 - 0.1) * 10) / 10);
  else if (key === UP_ARROW) m10 = Math.min(60, m10 + 1);
  else if (key === DOWN_ARROW) m10 = Math.max(3, m10 - 1);
  else if (key === 's' || key === 'S') saveCanvas('two_regimes', 'png');
  return false;
}

// やってみよう
// 1. A で m を 2 倍にすると、ε の上界は何倍になる？
// 2. B で ϱ = 1 のとき、上界 e^(1 − ϱ) は 1（何も言っていない）。ϱ がいくつをこえると、負荷は 10% 以下になる？
// 3. B の青い線（実際の最大）は、灰色の線（上界）の下にある。ϱ が大きいところで青い線が 0 になるのはなぜ？（k は整数、log C(ℓ, 1) = log ℓ）
// 4. ★ ELL10 を 200 にすると、青い線はどこまで灰色の線に近づく？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, cntA = 0;
  for (let ell = 1; ell <= 60; ell++) { let row = binomRowB(ell); for (let k = 1; k <= ell; k++) { cntA++; if (!(logBig(row[k]) <= entropyCap(k, ell) + 1e-9)) okA = false; } }
  check('ℓ ≤ 60、1 ≤ k ≤ ℓ の ' + cntA + ' 通り：log C(ℓ, k) ≤ k·log(e·ℓ/k)（二項係数は BigInt で正確に）', okA && cntA === 1830);
  let okB = true, cntB = 0, tight = 0;
  for (let ell of [10, 30, 60, 100]) { let lb = logBinomRow(ell); for (let r = 0; r <= 8.0001; r += 0.25) { cntB++; let k = maxLoad10(r, lb); if (!(k / ell <= Math.exp(1 - r) + 1e-12)) okB = false; if (k > 0 && !(k * r <= lb[k] + 1e-12)) okB = false; if (k > 0 && k < ell) tight++; } }
  check('ϱ = 0〜8、ℓ = 10, 30, 60, 100 の ' + cntB + ' 通り：k·ϱ ≤ log C(ℓ, k) なら k/ℓ ≤ e^(1 − ϱ)', okB && cntB === 132 && tight > 40);
  let okC = true; for (let ell = 2; ell <= 40; ell++) for (let k = 1; k <= ell; k++) { let r = Math.log(Math.E * ell / k); if (!near(k / ell, Math.exp(1 - r), 1e-12)) okC = false; }
  check('κ·ϱ = κ·log(e·ℓ/κ) ちょうどのとき κ/ℓ = e^(1 − ϱ)（上界は式としてぎりぎり）', okC);
  check('二項係数：C(60, 30) = 118264581564861424、行の和 = 2^60', binomRowB(60)[30] === 118264581564861424n && binomRowB(60).reduce((a, b) => a + b, 0n) === 2n ** 60n);
  check('大きな整数の対数：log(2^200) = 200·log 2（1e-9）', near(logBig(2n ** 200n), 200 * Math.LN2, 1e-9));
  check('A：m を 2 倍にすると上界は半分', near(boundA10(20), boundA10(10) / 2, 1e-12));
  check('はじめの状態はそのまま（ϱ = 2、m = 10）', rho10 === 2 && m10 === 10);
  reportSelfTest();
}

// ==================================================
// ここから下は「読みくらべの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（二色刷り：あたたかい灰色の紙、黒に近い文字、コバルト = テンソルの証明の側、茜色 = テータの塔の証明の側）
const PAPERC = [233, 230, 224];          // 背景（紙）
const INK = [30, 30, 34];                // 文字
const COBALT = [0, 71, 171];             // テンソルの証明（OpenAI、12 月 11–12 日公開）の色
const MADDER = [176, 40, 52];            // テータの塔の証明（Alpöge–Claude、11 月 20 日）の色
const DIMC = [108, 105, 100], PANEL = [246, 244, 239], LINEC = [196, 192, 184], OKC = [36, 118, 80], BADC = [190, 96, 0];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() { background(...PAPERC); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
}
function tierLine(s, x, y) {             // 確かさの段のラベル（【古典】【主張】【読み】）を 1 行で
  noStroke(); fill(...INK); textSize(13); textAlign(LEFT, BASELINE); text(s, x === undefined ? 30 : x, y === undefined ? 84 : y);
}
function panelBox(x, y, w, h, col) { stroke(...(col || LINEC)); strokeWeight(col ? 2 : 1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
const wrapCache = {};                    // 折り返しの結果を覚えておく（毎フレーム測り直さない）
function wrapLines(s, w, sz) {           // 日本語の文を幅 w で 1 文字ずつ折り返す（行のはじめに 、。）などを置かない）
  let k = sz + '|' + w + '|' + s; if (wrapCache[k]) return wrapCache[k];
  textSize(sz); let out = [], cur = '';
  for (let ch of s) {
    if (ch === '\n') { out.push(cur); cur = ''; continue; }
    if (textWidth(cur + ch) > w && cur.length && '、。）」』】・：'.indexOf(ch) < 0) {
      let last = cur[cur.length - 1], carry = '「（『【'.indexOf(last) >= 0 && cur.length > 1 ? last : '';
      if (!carry && isAsciiWord(ch) && isAsciiWord(last)) { let i = cur.length - 1; while (i >= 0 && isAsciiWord(cur[i])) i--; if (i >= 0 && cur.length - 1 - i <= 14) carry = cur.slice(i + 1); }   // 数や英字のまん中では折らない
      out.push(carry ? cur.slice(0, cur.length - carry.length) : cur); cur = carry + ch;
    } else cur += ch;
  }
  if (cur.length) out.push(cur);
  wrapCache[k] = out; return out;
}
function isAsciiWord(c) { let k = c.charCodeAt(0); return k > 32 && k < 127; }
function para(s, x, y, w, col, sz, lead) {   // 折り返した段落を描き、次の行の y を返す
  sz = sz || 13; lead = lead || Math.round(sz * 1.55);
  let L = wrapLines(s, w, sz); noStroke(); fill(...(col || INK)); textSize(sz); textAlign(LEFT, BASELINE);
  for (let i = 0; i < L.length; i++) text(L[i], x, y + i * lead);
  return y + L.length * lead;
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hitBox(x, y, w, h) { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function rndIntIn(a, b) { return a + rndInt(b - a + 1); }   // a 以上 b 以下の整数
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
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
