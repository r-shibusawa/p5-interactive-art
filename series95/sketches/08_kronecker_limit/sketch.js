// ============================================
// 08 クロネッカーの極限公式 ─ 格子 Z + Zτ（τ = x + iy、y > 0）の点 mτ + n について、Z(s) = Σ y^s / |mτ + n|^(2s) を考える（(m, n) ≠ (0, 0) の全部の和）。
// s → 1 で Z(s) = π/(s − 1) + C(τ) + … となり、定数項は C(τ) = 2π·(γ − log 2 − log(√y·|η(τ)|²))。η はデデキントのエータ関数（無限積）、γ はオイラーの定数。
// ここでは C(τ) を 2 通りに計算する：① テータの反転公式（シリーズ 93 の 06）で和を 2 つに分ける方法　② η の無限積。2 つは 15 桁くらいまで合う。
//   ① C = π·( Σ [ e^(−πQ)/(πQ) + E1(πQ) ] − 1 + log π + γ )、Q = |mτ + n|² / y、E1(u) = ∫_1^∞ e^(−ut)/t dt（指数積分）
// 【古典】クロネッカーの極限公式。【読み】Eto の解説では、テータの塔の証明で「大きさを最後の定数までぴったり合わせる」ために使われる、と説明されている。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// ドラッグ τ を動かす　← → ↑ ↓ 少しずつ動かす　1 2 3 τ = i、e^(2πi/3)、0.3 + 1.2i　S 画像を保存
// ============================================

const EULER8 = 0.5772156649015329;       // オイラーの定数 γ
const X_RANGE8 = 1.6, Y_MIN8 = 0.3, Y_MAX8 = 2.7;   // ★ τ を動かせる範囲
let tau8 = [0.3, 1.2], heat8 = null, drag8 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  makeHeat8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function expInt1(u) {                    // 指数積分 E1(u)（u > 0）。小さい u はべき級数、大きい u は連分数
  if (u < 1) { let s = -EULER8 - Math.log(u), t = 1; for (let k = 1; k < 40; k++) { t *= -u / k; s -= t / k; } return s; }
  let b = u + 1, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 200; i++) { let an = -i * i; b += 2; d = 1 / (an * d + b); c = b + an / c; let del = c * d; h *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return h * Math.exp(-u);
}
function latticeTerms8(x, y, f) {        // (m, n) ≠ (0, 0) について f(πQ) を足す。πQ > 44 の項は e^(−44) より小さいので省く
  let s = 0, R = Math.ceil(Math.sqrt(14 / y)) + 1, w = Math.sqrt(14 * y) + 1;
  for (let m = -R; m <= R; m++) for (let n = Math.floor(-m * x - w); n <= Math.ceil(-m * x + w); n++) {
    if (m === 0 && n === 0) continue;
    let u = Math.PI * ((m * x + n) * (m * x + n) + m * m * y * y) / y; if (u <= 60) s += f(u);
  }
  return s;
}
function kronByTheta(x, y) { return Math.PI * (latticeTerms8(x, y, (u) => Math.exp(-u) / u + expInt1(u)) - 1 + Math.log(Math.PI) + EULER8); }   // ① 和を分ける方法
function logAbsEta(x, y) {               // log|η(τ)|、η = q^(1/24)·Π(1 − q^n)、q = e^(2πiτ)
  let s = -Math.PI * y / 12;
  for (let n = 1; n < 400; n++) { let r = Math.exp(-2 * Math.PI * n * y); if (r < 1e-18) break; s += 0.5 * Math.log(1 - 2 * r * Math.cos(2 * Math.PI * n * x) + r * r); }
  return s;
}
function kronByEta(x, y) { return 2 * Math.PI * (EULER8 - Math.log(2) - 0.5 * Math.log(y) - 2 * logAbsEta(x, y)); }                              // ② η の公式
function zetaAt2ByTheta(x, y) { return Math.PI * Math.PI * (latticeTerms8(x, y, (u) => Math.exp(-u) * (1 / u + 1 / (u * u)) + Math.exp(-u) - u * expInt1(u)) + 0.5); }   // 同じ分け方で Z(2)
function zetaAt2Direct(x, y, R) { let t = 0; for (let m = -R; m <= R; m++) for (let n = -R; n <= R; n++) { if (m === 0 && n === 0) continue; let Q = ((m * x + n) * (m * x + n) + m * m * y * y) / y; t += 1 / (Q * Q); } return t; }
function halfBox8() { let w = Math.min(width - 470, (height - 190) * 2 * X_RANGE8 / Y_MAX8); return { x: 40, y: 120, w, h: w * Y_MAX8 / (2 * X_RANGE8) }; }
function toScreen8(x, y) { let b = halfBox8(); return [b.x + (x + X_RANGE8) / (2 * X_RANGE8) * b.w, b.y + b.h - y / Y_MAX8 * b.h]; }
function makeHeat8() {                   // 上半平面を C(τ) の値でうすく塗る（η の公式で。1 回だけ作る）
  let W = 160, H = 135; heat8 = createGraphics(W, H); heat8.pixelDensity(1); heat8.loadPixels();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let x = -X_RANGE8 + (i + 0.5) / W * 2 * X_RANGE8, y = Y_MAX8 * (1 - (j + 0.5) / H), k = 4 * (j * W + i), t = 0;
    if (y > 0.04) { let c = kronByEta(x, y); t = clampv((c - 2.4) / 9, 0, 1) * 0.5 + 0.35 * (0.5 + 0.5 * Math.cos(c * 5)); } else t = 1;
    t = clampv(t, 0, 1);
    heat8.pixels[k] = 246 - 60 * t; heat8.pixels[k + 1] = 244 - 60 * t; heat8.pixels[k + 2] = 239 - 50 * t; heat8.pixels[k + 3] = 255;
  }
  heat8.updatePixels();
}

function draw() {
  paperBg();
  hudTitle('クロネッカーの極限公式：格子の和の定数項 = log|η(τ)| の式', 'ドラッグ τ を動かす　← → ↑ ↓ 少しずつ動かす　1 2 3 τ = i、e^(2πi/3)、0.3 + 1.2i　S 画像を保存');
  tierLine('【古典】クロネッカーの極限公式　【読み】テータの塔の証明で「大きさをぴったり合わせる」ために使われる公式（Eto の解説による）');
  let b = halfBox8(), x = tau8[0], y = tau8[1], d = x * x + y * y, sx = -x / d, sy = y / d;
  if (heat8) image(heat8, b.x, b.y, b.w, b.h);
  stroke(...LINEC); strokeWeight(1); noFill(); rect(b.x, b.y, b.w, b.h);
  // 基本領域（|x| ≤ 1/2、|τ| ≥ 1）の境界
  stroke(...INK); strokeWeight(1.5);
  for (let sgn of [-1, 1]) { let p1 = toScreen8(sgn * 0.5, Math.sqrt(3) / 2), p2 = toScreen8(sgn * 0.5, Y_MAX8); line(p1[0], p1[1], p2[0], p2[1]); }
  let arc8 = []; for (let k = 0; k <= 40; k++) { let a = Math.PI / 3 + (Math.PI / 3) * k / 40; arc8.push(toScreen8(Math.cos(a), Math.sin(a))); } polyline(arc8);
  let ax = toScreen8(-X_RANGE8, 0), bx2 = toScreen8(X_RANGE8, 0); line(ax[0], ax[1], bx2[0], bx2[1]);
  for (let t of [-1, 0, 1]) { let q = toScreen8(t, 0); noteC(String(t), q[0], q[1] + 16, DIMC, 12); }
  note('上半平面（模様 = 定数項 C(τ) の等高線。τ → τ + 1 と τ → −1/τ で変わらない）', b.x, b.y - 8, INK, 13);
  // τ、τ + 1、−1/τ
  let marks = [[x + 1, y, 'τ + 1'], [x - 1, y, 'τ − 1'], [sx, sy, '−1/τ']];
  for (let [mx, my, nm] of marks) if (Math.abs(mx) <= X_RANGE8 && my <= Y_MAX8) { let q = toScreen8(mx, my); noFill(); stroke(...INK); strokeWeight(2); circle(q[0], q[1], 12); note(nm, q[0] + 10, q[1] - 8, INK, 13); }
  let pt = toScreen8(x, y); noStroke(); fill(...MADDER); circle(pt[0], pt[1], 15); note('τ', pt[0] + 11, pt[1] - 9, MADDER, 16);
  // 右：数
  let rx = b.x + b.w + 30, rw = width - rx - 30, ry = 120, c1 = kronByTheta(x, y), c2 = kronByEta(x, y);
  panelBox(rx, ry, rw, 330);
  note('τ = ' + fmtN(x, 3) + ' + ' + fmtN(y, 3) + ' i', rx + 16, ry + 32, MADDER, 19);
  note('① 和を 2 つに分けて計算', rx + 16, ry + 66, INK, 14); note('C(τ) = ' + c1.toFixed(12), rx + 16, ry + 90, INK, 18);
  note('② 2π·(γ − log 2 − log(√y·|η(τ)|²))', rx + 16, ry + 124, INK, 14); note('C(τ) = ' + c2.toFixed(12), rx + 16, ry + 148, INK, 18);
  note('差 = ' + Math.abs(c1 - c2).toExponential(1), rx + 16, ry + 178, Math.abs(c1 - c2) < 1e-9 ? OKC : BADC, 15);
  note('C(τ + 1) − C(τ) = ' + (kronByTheta(x + 1, y) - c1).toExponential(1), rx + 16, ry + 212, DIMC, 14);
  note('C(−1/τ) − C(τ) = ' + (kronByTheta(sx, sy) - c1).toExponential(1), rx + 16, ry + 236, DIMC, 14);
  note('log|η(τ)| = ' + fmtN(logAbsEta(x, y), 6), rx + 16, ry + 266, DIMC, 14);
  para('① は格子の点を 1 つずつ足すだけ、② は無限積。別々の計算が同じ数になる。', rx + 16, ry + 294, rw - 32, DIMC, 13, 20);
  // 右下：格子 Z + Zτ
  let ly = ry + 346, lh = height - ly - 44; panelBox(rx, ly, rw, lh);
  let cx = rx + rw / 2, cy = ly + lh / 2, sc = Math.min(rw, lh) / 7;
  drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(rx + 1, ly + 1, rw - 2, lh - 2); drawingContext.clip();
  noStroke();
  for (let m = -8; m <= 8; m++) for (let n = -10; n <= 10; n++) { let px = cx + (m * x + n) * sc, py = cy - m * y * sc; fill(...(m === 0 && n === 0 ? MADDER : INK)); circle(px, py, m === 0 && n === 0 ? 8 : 5); }
  stroke(...MADDER); strokeWeight(2); arrowLine(cx, cy, cx + x * sc, cy - y * sc, 8); stroke(...INK); arrowLine(cx, cy, cx + sc, cy, 8);
  drawingContext.restore();
  note('格子 Z + Zτ（黒い矢印 = 1、赤い矢印 = τ）', rx + 12, ly + 20, DIMC, 12);
  drawSelfTest();
}
function setTau8(x, y) { tau8 = [clampv(x, -X_RANGE8, X_RANGE8), clampv(y, Y_MIN8, Y_MAX8)]; }
function mouseToTau8() { let b = halfBox8(); setTau8(-X_RANGE8 + (mouseX - b.x) / b.w * 2 * X_RANGE8, (b.y + b.h - mouseY) / b.h * Y_MAX8); }
function mousePressed() { let b = halfBox8(); drag8 = hitBox(b.x, b.y, b.w, b.h); if (drag8) mouseToTau8(); }
function mouseDragged() { if (drag8) mouseToTau8(); }
function mouseReleased() { drag8 = false; }
function keyPressed() {
  if (key === '1') setTau8(0, 1);
  else if (key === '2') setTau8(-0.5, Math.sqrt(3) / 2);
  else if (key === '3') setTau8(0.3, 1.2);
  else if (key === RIGHT_ARROW) setTau8(tau8[0] + 0.02, tau8[1]);
  else if (key === LEFT_ARROW) setTau8(tau8[0] - 0.02, tau8[1]);
  else if (key === UP_ARROW) setTau8(tau8[0], tau8[1] + 0.02);
  else if (key === DOWN_ARROW) setTau8(tau8[0], tau8[1] - 0.02);
  else if (key === 's' || key === 'S') saveCanvas('kronecker_limit', 'png');
  return false;
}

// やってみよう
// 1. τ を動かして、① と ② の差がいつも 1e-12 くらいより小さいことを確かめよう
// 2. 1 と 2 を押して、正方格子（τ = i）と六角格子（τ = e^(2πi/3)）の C をくらべよう。どちらが小さい？
// 3. τ を実軸に近づける（y を小さくする）と C はどうなる？ 格子の絵はどう変わる？
// 4. 白丸（τ + 1 や −1/τ）は τ と同じ格子を表す。右下の絵で、それを言葉で説明してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pts = [[0, 1], [-0.5, Math.sqrt(3) / 2], [0.3, 1.2]], worst = 0, inv = 0;
  for (let [x, y] of pts) { worst = Math.max(worst, Math.abs(kronByTheta(x, y) - kronByEta(x, y))); let d = x * x + y * y, c = kronByTheta(x, y); inv = Math.max(inv, Math.abs(kronByTheta(x + 1, y) - c), Math.abs(kronByTheta(-x / d, y / d) - c)); }
  check('τ = i、e^(2πi/3)、0.3 + 1.2i：① 和を分ける方法と ② η の公式が 1e-6 以内で一致（差 ' + worst.toExponential(1) + '）', worst < 1e-6);
  check('① は τ → τ + 1、τ → −1/τ で変わらない（1e-8 以内、ずれ ' + inv.toExponential(1) + '）', inv < 1e-8);
  check('指数積分 E1：E1(1) = 0.2193839343…、E1(0.5) = 0.5597735947…、E1(3) = 0.0130483810…（1e-12）', near(expInt1(1), 0.21938393439552029, 1e-12) && near(expInt1(0.5), 0.5597735947761608, 1e-12) && near(expInt1(3), 0.013048381094197037, 1e-12));
  let h = 1e-6, dE = (expInt1(2 - h) - expInt1(2 + h)) / (2 * h);
  check('E1 の傾きは −e^(−u)/u（u = 2 で差分とくらべる）', near(dE, Math.exp(-2) / 2, 1e-8) && near(expInt1(0.999999), expInt1(1.000001), 1e-5));
  let zT = zetaAt2ByTheta(0.3, 1.2), zD = zetaAt2Direct(0.3, 1.2, 150);
  check('同じ分け方で s = 2 の値を計算し、直接の和（|m|, |n| ≤ 150）とくらべる：' + fmtN(zT, 4) + ' ≈ ' + fmtN(zD, 4), Math.abs(zT - zD) < 2e-3 && zD > 1);
  let far = 0; seedRng(9508); for (let t = 0; t < 40; t++) { let x = rndRange(-X_RANGE8, X_RANGE8), y = rndRange(Y_MIN8, Y_MAX8); far = Math.max(far, Math.abs(kronByTheta(x, y) - kronByEta(x, y))); }
  check('動かせる範囲の中の種つき 40 点でも ① = ②（1e-9 以内、差 ' + far.toExponential(1) + '）', far < 1e-9);
  check('はじめの状態はそのまま（τ = 0.3 + 1.2i）', tau8[0] === 0.3 && tau8[1] === 1.2);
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
