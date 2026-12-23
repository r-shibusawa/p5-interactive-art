// ============================================
// 09 回りつづける波 ─ 平らな波の下半分を消すと、切れた端が不応期の終わったところへ回りこみ、渦（リエントリー）になる。
// 渦は外からの刺激がなくても、自分で自分を追いかけて回りつづける（頻拍や細動のしくみを単純にした模型）。
// シート全体を一度に興奮させると（強い電気ショックの模型）、全部が同時に不応期に入り、興奮の行き先がなくなって止まる。
// 08 と同じフィッツヒュー–南雲型の 2 変数モデル：前進オイラー法、dt = 0.2、マスの幅 1、5 点のラプラシアン（模型の単位）
// P 左から平らな波　C 下半分を消す（波を切る）　D 全体を一度に興奮させる（除細動の考え方の模型）　R はじめから（自動）　クリック 刺激　スペース 止める　S 画像を保存
// ============================================

const NX9 = 176, NY9 = 120, PX9 = 5;     // ★ マスの数（横・縦）と、1 マスを何ピクセルで描くか
const OX9 = 30, OY9 = 112;               // シートの左上
const SPF9 = 8;                          // ★ 1 フレームに進めるステップ数
const PRX9 = 44, PRY9 = 30;              // 回った回数を数えるマス（◎）
let med9 = null, img9 = null, paused9 = false, auto9 = true, didCut9 = false, quiet9 = 0, shockAt9 = -1;
let turns9 = 0, prev9 = false, lastUp9 = -1, period9 = NaN, frac9 = [], ref9 = null, msg9 = '';

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  ref9 = excMeasure();
  img9 = createImage(NX9, NY9);
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart9() { med9 = excNew(NX9, NY9); excPlaneStart(med9); auto9 = true; didCut9 = false; resetCount9(); msg9 = '左から平らな波が進んでいます'; }
function resetCount9() { turns9 = 0; prev9 = false; lastUp9 = -1; period9 = NaN; }
function cutLower(m) { for (let j = m.ny >> 1; j < m.ny; j++) for (let i = 0; i < m.nx; i++) { m.u[j * m.nx + i] = 0; m.v[j * m.nx + i] = 0; } }   // 下半分を静止にもどす
function shockAll(m) { for (let k = 0; k < m.u.length; k++) if (!m.blk[k]) m.u[k] = 1; }                                                // 全部のマスを一度に興奮させる

function draw() {
  monitorBg();
  hudTitle('回りつづける波：切れた波は渦になる（リエントリーの模型）', 'P 左から平らな波　C 下半分を消す（波を切る）　D 全体を一度に興奮させる（除細動の考え方の模型）　R はじめから　クリック 刺激　スペース 止める／動かす　S 画像を保存');
  if (!paused9) {
    for (let s = 0; s < SPF9; s++) {
      excStep(med9);
      if (auto9 && !didCut9 && med9.u[(NY9 >> 1) * NX9 + (NX9 >> 1)] > 0.5) { cutLower(med9); didCut9 = true; resetCount9(); msg9 = '波の下半分を消しました → 切れた端が回りこむ'; }
      let up = med9.u[PRY9 * NX9 + PRX9] > 0.5;      // ◎ のマスが興奮に変わった回数 = 渦が回った回数
      if (up && !prev9 && didCut9 && med9.n !== shockAt9) { turns9++; if (lastUp9 >= 0) period9 = (med9.n - lastUp9) * EXC.dt; lastUp9 = med9.n; }
      prev9 = up;
    }
    let cnt = excCount(med9);
    frac9.push(100 * cnt / (NX9 * NY9)); if (frac9.length > 600) frac9.shift();
    quiet9 = excQuiet(med9) ? quiet9 + 1 : 0;
    if (quiet9 === 1) msg9 = shockAt9 >= 0 ? 'ショックのあと、興奮がすべて消えました' : '波がふちに着いて消えました';
    if (auto9 && quiet9 > 360) restart9();           // 自動のときは、静かになって 6 秒ほどでやり直す
  }
  excPaint(med9, img9);
  image(img9, OX9, OY9, NX9 * PX9, NY9 * PX9);
  stroke(...LINEC); strokeWeight(1); noFill(); rect(OX9, OY9, NX9 * PX9, NY9 * PX9);
  stroke(...INK); strokeWeight(1.5); circle(OX9 + (PRX9 + 0.5) * PX9, OY9 + (PRY9 + 0.5) * PX9, 12); circle(OX9 + (PRX9 + 0.5) * PX9, OY9 + (PRY9 + 0.5) * PX9, 4);
  note('赤 = 興奮、青むらさき = 不応期、暗い紺 = 静止。渦の中心のまわりでは、不応期が終わったところへ波の端が次々に入りこむ', OX9, OY9 + NY9 * PX9 + 22, DIMC, 13);
  drawPanel9();
  toyNote(); drawSelfTest();
}

function drawPanel9() {
  let x = 940, cnt = excCount(med9);
  note('いまの様子', x, 128, INK, 14);
  textWrap(CHAR); noStroke(); fill(...AMBC); textSize(14); textLeading(20); textAlign(LEFT, TOP); text(msg9, x, 138, 300); textAlign(LEFT, BASELINE);
  note('時間 t = ' + fmtN(med9.n * EXC.dt, 0) + '（' + med9.n + ' ステップ）', x, 208, INK, 14);
  note('興奮しているマス ' + cnt + ' 個', x, 230, INK, 14);
  note('◎ を波が通った回数 ' + turns9 + ' 回', x, 262, CYANC, 15);
  note('1 周の時間 ' + (isFinite(period9) ? fmtN(period9, 0) + '（模型の単位）' : '—'), x, 284, CYANC, 14);
  let tu = 250 / ref9.apd;
  if (isFinite(period9)) note('目安：興奮 1 回を 250 ms とみなすと 約 ' + fmtN(period9 * tu / 1000, 1) + ' s', x, 306, DIMC, 13);
  let g = { x: x + 34, y: 356, w: 266, h: 150, x0: 0, x1: 600, y0: 0, y1: 100 };
  plotAxes(g, '時間 →（右が今）', '興奮しているマスの割合 [%]', [], [0, 50, 100]);
  drawCurve(g, frac9, REDC, 2);
  let y = 566;
  note('渦は、刺激を足さなくても回りつづける。', x, y, DIMC, 13);
  note('D：全部を一度に興奮させると、全部が', x, y + 22, DIMC, 13);
  note('同時に不応期に入り、波の行き先がなくなる', x, y + 40, DIMC, 13);
  note('（グラフが 100% にはね上がってから 0 へ）', x, y + 58, DIMC, 13);
  note(auto9 ? '自動：静かになると、はじめからやり直す' : '手動：P で波 → C で切る → D で止める', x, y + 92, auto9 ? DIMC : AMBC, 13);
  note('実際の治療のしくみや効果を表すものではない', x, y + 114, DIMC, 12);
}

function mousePressed() {
  let ci = Math.floor((mouseX - OX9) / PX9), cj = Math.floor((mouseY - OY9) / PX9);
  if (ci >= 0 && ci < NX9 && cj >= 0 && cj < NY9) { excStim(med9, ci, cj, 3); auto9 = false; }
}
function keyPressed() {
  if (key === 'p' || key === 'P') { excPlaneStart(med9); auto9 = false; shockAt9 = -1; msg9 = '左から平らな波。まん中に来たら C で切ろう'; }
  if (key === 'c' || key === 'C') { cutLower(med9); didCut9 = true; auto9 = false; shockAt9 = -1; resetCount9(); msg9 = '波の下半分を消しました'; }
  if (key === 'd' || key === 'D') { shockAll(med9); shockAt9 = med9.n; msg9 = '全体を一度に興奮させました（模型）'; }
  if (key === 'r' || key === 'R') { shockAt9 = -1; restart9(); }
  if (key === ' ') paused9 = !paused9;
  if (key === 's' || key === 'S') saveCanvas('reentry_spiral', 'png');
  return false;
}

// やってみよう
// 1. R ではじめから見よう。波を切った端は、どちら向きに曲がっていく？ なぜ切らない波は渦にならない？
// 2. 渦が回っているとき D を押そう。グラフはどう動く？ そのあと P を押すと、波はふつうに進む？
// 3. D のかわりに、渦の近くを 1 か所だけクリックして止められる？ 何回かタイミングを変えて試そう
// 4. P → C のタイミングを変えよう（波が左のふちを出てすぐ／右のふちの近く）。渦ができないのはどんなとき？
// 5. ★ EXC（道具の中）の eps を 0.02 にすると、渦の 1 周の時間と大きさはどう変わる？

// ---- 自己テスト（64 × 64 の小さなシートで）
function selfTest() {
  selfTestResults = [];
  const N = 64, pk = 16 * N + 16;
  let runTo = (m, st, steps) => { for (let s = 0; s < steps; s++) { excStep(m); if (st.wantCut && !st.cut && m.u[32 * N + 32] > 0.5) { cutLower(m); st.cut = true; } let up = m.u[pk] > 0.5; if (up && !st.prev && st.cut) st.ups.push(m.n); st.prev = up; } };
  // 切った波 → 渦：◎ が外からの刺激なしで 3 回以上、興奮しなおす
  let m = excNew(N, N), st = { wantCut: true, cut: false, prev: false, ups: [] }; excPlaneStart(m); runTo(m, st, 3600);
  let alive = excCount(m);
  check('切った波は渦になって回りつづける（3600 ステップで ◎ が ' + st.ups.length + ' 回興奮、最後も興奮 ' + alive + ' マス）', st.cut && st.ups.length >= 3 && alive > 20);
  let p1 = st.ups[1] - st.ups[0], p2 = st.ups[2] - st.ups[1];
  check('1 周の時間はほぼ一定（' + fmtN(p1 * EXC.dt, 0) + ' と ' + fmtN(p2 * EXC.dt, 0) + '、差 10% 以内）', st.ups.length >= 3 && p1 > 100 && Math.abs(p1 - p2) < 0.1 * p1);
  let hashA = valHash(m.u);
  // 全体を一度に興奮 → 止まる。そのまま静かなまま
  shockAll(m); let all = excCount(m) === N * N, dead = -1;
  for (let s = 0; s < 800; s++) { excStep(m); if (dead < 0 && excCount(m) === 0) dead = s + 1; }
  let still = true; for (let s = 0; s < 1200; s++) { excStep(m); if (s % 100 === 0 && excCount(m) > 0) still = false; }
  check('全体を一度に興奮させると（' + N * N + ' マス全部）、' + dead + ' ステップで興奮が 0 になり、そのあと 1200 ステップも静か', all && dead > 0 && still && excCount(m) === 0);
  // 切らない波は、ふちに着いて消える（渦にならない）
  let m2 = excNew(N, N), st2 = { wantCut: false, cut: false, prev: false, ups: [] }; excPlaneStart(m2); let mid = 0;
  for (let s = 0; s < 2000; s++) { excStep(m2); if (s === 400) mid = excCount(m2); }
  check('切らない平らな波は右のふちで消える（途中は興奮 ' + mid + ' マス、2000 ステップ後は 0）', mid > 100 && excCount(m2) === 0);
  // ショックのあとは、ふつうに波が通れる（シートがこわれたわけではない）
  for (let s = 0; s < 1500; s++) excStep(m);
  excPlaneStart(m); let passed = false; for (let s = 0; s < 1200; s++) { excStep(m); if (m.u[32 * N + 56] > 0.5) passed = true; }
  check('止まったあと、じゅうぶん待てば平らな波はまた右まで伝わる', passed);
  // 同じ手順なら同じ結果
  let m3 = excNew(N, N), st3 = { wantCut: true, cut: false, prev: false, ups: [] }; excPlaneStart(m3); runTo(m3, st3, 3600);
  check('同じ手順なら同じ結果（1e-6 に丸めたハッシュが一致）。切らない場合とはちがう', valHash(m3.u) === hashA && st3.ups.join() === st.ups.join() && valHash(m2.u) !== hashA);
  reportSelfTest();
}

// ==================================================
// ここから下は「心臓と循環の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（心電図モニタの画面：濃い紺の地、赤 = 心臓・拍、水色 = 測った値、緑 = 波形）
const BGC = [9, 14, 26];                 // 背景（濃い紺）
const INK = [232, 236, 242];             // 文字（オフホワイト）
const REDC = [255, 98, 98], CYANC = [120, 220, 240], GRNC = [112, 232, 152], AMBC = [255, 198, 92], VIOC = [186, 160, 255];
const OKC = [112, 232, 152], BADC = [255, 98, 98];
const DIMC = [132, 148, 170], PANEL = [15, 23, 40], LINEC = [44, 60, 88], FAINT = [26, 38, 60];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function monitorBg() { background(...BGC); }
function toyNote(extra) { note('学習用の模型です。診断や健康の判断には使えません' + (extra ? '　' + extra : ''), 30, height - 14, DIMC, 12); }   // 左下の 1 行
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), 0, 1) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), 0, 1) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {  // 枠、目盛り（xt, yt の値）、軸の名前（単位つき）
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  stroke(...FAINT);
  for (let v of xt || []) line(gX(g, v), g.y + 1, gX(g, v), g.y + g.h - 1);
  for (let v of yt || []) line(g.x + 1, gY(g, v), g.x + g.w - 1, gY(g, v));
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt || []) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt || []) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(RIGHT, BASELINE); fill(...DIMC); textSize(12);
  if (xl) text(xl, g.x + g.w, g.y + g.h + 32);
  textAlign(LEFT, BASELINE); if (yl) text(yl, g.x, g.y - 7);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。枠の外の x は描かない
  let pts = [];
  for (let i = 0; i < arr.length; i++) {
    let xv = xs ? xs[i] : i; if (!isFinite(arr[i]) || xv < g.x0 || xv > g.x1) continue;
    pts.push([gX(g, xv), gY(g, arr[i])]);
  }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawFn(g, fn, col, sw, n) {    // 関数 fn(x) を n 点で描く
  let pts = []; n = n || Math.round(g.w);
  for (let i = 0; i <= n; i++) { let xv = g.x0 + (g.x1 - g.x0) * i / n, yv = fn(xv); if (isFinite(yv)) pts.push([gX(g, xv), gY(g, yv)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function drawStrip(g, arr, fs, tNow, col, sw) {   // 流れる波形：記録 arr（fs Hz、くり返し）の、時刻 tNow までの (g.x1 − g.x0) 秒を描く
  let span = g.x1 - g.x0, n = arr.length, pts = [], stepN = Math.max(1, Math.floor(span * fs / (g.w * 1.5)));
  let i1 = Math.floor(tNow * fs), i0 = i1 - Math.floor(span * fs);
  for (let i = i0; i <= i1; i += stepN) { let v = arr[((i % n) + n) % n]; pts.push([g.x + (i - i0) / (span * fs) * g.w, gY(g, v)]); }
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function valHash(a) {                  // 数の列を 1e-6 に丸めて作る整数のハッシュ（同じ種 → 同じ値、を確かめる）
  let h = 0x811c9dc5;
  for (let v of a) { let q = Math.round(v * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 興奮する膜の格子（フィッツヒュー–南雲型の 2 変数モデル）
// du/dt = D·∇²u + u(1 − u)(u − a) − v　　dv/dt = ε·(b·u − v)
// u = 興奮の強さ（0 = 静止、1 = 興奮）、v = 回復の変数（v が大きいあいだは次の興奮が起きない = 不応期）
// 前進オイラー法、きざみ dt = 0.2（固定）、マスの幅 dx = 1、5 点のラプラシアン。ふちと障害物は「電気が流れ出ない」境界
// 安定の条件 D·dt/dx² ≤ 0.25 に対して 0.1 で使う。時間も長さもこの模型の単位（本物の ms や mm ではない）
const EXC = { a: 0.1, b: 0.5, eps: 0.01, D: 0.5, dt: 0.2 };   // ★ a = 興奮のしきい値、eps = 回復の遅さ、D = となりへの伝わりやすさ
function excNew(nx, ny) { return { nx, ny, n: 0, u: new Float64Array(nx * ny), v: new Float64Array(nx * ny), u2: new Float64Array(nx * ny), blk: new Uint8Array(nx * ny) }; }
function excStep(m) {                  // 全部のマスを dt だけ進める
  let nx = m.nx, ny = m.ny, u = m.u, v = m.v, u2 = m.u2, blk = m.blk, a = EXC.a, b = EXC.b, eps = EXC.eps, dd = EXC.D, dt = EXC.dt;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let k = j * nx + i; if (blk[k]) { u2[k] = 0; continue; }
    let c = u[k];                        // となりが壁・障害物なら、自分と同じ値とみなす（流れなし）
    let lf = i > 0 && !blk[k - 1] ? u[k - 1] : c, rt = i < nx - 1 && !blk[k + 1] ? u[k + 1] : c;
    let up = j > 0 && !blk[k - nx] ? u[k - nx] : c, dn = j < ny - 1 && !blk[k + nx] ? u[k + nx] : c;
    u2[k] = c + dt * (dd * (lf + rt + up + dn - 4 * c) + c * (1 - c) * (c - a) - v[k]);
    v[k] += dt * eps * (b * c - v[k]);
  }
  m.u = u2; m.u2 = u; m.n++;
}
function excStim(m, ci, cj, rad) {     // (ci, cj) を中心に半径 rad マスを興奮させる（刺激）
  for (let j = Math.max(0, cj - rad); j <= Math.min(m.ny - 1, cj + rad); j++) for (let i = Math.max(0, ci - rad); i <= Math.min(m.nx - 1, ci + rad); i++)
    if ((i - ci) * (i - ci) + (j - cj) * (j - cj) <= rad * rad && !m.blk[j * m.nx + i]) m.u[j * m.nx + i] = 1;
}
function excPlaneStart(m) { for (let j = 0; j < m.ny; j++) for (let i = 0; i < 3; i++) if (!m.blk[j * m.nx + i]) m.u[j * m.nx + i] = 1; }   // 左のふち 3 列を刺激 → 平らな波
function excCount(m) { let c = 0; for (let k = 0; k < m.u.length; k++) if (m.u[k] > 0.5) c++; return c; }   // 興奮しているマスの数（u > 0.5）
function excQuiet(m) { for (let k = 0; k < m.u.length; k++) if (m.u[k] > 0.05) return false; return true; }     // どこも興奮していない
function excMeasure() {                // 細長い帯で平らな波を走らせて測る：速さ（2 区間）と、興奮がつづく時間
  let nx = 160, m = excNew(nx, 4), ta = [-1, -1, -1], pr = [40, 80, 120], on = -1, apd = -1;
  excPlaneStart(m);
  for (let s = 0; s < 6000 && ta[2] < 0; s++) {
    excStep(m);
    for (let q = 0; q < 3; q++) if (ta[q] < 0 && m.u[pr[q]] > 0.5) ta[q] = m.n;
    if (on < 0 && m.u[80] > 0.5) on = m.n;
    if (on >= 0 && apd < 0 && m.u[80] < 0.5) apd = (m.n - on) * EXC.dt;
  }
  if (ta[2] < 0 || apd < 0) return { ok: false, c1: 0, c2: 0, apd: 0, med: m };
  return { ok: true, c1: 40 / ((ta[1] - ta[0]) * EXC.dt), c2: 40 / ((ta[2] - ta[1]) * EXC.dt), apd, med: m };   // med = 波の先頭が 120 列目に来た瞬間の状態
}
function excPaint(m, img) {            // 状態を画像に：興奮 = 赤、不応期（v が大きい）= 青むらさき、静止 = 暗い紺、障害物 = 灰色
  img.loadPixels(); let px = img.pixels;
  for (let k = 0; k < m.u.length; k++) {
    let o = k * 4;
    if (m.blk[k]) { px[o] = 78; px[o + 1] = 88; px[o + 2] = 104; px[o + 3] = 255; continue; }
    let uc = clampv(m.u[k], 0, 1), vn = clampv(m.v[k] / 0.14, 0, 1) * (1 - uc);
    px[o] = 12 + 243 * uc + 62 * vn; px[o + 1] = 18 + 80 * uc + 44 * vn; px[o + 2] = 32 + 66 * uc + 150 * vn; px[o + 3] = 255;
  }
  img.updatePixels();
}
