// ============================================
// 08 構図の補助線 ─ 画面に三分割・黄金比・対角線（と、ほかの角から対角線へ下ろした垂線）の補助線を重ねる。線の交点は「目が止まりやすい点」。
// 地平線・太陽・塔・鳥を種からランダムに置いた絵と、交点や線にそろえて置いた絵をくらべる。そろえれば必ずよい絵になるわけではないが、
// 「なぜそこに置いたか」を説明できるようになる（黄金比そのものと、ひまわりの種の並びなどはシリーズ 33 へ）
// 1 三分割 / 2 黄金比 / 3 対角線 / A そろえる ⇔ ランダム / G 補助線 表示 ⇔ 非表示 / N 新しい配置 / S 画面を保存
// ============================================

const FW8 = 820, FH8 = 512, FX8 = 30, FY8 = 120;   // ★ 画面（絵）の大きさ。16:10
const PHI8 = (1 + Math.sqrt(5)) / 2;
let gridK8 = 1, align8 = false, showG8 = true, seed8 = 4, items8 = [], cur8 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function guideOf(k, W, H) {               // 補助線（[x1, y1, x2, y2] の列）と、目が止まりやすい点（[x, y] の列）
  if (k === 1 || k === 2) {
    let f = k === 1 ? [1 / 3, 2 / 3] : [1 - 1 / PHI8, 1 / PHI8], ls = [], pts = [];
    for (let a of f) { ls.push([a * W, 0, a * W, H]); ls.push([0, a * H, W, a * H]); }
    for (let a of f) for (let b of f) pts.push([a * W, b * H]);
    return { ls, pts, hs: f.map((b) => b * H) };
  }
  let foot = (px, py, ax, ay, bx, by) => { let dx = bx - ax, dy = by - ay, t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy); return [ax + t * dx, ay + t * dy]; };
  let f1 = foot(W, 0, 0, 0, W, H), f2 = foot(0, H, 0, 0, W, H), f3 = foot(0, 0, W, 0, 0, H), f4 = foot(W, H, W, 0, 0, H);
  let ls = [[0, 0, W, H], [W, 0, 0, H], [W, 0, f1[0], f1[1]], [0, H, f2[0], f2[1]], [0, 0, f3[0], f3[1]], [W, H, f4[0], f4[1]]];
  return { ls, pts: [f1, f2, f3, f4], hs: [Math.min(f1[1], f3[1]), Math.max(f2[1], f4[1])] };
}
function randomLayout(sd) {               // 地平線（高さ）、太陽、塔、鳥 2 羽。それぞれ「目印の点」をもつ
  seedRng(sd);
  return [
    { kind: 'horizon', x: FW8 / 2, y: rndRange(0.25, 0.8) * FH8 },
    { kind: 'sun', x: rndRange(0.1, 0.9) * FW8, y: rndRange(0.1, 0.5) * FH8, r: rndRange(36, 62) },
    { kind: 'tower', x: rndRange(0.1, 0.9) * FW8, y: rndRange(0.3, 0.7) * FH8, w: rndRange(26, 50) },
    { kind: 'bird', x: rndRange(0.1, 0.9) * FW8, y: rndRange(0.1, 0.6) * FH8 },
    { kind: 'bird', x: rndRange(0.1, 0.9) * FW8, y: rndRange(0.1, 0.6) * FH8 }
  ];
}
function alignLayout(its, k) {            // 地平線はいちばん近い横の線へ、ほかは近い順に、まだ使っていない交点へ
  let g = guideOf(k, FW8, FH8), used = new Set(), out = its.map((o) => Object.assign({}, o));
  for (let o of out) {
    if (o.kind === 'horizon') { let best = g.hs[0]; for (let h of g.hs) if (Math.abs(h - o.y) < Math.abs(best - o.y)) best = h; o.y = best; continue; }
    let bi = -1, bd = Infinity; g.pts.forEach((p, i) => { let d = Math.hypot(p[0] - o.x, p[1] - o.y); if (!used.has(i) && d < bd) { bd = d; bi = i; } });
    if (bi < 0) { bi = 0; } used.add(bi); o.x = g.pts[bi][0]; o.y = g.pts[bi][1];
  }
  return out;
}
function meanDist(its, k) {               // 目印の点（地平線以外）から、いちばん近い交点までの距離の平均
  let g = guideOf(k, FW8, FH8), ds = its.filter((o) => o.kind !== 'horizon').map((o) => Math.min(...g.pts.map((p) => Math.hypot(p[0] - o.x, p[1] - o.y))));
  return sumOf(ds) / ds.length;
}
function remake8() { items8 = randomLayout(seed8); if (!cur8.length) cur8 = items8.map((o) => Object.assign({}, o)); }

function draw() {
  paperBoard();
  hudTitle('構図の補助線：三分割・黄金比・対角線。そろえて置くと、どう変わる？', '1 三分割　2 黄金比　3 対角線　A そろえる ⇔ ランダム　G 補助線 表示 ⇔ 非表示　N 新しい配置　S 画面を保存');
  let want = align8 ? alignLayout(items8, gridK8) : items8;
  cur8 = want.map((o, i) => { let c = cur8[i] || o; return Object.assign({}, o, { x: c.x + (o.x - c.x) * 0.15, y: c.y + (o.y - c.y) * 0.15 }); });
  let hz = cur8[0].y;
  push(); translate(FX8, FY8);
  noStroke(); fill(236, 228, 210); rect(0, 0, FW8, hz); fill(...OCHRE); rect(0, hz, FW8, FH8 - hz);
  for (let o of cur8) {
    if (o.kind === 'sun') { fill(...MAG); circle(o.x, o.y, 2 * o.r); }
    if (o.kind === 'tower') { fill(...TEAL); let top = Math.min(o.y, hz - 40); rect(o.x - o.w / 2, top, o.w, hz - top); triangle(o.x - o.w / 2 - 6, top, o.x + o.w / 2 + 6, top, o.x, top - o.w); }
    if (o.kind === 'bird') { stroke(...INK); strokeWeight(3); noFill(); line(o.x - 14, o.y - 6, o.x, o.y); line(o.x, o.y, o.x + 14, o.y - 6); noStroke(); }
  }
  let g = guideOf(gridK8, FW8, FH8);
  if (showG8) {
    stroke(INK[0], INK[1], INK[2], 140); strokeWeight(1.2); for (let l of g.ls) line(l[0], l[1], l[2], l[3]);
    noFill(); stroke(...INK); strokeWeight(2); for (let p of g.pts) circle(p[0], p[1], 14);
    for (let o of cur8) if (o.kind !== 'horizon') { noStroke(); fill(...RUST); circle(o.x, o.y, 7); }
  }
  pop();
  stroke(...LINEC); noFill(); rect(FX8, FY8, FW8, FH8);
  // ---- 右：説明と数字
  let rx = 880; panelBox(rx, FY8, 360, 512);
  let names = ['', '三分割：縦横を 3 等分', '黄金比：1 : 0.618… で分ける', '対角線：対角線と、角から下ろした垂線'];
  note(names[gridK8], rx + 16, FY8 + 32, INK, 16);
  if (gridK8 === 2) { note('0.382 : 0.618 = 0.618 : 1 = 1 : φ', rx + 16, FY8 + 60, DIMC, 13); note('φ = (1 + √5) / 2 = ' + PHI8.toFixed(6), rx + 16, FY8 + 80, DIMC, 13); }
  if (gridK8 === 1) note('交点 4 つ（1/3 と 2/3）', rx + 16, FY8 + 60, DIMC, 13);
  if (gridK8 === 3) note('垂線の足 4 つが交点。画面が正方形なら全部中心', rx + 16, FY8 + 60, DIMC, 13);
  note('今の配置：' + (align8 ? 'そろえた' : 'ランダム（種 ' + seed8 + '）'), rx + 16, FY8 + 120, align8 ? TEAL : INK, 15);
  note('目印の点から交点までの平均の距離', rx + 16, FY8 + 156, INK, 14);
  let mr = meanDist(items8, gridK8), ma = meanDist(alignLayout(items8, gridK8), gridK8);
  [['ランダム', mr, RUST], ['そろえた', ma, TEAL]].forEach((r, k) => { let y = FY8 + 180 + k * 40; noStroke(); fill(...r[2]); rect(rx + 100, y, Math.max(2, (220 * r[1]) / Math.max(mr, 1)), 20); note(r[0], rx + 16, y + 15, INK, 13); note(r[1].toFixed(1) + ' px', rx + 106 + Math.max(2, (220 * r[1]) / Math.max(mr, 1)), y + 15, DIMC, 12); });
  note('赤い点 = 太陽・塔・鳥の目印の点', rx + 16, FY8 + 290, DIMC, 13);
  note('◯ = 目が止まりやすい交点', rx + 16, FY8 + 312, DIMC, 13);
  note('地平線はまん中より、上か下の線にあると', rx + 16, FY8 + 350, DIMC, 13); note('「空の絵」「地面の絵」がはっきりする', rx + 16, FY8 + 370, DIMC, 13);
  note('そろえすぎると単調になることもある。', rx + 16, FY8 + 410, DIMC, 13); note('ルールは「くずすため」にも使える', rx + 16, FY8 + 430, DIMC, 13);
  note('G で補助線を消して、絵だけでくらべよう', FX8, FY8 + FH8 + 30, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') gridK8 = +key;
  if (key === 'a' || key === 'A') align8 = !align8;
  if (key === 'g' || key === 'G') showG8 = !showG8;
  if (key === 'n' || key === 'N') { seed8++; remake8(); }
  if (key === 's' || key === 'S') saveCanvas('composition', 'png');
  return false;
}

// やってみよう
// 1. A でランダム ⇔ そろえるを切りかえ、G で補助線を消して見くらべよう。どちらが落ち着く？
// 2. 1・2・3 で、同じ絵の「そろえ方」がどう変わる？ 黄金比は三分割より中心に近い
// 3. ★ FW8・FH8 を同じ数（正方形）にすると、対角線の交点はどうなる？
// 4. わざと交点からずらして、緊張感のある配置を作ってみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let x = 1 / PHI8;
  check('黄金比：1 : 0.618… = 0.618… : 0.382…（どちらも φ）、φ² = φ + 1', near(1 / x, PHI8, 1e-12) && near(x / (1 - x), PHI8, 1e-12) && near(PHI8 * PHI8, PHI8 + 1, 1e-12));
  let t = guideOf(1, 900, 600);
  check('三分割の交点は (300, 200)・(600, 400) など 4 つ', t.pts.length === 4 && t.pts.some((p) => near(p[0], 300) && near(p[1], 200)) && t.pts.some((p) => near(p[0], 600) && near(p[1], 400)));
  let d = guideOf(3, FW8, FH8), perpOk = d.pts.length === 4;
  let corners = [[FW8, 0, 0, 0, FW8, FH8], [0, FH8, 0, 0, FW8, FH8], [0, 0, FW8, 0, 0, FH8], [FW8, FH8, FW8, 0, 0, FH8]];
  d.pts.forEach((f, i) => { let [px, py, ax, ay, bx, by] = corners[i], dx = bx - ax, dy = by - ay; if (!near((f[0] - px) * dx + (f[1] - py) * dy, 0, 1e-6) || !near((f[0] - ax) * dy - (f[1] - ay) * dx, 0, 1e-6)) perpOk = false; });
  check('対角線の交点：角からの線は対角線に垂直（内積 0）で、足は対角線の上（外積 0）', perpOk);
  check('正方形の画面なら、対角線の 4 つの交点はどれも中心', guideOf(3, 500, 500).pts.every((p) => near(p[0], 250, 1e-9) && near(p[1], 250, 1e-9)));
  let onOk = true, lessOk = true;
  for (let s = 1; s <= 20; s++) for (let k = 1; k <= 3; k++) { let r = randomLayout(s), a = alignLayout(r, k); if (!near(meanDist(a, k), 0, 1e-9)) onOk = false; if (!(meanDist(r, k) > meanDist(a, k))) lessOk = false; }
  check('そろえた配置の目印の点は、ちょうど交点の上（距離 0、20 個の種 × 3 種類）', onOk);
  check('ランダムな配置の距離 > そろえた配置の距離（同じ 60 通り）', lessOk);
  let hsh = (its) => its.map((o) => Math.round(o.x * 1e6) + ':' + Math.round(o.y * 1e6)).join();
  check('同じ種なら同じ配置、ちがう種ならちがう配置', hsh(randomLayout(9)) === hsh(randomLayout(9)) && hsh(randomLayout(9)) !== hsh(randomLayout(10)));
  reportSelfTest();
}

// ==================================================
// ここから下は「画材の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（画材店：生成りの紙に墨の文字。差し色は OKLCH で同じ明るさ L = 0.52 にそろえた青緑と赤紫）
const PAPER = [249, 245, 236];           // 背景（生成りの紙）
const INK = [27, 26, 31];                // 文字（墨）
const TEAL = [17, 120, 120], MAG = [171, 50, 118];        // 差し色（どちらも OKLab の L = 0.52）
const OCHRE = [227, 173, 75], RUST = [185, 72, 52], LEAF = [65, 134, 70];
const DIMC = [104, 97, 87], PANEL = [255, 252, 246], LINEC = [214, 206, 190];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function paperBoard() { background(...PAPER); }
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
