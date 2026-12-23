// ============================================
// 12 触覚の 4 種類のセンサ ─ 指先の皮膚には、応える刺激のちがう 4 種類の機械受容器がある。
//   メルケル：ゆっくりした押しこみ（形・圧力）　ルフィニ：皮膚の伸び
//   マイスナー：低い振動（〜数十 Hz、すべりやふるえ）　パチニ：高い振動（数百 Hz、とても小さなゆれ）
// モデル：それぞれを「フィルタ + しきい値」とみなす。メルケル・ルフィニ = 低域通過、マイスナー・パチニ = 帯域通過。
// ゆっくり順応する 2 種類は強さに応じた速さで、速く順応する 2 種類は「波がしきい値をこえるたびに 1 回」発火する。
// マウス（左の図の上）振動の周波数と振幅　P 押しこむ　T 皮膚を伸ばす　0 振動なし　1〜3 例　S 画像を保存
// ============================================

const FS12 = 4000, NS12 = 4000;          // 標本化周波数 [Hz] と、1 回の長さ（1 秒ぶん）
const TOUCH4 = [                         // ★ [名前, 型, しきい値 µm（ルフィニは伸び %）, 説明, 色]（学習用のおおよその値）
  ['メルケル', 'ゆっくり順応', 40, '押しこみの深さ・形', [240, 206, 130]],
  ['ルフィニ', 'ゆっくり順応', 1, '皮膚の伸び', [178, 158, 240]],
  ['マイスナー', '速く順応', 6, '低い振動・すべり', [96, 200, 194]],
  ['パチニ', '速く順応', 0.5, '高い振動', [255, 127, 107]]];
const PRESET12 = [[8, 60, 300, 0, 'ゆっくりなでる'], [40, 25, 150, 0, 'ざらざらをこする'], [250, 3, 100, 0, '道具の細かいふるえ']];
let vibF = 40, vibA = 25, press12 = 300, stretch12 = 0, res12 = null, sig12 = '', clk12 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function touchFilters(c) {               // 種類 c のフィルタの列（どれも通りやすい所で利得 1）
  if (c < 2) return [bqMake('lp', 5, 0.5, FS12)];
  if (c === 2) return [bqMake('bp', 35, 0.6, FS12)];
  return [bqMake('bp', 250, 1, FS12), bqMake('bp', 250, 1, FS12)];
}
const GAINF12 = [0, 1, 2, 3].map(touchFilters);
function touchGain(c, f) { let g = 1; for (let b of GAINF12[c]) g *= bqResp(b, f)[0]; return g; }
function touchThresh(c, f) { return TOUCH4[c][2] / Math.max(1e-6, touchGain(c, f)); }        // 振動 f [Hz] に応えるのに必要な振幅 [µm]
function skinInput(c, i, f, a, press, stretch) {   // i 番の時刻の入力。0.1〜0.9 秒のあいだ刺激する（始めと終わりは 20 ms かけて変える）
  let t = i / FS12, on = clampv((t - 0.1) / 0.02, 0, 1) * clampv((0.92 - t) / 0.02, 0, 1);
  return c === 1 ? stretch * on : on * (press + (f > 0 ? a * Math.sin(2 * Math.PI * f * (t - 0.1)) : 0));
}
function touchRun(c, f, a, press, stretch) {       // 種類 c のスパイクの時刻 [秒]
  let bs = touchFilters(c), th = TOUCH4[c][2], out = [], rate = [], prev = 0, last = -1;
  for (let i = 0; i < NS12; i++) {
    let v = skinInput(c, i, f, a, press, stretch); for (let b of bs) v = bqStep(b, v);
    v /= th;                             // しきい値の何倍か
    if (c < 2) { let u = Math.max(0, v - 1); rate.push((100 * u) / (u + 8)); }                // ゆっくり順応：頭打ちになる速さ（最大 100 回/秒）
    else { let t = i / FS12; if (v > 1 && prev <= 1 && t - last >= 0.001) { out.push(t); last = t; } prev = v; }   // 速く順応：上向きにこえた瞬間
  }
  return c < 2 ? rateToSpikes(rate, 1 / FS12) : out;
}
function countIn(ts, a, b) { let n = 0; for (let t of ts) if (t >= a && t < b) n++; return n; }

function draw() {
  tankBg();
  hudTitle('触覚の 4 種類のセンサ：どれが応えるかで、さわったものがわかる', 'マウス（左の図の上）振動の周波数と振幅　P 押しこむ（' + (press12 ? '入' : '切') + '）　T 皮膚を伸ばす（' + (stretch12 ? '入' : '切') + '）　0 振動なし　1〜3 例　S 画像を保存');
  let g = { x: 90, y: 116, w: Math.min(520, width * 0.42), h: 300, x0: 0, x1: Math.log10(1000), y0: -1, y1: 3 };
  if (mouseX > g.x && mouseX < g.x + g.w && mouseY > g.y && mouseY < g.y + g.h && (movedX !== 0 || movedY !== 0)) { vibF = Math.pow(10, ((mouseX - g.x) / g.w) * 3); vibA = Math.pow(10, 3 - ((mouseY - g.y) / g.h) * 4); }
  let sg = [vibF, vibA, press12, stretch12].join(); if (sg !== sig12) { sig12 = sg; res12 = [0, 1, 2, 3].map((c) => touchRun(c, vibF, vibA, press12, stretch12)); }
  // ---- 左上：しきい値の曲線
  plotAxes(g, '振動の周波数 [Hz]', '応えるのに必要な振幅 [µm]（低いほど敏感）', [], []);
  noStroke(); fill(...DIMC); textSize(12);
  for (let k = 0; k <= 3; k++) { textAlign(CENTER, TOP); text(Math.pow(10, k), gX(g, k), g.y + g.h + 4); }
  for (let k = -1; k <= 3; k++) { textAlign(RIGHT, CENTER); text(+Math.pow(10, k).toFixed(1), g.x - 5, gY(g, k)); }
  for (let c of [0, 2, 3]) {
    let pts = []; for (let q = 0; q <= 3; q += 0.02) { let v = Math.log10(touchThresh(c, Math.pow(10, q))); if (v <= 3) pts.push([gX(g, q), gY(g, v)]); }
    stroke(...TOUCH4[c][4]); strokeWeight(2.5); polyline(pts);
  }
  note('メルケル', gX(g, 0.08), gY(g, 1.38), TOUCH4[0][4], 13); note('マイスナー', gX(g, 0.75), gY(g, 0.72), TOUCH4[2][4], 13); note('パチニ', gX(g, 2.52), gY(g, -0.45), TOUCH4[3][4], 13);
  if (vibF > 0) { noStroke(); fill(...INK); ellipse(gX(g, Math.log10(Math.max(1, vibF))), gY(g, Math.log10(Math.max(0.1, vibA))), 13, 13); }
  // ---- 右上：皮膚の断面
  clk12 += Math.min(deltaTime, 60) / 1000; let x0 = g.x + g.w + 70, w = width - x0 - 50, ys = 190, px = x0 + w * 0.5, dep = (press12 ? 26 : 0) + (vibF > 0 ? Math.min(14, 3 + 4 * Math.log10(1 + vibA)) * Math.sin(clk12 * 2 * Math.PI * clampv(1 + 1.6 * Math.log2(Math.max(1, vibF)) / 2, 1, 8)) : 0);
  noStroke(); fill(74, 60, 56); beginShape(); vertex(x0, 420); vertex(x0, ys); for (let q = 0; q <= 60; q++) { let x = x0 + (w * q) / 60; vertex(x, ys + dep * Math.exp(-Math.pow((x - px) / 46, 2))); } vertex(x0 + w, ys); vertex(x0 + w, 420); endShape(CLOSE);
  fill(...DIMC); rect(px - 13, ys + dep - 74, 26, 74, 3, 3, 13, 13);
  if (stretch12) { stroke(...VIOL); strokeWeight(3); arrowLine(px - 60, ys + 24, px - 150, ys + 24, 12); arrowLine(px + 60, ys + 24, px + 150, ys + 24, 12); }
  let spots = [[0.14, 226], [0.72, 306], [0.45, 226], [0.52, 372]];
  spots.forEach(([q, y], c) => { let n = countIn(res12[c], 0.2, 0.9), a = clampv(n / 60, 0, 1), x = x0 + w * q; noStroke(); fill(...TOUCH4[c][4], 60 + 195 * a); ellipse(x, y + (c === 2 ? 14 : 0), c === 3 ? 46 : c === 1 ? 54 : 24, c === 3 ? 28 : c === 1 ? 14 : 20); note(TOUCH4[c][0], x + 32, y + 6 + (c === 2 ? 14 : 0), TOUCH4[c][4], 12); });
  note('皮膚の断面（大きさとゆれは誇張。ゆれの速さはスローモーション）', x0, 440, DIMC, 13);
  // ---- 下：スパイクの列（1 秒ぶん）
  let yb = 496, xr = 250, wr = width - xr - 170;
  note('刺激', 90, yb + 6, INK, 14); let pts = []; for (let i = 0; i <= 800; i++) pts.push([xr + (wr * i) / 800, yb + 6 - clampv(skinInput(0, Math.min(NS12 - 1, i * 5), vibF, vibA, press12, 0) / Math.max(30, press12 + vibA), -1, 1) * 22]);
  stroke(...INK); strokeWeight(1.4); polyline(pts); note('（1 秒ぶん）', xr + wr + 14, yb + 6, DIMC, 12);
  TOUCH4.forEach((t, c) => {
    let y = yb + 28 + c * 46, n = countIn(res12[c], 0.2, 0.9) / 0.7;
    note(t[0], 40, y + 16, t[4], 15); note(t[1] + '：' + t[3], 40, y + 33, DIMC, 11);
    stroke(...LINEC); strokeWeight(1); line(xr, y + 30, xr + wr, y + 30); drawRaster(res12[c], xr, y + 2, wr, 26, 0, 1, t[4]); note(fmtN(n, 0) + ' 回/秒', xr + wr + 14, y + 22, n > 0 ? t[4] : DIMC, 14);
  });
  let on = [0, 1, 2, 3].filter((c) => countIn(res12[c], 0.2, 0.9) > 0).map((c) => TOUCH4[c][0]);
  note((vibF > 0 ? '振動 ' + fmtN(vibF, vibF < 10 ? 1 : 0) + ' Hz、振幅 ' + fmtN(vibA, 1) + ' µm' : '振動なし') + '　押しこみ ' + press12 + ' µm　伸び ' + stretch12 + ' %　→　応えつづけているのは：' + (on.length ? on.join('・') : 'なし'), 40, yb + 236, INK, 15);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'p' || key === 'P') press12 = press12 ? 0 : 300;
  if (key === 't' || key === 'T') stretch12 = stretch12 ? 0 : 5;
  if (key === '0') { vibF = 0; vibA = 0; }
  if (key >= '1' && key <= '3') { let q = PRESET12[+key - 1]; vibF = q[0]; vibA = q[1]; press12 = q[2]; stretch12 = q[3]; }
  if (key === 's' || key === 'S') saveCanvas('touch_receptors', 'png');
  return false;
}

// やってみよう
// 1. 0 で振動をなくし、P で押しこもう。押した瞬間だけ応えるのはどれ？ 応えつづけるのはどれ？
// 2. 振幅を 10 µm くらいにして、周波数を 5 → 500 Hz へ動かそう。応えるセンサはどう入れかわる？
// 3. スマートフォンの振動は 200 Hz 前後のものが多い。どのセンサに向けて作られている？
// 4. ★ パチニのしきい値 0.5 を 20 にすると、どんな刺激がわからなくなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let cnt = (c, f, a, p, s) => countIn(touchRun(c, f, a, p, s), 0.2, 0.9);
  let st = [0, 1, 2, 3].map((c) => cnt(c, 0, 0, 300, 0));
  check('押しこんだまま（振動なし）：応えつづけるのはメルケルだけ（' + st[0] + ' 回）', st[0] > 15 && st[1] === 0 && st[2] === 0 && st[3] === 0);
  check('速く順応する 2 種類も、押した瞬間（0.1〜0.2 秒）には応える', countIn(touchRun(2, 0, 0, 300, 0), 0.09, 0.2) >= 1 && countIn(touchRun(3, 0, 0, 300, 0), 0.09, 0.2) >= 1);
  check('皮膚の伸びに応えつづけるのはルフィニだけ', cnt(1, 0, 0, 0, 5) > 10 && cnt(0, 0, 0, 0, 5) === 0 && cnt(2, 0, 0, 0, 5) === 0 && cnt(3, 0, 0, 0, 5) === 0);
  let lo = cnt(2, 30, 10, 0, 0), hi = cnt(3, 250, 2, 0, 0);
  check('30 Hz・10 µm ではマイスナーだけ、250 Hz・2 µm ではパチニだけが応え、どちらも 1 波に 1 回（' + lo + ' と ' + hi + ' 回 / 0.7 秒）', Math.abs(lo - 21) <= 1 && cnt(3, 30, 10, 0, 0) === 0 && Math.abs(hi - 175) <= 1 && cnt(2, 250, 2, 0, 0) === 0);
  let best = (c) => { let b = 0, m = Infinity; for (let f = 2; f < 1000; f *= 1.02) { let t = touchThresh(c, f); if (t < m) { m = t; b = f; } } return b; }, bM = best(2), bP = best(3);
  check('いちばん敏感な周波数：マイスナー 約 ' + fmtN(bM, 0) + ' Hz、パチニ 約 ' + fmtN(bP, 0) + ' Hz', near(bM, 35, 2) && near(bP, 250, 8));
  let okt = [[2, 20], [2, 60], [3, 100], [3, 400]].every(([c, f]) => { let t = touchThresh(c, f); return cnt(c, f, 1.1 * t, 0, 0) > 0.8 * f * 0.7 && cnt(c, f, 0.9 * t, 0, 0) === 0; });
  check('計算したしきい値の 1.1 倍なら応え、0.9 倍なら応えない（時間の計算と一致）', okt);
  let cr = -1; for (let f = 10; f < 400; f++) if (touchThresh(3, f) < touchThresh(2, f)) { cr = f; break; }
  check('マイスナーとパチニの受けもちは ' + cr + ' Hz あたりで入れかわる', cr > 40 && cr < 100);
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
// ---- ディジタルフィルタ（2 次の IIR = バイカッド。係数は RBJ の「クックブック」の形）。fs は標本化周波数 [Hz]
function bqMake(type, f0, q, fs) {       // type：'bp' 帯域通過（f0 で利得 1）／'lp' 低域通過／'hp' 高域通過
  let w0 = (2 * Math.PI * f0) / fs, c = Math.cos(w0), al = Math.sin(w0) / (2 * q), b0, b1, b2, a0 = 1 + al;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'lp') { b1 = 1 - c; b0 = b2 = (1 - c) / 2; }
  else { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0, fs };
}
function bqStep(f, x) {                  // 1 点入れて 1 点出す
  let y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
  f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; return y;
}
function bqReset(f) { f.x1 = f.x2 = f.y1 = f.y2 = 0; }
function bqResp(f, freq) {               // 周波数 freq [Hz] での [利得, 位相]
  let w = (2 * Math.PI * freq) / f.fs, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let nr = f.b0 + f.b1 * c1 + f.b2 * c2, ni = -(f.b1 * s1 + f.b2 * s2), dr = 1 + f.a1 * c1 + f.a2 * c2, di = -(f.a1 * s1 + f.a2 * s2);
  return [Math.hypot(nr, ni) / Math.hypot(dr, di), Math.atan2(ni, nr) - Math.atan2(di, dr)];
}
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
