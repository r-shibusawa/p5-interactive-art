// ============================================
// 02 わざと壊す（グリッチ）─ 画像を簡単な圧縮データにしてから、その中の数を少しだけ壊して元にもどすと、独特のずれや色化けが起きる。
// ① ランレングス：同じ色が続く数（長さ）と色を並べる。長さの数が壊れると、そこから後ろの画素が全部ずれる（下の行まで流れこむ）。
// ② 差分：行の最初の値と「となりとの差」を並べる。差が 1 つ壊れると、そこから行の終わりまで色が変わる。③ チャンネルずらし ④ ブロックずらし
// （画像の大事でない所を削って縮めるシーム・カービングはシリーズ 12 の 14 へ）
// 1〜4 それぞれ入 ⇔ 切 / ↑↓ 壊す数の量 / スペース 壊す場所を引き直す / A 自動で引き直す / N 次の種 / C カメラ / S 保存
// ============================================

const IW = 320, IH = 200;               // ★ 画像の大きさ
const AMOUNTS = [0, 1, 2, 4, 8, 16, 32];// ★ 壊す数の量の候補
const QBITS = 3;                         // ★ ランレングスの前に色を粗くする（下の 3 ビットを捨てる → 同じ色が続きやすい）
let fx2 = [true, true, false, false], amtI = 4, seed2 = 2, hit2 = 1, auto2 = false, orig2 = null, out2 = null, info2 = {}, dirty2 = true, head2 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  orig2 = makeStill(seed2, IW, IH);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function quantize(px) { let q = new Uint8ClampedArray(px), m = 255 ^ ((1 << QBITS) - 1); for (let i = 0; i < q.length; i += 4) { q[i] &= m; q[i + 1] &= m; q[i + 2] &= m; } return q; }
function rleEncode(px, W, H) {          // 行ごとに [長さ, R, G, B] を並べる（長さは 1〜255）
  let bytes = [];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      let q = 4 * (y * W + x), n = 1;
      while (x + n < W && n < 255 && px[q + 4 * n] === px[q] && px[q + 4 * n + 1] === px[q + 1] && px[q + 4 * n + 2] === px[q + 2]) n++;
      bytes.push(n, px[q], px[q + 1], px[q + 2]); x += n;
    }
  }
  return Uint8Array.from(bytes);
}
function rleDecode(bytes, W, H) {       // 並びを先頭から読んで、画素を順にうめる。足りなければ最後の色でうめ、あふれたら捨てる（いつも W × H 画素）
  let out = new Uint8ClampedArray(W * H * 4), p = 0, last = [0, 0, 0];
  for (let i = 0; i + 3 < bytes.length && p < W * H; i += 4) {
    last = [bytes[i + 1], bytes[i + 2], bytes[i + 3]];
    for (let k = 0; k < bytes[i] && p < W * H; k++, p++) { out[4 * p] = last[0]; out[4 * p + 1] = last[1]; out[4 * p + 2] = last[2]; out[4 * p + 3] = 255; }
  }
  for (; p < W * H; p++) { out[4 * p] = last[0]; out[4 * p + 1] = last[1]; out[4 * p + 2] = last[2]; out[4 * p + 3] = 255; }
  return out;
}
function deltaEncode(px, W, H) {        // 行・チャンネルごとに、最初の値と「左どなりとの差」（256 で割った余り）
  let d = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let c = 0; c < 3; c++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x) + c; d[3 * (y * W + x) + c] = x === 0 ? px[q] : (px[q] - px[q - 4] + 256) & 255; }
  return d;
}
function deltaDecode(d, W, H) {         // 差を左から足していく → 1 つ壊れると、そこから行の終わりまでずれる
  let out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let c = 0; c < 3; c++) { let v = 0; for (let x = 0; x < W; x++) { let i = 3 * (y * W + x) + c; v = x === 0 ? d[i] : (v + d[i]) & 255; out[4 * (y * W + x) + c] = v; } }
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  return out;
}
function corrupt(bytes, n, rec) {       // 並びの中の n か所を、乱数の値に書きかえる（同じ種なら同じ場所）。rec = 4 なら半分は「長さ」の数をねらう
  let b = Uint8Array.from(bytes);
  for (let k = 0; k < n; k++) { let i = rndInt(b.length); if (rec && rnd() < 0.5) i -= i % rec; b[i] = rndInt(256); }
  return b;
}
function channelShift(px, W, H, dx) {   // R を右へ dx、B を左へ dx ずらす（はしはくり返す）
  let out = new Uint8ClampedArray(px);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 4 * (y * W + x); out[q] = px[4 * (y * W + clampv(x - dx, 0, W - 1))]; out[q + 2] = px[4 * (y * W + clampv(x + dx, 0, W - 1)) + 2]; }
  return out;
}
function blockShift(px, W, H, n) {      // n 個の横長の帯を、左右にずらす
  let out = new Uint8ClampedArray(px);
  for (let k = 0; k < n; k++) {
    let y0 = rndInt(H), h = 2 + rndInt(Math.max(1, H / 12)), x0 = rndInt(W), w = 20 + rndInt(W / 2), sh = rndInt(81) - 40;
    for (let y = y0; y < Math.min(H, y0 + h); y++) for (let x = x0; x < Math.min(W, x0 + w); x++) { let s = 4 * (y * W + clampv(x - sh, 0, W - 1)), q = 4 * (y * W + x); out[q] = px[s]; out[q + 1] = px[s + 1]; out[q + 2] = px[s + 2]; }
  }
  return out;
}
function glitchAll(px, W, H, fx, n, s) {   // 種 s で決まる壊し方を、①〜④ の順にかける
  rngPush(s); let cur = px, inf = { raw: W * H * 3 };
  if (fx[0]) { let e = rleEncode(quantize(cur), W, H); inf.rle = e.length; cur = rleDecode(corrupt(e, n, 4), W, H); }
  if (fx[1]) { cur = deltaDecode(corrupt(deltaEncode(cur, W, H), Math.ceil(n / 2)), W, H); }
  if (fx[2]) cur = channelShift(cur, W, H, 2 + n);
  if (fx[3]) cur = blockShift(cur, W, H, n);
  rngPop(); return [cur, inf];
}

function draw() {
  background(...BG);
  hudTitle('わざと壊す：圧縮したデータの数を少し壊して、元にもどす', '1 ランレングス　2 差分　3 チャンネルずらし　4 ブロックずらし（入 ⇔ 切）　↑↓ 壊す量　スペース 引き直す　A 自動　N 次の種　C カメラ　S 保存');
  let live = camGrab(IW, IH);
  if (live) { orig2 = new Uint8ClampedArray(live); dirty2 = true; }
  if (auto2 && frameCount % 24 === 0) { hit2++; dirty2 = true; }
  if (dirty2) {
    [out2, info2] = glitchAll(orig2, IW, IH, fx2, AMOUNTS[amtI], hit2 * 7919 + seed2); dirty2 = false;
    let e = rleEncode(quantize(orig2.subarray(0, IW * 4)), IW, 1); head2 = '';
    for (let i = 0; i < Math.min(e.length, 40); i += 4) head2 += '[' + e[i] + ', ' + e[i + 1] + ', ' + e[i + 2] + ', ' + e[i + 3] + '] ';
  }
  let vx = 40, vy = 100;
  showRGBA('main', out2, IW, IH, vx, vy, IW * 2, IH * 2, true); frameBox(vx, vy, IW * 2, IH * 2);
  note('壊したあと（壊す場所の種 ' + hit2 + '）', vx, vy + IH * 2 + 20, DIMC, 13);
  let rx = 720;
  showRGBA('orig', orig2, IW, IH, rx, 100, 240, 150, false); frameBox(rx, 100, 240, 150);
  note(live ? '元：カメラ' : '元：自作の静物（種 ' + seed2 + '）', rx, 268, DIMC, 13);
  let names = ['① ランレングス（長さと色の組）', '② 差分（となりとの差）', '③ チャンネルずらし（R と B）', '④ ブロックずらし（横の帯）'];
  names.forEach((s, i) => note((fx2[i] ? '■ ' : '□ ') + (i + 1) + '  ' + s, rx, 310 + i * 26, fx2[i] ? INK : DIMC, 15));
  note('壊す量 = ' + AMOUNTS[amtI] + '（① はその数のバイト、② は半分、③ は ' + (2 + AMOUNTS[amtI]) + ' 画素、④ はその数の帯）', rx, 430, CYAN, 13);
  if (info2.rle) note('ランレングス：' + info2.rle + ' バイト（そのままなら ' + info2.raw + ' バイト → ' + fmtN((100 * info2.rle) / info2.raw, 1) + '%）', rx, 456, DIMC, 13);
  // ---- ランレングスの並びの最初の部分
  panelBox(rx, 480, 520, 170);
  note('ランレングスの並び（1 行目の最初）：[長さ, R, G, B] …', rx + 12, 504, INK, 13);
  textWrap(WORD); noStroke(); fill(...CYAN); textSize(13); textLeading(18); textAlign(LEFT, TOP); text(head2, rx + 12, 516, 496, 80);
  note('長さの数が 1 つ大きくなると、そこから後ろの画素が全部右へずれ、', rx + 12, 610, DIMC, 13);
  note('行の終わりからあふれた画素は、次の行の頭に流れこむ', rx + 12, 630, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === '1' || key === '2' || key === '3' || key === '4') fx2[Number(key) - 1] = !fx2[Number(key) - 1];
  if (key === UP_ARROW) amtI = Math.min(AMOUNTS.length - 1, amtI + 1);
  if (key === DOWN_ARROW) amtI = Math.max(0, amtI - 1);
  if (key === ' ') hit2++;
  if (key === 'a' || key === 'A') auto2 = !auto2;
  if (key === 'n' || key === 'N') { seed2++; orig2 = makeStill(seed2, IW, IH); }
  if (key === 'c' || key === 'C') { camToggle(); if (!camOn) orig2 = makeStill(seed2, IW, IH); }
  if (key === 's' || key === 'S') saveCanvas('glitch', 'png');
  dirty2 = true;
  return false;
}

// やってみよう
// 1. ① だけにして、壊す量を 1 にする。スペースで何度も引き直すと、ずれ方はどう変わる？
// 2. ② だけにすると、色が変わるのは「壊れた所から右」だけ。なぜ？
// 3. QBITS を 0 にすると、ランレングスの並びはどれくらい長くなる？（同じ色が続かない）
// 4. corrupt を「長さの数だけ壊す」ように書きかえると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 80, H = 50, a = makeStill(5, W, H), qa = quantize(a), e = rleEncode(qa, W, H);
  check('ランレングス：符号化 → 復元で元にもどる（壊す前は指紋が一致）', hashBytes(rleDecode(e, W, H)) === hashBytes(qa));
  check('ランレングスは画像を縮める（' + e.length + ' バイト < そのままの ' + W * H * 3 + ' バイト）', e.length < W * H * 3);
  check('差分：符号化 → 復元で元にもどる（指紋が一致）', hashBytes(deltaDecode(deltaEncode(a, W, H), W, H)) === hashBytes(a));
  rngPush(99); let bad = rleDecode(corrupt(e, 200, 4), W, H), bad2 = deltaDecode(corrupt(deltaEncode(a, W, H), 50), W, H); rngPop();
  check('どれだけ壊しても、復元した画像はいつも W × H 画素（長さ 0 やあふれも安全）', bad.length === W * H * 4 && bad2.length === W * H * 4 && [...Array(W * H).keys()].every((i) => bad[4 * i + 3] === 255));
  let [o0] = glitchAll(a, W, H, [false, true, false, false], 0, 5);
  let [o4] = glitchAll(a, W, H, [false, false, false, true], 0, 5);
  check('壊す量 0 なら、② 差分 と ④ ブロックずらし は元のまま', hashBytes(o0) === hashBytes(a) && hashBytes(o4) === hashBytes(a));
  let [g1] = glitchAll(a, W, H, [true, true, false, false], 4, 5), [g2] = glitchAll(a, W, H, [true, true, false, false], 4, 5), [g3] = glitchAll(a, W, H, [true, true, false, false], 4, 6);
  check('壊すと画像が変わり、同じ種なら同じ壊れ方、ちがう種ならちがう壊れ方', hashBytes(g1) !== hashBytes(qa) && hashBytes(g1) === hashBytes(g2) && hashBytes(g1) !== hashBytes(g3));
  let cs = channelShift(a, W, H, 3), okShift = true;
  for (let y = 0; y < H; y += 5) for (let x = 3; x < W - 3; x++) { let q = 4 * (y * W + x); if (cs[q] !== a[q - 12] || cs[q + 1] !== a[q + 1] || cs[q + 2] !== a[q + 14]) okShift = false; }
  check('チャンネルずらし：R は右へ 3、B は左へ 3、G はそのまま', okShift);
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
