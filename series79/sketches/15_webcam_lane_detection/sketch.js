// ============================================
// 15 カメラで線を見つける 📷 ─ カメラ画像の明るい線（白い紙のテープや、紙にかいた太い線など）を、直線として見つける
// ① 明るさの変わり目（エッジ）をソーベルフィルタで探す → ② ハフ変換：エッジの点ごとに「その点を通る直線 (θ, ρ)」全部に 1 票ずつ入れる
// ③ 票がいちばん集まった 2 本 = 左右の線。2 本のまん中 = 車線のまん中 → 右下の小さな車が、その線に沿って純追従法（01）で走る
// カメラが使えないときは、合成した道路の画像で動く。画面の下 6 割だけを見る（上は空や遠く）
// C カメラ ⇔ 合成の道路 / ↑↓ エッジのしきい値 / ← → 合成の道路の向き / S 画像を保存
// ============================================

const IW = 160, IH = 120;               // ★ 調べる画像の大きさ（画素）
const NTH = 90;                         // ★ 角度 θ の区切り（2° ごと）
const ROI_TOP = 0.4;                    // ★ 画像の上から 4 割は見ない
const TH_LIST = [0.15, 0.25, 0.4, 0.6]; // ★ エッジのしきい値（明るさの変化、0〜1）
let cap = null, useCam = false, thSel = 1, curve15 = 0.0, gray15 = null, edge15 = null, acc15 = null, lines15 = [], img15 = null, eimg15 = null, himg15 = null, mini = null, lane15 = null;
const RHO_MAX = Math.ceil(Math.hypot(IW, IH)), NRHO = 2 * RHO_MAX + 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  img15 = createImage(IW, IH); eimg15 = createImage(IW, IH); himg15 = createImage(NTH, NRHO);
  mini = { y: 0, th: 0, dl: 0, trail: [] };
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 画像の道具（ただの数の配列。p5 なしで動く）
function synthRoad(t, curve, out) {     // 合成の道路：暗い路面に、遠くで近づく 2 本の白い線（少しゆれる）+ ノイズ
  out = out || new Float64Array(IW * IH);
  let hx = IW / 2 + 18 * Math.sin(t * 0.6) + curve * 30, hy = IH * 0.35;
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) {
    let v = y < hy ? 0.55 + 0.2 * (1 - y / hy) : 0.22, u = (y - hy) / (IH - hy);
    if (y >= hy) for (let side of [-1, 1]) { let lx = hx + side * u * 70, w = 0.6 + 2.4 * u; if (Math.abs(x - lx) < w) v = 0.92; }
    out[y * IW + x] = clampv(v + 0.04 * Math.sin(x * 12.9898 + y * 78.233 + t * 3), 0, 1);
  }
  return out;
}
function sobel(g, out) {                // エッジの強さ（となりの明るさの差。横と縦をまとめた大きさ）
  out = out || new Float64Array(IW * IH); out.fill(0);
  for (let y = 1; y < IH - 1; y++) for (let x = 1; x < IW - 1; x++) {
    let p = (dx, dy) => g[(y + dy) * IW + x + dx];
    let gx = (p(1, -1) + 2 * p(1, 0) + p(1, 1)) - (p(-1, -1) + 2 * p(-1, 0) + p(-1, 1)), gy = (p(-1, 1) + 2 * p(0, 1) + p(1, 1)) - (p(-1, -1) + 2 * p(0, -1) + p(1, -1));
    out[y * IW + x] = Math.hypot(gx, gy) / 4;
  }
  return out;
}
const COS15 = [], SIN15 = []; for (let k = 0; k < NTH; k++) { COS15.push(Math.cos(Math.PI * k / NTH)); SIN15.push(Math.sin(Math.PI * k / NTH)); }
function hough(e, th, out) {           // ハフ変換：x cos θ + y sin θ = ρ。エッジの点ごとに、全部の θ について ρ の箱に 1 票
  out = out || new Int32Array(NTH * NRHO); out.fill(0); let n = 0;
  for (let y = Math.floor(IH * ROI_TOP); y < IH; y++) for (let x = 0; x < IW; x++) {
    if (e[y * IW + x] < th) continue; n++;
    for (let k = 0; k < NTH; k++) { let r = Math.round(x * COS15[k] + y * SIN15[k]) + RHO_MAX; out[k * NRHO + r]++; }
  }
  return { acc: out, n };
}
function peaks(acc, want) {            // 票の多い箱を順に取る。取ったまわり（θ ± 8 個、ρ ± 12）は消す。横向きの線（θ ≒ 90°）は使わない
  let A = Int32Array.from(acc), out = [];
  for (let q = 0; q < want; q++) {
    let best = -1, bv = 4;
    for (let k = 0; k < NTH; k++) { if (Math.abs(k - NTH / 2) < 12) continue; for (let r = 0; r < NRHO; r++) if (A[k * NRHO + r] > bv) { bv = A[k * NRHO + r]; best = k * NRHO + r; } }
    if (best < 0) break;
    let k0 = Math.floor(best / NRHO), r0 = best % NRHO; out.push({ th: Math.PI * k0 / NTH, rho: r0 - RHO_MAX, votes: bv, k: k0 });
    for (let k = k0 - 8; k <= k0 + 8; k++) for (let r = r0 - 12; r <= r0 + 12; r++) { let kk = (k + NTH) % NTH, rr = k < 0 || k >= NTH ? 2 * RHO_MAX - r : r; if (rr >= 0 && rr < NRHO) A[kk * NRHO + rr] = 0; }
  }
  return out;
}
function xAtY(L, y) { let c = Math.cos(L.th), s = Math.sin(L.th); return Math.abs(c) < 1e-6 ? NaN : (L.rho - y * s) / c; }
function laneOf(ls) {                  // 2 本の線 → まん中のずれ（画像の下での、まん中からの画素）と向き
  if (ls.length < 2) return null;
  let yb = IH - 1, yt = IH * 0.55, xb = (xAtY(ls[0], yb) + xAtY(ls[1], yb)) / 2, xt = (xAtY(ls[0], yt) + xAtY(ls[1], yt)) / 2;
  if (!isFinite(xb) || !isFinite(xt)) return null;
  return { off: (xb - IW / 2) / (IW / 2), head: Math.atan2(xt - xb, yb - yt), xb, xt, yb, yt };
}
function camGray() {                   // カメラ → 160 × 120 の明るさ（0〜1）。まだ映らなければ null
  if (!cap || !(cap.width > 0) || !(cap.height > 0)) return null;
  cap.loadPixels(); let n = cap.pixels ? cap.pixels.length / 4 : 0; if (n < IW * IH) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap.width) / cap.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(IW * IH);
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / IH)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / IW))) * 4; g[y * IW + x] = (0.3 * cap.pixels[q] + 0.59 * cap.pixels[q + 1] + 0.11 * cap.pixels[q + 2]) / 255; }
  return g;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(IW, IH); cap.hide(); useCam = true; } catch (e) { cap = null; useCam = false; } }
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
  background(...BG);
  let src = useCam ? camGray() : null, th = TH_LIST[thSel];
  gray15 = src || synthRoad(millis() / 1000, curve15, gray15 && !src ? gray15 : null);
  edge15 = sobel(gray15, edge15); let h = hough(edge15, th, acc15); acc15 = h.acc; lines15 = peaks(acc15, 2); lane15 = laneOf(lines15);
  hudTitle('カメラで線を見つける：エッジ（ソーベル）→ ハフ変換 → 2 本の線のまん中を走る', 'C ' + (src ? 'カメラ' : useCam ? 'カメラ（待っています… 合成の道路を表示中）' : '合成の道路') + '　↑↓ エッジのしきい値（いま ' + th + '）　← → 合成の道路の向き　S 画像を保存');
  // ---- 左：画像と見つけた線
  let s = Math.min((width - 500) / IW, (height - 140) / IH), ox = 20, oy = 96;
  img15.loadPixels(); for (let p = 0; p < IW * IH; p++) { let v = gray15[p] * 255; img15.pixels[4 * p] = v; img15.pixels[4 * p + 1] = v; img15.pixels[4 * p + 2] = v; img15.pixels[4 * p + 3] = 255; } img15.updatePixels();
  noSmooth(); image(img15, ox, oy, IW * s, IH * s); smooth();
  noStroke(); fill(0, 0, 0, 90); rect(ox, oy, IW * s, IH * ROI_TOP * s);
  note('ここは見ない（上 4 割）', ox + 10, oy + 22, INK, 13);
  insetDraw(ox, oy, IW * s, IH * s, () => {
    lines15.forEach((L, i) => { let y0 = IH * ROI_TOP, y1 = IH; stroke(...[LANEY, HEADC][i]); strokeWeight(4); line(ox + xAtY(L, y0) * s, oy + y0 * s, ox + xAtY(L, y1) * s, oy + y1 * s); });
    if (lane15) { stroke(...TAILR); strokeWeight(3); line(ox + lane15.xb * s, oy + lane15.yb * s, ox + lane15.xt * s, oy + lane15.yt * s); }
  });
  note(lines15.length + ' 本の線を見つけた　' + (lane15 ? '赤 = 車線のまん中（下でのずれ ' + fmtN(lane15.off * 100, 0) + '%、向き ' + fmtN(toDeg(lane15.head), 0) + '°）' : '2 本そろわない → 車はまっすぐ'), ox, oy + IH * s + 22, INK, 14);
  // ---- 右：エッジ・ハフの票・小さな車
  let rx = width - 460;
  eimg15.loadPixels(); for (let p = 0; p < IW * IH; p++) { let on = edge15[p] >= th && p >= Math.floor(IH * ROI_TOP) * IW, v = on ? 255 : edge15[p] * 200; eimg15.pixels[4 * p] = v; eimg15.pixels[4 * p + 1] = on ? 210 : v; eimg15.pixels[4 * p + 2] = on ? 60 : v; eimg15.pixels[4 * p + 3] = 255; } eimg15.updatePixels();
  note('① エッジ（黄 ' + h.n + ' 点）', rx, 112, INK, 13); image(eimg15, rx, 120, 200, 150);
  let mx = 1; for (let v of acc15) if (v > mx) mx = v;
  himg15.loadPixels(); for (let k = 0; k < NTH; k++) for (let r = 0; r < NRHO; r++) { let v = Math.sqrt(acc15[k * NRHO + r] / mx) * 255, q = 4 * (r * NTH + k); himg15.pixels[q] = v; himg15.pixels[q + 1] = v * 0.8; himg15.pixels[q + 2] = v * 0.3; himg15.pixels[q + 3] = 255; } himg15.updatePixels();
  note('② ハフの票（横 θ・縦 ρ）', rx + 220, 112, INK, 13); image(himg15, rx + 220, 120, 200, 150);
  lines15.forEach((L, i) => { noFill(); stroke(...[LANEY, HEADC][i]); strokeWeight(2); circle(rx + 220 + (L.k + 0.5) / NTH * 200, 120 + (L.rho + RHO_MAX) / NRHO * 150, 14); });
  // 小さな車：見つけた車線のまん中（ずれと向き）を道として、純追従法で追う
  let tx = lane15 ? -lane15.off * 3 : mini.y, th2 = lane15 ? -clampv(lane15.head, -0.6, 0.6) : 0;   // 画像の右 = 車の右（上から見た図では下）
  let ldm = 6, gy = tx + Math.tan(th2) * ldm - mini.y, alpha = Math.atan2(gy, ldm) - mini.th;   // 車から見て ldm 先の目標
  mini.dl = clampv(ppAngle(WBASE, alpha, Math.hypot(ldm, gy)), -DMAX, DMAX);
  mini.th = clampv(mini.th + 8 / 60 * Math.tan(mini.dl) / WBASE, -1, 1); mini.y = clampv(mini.y + 8 / 60 * Math.sin(mini.th), -4, 4);
  mini.trail.push(mini.y); if (mini.trail.length > 200) mini.trail.shift();
  let bx = rx, by = 320, bw = 420, bh = 240, vw = { cx: bx + 80, cy: by + bh / 2, sc: 22 };
  panelBox(bx, by, bw, bh); note('③ 線のまん中に沿って走る小さな車（上から見た図）', bx + 10, by + 20, INK, 13);
  insetDraw(bx, by + 26, bw, bh - 26, () => {
    stroke(...TAILR); strokeWeight(2); line(wX(vw, -3), wY(vw, tx - Math.tan(th2) * 3), wX(vw, 16), wY(vw, tx + Math.tan(th2) * 16));
    let pts = mini.trail.map((yy, i) => [-(mini.trail.length - 1 - i) * 8 / 60, yy]); wPath(vw, pts, MINT, 2);
    drawVeh(vw, { x: -1.35, y: mini.y, th: mini.th, dl: mini.dl, L: WBASE }, MINT);
  });
  note('赤 = 見つけた車線のまん中、緑 = 小さな車の通った跡', bx, by + bh + 20, DIMC, 13);
  note('紙に 2 本の太い線をかいてカメラに映し、紙を傾けてみよう', bx, by + bh + 40, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') useCam = !useCam && !!cap;
  if (key === UP_ARROW) thSel = Math.min(TH_LIST.length - 1, thSel + 1);
  if (key === DOWN_ARROW) thSel = Math.max(0, thSel - 1);
  if (key === RIGHT_ARROW) curve15 = Math.min(0.5, curve15 + 0.25);
  if (key === LEFT_ARROW) curve15 = Math.max(-0.5, curve15 - 0.25);
  if (key === 's' || key === 'S') saveCanvas('lane_detection', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ でしきい値を変えよう。低すぎると何が起きる？ 高すぎると？
// 2. ハフの票の図で、明るい点 2 つ（○）は何を表している？ 線を傾けると、点はどちらへ動く？
// 3. カメラ（C）で、ノートの罫線や机のふちを映すと、どれを「車線」とまちがえる？
// 4. NTH を 30 にすると（6° ごと）、見つける線はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let g = new Float64Array(IW * IH); for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) g[y * IW + x] = x >= 70 ? 1 : 0;
  let e = sobel(g), best = 0; for (let x = 1; x < IW - 1; x++) if (e[60 * IW + x] > e[60 * IW + best]) best = x;
  check('ソーベル：明るさが変わる所（x = 69〜70）でエッジがいちばん強い', best === 69 || best === 70);
  let L = new Float64Array(IW * IH); for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) if (Math.abs(x - (30 + 0.6 * y)) < 1.5) L[y * IW + x] = 1;
  let h = hough(sobel(L), 0.3), pk = peaks(h.acc, 1)[0], thT = Math.atan2(-0.6, 1) + Math.PI, rhoT = -30 / Math.hypot(1, 0.6);   // x − 0.6 y = 30 を x cos θ + y sin θ = ρ（0 ≦ θ < π）の形に
  check('ハフ：直線 x = 30 + 0.6 y の (θ, ρ) を 1 つの区切り（2°・数画素）の差で見つける', pk && Math.abs(pk.th - thT) <= Math.PI / NTH * 1.5 && Math.abs(pk.rho - rhoT) <= 4);
  let tot = 0; for (let v of h.acc) tot += v;
  check('票の合計 = エッジの点の数 × θ の区切りの数（どの点も θ ごとに 1 票）', tot === h.n * NTH && h.n > 0);
  let sr = synthRoad(0, 0), ln = peaks(hough(sobel(sr), TH_LIST[1]).acc, 2), lane = laneOf(ln), truth = (IW / 2 - IW / 2) / (IW / 2);
  check('合成の道路（まん中）で 2 本見つかり、まん中のずれ < 8%', ln.length === 2 && lane && Math.abs(lane.off - truth) < 0.08);
  let z = hough(sobel(new Float64Array(IW * IH).fill(0.5)), 0.2);
  check('何も映っていない画像：エッジ 0 個、線 0 本、数がこわれない', z.n === 0 && peaks(z.acc, 2).length === 0 && laneOf([]) === null);
  reportSelfTest();
}

// ==================================================
// ここから下は「自動運転の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の高速道路：アスファルトの濃い灰色、白い文字、車線の黄色、テールランプの赤）
const BG = [34, 36, 40];                 // 背景（夜のアスファルト）
const INK = [236, 236, 230];             // 文字（白）
const LANEY = [246, 198, 56], TAILR = [238, 70, 64], HEADC = [120, 196, 246], MINT = [120, 216, 150], LILAC = [184, 160, 240], ORNG = [246, 146, 60];
const DIMC = [150, 152, 160], PANEL = [48, 51, 57], LINEC = [84, 88, 98], ROADC = [62, 65, 71], EDGEC = [214, 214, 206], GROUNDC = [26, 29, 32];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMin(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; }   // 同点なら小さい番号
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function wrapAng(a) { if (!isFinite(a)) return 0; a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // 角度を −π〜π に
function toDeg(a) { return a * 180 / Math.PI; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function insetDraw(x, y, w, h, fn) {    // (x, y, w, h) の四角の中だけに描く（はみ出しを切る）
  push(); drawingContext.save(); drawingContext.beginPath(); drawingContext.rect(x, y, w, h); drawingContext.clip(); fn(); drawingContext.restore(); pop();
}
// ---- 地面の座標（メートル、y は上が +）→ 画面。vw = { cx, cy, sc }（sc = 1 m あたりの画素）
function wX(vw, x) { return vw.cx + x * vw.sc; }
function wY(vw, y) { return vw.cy - y * vw.sc; }
function wPath(vw, pts, col, sw, al) {  // ワールド座標の点列を折れ線で（2 点以上のときだけ）
  if (pts.length < 2) return;
  stroke(col[0], col[1], col[2], al === undefined ? 255 : al); strokeWeight(sw || 2); noFill();
  beginShape(); for (let p of pts) vertex(wX(vw, p[0]), wY(vw, p[1])); endShape();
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
// ---- 運動学の自転車モデル：前の 2 輪を 1 輪、後ろの 2 輪を 1 輪にまとめた車。位置 (x, y) は後ろの車軸のまん中
//   dx/dt = v cos θ、dy/dt = v sin θ、dθ/dt = v tan δ / L（δ = 前輪の角度、L = ホイールベース = 前後の車軸の距離）
const WBASE = 2.7;                      // ★ ホイールベース L（m）
const DMAX = 0.6;                       // ★ 前輪の最大の角度（rad、約 34°）
const DRATE = 1.2;                      // ★ ハンドルを切る速さの上限（rad/s）
const VEH_LEN = 4.5, VEH_WID = 1.8, VEH_REAR = 0.9;   // 車体の長さ・幅・後ろの車軸から後ろの端まで（m）
function vehNew(x, y, th, v, L) { return { x, y, th, v: v || 0, dl: 0, L: L || WBASE, tau: 0, hint: -1 }; }
function bikeDeriv(L, s, dl) { return [s[3] * Math.cos(s[2]), s[3] * Math.sin(s[2]), s[3] * Math.tan(dl) / L]; }
function vehStep(c, dcmd, acc, dt, vmin, vmax) {  // 1 歩：ハンドルの指令 dcmd に、遅れ tau と速さの上限つきで近づけ、RK4 で進める
  let tgt = clampv(dcmd, -DMAX, DMAX), want = c.tau > 0 ? c.dl + (tgt - c.dl) * Math.min(1, dt / c.tau) : tgt;
  c.dl = clampv(c.dl + clampv(want - c.dl, -DRATE * dt, DRATE * dt), -DMAX, DMAX);
  let s = [c.x, c.y, c.th, c.v], add = (p, k, h) => [p[0] + k[0] * h, p[1] + k[1] * h, p[2] + k[2] * h, p[3]];
  let k1 = bikeDeriv(c.L, s, c.dl), k2 = bikeDeriv(c.L, add(s, k1, dt / 2), c.dl), k3 = bikeDeriv(c.L, add(s, k2, dt / 2), c.dl), k4 = bikeDeriv(c.L, add(s, k3, dt), c.dl);
  c.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); c.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  c.th = wrapAng(c.th + dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
  c.v = clampv(c.v + (acc || 0) * dt, vmin === undefined ? -5 : vmin, vmax === undefined ? 40 : vmax);
  if (!isFinite(c.x) || !isFinite(c.y)) { c.x = 0; c.y = 0; c.v = 0; }
}
function frontOf(c) { return [c.x + c.L * Math.cos(c.th), c.y + c.L * Math.sin(c.th)]; }   // 前の車軸のまん中
function turnRadius(L, dl) { return Math.abs(dl) < 1e-9 ? Infinity : L / Math.tan(Math.abs(dl)); }  // 後ろの車軸が描く円の半径
function drawVeh(vw, c, col, opt) {     // 上から見た車（ロゴなどは描かない、ただの箱）。opt.ghost なら半透明
  opt = opt || {}; let s = vw.sc, al = opt.ghost ? 110 : 255;
  push(); translate(wX(vw, c.x), wY(vw, c.y)); rotate(-c.th);
  let L = c.L || WBASE, len = Math.max(VEH_LEN, L + 1.6), r0 = -VEH_REAR, w = VEH_WID;
  noStroke(); fill(16, 16, 18, al);                                     // タイヤ
  for (let [px, ang] of [[0, 0], [L, -(c.dl || 0)]]) for (let sy of [-1, 1]) { push(); translate(px * s, sy * w * 0.42 * s); rotate(ang); rect(-0.36 * s, -0.12 * s, 0.72 * s, 0.24 * s, 2); pop(); }
  fill(col[0], col[1], col[2], al); stroke(0, 0, 0, al * 0.6); strokeWeight(1);
  rect(r0 * s, -w / 2 * s, len * s, w * s, 0.35 * s);
  noStroke(); fill(20, 26, 34, al * 0.7); rect((L - 0.2) * s, -w * 0.4 * s, 0.7 * s, w * 0.8 * s, 2);   // 前の窓
  fill(...TAILR, al); rect(r0 * s, -w * 0.45 * s, 0.18 * s, 0.4 * s); rect(r0 * s, w * 0.05 * s, 0.18 * s, 0.4 * s);   // テールランプ
  fill(250, 246, 220, al); rect((r0 + len - 0.16) * s, -w * 0.45 * s, 0.16 * s, 0.36 * s); rect((r0 + len - 0.16) * s, w * 0.09 * s, 0.16 * s, 0.36 * s);
  pop();
}
// ---- 種つきの閉じたコース：まわりに置いた点をカトマル・ロム曲線（3 次の補間）でなめらかにつなぎ、0.5 m ごとの点に並べ直す
// tr = { n, ds, len, px, py, ang（向き）, kap（曲率 = 1/半径、左に曲がると +）, hw（道の半分の幅）}
function trkMake(seed, nCtrl, rx, ry, amp, hw) {
  rngPush(seed); let cp = [];
  for (let i = 0; i < nCtrl; i++) { let a = 2 * Math.PI * i / nCtrl, r = 1 + amp * (rnd() * 2 - 1); cp.push([rx * r * Math.cos(a), ry * r * Math.sin(a)]); }
  rngPop();
  return trkFromCtrl(cp, hw);
}
function trkFromCtrl(cp, hw) {
  let dense = [], m = cp.length, sub = 40;
  for (let i = 0; i < m; i++) {
    let p0 = cp[(i - 1 + m) % m], p1 = cp[i], p2 = cp[(i + 1) % m], p3 = cp[(i + 2) % m];
    for (let k = 0; k < sub; k++) {
      let t = k / sub, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  let cum = [0]; for (let i = 1; i <= dense.length; i++) { let a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  let total = cum[dense.length], n = Math.max(8, Math.round(total / 0.5)), ds = total / n, px = new Float64Array(n), py = new Float64Array(n), j = 0;
  for (let i = 0; i < n; i++) {
    let s = i * ds; while (j < dense.length - 1 && cum[j + 1] < s) j++;
    let a = dense[j], b = dense[(j + 1) % dense.length], u = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    px[i] = a[0] + (b[0] - a[0]) * u; py[i] = a[1] + (b[1] - a[1]) * u;
  }
  let ang = new Float64Array(n), kap = new Float64Array(n);
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; ang[i] = Math.atan2(py[b] - py[a], px[b] - px[a]); }
  for (let i = 0; i < n; i++) { let a = (i - 1 + n) % n, b = (i + 1) % n; kap[i] = wrapAng(ang[b] - ang[a]) / (2 * ds); }
  let tr = { n, ds, len: total, px, py, ang, kap, hw: hw || 4, mask: null };
  trkBuildMask(tr); return tr;
}
function trkIdx(tr, i) { return ((Math.round(i) % tr.n) + tr.n) % tr.n; }
function trkNear(tr, x, y, hint) {     // いちばん近い中心線の点 i、左を + とした横ずれ ey、その点の向き。hint があればその近くだけさがす
  let best = 0, bd = Infinity, n = tr.n;
  if (hint >= 0 && hint < n) { for (let k = -60; k <= 60; k++) { let i = (hint + k + n) % n, d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  if (!(hint >= 0 && hint < n) || bd > 36) { bd = Infinity; for (let i = 0; i < n; i++) { let d = (tr.px[i] - x) ** 2 + (tr.py[i] - y) ** 2; if (d < bd) { bd = d; best = i; } } }
  let a = tr.ang[best], ey = -(x - tr.px[best]) * Math.sin(a) + (y - tr.py[best]) * Math.cos(a), along = (x - tr.px[best]) * Math.cos(a) + (y - tr.py[best]) * Math.sin(a);
  return { i: best, ey, s: best * tr.ds + along, ang: a, kap: tr.kap[best] };
}
function trkAt(tr, s) {                // 道に沿った距離 s の点（間を直線で補う）→ [x, y, 向き, 曲率]
  let L = tr.len; s = ((s % L) + L) % L; let f = s / tr.ds, i = Math.floor(f) % tr.n, j = (i + 1) % tr.n, u = f - Math.floor(f);
  return [tr.px[i] + (tr.px[j] - tr.px[i]) * u, tr.py[i] + (tr.py[j] - tr.py[i]) * u, tr.ang[i] + wrapAng(tr.ang[j] - tr.ang[i]) * u, tr.kap[i] + (tr.kap[j] - tr.kap[i]) * u];
}
function trkStart(tr, s0, ey) { let p = trkAt(tr, s0); return vehNew(p[0] - Math.sin(p[2]) * (ey || 0), p[1] + Math.cos(p[2]) * (ey || 0), p[2], 0); }
// ---- 道の地図（0.5 m の升目。道の上なら 1）。距離センサの光線はこの地図の上を進めて、道の外に出たところで止める
function trkBuildMask(tr) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let res = 0.5, pad = tr.hw + 30, gx = Math.ceil((x1 - x0 + 2 * pad) / res), gy = Math.ceil((y1 - y0 + 2 * pad) / res), m = new Uint8Array(gx * gy), r = Math.ceil(tr.hw / res);
  for (let i = 0; i < tr.n; i++) {
    let cx = Math.round((tr.px[i] - x0 + pad) / res), cy = Math.round((tr.py[i] - y0 + pad) / res);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx * dx + dy * dy) * res * res <= tr.hw * tr.hw) { let X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < gx && Y < gy) m[Y * gx + X] = 1; }
  }
  tr.mask = { m, gx, gy, x0: x0 - pad, y0: y0 - pad, res };
}
function trkOnRoad(tr, x, y) { let k = tr.mask, X = Math.round((x - k.x0) / k.res), Y = Math.round((y - k.y0) / k.res); return X >= 0 && Y >= 0 && X < k.gx && Y < k.gy && k.m[Y * k.gx + X] === 1; }
function rayDist(tr, x, y, a, maxR, obs) {   // (x, y) から向き a へ、道の外か障害物（obs = [[x, y, 半径], …]）に当たるまでの距離（最大 maxR）
  let c = Math.cos(a), s = Math.sin(a);
  for (let d = 0.25; d <= maxR; d += 0.25) {
    let px = x + c * d, py = y + s * d;
    if (!trkOnRoad(tr, px, py)) return d;
    if (obs) for (let o of obs) if ((px - o[0]) ** 2 + (py - o[1]) ** 2 < o[2] * o[2]) return d;
  }
  return maxR;
}
let trkBuf = null, trkBufKey = '';
function drawTrk(tr, vw, w, h) {        // コースを描く（バッファに 1 回だけ描いて使い回す）
  let key = [tr.n, tr.len.toFixed(3), tr.hw, vw.cx, vw.cy, vw.sc, w, h].join(',');
  if (!trkBuf || trkBufKey !== key) {
    if (trkBuf) trkBuf.remove();
    trkBuf = createGraphics(w, h); trkBufKey = key; let g = trkBuf, sc = vw.sc;
    g.noFill(); g.strokeJoin(ROUND);
    let ring = (off, col, sw, dash) => {
      g.stroke(...col); g.strokeWeight(sw); g.drawingContext.setLineDash(dash || []); g.beginShape();
      for (let i = 0; i <= tr.n; i++) { let k = i % tr.n, a = tr.ang[k]; g.vertex(wX(vw, tr.px[k] - Math.sin(a) * off), wY(vw, tr.py[k] + Math.cos(a) * off)); }
      g.endShape(); g.drawingContext.setLineDash([]);
    };
    ring(0, ROADC, 2 * tr.hw * sc + 2);
    ring(tr.hw - 0.15, EDGEC, Math.max(1, 0.15 * sc)); ring(-tr.hw + 0.15, EDGEC, Math.max(1, 0.15 * sc));
    ring(0, LANEY, Math.max(1, 0.12 * sc), [3 * sc, 3 * sc]);
  }
  image(trkBuf, 0, 0);
}
function drawTrkLocal(tr, vw, i0, span) {   // コースの一部（点 i0 の前後 span 点）だけを直接描く（拡大図用）
  let seg = (off, col, sw, dash) => {
    stroke(...col); strokeWeight(sw); noFill(); drawingContext.setLineDash(dash || []); beginShape();
    for (let k = -span; k <= span; k++) { let i = trkIdx(tr, i0 + k), a = tr.ang[i]; vertex(wX(vw, tr.px[i] - Math.sin(a) * off), wY(vw, tr.py[i] + Math.cos(a) * off)); }
    endShape(); drawingContext.setLineDash([]);
  };
  seg(0, ROADC, 2 * tr.hw * vw.sc); seg(tr.hw - 0.15, EDGEC, 2); seg(-tr.hw + 0.15, EDGEC, 2); seg(0, LANEY, 2, [3 * vw.sc, 3 * vw.sc]);
}
function fitView(tr, x, y, w, h) {      // コース全体が (x, y, w, h) に入る vw
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tr.n; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); y0 = Math.min(y0, tr.py[i]); y1 = Math.max(y1, tr.py[i]); }
  let m = tr.hw + 2, sc = Math.min(w / (x1 - x0 + 2 * m), h / (y1 - y0 + 2 * m));
  return { cx: Math.round(x + w / 2 - sc * (x0 + x1) / 2), cy: Math.round(y + h / 2 + sc * (y0 + y1) / 2), sc };
}
// ---- 道に沿って走る制御：純追従法（先読みの点へ円弧で向かう）とスタンレー法（前輪の横ずれと向きのずれ）
function ppAngle(L, alpha, ld) { return Math.atan(2 * L * Math.sin(alpha) / Math.max(0.1, ld)); }   // 後ろの車軸と目標の点を通る円弧の曲率 2 sin α / ld → δ = atan(L × 曲率)
function ppSteer(c, tr, ld) {           // 純追従法：道の上で、いま近い点から ld 先の点を目標にする
  let q = trkNear(tr, c.x, c.y, c.hint); c.hint = q.i;
  let p = trkAt(tr, q.s + ld), dx = p[0] - c.x, dy = p[1] - c.y, alpha = wrapAng(Math.atan2(dy, dx) - c.th), d = Math.hypot(dx, dy);
  return { dl: clampv(ppAngle(c.L, alpha, d), -DMAX, DMAX), tx: p[0], ty: p[1], alpha, ey: q.ey, near: q };
}
function stanleyAngle(epsi, ef, v, k, ks) { return epsi - Math.atan(k * ef / (ks + Math.abs(v))); }   // ef = 前輪の横ずれ（道の左が +）、epsi = 道の向き − 車の向き
function stanleySteer(c, tr, k, ks) {
  let f = frontOf(c), q = trkNear(tr, f[0], f[1], c.hintF === undefined ? -1 : c.hintF); c.hintF = q.i;
  let epsi = wrapAng(q.ang - c.th);
  return { dl: clampv(stanleyAngle(epsi, q.ey, c.v, k, ks), -DMAX, DMAX), ef: q.ey, epsi, near: q };
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : TAILR)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
