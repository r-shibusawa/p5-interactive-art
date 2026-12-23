// ============================================
// 08 T1・T2 と明るさ ─ MRI の絵の明るさは、2 つの時間の選び方で変わる。
// くり返し時間 TR：パルスとパルスの間かく。短いと、縦の磁化がもどりきらない → T1 の短い組織が明るい（T1 強調）
// エコー時間 TE：パルスから信号を受けるまで。長いと、横の磁化が消えていく → T2 の長い組織が明るい（T2 強調）
//   信号 ∝ ρ · (1 − e^(−TR/T1)) · e^(−TE/T2)　（スピンエコー法、TE が TR よりずっと短いときの式。ρ = 水素の量）
// ← → TR　↑↓ TE　地図をクリック TR と TE を選ぶ　1 T1 強調　2 T2 強調　3 水素の量　N 雑音　R 最初から　S 保存
// ============================================

// 学習用の代表的な値（1.5 T くらい）：[名前, T1 ms, T2 ms, ρ]。本物は、装置や人や場所でちがう
const TIS08 = [['白質の模型', 650, 80, 0.70], ['灰白質の模型', 950, 100, 0.80], ['水（脳脊髄液）の模型', 4000, 2000, 1.00]];
const TCOL08 = [[255, 186, 92], [140, 220, 176], [158, 204, 240]];
const TR_RANGE = [100, 6000], TE_RANGE = [5, 250];       // [ms]
const PRE08 = [[500, 15], [4000, 100], [6000, 5]];       // ★ 1・2・3 キーの (TR, TE)
const NG08 = 128, MAPW08 = 60, MAPH08 = 50;
let trMs = 500, teMs = 15, noisy08 = true, lab08 = null, nz08 = null, gIm08, map08;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  gIm08 = grayNew(NG08, NG08); lab08 = makeLabels(NG08); seedRng(8); nz08 = Float64Array.from({ length: NG08 * NG08 }, () => randn());
  map08 = grayNew(MAPW08, MAPH08); let d = map08.id.data;    // 地図：どの組織がいちばん明るいか
  for (let j = 0; j < MAPH08; j++) for (let i = 0; i < MAPW08; i++) { let s = sigs08(trAt((i + 0.5) / MAPW08), teAt(1 - (j + 0.5) / MAPH08)), b = argMax(s), q = 4 * (j * MAPW08 + i); for (let k = 0; k < 3; k++) d[q + k] = TCOL08[b][k] * 0.55; d[q + 3] = 255; }
  map08.cx.putImageData(map08.id, 0, 0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function trAt(u) { return TR_RANGE[0] * Math.pow(TR_RANGE[1] / TR_RANGE[0], u); }      // 地図の横は対数のめもり
function teAt(u) { return TE_RANGE[0] + (TE_RANGE[1] - TE_RANGE[0]) * u; }
function seSignal(t, tr, te) { return t[3] * (1 - Math.exp(-tr / t[1])) * Math.exp(-te / t[2]); }
function sigs08(tr, te) { return TIS08.map((t) => seSignal(t, tr, te)); }
function makeLabels(n) {                 // 断面の模型：−1 外、0 白質、1 灰白質（しわのある外がわの層）、2 水（中の部屋と、まわり）
  let o = new Int32Array(n * n).fill(-1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = ((i + 0.5) / n) * 2 - 1, y = 1 - ((j + 0.5) / n) * 2, a = Math.atan2(y, x), r = Math.hypot(x / 0.76, y / 0.92), w = 0.045 * Math.sin(17 * a) + 0.03 * Math.sin(11 * a + 1);
    if (r < 1) o[j * n + i] = r > 0.93 + 0.4 * w ? 2 : r > 0.77 + 1.6 * w ? 1 : 0;
    for (let s of [-1, 1]) { let u = x - s * (0.13 + 0.25 * Math.abs(y - 0.02)), v = y - 0.02; if ((u / 0.075) ** 2 + (v / 0.3) ** 2 < 1) o[j * n + i] = 2; let p = x - s * 0.3, q = y + 0.02; if (o[j * n + i] === 0 && (p / 0.08) ** 2 + (q / 0.15) ** 2 < 1) o[j * n + i] = 1; }
  }
  return o;
}
function geo08() { let sz = Math.min(360, width * 0.29, height - 420); return { sz, mx: 60 + sz + 90, my: 130, mw: Math.min(380, width * 0.29), mh: sz }; }

function draw() {
  roomBg();
  hudTitle('T1・T2 と明るさ：TR と TE で、明るさの順番が入れかわる', '← → TR　↑↓ TE　地図をクリック　1 T1 強調　2 T2 強調　3 水素の量　N 雑音　R 最初から　S 保存');
  let { sz, mx, my, mw, mh } = geo08(), sg = sigs08(trMs, teMs), top = Math.max(...sg);
  let a = Float64Array.from(lab08, (l, i) => { let v = l < 0 ? 0 : sg[l]; return noisy08 ? Math.abs(v + 0.012 * nz08[i]) : v; }); grayPut(gIm08, a, 0, top * 1.02); grayDraw(gIm08, 50, my, sz, sz);
  note('この TR・TE で撮った絵（いちばん明るい組織を白に）', 50, my - 10, INK, 14);
  // ---- 地図
  let ux = Math.log(trMs / TR_RANGE[0]) / Math.log(TR_RANGE[1] / TR_RANGE[0]), uy = (teMs - TE_RANGE[0]) / (TE_RANGE[1] - TE_RANGE[0]);
  grayDraw(map08, mx, my, mw, mh); note('どの組織がいちばん明るいか（クリックで選ぶ）', mx, my - 10, INK, 14);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let t of [100, 300, 1000, 3000, 6000]) text(t, mx + (Math.log(t / 100) / Math.log(60)) * mw, my + mh + 4); textAlign(RIGHT, CENTER); for (let t of [5, 50, 100, 150, 200, 250]) text(t, mx - 5, my + mh - ((t - 5) / 245) * mh);
  note('TR [ms]（対数）', mx + mw - 96, my + mh + 34, INK, 13); push(); translate(mx - 42, my + 60); rotate(-Math.PI / 2); note('TE [ms]', -30, 0, INK, 13); pop();
  PRE08.forEach((p, k) => { let x = mx + (Math.log(p[0] / 100) / Math.log(60)) * mw, y = my + mh - ((p[1] - 5) / 245) * mh; noFill(); stroke(...INK); strokeWeight(1.5); ellipse(clampv(x, mx + 10, mx + mw - 10), clampv(y, my + 10, my + mh - 10), 18, 18); noStroke(); fill(...INK); textSize(12); textAlign(CENTER, CENTER); text(k + 1, clampv(x, mx + 10, mx + mw - 10), clampv(y, my + 10, my + mh - 10)); });
  let px = mx + ux * mw, py = my + mh - uy * mh; stroke(...INK); strokeWeight(1); line(px, my, px, my + mh); line(mx, py, mx + mw, py); noStroke(); fill(...ROSE); ellipse(px, py, 11, 11);
  // ---- 右：3 つの組織の信号
  let bx = mx + mw + 50, bw = width - bx - 90, ord = [0, 1, 2].sort((p, q) => sg[q] - sg[p]);
  note('TR = ' + fmtN(trMs, 0) + ' ms　TE = ' + fmtN(teMs, 0) + ' ms', bx, my + 14, AMB, 17); note('信号の大きさ（ρ = 1 で完全なら 1）', bx, my + 40, DIMC, 13);
  TIS08.forEach((t, k) => { let y = my + 60 + k * 66; noStroke(); fill(...TCOL08[k]); rect(bx, y + 20, Math.max(1, sg[k] * bw), 18, 3); note((ord.indexOf(k) + 1) + ' 番目に明るい：' + t[0], bx, y + 14, TCOL08[k], 13); note(fmtN(sg[k], 3), bx + sg[k] * bw + 6, y + 34, INK, 13); note('T1 ' + t[1] + '　T2 ' + t[2] + ' ms　ρ ' + fmtN(t[3], 2), bx, y + 54, DIMC, 12); });
  note('明るさの順：' + ord.map((k) => ['白質', '灰白質', '水'][k]).join(' > '), bx, my + 280, ICE, 15); note('数値は学習用の代表的な値', bx, my + 304, DIMC, 12);
  // ---- 下：2 つの曲線
  let gy = my + sz + 72, gh = Math.max(110, height - gy - 84), g1 = { x: 80, y: gy, w: width * 0.4, h: gh, x0: 0, x1: 6000, y0: 0, y1: 1 }, g2 = { x: 80 + width * 0.4 + 80, y: gy, w: width * 0.4, h: gh, x0: 0, x1: 250, y0: 0, y1: 1 };
  plotAxes(g1, 'TR [ms]', '縦のもどり ρ(1 − e^(−TR/T1))', [0, 1000, 2000, 3000, 4000, 5000, 6000], [0, 0.5, 1]); plotAxes(g2, 'TE [ms]', '今の TR でもどった分が、T2 で消えていく', [0, 50, 100, 150, 200, 250], [0, 0.5, 1]);
  TIS08.forEach((t, k) => { let p = [], q = [], x1 = [], x2 = []; for (let i = 0; i <= 120; i++) { x1.push(i * 50); p.push(seSignal(t, i * 50, 0)); x2.push((i * 250) / 120); q.push(seSignal(t, trMs, (i * 250) / 120)); } drawCurve(g1, p, TCOL08[k], 2.5, x1); drawCurve(g2, q, TCOL08[k], 2.5, x2); noStroke(); fill(...TCOL08[k]); ellipse(gX(g1, trMs), gY(g1, seSignal(t, trMs, 0)), 8, 8); ellipse(gX(g2, teMs), gY(g2, sg[k]), 8, 8); });
  stroke(...INK, 130); strokeWeight(1); line(gX(g1, trMs), g1.y, gX(g1, trMs), g1.y + gh); line(gX(g2, teMs), g2.y, gX(g2, teMs), g2.y + gh);
  drawSelfTest();
}
function mousePressed() { let { mx, my, mw, mh } = geo08(); if (mouseX > mx && mouseX < mx + mw && mouseY > my && mouseY < my + mh) { trMs = trAt((mouseX - mx) / mw); teMs = teAt(1 - (mouseY - my) / mh); } }
function keyPressed() {
  if (key === RIGHT_ARROW) trMs = Math.min(TR_RANGE[1], trMs * 1.15);
  if (key === LEFT_ARROW) trMs = Math.max(TR_RANGE[0], trMs / 1.15);
  if (key === UP_ARROW) teMs = Math.min(TE_RANGE[1], teMs + 5);
  if (key === DOWN_ARROW) teMs = Math.max(TE_RANGE[0], teMs - 5);
  if (key === '1' || key === '2' || key === '3') [trMs, teMs] = PRE08[+key - 1];
  if (key === 'n' || key === 'N') noisy08 = !noisy08;
  if (key === 'r' || key === 'R') { [trMs, teMs] = PRE08[0]; noisy08 = true; }
  if (key === 's' || key === 'S') saveCanvas('t1_t2_contrast', 'png');
  return false;
}

// やってみよう
// 1. 1 と 2 を切りかえよう。水の部屋（真ん中）は、黒から白へ。白質と灰白質の順番は？
// 2. TR も TE も短いとき、長いとき、絵のざらつきはどう変わる？（雑音の大きさは同じ。信号が小さいほど目立つ）
// 3. 白質と灰白質が同じ明るさになる TR・TE をさがそう。そのとき、2 つは見分けられない
// 4. ★ TIS08 に 4 つ目の組織を考えるなら、T1・T2 をいくつにすると目立つ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = sigs08(...PRE08[0]), b = sigs08(...PRE08[1]);
  check('T1 強調（500 / 15 ms）：白質 > 灰白質 > 水（' + a.map((v) => fmtN(v, 2)).join('、') + '）', a[0] > a[1] * 1.05 && a[1] > a[2] * 1.05);
  check('T2 強調（4000 / 100 ms）：順番が逆になる。水 > 灰白質 > 白質（' + b.map((v) => fmtN(v, 2)).join('、') + '）', b[2] > b[1] * 1.05 && b[1] > b[0] * 1.05);
  let t = TIS08[0]; check('TR = T1、TE = 0 なら ρ の 63.2 %、TE = T2 で さらに 36.8 %', near(seSignal(t, t[1], 0), t[3] * (1 - Math.exp(-1)), 1e-12) && near(seSignal(t, 1e6, t[2]), t[3] * Math.exp(-1), 1e-12));
  let ok = true; for (let q of TIS08) { let m = rotMy([0, 0, 1], Math.PI / 2); for (let k = 0; k < 4; k++) { m = freeM(m, 700, q[1], q[2], 0); m = rotMy([0, 0, m[2]], Math.PI / 2); } let e = freeM(m, 20, q[1], q[2], 0); if (!near(q[3] * Math.hypot(e[0], e[1]), seSignal(q, 700, 20), 1e-9)) ok = false; }
  check('90°パルスを TR = 700 ms ごとにくり返す磁化の計算と一致（残った横の磁化を消す場合、3 組織、1e-9）', ok);
  let mono = true; for (let q of TIS08) for (let k = 1; k < 20; k++) if (!(seSignal(q, k * 300, 20) > seSignal(q, k * 300 - 300, 20) && seSignal(q, 500, k * 10) < seSignal(q, 500, k * 10 - 10))) mono = false; check('TR を長くすると信号は増え、TE を長くすると減る', mono && TIS08.every((q) => q[2] <= q[1]));
  let l = makeLabels(64), c = [0, 0, 0]; for (let v of l) if (v >= 0) c[v]++; check('断面の模型には 3 つの組織が全部ある（' + c.join('・') + ' マス）', c.every((v) => v > 100));
  reportSelfTest();
}

// ==================================================
// ここから下は「画像をつくる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（読影室：炭色の部屋、青白い画像の光、こはく色の印）
const ROOM = [22, 24, 28];               // 背景（炭色）
const INK = [238, 236, 228];             // 文字（オフホワイト）
const ICE = [158, 204, 240], AMB = [255, 186, 92], MINT = [140, 220, 176], ROSE = [255, 134, 134], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [160, 168, 182], PANEL = [33, 37, 44], LINEC = [78, 86, 100];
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
function tagNote(s, x, y, col, sz) {     // 絵の上に重ねる文字（うしろに暗い板）
  textSize(sz || 14); noStroke(); fill(ROOM[0], ROOM[1], ROOM[2], 215); rect(x - 6, y - (sz || 14) - 3, textWidth(s) + 12, (sz || 14) + 11, 4); note(s, x, y, col, sz || 14);
}
function roomBg() { background(...ROOM); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ雑音をくり返せる）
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
function poissonOf(lam) {               // 平均 lam のポアソン分布の乱数。小さい平均は「かけ算で数える」方法、50 以上は正規分布で近似（四捨五入、0 以上）
  if (!(lam > 0)) return 0;
  if (lam >= 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * randn()));
  let lim = Math.exp(-lam), k = 0, p = rnd(); while (p > lim) { k++; p *= rnd(); } return k;
}
// ---- 数の配列 → 白黒の絵（n × n のマス。p5 を通さず、小さなキャンバスに直接書く）
function grayNew(w, h) { let cv = document.createElement('canvas'); cv.width = w; cv.height = h; let cx = cv.getContext('2d'); return { cv, cx, id: cx.createImageData(w, h), w, h }; }
function grayPut(g, arr, lo, hi) {      // arr の値 lo → 黒、hi → 青白い白
  let d = g.id.data, k = 255 / (hi - lo || 1);
  for (let i = 0; i < g.w * g.h; i++) { let v = (arr[i] - lo) * k; v = v > 0 ? (v < 255 ? v : 255) : 0; d[4 * i] = v * 0.95; d[4 * i + 1] = v * 0.985; d[4 * i + 2] = v; d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDiff(g, arr, m) {          // プラスは こはく色、マイナスは 青、0 は黒（差の絵）
  let d = g.id.data;
  for (let i = 0; i < g.w * g.h; i++) { let t = clampv(arr[i] / m, -1, 1), a = Math.abs(t); d[4 * i] = a * (t > 0 ? 255 : 80); d[4 * i + 1] = a * (t > 0 ? 180 : 150); d[4 * i + 2] = a * (t > 0 ? 80 : 255); d[4 * i + 3] = 255; }
  g.cx.putImageData(g.id, 0, 0);
}
function grayDraw(g, x, y, w, h) {
  let c = drawingContext; c.save(); c.imageSmoothingEnabled = false; c.drawImage(g.cv, x, y, w, h); c.restore();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h);
}
// ---- 磁化の道具（ブロッホ方程式を、磁場といっしょに回る座標で）。M = [Mx, My, Mz]、つり合いは [0, 0, 1]
// 積分器は使わない：パルスは一瞬の回転、パルスのあいだは「厳密な解」（回転 + 指数関数の緩和）で進める
const GAMMA = 42.577;                    // 水素の原子核の γ/2π [MHz/T]
function rotMx(m, a) { let c = Math.cos(a), s = Math.sin(a); return [m[0], c * m[1] - s * m[2], s * m[1] + c * m[2]]; }    // x 軸のまわりに a [rad]
function rotMy(m, a) { let c = Math.cos(a), s = Math.sin(a); return [c * m[0] + s * m[2], m[1], -s * m[0] + c * m[2]]; }   // y 軸のまわりに a [rad]
function freeM(m, t, t1, t2, w) {        // 時間 t [ms] の自由な動き：横は角速度 w [rad/ms] で回りながら T2 で消え、縦は T1 で 1 にもどる
  let e1 = Math.exp(-t / t1), e2 = Math.exp(-t / t2), c = Math.cos(w * t), s = Math.sin(w * t);
  return [e2 * (c * m[0] - s * m[1]), e2 * (s * m[0] + c * m[1]), 1 + (m[2] - 1) * e1];
}
function lenM(m) { return Math.hypot(m[0], m[1], m[2]); }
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
