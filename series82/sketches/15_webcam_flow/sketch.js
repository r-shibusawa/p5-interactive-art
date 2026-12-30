// ============================================
// 15 カメラが流れを変える 📷 ─ 07 の流れ場に、カメラの画像の「明るさの坂（勾配）」をまぜる。
// 明るさが急に変わる所（顔や手の輪郭）では、坂と直角の向き＝輪郭に沿う向きに流す。だから粒子の線が、輪郭をなぞるように流れる。
// 勾配は 80 × 60 に小さくした画像で、ソーベルフィルタ（となりの明るさの差に 1・2・1 の重み）で計算。カメラが使えないときは、マウスの位置が渦の中心
// C カメラ ⇔ マウス / ↑↓ まぜる強さ / V カメラの画像を見せる / X 消す / N 新しい種 / S 画面を保存
// ============================================

const GW15 = 80, GH15 = 60;                // ★ 小さくした画像の大きさ
const MIXES15 = [0, 0.4, 0.7, 1];          // ★ まぜる強さの候補（0 = ノイズだけ、1 = 輪郭が強い所は輪郭だけ）
const G0_15 = 0.12;                        // ★ この勾配の大きさで、まぜる強さがいっぱいになる
const COUNT15 = 2500;                      // ★ 粒子の数
const STEP15 = 1.8;                        // ★ 1 フレームに進む長さ（画素）
const SC15 = 0.004;                        // ★ ノイズの細かさ
let seed15 = 1, cap15 = null, useCam15 = false, mixI15 = 2, showCam15 = false, gray15 = null, gx15 = null, gy15 = null, art15 = null, P15 = null, area15 = null, camOk15 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  camOpen();
  restart15();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart15(); }
function restart15() {
  let h = Math.max(240, height - 150), w = Math.min(width - 370, Math.round(h * 4 / 3));
  area15 = { x: 40, y: 96, w, h };
  if (art15) art15.remove(); art15 = createGraphics(w, h); art15.pixelDensity(1); art15.background(...PANEL);
  nzSeed(seed15); seedRng(seed15); P15 = [];
  for (let i = 0; i < COUNT15; i++) P15.push([rnd() * w, rnd() * h, 40 + rndInt(160)]);
  gray15 = new Float64Array(GW15 * GH15); gx15 = new Float64Array(GW15 * GH15); gy15 = new Float64Array(GW15 * GH15);
}
function grabGray(dst) {                   // カメラ → 80 × 60 の明るさ（0〜1）。映像が本当に来ているときだけ true
  if (!cap15 || !(cap15.width > 0) || !(cap15.height > 0)) return false;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return false;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return false;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return false;
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / GH15)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / GW15))) * 4; dst[y * GW15 + x] = (cap15.pixels[q] + cap15.pixels[q + 1] + cap15.pixels[q + 2]) / 765; }
  return true;
}
function sobel(g, w, h, ox, oy) {          // ソーベルフィルタ：明るさの坂 (∂/∂x, ∂/∂y)。1 マスあたりの差になるように 8 で割る。ふちは 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let i = y * w + x; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { ox[i] = 0; oy[i] = 0; continue; }
    let a = (dx, dy) => g[(y + dy) * w + x + dx];
    ox[i] = (a(1, -1) + 2 * a(1, 0) + a(1, 1) - a(-1, -1) - 2 * a(-1, 0) - a(-1, 1)) / 8;
    oy[i] = (a(-1, 1) + 2 * a(0, 1) + a(1, 1) - a(-1, -1) - 2 * a(0, -1) - a(1, -1)) / 8;
  }
}
function mixDir(nx, ny, gx, gy, mix) {     // ノイズの向き (nx, ny) と、輪郭に沿う向き（坂と直角）をまぜて、長さ 1 に
  let gm = Math.hypot(gx, gy), wgt = mix * clampv(gm / G0_15, 0, 1);
  if (gm < 1e-12 || wgt === 0) return [nx, ny];
  let tx = -gy / gm, ty = gx / gm; if (tx * nx + ty * ny < 0) { tx = -tx; ty = -ty; }   // 輪郭に沿う 2 つの向きのうち、ノイズに近いほう
  let vx = (1 - wgt) * nx + wgt * tx, vy = (1 - wgt) * ny + wgt * ty, L = Math.hypot(vx, vy);
  return L > 1e-12 ? [vx / L, vy / L] : [tx, ty];
}
function swirlDir(nx, ny, x, y, cx, cy, mix, sig) {   // マウスのとき：中心のまわりを回る向き（半径と直角）をまぜる
  let dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), wgt = mix * Math.exp(-(r * r) / (sig * sig));
  if (r < 1e-9 || wgt === 0) return [nx, ny];
  let vx = (1 - wgt) * nx + wgt * (-dy / r), vy = (1 - wgt) * ny + wgt * (dx / r), L = Math.hypot(vx, vy);
  return L > 1e-12 ? [vx / L, vy / L] : [-dy / r, dx / r];
}
function noiseDir(x, y) { let a = fbm2(x * SC15, y * SC15, 3, 2, 0.5) * 2 * Math.PI * 1.5; return [Math.cos(a), Math.sin(a)]; }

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
  background(...BG);
  hudTitle('カメラが流れを変える 📷：明るさの坂に直角な向き（輪郭に沿う向き）をまぜた流れ場', 'C カメラ ⇔ マウス　↑↓ まぜる強さ　V カメラの画像を見せる　X 消す　N 新しい種　S 画面を保存　（カメラがないときは、マウスが渦の中心）');
  let A = area15, mix = MIXES15[mixI15];
  camOk15 = useCam15 && grabGray(gray15);
  if (camOk15) sobel(gray15, GW15, GH15, gx15, gy15);
  let mx = clampv(mouseX - A.x, 0, A.w), my = clampv(mouseY - A.y, 0, A.h);
  if (!(mouseX > A.x && mouseX < A.x + A.w && mouseY > A.y && mouseY < A.y + A.h)) { mx = A.w / 2 + 0.3 * A.w * Math.cos(frameCount * 0.01); my = A.h / 2 + 0.3 * A.h * Math.sin(frameCount * 0.013); }
  let ctx = art15.drawingContext; ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(' + INK.join(',') + ',0.09)'; ctx.beginPath();
  for (let p of P15) {
    let n = noiseDir(p[0], p[1]), d;
    if (camOk15) { let i = Math.min(GH15 - 1, Math.floor((p[1] / A.h) * GH15)) * GW15 + Math.min(GW15 - 1, Math.floor((p[0] / A.w) * GW15)); d = mixDir(n[0], n[1], gx15[i], gy15[i], mix); }
    else d = swirlDir(n[0], n[1], p[0], p[1], mx, my, mix, 0.22 * A.h);
    let x2 = p[0] + STEP15 * d[0], y2 = p[1] + STEP15 * d[1];
    ctx.moveTo(p[0], p[1]); ctx.lineTo(x2, y2); p[0] = x2; p[1] = y2; p[2]--;
    if (p[2] <= 0 || x2 < 0 || y2 < 0 || x2 >= A.w || y2 >= A.h) { p[0] = rnd() * A.w; p[1] = rnd() * A.h; p[2] = 40 + rndInt(160); }
  }
  ctx.stroke();
  image(art15, A.x, A.y);
  if (showCam15 && camOk15) {               // カメラの画像（うすく）
    let im = createImage(GW15, GH15); im.loadPixels(); for (let i = 0; i < GW15 * GH15; i++) { let v = gray15[i] * 255; im.pixels[4 * i] = v; im.pixels[4 * i + 1] = v; im.pixels[4 * i + 2] = v; im.pixels[4 * i + 3] = 90; } im.updatePixels(); image(im, A.x, A.y, A.w, A.h);
  }
  if (!camOk15) { noFill(); stroke(...RUST); strokeWeight(2); circle(A.x + mx, A.y + my, 0.44 * A.h); noStroke(); fill(...RUST); circle(A.x + mx, A.y + my, 8); }
  frameBox(A.x, A.y, A.w, A.h);
  let rx = A.x + A.w + 24;
  panelBox(rx, A.y, width - rx - 30, 340);
  note(camOk15 ? 'カメラ：輪郭に沿って流れる' : 'マウス：まわりを回る渦', rx + 16, A.y + 32, camOk15 ? MOSS : RUST, 16);
  note('まぜる強さ ' + mix + '（↑↓）', rx + 16, A.y + 60, INK, 14);
  note('向き = (1 − w)·ノイズ + w·輪郭の向き', rx + 16, A.y + 92, INK, 13);
  note('w = 強さ × min(1, |坂| / ' + G0_15 + ')', rx + 16, A.y + 114, INK, 13);
  note('輪郭の向き = 坂 (gx, gy) と直角', rx + 16, A.y + 136, INK, 13);
  note('　= (−gy, gx) / |坂|', rx + 16, A.y + 158, INK, 13);
  note('坂はソーベルフィルタで計算', rx + 16, A.y + 190, DIMC, 13);
  note('V でカメラの画像をうすく重ねる', rx + 16, A.y + 214, DIMC, 13);
  note('X で線を消して描きなおす', rx + 16, A.y + 238, DIMC, 13);
  note(useCam15 && !camOk15 ? 'カメラの映像を待っている…（C でマウス）' : '粒子 ' + COUNT15 + ' 個　種 ' + seed15, rx + 16, A.y + 270, DIMC, 13);
  note('S で保存。じっと動かずに 10 秒ほど', rx + 16, A.y + 302, DIMC, 12);
  note('待つと、輪郭の線がはっきりする', rx + 16, A.y + 322, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') useCam15 = !useCam15 && !!cap15;
  if (key === UP_ARROW) mixI15 = Math.min(MIXES15.length - 1, mixI15 + 1);
  if (key === DOWN_ARROW) mixI15 = Math.max(0, mixI15 - 1);
  if (key === 'v' || key === 'V') showCam15 = !showCam15;
  if (key === 'x' || key === 'X') art15.background(...PANEL);
  if (key === 'n' || key === 'N') { seed15++; restart15(); }
  if (key === 's' || key === 'S') saveCanvas('webcam_flow', 'png');
  return false;
}

// やってみよう
// 1. カメラの前で動かずに待とう。顔の輪郭や窓のふちが、線で浮かびあがってくる？
// 2. ↑↓ でまぜる強さを 0 にすると 07 と同じ。1 にすると？
// 3. 明るい紙や手をゆっくり動かすと、流れはどう変わる？
// 4. ★ mixDir の輪郭の向きを、坂の向き (gx, gy) そのものにすると？（明るい所へ集まる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 20, h = 15, ramp = new Float64Array(w * h), ox = new Float64Array(w * h), oy = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ramp[y * w + x] = 0.03 * x - 0.02 * y + 0.4;
  sobel(ramp, w, h, ox, oy); let lin = true;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (!near(ox[y * w + x], 0.03, 1e-12) || !near(oy[y * w + x], -0.02, 1e-12)) lin = false;
  check('明るさがまっすぐな坂 0.03x − 0.02y の画像で、ソーベルの坂 = (0.03, −0.02)（中の全部の画素、1e-12）', lin);
  let disc = new Float64Array(GW15 * GH15), dx = new Float64Array(GW15 * GH15), dy = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) disc[y * GW15 + x] = Math.hypot(x - 40, y - 30) < 15 ? 0.9 : 0.2;
  sobel(disc, GW15, GH15, dx, dy); nzSeed(151); let radial = 0, cnt = 0;
  for (let y = 1; y < GH15 - 1; y++) for (let x = 1; x < GW15 - 1; x++) {
    let i = y * GW15 + x, g = Math.hypot(dx[i], dy[i]); if (g < G0_15) continue;
    let n = noiseDir(x * 7, y * 7), d = mixDir(n[0], n[1], dx[i], dy[i], 1), r = Math.hypot(x - 40, y - 30);
    radial += Math.abs((d[0] * (x - 40) + d[1] * (y - 30)) / r); cnt++;
  }
  check('明るい円の画像：まぜる強さ 1 なら、輪郭の上の向きは円に沿う（半径方向の成分の平均 ' + fmtN(radial / Math.max(1, cnt), 3) + ' < 0.3、' + cnt + ' 画素）', cnt > 40 && radial / cnt < 0.3);
  seedRng(15); let unit = true, perp = true, pure = true;
  for (let k = 0; k < 3000; k++) {
    let a = rnd() * 6.283, nx = Math.cos(a), ny = Math.sin(a), gx = randn() * 0.1, gy = randn() * 0.1, m = MIXES15[k % 4], d = mixDir(nx, ny, gx, gy, m);
    if (!near(Math.hypot(d[0], d[1]), 1, 1e-12)) unit = false;
    let e = mixDir(nx, ny, gx, gy, 0); if (e[0] !== nx || e[1] !== ny) pure = false;
    let gm = Math.hypot(gx, gy); if (gm >= G0_15) { let t = mixDir(-gy / gm, gx / gm, gx, gy, 1); if (!near(t[0] * gx + t[1] * gy, 0, 1e-12)) perp = false; }
    let s = swirlDir(nx, ny, rnd() * 100, rnd() * 100, 50, 50, 1, 1e9); if (!near(Math.hypot(s[0], s[1]), 1, 1e-12)) unit = false;
  }
  check('まぜた向きはいつも長さ 1、まぜる強さ 0 ならノイズの向きそのまま', unit && pure);
  check('輪郭だけの向きは、坂と直角（内積 0、1e-12）', perp);
  let sw = true; for (let k = 0; k < 200; k++) { let x = rnd() * 100, y = rnd() * 100, s = swirlDir(1, 0, x, y, 50, 50, 1, 1e12); if (!near(s[0] * (x - 50) + s[1] * (y - 50), 0, 1e-9)) sw = false; }
  check('マウスの渦：中心の近くでは、向きは半径と直角（まわりを回る）', sw);
  let run = (sd) => { nzSeed(sd); let a = []; for (let k = 0; k < 400; k++) a.push(...mixDir(...noiseDir(k * 3.1, k * 1.7), dx[k * 11 % dx.length], dy[k * 11 % dy.length], 0.7)); return hashNums(a); };
  check('同じ種 → 同じ流れ（指紋）、ちがう種 → ちがう', run(5) === run(5) && run(5) !== run(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「ノイズの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（「霧と苔」：うすい灰緑の地、濃い炭色の文字、苔の緑とさびの橙。明るさもはっきり変える）
const BG = [232, 236, 228];              // 背景（霧のような灰緑）
const INK = [36, 40, 42];                // 文字（炭色）
const MOSS = [78, 116, 52], RUST = [184, 86, 43], SLATE = [58, 98, 128], SAND = [196, 160, 88], PLUM = [126, 84, 118];
const DIMC = [104, 112, 106], PANEL = [246, 248, 243], LINEC = [192, 200, 188], GRIDC = [220, 226, 216];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function meanArr(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h); }
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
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
// ---- 自作のノイズ（p5 の noise() は使わない）。格子点ごとの乱数の表を、種から作る
// nzP：0〜255 を混ぜた並び（2 回くり返して 512 個）、nzV：格子点の値（−1〜1）、nzGx・nzGy：格子点の傾き（8 方向の長さ 1 の矢印）
const nzP = new Uint16Array(512), nzV = new Float64Array(256), nzGx = new Float64Array(256), nzGy = new Float64Array(256);
let nzSeedNow = null;
function nzSeed(s) {                   // 種 s から表を作る（ふだんの乱数の列はずらさない）
  rngPush(s);
  for (let i = 0; i < 256; i++) nzP[i] = i;
  for (let i = 255; i > 0; i--) { let j = rndInt(i + 1), t = nzP[i]; nzP[i] = nzP[j]; nzP[j] = t; }   // フィッシャー–イェーツで混ぜる
  for (let i = 0; i < 256; i++) nzP[i + 256] = nzP[i];
  for (let i = 0; i < 256; i++) nzV[i] = rnd() * 2 - 1;
  for (let i = 0; i < 256; i++) { let k = rndInt(8); nzGx[i] = Math.cos((k * Math.PI) / 4); nzGy[i] = Math.sin((k * Math.PI) / 4); }
  rngPop(); nzSeedNow = s;
}
function fadeLin(t) { return t; }                                  // つなぎ方：直線（かどができる）
function fade3(t) { return t * t * (3 - 2 * t); }                  // 3 次：3t² − 2t³（傾きが 0 でつながる）
function fade5(t) { return t * t * t * (t * (t * 6 - 15) + 10); }  // 5 次：6t⁵ − 15t⁴ + 10t³（曲がり方も 0 でつながる）
let nzFade = fade5;                    // 値ノイズのつなぎ方（00・01 で切りかえる）
function hash1(i) { return nzP[i & 255]; }
function hash2(i, j) { return nzP[nzP[i & 255] + (j & 255)]; }
function hash3(i, j, k) { return nzP[nzP[nzP[i & 255] + (j & 255)] + (k & 255)]; }
function vnoise1(x) {                  // 1 次元の値ノイズ（−1〜1）。整数の点ではその格子点の値そのもの
  let i = Math.floor(x), a = nzV[hash1(i)], b = nzV[hash1(i + 1)];
  return a + (b - a) * nzFade(x - i);
}
function vnoise2(x, y) {               // 2 次元の値ノイズ（−1〜1）：4 すみの値を、なめらかな重みでまぜる
  let i = Math.floor(x), j = Math.floor(y), u = nzFade(x - i), v = nzFade(y - j);
  let a = nzV[hash2(i, j)], b = nzV[hash2(i + 1, j)], c = nzV[hash2(i, j + 1)], d = nzV[hash2(i + 1, j + 1)];
  let top = a + (b - a) * u, bot = c + (d - c) * u;
  return top + (bot - top) * v;
}
function vnoise3(x, y, z) {            // 3 次元の値ノイズ（−1〜1）。8 すみ。10 のループで使う
  let i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = fade5(x - i), v = fade5(y - j), w = fade5(z - k);
  let c = (di, dj, dk) => nzV[hash3(i + di, j + dj, k + dk)];
  let x00 = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * u, x10 = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * u;
  let x01 = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * u, x11 = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * u;
  let y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}
function gnoise2(x, y) {               // 2 次元の勾配ノイズ（パーリンノイズのしくみ、−1〜1）：すみの傾きと、すみからの向きの内積をまぜる
  let i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fade5(fx), v = fade5(fy);
  let h00 = hash2(i, j), h10 = hash2(i + 1, j), h01 = hash2(i, j + 1), h11 = hash2(i + 1, j + 1);
  let n00 = nzGx[h00] * fx + nzGy[h00] * fy, n10 = nzGx[h10] * (fx - 1) + nzGy[h10] * fy;
  let n01 = nzGx[h01] * fx + nzGy[h01] * (fy - 1), n11 = nzGx[h11] * (fx - 1) + nzGy[h11] * (fy - 1);
  let top = n00 + (n10 - n00) * u, bot = n01 + (n11 - n01) * u;
  return Math.SQRT2 * (top + (bot - top) * v);   // 2 次元では最大 √½ なので √2 倍して −1〜1 に
}
function fbm2(x, y, oct, lac, gain, nf) {   // fBm：周波数を lac 倍・振幅を gain 倍にして oct 枚重ねる。振幅の合計で割るので −1〜1
  nf = nf || gnoise2; let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * nf(x * f + o * 31.7, y * f - o * 17.3); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
function fbm3(x, y, z, oct, lac, gain) {    // 3 次元の値ノイズを重ねた fBm（−1〜1）
  let s = 0, a = 1, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise3(x * f + o * 31.7, y * f - o * 17.3, z * f + o * 11.1); tot += a; a *= gain; f *= lac; }
  return s / tot;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MOSS : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function hashNums(arr) {               // 数の列を 1e-6 に丸めた整数にして混ぜた「指紋」（同じ列なら同じ数）
  let h = 2166136261;
  for (let v of arr) { let q = Math.round(v * 1e6); h = Math.imul(h ^ (q | 0), 16777619) >>> 0; h = Math.imul(h ^ Math.floor(q / 4294967296), 16777619) >>> 0; }
  return h;
}
