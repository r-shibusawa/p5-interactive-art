// ============================================
// 10 密度と余白 ─ 「密度の地図」（0〜1 の値を並べた格子）をマウスで描き、その密度にしたがって点や短い線を置く。
// 置き方は「棄却法」：画面のランダムな場所をえらび、0〜1 の乱数がその場所の密度より小さいときだけ置く → 密度の高い所ほど多く置かれる。
// 密度 0 の所には何も置かれない＝余白。何もない部分の割合（余白の割合）を数える。余白も構図の一部
// ドラッグ 密度を描く / E 描く ⇔ 消す / 1 点 / 2 短い線 / 3 小さな円 / ↑↓ 置く数 / C 地図を消す / N 新しい地図 / S 画面を保存
// ============================================

const AX10 = 30, AY10 = 110, AW10 = 900, AH10 = 620, CELL10 = 10;   // 絵の場所と、密度の格子の 1 マス（px）
const GW10 = AW10 / CELL10, GH10 = AH10 / CELL10;
const TOTALS10 = [1500, 4000, 9000];       // ★ 置く数の候補
const PER10 = 120;                         // ★ 1 コマに試す数の上限（少しずつ描く）
let dens10 = null, marks10 = [], occ10 = null, buf10 = null, style10 = 2, totI10 = 1, erase10 = false, seed10 = 3, tries10 = 0, mapImg10 = null, ovImg10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buf10 = createGraphics(AW10, AH10);
  mapImg10 = createImage(GW10, GH10); ovImg10 = createImage(GW10, GH10);
  dens10 = noiseMap(seed10); restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function noiseMap(sd) {                   // 最初の地図：なめらかなノイズを「濃い所・うすい所・0 の所」に分ける
  let d = new Float64Array(GW10 * GH10);
  for (let j = 0; j < GH10; j++) for (let i = 0; i < GW10; i++) { let v = vnoise2(i / 18, j / 18, sd); d[j * GW10 + i] = clampv((v - 0.45) * 2.2, 0, 1); }
  return d;
}
function refreshMap10() {                // 地図を小さな画像に（毎コマ 5000 個の四角を描かないように）
  mapImg10.loadPixels(); ovImg10.loadPixels();
  for (let k = 0; k < GW10 * GH10; k++) { let v = dens10[k], g = 255 - 200 * v; mapImg10.pixels.set([g, g, g, 255], 4 * k); ovImg10.pixels.set([MAG[0], MAG[1], MAG[2], v > 0.01 ? 90 * v : 0], 4 * k); }
  mapImg10.updatePixels(); ovImg10.updatePixels();
}
function restart10() { refreshMap10(); marks10 = []; tries10 = 0; occ10 = new Uint8Array(GW10 * GH10); seedRng(seed10 * 101 + 7); buf10.clear(); }
function sampleOne(dens) {                // 棄却法で 1 回ためす：置けたら [x, y, 向き]、置けなければ null（乱数は必ず 3 つ使う）
  let x = rnd() * AW10, y = rnd() * AH10, u = rnd(), d = dens[Math.min(GH10 - 1, Math.floor(y / CELL10)) * GW10 + Math.min(GW10 - 1, Math.floor(x / CELL10))];
  return u < d ? [x, y] : null;
}
function emptyFrac(occ) { let n = 0; for (let v of occ) if (!v) n++; return n / occ.length; }   // 印が 1 つもないマスの割合
function paint(mx, my, val) {             // 地図にやわらかい筆で描く
  for (let j = 0; j < GH10; j++) for (let i = 0; i < GW10; i++) {
    let d = Math.hypot((i + 0.5) * CELL10 - mx, (j + 0.5) * CELL10 - my); if (d > 60) continue;
    let k = j * GW10 + i, a = 0.25 * (1 - d / 60); dens10[k] = clampv(dens10[k] + (val - dens10[k]) * a, 0, 1);
  }
}

function draw() {
  paperBoard();
  hudTitle('密度と余白：密度の地図にしたがって置き、何もない所を残す', 'ドラッグ 密度を描く　E 描く ⇔ 消す　1 点　2 短い線　3 小さな円　↑↓ 置く数　C 地図を消す　N 新しい地図　S 画面を保存');
  let inArt = mouseX > AX10 && mouseX < AX10 + AW10 && mouseY > AY10 && mouseY < AY10 + AH10;
  if (mouseIsPressed && inArt) { paint(mouseX - AX10, mouseY - AY10, erase10 ? 0 : 1); restart10(); }
  let total = TOTALS10[totI10];
  buf10.noStroke(); buf10.fill(...INK);
  for (let k = 0; k < PER10 && marks10.length < total && tries10 < total * 60; k++) {
    tries10++; let p = sampleOne(dens10); if (!p) continue;
    let a = 4 * Math.PI * vnoise2(p[0] / 140, p[1] / 140, seed10 + 9); marks10.push(p);
    occ10[Math.floor(p[1] / CELL10) * GW10 + Math.floor(p[0] / CELL10)] = 1;
    if (style10 === 1) buf10.circle(p[0], p[1], 3);
    else if (style10 === 2) { buf10.stroke(...INK); buf10.strokeWeight(1.3); buf10.line(p[0] - 6 * Math.cos(a), p[1] - 6 * Math.sin(a), p[0] + 6 * Math.cos(a), p[1] + 6 * Math.sin(a)); buf10.noStroke(); }
    else { buf10.noFill(); buf10.stroke(...TEAL); buf10.strokeWeight(1); buf10.circle(p[0], p[1], 7); buf10.noStroke(); buf10.fill(...INK); }
  }
  noStroke(); fill(...PANEL); rect(AX10, AY10, AW10, AH10);
  if (mouseIsPressed || keyIsDown(SHIFT)) { noSmooth(); image(ovImg10, AX10, AY10, AW10, AH10); smooth(); }
  image(buf10, AX10, AY10);
  stroke(...LINEC); noFill(); rect(AX10, AY10, AW10, AH10);
  if (inArt) { stroke(...(erase10 ? RUST : MAG)); noFill(); circle(mouseX, mouseY, 120); }
  // ---- 右：数字と小さな地図
  let rx = 960, mapW = 280, mapH = (mapW * GH10) / GW10;
  noSmooth(); image(mapImg10, rx, AY10, mapW, mapH); smooth();
  stroke(...LINEC); noFill(); rect(rx, AY10, mapW, mapH);
  note('密度の地図（黒 = 1、白 = 0）', rx, AY10 + mapH + 20, INK, 13);
  let ef = emptyFrac(occ10), zero = sumOf(Array.from(dens10, (v) => (v < 0.01 ? 1 : 0))) / dens10.length;
  let y = AY10 + mapH + 60;
  note('置いた数 ' + marks10.length + ' / ' + total, rx, y, INK, 15);
  note('ためした数 ' + tries10 + '（置けた割合 ' + (tries10 ? ((100 * marks10.length) / tries10).toFixed(0) : 0) + '%）', rx, y + 26, DIMC, 13);
  note('余白の割合 ' + (100 * ef).toFixed(1) + '%', rx, y + 66, TEAL, 22);
  note('（10 px のマスのうち、印が 1 つもないマス）', rx, y + 88, DIMC, 12);
  note('密度 0 のマス ' + (100 * zero).toFixed(1) + '%（ここには決して置かれない）', rx, y + 116, DIMC, 13);
  note('筆：' + (erase10 ? '消す（密度 → 0）' : '描く（密度 → 1）') + '　印：' + ['', '点', '短い線', '小さな円'][style10], rx, y + 150, erase10 ? RUST : INK, 14);
  note('Shift を押している間、地図を重ねて表示', rx, y + 176, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'e' || key === 'E') erase10 = !erase10;
  if (key >= '1' && key <= '3') { style10 = +key; restart10(); }
  if (key === UP_ARROW) { totI10 = Math.min(TOTALS10.length - 1, totI10 + 1); }
  if (key === DOWN_ARROW) { totI10 = Math.max(0, totI10 - 1); restart10(); }
  if (key === 'c' || key === 'C') { dens10 = new Float64Array(GW10 * GH10); restart10(); }
  if (key === 'n' || key === 'N') { seed10++; dens10 = noiseMap(seed10); restart10(); }
  if (key === 's' || key === 'S') saveCanvas('density', 'png');
  return false;
}

// やってみよう
// 1. C で地図を消してから、文字や形を密度で描いてみよう。余白の割合は何 % が気持ちいい？
// 2. 1・2・3 で印を変えると、同じ密度でも印象はどう変わる？
// 3. 地図の端をぼかす（E で消すとき、筆のふちを使う）と、密から疎へのなめらかな移り変わりができる
// 4. ★ noiseMap の 0.45 を 0.3 にすると、余白はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let d = new Float64Array(GW10 * GH10); for (let j = 0; j < GH10; j++) for (let i = 0; i < GW10; i++) d[j * GW10 + i] = i < GW10 / 2 ? 0 : j < GH10 / 2 ? 1 : 0.25;
  rngPush(1010); let pts = []; for (let k = 0; k < 60000; k++) { let p = sampleOne(d); if (p) pts.push(p); } rngPop();
  let inZero = pts.filter((p) => p[0] < AW10 / 2).length, hi = pts.filter((p) => p[0] >= AW10 / 2 && p[1] < AH10 / 2).length, lo = pts.filter((p) => p[0] >= AW10 / 2 && p[1] >= AH10 / 2).length;
  check('密度 0 の場所（左半分）には 1 つも置かれない（置いた数 ' + pts.length + '）', inZero === 0 && pts.length > 10000);
  check('密度 1 と 0.25 の場所の数の比 ≈ 4（3.4〜4.7：' + (hi / Math.max(1, lo)).toFixed(2) + '）', lo > 500 && hi / lo > 3.4 && hi / lo < 4.7);
  check('置けた割合 ≈ 密度の平均（0.3125 ± 0.02）', Math.abs(pts.length / 60000 - 0.3125) < 0.02);
  let occ = new Uint8Array(GW10 * GH10), fr = [emptyFrac(occ)]; rngPush(77); for (let k = 0; k < 3000; k++) { let p = sampleOne(d); if (p) { occ[Math.floor(p[1] / CELL10) * GW10 + Math.floor(p[0] / CELL10)] = 1; } if (k % 500 === 499) fr.push(emptyFrac(occ)); } rngPop();
  check('印がないとき余白 = 100%、置くほど余白は減る（増えない）。左半分は最後まで余白（≥ 50%）', fr[0] === 1 && fr.every((v, i) => i === 0 || v <= fr[i - 1]) && fr[fr.length - 1] < 0.9 && fr[fr.length - 1] >= 0.5);
  let a = [], b = []; rngPush(5); for (let k = 0; k < 500; k++) a.push(sampleOne(d)); rngPop(); rngPush(5); for (let k = 0; k < 500; k++) b.push(sampleOne(d)); rngPop();
  check('同じ種なら同じ場所に置かれる', JSON.stringify(a) === JSON.stringify(b) && a.some((p) => p));
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自作のなめらかなノイズ（値ノイズ）。格子点ごとに種つきの値を決め、あいだを 3t² − 2t³ でなめらかにつなぐ。値は 0〜1
function hash01(i, s) {                // 整数 i と種 s → 0〜1（同じ入力なら必ず同じ値）
  let t = (Math.imul(i | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x632be5ab, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x7feb352d); t = Math.imul(t ^ (t >>> 15), 0x846ca68b);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
function vnoise1(x, s) { let i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (1 - u) * hash01(i, s) + u * hash01(i + 1, s); }
function vnoise2(x, y, s) {
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  let h = (a, b) => hash01(a ^ Math.imul(b, 0x27d4eb2d), s);
  return (1 - v) * ((1 - u) * h(i, j) + u * h(i + 1, j)) + v * ((1 - u) * h(i, j + 1) + u * h(i + 1, j + 1));
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
