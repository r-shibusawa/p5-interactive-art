// ============================================
// 09 人工網膜の見え方の模型 ─ 目の中の小さな電極の 1 本 1 本が、小さな光の点（フォスフェン）を 1 つ見せる、と単純に考える。
// 画像をマス目に区切り、マスごとの平均の明るさを、点の明るさ（数段階）にする。光らない点（抜け）も混ぜる。
// 点の数・明るさの段階・抜けの割合を変えて、文字や記号がどこまで読めるかをためす。目を動かす（マウスで見る場所をずらす）と分かりやすくなる？
// しくみの模型です。本物の見え方は点がきれいに並ぶわけではなく、人によってもちがいます。使う画像は式で描いた図形だけ
// ↑↓ 点の数　← → 明るさの段階　Z X 抜けた点の割合　スペース 次の図形　H 元の画像をかくす　N 抜け方　R 最初から　S 画像を保存
// ============================================

const PX9 = 128;                         // 元の画像の 1 辺 [画素]
const GRIDS9 = [4, 8, 16, 32, 64];       // ★ 1 辺の点の数（4 → 16 個、64 → 4096 個）
const LEVELS9 = [2, 4, 8, 256];          // ★ 明るさの段階
const NOTE9 = ['E', 'F', 'H', 'A', '矢印 ↑', '矢印 →', '丸', 'コップ'];
const SHAPES9 = [                        // 図形 = 太い線分の集まり [x1, y1, x2, y2]（0〜1、左上が原点）
  [[0.3, 0.2, 0.3, 0.8], [0.3, 0.2, 0.7, 0.2], [0.3, 0.5, 0.65, 0.5], [0.3, 0.8, 0.7, 0.8]], [[0.3, 0.2, 0.3, 0.8], [0.3, 0.2, 0.7, 0.2], [0.3, 0.5, 0.65, 0.5]],
  [[0.3, 0.2, 0.3, 0.8], [0.7, 0.2, 0.7, 0.8], [0.3, 0.5, 0.7, 0.5]], [[0.5, 0.2, 0.28, 0.8], [0.5, 0.2, 0.72, 0.8], [0.37, 0.58, 0.63, 0.58]],
  [[0.5, 0.2, 0.5, 0.8], [0.5, 0.2, 0.3, 0.42], [0.5, 0.2, 0.7, 0.42]], [[0.2, 0.5, 0.8, 0.5], [0.8, 0.5, 0.58, 0.3], [0.8, 0.5, 0.58, 0.7]], null,
  [[0.3, 0.28, 0.35, 0.78], [0.35, 0.78, 0.58, 0.78], [0.58, 0.78, 0.63, 0.28], [0.3, 0.28, 0.63, 0.28], [0.63, 0.4, 0.78, 0.42], [0.78, 0.42, 0.75, 0.6], [0.75, 0.6, 0.6, 0.62]]];
let gi9 = 2, lv9 = 1, drop9 = 0.1, sh9 = 0, hide9 = false, seed9 = 1039, dots9 = null, src9 = null, imS9 = null, imD9 = null, dirty9 = true, off9 = [0, 0], acc9 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); imS9 = createImage(PX9, PX9); imD9 = createImage(320, 320); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { gi9 = 2; lv9 = 1; drop9 = 0.1; sh9 = 0; hide9 = false; seed9 = 1039; dirty9 = true; acc9 = []; }
// ---- 元の画像：線分までの距離から明るさ 0〜1（線の太さ 0.1、ふちは 1.5 画素でなめらかに）
function segDist9(x, y, s) { let dx = s[2] - s[0], dy = s[3] - s[1], t = clampv(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - s[0] - t * dx, y - s[1] - t * dy); }
function picture9(k, ox, oy) {           // 図形 k を (ox, oy) だけずらして描く
  let o = new Float64Array(PX9 * PX9), segs = SHAPES9[k];
  for (let j = 0; j < PX9; j++) for (let i = 0; i < PX9; i++) { let x = (i + 0.5) / PX9 - ox, y = (j + 0.5) / PX9 - oy, d = 9; if (segs) for (let s of segs) d = Math.min(d, segDist9(x, y, s)); else d = Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.28); o[j * PX9 + i] = clampv((0.05 - d) * (PX9 / 1.5) + 0.5, 0, 1); }
  return o;
}
function blockMean9(im, n) {             // n × n のマスごとの平均の明るさ
  let b = PX9 / n, o = new Float64Array(n * n); for (let j = 0; j < PX9; j++) for (let i = 0; i < PX9; i++) o[Math.floor(j / b) * n + Math.floor(i / b)] += im[j * PX9 + i] / (b * b); return o;
}
function quant9(v, L) { return L >= 256 ? v : Math.round(v * (L - 1)) / (L - 1); }            // 明るさを L 段階に丸める（256 は「丸めない」）
function phosphenes9(im, n, L, dropP, seed) { let o = blockMean9(im, n); rngPush(seed); for (let k = 0; k < o.length; k++) { let u = rnd(); o[k] = u < dropP ? 0 : quant9(o[k], L); } rngPop(); return o; }   // 点の明るさ。抜けた点は 0
function spread9(dt, n) { let b = PX9 / n, o = new Float64Array(PX9 * PX9); for (let j = 0; j < PX9; j++) for (let i = 0; i < PX9; i++) o[j * PX9 + i] = dt[Math.floor(j / b) * n + Math.floor(i / b)]; return o; }   // 点 → 画像（マスを同じ明るさで塗る）
function rmsErr9(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length); }
let tplC9 = {}; function templates9(n) { if (!tplC9[n]) tplC9[n] = SHAPES9.map((_, k) => blockMean9(picture9(k, 0, 0), n)); return tplC9[n]; }
function guess9(dt, n) { return argMax(templates9(n).map((t) => corrOf(t, dt))); }            // 見本とのいちばん高い相関で「読む」機械
function readRate9(n, L, dropP, m) {     // 少しずらした図形を、種つきの m 回ためして、機械が正しく読めた割合
  rngPush(9000 + n); let ok = 0; for (let q = 0; q < m; q++) { let k = q % 8, ox = rndRange(-0.06, 0.06), oy = rndRange(-0.06, 0.06), sd = rndInt(1e9); if (guess9(phosphenes9(picture9(k, ox, oy), n, L, dropP, sd), n) === k) ok++; } rngPop(); return ok / m;
}

function render9() {                     // 元の画像と、光の点の画像を作り直す
  let n = GRIDS9[gi9]; src9 = picture9(sh9, off9[0], off9[1]); dots9 = phosphenes9(src9, n, LEVELS9[lv9], drop9, seed9);
  imS9.loadPixels(); for (let i = 0; i < PX9 * PX9; i++) { let v = src9[i]; imS9.pixels[4 * i] = 20 + 220 * v; imS9.pixels[4 * i + 1] = 30 + 206 * v; imS9.pixels[4 * i + 2] = 46 + 180 * v; imS9.pixels[4 * i + 3] = 255; } imS9.updatePixels();
  imD9.loadPixels(); let c = 320 / n, sg = c * 0.19, prof = []; for (let d = 0; d <= Math.ceil(c * c); d++) prof.push(Math.exp(-d / (2 * sg * sg)));   // 1 つの点 = ぼんやり丸い光（ガウス形）
  for (let j = 0; j < 320; j++) for (let i = 0; i < 320; i++) { let gx = Math.floor(i / c), gy = Math.floor(j / c), dx = i + 0.5 - (gx + 0.5) * c, dy = j + 0.5 - (gy + 0.5) * c, v = dots9[gy * n + gx], w = v > 0 ? v * prof[Math.min(prof.length - 1, Math.round(dx * dx + dy * dy))] : 0, p = 4 * (j * 320 + i); imD9.pixels[p] = 10 + 236 * w; imD9.pixels[p + 1] = 14 + 218 * w; imD9.pixels[p + 2] = 22 + 158 * w; imD9.pixels[p + 3] = 255; }
  imD9.updatePixels(); dirty9 = false;
}
function draw() {
  dawnBg();
  let n = GRIDS9[gi9], L = LEVELS9[lv9];
  hudTitle('人工網膜の見え方の模型：限られた数の光の点で、どこまで読めるか', '↑↓ 点の数（' + n + ' × ' + n + '）　← → 明るさ（' + (L === 256 ? 'なめらか' : L + ' 段階') + '）　Z X 抜けた点（' + fmtN(100 * drop9, 0) + ' %）　スペース 次の図形　H 元の画像を' + (hide9 ? '見せる' : 'かくす') + '　N 抜け方　R 最初から　S 画像を保存　マウス 見る場所をずらす');
  let tx = clampv((mouseX - width / 2) / width, -0.5, 0.5) * 0.4, ty = clampv((mouseY - height / 2) / height, -0.5, 0.5) * 0.4;
  if (mouseX === 0 && mouseY === 0) tx = ty = 0;
  let nx = off9[0] + 0.12 * (tx - off9[0]), ny = off9[1] + 0.12 * (ty - off9[1]); if (Math.hypot(nx - off9[0], ny - off9[1]) > 2e-4) { off9 = [nx, ny]; dirty9 = true; }
  if (dirty9) render9();
  if (acc9.length < GRIDS9.length && frameCount % 4 === 0) acc9.push(readRate9(GRIDS9[acc9.length], L, drop9, 48));   // 1 回に 1 つずつ計算
  // ---- 左：光の点（大きく）。中：元の画像
  image(imD9, 50, 130, 440, 440); noFill(); stroke(...LINEC); strokeWeight(1); rect(50, 130, 440, 440); note('光の点（フォスフェン）' + n * n + ' 個で見た世界（模型）', 50, 118, INK, 15);
  let sx = 540; note('元の画像（式で描いた図形）', sx, 118, INK, 14); if (hide9) { panelBox(sx, 130, 210, 210); note('かくしています。左だけで読めますか？', sx + 8, 240, DIMC, 11); } else image(imS9, sx, 130, 210, 210);
  noFill(); stroke(...LINEC); rect(sx, 130, 210, 210);
  // ---- 中下：数字
  let rec = spread9(dots9, n), e = rmsErr9(rec, src9), gs = guess9(dots9, n), lost = 0; rngPush(seed9); for (let k = 0; k < n * n; k++) if (rnd() < drop9) lost++; rngPop();
  note('図形：' + (hide9 ? '？' : NOTE9[sh9]), sx, 376, INK, 16);
  note('抜けた点 ' + lost + ' / ' + n * n, sx, 402, DIMC, 13); note('元の画像との差（RMS） ' + fmtN(e, 3), sx, 424, DIMC, 13);
  note('見本と比べる機械の答え：' + (hide9 ? '（H で見る）' : NOTE9[gs]), sx, 454, hide9 ? DIMC : gs === sh9 ? OKC : BADC, 14);
  note('マウスでずらすと、マス目との当たり方が', sx, 490, DIMC, 13); note('変わる。何度も見ると形が分かってくる', sx, 508, DIMC, 13);
  // ---- 右：機械が読めた割合と、画像の差
  let g = { x: 850, y: 140, w: Math.max(240, width - 910), h: 200, x0: 0, x1: GRIDS9.length - 1, y0: 0, y1: 1 }, tick = (q) => { noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); GRIDS9.forEach((m, i) => text(m * m, gX(q, i), q.y + q.h + 4)); textAlign(LEFT, BASELINE); };
  plotAxes(g, '点の数', '機械が 8 つの図形から正しく読めた割合（48 回）', [], [0, 0.125, 0.5, 1]); tick(g); drawCurve(g, acc9, MINT, 2.5); noStroke(); fill(...MINT); acc9.forEach((a, i) => circle(gX(g, i), gY(g, a), 8));
  stroke(...INK); strokeWeight(1); line(gX(g, gi9), g.y, gX(g, gi9), g.y + g.h);
  let g2 = { x: 850, y: 440, w: g.w, h: 130, x0: 0, x1: GRIDS9.length - 1, y0: 0, y1: 0.4 }; plotAxes(g2, '点の数', '元の画像との差（丸めも抜けもないとき）', [], [0, 0.2, 0.4]); tick(g2);
  if (!errC9[sh9]) errC9[sh9] = GRIDS9.map((m) => { let p = picture9(sh9, 0, 0); return rmsErr9(spread9(blockMean9(p, m), m), p); });
  drawCurve(g2, errC9[sh9], AMBR, 2.5);
  // ---- 下：点の数をくらべる小さな図
  note('同じ図形を、点の数だけ変えると（丸め・抜けなし）', 50, 614, INK, 14);
  if (thumbK9 !== sh9) { thumbK9 = sh9; thumbs9 = GRIDS9.map((m) => { let im = createImage(m, m), b = blockMean9(picture9(sh9, 0, 0), m); im.loadPixels(); for (let i = 0; i < m * m; i++) { im.pixels[4 * i] = 16 + 230 * b[i]; im.pixels[4 * i + 1] = 24 + 208 * b[i]; im.pixels[4 * i + 2] = 36 + 144 * b[i]; im.pixels[4 * i + 3] = 255; } im.updatePixels(); return im; }); }
  drawingContext.imageSmoothingEnabled = false; if (!hide9) thumbs9.forEach((im, i) => image(im, 50 + i * 150, 628, 110, 110)); drawingContext.imageSmoothingEnabled = true;
  GRIDS9.forEach((m, i) => note(m * m + ' 個', 50 + i * 150, 756, i === gi9 ? MINT : DIMC, 13));
  note('点はちらつかせていません', 850, 640, DIMC, 13); note('機械は「見本と同じ形か」を比べるだけで、人の見え方とはちがう', 850, 662, DIMC, 13); note('しくみの模型です。本物の機器の見え方ではありません', 850, 684, DIMC, 13);
  drawSelfTest();
}
let errC9 = {}, thumbs9 = [], thumbK9 = -1;
function keyPressed() {
  let re = () => { dirty9 = true; acc9 = []; };
  if (key === UP_ARROW) { gi9 = Math.min(GRIDS9.length - 1, gi9 + 1); dirty9 = true; }
  if (key === DOWN_ARROW) { gi9 = Math.max(0, gi9 - 1); dirty9 = true; }
  if (key === RIGHT_ARROW) { lv9 = Math.min(LEVELS9.length - 1, lv9 + 1); re(); }
  if (key === LEFT_ARROW) { lv9 = Math.max(0, lv9 - 1); re(); }
  if (key === 'x' || key === 'X') { drop9 = Math.min(0.6, +(drop9 + 0.1).toFixed(1)); re(); }
  if (key === 'z' || key === 'Z') { drop9 = Math.max(0, +(drop9 - 0.1).toFixed(1)); re(); }
  if (key === ' ') { sh9 = (sh9 + 1) % SHAPES9.length; dirty9 = true; }
  if (key === 'h' || key === 'H') hide9 = !hide9;
  if (key === 'n' || key === 'N') { seed9++; dirty9 = true; }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('retinal_prosthesis', 'png');
  return false;
}

// やってみよう
// 1. H で元の画像をかくし、スペースで図形を変えて、となりの人に当ててもらおう。何個の点から読める？
// 2. 64 個（8 × 8）のとき、マウスで見る場所を動かすと、止めているときより読みやすい？
// 3. 明るさを 2 段階にするのと、抜けを 30 % にするのとでは、どちらが読みにくい？
// 4. ★ SHAPES9 に自分の図形（線分の集まり）を足してみよう（NOTE9 にも名前を足す）

// ---- 自己テスト（式で描いた図形だけを使う）
function selfTest() {
  selfTestResults = []; tplC9 = {};
  let p = SHAPES9.map((_, k) => picture9(k, 0, 0)), full = p.map((im) => rmsErr9(spread9(phosphenes9(im, PX9, 256, 0, 1), PX9), im));
  check('点の数 = 画素の数・丸めなし・抜けなしなら、元の画像と同じ（1e-9 以内、8 つの図形）', full.every((e) => e < 1e-9) && p.every((im) => sumOf(im) > 100));
  let mono = p.every((im) => { let e = [64, 32, 16, 8].map((n) => rmsErr9(spread9(blockMean9(im, n), n), im)); return e[0] < e[1] && e[1] < e[2] && e[2] < e[3]; });
  check('点を 64² → 32² → 16² → 8² と減らすと、どの図形でも差が大きくなる（入れ子のマス目の平均だから必ずそうなる）', mono);
  check('マスの平均をとっても、全体の平均の明るさは変わらない', [4, 16, 64].every((n) => near(meanOf(blockMean9(p[3], n)), meanOf(p[3]), 1e-12)));
  let q = phosphenes9(p[0], 16, 4, 0, 1);
  check('4 段階に丸めると、明るさは 0・1/3・2/3・1 のどれか', q.every((v) => near(v * 3, Math.round(v * 3), 1e-9)) && new Set(Array.from(q, (v) => Math.round(v * 3))).size === 4);
  let d0 = phosphenes9(p[0].map(() => 1), 64, 256, 0.3, 2), miss = d0.filter((v) => v === 0).length / 4096;
  check('抜けの割合 30 % の設定で、4096 個のうち ' + fmtN(100 * miss, 0) + ' % が光らない（±4 % 以内）', near(miss, 0.3, 0.04));
  let a4 = readRate9(4, 4, 0.1, 48), a32 = readRate9(32, 4, 0.1, 48);
  check('機械が読めた割合は、16 個の点（' + fmtN(100 * a4, 0) + ' %）より 1024 個の点（' + fmtN(100 * a32, 0) + ' %）のほうが 20 % 以上高い', a32 >= a4 + 0.2);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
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
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 統計の小さな道具
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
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
