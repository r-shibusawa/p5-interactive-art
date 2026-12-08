// ============================================
// 03 形の複雑さを測る（ボックスカウント次元）─ 形を一辺 s の箱で区切り、形が少しでも入っている箱の数 n(s) を数える。
// 箱を半分にすると、線なら箱の数は 2 倍、面なら 4 倍。log n と log(1/s) のグラフの傾きが「次元」：線 = 1、面 = 2。
// 01 のエデン成長の形はほぼ 2、02 の DLA の枝はそのあいだ（およそ 1.7 といわれる）。本当に測って確かめる
// 1〜5 形を選ぶ / ← → 箱の大きさ / N 新しい種で育て直す / S 画像を保存
// ============================================

const NF = 256;                           // ★ マス目の大きさ（NF × NF）
const BOXES = [2, 4, 8, 16, 32];          // ★ 箱の一辺の候補（マス）
const DLACAP = 5000, EDENCAP = 14000;     // ★ DLA とエデンの大きさ
let seed3 = 1, mass3 = NaN, shapes3 = [], sel3 = 4, boxI = 2, dla3 = null, eden3 = null, res3 = [], img3 = null, view3 = '', cnt3 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  build3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function lineShape(N) { let o = new Int32Array(N * N).fill(-1); for (let t = 0; t < 192; t++) o[(32 + t) * N + (32 + t)] = 0; return o; }      // 斜めの直線
function squareShape(N) { let o = new Int32Array(N * N).fill(-1); for (let y = 64; y < 224; y++) for (let x = 64; x < 224; x++) o[y * N + x] = 0; return o; }   // 塗った正方形
function ringShape(N) { let o = new Int32Array(N * N).fill(-1); for (let t = 0; t < 4000; t++) { let a = (2 * Math.PI * t) / 4000; o[Math.round(128 + 96 * Math.sin(a)) * N + Math.round(128 + 96 * Math.cos(a))] = 0; } return o; }   // 円の周
function build3() {
  dla3 = makeDla(NF, seed3, 1, DLACAP); eden3 = makeEden(NF, seed3, EDENCAP);
  while (!eden3.done) edenStep(eden3);
  shapes3 = [['直線', lineShape(NF), SLATE], ['円の周', ringShape(NF), PLUM], ['正方形', squareShape(NF), OCHRE], ['エデン（01）', eden3.occ, LEAF], ['DLA（02）', dla3.occ, CORAL]];
  res3 = shapes3.map((s) => measure(s[1])); mass3 = NaN; view3 = '';
  if (!img3) img3 = createImage(NF, NF);
}
function paint3(o, s, col) {              // 選んだ形と、形が入っている箱を、NF × NF の画像に描く → 入っている箱の数
  img3.loadPixels(); let n = 0, on = new Uint8Array(NF * NF);
  for (let by = 0; by < NF; by += s) for (let bx = 0; bx < NF; bx += s) {
    let hit = false; for (let y = by; y < by + s && !hit; y++) for (let x = bx; x < bx + s; x++) if (o[y * NF + x] >= 0) { hit = true; break; }
    if (hit) { n++; for (let y = by; y < by + s; y++) for (let x = bx; x < bx + s; x++) on[y * NF + x] = 1; }
  }
  let boxC = mixCol(col, PANEL, 0.72);
  for (let i = 0; i < NF * NF; i++) { let c = o[i] >= 0 ? INK : on[i] ? boxC : PANEL; img3.pixels.set([c[0], c[1], c[2], 255], i * 4); }
  img3.updatePixels(); return n;
}
function measure(o) { return boxDim((x, y) => o[y * NF + x] >= 0, 0, 0, NF, BOXES); }

function draw() {
  paperBoard();
  hudTitle('形の複雑さを測る：ボックスカウント次元（箱の数と箱の大きさの log–log の傾き）', '1〜5 形を選ぶ　← → 箱の大きさ　N 新しい種で育て直す　S 画像を保存');
  let growing = !dla3.done;
  if (growing) dlaRun(dla3, 120000);      // DLA は少しずつ育てる（1 コマに 12 万歩まで）
  if (growing && (frameCount % 10 === 0 || dla3.done)) { res3[4] = measure(dla3.occ); mass3 = massDim(dla3); }
  // ---- 左：選んだ形と箱
  let S = Math.min(height - 150, 600), ox = 40, oy = 100, k = S / NF, s = BOXES[boxI], [name, o, col] = shapes3[sel3];
  noStroke(); fill(...PANEL); rect(ox, oy, S, S);
  let vk = [sel3, boxI, sel3 === 4 && growing ? Math.floor(frameCount / 10) : -1].join('/');
  if (vk !== view3) { view3 = vk; cnt3 = paint3(o, s, col); }
  noSmooth(); image(img3, ox, oy, S, S); smooth();
  stroke(...col, 90); strokeWeight(1); if (s >= 4) for (let t = 0; t <= NF; t += s) { line(ox + t * k, oy, ox + t * k, oy + S); line(ox, oy + t * k, ox + S, oy + t * k); }
  let cnt = cnt3;
  note(name + '：箱の一辺 s = ' + s + ' マス → 形が入っている箱 n = ' + cnt + (sel3 === 4 && !dla3.done ? '　（育てている途中）' : ''), ox, oy + S + 26, INK, 15);
  // ---- 右：log–log のグラフ
  let rx = ox + S + 70, g = { x: rx, y: oy + 20, w: width - rx - 40, h: S - 330, x0: Math.log(1 / 40), x1: Math.log(1 / 1.6), y0: 0, y1: Math.log(20000) };
  plotAxes(g, 'log(1/s)（右ほど小さな箱）', 'log n（形が入っている箱の数）', [-3, -2, -1], [0, 2, 4, 6, 8]);
  shapes3.forEach((sh, j) => {
    let r = res3[j], c = sh[2], f = lineFit(r.lx, r.ly);
    stroke(...c); strokeWeight(j === sel3 ? 3 : 1.5); line(gX(g, r.lx[0]), gY(g, f.a + f.b * r.lx[0]), gX(g, r.lx[r.lx.length - 1]), gY(g, f.a + f.b * r.lx[r.lx.length - 1]));
    noStroke(); fill(...c); for (let i = 0; i < r.lx.length; i++) circle(gX(g, r.lx[i]), gY(g, r.ly[i]), j === sel3 ? 9 : 6);
  });
  let ty = g.y + g.h + 56;
  shapes3.forEach((sh, j) => { note((j + 1) + '　' + sh[0], rx, ty + j * 26, j === sel3 ? INK : DIMC, j === sel3 ? 16 : 14); note('次元 ≈ ' + fmtN(res3[j].dim, 3), rx + 170, ty + j * 26, sh[2], j === sel3 ? 16 : 14); });
  let ny3 = ty + 5 * 26 + 6;
  note('DLA を別の方法で：半径 r の円に入る粒の数 ∝ r^D → D ≈ ' + fmtN(mass3, 2) + '（知られた値 約 1.7）', rx, ny3, CORAL, 14);
  note('傾き = 次元。線は 1、面は 2。箱の一辺 ' + BOXES.join('・') + ' マスで数えて直線を当てはめた', rx, ny3 + 24, DIMC, 13);
  note('エデンは 2 に近い（縁の箱のぶん少し小さい）。小さな DLA を箱で数えると 1.5 くらい：', rx, ny3 + 46, DIMC, 13);
  note('細い枝は、小さな箱では線（次元 1）に見えるから。大きく育てるほど近づく', rx, ny3 + 68, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4', '5'].includes(key)) sel3 = +key - 1;
  if (key === RIGHT_ARROW) boxI = Math.min(BOXES.length - 1, boxI + 1);
  if (key === LEFT_ARROW) boxI = Math.max(0, boxI - 1);
  if (key === 'n' || key === 'N') { seed3++; build3(); }
  if (key === 's' || key === 'S') saveCanvas('box_dimension', 'png');
  return false;
}

// やってみよう
// 1. ← → で箱を小さくしていき、箱の数が何倍になるかを、直線・正方形・DLA でくらべよう
// 2. N で種を変えても、DLA の次元はだいたい同じ？（形はちがうのに）
// 3. 02 で粘りを下げた DLA だと、次元は大きくなる？小さくなる？（makeDla の stick を変える）
// 4. BOXES に 64 を足すと、傾きはどう変わる？（大きすぎる箱は形の全体しか見ていない）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let dimOf = (o) => boxDim((x, y) => o[y * NF + x] >= 0, 0, 0, NF, BOXES).dim;
  let dl = dimOf(lineShape(NF)), dsq = dimOf(squareShape(NF)), dr = dimOf(ringShape(NF));
  check('直線の次元 ≈ 1（±0.1）：' + fmtN(dl, 3), near(dl, 1, 0.1));
  check('塗った正方形の次元 ≈ 2（±0.1）：' + fmtN(dsq, 3), near(dsq, 2, 0.1));
  check('円の周の次元 ≈ 1（±0.1）：' + fmtN(dr, 3), near(dr, 1, 0.1));
  let d = makeDla(NF, 11, 1, 2500); while (!d.done) dlaRun(d, 200000);
  let dd = dimOf(d.occ);
  check('DLA（2500 粒）の箱の次元は、線と面のあいだ（1.1 < D < 1.9）：' + fmtN(dd, 3), dd > 1.1 && dd < 1.9 && d.count === 2500);
  let dm = massDim(d);
  check('DLA の質量–半径の次元も、線と面のあいだ（1.4 < D < 1.95）：' + fmtN(dm, 3), dm > 1.4 && dm < 1.95);
  let sq = squareShape(NF), mono = true, prev = Infinity;
  for (let s of [1, 2, 4, 8, 16, 32, 64]) { let n = boxCount((x, y) => sq[y * NF + x] >= 0, 0, 0, NF, s); if (n > prev) mono = false; prev = n; }
  check('正方形の箱の数は、手計算と同じ（s = 16 で (160/16)² = 100 個）、箱が大きいほど少ない', boxCount((x, y) => sq[y * NF + x] >= 0, 0, 0, NF, 16) === 100 && mono);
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
