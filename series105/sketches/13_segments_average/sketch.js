// ============================================
// 13 平均の人はいない ─ 丸いカップが好きなグループ A と、角ばったカップが好きなグループ B。「理想の形」を全員で平均すると、まん中の形になる。
// でも、そのまん中を理想とする人はほとんどいない。好みの幅がせまいと、まん中はだれにとっても中途半端で、平均の好みの曲線にも谷ができる。
// 2 つの山になるのは、グループの離れぐあいが、曲線の幅（標準偏差）の 2 倍をこえたとき（人数が半分ずつの場合）。それより近ければ、まん中が本当にいちばんよい。
// ← → グループの離れぐあい　↑↓ 好みの幅（心の広さ）　G 人数の割合　P 作る数 1 個／2 個　A 自動　R 最初から　S 画像を保存
// ============================================

const NB13 = 60, WITHIN = 0.35;            // 人数、グループの中での理想の形のばらつき
let sep13 = 3, wid13 = 0.6, share13 = 0.5, two13 = false, people13 = null, clock13 = 0, autoOn = true, res13 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { sep13 = 3; wid13 = 0.6; share13 = 0.5; two13 = false; clock13 = 0; autoOn = true; redo13(); }
function makeIdeals(sep, share, seed) {    // 1 人ずつの理想の形 x（−3 = まるい 〜 +3 = 角ばった）。各グループの平均はちょうど ∓sep/2 にそろえる
  rngPush(seed); let nA = Math.round(NB13 * share), a = []; [[nA, -sep / 2, 0], [NB13 - nA, sep / 2, 1]].forEach(([n, m, g]) => { let z = []; for (let i = 0; i < n; i++) z.push(randn()); let mz = meanOf(z), s = Math.sqrt(varOf(z)); z.forEach((v) => a.push({ x: m + (WITHIN * (v - mz)) / s, g })); }); rngPop(); return a;
}
function like13(x, ideal, w) { return Math.exp((-(x - ideal) * (x - ideal)) / (2 * w * w)); }           // 好み：理想の形で 1、離れると 0 へ
function joy(p, xs, w, g) { let s = 0, n = 0; for (let q of p) if (g === undefined || q.g === g) { s += Math.max(...xs.map((x) => like13(x, q.x, w))); n++; } return s / n; }   // xs の中から、いちばん好きなものをえらんだときの満足の平均
function bestX(p, w, g) { let b = 0, bv = -1; for (let i = -300; i <= 300; i++) { let v = joy(p, [i / 100], w, g); if (v > bv + 1e-12) { bv = v; b = i / 100; } } return b; }
function mixPeaks(sep, s) { let f = (x) => like13(x, -sep / 2, s) + like13(x, sep / 2, s), n = 0; for (let i = -400; i <= 400; i++) { let x = i / 100; if (f(x) > f(x - 0.01) && f(x) > f(x + 0.01)) n++; } return n; }   // 同じ幅の 2 つの山を足したときの、頂上の数
function hills13(p, w) { let v = [], n = 0; for (let i = -40; i <= 40; i++) v.push(joy(p, [i / 10], w)); for (let i = 1; i < 80; i++) if (v[i] > v[i - 1] && v[i] >= v[i + 1] && v[i] > 0.02) n++; return n; }   // 全員の平均の曲線の、頂上の数
function redo13() { let p = makeIdeals(sep13, share13, 1300), m = meanOf(p.map((q) => q.x)), a = bestX(p, wid13, 0), b = bestX(p, wid13, 1), o = bestX(p, wid13); people13 = p; res13 = { m, a, b, o, jm: joy(p, [m], wid13), jo: joy(p, [o], wid13), j2: joy(p, [a, b], wid13), mA: joy(p, [m], wid13, 0), mB: joy(p, [m], wid13, 1), aA: joy(p, [a], wid13, 0), bB: joy(p, [b], wid13, 1), s: Math.sqrt(wid13 * wid13 + WITHIN * WITHIN), pk: hills13(p, wid13) }; }

function draw() {
  hudTitle('平均の人はいない：好みを平均すると、だれも好きでない「まん中」ができる', '← → 離れぐあい（' + fmtN(sep13, 1) + '）　↑↓ 好みの幅（' + fmtN(wid13, 1) + '）　G 人数 A:B = ' + Math.round(share13 * 100) + ':' + Math.round(100 - share13 * 100) + '　P 作る数（' + (two13 ? 2 : 1) + ' 個）　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock13 += secStep(); if (autoOn) { let s = Math.round((2 + 1.6 * Math.cos((clock13 * 2 * Math.PI) / 20)) * 20) / 20; two13 = Math.floor(clock13 / 5) % 2 === 1; if (Math.abs(s - sep13) > 1e-9) { sep13 = s; redo13(); } }
  let r = res13, g = { x: 60, y: 300, w: width - 480, h: height - 470, x0: -3, x1: 3, y0: 0, y1: 1.05 }, cx = [MOSS, PLUM]; drawRow13(g, r); plotAxes(g, '好みの平均（1 = 理想どおり）', '', [], [0, 0.5, 1]); note('← まるい', g.x, g.y + g.h + 92, DIMC, 14); note('角ばった →', g.x + g.w, g.y + g.h + 92, DIMC, 14, RIGHT);
  drawCurve(g, (x) => joy(people13, [x], wid13, 0), MOSS, 2.5, 90); drawCurve(g, (x) => joy(people13, [x], wid13, 1), PLUM, 2.5, 90); drawCurve(g, (x) => joy(people13, [x], wid13), OCHRE, 5, 90); note('グループ A', gX(g, r.a), g.y + 20, MOSS, 14, CENTER); note('グループ B', gX(g, r.b), g.y + (Math.abs(r.a - r.b) < 0.9 ? 40 : 20), PLUM, 14, CENTER);
  for (let p of people13) { noStroke(); fill(...cx[p.g], 130); ellipse(gX(g, p.x), g.y + g.h + 18 + (p.g ? 14 : 0), 9, 9); } note('1 人ずつの理想の形', g.x + 4, g.y + g.h + 62, DIMC, 13);
  (two13 ? [r.a, r.b] : [r.m]).forEach((x) => { stroke(...BADC); strokeWeight(2.4); dashed(true); line(gX(g, x), g.y, gX(g, x), g.y + g.h); dashed(false); let y = joy(people13, [x], wid13); noStroke(); fill(...BADC); ellipse(gX(g, x), gY(g, y), 13, 13); }); note(two13 ? '' : '理想の形の平均', gX(g, r.m) + (two13 ? 0 : 62), g.y + 22 + g.h * 0.12, BADC, 14, CENTER);
  drawSide13(width - 380, 130, 340, r); footNote('合成の好み（この教材で決めた模型）。グループは A・B とだけ呼び、人の属性とは結びつけない。グループを見つける方法はシリーズ61'); drawSelfTest();
}
function morphCup(t, x, y, s, al, hot) {   // t：0 = まるい 〜 1 = 角ばった。なめらかに変わるカップ
  let c = drawingContext, e = 1 - 0.93 * t, N = 30; c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = al; c.setLineDash([]); c.fillStyle = 'rgba(80,66,40,0.16)'; c.beginPath(); c.ellipse(0.03, 0.44, 0.36, 0.05, 0, 0, 7); c.fill();
  c.lineWidth = 0.065; c.strokeStyle = 'rgb(150,112,58)'; c.beginPath(); c.ellipse(0.43, -0.05, 0.13, 0.16, 0, -1.7, 1.7); c.stroke();
  c.beginPath(); c.moveTo(-0.42, -0.36); for (let k = 0; k <= N; k++) { let a = Math.PI - (k / N) * Math.PI, u = Math.cos(a), v = Math.sin(a), px = 0.42 * Math.sign(u) * Math.pow(Math.abs(u), e), py = -0.36 + 0.78 * Math.pow(Math.max(0, v), e); c.lineTo(px, py); } c.closePath(); let g = c.createLinearGradient(-0.42, 0, 0.42, 0); g.addColorStop(0, 'rgb(172,132,70)'); g.addColorStop(0.35, 'rgb(236,206,150)'); g.addColorStop(1, 'rgb(150,108,56)'); c.fillStyle = g; c.fill(); if (hot) { c.lineWidth = 0.03; c.strokeStyle = 'rgb(196,50,40)'; c.stroke(); }
  c.beginPath(); c.ellipse(0, -0.36, 0.42, 0.075, 0, 0, 7); c.fillStyle = 'rgb(108,78,46)'; c.fill(); c.lineWidth = 0.02; c.strokeStyle = 'rgb(240,218,176)'; c.stroke(); c.restore();
}
function drawRow13(g, r) {
  let xs = two13 ? [r.a, r.b] : [r.m]; for (let i = 0; i <= 8; i++) { let x = -2.7 + (5.4 * i) / 8; morphCup(i / 8, gX(g, x), 246, 34 + 36 * joy(people13, [x], wid13), 0.45); } xs.forEach((x) => morphCup(clampv((x + 3) / 6, 0, 1), gX(g, x), 168, 92, 1, true)); note(two13 ? '2 個つくる：それぞれのグループに合わせた形' : '1 個だけつくる：全員の「理想の形」の平均', g.x, 116, BADC, 17);
}
function drawSide13(x, y, w, r) {
  let bar = (n, v, yy, c, s) => { note(n, x + 14, yy, INK, 14); noStroke(); fill(...RULE, 110); rect(x + 14, yy + 8, w - 90, 16, 3); fill(...c); rect(x + 14, yy + 8, (w - 90) * v, 16, 3); note(fmtN(100 * v, 0), x + w - 14, yy + 23, c, 20, RIGHT); };
  sheetBox(x, y, w, 168); note('満足の平均（理想どおりなら 100）', x + 14, y + 24, DIMC, 13); bar('平均の形を 1 個', r.jm, y + 50, BADC); bar('いちばん多くの人に合う 1 個', r.jo, y + 90, OCHRE); bar('グループごとに 2 個', r.j2, y + 130, MOSS);
  sheetBox(x, y + 186, w, 132); note('平均の形は、それぞれのグループにとって', x + 14, y + 210, DIMC, 13); bar('A にとって（自分たちの最適なら ' + fmtN(100 * r.aA, 0) + '）', r.mA, y + 236, MOSS); bar('B にとって（自分たちの最適なら ' + fmtN(100 * r.bB, 0) + '）', r.mB, y + 276, PLUM);
  let q = sep13 / r.s, y2 = y + 352; note('離れぐあい ÷ 曲線の幅 = ' + fmtN(q, 2), x, y2, q > 2 ? BADC : MOSS, 18); para(share13 !== 0.5 ? '人数の多いグループに合わせれば平均点は上がるが、少ないグループは置いていかれる（オレンジの頂上は ' + r.pk + ' つ）' : r.pk > 1 ? '2 をこえると、オレンジの曲線はまん中に谷ができる。平均の形は、2 つの頂上のどちらからも外れた場所' : '2 くらいまでは、オレンジの山は 1 つ。このときは、1 個だけつくるなら、まん中の形が本当によい', x, y2 + 26, w, INK, 14);
  para('「平均をとってよいか」は、分布の形を見てから決める', x, y2 + 104, w, DIMC, 13);
}
function keyPressed() {
  let hand = () => { autoOn = false; redo13(); };
  if (key === RIGHT_ARROW) { sep13 = Math.min(4, Math.round((sep13 + 0.2) * 10) / 10); hand(); } if (key === LEFT_ARROW) { sep13 = Math.max(0, Math.round((sep13 - 0.2) * 10) / 10); hand(); }
  if (key === UP_ARROW) { wid13 = Math.min(2, Math.round((wid13 + 0.1) * 10) / 10); redo13(); } if (key === DOWN_ARROW) { wid13 = Math.max(0.2, Math.round((wid13 - 0.1) * 10) / 10); redo13(); }
  if (key === 'g' || key === 'G') { share13 = share13 === 0.5 ? 0.7 : share13 === 0.7 ? 0.9 : 0.5; redo13(); }
  if (key === 'p' || key === 'P') { two13 = !two13; autoOn = false; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock13 = 0; }
  if (key === 'r' || key === 'R') restart13();
  if (key === 's' || key === 'S') saveCanvas('segments_average', 'png');
  return false;
}

// やってみよう
// 1. ← → で離れぐあいを変え、オレンジの山が 2 つに分かれる瞬間をさがそう。「÷ 曲線の幅」は 2 に近い？
// 2. ↑ で好みの幅を広げると、まん中の形の点数はどうなる？
// 3. G で人数を 90:10 にすると、「平均の形」と「いちばん多くの人に合う形」はどちらに寄る？ 10 % の人は満足する？
// 4. ★ like13 を 1 − 0.1 × (差の 2 乗) に変えると、離れぐあいによらず、まん中がいつもいちばんよくなる。なぜだろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 0.6, p = makeIdeals(3, 0.5, 1300), m = meanOf(p.map((q) => q.x)), a = bestX(p, w, 0), b = bestX(p, w, 1), jm = joy(p, [m], w);
  let mid = p.filter((q) => Math.abs(q.x - m) < 0.5).length; check('理想の形の平均はまん中（0）。その近く（±0.5）を理想とする人は ' + NB13 + ' 人中 ' + mid + ' 人だけ', near(m, 0, 1e-9) && p.length === NB13 && mid <= 3);
  check('まん中の形の満足は、どちらのグループにとっても自分たちの最適よりずっと低い', joy(p, [m], w, 0) < 0.5 * joy(p, [a], w, 0) && joy(p, [m], w, 1) < 0.5 * joy(p, [b], w, 1));
  check('まん中は谷：左右に 0.5 ずらしたほうが、全員の平均の満足も高い', joy(p, [m - 0.5], w) > jm + 0.02 && joy(p, [m + 0.5], w) > jm + 0.02);
  check('2 個つくれば、1 個をどこに置くよりも満足が高い（' + fmtN(100 * joy(p, [a, b], w), 0) + ' > ' + fmtN(100 * joy(p, [bestX(p, w)], w), 0) + '）', joy(p, [a, b], w) > joy(p, [bestX(p, w)], w) + 0.2);
  check('山が 2 つに分かれるのは、離れぐあいが幅の 2 倍をこえたとき（1.9 倍 → 1 つ、2.1 倍 → 2 つ）', mixPeaks(1.9 * 0.7, 0.7) === 1 && mixPeaks(2.1 * 0.7, 0.7) === 2);
  let c = makeIdeals(0.8, 0.5, 1300); check('近いグループどうし（離れぐあい 0.8）なら、まん中が本当にいちばんよい', Math.abs(bestX(c, w)) < 0.15 && joy(c, [0], w) > 0.6);
  let sq = (x) => meanOf(p.map((q) => 1 - 0.1 * (x - q.x) ** 2)), ok = true; for (let i = -300; i <= 300; i += 5) if (sq(i / 100) > sq(m) + 1e-12) ok = false; check('好みが「差の 2 乗」で下がる模型なら、離れぐあいによらず、理想の平均がいちばんよい', ok);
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
