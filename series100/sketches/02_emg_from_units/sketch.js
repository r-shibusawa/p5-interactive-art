// ============================================
// 02 筋電図ができるまで ─ 表面筋電図は、働いているたくさんの運動単位の MUAP の列を「ただ足した」もの。
// 単位が 1 個なら波の形が見える。数が増えると重なり合って、ざわざわした雑音のような波になる（でも元は決まった形の波の和）。
// 単位どうしは別々の時刻に発火するので、大きさ（RMS）は「それぞれの RMS の 2 乗の和」の平方根に近い。山と谷は打ち消し合うこともある
// 合成信号：標本化 1000 Hz、単位 mV、MUAP は山と谷 1 つずつの二相性（道具の muap）
// ← → 足す単位の数　↑ ↓ 指令の強さ　N 種を変える　スペース 止める／動かす　S 画像を保存
// ============================================

const POOL02 = 120, DUR02 = 8;           // ★ 筋の中の単位の数、記録の長さ [s]
const COUNTS02 = [1, 2, 5, 10, 20, 40, 80, 120];
const SHOW02 = 6;                        // 上に 1 本ずつ見せる単位の数
let ci02 = 5, drive02 = 0.7, seed02 = 2, tNow02 = 1, paused02 = false, rec02 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild02();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function pickUnits02(cnt) {              // 120 個から cnt 個を、大小かたよらないように決まった順で選ぶ（49 とびに回る）
  let a = []; for (let k = 0; k < cnt; k++) a.push((60 + 49 * k) % POOL02); return a;
}
function makeEmg(pool, ids, e, nSamp, seed) {   // { waves: 単位ごとの列, sum: 筋電図 [mV] }
  rngPush(seed); let all = pool.map((u) => spikeTrain(u, () => e, nSamp)); rngPop();   // 選び方によらず、同じ単位は同じ発火
  let waves = ids.map((i) => trainWave(pool[i], all[i], nSamp)), sum = new Float64Array(nSamp);
  for (let w of waves) for (let i = 0; i < nSamp; i++) sum[i] += w[i];
  return { waves, sum, on: ids.filter((i) => all[i].length > 0).length };
}
function kurt02(a) { let s2 = 0, s4 = 0; for (let v of a) { s2 += v * v; s4 += v * v * v * v; } s2 /= a.length; s4 /= a.length; return s2 > 0 ? s4 / (s2 * s2) : 0; }   // とがり具合（正規分布なら 3）
function rebuild02() {
  let pool = makePool(POOL02, 21), ids = pickUnits02(COUNTS02[ci02]);
  rec02 = makeEmg(pool, ids, drive02, DUR02 * FS, seed02); rec02.ids = ids; rec02.pool = pool;
  rec02.rms = rmsOf(rec02.sum); rec02.pw = Math.sqrt(sumOf(rec02.waves.map((w) => rmsOf(w) ** 2))); rec02.ku = kurt02(rec02.sum);
  let sp = powerSpec(rec02.sum, FS); rec02.sp = sp; rec02.mdf = medianFreq(sp);
  rec02.pk = 0; for (let v of rec02.sum) rec02.pk = Math.max(rec02.pk, Math.abs(v));
  rec02.bins = new Array(41).fill(0); if (rec02.rms > 0) for (let v of rec02.sum) { let b = Math.round(20 + v / rec02.rms * 5); if (b >= 0 && b <= 40) rec02.bins[b]++; }
}

function draw() {
  boardBg();
  if (!paused02) tNow02 += Math.min(deltaTime, 50) / 1000 * 0.5;
  let c = COUNTS02[ci02];
  hudTitle('筋電図ができるまで：運動単位の波を足し合わせる', '← → 足す単位の数 = ' + c + ' 個　↑↓ 指令の強さ = ' + fmtN(drive02 * 100, 0) + ' %　N 種 ' + seed02 + '　スペース 止める／動かす　S 画像を保存　（半分の速さで流している）');
  let gx = 90, gw = 760, sp = 1.0, n = Math.min(SHOW02, c), rowH = 48;
  note('1 個ずつの MUAP の列（' + c + ' 個のうち ' + n + ' 個。縦の目盛りは同じ、± 0.4 mV）', gx, 128, DIMC, 13);
  for (let k = 0; k < SHOW02; k++) {
    let g = { x: gx, y: 140 + k * rowH, w: gw, h: rowH - 6, x0: 0, x1: sp, y0: -0.4, y1: 0.4 }; panelBox(g.x, g.y, g.w, g.h);
    if (k < n) { drawStrip(g, rec02.waves[k], FS, tNow02, [SKYC[0], SKYC[1], SKYC[2]], 1.5); noteR('#' + (rec02.ids[k] + 1), gx - 8, g.y + 26, DIMC, 12); if (rateOf(rec02.pool[rec02.ids[k]], drive02) === 0) note('この指令では参加しない', gx + 10, g.y + 26, DIMC, 12); }
  }
  noteC(c > n ? '＋ 残り ' + (c - n) + ' 個　↓ 全部足す' : '↓ 足す', gx + gw / 2, 446, YELC, 14);
  let top = [0.2, 0.5, 1, 2, 4, 6].find((v) => v >= rec02.pk * 1.02) || 8, g = { x: gx, y: 480, w: gw, h: 190, x0: 0, x1: sp, y0: -top, y1: top };
  plotAxes(g, '時間 [s]（1 秒ぶん）', '足したもの = 表面筋電図 [mV]', [0, 0.2, 0.4, 0.6, 0.8, 1], [-top, 0, top]);
  drawStrip(g, rec02.sum, FS, tNow02, ORGC, 1.6);
  // ---- 右：振幅の分布とスペクトル
  let g2 = { x: 930, y: 150, w: 300, h: 180, x0: -4, x1: 4, y0: 0, y1: 0.6 }, tot = Math.max(1, sumOf(rec02.bins));
  plotAxes(g2, '値 ÷ RMS', '値の分布（灰色 = 正規分布）', [-4, -2, 0, 2, 4], []);
  noStroke(); fill(ORGC[0], ORGC[1], ORGC[2], 150);
  for (let b = 0; b <= 40; b++) { let xv = (b - 20) / 5, h = Math.min(0.6, rec02.bins[b] / tot / 0.2) / 0.6 * g2.h; rect(gX(g2, xv) - 3, g2.y + g2.h - h, 6, h); }
  drawFn(g2, (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), DIMC, 1.5, 100);
  note('とがり具合 ' + fmtN(rec02.ku, 1) + '（正規分布は 3）', 930, 386, INK, 14);
  let pm = Math.max(1e-30, ...rec02.sp.p), g3 = { x: 930, y: 440, w: 300, h: 140, x0: 0, x1: 500, y0: 0, y1: 1.05 };
  plotAxes(g3, '周波数 [Hz]', 'パワースペクトル', [0, 100, 200, 300, 400, 500], []);
  drawCurve(g3, Array.from(rec02.sp.p, (v) => v / pm), GRNC, 2, Array.from(rec02.sp.p, (v, k) => k * rec02.sp.df));
  note('中央周波数 ' + fmtN(rec02.mdf, 0) + ' Hz', 930, 636, GRNC, 14);
  note('RMS ' + fmtN(rec02.rms, 3) + ' mV', 930, 664, INK, 15); note('1 個ずつの RMS² の和の平方根 ' + fmtN(rec02.pw, 3) + ' mV', 930, 688, DIMC, 13);
  note('働いている単位 ' + rec02.on + ' / ' + c, 930, 710, DIMC, 13);
  toyNote(); drawSelfTest();
}

function keyPressed() {
  let old = ci02 + ',' + drive02 + ',' + seed02;
  if (key === RIGHT_ARROW) ci02 = Math.min(COUNTS02.length - 1, ci02 + 1);
  if (key === LEFT_ARROW) ci02 = Math.max(0, ci02 - 1);
  if (key === UP_ARROW) drive02 = Math.min(1, +(drive02 + 0.1).toFixed(1));
  if (key === DOWN_ARROW) drive02 = Math.max(0.1, +(drive02 - 0.1).toFixed(1));
  if (key === 'n' || key === 'N') seed02 = seed02 % 9 + 1;
  if (key === ' ') paused02 = !paused02;
  if (key === 's' || key === 'S') saveCanvas('emg_from_units', 'png');
  if (old !== ci02 + ',' + drive02 + ',' + seed02) rebuild02();
  return false;
}

// やってみよう
// 1. ← で 1 個にして、→ で増やそう。何個くらいで「1 つずつの波」が見分けられなくなる？
// 2. 単位を 4 倍（20 → 80 個）にすると、RMS は 4 倍になる？（右下の数字と平方根に注目）
// 3. 筋電図の波が 0 の瞬間、筋は休んでいる？（山と谷の打ち消し合い）
// 4. ★ 道具の makePool の wid を 2 倍にすると、スペクトルの山はどちらへ動く？（07 の疲労につながる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pool = makePool(POOL02, 21), n = 4000, all = pickUnits02(POOL02), r = makeEmg(pool, all, 0.7, n, 2);
  check('120 個の選び方に重なりがない', new Set(all).size === POOL02);
  let worst = 0; for (let i = 0; i < n; i += 7) { let s = 0; for (let w of r.waves) s += w[i]; worst = Math.max(worst, Math.abs(s - r.sum[i])); }
  check('MUAP の列の和 = 筋電図（標本ごとに 1e-12 以内）', worst < 1e-12 && rmsOf(r.sum) > 0.1);
  let lv = [0.1, 0.3, 0.5, 0.7, 0.9].map((e) => rmsOf(makeEmg(pool, all, e, n, 2).sum)), mono = true; for (let k = 1; k < 5; k++) if (!(lv[k] > lv[k - 1] * 1.05)) mono = false;
  check('指令を強くすると RMS が大きくなる（5 段：' + lv.map((v) => fmtN(v, 2)).join(' < ') + ' mV）', mono);
  let pw = Math.sqrt(sumOf(r.waves.map((w) => rmsOf(w) ** 2)));
  check('別々に発火するので、和の RMS ≒ RMS² の和の平方根（比 ' + fmtN(rmsOf(r.sum) / pw, 3) + '、1 ± 0.12）', near(rmsOf(r.sum) / pw, 1, 0.12));
  let one = makeEmg(pool, pickUnits02(1), 0.15, 2 * n, 2);   // 指令 15 %：ゆっくり発火する 1 個
  check('ゆっくり発火する 1 個ならとがった分布（' + fmtN(kurt02(one.sum), 0) + '）、120 個なら正規分布（3）に近い（' + fmtN(kurt02(r.sum), 1) + '）', kurt02(one.sum) > 6 && kurt02(r.sum) < 5 && kurt02(r.sum) > 2.3);
  let u = pool[60], tb = muapTable(u), hi = Math.max(...tb), area = sumOf(tb);
  check('MUAP は山と谷が 1 つずつで、面積 0', Math.abs(area) < 1e-9 && hi > 0.9 * u.amp && hi <= u.amp + 1e-12);
  let md = medianFreq(powerSpec(r.sum, FS)); check('中央周波数 ' + fmtN(md, 0) + ' Hz は表面筋電図の帯域（20〜500 Hz）の中', md > 40 && md < 200);
  check('同じ種 → 同じ波、ちがう種 → ちがう波', valHash(makeEmg(pool, all, 0.7, 1000, 2).sum) === valHash(makeEmg(pool, all, 0.7, 1000, 2).sum) && valHash(makeEmg(pool, all, 0.7, 1000, 3).sum) !== valHash(makeEmg(pool, all, 0.7, 1000, 2).sum));
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function boardBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- FFT（基数 2）
function fftRadix2(re, im) {           // その場で書きかえる FFT。長さは 2 のべき
  let n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    let ang = -2 * Math.PI / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      let wr = Math.cos(ang * k), wi = Math.sin(ang * k), a = i + k, b = a + len / 2;
      let xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 運動単位の道具（模型）：番号 i = 0（小さい）〜 n − 1（大きい）。指令の強さ e は 0〜1
// 参加するしきい値、単収縮の大きさ、MUAP の大きさは、番号とともに指数関数で大きくなる。大きい単位ほど数が少ない、を表す決まった形
const FS = 1000;                         // 標本化周波数 [Hz]
const THR_LO = 0.02, THR_HI = 0.60;      // ★ いちばん小さい／大きい単位が参加する指令の強さ
const RATE_MIN = 8, RATE_MAX = 35, RATE_GAIN = 45;   // ★ 参加した直後の発火 [回/s]、上限、指令 1 あたりの増え方
const ISI_CV = 0.15;                     // ★ 発火の間隔のばらつき（標準偏差 ÷ 平均）
function makePool(n, seed) {             // n 個の運動単位の表
  rngPush(seed); let out = [];
  for (let i = 0; i < n; i++) {
    let q = n > 1 ? i / (n - 1) : 0;
    out.push({
      thr: THR_LO * Math.pow(THR_HI / THR_LO, q),              // 参加する指令の強さ
      tw: 5 * Math.pow(40, q),                                 // 単収縮の山の力 [mN]（5〜200）
      tc: 0.090 * Math.pow(1 / 3, q),                          // 山までの時間 [s]（小さい単位は遅い 90 ms、大きい単位は速い 30 ms）
      amp: 0.03 * Math.pow(12, q) * (0.8 + 0.4 * rnd()),       // MUAP の高さ [mV]（電極までの距離のちがいで ± 20 %）
      wid: 0.0016 + 0.0010 * rnd(),                            // MUAP の幅 [s]（山と谷が ± wid の位置）
      sgn: rnd() < 0.5 ? 1 : -1,                               // 山が先か、谷が先か
    });
  }
  rngPop(); return out;
}
function rateOf(u, e) { return e < u.thr ? 0 : Math.min(RATE_MAX, RATE_MIN + RATE_GAIN * (e - u.thr)); }   // 指令 e での発火 [回/s]
function muap(u, t) {                    // MUAP の形 [mV]：山と谷が 1 つずつの二相性の波（ガウス関数の微分）。面積は 0
  let z = t / u.wid; return -u.sgn * u.amp * z * Math.exp(0.5 - 0.5 * z * z);
}
function muapTable(u) { let m = Math.ceil(5 * u.wid * FS), a = []; for (let k = -m; k <= m; k++) a.push(muap(u, k / FS)); return a; }   // まん中が t = 0
function spikeTrain(u, driveFn, nSamp) { // 発火した標本の番号の列。「発火の速さ」を足していき、1（± ばらつき）に届いたら発火
  let out = [], ph = rnd(), nxt = 1;
  for (let i = 0; i < nSamp; i++) {
    let r = rateOf(u, driveFn(i / FS)); ph += r / FS;
    if (ph >= nxt) { out.push(i); ph -= nxt; nxt = 1 + ISI_CV * clampv(randn(), -3, 3); }
  }
  return out;
}
function trainWave(u, spikes, nSamp) {   // 1 つの単位の MUAP の列 [mV]
  let y = new Float64Array(nSamp), tb = muapTable(u), m = (tb.length - 1) / 2;
  for (let s of spikes) for (let k = 0; k < tb.length; k++) { let i = s + k - m; if (i >= 0 && i < nSamp) y[i] += tb[k]; }
  return y;
}
function rmsOf(a, i0, i1) { i0 = i0 || 0; i1 = i1 === undefined ? a.length : i1; let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return i1 > i0 ? Math.sqrt(s / (i1 - i0)) : 0; }
// ---- パワースペクトル（ハン窓、256 点、半分ずつ重ねて平均）と、中央周波数（パワーを左右半分ずつに分ける周波数）
function powerSpec(x, fs) {
  let nw = 256, p = new Float64Array(nw / 2 + 1), cnt = 0;
  for (let i0 = 0; i0 + nw <= x.length; i0 += nw / 2) {
    let re = new Float64Array(nw), im = new Float64Array(nw);
    for (let i = 0; i < nw; i++) re[i] = x[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / nw));
    fftRadix2(re, im); for (let k = 0; k <= nw / 2; k++) p[k] += re[k] * re[k] + im[k] * im[k]; cnt++;
  }
  for (let k = 0; k < p.length; k++) p[k] /= Math.max(1, cnt);
  return { p, df: fs / nw };
}
function medianFreq(sp) {
  let tot = sumOf(sp.p), c = 0; if (!(tot > 0)) return 0;
  for (let k = 0; k < sp.p.length; k++) { if (c + sp.p[k] >= tot / 2) return (k - 0.5 + (tot / 2 - c) / sp.p[k]) * sp.df; c += sp.p[k]; }
  return 0;
}
