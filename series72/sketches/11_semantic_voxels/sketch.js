// ============================================
// 11 意味つきの 3D 地図 ─ 点群の各点に「床・壁・台の面・物」の名前（ラベル）を付け、小さな立方体（ボクセル）にまとめる
//   ① 法線（05 と同じ PCA）と高さで、点ごとに簡単な規則でラベルを付ける
//      床 = 法線が上向きで高さ ≈ 0　台の面 = 法線が上向きで高い所　壁 = 法線が上向きでなく、同じ柱（x, z）に高さ 1.2 m を超える点がある　物 = それ以外
//   ② 1 辺 v のボクセルに分け、中の点のラベルの多数決でボクセルの色を決める
//   ③ 「物」のボクセルのつながりを数えると、「どこに何があるか」の一覧になる。ロボットはこの地図で「机の上のコップ」を探せる
// ← → ボクセルの大きさ / P 点 ⇄ ボクセル / R 物を並べ直す / ドラッグ 回す / スペース 自動で回る
// ============================================

let voxSize = 0.15;                     // ★ ボクセルの 1 辺（m）
let showVox = true, spin = false, roomSeed = 2, yaw = -0.75, pitchV = 0.6, dragFrom = null, room = null, voxels = [], comps = [], needDraw = true, buf;
const LABELS = ['床', '壁', '台の面', '物'];
const LAB_COLS = [[110, 118, 135], [90, 180, 245], [250, 196, 84], [226, 72, 176]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buf = createGraphics(width, height); rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); buf = createGraphics(width, height); needDraw = true; }

// ★ 部屋の点群：床・2 枚の壁・台（机の天板だけ。脚は省略）と、台の上や床の上の物
function makeRoom(sd) {
  seedRng(sd); let pts = [], src = [], objs = [];
  let put = (p, lab) => { pts.push([p[0] + 0.004 * randn(), p[1] + 0.004 * randn(), p[2] + 0.004 * randn()]); src.push(lab); };
  let table = { x0: -0.2, x1: 1.0, z0: -0.25, z1: 0.75, h: 0.7 };
  for (let k = 0; k < 3; k++) { let onTable = k < 2, o = { x: onTable ? rndIn(table.x0 + 0.2, table.x1 - 0.2) : rndIn(-1.4, -0.5), z: onTable ? (k ? 0.52 : -0.02) : rndIn(-0.8, 0.6), y0: onTable ? table.h : 0, s: rndIn(0.08, 0.14), h: rndIn(0.15, 0.35) }; objs.push(o); }
  for (let i = 0; i < 3000; i++) { let p = [rndIn(-2, 2), 0, rndIn(-1.5, 1.5)]; if (!(p[0] > table.x0 && p[0] < table.x1 && p[2] > table.z0 && p[2] < table.z1) && objs.every((o) => o.y0 > 0 || Math.max(Math.abs(p[0] - o.x), Math.abs(p[2] - o.z)) > o.s)) put(p, 0); }
  for (let i = 0; i < 1100; i++) put([-2, rndIn(0, 2.4), rndIn(-1.5, 1.5)], 1);                  // 左の壁
  for (let i = 0; i < 1300; i++) put([rndIn(-2, 2), rndIn(0, 2.4), 1.5], 1);                       // 奥の壁
  for (let i = 0; i < 500; i++) { let p = [rndIn(table.x0, table.x1), table.h, rndIn(table.z0, table.z1)]; if (objs.every((o) => o.y0 === 0 || Math.max(Math.abs(p[0] - o.x), Math.abs(p[2] - o.z)) > o.s)) put(p, 2); }
  for (let o of objs) for (let i = 0; i < 220; i++) {
    let f = Math.floor(rnd() * 5), a = (2 * rnd() - 1) * o.s, b = rnd() * o.h;
    put(f === 0 ? [o.x + a, o.y0 + o.h, o.z + (2 * rnd() - 1) * o.s] : f === 1 ? [o.x + o.s, o.y0 + b, o.z + a] : f === 2 ? [o.x - o.s, o.y0 + b, o.z + a] : f === 3 ? [o.x + a, o.y0 + b, o.z + o.s] : [o.x + a, o.y0 + b, o.z - o.s], 3);
  }
  return { pts, src, objs, table };
}
// ★ 点ごとのラベル（規則）
function labelPoints(pts, nrm) {
  let colTop = new Map(), key2 = (p) => Math.floor(p[0] / 0.2) + ',' + Math.floor(p[2] / 0.2);
  pts.forEach((p) => colTop.set(key2(p), Math.max(colTop.get(key2(p)) || 0, p[1])));
  // 横向き・ななめで、同じ柱に高い点がある → 壁（壁と床のかども壁になる）
  return pts.map((p, i) => { let up = Math.abs(nrm[i][1]); if (up > 0.85) return p[1] < 0.05 ? 0 : 2; if (colTop.get(key2(p)) > 1.2) return 1; return 3; });
}
// ★ ボクセルにまとめる：キー = (floor(x/v), floor((y − Y0)/v), floor(z/v))、ラベルは多数決。Y0 は床のすぐ下（床がボクセルの境目にならないように）
const Y0 = -0.04;
function voxelize(pts, labs, v) {
  let m = new Map();
  pts.forEach((p, i) => { let ix = Math.floor(p[0] / v), iy = Math.floor((p[1] - Y0) / v), iz = Math.floor(p[2] / v), k = ix + ',' + iy + ',' + iz; if (!m.has(k)) m.set(k, { ix, iy, iz, v, cnt: [0, 0, 0, 0], n: 0 }); let e = m.get(k); e.cnt[labs[i]]++; e.n++; });
  let out = []; for (let e of m.values()) { e.lab = argMax(e.cnt); out.push(e); } return out;
}
function objectComponents(vox) {        // 「物」のボクセルの 26 近傍のつながり
  let objs = vox.filter((e) => e.lab === 3), idx = new Map(objs.map((e, i) => [e.ix + ',' + e.iy + ',' + e.iz, i])), seen = new Array(objs.length).fill(false), out = [];
  for (let s = 0; s < objs.length; s++) {
    if (seen[s]) continue; let st = [s], mem = []; seen[s] = true;
    while (st.length) { let i = st.pop(), e = objs[i]; mem.push(e); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { let j = idx.get(e.ix + a + ',' + (e.iy + b) + ',' + (e.iz + c)); if (j !== undefined && !seen[j]) { seen[j] = true; st.push(j); } } }
    out.push(mem);
  }
  return out.filter((c) => c.length >= 2 && Math.max(...c.map((e) => Y0 + (e.iy + 1) * c[0].v)) > 0.2);   // 床すれすれの小さなかたまり（壁と床のかどなど）は雑音として無視
}
function rebuild() {
  let r = makeRoom(roomSeed), nrm = estimateNormals(r.pts, buildHash(r.pts, 0.12), 12, [0.5, 1.5, -3]);
  room = Object.assign(r, { nrm, labs: labelPoints(r.pts, nrm) }); revox();
}
function revox() { voxels = voxelize(room.pts, room.labs, voxSize); comps = objectComponents(voxels); needDraw = true; }

function draw() {
  if (spin) { yaw += 0.006; needDraw = true; }
  let vw = makeView(yaw, pitchV, 6.5, Math.min(width, height) * 1.0, width * 0.38, height * 0.58, [0, 0.8, 0]);
  if (needDraw) { renderScene(vw); needDraw = false; }
  image(buf, 0, 0, width, height);
  hudTitle('意味つきの 3D 地図：点にラベル → ボクセルで多数決 → どこに何があるか', '← → ボクセル ' + Math.round(voxSize * 100) + ' cm　P ' + (showVox ? 'ボクセル' : '点') + '　R 物を並べ直す　ドラッグ 回す　スペース 自動 ' + (spin ? 'ON' : 'OFF'));
  // ---- 右：一覧
  let rx = width * 0.72, ry = 120, cnt = [0, 0, 0, 0]; for (let e of voxels) cnt[e.lab]++;
  LABELS.forEach((nm, k) => { noStroke(); fill(...LAB_COLS[k]); rect(rx, ry + k * 24 - 11, 16, 14, 3); note(nm + '　ボクセル ' + cnt[k] + ' 個', rx + 24, ry + k * 24, INK, 14); });
  note('物の一覧（「物」のボクセルのつながり）', rx, ry + 116, INK, 15);
  comps.slice(0, 8).forEach((c, k) => {
    let mx = 0, mz = 0, top = 0; for (let e of c) { mx += (e.ix + 0.5) * voxSize; mz += (e.iz + 0.5) * voxSize; top = Math.max(top, Y0 + (e.iy + 1) * voxSize); }
    let bot = Math.max(0, Math.min(...c.map((e) => Y0 + e.iy * voxSize)));
    note((k + 1) + '. x = ' + fmtN(mx / c.length, 2) + '　z = ' + fmtN(mz / c.length, 2) + '　高さ ' + fmtN(bot, 2) + '〜' + fmtN(top, 2) + ' m' + (bot > 0.5 ? '（台の上）' : ''), rx, ry + 142 + k * 20, MAG, 13);
  });
  let ty = ry + 160 + Math.min(8, comps.length) * 20 + 20;
  note('点 ' + room.pts.length + ' 個 → ボクセル ' + voxels.length + ' 個', rx, ty, DIMC, 13);
  note('ボクセルを大きくすると地図は軽いが、', rx, ty + 24, DIMC, 13); note('小さな物が床や台とまざって消える', rx, ty + 44, DIMC, 13);
  note('本物の地図はラベルを学習した分類器が付ける', rx, ty + 74, DIMC, 13);
  drawSelfTest();
}
function renderScene(vw) {
  buf.background(...BG);
  if (!showVox) {
    let order = room.pts.map((p, i) => [viewPt(vw, p), i]).filter((e) => e[0]).sort((a, b) => b[0][2] - a[0][2]);
    buf.noStroke(); for (let [q, i] of order) { buf.fill(...LAB_COLS[room.labs[i]]); buf.circle(q[0], q[1], 3.5); }
    return;
  }
  let v = voxSize, eye = vAdd(vMul(vw.rot[2], -vw.dist), vw.tg);   // 視点の位置
  let faces = [];
  for (let e of voxels) {
    let lo = [e.ix * v, Y0 + e.iy * v, e.iz * v], c = vAdd(lo, [v / 2, v / 2, v / 2]);
    for (let ax = 0; ax < 3; ax++) {                           // 見えている側の 3 面だけ
      let sg = eye[ax] > c[ax] ? 1 : 0, quadPts = [];
      for (let [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { let p = lo.slice(); p[ax] += sg * v; p[(ax + 1) % 3] += a * v; p[(ax + 2) % 3] += b * v; quadPts.push(p); }
      let q = quadPts.map((p) => viewPt(vw, p)); if (q.some((x) => !x)) continue;
      faces.push({ q, z: (q[0][2] + q[2][2]) / 2, col: LAB_COLS[e.lab], sh: ax === 1 ? 1 : ax === 0 ? 0.78 : 0.62 });
    }
  }
  faces.sort((a, b) => b.z - a.z);
  buf.stroke(0, 0, 0, 90); buf.strokeWeight(0.6);
  for (let f of faces) { buf.fill(f.col[0] * f.sh, f.col[1] * f.sh, f.col[2] * f.sh); buf.quad(f.q[0][0], f.q[0][1], f.q[1][0], f.q[1][1], f.q[2][0], f.q[2][1], f.q[3][0], f.q[3][1]); }
}

function mousePressed() { dragFrom = [mouseX, mouseY, yaw, pitchV]; }
function mouseDragged() { if (dragFrom) { yaw = dragFrom[2] + (mouseX - dragFrom[0]) * 0.008; pitchV = clampv(dragFrom[3] + (mouseY - dragFrom[1]) * 0.006, 0.05, 1.45); needDraw = true; } }
function mouseReleased() { dragFrom = null; }
function keyPressed() {
  if (key === RIGHT_ARROW) { voxSize = Math.min(0.4, Math.round((voxSize + 0.05) * 100) / 100); revox(); }
  if (key === LEFT_ARROW) { voxSize = Math.max(0.1, Math.round((voxSize - 0.05) * 100) / 100); revox(); }
  if (key === 'p' || key === 'P') { showVox = !showVox; needDraw = true; }
  if (key === 'r' || key === 'R') { roomSeed++; rebuild(); }
  if (key === ' ') spin = !spin;
  return false;
}

// やってみよう
// 1. ボクセルを 40 cm にすると、台の上の物は一覧に残る？
// 2. P で点にもどして、ラベルをまちがえている点をさがそう（物と床のさかい目など）
// 3. 壁の規則の「1.2 m」を 0.5 m にすると、何が壁になってしまう？
// 4. 一覧に「台の上」と出る物だけをロボットの目標にするには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let r = makeRoom(2), nrm = estimateNormals(r.pts, buildHash(r.pts, 0.12), 12, [0.5, 1.5, -3]), labs = labelPoints(r.pts, nrm), vox = voxelize(r.pts, labs, 0.15);
  check('どの点もちょうど 1 つのボクセルに入る（数の合計 = 点の数 ' + r.pts.length + '）', vox.reduce((s, e) => s + e.n, 0) === r.pts.length);
  let inside = r.pts.every((p) => { let ix = Math.floor(p[0] / 0.15), iy = Math.floor((p[1] - Y0) / 0.15), iz = Math.floor(p[2] / 0.15); return p[0] >= ix * 0.15 && p[0] < (ix + 1) * 0.15 && p[1] >= Y0 + iy * 0.15 && p[1] < Y0 + (iy + 1) * 0.15 && p[2] >= iz * 0.15 && p[2] < (iz + 1) * 0.15; });
  check('点はキーの立方体（はば v）の中にある', inside);
  let acc = [0, 1, 2].map((L) => { let n = 0, ok = 0; r.src.forEach((s, i) => { if (s === L) { n++; if (labs[i] === L) ok++; } }); return ok / Math.max(1, n); });
  check('点のラベルの当たり：床 ' + Math.round(acc[0] * 100) + '%、壁 ' + Math.round(acc[1] * 100) + '%、台の面 ' + Math.round(acc[2] * 100) + '%（どれも > 85%）', acc.every((a) => a > 0.85));
  let one = voxelize([[0.01, 0.01, 0.01], [0.02, 0.03, 0.04], [0.05, 0.02, 0.01]], [3, 3, 0], 0.15);
  check('多数決：1 つのボクセルに 物 2 点・床 1 点 → 物', one.length === 1 && one[0].lab === 3 && one[0].cnt[3] === 2);
  let cs = objectComponents(vox), onTop = cs.filter((c) => Y0 + Math.min(...c.map((e) => e.iy)) * 0.15 > 0.5).length;
  check('物のつながり：台の上に置いた 2 つの物が「台の上」の物として見つかる（' + onTop + ' 個）', onTop >= 2);
  let flat = []; seedRng(720); for (let k = 0; k < 200; k++) flat.push([rndIn(-1, 1), 0, rndIn(-1, 1)]);
  let fn = estimateNormals(flat, buildHash(flat, 0.12), 12, [0, 2, 0]);
  check('平らな床の法線はどれも (0, 1, 0)（1e-9）', fn.every((n) => Math.abs(n[1] - 1) < 1e-9));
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
