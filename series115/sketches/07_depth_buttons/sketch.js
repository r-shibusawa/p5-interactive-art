// ============================================
// 07 空中のボタン ─ 空中に浮かぶボタンには、カチッという手ごたえがない。指の深さだけで「押した」を決めると、ふるえのせいで何度も押したことになる。
// 工夫：押したと決める深さ（オン）と、もどったと決める深さ（オフ）を分ける（ヒステリシス）。すき間が、ふるえの幅（いちばん上から下まで）より大きければ、ふるえだけで 2 回押したことにはならない。
// すき間を広げすぎると、浅くもどってすぐ押す「連打」が 1 回に数えられてしまう。
// 指の動きは合成：押すつもり 24 回（うち連打 4 組）と、かすっただけ 6 回。深さやふるえは、この教材で決めた数。
// ← → オンの深さ　↑↓ すき間　J ふるえ　N 別の指　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const HZ07 = 90;                          // 深さをはかる回数 [回/秒]
const PLAN07 = { press: 24, graze: 6 };
let on07 = 16, gap07 = 0, jit07 = 6, seed07 = 1, sig07 = null, ev07 = [], cur07 = null, sweep07 = [], tm07 = 0, clock07 = 0, puff07 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { on07 = 16; gap07 = 0; jit07 = 6; seed07 = 1; tm07 = 0; clock07 = 0; make07(); }
function make07() { sig07 = finger07(seed07, jit07); judge07(); }
function judge07() { ev07 = fires07(sig07.z, on07, on07 - gap07); cur07 = score07(sig07, ev07); sweep07 = []; for (let g = 0; g <= 16; g++) sweep07.push(score07(sig07, fires07(sig07.z, on07, on07 - g))); }
function finger07(seed, jit) {            // 合成の指：深さ z [mm]（0 = ボタンの面、＋ = 押しこんだ深さ）と、押すつもりの時間
  rngPush(700 + seed); let order = [], z = [], want = [], push7 = (d, back, hold, ok) => { let from = z.length ? z[z.length - 1] : -18, n1 = Math.round(HZ07 * 0.24), n2 = Math.round(HZ07 * hold), n3 = Math.round(HZ07 * 0.24), a = z.length; for (let i = 1; i <= n1; i++) z.push(from + (d - from) * smooth01(i / n1)); for (let i = 0; i < n2; i++) z.push(d + 0.6 * Math.sin(i * 0.2)); for (let i = 1; i <= n3; i++) z.push(d + (back - d) * smooth01(i / n3)); want.push({ a, b: z.length, ok }); };
  for (let i = 0; i < 16; i++) order.push('p'); for (let i = 0; i < 4; i++) order.push('d'); for (let i = 0; i < PLAN07.graze; i++) order.push('g'); for (let i = order.length - 1; i > 0; i--) { let j = rndInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  for (let o of order) { for (let i = 0; i < HZ07 * 0.35; i++) z.push(-18); if (o === 'p') push7(rndRange(18, 34), -18, rndRange(0.1, 0.35), true); else if (o === 'g') push7(rndRange(3, 10), -18, 0.12, false); else { push7(rndRange(24, 34), rndRange(3, 5.5), 0.12, true); push7(rndRange(24, 34), -18, 0.12, true); } } for (let i = 0; i < HZ07 * 0.35; i++) z.push(-18);
  let raw = z.slice(); z = z.map((v) => v + (rnd() - 0.5) * jit); rngPop(); return { z, raw, want };   // ふるえは −jit/2 〜 +jit/2（上から下までの幅が jit）
}
function fires07(z, on, off) { let down = false, o = []; z.forEach((v, i) => { if (!down && v >= on) { down = true; o.push(i); } else if (down && v < off) down = false; }); return o; }   // オン以上で「押した」、オフより浅くなったら「もどった」
function score07(s, ev) {                 // 正しく 1 回・2 回以上・のがした・かすっただけで反応
  let r = { good: 0, twice: 0, miss: 0, wrong: 0 }; for (let w of s.want) { let n = ev.filter((i) => i >= w.a && i < w.b).length; if (!w.ok) r.wrong += n > 0 ? 1 : 0; else if (n === 0) r.miss++; else if (n === 1) r.good++; else r.twice++; } return r;
}

function draw() {
  let dt = frameDt(); tm07 += dt; if (autoOn) { let a = Math.floor(clock07 / 7); clock07 += dt; let b = Math.floor(clock07 / 7); if (a !== b) { let p = [[16, 0, 6], [16, 7, 6], [16, 13, 6], [8, 7, 6], [16, 7, 12], [16, 0, 0]][b % 6]; on07 = p[0]; gap07 = p[1]; jit07 = p[2]; make07(); } }
  let N = sig07.z.length, i0 = Math.floor(tm07 * HZ07) % N, zn = sig07.z[i0], down = false; for (let i = Math.max(0, i0 - 200); i <= i0; i++) { if (!down && sig07.z[i] >= on07) down = true; else if (down && sig07.z[i] < on07 - gap07) down = false; } let hitN = ev07.filter((e) => e <= i0).length, since = Math.min(...ev07.map((e) => (i0 - e) / HZ07).filter((v) => v >= 0), 9);
  houseBg(); hudTitle('空中のボタン', '← → オンの深さ ' + on07 + ' mm　↑↓ すき間 ' + gap07 + ' mm　J ふるえの幅 ' + jit07 + ' mm　N 別の指　A 自動　R はじめから　S 画像を保存');
  // ---- 左上：横から見た、空中のボタンと指
  let x = 40, y = 88, w = width * 0.5, h = (height - 130) * 0.52, bx = x + w * 0.42, mm = (w * 0.34) / 40, by = y + h * 0.5; clipBox(x, y, w, h, 16, () => {
    glassHouse(x, y, w, h, 0.78); let lit = down ? 1 : 0; softDot(bx, by, h * 0.5, down ? GLASS : DUSK, down ? 0.75 : 0.3); noStroke(); fill(...DUSK, 90); rect(bx, by - h * 0.27, on07 * mm, h * 0.54); if (gap07 > 0) { fill(...MOSS, 110); rect(bx + (on07 - gap07) * mm, by - h * 0.27, gap07 * mm, h * 0.54); }
    stroke(...(down ? GLASS : INK)); strokeWeight(4); fill(...(down ? GLASS : DUSK), 120); push(); translate(bx + clampv(zn, 0, 40) * mm * 0.0, by); ellipse(0, 0, 26, h * 0.54); pop(); stroke(...BADC); strokeWeight(2.5); line(bx + on07 * mm, by - h * 0.3, bx + on07 * mm, by + h * 0.3); say('オン', bx + on07 * mm, by - h * 0.33, BADC, 13, CENTER); if (gap07 > 0) { stroke(...MOSS); strokeWeight(2.5); line(bx + (on07 - gap07) * mm, by - h * 0.3, bx + (on07 - gap07) * mm, by + h * 0.3); say('オフ', bx + (on07 - gap07) * mm, by + h * 0.36, INK, 13, CENTER); }
    let fx = bx + zn * mm; stroke(232, 186, 156); strokeWeight(26); line(fx - 14, by, fx - 92, by + 10); strokeWeight(56); line(fx - 150, by + 26, fx - 300, by + 60); strokeWeight(22); line(fx - 110, by + 34, fx - 70, by + 48); noStroke(); fill(255, 224, 200); ellipse(fx - 8, by - 2, 14, 16);
    if (since < 0.5) { noFill(); stroke(...GLASS, 255 * (1 - 2 * since)); strokeWeight(4); circle(bx, by, h * (0.4 + since)); } potPlant(x + w * 0.9, y + h * 0.95, h * 0.6, hitN % 3, 0); noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 12, 250, 32, 9); say('深さ ' + fmtN(zn, 0) + ' mm　' + (down ? '押されている' : '離れている') + '　' + hitN + ' 回', x + 26, y + 33, down ? GLASS : INK, 14); }); frameBox(x, y, w, h);
  // ---- 左下：深さの記録（いまの前後 4 秒）
  let gy = y + h + 44, g = { x: x + 40, y: gy, w: w - 40, h: height - gy - 78, x0: tm07 - 3, x1: tm07 + 1.6, y0: 42, y1: -22 }, j0 = i0 - 3 * HZ07, pts = []; g.x0 = -3; g.x1 = 1.6; plotAxes(g, '時間 [秒]（白い線が、いま）', '指の深さ [mm]（下ほど深い）', [-3, -2, -1, 0, 1], [-20, 0, 20, 40]);
  clipBox(g.x, g.y, g.w, g.h, 6, () => { for (let q of sig07.want) if (q.b > j0 && q.a < i0 + 1.6 * HZ07) { noStroke(); fill(...(q.ok ? MOSS : BADC), 60); let a = gX(g, (q.a - i0) / HZ07), b = gX(g, (q.b - i0) / HZ07); rect(a, g.y, b - a, g.h); } for (let i = Math.max(0, j0); i < Math.min(N, i0 + 1.6 * HZ07); i++) pts.push([gX(g, (i - i0) / HZ07), gY(g, sig07.z[i])]); stroke(...INK); strokeWeight(1.8); polyline(pts); stroke(...BADC); strokeWeight(2); line(g.x, gY(g, on07), g.x + g.w, gY(g, on07)); stroke(...MOSS); line(g.x, gY(g, on07 - gap07), g.x + g.w, gY(g, on07 - gap07)); for (let e of ev07) if (e > j0 && e < i0 + 1.6 * HZ07) { noStroke(); fill(...GLASS); circle(gX(g, (e - i0) / HZ07), gY(g, sig07.z[e]), 12); } stroke(255); strokeWeight(1.5); line(gX(g, 0), g.y, gX(g, 0), g.y + g.h); });
  say('緑の帯 = 押すつもり　赤の帯 = かすっただけ　● = 反応', x + 40, height - 24, DIMC, 13);
  // ---- 右：結果と、すき間を変えたときの成績
  let rx = x + w + 48, rw = width - rx - 40, yy = 108; say('押すつもりの 24 回と、かすった 6 回の結果', rx, yy, INK, 16); [['ちょうど 1 回', cur07.good, 24, MOSS], ['2 回以上になった', cur07.twice, 24, BADC], ['反応しなかった', cur07.miss, 24, DUSK], ['かすっただけで反応', cur07.wrong, 6, TERRA]].forEach((q, i) => { say(q[0], rx, yy + 32 + i * 40, DIMC, 14); say(q[1] + ' / ' + q[2], rx + rw, yy + 32 + i * 40, INK, 15, RIGHT); hbar(rx, yy + 40 + i * 40, rw, 9, q[1] / q[2], q[3]); });
  let g2 = { x: rx + 24, y: yy + 226, w: rw - 24, h: Math.max(90, height - yy - 226 - 116), x0: 0, x1: 16, y0: 0, y1: 24 }; plotAxes(g2, 'すき間 [mm]', '回数（24 回のうち）', [0, 4, 8, 12, 16], [0, 12, 24]); [['good', MOSS], ['twice', BADC], ['miss', DUSK]].forEach((q) => drawCurve(g2, sweep07.map((r) => r[q[0]]), q[1], 3)); stroke(...GLASS); strokeWeight(1.5); dashed(true); if (jit07 <= 16) line(gX(g2, jit07), g2.y, gX(g2, jit07), g2.y + g2.h); dashed(false); say('ふるえの幅', gX(g2, jit07) + 5, g2.y + g2.h / 2, GLASS, 12); noStroke(); for (let q of [['good', MOSS], ['twice', BADC], ['miss', DUSK]]) { fill(...q[1]); circle(gX(g2, gap07), gY(g2, cur07[q[0]]), 11); }
  let bk = cur07.twice > 0 ? 'ふるえで、2 回以上になっている。すき間を広げよう。' : cur07.miss > 2 ? 'もどりきらない連打をのがしている。すき間が広すぎる。' : cur07.wrong > 1 ? 'かすっただけで反応する。オンが浅すぎる。' : 'すき間がふるえの幅より大きく、連打も数えられている。'; sayBox(bk, rx, height - 62, rw, cur07.good >= 22 && cur07.wrong <= 1 ? MOSS : TERRA, 14); autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('depth_buttons', restart07)) return false;
  if (key === LEFT_ARROW) on07 = Math.max(4, on07 - 1); else if (key === RIGHT_ARROW) on07 = Math.min(30, on07 + 1); else if (key === UP_ARROW) gap07 = Math.min(16, gap07 + 1); else if (key === DOWN_ARROW) gap07 = Math.max(0, gap07 - 1); else if (key === 'j' || key === 'J') jit07 = [0, 3, 6, 9, 12][([0, 3, 6, 9, 12].indexOf(jit07) + 1) % 5]; else if (key === 'n' || key === 'N') seed07++; else return false;
  autoOn = false; if (key === 'j' || key === 'J' || key === 'n' || key === 'N') make07(); else judge07(); return false;
}

// やってみよう
// 1. すき間 0 で「2 回以上」は何回？ 1 mm ずつ広げて、0 回になる所をさがそう。ふるえの幅とくらべると？
// 2. すき間を 16 mm まで広げよう。どんな押し方をのがしている？（左下の図を見る）
// 3. オンを浅くすると、かすっただけで反応する。深くすると？
// 4. ★ 手ごたえのかわりに、押した瞬間に何を返す？（光・音・ボタンの動き。いま光っているのはどこ？）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(77); let safe = true, dbl = 0; for (let t = 0; t < 60; t++) { let on = rndRange(5, 25), jit = rndRange(1, 10), gap = jit * rndRange(1.001, 1.6), z = [], top = on + rndRange(-jit, jit) * 0.6; for (let i = 0; i < 400; i++) z.push(Math.min(top, -20 + i * 0.25) + (rnd() - 0.5) * jit); let n = fires07(z, on, on - gap).length; if (n > 1) safe = false; dbl += fires07(z, on, on).length > 1 ? 1 : 0; } rngPop();
  check('すき間がふるえの幅（上から下まで）より大きければ、1 回の押しで 2 回反応しない（60 通り）', safe); check('すき間 0 では、同じ指で 2 回以上反応することがよくある', dbl > 20);
  let q = finger07(3, 0), s0 = score07(q, fires07(q.z, 16, 16)); check('ふるえがなければ、すき間 0 でも 24 回とも 1 回ずつ。かすっただけでは反応しない', s0.good === 24 && s0.twice === 0 && s0.miss === 0 && s0.wrong === 0); let s = finger07(3, 6), r = (g) => score07(s, fires07(s.z, 16, 16 - g)); check('ふるえ 6 mm：すき間 0 では 2 回以上が出て、7 mm なら 24 回とも正しい', r(0).twice >= 3 && r(7).good === 24 && r(7).twice === 0);
  check('すき間が広すぎると、連打の 2 回目をのがす（4 組）', r(16).miss === 4 && r(16).good === 20); let sums = [0, 4, 9, 16].every((g) => { let c = r(g); return c.good + c.twice + c.miss === PLAN07.press && c.wrong <= PLAN07.graze; }); check('結果の合計は、いつも 24 回', sums && s.want.filter((v) => v.ok).length === 24 && s.want.length === 30);
  let sh = s.z.map((v) => v + 5); check('指の深さとしきい値を同じだけずらしても、反応は同じ', JSON.stringify(fires07(sh, 21, 14)) === JSON.stringify(fires07(s.z, 16, 9))); reportSelfTest();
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
