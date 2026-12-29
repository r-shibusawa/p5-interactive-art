// ============================================
// 05 似ている度合いから地図を ─ 「どれくらいちがう？」の表だけから、12 個のカップの配置を復元する（古典的多次元尺度構成法）。
//   距離を 2 乗して −1/2 倍 → 行の平均と列の平均を引き、全体の平均を足す（二重中心化）→ 固有ベクトル × √固有値 が座標になる
// 距離だけからは、地図の回転・裏返し・平行移動は決まらない。本当の配置とくらべるときは、重なるように回してからくらべる（プロクラステス）。
// ↑↓ 距離の表にまぜる誤差　スペース 誤差を引き直す　T 回す・裏返す　P 本当の配置に重ねる　A 自動　R 最初から　S 画像を保存
// ============================================

const WAIT5 = [2.5, 2.5, 3.5, 5];          // 自動のとき、それぞれの場面を見せる秒数
let noise5 = 0, seed5 = 1, res5 = null, stage5 = 0, clock5 = 0, turn5 = 0, mir5 = 1, lap5 = false, autoOn = true, shown5 = null, showB = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart5(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart5() { noise5 = 0.3; seed5 = 1; stage5 = 0; clock5 = 0; turn5 = 0.7; mir5 = -1; lap5 = false; autoOn = true; showB = 0; solve5(); shown5 = res5.P.map(() => [0, 0]); }
function noisyTable(D, sd) { let n = D.length, E = D.map((r) => r.slice()); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) E[i][j] = E[j][i] = Math.max(0.05, D[i][j] + sd * randn()); return E; }   // 対称のまま誤差をまぜる
function solve5() { let T = cupPlaces(); rngPush(500 + seed5); let D = noisyTable(distTable(T), noise5); rngPop(); let m = classicalMds(D), fit = procrustes(m.P, T, false); res5 = { T, D, B: m.B, vals: m.vals, P: m.P, fit }; }
function spin5(P, a, f) { let c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [c * x - s * f * y, s * x + c * f * y]); }
function hoverCup(M) { let b = -1, bd = 30; M.forEach((p, i) => { let d = Math.hypot(mouseX - p[0], mouseY - p[1]); if (d < bd) { bd = d; b = i; } }); return b; }

function draw() {
  hudTitle('似ている度合いの表から、地図をつくる', '↑↓ 誤差（' + fmtN(noise5, 1) + '）　スペース 誤差を引き直す　T 回す・裏返す　P 本当の配置に重ねる ' + (lap5 ? '入' : '切') + '　マウス カップをえらぶ　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock5 += secStep(); if (autoOn && clock5 > WAIT5[stage5]) { clock5 = 0; stage5 = (stage5 + 1) % 4; lap5 = stage5 === 3; if (stage5 === 0) { seed5++; solve5(); } if (stage5 === 2) twist5(); }
  showB += ((autoOn ? (stage5 >= 1 ? 1 : 0) : 1) - showB) * (1 - Math.exp(-secStep() * 4));
  let s = Math.min(430, height - 390), k = 1 - Math.exp(-secStep() * 4), tgt = lap5 ? res5.fit.P : spin5(res5.P, turn5, mir5), W = Math.min(570, width - 660), x0 = width - W - 40, y0 = 130, H = height - 200, U = Math.min(W, H) / 5.6;
  if (autoOn && stage5 < 2) tgt = tgt.map((p, i) => [1.9 * Math.cos((i * Math.PI) / 6), 1.9 * Math.sin((i * Math.PI) / 6)]);
  shown5 = shown5.map((p, i) => [p[0] + (tgt[i][0] - p[0]) * k, p[1] + (tgt[i][1] - p[1]) * k]);
  let M = shown5.map(([a, b]) => [x0 + W / 2 + a * U, y0 + H / 2 - b * U]), h = hoverCup(M);
  drawTable5(110, 175, s, h); drawEig5(110, s + 224, s, height - s - 280);
  note(lap5 ? '重ねた地図（うすいカップ = 本当の配置）' : autoOn && stage5 < 2 ? 'まだ配置はわからない（円に並べておく）' : '復元した地図（向きは決まらない）', x0, y0 - 12, INK, 16); sheetBox(x0, y0, W, H);
  if (lap5) { let u = clampv(clock5 * 1.2, 0, 1); res5.T.forEach(([a, b], i) => { let px = x0 + W / 2 + a * U, py = y0 + H / 2 - b * U; stroke(...BADC, 200 * u); strokeWeight(2); line(px, py, M[i][0], M[i][1]); drawCup(i, px, py, 52, 0.3 * u); }); }
  if (h >= 0) M.forEach((p, i) => { if (i !== h) { stroke(...OCHRE, 150); strokeWeight(1 + 5 * Math.exp(-res5.D[h][i])); line(M[h][0], M[h][1], p[0], p[1]); } });
  M.forEach((p, i) => drawCup(i, p[0], p[1], i === h ? 66 : 54)); if (h >= 0) note(cupName(h), M[h][0], M[h][1] + 48, INK, 14, CENTER);
  note('本当の配置とのずれ（重ねたあと）：広がりの ' + fmtN(100 * res5.fit.rms, 1) + ' %', x0 + 14, y0 + H - 14, noise5 ? OCHRE : MOSS, 15); footNote('合成の「ちがいの度合い」= 植えた配置の距離 + 誤差。軸の意味（右ほど温かい、など）も、地図だけからは決まらない'); drawSelfTest();
}
function drawTable5(x, y, s, h) {
  let c = s / 12, B = res5.B, D = res5.D, mb = 0; for (let r of B) for (let v of r) mb = Math.max(mb, Math.abs(v));
  note(showB < 0.5 ? '① ちがいの度合いの表（こいほど遠い）' : '② 二重中心化した表（梅紫 = 同じ向き、緑 = 反対向き）', x, y - 48, INK, 16); sheetBox(x - 1, y - 1, s + 2, s + 2);
  heatGrid(x, y, c, c, 12, 12, (i, j) => mixCol(mixCol(SHEET, SLATE, clampv(D[i][j] / 4, 0, 1)), signCol(B[i][j] / mb), showB)); for (let i = 0; i < 12; i++) { drawCup(i, x - 22, y + (i + 0.5) * c, 27); drawCup(i, x + (i + 0.5) * c, y - 20, 27); }
  if (h >= 0) { noFill(); stroke(...OCHRE); strokeWeight(3); rect(x, y + h * c, s, c); rect(x + h * c, y, c, s); }
}
function drawEig5(x, y, w, h) {
  note('③ 固有値：大きい 2 つを地図の 2 方向に使う', x, y - 10, INK, 15); let v = res5.vals, m = v[0], bw = w / 12, zy = y + h * 0.78; stroke(...RULE); strokeWeight(1); line(x, zy, x + w, zy);
  noStroke(); v.forEach((q, i) => { fill(...(i < 2 ? PLUM : q < 0 ? MOSS : RULE)); let hh = (q / m) * h * 0.72; rect(x + i * bw + 3, Math.min(zy, zy - hh), bw - 6, Math.max(1, Math.abs(hh))); });
}
function twist5() { rngPush(900 + seed5 * 7 + Math.floor(turn5 * 100)); turn5 = 2 * Math.PI * rnd() - Math.PI; mir5 = -mir5; rngPop(); lap5 = false; }
function keyPressed() {
  let hand = () => { autoOn = false; stage5 = 3; };
  if (key === UP_ARROW) { noise5 = Math.min(1.5, Math.round((noise5 + 0.1) * 10) / 10); hand(); solve5(); } if (key === DOWN_ARROW) { noise5 = Math.max(0, Math.round((noise5 - 0.1) * 10) / 10); hand(); solve5(); }
  if (key === ' ') { seed5++; hand(); solve5(); }
  if (key === 't' || key === 'T') { hand(); twist5(); }
  if (key === 'p' || key === 'P') { hand(); lap5 = !lap5; clock5 = 0; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock5 = 0; if (!autoOn) stage5 = 3; }
  if (key === 'r' || key === 'R') restart5();
  if (key === 's' || key === 'S') saveCanvas('classical_mds', 'png');
  return false;
}

// やってみよう
// 1. T を何回か押そう。どの地図も、カップどうしの距離は同じ。「どれが正しい向き」と言える？
// 2. ↓ で誤差を 0 にして P を押すと、ずれは何 % になる？
// 3. 誤差をふやすと、3 番目からあとの固有値はどう変わる？ マイナスになるものもある（どんな地図でも表せない分）
// 4. ★ cupPlaces のかわりに、自分で決めた 12 個の場所を入れて、復元できるか試そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let T = cupPlaces(), D = distTable(T), m = classicalMds(D), E = distTable(m.P), tr = m.B.reduce((s, r, i) => s + r[i], 0), maxDiff = (A, B) => Math.max(...A.map((r, i) => Math.max(...r.map((v, j) => Math.abs(v - B[i][j])))));
  check('誤差のない表からは、どの 2 つの距離も復元できる（1e-8 以内）', maxDiff(D, E) < 1e-8 && Math.max(...D[0]) > 1);
  check('二重中心化した表は、行の和も列の和も 0', m.B.every((r) => near(sumOf(r), 0, 1e-10)) && m.B[0].every((v, j) => near(sumOf(m.B.map((r) => r[j])), 0, 1e-10)));
  check('0 でない固有値は 2 つだけ（本当の配置が平面だから）', m.vals[1] > 1 && m.vals.slice(2).every((v) => Math.abs(v) < 1e-9) && near(sumOf(m.vals), tr, 1e-9));
  let f = procrustes(m.P, T, false); check('回転と裏返しで重ねると、本当の配置とのずれは 0（1e-7 以内）', f.rms < 1e-7);
  let W = spin5(T, 1.1, -1).map(([a, b]) => [a + 3, b - 2]), mw = classicalMds(distTable(W)); check('回して裏返して動かした配置も、距離の表は同じ。だから復元した地図は区別できない', maxDiff(distTable(W), D) < 1e-12 && Math.hypot(W[0][0] - T[0][0], W[0][1] - T[0][1]) > 1 && procrustes(mw.P, T, false).rms < 1e-7);
  let e = [0.1, 0.4, 1].map((sd) => { let s = 0; for (let k = 0; k < 12; k++) { rngPush(60 + k); s += procrustes(classicalMds(noisyTable(D, sd)).P, T, false).rms / 12; rngPop(); } return s; }); check('誤差を 0.1 → 0.4 → 1.0 とふやすと、ずれも ' + e.map((v) => fmtN(100 * v, 0) + ' %').join(' → ') + ' とふえる', e[0] > 0.005 && e[1] > 1.5 * e[0] && e[2] > 1.5 * e[1]);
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
// ---- 地図づくり（多次元尺度構成法）の道具
function distTable(P) { return P.map((a) => P.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))); }
function doubleCentre(D) {             // −1/2 × 2 乗した距離から、行の平均・列の平均を引き、全体の平均を足す
  let n = D.length, S = D.map((r) => r.map((v) => (-v * v) / 2)), m = S.map(meanOf), g = meanOf(m); return S.map((r, i) => r.map((v, j) => v - m[i] - m[j] + g));
}
function classicalMds(D) { let B = doubleCentre(D), e = eigSym(B); return { B, vals: e.vals, P: D.map((r, i) => [0, 1].map((c) => e.vecs[c][i] * Math.sqrt(Math.max(0, e.vals[c])))) }; }
function centred(P) { let mx = meanOf(P.map((p) => p[0])), my = meanOf(P.map((p) => p[1])); return P.map((p) => [p[0] - mx, p[1] - my]); }
function procrustes(P, T, useScale) {  // P を回転・裏返し（と拡大）で T に重ねる。{ P 重ねた点, rms ずれの大きさ ÷ T の広がり }
  let a = centred(P), t = centred(T), best = null, mx = meanOf(T.map((p) => p[0])), my = meanOf(T.map((p) => p[1])), sst = sumOf(t.map((p) => p[0] * p[0] + p[1] * p[1])), ssa = sumOf(a.map((p) => p[0] * p[0] + p[1] * p[1]));
  for (let f of [1, -1]) {
    let c = 0, s = 0; a.forEach((p, i) => { let y = f * p[1]; c += p[0] * t[i][0] + y * t[i][1]; s += p[0] * t[i][1] - y * t[i][0]; });
    let r = Math.hypot(c, s) || 1, k = useScale && ssa > 0 ? r / ssa : 1, q = a.map((p) => { let y = f * p[1]; return [(k * (c * p[0] - s * y)) / r, (k * (s * p[0] + c * y)) / r]; });
    let e = 0; q.forEach((p, i) => (e += (p[0] - t[i][0]) ** 2 + (p[1] - t[i][1]) ** 2));
    if (!best || e < best.e) best = { e, P: q.map((p) => [p[0] + mx, p[1] + my]), rms: Math.sqrt(e / sst), turn: Math.atan2(s, c), flip: f };
  }
  return best;
}
function cupPlaces() {                 // 植えた地図：12 個のカップの本当の場所 [温かみ, はなやかさ]（少しだけ不規則にずらす）
  rngPush(77); let P = cupTruth().map((f) => [f[0] + 0.6 * (rnd() - 0.5), f[1] + 0.9 * (rnd() - 0.5)]); rngPop(); return centred(P);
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
