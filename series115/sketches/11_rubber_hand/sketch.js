// ============================================
// 11 自分の体と感じる範囲 ─ 自分の手は台の下。見えているのは、となりに置いた作りものの手（ここでは木の手ぶくろ）。
// 2 つの手を同じときにやさしくなでると、見えている手が「自分の手」のように感じられることがある、という実験をもとにした模型。
// 脳が「見えた手と感じた手は、同じ 1 つの手（原因が 1 つ）か、別々か」を、位置と時間のずれから見積もる、と考える（ベイズの因果推論）。
// 1 つの手だと思うほど、自分の手の位置も、見えている手のほうへ引きよせられて感じられる。数字は、この教材で決めた模型。感じ方は人でちがう。
// ← → 2 つの手のはなれ方　↑↓ なでる時間のずれ　E 位置の感覚のばらつき　クリック 図の点をえらぶ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const SV11 = 1, SPS11 = [2, 4, 7];        // ★ 目で見た位置のばらつき [cm]、体で感じる位置のばらつき（3 通り）
const S011 = 14, PRIOR11 = 0.5;           // ★ 手がありそうな範囲の広さ [cm]、はじめに「1 つの手」と思う割合
const ST11 = 0.12, SW11 = 0.7;            // ★ 1 つの原因なら時間のずれはこのくらい [秒]、別々ならこのくらい広い
let gap11 = 10, lag11 = 0, sp11 = 1, tm11 = 0, clock11 = 0, img11 = null, imgKey11 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { gap11 = 10; lag11 = 0; sp11 = 1; tm11 = 0; clock11 = 0; }
function gauss11(x, s) { return Math.exp((-0.5 * x * x) / (s * s)) / (s * Math.sqrt(2 * Math.PI)); }
function one11(xv, xp, sv, sp, s0) { let a = sv * sv, b = sp * sp, c = s0 * s0, D = a * b + a * c + b * c; return Math.exp((-0.5 * ((xv - xp) ** 2 * c + xv * xv * b + xp * xp * a)) / D) / (2 * Math.PI * Math.sqrt(D)); }   // 1 つの手から 2 つの信号が来た、という見込み
function apart11(xv, xp, sv, sp, s0) { return gauss11(xv, Math.hypot(sv, s0)) * gauss11(xp, Math.hypot(sp, s0)); }                                     // 別々の手から来た、という見込み
function same11(gap, lag, sp, prior) {    // 「1 つの手」だと思う割合。2 つの手は、まん中（0）から左右に同じだけはなれている
  let xv = gap / 2, xp = -gap / 2, p = prior === undefined ? PRIOR11 : prior, a = p * one11(xv, xp, SV11, sp, S011) * gauss11(lag, ST11), b = (1 - p) * apart11(xv, xp, SV11, sp, S011) * gauss11(lag, SW11); return a / (a + b);
}
function feel11(gap, lag, sp) {           // 自分の手がどこにあると感じるか（2 つの見方の答えを、割合で混ぜる）
  let xv = gap / 2, xp = -gap / 2, wv = 1 / (SV11 * SV11), wp = 1 / (sp * sp), w0 = 1 / (S011 * S011), fuse = (xv * wv + xp * wp) / (wv + wp + w0), solo = (xp * wp) / (wp + w0), c = same11(gap, lag, sp); return c * fuse + (1 - c) * solo;
}

function draw() {
  let dt = frameDt(); tm11 += dt; if (autoOn) { clock11 += dt; let c = Math.floor(clock11 / 6) % 4, u = smooth01((clock11 % 6) / 1.5), A = [[10, 0], [10, 0.5], [24, 0], [5, 0.1]], p = A[(c + 3) % 4], q = A[c]; gap11 = clock11 < 6 ? 10 : p[0] + (q[0] - p[0]) * u; lag11 = clock11 < 6 ? 0 : p[1] + (q[1] - p[1]) * u; }
  let sp = SPS11[sp11], c = same11(gap11, lag11, sp), at = feel11(gap11, lag11, sp); houseBg(); hudTitle('自分の体と感じる範囲', '← → 手のはなれ方　↑↓ なでる時間のずれ　E 位置の感覚のばらつき　クリック 図の点をえらぶ　A 自動　R はじめから　S 画像を保存');
  // ---- 左：上から見た台
  let x = 40, y = 88, w = width * 0.56, h = height - 138, k = w / 52, mx = x + w * 0.5, X = (v) => mx + v * k, hy = y + h * 0.42; clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, [150, 104, 84], [104, 70, 76]); stroke(60, 44, 60, 70); strokeWeight(1.5); for (let i = 1; i < 10; i++) line(x, y + (h * i) / 10, x + w, y + (h * i) / 10); let xp = X(-gap11 / 2), xv = X(gap11 / 2), brush = (bx, ph, col) => { let s = Math.sin(2 * Math.PI * 0.6 * (tm11 - ph)), by = hy - 6 + 30 * s; stroke(...col); strokeWeight(7); line(bx + 10, by - 6, bx + 52, by - 74); stroke(255, 244, 220); strokeWeight(11); line(bx, by + 6, bx + 9, by - 6); };
    // ついたての下にかくれた、自分の手
    noStroke(); fill(...NIGHT, 90); rect(xp - w * 0.13, y + h * 0.13, w * 0.26, h * 0.62, 14); handIcon(xp, hy, 112, 0, [204, 160, 138], 0.1); fill(...DUSK, 120); rect(xp - w * 0.13, y + h * 0.13, w * 0.26, h * 0.62, 14); say('ついたての下：自分の手', xp, y + h * 0.13 + 24, INK, 13, CENTER); brush(xp, 0, TERRA);
    handIcon(xv, hy, 112, 0, [206, 176, 122], 0.1); stroke(130, 96, 62, 150); strokeWeight(1.5); for (let i = -2; i <= 2; i++) line(xv + i * 13, hy - 14, xv + i * 13, hy + 34); say('見えている木の手', xv, hy + 80, INK, 13, CENTER); brush(xv, lag11, GLASS);
    let py = y + h * 0.69; stroke(...LINEC); strokeWeight(2); line(x + 20, py, x + w - 20, py); let bell = (m, s, col) => { let pts = []; for (let i = -40; i <= 40; i++) { let v = m + (i / 40) * 4 * s; pts.push([clampv(X(v), x + 4, x + w - 4), py - 90 * Math.exp((-0.5 * (v - m) ** 2) / (s * s)) / Math.pow(s, 0.45)]); } noStroke(); fill(...col, 110); poly(pts); }; bell(-gap11 / 2, sp, TERRA); bell(gap11 / 2, SV11, GLASS); arrowTo(xp, py + 20, X(at), py + 20, OKC, 3); noStroke(); fill(...OKC); circle(X(at), py, 15); say('体で感じる位置（幅 = ばらつき）', x + 20, py + 46, TERRA, 13); say('目で見た位置', x + 250, py + 46, GLASS, 13); say('● 自分の手があると感じる所：' + fmtN(Math.abs(at + gap11 / 2), 1) + ' cm、見えている手のほうへ', x + 20, py + 70, OKC, 14);
    say('はなれ方 ' + fmtN(gap11, 0) + ' cm　なでる時間のずれ ' + fmtN(Math.abs(lag11), 2) + ' 秒', x + 20, y + h - 46, INK, 15); say('「1 つの手だ」と思う割合（模型）', x + 20, y + h - 20, DIMC, 13); hbar(x + 236, y + h - 32, w - 330, 14, c, DUSK); say(fmtN(c * 100, 0) + ' %', x + w - 20, y + h - 19, INK, 17, RIGHT); }); frameBox(x, y, w, h);
  // ---- 右：地図
  let rx = x + w + 66, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.38, x0: 0, x1: 30, y0: 0, y1: 0.6 }, nx = 30, ny = 24; plotAxes(g, '2 つの手のはなれ方 [cm]', 'なでる時間のずれ [秒]　色 = 1 つの手だと思う割合', [0, 10, 20, 30], [0, 0.2, 0.4, 0.6]); noStroke(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { let v = same11(((i + 0.5) / nx) * 30, ((j + 0.5) / ny) * 0.6, sp); fill(...(v > 0.5 ? mixCol(DUSK, GLASS, (v - 0.5) * 2) : mixCol([60, 50, 80], DUSK, v * 2))); rect(g.x + (i * g.w) / nx, g.y + g.h - ((j + 1) * g.h) / ny, g.w / nx + 0.6, g.h / ny + 0.6); } noFill(); stroke(...NIGHT); strokeWeight(6); circle(gX(g, gap11), gY(g, Math.abs(lag11)), 16); stroke(255); strokeWeight(3); circle(gX(g, gap11), gY(g, Math.abs(lag11)), 16);
  let g2 = { x: rx, y: g.y + g.h + 76, w: rw, h: height - g.y - g.h - 76 - 134, x0: 0, x1: 30, y0: 0, y1: 1 }, ds = []; for (let d = 0; d <= 30; d += 0.5) ds.push(d); plotAxes(g2, '2 つの手のはなれ方 [cm]', '1 つの手だと思う割合（いまの時間のずれ）', [0, 10, 20, 30], [0, 0.5, 1]); SPS11.forEach((s, i) => drawCurve(g2, ds.map((d) => same11(d, lag11, s)), [SKYB, DUSK, TERRA][i], i === sp11 ? 4 : 1.5, ds)); noStroke(); fill(...INK); circle(gX(g2, gap11), gY(g2, c), 12); say('体の感覚のばらつき：', rx, height - 66, DIMC, 13); SPS11.forEach((s, i) => say('━ ' + s + ' cm', rx + 132 + i * 72, height - 66, [SKYB, DUSK, TERRA][i], 13)); say('ばらつきが大きいほど、遠くの手も「自分の手」に入る', rx, height - 42, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let rx = 40 + width * 0.56 + 66, rw = width - rx - 40, gh = height * 0.38; if (mouseX > rx && mouseX < rx + rw && mouseY > 122 && mouseY < 122 + gh) { gap11 = ((mouseX - rx) / rw) * 30; lag11 = (1 - (mouseY - 122) / gh) * 0.6; autoOn = false; } return false; }
function mouseDragged() { return mousePressed(); }
function keyPressed() {
  if (commonKey('rubber_hand', restart11)) return false;
  if (key === LEFT_ARROW) gap11 = Math.max(0, Math.round(gap11) - 1); else if (key === RIGHT_ARROW) gap11 = Math.min(30, Math.round(gap11) + 1); else if (key === UP_ARROW) lag11 = Math.min(0.6, Math.round(lag11 * 20 + 1) / 20); else if (key === DOWN_ARROW) lag11 = Math.max(0, Math.round(lag11 * 20 - 1) / 20); else if (key === 'e' || key === 'E') sp11 = (sp11 + 1) % 3; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 時間のずれを 0 のまま、手をはなしていこう。どこで「1 つの手」が半分を切る？
// 2. はなれ方 10 cm で、↑ でなでる時間をずらそう。2 本の筆の動きを見くらべて
// 3. E で体の感覚のばらつきを変えよう。暗い所や、長く手を動かしていないときは、どれに近いだろう
// 4. ★ PRIOR11 を 0.05 にしよう。「まさか自分の手ではない」と強く思っていると、どうなる？
// 5. 仮想の世界で「自分の体」に感じてもらうには、手の動きの遅れを何秒より短くしたい？（この模型で）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ds = [], ls = []; for (let d = 0; d <= 60; d += 1) ds.push(d); for (let l = 0; l <= 1; l += 0.05) ls.push(l); let all = (f) => SPS11.every((s) => f(s)); check('「1 つの手」の割合は、いつも 0 と 1 のあいだ', all((s) => ds.every((d) => ls.every((l) => { let v = same11(d, l, s); return v > 0 && v < 1 || (v >= 0 && (d > 30 || l > 0.6)); }))) && same11(0, 0, 4) > 0.8);
  check('位置がはなれるほど、割合は下がる（まん中から左右に同じだけはなすとき）', all((s) => ds.every((d, i) => !i || same11(d, 0, s) < same11(ds[i - 1], 0, s)))); check('時間がずれるほど下がり、右と左、早いと遅いは同じ', all((s) => ls.every((l, i) => !i || same11(8, l, s) < same11(8, ls[i - 1], s)) && near(same11(8, 0.2, s), same11(8, -0.2, s), 1e-12) && near(same11(8, 0.2, s), same11(-8, 0.2, s), 1e-12)));
  let L = 0, a = 0, b = 0, h = 0.02; for (let s = -120; s < 120; s += h) { let p = gauss11(s, S011) * h; L += gauss11(3 - s, SV11) * gauss11(-2 - s, 4) * p; a += gauss11(3 - s, SV11) * p; b += gauss11(-2 - s, 4) * p; } check('見込みの式は、「手のありそうな場所」を細かく足し合わせた数値積分と合う', near(L / one11(3, -2, SV11, 4, S011), 1, 1e-6) && near((a * b) / apart11(3, -2, SV11, 4, S011), 1, 1e-6));
  check('感じる位置は、自分の手と見えている手のあいだ。1 つだと思うほど見えている手に近い', all((s) => [4, 10, 20].every((d) => { let v = feel11(d, 0, s); return v > -d / 2 && v < d / 2; })) && feel11(10, 0, 4) > feel11(10, 0.5, 4) + 1); check('はじめの思いこみが 0 なら割合は 0、1 なら 1', same11(5, 0, 4, 0) === 0 && same11(5, 0, 4, 1) === 1); check('体の感覚のばらつきが大きいほど、遠く（15 cm）の手も 1 つと思いやすい', same11(15, 0, 7) > same11(15, 0, 4) && same11(15, 0, 4) > same11(15, 0, 2)); reportSelfTest();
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
