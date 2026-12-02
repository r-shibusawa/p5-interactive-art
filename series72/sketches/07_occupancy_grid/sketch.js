// ============================================
// 07 占有格子地図 ─ 部屋を小さなマスに分けて、マスごとに「壁がある確率」を持つ。ロボットは自分の位置を知っているとする
//   LiDAR の光線が通りぬけたマス → 空きらしい（l += l_free < 0）、光線が止まったマス → 壁らしい（l += l_occ > 0）
//   l は対数オッズ log(p / (1 − p))：足し算だけで更新できる。p = 1 / (1 + e^(−l))。1 回のスキャンでは 1 マス 1 回だけ足す
//   歩く人は一度「壁」と書かれても、いなくなると通りぬける光線で消えていく。ノイズはまばらな点として出る
// スペース 走る/止まる / ↑↓ 距離のノイズ / ← → l_occ の大きさ / P 歩く人 / C 地図を消す / クリック ロボットをそこへ
// ============================================

const CELL = 0.1, GW = 100, GH = 70;    // ★ マスの大きさ（m）と数
const N_BEAMS = 90, MAX_R = 6;          // ★ 光線の数と届く距離
let lOcc = 0.85, lFree = -0.4, L_CLAMP = 6;   // ★ 対数オッズの足す量と上限
let rangeNoise = 0.02, running = true, person = true, logOdds, mapPix, robot = { x: 2, y: 2, th: 0 }, wpIdx = 0, tNow = 0, scans = 0, lastRays = [];
const WP = [[2, 2], [8, 2], [8, 5.2], [5.2, 5.2], [5.2, 3.6], [2, 3.6], [2, 5.8], [3.6, 5.8]];
const WALLS7 = [[0.3, 0.3, 9.7, 0.3], [9.7, 0.3, 9.7, 6.7], [9.7, 6.7, 0.3, 6.7], [0.3, 6.7, 0.3, 0.3], [0.3, 2.8, 4.2, 2.8], [6.2, 2.8, 9.7, 2.8], [6.8, 4.2, 6.8, 6.7], [3.0, 4.6, 4.2, 4.6], [4.2, 4.6, 4.2, 5.6], [8.3, 1.0, 8.9, 1.0], [8.9, 1.0, 8.9, 1.6], [8.9, 1.6, 8.3, 1.6], [8.3, 1.6, 8.3, 1.0]];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  logOdds = new Float64Array(GW * GH); mapPix = makePix(GW, GH); seedRng(7);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function personPos(tt) { return [5 + 2.2 * Math.sin(tt * 0.35), 1.5 + 0.4 * Math.cos(tt * 0.7)]; }
function castRay(ox, oy, dx, dy, walls, pp) {
  let best = MAX_R;
  for (let w of walls) {
    let ex = w[2] - w[0], ey = w[3] - w[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
    let s = ((w[0] - ox) * ey - (w[1] - oy) * ex) / den, u = ((w[0] - ox) * dy - (w[1] - oy) * dx) / den;
    if (s > 1e-9 && u >= 0 && u <= 1 && s < best) best = s;
  }
  if (pp) { let fx = ox - pp[0], fy = oy - pp[1], b = fx * dx + fy * dy, c = fx * fx + fy * fy - 0.25 * 0.25, h = b * b - c; if (h >= 0) { let s = -b - Math.sqrt(h); if (s > 1e-9 && s < best) best = s; } }
  return best;
}
// ★ ブレゼンハムの方法：マス (x0, y0) から (x1, y1) までの直線が通るマスを順に（両はしを含む）
function lineCells(x0, y0, x1, y1) {
  let out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
  for (let guard = 0; guard < 1000; guard++) {
    out.push([x0, y0]); if (x0 === x1 && y0 === y1) break;
    let e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return out;
}
function cellIdx(x, y) { let i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i >= 0 && j >= 0 && i < GW && j < GH ? [i, j] : null; }
// ★ 1 回のスキャンで地図を更新：まず「壁」と「空き」のマスの集合を作り、1 マス 1 回だけ足す
function integrateScan(L, pose, ranges, lo, lf, clampL) {
  let hit = new Set(), free = new Set(), c0 = cellIdx(pose.x, pose.y); if (!c0) return;
  ranges.forEach((r, k) => {
    let a = pose.th + (2 * Math.PI * k) / ranges.length, ex = pose.x + r * Math.cos(a), ey = pose.y + r * Math.sin(a), c1 = cellIdx(ex, ey);
    if (!c1) return;
    let cells = lineCells(c0[0], c0[1], c1[0], c1[1]);
    for (let q = 0; q < cells.length - 1; q++) free.add(cells[q][1] * GW + cells[q][0]);
    if (r < MAX_R - 1e-9) hit.add(c1[1] * GW + c1[0]); else free.add(c1[1] * GW + c1[0]);   // 届かなかった光線は最後まで空き
  });
  for (let i of hit) L[i] = clampv(L[i] + lo, -clampL, clampL);
  for (let i of free) if (!hit.has(i)) L[i] = clampv(L[i] + lf, -clampL, clampL);
}
function probOf(l) { return 1 / (1 + Math.exp(-l)); }

function draw() {
  background(...BG);
  if (running) {
    tNow += 1 / 60; let w = WP[wpIdx], dx = w[0] - robot.x, dy = w[1] - robot.y, d = Math.hypot(dx, dy);
    if (d < 0.08) wpIdx = (wpIdx + 1) % WP.length; else { robot.th = Math.atan2(dy, dx); robot.x += (dx / d) * 0.025; robot.y += (dy / d) * 0.025; }
    if (frameCount % 3 === 0) doScan();
  }
  hudTitle('占有格子地図：光線が通ったマスは空き、止まったマスは壁（対数オッズで足し算）', 'スペース 走る ' + (running ? 'ON' : 'OFF') + '　↑↓ 距離のノイズ ' + fmtN(rangeNoise * 100, 0) + ' cm　← → l_occ = ' + fmtN(lOcc, 2) + '　P 歩く人 ' + (person ? 'ON' : 'OFF') + '　C 地図を消す　クリック ロボットをそこへ');
  let S = Math.min((width * 0.62) / (GW * CELL), (height - 150) / (GH * CELL)), ox = 30, oy = 110;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let p = probOf(logOdds[j * GW + i]), c = p > 0.5 ? mixCol([110, 116, 130], MAG, (p - 0.5) * 2) : mixCol([110, 116, 130], BG, (0.5 - p) * 2); setPix(mapPix, i, GH - 1 - j, c); }
  showPix(mapPix, ox, oy, GW * CELL * S, GH * CELL * S);
  let toS = (x, y) => [ox + x * S, oy + (GH * CELL - y) * S];
  stroke(255, 255, 255, 40); strokeWeight(1); for (let w of WALLS7) { let a = toS(w[0], w[1]), b = toS(w[2], w[3]); line(a[0], a[1], b[0], b[1]); }
  stroke(...LID, 60); for (let r of lastRays) { let a = toS(robot.x, robot.y), b = toS(r[0], r[1]); line(a[0], a[1], b[0], b[1]); }
  noStroke(); fill(...LID); for (let r of lastRays) if (r[2]) { let b = toS(r[0], r[1]); circle(b[0], b[1], 4); }
  let rp = toS(robot.x, robot.y); fill(...AMB); circle(rp[0], rp[1], 14); stroke(...AMB); strokeWeight(2); line(rp[0], rp[1], rp[0] + 14 * Math.cos(robot.th), rp[1] - 14 * Math.sin(robot.th));
  if (person) { let pp = personPos(tNow), q = toS(pp[0], pp[1]); noFill(); stroke(...SKY); strokeWeight(2); circle(q[0], q[1], 0.5 * S); noStroke(); fill(...SKY); textSize(12); textAlign(CENTER, BOTTOM); text('人', q[0], q[1] - 0.3 * S); }
  // ---- 右：説明とマスの値
  let rx = ox + GW * CELL * S + 30, ty = 130;
  note('黒 = 空き　灰 = わからない（p = 0.5）　マゼンタ = 壁', rx, ty, INK, 13);
  note('スキャン ' + scans + ' 回（' + N_BEAMS + ' 本ずつ）', rx, ty + 26, DIMC, 13);
  let hv = null, mi = Math.floor((mouseX - ox) / S / CELL), mj = Math.floor((GH * CELL - (mouseY - oy) / S) / CELL);
  if (mi >= 0 && mi < GW && mj >= 0 && mj < GH) hv = [mi, mj];
  if (hv) { let l = logOdds[hv[1] * GW + hv[0]]; note('マウスのマス (' + hv[0] + ', ' + hv[1] + ')：l = ' + fmtN(l, 2) + '　p = ' + fmtN(probOf(l), 3), rx, ty + 56, AMB, 14); }
  else note('地図の上にマウス = そのマスの l と p', rx, ty + 56, DIMC, 13);
  let g = { x: rx + 30, y: ty + 110, w: width - rx - 70, h: 150, x0: -6, x1: 6, y0: 0, y1: 1 }, pts = [];
  plotAxes(g, '対数オッズ l', '確率 p = 1 / (1 + e^(−l))', [-6, -3, 0, 3, 6], [0, 0.5, 1]);
  for (let l = -6; l <= 6; l += 0.1) pts.push([gX(g, l), gY(g, probOf(l))]); stroke(...LID); strokeWeight(2); polyline(pts);
  let ty2 = g.y + g.h + 56;
  note('壁に k 回当たる → l = k × l_occ（' + fmtN(lOcc, 2) + '）', rx, ty2, INK, 13);
  note('空きを m 回通る → l = m × l_free（' + fmtN(lFree, 2) + '）', rx, ty2 + 22, INK, 13);
  note('上限 ±' + L_CLAMP + '：古い情報に固まりすぎないように', rx, ty2 + 44, DIMC, 13);
  note('人が通った所は一度マゼンタになり、やがて消える', rx, ty2 + 74, SKY, 13);
  note('自分の位置がずれると地図もずれる → SLAM（09）', rx, ty2 + 96, DIMC, 13);
  drawSelfTest();
}
function doScan() {
  let pp = person ? personPos(tNow) : null, ranges = [];
  lastRays = [];
  for (let k = 0; k < N_BEAMS; k++) {
    let a = robot.th + (2 * Math.PI * k) / N_BEAMS, r = castRay(robot.x, robot.y, Math.cos(a), Math.sin(a), WALLS7, pp);
    if (r < MAX_R) r = clampv(r + rangeNoise * randn(), 0.05, MAX_R - 0.01);
    ranges.push(r); lastRays.push([robot.x + r * Math.cos(a), robot.y + r * Math.sin(a), r < MAX_R - 1e-9]);
  }
  integrateScan(logOdds, robot, ranges, lOcc, lFree, L_CLAMP); scans++;
}

function mousePressed() {
  let S = Math.min((width * 0.62) / (GW * CELL), (height - 150) / (GH * CELL)), x = (mouseX - 30) / S, y = GH * CELL - (mouseY - 110) / S;
  if (x > 0.5 && x < GW * CELL - 0.5 && y > 0.5 && y < GH * CELL - 0.5) { robot.x = x; robot.y = y; }
}
function keyPressed() {
  if (key === ' ') running = !running;
  if (key === UP_ARROW) rangeNoise = Math.min(0.3, Math.round((rangeNoise + 0.02) * 100) / 100);
  if (key === DOWN_ARROW) rangeNoise = Math.max(0, Math.round((rangeNoise - 0.02) * 100) / 100);
  if (key === RIGHT_ARROW) lOcc = Math.min(3, Math.round((lOcc + 0.25) * 100) / 100);
  if (key === LEFT_ARROW) lOcc = Math.max(0.1, Math.round((lOcc - 0.25) * 100) / 100);
  if (key === 'p' || key === 'P') person = !person;
  if (key === 'c' || key === 'C') { logOdds.fill(0); scans = 0; }
  return false;
}

// やってみよう
// 1. ノイズを 20 cm にすると、壁はどう写る？ 何回もスキャンするとどうなる？
// 2. l_occ を大きくすると、人の「あと」は消えにくくなる？ L_CLAMP を 2 にすると？
// 3. C で消してから、ロボットをクリックで 1 か所に置いて止めよう（スペース）。壁の裏はずっと灰色のまま
// 4. lineCells の代わりに、光線の上を 0.05 m ずつ進んでマスを集めるとどうなる？（同じマスを 2 回数えないように）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(720);
  let L = new Float64Array(GW * GH), pose = { x: 5, y: 3.5, th: 0 }, k = 7;
  for (let s = 0; s < k; s++) integrateScan(L, pose, new Array(N_BEAMS).fill(2), 0.85, -0.4, 1e9);
  let hitCell = cellIdx(7, 3.5), l = L[hitCell[1] * GW + hitCell[0]];
  check('同じマスに ' + k + ' 回当たる → l = ' + k + ' × l_occ（上限なし、1e-12）', near(l, k * 0.85, 1e-12));
  let freeCell = cellIdx(6, 3.5);
  check('光線が ' + k + ' 回通りぬけたマス → l = ' + k + ' × l_free', near(L[freeCell[1] * GW + freeCell[0]], k * -0.4, 1e-12));
  let L2 = new Float64Array(GW * GH); integrateScan(L2, pose, new Array(N_BEAMS).fill(2), 0.85, -0.4, 1e9);
  let mx = 0, mn = 0; for (let v of L2) { mx = Math.max(mx, v); mn = Math.min(mn, v); }
  check('1 回のスキャンでは、たくさんの光線が通っても 1 マスに 1 回だけ足す（最大 l_occ、最小 l_free）', near(mx, 0.85, 1e-12) && near(mn, -0.4, 1e-12));
  check('l = 0 は p = 0.5（わからない）、p は l について増える', near(probOf(0), 0.5, 1e-15) && probOf(1) > probOf(0.5) && near(Math.log(probOf(2) / (1 - probOf(2))), 2, 1e-12));
  let okLine = true;
  for (let t2 = 0; t2 < 200; t2++) {
    let a = [rndInt(0, 60), rndInt(0, 60)], b = [rndInt(0, 60), rndInt(0, 60)], c = lineCells(a[0], a[1], b[0], b[1]);
    if (c[0][0] !== a[0] || c[0][1] !== a[1] || c[c.length - 1][0] !== b[0] || c[c.length - 1][1] !== b[1] || c.length !== Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) + 1) okLine = false;
    for (let q = 1; q < c.length; q++) if (Math.max(Math.abs(c[q][0] - c[q - 1][0]), Math.abs(c[q][1] - c[q - 1][1])) !== 1) okLine = false;
  }
  check('ブレゼンハム：両はしを含み、となりのマスへ 1 歩ずつ（200 本）', okLine);
  let L3 = new Float64Array(GW * GH); for (let s = 0; s < 30; s++) integrateScan(L3, pose, new Array(N_BEAMS).fill(2), 0.85, -0.4, 6);
  check('上限：30 回当たっても l は ±6 におさまる', Math.max(...L3) === 6 && Math.min(...L3) === -6);
  let r0 = castRay(5, 2, 1, 0, WALLS7, null);
  check('光線の距離：(5, 2) から右へ → 右の壁まで ' + fmtN(r0, 2) + ' m', near(r0, 4.7, 1e-9));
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
