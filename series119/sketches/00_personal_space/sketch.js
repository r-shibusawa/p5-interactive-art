// ============================================
// 00 人のまわりの見えない輪 ─ 人のそばには「入られると落ちつかない」広がりがある。まるではなく、前に長いたまご形の地図として描く。
// 地図の形は、この教材で決めた模型。歩く速さで前へ伸び、向きといっしょに回る。同じ 1.5 m でも、前と後ろで不快さの値がちがう。
// H の輪は、ホールが『かくれた次元』（1966）で書いた区分（およそ 0.45・1.2・3.6 m）。限られた人々の観察で、どこの人にも当てはまる物差しではない。
// ← → 歩く速さ　↑↓ 前の長さ　H ホールの輪　ロボットをドラッグ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const HALL00 = [[0.45, '0.45 m'], [1.2, '1.2 m'], [3.6, '3.6 m']];   // ホールの区分（本によって丸め方が少しちがう）
let pace00 = 0, long00 = 1.6, hall00 = false, clock00 = 0, walker00 = null, bot00 = null, held00 = false, view00 = null, box00 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { pace00 = 0; long00 = 1.6; hall00 = false; clock00 = 0; held00 = false; walker00 = { x: 6, y: 4.8, th: 0, gait: 0 }; bot00 = { x: 7.5, y: 4.8, th: Math.PI, a: 0 }; }

// ---- 模型：前の長さ = もとの長さ + 0.7 × 速さ。1 なら、まんまるの山
function stretch00(spd, base) { return base + 0.7 * spd; }
function level00(L, ff, a) {             // 不快さがちょうど L になる線の上の点（人から見た向き a の所）。[前, 横]（m）
  let R = SIG0 * Math.sqrt(-2 * Math.log(L)), c = Math.cos(a); return [R * c * (c > 0 ? ff : 1), R * Math.sin(a)];
}

function draw() {
  let dt = frameSec(), w = walker00; clock00 += dt;
  if (autoOn) { let q = Math.floor(clock00 / 7) % 4; pace00 += clampv([0, 0.7, 1.4, 0.7][q] - pace00, -dt, dt); hall00 = Math.floor(clock00 / 14) % 2 === 1; }
  w.gait += pace00 * dt * 6.5; if (pace00 > 0.02) { let a = Math.atan2(4.3 - w.y, 6.1 - w.x), far = Math.hypot(w.x - 6.1, w.y - 4.3), want = far > 2.2 ? a : w.th + 0.5; w.th += clampv(angDiff(want, w.th), -0.7 * dt, 0.7 * dt); } else w.th += 0.35 * Math.sin(clock00 * 0.5) * dt;
  w.x += pace00 * dt * Math.cos(w.th); w.y += pace00 * dt * Math.sin(w.th);
  if (autoOn && !held00) { let b = bot00; b.a += 0.45 * dt; let gx = w.x + 1.5 * Math.cos(b.a), gy = w.y + 1.5 * Math.sin(b.a), k = 1 - Math.exp(-4 * dt); b.x += (gx - b.x) * k; b.y += (gy - b.y) * k; b.th = Math.atan2(w.y - b.y, w.x - b.x); }
  let h = height - 130; box00 = [30, 82, width * 0.63, h]; view00 = fitView(box00, 12.2, 8.6); asaBg(); hudTitle('人のまわりの見えない輪', '← → 歩く速さ　↑↓ 前の長さ　H ホールの輪　ロボットをドラッグ　A 自動　R はじめから　S 画像を保存');
  clipBox(...box00, 10, scene00); side00(box00[0] + box00[2] + 20, 82, width - box00[2] - 80, h); say('地図の形は、この教材で決めた模型。人・文化・場面でちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene00() {
  let v = view00, w = walker00, b = box00, ff = stretch00(pace00, long00); floorTiles(b, v); benchTop(v, 1, 0.8, 2.2, 0.5); benchTop(v, 9, 7.6, 2.2, 0.5);
  heatMap('h00', b, 90, 64, (i, j) => heatCol(1.05 * discomfort(w.x, w.y, w.th, ff, unX(v, b[0] + ((i + 0.5) / 90) * b[2]), unY(v, b[1] + ((j + 0.5) / 64) * b[3]))));
  noFill(); for (let L of [0.8, 0.5, 0.2, 0.05]) { stroke(...UMED, L === 0.5 ? 230 : 110); strokeWeight(L === 0.5 ? 2.5 : 1.3); beginShape(); for (let i = 0; i < 72; i++) { let q = level00(L, ff, (i / 72) * 2 * Math.PI), c = Math.cos(w.th), s = Math.sin(w.th); vertex(mX(v, w.x + q[0] * c - q[1] * s), mY(v, w.y + q[0] * s + q[1] * c)); } endShape(CLOSE); }
  if (hall00) for (let [r, s] of HALL00) { noFill(); stroke(...SORAD, 150); strokeWeight(1.6); drawingContext.setLineDash([7, 6]); ellipse(mX(v, w.x), mY(v, w.y), 2 * r * v.k, 2 * r * v.k); drawingContext.setLineDash([]); say(s, mX(v, w.x) + r * v.k * 0.71 + 5, mY(v, w.y) - r * v.k * 0.71 - 3, SORAD, 13); }
  treeTop(v, 0.7, 7.6, 0.8); treeTop(v, 11.5, 0.8, 0.9); dashLine(mX(v, w.x), mY(v, w.y), mX(v, bot00.x), mY(v, bot00.y), [...DIMC], 1.5); personTop(v, w.x, w.y, w.th, FUKU[0], pace00 > 0.02 ? w.gait : null); robotTop(v, bot00.x, bot00.y, bot00.th);
  sayTag('不快さ ' + fmtN(now00()), mX(v, bot00.x), mY(v, bot00.y) - 0.34 * v.k, UMED);
}
function now00() { let w = walker00; return discomfort(w.x, w.y, w.th, stretch00(pace00, long00), bot00.x, bot00.y); }
function side00(x, y, w, h) {
  sheet(x, y, w, h, '不快さの切り口'); let ff = stretch00(pace00, long00), g = { x: x + 42, y: y + 62, w: w - 62, h: h * 0.27, x0: -3, x1: 4, y0: 0, y1: 1 }, xs = rangeN(141).map((i) => -3 + i * 0.05); plotAxes(g, '人からの距離（m）', '不快さ（模型の値）', [-3, -2, -1, 0, 1, 2, 3, 4], [0, 0.5, 1]);
  drawCurve(g, xs.map((d) => discomfort(0, 0, 0, ff, 0, d)), SORA, 2, xs); drawCurve(g, xs.map((d) => discomfort(0, 0, 0, ff, d, 0)), UME, 3.5, xs); say('後ろ', g.x + 8, g.y + 18, DIMC, 13); say('前', g.x + g.w - 24, g.y + 18, DIMC, 13);
  let yy = g.y + g.h + 58; stroke(...UME); strokeWeight(3.5); line(x + 18, yy - 5, x + 40, yy - 5); say('後ろ ← → 前', x + 48, yy, INK, 13); stroke(...SORA); strokeWeight(2); line(x + 160, yy - 5, x + 182, yy - 5); say('左 ← → 右', x + 190, yy, INK, 13);
  yy += 34; say('人から 1.5 m の所の不快さ', x + 16, yy, INK, 15); [['前', 0], ['横', Math.PI / 2], ['後ろ', Math.PI]].forEach((q, i) => { let u = discomfort(0, 0, 0, ff, 1.5 * Math.cos(q[1]), 1.5 * Math.sin(q[1])), Y = yy + 26 + i * 24; say(q[0], x + 18, Y, INK, 13); hbar(x + 62, Y - 11, w - 128, 12, u, UME); say(fmtN(u), x + w - 16, Y, INK, 13, RIGHT); });
  yy += 126; drawKnob('pace', x + 20, yy, w - 40, pace00, 0, 1.6, '歩く速さ', fmtN(pace00, 1) + ' m/秒'); drawKnob('long', x + 20, yy + 50, w - 40, long00, 1, 3, '前の長さ（止まっているとき）', '後ろの ' + fmtN(long00, 1) + ' 倍'); sayBox('前は見えているのに、なぜ長い？ 歩く人は、前の場所をこれから使うから、と考えた模型。', x + 16, yy + 72, w - 32, DIMC, 13);
}
function mousePressed() { let v = view00; if (knobGrab()) { autoOn = false; mouseDragged(); return false; } if (v && Math.hypot(unX(v, mouseX) - bot00.x, unY(v, mouseY) - bot00.y) < 0.6) { held00 = true; autoOn = false; } return false; }
function mouseDragged() { if (knobHeld === 'pace') pace00 = knobValue('pace'); else if (knobHeld === 'long') long00 = knobValue('long'); else if (held00) { bot00.x = clampv(unX(view00, mouseX), 0.3, 11.9); bot00.y = clampv(unY(view00, mouseY), 0.3, 8.3); bot00.th = Math.atan2(walker00.y - bot00.y, walker00.x - bot00.x); } return false; }
function mouseReleased() { held00 = false; knobHeld = null; }
function keyPressed() {
  if (commonKey('personal-space', restart00)) return false; if (key === 'h' || key === 'H') { hall00 = !hall00; autoOn = false; return false; }
  if (key === RIGHT_ARROW) pace00 = Math.min(1.6, pace00 + 0.2); else if (key === LEFT_ARROW) pace00 = Math.max(0, pace00 - 0.2); else if (key === UP_ARROW) long00 = Math.min(3, long00 + 0.2); else if (key === DOWN_ARROW) long00 = Math.max(1, long00 - 0.2); else return false; autoOn = false; return false;
}

// やってみよう
// 1. A で止めて、ロボットをドラッグ。不快さ 0.2 の線にそって、人のまわりを 1 周しよう
// 2. ↓ で前の長さを 1 にすると、たまごは何の形になる？
// 3. H の輪と、たまごの形をくらべよう。合わないのはどこ？
// 4. 電車・美術館・運動場。同じ人でも、地図はどう変わると思う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let d0 = (ff, r, a) => discomfort(2, 3, 0.7, ff, 2 + r * Math.cos(0.7 + a), 3 + r * Math.sin(0.7 + a)), as = rangeN(24).map((i) => (i / 24) * 2 * Math.PI);
  check('不快さは人の場所でいちばん大きく、ちょうど 1', near(d0(2, 0, 0), 1) && as.every((a) => [0.1, 1, 3].every((r) => d0(2, r, a) < 1)));
  check('同じ距離なら、前のほうが後ろより大きい', [0.3, 0.8, 1.5, 3].every((r) => d0(1.6, r, 0) > d0(1.6, r, Math.PI))); check('左と右は同じ', as.every((a) => near(d0(2.2, 1.2, a), d0(2.2, 1.2, -a), 1e-12)));
  check('前の長さが 1 なら、どの向きも同じ', as.every((a) => near(d0(1, 1.1, a), d0(1, 1.1, 0), 1e-12))); check('遠ざかるほど小さい', as.every((a) => [0.2, 0.6, 1, 2].every((r) => d0(1.8, r + 0.2, a) < d0(1.8, r, a))));
  check('たまごの線の上では、不快さがどこも同じ値', [0.8, 0.5, 0.2, 0.05].every((L) => as.every((a) => { let q = level00(L, 2.3, a); return near(discomfort(0, 0, 0, 2.3, q[0], q[1]), L, 1e-9); })));
  check('速く歩くほど前が長くなり、後ろは変わらない', discomfort(0, 0, 0, stretch00(1.4, 1.6), 1.5, 0) > discomfort(0, 0, 0, stretch00(0, 1.6), 1.5, 0) && near(discomfort(0, 0, 0, stretch00(1.4, 1.6), -1, 0), discomfort(0, 0, 0, stretch00(0, 1.6), -1, 0), 1e-12)); reportSelfTest();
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
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
}
function heatCol(u) { u = clampv(u, 0, 1); return u < 0.5 ? [244 - 20 * u, 190 - 90 * u, 150 + 10 * u, 300 * u] : [244 - 60 * u, 178 - 130 * (u - 0.1), 160 - 40 * u, 130 + 80 * u]; }   // 不快さ 0〜1 の色（うすい桃 → 梅）
// ---- 不快さの地図（この教材で決めた模型）：人の前だけ ff 倍に長い、たまご形の山。人の場所で 1、遠くで 0
const SIG0 = 0.55;                       // ★ 横と後ろの広がり（m）
function discomfort(px, py, th, ff, x, y) { let dx = x - px, dy = y - py, c = Math.cos(th), s = Math.sin(th), u = dx * c + dy * s, w = -dx * s + dy * c, su = u > 0 ? SIG0 * ff : SIG0; return Math.exp(-0.5 * ((u * u) / (su * su) + (w * w) / (SIG0 * SIG0))); }
function frontFactor(spd) { return 1.6 + 0.7 * Math.max(0, spd); }   // 速く歩く人ほど、前が長い
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
