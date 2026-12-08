// ============================================
// 01 ペンプロッタで描く ─ 1960 年代のコンピュータアートの多くは、紙の上でペンを動かす機械（ペンプロッタ）で描かれた。
// 絵を「ペンを上げて移動 PU・ペンを下ろす PD・線を引く LN」の命令の列にして、ペン先がゆっくり描くようすを再生する。
// 描いた長さ（インクの線）と、ペンを上げて空中を移動した長さ（赤い点線）を数える。描く順番を変えると、空中の移動が変わる
// ↑↓ 速さ / スペース 一時停止 / O 描く順番（生成した順 ⇔ 近い順）/ N 新しい種 / R 最初から / S 画像を保存
// ============================================

const PAPW = 660, PAPH = 620, PAPX = 40, PAPY = 120;   // 紙の大きさと位置（px）
const NSHAPE = 22;                        // ★ 形の数
const SPEEDS = [2, 5, 12, 30, 80, 300];   // ★ 1 コマに進む長さ（px）の候補
let seed1 = 11, greedy1 = false, spIdx = 2, paused1 = false;
let art1 = [], route1 = [], cmds1 = [], buf1 = null, tbuf1 = null, play1 = null, stats1 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  remake1();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ---- 絵をつくる：うず巻き・入れ子の四角・ジグザグ（種で決まる）
function makeArt(s) {
  seedRng(s);
  let out = [];
  for (let i = 0; i < NSHAPE; i++) {
    let kind = rndInt(3), cx = rndRange(70, PAPW - 70), cy = rndRange(70, PAPH - 70), r = rndRange(18, 60);
    if (kind === 0) {                     // うず巻き
      let turns = 2 + rndInt(3), a0 = rnd() * 2 * Math.PI, p = [];
      for (let k = 0; k <= turns * 36; k++) { let t = k / 36, rr = r * (0.15 + 0.85 * t / turns); p.push([cx + rr * Math.cos(a0 + t * 2 * Math.PI), cy + rr * Math.sin(a0 + t * 2 * Math.PI)]); }
      out.push(p);
    } else if (kind === 1) {              // 入れ子の四角（少し回す）
      let th = rndRange(-0.4, 0.4), n = 2 + rndInt(3);
      for (let j = 1; j <= n; j++) {
        let h = (r * j) / n, p = [];
        for (let c = 0; c <= 4; c++) { let a = th + Math.PI / 4 + (c * Math.PI) / 2; p.push([cx + h * Math.SQRT2 * Math.cos(a), cy + h * Math.SQRT2 * Math.sin(a)]); }
        out.push(p);
      }
    } else {                              // ジグザグ
      let n = 6 + rndInt(8), th = rnd() * Math.PI, p = [];
      for (let k = 0; k <= n; k++) { let u = (k / n - 0.5) * 2 * r, v = (k % 2 ? 1 : -1) * r * 0.25; p.push([cx + u * Math.cos(th) - v * Math.sin(th), cy + u * Math.sin(th) + v * Math.cos(th)]); }
      out.push(p);
    }
  }
  return out;
}
// ---- 描く順番：近い順（いまのペンの位置からいちばん近い端の線を次に。逆向きに描いてもよい）
function nearestOrder(ps) {
  let left = ps.map((p) => p.slice()), out = [], cur = [0, 0];
  while (left.length) {
    let bi = 0, rev = false, bd = Infinity;
    left.forEach((p, i) => {
      let d0 = Math.hypot(p[0][0] - cur[0], p[0][1] - cur[1]), d1 = Math.hypot(p[p.length - 1][0] - cur[0], p[p.length - 1][1] - cur[1]);
      if (d0 < bd) { bd = d0; bi = i; rev = false; } if (d1 < bd) { bd = d1; bi = i; rev = true; }
    });
    let p = left.splice(bi, 1)[0]; if (rev) p.reverse(); out.push(p); cur = p[p.length - 1];
  }
  return out;
}
// ---- 命令の列とペンの道：家（0, 0）から出て、線ごとに PU（空中を移動）→ PD → LN … → PU、最後に家へ帰る
function makeRoute(ps) {
  let segs = [], cmds = [], cur = [0, 0];
  for (let p of ps) {
    cmds.push(['PU', p[0]]); segs.push({ a: cur, b: p[0], down: false });
    cmds.push(['PD', p[0]]);
    for (let i = 1; i < p.length; i++) { cmds.push(['LN', p[i]]); segs.push({ a: p[i - 1], b: p[i], down: true }); }
    cur = p[p.length - 1];
  }
  cmds.push(['PU', [0, 0]]); segs.push({ a: cur, b: [0, 0], down: false });
  return { segs, cmds };
}
function routeStats(segs) { let d = 0, t = 0; for (let s of segs) { let L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); if (s.down) d += L; else t += L; } return { draw: d, travel: t }; }
function newPlay() { return { si: 0, at: 0, pos: [0, 0], drawn: 0, flown: 0, done: false }; }
function advance(pl, segs, budget, gb) {   // ペン先を budget だけ進める（gb があれば、描いた部分をそこに描く）
  while (budget > 1e-12 && !pl.done) {
    let s = segs[pl.si], L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), go = Math.min(budget, L - pl.at);
    let t0 = L > 0 ? pl.at / L : 1, t1 = L > 0 ? (pl.at + go) / L : 1;
    let p0 = [s.a[0] + (s.b[0] - s.a[0]) * t0, s.a[1] + (s.b[1] - s.a[1]) * t0], p1 = [s.a[0] + (s.b[0] - s.a[0]) * t1, s.a[1] + (s.b[1] - s.a[1]) * t1];
    if (s.down) { pl.drawn += go; if (gb) gb.line(p0[0], p0[1], p1[0], p1[1]); } else pl.flown += go;
    pl.at += go; budget -= go; pl.pos = p1;
    if (pl.at >= L - 1e-12) { pl.si++; pl.at = 0; if (pl.si >= segs.length) pl.done = true; }
  }
}
function remake1() {
  art1 = makeArt(seed1);
  let ps = greedy1 ? nearestOrder(art1) : art1;
  let r = makeRoute(ps); route1 = r.segs; cmds1 = r.cmds; stats1 = routeStats(route1);
  if (tbuf1) tbuf1.remove();
  tbuf1 = createGraphics(PAPW, PAPH); tbuf1.pixelDensity(1); tbuf1.clear(); tbuf1.stroke(...RED, 130); tbuf1.strokeWeight(1);
  tbuf1.drawingContext.setLineDash([3, 5]); strokePolys(route1.filter((q) => !q.down).map((q) => [q.a, q.b]), tbuf1);   // 空中の移動（点線）は一度だけ描く
  restart1();
}
function restart1() { play1 = newPlay(); if (buf1) buf1.remove(); buf1 = createGraphics(PAPW, PAPH); buf1.pixelDensity(1); buf1.clear(); buf1.stroke(...INK); buf1.strokeWeight(1.6); }

function draw() {
  paperBoard();
  hudTitle('ペンプロッタで描く：絵を「ペンを上げる・下ろす・動かす」の命令にして再生', '↑↓ 速さ　スペース 一時停止　O 描く順番（生成した順 ⇔ 近い順）　N 新しい種　R 最初から　S 画像を保存');
  if (!paused1) advance(play1, route1, SPEEDS[spIdx], buf1);
  noStroke(); fill(...PANEL); rect(PAPX, PAPY, PAPW, PAPH); stroke(...LINEC); noFill(); rect(PAPX, PAPY, PAPW, PAPH);
  image(tbuf1, PAPX, PAPY); image(buf1, PAPX, PAPY);
  let pp = play1.pos, down = !play1.done && route1[play1.si] && route1[play1.si].down;
  push(); translate(PAPX, PAPY);
  stroke(...DIMC); strokeWeight(1); line(pp[0], 0, pp[0], PAPH); line(0, pp[1], PAPW, pp[1]);   // プロッタの腕（縦と横のレール）
  noStroke(); fill(...(down ? INK : RED)); circle(pp[0], pp[1], down ? 9 : 14); fill(...PANEL); if (!down) circle(pp[0], pp[1], 6);
  fill(...TEAL); rect(-6, -6, 12, 12); pop();
  memo('■ 家（0, 0）　● ペン先（黒 = 下ろして描いている、赤い輪 = 上げて移動中）', PAPX, PAPY + PAPH + 22, DIMC, 13);
  // ---- 右：数と命令の列
  let rx = 740, ry = 120;
  panelBox(rx, ry, 500, 250);
  let tot = stats1.draw + stats1.travel;
  memo('描く順番：' + (greedy1 ? '近い順（いまの位置からいちばん近い線へ）' : '生成した順'), rx + 16, ry + 30, INK, 16);
  memo('描いた長さ　 ' + fmtN(play1.drawn, 0) + ' / ' + fmtN(stats1.draw, 0) + ' px', rx + 16, ry + 64, INK, 16);
  memo('空中の移動　 ' + fmtN(play1.flown, 0) + ' / ' + fmtN(stats1.travel, 0) + ' px', rx + 16, ry + 92, RED, 16);
  memo('合計　 ' + fmtN(tot, 0) + ' px（空中が ' + fmtN((100 * stats1.travel) / tot, 1) + '%）', rx + 16, ry + 120, INK, 16);
  memo('命令の数 ' + cmds1.length + '（線 ' + art1.length + ' 本、点 ' + sumOf(art1.map((p) => p.length)) + ' 個）', rx + 16, ry + 150, INK, 15);
  memo('速さ ' + SPEEDS[spIdx] + ' px / コマ' + (paused1 ? '　（一時停止中）' : '') + (play1.done ? '　描き終わり（R でもう一度）' : ''), rx + 16, ry + 178, TEAL, 15);
  memo('種 ' + seed1 + '　絵の指紋 ' + hex8(hashPolys(art1)), rx + 16, ry + 206, DIMC, 13);
  memo('O で順番を変えても、インクの長さは同じ。変わるのは空中の移動だけ', rx + 16, ry + 230, DIMC, 13);
  // 命令の列（いまの命令のまわり）
  let ci = cmdIndex(play1), y0 = ry + 290;
  memo('命令の列（いまの命令が赤）', rx, y0 - 10, INK, 15);
  for (let k = -6; k <= 9; k++) {
    let i = ci + k; if (i < 0 || i >= cmds1.length) continue;
    let c = cmds1[i]; noStroke(); fill(...(k === 0 ? RED : c[0] === 'LN' ? INK : TEAL)); textSize(14); textFont('monospace');
    text(String(i).padStart(4, ' ') + '  ' + c[0] + '  ' + fmtN(c[1][0], 1).padStart(6, ' ') + ' ' + fmtN(c[1][1], 1).padStart(6, ' '), rx + 10, y0 + 18 + (k + 6) * 20);
  }
  textFont('sans-serif');
  drawSelfTest();
}
function cmdIndex(pl) {                   // 再生の位置 → 命令の番号（道の区間 si から数える）
  let k = 0, ci = 0;
  for (let i = 0; i < cmds1.length; i++) { if (cmds1[i][0] === 'PD') continue; if (k === pl.si) { ci = i; break; } k++; ci = i; }
  return pl.done ? cmds1.length - 1 : ci;
}
function keyPressed() {
  if (key === UP_ARROW) spIdx = Math.min(SPEEDS.length - 1, spIdx + 1);
  if (key === DOWN_ARROW) spIdx = Math.max(0, spIdx - 1);
  if (key === ' ') paused1 = !paused1;
  if (key === 'o' || key === 'O') { greedy1 = !greedy1; remake1(); }
  if (key === 'n' || key === 'N') { seed1++; remake1(); }
  if (key === 'r' || key === 'R') restart1();
  if (key === 's' || key === 'S') saveCanvas('plotter_' + seed1, 'png');
  return false;
}

// やってみよう
// 1. O で順番を切りかえて、空中の移動（赤い点線）の長さをくらべよう。描く線の長さは変わる？
// 2. NSHAPE を 60 にすると、空中の移動の割合はどうなる？
// 3. 本物のプロッタはペンを上げているときは速く動ける。advance の中で空中だけ 3 倍速くしてみよう
// 4. makeArt に自分の形（星、波など）を足そう。どれも「点の列」にすればプロッタで描ける

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let a = makeArt(5), b = makeArt(5), c = makeArt(6);
  check('同じ種で 2 回つくると、絵の指紋（1e-6 に丸めた整数のハッシュ）が同じ', hashPolys(a) === hashPolys(b) && a.length >= NSHAPE);
  check('種を変えると指紋が変わる', hashPolys(a) !== hashPolys(c));
  let ok = true, cnt = 0;
  for (let ps of [a, nearestOrder(a)]) {
    let r = makeRoute(ps), st = routeStats(r.segs), pts = [[0, 0]];   // 別の計算：ペン先が通る点を 1 本の長い折れ線にして長さを測る
    for (let p of ps) for (let q of p) pts.push(q);
    pts.push([0, 0]);
    let whole = polyLen(pts);
    if (!(whole > 1000) || Math.abs(st.draw + st.travel - whole) > 1e-9 * whole) ok = false;
    if (Math.abs(st.draw - polysLen(ps)) > 1e-9 * st.draw) ok = false;
    cnt++;
  }
  check('描いた長さ + 空中の移動 = ペン先が通る点を全部つないだ 1 本の長さ（2 通りの順番で、1e-9）', ok && cnt === 2);
  let g = nearestOrder(a), sx = (ps) => sumOf(ps.map((p) => sumOf(p.map((q) => q[0] + 3 * q[1]))));
  check('近い順に並べかえても、線の本数・点の数・インクの長さは同じ（逆向きに描くだけ）', g.length === a.length && sumOf(g.map((p) => p.length)) === sumOf(a.map((p) => p.length)) && near(polysLen(g), polysLen(a), 1e-9 * polysLen(a)) && near(sx(g), sx(a), 1e-6));
  let r = makeRoute(a), st = routeStats(r.segs), pl = newPlay(), frames = 0;
  while (!pl.done && frames < 100000) { advance(pl, r.segs, 7.3); frames++; }
  check('7.3 px ずつコマ送りで再生し終わると、描いた長さと空中の移動が数えた値に一致し、ペンは家に戻る', pl.done && near(pl.drawn, st.draw, 1e-6) && near(pl.flown, st.travel, 1e-6) && Math.hypot(pl.pos[0], pl.pos[1]) < 1e-9);
  check('命令の数 = 線ごとに（PU 1 + PD 1 + LN が点の数 − 1）+ 最後に家へ帰る PU 1', r.cmds.length === sumOf(a.map((p) => p.length + 1)) + 1);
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
// ---- 絵の「指紋」：折れ線の座標を 1e-6 に丸めた整数から作る 32 ビットのハッシュ（同じ種 → 同じ指紋）
function hashMix(h, v) { return Math.imul(h ^ (v | 0), 16777619) >>> 0; }
function hashPolys(ps) {
  let h = 2166136261;
  for (let p of ps) {
    h = hashMix(h, p.length);
    for (let q of p) for (let c = 0; c < 2; c++) { let v = Math.round(q[c] * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); }
  }
  return h >>> 0;
}
function hashNums(a) { let h = 2166136261; for (let x of a) { let v = Math.round(x * 1e6); h = hashMix(h, v % 4294967296); h = hashMix(h, Math.floor(v / 4294967296)); } return h >>> 0; }
function hex8(h) { return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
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
