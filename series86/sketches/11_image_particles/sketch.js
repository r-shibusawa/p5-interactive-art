// ============================================
// 11 画素が粒子になる ─ 画像の画素を間引いて、1 つずつ「色を持った粒子」にする。粒子はばねで元の場所（ホーム）につながっていて、
// 散らばっても、ばねの力 k·(ホーム − 位置) と、速さに比例するブレーキ −c·速度 で、ゆれながら元の絵にもどる。マウスの近くの粒子は押しのけられる。
// 粒子は自分で小さな画素の並び（Uint8ClampedArray）に描くので、何千個でもなめらかに動く
// マウス 押しのける / スペース 散らす / ↑↓ ばねの強さ k / ← → ブレーキ c / G 粒子の間隔 / N 次の種 / C カメラ（色が今の映像になる）/ S 保存
// ============================================

const IW = 160, IH = 100;               // ★ 元の画像の大きさ
const SCALE = 4;                         // ★ 表示の倍率（画面では 640 × 400）
const KS = [0.01, 0.02, 0.04, 0.08];     // ★ ばねの強さの候補
const CS = [0.04, 0.08, 0.15, 0.3];      // ★ ブレーキ（速さに比例）の候補
const GAPS = [2, 3, 4];                  // ★ 何画素ごとに粒子にするか
const PUSH_R = 70, PUSH_F = 2.5;         // ★ マウスで押しのける半径（画面の画素）と強さ
let kI = 1, cI = 1, gapI = 0, seed11 = 18, img11 = null, parts = null, buf11 = null, view11 = null;
const VW = IW * SCALE, VH = IH * SCALE;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  img11 = makeStill(seed11, IW, IH);
  parts = makeParticles(img11, IW, IH, GAPS[gapI]);
  view11 = new Uint8ClampedArray(VW * VH * 4);
  scatter(parts, 1);                     // はじめは散らばった状態から
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeParticles(px, W, H, gap) {   // 粒子：ホーム (hx, hy)、位置 (x, y)、速度 (vx, vy)、色。位置と速度は Float32Array にまとめる
  let n = Math.ceil(W / gap) * Math.ceil(H / gap), P = { n, gap, hx: new Float32Array(n), hy: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), col: new Uint8ClampedArray(3 * n), src: new Uint32Array(n) }, i = 0;
  for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) {
    P.hx[i] = (x + gap / 2) * SCALE; P.hy[i] = (y + gap / 2) * SCALE; P.x[i] = P.hx[i]; P.y[i] = P.hy[i]; P.src[i] = y * W + x; i++;
  }
  recolor(P, px);
  return P;
}
function recolor(P, px) { for (let i = 0; i < P.n; i++) { let q = 4 * P.src[i]; P.col[3 * i] = px[q]; P.col[3 * i + 1] = px[q + 1]; P.col[3 * i + 2] = px[q + 2]; } }   // 粒子の色 = ホームの画素の色
function stepParticles(P, k, c, mx, my) {   // 1 コマ：ばね + ブレーキ + マウス → 速度 → 位置（速度を先に更新する、安定な順番）
  for (let i = 0; i < P.n; i++) {
    let fx = k * (P.hx[i] - P.x[i]) - c * P.vx[i], fy = k * (P.hy[i] - P.y[i]) - c * P.vy[i];
    if (mx !== null) { let dx = P.x[i] - mx, dy = P.y[i] - my, d = Math.hypot(dx, dy); if (d < PUSH_R && d > 1e-6) { let f = PUSH_F * (1 - d / PUSH_R); fx += (f * dx) / d; fy += (f * dy) / d; } }
    P.vx[i] = clampv(P.vx[i] + fx, -40, 40); P.vy[i] = clampv(P.vy[i] + fy, -40, 40);
    P.x[i] += P.vx[i]; P.y[i] += P.vy[i];
  }
}
function scatter(P, s) { rngPush(s); for (let i = 0; i < P.n; i++) { let a = rnd() * 2 * Math.PI, sp = 6 + 14 * rnd(); P.vx[i] += sp * Math.cos(a); P.vy[i] += sp * Math.sin(a); } rngPop(); }
function energy(P, k) { let e = 0; for (let i = 0; i < P.n; i++) e += 0.5 * (P.vx[i] ** 2 + P.vy[i] ** 2) + 0.5 * k * ((P.x[i] - P.hx[i]) ** 2 + (P.y[i] - P.hy[i]) ** 2); return e; }
function renderParticles(P, out, w, h) {   // 粒子を四角として画素の並びに描く（あとから描いた粒子が上）
  for (let i = 0; i < out.length; i += 4) { out[i] = BG[0]; out[i + 1] = BG[1]; out[i + 2] = BG[2]; out[i + 3] = 255; }
  let sz = P.gap * SCALE - 1, half = sz >> 1;
  for (let i = 0; i < P.n; i++) {
    let x0 = Math.round(P.x[i]) - half, y0 = Math.round(P.y[i]) - half;
    for (let y = Math.max(0, y0); y < Math.min(h, y0 + sz); y++) for (let x = Math.max(0, x0); x < Math.min(w, x0 + sz); x++) { let o = 4 * (y * w + x); out[o] = P.col[3 * i]; out[o + 1] = P.col[3 * i + 1]; out[o + 2] = P.col[3 * i + 2]; }
  }
}

function draw() {
  background(...BG);
  hudTitle('画素が粒子になる：色を持った粒子が、ばねで元の場所にもどる', 'マウス 押しのける　スペース 散らす　↑↓ ばねの強さ k　← → ブレーキ c　G 粒子の間隔　N 次の種　C カメラ（色が今の映像になる）　S 保存');
  let live = camGrab(IW, IH); if (live) recolor(parts, live);
  let vx = 40, vy = 100, inside = mouseX > vx && mouseX < vx + VW && mouseY > vy && mouseY < vy + VH;
  stepParticles(parts, KS[kI], CS[cI], inside ? mouseX - vx : null, inside ? mouseY - vy : null);
  renderParticles(parts, view11, VW, VH);
  showRGBA('parts', view11, VW, VH, vx, vy, VW, VH, false); frameBox(vx, vy, VW, VH);
  if (inside) { noFill(); stroke(...RED, 160); strokeWeight(1.5); circle(mouseX, mouseY, PUSH_R * 2); }
  let e = energy(parts, KS[kI]), far = 0; for (let i = 0; i < parts.n; i++) far = Math.max(far, Math.hypot(parts.x[i] - parts.hx[i], parts.y[i] - parts.hy[i]));
  note('粒子 ' + parts.n.toLocaleString() + ' 個（' + GAPS[gapI] + ' 画素ごと）　いちばん遠い粒子はホームから ' + fmtN(far, 1) + ' 画素', vx, vy + VH + 20, DIMC, 13);
  // ---- 右
  let rx = 720;
  showRGBA('src', live || img11, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(live ? '色：今のカメラ（ホームの画素の色）' : '元：自作の静物（種 ' + seed11 + '）', rx, 268, DIMC, 13);
  note('1 コマごとに、どの粒子も：', rx, 310, INK, 15);
  note('力 = k·(ホーム − 位置) − c·速度（＋ マウスから押す力）', rx, 338, CYAN, 15);
  note('速度 += 力、位置 += 速度', rx, 364, CYAN, 15);
  note('k = ' + KS[kI] + '（ばね）　c = ' + CS[cI] + '（ブレーキ）', rx, 396, INK, 14);
  let crit = 2 * Math.sqrt(KS[kI]);
  note(CS[cI] < crit ? 'c < 2√k = ' + fmtN(crit, 2) + ' → ゆれながらもどる' : 'c ≥ 2√k = ' + fmtN(crit, 2) + ' → ゆれずにもどる', rx, 420, AMBR, 13);
  note('全体のエネルギー（動き + ばね）= ' + fmtN(e, 0), rx, 446, DIMC, 13);
  let g = { x: rx, y: 470, w: 500, h: 120 }; panelBox(g.x, g.y, g.w, g.h);
  hist11.push(e); if (hist11.length > 250) hist11.shift();
  let mxE = Math.max(1, ...hist11); stroke(...CYAN); strokeWeight(2); noFill(); beginShape(); hist11.forEach((v, i) => vertex(g.x + (i / 249) * g.w, g.y + g.h - (v / mxE) * (g.h - 8))); endShape();
  note('エネルギーの変化（最後の 250 コマ）。ブレーキで減っていく', g.x, g.y + g.h + 18, DIMC, 12);
  drawSelfTest();
}
let hist11 = [];
function keyPressed() {
  if (key === ' ') scatter(parts, frameCount);
  if (key === UP_ARROW) kI = Math.min(KS.length - 1, kI + 1);
  if (key === DOWN_ARROW) kI = Math.max(0, kI - 1);
  if (key === RIGHT_ARROW) cI = Math.min(CS.length - 1, cI + 1);
  if (key === LEFT_ARROW) cI = Math.max(0, cI - 1);
  if (key === 'g' || key === 'G') { gapI = (gapI + 1) % GAPS.length; parts = makeParticles(img11, IW, IH, GAPS[gapI]); }
  if (key === 'n' || key === 'N') { seed11++; img11 = makeStill(seed11, IW, IH); parts = makeParticles(img11, IW, IH, GAPS[gapI]); scatter(parts, seed11); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) recolor(parts, img11); }
  if (key === 's' || key === 'S') saveCanvas('image_particles', 'png');
  return false;
}

// やってみよう
// 1. スペースで散らして、k と c を変えよう。ゆれながらもどる・ゆれずにもどるの境目は c = 2√k
// 2. マウスで絵の中をなぞると、粒子が押しのけられて、通ったあとがもどっていく
// 3. renderParticles で、粒子を四角ではなく、速さに応じて大きさを変えると？
// 4. ホームを「明るさの順に並べかえた場所」にすると、粒子はどこへ集まる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 30, H = 20, a = makeStill(19, W, H), P = makeParticles(a, W, H, 3);
  check('粒子の数 = ⌈30/3⌉ × ⌈20/3⌉ = ' + P.n, P.n === 10 * 7);
  let okCol = true; for (let i = 0; i < P.n; i++) { let q = 4 * P.src[i]; if (P.col[3 * i] !== a[q] || P.col[3 * i + 2] !== a[q + 2] || P.hx[i] !== ((P.src[i] % W) + 1.5) * SCALE) okCol = false; }
  check('粒子の色 = ホームの画素の色、ホーム = その画素の場所', okCol);
  scatter(P, 3); let e0 = energy(P, 0.04);
  for (let t = 0; t < 100; t++) stepParticles(P, 0.04, 0.08, null, null);
  let e1 = energy(P, 0.04);
  for (let t = 0; t < 700; t++) stepParticles(P, 0.04, 0.08, null, null);
  let far = 0; for (let i = 0; i < P.n; i++) far = Math.max(far, Math.hypot(P.x[i] - P.hx[i], P.y[i] - P.hy[i]));
  check('散らしたあと、ブレーキでエネルギーが減る（100 コマで ' + fmtN(e0, 0) + ' → ' + fmtN(e1, 0) + '）', e0 > 0 && e1 < 0.2 * e0);
  check('800 コマたつと、どの粒子もホームから 0.5 画素以内にもどる（いちばん遠い ' + fmtN(far, 3) + '）', far < 0.5);
  let w = W * SCALE, h = H * SCALE, out = new Uint8ClampedArray(w * h * 4), Q = makeParticles(a, W, H, 3); renderParticles(Q, out, w, h);
  let okR = true; for (let i = 0; i < Q.n; i++) { let o = 4 * (Math.round(Q.hy[i]) * w + Math.round(Q.hx[i])); if (o < out.length && (out[o] !== Q.col[3 * i] || out[o + 1] !== Q.col[3 * i + 1])) okR = false; }
  check('止まっているとき、描いた絵のホームの所の色 = 粒子の色（元の画像の色）', okR);
  let R = makeParticles(a, W, H, 3); scatter(R, 9); let ok = true;
  for (let t = 0; t < 1000; t++) stepParticles(R, 0.08, 0.04, t % 2 ? 60 : null, 40);
  for (let i = 0; i < R.n; i++) if (!isFinite(R.x[i]) || !isFinite(R.vx[i])) ok = false;
  check('いちばん強いばね・弱いブレーキ・マウスで 1000 コマ動かしても、値はこわれない（NaN なし）', ok);
  reportSelfTest();
}

// ==================================================
// ここから下は「画像の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（暗室：暗い茶色がかった灰色の地、明るい文字。セーフライトの赤と、シアン）
const BG = [26, 23, 22];                 // 背景（暗室）
const INK = [240, 234, 226];             // 文字
const RED = [236, 92, 72], CYAN = [100, 208, 228], AMBR = [240, 188, 100], GRN = [130, 212, 150], CORAL = [255, 122, 104];
const DIMC = [160, 150, 140], PANEL = [40, 36, 34], LINEC = [78, 70, 66];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let shownImgs = {};
function showRGBA(slot, px, W, H, x, y, dw, dh, crisp) {   // RGBA の数の並び（W × H）を画面の四角 (x, y, dw, dh) に描く
  let im = shownImgs[slot];
  if (!im || im.width !== W || im.height !== H) { im = createImage(W, H); shownImgs[slot] = im; }
  im.loadPixels(); im.pixels.set(px); im.updatePixels();
  if (crisp) noSmooth();
  image(im, x, y, dw, dh);
  if (crisp) smooth();
}
function frameBox(x, y, w, h, col) { noFill(); stroke(...(col || LINEC)); strokeWeight(1); rect(x - 0.5, y - 0.5, w + 1, h + 1); }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をくり返せる）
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
// ---- 自作の「静物」テスト画像（種つき）。壁と机、しまの布、玉・花びん・箱、やわらかい影。ファイルは読み込まない
// makeStill(種, 幅, 高さ, t) → RGBA の数の並び（Uint8ClampedArray、長さ 幅 × 高さ × 4）。t を渡すと、玉が 1 つ左右に動く
function hsl2rgb(h, s, l) {             // 色相・彩度・明度（0〜1）→ [r, g, b]（0〜1）
  h = ((h % 1) + 1) % 1;
  let k = (n) => (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
  let f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}
function stillScene(seed) {             // 種 → 場面の決まり（物の種類・位置・大きさ・色）
  rngPush(Math.imul(seed | 0, 7919) + 17);
  let wh = rnd(), th = (wh + 0.3 + 0.4 * rnd()) % 1;
  let sc = { hz: 0.5 + 0.1 * rnd(), wallTop: hsl2rgb(wh, 0.22, 0.22), wallBot: hsl2rgb(wh, 0.25, 0.5), lx: 0.15 + 0.35 * rnd(),
    tFar: hsl2rgb(th, 0.35, 0.56), tNear: hsl2rgb(th, 0.4, 0.34), stripe: hsl2rgb(th + 0.5, 0.45, 0.72), freq: 2.5 + 2 * rnd(), objs: [] };
  let n = 4 + rndInt(2), kinds = [0, 1, 2, 0, 1];
  for (let i = 0; i < n; i++) {
    let fy = sc.hz + 0.07 + (0.86 - sc.hz) * rnd(), near = (fy - sc.hz) / (1 - sc.hz);
    sc.objs.push({ kind: kinds[i], fx: 0.1 + (0.8 * (i + 0.15 + 0.7 * rnd())) / n, fy, r: (0.08 + 0.06 * rnd()) * (0.75 + 0.6 * near), col: hsl2rgb(rnd(), 0.5 + 0.35 * rnd(), 0.42 + 0.18 * rnd()) });
  }
  sc.objs.sort((a, b) => a.fy - b.fy);  // 奥から手前へ描く
  rngPop();
  return sc;
}
function makeStill(seed, W, H, t) {
  let sc = stillScene(seed), out = new Uint8ClampedArray(W * H * 4), A = W / H;
  let Lx = -0.5, Ly = -0.6, Lz = 0.62, Ln = Math.hypot(Lx, Ly, Lz); Lx /= Ln; Ly /= Ln; Lz /= Ln;   // 光は左上の手前から
  let Hx = Lx, Hy = Ly, Hz = Lz + 1, Hn = Math.hypot(Hx, Hy, Hz); Hx /= Hn; Hy /= Hn; Hz /= Hn;
  let obs = sc.objs.map((o) => ({ kind: o.kind, bx: o.fx * A, by: o.fy, r: o.r, col: o.col }));
  if (t !== undefined) { let b = obs.find((o) => o.kind === 0); if (b) b.bx += 0.28 * A * Math.sin(t); }
  let cov = (d) => clampv(d * H + 0.5, 0, 1);   // ふちからの距離 → その画素をおおう割合（ふちをなめらかに）
  let WT = sc.wallTop, WB = sc.wallBot, TF = sc.tFar, TN = sc.tNear, SC = sc.stripe;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let X = (x + 0.5) / H, Y = (y + 0.5) / H, cr, cg, cb;
    if (Y < sc.hz) {                     // 壁：上が暗く、光の当たるところが明るい
      let k = Y / sc.hz, glow = 1 + 0.35 * Math.exp(-((X - sc.lx * A) ** 2 + (Y - 0.15) ** 2) / 0.09);
      cr = (WT[0] + (WB[0] - WT[0]) * k) * glow; cg = (WT[1] + (WB[1] - WT[1]) * k) * glow; cb = (WT[2] + (WB[2] - WT[2]) * k) * glow;
    } else {                             // 机としまの布（遠くほどしまが細い）と、物の影
      let k = (Y - sc.hz) / (1 - sc.hz), u = (X - A / 2) / (0.3 + 0.9 * k), st = clampv(0.5 + 2 * Math.sin(u * 2 * Math.PI * sc.freq), 0, 1) * 0.4;
      cr = TF[0] + (TN[0] - TF[0]) * k; cg = TF[1] + (TN[1] - TF[1]) * k; cb = TF[2] + (TN[2] - TF[2]) * k;
      cr += (SC[0] - cr) * st; cg += (SC[1] - cg) * st; cb += (SC[2] - cb) * st;
      let sh = Y - sc.hz < 0.008 ? 0.78 : 1;
      for (let o of obs) { let dx = (X - o.bx - 0.6 * o.r) / (1.8 * o.r), dy = (Y - o.by) / (0.42 * o.r), d2 = dx * dx + dy * dy; if (d2 < 1) { let q = 1 - Math.sqrt(d2); sh *= 1 - 0.55 * q * q * (3 - 2 * q); } }
      cr *= sh; cg *= sh; cb *= sh;
    }
    for (let o of obs) {                 // 物を奥から順に重ねる
      if (Math.abs(X - o.bx) > 2.2 * o.r || Y > o.by + 0.02 || Y < o.by - 3 * o.r) continue;
      let a = 0, m = 0, sp = 0, cl = o.col;
      if (o.kind === 0) {                // 玉：ランベルトの陰とハイライト
        let cx = o.bx, cy = o.by - o.r, d = Math.hypot(X - cx, Y - cy); a = cov(o.r - d);
        if (a > 0) { let nx = (X - cx) / o.r, ny = (Y - cy) / o.r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); m = 0.2 + 0.8 * Math.max(0, nx * Lx + ny * Ly + nz * Lz); sp = 0.7 * Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 40); }
      } else if (o.kind === 1) {         // 花びん：だ円の胴と細い首
        let cx = o.bx, cy = o.by - 1.15 * o.r, rx = 0.8 * o.r, ry = 1.15 * o.r, e = Math.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2);
        let aBody = cov((1 - e) * rx), nw = 0.3 * o.r, top = o.by - 2.75 * o.r, aNeck = Y < cy ? cov(Math.min(nw - Math.abs(X - cx), Y - top)) : 0;
        a = Math.max(aBody, aNeck);
        if (a > 0) { let hw = aNeck > aBody ? nw : rx * Math.sqrt(Math.max(1e-4, 1 - ((Y - cy) / ry) ** 2)); let nx = clampv((X - cx) / hw, -1, 1), nz = Math.sqrt(1 - nx * nx); m = 0.2 + 0.8 * Math.max(0, nx * Lx + nz * Lz * 0.9 - 0.1 * Ly); sp = 0.5 * Math.pow(Math.max(0, nx * Hx + nz * Hz), 30); }
      } else {                           // 箱：正面・上・右の面で明るさを変える
        let w = 1.6 * o.r, h = 1.2 * o.r, ddx = 0.45 * o.r, ddy = 0.3 * o.r, x0 = o.bx - w / 2, x1 = o.bx + w / 2, y0 = o.by - h, y1 = o.by;
        let aF = cov(Math.min(X - x0, x1 - X, Y - y0, y1 - Y));
        let s1 = (y0 - Y) / ddy, aT = s1 >= 0 && s1 <= 1 ? cov(Math.min(X - (x0 + s1 * ddx), x1 + s1 * ddx - X, y0 - Y, Y - (y0 - ddy))) : 0;
        let s2 = (X - x1) / ddx, aS = s2 >= 0 && s2 <= 1 ? cov(Math.min(Y - (y0 - s2 * ddy), y1 - s2 * ddy - Y, X - x1, x1 + ddx - X)) : 0;
        if (aF > 0) { a = aF; m = 0.78; } else if (aT > 0) { a = aT; m = 1.12; sp = 0.05; } else if (aS > 0) { a = aS; m = 0.45; }
      }
      if (a > 0) { cr += (cl[0] * m + sp - cr) * a; cg += (cl[1] * m + sp - cg) * a; cb += (cl[2] * m + sp - cb) * a; }
    }
    let vig = 1 - 0.28 * ((X / A - 0.5) ** 2 + (Y - 0.5) ** 2), q = 4 * (y * W + x);
    out[q] = Math.round(clampv(cr * vig, 0, 1) * 255); out[q + 1] = Math.round(clampv(cg * vig, 0, 1) * 255); out[q + 2] = Math.round(clampv(cb * vig, 0, 1) * 255); out[q + 3] = 255;
  }
  return out;
}
function hashBytes(a) {                 // 数の並びの指紋（FNV-1a、32 ビットの整数）。同じ並びなら同じ数
  let h = 2166136261;
  for (let i = 0; i < a.length; i++) { h ^= a[i] & 255; h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function lumOf(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }   // 明るさ 0〜1
function lumArray(px, W, H) { let L = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L[i] = lumOf(px[4 * i], px[4 * i + 1], px[4 * i + 2]); return L; }
function hueOf(r, g, b) {               // 色相 0〜1（灰色は 0）
  let mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d === 0) return 0;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h / 6) % 1 + 1) % 1;
}
// ---- カメラ（C で 自作の画像 ⇔ カメラ）。許可がない・カメラがないときは、自作の画像のまま
let camEl = null, camOn = false, camCanvas = null;
function camToggle() {
  camOn = !camOn;
  if (camOn && !camEl) { try { camEl = createCapture(VIDEO, { flipped: true }); camEl.size(320, 240); camEl.hide(); } catch (e) { camEl = null; } }
  if (!camOn && camEl) { camHalt(camEl.elt); camEl = null; }   // オフにしたら、本当にカメラを止める（ランプも消える）
}
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camReady() { if (!camOn || !camEl || !camEl.elt) return false; let v = camEl.elt; return v.readyState >= 2 && v.videoWidth > 0; }
function camGrab(W, H) {               // カメラ → W × H の RGBA（鏡のように左右反転、まん中を切り抜き）。使えないときは null
  if (!camReady()) return null;
  if (!camCanvas || camCanvas.width !== W || camCanvas.height !== H) { camCanvas = document.createElement('canvas'); camCanvas.width = W; camCanvas.height = H; }
  let v = camEl.elt, ctx = camCanvas.getContext('2d', { willReadFrequently: true });
  let vw = v.videoWidth, vh = v.videoHeight, sw = vw, sh = (vw * H) / W; if (sh > vh) { sh = vh; sw = (vh * W) / H; }
  ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H); ctx.restore();
  return ctx.getImageData(0, 0, W, H).data;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
