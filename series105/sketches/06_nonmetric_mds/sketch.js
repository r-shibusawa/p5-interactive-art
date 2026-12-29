// ============================================
// 06 順番だけで地図を ─ 「A と B のちがい 3.2」という数は信じず、「A と B は C と D より近い」という順番だけを使う（非計量の多次元尺度構成法）。
// くり返し：① いまの地図の距離を、ちがいの小さい順に並べて「下がらない階段」にならす（単調回帰）② 地図の点を、階段の高さに近づくように動かす（計算で決まる置きかえ。刻みの大きさを選ぶ必要がない）
// ずれの大きさ = ストレス √(Σ(距離 − 階段)² / Σ距離²)。この 2 つの手順では、ストレスは決してふえない（自己テストで確かめる）。
// 1 ゆるい目もり　2 そのままの目もり　3 急な目もり　スペース でたらめな配置からやり直す　↑↓ 誤差　C 数をそのまま使う方法とくらべる　A 自動　R 最初から　S 画像を保存
// ============================================

const POWS = [0.4, 1, 3];                  // ★ 評価の目もりのゆがみ：ちがい = 距離の何乗か
const RATE6 = 9;                           // 1 秒に進めるくり返しの回数
let powA = 2, noise6 = 0, start6 = 1, st6 = null, trail6 = [], strs = [], acc6 = 0, hold6 = 0, best6 = null, showC = false, autoOn = true, shown6 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart6(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart6() { powA = 2; noise6 = 0; start6 = 1; showC = false; autoOn = true; data6(); }
function data6() { st6 = makeDis(powA, noise6, 600); best6 = null; begin6(); }
function makeDis(p, sd, seed) {            // 12 個のカップの、すべての組（66 組）のちがいの度合い。順番 ord（小さい順）もつくる
  let T = cupPlaces(), prs = [], d = []; rngPush(seed);
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) { prs.push([i, j]); d.push(Math.pow(Math.max(0.05, Math.hypot(T[i][0] - T[j][0], T[i][1] - T[j][1]) + sd * randn()), POWS[p])); }
  rngPop(); return { T, prs, d, ord: d.map((v, k) => k).sort((a, b) => d[a] - d[b] || a - b) };
}
function randomPlace(seed) { rngPush(seed); let P = []; for (let i = 0; i < 12; i++) P.push([1.3 * randn(), 1.3 * randn()]); rngPop(); return centred(P); }
function begin6() { st6.X = randomPlace(3000 + start6); shown6 = st6.X.map((p) => p.slice()); trail6 = [st6.X]; strs = [stress1(st6, st6.X).s]; hold6 = 0; acc6 = 0; }
function isotonic(y) {                     // 単調回帰（PAV 法）：となりと逆転していたら、平均でならす
  let v = [], w = []; for (let q of y) { v.push(q); w.push(1); while (v.length > 1 && v[v.length - 2] > v[v.length - 1]) { let b = v.pop(), n = w.pop(), k = v.length - 1; v[k] = (v[k] * w[k] + b * n) / (w[k] + n); w[k] += n; } }
  let o = []; v.forEach((q, i) => { for (let k = 0; k < w[i]; k++) o.push(q); }); return o;
}
function pairDist(A, X) { return A.prs.map(([i, j]) => Math.hypot(X[i][0] - X[j][0], X[i][1] - X[j][1])); }
function stress1(A, X) { let d = pairDist(A, X), h = isotonic(A.ord.map((k) => d[k])), dh = new Array(d.length), a = 0, b = 0; A.ord.forEach((k, q) => (dh[k] = h[q])); d.forEach((v, k) => { a += (v - dh[k]) ** 2; b += v * v; }); return { s: Math.sqrt(a / b), d, dh }; }
function movePts6(A, X, d, dh) {            // 点を動かす：X'ᵢ = (1/n) Σⱼ (階段/距離)·(Xᵢ − Xⱼ)。大きさは毎回そろえる（ストレスは大きさによらない）
  let Y = X.map(() => [0, 0]); A.prs.forEach(([i, j], k) => { let r = dh[k] / Math.max(1e-9, d[k]), u = r * (X[i][0] - X[j][0]), v = r * (X[i][1] - X[j][1]); Y[i][0] += u / 12; Y[i][1] += v / 12; Y[j][0] -= u / 12; Y[j][1] -= v / 12; });
  let s = 0; for (let p of Y) s += p[0] * p[0] + p[1] * p[1]; s = Math.sqrt(24 / Math.max(1e-12, s)); return Y.map((p) => [p[0] * s, p[1] * s]);
}
function step6(A, X) { let q = stress1(A, X); return movePts6(A, X, q.d, q.dh); }
function solve6(A, seed, n) { let X = randomPlace(seed); for (let i = 0; i < n; i++) X = step6(A, X); return { X, s: stress1(A, X).s }; }

function draw() {
  hudTitle('順番だけで地図をつくる：単調回帰とストレス', '1〜3 評価の目もり（' + ['ゆるい', 'そのまま', '急'][powA] + '：距離の ' + POWS[powA] + ' 乗）　スペース 別の配置からやり直す　↑↓ 誤差（' + fmtN(noise6, 1) + '）　C 数をそのまま使う方法 ' + (showC ? '入' : '切') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  acc6 += secStep() * RATE6; while (acc6 >= 1) { acc6 -= 1; if (strs.length < 260 && !(strs.length > 12 && strs[strs.length - 9] - strs[strs.length - 1] < 1e-5)) { st6.X = step6(st6, st6.X); strs.push(stress1(st6, st6.X).s); trail6.push(st6.X); if (trail6.length > 40) trail6.shift(); } else hold6 += 1 / RATE6; }
  let sNow = strs[strs.length - 1]; if (hold6 > 0 && (!best6 || sNow < best6.s - 1e-9)) best6 = { s: sNow, X: st6.X };
  if (autoOn && hold6 > 5) { if (start6 % 3 === 0) { powA = (powA + 1) % 3; start6++; data6(); } else { start6++; begin6(); } }
  let fit = procrustes(st6.X, st6.T, true), done = hold6 > 0, u = done ? easeIO(hold6 / 1.2) : 0, W = Math.min(600, width - 560), H = height - 210, x0 = 40, y0 = 130, U = Math.min(W, H) / 5.4, at = ([a, b]) => [x0 + W / 2 + a * U, y0 + H / 2 - b * U];
  let k = 1 - Math.exp(-secStep() * 10); shown6 = shown6.map((p, i) => { let q = [st6.X[i][0] * (1 - u) + fit.P[i][0] * u, st6.X[i][1] * (1 - u) + fit.P[i][1] * u]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; });
  note(done ? '動かなくなった地図を、本当の配置（うすいカップ）に重ねる' : '点が少しずつ動く：くり返し ' + (strs.length - 1) + ' 回目', x0, y0 - 12, INK, 16); sheetBox(x0, y0, W, H);
  if (!done) for (let i = 0; i < 12; i++) { stroke(...OCHRE, 110); strokeWeight(2); polyline(trail6.map((X) => at(X[i]))); }
  if (done) st6.T.forEach((p, i) => { let q = at(p), r = at(shown6[i]); stroke(...BADC, 170 * u); strokeWeight(2); line(q[0], q[1], r[0], r[1]); drawCup(i, q[0], q[1], 48, 0.28 * u); });
  if (showC) { let c = classic6(st6); procrustes(c, st6.T, true).P.forEach((p, i) => { let q = at(p), t = at(st6.T[i]); stroke(...SLATE); strokeWeight(1.5); dashed(true); line(q[0], q[1], t[0], t[1]); dashed(false); fill(...SLATE); noStroke(); ellipse(q[0], q[1], 10, 10); }); }
  shown6.forEach((p, i) => { let q = at(p); drawCup(i, q[0], q[1], 52); });
  let er = procrustes(classic6(st6), st6.T, true).rms; note('本当の配置とのずれ：順番だけ ' + fmtN(100 * fit.rms, 1) + ' %　／　数をそのまま ' + fmtN(100 * er, 1) + ' %' + (showC ? '（青い点）' : ''), x0 + 14, y0 + H - 14, INK, 14);
  drawShep(x0 + W + 90, 130, width - W - 170, H * 0.54); drawStr6(x0 + W + 90, 130 + H * 0.54 + 88, width - W - 170, H * 0.46 - 88);
  footNote('合成の「ちがいの度合い」= 植えた距離を何乗かしたもの（+ 誤差）。配置によっては、途中の「くぼみ」で止まることもある（だから何回もやり直す）'); drawSelfTest();
}
function classic6(A) { let D = []; for (let i = 0; i < 12; i++) D.push(new Array(12).fill(0)); A.prs.forEach(([i, j], k) => (D[i][j] = D[j][i] = A.d[k])); return classicalMds(D).P; }
function drawShep(x, y, w, h) {            // 横：評価された「ちがい」、縦：地図の距離。階段 = 単調回帰
  let q = stress1(st6, st6.X), md = Math.max(...st6.d), g = { x, y, w, h, x0: 0, x1: md * 1.04, y0: 0, y1: Math.max(...q.d) * 1.08 }; plotAxes(g, '地図の距離（たて）と、下がらない階段', '評価された「ちがい」', [0, md / 2, md], []);
  st6.prs.forEach((p, k) => { let px = gX(g, st6.d[k]), a = gY(g, q.d[k]), b = gY(g, q.dh[k]); stroke(...BADC, 110); strokeWeight(1.2); line(px, a, px, b); noStroke(); fill(...PLUM, 190); ellipse(px, a, 7, 7); });
  stroke(...MOSS); strokeWeight(3); polyline(st6.ord.map((k) => [gX(g, st6.d[k]), gY(g, q.dh[k])]));
}
function drawStr6(x, y, w, h) {
  let g = { x, y, w, h, x0: 0, x1: Math.max(40, strs.length), y0: 0, y1: 0.45 }; plotAxes(g, 'ストレス ' + fmtN(strs[strs.length - 1], 3) + (best6 ? '（いままででいちばん小さい ' + fmtN(best6.s, 3) + '）' : ''), 'くり返しの回数', [0, g.x1 / 2, g.x1], [0, 0.2, 0.4]);
  stroke(...PLUM); strokeWeight(3); polyline(strs.map((v, i) => [gX(g, i), gY(g, v)]));
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3') { powA = +key - 1; data6(); }
  if (key === ' ') { start6++; begin6(); }
  if (key === UP_ARROW) { noise6 = Math.min(1, Math.round((noise6 + 0.1) * 10) / 10); data6(); } if (key === DOWN_ARROW) { noise6 = Math.max(0, Math.round((noise6 - 0.1) * 10) / 10); data6(); }
  if (key === 'c' || key === 'C') showC = !showC;
  if (key === 'a' || key === 'A') { autoOn = !autoOn; hold6 = Math.min(hold6, 1); }
  if (key === 'r' || key === 'R') restart6();
  if (key === 's' || key === 'S') saveCanvas('nonmetric_mds', 'png');
  return false;
}

// やってみよう
// 1. 1・2・3 で目もりを変えても、「順番だけ」の地図はほとんど同じ。C を押して、青い点（数をそのまま使う方法）とくらべよう
// 2. スペースをくり返し押そう。いつも同じストレスで止まる？ 大きいまま止まるときの地図は？
// 3. ↑ で誤差をふやすと、階段はどんな形になる？
// 4. ★ POWS の 3 を 6 にしても、順番は同じ。順番だけの地図は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  rngPush(66); let y = []; for (let i = 0; i < 40; i++) y.push(0.05 * i + randn()); rngPop(); let h = isotonic(y);
  check('単調回帰の答えは下がらず、合計はもとと同じ', h.length === 40 && h.every((v, i) => !i || v >= h[i - 1] - 1e-12) && near(sumOf(h), sumOf(y), 1e-9) && y.some((v, i) => i && v < y[i - 1]));
  check('もう一度かけても変わらない。はじめから下がらない列も変わらない', isotonic(h).every((v, i) => near(v, h[i], 1e-12)) && isotonic([1, 2, 2, 5]).join() === '1,2,2,5');
  let sse = (a) => a.reduce((s, v, i) => s + (v - y[i]) ** 2, 0), ok = true; rngPush(67); for (let t = 0; t < 40; t++) { let z = h.map((v) => v + 0.2 * randn()).sort((a, b) => a - b); if (sse(z) < sse(h) - 1e-9) ok = false; } rngPop(); check('ほかの「下がらない列」40 通りのどれよりも、もとの数に近い', ok);
  let A = makeDis(2, 0.3, 600), down = true, X = randomPlace(3001), s0 = stress1(A, X).s, pv = s0; for (let i = 0; i < 80; i++) { X = step6(A, X); let s = stress1(A, X).s; if (s > pv + 1e-10) down = false; pv = s; } check('ストレスは 80 回のくり返しで 1 度もふえない（' + fmtN(s0, 2) + ' → ' + fmtN(pv, 3) + '）', down && pv < 0.7 * s0);
  let C = [0, 1, 2].map((p) => makeDis(p, 0, 600)), sol = C.map((c) => { let b = null; for (let t = 0; t < 8; t++) { let q = solve6(c, 3001 + t, 60); if (!b || q.s < b.s) b = q; } for (let i = 0; i < 120; i++) b.X = step6(c, b.X); b.s = stress1(c, b.X).s; return b; });
  check('目もりを 0.4 乗・1 乗・3 乗にしても順番は同じなので、地図もまったく同じ', C.every((c) => c.ord.join() === C[0].ord.join()) && sol.every((q) => q.X.every((p, i) => near(p[0], sol[0].X[i][0], 1e-9) && near(p[1], sol[0].X[i][1], 1e-9))));
  let r = procrustes(sol[2].X, C[2].T, true).rms, rc = procrustes(classic6(C[2]), C[2].T, true).rms; check('急な目もりでは、順番だけの地図（ずれ ' + fmtN(100 * r, 1) + ' %）が、数をそのまま使う方法（' + fmtN(100 * rc, 1) + ' %）の半分より正確', r < 0.5 * rc && sol[2].s < 0.02);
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
