// ============================================
// 01 バイオモルフ ─ 9 個の遺伝子（整数）で決まる枝分かれの形。真ん中が親、まわりの 8 つは親を少しずつ変えた子。
// 気に入った子をクリックすると、それが次の親になる（人が選ぶ進化）。遺伝子 0〜7 は枝の向きと長さ、8 は枝分かれの深さ。
// 枝は「向き d から、左 d − 1 と右 d + 1 に分かれる」ので、どの形も左右対称になる（このしくみは自作）
// クリック 子を選ぶ / ← → 変異の確率 / Z 1 つ前の親へ / N 新しい親（種） / S 保存
// ============================================

const GMIN = -3, GMAX = 3, DMIN = 1, DMAX = 8;   // ★ 遺伝子の範囲と、深さの範囲
let rate1 = 0.25, seed1 = 1, par1 = null, kids1 = [], hist1 = [], segs1 = [], cells1 = [], gen1 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells1 = cellsOf(9, 3, 40, 100, 600, 600, 10);
  newParent();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function randBio() { let g = []; for (let i = 0; i < 8; i++) g.push(GMIN + rndInt(GMAX - GMIN + 1)); g.push(5 + rndInt(3)); return g; }
function mutateBio(g, rate) {           // 各遺伝子を確率 rate で ±1。rate > 0 で 1 つも変わらなければ、どれか 1 つを変える
  let c = g.slice(), changed = false;
  for (let i = 0; i < 9; i++) if (rnd() < rate) { c[i] += rnd() < 0.5 ? -1 : 1; changed = true; }
  if (rate > 0 && !changed) { let i = rndInt(9); c[i] += rnd() < 0.5 ? -1 : 1; }
  for (let i = 0; i < 8; i++) c[i] = clampv(c[i], GMIN, GMAX);
  c[8] = clampv(c[8], DMIN, DMAX);
  return c;
}
function bioSegs(g) {                   // 枝の線分のリスト [x1, y1, x2, y2, 深さ]
  let dx = [-g[0], -g[1], 0, g[1], g[0], -g[2], 0, g[2]], dy = [g[3], g[4], g[5], g[4], g[3], g[6], g[7], g[6]], out = [];
  let branch = (x, y, len, d) => {
    let nx = x + len * dx[d], ny = y - len * dy[d]; out.push([x, y, nx, ny, len]);
    if (len > 1) { branch(nx, ny, len - 1, (d + 7) % 8); branch(nx, ny, len - 1, (d + 1) % 8); }
  };
  branch(0, 0, g[8], 2);
  return out;
}
function newParent() { rngPush(seed1); par1 = randBio(); rngPop(); hist1 = []; gen1 = 0; breed(); }
function breed() {                      // 真ん中（4 番）に親、まわりに子 8 つ
  rngPush(seed1 * 1000 + gen1); kids1 = []; for (let i = 0; i < 9; i++) kids1.push(i === 4 ? par1.slice() : mutateBio(par1, rate1)); rngPop();
  segs1 = kids1.map(bioSegs);
}
function drawBio(sg, c, col) {          // 線分を、マス c に収まるように縮めて描く
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let s of sg) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
  let sc = 0.86 * c.w / Math.max(1, x1 - x0, y1 - y0), ox = c.x + c.w / 2 - sc * (x0 + x1) / 2, oy = c.y + c.h / 2 - sc * (y0 + y1) / 2, dmax = sg[0][4];
  for (let s of sg) { let t = s[4] / dmax; stroke(col[0] * t + MINT[0] * (1 - t), col[1] * t + MINT[1] * (1 - t), col[2] * t + MINT[2] * (1 - t)); strokeWeight(0.8 + 1.6 * t); line(ox + sc * s[0], oy + sc * s[1], ox + sc * s[2], oy + sc * s[3]); }
}

function draw() {
  greenBoard();
  hudTitle('バイオモルフ：気に入った子をクリックすると、次の親になる', 'クリック 子を選ぶ　← → 変異の確率　Z 1 つ前の親へ　N 新しい親（種）　S 保存');
  let hov = cellAt(cells1, mouseX, mouseY);
  for (let i = 0; i < 9; i++) {
    let c = cells1[i]; noStroke(); fill(...PANEL); rect(c.x, c.y, c.w, c.h, 8);
    drawBio(segs1[i], c, i === 4 ? SUN : ORC);
    if (i === 4) frameSel(c.x, c.y, c.w, c.h, SUN, 3); else if (i === hov) frameSel(c.x, c.y, c.w, c.h, ORC, 2);
  }
  note('真ん中（黄色のわく）= 親', 40, 728, SUN, 14);
  // ---- 右：遺伝子
  let px = 690; panelBox(px, 100, 550, 300);
  note('遺伝子（親 → マウスの子）', px + 16, 128, INK, 16);
  let show = hov >= 0 ? kids1[hov] : par1;
  let names = ['横 1', '横 2', '横 3', '縦 1', '縦 2', '縦 3', '縦 4', '縦 5', '深さ'];
  for (let i = 0; i < 9; i++) {
    let y = 152 + i * 26, mx = px + 200, lo = i === 8 ? DMIN : GMIN, hi = i === 8 ? DMAX : GMAX, u = (v) => mx + 260 * (v - lo) / (hi - lo);
    note('g' + i + '　' + names[i], px + 16, y + 14, DIMC, 13);
    stroke(...LINEC); strokeWeight(1); line(mx, y + 9, mx + 260, y + 9);
    noStroke(); fill(...SUN); circle(u(par1[i]), y + 9, 10);
    if (show[i] !== par1[i]) { fill(...ORC); circle(u(show[i]), y + 9, 10); }
    note(String(show[i]), px + 150, y + 14, show[i] !== par1[i] ? ORC : INK, 14);
  }
  note('変異の確率 ' + fmtN(rate1, 2) + '（遺伝子 1 つあたり、±1 だけ変える）', px + 16, 430, INK, 15);
  note('世代 ' + gen1 + '　種 ' + seed1 + '　枝の本数 2^深さ − 1 = ' + segs1[4].length, px + 16, 456, DIMC, 14);
  // ---- 右下：これまでの親（系統）
  note('これまでの親（左が古い）', px, 500, INK, 15);
  let hs = hist1.slice(-7).concat([par1]);
  for (let k = 0; k < hs.length; k++) { let c = { x: px + k * 68, y: 512, w: 62, h: 62 }; noStroke(); fill(...PANEL); rect(c.x, c.y, c.w, c.h, 6); drawBio(bioSegs(hs[k]), c, k === hs.length - 1 ? SUN : ORC); }
  note('人が「選ぶ」だけで、どんどん形が変わっていく。目標は決めていない', px, 610, DIMC, 13);
  note('遺伝子は 9 個の整数だけ。それでも 7^8 × 8 ≈ 4600 万通り', px, 632, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let i = cellAt(cells1, mouseX, mouseY);
  if (i >= 0 && i !== 4) { hist1.push(par1); par1 = kids1[i].slice(); gen1++; breed(); }
}
function keyPressed() {
  if (key === RIGHT_ARROW) { rate1 = clampv(rate1 + 0.05, 0.05, 1); breed(); }
  if (key === LEFT_ARROW) { rate1 = clampv(rate1 - 0.05, 0.05, 1); breed(); }
  if ((key === 'z' || key === 'Z') && hist1.length) { par1 = hist1.pop(); gen1++; breed(); }
  if (key === 'n' || key === 'N') { seed1++; newParent(); }
  if (key === 's' || key === 'S') saveCanvas('biomorph', 'png');
  return false;
}

// やってみよう
// 1. 「虫」「木」「顔」のような形を目標に決めて、何世代で近づけるか競争しよう
// 2. 変異の確率を 1 にすると子は親とどれくらい似ている？ 0.05 では？ 選びやすいのはどちら？
// 3. ★ GMAX を 6 にして遺伝子の範囲を広げよう。形の種類はどう変わる？
// 4. 左右対称でない形をつくるには、bioSegs のどこを変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (s) => { rngPush(s); let g = randBio(); for (let k = 0; k < 10; k++) g = mutateBio(g, 0.3); rngPop(); return g; };
  check('同じ種 → 10 回変異させた遺伝子の指紋が一致、ちがう種 → ちがう', hashQ(run(7)) === hashQ(run(7)) && hashQ(run(7)) !== hashQ(run(8)));
  rngPush(11); let same = 0; for (let k = 0; k < 100; k++) { let g = randBio(); if (mutateBio(g, 0).join() === g.join()) same++; } rngPop();
  check('変異の確率 0 なら子は親と同じ（100 回中 ' + same + ' 回）', same === 100);
  rngPush(12); let g = randBio(), inr = true, diff = 0;
  for (let k = 0; k < 2000; k++) { let c = mutateBio(g, 1); if (c.join() !== g.join()) diff++; g = c; for (let i = 0; i < 9; i++) if (g[i] < (i === 8 ? DMIN : GMIN) || g[i] > (i === 8 ? DMAX : GMAX) || g[i] !== Math.round(g[i])) inr = false; }
  rngPop();
  check('2000 回変異しても遺伝子は範囲内の整数（変わった回数 ' + diff + ' > 0）', inr && diff > 1500);
  let okn = true; for (let d = DMIN; d <= DMAX; d++) if (bioSegs([1, 2, 1, 2, 1, 1, -1, 2, d]).length !== Math.pow(2, d) - 1) okn = false;
  check('枝の本数 = 2^深さ − 1（深さ 1〜8）', okn);
  let sg = bioSegs([2, -1, 3, 1, -2, 2, 1, -3, 6]), key2 = (s) => [s[0], s[1], s[2], s[3]].map((v) => Math.round(v * 1000)).join(',');
  let set = new Set(sg.map(key2)), mir = sg.filter((s) => set.has(key2([-s[0], s[1], -s[2], s[3]]))).length;
  check('どの形も左右対称：線分を左右に折り返すと、元の線分のどれかに重なる（' + mir + ' / ' + sg.length + '）', mir === sg.length && sg.length === 63);
  reportSelfTest();
}

// ==================================================
// ここから下は「進化の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（温室：深い緑の地、ミントの白い文字、蘭の紫とひまわりの黄色）
const BG = [14, 26, 20];                 // 背景（深い緑）
const INK = [232, 246, 236];             // 文字（ミントがかった白）
const ORC = [214, 130, 232], SUN = [255, 204, 64], MINT = [120, 220, 170], CORAL = [255, 120, 100], SKY = [120, 186, 250];
const DIMC = [146, 176, 158], PANEL = [22, 40, 31], LINEC = [52, 84, 66], GRIDC = [20, 36, 28];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function greenBoard() {                 // 深い緑の地にうすい点（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.noStroke(); boardBuf.fill(...GRIDC);
    for (let x = 20; x < width; x += 40) for (let y = 20; y < height; y += 40) boardBuf.circle(x, y, 3);
  }
  image(boardBuf, 0, 0);
}
function frameSel(x, y, w, h, col, sw) { noFill(); stroke(...col); strokeWeight(sw || 3); rect(x - 2, y - 2, w + 4, h + 4, 6); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ作品をもう一度つくれる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 数の列の「指紋」：1e-6 に丸めた整数で FNV-1a ハッシュ（同じ遺伝子なら同じ指紋）
function hashQ(arr) {
  let h = 2166136261 >>> 0;
  let feed = (v) => {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let u of v) feed(u); h = Math.imul(h ^ 59, 16777619) >>> 0; return; }
    if (typeof v === 'string') { for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619) >>> 0; return; }
    let q = Math.round(v * 1e6);
    for (let k = 0; k < 4; k++) { h = Math.imul(h ^ (((q % 256) + 256) % 256), 16777619) >>> 0; q = Math.floor(q / 256); }
  };
  feed(arr); return ('0000000' + h.toString(16)).slice(-8);
}
// ---- 子どもを並べるマス目：n 個を cols 列に。クリックした位置 → 何番目か
function cellsOf(n, cols, x, y, w, h, gap) {
  let rows = Math.ceil(n / cols), cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, s = Math.min(cw, ch), out = [];
  for (let i = 0; i < n; i++) out.push({ x: x + (i % cols) * (s + gap), y: y + Math.floor(i / cols) * (s + gap), w: s, h: s });
  return out;
}
function cellAt(cs, mx, my) { for (let i = 0; i < cs.length; i++) { let c = cs[i]; if (mx >= c.x && mx < c.x + c.w && my >= c.y && my < c.y + c.h) return i; } return -1; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
