// ============================================
// 08 間（ま） ─ 話しかけてから、返事が始まるまでの間。短すぎると「せかされた」、長すぎると「あれ？」、そのあいだに「ちょうどよい」がある、という模型。
// ちょうどよい長さは 1 つではない。あいさつ・質問・相談で変わり、人によっても、場面や文化によってもちがう。
// 数字も曲線も、この教材で決めた模型。合成の評価者 24 人の点から、植えつけた「ちょうどよい間」を取りもどせるかを見る。
// ← → 間の長さ　1〜3 話の種類　Z 返事の前にうなずく　N 評価をやり直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（縁側の午後：日に焼けた木、畳のみどり、藍の日かげ、柿の実）
const YUKA = [241, 231, 211];            // 背景（日に焼けた木）
const INK = [40, 46, 70];                // 文字（濃い藍）
const TATAMI = [116, 142, 78], KIGI = [188, 146, 96], AIIRO = [62, 86, 138], KAKI = [214, 102, 46], KUWA = [146, 98, 120], OKC = [52, 116, 74], BADC = [190, 38, 38];
const DIMC = [110, 100, 92], PANEL = [252, 247, 236], LINEC = [214, 199, 170];

const TALK08 = [['あいさつ', 0.25], ['質問', 0.7], ['相談', 1.6]];   // ★ [話の種類, ちょうどよい間（秒）]。この教材で決めた数
const GAPS08 = [0.06, 0.09, 0.125, 0.18, 0.25, 0.35, 0.5, 0.7, 1, 1.4, 2, 2.8, 4, 5.6, 8];                    // 評価者に聞かせる間（秒）
const SAY08 = [1.7, 1.4];                                               // 2 ひきの話の長さ（秒）
let gap08 = 0.7, talk08 = 1, nod08 = false, seed08 = 1, clock08 = 0, ph08 = 0, tm08 = 0, who08 = 0, log08 = [], pan08 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { gap08 = 0.7; talk08 = 1; nod08 = false; seed08 = 1; clock08 = 0; ph08 = 0; tm08 = 0; who08 = 0; log08 = []; pan08 = survey08(1, 1); }
function hurry08(x) { return 1 / (1 + Math.exp(3.2 * (x + 1.25))); }    // せかされた感じ（x = log2(間 ÷ ちょうどよい間)）
function puzzle08(x, nod) { return 1 / (1 + Math.exp(-3.2 * (x - 1.25 - (nod ? 1 : 0)))); }   // 「あれ？」という感じ。うなずきがあると、長くても待てる（模型）
function ease08(x, nod) { return (1 - hurry08(x)) * (1 - puzzle08(x, nod)); }                  // ちょうどよさ 0〜1
function survey08(k, seed) {             // 合成の評価者 24 人（ちょうどよい間も人によってちがう）→ 平均の点と、山の場所
  rngPush(800 + 10 * seed + k); let all = [], best = TALK08[k][1]; for (let r = 0; r < 24; r++) { let mine = Math.log2(best) + 0.35 * randn(); all.push(GAPS08.map((g) => clampv(ease08(Math.log2(g) - mine, false) + 0.1 * randn(), 0, 1))); } rngPop();
  let m = GAPS08.map((_, i) => meanOf(all.map((a) => a[i]))), top = Math.max(...m), use = GAPS08.map((g, i) => [Math.log2(g), m[i]]).filter((q) => q[1] > 0.25 * top), c = meanOf(use.map((q) => q[0])), f = fitLsq(use.map((q) => [1, q[0] - c, (q[0] - c) * (q[0] - c)]), use.map((q) => q[1])).b; return { all, m, peak: Math.pow(2, c - f[1] / (2 * f[2])), n: use.length, bend: f[2] };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm08 += dt; ph08 += dt; if (ph08 > SAY08[who08] + gap08) { log08.push([tm08, who08, gap08]); if (log08.length > 14) log08.shift(); ph08 = 0; who08 = 1 - who08; if (autoOn && who08 === 0) { clock08++; let k = [[1, 0.7, 0], [1, 0.08, 0], [1, 3, 0], [1, 3, 1], [0, 0.25, 0], [2, 1.6, 0]][clock08 % 6]; if (k[0] !== talk08) pan08 = survey08(k[0], seed08); talk08 = k[0]; gap08 = k[1]; nod08 = !!k[2]; } }
  let speaking = ph08 < SAY08[who08], wait = Math.max(0, ph08 - SAY08[who08]), best = TALK08[talk08][1], X0 = Math.log2(gap08 / best); yukaBg(); hudTitle('間（ま）', '← → 間の長さ　1〜3 話の種類　Z 返事の前にうなずく　N 評価をやり直す　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.6, h = height * 0.58; clipBox(x, y, w, h, 16, () => {
    hills(x, y, w, h * 0.74, 1); gradBox(x, y + h * 0.7, w, h * 0.3, [216, 178, 124], [180, 138, 88]); stroke(150, 112, 70, 120); strokeWeight(1.5); for (let i = 1; i < 5; i++) line(x, y + h * (0.7 + 0.06 * i), x + w, y + h * (0.7 + 0.06 * i)); noStroke(); fill(...mixCol(KIGI, INK, 0.3)); rect(x, y, w, h * 0.035); rect(x + w * 0.035, y, 14, h * 0.8); rect(x + w * 0.95, y, 14, h * 0.8);
    let cs = [[x + w * 0.27, KAKI, [236, 180, 128]], [x + w * 0.73, AIIRO, [160, 184, 206]]], by = y + h * 0.92, s = h * 0.46;
    cs.forEach((c, i) => { let talk = speaking && who08 === i, nx = !speaking && who08 !== i, wob = talk ? Math.abs(Math.sin(ph08 * 13)) : 0, nd = nx && nod08 && wait > 0.15 ? Math.max(0, Math.sin(wait * 5)) * Math.exp(-wait * 0.6) : 0, xq = nx || (!speaking && who08 === i) ? Math.log2(Math.max(0.03, wait) / best) : -9, odd = clampv((xq - 1.25 - (nod08 ? 1 : 0)) / 1, 0, 1); critter(c[0], by, s, c[2], { look: [(i ? -1 : 1) * (1 - 0.4 * odd), nd ? 1 : -0.1 - 0.6 * odd], open: talk ? 0.3 + 0.7 * wob : 0, sq: 0.03 * wob + 0.07 * nd, blink: (tm08 + i * 1.3) % 3.6 < 0.12 ? 1 : 0, arm: talk ? [0.5 * wob, 0.4 * Math.sin(ph08 * 6)] : [0, 0] });
      if (talk) { let bx = c[0] + (i ? -1 : 1) * w * 0.05, by2 = y + h * 0.24, n = Math.min(8, Math.floor((ph08 / SAY08[i]) * 9)); noStroke(); fill(255, 252, 244, 240); rect(bx - 104, by2 - 40, 208, 72, 26); triangle(bx - 12, by2 + 28, bx + 14, by2 + 28, c[0], by2 + 58); for (let k = 0; k < n; k++) { fill(...c[1], 220); let hh = 10 + 24 * Math.abs(Math.sin(k * 1.9 + i + clock08)); rect(bx - 84 + k * 21, by2 - 4 - hh / 2, 12, hh, 6); } } });
    if (!speaking) { let c = x + w * 0.5, cy = y + h * 0.4, r = 26 + 15 * Math.min(4, Math.log2(1 + wait * 6)); noFill(); stroke(255, 252, 240, 220); strokeWeight(5); arc(c, cy, 2 * r, 2 * r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(0.9999, wait / gap08) + 0.001); softDot(c, cy, r * 1.4, [255, 250, 230], 0.55); say(fmtN(wait, 2) + ' 秒', c, cy + 7, INK, 20, CENTER); }
  }); noFill(); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 16);
  // ---- 下：会話の時間の帯（いまから 12 秒前まで）
  let ty = y + h + 40, th = Math.max(50, height - ty - 62), T = (t) => x + w - ((tm08 - t) / 12) * w; say('会話の時間の帯（だいだい・藍 = 話す、白いすきま = 間）', x, ty - 10, INK, 14); panelBox(x, ty, w, th, 10); let bar = (a, b, i) => { let xa = Math.max(x + 3, T(a)), xb = Math.min(x + w - 2, T(b)); if (xb > xa) { noStroke(); fill(...(i ? AIIRO : KAKI)); rect(xa, ty + (i ? th * 0.54 : th * 0.14), xb - xa, th * 0.32, 6); } };
  for (let q of log08) { bar(q[0] - q[2] - SAY08[q[1]], q[0] - q[2], q[1]); } bar(tm08 - ph08, tm08 - ph08 + Math.min(ph08, SAY08[who08]), who08); say('間 ' + fmtN(gap08, 2) + ' 秒　' + TALK08[talk08][0] + (nod08 ? '　うなずきあり' : ''), x, ty + th + 28, KAKI, 17);
  // ---- 右：模型の曲線と、合成の評価
  let rx = x + w + 62, rw = width - rx - 40, g = { x: rx, y: 122, w: rw, h: height * 0.36, x0: Math.log2(0.05), x1: Math.log2(9), y0: 0, y1: 1 }, xs = [], a = [], b = [], c = []; for (let k = 0; k <= 90; k++) { let v = g.x0 + ((g.x1 - g.x0) * k) / 90, d = v - Math.log2(best); xs.push(v); a.push(hurry08(d)); b.push(puzzle08(d, nod08)); c.push(ease08(d, nod08)); } plotAxes(g, '間 [秒]（対数めもり）', TALK08[talk08][0] + '：ちょうどよさ（模型と、合成の 24 人）', [], [0, 0.5, 1]); [0.1, 0.25, 0.5, 1, 2, 4, 8].forEach((v) => say(v, gX(g, Math.log2(v)), g.y + g.h + 16, DIMC, 12, CENTER));
  drawCurve(g, a, KUWA, 2, xs); drawCurve(g, b, AIIRO, 2, xs); drawCurve(g, c, TATAMI, 4, xs); pan08.all.forEach((r, i) => r.forEach((v, j) => { noStroke(); fill(...KIGI, 70); ellipse(gX(g, Math.log2(GAPS08[j])) + ((i * 7) % 11) - 5, gY(g, v), 5, 5); })); pan08.m.forEach((v, j) => { stroke(255); strokeWeight(1.5); fill(...KAKI); ellipse(gX(g, Math.log2(GAPS08[j])), gY(g, v), 12, 12); }); stroke(...KAKI); strokeWeight(2); line(gX(g, Math.log2(gap08)), g.y, gX(g, Math.log2(gap08)), g.y + g.h); say('せかされた', gX(g, Math.log2(best) - 1.25) - 10, gY(g, 0.62), KUWA, 14, RIGHT); say('あれ？', Math.min(rx + rw - 42, gX(g, Math.log2(best) + 1.25 + (nod08 ? 1 : 0)) + 10), gY(g, 0.62), AIIRO, 14);
  let yy = g.y + g.h + 62; say('山の場所：評価から ' + fmtN(pan08.peak, 2) + ' 秒（植えつけた答え ' + fmtN(best, 2) + '）', rx, yy, INK, 14); [['せかされた', hurry08(X0), KUWA], ['ちょうどよい', ease08(X0, nod08), TATAMI], ['あれ？', puzzle08(X0, nod08), AIIRO]].forEach((q, i) => { say(q[0], rx, yy + 38 + i * 30, INK, 14); hbar(rx + 100, yy + 27 + i * 30, rw - 150, 12, q[1], q[2]); say(fmtN(q[1]), rx + rw, yy + 38 + i * 30, INK, 14, RIGHT); });
  if (yy + 150 < height - 60) sayBox('うなずき（Z）があると、間が長くても「聞いている」と伝わる、という模型。人の会話の間は、ことば・関係・場面・文化で変わり、1 つの正解はない。', rx, yy + 138, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('ma', restart08)) return false;
  if (key >= '1' && key <= '3') { talk08 = +key - 1; pan08 = survey08(talk08, seed08); } else if (key === LEFT_ARROW) gap08 = Math.max(0.06, gap08 / 1.25); else if (key === RIGHT_ARROW) gap08 = Math.min(6, gap08 * 1.25); else if (key === 'z' || key === 'Z') nod08 = !nod08; else if (key === 'n' || key === 'N') { seed08++; pan08 = survey08(talk08, seed08); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 間を 0.1 秒と 4 秒にして、2 ひきの会話の印象をくらべよう
// 2. 4 秒のまま Z を押すと、同じ長さでも感じはどう変わる？ 機械の「考え中」の見せ方にも使える？ → 07
// 3. ★ TALK08 に「なぞなぞ」を足すとしたら、ちょうどよい間は何秒？ となりの人とくらべよう
// 4. すぐに返事ができる機械は、いつもすぐに返事をするべきだろうか

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let bestX = 0, bv = -1; for (let i = -400; i <= 400; i++) { let v = ease08(i / 100, false); if (v > bv + 1e-12) { bv = v; bestX = i / 100; } } check('模型の山は、植えつけた間（log2 で 0）にある', near(bestX, 0, 0.011) && bv > 0.9);
  let ks = [0, 1, 2], e = ks.map((k) => [1, 2, 3, 4, 5, 6].map((s) => Math.log2(survey08(k, s).peak / TALK08[k][1]))); check('合成の 24 人の点から、ちょうどよい間を取りもどす（18 回とも 0.4 オクターブ以内）', e.every((a) => a.every((v) => Math.abs(v) < 0.4))); check('あいさつ < 質問 < 相談 の順も取りもどす（6 回とも）', [0, 1, 2, 3, 4, 5].every((s) => e[0][s] + Math.log2(TALK08[0][1]) < e[1][s] + Math.log2(TALK08[1][1]) && e[1][s] + Math.log2(TALK08[1][1]) < e[2][s] + Math.log2(TALK08[2][1])));
  check('あてはめた曲線は、どれも上に凸の山（使った点は 5 つ以上）', ks.every((k) => { let s = survey08(k, 1); return s.bend < 0 && s.n >= 5; })); check('間が長いほど「せかされた」は減り、「あれ？」は増える', [-3, -2, -1, 0, 1, 2].every((v) => hurry08(v + 1) < hurry08(v) && puzzle08(v + 1) > puzzle08(v))); check('うなずきがあると、長い間（4 倍）でも、ちょうどよさが上がる（模型）', ease08(2, true) > ease08(2, false) + 0.3); check('同じ種なら同じ答え、ちがう種ならちがう答え', survey08(1, 3).peak === survey08(1, 3).peak && survey08(1, 3).peak !== survey08(1, 4).peak); reportSelfTest();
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
