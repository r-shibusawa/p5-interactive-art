// ============================================
// 04 CPPN ─ 座標 (x, y, 中心からの距離 r, 1) を入れると色 (R, G, B) を返す小さなネットワーク。
// 隠れ層のノードはそれぞれ sin・ガウス・tanh・絶対値 のどれか（くり返し・山・なめらかな段・折り返し）。重みはランダム（学習しない）。
// 絵は「画素の表」ではなく「式」なので、ズームしても計算し直すだけで、いくらでも細かく描ける
// CPPN（ケネス・スタンリー 2007）のしくみを小さくしたおもちゃ版。重みを誤差逆伝播で学習する話はシリーズ 68 へ
// ドラッグ 動かす / ホイール・↑↓ ズーム / ← → 重みの大きさ / 0〜4 活性化（0 = まぜる、1 sin 2 ガウス 3 tanh 4 絶対値） / N 新しい重み（種） / Z 元の大きさ / S 保存
// ============================================

const HID4 = 8, NL4 = 3;                 // ★ 隠れ層のノード数と層の数
const RES4 = 300;                        // ★ 左の絵の計算の細かさ（300 × 300）
const ACTNAME = ['sin', 'ガウス', 'tanh', '絶対値'];
function actCol(k) { return [SUN, ORC, MINT, SKY][k]; }   // 活性化ごとの色
let seed4 = 1, sd4 = 1.6, mode4 = 0, cp4 = null, cx4 = 0, cy4 = 0, half4 = 1, img4 = null, rgb4 = null, row4 = 0, drag4 = null, probe4 = [0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  img4 = makeBuf(RES4, RES4); rgb4 = new Float32Array(RES4 * RES4 * 3);
  newNet4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newNet4() {
  rngPush(seed4); cp4 = cppnMake(HID4, NL4, sd4); rngPop();
  if (mode4 > 0) for (let l = 0; l < NL4; l++) cp4.L[l].a = cp4.L[l].a.map(() => mode4 - 1);
  row4 = 0;
}
const VX = 40, VY = 110, VS = 600;       // 左の絵の位置と大きさ
function toWorld(mx, my) { return [cx4 + half4 * (2 * (mx - VX) / VS - 1), cy4 + half4 * (2 * (my - VY) / VS - 1)]; }

function draw() {
  greenBoard();
  hudTitle('CPPN：座標 (x, y, r) を入れると色が出てくる小さなネットワーク', 'ドラッグ 動かす　ホイール・↑↓ ズーム　← → 重みの大きさ　0〜4 活性化（0 まぜる 1 sin 2 ガウス 3 tanh 4 絶対値）　N 新しい重み（種）　Z 元の大きさ　S 保存');
  let t0 = performance.now();                         // 1 コマ 12 ms まで、行ごとに計算
  while (row4 < RES4 && performance.now() - t0 < 12) {
    let j = row4++;
    for (let i = 0; i < RES4; i++) {
      let c = cppnEval(cp4, cx4 + half4 * ((2 * i + 1) / RES4 - 1), cy4 + half4 * ((2 * j + 1) / RES4 - 1)), o = 3 * (j * RES4 + i);
      rgb4[o] = c[0]; rgb4[o + 1] = c[1]; rgb4[o + 2] = c[2];
    }
    if (row4 === RES4 || row4 % 20 === 0) putRGB(img4, rgb4, RES4, RES4);
  }
  image(img4, VX, VY, VS, VS);
  if (row4 < RES4) { noStroke(); fill(...SUN); rect(VX, VY + VS + 4, VS * row4 / RES4, 4); }
  if (mouseX >= VX && mouseX < VX + VS && mouseY >= VY && mouseY < VY + VS) probe4 = toWorld(mouseX, mouseY);
  note('中心 (' + fmtN(cx4, 3) + ', ' + fmtN(cy4, 3) + ')　見ている幅 ' + fmtN(2 * half4, 4) + '（' + fmtN(1 / half4, 1) + ' 倍）　種 ' + seed4 + '　重みの大きさ ' + fmtN(sd4, 1), VX, VY + VS + 30, INK, 14);
  note('ズームしても画素がギザギザにならない：画素ごとに式を計算し直しているから', VX, VY + VS + 52, DIMC, 13);
  // ---- 右：ネットワークの図（マウスの点での各ノードの値）
  let keep = [], out = cppnEval(cp4, probe4[0], probe4[1], keep), inp = [probe4[0], probe4[1], Math.hypot(probe4[0], probe4[1]) * 1.4, 1];
  let px = 700, pw = 540, layers = [inp].concat(keep), pos = [];
  panelBox(px - 10, 100, pw + 20, 520);
  for (let l = 0; l < layers.length; l++) {
    let n = layers[l].length, col = [];
    for (let k = 0; k < n; k++) col.push([px + 30 + l * (pw - 60) / (layers.length - 1), 140 + (k + 0.5) * 440 / n]);
    pos.push(col);
  }
  for (let l = 0; l + 1 < layers.length; l++) {
    let Ly = cp4.L[l];
    for (let j = 0; j < Ly.nout; j++) for (let i = 0; i < Ly.nin; i++) {
      let w = Ly.w[j * Ly.nin + i], a = pos[l][i], b = pos[l + 1][j];
      stroke(...(w > 0 ? SUN : ORC), clampv(Math.abs(w) * 40, 10, 150)); strokeWeight(clampv(Math.abs(w), 0.3, 2.5)); line(a[0], a[1], b[0], b[1]);
    }
  }
  for (let l = 0; l < layers.length; l++) for (let k = 0; k < layers[l].length; k++) {
    let p = pos[l][k], v = layers[l][k], last = l === layers.length - 1, act = l > 0 && !last ? cp4.L[l - 1].a[k] : -1;
    stroke(...(act >= 0 ? actCol(act) : INK)); strokeWeight(2);
    fill(last ? [[255, 90, 90], [90, 230, 120], [90, 140, 255]][k].map((c) => c * v) : [128 + 127 * clampv(v, -1, 1), 128 + 127 * clampv(v, -1, 1), 128 + 127 * clampv(v, -1, 1)]);
    circle(p[0], p[1], 22);
  }
  noStroke(); fill(...INK); textSize(13); textAlign(RIGHT, CENTER);
  ['x', 'y', 'r', '1'].forEach((s, k) => text(s, pos[0][k][0] - 16, pos[0][k][1]));
  textAlign(LEFT, CENTER); ['R', 'G', 'B'].forEach((s, k) => text(s, pos[layers.length - 1][k][0] + 16, pos[layers.length - 1][k][1]));
  for (let k = 0; k < 4; k++) { noFill(); stroke(...actCol(k)); strokeWeight(2); circle(px + 10 + k * 130, 600, 14); note(ACTNAME[k], px + 24 + k * 130, 605, actCol(k), 13); }
  note('マウスの点 (' + fmtN(probe4[0], 2) + ', ' + fmtN(probe4[1], 2) + ') での各ノードの値（白 = +1、黒 = −1）→ 色 (' + out.map((v) => Math.round(255 * v)).join(', ') + ')', px - 10, 650, INK, 13);
  note('線：黄 = 正の重み、紫 = 負の重み、太いほど大きい。sin は縞のくり返し、', px - 10, 676, DIMC, 13);
  note('ガウスは山（1 つの帯）、tanh はなめらかな段、絶対値は左右の折り返しをつくる', px - 10, 698, DIMC, 13);
  drawSelfTest();
}
function zoomAt(f, mx, my) { let w = toWorld(mx, my); half4 = clampv(half4 * f, 1e-4, 50); cx4 = w[0] - half4 * (2 * (mx - VX) / VS - 1); cy4 = w[1] - half4 * (2 * (my - VY) / VS - 1); row4 = 0; }
function mouseWheel(e) { if (mouseX >= VX && mouseX < VX + VS && mouseY >= VY && mouseY < VY + VS) { zoomAt(e.delta > 0 ? 1.25 : 0.8, mouseX, mouseY); return false; } }
function mousePressed() { if (mouseX >= VX && mouseX < VX + VS && mouseY >= VY && mouseY < VY + VS) drag4 = [mouseX, mouseY, cx4, cy4]; }
function mouseDragged() { if (drag4) { cx4 = drag4[2] - (mouseX - drag4[0]) * 2 * half4 / VS; cy4 = drag4[3] - (mouseY - drag4[1]) * 2 * half4 / VS; row4 = 0; } }
function mouseReleased() { drag4 = null; }
function keyPressed() {
  if (key === UP_ARROW) zoomAt(0.7, VX + VS / 2, VY + VS / 2);
  if (key === DOWN_ARROW) zoomAt(1 / 0.7, VX + VS / 2, VY + VS / 2);
  if (key === RIGHT_ARROW) { sd4 = clampv(sd4 + 0.4, 0.4, 6); newNet4(); }
  if (key === LEFT_ARROW) { sd4 = clampv(sd4 - 0.4, 0.4, 6); newNet4(); }
  if ('01234'.includes(key)) { mode4 = +key; newNet4(); }
  if (key === 'n' || key === 'N') { seed4++; newNet4(); }
  if (key === 'z' || key === 'Z') { cx4 = 0; cy4 = 0; half4 = 1; row4 = 0; }
  if (key === 's' || key === 'S') saveCanvas('cppn', 'png');
  return false;
}

// やってみよう
// 1. 1（sin だけ）、2（ガウスだけ）、3（tanh だけ）、4（絶対値だけ）でくらべよう。それぞれどんな模様の「くせ」がある？
// 2. → で重みを大きくすると、模様はどう細かくなる？ ← で小さくすると？
// 3. ↑ で 100 倍までズームしよう。細部はどこまでつづく？ sin が多いと？
// 4. ★ 入力に新しい座標（例：角度 atan2(y, x)）を足すには、cppnEval の v をどう変える？（4 → 5 入力）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let tiny = { L: [{ w: [1, 0, 0, 0], a: [0], nin: 4, nout: 1 }, { w: [2, -1, 0], a: [-1, -1, -1], nin: 1, nout: 3 }] };
  let o = cppnEval(tiny, Math.PI / 6, 0), sg = (v) => 1 / (1 + Math.exp(-v));
  check('手計算：sin(π/6) = 0.5 → 出力 (σ(1), σ(−0.5), σ(0)) = (0.7311, 0.3775, 0.5)', near(o[0], sg(1), 1e-12) && near(o[1], sg(-0.5), 1e-12) && near(o[2], 0.5, 1e-12));
  check('4 つの活性化：sin(π/2) = 1、ガウス(0) = 1、tanh(0) = 0、絶対値(0.25) = −0.5（どれも −1〜1）', near(actOf(0, Math.PI / 2), 1) && near(actOf(1, 0), 1) && near(actOf(2, 0), 0) && near(actOf(3, 0.25), -0.5) && near(actOf(1, 50), -1, 1e-9));
  rngPush(41); let cp = cppnMake(HID4, NL4, 3), inr = true, cnt = 0;
  for (let k = 0; k < 1000; k++) { let c = cppnEval(cp, rndRange(-50, 50), rndRange(-50, 50)); for (let v of c) { cnt++; if (!(v >= 0 && v <= 1)) inr = false; } }
  rngPop();
  check('出力はいつも 0〜1（遠くの座標をふくむ 1000 点 × 3 色 = ' + cnt + '）', inr && cnt === 3000);
  let fp = (s) => { rngPush(s); let c = cppnMake(HID4, NL4, 1.6); rngPop(); let v = []; for (let k = 0; k < 50; k++) v.push(...cppnEval(c, k / 25 - 1, Math.sin(k))); return hashQ(v); };
  check('同じ種 → 同じ重み → 同じ色（50 点の指紋）、ちがう種 → ちがう', fp(5) === fp(5) && fp(5) !== fp(6));
  rngPush(42); let cq = cppnMake(HID4, NL4, 1.6), a = cppnEval(cq, 0.3137, -0.2718); rngPop();
  let keepC = [cx4, cy4, half4]; cx4 = 0.3137; cy4 = -0.2718; let same = true;
  for (let h of [1, 0.01, 0.0001]) { half4 = h; let w = toWorld(VX + VS / 2, VY + VS / 2), b = cppnEval(cq, w[0], w[1]); if (!near(b[0], a[0], 1e-12) || !near(b[2], a[2], 1e-12)) same = false; }
  [cx4, cy4, half4] = keepC;
  check('ズーム 1 倍・100 倍・1 万倍で、画面の中心の色は同じ点の式の値（解像度に関係ない）', same);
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
