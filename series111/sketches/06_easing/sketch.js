// ============================================
// 06 動き出しと止まり方 ─ 同じ時間に同じ距離を動いても、速さの変え方（イージング）で印象が変わる。6 つの柿が、同時に出て、同時に着く。
// 進み具合 s(u)（u = 0〜1）の傾きが速さ、そのまた傾きが加速度。どれも s(0) = 0、s(1) = 1 なので、向きつきの速さの平均はぴったり同じ。
// 5 と 6 は目的地を通りすぎて戻る。戻るぶん、実際に動いた道のりは 1 より長い。
// 印象の 3 つの棒は、動きの特徴から計算する、この教材で決めた模型。
// 1〜6 えらぶ　← → かかる時間　Z 残像　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const BACK06 = 1.70158;                  // ★ 5 の行きすぎの強さ（この値で約 10 % 行きすぎる）
const KS06 = 6, WS06 = 5 * Math.PI;      // ★ 6 のばね：弱まる速さと、ゆれの速さ
const ZN06 = 1 + Math.exp(-KS06);        // 6 を最後にぴったり 1 にするための割り算
const EASE06 = [                         // [名前, 進み具合 s(u), 速さ s'(u), 加速度 s''(u)]
  ['一定の速さ', (u) => u, () => 1, () => 0],
  ['ゆっくり動き出す', (u) => u * u * u, (u) => 3 * u * u, (u) => 6 * u],
  ['ゆっくり止まる', (u) => 1 - Math.pow(1 - u, 3), (u) => 3 * (1 - u) * (1 - u), (u) => -6 * (1 - u)],
  ['両方なめらか', (u) => u * u * u * (10 - 15 * u + 6 * u * u), (u) => 30 * u * u * (1 - u) * (1 - u), (u) => 60 * u * (1 - u) * (1 - 2 * u)],
  ['行きすぎて戻る', (u) => 1 + (BACK06 + 1) * Math.pow(u - 1, 3) + BACK06 * Math.pow(u - 1, 2), (u) => 3 * (BACK06 + 1) * (u - 1) * (u - 1) + 2 * BACK06 * (u - 1), (u) => 6 * (BACK06 + 1) * (u - 1) + 2 * BACK06],
  ['ばねのように', (u) => (1 - Math.exp(-KS06 * u) * (Math.cos(WS06 * u) + (KS06 / WS06) * Math.sin(WS06 * u))) / ZN06, (u) => (Math.exp(-KS06 * u) * (WS06 + (KS06 * KS06) / WS06) * Math.sin(WS06 * u)) / ZN06, (u) => (Math.exp(-KS06 * u) * (WS06 + (KS06 * KS06) / WS06) * (WS06 * Math.cos(WS06 * u) - KS06 * Math.sin(WS06 * u))) / ZN06],
];
const COL06 = [[110, 100, 92], KUWA, AIIRO, TATAMI, KAKI, [196, 146, 40]];
let sel06 = 3, dur06 = 1.6, ghost06 = true, clock06 = 0, tm06 = 0, feat06 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); feat06 = EASE06.map((_, i) => feature06(i)); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { sel06 = 3; dur06 = 1.6; ghost06 = true; clock06 = 0; tm06 = 0; }
function feature06(i) {                  // 動きの特徴：最高の速さ、その時刻、行きすぎ、道のり、はじめとおわりの速さ
  let [, s, v] = EASE06[i], n = 2000, pk = 0, at = 0, over = 0, way = 0, mean = 0; for (let k = 0; k < n; k++) { let u = (k + 0.5) / n, q = v(u); if (Math.abs(q) > pk + 1e-9) { pk = Math.abs(q); at = u; } over = Math.max(over, s(u) - 1); way += Math.abs(q) / n; mean += q / n; } return { pk, at, over, way, mean, v0: Math.abs(v(0)), v1: Math.abs(v(1)) };
}
function impress06(f) {                  // 印象の模型（0〜1）：[やわらかい, きびきび, 元気な]
  return [clampv(1 - 0.33 * (f.v0 + f.v1) - 0.6 * f.over, 0, 1), clampv(0.25 + 0.5 * (1 - f.at) + 0.1 * (f.pk - 1) - 0.4 * (f.v1 > 0.5 ? 0 : f.over), 0, 1), clampv(0.1 + 1.6 * f.over + 0.12 * (f.pk - 1), 0, 1)];
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm06 += dt; if (autoOn) { clock06 += dt; sel06 = Math.floor(clock06 / (dur06 + 0.9)) % 6; } let cyc = dur06 + 0.9, u = clampv(((tm06 % cyc) - 0.35) / dur06, 0, 1);
  yukaBg(); hudTitle('動き出しと止まり方', '1〜6 えらぶ　← → かかる時間　Z 残像　A 自動　R はじめから　S 画像を保存'); let x = 40, y = 90, w = width * 0.58, h = height - 138, rh = h / 6;
  EASE06.forEach((e, i) => {             // ---- 左：6 本の廊下
    let q = y + i * rh, on = i === sel06, x0 = x + 60, x1 = x + w * 0.72, X = (v) => x0 + v * (x1 - x0), by = q + rh * 0.8; clipBox(x, q + 3, w, rh - 6, 12, () => { gradBox(x, q + 3, w, rh - 6, on ? [255, 246, 224] : [246, 236, 214], on ? [236, 208, 160] : [230, 212, 176]); stroke(170, 130, 84, 80); strokeWeight(1); line(x, by - rh * 0.1, x + w, by - rh * 0.1); line(x, by + rh * 0.08, x + w, by + rh * 0.08); });
    if (on) { noFill(); stroke(...COL06[i]); strokeWeight(3); rect(x, q + 3, w, rh - 6, 12); } say((i + 1) + ' ' + e[0], x + 16, q + 26, on ? COL06[i] : INK, 15); stroke(...DIMC, 130); strokeWeight(2); line(X(0), by - 6, X(0), by + 8); line(X(1), by - 6, X(1), by + 8); let r = rh * 0.19;
    if (ghost06) for (let k = 0; k <= 14; k++) { let a = k / 14; if (a > u) break; noStroke(); fill(...COL06[i], on ? 90 : 48); ellipse(X(e[1](a)), by - r, r * 1.9, r * 1.8); } let s = e[1](u), v = e[2](u) / 6, sx = X(s), st = clampv(Math.abs(v) * 0.5, 0, 0.45); noStroke(); fill(60, 50, 50, 40); ellipse(sx, by + 1, r * 2.2, r * 0.5); push(); translate(sx, by - r); rotate(s * 7); fill(...mixCol(KAKI, [255, 210, 150], 0.1)); ellipse(0, 0, r * 2.1 * (1 + st * 0.3), r * 2); fill(...mixCol(TATAMI, INK, 0.2)); for (let k = 0; k < 4; k++) { push(); rotate((k * Math.PI) / 2); ellipse(r * 0.34, 0, r * 0.62, r * 0.3); pop(); } pop();
  });
  // ---- 右：位置・速さ・加速度
  let rx = x + w + 66, rw = width - rx - 40, gh = (height - 90 - 300) / 3, e = EASE06[sel06], us = [], ff = feat06[sel06]; for (let k = 0; k <= 200; k++) us.push(k / 200);
  [['進み具合 s', e[1], -0.05, 1.45], ['速さ（向きつき）', e[2], -4, 12], ['加速度', e[3], -40, 40]].forEach((p, k) => { let lo = p[2], hi = p[3]; if (k === 1) { hi = Math.max(3.4, ff.pk * 1.1); lo = sel06 > 3 ? -hi * 0.4 : -0.3; } if (k === 2) { hi = Math.max(8, ...us.map((a) => Math.abs(e[3](a)))) * 1.08; lo = -hi; } let g = { x: rx, y: 112 + k * (gh + 34), w: rw, h: gh, x0: 0, x1: 1, y0: lo, y1: hi }; plotAxes(g, '', p[0], [], [0, k === 0 ? 1 : +(hi / 1.1).toFixed(0)]); stroke(...LINEC); strokeWeight(1); line(rx, gY(g, 0), rx + rw, gY(g, 0)); if (k === 1) { stroke(...DIMC); drawingContext.setLineDash([5, 5]); line(rx, gY(g, 1), rx + rw, gY(g, 1)); drawingContext.setLineDash([]); say('平均はどれも 1', rx + rw - 6, gY(g, 1) - 5, DIMC, 12, RIGHT); } drawCurve(g, us.map(p[1]), COL06[sel06], 3, us); noStroke(); fill(...INK); ellipse(gX(g, u), gY(g, p[1](u)), 11, 11); });
  let q = 112 + 3 * (gh + 34) + 2, f = feat06[sel06], im = impress06(f); say('最高の速さ ' + fmtN(f.pk) + '（時刻 ' + fmtN(f.at) + '）　行きすぎ ' + fmtN(f.over * 100, 0) + ' %', rx, q, INK, 14); say('動いた道のり ' + fmtN(f.way) + '　はじめ・おわりの速さ ' + fmtN(f.v0, 1) + '・' + fmtN(f.v1, 1), rx, q + 22, INK, 14); say('印象（この教材で決めた模型）', rx, q + 50, DIMC, 13); ['やわらかい', 'きびきび', '元気な'].forEach((s, k) => { let yy = q + 72 + k * 24; say(s, rx, yy, INK, 14); hbar(rx + 90, yy - 11, rw - 90, 11, im[k], COL06[sel06]); }); say('かかる時間 ' + fmtN(dur06, 1) + ' 秒', x, height - 14, INK, 14); autoBadge(); drawSelfTest();
}
function mousePressed() { let i = Math.floor((mouseY - 90) / ((height - 138) / 6)); if (mouseX > 40 && mouseX < 40 + width * 0.58 && i >= 0 && i < 6) { sel06 = i; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('easing', restart06)) return false;
  if (key >= '1' && key <= '6') { sel06 = +key - 1; tm06 = 0; } else if (key === LEFT_ARROW) dur06 = Math.max(0.6, dur06 - 0.2); else if (key === RIGHT_ARROW) dur06 = Math.min(4, dur06 + 0.2); else if (key === 'z' || key === 'Z') ghost06 = !ghost06; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 残像の間隔を見よう。広い所と狭い所は、速さのグラフのどこにあたる？
// 2. 時間を 0.6 秒と 4 秒にすると、同じ形でも印象はどう変わる？
// 3. ★ BACK06 を 0 や 4 に変えると、行きすぎは何 % になる？
// 4. ドアが閉まる、知らせが出る、生きものがふり向く。それぞれ、どの動きを使いたい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let f = EASE06.map((_, i) => feature06(i)), F = EASE06; check('どの動きも、はじめは 0、おわりは 1', F.every((e) => near(e[1](0), 0, 1e-12) && near(e[1](1), 1, 1e-12)));
  check('向きつきの速さの平均は、どれも 1（同じ時間に同じ距離）', f.every((q) => near(q.mean, 1, 1e-4))); check('道のり（速さの大きさの平均）は 1〜4 で 1、行きすぎる 5・6 では 1 より長い', f.every((q, i) => (i < 4 ? near(q.way, 1, 1e-4) : q.way > 1.15)));
  let h = 1e-4, ok = [true, true]; for (let e of F) for (let k = 1; k < 50; k++) { let u = k / 50; if (!near((e[1](u + h) - e[1](u - h)) / (2 * h), e[2](u), 1e-3)) ok[0] = false; if (!near((e[2](u + h) - e[2](u - h)) / (2 * h), e[3](u), 1e-2)) ok[1] = false; } check('速さの式は、進み具合の傾きと一致（数値で微分してくらべる）', ok[0]); check('加速度の式は、速さの傾きと一致', ok[1]);
  let pk = f.map((q) => q.pk); check('最高の速さはちがう：一定 1、両方なめらか 1.875、片方だけ 3、ばねがいちばん速い', near(pk[0], 1, 1e-9) && near(pk[3], 1.875, 1e-3) && near(pk[1], 3, 0.01) && near(pk[2], 3, 0.01) && argMax(pk) === 5); check('行きすぎは 5 で約 10 %、6 で 25〜35 %、ほかは 0', near(f[4].over, 0.1, 0.002) && f[5].over > 0.25 && f[5].over < 0.35 && f.slice(0, 4).every((q) => q.over <= 1e-9)); reportSelfTest();
}

// ==================================================
// ここから下は「心地よさの道具」（中身は読まなくても OK。消さないでね）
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
function yukaBg() {                      // 縁側の床板と、斜めに入る日ざし
  background(...YUKA); let c = drawingContext; c.save();
  let g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,248,226,0.95)'); g.addColorStop(0.55, 'rgba(244,230,200,0.3)'); g.addColorStop(1, 'rgba(206,182,142,0.55)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(170,134,88,0.13)'; c.lineWidth = 1; for (let y = 46; y < height; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...KAKI); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：生きもの・庭・部屋
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function critter(x, y, s, col, o) {      // まるい生きもの。(x, y) = 足もと、s = 体の高さ。o = { look: 目の向き, blink: まばたき 0〜1, sq: つぶれ, open: 口, arm: [左, 右] の手の上がり }
  o = o || {}; let sq = o.sq || 0, w = s * 0.86 * (1 + sq * 0.5), h = s * (1 - sq), lx = clampv((o.look || [0, 0])[0], -1, 1), ly = clampv((o.look || [0, 0])[1], -1, 1), c = drawingContext, dk = mixCol(col, INK, 0.45), lt = mixCol(col, [255, 250, 236], 0.45);
  noStroke(); fill(60, 50, 60, 36); ellipse(x, y + s * 0.02, w * 1.15, s * 0.13);
  fill(...dk); ellipse(x - w * 0.24, y - s * 0.02, w * 0.26, s * 0.1); ellipse(x + w * 0.24, y - s * 0.02, w * 0.26, s * 0.1);
  for (let d of [-1, 1]) { let u = clampv((o.arm || [0, 0])[d < 0 ? 0 : 1], -1, 1.2); stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.1); line(x + d * w * 0.42, y - h * 0.42, x + d * w * (0.6 - 0.05 * u), y - h * (0.3 + 0.42 * u)); }
  let g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.3, y); g.addColorStop(0, css(lt)); g.addColorStop(1, css(col)); c.save(); c.fillStyle = g; c.beginPath();
  c.moveTo(x - w * 0.5, y - h * 0.28); c.bezierCurveTo(x - w * 0.52, y - h * 0.82, x - w * 0.3, y - h, x, y - h); c.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.52, y - h * 0.82, x + w * 0.5, y - h * 0.28); c.bezierCurveTo(x + w * 0.46, y + h * 0.03, x - w * 0.46, y + h * 0.03, x - w * 0.5, y - h * 0.28); c.fill(); c.restore();
  noStroke(); fill(255, 250, 238, 120); ellipse(x, y - h * 0.24, w * 0.56, h * 0.36);
  let ex = x + lx * w * 0.09, ey = y - h * (0.66 - ly * 0.05), b = 1 - clampv(o.blink || 0, 0, 0.92); fill(...INK); ellipse(ex - w * 0.16, ey, s * 0.075, s * 0.095 * b); ellipse(ex + w * 0.16, ey, s * 0.075, s * 0.095 * b);
  if (b > 0.5) { fill(255); ellipse(ex - w * 0.15, ey - s * 0.02, s * 0.024, s * 0.024); ellipse(ex + w * 0.17, ey - s * 0.02, s * 0.024, s * 0.024); }
  let m = clampv(o.open || 0, 0, 1); if (m > 0.05) { fill(...mixCol(KAKI, INK, 0.35)); ellipse(ex, ey + s * 0.13, s * (0.06 + 0.04 * m), s * 0.09 * m); } else { noFill(); stroke(...INK); strokeWeight(Math.max(1.2, s * 0.014)); line(ex - s * 0.022, ey + s * 0.125, ex + s * 0.022, ey + s * 0.125); }
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function hills(x, y, w, h, lit) {        // 庭のむこうの山と木（lit = 明るさ 0〜1）
  let k = (c) => mixCol([44, 52, 86], c, lit); gradBox(x, y, w, h, k([188, 214, 220]), k([246, 232, 200])); let c = drawingContext;
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css(k([[150, 178, 168], [126, 156, 112], [98, 128, 74]][q])); c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 40; i++) { let u = i / 40; c.lineTo(x + w * u, y + h * (0.52 + q * 0.15 - 0.1 * Math.sin(u * (5 + 3 * q) + q * 2.1) - 0.04 * Math.sin(u * 17 + q))); } c.lineTo(x + w, y + h); c.fill(); c.restore(); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKI : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
