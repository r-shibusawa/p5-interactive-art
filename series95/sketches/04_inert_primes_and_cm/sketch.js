// ============================================
// 04 虚数乗法と「そのままの素数」 ─ 曲線 y² = x³ − x には、(x, y) → (−x, i·y) という余分な対称性がある（i² = −1。虚数乗法という）。
// F_p（p で割った余りの世界）の上で点を全部数えると、p を 4 で割って 3 余る素数では、点の数（無限遠点も入れる）がちょうど p + 1 になる。
// そういう素数は、ガウス整数 Z[i] の中でも素数のまま（「そのままの素数」。シリーズ 91 の 14）。p ≡ 1 (mod 4) では a_p = p + 1 − 点の数 が 0 でない。
// 【古典】点の数え上げとハッセの評価 |a_p| ≤ 2√p。【読み】Eto の解説では、テータの塔の証明は虚数乗法をもつ楕円曲線と、そのままの素数（そこで形式群が高さ 2 になる）を使う、と説明されている。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ← → 素数 p を選ぶ　棒をクリック p を選ぶ　S 画像を保存
// ============================================

const P_MAX4 = 300;                      // ★ 素数の上限
let pList4 = [], count4 = {}, sel4 = 4;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  pList4 = primeListUpTo(P_MAX4).filter((p) => p > 2);
  for (let p of pList4) count4[p] = countPoints4(p);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function curveRhs4(x, p) { return (((x * x) % p * x - x) % p + p) % p; }       // x³ − x を p で割った余り
function countPoints4(p) {               // y² = x³ − x の F_p 上の点の数（無限遠点 1 つを入れる）
  let sqCount = new Array(p).fill(0); for (let y = 0; y < p; y++) sqCount[(y * y) % p]++;   // 余り r になる y の個数
  let n = 1; for (let x = 0; x < p; x++) n += sqCount[curveRhs4(x, p)];
  return n;
}
function traceOf4(p) { return p + 1 - count4[p]; }                           // フロベニウスの跡 a_p
function barBox4() { return { x: 70, y: 130, w: width - 140, h: 250, x0: 0, x1: pList4.length, y0: -36, y1: 36 }; }

function draw() {
  paperBg();
  let p = pList4[sel4], g = barBox4(), ap = traceOf4(p), inert = p % 4 === 3;
  hudTitle('虚数乗法と「そのままの素数」：y² = x³ − x の点を数える', '← → 素数 p を選ぶ　棒をクリック p を選ぶ　S 画像を保存');
  tierLine('【古典】点の数え上げ・ハッセの評価　【読み】そのままの素数で高さ 2 になる、というのは Eto の解説による説明（ここでは確かめない）');
  // 棒グラフ：a_p
  plotAxes(g, '素数 p（3 〜 ' + P_MAX4 + '）', 'a_p = p + 1 −（点の数）', [], [-30, -15, 0, 15, 30]);
  let bw = g.w / pList4.length, up = [], dn = [];
  for (let k = 0; k < pList4.length; k++) { let q = pList4[k]; up.push([gX(g, k + 0.5), gY(g, 2 * Math.sqrt(q))]); dn.push([gX(g, k + 0.5), gY(g, -2 * Math.sqrt(q))]); }
  stroke(...DIMC); strokeWeight(1); drawingContext.setLineDash([4, 4]); polyline(up); polyline(dn); drawingContext.setLineDash([]);
  stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  for (let k = 0; k < pList4.length; k++) {
    let q = pList4[k], a = traceOf4(q), x = gX(g, k + 0.5), y0 = gY(g, 0), in3 = q % 4 === 3;
    if (k === sel4) { noStroke(); fill(INK[0], INK[1], INK[2], 26); rect(x - bw / 2, g.y, bw, g.h); }
    if (in3) { noStroke(); fill(...MADDER); circle(x, y0, 6); } else { noStroke(); fill(...INK); rect(x - bw * 0.3, Math.min(y0, gY(g, a)), bw * 0.6, Math.abs(gY(g, a) - y0)); }
  }
  note('点線：±2√p（ハッセの評価）', g.x + 10, g.y + 18, DIMC, 12);
  legend(g.x + g.w - 330, 100, [[MADDER, 'p ≡ 3 (mod 4)：a_p = 0（赤い点）'], [INK, 'p ≡ 1 (mod 4)：a_p ≠ 0']]);
  // 下左：F_p の上の点（p が小さいときだけ絵にする）
  let gx = 70, gy = 440, gs = height - gy - 50;
  if (p <= 61) {
    let cs = gs / p; stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(gx, gy, gs, gs);
    noStroke(); fill(...(inert ? MADDER : INK));
    for (let x = 0; x < p; x++) { let r = curveRhs4(x, p); for (let y = 0; y < p; y++) if ((y * y) % p === r) circle(gx + (x + 0.5) * cs, gy + gs - (y + 0.5) * cs, Math.max(3, cs * 0.6)); }
    note('F_' + p + ' の上の点 (x, y)：' + (count4[p] - 1) + ' 個 + 無限遠点 1 個', gx, gy - 10, INK, 14);
  } else { panelBox(gx, gy, gs, gs); para('p > 61 では点の絵は省く（数は右に表示）。← で小さい p にもどせる。', gx + 16, gy + 30, gs - 32, DIMC, 13, 21); }
  // 下右：数
  let rx = gx + gs + 40, rw = width - rx - 30; panelBox(rx, gy, rw, gs, inert ? MADDER : null);
  note('p = ' + p + '　（4 で割ると ' + (p % 4) + ' 余る）', rx + 18, gy + 34, INK, 20);
  note('点の数 = ' + count4[p] + '　　p + 1 = ' + (p + 1) + '　　a_p = ' + ap, rx + 18, gy + 68, inert ? MADDER : INK, 18);
  note('ハッセの評価：|a_p| = ' + Math.abs(ap) + ' ≤ 2√p = ' + fmtN(2 * Math.sqrt(p), 2), rx + 18, gy + 98, DIMC, 15);
  let y = gy + 132;
  if (inert) y = para('p ≡ 3 (mod 4)：−1 は p を法として平方数でない。x と −x の一方だけが y をちょうど 2 つもつ（x³ − x = 0 のところを除く）ので、点の数はいつも p + 1。Z[i] の中でも p は素数のまま。', rx + 18, y, rw - 36, INK, 14, 23);
  else { let h = Math.abs(ap) / 2, b = Math.round(Math.sqrt(p - h * h)); y = para('p ≡ 1 (mod 4)：p は 2 つの平方数の和に書ける。p = ' + h + '² + ' + b + '² で、|a_p| = 2 × ' + h + '。Z[i] の中では p = (' + h + ' + ' + b + 'i)(' + h + ' − ' + b + 'i) と分かれる（シリーズ 94 の 12「楕円曲線の点の数とテータ」）。', rx + 18, y, rw - 36, INK, 14, 23); }
  para('虚数乗法：点 (x, y) が曲線の上にあれば (−x, i·y) も上にある（(iy)² = −y² = (−x)³ − (−x)）。i が F_p の中にあるのは p ≡ 1 (mod 4) のときだけ。', rx + 18, y + 10, rw - 36, DIMC, 13, 21);
  drawSelfTest();
}
function mousePressed() { let g = barBox4(); if (hitBox(g.x, g.y, g.w, g.h)) sel4 = clampv(Math.floor((mouseX - g.x) / g.w * pList4.length), 0, pList4.length - 1); }
function keyPressed() {
  if (key === RIGHT_ARROW) sel4 = Math.min(pList4.length - 1, sel4 + 1);
  else if (key === LEFT_ARROW) sel4 = Math.max(0, sel4 - 1);
  else if (key === 's' || key === 'S') saveCanvas('inert_primes_and_cm', 'png');
  return false;
}

// やってみよう
// 1. p = 7 で、点を紙に全部書き出そう（x = 0〜6 について x³ − x を計算し、平方数かどうかを見る）。無限遠点を入れて 8 個になる？
// 2. 赤い点（a_p = 0）の素数を小さい順に 5 つ言おう。4 で割った余りは？
// 3. p ≡ 1 (mod 4) の素数で、|a_p| / 2 と「p = a² + b² の奇数のほう」をくらべよう
// 4. 棒はどれも点線（±2√p）の内側にある。いちばん点線に近い p はどれ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let in3 = pList4.filter((p) => p % 4 === 3), in1 = pList4.filter((p) => p % 4 === 1);
  check('p ≡ 3 (mod 4)、p < 300 の ' + in3.length + ' 個全部で、点の数 = p + 1（総当たり）', in3.length === 32 && in3.every((p) => count4[p] === p + 1));
  check('ハッセの評価 a_p² ≤ 4p（3 ≤ p < 300 の ' + pList4.length + ' 個）', pList4.length === 61 && pList4.every((p) => traceOf4(p) * traceOf4(p) <= 4 * p));
  check('p ≡ 1 (mod 4) の ' + in1.length + ' 個では a_p ≠ 0 で、p = (a_p/2)² + b² と書ける', in1.length === 29 && in1.every((p) => { let a = traceOf4(p), r = p - a * a / 4, b = Math.round(Math.sqrt(r)); return a !== 0 && a % 2 === 0 && b * b === r; }));
  let naive = (p) => { let n = 1; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - x * x * x + x) % p === 0) n++; return n; };
  check('2 通りの数え方が一致（p = 3, 5, 7, 11, 13, 17：' + [3, 5, 7, 11, 13, 17].map((p) => count4[p]).join(', ') + '）', [3, 5, 7, 11, 13, 17].every((p) => naive(p) === count4[p]) && count4[7] === 8 && count4[5] === 8);
  check('対称性：p ≡ 1 (mod 4) では i（i² ≡ −1）があり、(x, y) が曲線の上なら (−x, i·y) も上（p = 5, 13, 17, 29）', [5, 13, 17, 29].every((p) => { let im = 0; for (let t = 1; t < p; t++) if ((t * t + 1) % p === 0) { im = t; break; } if (!im) return false; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y) % p === curveRhs4(x, p)) { let y2 = (im * y) % p; if ((y2 * y2) % p !== curveRhs4((p - x) % p, p)) return false; } return true; }));
  check('p ≡ 3 (mod 4) では i² ≡ −1 となる数がない（' + in3.length + ' 個）', in3.every((p) => { for (let t = 1; t < p; t++) if ((t * t + 1) % p === 0) return false; return true; }));
  check('はじめの状態はそのまま（p = ' + pList4[sel4] + '）', sel4 === 4 && pList4[4] === 13);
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
