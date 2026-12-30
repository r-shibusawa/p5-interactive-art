// ============================================
// 14 気配の音 🔊 ─ 静かなロボットは、うしろから来ると気づかれにくい。でも、いつも大きな音は、まわりじゅうのじゃまになる。
// 3 では、人までの距離と向きで音を変える。遠ければ小さく、近づくと少し大きく。こちらが見えていそうな人には、ひかえめに。静かな部屋では、上限も下げる。
// 音は、壁のない所なら、距離が 2 倍で約 6 dB 小さくなる。dB の数字はこの画面の中だけの目盛りで、本当の大きさは測っていない。気づきやすさは、この教材で決めた模型。
// 音に気づきにくい人もいる。光・動き・ゆっくりさと組み合わせて使う。
// 1 モーターだけ　2 いつも大きく　3 距離と向きで　← → まわりのざわめき　Q・クリック 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const LOW14 = 34, TOP14 = 58;            // ★ 出す音の、いちばん小さい値と上限（1 m の所での dB。この画面の目盛り）
const OVER14 = 13;                       // ★ ざわめきより何 dB 大きい所までにするか
const FAR14 = 3.2, CLOSE14 = 1.4;        // ★ 大きくし始める距離と、上限になる距離（m）
const WAY14 = ['モーターだけ', 'いつも大きく', '距離と向きで'], LOOP14 = [[1.2, 1.3], [12.8, 1.3], [12.8, 5.7], [1.2, 5.7], [1.2, 1.3]];
let way14 = 0, room14 = 42, sc14 = null, clock14 = 0, left14 = 0, sum14 = {}, wave14 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { way14 = 0; room14 = 42; clock14 = 0; left14 = 0; wave14 = []; sc14 = start14(1); }

// ---- 音の模型
function atEar14(src, r) { return src - 20 * Math.log10(Math.max(0.3, r)); }     // 1 m で src dB の音が、r m 先で何 dB か（壁のはね返りなし）
function sees14(p, x, y) { return Math.hypot(x - p.x, y - p.y) < 4 && Math.abs(angDiff(Math.atan2(y - p.y, x - p.x), p.th)) < 1.05; }
function emit14(d, seen, room) { let top = clampv(room + OVER14, LOW14, TOP14); return LOW14 + (top - LOW14) * smooth01((FAR14 - d) / (FAR14 - CLOSE14)) * (seen ? 0.35 : 1); }   // 距離 d の人のために出す大きさ。静かな所では、上限も下げる
function source14(s, way, room) { return way === 0 ? LOW14 : way === 1 ? TOP14 : Math.max(LOW14, ...s.a.map((p) => emit14(Math.hypot(p.x - s.x, p.y - s.y), sees14(p, s.x, s.y), room))); }   // いちばん要る人に合わせる
function heed14(L, room, seen) { return 1.6 / (1 + Math.exp(-(L - room - 2) / 1.5)) + (seen ? 1.2 : 0); }   // 1 秒あたりの気づきやすさ
function start14(seed) { rngPush(seed * 211); let a = []; for (let i = 0; i < 9; i++) { let q = i < 5 ? [2.6 + 2.2 * i, 2.35] : [3.7 + 2.2 * (i - 5), 4.7]; a.push({ x: q[0] + 0.5 * (rnd() - 0.5), y: q[1] + 0.3 * (rnd() - 0.5), th: (i < 5 ? Math.PI / 2 : -Math.PI / 2) + 0.9 * (rnd() - 0.5) + (rnd() < 0.15 ? Math.PI : 0), knew: null, shock: false, met: false, low: 9, col: rndInt(8) }); } let st = rngState; rngPop(); return { a, s: 0, t: 0, x: 1.2, y: 1.3, th: 0, st, noisy: 0, src: LOW14, done: false }; }
function step14(s, dt, way, room) {      // 固定 0.05 秒。気づいた人は、少し壁側へ寄る絵になる
  if (s.done) return; s.t += dt; s.s += 0.9 * dt; let p = alongPts(LOOP14, s.s); s.x = p[0]; s.y = p[1]; s.th += clampv(angDiff(p[2], s.th), -4 * dt, 4 * dt); s.src = source14(s, way, room); rngSaved.push(rngState); rngState = s.st;
  for (let q of s.a) { let d = Math.hypot(q.x - s.x, q.y - s.y), L = atEar14(s.src, d); q.low = Math.min(q.low, d); s.noisy += Math.max(0, L - room - 3) * dt; let u = rnd(); if (q.knew === null && u < 1 - Math.exp(-heed14(L, room, sees14(q, s.x, s.y)) * dt)) q.knew = d; if (d < 1.3 && !q.met) { q.met = true; q.shock = q.knew === null; } } s.st = rngState; rngPop(); if (s.s >= lenPts(LOOP14)) s.done = true;
}
function many14(way, room, n) { let know = 0, all = 0, noisy = 0, far = 0; for (let k = 0; k < n; k++) { let s = start14(k + 20); while (!s.done) step14(s, 0.05, way, room); for (let q of s.a) if (q.met) { all++; if (!q.shock) { know++; far += q.knew; } } noisy += s.noisy / n; } return { know: know / all, noisy, far: know ? far / know : 0 }; }   // 1.3 m まで来る前に気づいていた割合、じゃまの合計、気づいた距離
function table14() { let id = room14; if (!sum14[id]) sum14[id] = [0, 1, 2].map((w) => many14(w, room14, 12)); return sum14[id]; }

function draw() {
  let dt = frameSec(), s = sc14; clock14 += dt; if (autoOn) way14 = Math.floor(clock14 / 13) % 3; left14 = Math.min(left14 + dt * 1.2, 0.2); while (left14 >= 0.05) { step14(s, 0.05, way14, room14); left14 -= 0.05; } if (s.done) { sc14 = start14(Math.floor(clock14) + 2); s = sc14; } if (frameCount % 26 === 0) wave14.push([s.x, s.y, 0, s.src]); for (let q of wave14) q[2] += dt * 2.4; wave14 = wave14.filter((q) => q[2] < reach14(q[3]));
  let heard = Math.max(...s.a.map((p) => atEar14(s.src, Math.hypot(p.x - s.x, p.y - s.y)))); if (audioCtx) setBank([[294, 1], [440, 0.6], [587, 0.25]], 0.55 * Math.min(1, Math.pow(10, (Math.min(TOP14, heard) - TOP14) / 20)));
  asaBg(); hudTitle('気配の音', '1〜3 音の出し方　← → まわりのざわめき　Q・クリック 音　A 自動　R はじめから　S 画像を保存'); drawChips(WAY14, way14, 30, 80); let w = width - 60, h1 = (height - 166) * 0.6, k = Math.min(w / 14, h1 / 7), b = [30, 120, w, h1], v = { k, x: 30 + (w - 14 * k) / 2, y: 120 + (h1 - 7 * k) / 2 }; clipBox(...b, 10, () => gallery14(b, v)); let y2 = 134 + h1, h2 = height - 44 - y2; law14(30, y2, w * 0.36, h2); score14(44 + w * 0.36, y2, w * 0.64 - 14, h2); soundBadge(30); say('dB は、この画面の中だけの目盛り', 420, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function reach14(src) { return clampv(Math.pow(10, (src - room14 - 2) / 20), 0.25, 9); }   // ざわめきより 2 dB 大きく聞こえる距離
function gallery14(b, v) {
  floorTiles(b, v, [240, 238, 230]); let s = sc14; noStroke(); for (let i = 0; i < 6; i++) { let x = 3 + i * 1.7, c = [SORA, UME, YAMA, LEAF, [130, 104, 160], ORNG][i]; fill(52, 76, 108, 36); rect(mX(v, x) + 5, mY(v, 3.2) + 4, 1.0 * v.k, 0.62 * v.k, 4); fill(...PANEL); rect(mX(v, x), mY(v, 3.2), 1.0 * v.k, 0.62 * v.k, 4); fill(...c, 210); ellipse(mX(v, x + 0.36), mY(v, 3.51), 0.34 * v.k, 0.34 * v.k); fill(...mixCol(c, PANEL, 0.4)); rect(mX(v, x + 0.52), mY(v, 3.36), 0.26 * v.k, 0.3 * v.k); }   // まん中の展示台
  stroke(...LINEC); strokeWeight(3); polyline(LOOP14.map((p) => [mX(v, p[0]), mY(v, p[1])])); noStroke(); fill(...YAMA, 34); let R = reach14(s.src); ellipse(mX(v, s.x), mY(v, s.y), 2 * R * v.k, 2 * R * v.k); for (let q of wave14) { noFill(); stroke(214, 150, 20, 190 * (1 - q[2] / reach14(q[3]))); strokeWeight(2.5); ellipse(mX(v, q[0]), mY(v, q[1]), 2 * q[2] * v.k, 2 * q[2] * v.k); }
  robotTop(v, s.x, s.y, s.th); for (let p of s.a) { let d = Math.hypot(p.x - s.x, p.y - s.y), L = atEar14(s.src, d), turn = p.knew !== null && d < 4 ? clampv(angDiff(Math.atan2(s.y - p.y, s.x - p.x), p.th), -1, 1) : 0; personTop(v, p.x, p.y, p.th + turn, FUKU[p.col]); if (p.knew !== null && !p.shock && d < 2.6) sayTag('気づいた', mX(v, p.x), mY(v, p.y) - 0.34 * v.k, OKC); else if (p.shock && d < 1.7) sayTag('わっ', mX(v, p.x), mY(v, p.y) - 0.34 * v.k, BADC); else if (L > room14 + 9 && d > 2) sayTag('うるさいな', mX(v, p.x), mY(v, p.y) - 0.34 * v.k, UMED); } say('だいだいの輪 = ざわめきの中でも聞こえる範囲　　いま ' + fmtN(s.src, 0) + ' dB（1 m の所）', b[0] + 16, b[1] + b[3] - 12, INK, 13);
}
function law14(x, y, w, h) {
  sheet(x, y, w, h, '人までの距離と、出す大きさ'); let g = { x: x + 44, y: y + 52, w: w - 62, h: h - 102, x0: 0, x1: 7, y0: 25, y1: 65 }, xs = rangeN(71).map((i) => i / 10); plotAxes(g, '距離（m）', '', [0, 2, 4, 6], [30, 40, 50, 60]); let on = way14 === 2; drawCurve(g, xs.map((d) => (way14 === 0 ? LOW14 : way14 === 1 ? TOP14 : emit14(d, false, room14))), ORNG, 3.5, xs); if (on) drawCurve(g, xs.map((d) => emit14(d, true, room14)), SORA, 2.5, xs); dashLine(g.x, gY(g, room14), g.x + g.w, gY(g, room14), DIMC, 1.5); say('ざわめき', g.x + g.w - 6, gY(g, room14) - 6, DIMC, 12, RIGHT); say(on ? '橙 = 見えていない人へ　青 = 見えている人へ' : '橙 = 出す大きさ（dB）', x + 16, y + 44, DIMC, 12);
}
function score14(x, y, w, h) {
  sheet(x, y, w, h, '合成の 108 人（9 人 × 12 回）でくらべる'); say('来る前に気づいた割合', x + 0.2 * w, y + 50, OKC, 12); say('うるさかった量', x + 0.6 * w, y + 50, UMED, 12); let T = table14(), top = Math.max(1, ...T.map((q) => q.noisy)); T.forEach((q, i) => { let Y = y + 76 + i * 27; say(WAY14[i], x + 16, Y, i === way14 ? ORND : INK, 14); hbar(x + 0.2 * w, Y - 11, w * 0.28, 12, q.know, LEAF); say(Math.round(q.know * 100) + ' %', x + 0.49 * w, Y, INK, 14); hbar(x + 0.6 * w, Y - 11, w * 0.28, 12, q.noisy / top, UME); say(fmtN(q.noisy, 0), x + 0.89 * w, Y, INK, 14); });
  drawKnob('room', x + 20, y + h - 20, w * 0.42, room14, 34, 56, 'まわりのざわめき', fmtN(room14, 0) + ' dB'); if (h > 180) sayBox('音だけで全員に伝わるとは限らない。', x + 0.52 * w, y + h - 44, w * 0.46, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way14 = c; autoOn = false; } else if (knobGrab()) { autoOn = false; mouseDragged(); } firstClick(); return false; }
function mouseDragged() { if (knobHeld === 'room') room14 = Math.round(knobValue('room') / 2) * 2; return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('sound-presence', restart14)) return false; if (key === 'q' || key === 'Q') { toggleSound(); return false; } if (key >= '1' && key <= '3') way14 = +key - 1; else if (key === RIGHT_ARROW) room14 = Math.min(56, room14 + 2); else if (key === LEFT_ARROW) room14 = Math.max(34, room14 - 2); else return false; autoOn = false; return false;
}

// やってみよう
// 1. 音を入れて、1・2・3 を聞きくらべよう（音量は小さめから）
// 2. → でざわめきを 52 に。3 でも気づかれない人が出てくる。どうする？
// 3. 上限 TOP14 を上げると、気づく割合とうるささは、どちらが先に大きく変わる？
// 4. 音のほかに、気配を伝えるものを 3 つ考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ds = rangeN(80).map((i) => i * 0.1); check('距離が 2 倍で、約 6 dB 小さくなる', near(atEar14(50, 2) - atEar14(50, 4), 20 * Math.log10(2), 1e-9) && Math.abs(20 * Math.log10(2) - 6.02) < 0.01); check('出す音は、近いほど大きいか同じで、上限をこえない（どのざわめきでも）', [36, 42, 56].every((m) => [true, false].every((u) => ds.every((d, i) => (!i || emit14(d, u, m) <= emit14(ds[i - 1], u, m) + 1e-12) && emit14(d, u, m) <= Math.min(TOP14, m + OVER14) + 1e-9 && emit14(d, u, m) >= LOW14 - 1e-9))));
  check('耳に届く音も、近づくほど大きい', ds.every((d, i) => i < 4 || atEar14(emit14(d, false, 42), d) < atEar14(emit14(ds[i - 1], false, 42), ds[i - 1]))); check('見えている人への音は、見えていない人への音より大きくない', ds.every((d) => emit14(d, true, 42) <= emit14(d, false, 42)));
  let T = [0, 1, 2].map((w) => many14(w, 42, 12)); check('来る前に気づいた割合：モーターだけ ＜ 距離と向きで（差は 0.15 より大きい）', T[2].know > T[0].know + 0.15); check('うるさかった量：距離と向きで ＜ いつも大きく の 7 割', T[2].noisy < 0.7 * T[1].noisy); check('モーターだけなら、うるさくはない', T[0].noisy < 0.1 * T[2].noisy); let a = many14(2, 42, 3), b = many14(2, 42, 3); check('同じ種なら同じ結果', a.know === b.know && a.noisy === b.noisy); reportSelfTest();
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? INK : DIMC, 13); }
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
