// ============================================
// 10 円を詰める ─ 場所をランダムに選び、ほかの円の外なら、半径 1 の円を置く。円は少しずつ大きくなり、
// ほかの円かふちに触れたところで止まる（触れる半径を計算して、ぴったりで止める）。くり返すと、大きな円のすき間を小さな円が埋めていく。
// 近くの円は空間ハッシュで探す。置けない回数が続くか、円の数が上限に届いたら終わり
// ↑↓ いちばん大きな半径 / ← → 1 コマに置く数 / N 新しい種 / R 最初から / S 画像を保存
// ============================================

const RMAXS = [16, 45, 120];              // ★ 円のいちばん大きな半径の候補
const ADDS = [1, 4, 12];                  // ★ 1 コマに置こうとする数の候補
const DR10 = 0.6, CAP10 = 3000, GIVEUP = 600;   // ★ 1 コマに大きくなる量、円の上限、続けて置けなかったら終わる回数
let rmI = 1, addI = 1, seed10 = 1, pk10 = null, buf10 = null, box10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); restart10(); }
function makePack(B, sd, rmax) { return { B, r: makeRng(sd), rmax, cx: [], cy: [], rr: [], grow: [], h: makeHash(32), fails: 0, done: false }; }
function limitOf(st, i) {                 // 円 i がほかの円とふちに触れずにいられる、いちばん大きな半径
  let x = st.cx[i], y = st.cy[i], B = st.B, lim = Math.min(x - B.x0, B.x1 - x, y - B.y0, B.y1 - y, st.rmax);
  hashNear(st.h, x, y, st.rr[i] + DR10 + st.rmax + 1, (j) => { if (j !== i) lim = Math.min(lim, Math.hypot(st.cx[j] - x, st.cy[j] - y) - st.rr[j]); });
  return lim;
}
function tryPlace(st) {                   // ランダムな場所が、どの円の外でもあれば、半径 0.5 で置く
  let B = st.B, x = rndRangeOf(st.r, B.x0 + 1, B.x1 - 1), y = rndRangeOf(st.r, B.y0 + 1, B.y1 - 1), ok = true;
  hashNear(st.h, x, y, st.rmax + 2, (j) => { if (ok && Math.hypot(st.cx[j] - x, st.cy[j] - y) < st.rr[j] + 1) ok = false; });
  if (!ok) { st.fails++; return -1; }
  let i = st.cx.length; st.cx.push(x); st.cy.push(y); st.rr.push(0.5); st.grow.push(true); hashAdd(st.h, x, y, i); st.fails = 0;
  if (limitOf(st, i) < 0.5) { st.rr[i] = Math.max(0, limitOf(st, i)); st.grow[i] = false; }
  return i;
}
function packStep(st, adds, onStop) {     // 置いて、大きくして、触れたら止める
  if (st.done) return;
  for (let k = 0; k < adds && st.cx.length < CAP10; k++) tryPlace(st);
  for (let i = 0; i < st.cx.length; i++) {
    if (!st.grow[i]) continue;
    let lim = limitOf(st, i);
    if (st.rr[i] + DR10 >= lim) { st.rr[i] = Math.max(st.rr[i], lim); st.grow[i] = false; if (onStop) onStop(i); }   // 触れた → ちょうど触れる半径で止まる
    else st.rr[i] += DR10;
  }
  if ((st.fails > GIVEUP || st.cx.length >= CAP10) && !st.grow.some((g) => g)) st.done = true;   // ★ 終わり
}
function restart10() {
  box10 = { x0: 40, y0: 100, x1: width - 420, y1: height - 40 };
  pk10 = makePack(box10, seed10, RMAXS[rmI]);
  if (buf10) buf10.remove(); buf10 = createGraphics(width, height); buf10.pixelDensity(1); buf10.noStroke(); buf10.fill(...PANEL); buf10.rect(box10.x0, box10.y0, box10.x1 - box10.x0, box10.y1 - box10.y0);
}
function circCol(r) { let t = Math.sqrt(r / RMAXS[rmI]); return t < 0.5 ? mixCol(OCHRE, CORAL, t * 2) : mixCol(CORAL, LEAF, t * 2 - 1); }
function drawCirc(g, i) { g.noStroke(); g.fill(...circCol(pk10.rr[i])); g.circle(pk10.cx[i], pk10.cy[i], 2 * pk10.rr[i]); }

function draw() {
  paperBoard();
  hudTitle('円を詰める：ランダムな場所に置いた円を、ほかの円に触れるまで大きくする', '↑↓ いちばん大きな半径　← → 1 コマに置く数　N 新しい種　R 最初から　S 画像を保存');
  for (let k = 0; k < 2; k++) packStep(pk10, ADDS[addI], (i) => drawCirc(buf10, i));
  image(buf10, 0, 0);
  for (let i = 0; i < pk10.cx.length; i++) if (pk10.grow[i]) { noFill(); stroke(...INK); strokeWeight(1.5); circle(pk10.cx[i], pk10.cy[i], 2 * pk10.rr[i]); }
  let A = (box10.x1 - box10.x0) * (box10.y1 - box10.y0), cov = 0; for (let r of pk10.rr) cov += Math.PI * r * r;
  let rx = width - 390; panelBox(rx, 100, 360, 190);
  [['円 ' + pk10.cx.length + ' / ' + CAP10 + '　大きくなっている円 ' + pk10.grow.filter((g) => g).length, INK, 15], ['すき間の割合 ' + fmtN(100 * (1 - cov / A), 1) + ' %（円で埋まった ' + fmtN(100 * cov / A, 1) + ' %）', LEAF, 15],
   ['いちばん大きな半径 ' + RMAXS[rmI] + '　1 コマに置く ' + ADDS[addI] + '　種 ' + seed10, CORAL, 14],
   [pk10.done ? '終わり：もう置ける場所がほとんどない' : '続けて置けなかった回数 ' + pk10.fails + ' / ' + GIVEUP, pk10.done ? CORAL : DIMC, 14], ['黒い輪 = 大きくなっている途中の円', DIMC, 13]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 132 + i * 32, c, z));
  // 半径の分布（ヒストグラム、半径 2 ごと）
  let g = { x: rx + 40, y: 340, w: 300, h: height - 460 }, nb = 15, bw = RMAXS[rmI] / nb, hist = new Array(nb).fill(0);
  for (let i = 0; i < pk10.rr.length; i++) if (!pk10.grow[i]) hist[Math.min(nb - 1, Math.floor(pk10.rr[i] / bw))]++;
  let mx = Math.max(1, ...hist);
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); for (let b = 0; b < nb; b++) { fill(...circCol((b + 0.5) * bw)); let hh = (g.h * hist[b]) / mx; rect(g.x + (b * g.w) / nb + 1, g.y + g.h - hh, g.w / nb - 2, hh); }
  note('半径の分布（止まった円）：小さな円ほど多い', g.x, g.y - 10, INK, 13); note('0', g.x, g.y + g.h + 16, DIMC, 12); note('半径 ' + RMAXS[rmI], g.x + g.w - 50, g.y + g.h + 16, DIMC, 12);
  note('いちばん多い本数 ' + mx, g.x, g.y + g.h + 36, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { rmI = Math.min(RMAXS.length - 1, rmI + 1); restart10(); }
  if (key === DOWN_ARROW) { rmI = Math.max(0, rmI - 1); restart10(); }
  if (key === RIGHT_ARROW) addI = Math.min(ADDS.length - 1, addI + 1);
  if (key === LEFT_ARROW) addI = Math.max(0, addI - 1);
  if (key === 'n' || key === 'N') { seed10++; restart10(); }
  if (key === 'r' || key === 'R') restart10();
  if (key === 's' || key === 'S') saveCanvas('circle_packing', 'png');
  return false;
}

// やってみよう
// 1. いちばん大きな半径を 16 と 120 でくらべよう。すき間の割合はどちらが小さい？
// 2. 1 コマに置く数を増やすと、大きな円が育つ前にすき間が埋まり、小さな円ばかりになる
// 3. 円の色を「置いた順番」で決めると、どこから埋まっていったかが見える（circCol）
// 4. ふちを円や文字の形にするには？（limitOf のふちの距離を書きかえる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let B = { x0: 0, y0: 0, x1: 400, y1: 300 }, run = (sd) => { let s = makePack(B, sd, 40); for (let k = 0; k < 3000 && !s.done; k++) packStep(s, 4); return s; };
  let a = run(2), b = run(2), c = run(3), n = a.cx.length, over = 0, minGap = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let g = Math.hypot(a.cx[i] - a.cx[j], a.cy[i] - a.cy[j]) - a.rr[i] - a.rr[j]; minGap = Math.min(minGap, g); if (g < -1e-9) over++; }
  check('円は 50 個以上（' + n + ' 個）', n >= 50);
  check('どの 2 つの円も重ならない（すべての組を総当たり、許す誤差 1e-9）', n >= 50 && over === 0);
  check('どの円も、ふちからはみ出さない', a.cx.every((x, i) => x - a.rr[i] >= -1e-9 && x + a.rr[i] <= 400 + 1e-9 && a.cy[i] - a.rr[i] >= -1e-9 && a.cy[i] + a.rr[i] <= 300 + 1e-9));
  check('触れたところで止まる：いちばん近い 2 つの円のすき間は 0（' + fmtN(minGap, 6) + '）', Math.abs(minGap) < 1e-6);
  let cov = 0; for (let r of a.rr) cov += Math.PI * r * r;
  let rg = makeRng(9), hit = 0, M = 20000;  // モンテカルロ：ランダムな点が円の中に入る割合 ≈ 円の面積の合計 / 全体の面積
  for (let k = 0; k < M; k++) { let x = rndOf(rg) * 400, y = rndOf(rg) * 300; for (let i = 0; i < n; i++) if ((a.cx[i] - x) ** 2 + (a.cy[i] - y) ** 2 < a.rr[i] ** 2) { hit++; break; } }
  check('ランダムな点 2 万個で数えた「円の中」の割合 ≈ 円の面積の和 ÷ 全体（±0.02）', near(hit / M, cov / 120000, 0.02));
  let hh = (s) => { let h = hashStart(); for (let i = 0; i < s.cx.length; i++) for (let v of [s.cx[i], s.cy[i], s.rr[i]]) h = hashInts(h, q6(v)); return h; };
  check('同じ種 → 同じ詰め方（1e-6 に丸めたハッシュ）、ちがう種 → ちがう詰め方', hh(a) === hh(b) && hh(a) !== hh(c));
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
