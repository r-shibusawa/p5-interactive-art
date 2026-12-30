// ============================================
// 08 近づき方 ─ 人に声をかけるために近づく。うしろからまっすぐ行くと、気づいたときにはもう目の前。見える所へ回って、だんだん遅く近づけば、相手には準備の時間ができる。
// 「迫ってくる感じ」は、見かけの大きさ（角度）がふえる速さで見る。同じ速さでも、近いほど急に大きくなる。3 の近づき方は、この速さに上限をつける。
// 見える範囲（前の左右 60°）と上限の値は、この教材で決めた模型。
// 1 急に止まる　2 一定の強さで減速　3 迫りすぎない　← → 出発の向き　V まっすぐ／見える所へ回る　↑↓ 止まる距離　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const TOP08 = 1.0, BRAKE08 = 0.35, LOOM08 = 0.07, WIDE08 = 0.56;   // ★ 最高の速さ（m/秒）、減速（m/秒²）、大きくなる速さの上限（ラジアン/秒）、ロボットの幅（m）
const SEE08 = Math.PI / 3;               // 見える範囲（前から左右 60°）
const WAY08 = ['急に止まる', '一定の減速', '迫りすぎない'];
let way08 = 0, deg08 = 180, turn08 = false, halt08 = 1.2, run08 = null, clock08 = 0, left08 = 0, rest08 = 0, demo08 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { way08 = 0; deg08 = 180; turn08 = false; halt08 = 1.2; clock08 = 0; demo08 = 0; fresh08(); }
function fresh08() { run08 = start08(way08, deg08, turn08, halt08); rest08 = 0; left08 = 0; }

// ---- 道（人が原点。人は右 = 0° を向く）と、速さの形
function trail08(deg, turn, halt) {      // 5 m 先から始めて、halt まで。turn なら、3 m より遠い所を回って見える範囲に入ってから近づく
  let a = (deg * Math.PI) / 180, pts = []; if (Math.abs(angDiff(a, 0)) <= SEE08 || !turn) for (let i = 0; i <= 60; i++) pts.push([5 + ((halt - 5) * i) / 60, a]); else { let end = 0.61 * Math.sign(angDiff(a, 1e-9)); for (let i = 0; i <= 80; i++) { let u = i / 80; pts.push([5 - 2 * u, a + angDiff(end, a) * smooth01(u)]); } for (let i = 1; i <= 40; i++) pts.push([3 + ((halt - 3) * i) / 40, end]); }
  return pts.map((p) => [p[0] * Math.cos(p[1]), p[0] * Math.sin(p[1])]);
}
function loom08(r, v) { return (WIDE08 * v) / (r * r + (WIDE08 * WIDE08) / 4); }   // 見かけの角度 2·atan(幅 / 2r) が、1 秒にふえる量（v = 近づく速さ）
function cap08(way, go, r) { let v = TOP08; if (way >= 1) v = Math.min(v, Math.sqrt(2 * BRAKE08 * Math.max(0, go))); if (way === 2) v = Math.min(v, (LOOM08 * (r * r + (WIDE08 * WIDE08) / 4)) / WIDE08); return go > 0 ? v : 0; }   // go = のこりの道のり
function start08(way, deg, turn, halt) { let pts = trail08(deg, turn, halt); return { way, pts, len: lenPts(pts), s: 0, t: 0, v: 0, r: 5, log: [], seen: null, peak: 0, end: null, halt }; }
function step08(q, dt) {                 // 固定 1/60 秒。行きすぎないよう、のこりの道のりで止める
  if (q.end !== null) return; let go = q.len - q.s, r0 = q.r; q.v = cap08(q.way, go, q.r); q.s += Math.min(go, q.v * dt); q.t += dt; let p = alongPts(q.pts, q.s); q.x = p[0]; q.y = p[1]; q.th = p[2]; q.r = Math.hypot(p[0], p[1]); q.loom = loom08(q.r, Math.max(0, (r0 - q.r) / dt)); q.peak = Math.max(q.peak, q.loom); if (q.seen === null && Math.abs(Math.atan2(p[1], p[0])) <= SEE08 + 1e-9) q.seen = q.t;
  q.log.push([q.r, q.v, q.loom, q.t]); if (q.len - q.s < 0.002) { q.end = q.t; q.v = 0; }
}
function whole08(way, deg, turn, halt) { let q = start08(way, deg, turn, halt); for (let i = 0; i < 4000 && q.end === null; i++) step08(q, 1 / 60); return q; }
let cache08 = {}; function sums08() { let id = [deg08, turn08, halt08.toFixed(2)].join('|'); if (!cache08[id]) cache08[id] = [0, 1, 2].map((k) => whole08(k, deg08, turn08, halt08)); return cache08[id]; }

const DEMO08 = [[0, 180, false], [2, 180, true], [1, 90, true], [2, 0, false], [0, 90, false], [2, 135, true]];
function draw() {
  let dt = frameSec(); clock08 += dt; left08 = Math.min(left08 + dt * 1.3, 0.1); while (left08 >= 1 / 60) { step08(run08, 1 / 60); left08 -= 1 / 60; } if (run08.end !== null) { rest08 += dt; if (rest08 > 2.2) { if (autoOn) { demo08 = (demo08 + 1) % DEMO08.length; [way08, deg08, turn08] = DEMO08[demo08]; } fresh08(); } }
  asaBg(); hudTitle('近づき方', '1〜3 止まり方　← → 出発の向き　V まっすぐ／見える所へ回る　↑↓ 止まる距離　A 自動　R はじめから　S 画像を保存'); drawChips(WAY08, way08, 30, 80); say('道：' + (turn08 ? '見える所へ回る' : 'まっすぐ') + '（V）', 440, 99, ORND, 14);
  let h = height - 166, b = [30, 122, width * 0.55, h]; clipBox(...b, 10, () => meet08(b)); let x = b[0] + b[2] + 16, w = width - 30 - x; plots08(x, 122, w, h * 0.66); list08(x, 122 + h * 0.66 + 14, w, h * 0.34 - 14); say('見える範囲と上限は、この教材で決めた模型。見え方や感じ方は、人でちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function meet08(b) {
  let k = Math.min(b[2] / 11.4, b[3] / 10.6), v = { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, k }, c = drawingContext, q = run08; floorTiles(b, v); let g = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, 5.6 * k); g.addColorStop(0, 'rgba(250,214,120,0.55)'); g.addColorStop(1, 'rgba(250,214,120,0.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(v.x, v.y); c.arc(v.x, v.y, 5.6 * k, -SEE08, SEE08); c.closePath(); c.fill(); say('見える範囲', v.x + 3.4 * k, v.y + 5, [140, 100, 20], 14);
  treeTop(v, -4.6, -4.2, 0.8); treeTop(v, 4.7, 4.3, 0.8); noFill(); stroke(...UME); strokeWeight(2); c.setLineDash([6, 5]); ellipse(v.x, v.y, 2 * halt08 * k, 2 * halt08 * k); c.setLineDash([]); stroke(...ORNG, 110); strokeWeight(4); polyline(q.pts.map((p) => [mX(v, p[0]), mY(v, p[1])])); for (let i = 0; i < q.log.length; i += 30) { let p = alongPts(q.pts, traveled08(q, i)); noStroke(); fill(...ORNG); ellipse(mX(v, p[0]), mY(v, p[1]), 8, 8); }
  personTop(v, 0, 0, 0, FUKU[2]); if (q.x !== undefined) { let seen = Math.abs(Math.atan2(q.y, q.x)) <= SEE08 + 1e-9; robotTop(v, q.x, q.y, q.th, 1); if (q.end !== null) sayTag(q.seen === null ? '見えないまま、ここまで来た' : '見えてから ' + fmtN(q.end - q.seen, 1) + ' 秒', v.x, v.y - 0.5 * k, q.seen === null || q.end - q.seen < 1 ? BADC : OKC); else sayTag(seen ? '見えている' : 'まだ見えない', mX(v, q.x), mY(v, q.y) - 0.34 * k, seen ? OKC : UMED); } say('だいだいの点 = 0.5 秒ごとの場所', b[0] + 14, b[1] + b[3] - 14, DIMC, 13);
}
function traveled08(q, i) { let s = 0; if (!q.cum || q.cum.length < q.log.length) { q.cum = q.cum || []; for (let k = q.cum.length; k < q.log.length; k++) q.cum.push((k ? q.cum[k - 1] : 0) + q.log[k][1] / 60); } return q.cum[i]; }
function plots08(x, y, w, h) {
  sheet(x, y, w, h, '距離と速さ、迫ってくる速さ'); let gh = (h - 150) / 2, rs = rangeN(77).map((i) => halt08 + (i * (5 - halt08)) / 76), g = { x: x + 46, y: y + 56, w: w - 68, h: gh, x0: 5, x1: 0, y0: 0, y1: 1.1 }, S = sums08(); plotAxes(g, '', '速さ（m/秒）', [], [0, 0.5, 1]); let g2 = { x: g.x, y: g.y + gh + 36, w: g.w, h: gh, x0: 5, x1: 0, y0: 0, y1: 0.45 }; plotAxes(g2, '人までの距離（m）', '見かけの大きさのふえ方（ラジアン/秒）', [5, 4, 3, 2, 1, 0], [0, 0.2, 0.4]);
  S.forEach((q, i) => { let c = i === way08 ? ORNG : [176, 188, 196], sw = i === way08 ? 3.5 : 1.8, R = q.log.map((u) => u[0]); drawCurve(g, q.log.map((u) => u[1]), c, sw, R); drawCurve(g2, q.log.map((u) => u[2]), c, sw, R); }); for (let e of [g, g2]) { stroke(...UME); strokeWeight(1.5); line(gX(e, halt08), e.y, gX(e, halt08), e.y + e.h); } dashLine(g2.x, gY(g2, LOOM08), g2.x + g2.w, gY(g2, LOOM08), LEAFD, 1.5); say('3 の上限', g2.x + 6, gY(g2, LOOM08) - 6, LEAFD, 12); let q = run08; if (q.log.length) { noStroke(); fill(...INK); ellipse(gX(g, q.r), gY(g, q.v), 11, 11); ellipse(gX(g2, q.r), gY(g2, q.end !== null ? 0 : q.loom), 11, 11); }
}
function list08(x, y, w, h) {
  sheet(x, y, w, h, 'この道での、3 つの止まり方'); ['', '着くまで', '見えてから', '迫る速さの最大'].forEach((t, i) => say(t, x + 16 + [0, 0.3, 0.5, 0.72][i] * w, y + 50, DIMC, 12)); sums08().forEach((q, i) => { let Y = y + 76 + i * 25; say(WAY08[i], x + 16, Y, i === way08 ? ORND : INK, 14); say(fmtN(q.end, 1) + ' 秒', x + 16 + 0.3 * w, Y, INK, 14); say(q.seen === null ? '見えない' : fmtN(q.end - q.seen, 1) + ' 秒', x + 16 + 0.5 * w, Y, q.seen === null ? BADC : INK, 14); say(fmtN(q.peak), x + 16 + 0.72 * w, Y, q.peak > 0.25 ? BADC : INK, 14); });
  if (h > 170) say('出発の向き ' + deg08 + '°（0 = 正面、180 = まうしろ）　止まる距離 ' + fmtN(halt08, 1) + ' m', x + 16, y + h - 14, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way08 = c; autoOn = false; fresh08(); } return false; }
function keyPressed() {
  if (commonKey('approach', restart08)) return false; if (key >= '1' && key <= '3') way08 = +key - 1; else if (key === RIGHT_ARROW) deg08 = (deg08 + 15) % 360; else if (key === LEFT_ARROW) deg08 = (deg08 + 345) % 360; else if (key === UP_ARROW) halt08 = Math.min(2, halt08 + 0.1); else if (key === DOWN_ARROW) halt08 = Math.max(0.6, halt08 - 0.1); else if (key === 'v' || key === 'V') turn08 = !turn08; else return false; autoOn = false; fresh08(); return false;
}

// やってみよう
// 1. まうしろ（180°）からまっすぐと、V で回る道。「見えてから」の秒をくらべよう
// 2. 点と点の間が、だんだんつまっていくのはどの止まり方？
// 3. ↓ で止まる距離を 0.6 m に。迫る速さの最大は、どう変わる？
// 4. 目の見えにくい人には、何で知らせる？（14 の気配の音へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = [], degs = [0, 45, 90, 180, 225]; for (let d of degs) for (let t of [false, true]) for (let w of [0, 1, 2]) all.push(whole08(w, d, t, 1.2)); check('どの近づき方も、止まる距離より内側に入らずに着く', all.every((q) => q.end !== null && q.log.every((u) => u[0] >= 1.2 - 1e-9) && near(q.r, 1.2, 0.01)));
  let ok = true; for (let w of [1, 2]) { let q = start08(w, 90, true, 1.2); for (let i = 0; i < 3000 && q.end === null; i++) { let go = q.len - q.s, r = q.r; step08(q, 1 / 60); if (q.end === null && q.v > Math.min(TOP08, Math.sqrt(2 * BRAKE08 * go)) + 1e-12) ok = false; } if (q.v !== 0) ok = false; } check('速さは、いつも決めた形より速くならず、着いたら 0', ok && cap08(1, 0, 1.2) === 0 && cap08(2, 0, 1.2) === 0);
  let q = whole08(1, 0, false, 1.2), L = 3.8, T = (L - (TOP08 * TOP08) / (2 * BRAKE08)) / TOP08 + TOP08 / BRAKE08; check('一定の減速で着く時間は、式（L − v²/2a）/v + v/a に近い', Math.abs(q.end - T) < 0.15); let f = (r) => 2 * Math.atan(WIDE08 / (2 * r)); check('大きくなる速さの式 = 見かけの角度の変化（数値の微分）', [1.2, 2, 4].every((r) => near(loom08(r, 0.7), (f(r - 0.7e-5) - f(r + 0.7e-5)) / 2e-5, 1e-6)));
  let S = [0, 1, 2].map((w) => whole08(w, 0, false, 1.2)); check('迫る速さの最大は、急に止まる ＞ 一定の減速 ＞ 迫りすぎない（上限を守る）', S[0].peak > S[1].peak && S[1].peak > S[2].peak && S[2].peak <= LOOM08 * 1.02); check('その代わり、着くまでの時間は長くなる', S[0].end < S[1].end && S[1].end < S[2].end);
  check('うしろからまっすぐだと見えないまま。回れば、見えてから 2 秒より長い', whole08(2, 180, false, 1.2).seen === null && [0, 1, 2].every((w) => { let u = whole08(w, 180, true, 1.2); return u.seen !== null && u.end - u.seen > 2; })); check('回る道は、見えない所では 2.9 m より近づかない', trail08(180, true, 1.2).every((p) => Math.abs(Math.atan2(p[1], p[0])) <= SEE08 || Math.hypot(p[0], p[1]) > 2.9)); reportSelfTest();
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
