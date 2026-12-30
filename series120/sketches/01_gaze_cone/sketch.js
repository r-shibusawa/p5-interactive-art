// ============================================
// 01 どこを見ている？ ─ 上から見た机。ロボットは、相手の首の向きと黒目の向きをはかり（どちらも少しずれる）、見ている物を当てる。
// この教材で決めた模型：遠くへ目を向けるとき、向きの 60 % を首が、40 % を目が受けもつ。はかった首 = 0.6θ + ずれ、目 = 0.4θ + ずれ（ずれは正規分布）。
// 2 つを、たしかさに合わせてまぜると、足すだけより、かならず同じかよくなる。首しか見えないときは、もっと広がる。同じ向きに重なった物は、角度だけでは分けられない。
// ← → ずれの大きさ　↑↓ 物の数　E 目が見えない・見える　N 並べ直す　物をクリック：見る物　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const HEAD01 = 0.6;                      // ★ 首が受けもつ割合（残りは目）
const DEG01 = Math.PI / 180, SPAN01 = 60; // 物を置く向きの範囲（度。正面から左右に）
let err01, count01, eyes01, seed01, items01, aim01, seen01, post01, clock01, look01, log01, table01;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { err01 = 6; count01 = 7; eyes01 = true; seed01 = 3; look01 = 0; aim01 = 2; seedRng(121); fresh01(); }
function fresh01() { items01 = place01(seed01, count01); aim01 = aim01 % count01; log01 = []; table01 = null; glance01(); }

// ---- 物を置く：向き（度）と遠さ。近すぎる 2 つは、置き直す
function place01(seed, n) {
  rngPush(seed * 131 + n); let out = [];
  for (let k = 0; k < 400 && out.length < n; k++) { let q = { deg: rndRange(-SPAN01, SPAN01), far: rndRange(0.42, 1), kind: rndInt(4), tint: rndInt(4) }; if (out.every((o) => Math.hypot(o.far * Math.sin(o.deg * DEG01) - q.far * Math.sin(q.deg * DEG01), o.far * Math.cos(o.deg * DEG01) - q.far * Math.cos(q.deg * DEG01)) > 0.15)) out.push(q); }
  rngPop(); return out;
}
function measure01(deg, err) { return { head: HEAD01 * deg + err * randn(), eye: (1 - HEAD01) * deg + err * 0.7 * randn() }; }   // 首と目を 1 回はかる（目のずれは首の 0.7 倍）
function mixture01(m, err, eyes) {       // はかった 2 つから、向きの見当（まん中と広がり）を作る
  let a = HEAD01 / err, b = eyes ? (1 - HEAD01) / (0.7 * err) : 0, w = a * a + b * b; return { deg: (a * (m.head / err) + b * (m.eye / (0.7 * err))) / w, sd: 1 / Math.sqrt(w) };
}
function posterior01(list, g) { let e = list.map((o) => -((o.deg - g.deg) ** 2) / (2 * g.sd * g.sd)), top = Math.max(...e), p = e.map((v) => Math.exp(v - top)), t = sumOf(p); return p.map((v) => v / t); }   // 物ごとの確率
function accuracy01(seed, n, err, eyes, tries) {   // くじで、いちばんありそうな物が当たる割合
  let list = place01(seed, n), ok = 0; rngPush(991); for (let i = 0; i < tries; i++) { let k = i % n, m = measure01(list[k].deg, err); if (argMax(posterior01(list, mixture01(m, err, eyes))) === k) ok++; } rngPop(); return ok / tries;
}
function glance01() { clock01 = 0; seen01 = measure01(items01[aim01].deg, err01); post01 = posterior01(items01, mixture01(seen01, err01, eyes01)); log01.push(argMax(post01) === aim01 ? 1 : 0); if (log01.length > 200) log01.shift(); }

function draw() {
  let dt = frameSec(); clock01 += dt; look01 += (items01[aim01].deg - look01) * (1 - Math.exp(-dt * 7)); if (clock01 > 2) { if (autoOn) aim01 = (aim01 + 1 + rndInt(count01 - 1)) % count01; glance01(); }
  if (!table01) { table01 = { err: [], n: [] }; } if (table01.err.length < 9) { let e = 2 + table01.err.length * 2; table01.err.push([e, accuracy01(seed01, count01, e, true, 700), accuracy01(seed01, count01, e, false, 700)]); } else if (table01.n.length < 6) { let n = 2 + table01.n.length * 2, s = 0; for (let q = 1; q <= 6; q++) s += accuracy01(q, n, err01, eyes01, 240) / 6; table01.n.push([n, s]); }
  printBg(); hudTitle('どこを見ている？', '← → ずれの大きさ　↑↓ 物の数　E 目が見えない・見える　N 並べ直す　物をクリック：見る物　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.56), H = height - 124; desk01(30, 84, W, H); board01(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
let spots01 = [];
function desk01(x, y, w, h) {
  theater(x, y, w, h, 0.02); let ox = x + w / 2, oy = y + h - 84, R = Math.min(h - 170, w * 0.5), g = mixture01(seen01, err01, eyes01), at = (deg, r) => [ox + r * Math.sin(deg * DEG01), oy - r * Math.cos(deg * DEG01)], on = smooth01((clock01 - 0.5) / 0.4);
  let fan = (deg, sd, col, a) => { noStroke(); fill(...col, a); beginShape(); vertex(ox, oy); for (let i = -10; i <= 10; i++) vertex(...at(deg + (sd * i) / 10, R * 1.1)); endShape(CLOSE); };
  fan(g.deg, 2 * g.sd, MINT, 46 * on); fan(g.deg, g.sd, MINT, 76 * on); stroke(...MINT, 255 * on); strokeWeight(3); line(ox, oy, ...at(g.deg, R * 1.1)); stroke(...SPOT, 190); strokeWeight(2); drawingContext.setLineDash([7, 7]); line(ox, oy, ...at(look01, items01[aim01].far * R)); drawingContext.setLineDash([]);
  let cols = [SPOT, ROSE, SORA, [236, 226, 206]]; spots01 = items01.map((o, i) => { let p = at(o.deg, o.far * R), v = post01[i] * on; if (v > 0.02) glow(p[0], p[1], 26 + 34 * v, MINT, 0.85 * v); if (i === aim01) { noFill(); stroke(...SPOT); strokeWeight(3); ellipse(p[0], p[1], 50, 50); } toy(o.kind, p[0], p[1], 15, cols[o.tint]); if (v > 0.04) { noStroke(); fill(...KAMI); rect(p[0] - 21, p[1] + 26, 42, 20, 10); say(Math.round(v * 100) + ' %', p[0], p[1] + 41, INK, 13, CENTER); } return p; });
  headTop(ox, oy, 30, (HEAD01 * look01 - 90) * DEG01, (look01 - 90) * DEG01, SPOT); if (!eyes01) { push(); translate(ox, oy); rotate((HEAD01 * look01 - 90) * DEG01); noStroke(); fill(...INK); rect(8, -27, 20, 54, 9); pop(); }
  let ok = argMax(post01) === aim01; say('黄色い線と輪：ほんとうに見ている物　ミント：ロボットの見当（こい所に 68 %）', x + w / 2, y + h - 16, KAMI, 13, CENTER); noStroke(); fill(...(ok ? [206, 238, 224] : [250, 214, 206]), 255 * on); rect(x + w - 190, y + 46, 132, 32, 16); if (on > 0.5) say(ok ? '当たり' : 'はずれ', x + w - 124, y + 68, INK, 16, CENTER);
}
function board01(x, y, w, h) {
  let g = mixture01(seen01, err01, eyes01); sheet(x, y, w, h, 'はかった向きと、見当'); let X = x + 16, row = (n, v, k) => { say(n, X, y + 52 + k * 24, DIMC, 14); say(v, x + w - 16, y + 52 + k * 24, INK, 14, RIGHT); };
  row('首の向き（60 % を受けもつ）', fmtN(seen01.head, 1) + ' 度', 0); row('目の向き（40 % を受けもつ）', eyes01 ? fmtN(seen01.eye, 1) + ' 度' : '見えない', 1); row('まぜた見当', fmtN(g.deg, 1) + ' ± ' + fmtN(g.sd, 1) + ' 度', 2); row('ほんとうの向き', fmtN(items01[aim01].deg, 1) + ' 度', 3);
  let ph = (h - 330) / 2, a = { x: x + 50, y: y + 172, w: w - 70, h: ph, x0: 2, x1: 18, y0: 0, y1: 1 }, b = { x: x + 50, y: y + 172 + ph + 72, w: w - 70, h: ph, x0: 2, x1: 12, y0: 0, y1: 1 };
  plotAxes(a, 'ずれの大きさ（度）', '当たる割合（いまの並び）', [2, 6, 10, 14, 18], [0, 0.5, 1]); drawCurve(a, table01.err.map((r) => r[1]), MINTD, 3, table01.err.map((r) => r[0])); drawCurve(a, table01.err.map((r) => r[2]), ROSE, 3, table01.err.map((r) => r[0])); stroke(...SPOTD); strokeWeight(1.5); line(gX(a, err01), a.y, gX(a, err01), a.y + a.h); say('首と目', a.x + 12, a.y + a.h - 30, MINTD, 13); say('首だけ', a.x + 12, a.y + a.h - 12, ROSED, 13);
  plotAxes(b, '物の数', '当たる割合（6 通りの並びの平均）', [2, 4, 6, 8, 10, 12], [0, 0.5, 1]); drawCurve(b, table01.n.map((r) => r[1]), MINTD, 3, table01.n.map((r) => r[0])); for (let r of table01.n) { noStroke(); fill(...MINTD); ellipse(gX(b, r[0]), gY(b, r[1]), 8, 8); }
  say('最近 ' + log01.length + ' 回の当たり ' + Math.round(meanOf(log01) * 100) + ' %　ずれ ' + err01 + ' 度', X, y + h - 14, INK, 14);
}
function mousePressed() { let i = spots01.findIndex((p) => Math.hypot(mouseX - p[0], mouseY - p[1]) < 30); if (i >= 0) { aim01 = i; autoOn = false; glance01(); } return false; }
function keyPressed() {
  if (commonKey('gaze-cone', restart01)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { err01 = clampv(err01 + (key === RIGHT_ARROW ? 1 : -1), 1, 18); table01 = null; log01 = []; glance01(); } else if (key === UP_ARROW || key === DOWN_ARROW) { count01 = clampv(count01 + (key === UP_ARROW ? 1 : -1), 2, 12); fresh01(); }
  else if (key === 'e' || key === 'E') { eyes01 = !eyes01; table01 = null; log01 = []; glance01(); } else if (key === 'n' || key === 'N') { seed01++; fresh01(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. E で目をかくすと、見当の扇はどれだけ広がる？　どの物どうしがまざる？
// 2. 同じ向きに、手前と奥で重なった物を見つけよう。ずれを 1 度にしても、まだ迷う組は？
// 3. ↑ で物をふやしたとき、当たる割合を 80 % にたもつには、ずれを何度まで小さくする？
// 4. ★ HEAD01 を 0.9 にすると（ほとんど首で見る）、目がかくれても困らなくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(41); let one = true, same = true, better = true, list = place01(3, 8);
  for (let i = 0; i < 300; i++) {
    let err = rndRange(1, 15), m = measure01(rndRange(-60, 60), err), eyes = i % 2 === 0, p = posterior01(list, mixture01(m, err, eyes)), q = list.map((o) => Math.exp(-((m.head - HEAD01 * o.deg) ** 2) / (2 * err * err)) * (eyes ? Math.exp(-((m.eye - (1 - HEAD01) * o.deg) ** 2) / (2 * (0.7 * err) ** 2)) : 1)), t = sumOf(q);
    if (!near(sumOf(p), 1, 1e-9)) one = false; if (t > 1e-200 && p.some((v, k) => !near(v, q[k] / t, 1e-7))) same = false; if (mixture01(m, err, true).sd > Math.hypot(err, 0.7 * err) + 1e-12 || mixture01(m, err, true).sd > mixture01(m, err, false).sd) better = false;
  }
  check('物ごとの確率の合計は 1', one); check('まぜた見当からの確率 = 首と目の確率を、物ごとに直接かけた答え', same); check('まぜた見当の広がりは、足すだけ・首だけより大きくならない', better);
  let acc = [2, 5, 9, 14].map((e) => meanOf([1, 2, 3, 4].map((s) => accuracy01(s, 7, e, true, 500)))); check('ずれが大きいほど、当たる割合は下がる', acc.every((v, i) => !i || v < acc[i - 1] - 0.03)); let few = meanOf([1, 2, 3, 4, 5, 6].map((s) => accuracy01(s, 3, 6, true, 300))), many = meanOf([1, 2, 3, 4, 5, 6].map((s) => accuracy01(s, 11, 6, true, 300))); check('物がこみ合うほど、当たりにくい', many < few - 0.1);
  let errs = [], g; for (let i = 0; i < 4000; i++) { g = mixture01(measure01(20, 5), 5, true); errs.push(g.deg - 20); } check('見当のずれのばらつきは、計算した広がりと合う（平均は 0）', near(Math.sqrt(meanOf(errs.map((v) => v * v))), g.sd, 0.05 * g.sd) && Math.abs(meanOf(errs)) < 0.1 * g.sd);
  let twin = [{ deg: 10 }, { deg: 10 }], tp = posterior01(twin, { deg: 12, sd: 0.5 }); check('同じ向きの 2 つは、どんなに正確でも半々', near(tp[0], 0.5, 1e-12)); check('並びを左右さかさまにすると、確率もさかさまになるだけ', posterior01(list, { deg: 9, sd: 6 }).every((v, k) => near(v, posterior01(list.map((o) => ({ deg: -o.deg })), { deg: -9, sd: 6 })[k], 1e-12))); rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
