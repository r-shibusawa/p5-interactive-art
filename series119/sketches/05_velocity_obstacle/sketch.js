// ============================================
// 05 ぶつかる速度を避ける ─ 場所ではなく「速度」の地図で考える。このまま進むといつかぶつかる速度を集めると、三角の扇形（速度障害物）になる。その外の速度を選べばよい。
// 2 では、おたがいに全部よける。すると 2 台とも「もうよけなくていい」と思ってもどり、またよける。左右のダンスになる。
// 3 では、相手も半分よけると見こみ、自分は半分だけよける。迷いがほとんど消える。
// 選び方（行きたい速度からのずれ + ぶつかるまでの時間の罰）は、この教材で決めた模型。0.25 秒ごとに選び直す。
// 1 よけない　2 全部よける　3 半分ずつ　← → 台数　↑↓ 体の大きさ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const LOOK05 = 4, TURN05 = 0.25;         // ★ 何秒先のぶつかりまで気にするか、何秒ごとに選び直すか
const WAY05 = ['よけない', '全部よける', '半分ずつ'], TINT05 = [[238, 110, 30], [66, 128, 182], [92, 150, 90], [198, 74, 112], [230, 176, 50], [130, 104, 160], [84, 150, 150], [150, 116, 84]];
let way05 = 1, many05 = 2, fat05 = 0.6, ring05 = null, left05 = 0, book05 = [0, 0, 0], clock05 = 0, trail05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { way05 = 1; many05 = 2; fat05 = 0.6; clock05 = 0; fresh05(); }
function fresh05() { ring05 = makeRing05(many05); left05 = 0; trail05 = ring05.a.map(() => []); }

// ---- 速度障害物：相手から見た自分の速度 (ux, uy) で進むと、中心が r より近づくか
function hitTime05(px, py, ux, uy, r) {  // (px, py) = 相手の場所 − 自分の場所。ぶつかるまでの秒（ぶつからないなら ∞）
  let c = px * px + py * py - r * r; if (c <= 0) return 0; let b = px * ux + py * uy, a = ux * ux + uy * uy; if (b <= 0) return Infinity; let D = b * b - a * c; return D <= 0 ? Infinity : c / (b + Math.sqrt(D));
}
function inCone05(px, py, ux, uy, r) { let c = px * uy - py * ux, d2 = px * px + py * py; return d2 <= r * r || (px * ux + py * uy > 0 && c * c < r * r * (ux * ux + uy * uy)); }   // 扇形の中か（どれだけ先でもよい）
function wish05(a) { let gx = a.gx - a.x, gy = a.gy - a.y, L = Math.hypot(gx, gy), s = Math.min(a.v0, L * 2); return L > 1e-6 ? [(gx / L) * s, (gy / L) * s] : [0, 0]; }
function pick05(a, all, way, r) {        // 速度を選ぶ：241 通りをためして、罰がいちばん小さいもの
  let [px, py] = wish05(a); if (way === 0) return [px, py]; let best = [0, 0], low = Infinity, h = Math.atan2(py, px);
  let tryIt = (vx, vy) => { let t = Infinity; for (let b of all) if (b !== a) t = Math.min(t, hitTime05(b.x - a.x, b.y - a.y, (way === 1 ? vx : 2 * vx - a.vx) - b.vx, (way === 1 ? vy : 2 * vy - a.vy) - b.vy, r + 0.05)); let s = Math.hypot(vx - px, vy - py) + (t < LOOK05 ? 0.3 + 1.6 / Math.max(t, 0.05) - 1.6 / LOOK05 : 0); if (px * vy - py * vx < -1e-9) s += 0.02; if (s < low - 1e-12) { low = s; best = [vx, vy]; } };   // 0.02 = 迷ったら自分の右へ（左右が同点のときの決まり）
  tryIt(px, py); for (let i = 0; i < 48; i++) for (let k = 1; k <= 5; k++) { let q = h + (i / 48) * 2 * Math.PI, s = (a.v0 * 1.2 * k) / 5; tryIt(s * Math.cos(q), s * Math.sin(q)); } tryIt(0, 0); return best;
}
function makeRing05(n) { let a = []; for (let i = 0; i < n; i++) { let q = (i / n) * 2 * Math.PI + (n > 2 ? 0.3 : 0), c = Math.cos(q), s = Math.sin(q); a.push({ x: 4 * c, y: 4 * s, gx: -4 * c, gy: -4 * s, v0: 1, vx: -c, vy: -s, th: q + Math.PI, last: 0, dance: 0 }); } return { a, t: 0, next: 0, low: 99, end: null }; }
function step05(s, dt, way, r) {
  if (s.next <= 1e-9) { let vs = s.a.map((p) => pick05(p, s.a, way, r)); s.a.forEach((p, i) => { let v = vs[i], w = wish05(p), c = w[0] * v[1] - w[1] * v[0], side = Math.abs(c) < 0.05 ? 0 : Math.sign(c), was = p.side || 0; if (side !== was) { p.dance++; p.side = side; } p.vx = v[0]; p.vy = v[1]; }); s.next += TURN05; }   // side = 行きたい向きの左か右か。変わった回数が「迷い」
  s.next -= dt; s.t += dt; for (let p of s.a) { p.x += p.vx * dt; p.y += p.vy * dt; if (Math.hypot(p.vx, p.vy) > 0.08) p.th += angDiff(Math.atan2(p.vy, p.vx), p.th) * (1 - Math.exp(-14 * dt)); } for (let i = 0; i < s.a.length; i++) for (let j = 0; j < i; j++) s.low = Math.min(s.low, Math.hypot(s.a[i].x - s.a[j].x, s.a[i].y - s.a[j].y)); if (s.end === null && s.a.every((p) => Math.hypot(p.x - p.gx, p.y - p.gy) < 0.15)) s.end = s.t;
}
function report05(n, way, r) { let s = makeRing05(n); for (let i = 0; i < 1000 && s.end === null; i++) step05(s, 0.025, way, r); return { low: s.low, dance: meanOf(s.a.map((p) => p.dance)), t: s.end }; }

function draw() {
  let dt = frameSec(), s = ring05; clock05 += dt; left05 = Math.min(left05 + dt, 0.1); while (left05 >= 0.025) { step05(s, 0.025, way05, fat05); left05 -= 0.025; if (Math.round(s.t / 0.025) % 3 === 0) s.a.forEach((p, i) => { if (s.end === null) trail05[i].push([p.x, p.y]); }); }
  if ((s.end !== null && s.t > s.end + 1.6) || s.t > 24) { if (autoOn) { way05 = (way05 + 1) % 3; if (way05 === 1) many05 = { 2: 4, 4: 6, 6: 8, 8: 2 }[many05] || 2; } fresh05(); }
  asaBg(); hudTitle('ぶつかる速度を避ける', '1〜3 よけ方　← → 台数　↑↓ 体の大きさ　A 自動　R はじめから　S 画像を保存'); drawChips(WAY05, way05, 30, 80);
  let w = width - 60, h = height - 162, b = [30, 118, w * 0.53, h]; clipBox(...b, 10, () => arena05(b)); cone05(b[0] + b[2] + 16, 118, w - b[2] - 16, h * 0.64); marks05(b[0] + b[2] + 16, 118 + h * 0.64 + 14, w - b[2] - 16, h * 0.36 - 14); say('体の大きさ = 2 台の中心が、これより近づくとぶつかる距離', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function arena05(b) {
  let k = Math.min(b[2], b[3]) / 9.6, v = { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, k }; floorTiles(b, v); noFill(); stroke(...LINEC); strokeWeight(2); ellipse(v.x, v.y, 8 * k, 8 * k); ring05.a.forEach((p, i) => { let c = TINT05[i]; noFill(); stroke(...c); strokeWeight(2); ellipse(mX(v, p.gx), mY(v, p.gy), 0.5 * k, 0.5 * k); stroke(...c, 150); strokeWeight(4); polyline(trail05[i].map((q) => [mX(v, q[0]), mY(v, q[1])])); });
  ring05.a.forEach((p, i) => { let c = TINT05[i]; noStroke(); fill(...c, 40); ellipse(mX(v, p.x), mY(v, p.y), fat05 * k, fat05 * k); if (i === 0) robotTop(v, p.x, p.y, p.th, 1, fat05 / 0.62); else { robotTop(v, p.x, p.y, p.th, 1, fat05 / 0.62); noStroke(); fill(...c); ellipse(mX(v, p.x), mY(v, p.y), 0.3 * k, 0.3 * k); } arrowTo(mX(v, p.x), mY(v, p.y), mX(v, p.x + p.vx * 0.9), mY(v, p.y + p.vy * 0.9), INK, 2.5, 11); });
  say('いちばん近づいた距離 ' + fmtN(ring05.low) + ' m', b[0] + 16, b[1] + 28, ring05.low < fat05 - 1e-6 ? BADC : INK, 15); if (ring05.low < fat05 - 1e-6) say('ぶつかった', b[0] + 16, b[1] + 50, BADC, 15);
}
function cone05(x, y, w, h) {            // だいだいのロボットの、速度の地図
  sheet(x, y, w, h, 'だいだいのロボットの「速度の地図」'); let R = Math.min(w - 32, h - 74), b = [x + (w - R) / 2, y + 38, R, R], a = ring05.a[0], V = 1.7, N = 72, near5 = ring05.a.slice(1); noStroke(); fill(244, 246, 244); rect(...b);
  heatMap('c05', b, N, N, (i, j) => { let vx = -V + (2 * V * (i + 0.5)) / N, vy = -V + (2 * V * (j + 0.5)) / N, t = Infinity; if (way05 > 0) for (let q of near5) t = Math.min(t, hitTime05(q.x - a.x, q.y - a.y, (way05 === 1 ? vx : 2 * vx - a.vx) - q.vx, (way05 === 1 ? vy : 2 * vy - a.vy) - q.vy, fat05)); return t === Infinity ? [240, 245, 242, 255] : t > LOOK05 ? [244, 226, 226, 255] : [...mixCol([198, 74, 112], [240, 196, 200], t / LOOK05), 255]; });
  let c = [b[0] + R / 2, b[1] + R / 2], k = R / (2 * V), P = (u) => [c[0] + u[0] * k, c[1] + u[1] * k], g = wish05(a); stroke(...LINEC); strokeWeight(1); line(b[0], c[1], b[0] + R, c[1]); line(c[0], b[1], c[0], b[1] + R); noFill(); ellipse(c[0], c[1], 2.4 * k, 2.4 * k); arrowTo(...c, ...P(g), DIMC, 2, 10); arrowTo(...c, ...P([a.vx, a.vy]), ORNG, 5, 15); say('行きたい速度', P(g)[0] + (g[0] < 0 ? 0 : 8), P(g)[1] - 12, DIMC, 13, g[0] < 0 ? LEFT : LEFT);
  say(way05 === 0 ? 'よけないので、地図を見ていない' : '赤 = このままだと ' + LOOK05 + ' 秒以内にぶつかる速度（こいほど早い）', x + w / 2, y + h - 12, UMED, 13, CENTER);
}
function marks05(x, y, w, h) {
  sheet(x, y, w, h, many05 + ' 台で、最後まで動かすと（計算）'); let s = sum05(); ['', '迷い（向きの変わった回数）', '最小の間', '着くまで'].forEach((t, i) => say(t, x + 16 + [0, 0.2, 0.6, 0.8][i] * w, y + 52, DIMC, 12)); s.forEach((q, i) => { let Y = y + 78 + i * 25; say(WAY05[i], x + 16, Y, i === way05 ? ORND : INK, 14); hbar(x + 16 + 0.2 * w, Y - 11, w * 0.24, 12, q.dance / 20, i === 1 ? UME : LEAF); say(fmtN(q.dance, 1), x + 22 + 0.45 * w, Y, INK, 13); say(fmtN(q.low) + ' m', x + 16 + 0.6 * w, Y, q.low < fat05 - 1e-6 ? BADC : INK, 13); say(q.t === null ? '—' : fmtN(q.t, 1) + ' 秒', x + 16 + 0.8 * w, Y, INK, 13); });
}
let cache05 = {};
function sum05() { let id = many05 + '|' + fat05.toFixed(2); if (!cache05[id]) cache05[id] = [0, 1, 2].map((q) => report05(many05, q, fat05)); return cache05[id]; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way05 = c; autoOn = false; fresh05(); } return false; }
function keyPressed() {
  if (commonKey('velocity-obstacle', restart05)) return false; if (key >= '1' && key <= '3') way05 = +key - 1; else if (key === RIGHT_ARROW) many05 = Math.min(8, many05 + 1); else if (key === LEFT_ARROW) many05 = Math.max(2, many05 - 1); else if (key === UP_ARROW) fat05 = Math.min(0.9, fat05 + 0.1); else if (key === DOWN_ARROW) fat05 = Math.max(0.4, fat05 - 0.1); else return false; fresh05(); autoOn = false; return false;
}

// やってみよう
// 1. 2 台で 2 と 3 をくらべよう。矢印がゆれるのはどちら？
// 2. 速度の地図の扇形は、近づくほど太くなる？ 細くなる？ なぜ？
// 3. ← → で 8 台に。だれも指図しないのに、うずができるのはなぜ？
// 4. 相手が「半分よけてくれる」が外れたら、何が起きる？（04 の T を思い出そう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(11); let bad = 0, inn = 0, badT = 0; for (let i = 0; i < 1500; i++) { let d = 1 + 3 * rnd(), q = rnd() * 6.2832, px = d * Math.cos(q), py = d * Math.sin(q), ux = 2 * rnd() - 1, uy = 2 * rnd() - 1, r = 0.6, tb = (px * ux + py * uy) / (ux * ux + uy * uy), low = Math.hypot(px - ux * Math.max(0, tb), py - uy * Math.max(0, tb)); if (Math.abs(low - r) < 1e-6) continue; let inC = inCone05(px, py, ux, uy, r); if (inC !== low < r) bad++; if (inC) inn++; let t = hitTime05(px, py, ux, uy, r); if ((t < Infinity) !== inC || (inC && !near(Math.hypot(px - ux * t, py - uy * t), r, 1e-6))) badT++; } rngPop();
  check('扇形の中の速度 = これから先に、r より近づく速度（1500 組）', bad === 0 && inn > 100 && inn < 1000); check('ぶつかる時刻には、中心の間がちょうど r', badT === 0);
  let tab = [2, 4, 6].map((n) => [0, 1, 2].map((q) => report05(n, q, 0.6))); check('よけなければ、まん中でぶつかる', tab.every((q) => q[0].low < 0.1)); check('半分ずつなら、2・4・6 台とも、ぶつからずに着く', tab.every((q) => q[2].low >= 0.6 - 1e-9 && q[2].t !== null)); check('迷いは、半分ずつ ＜ 全部よける の半分', tab.every((q) => q[2].dance < 0.5 * q[1].dance));
  let s = makeRing05(2), a = pick05(s.a[0], s.a, 2, 0.6), b = pick05(s.a[1], s.a, 2, 0.6); check('真正面でも決まる：2 台とも自分の同じ側へよける（点対称）', Math.abs(a[1]) > 0.02 && near(a[0], -b[0], 1e-9) && near(a[1], -b[1], 1e-9)); check('相手がいなければ、行きたい速度のまま', near(pick05(s.a[0], [s.a[0]], 2, 0.6)[0], wish05(s.a[0])[0])); reportSelfTest();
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
