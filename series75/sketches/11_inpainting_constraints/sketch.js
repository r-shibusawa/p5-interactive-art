// ============================================
// 11 決まっている部分を固定して埋める（インペインティング）─ 12 点の軌跡（24 個の数）を拡散モデルで生成するとき、
// 始点・終点・経由点の座標を固定し、残りだけを生成で埋める。逆向きの各段で、固定した点は「その段のノイズをのせた正解」に置きかえる。
// ここでは、お手本の軌跡（障害物の上を通る組・下を通る組）の平均と共分散を数えて、2 つの正規分布の混合を作る（これが「学習」）。
// 分布が式でわかるので、ノイズを当てる部分（eps_hat）は学習なしで正確に計算できる（ネットで学ぶ版は 04・09）。最後は固定した点がぴったり残る。
// クリック 経由点を足す / 1・2 → クリック 始点・終点を置く / C 経由点を消す / スペース 生成し直す / ↑↓ 本数 / R 別のお手本
// ============================================

const NPT = 12, DIMT = 2 * NPT, NT = 40, OB_R = 0.3;   // ★ 軌跡の点の数、段の数、障害物の半径
const NDEMO = 400;
let nGen = 12, sch = null, gmix = null, pre = null, startP = [-1, -0.2], endP = [1, 0.25], vias = [], placing = 0, demoT = [], gens = [], genT = 0, demoSeed = 75, wv = { ox: 0, oy: 0, s: 1 };

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  sch = makeSched(NT, 1e-3, 0.25); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- お手本：左から右へ、障害物の上（side = 1）か下（−1）をふくらんで通る
function demoTraj(side) {
  let ys = -0.4 + 0.8 * rnd(), ye = -0.4 + 0.8 * rnd(), amp = 0.75 + 0.12 * randn(), out = new Float64Array(DIMT);
  for (let i = 0; i < NPT; i++) { let u = i / (NPT - 1); out[2 * i] = -1 + 2 * u + 0.02 * randn(); out[2 * i + 1] = ys + (ye - ys) * u + side * amp * Math.sin(Math.PI * u) + 0.02 * randn(); }
  return out;
}
// ---- 線形代数：コレスキー分解 A = L Lᵀ、連立方程式、行列式
function chol(A) {
  let n = A.length, L = A.map(() => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
  }
  return L;
}
function cholSolve(L, b) {               // A x = b を L Lᵀ x = b として解く
  let n = L.length, y = new Float64Array(n), x = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
function fitGauss(rows) {                // ★ 「学習」：平均と共分散を数える（+ 少しだけ対角を足して安定に）
  let n = rows.length, mu = new Float64Array(DIMT), S = [];
  for (let r of rows) for (let j = 0; j < DIMT; j++) mu[j] += r[j] / n;
  for (let a = 0; a < DIMT; a++) { S.push(new Float64Array(DIMT)); for (let b = 0; b < DIMT; b++) { let s = 0; for (let r of rows) s += (r[a] - mu[a]) * (r[b] - mu[b]); S[a][b] = s / n + (a === b ? 1e-4 : 0); } }
  return { mu, S };
}
function prepare(m) {                    // 段ごとに C = alpha_bar·Σ + (1 − alpha_bar)·I を分解しておく
  return m.map((c) => { let per = [null]; for (let t = 1; t <= NT; t++) { let a = sch.abar[t], C = c.S.map((row, i) => row.map((v, j) => a * v + (i === j ? 1 - a : 0))), L = chol(C), ld = 0; for (let i = 0; i < DIMT; i++) ld += 2 * Math.log(L[i][i]); per.push({ L, ld }); } return per; });
}
function rebuild() {
  seedRng(7511 + demoSeed); demoT = []; let up = [], dn = [];
  for (let k = 0; k < NDEMO; k++) { let side = k % 2 ? 1 : -1, d = demoTraj(side); demoT.push(d); (side > 0 ? up : dn).push(d); }
  gmix = [Object.assign(fitGauss(up), { w: 0.5 }), Object.assign(fitGauss(dn), { w: 0.5 })]; pre = prepare(gmix);
  startGen();
}
// ★ 混合ガウスのときの最適な eps_hat：各山の「ノイズの予想」を、その山から来た確率（責任）で重ねる
function epsStar(x, t) {
  let a = sch.abar[t], lw = [], parts = [];
  for (let k = 0; k < gmix.length; k++) {
    let d = new Float64Array(DIMT); for (let j = 0; j < DIMT; j++) d[j] = x[j] - Math.sqrt(a) * gmix[k].mu[j];
    let u = cholSolve(pre[k][t].L, d), q = 0; for (let j = 0; j < DIMT; j++) q += d[j] * u[j];
    lw.push(Math.log(gmix[k].w) - 0.5 * q - 0.5 * pre[k][t].ld); parts.push(u);
  }
  let m = Math.max(...lw), r = lw.map((v) => Math.exp(v - m)), z = sumOf(r), e = new Float64Array(DIMT);
  for (let k = 0; k < gmix.length; k++) for (let j = 0; j < DIMT; j++) e[j] += (r[k] / z) * Math.sqrt(1 - a) * parts[k][j];
  return { e, resp: r.map((v) => v / z) };
}
function fixedList() {                   // 固定する点：[番号, x, y]
  let f = [[0, startP[0], startP[1]], [NPT - 1, endP[0], endP[1]]];
  for (let v of vias) f.push([v[0], v[1], v[2]]);
  return f;
}
function startGen() { gens = []; for (let k = 0; k < nGen; k++) { let x = new Float64Array(DIMT); for (let j = 0; j < DIMT; j++) x[j] = randn(); gens.push(x); } genT = NT; }
function reverseAll() {                  // ★ 逆向きの 1 段 + 固定した点の置きかえ
  let fx = fixedList(), ap = sch.abar[genT - 1];
  for (let x of gens) {
    ddpmStep(sch, genT, x, epsStar(x, genT).e);
    for (let [i, px, py] of fx) {         // 固定した点は「段 t − 1 のノイズをのせた正解」に（最後の段ではノイズ 0 = 正解そのもの）
      x[2 * i] = Math.sqrt(ap) * px + (genT > 1 ? Math.sqrt(1 - ap) * randn() : 0);
      x[2 * i + 1] = Math.sqrt(ap) * py + (genT > 1 ? Math.sqrt(1 - ap) * randn() : 0);
    }
  }
  genT--;
}
function trajHits(x) { for (let i = 0; i + 1 < NPT; i++) { let ax = x[2 * i], ay = x[2 * i + 1], bx = x[2 * i + 2], by = x[2 * i + 3]; for (let q = 0; q <= 8; q++) { let u = q / 8; if (Math.hypot(ax + u * (bx - ax), ay + u * (by - ay)) < OB_R) return true; } } return false; }
function wx(x) { return wv.ox + x * wv.s; }
function wy(y) { return wv.oy - y * wv.s; }

function draw() {
  paper();
  if (genT > 0 && frameCount % 2 === 0) reverseAll();
  hudTitle('決まっている部分を固定して埋める：始点・終点・経由点を固定した軌跡の生成', 'クリック 経由点を足す　1・2 → クリック ' + (placing === 1 ? '【始点を置く】' : '始点') + '・' + (placing === 2 ? '【終点を置く】' : '終点') + '　C 経由点を消す　スペース 生成し直す　↑↓ 本数 ' + nGen + '　R 別のお手本');
  let S = Math.min(height - 160, (width - 420) * 0.8), wS = S * 1.25; wv = { ox: 40 + wS / 2, oy: 110 + S / 2, s: S / 2.8 };
  panelBox(40, 110, wS, S);
  for (let k = 0; k < demoT.length; k += 7) { stroke(VERM[0], VERM[1], VERM[2], 45); strokeWeight(1.2); let d = demoT[k], pts = []; for (let i = 0; i < NPT; i++) pts.push([wx(d[2 * i]), wy(d[2 * i + 1])]); polyline(pts); }
  noStroke(); fill(60, 56, 70); circle(wx(0), wy(0), 2 * OB_R * wv.s);
  let nHit = 0;
  for (let x of gens) {
    let h = genT === 0 && trajHits(x); if (h) nHit++;
    let pts = []; for (let i = 0; i < NPT; i++) pts.push([wx(clampv(x[2 * i], -1.6, 1.6)), wy(clampv(x[2 * i + 1], -1.3, 1.3))]);
    stroke(...(h ? BADC : INDIGO), genT === 0 ? 200 : 110); strokeWeight(2); polyline(pts); noStroke(); fill(...(h ? BADC : INDIGO)); for (let p of pts) circle(p[0], p[1], 4);
  }
  for (let [i, px, py] of fixedList()) { noStroke(); fill(...(i === 0 || i === NPT - 1 ? MOSS : OCHRE)); rectMode(CENTER); rect(wx(px), wy(py), 14, 14, 2); rectMode(CORNER); fill(...INK); textSize(11); textAlign(CENTER, CENTER); text(i, wx(px), wy(py) - 14); }
  note(genT > 0 ? '生成中：段 ' + genT + ' → 0' : '完成：' + gens.length + ' 本、障害物にふれた ' + nHit + ' 本', 40, 110 + S + 20, INDIGO, 14);
  // ---- 右：説明と責任
  let px = 40 + wS + 30, pw = width - px - 30; panelBox(px, 110, pw, 360);
  note('インペインティングの 1 段', px + 14, 138, INK, 15);
  note('① 全部の点を、ふつうの逆向きの 1 段で動かす', px + 14, 166, DIMC, 13);
  note('② 固定した点 i だけ、正解 p_i にその段の', px + 14, 190, DIMC, 13);
  note('　 ノイズをのせた値に置きかえる', px + 14, 210, DIMC, 13);
  note('　 √alpha_bar·p_i + √(1 − alpha_bar)·z', px + 14, 230, DIMC, 13);
  note('③ 最後の段は z = 0 → 固定した点はぴったり', px + 14, 254, DIMC, 13);
  let rs = gens.length ? epsStar(gens[0], Math.max(1, genT)).resp : [0.5, 0.5];
  note('1 本目の軌跡が「上の組」から来た確率 ' + fmtN(rs[0], 2), px + 14, 292, INDIGO, 13);
  note('経由点を障害物の上に置くと、全部が上を通る', px + 14, 318, DIMC, 13);
  note('緑の四角 = 始点・終点、黄土 = 経由点（数字 = 何番目の点）', px + 14, 344, DIMC, 12);
  if (placing) note(placing === 1 ? '画面をクリックして始点を置く' : '画面をクリックして終点を置く', px + 14, 400, VERM, 15);
  drawSelfTest();
}
function mousePressed() {
  let x = (mouseX - wv.ox) / wv.s, y = (wv.oy - mouseY) / wv.s;
  if (Math.abs(x) > 1.6 || Math.abs(y) > 1.35) return;
  y = clampv(y, -1.2, 1.2);
  if (placing === 1) startP = [clampv(x, -1.3, -0.6), y]; else if (placing === 2) endP = [clampv(x, 0.6, 1.3), y];
  else { let i = clampv(Math.round(((x + 1) / 2) * (NPT - 1)), 1, NPT - 2); vias = vias.filter((v) => v[0] !== i); vias.push([i, x, y]); if (vias.length > 4) vias.shift(); }
  placing = 0; startGen();
}
function keyPressed() {
  if (key === '1') placing = 1;
  if (key === '2') placing = 2;
  if (key === 'c' || key === 'C') { vias = []; startGen(); }
  if (key === UP_ARROW) { nGen = Math.min(24, nGen + 4); startGen(); }
  if (key === DOWN_ARROW) { nGen = Math.max(4, nGen - 4); startGen(); }
  if (key === ' ') startGen();
  if (key === 'r' || key === 'R') { demoSeed++; rebuild(); }
  return false;
}

// やってみよう
// 1. 経由点を障害物の真上に 1 つ置こう。下を通る軌跡は残る？ 1 本目の「上の組の確率」は？
// 2. 経由点を障害物の中に置くと何が起きる？ お手本にない形を、生成はどう埋める？
// 3. 始点（1）を上のはし、終点（2）を下のはしに置くと、どちらの組が選ばれる？
// 4. ② の置きかえで、ノイズをのせずに正解そのものを入れると（z = 0 にする）、つなぎ目はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let keepS = sch, keepM = gmix, keepP = pre, keepG = gens, keepT = genT, keepV = vias, keepN = nGen, keepSt = startP, keepE = endP;
  sch = makeSched(NT, 1e-3, 0.25); seedRng(7522);
  let up = [], dn = []; for (let k = 0; k < 120; k++) { up.push(demoTraj(1)); dn.push(demoTraj(-1)); }
  let g = fitGauss(up), avg = 0; for (let r of up) avg += r[5] / up.length;
  let sym = true; for (let a = 0; a < DIMT; a++) for (let b = 0; b < DIMT; b++) if (g.S[a][b] !== g.S[b][a]) sym = false;
  check('「学習」した平均 = お手本の平均（1e-12）、共分散は対称', near(g.mu[5], avg, 1e-12) && sym);
  gmix = [Object.assign(g, { w: 0.5 }), Object.assign(fitGauss(dn), { w: 0.5 })]; pre = prepare(gmix);
  let C = gmix[0].S.map((row, i) => row.map((v, j) => sch.abar[10] * v + (i === j ? 1 - sch.abar[10] : 0))), b = new Float64Array(DIMT); for (let j = 0; j < DIMT; j++) b[j] = Math.sin(j);
  let xs = cholSolve(pre[0][10].L, b), res = 0; for (let i = 0; i < DIMT; i++) { let s = 0; for (let j = 0; j < DIMT; j++) s += C[i][j] * xs[j]; res = Math.max(res, Math.abs(s - b[i])); }
  check('コレスキー分解で解いた x が C x = b を満たす（24 × 24、1e-9）', res < 1e-9);
  let logPt = (x, t) => { let a = sch.abar[t], lw = []; for (let k = 0; k < 2; k++) { let d = x.map((v, j) => v - Math.sqrt(a) * gmix[k].mu[j]), u = cholSolve(pre[k][t].L, d), q = 0; for (let j = 0; j < DIMT; j++) q += d[j] * u[j]; lw.push(Math.log(0.5) - 0.5 * q - 0.5 * pre[k][t].ld); } let m = Math.max(...lw); return m + Math.log(lw.reduce((s, v) => s + Math.exp(v - m), 0)); };
  let x0 = Float64Array.from(up[3]).map((v) => v * 0.8 + 0.1), t = 15, es = epsStar(x0, t), worst = 0, h = 1e-5;
  for (let j of [0, 5, 11, 17, 23]) { let xp = Float64Array.from(x0), xm = Float64Array.from(x0); xp[j] += h; xm[j] -= h; let fd = (logPt(xp, t) - logPt(xm, t)) / (2 * h), sc = -es.e[j] / Math.sqrt(1 - sch.abar[t]); worst = Math.max(worst, Math.abs(fd - sc) / Math.max(1e-6, Math.abs(fd) + Math.abs(sc))); }
  check('eps_hat の式 = −√(1 − alpha_bar) × log p_t の中心差分（24 次元の 5 か所、相対 1e-5）', worst < 1e-5);
  check('責任（どちらの組から来たかの確率）の合計 = 1', near(sumOf(es.resp), 1, 1e-12));
  startP = [-1, 0.1]; endP = [1, -0.3]; vias = [[5, -0.05, 0.7]]; nGen = 3; startGen();
  while (genT > 0) reverseAll();
  let keepOk = true; for (let x of gens) for (let [i, px, py] of fixedList()) if (x[2 * i] !== px || x[2 * i + 1] !== py) keepOk = false;
  check('インペインティングの後、固定した始点・終点・経由点はぴったりそのまま（3 本）', keepOk);
  sch = keepS; gmix = keepM; pre = keepP; gens = keepG; genT = keepT; vias = keepV; nGen = keepN; startP = keepSt; endP = keepE;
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
