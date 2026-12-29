// ============================================
// 12 1 本のつまみでさがす ─ 6 個のつまみを 1 つずつ合わせるのは大変。そこで、6 個をいっしょに動かす「1 本のつまみ」を作る。
// いまのランプから、ある向きへまっすぐ線を引き、その線の上を 1 本のつまみで動く。いちばんよい所で止めたら、そこから次の線を引く。これを何度かくり返す。
// いまの場所もつまみの上にあるので、正しく選べば、満足は下がらない。くらべるのは線の引き方：でたらめ・つまみ 1 個ずつ・予測（はじめの 4 本はでたらめ、あとは 10 の地図を使う）
// ← → つまみを動かす　スペース ここに決める　1〜3 線の引き方　N 別の評価者　A 自動　R 最初から　S 画像を保存
// ============================================

const NK = 6, TURNS12 = 14, WAY12 = ['予測した向き', 'でたらめな向き', 'つまみ 1 個ずつ'], WCOL = [[255, 200, 116], [158, 190, 212], [226, 124, 88]], KNOB = ['丸み', 'すその広がり', '高さ', '色の深さ', '光のあたたかさ', '明るさ'];
const LEAD12 = 4, TANGLE = 4;              // ★ 予測の前にでたらめで集める本数、好みが強くからむ向きの数（1〜6。つまみどうしの相性）
let way12 = 0, seed12 = 2, run12 = null, pos12 = 0, bench = [[], [], []], bseed = 0, clock12 = 0, autoOn = true, hand12 = false;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { way12 = 0; seed12 = 2; autoOn = true; begin12(); }
function begin12() { run12 = newSearch(seed12, way12); pos12 = 0; clock12 = 0; hand12 = false; }
function taste12(seed) {                   // 合成の評価者：理想の形と、直交する 6 つの向き。そのうち TANGLE 個の向きにうるさい（向きはつまみとななめ = つまみどうしがからむ）
  rngPush(seed * 31 + 77); let c = [], R = []; for (let i = 0; i < NK; i++) c.push(0.15 + 0.7 * rnd()); while (R.length < NK) { let v = c.map(() => randn()); for (let r of R) { let q = 0; v.forEach((a, k) => (q += a * r[k])); v = v.map((a, k) => a - q * r[k]); } let l = Math.hypot(...v); if (l > 0.05) R.push(v.map((q) => q / l)); } rngPop();
  return (u) => { let s = 0; R.forEach((r, i) => { let q = 0; for (let k = 0; k < NK; k++) q += r[k] * (u[k] - c[k]); s += (i < TANGLE ? 3.5 : 0.3) * q * q; }); return Math.exp(-s); };
}
function newSearch(seed, way) { rngPush(seed * 100 + 3); let q = { way, like: taste12(seed), cur: KNOB.map(() => rnd()), xs: [], du: [], n: 0, line: null, trace: [], path: [], rs: 0 }; q.rs = rngState; rngPop(); q.trace.push(q.like(q.cur)); q.path.push(q.cur); drawLine12(q); return q; }
function drawLine12(q) {                   // 次の 1 本：cur から dst へ向かう線の、箱（つまみ 0〜1）からはみ出さない範囲
  rngPush(q.rs); let any = () => KNOB.map(() => rnd()), dst = any();
  if (q.way === 2) { let k = q.n % NK; dst = q.cur.slice(); dst[k] = q.cur[k] < 0.5 ? 1 : 0; } else if (q.way === 0 && q.n >= LEAD12) { let gp = gpPair(q.xs, q.du, 1.5, 0.01), bv = -99; for (let i = 0; i < 140; i++) { let x = i < 50 ? any() : (i < 90 ? q.cur : dst).map((v) => clampv(v + (i < 90 ? 0.25 : 0.12) * randn(), 0, 1)), p = gp.at(x), v = p.mu + 0.5 * p.sd; if (v > bv) { bv = v; dst = x; } } }
  let d = dst.map((v, i) => v - q.cur[i]), len = Math.max(1e-9, Math.hypot(...d)), lo = q.way === 2 ? -0.6 / len : -0.25, hi = q.way === 2 ? 0.6 / len : 1.25; d.forEach((v, i) => { if (Math.abs(v) > 1e-9) { let a = -q.cur[i] / v, b = (1 - q.cur[i]) / v; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); } }); q.line = { d, len, lo: Math.min(lo, 0), hi: Math.max(hi, 0) }; q.rs = rngState; rngPop();
}
function onLine(q, t) { return q.cur.map((v, i) => clampv(v + t * q.line.d[i], 0, 1)); }
function bestStop(q) { let b = 0, bv = q.like(q.cur); for (let i = 0; i <= 40; i++) { let t = q.line.lo + ((q.line.hi - q.line.lo) * i) / 40, v = q.like(onLine(q, t)); if (v > bv) { bv = v; b = t; } } return b; }   // 合成の評価者：41 か所を見て、いちばんよい所（いまの場所もふくむ）
function decide12(q, t) {                  // ここに決めた。「決めた所 > 両はし・少し手前・少し先」を記録して、次の線へ
  let { lo, hi, len } = q.line, i0 = q.xs.length; q.xs.push(onLine(q, t)); for (let s of [lo, hi, t - 0.2 / len, t + 0.2 / len]) if (s >= lo - 1e-9 && s <= hi + 1e-9 && Math.abs(s - t) * len > 0.05) { q.xs.push(onLine(q, s)); q.du.push([i0, q.xs.length - 1]); } q.cur = onLine(q, t); q.n++; q.trace.push(q.like(q.cur)); q.path.push(q.cur); drawLine12(q);
}
function fullRun(seed, way) { let q = newSearch(seed, way); for (let i = 0; i < TURNS12; i++) decide12(q, bestStop(q)); return q.trace; }

function draw() {
  hudTitle('1 本のつまみでさがす', '← → つまみを動かす　スペース ここに決める　1〜3 線の引き方（' + WAY12[way12] + '）　N 別の評価者　A 自動 ' + (autoOn ? '入' : '切') + '　R 最初から　S 画像を保存');
  let q = run12, dt = secStep(), { lo, hi } = q.line; clock12 += dt; if (autoOn) { let T = 1.7, u = clock12 / T, goalT = bestStop(q); pos12 = u < 0.35 ? lo + (hi - lo) * easeIO(u / 0.35) * 1 : u < 0.8 ? hi + (goalT - hi) * easeIO((u - 0.35) / 0.35) : goalT; if (u < 0.12) pos12 = 0 + lo * easeIO(u / 0.12); else if (u < 0.35) pos12 = lo + (hi - lo) * easeIO((u - 0.12) / 0.23); if (u >= 1) { clock12 = 0; if (q.n >= TURNS12) { way12 = (way12 + 1) % 3; if (!way12) seed12++; begin12(); } else decide12(q, goalT); pos12 = 0; } } else if (keyIsPressed && (key === RIGHT_ARROW || key === LEFT_ARROW)) pos12 = clampv(pos12 + (key === RIGHT_ARROW ? 1 : -1) * dt * (hi - lo) * 0.4, lo, hi);
  if (bench[2].length < 60) { bench[bseed % 3].push(fullRun(5000 + Math.floor(bseed / 3), bseed % 3)); bseed++; }
  let w1 = width * 0.54, h1 = height * 0.5; drawStage12(32, 128, w1, h1); drawSlider12(32, 128 + h1 + 50, w1, height - (128 + h1 + 50) - 46); let x = 32 + w1 + 40, w = width - x - 32; drawKnobs12(x, 128, w, 196); drawBench12(x + 30, 372, w - 30, height - 372 - 104); footNote('えらんでいるのは合成の評価者（← → で動かすと、あなたが決める）。好みは、この教材で決めた模型'); drawSelfTest();
}
function drawStage12(x, y, w, h) {
  let q = run12, u = onLine(q, pos12); note((q.n + 1) + ' 本目のつまみ（全部で ' + TURNS12 + ' 本）', x, y - 10, INK, 15); wallBox(x, y, w, h, y + h - 72, () => { drawLamp(lampOfU(u), x + w * 0.42, y + h - 48, h * 0.86); stampLamp(lampOfU(q.cur), x + w * 0.85, y + h - 56, h * 0.4); }); note('決めた形（前回まで）', x + w * 0.85, y + h - 24, INK, 13, CENTER); note('満足 ' + fmtN(q.like(u), 2), x + 18, y + 34, GLOWC, 22); note('前回 ' + fmtN(q.like(q.cur), 2), x + 18, y + 58, DIMC, 14);
}
function drawSlider12(x, y, w, h) {
  let q = run12, { lo, hi } = q.line, X = (t) => x + 44 + ((t - lo) / Math.max(1e-9, hi - lo)) * (w - 88); note('このつまみの上のランプ（6 個のつまみが、いっしょに動く）', x, y - 12, INK, 15); wallBox(x, y, w, h - 58, y + h - 76, () => { for (let i = 0; i < 9; i++) { let t = lo + ((hi - lo) * i) / 8; stampLamp(lampOfU(onLine(q, t)), X(t), y + h - 68, Math.min((w / 9) * 1.0, (h - 76) * 0.95)); } });
  let yy = y + h - 28; stroke(...RIMC); strokeWeight(8); line(X(lo), yy, X(hi), yy); stroke(...BRASSC); strokeWeight(2); line(X(0), yy - 12, X(0), yy + 12); note('いまの場所', clampv(X(0), x + 36, x + w - 36), yy + 26, BRASSC, 12, CENTER); noStroke(); fill(...GLOWC); circle(X(pos12), yy, 24);
}
function drawKnobs12(x, y, w, h) { let q = run12, u = onLine(q, pos12), st = h / 6; note('ほんとうの 6 個のつまみ', x, y - 10, INK, 15); KNOB.forEach((t, k) => { let yy = y + k * st, X = (v) => x + 122 + v * (w - 134); boardBox(x, yy, w, st - 5); note(t, x + 112, yy + st / 2 + 3, INK, 13, RIGHT); stroke(...MISTC, 150); strokeWeight(3); let a = onLine(q, q.line.lo)[k], b = onLine(q, q.line.hi)[k]; line(X(a), yy + st / 2 - 2, X(b), yy + st / 2 - 2); noStroke(); fill(...GLOWC); rect(X(u[k]) - 3, yy + 3, 6, st - 11, 2); }); }
function drawBench12(x, y, w, h) {
  let g = { x, y, w, h, x0: 0, x1: TURNS12, y0: 0.2, y1: 1 }, n = Math.min(...bench.map((b) => b.length)); plotAxes(g, '決めた形の満足（評価者 ' + n + ' 人の平均）', 'つまみを動かした本数 →', [0, 4, 8, 12], [0.4, 0.6, 0.8, 1]); if (n) bench.forEach((b, k) => { let m = b[0].map((v, i) => meanOf(b.slice(0, n).map((r) => r[i]))); stroke(...WCOL[k]); strokeWeight(k === way12 ? 4 : 2); polyline(m.map((v, i) => [gX(g, i), gY(g, v)])); }); stroke(...INK, 130); strokeWeight(1.5); dashed(true); polyline(run12.trace.map((v, i) => [gX(g, i), gY(g, v)])); dashed(false);
  WAY12.forEach((t, k) => note('━ ' + t, x + [0, 128, 270][k], y + h + 52, WCOL[k], 13)); note('┄ いまの 1 人', x, y + h + 72, DIMC, 12);
}
function keyPressed() {
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { let { lo, hi } = run12.line; if (autoOn) pos12 = 0; autoOn = false; pos12 = clampv(pos12 + ((key === RIGHT_ARROW ? 1 : -1) * (hi - lo)) / 40, lo, hi); }
  if (key === ' ') { if (run12.n >= TURNS12) begin12(); else decide12(run12, autoOn ? bestStop(run12) : pos12); pos12 = 0; autoOn = false; }
  if (key >= '1' && key <= '3') { way12 = +key - 1; begin12(); }
  if (key === 'n' || key === 'N') { seed12++; begin12(); }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; clock12 = 0; pos12 = 0; }
  if (key === 'r' || key === 'R') restart12();
  if (key === 's' || key === 'S') saveCanvas('slider_search', 'png');
  return false;
}

// やってみよう
// 1. ← → でつまみを動かし、スペースで決めよう。満足の数字を見ないで、見た目だけで決めるとどうなる？
// 2. 「でたらめな向き」は、はじめのうち意外に強い。なぜ？（線の上のいちばんよい所を、人が見つけてくれるから）
// 3. 「つまみ 1 個ずつ」は、はじめの 6 本が遅い。6 個のうち 1 個しか動かないから？
// 4. ★ TANGLE を 6 にすると、つまみどうしのからみがなくなる。3 つの方法の順番はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let N = 24, M = [0, 1, 2].map((w) => { let r = []; for (let s = 0; s < N; s++) r.push(fullRun(800 + s, w)); return r; }); check('正しく選べば、満足は 1 度も下がらない（3 つの方法 × ' + N + ' 人 × ' + TURNS12 + ' 本）', M.every((r) => r.every((t) => t.length === TURNS12 + 1 && t.every((v, i) => !i || v >= t[i - 1] - 1e-12))));
  let av = (w, a, b) => meanOf(M[w].map((t) => meanOf(t.slice(a, b + 1)))); check('予測した向きは、後半（7〜' + TURNS12 + ' 本目）の平均で、でたらめより上（' + fmtN(av(0, 7, TURNS12), 3) + ' と ' + fmtN(av(1, 7, TURNS12), 3) + '）', av(0, 7, TURNS12) > av(1, 7, TURNS12) + 0.01); check('はじめの ' + LEAD12 + ' 本は、予測とでたらめで同じ線', M[0].every((t, s) => t.slice(0, LEAD12 + 1).every((v, i) => v === M[1][s][i])));
  check('はじめの 3 本では、全部をいっしょに動かすほうが、1 個ずつより早い（' + fmtN(av(1, 1, 3), 2) + ' と ' + fmtN(av(2, 1, 3), 2) + '）', av(1, 1, 3) > av(2, 1, 3) + 0.03);
  let ok = true, box = true; for (let w = 0; w < 3; w++) { let q = newSearch(31 + w, w); for (let i = 0; i < 8; i++) { if (!(q.line.lo <= 0 && q.line.hi >= 0 && q.line.hi > q.line.lo)) ok = false; if (!onLine(q, 0).every((v, k) => v === q.cur[k])) ok = false; for (let t of [q.line.lo, q.line.hi]) if (!q.cur.every((v, k) => { let z = v + t * q.line.d[k]; return z >= -1e-9 && z <= 1 + 1e-9; })) box = false; decide12(q, bestStop(q)); } } check('つまみの上には、いつも「いまの場所」がある', ok); check('つまみのはしまで動かしても、6 個のつまみは 0〜1 の中', box);
  let down = 0; for (let s = 0; s < 20; s++) { let z = newSearch(40 + s, 1), a = z.like(z.cur); decide12(z, z.line.lo); if (z.like(z.cur) < a - 1e-6) down++; } check('よく見ずにはしで決めると、下がることもある（20 回中 ' + down + ' 回）', down > 0 && down < 20);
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
// ---- ガウス過程の道具（なめらかな関数の推定。値と、自信のなさ）
function normPdf(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
function normCdf(z) {                  // 標準正規分布の下側の確率（erfc の近似式。相対誤差 1.2e-7 以下）
  let x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x), q = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z > 0 ? 1 - q / 2 : q / 2;
}
function kernSE(a, b, ell) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.exp(-s / (2 * ell * ell)); }   // 近いデザインほど、好みも似ている（ell = 似ている距離）
function cholOf(A) {                   // 正定値の対称行列 A = L Lᵀ（コレスキー分解）。だめなら null
  let n = A.length, L = A.map((r) => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; if (i === j) { if (!(s > 0)) return null; L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j]; }
  return L;
}
function forwardSub(L, b) { let n = b.length, y = new Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; } return y; }
function backSub(L, y) { let n = y.length, x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; } return x; }
function gpRate(xs, ys, ell, sn, sf) { // 点数のデータから：平均 0 にそろえた y、誤差 sn、好みの高低の大きさ sf
  sf = sf || 1; let m = meanOf(ys), n = xs.length, A = xs.map((a, i) => xs.map((b, j) => sf * sf * kernSE(a, b, ell) + (i === j ? sn * sn + 1e-9 : 0))), L = cholOf(A), al = backSub(L, forwardSub(L, ys.map((v) => v - m)));
  return (x) => { let k = xs.map((a) => sf * sf * kernSE(a, x, ell)), v = forwardSub(L, k), mu = m, s2 = sf * sf; for (let i = 0; i < n; i++) { mu += k[i] * al[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
}
function gpPair(xs, duels, ell, sn) {  // くらべた結果 duels = [勝った番号, 負けた番号] から：P(a が勝つ) = Φ((f(a) − f(b)) / (√2·sn))。ラプラス近似（ニュートン法 + コレスキー分解）
  let c = 1 / (Math.SQRT2 * sn), m = duels.length, kz = (a, b) => c * c * (kernSE(xs[a[0]], xs[b[0]], ell) - kernSE(xs[a[0]], xs[b[1]], ell) - kernSE(xs[a[1]], xs[b[0]], ell) + kernSE(xs[a[1]], xs[b[1]], ell));
  if (!m) return { at: () => ({ mu: 0, sd: 1, s2: 1 }), grad: 0, steps: 0 };
  let Kz = duels.map((a) => duels.map((b) => kz(a, b))), z = new Array(m).fill(0), g = z, sw = z, L = null, it = 0, dif = 1;
  let slope = () => { g = z.map((v) => normPdf(v) / Math.max(1e-300, normCdf(v))); sw = z.map((v, i) => Math.sqrt(Math.max(1e-12, g[i] * (v + g[i])))); L = cholOf(Kz.map((r, i) => r.map((v, j) => sw[i] * v * sw[j] + (i === j ? 1 : 0)))); };
  for (; it < 60 && dif > 1e-10; it++) {
    slope(); let b = z.map((v, i) => sw[i] * sw[i] * v + g[i]), kb = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * b[j]; return s; }), q = backSub(L, forwardSub(L, kb.map((v, i) => sw[i] * v))), a = b.map((v, i) => v - sw[i] * q[i]);
    let nz = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * a[j]; return s; }); dif = Math.max(...nz.map((v, i) => Math.abs(v - z[i]))); z = nz;
  }
  slope(); let kg = Kz.map((r) => { let s = 0; for (let j = 0; j < m; j++) s += r[j] * g[j]; return s; }), grad = Math.max(...kg.map((v, i) => Math.abs(v - z[i])));   // 山の頂上では z = K·(対数尤度の傾き)
  let at = (x) => { let kx = xs.map((p) => kernSE(p, x, ell)), k = duels.map((d) => c * (kx[d[0]] - kx[d[1]])), v = forwardSub(L, k.map((q, i) => q * sw[i])), mu = 0, s2 = 1; for (let i = 0; i < m; i++) { mu += k[i] * g[i]; s2 -= v[i] * v[i]; } return { mu, sd: Math.sqrt(Math.max(0, s2)), s2 }; };
  return { at, grad, steps: it, Kz };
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, ttl, xl, xt, yt) {  // 板・題（左上）・横軸の名前（右下）・目もり
  boardBox(g.x, g.y, g.w, g.h); noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtN(+v.toPrecision(3), 2).replace(/\.?0+$/, '') || '0', gX(g, v), g.y + g.h + 5);
  textAlign(RIGHT, CENTER); for (let v of yt) text(fmtN(+v.toPrecision(3), 2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), g.x - 6, gY(g, v));
  note(ttl, g.x, g.y - 10, INK, 15); note(xl, g.x + g.w, g.y + g.h + 32, DIMC, 13, RIGHT);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }
function drawCurve(g, f, col, sw, n) { let pts = []; n = n || 160; for (let i = 0; i <= n; i++) { let q = g.x0 + ((g.x1 - g.x0) * i) / n; pts.push([gX(g, q), gY(g, f(q))]); } stroke(...col); strokeWeight(sw || 2); polyline(pts); }
function heatCol(t) { t = clampv(t, 0, 1); return t < 0.5 ? mixCol([44, 52, 62], [150, 92, 62], t * 2) : mixCol([150, 92, 62], [255, 214, 138], t * 2 - 1); }   // 低い（夕方の壁の色）→ 高い（あかりの色）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest() { note(selfTestLine(), width - 32, height - 16, selfTestResults.every((r) => r.ok) ? OKC : BADC, 14, RIGHT); }
