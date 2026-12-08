// ============================================
// 05 菌糸のように伸びる ─ 糸の先端は、少しずつ向きをゆらしながら進む。ときどき枝分かれして、新しい先端が生まれる。
// 先端の前に、ほかの糸（自分の糸の古い部分もふくむ）があったら、そこで止まる。シャーレ（円）の外にも出ない。
// 糸の点は空間ハッシュに入れておき、先端のまわりだけを調べる（数千本の糸でも速い）（集団で道を作る粘菌のシミュレーションはシリーズ 3 の 15 へ）
// クリック 胞子を置く / ↑↓ 枝分かれの確率 / ← → 曲がりやすさ / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const PBS = [0.015, 0.035, 0.07];         // ★ 1 歩ごとに枝分かれする確率の候補
const BENDS = [0.04, 0.12, 0.3];          // ★ 1 歩ごとに向きがゆれる大きさの候補（ラジアン）
const V5 = 2, COLR = 4.5, CAP5 = 40000;   // ★ 1 歩の長さ、ぶつかる距離、糸の点の上限
const SELFK = 6;                          // 自分の糸の、直前の SELFK 歩の点にはぶつからない
let pbI = 1, bendI = 1, seed5 = 1, hy5 = null, buf5 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart5();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart5(); }
function makeHy(cx, cy, R, sd, pb, bend, cap) {
  return { cx, cy, R, r: makeRng(sd), pb, bend, cap, px: [], py: [], owner: [], seq: [], th: [], tips: [], h: makeHash(COLR), stops: [], done: false };
}
function newThread(st, x, y, a, parent, list) { let t = st.th.length; st.th.push({ parent, ox: x, oy: y, n: 0, gen: parent < 0 ? 0 : st.th[parent].gen + 1 }); list.push({ t, x, y, a }); return t; }
function addPoint(st, t, x, y) { let id = st.px.length; st.px.push(x); st.py.push(y); st.owner.push(t); st.seq.push(st.th[t].n++); hashAdd(st.h, x, y, id); return id; }
function spore(st, x, y) {                // 胞子：その場所から 3 方向に糸が出る
  let a0 = rndOf(st.r) * 2 * Math.PI;
  for (let k = 0; k < 3; k++) { let t = newThread(st, x, y, a0 + (k * 2 * Math.PI) / 3, -1, st.tips); addPoint(st, t, x, y); }
}
function blocks(st, t, j, x, y) {         // 糸 t の先端 (x, y) にとって、点 j は「ぶつかる相手」か
  let o = st.owner[j], T = st.th[t];
  if (o === t) return st.th[t].n - st.seq[j] > SELFK;                       // 自分の糸：直前の数歩は除く
  if (o === T.parent && Math.hypot(st.px[j] - T.ox, st.py[j] - T.oy) < 3 * COLR) return false;   // 分かれたところの親の糸
  if (st.th[o].parent === t && Math.hypot(st.px[j] - st.th[o].ox, st.py[j] - st.th[o].oy) < 3 * COLR) return false;   // 分かれたところの子の糸
  if (o !== t && st.th[o].parent < 0 && T.parent < 0 && Math.hypot(st.px[j] - T.ox, st.py[j] - T.oy) < 3 * COLR && T.ox === st.th[o].ox && T.oy === st.th[o].oy) return false;   // 同じ胞子から出た糸どうし
  return true;
}
function hyStep(st, onSeg) {              // 全部の先端を 1 歩ずつ進める
  if (st.done) return;
  let next = [];
  for (let tp of st.tips) {
    tp.a += (rndOf(st.r) * 2 - 1) * st.bend;
    let x = tp.x + V5 * Math.cos(tp.a), y = tp.y + V5 * Math.sin(tp.a), hit = -1;
    if (Math.hypot(x - st.cx, y - st.cy) > st.R) { st.stops.push([tp.t, x, y, -1]); continue; }   // シャーレのふち
    hashNear(st.h, x, y, COLR, (j) => { if (hit < 0 && Math.hypot(st.px[j] - x, st.py[j] - y) < COLR && blocks(st, tp.t, j, x, y)) hit = j; });
    if (hit >= 0) { st.stops.push([tp.t, x, y, hit]); continue; }                               // ほかの糸にぶつかった → 止まる
    if (onSeg) onSeg(tp.x, tp.y, x, y, st.th[tp.t].gen);
    tp.x = x; tp.y = y; addPoint(st, tp.t, x, y); next.push(tp);
    if (rndOf(st.r) < st.pb) {            // 枝分かれ：左か右へ 0.5〜0.9 ラジアン
      let s = rndOf(st.r) < 0.5 ? -1 : 1; newThread(st, x, y, tp.a + s * (0.5 + 0.4 * rndOf(st.r)), tp.t, next);
    }
    if (st.px.length >= st.cap) break;
  }
  st.tips = next;
  if (st.px.length >= st.cap || !st.tips.length) st.done = true;             // ★ 止まる：点の上限か、全部の先端が止まった
}
function restart5() {
  let R = Math.min(height - 150, width - 470) / 2;
  hy5 = makeHy(40 + R, 105 + R, R, seed5, PBS[pbI], BENDS[bendI], CAP5);
  for (let k = 0; k < 5; k++) { let a = rndOf(hy5.r) * 2 * Math.PI, r = R * 0.6 * Math.sqrt(rndOf(hy5.r)); spore(hy5, hy5.cx + r * Math.cos(a), hy5.cy + r * Math.sin(a)); }
  if (buf5) buf5.remove(); buf5 = createGraphics(width, height); buf5.pixelDensity(1);
  buf5.noStroke(); buf5.fill(...PANEL); buf5.circle(hy5.cx, hy5.cy, 2 * R); buf5.noFill(); buf5.stroke(...LINEC); buf5.strokeWeight(2); buf5.circle(hy5.cx, hy5.cy, 2 * R + 4);
}
function segCol(gen) { return gen === 0 ? INK : gen < 3 ? mixCol(INK, CORAL, gen / 3) : mixCol(CORAL, OCHRE, Math.min(1, (gen - 3) / 6)); }

function draw() {
  paperBoard();
  hudTitle('菌糸のように伸びる：ゆらぎながら進み、枝分かれし、ほかの糸にぶつかると止まる', 'クリック 胞子を置く　↑↓ 枝分かれの確率　← → 曲がりやすさ　N 新しい種　R 最初から　S 画像を保存');
  for (let k = 0; k < 2; k++) hyStep(hy5, (x0, y0, x1, y1, g) => { buf5.stroke(...segCol(g)); buf5.strokeWeight(g === 0 ? 1.8 : 1.2); buf5.line(x0, y0, x1, y1); });
  image(buf5, 0, 0);
  noStroke(); fill(...LEAF); for (let tp of hy5.tips) circle(tp.x, tp.y, 4);
  let rx = width - 390; panelBox(rx, 105, 360, 300);
  let L = [
    ['先端 ' + hy5.tips.length + '　糸 ' + hy5.th.length + ' 本', LEAF, 16],
    ['糸の点 ' + hy5.px.length + ' / ' + CAP5 + (hy5.done ? '（止まった）' : ''), INK, 15],
    ['止まった先端：ぶつかって ' + hy5.stops.filter((s) => s[3] >= 0).length + '、ふちで ' + hy5.stops.filter((s) => s[3] < 0).length, INK, 15],
    ['枝分かれの確率 ' + PBS[pbI] + ' / 歩', CORAL, 15],
    ['曲がりやすさ ±' + BENDS[bendI] + ' ラジアン / 歩', CORAL, 15],
    ['ぶつかる距離 ' + COLR + '　1 歩 ' + V5 + '　種 ' + seed5, DIMC, 14],
    ['色：最初の糸 = こげ茶 → 何度も分かれた糸 = 黄土', DIMC, 13],
    ['緑の点 = 今、伸びている先端', DIMC, 13],
  ];
  L.forEach(([s, c, z], i) => note(s, rx + 16, 137 + i * 32, c, z));
  drawSelfTest();
}
function mousePressed() { if (Math.hypot(mouseX - hy5.cx, mouseY - hy5.cy) < hy5.R * 0.95 && hy5.px.length < CAP5) { spore(hy5, mouseX, mouseY); hy5.done = false; } }
function keyPressed() {
  if (key === UP_ARROW) { pbI = Math.min(PBS.length - 1, pbI + 1); restart5(); }
  if (key === DOWN_ARROW) { pbI = Math.max(0, pbI - 1); restart5(); }
  if (key === RIGHT_ARROW) { bendI = Math.min(BENDS.length - 1, bendI + 1); restart5(); }
  if (key === LEFT_ARROW) { bendI = Math.max(0, bendI - 1); restart5(); }
  if (key === 'n' || key === 'N') { seed5++; restart5(); }
  if (key === 'r' || key === 'R') restart5();
  if (key === 's' || key === 'S') saveCanvas('hyphae', 'png');
  return false;
}

// やってみよう
// 1. 曲がりやすさを最大にすると、糸はくるくる回って、すぐに自分にぶつかる
// 2. 枝分かれの確率を上げると、すき間がすぐに埋まり、細かい網の目になる
// 3. 胞子を 1 つだけ置いて、シャーレ全体に広がるまでの様子を見よう
// 4. ぶつかったときに止まるのではなく、ときどき乗りこえる規則にすると？（hyStep を書きかえる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let run = (sd) => { let s = makeHy(200, 200, 190, sd, 0.02, 0.12, 4000); spore(s, 200, 200); spore(s, 120, 260); while (!s.done) hyStep(s); return s; };
  let hsh = (s) => { let h = hashStart(); for (let i = 0; i < s.px.length; i++) { h = hashInts(h, q6(s.px[i])); h = hashInts(h, q6(s.py[i])); h = hashInts(h, s.owner[i]); } return h; };
  let a = run(5), b = run(5), c = run(6);
  check('同じ種 → 同じ糸（座標を 1e-6 に丸めたハッシュ）、ちがう種 → ちがう糸', hsh(a) === hsh(b) && hsh(a) !== hsh(c) && a.px.length > 500);
  let okStop = true, nHit = 0;
  for (let [t, x, y, j] of a.stops) if (j >= 0) { nHit++; if (!(Math.hypot(a.px[j] - x, a.py[j] - y) < COLR)) okStop = false; }
  check('ぶつかって止まった先端は、どれも ぶつかる距離 ' + COLR + ' の中に相手の点があった（' + nHit + ' 回）', okStop && nHit >= 10);
  let okGap = true;                       // 総当たり：どの点も、置いたときに「ぶつかる相手」の点が近くになかった
  let tmp = makeHy(200, 200, 190, 5, 0.02, 0.12, 4000); tmp.th = a.th.map((T) => ({ ...T, n: 0 }));
  for (let i = 0; i < a.px.length; i++) {
    let t = a.owner[i]; tmp.th[t].n = a.seq[i]; tmp.px = a.px; tmp.py = a.py; tmp.owner = a.owner; tmp.seq = a.seq;
    if (a.seq[i] === 0) continue;
    for (let j = 0; j < i; j++) if (Math.hypot(a.px[j] - a.px[i], a.py[j] - a.py[i]) < COLR && blocks(tmp, t, j, a.px[i], a.py[i])) { okGap = false; break; }
    if (!okGap) break;
  }
  check('総当たり：どの糸の点も、置いた時点で、ぶつかる相手の点から ' + COLR + ' 以上はなれていた（空間ハッシュの見落としなし）', okGap);
  let okIn = a.px.every((x, i) => Math.hypot(x - 200, a.py[i] - 200) <= 190 + 1e-9);
  check('糸はシャーレ（半径 190 の円）の外に出ない', okIn);
  check('止まる：全部の先端が止まるか、点の上限で終わる（無限に続かない）', a.done && a.px.length <= 4000 && a.th.length > 10);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
