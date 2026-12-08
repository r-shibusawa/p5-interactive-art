// ============================================
// 06 1 行で描く迷路 ─ 各マスに「/」か「\」を確率 p で置くだけ。それだけで迷路のような模様になる。
// 線で仕切られた「通路」（つながった白い部分）を、ユニオン・ファインドでまとめて、大きさで色分けする。
// マスを 4 つの三角（上・右・下・左）に分け、斜め線で切られていない三角どうしと、となりのマスの向かい合う三角をつなぐ
// （正方形の中の模様を並べるトゥルシェ・タイルはシリーズ 32 の 11 へ）
// ← → 確率 p / ↑↓ マスの大きさ / C 色分け / マウス 通路を調べる / N 新しい種 / S 画像を保存
// ============================================

const CSZ = [14, 20, 28, 40];             // ★ マスの大きさの候補（px）
const MW = 720, MH = 600, MZX = 40, MZY = 118;
const PAL6 = [[228, 222, 208], [200, 214, 222], [150, 196, 196], [92, 166, 168], [214, 170, 92], [206, 112, 72], [178, 52, 46]];   // 通路の大きさの色（小 → 大）
let seed6 = 1, pr6 = 0.5, csI = 1, colorOn = true, mz = null, buf6 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeMaze(s, W, H, p) {          // bits[i] = 1 なら「/」（左下 → 右上）、0 なら「\」
  seedRng(s);
  let bits = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bits[i] = rnd() < p ? 1 : 0;
  return { W, H, bits };
}
// 三角の番号：マス (x, y) の 上 = 4i、右 = 4i+1、下 = 4i+2、左 = 4i+3（i = y·W + x）
function ufComponents(m) {               // ユニオン・ファインド：つながった三角をまとめる → 代表の番号
  let { W, H, bits } = m, a = ufMake(4 * W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let i = 4 * (y * W + x);
    if (bits[y * W + x]) { ufUnion(a, i, i + 3); ufUnion(a, i + 1, i + 2); }   // 「/」：上と左、右と下が同じ側
    else { ufUnion(a, i, i + 1); ufUnion(a, i + 2, i + 3); }                    // 「\」：上と右、下と左
    if (x + 1 < W) ufUnion(a, i + 1, 4 * (y * W + x + 1) + 3);                   // 右のマスの左
    if (y + 1 < H) ufUnion(a, i + 2, 4 * ((y + 1) * W + x));                     // 下のマスの上
  }
  let root = new Int32Array(4 * W * H); for (let t = 0; t < root.length; t++) root[t] = ufFind(a, t);
  return root;
}
function neighborsOf(m, t) {             // 幅優先探索のための「となりの三角」（ユニオン・ファインドとは別に書いた）
  let { W, H, bits } = m, c = Math.floor(t / 4), d = t % 4, x = c % W, y = Math.floor(c / W), out = [];
  let slash = bits[c] === 1, mate = slash ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d];
  out.push(4 * c + mate);
  if (d === 0 && y > 0) out.push(4 * (c - W) + 2);
  if (d === 2 && y < H - 1) out.push(4 * (c + W));
  if (d === 1 && x < W - 1) out.push(4 * (c + 1) + 3);
  if (d === 3 && x > 0) out.push(4 * (c - 1) + 1);
  return out;
}
function bfsComponents(m) {              // 幅優先の塗りつぶしで、通路に 0, 1, 2, … の番号
  let n = 4 * m.W * m.H, lab = new Int32Array(n).fill(-1), k = 0, q = new Int32Array(n);
  for (let s = 0; s < n; s++) {
    if (lab[s] >= 0) continue;
    let h = 0, tl = 0; q[tl++] = s; lab[s] = k;
    while (h < tl) { let t = q[h++]; for (let u of neighborsOf(m, t)) if (lab[u] < 0) { lab[u] = k; q[tl++] = u; } }
    k++;
  }
  return { lab, count: k };
}
function sizesOf(root) { let mp = new Map(); for (let r of root) mp.set(r, (mp.get(r) || 0) + 1); return mp; }
function remake6() {
  let cs = CSZ[csI], W = Math.floor(MW / cs), H = Math.floor(MH / cs);
  let m = makeMaze(seed6, W, H, pr6), root = ufComponents(m), sz = sizesOf(root);
  mz = { m, root, sz, cs };
  if (buf6) buf6.remove();
  buf6 = createGraphics(W * cs, H * cs); buf6.pixelDensity(1); buf6.background(...PANEL); buf6.noStroke();
  if (colorOn) for (let t = 0; t < root.length; t++) {
    let c = Math.floor(t / 4), d = t % 4, x = (c % W) * cs, y = Math.floor(c / W) * cs, s2 = sz.get(root[t]);
    buf6.fill(...PAL6[Math.min(PAL6.length - 1, Math.floor(Math.log2(s2 / 2) / 1.6))]);
    let cx = x + cs / 2, cy = y + cs / 2, cn = [[x, y], [x + cs, y], [x + cs, y + cs], [x, y + cs]];
    buf6.triangle(cx, cy, cn[d][0], cn[d][1], cn[(d + 1) % 4][0], cn[(d + 1) % 4][1]);
  }
  buf6.stroke(...INK); buf6.strokeWeight(Math.max(1.5, cs / 9)); buf6.strokeCap(ROUND);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (m.bits[y * W + x]) buf6.line(x * cs, (y + 1) * cs, (x + 1) * cs, y * cs); else buf6.line(x * cs, y * cs, (x + 1) * cs, (y + 1) * cs); }
}
function triAt(px, py) {                 // 画面の点 → 三角の番号（外なら −1）
  let { W, H } = mz.m, cs = mz.cs, x = Math.floor((px - MZX) / cs), y = Math.floor((py - MZY) / cs);
  if (x < 0 || y < 0 || x >= W || y >= H) return -1;
  let u = (px - MZX) / cs - x - 0.5, v = (py - MZY) / cs - y - 0.5;
  let d = Math.abs(u) > Math.abs(v) ? (u > 0 ? 1 : 3) : v > 0 ? 2 : 0;
  return 4 * (y * W + x) + d;
}

function draw() {
  paperBoard();
  hudTitle('1 行で描く迷路：各マスに「/」か「\\」を確率 p で置くだけ', '← → 確率 p　↑↓ マスの大きさ　C 色分け　マウス 通路を調べる　N 新しい種　S 画像を保存');
  let { W, H } = mz.m, cs = mz.cs;
  image(buf6, MZX, MZY);
  let t = triAt(mouseX, mouseY), hov = t >= 0 ? mz.root[t] : -1;
  if (hov >= 0) {                        // マウスの下の通路を赤い点で
    noStroke(); fill(...RED);
    for (let k = 0; k < mz.root.length; k++) if (mz.root[k] === hov) { let c = Math.floor(k / 4), d = k % 4, x = MZX + (c % W + 0.5) * cs + [0, 0.25, 0, -0.25][d] * cs, y = MZY + (Math.floor(c / W) + 0.5) * cs + [-0.25, 0, 0.25, 0][d] * cs; circle(x, y, Math.max(3, cs / 5)); }
  }
  // ---- 右：数とヒストグラム
  let rx = 800, sizes = [...mz.sz.values()], big = Math.max(...sizes), n = mz.root.length;
  memo('確率 p（「/」になる確率）= ' + fmtN(pr6, 2), rx, 140, RED, 20);
  memo(W + ' × ' + H + ' マス = 三角 ' + n + ' 個　種 ' + seed6, rx, 170, INK, 15);
  memo('通路の数 ' + sizes.length + '　いちばん大きい通路 ' + big + ' 三角（' + fmtN((100 * big) / n, 1) + '%）', rx, 196, INK, 15);
  memo(hov >= 0 ? 'マウスの下の通路：' + mz.sz.get(hov) + ' 三角（= ' + fmtN(mz.sz.get(hov) / 4, 2) + ' マス分）' : 'マウスを迷路の上に置くと、その通路を赤で示す', rx, 222, hov >= 0 ? RED : DIMC, 14);
  let nb = 10, cnt = new Array(nb).fill(0); for (let s2 of sizes) cnt[Math.min(nb - 1, Math.floor(Math.log2(s2 / 2)))]++;
  let g = { x: rx + 40, y: 280, w: 380, h: 220, x0: 0, x1: nb, y0: 0, y1: Math.max(...cnt) * 1.1 };
  plotAxes(g, '通路の大きさ（2 の何乗 × 2 三角）', '通路の数', [0, 2, 4, 6, 8, 10], [0, Math.round(g.y1 / 2), Math.round(g.y1)]);
  noStroke(); cnt.forEach((k, i) => { fill(...PAL6[Math.min(PAL6.length - 1, Math.floor(i / 1.6))]); rect(gX(g, i) + 2, gY(g, k), gX(g, i + 1) - gX(g, i) - 4, g.y + g.h - gY(g, k)); });
  memo('p = 0.5 で大きな通路はできにくく、p を 0 か 1 に近づけると', rx, 560, INK, 14);
  memo('斜めの長い通路が増える（p = 1 なら通路の数 = 横 + 縦 = ' + (W + H) + '）', rx, 582, INK, 14);
  memo('ユニオン・ファインド：「つなぐ」と「代表を探す」だけで、', rx, 620, DIMC, 13);
  memo('全部の通路を一度にまとめられる（幅優先の塗りつぶしと同じ答え）', rx, 640, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) pr6 = Math.min(1, Math.round(pr6 * 20 + 1) / 20);
  if (key === LEFT_ARROW) pr6 = Math.max(0, Math.round(pr6 * 20 - 1) / 20);
  if (key === UP_ARROW) csI = Math.min(CSZ.length - 1, csI + 1);
  if (key === DOWN_ARROW) csI = Math.max(0, csI - 1);
  if (key === 'c' || key === 'C') colorOn = !colorOn;
  if (key === 'n' || key === 'N') seed6++;
  if (key === 's' || key === 'S') { saveCanvas('maze_' + seed6, 'png'); return false; }
  remake6();
  return false;
}

// やってみよう
// 1. p を 0.5 → 0.8 → 1.0 と上げて、いちばん大きい通路の割合がどう変わるか見よう
// 2. マスを小さくする（↓）と、いちばん大きい通路の割合は？（マスの数が増えると「つながる」はどう変わる？）
// 3. 「/」「\」の代わりに、マスの中に四分円を 2 つ置く規則に変えてみよう（シリーズ 32 の 11 も見てみよう）
// 4. いちばん大きい通路だけを塗る、通路の大きさで線の太さを変える、など自分の色分けを考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okAll = true, tested = 0;
  for (let s of [1, 2, 3]) for (let p of [0.3, 0.5, 0.8]) {
    let m = makeMaze(s, 23, 17, p), root = ufComponents(m), bf = bfsComponents(m), mp = new Map(), mp2 = new Map();
    for (let t = 0; t < root.length; t++) {   // 代表 ↔ 番号 が 1 対 1 なら、同じ分け方
      if (mp.has(root[t]) && mp.get(root[t]) !== bf.lab[t]) okAll = false; mp.set(root[t], bf.lab[t]);
      if (mp2.has(bf.lab[t]) && mp2.get(bf.lab[t]) !== root[t]) okAll = false; mp2.set(bf.lab[t], root[t]);
    }
    if (mp.size !== bf.count || bf.count < 2) okAll = false;
    tested++;
  }
  check('ユニオン・ファインドの通路分け = 幅優先の塗りつぶし（3 つの種 × 3 つの p、どれも通路が 2 つ以上）', okAll && tested === 9);
  let m1 = makeMaze(1, 23, 17, 1), m0 = makeMaze(1, 23, 17, 0);
  check('全部「/」でも全部「\\」でも、通路の数 = 横 + 縦 = 40（閉じた式）', sizesOf(ufComponents(m1)).size === 40 && sizesOf(ufComponents(m0)).size === 40 && bfsComponents(m1).count === 40);
  let tot = 0; for (let v of sizesOf(ufComponents(makeMaze(5, 23, 17, 0.5))).values()) tot += v;
  check('通路の大きさを全部足すと、三角の数 4 × 23 × 17 にもどる', tot === 4 * 23 * 17);
  let hb = (s) => hashNums(Array.from(makeMaze(s, 30, 20, 0.5).bits));
  check('同じ種なら同じ迷路（指紋が同じ）、種を変えると違う迷路', hb(7) === hb(7) && hb(7) !== hb(8));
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
// ---- ユニオン・ファインド：「同じグループか」をすばやく調べる。つなぐ union、代表を探す find
function ufMake(n) { let a = new Int32Array(n); for (let i = 0; i < n; i++) a[i] = i; return a; }
function ufFind(a, i) { while (a[i] !== i) { a[i] = a[a[i]]; i = a[i]; } return i; }
function ufUnion(a, i, j) { i = ufFind(a, i); j = ufFind(a, j); if (i !== j) { if (i < j) a[j] = i; else a[i] = j; } }   // 小さい番号を代表に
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
