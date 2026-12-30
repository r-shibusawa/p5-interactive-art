// ============================================
// 05 信じすぎ ─ 閉館の時間。案内ロボットが、出口はこちら、と指す。でも今日は工事中で、ロボットの地図は少し古い。矢印の看板は、別の方を向いている。
// 来館者は、看板から読んだ手がかりと、「このロボットは、これくらい当たる」という思いを、くらべて決める。思いが高すぎると、まちがった方へもついて行く。
// 先に限界を言う（今日は 6 割くらいです）と、まちがってついて行く人がへる。ひかえめすぎると、正しいときにも聞いてもらえない。人の決め方は、この教材で決めた模型。
// 1〜3 ロボットのひとこと　← → 今日の本当の当たりやすさ　↑↓ 看板の見やすさ　W いつもまちがえさせる　N 別の日　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const MODE05 = [['何も言わない', 0.97], ['先に限界を言う', 0], ['いつもひかえめ', 0.55]];      // ★ 来館者が思う当たりやすさ（0 = 今日の本当の値になる）
const FOLK05 = 40, LAP05 = 6.5;            // 1 回の来館者の数、1 回の秒数
let mode05 = 0, real05 = 0.6, sign05 = 1.4, wrong05 = false, seed05 = 1, lap05 = null, time05 = 0, tally05 = [], clock05 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { mode05 = 0; real05 = 0.6; sign05 = 1.4; wrong05 = false; seed05 = 1; clock05 = 0; clear05(); }
function clear05() { seedRng(5500 + seed05); tally05 = MODE05.map(() => ({ n: 0, ok: 0, bad: 0, badN: 0 })); lap05 = null; time05 = 0; }

// ---- 決め方の模型：看板の手がかり L（対数オッズ）は、正しい出口の側へ平均 m、分散 2m の正規分布。ロボットの指す方には logit(思っている当たりやすさ) を足す
function logit05(p) { return Math.log(p / (1 - p)); }
function said05(mode) { return MODE05[mode][1] || real05; }
function follow05(L, robotRight, r) { return L + (robotRight ? 1 : -1) * logit05(r) > 0; }    // 正しい出口へ行く？
function rate05(robotRight, r, m) { return normCdf((m + (robotRight ? 1 : -1) * logit05(r)) / Math.sqrt(2 * m)); }   // 正しい出口へ行く人の割合
function lost05(r, m) { return 1 - rate05(false, r, m); }                                      // ロボットがまちがえたとき、ついて行ってしまう割合
function total05(r, real, m) { return real * rate05(true, r, m) + (1 - real) * rate05(false, r, m); }   // 全体で、正しい出口へ行ける割合

function begin05() { let right = wrong05 ? false : rnd() < real05, side = rnd() < 0.5 ? -1 : 1; lap05 = { right, side, folk: rangeN(FOLK05).map((i) => { let L = sign05 + Math.sqrt(2 * sign05) * randn(), go = follow05(L, right, said05(mode05)); return { go, L, x: rndRange(-0.42, 0.42), lag: i * 0.045 + rndRange(0, 0.3), col: FIVE[rndInt(4)], gx: rndRange(-0.06, 0.06) }; }) }; time05 = 0; }
function draw() {
  let dt = frameSec(); clock05 += dt; if (autoOn) { let c = Math.floor(clock05 / (LAP05 * 3)) % 3; if (c !== mode05) { mode05 = c; lap05 = null; } } if (!lap05) begin05(); time05 += dt; if (time05 > LAP05) { let t = tally05[mode05], ok = lap05.folk.filter((p) => p.go).length; t.n += FOLK05; t.ok += ok; if (!lap05.right) { t.badN += FOLK05; t.bad += FOLK05 - ok; } begin05(); }
  townBg(); hudTitle('信じすぎ', '1〜3 ロボットのひとこと　← → 今日の本当の当たりやすさ　↑↓ 看板の見やすさ　W いつもまちがえさせる　N 別の日　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.58, h = height - 124; hall05(30, 84, lw, h); side05(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function hall05(x, y, w, h) {
  sheet(x, y, w, h); let q = lap05, cx = x + w / 2, top = y + h * 0.46, t = time05, point = q.right ? q.side : -q.side; clipBox(x + 8, y + 50, w - 16, h - 60, 8, () => {
    noStroke(); fill(244, 230, 206); rect(x, y, w, h); for (let i = 0; i < 5; i++) { let X = x + w * (0.36 + i * 0.07); fill(...mixCol(KARA, INK, 0.3)); rect(X - 2, y + 66, w * 0.055 + 4, 44); fill(...mixCol(FIVE[i], PANEL, 0.35)); rect(X, y + 68, w * 0.055, 40); fill(...PANEL, 150); ellipse(X + w * 0.027, y + 88, 14 + i * 3, 22 - i * 2); }
    fill(216, 186, 142); rect(x, top, w, h); for (let i = -6; i <= 6; i++) { fill(204, 172, 128); quad(cx + i * w * 0.05, top, cx + i * w * 0.05 + 2, top, cx + i * w * 0.13 + 4, y + h, cx + i * w * 0.13, y + h); }
    for (let s of [-1, 1]) { let X = cx + s * w * 0.35, open = t > 4.6, good = s === q.side; fill(...mixCol(REN, INK, 0.3)); rect(X - 66, y + h * 0.17, 132, h * 0.29 + 2, 60, 60, 0, 0); fill(...(open ? (good ? [255, 236, 176] : [120, 108, 104]) : [150, 128, 112])); rect(X - 56, y + h * 0.185, 112, h * 0.275 + 2, 50, 50, 0, 0); if (open && !good) { fill(...KARA); for (let i = 0; i < 3; i++) rect(X - 50, top - 60 + i * 18, 100, 8); } }
    let sx = cx + w * 0.0, sy = y + h * 0.205; push(); translate(sx, sy); let vis = clampv(sign05 / 4, 0.12, 1); fill(...mixCol([230, 214, 188], BIN, vis)); rect(-46, -16, 92, 32, 6); fill(...PANEL, 90 + 165 * vis); triangle(q.side * 34, 0, q.side * 14, -10, q.side * 14, 10); rect(q.side > 0 ? -30 : -14, -3, 44, 6); pop(); say('看板', sx, sy + 34, DIMC, 12, CENTER);
  });
  let rs = h * 0.25, ry = top + rs * 0.42; robotSide(cx, ry, rs, point, 1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(rs * 0.06); line(cx + point * rs * 0.28, ry - rs * 0.38, cx + point * rs * 0.62, ry - rs * 0.52); noStroke();
  q.folk.map((p, i) => [p, i]).sort((a, b) => a[1] - b[1]).forEach(([p]) => { let u = clampv((t - 0.4 - p.lag) / 3, 0, 1), s = p.go ? q.side : -q.side, a = smooth01(Math.min(1, u / 0.45)), b = smooth01((u - 0.45) / 0.55), X0 = cx + p.x * w, Y0 = y + h - 22 - Math.abs(p.gx) * 200, X1 = cx + (p.x < 0 ? -1 : 1) * w * 0.17 + p.x * w * 0.1, Y1 = top + h * 0.3, X2 = cx + s * w * 0.35 + p.gx * w, Y2 = top + 6, X = X0 + (X1 - X0) * a + (X2 - X1) * b, Y = Y0 + (Y1 - Y0) * a + (Y2 - Y1) * b, k = 0.55 + (0.45 * (Y - top)) / (h * 0.5); if (u >= 1 && t < 4.6) { X += 0; } if (t > 4.9 && p.go) return; personSide(X, Y, h * 0.17 * k, p.col, s, u > 0 && u < 1 ? t * 10 + p.lag * 9 : null); });
  let line05 = ['「出口は、こちらです」', '「今日の地図は古く、当たるのは ' + fmtN(real05 * 10, 0) + ' 割くらい。看板も見てください」', '「まちがうかもしれません…こちら、かも」'][mode05]; sayTag(line05, cx, ry - rs * 1.02, REND); drawChips(MODE05.map((m) => m[0]), mode05, x + 14, y + 13);
  if (t > 4.6) { let ok = q.folk.filter((p) => p.go).length; sayTag((q.right ? 'ロボットは正しかった。' : 'ロボットは、まちがっていた。') + '出口へ ' + ok + ' 人、行き止まりへ ' + (FOLK05 - ok) + ' 人', cx, y + h - 20, q.right ? OKC : BADC); }
}
function side05(x, y, w, h) {
  sheet(x, y, w, h, '来館者が思う当たりやすさと、結果'); let g = { x: x + 48, y: y + 58, w: w - 68, h: h * 0.4, x0: 0.5, x1: 1, y0: 0, y1: 1 }, xs = rangeN(99).map((i) => 0.5 + i * 0.005); plotAxes(g, '来館者が思う、ロボットの当たりやすさ', '割合', [0.5, 0.6, 0.7, 0.8, 0.9, 1], [0, 0.5, 1]); drawCurve(g, xs.map((r) => total05(r, real05, sign05)), BIN, 4, xs); drawCurve(g, xs.map((r) => lost05(r, sign05)), REN, 3, xs); dashLine(gX(g, real05), g.y, gX(g, real05), g.y + g.h, KARAD, 2); let r = said05(mode05); for (let [f, c] of [[total05(r, real05, sign05), BIN], [lost05(r, sign05), REN]]) { fill(...c); stroke(...INK); strokeWeight(2); ellipse(gX(g, r), gY(g, f), 14, 14); }
  legend(x + 20, g.y + g.h + 52, [[BIN, '正しい出口へ行ける人（全体）'], [REN, 'ロボットがまちがえたとき、ついて行く人'], [KARAD, '今日の本当の当たりやすさ ' + fmtN(real05)]]); let y1 = g.y + g.h + 142; say('計算', x + 148, y1 - 4, DIMC, 12); say('見た人たち', x + 208, y1 - 4, DIMC, 12); say('計算', x + 318, y1 - 4, DIMC, 12); say('見た人たち', x + 378, y1 - 4, DIMC, 12); say('正しい出口へ', x + 148, y1 - 21, BIND, 13); say('まちがいについて行く', x + 318, y1 - 21, REND, 13);
  MODE05.forEach((m, i) => { let Y = y1 + 20 + i * 27, T = tally05[i], q = said05(i); if (i === mode05) { noStroke(); fill(...PALK); rect(x + 10, Y - 18, w - 20, 26, 6); } sayFit(m[0], x + 18, Y, 124, INK, 14); say(fmtN(100 * total05(q, real05, sign05), 0) + ' %', x + 148, Y, INK, 14); say(T.n ? fmtN((100 * T.ok) / T.n, 0) + ' %' : '—', x + 208, Y, DIMC, 14); say(fmtN(100 * lost05(q, sign05), 0) + ' %', x + 318, Y, INK, 14); say(T.badN ? fmtN((100 * T.bad) / T.badN, 0) + ' %' : '—', x + 378, Y, DIMC, 14); });
  let y2 = y1 + 116; if (y2 < y + h - 40) sayBox('緑の山のてっぺんは、いつも「思い = 本当」の所。信じすぎも、疑いすぎも、損になる（この模型）。', x + 18, y2, w - 36, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; mode05 = i; lap05 = null; } return false; }
function keyPressed() {
  if (commonKey('overtrust', restart05)) return false;
  if (key >= '1' && key <= '3') { mode05 = +key - 1; lap05 = null; } else if (key === RIGHT_ARROW) { real05 = Math.min(0.95, real05 + 0.05); clear05(); } else if (key === LEFT_ARROW) { real05 = Math.max(0.5, real05 - 0.05); clear05(); } else if (key === UP_ARROW) { sign05 = Math.min(6, sign05 + 0.4); clear05(); } else if (key === DOWN_ARROW) { sign05 = Math.max(0.2, sign05 - 0.4); clear05(); } else if (key === 'w' || key === 'W') { wrong05 = !wrong05; clear05(); } else if (key === 'n' || key === 'N') { seed05++; clear05(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. W でいつもまちがえさせて、1 と 2 をくらべよう。行き止まりへ行く人は、何人へる？
// 2. → で本当の当たりやすさを 0.95 にすると、「いつもひかえめ」の損はどれくらい？
// 3. ↑ で看板を見やすくすると、赤い線はどうなる？ ロボットのほかに、直せるものは？
// 4. 「6 割」と言われて、どう感じる？ 数字のほかに、限界を伝える方法を考えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(5); real05 = 0.6; let mono = true, peak = true, less = true, th = true; for (let m of [0.3, 1.4, 4]) for (let r = 0.5; r < 0.98; r += 0.02) if (lost05(r + 0.01, m) <= lost05(r, m)) mono = false;
  for (let m of [0.6, 1.4, 3]) for (let real of [0.55, 0.6, 0.75, 0.9]) { let f = rangeN(98).map((i) => total05(0.501 + i * 0.005, real, m)); if (Math.abs(0.501 + argMax(f) * 0.005 - real) > 0.006) peak = false; if (lost05(real, m) >= lost05(0.97, m)) less = false; } for (let i = 0; i < 300; i++) { let L = randn() * 2 + 1, was = false; for (let r = 0.5; r < 0.99; r += 0.01) { let f = !follow05(L, false, r); if (was && !f) th = false; was = f; } }
  check('当たると思うほど、まちがいについて行く人がふえる', mono); check('ひとりずつの決め方も、境目は 1 つ（もどらない）', th); check('先に限界を言うと、まちがってついて行く人がへる', less); check('全体がいちばんよいのは、思い = 本当 の所', peak); check('思いが半々（0.5）なら、ロボットの指す方は関係ない', near(rate05(true, 0.5, 1.4), rate05(false, 0.5, 1.4), 1e-9));
  let ok = 0, bad = 0, n = 20000, r = 0.97, m = 1.4; for (let i = 0; i < n; i++) { let L = m + Math.sqrt(2 * m) * randn(); if (follow05(L, true, r)) ok++; if (!follow05(L, false, r)) bad++; } check('2 万人を歩かせた割合が、式に合う', near(ok / n, rate05(true, r, m), 0.015) && near(bad / n, lost05(r, m), 0.015)); check('ひかえめすぎは、よく当たるロボットで損になる', total05(0.55, 0.95, 1.4) < total05(0.95, 0.95, 1.4) - 0.05); rngPop(); reportSelfTest();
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
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...BIN); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? REN : BIN)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 点線と矢印
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
