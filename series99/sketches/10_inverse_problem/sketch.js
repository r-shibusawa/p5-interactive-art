// ============================================
// 10 逆問題はむずかしい ─ 源（双極子）から頭皮の電位を計算するのは簡単（順問題、スケッチ 01）。
// 逆に、頭皮の 16 個の電位から、頭の中の 81 か所 × 2 方向 = 162 個の源の強さをさがす（逆問題）と、答えは 1 つに決まらない：
// 式は 16 本、わからない数は 162 個。頭皮の電位をまったく変えない源の組み合わせ（ゼロ空間）が 146 次元ぶんもある。
// 左：本当の源（深い双極子 1 つ）。中：「強さの 2 乗の合計がいちばん小さい」解（最小ノルム解 x = Lᵀ(L·Lᵀ)⁻¹v）。
// 右：最小ノルム解に、ゼロ空間のベクトルを足した別の解。3 つとも頭皮の電位は同じ。最小ノルム解は 1 つの選び方にすぎない
// 頭は「均一な導体」とみなした簡単なモデル（01 と同じ）
// クリック 本当の源を動かす（左の頭）　← → 向きを回す　N 別の解を変える　↑↓ 足すゼロ空間の量　R 最初から　S 画像を保存
// ============================================

const NELEC10 = 16;                      // ★ 電極の数（頭のまわりに等間隔）
const GRID_STEP10 = 0.015;               // ★ 源の候補の間隔 [m]（1.5 cm の格子）
const GRID_RMAX10 = 0.075;               // 源の候補を置く範囲（中心から 7.5 cm まで）
const P_TRUE10 = 20;                     // ★ 本当の源の強さ [nA·m]
let pts10 = [], lead10 = null, gram10 = null;
let kTrue10 = 0, ang10 = Math.PI / 2, otherSeed10 = 1, nullAmt10 = 1;
let solA10 = null, solM10 = null, solB10 = null, potA10 = null, potM10 = null, potB10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();                            // 中でモデル（格子と L）も作る
  resetAll();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { kTrue10 = nearestPt10(0, 0.015); ang10 = Math.PI / 2; otherSeed10 = 1; nullAmt10 = 1; solveAll(); }
function solveAll() {
  solA10 = trueSource10(kTrue10, ang10, P_TRUE10); potA10 = matVec(lead10, solA10);
  solM10 = minNorm10(potA10); potM10 = matVec(lead10, solM10);
  let nv = nullPart10(otherConfig10(otherSeed10));
  solB10 = solM10.map((v, i) => v + nullAmt10 * nv[i]); potB10 = matVec(lead10, solB10);
}

// ---- モデル：源の候補（格子）と、リードフィールド行列 L（L[i][j] = 源 j が 1 nA·m のとき、電極 i の電位 [µV]）
function buildModel10() {
  pts10 = [];
  for (let iy = -6; iy <= 6; iy++) for (let ix = -6; ix <= 6; ix++) { let x = ix * GRID_STEP10, y = iy * GRID_STEP10; if (Math.hypot(x, y) <= GRID_RMAX10 + 1e-9) pts10.push([x, y]); }
  lead10 = [];
  for (let i = 0; i < NELEC10; i++) {
    let a = (2 * Math.PI * i) / NELEC10, ex = HEAD_R * Math.sin(a), ey = HEAD_R * Math.cos(a), r = [];
    for (let p of pts10) { r.push(dipoleUv(1, 0, 0, p[0], p[1], 0, ex, ey, 0)); r.push(dipoleUv(0, 1, 0, p[0], p[1], 0, ex, ey, 0)); }   // x 向き、y 向き
    lead10.push(r);
  }
  gram10 = matMul(lead10, matT(lead10));   // L·Lᵀ（16 × 16）
}
function nearestPt10(x, y) { let b = 0, bd = Infinity; for (let k = 0; k < pts10.length; k++) { let d = Math.hypot(pts10[k][0] - x, pts10[k][1] - y); if (d < bd) { bd = d; b = k; } } return b; }
function trueSource10(k, ang, p) { let x = new Array(2 * pts10.length).fill(0); x[2 * k] = p * Math.cos(ang); x[2 * k + 1] = p * Math.sin(ang); return x; }
function minNorm10(v) { let y = solveLin(gram10, v); return matVec(matT(lead10), y); }   // x = Lᵀ·(L·Lᵀ)⁻¹·v（正則化なし）
function nullPart10(c) { let m = minNorm10(matVec(lead10, c)); return c.map((v, i) => v - m[i]); }   // c のうち、頭皮に何も出さない部分：c − L⁺·L·c
function otherConfig10(seed) {           // 種から「別の源の組み合わせ」：2 つの双極子
  rngPush(500 + seed); let c = new Array(2 * pts10.length).fill(0);
  for (let q = 0; q < 2; q++) { let k = rndInt(pts10.length), a = rndRange(0, 2 * Math.PI); c[2 * k] += 30 * Math.cos(a); c[2 * k + 1] += 30 * Math.sin(a); }
  rngPop(); return c;
}
function meanDepth10(x) {                // 強さの 2 乗で重みをつけた、頭皮からの深さの平均 [m]
  let s = 0, w = 0; for (let k = 0; k < pts10.length; k++) { let q = x[2 * k] ** 2 + x[2 * k + 1] ** 2; s += q * (HEAD_R - Math.hypot(pts10[k][0], pts10[k][1])); w += q; }
  return w > 0 ? s / w : 0;
}
function relDiff10(a, b) { let e = 0, n = 0; for (let i = 0; i < a.length; i++) { e += (a[i] - b[i]) ** 2; n += a[i] ** 2; } return Math.sqrt(e / Math.max(n, 1e-300)); }

function drawHead10(cx, cy, rp, x, pot, col, top) {
  let sc = rp / HEAD_R, mx = 1e-9;
  for (let k = 0; k < pts10.length; k++) mx = Math.max(mx, Math.hypot(x[2 * k], x[2 * k + 1]));
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * rp, 2 * rp);
  for (let k = 0; k < pts10.length; k++) {
    let px = cx + pts10[k][0] * sc, py = cy - pts10[k][1] * sc, m = Math.hypot(x[2 * k], x[2 * k + 1]);
    if (m < 0.03 * mx) { noStroke(); fill(...LINEC); ellipse(px, py, 3, 3); continue; }
    let len = 9 + 15 * Math.sqrt(m / mx), ux = x[2 * k] / m, uy = -x[2 * k + 1] / m;
    stroke(...col); strokeWeight(1 + 2.5 * (m / mx)); arrowLine(px - (ux * len) / 2, py - (uy * len) / 2, px + (ux * len) / 2, py + (uy * len) / 2, 4 + 6 * Math.sqrt(m / mx));
  }
  for (let i = 0; i < NELEC10; i++) { let a = (2 * Math.PI * i) / NELEC10; stroke(...INK); strokeWeight(1); fill(...divColor(pot[i] / top)); ellipse(cx + (rp + 11) * Math.sin(a), cy - (rp + 11) * Math.cos(a), 14, 14); }
  return mx;
}

function draw() {
  nightBg();
  hudTitle('逆問題はむずかしい：同じ頭皮の電位をつくる、ちがう源', 'クリック 本当の源を動かす（左の頭）　← → 向きを回す　N 別の解を変える　↑↓ 足すゼロ空間の量（' + fmtN(nullAmt10, 1) + '）　R 最初から　S 画像を保存');
  let rp = 132, cy = 262, cxs = [190, 600, 1010].map((v) => (v * Math.min(width, 1280)) / 1280), top = Math.max(1e-6, ...potA10.map(Math.abs));
  let sols = [solA10, solM10, solB10], pots = [potA10, potM10, potB10], cols = [INK, ORANGE, TEAL];
  let heads = ['本当の源（深い双極子 1 つ）', '最小ノルム解（強さの 2 乗の合計が最小）', '別の解（最小ノルム解 + ゼロ空間）'];
  for (let c = 0; c < 3; c++) {
    noStroke(); fill(...cols[c]); textSize(14); textAlign(CENTER, BASELINE); text(heads[c], cxs[c], 108);
    let mx = drawHead10(cxs[c], cy, rp, sols[c], pots[c], cols[c], top);
    noStroke(); fill(...INK); textSize(13); textAlign(CENTER, BASELINE);
    text('長さ |x| = ' + fmtN(vecNorm(sols[c]), 1) + ' nA·m　いちばん強い矢印 ' + fmtN(mx, 1) + ' nA·m', cxs[c], cy + rp + 44);
    fill(...DIMC); text('深さの平均 ' + fmtN(meanDepth10(sols[c]) * 100, 1) + ' cm　電位の差 ' + (c === 0 ? '（基準）' : (100 * relDiff10(potA10, pots[c])).toExponential(1) + ' %'), cxs[c], cy + rp + 64);
  }
  // ---- 下：3 つの解がつくる頭皮の電位（重なって 1 本に見える）
  let ym = Math.max(0.2, top * 1.2), g = { x: 80, y: 510, w: Math.min(560, width * 0.44), h: 200, x0: 0, x1: NELEC10 - 1, y0: -ym, y1: ym };
  plotAxes(g, '電極の番号（0 = てっぺん、時計回り）', '頭皮の電位 [µV]（3 つの解を重ねて描いている）', [0, 4, 8, 12, 15], [-ym, 0, ym].map((v) => +v.toPrecision(2)));
  stroke(...LINEC); strokeWeight(1); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
  drawCurve(g, potA10, INK, 5); drawCurve(g, potM10, ORANGE, 3); drawCurve(g, potB10, TEAL, 1.2);
  let tx = g.x + g.w + 50, ty = 512;
  note('式 ' + NELEC10 + ' 本（電極の数）に対して、わからない数は ' + 2 * pts10.length + ' 個（' + pts10.length + ' か所 × 2 方向）', tx, ty, INK, 14);
  note('頭皮の電位をまったく変えない組み合わせ（ゼロ空間）：' + (2 * pts10.length - NELEC10) + ' 次元', tx, ty + 26, INK, 14);
  note('最小ノルム解：深い 1 つの源を、頭皮に近い弱い源の広がりで説明する', tx, ty + 62, ORANGE, 13);
  note('（深い源は電位が小さいので、同じ電位を出すには強さが要る → 選ばれにくい）', tx, ty + 82, DIMC, 13);
  note('別の解：見た目はまったくちがうのに、電極の電位は同じ（差は丸め誤差だけ）', tx, ty + 112, TEAL, 13);
  note('どれが本当かは、頭皮の電位だけでは決められない。', tx, ty + 148, INK, 13);
  note('「源は少ない」「皮質の上にある」などの仮定を足して、はじめて答えが決まる', tx, ty + 168, INK, 13);
  note('矢印の長さは、頭ごとに「いちばん強い矢印」に合わせてある', tx, ty + 198, DIMC, 12);
  drawSelfTest();
}
function mousePressed() {
  let rp = 132, cx = (190 * Math.min(width, 1280)) / 1280, cy = 262;
  if (Math.hypot(mouseX - cx, mouseY - cy) < rp) { kTrue10 = nearestPt10(((mouseX - cx) / rp) * HEAD_R, (-(mouseY - cy) / rp) * HEAD_R); solveAll(); }
}
function keyPressed() {
  if (key === LEFT_ARROW) ang10 += Math.PI / 12;
  if (key === RIGHT_ARROW) ang10 -= Math.PI / 12;
  if (key === 'n' || key === 'N') otherSeed10++;
  if (key === UP_ARROW) nullAmt10 = Math.min(3, +(nullAmt10 + 0.5).toFixed(1));
  if (key === DOWN_ARROW) nullAmt10 = Math.max(0, +(nullAmt10 - 0.5).toFixed(1));
  if (key === 'r' || key === 'R') { resetAll(); return false; }
  if (key === 's' || key === 'S') saveCanvas('inverse_problem', 'png');
  solveAll();
  return false;
}

// やってみよう
// 1. 左の頭で、本当の源を頭皮の近くへ動かそう。最小ノルム解は本当の源に近づく？ 深くすると？
// 2. ↓ で「足すゼロ空間の量」を 0 にすると、右の解は何と同じになる？ 3 にすると？ 電位の差は変わる？
// 3. N で別の解をいくつか見よう。「長さ |x|」がいちばん小さいのは、いつもどの解？
// 4. ★ NELEC10 を 8 や 32 にすると、最小ノルム解のぼやけ方はどう変わる？（32 では計算の誤差も見てみよう）

// ---- 自己テスト（乱数は rngPush / rngPop の中だけで使う）
function selfTest() {
  selfTestResults = [];
  buildModel10();
  let k = nearestPt10(0, 0.015), xa = trueSource10(k, Math.PI / 2, P_TRUE10), v = matVec(lead10, xa), xm = minNorm10(v);
  let e1 = relDiff10(v, matVec(lead10, xm)), eg = symEig(gram10), cond = eg.val[0] / eg.val[NELEC10 - 1];
  check('最小ノルム解は電極の電位を再現する：|L·x − v| / |v| = ' + e1.toExponential(1) + ' < 1e-9（L·Lᵀ の条件数 ' + fmtN(cond, 1) + '）', e1 < 1e-9 && vecNorm(v) > 0.1 && cond < 1e4);
  let nv = nullPart10(otherConfig10(1)), xb = xm.map((q, i) => q + nv[i]);
  let lf = Math.sqrt(sumOf(lead10.map((r) => vecDot(r, r)))), e2 = vecNorm(matVec(lead10, nv)) / (lf * vecNorm(nv));
  check('ゼロ空間のベクトル n は 0 でなく（|n| = ' + fmtN(vecNorm(nv), 1) + ' nA·m）、頭皮には何も出さない（|L·n| / (|L|·|n|) = ' + e2.toExponential(1) + ' < 1e-9）', vecNorm(nv) > 1 && e2 < 1e-9);
  let dx = relDiff10(xa, xb), dv = relDiff10(v, matVec(lead10, xb));
  check('本当の源と別の解は大きくちがう（差 / 大きさ = ' + fmtN(dx, 2) + ' > 0.5）のに、頭皮の電位の差は 1 % 未満（' + dv.toExponential(1) + '）', dx > 0.5 && dv < 0.01);
  check('3 つの解の中で、最小ノルム解の長さがいちばん小さい（' + fmtN(vecNorm(xm), 2) + ' < 本当 ' + fmtN(vecNorm(xa), 1) + '、別の解 ' + fmtN(vecNorm(xb), 1) + ' nA·m）', vecNorm(xm) < vecNorm(xa) && vecNorm(xm) < vecNorm(xb));
  let cs = Math.abs(vecDot(xm, nv)) / (vecNorm(xm) * vecNorm(nv));
  check('最小ノルム解はゼロ空間と直交する（cos = ' + cs.toExponential(1) + ' < 1e-9）→ 何を足しても長くなるだけ', cs < 1e-9);
  let d0 = meanDepth10(xa), d1 = meanDepth10(xm);
  check('深い源（深さ ' + fmtN(d0 * 100, 1) + ' cm）の最小ノルム解は、頭皮に近いほうへ寄る（深さの平均 ' + fmtN(d1 * 100, 1) + ' cm）', d1 < 0.7 * d0 && d1 > 0);
  let x2 = minNorm10(v.map((q) => -2 * q)), lin = true; for (let i = 0; i < xm.length; i++) if (!near(x2[i], -2 * xm[i], 1e-9 * (1 + Math.abs(xm[i])))) lin = false;
  check('逆問題の解き方は線形：電位を −2 倍にすると解も −2 倍。源の候補は ' + pts10.length + ' か所で、未知数 ' + 2 * pts10.length + ' > 式 ' + NELEC10, lin && 2 * pts10.length > NELEC10 && lead10.length === NELEC10);
  reportSelfTest();
}

// ==================================================
// ここから下は「脳をはかる道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜の記録室：藍色の部屋、ラベンダーの波形、オレンジの合図）
const NIGHT = [20, 22, 43];              // 背景（夜の藍色）
const INK = [236, 232, 224];             // 文字（オフホワイト）
const LAV = [178, 160, 255], ORANGE = [255, 160, 88], TEAL = [104, 204, 222], OKC = [112, 214, 152], BADC = [255, 112, 112];
const DIMC = [156, 159, 194], PANEL = [30, 33, 62], LINEC = [70, 74, 116];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function nightBg() { background(...NIGHT); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
// ---- 頭のモデル：頭を「均一な導体が無限に広がったもの」とみなした簡単なモデル（頭蓋骨や空気との境目は無視）
// 電流双極子 p（位置 s）が点 e につくる電位：V = p·(e − s) / (4πσ |e − s|³)
const SIGMA = 0.33;                    // 導電率 σ [S/m]（脳の組織のおおよその値）
const HEAD_R = 0.09;                   // 頭の半径 [m]（9 cm の球とみなす）
function dipoleUv(px, py, pz, sx, sy, sz, ex, ey, ez) {   // p は [nA·m]、位置は [m] → 電位 [µV]
  let dx = ex - sx, dy = ey - sy, dz = ez - sz, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(Math.max(r2, 1e-8));
  return ((px * dx + py * dy + pz * dz) * 1e-3) / (4 * Math.PI * SIGMA * r * r * r);   // 1 nA·m = 1e-9 A·m、1 V = 1e6 µV
}
// 国際 10–20 法の 19 個の電極（おおよその位置）：[名前, 頭のてっぺん Cz からの角度°, 向き°（0 = 前、+ = 右）]
const E1020 = [['Fp1', 90, -18], ['Fp2', 90, 18], ['F7', 90, -54], ['F3', 62, -40], ['Fz', 45, 0], ['F4', 62, 40], ['F8', 90, 54],
  ['T3', 90, -90], ['C3', 45, -90], ['Cz', 0, 0], ['C4', 45, 90], ['T4', 90, 90],
  ['T5', 90, -126], ['P3', 62, -140], ['Pz', 45, 180], ['P4', 62, 140], ['T6', 90, 126], ['O1', 90, -162], ['O2', 90, 162]];
function ePos(i) {                     // 電極 i の 3 次元の位置 [m]（x = 右、y = 前、z = 上）
  let th = (E1020[i][1] * Math.PI) / 180, az = (E1020[i][2] * Math.PI) / 180;
  return [HEAD_R * Math.sin(th) * Math.sin(az), HEAD_R * Math.sin(th) * Math.cos(az), HEAD_R * Math.cos(th)];
}
function eFlat(i) {                    // 上から見た図での位置（−1〜1。Cz からの角度に比例して外へ）
  let rr = E1020[i][1] / 100, az = (E1020[i][2] * Math.PI) / 180;
  return [rr * Math.sin(az), rr * Math.cos(az)];
}
function eIndex(name) { for (let i = 0; i < E1020.length; i++) if (E1020[i][0] === name) return i; return -1; }
function drawHeadOutline(cx, cy, r) {  // 上から見た頭（上が鼻）
  noFill(); stroke(...DIMC); strokeWeight(2); ellipse(cx, cy, 2 * r, 2 * r);
  line(cx - r * 0.1, cy - r * 0.995, cx, cy - r * 1.1); line(cx + r * 0.1, cy - r * 0.995, cx, cy - r * 1.1);
  arc(cx - r, cy, r * 0.14, r * 0.34, Math.PI / 2, (3 * Math.PI) / 2); arc(cx + r, cy, r * 0.14, r * 0.34, -Math.PI / 2, Math.PI / 2);
}
function divColor(t) {                 // −1〜+1 → 青（−）・暗い色（0）・オレンジ（+）
  t = clampv(t, -1, 1); let a = Math.abs(t), c = t >= 0 ? [255, 150, 70] : [90, 150, 255], z = [34, 37, 68];
  return [z[0] + (c[0] - z[0]) * a, z[1] + (c[1] - z[1]) * a, z[2] + (c[2] - z[2]) * a];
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
