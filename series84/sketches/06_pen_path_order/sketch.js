// ============================================
// 06 ペンの移動を短く ─ ペンで紙に描く機械（プロッタ）は、線と線のあいだをペンを上げて空中で移動する。この移動は絵に残らないのに時間がかかる。
// たくさんの短い線を描く順番を、① 作った順のまま ② 近いもの順（今の位置からいちばん近い線の端へ。線は逆向きに描いてもよい）
// ③ 2-opt（順番の一部を逆にして短くなるなら入れかえる、をくり返す）で並べかえ、空中の移動の合計をくらべる（巡回セールスマン問題はシリーズ 8 の 15 へ）
// 1 そのまま / 2 近いもの順 / 3 2-opt で改善 / スペース 2-opt を最後まで一気に / P ペンの動きを再生 / ↑↓ 線の数 / N 新しい絵 / S 画面を保存
// ============================================

const COUNTS6 = [120, 240, 400];          // ★ 線の数の候補
const ROWS6 = 4;                          // ★ 1 コマで調べる 2-opt の行の数（大きいほど速く終わる）
const AX6 = 30, AY6 = 110, AW6 = 740, AH6 = 640, HOME6 = [0, 0];
let cntI6 = 1, seed6 = 21, sts6 = [], ordRaw = [], ordNN = [], opt6 = null, show6 = 3, play6 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  remake6();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeStrokes(sd, n) {             // 絵：いくつかの輪にそった放射状の短い線と、波にそった短い線。置く順番はばらばら
  seedRng(sd); let out = [], rings = [];
  for (let k = 0; k < 4; k++) rings.push([rndRange(140, AW6 - 140), rndRange(140, AH6 - 140), rndRange(50, 120)]);
  for (let k = 0; k < n; k++) {
    if (k % 3 === 2) { let x = rndRange(30, AW6 - 30), y = AH6 * 0.5 + 180 * Math.sin(x / 90 + sd) + rndRange(-20, 20), a = rndRange(-0.4, 0.4); out.push([x, y, x + 18 * Math.cos(a), y + 18 * Math.sin(a)]); continue; }
    let r = rings[rndInt(4)], t = rnd() * 2 * Math.PI, rr = r[2] * rndRange(0.9, 1.1), L = rndRange(10, 26);
    out.push([r[0] + rr * Math.cos(t), r[1] + rr * Math.sin(t), r[0] + (rr + L) * Math.cos(t), r[1] + (rr + L) * Math.sin(t)]);
  }
  return out.map((s) => s.map((v, i) => clampv(v, 4, i % 2 ? AH6 - 4 : AW6 - 4)));
}
function remake6() {
  sts6 = makeStrokes(seed6, COUNTS6[cntI6]);
  ordRaw = sts6.map((s, i) => ({ i, rev: false }));
  ordNN = nnOrder(sts6, HOME6);
  opt6 = { ord: ordNN.map((o) => ({ i: o.i, rev: o.rev })), row: 0, improved: false, done: false, hist: [penUpLen(sts6, ordNN, HOME6)] };
  play6 = -1;
}
function stepOpt(rows) {                  // 2-opt を少しだけ進める（1 コマに rows 行）。1 周で 1 回も短くならなければ終わり
  for (let k = 0; k < rows && !opt6.done; k++) {
    if (twoOptRow(sts6, opt6.ord, HOME6, opt6.row)) opt6.improved = true;
    opt6.row++;
    if (opt6.row >= opt6.ord.length - 1) { opt6.hist.push(penUpLen(sts6, opt6.ord, HOME6)); if (!opt6.improved) opt6.done = true; opt6.row = 0; opt6.improved = false; }
  }
}
function curOrd() { return show6 === 1 ? ordRaw : show6 === 2 ? ordNN : opt6.ord; }

function draw() {
  paperBoard();
  hudTitle('ペンの移動を短く：線を描く順番を並べかえて、空中の移動を減らす', '1 そのまま　2 近いもの順　3 2-opt で改善　スペース 2-opt を最後まで一気に　P ペンの動きを再生　↑↓ 線の数　N 新しい絵　S 画面を保存');
  stepOpt(ROWS6);
  let ord = curOrd(), upto = play6 >= 0 ? Math.min(ord.length, Math.floor(play6)) : ord.length;
  if (play6 >= 0) { play6 += ord.length / 240; if (play6 > ord.length + 30) play6 = -1; }
  stroke(...LINEC); noFill(); rect(AX6, AY6, AW6, AH6);
  push(); translate(AX6, AY6);
  let x = HOME6[0], y = HOME6[1];
  for (let k = 0; k < upto; k++) {
    let e = endsOf(sts6[ord[k].i], ord[k].rev);
    stroke(MAG[0], MAG[1], MAG[2], 150); strokeWeight(1); line(x, y, e[0], e[1]);
    stroke(...INK); strokeWeight(2.2); line(e[0], e[1], e[2], e[3]); x = e[2]; y = e[3];
  }
  if (play6 >= 0) { noStroke(); fill(...TEAL); circle(x, y, 12); for (let k = upto; k < ord.length; k++) { let s = sts6[ord[k].i]; stroke(...LINEC); strokeWeight(1.5); line(s[0], s[1], s[2], s[3]); } }
  noStroke(); fill(...TEAL); rect(HOME6[0] - 6, HOME6[1] - 6, 12, 12);
  pop();
  note('赤紫の細い線 = ペンを上げて空中を動くところ　■ = 出発点', AX6, AY6 + AH6 + 26, DIMC, 13);
  // ---- 右：3 つの方法の空中の移動
  let rx = 810, L1 = penUpLen(sts6, ordRaw, HOME6), L2 = penUpLen(sts6, ordNN, HOME6), L3 = penUpLen(sts6, opt6.ord, HOME6), mx = Math.max(L1, 1);
  panelBox(rx, AY6, 430, 260);
  note('空中の移動の合計（線 ' + sts6.length + ' 本）', rx + 16, AY6 + 30, INK, 16);
  [['① そのまま', L1, RUST], ['② 近いもの順', L2, OCHRE], ['③ 2-opt' + (opt6.done ? '（完了）' : '（改善中…）'), L3, TEAL]].forEach((r, k) => {
    let y = AY6 + 62 + k * 62; noStroke(); fill(...(show6 === k + 1 ? INK : DIMC)); textSize(14); textAlign(LEFT, BASELINE); text(r[0], rx + 16, y);
    let bw = (380 * r[1]) / mx, lab6 = Math.round(r[1]) + ' px（' + Math.round((100 * r[1]) / mx) + '%）'; fill(...r[2]); rect(rx + 16, y + 8, bw, 18); textSize(13);
    if (bw > 250) { fill(...PAPER); textAlign(RIGHT, BASELINE); text(lab6, rx + 10 + bw, y + 22); textAlign(LEFT, BASELINE); } else { fill(...INK); text(lab6, rx + 22 + bw, y + 22); }
  });
  let ink = sumOf(sts6.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1])));
  note('描く線そのものの長さ ' + Math.round(ink) + ' px（どの順でも同じ）', rx + 16, AY6 + 248, DIMC, 13);
  let g = { x: rx + 50, y: AY6 + 320, w: 360, h: 190, x0: 0, x1: Math.max(4, opt6.hist.length - 1), y0: 0, y1: opt6.hist[0] * 1.05 };
  plotAxes(g, '2-opt の周回', '空中の移動（③）', [0, g.x1], [0, Math.round(opt6.hist[0])]);
  stroke(...TEAL); strokeWeight(2.5); polyline(opt6.hist.map((v, i) => [gX(g, i), gY(g, v)]));
  noStroke(); fill(...TEAL); for (let i = 0; i < opt6.hist.length; i++) circle(gX(g, i), gY(g, opt6.hist[i]), 6);
  note('2-opt は「短くなるときだけ」入れかえるので、グラフは下がるだけ', rx, AY6 + 560, DIMC, 13);
  note('近いもの順のあと 2-opt で、さらに ' + Math.round(100 - (100 * L3) / Math.max(L2, 1)) + '% 短く', rx, AY6 + 584, INK, 14);
  note('表示中：' + ['', '① そのまま', '② 近いもの順', '③ 2-opt'][show6] + '　種 ' + seed6, rx, AY6 + 612, DIMC, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '3') show6 = +key;
  if (key === ' ') { while (!opt6.done) stepOpt(200); }
  if (key === 'p' || key === 'P') play6 = 0;
  if (key === UP_ARROW) { cntI6 = Math.min(COUNTS6.length - 1, cntI6 + 1); remake6(); }
  if (key === DOWN_ARROW) { cntI6 = Math.max(0, cntI6 - 1); remake6(); }
  if (key === 'n' || key === 'N') { seed6 = (seed6 * 13 + 7) % 9001; remake6(); }
  if (key === 's' || key === 'S') saveCanvas('pen_path', 'png');
  return false;
}

// やってみよう
// 1. 1 → 2 → 3 で、赤紫の線（空中の移動）がどれくらい減るか見よう
// 2. P で再生して、① と ③ のペンの動きをくらべよう。① はあちこち飛びまわる
// 3. 線の数を増やすと、② に対する ③ の改善は大きくなる？
// 4. プロッタで 1 秒に 100 px 動くとしたら、① と ③ で何秒ちがう？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let st = makeStrokes(99, 200), raw = st.map((s, i) => ({ i, rev: false })), nn = nnOrder(st, HOME6);
  let perm = (o) => o.length === st.length && new Set(o.map((q) => q.i)).size === st.length;
  check('近いもの順は、どの線もちょうど 1 回ずつ描く（200 本）', perm(nn));
  let Lr = penUpLen(st, raw, HOME6), Ln = penUpLen(st, nn, HOME6);
  check('近いもの順の空中の移動 ≤ 作った順（テストの絵では半分以下：' + Math.round(Ln) + ' / ' + Math.round(Lr) + '）', Ln <= Lr && Ln < 0.5 * Lr);
  let o = nn.map((q) => ({ i: q.i, rev: q.rev })), prev = Ln, mono = true, rows = 0, again = true;
  while (again && rows < 20000) { again = false; for (let i = 0; i < o.length - 1; i++) { rows++; if (twoOptRow(st, o, HOME6, i)) { again = true; let L = penUpLen(st, o, HOME6); if (L > prev + 1e-9) mono = false; prev = L; } } }
  check('2-opt は空中の移動を増やさない（入れかえのたびに最初から数え直して確かめる）、そして近いもの順より短くなる', mono && prev < Ln - 1);
  check('2-opt のあとも、どの線もちょうど 1 回ずつ', perm(o));
  let key6 = (s) => { let a = s.map((v) => Math.round(v * 1e6)); return a[0] < a[2] || (a[0] === a[2] && a[1] <= a[3]) ? a.join() : [a[2], a[3], a[0], a[1]].join(); };
  check('逆向きに描いても、描く線の集まりは同じ', o.map((q) => key6(endsOf(st[q.i], q.rev))).sort().join('|') === st.map(key6).sort().join('|'));
  let tiny = makeStrokes(7, 6), best = Infinity, idx = [0, 1, 2, 3, 4, 5];
  let permute = (arr, k) => { if (k === arr.length) { for (let m = 0; m < 64; m++) best = Math.min(best, penUpLen(tiny, arr.map((i, j) => ({ i, rev: !!((m >> j) & 1) })), HOME6)); return; } for (let j = k; j < arr.length; j++) { [arr[k], arr[j]] = [arr[j], arr[k]]; permute(arr, k + 1); [arr[k], arr[j]] = [arr[j], arr[k]]; } };
  permute(idx, 0);
  let t2 = nnOrder(tiny, HOME6); for (let r = 0; r < 10; r++) for (let i = 0; i < 5; i++) twoOptRow(tiny, t2, HOME6, i);
  check('6 本なら総当たり（6! × 2⁶ 通り）でいちばん短い順がわかる：近いもの順も 2-opt もそれ以上', penUpLen(tiny, nnOrder(tiny, HOME6), HOME6) >= best - 1e-9 && penUpLen(tiny, t2, HOME6) >= best - 1e-9 && best > 0);
  let row = []; for (let i = 0; i < 10; i++) row.push([i * 10, 0, i * 10 + 5, 0]);
  check('一直線に並んだ 10 本（長さ 5、間 5）を順に描くと、空中の移動 = 9 × 5 = 45', near(penUpLen(row, row.map((s, i) => ({ i, rev: false })), [0, 0]), 45, 1e-12) && near(penUpLen(row, nnOrder(row, [0, 0]), [0, 0]), 45, 1e-12));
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
// ---- ペンの順番：短い線（[x0, y0, x1, y1]）を描く順番 ord = [{i, rev}]。rev なら逆向きに描く。ペンを上げて空中を動く距離を短くしたい
function endsOf(s, rev) { return rev ? [s[2], s[3], s[0], s[1]] : s; }
function penUpLen(sts, ord, home) {     // 最初は home から。線と線のあいだの空中の移動の合計（いつも最初から数え直す）
  let x = home[0], y = home[1], d = 0;
  for (let o of ord) { let e = endsOf(sts[o.i], o.rev); d += Math.hypot(e[0] - x, e[1] - y); x = e[2]; y = e[3]; }
  return d;
}
function nnOrder(sts, home) {           // 近いもの順：今のペンの位置から、まだ描いていない線のいちばん近い端へ（その端から描く）
  let used = new Uint8Array(sts.length), ord = [], x = home[0], y = home[1];
  for (let k = 0; k < sts.length; k++) {
    let best = -1, br = false, bd = Infinity;
    for (let i = 0; i < sts.length; i++) {
      if (used[i]) continue; let s = sts[i], d0 = (s[0] - x) ** 2 + (s[1] - y) ** 2, d1 = (s[2] - x) ** 2 + (s[3] - y) ** 2;
      if (d0 < bd) { bd = d0; best = i; br = false; } if (d1 < bd) { bd = d1; best = i; br = true; }
    }
    used[best] = 1; ord.push({ i: best, rev: br }); let e = endsOf(sts[best], br); x = e[2]; y = e[3];
  }
  return ord;
}
function twoOptRow(sts, ord, home, i) {  // 2-opt の 1 行：区間 [i..j] を逆順にする（中の線も向きが逆になる）と短くなるなら、そうする
  let n = ord.length, improved = false;
  let endAt = (k) => (k < 0 ? [0, 0, home[0], home[1]] : endsOf(sts[ord[k].i], ord[k].rev));
  for (let j = i + 1; j < n; j++) {
    let p = endAt(i - 1), a = endAt(i), b = endAt(j), c = j + 1 < n ? endAt(j + 1) : null;
    let old = Math.hypot(a[0] - p[2], a[1] - p[3]) + (c ? Math.hypot(c[0] - b[2], c[1] - b[3]) : 0);
    let nw = Math.hypot(b[2] - p[2], b[3] - p[3]) + (c ? Math.hypot(c[0] - a[0], c[1] - a[1]) : 0);
    if (nw < old - 1e-9) {
      let seg = ord.slice(i, j + 1).reverse().map((o) => ({ i: o.i, rev: !o.rev }));
      for (let k = 0; k < seg.length; k++) ord[i + k] = seg[k];
      improved = true;
    }
  }
  return improved;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 30); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RUST)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
