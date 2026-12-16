// ============================================
// 01 3 つの必要 ─ 素数の和を抑える証明に必要なものを、「割り切れ」「増幅」「費用の管理」の 3 つに分けて考える読み方。
// 利得を m 回数え、固定費は 1 回だけ払うと、不等式 m ×（余り）≤（予算 x）になり、余りの上界は x / m に下がる。
// しかし m 回くり返す費用が m² で増えると、m² ≤ x までしか進めない → m ≈ √x、余り ≲ √x（平方根の大きさ）。
// 【読み】この 3 つの分け方と不等式の型は Eto の解説による。ここの計算は型を見るための模型で、証明そのものではない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ← → 重複度 m　↑ ↓ 予算 x　グラフをドラッグ m を動かす　S 画像を保存
// ============================================

const X_LIST1 = [100, 400, 1600, 6400, 25600, 102400];   // ★ 予算 x の候補
let xi1 = 2, m1 = 12;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function bestM1(x) { return intSqrt(x); }                 // 費用 m² が予算 x に収まるいちばん大きい m
function boundAt1(x, m) { return x / m; }                 // m ×（余り）≤ x から出る、余りの上界
function plotBox1() { let x = X_LIST1[xi1]; return { x: 90, y: 330, w: width - 520, h: height - 330 - 90, x0: 0, x1: Math.log10(x), y0: 0, y1: Math.log10(x) }; }

function draw() {
  paperBg();
  hudTitle('3 つの必要：割り切れ・増幅・費用の管理', '← → 重複度 m　↑ ↓ 予算 x　グラフをドラッグ m を動かす　S 画像を保存');
  tierLine('【読み】3 つの分け方と不等式の型は Eto の解説による。ここの数は型を見るための模型。どちらが優れているかは述べない');
  let x = X_LIST1[xi1], mb = bestM1(x), okM = m1 * m1 <= x;
  // 3 枚の札
  let cards = [['① 割り切れ', '素数ごとの節約。たくさんの素数で割り切れることが先に分かっている整数（のようなもの）を作る。その大きさは、素数を知らなくても測れる', INK],
    ['② 増幅', '利得を m 回数え、固定費は 1 回だけ払う。すると m ×（余り）≤（予算）となり、右辺に m がつかない', INK],
    ['③ 費用の管理', '増幅には費用がかかる。1 回あたりの費用が m に比例すると、合計は m²。これが予算 x に収まらなければならない', INK]];
  let cw = (width - 60 - 32) / 3;
  for (let j = 0; j < 3; j++) { let cx = 30 + j * (cw + 16); panelBox(cx, 100, cw, 118); note(cards[j][0], cx + 14, 126, INK, 17); para(cards[j][1], cx + 14, 150, cw - 28, DIMC, 13, 20); }
  // 不等式
  note('m ×（余り）≤ x　→　余り ≤ x / m = ' + x + ' / ' + m1 + ' = ' + fmtN(boundAt1(x, m1), 2), 30, 256, INK, 19);
  note('費用 m² = ' + m1 * m1 + (okM ? ' ≤ ' : ' > ') + 'x = ' + x + (okM ? '　予算に収まる' : '　予算をこえる（この m は使えない）'), 30, 286, okM ? OKC : BADC, 17);
  // グラフ（両対数）
  let g = plotBox1(), L = Math.log10(x), ticks = []; for (let t = 0; t <= L + 1e-9; t++) ticks.push(t);
  plotAxes(g, '重複度 m（10 の何乗か）', '余りの上界 x / m（10 の何乗か）', ticks, ticks);
  noStroke(); fill(BADC[0], BADC[1], BADC[2], 28); rect(gX(g, L / 2), g.y, g.x + g.w - gX(g, L / 2), g.h);
  note('m² > x：費用が予算をこえる', gX(g, L / 2) + 10, g.y + 22, BADC, 13);
  stroke(...INK); strokeWeight(2.5); line(gX(g, 0), gY(g, L), gX(g, L), gY(g, 0));
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, L / 2), gX(g, L / 2), gY(g, L / 2)); line(gX(g, L / 2), gY(g, L / 2), gX(g, L / 2), g.y + g.h); drawingContext.setLineDash([]);
  note('√x = ' + fmtN(Math.sqrt(x), 1), g.x + 8, gY(g, L / 2) - 6, DIMC, 13);
  let px = gX(g, Math.log10(m1)), py = gY(g, Math.log10(boundAt1(x, m1)));
  noStroke(); fill(...(okM ? OKC : BADC)); circle(px, py, 14);
  note('m = ' + m1, px + 12, py - 8, okM ? OKC : BADC, 14);
  // 右の説明
  let rx = width - 400, ry = 330; panelBox(rx, ry, 370, 300);
  note('いちばんよい m', rx + 16, ry + 28, INK, 16);
  note('m² ≤ x となる最大の m = ' + mb, rx + 16, ry + 58, INK, 15);
  note('そのときの上界 x / m = ' + fmtN(boundAt1(x, mb), 2), rx + 16, ry + 82, INK, 15);
  note('√x = ' + fmtN(Math.sqrt(x), 2), rx + 16, ry + 106, DIMC, 15);
  para('予算 x を 4 倍にすると、上界は 2 倍にしかならない。「余りは x の平方根の大きさ」という形は、素数の個数の誤差が √x の大きさ、というリーマン予想の形と同じ。', rx + 16, ry + 140, 338, DIMC, 13, 21);
  para('この模型は型だけを見るもの。2 つの証明の中で実際に何が「余り」「予算」「費用」にあたるかは、11 と 12 へ。', rx + 16, ry + 236, 338, DIMC, 13, 21);
  drawSelfTest();
}
function setFromMouse1() { let g = plotBox1(); if (hitBox(g.x, g.y, g.w, g.h)) m1 = clampv(Math.round(Math.pow(10, (mouseX - g.x) / g.w * g.x1)), 1, X_LIST1[xi1]); }
function mousePressed() { setFromMouse1(); }
function mouseDragged() { setFromMouse1(); }
function keyPressed() {
  let x = X_LIST1[xi1];
  if (key === RIGHT_ARROW) m1 = Math.min(x, m1 + Math.max(1, Math.round(m1 * 0.1)));
  else if (key === LEFT_ARROW) m1 = Math.max(1, m1 - Math.max(1, Math.round(m1 * 0.1)));
  else if (key === UP_ARROW) { xi1 = Math.min(X_LIST1.length - 1, xi1 + 1); }
  else if (key === DOWN_ARROW) { xi1 = Math.max(0, xi1 - 1); m1 = Math.min(m1, X_LIST1[xi1]); }
  else if (key === 's' || key === 'S') saveCanvas('three_needs', 'png');
  return false;
}

// やってみよう
// 1. m を 1 から増やしていこう。余りの上界 x / m はどこまで下がる？ 赤い領域に入るのは m がいくつのとき？
// 2. ↑ で x を 4 倍にすると、いちばんよい上界は何倍になる？
// 3. もし費用が m² ではなく m³ で増えるなら、いちばんよい m と上界は x の何乗になる？（紙で計算してみよう）
// 4. 「利得を m 回数える」のに「費用も m 倍」では得をしない。それはなぜ？（シリーズ 92 の 06「累乗では得をしない」）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, okB = true, okC = true, cnt = 0;
  for (let x = 2; x <= 3000; x++) {
    let mb = bestM1(x); cnt++;
    if (!(mb * mb <= x && (mb + 1) * (mb + 1) > x)) okA = false;
    let best = Infinity, arg = 0; for (let m = 1; m * m <= x; m++) if (boundAt1(x, m) < best) { best = boundAt1(x, m); arg = m; }
    if (arg !== mb) okB = false;
    if (!(best >= Math.sqrt(x) - 1e-9 && best < Math.sqrt(x) + 3)) okC = false;
  }
  check('x = 2〜3000：m² ≤ x となる最大の m は ⌊√x⌋（' + cnt + ' 通り）', okA && cnt === 2999);
  check('総当たり：費用が収まる m の中で、上界 x / m がいちばん小さいのは m = ⌊√x⌋', okB);
  check('そのときの上界は √x 以上、√x + 3 未満（平方根の大きさ）', okC);
  check('x を 4 倍にすると、いちばんよい上界はちょうど 2 倍（x = 100, 400, …）', X_LIST1.every((x, i) => i === 0 || near(boundAt1(x, bestM1(x)), 2 * boundAt1(X_LIST1[i - 1], bestM1(X_LIST1[i - 1])))));
  check('はじめの状態はそのまま（x = 1600、m = 12）', X_LIST1[xi1] === 1600 && m1 === 12);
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
