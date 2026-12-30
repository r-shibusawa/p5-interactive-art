// ============================================
// 01 手を取って教える ─ ロボットの手を取って、「コップをつかんで、コースターに置く」を何回か動かして見せる。どこが大事で、どこはどうでもよい？
// 回ごとのばらつきが小さい所 = 大事な所。同じ動きを「コップから見た位置」と「部屋から見た位置」の両方で見くらべ、ばらつきの小さい見方を重く使う（重み = 1 ÷ ばらつき）。
// だから、コップの場所が変わっても、つかむ所はコップへ、置く所はコースターへ行ける。コップをいつも同じ所に置いて教えると、2 つの見方は区別できない。
// 1〜3 使う見方　← → 教える回数　↑↓ コップの置き場所の広さ　クリック 新しいコップの場所　N 別のお手本　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const COAST01 = [1.3, 0.34], HOME01 = [0.26, 0.74], CUPMID01 = [0.52, 0.36];   // コースター、手のはじめ、コップの置き場所のまん中（m）。机は 1.6 × 1.0 m
const TIGHT01 = 0.008, LOOSE01 = 0.075;  // ★ 大事な所のゆらぎと、どうでもよい所のゆらぎ（m）
const WAY01 = ['両方をまぜる', 'コップから見た位置だけ', '部屋から見た位置だけ'], NT01 = 60, FLOOR01 = 1e-5;
let way01 = 0, many01 = 6, wide01 = 0.2, seed01 = 1, demos01 = [], fit01 = null, fresh01 = null, clock01 = 0, demoNo01 = 0, box01 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { way01 = 0; many01 = 6; wide01 = 0.2; seed01 = 1; demoNo01 = 0; fresh01 = [0.86, 0.66]; teach01(); }
function teach01() { demos01 = lessons01(seed01, many01, wide01); fit01 = study01(demos01); clock01 = 0; }

// ---- お手本を作る：つかむ所（0.38〜0.46）はコップの場所、置く所（0.88〜1）はコースター。間はどこを通ってもよい
function lessons01(seed, n, wide) {
  rngPush(seed * 401); let out = [], jig = (p, s) => [p[0] + s * randn(), p[1] + s * randn()];
  for (let k = 0; k < n; k++) { let cup = [CUPMID01[0] + wide * (2 * rnd() - 1), CUPMID01[1] + wide * (2 * rnd() - 1)], g = jig(cup, TIGHT01), c = jig(COAST01, TIGHT01), knots = [[0, jig(HOME01, LOOSE01)], [0.18, jig([(HOME01[0] + cup[0]) / 2, 0.62], LOOSE01)], [0.38, g], [0.46, g], [0.66, jig([(cup[0] + COAST01[0]) / 2, 0.56], LOOSE01 * 1.3)], [0.88, c], [1, c]]; out.push({ cup, pts: rangeN(NT01 + 1).map((i) => between01(knots, i / NT01)) }); }
  rngPop(); return out;
}
function between01(kn, t) {              // 点から点へ、なめらかな曲線で（つかむ所と置く所では、いったん止まる）
  let n = kn.length, i = 0; while (i < n - 2 && t > kn[i + 1][0]) i++; let dt = kn[i + 1][0] - kn[i][0], u = clampv((t - kn[i][0]) / dt, 0, 1), slope = (j, d) => (j === 0 || j === 2 || j === 3 || j >= 5 ? 0 : (kn[j + 1][1][d] - kn[j - 1][1][d]) / (kn[j + 1][0] - kn[j - 1][0]));
  return [0, 1].map((d) => { let p = kn[i][1][d], q = kn[i + 1][1][d], a = slope(i, d) * dt, b = slope(i + 1, d) * dt; return p + (q - p) * smooth01(u) + a * u * (1 - u) * (1 - u) - b * u * u * (1 - u); });
}
// ---- 学ぶ：時刻ごとに、2 つの見方での平均とばらつき（分散）
function study01(demos) { return rangeN(NT01 + 1).map((i) => { let f = (sub) => { let xs = demos.map((q) => q.pts[i][0] - sub * q.cup[0]), ys = demos.map((q) => q.pts[i][1] - sub * q.cup[1]); return { m: [meanOf(xs), meanOf(ys)], v: (varOf(xs) + varOf(ys)) / 2 + FLOOR01 }; }; return { cup: f(1), room: f(0) }; }); }
function share01(s) { return 1 / s.cup.v / (1 / s.cup.v + 1 / s.room.v); }   // 「コップから見た位置」の重み（0〜1）
function mimic01(fit, cup, way) { return fit.map((s) => { let u = way === 0 ? share01(s) : way === 1 ? 1 : 0; return [0, 1].map((d) => u * (s.cup.m[d] + cup[d]) + (1 - u) * s.room.m[d]); }); }   // 新しいコップの場所での動き
function miss01(pts, cup) { let i = Math.round(0.42 * NT01), a = pts[i], b = pts[NT01]; return [Math.hypot(a[0] - cup[0], a[1] - cup[1]), Math.hypot(b[0] - COAST01[0], b[1] - COAST01[1])]; }   // つかむ所と置く所の、ずれ（m）
function elbow01(p) { let bx = 0.8, by = 1.13, L = 0.72, dx = p[0] - bx, dy = p[1] - by, d = Math.min(2 * L - 1e-6, Math.hypot(dx, dy)), a = Math.atan2(dy, dx) + Math.acos(d / 2 / L); return [bx + L * Math.cos(a), by + L * Math.sin(a)]; }   // 同じ長さの 2 本のうでの、ひじの場所

function draw() {
  let dt = frameSec(); clock01 += dt; let T1 = many01 * 1.1, T2 = T1 + 7; if (clock01 > T2) { if (autoOn) { demoNo01++; let L = [[0, 0.86, 0.66], [2, 0.86, 0.66], [1, 0.3, 0.5], [0, 0.26, 0.22]][demoNo01 % 4]; way01 = L[0]; fresh01 = [L[1], L[2]]; } clock01 = autoOn && demoNo01 % 4 === 0 ? 0 : T1; }
  roomBg(); hudTitle('手を取って教える', '1〜3 使う見方　← → 教える回数　↑↓ コップの置き場所の広さ　クリック 新しいコップの場所　N 別のお手本　A 自動　R はじめから　S 画像を保存'); drawChips(WAY01, way01, 30, 84);
  let w = width - 60, h = height - 164, wl = w * 0.58; bench01(30, 122, wl, h, T1); graph01(30 + wl + 16, 122, w - wl - 16, h); say('お手本は合成。ゆらぎの大きさは、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function cup01(x, y, s, col, a) { noStroke(); fill(70, 44, 24, 40 * (a || 1)); ellipse(x + 3, y + 5, s * 1.1, s); if (a) { fill(...col, 255 * a); ellipse(x, y, s, s); return; } limb([[x + s * 0.4, y], [x + s * 0.72, y]], s * 0.2, col); blob(x, y, s, s, col); fill(104, 62, 36); ellipse(x, y, s * 0.62, s * 0.62); }
function bench01(x, y, w, h, T1) {
  let k = Math.min((w - 20) / 1.6, (h - 44) / 1.06), ox = x + (w - 1.6 * k) / 2, oy = y + Math.max(6, (h - 1.3 * k) / 2), P = (p) => [ox + p[0] * k, oy + p[1] * k]; box01 = [ox, oy, 1.6 * k, k, k]; deskTop(ox, oy, 1.6 * k, k); let teaching = clock01 < T1, no = Math.min(many01 - 1, Math.floor(clock01 / 1.1)), u = teaching ? clampv((clock01 / 1.1 - no) * 1.12, 0, 1) : clampv((clock01 - T1) / 3.6, 0, 1), i = Math.round(u * NT01);
  let c = P(COAST01); noStroke(); fill(...PAPER); ellipse(c[0], c[1], 0.17 * k, 0.17 * k); noFill(); stroke(...COB); strokeWeight(3); ellipse(c[0], c[1], 0.13 * k, 0.13 * k); say('コースター', c[0], c[1] - 0.105 * k, COBD, 13, CENTER);
  for (let q = 0; q < (teaching ? no : many01); q++) { let D = demos01[q]; stroke(...NENDO[q % 6], teaching ? 190 : 80); strokeWeight(2.5); polyline(D.pts.map(P)); let a = P(D.cup); cup01(a[0], a[1], 0.05 * k, NENDO[q % 6], 0.6); }
  let pts = teaching ? demos01[no].pts : mimic01(fit01, fresh01, way01), cup = teaching ? demos01[no].cup : fresh01, hand = P(pts[i]), e = P(elbow01(pts[i])), b = P([0.8, 1.13]); stroke(...(teaching ? CLAY : COB)); strokeWeight(5); polyline(pts.slice(0, i + 1).map(P));
  let far = miss01(pts, cup), got = far[0] < 0.045, held = u > 0.42 && got, cp = P(cup); if (held && u < 0.9) cp = hand; else if (held) cp = P(pts[NT01]); if (!teaching) { noFill(); stroke(...MUST); strokeWeight(2.5); ellipse(P(cup)[0], P(cup)[1], 0.17 * k, 0.17 * k); } cup01(cp[0], cp[1], 0.1 * k, MUST);
  limb([[b[0], Math.min(b[1], y + h - 8)], e, hand], 0.05 * k, COB); blob(e[0], e[1], 0.075 * k, 0.075 * k, COB); blob(hand[0], hand[1], 0.07 * k, 0.07 * k, mixCol(COB, [255, 255, 255], 0.3)); blob(b[0], Math.min(b[1], y + h - 26), 0.2 * k, 0.13 * k, COB, 14);
  if (teaching) { limb([[hand[0] + 0.32 * k, oy + 1.08 * k], [hand[0] + 0.05 * k, hand[1] + 0.03 * k]], 0.055 * k, NENDO[0]); blob(hand[0] + 0.035 * k, hand[1] + 0.02 * k, 0.085 * k, 0.07 * k, mixCol(NENDO[0], [255, 240, 220], 0.4)); }
  let msg = teaching ? 'お手本 ' + (no + 1) + ' / ' + many01 : u < 0.42 ? '新しい場所のコップへ…' : !got ? 'コップがない！（ずれ ' + fmtN(far[0] * 100, 0) + ' cm）' : u < 0.97 ? 'つかめた' : far[1] < 0.045 ? 'コースターに置けた' : 'コースターから ' + fmtN(far[1] * 100, 0) + ' cm ずれた', bad = !teaching && u >= 0.42 && (!got || (u >= 0.97 && far[1] > 0.045)); bubble(msg, ox + 0.8 * k, oy + 0.93 * k, bad ? BADC : INK, bad ? [252, 222, 214] : PAPER, 16);
}
function graph01(x, y, w, h) {
  board(x, y, w, h, 'どちらから見ると、そろっている？'); let g = { x: x + 58, y: y + 70, w: w - 84, h: h * 0.42, x0: 0, x1: 1, y0: 0, y1: 0.18 }, r = fit01.map((s) => Math.sqrt(s.room.v)), c = fit01.map((s) => Math.sqrt(s.cup.v)), xs = rangeN(NT01 + 1).map((i) => i / NT01);
  noStroke(); fill(255, 255, 255, 18); rect(gX(g, 0.38), g.y, gX(g, 0.46) - gX(g, 0.38), g.h); rect(gX(g, 0.88), g.y, gX(g, 1) - gX(g, 0.88), g.h); plotAxes(g, '動きの中の時刻 →', 'ばらつき（m、標準偏差）', [0, 0.5, 1], [0, 0.05, 0.1, 0.15]); say('つかむ', gX(g, 0.42), g.y + 15, CHY, 13, CENTER); say('置く', gX(g, 0.94), g.y + 15, CHY, 13, CENTER); drawCurve(g, c, CHR, 3.5, xs); drawCurve(g, r, CHB, 3.5, xs); legend(x + 24, g.y + g.h + 54, [[CHR, 'コップから見た位置'], [CHB, '部屋から見た位置']]);
  let Y = g.y + g.h + 116; say('まぜるときの重み', x + 20, Y, CHALK, 14); let cw = g.w / NT01; for (let i = 0; i <= NT01; i++) { noStroke(); fill(...mixCol(CHB, CHR, share01(fit01[i]))); rect(g.x + (i - 0.5) * cw, Y + 10, cw + 0.8, 26); } say('赤 = コップを見る　青 = 部屋を見る', g.x, Y + 56, CHALKD, 13);
  let v = [fit01[Math.round(0.42 * NT01)], fit01[NT01]]; sayBox(wide01 < 0.005 ? 'コップをいつも同じ所に置いたので、2 本の線はぴったり同じ。どちらが大事だったのか、お手本からは決められない。' : 'つかむ所で、コップを見る重み ' + fmtN(share01(v[0]) * 100, 0) + ' %。置く所では ' + fmtN(share01(v[1]) * 100, 0) + ' %。間の所は、どちらもばらつく = どこを通ってもよい。', x + 20, Y + 84, w - 40, CHALK, 14); say('お手本 ' + many01 + ' 回　コップの置き場所 ±' + fmtN(wide01 * 100, 0) + ' cm', x + 20, y + h - 20, CHALKD, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way01 = c; autoOn = false; clock01 = Math.max(clock01, many01 * 1.1); } else if (box01 && inBox(mouseX, mouseY, box01)) { fresh01 = [clampv((mouseX - box01[0]) / box01[4], 0.1, 1.5), clampv((mouseY - box01[1]) / box01[4], 0.1, 0.9)]; autoOn = false; clock01 = many01 * 1.1; } return false; }
function keyPressed() {
  if (commonKey('kinesthetic', restart01)) return false; if (key >= '1' && key <= '3') { way01 = +key - 1; clock01 = many01 * 1.1; autoOn = false; return false; } if (key === RIGHT_ARROW) many01 = Math.min(12, many01 + 1); else if (key === LEFT_ARROW) many01 = Math.max(2, many01 - 1); else if (key === UP_ARROW) wide01 = Math.min(0.26, wide01 + 0.04); else if (key === DOWN_ARROW) wide01 = Math.max(0, wide01 - 0.04 < 0.03 ? 0 : wide01 - 0.04); else if (key === 'n' || key === 'N') seed01++; else return false; autoOn = false; teach01(); return false;
}

// やってみよう
// 1. 3（部屋だけ）で、コップを遠くにクリック。手はどこへ行く？
// 2. ↓ で置き場所の広さを 0 に。2 本の線はどうなる？ 新しい場所のコップはつかめる？
// 3. ← でお手本を 2 回に。何回あれば、安心してまかせられる？
// 4. 人に道具の使い方を教えるとき、「ここだけは大事」をどう伝える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let G = Math.round(0.42 * NT01), D = rangeN(8).map((s) => lessons01(s + 1, 6, 0.2)), F = D.map(study01), cup = [0.95, 0.7];
  check('植えた答えがもどる：つかむ所はコップから見た位置、置く所は部屋から見た位置', F.every((f) => f[G].cup.v < f[G].room.v / 10 && f[NT01].room.v < f[NT01].cup.v / 10)); check('まぜる重みは 0〜1 で、つかむ所で大きく、置く所で小さい', F.every((f) => f.every((s) => share01(s) >= 0 && share01(s) <= 1) && share01(f[G]) > 0.9 && share01(f[NT01]) < 0.1));
  check('両方をまぜれば、新しい場所のコップをつかみ、コースターに置ける', F.every((f) => { let m = miss01(mimic01(f, cup, 0), cup); return m[0] < 0.045 && m[1] < 0.045; })); check('部屋だけだとつかめず、コップだけだと置けない', F.every((f) => miss01(mimic01(f, cup, 2), cup)[0] > 0.2 && miss01(mimic01(f, cup, 1), cup)[1] > 0.2));
  let z = study01(lessons01(3, 6, 0)); check('コップをいつも同じ所に置くと、2 つの見方のばらつきは等しく、区別できない', z.every((s) => near(s.cup.v, s.room.v, 1e-12) && near(share01(s), 0.5, 1e-6)));
  let sh = D[0].map((q) => ({ cup: [q.cup[0] + 0.3, q.cup[1] - 0.2], pts: q.pts.map((p) => [p[0] + 0.3, p[1] - 0.2]) })), fs = study01(sh); check('机ごと動かしても、ばらつきは変わらない', fs.every((s, i) => near(s.cup.v, F[0][i].cup.v, 1e-9) && near(s.room.v, F[0][i].room.v, 1e-9)));
  check('お手本の順番を入れかえても、学ぶ動きは同じ', mimic01(study01(D[1].slice().reverse()), cup, 0).every((p, i) => { let q = mimic01(F[1], cup, 0)[i]; return near(p[0], q[0], 1e-9) && near(p[1], q[1], 1e-9); })); check('間の所のばらつきは、大事な所の 5 倍より大きい', F.every((f) => Math.sqrt(Math.min(f[40].room.v, f[40].cup.v)) > 5 * Math.sqrt(f[G].cup.v))); reportSelfTest();
}

// ==================================================
// ここから下は「画面の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function rangeN(n) { return Array.from({ length: n }, (_, i) => i); }            // 0, 1, …, n − 1
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function frameSec() { return Math.min(deltaTime || 16, 100) / 1000; }            // 前のコマからの秒（長くても 0.1 秒）
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
