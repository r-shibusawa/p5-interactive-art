// ============================================
// 07 次の音の予想 ─ 小さな曲集で「この音の次に来た音」を数えて、次の音の確率を作る。意外さ = −log₂ p [ビット]。
// 確率 = 0.85·（前の音を見た割合）+ 0.15·（音そのものの割合、1 ずつ足す）。1 つの曲の意外さの合計は、−log₂（曲全体の確率）と同じ。
// 「予想どおりすぎず、でたらめでもない、ほどよさ」の山（逆 U 字）は、この教材で決めた模型。実際の研究の結果は一致していない。
// 1〜4 曲をえらぶ　N 新しい曲を作る　↑↓ 作るときの冒険度　A 自動　R はじめから　Q 音　S 画像を保存
// ============================================

const BOOK07 = [                         // ★ 曲集（短い旋律 8 つ。昔からある子どもの歌の出だしや音階に似た形と、この教材で作った形。ドレミファソラシド = 1〜8）
  [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, 5, 5, 3, 4, 5, 5], [5, 3, 3, 4, 2, 2, 1, 2, 3, 4, 5, 5, 5, 3, 1, 1], [1, 1, 5, 5, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1], [3, 2, 1, 2, 3, 3, 3, 3, 2, 2, 2, 2, 3, 5, 5, 5],
  [1, 3, 5, 3, 4, 2, 4, 2, 1, 3, 5, 3, 2, 2, 1, 1], [5, 6, 5, 4, 3, 1, 1, 1, 5, 6, 5, 4, 3, 1, 1, 1], [1, 2, 3, 4, 5, 6, 7, 8, 8, 7, 6, 5, 4, 3, 2, 1], [3, 4, 5, 5, 6, 5, 4, 3, 2, 3, 4, 3, 2, 2, 1, 1],
];
const NAME07 = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'], SEMI07 = [0, 2, 4, 5, 7, 9, 11, 12], MIX07 = 0.85, BEST07 = 2.4;
let prob07 = null, tunes07 = [], cur07 = 0, pos07 = 0, last07 = -1, temp07 = 1.5, seed07 = 1, panel07 = [], flash07 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  prob07 = learn07(BOOK07); selfTest(); restart07();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() {
  temp07 = 1.5; seed07 = 1; cur07 = 0; pos07 = 0; last07 = -1; rngPush(71); let wild = []; for (let i = 0; i < 16; i++) wild.push(1 + rndInt(8)); rngPop();
  tunes07 = [['曲集の中の曲', BOOK07[2]], ['少し変えた曲', [1, 1, 5, 5, 6, 8, 5, 5, 4, 4, 3, 1, 2, 2, 5, 1]], ['作った曲', make07(temp07, seed07)], ['でたらめ', wild]]; panel07 = panelOf07(3);
}
function learn07(book) {                 // 数える → 確率の表 p[前の音 0〜8（0 = はじまり）][次の音 0〜7]
  let uni = new Array(8).fill(1), bi = []; for (let i = 0; i < 9; i++) bi.push(new Array(8).fill(0)); for (let t of book) t.forEach((v, i) => { uni[v - 1]++; bi[i ? t[i - 1] : 0][v - 1]++; });
  let u = uni.map((v) => v / sumOf(uni)); return bi.map((r) => { let s = sumOf(r); return r.map((v, j) => (s > 0 ? MIX07 * (v / s) + (1 - MIX07) * u[j] : u[j])); });
}
function surprise07(t) { return t.map((v, i) => -Math.log2(prob07[i ? t[i - 1] : 0][v - 1])); }
function make07(temp, seed) { let o = []; rngPush(7000 + seed); for (let i = 0; i < 16; i++) { let w = prob07[i ? o[i - 1] : 0].map((p) => Math.pow(p, 1 / temp)), u = rnd() * sumOf(w), k = 0; while (k < 7 && u >= w[k]) u -= w[k++]; o.push(k + 1); } rngPop(); return o; }   // 冒険度 temp：大きいほど、めずらしい続き方もえらぶ
function like07(x, best) { return Math.exp(-Math.pow((x - best) / 1.1, 2)); }        // 模型：意外さの平均が best のとき最大の逆 U 字
function panelOf07(seed) { let o = []; rngPush(700 + seed); for (let i = 0; i < 40; i++) o.push([BEST07 + 0.45 * randn(), 0.08 * randn()]); rngPop(); return o; }   // 40 人：ほどよい所が 1 人ずつちがう
function rate07(x) { return panel07.map((p) => clampv(like07(x, p[0]) + p[1], 0, 1)); }

function draw() {
  hallBg();
  hudTitle('次の音の予想', '1〜4 曲をえらぶ　N 新しい曲を作る　↑↓ 作るときの冒険度　A 自動　R はじめから　Q 音　S 画像を保存');
  let t = tunes07[cur07][1], su = surprise07(t); pos07 += (Math.min(deltaTime, 100) / 1000) * 2.4; if (pos07 >= 18) { pos07 = 0; last07 = -1; if (autoOn) cur07 = (cur07 + 1) % 4; }
  let ni = Math.floor(pos07); if (ni !== last07 && ni < 16) { let f = 261.6 * Math.pow(2, SEMI07[tunes07[cur07][1][ni] - 1] / 12); playTone([[f, 1], [2 * f, 0.35], [3 * f, 0.15]], nowS(), 0.5, 0.01, 0.55); last07 = ni; flash07 = 1; }
  t = tunes07[cur07][1]; su = surprise07(t); flash07 *= Math.exp(-deltaTime / 260); let k = Math.min(ni, 15);
  let x0 = 60, w = width * 0.62, y0 = 116, h = height * 0.38, dx = w / 16.6, X = (i) => x0 + dx * (i + 0.6), Y = (v) => y0 + h - 24 - ((v - 1) / 7) * (h - 48);
  panelBox(x0 - 26, y0 - 12, w + 40, h + 24); for (let v = 1; v <= 8; v++) { stroke(...LINEC, 130); strokeWeight(1); line(x0, Y(v), x0 + w, Y(v)); say(NAME07[v - 1], x0 - 18, Y(v) + 4, DIMC, 12); }
  // ---- いまの音から、次の音への予想を扇に（太い = 起こりやすい）
  if (k < 15 && ni < 16) { let p = prob07[t[k]], x1 = X(k), y1 = Y(t[k]); for (let v = 1; v <= 8; v++) { let hit = v === t[k + 1], c = drawingContext; noFill(); stroke(...(hit ? ROSE : BRASS), 60 + 195 * Math.min(1, p[v - 1] * 2)); strokeWeight(1 + 26 * p[v - 1]); bezier(x1, y1, x1 + dx * 0.5, y1, X(k + 1) - dx * 0.5, Y(v), X(k + 1), Y(v)); } }
  let past = []; for (let i = 0; i <= k; i++) past.push([X(i), Y(t[i])]); stroke(...MIST, 130); strokeWeight(2); polyline(past);
  t.forEach((v, i) => { let s = clampv(su[i] / 6, 0, 1), col = mixCol(MIST, ROSE, s); if (i <= k) glowDot(X(i), Y(v), 7 + 7 * s + (i === k ? 4 * flash07 : 0), col, i === k ? 90 : 25); else { noFill(); stroke(...DIMC, 110); strokeWeight(1.2); ellipse(X(i), Y(v), 13, 13); } });
  // ---- 意外さの波
  let g = { x: x0, y: y0 + h + 50, w, h: height * 0.25, x0: 0, x1: 16.6, y0: 0, y1: 7 }; panelBox(g.x - 26, g.y - 6, g.w + 40, g.h + 12); let c = drawingContext, gr = c.createLinearGradient(0, g.y, 0, g.y + g.h); gr.addColorStop(0, 'rgba(236,126,152,0.85)'); gr.addColorStop(1, 'rgba(160,194,214,0.12)');
  let wave = (q) => { let s = 0; for (let i = 0; i <= k; i++) s += su[i] * Math.exp(-Math.pow((q - (i + 0.6)) / 0.36, 2)); return s; }; c.save(); c.fillStyle = gr; c.beginPath(); c.moveTo(g.x, g.y + g.h); for (let q = 0; q <= 16.6; q += 0.05) c.lineTo(gX(g, q), gY(g, wave(q))); c.lineTo(g.x + g.w, g.y + g.h); c.fill(); c.restore();
  for (let i = 0; i <= k; i++) say(fmtN(su[i], 1), X(i), gY(g, su[i]) - 6, INK, 12, CENTER); let hv = meanOf(su); stroke(...BRASS); strokeWeight(1.5); line(g.x, gY(g, hv), g.x + g.w, gY(g, hv)); say('意外さ [ビット]（金色の線 = 曲の平均 ' + fmtN(hv, 2) + '）', g.x - 8, g.y + 16, INK, 13);
  // ---- 右：4 つの曲と、ほどよさの山
  let rx = x0 + w + 50, rw = width - rx - 34; tunes07.forEach(([nm, q], i) => { let y = 104 + i * 46, on = i === cur07, m = meanOf(surprise07(q)); panelBox(rx, y, rw, 38, 10); if (on) { noFill(); stroke(...BRASS); strokeWeight(2); rect(rx, y, rw, 38, 10); } say((i + 1) + '  ' + nm, rx + 14, y + 25, on ? INK : DIMC, 15); say(fmtN(m, 2) + ' ビット', rx + rw - 14, y + 25, on ? ROSE : DIMC, 14, RIGHT); });
  say('作るときの冒険度 ' + fmtN(temp07, 1), rx, 308, DIMC, 13);
  let f = { x: rx + 6, y: 350, w: rw - 12, h: height * 0.24, x0: 0.8, x1: 5, y0: 0, y1: 1.08 }; plotAxes(f, '意外さの平均 [ビット]', '好みの評価（合成の評価者 40 人）', [1, 2, 3, 4, 5], [0, 0.5, 1]); let xs = [], ys = []; for (let q = 0.8; q <= 5; q += 0.05) { xs.push(q); ys.push(meanOf(rate07(q))); } drawCurve(f, ys, PLUM, 3, xs);
  tunes07.forEach(([nm, q], i) => { let m = meanOf(surprise07(q)), r = rate07(m); if (i === cur07) for (let v of r) { noStroke(); fill(...DIMC, 90); ellipse(gX(f, m) + (v * 97 % 1 - 0.5) * 12, gY(f, v), 4, 4); } glowDot(gX(f, m), gY(f, meanOf(r)), i === cur07 ? 8 : 5, i === cur07 ? ROSE : BRASS, 40); say(i + 1, gX(f, m), gY(f, meanOf(r)) - 14, INK, 12, CENTER); });
  sayBox('この山の形は、この教材で決めた模型。評価者ごとに「ほどよい所」がちがい、平均すると山は低く、なだらかになる。本物の人で同じ形になるかどうか、研究の結果は一致していない。', rx, f.y + f.h + 62, rw, DIMC, 13);
  say('太い帯 = 起こりやすい次の音。ばら色 = 実際に来た音', x0 - 8, y0 - 18, DIMC, 13); soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { firstClick(); return false; }
function keyPressed() {
  if (commonKey('expectation', restart07)) return false;
  if (key >= '1' && key <= '4') { cur07 = +key - 1; pos07 = 0; last07 = -1; }
  else if (key === 'n' || key === 'N') { seed07++; tunes07[2][1] = make07(temp07, seed07); cur07 = 2; pos07 = 0; last07 = -1; }
  else if (key === UP_ARROW || key === DOWN_ARROW) { temp07 = clampv(temp07 + (key === UP_ARROW ? 0.5 : -0.5), 0.5, 8); tunes07[2][1] = make07(temp07, seed07); cur07 = 2; pos07 = 0; last07 = -1; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 4 をくらべよう。波が高くなるのは、どんな続き方のとき？
// 2. ↑ で冒険度を上げて N を押すと、意外さの平均はどう変わる？ あなたが「ほどよい」と感じる冒険度は？
// 3. ★ BOOK07 に自分の好きな続き方の曲を足すと、意外さが下がる音がある。なじみは「覚えた曲集」で決まる
// 4. ほどよさの山は模型。友だちと好きな曲をくらべて、本当に山になるか話し合おう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; prob07 = learn07(BOOK07);
  check('前の音がどれでも（はじまりも）、次の音の確率の合計は 1 で、0 の確率はない', prob07.length === 9 && prob07.every((r) => near(sumOf(r), 1, 1e-12) && r.every((p) => p > 0)));
  let t = BOOK07[1], prod = 1; for (let i = 0; i < 16; i++) prod *= prob07[i === 0 ? 0 : t[i - 1]][t[i] - 1]; check('意外さの合計 = −log₂（確率を全部かけたもの）（' + fmtN(sumOf(surprise07(t)), 1) + ' ビット）', near(Math.pow(2, -sumOf(surprise07(t))) / prod, 1, 1e-9) && prod < 1e-6);
  let c = 0, n = 0; for (let b of BOOK07) for (let i = 1; i < 16; i++) if (b[i - 1] === 1) { n++; if (b[i] === 1) c++; } let u = 1; for (let b of BOOK07) for (let v of b) if (v === 1) u++;
  check('「ド → ド」の確率は、手で数えた割合の 0.85 倍 + 0.15 ×（ドの割合）', near(prob07[1][0], 0.85 * (c / n) + (0.15 * u) / (128 + 8), 1e-12) && c > 3);
  let inB = meanOf(BOOK07.map((b) => meanOf(surprise07(b)))), sh = []; rngPush(9); for (let b of BOOK07) for (let r = 0; r < 20; r++) { let a = b.slice(); for (let i = 15; i > 0; i--) { let j = rndInt(i + 1), q = a[i]; a[i] = a[j]; a[j] = q; } sh.push(meanOf(surprise07(a))); } rngPop();
  check('同じ音を並べかえると、曲集の曲より意外になる（' + fmtN(inB, 2) + ' → ' + fmtN(meanOf(sh), 2) + ' ビット）', meanOf(sh) > inB + 0.3);
  let av = (T) => { let s = 0; for (let k = 0; k < 60; k++) s += meanOf(surprise07(make07(T, 100 + k))); return s / 60; }, a = av(0.5), b = av(1.5), d = av(6); check('冒険度を上げて作った曲ほど、平均の意外さが大きい（' + [a, b, d].map((v) => fmtN(v, 1)).join(' < ') + '）', a + 0.2 < b && b + 0.2 < d);
  check('同じ種なら同じ曲、ちがう種ならちがう曲', make07(1.5, 5).join() === make07(1.5, 5).join() && make07(1.5, 5).join() !== make07(1.5, 6).join());
  panel07 = panelOf07(3); let R = (x) => meanOf(rate07(x)); check('植えつけた「ほどよさ」：評価の平均は 2.4 ビットのあたりで高く、0.8 と 5 では低い', R(2.4) > R(0.8) + 0.2 && R(2.4) > R(5) + 0.2);
  reportSelfTest();
}

// ==================================================
// ここから下は「音の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜のホール：なすび色の暗がり、真ちゅう、ばら色、うすい霧の色）
const HALL = [22, 13, 27];               // 背景（なすび色の暗がり）
const INK = [246, 237, 226];             // 文字（オフホワイト）
const BRASS = [224, 180, 100], ROSE = [236, 126, 152], MIST = [160, 194, 214], PLUM = [150, 104, 172], OKC = [150, 212, 172], BADC = [255, 96, 96];
const DIMC = [180, 164, 184], PANEL = [36, 23, 43], LINEC = [84, 62, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hallBg() {                      // 舞台のあかりのような、まるくやわらかい背景
  background(...HALL);
  let c = drawingContext, g = c.createRadialGradient(width * 0.5, height * 1.05, 40, width * 0.5, height * 1.05, Math.max(width, height) * 0.85);
  g.addColorStop(0, 'rgba(112,52,86,0.42)'); g.addColorStop(0.5, 'rgba(62,32,66,0.25)'); g.addColorStop(1, 'rgba(22,13,27,0)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(PANEL[0], PANEL[1], PANEL[2], 215); rect(x, y, w, h, r === undefined ? 14 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function glowDot(x, y, r, col, a) {      // ぼんやり光る点
  noStroke(); for (let k = 3; k >= 1; k--) { fill(col[0], col[1], col[2], (a === undefined ? 40 : a) / k); ellipse(x, y, r * (2 + k * 1.1), r * (2 + k * 1.1)); }
  fill(...col); ellipse(x, y, r * 2, r * 2);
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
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
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? BRASS : DIMC, 13); }
// ---- 共通のキー：A 自動　R はじめから　Q 音　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'q' || key === 'Q') { toggleSound(); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ROSE : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
