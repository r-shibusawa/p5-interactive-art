// ============================================
// 03 光の色と明るさ ─ 色温度 [K]（低いとだいだい色、高いと青白い）と照度 [lx] を変えて、夜の部屋を照らす。
// 光の色は、熱した黒い物体の光（黒体）を波長ごとに足して計算。「低い照度には低い色温度が快い」というクルーゾフの図（1941）は有名だが、のちの再分析は支持していない。
// そこで 2 つの合成の世界を用意：世界 1 は「図のとおりの組み合わせの効果がある」、世界 2 は「明るさだけで決まる」。評価から見分けられる？
// ← → 色温度　↑↓ 照度　Z 世界を変える　N 評価をやり直す　クリック 図の上の点へ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const NOISE03 = 0.9;                     // ★ 合成の評価者の答えのばらつき（−3〜3 の評価に対して）
let cct03 = 2700, lux03 = 150, world03 = 0, seed03 = 1, clock03 = 0, t03 = 0, data03 = null, strip03 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); for (let i = 0; i < 60; i++) strip03.push(lampCol03(bbLin03(1800 * Math.pow(10000 / 1800, i / 59)))); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { cct03 = 2700; lux03 = 150; world03 = 0; seed03 = 1; clock03 = 0; t03 = 0; data03 = survey03(0, 1); }
function hump03(x, m, a, b) { let t = (x - m) * (x < m ? a : b); return Math.exp(-0.5 * t * t); }
function bbLin03(T) {                    // 黒体の光 → [赤, 緑, 青]（sRGB の線形の値、明るさ Y = 1）。色を感じる 3 つの曲線は、山の足し算による近似
  let X = 0, Y = 0, Z = 0; for (let l = 380; l <= 780; l += 5) { let p = 1e13 / (Math.pow(l, 5) * (Math.exp(1.4388e7 / (l * T)) - 1)); X += p * (0.362 * hump03(l, 442, 0.0624, 0.0374) + 1.056 * hump03(l, 599.8, 0.0264, 0.0323) - 0.065 * hump03(l, 501.1, 0.049, 0.0382)); Y += p * (0.821 * hump03(l, 568.8, 0.0213, 0.0247) + 0.286 * hump03(l, 530.9, 0.0613, 0.0322)); Z += p * (1.217 * hump03(l, 437, 0.0845, 0.0278) + 0.681 * hump03(l, 459, 0.0385, 0.0725)); }
  X /= Y; Z /= Y; return [3.2406 * X - 1.5372 - 0.4986 * Z, -0.9689 * X + 1.8758 + 0.0415 * Z, 0.0557 * X - 0.204 + 1.057 * Z];
}
function xyOf03(T) { let [r, g, b] = bbLin03(T), X = 0.4124 * r + 0.3576 * g + 0.1805 * b, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = 0.0193 * r + 0.1192 * g + 0.9505 * b, s = X + Y + Z; return [X / s, Y / s]; }   // 色度座標
function enc03(v) { v = clampv(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
function lampCol03(c) { let m = Math.max(...c); return c.map((v) => enc03(v / m)); }     // いちばん強い成分を 255 にそろえた色
function litCol03(base, c, e) {          // 物の色（0〜255）を光 c と明るさ e（0〜1）で照らす。目のなれを、光の色を少し白へ寄せて表す（この教材で決めた模型）
  let m = Math.max(...c); return base.map((v, i) => enc03(Math.pow(v / 255, 2.2) * Math.pow(Math.max(0, c[i]) / m, 0.7) * (0.03 + 1.1 * e)));
}
function like03(w, T, E) {               // 植えつけた「快さ」（−3〜3）。x = 照度、c = 色温度を −1〜1 にしたもの
  let x = nx03(E), c = nc03(T); return w === 0 ? 0.6 + 0.4 * x + 1.6 * x * c - 0.8 * c * c : 1.0 + 1.0 * x - 0.9 * x * x;
}
function nx03(E) { return (Math.log10(E) - 2.1) / 0.9; }          // 10^1.2〜10^3 lx → −1〜1
function nc03(T) { return (Math.log(T) - Math.log(4243)) / Math.log(10000 / 4243); }   // 1800〜10000 K → −1〜1
function survey03(w, seed) {             // 合成の評価者 24 人 × 25 の部屋（照度 5 × 色温度 5）→ 部屋ごとの平均と、あてはめ
  rngPush(300 + 7 * seed + w); let cells = [], xs = [], ys = []; let who = []; for (let r = 0; r < 24; r++) who.push(0.5 * randn());
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { let E = Math.pow(10, 1.2 + 0.45 * i), T = 1800 * Math.pow(10000 / 1800, j / 4), x = nx03(E), c = nc03(T), s = 0; for (let r = 0; r < 24; r++) { let v = like03(w, T, E) + who[r] + NOISE03 * randn(); s += v; xs.push([1, x, c, x * x, c * c, x * c]); ys.push(v - who[r]); } cells.push([E, T, s / 24]); }
  rngPop(); let f = fitLsq(xs, ys); return { cells, b: f.b[5], t: f.b[5] / f.se[5], bright: f.b[1] };   // b = 照度 × 色温度 の組み合わせの効果、t = その確からしさ
}
function region03(e) { return [1900 + 1000 * e, 2500 + 7500 * Math.pow(e, 0.8)]; }         // クルーゾフの図の「形だけ」をまねた帯の [下の端, 上の端] K（e = 照度の目もり 0〜1。数値は読みとれない略図）

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; t03 += dt; if (autoOn) { clock03 += dt; let a = (clock03 * 2 * Math.PI) / 18; cct03 = Math.exp(Math.log(4243) + Math.log(10000 / 4243) * 0.9 * Math.sin(a)); lux03 = Math.pow(10, 2.1 + 0.8 * Math.sin(2 * a + 0.6)); let w = Math.floor(clock03 / 9) % 2; if (w !== world03) { world03 = w; data03 = survey03(w, seed03); } }
  let c = bbLin03(cct03), e = clampv((Math.log10(lux03) - 0.8) / 2.4, 0, 1); yukaBg(); hudTitle('光の色と明るさ', '← → 色温度　↑↓ 照度　Z 世界を変える　N 評価をやり直す　クリック 図の上の点へ　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.55, h = height - 196, L = (b) => litCol03(b, c, e);
  clipBox(x, y, w, h, 16, () => {
    gradBox(x, y, w, h * 0.72, L([226, 214, 190]), L([240, 226, 198])); gradBox(x, y + h * 0.72, w, h * 0.28, L([172, 178, 120]), L([146, 152, 92])); gradBox(x + w * 0.07, y + h * 0.1, w * 0.27, h * 0.42, [26, 34, 68], [58, 62, 100]); noStroke(); fill(250, 244, 214); ellipse(x + w * 0.27, y + h * 0.2, 30, 30); noFill(); stroke(...L([150, 112, 70])); strokeWeight(9); rect(x + w * 0.07, y + h * 0.1, w * 0.27, h * 0.42); line(x + w * 0.205, y + h * 0.1, x + w * 0.205, y + h * 0.52);
    let lc = lampCol03(c), lx = x + w * 0.6, ly = y + h * 0.27; softDot(lx, ly, h * 0.75, lc, 0.18 + 0.5 * e); stroke(...L([70, 60, 50])); strokeWeight(2); line(lx, y, lx, ly - 40); noStroke(); fill(...mixCol([60, 54, 50], lc, 0.35 + 0.65 * e)); ellipse(lx, ly, 132, 92); stroke(...mixCol(lc, INK, 0.3), 120); strokeWeight(1); noFill(); for (let k = 1; k < 4; k++) ellipse(lx, ly, 132, (92 * k) / 4);
    noStroke(); fill(...L([150, 104, 62])); rect(x + w * 0.4, y + h * 0.72, w * 0.42, h * 0.045, 6); rect(x + w * 0.44, y + h * 0.76, w * 0.02, h * 0.13); rect(x + w * 0.76, y + h * 0.76, w * 0.02, h * 0.13);
    fill(...L([236, 236, 230])); rect(x + w * 0.47, y + h * 0.65, 44, h * 0.07, 6); for (let k = 0; k < 3; k++) { fill(...L([[222, 104, 40], [226, 140, 50], [212, 86, 40]][k])); ellipse(x + w * (0.6 + 0.05 * k), y + h * 0.69, 44, 38); fill(...L([90, 130, 60])); ellipse(x + w * (0.6 + 0.05 * k), y + h * 0.66, 18, 8); } fill(...L([74, 106, 160])); rect(x + w * 0.74, y + h * 0.58, 32, h * 0.14, 8); fill(...L([110, 152, 84])); for (let k = 0; k < 7; k++) ellipse(x + w * 0.74 + 16 + 34 * Math.sin(k * 1.9), y + h * 0.52 + 16 * Math.cos(k * 2.3), 38, 18);
    critter(x + w * 0.28, y + h * 0.96, h * 0.3, L([226, 186, 140]), { look: [0.7, -0.3], blink: t03 % 4 < 0.12 ? 1 : 0 });
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16); let sy = y + h + 18; strip03.forEach((q, i) => { noStroke(); fill(...q); rect(x + (w * i) / 60, sy, w / 60 + 0.7, 22); }); let px = x + (w * Math.log(cct03 / 1800)) / Math.log(10000 / 1800); fill(...INK); triangle(px, sy + 20, px - 8, sy + 34, px + 8, sy + 34); say('1800 K', x, sy + 48, DIMC, 13); say('10000 K', x + w, sy + 48, DIMC, 13, RIGHT); say(fmtN(cct03, 0) + ' K ・ ' + fmtN(lux03, 0) + ' lx', x + w / 2, sy + 54, INK, 19, CENTER);
  // ---- 右上：照度 × 色温度 の図
  let rx = x + w + 60, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.45, x0: 1, x1: 3.2, y0: Math.log(1600), y1: Math.log(11500) }; plotAxes(g, '照度 [lx]（対数めもり）', '色温度 [K]：円の大きさと色 = 合成の評価の平均', [], []); [10, 100, 1000].forEach((v) => say(v, gX(g, Math.log10(v)), g.y + g.h + 16, DIMC, 12, CENTER)); [2000, 4000, 8000].forEach((v) => say(v, g.x - 5, gY(g, Math.log(v)) + 4, DIMC, 12, RIGHT));
  let pts = []; for (let i = 0; i <= 20; i++) { let q = region03(i / 20); pts.push([gX(g, 1 + (2.2 * i) / 20), gY(g, Math.log(Math.min(10000, q[1])))]); } for (let i = 20; i >= 0; i--) { let q = region03(i / 20); pts.push([gX(g, 1 + (2.2 * i) / 20), gY(g, Math.log(q[0]))]); } noStroke(); fill(...KIGI, 60); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); say('クルーゾフの図の形（略図）', g.x + g.w - 8, gY(g, Math.log(2230)) + 4, KIGI.map((v) => v * 0.75), 12, RIGHT);
  for (let q of data03.cells) { let v = clampv(q[2] / 2, -1, 1); stroke(255); strokeWeight(1); fill(...(v > 0 ? mixCol([240, 226, 190], KAKI, v) : mixCol([226, 226, 224], AIIRO, -v))); let s = 10 + 13 * Math.abs(v); ellipse(gX(g, Math.log10(q[0])), gY(g, Math.log(q[1])), s, s); } noFill(); stroke(...INK); strokeWeight(3); ellipse(gX(g, Math.log10(lux03)), gY(g, Math.log(cct03)), 32, 32);
  let q = g.y + g.h + 58; say('合成の世界 ' + (world03 + 1) + '：' + (world03 ? '明るさだけで決まる' : '図のとおり、組み合わせで決まる'), rx, q, KAKI, 17); panelBox(rx, q + 14, rw, 78); say('照度 × 色温度 の組み合わせの効果', rx + 14, q + 38, INK, 14); say(fmtN(data03.b, 2), rx + 14, q + 74, INK, 26); say('確からしさ t = ' + fmtN(data03.t, 1), rx + rw - 14, q + 70, Math.abs(data03.t) > 3 ? KAKI : DIMC, 17, RIGHT);
  sayBox(Math.abs(data03.t) > 3 ? '|t| > 3：組み合わせの効果が、はっきり見える。この世界なら、図のような帯がデータから出てくる。' : '|t| ≤ 3：組み合わせの効果は見えない。明るさの効果（' + fmtN(data03.bright, 2) + '）だけ。のちの再分析も、図の帯を支持していない。', rx, q + 118, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let rx = 40 + width * 0.55 + 60, u = (mouseX - rx) / (width - rx - 40), v = 1 - (mouseY - 122) / (height * 0.45); if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { lux03 = Math.pow(10, 1 + 2.2 * u); cct03 = clampv(1600 * Math.pow(11500 / 1600, v), 1800, 10000); autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('light_mood', restart03)) return false;
  if (key === LEFT_ARROW) cct03 = Math.max(1800, cct03 / 1.06); else if (key === RIGHT_ARROW) cct03 = Math.min(10000, cct03 * 1.06); else if (key === UP_ARROW) lux03 = Math.min(1500, lux03 * 1.25); else if (key === DOWN_ARROW) lux03 = Math.max(10, lux03 / 1.25); else if (key === 'z' || key === 'Z') { world03 = 1 - world03; data03 = survey03(world03, seed03); } else if (key === 'n' || key === 'N') { seed03++; data03 = survey03(world03, seed03); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2700 K と 6500 K で、柿の色と青い花びんはどう変わる？ 光の色は、物の色も変える
// 2. Z で世界を変えて、25 個の円の並び方をくらべよう。どちらが「斜め」？
// 3. ★ NOISE03 を 4 にすると、世界 1 の t はどうなる？ ばらつきが大きいと、ある効果も見えにくい
// 4. 有名な図は、なぜ長く信じられるのだろう。だれが、どんな条件で、何人に聞いたかを確かめよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let Ts = [1800, 2500, 3500, 5000, 6500, 8000, 10000], c = Ts.map(bbLin03), r = c.map((v) => v[0] / Math.max(1e-4, v[2]));
  check('色温度が上がると、赤 ÷ 青 はいつも下がる', r.every((v, i) => i === 0 || v < r[i - 1])); let w = bbLin03(6500); check('6500 K の光はほぼ白：赤・緑・青が 1 から ±6 % 以内', w.every((v) => near(v, 1, 0.06)) && c[0][0] > 2);
  let a = xyOf03(2856), b = xyOf03(6500); check('色度座標：2856 K → (0.447, 0.408)、6500 K → (0.313, 0.324) から ±0.004', near(a[0], 0.4476, 0.004) && near(a[1], 0.4074, 0.004) && near(b[0], 0.3135, 0.004) && near(b[1], 0.3237, 0.004));
  let s0 = [], s1 = []; for (let s = 1; s <= 10; s++) { s0.push(survey03(0, s)); s1.push(survey03(1, s)); } check('世界 1：植えつけた組み合わせの効果 1.6 を、10 回とも ±0.3 以内で取りもどす（t > 10）', s0.every((q) => near(q.b, 1.6, 0.3) && q.t > 10));
  check('世界 2：組み合わせの効果はない。10 回のうち 9 回以上で |t| ≤ 3、平均は 0 ± 0.1', s1.filter((q) => Math.abs(q.t) <= 3).length >= 9 && near(meanOf(s1.map((q) => q.b)), 0, 0.1)); check('世界 2 でも、明るさの効果 1.0 は見つかる（±0.2）', s1.every((q) => near(q.bright, 1, 0.2)));
  check('6500 K・明るい部屋では、灰色の物はほぼ灰色に見える', (() => { let g = litCol03([200, 200, 200], w, 0.6); return Math.max(...g) - Math.min(...g) < 8 && g[0] > 80; })());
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
// ---- 直線や曲線のあてはめ（最小二乗法）
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
function fitLsq(xs, y) {                 // 最小二乗法：y ≒ Σ b_k·x_k → { b: 係数, se: 係数の標準誤差, rss: 残りの 2 乗和 }
  let k = xs[0].length, a = [], v = []; for (let i = 0; i < k; i++) { a.push([]); v.push(0); for (let j = 0; j < k; j++) { let s = 0; for (let r of xs) s += r[i] * r[j]; a[i].push(s); } for (let r = 0; r < xs.length; r++) v[i] += xs[r][i] * y[r]; }
  let b = solveLin(a, v), rss = 0; xs.forEach((r, i) => { let p = 0; r.forEach((q, j) => (p += q * b[j])); rss += (y[i] - p) * (y[i] - p); });
  let s2 = rss / Math.max(1, xs.length - k), se = b.map((_, i) => Math.sqrt(Math.max(0, s2 * solveLin(a, b.map((_, j) => (i === j ? 1 : 0)))[i]))); return { b, se, rss };
}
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
