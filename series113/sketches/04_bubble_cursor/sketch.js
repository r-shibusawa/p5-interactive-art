// ============================================
// 04 いちばん近いものをつかむ ─ バブルカーソル：まるい網が、いつも「いちばん近い的」を 1 つだけ包む大きさに、のび縮みする。
// どの的が近いかで板を分けると、ボロノイの部屋になる。部屋に入れば選べるので、的の幅は、見た目の幅から部屋の幅（有効な幅）に広がる。
// 的が混みあうと部屋がせまくなり、得は減る。時間は、フィッツの法則 a + b·log2(D/W + 1) に合成の係数を入れた模型。
// ← → 的の数　N 別の並び　V ボロノイの部屋　板の上でマウス 自分で動かす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const FIT04 = [0.2, 0.16];               // ★ 指す時間の模型 a + b·log2(D/W + 1)（秒）。この教材で決めた数
const RAD04 = 11, W04 = 760, H04 = 560;  // 的の半径（画素）と、板の大きさ
let num04 = 16, seed04 = 1, vor04 = true, dots04 = [], cells04 = [], race04 = null, pos04 = [380, 280], from04 = 0, sum04 = [0, 0, 0], curve04 = [], n04 = 0, wait04 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); curve04 = [4, 8, 16, 32, 64, 96].map((n) => [n, saving04(n, 3)]); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { num04 = 16; seed04 = 1; vor04 = true; remake04(); }
function remake04() { dots04 = layout04(num04, seed04); cells04 = dots04.map((_, i) => cell04(dots04, i)); from04 = 0; pos04 = dots04[0].slice(); sum04 = [0, 0, 0]; n04 = 0; race04 = null; wait04 = 0; }
function layout04(n, seed) {             // 重ならない的を n こ（すき間は 6 画素以上）
  rngPush(4000 + seed * 131 + n); let p = [], g = 0; while (p.length < n && g++ < 20000) { let q = [rndRange(24, W04 - 24), rndRange(24, H04 - 24)]; if (p.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 2 * RAD04 + 6)) p.push(q); } rngPop(); return p;
}
function nearTwo04(p, q) {               // 近い順に 2 つ（1 回の走査で）
  let a = -1, b = -1, da = 1e9, db = 1e9; for (let i = 0; i < p.length; i++) { let d = Math.hypot(p[i][0] - q[0], p[i][1] - q[1]); if (d < da) { b = a; db = da; a = i; da = d; } else if (d < db) { b = i; db = d; } } return { a, b, da, db };
}
function bubble04(p, q) { let k = nearTwo04(p, q); return { at: k.a, r: Math.min(k.da + RAD04, k.db - RAD04) }; }   // 網の半径：いちばん近い的を包むまで。ただし 2 番めにふれる手前まで
// ---- ボロノイの部屋：板の四角を、「となりの的より自分に近い側」の半分ずつで切っていく（cutHalf は、下の道具）
function cell04(p, i) { let c = [[0, 0], [W04, 0], [W04, H04], [0, H04]]; for (let j = 0; j < p.length; j++) if (j !== i) c = cutHalf(c, [(p[i][0] + p[j][0]) / 2, (p[i][1] + p[j][1]) / 2], [p[j][0] - p[i][0], p[j][1] - p[i][1]]); return c; }
function reach04(c, o, d) {              // 部屋 c の中の点 o から、向き d へ壁まで
  let best = 1e9; for (let i = 0; i < c.length; i++) { let a = c[i], b = c[(i + 1) % c.length], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) continue; let t = ((a[0] - o[0]) * e[1] - (a[1] - o[1]) * e[0]) / den, u = ((a[0] - o[0]) * d[1] - (a[1] - o[1]) * d[0]) / den; if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t); } return best;
}
function widths04(p, cells, i, from) {   // 来る向きにそった、部屋の幅（有効な幅）
  let d = Math.hypot(p[i][0] - from[0], p[i][1] - from[1]) || 1e-9, u = [(p[i][0] - from[0]) / d, (p[i][1] - from[1]) / d], back = Math.min(d, reach04(cells[i], p[i], [-u[0], -u[1]])), fwd = reach04(cells[i], p[i], u); return { d, u, back, eff: Math.max(2 * RAD04, back + fwd) };
}
function time04(d, w) { return FIT04[0] + FIT04[1] * Math.log2(d / w + 1); }
function saving04(n, reps) { let a = 0, b = 0; for (let s = 1; s <= reps; s++) { let p = layout04(n, 50 + s), c = p.map((_, i) => cell04(p, i)); for (let i = 1; i < p.length; i++) { let q = widths04(p, c, i, p[i - 1]); a += time04(q.d, 2 * RAD04); b += time04(q.d, q.eff); } } return 1 - b / a; }
function glide04(a, b, u) { u = clampv(u, 0, 1); let s = u * u * u * (10 - 15 * u + 6 * u * u); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, x = 40, y = 90, w = width * 0.6, h = height - 138, k = Math.min(w / W04, h / H04), ox = x + (w - W04 * k) / 2, oy = y + (h - H04 * k) / 2, P = (q) => [ox + q[0] * k, oy + q[1] * k];
  if (autoOn) {
    if (wait04 > 0) wait04 -= dt; else if (!race04) { let i = (from04 + 1 + ((n04 * 7) % Math.max(1, dots04.length - 1))) % dots04.length; if (i === from04) i = (i + 1) % dots04.length; let q = widths04(dots04, cells04, i, dots04[from04]); race04 = { i, q, a: dots04[from04], t: 0, T0: time04(q.d, 2 * RAD04), T1: time04(q.d, q.eff), aim: [dots04[i][0] - q.u[0] * q.back * 0.82, dots04[i][1] - q.u[1] * q.back * 0.82] }; }
    if (race04) { race04.t += dt * 0.4; pos04 = glide04(race04.a, race04.aim, race04.t / race04.T1); if (race04.t > race04.T0 + 0.12) { sum04[0] += race04.T0; sum04[1] += race04.T1; n04++; from04 = race04.i; race04 = null; wait04 = 0.3; } }
  } else pos04 = [clampv((mouseX - ox) / k, 0, W04), clampv((mouseY - oy) / k, 0, H04)];
  let b = bubble04(dots04, pos04); milkBg(); hudTitle('いちばん近いものをつかむ', '← → 的の数　N 別の並び　V ボロノイの部屋　板の上でマウス 自分で動かす　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let c = drawingContext; if (vor04) cells04.forEach((p, i) => { c.beginPath(); p.forEach((v, j) => { let q = P(v); if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = i === b.at ? css(LEMON, 0.26) : css([[90, 170, 170], [60, 130, 150], [120, 170, 140], [70, 150, 130]][i % 4], 0.16); c.fill(); c.strokeStyle = 'rgba(206,228,224,0.32)'; c.lineWidth = 1.5; c.stroke(); });
    let q = P(pos04), t = P(dots04[b.at]), r = b.r * k; noStroke(); fill(206, 236, 232, 92); ellipse(q[0], q[1], 2 * r, 2 * r); if (Math.hypot(q[0] - t[0], q[1] - t[1]) + RAD04 * k > r - 0.5) { fill(206, 236, 232, 92); ellipse(t[0], t[1], 2 * (RAD04 + 6) * k, 2 * (RAD04 + 6) * k); } noFill(); stroke(230, 246, 242, 220); strokeWeight(2); ellipse(q[0], q[1], 2 * r, 2 * r);
    dots04.forEach((p, i) => { let z = P(p), on = i === b.at, goal = race04 && i === race04.i; if (goal) { noFill(); stroke(...COPPER); strokeWeight(4); ellipse(z[0], z[1], 2 * (RAD04 + 7) * k, 2 * (RAD04 + 7) * k); } if (on) softDot(z[0], z[1], 34 * k, LEMON, 0.9); noStroke(); fill(...(on ? LEMON : [206, 228, 224])); ellipse(z[0], z[1], 2 * RAD04 * k, 2 * RAD04 * k); fill(255, 255, 255, 150); ellipse(z[0] - 3, z[1] - 4, 7, 5); });
    if (race04) { let g = P(glide04(race04.a, dots04[race04.i], race04.t / race04.T0)); arrowCur(g[0], g[1], 1.3, [150, 200, 240]); if (race04.t > race04.T1) say('バブルが先に到着', t[0], t[1] - 30, LEMON, 15, CENTER); } stroke(...LEMON); strokeWeight(3); line(q[0] - 9, q[1], q[0] + 9, q[1]); line(q[0], q[1] - 9, q[0], q[1] + 9);
    noStroke(); fill(6, 40, 48, 200); rect(x + 12, y + 12, 430, 26, 8); say('レモン色の十字 = バブルカーソル　青い矢印 = ふつうのカーソル' + (autoOn ? '（0.4 倍の速さ）' : ''), x + 22, y + 30, PALE, 13);
  });
  let rx = x + w + 46, rw = width - rx - 40, e = race04 ? race04.q : null; say('的 ' + dots04.length + ' こ', rx, 116, COPPER, 20); say(e ? 'いまの的　距離 ' + fmtN(e.d, 0) + '　見た目の幅 ' + 2 * RAD04 + '　部屋の幅 ' + fmtN(e.eff, 0) : autoOn ? ' ' : '自分の手：網の半径 ' + fmtN(b.r, 0) + ' 画素', rx, 142, INK, 14);
  [['ふつうのカーソル', race04 ? race04.T0 : 0, SKYB], ['バブルカーソル', race04 ? race04.T1 : 0, COPPER]].forEach((q, i) => { let yy = 172 + i * 42; say(q[0], rx, yy, INK, 14); say(fmtN(q[1], 2) + ' 秒', rx + rw, yy, INK, 14, RIGHT); hbar(rx, yy + 8, rw, 11, q[1] / 1.2, q[2]); });
  say('ここまで ' + n04 + ' 回の合計', rx, 272, INK, 14); say(fmtN(sum04[0], 1) + ' 秒　→　' + fmtN(sum04[1], 1) + ' 秒（合成の試行・模型の時間）', rx, 296, DIMC, 14);
  let g = { x: rx + 34, y: 344, w: rw - 40, h: Math.max(90, height * 0.24), x0: 2, x1: 6.7, y0: 0, y1: 0.6 }; plotAxes(g, '的の数（対数めもり）', 'へる時間の割合（それぞれ 3 つの並びの平均）', [], [0, 0.2, 0.4, 0.6]); curve04.forEach((q) => say(q[0], gX(g, Math.log2(q[0])), g.y + g.h + 16, DIMC, 12, CENTER)); drawCurve(g, curve04.map((q) => q[1]), COPPER, 3.5, curve04.map((q) => Math.log2(q[0]))); curve04.forEach((q) => { noStroke(); fill(...COPPER); ellipse(gX(g, Math.log2(q[0])), gY(g, q[1]), 9, 9); }); stroke(...TEAL); strokeWeight(2); let nx = gX(g, Math.log2(dots04.length)); line(nx, g.y, nx, g.y + g.h);
  if (g.y + g.h + 150 < height - 20) sayBox('混みあうほど部屋はせまくなり、得は減る。何もない所を押したいときには使えないし、いつも何かがえらばれているのが、うるさく見えることもある。', rx, g.y + g.h + 66, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, 40, 90, width * 0.6, height - 138)) { autoOn = false; race04 = null; } }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('bubble-cursor', restart04)) { if (autoOn) { race04 = null; from04 = clampv(from04, 0, dots04.length - 1); } return false; }
  if (key === LEFT_ARROW) num04 = Math.max(4, Math.round(num04 / 2)); else if (key === RIGHT_ARROW) num04 = Math.min(96, num04 === 64 ? 96 : num04 * 2); else if (key === 'n' || key === 'N') seed04++; else if (key === 'v' || key === 'V') { vor04 = !vor04; return false; } else return false;
  if (num04 === 48) num04 = 64; remake04(); return false;
}

// やってみよう
// 1. マウスをゆっくり動かして、網の大きさが変わる所を見よう。部屋の壁の上では、何が起きている？
// 2. → で 96 こまで増やすと、2 つのカーソルの差はどうなる？
// 3. 小さな的が 1 つだけ、広い所にあるとき、その的の「部屋の幅」はどれくらい？
// 4. ★ RAD04 を 5 にすると、得は大きくなる？ 小さくなる？（的の大きさがばらばらだと、近さは「ふちまで」で測り、部屋の壁は曲がる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let p = layout04(24, 9), c = p.map((_, i) => cell04(p, i)), okN = true, okI = true, okB = true, hit = 0; rngPush(42);
  let inside = (poly, q) => { let s = 0; for (let i = 0; i < poly.length; i++) { let a = poly[i], b = poly[(i + 1) % poly.length], z = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (z < -1e-6) return false; s++; } return s > 2; };
  for (let t = 0; t < 500; t++) { let q = [rnd() * W04, rnd() * H04], k = nearTwo04(p, q), order = p.map((o, i) => [(o[0] - q[0]) ** 2 + (o[1] - q[1]) ** 2, i]).sort((a, b) => a[0] - b[0]), b = bubble04(p, q); if (k.a !== order[0][1] || k.b !== order[1][1]) okN = false; if (!inside(c[k.a], q) || c.filter((poly) => inside(poly, q)).length !== 1) okI = false; let touch = p.filter((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) - RAD04 < b.r - 1e-9).length; if (touch > 1) okB = false; if (touch === 1) hit++; } rngPop();
  check('えらぶ的は、全部を並べかえて調べた「いちばん近い的」と同じ（500 点）', okN); check('点はどれも、ちょうど 1 つの部屋に入り、それは、いちばん近い的の部屋', okI); check('網がふれる的は、いつも 1 つ以下（500 点のほとんどで、ちょうど 1 つ）', okB && hit > 480);
  check('部屋の広さの合計は、板の広さ（すき間も重なりもない）', near(c.reduce((s, q) => s + polyArea(q), 0), W04 * H04, 1e-4)); let ok = true; for (let i = 1; i < p.length; i++) { let q = widths04(p, c, i, p[i - 1]); if (q.eff < 2 * RAD04 - 1e-9 || time04(q.d, q.eff) > time04(q.d, 2 * RAD04) + 1e-12) ok = false; } check('部屋の幅は、見た目の幅より小さくならず、模型の時間も長くならない', ok);
  let s = [6, 24, 90].map((n) => saving04(n, 3)); check('混みあうほど、へる時間の割合は小さくなる（6・24・90 こ）', s[0] > s[1] && s[1] > s[2] && s[2] > 0); let two = [[200, 280], [560, 280]]; check('的が 2 つなら、壁は、まん中の線', cell04(two, 0).every((v) => v[0] <= 380 + 1e-9) && near(polyArea(cell04(two, 0)), 380 * H04, 1e-6)); reportSelfTest();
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
// ---- 多角形の道具：半分に切る・広さ
function cutHalf(poly, m, n) {         // 点 m を通り、向き n の側を捨てる
  let out = [], s = (v) => (v[0] - m[0]) * n[0] + (v[1] - m[1]) * n[1]; for (let i = 0; i < poly.length; i++) { let a = poly[i], b = poly[(i + 1) % poly.length], sa = s(a), sb = s(b); if (sa <= 0) out.push(a); if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { let u = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } return out;
}
function polyArea(c) { let s = 0; for (let i = 0; i < c.length; i++) { let a = c[i], b = c[(i + 1) % c.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s) / 2; }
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
