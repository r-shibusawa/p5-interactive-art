// ============================================
// 13 制約で並べる（Wave Function Collapse のおもちゃ版）─ タイルの「となり合ってよい組み合わせ」の規則だけを決める。
// はじめは、どのマスにも全部のタイルが候補として残っている。候補がいちばん少ないマスを 1 つ選んで、候補から 1 枚に決める（重みつきのくじ）。
// 決まったら、となりのマスから規則に合わない候補を消し、それがさらにとなりへ伝わる（伝播）。候補が 0 のマスが出たら行き詰まり → やり直し
// （辺の色が合うように並べるワン・タイルはシリーズ 32 の 10 へ）
// 1 パイプ / 2 島 / 3 輪だけ（行き詰まりやすい）/ ← → 速さ / スペース 一時停止 / N 新しい種 / R やり直し / S 保存
// ============================================

const GW13 = 30, GH13 = 18;               // ★ マス目の大きさ
const SPD13 = [1, 4, 20];                 // ★ 1 コマに決めるマスの数の候補
const MAXRS = 300;                        // ★ やり直しの上限
const TSETS = [                           // タイル：口 [上, 右, 下, 左]（1 = 管がつながる）と重み
  { name: 'パイプ', pipe: true, t: [[0, 0, 0, 0, 6], [0, 1, 0, 1, 2], [1, 0, 1, 0, 2], [1, 1, 0, 0, 1], [0, 1, 1, 0, 1], [0, 0, 1, 1, 1], [1, 0, 0, 1, 1], [1, 1, 1, 0, 0.4], [0, 1, 1, 1, 0.4], [1, 0, 1, 1, 0.4], [1, 1, 0, 1, 0.4], [1, 1, 1, 1, 0.3]] },
  { name: '島', pipe: false, t: [[0, 0, 0, 0, 4], [1, 1, 1, 1, 1.2], [2, 2, 2, 2, 3], [3, 3, 3, 3, 2]] },   // 海・砂・草・森。となりは同じか 1 つちがいだけ
  { name: '輪だけ', pipe: true, t: [[0, 1, 0, 1, 1], [1, 0, 1, 0, 1], [1, 1, 0, 0, 1], [0, 1, 1, 0, 1], [0, 0, 1, 1, 1], [1, 0, 0, 1, 1]] },
];
const DXS = [0, 1, 0, -1], DYS = [-1, 0, 1, 0];   // 上・右・下・左
let set13 = 0, spdI = 1, seed13 = 1, wf13 = null, paused13 = false;

function setup() {
  createCanvas(windowWidth, windowHeight); pixelDensity(1);
  selfTest();
  restart13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function fits(S, a, b, d) {               // タイル a の d の向きのとなりに、タイル b を置いてよいか（規則そのもの）
  let A = S.t[a], B = S.t[b];
  return S.pipe ? A[d] === B[(d + 2) % 4] : Math.abs(A[0] - B[0]) <= 1;
}
function makeWfc(S, W, H, sd) {
  let n = S.t.length, cm = [];
  for (let a = 0; a < n; a++) { cm.push([0, 0, 0, 0]); for (let d = 0; d < 4; d++) for (let b = 0; b < n; b++) if (fits(S, a, b, d)) cm[a][d] |= 1 << b; }
  let st = { S, W, H, r: makeRng(sd), cm, full: (1 << n) - 1, opt: new Uint16Array(W * H), restarts: 0, state: 'run', picks: 0 };
  wfcInit(st); return st;
}
function bits(m) { let c = 0; while (m) { m &= m - 1; c++; } return c; }
function wfcInit(st) {                    // 全部のマスを「全部が候補」に。パイプはふちの外へ向かう口を閉じる
  let { S, W, H } = st;
  for (let i = 0; i < W * H; i++) {
    let x = i % W, y = (i / W) | 0, m = st.full;
    if (S.pipe) for (let t = 0; t < S.t.length; t++) for (let d = 0; d < 4; d++) { let nx = x + DXS[d], ny = y + DYS[d]; if ((nx < 0 || ny < 0 || nx >= W || ny >= H) && S.t[t][d]) m &= ~(1 << t); }
    st.opt[i] = m;
  }
  st.state = 'run';
  let all = []; for (let i = 0; i < W * H; i++) { if (!st.opt[i]) st.state = 'fail'; all.push(i); }
  if (st.state === 'run') propagate(st, all);
}
function propagate(st, stack) {           // 決まった・減ったマスから、となりへ候補の消去を伝える
  let { W, H } = st;
  while (stack.length) {
    let i = stack.pop(), x = i % W, y = (i / W) | 0;
    for (let d = 0; d < 4; d++) {
      let nx = x + DXS[d], ny = y + DYS[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      let allow = 0, m = st.opt[i]; for (let t = 0; m; t++, m >>= 1) if (m & 1) allow |= st.cm[t][d];
      let j = ny * W + nx, nw = st.opt[j] & allow;
      if (nw !== st.opt[j]) { st.opt[j] = nw; if (!nw) { st.state = 'fail'; return; } stack.push(j); }
    }
  }
}
function observe(st) {                    // 候補のいちばん少ないマス（2 つ以上）を選び、重みつきのくじで 1 枚に決める
  let best = 99, cand = [];
  for (let i = 0; i < st.opt.length; i++) { let c = bits(st.opt[i]); if (c > 1 && c < best) { best = c; cand = [i]; } else if (c === best) cand.push(i); }
  if (!cand.length) { st.state = 'done'; return; }
  let i = cand[rndIntOf(st.r, cand.length)], m = st.opt[i], tot = 0;
  for (let t = 0; t < st.S.t.length; t++) if (m >> t & 1) tot += st.S.t[t][4];
  let u = rndOf(st.r) * tot, pick = -1;
  for (let t = 0; t < st.S.t.length; t++) if (m >> t & 1) { pick = t; u -= st.S.t[t][4]; if (u < 0) break; }
  st.opt[i] = 1 << pick; st.picks++; propagate(st, [i]);
}
function wfcStep(st) {                    // 1 マス決める。行き詰まったら、次の呼び出しでやり直す
  if (st.state === 'fail') { if (st.restarts >= MAXRS) { st.state = 'gaveup'; return; } st.restarts++; wfcInit(st); return; }
  if (st.state === 'run') observe(st);
}
function restart13() { wf13 = makeWfc(TSETS[set13], GW13, GH13, seed13); }
function drawTile(S, t, x, y, cs) {
  let T = S.t[t];
  if (!S.pipe) { let c = [mixCol(SLATE, PANEL, 0.35), mixCol(OCHRE, PANEL, 0.55), mixCol(LEAF, PANEL, 0.45), LEAF][T[0]]; noStroke(); fill(...c); rect(x, y, cs + 0.5, cs + 0.5); return; }
  noStroke(); fill(...PANEL); rect(x, y, cs, cs);
  stroke(...INK); strokeWeight(cs * 0.22); strokeCap(SQUARE); let cx = x + cs / 2, cy = y + cs / 2, k = 0;
  for (let d = 0; d < 4; d++) if (T[d]) { line(cx, cy, cx + DXS[d] * cs / 2, cy + DYS[d] * cs / 2); k++; }
  if (k) { noStroke(); fill(...INK); circle(cx, cy, cs * 0.22); } strokeCap(ROUND);
}

function draw() {
  paperBoard();
  hudTitle('制約で並べる（WFC のおもちゃ版）：候補のいちばん少ないマスから決めて、規則をとなりへ伝える', '1 パイプ　2 島　3 輪だけ（行き詰まりやすい）　← → 速さ　スペース 一時停止　N 新しい種　R やり直し　S 保存');
  if (!paused13) for (let k = 0; k < SPD13[spdI] && wf13.state !== 'done' && wf13.state !== 'gaveup'; k++) wfcStep(wf13);
  let S = wf13.S, cs = Math.min((width - 420) / GW13, (height - 140) / GH13), ox = 40, oy = 100, decided = 0;
  for (let i = 0; i < GW13 * GH13; i++) {
    let x = ox + (i % GW13) * cs, y = oy + ((i / GW13) | 0) * cs, m = wf13.opt[i], c = bits(m);
    if (c === 1) { drawTile(S, 31 - Math.clz32(m), x, y, cs); decided++; }
    else { noStroke(); fill(...(c === 0 ? CORAL : mixCol(BG, LINEC, 1 - c / S.t.length))); rect(x, y, cs, cs); if (cs > 22 && c > 0) { fill(...DIMC); textSize(10); textAlign(CENTER, CENTER); text(c, x + cs / 2, y + cs / 2); } }
  }
  noFill(); stroke(...INK); strokeWeight(2); rect(ox, oy, cs * GW13, cs * GH13);
  let rx = width - 360; panelBox(rx, 100, 330, 340); textAlign(LEFT, BASELINE);
  [['タイル：' + S.name + '（' + S.t.length + ' 種類）', INK, 16], ['決まったマス ' + decided + ' / ' + GW13 * GH13, LEAF, 15],
   ['やり直した回数 ' + wf13.restarts + (wf13.state === 'gaveup' ? '（' + MAXRS + ' 回であきらめた）' : ''), CORAL, 15],
   [{ run: '決めている…', done: '完成：全部のマスが 1 枚に決まった', fail: '行き詰まった → やり直す', gaveup: 'この規則では、うまく並ばない' }[wf13.state], wf13.state === 'done' ? LEAF : CORAL, 14],
   ['数字 = 残っている候補の数（少ないマスから決める）', DIMC, 13], [S.pipe ? '規則：となりと管の口が合う（外へは出ない）' : '規則：海−砂−草−森、となりは 1 つちがいまで', DIMC, 13],
   ['速さ ' + SPD13[spdI] + ' マス / コマ　種 ' + seed13 + (paused13 ? '　一時停止中' : ''), DIMC, 13]]
    .forEach(([s, c, z], i) => note(s, rx + 16, 134 + i * 40, c, z));
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { set13 = +key - 1; restart13(); }
  if (key === RIGHT_ARROW) spdI = Math.min(SPD13.length - 1, spdI + 1);
  if (key === LEFT_ARROW) spdI = Math.max(0, spdI - 1);
  if (key === ' ') paused13 = !paused13;
  if (key === 'n' || key === 'N') { seed13++; restart13(); }
  if (key === 'r' || key === 'R') restart13();
  if (key === 's' || key === 'S') saveCanvas('wfc', 'png');
  return false;
}

// やってみよう
// 1. 2 の「島」で、海の重み（4）を 1 にすると、陸の多い地図になる
// 2. 3 の「輪だけ」は、すべてのマスを輪でうめる必要があるので行き詰まりやすい。何回目で完成する？
// 3. パイプに「行き止まり」のタイル（口が 1 つ）を足すと、やり直しは減る？
// 4. observe で、候補の少ないマスではなく、左上から順に決めると？（行き詰まりがぐっと増える）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let solve = (S, W, H, sd, lim) => { let st = makeWfc(S, W, H, sd); for (let k = 0; k < (lim || 1e6) && st.state !== 'done' && st.state !== 'gaveup'; k++) wfcStep(st); return st; };
  let valid = (st) => {                   // 規則の表（fits）で直接たしかめる：となり合うすべての組、ふち、1 マス 1 枚
    let { S, W, H } = st; if (st.state !== 'done') return false;
    for (let i = 0; i < W * H; i++) {
      if (bits(st.opt[i]) !== 1) return false; let t = 31 - Math.clz32(st.opt[i]), x = i % W, y = (i / W) | 0;
      for (let d = 0; d < 4; d++) { let nx = x + DXS[d], ny = y + DYS[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) { if (S.pipe && S.t[t][d]) return false; continue; } if (!fits(S, t, 31 - Math.clz32(st.opt[ny * W + nx]), d)) return false; }
    }
    return true;
  };
  let a = solve(TSETS[0], 20, 12, 3), b = solve(TSETS[0], 20, 12, 3), c = solve(TSETS[0], 20, 12, 4), i1 = solve(TSETS[1], 20, 12, 3);
  check('パイプ：完成した並びは、となり合うすべての組で口が合い、ふちの外へ出ず、どのマスも候補 1 つ', valid(a));
  check('島：完成した並びは、となり合うすべての組で 1 つちがいまで', valid(i1));
  let hh = (s) => { let h = hashStart(); for (let v of s.opt) h = hashInts(h, v); return h; };
  check('同じ種 → 同じ並び、ちがう種 → ちがう並び', hh(a) === hh(b) && hh(a) !== hh(c));
  let mid = makeWfc(TSETS[0], 12, 8, 7), okArc = true; for (let k = 0; k < 20 && mid.state === 'run'; k++) observe(mid);
  for (let i = 0; i < 96 && mid.state === 'run'; i++) { let x = i % 12, y = (i / 12) | 0; for (let t = 0; t < 12; t++) if (mid.opt[i] >> t & 1) for (let d = 0; d < 4; d++) { let nx = x + DXS[d], ny = y + DYS[d]; if (nx < 0 || ny < 0 || nx >= 12 || ny >= 8) continue; let sup = false; for (let u = 0; u < 12; u++) if (mid.opt[ny * 12 + nx] >> u & 1 && fits(TSETS[0], t, u, d)) sup = true; if (!sup) okArc = false; } }
  check('途中（20 マス決めたあと）でも、残った候補はどれも、となりの候補のどれかと規則で合う（伝播の総当たり確認）', okArc && mid.state === 'run');
  let L = TSETS[2], brute = (W, H) => {   // 総当たり：W × H のマスに「輪だけ」を置く 6^(W·H) 通りのうち、規則を満たす並びの数
    let n = W * H, cnt = 0, cell = new Array(n).fill(0);
    for (let code = 0; code < 6 ** n; code++) {
      let c2 = code; for (let k = 0; k < n; k++) { cell[k] = c2 % 6; c2 = Math.floor(c2 / 6); }
      let ok = true; for (let k = 0; k < n && ok; k++) { let x = k % W, y = (k / W) | 0; for (let d = 0; d < 4; d++) { let nx = x + DXS[d], ny = y + DYS[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) { if (L.t[cell[k]][d]) ok = false; } else if (!fits(L, cell[k], cell[ny * W + nx], d)) ok = false; } }
      if (ok) cnt++;
    }
    return cnt;
  };
  let cnt = brute(3, 2), cnt31 = brute(3, 1);
  let r32 = solve(L, 3, 2, 1), r13 = solve(L, 3, 1, 1, 400);
  check('輪だけ 3 × 2：総当たりで ' + cnt + ' 通り → WFC も規則を満たす並びを見つける（' + r32.restarts + ' 回やり直し）', cnt > 0 && valid(r32));
  check('輪だけ 3 × 1：総当たりでは ' + cnt31 + ' 通り → WFC は毎回行き詰まり、上限であきらめる（完成したとは言わない）', cnt31 === 0 && r13.state === 'gaveup' && r13.restarts === MAXRS);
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? LEAF : CORAL)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
