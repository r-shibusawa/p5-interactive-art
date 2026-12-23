// ============================================
// 01 静止膜電位 ─ 膜は K⁺ も Na⁺ も Cl⁻ も少しずつ通す。そのとき膜電位は、3 つの平衡電位を
// 「通りやすさ（透過性 P）」で重みづけした値に落ち着く（ゴールドマン–ホジキン–カッツの式）：
//   V = (RT/F) · ln( (PK·[K]外 + PNa·[Na]外 + PCl·[Cl]内) / (PK·[K]内 + PNa·[Na]内 + PCl·[Cl]外) )
// 静止のときは K⁺ がいちばん通りやすい（PK : PNa : PCl = 1 : 0.04 : 0.45）ので、V は K⁺ の平衡電位の近く。
// Na⁺ の通りやすさを上げると V は Na⁺ の平衡電位へ引っぱられる ＝ 活動電位の入り口（04 へ）。
// ドラッグ（左右）または ← → Na⁺ の通りやすさ　↑↓ K⁺ の通りやすさ　C Cl⁻ を通す／通さない　A 活動電位の山　R 静止にもどす　S 画像を保存
// ============================================

const GAS_R = 8.314462618, FARADAY = 96485.33212, CELSIUS1 = 37;   // ★ 温度 [°C]
const CONC1 = { kOut: 5, kIn: 140, naOut: 145, naIn: 15, clOut: 110, clIn: 10 };   // ★ 濃度 [mM]（00 と同じ教科書的な値）
const PREST1 = [1, 0.04, 0.45];          // ★ 静止のときの通りやすさの比 PK : PNa : PCl
const PPEAK1 = [1, 20, 0.45];            // ★ 活動電位の山のときの比（Na⁺ のチャネルが開く）
let pK1 = 1, pNa1 = 0.04, pCl1 = 0.45, shown1 = -67;

function rtOverF(celsius) { return (1000 * GAS_R * (celsius + 273.15)) / FARADAY; }   // [mV]
function nernst(z, cOut, cIn, celsius) { return (rtOverF(celsius) / z) * Math.log(cOut / cIn); }
function ghk(pK, pNa, pCl, c, celsius) {   // 膜電位 [mV]。Cl⁻ は負のイオンなので、内と外が入れかわる
  return rtOverF(celsius) * Math.log((pK * c.kOut + pNa * c.naOut + pCl * c.clIn) / (pK * c.kIn + pNa * c.naIn + pCl * c.clOut));
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  shown1 = ghk(pK1, pNa1, pCl1, CONC1, CELSIUS1);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  darkBg();
  hudTitle('静止膜電位：通りやすいイオンの平衡電位に引っぱられる', 'ドラッグ（左右）または ← → Na⁺ の通りやすさ　↑↓ K⁺ の通りやすさ　C Cl⁻ を通す／通さない　A 活動電位の山　R 静止にもどす　S 画像を保存');
  let vm = ghk(pK1, pNa1, pCl1, CONC1, CELSIUS1); shown1 += (vm - shown1) * 0.2;
  let eK = nernst(1, CONC1.kOut, CONC1.kIn, CELSIUS1), eNa = nernst(1, CONC1.naOut, CONC1.naIn, CELSIUS1), eCl = nernst(-1, CONC1.clOut, CONC1.clIn, CELSIUS1);
  // ---- 左：電位のものさしと、3 本の「ばね」（太さ = 通りやすさ）
  let px = 30, py = 96, pw = width * 0.4, ph = height - 150, sc = { x: px, y: py + 30, w: pw, h: ph - 60, x0: 0, x1: 1, y0: -110, y1: 80 };
  panelBox(px, py, pw, ph);
  let ax = px + 90, bx = px + pw * 0.56;
  stroke(...LINEC); strokeWeight(2); line(ax, gY(sc, -110), ax, gY(sc, 80));
  textSize(12); textAlign(RIGHT, CENTER);
  for (let v = -100; v <= 80; v += 20) { stroke(...LINEC); line(ax - 5, gY(sc, v), ax, gY(sc, v)); noStroke(); fill(...DIMC); text(fmtN(v, 0), ax - 10, gY(sc, v)); }
  textAlign(LEFT, BASELINE); note('[mV]', ax + 8, py + 22, DIMC, 12);
  let rows = [['K⁺', eK, pK1, YEL], ['Na⁺', eNa, pNa1, CYA], ['Cl⁻', eCl, pCl1, MAG]];
  for (let k = 0; k < 3; k++) {   // 平衡電位の点線
    let [nm, e, p, col] = rows[k], ex = bx + 130;
    stroke(...col); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(ax, gY(sc, e), ex, gY(sc, e)); drawingContext.setLineDash([]);
  }
  noStroke(); fill(...PANEL); rect(ax + 6, gY(sc, shown1) - 30, 172, 22);   // 文字の下じき（点線と重ならないように。ばねはこの上に描く）
  for (let k = 0; k < 3; k++) {
    let [nm, e, p, col] = rows[k], ex = bx + 130, ey = gY(sc, e) + (k === 2 ? 14 : 0);
    note('E ' + nm + ' = ' + fmtN(e, 0) + ' mV', ex + 8, ey + 4, col, 14);
    if (p > 0) { stroke(col[0], col[1], col[2], 190); strokeWeight(clampv(2 + 5 * Math.log10(1 + 30 * p), 1.5, 22)); line(bx - 40 + k * 40, gY(sc, shown1), bx - 40 + k * 40, gY(sc, e)); }
  }
  noStroke(); fill(...INK); rect(ax, gY(sc, shown1) - 3, bx + 70 - ax, 6, 3);
  note('膜電位 V = ' + fmtN(vm, 1) + ' mV', ax + 10, gY(sc, shown1) - 12, INK, 16);
  note('線の太さ = そのイオンの通りやすさ', px + 14, py + ph - 14, DIMC, 13);
  // ---- 右：V と PNa / PK のグラフ
  let g = { x: width * 0.4 + 110, y: 130, w: width * 0.6 - 160, h: height * 0.4, x0: -3, x1: 2, y0: -110, y1: 80 };
  plotAxes(g, 'PNa / PK（10 の何乗か）', '膜電位 V [mV]', [-3, -2, -1, 0, 1, 2], [-100, -50, 0, 50]);
  hLine(g, eNa, CYA, 'E Na⁺'); hLine(g, eK, YEL, 'E K⁺');
  let xs = [], ys = []; for (let u = -3; u <= 2.001; u += 0.05) { xs.push(u); ys.push(ghk(pK1, pK1 * Math.pow(10, u), pCl1, CONC1, CELSIUS1)); }
  drawCurve(g, ys, INK, 2.5, xs);
  let lx = Math.log10(pNa1 / pK1); noStroke(); fill(...CYA); circle(gX(g, lx), gY(g, vm), 14);
  // ---- 数字
  let tx = g.x, ty = g.y + g.h + 66;
  note('通りやすさの比　PK : PNa : PCl = ' + fmtN(pK1, 2) + ' : ' + fmtN(pNa1, pNa1 < 1 ? 3 : 1) + ' : ' + fmtN(pCl1, 2), tx, ty, INK, 18);
  note('V = ' + fmtN(vm, 1) + ' mV', tx, ty + 44, INK, 30);
  note(pNa1 / pK1 < 0.2 ? '静止：K⁺ がいちばん通りやすい → V は E K⁺ の近く（少しだけ上）' : pNa1 / pK1 > 5 ? '活動電位の山：Na⁺ がいちばん通りやすい → V は E Na⁺ の近く' : 'とちゅう：K⁺ と Na⁺ が引っぱり合う', tx, ty + 74, OKC, 15);
  note('濃度 [mM]　K⁺ 外 5・内 140　Na⁺ 外 145・内 15　Cl⁻ 外 110・内 10　温度 ' + CELSIUS1 + ' °C', tx, ty + 104, DIMC, 13);
  note('濃度は変えていない。変えたのは「どのイオンを通すか」だけ。それだけで V は 100 mV 以上動く', tx, ty + 126, DIMC, 13);
  drawSelfTest();
}
function setNaFromMouse() { let u = clampv((mouseX - (width * 0.4 + 110)) / (width * 0.6 - 160), 0, 1); pNa1 = pK1 * Math.pow(10, -3 + 5 * u); }
function mouseDragged() { setNaFromMouse(); return false; }
function keyPressed() {
  if (key === RIGHT_ARROW) pNa1 = clampv(pNa1 * 1.25, 0.001, 100);
  if (key === LEFT_ARROW) pNa1 = clampv(pNa1 / 1.25, 0.001, 100);
  if (key === UP_ARROW) pK1 = clampv(pK1 * 1.25, 0.05, 20);
  if (key === DOWN_ARROW) pK1 = clampv(pK1 / 1.25, 0.05, 20);
  if (key === 'c' || key === 'C') pCl1 = pCl1 > 0 ? 0 : PREST1[2];
  if (key === 'a' || key === 'A') { pK1 = PPEAK1[0]; pNa1 = PPEAK1[1]; pCl1 = PPEAK1[2]; }
  if (key === 'r' || key === 'R') { pK1 = PREST1[0]; pNa1 = PREST1[1]; pCl1 = PREST1[2]; }
  if (key === 's' || key === 'S') saveCanvas('resting_potential_ghk', 'png');
  return false;
}

// やってみよう
// 1. 静止の V は E K⁺（−89 mV）より少し高い。なぜ？（Na⁺ も少しだけ通るから）
// 2. → を押して Na⁺ の通りやすさを上げていく。V が 0 mV をこえるのは PNa / PK がいくつのとき？
// 3. A（活動電位の山）と R（静止）を交互に押す。V はどこからどこへ動く？ E Na⁺ には届く？
// 4. C で Cl⁻ を通さなくすると、静止の V はどちらへ動く？ E Cl⁻ と V の上下を見て説明しよう
// 5. ↑ で K⁺ の通りやすさを上げると、V はどうなる？（K⁺ のチャネルが開く = 活動電位のあとの下がりすぎ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let eK = nernst(1, 5, 140, 37), eNa = nernst(1, 145, 15, 37), eCl = nernst(-1, 110, 10, 37);
  check('K⁺ だけが通るなら、GHK の式 = K⁺ のネルンストの式（' + fmtN(eK, 1) + ' mV）', near(ghk(1, 0, 0, CONC1, 37), eK, 1e-9) && near(eK, -89.1, 0.2));
  check('Na⁺ だけなら Na⁺ の、Cl⁻ だけなら Cl⁻ の平衡電位', near(ghk(0, 1, 0, CONC1, 37), eNa, 1e-9) && near(ghk(0, 0, 1, CONC1, 37), eCl, 1e-9));
  let rest = ghk(1, 0.04, 0.45, CONC1, 37);
  check('静止（1 : 0.04 : 0.45）の膜電位は −67.3 mV（± 0.5）で、E K⁺ より高い', near(rest, -67.3, 0.5) && rest > eK);
  let mono = true, prev = -1e9; for (let u = -3; u <= 2; u += 0.25) { let v = ghk(1, Math.pow(10, u), 0.45, CONC1, 37); if (!(v > prev)) mono = false; prev = v; }
  check('Na⁺ の通りやすさを上げるほど、V は上がりつづける', mono && prev > 40);
  let inside = true; for (let a of [0, 0.01, 1, 50]) for (let b of [0, 0.3, 5]) { let v = ghk(1, a, b, CONC1, 37); if (v < Math.min(eK, eNa, eCl) - 1e-9 || v > Math.max(eK, eNa, eCl) + 1e-9) inside = false; }
  check('V はいつも、3 つの平衡電位のいちばん低い値といちばん高い値のあいだ', inside);
  check('3 つの通りやすさを全部 7 倍にしても V は同じ（比だけで決まる）', near(ghk(7, 0.28, 3.15, CONC1, 37), rest, 1e-9));
  check('活動電位の山（1 : 20 : 0.45）では V > +40 mV で、E Na⁺ はこえない', ghk(1, 20, 0.45, CONC1, 37) > 40 && ghk(1, 20, 0.45, CONC1, 37) < eNa);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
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
