// ============================================
// 15 カメラ画像を描き直す ─ カメラの画像のまん中を 12 × 12 の明るさに縮め（4 × 4 のマスの平均）、明るさをのばして −1〜1 にする（暗いところ = インク）。
// それを 07 の描き直しの出発点にして、ここで学習した拡散モデル（01 と同じ図形の世界）で t 段もどすと、カメラの絵が「図形の世界の絵」に変わる。
// t が小さいとカメラの絵に近く、大きいと図形らしくなる。カメラが使えないときは、マウスで描いた絵を使う（C で切りかえ）
// 📷 カメラを使います（アドレスバーで許可。画像はどこにも送らない）
// ↑↓ 強さ t　スペース 今の絵で止める／動かす　C カメラ ／ マウス　ドラッグ 描く（マウスのとき）　X 描いた絵を消す　S 画像を保存
// ============================================

const RES15 = 12, GRAB15 = 48, HID15 = 128, LR15 = 2e-3;   // ★ 画像の大きさ、カメラから取る大きさ、かくれ層、学習率
let cap15 = null, useCam15 = true, set15, net15, steps15 = 0, tStr15 = 20, input15 = null, outs15 = [], frozen15 = false, round15 = 0, paint15, camBuf15 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  camOpen();
  set15 = makeShapeSet(1000, 15, { res: RES15 });
  net15 = mlpNew([RES15 * RES15 + TFEAT, HID15, HID15, RES15 * RES15], 151);
  paint15 = new Float64Array(GRAB15 * GRAB15).fill(1);   // マウスの絵（明るさ 0〜1、最初は白）
  for (let y = 0; y < GRAB15; y++) for (let x = 0; x < GRAB15; x++) if (Math.hypot(x - 24, y - 24) < 14 && Math.hypot(x - 24, y - 24) > 7) paint15[y * GRAB15 + x] = 0.1;
  seedRng(1515);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function grabSquare() {                  // カメラ → まん中の正方形を GRAB15 × GRAB15 の明るさ（0〜1）。映像がまだなら null
  if (!cap15 || !(cap15.width > 0)) return null;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GRAB15 * GRAB15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let side = Math.min(W, H), ox = Math.floor((W - side) / 2), oy = Math.floor((H - side) / 2), g = new Float64Array(GRAB15 * GRAB15);
  for (let y = 0; y < GRAB15; y++) for (let x = 0; x < GRAB15; x++) { let q = ((oy + Math.floor(((y + 0.5) * side) / GRAB15)) * W + ox + Math.floor(((x + 0.5) * side) / GRAB15)) * 4; g[y * GRAB15 + x] = (cap15.pixels[q] + cap15.pixels[q + 1] + cap15.pixels[q + 2]) / 765; }
  return g;
}
function blockMean(src, n, res) {        // n × n の明るさ → res × res（各マスの平均）
  let b = n / res, o = new Float64Array(res * res);
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) { let s = 0; for (let yy = 0; yy < b; yy++) for (let xx = 0; xx < b; xx++) s += src[(y * b + yy) * n + x * b + xx]; o[y * res + x] = s / (b * b); }
  return o;
}
function toInk(lum) {                    // 明るさ（0〜1）→ −1〜1。いちばん明るい = −1（紙）、いちばん暗い = +1（インク）
  let lo = Math.min(...lum), hi = Math.max(...lum), d = hi - lo;
  if (d < 0.05) return lum.map((v) => clampv(1 - 2 * v, -1, 1));   // ほとんど同じ明るさなら、のばさない（まっ白 → 紙）
  return lum.map((v) => 1 - (2 * (v - lo)) / d);
}
function startEdit15() { outs15 = []; for (let k = 0; k < 4; k++) outs15.push(chainNew(RES15 * RES15, 1500 + round15 * 10 + k, tStr15, input15)); }
function eps15(x, t) { return predEps(net15, x, t, null); }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; useCam15 = false; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap15) camHalt(cap15.elt);
}

function draw() {
  camSync(useCam15);
  wallBg();
  let g = useCam15 ? grabSquare() : null, camOk = !!g;
  hudTitle('カメラ画像を描き直す：図形の世界の拡散モデルで、t 段もどす', '↑↓ 強さ t = ' + tStr15 + '　スペース 今の絵で止める／動かす（' + (frozen15 ? '止めている' : '動いている') + '）　C カメラ ／ マウス（今：' + (camOk ? 'カメラ' : 'マウス') + '）　ドラッグ 描く　X 描いた絵を消す　S 画像を保存');
  for (let k = 0; k < 3; k++) { diffTrainBatch(net15, set15.xs, null, 16, steps15 < 6000 ? LR15 : LR15 / 3); steps15++; }
  let src = camOk ? g : paint15;
  if (!frozen15 || !input15) { if (!outs15.length || outs15.every((c) => c.t === 0) && frameCount % 20 === 0) { input15 = toInk(blockMean(src, GRAB15, RES15)); round15++; startEdit15(); } }
  chainsAdvance(outs15, eps15, 16);
  // ---- 左：入力
  let vx = 40, vy = 130, vs = 288;
  note(camOk ? 'カメラ（まん中の正方形）' : 'マウスの絵（ドラッグで描く）', vx, vy - 12, INK, 14);
  if (!camBuf15) camBuf15 = createImage(GRAB15, GRAB15);
  camBuf15.loadPixels(); for (let i = 0; i < src.length; i++) { let v = clampv(src[i] * 255, 0, 255); camBuf15.pixels[4 * i] = v; camBuf15.pixels[4 * i + 1] = v; camBuf15.pixels[4 * i + 2] = v; camBuf15.pixels[4 * i + 3] = 255; }
  camBuf15.updatePixels(); image(camBuf15, vx, vy, vs, vs); noFill(); stroke(...LINEC); rect(vx, vy, vs, vs);
  if (!camOk) note(useCam15 ? 'カメラの映像がまだ来ていない → マウスで描いた絵を使う' : 'C でカメラにもどす', vx, vy + vs + 22, DIMC, 13);
  note('12 × 12 に縮めて、明るさをのばす', vx, vy + vs + 52, INK, 14);
  if (input15) drawPix(input15, vx, vy + vs + 64, 144, RES15);
  // ---- 右：結果
  let rx = 400, ry = 130, rs = 150;
  note('描き直した絵（4 つの種）　強さ t = ' + tStr15 + ' / ' + TSTEPS, rx, ry - 12, INK, 14);
  for (let k = 0; k < outs15.length; k++) drawPix(outs15[k].x, rx + (k % 2) * (rs + 20), ry + Math.floor(k / 2) * (rs + 20), rs, RES15);
  noStroke(); fill(...LINEC); rect(rx, ry + 2 * (rs + 20) + 6, 2 * rs + 20, 8, 4); fill(...BLUE); rect(rx, ry + 2 * (rs + 20) + 6, ((2 * rs + 20) * tStr15) / TSTEPS, 8, 4);
  let tx = 760;
  note('しくみ（07 の描き直しと同じ）', tx, 150, INK, 15);
  note('① カメラの絵を 12 × 12 の明るさにする（4 × 4 のマスの平均）', tx, 180, DIMC, 13);
  note('② 暗いところを +1（インク）、明るいところを −1（紙）に', tx, 200, DIMC, 13);
  note('③ ノイズを t 段ぶん足す（閉じた式で一気に）', tx, 220, DIMC, 13);
  note('④ 図形だけを学習したモデルで t 段もどす', tx, 240, DIMC, 13);
  note('t が小さい：カメラの絵に近い', tx, 280, DIMC, 13);
  note('t が大きい：円・四角・十字…の世界の絵になる', tx, 300, DIMC, 13);
  note('モデルは図形しか知らないので、顔も手も', tx, 330, DIMC, 13);
  note('「知っている形」で描き直す', tx, 350, DIMC, 13);
  note('学習 ' + steps15 + ' 回（目安 8000 回）', tx, 400, INK, 13);
  progressBar(tx, 414, 360, steps15 / 8000);
  note('カメラの画像はこの画面の中だけで使い、どこにも送らない', tx, 460, DIMC, 13);
  drawSelfTest();
}
function mouseDragged() {
  if (useCam15 && grabSquare()) return;
  let cx = Math.floor(((mouseX - 40) / 288) * GRAB15), cy = Math.floor(((mouseY - 130) / 288) * GRAB15);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { let x = cx + dx, y = cy + dy; if (x >= 0 && x < GRAB15 && y >= 0 && y < GRAB15) paint15[y * GRAB15 + x] = 0.1; }
}
function keyPressed() {
  if (key === UP_ARROW) { tStr15 = Math.min(TSTEPS, tStr15 + 4); if (input15) startEdit15(); }
  if (key === DOWN_ARROW) { tStr15 = Math.max(0, tStr15 - 4); if (input15) startEdit15(); }
  if (key === ' ') frozen15 = !frozen15;
  if (key === 'c' || key === 'C') useCam15 = !useCam15;
  if (key === 'x' || key === 'X') paint15.fill(1);
  if (key === 's' || key === 'S') saveCanvas('webcam_img2img', 'png');
  return false;
}

// やってみよう
// 1. 手で丸を作ってカメラに見せよう。t = 12 と t = 28 で、結果はどう変わる？
// 2. スペースで止めて、t を変えながら同じ絵を描き直そう。どこで「図形」に変わる？
// 3. 明るい背景と暗い背景で、結果はどう変わる？（明るさをのばすので、いちばん暗いところがインクになる）
// 4. 人の写真を AI で描き直すときに、気をつけたいことは？（本人の同意、公開するかどうか）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let src = new Float64Array(GRAB15 * GRAB15); for (let y = 0; y < GRAB15; y++) for (let x = 0; x < GRAB15; x++) src[y * GRAB15 + x] = ((x * 7 + y * 13) % 17) / 16;
  let bm = blockMean(src, GRAB15, RES15), ok = true;
  for (let y = 0; y < RES15; y++) for (let x = 0; x < RES15; x++) { let s = 0; for (let k = 0; k < 16; k++) s += src[(4 * y + (k >> 2)) * GRAB15 + 4 * x + (k & 3)]; if (!near(bm[y * RES15 + x], s / 16, 1e-12)) ok = false; }
  check('48 × 48 → 12 × 12：各マス = 4 × 4 の 16 画素の平均（144 マスすべて、別の数え方と一致）', ok && bm.length === 144);
  let ink = toInk(bm), lo = argMax(bm.map((v) => -v)), hi = argMax(bm);
  check('いちばん暗いマス → +1（インク）、いちばん明るいマス → −1（紙）、ほかは −1〜1', ink[lo] === 1 && ink[hi] === -1 && ink.every((v) => v >= -1 && v <= 1));
  let tn = mlpNew([RES15 * RES15 + TFEAT, 16, 16, RES15 * RES15], 5), fe = (x, t) => predEps(tn, x, t, null);
  let c0 = chainNew(144, 3, 0, ink); while (c0.t > 0) chainStep(c0, fe);
  check('強さ t = 0 なら、入力の絵そのまま', intHash([c0.x]) === intHash([ink]));
  let ca = chainNew(144, 4, 20, ink), cb = chainNew(144, 4, 20, ink); while (ca.t > 0) { chainStep(ca, fe); chainStep(cb, fe); }
  check('同じ入力・同じ種・同じ強さなら、同じ結果', intHash([ca.x]) === intHash([cb.x]) && intHash([ca.x]) !== intHash([ink]));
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
