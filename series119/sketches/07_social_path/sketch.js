// ============================================
// 07 遠回りの礼儀 ─ いちばん短い道は、立ち話の輪のまん中を通る道かもしれない。不快さの地図を「歩くと高くつく場所」として足すと、少し遠回りの道が選ばれる。
// 費用 = 道の長さ + 重み × 通った所の不快さ。重み 0 なら最短の道。重みを上げるほど、長くなり、不快さはへる。どこがちょうどよいかは、人が決めること。
// 道は、格子の上の A*（見積もりは、まっすぐな長さ）で、いちばん安いものを見つける。しくみはシリーズ 21 の 07 で。不快さの地図は、この教材で決めた模型。
// ← → 遠回りの重み　立ち話の輪をドラッグ　クリック 行き先　N 別の広場　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const NX07 = 64, NY07 = 44, CELL07 = 0.25;   // 16 m × 11 m の広場
const LADDER07 = [0, 0.5, 1, 2, 4, 8, 16];   // 自動でくらべる重み
let gain07 = 4, seed07 = 1, plaza07 = null, map07 = null, trip07 = null, from07 = null, goal07 = null, drag07 = -1, clock07 = 0, ride07 = 0, curve07 = [], view07 = null, box07 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { gain07 = 0; seed07 = 1; clock07 = 0; fresh07(); }
function fresh07() { plaza07 = makePlaza07(seed07); from07 = [1, 5.4]; goal07 = [15, 5.6]; remap07(); }
function remap07() { map07 = field07(plaza07); curve07 = []; route07(); }
function route07() { trip07 = go07(map07, from07, goal07, gain07); ride07 = 0; }

// ---- 広場：立ち話の輪と、ベンチ・花だん。輪の人は、まん中を向く
function makePlaza07(seed) {
  rngPush(seed * 37); let gs = []; [[5, 5.2], [8.4, 6.4], [11.6, 4.7], [8.2, 2.3], [5, 8.8], [12.2, 8.8]].forEach((c) => { let n = 2 + rndInt(3); gs.push({ x: c[0] + 0.7 * (rnd() - 0.5), y: c[1] + 0.7 * (rnd() - 0.5), n, turn: rnd() * 6, col: rndInt(8), r: 0.62 + 0.05 * n }); }); rngPop(); return { gs, walls: [[2.2, 1.2, 1.8, 0.75], [13, 2, 0.75, 1.8], [7, 9.6, 2.4, 0.6]] };
}
function folk07(g) { return rangeN(g.n).map((i) => { let a = g.turn + (i / g.n) * 2 * Math.PI; return [g.x + g.r * Math.cos(a), g.y + g.r * Math.sin(a), a + Math.PI]; }); }
function field07(pz) {                   // 不快さ：1 人ずつのたまご形 + 輪のまん中。人の体と家具は通れない
  let D = new Float64Array(NX07 * NY07), shut = new Uint8Array(NX07 * NY07), P = pz.gs.flatMap(folk07); for (let j = 0; j < NY07; j++) for (let i = 0; i < NX07; i++) { let x = (i + 0.5) * CELL07, y = (j + 0.5) * CELL07, q = j * NX07 + i, s = 0; for (let p of P) { s += discomfort(p[0], p[1], p[2], 1.6, x, y); if (Math.hypot(p[0] - x, p[1] - y) < 0.42) shut[q] = 1; } for (let g of pz.gs) { let d = Math.hypot(g.x - x, g.y - y) / (g.r * 0.9); s += Math.exp(-0.5 * d * d); } D[q] = s; for (let w of pz.walls) if (x > w[0] - 0.3 && x < w[0] + w[2] + 0.3 && y > w[1] - 0.3 && y < w[1] + w[3] + 0.3) shut[q] = 1; } return { D, shut };
}
function idx07(p) { return clampv(Math.floor(p[1] / CELL07), 0, NY07 - 1) * NX07 + clampv(Math.floor(p[0] / CELL07), 0, NX07 - 1); }
function go07(m, a, b, gain) {           // 重み gain の道。bad = 道にそって足した不快さ
  let shut = m.shut.slice(); shut[idx07(a)] = 0; shut[idx07(b)] = 0; let r = gridPath(NX07, NY07, CELL07, m.D.map((d) => d * gain), shut, idx07(a), idx07(b), true); if (!r) return null; let bad = 0; for (let k = 1; k < r.p.length; k++) { let u = r.p[k - 1], v = r.p[k], L = CELL07 * (u % NX07 !== v % NX07 && Math.floor(u / NX07) !== Math.floor(v / NX07) ? Math.SQRT2 : 1); bad += (L * (m.D[u] + m.D[v])) / 2; }
  return { ...r, bad, pts: r.p.map((c) => [((c % NX07) + 0.5) * CELL07, (Math.floor(c / NX07) + 0.5) * CELL07]) };
}

function draw() {
  let dt = frameSec(); clock07 += dt; if (curve07.length < LADDER07.length) { let r = go07(map07, from07, goal07, LADDER07[curve07.length]); curve07.push(r); } ride07 += dt * 1.7;
  if (trip07 && ride07 > trip07.len + 1.8) { if (autoOn) { let k = LADDER07.indexOf(gain07); k = (k + 2) % LADDER07.length; gain07 = LADDER07[k]; if (k < 2) { seed07++; plaza07 = makePlaza07(seed07); remap07(); } } route07(); } else if (!trip07 && ride07 > 3) { if (autoOn) { seed07++; fresh07(); } ride07 = 0; }
  let h = height - 130; box07 = [30, 82, Math.min(width * 0.66, (h * 16) / 11), h]; view07 = fitView(box07, 16, 11); asaBg(); hudTitle('遠回りの礼儀', '← → 遠回りの重み　立ち話の輪をドラッグ　クリック 行き先　N 別の広場　A 自動　R はじめから　S 画像を保存');
  clipBox(...box07, 10, park07); side07(box07[0] + box07[2] + 18, 82, width - box07[2] - 78, h); say('不快さの地図は、この教材で決めた模型。重みをいくつにするかは、計算では決まらない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function park07() {
  let v = view07, b = [v.x, v.y, 16 * v.k, 11 * v.k]; floorTiles(box07, v); heatMap('h07', b, NX07, NY07, (i, j) => heatCol(0.62 * map07.D[j * NX07 + i])); for (let w of plaza07.walls) benchTop(v, ...w); treeTop(v, 0.8, 0.9, 0.8); treeTop(v, 15.1, 10.1, 0.9); treeTop(v, 0.9, 10, 0.7);
  let line7 = (t, c, sw) => { if (t) { stroke(...c); strokeWeight(sw); polyline(t.pts.map((p) => [mX(v, p[0]), mY(v, p[1])])); } }; line7(curve07[0], [...DIMC, 150], 3); line7(trip07, ORNG, 6); for (let g of plaza07.gs) folk07(g).forEach((p, i) => personTop(v, p[0], p[1], p[2], FUKU[(g.col + i * 3) % 8]));
  noFill(); stroke(...ORNG); strokeWeight(3); let q = 0.3 + 0.05 * Math.sin(clock07 * 4); ellipse(mX(v, goal07[0]), mY(v, goal07[1]), 2 * q * v.k, 2 * q * v.k); if (trip07) { let a = alongPts(trip07.pts, ride07), z = alongPts(trip07.pts, ride07 + 0.5); robotTop(v, a[0], a[1], ride07 < trip07.len - 0.5 ? Math.atan2(z[1] - a[1], z[0] - a[0]) : a[2]); let d = map07.D[idx07(a)]; if (d > 0.6 && ride07 < trip07.len) sayTag('話のじゃまをしている', mX(v, a[0]), mY(v, a[1]) - 0.36 * v.k, UMED); } else sayTag('行き先への道がない', box07[0] + box07[2] / 2, box07[1] + 60, BADC);
}
function side07(x, y, w, h) {
  sheet(x, y, w, h, '長さと、不快さの引きかえ'); let L = curve07.filter((r) => r), xs = L.map((r) => r.len), ys = L.map((r) => r.bad), x0 = xs.length ? Math.floor(Math.min(...xs)) - 0.5 : 13, x1 = xs.length ? Math.ceil(Math.max(...xs) + 0.5) : 20, top = Math.max(1, Math.ceil(Math.max(0, ...ys) * 1.1)), g = { x: x + 44, y: y + 58, w: w - 64, h: h * 0.4, x0, x1, y0: 0, y1: top }; plotAxes(g, '道の長さ（m）', '通った所の不快さの合計', rangeN(Math.ceil((x1 - x0) / 2) + 1).map((i) => Math.ceil(x0) + 2 * i).filter((q) => q <= x1), [0, top / 2, top]);
  stroke(...DIMC); strokeWeight(1.5); polyline(L.map((r) => [gX(g, r.len), gY(g, r.bad)])); let past = null; curve07.forEach((r, i) => { if (!r) return; let X = gX(g, r.len), Y = gY(g, r.bad), on = LADDER07[i] === gain07; noStroke(); fill(...(on ? ORNG : SORA)); ellipse(X, Y, on ? 15 : 9, on ? 15 : 9); if (!past || Math.hypot(X - past[0], Y - past[1]) > 20) { say(LADDER07[i], X + 9, Y - 8, INK, 13); past = [X, Y]; } }); if (trip07 && !LADDER07.includes(gain07)) { noStroke(); fill(...ORNG); ellipse(gX(g, trip07.len), gY(g, trip07.bad), 15, 15); }
  let yy = g.y + g.h + 56; say('点の数字 = 重み', x + 16, yy, DIMC, 13); yy += 38; drawKnob('gain', x + 20, yy, w - 40, gain07, 0, 16, '遠回りの重み', fmtN(gain07, 1)); yy += 38; let a = curve07[0]; if (trip07) { say('いまの道', x + 16, yy, INK, 14); say(fmtN(trip07.len, 1) + ' m', x + w - 16, yy, ORND, 15, RIGHT); if (a) { say('最短より', x + 16, yy + 25, INK, 14); say('+ ' + fmtN(trip07.len - a.len, 1) + ' m', x + w - 16, yy + 25, INK, 15, RIGHT); say('不快さ', x + 16, yy + 50, INK, 14); say(fmtN(a.bad, 1) + ' → ' + fmtN(trip07.bad, 1), x + w - 16, yy + 50, UMED, 15, RIGHT); } }
  if (h > 590) sayBox('灰 = いちばん短い道。右下へ行くほど、遠いが静かな道。どの点も、その重みでは最安の道。', x + 16, yy + 62, w - 32, DIMC, 13);
}
function mousePressed() { let v = view07; if (knobGrab()) { autoOn = false; mouseDragged(); return false; } if (!v || !inBox(mouseX, mouseY, box07)) return false; let x = unX(v, mouseX), y = unY(v, mouseY); drag07 = plaza07.gs.findIndex((g) => Math.hypot(g.x - x, g.y - y) < 1); autoOn = false; if (drag07 < 0) { let q = [clampv(x, 0.3, 15.7), clampv(y, 0.3, 10.7)]; if (map07.shut[idx07(q)]) return false; goal07 = q; curve07 = []; route07(); } return false; }
function mouseDragged() { if (knobHeld === 'gain') { gain07 = Math.round(knobValue('gain') * 2) / 2; let r = ride07; route07(); ride07 = r; } else if (drag07 >= 0) { let g = plaza07.gs[drag07], r = ride07; g.x = clampv(unX(view07, mouseX), 1, 15); g.y = clampv(unY(view07, mouseY), 1, 10); remap07(); ride07 = r; } return false; }
function mouseReleased() { knobHeld = null; drag07 = -1; }
function keyPressed() {
  if (commonKey('social-path', restart07)) return false; if (key === RIGHT_ARROW) gain07 = Math.min(16, gain07 + (gain07 >= 4 ? 2 : 0.5)); else if (key === LEFT_ARROW) gain07 = Math.max(0, gain07 - (gain07 > 4 ? 2 : 0.5)); else if (key === 'n' || key === 'N') { seed07++; autoOn = false; fresh07(); return false; } else return false; autoOn = false; route07(); return false;
}

// やってみよう
// 1. 重み 0 の道は、どの輪のまん中を通る？
// 2. ← → で、「これくらいなら遠回りしてよい」と思う重みを決めよう。となりの人と同じ？
// 3. 輪をドラッグして、どう置いても横切るしかない広場を作れる？
// 4. ロボットが急いでいるとき、重みを下げてよい？ だれが決める？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let pz = makePlaza07(1), m = field07(pz), a = [1, 5.4], b = [15, 5.6], all = LADDER07.map((g) => go07(m, a, b, g)); check('どの重みでも道が見つかり、通れないますを通らない', all.every((r) => r && r.p.slice(1, -1).every((c) => !m.shut[c])));
  check('A* の費用は、見積もりなしで全部調べた答え（ダイクストラ法）と同じ', [0, 2, 8].every((g) => { let e = m.D.map((d) => d * g), u = gridPath(NX07, NY07, CELL07, e, m.shut, idx07(a), idx07(b), true), v = gridPath(NX07, NY07, CELL07, e, m.shut, idx07(a), idx07(b), false); return near(u.cost, v.cost, 1e-9) && u.seen <= v.seen; }));
  let emp = { D: new Float64Array(NX07 * NY07), shut: new Uint8Array(NX07 * NY07) }, e = go07(emp, [1, 1], [9, 4], 0), dx = 32, dy = 12; check('何もない広場では、格子でいちばん短い長さになる', near(e.len, CELL07 * (dx - dy + dy * Math.SQRT2), 1e-9)); check('重みを上げると、長さはへらず、不快さはふえない', all.every((r, i) => !i || (r.len >= all[i - 1].len - 1e-9 && r.bad <= all[i - 1].bad + 1e-9))); check('この広場では、重み 4 で不快さが半分より小さくなる', all[4].bad < 0.5 * all[0].bad && all[4].len > all[0].len);
  check('費用 = 長さ + 重み × 不快さ', all.every((r, i) => near(r.cost, r.len + LADDER07[i] * r.bad, 1e-6))); let c = go07(field07(makePlaza07(1)), a, b, 4); check('同じ広場なら同じ道', c.p.length === all[4].p.length && c.p.every((q, i) => q === all[4].p[i])); reportSelfTest();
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
// ---- 格子の上の、費用がいちばん小さい道（A*。h = 0 ならダイクストラ法と同じ）
function heapPush(h, it) { h.push(it); let i = h.length - 1; while (i > 0) { let p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; let t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }
function heapPop(h) { let r = h[0], e = h.pop(); if (h.length) { h[0] = e; let i = 0; for (;;) { let a = 2 * i + 1, b = a + 1, m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; let t = h[m]; h[m] = h[i]; h[i] = t; i = m; } } return r; }
function gridPath(nx, ny, cell, extra, shut, si, gi, useH) {   // cell = ます目の幅（m）、extra[i] = そのますの 1 m あたりの上のせ費用、shut[i] = 通れない
  let n = nx * ny, gs = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), h = [], gx = gi % nx, gy = Math.floor(gi / nx), seen = 0;
  let est = (i) => { if (!useH) return 0; let a = Math.abs((i % nx) - gx), b = Math.abs(Math.floor(i / nx) - gy); return cell * (Math.max(a, b) + (Math.SQRT2 - 1) * Math.min(a, b)); };   // 8 方向の格子での、まっすぐな長さ（多く見積もらない）
  gs[si] = 0; heapPush(h, [est(si), si]);
  while (h.length) { let i = heapPop(h)[1]; if (done[i]) continue; done[i] = 1; seen++; if (i === gi) break; let x = i % nx, y = (i - x) / nx;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; let X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; let j = Y * nx + X; if (shut[j] || done[j] || (dx && dy && (shut[y * nx + X] || shut[Y * nx + x]))) continue;
      let L = cell * (dx && dy ? Math.SQRT2 : 1), c = gs[i] + L * (1 + (extra[i] + extra[j]) / 2); if (c < gs[j]) { gs[j] = c; from[j] = i; heapPush(h, [c + est(j), j]); } } }
  if (gs[gi] === Infinity) return null; let p = []; for (let i = gi; i >= 0; i = from[i]) p.push(i); p.reverse(); let len = 0, sum = 0;
  for (let k = 1; k < p.length; k++) { let a = p[k - 1], b = p[k], L = cell * (a % nx !== b % nx && Math.floor(a / nx) !== Math.floor(b / nx) ? Math.SQRT2 : 1); len += L; sum += (L * (extra[a] + extra[b])) / 2; }
  return { p, cost: gs[gi], len, sum, seen };   // len = 長さ、sum = 上のせ費用の合計
}
function alongPts(pts, s) {              // 折れ線にそって s 進んだ所 [x, y, 向き]
  for (let i = 1; i < pts.length; i++) { let a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === pts.length - 1) { let u = L > 0 ? clampv(s / L, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; } s -= L; } return [pts[0][0], pts[0][1], 0];
}
function lenPts(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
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
