// ============================================
// 15 カメラで見て、言葉で指す ─ カメラの画像を 32×24 に小さくし、4×4 画素のパッチ（8×6 = 48 個）に分ける。
// 各パッチの「キー」= [赤っぽさ, 緑っぽさ, 青っぽさ, 明るさ, 横の位置, 縦の位置]。選んだ単語の「クエリ」を足して内積 → ソフトマックス → 注意の熱マップ。
// いちばん重みの大きいパッチを指す。単語のクエリは手で決めたもの（学習はしない。おもちゃ版）。カメラが使えないときは合成画像
// 1〜6 単語をつける ⇔ はずす（赤い 緑の 青い 明るい 左 右）/ ↑↓ 温度 / C カメラ ⇔ 合成画像 / S 画面を保存
// ============================================

const CW = 32, CH = 24, PS15 = 4, GW = CW / PS15, GH = CH / PS15;   // ★ 画像の大きさとパッチの大きさ
const WORDS15 = [                                    // ★ 単語のクエリ（キーの 6 つの成分への重み）
  { w: '赤い', q: [3, -1.5, -1.5, 0, 0, 0] },
  { w: '緑の', q: [-1.5, 3, -1.5, 0, 0, 0] },
  { w: '青い', q: [-1.5, -1.5, 3, 0, 0, 0] },
  { w: '明るい', q: [0, 0, 0, 4, 0, 0] },
  { w: '左', q: [0, 0, 0, 0, -3, 0] },
  { w: '右', q: [0, 0, 0, 0, 3, 0] },
];
const TEMPS = [0.05, 0.1, 0.2, 0.4, 0.8];            // ★ 温度の候補
let cap = null, useCam = false, on15 = [true, false, false, false, true, false], tIdx = 2, px15 = null, view15 = null, synthPhase = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  view15 = createImage(CW, CH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function synthImg(ph) {                  // 合成画像：赤い丸が左と右に 1 つずつ、緑・青・明るい白の丸（ゆっくり動く）
  let px = new Float64Array(CW * CH * 3), blobs = [[0.2, 0.55, [0.85, 0.15, 0.12]], [0.78, 0.3, [0.8, 0.2, 0.15]], [0.5, 0.75, [0.15, 0.7, 0.25]], [0.88, 0.78, [0.15, 0.3, 0.85]], [0.42 + 0.05 * Math.sin(ph), 0.2, [0.97, 0.97, 0.95]]];
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    let u = (x + 0.5) / CW, v = (y + 0.5) / CH, c = [0.42, 0.4, 0.37], i = (y * CW + x) * 3;
    for (let [bx, by, col] of blobs) if (Math.hypot((u - bx) * CW / CH, v - by) < 0.11) c = col;
    for (let k = 0; k < 3; k++) px[i + k] = c[k];
  }
  return px;
}
function grabCam() {                     // カメラ → 32×24（0〜1）。実際の画素数から計算して、いちばん近い画素を拾う
  if (!cap || !(cap.width > 0) || !(cap.height > 0)) return null;
  cap.loadPixels(); let n = cap.pixels ? cap.pixels.length / 4 : 0; if (n < CW * CH) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap.width) / cap.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let px = new Float64Array(CW * CH * 3);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / CH)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / CW))) * 4, i = (y * CW + x) * 3; for (let k = 0; k < 3; k++) px[i + k] = cap.pixels[q + k] / 255; }
  return px;
}
function patchKeys(px) {                 // 各パッチのキー（6 つ）
  let out = [];
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    let r = 0, g = 0, b = 0, n = PS15 * PS15;
    for (let y = 0; y < PS15; y++) for (let x = 0; x < PS15; x++) { let i = ((gy * PS15 + y) * CW + gx * PS15 + x) * 3; r += px[i]; g += px[i + 1]; b += px[i + 2]; }
    r /= n; g /= n; b /= n; let br = (r + g + b) / 3;
    out.push([r - br, g - br, b - br, br - 0.5, (gx + 0.5) / GW - 0.5, (gy + 0.5) / GH - 0.5]);
  }
  return out;
}
function queryOf(sel) { let q = [0, 0, 0, 0, 0, 0]; sel.forEach((s, i) => { if (s) for (let j = 0; j < 6; j++) q[j] += WORDS15[i].q[j]; }); return q; }
function attnMap(keysP, q, temp) { let z = keysP.map((k) => k.reduce((s, v, j) => s + v * q[j], 0) / temp), m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sumOf(e); return e.map((v) => v / s); }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(160, 120); cap.hide(); useCam = true; } catch (e) { cap = null; useCam = false; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap) camHalt(cap.elt);
}

function draw() {
  camSync(useCam);
  whiteboard();
  hudTitle('カメラで見て、言葉で指す：単語のクエリとパッチのキーの内積 → 注意の熱マップ', '1〜6 単語をつける ⇔ はずす　↑↓ 温度　C カメラ ⇔ 合成画像　S 画面を保存　（単語のクエリは手で決めたもの：おもちゃ版）');
  let camPx = useCam ? grabCam() : null; synthPhase += 0.02;
  px15 = camPx || synthImg(synthPhase);
  let keysP = patchKeys(px15), q = queryOf(on15), A = attnMap(keysP, q, TEMPS[tIdx]), best = argMax(A);
  // ---- 画像と熱マップ
  view15.loadPixels(); for (let p = 0; p < CW * CH; p++) { for (let k = 0; k < 3; k++) view15.pixels[p * 4 + k] = px15[p * 3 + k] * 255; view15.pixels[p * 4 + 3] = 255; } view15.updatePixels();
  let ix = 30, iy = 110, sc = 18, cell = PS15 * sc;
  noSmooth(); image(view15, ix, iy, CW * sc, CH * sc); smooth();
  let amax = Math.max(...A);
  for (let p = 0; p < GW * GH; p++) { let gx = p % GW, gy = Math.floor(p / GW); stroke(255, 255, 255, 120); strokeWeight(1); fill(...MRED, 200 * A[p] / amax); rect(ix + gx * cell, iy + gy * cell, cell, cell); }
  let bx = ix + (best % GW + 0.5) * cell, by = iy + (Math.floor(best / GW) + 0.5) * cell;
  stroke(255); strokeWeight(6); noFill(); circle(bx, by, cell * 0.9); stroke(...MBLUE); strokeWeight(3); circle(bx, by, cell * 0.9);
  note(camPx ? 'カメラ（左右反転）' : useCam ? 'カメラを待っています（いまは合成画像）' : '合成画像（C でカメラ）', ix, iy + CH * sc + 22, DIMC, 13);
  note('赤 = 注意の重み（いちばん大きいパッチを 1 として）　青い丸 = 指した場所', ix, iy + CH * sc + 44, DIMC, 13);
  // ---- 右：単語とクエリ
  let rx = 650, ry = 120;
  note('指示の単語（1〜6）', rx, ry, INK, 14);
  WORDS15.forEach((wd, i) => { let x = rx + i * 90, y = ry + 14; stroke(...(on15[i] ? MBLUE : LINEC)); strokeWeight(on15[i] ? 2 : 1); fill(...(on15[i] ? [225, 235, 252] : [255, 255, 255])); rect(x, y, 80, 34, 6); note((i + 1) + ' ' + wd.w, x + 10, y + 23, on15[i] ? MBLUE : DIMC, 14); });
  let words = WORDS15.filter((_, i) => on15[i]).map((wd) => wd.w);
  note('指示：' + (words.length ? words.join(' ') + ' もの' : '（単語なし → どこも同じ重み）'), rx, ry + 80, INK, 15);
  let names = ['赤っぽさ', '緑っぽさ', '青っぽさ', '明るさ', '横（右が +）', '縦（下が +）'];
  note('クエリ q と、指した場所のキー k', rx, ry + 116, INK, 14);
  names.forEach((nm, j) => { let y = ry + 140 + j * 24; note(nm, rx, y + 12, DIMC, 13); note(fmtN(q[j], 1), rx + 130, y + 12, q[j] ? MBLUE : DIMC, 13); note(fmtN(keysP[best][j], 2), rx + 200, y + 12, INK, 13); });
  note('q', rx + 130, ry + 134, MBLUE, 12); note('k', rx + 200, ry + 134, INK, 12);
  let order = A.map((a, i) => [a, i]).sort((u, v) => v[0] - u[0]).slice(0, 5);
  note('重みの大きいパッチ（温度 ' + TEMPS[tIdx] + '）', rx + 290, ry + 116, INK, 14);
  order.forEach(([a, i], r) => { let y = ry + 140 + r * 24; note('(' + (i % GW) + ', ' + Math.floor(i / GW) + ')', rx + 290, y + 12, DIMC, 13); noStroke(); fill(...MRED, 180); rect(rx + 370, y + 2, 160 * a, 14, 3); note(fmtN(a, 3), rx + 376 + 160 * a, y + 12, DIMC, 12); });
  let lines = ['重み = softmax（q・k / 温度）。注意（03）と同じ計算で、クエリが言葉、キーが画像のパッチ', '「赤い」だけだと赤い丸が 2 つあって迷う。「左」を足すと 1 つに決まる', '温度を上げると、重みが広がって「どこを指すか」があいまいになる', '本物の VLA では、キーもクエリも学習で作られ、ずっと大きなベクトルになる'];
  lines.forEach((t, i) => note(t, rx, ry + 320 + i * 22, DIMC, 13));
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4', '5', '6'].includes(key)) on15[+key - 1] = !on15[+key - 1];
  if (key === UP_ARROW) tIdx = Math.min(TEMPS.length - 1, tIdx + 1);
  if (key === DOWN_ARROW) tIdx = Math.max(0, tIdx - 1);
  if (key === 'c' || key === 'C') useCam = !useCam && !!cap;
  if (key === 's' || key === 'S') saveCanvas('webcam_grounding', 'png');
  return false;
}

// やってみよう
// 1. 赤い物（ペンのキャップなど）をカメラに映して「赤い」を選ぼう。2 つ映すと、「左」「右」で指し分けられる？
// 2. 「明るい」だけにして、手で照明をかくすとどう変わる？
// 3. 温度を 0.05 と 0.8 でくらべよう。熱マップの広がり方は？
// 4. 新しい単語「暗い」を WORDS15 に足してみよう（クエリは？）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let px = synthImg(0), kp = patchKeys(px), at = (sel, t) => attnMap(kp, queryOf(sel), t);
  check('注意の重みは 0 以上で、合計 1', at([true, false, false, false, true, false], 0.2).every((a) => a >= 0) && near(sumOf(at([true, false, false, false, true, false], 0.2)), 1, 1e-12));
  let cx = (p) => (p % GW + 0.5) / GW, cy = (p) => (Math.floor(p / GW) + 0.5) / GH;
  let pL = argMax(at([true, false, false, false, true, false], 0.2)), pR = argMax(at([true, false, false, false, false, true], 0.2));
  check('合成画像で「赤い 左」は左の赤い丸（0.2, 0.55）、「赤い 右」は右の赤い丸（0.78, 0.3）の近くを指す', Math.hypot(cx(pL) - 0.2, cy(pL) - 0.55) < 0.15 && Math.hypot(cx(pR) - 0.78, cy(pR) - 0.3) < 0.15);
  let pG = argMax(at([false, true, false, false, false, false], 0.2)), pB = argMax(at([false, false, true, false, false, false], 0.2));
  check('「緑の」は緑の丸、「青い」は青い丸の近くを指す', Math.hypot(cx(pG) - 0.5, cy(pG) - 0.75) < 0.15 && Math.hypot(cx(pB) - 0.88, cy(pB) - 0.78) < 0.15);
  let mx = TEMPS.map((t) => Math.max(...at([true, false, false, false, true, false], t)));
  check('温度を上げるほど、いちばん大きい重みは小さくなる（広がる）', mx.every((v, i) => i === 0 || v < mx[i - 1]));
  check('単語なしなら、48 個のパッチがどれも同じ重み 1/48', at([false, false, false, false, false, false], 0.2).every((a) => near(a, 1 / 48, 1e-12)));
  reportSelfTest();
}

// ==================================================
// ここから下は「VLA の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（研究室のホワイトボード：白い板、黒っぽいマーカー、青・赤・緑のマーカー）
const BG = [250, 250, 246];              // 背景（ホワイトボード）
const INK = [38, 42, 50];                // 文字（黒っぽいマーカー）
const MBLUE = [30, 86, 196], MRED = [210, 52, 44], MGREEN = [46, 160, 86], MORNG = [226, 128, 24], MPURP = [126, 70, 176];
const DIMC = [112, 118, 128], PANEL = [240, 242, 246], LINEC = [196, 202, 212], GRIDC = [236, 239, 244];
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
function whiteboard() {                 // ホワイトボードの薄い方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function heatCol(v) {                   // 0〜1 → 白 → 青（注意の重みの色）
  v = clampv(v, 0, 1); return [250 - 220 * v, 250 - 164 * v, 246 - 50 * v];
}
function divCol(v) {                    // −1〜1 → 赤 ・ 白 ・ 青（符号のある数）
  v = clampv(v, -1, 1); return v >= 0 ? [250 - 220 * v, 250 - 164 * v, 246 - 50 * v] : [250 + 40 * v, 250 + 198 * v, 246 + 202 * v];
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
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
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
