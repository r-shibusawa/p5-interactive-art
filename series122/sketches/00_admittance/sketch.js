// ============================================
// 00 押すと動く ─ 人が押した力を読んで、ロボットが「どれくらいの速さで動くか」を決める。仮想の重さ m と、ねばり b のしくみ：m v' + b v = F
// 力を読んでから動きになるまでに 60 ミリ秒の遅れがある。重さを軽くしすぎると、手と遅れが追いかけ合ってふるえる。重くすると、落ちつくかわりに力がいる。
// 人の手は、行きたい所へ引くばねとダンパ（この教材で決めた模型）。1 ミリ秒きざみで、力を一定とみなして式をそのまま解いている。
// ← → 重さ　↑↓ ねばり　板をドラッグ　1〜3 見本　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const LATE00 = 0.06, HANDK00 = 250, HANDB00 = 28;   // ★ 遅れ（秒）、手のばね（N/m）、手のダンパ（N·s/m）
const SET00 = [[0.6, 12, '軽すぎ'], [4, 14, 'ちょうど'], [18, 40, '重い']];   // ★ [重さ kg, ねばり N·s/m, 名前]
const GOAL00 = 0.26, PUSH00 = 45;        // 2 つの印の位置（中央から ± m）、手の力の上限（N）
let mass00 = 0.6, visc00 = 12, grip00 = null, clock00 = 0, left00 = 0, hand00 = { x: -GOAL00, v: 0 }, held00 = false, log00 = [], toil00 = 0, box00 = null, k00 = 600;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { grip00 = gripNew(LATE00); grip00.x = -GOAL00; hand00 = { x: -GOAL00, v: 0 }; clock00 = 0; left00 = 0; log00 = []; toil00 = 0; held00 = false; [mass00, visc00] = SET00[0]; }

// ---- ずっと同じ力 F で押したときの速さ（式の答え）。行きつく速さは F / b、近づく時間の目安は m / b
function speed00(t, m, b, F) { return (F / b) * (1 - Math.exp((-b * t) / m)); }
function plan00(t) { let u = (t % 5) / 5, s = u < 0.5 ? smooth01(clampv(u / 0.24, 0, 1)) : 1 - smooth01(clampv((u - 0.5) / 0.24, 0, 1)); return GOAL00 * (2 * s - 1); }   // 手が行きたい所：2 つの印を行ったり来たり

function draw() {
  let dt = frameSec(), old = Math.floor(clock00 / 10); clock00 += dt; if (autoOn && Math.floor(clock00 / 10) !== old) [mass00, visc00] = SET00[Math.floor(clock00 / 10) % 3];
  left00 += dt; let want = held00 && box00 ? clampv((mouseX - box00[0] - box00[2] / 2) / k00, -0.42, 0.42) : plan00(clock00), n = 0;
  while (left00 >= GDT && n++ < 120) { left00 -= GDT; let v = clampv((want - hand00.x) / 0.05, -2.5, 2.5); hand00.v += (v - hand00.v) * 0.05; hand00.x += hand00.v * GDT; gripStep(grip00, mass00, visc00, HANDK00, HANDB00, hand00.x, hand00.v, 0, PUSH00); if (n % 8 === 0) { log00.push([grip00.x, hand00.x, grip00.f]); if (log00.length > 625) log00.shift(); } }
  toil00 += (Math.abs(grip00.f) - toil00) * Math.min(1, dt / 2.5);
  let h = height - 130; box00 = [30, 82, width * 0.6, h]; woodBg(); hudTitle('押すと動く', '← → 重さ　↑↓ ねばり　板をドラッグ　1〜3 見本　A 自動　R はじめから　S 画像を保存');
  clipBox(...box00, 10, scene00); side00(box00[0] + box00[2] + 20, 82, width - box00[2] - 80, h); say('手の模型と数字は、この教材で決めたもの', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene00() {
  let [x, y, w, h] = box00, fy = y + h * 0.86, ty = y + h * 0.6, cx = x + w / 2; k00 = w / 1.35; wallBg(box00, fy); let X = (m) => cx + m * k00, bx = X(grip00.x), pw = 0.2 * k00;
  noStroke(); fill(150, 112, 74); rect(x + w * 0.16, ty + 16, 16, fy - ty - 16); rect(x + w * 0.84 - 16, ty + 16, 16, fy - ty - 16); plank(x + w * 0.1, ty, w * 0.8, 18, BUNAL);
  for (let g of [-GOAL00, GOAL00]) { noStroke(); fill(...OUDO, 90); rect(X(g) - pw / 2, ty - 5, pw, 5); dashLine(X(g), ty - 8, X(g), ty - 130, OUDO, 2); say('印', X(g), ty - 136, OUDOD, 13, CENTER); }
  personSide(x + w * 0.09, fy, h * 0.58, bx - pw / 2 - 2, ty - 26, 1, 0.1 + 0.005 * Math.abs(grip00.f)); robotSide(x + w * 0.92, fy, h * 0.62, bx + pw * 0.18, ty - 44, -1);
  plank(bx - pw / 2, ty - 42, pw, 41); for (let i = 1; i < 5; i++) { noStroke(); fill(200, 176, 140); ellipse(bx - pw / 2 + ((i * 53 + clock00 * 30) % pw), ty - 3, 5, 3); }
  let F = grip00.f; if (Math.abs(F) > 1) arrowTo(bx, ty - 68, bx + F * 2.6, ty - 68, AKA, 5, 14); sayTag('人の力 ' + fmtN(F, 0) + ' N', bx, ty - 82, AKAD);
  let r = gripMargin(mass00, visc00, HANDK00, HANDB00), ok = r.T > LATE00; sayTag(ok ? '落ちつく組み合わせ' : 'ふるえる組み合わせ', x + w / 2, y + 48, ok ? TETSUD : AKAD); if (held00) say('手を行きたい所へ。板は遅れてついてくる', x + 16, y + h - 14, INK, 13);
}
function side00(x, y, w, h) {
  let r = gripMargin(mass00, visc00, HANDK00, HANDB00); sheet(x, y, w, h, '一定の力 10 N で押しつづけると'); let g = { x: x + 48, y: y + 54, w: w - 70, h: h * 0.24, x0: 0, x1: 2, y0: 0, y1: 1.5 }, ts = rangeN(121).map((i) => i / 60);
  plotAxes(g, '時間（秒）', '速さ（m/秒）', [0, 0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5]); SET00.forEach((q, i) => drawCurve(g, ts.map((t) => speed00(t, q[0], q[1], 10)), [...LINEC], 2, ts)); drawCurve(g, ts.map((t) => speed00(t, mass00, visc00, 10)), TETSU, 4, ts); dashLine(g.x, gY(g, 10 / visc00), g.x + g.w, gY(g, 10 / visc00), OUDO, 2);
  say('行きつく速さ F / b = ' + fmtN(10 / visc00) + '　目安の時間 m / b = ' + fmtN(mass00 / visc00) + ' 秒', x + 16, g.y + g.h + 54, INK, 13);
  let yy = g.y + g.h + 86, G = { x: x + 48, y: yy, w: w - 70, h: h * 0.21, x0: 0, x1: 5, y0: -0.45, y1: 0.45 }; plotAxes(G, '', '最近 5 秒の位置（m）', [], [-0.26, 0, 0.26]); let off = 625 - log00.length, xs = log00.map((_, i) => (i + off) * 0.008); drawCurve(G, log00.map((q) => q[1]), AKA, 1.5, xs); drawCurve(G, log00.map((q) => q[0]), TETSU, 3, xs); say('赤 = 手の行きたい所　青 = 板', x + w - 16, yy - 8, DIMC, 12, RIGHT);
  yy = G.y + G.h + 30; say('人の力の平均', x + 16, yy, INK, 14); hbar(x + 112, yy - 11, w - 190, 12, toil00 / PUSH00, AKA); say(fmtN(toil00, 0) + ' N', x + w - 16, yy, INK, 14, RIGHT);
  yy += 28; say('遅れ ' + fmtN(LATE00 * 1000, 0) + ' ミリ秒 ' + (r.T > LATE00 ? '＜' : '＞') + ' がまんできる遅れ ' + fmtN(r.T * 1000, 0) + ' ミリ秒', x + 16, yy, r.T > LATE00 ? TETSUD : AKAD, 14);
  yy += 44; drawKnob('mass', x + 20, yy, w - 40, Math.log(mass00), Math.log(0.3), Math.log(25), '仮想の重さ m', fmtN(mass00, 1) + ' kg'); drawKnob('visc', x + 20, yy + 48, w - 40, visc00, 5, 60, 'ねばり b', fmtN(visc00, 0) + ' N·s/m');
}
function mousePressed() { if (knobGrab()) { autoOn = false; mouseDragged(); return false; } if (box00 && inBox(mouseX, mouseY, box00)) { held00 = true; autoOn = false; } return false; }
function mouseDragged() { if (knobHeld === 'mass') mass00 = Math.exp(knobValue('mass')); if (knobHeld === 'visc') visc00 = knobValue('visc'); return false; }
function mouseReleased() { held00 = false; knobHeld = null; }
function keyPressed() {
  if (commonKey('admittance', restart00)) return false; if (key >= '1' && key <= '3') { [mass00, visc00] = SET00[+key - 1]; autoOn = false; return false; }
  if (key === RIGHT_ARROW) mass00 = Math.min(25, mass00 * 1.25); else if (key === LEFT_ARROW) mass00 = Math.max(0.3, mass00 / 1.25); else if (key === UP_ARROW) visc00 = Math.min(60, visc00 + 3); else if (key === DOWN_ARROW) visc00 = Math.max(5, visc00 - 3); else return false; autoOn = false; return false;
}

// やってみよう
// 1. A で止めて ← で軽くしていこう。何 kg でふるえはじめる？「がまんできる遅れ」と見くらべよう
// 2. 軽いまま、↑ でねばりを上げると？ 力の平均はどうなる？
// 3. LATE00 を 0.02 にすると、どこまで軽くできる？
// 4. ゆっくり正確に置く仕事と、早く運ぶ仕事。重さとねばりは、それぞれどうしたい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let still = (m, b, F, n) => { let s = gripNew(GDT); s.buf[0] = F; for (let i = 0; i < n; i++) { gripStep(s, m, b, 0, 0, 0, 0, F - s.buf[s.i]); } return s; };
  check('一定の力なら、速さは式の答え (F/b)(1 − e^(−bt/m)) と同じ', [[0.6, 12], [4, 14], [18, 40]].every(([m, b]) => [100, 400, 1500].every((n) => near(still(m, b, 10, n).v, speed00(n * GDT, m, b, 10), 1e-9))));
  check('行きつく速さは F / b。力が 2 倍なら 2 倍', near(still(2, 20, 10, 4000).v, 0.5, 1e-6) && near(still(2, 20, 20, 4000).v, 1, 1e-6));
  let grow = (m, b, T) => { let s = gripNew(T), a = 0, c = 0; s.x = 0.1; for (let i = 0; i < 9000; i++) { gripStep(s, m, b, HANDK00, HANDB00, 0, 0); let q = Math.abs(s.x) + 0.05 * Math.abs(s.v); if (i > 2700 && i < 4000) a = Math.max(a, q); if (i > 7600) c = Math.max(c, q); } return c / a; };
  let sets = [[0.6, 12], [2, 10], [4, 14], [18, 40]]; check('遅れが、式の上限の 0.8 倍ならふるえは消える', sets.every(([m, b]) => grow(m, b, 0.8 * gripMargin(m, b, HANDK00, HANDB00).T) < 1)); check('1.2 倍なら、ふるえが育つ', sets.every(([m, b]) => grow(m, b, 1.2 * gripMargin(m, b, HANDK00, HANDB00).T) > 1));
  check('上限を決める速さ w で、行って返る波の大きさは 1', sets.every(([m, b]) => { let w = gripMargin(m, b, HANDK00, HANDB00).w; return near(Math.hypot(HANDK00, w * HANDB00) / (w * Math.hypot(w * m, b)), 1, 1e-9); }));
  let ms = [0.3, 0.6, 1, 2, 4, 8, 16]; check('この手では、軽いほど、がまんできる遅れが短い', ms.every((m, i) => !i || gripMargin(m, 12, HANDK00, HANDB00).T > gripMargin(ms[i - 1], 12, HANDK00, HANDB00).T)); check('見本：軽すぎはふるえ、ほかの 2 つは落ちつく', SET00.every((q, i) => (gripMargin(q[0], q[1], HANDK00, HANDB00).T < LATE00) === (i === 0)));
  let need = (m, b) => { let s = gripNew(0.02), q = 0; s.x = plan00(0); for (let i = 0; i < 5000; i++) { let t = i * GDT; gripStep(s, m, b, HANDK00, HANDB00, plan00(t), (plan00(t + 1e-4) - plan00(t)) / 1e-4); q += Math.abs(s.f); } return q / 5000; };
  check('同じ動きでも、重くねばるほど、いる力が大きい', need(18, 40) > 1.3 * need(4, 14)); reportSelfTest();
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
// ---- 人の手とロボットのつなぎ目：m v' + b v = F(t − T)、F = K (xd − x) + B (vd − v)。力がロボットの動きになるまでに、遅れ T がある
const GDT = 0.001;                       // 1 きざみ 1 ミリ秒。1 きざみの間は力を一定とみなして、式をそのまま解く。遅れはきざみの整数倍
function gripNew(T) { return { x: 0, v: 0, f: 0, i: 0, buf: new Float64Array(Math.max(1, Math.round(T / GDT))) }; }
function gripStep(s, m, b, K, B, xd, vd, more, lim) {   // more = ロボットが足す小さな力、lim = 力の上限
  let old = s.buf[s.i], f = K * (xd - s.x) + B * (vd - s.v); if (lim) f = clampv(f, -lim, lim); s.f = f; s.buf[s.i] = f; s.i = (s.i + 1) % s.buf.length;
  let e = Math.exp((-b * GDT) / m), vs = (old + (more || 0)) / b, d = s.v - vs; s.x += vs * GDT + (d * (1 - e) * m) / b; s.v = vs + d * e;
}
function gripMargin(m, b, K, B) {        // ふるえずにがまんできる遅れの上限（秒）。行って返る波の大きさが 1 になる速さ w はただ 1 つ：m² w⁴ + (b² − B²) w² − K² = 0
  let p = b * b - B * B, w = Math.sqrt((-p + Math.sqrt(p * p + 4 * m * m * K * K)) / (2 * m * m)); return { w, T: (Math.PI / 2 + Math.atan2(w * B, K) - Math.atan2(w * m, b)) / w };
}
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
