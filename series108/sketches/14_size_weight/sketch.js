// ============================================
// 14 大きいのに軽い ─ 重さが同じ 3 つの箱。持ってみると、小さい箱のほうが重く感じる（大きさ・重さの錯覚）。
// 大きさから予想した重さ q（大きいほど重いはず）と、本当の重さ m。感じる重さ ψ を、2 つの模型で計算する。
//   差を強める模型：log ψ = log m + κ·(log m − log q)　…　予想より軽いと、もっと軽く感じる
//   平均の模型　　：log ψ = w·log m + (1 − w)·log q　　…　予想のほうへ引きよせられる（手がかりの、ふつうの統合）
// 2 つの模型は、向きが逆になる。錯覚の向きに合うのは「差を強める」ほう。しくみの説明は、まだ 1 つに決まっていない。
// M 模型　← → κ または w　↑↓ 箱の大きさの比　N 別の評価者　A 自動　R はじめから　S 画像を保存
// （手がかりの統合は series101）
// ============================================

const MASS14 = 500;                      // 本当の重さ [g]（3 つとも同じ）
const COL14 = [[178, 88, 56], [192, 144, 70], [98, 112, 126]], NAME14 = ['小', '中', '大'];
let mod14 = 0, kap14 = 0.35, wt14 = 0.7, rat14 = 2, seed14 = 4, clock14 = 0, lift14 = 0, panel14 = null, show14 = [500, 500, 500];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { mod14 = 0; kap14 = 0.35; wt14 = 0.7; rat14 = 2; seed14 = 4; clock14 = 0; lift14 = 0; show14 = [500, 500, 500]; remake14(); }
function vols14(r) { return [1 / r, 1, r]; }                               // 体積 [L]。中の箱を 1 L とする
function expect14(v) { return MASS14 * v; }                                // 大きさからの予想 q [g]：中の箱と同じ中身（1 L で 500 g）だと思う
function contrast14(m, mh, k) { return Math.exp(Math.log(m) + k * (Math.log(m) - Math.log(mh))); }
function average14(m, mh, w) { return Math.exp(w * Math.log(m) + (1 - w) * Math.log(mh)); }
function weightOf14(sm, sp) { return (sp * sp) / (sp * sp + sm * sm); }    // 統合の重み：持った感じのばらつき sm と、予想のばらつき sp から（ばらつきの小さいほうを信じる）
function feel14(k, m, mh) { return k ? average14(m, mh, wt14) : contrast14(m, mh, kap14); }
function people14(k, r, n, seed) { rngPush(seed); let out = vols14(r).map(() => []); for (let i = 0; i < n; i++) { let bias = 0.12 * randn(); vols14(r).forEach((v, j) => out[j].push(Math.exp(Math.log(feel14(k, MASS14, expect14(v))) + bias + 0.1 * randn()))); } rngPop(); return out; }   // 合成の評価者の答え [g]
function geo14(a) { return Math.exp(meanOf(a.map(Math.log))); }            // 幾何平均（比の世界での平均）
function slope14(P, r) { let x = [], y = []; vols14(r).forEach((v, j) => P[j].forEach((q) => { x.push(Math.log(expect14(v))); y.push(Math.log(q)); })); let mx = meanOf(x), my = meanOf(y), a = 0, b = 0; x.forEach((q, i) => { a += (q - mx) * (y[i] - my); b += (q - mx) ** 2; }); return a / b; }   // 予想が 1 % 重くなると、感じる重さは何 % 変わるか
function remake14() { panel14 = people14(mod14, rat14, 60, seed14); }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); clock14 += dt; if (autoOn) { let k = Math.floor(clock14 / 8) % 2; if (k !== mod14) { mod14 = k; remake14(); } } lift14 = (lift14 + dt / 4) % 1; let V = vols14(rat14), F = V.map((v) => feel14(mod14, MASS14, expect14(v))), E = 1 - Math.exp(-dt * 4); show14 = show14.map((v, i) => mixv(v, F[i], E));
  hudTitle('大きいのに軽い：3 つとも 500 g', 'M 模型（' + (mod14 ? '平均' : '差を強める') + '）　← → ' + (mod14 ? '重み w ' + fmtN(wt14, 2) : '強め方 κ ' + fmtN(kap14, 2)) + '　↑↓ 大きさの比 ' + fmtN(rat14, 1) + ' 倍ずつ　N 別の評価者　A 自動　R はじめから　S 画像を保存');
  // ---- 上：箱を持ち上げる
  let x0 = 30, y0 = 98, w = width - 60, h = height * 0.4, fl = y0 + h - 58; panelBox(x0, y0, w, h, 14); noStroke(); fill(214, 198, 170); rect(x0 + 1, fl, w - 2, h - (fl - y0) - 1, 0, 0, 13, 13); let unit = Math.min(w / 9.5, (h - 130) / Math.cbrt(4)) / 1;
  V.forEach((v, i) => {
    let s = unit * Math.cbrt(v), cx = x0 + w * (0.17 + 0.33 * i), t = lift14, over = Math.log(v) * 0.45, up = t < 0.15 ? 0 : t < 0.75 ? clampv((t - 0.15) / 0.12, 0, 1) : clampv((0.9 - t) / 0.15, 0, 1), q = Math.max(0, t - 0.2), jump = t > 0.15 && t < 0.75 ? 1 + over * Math.exp(-q * 14) * Math.cos(q * 30) : 1, y = fl - easeT(up) * 34 * jump, col = COL14[i], d = s * 0.22;
    noStroke(); fill(...INK, 30); ellipse(cx + d / 2, fl + 5, s * 1.15, 12); fill(...mixCol(col, [255, 255, 255], 0.25)); quad(cx - s / 2, y - s, cx - s / 2 + d, y - s - d * 0.7, cx + s / 2 + d, y - s - d * 0.7, cx + s / 2, y - s); fill(...mixCol(col, INK, 0.3)); quad(cx + s / 2, y - s, cx + s / 2 + d, y - s - d * 0.7, cx + s / 2 + d, y - d * 0.7, cx + s / 2, y); fill(...col); rect(cx - s / 2, y - s, s, s); say('500 g', cx, y - s / 2 + 6, [255, 255, 255], Math.max(13, s * 0.17), CENTER);
    noFill(); stroke(222, 166, 140); strokeWeight(13); let hy = y - s - d * 0.4; line(cx + d / 2, hy - 1, cx + d / 2, y0 + 6); strokeWeight(9); arc(cx + d / 2, hy - 9, 34, 36, 0.2, Math.PI - 0.2); say(NAME14[i] + '　' + fmtN(v, 2) + ' L', cx, fl + 32, INK, 16, CENTER); say('予想 ' + fmtN(expect14(v), 0) + ' g', cx, fl + 50, DIMC, 13, CENTER);
  }); say('予想より軽い箱は、力を入れすぎて、勢いよく上がる（上の絵の動きは、大げさに描いている）', x0, height - 40, DIMC, 13);
  // ---- 左下：感じる重さ
  let y1 = y0 + h + 44, gh = height - y1 - 112, bw = w * 0.42, mx = 1250, X = (q) => x0 + 50 + clampv(q / mx, 0, 1) * (bw - 120); say('感じる重さ：' + (mod14 ? '平均の模型' : '差を強める模型') + '（棒）と、合成の評価者 60 人（点）', x0, y1 - 8, INK, 15); stroke(...DIMC); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(X(500), y1 + 6, X(500), y1 + gh); drawingContext.setLineDash([]); say('本当の 500 g', X(500) + 6, y1 + gh + 14, DIMC, 13);
  V.forEach((v, i) => { let y = y1 + (gh * (i + 0.5)) / 3, bh = Math.min(38, gh / 3 - 12); say(NAME14[i], x0 + 12, y + 6, INK, 18); noStroke(); fill(...COL14[i], 215); rect(X(0), y - bh / 2, X(show14[i]) - X(0), bh, 5); panel14[i].forEach((q, k) => { fill(...INK, 80); circle(X(q), y - bh * 0.34 + ((k * 7) % 11) * bh * 0.068, 5); }); say(fmtN(F[i], 0) + ' g', x0 + bw, y + 6, INK, 16, RIGHT); });
  // ---- 右下：予想と感じる重さ（両対数）
  let g = { x: x0 + bw + 80, y: y1 + 4, w: w * 0.3, h: gh - 14, x0: Math.log(100), x1: Math.log(2500), y0: Math.log(200), y1: Math.log(1300) }; plotAxes(g, '大きさから予想した重さ [g]（対数）', '感じる重さ [g]（対数）', [], []); for (let v of [100, 200, 500, 1000, 2000]) say(v, gX(g, Math.log(v)), g.y + g.h + 17, DIMC, 12, CENTER); for (let v of [250, 500, 1000]) say(v, g.x - 6, gY(g, Math.log(v)) + 4, DIMC, 12, RIGHT);
  stroke(...LINEC); strokeWeight(2); line(g.x, gY(g, Math.log(500)), g.x + g.w, gY(g, Math.log(500))); for (let k of [0, 1]) { let a = [], b = []; for (let u = Math.log(100); u <= Math.log(2500); u += 0.05) { let f = Math.log(feel14(k, MASS14, Math.exp(u))); if (f > g.y0 && f < g.y1) { a.push(u); b.push(f); } } drawCurve(g, b, k ? DEEPG : TERRA, k === mod14 ? 4 : 1.8, a); } noStroke(); V.forEach((v, i) => { fill(...COL14[i]); stroke(255); strokeWeight(2); circle(gX(g, Math.log(expect14(v))), gY(g, Math.log(geo14(panel14[i]))), 15); });
  let tx = g.x + g.w + 36, tw = width - tx - 34; legend(tx, y1 + 10, [[TERRA, '差を強める'], [DEEPG, '平均（統合）']]); say('かたむき ' + fmtN(slope14(panel14, rat14), 2), tx, y1 + 72, INK, 16); sayBox((mod14 ? '＋：大きい箱ほど重く感じる。本当の錯覚とは逆の向き' : '−：大きい箱ほど軽く感じる。錯覚と同じ向き') + '。評価者の答えから求めた値', tx, y1 + 98, tw, mod14 ? BADC : OKC, 14); if (gh > 190) sayBox('ペットボトルと小石で試せる', tx, y1 + 188, tw, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; mod14 = 1 - mod14; remake14(); return false; }
function keyPressed() {
  if (commonKey('size_weight', restart14)) return false; let d = key === RIGHT_ARROW ? 0.05 : -0.05;
  if (key === 'm' || key === 'M') mod14 = 1 - mod14; else if (key === LEFT_ARROW || key === RIGHT_ARROW) { if (mod14) wt14 = clampv(wt14 + d, 0, 1); else kap14 = clampv(kap14 + d, 0, 0.8); } else if (key === UP_ARROW) rat14 = Math.min(3, rat14 + 0.2); else if (key === DOWN_ARROW) rat14 = Math.max(1, rat14 - 0.2); else if (key === 'n' || key === 'N') seed14 = (seed14 % 99) + 1; else return false;
  autoOn = false; remake14(); return false;
}

// やってみよう
// 1. M で 2 つの模型を行き来しよう。3 つの箱の順番はどう変わる？
// 2. ペットボトルに水を入れ、小さい袋の小石と同じ重さにしよう（はかりで合わせる）。本当に小さいほうが重く感じる？
// 3. ↓ で大きさの比を 1 にすると、錯覚はどうなる？　理由を式で言おう
// 4. ★ expect14 を変えて「見た目は石、中身は発泡スチロール」の予想にすると、どう感じるはず？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let m = 500, V = vols14(2).map(expect14), a = V.map((q) => contrast14(m, q, 0.35)), b = V.map((q) => average14(m, q, 0.7)); check('差を強める模型：同じ重さなら、小さい箱のほうが重く感じる', a[0] > a[1] && a[1] > a[2] && a[0] > m && a[2] < m); check('平均の模型では、向きが逆になる（大きい箱のほうが重い）', b[0] < b[1] && b[1] < b[2] && b[0] < m && b[2] > m);
  check('予想どおりの重さなら、どちらの模型も本当の重さ', near(a[1], m, 1e-9) && near(b[1], m, 1e-9)); check('κ = 0 と w = 1 なら、錯覚は消える', V.every((q) => near(contrast14(m, q, 0), m, 1e-9) && near(average14(m, q, 1), m, 1e-9)) && V[0] !== V[2]);
  let k0 = [mod14, kap14, wt14]; kap14 = 0.35; wt14 = 0.7; let s = slope14(people14(0, 2, 400, 6), 2), t = slope14(people14(1, 2, 400, 6), 2); [mod14, kap14, wt14] = k0; check('合成の評価から、かたむき −κ と 1 − w を取りもどせる（400 人、±0.05）', near(s, -0.35, 0.05) && near(t, 0.3, 0.05));
  check('平均の模型の重み：ばらつきが同じなら半分、持った感じが確かなほど 1 に近い', near(weightOf14(2, 2), 0.5, 1e-12) && weightOf14(0.1, 2) > 0.99 && weightOf14(2, 0.1) < 0.01); check('大きさの比が 1 なら、3 つの箱の感じ方は同じ', vols14(1).every((v) => near(contrast14(m, expect14(v), 0.35), m, 1e-9))); reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
