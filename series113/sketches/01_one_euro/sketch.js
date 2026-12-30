// ============================================
// 01 ふるえと遅れ ─ 手の信号には、細かいふるえが混ざる。強くならすとふるえは消えるが、速く動いたときに遅れる。
// 1€ フィルタ：遅いときは強くならし、速いときは弱くならす。境目の周波数 fc = はじめの fc + β × 速さ。β = 0 なら、ただの一定のフィルタ。
// 平均や一定のフィルタでは、「ふるえ」か「遅れ」のどちらかをがまんする。右下の図の、左下に近いほど両方よい。
// 手の動きもふるえも合成（1 秒に 120 回）。係数は、この教材で決めた。
// 1〜4 ならし方　← → はじめの fc　↑ ↓ β　Z ふるえの大きさ　パッドの上でマウス 自分で動かす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const RATE01 = 120;                      // 1 秒に測る回数
const SET01 = { fc: 1.0, beta: 0.012, win: 16 };   // ★ はじめの fc [ヘルツ]、β、移動平均の点数
const WAYS01 = ['そのまま', '移動平均', '一定のフィルタ', '1€ フィルタ'], COLS01 = [DIMC, PLUM, SKYB, COPPER];
let way01 = 3, fc01, beta01, shake01 = 3, tape01 = null, met01 = [], pos01 = 0, acc01 = 0, clock01 = 0, own01 = null, trail01 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { way01 = 3; fc01 = SET01.fc; beta01 = SET01.beta; shake01 = 3; pos01 = 0; clock01 = 0; own01 = null; trail01 = []; remake01(); }
// ---- 合成の手：止まる → なめらかに速く動く、をくり返す（本当の位置 と、ふるえを足した位置）
const STOPS01 = [[0.18, 0.3], [0.8, 0.68], [0.55, 0.2], [0.15, 0.75], [0.84, 0.25], [0.42, 0.55], [0.18, 0.3]];
function truth01(t) { t = t % 12; let k = Math.floor(t / 2), u = clampv(((t % 2) - 1) / 0.9, 0, 1), s = u * u * u * (10 - 15 * u + 6 * u * u), a = STOPS01[k], b = STOPS01[k + 1]; return [700 * (a[0] + (b[0] - a[0]) * s), 700 * (a[1] + (b[1] - a[1]) * s)]; }
function tape01of(sd, seed) { rngPush(400 + seed); let p = [], q = []; for (let i = 0; i < 12 * RATE01; i++) { let a = truth01(i / RATE01); p.push(a); q.push([a[0] + sd * randn(), a[1] + sd * randn()]); } rngPop(); return { p, q }; }
function smoother01(way, fc, beta, win) {   // 1 つの軸のならし方 → 次の値を返す関数
  let te = 1 / RATE01, f = euroNew(), buf = []; if (way === 0) return (v) => v; if (way === 1) return (v) => { buf.push(v); if (buf.length > win) buf.shift(); return meanOf(buf); };
  if (way === 2) { let y = null, a = alphaOf(fc, te); return (v) => (y = y === null ? v : y + a * (v - y)); } return (v) => euroNext(f, v, te, fc, beta);
}
function run01(q, way, fc, beta, win) { let a = smoother01(way, fc, beta, win), b = smoother01(way, fc, beta, win); return q.map((v) => [a(v[0]), b(v[1])]); }
function measure01(p, y) {               // ふるえ = 止まっているあいだ（後半の 0.3 秒ずつ）のばらつき。遅れ = 速く動く間の、道にそったずれ ÷ 速さ
  let jit = [[], [], [], [], [], []], num = 0, den = 0; for (let i = 1; i < p.length - 1; i++) { let t = i / RATE01, c = t % 2, vx = ((p[i + 1][0] - p[i - 1][0]) * RATE01) / 2, vy = ((p[i + 1][1] - p[i - 1][1]) * RATE01) / 2, v = Math.hypot(vx, vy); if (c > 0.66 && c < 0.97) jit[Math.floor(t / 2)].push(i); if (v > 400) { num += (p[i][0] - y[i][0]) * vx + (p[i][1] - y[i][1]) * vy; den += v * v; } }
  let s = 0, n = 0; for (let c of jit) { s += varOf(c.map((i) => y[i][0])) + varOf(c.map((i) => y[i][1])); n += 2; } return { jitter: Math.sqrt(s / n), lag: (num / den) * 1000 };
}
function remake01() { tape01 = tape01of(shake01, 1); tape01.y = [0, 1, 2, 3].map((k) => run01(tape01.q, k, fc01, beta01, SET01.win)); met01 = tape01.y.map((y) => measure01(tape01.p, y)); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock01 += dt; acc01 += dt; if (autoOn) way01 = [3, 2, 1, 0][Math.floor(clock01 / 6) % 4];
  milkBg(); hudTitle('ふるえと遅れ', '1〜4 ならし方　← → はじめの fc　↑ ↓ β　Z ふるえの大きさ　パッドの上でマウス 自分で動かす　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.6, h = (height - 138) * 0.62, sc = Math.min(w, h * 1.7) / 700, P = (q) => [x + w / 2 + (q[0] - 350) * (w / 760), y + h / 2 + (q[1] - 350) * (h / 620)];
  while (acc01 >= 1 / RATE01) { acc01 -= 1 / RATE01; pos01 = (pos01 + 1) % tape01.p.length; if (!autoOn && inBox(mouseX, mouseY, x, y, w, h)) { if (!own01) own01 = { f: [0, 1, 2, 3].map((k) => [smoother01(k, fc01, beta01, SET01.win), smoother01(k, fc01, beta01, SET01.win)]) }; let m = [350 + (mouseX - x - w / 2) / (w / 760), 350 + (mouseY - y - h / 2) / (h / 620)], q = [m[0] + shake01 * randn(), m[1] + shake01 * randn()]; own01.now = [m, q, own01.f.map((f) => [f[0](q[0]), f[1](q[1])])]; } trail01.push(now01()); if (trail01.length > 150) trail01.shift(); }
  let N = now01(); boardBox(x, y, w, h, () => {
    if (autoOn || !own01) for (let s of STOPS01) { let q = P([700 * s[0], 700 * s[1]]); noFill(); stroke(206, 132, 82, 170); strokeWeight(3); ellipse(q[0], q[1], 42, 42); }
    stroke(222, 240, 236, 90); strokeWeight(2); polyline(trail01.map((q) => P(q[1]))); let tail = trail01.map((q) => P(q[2][way01])); for (let i = 1; i < tail.length; i++) { stroke(...LEMON, (230 * i) / tail.length); strokeWeight(4); line(...tail[i - 1], ...tail[i]); }
    let a = P(N[0]), b = P(N[2][way01]); stroke(...COPPER); strokeWeight(3); line(a[0], a[1], b[0], b[1]); softDot(b[0], b[1], 40, LEMON, 0.8); fingerAt(a[0], a[1], false, 0.9); arrowCur(b[0], b[1], 1.7, LEMON);
    say('指先 = 本当の位置　　レモン色 = 画面のカーソル（' + WAYS01[way01] + '）', x + 20, y + 28, PALE, 14); say('いまのずれ ' + fmtN(Math.hypot(N[0][0] - N[2][way01][0], N[0][1] - N[2][way01][1]), 0) + ' 画素', x + 20, y + h - 18, LEMON, 17);
    // 止まっている所の拡大鏡
    let mx = x + w - 92, my = y + h - 92, r = 74; noStroke(); fill(222, 240, 236, 235); ellipse(mx, my, 2 * r, 2 * r); let c = trail01.slice(-60).map((q) => q[2][way01]), o = c[c.length - 1]; stroke(...TEAL); strokeWeight(1.5); polyline(c.map((q) => [mx + (q[0] - o[0]) * 6, my + (q[1] - o[1]) * 6]).filter((q) => Math.hypot(q[0] - mx, q[1] - my) < r - 4)); noStroke(); fill(...COPPER); ellipse(mx, my, 8, 8); say('6 倍に拡大', mx, my + r - 12, INK, 12, CENTER);
  });
  let gy = y + h + 38, g = { x: x + 34, y: gy, w: w - 34, h: height - gy - 82, x0: 0, x1: 150, y0: 0, y1: 700 }; plotAxes(g, '時間（いまから 1.25 秒前まで）', '横の位置：灰 = ふるえた信号、青緑 = 本当、銅 = ' + WAYS01[way01], [], [0, 350, 700]); let col = (f) => trail01.map(f); drawCurve(g, col((q) => q[1][0]), [150, 170, 172], 1.5); drawCurve(g, col((q) => q[0][0]), TEAL, 2.5); drawCurve(g, col((q) => q[2][way01][0]), COPPER, 3);
  // ---- 右：えらぶ・数・図
  let rx = x + w + 46, rw = width - rx - 40; WAYS01.forEach((s, k) => { let yy = 116 + k * 30; if (k === way01) { noStroke(); fill(...LEMON, 170); rect(rx - 8, yy - 18, rw + 8, 27, 7); } noStroke(); fill(...COLS01[k]); ellipse(rx + 6, yy - 5, 11, 11); say(k + 1 + '  ' + s, rx + 20, yy, INK, 15); say(fmtN(met01[k].jitter, 1) + ' 画素 ・ ' + fmtN(met01[k].lag, 0) + ' ミリ秒', rx + rw - 6, yy, INK, 14, RIGHT); });
  say('（ふるえ ・ 遅れ。12 秒の合成の手で計算）', rx, 232, DIMC, 12.5); say('はじめの fc ' + fmtN(fc01, 2) + ' ヘルツ　β ' + fmtN(beta01, 3), rx, 262, INK, 15); say('ふるえ（標準偏差）' + shake01 + ' 画素　移動平均は ' + SET01.win + ' 点', rx, 285, DIMC, 13.5);
  let q = { x: rx + 34, y: 326, w: rw - 40, h: Math.max(110, height * 0.3), x0: 0, x1: Math.max(4, shake01 * 1.15), y0: 0, y1: Math.max(180, met01[2].lag * 1.1) }; plotAxes(q, '止まっているときのふるえ', '速いときの遅れ［ミリ秒］', [0, 2, 4, 6].filter((v) => v <= q.x1), [0, 60, 120, 180]); noStroke(); fill(...LEMON, 70); rect(q.x, q.y + q.h * 0.72, q.w * 0.28, q.h * 0.28, 6); say('両方よい', q.x + 8, q.y + q.h - 10, OKC, 13); met01.forEach((m, k) => { stroke(255); strokeWeight(2); fill(...COLS01[k]); ellipse(gX(q, m.jitter), gY(q, m.lag), k === way01 ? 20 : 13, k === way01 ? 20 : 13); say(k + 1, gX(q, m.jitter) + 13, gY(q, m.lag) - 8, INK, 14); });
  let ny = q.y + q.h + 62; if (ny + 70 < height - 24) sayBox('2 と 3 は、ならす強さを変えても、図の右下と左上のあいだを動くだけ。4 は、速さを見て強さを変えるので、左下に近づける。', rx, ny, rw, DIMC, 13.5); autoBadge(); drawSelfTest();
}
function now01() { if (!autoOn && own01 && own01.now) return own01.now; let i = pos01; return [tape01.p[i], tape01.q[i], tape01.y.map((y) => y[i])]; }
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, 40, 90, width * 0.6, (height - 138) * 0.62)) { autoOn = false; } }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('one-euro', restart01)) { if (autoOn) { own01 = null; trail01 = []; } return false; }
  if (key >= '1' && key <= '4') way01 = +key - 1; else if (key === LEFT_ARROW) fc01 = Math.max(0.2, fc01 / 1.25); else if (key === RIGHT_ARROW) fc01 = Math.min(10, fc01 * 1.25); else if (key === UP_ARROW) beta01 = Math.min(0.1, beta01 + 0.003); else if (key === DOWN_ARROW) beta01 = Math.max(0, beta01 - 0.003); else if (key === 'z' || key === 'Z') shake01 = shake01 >= 6 ? 1 : shake01 + 1; else return false;
  autoOn = false; own01 = null; remake01(); return false;
}

// やってみよう
// 1. 3 と 4 をくらべよう。拡大鏡のふるえは似ているのに、速い動きの遅れはどれだけちがう？
// 2. ↓ で β を 0 にすると、4 は 3 と同じになる。なぜ？
// 3. 自分のねらいで調整しよう：まず β = 0 で、止まったときのふるえが気にならない fc をさがし、次に β を上げて遅れをへらす
// 4. ★ SET01.win（移動平均の点数）を 40 にすると、図の点はどちらへ動く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let te = 1 / RATE01, T = tape01of(3, 9), M = [0, 1, 2, 3].map((k) => measure01(T.p, run01(T.q, k, SET01.fc, SET01.beta, SET01.win)));
  let a = run01(T.q, 2, 1.3, 0, 1), b = run01(T.q, 3, 1.3, 0, 1); check('β = 0 の 1€ フィルタは、一定のフィルタと同じ', a.every((v, i) => near(v[0], b[i][0], 1e-9) && near(v[1], b[i][1], 1e-9)));
  check('α = 1 ÷ (1 + τ/Te)：τ = Te なら 1/2、fc が高いほど 1 に近い', near(alphaOf(1 / (2 * Math.PI * te), te), 0.5, 1e-12) && [0.1, 1, 5, 30].every((f) => alphaOf(f, te) > 0 && alphaOf(f, te) < 1 && alphaOf(f * 2, te) > alphaOf(f, te)));
  let ramp = [], s = 300; for (let i = 0; i < 3000; i++) ramp.push([s * i * te, 0]); let lagOf = (y) => (ramp[2999][0] - y[2999][0]) / s; check('一定の速さで動くと、一定のフィルタの遅れは、ちょうど τ = 1/(2π·fc) 秒。移動平均は (点数 − 1)/2 回ぶん', [0.8, 2, 5].every((f) => near(lagOf(run01(ramp, 2, f, 0, 1)), 1 / (2 * Math.PI * f), 1e-6)) && near(lagOf(run01(ramp, 1, 1, 0, 16)), 7.5 * te, 1e-9));
  check('止まっているときのふるえは、どの方法でも、そのままの半分より小さい', M.slice(1).every((m) => m.jitter < 0.5 * M[0].jitter) && near(M[0].jitter, 3, 0.4)); check('1€ の速いときの遅れは、同じ fc の一定のフィルタの 4 割より小さい', M[3].lag < 0.4 * M[2].lag && M[2].lag > 60 && M[3].lag > 0);
  let c = run01(Array.from({ length: 50 }, () => [123, 45]), 3, 1, 0.01, 4); check('動かない信号は、そのまま通る', c.every((v) => near(v[0], 123, 1e-9) && near(v[1], 45, 1e-9))); let L = [0, 0.004, 0.012, 0.03].map((bt) => measure01(T.p, run01(T.q, 3, 1, bt, 1)).lag); check('β を上げるほど、速いときの遅れは短くなる', L.every((v, i) => !i || v < L[i - 1])); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
// ---- 1€ フィルタ（β = 0 なら、ただの一定の低域フィルタ）
function alphaOf(fc, te) { let tau = 1 / (2 * Math.PI * fc); return 1 / (1 + tau / te); }
function euroNew() { return { x: null, raw: 0, dx: 0, fc: 0 }; }
function euroNext(f, x, te, mincut, beta) {   // te = 測る間隔（秒）
  if (f.x === null) { f.x = f.raw = x; f.fc = mincut; return x; }
  let dx = (x - f.raw) / te; f.raw = x; f.dx += alphaOf(1, te) * (dx - f.dx); f.fc = mincut + beta * Math.abs(f.dx); f.x += alphaOf(f.fc, te) * (x - f.x); return f.x;
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 統計の小さな道具（相関、最小二乗法など）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
