// ============================================
// 04 眼の光学 ─ 角膜と水晶体を「1 枚のうすいレンズ」とみなし、網膜に像を結ぶようすを光線で見る。
// レンズの式：1/f = 1/do + 1/di（do 物までの距離、di 像までの距離。逆数の単位はジオプトリー D = 1/m）
// 近くを見るときは水晶体を厚くして、レンズを強くする（調節）。眼の奥行きが長いと、遠くの像が網膜の手前にできる（近視の模型）。
// ふつう教科書では、角膜から網膜まで約 24 mm の眼を「空気中で約 17 mm のレンズと網膜」に置きかえて計算する（約 59 D）。ここもその形。
// ← → 物までの距離　↑↓ レンズの強さ　A 自動でピント　1 ふつう　2 長い眼（近視の模型）　3 短い眼（遠視の模型）
// C 補正レンズ　P 瞳の大きさ　S 画像を保存　（光の屈折そのものは series36）
// ============================================

const DI0 = 0.017;                       // レンズ → 網膜の長さ [m]（空気におきかえた眼の模型）
const P_REST = 1 / DI0;                  // 遠くにピントが合う強さ [D]（約 59 D。調節していないとき）
const ACC_MAX = 10;                      // ★ 調節できる最大の量 [D]（若い人の目安。年齢とともに小さくなる）
const EYES4 = [['ふつうの眼', 0], ['長い眼：近視の模型', 0.001], ['短い眼：遠視の模型', -0.0008]];   // ★ [名前, 長さの差 m]
let dObj = 6, acc4 = 0, auto4 = true, eye4 = 0, corr4 = false, pupil4 = 4;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function imageDist(power, dob) { return 1 / (power - 1 / dob); }          // 1/di = P − 1/do（P > 1/do のとき実像）
function needPower(dob, len) { return 1 / dob + 1 / len; }                // 網膜（距離 len）に像を結ぶレンズの強さ
function farVergence(len) { return P_REST - 1 / len; }                    // 調節なしでピントが合う物の 1/距離（0 = 無限遠、+ = 近視）
function corrPower(len) { return -farVergence(len); }                     // 眼にくっつけた補正レンズの強さ：−1 / 遠点距離 [D]
function blurDiam(power, dob, len, pup) { return pup * Math.abs(1 - len * (power - 1 / dob)); }   // 網膜の上のぼけの直径（瞳と同じ単位）
function autoAcc(dob, len, cor) { return clampv(needPower(dob, len) - cor - P_REST, 0, ACC_MAX); }

function draw() {
  tankBg();
  hudTitle('眼の光学：水晶体の強さを変えて、網膜に像を結ぶ（' + EYES4[eye4][0] + '）', '← → 物までの距離　↑↓ レンズの強さ　A 自動でピント（' + (auto4 ? '入' : '切') + '）　1 ふつう　2 長い眼　3 短い眼　C 補正レンズ（' + (corr4 ? 'あり' : 'なし') + '）　P 瞳　S 画像を保存');
  let len = DI0 + EYES4[eye4][1], cor = corr4 ? corrPower(len) : 0, want = autoAcc(dObj, len, cor);
  if (auto4) acc4 += (want - acc4) * 0.15;
  let P = P_REST + acc4 + cor, di = imageDist(P, dObj), b = blurDiam(P, dObj, len, pupil4), inF = b < 0.02;
  // ---- 眼と光線（たては誇張、横は 1 mm = sc ピクセル。物は遠いので距離は対数で表示）
  let lx = Math.min(560, width * 0.44), cy = 270, sc = 21, rx = lx + len * 1000 * sc, ox = lx - map4(dObj) * (lx - 110), hObj = 62, ap = 14 * pupil4;
  noFill(); stroke(...DIMC); strokeWeight(3);
  let er = (rx - lx + 60) / 2; ellipse(lx - 60 + er + 0, cy, 2 * er, 290);
  stroke(...CORAL); strokeWeight(6); arc(lx - 60 + er, cy, 2 * er, 290, -0.95, 0.95);
  stroke(...LINEC); strokeWeight(1); drawingContext.setLineDash([6, 6]); line(40, cy, rx + 60, cy); drawingContext.setLineDash([]);
  noStroke(); fill(150, 214, 222, 90); ellipse(lx, cy, 24 + 3.4 * acc4, 150);   // 水晶体（調節で厚くなる）
  fill(...DIMC); rect(lx - 5, cy - 104, 10, 104 - ap); rect(lx - 5, cy + ap, 10, 104 - ap);          // 虹彩（瞳の穴）
  if (corr4 && Math.abs(cor) > 0.01) {   // 補正レンズ（近視は凹、遠視は凸）
    let q = cor < 0 ? 1 : -1; stroke(...GOLD); strokeWeight(2); fill(GOLD[0], GOLD[1], GOLD[2], 60); beginShape();
    for (let k = -10; k <= 10; k++) vertex(lx - 92 - 4 - q * 7 * ((k * k) / 100 - 0.5), cy + k * 7.5);
    for (let k = 10; k >= -10; k--) vertex(lx - 92 + 4 + q * 7 * ((k * k) / 100 - 0.5), cy + k * 7.5);
    endShape(CLOSE); note('（眼にくっつけたとみなして計算）', lx - 200, cy + 100, DIMC, 12);
    note(fmtN(cor, 1) + ' D', lx - 104, cy - 88, GOLD, 13);
  }
  stroke(...GOLD); strokeWeight(4); arrowLine(ox, cy, ox, cy - hObj, 14);
  // 物の先から出た光 → レンズ → 像の点へまっすぐ（像の高さは中心を通る光で決まる）
  let hImg = 34, dix = lx + clampv(di * 1000, -60, 60) * sc, hy = cy + hImg * (di / len);
  for (let k = -2; k <= 2; k++) {
    let ly = cy + (k / 2) * ap * 0.96, f = (rx - lx) / (dix - lx), ry = ly + (hy - ly) * f, far = Math.min(1, (rx + 46 - lx) / Math.max(1, dix - lx));
    stroke(GOLD[0], GOLD[1], GOLD[2], 170); strokeWeight(1.3); line(ox, cy - hObj, lx, ly); line(lx, ly, rx, ry);
    if (dix > rx) { stroke(GOLD[0], GOLD[1], GOLD[2], 60); line(rx, ry, lx + (dix - lx) * far, ly + (hy - ly) * far); }
  }
  if (di > 0 && dix < rx + 50) { noStroke(); fill(...(inF ? OKC : CORAL)); ellipse(dix, hy, 10, 10); }
  note('物（' + (dObj >= 6 ? '6 m 以上：ほぼ無限遠' : dObj >= 1 ? fmtN(dObj, 1) + ' m' : fmtN(dObj * 100, 0) + ' cm') + '）', ox - 30, cy + 30, GOLD, 14);
  note('レンズ', lx - 20, cy + 172, TEAL, 13); note('網膜', rx - 42, cy + 152, CORAL, 14);
  note('（物までの距離は対数めもりで縮めて描いた。瞳と眼の形は誇張）', 60, cy + 190, DIMC, 12);
  // ---- 網膜の像（上下さかさま、ぼけつき）
  let ix = Math.min(width - 330, rx + 150), iy = 120, iz = 230, blurPx = b * 1000 * 0.055;   // ぼけ 0.018 mm = 1 ピクセルくらい
  panelBox(ix, iy, iz, iz); drawE(ix + iz / 2, iy + iz / 2, 130, Math.min(blurPx, 70));
  note('網膜の像（上下も左右もさかさま）', ix, iy - 8, INK, 14);
  note(inF ? 'ピントが合っている' : 'ぼけの直径 約 ' + fmtN(b * 1000, 0) + ' µm', ix, iy + iz + 24, inF ? OKC : CORAL, 15);
  // ---- 数字
  let ty = 520, tx = 60;
  note('1/f = 1/do + 1/di　（逆数の単位：ジオプトリー D = 1/m）', tx, ty, INK, 16);
  note('レンズの強さ 1/f = ' + fmtN(P, 1) + ' D　＝ 休んでいるとき ' + fmtN(P_REST, 1) + ' + 調節 ' + fmtN(acc4, 1) + (corr4 ? ' + 補正 ' + fmtN(cor, 1) : ''), tx, ty + 30, TEAL, 15);
  note('物の側 1/do = ' + fmtN(1 / dObj, 2) + ' D　像の側 1/di = ' + fmtN(1 / di, 1) + ' D　→　像はレンズから ' + fmtN(di * 1000, 2) + ' mm、網膜は ' + fmtN(len * 1000, 1) + ' mm', tx, ty + 56, INK, 15);
  let fv = farVergence(len);
  note(Math.abs(fv) < 1e-9 ? '調節しないで見えるいちばん遠い点（遠点）：無限遠' : fv > 0 ? '遠点：' + fmtN(100 / fv, 0) + ' cm（これより遠くはぼける）→ 補正レンズ −1/遠点 = ' + fmtN(corrPower(len), 1) + ' D（凹レンズ）' : '遠くを見るにも調節がいる → 補正レンズ +' + fmtN(corrPower(len), 1) + ' D（凸レンズ）', tx, ty + 86, GOLD, 15);
  let nearD = 1 / (P_REST + ACC_MAX + cor - 1 / len);
  note('いちばん近くでピントが合う点（近点）：約 ' + fmtN(nearD * 100, 0) + ' cm（調節を最大 ' + ACC_MAX + ' D とした模型）', tx, ty + 112, INK, 14);
  if (want >= ACC_MAX - 1e-9 && !inF) note('調節の限界：近すぎてピントが合わない', tx, ty + 142, CORAL, 15);
  note('瞳の直径 ' + pupil4 + ' mm（小さいほど、ぼけは小さい）。学習用の模型で、視力や眼の状態の判断には使えません', tx, ty + 172, DIMC, 13);
  drawSelfTest();
}
function map4(d) { return clampv(Math.log(d / 0.05) / Math.log(6 / 0.05), 0.12, 1); }   // 距離 → 画面の位置（対数）
function drawE(cx, cy, sz, blur) {       // さかさまの「E」を、ぼけの円の中でずらして重ねる
  let n = blur < 0.7 ? 1 : 48, u = sz / 5; noStroke(); fill(GOLD[0], GOLD[1], GOLD[2], n === 1 ? 255 : 14);
  for (let k = 0; k < n; k++) {          // 円の中にむらなく並べる（黄金角のらせん）
    let r = n === 1 ? 0 : (blur / 2) * Math.sqrt((k + 0.5) / n), a = k * 2.39996, x = cx - sz / 2 + r * Math.cos(a), y = cy - sz / 2 + r * Math.sin(a);
    rect(x + 4 * u, y, u, sz); rect(x, y, 4 * u, u); rect(x + u, y + 2 * u, 3 * u, u); rect(x, y + 4 * u, 4 * u, u);
  }
}
function keyPressed() {
  if (key === LEFT_ARROW) dObj = Math.max(0.06, dObj / 1.15);
  if (key === RIGHT_ARROW) dObj = Math.min(1000, dObj >= 6 ? 1000 : dObj * 1.15);
  if (dObj < 1000 && dObj > 6) dObj = key === LEFT_ARROW ? 6 : dObj;
  if (key === UP_ARROW) { auto4 = false; acc4 = Math.min(ACC_MAX, acc4 + 0.5); }
  if (key === DOWN_ARROW) { auto4 = false; acc4 = Math.max(0, acc4 - 0.5); }
  if (key === 'a' || key === 'A') auto4 = !auto4;
  if (key >= '1' && key <= '3') eye4 = +key - 1;
  if (key === 'c' || key === 'C') corr4 = !corr4;
  if (key === 'p' || key === 'P') pupil4 = pupil4 >= 8 ? 2 : pupil4 + 2;
  if (key === 's' || key === 'S') saveCanvas('eye_optics', 'png');
  return false;
}

// やってみよう
// 1. 1（ふつうの眼）で物を近づけていこう。何 cm でピントが合わなくなる？
// 2. 2（長い眼）で物を遠くにすると、像はどこにできる？ C で補正レンズをかけると？
// 3. 3（短い眼）は、調節すれば遠くも見える。そのとき、近くを見るのに残っている調節は？
// 4. ★ ACC_MAX を 1 にすると（年をとって調節が小さくなった模型）、近点は何 m になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okf = [0.1, 0.25, 1, 6, 1000].every((d) => { let p = needPower(d, DI0), di = imageDist(p, d); return near(di, DI0, 1e-12) && near(p, 1 / d + 1 / di, 1e-9) && blurDiam(p, d, DI0, 4) < 1e-9; });
  check('1/f = 1/do + 1/di のとき、像はちょうど網膜にできて、ぼけは 0', okf);
  check('遠くを見るときの強さは 1/0.017 = 58.8 D、25 cm を見るには 4 D の調節がいる', near(P_REST, 58.8235, 1e-3) && near(needPower(0.25, DI0) - P_REST, 4, 1e-9));
  let len = DI0 + 0.001, far = 1 / farVergence(len), pc = corrPower(len);
  check('近視の模型：遠点 ' + fmtN(far * 100, 1) + ' cm では、調節なしでピントが合う', far > 0.1 && far < 1 && near(imageDist(P_REST, far), len, 1e-12));
  check('補正レンズ = −1/遠点 = ' + fmtN(pc, 2) + ' D をくっつけると、遠く（1000 km）の像が網膜にのる', near(pc, -1 / far, 1e-9) && near(imageDist(P_REST + pc, 1e6), len, 1e-9) && pc < 0);
  let ls = DI0 - 0.0008;
  check('遠視の模型：補正レンズはプラス。調節しないと遠くの像は網膜のうしろ', corrPower(ls) > 0 && imageDist(P_REST, 1e6) > ls);
  let b1 = blurDiam(P_REST, 0.5, DI0, 2), b2 = blurDiam(P_REST, 0.5, DI0, 4);
  check('ぼけの直径は瞳の直径に比例し、瞳 × 網膜までの長さ × 度のずれ に等しい', near(b2, 2 * b1, 1e-12) && near(b2, 4 * DI0 * 2, 1e-12));
  check('自動の調節は 0〜' + ACC_MAX + ' D の中：近点（10 cm）では最大、遠くでは 0', near(autoAcc(0.1, DI0, 0), 10, 1e-9) && autoAcc(0.05, DI0, 0) === ACC_MAX && near(autoAcc(1e9, DI0, 0), 0, 1e-6));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
