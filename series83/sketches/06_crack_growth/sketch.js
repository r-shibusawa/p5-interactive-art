// ============================================
// 06 ひび割れのように育つ ─ 線はまっすぐ伸び、ほかの線（か、ふち）にぶつかったところで止まる。
// 新しい線は、すでにある線の途中から、その線に直角に生まれる。くり返すと、乾いた土や古い器のひび、都市の区画のような模様になる。
// ぶつかりの判定は、伸びた分の小さな線分を空間ハッシュに入れて、近くだけを調べる。線の数には上限がある
// 1 直角 / 2 直角 ± ゆらぎ / 3 斜め 60° / ↑↓ 同時に伸びる線の数 / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const CAP6 = 450;                          // ★ 線の数の上限
const ACTS = [2, 6, 16];                   // ★ 同時に伸びる線の数の候補
const V6 = 3, HC6 = 24;                    // ★ 1 コマに伸びる長さ、空間ハッシュのマスの大きさ
let modeI = 0, actI = 1, seed6 = 1, cr6 = null, buf6 = null, box6 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart6(); }
function makeCracks(B, sd, mode, act, cap) {   // B = ふちの長方形 { x0, y0, x1, y1 }
  let st = { B, r: makeRng(sd), mode, act, cap, L: [], h: makeHash(HC6), pieces: [], done: false };
  for (let k = 0; k < 2; k++) {            // はじめの線：ランダムな点から、反対向きに 2 本
    let x = rndRangeOf(st.r, B.x0 + 0.3 * (B.x1 - B.x0), B.x1 - 0.3 * (B.x1 - B.x0)), y = rndRangeOf(st.r, B.y0 + 0.3 * (B.y1 - B.y0), B.y1 - 0.3 * (B.y1 - B.y0)), a = rndOf(st.r) * Math.PI;
    newCrack(st, x, y, a, -1); newCrack(st, x, y, a + Math.PI, -1);
  }
  return st;
}
function newCrack(st, x, y, a, parent) { st.L.push({ sx: x, sy: y, ex: x, ey: y, dx: Math.cos(a), dy: Math.sin(a), parent, on: true, end: 'grow', gen: parent < 0 ? 0 : st.L[parent].gen + 1 }); }
function addPiece(st, id, x0, y0, x1, y1) {   // 伸びた分の線分を、その線分の外枠が重なるマスすべてに入れる
  let p = st.pieces.length, cs = st.h.cs; st.pieces.push([id, x0, y0, x1, y1]);
  for (let ix = Math.floor(Math.min(x0, x1) / cs); ix <= Math.floor(Math.max(x0, x1) / cs); ix++)
    for (let iy = Math.floor(Math.min(y0, y1) / cs); iy <= Math.floor(Math.max(y0, y1) / cs); iy++) hashAdd(st.h, (ix + 0.5) * cs, (iy + 0.5) * cs, p);
}
function spawn(st) {                      // 長さに比例した確率で線を 1 本選び、その途中から新しい線を出す
  let tot = 0; for (let c of st.L) tot += Math.hypot(c.ex - c.sx, c.ey - c.sy);
  if (tot < 1) return;
  let u = rndOf(st.r) * tot, id = 0;
  for (; id < st.L.length - 1; id++) { let l = Math.hypot(st.L[id].ex - st.L[id].sx, st.L[id].ey - st.L[id].sy); if (u < l) break; u -= l; }
  let c = st.L[id], l = Math.hypot(c.ex - c.sx, c.ey - c.sy); if (l < 8) return;
  let t = clampv(u / l, 0.05, 0.95), x = c.sx + (c.ex - c.sx) * t, y = c.sy + (c.ey - c.sy) * t, side = rndOf(st.r) < 0.5 ? -1 : 1;
  let turn = st.mode === 2 ? Math.PI / 3 : Math.PI / 2, jit = st.mode === 1 ? (rndOf(st.r) - 0.5) * 0.5 : 0;   // 直角（90°）か 60°、ゆらぎは ±0.25 ラジアン
  newCrack(st, x, y, Math.atan2(c.dy, c.dx) + side * turn + jit, id);
}
function crackStep(st, onPiece) {         // 伸びている線を V6 ずつ伸ばす
  if (st.done) return;
  let active = 0;
  for (let id = 0; id < st.L.length; id++) {
    let c = st.L[id]; if (!c.on) continue; active++;
    let nx = c.ex + c.dx * V6, ny = c.ey + c.dy * V6, best = 2, B = st.B;
    hashNear(st.h, (c.ex + nx) / 2, (c.ey + ny) / 2, V6, (p) => {             // 近くの線分だけ調べる
      let q = st.pieces[p]; if (q[0] === id) return;
      let t = segHitT(c.ex, c.ey, nx, ny, q[1], q[2], q[3], q[4]); if (t > 1e-9 && t < best) best = t;
    });
    let tb = 2;                           // ふちに当たる位置
    if (nx < B.x0) tb = Math.min(tb, (B.x0 - c.ex) / (nx - c.ex)); if (nx > B.x1) tb = Math.min(tb, (B.x1 - c.ex) / (nx - c.ex));
    if (ny < B.y0) tb = Math.min(tb, (B.y0 - c.ey) / (ny - c.ey)); if (ny > B.y1) tb = Math.min(tb, (B.y1 - c.ey) / (ny - c.ey));
    let t = Math.min(1, best, tb), ex = c.ex + (nx - c.ex) * t, ey = c.ey + (ny - c.ey) * t;
    addPiece(st, id, c.ex, c.ey, ex, ey); if (onPiece) onPiece(c.ex, c.ey, ex, ey, c.gen);
    c.ex = ex; c.ey = ey;
    if (t < 1) { c.on = false; c.end = best <= tb ? 'line' : 'edge'; active--; }   // ぶつかった → 止まる
  }
  let tries = 0;
  while (active < st.act && st.L.length < st.cap && tries++ < 10) { let n0 = st.L.length; spawn(st); if (st.L.length > n0) active++; }
  if (active === 0) st.done = true;       // ★ 上限に届いて、全部止まったら終わり
}
function restart6() {
  box6 = { x0: 40, y0: 100, x1: width - 380, y1: height - 40 };
  cr6 = makeCracks(box6, seed6, modeI, ACTS[actI], CAP6);
  if (buf6) buf6.remove(); buf6 = createGraphics(width, height); buf6.pixelDensity(1); buf6.noStroke(); buf6.fill(...PANEL); buf6.rect(box6.x0, box6.y0, box6.x1 - box6.x0, box6.y1 - box6.y0);
  buf6.noFill(); buf6.stroke(...INK); buf6.strokeWeight(3); buf6.rect(box6.x0, box6.y0, box6.x1 - box6.x0, box6.y1 - box6.y0);
}

function draw() {
  paperBoard();
  hudTitle('ひび割れのように育つ：まっすぐ伸び、ぶつかると止まり、途中から直角に新しい線', '1 直角　2 直角 ± ゆらぎ　3 斜め 60°　↑↓ 同時に伸びる線の数　N 新しい種　R 最初から　S 画像を保存');
  for (let k = 0; k < 3; k++) crackStep(cr6, (x0, y0, x1, y1, g) => { buf6.stroke(...INK); buf6.strokeWeight(Math.max(1, 3.2 - g * 0.5)); buf6.line(x0, y0, x1, y1); });
  image(buf6, 0, 0);
  noStroke(); fill(...CORAL); for (let c of cr6.L) if (c.on) circle(c.ex, c.ey, 7);
  let rx = width - 350, nL = cr6.L.length, nLine = cr6.L.filter((c) => c.end === 'line').length, nEdge = cr6.L.filter((c) => c.end === 'edge').length;
  panelBox(rx, 100, 320, 290);
  [['線 ' + nL + ' / ' + CAP6 + (nL >= CAP6 ? '（上限）' : ''), INK, 16], ['伸びている線 ' + cr6.L.filter((c) => c.on).length + '（サンゴ色）', CORAL, 15],
   ['止まった：線で ' + nLine + '、ふちで ' + nEdge, INK, 15], ['生まれる角度：' + ['直角', '直角 ± ゆらぎ', '斜め 60°'][modeI], LEAF, 15],
   ['同時に伸びる線 ' + ACTS[actI] + ' 本まで　種 ' + seed6, DIMC, 14], ['太い線 = 早く生まれた線', DIMC, 13], [cr6.done ? '止まった：上限に届いて、全部止まった' : '育っている…', cr6.done ? CORAL : DIMC, 14]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 134 + i * 34, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { modeI = +key - 1; restart6(); }
  if (key === UP_ARROW) { actI = Math.min(ACTS.length - 1, actI + 1); restart6(); }
  if (key === DOWN_ARROW) { actI = Math.max(0, actI - 1); restart6(); }
  if (key === 'n' || key === 'N') { seed6++; restart6(); }
  if (key === 'r' || key === 'R') restart6();
  if (key === 's' || key === 'S') saveCanvas('cracks', 'png');
  return false;
}

// やってみよう
// 1. 1 と 3 をくらべよう。直角だと四角い区画、60° だと三角や六角形っぽい区画になる
// 2. 同時に伸びる線を 2 本にすると、長い線と短い線の差が大きくなる。16 本だと？
// 3. CAP6 を 100 と 1500 にして、区画の大きさの分布をくらべよう
// 4. ふちの長方形を円にするには？（crackStep の「ふちに当たる位置」を書きかえる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (sd, mode) => { let s = makeCracks({ x0: 0, y0: 0, x1: 600, y1: 400 }, sd, mode, 6, 160); while (!s.done) crackStep(s); return s; };
  let a = run(3, 0), b = run(3, 0), c = run(4, 0), m = run(3, 1);
  let hsh = (s) => { let h = hashStart(); for (let q of s.L) for (let v of [q.sx, q.sy, q.ex, q.ey]) h = hashInts(h, q6(v)); return h; };
  check('同じ種 → 同じ線（端の座標を 1e-6 に丸めたハッシュ）、ちがう種 → ちがう線', hsh(a) === hsh(b) && hsh(a) !== hsh(c));
  let noCross = (s) => { for (let i = 0; i < s.L.length; i++) for (let j = i + 1; j < s.L.length; j++) { let p = s.L[i], q = s.L[j]; if (segCross(p.sx, p.sy, p.ex, p.ey, q.sx, q.sy, q.ex, q.ey, 1e-6)) return false; } return true; };
  check('どの 2 本の線も交差しない（' + a.L.length + ' 本、すべての組を総当たり。T 字に触れるのは交差にふくめない）', a.L.length === 160 && noCross(a) && noCross(m));
  check('交差の判定そのものは正しい：X 字の 2 本は「交差」、T 字と離れた 2 本は「交差しない」', segCross(0, 0, 10, 10, 0, 10, 10, 0) && !segCross(0, 5, 10, 5, 5, 5, 5, 10) && !segCross(0, 0, 1, 0, 0, 2, 1, 2));
  let ptSeg = (x, y, q) => { let vx = q.ex - q.sx, vy = q.ey - q.sy, t = clampv(((x - q.sx) * vx + (y - q.sy) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(q.sx + vx * t - x, q.sy + vy * t - y); };
  check('親のある線はどれも、親の線の上から生まれた（距離 1e-9 以内）', a.L.every((q) => q.parent < 0 || ptSeg(q.sx, q.sy, a.L[q.parent]) < 1e-9));
  let okEnd = a.L.every((q, i) => q.end === 'edge' ? (near(q.ex, 0, 1e-9) || near(q.ex, 600, 1e-9) || near(q.ey, 0, 1e-9) || near(q.ey, 400, 1e-9)) : q.end === 'line' ? a.L.some((o, j) => j !== i && ptSeg(q.ex, q.ey, o) < 1e-6) : false);
  check('止まった線の先は、ほかの線の上か、ふちの上にある（ぶつかったところで止まった）', okEnd && a.done);
  let okPerp = a.L.every((q) => q.parent < 0 || near(Math.abs(q.dx * a.L[q.parent].dx + q.dy * a.L[q.parent].dy), 0, 1e-9));
  check('モード 1：新しい線は親の線と直角（向きの内積 = 0）', okPerp);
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
// ---- 線分の道具
function segCross(ax, ay, bx, by, cx, cy, dx, dy, eps) {   // 2 本の線分が「本当に交差」しているか（端で触れるだけ・T 字はふくめない）
  let rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return false;                               // 平行（重なりはここでは考えない）
  let t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den, e = eps === undefined ? 1e-6 : eps;
  return t > e && t < 1 - e && u > e && u < 1 - e;
}
function segHitT(ax, ay, bx, by, cx, cy, dx, dy) {   // 線分 a→b が線分 c–d に当たる位置 t（0〜1）。当たらなければ −1
  let rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return -1;
  let t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
