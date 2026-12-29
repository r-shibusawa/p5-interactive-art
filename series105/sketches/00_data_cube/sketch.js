// ============================================
// 00 人 × もの × ことばの立方体 ─ 評価の表は、じつは 3 つの向きをもつ箱：30 人 × 12 個のカップ × 10 組のことば = 3600 個の数。
// どの向きに平均してつぶすかで、残る表が変わる（つぶした向きのちがいは、もう見えない）。
// 1 つだけ「2 つのグループで意見が正反対」の升目を植えてある。人で平均すると 0 に近くなり、割れていることが消える。D でばらつきの表にすると見つかる。
// 1 人でつぶす　2 カップでつぶす　3 ことばでつぶす　D 平均／ばらつき　マウス 升目をえらぶ　A 自動　R 最初から　S 画像を保存
// ============================================

const NR0 = 30, SPLITO = 11, SPLITW = 2;   // 評価者の数、意見が割れる升目（カップの番号、ことばの番号）
const SPLITGAP = 1.9;                      // ★ 2 つのグループの意見の離れぐあい（0 にすると割れない）
let cubeX = null, dirA = 0, colU = 0, clock0 = 0, showSd = false, autoOn = true, tbl0 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart0(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart0() { cubeX = makeCube(105); dirA = 0; colU = 0; clock0 = 0; showSd = false; autoOn = true; tbl0 = collapse(cubeX, 0); }
function makeCube(seed) {                  // 合成の評価（−3〜+3 の 7 段階）。グループ A = 前半の 15 人、B = 後半の 15 人
  let x = makePanel(seed, NR0); rngPush(seed + 1);
  for (let r = 0; r < NR0; r++) x[r][SPLITO][SPLITW] = SPLITGAP ? (r < NR0 / 2 ? SPLITGAP : -SPLITGAP) + 0.4 * randn() : x[r][SPLITO][SPLITW];
  rngPop(); return x.map((p) => p.map((o) => o.map((v) => clampv(Math.round(1.25 * v), -3, 3))));
}
function lineOf(x, dir, i, j) {            // つぶす向きに並ぶ数の列。dir 0：i ことば・j カップ → 30 人ぶん／1：i ことば・j 人 → 12 個ぶん／2：i カップ・j 人 → 10 語ぶん
  let a = []; if (dir === 0) for (let r = 0; r < x.length; r++) a.push(x[r][j][i]); else if (dir === 1) for (let o = 0; o < 12; o++) a.push(x[j][o][i]); else for (let w = 0; w < 10; w++) a.push(x[j][i][w]); return a;
}
function collapse(x, dir) {                // 1 つの向きにつぶした表：平均 m と、つぶした中のばらつき（分散）v
  let nr = dir === 2 ? 12 : 10, nc = dir === 0 ? 12 : x.length, m = [], v = [];
  for (let i = 0; i < nr; i++) { m.push([]); v.push([]); for (let j = 0; j < nc; j++) { let a = lineOf(x, dir, i, j); m[i].push(meanOf(a)); v[i].push(varOf(a)); } }
  return { m, v, nr, nc };
}
function sdCol(v) { return mixCol(SHEET, OCHRE, clampv(Math.sqrt(v) / 2.6, 0, 1)); }

function draw() {
  hudTitle('人 × もの × ことばの立方体：どの向きにつぶすかで、見えるものが変わる', '1 人でつぶす　2 カップでつぶす　3 ことばでつぶす　D 平均／ばらつき（いま ' + (showSd ? 'ばらつき' : '平均') + '）　マウス 升目をえらぶ　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock0 += secStep(); let T = 9;
  if (autoOn && clock0 > T) { clock0 = 0; if (dirA === 2) showSd = !showSd; pick0((dirA + 1) % 3); }
  colU = easeIO((clock0 - 1.2) / 1.8);
  drawCube(70, 250, 340, 340, 200, 118);
  note('つぶす向き：' + ['人（30 人の平均）', 'カップ（12 個の平均）', 'ことば（10 語の平均）'][dirA], 70, 730, PLUM, 17);
  drawTable0(700, 176, width - 740, 270); footNote('合成の評価データ（植えた答え + 種つきの乱数）。7 段階 −3〜+3。人についての事実ではありません'); drawSelfTest();
}
function drawCube(x, y, w, h, dx, dy) {    // 斜めから見た箱。前の面 カップ × ことば、上の面 カップ × 人、横の面 ことば × 人
  let u = colU, fx = dirA === 1 ? 1 - u * (11 / 12) : 1, fy = dirA === 2 ? 1 - u * 0.9 : 1, fz = dirA === 0 ? 1 - u * (29 / 30) : 1, t = tbl0, W = w * fx, H = h * fy, ex = dx * fz, ey = -dy * fz;
  let val = (r, o, k) => { let a = cubeX[r][o][k], b = dirA === 0 ? t.m[k][o] : dirA === 1 ? t.m[k][r] : t.m[o][r]; return signCol((a + (b - a) * u) / 3); };
  let c = drawingContext, y0 = y + h - H; c.save(); c.fillStyle = 'rgba(120,104,70,0.14)'; c.beginPath(); c.ellipse(x + (W + ex) / 2, y + h + 16, (W + ex) * 0.56, 18, 0, 0, 7); c.fill();
  for (let o = 0; o < 12; o++) for (let k = 0; k < 10; k++) { let cw = W / 12, ch = H / 10, px = x + o * cw, py = y0 + k * ch; quadCell(px, py, px + cw - 0.8, py, px + cw - 0.8, py + ch - 0.8, px, py + ch - 0.8, val(0, o, k)); }
  for (let o = 0; o < 12; o++) for (let r = 0; r < NR0; r++) { let cw = W / 12, a = r / NR0, b = (r + 0.86) / NR0, px = x + o * cw; quadCell(px + ex * a, y0 + ey * a, px + cw - 0.8 + ex * a, y0 + ey * a, px + cw - 0.8 + ex * b, y0 + ey * b, px + ex * b, y0 + ey * b, val(r, o, 0)); }
  for (let k = 0; k < 10; k++) for (let r = 0; r < NR0; r++) { let ch = H / 10, a = r / NR0, b = (r + 0.86) / NR0, px = x + W, py = y0 + k * ch; quadCell(px + ex * a, py + ey * a, px + ex * b, py + ey * b, px + ex * b, py + ch - 0.8 + ey * b, px + ex * a, py + ch - 0.8 + ey * a, val(r, 11, k)); }
  c.restore();
  note('カップ 12', x + W / 2, y + h + 44, INK, 14, CENTER); note('ことば', x - 10, y0 + H / 2, INK, 14, RIGHT); note('10', x - 10, y0 + H / 2 + 18, INK, 14, RIGHT); note('人 30', x + W + ex / 2 + 18, y + h + ey / 2 + 26, INK, 14);
}
function drawTable0(x, y, w, h) {
  let t = tbl0, lw = 96, cw = (w - lw) / t.nc, ch = h / t.nr, gx = x + lw, al = clampv((colU - 0.5) * 2, 0, 1);
  note(['ことば × カップ の表（人の平均）', 'ことば × 人 の表（カップの平均）', 'カップ × 人 の表（ことばの平均）'][dirA] + (showSd ? ' ではなく、つぶした中のばらつき' : ''), x, y - 48, INK, 16);
  sheetBox(gx - 2, y - 2, t.nc * cw + 3, h + 3);
  heatGrid(gx, y, cw, ch, t.nr, t.nc, (i, j) => mixCol(SHEET, showSd ? sdCol(t.v[i][j]) : signCol(t.m[i][j] / 2), al));
  for (let i = 0; i < t.nr; i++) if (dirA === 2) { drawCup(i, gx - 20, y + (i + 0.5) * ch, 21); note(cupName(i), gx - 38, y + (i + 0.5) * ch + 4, INK, 12, RIGHT); } else note(WORDS[i], gx - 8, y + (i + 0.5) * ch + 5, INK, 13, RIGHT);
  if (dirA === 0) for (let j = 0; j < 12; j++) drawCup(j, gx + (j + 0.5) * cw, y - 20, 28); else { note('グループ A（1〜15 人目）', gx, y - 10, MOSS, 13); note('グループ B（16〜30 人目）', gx + 15 * cw, y - 10, PLUM, 13); }
  let hv = inBox(gx, y, t.nc * cw, h), i = hv ? Math.floor((mouseY - y) / ch) : dirA === 2 ? 11 : SPLITW, j = hv ? Math.floor((mouseX - gx) / cw) : dirA === 0 ? SPLITO : 20;
  i = clampv(i, 0, t.nr - 1); j = clampv(j, 0, t.nc - 1); noFill(); stroke(...INK); strokeWeight(2.4); rect(gx + j * cw - 1, y + i * ch - 1, cw + 1, ch + 1);
  drawDots0(x + 20, y + h + 74, w - 20, 170, i, j);
}
function drawDots0(x, y, w, h, i, j) {     // えらんだ升目の「つぶす前の数」を、7 段階の上に点で積む
  let a = lineOf(cubeX, dirA, i, j), cnt = new Array(7).fill(0), st = (w - 260) / 7;
  sheetBox(x, y, w, h); note('この升目をつくった ' + a.length + ' 個の数：' + [WORDS[i] + ' × ' + cupName(j), WORDS[i] + ' × ' + (j + 1) + ' 人目', cupName(i) + ' × ' + (j + 1) + ' 人目'][dirA], x, y - 14, INK, 15);
  a.forEach((v, k) => { let b = v + 3, c = dirA === 0 ? (k < NR0 / 2 ? MOSS : PLUM) : dirA === 1 ? OCHRE : SLATE, n = cnt[b]++; noStroke(); fill(...c); ellipse(x + 20 + (b + 0.5) * st + ((n % 3) - 1) * 12, y + h - 36 - Math.floor(n / 3) * 12, 11, 11); });
  for (let b = 0; b < 7; b++) note(fmtN(b - 3, 0), x + 20 + (b + 0.5) * st, y + h - 10, DIMC, 13, CENTER);
  let m = meanOf(a), s = Math.sqrt(varOf(a)), mx = x + 20 + (m + 3.5) * st; stroke(...BADC); strokeWeight(2); line(mx, y + 12, mx, y + h - 26);
  note('平均 ' + fmtN(m, 2), x + w - 215, y + 38, BADC, 18); note('ばらつき ' + fmtN(s, 2), x + w - 215, y + 66, OCHRE, 18);
  let sp = dirA === 0 && i === SPLITW && j === SPLITO; para(sp ? '平均は 0 に近いのに、「0」と答えた人はほとんどいない。A と B で意見が割れている' : s > 1.4 ? 'ばらつきが大きい。平均だけで語らないほうがよい' : 'まとまっている。平均で代表させてもよさそう', x + w - 215, y + 94, 200, INK);
}
function pick0(d) { dirA = d; clock0 = 0; tbl0 = collapse(cubeX, d); }
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { autoOn = false; pick0(+key - 1); }
  if (key === 'd' || key === 'D') { showSd = !showSd; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock0 = Math.min(clock0, 3); }
  if (key === 'r' || key === 'R') restart0();
  if (key === 's' || key === 'S') saveCanvas('data_cube', 'png');
  return false;
}

// やってみよう
// 1. 1 を押し、「親しみやすい × 角・深・硝」の升目を見よう。平均の表だけで、意見の割れに気づける？
// 2. D でばらつきの表にして、いちばんこい升目をさがそう
// 3. 2（カップでつぶす）と 3（ことばでつぶす）の表から、何がわかり、何がわからなくなる？
// 4. ★ SPLITGAP を 0 にすると、平均の表とばらつきの表はそれぞれどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let x = makeCube(105), t = [0, 1, 2].map((d) => collapse(x, d)), all = []; for (let p of x) for (let o of p) for (let v of o) all.push(v);
  let g = t.map((q) => meanOf(q.m.map(meanOf)));
  check('数は 30 × 12 × 10 = 3600 個で、どれも −3〜+3 の整数', all.length === 3600 && all.every((v) => Number.isInteger(v) && Math.abs(v) <= 3) && varOf(all) > 0.5);
  check('どの向きからつぶしても、全体の平均は同じ（' + fmtN(g[0], 3) + '）', g.every((v) => near(v, meanOf(all), 1e-12)));
  check('ばらつきの分解：全体の分散 = 表の升目の間の分散 + 升目の中の分散の平均（3 つの向きとも）', t.every((q) => { let m = [].concat(...q.m), v = [].concat(...q.v); return near(varOf(m) + meanOf(v), varOf(all), 1e-10) && varOf(m) > 0.02; }));
  let m0 = t[0].m[SPLITW][SPLITO], v0 = t[0].v[SPLITW][SPLITO], best = Math.max(...[].concat(...t[0].v)), a = lineOf(x, 0, SPLITW, SPLITO);
  check('意見の割れた升目：平均は 0 に近い（|平均| < 0.4）', Math.abs(m0) < 0.4);
  check('……のに、ばらつきは 120 個の升目の中でいちばん大きい', near(v0, best, 1e-12));
  check('グループ A の平均は +1.5 より上、B は −1.5 より下', meanOf(a.slice(0, 15)) > 1.5 && meanOf(a.slice(15)) < -1.5);
  check('同じ種なら同じ立方体、ちがう種ならちがう立方体', intHash(makeCube(105).map((p) => [].concat(...p))) === intHash(x.map((p) => [].concat(...p))) && intHash(makeCube(106).map((p) => [].concat(...p))) !== intHash(x.map((p) => [].concat(...p))));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? MOSS : BADC, 14, RIGHT); }
