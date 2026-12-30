// ============================================
// 01 机を 2 人で運ぶ ─ 上から見た工房。人とロボットが机の両はしを持って、作業台のあいだを通す。
// 2 人の力を分けて見る：机を動かす「運ぶ力」と、机を引っぱり合う（押し合う）だけの「内力」。内力は机を動かさないのに、腕はつかれる。
// 分け方は 1 つではない。ここでは、つかむ 2 点を結ぶ線の上でつり合う組を内力、残り（いちばん小さい組）を運ぶ力とする。
// ばねで予定の場所へ引く持ち手は、この教材で決めた模型。机は剛体、4 次ルンゲ–クッタ法、きざみ 1/240 秒。
// 1〜3 役割　← → 動きだしのずれ　↑↓ ロボットの受け持ち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const ROLE01 = [['人が先に行く', 0.35, 0.3], ['半分ずつ', 0, 0.5], ['ロボットが先に行く', -0.35, 0.75]];   // ★ [名前, ロボットの遅れ（秒）, ロボットの受け持ち]
const HALF01 = 0.85, HEFT01 = 20, SPIN01 = 6, AIR01 = 4, KP01 = 300, KD01 = 120, DT01 = 1 / 240, TOUR01 = 10;   // ★ 机の半分の長さ、重さ、回りにくさ、空気のねばり、持ち手のばねとダンパ、片道の秒
let role01 = 0, lag01 = 0.35, share01 = 0.3, desk01 = null, time01 = 0, left01 = 0, clock01 = 0, log01 = [], now01 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { clock01 = 0; pick01(0); }
function pick01(k) { role01 = k; [, lag01, share01] = ROLE01[k]; fresh01(); }
function fresh01() { time01 = 0; left01 = 0; let p = plan01(0); desk01 = [p[0], p[1], p[2], 0, 0, 0]; log01 = []; now01 = pull01(desk01, 0, lag01, share01); }

// ---- 予定の道：机のまん中と向き。行って、少し休んで、帰る
function plan01(t) {
  let q = ((t % (2 * TOUR01 + 4)) + 2 * TOUR01 + 4) % (2 * TOUR01 + 4), a = q < TOUR01 ? q / TOUR01 : q < TOUR01 + 2 ? 1 : q < 2 * TOUR01 + 2 ? 1 - (q - TOUR01 - 2) / TOUR01 : 0, u = a * a * a * (10 - 15 * a + 6 * a * a);
  let b = smooth01((u - 0.2) / 0.6), turn = Math.sin(Math.PI * clampv((u - 0.1) / 0.8, 0, 1)); return [1.5 + 5 * u, 3.9 - 2.8 * b, -0.95 * turn * turn];
}
function ends01(p) { let c = HALF01 * Math.cos(p[2]), s = HALF01 * Math.sin(p[2]); return [[p[0] - c, p[1] - s], [p[0] + c, p[1] + s]]; }   // 両はし：0 = 人、1 = ロボット
function endVel01(d) { let c = HALF01 * Math.cos(d[2]) * d[5], s = HALF01 * Math.sin(d[2]) * d[5]; return [[d[3] + s, d[4] - c], [d[3] - s, d[4] + c]]; }
function pull01(d, t, lag, share) {      // 2 人の力。それぞれ、自分の時計で見た予定の場所へ引く
  let e = ends01(d), v = endVel01(d); return [0, 1].map((i) => { let T = Math.max(0, i ? t - Math.max(0, lag) : t + Math.min(0, lag)), g = ends01(plan01(T))[i], g2 = ends01(plan01(T + 0.01))[i], w = 2 * (i ? share : 1 - share); return [w * (KP01 * (g[0] - e[i][0]) + KD01 * ((g2[0] - g[0]) / 0.01 - v[i][0])), w * (KP01 * (g[1] - e[i][1]) + KD01 * ((g2[1] - g[1]) / 0.01 - v[i][1]))]; });
}
function split01(f, th) {                // 力を分ける：stretch = 引っぱり合い（正なら引く、負なら押す）、carry = 運ぶ力
  let c = Math.cos(th), s = Math.sin(th), q = ((f[1][0] - f[0][0]) * c + (f[1][1] - f[0][1]) * s) / 2; return { stretch: q, inner: [[-q * c, -q * s], [q * c, q * s]], carry: [[f[0][0] + q * c, f[0][1] + q * s], [f[1][0] - q * c, f[1][1] - q * s]] };
}
function net01(f, th) { let c = HALF01 * Math.cos(th), s = HALF01 * Math.sin(th); return [f[0][0] + f[1][0], f[0][1] + f[1][1], c * (f[1][1] - f[0][1]) - s * (f[1][0] - f[0][0])]; }   // 机ぜんたいを動かす力と、回す力
function rate01(d, t, lag, share) { let n = net01(pull01(d, t, lag, share), d[2]); return [d[3], d[4], d[5], (n[0] - AIR01 * d[3]) / HEFT01, (n[1] - AIR01 * d[4]) / HEFT01, (n[2] - AIR01 * d[5]) / SPIN01]; }
function step01(d, t, lag, share) { let h = DT01, add = (k, a) => d.map((v, i) => v + a * k[i]), a = rate01(d, t, lag, share), b = rate01(add(a, h / 2), t + h / 2, lag, share), c = rate01(add(b, h / 2), t + h / 2, lag, share), e = rate01(add(c, h), t + h, lag, share); return d.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + e[i])); }

function draw() {
  let dt = frameSec(); clock01 += dt; if (autoOn) { let k = Math.floor(clock01 / 12) % 3; if (k !== role01) pick01(k); } left01 += dt; let n = 0; while (left01 >= DT01 && n++ < 40) { left01 -= DT01; desk01 = step01(desk01, time01, lag01, share01); time01 += DT01; if (n % 4 === 0) { let f = pull01(desk01, time01, lag01, share01), s = split01(f, desk01[2]), m = (q) => Math.hypot(q[0], q[1]); log01.push([m(s.carry[0]), m(s.carry[1]), s.stretch]); if (log01.length > 600) log01.shift(); } }
  now01 = pull01(desk01, time01, lag01, share01); let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('机を 2 人で運ぶ', '1〜3 役割　← → 動きだしのずれ　↑↓ ロボットの受け持ち　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene01(b)); side01(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('持ち手と役割は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene01(b) {
  let v = fitView(b, 8.2, 5.4), s = split01(now01, desk01[2]), e = ends01(desk01), th = desk01[2]; noStroke(); fill(246, 236, 218); rect(...b); stroke(226, 210, 184); strokeWeight(1); for (let i = Math.floor(unX(v, b[0])); i <= unX(v, b[0] + b[2]); i++) line(mX(v, i), b[1], mX(v, i), b[1] + b[3]);
  for (let q of [[0.7, 0.5, 2.6, 1.15], [4.7, 3.7, 2.8, 1.2]]) { plank(mX(v, q[0]), mY(v, q[1]), q[2] * v.k, q[3] * v.k, BUNA); say('作業台', mX(v, q[0] + q[2] / 2), mY(v, q[1] + q[3] / 2) + 5, INK, 13, CENTER); }
  noFill(); stroke(...OUDO, 190); strokeWeight(2); drawingContext.setLineDash([4, 7]); beginShape(); for (let i = 0; i <= 60; i++) { let p = plan01((i / 60) * TOUR01); vertex(mX(v, p[0]), mY(v, p[1])); } endShape(); drawingContext.setLineDash([]);
  personTop(mX(v, e[0][0] - 0.32 * Math.cos(th)), mY(v, e[0][1] - 0.32 * Math.sin(th)), th, 0.52 * v.k); robotTop(mX(v, e[1][0] + 0.34 * Math.cos(th)), mY(v, e[1][1] + 0.34 * Math.sin(th)), th + Math.PI, 0.5 * v.k);
  push(); translate(mX(v, desk01[0]), mY(v, desk01[1])); rotate(th); plank(-HALF01 * v.k, -0.36 * v.k, 2 * HALF01 * v.k, 0.72 * v.k, [214, 176, 124]); let q = clampv(s.stretch / 60, -1, 1); if (Math.abs(q) > 0.04) { let L = 0.55 * v.k * Math.abs(q); for (let k of [-1, 1]) if (q > 0) arrowTo(k * 8, 0, k * (8 + L), 0, OUDOD, 5, 13); else arrowTo(k * (8 + L), 0, k * 8, 0, OUDOD, 5, 13); } pop();
  [AKA, TETSU].forEach((c, i) => { let x = mX(v, e[i][0]), y = mY(v, e[i][1]), f = s.carry[i]; arrowTo(x, y, x + f[0] * 0.9, y + f[1] * 0.9, c, 5, 14); }); sayTag((s.stretch > 0 ? '引っぱり合い ' : '押し合い ') + fmtN(Math.abs(s.stretch), 0) + ' N', mX(v, desk01[0]), mY(v, desk01[1]) - 0.5 * v.k, OUDOD);
  drawChips(ROLE01.map((r) => r[0]), role01, b[0] + 14, b[1] + b[3] - 42);
}
function side01(x, y, w, h) {
  sheet(x, y, w, h, '机を動かす力と、むだな力'); let s = split01(now01, desk01[2]), rows = [['人の運ぶ力', Math.hypot(...s.carry[0]), AKA], ['ロボットの運ぶ力', Math.hypot(...s.carry[1]), TETSU], ['内力（引く・押す）', Math.abs(s.stretch), OUDO]];
  rows.forEach((r, i) => { let Y = y + 54 + i * 26; say(r[0], x + 16, Y, INK, 13); hbar(x + 142, Y - 11, w - 212, 12, r[1] / 70, r[2]); say(fmtN(r[1], 0) + ' N', x + w - 16, Y, INK, 13, RIGHT); });
  let g = { x: x + 46, y: y + 160, w: w - 66, h: h * 0.33, x0: 0, x1: 10, y0: -90, y1: 90 }, off = 600 - log01.length, xs = log01.map((_, i) => (i + off) / 60); plotAxes(g, '最近 10 秒', '力（N）', [], [-60, -30, 0, 30, 60]); dashLine(g.x, gY(g, 0), g.x + g.w, gY(g, 0), LINEC, 1.5); drawCurve(g, log01.map((q) => q[0]), AKA, 2, xs); drawCurve(g, log01.map((q) => q[1]), TETSU, 2, xs); drawCurve(g, log01.map((q) => q[2]), OUDO, 3.5, xs); say('黄土：正 = 引く、負 = 押す', g.x, g.y + g.h + 20, OUDOD, 12);
  let yy = g.y + g.h + 66; drawKnob('lag', x + 20, yy, w - 40, lag01, -0.6, 0.6, '動きだしのずれ', Math.abs(lag01) < 0.025 ? 'ぴったり' : (lag01 > 0 ? 'ロボットが ' : '人が ') + fmtN(Math.abs(lag01)) + ' 秒おそい'); drawKnob('share', x + 20, yy + 50, w - 40, share01, 0.1, 0.9, 'ロボットの受け持ち', fmtN(share01 * 100, 0) + ' %');
  sayBox('内力 × 机の動き = 0。両はしの間の長さは変わらないので、内力はどれだけ強くても机に仕事をしない。ずれを 0、受け持ちを半分にすると、ほとんど消える。', x + 16, yy + 84, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { pick01(c); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'lag') lag01 = knobValue('lag'); if (knobHeld === 'share') share01 = knobValue('share'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('co-carry', restart01)) return false; if (key >= '1' && key <= '3') { pick01(+key - 1); autoOn = false; return false; }
  if (key === RIGHT_ARROW) lag01 = clampv(lag01 + 0.05, -0.6, 0.6); else if (key === LEFT_ARROW) lag01 = clampv(lag01 - 0.05, -0.6, 0.6); else if (key === UP_ARROW) share01 = clampv(share01 + 0.05, 0.1, 0.9); else if (key === DOWN_ARROW) share01 = clampv(share01 - 0.05, 0.1, 0.9); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 2（半分ずつ）で、← → を押してずれを作ろう。机が引っぱられるのは、どちらがおそいとき？ 帰り道では？
// 2. ずれが 0 でも、受け持ちを 90 % にすると内力が残る。なぜ？
// 3. 家で机を運ぶとき、声をかけ合うのは何のため？ ロボットなら、何で伝える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(1221); let S = rangeN(60).map(() => ({ f: [[60 * randn(), 60 * randn()], [60 * randn(), 60 * randn()]], th: rndRange(-3, 3), v: [randn(), randn(), randn()] })); rngPop();
  let dotp = (a, b) => a[0][0] * b[0][0] + a[0][1] * b[0][1] + a[1][0] * b[1][0] + a[1][1] * b[1][1];
  check('運ぶ力 + 内力 = もとの力', S.every((q) => { let s = split01(q.f, q.th); return [0, 1].every((i) => [0, 1].every((j) => near(s.carry[i][j] + s.inner[i][j], q.f[i][j], 1e-9))); })); check('2 つは直交する（混ざらない）', S.every((q) => { let s = split01(q.f, q.th); return near(dotp(s.carry, s.inner), 0, 1e-7); }));
  check('内力は、押す力も回す力も合計 0', S.every((q) => net01(split01(q.f, q.th).inner, q.th).every((v) => near(v, 0, 1e-9)))); check('内力は、机がどう動いても仕事をしない', S.every((q) => near(dotp(split01(q.f, q.th).inner, endVel01([0, 0, q.th, ...q.v])), 0, 1e-8)));
  let run = (lag, share) => { let d = [...plan01(0), 0, 0, 0], a = 0, far = 0; for (let i = 0; i < 2400; i++) { d = step01(d, i * DT01, lag, share); let s = split01(pull01(d, (i + 1) * DT01, lag, share), d[2]), p = plan01((i + 1) * DT01); a = Math.max(a, Math.abs(s.stretch)); far = Math.max(far, Math.hypot(d[0] - p[0], d[1] - p[1])); } return { a, far, d }; };
  let even = run(0, 0.5), late = run(0.35, 0.5); check('同じ予定・半分ずつなら、内力はほとんどない', even.a < 1); check('動きだしがずれると、内力が生まれる', late.a > 15 * even.a && late.a > 10); check('それでも机は予定の場所に着く', even.far < 0.15 && Math.hypot(even.d[0] - 6.5, even.d[1] - 1.1) < 0.05);
  let whole = (d) => 0.5 * HEFT01 * (d[3] * d[3] + d[4] * d[4]) + 0.5 * SPIN01 * d[5] * d[5], d = [...plan01(3), 0.4, -0.2, 0.3], E = whole(d), W = 0, p0 = null; for (let i = 0; i <= 480; i++) { let t = 3 + i * DT01, n = net01(pull01(d, t, 0.2, 0.4), d[2]), p = n[0] * d[3] + n[1] * d[4] + n[2] * d[5] - AIR01 * (d[3] * d[3] + d[4] * d[4] + d[5] * d[5]); if (p0 !== null) W += ((p + p0) / 2) * DT01; p0 = p; if (i < 480) d = step01(d, t, 0.2, 0.4); }
  check('した仕事の合計 = 動きのエネルギーの変化', near(whole(d) - E, W, 0.01)); reportSelfTest();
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
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 上から見る床：v = { x, y, k }。(x, y) = 床の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 床（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function personTop(x, y, th, s, col) {   // 人を上から：肩（エプロンの赤）と頭。明るい三角が前。s = 肩はば（画素）
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); ellipse(4, 5, s * 0.62, s * 1.06); fill(...(col || AKA)); ellipse(0, 0, s * 0.56, s); fill(86, 62, 50); ellipse(0, 0, s * 0.46, s * 0.44); fill(255, 238, 212); triangle(s * 0.42, 0, s * 0.2, -s * 0.12, s * 0.2, s * 0.12); pop();
}
function robotTop(x, y, th, s, lit) {    // ロボットを上から：四角い台と、前の灯り
  push(); translate(x, y); rotate(th); noStroke(); fill(90, 60, 30, 40); rect(-s * 0.42, -s * 0.42, s, s, s * 0.16); fill(...TETSUD); rect(-s * 0.5, -s * 0.5, s, s, s * 0.16); fill(...TETSU); rect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.12); fill(...TETSUL); ellipse(0, 0, s * 0.42, s * 0.42); fill(...(lit === 0 ? [120, 130, 140] : OUDO)); rect(s * 0.28, -s * 0.2, s * 0.12, s * 0.4, 3); pop();
}
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
