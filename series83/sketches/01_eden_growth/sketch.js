// ============================================
// 01 エデン成長 ─ いちばん簡単な「くっついて育つ」規則：かたまりの縁（となりの空きマス）から 1 つを同じ確率で選んで埋める。
// これをくり返すだけで、かたまりはまるく育つ。縁はでこぼこだが、穴はできない。
// 縁のマスの数（周の長さ）は面積の平方根にほぼ比例する（まるい形なら 周 ∝ √面積）
// ↑↓ 選ばれる回数 m（ノイズ減らし）/ ← → 速さ / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const NE = 200;                           // ★ マス目の大きさ（NE × NE）
const MS = [1, 2, 4, 8];                  // ★ 縁のマスが「m 回選ばれたら」埋まる（1 = ふつうのエデン成長）
const SPEEDS = [10, 60, 250, 1000];       // ★ 1 コマに選ぶ回数の候補
let mI = 0, spI = 1, seed1 = 1, ed1 = null, img1 = null, hits1 = null, hist1 = [];

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart1();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart1() {
  ed1 = makeEden(NE, seed1); hits1 = new Uint8Array(NE * NE); hist1 = [];
  img1 = createImage(NE, NE); img1.loadPixels();
  for (let i = 0; i < NE * NE; i++) img1.pixels.set([PANEL[0], PANEL[1], PANEL[2], 255], i * 4);
  paint1((NE >> 1) * NE + (NE >> 1), 0); img1.updatePixels();
}
function paint1(i, k) { let t = Math.sqrt(k / (NE * NE * 0.7)), c = t < 0.5 ? mixCol(INK, CORAL, t * 2) : mixCol(CORAL, OCHRE, t * 2 - 1); img1.pixels.set([c[0], c[1], c[2], 255], i * 4); }   // 育った時期で色を変える（早い = こげ茶 → サンゴ → 黄土 = 最近）
function edenStepM(st, m, hits) {         // m 回選ばれた縁のマスだけを埋める（m = 1 なら edenStep と同じ）
  if (st.done) return -1;
  let k = rndIntOf(st.r, st.front.length), i = st.front[k];
  if (++hits[i] < m) return -2;
  st.front[k] = st.front[st.front.length - 1]; st.front.pop(); st.inF[i] = 0; edenFill(st, i); return i;
}
function nearEdge(i) { let x = i % NE, y = (i / NE) | 0; return x < 4 || y < 4 || x > NE - 5 || y > NE - 5; }

function draw() {
  paperBoard();
  hudTitle('エデン成長：かたまりの縁のどこかに、1 つずつマスを足す', '↑↓ 選ばれる回数 m（ノイズ減らし）　← → 速さ　N 新しい種　R 最初から　S 画像を保存');
  let ch = false;
  for (let k = 0; k < SPEEDS[spI] && !ed1.done; k++) { let i = edenStepM(ed1, MS[mI], hits1); if (i >= 0) { paint1(i, ed1.count - 1); ch = true; if (nearEdge(i)) ed1.done = true; } }
  if (ch) { img1.updatePixels(); hist1.push([ed1.count, ed1.front.length]); if (hist1.length > 1200) hist1 = hist1.filter((q, i) => i % 2 === 0); }
  let S = Math.min(height - 130, 660), ox = 40, oy = 100;
  noStroke(); fill(...PANEL); rect(ox, oy, S, S, 6); noSmooth(); image(img1, ox, oy, S, S); smooth();
  let k = S / NE; noStroke(); fill(...SLATE); for (let j = 0; j < ed1.front.length; j += 1) { let i = ed1.front[j]; rect(ox + (i % NE) * k, oy + ((i / NE) | 0) * k, k, k); }
  // ---- 右：数字とグラフ
  let rx = ox + S + 40, rw = width - rx - 30, A = ed1.count, P = ed1.front.length;
  panelBox(rx, oy, rw, 170);
  note('面積（埋まったマス）A = ' + A + (ed1.done ? '　（端に近づいたので止まった）' : ''), rx + 16, oy + 30, INK, 16);
  note('縁のマス（周の長さ）P = ' + P, rx + 16, oy + 56, SLATE, 16);
  note('P ÷ √A = ' + fmtN(P / Math.sqrt(A), 2) + '（まるい形なら、ほぼ一定になる）', rx + 16, oy + 84, INK, 15);
  note('m = ' + MS[mI] + '：縁のマスは ' + MS[mI] + ' 回選ばれたら埋まる' + (MS[mI] > 1 ? '（でこぼこが減り、マス目の向きが見えてくる）' : ''), rx + 16, oy + 112, CORAL, 14);
  note('種 ' + seed1 + '　色 = 育った時期（こげ茶 → サンゴ → 黄土）　灰青 = 今の縁のマス', rx + 16, oy + 140, DIMC, 13);
  let g = { x: rx + 50, y: oy + 230, w: rw - 70, h: S - 300, x0: 0, x1: Math.sqrt(NE * NE * 0.72), y0: 0, y1: 1500 };
  if (g.h > 120) {
    plotAxes(g, '√面積 √A', '縁のマスの数 P', [0, 50, 100, 150], [0, 500, 1000, 1500]);
    stroke(...SLATE); strokeWeight(2.5); polyline(hist1.map((q) => [gX(g, Math.sqrt(q[0])), gY(g, q[1])]));
    stroke(...DIMC); strokeWeight(1); line(gX(g, 0), gY(g, 0), gX(g, 150), gY(g, 150 * 2 * Math.sqrt(Math.PI)));
    note('細い線 = なめらかな円の周 2√π·√A（マス目の縁はこれより長い）', g.x, g.y + g.h + 56, DIMC, 13);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { mI = Math.min(MS.length - 1, mI + 1); restart1(); }
  if (key === DOWN_ARROW) { mI = Math.max(0, mI - 1); restart1(); }
  if (key === RIGHT_ARROW) spI = Math.min(SPEEDS.length - 1, spI + 1);
  if (key === LEFT_ARROW) spI = Math.max(0, spI - 1);
  if (key === 'n' || key === 'N') { seed1++; restart1(); }
  if (key === 'r' || key === 'R') restart1();
  if (key === 's' || key === 'S') saveCanvas('eden', 'png');
  return false;
}

// やってみよう
// 1. m を 1 → 8 にしてくらべよう。形がひし形っぽくなるのはなぜ？（マス目の上下左右だけで育つから）
// 2. P ÷ √A は育つにつれてどうなる？ 02 の DLA だと同じ量はどうなりそう？
// 3. edenFill で、上下左右に加えて斜めのマスも縁にすると、形はどう変わる？
// 4. まん中の 1 マスのかわりに、2 か所から育てると、ぶつかったところはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let grow = (sd, n) => { let s = makeEden(121, sd, n); while (!s.done) edenStep(s); return s; };
  let a = grow(4, 3000), b = grow(4, 3000), c = grow(5, 3000);
  check('同じ種 → 同じ形（埋まったマスのハッシュ）、ちがう種 → ちがう形', occHash(a.occ) === occHash(b.occ) && occHash(a.occ) !== occHash(c.occ));
  check('3000 回埋めると、面積はちょうど 3000（1 回に 1 マスずつ）', a.count === 3000);
  check('かたまりは上下左右でつながっている（塗りつぶすと 3000 マスすべてに届く）', floodCount(a.occ, a.N, 60 * 121 + 60) === 3000);
  let N = a.N, okF = true, nb = 0, inList = new Uint8Array(N * N);
  for (let i of a.front) { if (inList[i]) okF = false; inList[i] = 1; }
  for (let i = 0; i < N * N; i++) {       // 縁のリスト = 「空いていて、上下左右のどれかが埋まっているマス」を総当たりで数えたもの
    let x = i % N, y = (i / N) | 0; if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue;
    let isF = a.occ[i] < 0 && (a.occ[i - 1] >= 0 || a.occ[i + 1] >= 0 || a.occ[i - N] >= 0 || a.occ[i + N] >= 0);
    if (isF) nb++; if (isF !== !!inList[i]) okF = false;
  }
  check('縁のリストは、総当たりで探した縁のマスとぴったり同じ（重複なし、' + nb + ' マス）', okF && nb === a.front.length && nb > 50);
  let d = makeEden(121, 4, 3000), hd = new Uint8Array(121 * 121); while (!d.done) edenStepM(d, 1, hd);
  check('m = 1 の「選ばれたら埋める」版は、ふつうのエデン成長と同じ形になる（同じ種）', occHash(d.occ) === occHash(a.occ));
  let e = makeEden(121, 4, 1500), he = new Uint8Array(121 * 121), tries = 0; while (!e.done && tries < 1e6) { edenStepM(e, 4, he); tries++; }
  check('m = 4 でも、1500 マスがつながって育ち、選んだ回数は埋めたマスの 4 倍以上', e.count === 1500 && floodCount(e.occ, 121, 60 * 121 + 60) === 1500 && tries >= 4 * 1499);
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
