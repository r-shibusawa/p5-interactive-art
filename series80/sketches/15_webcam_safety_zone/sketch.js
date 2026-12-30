// ============================================
// 15 カメラで安全ゾーン 📷 ─ カメラの画像を 64 × 48 の明るさにして、前のコマとの差（フレーム差分）で「動いているところ」を見つける。
// 画面の右の四角が、ロボット（画面の中の腕）の作業ゾーン。ゾーンの中で動いているマスの割合が増えると減速し、多いと止まる。
// 動きがなくなっても、1 秒続けて静かになるまでは動き出さない（あわてて再開しない）。カメラが使えないときは、マウスで動かす丸が「人」
// C カメラ ⇔ マウス / ↑↓ 差のしきい値 / ← → ゾーンの幅 / S 画面を保存 / R 最初から
// ============================================

const GW15 = 64, GH15 = 48;              // ★ 小さくした画像の大きさ
const THRS = [0.04, 0.07, 0.1, 0.15];    // ★ 「動いた」とみなす明るさの差の候補（0〜1）
const ZW = [0.25, 0.35, 0.45];           // ★ ゾーンの幅の候補（画面の幅に対する割合）
const F_SLOW = 0.01, F_STOP = 0.03, QUIET = 60;   // ★ 減速を始める割合、止まる割合、再開までの静かなコマ数
let cap15 = null, useCam15 = false, prev15 = null, motion15 = null, thI = 1, zwI = 1, rob15 = null, hist15 = [], view15 = null, blob15 = [0.3, 0.5];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  view15 = createImage(GW15, GH15); motion15 = new Float64Array(GW15 * GH15); rob15 = newRob15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function newRob15() { return { speed: 1, stopped: false, quiet: 0, ang: 0 }; }
function zoneRect(wi) { return [1 - 0.04 - ZW[wi], 0.25, 1 - 0.04, 0.95]; }   // [左, 上, 右, 下]（0〜1）
function synthFrame(bx, by) {            // 合成画像：うすい模様の壁 + 人の丸（明るい）
  let g = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let u = (x + 0.5) / GW15, v = (y + 0.5) / GH15; g[y * GW15 + x] = 0.3 + 0.05 * Math.sin(u * 20) * Math.cos(v * 14) + (Math.hypot((u - bx) * 1.33, v - by) < 0.14 ? 0.5 : 0); }
  return g;
}
function grabGray() {                    // カメラ → 64 × 48 の明るさ（0〜1）。実際の画素数から計算して、いちばん近い画素を拾う
  if (!cap15 || !(cap15.width > 0) || !(cap15.height > 0)) return null;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;   // 本当に映像が来ているときだけ（許可されないときはマウスへ）
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / GH15)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / GW15))) * 4; g[y * GW15 + x] = (cap15.pixels[q] + cap15.pixels[q + 1] + cap15.pixels[q + 2]) / 765; }
  return g;
}
function frameDiff(a, b, thr) { let m = new Uint8Array(GW15 * GH15); if (!a || !b) return m; for (let i = 0; i < m.length; i++) m[i] = Math.abs(a[i] - b[i]) > thr ? 1 : 0; return m; }   // 前のコマとの差
function zoneFrac(mask, zr) {            // ゾーンの中で動いたマスの割合（0〜1）
  let c = 0, n = 0;
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let u = (x + 0.5) / GW15, v = (y + 0.5) / GH15; if (u >= zr[0] && u <= zr[2] && v >= zr[1] && v <= zr[3]) { n++; c += mask[y * GW15 + x]; } }
  return n ? c / n : 0;
}
function speedFor(f) { return f >= F_STOP ? 0 : f <= F_SLOW ? 1 : 1 - (f - F_SLOW) / (F_STOP - F_SLOW); }   // 割合が増えるほど遅く
function robStep(r, f) {                 // 止まったら、QUIET コマ続けて静か（f ≤ F_SLOW）になるまで止まったまま
  if (f >= F_STOP) { r.stopped = true; r.quiet = 0; }
  if (r.stopped) { r.quiet = f <= F_SLOW ? r.quiet + 1 : 0; if (r.quiet >= QUIET) r.stopped = false; }
  let want = r.stopped ? 0 : speedFor(f); r.speed = want < r.speed ? want : Math.min(want, r.speed + 0.02);   // 止まるのはすぐ、速くなるのはゆっくり
  r.ang += 0.03 * r.speed;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); useCam15 = true; } catch (e) { cap15 = null; useCam15 = false; } }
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
  navyBoard();
  hudTitle('カメラで安全ゾーン 📷：フレーム差分で動く人を見つけ、ゾーンに入ったらロボットが減速・停止', 'C カメラ ⇔ マウス　↑↓ 差のしきい値　← → ゾーンの幅　S 画面を保存　R 最初から　（カメラがないときは、マウスで動かす丸が人）');
  let vx = 40, vy = 110, vw = 640, vh = 480;
  let cur = useCam15 ? grabGray() : null, camOk = !!cur;
  if (!cur) { if (mouseX > vx && mouseX < vx + vw && mouseY > vy && mouseY < vy + vh) blob15 = [(mouseX - vx) / vw, (mouseY - vy) / vh]; else blob15 = [0.5 + 0.42 * Math.sin(frameCount * 0.03), 0.6 + 0.2 * Math.sin(frameCount * 0.05)]; cur = synthFrame(blob15[0], blob15[1]); }
  let mask = frameDiff(cur, prev15, THRS[thI]); prev15 = cur;
  for (let i = 0; i < motion15.length; i++) motion15[i] = Math.max(mask[i], motion15[i] * 0.85);
  let zr = zoneRect(zwI), f = zoneFrac(mask, zr); robStep(rob15, f);
  hist15.push([f, rob15.speed]); if (hist15.length > 600) hist15.shift();
  view15.loadPixels();
  for (let i = 0; i < GW15 * GH15; i++) { let g = cur[i] * 255, m = motion15[i]; view15.pixels[4 * i] = g * (1 - m) + AMB[0] * m; view15.pixels[4 * i + 1] = g * (1 - m) + AMB[1] * m; view15.pixels[4 * i + 2] = g * (1 - m) + AMB[2] * m * 0.3; view15.pixels[4 * i + 3] = 255; }
  view15.updatePixels(); noSmooth(); image(view15, vx, vy, vw, vh); smooth();
  let zx = vx + zr[0] * vw, zy = vy + zr[1] * vh, zw = (zr[2] - zr[0]) * vw, zh = (zr[3] - zr[1]) * vh;
  if (rob15.stopped) { hazardRect(zx, zy, zw, 10, AMB, 10); hazardRect(zx, zy + zh - 10, zw, 10, AMB, 10); }
  noFill(); stroke(...(rob15.stopped ? AMB : GRN)); strokeWeight(3); if (rob15.stopped) rect(zx, zy, zw, zh); else { dashLine(zx, zy, zx + zw, zy, 10, 6); dashLine(zx, zy + zh, zx + zw, zy + zh, 10, 6); dashLine(zx, zy, zx, zy + zh, 10, 6); dashLine(zx + zw, zy, zx + zw, zy + zh, 10, 6); }
  let bx = zx + zw / 2, by = zy + zh - 20, a1 = -Math.PI / 2 + 0.7 * Math.sin(rob15.ang), j1 = [bx + 110 * Math.cos(a1), by + 110 * Math.sin(a1)], a2 = a1 + 0.9 * Math.sin(rob15.ang * 1.7) - 0.6;
  stroke(...INK); strokeWeight(12); line(bx, by, j1[0], j1[1]); strokeWeight(8); line(j1[0], j1[1], j1[0] + 80 * Math.cos(a2), j1[1] + 80 * Math.sin(a2));
  noStroke(); fill(...DIMC); rect(bx - 22, by - 6, 44, 26, 5);
  if (!camOk) { noFill(); stroke(...LILAC); strokeWeight(2); circle(vx + blob15[0] * vw, vy + blob15[1] * vh, 0.28 * vh); }
  note(camOk ? 'カメラの画像（黄色 = 動いたところ）' : 'カメラなし：合成画像（紫の丸 = 人。マウスで動かす）', vx, vy + vh + 24, DIMC, 13);
  note('四角 = 作業ゾーン（緑の点線 = 動いている、黄色のしま = 止まっている）', vx, vy + vh + 46, DIMC, 13);
  // ---- 右：割合と速さ
  let rx = 730; panelBox(rx, 110, 510, 170);
  note('ゾーンの中で動いたマスの割合 = ' + fmtN(f * 100, 1) + '%', rx + 16, 142, INK, 16);
  note('ロボットの速さ ' + Math.round(rob15.speed * 100) + '%　' + (rob15.stopped ? '止まっている（静かになって ' + rob15.quiet + ' / ' + QUIET + ' コマ）' : '動いている'), rx + 16, 172, rob15.stopped ? AMB : GRN, 15);
  note('減速を始める ' + F_SLOW * 100 + '%、止まる ' + F_STOP * 100 + '%　差のしきい値 ' + THRS[thI], rx + 16, 202, DIMC, 13);
  note('ゾーンの幅 ' + Math.round(ZW[zwI] * 100) + '%　' + (camOk ? 'カメラ' : 'マウス'), rx + 16, 226, DIMC, 13);
  let g = { x: rx + 40, y: 330, w: 470, h: 200, x0: 0, x1: 600, y0: 0, y1: 0.2 };
  plotAxes(g, '最後の 10 秒', '動いたマスの割合（青）とロボットの速さ × 0.2（緑）', [], [0, F_SLOW, F_STOP, 0.2]);
  stroke(...AMB); strokeWeight(1); dashLine(g.x, gY(g, F_STOP), g.x + g.w, gY(g, F_STOP), 5, 4);
  drawCurve(g, hist15.map((h) => h[0]), SKY, 2); drawCurve(g, hist15.map((h) => h[1] * 0.2), GRN, 2);
  note('フレーム差分は「動き」しか見ない。じっと立っている人は見えない', rx, 600, DIMC, 13);
  note('→ 本物は距離のセンサなども合わせて使う', rx, 624, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') { useCam15 = !useCam15 && !!cap15; prev15 = null; }
  if (key === UP_ARROW) thI = Math.min(THRS.length - 1, thI + 1);
  if (key === DOWN_ARROW) thI = Math.max(0, thI - 1);
  if (key === RIGHT_ARROW) zwI = Math.min(ZW.length - 1, zwI + 1);
  if (key === LEFT_ARROW) zwI = Math.max(0, zwI - 1);
  if (key === 's' || key === 'S') saveCanvas('webcam_safety_zone', 'png');
  if (key === 'r' || key === 'R') { rob15 = newRob15(); hist15 = []; prev15 = null; motion15.fill(0); }
  return false;
}

// やってみよう
// 1. カメラの前でゆっくり手を動かすと？ 速く動かすと？ しきい値（↑↓）で何が変わる？
// 2. ゾーンの中でじっと止まってみよう。ロボットはどうなる？（フレーム差分の弱点）
// 3. ★ QUIET を 0 にすると、止まる・動くがパタパタ切りかわる。なぜ待つのがよい？
// 4. 部屋の明かりがちらつくと、何が起きるだろう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = synthFrame(0.3, 0.5), b = synthFrame(0.3, 0.5), zr = zoneRect(1);
  check('同じ画像どうしの差は 0（動いたマスなし）', zoneFrac(frameDiff(a, b, 0.07), [0, 0, 1, 1]) === 0);
  let r = newRob15(), prev = synthFrame(0.2, 0.6), stopAt = -1;
  for (let k = 1; k <= 30; k++) { let x = 0.2 + k * 0.022, cur = synthFrame(x, 0.6); robStep(r, zoneFrac(frameDiff(cur, prev, 0.07), zr)); prev = cur; if (r.stopped && stopAt < 0) stopAt = k; }
  check('人（丸）が横から作業ゾーンへ歩いて入ると、ロボットは止まる（速さ 0）', stopAt > 0 && r.speed === 0);
  let still = synthFrame(0.2 + 30 * 0.022, 0.6), back = -1;
  for (let k = 1; k <= 120; k++) { robStep(r, zoneFrac(frameDiff(still, still, 0.07), zr)); if (!r.stopped && back < 0) back = k; }
  check('動きがなくなると、ちょうど ' + QUIET + ' コマ（1 秒）静かになってから動き出す', back === QUIET);
  let fs = []; for (let i = 0; i <= 100; i++) fs.push(i * 0.002);
  check('割合が増えるほど速さは下がる（0〜1、止まる割合で 0）', fs.every((v, i) => { let s = speedFor(v); return s >= 0 && s <= 1 && (i === 0 || s <= speedFor(fs[i - 1])); }) && speedFor(F_STOP) === 0);
  let m = frameDiff(synthFrame(0.1, 0.1), synthFrame(0.9, 0.9), 0.07), fr = zoneFrac(m, [0, 0, 1, 1]);
  check('動いたマスの割合は 0〜1、丸が 2 か所で変わった分だけ（全体の 10% 未満）', fr > 0 && fr < 0.1);
  reportSelfTest();
}

// ==================================================
// ここから下は「安全の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（安全標識：濃い紺の地に白い文字、黄色 = 注意、緑 = 安全。色だけでなく形や線でも区別する）
const BG = [11, 22, 40];                 // 背景（濃い紺）
const INK = [236, 240, 246];             // 文字（白）
const AMB = [255, 194, 51], GRN = [60, 203, 138], SKY = [120, 186, 250], CORAL = [255, 120, 100], LILAC = [190, 160, 250];
const DIMC = [140, 154, 176], PANEL = [20, 35, 60], LINEC = [58, 78, 110], GRIDC = [17, 31, 53];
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
function navyBoard() {                  // 紺の地にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hazardRect(x, y, w, h, col, gap, round) {   // 黄色と紺のしま模様（立ち入り禁止の印）。しまは長方形（round なら円）の中だけ
  if (!(w > 1 && h > 1)) return;
  push(); let ctx = drawingContext; ctx.save(); ctx.beginPath();
  if (round) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); else ctx.rect(x, y, w, h);
  ctx.clip();
  noStroke(); fill(...BG); rect(x, y, w, h);
  stroke(...(col || AMB)); strokeWeight((gap || 16) * 0.45);
  for (let s = -h; s < w + h; s += gap || 16) line(x + s, y + h, x + s + h, y);
  ctx.restore(); pop();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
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
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前, 点線か], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s, dash] of items) { stroke(...c); strokeWeight(3); if (dash) dashLine(x, y, x + 18, y, 4, 3); else line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
