// ============================================
// 09 振り子で描く ─ ハーモノグラフ：ゆれる振り子でペンや紙を動かして描く機械。ゆれはだんだん小さくなる（減衰）。
// x(t) = A₁·sin(f₁t + φ₁)·e^(−d·t) + A₂·sin(f₂t + φ₂)·e^(−d·t)、y(t) も同じ形の 2 つの和。周波数の比で形が決まる。
// 周波数が整数で減衰 0 なら、t が 2π 進むと元の点にもどる（閉じた曲線）。少しずらす（D）と、図形がゆっくり回りながら重なる
// （振り子の物理そのものはシリーズ 24 の 06 へ）
// 1〜5 周波数の比 / ↑↓ 減衰 / ← → 位相 φ₁ / D 少しずらす / N 振れ幅と位相を乱数で / R 描き直す / S 画像を保存
// ============================================

const PRESETS = [[2, 0, 3, 0], [3, 1, 2, 4], [1, 3, 1, 2], [3, 2, 2, 3], [4, 1, 3, 5]];   // ★ [x の f₁, f₂, y の f₁, f₂]（0 = 使わない）
const DAMPS = [0, 0.002, 0.005, 0.01, 0.02];  // ★ 減衰の強さ d
const DT9 = 0.01, PER_FRAME = 300, TMAX = 400;  // 時間の刻み、1 コマに描く点の数、いちばん長い時間
const HX = 40, HY = 115, HS = 620;
let pre9 = 1, dI9 = 2, ph9 = 4, detune9 = false, seed9 = 0, prm9 = null, buf9 = null, t9 = 0, last9 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  restart9();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeParams(pre, d, phStep, det, s) {   // 振り子 4 つ：{ f, A, ph, d }。種 0 なら決まった振れ幅、それ以外は乱数で
  let F = PRESETS[pre], out = [];
  if (s) seedRng(s);
  for (let i = 0; i < 4; i++) {
    let A = F[i] === 0 ? 0 : s ? rndRange(0.3, 1) : 1, ph = s ? rnd() * 2 * Math.PI : i === 2 ? Math.PI / 2 : 0;
    if (i === 0) ph += (phStep * Math.PI) / 16;
    out.push({ f: F[i] + (det && i === 0 ? 0.006 : 0), A, ph, d });
  }
  let sx = out[0].A + out[1].A, sy = out[2].A + out[3].A;     // 振れ幅の合計を 1 にそろえる（枠からはみ出さない）
  out[0].A /= sx; out[1].A /= sx; out[2].A /= sy; out[3].A /= sy;
  return out;
}
function harmo(p, t) {                    // 時刻 t のペン先（−1〜1）
  let x = 0, y = 0;
  for (let i = 0; i < 2; i++) x += p[i].A * Math.sin(p[i].f * t + p[i].ph) * Math.exp(-p[i].d * t);
  for (let i = 2; i < 4; i++) y += p[i].A * Math.sin(p[i].f * t + p[i].ph) * Math.exp(-p[i].d * t);
  return [x, y];
}
function tracePoints(p, k0, n) { let out = []; for (let k = 0; k < n; k++) out.push(harmo(p, (k0 + k) * DT9)); return out; }   // k0 番めの刻みから n 点（時刻 = 番号 × DT9。足し算をくり返さないので、分けても同じ数）
function restart9() {
  prm9 = makeParams(pre9, DAMPS[dI9], ph9, detune9, seed9);
  if (buf9) buf9.remove();
  buf9 = createGraphics(HS, HS); buf9.pixelDensity(1); buf9.background(...PANEL); t9 = 0; last9 = null;
}
function toScr(q) { return [HS / 2 + q[0] * HS * 0.45, HS / 2 + q[1] * HS * 0.45]; }

function draw() {
  paperBoard();
  hudTitle('振り子で描く：減衰する振り子の和で x と y を決めるハーモノグラフ', '1〜5 周波数の比　↑↓ 減衰　← → 位相 φ₁　D 少しずらす　N 振れ幅と位相を乱数で　R 描き直す　S 画像を保存');
  if (t9 < TMAX) {                         // 1 コマに PER_FRAME 点ずつ、紙（buf9）に描き足す
    let pts = tracePoints(prm9, Math.round(t9 / DT9), PER_FRAME + 1).map(toScr), fade = Math.exp(-DAMPS[dI9] * t9);
    buf9.stroke(INK[0], INK[1], INK[2], 70 + 150 * fade); buf9.strokeWeight(1); buf9.noFill(); strokePolys([pts], buf9);
    t9 = (Math.round(t9 / DT9) + PER_FRAME) * DT9; last9 = pts[pts.length - 1];
  }
  image(buf9, HX, HY); noFill(); stroke(...LINEC); rect(HX, HY, HS, HS);
  if (last9 && t9 < TMAX) { noStroke(); fill(...RED); circle(HX + last9[0], HY + last9[1], 10); }
  memo('t = ' + fmtN(Math.min(t9, TMAX), 0) + ' / ' + TMAX + (t9 >= TMAX ? '（描き終わり）' : ''), HX, HY + HS + 22, INK, 14);
  // ---- 右：式と、x(t)・y(t) のグラフ
  let rx = 700, F = prm9.map((q) => q.f);
  panelBox(rx, HY, 540, 200);
  memo('x の振り子：f = ' + fmtN(F[0], 3) + '、' + F[1] + '　　y の振り子：f = ' + F[2] + '、' + F[3], rx + 16, HY + 34, INK, 16);
  memo('減衰 d = ' + DAMPS[dI9] + '（振れ幅が半分になるまで t = ' + (DAMPS[dI9] ? fmtN(Math.log(2) / DAMPS[dI9], 0) : '∞') + '）', rx + 16, HY + 64, INK, 15);
  memo('位相 φ₁ = ' + ph9 + 'π/16　　' + (detune9 ? 'ずらす：x の f₁ に +0.006' : 'ずらさない') + (seed9 ? '　　種 ' + seed9 : ''), rx + 16, HY + 92, INK, 15);
  let closed = !detune9 && DAMPS[dI9] === 0 && seed9 >= 0;
  memo(closed ? '減衰 0・整数の周波数 → t が 2π 進むと元の点にもどる（閉じた曲線）' : '減衰やずらしがあると、同じ点には二度ともどらない', rx + 16, HY + 124, closed ? TEAL : RED, 14);
  memo('振れ幅（A）: ' + prm9.map((q) => fmtN(q.A, 2)).join('、') + '（x と y でそれぞれ合計 1）', rx + 16, HY + 152, DIMC, 13);
  memo('指紋 ' + hex8(hashPolys([tracePoints(prm9, 0, 200)])), rx + 16, HY + 176, DIMC, 13);
  for (let k = 0; k < 2; k++) {
    let g = { x: rx + 30, y: HY + 250 + k * 190, w: 500, h: 130, x0: 0, x1: TMAX, y0: -1, y1: 1 };
    plotAxes(g, '時間 t', k ? 'y(t)' : 'x(t)', [0, 100, 200, 300, 400], [-1, 0, 1]);
    let pts = []; for (let i = 0; i <= 800; i++) { let t = (i / 800) * TMAX; pts.push([gX(g, t), gY(g, harmo(prm9, t)[k])]); }
    stroke(...(k ? TEAL : SKYB)); strokeWeight(1); polyline(pts);
    let env = []; for (let i = 0; i <= 40; i++) { let t = (i / 40) * TMAX; env.push([gX(g, t), gY(g, Math.exp(-DAMPS[dI9] * t))]); }
    stroke(...RED); strokeWeight(2); polyline(env);
    stroke(...RED, 120); strokeWeight(1); line(gX(g, Math.min(t9, TMAX)), g.y, gX(g, Math.min(t9, TMAX)), g.y + g.h);
  }
  drawSelfTest();
}
function keyPressed() {
  if (key >= '1' && key <= '5') { pre9 = +key - 1; seed9 = 0; }
  if (key === UP_ARROW) dI9 = Math.min(DAMPS.length - 1, dI9 + 1);
  if (key === DOWN_ARROW) dI9 = Math.max(0, dI9 - 1);
  if (key === RIGHT_ARROW) ph9 = (ph9 + 1) % 32;
  if (key === LEFT_ARROW) ph9 = (ph9 + 31) % 32;
  if (key === 'd' || key === 'D') detune9 = !detune9;
  if (key === 'n' || key === 'N') seed9++;
  if (key === 's' || key === 'S') { saveCanvas('harmonograph', 'png'); return false; }
  restart9();
  return false;
}

// やってみよう
// 1. 減衰 0（↓ を何回か）で 1〜5 をくらべよう。どれも閉じた曲線になる。f の比と形の関係は？
// 2. D でずらすと、閉じない。ゆっくり回る図形が、紙の上に「面」をつくる
// 3. 減衰を大きくすると、中心に向かって小さくなっていく。どの強さがいちばんきれい？
// 4. PRESETS に自分の比（たとえば [5, 0, 4, 0]）を足そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okP = true, nP = 0;
  for (let pre = 0; pre < PRESETS.length; pre++) for (let ph = 0; ph < 32; ph += 7) {
    let p = makeParams(pre, 0, ph, false, 0);
    for (let t of [0, 0.37, 1.9, 5.5]) { let a = harmo(p, t), b = harmo(p, t + 2 * Math.PI); nP++; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9) okP = false; }
  }
  check('減衰 0・整数の周波数なら、t と t + 2π で同じ点（5 つの比 × 5 つの位相、1e-9）', okP && nP === 100);
  let p = makeParams(3, 0.01, 4, true, 5), okE = true;
  for (let i = 0; i <= 4000; i++) { let t = i * 0.1, q = harmo(p, t), e = Math.exp(-0.01 * t) + 1e-12; if (Math.abs(q[0]) > e || Math.abs(q[1]) > e) okE = false; }
  check('どの時刻でも |x|, |y| ≤ e^(−d·t)（振れ幅の合計 1 × 減衰。4001 点）', okE);
  let pd = makeParams(3, 0, 4, true, 0), a = harmo(pd, 0), b = harmo(pd, 2 * Math.PI);
  check('少しずらす（f₁ + 0.006）と、2π 進んでも元の点にもどらない', Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-3);
  let whole = tracePoints(p, 0, 3 * 300), parts = [];
  for (let k = 0; k < 3; k++) parts = parts.concat(tracePoints(p, k * 300, 300));
  check('300 点ずつ 3 コマに分けて描いても、900 点を一度に計算したのと同じ点（指紋が同じ）', hashPolys([whole]) === hashPolys([parts]) && whole.length === 900);
  let h = (s) => hashNums(makeParams(1, 0.005, 4, false, s).flatMap((q) => [q.f, q.A, q.ph, q.d]));
  check('同じ種なら同じ振れ幅と位相、種を変えると違う', h(3) === h(3) && h(3) !== h(4));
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
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? TEAL : RED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
