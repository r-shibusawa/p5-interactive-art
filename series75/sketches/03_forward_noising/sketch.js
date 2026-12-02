// ============================================
// 03 拡散の前半：少しずつノイズを足す ─ データ（2D の点で描いたハートの形）に、1 段ごとに少しだけノイズを足す。
// 1 段：x_t = √(1 − β_t)·x_{t−1} + √β_t·z。50 段で形は消え、ただの正規分布 N(0, I) になる。
// 段をくり返さなくても、閉じた式 x_t = √alpha_bar_t·x_0 + √(1 − alpha_bar_t)·eps で一気に t まで飛べる（alpha_bar_t = Π(1 − β_s)）。
// 拡散モデルはこの逆（ノイズ → 形）を学ぶ（04）。最後の分布と N(0, I) のずれは KL で測る（KL はシリーズ 67 の 01 へ）。
// ← → 段 t / スペース 1 段ずつ再生 / C スケジュール（直線・コサイン） / R 点を作り直す
// ============================================

const NSTEP = 50, NPTS = 700;            // ★ 段の数、点の数
const SNAP = [0, 4, 12, 25, 50];         // ★ 上に並べる段
let cosine = false, sch = null, tNow = 0, playing = false, x0s = null, xIter = null, epsFix = null, tIter = 0, ptSeed = 75;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sch = makeSchedule(cosine); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeSchedule(cos) {             // ★ 直線：β を 0.001 → 0.25。コサイン：alpha_bar を cos² の形で決めて β を逆算
  if (!cos) return makeSched(NSTEP, 1e-3, 0.25);
  let f = (t) => Math.cos((((t / NSTEP) + 0.008) / 1.008) * Math.PI * 0.5) ** 2, beta = [0], abar = [1];
  for (let t = 1; t <= NSTEP; t++) { let bt = clampv(1 - f(t) / f(t - 1), 1e-4, 0.999); beta.push(bt); abar.push(abar[t - 1] * (1 - bt)); }
  return { nT: NSTEP, beta, abar };
}
function heart(n) {                      // ハートの形（曲線の上に点 + 少しのゆらぎ）
  let out = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) {
    let u = rnd() * 2 * Math.PI, x = 16 * Math.sin(u) ** 3, y = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
    out[2 * i] = x / 11 + 0.03 * randn(); out[2 * i + 1] = y / 11 + 0.25 + 0.03 * randn();
  }
  return out;
}
function rebuild() {
  seedRng(ptSeed); x0s = heart(NPTS); epsFix = new Float64Array(2 * NPTS); for (let j = 0; j < epsFix.length; j++) epsFix[j] = randn();
  xIter = Float64Array.from(x0s); tIter = 0; tNow = 0;
}
function jumpTo(t) { let a = Math.sqrt(sch.abar[t]), s = Math.sqrt(1 - sch.abar[t]), out = new Float64Array(x0s.length); for (let j = 0; j < out.length; j++) out[j] = a * x0s[j] + s * epsFix[j]; return out; }   // ★ 閉じた式で一気に
function stepOnce(xs, t) { let a = Math.sqrt(1 - sch.beta[t]), s = Math.sqrt(sch.beta[t]); for (let j = 0; j < xs.length; j++) xs[j] = a * xs[j] + s * randn(); }   // ★ 1 段だけ
function statsOf(xs) { let m = [0, 0], v = 0, n = xs.length / 2; for (let i = 0; i < n; i++) { m[0] += xs[2 * i] / n; m[1] += xs[2 * i + 1] / n; } for (let i = 0; i < n; i++) v += ((xs[2 * i] - m[0]) ** 2 + (xs[2 * i + 1] - m[1]) ** 2) / (2 * n); return { m, v }; }
function klToStd(mu, v) { return 0.5 * (v + mu * mu - 1 - Math.log(v)); }   // ★ KL( N(μ, v) ‖ N(0, 1) )（1 次元あたり）

function draw() {
  paper();
  if (playing && frameCount % 4 === 0) { if (tIter < NSTEP) { tIter++; stepOnce(xIter, tIter); tNow = tIter; } else playing = false; }
  hudTitle('拡散の前半：少しずつノイズを足すと、形は正規分布に溶ける', '← → 段 t = ' + tNow + '　スペース 1 段ずつ再生' + (playing ? '（再生中）' : '') + '　C スケジュール：' + (cosine ? 'コサイン' : '直線') + '　R 点を作り直す');
  // ---- 上：閉じた式で一気に飛んだ 5 枚
  let n = SNAP.length, pw = Math.min(200, (width - 80) / n - 16);
  for (let k = 0; k < n; k++) {
    let vw = { ox: 40 + pw / 2 + k * (pw + 16), oy: 110 + pw / 2, s: pw / 7 };
    panelBox(vw.ox - pw / 2, vw.oy - pw / 2, pw, pw); dots(jumpTo(SNAP[k]), k === 0 ? VERM : INDIGO, 120, 2.5, vw, 3.45);
    note('t = ' + SNAP[k] + '　alpha_bar = ' + fmtN(sch.abar[SNAP[k]], 3), vw.ox - pw / 2, vw.oy + pw / 2 + 18, INK, 12);
  }
  // ---- 下左：1 段ずつ（くり返し）と、閉じた式（同じ t）を重ねる
  let top = 110 + pw + 50, S = Math.min(height - top - 30, width * 0.36), vw = { ox: 40 + S / 2, oy: top + S / 2, s: S / 7 };
  panelBox(40, top, S, S); frameBox(vw, 3.5, '');
  if (tIter === tNow) dots(xIter, INDIGO, 140, 3.5, vw, 3.45);
  dots(jumpTo(tNow), VERM, 90, 3, vw, 3.45);
  note(tIter === tNow ? '藍 = 1 段ずつ ' + tIter + ' 回くり返した点、朱 = 閉じた式で一気に' : '朱 = 閉じた式で t = ' + tNow + ' へ一気に（スペースで 1 段ずつの再生）', 40, top + S + 18, INK, 12);
  // ---- 下右：スケジュールと統計
  let gx = 40 + S + 50, gw = width - gx - 40, gh = Math.max(80, Math.min(150, (height - top - 120) / 2));
  let g = { x: gx, y: top + 10, w: gw, h: gh, x0: 0, x1: NSTEP, y0: 0, y1: 1 };
  plotAxes(g, '段 t', 'alpha_bar_t（朱、データの残り具合）と β_t（藍、1 段のノイズ）', [0, 10, 20, 30, 40, 50], [0, 0.5, 1]);
  drawCurve(g, sch.abar, VERM, 2.5); drawCurve(g, sch.beta, INDIGO, 2);
  stroke(...INK); strokeWeight(1); line(gX(g, tNow), g.y, gX(g, tNow), g.y + g.h);
  let st = statsOf(tIter === tNow ? xIter : jumpTo(tNow)), s0 = statsOf(x0s), a = sch.abar[tNow];
  let ty = g.y + g.h + 56; panelBox(gx, ty - 22, gw, 156);
  note('点の平均（x 座標）：測った値 ' + fmtN(st.m[0], 3) + '　式 √alpha_bar · 平均(x_0) = ' + fmtN(Math.sqrt(a) * s0.m[0], 3), gx + 14, ty, INK, 14);
  note('点の分散：測った値 ' + fmtN(st.v, 3) + '　式 alpha_bar · 分散(x_0) + (1 − alpha_bar) = ' + fmtN(a * s0.v + 1 - a, 3), gx + 14, ty + 26, INK, 14);
  let kl = 0.5 * (klToStd(Math.sqrt(a) * s0.m[0], a * s0.v + 1 - a) + klToStd(Math.sqrt(a) * s0.m[1], a * s0.v + 1 - a));
  note('N(0, 1) とのずれ（点の平均と分散で作った正規分布の KL、1 次元あたり）= ' + fmtN(kl, 4), gx + 14, ty + 52, VERM, 14);
  note('t = 50 で KL ≈ 0：最後はもとの形を何も覚えていない → ノイズから始めればよい', gx + 14, ty + 78, DIMC, 13);
  note('1 点ずつ見ると q(x_t | x_0) = N(√alpha_bar · x_0, 1 − alpha_bar)：学習ではこの式で好きな t の x_t を一瞬で作る', gx + 14, ty + 104, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === LEFT_ARROW || key === RIGHT_ARROW) { tNow = clampv(tNow + (key === LEFT_ARROW ? -1 : 1), 0, NSTEP); playing = false; }
  if (key === ' ') { if (tIter >= NSTEP || tIter !== tNow) { xIter = Float64Array.from(x0s); tIter = 0; tNow = 0; } playing = !playing; }
  if (key === 'c' || key === 'C') { cosine = !cosine; sch = makeSchedule(cosine); xIter = Float64Array.from(x0s); tIter = 0; playing = false; }
  if (key === 'r' || key === 'R') { ptSeed++; rebuild(); playing = false; }
  return false;
}

// やってみよう
// 1. ← → で t を動かして、形がわからなくなるのは何段目？ 直線とコサイン（C）でくらべよう
// 2. スペースで 1 段ずつ再生して、藍（くり返し）と朱（閉じた式）が同じ広がりになるか見よう
// 3. makeSched の 0.25 を 0.05 にすると、t = 50 の alpha_bar と KL はどうなる？ それで困るのはなぜ？
// 4. heart() を別の形（円・文字）にかえても、最後は同じ正規分布になる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok1 = true;
  for (let c of [false, true]) { let s = makeSchedule(c), p = 1; for (let t = 1; t <= NSTEP; t++) { p *= 1 - s.beta[t]; if (!near(s.abar[t], p, 1e-12) || !(s.abar[t] < s.abar[t - 1]) || !(s.abar[t] > 0 && s.abar[t] <= 1)) ok1 = false; } }
  check('alpha_bar_t = Π(1 − β_s)、0 < alpha_bar ≤ 1 で減るだけ（直線・コサイン）', ok1);
  let s1 = makeSchedule(false), m = 1, v = 0, ok2 = true;
  for (let t = 1; t <= NSTEP; t++) { m *= Math.sqrt(1 - s1.beta[t]); v = (1 - s1.beta[t]) * v + s1.beta[t]; if (!near(m, Math.sqrt(s1.abar[t]), 1e-9) || !near(v, 1 - s1.abar[t], 1e-9)) ok2 = false; }
  check('1 段ずつの平均の係数と分散 = 閉じた式 √alpha_bar と 1 − alpha_bar（全部の t、1e-9）', ok2);
  seedRng(7513); let keep = sch; sch = s1; let n = 20000, xs = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) { xs[2 * i] = 1.0; xs[2 * i + 1] = -0.5; }
  for (let t = 1; t <= 20; t++) stepOnce(xs, t);
  let st = statsOf(xs), a = s1.abar[20];
  check('x_0 = (1, −0.5) を 20 段くり返した 20000 点の平均 = √alpha_bar · x_0（誤差 0.02）', near(st.m[0], Math.sqrt(a), 0.02) && near(st.m[1], -0.5 * Math.sqrt(a), 0.02));
  check('同じ点の分散 = 1 − alpha_bar（誤差 0.03）', near(st.v, 1 - a, 0.03));
  sch = keep;
  let kls = []; for (let t = 0; t <= NSTEP; t += 10) { let aa = s1.abar[t]; kls.push(klToStd(Math.sqrt(aa) * 1.0, 1 - aa + 1e-12)); }
  let dec = true; for (let k = 1; k < kls.length; k++) if (!(kls[k] < kls[k - 1])) dec = false;
  check('q(x_t | x_0) と N(0, 1) の KL は t とともに減り、t = 50 で 0.01 未満', dec && kls[kls.length - 1] < 0.01);
  reportSelfTest();
}

// ==================================================
// ここから下は「生成モデルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（インクのにじみ：生成りの紙、墨の文字、藍 = 生成したもの、朱 = お手本・データ）
const BG = [245, 241, 232];             // 背景（生成りの紙）
const INK = [30, 32, 44];               // 文字（墨）
const INDIGO = [46, 64, 152], VERM = [218, 72, 40], MOSS = [60, 126, 84], OCHRE = [186, 132, 24], PLUM = [126, 66, 140], TEAL = [22, 122, 136];
const DIMC = [114, 108, 100], PANEL = [234, 228, 216], LINEC = [192, 184, 170], OKC = [36, 128, 68], BADC = [200, 40, 50];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paper() {                      // 紙の地（にじみの点を一度だけ描いて使い回す。乱数の列は使わない）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.noStroke();
    for (let k = 0; k < 260; k++) {
      let hx = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(k * 78.233) * 12345.678) % 1, hr = Math.abs(Math.sin(k * 3.7)) % 1;
      paperBuf.fill(INDIGO[0], INDIGO[1], INDIGO[2], 5); paperBuf.circle(hx * width, hy * height, 20 + 90 * hr);
    }
  }
  image(paperBuf, 0, 0);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- ノイズのスケジュール：x_t = √alpha_bar_t · x_0 + √(1 − alpha_bar_t) · eps
function makeSched(nT, b0, b1) {        // ★ β を b0 から b1 まで直線で増やす。alpha_bar_t = Π (1 − β_s)
  let beta = [0], abar = [1];
  for (let t = 1; t <= nT; t++) { let bt = b0 + ((b1 - b0) * (t - 1)) / Math.max(1, nT - 1); beta.push(bt); abar.push(abar[t - 1] * (1 - bt)); }
  return { nT, beta, abar };
}
// ★ 逆向きの 1 段（確率的）：x_{t−1} = (x_t − β_t/√(1 − alpha_bar_t) · eps_hat)/√(1 − β_t) + σ_t z
function ddpmStep(sch, t, x, eh) {
  let bt = sch.beta[t], a = 1 / Math.sqrt(1 - bt), c = bt / Math.sqrt(1 - sch.abar[t]), sg = t > 1 ? Math.sqrt((bt * (1 - sch.abar[t - 1])) / (1 - sch.abar[t])) : 0;
  for (let j = 0; j < x.length; j++) x[j] = clampv(a * (x[j] - c * eh[j]) + (sg > 0 ? sg * randn() : 0), -8, 8);
}
// ★ DDIM の 1 段（決定的）：x_0 を予想 → 前の段 tp の位置へ。tp = 0 なら x_0 そのもの
function ddimStep(sch, t, tp, x, eh) {
  let at = sch.abar[t], ap = sch.abar[tp];
  for (let j = 0; j < x.length; j++) { let x0 = clampv((x[j] - Math.sqrt(1 - at) * eh[j]) / Math.sqrt(at), -8, 8); x[j] = Math.sqrt(ap) * x0 + Math.sqrt(1 - ap) * eh[j]; }
}
function ddimTimes(nT, k) { let ts = []; for (let i = 0; i <= k; i++) ts.push(Math.round((nT * (k - i)) / k)); return ts; }   // k 段の DDIM で通る段（nT → 0）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); noFill(); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff, xs) {   // arr[i] を x = i（xs があれば xs[i]）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function log10s(v) { return Math.log10(Math.max(1e-9, v)); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（線の色で先も塗る）
  let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1e-6) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = Math.min(hs || 7, L * 0.6);
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; push(); noStroke(); fill(c); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
function dots(pts, col, a, d, vw, r) {  // 点の集まり [x0, y0, …] を画面に（vw = { ox, oy, s }、y は上向き。r があれば −r〜r の外は描かない）
  noStroke(); fill(col[0], col[1], col[2], a);
  for (let i = 0; i < pts.length / 2; i++) { let x = pts[2 * i], y = pts[2 * i + 1]; if (r && (Math.abs(x) > r || Math.abs(y) > r)) continue; circle(vw.ox + x * vw.s, vw.oy - y * vw.s, d); }
}
function frameBox(vw, r, lab) {         // 正方形の窓（−r〜r）の枠と見出し
  noFill(); stroke(...LINEC); strokeWeight(1); rect(vw.ox - r * vw.s, vw.oy - r * vw.s, 2 * r * vw.s, 2 * r * vw.s, 6);
  if (lab) note(lab, vw.ox - r * vw.s, vw.oy - r * vw.s - 8, INK, 14);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
