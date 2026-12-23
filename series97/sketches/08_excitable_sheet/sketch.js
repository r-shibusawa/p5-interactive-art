// ============================================
// 08 興奮が広がる ─ 心筋のシートをマス目にして、興奮がとなりへ次々に伝わる「波」を見る。
// 1 マスの状態は 2 つの数：u = 興奮の強さ、v = 回復の変数（フィッツヒュー–南雲型の 2 変数モデル。式は道具の「興奮する膜の格子」）。
// 興奮したマスはしばらく v が大きく、次の刺激に応えない（不応期）。だから波は後ろへもどらず、ぶつかった 2 つの波は消える。
// 計算：前進オイラー法、dt = 0.2、マスの幅 1、5 点のラプラシアン（どれも模型の単位）。反応と拡散の模様はシリーズ 3 でも扱った
// クリック 刺激　O 障害物を描く／やめる（ドラッグ）　P 左から平らな波　C 波を消す　X 障害物を消す　1 すきまのある壁　スペース 止める　S 画像を保存
// ============================================

const NX8 = 176, NY8 = 120, PX8 = 5;     // ★ マスの数（横・縦）と、1 マスを何ピクセルで描くか
const OX8 = 30, OY8 = 112;               // シートの左上
const SPF8 = 6;                          // ★ 1 フレームに進めるステップ数
const PA8 = 10, PB8 = 50;                // 速さを測る 2 つの列
const TRX8 = 130, TRY8 = 60;             // u と v を記録するマス（◎）
let med8 = null, img8 = null, paused8 = false, drawMode8 = false, auto8 = true, quiet8 = 0;
let ta8 = -1, tb8 = -1, speed8 = NaN, ref8 = null, trU8 = [], trV8 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  ref8 = excMeasure();                   // 目安の表示に使う（帯で測った速さと、興奮のつづく時間）
  med8 = excNew(NX8, NY8); img8 = createImage(NX8, NY8);
  slitWall8(); launch8();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function slitWall8() {                   // 70 列目に、まん中にすきまのある壁
  med8.blk.fill(0);
  for (let j = 0; j < NY8; j++) if (Math.abs(j - NY8 / 2) > 7) for (let i = 70; i < 73; i++) { med8.blk[j * NX8 + i] = 1; med8.u[j * NX8 + i] = 0; med8.v[j * NX8 + i] = 0; }
}
function launch8() { excPlaneStart(med8); ta8 = -1; tb8 = -1; }
function colMax8(i) { let mx = 0; for (let j = 0; j < NY8; j++) mx = Math.max(mx, med8.u[j * NX8 + i]); return mx; }

function draw() {
  monitorBg();
  hudTitle('興奮が広がる：波は後ろへもどらない', 'クリック 刺激　O 障害物を描く／やめる（ドラッグ）　P 左から平らな波　C 波を消す　X 障害物を消す　1 すきまのある壁　スペース 止める／動かす　S 画像を保存');
  if (!paused8) for (let s = 0; s < SPF8; s++) {
    excStep(med8);
    if (ta8 < 0 && colMax8(PA8) > 0.5) ta8 = med8.n;
    if (ta8 >= 0 && tb8 < 0 && colMax8(PB8) > 0.5) { tb8 = med8.n; speed8 = (PB8 - PA8) / ((tb8 - ta8) * EXC.dt); }
    if (s % 3 === 0) { trU8.push(med8.u[TRY8 * NX8 + TRX8]); trV8.push(med8.v[TRY8 * NX8 + TRX8]); if (trU8.length > 500) { trU8.shift(); trV8.shift(); } }
  }
  if (mouseIsPressed && drawMode8) paint8();
  // 何も起きていない時間がつづいたら、自動で次の波（何か操作したら自動はやめる）
  if (auto8 && !paused8) { quiet8 = excCount(med8) === 0 ? quiet8 + 1 : 0; if (quiet8 > 150) { launch8(); quiet8 = 0; } }
  excPaint(med8, img8);
  image(img8, OX8, OY8, NX8 * PX8, NY8 * PX8);
  stroke(...LINEC); strokeWeight(1); noFill(); rect(OX8, OY8, NX8 * PX8, NY8 * PX8);
  // 速さを測る列と、記録するマス
  for (let [c, nm] of [[PA8, 'A'], [PB8, 'B']]) { stroke(...AMBC); strokeWeight(2); line(OX8 + (c + 0.5) * PX8, OY8 - 8, OX8 + (c + 0.5) * PX8, OY8 - 1); noteC(nm, OX8 + (c + 0.5) * PX8, OY8 - 11, AMBC, 12); }
  stroke(...INK); strokeWeight(1.5); noFill(); circle(OX8 + (TRX8 + 0.5) * PX8, OY8 + (TRY8 + 0.5) * PX8, 12); circle(OX8 + (TRX8 + 0.5) * PX8, OY8 + (TRY8 + 0.5) * PX8, 4);
  note(drawMode8 ? '障害物を描くモード：ドラッグで電気の流れないところを作る（O でやめる）' : 'クリックしたところを刺激する。興奮したばかりの青むらさきのところは、刺激しても波が出ない', OX8, OY8 + NY8 * PX8 + 22, drawMode8 ? AMBC : DIMC, 13);
  drawPanel8();
  toyNote(); drawSelfTest();
}

function drawPanel8() {
  let x = 940, cnt = excCount(med8);
  note('色の意味', x, 128, INK, 14);
  let items = [[[255, 98, 98], '興奮している（u が大きい）'], [[74, 62, 182], '不応期（v が大きい）'], [[12, 18, 32], '静止（刺激を待っている）'], [[78, 88, 104], '障害物（流れない）']];
  for (let k = 0; k < items.length; k++) { stroke(...LINEC); strokeWeight(1); fill(...items[k][0]); rect(x, 140 + k * 22, 16, 14); note(items[k][1], x + 26, 152 + k * 22, DIMC, 13); }
  note('時間 t = ' + fmtN(med8.n * EXC.dt, 0) + '（' + med8.n + ' ステップ）', x, 256, INK, 14);
  note('興奮しているマス ' + cnt + ' 個', x, 278, INK, 14);
  // ◎ のマスの u と v
  let g = { x: x + 30, y: 322, w: 270, h: 130, x0: 0, x1: 500, y0: -0.15, y1: 1.1 };
  plotAxes(g, '時間 →（右が今）', '◎ のマスの u（赤）と v × 5（青むらさき）', [], [0, 0.5, 1]);
  drawCurve(g, trU8, REDC, 2); drawCurve(g, trV8.map((v) => v * 5), VIOC, 2);
  // 速さ
  let y = 520;
  note('A → B の速さ（P で測り直す）', x, y, INK, 14);
  note(isFinite(speed8) ? fmtN(speed8, 3) + ' マス / 時間 1' : '測っています…', x, y + 22, AMBC, 15);
  note('帯で測った値 ' + fmtN(ref8.c1, 3) + '、興奮のつづく時間 ' + fmtN(ref8.apd, 1), x, y + 44, DIMC, 13);
  // 目安の換算（仮定をはっきり書く）
  let tu = 250 / ref8.apd, mm = 0.5 * tu / ref8.c1;
  note('目安：興奮のつづく時間を 250 ms、', x, y + 78, DIMC, 13);
  note('速さを 0.5 m/s とみなすと、', x, y + 96, DIMC, 13);
  note('時間 1 ≈ ' + fmtN(tu, 1) + ' ms、1 マス ≈ ' + fmtN(mm, 1) + ' mm', x, y + 114, INK, 13);
  note('（この仮定での換算。本物の心臓の', x, y + 132, DIMC, 13);
  note('　大きさや形を写したものではない）', x, y + 150, DIMC, 13);
  if (cnt === 0 && !auto8) note('静かです。P かクリックで波を出そう', x, y + 184, AMBC, 13);
}

function mouseCell8() { return [Math.floor((mouseX - OX8) / PX8), Math.floor((mouseY - OY8) / PX8)]; }
function inSheet8(ci, cj) { return ci >= 0 && ci < NX8 && cj >= 0 && cj < NY8; }
function paint8() {                      // マウスのまわり半径 2 マスを障害物にする
  let [ci, cj] = mouseCell8(); if (!inSheet8(ci, cj)) return;
  for (let j = Math.max(0, cj - 2); j <= Math.min(NY8 - 1, cj + 2); j++) for (let i = Math.max(0, ci - 2); i <= Math.min(NX8 - 1, ci + 2); i++) { let k = j * NX8 + i; med8.blk[k] = 1; med8.u[k] = 0; med8.v[k] = 0; }
}
function mousePressed() {
  let [ci, cj] = mouseCell8(); if (!inSheet8(ci, cj)) return;
  auto8 = false;
  if (drawMode8) paint8(); else excStim(med8, ci, cj, 3);
}
function keyPressed() {
  if (key !== 's' && key !== 'S' && key !== ' ') auto8 = false;
  if (key === 'p' || key === 'P') launch8();
  if (key === 'o' || key === 'O') drawMode8 = !drawMode8;
  if (key === 'c' || key === 'C') { med8.u.fill(0); med8.v.fill(0); }
  if (key === 'x' || key === 'X') med8.blk.fill(0);
  if (key === '1') slitWall8();
  if (key === ' ') paused8 = !paused8;
  if (key === 's' || key === 'S') saveCanvas('excitable_sheet', 'png');
  return false;
}

// やってみよう
// 1. 波が通りすぎた直後（青むらさき）と、じゅうぶん後（暗い紺）をクリックしよう。波が出るのはどちら？
// 2. 2 か所を同時に近いタイミングでクリックすると、2 つの波がぶつかる。ぶつかった波はどうなる？ 水面の波とどこがちがう？
// 3. O で障害物を描いて、波の通り道を細くしよう。すきまを 1〜2 マスにすると、波は通れる？
// 4. ★ EXC（道具の中）の eps を 0.01 から 0.02 にすると、不応期の長さと波の速さはどう変わる？

// ---- 自己テスト（小さな帯とシートで）
function selfTest() {
  selfTestResults = [];
  let r = excMeasure();
  check('平らな波の速さは一定（2 区間 ' + fmtN(r.c1, 3) + ' と ' + fmtN(r.c2, 3) + ' マス/時間、差 5% 以内）', r.ok && r.c1 > 0.05 && Math.abs(r.c1 - r.c2) < 0.05 * r.c1);
  check('安定の条件：D·dt/dx² = ' + fmtN(EXC.D * EXC.dt, 2) + ' ≤ 0.2', EXC.D * EXC.dt <= 0.2 + 1e-12 && EXC.D > 0);
  // 不応期：波の後ろ 5 マス（v がまだ大きい）を刺激 → 後ろ向きの波は出ない。同じ刺激を静止した帯に入れると波が出る
  let back = -1; for (let i = 119; i >= 0; i--) if (r.med.u[i] < 0.5) { back = i; break; }
  let a = excNew(160, 4); a.u.set(r.med.u); a.v.set(r.med.v);
  let sx = back - 5, hitA = false, hitB = false, vAt = a.v[sx];
  for (let j = 0; j < 4; j++) excStim(a, sx, j, 2);
  for (let s = 0; s < 1500; s++) { excStep(a); if (s > 30 && a.u[2] > 0.5) hitA = true; }
  let b = excNew(160, 4); for (let j = 0; j < 4; j++) excStim(b, sx, j, 2);
  for (let s = 0; s < 1500; s++) { excStep(b); if (s > 30 && b.u[2] > 0.5) hitB = true; }
  check('不応期のところ（波の後ろ 5 マス、v = ' + fmtN(vAt, 2) + '）を刺激しても波は出ない。静止したところへの同じ刺激では出る', back > 20 && !hitA && hitB);
  let q = excNew(40, 6); for (let s = 0; s < 400; s++) excStep(q);
  check('刺激がなければ、ずっと静止のまま（400 ステップ後も全部 0）', q.u.every((v) => v === 0) && q.v.every((v) => v === 0));
  // 障害物：帯を全部ふさぐ壁は波を止める。すきまがあれば通る
  let run = (gap) => { let m = excNew(100, 12); for (let j = 0; j < 12; j++) if (!(gap && j >= 3 && j < 9)) m.blk[j * 100 + 50] = 1; excPlaneStart(m); let hit = false; for (let s = 0; s < 2200; s++) { excStep(m); if (m.u[6 * 100 + 90] > 0.5) hit = true; } return hit; };
  check('ふさいだ壁の向こうへは波が伝わらない。6 マスのすきまがあれば伝わる', !run(false) && run(true));
  // 一様な状態は一様なまま（流れなしの境界で、ラプラシアンが 0）
  let un = excNew(20, 14); un.u.fill(0.3); for (let s = 0; s < 50; s++) excStep(un);
  let lo = Math.min(...un.u), hi = Math.max(...un.u);
  check('どこも同じ値なら、どこも同じまま（流れなしの境界：最大 − 最小 < 1e-12）', hi - lo < 1e-12 && hi !== 0.3);
  // 点の刺激 → 縦と横を入れかえても同じ形
  let sq = excNew(41, 41); excStim(sq, 20, 20, 3); for (let s = 0; s < 150; s++) excStep(sq);
  let asym = 0; for (let j = 0; j < 41; j++) for (let i = 0; i < 41; i++) asym = Math.max(asym, Math.abs(sq.u[j * 41 + i] - sq.u[i * 41 + j]));
  check('まん中の刺激から広がる波は、縦と横を入れかえても同じ（差 < 1e-12、興奮 ' + excCount(sq) + ' マス）', asym < 1e-12 && excCount(sq) > 50);
  let sq2 = excNew(41, 41); excStim(sq2, 20, 20, 3); for (let s = 0; s < 150; s++) excStep(sq2);
  let sq3 = excNew(41, 41); excStim(sq3, 12, 20, 3); for (let s = 0; s < 150; s++) excStep(sq3);
  check('同じ刺激なら同じ結果（1e-6 に丸めたハッシュが一致）、刺激の場所を変えるとちがう', valHash(sq.u) === valHash(sq2.u) && valHash(sq.u) !== valHash(sq3.u));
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
