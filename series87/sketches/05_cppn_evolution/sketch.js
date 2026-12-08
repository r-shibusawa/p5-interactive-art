// ============================================
// 05 CPPN を育てる ─ 04 の CPPN の重みと活性化関数を遺伝子にして、9 枚から選んで進化させる。
// 変異：各重みを確率 rate で少し動かし、たまに活性化関数を取りかえる。交叉：ノードごとに「入ってくる重みと活性化」を親 A か B から丸ごともらう。
// 右は系統図：各世代の 9 枚が 1 行。線は「どの親から来たか」。選んだ絵は大きな点
// みんなで選んだ絵を集めて育てる、という考え方は Picbreeder（2008）でも使われた。ここはそのしくみを小さくしたおもちゃ版
// クリック 親を選ぶ（2 つまで） / スペース 子をつくる / ← → 変異の確率 / N 最初から（種） / S 保存
// ============================================

const HID5 = 8, NL5 = 3, RES5 = 72;      // ★ ネットワークの大きさと、1 枚の計算の細かさ
const MSD5 = 0.5;                        // ★ 変異で重みを動かす大きさ（正規分布の標準偏差）
let rate5 = 0.2, seed5 = 1, gen5 = 0, ind5 = [], sel5 = [], cells5 = [], bufs5 = [], todo5 = [], lin5 = [], uid5 = 0, big5 = null, bigFor5 = null, bigRow5 = 0, bigRgb5 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  cells5 = cellsOf(9, 3, 40, 100, 600, 600, 10);
  for (let i = 0; i < 9; i++) bufs5.push(makeBuf(RES5, RES5));
  big5 = makeBuf(180, 180); bigRgb5 = new Float32Array(180 * 180 * 3);
  restart5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function cppnMut(cp, rate, sd) {        // 重み：確率 rate で + sd·正規乱数、活性化：確率 rate/4 で取りかえ。rate 0 なら元のまま
  let c = cppnCopy(cp);
  for (let l = 0; l < c.L.length; l++) {
    let Ly = c.L[l];
    for (let i = 0; i < Ly.w.length; i++) if (rnd() < rate) Ly.w[i] = clampv(Ly.w[i] + sd * randn(), -8, 8);
    if (l < c.L.length - 1) for (let j = 0; j < Ly.nout; j++) if (rnd() < rate / 4) Ly.a[j] = rndInt(4);
  }
  return c;
}
function cppnCross(a, b) {              // ノードごとに A か B をまるごと選ぶ（一様交叉）
  let c = cppnCopy(a);
  for (let l = 0; l < c.L.length; l++) {
    let Ly = c.L[l];
    for (let j = 0; j < Ly.nout; j++) if (rnd() < 0.5) { for (let i = 0; i < Ly.nin; i++) Ly.w[j * Ly.nin + i] = b.L[l].w[j * Ly.nin + i]; Ly.a[j] = b.L[l].a[j]; }
  }
  return c;
}
function restart5() {
  rngPush(seed5); ind5 = []; for (let i = 0; i < 9; i++) ind5.push({ cp: cppnMake(HID5, NL5, 1.6), id: uid5++, from: [] }); rngPop();
  gen5 = 0; sel5 = []; todo5 = [0, 1, 2, 3, 4, 5, 6, 7, 8]; lin5 = [ind5.map((d) => ({ id: d.id, from: [], chosen: false }))];
}
function breed5() {
  if (!sel5.length) return;
  let a = ind5[sel5[0]], b = sel5.length > 1 ? ind5[sel5[1]] : null;
  lin5[lin5.length - 1].forEach((r, k) => (r.chosen = sel5.includes(k)));
  rngPush(seed5 * 7919 + gen5 + 1); let out = [{ cp: cppnCopy(a.cp), id: uid5++, from: [sel5[0]] }];
  for (let i = 1; i < 9; i++) out.push({ cp: cppnMut(b ? cppnCross(a.cp, b.cp) : a.cp, rate5, MSD5), id: uid5++, from: b ? [sel5[0], sel5[1]] : [sel5[0]] });
  rngPop();
  ind5 = out; gen5++; sel5 = []; todo5 = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  lin5.push(ind5.map((d) => ({ id: d.id, from: d.from, chosen: false }))); if (lin5.length > 9) lin5.shift();
}

function draw() {
  greenBoard();
  hudTitle('CPPN を育てる：9 枚から選んで、重みと活性化を変異・交叉させる', 'クリック 親を選ぶ（2 つまで）　スペース 子をつくる　← → 変異の確率　N 最初から（種）　S 保存');
  for (let k = 0; k < 2 && todo5.length; k++) { let i = todo5.shift(); cppnRender(ind5[i].cp, bufs5[i], RES5, 0, 0, 1); }
  let hov = cellAt(cells5, mouseX, mouseY);
  for (let i = 0; i < 9; i++) {
    let c = cells5[i]; noStroke(); fill(...PANEL); rect(c.x, c.y, c.w, c.h, 8);
    if (!todo5.includes(i)) image(bufs5[i], c.x, c.y, c.w, c.h);
    let si = sel5.indexOf(i);
    if (si >= 0) { frameSel(c.x, c.y, c.w, c.h, si === 0 ? SUN : ORC, 4); note(si === 0 ? '親 A' : '親 B', c.x + 8, c.y + 22, si === 0 ? SUN : ORC, 15); }
    else if (i === hov) frameSel(c.x, c.y, c.w, c.h, INK, 1);
  }
  // ---- 右上：マウスの絵を細かく
  let pick = hov >= 0 ? ind5[hov] : ind5[sel5.length ? sel5[0] : 0];
  if (bigFor5 !== pick.id) { bigFor5 = pick.id; bigRow5 = 0; }
  let t0 = performance.now();
  while (bigRow5 < 180 && performance.now() - t0 < 6) { let j = bigRow5++; for (let i = 0; i < 180; i++) { let c = cppnEval(pick.cp, (2 * i + 1) / 180 - 1, (2 * j + 1) / 180 - 1), o = 3 * (j * 180 + i); bigRgb5[o] = c[0]; bigRgb5[o + 1] = c[1]; bigRgb5[o + 2] = c[2]; } }
  if (bigRow5 === 180 || bigRow5 % 30 === 0) putRGB(big5, bigRgb5, 180, 180);
  image(big5, 690, 100, 220, 220); frameSel(690, 100, 220, 220, LINEC, 1);
  note('マウスの絵を細かく', 690, 342, DIMC, 13);
  note('世代 ' + gen5, 940, 124, INK, 18);
  note('変異の確率 ' + fmtN(rate5, 2), 940, 152, INK, 15);
  note('（重み 1 つあたり）種 ' + seed5, 940, 174, DIMC, 13);
  note('1 つ選んでスペース → 変異', 940, 214, DIMC, 13);
  note('2 つ選んでスペース → 交叉 + 変異', 940, 236, DIMC, 13);
  note('左上の子は親 A そのまま', 940, 258, DIMC, 13);
  // ---- 右下：系統図
  let lx = 690, ly = 410, lw = 540, rh = 34;
  panelBox(lx, ly - 20, lw, lin5.length * rh + 30);
  note('系統図（上が古い世代、いちばん下が今の 9 枚）', lx + 12, ly - 26, INK, 14);
  let xOf = (k) => lx + 40 + k * (lw - 80) / 8;
  for (let r = 1; r < lin5.length; r++) for (let k = 0; k < 9; k++) for (let f of lin5[r][k].from) { stroke(...(f === lin5[r][k].from[0] ? SUN : ORC), 120); strokeWeight(1); line(xOf(f), ly + (r - 1) * rh + 6, xOf(k), ly + r * rh + 6); }
  for (let r = 0; r < lin5.length; r++) for (let k = 0; k < 9; k++) { let e = lin5[r][k]; noStroke(); fill(...(e.chosen ? SUN : r === lin5.length - 1 ? INK : DIMC)); circle(xOf(k), ly + r * rh + 6, e.chosen ? 12 : 6); }
  drawSelfTest();
}
function mousePressed() {
  let i = cellAt(cells5, mouseX, mouseY); if (i < 0) return;
  let k = sel5.indexOf(i);
  if (k >= 0) sel5.splice(k, 1); else { sel5.push(i); if (sel5.length > 2) sel5.shift(); }
}
function keyPressed() {
  if (key === ' ') breed5();
  if (key === RIGHT_ARROW) rate5 = clampv(rate5 + 0.05, 0.05, 1);
  if (key === LEFT_ARROW) rate5 = clampv(rate5 - 0.05, 0.05, 1);
  if (key === 'n' || key === 'N') { seed5++; restart5(); }
  if (key === 's' || key === 'S') saveCanvas('cppn_evolution', 'png');
  return false;
}

// やってみよう
// 1. 「目」「花」「波」など目標を決めて、何世代で近づけるかためそう。系統図はどんな形になる？
// 2. 変異の確率 0.05 と 0.5 で、子どうしの似かたをくらべよう
// 3. まったくちがう 2 枚を交叉すると、子は親の「どの部分」を受けつぐ？ ノードごとにまるごと、がポイント
// 4. ★ HID5 を 16 にすると、絵はどう変わる？ 選ぶ回数は増える？減る？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (s) => { rngPush(s); let c = cppnMake(HID5, NL5, 1.6); for (let k = 0; k < 10; k++) c = cppnMut(c, 0.3, MSD5); rngPop(); return hashQ(c.L.map((Ly) => Ly.w.concat(Ly.a))); };
  check('同じ種 → 10 回変異させた重みの指紋が一致、ちがう種 → ちがう', run(9) === run(9) && run(9) !== run(10));
  rngPush(51); let c0 = cppnMake(HID5, NL5, 1.6), h0 = hashQ(c0.L.map((Ly) => Ly.w.concat(Ly.a))), same = 0;
  for (let k = 0; k < 30; k++) if (hashQ(cppnMut(c0, 0, MSD5).L.map((Ly) => Ly.w.concat(Ly.a))) === h0) same++;
  rngPop();
  check('変異の確率 0 なら重みも活性化も元のまま（30 回中 ' + same + ' 回）', same === 30);
  rngPush(52); let okAll = true, fromA = 0, fromB = 0, nodes = 0;
  for (let t = 0; t < 20; t++) {
    let a = cppnMake(HID5, NL5, 1.6), b = cppnMake(HID5, NL5, 1.6), k = cppnCross(a, b);
    for (let l = 0; l < k.L.length; l++) for (let j = 0; j < k.L[l].nout; j++) {
      let n = k.L[l].nin, wk = k.L[l].w.slice(j * n, j * n + n), wa = a.L[l].w.slice(j * n, j * n + n), wb = b.L[l].w.slice(j * n, j * n + n);
      let isA = wk.every((v, i) => v === wa[i]) && k.L[l].a[j] === a.L[l].a[j], isB = wk.every((v, i) => v === wb[i]) && k.L[l].a[j] === b.L[l].a[j];
      nodes++; if (isA) fromA++; else if (isB) fromB++; else okAll = false;
    }
  }
  rngPop();
  check('交叉の子のノードは、どれも A か B のノードそのまま（A ' + fromA + '・B ' + fromB + ' / ' + nodes + '、両方から受けつぐ）', okAll && fromA + fromB === nodes && fromA > nodes / 4 && fromB > nodes / 4);
  rngPush(53); let c1 = cppnMake(HID5, NL5, 1.6), inr = true; for (let k = 0; k < 30; k++) c1 = cppnMut(c1, 1, 2); for (let k = 0; k < 500; k++) for (let v of cppnEval(c1, rndRange(-2, 2), rndRange(-2, 2))) if (!(v >= 0 && v <= 1)) inr = false; rngPop();
  check('強く 30 回変異させても、色はいつも 0〜1（500 点）', inr);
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
// ---- CPPN：(x, y, r, 1) → 隠れ層（ノードごとに sin・ガウス・tanh・絶対値）→ RGB（0〜1）
const ACTS = ['sin', 'gauss', 'tanh', 'abs'];
function actOf(k, v) { return k === 0 ? Math.sin(v) : k === 1 ? Math.exp(-v * v) * 2 - 1 : k === 2 ? Math.tanh(v) : Math.min(1, Math.abs(v)) * 2 - 1; }   // どれも −1〜1
function cppnMake(hid, nl, sd) {        // hid 個 × nl 層。重みは正規分布 × sd
  let L = [], nin = 4;
  for (let l = 0; l <= nl; l++) {
    let nout = l === nl ? 3 : hid, w = [], a = [];
    for (let i = 0; i < nout * nin; i++) w.push(randn() * sd);
    for (let i = 0; i < nout; i++) a.push(l === nl ? -1 : rndInt(4));
    L.push({ w, a, nin, nout }); nin = nout;
  }
  return { L, hid, nl };
}
function cppnEval(cp, x, y, keep) {     // 戻り値 [r, g, b]（0〜1）。keep があれば各層の値を入れる
  let v = [x, y, Math.hypot(x, y) * 1.4, 1];
  for (let l = 0; l < cp.L.length; l++) {
    let Ly = cp.L[l], o = new Array(Ly.nout);
    for (let j = 0; j < Ly.nout; j++) {
      let s = 0; for (let i = 0; i < Ly.nin; i++) s += Ly.w[j * Ly.nin + i] * v[i];
      o[j] = Ly.a[j] < 0 ? 1 / (1 + Math.exp(-s)) : actOf(Ly.a[j], s);
    }
    if (keep) keep.push(o);
    v = o;
  }
  return v;
}
function cppnRender(cp, g, n, cx, cy, half) {   // 中心 (cx, cy)、半分の幅 half の正方形を n×n で描く
  let rgb = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let c = cppnEval(cp, cx + half * ((2 * i + 1) / n - 1), cy + half * ((2 * j + 1) / n - 1)), o = 3 * (j * n + i);
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
  putRGB(g, rgb, n, n);
}
function cppnCopy(cp) { return { L: cp.L.map((Ly) => ({ w: Ly.w.slice(), a: Ly.a.slice(), nin: Ly.nin, nout: Ly.nout })), hid: cp.hid, nl: cp.nl }; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-6, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
