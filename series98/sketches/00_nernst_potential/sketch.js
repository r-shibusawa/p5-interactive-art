// ============================================
// 00 ネルンストの式 ─ 膜の内と外でイオンの濃度がちがうと、膜は小さな「電池」になる。
// 濃いほうから薄いほうへ広がろうとする力と、電気が引きもどす力がちょうどつり合う電位（平衡電位）は
//   E = (RT / zF) · ln(外の濃度 / 内の濃度)　　R 気体定数、T 絶対温度、z イオンの価数、F ファラデー定数
// 37 °C では RT/F = 26.73 mV。濃度の比が 10 倍で約 61.5 mV（1 価のとき）。
// 1 K⁺　2 Na⁺　3 Cl⁻　ドラッグ：左右 = 外の濃度、上下 = 内の濃度　T 温度（37 / 20 / 6.3 °C）　R 教科書の値にもどす　S 画像を保存
// ============================================

const GAS_R = 8.314462618, FARADAY = 96485.33212;   // J/(mol·K)、C/mol
const IONS0 = [                          // ★ 名前、価数 z、外と内の濃度 [mM]（ほ乳類の細胞の教科書的な値）
  { name: 'K⁺', z: 1, out: 5, inn: 140 },
  { name: 'Na⁺', z: 1, out: 145, inn: 15 },
  { name: 'Cl⁻', z: -1, out: 110, inn: 10 },
];
const TEMPS0 = [37, 20, 6.3];            // ★ 温度 [°C]
const CMIN0 = 1, CMAX0 = 500;            // 濃度の範囲 [mM]（対数の目盛り）
let ionIdx0 = 0, tempIdx0 = 0, concOut0 = 5, concIn0 = 140, dots0 = [];

function rtOverF(celsius) { return (1000 * GAS_R * (celsius + 273.15)) / FARADAY; }   // [mV]
function nernst(z, cOut, cIn, celsius) { return (rtOverF(celsius) / z) * Math.log(cOut / cIn); }   // 平衡電位 [mV]

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  seedRng(98); for (let i = 0; i < 600; i++) dots0.push([rnd(), rnd(), rnd() * 6.283, 0.5 + rnd()]);
  IONS0[0].col = YEL; IONS0[1].col = CYA; IONS0[2].col = MAG;   // 色（道具の色は setup の中で使う）
  pickIon(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pickIon(k) { ionIdx0 = k; concOut0 = IONS0[k].out; concIn0 = IONS0[k].inn; }

function draw() {
  darkBg();
  let io = IONS0[ionIdx0], tc = TEMPS0[tempIdx0], eq = nernst(io.z, concOut0, concIn0, tc);
  hudTitle('ネルンストの式：濃度の比が膜の電池になる', '1 K⁺　2 Na⁺　3 Cl⁻　ドラッグ：左右 = 外の濃度、上下 = 内の濃度　T 温度　R 教科書の値にもどす　S 画像を保存');
  // ---- 左：膜の絵（上 = 細胞の外、下 = 細胞の内）
  let px = 30, py = 96, pw = width * 0.42, ph = height - 150, my = py + ph * 0.5;
  panelBox(px, py, pw, ph);
  drawDots(px, py, pw, ph * 0.5 - 14, concOut0, io.col, 0);
  drawDots(px, my + 14, pw, ph * 0.5 - 14, concIn0, io.col, 300);
  noStroke(); fill(...LINEC); rect(px, my - 12, pw, 24);
  fill(...BGC); rect(px + pw * 0.5 - 9, my - 12, 18, 24);   // チャネル（このイオンだけが通れる穴）
  note('細胞の外　' + io.name + ' ' + fmtN(concOut0, concOut0 < 10 ? 1 : 0) + ' mM', px + 14, py + 24, INK, 16);
  note('細胞の内　' + io.name + ' ' + fmtN(concIn0, concIn0 < 10 ? 1 : 0) + ' mM', px + 14, py + ph - 14, INK, 16);
  note('膜（この穴は ' + io.name + ' だけを通す）', px + 14, my + 5, DIMC, 13);
  // 2 つの力の矢印：広がる力（濃いほう → 薄いほう）と、電位 E のときの電気の力（逆向きで同じ大きさ）
  let dir = concOut0 > concIn0 ? 1 : concOut0 < concIn0 ? -1 : 0, len = clampv(Math.abs(Math.log(concOut0 / concIn0)) * 22, 0, ph * 0.3), ax = px + pw * 0.5;
  if (dir !== 0) {
    stroke(...io.col); strokeWeight(3); arrow(ax - 46, my - dir * len, ax - 46, my + dir * len);
    stroke(...VIO); arrow(ax + 46, my + dir * len, ax + 46, my - dir * len);
    note('広がる力', ax - 118, my - dir * (len + 12) + 5, io.col, 13); note('電気の力', ax + 62, my + dir * (len + 12) + 5, VIO, 13);
  }
  // ---- 右：E と濃度の比のグラフ（横は対数）
  let g = { x: width * 0.42 + 110, y: 130, w: width * 0.58 - 160, h: height * 0.42, x0: -2, x1: 2, y0: -130, y1: 130 };
  plotAxes(g, '外 / 内 の濃度の比（10 の何乗か）', '平衡電位 E [mV]', [-2, -1, 0, 1, 2], [-120, -60, 0, 60, 120]);
  for (let k = 0; k < 3; k++) {
    let o = IONS0[k], on = k === ionIdx0;
    stroke(o.col[0], o.col[1], o.col[2], on ? 255 : 70); strokeWeight(on ? 3 : 1.5);
    line(gX(g, -2), gY(g, nernst(o.z, 0.01, 1, tc)), gX(g, 2), gY(g, nernst(o.z, 100, 1, tc)));
  }
  let lx = Math.log10(concOut0 / concIn0);
  stroke(...INK); strokeWeight(1); drawingContext.setLineDash([4, 4]); line(gX(g, lx), g.y + g.h, gX(g, lx), gY(g, eq)); line(g.x, gY(g, eq), gX(g, lx), gY(g, eq)); drawingContext.setLineDash([]);
  noStroke(); fill(...io.col); circle(gX(g, lx), gY(g, eq), 13);
  legend(g.x + 14, g.y + 18, IONS0.map((o) => [o.col, o.name + '（z = ' + (o.z > 0 ? '+' : '−') + '1）']));
  // ---- 数字
  let tx = g.x, ty = g.y + g.h + 64;
  note('E = (RT / zF) · ln(外 / 内)', tx, ty, INK, 20);
  note('  = ' + fmtN(rtOverF(tc), 2) + ' mV / (' + (io.z > 0 ? '+1' : '−1') + ') × ln(' + fmtN(concOut0, 1) + ' / ' + fmtN(concIn0, 1) + ')', tx, ty + 30, DIMC, 16);
  note('  = ' + fmtN(eq, 1) + ' mV', tx, ty + 66, io.col, 30);
  note('温度 ' + tc + ' °C（RT/F = ' + fmtN(rtOverF(tc), 2) + ' mV）　比が 10 倍で ' + fmtN(rtOverF(tc) * Math.LN10, 1) + ' mV', tx, ty + 96, DIMC, 14);
  note('教科書の値での平衡電位（' + tc + ' °C）：' + IONS0.map((o) => o.name + ' ' + fmtN(nernst(o.z, o.out, o.inn, tc), 0) + ' mV').join('　'), tx, ty + 126, INK, 14);
  note('E は「このイオンだけが通れるとき」に膜が落ち着く電位。', tx, ty + 150, DIMC, 13);
  note('細胞は K⁺ をよく通すので、静止膜電位は K⁺ の E に近い（次の 01）', tx, ty + 170, DIMC, 13);
  drawSelfTest();
}
function drawDots(x, y, w, h, conc, col, off) {   // 濃度に比例した数の点（最大 300 個）がゆらゆら動く
  let n = Math.min(300, Math.round(conc * 0.6)); noStroke(); fill(col[0], col[1], col[2], 200);
  for (let i = 0; i < n; i++) { let d = dots0[off + i], t = frameCount * 0.02 * d[3] + d[2]; circle(x + 10 + d[0] * (w - 20) + 5 * Math.cos(t), y + 34 + d[1] * (h - 50) + 5 * Math.sin(1.3 * t), 5); }
}
function arrow(x1, y1, x2, y2) { line(x1, y1, x2, y2); let s = y2 > y1 ? -1 : 1; line(x2, y2, x2 - 6, y2 + 9 * s); line(x2, y2, x2 + 6, y2 + 9 * s); }
function concFromMouse() {               // マウスの位置 → 濃度（対数の目盛り）
  let u = clampv(mouseX / width, 0, 1), v = clampv(1 - (mouseY - 90) / (height - 130), 0, 1);
  concOut0 = CMIN0 * Math.pow(CMAX0 / CMIN0, u); concIn0 = CMIN0 * Math.pow(CMAX0 / CMIN0, v);
}
function mouseDragged() { concFromMouse(); return false; }
function keyPressed() {
  if (key >= '1' && key <= '3') pickIon(+key - 1);
  if (key === 't' || key === 'T') tempIdx0 = (tempIdx0 + 1) % TEMPS0.length;
  if (key === 'r' || key === 'R') pickIon(ionIdx0);
  if (key === 's' || key === 'S') saveCanvas('nernst_potential', 'png');
  return false;
}

// やってみよう
// 1. K⁺ で外の濃度を 5 → 10 mM に（左右にドラッグ）。E は何 mV 上がる？ 20 mM にするとさらに何 mV？
// 2. 外と内を同じ濃度にすると E は？ 外と内を入れかえると？
// 3. Cl⁻ は外のほうが濃いのに E がマイナス。なぜ？（z = −1）
// 4. T で 6.3 °C（ヤリイカの実験の温度）に。E の大きさはどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('37 °C で RT/F = 26.73 mV（± 0.01）', near(rtOverF(37), 26.73, 0.01));
  let ek = nernst(1, 5, 140, 37);
  check('K⁺ 外 5 mM・内 140 mM、37 °C の平衡電位は −89.1 mV（± 0.2）', near(ek, -89.1, 0.2));
  check('外の K⁺ を 2 倍にすると +18.5 mV（± 0.1）ずれる', near(nernst(1, 10, 140, 37) - ek, 18.5, 0.1));
  check('外と内が同じ濃度なら 0 mV、入れかえると符号が逆', nernst(1, 50, 50, 37) === 0 && near(nernst(1, 140, 5, 37), -ek, 1e-9));
  check('比が 10 倍で 61.5 mV（± 0.1、1 価、37 °C）', near(nernst(1, 100, 10, 37), 61.5, 0.1));
  check('価数 −1（Cl⁻）は、同じ濃度で +1 のちょうど逆の符号', near(nernst(-1, 110, 10, 37), -nernst(1, 110, 10, 37), 1e-12) && nernst(-1, 110, 10, 37) < -60);
  check('温度が低いほど RT/F は小さい（6.3 °C で 24.08 mV ± 0.01）', near(rtOverF(6.3), 24.08, 0.01) && rtOverF(6.3) < rtOverF(20) && rtOverF(20) < rtOverF(37));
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
