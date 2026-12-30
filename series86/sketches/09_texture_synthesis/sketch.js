// ============================================
// 09 見本から模様を育てる（テクスチャ合成）─ 小さな見本（24 × 24）から、大きな模様（64 × 64）を 1 画素ずつ育てる。
// まだ色のない画素のまわり（窓）の、もう色のある画素の並びを、見本のあらゆる場所とくらべ、いちばん似ている場所（とほぼ同じくらい似ている場所の中から 1 つ）の
// まん中の色をコピーする（エフロスとレオンの方法を小さくしたおもちゃ版）。窓が小さいと模様がくずれ、大きいと見本の形が残る。見本をそのまま並べると継ぎ目が目立つ
// 1 静物の一部 / 2 れんが / 3 点の織物 / ← → 窓の大きさ / 静物をクリック 見本の場所 / スペース 育て直す / N 次の種 / C カメラ（1 枚取りこむ）/ S 保存
// ============================================

const SW = 24, OW = 64;                  // ★ 見本の大きさと、育てる模様の大きさ（画素）
const WINS = [3, 5, 7, 9, 11];           // ★ 窓の大きさの候補（奇数）
const EPS = 0.1;                         // ★ いちばん似ている場所の (1 + EPS) 倍まで似ていれば候補にする
const BUDGET = 12;                       // ★ 1 フレームに計算してよい時間（ミリ秒）
let kind9 = 2, winI = 2, seed9 = 14, still9 = null, crop9 = [8, 72], sample9 = null, syn9 = null, tile9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  still9 = makeStill(seed9, 160, 100);
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeSample(kind, sd) {         // 見本（SW × SW の RGBA）
  let s = new Uint8ClampedArray(SW * SW * 4);
  rngPush(sd * 31 + 7); let hueB = rnd(), jit = [];
  for (let i = 0; i < 16; i++) jit.push(rnd());
  for (let y = 0; y < SW; y++) for (let x = 0; x < SW; x++) {
    let q = 4 * (y * SW + x), c;
    if (kind === 1) { let p = 4 * ((crop9[1] + y) * 160 + crop9[0] + x); c = [still9[p] / 255, still9[p + 1] / 255, still9[p + 2] / 255]; }
    else if (kind === 2) { let row = Math.floor(y / 6), off = row % 2 ? 6 : 0, bx = Math.floor((x + off) / 12), mortar = y % 6 === 5 || (x + off) % 12 === 11; c = mortar ? [0.82, 0.8, 0.76] : hsl2rgb(hueB + 0.04 * jit[(row * 3 + bx) % 16], 0.45, 0.36 + 0.12 * jit[(row * 5 + bx + 3) % 16]); }
    else { let cx = (x % 8) - 3.5, cy = (y % 8) - 3.5, ring = Math.hypot(cx, cy), wv = (Math.floor(x / 8) + Math.floor(y / 8)) % 2; c = ring < 2.2 ? hsl2rgb(hueB + 0.5, 0.6, 0.6) : wv ? hsl2rgb(hueB, 0.3, 0.3 + 0.05 * (y % 2)) : hsl2rgb(hueB, 0.3, 0.22 + 0.05 * (x % 2)); }
    s[q] = Math.round(c[0] * 255); s[q + 1] = Math.round(c[1] * 255); s[q + 2] = Math.round(c[2] * 255); s[q + 3] = 255;
  }
  rngPop(); return s;
}
function makeSynth(smp, sw, ow, win, sd) {   // 育てる準備：まん中に見本の 3 × 3 を置き、残りの画素を内側から外側への順に並べる
  let out = new Uint8ClampedArray(ow * ow * 4), filled = new Uint8Array(ow * ow), order = [], c = ow >> 1, h = win >> 1, gw = [];
  let s0 = rngStateFor(sd), room = Math.max(1, sw - 2 * h - 4), sx = h + 2 + Math.floor(s0.r * room), sy = h + 2 + Math.floor(s0.r2 * room);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let o = (c + dy) * ow + c + dx, q = 4 * ((sy + dy) * sw + sx + dx); out.set(smp.subarray(q, q + 4), 4 * o); filled[o] = 1; }
  for (let y = 0; y < ow; y++) for (let x = 0; x < ow; x++) if (!filled[y * ow + x]) order.push([Math.max(Math.abs(x - c), Math.abs(y - c)), Math.atan2(y - c, x - c), x, y]);
  order.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let sig = win / 6.4; for (let dy = -h; dy <= h; dy++) for (let dx = -h; dx <= h; dx++) gw.push(Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig)));   // 近い画素ほど重く
  return { smp, sw, ow, win, out, filled, order, k: 0, rs: s0.state, gw, last: null };
}
function rngStateFor(sd) { rngPush(sd); let r = rnd(), r2 = rnd(), state = rngState; rngPop(); return { r, r2, state }; }
function synthOne(S) {                  // 次の 1 画素を育てる
  let [, , x, y] = S.order[S.k], h = S.win >> 1, sw = S.sw, ow = S.ow, nb = [];
  for (let dy = -h; dy <= h; dy++) for (let dx = -h; dx <= h; dx++) { let xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= ow || yy >= ow || !S.filled[yy * ow + xx]) continue; let q = 4 * (yy * ow + xx); nb.push([dx, dy, S.gw[(dy + h) * S.win + dx + h], S.out[q], S.out[q + 1], S.out[q + 2]]); }
  let cand = [], best = Infinity, wsum = nb.reduce((s, e) => s + e[2], 0) || 1;
  for (let v = h; v < sw - h; v++) for (let u = h; u < sw - h; u++) {   // 窓がはみ出さない見本の場所を全部ためす
    let d = 0; for (let e of nb) { let q = 4 * ((v + e[1]) * sw + u + e[0]); d += e[2] * ((S.smp[q] - e[3]) ** 2 + (S.smp[q + 1] - e[4]) ** 2 + (S.smp[q + 2] - e[5]) ** 2); }
    d /= wsum; cand.push([d, u, v]); if (d < best) best = d;
  }
  let ok = cand.filter((e) => e[0] <= best * (1 + EPS) + 1e-9);
  rngPush(1); rngState = S.rs; let pick = ok[rndInt(ok.length)]; S.rs = rngState; rngPop();
  let q = 4 * (pick[2] * sw + pick[1]), o = y * ow + x;
  S.out[4 * o] = S.smp[q]; S.out[4 * o + 1] = S.smp[q + 1]; S.out[4 * o + 2] = S.smp[q + 2]; S.out[4 * o + 3] = 255; S.filled[o] = 1;
  S.last = { x, y, u: pick[1], v: pick[2], best, nc: ok.length }; S.k++;
}
function synthAll(S) { while (S.k < S.order.length) synthOne(S); return S; }
function randomTiles(smp, sw, ow, t, sd) {   // くらべる用：見本の t × t の四角を、でたらめな場所から取ってきて並べるだけ
  let out = new Uint8ClampedArray(ow * ow * 4); rngPush(sd);
  for (let by = 0; by < ow; by += t) for (let bx = 0; bx < ow; bx += t) { let u = rndInt(sw - t + 1), v = rndInt(sw - t + 1); for (let y = 0; y < t && by + y < ow; y++) for (let x = 0; x < t && bx + x < ow; x++) out.set(smp.subarray(4 * ((v + y) * sw + u + x), 4 * ((v + y) * sw + u + x) + 4), 4 * ((by + y) * ow + bx + x)); }
  rngPop(); return out;
}
function restart9() { sample9 = makeSample(kind9, seed9); syn9 = makeSynth(sample9, SW, OW, WINS[winI], seed9 * 101 + winI); tile9 = randomTiles(sample9, SW, OW, 8, seed9); }

function draw() {
  background(...BG);
  hudTitle('見本から模様を育てる：まわりの並びがいちばん似ている所の色を、1 画素ずつコピー', '1 静物の一部　2 れんが　3 点の織物　← → 窓の大きさ　静物をクリック 見本の場所　スペース 育て直す　N 次の種　C カメラ（1 枚取りこむ）　S 保存');
  let t0 = performance.now();
  while (syn9.k < syn9.order.length && performance.now() - t0 < BUDGET) synthOne(syn9);
  let Z = 6, sx = 40, sy = 120, ox = 260, oy = 120;
  showRGBA('smp', sample9, SW, SW, sx, sy, SW * Z, SW * Z, true); frameBox(sx, sy, SW * Z, SW * Z);
  note('見本 ' + SW + ' × ' + SW, sx, sy - 10, INK, 14);
  showRGBA('out', syn9.out, OW, OW, ox, oy, OW * Z, OW * Z, true); frameBox(ox, oy, OW * Z, OW * Z, CYAN);
  note('育てた模様 ' + OW + ' × ' + OW + '（' + Math.round((100 * syn9.k) / syn9.order.length) + '%）', ox, oy - 10, CYAN, 14);
  let L = syn9.last, h = syn9.win >> 1;
  if (L && syn9.k < syn9.order.length) {
    noFill(); stroke(...RED); strokeWeight(2); rect(ox + (L.x - h) * Z, oy + (L.y - h) * Z, syn9.win * Z, syn9.win * Z);
    stroke(...AMBR); rect(sx + (L.u - h) * Z, sy + (L.v - h) * Z, syn9.win * Z, syn9.win * Z);
  }
  if (kind9 === 1) {
    showRGBA('still', still9, 160, 100, sx, 420, 160, 100, false); frameBox(sx, 420, 160, 100);
    noFill(); stroke(...AMBR); strokeWeight(1.5); rect(sx + crop9[0], 420 + crop9[1], SW, SW);
    note('ここをクリックして見本の場所', sx, 540, DIMC, 12);
  }
  showRGBA('tile', tile9, OW, OW, ox + OW * Z + 40, oy, 256, 256, true); frameBox(ox + OW * Z + 40, oy, 256, 256);
  note('くらべる：見本の 8 × 8 をでたらめに並べただけ', ox + OW * Z + 40, oy - 10, DIMC, 12);
  note('→ 継ぎ目が目立つ', ox + OW * Z + 40, oy + 274, DIMC, 12);
  // ---- 説明
  let rx = ox + OW * Z + 40, y0 = 440;
  note('窓 ' + syn9.win + ' × ' + syn9.win + '　くらべる見本の場所 ' + (SW - 2 * h) ** 2 + ' か所', rx, y0, INK, 15);
  if (L) note('今：(' + L.x + ', ' + L.y + ') ← 見本の (' + L.u + ', ' + L.v + ')　候補 ' + L.nc + ' か所', rx, y0 + 26, AMBR, 13);
  ['1. 赤い窓の中の、もう色のある画素を見る', '2. 見本のあらゆる場所に同じ形の窓を置き、色の差の 2 乗を', '   近い画素ほど重くして足す（ちがいの点数）', '3. いちばん小さい点数の ' + (1 + EPS) + ' 倍以内の場所から 1 つ選び、', '   そのまん中の色をコピー（どの色も見本にある色）', '4. 内側から外側へ、全部の画素についてくり返す'].forEach((s, i) => note(s, rx, y0 + 60 + i * 22, DIMC, 13));
  note('窓が小さい → 模様がくずれる。大きい → 見本の形がそのまま出る', rx, y0 + 200, CYAN, 13);
  drawSelfTest();
}
function mousePressed() {
  if (kind9 === 1 && mouseX > 40 && mouseX < 200 && mouseY > 420 && mouseY < 520) { crop9 = [clampv(Math.floor(mouseX - 40 - SW / 2), 0, 160 - SW), clampv(Math.floor(mouseY - 420 - SW / 2), 0, 100 - SW)]; restart9(); }
}
function keyPressed() {
  let again = true;
  if (key === '1' || key === '2' || key === '3') kind9 = Number(key);
  else if (key === RIGHT_ARROW) winI = Math.min(WINS.length - 1, winI + 1);
  else if (key === LEFT_ARROW) winI = Math.max(0, winI - 1);
  else if (key === 'n' || key === 'N') { seed9++; still9 = makeStill(seed9, 160, 100); }
  else if (key === 'c' || key === 'C') { camToggle(); kind9 = 1; setTimeout(() => { let live = camGrab(160, 100); if (live) { still9 = new Uint8ClampedArray(live); restart9(); } }, 1500); }
  else if (key === 's' || key === 'S') { saveCanvas('texture_synthesis', 'png'); again = false; }
  else if (key !== ' ') again = false;
  if (again) restart9();
  return false;
}

// やってみよう
// 1. 2 のれんがで、窓を 3 と 11 でくらべよう。れんがの形が残るのはどっち？
// 2. 静物のいろいろな場所をクリックして見本にしよう。しまの布の所はうまく育つ？
// 3. EPS を 0 にすると（いつもいちばん似ている所だけ）、模様はどうなる？
// 4. 右の「でたらめに並べただけ」と、育てた模様の継ぎ目をくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sw = 12, smp = new Uint8ClampedArray(sw * sw * 4);   // 2 色のしま（2 画素ずつ）の見本
  for (let y = 0; y < sw; y++) for (let x = 0; x < sw; x++) { let q = 4 * (y * sw + x), on = Math.floor(x / 2) % 2; smp[q] = on ? 220 : 30; smp[q + 1] = on ? 120 : 40; smp[q + 2] = 60; smp[q + 3] = 255; }
  let A = synthAll(makeSynth(smp, sw, 14, 5, 3)), B = synthAll(makeSynth(smp, sw, 14, 5, 3));
  let colorsOf = (px, n) => { let s = new Set(); for (let i = 0; i < n; i++) s.add((px[4 * i] << 16) | (px[4 * i + 1] << 8) | px[4 * i + 2]); return s; };
  check('全部の画素が育った（14 × 14 = 196 画素）', A.filled.every((v) => v === 1) && A.k === A.order.length);
  let cs = colorsOf(smp, sw * sw), co = colorsOf(A.out, 196);
  check('育てた模様の色はどれも見本にある色（2 色のしま → 出てくる色も 2 色）', [...co].every((c) => cs.has(c)) && co.size === 2);
  check('同じ種なら同じ模様が育つ（指紋が一致）', hashBytes(A.out) === hashBytes(B.out));
  let okStripe = true; for (let y = 2; y < 12; y++) for (let x = 2; x < 12; x++) { let q = 4 * (y * 14 + x), r = A.out[q], same = A.out[q + 4] === r, prev = A.out[q - 4] === r; if (!(same || prev)) okStripe = false; if (A.out[q - 4 * 14] !== r && y > 2) okStripe = false; }
  check('しまの見本から育てた模様もしま（縦にそろい、横には 1 画素だけの線がない）', okStripe);
  let st = makeStill(9, 40, 30), sm2 = new Uint8ClampedArray(16 * 16 * 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) sm2.set(st.subarray(4 * ((8 + y) * 40 + 10 + x), 4 * ((8 + y) * 40 + 10 + x) + 4), 4 * (y * 16 + x));
  let C = synthAll(makeSynth(sm2, 16, 10, 5, 4)), c2 = colorsOf(sm2, 256), o2 = colorsOf(C.out, 100);
  check('静物から切り取った見本でも、色はどれも見本にある色（' + o2.size + ' 色、見本は ' + c2.size + ' 色）', [...o2].every((c) => c2.has(c)) && o2.size > 3);
  let D = makeSynth(sm2, 16, 10, 5, 4); synthOne(D);
  check('最初の 1 画素：まわりは見本からコピーした並びなので、ちがい 0 の場所が見つかる', D.last.best === 0);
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
