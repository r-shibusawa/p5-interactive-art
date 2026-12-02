// ============================================
// 08 見て自分の動きを知る（ビジュアルオドメトリ）─ 真下を向いたカメラ（ドローンやマウスのセンサのように）が床の模様を撮りながら動く
//   ① 角（コーナー）を見つける：ハリスの方法（明るさの変化が縦にも横にも大きい所）
//   ② 前の画像の角と、今の画像の角を、まわりの小さな模様（パッチ）が似ているもの同士で対応づける
//   ③ 対応する点の組から、回転 + 平行移動を最小二乗で求める（06 と同じカブシュ法）→ つなげると自分の通った道になる
//   1 歩ごとの小さな誤差が足し算でたまり、推定の道は本当の道からだんだんずれていく（ドリフト）
// スペース 止める/動く / R 最初から / N 画像のノイズ / ↑↓ 使う角の数 / 1 2 速さ
// ============================================

const TEX = 512, CW = 120;              // ★ 床の模様の大きさ、カメラの画像の大きさ（画素）
let nCorners = 40, imgNoise = 0.01, running = true, speed = 1;
let inlierFlags = [], texArr, texPix, prevImg = null, prevCorners = [], shownImg = null, shownCorners = [], curImg = null, curCorners = [], matches = [], sNow = 0, truePath = [], estPath = [], estPose = null, errHist = [], camPixA, camPixB;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  texArr = makeTexture(5); texPix = makePix(TEX / 2, TEX / 2);
  for (let j = 0; j < TEX / 2; j++) for (let i = 0; i < TEX / 2; i++) { let v = 255 * texArr[2 * j * TEX + 2 * i]; setPix(texPix, i, j, [v * 0.55, v * 0.62, v * 0.7]); }
  camPixA = makePix(CW, CW); camPixB = makePix(CW, CW); restart();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function hash3(i, j, k) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, k) { let i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return hash3(i, j, k) * (1 - a) * (1 - b) + hash3(i + 1, j, k) * a * (1 - b) + hash3(i, j + 1, k) * (1 - a) * b + hash3(i + 1, j + 1, k) * a * b; }
function makeTexture(sd) {              // ★ 床の模様：なめらかなむら + 四角いタイル（角がたくさんできる）
  seedRng(sd); let t = new Float32Array(TEX * TEX);
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) t[y * TEX + x] = 0.35 + 0.25 * vnoise(x / 40, y / 40, 1) + 0.1 * vnoise(x / 9, y / 9, 2);
  for (let k = 0; k < 420; k++) { let x0 = rndInt(0, TEX - 24), y0 = rndInt(0, TEX - 24), w = rndInt(5, 18), h = rndInt(5, 18), v = rnd(); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) t[y * TEX + x] = 0.15 + 0.8 * v; }
  return t;
}
function texAt(t, x, y) { x = clampv(x, 0, TEX - 1.001); y = clampv(y, 0, TEX - 1.001); let i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = j * TEX + i; return t[k] * (1 - a) * (1 - b) + t[k + 1] * a * (1 - b) + t[k + TEX] * (1 - a) * b + t[k + TEX + 1] * a * b; }
// ★ カメラの画像：位置 (x, y)、向き th のカメラが見る床。画像の点 q（中心からの位置）は床の c + R(th) q
function grabImage(t, pose, noise) {
  let out = new Float32Array(CW * CW), c = Math.cos(pose.th), s = Math.sin(pose.th);
  for (let v = 0; v < CW; v++) for (let u = 0; u < CW; u++) { let qx = u - CW / 2, qy = v - CW / 2; out[v * CW + u] = texAt(t, pose.x + c * qx - s * qy, pose.y + s * qx + c * qy) + (noise ? noise * randn() : 0); }
  return out;
}
// ★ ハリスの角：勾配 (Ix, Iy) の 5×5 の合計で M = [[ΣIx², ΣIxIy], [ΣIxIy, ΣIy²]]、強さ = det M − 0.05 (tr M)²
function harris(img, n) {
  let W = CW, ix = new Float32Array(W * W), iy = new Float32Array(W * W), resp = new Float32Array(W * W);
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { ix[y * W + x] = (img[y * W + x + 1] - img[y * W + x - 1]) / 2; iy[y * W + x] = (img[(y + 1) * W + x] - img[(y - 1) * W + x]) / 2; }
  for (let y = 3; y < W - 3; y++) for (let x = 3; x < W - 3; x++) {
    let a = 0, b = 0, c = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { let k = (y + dy) * W + x + dx; a += ix[k] * ix[k]; b += ix[k] * iy[k]; c += iy[k] * iy[k]; }
    resp[y * W + x] = a * c - b * b - 0.05 * (a + c) * (a + c);
  }
  let cand = [];
  for (let y = 9; y < W - 9; y++) for (let x = 9; x < W - 9; x++) {
    let r = resp[y * W + x]; if (r <= 1e-6) continue; let isMax = true;
    for (let dy = -3; dy <= 3 && isMax; dy++) for (let dx = -3; dx <= 3; dx++) if ((dx || dy) && resp[(y + dy) * W + x + dx] >= r) { isMax = false; break; }
    if (isMax) cand.push({ x, y, r });
  }
  cand.sort((p, q) => q.r - p.r); return cand.slice(0, n).map((p) => ({ x: p.x, y: p.y, r: p.r, d: patchOf(img, p.x, p.y) }));
}
function patchOf(img, x, y) {           // まわり 9×9 の明るさ（平均を引いて大きさをそろえる）
  let p = []; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) p.push(img[(y + dy) * CW + x + dx]);
  let m = sumOf(p) / p.length, sd = Math.sqrt(p.reduce((s, v) => s + (v - m) ** 2, 0) / p.length) || 1; return p.map((v) => (v - m) / sd);
}
function ssd(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; }
function matchCorners(A, B) {           // A の各角に、B のいちばん似た角（2 番目よりはっきり良く、たがいにいちばん）
  let out = [];
  A.forEach((a, i) => {
    let best = -1, bd = Infinity, sec = Infinity; B.forEach((b, j) => { let d = ssd(a.d, b.d); if (d < bd) { sec = bd; bd = d; best = j; } else if (d < sec) sec = d; });
    if (best < 0 || bd > 0.7 * sec) return;
    let back = 0, bb = Infinity; A.forEach((a2, k) => { let d = ssd(a2.d, B[best].d); if (d < bb) { bb = d; back = k; } });
    if (back === i) out.push([i, best]);
  });
  return out;
}
// ★ 動きの推定：今の画像の点 → 前の画像の点 を重ねる回転と平行移動
//   まちがった対応がまざるので、2 組ずつ全部ためして（RANSAC を総当たりで）いちばん多くの組が 1.5 画素以内に合うものを選び、その組だけで最小二乗
function estimateMotion(A, B, m) {
  let P = m.map((q) => [B[q[1]].x - CW / 2, B[q[1]].y - CW / 2]), Q = m.map((q) => [A[q[0]].x - CW / 2, A[q[0]].y - CW / 2]);
  if (P.length < 3) return null;
  let inl = (kb) => P.map((p, i) => Math.hypot(kb.Rm[0][0] * p[0] + kb.Rm[0][1] * p[1] + kb.tv[0] - Q[i][0], kb.Rm[1][0] * p[0] + kb.Rm[1][1] * p[1] + kb.tv[1] - Q[i][1]) < 1.5);
  let bestK = null, bestN = -1;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let kb = kabsch2([P[i], P[j]], [Q[i], Q[j]]), n = inl(kb).filter((k) => k).length; if (n > bestN) { bestN = n; bestK = kb; } }
  let keep = inl(bestK); if (bestN < 3) return null;
  let kb = kabsch2(P.filter((_, i) => keep[i]), Q.filter((_, i) => keep[i]));
  return { th: kb.th, x: kb.tv[0], y: kb.tv[1], used: bestN, keep };
}
function truePoseAt(s) { return { x: 256 + 150 * Math.sin(0.6 * s), y: 256 + 120 * Math.sin(0.9 * s + 0.5), th: 0.6 * Math.sin(0.45 * s) }; }
function composeP(p, d) { let c = Math.cos(p.th), s = Math.sin(p.th); return { th: p.th + d.th, x: p.x + c * d.x - s * d.y, y: p.y + s * d.x + c * d.y }; }
function restart() {
  seedRng(11); sNow = 0; let p0 = truePoseAt(0); estPose = Object.assign({}, p0); truePath = [p0]; estPath = [estPose]; errHist = [0];
  prevImg = grabImage(texArr, p0, imgNoise); prevCorners = harris(prevImg, nCorners); curImg = prevImg; curCorners = prevCorners; shownImg = prevImg; shownCorners = prevCorners; matches = []; inlierFlags = [];
}
function voStep() {
  sNow += 0.035 * speed; let tp = truePoseAt(sNow);
  curImg = grabImage(texArr, tp, imgNoise); curCorners = harris(curImg, nCorners); matches = matchCorners(prevCorners, curCorners);
  let mo = estimateMotion(prevCorners, curCorners, matches); if (mo) estPose = composeP(estPose, mo); inlierFlags = mo ? mo.keep : [];
  truePath.push(tp); estPath.push(estPose); errHist.push(Math.hypot(tp.x - estPose.x, tp.y - estPose.y)); if (truePath.length > 1500) restart();
  [shownImg, shownCorners] = [prevImg, prevCorners];   // 表示用に「1 つ前」を残す
  [prevImg, prevCorners] = [curImg, curCorners];
}

function draw() {
  background(...BG);
  if (running && frameCount % 4 === 0) voStep();
  hudTitle('見て自分の動きを知る：角を対応づけて、1 歩ずつの動きを足していく', 'スペース ' + (running ? '止める' : '動く') + '　R 最初から　N 画像のノイズ ' + fmtN(imgNoise, 2) + '　↑↓ 角の数 ' + nCorners + '　1 2 速さ ×' + speed + '　' + (truePath.length - 1) + ' 歩');
  let mx = 30, my = 110, ms = Math.min(430, height - 200) / TEX;
  showPix(texPix, mx, my, TEX * ms, TEX * ms);
  let path = (arr, col) => { stroke(...col); strokeWeight(2.5); polyline(arr.map((p) => [mx + p.x * ms, my + p.y * ms])); };
  path(truePath, LID); path(estPath, MAG);
  let tp = truePath[truePath.length - 1], c = Math.cos(tp.th), s = Math.sin(tp.th), h = CW / 2;
  stroke(...AMB); strokeWeight(1.5); noFill(); beginShape(); for (let [a, b] of [[-h, -h], [h, -h], [h, h], [-h, h]]) vertex(mx + (tp.x + c * a - s * b) * ms, my + (tp.y + s * a + c * b) * ms); endShape(CLOSE);
  note('床の模様　緑 = 本当の道　マゼンタ = 推定　黄 = 視野', mx, my - 10, INK, 13);
  // ---- カメラの 2 枚と対応
  let cx = mx + TEX * ms + 30, cs = Math.min(2.2, (width - cx - 60) / (2 * CW + 10));
  for (let k = 0; k < CW * CW; k++) { let a = 255 * clampv(shownImg[k], 0, 1), b = 255 * clampv(curImg[k], 0, 1); setPix(camPixA, k % CW, Math.floor(k / CW), [a, a, a]); setPix(camPixB, k % CW, Math.floor(k / CW), [b, b, b]); }
  let bx2 = cx + CW * cs + 10;
  showPix(camPixA, cx, my, CW * cs, CW * cs); showPix(camPixB, bx2, my, CW * cs, CW * cs);
  note('1 歩前の画像', cx, my - 10, INK, 13); note('今の画像（角 = ○、線 = 対応）', bx2, my - 10, INK, 13);
  noFill(); strokeWeight(1.5);
  for (let q of shownCorners) { stroke(...AMB); circle(cx + (q.x + 0.5) * cs, my + (q.y + 0.5) * cs, 9); }
  for (let q of curCorners) { stroke(...AMB); circle(bx2 + (q.x + 0.5) * cs, my + (q.y + 0.5) * cs, 9); }
  stroke(...LID, 170); strokeWeight(1);
  for (let k = 0; k < matches.length; k++) { let m = matches[k], a = shownCorners[m[0]], b = curCorners[m[1]]; stroke(...(inlierFlags[k] ? LID : CORAL), 170); line(cx + (a.x + 0.5) * cs, my + (a.y + 0.5) * cs, bx2 + (b.x + 0.5) * cs, my + (b.y + 0.5) * cs); }
  let ty = my + CW * cs + 30;
  note('角 ' + curCorners.length + ' 個、対応 ' + matches.length + ' 組（緑 = 動きに合う ' + inlierFlags.filter((k) => k).length + ' 組、コーラル = まちがい）', cx, ty, INK, 14);
  note('推定の位置のずれ ' + fmtN(errHist[errHist.length - 1], 1) + ' 画素　向きのずれ ' + fmtN((wrapAng(estPose.th - tp.th) * 180) / Math.PI, 1) + '°', cx, ty + 24, MAG, 14);
  let g = { x: cx + 30, y: ty + 70, w: width - cx - 70, h: Math.max(80, height - ty - 150), x0: 0, x1: Math.max(100, errHist.length), y0: 0, y1: Math.max(10, Math.ceil(Math.max(...errHist) / 10) * 10) };
  plotAxes(g, '歩', '位置のずれ（画素）：たまっていく（ドリフト）', [0, g.x1], [0, g.y1]);
  drawCurve(g, errHist, MAG, 2);
  note('ずれを直すには、前に来た場所に気づいて全体を直す（09 のループ閉じ込み）', cx, g.y + g.h + 50, DIMC, 13);
  drawSelfTest();
}

function keyPressed() {
  if (key === ' ') running = !running;
  if (key === 'r' || key === 'R') restart();
  if (key === 'n' || key === 'N') { imgNoise = imgNoise === 0.01 ? 0.05 : imgNoise === 0.05 ? 0 : 0.01; restart(); }
  if (key === UP_ARROW) { nCorners = Math.min(80, nCorners + 10); restart(); }
  if (key === DOWN_ARROW) { nCorners = Math.max(10, nCorners - 10); restart(); }
  if (key === '1') speed = 1;
  if (key === '2') speed = 2;
  return false;
}

// やってみよう
// 1. N でノイズを 0.05 にすると、ドリフトは速くなる？ 対応の線にまちがいは増える？
// 2. 角の数を 10 にするとどうなる？ 80 では？
// 3. 2 で速くすると、1 歩の動きが大きくなる。対応づけはうまくいく？
// 4. 模様のない床（makeTexture のタイルを 0 枚）にすると、角は見つかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let P = [], d0 = { th: 0.05, x: 3.2, y: -1.7 }; for (let k = 0; k < 20; k++) P.push([rndIn(-50, 50), rndIn(-50, 50)]);
  let Q = P.map((p) => [Math.cos(d0.th) * p[0] - Math.sin(d0.th) * p[1] + d0.x, Math.sin(d0.th) * p[0] + Math.cos(d0.th) * p[1] + d0.y]), kb = kabsch2(P, Q);
  check('正しい対応点の組からは、回転と平行移動がぴったり求まる（1e-9）', near(kb.th, d0.th, 1e-9) && near(kb.tv[0], d0.x, 1e-9) && near(kb.tv[1], d0.y, 1e-9));
  let sq = new Float32Array(CW * CW); for (let y = 40; y < 80; y++) for (let x = 40; x < 80; x++) sq[y * CW + x] = 1;
  let hs = harris(sq, 10), nearCorner = hs.length > 0 && hs.slice(0, 4).every((q) => [40, 79].some((v) => Math.abs(q.x - v) <= 2) && [40, 79].some((v) => Math.abs(q.y - v) <= 2));
  check('白い四角の画像：ハリスの角は四角の 4 つの角に出る（辺や平らな所には出ない）', hs.length >= 4 && nearCorner);
  let tex = makeTexture(5), pA = truePoseAt(1), pB = truePoseAt(1.035), iA = grabImage(tex, pA, 0), iB = grabImage(tex, pB, 0), cA = harris(iA, 40), cB = harris(iB, 40), m = matchCorners(cA, cB), mo = estimateMotion(cA, cB, m);
  let cT = Math.cos(-pA.th), sT = Math.sin(-pA.th), dx = pB.x - pA.x, dy = pB.y - pA.y, tr = { th: pB.th - pA.th, x: cT * dx - sT * dy, y: sT * dx + cT * dy };
  check('ノイズなしの 2 枚：推定の動きのずれ 回転 ' + fmtN((Math.abs(mo.th - tr.th) * 180) / Math.PI, 2) + '° < 0.5°、移動 ' + fmtN(Math.hypot(mo.x - tr.x, mo.y - tr.y), 2) + ' 画素 < 0.5', m.length >= 10 && Math.abs(mo.th - tr.th) < 0.0087 && Math.hypot(mo.x - tr.x, mo.y - tr.y) < 0.5);
  let est = truePoseAt(0), worst = 0;
  for (let k = 1; k <= 40; k++) { let a = truePoseAt((k - 1) * 0.035), b = truePoseAt(k * 0.035), c = Math.cos(-a.th), s = Math.sin(-a.th); est = composeP(est, { th: b.th - a.th, x: c * (b.x - a.x) - s * (b.y - a.y), y: s * (b.x - a.x) + c * (b.y - a.y) }); worst = Math.max(worst, Math.hypot(est.x - b.x, est.y - b.y)); }
  check('1 歩ずつの動きが正しければ、40 歩つなげても本当の道と同じ（ずれは推定の誤差だけから来る）', worst < 1e-9);
  check('同じ画像どうし：すべての角が自分自身と対応する', matchCorners(cA, cA).every((q) => q[0] === q[1]) && matchCorners(cA, cA).length === cA.length);
  reportSelfTest();
}

// ==================================================
// ここから下は「空間知覚の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（点群の夜：黒い夜空に、LiDAR の緑と深さのマゼンタ）
const BG = [10, 12, 17];                // 背景（ほぼ黒）
const INK = [236, 240, 245];            // 文字（白）
const LID = [70, 236, 140], MAG = [226, 72, 176], SKY = [90, 180, 245], AMB = [250, 196, 84], VIO = [160, 132, 245], CORAL = [250, 120, 100];
const DIMC = [140, 148, 162], PANEL = [24, 28, 37], LINEC = [58, 66, 82];
function clampv(v, a, b) { return v < a ? a : v > b ? b : v !== v ? a : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(tt, sub) {            // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(tt, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function mixCol(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
// ★ 深さの色：近い = マゼンタ → 紫 → 青 → 遠い = 緑（u = 0〜1）
const DEPTH_STOPS = [[255, 80, 190], [170, 90, 245], [70, 150, 245], [50, 210, 190], [90, 240, 120]];
function depthCol(u) {
  u = clampv(u, 0, 1) * (DEPTH_STOPS.length - 1); let i = Math.min(DEPTH_STOPS.length - 2, Math.floor(u));
  return mixCol(DEPTH_STOPS[i], DEPTH_STOPS[i + 1], u - i);
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let a = rngState;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
function rndInt(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rndIn(a, b) { return a + (b - a) * rnd(); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
// ---- 3 次元のベクトルと回転（行列は 3×3 の配列 [[..],[..],[..]]）
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vMul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function vLen(a) { return Math.hypot(a[0], a[1], a[2]); }
function vUnit(a) { let L = vLen(a) || 1; return [a[0] / L, a[1] / L, a[2] / L]; }
function mMul(A, B) { let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
function mVec(A, v) { return [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]]; }
function mTr(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
function mDet(A) { return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); }
function rotXm(a) { let c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
function rotYm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
function rotZm(a) { let c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; }
function orthoErr(A) {                 // RᵀR と単位行列のずれ（回転なら 0）
  let P = mMul(mTr(A), A), e = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(P[i][j] - (i === j ? 1 : 0))); return e;
}
// ---- 見るための視点（自前の透視投影）。世界は y が上。yaw = 左右に回す、pitch = 見下ろす角度
function makeView(yaw, pitch, dist, f, cx, cy, target) {
  return { rot: mMul(rotXm(-pitch), rotYm(yaw)), dist, f, cx, cy, tg: target || [0, 0, 0] };
}
function viewCam(vw, p) { let q = mVec(vw.rot, vSub(p, vw.tg)); return [q[0], -q[1], q[2] + vw.dist]; }   // 視点のカメラ座標（z = 奥行き）
function viewPt(vw, p) {               // 画面の [x, y, 奥行き]。視点の後ろなら null
  let c = viewCam(vw, p); if (c[2] < 0.05) return null;
  return [vw.cx + (vw.f * c[0]) / c[2], vw.cy + (vw.f * c[1]) / c[2], c[2]];
}
function viewLine(vw, a, b) {          // 線分を描く（視点の手前で切る）
  let ca = viewCam(vw, a), cb = viewCam(vw, b), nz = 0.05;
  if (ca[2] < nz && cb[2] < nz) return;
  if (ca[2] < nz) { let u = (nz - ca[2]) / (cb[2] - ca[2]); ca = [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, nz]; }
  if (cb[2] < nz) { let u = (nz - cb[2]) / (ca[2] - cb[2]); cb = [cb[0] + (ca[0] - cb[0]) * u, cb[1] + (ca[1] - cb[1]) * u, nz]; }
  line(vw.cx + (vw.f * ca[0]) / ca[2], vw.cy + (vw.f * ca[1]) / ca[2], vw.cx + (vw.f * cb[0]) / cb[2], vw.cy + (vw.f * cb[1]) / cb[2]);
}
// ---- 小さな線形代数（連立方程式、対称行列の固有値（ヤコビ法）、2×2 の特異値分解、2 次元のカブシュ法）
function solveLin(A, b) {              // A x = b をガウスの消去法（部分ピボット）で。解けなければ null
  let n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { let f = M[r][c] / M[c][c]; if (f !== 0) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function jacobiEig(S) {                // 対称行列 → { vals: 大きい順, vecs: vecs[k] = k 番目の固有ベクトル }
  let n = S.length, A = S.map((r) => r.slice()), V = S.map((_, i) => S.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      let th = (A[q][q] - A[p][p]) / (2 * A[p][q]), tt = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(tt * tt + 1), s = tt * c;
      for (let k = 0; k < n; k++) { let akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { let apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { let vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  let idx = [...Array(n).keys()].sort((a, b) => A[b][b] - A[a][a]);
  return { vals: idx.map((i) => A[i][i]), vecs: idx.map((i) => V.map((r) => r[i])) };
}
function pcaNormal(pts) {              // 点の集まりの共分散 → いちばん小さい固有値の向き = 法線（PCA）
  let m = [0, 0, 0]; for (let p of pts) m = vAdd(m, p); m = vMul(m, 1 / Math.max(1, pts.length));
  let C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let p of pts) { let d = vSub(p, m); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  let e = jacobiEig(C); return { n: e.vecs[2], mean: m, vals: e.vals };
}
function svd2(a, b, c, d) {            // 2×2 行列 [[a, b], [c, d]] = U Σ Vᵀ（U・V は回転か鏡映、σ1 ≥ σ2 ≥ 0）
  let e = (a + d) / 2, f = (a - d) / 2, g = (c + b) / 2, h = (c - b) / 2;
  let q = Math.hypot(e, h), r = Math.hypot(f, g), a1 = Math.atan2(g, f), a2 = Math.atan2(h, e);
  let th = (a2 - a1) / 2, ph = (a2 + a1) / 2, s2 = q - r;
  let U = [[Math.cos(ph), -Math.sin(ph)], [Math.sin(ph), Math.cos(ph)]], V = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]];   // M = Rot(φ) Σ Rot(θ)  → V = Rot(θ)ᵀ
  if (s2 < 0) { s2 = -s2; V = [[V[0][0], -V[0][1]], [V[1][0], -V[1][1]]]; }   // 鏡映を V に入れて σ2 を正に
  return { U, S: [q + r, s2], V };
}
// ★ カブシュ法（2 次元）：対応する点の組 P[i] → Q[i] を重ねる回転 Rm と平行移動 tv（二乗誤差が最小、閉じた式）
function kabsch2(P, Q) {
  let n = P.length, pc = [0, 0], qc = [0, 0];
  for (let i = 0; i < n; i++) { pc[0] += P[i][0] / n; pc[1] += P[i][1] / n; qc[0] += Q[i][0] / n; qc[1] += Q[i][1] / n; }
  let H = [0, 0, 0, 0];                // H = Σ (p − p の平均)(q − q の平均)ᵀ
  for (let i = 0; i < n; i++) { let px = P[i][0] - pc[0], py = P[i][1] - pc[1], qx = Q[i][0] - qc[0], qy = Q[i][1] - qc[1]; H[0] += px * qx; H[1] += px * qy; H[2] += py * qx; H[3] += py * qy; }
  let sv = svd2(H[0], H[1], H[2], H[3]), U = sv.U, V = sv.V;
  let dU = U[0][0] * U[1][1] - U[0][1] * U[1][0], dV = V[0][0] * V[1][1] - V[0][1] * V[1][0], s = dU * dV < 0 ? -1 : 1;   // 鏡映にならないように
  let Rm = [[0, 0], [0, 0]];           // Rm = V diag(1, s) Uᵀ
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) Rm[i][j] = V[i][0] * U[j][0] + s * V[i][1] * U[j][1];
  let tv = [qc[0] - (Rm[0][0] * pc[0] + Rm[0][1] * pc[1]), qc[1] - (Rm[1][0] * pc[0] + Rm[1][1] * pc[1])];
  return { Rm, tv, th: Math.atan2(Rm[1][0], Rm[0][0]) };
}
function wrapAng(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }   // −π〜π に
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xOff) {   // arr[i] を x = i (+ xOff) に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, i + (xOff || 0)), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  push(); noStroke(); triangle(x2, y2, x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5, x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5); pop();
}
// ---- 画素の道具：小さな画像を配列で計算して、拡大して描く（たくさんの点を 1 つずつ描くより速い）
function makePix(w, h) { let im = createImage(w, h); im.loadPixels(); return im; }
function setPix(im, x, y, c, a) { let i = 4 * (y * im.width + x); im.pixels[i] = c[0]; im.pixels[i + 1] = c[1]; im.pixels[i + 2] = c[2]; im.pixels[i + 3] = a === undefined ? 255 : a; }
function showPix(im, x, y, w, h) { im.updatePixels(); push(); noSmooth(); image(im, x, y, w, h); pop(); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
