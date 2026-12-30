// ============================================
// 13 速さを合わせる ─ ロボットが板を送り、人がみがく。人の速さは、慣れると上がり、つかれると下がり、休むともどる。
// 決まった速さで送ると、板がたまって人がせかされる。人の速さをはかって追いかけると合うが、追いかけ方が強すぎると、行ったり来たりゆれる。
// 「人が取ってから、次を 1 枚だけ出す」決まりを足すと、どんなにばらついても、待っている板は 1 枚をこえない。
// はかった時間は、速さを合わせるためだけに使い、成績や監視に使わない。画面も、仕事が終わると記録を消す。慣れとつかれは、この教材で決めた模型。
// 1〜3 送り方　← → 追いかける強さ　B 休む　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const WAY13 = ['決まった速さ', '速さを追う', '追う + 取ってから次'], BASE13 = 5, LEARN13 = 0.5, TIRE13 = 0.011, ROOM13 = 1.05;   // ★ 慣れたあとの 1 枚の秒、はじめの遅さ、つかれのたまり方、少しだけゆっくり送る倍率
let way13 = 0, gain13 = 0.3, sim13 = null, clock13 = 0, turn13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { way13 = 0; gain13 = 0.3; clock13 = 0; turn13 = 0; fresh13(); }
function fresh13() { seedRng(131); sim13 = open13(way13, gain13, 0.08); }

// ---- 模型
function need13(n, tired) { return BASE13 * (1 + LEARN13 * Math.exp(-n / 10)) * (1 + 0.6 * tired); }   // n 枚目にかかる秒（ばらつきなし）
function chase13(p, c, g) { return p + g * (ROOM13 * c - p); }                                             // 送る間かくを、はかった時間に近づける
function open13(way, g, noise) { return { way, g, noise, t: 0, gap: BASE13, next: 0, pile: 0, sent: 0, taken: 0, done: 0, end: -1, begin: 0, cur: 0, tired: 0, rest: 0, idle: 0, rec: [], max: 0 }; }
function tick13(s, dt) {
  s.t += dt; if (s.rest > 0) { s.rest -= dt; s.tired *= Math.exp(-dt / 12); } let ready = s.way !== 2 || s.pile === 0; if (s.t >= s.next && ready && s.rest <= 0 && s.pile < 12) { s.pile++; s.sent++; s.next = s.t + s.gap; s.max = Math.max(s.max, s.pile); }
  if (s.end < 0 && s.pile > 0 && s.rest <= 0) { s.pile--; s.taken++; s.begin = s.t; s.cur = need13(s.done, s.tired) * Math.exp(s.noise * randn()); s.end = s.t + s.cur; } else if (s.end < 0) s.idle += s.rest > 0 ? 0 : dt;
  if (s.end >= 0 && s.t >= s.end) { s.done++; s.tired = Math.min(1, s.tired + TIRE13 * (s.pile > 3 ? 1.6 : 1)); if (s.way > 0) s.gap = Math.max(1, chase13(s.gap, s.cur, s.g)); s.rec.push([s.cur, s.gap, s.pile]); if (s.rec.length > 60) s.rec.shift(); s.end = -1; }
}

function draw() {
  let dt = frameSec(); clock13 += dt; if (autoOn) { let k = Math.floor(clock13 / 16) % 3; if (k !== turn13) { turn13 = k; way13 = k; fresh13(); } if (sim13.tired > 0.62 && sim13.rest <= 0) sim13.rest = 12; } let left = dt * 7; while (left > 1e-9) { let d = Math.min(0.05, left); tick13(sim13, d); left -= d; }
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('速さを合わせる', '1〜3 送り方　← → 追いかける強さ　B 休む　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene13(b)); side13(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('慣れとつかれは、この教材で決めた模型。はかった時間は、成績に使わない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene13(b) {
  let [x, y, w, h] = b, s = sim13, fy = y + h * 0.86, ty = y + h * 0.58, L = x + w * 0.38, R = x + w * 0.8; wallBg(b, fy); noStroke(); fill(214, 226, 234); rect(x + w * 0.36, y + 40, w * 0.28, h * 0.24, 6); stroke(...CHALK); strokeWeight(6); line(x + w * 0.5, y + 40, x + w * 0.5, y + 40 + h * 0.24); line(x + w * 0.36, y + 40 + h * 0.12, x + w * 0.64, y + 40 + h * 0.12); noStroke();
  fill(92, 98, 106); rect(L, ty, R - L, 12, 6); for (let i = 0; i < 8; i++) { fill(130, 138, 146); ellipse(L + 14 + (i * (R - L - 28)) / 7, ty + 6, 9, 9); } fill(120, 100, 82); rect(L + 26, ty + 12, 10, fy - ty - 12); rect(R - 36, ty + 12, 10, fy - ty - 12); rect(x + w * 0.16, ty + 14, 12, fy - ty - 14); rect(x + w * 0.35, ty + 14, 12, fy - ty - 14); plank(x + w * 0.14, ty, w * 0.24, 15, BUNAL);
  let pw = w * 0.085; for (let i = 0; i < s.pile; i++) { let col = Math.floor(i / 6), px = L + 12 + col * (pw + 10); plank(px, ty - 15 * ((i % 6) + 1), pw, 13, i > 2 ? [226, 158, 120] : BUNA); } let u = clampv(1 - (s.next - s.t) / Math.max(0.1, s.gap), 0, 1), wait = s.way === 2 && s.pile > 0, hx = R - 20 - (u > 0.8 && !wait ? ((u - 0.8) / 0.2) * w * 0.16 : 0); if (!wait && s.rest <= 0) plank(hx - pw / 2, ty - 26, pw, 13, BUNA); robotSide(x + w * 0.89, fy, h * 0.56, hx, ty - 32, -1, wait ? 0 : 1);
  if (s.rest > 0) { fill(...BUNAD); rect(x + w * 0.06, y + h * 0.74, 90, 9, 3); rect(x + w * 0.06 + 6, y + h * 0.74, 7, h * 0.12); rect(x + w * 0.06 + 76, y + h * 0.74, 7, h * 0.12); personSide(x + w * 0.09, fy, h * 0.5, x + w * 0.15, y + h * 0.56 + 4 * Math.sin(clock13 * 2), 1, 0.02); fill(...CHALK); rect(x + w * 0.145, y + h * 0.53 + 4 * Math.sin(clock13 * 2), 15, 15, 3); sayTag('ひとやすみ', x + w * 0.1, y + h * 0.33, OKC); } else { let on = s.end >= 0, q = on ? Math.sin((clock13 * 30) / Math.max(2, s.cur)) * w * 0.045 : 0; if (on) plank(x + w * 0.2, ty - 14, w * 0.12, 14, BUNA); personSide(x + w * 0.1, fy, h * 0.52, x + w * 0.26 + q, ty - 24, 1, 0.12 + 0.18 * s.tired); fill(...BUNAD); if (on) rect(x + w * 0.26 + q - 16, ty - 22, 32, 9, 3); if (s.pile > 3) sayTag('板がたまっていく…', x + w * 0.12, y + h * 0.3, AKAD); else if (!on) sayTag('次を待っている', x + w * 0.12, y + h * 0.3, DIMC); }
  for (let i = 0; i < Math.min(18, s.done % 19); i++) plank(x + 14 + (i % 3) * 34, fy - 9 - Math.floor(i / 3) * 9, 32, 8, BUNAL); say('みがいた板 ' + s.done + ' 枚', x + 16, y + 28, INK, 14); say('待っている板 ' + s.pile + ' 枚', (L + R) / 2, ty + 40, s.pile > 3 ? AKAD : INK, 14, CENTER); if (wait) sayTag('取ってもらうまで、待とう', x + w * 0.84, y + h * 0.26, TETSUD); drawChips(WAY13, way13, x + 14, y + h - 40);
}
function side13(x, y, w, h) {
  let s = sim13, g = { x: x + 40, y: y + 56, w: w - 58, h: h * 0.29, x0: 0, x1: 60, y0: 0, y1: 12 }, off = 60 - s.rec.length, xs = s.rec.map((_, i) => i + off); sheet(x, y, w, h, '人の 1 枚の時間と、送る間かく'); plotAxes(g, '最近の 60 枚', '秒', [], [0, 4, 8, 12]); noStroke(); s.rec.forEach((r, i) => { fill(...AKA, 200); ellipse(gX(g, xs[i]), gY(g, r[0]), 6, 6); }); drawCurve(g, s.rec.map((r) => r[1]), TETSU, 3.5, xs); say('赤い点 = 人　青い線 = ロボットが送る間かく', g.x, g.y + g.h + 20, DIMC, 12);
  let yy = g.y + g.h + 62; say('待っている板の数', x + 16, yy, INK, 14); let W = w - 36; s.rec.forEach((r, i) => { noStroke(); fill(...(r[2] > 3 ? AKA : r[2] > 1 ? OUDO : [150, 190, 160])); let H = 3 + r[2] * 4; rect(x + 18 + ((i + off) / 60) * W, yy + 62 - H, W / 60 - 1, H); }); yy += 88; [['慣れ', 1 - Math.exp(-s.done / 10), TETSU], ['つかれ', s.tired, AKA]].forEach((r, i) => { say(r[0], x + 16, yy + i * 26, INK, 13); hbar(x + 76, yy + i * 26 - 11, w - 150, 12, r[1], r[2]); say(fmtN(r[1] * 100, 0) + ' %', x + w - 16, yy + i * 26, INK, 13, RIGHT); });
  yy += 76; drawKnob('gain', x + 20, yy, w - 40, gain13, 0.05, 1.9, '追いかける強さ g', fmtN(gain13)); sayBox(way13 === 0 ? '決まった速さでは、つまみは効かない。人のほうが、機械に合わせている。' : gain13 > 1 ? '1 をこえると、行きすぎてもどる、をくり返す。' : '1 以下なら、行きすぎずに近づく。小さいほど、たまたまの速い 1 枚におどろかない。', x + 16, yy + 32, w - 32, way13 > 0 && gain13 > 1 ? AKAD : DIMC, 13); say('記録は、R か送り方を変えると消える', x + 16, y + h - 16, DIMC, 12);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way13 = c; fresh13(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'gain') sim13.g = gain13 = Math.round(knobValue('gain') * 20) / 20; return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('shared-pace', restart13)) return false; if (key >= '1' && key <= '3') { way13 = +key - 1; fresh13(); } else if (key === 'b' || key === 'B') sim13.rest = 12; else if (key === RIGHT_ARROW) sim13.g = gain13 = Math.min(1.9, gain13 + 0.1); else if (key === LEFT_ARROW) sim13.g = gain13 = Math.max(0.05, gain13 - 0.1); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1（決まった速さ）で、はじめの板のたまり方と、つかれてからのたまり方を見よう
// 2. 2 で g を 1.6 にすると、青い線はどう動く？ 0.1 では？
// 3. 3 では、板は 1 枚しか待たない。かわりに、人が待つことはある？
// 4. はかった時間を、店長が見たいと言ったら？ 何のためなら、だれが決めたら、よい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let c = 7, path = (g, p) => { let a = [p]; for (let i = 0; i < 60; i++) a.push(chase13(a[a.length - 1], c, g)); return a; }, aim = ROOM13 * c, G = [0.1, 0.3, 0.7, 1]; check('強さが 1 以下なら、行きすぎずに近づく', G.every((g) => [3, 12].every((p) => path(g, p).every((v, i, a) => !i || ((v - aim) * (a[i - 1] - aim) >= -1e-12 && Math.abs(v - aim) <= Math.abs(a[i - 1] - aim) + 1e-12))))); check('最後は、人の時間の 1.05 倍に落ちつく', G.every((g) => near(path(g, 3)[60], aim, 0.02))); check('1 をこえると、右へ左へゆれる', path(1.6, 3).slice(0, 8).every((v, i, a) => !i || (v - aim) * (a[i - 1] - aim) < 0)); check('遅い側から始めれば、人より速く送ることはない', G.every((g) => path(g, 12).every((v) => v >= c)));
  let run = (way, g, noise, T, s0) => { rngPush(s0); let s = open13(way, g, noise), ok = true; for (let i = 0; i < T / 0.05; i++) { tick13(s, 0.05); if (s.sent !== s.taken + s.pile || (way === 2 && s.sent > s.taken + 1)) ok = false; } rngPop(); return { s, ok }; }; check('取ってから次、なら、ばらついても待つ板は 1 枚まで', [1, 2, 3].every((k) => { let r = run(2, 0.3, 0.3, 500, k); return r.ok && r.s.max === 1; })); check('決まった速さでは、板がたまる', run(0, 0.3, 0.08, 500, 1).s.max >= 8); check('追いかけると、たまり方がへる', run(1, 0.3, 0.08, 500, 1).s.max < run(0, 0.3, 0.08, 500, 1).s.max); check('慣れると速くなり、つかれるとおそくなる', need13(0, 0) > need13(20, 0) && need13(20, 0.5) > need13(20, 0)); check('送った板 = 取った板 + 待つ板（いつでも）', [0, 1, 2].every((w) => run(w, 0.5, 0.2, 300, 4).ok)); reportSelfTest();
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
