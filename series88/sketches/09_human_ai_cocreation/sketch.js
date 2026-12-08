// ============================================
// 09 人と AI の分担 ─ 人がマウスでざっくり描いた絵を出発点に、拡散モデル（01 と同じしくみ、ここで学習）が仕上げる。
// 「人が決める割合」h で分担を変える：h = 1 なら人の絵そのまま、h = 0 なら人の絵は使わずに AI がノイズから全部描く。
// そのあいだは 07 の描き直しと同じで、人の絵にノイズを t = (1 − h)·40 段ぶん足してから、AI が t 段もどす。
// 下のグラフは、h ごとに「人の絵にどれだけ近いか」と「学習した図形にどれだけ近いか」を測ったもの
// ドラッグ 描く　E 消しゴム　C 全部消す　← → 人が決める割合 h　N 新しい種　S 画像を保存
// ============================================

const RES9 = 12, HID9 = 128, LR9 = 2e-3, NV9 = 6;   // ★ 画像の大きさ、かくれ層、学習率、仕上げる枚数
const HS9 = [0, 0.2, 0.4, 0.6, 0.8, 1];   // グラフで測る h
let set9, net9, steps9 = 0, hist9 = [], draw9, hIdx9 = 3, erase9 = false, seed9 = 1, outs9 = [], sweep9 = [], sweepRes9 = null, dirty9 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set9 = makeShapeSet(1000, 9, { res: RES9 });
  net9 = mlpNew([RES9 * RES9 + TFEAT, HID9, HID9, RES9 * RES9], 91);
  draw9 = new Float64Array(RES9 * RES9).fill(-1);   // 最初の絵：ざっくりした三角
  for (let y = 3; y <= 8; y++) for (let x = 6 - Math.floor((y - 3) / 1.3); x <= 5 + Math.ceil((y - 3) / 1.3); x++) draw9[y * RES9 + x] = 1;
  seedRng(909); restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function tOfH(h) { return Math.round((1 - h) * TSTEPS); }   // 人が決める割合 h → AI がもどす段数
function coCreate(xh, h, seed) {         // 分担の鎖を作る：h = 0 なら人の絵を使わず、純粋なノイズから
  let t = tOfH(h);
  return t >= TSTEPS ? chainNew(xh.length, seed) : chainNew(xh.length, seed, t, xh);
}
function eps9(x, t) { return predEps(net9, x, t, null); }
function restart9() {
  let h = HS9[hIdx9]; outs9 = []; for (let k = 0; k < NV9; k++) outs9.push(coCreate(draw9, h, seed9 * 10 + k));
  sweep9 = []; for (let a = 0; a < HS9.length; a++) for (let k = 0; k < 4; k++) { let c = coCreate(draw9, HS9[a], 500 + k); c.hi = a; sweep9.push(c); }
  sweepRes9 = null; dirty9 = false;
}
function nearTrain9(x) { return nearestIdx(x, set9.xs).d; }

function draw() {
  wallBg();
  let h = HS9[hIdx9];
  hudTitle('人と AI の分担：人が決める割合 h = ' + h + '（AI は ' + tOfH(h) + ' 段ぶん描き直す）', 'ドラッグ 描く　E 消しゴム（今：' + (erase9 ? '消す' : '描く') + '）　C 全部消す　← → 人が決める割合 h　N 新しい種　S 画像を保存');
  for (let k = 0; k < 3; k++) { hist9.push(diffTrainBatch(net9, set9.xs, null, 16, steps9 < 6000 ? LR9 : LR9 / 3)); steps9++; }
  if (frameCount % 300 === 0 && !mouseIsPressed) dirty9 = true;   // 5 秒ごとに、学習が進んだネットで仕上げ直す
  if (dirty9 && !mouseIsPressed) restart9();
  chainsAdvance(outs9, eps9, 24);
  if (chainsAdvance(sweep9, eps9, 30) && !sweepRes9) {
    sweepRes9 = HS9.map((_, a) => { let cs = sweep9.filter((c) => c.hi === a); return { me: meanOf(cs.map((c) => Math.sqrt(sqDist(c.x, draw9) / c.x.length))), tr: meanOf(cs.map((c) => nearTrain9(c.x))) }; });
  }
  // ---- 左：人の絵
  let sx = 40, sy = 140, cs = 22;
  note('人の絵（ドラッグで描く）', sx, sy - 14, INK, 14);
  drawPix(draw9, sx, sy, RES9 * cs, RES9);
  stroke(...LINEC); strokeWeight(1); for (let k = 1; k < RES9; k++) { line(sx + k * cs, sy, sx + k * cs, sy + RES9 * cs); line(sx, sy + k * cs, sx + RES9 * cs, sy + k * cs); }
  // 割合のスライダー
  let by = sy + RES9 * cs + 40;
  note('人が決める割合 h（← →）', sx, by - 10, INK, 14);
  for (let a = 0; a < HS9.length; a++) { let x = sx + a * 50, on = a === hIdx9; stroke(...(on ? BLUE : LINEC)); fill(...(on ? BLUE : PANEL)); rect(x, by, 44, 28, 14); noStroke(); fill(...(on ? PANEL : INK)); textSize(13); textAlign(CENTER, CENTER); text(HS9[a], x + 22, by + 14); }
  noStroke(); fill(...BLUE); rect(sx, by + 44, RES9 * cs * h, 14); fill(...ORANGE); rect(sx + RES9 * cs * h, by + 44, RES9 * cs * (1 - h), 14);
  note('人 ' + Math.round(h * 100) + '%', sx, by + 76, BLUE, 13); note('AI ' + Math.round((1 - h) * 100) + '%', sx + RES9 * cs - 56, by + 76, ORANGE, 13);
  // ---- 右上：仕上げた絵
  let rx = 360, ry = 140, rs = 110;
  note('AI が仕上げた絵（' + NV9 + ' 個の種）', rx, ry - 14, INK, 14);
  for (let k = 0; k < NV9; k++) drawPix(outs9[k].x, rx + k * (rs + 12), ry, rs, RES9);
  note(h === 1 ? 'h = 1：人の絵がそのまま残る（AI は何もしない）' : h === 0 ? 'h = 0：人の絵は使わない（AI がノイズから全部描く。どの種も人の絵と関係ない）' : '人の絵にノイズを ' + tOfH(h) + ' 段ぶん足して、AI が ' + tOfH(h) + ' 段もどす', rx, ry + rs + 22, DIMC, 13);
  // ---- 右下：h ごとの測定
  let g = { x: rx + 50, y: 340, w: 440, h: 260, x0: 0, x1: 1, y0: 0, y1: 1.2 };
  plotAxes(g, '人が決める割合 h', '平均のちがい（1 画素あたり、各 h で 4 枚）', [0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.4, 0.8, 1.2]);
  if (sweepRes9) {
    drawCurve(g, sweepRes9.map((r) => r.me), BLUE, 3, HS9); drawCurve(g, sweepRes9.map((r) => r.tr), ORANGE, 3, HS9);
    for (let a = 0; a < HS9.length; a++) { noStroke(); fill(...BLUE); circle(gX(g, HS9[a]), gY(g, sweepRes9[a].me), 8); fill(...ORANGE); circle(gX(g, HS9[a]), gY(g, sweepRes9[a].tr), 8); }
  } else note('測定中…', g.x + 16, g.y + 30, DIMC, 13);
  legend(g.x + g.w + 24, g.y + 20, [[BLUE, '人の絵とのちがい'], [ORANGE, 'いちばん近い学習画像とのちがい']]);
  note('h を上げると、人の絵に近づく（青が下がる）', g.x + g.w + 24, g.y + 80, DIMC, 13);
  note('h を下げると、学習した図形に近づく', g.x + g.w + 24, g.y + 100, DIMC, 13);
  note('（オレンジが下がる）', g.x + g.w + 24, g.y + 120, DIMC, 13);
  note('どこで分けるかは、作り手が決める', g.x + g.w + 24, g.y + 150, INK, 13);
  note('学習 ' + steps9 + ' 回　損失 ' + fmtN(meanOf(hist9.slice(-50)), 4) + '（目安 8000 回。5 秒ごとに仕上げ直す）', rx, 690, DIMC, 13);
  progressBar(rx, 704, 440, steps9 / 8000);
  drawSelfTest();
}
function paint9() {
  let cx = Math.floor((mouseX - 40) / 22), cy = Math.floor((mouseY - 140) / 22);
  if (cx >= 0 && cx < RES9 && cy >= 0 && cy < RES9) { draw9[cy * RES9 + cx] = erase9 ? -1 : 1; dirty9 = true; }
}
function mousePressed() {
  paint9();
  let by = 140 + RES9 * 22 + 40; for (let a = 0; a < HS9.length; a++) if (mouseX >= 40 + a * 50 && mouseX <= 84 + a * 50 && mouseY >= by && mouseY <= by + 28) { hIdx9 = a; dirty9 = true; }
}
function mouseDragged() { paint9(); }
function keyPressed() {
  if (key === RIGHT_ARROW) { hIdx9 = Math.min(HS9.length - 1, hIdx9 + 1); dirty9 = true; }
  if (key === LEFT_ARROW) { hIdx9 = Math.max(0, hIdx9 - 1); dirty9 = true; }
  if (key === 'e' || key === 'E') erase9 = !erase9;
  if (key === 'c' || key === 'C') { draw9.fill(-1); dirty9 = true; }
  if (key === 'n' || key === 'N') { seed9++; dirty9 = true; }
  if (key === 's' || key === 'S') saveCanvas('cocreation', 'png');
  return false;
}

// やってみよう
// 1. へたな円を描いて、h = 0.4 と 0.6 で仕上げよう。人の「意図」が残るのはどこまで？
// 2. 学習データにない形（星やハート）を描くと、h を下げたとき何に変わる？
// 3. 自分の作品で「人が決めたところ」と「AI が決めたところ」を説明できるのは、どの h まで？
// 4. 作品に AI を使ったと書くとき、どんな情報があると見る人に伝わる？（スライドの「作品・データ・権利」）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tn = mlpNew([RES9 * RES9 + TFEAT, 20, 20, RES9 * RES9], 9), fe = (x, t) => predEps(tn, x, t, null);
  let d1 = new Float64Array(RES9 * RES9).fill(-1), d2 = new Float64Array(RES9 * RES9).fill(-1);
  for (let i = 30; i < 70; i++) d1[i] = 1; for (let i = 80; i < 130; i += 2) d2[i] = 1;
  let run = (xh, h, s) => { let c = coCreate(xh, h, s); while (c.t > 0) chainStep(c, fe); return c.x; };
  check('h = 1：仕上げた絵は人の絵とまったく同じ', intHash([run(d1, 1, 3)]) === intHash([d1]) && intHash([run(d2, 1, 3)]) === intHash([d2]));
  let a = run(d1, 0, 4), b = run(d2, 0, 4);
  check('h = 0：人の絵が 2 つともちがっても、同じ種なら同じ絵（人の絵を使わない）', intHash([a]) === intHash([b]) && intHash([d1]) !== intHash([d2]));
  let ok = true; for (let k = 1; k < HS9.length; k++) if (!(tOfH(HS9[k]) < tOfH(HS9[k - 1]))) ok = false;
  check('h を上げると AI がもどす段数は減る（h = 0 → ' + TSTEPS + ' 段、h = 1 → 0 段）', ok && tOfH(0) === TSTEPS && tOfH(1) === 0);
  let c = coCreate(d1, 0.6, 7), z = chainNew(d1.length, 7).x, t = tOfH(0.6), ok2 = true;
  for (let i = 0; i < d1.length; i++) if (!near(c.x[i], Math.sqrt(ABAR[t]) * d1[i] + Math.sqrt(1 - ABAR[t]) * z[i], 1e-12)) ok2 = false;
  check('h = 0.6 の出発点 = √ā_' + t + '·（人の絵）+ √(1 − ā_' + t + ')·ノイズ（閉じた式）', ok2 && c.t === t);
  let st = (h) => { let s = 0; for (let k = 0; k < 50; k++) s += Math.sqrt(sqDist(coCreate(d1, h, 100 + k).x, d1) / d1.length); return s / 50; }, sd = HS9.map(st), mono = true;
  for (let k = 1; k < sd.length; k++) if (!(sd[k] < sd[k - 1])) mono = false;
  check('人の割合が大きいほど、AI の出発点は人の絵に近い（50 個の種の平均：' + sd.map((v) => fmtN(v, 2)).join(' > ') + '）', mono && sd[sd.length - 1] === 0);
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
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
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな図形の画像（学習データ）。本物の画像は使わず、ここで 1 枚ずつ描いて作る
// 値は −1（紙の白）〜 +1（インク）。色つきは R, G, B の 3 面（白い紙 = +1, +1, +1）
const SHAPE_NAMES = ['円', '四角', '三角', '十字', '線'];
const SIZE_NAMES = ['小さい', '大きい'];
const COLOR_NAMES = ['赤い', '青い', '緑の', '黄色い'];
const INK_RGB = [[0.80, 0.16, 0.13], [0.14, 0.32, 0.74], [0.10, 0.56, 0.30], [0.94, 0.72, 0.06]];   // 0〜1
function randomSpec(nShape) {          // 乱数を引く順番はいつも同じ：形 → 大きさ → 色 → ずれ x → ずれ y → 向き
  return { shape: rndInt(nShape || 5), size: rndInt(2), col: rndInt(4), jx: rndRange(-1, 1), jy: rndRange(-1, 1), ang: rndInt(4) };
}
function insideShape(sp, dx, dy, s) {  // 中心からのずれ (dx, dy)（y は下向き）、半分の大きさ s
  if (sp.shape === 0) return dx * dx + dy * dy <= s * s;
  if (sp.shape === 1) return Math.abs(dx) <= 0.82 * s && Math.abs(dy) <= 0.82 * s;
  if (sp.shape === 2) return dy >= -s && dy <= 0.8 * s && Math.abs(dx) <= (dy + s) / 1.8;
  if (sp.shape === 3) return (Math.abs(dx) <= 0.32 * s && Math.abs(dy) <= s) || (Math.abs(dy) <= 0.32 * s && Math.abs(dx) <= s);
  if (sp.shape === 5) { let r2 = dx * dx + dy * dy; return r2 <= s * s && r2 >= 0.36 * s * s; }   // 輪（08 の「新しい作風」でだけ使う）
  let a = (sp.ang * Math.PI) / 4, al = dx * Math.cos(a) + dy * Math.sin(a), pe = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(al) <= 1.1 * s && Math.abs(pe) <= Math.max(0.6, 0.26 * s);
}
function coverOf(sp, res) {            // 各ピクセルのうち図形がおおう割合（4 × 4 の点で数える）→ 長さ res × res
  let c = new Float64Array(res * res), s = res * (sp.size ? 0.36 : 0.23), cx = res / 2 + sp.jx, cy = res / 2 + sp.jy;
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    let n = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (insideShape(sp, x + (sx + 0.5) / 4 - cx, y + (sy + 0.5) / 4 - cy, s)) n++;
    c[y * res + x] = n / 16;
  }
  return c;
}
function makeSprite(sp, res, rgb) {    // rgb なら長さ 3·res²（R の面、G の面、B の面）
  let c = coverOf(sp, res), P = res * res;
  if (!rgb) { let o = new Float64Array(P); for (let i = 0; i < P; i++) o[i] = 2 * c[i] - 1; return o; }
  let o = new Float64Array(3 * P), ink = INK_RGB[sp.col];
  for (let ch = 0; ch < 3; ch++) for (let i = 0; i < P; i++) o[ch * P + i] = 2 * ((1 - c[i]) + c[i] * ink[ch]) - 1;
  return o;
}
function makeShapeSet(n, seed, opt) {  // opt = { res, rgb, nShape, weights（形ごとの割合）, allow(spec) → 使うか }
  opt = opt || {}; let res = opt.res || 12, out = [], specs = [];
  rngPush(seed);
  for (let tries = 0; out.length < n && tries < n * 50; tries++) {
    let sp = randomSpec(opt.nShape);
    if (opt.weights) {                 // 形を割合で選び直す（乱数を 1 つ余分に引く）
      let u = rnd(), acc = 0, tot = sumOf(opt.weights);
      for (let k = 0; k < opt.weights.length; k++) { acc += opt.weights[k] / tot; if (u < acc || k === opt.weights.length - 1) { sp.shape = k; break; } }
    }
    if (opt.allow && !opt.allow(sp)) continue;
    specs.push(sp); out.push(makeSprite(sp, res, opt.rgb));
  }
  rngPop();
  return { xs: out, specs, res, rgb: !!opt.rgb, dim: out.length ? out[0].length : 0 };
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 小さな画像を大きく描く（1 ピクセル = 1 マス。ぼかさない）
let pixBuf = {};
function drawPix(arr, x, y, sz, res, rgb) {
  let k = res + (rgb ? 'c' : 'g'), im = pixBuf[k], P = res * res;
  if (!im) { im = pixBuf[k] = createImage(res, res); }
  im.loadPixels();
  for (let i = 0; i < P; i++) {
    let r, g, b;
    if (rgb) { r = (arr[i] + 1) * 127.5; g = (arr[P + i] + 1) * 127.5; b = (arr[2 * P + i] + 1) * 127.5; }
    else { let t = clampv((arr[i] + 1) / 2, 0, 1); r = PAPER[0] + (INK[0] - PAPER[0]) * t; g = PAPER[1] + (INK[1] - PAPER[1]) * t; b = PAPER[2] + (INK[2] - PAPER[2]) * t; }
    im.pixels[4 * i] = clampv(r, 0, 255); im.pixels[4 * i + 1] = clampv(g, 0, 255); im.pixels[4 * i + 2] = clampv(b, 0, 255); im.pixels[4 * i + 3] = 255;
  }
  im.updatePixels();
  drawingContext.imageSmoothingEnabled = false; image(im, x, y, sz, sz); drawingContext.imageSmoothingEnabled = true;
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x - 0.5, y - 0.5, sz + 1, sz + 1);
}
// ---- 小さなニューラルネット（全結合、かくれ層は ReLU、出力はそのまま）。逆伝播は手書き、学習は Adam
function mlpNew(sizes, seed) {
  let m = { sizes: sizes.slice(), L: [], t: 0 };
  rngPush(seed);
  for (let l = 0; l + 1 < sizes.length; l++) {
    let ni = sizes[l], no = sizes[l + 1], W = new Float64Array(no * ni), sc = Math.sqrt(2 / ni);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    m.L.push({ ni, no, W, b: new Float64Array(no), gW: new Float64Array(no * ni), gb: new Float64Array(no),
      mW: new Float64Array(no * ni), vW: new Float64Array(no * ni), mb: new Float64Array(no), vb: new Float64Array(no) });
  }
  rngPop();
  return m;
}
function mlpForward(m, x) {            // 戻り値：各層の出力の列（最後が答え）。逆伝播で使う
  let acts = [x];
  for (let l = 0; l < m.L.length; l++) {
    let La = m.L[l], a = acts[l], o = new Float64Array(La.no), last = l === m.L.length - 1;
    for (let j = 0; j < La.no; j++) {
      let s = La.b[j], r = j * La.ni;
      for (let i = 0; i < La.ni; i++) s += La.W[r + i] * a[i];
      o[j] = last || s > 0 ? s : 0;
    }
    acts.push(o);
  }
  return acts;
}
function mlpOut(m, x) { let a = mlpForward(m, x); return a[a.length - 1]; }
function mlpBackward(m, acts, dOut) {  // 出力の勾配 dOut から、重みの勾配を足しこむ。戻り値は入力の勾配
  let d = dOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let La = m.L[l], a = acts[l], dIn = new Float64Array(La.ni);
    for (let j = 0; j < La.no; j++) {
      let g = d[j]; if (g === 0) continue;
      let r = j * La.ni; La.gb[j] += g;
      for (let i = 0; i < La.ni; i++) { La.gW[r + i] += g * a[i]; dIn[i] += g * La.W[r + i]; }
    }
    if (l > 0) for (let i = 0; i < La.ni; i++) if (!(a[i] > 0)) dIn[i] = 0;   // ReLU
    d = dIn;
  }
  return d;
}
function mlpZeroGrad(m) { for (let La of m.L) { La.gW.fill(0); La.gb.fill(0); } }
function adamUpdate(p, g, mm, vv, lr, t, sc) {   // 1 つの配列を Adam で更新（sc = 勾配にかける数）
  let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
  for (let i = 0; i < p.length; i++) {
    let gi = g[i] * sc; mm[i] = b1 * mm[i] + (1 - b1) * gi; vv[i] = b2 * vv[i] + (1 - b2) * gi * gi;
    p[i] -= (lr * mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
  }
}
function mlpAdam(m, lr, sc) { m.t++; for (let La of m.L) { adamUpdate(La.W, La.gW, La.mW, La.vW, lr, m.t, sc); adamUpdate(La.b, La.gb, La.mb, La.vb, lr, m.t, sc); } mlpZeroGrad(m); }
function mlpCopy(m) { let c = { sizes: m.sizes.slice(), t: m.t, L: [] }; for (let La of m.L) { let o = {}; for (let k in La) o[k] = La[k] && La[k].slice ? La[k].slice() : La[k]; c.L.push(o); } return c; }
// ---- 拡散モデルの道具：ノイズの予定表、時刻の特徴、学習 1 回、生成（DDPM と DDIM）
// ネットは「もとの画像 x0′」を予想し、そこから ε′ = (x_t − √ᾱ_t·x0′) / √(1 − ᾱ_t) を計算する
// （小さなネットでは、ε をそのまま当てるより、x0′ を当てるほうがずっと早く学習できる。式の上では同じもの）
const TSTEPS = 40;                     // ★ ノイズを足す段数 T
const TFEAT = 8;                       // 時刻の特徴の数（sin と cos を 4 組）
let BETA_T = [0], ABAR = [1];          // ABAR[t] = ᾱ_t = (1 − β_1)…(1 − β_t)
(function () {                         // コサインの予定表：ᾱ がなめらかに 1 → 0 へ
  let f = (t) => Math.cos(((t / TSTEPS + 0.008) / 1.008) * Math.PI / 2) ** 2;
  for (let t = 1; t <= TSTEPS; t++) { let b = Math.min(0.999, 1 - f(t) / f(t - 1)); BETA_T.push(b); ABAR.push(ABAR[t - 1] * (1 - b)); }
})();
function timeFeat(t) { let o = []; for (let k = 0; k < 4; k++) { let w = Math.PI * (1 << k) * t / TSTEPS; o.push(Math.sin(w), Math.cos(w)); } return o; }
function denoiserIn(xt, t, cond) {     // ネットへの入力 = ノイズ入りの画像 + 時刻の特徴 + 条件（なければ空）
  let D = xt.length, c = cond || [], v = new Float64Array(D + TFEAT + c.length), tf = timeFeat(t);
  v.set(xt, 0); for (let k = 0; k < TFEAT; k++) v[D + k] = tf[k]; for (let k = 0; k < c.length; k++) v[D + TFEAT + k] = c[k];
  return v;
}
function noisyAt(x0, t, eps) {         // 閉じた式：x_t = √ᾱ_t·x0 + √(1 − ᾱ_t)·ε
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(x0.length);
  for (let i = 0; i < x0.length; i++) o[i] = a * x0[i] + s * eps[i];
  return o;
}
function predEps(net, xt, t, cond) {   // ε′ の予想（x0′ から計算）
  let x0 = mlpOut(net, denoiserIn(xt, t, cond)), a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = (xt[i] - a * x0[i]) / s;
  return o;
}
function diffTrainBatch(net, xs, conds, B, lr, opt) {   // 学習を 1 回（B 枚）。戻り値は平均の損失 |x0′ − x0|²
  opt = opt || {}; let loss = 0, D = xs[0].length, wsum = 0;
  for (let b = 0; b < B; b++) {
    let i = opt.pick ? opt.pick() : rndInt(xs.length), t = 1 + rndInt(TSTEPS), eps = randnVec(D), w = opt.wts ? opt.wts[i] : 1;
    let c = conds ? conds[i] : null;
    if (opt.drop && rnd() < opt.drop) c = new Float64Array(c.length);   // 条件を消す（0 のベクトル = 「条件なし」）
    let acts = mlpForward(net, denoiserIn(noisyAt(xs[i], t, eps), t, c)), out = acts[acts.length - 1], g = new Float64Array(D);
    for (let k = 0; k < D; k++) { let e = out[k] - xs[i][k]; loss += (w * e * e) / D; g[k] = (2 * w * e) / D; }
    let dIn = mlpBackward(net, acts, g); wsum += w;
    if (opt.onCondGrad) opt.onCondGrad(i, dIn.subarray(D + TFEAT));      // 条件の勾配（03：単語ベクトルの学習）
  }
  mlpAdam(net, lr, 1 / B);
  return loss / Math.max(1e-12, wsum);
}
function x0FromEps(xt, eps, t) {       // ε′ から、もとの画像の予想 x0′（−1〜1 に切りそろえる）
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = Math.max(-1, Math.min(1, (xt[i] - s * eps[i]) / a));
  return o;
}
function ddpmStep(xt, eps, t, z) {     // 1 段もどす（DDPM）：x0′ と x_t の重みつきの和 + ノイズ（t = 1 ならノイズなし）
  let x0 = x0FromEps(xt, eps, t), ab = ABAR[t], abp = ABAR[t - 1], bt = BETA_T[t];
  let c0 = (Math.sqrt(abp) * bt) / (1 - ab), ct = (Math.sqrt(1 - bt) * (1 - abp)) / (1 - ab), sd = Math.sqrt((bt * (1 - abp)) / (1 - ab));
  let o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = c0 * x0[i] + ct * xt[i] + (t > 1 ? sd * z[i] : 0);
  return o;
}
function ddimStep(xt, eps, t, tp) {    // DDIM（ノイズを足さない）：t → tp（tp < t）へ一気に。tp = 0 なら x0′
  let x0 = x0FromEps(xt, eps, t), o = new Float64Array(xt.length), a = Math.sqrt(ABAR[tp]), s = Math.sqrt(1 - ABAR[tp]);
  for (let i = 0; i < xt.length; i++) o[i] = a * x0[i] + s * eps[i];
  return tp === 0 ? x0 : o;
}
function cfgEps(eu, ec, w) { let o = new Float64Array(eu.length); for (let i = 0; i < eu.length; i++) o[i] = eu[i] + w * (ec[i] - eu[i]); return o; }   // ガイダンスの混ぜ方
function chainNew(D, seed, tStart, x0) {   // 生成の鎖：t = tStart から 1 段ずつもどす。x0 があれば「そこにノイズを足した点」から（07・09・15）
  rngPush(seed); let z = randnVec(D), zs = []; for (let t = 0; t <= TSTEPS; t++) zs.push(randnVec(D)); rngPop();
  tStart = tStart === undefined ? TSTEPS : tStart;
  return { x: x0 ? (tStart > 0 ? noisyAt(x0, tStart, z) : x0.slice()) : z, t: tStart, zs, snaps: [] };
}
function chainStep(ch, epsFn) {        // 1 段もどす。epsFn(x, t) → ε′。終わったら ch.t = 0
  if (ch.t <= 0) return;
  ch.x = ddpmStep(ch.x, epsFn(ch.x, ch.t), ch.t, ch.zs[ch.t]); ch.t--;
}
function chainsAdvance(chs, epsFn, budget) {   // たくさんの鎖を、合わせて budget 段だけ進める（1 フレームに少しずつ）。全部終わったら true
  let used = 0, left = true;
  while (used < budget && left) { left = false; for (let c of chs) if (c.t > 0 && used < budget) { chainStep(c, epsFn); used++; left = left || c.t > 0; } }
  return chs.every((c) => c.t === 0);
}
// ---- いちばん近い画像（総当たり）
function sqDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - b[i]; s += d * d; } return s; }
function nearestIdx(x, xs) { let bi = -1, bd = Infinity; for (let i = 0; i < xs.length; i++) { let d = sqDist(x, xs[i]); if (d < bd) { bd = d; bi = i; } } return { i: bi, d: Math.sqrt(bd / x.length) }; }   // d = 1 ピクセルあたりの差（RMS）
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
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
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
