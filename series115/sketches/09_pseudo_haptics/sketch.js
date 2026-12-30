// ============================================
// 09 目で重さを感じさせる ─ 手は 10 cm 動いたのに、画面の鉢は 6 cm しか上がらない。すると、同じ軽い手でも、鉢が重く感じられることがある。
// 表示の比 = 絵の動き ÷ 手の動き。1 なら何も変えていない。小さいほど「重そう」、大きいほど「軽そう」。
// ただし、変えすぎると手と絵のずれに気づき、重さではなく「動きがおかしい」と感じる。ここの 2 つの曲線（感じる重さ、気づく割合）は、この教材で決めた模型。
// 合成の 40 人の「どちらが重い？」の答えから、植えた効き目を取りもどす実験もする。感じ方は人でちがう。
// マウス 鉢を上下に　← → 表示の比　N 別の 40 人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夕方の温室：苔、素焼きの鉢、すみれ色の夕やみ、あたたかいガラスの光）
const NIGHT = [38, 32, 52], PANEL = [54, 46, 70], LINEC = [92, 80, 110];   // 背景・板・線
const INK = [250, 240, 220], DIMC = [198, 186, 204];                       // 文字・小さい文字
const MOSS = [150, 180, 96], TERRA = [226, 124, 84], DUSK = [164, 142, 214], GLASS = [250, 206, 128], SKYB = [126, 178, 200], OKC = [158, 208, 128], BADC = [255, 130, 108];

const EFF09 = 0.6;                        // ★ 効き目：感じる重さ = もとの重さ × 比^(−効き目 × 信じている割合)（この教材で決めた数）
const SEE09 = 0.42, WIDE09 = 0.09;        // ★ |log₂ 比| がこれくらいで、半分の人がずれに気づく。と、その広がり（この教材で決めた数）
const NOISE09 = 0.12;                     // 重さをくらべるときの、判断のばらつき（log₂ の単位）
const POTS09 = [['小さな鉢', 1.25, 0.72], ['ふつうの鉢', 1, 0.86], ['石の鉢', 0.72, 1]];   // [名前, 表示の比, 絵の大きさ]
let pick09 = 0.72, hand09 = 0, tm09 = 0, clock09 = 0, seed09 = 1, exp09 = null, ys09 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { pick09 = 0.72; hand09 = 0; tm09 = 0; clock09 = 0; seed09 = 1; exp09 = trial09(1, EFF09, 40); }
function notice09(r) { let u = Math.abs(Math.log2(r)); return 1 / (1 + Math.exp(-(u - SEE09) / WIDE09)) - (1 / (1 + Math.exp(SEE09 / WIDE09))) * (1 - Math.min(1, u)); }   // ずれに気づく割合（比 1 で 0）
function felt09(r, eff) { return Math.pow(r, -(eff === undefined ? EFF09 : eff) * (1 - notice09(r))); }    // 感じる重さ（もとの重さを 1 とする）
function normCdf09(x) { let t = 1 / (1 + 0.2316419 * Math.abs(x)), p = 0.3989423 * Math.exp((-x * x) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }
function trial09(seed, eff, people9) {     // 合成実験：「表示の比 r の鉢」と「比 1 の鉢（重さを少し変えたもの）」のどちらが重いか
  rngPush(900 + seed); let rs = [0.85, 0.9, 1.1, 1.18], ws = [-0.4, -0.2, 0, 0.2, 0.4], dat = []; for (let r of rs) for (let w of ws) { let c = 0; for (let i = 0; i < people9; i++) if (Math.log2(felt09(r, eff)) - w + NOISE09 * randn() > 0) c++; dat.push({ r, w, k: c, n: people9 }); } rngPop();
  let best = -1e9, at = 0; for (let e = 0; e <= 1.5001; e += 0.01) { let L = 0; for (let d of dat) { let p = clampv(normCdf09((Math.log2(felt09(d.r, e)) - d.w) / NOISE09), 1e-4, 1 - 1e-4); L += d.k * Math.log(p) + (d.n - d.k) * Math.log(1 - p); } if (L > best) { best = L; at = e; } } return { dat, eff: at };   // 0 〜 1.5 を 0.01 刻みで総当たり（最尤法）
}
function bestRatio09() { let b = 1, v = 0; for (let r = 0.4; r <= 1; r += 0.005) { let f = felt09(r); if (f > v) { v = f; b = r; } } return [b, v]; }   // いちばん重く感じさせられる比

function draw() {
  let dt = frameDt(); tm09 += dt; if (autoOn) { clock09 += dt; hand09 = 0.5 - 0.5 * Math.cos(tm09 * 1.1); pick09 = [0.72, 0.85, 1, 1.25, 0.5][Math.floor(clock09 / 5.7) % 5]; }
  houseBg(); hudTitle('目で重さを感じさせる', 'マウス 鉢を上下に　← → 表示の比　N 別の 40 人　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 88, w = width * 0.56, h = height - 138, fl = y + h * 0.86, up = h * 0.42, H = (v) => fl - 70 - v * up; ys09 = up; clipBox(x, y, w, h, 16, () => {
    glassHouse(x, y, w, h, 0.72); let cx = [0.24, 0.5, 0.78].map((u) => x + w * u), r = pick09, ty = H(hand09), py = H(hand09 * r); noStroke(); fill(82, 58, 66); rect(x + w * 0.06, fl - 70 + 0, w * 0.88, 14, 5); rect(x + w * 0.1, fl - 56, 12, 100); rect(x + w * 0.88, fl - 56, 12, 100);
    // ---- 左：本物の手（箱の中）　右：画面の鉢
    fill(...NIGHT, 120); rect(cx[0] - w * 0.13, y + 54, w * 0.26, fl - 124 - y, 14); say('本物の手', cx[0], y + 76, INK, 15, CENTER); handIcon(cx[0], ty - 10, 92, 0, [232, 186, 156], 0.7); say('画面に見える鉢と手', x + w * 0.66, y + 76, INK, 15, CENTER); let sz = h * (0.3 + 0.12 * clampv(felt09(r) - 0.8, 0, 0.6)); potPlant(x + w * 0.66, py, sz, 0, 0.05 * Math.sin(tm09 * 1.1) * (r - 1)); handIcon(x + w * 0.66 + sz * 0.24, py - 6, 74, -0.5, [190, 200, 240], 0.7);
    stroke(...GLASS); strokeWeight(1.5); dashed(true); line(cx[0] + 50, ty, x + w * 0.95, ty); stroke(...DUSK); line(x + w * 0.5, py, x + w * 0.95, py); dashed(false); if (Math.abs(ty - py) > 6) arrowTo(x + w * 0.92, ty, x + w * 0.92, py + (py > ty ? -9 : 9), BADC, 3); say('手 ' + fmtN(hand09 * 20, 0) + ' cm', x + w * 0.4, ty - 8, GLASS, 13); say('絵 ' + fmtN(hand09 * r * 20, 0) + ' cm', x + w * 0.4, py + 18, DUSK, 13); }); frameBox(x, y, w, h);
  let msg = pick09 === 1 ? '比 1：手と絵が同じ。何も変えていない' : '比 ' + fmtN(pick09, 2) + '：' + (pick09 < 1 ? '重そう' : '軽そう') + '。気づく人（模型）' + fmtN(notice09(pick09) * 100, 0) + ' %'; noStroke(); fill(...NIGHT, 215); rect(x + 14, y + 12, 330, 32, 9); say(msg, x + 26, y + 33, INK, 14);
  // ---- 右上：2 つの曲線
  let rx = x + w + 62, rw = width - rx - 36, gh = (height - 470) / 1.6, rs = []; for (let r = 0.4; r <= 2.001; r += 0.02) rs.push(r); let g = { x: rx, y: 122, w: rw, h: gh, x0: 0.4, x1: 2, y0: 0.6, y1: 1.4 }; plotAxes(g, '', '感じる重さ（模型。もとを 1）', [0.5, 1, 1.5, 2], [0.8, 1, 1.2]); stroke(...LINEC); strokeWeight(1); line(gX(g, 1), g.y, gX(g, 1), g.y + g.h); line(g.x, gY(g, 1), g.x + g.w, gY(g, 1)); drawCurve(g, rs.map((r) => Math.pow(r, -EFF09)), DIMC, 1.5, rs); drawCurve(g, rs.map((r) => felt09(r)), TERRA, 4, rs); noStroke(); fill(...INK); circle(gX(g, pick09), gY(g, felt09(pick09)), 12); say('細い線：だれも気づかないとしたら', gX(g, 1) + 8, g.y + 18, DIMC, 12);
  let g2 = { x: rx, y: g.y + gh + 52, w: rw, h: gh * 0.6, x0: 0.4, x1: 2, y0: 0, y1: 1 }; plotAxes(g2, '表示の比（絵 ÷ 手）', '手と絵のずれに気づく割合（模型）', [0.5, 1, 1.5, 2], [0, 0.5, 1]); drawCurve(g2, rs.map(notice09), BADC, 3.5, rs); noStroke(); fill(...INK); circle(gX(g2, pick09), gY(g2, notice09(pick09)), 12); let br = bestRatio09(); say('いちばん重く感じさせられる比 ' + fmtN(br[0], 2) + '（重さ × ' + fmtN(br[1], 2) + '）', rx, g2.y + g2.h + 58, GLASS, 14);
  // ---- 右下：合成の実験
  let yy = g2.y + g2.h + 92; say('合成の 40 人：「比 1 の鉢より重い」と答えた割合', rx, yy, INK, 14); let g3 = { x: rx, y: yy + 16, w: rw * 0.62, h: 80, x0: -0.45, x1: 0.45, y0: 0, y1: 1 }; plotAxes(g3, 'くらべる鉢の重さ（log₂）', '', [-0.4, 0, 0.4], [0, 1]); [[0.85, TERRA], [1.18, SKYB]].forEach((q) => { let xs = []; for (let u = -0.45; u <= 0.45; u += 0.02) xs.push(u); drawCurve(g3, xs.map((u) => normCdf09((Math.log2(felt09(q[0], exp09.eff)) - u) / NOISE09)), q[1], 2, xs); noStroke(); fill(...q[1]); exp09.dat.filter((d) => d.r === q[0]).forEach((d) => circle(gX(g3, d.w), gY(g3, d.k / d.n), 8)); }); let tx = g3.x + g3.w + 18; say('● 比 0.85', tx, g3.y + 14, TERRA, 13); say('● 比 1.18', tx, g3.y + 34, SKYB, 13); say('取りもどした', tx, g3.y + 60, DIMC, 13); say('効き目 ' + fmtN(exp09.eff, 2), tx, g3.y + 80, INK, 15); say('植えた値 ' + EFF09, tx, g3.y + 100, DIMC, 13); autoBadge(); drawSelfTest();
}
function mouseMoved() { if (frameCount > 5) { let h = height - 138; autoOn = false; hand09 = clampv((88 + h * 0.86 - 70 - mouseY) / (h * 0.42), 0, 1); } }
function mouseDragged() { mouseMoved(); return false; }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('pseudo_haptics', restart09)) return false;
  if (key === LEFT_ARROW) pick09 = Math.max(0.4, Math.round(pick09 * 100 - 5) / 100); else if (key === RIGHT_ARROW) pick09 = Math.min(2, Math.round(pick09 * 100 + 5) / 100); else if (key === 'n' || key === 'N') { seed09++; exp09 = trial09(seed09, EFF09, 40); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. マウスで鉢を持ち上げよう。比 1 と 0.7 で、あなたの感じ方は変わる？（感じなくても、まちがいではない）
// 2. 比を 0.4 まで下げよう。「重い」より「動きがおかしい」に変わるのは、どのあたり？
// 3. 重く感じさせる比は、なぜ小さいほどよいわけではない？ 右上の太い線と細い線をくらべよう
// 4. ★ EFF09 を 0 にすると、合成の実験の 2 本の曲線はどうなる？
// 5. ゲームや練習の道具で使うとき、使う人に「絵を変えている」と伝えるべきだろうか

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let rs = []; for (let r = 0.4; r <= 2.001; r += 0.02) rs.push(r); check('表示の比 1 なら、感じる重さは 1、気づく割合は 0（何も起きない）', near(felt09(1), 1, 1e-12) && near(notice09(1), 0, 1e-12)); check('比を小さくすると重く、大きくすると軽く感じる（0.8 と 1.25）', felt09(0.8) > 1.05 && felt09(1.25) < 0.95 && near(felt09(0.8) * felt09(1.25), 1, 1e-9));
  check('気づく割合は 0〜1 で、1 から離れるほど大きい', rs.every((r) => notice09(r) >= -1e-12 && notice09(r) <= 1) && [0.9, 0.7, 0.5].every((r, i, a) => !i || notice09(r) > notice09(a[i - 1])) && near(notice09(0.5), notice09(2), 1e-9)); let b = bestRatio09(); check('いちばん重く感じさせられる比は、途中にある（小さすぎると気づかれる）', b[0] > 0.6 && b[0] < 0.95 && felt09(0.4) < b[1] && felt09(1) < b[1]);
  let es = [1, 2, 3, 4, 5].map((s) => trial09(s, EFF09, 40).eff); check('合成の 40 人の答えから、植えた効き目 ' + EFF09 + ' を取りもどす（5 回とも ±0.2、平均は ±0.1）', es.every((e) => near(e, EFF09, 0.2)) && near(meanOf(es), EFF09, 0.1)); let zs = [1, 2, 3].map((s) => trial09(s, 0, 40).eff); check('効き目を 0 にした世界では、ほぼ 0 がもどる', zs.every((e) => e < 0.15)); check('正規分布の割合：0 で 1/2、1.96 で 0.975', near(normCdf09(0), 0.5, 1e-6) && near(normCdf09(1.96), 0.975, 1e-4)); reportSelfTest();
}

// ==================================================
// ここから下は「空間の道具」（中身は読まなくても OK。消さないでね）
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
function houseBg() {                     // すみれ色の夕やみと、温室の骨組み
  background(...NIGHT); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); c.save(); g.addColorStop(0, 'rgba(84,66,104,0.55)'); g.addColorStop(0.5, 'rgba(46,38,62,0.1)'); g.addColorStop(1, 'rgba(120,74,70,0.4)'); c.fillStyle = g; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(250,206,128,0.05)'; c.lineWidth = 2; for (let x = -height; x < width; x += 150) { c.beginPath(); c.moveTo(x, height); c.lineTo(x + height * 0.6, 0); c.stroke(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...TERRA); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function frameDt() { return Math.min(deltaTime, 100) / 1000; }               // 1 コマの時間 [秒]（止まっていたあとでも 0.1 秒まで）
function wrapPi(a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); }   // 角度を −π〜π に
function rk4(f, y, t, h) {              // ルンゲ–クッタ法（RK4）の 1 歩。y は数の配列、f(t, y) が傾き
  let ad = (a, b, k) => a.map((v, i) => v + b[i] * k), k1 = f(t, y), k2 = f(t + h / 2, ad(y, k1, h / 2)), k3 = f(t + h / 2, ad(y, k2, h / 2)), k4 = f(t + h, ad(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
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
// ---- 絵の道具：温室・鉢植え・人・手
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function frameBox(x, y, w, h) { noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16); }
function poly(pts) { beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(CLOSE); }
function glassHouse(x, y, w, h, fl) {    // 夕空、遠くの木、温室の骨組み、床（fl = 床の高さ 0〜1）
  let c = drawingContext, gy = y + h * fl; gradBox(x, y, w, gy - y, [104, 82, 138], [246, 172, 120]); softDot(x + w * 0.72, y + h * fl * 0.72, h * 0.5, [255, 220, 150], 0.75);
  for (let q = 0; q < 3; q++) { c.save(); c.fillStyle = css([[150, 112, 134], [104, 92, 104], [70, 82, 74]][q]); c.beginPath(); c.moveTo(x, gy); for (let i = 0; i <= 50; i++) { let u = i / 50; c.lineTo(x + w * u, gy - h * (0.2 - 0.055 * q + 0.05 * Math.sin(u * (6 + 5 * q) + q * 2) + 0.02 * Math.sin(u * 41 + q))); } c.lineTo(x + w, gy); c.fill(); c.restore(); }
  stroke(66, 54, 74); strokeWeight(4); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6, y, x + (w * i) / 6, gy); strokeWeight(3); line(x, y + h * fl * 0.42, x + w, y + h * fl * 0.42); stroke(255, 236, 190, 60); strokeWeight(1); for (let i = 0; i <= 6; i++) line(x + (w * i) / 6 + 3, y, x + (w * i) / 6 + 3, gy);
  gradBox(x, gy, w, y + h - gy, [142, 92, 78], [82, 58, 72]); stroke(60, 44, 60, 90); strokeWeight(1.5); for (let i = 1; i < 6; i++) { let yy = gy + ((y + h - gy) * i * i) / 36; line(x, yy, x + w, yy); } for (let i = -8; i <= 8; i++) line(x + w / 2 + i * w * 0.07, gy, x + w / 2 + i * w * 0.2, y + h);
}
function potPlant(x, y, s, kind, sway) { // 鉢植え。(x, y) = 鉢の底のまん中、s = 高さ。kind 0 = 広い葉、1 = 細い葉、2 = 花
  let ph = s * 0.3, pw = s * 0.36, ty = y - ph; noStroke(); fill(20, 14, 30, 70); ellipse(x, y, pw * 1.3, s * 0.07); stroke(...mixCol(MOSS, [40, 60, 50], 0.35)); noFill();
  for (let i = 0; i < 7; i++) { let u = (i - 3) / 3, a = u * 0.95 + (sway || 0) * (1 - 0.4 * Math.abs(u)), L = s * (0.68 - 0.16 * Math.abs(u) + 0.05 * Math.sin(i * 2.7)), tx = x + Math.sin(a) * L, tt = ty - Math.cos(a) * L, mx = x + Math.sin(a * 0.4) * L * 0.55, my = ty - L * 0.55; noFill(); stroke(...mixCol(MOSS, [40, 60, 50], 0.4)); strokeWeight(Math.max(1.5, s * 0.014)); bezier(x, ty, x, ty - L * 0.3, mx, my, tx, tt);
    let col = mixCol(MOSS, i % 2 ? [92, 140, 96] : [196, 206, 116], 0.4); noStroke(); fill(...col); push(); translate(tx, tt); rotate(a); if (kind === 1) ellipse(0, s * 0.1, s * 0.055, s * 0.36); else ellipse(0, s * 0.05, s * 0.15, s * 0.25); pop();
    if (kind === 2) { fill(...(i % 2 ? GLASS : TERRA)); for (let k = 0; k < 5; k++) circle(tx + Math.cos(k * 1.257) * s * 0.04, tt + Math.sin(k * 1.257) * s * 0.04, s * 0.055); fill(255, 246, 214); circle(tx, tt, s * 0.04); } }
  noStroke(); fill(...TERRA); poly([[x - pw / 2, ty], [x + pw / 2, ty], [x + pw * 0.36, y], [x - pw * 0.36, y]]); fill(...mixCol(TERRA, [255, 220, 180], 0.25)); rect(x - pw * 0.56, ty - s * 0.03, pw * 1.12, s * 0.075, s * 0.015); fill(90, 40, 40, 60); poly([[x + pw * 0.1, ty + s * 0.045], [x + pw / 2, ty + s * 0.045], [x + pw * 0.36, y], [x + pw * 0.12, y]]);
}
function topWalker(x, y, a, s, col, gear) {   // 上から見た人。a = 向き（右が 0）、gear = 頭にかぶる表示
  push(); translate(x, y); rotate(a); noStroke(); fill(10, 8, 20, 70); ellipse(-s * 0.04, s * 0.06, s * 0.62, s * 1.05); fill(...mixCol(col, NIGHT, 0.25)); ellipse(0, 0, s * 0.46, s); fill(...mixCol(col, [255, 240, 210], 0.35)); circle(s * 0.03, 0, s * 0.5); if (gear) { fill(...INK); rect(s * 0.16, -s * 0.2, s * 0.16, s * 0.4, s * 0.06); } else { fill(...mixCol(col, NIGHT, 0.55)); arc(s * 0.0, 0, s * 0.5, s * 0.5, Math.PI / 2, (3 * Math.PI) / 2); } pop();
}
function stander(x, y, s, col, o) {      // 横や前から見た人（顔は描かない）。(x, y) = 足もと、s = 身長。o = { dir: 1 右 / −1 左 / 0 後ろ姿, gear, hand: [手の x, y], seat: 車いす }
  o = o || {}; let d = o.dir === undefined ? 1 : o.dir, dk = mixCol(col, NIGHT, 0.35), top = y - s, hr = s * 0.075; noStroke(); fill(10, 8, 20, 80); ellipse(x, y, s * 0.34, s * 0.05);
  if (o.seat) { noFill(); stroke(...DIMC); strokeWeight(s * 0.022); circle(x, y - s * 0.2, s * 0.4); line(x - s * 0.14, y - s * 0.42, x + s * 0.14, y - s * 0.42); stroke(...dk); strokeWeight(s * 0.09); line(x - s * 0.05, y - s * 0.42, x + s * 0.1, y - s * 0.38); } else { stroke(...dk); strokeWeight(s * 0.075); line(x - s * 0.04, y - s * 0.46, x - s * 0.05, y - s * 0.04); line(x + s * 0.04, y - s * 0.46, x + s * 0.05, y - s * 0.04); }
  noStroke(); fill(...col); rect(x - s * 0.1, top + s * 0.17, s * 0.2, s * 0.37, s * 0.08); if (o.hand) { stroke(...mixCol(col, INK, 0.18)); strokeWeight(s * 0.055); line(x + d * s * 0.05, top + s * 0.23, o.hand[0], o.hand[1]); noStroke(); fill(...mixCol(col, INK, 0.5)); circle(o.hand[0], o.hand[1], s * 0.07); }
  noStroke(); fill(...mixCol(col, INK, 0.45)); circle(x, top + hr, hr * 2); if (o.gear) { fill(...INK); rect(x + (d > 0 ? hr * 0.2 : -hr * 1.3), top + hr * 0.55, hr * 1.1, hr * 0.85, hr * 0.3); }
}
function handIcon(x, y, s, a, col, grab) {   // 手（指は上向き、a だけ回す）。grab = にぎり具合 0〜1
  push(); translate(x, y); rotate(a || 0); let L = 1 - 0.6 * (grab || 0); stroke(...mixCol(col, NIGHT, 0.35)); strokeWeight(s * 0.19); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12); stroke(...col); strokeWeight(s * 0.15); for (let i = 0; i < 4; i++) line((i - 1.5) * s * 0.17, -s * 0.12, (i - 1.5) * s * (0.17 + 0.05 * L), -s * (0.2 + L * (0.42 - 0.05 * Math.abs(i - 1.3)))); line(-s * 0.26, s * 0.1, -s * (0.32 + 0.2 * L), -s * 0.12);
  noStroke(); fill(...col); rect(-s * 0.35, -s * 0.2, s * 0.7, s * 0.56, s * 0.2); pop();
}
function arrowTo(x1, y1, x2, y2, col, w) { let a = Math.atan2(y2 - y1, x2 - x1), k = 5 + 2 * w; stroke(...col); strokeWeight(w); line(x1, y1, x2, y2); noStroke(); fill(...col); poly([[x2 + Math.cos(a) * k, y2 + Math.sin(a) * k], [x2 + Math.cos(a + 2.3) * k, y2 + Math.sin(a + 2.3) * k], [x2 + Math.cos(a - 2.3) * k, y2 + Math.sin(a - 2.3) * k]]); }
function dashed(on) { drawingContext.setLineDash(on ? [6, 6] : []); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
