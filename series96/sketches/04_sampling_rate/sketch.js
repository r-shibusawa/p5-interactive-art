// ============================================
// 04 サンプリングの速さ ─ 同じ心電図（模型。式で作るので、どの時刻の値も正確にわかる）を 1000 / 250 / 100 / 50 Hz で取り込む。
// R 波は幅がせまい（山の σ = 11 ms）ので、サンプルの間隔が広いと頂点を取りそこね、高さが低く、時刻もずれて記録される。
// ずれはサンプルが頂点のどこに当たるか（位置 φ）で変わるので、φ を 200 通り動かして平均と最悪を出す。
// fs / 2 より高い周波数は、低い周波数に化ける（折り返し）：60 Hz のハムは fs = 50 Hz では 10 Hz に見える。標本化の基本はシリーズ 5
// 1〜4 サンプリング周波数　H ハム 60 Hz を足す　スペース サンプルの位置を動かす／止める　← → 位置を 1 ms ずらす　S 画像を保存
// ============================================

const FSS04 = [1000, 250, 100, 50];      // ★ えらべるサンプリング周波数（Hz）
const HUMA04 = 0.2, HUMF04 = 60;         // ★ ハムの大きさ（mV）と周波数（Hz）
let fi04 = 2, hum04 = false, run04 = true, phi04 = 0, beats04 = [], stats04 = [], peak04 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  beats04 = beatTimes(4, 72, 0, 1);
  peak04 = truePeak(); stats04 = FSS04.map((f) => peakStats(f, 200));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function truePeak() {                    // 1 拍の式の本当の頂点（R 波）：時刻（秒）と高さ（mV）。1 µs きざみで探す
  let bt = 0, bv = -1; for (let k = -2000; k <= 2000; k++) { let v = ecgBeat(k * 1e-6); if (v > bv) { bv = v; bt = k * 1e-6; } }
  return { t: bt, v: bv };
}
function samplePeak(fs, ph) {            // 位置 ph（秒）からサンプリングしたとき、R 波の近く（± 60 ms）でいちばん大きいサンプル
  let bt = 0, bv = -Infinity, m = Math.ceil(0.06 * fs) + 1;
  for (let k = -m; k <= m; k++) { let t = ph + k / fs, v = ecgBeat(t); if (v > bv) { bv = v; bt = t; } }
  return { t: bt, v: bv };
}
function peakStats(fs, m) {              // 位置を m 通りに変えて、高さの誤差（割合）と時刻の誤差（秒）の平均と最悪
  let tp = truePeak(), o = { hMean: 0, hWorst: 0, tMean: 0, tWorst: 0, count: 0 };
  for (let j = 0; j < m; j++) {
    let s = samplePeak(fs, (j + 0.5) / m / fs), eh = (tp.v - s.v) / tp.v, et = Math.abs(s.t - tp.t);
    o.hMean += eh / m; o.tMean += et / m; o.hWorst = Math.max(o.hWorst, eh); o.tWorst = Math.max(o.tWorst, et); o.count++;
  }
  return o;
}
function aliasHz(f, fs) { return Math.abs(f - fs * Math.round(f / fs)); }   // 周波数 f が、サンプリング周波数 fs で化ける先（0〜fs/2）
function sig04(t) { return ecgAt(t, beats04) + (hum04 ? HUMA04 * Math.sin(2 * Math.PI * HUMF04 * t) : 0); }

function draw() {
  screenBg();
  let fs = FSS04[fi04], dt = 1 / fs;
  hudTitle('サンプリングの速さ：おそいと R 波の頂点を取りそこねる', '1〜4 fs = ' + fs + ' Hz（間隔 ' + fmtN(1000 * dt, 0) + ' ms）　H ハム 60 Hz ' + (hum04 ? 'あり' : 'なし') + '　スペース 位置を動かす／止める　← → 位置 φ = ' + fmtN(1000 * phi04, 1) + ' ms　S 画像を保存　（標本化の基本はシリーズ 5）');
  if (run04) phi04 = (phi04 + deltaTime / 1000 * 0.004) % dt;
  phi04 = clampv(phi04, 0, dt * 0.999999);
  // ---- 左上：3 秒ぶん
  let gA = { x: 70, y: 125, w: 640, h: 150, x0: 0, x1: 3, y0: -0.6, y1: 1.4 };
  plotAxes(gA, '時間（秒）', 'うすい線 = もとの信号（mV）、緑 = fs = ' + fs + ' Hz で取り込んで直線でつないだもの', [0, 1, 2, 3], [-0.5, 0, 0.5, 1]);
  let dense = new Float64Array(6001); for (let i = 0; i <= 6000; i++) dense[i] = sig04(i / 2000);
  drawTrace(gA, dense, DIMC, 1, 0, 6001, 2000, 0);
  let nS = Math.floor((3 - phi04) * fs) + 1, sv = new Float64Array(nS); for (let k = 0; k < nS; k++) sv[k] = sig04(phi04 + k * dt);
  drawTrace(gA, sv, GREEN, 1.5, 0, nS, fs, phi04);
  // ---- 左下：1 拍を拡大
  let tb = beats04[1], gB = { x: 70, y: 345, w: 640, h: 230, x0: -120, x1: 180, y0: -0.6, y1: 1.4 };
  plotAxes(gB, 'R 波の頂点からの時間（ms）', '1 拍を拡大：点 = サンプル。丸で囲んだ点 = 記録される「R 波の頂点」', [-100, -50, 0, 50, 100, 150], [-0.5, 0, 0.5, 1]);
  let xs = [], ys = []; for (let k = 0; k <= 600; k++) { let u = -0.12 + k * 0.0005; xs.push(1000 * u); ys.push(sig04(tb + u)); }
  drawCurve(gB, ys, DIMC, 1.5, xs);
  let k0 = Math.ceil((tb - 0.12 - phi04) * fs), k1 = Math.floor((tb + 0.18 - phi04) * fs), pts = [], best = null;
  for (let k = k0; k <= k1; k++) { let t = phi04 + k * dt, v = sig04(t), p = [gX(gB, 1000 * (t - tb)), gY(gB, v), t, v]; pts.push(p); if (Math.abs(t - tb) <= 0.06 && (!best || v > best[3])) best = p; }
  stroke(...GREEN); strokeWeight(1.5); polyline(pts);
  if (fs <= 250) { noStroke(); fill(...GREEN); for (let p of pts) circle(p[0], p[1], 7); }
  if (best) { stroke(...AMBER); strokeWeight(2); noFill(); circle(best[0], best[1], 16); stroke(AMBER[0], AMBER[1], AMBER[2], 120); strokeWeight(1); line(gB.x, best[1], gB.x + gB.w, best[1]); }
  let tv = hum04 ? null : peak04.v;
  if (best) note('今の位置：記録される R 波 = ' + fmtN(best[3], 3) + ' mV' + (tv ? '（本当は ' + fmtN(tv, 3) + ' mV、' + fmtN((100 * (best[3] - tv)) / tv, 1) + ' %）' : '（ハムこみ）') + '　時刻のずれ ' + fmtN(1000 * (best[2] - tb - peak04.t), 1) + ' ms', 70, 640, AMBER, 14);
  note('1 秒に ' + fs + ' 個。fs / 2 = ' + fs / 2 + ' Hz より高い成分は正しく記録できない', 70, 668, DIMC, 13);
  note('→ 取り込む前に、アナログのローパスで fs / 2 より上を落としておく', 70, 690, DIMC, 13);
  // ---- 右上：誤差の表（位置 200 通り）
  let bx = 780, by = 125; note('R 波の誤差（サンプルの位置 200 通り。ハムなしの心電図で計算）', bx, by - 8, INK, 13);
  panelBox(bx, by, 440, 215);
  note('fs（Hz）', bx + 14, by + 24, DIMC, 12); note('高さ：平均 / 最悪（%）', bx + 96, by + 24, DIMC, 12); note('時刻：平均 / 最悪（ms）', bx + 276, by + 24, DIMC, 12);
  for (let k = 0; k < 4; k++) {
    let y = by + 58 + k * 42, s = stats04[k], c = k === fi04 ? GREEN : INK;
    if (k === fi04) { noStroke(); fill(GREEN[0], GREEN[1], GREEN[2], 28); rect(bx + 4, y - 22, 432, 36, 4); }
    note(String(FSS04[k]), bx + 14, y, c, 15); note('−' + fmtN(100 * s.hMean, 2) + ' / −' + fmtN(100 * s.hWorst, 2), bx + 96, y, c, 14); note(fmtN(1000 * s.tMean, 2) + ' / ' + fmtN(1000 * s.tWorst, 2), bx + 276, y, c, 14);
    noStroke(); fill(...ROSE); rect(bx + 96, y + 8, 160 * clampv(s.hWorst / 0.4, 0, 1), 4);
  }
  // ---- 右下：折り返し
  let al = aliasHz(HUMF04, fs), gC = { x: 780, y: 420, w: 440, h: 150, x0: 0, x1: 200, y0: -1.3, y1: 1.3 };
  plotAxes(gC, '時間（ms）', '折り返し：60 Hz の正弦波（うすい線）を fs = ' + fs + ' Hz で取り込むと', [0, 50, 100, 150, 200], [-1, 0, 1]);
  let hx = [], hy = []; for (let k = 0; k <= 400; k++) { hx.push(k * 0.5); hy.push(Math.sin(2 * Math.PI * HUMF04 * k * 0.0005)); }
  drawCurve(gC, hy, DIMC, 1, hx);
  let ap = []; for (let k = 0; k * dt <= 0.2 + 1e-9; k++) ap.push([gX(gC, 1000 * k * dt), gY(gC, Math.sin(2 * Math.PI * HUMF04 * k * dt))]);
  stroke(...ROSE); strokeWeight(1.5); polyline(ap); if (fs <= 250) { noStroke(); fill(...ROSE); for (let p of ap) circle(p[0], p[1], 6); }
  let okA = HUMF04 < fs / 2;
  note(okA ? '60 Hz < fs / 2 = ' + fs / 2 + ' Hz → 60 Hz のまま記録される' : '60 Hz > fs / 2 = ' + fs / 2 + ' Hz → ' + al + ' Hz に化ける（|60 − ' + fs * Math.round(HUMF04 / fs) + '|）', 780, 632, okA ? GREEN : ROSE, 14);
  note('化けた成分は、あとからフィルタで本物と見分けられない', 780, 656, DIMC, 13);
  note('H でハムを足して、左の図で確かめよう', 780, 678, DIMC, 13);
  note('目安：心電図の帯は 0.05〜150 Hz → fs は 500 Hz 以上がよく使われる', 780, 712, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  let k = '1234'.indexOf(key);
  if (key.length === 1 && k >= 0) fi04 = k;
  if (key === 'h' || key === 'H') hum04 = !hum04;
  if (key === ' ') run04 = !run04;
  let dt = 1 / FSS04[fi04];
  if (key === RIGHT_ARROW) phi04 = (phi04 + 0.001) % dt;
  if (key === LEFT_ARROW) phi04 = (phi04 - 0.001 + dt) % dt;
  if (key === 's' || key === 'S') saveCanvas('sampling_rate', 'png');
  return false;
}

// やってみよう
// 1. 4（50 Hz）にして、丸で囲んだ点の高さが動くのを見よう。いちばん低いとき、R 波は何 % 低く記録される？
// 2. 1000 Hz と 250 Hz の「最悪」の高さの誤差は何倍ちがう？ 間隔が 4 倍になると誤差はおよそ何倍？（山の頂点は放物線に近い）
// 3. H でハムを足して 3（100 Hz）と 4（50 Hz）をくらべよう。ハムはどんな速さのゆれに見える？ 計算と合う？
// 4. ★ HUMF04 を 50 にして fs = 50 Hz で取り込むと、ハムはどう見える？（0 Hz に化ける = 一定のずれ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tp = truePeak(), st = FSS04.map((f) => peakStats(f, 200)), sg = 0.011;
  check('式の本当の R 波の頂点：高さ ' + fmtN(tp.v, 4) + ' mV、時刻は 0 から 0.2 ms 以内', tp.v > 0.99 && tp.v < 1.0 && Math.abs(tp.t) < 2e-4);
  check('高さの誤差は、fs が下がるほど平均も最悪も大きくなる（1000 → 250 → 100 → 50 Hz。位置 200 通り）', st.every((s) => s.count === 200) && [0, 1, 2].every((k) => st[k].hMean < st[k + 1].hMean && st[k].hWorst < st[k + 1].hWorst));
  check('1000 Hz の最悪は 0.2 % 未満（' + fmtN(100 * st[0].hWorst, 3) + ' %）、50 Hz の最悪は 30 % より大きい（' + fmtN(100 * st[3].hWorst, 1) + ' %）', st[0].hWorst < 0.002 && st[0].hWorst > 0 && st[3].hWorst > 0.3 && st[3].hWorst < 0.4);
  check('最悪の高さの誤差 ≈ 1 − exp(−(1/(2·fs))² / (2σ²))（R 波の山だけの式。4 つとも差 0.01 以内）', FSS04.every((f, k) => near(st[k].hWorst, 1 - Math.exp(-0.5 * Math.pow(0.5 / f / sg, 2)), 0.01)));
  check('時刻の誤差：最悪 ≈ 間隔の半分 1/(2·fs)、平均 ≈ 1/(4·fs)（4 つとも差 0.2 ms 以内）', FSS04.every((f, k) => near(st[k].tWorst, 0.5 / f, 2e-4) && near(st[k].tMean, 0.25 / f, 2e-4)));
  check('折り返しの式：60 Hz は fs = 50 → 10 Hz、100 → 40 Hz、250 と 1000 → 60 Hz のまま。50 Hz は fs = 50 で 0 Hz', aliasHz(60, 50) === 10 && aliasHz(60, 100) === 40 && aliasHz(60, 250) === 60 && aliasHz(60, 1000) === 60 && aliasHz(50, 50) === 0);
  let same = true; for (let k = 0; k < 200; k++) { if (!near(Math.sin((2 * Math.PI * 60 * k) / 50), Math.sin((2 * Math.PI * 10 * k) / 50), 1e-9)) same = false; if (!near(Math.sin((2 * Math.PI * 60 * k) / 100), -Math.sin((2 * Math.PI * 40 * k) / 100), 1e-9)) same = false; }
  check('サンプルの値で確かめる：fs = 50 Hz では 60 Hz と 10 Hz の正弦波は 200 点とも同じ値。fs = 100 Hz では 60 Hz = 向きが逆の 40 Hz', same);
  reportSelfTest();
}

// ==================================================
// ここから下は「生体信号の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（計測器の画面：暗い緑の地、蛍光の緑の波形、こはく色の合図）
const BGC = [9, 20, 16];              // 背景
const INK = [228, 238, 231];             // 文字
const GREEN = [84, 232, 142], AMBER = [255, 186, 66], CYAN = [102, 204, 238], ROSE = [255, 112, 104];
const OKC = [84, 232, 142], BADC = [255, 112, 104];
const DIMC = [146, 168, 156], PANEL = [14, 30, 24], LINEC = [44, 74, 62];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function screenBg() { background(...BGC); }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ信号・同じ雑音をくり返せる）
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
function whiteNoise(n, seed) { rngPush(seed); let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); rngPop(); return o; }   // 平均 0・分散 1 の白色雑音
// ---- 合成の心電図（模型）：1 拍 = P・Q・R・S・T の 5 つの山（ガウス関数）の和。高さは mV、時刻は R 波の頂点から（秒）
const ECG_BUMPS = [[0.15, -0.20, 0.025], [-0.10, -0.040, 0.010], [1.00, 0, 0.011], [-0.20, 0.035, 0.012], [0.30, 0.25, 0.045]];   // [高さ, 中心, 幅 σ]
function ecgBeat(dt) { let v = 0; for (let [a, c, s] of ECG_BUMPS) { let u = (dt - c) / s; if (u > -6 && u < 6) v += a * Math.exp(-0.5 * u * u); } return v; }
function beatTimes(dur, bpm, jitter, seed) {   // R 波の時刻の列（秒）。jitter = 間隔のゆらぎ（割合）。最初の拍は 0.5 秒
  let out = [], t = 0.5; rngPush(seed || 1);
  while (t < dur - 0.45) { out.push(t); t += (60 / bpm) * (1 + (jitter || 0) * clampv(randn(), -2.5, 2.5)); }
  rngPop(); return out;
}
function ecgAt(t, beats) { let v = 0; for (let tb of beats) if (t - tb > -0.4 && t - tb < 0.6) v += ecgBeat(t - tb); return v; }   // 好きな時刻 t の値（mV）
function ecgWave(n, fs, beats) {       // サンプリング周波数 fs で n 点（mV）
  let o = new Float64Array(n);
  for (let tb of beats) { let a = Math.max(0, Math.ceil((tb - 0.4) * fs)), b = Math.min(n - 1, Math.floor((tb + 0.6) * fs)); for (let i = a; i <= b; i++) o[i] += ecgBeat(i / fs - tb); }
  return o;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1, lx（横軸を対数に）, ly（縦軸を対数に） }
function gX(g, v) { let u = g.lx ? Math.log(Math.max(v, 1e-300) / g.x0) / Math.log(g.x1 / g.x0) : (v - g.x0) / (g.x1 - g.x0); return g.x + clampv(u, -0.02, 1.02) * g.w; }
function gY(g, v) { let u = g.ly ? Math.log(Math.max(v, 1e-300) / g.y0) / Math.log(g.y1 / g.y0) : (v - g.y0) / (g.y1 - g.y0); return g.y + g.h - clampv(u, -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {   // 枠・目もりの線・数字・軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(LINEC[0], LINEC[1], LINEC[2], 130);
  for (let v of xt) line(gX(g, v), g.y, gX(g, v), g.y + g.h);
  for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v));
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawTrace(g, arr, col, sw, i0, n, fs, t0) {   // 波形：arr[i0 .. i0+n) を、時刻 t0 + k/fs の位置に。点が多いときは画面の 1 列ごとに最小と最大を描く（とがった山を落とさない）
  i0 = i0 || 0; n = n === undefined ? arr.length - i0 : n; fs = fs || 1; t0 = t0 || 0;
  let per = Math.max(1, Math.floor(n / (g.w * 1.5))), pts = [];
  for (let k = 0; k < n; k += per) {
    let lo = Infinity, hi = -Infinity, e = Math.min(n, k + per);
    for (let j = k; j < e; j++) { let v = arr[i0 + j]; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (!(hi >= lo)) continue;
    let x = gX(g, t0 + k / fs); pts.push([x, gY(g, lo)]); if (per > 1) pts.push([x, gY(g, hi)]);
  }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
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
