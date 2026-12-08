// ============================================
// 02 拡散律速凝集（DLA）─ ふらふら歩く粒子を、かたまりのすぐ外の円から 1 つずつ放す。
// かたまりのとなりに来たら、その場でくっつく。出っぱった先ほど粒子に出会いやすいので、先がさらに伸びて、サンゴや雷のような枝になる。
// 粘り（くっつく確率）を下げると、粒子はすき間の奥まで入りこみ、枝が太く、こみあった形になる
// ↑↓ 粘り / ← → 速さ（1 コマの歩数）/ スペース 一時停止 / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const NG = 400;                           // ★ マス目の大きさ（NG × NG）
const CAP2 = 16000;                       // ★ 粒の数の上限（ここで育つのを止める）
const STICKS = [1, 0.5, 0.2, 0.05];       // ★ 粘りの候補（となりに来たときにくっつく確率）
const BUDGETS = [5000, 20000, 60000, 150000];   // ★ 1 コマに歩かせる歩数の候補
let stickI = 0, budI = 1, seed2 = 1, dla2 = null, img2 = null, paused2 = false, hist2 = [], mass2 = NaN;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  regrow();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function regrow() {
  dla2 = makeDla(NG, seed2, STICKS[stickI], CAP2); hist2 = []; mass2 = NaN;
  img2 = createImage(NG, NG); img2.loadPixels();
  for (let i = 0; i < NG * NG; i++) { img2.pixels[i * 4] = PANEL[0]; img2.pixels[i * 4 + 1] = PANEL[1]; img2.pixels[i * 4 + 2] = PANEL[2]; img2.pixels[i * 4 + 3] = 255; }
  paintCell(dla2.c, dla2.c, 0); img2.updatePixels();
}
function ageCol(k) { let t = Math.sqrt(k / CAP2); return t < 0.5 ? mixCol(INK, CORAL, t * 2) : mixCol(CORAL, LEAF, (t - 0.5) * 2); }   // 早くくっついた粒ほど濃い色
function paintCell(x, y, k) { let c = ageCol(k), q = (y * NG + x) * 4; img2.pixels[q] = c[0]; img2.pixels[q + 1] = c[1]; img2.pixels[q + 2] = c[2]; }

function draw() {
  paperBoard();
  hudTitle('拡散律速凝集（DLA）：歩く粒子が、かたまりに触れたところでくっつく', '↑↓ 粘り（くっつく確率）　← → 速さ　スペース 一時停止　N 新しい種　R 最初から　S 画像を保存');
  if (!paused2 && !dla2.done) {
    let got = dlaRun(dla2, BUDGETS[budI]);
    for (let [x, y, k] of got) paintCell(x, y, k);
    if (got.length) img2.updatePixels();
    if (got.length) hist2.push([dla2.count, Math.sqrt(dla2.sr2 / dla2.count)]);   // 粒の数と回転半径（中心からの距離の 2 乗平均の平方根）
    if (hist2.length > 1500) hist2 = hist2.filter((q, i) => i % 2 === 0);
  }
  let S = Math.min(height - 130, 660), ox = 40, oy = 100;
  noStroke(); fill(...PANEL); rect(ox, oy, S, S, 6);
  noSmooth(); image(img2, ox, oy, S, S); smooth();
  if (dla2.walking && !dla2.done) { let k = S / NG; noFill(); stroke(...SLATE, 120); strokeWeight(1); circle(ox + dla2.c * k, oy + dla2.c * k, 2 * (dla2.rmax + 5) * k); noStroke(); fill(...SLATE); circle(ox + (dla2.wx + 0.5) * k, oy + (dla2.wy + 0.5) * k, 5); }
  // ---- 右：数字とグラフ
  let rx = ox + S + 40, rw = width - rx - 30;
  panelBox(rx, oy, rw, 190);
  note('粒の数 ' + dla2.count + ' / ' + CAP2 + (dla2.done ? '　（上限か端に届いたので止まった）' : ''), rx + 16, oy + 30, INK, 16);
  note('かたまりの半径 ' + fmtN(dla2.rmax, 1) + ' マス　歩いた歩数 ' + dla2.steps.toLocaleString(), rx + 16, oy + 58, INK, 15);
  note('粘り ' + STICKS[stickI] + '（となりに来たとき、この確率でくっつく）', rx + 16, oy + 86, CORAL, 15);
  note('速さ 1 コマ ' + BUDGETS[budI].toLocaleString() + ' 歩　種 ' + seed2 + (paused2 ? '　一時停止中' : ''), rx + 16, oy + 114, DIMC, 14);
  note('灰青の円 = 粒子を放す円。遠くへ行った粒子は消して放し直す', rx + 16, oy + 142, DIMC, 13);
  note('色：早くくっついた粒 = こげ茶 → サンゴ → 緑 = 最近の粒', rx + 16, oy + 166, DIMC, 13);
  // 粒の数 N と回転半径 Rg の関係：N ∝ Rg^D。log–log の傾き D がフラクタル次元の目安
  let g = { x: rx + 50, y: oy + 250, w: rw - 70, h: S - 340, x0: Math.log(2), x1: Math.log(NG / 3), y0: 0, y1: Math.log(CAP2) };
  if (g.h > 120) {
    plotAxes(g, 'log 回転半径 Rg', 'log 粒の数 N', [1, 2, 3, 4], [0, 2, 4, 6, 8]);
    let pts = hist2.filter((q) => q[1] >= 2).map((q) => [Math.log(q[1]), Math.log(q[0])]);
    stroke(...CORAL); strokeWeight(2.5); polyline(pts.map((q) => [gX(g, q[0]), gY(g, q[1])]));
    stroke(...DIMC); strokeWeight(1); for (let D of [1, 2]) { let x0 = Math.log(3), y0 = Math.log(8); line(gX(g, x0), gY(g, y0), gX(g, x0 + 2.5), gY(g, y0 + 2.5 * D)); }
    if (frameCount % 30 === 1 || dla2.done && mass2 !== mass2) mass2 = massDim(dla2);
    note('細い線 = 傾き 1 と 2。今のかたまりの次元 D ≈ ' + fmtN(mass2, 2), g.x - 40, g.y + g.h + 52, INK, 14);
    note('（半径 r の円に入る粒の数 ∝ r^D で測った。くわしくは 03 で）', g.x - 40, g.y + g.h + 72, DIMC, 13);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { stickI = Math.max(0, stickI - 1); regrow(); }
  if (key === DOWN_ARROW) { stickI = Math.min(STICKS.length - 1, stickI + 1); regrow(); }
  if (key === RIGHT_ARROW) budI = Math.min(BUDGETS.length - 1, budI + 1);
  if (key === LEFT_ARROW) budI = Math.max(0, budI - 1);
  if (key === ' ') paused2 = !paused2;
  if (key === 'n' || key === 'N') { seed2++; regrow(); }
  if (key === 'r' || key === 'R') regrow();
  if (key === 's' || key === 'S') saveCanvas('dla', 'png');
  return false;
}

// やってみよう
// 1. 粘りを 1 → 0.05 にしてくらべよう。枝の太さ、すき間の多さはどう変わる？
// 2. 右のグラフの傾き D を、粘りごとに読もう（03 で、ボックスカウントでも測る）
// 3. dlaLaunch の放す円の半径（rmax + 5）を、もっと大きくすると？（形は同じ、遅くなるだけ？）
// 4. まん中の 1 粒のかわりに、下の端に横一列の粒を置くと、森のような形が育つ（makeDla を書きかえる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeDla(161, 7, 1, 700), b = makeDla(161, 7, 1, 700), c = makeDla(161, 8, 1, 700);
  for (let s of [a, b, c]) while (!s.done) dlaRun(s, 100000);
  check('同じ種 → 埋まったマスのハッシュ（整数）が同じ', occHash(a.occ) === occHash(b.occ));
  check('ちがう種 → ちがう形（ハッシュがちがう）', occHash(a.occ) !== occHash(c.occ));
  let full = (s) => floodCount(s.occ, s.N, s.c * s.N + s.c) === s.count && s.count >= 700;
  check('かたまりは上下左右でつながっている（まん中から塗りつぶすと 700 粒すべてに届く）', full(a));
  let adj = (s) => { for (let k = 1; k < s.count; k++) { let x = s.xs[k], y = s.ys[k], i = y * s.N + x, o = s.occ; if (![i - 1, i + 1, i - s.N, i + s.N].some((j) => o[j] >= 0 && o[j] < k)) return false; } return s.count > 1; };
  check('どの粒も、くっついた瞬間に、先にあった粒のとなりにいた（くっついた順番で確かめる）', adj(a));
  let d = makeDla(161, 3, 0.2, 500); while (!d.done) dlaRun(d, 100000);
  check('粘り 0.2 でも、つながっていて、どの粒も先の粒のとなり（500 粒）', d.count >= 500 && floodCount(d.occ, d.N, d.c * d.N + d.c) === d.count && adj(d));
  let rm = 0; for (let k = 0; k < a.count; k++) rm = Math.max(rm, Math.hypot(a.xs[k] - a.c, a.ys[k] - a.c));
  check('記録した半径 = 粒をすべて調べた中心からのいちばん遠い距離', near(rm, a.rmax, 1e-12) && rm > 5);
  reportSelfTest();
}

// ==================================================
// ここから下は「育てる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（標本箱：あたたかいクリーム色の台紙に、こげ茶の文字。サンゴ色（明るめ）と葉の緑（暗め）で明るさを変える）
const BG = [244, 238, 224];              // 台紙（クリーム色）
const INK = [62, 44, 32];                // 文字（こげ茶）
const CORAL = [222, 104, 80], LEAF = [58, 122, 68], OCHRE = [196, 146, 58], SLATE = [78, 110, 140], PLUM = [140, 84, 120];
const DIMC = [128, 108, 90], PANEL = [250, 246, 236], LINEC = [204, 190, 168], GRIDC = [235, 227, 210];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function paperBoard() {                 // クリーム色の台紙にうすい方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.pixelDensity(1); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 32) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 32) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function hashInts(h, v) { return Math.imul((h ^ (v | 0)) >>> 0, 16777619) >>> 0; }   // 整数を 1 つずつ混ぜるハッシュ（FNV 風）
function hashStart() { return 2166136261; }
function q6(v) { return Math.round(v * 1e6); }   // 小数は 1e-6 に丸めてからハッシュに入れる
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ形が育つ）。r = { s } を 1 つずつ持てば、いくつ育てても混ざらない
function makeRng(s) { return { s: (s >>> 0) || 1 }; }
function rndOf(r) {                    // 0〜1 の一様乱数（mulberry32）
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndIntOf(r, n) { return Math.min(n - 1, Math.floor(rndOf(r) * n)); }
function rndRangeOf(r, a, b) { return a + (b - a) * rndOf(r); }
// ---- マス目の上で育てる道具（N × N のマス。番号 i = y·N + x）
function makeDla(N, sd, stick, cap) {   // 拡散律速凝集：まん中に 1 粒。歩く粒子を円から放し、かたまりのとなりに来たらくっつく
  let st = { N, r: makeRng(sd), stick: stick === undefined ? 1 : stick, cap: cap || 1e9, occ: new Int32Array(N * N).fill(-1), count: 0, rmax: 0, c: N >> 1, wx: 0, wy: 0, walking: false, done: false, steps: 0, xs: [], ys: [], sr2: 0 };
  dlaStickAt(st, st.c, st.c); return st;
}
function dlaStickAt(st, x, y) {
  st.occ[y * st.N + x] = st.count; st.count++; st.xs.push(x); st.ys.push(y);
  st.rmax = Math.max(st.rmax, Math.hypot(x - st.c, y - st.c)); st.sr2 += (x - st.c) ** 2 + (y - st.c) ** 2;   // sr2：中心からの距離の 2 乗の合計（回転半径に使う）
  if (st.count >= st.cap || st.rmax >= st.N / 2 - 12) st.done = true;     // ★ 上限：粒の数か、かたまりの大きさ
}
function dlaTouch(st, x, y) {           // 上下左右のどれかがかたまりか
  let N = st.N, o = st.occ, i = y * N + x;
  return o[i - 1] >= 0 || o[i + 1] >= 0 || o[i - N] >= 0 || o[i + N] >= 0;
}
function dlaLaunch(st) {                // かたまりのすぐ外の円の上から放す
  let a = rndOf(st.r) * 2 * Math.PI, R0 = st.rmax + 5;
  st.wx = st.c + Math.round(R0 * Math.cos(a)); st.wy = st.c + Math.round(R0 * Math.sin(a)); st.walking = true;
}
function dlaRun(st, budget) {           // 歩数 budget だけ進める → このあいだにくっついた粒 [[x, y, 番号], …]
  let out = [], N = st.N, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  while (budget-- > 0 && !st.done) {
    if (!st.walking) dlaLaunch(st);
    let dx = st.wx - st.c, dy = st.wy - st.c, r = Math.hypot(dx, dy), kill = Math.min(st.N / 2 - 3, st.rmax * 2 + 30);
    st.steps++;
    if (r > kill) { st.walking = false; continue; }                       // 遠くへ行きすぎた粒は消して、放し直す
    if (r > st.rmax + 8) {                                                 // かたまりから遠いときは大またで（まだ当たらない距離だけ）
      let j = Math.floor(r - st.rmax - 6), a = rndOf(st.r) * 2 * Math.PI;
      st.wx = clampv(Math.round(st.wx + j * Math.cos(a)), 2, N - 3); st.wy = clampv(Math.round(st.wy + j * Math.sin(a)), 2, N - 3); continue;
    }
    let k = rndIntOf(st.r, 4), nx = st.wx + DX[k], ny = st.wy + DY[k];
    if (nx < 1 || ny < 1 || nx > N - 2 || ny > N - 2) { st.walking = false; continue; }
    if (st.occ[ny * N + nx] >= 0) continue;                              // かたまりの上には乗らない
    st.wx = nx; st.wy = ny;
    if (dlaTouch(st, nx, ny) && (st.stick >= 1 || rndOf(st.r) < st.stick)) {   // となりに来た → 粘り stick の確率でくっつく
      dlaStickAt(st, nx, ny); out.push([nx, ny, st.count - 1]); st.walking = false;
    }
  }
  return out;
}
function occHash(occ) { let h = hashStart(); for (let i = 0; i < occ.length; i++) if (occ[i] >= 0) { h = hashInts(h, i); h = hashInts(h, occ[i]); } return h; }   // 埋まったマス（−1 でない）だけ
function makeEden(N, sd, cap) {        // エデン成長：かたまりの縁（となりの空きマス）から 1 つ選んで埋める
  let st = { N, r: makeRng(sd), cap: cap || 1e9, occ: new Int32Array(N * N).fill(-1), count: 0, front: [], inF: new Uint8Array(N * N), done: false };
  edenFill(st, (N >> 1) * N + (N >> 1)); return st;
}
function edenFill(st, i) {
  let N = st.N; st.occ[i] = st.count++;
  for (let j of [i - 1, i + 1, i - N, i + N]) {
    let x = j % N, y = (j / N) | 0;
    if (x < 1 || y < 1 || x > N - 2 || y > N - 2 || st.occ[j] >= 0 || st.inF[j]) continue;
    st.inF[j] = 1; st.front.push(j);
  }
  if (st.count >= st.cap || !st.front.length) st.done = true;
}
function edenStep(st) {                 // 縁のマスを 1 つ（どれも同じ確率で）選んで埋める
  if (st.done) return -1;
  let k = rndIntOf(st.r, st.front.length), i = st.front[k];
  st.front[k] = st.front[st.front.length - 1]; st.front.pop(); st.inF[i] = 0;
  edenFill(st, i); return i;
}
function floodCount(occ, N, start) {    // start から上下左右に、埋まったマスだけをたどって届く数
  if (occ[start] < 0) return 0;
  let seen = new Uint8Array(N * N), stk = [start], c = 0; seen[start] = 1;
  while (stk.length) {
    let i = stk.pop(); c++;
    for (let j of [i - 1, i + 1, i - N, i + N]) if (j >= 0 && j < N * N && !seen[j] && occ[j] >= 0 && Math.abs((j % N) - (i % N)) <= 1) { seen[j] = 1; stk.push(j); }
  }
  return c;
}
function boxCount(isOn, x0, y0, L, s) {   // 一辺 L の正方形を一辺 s の箱に分け、1 マスでも入っている箱の数
  let n = 0;
  for (let by = 0; by < L; by += s) for (let bx = 0; bx < L; bx += s) {
    let hit = false;
    for (let y = by; y < by + s && !hit; y++) for (let x = bx; x < bx + s; x++) if (isOn(x0 + x, y0 + y)) { hit = true; break; }
    if (hit) n++;
  }
  return n;
}
function lineFit(xs, ys) {              // 最小二乗の直線 y = a + b·x
  let n = xs.length, mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += xs[i] / n; my += ys[i] / n; }
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  let b = sxx > 0 ? sxy / sxx : 0; return { a: my - b * mx, b };
}
function boxDim(isOn, x0, y0, L, sizes) {   // ボックスカウント次元：log(箱の数) と log(1/s) の直線の傾き
  let lx = [], ly = [], cnt = [];
  for (let s of sizes) { let n = boxCount(isOn, x0, y0, L, s); cnt.push(n); lx.push(Math.log(1 / s)); ly.push(Math.log(Math.max(1, n))); }
  return { dim: lineFit(lx, ly).b, lx, ly, cnt };
}
function massDim(st) {                  // 質量–半径の次元：中心から半径 r の円に入る粒の数 ∝ r^D。r = 4 から rmax/2 まで 1.25 倍ずつ
  let lx = [], ly = [], d2 = st.xs.map((x, k) => (x - st.c) ** 2 + (st.ys[k] - st.c) ** 2).sort((a, b) => a - b), j = 0;
  for (let r = 4; r <= st.rmax * 0.5; r *= 1.25) { while (j < d2.length && d2[j] <= r * r) j++; lx.push(Math.log(r)); ly.push(Math.log(j)); }
  return lx.length >= 3 ? lineFit(lx, ly).b : NaN;
}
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
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
