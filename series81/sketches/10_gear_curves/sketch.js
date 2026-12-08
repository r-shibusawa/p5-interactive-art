// ============================================
// 10 歯車の比で描く ─ 歯が R 枚の大きな輪の内側を、歯が r 枚の小さな歯車が転がる。歯車の穴にペンをさして描く曲線（内トロコイド）。
// x = (R − r)·cos θ + d·cos((R − r)/r · θ)、y = (R − r)·sin θ − d·sin((R − r)/r · θ)（θ = 歯車の中心が回った角度、d = 穴の位置）
// 何周で閉じるか：歯の数の最大公約数 g = gcd(R, r) を使って r / g 周。花びら（外へふくらむ山）の数は R / g 個
// （円を重ねて回すエピサイクルはシリーズ 5 の 06 へ）
// ↑↓ 輪の歯の数 R / ← → 歯車の歯の数 r / P ペンの穴の位置 / スペース 新しい色で重ねる / N 乱数で組み合わせ / C 消す / S 画像を保存
// ============================================

const RING = [60, 72, 84, 96, 105, 120];                     // ★ 大きな輪の歯の数の候補
const GEARS = [20, 24, 25, 30, 32, 36, 40, 42, 45, 48, 52, 56, 63];   // ★ 小さな歯車の歯の数の候補
const PENS = [0.35, 0.55, 0.75, 0.9];                        // ★ ペンの穴の位置（歯車の半径に対する割合）
const INKS10 = [[30, 36, 58], [206, 58, 46], [14, 122, 126], [190, 132, 20], [118, 70, 140]];
const CX10 = 370, CY10 = 445, RPX = 300;                     // 輪の中心と半径（px）
let rI = 3, gI = 5, pI = 2, layer10 = 0, th10 = 0, buf10 = null, seed10 = 1, prev10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  buf10 = createGraphics(2 * RPX + 20, 2 * RPX + 20); buf10.pixelDensity(1); buf10.clear();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function penAt(R, r, d, th) {             // 輪の中心を原点、輪の半径を R とした単位で、角度 θ のときのペン先
  let k = (R - r) / r;
  return [(R - r) * Math.cos(th) + d * Math.cos(k * th), (R - r) * Math.sin(th) - d * Math.sin(k * th)];
}
function turnsToClose(R, r) { return r / gcd(R, r); }       // 閉じるまでの周の数（歯車の中心が輪を何周するか）
function bruteTurns(R, r, d) {            // 総当たり：1 周ごとにペン先が出発点にもどったかを調べる
  let s = penAt(R, r, d, 0);
  for (let k = 1; k <= r; k++) { let q = penAt(R, r, d, 2 * Math.PI * k); if (Math.hypot(q[0] - s[0], q[1] - s[1]) < 1e-7 * R) return k; }
  return -1;
}
function petals(R, r, d, per) {           // 1 回閉じるまでの「中心からの距離の山」の数を数える（細かく調べる）
  let n = turnsToClose(R, r) * per, c = 0, rad = (i) => Math.hypot(...penAt(R, r, d, (2 * Math.PI * turnsToClose(R, r) * i) / n));
  for (let i = 0; i < n; i++) { let a = rad((i - 1 + n) % n), b = rad(i), e = rad((i + 1) % n); if (b > a && b >= e) c++; }
  return c;
}

function draw() {
  paperBoard();
  let R = RING[rI], r = GEARS[gI], d = PENS[pI] * r, g = gcd(R, r), tot = 2 * Math.PI * turnsToClose(R, r), sc = RPX / R;
  hudTitle('歯車の比で描く：輪の内側を歯車が転がるときのペン先の軌跡', '↑↓ 輪の歯の数 R　← → 歯車の歯の数 r　P ペンの穴の位置　スペース 新しい色で重ねる　N 乱数で組み合わせ　C 消す　S 画像を保存');
  if (th10 < tot) {                        // 1 コマに少しずつ描く（全体を 600 コマくらいで）
    let dth = Math.max(0.15, tot / 600), n = 40, ox = RPX + 10, oy = RPX + 10, col = INKS10[layer10 % INKS10.length], pts = [];
    for (let i = 0; i <= n; i++) { let q = penAt(R, r, d, Math.min(tot, th10 + (dth * i) / n)); pts.push([ox + q[0] * sc, oy + q[1] * sc]); }
    buf10.stroke(...col, 220); buf10.strokeWeight(1.3); buf10.noFill(); strokePolys([pts], buf10);
    th10 = Math.min(tot, th10 + dth);
  }
  noStroke(); fill(...PANEL); circle(CX10, CY10, 2 * RPX + 30);
  stroke(...LINEC); strokeWeight(2); noFill(); circle(CX10, CY10, 2 * RPX);
  image(buf10, CX10 - RPX - 10, CY10 - RPX - 10);
  if (th10 < tot) {                        // 転がる歯車とペン
    let k = (R - r) / r, gx = CX10 + (R - r) * sc * Math.cos(th10), gy = CY10 + (R - r) * sc * Math.sin(th10), q = penAt(R, r, d, th10);
    stroke(...DIMC); strokeWeight(1.5); fill(255, 255, 255, 90); circle(gx, gy, 2 * r * sc);
    for (let j = 0; j < r; j += Math.max(1, Math.floor(r / 12))) { let a = -k * th10 + (2 * Math.PI * j) / r; line(gx + (r * sc - 5) * Math.cos(a), gy - (r * sc - 5) * Math.sin(a), gx + r * sc * Math.cos(a), gy - r * sc * Math.sin(a)); }
    stroke(...RED); line(gx, gy, CX10 + q[0] * sc, CY10 + q[1] * sc); noStroke(); fill(...RED); circle(CX10 + q[0] * sc, CY10 + q[1] * sc, 9);
  }
  // ---- 右：比と周の数
  let rx = 780, done = th10 / (2 * Math.PI);
  panelBox(rx, 120, 460, 330);
  memo('輪 R = ' + R + ' 枚、歯車 r = ' + r + ' 枚、ペンの穴 d = ' + PENS[pI] + ' r', rx + 18, 154, INK, 17);
  memo('最大公約数 g = gcd(' + R + ', ' + r + ') = ' + g, rx + 18, 190, INK, 16);
  memo('閉じるまで r / g = ' + r + ' / ' + g + ' = ' + turnsToClose(R, r) + ' 周', rx + 18, 222, RED, 20);
  memo('花びらの数 R / g = ' + R + ' / ' + g + ' = ' + R / g + ' 個', rx + 18, 254, TEAL, 18);
  memo('いま ' + fmtN(done, 2) + ' 周' + (th10 >= tot ? '（閉じた！スペースで色を変えて重ねる）' : ''), rx + 18, 290, INK, 15);
  memo('比 R : r を約分すると ' + R / g + ' : ' + r / g + '。約分した後の r が周の数', rx + 18, 324, DIMC, 14);
  memo('（歯の数が整数なので、いつかは必ず閉じる）', rx + 18, 348, DIMC, 14);
  memo('種 ' + seed10 + '（N で引いた組み合わせ）', rx + 18, 380, DIMC, 13);
  let bx = rx, by = 490;                    // 周の数の目安：1 周ごとの印
  memo('1 周ごとのペン先（出発点にもどるのは ' + turnsToClose(R, r) + ' 周目）', bx, by, INK, 14);
  let s0 = penAt(R, r, d, 0);
  for (let k = 1; k <= Math.min(12, turnsToClose(R, r)); k++) {
    let q = penAt(R, r, d, 2 * Math.PI * k), dd = Math.hypot(q[0] - s0[0], q[1] - s0[1]) / R;
    memo(k + ' 周：出発点からの距離 ' + fmtN(dd, 6) + ' R', bx + 10, by + 24 + (k - 1) * 20, dd < 1e-9 ? RED : DIMC, 13);
  }
  drawSelfTest();
}
function keyPressed() {
  let reset = true;
  if (key === UP_ARROW) rI = Math.min(RING.length - 1, rI + 1);
  else if (key === DOWN_ARROW) rI = Math.max(0, rI - 1);
  else if (key === RIGHT_ARROW) gI = Math.min(GEARS.length - 1, gI + 1);
  else if (key === LEFT_ARROW) gI = Math.max(0, gI - 1);
  else if (key === 'p' || key === 'P') pI = (pI + 1) % PENS.length;
  else if (key === 'n' || key === 'N') { seed10++; seedRng(seed10); rI = rndInt(RING.length); gI = rndInt(GEARS.length); pI = rndInt(PENS.length); }
  else if (key === 'c' || key === 'C') { buf10.clear(); layer10 = 0; }
  else if (key === 's' || key === 'S') { saveCanvas('gear_curve', 'png'); reset = false; }
  else if (key !== ' ') reset = false;
  if (reset) { th10 = 0; layer10++; }
  return false;
}

// やってみよう
// 1. R = 96、r = 36 のとき、何周で閉じる？ 計算してから見よう（gcd = 12 → 3 周、花びら 8 個）
// 2. R = 105、r = 40 にすると、8 周もかかる。約分した比 21 : 8 から考えよう
// 3. P でペンの穴を変えて、同じ R と r でスペースで色を変えて重ねよう
// 4. 歯車を輪の「外側」で転がす（外トロコイド）式に変えてみよう：(R + r) と符号を変える

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let pairs = [[96, 36], [105, 40], [120, 45], [84, 63], [60, 24], [72, 30]], okC = true, okE = true, okB = true, multi = 0;
  for (let [R, r] of pairs) {
    let n = turnsToClose(R, r), d = 0.75 * r, s = penAt(R, r, d, 0), e = penAt(R, r, d, 2 * Math.PI * n);
    if (Math.hypot(e[0] - s[0], e[1] - s[1]) > 1e-9 * R) okC = false;
    for (let k = 1; k < n; k++) { let q = penAt(R, r, d, 2 * Math.PI * k); if (Math.hypot(q[0] - s[0], q[1] - s[1]) < 1e-6 * R) okE = false; }
    if (bruteTurns(R, r, d) !== n) okB = false;
    if (n > 1) multi++;
  }
  check('r / gcd(R, r) 周でペン先が出発点にもどる（6 組、1e-9）', okC);
  check('それより前の周では、どの周でも出発点にもどらない（6 組とも 2 周以上かかる組）', okE && multi === pairs.length);
  check('1 周ずつ調べる総当たりで見つけた周の数 = r / gcd(R, r)', okB);
  check('花びら（中心からの距離の山）の数を数えると R / gcd(R, r)（96・36 → 8、105・40 → 21、60・24 → 5）', petals(96, 36, 27, 400) === 8 && petals(105, 40, 30, 400) === 21 && petals(60, 24, 18, 400) === 5);
  check('gcd の計算：gcd(96, 36) = 12、gcd(105, 40) = 5、gcd(63, 84) = 21', gcd(96, 36) === 12 && gcd(105, 40) === 5 && gcd(63, 84) === 21);
  reportSelfTest();
}

// ==================================================
// ここから下は「ペンと方眼紙の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙とペン：うすいクリーム色の紙、紺に近い黒のインク、プロッタの赤と青緑）
const BG = [246, 243, 234];              // 紙の色
const INK = [30, 36, 58];                // インク（紺に近い黒）
const RED = [206, 58, 46], TEAL = [14, 122, 126], OCHRE = [190, 132, 20], PLUM = [118, 70, 140], SKYB = [52, 110, 190];
const DIMC = [98, 104, 120], PANEL = [252, 250, 244], LINEC = [178, 188, 202], GRIDC = [218, 228, 238];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function memo(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let paperBuf = null;
function paperBoard() {                 // 紙にうすい方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.pixelDensity(1); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...GRIDC, x % 100 === 0 ? 255 : 120); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...GRIDC, y % 100 === 0 ? 255 : 120); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
}
function dashLine(x1, y1, x2, y2, on, off) {   // 点線（今の stroke で）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0)) return; on = on || 6; off = off || 5;
  for (let s = 0; s < L; s += on + off) { let e = Math.min(L, s + on); line(x1 + (x2 - x1) * s / L, y1 + (y2 - y1) * s / L, x1 + (x2 - x1) * e / L, y1 + (y2 - y1) * e / L); }
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 同じ絵をもう一度描ける）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 折れ線の道具：折れ線 = 点 [x, y] の配列。絵 = 折れ線の配列（ペンを下ろして、動かして、上げる）
function polyLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function polysLen(ps) { let s = 0; for (let p of ps) s += polyLen(p); return s; }
function strokePolys(ps, gb) {           // 折れ線をまとめて描く（色と太さは先に stroke / strokeWeight で。gb を渡すとその画用紙に）
  let ctx = gb ? gb.drawingContext : drawingContext; ctx.beginPath();
  for (let p of ps) { if (p.length < 2) continue; ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); }
  ctx.stroke();
}
function chaikin(p, it) {                // 角を丸める（チャイキン法）：各辺を 1/4 と 3/4 で切る。両端の点はそのまま
  for (let k = 0; k < it; k++) {
    if (p.length < 3) return p;
    let q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) {
      let a = p[i], b = p[i + 1];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    q.push(p[p.length - 1]); p = q;
  }
  return p;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
