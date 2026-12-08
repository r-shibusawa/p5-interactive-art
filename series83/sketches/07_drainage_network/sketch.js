// ============================================
// 07 川の網目 ─ 自分で作ったノイズで地面の高さを作り、どのマスにも雨を 1 つずつ降らせる。
// 水は、まわり 8 マスのうち、いちばん急に下がる方向へ流れる（最急降下）。高いマスから順に、流れてきた水を下へ渡していくと、
// 各マスを通る水の量（流量）が分かる。流量の多いマスをつなぐと、川の木構造ができる（地形そのものの作り方はシリーズ 2 の 14 へ）
// ↑↓ 川として描く流量のしきい値 / F くぼ地を埋める ⇔ 埋めない / N 新しい地形 / スペース 雨つぶ / S 画像を保存
// ============================================

const GW7 = 160, GH7 = 100;               // ★ マス目の大きさ
const NSC = 0.035;                        // ★ ノイズの細かさ（大きいほど小さな山が多い）
const THRS7 = [8, 25, 80, 250];           // ★ 川として描く流量のしきい値の候補
let thI7 = 1, fill7 = true, seed7 = 1, dr7 = null, buf7 = null, drops7 = [], rain7 = true, dropR = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  rebuild7();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); rebuild7(); }
function terrain(W, H, sd) {              // 高さ：ノイズ + まん中が高くなるゆるい山（水は外のふちへ流れ出る）
  let z = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let e = Math.min(x, y, W - 1 - x, H - 1 - y) / (H / 2); z[y * W + x] = 0.7 * fbm(x * NSC, y * NSC, sd, 5) + 0.3 * Math.min(1, e); }
  return z;
}
function heapPush(hp, v, i) { hp.push([v, i]); let k = hp.length - 1; while (k > 0) { let p = (k - 1) >> 1; if (hp[p][0] < v || (hp[p][0] === v && hp[p][1] < i)) break; hp[k] = hp[p]; k = p; } hp[k] = [v, i]; }
function heapPop(hp) {
  let top = hp[0], last = hp.pop(); if (!hp.length) return top;
  let k = 0, n = hp.length;
  for (;;) { let a = 2 * k + 1, b = a + 1, m = k, mv = last; if (a < n && (hp[a][0] < mv[0] || (hp[a][0] === mv[0] && hp[a][1] < mv[1]))) { m = a; mv = hp[a]; } if (b < n && (hp[b][0] < mv[0] || (hp[b][0] === mv[0] && hp[b][1] < mv[1]))) { m = b; mv = hp[b]; } if (m === k) break; hp[k] = hp[m]; k = m; }
  hp[k] = last; return top;
}
function fillPits(z, W, H) {              // くぼ地を埋める（ふちから低い順に広げ、内側のマスは「となり + 少し」より低くしない）
  let out = Float64Array.from(z), seen = new Uint8Array(W * H), hp = [];
  for (let i = 0; i < W * H; i++) { let x = i % W, y = (i / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { seen[i] = 1; heapPush(hp, out[i], i); } }
  while (hp.length) {
    let [v, i] = heapPop(hp), x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      let nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      let j = ny * W + nx; if (seen[j]) continue; seen[j] = 1; out[j] = Math.max(out[j], v + 1e-7); heapPush(hp, out[j], j);
    }
  }
  return out;
}
function drainage(z, W, H) {              // 流れる先（最急降下）と流量 → { rec, acc, order }
  let n = W * H, rec = new Int32Array(n).fill(-1), acc = new Int32Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    let x = i % W, y = (i / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;   // ふちのマスは外へ流れ出る（出口）
    let best = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; let j = (y + dy) * W + x + dx, s = (z[i] - z[j]) / Math.hypot(dx, dy);
      if (s > best) { best = s; rec[i] = j; }                                  // 同じ傾きなら先に見たほう（決まった順）
    }
  }
  let order = Array.from({ length: n }, (_, i) => i).sort((a, b) => z[b] - z[a] || a - b);   // 高い順
  for (let i of order) if (rec[i] >= 0) acc[rec[i]] += acc[i];
  return { rec, acc, order };
}
function rebuild7() {
  let raw = terrain(GW7, GH7, seed7), z = fill7 ? fillPits(raw, GW7, GH7) : raw;
  dr7 = { raw, z, ...drainage(z, GW7, GH7) }; dropR = makeRng(seed7 + 5); drops7 = [];
  let cs = Math.min((width - 420) / GW7, (height - 140) / GH7), ox = 40, oy = 100;
  if (buf7) buf7.remove(); buf7 = createGraphics(width, height); buf7.pixelDensity(1); buf7.noStroke();
  for (let i = 0; i < GW7 * GH7; i++) {   // 地面：高さで色（低い = 明るいクリーム、高い = 黄土〜こげ茶）、くぼ地の水は灰青
    let x = i % GW7, y = (i / GW7) | 0, h = raw[i], c = mixCol(mixCol(BG, OCHRE, h * 1.1), INK, Math.max(0, h - 0.55) * 1.3);
    if (dr7.z[i] > raw[i] + 1e-6) c = mixCol(BG, SLATE, 0.45);
    buf7.fill(...c); buf7.rect(ox + x * cs, oy + y * cs, cs + 0.6, cs + 0.6);
  }
  let th = THRS7[thI7]; buf7.stroke(...SLATE);
  for (let i = 0; i < GW7 * GH7; i++) {   // 川：流量がしきい値以上のマスから、流れる先へ線。太さは √流量
    let j = dr7.rec[i]; if (j < 0 || dr7.acc[i] < th) continue;
    if (dr7.z[i] > raw[i] + 1e-6 && dr7.z[j] > raw[j] + 1e-6) continue;   // 池の中は線を描かない（池を通りぬける）
    buf7.strokeWeight(Math.min(7, 0.6 + 0.22 * Math.sqrt(dr7.acc[i] - th + 1)));
    buf7.line(ox + (i % GW7 + 0.5) * cs, oy + (((i / GW7) | 0) + 0.5) * cs, ox + (j % GW7 + 0.5) * cs, oy + (((j / GW7) | 0) + 0.5) * cs);
  }
  if (!fill7) { buf7.noStroke(); buf7.fill(...CORAL); for (let i = 0; i < GW7 * GH7; i++) { let x = i % GW7, y = (i / GW7) | 0; if (dr7.rec[i] < 0 && x > 0 && y > 0 && x < GW7 - 1 && y < GH7 - 1) buf7.circle(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs, 6); } }
  dr7.cs = cs; dr7.ox = ox; dr7.oy = oy;
}

function draw() {
  paperBoard();
  hudTitle('川の網目：雨を低いほうへ流し、流量を合計すると川の木構造ができる', '↑↓ 川として描く流量のしきい値　F くぼ地を埋める ⇔ 埋めない　N 新しい地形　スペース 雨つぶ あり ⇔ なし　S 画像を保存');
  image(buf7, 0, 0);
  if (rain7) {                            // 雨つぶ：ランダムなマスに降って、6 コマに 1 マスずつ流れる先へ
    for (let k = 0; k < 4 && drops7.length < 400; k++) drops7.push(rndIntOf(dropR, GW7 * GH7));
    if (frameCount % 6 === 0) drops7 = drops7.map((i) => dr7.rec[i]).filter((i) => i >= 0);
    noStroke(); fill(...SLATE); let cs = dr7.cs;
    for (let i of drops7) circle(dr7.ox + (i % GW7 + 0.5) * cs, dr7.oy + (((i / GW7) | 0) + 0.5) * cs, 4);
  }
  let rx = width - 360, outSum = 0, nOut = 0, pits = 0, big = 0;
  for (let i = 0; i < GW7 * GH7; i++) if (dr7.rec[i] < 0) { outSum += dr7.acc[i]; nOut++; let x = i % GW7, y = (i / GW7) | 0; if (x > 0 && y > 0 && x < GW7 - 1 && y < GH7 - 1) pits++; big = Math.max(big, dr7.acc[i]); }
  panelBox(rx, 100, 330, 300);
  [['マス ' + GW7 + ' × ' + GH7 + ' = ' + GW7 * GH7 + '（雨つぶの数）', INK, 15], ['出口（流れる先がないマス） ' + nOut, INK, 15], ['出口に着いた水の合計 ' + outSum + (outSum === GW7 * GH7 ? '　= 全部' : ''), LEAF, 15],
   ['いちばん大きな川の流量 ' + big, SLATE, 15], ['川として描く流量 ≥ ' + THRS7[thI7], SLATE, 15],
   [fill7 ? 'くぼ地：埋めた（灰青のところ = 池）' : 'くぼ地：埋めない → 途中の出口 ' + pits + ' 個（サンゴ色の点）', fill7 ? DIMC : CORAL, 14],
   ['線の太さ = √流量　種 ' + seed7, DIMC, 13]].forEach(([s, c, z], i) => note(s, rx + 16, 134 + i * 36, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { thI7 = Math.min(THRS7.length - 1, thI7 + 1); rebuild7(); }
  if (key === DOWN_ARROW) { thI7 = Math.max(0, thI7 - 1); rebuild7(); }
  if (key === 'f' || key === 'F') { fill7 = !fill7; rebuild7(); }
  if (key === 'n' || key === 'N') { seed7++; rebuild7(); }
  if (key === ' ') rain7 = !rain7;
  if (key === 's' || key === 'S') saveCanvas('drainage', 'png');
  return false;
}

// やってみよう
// 1. F でくぼ地を埋めないと、川はとちゅうで切れて、サンゴ色の点（途中の出口）に吸いこまれる
// 2. しきい値を下げると、細い支流まで見える。木の枝分かれとくらべてみよう（04）
// 3. NSC を 0.015 と 0.08 にすると、川の形はどう変わる？
// 4. 8 方向ではなく上下左右の 4 方向だけに流すと、川はどんな向きになる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let W = 60, H = 40, raw = terrain(W, H, 3);
  for (let doFill of [true, false]) {
    let z = doFill ? fillPits(raw, W, H) : raw, d = drainage(z, W, H), tot = 0;
    for (let i = 0; i < W * H; i++) if (d.rec[i] < 0) tot += d.acc[i];
    check((doFill ? '埋めた地形' : '埋めない地形') + '：出口に着いた水の合計 = マスの数 ' + W * H + '（水は消えも増えもしない）', tot === W * H);
  }
  let z = fillPits(raw, W, H), d = drainage(z, W, H), okDown = true, okEdge = true;
  for (let i = 0; i < W * H; i++) { let x = i % W, y = (i / W) | 0, edge = x === 0 || y === 0 || x === W - 1 || y === H - 1; if (d.rec[i] >= 0 && !(z[d.rec[i]] < z[i])) okDown = false; if (!edge && d.rec[i] < 0) okEdge = false; }
  check('流れる先はいつも今のマスより低い（だから流れはループしない）', okDown);
  check('くぼ地を埋めると、出口はふちだけ（内側のマスはどれも、どこかへ流れる）', okEdge);
  let brute = new Int32Array(W * H);     // 総当たり：どのマスからも、流れる先を出口までたどり、通ったマスを 1 ずつ数える
  for (let i = 0; i < W * H; i++) { let j = i, k = 0; while (j >= 0 && k++ <= W * H) { brute[j]++; j = d.rec[j]; } }
  check('流量（高い順に渡す速い方法）= 総当たり（全部のマスから出口までたどって数える）', brute.every((v, i) => v === d.acc[i]) && Math.max(...d.acc) > 50);
  let rawPits = 0, dn = drainage(raw, W, H), dPits = 0;
  for (let i = 0; i < W * H; i++) { let x = i % W, y = (i / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue; let low = true; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && raw[(y + dy) * W + x + dx] < raw[i]) low = false; if (low) rawPits++; if (dn.rec[i] < 0) dPits++; }
  check('埋めない地形の途中の出口 = まわり 8 マスより低い所のないマス（総当たり、' + rawPits + ' 個）', rawPits === dPits && rawPits > 0);
  let h1 = hashStart(), h2 = hashStart(); for (let v of drainage(fillPits(terrain(W, H, 3), W, H), W, H).acc) h1 = hashInts(h1, v); for (let v of d.acc) h2 = hashInts(h2, v);
  check('同じ種 → 同じ流量（整数のハッシュ）', h1 === h2);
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
// ---- 自分で作る値ノイズ：格子の点ごとに種つきハッシュで 0〜1 の値を決め、なめらかにつなぐ（p5 の noise() は使わない）
function latVal(ix, iy, sd) { let h = hashInts(hashInts(hashInts(hashStart(), sd), ix), iy); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15; return h / 4294967296; }
function vnoise(x, y, sd) {
  let ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  let u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  let a = latVal(ix, iy, sd), b = latVal(ix + 1, iy, sd), c = latVal(ix, iy + 1, sd), d = latVal(ix + 1, iy + 1, sd);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;      // 0〜1
}
function fbm(x, y, sd, oct) { let s = 0, amp = 0.5, f = 1, tot = 0; for (let o = 0; o < (oct || 5); o++) { s += amp * vnoise(x * f, y * f, sd + o * 101); tot += amp; amp *= 0.5; f *= 2; } return s / tot; }   // 0〜1
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
