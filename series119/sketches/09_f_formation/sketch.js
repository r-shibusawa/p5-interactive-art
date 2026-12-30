// ============================================
// 09 輪に入る ─ 立ち話の人たちは、まん中の空いた場所をかこんで立つ。この立ち方を F 陣形、まん中を o 空間、人の立つ輪を p 空間とよぶ（ケンドン 1990）。
// ロボットは、1 人ずつの向きから「その人が見ている先」に印をつけ、印の集まりから輪のまん中を見つける。いちばん広く空いた所へ回り、まん中を向いて立つ。
// 1 人だけの人や、通りすぎる人は、輪ではない。まん中を通りぬけたり、せまい所に割りこんだりしない。向きのゆらぎと、場所のあけ方は、この教材で決めた模型。
// 1 空いた所から入る　2 いちばん近い所へ行く　← → 行く輪　↑↓ 向きのゆらぎ　N 別の広場　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const REACH09 = 0.85;                    // ★ 見ている先までの長さ（m）。輪の半径の、おおよその見こみ
let way09 = 0, aim09 = 0, shake09 = 0.12, seed09 = 1, hall09 = null, found09 = null, bot09 = null, clock09 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { way09 = 0; aim09 = 0; shake09 = 0.12; seed09 = 1; clock09 = 0; fresh09(); }
function fresh09() { hall09 = makeHall09(seed09, shake09); found09 = findRings09(hall09.a); aim09 = aim09 % Math.max(1, found09.length); bot09 = { x: 0.8, y: 4, th: 0 }; send09(); }

// ---- 広場：3 つの輪と、輪でない 3 人。輪の人の間には、わざと広い所を 1 つ作る
function makeHall09(seed, shake) {
  rngPush(seed * 53); let a = [], truth = []; [[3.6, 2.3, 4], [8.4, 5.4, 3], [11.3, 1.9, 2]].forEach((q, g) => { let c = [q[0] + 0.5 * (rnd() - 0.5), q[1] + 0.5 * (rnd() - 0.5)], r = 0.75 + 0.2 * rnd(), n = q[2], open = 2.0 + 0.5 * rnd(), turn = rnd() * 6.2832, col = rndInt(8); if (n === 2) open = Math.PI; truth.push({ c, r, n, gap: turn }); for (let i = 0; i < n; i++) { let t = turn + open / 2 + ((2 * Math.PI - open) * i) / (n - 1); if (n === 2) t = turn + Math.PI / 2 + i * Math.PI; a.push({ x: c[0] + r * Math.cos(t), y: c[1] + r * Math.sin(t), th: t + Math.PI + shake * randn(), g, col: (col + i * 3) % 8 }); } });
  for (let q of [[6.1, 1.2], [5.6, 6.7], [12.6, 6]]) a.push({ x: q[0] + 0.4 * rnd(), y: q[1] + 0.4 * rnd(), th: rnd() * 6.2832, g: -1, col: rndInt(8) }); rngPop(); return { a, truth };
}
// ---- 輪を見つける：見ている先の印が 0.7 m 以内に集まる人どうしを 1 つの輪に。まん中は最小 2 乗
function gazeTip09(p) { return [p.x + REACH09 * Math.cos(p.th), p.y + REACH09 * Math.sin(p.th)]; }
function centre09(ps) {                  // 「目の前の線から近く」（重み 1）、「見ている先の印からも近い」（重み 0.15）点。2 元の連立方程式
  let m = [[0, 0], [0, 0]], b = [0, 0]; for (let p of ps) { let c = Math.cos(p.th), s = Math.sin(p.th), a = [[1 - c * c, -c * s], [-c * s, 1 - s * s]], t = gazeTip09(p); for (let i = 0; i < 2; i++) { for (let j = 0; j < 2; j++) m[i][j] += a[i][j] + (i === j ? 0.15 : 0); b[i] += a[i][0] * p.x + a[i][1] * p.y + 0.15 * t[i]; } } return solveLin(m, b);
}
function findRings09(a) {
  let id = a.map((_, i) => i), top = (i) => (id[i] === i ? i : (id[i] = top(id[i]))), T = a.map(gazeTip09); for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(T[i][0] - T[j][0], T[i][1] - T[j][1]) < 0.7) id[top(i)] = top(j);
  let by = {}; a.forEach((p, i) => { let r = top(i); (by[r] = by[r] || []).push(i); }); return Object.values(by).filter((m) => m.length > 1).map((m) => { let ps = m.map((i) => a[i]), c = centre09(ps), r = meanOf(ps.map((p) => Math.hypot(p.x - c[0], p.y - c[1]))); return { m, c, r, ...widest09(ps, c) }; });
}
function widest09(ps, c) {               // まわりを一回りして、いちばん広く空いた所のまん中の向き
  let t = ps.map((p) => Math.atan2(p.y - c[1], p.x - c[0])).sort((a, b) => a - b), best = -1, mid = 0; t.forEach((u, i) => { let g = i + 1 < t.length ? t[i + 1] - u : t[0] + 2 * Math.PI - u; if (g > best + 1e-9) { best = g; mid = u + g / 2; } }); return { gap: best, mid };
}
function wayIn09(q, from, way) {         // 道：まず輪の外（半径 + 1.1 m）へ、外を回って、空いた所からまっすぐ中へ
  let a0 = Math.atan2(from[1] - q.c[1], from[0] - q.c[0]), out = q.r + 1.1, to = way === 0 ? q.mid : a0, d = angDiff(to, a0), pts = [[from[0], from[1]]], P = (r, t) => [q.c[0] + r * Math.cos(t), q.c[1] + r * Math.sin(t)]; for (let i = 0; i <= 24; i++) pts.push(P(out, a0 + (d * i) / 24)); pts.push(P(q.r, to)); return pts;
}
function send09() { let q = found09[aim09]; bot09.pts = q ? wayIn09(q, [bot09.x, bot09.y], way09) : [[bot09.x, bot09.y]]; bot09.s = 0; bot09.len = lenPts(bot09.pts); bot09.rest = 0; }
function near09(a, p) { return Math.min(...a.map((q) => Math.hypot(q.x - p[0], q.y - p[1]))); }

function draw() {
  let dt = frameSec(), b = bot09, q = found09[aim09]; clock09 += dt; b.s = Math.min(b.len, b.s + dt * (b.len - b.s < 1.1 ? 0.45 : 1.15)); let p = alongPts(b.pts, b.s); b.x = p[0]; b.y = p[1]; let done = b.s >= b.len, want = done && q ? Math.atan2(q.c[1] - b.y, q.c[0] - b.x) : p[2]; b.th += clampv(angDiff(want, b.th), -3 * dt, 3 * dt);
  if (done) { b.rest += dt; if (b.rest > 3.4) { if (autoOn) { aim09++; if (aim09 >= found09.length) { aim09 = 0; way09 = 1 - way09; if (way09 === 0) { seed09++; fresh09(); } } } send09(); } }
  asaBg(); hudTitle('輪に入る', '1〜2 入り方　← → 行く輪　↑↓ 向きのゆらぎ　N 別の広場　A 自動　R はじめから　S 画像を保存'); drawChips(['空いた所から入る', 'いちばん近い所へ行く'], way09, 30, 80); let w = width - 60, h1 = (height - 166) * 0.68, y2 = 134 + h1, h2 = height - 44 - y2, k = Math.min(w / 14, h1 / 8), bx = [30, 120, w, h1]; clipBox(...bx, 10, () => hallDraw09(bx, { k, x: 30 + (w - 14 * k) / 2, y: 120 + (h1 - 8 * k) / 2 }));
  ring09(30, y2, w * 0.5 - 7, h2); score09(30 + w * 0.5 + 7, y2, w * 0.5 - 7, h2); say('向きのゆらぎ、輪の見つけ方のしきい値は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function hallDraw09(bx, v) {
  floorTiles(bx, v); treeTop(v, 0.7, 0.8, 0.7); treeTop(v, 13.4, 7.4, 0.8); treeTop(v, 0.9, 7.3, 0.6); found09.forEach((q, i) => { let on = i === aim09; noStroke(); fill(...LEAF, on ? 46 : 22); ellipse(mX(v, q.c[0]), mY(v, q.c[1]), 2 * (q.r + 0.32) * v.k, 2 * (q.r + 0.32) * v.k); fill(...YAMA, on ? 130 : 60); ellipse(mX(v, q.c[0]), mY(v, q.c[1]), 2 * (q.r - 0.3) * v.k, 2 * (q.r - 0.3) * v.k); if (on) { noFill(); stroke(...LEAFD); strokeWeight(5); arc(mX(v, q.c[0]), mY(v, q.c[1]), 2 * (q.r + 0.32) * v.k, 2 * (q.r + 0.32) * v.k, q.mid - q.gap / 2 + 0.35, q.mid + q.gap / 2 - 0.35); noStroke(); } });
  let J = joined09(); for (let p of hall09.a) { let t = gazeTip09(p); dashLine(mX(v, p.x), mY(v, p.y), mX(v, t[0]), mY(v, t[1]), [...SORA, 0.8], 1.3, [4, 4]); noStroke(); fill(...SORA); ellipse(mX(v, t[0]), mY(v, t[1]), 7, 7); } stroke(...ORNG, 130); strokeWeight(4); polyline(bot09.pts.map((p) => [mX(v, p[0]), mY(v, p[1])])); hall09.a.forEach((p, i) => { let s = J[i]; personTop(v, s[0], s[1], s[2], FUKU[p.col]); });
  found09.forEach((q) => { stroke(...ORND); strokeWeight(2.5); let X = mX(v, q.c[0]), Y = mY(v, q.c[1]); line(X - 7, Y, X + 7, Y); line(X, Y - 7, X, Y + 7); }); robotTop(v, bot09.x, bot09.y, bot09.th); let q = found09[aim09]; if (bot09.s >= bot09.len && q) { let d = near09(q.m.map((i) => hall09.a[i]), [bot09.x, bot09.y]); sayTag(d > 0.68 ? '輪に入れた' : 'せまい所に割りこんだ', mX(v, bot09.x), mY(v, bot09.y) - 0.36 * v.k, d > 0.68 ? OKC : BADC); }
}
function joined09() {                    // ロボットが広い所に立つと、輪の人がまん中を向き直し、少しだけ場所をあける（模型）
  let u = clampv(bot09.rest / 1.2, 0, 1) * (bot09.s >= bot09.len ? 1 : 0), q = found09[aim09]; return hall09.a.map((p, i) => { if (!u || !q || !q.m.includes(i) || way09) return [p.x, p.y, p.th]; let t = Math.atan2(p.y - q.c[1], p.x - q.c[0]), r = Math.hypot(p.x - q.c[0], p.y - q.c[1]), d = angDiff(t, q.mid), n = t + 0.12 * Math.sign(d) * u; return [q.c[0] + r * Math.cos(n), q.c[1] + r * Math.sin(n), p.th + angDiff(n + Math.PI, p.th) * u]; });
}
function ring09(x, y, w, h) {
  sheet(x, y, w, h, 'まわりを開いて見ると（青 = 人、緑 = いちばん広い所）'); let q = found09[aim09]; if (!q) return; let X = (t) => x + 24 + ((((t - q.mid + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * (w - 48), Y = y + Math.min(92, h * 0.52); noStroke(); fill(214, 234, 212); let half = (q.gap / 2 / (2 * Math.PI)) * (w - 48), mid = x + w / 2; rect(mid - half, Y - 26, 2 * half, 52, 6); stroke(...LINEC); strokeWeight(3); line(x + 24, Y, x + w - 24, Y); noStroke(); for (let i of q.m) { let p = hall09.a[i]; fill(...SORA); ellipse(X(Math.atan2(p.y - q.c[1], p.x - q.c[0])), Y, 22, 22); }
  fill(...ORNG); ellipse(X(Math.atan2(bot09.y - q.c[1], bot09.x - q.c[0])), Y, 14, 14); say('空き ' + Math.round((q.gap * 180) / Math.PI) + '°', mid, Y - 34, OKC, 14, CENTER); if (h > 130) say('はしからはしまでで、1 周（360°）', x + 16, y + h - 14, DIMC, 13);
}
function score09(x, y, w, h) {
  sheet(x, y, w, h, '見つけた輪'); found09.forEach((q, i) => { let Y = y + 50 + i * 24, t = hall09.truth.reduce((a, b) => (Math.hypot(a.c[0] - q.c[0], a.c[1] - q.c[1]) < Math.hypot(b.c[0] - q.c[0], b.c[1] - q.c[1]) ? a : b)), e = Math.hypot(t.c[0] - q.c[0], t.c[1] - q.c[1]); say((i === aim09 ? '▶ ' : '　 ') + q.m.length + ' 人の輪', x + 16, Y, i === aim09 ? ORND : INK, 14); say('まん中のずれ ' + fmtN(e * 100, 0) + ' cm', x + 0.26 * w, Y, INK, 14); }); say('向きのゆらぎ', x + 0.62 * w, y + 50, DIMC, 13); say('約 ' + Math.round((shake09 * 180) / Math.PI) + '°', x + w - 16, y + 50, INK, 14, RIGHT); sayBox('ずれ = 植えた輪のまん中と、向きだけから見つけた点の差。', x + 0.62 * w, y + 58, w * 0.38 - 16, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way09 = c; autoOn = false; send09(); } return false; }
function keyPressed() {
  if (commonKey('f-formation', restart09)) return false; let n = Math.max(1, found09.length); if (key === '1' || key === '2') way09 = +key - 1; else if (key === RIGHT_ARROW) aim09 = (aim09 + 1) % n; else if (key === LEFT_ARROW) aim09 = (aim09 + n - 1) % n; else if (key === UP_ARROW || key === DOWN_ARROW) { shake09 = clampv(shake09 + (key === UP_ARROW ? 0.04 : -0.04), 0, 0.6); autoOn = false; fresh09(); return false; } else if (key === 'n' || key === 'N') { seed09++; autoOn = false; fresh09(); return false; } else return false; autoOn = false; send09(); return false;
}

// やってみよう
// 1. 青い点が集まる所と、輪のまん中をくらべよう
// 2. ↑ で向きのゆらぎを大きくすると、輪をいくつ見つけられる？
// 3. 2 の入り方では、どこに立つ？ 何がよくない？
// 4. ロボットが体の向きを変えると、人の立ち方も変わる。どんなときに役立つ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ring = (c, r, ts) => ts.map((t) => ({ x: c[0] + r * Math.cos(t), y: c[1] + r * Math.sin(t), th: t + Math.PI })); check('ゆらぎがなければ、まん中がぴったりもどる（半径 = 見こみのとき）', [[0, 1, 2.5], [0.3, 3.4], [1, 2, 3, 4, 5]].every((ts) => { let c = centre09(ring([3, 4], REACH09, ts)); return near(c[0], 3, 1e-9) && near(c[1], 4, 1e-9); })); check('ぐるりと同じ間で立つなら、見こみの半径がちがっても、まん中はぴったり', [2, 3, 5].every((n) => { let c = centre09(ring([1, 2], 1.1, rangeN(n).map((i) => (i * 2 * Math.PI) / n))); return near(c[0], 1, 1e-9) && near(c[1], 2, 1e-9); }));
  let S = rangeN(40).map((i) => { let H = makeHall09(i + 1, 0.08); return { H, F: findRings09(H.a) }; }); check('40 の広場の 9 割より多くで、3 つの輪を人までぴったり当てる', S.filter((q) => q.F.length === 3 && q.F.every((r) => r.m.every((i) => q.H.a[i].g === q.H.a[r.m[0]].g && q.H.a[i].g >= 0) && r.m.length === q.H.truth[q.H.a[r.m[0]].g].n)).length > 36);
  let E = []; for (let q of S) for (let t of q.H.truth) { let e = Math.min(...q.F.map((r) => Math.hypot(r.c[0] - t.c[0], r.c[1] - t.c[1]))); if (e < 1) E.push(e); } check('向きがゆらいでも、まん中のずれは平均 0.15 m より小さい', E.length > 110 && meanOf(E) < 0.15);
  rngPush(8); let ok = true; for (let i = 0; i < 60; i++) { let ps = ring([0, 0], 1, rangeN(2 + rndInt(4)).map(() => rnd() * 6.2832)), g = widest09(ps, [0, 0]), low = (t) => Math.min(...ps.map((p) => Math.abs(angDiff(t, Math.atan2(p.y, p.x))))); for (let k = 0; k < 90; k++) if (low((k / 90) * 6.2832) > low(g.mid) + 1e-9) ok = false; } rngPop(); check('選んだ所は、どの向きよりも、となりの人から遠い（全部調べる）', ok);
  let H = S[0].H, F = S[0].F, paths = F.map((q) => wayIn09(q, [0.8, 4], 0).slice(1)); check('道は、輪の中へは最後の 1 歩だけ。まん中を通りぬけない', paths.every((P, i) => P.every((p) => Math.hypot(p[0] - F[i].c[0], p[1] - F[i].c[1]) >= F[i].r - 1e-9))); check('空いた所から入ると、となりの人と 0.7 m より離れて立てる', S.every((q) => q.F.every((r) => near09(r.m.map((i) => q.H.a[i]), wayIn09(r, [0.8, 4], 0)[26]) > 0.7))); reportSelfTest();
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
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
