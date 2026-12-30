// ============================================
// 03 目と体のくい違い ─ 景色は動いているのに体は止まっている。目が見る動きと、耳の奥や足で感じる動きの差がたまっていく、という考え方の模型。
// 差がたまる速さ・さめる速さ・工夫の効き目は、どれもこの教材で決めた模型。乗り物酔いや映像酔いの感じ方は、人により、日により、大きくちがう。
// 工夫：V 動く間だけ、見える範囲をせばめる　F 動かない枠を置く（どちらも、景色の見えやすさと引きかえ）
// 画面の景色はわざと小さく、ゆっくり動かしている。気分がわるくなったら、すぐ画面から目をはなして休む。
// 1〜4 動き方　V せばめる　F 枠　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const WAYS03 = [['自分の足で歩く', '見える動きと、体の動きが合う'], ['棒をたおして進む', '景色だけが進む。体は止まったまま'], ['とびとびに移る', '一瞬で場所が変わる。流れる景色がない'], ['ゆれる船の部屋', '体はゆれるのに、部屋は止まって見える']];
const GAIN03 = 0.02, TAU03 = 90;         // ★ 差がたまる速さ [1/秒]、さめるまでの時間 [秒]（この教材で決めた数）
const CUTV03 = 0.45, CUTF03 = 0.25;      // ★ 見える範囲をせばめる・枠を置くとき、見える動きの効き目が減る割合（この教材で決めた数）
const FAST03 = 12, DT03 = 1 / 60;        // 画面の 1 秒を、模型の 12 秒にする。計算は RK4、刻み（模型の時間で）1/60 秒
let way03 = 1, narrow03 = false, still03 = false, tm03 = 0, mt03 = 0, load03 = 0, hist03 = [], acc03 = 0, clock03 = 0, go03 = 0, end03 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { way03 = 1; narrow03 = false; still03 = false; tm03 = 0; clock03 = 0; go03 = 0; begin03(); }
function begin03() { mt03 = 0; load03 = 0; hist03 = []; acc03 = 0; end03 = WAYS03.map((_, k) => final03(k, narrow03, still03)); }
function bump03(t) { let u = (t % 10) / 10; return u < 0.7 ? smooth01(u / 0.12) - smooth01((u - 0.58) / 0.12) : 0; }   // 7 秒進んで 3 秒止まる（0〜1）
function seen03(k, t) { return k === 0 || k === 1 ? bump03(t) : 0; }                       // 目が見る動き（0〜1）。とびとび・船の部屋では、流れる景色がない
function felt03(k, t) { return k === 0 ? bump03(t) : k === 3 ? 0.5 + 0.35 * Math.sin(t * 0.6) : 0; }   // 体が感じる動き（0〜1）
function weight03(n, f) { return (n ? 1 - CUTV03 : 1) * (f ? 1 - CUTF03 : 1); }             // 工夫をしたときの、見える動きの効き目
function gapOf03(k, t, n, f) { return Math.abs(weight03(n, f) * (seen03(k, t) - felt03(k, t))); }   // くい違い。目と体が合えば 0
function slope03(k, n, f) { return (t, y) => [GAIN03 * gapOf03(k, t, n, f) * (1 - y[0]) - y[0] / TAU03]; }   // たまる − さめる
function final03(k, n, f) { let y = [0], s = slope03(k, n, f); for (let i = 0; i < 1800; i++) y = rk4(s, y, i * 0.1, 0.1); return y[0]; }   // 3 分後の値（刻み 0.1 秒の RK4）

function draw() {
  let dt = frameDt(); tm03 += dt; if (autoOn) { let c0 = Math.floor(clock03 / 9); clock03 += dt; let c1 = Math.floor(clock03 / 9); if (c1 !== c0) { let p = [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0, 0, 0], [2, 0, 0], [3, 0, 0]][c1 % 6]; way03 = p[0]; narrow03 = !!p[1]; still03 = !!p[2]; begin03(); } }
  if (mt03 < 180) { acc03 += dt * FAST03; let s = slope03(way03, narrow03, still03), y = [load03]; while (acc03 >= DT03 && mt03 < 180) { y = rk4(s, y, mt03, DT03); mt03 += DT03; acc03 -= DT03; } load03 = y[0]; hist03.push([mt03, load03]); }
  let vt = tm03, sv = seen03(way03, vt), fv = felt03(way03, vt), wt = weight03(narrow03, still03); go03 += dt * sv * 26; houseBg(); hudTitle('目と体のくい違い', '1〜4 動き方　V せばめる ' + (narrow03 ? '入' : '切') + '　F 枠 ' + (still03 ? '入' : '切') + '　A 自動　R はじめから　S 画像を保存　（気分がわるくなったら、すぐ目をはなして休む）');
  let x = 40, y = 92, w = width * 0.56, h = height - 142; clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, [70, 58, 92], [118, 78, 80]); let px = x + w * 0.27, fy = y + h * 0.86, s = h * 0.62, bob = way03 === 0 ? sv * 5 * Math.abs(Math.sin(vt * 4)) : 0, tl = way03 === 3 ? 0.05 * Math.sin(vt * 0.6) : 0; stroke(...LINEC); strokeWeight(2); line(x, fy + 4, x + w, fy + 4);
    push(); translate(px, fy); rotate(tl); if (way03 === 3) { fill(96, 70, 74); noStroke(); poly([[-s * 0.42, 0], [s * 0.42, 0], [s * 0.3, s * 0.13], [-s * 0.3, s * 0.13]]); } if (way03 === 0) { noStroke(); fill(...MOSS, 150); rect(-s * 0.4, 1, s * 0.8, 9, 4); } stander(0, -bob, s, TERRA, { gear: true, hand: way03 === 1 ? [s * 0.17, -s * 0.5] : [s * 0.12, -s * 0.44] }); if (way03 === 1) { stroke(...INK); strokeWeight(5); let a = 0.5 * sv; line(s * 0.17, -s * 0.48, s * 0.17 + Math.sin(a) * 22, -s * 0.48 - Math.cos(a) * 22); } pop();
    // ---- 頭の中の 2 つの矢印
    let ax = px - 52, ay = y + 56; say('目：見える動き', ax - 60, ay - 12, GLASS, 14); noStroke(); fill(...LINEC); rect(ax - 60, ay, 170, 10, 5); fill(...GLASS); rect(ax - 60, ay, Math.max(10, 170 * sv), 10, 5); say('体：感じる動き', ax - 60, ay + 36, SKYB, 14); fill(...LINEC); noStroke(); rect(ax - 60, ay + 48, 170, 10, 5); fill(...SKYB); rect(ax - 60, ay + 48, Math.max(10, 170 * fv), 10, 5);
    // ---- 小さな窓：見えている景色
    let vw = w * 0.44, vh = h * 0.42, vx = x + w * 0.52, vy = y + 58; say('見えている景色（小さく、ゆっくり）', vx, vy - 14, INK, 14); clipBox(vx, vy, vw, vh, 12, () => view03(vx, vy, vw, vh)); frameBox(vx, vy, vw, vh); say(WAYS03[way03][0], vx, vy + vh + 34, INK, 19); sayBox(WAYS03[way03][1], vx, vy + vh + 58, vw, DIMC, 14);
    let gp = gapOf03(way03, vt, narrow03, still03); say('いまのくい違い', vx, vy + vh + 112, INK, 14); hbar(vx, vy + vh + 122, vw, 14, gp, BADC); say('見える動きの効き目 × ' + fmtN(wt, 2) + '（工夫の模型）', vx, vy + vh + 160, DIMC, 13);
  }); frameBox(x, y, w, h);
  let rx = x + w + 66, rw = width - rx - 36, g = { x: rx, y: 122, w: rw, h: height * 0.32, x0: 0, x1: 180, y0: 0, y1: 0.7 }; plotAxes(g, '時間 [秒]（12 倍の早回し）', 'たまった負担（模型、0〜1）', [0, 60, 120, 180], [0, 0.2, 0.4, 0.6]); drawCurve(g, hist03.map((q) => q[1]), BADC, 3, hist03.map((q) => q[0])); noStroke(); fill(...BADC); circle(gX(g, mt03), gY(g, load03), 11);
  let yy = g.y + g.h + 68; say('3 分後の負担を、動き方でくらべる（いまの工夫で）', rx, yy, INK, 15); WAYS03.forEach((q, k) => { let r = yy + 30 + k * 40; say(k + 1 + ' ' + q[0], rx, r, k === way03 ? GLASS : DIMC, 14); say(fmtN(end03[k], 2), rx + rw, r, INK, 14, RIGHT); hbar(rx, r + 7, rw, 9, end03[k] / 0.7, k === way03 ? BADC : TERRA); });
  if (yy + 206 < height - 40) sayBox('数字はこの教材で決めた模型。感じ方は人と日でちがう。', rx, yy + 198, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function view03(x, y, w, h) {            // 小さな景色：横にゆっくり流れる温室の道。せばめる = まわりを暗く、枠 = 動かない窓わく
  let jump = way03 === 2 ? Math.floor(tm03 / 3.5) * 57 : go03; gradBox(x, y, w, h * 0.62, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.7, y + h * 0.42, h * 0.45, [255, 220, 150], 0.7); gradBox(x, y + h * 0.62, w, h * 0.38, [134, 90, 78], [84, 60, 72]); for (let i = 0; i < 9; i++) { let u = (((i * 97 - jump) % 873) + 873) % 873; potPlant(x + u - 80, y + h * (0.76 + 0.05 * (i % 3)), h * (0.42 + 0.07 * (i % 2)), i % 3, 0); }
  if (narrow03) { let k = seen03(way03, tm03), c = drawingContext, g = c.createRadialGradient(x + w / 2, y + h / 2, h * (0.62 - 0.36 * k), x + w / 2, y + h / 2, h * (1.0 - 0.42 * k)); g.addColorStop(0, 'rgba(20,16,30,0)'); g.addColorStop(1, 'rgba(20,16,30,' + (0.96 * k).toFixed(3) + ')'); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }
  if (still03) { noFill(); stroke(...DUSK); strokeWeight(7); rect(x + w * 0.1, y + h * 0.1, w * 0.8, h * 0.8, 10); line(x + w * 0.5, y + h * 0.1, x + w * 0.5, y + h * 0.9); }
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('visual_vestibular', restart03)) return false;
  if (/^[1-4]$/.test(key)) way03 = +key - 1; else if (key === 'v' || key === 'V') narrow03 = !narrow03; else if (key === 'f' || key === 'F') still03 = !still03; else return false;
  autoOn = false; begin03(); return false;
}

// やってみよう
// 1. 1 と 2 は、見える景色がまったく同じ。負担がちがうのはなぜ？
// 2. 2 で V と F を入れよう。負担はどれだけ減る？ かわりに、何が見えにくくなった？
// 3. 3（とびとび）は負担が小さい。それでも困ることは？（ヒント：いま自分がどこにいるか）
// 4. ★ 船の部屋（4）に、窓を 1 つつけて海を見せるなら、seen03 をどう書きかえる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ts = []; for (let t = 0; t < 40; t += 0.25) ts.push(t); let all = [[false, false], [true, false], [false, true], [true, true]];
  check('目と体が合う（足で歩く）と、くい違いはいつも 0', ts.every((t) => all.every((q) => gapOf03(0, t, ...q) === 0)) && ts.some((t) => seen03(0, t) > 0.9)); check('棒で進む：見える景色は歩くときと同じ、くい違いだけが出る', ts.every((t) => seen03(1, t) === seen03(0, t)) && ts.some((t) => gapOf03(1, t, false, false) > 0.9)); check('くい違いは 0〜1。船の部屋では、見える動きがなくても 0 にならない', [0, 1, 2, 3].every((k) => ts.every((t) => { let v = gapOf03(k, t, false, false); return v >= 0 && v <= 1; })) && ts.every((t) => gapOf03(3, t, false, false) > 0.1));
  let f = all.map((q) => final03(1, ...q)); check('工夫をすると負担は減り、両方ならもっと減る', f[0] > f[1] && f[0] > f[2] && f[1] > f[3] && f[2] > f[3] && f[3] > 0); check('くい違いがなければ、負担は 0 のまま', final03(0, false, false) === 0 && final03(2, false, false) === 0);
  let y = [0], c = 0.6, a = GAIN03 * c + 1 / TAU03; for (let i = 0; i < 1000; i++) y = rk4((t, v) => [GAIN03 * c * (1 - v[0]) - v[0] / TAU03], y, i * 0.1, 0.1); check('一定のくい違いなら、RK4 の答えは式 (G/a)(1 − e^(−a·t)) に合う', near(y[0], ((GAIN03 * c) / a) * (1 - Math.exp(-a * 100)), 1e-8));
  let z = [0.5]; for (let i = 0; i < 900; i++) z = rk4(slope03(0, false, false), z, i * 0.1, 0.1); check('くい違いがなくなると、負担は ' + TAU03 + ' 秒で e^(−1) 倍にさめる', near(z[0], 0.5 * Math.exp(-1), 1e-6)); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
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
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
