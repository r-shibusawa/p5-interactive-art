// ============================================
// 02 式の木で描く ─ (x, y) から数を計算する「式の木」（sin・cos・かけ算・平均・絶対値・大きいほう）をランダムに作り、
// その値を色に変えて絵にする。気に入った絵を選ぶと、変異（木の一部を作り直す）と交叉（2 つの木の枝を入れかえる）で子ができる。
// 式の木で絵を育てる方法は、1991 年のカール・シムズの人工進化による CG でも使われた（ここでの式と色は自作）
// クリック 親を選ぶ（2 つまで） / スペース 子をつくる / ← → 変異の確率 / N 最初から（種） / S 保存
// ============================================

const NRES2 = 80;                        // ★ 1 枚の計算の細かさ（80 × 80 画素）
const MAXD2 = 7;                         // ★ 木の深さの上限
const OPS1 = ['sin', 'cos', 'abs'], OPS2 = ['mul', 'avg', 'max'];
let rate2 = 0.15, seed2 = 1, gen2 = 0, ind2 = [], sel2 = [], cells2 = [], bufs2 = [], todo2 = [];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells2 = cellsOf(9, 3, 40, 100, 600, 600, 10);
  for (let i = 0; i < 9; i++) bufs2.push(makeBuf(NRES2, NRES2));
  restart2();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 式の木：['x'] ['y'] ['r'] ['c', 数] と、['sin', 子] ['mul', 子, 子] など。どの値も −1〜1 に収まる
function randNode(d) {
  if (d <= 0 || (d < 3 && rnd() < 0.3)) { let u = rnd(); return u < 0.35 ? ['x'] : u < 0.7 ? ['y'] : u < 0.82 ? ['r'] : ['c', +(rnd() * 2 - 1).toFixed(2)]; }
  if (rnd() < 0.45) { let op = OPS1[rndInt(3)]; return op === 'abs' ? [op, randNode(d - 1)] : [op, randNode(d - 1), 1 + rndInt(4)]; }   // sin・cos は波の数 k（1〜4）つき
  return [OPS2[rndInt(3)], randNode(d - 1), randNode(d - 1)];
}
function evalNode(n, x, y) {
  switch (n[0]) {
    case 'x': return x; case 'y': return y; case 'r': return Math.min(1, Math.hypot(x, y)); case 'c': return n[1];
    case 'sin': return Math.sin(n[2] * Math.PI * evalNode(n[1], x, y));
    case 'cos': return Math.cos(n[2] * Math.PI * evalNode(n[1], x, y));
    case 'abs': return 2 * Math.abs(evalNode(n[1], x, y)) - 1;
    case 'mul': return evalNode(n[1], x, y) * evalNode(n[2], x, y);
    case 'avg': return (evalNode(n[1], x, y) + evalNode(n[2], x, y)) / 2;
    case 'max': return Math.max(evalNode(n[1], x, y), evalNode(n[2], x, y));
  }
  return 0;
}
function nodeStr(n) {                   // 式を文字にする
  switch (n[0]) {
    case 'x': case 'y': case 'r': return n[0]; case 'c': return String(n[1]);
    case 'sin': case 'cos': return n[0] + '(' + (n[2] > 1 ? n[2] : '') + 'π·' + nodeStr(n[1]) + ')';
    case 'abs': return '2|' + nodeStr(n[1]) + '|−1';
    case 'mul': return '(' + nodeStr(n[1]) + '×' + nodeStr(n[2]) + ')';
    case 'avg': return 'avg(' + nodeStr(n[1]) + ', ' + nodeStr(n[2]) + ')';
    case 'max': return 'max(' + nodeStr(n[1]) + ', ' + nodeStr(n[2]) + ')';
  }
}
function depthOf(n) { let d = 0; for (let k = 1; k < n.length; k++) if (Array.isArray(n[k])) d = Math.max(d, depthOf(n[k])); return d + 1; }
function cloneNode(n) { return n.map((v) => (Array.isArray(v) ? cloneNode(v) : v)); }
function pathsOf(n, pre, out) { out = out || []; pre = pre || []; out.push(pre); for (let k = 1; k < n.length; k++) if (Array.isArray(n[k])) pathsOf(n[k], pre.concat([k]), out); return out; }
function getAt(n, p) { for (let k of p) n = n[k]; return n; }
function setAt(n, p, sub) { if (!p.length) return sub; let m = n; for (let i = 0; i + 1 < p.length; i++) m = m[p[i]]; m[p[p.length - 1]] = sub; return n; }
function mutateNode(n, rate) {          // 各ノードを確率 rate で作り直す（定数は少しずらす）。rate 0 なら元のまま
  if (rnd() < rate) { if (n[0] === 'c') return ['c', +clampv(n[1] + 0.3 * randn(), -1, 1).toFixed(2)]; return randNode(2); }
  return n.map((v) => (Array.isArray(v) ? mutateNode(v, rate) : v));
}
function crossNode(a, b) {              // a の写しの 1 か所を、b の枝（の写し）に入れかえる。戻り値 { kid, path }
  let pa = pathsOf(a), pb = pathsOf(b);
  for (let t = 0; t < 10; t++) {
    let p = pa[rndInt(pa.length)], sub = getAt(b, pb[rndInt(pb.length)]), kid = setAt(cloneNode(a), p, cloneNode(sub));
    if (depthOf(kid) <= MAXD2 + 2 || t === 9) return { kid, path: p };
  }
}
function restart2() { rngPush(seed2); ind2 = []; for (let i = 0; i < 9; i++) ind2.push({ t: randNode(5), ph: rnd() }); rngPop(); gen2 = 0; sel2 = []; todo2 = [0, 1, 2, 3, 4, 5, 6, 7, 8]; }
function breed2() {
  if (!sel2.length) return;
  rngPush(seed2 * 7919 + gen2 + 1); let a = ind2[sel2[0]], b = sel2.length > 1 ? ind2[sel2[1]] : null, out = [{ t: cloneNode(a.t), ph: a.ph }];
  for (let i = 1; i < 9; i++) {
    let t = b ? crossNode(a.t, rnd() < 0.5 ? b.t : a.t).kid : cloneNode(a.t), ph = b && rnd() < 0.5 ? b.ph : a.ph;
    t = mutateNode(t, rate2); if (depthOf(t) > MAXD2 + 2) t = cloneNode(a.t);
    out.push({ t, ph: (ph + 0.08 * randn() + 1) % 1 });
  }
  rngPop(); ind2 = out; gen2++; sel2 = []; todo2 = [0, 1, 2, 3, 4, 5, 6, 7, 8];
}
function render2(i) {                   // 式の値 v（−1〜1）→ やわらかい色
  let rgb = new Float32Array(NRES2 * NRES2 * 3), d = ind2[i];
  for (let j = 0; j < NRES2; j++) for (let k = 0; k < NRES2; k++) {
    let v = evalNode(d.t, (2 * k + 1) / NRES2 - 1, (2 * j + 1) / NRES2 - 1), c = cosPal(0.5 + 0.4 * v, d.ph), o = 3 * (j * NRES2 + k);
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
  putRGB(bufs2[i], rgb, NRES2, NRES2);
}

function draw() {
  greenBoard();
  hudTitle('式の木で描く：(x, y) → 式 → 色。選んだ絵の式を、変異と交叉で育てる', 'クリック 親を選ぶ（2 つまで）　スペース 子をつくる　← → 変異の確率　N 最初から（種）　S 保存');
  for (let k = 0; k < 2 && todo2.length; k++) render2(todo2.shift());   // 1 コマに 2 枚ずつ計算
  let hov = cellAt(cells2, mouseX, mouseY);
  for (let i = 0; i < 9; i++) {
    let c = cells2[i]; noStroke(); fill(...PANEL); rect(c.x, c.y, c.w, c.h, 8);
    if (!todo2.includes(i)) image(bufs2[i], c.x, c.y, c.w, c.h);
    let si = sel2.indexOf(i);
    if (si >= 0) { frameSel(c.x, c.y, c.w, c.h, si === 0 ? SUN : ORC, 4); note(si === 0 ? '親 A' : '親 B', c.x + 8, c.y + 22, si === 0 ? SUN : ORC, 15); }
    else if (i === hov) frameSel(c.x, c.y, c.w, c.h, INK, 1);
  }
  let px = 690, show = ind2[hov >= 0 ? hov : sel2.length ? sel2[0] : 0];
  panelBox(px, 100, 550, 330);
  note('式（' + (hov >= 0 ? 'マウスの絵' : sel2.length ? '親 A' : '左上の絵') + '）　深さ ' + depthOf(show.t), px + 16, 128, INK, 16);
  let s = nodeStr(show.t); if (s.length > 420) s = s.slice(0, 420) + ' …';
  textWrap(CHAR); noStroke(); fill(...MINT); textSize(14); textLeading(20); textAlign(LEFT, TOP); text('v = ' + s, px + 16, 144, 518, 270);
  note('色 = やわらかい配色（v、色のずれ ' + fmtN(show.ph, 2) + '）', px + 16, 420, DIMC, 13);
  note('世代 ' + gen2 + '　種 ' + seed2 + '　変異の確率 ' + fmtN(rate2, 2) + '（ノード 1 つあたり）', px, 470, INK, 15);
  note('親を 1 つ選んでスペース → 変異だけの子 8 つ（左上は親そのまま）', px, 500, DIMC, 14);
  note('親を 2 つ選んでスペース → A の枝の 1 つを B の枝に入れかえる（交叉）+ 変異', px, 524, DIMC, 14);
  note('式の葉：x, y, r（中心からの距離）, 定数。どの値も −1〜1 に収まるように作ってある', px, 560, DIMC, 13);
  note('sin(kπ·…) は波（k 本）、× は重ね合わせ、max は 2 つの形の「上側」、2|…|−1 は折り返し', px, 582, DIMC, 13);
  drawSelfTest();
}
function mousePressed() {
  let i = cellAt(cells2, mouseX, mouseY); if (i < 0) return;
  let k = sel2.indexOf(i);
  if (k >= 0) sel2.splice(k, 1); else { sel2.push(i); if (sel2.length > 2) sel2.shift(); }
}
function keyPressed() {
  if (key === ' ') breed2();
  if (key === RIGHT_ARROW) rate2 = clampv(rate2 + 0.05, 0.05, 0.6);
  if (key === LEFT_ARROW) rate2 = clampv(rate2 - 0.05, 0.05, 0.6);
  if (key === 'n' || key === 'N') { seed2++; restart2(); }
  if (key === 's' || key === 'S') saveCanvas('expression_image', 'png');
  return false;
}

// やってみよう
// 1. 同じ親を何世代も選びつづけると、式はどうなる？（長くなる？短くなる？）
// 2. まったくちがう 2 枚を親にして交叉すると、子は「両方に似る」？それとも片方？
// 3. ★ OPS1 に 'abs' しかないと、絵はどう変わる？ 新しい演算（例：x と y の大きいほう）を足してみよう
// 4. 変異の確率を 0.6 にすると、親の面影は残る？ 選ぶ楽しさと探す速さのつり合いを考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let t = ['avg', ['mul', ['x'], ['y']], ['sin', ['x'], 1]];
  check('手計算：avg(x×y, sin(π·x)) を (0.5, −0.5) で = (−0.25 + 1) / 2 = 0.375', near(evalNode(t, 0.5, -0.5), 0.375, 1e-12));
  check('手計算：2|0.25|−1 = −0.5、max(x, r) を (−0.6, 0.8) で = 1、cos(3π·0.5) = 0', near(evalNode(['abs', ['c', 0.25]], 0, 0), -0.5, 1e-12) && near(evalNode(['max', ['x'], ['r']], -0.6, 0.8), 1, 1e-12) && near(evalNode(['cos', ['c', 0.5], 3], 0, 0), 0, 1e-12));
  let run = (s) => { rngPush(s); let n = randNode(4); for (let k = 0; k < 10; k++) n = mutateNode(n, 0.2); rngPop(); return nodeStr(n); };
  check('同じ種 → 10 回変異させた式の指紋が一致、ちがう種 → ちがう', hashQ(run(3)) === hashQ(run(3)) && hashQ(run(3)) !== hashQ(run(4)));
  rngPush(5); let same = 0; for (let k = 0; k < 100; k++) { let n = randNode(5); if (nodeStr(mutateNode(n, 0)) === nodeStr(n)) same++; } rngPop();
  check('変異の確率 0 なら式は元のまま（100 本中 ' + same + ' 本）', same === 100);
  rngPush(6); let okx = 0, nx = 50;
  for (let k = 0; k < nx; k++) {
    let a = randNode(4), b = randNode(4), r = crossNode(a, b), subB = new Set(pathsOf(b).map((p) => nodeStr(getAt(b, p))));
    let back = setAt(cloneNode(r.kid), r.path, cloneNode(getAt(a, r.path)));
    if (subB.has(nodeStr(getAt(r.kid, r.path))) && nodeStr(back) === nodeStr(a)) okx++;
  }
  rngPop();
  check('交叉の子は「A の写しの 1 か所が B の枝」だけ：その枝は B にあり、A の枝にもどすと A と同じ（' + okx + ' / ' + nx + '）', okx === nx);
  rngPush(7); let inr = true, cnt = 0;
  for (let k = 0; k < 30; k++) { let n = randNode(6); for (let q = 0; q < 200; q++) { let v = evalNode(n, rnd() * 2 - 1, rnd() * 2 - 1); cnt++; if (!(v >= -1 && v <= 1)) inr = false; } }
  rngPop();
  check('式の値はいつも −1〜1（30 本 × 200 点 = ' + cnt + ' 点）', inr && cnt === 6000);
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
// ---- 色の道具：t（0〜1）→ やわらかい色（コサインの配色）、HSV → RGB（どちらも 0〜1）
function cosPal(t, ph) { let a = 2 * Math.PI * (0.75 * t + ph); return [0.52 + 0.43 * Math.cos(a), 0.52 + 0.43 * Math.cos(a - 1.0), 0.52 + 0.43 * Math.cos(a - 2.0)]; }   // 位相を少しずつずらした 3 本の波
function hsv2rgb(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
}
function putRGB(g, rgb, w, h) {         // 0〜1 の RGB 配列（w×h×3）→ 画像バッファ g（w×h）
  g.loadPixels(); let px = g.pixels;
  for (let i = 0; i < w * h; i++) { px[4 * i] = 255 * clampv(rgb[3 * i], 0, 1); px[4 * i + 1] = 255 * clampv(rgb[3 * i + 1], 0, 1); px[4 * i + 2] = 255 * clampv(rgb[3 * i + 2], 0, 1); px[4 * i + 3] = 255; }
  g.updatePixels();
}
function makeBuf(w, h) { let g = createGraphics(w, h); g.pixelDensity(1); return g; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
