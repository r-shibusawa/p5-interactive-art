// ============================================
// 03 全体の点数から、部品の価値を（コンジョイント分析）─ 人に聞くのは「このランプ、どれくらいほしい？」だけ。部品ごとには聞かない。
// 部品の組み合わせをうまく選んだ 18 個（直交計画。02 の考え方）への点数から、部品ごとの価値（部分効用）を最小二乗法で取り出す。
// 部分効用は、項目ごとに「足す定数」が決まらないので、項目の中の平均を 0 にそろえる。大事さの割合 = その項目の最大 − 最小 ÷ 全項目の合計。
// 注意：大事さは「人の心の中の重み」だけでは決まらない。高さを 45〜75 cm で聞くか、55〜65 cm で聞くかで、大事さの割合は変わる。
// 1〜3 グループ A・B・C　↑↓ 人数　← → 高さの幅　スペース 別の人たち　A 自動　R 最初から　S 画像を保存
// ============================================

const CJ = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']]];
const PLANTC = [                           // ★ 植えた答え：グループごとの部分効用（この教材で決めた模型）。高さは「幅」をかける前の値
  [[0.9, 0, -0.9], [0.5, 0, -0.5], [0.3, 0.3, -0.6], [0.8, 0, -0.8], [0.2, -0.2]],
  [[-0.4, -0.2, 0.6], [-0.9, 0, 0.9], [-0.3, -0.5, 0.8], [-0.2, 0, 0.2], [-0.5, 0.5]],
  [[0, 0.3, -0.3], [0, 0, 0], [0.2, 1.0, -1.2], [0.5, 0.1, -0.6], [-0.3, 0.3]]];
const NOISEC = 1.2, PPL = [1, 5, 20, 100], SPANS = [0.33, 1, 1.6];                // ★ 1 回の答えの誤差、人数、高さの幅の倍率
let grp3 = 0, np3 = 2, span3 = 1, seed3 = 1, fit3 = null, show3 = null, clock3 = 0, autoOn = true, tick3 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart3(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart3() { grp3 = 0; np3 = 2; span3 = 1; seed3 = 1; clock3 = 0; tick3 = 0; autoOn = true; refit3(); show3 = fit3.pw.map((r) => r.slice()); }
function plan18() { let out = []; for (let e = 0; e < 2; e++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push([i, j, (i + j) % 3, (i + 2 * j) % 3, e]); return out; }   // L9 の 4 列 × 明るさ 2 種類 = 18 個。どの 2 項目も、全部の組が同じ回数
function truthOf(g, span) { return PLANTC[g].map((r, k) => r.map((v) => (k === 1 ? v * span : v))); }
function askPeople(pw, n, sd, seed) { rngPush(seed); let y = plan18().map((d) => { let s = 0; for (let i = 0; i < n; i++) s += sumParts(pw, d) + sd * randn(); return 5 + s / n; }); rngPop(); return y; }   // n 人の点数の平均（まん中が 5 点）
function rowOf(d) { let r = [1]; d.forEach((v, k) => { for (let j = 1; j < CJ[k][1].length; j++) r.push(v === j ? 1 : 0); }); return r; }   // 種類 → 0/1 の列（0 番の種類が基準）
function conjoint(plan, y) {
  let f = lsFit(plan.map(rowOf), y), pw = [], p = 1; CJ.forEach(([n, lv]) => { let r = [0]; for (let j = 1; j < lv.length; j++) r.push(f.b[p++]); let m = meanOf(r); pw.push(r.map((v) => v - m)); });
  let span = pw.map((r) => Math.max(...r) - Math.min(...r)), tot = Math.max(1e-12, sumOf(span)); return { pw, span, imp: span.map((v) => v / tot), pred: f.pred, y, r2: 1 - f.sse / Math.max(1e-12, y.reduce((s, v) => s + (v - meanOf(y)) ** 2, 0)) };
}
function refit3() { fit3 = conjoint(plan18(), askPeople(truthOf(grp3, SPANS[span3]), PPL[np3], NOISEC, 300 + 17 * seed3 + grp3)); }
function lamp3(d) { let p = lampOfD([d[0], 1, [0, 2, 3][d[2]], d[3], d[4], 1]); p.ht = 0.8 + (d[1] - 1) * [0.06, 0.18, 0.24][span3]; return p; }

function draw() {
  hudTitle('全体の点数から、部品の価値を（コンジョイント分析）', '1〜3 グループ（' + 'ABC'[grp3] + '）　↑↓ 人数（' + PPL[np3] + ' 人）　← → 高さの幅（' + ['せまい', 'ふつう', '広い'][span3] + '）　スペース 別の人たち　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock3 += secStep(); if (autoOn && clock3 > 4) { clock3 = 0; tick3++; if (tick3 % 4 === 1) span3 = 0; else if (tick3 % 4 === 2) span3 = 2; else { span3 = 1; if (tick3 % 4 === 0) grp3 = (grp3 + 1) % 3; else seed3++; } refit3(); }
  let k = 1 - Math.exp(-secStep() * 6); show3 = show3.map((r, i) => r.map((v, j) => v + (fit3.pw[i][j] - v) * k));
  drawShelf3(32, 128, Math.min(470, width * 0.36), height - 180); let x = 32 + Math.min(470, width * 0.36) + 36; drawWorth(x, 128, width - x - 300, height - 200); drawImp(width - 270, 128, 238, height - 180); footNote('合成の評価データ。グループの好みは、この教材で決めた模型で、人の属性とは結びつけていない'); drawSelfTest();
}
function drawShelf3(x, y, w, h) {
  note('見せた 18 個と、「ほしい」の平均の点数', x, y - 10, INK, 15); let cw = w / 6, ch = h / 3; let pl3 = plan18(); for (let r = 0; r < 3; r++) wallBox(x, y + r * ch, w, ch - 8, y + (r + 1) * ch - 48, () => pl3.slice(r * 6, r * 6 + 6).forEach((d, i) => stampLamp(lamp3(d), x + (i + 0.5) * cw, y + (r + 1) * ch - 40, Math.min(cw * 1.25, ch * 0.62)))); pl3.forEach((d, i) => { let cx = x + (i % 6 + 0.5) * cw, r = Math.floor(i / 6), v = fit3.y[i]; note(fmtN(v, 1), cx, y + (r + 1) * ch - 15, v > 5 ? GLOWC : INK, 15, CENTER); });
}
function drawWorth(x, y, w, h) {
  let tr = truthOf(grp3, SPANS[span3]), rows = 14, st = Math.min(34, (h - 5 * 12) / rows), yy = y, zx = x + 88 + (w - 88) / 2, U = (w - 100) / 2 / 1.75; note('部品の価値（部分効用。項目の中で平均 0）', x, y - 10, INK, 15);
  CJ.forEach(([n, lv], i) => { let hh = lv.length * st + 8; boardBox(x, yy, w, hh); stroke(...RIMC); line(zx, yy + 3, zx, yy + hh - 3); note(n, x + w - 8, yy + 16, DIMC, 12, RIGHT); lv.forEach((t, j) => { let cy = yy + 4 + (j + 0.5) * st, v = show3[i][j]; note(t, x + 82, cy + 5, INK, 14, RIGHT); barH(zx, cy - st * 0.28, clampv(v, -1.7, 1.7) * U, st * 0.56, v > 0 ? GLOWC : MISTC); stroke(...CLAYC); strokeWeight(3); let q = zx + clampv(tr[i][j], -1.7, 1.7) * U; line(q, cy - st * 0.4, q, cy + st * 0.4); }); yy += hh + 10; });
  note('■ 計算した価値', x, yy + 12, GLOWC, 13); note('┃ 植えた答え', x + 116, yy + 12, CLAYC, 13); note('決定係数 ' + fmtN(fit3.r2, 2), x + w, yy + 12, DIMC, 13, RIGHT);
}
function drawImp(x, y, w, h) {
  note('大事さの割合', x, y - 10, INK, 15); let cols = [GLOWC, CLAYC, SAGEC, MISTC, BRASSC], yy = y; fit3.imp.forEach((v, i) => { let hh = Math.max(2, v * 230); noStroke(); fill(...cols[i]); rect(x, yy, 54, hh - 2, 2); if (v > 0.05) note(CJ[i][0] + '　' + fmtN(100 * v, 0) + ' %', x + 66, yy + hh / 2 + 5, i === 1 ? CLAYC : INK, i === 1 ? 16 : 14); yy += hh; });
  let y2 = para('← → で高さの幅を変えると、同じ人たちなのに「高さの大事さ」が変わる。何と何をくらべたか、とセットで読む', x, y + 258, w, DIMC, 13), hh = height - 52 - y2; if (hh < 150) return; let best = fit3.pw.map(argMax); wallBox(x, y2, w, hh, y2 + hh - 44, () => drawLamp(lamp3(best), x + w / 2, y2 + hh - 28, Math.min(w * 0.8, hh * 0.72))); note('価値の合計が最大の組', x + 10, y2 + 20, INK, 13);
}
function keyPressed() {
  if (key >= '1' && key <= '3') { grp3 = +key - 1; autoOn = false; refit3(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { np3 = clampv(np3 + (key === UP_ARROW ? 1 : -1), 0, 3); autoOn = false; refit3(); }
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { span3 = clampv(span3 + (key === RIGHT_ARROW ? 1 : -1), 0, 2); autoOn = false; refit3(); }
  if (key === ' ') { seed3++; autoOn = false; refit3(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock3 = 0; }
  if (key === 'r' || key === 'R') restart3();
  if (key === 's' || key === 'S') saveCanvas('conjoint', 'png');
  return false;
}

// やってみよう
// 1. 1・2・3 でグループを変えると、いちばん大事な項目と、右下の「いちばんの組」はどう変わる？
// 2. ↓ で 1 人だけにすると、棒は植えた答え（┃）からどれくらいずれる？　スペースで何人か見てみよう
// 3. ← → で高さの幅を変えよう。ほかの項目の「価値」は変わらないのに、「大事さの割合」が変わるのはなぜ？
// 4. ★ PLANTC の数字を変えて、「光の色だけを気にするグループ」を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pl = plan18(), bal = true, np = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < a; b++) { let c = {}; pl.forEach((d) => (c[d[a] + '-' + d[b]] = (c[d[a] + '-' + d[b]] || 0) + 1)); let v = Object.values(c); np++; if (v.length !== CJ[a][1].length * CJ[b][1].length || !v.every((q) => q === v[0])) bal = false; } check('18 個の中で、どの 2 項目（' + np + ' 組）も、全部の組み合わせが同じ回数', bal && np === 10);
  let far = (f, t) => Math.max(...f.pw.map((r, i) => Math.max(...r.map((v, j) => Math.abs(v - t[i][j]))))), T = truthOf(0, 1), z = conjoint(pl, askPeople(T, 1, 0, 1)); check('誤差がなければ、植えた価値がそのまま戻る（1e-9 以内）', far(z, T) < 1e-9 && near(z.r2, 1, 1e-9));
  let all = [0, 1, 2].map((g) => { let t = truthOf(g, 1), f = conjoint(pl, askPeople(t, 100, NOISEC, 40 + g)); return [far(f, t), f]; }); check('100 人の平均なら、どのグループも 0.2 以内で戻る（最大のずれ ' + fmtN(Math.max(...all.map((v) => v[0])), 2) + '）', all.every((v) => v[0] < 0.2 && v[0] > 0));
  check('大事さの割合は 0 以上で、合計は 1', all.every(([e, f]) => near(sumOf(f.imp), 1, 1e-9) && f.imp.every((v) => v >= 0)) && Math.max(...all[0][1].imp) > 0.2);
  check('項目ごとの価値の平均は 0', all.every(([e, f]) => f.pw.every((r) => near(meanOf(r), 0, 1e-9))));
  let e1 = 0, e2 = 0; for (let s = 0; s < 12; s++) { e1 += far(conjoint(pl, askPeople(T, 1, NOISEC, 70 + s)), T) / 12; e2 += far(conjoint(pl, askPeople(T, 100, NOISEC, 90 + s)), T) / 12; } check('100 人の平均のずれは、1 人のずれの 1/10 くらい（比 ' + fmtN(e2 / e1, 2) + '）', e2 / e1 > 0.05 && e2 / e1 < 0.2);
  let n = conjoint(pl, askPeople(truthOf(0, SPANS[0]), 1, 0, 1)), w = conjoint(pl, askPeople(truthOf(0, SPANS[2]), 1, 0, 1)); check('高さの幅を変えると、高さの大事さだけでなく、割合が全部変わる。形の価値は同じ', w.imp[1] > n.imp[1] + 0.1 && w.imp[0] < n.imp[0] - 0.02 && w.pw[0].every((v, j) => near(v, n.pw[0][j], 1e-9)));
  reportSelfTest();
}

// ==================================================
// ここから下は「ランプ工房の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（工房のランプ：くるみの木、電球のあかり、真ちゅう、夕方のしっくいの壁）
const WALNUT = [35, 26, 21], BOARD = [51, 39, 32], RIMC = [96, 76, 60];           // 背景・板（グラフの地）・けい線
const WALLC = [66, 75, 82], INK = [246, 236, 218], DIMC = [190, 172, 150];        // しっくいの壁・文字・うすい文字
const GLOWC = [255, 200, 116], BRASSC = [212, 166, 86], CLAYC = [226, 124, 88], SAGEC = [140, 192, 164], MISTC = [158, 190, 212], BADC = [255, 112, 100], OKC = [150, 210, 160];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function secStep() { return Math.min(0.05, (typeof deltaTime === 'number' ? deltaTime : 16) / 1000); }   // 1 コマの時間 [秒]（長すぎるときは 0.05 で切る）
function easeIO(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }          // なめらかな 0 → 1
function hudTitle(t, sub) {             // くるみ色の背景と、左上の見出し・操作の説明
  background(...WALNUT); textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 32, 42); textStyle(NORMAL);
  fill(...DIMC); textSize(14); textLeading(20); text(sub, 32, 68, width - 64);
}
function boardBox(x, y, w, h) { stroke(...RIMC); strokeWeight(1); fill(...BOARD); rect(x, y, w, h, 6); }       // グラフや表の下にしく板
function wallBox(x, y, w, h, fl, inside) {   // しっくいの壁と、木の棚（fl = 棚の面の高さ）。inside() で描いたものは、壁の外にはみ出さない
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgb(52,60,67)'); g.addColorStop(1, 'rgb(76,85,91)'); c.save(); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.clip();
  if (fl !== undefined) { let q = c.createLinearGradient(0, fl, 0, y + h); q.addColorStop(0, 'rgb(122,86,58)'); q.addColorStop(1, 'rgb(70,48,34)'); c.fillStyle = q; c.fillRect(x, fl, w, y + h - fl); c.fillStyle = 'rgba(255,220,170,0.25)'; c.fillRect(x, fl, w, 1.5); } if (inside) inside(); c.restore();
}
function note(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); }
let wrapped = {};
function para(s, x, y, w, col, sz) {    // 幅 w で折り返す文（句読点や数字の途中では折らない）。書いたあとの下の端を返す
  sz = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(sz); textAlign(LEFT, BASELINE); let k = s + '|' + Math.round(w) + '|' + sz;
  if (!wrapped[k]) { let o = [], cur = '', cs = Array.from(s); if (Object.keys(wrapped).length > 300) wrapped = {}; cs.forEach((c) => { if (cur && textWidth(cur + c) > w && !'、。）」：…'.includes(c)) { let m = /[0-9.%−]/.test(c) ? cur.match(/[0-9.−]+$/) : /[「（]$/.test(cur) ? [cur.slice(-1)] : null, tail = m ? m[0] : ''; o.push(cur.slice(0, cur.length - tail.length)); cur = tail; } cur += c; }); o.push(cur); wrapped[k] = o; }
  wrapped[k].forEach((t, i) => text(t, x, y + i * sz * 1.45)); return y + wrapped[k].length * sz * 1.45;
}
function footNote(s) { note(s, 32, height - 16, DIMC, 13); }
function dashed(on) { drawingContext.setLineDash(on ? [5, 5] : []); }
function mixCol(a, b, t) { return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); }
function cssRgb(q, a) { return 'rgba(' + Math.round(clampv(q[0], 0, 255)) + ',' + Math.round(clampv(q[1], 0, 255)) + ',' + Math.round(clampv(q[2], 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
function inBox(x, y, w, h) { return mouseX >= x && mouseX < x + w && mouseY >= y && mouseY < y + h; }
function barH(x, y, w, h, col) { noStroke(); fill(...col); rect(w < 0 ? x + w : x, y, Math.abs(w), h, 2); }   // 横の棒（マイナスなら左へのびる）
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 2.5); rect(x, y, w, h, 6); }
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
// ---- 連立 1 次方程式と最小二乗法
function solveLin(A, b) {              // A x = b（ピボットつきのガウスの消去法）。解けないときは null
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
function lsFit(X, y, ridge) {          // 最小二乗法：(XᵀX + ridge·I) b = Xᵀy。返すのは { b 係数, pred 予測, sse 残差の 2 乗和 }
  let p = X[0].length, A = [], c = new Array(p).fill(0);
  for (let i = 0; i < p; i++) { A.push(new Array(p).fill(0)); A[i][i] = ridge || 0; }
  for (let r = 0; r < X.length; r++) for (let i = 0; i < p; i++) { c[i] += X[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += X[r][i] * X[r][j]; }
  let b = solveLin(A, c); if (!b) return null;
  let pred = X.map((r) => { let s = 0; for (let i = 0; i < p; i++) s += r[i] * b[i]; return s; }), sse = 0; pred.forEach((v, i) => (sse += (y[i] - v) ** 2));
  return { b, pred, sse };
}
// ---- ランプの絵：1 個のランプは 9 つの数で決まる
//   wt・wb かさの上と下の半分の幅、bu ふくらみ、hs かさの高さ、ht 全体の高さ、col かさの色、wm 光のあたたかさ（0 白 〜 1 電球色）、lum 明るさ、st 台（0 三脚・1 真ちゅうの棒・2 石の台）
const SHADEC = [[240, 226, 196], [146, 180, 168], [196, 92, 58], [78, 70, 82]];  // かさの色：生成り・青磁・れんが・墨
function lampOfU(u) {                  // 0〜1 の 6 つの数（丸み・すその広がり・高さ・色の深さ・光のあたたかさ・明るさ）→ ランプ
  let v = u.map((q) => clampv(q, 0, 1)), k = v[3] * 3, i = Math.min(2, Math.floor(k)), ramp = [[242, 230, 204], [222, 178, 112], [184, 88, 58], [84, 44, 48]];
  return { wt: 0.27 - 0.17 * v[1], wb: 0.24 + 0.17 * v[1], bu: 0.17 * v[0] * (1 - 0.4 * v[1]), hs: 0.34, ht: 0.6 + 0.4 * v[2], col: mixCol(ramp[i], ramp[i + 1], k - i), wm: v[4], lum: 0.3 + 0.7 * v[5], st: 1 };
}
function lightCol(wm) { return mixCol([206, 224, 255], [255, 170, 84], clampv(wm, 0, 1)); }
function shadePath(c, p) {             // かさの輪かく：上の口 → 横（まっすぐな線 + ふくらみ）→ 下の口
  let t = -p.ht, b = -p.ht + p.hs, x1 = p.wt + (p.wb - p.wt) / 3 + 1.5 * p.bu, x2 = p.wt + ((p.wb - p.wt) * 2) / 3 + 1.25 * p.bu, y1 = t + p.hs / 3 - 0.42 * p.bu, y2 = t + (p.hs * 2) / 3 + 0.1 * p.bu;
  c.beginPath(); c.moveTo(-p.wt, t); c.bezierCurveTo(-x1, y1, -x2, y2, -p.wb, b); c.quadraticCurveTo(0, b + 0.06, p.wb, b); c.bezierCurveTo(x2, y2, x1, y1, p.wt, t); c.quadraticCurveTo(0, t - 0.03, -p.wt, t); c.closePath();
}
function paintLamp(c, p, noGlow) {     // 台の下のまん中が (0, 0)、大きさ 1 の絵。c は 2D の描画コンテキスト
  let L = lightCol(p.wm), t = -p.ht, b = -p.ht + p.hs, mid = (t + b) / 2, g; c.lineCap = 'round'; c.lineJoin = 'round';
  if (!noGlow) {                       // 壁に広がるあかりと、棚に落ちるあかり
    c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(0, mid, 0.05, 0, mid, 0.78); g.addColorStop(0, cssRgb(L, 0.5 * p.lum)); g.addColorStop(0.35, cssRgb(L, 0.2 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.8, mid - 0.8, 1.6, Math.min(1.6, -mid + 0.8)); 
    c.translate(0, 0.015); c.scale(1, 0.13); g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.6); g.addColorStop(0, cssRgb(L, 0.55 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fillRect(-0.62, -0.62, 1.24, 1.24); c.restore();
  }
  let metal = (w) => { let q = c.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, 'rgb(104,72,34)'); q.addColorStop(0.35, 'rgb(248,216,150)'); q.addColorStop(0.6, 'rgb(196,146,72)'); q.addColorStop(1, 'rgb(92,62,30)'); return q; };
  if (p.st === 0) {                    // 木の三脚
    for (let [x, q] of [[0, 'rgb(84,54,34)'], [-0.19, 'rgb(150,102,64)'], [0.19, 'rgb(122,80,50)']]) { c.strokeStyle = q; c.lineWidth = 0.034; c.beginPath(); c.moveTo(x * 0.1, b + 0.02); c.lineTo(x, x ? 0.005 : -0.03); c.stroke(); }
  } else if (p.st === 1) {             // 真ちゅうの棒と丸い台
    c.fillStyle = metal(0.018); c.fillRect(-0.013, b - 0.04, 0.026, -b + 0.03); c.fillStyle = metal(0.16); c.beginPath(); c.ellipse(0, 0, 0.155, 0.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,205,0.35)'; c.beginPath(); c.ellipse(-0.02, -0.008, 0.12, 0.016, 0, 0, 7); c.fill();
  } else {                             // 丸い石の台
    c.fillStyle = metal(0.016); c.fillRect(-0.012, b - 0.04, 0.024, 0.1); let th = Math.min(-0.03, b + 0.045); g = c.createLinearGradient(-0.12, 0, 0.13, 0); g.addColorStop(0, 'rgb(98,104,108)'); g.addColorStop(0.35, 'rgb(206,208,204)'); g.addColorStop(1, 'rgb(84,88,94)'); c.fillStyle = g; c.beginPath(); c.moveTo(-0.045, th); c.quadraticCurveTo(-0.17, th * 0.45, -0.1, 0.012); c.quadraticCurveTo(0, 0.034, 0.1, 0.012); c.quadraticCurveTo(0.17, th * 0.45, 0.045, th); c.closePath(); c.fill();
  }
  c.fillStyle = cssRgb(mixCol(L, [255, 255, 255], 0.5), 0.35 + 0.65 * p.lum); c.beginPath(); c.ellipse(0, b, p.wb * 0.97, 0.036, 0, 0, 7); c.fill();       // かさの下の口
  let lit = [0, 1, 2].map((i) => clampv((p.col[i] * (0.42 + 0.5 * p.lum) * (0.55 + 0.45 * (L[i] / 255))) + 26 * p.lum, 0, 255)), hot = mixCol(lit, L, 0.62 * p.lum), dk = mixCol(lit, [24, 16, 14], 0.42), wm = Math.max(p.wt, p.wb) + p.bu;
  shadePath(c, p); g = c.createLinearGradient(-wm, 0, wm, 0); g.addColorStop(0, cssRgb(dk)); g.addColorStop(0.28, cssRgb(lit)); g.addColorStop(0.5, cssRgb(hot)); g.addColorStop(0.74, cssRgb(lit)); g.addColorStop(1, cssRgb(dk)); c.fillStyle = g; c.fill();
  g = c.createRadialGradient(0, mid + 0.05, 0.01, 0, mid + 0.05, 0.26); g.addColorStop(0, cssRgb(mixCol(L, [255, 255, 240], 0.55), 0.62 * p.lum)); g.addColorStop(1, cssRgb(L, 0)); c.fillStyle = g; c.fill();
  c.strokeStyle = cssRgb(mixCol(lit, [255, 244, 220], 0.35), 0.85); c.lineWidth = 0.009; c.stroke();
}
function drawLamp(p, x, y, s, noGlow, al) { let c = drawingContext; c.save(); c.translate(x, y); c.scale(s, s); if (al !== undefined) c.globalAlpha = al; paintLamp(c, p, noGlow); c.restore(); }   // その場で描く（大きいランプ・動くランプ用）
let lampCache = new Map();             // 小さいランプは 1 度描いた絵を使い回す（たくさん並べても軽い）
function stampLamp(p, x, y, s, al, noGlow) {
  let k = [p.wt, p.wb, p.bu, p.hs, p.ht, p.wm, p.lum].map((v) => Math.round(v * 250)).join() + '|' + p.col.map(Math.round).join() + p.st + (noGlow ? 'n' : '') + Math.round(s), q = lampCache.get(k), d = Math.min(2, pixelDensity());
  if (!q) { if (lampCache.size > 900) lampCache.clear(); q = document.createElement('canvas'); q.width = Math.ceil(1.6 * s * d); q.height = Math.ceil(1.72 * s * d); let c = q.getContext('2d'); c.scale(s * d, s * d); c.translate(0.8, 1.6); paintLamp(c, p, noGlow); lampCache.set(k, q); }
  let c = drawingContext; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(q, x - 0.8 * s, y - 1.6 * s, 1.6 * s, 1.72 * s); c.restore();
}
// ---- デザインの部品表：6 つの項目 × 2〜4 種類 = 648 通り。デザイン d = [形, 高さ, 色, 光, 明るさ, 台] の番号の列
const ATTRS = [['かさの形', ['まるい', 'すそ広がり', 'つつ形']], ['高さ', ['低い', '中くらい', '高い']], ['かさの色', ['生成り', '青磁', 'れんが', '墨']], ['光の色', ['電球色', 'あいだ', '白い光']], ['明るさ', ['ほの暗い', '明るい']], ['台', ['木の三脚', '真ちゅう', '石']]];
const NDES = ATTRS.reduce((s, a) => s * a[1].length, 1);
function desOf(i) { let d = new Array(ATTRS.length); for (let k = ATTRS.length - 1; k >= 0; k--) { let n = ATTRS[k][1].length; d[k] = i % n; i = Math.floor(i / n); } return d; }   // 番号 0〜647 → 部品（けたごとに何進法かがちがう数）
function idxOf(d) { return d.reduce((s, v, k) => s * ATTRS[k][1].length + v, 0); }
function lampOfD(d) {
  let f = [[0.15, 0.31, 0.12], [0.11, 0.4, 0], [0.26, 0.26, 0]][d[0]];
  return { wt: f[0], wb: f[1], bu: f[2], hs: 0.35, ht: [0.62, 0.8, 1][d[1]], col: SHADEC[d[2]], wm: [1, 0.5, 0][d[3]], lum: [0.42, 0.95][d[4]], st: d[5] };
}
function desName(d) { return d.map((v, k) => ATTRS[k][1][v]).join('・'); }
// ---- 植えた答え：ことばごとの、部品の点数（この教材で決めた模型。人についての事実ではない）。項目ごとの合計は 0
const WORD4 = ['落ちついた', '高級な', '親しみやすい', '新しい'];
const PLANT4 = [
  [[0.45, -0.1, -0.35], [0.4, 0, -0.4], [0.35, 0.15, -0.6, 0.1], [0.6, 0, -0.6], [0.5, -0.5], [0.3, -0.3, 0]],
  [[-0.35, 0.05, 0.3], [-0.5, 0.05, 0.45], [-0.25, 0, -0.2, 0.45], [0.25, 0.05, -0.3], [0.3, -0.3], [-0.55, 0.35, 0.2]],
  [[0.5, 0, -0.5], [0.35, 0.1, -0.45], [0.3, -0.05, 0.25, -0.5], [0.45, 0.05, -0.5], [-0.2, 0.2], [0.45, -0.2, -0.25]],
  [[-0.3, -0.25, 0.55], [-0.2, 0, 0.2], [-0.35, 0.4, -0.25, 0.2], [-0.5, 0.05, 0.45], [-0.25, 0.25], [-0.35, 0.1, 0.25]]];   // ★
function sumParts(pw, d) { let s = 0; for (let k = 0; k < d.length; k++) s += pw[k][d[k]]; return s; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
