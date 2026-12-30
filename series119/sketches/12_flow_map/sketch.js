// ============================================
// 12 人の通り道を覚える ─ 駅前の広間。歩いた人の場所と向きを、ます目ごとに足していくと、流れの地図ができる。向きの平均は、矢印を足し合わせて求める（円の上の平均）。
// ロボットは、頼まれるまで待つ場所を選ぶ。流れからはずれ、出入口をふさがず、受けとり口から遠すぎない所。
// 古い記録は少しずつ忘れるので、朝と夕方で流れが変われば、地図も変わる。待つ場所の点のつけ方は、この教材で決めた模型。覚えるのは場所と向きだけで、だれかは区別しない。
// 1 朝　2 昼　3 夕方　← → 忘れる速さ　V いちばん近い所で待つ　T 植えた流れ　C 地図を消す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const NX12 = 32, NY12 = 18, CELL12 = 0.5;   // 16 m × 9 m
const DOOR12 = [[0.2, 2.2], [0.2, 6.9], [15.8, 5], [6.8, 8.8]], DESK12 = [11.2, 0.6];   // 出入口 4 つと、受けとり口
const FLOW12 = [                         // ★ 時間帯ごとの流れ：[通る点の列, 1 秒あたりの人数]
  [[[DOOR12[0], [6, 3.4], [15.8, 4.6]], 0.75], [[DOOR12[1], [7, 5.8], [15.8, 5.4]], 0.6]],
  [[[DOOR12[3], [8.4, 5.2], [DESK12[0] - 0.4, 1.4]], 0.6], [[[DESK12[0] + 0.4, 1.4], [12.6, 3], [15.8, 4.8]], 0.5]],
  [[[[15.8, 4.6], [7, 3], DOOR12[0]], 0.7], [[[15.8, 5.4], [8.6, 6.8], DOOR12[3]], 0.6]]];
const TIME12 = ['朝', '昼', '夕方'];
let part12 = 0, half12 = 40, near12 = false, show12 = false, hall12 = null, clock12 = 0, left12 = 0, spot12 = null, bot12 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { part12 = 0; half12 = 40; near12 = false; show12 = false; clock12 = 0; hall12 = makeHall12(1); left12 = 0; bot12 = { x: 11.2, y: 2, th: 1.5 }; for (let i = 0; i < 300; i++) step12(hall12, 0.1, 0, half12); spot12 = choose12(hall12.m, near12); }

// ---- 歩く人と、流れの地図 m = { n: 人・秒, c, s: 向きのコサイン・サインの合計 }
function blank12() { return { n: new Float64Array(NX12 * NY12), c: new Float64Array(NX12 * NY12), s: new Float64Array(NX12 * NY12) }; }
function makeHall12(seed) { return { a: [], m: blank12(), st: (seed * 101) >>> 0, t: 0 }; }
function step12(h, dt, part, half) {     // half = 記録が半分になるまでの秒
  h.t += dt; rngSaved.push(rngState); rngState = h.st; FLOW12[part].forEach((f, k) => { if (rnd() < f[1] * dt) { let off = 0.32 * randn(); h.a.push({ pts: f[0], s: 0, len: lenPts(f[0]), off: clampv(off, -0.8, 0.8), v: 1.0 + 0.35 * rnd(), col: rndInt(8), x: 0, y: 0, th: null }); } }); h.st = rngState; rngPop();
  let keep = Math.pow(0.5, dt / half), m = h.m; for (let i = 0; i < m.n.length; i++) { m.n[i] *= keep; m.c[i] *= keep; m.s[i] *= keep; } for (let p of h.a) { p.s += p.v * dt; let q = alongPts(p.pts, p.s); p.th = p.th === null ? q[2] : p.th + angDiff(q[2], p.th) * Math.min(1, 4 * dt); let w = Math.min(1, p.s / 1.2, (p.len - p.s) / 1.2); p.x = q[0] - p.off * w * Math.sin(p.th); p.y = q[1] + p.off * w * Math.cos(p.th); note12(m, p.x, p.y, p.th, dt); } h.a = h.a.filter((p) => p.s < p.len);
}
function note12(m, x, y, th, dt) { let i = Math.floor(x / CELL12), j = Math.floor(y / CELL12); if (i < 0 || j < 0 || i >= NX12 || j >= NY12) return; let q = j * NX12 + i; m.n[q] += dt; m.c[q] += dt * Math.cos(th); m.s[q] += dt * Math.sin(th); }
function flowAt12(m, q) { let n = m.n[q]; return n > 0 ? [Math.atan2(m.s[q], m.c[q]), Math.hypot(m.c[q], m.s[q]) / n] : [0, 0]; }   // [平均の向き, そろい具合 0〜1]
function busy12(m) {                     // まわり 1 ますまでならした混み具合
  let o = new Float64Array(NX12 * NY12); for (let j = 0; j < NY12; j++) for (let i = 0; i < NX12; i++) { let s = 0, w = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { let x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX12 || y >= NY12) continue; let g = Math.exp((-(a * a + b * b)) / 2); s += g * m.n[y * NX12 + x]; w += g; } o[j * NX12 + i] = s / w; } return o;
}
function choose12(m, plain) {            // 待つ場所：点 = 混み具合 + 受けとり口までの遠さ + 壁からの遠さ。出入口から 1.6 m 以内はだめ
  let B = busy12(m), top = Math.max(1e-9, ...B), best = -1, low = Infinity, sc = new Float64Array(B.length).fill(Infinity); for (let j = 1; j < NY12 - 1; j++) for (let i = 1; i < NX12 - 1; i++) { let x = (i + 0.5) * CELL12, y = (j + 0.5) * CELL12, d = Math.hypot(x - DESK12[0], y - DESK12[1]); if (d < 1.1) continue; if (!plain && DOOR12.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1.6)) continue; let wall = Math.min(x, y, 16 - x, 9 - y), c = plain ? d : 9 * (B[j * NX12 + i] / top) + 0.28 * d + 0.35 * wall; sc[j * NX12 + i] = c; if (c < low) { low = c; best = j * NX12 + i; } } return { q: best, x: ((best % NX12) + 0.5) * CELL12, y: (Math.floor(best / NX12) + 0.5) * CELL12, busy: B[best] / top, sc };
}

function draw() {
  let dt = frameSec(), h = hall12; clock12 += dt; if (autoOn) { let p = Math.floor(clock12 / 16) % 3; if (p !== part12) part12 = p; near12 = Math.floor(clock12 / 8) % 4 === 3; } left12 = Math.min(left12 + dt * 1.5, 0.3); while (left12 >= 0.05) { step12(h, 0.05, part12, half12); left12 -= 0.05; } if (frameCount % 20 === 0) spot12 = choose12(h.m, near12);
  let b = bot12, dx = spot12.x - b.x, dy = spot12.y - b.y, L = Math.hypot(dx, dy), m = Math.min(L, 1.3 * dt); if (L > 0.02) { b.x += (dx / L) * m; b.y += (dy / L) * m; b.th += clampv(angDiff(Math.atan2(dy, dx), b.th), -4 * dt, 4 * dt); } else b.th += clampv(angDiff(Math.atan2(4.5 - b.y, 8 - b.x), b.th), -2 * dt, 2 * dt);
  asaBg(); hudTitle('人の通り道を覚える', '1〜3 時間帯　← → 忘れる速さ　V いちばん近い所で待つ　T 植えた流れ　C 地図を消す　A 自動　R はじめから　S 画像を保存'); drawChips(TIME12, part12, 30, 80); let H = height - 166, W = Math.min((width - 60) * 0.72, (H * 16) / 9), k = Math.min(W / 16, H / 9), bx = [30, 120, W, H], v = { k, x: 30 + (W - 16 * k) / 2, y: 120 + (H - 9 * k) / 2 }; clipBox(...bx, 10, () => lobby12(bx, v)); side12(30 + W + 16, 120, width - 76 - W, H);
  say('人の流れは合成。覚えるのは、場所と向きだけ', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function lobby12(bx, v) {
  noStroke(); fill(206, 212, 212); rect(...bx); let fb = [v.x, v.y, 16 * v.k, 9 * v.k], m = hall12.m; clipBox(...fb, 6, () => floorTiles(fb, v)); let B = busy12(m), top = Math.max(0.05, ...B); heatMap('b12', fb, NX12, NY12, (i, j) => { let u = clampv(B[j * NX12 + i] / top, 0, 1); return [66, 128, 182, 150 * Math.sqrt(u)]; });
  for (let j = 0; j < NY12; j++) for (let i = 0; i < NX12; i++) { let q = j * NX12 + i, u = m.n[q] / top; if (u < 0.12) continue; let f = flowAt12(m, q), x = mX(v, (i + 0.5) * CELL12), y = mY(v, (j + 0.5) * CELL12), l = v.k * 0.21 * f[1]; if (f[1] < 0.55) { noStroke(); fill(...UME); quad(x, y - 5, x + 5, y, x, y + 5, x - 5, y); } else arrowTo(x - l * Math.cos(f[0]), y - l * Math.sin(f[0]), x + l * Math.cos(f[0]), y + l * Math.sin(f[0]), SORAD, 1.8, 7); }
  if (show12) for (let f of FLOW12[part12]) { stroke(...LEAFD, 150); strokeWeight(5); polyline(f[0].map((p) => [mX(v, p[0]), mY(v, p[1])])); } DOOR12.forEach((d, i) => { noFill(); stroke(...YAMA, 170); strokeWeight(2); drawingContext.setLineDash([5, 5]); ellipse(mX(v, d[0]), mY(v, d[1]), 3.2 * v.k, 3.2 * v.k); drawingContext.setLineDash([]); noStroke(); fill(...YAMA); if (i === 3) rect(mX(v, d[0] - 0.8), mY(v, 8.8), 1.6 * v.k, 0.2 * v.k); else rect(mX(v, d[0] < 1 ? 0 : 15.8), mY(v, d[1] - 0.8), 0.2 * v.k, 1.6 * v.k); });
  fill(...ORNG); rect(mX(v, DESK12[0] - 0.9), mY(v, 0), 1.8 * v.k, 0.5 * v.k, 0, 0, 8, 8); say('受けとり口', mX(v, DESK12[0]), mY(v, 0.33), PANEL, 13, CENTER); for (let p of hall12.a) personTop(v, p.x, p.y, p.th, FUKU[p.col], p.s * 5.5); robotTop(v, bot12.x, bot12.y, bot12.th); if (Math.hypot(bot12.x - spot12.x, bot12.y - spot12.y) < 0.1) sayTag(spot12.busy > 0.25 ? '通り道をふさいでいる' : 'ここで待つ', mX(v, bot12.x), mY(v, bot12.y) - 0.36 * v.k, spot12.busy > 0.25 ? BADC : OKC);
}
function side12(x, y, w, h) {
  sheet(x, y, w, h, '待つ場所のえらび方'); let s = spot12; [['混み具合', s.busy, UME, Math.round(s.busy * 100) + ' %'], ['受けとり口まで', Math.hypot(s.x - DESK12[0], s.y - DESK12[1]) / 12, SORA, fmtN(Math.hypot(s.x - DESK12[0], s.y - DESK12[1]), 1) + ' m'], ['壁まで', Math.min(s.x, s.y, 16 - s.x, 9 - s.y) / 4.5, LEAF, fmtN(Math.min(s.x, s.y, 16 - s.x, 9 - s.y), 1) + ' m']].forEach((q, i) => { let Y = y + 56 + i * 44; say(q[0], x + 16, Y, INK, 13); say(q[3], x + w - 16, Y, INK, 14, RIGHT); hbar(x + 16, Y + 8, w - 32, 11, q[1], q[2]); }); say(near12 ? '決め方：いちばん近い所（V）' : '決め方：流れをよける（V）', x + 16, y + 192, near12 ? UMED : OKC, 14);
  drawKnob('half', x + 20, y + 238, w - 40, half12, 10, 120, '記録が半分になるまで', Math.round(half12) + ' 秒'); arrowTo(x + 20, y + 272, x + 44, y + 272, SORAD, 2, 8); say('平均の向き', x + 54, y + 277, INK, 13); noStroke(); fill(...UME); quad(x + 32, y + 290, x + 38, y + 296, x + 32, y + 302, x + 26, y + 296); say('向きがまざる所', x + 54, y + 301, INK, 13); noFill(); stroke(...YAMA); strokeWeight(2); ellipse(x + 32, y + 320, 14, 14); say('出入口：ここでは待たない', x + 54, y + 325, INK, 13); if (h > 430) sayBox('向かい合う流れを足すと、矢印は打ち消しあって短くなる。平均の向きだけでは「だれも通らない」のと区別できないので、人数もいっしょに覚える。', x + 16, y + 342, w - 32, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { part12 = c; autoOn = false; } else if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'half') half12 = knobValue('half'); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('flow-map', restart12)) return false; if (key >= '1' && key <= '3') part12 = +key - 1; else if (key === RIGHT_ARROW) half12 = Math.min(120, half12 + 10); else if (key === LEFT_ARROW) half12 = Math.max(10, half12 - 10); else if (key === 'v' || key === 'V') near12 = !near12; else if (key === 't' || key === 'T') show12 = !show12; else if (key === 'c' || key === 'C') hall12.m = blank12(); else return false; spot12 = choose12(hall12.m, near12); autoOn = false; return false;
}

// やってみよう
// 1. 1 → 3 と変えると、矢印が向きを変えるまで何秒かかる？ ← で忘れる速さを変えると？
// 2. V で「いちばん近い所」にすると、だれのじゃまになる？
// 3. C で地図を消すと、はじめの待つ場所はなぜ落ちつかない？
// 4. 車いすやベビーカーの通り道は、人数が少なくても大事。点のつけ方をどう変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let H = [0, 1, 2].map((p) => { let h = makeHall12(p + 5); for (let i = 0; i < 1500; i++) step12(h, 0.1, p, 60); return h; }); let err = [], str = []; H.forEach((h, p) => FLOW12[p].forEach((f) => { for (let k = 1; k < f[0].length; k++) { let a = f[0][k - 1], b = f[0][k], th = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let u of [0.4, 0.5, 0.6]) { let x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, r = flowAt12(h.m, Math.floor(y / CELL12) * NX12 + Math.floor(x / CELL12)); err.push(Math.abs(angDiff(r[0], th))); str.push(r[1]); } } }));
  check('植えた流れの向きが、地図からもどる（ずれは平均 0.12 ラジアン未満）', meanOf(err) < 0.12 && Math.max(...err) < 0.4); check('一方向の流れでは、そろい具合が 1 に近い', meanOf(str) > 0.95); let z = blank12(); note12(z, 3.1, 3.1, 0.4, 1); note12(z, 3.1, 3.1, 0.4 + Math.PI, 1); let q = 6 * NX12 + 6; check('向かい合う 2 人では、矢印は打ち消しあう（人数は残る）', near(flowAt12(z, q)[1], 0, 1e-12) && near(z.n[q], 2)); let c = blank12(); note12(c, 3.1, 3.1, 3.1, 1); note12(c, 3.1, 3.1, -3.1, 1); check('円の上の平均：3.1 と −3.1 の平均は 0 でなく π', near(Math.abs(flowAt12(c, q)[0]), Math.PI, 1e-9));
  let S = H.map((h) => choose12(h.m, false)), N = H.map((h) => choose12(h.m, true)); check('待つ場所は、混み具合が最大の 1 割より少なく、出入口から 1.6 m 以上', S.every((s) => s.busy < 0.1 && DOOR12.every((d) => Math.hypot(d[0] - s.x, d[1] - s.y) >= 1.6))); check('流れを見ずに近い所をえらぶと、昼は混み具合が 4 倍より大きい', N[1].busy > 4 * S[1].busy && N[1].busy > 0.1); let h = H[0]; for (let i = 0; i < 3000; i++) step12(h, 0.1, 2, 30); let r = flowAt12(h.m, Math.floor(3.8 / CELL12) * NX12 + Math.floor(11.4 / CELL12)); check('忘れるので、朝から夕方に変わると、矢印も逆を向く', r[1] > 0.9 && Math.cos(r[0]) < -0.8); reportSelfTest();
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
