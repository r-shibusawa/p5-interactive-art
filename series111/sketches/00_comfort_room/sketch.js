// ============================================
// 00 心地よさの全体像 ─ 温度・明るさ・音・空気・人（ひとりの広さ）の 5 つが重なる部屋。
// 5 つの点数（0〜1）を 1 つにまとめるとき、「平均する」のか「いちばん弱い所で決まる」のかで、答えも、次に直す所も変わる。
// 点数の曲線も、まとめ方も、この教材で決めた模型（合成）。本物の人の心地よさをはかるものではない。
// 1〜5 えらぶ　← → 値を変える　↑↓ まとめ方　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

// ★ [名前, 単位, 小さい端, 大きい端, はじめの値, 目もり, 悪い値（自動デモで使う）]
const FAC00 = [['温度', '°C', 10, 36, 23, 0.5, 33], ['明るさ', 'lx', 10, 3000, 400, 0, 12], ['音', 'dB', 30, 85, 40, 1, 76], ['空気（CO₂）', 'ppm', 420, 3000, 600, 60, 2700], ['ひとりの広さ', 'm²', 2, 12, 8, 0.5, 2]];
const COL00 = [KAKI, [204, 160, 54], KUWA, AIIRO, TATAMI];
const PLIST00 = [[1, '平均する'], [0, 'かけ合わせる（幾何平均）'], [-4, '弱い所を重く見る'], [-Infinity, 'いちばん弱い所で決まる']];   // ★ べき平均の指数 p と名前
let val00 = [], sel00 = 0, agg00 = 0, clock00 = 0, t00 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { val00 = FAC00.map((f) => f[4]); sel00 = 0; agg00 = 0; clock00 = 0; t00 = 0; }
function score00(i, v) {                 // 値 → 点数 0〜1（この教材で決めた曲線）
  if (i === 0) return Math.exp(-Math.pow((v - 23) / 5, 2));
  if (i === 1) return Math.exp(-Math.pow(Math.log10(v / 400) / 0.8, 2));
  if (i === 2) return 1 / (1 + Math.exp((v - 60) / 5));
  if (i === 3) return 1 / (1 + Math.exp((v - 1500) / 260));
  return 1 - Math.exp(-Math.pow(v / 3.5, 2));
}
function powMean00(s, p) {               // べき平均。p = 1 平均、p = 0 幾何平均、p → −∞ 最小
  if (p === -Infinity) return Math.min(...s); s = s.map((v) => Math.max(v, 1e-4)); if (p === 0) return Math.exp(meanOf(s.map(Math.log))); return Math.pow(meanOf(s.map((v) => Math.pow(v, p))), 1 / p);
}
function gains00(s, p) { let b = powMean00(s, p); return s.map((_, i) => powMean00(s.map((v, j) => (j === i ? 1 : v)), p) - b); }   // 1 つだけ満点に直したときの伸び

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; t00 += dt; if (autoOn) { clock00 += dt; let k = Math.floor(clock00 / 5) % 5, u = (clock00 / 5) % 1; if (clock00 >= 25) { clock00 -= 25; agg00 = (agg00 + 3) % 4 === 3 ? 3 : 0; } sel00 = k; val00 = FAC00.map((f, i) => { let a = i === k ? smooth01(Math.min(u * 3.2, (1 - u) * 4)) : 0; return i === 1 ? f[4] * Math.pow(f[6] / f[4], a) : f[4] + (f[6] - f[4]) * a; }); }
  yukaBg(); hudTitle('心地よさの全体像', '1〜5 えらぶ　← → 値を変える　↑↓ まとめ方　A 自動　R はじめから　S 画像を保存');
  let s = val00.map((v, i) => score00(i, v)), x = 40, y = 90, w = width * 0.52, h = height - 178; room00(x, y, w, h, s);
  FAC00.forEach((f, i) => { let bx = x + (i + 0.5) * (w / 5), on = i === sel00; if (on) { noStroke(); fill(...COL00[i], 40); rect(bx - w / 10 + 4, y + h + 6, w / 5 - 8, 48, 10); } say((i + 1) + ' ' + f[0], bx, y + h + 26, on ? COL00[i] : DIMC, 14, CENTER); say(fmtN(val00[i], i === 0 || i === 4 ? 1 : 0) + ' ' + f[1], bx, y + h + 46, INK, 15, CENTER); });
  // ---- 右：5 つの点数と、まとめ方
  let rx = x + w + 40, rw = width - rx - 36; panelBox(rx, y, rw, height * 0.33); say('5 つの点数（0〜1）と、そこだけ直したときの全体の伸び', rx + 18, y + 26, INK, 14); let g = gains00(s, PLIST00[agg00][0]), top = argMax(g), rh = (height * 0.33 - 46) / 5;
  s.forEach((v, i) => { let q = y + 40 + (i + 0.5) * rh; say(FAC00[i][0], rx + 18, q + 5, i === sel00 ? COL00[i] : DIMC, 14); hbar(rx + 128, q - 5, rw * 0.42, 11, v, COL00[i]); say(fmtN(v), rx + 140 + rw * 0.42, q + 5, INK, 14); say('+' + fmtN(g[i]), rx + rw - 18, q + 5, g[top] > 0.02 && i === top ? KAKI : DIMC, 14, RIGHT); });
  let y2 = y + height * 0.33 + 20, h2 = height - 56 - y2; panelBox(rx, y2, rw, h2); say('全体の点：まとめ方でこんなに変わる', rx + 18, y2 + 26, INK, 14); let rowH = (h2 - 118) / 4;
  PLIST00.forEach((p, i) => { let q = y2 + 40 + i * rowH, on = i === agg00, m = powMean00(s, p[0]); if (on) { noStroke(); fill(...KAKI, 34); rect(rx + 8, q, rw - 16, rowH - 4, 8); } say((on ? '▶ ' : '　 ') + p[1], rx + 16, q + rowH * 0.36 + 3, on ? KAKI : INK, 14); hbar(rx + 36, q + rowH * 0.5, rw - 130, Math.min(14, rowH * 0.3), m, on ? KAKI : AIIRO); say(fmtN(m), rx + rw - 20, q + rowH * 0.5 + 14, on ? KAKI : INK, 22, RIGHT); });
  let low = argMin(s); sayBox(s[low] < 0.6 ? '「' + FAC00[low][0] + '」だけが悪い。平均では ' + fmtN(meanOf(s)) + ' でも、いちばん弱い所で決まる模型では ' + fmtN(s[low]) + '。ほかの 4 つをいくら良くしても、この模型では上がらない。' : '5 つともほどよい。どのまとめ方でも、答えはほとんど同じ。ちがいが出るのは、どれか 1 つが悪いとき。', rx + 18, y2 + h2 - 50, rw - 36, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function room00(x, y, w, h, s) {         // 部屋の絵：明るさ・温度の色・音の輪・空気のかすみ・人の数
  let lit = clampv((Math.log10(val00[1]) - 0.7) / 2.1, 0.12, 1), warm = (val00[0] - 23) / 13, wall = mixCol([238, 226, 200], warm > 0 ? [246, 184, 138] : [176, 204, 226], Math.abs(warm) * 0.8);
  clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h, wall, mixCol(wall, KIGI, 0.25)); let fy = y + h * 0.66; hills(x + w * 0.33, y + h * 0.12, w * 0.42, h * 0.44, 0.95); noFill(); stroke(...mixCol(KIGI, INK, 0.25)); strokeWeight(9); rect(x + w * 0.33, y + h * 0.12, w * 0.42, h * 0.44); strokeWeight(4); line(x + w * 0.54, y + h * 0.12, x + w * 0.54, y + h * 0.56);
    gradBox(x, fy, w, h * 0.34, mixCol(TATAMI, [240, 236, 190], 0.45), mixCol(TATAMI, [220, 206, 150], 0.25)); stroke(...mixCol(TATAMI, INK, 0.35)); strokeWeight(5); for (let i = 0; i <= 4; i++) line(x + w * (0.12 + 0.19 * i), fy, x + w * (-0.16 + 0.33 * i), y + h); strokeWeight(4); line(x, fy, x + w, fy);
    let lx = x + w * 0.16, ly = y + h * 0.2; stroke(...INK); strokeWeight(2); line(lx, y, lx, ly); noStroke(); fill(...mixCol([120, 110, 90], [255, 236, 180], lit)); ellipse(lx, ly + 26, 78, 58); softDot(lx, ly + 26, 60 + 200 * lit, [255, 226, 150], 0.5 * lit);
    let n = Math.round(24 / val00[4]); for (let i = 0; i < n; i++) { let u = (i + 0.5) / n, row = i % 2, cs = h * 0.2; critter(x + w * (0.08 + 0.84 * u), y + h * (0.83 + 0.12 * row), cs, mixCol([[222, 176, 128], [156, 178, 200], [178, 196, 142], [216, 160, 150]][i % 4], KIGI, 0.12), { look: [Math.sin(t00 * 0.7 + i * 2), 0], blink: (t00 * 0.9 + i * 1.7) % 4 < 0.12 ? 1 : 0, sq: 0.02 * Math.sin(t00 * 2 + i) }); }
    let sx = x + w * 0.88, sy = y + h * 0.5, loud = clampv((val00[2] - 35) / 45, 0, 1); noStroke(); fill(...INK); rect(sx - 22, sy - 30, 44, 78, 8); fill(...KIGI); ellipse(sx, sy + 18, 28 + 4 * loud * Math.sin(t00 * 9), 28 + 4 * loud * Math.sin(t00 * 9)); ellipse(sx, sy - 12, 14, 14); noFill(); for (let k = 0; k < 6; k++) { let u = (t00 * 0.35 + k / 6) % 1; stroke(...KUWA, 220 * loud * (1 - u)); strokeWeight(1 + 4 * loud); ellipse(sx, sy + 8, 40 + u * w * 0.75 * loud + 1, 40 + u * w * 0.75 * loud + 1); }
    let hz = clampv((val00[3] - 700) / 2300, 0, 1); for (let k = 0; k < 9; k++) softDot(x + w * ((k * 0.37 + t00 * 0.012 * (1 + k % 3)) % 1.2 - 0.1), y + h * (0.2 + 0.09 * k), h * 0.42, [150, 142, 120], 0.42 * hz);
    noStroke(); fill(18, 22, 50, 190 * (1 - lit)); rect(x, y, w, h);
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
}
function mousePressed() { let x = 40, w = width * 0.52; if (mouseX > x && mouseX < x + w && mouseY > 90) { sel00 = Math.min(4, Math.floor(((mouseX - x) / w) * 5)); autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('comfort_room', restart00)) return false; let f = FAC00[sel00];
  if (key >= '1' && key <= '5') sel00 = +key - 1; else if (key === UP_ARROW) agg00 = (agg00 + 3) % 4; else if (key === DOWN_ARROW) agg00 = (agg00 + 1) % 4;
  else if (key === LEFT_ARROW || key === RIGHT_ARROW) { let d = key === RIGHT_ARROW ? 1 : -1; val00[sel00] = clampv(f[5] ? val00[sel00] + d * f[5] : val00[sel00] * Math.pow(1.2, d), f[2], f[3]); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 音だけを 75 dB にしよう。「平均する」と「いちばん弱い所」で、全体の点はどれだけちがう？
// 2. 2 つの所を悪くして、1 つだけ直せるとしたら？ まとめ方ごとに「いちばん伸びる所」をくらべよう
// 3. ★ PLIST00 の −4 を −1 や −20 に変えると、どちらの模型に近づく？
// 4. ★ score00 の曲線は、だれの感じ方だろう？ 自分なら、どの曲線を、どう変える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(100); let ss = []; for (let i = 0; i < 60; i++) ss.push([0, 1, 2, 3, 4].map(() => 0.05 + 0.9 * rnd())); rngPop();
  let M = (s, p) => powMean00(s, p), same = [0.4, 0.4, 0.4, 0.4, 0.4];
  check('ばらばらの 60 組で：最小 < 弱い所を重く < 幾何平均 < 平均 < 最大（等号なし）', ss.every((s) => M(s, -Infinity) < M(s, -4) && M(s, -4) < M(s, 0) && M(s, 0) < M(s, 1) && M(s, 1) < Math.max(...s)));
  check('5 つとも同じ点なら、どのまとめ方でも同じ', PLIST00.every((p) => near(M(same, p[0]), 0.4, 1e-9)));
  check('べき平均：p → 0 は幾何平均へ、p = −200 は最小の 2 % 以内へ', ss.every((s) => near(M(s, 1e-5), M(s, 0), 1e-3) && M(s, -200) / Math.min(...s) < 1.02));
  check('いちばん弱い所で決まる模型：弱い所のほかを直しても、伸びは 0', ss.every((s) => { let g = gains00(s, -Infinity), k = argMin(s); return g[k] > 0 && g.every((v, i) => i === k || v === 0); }));
  check('平均の模型：伸びは、足りない分の 5 分の 1', ss.every((s) => gains00(s, 1).every((v, i) => near(v, (1 - s[i]) / 5, 1e-12))));
  check('はじめの部屋は 5 つとも 0.95 以上、悪い値は 5 つとも 0.35 以下', FAC00.every((f, i) => score00(i, f[4]) > 0.95 && score00(i, f[6]) < 0.35));
  check('点数はいつも 0〜1', FAC00.every((f, i) => { for (let k = 0; k <= 40; k++) { let v = score00(i, f[2] + ((f[3] - f[2]) * k) / 40); if (!(v >= 0 && v <= 1)) return false; } return true; }));
  reportSelfTest();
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
