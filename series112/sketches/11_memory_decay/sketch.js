// ============================================
// 11 おぼえた手順は薄れる ─ 練習の回数は同じ 5 回。まとめて練習するか、間をあけるか。最後の練習から t 日後に、どれだけ思い出せる？
// 思い出しやすさ B = ln Σ (練習からの日数)^(−d)、思い出せる割合 = 1 ÷ (1 + e^((τ − B)/s))。ACT-R という理論の式の形をまねた模型。
// d がいつも同じなら、最後の練習からの日数でくらべると、間をあける得は出ない（まとめたほうが上）。
// 「まだよく思い出せるうちに練習すると、そのぶんは早く薄れる」という決まり d = a + c·e^(直前の B) を足すと、長い目で見て、間をあけたほうが残る。
// 日数・割合の数は、この教材で決めた模型。あなたの記憶のことではない。
// Z 薄れ方の決まり　← → 時間をずらす　↑↓ 効きの強さ c　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const PLAN11 = [['まとめて（1 時間おき）', [0, 1 / 24, 2 / 24, 3 / 24, 4 / 24]], ['1 日おき', [0, 1, 2, 3, 4]], ['1 週間おき', [0, 7, 14, 21, 28]]];   // ★ 練習する日
const FIX11 = 0.5, BASE11 = 0.2, CAP11 = 1.5;   // ★ 同じ d のときの d、変わるときの a、d の上限
const TAU11 = 0.2, NOISE11 = 0.4;          // ★ 思い出せるかどうかの境目 τ と、ぼやけ s
const COL11 = [[217, 72, 41], [198, 150, 58], [34, 116, 146]], SOON11 = 1 / 1440;   // 1 分より近い練習は、1 分前とみなす
let vary11, gain11, now11, info11;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { vary11 = true; gain11 = 0.2; now11 = 0; renew11(); }
function act11(ts, d, t) { let s = 0; for (let i = 0; i < ts.length; i++) if (ts[i] < t) s += Math.pow(Math.max(SOON11, t - ts[i]), -d[i]); return s > 0 ? Math.log(s) : -Infinity; }   // 時刻 t の思い出しやすさ B
function decays11(ts, vary, c) { let d = []; ts.forEach((t, i) => { let b = act11(ts.slice(0, i), d, t); d.push(vary ? Math.min(CAP11, BASE11 + c * Math.exp(b)) : FIX11); }); return d; }   // 練習ごとの薄れる速さ
function recall11(b) { return 1 / (1 + Math.exp((TAU11 - b) / NOISE11)); }
function renew11() { info11 = PLAN11.map(([name, ts]) => ({ name, ts, d: decays11(ts, vary11, gain11), last: ts[ts.length - 1] })); }
function after11(p, h) { return act11(p.ts, p.d, p.last + h); }                       // 最後の練習から h 日後
function days11(u) { return (1 / 24) * Math.pow(90 * 24, clampv(u, 0, 1)); }         // つまみ 0〜1 → 1 時間〜90 日（対数）
function when11(h) { return h < 0.99 ? fmtN(h * 24, 0) + ' 時間後' : fmtN(h, h < 10 ? 1 : 0) + ' 日後'; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; if (autoOn) { now11 += dt / 10; if (now11 > 1.12) { now11 = 0; vary11 = !vary11; renew11(); } } let h = days11(now11), P = info11.map((p) => recall11(after11(p, h))), top = argMax(P);
  kamiBg(); hudTitle('おぼえた手順は薄れる', 'Z 薄れ方の決まり　← → 時間をずらす　↑↓ 効きの強さ　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 92, w = width - 80, ch = height * 0.4, cw = (w - 40) / 3; info11.forEach((p, i) => note11(x + i * (cw + 20), y, cw, ch, p, i, h, P[i], i === top)); let y2 = y + ch + 24, w2 = width * 0.6; graph11(x, y2, w2, height - y2 - 40, h); side11(x + w2 + 24, y2, width - w2 - 104, height - y2 - 40, h, P); autoBadge(); drawSelfTest();
}
function note11(x, y, w, h, p, i, t, q, best) {   // 手順を書いた紙。思い出せる割合だけ、墨がのこる
  panelBox(x, y, w, h); if (best) { noFill(); stroke(...COL11[i]); strokeWeight(3); rect(x, y, w, h, 12); } say(p.name, x + 18, y + 30, COL11[i], 18); let S = ['ふたを開ける', '紙をそろえる', '向きを決める', '枚数を押す', '緑を押す'], lh = (h - 150) / 5; S.forEach((s, k) => { let a = clampv(q * 1.05 + 0.18 * Math.sin(k * 2.4 + i) * (1 - q) * 2 * q, 0.05, 1), yy = y + 50 + (k + 0.7) * lh; noStroke(); fill(...mixCol([232, 236, 237], COL11[i], a)); ellipse(x + 32, yy - 5, 22, 22); say(k + 1, x + 32, yy, [255, 255, 255], 13, CENTER); say(s, x + 54, yy, mixCol([232, 236, 237], INK, a), 17); });
  say(fmtN(q * 100, 0) + ' %', x + w - 20, y + 74, INK, 30, RIGHT); say('思い出せる', x + w - 20, y + 94, DIMC, 12, RIGHT); let bx = x + 20, bw = w - 40, by = y + h - 56, X = (d) => bx + (d / 36) * bw; stroke(...NAMARI); strokeWeight(1.5); line(bx, by, bx + bw, by); say('練習した日（横は 36 日ぶん）', bx, by - 20, DIMC, 12); p.ts.forEach((d) => { stroke(...COL11[i]); strokeWeight(3); line(X(d), by - 12, X(d), by + 6); }); say('最後の練習から ' + when11(t) + '　B = ' + fmtN(after11(p, t), 2), bx, by + 30, INK, 14);
}
function graph11(x, y, w, h, t) {
  let g = { x: x + 48, y: y + 26, w: w - 60, h: h - 74, x0: Math.log10(1 / 24), x1: Math.log10(90), y0: 0, y1: 1 }, xs = []; for (let k = 0; k <= 100; k++) xs.push(g.x0 + ((g.x1 - g.x0) * k) / 100); plotAxes(g, '最後の練習からの時間（対数めもり）', '思い出せる割合', [], [0, 0.5, 1]); [[1 / 24, '1 時間'], [0.25, '6 時間'], [1, '1 日'], [7, '1 週間'], [30, '30 日'], [90, '90 日']].forEach(([d, s]) => say(s, gX(g, Math.log10(d)), g.y + g.h + 16, DIMC, 12, CENTER)); info11.forEach((p, i) => { drawCurve(g, xs.map((v) => recall11(after11(p, Math.pow(10, v)))), COL11[i], 3, xs); noStroke(); fill(...COL11[i]); ellipse(gX(g, Math.log10(t)), gY(g, recall11(after11(p, t))), 11, 11); }); stroke(...INK); strokeWeight(1.2); line(gX(g, Math.log10(t)), g.y, gX(g, Math.log10(t)), g.y + g.h); legend(g.x + 14, g.y + g.h - 64, info11.map((p, i) => [COL11[i], p.name]));
}
function side11(x, y, w, h, t, P) {
  panelBox(x, y, w, h); let bx = x + 18; say(vary11 ? '決まり：思い出せるうちの練習は、早く薄れる' : '決まり：薄れる速さ d はいつも 0.5', bx, y + 28, SHU, 15); say('練習 1〜5 回目の、薄れる速さ d', bx, y + 56, INK, 14); info11.forEach((p, i) => { let yy = y + 66 + i * 28; say(p.d.map((v) => fmtN(v, 2)).join('　'), bx + 24, yy + 16, INK, 14); noStroke(); fill(...COL11[i]); rect(bx, yy + 4, 14, 14, 3); });
  let b = [1 / 24, 90].map((q) => argMax(info11.map((p) => after11(p, q)))); say('1 時間後の 1 位：' + info11[b[0]].name, bx, y + 172, INK, 14); say('90 日後の 1 位：' + info11[b[1]].name, bx, y + 194, INK, 14); sayBox(vary11 ? '明日だけのためなら、まとめてもよい。長く使う手順なら、間をあける。線が交わるのは、この決まりを足したから。' : 'この決まりだけだと、いつ見ても「まとめて」が上。最後の日からそろえてくらべると、古い練習ほど遠くなるから。', bx, y + 222, w - 36, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('memory_decay', restart11)) return false;
  if (key === 'z' || key === 'Z') vary11 = !vary11; else if (key === LEFT_ARROW) now11 = clampv(now11 - 0.05, 0, 1); else if (key === RIGHT_ARROW) now11 = clampv(now11 + 0.05, 0, 1); else if (key === UP_ARROW) gain11 = Math.min(0.5, +(gain11 + 0.05).toFixed(2)); else if (key === DOWN_ARROW) gain11 = Math.max(0, +(gain11 - 0.05).toFixed(2)); else return false;
  autoOn = false; renew11(); return false;
}

// やってみよう
// 1. Z で決まりを切りかえよう。「間をあけるとよい」は、どちらの決まりから出てくる？
// 2. 「まとめて」と「1 週間おき」の順位が入れかわるのは、最後の練習から何日後？
// 3. ↓ で c を 0 にすると、間をあける得はどうなる？
// 4. ★ PLAN11 に「1 日、3 日、7 日、14 日と間をのばす」を入れて、くらべよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let mk = (v, c) => PLAN11.map(([, ts]) => ({ ts, d: decays11(ts, v, c), last: ts[4] })), F = mk(false, 0), V = mk(true, 0.2), hs = [1 / 24, 0.2, 1, 3, 7, 30, 90]; check('練習しなければ、思い出しやすさは下がりつづける', [...F, ...V].every((p) => hs.every((h, i) => !i || after11(p, h) < after11(p, hs[i - 1])))); check('1 回だけの練習なら、B = −d·ln(日数) と一致', [0.5, 3, 40].every((t) => near(act11([0], [0.5], t), -0.5 * Math.log(t), 1e-12)));
  check('練習を 1 回足すと、思い出しやすさは上がる', hs.every((h) => act11([0, 1, 2], [0.5, 0.5, 0.5], 2 + h) > act11([1, 2], [0.5, 0.5], 2 + h))); check('d が同じなら、最後の練習からそろえると、間をあける得は出ない（いつでも「まとめて」が上）', hs.every((h) => after11(F[0], h) > after11(F[1], h) && after11(F[1], h) > after11(F[2], h)));
  check('決まりを足すと、1 時間後は「まとめて」、30 日後は「1 週間おき」がいちばん', argMax(V.map((p) => after11(p, 1 / 24))) === 0 && argMax(V.map((p) => after11(p, 30))) === 2 && after11(V[2], 30) > after11(V[0], 30) + 0.3); let Z = mk(true, 0); check('効きの強さ c を 0 にすると、間をあける得は消える', hs.every((h) => after11(Z[0], h) > after11(Z[1], h) && after11(Z[1], h) > after11(Z[2], h))); let s = 0; for (let h = 0.05; h < 90; h *= 1.05) if (Math.sign(after11(V[0], h) - after11(V[2], h)) !== Math.sign(after11(V[0], h * 1.05) - after11(V[2], h * 1.05))) s++; check('2 つの線が交わるのは 1 回だけ', s === 1); check('思い出せる割合は 0〜1 で、B = τ のとき 1/2', near(recall11(TAU11), 0.5, 1e-12) && V.every((p) => hs.every((h) => { let q = recall11(after11(p, h)); return q > 0 && q < 1 && p.d.every((v) => v > 0 && v <= CAP11); }))); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
