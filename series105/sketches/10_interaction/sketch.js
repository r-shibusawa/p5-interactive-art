// ============================================
// 10 組み合わせで変わる（交互作用）─ 「丸いなら土もの、角ばったものならガラスがよい」のような相性は、形の点数 + 素材の点数、という足し算では表せない。
// 気づき方：足し算の模型を当てはめて、残り（残差）を表にする。もようがあれば相性がある。グラフでは、2 本の線が平行でなくなる。
// 項をふやせば手元のデータには必ずよく合うので、くらべるのは「別の 15 人」の評価で。相性がないときは、項をふやしても得にならない。
// ← → 植えた相性の強さ　スペース 別の 30 人　M 足し算／相性あり　A 自動　R 最初から　S 画像を保存
// ============================================

const MAINF = [0.4, 0, -0.4], MAINM = [0.25, -0.25];              // ★ 植えた答え：形（丸・直・角）と素材（土・ガラス）の点数（この教材で決めた模型）
const PAIRG = [[1, -1], [0, 0], [-1, 1]];                         // 植えた相性のもよう（どの行も列も、足すと 0）
const SDR = 0.9;                                                  // 評価の誤差
let gam = 0, seed10 = 1, useI = false, cur10 = null, curve10 = null, clock10 = 0, autoOn = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { gam = 0; seed10 = 1; useI = false; autoOn = true; clock10 = 0; redo10(); }
function rate10(g, sd, seed, n) { rngPush(10000 + seed); let y = []; for (let r = 0; r < n; r++) { y.push([]); for (let i = 0; i < 3; i++) { y[r].push([]); for (let j = 0; j < 2; j++) y[r][i].push(MAINF[i] + MAINM[j] + g * PAIRG[i][j] + sd * randn()); } } rngPop(); return y; }   // y[人][形][素材]
function cellMean(y) { return [0, 1, 2].map((i) => [0, 1].map((j) => meanOf(y.map((r) => r[i][j])))); }
function addFit(M) {                       // 足し算の模型：全体の平均 + 形の点数 + 素材の点数（組み合わせがそろっているので平均で解ける）
  let g = meanOf(M.map(meanOf)), a = M.map((r) => meanOf(r) - g), b = [0, 1].map((j) => meanOf(M.map((r) => r[j])) - g); return { g, a, b, fit: M.map((r, i) => r.map((v, j) => g + a[i] + b[j])), res: M.map((r, i) => r.map((v, j) => v - g - a[i] - b[j])) };
}
function errOn(y, F) { let s = 0, n = 0; for (let r of y) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { s += (r[i][j] - F[i][j]) ** 2; n++; } return s / n; }
function fit10(g, sd, seed) { let y = rate10(g, sd, seed, 30), A = y.slice(0, 15), B = y.slice(15), M = cellMean(A), ad = addFit(M); return { y, M, ad, trA: errOn(A, ad.fit), trI: errOn(A, M), teA: errOn(B, ad.fit), teI: errOn(B, M) }; }
function redo10() { cur10 = fit10(gam, SDR, seed10); curve10 = []; for (let k = -20; k <= 20; k++) { let f = fit10(k * 0.05, SDR, seed10); curve10.push([k * 0.05, f.teA, f.teI]); } }

function draw() {
  hudTitle('組み合わせで変わる：足し算では表せない「相性」', '← → 植えた相性の強さ（' + fmtN(gam, 2) + '）　スペース 別の 30 人　M 模型：' + (useI ? '相性あり' : '足し算') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock10 += secStep(); if (autoOn) { let g = Math.sin((clock10 * 2 * Math.PI) / 18) * 0.9; gam = g; cur10 = fit10(gam, SDR, seed10); useI = Math.floor(clock10 / 6) % 3 === 2; }
  let W = (width - 160) / 2; drawLines10(80, 140, W - 60, height - 480); drawGrid10(W + 110, 140, W - 30, height - 440); drawErr10(80, height - 240, W - 60, 140); drawTalk10(W + 110, height - 246, W - 30);
  footNote('合成の評価データ：30 人のうち 15 人で点数を決め、残りの 15 人で確かめる。相性のもようは、この教材で決めた模型'); drawSelfTest();
}
function fitNow() { return useI ? cur10.M : cur10.ad.fit; }
function drawLines10(x, y, w, h) {
  let g = { x, y, w, h, x0: -0.5, x1: 2.5, y0: -2, y1: 2 }, F = fitNow(); plotAxes(g, '形をかえたときの評価（点線 = 模型の予測）', '', [], [-1, 0, 1]); ['丸い', 'まっすぐ', '角ばった'].forEach((s, i) => note(s, gX(g, i), y + h + 22, INK, 14, CENTER));
  [OCHRE, SLATE].forEach((c, j) => { stroke(...c); strokeWeight(3.5); polyline([0, 1, 2].map((i) => [gX(g, i), gY(g, cur10.M[i][j])])); strokeWeight(2); dashed(true); polyline([0, 1, 2].map((i) => [gX(g, i), gY(g, F[i][j])])); dashed(false); for (let i = 0; i < 3; i++) drawCup(i * 4 + j, gX(g, i), gY(g, cur10.M[i][j]), 46); });
  note('━ 土もの', x + 12, y + h - 12, OCHRE, 14); note('━ ガラス', x + 96, y + h - 12, SLATE, 14);
}
function drawGrid10(x, y, w, h) {          // 残差の表：行 = 素材、列 = 形
  let cw = (w - 70) / 3, ch = (h - 10) / 2, F = fitNow(); note(useI ? '相性ありの模型の残り（手元の 15 人には、いつもぴったり）' : '足し算の模型の残り（梅紫 = 予測より高い、緑 = 低い）', x, y - 14, INK, 16);
  for (let j = 0; j < 2; j++) { note(MATN[j], x + 58, y + (j + 0.5) * ch + 5, INK, 14, RIGHT); for (let i = 0; i < 3; i++) { let r = cur10.M[i][j] - F[i][j], px = x + 70 + i * cw, py = y + j * ch; stroke(...RULE); strokeWeight(1); fill(...signCol(r / 1.0)); rect(px, py, cw - 6, ch - 6, 5); drawCup(i * 4 + j, px + cw / 2 - 6, py + ch * 0.42, Math.min(84, ch * 0.62)); note((r > 0 ? '+' : '') + fmtN(r, 2), px + cw - 18, py + ch - 20, cellText(r), 17, RIGHT); } }
}
function drawErr10(x, y, w, h) {
  let g = { x, y, w, h, x0: -1, x1: 1, y0: 0.6, y1: 2 }; plotAxes(g, '別の 15 人での誤差（低いほどよい）', '植えた相性の強さ', [-1, -0.5, 0, 0.5, 1], [1, 1.5]); stroke(...PLUM); strokeWeight(3); polyline(curve10.map((c) => [gX(g, c[0]), gY(g, c[1])])); stroke(...MOSS); polyline(curve10.map((c) => [gX(g, c[0]), gY(g, c[2])]));
  stroke(...SHEET); strokeWeight(2); fill(...PLUM); ellipse(gX(g, gam), gY(g, cur10.teA), 14, 14); fill(...MOSS); ellipse(gX(g, gam), gY(g, cur10.teI), 14, 14); note('━ 足し算', x + w - 180, y + 22, PLUM, 14); note('━ 相性あり', x + w - 96, y + 22, MOSS, 14);
}
function drawTalk10(x, y, w) {
  let c = cur10, rows = [['手元の 15 人', c.trA, c.trI], ['別の 15 人', c.teA, c.teI]]; note('誤差（2 乗の平均）', x, y, INK, 15); note('足し算', x + 210, y, PLUM, 15, RIGHT); note('相性あり', x + 310, y, MOSS, 15, RIGHT); rows.forEach(([n, a, b], k) => { let yy = y + 32 + k * 30; note(n, x, yy, INK, 15); note(fmtN(a, 3), x + 210, yy, INK, 17, RIGHT); note(fmtN(b, 3), x + 310, yy, INK, 17, RIGHT); note(b < a ? '← 小さくなった' : '← 大きくなった', x + 326, yy, b < a ? MOSS : BADC, 13); });
  para(Math.abs(gam) < 0.15 ? '相性がほとんどないとき：手元では必ず「相性あり」のほうが合うのに、別の人では得にならない。もようも見えない' : gam > 0 ? '丸い土ものと、角ばったガラスが、足し算の予測より高い。線は平行でない' : '丸いガラスと、角ばった土ものが、足し算の予測より高い。線が交わることもある', x, y + 100, w, INK, 14); para('「丸いほうがよい？」の答えは、素材を決めないと言えない。それが交互作用', x, y + 152, w, DIMC, 13);
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { autoOn = false; gam = clampv(Math.round((gam + (key === RIGHT_ARROW ? 0.1 : -0.1)) * 10) / 10, -1, 1); cur10 = fit10(gam, SDR, seed10); }
  if (key === 'm' || key === 'M') { autoOn = false; useI = !useI; }
  if (key === ' ') { seed10++; redo10(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock10 = 0; }
  if (key === 'r' || key === 'R') restart10();
  if (key === 's' || key === 'S') saveCanvas('interaction', 'png');
  return false;
}

// やってみよう
// 1. ← → で相性を 0 にしてスペースを何回か押そう。残差の色は、でたらめに変わる？ それともいつも同じもよう？
// 2. 相性を 0.8 にして同じことをすると、もようはどうなる？
// 3. 「手元の 15 人」の誤差だけを見て模型をえらぶと、いつもどちらが勝つ？
// 4. ★ PAIRG を [[1, -1], [-2, 2], [1, -1]] にすると、「まっすぐ」だけが逆になる。どんなカップの話にできる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let z = fit10(0, 0, 1), p = fit10(0.8, 0, 1), flat = (M) => [].concat(...M);
  check('相性のないデータ（誤差なし）では、足し算の模型の残りは 0', flat(z.ad.res).every((v) => near(v, 0, 1e-12)) && varOf(flat(z.M)) > 0.05);
  check('相性 0.8 を植えると、足し算の残りは植えたもようとぴったり同じ', p.ad.res.every((r, i) => r.every((v, j) => near(v, 0.8 * PAIRG[i][j], 1e-12))) && near(errOn(p.y, p.ad.fit), (0.64 * 4) / 6, 1e-12) && near(errOn(p.y, p.M), 0, 1e-12));
  let q = fit10(0.5, SDR, 3); check('残りは、どの行も列も足すと 0', q.ad.res.every((r) => near(r[0] + r[1], 0, 1e-12)) && [0, 1].every((j) => near(q.ad.res.reduce((s, r) => s + r[j], 0), 0, 1e-12)) && flat(q.ad.res).some((v) => Math.abs(v) > 0.05));
  let avg = (g, k) => { let s = 0; for (let t = 0; t < 200; t++) s += fit10(g, SDR, 100 + t)[k] / 200; return s; }, a0 = avg(0, 'trA'), i0 = avg(0, 'trI'), ta = avg(0, 'teA'), ti = avg(0, 'teI'), ha = avg(0.6, 'teA'), hi = avg(0.6, 'teI');
  check('手元の 15 人では、相性がなくても「相性あり」のほうが必ず小さい（' + fmtN(a0, 3) + ' > ' + fmtN(i0, 3) + '）', a0 > i0);
  check('別の 15 人では、相性がなければ「相性あり」のほうが平均して悪い（' + fmtN(ta, 3) + ' < ' + fmtN(ti, 3) + '、200 回）', ti > ta && ti - ta < 0.1);
  check('相性 0.6 なら、別の 15 人でも「相性あり」がはっきり勝つ（' + fmtN(ha, 2) + ' > ' + fmtN(hi, 2) + '）', ha > hi + 0.15);
  let est = 0; for (let t = 0; t < 200; t++) { let r = fit10(0.6, SDR, 100 + t).ad.res; est += (r[0][0] - r[0][1] - r[2][0] + r[2][1]) / 4 / 200; } check('残りから読みとった相性の強さは、植えた 0.6 に近い（' + fmtN(est, 2) + '）', near(est, 0.6, 0.06));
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
