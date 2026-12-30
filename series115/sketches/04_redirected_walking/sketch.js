// ============================================
// 04 まっすぐ歩いているつもり ─ 仮想の野原ではまっすぐな道。でも世界を少しずつ回すと、本物の部屋では大きな円を歩いている。
// 円の半径 R が大きいほど、回し方はゆるやかで気づきにくいが、広い部屋がいる。小さな部屋では壁に着くたびに、その場で向きを変える（体は 180 度、世界は 360 度）。
// 2010 年のある実験では、半径がおよそ 22 m より大きい円には気づかなかった。ただし、その実験の人と条件での値で、ほかの研究は別の値を出している。
// もう 1 つの工夫：歩いた距離を少しのばして見せる（同じ実験では 14 % 縮める〜26 % のばすまで）。
// 画面は上から見た図だけ（景色を回して見せない）。← → 半径 R　↑↓ 距離の倍率　1〜3 部屋　Z 世界を回さない　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const ROOMS04 = [['小さな部屋', 10], ['体育館', 24], ['大きなホール', 48]];   // [名前, 1 辺 m]
const MARGIN04 = 0.8, WALK04 = 1.2, FAST04 = 8, DS04 = 0.02;    // 壁の手前で止まる距離 [m]、歩く速さ [m/秒]、早回しの倍率、計算の 1 歩 [m]
const RADII04 = [6, 8, 11, 15, 22, 30, 45];                     // ★ ← → で選ぶ半径 [m]
let room04 = 2, rad04 = 4, gain04 = 1, bend04 = true, walk04 = null, left04 = 0, tm04 = 0, clock04 = 0, turn04 = 0, table04 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { room04 = 2; rad04 = 4; gain04 = 1; bend04 = true; clock04 = 0; tm04 = 0; begin04(); }
function begin04() { walk04 = start04(ROOMS04[room04][1], RADII04[rad04]); left04 = 0; turn04 = 0; table04 = RADII04.map((r) => run04(ROOMS04[room04][1], r, bend04, gain04, 500).resets / 5); }
function start04(W, R) { return { x: 0, y: -Math.min(R, W / 2 - MARGIN04), a: 0, side: 1, virt: 0, real: 0, resets: 0, W, R, trail: [[0, -Math.min(R, W / 2 - MARGIN04)]] }; }   // 円の中心が部屋のまん中に来る所から始める
function arc04(x, y, a, ds, k) { return Math.abs(k) < 1e-9 ? [x + ds * Math.cos(a), y + ds * Math.sin(a), a] : [x + (Math.sin(a + k * ds) - Math.sin(a)) / k, y - (Math.cos(a + k * ds) - Math.cos(a)) / k, a + k * ds]; }   // 曲率 k の円の上を ds だけ進む（正確な式）
function inside04(x, y, W) { let q = W / 2 - MARGIN04 + 1e-9; return Math.abs(x) <= q && Math.abs(y) <= q; }
function walkStep04(s, ds, bend, g) {     // 本物の部屋で ds だけ進む。壁に着いたら、その場で向きを変える（true を返す）
  let k = bend ? s.side / s.R : 0, q = arc04(s.x, s.y, s.a, ds, k);
  if (!inside04(q[0], q[1], s.W)) { s.a += Math.PI; s.resets++; s.side = Math.sin(Math.atan2(-s.y, -s.x) - s.a) >= 0 ? 1 : -1; return true; }   // まん中のほうへ曲がる
  s.x = q[0]; s.y = q[1]; s.a = q[2]; s.real += ds; s.virt += ds * g; return false;
}
function run04(W, R, bend, g, dist) { let s = start04(W, R), n = 0; while (s.virt < dist && n++ < 200000) walkStep04(s, 0.05, bend, g); return s; }
function curv04(p, q, r) { let a = Math.hypot(q[0] - p[0], q[1] - p[1]), b = Math.hypot(r[0] - q[0], r[1] - q[1]), c = Math.hypot(r[0] - p[0], r[1] - p[1]), ar = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return (2 * ar) / (a * b * c); }   // 3 点を通る円の曲率

function draw() {
  let dt = frameDt(), s = walk04; tm04 += dt; if (autoOn) { let a = Math.floor(clock04 / 14); clock04 += dt; let b = Math.floor(clock04 / 14); if (a !== b) { let p = [[2, 4, true, 1], [0, 4, true, 1], [0, 0, true, 1], [1, 2, true, 1.26], [0, 4, false, 1]][b % 5]; room04 = p[0]; rad04 = p[1]; bend04 = p[2]; gain04 = p[3]; begin04(); s = walk04; } }
  if (turn04 > 0) turn04 -= dt; else { left04 += dt * WALK04 * FAST04; while (left04 >= DS04) { left04 -= DS04; if (walkStep04(s, DS04, bend04, gain04)) { turn04 = 0.8; left04 = 0; s.trail.push(null); } } s.trail.push([s.x, s.y]); if (s.trail.length > 1500) s.trail.splice(0, 1); }
  houseBg(); hudTitle('まっすぐ歩いているつもり', '← → 半径 R　↑↓ 距離の倍率　1〜3 部屋　Z 世界を回す ' + (bend04 ? '入' : '切') + '　A 自動　R はじめから　S 画像を保存');
  // ---- 上：仮想の野原のまっすぐな道（上から見た図。人のほうが進む）
  let x = 40, w = width - 80, vh = Math.max(110, height * 0.17), vy = 112; say('仮想の野原：まっすぐな道（見えている世界）', x, 103, GLASS, 14); let pageM = 60, k = w / pageM, base = Math.floor(s.virt / pageM) * pageM; clipBox(x, vy, w, vh, 14, () => {
    gradBox(x, vy, w, vh, [112, 146, 92], [84, 118, 84]); rngPush(900 + base); noStroke(); for (let i = 0; i < 130; i++) { let gx = x + w * rnd(), gy = vy + vh * rnd(), c = rnd(); if (Math.abs(gy - vy - vh / 2) < 20) continue; fill(...(c < 0.3 ? GLASS : c < 0.5 ? TERRA : c < 0.65 ? DUSK : [150, 184, 110])); circle(gx, gy, 4 + 5 * rnd()); } rngPop(); fill(206, 170, 126); rect(x, vy + vh / 2 - 13, w, 26); stroke(150, 112, 88); strokeWeight(1); for (let m = 0; m <= pageM; m += 10) { line(x + m * k, vy + vh / 2 + 13, x + m * k, vy + vh / 2 + 19); say(base + m + ' m', clampv(x + m * k, x + 22, x + w - 26), vy + vh / 2 + 34, INK, 12, CENTER); stroke(150, 112, 88); }
    stroke(...INK); strokeWeight(4); line(x, vy + vh / 2, x + (s.virt - base) * k, vy + vh / 2); topWalker(x + (s.virt - base) * k, vy + vh / 2, turn04 > 0 ? (2 * Math.PI * turn04) / 0.8 : 0, 30, TERRA, true); });
  // ---- 左下：本物の部屋
  let ry = vy + vh + 38, sz = height - ry - 46, rx = x + 6, m = sz / s.W, cx = rx + sz / 2, cy = ry + sz / 2; say('本物の部屋：' + ROOMS04[room04][0] + '（' + s.W + ' m 四方）', x, ry - 10, SKYB, 14);
  clipBox(rx, ry, sz, sz, 6, () => { gradBox(rx, ry, sz, sz, [128, 92, 86], [98, 70, 80]); stroke(70, 50, 66, 110); strokeWeight(1); for (let i = 0; i <= s.W; i += s.W > 30 ? 4 : 2) { line(rx + i * m, ry, rx + i * m, ry + sz); line(rx, ry + i * m, rx + sz, ry + i * m); } noFill(); stroke(...BADC, 150); strokeWeight(1.5); dashed(true); rect(rx + MARGIN04 * m, ry + MARGIN04 * m, sz - 2 * MARGIN04 * m, sz - 2 * MARGIN04 * m); dashed(false);
    let seg = []; stroke(...GLASS); strokeWeight(3.5); for (let q of s.trail) { if (!q) { polyline(seg); seg = []; } else seg.push([cx + q[0] * m, cy + q[1] * m]); } polyline(seg); if (bend04) { let px = s.x - s.side * s.R * Math.sin(s.a), py = s.y + s.side * s.R * Math.cos(s.a); stroke(...DUSK, 200); strokeWeight(1.5); dashed(true); line(cx + s.x * m, cy + s.y * m, cx + px * m, cy + py * m); dashed(false); noStroke(); fill(...DUSK); circle(cx + px * m, cy + py * m, 9); } topWalker(cx + s.x * m, cy + s.y * m, s.a + (turn04 > 0 ? (Math.PI * turn04) / 0.8 : 0), clampv(0.9 * m, 22, 44), TERRA, true); });
  noFill(); stroke(...INK); strokeWeight(5); rect(rx, ry, sz, sz, 6); if (turn04 > 0) { noStroke(); fill(...NIGHT, 225); rect(cx - 150, cy - 24, 300, 46, 10); say('壁に着いた：その場で向きを変える', cx, cy + 6, INK, 15, CENTER); }
  // ---- まん中：いまの数
  let mx = rx + sz + 40, mw = Math.min(290, (width - mx) * 0.44), y = ry + 8; let row = (n, v, c) => { say(n, mx, y, DIMC, 13); say(v, mx + mw, y, c || INK, 15, RIGHT); y += 29; }; row('円の半径 R', bend04 ? s.R + ' m' : '回さない'); row('世界を回す速さ', bend04 ? fmtN((WALK04 / s.R) * 57.2958, 1) + ' 度/秒' : '0 度/秒'); row('円がおさまる部屋', bend04 ? fmtN(2 * (s.R + MARGIN04), 0) + ' m 四方' : '─'); row('距離の倍率', '× ' + fmtN(gain04, 2)); row('仮想で歩いた', fmtN(s.virt, 0) + ' m', GLASS); row('本物で歩いた', fmtN(s.real, 0) + ' m', SKYB); row('壁で向きを変えた', s.resets + ' 回', BADC);
  sayBox(!bend04 ? '回さなければ、壁に着くまでがまっすぐ歩ける距離。' : s.R >= 22 ? '22 m 以上：ある実験で、気づかれなかった大きさ。' : '22 m より小さい円：その実験では、気づく人が出る大きさ。', mx, y + 6, mw, s.R >= 22 || !bend04 ? MOSS : TERRA, 14);
  // ---- 右下：半径と、向きを変える回数
  let gx0 = mx + mw + 76, g = { x: gx0, y: ry + 16, w: width - gx0 - 40, h: sz - 74, x0: 0, x1: 48, y0: 0, y1: Math.max(4, Math.ceil(Math.max(...table04) / 2) * 2) }; plotAxes(g, '円の半径 R [m]', '100 m（仮想）あたり、壁で変える回数', [0, 10, 22, 30, 45], [0, g.y1 / 2, g.y1]); stroke(...DUSK); strokeWeight(1.5); dashed(true); line(gX(g, 22), g.y, gX(g, 22), g.y + g.h); dashed(false); say('ある実験の 22 m', gX(g, 22) + 6, g.y + 18, DUSK, 12); if (bend04) { drawCurve(g, table04, TERRA, 3, RADII04); RADII04.forEach((r, i) => { noStroke(); fill(...(i === rad04 ? INK : TERRA)); circle(gX(g, r), gY(g, table04[i]), i === rad04 ? 13 : 7); }); } autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('redirected_walking', restart04)) return false;
  if (key === LEFT_ARROW) rad04 = Math.max(0, rad04 - 1); else if (key === RIGHT_ARROW) rad04 = Math.min(RADII04.length - 1, rad04 + 1); else if (key === UP_ARROW) gain04 = Math.min(1.26, Math.round((gain04 + 0.02) * 100) / 100); else if (key === DOWN_ARROW) gain04 = Math.max(0.86, Math.round((gain04 - 0.02) * 100) / 100); else if (/^[1-3]$/.test(key)) room04 = +key - 1; else if (key === 'z' || key === 'Z') bend04 = !bend04; else return false;
  autoOn = false; begin04(); return false;
}

// やってみよう
// 1. 半径 22 m の円が、壁に当たらずに入るのは、どの部屋？ 1 辺は何 m いる？
// 2. 小さな部屋（1）で半径を 6 m にしよう。回数は減る？ そのかわり、世界は 1 秒に何度回っている？
// 3. ↑↓ で距離をのばして見せると、同じ部屋でどれだけ長い道を歩ける？
// 4. ★ RADII04 に 4 を足そう。小さな部屋でも、ずっと歩きつづけられる？ 歩く人は気づかないだろうか

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let p = [0, 0, 0.3], o = [p]; for (let i = 0; i < 400; i++) o.push(arc04(...o[i], 0.05, 1 / 22)); let ks = [10, 60, 150, 300].map((i) => curv04(o[i], o[i + 30], o[i + 60])); check('本物の道の曲がり具合は、植えた 1/22（3 点を通る円ではかる）', ks.every((k) => near(k, 1 / 22, 1e-7)));
  let one = arc04(0, 0, 0.3, 20, 1 / 22); check('20 m を 1 歩で進んでも、400 歩に分けても同じ所に着く', near(one[0], o[400][0], 1e-9) && near(one[1], o[400][1], 1e-9)); let s = start04(48, 22), ok = true, hd = 0; for (let i = 0; i < 12000; i++) { let a0 = s.a; if (walkStep04(s, 0.05, true, 1)) ok = false; hd += s.a - a0; } check('48 m のホールで半径 22 m：600 m 歩いても、壁で止まらない', ok && s.resets === 0 && inside04(s.x, s.y, 48)); check('仮想の道はまっすぐ：体の向き − 世界を回した角度 が、いつも同じ', near(hd - s.real / 22, 0, 1e-6) && near(s.virt, 600, 1e-6));
  let all = true; for (let W of [10, 24, 48]) for (let R of RADII04) { let q = start04(W, R); for (let i = 0; i < 4000; i++) { walkStep04(q, 0.05, true, 1); if (!inside04(q.x, q.y, W)) all = false; } } check('どの部屋・半径でも、部屋の外に出ない', all);
  let id = run04(48, 22, true, 1, 100), gn = run04(48, 22, true, 1.26, 126); check('距離の倍率 1 なら仮想 = 本物。1.26 なら、本物 100 m で仮想 126 m', near(id.virt, id.real, 1e-9) && near(gn.virt, 126, 0.1) && near(gn.real, 100, 0.1)); let z = run04(10, 22, false, 1, 100), t = start04(10, 22); for (let i = 0; i < 40; i++) walkStep04(t, 0.05, false, 1); check('世界を回さなければ、本物の道もまっすぐ。小さな部屋では何度も壁に着く', near(t.a, 0) && near(t.x, 2, 1e-9) && z.resets >= 9 && run04(10, 22, true, 1, 100).resets > 5 && run04(24, 6, true, 1, 200).resets === 0); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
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
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
