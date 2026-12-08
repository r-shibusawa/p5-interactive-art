// ============================================
// 08 差分成長 ─ 閉じた線（点の輪）を育てる。近すぎる点どうしは押し合い、となりの点とは引き合い、並びはなめらかにそろう。
// 辺が長くなったら、まん中に点を足す。点が増えても、外の円の中に収まるように押し返されるので、線はひだのように折りたたまれて広がる。
// 押し合う相手は空間ハッシュで近くだけを調べる。点の数が上限に届いたら、増えるのをやめて、形を整えるだけになる
// ↑↓ 押し合う半径 / ← → そろえる強さ / スペース 一時停止 / N 新しい種 / R 最初から / P 点を表示 / S 画像を保存
// ============================================

const RS8 = [7, 10, 14];                  // ★ 押し合う半径の候補
const KLS = [0.04, 0.12, 0.3];            // ★ そろえる強さの候補（大きいほど、なめらかで大きなひだ）
const CAP8 = 2400;                        // ★ 点の上限
let rI = 1, kI8 = 1, seed8 = 1, dg8 = null, paused8 = false, showPts8 = false, wall8 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart8(); }
function params8(R, kL) { return { R, maxE: R * 0.6, kA: 0.2, kR: 0.6, kL, cap: CAP8 }; }
function restart8() {
  wall8 = { x: 40 + (height - 140) / 2, y: 100 + (height - 140) / 2, r: (height - 140) / 2 };
  dg8 = makeDG(wall8.x, wall8.y, 30, 30, seed8, { ...params8(RS8[rI], KLS[kI8]), ins: 1 });
}
function wallPush(st, w) {                // 外の円からはみ出した点は、円の上へ戻す
  for (let i = 0; i < st.xs.length; i++) { let dx = st.xs[i] - w.x, dy = st.ys[i] - w.y, d = Math.hypot(dx, dy); if (d > w.r) { st.xs[i] = w.x + (dx * w.r) / d; st.ys[i] = w.y + (dy * w.r) / d; } }
}
function step8(st, w) { dgStep(st, !st.done); if (w) wallPush(st, w); }

function draw() {
  paperBoard();
  hudTitle('差分成長：押し合い・引き合い・点を足す、をくり返すと、線がひだのように折りたたまれる', '↑↓ 押し合う半径　← → そろえる強さ　スペース 一時停止　N 新しい種　R 最初から　P 点を表示　S 画像を保存');
  if (!paused8) for (let k = 0; k < 3; k++) step8(dg8, wall8);
  noFill(); stroke(...LINEC); strokeWeight(1.5); circle(wall8.x, wall8.y, 2 * wall8.r);
  let n = dg8.xs.length;
  stroke(...LEAF); strokeWeight(2.2); fill(...mixCol(LEAF, PANEL, 0.75));
  beginShape(); for (let i = 0; i < n; i++) vertex(dg8.xs[i], dg8.ys[i]); endShape(CLOSE);
  if (showPts8) { noStroke(); fill(...CORAL); for (let i = 0; i < n; i++) circle(dg8.xs[i], dg8.ys[i], 3.5); }
  let rx = wall8.x + wall8.r + 50, p = dg8.p, area = 0, len = 0;
  for (let i = 0; i < n; i++) { let j = (i + 1) % n; area += dg8.xs[i] * dg8.ys[j] - dg8.xs[j] * dg8.ys[i]; len += Math.hypot(dg8.xs[j] - dg8.xs[i], dg8.ys[j] - dg8.ys[i]); }
  panelBox(rx, 100, width - rx - 30, 330);
  [['点 ' + n + ' / ' + CAP8 + (dg8.done ? '（上限：もう増えない。形を整えるだけ）' : ''), INK, 16], ['線の長さ ' + fmtN(len, 0) + '　囲む面積 ' + fmtN(Math.abs(area) / 2, 0), INK, 15],
   ['長さ ÷ √面積 = ' + fmtN(len / Math.sqrt(Math.abs(area) / 2 + 1e-9), 1) + '（円なら 3.5。ひだが増えると大きくなる）', LEAF, 14],
   ['押し合う半径 R = ' + p.R + '　辺がこれより長いと点を足す ' + fmtN(p.maxE, 1), CORAL, 14], ['そろえる強さ = ' + p.kL + '　種 ' + seed8 + (paused8 ? '　一時停止中' : ''), CORAL, 14],
   ['1. 近すぎる点（R 以内）は押し合う', DIMC, 13], ['2. となりの点とは引き合い、まん中へそろう', DIMC, 13], ['3. 長い辺のまん中、ときどきランダムな辺にも点を足す', DIMC, 13]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 134 + i * 36, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { rI = Math.min(RS8.length - 1, rI + 1); restart8(); }
  if (key === DOWN_ARROW) { rI = Math.max(0, rI - 1); restart8(); }
  if (key === RIGHT_ARROW) { kI8 = Math.min(KLS.length - 1, kI8 + 1); restart8(); }
  if (key === LEFT_ARROW) { kI8 = Math.max(0, kI8 - 1); restart8(); }
  if (key === ' ') paused8 = !paused8;
  if (key === 'p' || key === 'P') showPts8 = !showPts8;
  if (key === 'n' || key === 'N') { seed8++; restart8(); }
  if (key === 'r' || key === 'R') restart8();
  if (key === 's' || key === 'S') saveCanvas('differential_growth', 'png');
  return false;
}

// やってみよう
// 1. そろえる強さを 0.04 と 0.3 でくらべよう。ひだの大きさが変わる
// 2. P で点を表示して、どこで点が増えているかを見よう（ひだの先？内側？）
// 3. 外の円（wall8）をなくすと？ 長方形にすると？
// 4. 点を足す場所を「左半分だけ」にすると、片側だけ育つ（dgStep のランダムな辺の選び方）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let P = params8(10, 0.12), w = { x: 200, y: 200, r: 190 }, okGap = true, minG = Infinity, okClosed = true, okCross = true, nMax = 0;
  for (let sd of [1, 2, 3]) {
    let g = makeDG(200, 200, 30, 30, sd, { ...P, cap: 300 });
    for (let k = 0; k < 600; k++) step8(g, w);                              // 育てる（上限 300 点に届く）
    for (let k = 0; k < 150; k++) { dgStep(g, false); wallPush(g, w); }      // 増やさずに落ちつかせる
    let n = g.xs.length; nMax = Math.max(nMax, n); if (n !== 300) nMax = -1e9;
    for (let i = 0; i < n; i++) { let j = (i + 1) % n; if (!(Math.hypot(g.xs[j] - g.xs[i], g.ys[j] - g.ys[i]) <= 2 * P.maxE)) okClosed = false; }   // 最後の点 → 最初の点の辺もふくむ
    let m = dgMinGap(g, 4); minG = Math.min(minG, m); if (!(m >= P.R / 2)) okGap = false;
    for (let i = 0; i < n && okCross; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segCross(g.xs[i], g.ys[i], g.xs[(i + 1) % n], g.ys[(i + 1) % n], g.xs[j], g.ys[j], g.xs[(j + 1) % n], g.ys[(j + 1) % n], 0)) { okCross = false; break; } }
  }
  check('点の上限で増えるのが止まる（3 つの種で、どれも ちょうど 300 点）', nMax === 300);
  check('線は閉じたまま：最後の点 → 最初の点の辺もふくめ、どの辺も 2·maxE 以下（3 つの種）', okClosed);
  check('落ちついたあと、輪の上で 4 つ以上はなれた点どうしは R/2 以上はなれている（いちばん近くて ' + fmtN(minG, 2) + '）', okGap);
  check('閉じた線は自分と交差しない（辺の組を総当たり、3 つの種）', okCross);
  let a = makeDG(200, 200, 30, 30, 5, P), b = makeDG(200, 200, 30, 30, 5, P), hh = (g) => { let h = hashStart(); for (let i = 0; i < g.xs.length; i++) { h = hashInts(h, q6(g.xs[i])); h = hashInts(h, q6(g.ys[i])); } return h; };
  for (let k = 0; k < 200; k++) { step8(a, w); step8(b, w); }
  check('同じ種 → 同じ形（座標を 1e-6 に丸めたハッシュ）', hh(a) === hh(b) && a.xs.length > 100);
  let hs = makeHash(P.R), okH = true; for (let i = 0; i < a.xs.length; i++) hashAdd(hs, a.xs[i], a.ys[i], i);
  for (let i = 0; i < a.xs.length; i += 7) { let s1 = []; hashNear(hs, a.xs[i], a.ys[i], P.R, (j) => { if (Math.hypot(a.xs[j] - a.xs[i], a.ys[j] - a.ys[i]) < P.R) s1.push(j); }); let s2 = []; for (let j = 0; j < a.xs.length; j++) if (Math.hypot(a.xs[j] - a.xs[i], a.ys[j] - a.ys[i]) < P.R) s2.push(j); if (s1.sort((x, y) => x - y).join() !== s2.join()) okH = false; }
  check('空間ハッシュで見つけた R 以内の点 = 総当たりで見つけた点', okH);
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
// ---- 差分成長：閉じた折れ線（点の輪）。となりとは引き合い、近すぎる点どうしは押し合い、長くなった辺には点を足す
// p = { R：押し合う半径, maxE：この長さを越えた辺は 2 つに分ける, kA：となりへ引く強さ, kR：押す強さ, kL：まっすぐにそろえる強さ, cap：点の上限, ins：何回に 1 回ランダムな辺に点を足すか }
function makeDG(cx, cy, r0, n, sd, p) {
  let rg = makeRng(sd), xs = [], ys = [];
  for (let i = 0; i < n; i++) { let a = (2 * Math.PI * i) / n, rr = r0 * (1 + 0.08 * (rndOf(rg) - 0.5)); xs.push(cx + rr * Math.cos(a)); ys.push(cy + rr * Math.sin(a)); }
  return { xs, ys, p, rg, done: false, steps: 0 };
}
function dgStep(st, grow) {             // 1 回ぶん動かす。grow のときだけ点を足す
  let { xs, ys, p } = st, n = xs.length, h = makeHash(p.R), fx = new Float64Array(n), fy = new Float64Array(n);
  for (let i = 0; i < n; i++) hashAdd(h, xs[i], ys[i], i);
  for (let i = 0; i < n; i++) {
    let a = (i + n - 1) % n, b = (i + 1) % n, x = xs[i], y = ys[i];
    fx[i] += p.kL * ((xs[a] + xs[b]) / 2 - x); fy[i] += p.kL * ((ys[a] + ys[b]) / 2 - y);   // そろえる：となり 2 つのまん中へ
    for (let j of [a, b]) { let d = Math.hypot(xs[j] - x, ys[j] - y); if (d > p.maxE * 0.5) { fx[i] += (p.kA * (xs[j] - x) * (d - p.maxE * 0.5)) / d; fy[i] += (p.kA * (ys[j] - y) * (d - p.maxE * 0.5)) / d; } }
    hashNear(h, x, y, p.R, (j) => {                                       // 押し合う：R 以内の点（空間ハッシュで近くだけ）
      if (j === i) return; let dx = x - xs[j], dy = y - ys[j], d = Math.hypot(dx, dy);
      if (d < p.R && d > 1e-9) { let f = (p.kR * (p.R - d)) / p.R / d; fx[i] += dx * f; fy[i] += dy * f; }
    });
  }
  for (let i = 0; i < n; i++) { let L = Math.hypot(fx[i], fy[i]), m = L > p.R * 0.25 ? (p.R * 0.25) / L : 1; xs[i] += fx[i] * m; ys[i] += fy[i] * m; }   // 1 回に動く量は R/4 まで
  st.steps++;
  if (!grow || xs.length >= p.cap) { if (xs.length >= p.cap) st.done = true; return; }
  let nx = [], ny = [];
  for (let i = 0; i < n; i++) {
    let b = (i + 1) % n; nx.push(xs[i]); ny.push(ys[i]);
    if (nx.length + (n - i) <= p.cap && Math.hypot(xs[b] - xs[i], ys[b] - ys[i]) > p.maxE) { nx.push((xs[i] + xs[b]) / 2); ny.push((ys[i] + ys[b]) / 2); }   // 長い辺のまん中に点を足す
  }
  if (nx.length < p.cap && st.steps % (p.ins || 2) === 0) {                                  // ときどき、ランダムな辺にも点を足す（育ち続けるため）
    let k = rndIntOf(st.rg, nx.length), b = (k + 1) % nx.length; nx.splice(k + 1, 0, (nx[k] + nx[b]) / 2); ny.splice(k + 1, 0, (ny[k] + ny[b]) / 2);
  }
  st.xs = nx; st.ys = ny;
}
function dgMinGap(st, skip) {           // 輪の上で skip 個以上はなれた点どうしの、いちばん近い距離（総当たり）
  let { xs, ys } = st, n = xs.length, m = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let k = Math.min(j - i, n - (j - i)); if (k >= skip) m = Math.min(m, Math.hypot(xs[i] - xs[j], ys[i] - ys[j])); }
  return m;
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
