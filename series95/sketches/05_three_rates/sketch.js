// ============================================
// 05 3 つの割り切れの速さ ─ 素数 p 1 つあたり、「次数 1 につき p で何回割れるか」の速さを 3 つくらべる。
//   ヴァンデルモンド行列式：1/p　　ドゥワークの級数：d_p = 1/p − 1/p² = (p − 1)/p²　　テータの微分：γ_p = 1/p + 1/p³ + … = p/(p² − 1)
// どれも最初の項は 1/p。X 以下の素数について（速さ）× log p を足すと、3 本とも log X くらいで増え、差は一定の値に近づく。
// 【古典】3 つの数列の計算。【読み】どの速さがどの証明のものかは Eto の解説による（ヴァンデルモンド = 原型、d_p = テンソルの証明、γ_p = テータの塔の証明）。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ← → X を動かす　グラフをドラッグ X　S 画像を保存
// ============================================

const X_MAX5 = 2000;                     // ★ 素数の上限
let pList5 = [], cum5 = null, xSel5 = 500;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  pList5 = primeListUpTo(X_MAX5);
  cum5 = { v: [0], d: [0], g: [0] };     // 素数の番号ごとの、(速さ)·log p の和
  for (let p of pList5) { let L = Math.log(p); cum5.v.push(cum5.v[cum5.v.length - 1] + L / p); cum5.d.push(cum5.d[cum5.d.length - 1] + L * rateD5(p)); cum5.g.push(cum5.g[cum5.g.length - 1] + L * rateG5(p)); }
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rateD5(p) { return (p - 1) / (p * p); }           // ドゥワークの速さ d_p
function rateG5(p) { return p / (p * p - 1); }             // テータの微分の速さ γ_p
function frRateV(p) { return fr(1, p); }                   // 同じ 3 つを分数で（自己テスト用）
function frRateD(p) { return fr(p - 1, p * p); }
function frRateG(p) { return fr(p, p * p - 1); }
function countUpTo5(X) { let n = 0; while (n < pList5.length && pList5[n] <= X) n++; return n; }
function plotBox5() { return { x: 80, y: 370, w: width - 520, h: height - 370 - 80, x0: 0, x1: X_MAX5, y0: 0, y1: 8 }; }

function draw() {
  paperBg();
  hudTitle('3 つの割り切れの速さ：1/p、d_p = 1/p − 1/p²、γ_p = 1/p + 1/p³ + …', '← → X を動かす　グラフをドラッグ X　S 画像を保存');
  tierLine('【古典】数列の計算　【読み】d_p = テンソルの証明の側、γ_p = テータの塔の証明の側、1/p = 両方の原型（Eto の解説による）');
  // 上：小さい素数での 3 つの速さ（棒）
  let small = [2, 3, 5, 7, 11, 13, 17, 19, 23], bx = 80, bw = (width - 160) / small.length, by = 290, bs = 300;
  for (let k = 0; k < small.length; k++) {
    let p = small[k], x = bx + k * bw, rs = [[rateD5(p), COBALT], [1 / p, INK], [rateG5(p), MADDER]];
    for (let j = 0; j < 3; j++) { noStroke(); fill(...rs[j][1]); rect(x + 10 + j * 26, by - rs[j][0] * bs, 22, rs[j][0] * bs); }
    noteC('p = ' + p, x + 48, by + 18, INK, 13);
    noteC(fmtN(rateD5(p), 3) + ' < ' + fmtN(1 / p, 3) + ' < ' + fmtN(rateG5(p), 3), x + 48, by + 36, DIMC, 11);
  }
  stroke(...LINEC); strokeWeight(1); line(bx, by, width - 80, by);
  legend(width - 330, 104, [[COBALT, 'd_p = (p − 1)/p²'], [INK, '1/p'], [MADDER, 'γ_p = p/(p² − 1)']]);
  // 下：X までの和
  let g = plotBox5(); plotAxes(g, 'X', 'Σ（p ≤ X）速さ × log p', [0, 500, 1000, 1500, 2000], [0, 2, 4, 6, 8]);
  let xs = [0], yv = [0], yd = [0], yg = [0], yl = [NaN];
  for (let X = 2; X <= X_MAX5; X += 2) { let n = countUpTo5(X); xs.push(X); yv.push(cum5.v[n]); yd.push(cum5.d[n]); yg.push(cum5.g[n]); yl.push(Math.log(X)); }
  drawCurve(g, xs, yl, DIMC, 1.5); drawCurve(g, xs, yd, COBALT, 2.5); drawCurve(g, xs, yv, INK, 2.5); drawCurve(g, xs, yg, MADDER, 2.5);
  stroke(...INK); strokeWeight(1); line(gX(g, xSel5), g.y, gX(g, xSel5), g.y + g.h);
  note('細い灰色の線：log X', g.x + 16, g.y + 22, DIMC, 13);
  let n = countUpTo5(xSel5), rx = width - 400, ry = 370; panelBox(rx, ry, 370, height - ry - 80);
  note('X = ' + xSel5 + '（素数 ' + n + ' 個）', rx + 16, ry + 30, INK, 18);
  note('Σ d_p·log p = ' + fmtN(cum5.d[n], 4), rx + 16, ry + 62, COBALT, 15);
  note('Σ (1/p)·log p = ' + fmtN(cum5.v[n], 4), rx + 16, ry + 86, INK, 15);
  note('Σ γ_p·log p = ' + fmtN(cum5.g[n], 4), rx + 16, ry + 110, MADDER, 15);
  note('log X = ' + fmtN(Math.log(xSel5), 4), rx + 16, ry + 134, DIMC, 15);
  note('差（γ − 1/p）= ' + fmtN(cum5.g[n] - cum5.v[n], 4) + '　差（1/p − d）= ' + fmtN(cum5.v[n] - cum5.d[n], 4), rx + 16, ry + 164, DIMC, 13);
  para('3 本の差は X を大きくしてもほとんど増えない（差の項は 1/p² の大きさで、和が収まる）。1 次の項 1/p は 3 つとも同じ。γ_p − d_p = (p² + p − 1) / (p²(p² − 1))。', rx + 16, ry + 194, 338, DIMC, 13, 21);
  drawSelfTest();
}
function setFromMouse5() { let g = plotBox5(); if (hitBox(g.x, g.y, g.w, g.h)) xSel5 = clampv(Math.round((mouseX - g.x) / g.w * X_MAX5), 2, X_MAX5); }
function mousePressed() { setFromMouse5(); }
function mouseDragged() { setFromMouse5(); }
function keyPressed() {
  if (key === RIGHT_ARROW) xSel5 = Math.min(X_MAX5, xSel5 + 20);
  else if (key === LEFT_ARROW) xSel5 = Math.max(2, xSel5 - 20);
  else if (key === 's' || key === 'S') saveCanvas('three_rates', 'png');
  return false;
}

// やってみよう
// 1. p = 2 で 3 つの速さを分数で計算しよう（1/4、1/2、2/3）。p = 23 では？ 差は p が大きいとどうなる？
// 2. X を動かして、黒い線と log X の差を見よう。ほぼ一定？（メルテンスの評価。シリーズ 91 の 13）
// 3. γ_p − 1/p = 1/(p(p² − 1))、1/p − d_p = 1/p²。どちらの差が大きい？ グラフの 3 本の間隔と合っている？
// 4. 速さがちがっても「1 次の項が同じ」なら、X が大きいところでの増え方は同じになる。なぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ps = primeListUpTo(100), okA = true, okB = true, okC = true, okD = true;
  for (let p of ps) {
    let v = frRateV(p), d = frRateD(p), gm = frRateG(p);
    if (!(frCmp(d, v) < 0 && frCmp(v, gm) < 0)) okA = false;
    if (!frEq(frSub(gm, d), fr(p * p + p - 1, p * p * (p * p - 1)))) okB = false;
    if (!frEq(frSub(v, d), fr(1, p * p)) || !frEq(frSub(gm, v), fr(1, p * (p * p - 1)))) okC = false;
    let s = fr(0); for (let e = 1; e <= 9; e += 2) s = frAdd(s, fr(1n, powB(p, e)));           // 1/p + 1/p³ + … + 1/p⁹
    if (!frEq(frSub(gm, s), frMul(gm, fr(1n, powB(p, 10))))) okD = false;
  }
  check('p < 100 の ' + ps.length + ' 個の素数で d_p < 1/p < γ_p（分数で正確に）', ps.length === 25 && okA);
  check('γ_p − d_p = (p² + p − 1) / (p²(p² − 1))（分数で一致）', okB);
  check('1/p − d_p = 1/p²、γ_p − 1/p = 1/(p(p² − 1))', okC);
  check('γ_p −（1/p + 1/p³ + … + 1/p⁹）= γ_p / p¹⁰（等比級数の残りが正確に合う）', okD);
  let n = pList5.length;
  check('和は d、1/p、γ の順に大きく、差は小さい（X = 2000：' + fmtN(cum5.d[n], 3) + ' < ' + fmtN(cum5.v[n], 3) + ' < ' + fmtN(cum5.g[n], 3) + '）', cum5.d[n] < cum5.v[n] && cum5.v[n] < cum5.g[n] && cum5.g[n] - cum5.d[n] < 1 && n === 303);
  check('Σ (log p)/p は log X − 2 と log X のあいだ（X = 100, 500, 2000。メルテンスの評価の形）', [100, 500, 2000].every((X) => { let k = countUpTo5(X); return cum5.v[k] < Math.log(X) && cum5.v[k] > Math.log(X) - 2; }));
  check('はじめの状態はそのまま（X = 500）', xSel5 === 500);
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
// ---- 整数の道具（ふつうの数で足りる範囲）
function isPrimeN(n) { if (n < 2) return false; for (let q = 2; q * q <= n; q++) if (n % q === 0) return false; return true; }
function primeListUpTo(n) { let out = []; for (let k = 2; k <= n; k++) if (isPrimeN(k)) out.push(k); return out; }
function vpInt(n, p) { n = Math.abs(n); if (n === 0) return Infinity; let v = 0; while (n % p === 0) { n /= p; v++; } return v; }   // 付値：n が p で何回割れるか
function legendreV(a, p) { let s = 0; for (let q = p; q <= a; q *= p) s += Math.floor(a / q); return s; }               // v_p(a!) = Σ_e ⌊a / p^e⌋
function legendreOdd(a, p) { let s = 0, e = 1; for (let q = p; q <= a; q *= p, e++) if (e & 1) s += Math.floor(a / q); return s; }   // e が奇数の項だけ
function intSqrt(n) { let r = Math.floor(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r; }
// ---- 正確な計算の道具（BigInt と、BigInt の分数 [分子, 分母]。分母はいつも正で、約分してある）
function bgcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { let t = a % b; a = b; b = t; } return a; }
function babs(a) { return a < 0n ? -a : a; }
function fr(n, d) { n = BigInt(n); d = d === undefined ? 1n : BigInt(d); if (d < 0n) { n = -n; d = -d; } let g = bgcd(n, d) || 1n; return [n / g, d / g]; }
function frAdd(a, b) { return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function frSub(a, b) { return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
function frMul(a, b) { return fr(a[0] * b[0], a[1] * b[1]); }
function frCmp(a, b) { let l = a[0] * b[1], r = b[0] * a[1]; return l < r ? -1 : l > r ? 1 : 0; }
function frEq(a, b) { return a[0] === b[0] && a[1] === b[1]; }
function frNum(a) { return Number(a[0]) / Number(a[1]); }
function frStr(a) { return a[1] === 1n ? String(a[0]) : a[0] + '/' + a[1]; }
function vpBig(n, p) { p = BigInt(p); n = babs(n); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function vpFr(a, p) { return vpBig(a[0], p) - vpBig(a[1], p); }           // 分数の付値（分母が p で割れると負）
function factorialB(n) { let f = 1n; for (let k = 2n; k <= BigInt(n); k++) f *= k; return f; }
function powB(b, e) { return BigInt(b) ** BigInt(e); }
function modPowB(b, e, m) { b = ((b % m) + m) % m; let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function detB(M) {                       // BigInt の行列式（分数を使わないバレイスの消去法）
  let n = M.length, A = M.map((r) => r.slice()), sgn = 1n, prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (A[k][k] === 0n) { let s = -1; for (let i = k + 1; i < n; i++) if (A[i][k] !== 0n) { s = i; break; } if (s < 0) return 0n; let t = A[k]; A[k] = A[s]; A[s] = t; sgn = -sgn; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) A[i][j] = (A[i][j] * A[k][k] - A[i][k] * A[k][j]) / prev;
    prev = A[k][k];
  }
  return n ? sgn * A[n - 1][n - 1] : 1n;
}
function gramB(rows) { return rows.map((a) => rows.map((b) => { let s = 0n; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; })); }   // グラム行列（内積の表）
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
