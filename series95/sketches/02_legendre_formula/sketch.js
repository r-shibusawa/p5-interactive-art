// ============================================
// 02 階乗は素数で何回割れるか ─ ルジャンドルの公式 v_p(a!) = ⌊a/p⌋ + ⌊a/p²⌋ + ⌊a/p³⌋ + …（v_p = 付値：p で割れる回数）。
// このうち e が奇数の項 ⌊a/p⌋ + ⌊a/p³⌋ + … だけを足すと、傾きは γ_p = 1/p + 1/p³ + … = p / (p² − 1) になる。
// 【古典】ルジャンドルの公式。【読み】Eto の解説では、テータの塔の証明で「テータ関数の a 回微分が p の γ_p·a 乗で割れる（端数を除いて）」と説明されている。
// ここで確かめるのは階乗の計算だけ。証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// 1〜6 素数 p（2, 3, 5, 7, 11, 13）　← → a を動かす　グラフをドラッグ a　S 画像を保存
// ============================================

const P_LIST2 = [2, 3, 5, 7, 11, 13];    // ★ 素数の候補
const A_MAX2 = 240;                      // ★ a の最大
let pi2 = 1, a2 = 100;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function vpFactDirect(a, p) { let s = 0; for (let k = 1; k <= a; k++) s += vpInt(k, p); return s; }   // 1, 2, …, a を 1 つずつ p で割って数える
function digitSum2(a, p) { let s = 0; while (a > 0) { s += a % p; a = Math.floor(a / p); } return s; }   // p 進法で書いたときの桁の和
function gammaRate(p) { return p / (p * p - 1); }
function plotBox2() { let p = P_LIST2[pi2]; return { x: 80, y: 130, w: width - 520, h: height - 130 - 80, x0: 0, x1: A_MAX2, y0: 0, y1: Math.ceil(A_MAX2 / (p - 1) / 10) * 10 }; }

function draw() {
  paperBg();
  let p = P_LIST2[pi2], g = plotBox2();
  hudTitle('階乗は素数で何回割れるか：v_p(a!) = Σ ⌊a / p^e⌋', '1〜6 素数 p（2, 3, 5, 7, 11, 13）　← → a を動かす　グラフをドラッグ a　S 画像を保存');
  tierLine('【古典】ルジャンドルの公式　【読み】e が奇数の項の傾き γ_p が、テータの塔の証明の「割り切れの速さ」（Eto の解説による）');
  let xt = [0, 60, 120, 180, 240], yt = []; for (let v = 0; v <= g.y1; v += g.y1 / 5) yt.push(v);
  plotAxes(g, 'a', 'p = ' + p + ' で割れる回数', xt, yt);
  let xs = [], full = [], odd = [];
  for (let a = 0; a <= A_MAX2; a++) { xs.push(a); full.push(legendreV(a, p)); odd.push(legendreOdd(a, p)); }
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([6, 5]);
  line(gX(g, 0), gY(g, 0), gX(g, A_MAX2), gY(g, A_MAX2 / (p - 1)));
  stroke(...MADDER); line(gX(g, 0), gY(g, 0), gX(g, A_MAX2), gY(g, gammaRate(p) * A_MAX2)); drawingContext.setLineDash([]);
  drawStairs2(g, xs, full, INK); drawStairs2(g, xs, odd, MADDER);
  stroke(...INK); strokeWeight(1); line(gX(g, a2), g.y, gX(g, a2), g.y + g.h);
  noStroke(); fill(...INK); circle(gX(g, a2), gY(g, full[a2]), 9); fill(...MADDER); circle(gX(g, a2), gY(g, odd[a2]), 9);
  legend(g.x + 16, g.y + 20, [[INK, 'v_p(a!)（全部の項）'], [MADDER, 'e が奇数の項だけ'], [DIMC, '点線：傾き 1/(p − 1) と γ_p = p/(p² − 1)']]);
  // 右：項の内訳
  let rx = width - 400, ry = 130; panelBox(rx, ry, 370, height - ry - 80);
  note('a = ' + a2 + '、p = ' + p, rx + 16, ry + 30, INK, 19);
  let y = ry + 62, e = 1;
  for (let q = p; q <= a2 && e <= 9; q *= p, e++) { note('e = ' + e + '：⌊' + a2 + ' / ' + q + '⌋ = ' + Math.floor(a2 / q), rx + 16, y, e & 1 ? MADDER : INK, 15); y += 23; }
  if (e === 1) { note('（p > a なので、項は 1 つもない）', rx + 16, y, DIMC, 14); y += 23; }
  y += 8; note('全部の和 v_p(a!) = ' + full[a2], rx + 16, y, INK, 16); y += 24;
  note('= (a − 桁の和) / (p − 1) = (' + a2 + ' − ' + digitSum2(a2, p) + ') / ' + (p - 1), rx + 16, y, DIMC, 14); y += 30;
  note('e が奇数の項の和 = ' + odd[a2], rx + 16, y, MADDER, 16); y += 24;
  note('γ_p · a = ' + p + '/' + (p * p - 1) + ' × ' + a2 + ' = ' + fmtN(gammaRate(p) * a2, 3), rx + 16, y, MADDER, 15); y += 24;
  note('ずれ（端数）= ' + fmtN(gammaRate(p) * a2 - odd[a2], 3) + '　≤ log_p(a) + 1 = ' + fmtN(a2 > 0 ? Math.log(a2) / Math.log(p) + 1 : 1, 3), rx + 16, y, DIMC, 14); y += 34;
  para('γ_p = 1/p + 1/p³ + 1/p⁵ + … は 1/p より少し大きい。p が大きいほど 1/p に近い（3 つの速さのくらべは 05 へ）。', rx + 16, y, 338, DIMC, 13, 21);
  drawSelfTest();
}
function drawStairs2(g, xs, ys, col) {    // 階段：a が 1 増えるところで段になる
  let pts = []; for (let i = 0; i < xs.length; i++) { if (i > 0) pts.push([gX(g, xs[i]), gY(g, ys[i - 1])]); pts.push([gX(g, xs[i]), gY(g, ys[i])]); }
  stroke(...col); strokeWeight(2); polyline(pts);
}
function setFromMouse2() { let g = plotBox2(); if (hitBox(g.x, g.y, g.w, g.h)) a2 = clampv(Math.round((mouseX - g.x) / g.w * A_MAX2), 0, A_MAX2); }
function mousePressed() { setFromMouse2(); }
function mouseDragged() { setFromMouse2(); }
function keyPressed() {
  if (key >= '1' && key <= '6') pi2 = Number(key) - 1;
  else if (key === RIGHT_ARROW) a2 = Math.min(A_MAX2, a2 + 1);
  else if (key === LEFT_ARROW) a2 = Math.max(0, a2 - 1);
  else if (key === 's' || key === 'S') saveCanvas('legendre_formula', 'png');
  return false;
}

// やってみよう
// 1. p = 3、a = 9 で、9! = 362880 が 3 で何回割れるかを紙で数え、画面の v_p(a!) とくらべよう
// 2. a を 1 ずつ増やして、階段が 2 段いっぺんに上がるところをさがそう。それはどんな a？
// 3. 赤い階段（e が奇数の項）は、いつも赤い点線（γ_p · a）の下にある。なぜ？（⌊ ⌋ は切り捨て）
// 4. p を大きくすると、黒い階段と赤い階段の差は小さくなる。差の傾きは 1/p² + 1/p⁴ + … = 1/(p² − 1)。p = 13 ではいくつ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, okB = true, okC = true, okD = true, cnt = 0, worst = 0;
  for (let p of P_LIST2) for (let a = 0; a <= 500; a++) {
    let v = legendreV(a, p), o = legendreOdd(a, p); cnt++;
    if (v !== vpFactDirect(a, p)) okA = false;
    if (v * (p - 1) !== a - digitSum2(a, p)) okB = false;
    let gap = gammaRate(p) * a - o; worst = Math.max(worst, gap);
    if (a >= 1 && !(gap > -1e-9 && gap <= Math.log(a) / Math.log(p) + 1)) okC = false;
    if (!(o <= v && o >= Math.floor(a / p))) okD = false;
  }
  check('公式 Σ ⌊a/p^e⌋ = 1 つずつ割って数えた回数（a ≤ 500、p ≤ 13、' + cnt + ' 通り）', okA && cnt === 6 * 501);
  check('v_p(a!) = (a − p 進法の桁の和) / (p − 1)', okB);
  check('0 ≤ γ_p·a −（奇数の項の和）≤ log_p(a) + 1（いちばん大きいずれ ' + fmtN(worst, 3) + '）', okC && worst > 1);
  check('⌊a/p⌋ ≤ 奇数の項の和 ≤ v_p(a!)', okD);
  check('実際の階乗でも：v_3(30!) = ' + vpBig(factorialB(30), 3) + '、v_2(50!) = ' + vpBig(factorialB(50), 2), vpBig(factorialB(30), 3) === legendreV(30, 3) && vpBig(factorialB(50), 2) === legendreV(50, 2) && legendreV(30, 3) === 14);
  check('γ_p = p/(p² − 1) は 1/p + 1/p³ + … の和（p = 2〜13、1e-12）', P_LIST2.every((p) => { let s = 0; for (let e = 1; e < 80; e += 2) s += Math.pow(p, -e); return near(s, gammaRate(p), 1e-12); }));
  check('はじめの状態はそのまま（p = 3、a = 100）', P_LIST2[pi2] === 3 && a2 === 100);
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
