// ============================================
// 14 画像を聞く 🔊 ─ 画像を左から右へ 1 列ずつ読み、列を縦に NB 本の帯に分ける。上の帯ほど高い音、下の帯ほど低い音の正弦波を割り当て、
// 帯の明るさをその音の大きさにして、全部を同時に鳴らす（加算合成）。明るい点は「その高さの音」、横線は「続く音」、ななめの線は「上がる・下がる音」に聞こえる。
// 音量の合計はいつも 1 以下に抑え、全体の音量 MASTER も小さめ。最初に 1 回クリックすると音が出る
// クリック 音を出す・読む位置 / スペース 再生 ⇔ 停止 / ← → 読む速さ / ↑↓ 帯の数 / I 明暗を反転 / N 次の種 / C カメラ / S 保存
// ============================================

const IW = 160, IH = 100;               // ★ 画像の大きさ（画面には 4 倍）
const FLO = 110, FHI = 1760;             // ★ いちばん低い音・高い音（Hz）。4 オクターブ
const NBS = [8, 12, 16, 24, 32];         // ★ 帯の数の候補
const SPEEDS = [10, 20, 40, 80];         // ★ 1 秒に読む列の数の候補
let nbI = 2, spI = 1, playing = true, inv14 = false, seed14 = 24, img14 = null, pos14 = 0, amps14 = [], started = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  img14 = makeStill(seed14, IW, IH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function bandFreqs(nb) { let f = []; for (let b = 0; b < nb; b++) f.push(FLO * Math.pow(FHI / FLO, (nb - 1 - b) / Math.max(1, nb - 1))); return f; }   // 帯 0（上）が高い。等比 = 音の高さでは等間隔
function bandAmps(px, W, H, col, nb, inv) {   // 列 col の、帯ごとの明るさの平均（0〜1）
  let a = [];
  for (let b = 0; b < nb; b++) {
    let y0 = Math.floor((b * H) / nb), y1 = Math.floor(((b + 1) * H) / nb), s = 0;
    for (let y = y0; y < y1; y++) { let q = 4 * (y * W + col); s += lumOf(px[q], px[q + 1], px[q + 2]); }
    let v = s / Math.max(1, y1 - y0); a.push(clampv(inv ? 1 - v : v, 0, 1));
  }
  return a;
}
function bandGains(amps) { return amps.map((v) => (v * v) / amps.length); }   // 2 乗して明るい所を強調、帯の数で割る → 合計はいつも 1 以下

function draw() {
  background(...BG);
  hudTitle('画像を聞く 🔊：列を左から読み、上の帯ほど高い音・明るいほど大きい音で鳴らす', 'クリック 音を出す・読む位置　スペース 再生 ⇔ 停止　← → 読む速さ　↑↓ 帯の数　I 明暗を反転　N 次の種　C カメラ　S 保存');
  let live = camGrab(IW, IH); if (live) img14 = live;
  if (playing) pos14 = (pos14 + SPEEDS[spI] / 60) % IW;
  let nb = NBS[nbI], col = Math.floor(pos14), fr = bandFreqs(nb);
  amps14 = bandAmps(img14, IW, IH, col, nb, inv14);
  let gains = bandGains(amps14);
  setBank(fr, playing ? gains : gains.map(() => 0));
  let vx = 40, vy = 100, sc = 4;
  showRGBA('img', img14, IW, IH, vx, vy, IW * sc, IH * sc, false); frameBox(vx, vy, IW * sc, IH * sc);
  stroke(...RED); strokeWeight(3); line(vx + (col + 0.5) * sc, vy, vx + (col + 0.5) * sc, vy + IH * sc);
  for (let b = 1; b < nb; b++) { stroke(255, 255, 255, 40); strokeWeight(1); let y = vy + Math.floor((b * IH) / nb) * sc; line(vx, y, vx + IW * sc, y); }
  // ---- 右：帯ごとの音の大きさ（画像の帯と同じ高さに並べる）
  let bx = vx + IW * sc + 20, bw = 300;
  for (let b = 0; b < nb; b++) {
    let y0 = vy + Math.floor((b * IH) / nb) * sc, h = Math.floor(((b + 1) * IH) / nb) * sc - Math.floor((b * IH) / nb) * sc;
    noStroke(); fill(...PANEL); rect(bx, y0 + 1, bw, h - 2);
    fill(...CYAN); rect(bx, y0 + 1, bw * amps14[b], h - 2);
    if (h >= 12) note(Math.round(fr[b]) + ' Hz', bx + bw + 8, y0 + h / 2 + 5, DIMC, 12);
  }
  note('帯の明るさ = 音の大きさ', bx, vy - 8, DIMC, 12);
  let y0 = vy + IH * sc + 30, sum = gains.reduce((s, v) => s + v, 0);
  note('読む列 ' + col + ' / ' + IW + '　速さ ' + SPEEDS[spI] + ' 列/秒（1 枚 ' + fmtN(IW / SPEEDS[spI], 1) + ' 秒）　帯 ' + nb + ' 本　' + (playing ? '再生中' : '停止中') + (inv14 ? '　反転（暗いほど大きい）' : ''), vx, y0, INK, 15);
  note('音の大きさ = 明るさ² ÷ 帯の数 → 合計 ' + fmtN(sum, 3) + '（いつも 1 以下）× 全体の音量 ' + MASTER, vx, y0 + 26, CYAN, 14);
  note('周波数は ' + FLO + '〜' + FHI + ' Hz を等比に分ける（となりの帯の比 = ' + fmtN(Math.pow(FHI / FLO, 1 / (nb - 1)), 3) + '）→ 耳には等間隔の音の高さ', vx, y0 + 50, DIMC, 13);
  note(started ? (audioCtx && audioCtx.state === 'running' ? '🔊 音が出ています（音量は小さめ）' : '音を準備中…') : '画面を 1 回クリックすると音が出ます', vx, y0 + 76, started ? GRN : AMBR, 14);
  drawSelfTest();
}
function mousePressed() {
  startAudio(); started = true;
  if (mouseX > 40 && mouseX < 40 + IW * 4 && mouseY > 100 && mouseY < 100 + IH * 4) pos14 = clampv((mouseX - 40) / 4, 0, IW - 1);
}
function keyPressed() {
  startAudio(); started = true;
  if (key === ' ') playing = !playing;
  if (key === RIGHT_ARROW) spI = Math.min(SPEEDS.length - 1, spI + 1);
  if (key === LEFT_ARROW) spI = Math.max(0, spI - 1);
  if (key === UP_ARROW) nbI = Math.min(NBS.length - 1, nbI + 1);
  if (key === DOWN_ARROW) nbI = Math.max(0, nbI - 1);
  if (key === 'i' || key === 'I') inv14 = !inv14;
  if (key === 'n' || key === 'N') { seed14++; img14 = makeStill(seed14, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) img14 = makeStill(seed14, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('image_sonification', 'png');
  return false;
}

// やってみよう
// 1. 目をつぶって聞こう。玉が通るとき、音はどう変わる？
// 2. I で反転すると、暗い影が鳴る。静かな所と鳴る所が入れかわる
// 3. 帯の数を 8 と 32 でくらべよう。どちらが「絵」に聞こえる？
// 4. C でカメラにして、手を上下に動かすと、音の高さが変わる

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let fr = bandFreqs(16);
  check('いちばん上の帯 = ' + FHI + ' Hz、いちばん下 = ' + FLO + ' Hz、下へ行くほど低い', near(fr[0], FHI, 1e-9) && near(fr[15], FLO, 1e-9) && fr.every((f, i) => i === 0 || f < fr[i - 1]));
  check('となりの帯の周波数の比はどこでも同じ（等比 → 音の高さで等間隔）', fr.every((f, i) => i === 0 || near(fr[i - 1] / f, fr[0] / fr[1], 1e-9)));
  let W = 10, H = 32, px = new Uint8ClampedArray(W * H * 4); for (let i = 3; i < px.length; i += 4) px[i] = 255;
  for (let y = 12; y < 16; y++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x); px[q] = px[q + 1] = px[q + 2] = 255; }   // 帯 3（8 本に分けたとき）だけ白
  let a = bandAmps(px, W, H, 4, 8, false);
  check('白い横線のある帯（3 番）だけが鳴り、ほかの帯は 0', near(a[3], 1, 1e-9) && a.every((v, i) => i === 3 || v === 0));
  let ai = bandAmps(px, W, H, 4, 8, true);
  check('反転すると、白い帯だけが 0 で、ほかが全部 1', ai[3] < 1e-9 && ai.every((v, i) => i === 3 || near(v, 1, 1e-9)));
  let wht = new Uint8ClampedArray(W * H * 4).fill(255), gw = bandGains(bandAmps(wht, W, H, 2, 16, false)), gb = bandGains(bandAmps(px, W, H, 0, 16, false).map(() => 0));
  check('真っ白な列で音量の合計 = 1（上限）、真っ黒なら 0（無音）', near(gw.reduce((s, v) => s + v, 0), 1, 1e-9) && gb.every((v) => v === 0));
  let st = makeStill(25, IW, IH), okAll = true;
  for (let c = 0; c < IW; c += 7) { let g = bandGains(bandAmps(st, IW, IH, c, 24, false)), s = g.reduce((p, v) => p + v, 0); if (!(s >= 0 && s <= 1) || g.some((v) => !(v >= 0 && v <= 1))) okAll = false; }
  check('静物のどの列でも、音量はどれも 0〜1 で合計も 1 以下（音が割れない）', okAll);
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
// ---- 音の道具（Web Audio）。全体の音量 MASTER は小さめ（0.1 以下）。たくさんの正弦波を足し合わせる（加算合成）
const MASTER = 0.06;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, oscBank = [];
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    masterOut = audioCtx.createGain(); masterOut.gain.value = Math.min(0.1, MASTER); masterOut.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
}
function setBank(freqs, gains) {        // 正弦波の束：周波数 freqs[i] の音量を gains[i]（0〜1、合計 1 以下）へなめらかに近づける
  if (!audioCtx || audioCtx.state !== 'running') return;
  let now = audioCtx.currentTime;
  while (oscBank.length > freqs.length) { let o = oscBank.pop(); o.g.gain.setTargetAtTime(0, now, 0.03); o.o.stop(now + 0.3); }
  while (oscBank.length < freqs.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut); o.start(); oscBank.push({ o, g }); }
  for (let i = 0; i < freqs.length; i++) { oscBank[i].o.frequency.setTargetAtTime(clampv(freqs[i], 40, 6000), now, 0.02); oscBank[i].g.gain.setTargetAtTime(clampv(gains[i], 0, 1), now, 0.03); }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GRN : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
