// ============================================
// 10 スパイク列の統計 ─ 同じ刺激でも、スパイクの時刻は毎回ばらつく。そのばらつき方を数字にする。
// 上：ポアソン過程（どの瞬間も同じ確率 r·dt でスパイクが出る。前のスパイクを覚えていない）
// 下：不応期つき（スパイクのあと t_ref のあいだは出ない。そのあとはポアソン。平均の速さは同じ r にそろえる）
// 発火間隔（ISI）のヒストグラム：ポアソンなら指数分布 r·e^(−r·t)。不応期つきは t_ref だけ右にずれる。
// 変動係数 CV = ISI の標準偏差 / 平均（ポアソンは 1、不応期つきは 1 − r·t_ref）
// ファノ因子 F = 窓の中のスパイク数の分散 / 平均（ポアソンは 1。長い窓では CV² に近づく）
// 乱数は種つき（mulberry32）。信号はすべて、この式から作った合成のスパイク列。
// ↑↓ 平均の速さ r　← → 不応期 t_ref　N 新しい種　S 画像を保存
// ============================================

const NSPK10 = 6000;                     // ★ 1 本の列のスパイクの数
const FANO_WIN10 = 0.1;                  // ★ ファノ因子を数える窓 [s]
const BIN10 = 2, HIST_MAX10 = 100;       // ヒストグラムの幅 [ms] と右はし [ms]
let hz10 = 40, tRef10 = 5, seed10 = 1, tPlay10 = 0;
let pois10, refr10;

function makeTrain(hz, tRefMs, n, seed) {   // n 発のスパイクの時刻 [s]。ISI = t_ref + 指数分布（平均が 1/hz になるように）
  let tRef = tRefMs / 1000, lam = 1 / (1 / hz - tRef), t = 0, times = new Float64Array(n);
  rngPush(seed);
  for (let i = 0; i < n; i++) { t += tRef + rndExp(lam); times[i] = t; }
  rngPop();
  return times;
}
function isiStats(times) {               // ISI の平均 [s]、CV、いちばん短い ISI
  let n = times.length - 1, m = (times[n] - times[0]) / n, s = 0, mn = Infinity;
  for (let i = 0; i < n; i++) { let d = times[i + 1] - times[i]; s += (d - m) * (d - m); if (d < mn) mn = d; }
  return { mean: m, cv: Math.sqrt(s / n) / m, minIsi: mn, n };
}
function fanoFactor(times, win) {        // 長さ win の窓にならべて、スパイク数の分散 / 平均
  let nWin = Math.floor(times[times.length - 1] / win), cnt = new Float64Array(nWin);
  for (let i = 0; i < times.length; i++) { let k = Math.floor(times[i] / win); if (k < nWin) cnt[k]++; }
  let m = 0, v = 0; for (let k = 0; k < nWin; k++) m += cnt[k]; m /= nWin;
  for (let k = 0; k < nWin; k++) v += (cnt[k] - m) * (cnt[k] - m);
  return { fano: v / nWin / m, nWin, mean: m };
}
function isiHistogram(times) {           // 密度 [1/ms]（面積が 1）
  let nb = HIST_MAX10 / BIN10, h = new Float64Array(nb), n = times.length - 1;
  for (let i = 0; i < n; i++) { let k = Math.floor(((times[i + 1] - times[i]) * 1000) / BIN10); if (k < nb) h[k]++; }
  for (let k = 0; k < nb; k++) h[k] /= n * BIN10;
  return h;
}
function isiDensity(tMs, hz, tRefMs) {   // 理論の密度 [1/ms]
  let lam = 1 / (1000 / hz - tRefMs); return tMs < tRefMs ? 0 : lam * Math.exp(-lam * (tMs - tRefMs));
}
function buildTrain(hz, tRefMs, seed) { let times = makeTrain(hz, tRefMs, NSPK10, seed), st = isiStats(times), ff = fanoFactor(times, FANO_WIN10); return { times, cv: st.cv, mean: st.mean, fano: ff.fano, hist: isiHistogram(times), tRef: tRefMs }; }

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function rebuild10() {
  tRef10 = clampv(tRef10, 0, Math.floor(800 / hz10));     // r·t_ref は 0.8 まで
  pois10 = buildTrain(hz10, 0, 1000 + seed10); refr10 = buildTrain(hz10, tRef10, 2000 + seed10); tPlay10 = 0;
}
function firstAfter(times, t) { let lo = 0, hi = times.length; while (lo < hi) { let mid = (lo + hi) >> 1; if (times[mid] < t) lo = mid + 1; else hi = mid; } return lo; }

function draw() {
  darkBg();
  hudTitle('スパイク列の統計：発火間隔のヒストグラム、CV、ファノ因子', '↑↓ 平均の速さ r　← → 不応期 t_ref　N 新しい種　S 画像を保存');
  tPlay10 += 1 / 120; if (tPlay10 > pois10.times[NSPK10 - 1] - 2 || tPlay10 > refr10.times[NSPK10 - 1] - 2) tPlay10 = 0;
  let x = 80, w = width - 400, rowH = (height - 150) / 2, cols = [YEL, CYA], trains = [pois10, refr10];
  let names = ['ポアソン過程（不応期なし）', '不応期つき（t_ref = ' + tRef10 + ' ms）'];
  for (let k = 0; k < 2; k++) {
    let tr = trains[k], y = 104 + k * rowH, col = cols[k];
    note(names[k], x, y + 12, col, 16);
    // ラスター：1.5 秒の窓がゆっくり流れる
    panelBox(x, y + 22, w, 46);
    stroke(...col); strokeWeight(1.5);
    for (let i = firstAfter(tr.times, tPlay10); i < NSPK10 && tr.times[i] < tPlay10 + 1.5; i++) { let sx = x + ((tr.times[i] - tPlay10) / 1.5) * w; line(sx, y + 28, sx, y + 62); }
    note('時間 →（1.5 秒ぶん）', x + w - 130, y + 84, DIMC, 12);
    // ISI のヒストグラム + 理論の曲線
    let g = { x, y: y + 112, w, h: rowH - 172, x0: 0, x1: HIST_MAX10, y0: 0, y1: Math.max(0.05, (hz10 / 1000) * 1.9) };
    plotAxes(g, '発火間隔 ISI [ms]', '割合 [1/ms]', [0, 20, 40, 60, 80, 100], [0, +(g.y1 / 2).toPrecision(2)]);
    noStroke(); fill(col[0], col[1], col[2], 110);
    for (let b = 0; b < tr.hist.length; b++) { let hgt = clampv(tr.hist[b] / g.y1, 0, 1) * g.h; rect(gX(g, b * BIN10) + 0.5, g.y + g.h - hgt, g.w / tr.hist.length - 1, hgt); }
    let xs = [], ys = []; for (let q = 0; q <= 400; q++) { xs.push(q * 0.25); ys.push(isiDensity(q * 0.25, hz10, tr.tRef)); }
    drawCurve(g, ys, INK, 1.5, xs);
    // 数字
    let rx = x + w + 30, ry = y + 40, cvTheory = 1 - (hz10 * tr.tRef) / 1000;
    note('平均の速さ ' + fmtN(1 / tr.mean, 1) + ' Hz', rx, ry, INK, 15);
    note('CV = ' + fmtN(tr.cv, 3), rx, ry + 36, col, 24); note('理論 ' + fmtN(cvTheory, 2), rx + 160, ry + 36, DIMC, 14);
    note('ファノ因子 F = ' + fmtN(tr.fano, 3), rx, ry + 72, col, 20); note('（窓 ' + FANO_WIN10 * 1000 + ' ms。CV² = ' + fmtN(tr.cv * tr.cv, 2) + '）', rx, ry + 94, DIMC, 13);
    note(k === 0 ? 'いちばん多いのは「すぐ次」：' : 't_ref より短い間隔は 1 つもない。', rx, ry + 126, DIMC, 13);
    note(k === 0 ? 'ごく短い間隔ほどよく出る' : 'ばらつきが減り、規則的に近づく', rx, ry + 146, DIMC, 13);
  }
  note('r = ' + hz10 + ' Hz　スパイク ' + NSPK10 + ' 発ずつ　種 ' + seed10 + '　白い線 = 理論の分布　（合成のスパイク列）', 30, height - 14, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { hz10 = clampv(hz10 + 5, 5, 100); rebuild10(); }
  if (key === DOWN_ARROW) { hz10 = clampv(hz10 - 5, 5, 100); rebuild10(); }
  if (key === RIGHT_ARROW) { tRef10 = tRef10 + 1; rebuild10(); }
  if (key === LEFT_ARROW) { tRef10 = tRef10 - 1; rebuild10(); }
  if (key === 'n' || key === 'N') { seed10++; rebuild10(); }
  if (key === 's' || key === 'S') saveCanvas('spike_train_statistics', 'png');
  return false;
}

// やってみよう
// 1. ポアソン過程の CV と F は 1 に近い？ N で種を変えても、だいたい同じ？
// 2. → で不応期を長くすると、CV はどう変わる？ 1 − r·t_ref とくらべよう。ラスターの見た目は？
// 3. ↑ で r を上げると、同じ t_ref でも CV が下がる。なぜ？（間隔のうち、不応期がしめる割合）
// 4. ★ NSPK10 を 200 にすると、CV や F は種ごとにどれくらいばらつく？
// 5. ★ FANO_WIN10 を 0.01 にすると、不応期つきの F は CV² から離れて 1 に近づく。なぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let p = makeTrain(40, 0, 6000, 11), r = makeTrain(40, 5, 6000, 12), sp = isiStats(p), sr = isiStats(r), fp = fanoFactor(p, 0.1), fr = fanoFactor(r, 0.1);
  check('ポアソン列 6000 発：CV = ' + fmtN(sp.cv, 3) + '（1 ± 0.15）', p.length === 6000 && near(sp.cv, 1, 0.15));
  check('ポアソン列：ファノ因子 = ' + fmtN(fp.fano, 3) + '（1 ± 0.15、窓 ' + fp.nWin + ' 個）', fp.nWin > 1000 && near(fp.fano, 1, 0.15));
  check('平均の速さは、どちらの列も 40 Hz（± 5 %）', near(1 / sp.mean, 40, 2) && near(1 / sr.mean, 40, 2));
  check('不応期 5 ms の列：5 ms より短い間隔は 1 つもなく、CV = ' + fmtN(sr.cv, 3) + ' < 1（理論 1 − r·t_ref = 0.8、± 0.05）', sr.minIsi >= 0.005 && sr.cv < 1 && near(sr.cv, 0.8, 0.05));
  check('不応期つきのファノ因子 ' + fmtN(fr.fano, 3) + ' はポアソンより小さく、CV² = 0.64 に近い（± 0.15）', fr.fano < fp.fano && near(fr.fano, 0.64, 0.15));
  let below = 0; for (let i = 0; i < 5999; i++) if (p[i + 1] - p[i] < 0.025) below++;
  check('ポアソンの ISI は指数分布：平均より短い間隔の割合は 1 − 1/e = 0.632（± 0.03）：' + fmtN(below / 5999, 3), near(below / 5999, 1 - Math.exp(-1), 0.03));
  let h = isiHistogram(p), area = 0; for (let v of h) area += v * BIN10;
  check('ヒストグラムの面積は、100 ms までにおさまる割合 1 − e^(−4) = 0.982（± 0.01）', near(area, 1 - Math.exp(-4), 0.01));
  let before = rngState, a = makeTrain(40, 5, 500, 7), b = makeTrain(40, 5, 500, 7), c = makeTrain(40, 5, 500, 8);
  check('同じ種なら同じ列、ちがう種ならちがう列。乱数の位置はテストの前と同じ', intHash([a]) === intHash([b]) && intHash([a]) !== intHash([c]) && rngState === before);
  reportSelfTest();
}

// ==================================================
// ここから下は「神経の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室のオシロスコープ：黄色の波形、水色の補助線、白っぽい文字）
const BGC = [17, 13, 27];                // 背景（暗室）
const INK = [238, 234, 224];             // 文字
const YEL = [255, 214, 64], CYA = [104, 218, 232], MAG = [244, 114, 168], OKC = [126, 224, 150], BADC = [255, 112, 92];
const DIMC = [158, 152, 182], PANEL = [27, 22, 41], LINEC = [66, 58, 92], VIO = [168, 140, 255];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function darkBg() { background(...BGC); }
function meanOf(a) { let s = 0; for (let v of a) s += v; return a.length ? s / a.length : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let v of a) s += (v - m) * (v - m); return a.length ? s / a.length : 0; }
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
function rndExp(lam) { return -Math.log(1 - rnd()) / lam; }   // 指数分布（平均 1/lam）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.01, 1.01) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.01, 1.01) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 110);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(fmtTick(v), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(fmtTick(v), g.x - 5, gY(g, v));
  textAlign(RIGHT, TOP); fill(...INK); textSize(13); text(xl, g.x + g.w, g.y + g.h + 20);
  textAlign(LEFT, BASELINE); text(yl, g.x, g.y - 7);
}
function fmtTick(v) { return String(+v.toPrecision(4)).replace('-', '−'); }
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function hLine(g, v, col, txt) {       // 横の点線（しきい値など）と名前
  stroke(...col); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, v), g.x + g.w, gY(g, v)); drawingContext.setLineDash([]);
  if (txt) { noStroke(); fill(...col); textSize(12); textAlign(RIGHT, BOTTOM); text(txt, g.x + g.w - 4, gY(g, v) - 2); textAlign(LEFT, BASELINE); }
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
