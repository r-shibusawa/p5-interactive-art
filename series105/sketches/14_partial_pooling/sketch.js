// ============================================
// 14 少ない回答を信じすぎない（部分プーリング）─ 2 回しか答えていない人の平均が「とても好き」でも、たまたまかもしれない。
// そこで、個人の平均を全体の平均のほうへ縮める：推定 = w × 個人の平均 + (1 − w) × 全体の平均、w = τ² / (τ² + σ²/n)
//   τ：人によるちがいの大きさ、σ：同じ人の答えの 1 回ごとのゆれ、n：その人の回答数。n が多いほど w は 1 に近く、その人自身を信じる
// 何人分も合わせると、縮めたほうが本当の値に近い（1 人ずつ見れば、縮めて遠ざかる人もいる）。
// ← → 人によるちがい τ　↑↓ 答えのゆれ σ　スペース 別の 24 人　E τ・σ を知っている／データから見積もる　A 自動　R 最初から　S 画像を保存
// ============================================

const NP14 = 24, MU14 = 0.6;               // 人数、全体の本当の平均
let tau14 = 0.6, sig14 = 1.2, seed14 = 1, know14 = true, pop14 = null, est14 = null, u14 = 0, clock14 = 0, autoOn = true, tally14 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { tau14 = 0.6; sig14 = 1.2; seed14 = 1; know14 = true; autoOn = true; clear14(); }
function clear14() { tally14 = { n: 0, raw: 0, all: 0, part: 0 }; draw14(); }
function draw14() { rngPush(14000 + seed14); pop14 = makePeople(NP14, tau14, sig14); rngPop(); est14 = pooled(pop14, know14 ? { t2: tau14 * tau14, s2: sig14 * sig14 } : guessVars(pop14)); clock14 = 0; }
function makePeople(n, tau, sig) { let o = []; for (let i = 0; i < n; i++) { let k = [1, 2, 3, 5, 8, 20][i % 6], th = MU14 + tau * randn(), y = []; for (let j = 0; j < k; j++) y.push(th + sig * randn()); o.push({ n: k, th, y, m: meanOf(y) }); } return o; }   // 本当の好み th は、平均 MU14・標準偏差 τ の正規分布から
function weightOf(t2, s2, n) { return t2 / (t2 + s2 / n); }
function pooled(p, v) {                    // 全体の平均は、確かな人ほど重く数える（重み 1/(τ² + σ²/n)）。τ² = 0 なら全員が全体の平均になる
  let W = 0, S = 0; for (let q of p) { let w = 1 / (v.t2 + v.s2 / q.n); W += w; S += w * q.m; } let mu = S / W; return { mu, v, w: p.map((q) => weightOf(v.t2, v.s2, q.n)), e: p.map((q) => { let w = weightOf(v.t2, v.s2, q.n); return w * q.m + (1 - w) * mu; }) };
}
function guessVars(p) {                    // 分散分析から見積もる：σ² = 人の中のばらつき、τ² =（人の間のばらつき − σ²）÷ n0。マイナスになったら 0 とする
  let N = sumOf(p.map((q) => q.n)), k = p.length, g = p.reduce((s, q) => s + q.n * q.m, 0) / N, sw = 0, sb = 0, n2 = 0; for (let q of p) { sb += q.n * (q.m - g) ** 2; n2 += q.n * q.n; for (let v of q.y) sw += (v - q.m) ** 2; }
  let s2 = sw / (N - k), n0 = (N - n2 / N) / (k - 1); return { s2, t2: Math.max(0, (sb / (k - 1) - s2) / n0) };
}
function mse14(p, e) { return p.reduce((s, q, i) => s + (e[i] - q.th) ** 2, 0) / p.length; }

function draw() {
  hudTitle('少ない回答を信じすぎない：個人の平均を、全体の平均のほうへ縮める', '← → 人によるちがい τ（' + fmtN(tau14, 1) + '）　↑↓ 答えのゆれ σ（' + fmtN(sig14, 1) + '）　スペース 別の ' + NP14 + ' 人　E τ・σ を' + (know14 ? '知っている' : 'データから見積もる') + '　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  clock14 += secStep(); u14 = easeIO((clock14 - 1.2) / 1.6); if (autoOn && clock14 > 6.5) { seed14++; if (seed14 % 3 === 0) { let L = [0.6, 1.2, 0.2]; tau14 = L[(Math.max(0, L.indexOf(tau14)) + 1) % 3]; clear14(); } else draw14(); }
  for (let k = 0; k < 4 && tally14.n < 2000; k++) { rngPush(700000 + tally14.n); let p = makePeople(NP14, tau14, sig14); rngPop(); let v = know14 ? { t2: tau14 * tau14, s2: sig14 * sig14 } : guessVars(p), q = pooled(p, v), g = p.reduce((s, z) => s + z.n * z.m, 0) / sumOf(p.map((z) => z.n)); tally14.n++; tally14.raw += mse14(p, p.map((z) => z.m)); tally14.all += mse14(p, p.map(() => g)); tally14.part += mse14(p, q.e); }
  drawSlope(80, 170, Math.min(720, width - 520), height - 290); drawWeight(width - 370, 150, 320, 200); drawMse14(width - 380, 440, 340); footNote('合成の評価データ（目もりは −3〜+3 ほど）。本当の好みを植えてあるので、どちらの推定が近いかがわかる'); drawSelfTest();
}
function sizeCol(n) { return mixCol(OCHRE, MOSS, clampv(Math.log(n) / Math.log(20), 0, 1)); }
function drawSlope(x, y, w, h) {           // 上：個人の平均 → 下：縮めた推定。いちばん下は本当の値
  let g = { x, y, w, h, x0: -2.6, x1: 3.8, y0: 0, y1: 1 }, y1 = y + 46, y2 = y + h * 0.56, y3 = y + h - 40; sheetBox(x, y, w, h); let X = (v) => gX(g, v), mx = X(est14.mu); note('24 人の「丸いカップ、どのくらい好き？」の平均', x, y - 14, INK, 16);
  [['そのままの平均', y1], ['縮めた推定', y2], ['本当の値', y3]].forEach(([s, q]) => { stroke(...RULE); strokeWeight(1); line(x + 8, q, x + w - 8, q); note(s, x + 14, q - 10, DIMC, 13); }); stroke(...SLATE); strokeWeight(2); dashed(true); line(mx, y + 8, mx, y3); dashed(false); note('全体の平均', mx + 8, y + 20, SLATE, 13);
  pop14.forEach((q, i) => { let a = X(q.m), b = X(q.m + (est14.e[i] - q.m) * u14), c = X(q.th), col = sizeCol(q.n), yy = y1 + (y2 - y1) * u14; stroke(...col, 170); strokeWeight(1 + Math.sqrt(q.n) * 0.7); line(a, y1, b, yy); if (u14 > 0.98) { stroke(...col, 60); line(b, y2, c, y3); } noStroke(); fill(...col, 230); ellipse(a, y1, 6 + 3 * Math.sqrt(q.n), 6 + 3 * Math.sqrt(q.n)); ellipse(b, yy, 6 + 3 * Math.sqrt(q.n), 6 + 3 * Math.sqrt(q.n)); if (u14 > 0.98) rect(c - 4, y3 - 4, 8, 8); });
  note('丸の大きさと色 = 回答数（', x + 14, y + h + 24, DIMC, 13); note('● 1 回', x + 176, y + h + 24, OCHRE, 13); note('〜', x + 226, y + h + 24, DIMC, 13); note('● 20 回', x + 246, y + h + 24, MOSS, 13); note('）　回答の少ない人ほど、大きく縮む', x + 304, y + h + 24, DIMC, 13);
}
function drawWeight(x, y, w, h) {
  let g = { x, y, w, h, x0: 0, x1: 21, y0: 0, y1: 1 }, v = est14.v; plotAxes(g, '自分の平均を信じる重み w', '回答数 n', [1, 5, 10, 20], [0, 0.5, 1]); drawCurve(g, (n) => (v.t2 > 0 ? weightOf(v.t2, v.s2, Math.max(0.001, n)) : 0), PLUM, 3, 80); pop14.slice(0, 6).forEach((q, i) => { stroke(...SHEET); strokeWeight(1.5); fill(...sizeCol(q.n)); ellipse(gX(g, q.n), gY(g, est14.w[i]), 13, 13); });
  note('τ = ' + fmtN(Math.sqrt(v.t2), 2) + '、σ = ' + fmtN(Math.sqrt(v.s2), 2) + (know14 ? '' : '（見積もり）'), x + w - 12, y + h - 38, DIMC, 13, RIGHT); note(v.t2 > 0 ? '半分ずつになるのは n = σ²/τ² = ' + fmtN(v.s2 / v.t2, 1) + ' 回' : 'τ = 0 と見積もった：全員同じとみなす', x + w - 12, y + h - 16, PLUM, 13, RIGHT);
}
function drawMse14(x, y, w) {
  let t = tally14, rows = [['そのままの平均', t.raw / t.n, OCHRE], ['全員を同じとみなす', t.all / t.n, SLATE], ['部分プーリング', t.part / t.n, MOSS]], mx = Math.max(...rows.map((r) => r[1])), b = Math.min(...rows.map((r) => r[1])); note('本当の値からの誤差（' + t.n + ' 組の平均）', x, y, INK, 15);
  rows.forEach(([n, v, c], i) => { let yy = y + 18 + i * 52; note(n, x, yy + 14, INK, 14); noStroke(); fill(...c); rect(x, yy + 20, (v / mx) * (w - 70), 18, 3); note(fmtN(v, 3), x + w, yy + 35, v === b ? BADC : INK, 16, RIGHT); });
  let near1 = pop14.filter((q, i) => Math.abs(est14.e[i] - q.th) < Math.abs(q.m - q.th)).length; para('いまの 24 人では、縮めて本当の値に近づいた人は ' + near1 + ' 人、遠ざかった人は ' + (NP14 - near1) + ' 人。全体では得だが、全員が得をするわけではない', x, y + 204, w, INK, 14);
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { tau14 = clampv(Math.round((tau14 + (key === RIGHT_ARROW ? 0.1 : -0.1)) * 10) / 10, 0, 2); autoOn = false; clear14(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { sig14 = clampv(Math.round((sig14 + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0.2, 2.5); autoOn = false; clear14(); }
  if (key === ' ') { seed14++; draw14(); }
  if (key === 'e' || key === 'E') { know14 = !know14; clear14(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock14 = Math.min(clock14, 3); }
  if (key === 'r' || key === 'R') restart14();
  if (key === 's' || key === 'S') saveCanvas('partial_pooling', 'png');
  return false;
}

// やってみよう
// 1. ← で τ を 0.1 に（みんなほとんど同じ）、→ で 2 に（人それぞれ）。どちらの場合に大きく縮む？ なぜ？
// 2. 「全員を同じとみなす」が「そのままの平均」に勝つのは、τ がどのくらいのとき？
// 3. スペースをくり返し押して、縮めたのに遠ざかった人をさがそう。その人はどんな人？
// 4. ★ E でデータから見積もると、誤差はどれくらいふえる？ 人数 NP14 を 6 に減らすと？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true; for (let [t2, s2, n, y, mu] of [[0.36, 1.44, 3, 1.7, 0.6], [1, 0.25, 1, -0.4, 0.2], [0.04, 2, 20, 2, 1]]) { let f = (th) => (y - th) ** 2 / (s2 / n) + (th - mu) ** 2 / t2, b = 0, bv = 1e9; for (let i = -4000; i <= 4000; i++) { let v = f(i / 1000); if (v < bv) { bv = v; b = i / 1000; } } let w = weightOf(t2, s2, n); if (!near(b, w * y + (1 - w) * mu, 0.0011)) ok = false; }
  check('w = τ²/(τ² + σ²/n) で縮めた値は、「データへの合わせやすさ + 全体への近さ」を最小にする値と同じ（0.001 刻みでさがした答えと一致）', ok);
  let ws = [1, 2, 5, 20, 1000].map((n) => weightOf(0.36, 1.44, n)); check('回答数が多いほど w は 1 に近づき、n = σ²/τ² = 4 回でちょうど 0.5', ws.every((w, i) => !i || w > ws[i - 1]) && ws[4] > 0.99 && near(weightOf(0.36, 1.44, 4), 0.5, 1e-12));
  rngPush(141); let r = 0, q = 0, al = 0, th1 = 0, th2 = 0, em = 0, tv = [], sv = []; for (let k = 0; k < 400; k++) { let p = makePeople(NP14, 0.6, 1.2), e = pooled(p, { t2: 0.36, s2: 1.44 }), g = guessVars(p); r += mse14(p, p.map((z) => z.m)) / 400; q += mse14(p, e.e) / 400; al += mse14(p, p.map(() => e.mu)) / 400; em += mse14(p, pooled(p, g).e) / 400; tv.push(g.t2); sv.push(g.s2); } rngPop();
  let ns = [1, 2, 3, 5, 8, 20]; th1 = meanOf(ns.map((n) => 1.44 / n)); th2 = meanOf(ns.map((n) => (0.36 * 1.44) / (n * 0.36 + 1.44)));
  check('縮めた推定の誤差は、そのままの平均よりも、全員同じとみなすよりも小さい（' + fmtN(q, 2) + ' < ' + fmtN(r, 2) + '、' + fmtN(al, 2) + '）', q < 0.7 * r && q < 0.8 * al);
  check('そのままの平均の誤差は式 σ²/n の平均 ' + fmtN(th1, 2) + ' と、縮めた誤差は式 ' + fmtN(th2, 2) + '（+ 全体の平均の誤差ぶん）と合う', Math.abs(r / th1 - 1) < 0.1 && q > 0.95 * th2 && q < 1.2 * th2);
  check('データから見積もった σ²・τ² は、平均すると植えた 1.44・0.36 に近い', Math.abs(meanOf(sv) / 1.44 - 1) < 0.05 && Math.abs(meanOf(tv) / 0.36 - 1) < 0.15);
  check('見積もりで縮めても、そのままの平均より誤差が小さい（' + fmtN(em, 2) + '）', em < 0.75 * r && em >= q - 0.002);
  rngPush(5); let p = makePeople(12, 0, 1), z = pooled(p, { t2: 0, s2: 1 }); rngPop(); check('τ = 0 なら、全員の推定が全体の平均（回答数の重みつき）になる', z.e.every((v) => near(v, p.reduce((s, a) => s + a.n * a.m, 0) / sumOf(p.map((a) => a.n)), 1e-9)) && Math.abs(p[0].m - z.mu) > 0.01);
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
