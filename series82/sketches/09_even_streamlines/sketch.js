// ============================================
// 09 間隔をそろえた流線 ─ 07 の流れ場に沿って線（流線）を伸ばすが、ほかの線に d_test より近づいたらそこで止める。
// 線が 1 本できたら、その横 d_sep の所に次の線の出発点の候補を置き、ほかの線から d_sep 以上離れていれば、そこから次の線を伸ばす。
// これをくり返すと、すき間なく、でも重ならずに、等間隔の線で画面がうまる（版画や等高線の地図のような絵）
// ↑↓ 線の間隔 d_sep / ← → ノイズの細かさ / T 止める近さ d_test の割合 / スペース 描きなおす / N 新しい種 / S 画面を保存
// ============================================

const SEPS9 = [6, 9, 14, 22];              // ★ 線の間隔 d_sep の候補（画素）
const SCALES9 = [0.002, 0.004, 0.007];     // ★ ノイズの細かさ
const RATIOS9 = [0.3, 0.5, 0.8];           // ★ d_test = d_sep × これ（小さいほど線どうしが近づける）
const MAXLEN9 = 1500;                      // ★ 1 本の線のいちばん多い点の数（片側）
let seed9 = 1, sepI9 = 1, scI9 = 1, rI9 = 1, st9 = null, art9 = null, area9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart9(); }
function dirAt(x, y, sc) { let a = fbm2(x * sc, y * sc, 3, 2, 0.5) * 2 * Math.PI * 1.5; return [Math.cos(a), Math.sin(a)]; }
function slNew(w, h, dsep, ratio, sc) {
  let st = { w, h, dsep, dtest: dsep * ratio, ds: Math.max(1, dsep * 0.2), sc, cs: dsep, gw: Math.ceil(w / dsep), gh: Math.ceil(h / dsep), cells: [], lines: [], queue: [], qi: 0, fresh: [] };
  for (let i = 0; i < st.gw * st.gh; i++) st.cells.push([]);
  st.queue.push([rnd() * w, rnd() * h]);
  st.K = Math.ceil((2 * st.dtest) / st.ds) + 2;   // 自分の線の、道のりで近い点は数えない
  return st;
}
function slFar(st, x, y, d, id, idx) {     // (x, y) から距離 d 以内に「ほかの点」がないか。自分の線の道のりで近い点（K 個以内）は除く
  let r = Math.ceil(d / st.cs), gx = Math.floor(x / st.cs), gy = Math.floor(y / st.cs);
  for (let Y = Math.max(0, gy - r); Y <= Math.min(st.gh - 1, gy + r); Y++) for (let X = Math.max(0, gx - r); X <= Math.min(st.gw - 1, gx + r); X++)
    for (let p of st.cells[Y * st.gw + X]) { if (p[2] === id && Math.abs(p[3] - idx) <= st.K) continue; if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < d * d) return false; }
  return true;
}
function slPut(st, x, y, id, idx) { st.cells[Math.min(st.gh - 1, Math.floor(y / st.cs)) * st.gw + Math.min(st.gw - 1, Math.floor(x / st.cs))].push([x, y, id, idx]); }
function slTrace(st, sx, sy) {             // 出発点から前と後ろへ伸ばす（中点法）。止まる：枠の外、ほかの線に d_test より近い、長すぎ
  let id = st.lines.length;
  if (!(sx >= 0 && sy >= 0 && sx < st.w && sy < st.h) || !slFar(st, sx, sy, st.dsep, id, 0)) return null;
  let fw = [[sx, sy, 0]], bw = []; slPut(st, sx, sy, id, 0);
  for (let dir of [1, -1]) {
    let x = sx, y = sy, arr = dir > 0 ? fw : bw;
    for (let k = 1; k <= MAXLEN9; k++) {
      let d1 = dirAt(x, y, st.sc), mx = x + dir * 0.5 * st.ds * d1[0], my = y + dir * 0.5 * st.ds * d1[1], d2 = dirAt(mx, my, st.sc);
      let nx = x + dir * st.ds * d2[0], ny = y + dir * st.ds * d2[1], idx = dir * k;
      if (!(nx >= 0 && ny >= 0 && nx < st.w && ny < st.h) || !slFar(st, nx, ny, st.dtest, id, idx)) break;
      arr.push([nx, ny, idx]); slPut(st, nx, ny, id, idx); x = nx; y = ny;
    }
  }
  let pts = bw.reverse().concat(fw);
  st.lines.push(pts); st.fresh.push(pts);
  for (let i = 1; i < pts.length - 1; i += 2) {   // 横 d_sep の所に、次の線の出発点の候補
    let tx = pts[i + 1][0] - pts[i - 1][0], ty = pts[i + 1][1] - pts[i - 1][1], L = Math.hypot(tx, ty) || 1;
    st.queue.push([pts[i][0] - (ty / L) * st.dsep, pts[i][1] + (tx / L) * st.dsep], [pts[i][0] + (ty / L) * st.dsep, pts[i][1] - (tx / L) * st.dsep]);
  }
  return pts;
}
function slRun(st, ms) {                   // 時間のある限り、候補から線を伸ばす。候補がなくなったら終わり（false）
  let t0 = performance.now();
  while (st.qi < st.queue.length && performance.now() - t0 < ms) { let q = st.queue[st.qi++]; slTrace(st, q[0], q[1]); }
  return st.qi < st.queue.length;
}
function restart9() {
  area9 = { x: 40, y: 96, w: Math.max(200, width - 360), h: Math.max(200, height - 150) };
  if (art9) art9.remove(); art9 = createGraphics(area9.w, area9.h); art9.pixelDensity(1); art9.background(...PANEL);
  nzSeed(seed9); seedRng(seed9); st9 = slNew(area9.w, area9.h, SEPS9[sepI9], RATIOS9[rI9], SCALES9[scI9]);
}
function inkLine(ctx, pts, base) {         // 両はしが細く、まん中が太い線（版画のような）
  let n = pts.length; if (n < 2) return;
  for (let i = 1; i < n; i++) { let t = i / (n - 1), w = base * (0.25 + 0.75 * Math.sin(Math.PI * t)); ctx.lineWidth = Math.max(0.4, w); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
}

function draw() {
  background(...BG);
  hudTitle('間隔をそろえた流線：ほかの線に近づいたら止め、横に次の線を置く', '↑↓ 線の間隔 d_sep　← → ノイズの細かさ　T 止める近さ d_test の割合　スペース 描きなおす　N 新しい種　S 画面を保存');
  let busy = slRun(st9, 9), ctx = art9.drawingContext;
  ctx.strokeStyle = 'rgb(' + INK.join(',') + ')'; ctx.lineCap = 'round';
  for (let pts of st9.fresh) inkLine(ctx, pts, Math.min(3.2, st9.dsep * 0.28));
  st9.fresh = [];
  image(art9, area9.x, area9.y); frameBox(area9.x, area9.y, area9.w, area9.h);
  let rx = area9.x + area9.w + 24, np = 0; for (let l of st9.lines) np += l.length;
  panelBox(rx, area9.y, width - rx - 30, 330);
  note('線 ' + st9.lines.length + ' 本、点 ' + np + ' 個', rx + 16, area9.y + 32, INK, 17);
  note(busy ? '描いている…（候補 ' + (st9.queue.length - st9.qi) + ' 個）' : '描き終わり', rx + 16, area9.y + 58, busy ? RUST : MOSS, 14);
  note('d_sep（線の間隔）= ' + st9.dsep + ' 画素', rx + 16, area9.y + 90, INK, 14);
  note('d_test（止める近さ）= ' + fmtN(st9.dtest, 1) + ' 画素', rx + 16, area9.y + 114, INK, 14);
  note('1 歩 = ' + fmtN(st9.ds, 1) + ' 画素　ノイズ ' + st9.sc, rx + 16, area9.y + 138, INK, 14);
  note('① 線を前後に伸ばす', rx + 16, area9.y + 176, DIMC, 13);
  note('② ほかの線に d_test より近づいたら止める', rx + 16, area9.y + 198, DIMC, 13);
  note('③ 線の横 d_sep に次の出発点の候補', rx + 16, area9.y + 220, DIMC, 13);
  note('④ ほかの線から d_sep 以上離れていれば', rx + 16, area9.y + 242, DIMC, 13);
  note('　 そこから次の線（①へ）', rx + 16, area9.y + 264, DIMC, 13);
  note('近さは背景の格子（1 マス d_sep）で調べる', rx + 16, area9.y + 296, DIMC, 12);
  note('種 ' + seed9, rx + 16, area9.y + 318, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { sepI9 = Math.min(SEPS9.length - 1, sepI9 + 1); restart9(); }
  if (key === DOWN_ARROW) { sepI9 = Math.max(0, sepI9 - 1); restart9(); }
  if (key === RIGHT_ARROW) { scI9 = Math.min(SCALES9.length - 1, scI9 + 1); restart9(); }
  if (key === LEFT_ARROW) { scI9 = Math.max(0, scI9 - 1); restart9(); }
  if (key === 't' || key === 'T') { rI9 = (rI9 + 1) % RATIOS9.length; restart9(); }
  if (key === ' ') restart9();
  if (key === 'n' || key === 'N') { seed9++; restart9(); }
  if (key === 's' || key === 'S') saveCanvas('even_streamlines', 'png');
  return false;
}

// やってみよう
// 1. ↑↓ で線の間隔を変えよう。いちばん細かいと、何に見える？（木版画？ 指紋？ 等高線？）
// 2. T で d_test の割合を 0.3 → 0.8 にすると、線の長さと本数はどう変わる？
// 3. inkLine の太さの決め方を、ノイズの値で変えるようにしてみよう
// 4. 07 の粒子の線とくらべて、どちらが「整った」絵に見える？ なぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  nzSeed(101); seedRng(101); let st = slNew(300, 200, 12, 0.5, 0.006);
  while (slRun(st, 1000)) {}
  let pts = []; st.lines.forEach((l, id) => l.forEach((p) => pts.push([p[0], p[1], id, p[2]])));
  let minOther = Infinity, minSelf = Infinity, stepOk = true;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    let d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    if (pts[i][2] !== pts[j][2]) minOther = Math.min(minOther, d); else if (Math.abs(pts[i][3] - pts[j][3]) > st.K) minSelf = Math.min(minSelf, d);
  }
  for (let l of st.lines) for (let i = 1; i < l.length; i++) if (!near(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), st.ds, 1e-9)) stepOk = false;
  check('ちがう線の点どうしは、総当たりで全部 d_test（' + st.dtest + '）以上離れている（線 ' + st.lines.length + ' 本、点 ' + pts.length + ' 個）', minOther >= st.dtest - 1e-9 && st.lines.length > 10);
  check('同じ線でも、道のりで離れた点どうしは d_test 以上（渦に巻きこまれない）', minSelf >= st.dtest - 1e-9);
  check('線の 1 歩はいつも ' + st.ds + ' 画素（中点法で向きだけ使う）', stepOk && pts.length > 1000);
  let inside = pts.every((p) => p[0] >= 0 && p[1] >= 0 && p[0] < 300 && p[1] < 200);
  check('点は全部 枠の中', inside);
  let run = (sd) => { nzSeed(sd); seedRng(sd); let s = slNew(200, 140, 14, 0.5, 0.006); while (slRun(s, 1000)) {} let a = []; for (let l of s.lines) for (let p of l) a.push(p[0], p[1]); return hashNums(a); };
  let h1 = run(5), h2 = run(5), h3 = run(6);
  check('同じ種 → 線の点の指紋が同じ、ちがう種 → ちがう', h1 === h2 && h1 !== h3);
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
