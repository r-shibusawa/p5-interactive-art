// ============================================
// 03 側抑制 ─ となりどうしの細胞が抑え合うと、明るさの「境目」が強調される（マッハの帯）。
// 出力 = 自分の入力 − K × まわりの細胞の重みつき平均。明るい側は境目のすぐ横でもっと明るく、暗い側はもっと暗く見える。
// M で「入力を使って抑える」（順方向）と「出力を使って抑え合う」（相互。カブトガニの眼で調べられた形）を切りかえる。
//   一様な所の出力は、順方向なら (1 − K) × 入力、相互なら 入力 / (1 + K)
// 1〜4 入力の形　↑↓ 抑制の強さ K　← → 抑制の広がり　M 順方向／相互　S 画像を保存
// （この帯が「見える」錯視としての話は series48）
// ============================================

const NC3 = 160;                         // 細胞の数（1 列）
const DARK3 = 0.3, BRIGHT3 = 0.7;        // ★ 入力の暗い所と明るい所
const SHAPE3 = ['段差（ステップ）', '坂（ランプ）', '階段', '細い線と太い線'];
let kInh = 0.6, wid3 = 4, shape3 = 1, mutual3 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function input3(s) {                     // 入力の明るさ（0〜1）
  let o = new Float64Array(NC3);
  for (let i = 0; i < NC3; i++) {
    if (s === 0) o[i] = i < NC3 / 2 ? DARK3 : BRIGHT3;
    else if (s === 1) o[i] = DARK3 + (BRIGHT3 - DARK3) * clampv((i - 65) / 30, 0, 1);
    else if (s === 2) o[i] = 0.2 + 0.15 * Math.floor(i / 32);
    else o[i] = (i >= 38 && i < 41) || (i >= 80 && i < 120) ? BRIGHT3 : DARK3;
  }
  return o;
}
function surroundMean(a, wid) {          // まわりの重みつき平均（自分は入れない。重みはガウス、合計 1。はしの外は、はしの値）
  let r = Math.ceil(3 * wid), ws = 0, o = new Float64Array(a.length), n = a.length, wt = [];
  for (let k = 1; k <= r; k++) { let w = Math.exp((-k * k) / (2 * wid * wid)); wt.push(w); ws += 2 * w; }
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 1; k <= r; k++) s += wt[k - 1] * (a[Math.max(0, i - k)] + a[Math.min(n - 1, i + k)]); o[i] = s / ws; }
  return o;
}
function inhibit(a, k, wid) { let m = surroundMean(a, wid); return a.map((v, i) => v - k * m[i]); }   // 順方向：入力で抑える
function inhibitMutual(a, k, wid) {      // 相互：r = 入力 − K·（まわりの r の平均）。つり合うまで 60 回くり返す（K < 1 なので収束する）
  let r = Float64Array.from(a);
  for (let it = 0; it < 60; it++) { let m = surroundMean(r, wid); r = a.map((v, i) => v - k * m[i]); }
  return r;
}

function draw() {
  tankBg();
  hudTitle('側抑制：となりを抑え合うと、境目が目立つ', '1〜4 入力の形　↑↓ 抑制の強さ K　← → 抑制の広がり　M 順方向／相互　S 画像を保存');
  let a = input3(shape3), r = (mutual3 ? inhibitMutual : inhibit)(a, kInh, wid3), flat = mutual3 ? 1 / (1 + kInh) : 1 - kInh;
  let x = 80, w = Math.min(860, width - 400), cw = w / NC3;
  let strip = (arr, y, sc, name) => { noStroke(); for (let i = 0; i < NC3; i++) { fill(...grayOf(arr[i] * sc)); let p = Math.round(x + i * cw); rect(p, y, Math.round(x + (i + 1) * cw) - p, 70); } note(name, x, y - 8, INK, 14); };
  strip(a, 118, 1.15, '入力（光の強さ）：' + SHAPE3[shape3]);
  strip(r, 228, 1.15 / flat, '側抑制のあとの出力（一様な所の明るさをそろえて表示）');
  let rn = Array.from(r, (v) => v / flat), top = Math.max(1, ...rn), bot = Math.min(0, ...rn);   // 一様な所が入力と同じ高さになるようにそろえる
  let g = { x, y: 350, w, h: Math.min(300, height - 460), x0: 0, x1: NC3 - 1, y0: bot, y1: top };
  plotAxes(g, '細胞の番号（場所）', '強さ', [0, 40, 80, 120], [0, 0.5, 1]);
  drawCurve(g, rn, CORAL, 3); drawCurve(g, a, GOLD, 1.8);
  // ---- 右：配線の図と数字
  let rx = x + w + 40;
  legend(rx, 130, [[GOLD, '入力'], [CORAL, '側抑制のあと（÷ ' + fmtN(flat, 2) + ' でそろえた）']]);
  let bx = rx + 20, by = 250;
  for (let i = 0; i < 5; i++) {
    let px = bx + i * 56, on = i === 2;
    stroke(...(on ? CORAL : DIMC)); strokeWeight(2); line(px, by, px, by + 60); noStroke(); fill(...GOLD); ellipse(px, by, 16, 16); fill(...(on ? CORAL : DIMC)); ellipse(px, by + 70, 20, 20);
    if (!on) { stroke(...TEAL); strokeWeight(1 + 3 * kInh * (Math.abs(i - 2) === 1 ? 1 : 0.4)); if (mutual3) line(px + (i < 2 ? 10 : -10), by + 70, bx + 112 + (i < 2 ? -12 : 12), by + 70); else line(px, by + 10, bx + 112 + (i < 2 ? -9 : 9), by + 62); }
  }
  note('入力', bx + 246, by + 5, GOLD, 12); note('出力', bx + 246, by + 75, INK, 12);
  note('青緑の線 = 抑制（中央の細胞へ）', rx, by + 110, TEAL, 13);
  let ty = by + 150;
  note(mutual3 ? '相互：出力どうしが抑え合う' : '順方向：まわりの入力が抑える', rx, ty, INK, 15);
  note('抑制の強さ K = ' + fmtN(kInh, 1) + '　広がり σ = ' + wid3 + ' 個', rx, ty + 26, INK, 14);
  note('一様な所：入力 × ' + (mutual3 ? '1 / (1 + K)' : '(1 − K)') + ' = ' + fmtN(flat, 2) + ' 倍', rx, ty + 50, TEAL, 14);
  if (shape3 === 0) {
    let h = NC3 / 2;
    note('明るい側のふくらみ +' + fmtN(r[h] - flat * BRIGHT3, 3), rx, ty + 82, CORAL, 14); note('暗い側のへこみ −' + fmtN(flat * DARK3 - r[h - 1], 3), rx, ty + 104, CORAL, 14);
    if (!mutual3) note('（どちらも K × 段差 / 2 = ' + fmtN((kInh * (BRIGHT3 - DARK3)) / 2, 3) + '）', rx, ty + 124, DIMC, 13);
  } else if (shape3 === 1) { note('坂の「曲がり角」に、入力にはない', rx, ty + 82, CORAL, 14); note('明るい帯と暗い帯ができる（マッハの帯）', rx, ty + 102, CORAL, 14); }
  note('出力は「絶対の明るさ」より「まわりとの差」', rx, ty + 160, DIMC, 13); note('を伝える。情報をへらす前処理', rx, ty + 178, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '4') shape3 = +key - 1;
  if (key === UP_ARROW) kInh = Math.min(0.9, Math.round(kInh * 10 + 1) / 10);
  if (key === DOWN_ARROW) kInh = Math.max(0, Math.round(kInh * 10 - 1) / 10);
  if (key === RIGHT_ARROW) wid3 = Math.min(12, wid3 + 1);
  if (key === LEFT_ARROW) wid3 = Math.max(1, wid3 - 1);
  if (key === 'm' || key === 'M') mutual3 = !mutual3;
  if (key === 's' || key === 'S') saveCanvas('lateral_inhibition', 'png');
  return false;
}

// やってみよう
// 1. 2（坂）を選び、K を 0 から上げていこう。帯はどこに出てくる？
// 2. ← → で広がりを変えると、帯の太さはどうなる？
// 3. 4（細い線と太い線）で、太い帯の中央と、はしの明るさをくらべよう
// 4. M で相互の抑制にすると、帯のとなりにもう 1 本、弱い帯が見える？（1 の段差で見よう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let u = new Float64Array(NC3).fill(0.5), f1 = inhibit(u, 0.6, 4), f2 = inhibitMutual(u, 0.6, 4);
  check('一様な入力：順方向の出力はどこでも (1 − K) × 入力', f1.every((v) => near(v, 0.4 * 0.5, 1e-12)));
  check('一様な入力：相互の抑制では 入力 / (1 + K)', f2.every((v) => near(v, 0.5 / 1.6, 1e-9)));
  let a = input3(0), r = inhibit(a, 0.6, 4), h = NC3 / 2, hiF = 0.4 * BRIGHT3, loF = 0.4 * DARK3;
  check('段差：明るい側に行きすぎ、暗い側にへこみができ、大きさはどちらも K × 段差 / 2', near(r[h] - hiF, 0.6 * 0.4 / 2, 1e-12) && near(loF - r[h - 1], 0.6 * 0.4 / 2, 1e-12));
  check('ふくらみがいちばん大きいのは境目のすぐ横、遠くでは一様な値にもどる', argMax(r) === h && argMax(r.map((v) => -v)) === h - 1 && near(r[h + 40], hiF, 1e-12) && near(r[h - 40], loF, 1e-12));
  let rp = inhibit(input3(1), 0.6, 4), iM = argMax(rp), im = argMax(rp.map((v) => -v));
  check('坂：明るい帯は坂の上の角（95 番）、暗い帯は下の角（65 番）のすぐ近く（' + iM + ' 番と ' + im + ' 番）', Math.abs(iM - 95) <= 4 && Math.abs(im - 65) <= 4 && rp[iM] > hiF + 0.005 && rp[im] < loF - 0.005);
  check('K = 0 なら、出力は入力とまったく同じ', inhibit(a, 0, 4).every((v, i) => v === a[i]));
  let q = inhibitMutual(a, 0.6, 4), m = surroundMean(q, 4), res = 0; for (let i = 0; i < NC3; i++) res = Math.max(res, Math.abs(q[i] - (a[i] - 0.6 * m[i])));
  check('相互の抑制は、つり合いの式 r = 入力 − K·（まわりの r）を満たし、段差に行きすぎができる', res < 1e-9 && q[h] > BRIGHT3 / 1.6 + 0.02);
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
// ---- 画像の道具：img = { w, h, d }（d は明るさの配列）。ガウスのぼかしは横 → たての 2 回のたたみこみ
function gaussK(sig) {                   // 合計が 1 のガウスの重み（中心から 4σ まで）
  let r = Math.max(1, Math.ceil(4 * sig)), k = new Float64Array(2 * r + 1), s = 0;
  for (let i = -r; i <= r; i++) { k[i + r] = Math.exp((-i * i) / (2 * sig * sig)); s += k[i + r]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return k;
}
function blurImg(im, sig) {              // はしの外は、はしの値がつづいているとみなす
  let k = gaussK(sig), r = (k.length - 1) / 2, w = im.w, h = im.h, t = new Float64Array(w * h), o = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = x + i; q = q < 0 ? 0 : q >= w ? w - 1 : q; s += k[i + r] * im.d[y * w + q]; } t[y * w + x] = s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) { let q = y + i; q = q < 0 ? 0 : q >= h ? h - 1 : q; s += k[i + r] * t[q * w + x]; } o[y * w + x] = s; }
  return { w, h, d: o };
}
function paintInto(pim, im, f) {         // 明るさの配列 → p5 の画像（f(値) が [r, g, b] を返す）
  pim.loadPixels();
  for (let i = 0; i < im.d.length; i++) { let c = f(im.d[i]); pim.pixels[4 * i] = c[0]; pim.pixels[4 * i + 1] = c[1]; pim.pixels[4 * i + 2] = c[2]; pim.pixels[4 * i + 3] = 255; }
  pim.updatePixels();
}
function grayOf(v) { let g = 255 * clampv(v, 0, 1); return [g, g, g]; }
function signColor(t) {                  // −1〜+1 → 青緑（−）・暗い色（0）・サンゴ色（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 140, 110] : [70, 190, 215], z = [14, 34, 40];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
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
