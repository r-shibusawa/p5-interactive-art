// ============================================
// 04 空間コロニゼーション ─ 先に「葉の位置」（引きつける点）をばらまいておく。どの点も、影響の半径の中でいちばん近い枝の点を引っぱる。
// 引っぱられた枝の点からは、引っぱる向きの平均へ少しだけ新しい枝が伸びる。枝の先が消える半径まで届いた点は消える。
// 点がなくなるか、もう伸びなくなったら止まる。点の置き方だけで、樹形が変わる（文字の書きかえで木を描く L システムはシリーズ 2 の 03 へ）
// 1 丸い樹冠 / 2 三角 / 3 2 つの樹冠 / 4 マウスで描く（ドラッグで点を置く）/ ↑↓ 点の数 / ← → 消える半径 / N 新しい種 / S 保存
// ============================================

const NUMS = [300, 800, 1600];            // ★ 引きつける点の数の候補
const DKS = [5, 10, 18];                  // ★ 消える半径の候補（小さいほど細かい枝）
const DI = 120, DSTEP = 5, CAP4 = 5000;   // ★ 影響の半径、1 回に伸びる長さ、枝の点の上限
let shapeI = 0, numI = 1, dkI = 1, seed4 = 1, sc4 = null, area4 = null, spray4 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart4();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart4(); }
function inShape(k, x, y, A) {            // 点 (x, y) が形 k の中か（A = 描く範囲）
  let u = (x - A.x) / A.w, v = (y - A.y) / A.h;
  if (k === 0) return Math.hypot((u - 0.5) * 1.4, v - 0.4) < 0.36;
  if (k === 1) return v > 0.04 && v < 0.78 && Math.abs(u - 0.5) < 0.34 * (v - 0.04) / 0.74;
  if (k === 2) return Math.hypot(u - 0.3, v - 0.42) < 0.2 || Math.hypot(u - 0.72, v - 0.3) < 0.18;
  return false;
}
function scatter(k, n, A, sd) {           // 形 k の中に n 個、種つきでばらまく
  let r = makeRng(sd), xs = [], ys = [], tries = 0;
  while (xs.length < n && tries++ < n * 200) { let x = A.x + rndOf(r) * A.w, y = A.y + rndOf(r) * A.h; if (inShape(k, x, y, A)) { xs.push(x); ys.push(y); } }
  return [xs, ys];
}
function params4() { return { di: DI, dk: DKS[dkI], D: DSTEP, cap: CAP4 }; }
function restart4() {
  area4 = { x: 60, y: 100, w: width - 470, h: height - 150 };
  let [xs, ys] = shapeI < 3 ? scatter(shapeI, NUMS[numI], area4, seed4) : [[], []];
  sc4 = makeSC(xs, ys, [area4.x + area4.w / 2], [area4.y + area4.h], params4()); spray4 = makeRng(seed4 + 999);
}
function addPoints(x, y) {                // 描くモード：マウスのまわりに点を置く（あとから足しても、そこへ向かって伸びる）
  for (let k = 0; k < 6; k++) {
    let a = rndOf(spray4) * 2 * Math.PI, r = 30 * Math.sqrt(rndOf(spray4)), px = x + r * Math.cos(a), py = y + r * Math.sin(a);
    if (px < area4.x || px > area4.x + area4.w || py < area4.y || py > area4.y + area4.h) continue;
    sc4.ax.push(px); sc4.ay.push(py); let al = new Uint8Array(sc4.ax.length); al.set(sc4.alive); al[sc4.ax.length - 1] = 1; sc4.alive = al; sc4.nAlive++;
  }
  sc4.done = false; sc4.idle = 0;
}

function draw() {
  paperBoard();
  hudTitle('空間コロニゼーション：葉の位置に向かって枝が伸び、届いた点は消える', '1 丸い樹冠　2 三角　3 2 つの樹冠　4 マウスで描く（ドラッグ）　↑↓ 点の数　← → 消える半径　N 新しい種　S 保存');
  if (shapeI === 3 && mouseIsPressed) addPoints(mouseX, mouseY);
  for (let k = 0; k < 2; k++) scStep(sc4);
  noStroke();
  for (let a = 0; a < sc4.ax.length; a++) { if (sc4.alive[a]) { fill(...LEAF, 170); circle(sc4.ax[a], sc4.ay[a], 4); } else { fill(...LEAF, 35); circle(sc4.ax[a], sc4.ay[a], 3); } }
  let w = scThick(sc4), buckets = new Map();               // 太さごとにまとめて描く（速くするため）
  for (let i = 0; i < sc4.nx.length; i++) { let p = sc4.par[i]; if (p < 0) continue; let sw = Math.min(14, Math.round(2 * (0.7 + 0.45 * Math.sqrt(w[i]))) / 2); if (!buckets.has(sw)) buckets.set(sw, []); buckets.get(sw).push(i); }
  stroke(...INK); noFill();
  for (let [sw, ids] of buckets) { strokeWeight(sw); beginShape(LINES); for (let i of ids) { let p = sc4.par[i]; vertex(sc4.nx[p], sc4.ny[p]); vertex(sc4.nx[i], sc4.ny[i]); } endShape(); }
  // ---- 右のパネル
  let rx = width - 390; panelBox(rx, 100, 360, 330);
  let lines4 = [
    ['形 ' + ['丸い樹冠', '三角', '2 つの樹冠', 'マウスで描く'][shapeI] + '　種 ' + seed4, INK, 16],
    ['引きつける点 ' + sc4.ax.length + '　残り ' + sc4.nAlive, LEAF, 15],
    ['枝の点 ' + sc4.nx.length + ' / ' + CAP4 + '　消えた点 ' + sc4.kills.length, INK, 15],
    ['影響の半径 ' + DI + '　消える半径 ' + DKS[dkI] + '　1 回に伸びる ' + DSTEP, CORAL, 14],
    [sc4.done ? (sc4.nAlive === 0 ? '止まった：点が全部消えた' : sc4.nx.length >= CAP4 ? '止まった：枝の点の上限' : '止まった：もう伸びない（残りは遠い点など）') : '育っている…', sc4.done ? CORAL : DIMC, 14],
    ['枝の太さ = その先にある枝の点の数（の平方根）', DIMC, 13],
    ['濃い緑の点 = まだ引っぱっている葉の位置', DIMC, 13],
    ['うすい点 = 枝が届いて消えた位置', DIMC, 13],
  ];
  lines4.forEach(([s, c, z], i) => note(s, rx + 16, 132 + i * 34, c, z));
  if (shapeI === 3 && sc4.ax.length === 0) note('ドラッグして、枝を伸ばしたい場所に点を置こう', area4.x + 20, area4.y + 40, CORAL, 18);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4'].includes(key)) { shapeI = +key - 1; restart4(); }
  if (key === UP_ARROW) { numI = Math.min(NUMS.length - 1, numI + 1); restart4(); }
  if (key === DOWN_ARROW) { numI = Math.max(0, numI - 1); restart4(); }
  if (key === RIGHT_ARROW) { dkI = Math.min(DKS.length - 1, dkI + 1); restart4(); }
  if (key === LEFT_ARROW) { dkI = Math.max(0, dkI - 1); restart4(); }
  if (key === 'n' || key === 'N') { seed4++; restart4(); }
  if (key === 's' || key === 'S') saveCanvas('space_colonization', 'png');
  return false;
}

// やってみよう
// 1. 1 2 3 で点の置き方を変えよう。同じ規則なのに、樹形がこんなに変わる
// 2. 消える半径を 5 → 18 にすると、枝の細かさはどう変わる？
// 3. 4 で、空中に島のように点を置くと、枝はそこまで届く？（影響の半径 DI より遠いと届かない）
// 4. 根もとを 2 つにすると（makeSC の rootX, rootY）、2 本の木が場所を取り合う

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let A = { x: 0, y: 0, w: 600, h: 500 }, P = { di: DI, dk: 10, D: DSTEP, cap: CAP4 };
  let grow = (sd) => { let [xs, ys] = scatter(0, 500, A, sd), s = makeSC(xs, ys, [300], [500], P); for (let k = 0; k < 2000 && !s.done; k++) scStep(s); return s; };
  let a = grow(3), b = grow(3), c = grow(4);
  check('同じ種 → 同じ枝（座標を 1e-6 に丸めたハッシュ）、ちがう種 → ちがう枝', scHash(a) === scHash(b) && scHash(a) !== scHash(c));
  check('葉の点が消えたのは、そのときの枝の点が消える半径 dk 以内に来たときだけ（' + a.kills.length + ' 個を総当たりで確かめる）', scKillsOk(a) && a.kills.length > 100);
  let okAlive = true;
  for (let i = 0; i < a.ax.length; i++) if (a.alive[i]) for (let j = 0; j < a.nx.length; j++) if (Math.hypot(a.nx[j] - a.ax[i], a.ny[j] - a.ay[i]) <= P.dk) okAlive = false;
  check('残っている葉の点からは、どの枝の点も dk より遠い（総当たり）', okAlive);
  let okD = true; for (let i = 1; i < a.nx.length; i++) { let p = a.par[i]; if (!(p >= 0 && p < i) || !near(Math.hypot(a.nx[i] - a.nx[p], a.ny[i] - a.ny[p]), DSTEP, 1e-9)) okD = false; }
  check('新しい枝の点はどれも、親の点からちょうど ' + DSTEP + '（1e-9）、親は自分より先にできた点', okD && a.nx.length > 50);
  let r = makeRng(77), okN = true, found = 0;
  for (let k = 0; k < 300; k++) {
    let x = rndOf(r) * 600, y = rndOf(r) * 500, [id, d] = scNearest(a, x, y, DI), bi = -1, bd = Infinity;
    for (let j = 0; j < a.nx.length; j++) { let dd = Math.hypot(a.nx[j] - x, a.ny[j] - y); if (dd <= DI && dd < bd) { bd = dd; bi = j; } }
    if (bi !== id || (bi >= 0 && !near(d, bd, 1e-9))) okN = false; if (bi >= 0) found++;
  }
  check('空間ハッシュで探したいちばん近い枝の点 = 総当たりで探した点（300 か所、' + found + ' か所で見つかる）', okN && found > 100);
  check('止まった：点がなくなったか、もう伸びなくなった（無限に続かない）', a.done && a.nx.length <= CAP4);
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
// ---- 空間ハッシュ：平面を一辺 cs のマスに分けて、点の番号をマスごとに覚える。近くの点だけを調べれば済む（全部の組を調べない）
function makeHash(cs) { return { cs, m: new Map() }; }
function hashKey(ix, iy) { return (ix + 32768) * 65536 + (iy + 32768); }
function hashAdd(h, x, y, id) {
  let k = hashKey(Math.floor(x / h.cs), Math.floor(y / h.cs)), a = h.m.get(k);
  if (a) a.push(id); else h.m.set(k, [id]);
}
function hashNear(h, x, y, r, fn) {     // (x, y) から r 以内かもしれない点の番号すべてに fn(id) を呼ぶ（距離は呼ぶ側で確かめる）
  let x0 = Math.floor((x - r) / h.cs), x1 = Math.floor((x + r) / h.cs), y0 = Math.floor((y - r) / h.cs), y1 = Math.floor((y + r) / h.cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) { let a = h.m.get(hashKey(ix, iy)); if (a) for (let id of a) fn(id); }
}
function nearestIn(h, xs, ys, x, y, r) {   // r 以内でいちばん近い点 → [番号, 距離]（なければ [-1, Infinity]）
  let best = -1, bd = r;
  hashNear(h, x, y, r, (id) => { let d = Math.hypot(xs[id] - x, ys[id] - y); if (d <= bd && (best < 0 || d < bd || id < best)) { bd = d; best = id; } });
  return best < 0 ? [-1, Infinity] : [best, bd];
}
// ---- 空間コロニゼーション：引きつける点（葉の位置）に向かって枝が伸び、枝の先が近くまで来た点は消える
// p = { di：影響の半径, dk：消える半径, D：1 回に伸びる長さ, cap：枝の点の上限 }
function makeSC(ax, ay, rootX, rootY, p) {
  let st = { ax: ax.slice(), ay: ay.slice(), alive: new Uint8Array(ax.length).fill(1), nAlive: ax.length, nx: [], ny: [], par: [], depth: [], p, h: makeHash(Math.max(4, p.di / 2)), done: false, kills: [], age: 0, idle: 0 };
  for (let i = 0; i < rootX.length; i++) scAdd(st, rootX[i], rootY[i], -1);
  return st;
}
function scAdd(st, x, y, par) { let id = st.nx.length; st.nx.push(x); st.ny.push(y); st.par.push(par); st.depth.push(par < 0 ? 0 : st.depth[par] + 1); hashAdd(st.h, x, y, id); return id; }
function scNearest(st, x, y, r) {        // r 以内でいちばん近い枝の点（空間ハッシュで）
  let best = -1, bd = Infinity, rr = r * r, h = st.h, cs = h.cs;
  let x0 = Math.floor((x - r) / cs), x1 = Math.floor((x + r) / cs), y0 = Math.floor((y - r) / cs), y1 = Math.floor((y + r) / cs);
  for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) {
    let a = h.m.get(hashKey(ix, iy)); if (!a) continue;
    for (let id of a) { let d2 = (st.nx[id] - x) ** 2 + (st.ny[id] - y) ** 2; if (d2 <= rr && (d2 < bd || (d2 === bd && id < best))) { bd = d2; best = id; } }
  }
  return [best, Math.sqrt(bd)];
}
function scStep(st) {                    // 1 回ぶん育てる → 増えた枝の点の数
  if (st.done) return 0;
  let p = st.p, n0 = st.nx.length, sx = new Float64Array(n0), sy = new Float64Array(n0), cnt = new Int32Array(n0), any = false, killed = 0;
  for (let a = 0; a < st.ax.length; a++) {
    if (!st.alive[a]) continue;
    let [id, d] = scNearest(st, st.ax[a], st.ay[a], p.di);
    if (id < 0) continue;
    if (d <= p.dk) { st.alive[a] = 0; st.nAlive--; killed++; st.kills.push([a, d, n0]); continue; }   // 枝の先が届いた点は消える（記録も残す）
    sx[id] += (st.ax[a] - st.nx[id]) / d; sy[id] += (st.ay[a] - st.ny[id]) / d; cnt[id]++; any = true;
  }
  let added = 0;
  for (let i = 0; i < n0 && st.nx.length < p.cap; i++) {
    if (!cnt[i]) continue;
    let L = Math.hypot(sx[i], sy[i]); if (L < 1e-6) continue;           // 反対向きの点どうしが打ち消したら、伸ばさない
    let x = st.nx[i] + (p.D * sx[i]) / L, y = st.ny[i] + (p.D * sy[i]) / L;
    if (scNearest(st, x, y, p.D * 0.3)[0] >= 0) continue;               // すでに同じ場所に点がある（行ったり来たり）→ 足さない
    scAdd(st, x, y, i); added++;
  }
  if (!any && st.nAlive > 0 && st.nx.length < p.cap) {                  // まだどの点にも届かない → いちばん新しい先端を、点のまん中へ伸ばす（幹）
    let mx = 0, my = 0, c = 0; for (let a = 0; a < st.ax.length; a++) if (st.alive[a]) { mx += st.ax[a]; my += st.ay[a]; c++; }
    let t = st.nx.length - 1, L = Math.hypot(mx / c - st.nx[t], my / c - st.ny[t]);
    if (L > 1e-6) { scAdd(st, st.nx[t] + (p.D * (mx / c - st.nx[t])) / L, st.ny[t] + (p.D * (my / c - st.ny[t])) / L, t); added++; }
  }
  st.age++; st.idle = added || killed ? 0 : st.idle + 1;
  if (st.nAlive === 0 || st.nx.length >= p.cap || st.idle > 20) st.done = true;   // ★ 止まる：点がなくなった・上限・もう伸びない
  return added;
}
function scThick(st) {                   // 枝の太さ：その先にある点の数（パイプのように、先の枝を全部まとめた太さ）
  let w = new Float64Array(st.nx.length).fill(1);
  for (let i = st.nx.length - 1; i >= 0; i--) if (st.par[i] >= 0) w[st.par[i]] += w[i];
  return w;
}
function scHash(st) { let h = hashStart(); for (let i = 0; i < st.nx.length; i++) { h = hashInts(h, q6(st.nx[i])); h = hashInts(h, q6(st.ny[i])); h = hashInts(h, st.par[i]); } return h; }
function scKillsOk(st) {                // 消えた点はどれも、消えたときにあった枝の点のどれかから dk 以内（総当たりで確かめる）。生きている点は今の枝から dk より遠い
  let ok = st.kills.length > 0;
  for (let [a, d, n0] of st.kills) {
    let m = Infinity; for (let i = 0; i < n0; i++) m = Math.min(m, Math.hypot(st.nx[i] - st.ax[a], st.ny[i] - st.ay[a]));
    if (!(m <= st.p.dk + 1e-9) || Math.abs(m - d) > 1e-9) ok = false;
  }
  return ok;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
