// ============================================
// 15 カメラの次の瞬間を予測 📷 ─ 32 × 24 に縮めたカメラ画像の「次のコマ」を、直前の動き（コマの差）から直線で予測し、予測の誤差を画像で見せる
// 予測：次 = いま + k × (いま − 1 つ前)。k はたった 1 個の数で、最近のコマから最小二乗で決める（k = Σ 差・次の差 ÷ Σ 差²、古いコマほど軽く）
// k = 0 なら「いまのまま」、k = 1 なら「同じ速さで動き続ける」。予測できない動き（急に止まる・向きを変える・現れる）が誤差の画像で光る
// C カメラ ⇔ 合成画像（マウスで丸が動く）/ ↑↓ 予測の方法：学んだ k ⇔ k = 0 ⇔ k = 1 / S 保存
// カメラが使えないときは合成画像で動く
// ============================================

const GW = 32, GH = 24, NG15 = GW * GH, EVERY = 3, DECAY = 0.97;   // ★ 画像の大きさ・何コマごとに 1 枚とるか・古いコマを軽くする割合
const MODES = ['学んだ k', 'k = 0（いまのまま）', 'k = 1（同じ速さで動き続ける）'];
let cap = null, useCam = true, modeIdx = 0, prevF = null, curF = null, predF = null, errF = null, sxy = 0, sxx = 0, kHat = 0, errHist = [], baseHist = [], viewIms = [], synthT = 0, blobs = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  for (let i = 0; i < 4; i++) viewIms.push(createImage(GW, GH));
  restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart() { seedRng(76); prevF = null; curF = null; predF = new Float64Array(NG15); errF = new Float64Array(NG15); sxy = 0; sxx = 0; kHat = 0; errHist = []; baseHist = []; synthT = 0; blobs = [0, 1, 2].map(() => ({ x: rndRange(4, GW - 4), y: rndRange(4, GH - 4), vx: rndRange(-0.8, 0.8), vy: rndRange(-0.6, 0.6) })); }
// ---- 合成画像：はねる丸 3 つ（等速なので予測しやすい）+ マウスで動く丸（予測しにくい）
function synthFrame(mx, my) {
  let f = new Float64Array(NG15);
  for (let b of blobs) { b.x += b.vx; b.y += b.vy; if (b.x < 3 || b.x > GW - 3) b.vx = -b.vx; if (b.y < 3 || b.y > GH - 3) b.vy = -b.vy; }
  let all = [...blobs.map((b) => [b.x, b.y, 2.2]), [mx, my, 3]];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let v = 0.1 + 0.05 * Math.sin(i * 0.4 + j * 0.3); for (let [x, y, r] of all) v += 0.8 * Math.exp(-((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2) / (2 * r * r)); f[j * GW + i] = clampv(v, 0, 1); }
  synthT++; return f;
}
function grabGray() {                    // カメラ → 32 × 24 の明るさ（0〜1）。まだ使えなければ null
  if (!cap || !(cap.width > 0) || !(cap.height > 0)) return null;
  cap.loadPixels(); let n = cap.pixels ? cap.pixels.length / 4 : 0; if (n < NG15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap.width) / cap.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let f = new Float64Array(NG15);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let q = (Math.min(H - 1, Math.floor(((j + 0.5) * H) / GH)) * W + Math.min(W - 1, Math.floor(((i + 0.5) * W) / GW))) * 4; f[j * GW + i] = (0.3 * cap.pixels[q] + 0.59 * cap.pixels[q + 1] + 0.11 * cap.pixels[q + 2]) / 255; }
  return f;
}
function predictNext(cur, prev, k) { let p = new Float64Array(NG15); for (let q = 0; q < NG15; q++) p[q] = clampv(cur[q] + k * (cur[q] - prev[q]), 0, 1); return p; }   // ★ 次 = いま + k (いま − 前)
function kStats(prev, cur, nxt) { let a = 0, b = 0; for (let q = 0; q < NG15; q++) { let d0 = cur[q] - prev[q], d1 = nxt[q] - cur[q]; a += d0 * d1; b += d0 * d0; } return [a, b]; }   // Σ 差・次の差、Σ 差²
function sqErrF(a, b) { let s = 0; for (let q = 0; q < NG15; q++) s += (a[q] - b[q]) ** 2; return s / NG15; }
function kUse() { return modeIdx === 0 ? kHat : modeIdx === 1 ? 0 : 1; }
function takeFrame() {
  let f = useCam ? grabGray() : null;
  if (!f) f = synthFrame(clampv(mouseX / Math.max(1, width) * GW, 0, GW), clampv(mouseY / Math.max(1, height) * GH, 0, GH));
  if (prevF && curF) {                  // 新しいコマが来た：まず予測の答え合わせ、それから k を学ぶ
    for (let q = 0; q < NG15; q++) errF[q] = f[q] - predF[q];
    errHist.push(sqErrF(f, predF)); baseHist.push(sqErrF(f, curF)); if (errHist.length > 200) { errHist.shift(); baseHist.shift(); }
    let [a, b] = kStats(prevF, curF, f); sxy = DECAY * sxy + a; sxx = DECAY * sxx + b; kHat = sxx > 1e-9 ? clampv(sxy / sxx, -1, 2) : 0;
  }
  prevF = curF; curF = f;
  if (prevF) predF = predictNext(curF, prevF, kUse());
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(160, 120); cap.hide(); } catch (e) { cap = null; } }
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
  tankBg();
  hudTitle('カメラの次の瞬間を予測 📷：直前の動きから次のコマを予測し、予測できない動きを光らせる', 'C カメラ ⇔ 合成画像（マウスで丸が動く）　↑↓ 予測の方法　S 保存');
  if (frameCount % EVERY === 0) takeFrame();
  let camOk = useCam && cap && cap.width > 0, s = clampv(Math.floor((width - 140) / 3 / GW), 6, 12), x0 = 40, y0 = 130, gap = GW * s + 30;
  if (curF) {
    drawPixels(viewIms[0], curF, x0, y0, s, INK); drawPixels(viewIms[1], predF, x0 + gap, y0, s, GOLD); drawPixels(viewIms[2], errF.map((v) => clampv(v * 3, -1, 1)), x0 + 2 * gap, y0, s, INK, true);
  }
  note(useCam ? (camOk ? 'いまのコマ（カメラ、C で合成画像）' : 'いまのコマ（カメラが使えないので合成画像）') : 'いまのコマ（合成画像、マウスで丸が動く）', x0, y0 - 10, INK, 14);
  note('予測した次のコマ（' + MODES[modeIdx] + '）', x0 + gap, y0 - 10, GOLD, 14);
  note('予測の誤差（本物 − 予測、3 倍）赤 = 予測より明るい', x0 + 2 * gap, y0 - 10, CORAL, 14);
  let by = y0 + GH * s + 30;
  panelBox(x0, by, gap - 30, 150);
  note('学んだ k = ' + fmtN(kHat, 3), x0 + 16, by + 30, GOLD, 16);
  note('使っている k = ' + fmtN(kUse(), 3) + '（↑↓）', x0 + 16, by + 58, INK, 14);
  note('k = Σ 差・次の差 ÷ Σ 差²（最小二乗）', x0 + 16, by + 88, DIMC, 13);
  note('1 枚 = ' + EVERY + ' コマごと、古いほど ×' + DECAY, x0 + 16, by + 112, DIMC, 13);
  note('画素の数 ' + GW + ' × ' + GH + ' = ' + NG15, x0 + 16, by + 134, DIMC, 13);
  let g = { x: x0 + gap, y: by + 20, w: Math.max(260, width - x0 - gap - 50), h: 130, x0: 0, x1: 199, y0: -5, y1: -1 };
  plotAxes(g, '時間 →', '予測の誤差（画素の二乗の平均、log10）', [], [-5, -3, -1]);
  drawCurve(g, baseHist.map(log10Safe), DIMC, 1.5); drawCurve(g, errHist.map(log10Safe), GOLD, 2.5);
  legend(g.x, g.y + g.h + 40, [[GOLD, '選んだ予測'], [DIMC, 'いまのまま（k = 0、くらべる用）']]);
  note('動きが一定なら k は 1 に近づく。止まったり、ゆれたりすると 0 に近づく', x0, by + 250, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') { useCam = !useCam; restart(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { modeIdx = (modeIdx + (key === UP_ARROW ? 1 : MODES.length - 1)) % MODES.length; if (prevF) predF = predictNext(curF, prevF, kUse()); }
  if (key === 's' || key === 'S') saveCanvas('webcam_next_frame', 'png');
  return false;
}

// やってみよう
// 1. カメラの前で手を一定の速さで動かすと k はいくつになる？ 手を止めると？
// 2. 手を左右にふると、誤差の画像はどこが光る？（向きが変わる所は予測できない）
// 3. EVERY を 1 と 6 にすると、学んだ k と誤差はどう変わる？
// 4. k を画素ごとにちがう数にすると、もっと良く予測できる？ そのとき気をつけることは？（02 の範囲の外）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let c = new Float64Array(NG15).fill(0.42), p = predictNext(c, c, 0.7);
  check('動かない画像なら、予測 = いまの画像そのまま（どんな k でも）', p.every((v) => v === 0.42) && predictNext(c, c, 1).every((v) => v === 0.42));
  let f0 = new Float64Array(NG15), f1 = new Float64Array(NG15), f2 = new Float64Array(NG15);
  for (let q = 0; q < NG15; q++) { f0[q] = 0.2 + 0.1 * Math.sin(q); f1[q] = f0[q] + 0.01 * Math.cos(q); f2[q] = f1[q] + 0.01 * Math.cos(q); }
  let [a, b] = kStats(f0, f1, f2);
  check('同じ速さで明るさが変わる画像なら、最小二乗の k = 1（1e-12）', near(a / b, 1, 1e-12));
  seedRng(151); let g0 = Float64Array.from({ length: NG15 }, () => 0.5 + 0.1 * randn()), g1 = g0.map((v) => v + 0.05 * randn()), g2 = g1.map((v, q) => v + 0.6 * (v - g0[q]) + 0.02 * randn());
  let st = kStats(g0, g1, g2), kk = st[0] / st[1], e = (k) => { let s = 0; for (let q = 0; q < NG15; q++) s += (g2[q] - g1[q] - k * (g1[q] - g0[q])) ** 2; return s; };
  check('最小二乗の k：少しでもずらすと誤差が増える（いちばん小さい）', e(kk) < e(kk + 1e-3) && e(kk) < e(kk - 1e-3) && Math.abs(kk - 0.6) < 0.1);
  check('最小二乗の k の誤差 ≤ k = 0 と k = 1 の誤差', e(kk) <= e(0) && e(kk) <= e(1));
  restart(); let sf = synthFrame(5, 5);
  check('合成画像：32 × 24 画素、明るさは 0〜1', sf.length === NG15 && sf.every((v) => v >= 0 && v <= 1));
  check('カメラがなくても、画像をとる関数はエラーにならない（null を返す）', (() => { try { return cap === null ? grabGray() === null : true; } catch (err) { return false; } })());
  reportSelfTest();
}

// ==================================================
// ここから下は「世界モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夢の水槽：深い青緑の水、うすい水色の文字、さんご色と金色）
const BG = [8, 44, 54];                  // 背景（深い青緑）
const INK = [226, 246, 244];             // 文字（うすい水色がかった白）
const GOLD = [255, 204, 80], CORAL = [255, 120, 100], AQUA = [110, 220, 226], MINT = [140, 232, 172], LILAC = [190, 172, 250], ROSE = [250, 150, 190];
const DIMC = [130, 178, 184], PANEL = [12, 62, 74], LINEC = [44, 104, 116], GRIDC = [20, 70, 82];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let tankBuf = null;
function tankBg() {                     // 水槽の背景（上が少し明るい水。一度だけ描いて使い回す）
  if (!tankBuf || tankBuf.width !== width || tankBuf.height !== height) {
    tankBuf = createGraphics(width, height); tankBuf.noStroke();
    for (let y = 0; y < height; y += 4) { let t = y / Math.max(1, height); tankBuf.fill(BG[0] + 10 * (1 - t), BG[1] + 22 * (1 - t), BG[2] + 22 * (1 - t)); tankBuf.rect(0, y, width, 4); }
    tankBuf.stroke(GRIDC[0], GRIDC[1], GRIDC[2]); tankBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 40) tankBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) tankBuf.line(0, y, width, y);
  }
  image(tankBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndInt(n) { return Math.floor(rnd() * n); }
function randBatch(n, b) { let idx = []; for (let k = 0; k < b; k++) idx.push(rndInt(n)); return idx; }   // 0〜n−1 から b 個（重なりあり）
// ---- 16 × 16 の「ボールが跳ねる」動画。ボール = やわらかい丸（ガウスのふくらみ）、壁ではね返る
const PIX = 16, NPIX = PIX * PIX, BALL_R = 2.2;     // ★ 画像の大きさとボールの半径（画素）
function ballNew() { return { x: 2 + rnd() * (PIX - 4), y: 2 + rnd() * (PIX - 4), vx: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), vy: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7) }; }
function ballStep(b) {                  // 1 コマ進める（壁で鏡のようにはね返る）
  b.x += b.vx; b.y += b.vy;
  if (b.x < 1.5) { b.x = 3 - b.x; b.vx = Math.abs(b.vx); } if (b.x > PIX - 1.5) { b.x = 2 * (PIX - 1.5) - b.x; b.vx = -Math.abs(b.vx); }
  if (b.y < 1.5) { b.y = 3 - b.y; b.vy = Math.abs(b.vy); } if (b.y > PIX - 1.5) { b.y = 2 * (PIX - 1.5) - b.y; b.vy = -Math.abs(b.vy); }
}
function renderBall(px, x, y, amp) {    // px（長さ 256）にボールを足す。明るさ = exp(−d²/(2R²))
  for (let r = Math.max(0, Math.floor(y - 4)); r <= Math.min(PIX - 1, Math.ceil(y + 4)); r++)
    for (let c = Math.max(0, Math.floor(x - 4)); c <= Math.min(PIX - 1, Math.ceil(x + 4)); c++) {
      let d2 = (c + 0.5 - x) ** 2 + (r + 0.5 - y) ** 2; if (d2 < 16) px[r * PIX + c] += (amp || 1) * Math.exp(-d2 / (2 * BALL_R * BALL_R));
    }
  return px;
}
function ballPixels(b) { return renderBall(new Float64Array(NPIX), b.x, b.y, 1); }
function ballClips(nClip, len) {        // 動画の切れはし nClip 本 × len コマ（種は呼ぶ前に決める）
  let clips = [];
  for (let k = 0; k < nClip; k++) { let b = ballNew(), c = []; for (let t = 0; t < len; t++) { c.push(ballPixels(b)); ballStep(b); } clips.push(c); }
  return clips;
}
// ---- 画素の配列を拡大して描く（0〜1 → 色）。im は createImage(PIX, PIX) などで作っておく
function drawPixels(im, px, x, y, s, tint, signed) {
  im.loadPixels(); let n = im.width * im.height;
  for (let k = 0; k < n; k++) {
    let v = px[k], a = clampv(Math.abs(v), 0, 1), i = 4 * k;
    if (signed) { im.pixels[i] = v > 0 ? 40 + a * 215 : 20 + a * 60; im.pixels[i + 1] = v > 0 ? 50 + a * 70 : 50 + a * 170; im.pixels[i + 2] = v > 0 ? 60 + a * 40 : 60 + a * 190; }
    else { a = clampv(v, 0, 1); im.pixels[i] = 6 + a * (tint[0] - 6); im.pixels[i + 1] = 30 + a * (tint[1] - 30); im.pixels[i + 2] = 40 + a * (tint[2] - 40); }
    im.pixels[i + 3] = 255;
  }
  im.updatePixels(); noSmooth(); image(im, x, y, s * im.width, s * im.height); smooth();
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, s * im.width, s * im.height);
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function log10Safe(v) { return Math.log10(Math.max(1e-12, v)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function fdParam(P, i, lossFn) {        // 数 P[i] を ±h ずらして、損失の傾きを中心差分で
  let keep = P[i], h = 1e-5; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
  return (lp - lm) / (2 * h);
}
function gradAgree(pairs, lossFn) {     // いくつかの [値, 勾配] で、手で書いた勾配と中心差分の相対誤差の最大
  let worst = 0;
  for (let [P, G] of pairs) for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 5))) {
    let fd = fdParam(P, i, lossFn); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-6, Math.abs(fd) + Math.abs(G[i])));
  }
  return worst;
}
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
