// ============================================
// 00 育ち方の 3 つの型 ─ 完成した形を描くのではなく、小さな規則をくり返して形を「育てる」。
// 左：まわりにくっつく（付着）。中：先が伸びて分かれる（枝分かれ）。右：押し合って広がる（膨張）。
// 3 つとも、規則は数行だけ。どれも同じ種なら同じ形に育つ（2 つの化学物質で模様が育つ反応拡散はシリーズ 3 の 04 へ）
// スペース 一時停止 / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const NA = 161;                           // ★ 左のマス目の大きさ
const CAPA = 2600, CAPC = 420;            // ★ 左の粒の上限、右の点の上限
let seed0 = 1, simA = null, simB = null, simC = null, imgA = null, paused0 = false, pw0 = 0;
const PB = { di: 90, dk: 9, D: 6, cap: 2500 };                     // ★ 中：影響の半径、消える半径、1 回に伸びる長さ、点の上限
const PC = { R: 12, maxE: 7, kA: 0.25, kR: 0.5, kL: 0.12, cap: CAPC };   // ★ 右：押し合う半径、辺の最大の長さ、強さ、点の上限

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart0();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function attractorsIn(W, H, n, sd) {      // 中の引きつける点：上のほうの丸い範囲に n 個
  let r = makeRng(sd), xs = [], ys = [];
  while (xs.length < n) { let x = rndOf(r) * W, y = rndOf(r) * H; if (Math.hypot(x - W / 2, (y - H * 0.38) * 1.15) < W * 0.42) { xs.push(x); ys.push(y); } }
  return [xs, ys];
}
function restart0() {
  pw0 = Math.floor((width - 100) / 3);
  simA = makeDla(NA, seed0, 1, CAPA);
  let [ax, ay] = attractorsIn(pw0, 460, 420, seed0 + 100); simB = makeSC(ax, ay, [pw0 / 2], [455], PB);
  simC = makeDG(pw0 / 2, 230, 26, 30, seed0 + 200, PC);
  imgA = createImage(NA, NA); imgA.loadPixels();
  for (let i = 0; i < NA * NA; i++) { imgA.pixels.set([PANEL[0], PANEL[1], PANEL[2], 255], i * 4); }
  setA(simA.c, simA.c, 0); imgA.updatePixels();
}
function setA(x, y, k) { let c = mixCol(INK, CORAL, k / CAPA); imgA.pixels.set([c[0], c[1], c[2], 255], (y * NA + x) * 4); }

function draw() {
  paperBoard();
  hudTitle('育ち方の 3 つの型：くっつく・枝分かれする・押し合って広がる', 'スペース 一時停止　N 新しい種　R 最初から　S 画像を保存　（3 つとも、下に書いた数行の規則をくり返しているだけ）');
  if (!paused0) {
    let got = dlaRun(simA, 9000); for (let [x, y, k] of got) setA(x, y, k); if (got.length) imgA.updatePixels();
    if (frameCount % 2 === 0) scStep(simB);
    for (let k = 0; k < 2; k++) dgStep(simC, !simC.done);
  }
  let top = 96, H = 460, xs = [40, 50 + pw0, 60 + 2 * pw0];
  for (let k = 0; k < 3; k++) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(xs[k], top, pw0, H, 8); }
  // 左：付着（DLA）
  let s = Math.min(pw0, H) - 20; noSmooth(); image(imgA, xs[0] + (pw0 - s) / 2, top + (H - s) / 2, s, s); smooth();
  // 中：枝分かれ（空間コロニゼーション）
  push(); translate(xs[1], top);
  noStroke(); fill(...LEAF, 70); for (let a = 0; a < simB.ax.length; a++) if (simB.alive[a]) circle(simB.ax[a], simB.ay[a], 3);
  let w = scThick(simB); stroke(...INK);
  for (let i = 0; i < simB.nx.length; i++) { let p = simB.par[i]; if (p < 0) continue; strokeWeight(Math.min(9, 0.8 + 0.35 * Math.sqrt(w[i]))); line(simB.nx[p], simB.ny[p], simB.nx[i], simB.ny[i]); }
  pop();
  // 右：膨張（差分成長）
  push(); translate(xs[2], top); stroke(...LEAF); strokeWeight(2); fill(...LEAF, 40);
  beginShape(); for (let i = 0; i < simC.xs.length; i++) vertex(clampv(simC.xs[i], 2, pw0 - 2), clampv(simC.ys[i], 2, H - 2)); endShape(CLOSE); pop();
  // 規則
  let rules0 = [
    ['付着：まわりにくっつく', CORAL, ['1. 粒子をかたまりの外から放す', '2. 粒子は上下左右にふらふら歩く', '3. かたまりのとなりに来たら、くっつく'], '粒 ' + simA.count + ' / ' + CAPA],
    ['枝分かれ：先が伸びて分かれる', INK, ['1. 葉の点は、いちばん近い枝の点を引っぱる', '2. 引っぱられた点から、その向きに少し伸びる', '3. 枝が届いた葉の点は消える'], '枝の点 ' + simB.nx.length + '　残りの葉 ' + simB.nAlive],
    ['膨張：押し合って広がる', LEAF, ['1. 近すぎる点どうしは押し合う', '2. となりの点とは引き合い、並びをそろえる', '3. 長くなった辺のまん中に点を足す'], '点 ' + simC.xs.length + ' / ' + CAPC + (simC.done ? '（上限）' : '')],
  ];
  for (let k = 0; k < 3; k++) {
    let [t, c, lines, st] = rules0[k], x = xs[k], y = top + H + 34;
    note(t, x, y, c, 18);
    lines.forEach((l, i) => note(l, x, y + 28 + i * 22, INK, 14));
    note(st, x, y + 28 + 3 * 22 + 6, DIMC, 13);
  }
  note('同じ種なら、何度やっても同じ形に育つ（種 ' + seed0 + '）。N で種を変えると、規則は同じでも、ちがう形になる', 40, height - 40, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') paused0 = !paused0;
  if (key === 'n' || key === 'N') { seed0++; restart0(); }
  if (key === 'r' || key === 'R') restart0();
  if (key === 's' || key === 'S') saveCanvas('growth_rules', 'png');
  return false;
}

// やってみよう
// 1. N で何度か種を変えよう。3 つの型それぞれ、何が毎回同じで、何が毎回ちがう？
// 2. PB の dk（消える半径）を 4 や 20 にすると、枝の細かさはどう変わる？
// 3. PC の R（押し合う半径）を 20 にすると、ひだは大きくなる？小さくなる？
// 4. 3 つの規則を言葉だけで友だちに説明して、紙の上で 5 手ずつ育ててみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeDla(101, 5, 1, 400), b = makeDla(101, 5, 1, 400), c = makeDla(101, 6, 1, 400);
  for (let s of [a, b, c]) while (!s.done) dlaRun(s, 100000);
  check('付着：同じ種 → 同じ形（埋まったマスのハッシュが同じ）、ちがう種 → ちがう形', occHash(a.occ) === occHash(b.occ) && occHash(a.occ) !== occHash(c.occ));
  check('付着：400 粒すべてが、まん中からつながっている', a.count >= 400 && floodCount(a.occ, a.N, a.c * a.N + a.c) === a.count);
  let [ax, ay] = attractorsIn(360, 460, 300, 9), t1 = makeSC(ax, ay, [180], [455], PB), t2 = makeSC(ax, ay, [180], [455], PB);
  for (let k = 0; k < 400 && !t1.done; k++) scStep(t1); for (let k = 0; k < 400 && !t2.done; k++) scStep(t2);
  check('枝分かれ：同じ点の並び → 同じ枝（座標を 1e-6 に丸めたハッシュ）', scHash(t1) === scHash(t2) && t1.nx.length > 20);
  check('枝分かれ：葉の点が消えたのは、枝の点が消える半径 dk 以内に来たときだけ（総当たりで確かめる）', scKillsOk(t1));
  let g = makeDG(180, 230, 22, 24, 3, PC); for (let k = 0; k < 220; k++) dgStep(g, true);
  let n = g.xs.length, crossed = false;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segCross(g.xs[i], g.ys[i], g.xs[(i + 1) % n], g.ys[(i + 1) % n], g.xs[j], g.ys[j], g.xs[(j + 1) % n], g.ys[(j + 1) % n], 0)) crossed = true; }
  let area = 0; for (let i = 0; i < n; i++) { let j = (i + 1) % n; area += g.xs[i] * g.ys[j] - g.xs[j] * g.ys[i]; }
  check('膨張：220 回育てても、閉じた線は自分と交差しない（辺の組を総当たり）', n > 60 && !crossed);
  check('膨張：囲む面積は、はじめの円より大きくなった', Math.abs(area / 2) > Math.PI * 22 * 22 * 1.5);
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
// ---- 空間ハッシュ：平面を一辺 cs のマスに分けて、点の番号をマスごとに覚える。近くの点だけを調べれば済む（全部の組を調べない）
function makeHash(cs) { return { cs, m: new Map() }; }
function hashKey(ix, iy) { return (ix + 32768) * 65536 + (iy + 32768); }
function hashAdd(h, x, y, id) {
  let k = hashKey(Math.floor(x / h.cs), Math.floor(y / h.cs)), a = h.m.get(k);
  if (a) a.push(id); else h.m.set(k, [id]);
}
function hashNear(h, x, y, r, fn) {     // (x, y) から r 以内かもしれない点の番号すべてに fn(id) を呼ぶ（距離は呼ぶ側で確かめる）
  let x0 = Math.floor((x - r) / h.cs), x1 = Math.floor((x + r) / h.cs), y0 = Math.floor((y - r) / h.cs), y1 = Math.floor((y + r) / h.cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) { let a = h.m.get(hashKey(ix, iy)); if (a) for (let id of a) fn(id); }
}
function nearestIn(h, xs, ys, x, y, r) {   // r 以内でいちばん近い点 → [番号, 距離]（なければ [-1, Infinity]）
  let best = -1, bd = r;
  hashNear(h, x, y, r, (id) => { let d = Math.hypot(xs[id] - x, ys[id] - y); if (d <= bd && (best < 0 || d < bd || id < best)) { bd = d; best = id; } });
  return best < 0 ? [-1, Infinity] : [best, bd];
}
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
// ---- 空間コロニゼーション：引きつける点（葉の位置）に向かって枝が伸び、枝の先が近くまで来た点は消える
// p = { di：影響の半径, dk：消える半径, D：1 回に伸びる長さ, cap：枝の点の上限 }
function makeSC(ax, ay, rootX, rootY, p) {
  let st = { ax: ax.slice(), ay: ay.slice(), alive: new Uint8Array(ax.length).fill(1), nAlive: ax.length, nx: [], ny: [], par: [], depth: [], p, h: makeHash(Math.max(4, p.di / 2)), done: false, kills: [], age: 0, idle: 0 };
  for (let i = 0; i < rootX.length; i++) scAdd(st, rootX[i], rootY[i], -1);
  return st;
}
function scAdd(st, x, y, par) { let id = st.nx.length; st.nx.push(x); st.ny.push(y); st.par.push(par); st.depth.push(par < 0 ? 0 : st.depth[par] + 1); hashAdd(st.h, x, y, id); return id; }
function scNearest(st, x, y, r) {        // r 以内でいちばん近い枝の点（空間ハッシュで）
  let best = -1, bd = Infinity, rr = r * r, h = st.h, cs = h.cs;
  let x0 = Math.floor((x - r) / cs), x1 = Math.floor((x + r) / cs), y0 = Math.floor((y - r) / cs), y1 = Math.floor((y + r) / cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) {
    let a = h.m.get(hashKey(ix, iy)); if (!a) continue;
    for (let id of a) { let d2 = (st.nx[id] - x) ** 2 + (st.ny[id] - y) ** 2; if (d2 <= rr && (d2 < bd || (d2 === bd && id < best))) { bd = d2; best = id; } }
  }
  return [best, Math.sqrt(bd)];
}
function scStep(st) {                    // 1 回ぶん育てる → 増えた枝の点の数
  if (st.done) return 0;
  let p = st.p, n0 = st.nx.length, sx = new Float64Array(n0), sy = new Float64Array(n0), cnt = new Int32Array(n0), any = false, killed = 0;
  for (let a = 0; a < st.ax.length; a++) {
    if (!st.alive[a]) continue;
    let [id, d] = scNearest(st, st.ax[a], st.ay[a], p.di);
    if (id < 0) continue;
    if (d <= p.dk) { st.alive[a] = 0; st.nAlive--; killed++; st.kills.push([a, d, n0]); continue; }   // 枝の先が届いた点は消える（記録も残す）
    sx[id] += (st.ax[a] - st.nx[id]) / d; sy[id] += (st.ay[a] - st.ny[id]) / d; cnt[id]++; any = true;
  }
  let added = 0;
  for (let i = 0; i < n0 && st.nx.length < p.cap; i++) {
    if (!cnt[i]) continue;
    let L = Math.hypot(sx[i], sy[i]); if (L < 1e-6) continue;           // 反対向きの点どうしが打ち消したら、伸ばさない
    let x = st.nx[i] + (p.D * sx[i]) / L, y = st.ny[i] + (p.D * sy[i]) / L;
    if (scNearest(st, x, y, p.D * 0.3)[0] >= 0) continue;               // すでに同じ場所に点がある（行ったり来たり）→ 足さない
    scAdd(st, x, y, i); added++;
  }
  if (!any && st.nAlive > 0 && st.nx.length < p.cap) {                  // まだどの点にも届かない → いちばん新しい先端を、点のまん中へ伸ばす（幹）
    let mx = 0, my = 0, c = 0; for (let a = 0; a < st.ax.length; a++) if (st.alive[a]) { mx += st.ax[a]; my += st.ay[a]; c++; }
    let t = st.nx.length - 1, L = Math.hypot(mx / c - st.nx[t], my / c - st.ny[t]);
    if (L > 1e-6) { scAdd(st, st.nx[t] + (p.D * (mx / c - st.nx[t])) / L, st.ny[t] + (p.D * (my / c - st.ny[t])) / L, t); added++; }
  }
  st.age++; st.idle = added || killed ? 0 : st.idle + 1;
  if (st.nAlive === 0 || st.nx.length >= p.cap || st.idle > 20) st.done = true;   // ★ 止まる：点がなくなった・上限・もう伸びない
  return added;
}
function scThick(st) {                   // 枝の太さ：その先にある点の数（パイプのように、先の枝を全部まとめた太さ）
  let w = new Float64Array(st.nx.length).fill(1);
  for (let i = st.nx.length - 1; i >= 0; i--) if (st.par[i] >= 0) w[st.par[i]] += w[i];
  return w;
}
function scHash(st) { let h = hashStart(); for (let i = 0; i < st.nx.length; i++) { h = hashInts(h, q6(st.nx[i])); h = hashInts(h, q6(st.ny[i])); h = hashInts(h, st.par[i]); } return h; }
function scKillsOk(st) {                // 消えた点はどれも、消えたときにあった枝の点のどれかから dk 以内（総当たりで確かめる）。生きている点は今の枝から dk より遠い
  let ok = st.kills.length > 0;
  for (let [a, d, n0] of st.kills) {
    let m = Infinity; for (let i = 0; i < n0; i++) m = Math.min(m, Math.hypot(st.nx[i] - st.ax[a], st.ny[i] - st.ay[a]));
    if (!(m <= st.p.dk + 1e-9) || Math.abs(m - d) > 1e-9) ok = false;
  }
  return ok;
}
// ---- 差分成長：閉じた折れ線（点の輪）。となりとは引き合い、近すぎる点どうしは押し合い、長くなった辺には点を足す
// p = { R：押し合う半径, maxE：この長さを越えた辺は 2 つに分ける, kA：となりへ引く強さ, kR：押す強さ, kL：まっすぐにそろえる強さ, cap：点の上限, ins：何回に 1 回ランダムな辺に点を足すか }
function makeDG(cx, cy, r0, n, sd, p) {
  let rg = makeRng(sd), xs = [], ys = [];
  for (let i = 0; i < n; i++) { let a = (2 * Math.PI * i) / n, rr = r0 * (1 + 0.08 * (rndOf(rg) - 0.5)); xs.push(cx + rr * Math.cos(a)); ys.push(cy + rr * Math.sin(a)); }
  return { xs, ys, p, rg, done: false, steps: 0 };
}
function dgStep(st, grow) {             // 1 回ぶん動かす。grow のときだけ点を足す
  let { xs, ys, p } = st, n = xs.length, h = makeHash(p.R), fx = new Float64Array(n), fy = new Float64Array(n);
  for (let i = 0; i < n; i++) hashAdd(h, xs[i], ys[i], i);
  for (let i = 0; i < n; i++) {
    let a = (i + n - 1) % n, b = (i + 1) % n, x = xs[i], y = ys[i];
    fx[i] += p.kL * ((xs[a] + xs[b]) / 2 - x); fy[i] += p.kL * ((ys[a] + ys[b]) / 2 - y);   // そろえる：となり 2 つのまん中へ
    for (let j of [a, b]) { let d = Math.hypot(xs[j] - x, ys[j] - y); if (d > p.maxE * 0.5) { fx[i] += (p.kA * (xs[j] - x) * (d - p.maxE * 0.5)) / d; fy[i] += (p.kA * (ys[j] - y) * (d - p.maxE * 0.5)) / d; } }
    hashNear(h, x, y, p.R, (j) => {                                       // 押し合う：R 以内の点（空間ハッシュで近くだけ）
      if (j === i) return; let dx = x - xs[j], dy = y - ys[j], d = Math.hypot(dx, dy);
      if (d < p.R && d > 1e-9) { let f = (p.kR * (p.R - d)) / p.R / d; fx[i] += dx * f; fy[i] += dy * f; }
    });
  }
  for (let i = 0; i < n; i++) { let L = Math.hypot(fx[i], fy[i]), m = L > p.R * 0.25 ? (p.R * 0.25) / L : 1; xs[i] += fx[i] * m; ys[i] += fy[i] * m; }   // 1 回に動く量は R/4 まで
  st.steps++;
  if (!grow || xs.length >= p.cap) { if (xs.length >= p.cap) st.done = true; return; }
  let nx = [], ny = [];
  for (let i = 0; i < n; i++) {
    let b = (i + 1) % n; nx.push(xs[i]); ny.push(ys[i]);
    if (nx.length + (n - i) <= p.cap && Math.hypot(xs[b] - xs[i], ys[b] - ys[i]) > p.maxE) { nx.push((xs[i] + xs[b]) / 2); ny.push((ys[i] + ys[b]) / 2); }   // 長い辺のまん中に点を足す
  }
  if (nx.length < p.cap && st.steps % (p.ins || 2) === 0) {                                  // ときどき、ランダムな辺にも点を足す（育ち続けるため）
    let k = rndIntOf(st.rg, nx.length), b = (k + 1) % nx.length; nx.splice(k + 1, 0, (nx[k] + nx[b]) / 2); ny.splice(k + 1, 0, (ny[k] + ny[b]) / 2);
  }
  st.xs = nx; st.ys = ny;
}
function dgMinGap(st, skip) {           // 輪の上で skip 個以上はなれた点どうしの、いちばん近い距離（総当たり）
  let { xs, ys } = st, n = xs.length, m = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let k = Math.min(j - i, n - (j - i)); if (k >= skip) m = Math.min(m, Math.hypot(xs[i] - xs[j], ys[i] - ys[j])); }
  return m;
}
// ---- 線分の道具
function segCross(ax, ay, bx, by, cx, cy, dx, dy, eps) {   // 2 本の線分が「本当に交差」しているか（端で触れるだけ・T 字はふくめない）
  let rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return false;                               // 平行（重なりはここでは考えない）
  let t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den, e = eps === undefined ? 1e-6 : eps;
  return t > e && t < 1 - e && u > e && u < 1 - e;
}
function segHitT(ax, ay, bx, by, cx, cy, dx, dy) {   // 線分 a→b が線分 c–d に当たる位置 t（0〜1）。当たらなければ −1
  let rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return -1;
  let t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
