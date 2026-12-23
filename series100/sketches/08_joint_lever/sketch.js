// ============================================
// 08 関節はてこ ─ ひじを曲げる筋は、関節のすぐ近く（約 4 cm）に付いている。手は 35 cm 先。だから、手の荷物の何倍もの力が筋に必要になる。
// トルク = 力 × うで（回転の中心から、力の線までの距離）。筋のうで r は、筋の長さ Lm を角度で微分したもの：r = h·d·sinθ / Lm
// つり合い：F筋 × r = 荷物 × (L·sinθ) + 前腕の重さ × (Lc·sinθ)。上腕は鉛直、θ はひじの内側の角度（180° = まっすぐ）
// 前腕が水平で前腕の重さを無視すれば「荷物 × 前腕の長さ ÷ 筋のうで」。てこ・力のつり合いはシリーズ 24、関節の角度と手先の位置はシリーズ 21
// ドラッグ ひじの角度　↑ ↓ 荷物　← → 筋の付く位置 d　M 前腕の重さ ON/OFF　A 自動　S 画像を保存
// ============================================

const HUP08 = 0.30;                      // ★ 筋の上の付け根（ひじから上腕にそって）[m]
const LFA08 = 0.35, LCM08 = 0.15, MFA08 = 1.5;   // ★ ひじ〜荷物 [m]、ひじ〜前腕の重心 [m]、前腕と手の質量 [kg]
const G08 = 9.81;
let th08 = 90, load08 = 5, dIns08 = 0.04, own08 = true, auto08 = true;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function musLen(deg, d) { return Math.sqrt(HUP08 * HUP08 + d * d - 2 * HUP08 * d * Math.cos(deg * Math.PI / 180)); }   // 余弦定理
function momArm(deg, d) { return HUP08 * d * Math.sin(deg * Math.PI / 180) / musLen(deg, d); }                        // 筋のうで r [m]
function gravTq(deg, kg, own) { let s = Math.sin(deg * Math.PI / 180); return kg * G08 * LFA08 * s + (own ? MFA08 * G08 * LCM08 * s : 0); }   // 重さが下げようとするトルク [N·m]
function musForce(deg, kg, d, own) { return gravTq(deg, kg, own) / momArm(deg, d); }                                     // つり合いに必要な筋の力 [N]
function jointForce(deg, kg, d, own) {   // ひじの関節面が前腕を押す力 [N]（x 右、y 上）。前腕にかかる力の和が 0 になるように決まる
  let t = deg * Math.PI / 180, f = musForce(deg, kg, d, own), L = musLen(deg, d), ix = d * Math.sin(t), iy = d * Math.cos(t);
  let ux = -ix / L, uy = (HUP08 - iy) / L; return [-f * ux, -f * uy + (kg + (own ? MFA08 : 0)) * G08];
}

function draw() {
  boardBg();
  if (auto08) th08 = 95 + 50 * Math.sin(frameCount / 60 * 0.6);
  let f = musForce(th08, load08, dIns08, own08), r = momArm(th08, dIns08), tq = gravTq(th08, load08, own08), w = load08 * G08, jf = jointForce(th08, load08, dIns08, own08);
  hudTitle('関節はてこ：手の荷物を支えるのに、筋はその何倍もの力を出している', 'ドラッグ ひじの角度 ' + fmtN(th08, 0) + '°　↑↓ 荷物 ' + load08 + ' kg　← → 筋の付く位置 d = ' + fmtN(dIns08 * 100, 1) + ' cm　M 前腕の重さ ' + (own08 ? 'あり' : 'なし') + '　A 自動 ' + (auto08 ? 'ON' : 'OFF') + '　S 画像を保存');
  // ---- 左：うでの絵（1 m = 850 ピクセル）
  let ex = 250, ey = 470, sc = 850, t = th08 * Math.PI / 180, dx = Math.sin(t), dy = -Math.cos(t);
  let hx = ex + LFA08 * sc * dx, hy = ey + LFA08 * sc * dy, ix = ex + dIns08 * sc * dx, iy = ey + dIns08 * sc * dy, ox = ex, oy = ey - HUP08 * sc;
  stroke(70, 96, 90); strokeWeight(38); line(ex, 150, ex, ey); strokeWeight(30); line(ex, ey, hx, hy);
  stroke(...INK); strokeWeight(5); line(ex, 150, ex, ey); line(ex, ey, hx, hy);
  let hot = clampv(f / 1500, 0, 1); stroke(150 + 105 * hot, 100 + 50 * hot, 84); strokeWeight(10 + 8 * hot); line(ox + 10, oy, ix, iy);   // 筋
  noStroke(); fill(...INK); circle(ex, ey, 26); fill(...BGC); circle(ex, ey, 12);
  let s = 22 + load08 * 2.2; fill(...SKYC); rect(hx - s / 2, hy - 4, s, s, 4); note(load08 + ' kg', hx + s / 2 + 8, hy + s / 2 + 4, SKYC, 14);
  // 力の矢印（1 N = 0.12 ピクセル、荷物も同じ縮尺）と、うで
  let ks = 0.12, L = musLen(th08, dIns08), ux = (ox - ix) / (L * sc), uy = (oy - iy) / (L * sc);
  stroke(...ORGC); strokeWeight(4); arrowLine(ix, iy, ix + ux * f * ks, iy + uy * f * ks, 11);
  stroke(...SKYC); arrowLine(hx, hy + s, hx, hy + s + 20 + w * ks, 9);
  stroke(...VIOC); arrowLine(ex, ey, ex + jf[0] * ks, ey - jf[1] * ks, 10);
  let px = ex, py = ey, q = (ox - px) * ux + (oy - py) * uy, fx = ox - ux * q, fy = oy - uy * q;   // ひじから筋の線に下ろした垂線の足
  stroke(...YELC); strokeWeight(3); line(ex, ey, fx, fy);
  note('筋のうで r', ex - 150, ey + 50, YELC, 14); note(fmtN(r * 100, 1) + ' cm（黄色の線）', ex - 150, ey + 70, YELC, 14);
  note('筋の力 ' + fmtN(f, 0) + ' N', 80, 320, ORGC, 16); note('関節にかかる力 ' + fmtN(Math.hypot(jf[0], jf[1]), 0) + ' N', 60, 610, VIOC, 14);
  noFill(); stroke(...DIMC); strokeWeight(1.5); arc(ex, ey, 90, 90, -Math.PI / 2, -Math.PI / 2 + t); note(fmtN(th08, 0) + '°', ex + 50, ey - 28, DIMC, 14);
  // ---- 右上：数値
  let x = 680; note('荷物の重さ ' + fmtN(w, 0) + ' N　→　筋の力 ' + fmtN(f, 0) + ' N', x, 150, INK, 18);
  note(w > 0 ? '荷物の ' + fmtN(f / w, 1) + ' 倍' : '荷物なし（前腕だけを支える）', x, 184, YELC, 26);
  note('下げるトルク　' + fmtN(w, 0) + ' N × ' + fmtN(LFA08 * Math.sin(t), 3) + ' m' + (own08 ? ' ＋ ' + fmtN(MFA08 * G08, 1) + ' N × ' + fmtN(LCM08 * Math.sin(t), 3) + ' m' : '') + ' = ' + fmtN(tq, 1) + ' N·m', x, 216, DIMC, 14);
  note('上げるトルク　' + fmtN(f, 0) + ' N × ' + fmtN(r, 4) + ' m = ' + fmtN(f * r, 1) + ' N·m（つり合い）', x, 238, DIMC, 14);
  // ---- 右下：角度との関係
  let g1 = { x: 720, y: 290, w: 510, h: 150, x0: 30, x1: 170, y0: 0, y1: 6 }, fmx = 1; for (let a = 30; a <= 170; a++) fmx = Math.max(fmx, musForce(a, load08, dIns08, own08));
  let tp = [200, 500, 1000, 2000, 5000, 10000].find((v) => v >= fmx) || 20000, g2 = { x: 720, y: 520, w: 510, h: 150, x0: 30, x1: 170, y0: 0, y1: tp }, xt = [30, 60, 90, 120, 150, 170];
  if (dIns08 > 0.058) g1.y1 = 10;
  plotAxes(g1, '', '筋のうで r [cm]（90° の近くで最大）', xt, [0, 2, 4, 6]); drawFn(g1, (a) => momArm(a, dIns08) * 100, YELC, 2.5); noStroke(); fill(...INK); circle(gX(g1, th08), gY(g1, r * 100), 11);
  plotAxes(g2, 'ひじの内側の角度 θ [°]（180 = まっすぐ）', '必要な筋の力 [N]（オレンジ）と、重さのトルク（空色、最大を枠の高さに）', xt, [0, tp / 2, tp]);
  let tm = gravTq(90, load08, own08) || 1; drawFn(g2, (a) => gravTq(a, load08, own08) / tm * tp, [SKYC[0], SKYC[1], SKYC[2], 150], 1.5); drawFn(g2, (a) => musForce(a, load08, dIns08, own08), ORGC, 2.5); noStroke(); fill(...INK); circle(gX(g2, th08), gY(g2, f), 11);
  note('荷物のうでも筋のうでも sinθ に比例するので、力は角度であまり変わらない（この模型の場合）', 680, 730, DIMC, 13);
  toyNote(); drawSelfTest();
}

function mouseDragged() {
  let a = Math.atan2(mouseX - 250, -(mouseY - 470)) * 180 / Math.PI; if (mouseX > 660) return; auto08 = false; th08 = clampv(a < 0 ? 170 : a, 30, 170);
}
function keyPressed() {
  if (key === UP_ARROW) load08 = Math.min(20, load08 + 1);
  if (key === DOWN_ARROW) load08 = Math.max(0, load08 - 1);
  if (key === RIGHT_ARROW) dIns08 = Math.min(0.08, +(dIns08 + 0.005).toFixed(3));
  if (key === LEFT_ARROW) dIns08 = Math.max(0.02, +(dIns08 - 0.005).toFixed(3));
  if (key === 'm' || key === 'M') own08 = !own08;
  if (key === 'a' || key === 'A') auto08 = !auto08;
  if (key === 's' || key === 'S') saveCanvas('joint_lever', 'png');
  return false;
}

// やってみよう
// 1. M で前腕の重さをなくし、θ = 90° にしよう。筋の力は荷物の何倍？ 35 ÷ 4 とくらべると？
// 2. → で筋の付く位置を 2 倍の 8 cm にすると、力はどうなる？ それなら、なぜ体はそうなっていない？（同じ角度を動かすのに必要な筋の縮み）
// 3. 荷物を 0 にしても筋の力は 0 にならない。何を支えている？
// 4. 紫の矢印は関節の面が受ける力。荷物よりずっと大きいのはなぜ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  // 前腕が水平（θ = 90°）、前腕の重さなし：荷物 × 前腕の長さ ÷ 筋のうで
  let a = 0.30 * 0.04 / Math.sqrt(0.09 + 0.0016), w = 5 * G08, f = musForce(90, 5, 0.04, false);
  check('水平・前腕の重さなし：筋の力 = 荷物 × 前腕の長さ ÷ 筋のうで（' + fmtN(f, 1) + ' N、1e-9 以内）', near(f, w * 0.35 / a, 1e-9) && near(momArm(90, 0.04), a, 1e-12));
  check('筋の力は荷物の ' + fmtN(f / w, 1) + ' 倍', f / w > 8 && f / w < 10);
  let worst = 0; for (let d = 30; d <= 170; d += 5) { let h = 1e-5, dl = (musLen(d + h, 0.04) - musLen(d - h, 0.04)) / (2 * h * Math.PI / 180); worst = Math.max(worst, Math.abs(dl - momArm(d, 0.04))); }
  check('筋のうで = 筋の長さを角度で微分したもの（全部の角度で 1e-7 m 以内）', worst < 1e-7);
  let bad = 0; for (let d = 30; d <= 170; d += 7) { let t = d * Math.PI / 180, L = musLen(d, 0.05), F = musForce(d, 8, 0.05, true), ix = 0.05 * Math.sin(t), iy = 0.05 * Math.cos(t), tq = ix * F * (HUP08 - iy) / L - iy * F * (-ix) / L; bad = Math.max(bad, Math.abs(tq - gravTq(d, 8, true))); }
  check('外積で計算した筋のトルク = 重さのトルク（1e-9 N·m 以内）', bad < 1e-9 && gravTq(90, 8, true) > 20);
  let j = jointForce(90, 5, 0.04, true), L9 = musLen(90, 0.04), F9 = musForce(90, 5, 0.04, true), sx = j[0] + F9 * (-0.04 / L9), sy = j[1] + F9 * (0.30 / L9) - (5 + MFA08) * G08;
  check('前腕にかかる力の和 = 0（関節の力をふくめて）。関節の力は荷物より大きい', near(sx, 0, 1e-9) && near(sy, 0, 1e-9) && Math.hypot(j[0], j[1]) > 5 * w);
  let wk = 0, n = 4000; for (let k = 0; k < n; k++) { let d = 120 - 60 * (k + 0.5) / n; wk += musForce(d, 5, 0.04, false) * momArm(d, 0.04) * (60 / n * Math.PI / 180); }
  let hgt = LFA08 * (Math.cos(Math.PI / 3) - Math.cos(2 * Math.PI / 3)); check('120° → 60° に曲げるときの筋の仕事 = 荷物の位置エネルギーの増え分（' + fmtN(w * hgt, 2) + ' J）', near(wk, w * hgt, 1e-4));
  check('付く位置が遠いほど、必要な力は小さい', musForce(90, 5, 0.08, false) < 0.55 * f && musForce(90, 5, 0.02, false) > 1.9 * f);
  reportSelfTest();
}

// ==================================================
// ここから下は「筋肉と運動の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（体育館と黒板：深い緑がかった石板の地、チョークの白、あたたかいオレンジ = 筋・力、空色 = 電気・はかった値）
const BGC = [20, 34, 32];                // 背景（黒板）
const INK = [240, 240, 230];             // 文字（チョークの白）
const ORGC = [255, 164, 84], SKYC = [122, 204, 246], GRNC = [150, 226, 150], REDC = [255, 116, 104], YELC = [250, 222, 120], VIOC = [200, 176, 250];
const OKC = [150, 226, 150], BADC = [255, 116, 104];
const DIMC = [156, 176, 168], PANEL = [27, 45, 42], LINEC = [72, 98, 92], FAINT = [42, 64, 60];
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
function boardBg() { background(...BGC); }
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
