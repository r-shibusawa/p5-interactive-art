// ============================================
// 11 3 つの「2 乗の費用」 ─ 重複度 m の利得は m に比例し、費用は m² に比例し、予算は 1 次。だから m は √（予算）のあたりで止まる。
// この形が 3 か所に出てくる、という読み方：
//   曲線（ボンビエリ）：重複度 r、r·r ≲ Q　　テータの塔：1 段あたりの費用 ∝ m で、m 段の合計 ∝ m²　　テンソル：周波数 1/m の信号が m 個で、合計 ∝ m²
// 似ているのは型であって議論ではない。2 つの新しい証明の「2 乗の費用」が同じ 1 つの制約なのかどうかは分からない、と Eto の解説は書いている。
// 【古典】ボンビエリの場合の数（左の図は実際の数）。【読み】中と右は型だけの模式図（Eto の解説による）。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ← → 予算を動かす　↑ ↓ 種数 g（左の図）　S 画像を保存
// ============================================

const BUDGETS11 = [25, 49, 121, 169, 289, 361, 529, 841];   // ★ 予算の候補（左の図では Q = r²、r は素数）
let bi11 = 2, genus11 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function poleOrder11(r, g) { let Q = r * r; return (r - 1) * r + (r + 2 * g) * Q; }       // 極の位数の上界 a·r + b·Q（a = r − 1、b = r + 2g）
function fixedCost11(r, g) { return (2 * g + 1) * r * r - r; }                           // 固定費 c = (2g + 1)·Q − r
function stopPoint11(budget) { return intSqrt(budget); }                                 // 費用 m² が予算に収まる最大の m
function drawPanel11(x, y, w, h, col, title, lines, budget, labM, labB) {
  panelBox(x, y, w, h, col);
  note(title, x + 14, y + 28, col, 17);
  let g = { x: x + 50, y: y + 56, w: w - 80, h: h - 250, x0: 0, x1: 34, y0: 0, y1: 900 };
  plotAxes(g, labM, '', [0, 10, 20, 30], [0, 300, 600, 900]);
  let xs = [], gain = [], cost = []; for (let m = 0; m <= 34; m += 0.5) { xs.push(m); gain.push(m * 12); cost.push(m * m <= 900 ? m * m : NaN); }
  drawCurve(g, xs, cost, col, 2.5); drawCurve(g, xs, gain, DIMC, 2);
  stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([6, 4]); line(g.x, gY(g, budget), g.x + g.w, gY(g, budget)); drawingContext.setLineDash([]);
  let ms = Math.sqrt(budget); noStroke(); fill(...INK); circle(gX(g, ms), gY(g, budget), 10);
  note(labB + ' = ' + budget, g.x + 6, gY(g, budget) - 6, INK, 12);
  note('止まるところ：' + labM.split('（')[0] + ' ≈ √' + budget + ' = ' + fmtN(ms, 1), g.x + 10, g.y + 20, INK, 13);
  note('費用 ∝ m²', gX(g, 26), gY(g, 676) - 8, col, 12); note('利得 ∝ m', gX(g, 26), gY(g, 312) + 18, DIMC, 12);
  let yy = g.y + g.h + 52; for (let s of lines) yy = para(s, x + 14, yy, w - 28, s[0] === '【' ? DIMC : INK, 13, 20) + 6;
}

function draw() {
  paperBg();
  hudTitle('3 つの「2 乗の費用」：利得は m、費用は m²、予算は 1 次', '← → 予算を動かす　↑ ↓ 種数 g（左の図）　S 画像を保存');
  tierLine('【古典】左（ボンビエリ）は実際の数　【読み】中と右は型だけの模式図。似ているのは型であって議論ではない（Eto の解説による）');
  let B = BUDGETS11[bi11], r = stopPoint11(B), pw = (width - 60 - 32) / 3, py = 104, ph = height - py - 44, g = genus11;
  drawPanel11(30, py, pw, ph, INK, '曲線の点を数える（ボンビエリ）', [
    'Q = ' + B + '、r = ' + r + '、種数 g = ' + g + '：極の位数 ≤ (r − 1)·r + (r + 2g)·Q = ' + poleOrder11(r, g),
    '= r·Q + c、固定費 c = (2g + 1)·Q − r = ' + fixedCost11(r, g) + '。r で割ると c/r = ' + (fixedCost11(r, g) / r) + ' ≈ (2g + 1)·√Q',
    '【古典】重複度 r を Q の平方根までしか上げられない（r·r ≲ Q）ので、点の数の誤差は √Q の大きさになる（シリーズ 92 の 05、14）'], B, '重複度 r（= m）', '予算 Q');
  drawPanel11(30 + pw + 16, py, pw, ph, MADDER, 'テータの塔', [
    '段の数 m。1 段あたりの費用が m に比例し、m 段の合計は m² に比例。予算は x くらい → m ≈ √x',
    '【読み】Eto の解説による、短くした証明の読み方。この教材では段ごとの費用の中身は扱わない。図は型だけの模式図で、数は左の図と同じ曲線'], B, '段の数 m', '予算 x');
  drawPanel11(30 + 2 * (pw + 16), py, pw, ph, COBALT, 'テンソル', [
    '1 つの出力に m 個の因子。それぞれが周波数 1/m くらいの信号を使い、1 つあたりの費用が m に比例。合計は m² に比例。予算は X くらい',
    '【読み】Eto の解説による読み方（シリーズ 92 の 13「方向で刻む時計」、14「1/2 はどこから来るか」）。図は型だけの模式図'], B, '因子の数 m', '予算 X');
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) bi11 = Math.min(BUDGETS11.length - 1, bi11 + 1);
  else if (key === LEFT_ARROW) bi11 = Math.max(0, bi11 - 1);
  else if (key === UP_ARROW) genus11 = Math.min(5, genus11 + 1);
  else if (key === DOWN_ARROW) genus11 = Math.max(0, genus11 - 1);
  else if (key === 's' || key === 'S') saveCanvas('quadratic_costs', 'png');
  return false;
}

// やってみよう
// 1. 予算を 4 倍くらいにすると（121 → 529）、止まるところの m は何倍になる？
// 2. 左の図で g を変えよう。c/r は (2g + 1)·r − 1。g = 0（直線のようなもの）ではいくつ？
// 3. 「型が同じ」と「議論が同じ」はどうちがう？ 3 つの図の説明文を読みくらべて、自分の言葉で言ってみよう
// 4. もし費用が m² ではなく m^1.5 で増えるなら、止まるところは予算の何乗になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true, cntA = 0;
  for (let r = 2; r <= 40; r++) for (let g = 0; g <= 6; g++) { cntA++; let Q = r * r; if (poleOrder11(r, g) !== r * Q + fixedCost11(r, g)) okA = false; if (fixedCost11(r, g) !== r * ((2 * g + 1) * r - 1)) okA = false; }
  check('(r − 1)·r + (r + 2g)·Q = r·Q + (2g + 1)·Q − r、c/r = (2g + 1)·r − 1（r = 2〜40、g = 0〜6 の ' + cntA + ' 通り、整数で）', okA && cntA === 273);
  check('予算の候補はどれも素数の 2 乗（r = ' + BUDGETS11.map(stopPoint11).join(', ') + '）', BUDGETS11.every((B) => { let r = stopPoint11(B); return r * r === B && isPrimeN(r); }));
  let okB = true; for (let B = 1; B <= 2000; B++) { let m = stopPoint11(B); if (!(m * m <= B && (m + 1) * (m + 1) > B)) okB = false; }
  check('予算 1〜2000：費用 m² が収まる最大の m は ⌊√予算⌋', okB);
  let okC = true; for (let k = 0; k + 1 < 8; k++) { let a = 100 * Math.pow(4, k), b = 4 * a; if (stopPoint11(b) !== 2 * stopPoint11(a)) okC = false; }
  check('予算を 4 倍にすると、止まるところはちょうど 2 倍（100, 400, 1600, …）', okC);
  check('利得 12·m と費用 m² が交わるのは m = 12（図の 2 本の線）', [11, 12, 13].map((m) => Math.sign(m * m - 12 * m)).join(',') === '-1,0,1');
  check('はじめの状態はそのまま（予算 121、g = 1）', BUDGETS11[bi11] === 121 && genus11 === 1);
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
