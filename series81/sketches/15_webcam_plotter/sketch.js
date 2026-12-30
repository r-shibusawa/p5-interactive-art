// ============================================
// 15 カメラ画像をプロッタの線で 📷 ─ カメラの画像を 80 × 60 の明るさにして、暗いところほど線を重ねる（ハッチング）。
// 暗さが 0.2 を超えたら横線、0.4 で縦線、0.6 で右下がり、0.8 で右上がりの斜線を足す。線はペンプロッタで描ける「直線の集まり」。
// 線の総延長と、ペンプロッタ（秒速 40 mm、1 px = 0.25 mm として）で描くのにかかる時間を表示する。カメラがないときは自作の静物画
// C カメラ ⇔ 自作の静物画 / ↑↓ 線の間隔 / F 止める / N 静物の並びを変える / S 画像を保存
// ============================================

const GW15 = 80, GH15 = 60;              // ★ 小さくした画像の大きさ
const LEVELS = [0.2, 0.4, 0.6, 0.8];     // ★ 線を足す暗さのしきい値（横・縦・右下がり・右上がり）
const DIRS = [0, 90, 45, 135];           // 線の向き（度）
const SPACES = [5, 7, 10, 14];           // ★ 線の間隔（px）
const PX15 = 40, PY15 = 120, PW15 = 640, PH15 = 480;
let cap15 = null, useCam15 = true, frozen15 = false, spI15 = 1, seed15 = 1, gray15 = null, hatch15 = [], len15 = 0, still15 = null, camOk15 = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  camOpen();
  still15 = stillLife(seed15);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function stillLife(s) {                   // 自作の静物画（明るさ 0〜1）：うすい壁と机、球、箱、細長い瓶。並びは種で少し変わる
  seedRng(s);
  let bx = rndRange(0.18, 0.32), sx = rndRange(0.45, 0.6), vx = rndRange(0.7, 0.85), sr = rndRange(0.12, 0.17), g = new Float64Array(GW15 * GH15);
  for (let j = 0; j < GH15; j++) for (let i = 0; i < GW15; i++) {
    let u = (i + 0.5) / GW15, v = (j + 0.5) / GH15, b = v < 0.62 ? 0.85 - 0.25 * v : 0.55 + 0.3 * (v - 0.62);   // 壁と机
    if (u > bx - 0.12 && u < bx + 0.12 && v > 0.4 && v < 0.7) b = u < bx + 0.05 ? 0.45 : 0.25;               // 箱（正面と横の面）
    if (u > bx - 0.12 && u < bx + 0.05 && v > 0.34 && v <= 0.4) b = 0.7;                                     // 箱の上の面
    let dx = (u - sx) / sr, dy = (v - (0.62 - sr * 1.2)) / (sr * 1.33);
    if (dx * dx + dy * dy < 1) { let nz = Math.sqrt(1 - dx * dx - dy * dy); b = clampv(0.08 + 0.85 * Math.max(0, -0.5 * dx - 0.5 * dy + 0.7 * nz), 0, 1); }   // 球（左上から光）
    if (Math.abs(u - vx) < 0.045 * (v > 0.3 ? 1 : 0.5) && v > 0.18 && v < 0.66) b = 0.15 + 0.3 * Math.max(0, (vx - u) / 0.045);   // 瓶
    if (v > 0.62 && v < 0.67 && Math.abs(u - sx) < sr * 0.9) b = Math.min(b, 0.35);                          // 球の影
    g[j * GW15 + i] = clampv(b, 0, 1);
  }
  return g;
}
function grabGray() {                    // カメラ → 80 × 60 の明るさ（0〜1）。映像が本当に来ているときだけ
  if (!cap15 || !(cap15.width > 0) || !(cap15.height > 0)) return null;
  let el = cap15.elt; if (!el || !(el.readyState >= 2) || !(el.videoWidth > 0)) return null;
  cap15.loadPixels(); let n = cap15.pixels ? cap15.pixels.length / 4 : 0; if (n < GW15 * GH15) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap15.width) / cap15.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let g = new Float64Array(GW15 * GH15);
  for (let y = 0; y < GH15; y++) for (let x = 0; x < GW15; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / GH15)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / GW15))) * 4; g[y * GW15 + x] = (cap15.pixels[q] + cap15.pixels[q + 1] + cap15.pixels[q + 2]) / 765; }
  return g;
}
function darkAt(g, x, y, w, h) { let i = clampv(Math.floor((x / w) * GW15), 0, GW15 - 1), j = clampv(Math.floor((y / h) * GH15), 0, GH15 - 1); return 1 - g[j * GW15 + i]; }
// ハッチング：向きごとに、間隔 sp の平行線を枠（0〜w, 0〜h）で切り、線にそって 2 px ごとに暗さを調べ、しきい値を超えた区間だけ線にする
function hatchLines(g, w, h, sp) {
  let out = [];
  for (let k = 0; k < 4; k++) {
    let a = (DIRS[k] * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
    for (let o = -Math.floor(R / sp) * sp + (k % 2 ? sp / 2 : 0); o <= R; o += sp) {
      let seg = clipBox(cx + nx * o - ux * R, cy + ny * o - uy * R, cx + nx * o + ux * R, cy + ny * o + uy * R, w, h);
      if (!seg) continue;
      let L = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]), n = Math.max(1, Math.ceil(L / 2)), run = -1;
      for (let i = 0; i <= n + 1; i++) {
        let t = Math.min(i, n) / n, x = seg[0] + (seg[2] - seg[0]) * t, y = seg[1] + (seg[3] - seg[1]) * t;
        let on = i <= n && darkAt(g, Math.min(x, w - 1e-9), Math.min(y, h - 1e-9), w, h) > LEVELS[k];
        if (on && run < 0) run = i;
        if (!on && run >= 0) { let t0 = run / n, t1 = (i - 1) / n; if (t1 > t0) out.push([[seg[0] + (seg[2] - seg[0]) * t0, seg[1] + (seg[3] - seg[1]) * t0], [seg[0] + (seg[2] - seg[0]) * t1, seg[1] + (seg[3] - seg[1]) * t1]]); run = -1; }
      }
    }
  }
  return out;
}
function clipBox(x1, y1, x2, y2, w, h) {  // 線分を枠 0〜w, 0〜h で切る（リャン＝バースキー法）→ [x1, y1, x2, y2] か null
  let dx = x2 - x1, dy = y2 - y1, u0 = 0, u1 = 1, pp = [-dx, dx, -dy, dy], qq = [x1, w - x1, y1, h - y1];
  for (let i = 0; i < 4; i++) { if (Math.abs(pp[i]) < 1e-12) { if (qq[i] < 0) return null; continue; } let u = qq[i] / pp[i]; if (pp[i] < 0) u0 = Math.max(u0, u); else u1 = Math.min(u1, u); }
  return u0 < u1 ? [x1 + u0 * dx, y1 + u0 * dy, x1 + u1 * dx, y1 + u1 * dy] : null;
}

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = true;   // いまカメラを動かしているか
function camOpen() { try { cap15 = createCapture(VIDEO, { flipped: true }); cap15.size(160, 120); cap15.hide(); } catch (e) { cap15 = null; } }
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
  paperBoard();
  hudTitle('カメラ画像をプロッタの線で 📷：暗いところほど、向きの違う線を重ねる', 'C カメラ ⇔ 自作の静物画　↑↓ 線の間隔　F 止める　N 静物の並びを変える　S 画像を保存　（カメラがなくても静物画で動く）');
  if (!frozen15 && (frameCount % 4 === 1 || !gray15)) {   // 4 コマに 1 回、画像を取り直して線を計算
    let cam = useCam15 ? grabGray() : null; camOk15 = !!cam;
    gray15 = cam || still15;
    hatch15 = hatchLines(gray15, PW15, PH15, SPACES[spI15]); len15 = polysLen(hatch15);
  }
  noStroke(); fill(255); rect(PX15, PY15, PW15, PH15);
  push(); translate(PX15, PY15); stroke(...INK); strokeWeight(1); strokeCap(ROUND); strokePolys(hatch15); pop();
  noFill(); stroke(...LINEC); rect(PX15, PY15, PW15, PH15);
  memo(camOk15 ? 'カメラの画像' : useCam15 ? 'カメラが使えないので、自作の静物画（C で切りかえ）' : '自作の静物画（種 ' + seed15 + '、N で並びを変える）', PX15, PY15 + PH15 + 22, camOk15 ? TEAL : INK, 14);
  // ---- 右：もとの明るさ（小さく）と数
  let rx = 720, cs = 4;
  memo('もとの明るさ（80 × 60）', rx, 138, INK, 14);
  noStroke(); for (let j = 0; j < GH15; j++) for (let i = 0; i < GW15; i++) { fill(255 * gray15[j * GW15 + i]); rect(rx + i * cs, 148 + j * cs, cs, cs); }
  let sec = (len15 * 0.25) / 40, ty = 148 + GH15 * cs + 40;
  memo('線の本数 ' + hatch15.length + ' 本', rx, ty, INK, 16);
  memo('線の総延長 ' + fmtN(len15, 0) + ' px（= ' + fmtN((len15 * 0.25) / 1000, 2) + ' m、1 px = 0.25 mm）', rx, ty + 28, INK, 16);
  memo('プロッタで描くと 約 ' + Math.floor(sec / 60) + ' 分 ' + Math.round(sec % 60) + ' 秒（秒速 40 mm、空中の移動は数えない）', rx, ty + 56, RED, 15);
  memo('線の間隔 ' + SPACES[spI15] + ' px' + (frozen15 ? '　（止めている）' : ''), rx, ty + 84, INK, 15);
  LEVELS.forEach((t, k) => { stroke(...INK); strokeWeight(2); let x = rx + 10 + k * 128, y = ty + 130, a = (DIRS[k] * Math.PI) / 180; line(x - 12 * Math.cos(a), y - 12 * Math.sin(a), x + 12 * Math.cos(a), y + 12 * Math.sin(a)); memo('暗さ > ' + t, x + 18, y + 5, DIMC, 13); });
  memo('暗いほど、向きの違う線が重なる（4 段階）', rx, ty + 170, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === 'c' || key === 'C') useCam15 = !useCam15;
  if (key === UP_ARROW) spI15 = Math.min(SPACES.length - 1, spI15 + 1);
  if (key === DOWN_ARROW) spI15 = Math.max(0, spI15 - 1);
  if (key === 'f' || key === 'F') frozen15 = !frozen15;
  if (key === 'n' || key === 'N') { seed15++; still15 = stillLife(seed15); }
  if (key === 's' || key === 'S') saveCanvas('webcam_plotter', 'png');
  if (!frozen15 || key === UP_ARROW || key === DOWN_ARROW || key === 'n' || key === 'N') { hatch15 = hatchLines(gray15 || still15, PW15, PH15, SPACES[spI15]); len15 = polysLen(hatch15); }
  return false;
}

// やってみよう
// 1. 線の間隔を 5 px と 14 px でくらべよう。総延長とプロッタの時間はどれくらい変わる？
// 2. LEVELS を [0.1, 0.3, 0.5, 0.7] にすると、絵は明るくなる？ 暗くなる？
// 3. 線を直線ではなく、少し波打たせてみよう（手で描いたような線に）
// 4. stillLife に自分の形（三角の屋根、カップなど）を足そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let w = 400, h = 300, sp = 10, flat = (b) => new Float64Array(GW15 * GH15).fill(b);
  let nH = 0; for (let o = -Math.floor(250 / sp) * sp; o <= 250; o += sp) if (o >= -h / 2 && o <= h / 2) nH++;   // 横線の本数（中心から上下に sp ずつ、枠のふちもふくむ）
  check('白（暗さ 0）なら線は 0 本', hatchLines(flat(1), w, h, sp).length === 0);
  check('一様な暗さ 0.3 なら横線だけで、総延長 = 横線の本数 ' + nH + ' × 幅 ' + w + '（閉じた式、1e-6）', near(polysLen(hatchLines(flat(0.7), w, h, sp)), nH * w, 1e-6) && nH > 20);
  let Ls = [0.1, 0.3, 0.5, 0.7, 0.9].map((d) => polysLen(hatchLines(flat(1 - d), w, h, sp)));
  check('一様な暗さを 0.1 → 0.3 → … → 0.9 と上げると、総延長は 0 から段ごとに増える', Ls[0] === 0 && Ls.every((L, i) => i === 0 || L > Ls[i - 1] + 1000) && Ls[4] > 2 * nH * w);
  let a = stillLife(3), b = stillLife(3), c = stillLife(4);
  check('自作の静物画：同じ種なら同じ（指紋が同じ）、種を変えると違う、明るさはすべて 0〜1', hashNums(Array.from(a)) === hashNums(Array.from(b)) && hashNums(Array.from(a)) !== hashNums(Array.from(c)) && a.every((v) => v >= 0 && v <= 1));
  let hl = hatchLines(a, w, h, 7), inside = hl.length > 50 && hl.every((p) => p.every((q) => q[0] >= -1e-9 && q[0] <= w + 1e-9 && q[1] >= -1e-9 && q[1] <= h + 1e-9));
  check('静物画のハッチング：線（' + hl.length + ' 本）の端はすべて枠の中、同じ画像なら同じ線', inside && hashPolys(hl) === hashPolys(hatchLines(b, w, h, 7)));
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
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
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
