// ============================================
// 00 刺激を電気に変える ─ 受容器（センサ細胞）は、刺激の強さを「受容器電位」に変え、それがスパイクの速さになる。
// 刺激が強くなると電位は頭打ちになる：V = Vmax · Iⁿ / (Iⁿ + I50ⁿ)（圧縮）。
// おかげで、とても広い範囲の強さを、数十 mV のせまい範囲の信号に収められる。まっすぐな（線形の）センサとくらべてみよう。
// マウスの左右 刺激の強さ（対数めもり）　← → 半分の応答になる強さ I50　↑↓ 曲線の急さ n　S 画像を保存
// （強さと感じ方の法則 ─ ウェーバー、フェヒナー、スティーブンス ─ は series52。ここはセンサの側の話）
// ============================================

const VMAX0 = 40;                        // ★ 受容器電位の最大値 [mV]
const VTH0 = 4;                          // ★ この電位をこえるとスパイクが出はじめる [mV]
const RGAIN0 = 5;                        // ★ 1 mV あたりのスパイクの速さ [回/秒]
const TAUM0 = 0.02;                      // 膜の時定数 [秒]（電位は 20 ms くらいおくれて追いつく）
let i50A = 1, expoA = 1, stimI0 = 1, volt0 = 0, phase0 = 0, clock0 = 0, trace0 = [], spikes0 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function receptorV(i, i50, n) {          // 圧縮する受容器：刺激の強さ → 受容器電位 [mV]
  if (!(i > 0)) return 0;
  let a = Math.pow(i / i50, n); return (VMAX0 * a) / (a + 1);
}
function linearV(i, i50) { return Math.min(VMAX0, (VMAX0 * 0.5 * i) / i50); }   // くらべる相手：まっすぐなセンサ（上限で振り切れる）
function spikeRate0(v) { return Math.max(0, RGAIN0 * (v - VTH0)); }             // 受容器電位 → スパイクの速さ [回/秒]
function rangeDecades(n) { return Math.log10(81) / n; }  // 応答が 10 % → 90 % になる強さの幅（10 の何乗倍か）

function draw() {
  tankBg();
  hudTitle('刺激を電気に変える：広い範囲の強さを、せまい範囲の信号に', 'マウスの左右 刺激の強さ（対数めもり）　← → 半分の応答になる強さ I50　↑↓ 曲線の急さ n　S 画像を保存');
  let g = { x: 90, y: 130, w: Math.min(560, width * 0.46), h: 270, x0: -3, x1: 3, y0: 0, y1: VMAX0 * 1.05 };
  if (mouseX > 0 || mouseY > 0) stimI0 = Math.pow(10, clampv(-3 + ((mouseX - g.x) / g.w) * 6, -3, 3));
  else stimI0 = Math.pow(10, 2.2 * Math.sin(clock0 * 1.3));   // マウスがまだ来ていないあいだは、自動で強くしたり弱くしたり
  // ---- 時間を進める（1 ms 刻み。1 次おくれは厳密な式で更新）
  let target = receptorV(stimI0, i50A, expoA), nst = Math.round(Math.min(deltaTime, 60));
  for (let k = 0; k < nst; k++) {
    volt0 += (target - volt0) * (1 - Math.exp(-0.001 / TAUM0)); clock0 += 0.001;
    phase0 += spikeRate0(volt0) * 0.001;
    if (phase0 >= 1) { phase0 -= 1; spikes0.push(clock0); }
    if (Math.round(clock0 * 1000) % 5 === 0) trace0.push([clock0, volt0, stimI0]);
  }
  while (trace0.length && trace0[0][0] < clock0 - 3) trace0.shift();
  while (spikes0.length && spikes0[0] < clock0 - 3) spikes0.shift();
  // ---- 左上：強さ → 電位の曲線
  plotAxes(g, '刺激の強さ I（10 の何乗か）', '受容器電位 V [mV]', [-3, -2, -1, 0, 1, 2, 3], [0, 20, 40]);
  let cx = [], cv = [], lv = [];
  for (let q = -3; q <= 3.0001; q += 0.03) { cx.push(q); cv.push(receptorV(Math.pow(10, q), i50A, expoA)); lv.push(linearV(Math.pow(10, q), i50A)); }
  let lo = Math.log10(i50A) - rangeDecades(expoA) / 2, hi = Math.log10(i50A) + rangeDecades(expoA) / 2;
  noStroke(); fill(CORAL[0], CORAL[1], CORAL[2], 26); rect(gX(g, lo), g.y, gX(g, hi) - gX(g, lo), g.h);
  drawCurve(g, lv, TEAL, 2, cx); drawCurve(g, cv, CORAL, 3, cx);
  let lx = Math.log10(stimI0);
  stroke(...GOLD); strokeWeight(1.5); line(gX(g, lx), g.y, gX(g, lx), g.y + g.h);
  noStroke(); fill(...CORAL); ellipse(gX(g, lx), gY(g, target), 13, 13); fill(...TEAL); ellipse(gX(g, lx), gY(g, linearV(stimI0, i50A)), 10, 10);
  let rx = g.x + g.w + 60;
  legend(rx, 140, [[CORAL, '受容器：V = Vmax·Iⁿ / (Iⁿ + I50ⁿ)'], [TEAL, 'まっすぐなセンサ（振り切れる）'], [GOLD, '今の刺激']]);
  note('刺激の強さ I = ' + stimI0.toPrecision(3) + '（I50 = ' + i50A.toPrecision(2) + '、相対的な単位）', rx, 226, GOLD, 15);
  note('受容器電位 V = ' + fmtN(volt0, 1) + ' mV（最大 ' + VMAX0 + ' mV）', rx, 252, CORAL, 15);
  note('スパイクの速さ ' + fmtN(spikeRate0(volt0), 0) + ' 回/秒（' + VTH0 + ' mV をこえた分 × ' + RGAIN0 + '）', rx, 278, INK, 15);
  note('急さ n = ' + fmtN(expoA, 1) + '：応答が 10 % → 90 % になる強さの幅は 81^(1/n) = ' + fmtN(Math.pow(10, rangeDecades(expoA)), 0) + ' 倍', rx, 312, INK, 14);
  note('（図の色つきの範囲）。n が小さいほど、広い範囲を収められるが、', rx, 334, DIMC, 13);
  note('1 段の強さの差は、小さな電位の差にしかならない', rx, 354, DIMC, 13);
  note(stimI0 > 2 * i50A ? 'まっすぐなセンサはもう振り切れて、強さの差がわからない' : 'まっすぐなセンサは、弱い刺激では 0 とほとんど区別できない', rx, 384, TEAL, 13);
  // ---- 下：時間の流れ（3 秒）
  let x0 = 90, w = width - 150, y1 = 480, hh = 56, X = (t) => x0 + ((t - clock0 + 3) / 3) * w;
  let rows = [['刺激 log I', GOLD, (p) => (Math.log10(p[2]) + 3) / 6], ['受容器電位', CORAL, (p) => p[1] / VMAX0]];
  rows.forEach((r, k) => {
    let y = y1 + k * 82; stroke(...LINEC); strokeWeight(1); line(x0, y + hh, x0 + w, y + hh);
    note(r[0], 16, y + 34, r[1], 13); stroke(...r[1]); strokeWeight(2); polyline(trace0.map((p) => [X(p[0]), y + hh - clampv(r[2](p), 0, 1) * hh]));
  });
  note('スパイク', 16, y1 + 194, INK, 13); drawRaster(spikes0, x0, y1 + 166, w, 44, clock0 - 3, clock0, INK);
  note('横は 3 秒ぶん（右はしが今）。刺激 → 受容器電位（なめらかな電圧）→ スパイクの速さ（電位が上がるとプラスになる型の模型。目の視細胞は、光で電位が下がる）', x0, y1 + 238, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW) i50A = Math.max(0.01, i50A / Math.sqrt(10));
  if (key === RIGHT_ARROW) i50A = Math.min(100, i50A * Math.sqrt(10));
  if (key === UP_ARROW) expoA = Math.min(3, Math.round(expoA * 10 + 1) / 10);
  if (key === DOWN_ARROW) expoA = Math.max(0.4, Math.round(expoA * 10 - 1) / 10);
  if (key === 's' || key === 'S') saveCanvas('transduction', 'png');
  return false;
}

// やってみよう
// 1. マウスを左から右へゆっくり動かそう。スパイクの速さは、どこでいちばん大きく変わる？
// 2. → で I50 を右へ動かすと、同じ曲線が横にずれる（明るい所・暗い所に「慣れる」しくみの 1 つ）。まっすぐなセンサはどうなる？
// 3. ↓ で n を 0.5 にすると、収められる強さの幅は何倍になる？
// 4. ★ VTH0 を 15 にすると、弱い刺激はどうなる？（しきい値）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let mono = true, last = -1;
  for (let q = -4; q <= 4; q += 0.05) { let v = receptorV(Math.pow(10, q), 1, 1); if (!(v > last && v > 0 && v < VMAX0)) mono = false; last = v; }
  check('曲線はいつも右上がりで、最大値 ' + VMAX0 + ' mV をこえない', mono && last > 0.999 * VMAX0);
  check('n = 1：I50 で半分、10 倍の強さで 10/11 = 0.909、1/10 の強さで 1/11 = 0.091', near(receptorV(1, 1, 1) / VMAX0, 0.5) && near(receptorV(10, 1, 1) / VMAX0, 10 / 11) && near(receptorV(0.1, 1, 1) / VMAX0, 1 / 11));
  let a = Math.pow(10, 0.5);
  check('n = 0.5 はゆるやか：10 倍の強さでも √10/(√10 + 1) = 0.760（0.9 には届かない）', near(receptorV(10, 1, 0.5) / VMAX0, a / (a + 1)) && receptorV(10, 1, 0.5) / VMAX0 < 0.9);
  let okr = [0.5, 1, 2].every((n) => { let r = Math.pow(81, 1 / n), x1 = Math.pow(1 / 9, 1 / n); return near(receptorV(x1, 1, n) / VMAX0, 0.1) && near(receptorV(x1 * r, 1, n) / VMAX0, 0.9); });
  check('応答 10 % → 90 % の強さの幅は 81^(1/n) 倍（n = 0.5、1、2 で確認）', okr);
  check('強さを何倍かしても I50 を同じだけ何倍かすれば、応答は同じ（曲線は対数めもりで平行移動）', [0.03, 0.7, 40].every((i) => near(receptorV(i * 7, 7, 1.3), receptorV(i, 1, 1.3))));
  let v = receptorV(3, 1, 1), sp = rateToSpikes(new Array(20000).fill(spikeRate0(v)), 0.001);
  check('スパイクの数 = 速さ × 時間（' + fmtN(spikeRate0(v), 0) + ' 回/秒 × 20 秒 = ' + fmtN(spikeRate0(v) * 20, 0) + '、数えると ' + sp.length + '）、しきい値の下では 0', sp.length > 100 && Math.abs(sp.length - spikeRate0(v) * 20) <= 1 && spikeRate0(VTH0 - 1) === 0);
  check('まっすぐなセンサは 2·I50 から先で振り切れる。圧縮する受容器はまだ差をつける', linearV(3, 1) === linearV(30, 1) && receptorV(30, 1, 1) - receptorV(3, 1, 1) > 5);
  reportSelfTest();
}

// ==================================================
// ここから下は「感覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本と光：深い青緑の暗がり、サンゴ色の信号、淡い金色の刺激）
const TANK = [8, 26, 31];                // 背景（深い青緑の暗がり）
const INK = [240, 234, 220];             // 文字（オフホワイト）
const CORAL = [255, 127, 107], GOLD = [240, 206, 130], TEAL = [96, 200, 194], VIOL = [178, 158, 240], OKC = [122, 214, 150], BADC = [255, 92, 92];
const DIMC = [146, 174, 176], PANEL = [14, 40, 47], LINEC = [48, 86, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function tankBg() { background(...TANK); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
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
// ---- 発火の速さ [回/秒] → スパイクの時刻。速さを足しこんで、1 たまるごとに 1 回発火する
function rateToSpikes(rate, dt) {        // rate[i] は i·dt 秒の速さ → 時刻 [秒] の配列
  let acc = 0, out = [];
  for (let i = 0; i < rate.length; i++) { acc += Math.max(0, rate[i]) * dt; if (acc >= 1) { acc -= Math.floor(acc); out.push((i + 1) * dt); } }
  return out;
}
function drawRaster(ts, x, y, w, h, t0, t1, col) {   // スパイクの時刻をたて線で並べる
  stroke(...col); strokeWeight(1.6);
  for (let t of ts) if (t >= t0 && t <= t1) { let px = x + ((t - t0) / (t1 - t0)) * w; line(px, y, px, y + h); }
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
