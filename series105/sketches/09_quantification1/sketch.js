// ============================================
// 09 形・色・素材のどれが効くか（数量化 I 類）─ 「丸い」「淡い」「ガラス」のような種類（カテゴリ）を 0/1 の列にして重回帰し、種類ごとの点数を出す。
// 点数は、項目（形・色・素材）の中で「全体に足す定数」だけ決まらない。そこで、項目ごとに平均 0 にそろえてから読む（個数で重みをつけた平均）。
// レンジ = 項目の中の最大 − 最小。大きい項目ほど、評価を大きく動かしている。カップの組み合わせがかたよっていると、種類ごとの単純な平均ではまちがえる。
// 1〜3 評価のことば　B 基準の種類を変える　U かたよった 8 個にする　クリック カップを外す・もどす　A 自動　R 最初から　S 画像を保存
// ============================================

const ITEMS = [['形', [0, 1, 2]], ['色', [3, 4]], ['素材', [5, 6]]];
const CATN = ['丸い', 'まっすぐ', '角ばった', '淡い', '深い', '土もの', 'ガラス'];
const PLANTS = [['あたたかい', [0.7, 0.1, -0.8, 0.15, -0.15, 0.55, -0.55]], ['はなやかな', [0.3, -0.6, 0.3, -0.75, 0.75, -0.1, 0.1]], ['手にとりたい', [0.35, 0, -0.35, 0.05, -0.05, -0.6, 0.6]]];   // ★ 植えた答え：種類ごとの点数（この教材で決めた模型）
let what9 = 0, base9 = 0, use9 = null, sol9 = null, shown9 = null, clock9 = 0, autoOn = true, yAll = null, msg9 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart9(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart9() { what9 = 0; base9 = 0; use9 = new Array(12).fill(true); autoOn = true; clock9 = 0; msg9 = ''; yAll = PLANTS.map((p, k) => meanRate(p[1], 0.9, 900 + k)); solve9(); shown9 = sol9.cen.slice(); }
function catsOf(o) { let c = cupOf(o); return [c.form, 3 + c.colr, 5 + c.mat]; }
function meanRate(p, sd, seed) { rngPush(seed); let y = []; for (let o = 0; o < 12; o++) { let t = catsOf(o).reduce((s, c) => s + p[c], 0), m = 0; for (let r = 0; r < 30; r++) m += (t + sd * randn()) / 30; y.push(m); } rngPop(); return y; }   // 30 人の平均の評価
function quant1(y, use, base) {            // base[項目]：0/1 の列から外す「基準」の種類（項目の中の何番目か）
  let os = []; for (let o = 0; o < 12; o++) if (use[o]) os.push(o);
  let cols = []; ITEMS.forEach(([n, cs], i) => cs.forEach((c, k) => { if (k !== base[i] % cs.length) cols.push(c); }));
  let f = lsFit(os.map((o) => [1].concat(cols.map((c) => (catsOf(o).includes(c) ? 1 : 0)))), os.map((o) => y[o])); if (!f) return null;
  let raw = new Array(7).fill(0), cnt = new Array(7).fill(0); cols.forEach((c, k) => (raw[c] = f.b[k + 1])); os.forEach((o) => catsOf(o).forEach((c) => cnt[c]++));
  let cen = raw.slice(); ITEMS.forEach(([n, cs]) => { let m = cs.reduce((s, c) => s + raw[c] * cnt[c], 0) / os.length; cs.forEach((c) => (cen[c] = raw[c] - m)); });   // 項目ごとの中心化
  let my = meanOf(os.map((o) => y[o])), plain = cnt.map((n, c) => os.filter((o) => catsOf(o).includes(c)).reduce((s, o) => s + y[o], 0) / Math.max(1, n) - my), range = ITEMS.map(([n, cs]) => Math.max(...cs.map((c) => cen[c])) - Math.min(...cs.map((c) => cen[c])));
  return { os, raw, cen, cnt, plain, range, pred: f.pred, b0: f.b[0], my, sse: f.sse, r2: 1 - f.sse / Math.max(1e-12, varOf(os.map((o) => y[o])) * os.length) };
}
function solve9() { let s = quant1(yAll[what9], use9, [base9, base9, base9]); if (s) sol9 = s; return !!s; }
function recentre(p, cnt, n) { let q = p.slice(); ITEMS.forEach(([a, cs]) => { let m = cs.reduce((s, c) => s + p[c] * cnt[c], 0) / n; cs.forEach((c) => (q[c] = p[c] - m)); }); return q; }

function draw() {
  hudTitle('形・色・素材のどれが効くか（数量化 I 類）', '1〜3 評価のことば（' + PLANTS[what9][0] + '）　B 基準の種類を変える　U かたよった 8 個 ' + (use9.every((v) => v) ? '切' : '入') + '　クリック カップを外す・もどす　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock9 += secStep(); if (autoOn && clock9 > 5) { clock9 = 0; base9 = (base9 + 1) % 6; if (base9 % 2 === 0) { what9 = (what9 + 1) % 3; if (what9 === 0) use9 = use9.every((v) => v) ? skewSet() : new Array(12).fill(true); } solve9(); }
  let k = 1 - Math.exp(-secStep() * 5); shown9 = shown9.map((v, i) => v + (sol9.cen[i] - v) * k); drawShelf(40, 130, 330, height - 210); drawScores(430, 150, width - 830, height - 260); drawRight9(width - 350, 150, 310);
  footNote('合成の評価データ：12 個のカップを 30 人が評価した平均。種類の点数は、この教材で決めた模型'); drawSelfTest();
}
function skewSet() { return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((o) => ![1, 3, 8, 10].includes(o)); }   // 丸いガラスと、角ばった土ものがない（形と素材がからむ）
function shelfAt(o, x, y, w, h) { let c = cupOf(o); return [x + ((c.colr * 2 + c.mat + 0.5) * w) / 4, y + ((c.form + 0.5) * h) / 3]; }
function drawShelf(x, y, w, h) {
  note('「' + PLANTS[what9][0] + '」の評価（30 人の平均）', x, y - 12, INK, 16); sheetBox(x, y, w, h); for (let i = 1; i < 3; i++) { stroke(...RULE); strokeWeight(3); line(x + 10, y + (i * h) / 3 - 6, x + w - 10, y + (i * h) / 3 - 6); }
  for (let o = 0; o < 12; o++) { let [px, py] = shelfAt(o, x, y, w, h), v = yAll[what9][o]; drawCup(o, px - 3, py - 18, 62, use9[o] ? 1 : 0.16); if (use9[o]) { note(fmtN(v, 2), px, py + 38, v > 0 ? PLUM : MOSS, 16, CENTER); noStroke(); fill(...(v > 0 ? PLUM : MOSS)); rect(px, py + 45, clampv(v, -1.6, 1.6) * 20, 5); } else note('外した', px, py + 38, DIMC, 13, CENTER); }
}
function drawScores(x, y, w, h) {
  let p = recentre(PLANTS[what9][1], sol9.cnt, sol9.os.length), zx = x + 96 + (w - 96) / 2, U = (w - 96) / 2 / 1.15, st = Math.min(46, (h - 90) / 7), yy = y; note('種類ごとの点数（項目の中で平均 0 にそろえたもの）', x, y - 20, INK, 16);
  ITEMS.forEach(([n, cs], i) => { let hh = cs.length * st + 14; sheetBox(x, yy, w, hh); note(n, x + 12, yy + hh / 2 + 6, INK, 18); stroke(...RULE); strokeWeight(1); line(zx, yy + 4, zx, yy + hh - 4);
    cs.forEach((c, k) => { let cy = yy + 7 + (k + 0.5) * st, v = shown9[c]; note(CATN[c], x + 108, cy + 5, INK, 14, RIGHT); noStroke(); fill(...(v > 0 ? PLUM : MOSS)); rect(Math.min(zx, zx + v * U), cy - st * 0.3, Math.abs(v * U), st * 0.6, 2); stroke(...INK); strokeWeight(3); line(zx + p[c] * U, cy - st * 0.4, zx + p[c] * U, cy + st * 0.4); let q = zx + clampv(sol9.plain[c], -1.1, 1.1) * U; stroke(...OCHRE); strokeWeight(2.4); noFill(); ellipse(q, cy, 13, 13); note(fmtN(sol9.cen[c], 2), x + w - 8, cy + 5, DIMC, 13, RIGHT); }); yy += hh + 12; });
  note('▬ 数量化 I 類', x, yy + 14, PLUM, 14); note('┃ 植えた答え', x + 116, yy + 14, INK, 14); note('○ 種類ごとの単純な平均', x + 226, yy + 14, OCHRE, 14);
  let gap = Math.max(...sol9.plain.map((v, c) => Math.abs(v - p[c]))), g2 = Math.max(...sol9.cen.map((v, c) => Math.abs(v - p[c]))); para(use9.every((v) => v) ? '全部の組み合わせが同じ数だけあるので、単純な平均（○）でも同じ答えになる。U でかたよらせてみよう' : '組み合わせがかたよると、○ は植えた答えから最大 ' + fmtN(gap, 2) + ' もずれる。いっしょに解いた点数のずれは ' + fmtN(g2, 2), x, yy + 42, w, DIMC, 14);
}
function drawRight9(x, y, w) {
  note('項目のレンジ（最大 − 最小）', x, y - 20, INK, 16); let mr = 1.7; sol9.range.forEach((r, i) => { let cy = y + 16 + i * 36; note(ITEMS[i][0], x, cy + 5, INK, 15); noStroke(); fill(...OCHRE); rect(x + 48, cy - 11, (r / mr) * (w - 100), 22, 3); note(fmtN(r, 2), x + w, cy + 5, INK, 15, RIGHT); });
  let y2 = y + 150; note('計算に使った生の係数（基準 = 0）', x, y2, INK, 15); CATN.forEach((n, c) => { let cx = x + (c % 4) * 78, cy = y2 + 26 + Math.floor(c / 4) * 44, isB = sol9.raw[c] === 0; note(n, cx, cy, isB ? BADC : DIMC, 12); note(isB ? '基準' : fmtN(sol9.raw[c], 2), cx, cy + 18, isB ? BADC : INK, 14); }); note('B で基準を変えると、ここは変わるが、点数と予測は同じ', x, y2 + 116, DIMC, 12);
  let g = { x: x + 24, y: y2 + 158, w: w - 24, h: Math.max(110, height - y2 - 260), x0: -1.9, x1: 1.9, y0: -1.9, y1: 1.9 }; plotAxes(g, '予測（たて）と評価　決定係数 ' + fmtN(sol9.r2, 2), '→ 評価', [-1, 0, 1], [-1, 0, 1]); stroke(...RULE); strokeWeight(1.5); line(gX(g, -1.9), gY(g, -1.9), gX(g, 1.9), gY(g, 1.9)); sol9.os.forEach((o, i) => drawCup(o, gX(g, yAll[what9][o]), gY(g, sol9.pred[i]), 28)); if (msg9) note(msg9, x - 60, height - 40, BADC, 13);
}
function mousePressed() {
  if (!inBox(40, 130, 330, height - 210)) return; let b = 0, bd = 1e9; for (let o = 0; o < 12; o++) { let [px, py] = shelfAt(o, 40, 130, 330, height - 210), d = Math.hypot(mouseX - px, mouseY - py); if (d < bd) { bd = d; b = o; } }
  use9[b] = !use9[b]; autoOn = false; msg9 = ''; if (use9.filter((v) => v).length < 6 || !solve9()) { use9[b] = true; msg9 = 'これ以上外すと、点数が決まらない'; solve9(); }
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { what9 = +key - 1; autoOn = false; solve9(); }
  if (key === 'b' || key === 'B') { base9 = (base9 + 1) % 6; autoOn = false; solve9(); }
  if (key === 'u' || key === 'U') { use9 = use9.every((v) => v) ? skewSet() : new Array(12).fill(true); autoOn = false; msg9 = ''; solve9(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock9 = 0; }
  if (key === 'r' || key === 'R') restart9();
  if (key === 's' || key === 'S') saveCanvas('quantification1', 'png');
  return false;
}

// やってみよう
// 1. 1・2・3 で評価のことばを変えると、いちばん効く項目はどう変わる？
// 2. B を何回か押そう。生の係数は変わるのに、点数・レンジ・予測が変わらないのはなぜ？
// 3. U でかたよらせると、○（単純な平均）はどの項目でずれる？ 色ではずれないのはなぜ？
// 4. ★ PLANTS の数字を変えて、「色だけが効くことば」を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let all = new Array(12).fill(true), y = meanRate(PLANTS[0][1], 0.9, 900), y0 = meanRate(PLANTS[0][1], 0, 1), sols = [[0, 0, 0], [1, 1, 1], [2, 0, 1]].map((b) => quant1(y, skewSet(), b)), s0 = sols[0];
  check('基準の種類を変えても、予測は同じ（1e-9 以内）', sols.every((s) => s.pred.every((v, i) => near(v, s0.pred[i], 1e-9))) && s0.pred.length === 8);
  check('……そろえた点数とレンジも同じ。でも生の係数はちがう', sols.every((s) => s.cen.every((v, i) => near(v, s0.cen[i], 1e-9)) && s.range.every((v, i) => near(v, s0.range[i], 1e-9))) && sols[1].raw.some((v, i) => Math.abs(v - s0.raw[i]) > 0.1));
  let e0 = quant1(y0, skewSet(), [0, 0, 0]), p0 = recentre(PLANTS[0][1], e0.cnt, 8); check('誤差がなければ、かたよった 8 個からでも植えた点数がそのまま戻る', e0.cen.every((v, c) => near(v, p0[c], 1e-9)) && near(e0.r2, 1, 1e-9));
  let er = Math.max(...PLANTS.map((p, k) => { let s = quant1(meanRate(p[1], 0.9, 900 + k), all, [0, 0, 0]), t = recentre(p[1], s.cnt, 12); return Math.max(...s.cen.map((v, c) => Math.abs(v - t[c]))); })); check('30 人の平均からの点数は、植えた値と 0.25 以内（最大のずれ ' + fmtN(er, 2) + '）', er < 0.25 && er > 0);
  let f = quant1(y, all, [0, 0, 0]); check('組み合わせがそろっていれば、単純な平均と同じ点数', f.cen.every((v, c) => near(v, f.plain[c], 1e-9)));
  let g = Math.max(...e0.plain.map((v, c) => Math.abs(v - p0[c]))); check('かたよっていると、誤差がなくても単純な平均は ' + fmtN(g, 2) + ' ずれる', g > 0.15);
  check('項目ごとの点数の（個数の重みつき）平均は 0、予測の平均は評価の平均', ITEMS.every(([n, cs]) => near(cs.reduce((s, c) => s + s0.cen[c] * s0.cnt[c], 0), 0, 1e-9)) && near(meanOf(s0.pred), s0.my, 1e-9));
  reportSelfTest();
}

// ==================================================
// ここから下は「感性データの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（植物標本：生成りの台紙、深い苔の緑、黄土、梅紫）
const PAPER = [246, 240, 224], SHEET = [253, 250, 241], RULE = [208, 198, 172];   // 台紙・標本カード・けい線
const INK = [40, 48, 38], DIMC = [104, 106, 88];                                  // 文字・うすい文字
const MOSS = [58, 94, 62], OCHRE = [190, 128, 34], PLUM = [128, 54, 94], SLATE = [70, 108, 128], BADC = [196, 50, 40];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // 台紙と、左上の見出し・操作の説明
  background(...PAPER); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function sheetBox(x, y, w, h) {         // 標本カード（うすい影と、紙の色の四角）
  noStroke(); fill(120, 104, 70, 26); rect(x + 3, y + 4, w, h, 5); stroke(...RULE); strokeWeight(1); fill(...SHEET); rect(x, y, w, h, 5);
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c, i) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45));
}
function noteApart(used, s, x, y, col, sz, al) {   // 前に書いた名札（used）と重ならない高さまで、少しずつ下へずらして書く
  textSize(sz); let w = textWidth(s), x0 = al === RIGHT ? x - w : x, t = 0; while (t++ < 12 && used.some((q) => x0 < q[0] + q[2] + 4 && q[0] < x0 + w + 4 && Math.abs(y - q[1]) < sz + 1)) y += 4; used.push([x0, y, w]); note(s, x, y, col, sz, al);
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function signCol(t) {                   // −1〜+1 → 苔の緑（−）・紙の色（0）・梅紫（+）
  t = clampv(t, -1, 1); return t < 0 ? mixCol(SHEET, [44, 92, 66], -t) : mixCol(SHEET, [134, 44, 92], t);
}
function cellText(t) { return Math.abs(t) > 0.55 ? SHEET : INK; }                // こい升目の上は白い文字
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function arrowTo(x1, y1, x2, y2, hs) {   // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 1)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L, c = drawingContext; hs = Math.min(hs || 9, L);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  c.save(); c.setLineDash([]); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); c.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); c.closePath(); c.fill(); c.restore();
}
function heatGrid(x, y, cw, ch, nr, nc, colAt) {   // 色の表：colAt(行, 列) が [r, g, b] を返す（速く描くために drawingContext を直接使う）
  let c = drawingContext; c.save(); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { let q = colAt(i, j); if (!q) continue; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.fillRect(x + j * cw, y + i * ch, cw - 1, ch - 1); } c.restore();
}
function quadCell(ax, ay, bx, by, dx, dy, ex, ey, q) { let c = drawingContext; c.fillStyle = 'rgb(' + Math.round(q[0]) + ',' + Math.round(q[1]) + ',' + Math.round(q[2]) + ')'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(dx, dy); c.lineTo(ex, ey); c.closePath(); c.fill(); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
function shuffled(n) { let a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function corrMatrix(rows) {            // rows[i][j]（i = 評価 1 件、j = ことば）→ ことばどうしの相関の表
  let n = rows.length, p = rows[0].length, m = new Array(p).fill(0), s = new Array(p).fill(0), R = [];
  for (let r of rows) for (let j = 0; j < p; j++) m[j] += r[j] / n;
  for (let r of rows) for (let j = 0; j < p; j++) s[j] += (r[j] - m[j]) * (r[j] - m[j]);
  for (let a = 0; a < p; a++) { R.push(new Array(p).fill(0)); for (let b = 0; b <= a; b++) { let c = 0; for (let i = 0; i < n; i++) c += (rows[i][a] - m[a]) * (rows[i][b] - m[b]); R[a][b] = R[b][a] = a === b ? 1 : c / Math.sqrt(s[a] * s[b]); } }
  return R;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 線形代数の小さな道具
function eigSym(M) {                   // 対称行列の固有値と固有ベクトル（ヤコビ法）。大きい順。vecs[k] が k 番目の固有ベクトル
  let n = M.length, a = M.map((r) => r.slice()), v = M.map((r, i) => r.map((q, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0, dia = 0; for (let i = 0; i < n; i++) { dia += a[i][i] * a[i][i]; for (let j = 0; j < i; j++) off += a[i][j] * a[i][j]; }
    if (off <= 1e-26 * (dia + 1e-300)) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      if (a[p][q] === 0) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let ord = a.map((r, i) => i).sort((i, j) => a[j][j] - a[i][i] || i - j);
  let vecs = ord.map((j) => { let u = v.map((r) => r[j]), b = 0; for (let i = 1; i < n; i++) if (Math.abs(u[i]) > Math.abs(u[b]) + 1e-9) b = i; return u[b] < 0 ? u.map((q) => -q) : u; });   // 向きの約束：絶対値が最大の成分を + に
  return { vals: ord.map((j) => a[j][j]), vecs };
}
function solveLin(A, b) {              // 連立 1 次方程式 A x = b（ピボットつきのガウスの消去法）。解けないときは null
  let n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-10) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) { let f = m[i][c] / m[c][c]; if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j]; }
  }
  let x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = m[i][n]; for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j]; x[i] = s / m[i][i]; }
  return x;
}
function lsFit(X, y) {                 // 最小二乗法：正規方程式 XᵀX b = Xᵀy。返すのは { b 係数, pred 予測, res 残差, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) A.push(new Array(p).fill(0));
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), res = pred.map((v, i) => y[i] - v), sse = 0; for (let e of res) sse += e * e;
  return { b, pred, res, sse };
}
// ---- 合成の評価データ：12 個のカップ × 10 組のことば × 30 人（この教材で決めた模型。人についての事実ではない）
const FORMN = ['丸い', 'まっすぐ', '角ばった'], COLN = ['淡い', '深い'], MATN = ['土もの', 'ガラス'];
const WORDS = ['あたたかい', 'やわらかい', '親しみやすい', '素朴な', '落ち着いた', 'はなやかな', '個性的な', '動きのある', '軽やかな', '新しい'];
const ANTIS = ['つめたい', 'かたい', 'よそよそしい', '手のこんだ', '落ち着かない', '地味な', 'ふつうの', '静かな', '重々しい', '古風な'];
const LOADT = [[0.85, 0.05], [0.78, -0.05], [0.72, 0.15], [0.66, -0.2], [0.58, -0.45], [0.1, 0.84], [-0.1, 0.74], [0.05, 0.78], [0.35, 0.55], [-0.3, 0.62]];   // ★ 植えた答え：軸 1「温かみ」と軸 2「はなやかさ」への負荷量
function cupOf(o) { return { form: Math.floor(o / 4), colr: Math.floor(o / 2) % 2, mat: o % 2 }; }   // カップの番号 0〜11 → 形・色・素材
function cupName(o) { let c = cupOf(o); return ['丸', '直', '角'][c.form] + '・' + ['淡', '深'][c.colr] + '・' + ['土', '硝'][c.mat]; }
function cupTruth() {                  // 植えた答え：12 個のカップの [温かみ, はなやかさ]。それぞれ平均 0・分散 1、たがいに無相関
  let f = [], s1 = Math.sqrt(2 / 3 + 0.64), s2 = Math.sqrt(0.5 + 1);
  for (let o = 0; o < 12; o++) { let c = cupOf(o); f.push([([1, 0, -1][c.form] + 0.8 * [1, -1][c.mat]) / s1, ([0.5, -1, 0.5][c.form] + [-1, 1][c.colr]) / s2]); }
  return f;
}
function makePanel(seed, nR) {         // x[人][カップ][ことば]：平均 0・分散 1 の連続の目もり
  rngPush(seed); let F = cupTruth(), x = [], h = Math.SQRT1_2;
  for (let r = 0; r < nR; r++) {
    let one = [];
    for (let o = 0; o < 12; o++) {     // 共通の軸 = カップの印象（半分）+ その人がそのカップに感じたずれ（半分）
      let f = [h * F[o][0] + h * randn(), h * F[o][1] + h * randn()];
      one.push(LOADT.map((l) => l[0] * f[0] + l[1] * f[1] + Math.sqrt(1 - l[0] * l[0] - l[1] * l[1]) * randn()));   // 共通の分 + そのことばだけの分
    }
    x.push(one);
  }
  rngPop(); return x;
}
function panelRows(x) { let rows = []; for (let r of x) for (let o of r) rows.push(o); return rows; }   // 人 × カップの 1 件ずつを縦に積む
// ---- カップの絵（形 0 丸い・1 まっすぐ・2 角ばった、色 0 淡い・1 深い、素材 0 土もの・1 ガラス）。s は高さ [px]
const CUPC = [[219, 178, 104], [122, 52, 90]];
function drawCup(o, x, y, s, al) { let c = cupOf(o); drawCupF(c.form, c.colr, c.mat, x, y, s, al); }
function drawCupF(form, colr, mat, x, y, s, al) {
  let c = drawingContext, b = CUPC[colr], tw = [0.44, 0.33, 0.45][form], bw = [0.2, 0.31, 0.27][form], top = -0.36, bot = 0.42, rh = form === 2 ? 0.07 : 0.085, css = (q, a) => 'rgba(' + q.map((v) => Math.round(clampv(v, 0, 255))).join(',') + ',' + a + ')';
  let lite = mixCol(b, [255, 250, 235], 0.42), dark = mixCol(b, [30, 22, 26], 0.38);
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = al === undefined ? 1 : al; c.setLineDash([]); c.lineJoin = 'round';
  c.fillStyle = 'rgba(80,66,40,0.16)'; c.beginPath(); c.ellipse(0.04, bot + 0.02, bw + 0.14, 0.05, 0, 0, 7); c.fill();
  if (form < 2) { c.lineWidth = form === 0 ? 0.075 : 0.045; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.35) : mixCol(b, dark, 0.35), mat ? 0.75 : 1); c.beginPath(); if (form === 0) c.ellipse(0.42, -0.08, 0.15, 0.17, 0.2, -1.9, 2.2); else { c.moveTo(tw - 0.01, -0.22); c.lineTo(tw + 0.17, -0.18); c.lineTo(tw + 0.13, 0.18); c.lineTo(tw - 0.02, 0.2); } c.stroke(); }
  let body = () => { c.beginPath(); c.moveTo(-tw, top); if (form === 0) { c.bezierCurveTo(-tw - 0.02, 0.12, -bw - 0.13, bot - 0.02, -bw, bot); c.lineTo(bw, bot); c.bezierCurveTo(bw + 0.13, bot - 0.02, tw + 0.02, 0.12, tw, top); } else { c.lineTo(-bw, bot); if (form === 1) c.quadraticCurveTo(0, bot + 0.05, bw, bot); else { c.lineTo(-bw * 0.45, bot + 0.035); c.lineTo(bw * 0.45, bot + 0.035); c.lineTo(bw, bot); } c.lineTo(tw, top); } c.closePath(); };
  let g = c.createLinearGradient(-tw, 0, tw, 0);
  if (mat === 0) { g.addColorStop(0, css(mixCol(b, dark, 0.35), 1)); g.addColorStop(0.3, css(lite, 1)); g.addColorStop(0.62, css(b, 1)); g.addColorStop(1, css(dark, 1)); }
  else { g.addColorStop(0, css(b, 0.75)); g.addColorStop(0.16, css(b, 0.36)); g.addColorStop(0.75, css(b, 0.42)); g.addColorStop(1, css(b, 0.85)); }
  body(); c.fillStyle = g; c.fill();
  c.save(); body(); c.clip();
  if (form === 2) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top); c.lineTo(-bw * 0.45, 0.5); c.lineTo(-bw, 0.5); c.fill(); c.fillStyle = 'rgba(30,15,25,0.2)'; c.beginPath(); c.moveTo(tw, top); c.lineTo(tw * 0.45, top); c.lineTo(bw * 0.45, 0.5); c.lineTo(bw, 0.5); c.fill(); }
  if (mat === 0) { c.fillStyle = css(dark, 0.5); for (let i = 0; i < 26; i++) { let u = (i * 0.618034) % 1, v = (i * 0.754877) % 1; c.fillRect(-0.44 + 0.88 * u, top + 0.06 + 0.7 * v, 0.014, 0.012); } c.fillStyle = css(mixCol(lite, [255, 255, 255], 0.3), 0.55); c.fillRect(-0.5, top, 1, 0.11); }
  else { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(-tw * 0.72, top + 0.1); c.lineTo(-tw * 0.55, top + 0.1); c.lineTo(-bw * 0.62, bot - 0.1); c.lineTo(-bw * 0.8, bot - 0.1); c.fill(); }
  c.restore();
  c.beginPath(); if (form === 2) { c.moveTo(-tw, top); c.lineTo(-tw * 0.45, top - rh); c.lineTo(tw * 0.45, top - rh); c.lineTo(tw, top); c.lineTo(tw * 0.45, top + rh); c.lineTo(-tw * 0.45, top + rh); c.closePath(); } else c.ellipse(0, top, tw, rh, 0, 0, 7);
  c.fillStyle = mat ? css(mixCol(b, [255, 255, 255], 0.6), 0.55) : css(mixCol(b, [20, 14, 16], 0.55), 1); c.fill(); c.lineWidth = 0.022; c.strokeStyle = css(mat ? mixCol(b, [255, 255, 255], 0.25) : lite, 1); c.stroke();
  c.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // カード・題（左上）・横軸の名前（右下）・目もり
  sheetBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
