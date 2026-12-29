// ============================================
// 02 因子分析 ─ 「あたたかい」と「やわらかい」が似るのは、後ろに共通の軸があるから、と考える。
//   観測した評価 = 負荷量 × 共通の軸 + そのことばだけの分　→　共通性 h²（軸で説明できる割合）+ 独自性（残り）= 1
// 主成分分析（シリーズ60）は、そのことばだけの分まで軸に混ぜてしまうので、負荷量が大きめに出る。因子分析は対角の外（ことばどうしの相関）だけを軸で説明しようとする。
// P 因子分析／主成分分析　↑↓ 人数　→ 新しいデータ　← 1 つ前のデータ　A 自動　R 最初から　S 画像を保存
// ============================================


function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart2(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart2() { seed2 = 105; nR2 = 30; usePca = false; autoOn = true; clock2 = 0; barU = 0; analyse2(); }
function commTrue() { return LOADT.map((l) => l[0] * l[0] + l[1] * l[1]); }     // 植えた共通性
function toPlanted(L) {                    // 軸の回し方は決まらないので、植えた負荷量にいちばん重なる向きへ回してから見せる（03 で回し方を考える）
  let c = 0, s = 0, best = null;
  for (let f of [1, -1]) { c = 0; s = 0; L.forEach(([a, b], i) => { let y = f * b; c += a * LOADT[i][0] + y * LOADT[i][1]; s += a * LOADT[i][1] - y * LOADT[i][0]; }); let r = Math.hypot(c, s); if (!best || r > best.r) best = { r, L: L.map(([a, b]) => { let y = f * b; return [(c * a - s * y) / r, (s * a + c * y) / r]; }) }; }
  return best.L;
}
function analyse2() {
  let R = corrMatrix(panelRows(makePanel(seed2, nR2))), f = pafFit(R, 2, 150), p = pcaLoad(R, 2);
  fit2 = { R, f: { L: toPlanted(f.L), h2: f.h2 }, p: { L: toPlanted(p.L), h2: p.h2 }, ef: offRms(R, reproCorr(f.L)), ep: offRms(R, reproCorr(p.L)) }; nextOne();
}
function nextOne() { rngPush(seed2 * 31 + Math.floor(clock2 / 3)); let o = rndInt(12), F = cupTruth()[o], f = [Math.SQRT1_2 * (F[0] + randn()), Math.SQRT1_2 * (F[1] + randn())]; one2 = { o, f, e: LOADT.map(() => randn()) }; rngPop(); }

function draw() {
  hudTitle('因子分析：評価 = 共通の軸 + そのことばだけの分', 'P 因子分析／主成分分析（いま ' + (usePca ? '主成分分析' : '因子分析') + '）　↑↓ 人数（' + nR2 + ' 人）　← → 別のデータ（種 ' + seed2 + '）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  let k0 = Math.floor(clock2 / 3); clock2 += secStep(); if (Math.floor(clock2 / 3) !== k0) { nextOne(); if (autoOn && Math.floor(clock2 / 3) % 3 === 0) usePca = !usePca; }
  barU += ((usePca ? 1 : 0) - barU) * Math.min(1, secStep() * 6);
  drawPath2(40, 110, 600, height - 330); drawMake2(40, height - 190, 600, 140); drawBars2(690, 140, width - 730, height - 330); drawCompare2(690, height - 165, width - 730);
  footNote('合成の評価データ（30 人 × 12 個のカップ = 360 件など）。軸の名前「温かみ」「はなやかさ」は、植えた答えを知っているから付けられる'); drawSelfTest();
}
function nowLoad(i, c) { return fit2.f.L[i][c] * (1 - barU) + fit2.p.L[i][c] * barU; }
function nowH2(i) { return fit2.f.h2[i] * (1 - barU) + fit2.p.h2[i] * barU; }
function drawPath2(x, y, w, h) {           // 軸（左の丸）→ ことば（右の札）。線の太さ = 負荷量の大きさ、梅紫 = +、緑 = −
  sheetBox(x, y, w, h); let ax = x + 100, wy = (i) => y + 34 + ((h - 60) * i) / 9, fy = [y + h * 0.28, y + h * 0.72];
  for (let c = 0; c < 2; c++) for (let i = 0; i < 10; i++) { let l = nowLoad(i, c); if (Math.abs(l) < 0.12) continue; stroke(...(l > 0 ? PLUM : MOSS), 50 + 190 * Math.abs(l)); strokeWeight(1 + 9 * l * l); noFill(); bezier(ax + 52, fy[c], ax + 170, fy[c], x + w - 300, wy(i), x + w - 190, wy(i)); }
  for (let c = 0; c < 2; c++) { noStroke(); fill(...(c ? OCHRE : MOSS)); ellipse(ax, fy[c], 108, 108); note(['温かみ', 'はなやかさ'][c], ax, fy[c] + 2, SHEET, 17, CENTER); note('共通の軸 ' + (c + 1), ax, fy[c] + 22, SHEET, 12, CENTER); }
  for (let i = 0; i < 10; i++) { stroke(...RULE); strokeWeight(1); fill(...PAPER); rect(x + w - 190, wy(i) - 13, 104, 26, 4); note(WORDS[i], x + w - 138, wy(i) + 5, INK, 14, CENTER); let u = Math.max(0, 1 - nowH2(i)); stroke(...SLATE); strokeWeight(1.4); line(x + w - 84, wy(i), x + w - 58, wy(i)); noStroke(); fill(...SLATE, 170); ellipse(x + w - 42, wy(i), 30 * Math.sqrt(u), 30 * Math.sqrt(u)); }
  note('そのことばだけの分', x + w - 12, y + h + 18, SLATE, 13, RIGHT);
}
function drawMake2(x, y, w, h) {           // 評価 1 件が作られるようす：共通の分 + 独自の分
  let bx = x + 118, st = (w - 118) / 10, by = y + 74; drawCup(one2.o, x + 50, y + 66, 84); note('評価 1 件の作られ方', x, y - 2, INK, 14); note(cupName(one2.o), x + 50, y + 132, DIMC, 13, CENTER);
  stroke(...RULE); strokeWeight(1); line(bx, by, bx + st * 10, by); let u = easeIO((clock2 % 3) / 1.1), u2 = easeIO(((clock2 % 3) - 1) / 1.1);
  for (let i = 0; i < 10; i++) {
    let c = LOADT[i][0] * one2.f[0] + LOADT[i][1] * one2.f[1], e = one2.e[i] * Math.sqrt(1 - commTrue()[i]), px = bx + i * st + 8, k = 22; noStroke();
    fill(...PLUM); rect(px, by, 14, -clampv(c * u, -2.4, 2.4) * k); fill(...SLATE); rect(px + 15, by, 14, -clampv(e * u2, -2.4, 2.4) * k); stroke(...INK); strokeWeight(2.4); let v = by - clampv(c * u + e * u2, -2.6, 2.6) * k; line(px - 2, v, px + 31, v);
  }
  note('■ 共通の分', bx, y + 140, PLUM, 13); note('■ ことばだけの分', bx + 90, y + 140, SLATE, 13); note('━ たした評価', bx + 220, y + 140, INK, 13);
}
function drawBars2(x, y, w, h) {
  let lw = 100, bw = w - lw - 60, st = h / 10, tr = commTrue(); note('ことばごとの分け前：共通性 + 独自性 = 1（黒い印 = 植えた共通性）', x, y - 14, INK, 15);
  for (let i = 0; i < 10; i++) {
    let py = y + i * st, h2 = nowH2(i), a = nowLoad(i, 0) ** 2, b = nowLoad(i, 1) ** 2, px = x + lw; note(WORDS[i], px - 10, py + st * 0.6, INK, 14, RIGHT); noStroke();
    fill(...MOSS); rect(px, py + 4, bw * a, st - 10); fill(...OCHRE); rect(px + bw * a, py + 4, bw * b, st - 10); fill(...SLATE, 70); rect(px + bw * h2, py + 4, bw * (1 - h2), st - 10);
    stroke(...INK); strokeWeight(3); line(px + bw * tr[i], py + 1, px + bw * tr[i], py + st - 3); note(fmtN(h2, 2), px + bw + 10, py + st * 0.6, INK, 14);
  }
  note('■ 温かみ', x + lw, y + h + 14, MOSS, 13); note('■ はなやかさ', x + lw + 80, y + h + 14, OCHRE, 13); note('■ そのことばだけの分', x + lw + 180, y + h + 14, SLATE, 13);
}
function drawCompare2(x, y, w) {
  let a = [['因子分析', fit2.ef, meanOf(fit2.f.h2), MOSS], ['主成分分析', fit2.ep, meanOf(fit2.p.h2), PLUM]], cw = (w - 20) / 2;
  a.forEach(([n, e, m, c], k) => { let px = x + k * (cw + 20), on = (k === 1) === usePca; sheetBox(px, y, cw, 104); if (on) { noStroke(); fill(...c); rect(px, y, 7, 104, 3); } note(n, px + 22, y + 28, c, 17); note('相関の作り直しのずれ ' + fmtN(e, 3), px + 22, y + 56, INK, 14); note('共通性の平均 ' + fmtN(m, 2) + '（植えた値 ' + fmtN(meanOf(commTrue()), 2) + '）', px + 22, y + 82, INK, 14); });
}
function keyPressed() {
  if (key === 'p' || key === 'P') { usePca = !usePca; autoOn = false; }
  if (key === UP_ARROW) { nR2 = Math.min(120, nR2 * 2); analyse2(); } if (key === DOWN_ARROW) { nR2 = Math.max(15, nR2 / 2); analyse2(); }
  if (key === RIGHT_ARROW) { seed2++; analyse2(); } if (key === LEFT_ARROW) { seed2 = Math.max(1, seed2 - 1); analyse2(); }
  if (key === 'a' || key === 'A') autoOn = !autoOn;
  if (key === 'r' || key === 'R') restart2();
  if (key === 's' || key === 'S') saveCanvas('factor_model', 'png');
  return false;
}

// やってみよう
// 1. P で切りかえて、棒の長さと黒い印（植えた共通性）のずれをくらべよう。主成分分析はどちらへずれる？
// 2. ↓ で人数を 15 人にすると、推定はどれくらいふらつく？ ← → でデータを変えて見よう
// 3. 独自性がいちばん大きいことばはどれ？ そのことばは、軸だけでは説明しにくい
// 4. ★ 道具の LOADT（植えた負荷量）を 1 つ変えて、因子分析が見つけられるか試そう（2 乗の和は 1 より小さく）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let R = corrMatrix(panelRows(makePanel(105, 30))), f = pafFit(R, 2, 150), p = pcaLoad(R, 2), tr = commTrue();
  check('相関の表は対称で、対角は 1', R.every((r, i) => r[i] === 1 && r.every((v, j) => v === R[j][i] && Math.abs(v) <= 1)));
  let pd = projDiff(f.L, LOADT); check('見つけた軸の平面は、植えた平面に近い（ちがい ' + fmtN(pd, 3) + ' < 0.15。0 = 同じ、1 = 直交）', pd < 0.15);
  let wrong = LOADT.map((l, i) => [LOADT[(i * 3 + 1) % 10][0], l[1]]); check('……ことばの順をまぜた、まちがった平面とは遠い（' + fmtN(projDiff(f.L, wrong), 2) + '）', projDiff(f.L, wrong) > 0.4);
  check('共通性（負荷量の 2 乗の和）+ 独自性 = 1 で、どちらも 0〜1', f.L.every((r, i) => near(r[0] * r[0] + r[1] * r[1] + f.uniq[i], 1, 1e-6) && f.uniq[i] > 0 && f.uniq[i] < 1));
  let er = Math.max(...f.h2.map((v, i) => Math.abs(v - tr[i]))); check('共通性は、植えた値と 0.15 以内で一致（最大のずれ ' + fmtN(er, 2) + '）', er < 0.15);
  let ef = offRms(R, reproCorr(f.L)), ep = offRms(R, reproCorr(p.L)); check('ことばどうしの相関の作り直しは、因子分析のほうが 2 倍以上正確（' + fmtN(ef, 3) + ' と ' + fmtN(ep, 3) + '）', ef < 0.5 * ep && ef < 0.04);
  check('主成分分析は共通性を大きめに見積もる（平均 ' + fmtN(meanOf(p.h2), 2) + ' > ' + fmtN(meanOf(f.h2), 2) + '）', meanOf(p.h2) > meanOf(f.h2) + 0.04 && Math.abs(meanOf(f.h2) - meanOf(tr)) < 0.05);
  let q = toPlanted(f.L); check('軸の向きをそろえても、作り直した相関は同じ（1e-9 以内）', reproCorr(q).every((r, i) => r.every((v, j) => near(v, reproCorr(f.L)[i][j], 1e-9))));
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
// ---- 因子分析：主因子法（共通性の推定 → 固有ベクトル → 共通性…をくり返す）と、バリマックス回転
function pafFit(R, k, iters) {         // 返すのは { L 負荷量[ことば][軸], h2 共通性, uniq 独自性 }
  let p = R.length, h2 = R.map((r, i) => Math.max(...r.map((v, j) => (j === i ? 0 : Math.abs(v))))), L = null;
  for (let it = 0; it < (iters || 60); it++) {
    let e = eigSym(R.map((r, i) => r.map((v, j) => (i === j ? h2[i] : v)))), nx;
    L = h2.map((q, i) => { let row = []; for (let c = 0; c < k; c++) row.push(e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c]))); return row; });
    nx = L.map((r) => clampv(r.reduce((s, v) => s + v * v, 0), 0, 0.995));
    let dif = Math.max(...nx.map((v, i) => Math.abs(v - h2[i]))); h2 = nx; if (dif < 1e-7) break;
  }
  return { L, h2, uniq: h2.map((v) => 1 - v) };
}
function pcaLoad(R, k) { let e = eigSym(R), L = R.map((r, i) => { let row = []; for (let c = 0; c < k; c++) row.push(e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c]))); return row; }); return { L, h2: L.map((r) => r.reduce((s, v) => s + v * v, 0)), vals: e.vals }; }
function reproCorr(L) { return L.map((a) => L.map((b) => a.reduce((s, v, c) => s + v * b[c], 0))); }   // ΛΛᵀ：軸だけで作り直した相関
function offRms(R, Q) { let s = 0, n = 0; for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { s += (R[i][j] - Q[i][j]) ** 2; n++; } return Math.sqrt(s / n); }   // 対角の外だけの食い違い
function varimaxCrit(L) { let p = L.length, k = L[0].length, v = 0; for (let c = 0; c < k; c++) { let a = 0, b = 0; for (let i = 0; i < p; i++) { let q = L[i][c] * L[i][c]; a += q * q; b += q; } v += a / p - (b / p) * (b / p); } return v; }   // 各軸で「負荷量の 2 乗」の分散を足したもの
function rotateL(L, th) { let c = Math.cos(th), s = Math.sin(th); return L.map(([a, b]) => [a * c + b * s, -a * s + b * c]); }      // 軸を th だけ左に回したときの、新しい目もり
function varimaxAngle(L) {             // 2 つの軸のときの、いちばんよい角度（閉じた式）
  let p = L.length, A = 0, B = 0, C = 0, D = 0;
  for (let [a, b] of L) { let u = a * a - b * b, v = 2 * a * b; A += u; B += v; C += u * u - v * v; D += 2 * u * v; }
  return Math.atan2(D - (2 * A * B) / p, C - (A * A - B * B) / p) / 4;
}
function projDiff(A, B) {              // 2 つの負荷量の表が張る平面のちがい（射影行列の差の大きさ ÷ √(2k)。0 = 同じ、1 = 直交）
  let k = A[0].length, prj = (L) => { let e = eigSym(reproCorr(L)), p = L.length, P = []; for (let i = 0; i < p; i++) { P.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let c = 0; c < k; c++) s += e.vecs[c][i] * e.vecs[c][j]; P[i].push(s); } } return P; };
  let x = prj(A), y = prj(B), s = 0; for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) s += (x[i][j] - y[i][j]) ** 2; return Math.sqrt(s / (2 * k));
}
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
