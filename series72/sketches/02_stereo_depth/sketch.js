// ============================================
// 02 2 つの目で深さ ─ 横に B だけ離れた 2 台のカメラで同じ世界を撮ると、近い物ほど左右の画像で大きくずれる（視差 d）
//   深さ z = f·B / d。左の画像の小さなブロックを、右の画像の同じ行で左右にずらしながら探し、ちがい（SAD = 差の絶対値の合計）が最小の d を選ぶ
//   遠い物は d が小さいので、d が 1 画素まちがうだけで z が大きくずれる（遠いほど深さの誤差が大きい）
// ↑↓ ブロックの大きさ / ← → 基線長 B / N 画像のノイズ / スペース 小数の視差（放物線で補間） / 視差マップにマウス = その画素の数字
// ============================================

const SW = 200, SH = 130, SF = 120;     // ★ 画像の大きさと焦点距離（画素）
const DMAX = 40;                        // ★ 探す視差の最大
let blockR = 3, baseB = 0.2, noiseAmp = 0, subPix = true;   // ★ ブロックの半径（大きさ 2r+1）、基線長（m）、ノイズ
let imL, imR, dispEst, zTrue, objOf, pixL, pixR, pixD, pixE;
// ★ 世界：正面を向いた 3 枚の板と、奥の壁、床。板の奥行きは f·B = 24 のとき視差が整数になるように
const BOARDS = [{ x0: -1.6, x1: -0.5, y0: -1, y1: 0.3, z: 3, id: 1 }, { x0: 0.1, x1: 0.9, y0: -1, y1: 0.0, z: 2, id: 2 }, { x0: 0.7, x1: 2.4, y0: -1, y1: 0.9, z: 4, id: 3 }];
const WALL_Z = 12, FLOOR_Y = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  pixL = makePix(SW, SH); pixR = makePix(SW, SH); pixD = makePix(SW, SH); pixE = makePix(SW, SH);
  rebuild();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function hash2(i, j, k) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function valueNoise(x, y, k) {          // なめらかなでこぼこ模様（世界の座標で決まる → 左右のカメラで同じ点は同じ明るさ）
  let s = 12, fx = x * s, fy = y * s, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  let v00 = hash2(i, j, k), v10 = hash2(i + 1, j, k), v01 = hash2(i, j + 1, k), v11 = hash2(i + 1, j + 1, k);
  return v00 * (1 - a) * (1 - b) + v10 * a * (1 - b) + v01 * (1 - a) * b + v11 * a * b;
}
// カメラは高さ 0、+z を向く。左のカメラは x = 0、右は x = B。画素 (u, v) の光線を世界に飛ばす
function castPix(camX, u, v) {          // → { z, val, id }
  let dx = (u + 0.5 - SW / 2) / SF, dy = -(v + 0.5 - SH / 2) / SF, best = { z: WALL_Z, id: 0 };
  if (dy < 0) { let z = FLOOR_Y / dy; if (z < best.z) best = { z, id: 4 }; }
  for (let b of BOARDS) { let x = camX + dx * b.z, y = dy * b.z; if (b.z < best.z && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) best = { z: b.z, id: b.id }; }
  let X = camX + dx * best.z, Y = dy * best.z;
  best.val = best.id === 4 ? valueNoise(X, best.z * 0.5, 4) : best.id === 0 ? valueNoise(X / 4, Y / 4, 0) : valueNoise(X, Y, best.id);   // 床は x と z で模様
  return best;
}
function renderPair(B, amp, sd) {
  seedRng(sd); let L = new Float64Array(SW * SH), Rr = new Float64Array(SW * SH), zt = new Float64Array(SW * SH), ob = new Uint8Array(SW * SH);
  for (let v = 0; v < SH; v++) for (let u = 0; u < SW; u++) {
    let a = castPix(0, u, v), b = castPix(B, u, v), i = v * SW + u;
    L[i] = a.val + amp * randn(); Rr[i] = b.val + amp * randn(); zt[i] = a.z; ob[i] = a.id;
  }
  return { L, Rr, zt, ob };
}
function boxSum(S, u0, v0, u1, v1) { return S[(v1 + 1) * (SW + 1) + u1 + 1] - S[v0 * (SW + 1) + u1 + 1] - S[(v1 + 1) * (SW + 1) + u0] + S[v0 * (SW + 1) + u0]; }
// ★ ブロックマッチング：視差 d ごとに |L(u, v) − R(u − d, v)| の画像を作り、積分画像でブロックの合計（SAD）を一気に求める
function blockMatch(L, Rr, r, sub) {
  let best = new Float64Array(SW * SH).fill(-1), bestC = new Float64Array(SW * SH).fill(Infinity), costs = [];
  for (let d = 0; d <= DMAX; d++) {
    let S = new Float64Array((SW + 1) * (SH + 1));
    for (let v = 0; v < SH; v++) { let row = 0; for (let u = 0; u < SW; u++) { row += u - d >= 0 ? Math.abs(L[v * SW + u] - Rr[v * SW + u - d]) : 1; S[(v + 1) * (SW + 1) + u + 1] = S[v * (SW + 1) + u + 1] + row; } }
    let cd = new Float64Array(SW * SH);
    for (let v = r; v < SH - r; v++) for (let u = r; u < SW - r; u++) {
      let c = boxSum(S, u - r, v - r, u + r, v + r), i = v * SW + u; cd[i] = c;
      if (c < bestC[i]) { bestC[i] = c; best[i] = d; }
    }
    costs.push(cd);
  }
  if (sub) for (let i = 0; i < SW * SH; i++) {          // 前後の SAD に放物線を当てはめて、小数の視差に
    let d = best[i]; if (d <= 0 || d >= DMAX) continue;
    let a = costs[d - 1][i], b = costs[d][i], c = costs[d + 1][i], den = a - 2 * b + c;
    if (den > 1e-12) best[i] = d + clampv((a - c) / (2 * den), -0.5, 0.5);
  }
  return best;
}
function rebuild() {
  let pr = renderPair(baseB, noiseAmp, 7); imL = pr.L; imR = pr.Rr; zTrue = pr.zt; objOf = pr.ob;
  dispEst = blockMatch(imL, imR, blockR, subPix);
  for (let i = 0; i < SW * SH; i++) {
    let u = i % SW, v = Math.floor(i / SW), g = 255 * clampv(imL[i], 0, 1), h = 255 * clampv(imR[i], 0, 1); setPix(pixL, u, v, [g, g, g]); setPix(pixR, u, v, [h, h, h]);
    let d = dispEst[i], z = d > 0 ? (SF * baseB) / d : Infinity;
    setPix(pixD, u, v, d < 0 ? [0, 0, 0] : depthCol(1 - d / 14));
    let err = d < 0 ? 0 : Math.abs(Math.min(z, 30) - zTrue[i]) / zTrue[i];
    setPix(pixE, u, v, d < 0 ? [0, 0, 0] : mixCol(PANEL, CORAL, clampv(err * 4, 0, 1)));
  }
}

function draw() {
  background(...BG);
  hudTitle('2 つの目で深さ：ブロックマッチングで視差 d、深さ z = f·B / d', '↑↓ ブロック ' + (2 * blockR + 1) + '×' + (2 * blockR + 1) + '　← → 基線長 B = ' + fmtN(baseB, 2) + ' m　N 画像のノイズ ' + fmtN(noiseAmp, 2) + '　スペース 小数の視差 ' + (subPix ? 'ON' : 'OFF') + '　視差マップにマウス = その画素の数字');
  let sc = Math.min(2.2, (width - 120) / (2 * SW)), x1 = 30, y1 = 112, x2 = x1 + SW * sc + 30, y2 = y1 + SH * sc + 40;
  showPix(pixL, x1, y1, SW * sc, SH * sc); showPix(pixR, x2, y1, SW * sc, SH * sc);
  showPix(pixD, x1, y2, SW * sc, SH * sc); showPix(pixE, x2, y2, SW * sc, SH * sc);
  note('左のカメラ', x1, y1 - 8, INK, 14); note('右のカメラ（B だけ右。近い板ほど左へずれて写る）', x2, y1 - 8, INK, 14);
  note('視差マップ（マゼンタ = 大きい = 近い）', x1, y2 - 8, MAG, 14); note('深さの誤差（明るいコーラル = 大きい）', x2, y2 - 8, CORAL, 14);
  // マウスの画素
  let mu = Math.floor((mouseX - x1) / sc), mv = Math.floor((mouseY - y2) / sc), info = '視差マップの上にマウスを置くと数字が出る';
  if (mu >= 0 && mu < SW && mv >= 0 && mv < SH) {
    let i = mv * SW + mu, d = dispEst[i];
    noFill(); stroke(...INK); strokeWeight(1.5); rect(x1 + (mu - blockR) * sc, y2 + (mv - blockR) * sc, (2 * blockR + 1) * sc, (2 * blockR + 1) * sc);
    rect(x1 + (mu - blockR) * sc, y1 + (mv - blockR) * sc, (2 * blockR + 1) * sc, (2 * blockR + 1) * sc);
    if (d > 0) { stroke(...AMB); rect(x2 + (mu - d - blockR) * sc, y1 + (mv - blockR) * sc, (2 * blockR + 1) * sc, (2 * blockR + 1) * sc); }
    info = d < 0 ? 'はしの画素はブロックがはみ出すので計算しない' : '画素 (' + mu + ', ' + mv + ')　視差 d = ' + fmtN(d, 2) + '　推定 z = ' + fmtN((SF * baseB) / d, 2) + ' m　本当 ' + fmtN(zTrue[i], 2) + ' m';
  }
  note(info, x1, y2 + SH * sc + 26, AMB, 15);
  // 板ごとの正しさ
  let ty = y2 + SH * sc + 56, okAll = [];
  for (let b of BOARDS) { let n = 0, ok = 0; for (let i = 0; i < SW * SH; i++) if (objOf[i] === b.id && dispEst[i] >= 0) { n++; if (Math.abs(dispEst[i] - (SF * baseB) / b.z) < 0.5) ok++; } okAll.push('z = ' + b.z + ' m の板：' + (n ? Math.round((100 * ok) / n) : 0) + '%'); }
  note('視差が ±0.5 画素以内の割合　' + okAll.join('　'), x1, ty, DIMC, 13);
  // ---- 右はし：z = fB/d のグラフ
  let gx = x2 + SW * sc + 70;
  if (gx < width - 200) {
    let g = { x: gx, y: 140, w: width - gx - 40, h: 260, x0: 0, x1: DMAX, y0: 0, y1: 15 };
    plotAxes(g, '視差 d（画素）', '深さ z = f·B / d（m）', [0, 10, 20, 30, 40], [0, 5, 10, 15]);
    let pts = []; for (let d = 1; d <= DMAX; d += 0.25) pts.push([gX(g, d), gY(g, (SF * baseB) / d)]); stroke(...LID); strokeWeight(2.5); polyline(pts);
    for (let z of [2, 3, 4, 12]) { let d = (SF * baseB) / z; stroke(...AMB, 160); strokeWeight(1); line(gX(g, d - 1), gY(g, (SF * baseB) / Math.max(0.3, d - 1)), gX(g, d + 1), gY(g, (SF * baseB) / (d + 1))); noStroke(); fill(...AMB); circle(gX(g, d), gY(g, z), 7); }
    note('黄の線 = d が ±1 画素ずれたときの z の幅', gx, g.y + g.h + 50, DIMC, 13);
    note('壁（12 m）：' + fmtN((SF * baseB) / ((SF * baseB) / 12 + 1), 1) + '〜' + fmtN((SF * baseB) / Math.max(0.01, (SF * baseB) / 12 - 1), 1) + ' m', gx, g.y + g.h + 72, DIMC, 13);
    note('板（2 m）：' + fmtN((SF * baseB) / ((SF * baseB) / 2 + 1), 2) + '〜' + fmtN((SF * baseB) / ((SF * baseB) / 2 - 1), 2) + ' m', gx, g.y + g.h + 92, DIMC, 13);
    note('B を大きくすると遠くも測りやすい', gx, g.y + g.h + 120, INK, 13); note('（でも左右で見え方の差が増える）', gx, g.y + g.h + 140, DIMC, 13);
  }
  drawSelfTest();
}

function keyPressed() {
  let ch = false;
  if (key === UP_ARROW) { blockR = Math.min(7, blockR + 1); ch = true; }
  if (key === DOWN_ARROW) { blockR = Math.max(0, blockR - 1); ch = true; }
  if (key === RIGHT_ARROW) { baseB = Math.min(0.3, Math.round((baseB + 0.05) * 100) / 100); ch = true; }
  if (key === LEFT_ARROW) { baseB = Math.max(0.05, Math.round((baseB - 0.05) * 100) / 100); ch = true; }
  if (key === 'n' || key === 'N') { noiseAmp = noiseAmp === 0 ? 0.03 : noiseAmp === 0.03 ? 0.08 : 0; ch = true; }
  if (key === ' ') { subPix = !subPix; ch = true; }
  if (ch) rebuild();
  return false;
}

// やってみよう
// 1. ブロックを 1×1 にすると視差マップはどうなる？ 15×15 では？（小さいとノイズ、大きいと境目がぼける）
// 2. N でノイズを入れると、どの板からまちがいが増える？
// 3. 板の左に黒い帯（視差が出ない所）ができる。右のカメラから見えない「かげ」の部分だから
// 4. B を 0.05 にすると、壁（12 m）の深さはどれくらい信用できる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pr = renderPair(0.2, 0, 1), fB = SF * 0.2, worstZ = 0, worstSad = 0, nIn = 0;
  for (let v = 8; v < SH - 8; v++) for (let u = 8; u < SW - 8; u++) {
    let i = v * SW + u, id = pr.ob[i]; if (id < 1 || id > 3) continue;
    let b = BOARDS[id - 1], d = fB / b.z;                                     // 本当の視差（整数）
    if (u - d < 0) continue;
    let inside = true; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) if (pr.ob[i + dv * SW + du] !== id || castPix(0.2, u + du - d, v + dv).id !== id) inside = false;
    if (!inside) continue; nIn++;
    let sad = 0; for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) sad += Math.abs(pr.L[i + dv * SW + du] - pr.Rr[i + dv * SW + du - d]);
    worstSad = Math.max(worstSad, sad); worstZ = Math.max(worstZ, Math.abs(fB / d - pr.zt[i]));
  }
  check('板の上（' + nIn + ' 画素）：本当の視差でずらすと左右のブロックがぴったり一致（SAD < 1e-9）', nIn > 1000 && worstSad < 1e-9);
  check('本当の視差から z = f·B / d で計算した深さ = 描いたときの深さ', worstZ < 1e-12);
  let est = blockMatch(pr.L, pr.Rr, 2, false), ok = 0, tot = 0;
  for (let i = 0; i < SW * SH; i++) { let id = pr.ob[i]; if (id >= 1 && id <= 3 && est[i] >= 0) { let u = i % SW, v = Math.floor(i / SW), d = fB / BOARDS[id - 1].z, inside = true; for (let du = -3; du <= 3; du++) if (pr.ob[v * SW + clampv(u + du, 0, SW - 1)] !== id) inside = false; if (inside && u - d - 3 >= 0 && castPix(0.2, u - d, v).id === id) { tot++; if (est[i] === d) ok++; } } }
  check('ブロックマッチング（ノイズなし）：板の内側の ' + Math.round((100 * ok) / Math.max(1, tot)) + '% で整数の視差がぴったり（> 95%）', tot > 1000 && ok / tot > 0.95);
  seedRng(720); let S = new Float64Array((SW + 1) * (SH + 1)), img = new Float64Array(SW * SH).map(() => rnd());
  for (let v = 0; v < SH; v++) { let row = 0; for (let u = 0; u < SW; u++) { row += img[v * SW + u]; S[(v + 1) * (SW + 1) + u + 1] = S[v * (SW + 1) + u + 1] + row; } }
  let bs = 0; for (let v = 10; v <= 16; v++) for (let u = 30; u <= 41; u++) bs += img[v * SW + u];
  check('積分画像で求めたブロックの合計 = 1 つずつ足した合計', near(boxSum(S, 30, 10, 41, 16), bs, 1e-9));
  let errFar = fB / (fB / 12 - 1) - 12, errNear = fB / (fB / 2 - 1) - 2;
  check('視差が 1 画素ずれたとき：壁（12 m）の深さのずれ ' + fmtN(errFar, 1) + ' m ＞ 板（2 m）の ' + fmtN(errNear, 2) + ' m の 10 倍', errFar > 10 * errNear);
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
