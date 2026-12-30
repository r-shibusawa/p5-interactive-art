// ============================================
// 03 遅れを先読みで隠す ─ ペンの先と、画面に出る線の先には、すき間ができる（画面の遅れ）。「速さは一定」という模型で、少し先を描いてうめる。
// 位置と速さは、カルマンフィルタ（予想と測った値を、たしかさで混ぜる）で見積もる。先読み = 位置 + 速さ × 先読みの時間。
// 先読みを長くしすぎると、曲がり角で行きすぎる。ペンの動きも、測るときのふるえも合成。遅れの長さは、この教材で決めた数。
// ← → 先読みの時間　↑ ↓ 速さの変わりやすさ（模型）　Z 画面の遅れ　板の上でマウス 自分で描く　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const HZ03 = 120, SD03 = 1.2;            // 1 秒に測る回数、測るときのふるえ（画素）
const DELAYS03 = [70, 40, 100];          // ★ 画面の遅れ（ミリ秒）
let lead03 = 60, qa03 = 3000, late03 = 0, tape03, est03, curve03, t03 = 0, clock03 = 0, mine03 = null, minef03 = null, acc03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { lead03 = 60; qa03 = 3000; late03 = 0; t03 = 0; clock03 = 0; acc03 = 0; mine03 = null; tape03 = tape03of(1); remake03(); }
function remake03() { est03 = filter03(tape03.z, qa03); curve03 = [0, 1].map((k) => { let r = []; for (let L = 0; L <= 200; L += 10) r.push(error03(tape03, est03, DELAYS03[late03], L, k === 1)); return r; }); }
function pen03(t) {                      // 合成のペン（12 秒でもどる）：はじめの 6 秒は輪、あとの 6 秒は角のある線を一定の速さで
  t = t % 12; if (t < 6) { let a = (t / 6) * 2 * Math.PI; return [350 + 250 * Math.sin(a) + 60 * Math.sin(3 * a), 250 - 90 * Math.sin(2 * a) + 95 * Math.sin(3 * a)]; }
  let P = [[350, 250], [560, 90], [600, 330], [420, 400], [300, 110], [120, 400], [90, 160], [350, 250]], L = [], tot = 0; for (let i = 1; i < P.length; i++) { L.push(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); tot += L[i - 1]; } let s = ((t - 6) / 6) * tot, i = 0; while (i < L.length - 1 && s > L[i]) s -= L[i++]; let u = s / L[i]; return [P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u];
}
function tape03of(seed) { rngPush(300 + seed); let p = [], z = []; for (let i = 0; i < 12 * HZ03; i++) { let a = pen03(i / HZ03); p.push(a); z.push([a[0] + SD03 * randn(), a[1] + SD03 * randn()]); } rngPop(); return { p, z }; }
// ---- カルマンフィルタ（速さ一定の模型。横と縦を別々に。加速度のばらつき qa [画素/秒²]、測るときのばらつき sd）
function kfNew03(z) { return { x: z.slice(), v: [0, 0], P: [SD03 * SD03, 0, 1e6], K: [1, 0] }; }   // P = [位置の分散, 位置と速さの共分散, 速さの分散]
function kfStep03(f, z, qa, sd) {
  let dt = 1 / HZ03, [a, b, d] = f.P, q = qa * qa; a += 2 * dt * b + dt * dt * d + (q * dt * dt * dt * dt) / 4; b += dt * d + (q * dt * dt * dt) / 2; d += q * dt * dt;   // 予想：少し先へ進めて、ふたしかさを足す
  let S = a + sd * sd, k0 = a / S, k1 = b / S; for (let j = 0; j < 2; j++) { let pr = f.x[j] + dt * f.v[j], e = z[j] - pr; f.x[j] = pr + k0 * e; f.v[j] += k1 * e; } f.P = [(1 - k0) * a, (1 - k0) * b, d - k1 * b]; f.K = [k0, k1]; return f;   // 測った値で直す
}
function filter03(z, qa) { let f = kfNew03(z[0]), out = [[z[0][0], z[0][1], 0, 0]]; for (let i = 1; i < z.length; i++) { kfStep03(f, z[i], qa, SD03); out.push([f.x[0], f.x[1], f.v[0], f.v[1]]); } return out; }
function aim03(e, L) { return [e[0] + (e[2] * L) / 1000, e[1] + (e[3] * L) / 1000]; }          // L ミリ秒先の場所
function naive03(z, i, L) { let a = z[i], b = z[Math.max(0, i - 1)]; return [a[0] + ((a[0] - b[0]) * HZ03 * L) / 1000, a[1] + ((a[1] - b[1]) * HZ03 * L) / 1000]; }   // となりの 2 点だけで先読み
function error03(T, E, D, L, plain) { let n = 0, s = 0, d = Math.round((D * HZ03) / 1000); for (let i = 60; i + d < T.p.length; i++) { let q = plain ? naive03(T.z, i, L) : aim03(E[i], L), p = T.p[i + d]; s += (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; n++; } return Math.sqrt(s / n); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, D = DELAYS03[late03]; clock03 += dt; t03 = (t03 + dt) % 12; if (autoOn) { let v = [60, 0, 160][Math.floor(clock03 / 12) % 3]; lead03 = v; }
  let x = 40, y = 90, w = width * 0.6, h = height - 138, k = Math.min(w / 700, h / 500), P = (q) => [x + w / 2 + (q[0] - 350) * k, y + h / 2 + (q[1] - 250) * k], own = !autoOn && mine03;
  if (own) { acc03 += dt; while (acc03 >= 1 / HZ03) { acc03 -= 1 / HZ03; let q = [350 + (mouseX - x - w / 2) / k, 250 + (mouseY - y - h / 2) / k], a = mine03.p[mine03.p.length - 1] || q, n = [a[0] + (q[0] - a[0]) * 0.35, a[1] + (q[1] - a[1]) * 0.35], z = [n[0] + SD03 * randn(), n[1] + SD03 * randn()]; mine03.p.push(n); if (!minef03) minef03 = kfNew03(z); else kfStep03(minef03, z, qa03, SD03); mine03.e.push([minef03.x[0], minef03.x[1], minef03.v[0], minef03.v[1]]); if (mine03.p.length > 420) { mine03.p.shift(); mine03.e.shift(); } } }
  let T = own ? mine03 : { p: tape03.p, e: est03 }, i = own ? T.p.length - 1 : Math.floor(t03 * HZ03), d = Math.round((D * HZ03) / 1000), j = Math.max(0, i - d), tip = T.p[Math.max(0, i)] || [350, 250], e = T.e[j] || [350, 250, 0, 0], ink = [e[0], e[1]], pr = aim03(e, lead03);
  milkBg(); hudTitle('遅れを先読みで隠す', '← → 先読みの時間　↑ ↓ 速さの変わりやすさ（模型）　Z 画面の遅れ　板の上でマウス 自分で描く　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    noStroke(); fill(222, 240, 236, 26); rect(x + 18, y + 44, w - 36, h - 92, 12); let from = Math.max(0, j - 330), a = []; for (let q = from; q <= j; q++) a.push(P(T.e[q])); stroke(...LEMON); strokeWeight(6); strokeJoin(ROUND); polyline(a); let I = P(ink), F = P(pr), G = P(tip);
    let past = []; for (let q = Math.max(0, j - 90); q <= j; q++) past.push(P(aim03(T.e[q], lead03))); stroke(244, 160, 108, 120); strokeWeight(2); polyline(past); stroke(244, 160, 108); strokeWeight(6); drawingContext.setLineDash([9, 8]); line(I[0], I[1], F[0], F[1]); drawingContext.setLineDash([]); noStroke(); fill(244, 160, 108); ellipse(F[0], F[1], 15, 15); fill(...LEMON); ellipse(I[0], I[1], 12, 12);
    push(); translate(G[0], G[1]); rotate(0.6); noStroke(); fill(236, 244, 242); triangle(0, 0, -8, -26, 8, -26); fill(...COPPER); rect(-8, -118, 16, 92, 3); fill(...INK); triangle(0, 0, -3, -9, 3, -9); pop();
    say('ペン先 = 本当の場所　　レモン色 = 遅れて出る線　　だいだいの点 = 先読み', x + 22, y + 30, PALE, 14); say('画面の遅れ ' + D + ' ミリ秒　　先読み ' + lead03 + ' ミリ秒' + (lead03 === 0 ? '（なし）' : lead03 > D + 30 ? '（しすぎ）' : ''), x + 22, y + h - 18, LEMON, 17);
    let gap = Math.hypot(pr[0] - tip[0], pr[1] - tip[1]); say('すき間 ' + fmtN(gap, 0) + ' 画素', x + w - 24, y + h - 18, PALE, 17, RIGHT);
  });
  let rx = x + w + 46, rw = width - rx - 40, top = Math.max(60, Math.ceil(Math.max(...curve03[0]) / 20) * 20), g = { x: rx + 30, y: 122, w: rw - 36, h: height * 0.32, x0: 0, x1: 200, y0: 0, y1: top }, xs = curve03[0].map((_, n) => n * 10); plotAxes(g, '先読みの時間［ミリ秒］', 'すき間の大きさ（12 秒の合成のペン）', [0, 50, 100, 150, 200], [0, top / 2, top]); drawCurve(g, curve03[1], PLUM, 2.5, xs); drawCurve(g, curve03[0], COPPER, 4, xs); stroke(...TEAL); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(gX(g, D), g.y, gX(g, D), g.y + g.h); drawingContext.setLineDash([]); say('画面の遅れ', gX(g, D) + 6, g.y + 16, TEAL, 12.5); let now = curve03[0][clampv(Math.round(lead03 / 10), 0, 20)]; stroke(255); strokeWeight(2); fill(...COPPER); ellipse(gX(g, lead03), gY(g, now), 15, 15);
  let yy = g.y + g.h + 60; legend(rx, yy, [[COPPER, 'カルマンフィルタで先読み'], [PLUM, 'となりの 2 点だけで先読み（ふるえが広がる）']]); let b = argMin(curve03[0]); say('先読みなし ' + fmtN(curve03[0][0], 0) + ' 画素　→　いちばんよい ' + b * 10 + ' ミリ秒で ' + fmtN(curve03[0][b], 0) + ' 画素', rx, yy + 58, INK, 14); say('いま ' + fmtN(now, 0) + ' 画素', rx, yy + 86, COPPER, 18);
  let K = steady03(qa03); say('速さの変わりやすさ（模型）' + fmtN(qa03, 0) + ' 画素/秒²', rx, yy + 122, INK, 14); say('測った値を信じる割合（位置）' + fmtN(K[0], 2), rx, yy + 146, INK, 14); hbar(rx, yy + 156, rw, 10, K[0], TEAL); if (yy + 250 < height - 20) sayBox('模型は「速さは、しばらく変わらない」。まっすぐなら当たり、角では外れる。先の 1 点は、次のコマで描き直されるので、線には残らない。', rx, yy + 198, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
const memo03 = {};
function steady03(qa) { if (!memo03[qa]) { let f = kfNew03([0, 0]); for (let i = 0; i < 400; i++) kfStep03(f, [0, 0], qa, SD03); memo03[qa] = f.K.concat(f.P); } return memo03[qa]; }
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, 40, 90, width * 0.6, height - 138) && autoOn) { autoOn = false; mine03 = { p: [], e: [] }; minef03 = null; } }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('kalman-lead', restart03)) { mine03 = null; return false; }
  if (key === LEFT_ARROW) lead03 = Math.max(0, lead03 - 10); else if (key === RIGHT_ARROW) lead03 = Math.min(200, lead03 + 10); else if (key === UP_ARROW) qa03 = Math.min(48000, qa03 * 2); else if (key === DOWN_ARROW) qa03 = Math.max(375, qa03 / 2); else if (key === 'z' || key === 'Z') late03 = (late03 + 1) % 3; else return false;
  autoOn = false; remake03(); return false;
}

// やってみよう
// 1. 先読みを 0・60・160 ミリ秒にして、角の所を見よう。行きすぎるのはどれ？
// 2. すき間がいちばん小さい先読みは、画面の遅れより長い？ 短い？ Z で遅れを変えてもそうなる？
// 3. ↓ で「速さは変わりにくい」と思わせると、輪の所で何が起きる？
// 4. ★ SD03（測るときのふるえ）を 4 にすると、2 点だけの先読みはどうなる？ 頭の向きを先読みする話は、シリーズ 115 へ

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let lin = []; for (let i = 0; i < 400; i++) lin.push([100 + 3 * i, 50 - 2 * i]); let E = filter03(lin, 3000), q = aim03(E[300], 100), tr = [100 + 3 * 312, 50 - 2 * 312]; check('一定の速さ・ふるえなしなら、なじんだあとの先読みは、ぴったり当たる', near(q[0], tr[0], 1e-3) && near(q[1], tr[1], 1e-3));
  let co = []; for (let i = 0; i < 400; i++) co.push(i < 200 ? [4 * i, 0] : [800, 4 * (i - 200)]); let C = filter03(co, 3000), over = [0, 40, 80, 120, 160].map((L) => Math.max(...C.map((e) => aim03(e, L)[0])) - 800); check('直角の角での行きすぎは、先読みが長いほど大きい（およそ 速さ × 時間）', over.every((v, i) => !i || v > over[i - 1] + 5) && near(over[4], 480 * 0.16, 25));
  let T = tape03of(7), F = filter03(T.z, 3000), er = [0, 60, 200].map((L) => error03(T, F, 70, L, false)); check('画面の遅れ 70 ミリ秒のすき間は、60 ミリ秒の先読みで半分以下。200 ミリ秒では、かえって大きい', er[1] < 0.5 * er[0] && er[2] > er[0]); check('2 点だけの方法より、カルマンフィルタの先読みのほうが、すき間が小さい（60 ミリ秒）', er[1] < 0.8 * error03(T, F, 70, 60, true));
  let f = kfNew03([0, 0]), ok = true; for (let i = 0; i < 500; i++) { kfStep03(f, [i % 7, i % 3], 3000, SD03); let [a, b, d] = f.P; if (!(a > 0 && d > 0 && a * d - b * b > -1e-9 && f.K[0] > 0 && f.K[0] < 1)) ok = false; } check('ふたしかさの表は、いつも正しい形（分散は正）。信じる割合は 0 と 1 のあいだ', ok);
  check('速さが変わりやすい模型ほど、測った値を信じる', [375, 3000, 24000].every((v, i, a) => !i || steady03(v)[0] > steady03(a[i - 1])[0] + 0.02)); let z = aim03([5, 6, 700, 800], 0); check('先読み 0 なら、見積もった位置そのもの', z[0] === 5 && z[1] === 6); reportSelfTest();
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
