// ============================================
// 05 法線と物体の切り分け ─ 机の上の物を、点群だけから数える
//   ① 法線：各点の近くの点（k 個）を集めて PCA（道具の estimateNormals）。いちばん散らばらない向き = 面に垂直な向き（PCA はシリーズ 60）
//   ② 床を取る：法線が上向きで、高さがほぼ 0 の点は「机の面」
//   ③ 残りを距離でまとめる：半径 r 以内の点を次々にたどってつながった点を 1 つの物にする（クラスタリングはシリーズ 61）
// ← → まとめる半径 r / ↑↓ 物の数 / N 法線を表示 / G ノイズ / R 並べ直す / ドラッグ 回す
// ============================================

const KNN = 12;                         // ★ 法線を求めるときの近くの点の数
let joinR = 0.12;                       // ★ まとめる半径（m）
let nObj = 5, noiseS = 0.004, showN = true, seedNo = 3, yaw = 0.5, pitchV = 0.55, dragFrom = null;
let sc5 = null;                         // { pts, nrm, isFloor, lab, clusters, truthCount }
const CL_COLS = [[226, 72, 176], [70, 236, 140], [90, 180, 245], [250, 196, 84], [160, 132, 245], [250, 120, 100], [120, 230, 230], [230, 230, 120]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ★ 机の上の物：箱・円柱・球を重ならないように置いて、表面に点をまく
function makeTable(cnt, sd, sig) {
  seedRng(sd); let objs = [], pts = [], src = [];
  for (let tries = 0; objs.length < cnt && tries < 500; tries++) {
    let o = { kind: rndInt(0, 2), x: rndIn(-1.3, 1.3), z: rndIn(-0.9, 0.9), s: rndIn(0.15, 0.28), h: rndIn(0.2, 0.5) };
    if (objs.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > q.s + o.s + 0.3)) objs.push(o);
  }
  let add = (p, id) => { pts.push([p[0] + sig * randn(), p[1] + sig * randn(), p[2] + sig * randn()]); src.push(id); };
  for (let i = 0; i < 1500; i++) {                                          // 机の面（物の下は見えない）
    let p = [rndIn(-1.8, 1.8), 0, rndIn(-1.3, 1.3)];
    if (objs.every((o) => (o.kind === 1 || o.kind === 2 ? Math.hypot(p[0] - o.x, p[2] - o.z) > o.s : Math.max(Math.abs(p[0] - o.x), Math.abs(p[2] - o.z)) > o.s))) add(p, -1);
  }
  objs.forEach((o, id) => {
    for (let i = 0; i < 260; i++) {
      let u = rnd(), v = rnd(), w = rnd(), p;
      if (o.kind === 0) { let f = Math.floor(u * 5), a = (2 * v - 1) * o.s, b = w;   // 箱：上の面と 4 つの横の面
        p = f === 0 ? [o.x + a, o.h, o.z + (2 * w - 1) * o.s] : f === 1 ? [o.x + o.s, b * o.h, o.z + a] : f === 2 ? [o.x - o.s, b * o.h, o.z + a] : f === 3 ? [o.x + a, b * o.h, o.z + o.s] : [o.x + a, b * o.h, o.z - o.s]; }
      else if (o.kind === 1) { let th = 2 * Math.PI * u; p = v < 0.3 ? [o.x + o.s * Math.sqrt(w) * Math.cos(th), o.h, o.z + o.s * Math.sqrt(w) * Math.sin(th)] : [o.x + o.s * Math.cos(th), w * o.h, o.z + o.s * Math.sin(th)]; }   // 円柱
      else { let th = 2 * Math.PI * u, ph = Math.acos(1 - 2 * v); p = [o.x + o.s * Math.sin(ph) * Math.cos(th), o.s + o.s * Math.cos(ph), o.z + o.s * Math.sin(ph) * Math.sin(th)]; }   // 球（机にのっている）
      add(p, id);
    }
  });
  return { objs, pts, src };
}
// ★ ユークリッド・クラスタリング：半径 r 以内でつながっている点を、順にたどって 1 つにまとめる
function euclidClusters(pts, keep, rad, minSize) {
  let hs = buildHash(pts, rad), lab = new Array(pts.length).fill(-1), clusters = [];
  for (let s = 0; s < pts.length; s++) {
    if (!keep[s] || lab[s] >= 0) continue;
    let id = clusters.length, stack = [s], mem = []; lab[s] = id;
    while (stack.length) { let i = stack.pop(); mem.push(i); for (let j of nearby(hs, pts[i], rad)) if (keep[j] && lab[j] < 0 && vLen(vSub(pts[j], pts[i])) <= rad) { lab[j] = id; stack.push(j); } }
    clusters.push(mem);
  }
  let big = clusters.filter((c) => c.length >= minSize), fin = new Array(pts.length).fill(-1);
  big.forEach((c, k) => c.forEach((i) => (fin[i] = k)));
  return { lab: fin, clusters: big };
}
function analyse(tb, rad) {
  let hs = buildHash(tb.pts, 0.16), nrm = estimateNormals(tb.pts, hs, KNN, [0, 3, -3]);
  let isFloor = tb.pts.map((p, i) => Math.abs(nrm[i][1]) > 0.9 && p[1] < 0.03);   // ★ 床の規則：法線が上向き、高さ 3 cm 未満
  let cl = euclidClusters(tb.pts, isFloor.map((f) => !f), rad, 15);
  return { nrm, isFloor, lab: cl.lab, clusters: cl.clusters };
}
function rebuild() { let tb = makeTable(nObj, seedNo, noiseS); sc5 = Object.assign({ tb }, analyse(tb, joinR)); }

function draw() {
  background(...BG);
  hudTitle('法線と物体の切り分け：机の上の物を点群から数える', '← → まとめる半径 r = ' + fmtN(joinR * 100, 0) + ' cm　↑↓ 物の数 ' + nObj + '　N 法線 ' + (showN ? 'ON' : 'OFF') + '　G ノイズ ' + fmtN(noiseS * 1000, 0) + ' mm　R 並べ直す　ドラッグ 回す');
  let vw = makeView(yaw, pitchV, 5.2, Math.min(width, height) * 1.05, width * 0.36, height * 0.55, [0, 0.15, 0]), P = sc5.tb.pts;
  let order = P.map((p, i) => [viewPt(vw, p), i]).filter((e) => e[0]).sort((a, b) => b[0][2] - a[0][2]);
  for (let [q, i] of order) {
    let c = sc5.isFloor[i] ? LINEC : sc5.lab[i] >= 0 ? CL_COLS[sc5.lab[i] % CL_COLS.length] : [255, 255, 255];
    noStroke(); fill(...c); circle(q[0], q[1], sc5.isFloor[i] ? 3 : 4);
    if (showN && i % 4 === 0) { let e = viewPt(vw, vAdd(P[i], vMul(sc5.nrm[i], 0.08))); if (e) { stroke(...c, 150); strokeWeight(1); line(q[0], q[1], e[0], e[1]); } }
  }
  sc5.clusters.forEach((c, k) => {           // 番号
    let m = [0, 0, 0]; for (let i of c) m = vAdd(m, P[i]); m = vMul(m, 1 / c.length); let top = Math.max(...c.map((i) => P[i][1]));
    let q = viewPt(vw, [m[0], top + 0.12, m[2]]); if (q) { noStroke(); fill(...CL_COLS[k % CL_COLS.length]); textSize(16); textAlign(CENTER, CENTER); text(k + 1, q[0], q[1]); }
  });
  // ---- 右：数える
  let rx = width * 0.68, ry = 130, cnt = sc5.clusters.length, truth = sc5.tb.objs.length;
  note('見つかった物：' + cnt + ' 個', rx, ry, INK, 22);
  note('本当に置いた物：' + truth + ' 個　' + (cnt === truth ? '✓ 正しく数えた' : '✗ ずれている'), rx, ry + 30, cnt === truth ? LID : CORAL, 15);
  sc5.clusters.slice(0, 8).forEach((c, k) => { noStroke(); fill(...CL_COLS[k % CL_COLS.length]); rect(rx, ry + 54 + k * 22, 14, 14, 3); note('物 ' + (k + 1) + '：点 ' + c.length + ' 個　高さ ' + fmtN(Math.max(...c.map((i) => P[i][1])) * 100, 0) + ' cm', rx + 22, ry + 66 + k * 22, INK, 13); });
  let ty = ry + 250, nf = sc5.isFloor.filter((f) => f).length;
  note('灰 = 机の面と判定した点 ' + nf + ' 個', rx, ty, DIMC, 13); note('（法線が上向き かつ 高さ < 3 cm）', rx, ty + 20, DIMC, 13);
  note('短い線 = 法線（近くの ' + KNN + ' 点の PCA）', rx, ty + 42, DIMC, 13);
  note('r を小さくすると 1 つの物がばらばらに、', rx, ty + 74, DIMC, 13); note('大きくすると近い物がくっつく', rx, ty + 94, DIMC, 13);
  note('箱の横の面の下のほうも、法線が横向き', rx, ty + 124, DIMC, 13); note('なので机の面とまちがえない', rx, ty + 144, DIMC, 13);
  drawSelfTest();
}

function mousePressed() { dragFrom = [mouseX, mouseY, yaw, pitchV]; }
function mouseDragged() { if (dragFrom) { yaw = dragFrom[2] + (mouseX - dragFrom[0]) * 0.008; pitchV = clampv(dragFrom[3] + (mouseY - dragFrom[1]) * 0.006, 0, 1.5); } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  let ch = true;
  if (key === RIGHT_ARROW) joinR = Math.min(0.5, Math.round((joinR + 0.02) * 100) / 100);
  else if (key === LEFT_ARROW) joinR = Math.max(0.02, Math.round((joinR - 0.02) * 100) / 100);
  else if (key === UP_ARROW) nObj = Math.min(7, nObj + 1);
  else if (key === DOWN_ARROW) nObj = Math.max(1, nObj - 1);
  else if (key === 'g' || key === 'G') noiseS = noiseS === 0 ? 0.004 : noiseS === 0.004 ? 0.012 : 0;
  else if (key === 'r' || key === 'R') seedNo++;
  else ch = false;
  if (key === 'n' || key === 'N') showN = !showN;
  if (ch) rebuild();
  return false;
}

// やってみよう
// 1. r を 2 cm にすると、物は何個に数えられる？ 40 cm では？
// 2. G でノイズを 12 mm にすると、机の面の判定（灰色）はどう変わる？
// 3. KNN を 4 にすると法線はどうなる？ 40 では？（少ないとノイズに弱く、多いと角がまるくなる）
// 4. 2 つの物をくっつけて置くと、距離だけでは分けられない。どんな手がかりを足せばよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let n0 = vUnit([0.3, 1, -0.2]), ex = vUnit(vCross(n0, [0, 0, 1])), ez = vCross(ex, n0), flat = [];
  for (let k = 0; k < 300; k++) flat.push(vAdd(vMul(ex, rndIn(-1, 1)), vMul(ez, rndIn(-1, 1))));
  let fn = estimateNormals(flat, buildHash(flat, 0.16), KNN, [0, 3, -3]), worst = 0; for (let n of fn) worst = Math.max(worst, 1 - Math.abs(vDot(n, n0)));
  check('ぴったり平らな面：どの点の法線も ±n（1e-9）', worst < 1e-9);
  let C = [[2, 0.3, 0.1], [0.3, 1, -0.2], [0.1, -0.2, 0.5]], e = jacobiEig(C), rec = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += e.vals[k] * e.vecs[k][i] * e.vecs[k][j]; rec = Math.max(rec, Math.abs(s - C[i][j])); }
  check('ヤコビ法：固有値と固有ベクトルから共分散行列を作り直せる（1e-12）', rec < 1e-12 && e.vals[0] >= e.vals[1] && e.vals[1] >= e.vals[2]);
  let ball = []; for (let k = 0; k < 600; k++) { let th = 2 * Math.PI * rnd(), ph = Math.acos(1 - 2 * rnd()); ball.push([0.3 * Math.sin(ph) * Math.cos(th), 1 + 0.3 * Math.cos(ph), 0.3 * Math.sin(ph) * Math.sin(th)]); }
  let bn = estimateNormals(ball, buildHash(ball, 0.16), KNN, [0, 3, -3]), bw = 0; ball.forEach((p, i) => (bw += (Math.acos(clampv(Math.abs(vDot(bn[i], vUnit(vSub(p, [0, 1, 0])))), 0, 1)) * 180) / Math.PI / ball.length));
  check('球の表面：法線は中心を通る向き（± を問わない。平均のずれ ' + fmtN(bw, 1) + '° < 5°。曲がった面なので少しずれる）', bw < 5);
  let okCnt = 0; for (let sd = 1; sd <= 4; sd++) { let tb = makeTable(5, sd, 0.004), an = analyse(tb, 0.12); if (an.clusters.length === tb.objs.length) okCnt++; }
  check('机の上の 5 個（並べ方 4 通り）：数えた数 = 置いた数（' + okCnt + ' / 4）', okCnt === 4);
  let tb = makeTable(5, 1, 0.004), an = analyse(tb, 0.12), fl = 0, flOk = 0, ob = 0, obF = 0;
  tb.src.forEach((s, i) => { if (s < 0) { fl++; if (an.isFloor[i]) flOk++; } else { ob++; if (an.isFloor[i]) obF++; } });
  check('机の面の点の ' + Math.round((100 * flOk) / fl) + '% を机と判定（> 85%。物のすぐそばは法線が傾く）、物の点を机とまちがえたのは ' + fmtN((100 * obF) / ob, 1) + '%（< 3%）', flOk / fl > 0.85 && obF / ob < 0.03);
  let major = an.clusters.map((c) => { let cnt = {}; for (let i of c) if (tb.src[i] >= 0) cnt[tb.src[i]] = (cnt[tb.src[i]] || 0) + 1; let ks = Object.keys(cnt); return { ks, m: ks.length ? Math.max(...Object.values(cnt)) : 0, n: c.length }; });
  check('どのまとまりも 1 つの物だけの点（＋ふちの机の点）でできていて、物と 1 対 1', major.every((q) => q.ks.length === 1 && q.m > 0.6 * q.n) && new Set(major.map((q) => q.ks[0])).size === tb.objs.length);
  check('半径をとても小さく（5 mm）すると、物がばらばらになって正しく数えられない', analyse(tb, 0.005).clusters.length !== tb.objs.length);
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
// ---- 近くの点をさがす道具（升目に分けたハッシュ）と、PCA による法線
function buildHash(pts, cell) { let h = new Map(); pts.forEach((p, i) => { let k = Math.floor(p[0] / cell) + ',' + Math.floor(p[1] / cell) + ',' + Math.floor(p[2] / cell); if (!h.has(k)) h.set(k, []); h.get(k).push(i); }); return { h, cell }; }
function nearby(hs, p, rad) {           // 半径 rad のまわりの升目に入っている点の番号（候補）
  let out = [], c = hs.cell, n = Math.ceil(rad / c), ix = Math.floor(p[0] / c), iy = Math.floor(p[1] / c), iz = Math.floor(p[2] / c);
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let d = -n; d <= n; d++) { let l = hs.h.get(ix + a + ',' + (iy + b) + ',' + (iz + d)); if (l) out.push(...l); }
  return out;
}
// ★ 法線：近くの kn 個の点の PCA → いちばん小さい固有値の向き。センサのいる側（eye）を向くように向きをそろえる
function estimateNormals(pts, hs, kn, eye) {
  return pts.map((p) => {
    let cand = nearby(hs, p, hs.cell).map((i) => [vLen(vSub(pts[i], p)), i]).sort((a, b) => a[0] - b[0]).slice(0, kn).map((e) => pts[e[1]]);
    if (cand.length < 3) return [0, 1, 0];
    let n = pcaNormal(cand).n; return vDot(n, vSub(eye, p)) < 0 ? vMul(n, -1) : n;
  });
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function noNaN(v) { return Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).every(noNaN) : !(typeof v === 'number' && v !== v); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LID : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
