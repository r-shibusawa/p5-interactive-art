// ============================================
// 10 画面で見るか、目の前か ─ 「うなずくロボットは、うなずかないロボットより感じがよい？」同じ実験を、映像・目の前・さわれる、の 3 通りでする。
// 効果の大きさがちがうと、必要な人数もちがう。1 組の人数 n = 2 ×（z₁ + z₂）² ÷ d²。効果が半分なら、人数は 4 倍。
// 映像は 1 人が短い時間ですむが、人数が要る。目の前は少なくてすむが、1 人に時間がかかる。3 つの効果の大きさは、この教材で決めた模型（研究によって、差は大きくも小さくも、ないこともある）。
// 1〜3 やり方をえらぶ　← → その効果の大きさ　↑↓ 見つけたい確率　V 映像で決めた人数を、全部に使う　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const ROOM10 = [['映像', 0.25, 5], ['目の前', 0.5, 40], ['さわれる', 0.7, 60]];                // ★ [やり方, 効果の大きさ d（点のばらつき = 1）, 1 人にかかる分]
let pick10 = 0, eff10 = [], pow10 = 0.8, same10 = false, seed10 = 1, fillN10 = 0, clock10 = 0, runs10 = null, demo10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { pick10 = 0; eff10 = ROOM10.map((r) => r[1]); pow10 = 0.8; same10 = false; seed10 = 1; clock10 = 0; clear10(); }
function clear10() { fillN10 = 0; seedRng(1010 + seed10); runs10 = ROOM10.map(() => ({ n: 0, hit: 0 })); demo10 = ROOM10.map((_, i) => one10(eff10[i], size10(i))); }

// ---- 必要な人数と、見つかる確率（点のばらつきは 1 とわかっている z 検定、両側 5 %）
function need10(d, p) { let z = normInv(0.975) + normInv(p); return Math.ceil((2 * z * z) / (d * d) - 1e-9); }
function power10(d, n) { let m = d * Math.sqrt(n / 2), c = normInv(0.975); return 1 - normCdf(c - m) + normCdf(-c - m); }
function size10(i) { return need10(eff10[same10 ? 0 : i], pow10); }
function one10(d, n) { let s = 0, t = 0; for (let i = 0; i < n; i++) { s += d + randn(); t += randn(); } let m = (s - t) / n; return { m, se: Math.sqrt(2 / n), hit: Math.abs(m) > normInv(0.975) * Math.sqrt(2 / n) }; }
function hours10(i) { return (2 * size10(i) * ROOM10[i][2]) / 60; }

function draw() {
  let dt = frameSec(); clock10 += dt; fillN10 += dt * 0.22; if (autoOn) { let c = Math.floor(clock10 / 9) % 4; pick10 = c % 3; let s = c === 3; if (s !== same10) { same10 = s; clear10(); } } for (let q = 0; q < 3; q++) { let r = runs10[q]; if (r.n < 600) { r.n++; if (one10(eff10[q], size10(q)).hit) r.hit++; } }
  townBg(); hudTitle('画面で見るか、目の前か', '1〜3 やり方をえらぶ　← → その効果の大きさ　↑↓ 見つけたい確率　V 映像で決めた人数を、全部に使う　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.62, h = height - 124; rooms10(30, 84, lw, h); side10(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function rooms10(x, y, w, h) {
  sheet(x, y, w, h); drawChips(ROOM10.map((r) => r[0]), pick10, x + 14, y + 13); let pw = (w - 32) / 3, hh = h * 0.46, Y = y + 50, fy = Y + hh * 0.84, t = clock10, nod = Math.max(0, Math.sin(t * 3)) * 5; for (let i = 0; i < 3; i++) {
    let X = x + 8 + i * (pw + 8), col = [SORA, BIN, REN][i]; clipBox(X, Y, pw, hh, 8, () => { noStroke(); fill(...[[222, 232, 236], [226, 234, 216], [250, 226, 204]][i]); rect(X, Y, pw, hh); fill(...[[186, 176, 164], [200, 176, 130], [218, 178, 132]][i]); rect(X, Y + hh * 0.72, pw, hh); if (i === 0) { fill(...INK); rect(X + pw * 0.44, Y + hh * 0.22, pw * 0.5, hh * 0.42, 8); fill(...PALG); rect(X + pw * 0.46, Y + hh * 0.245, pw * 0.46, hh * 0.37, 4); fill(...INK); rect(X + pw * 0.66, Y + hh * 0.64, 14, hh * 0.1); fill(...mixCol(KARA, INK, 0.5)); rect(X + pw * 0.48, Y + hh * 0.73, pw * 0.42, 10, 3); } });
    if (i === 0) robotSide(X + pw * 0.69, Y + hh * 0.6 + nod * 0.4, hh * 0.3, -1, 0.8); else robotSide(X + pw * (i === 1 ? 0.74 : 0.64), fy + nod, hh * 0.5, -1, 0.9); let px = X + pw * (i === 2 ? 0.34 : 0.22); personSide(px, fy + 10, hh * 0.48, col, 1, null); if (i === 2) { stroke(240, 210, 180); strokeWeight(7); line(px + 14, fy - hh * 0.22, X + pw * 0.64 - hh * 0.15, fy - hh * 0.12); noStroke(); }
    if (i === pick10) { noFill(); stroke(...KARAD); strokeWeight(3.5); rect(X + 2, Y + 2, pw - 4, hh - 4, 8); noStroke(); } say(ROOM10[i][0], X + 14, Y + 26, INK, 17); say('効果 d = ' + fmtN(eff10[i]), X + pw - 12, Y + 26, INK, 14, RIGHT);
    let n = size10(i), show = Math.min(1, fillN10), y2 = Y + hh + 26; say('1 組 ' + n + ' 人（2 組で ' + 2 * n + ' 人）', X + 4, y2, INK, 14); let need = Math.max(...[0, 1, 2].map(size10)), cols = 18, cs = pw / cols, rows = Math.ceil(need / cols), rh = Math.min(cs, (h - hh - 162) / rows); for (let q = 0; q < n * show; q++) { noStroke(); fill(...col, 210); let XX = X + ((q % cols) + 0.5) * cs, YY = y2 + 14 + Math.floor(q / cols) * rh; ellipse(XX, YY + rh * 0.3, Math.min(cs, rh) * 0.42, Math.min(cs, rh) * 0.42); arc(XX, YY + rh * 0.95, Math.min(cs, rh) * 0.7, rh * 0.8, Math.PI, 2 * Math.PI); }
    let d = demo10[i], yb = y + h - 46, S = (v) => X + 6 + ((clampv(v, -0.6, 1.4) + 0.6) / 2) * (pw - 12); if (show >= 1) { stroke(...LINEC); strokeWeight(2); line(S(0), yb - 14, S(0), yb + 14); stroke(...(d.hit ? OKC : DIMC)); strokeWeight(4); line(S(d.m - 1.96 * d.se), yb, S(d.m + 1.96 * d.se), yb); noStroke(); fill(...(d.hit ? OKC : DIMC)); ellipse(S(d.m), yb, 12, 12); say(d.hit ? '差が見えた ' + fmtN(d.m) : 'はっきりしない ' + fmtN(d.m), X + 6, yb + 30, d.hit ? OKC : BADC, 13); }
  }
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, '効果の大きさと、必要な人数'); let g = { x: x + 52, y: y + 58, w: w - 72, h: h * 0.36, x0: 0.15, x1: 1.15, y0: 0, y1: need10(0.2, pow10) * 1.06 }, xs = rangeN(91).map((i) => 0.2 + i * 0.01); plotAxes(g, '効果の大きさ d', '1 組の人数', [0.2, 0.4, 0.6, 0.8, 1], [0, 100, 200, 300, 400, 500, 600].filter((v) => v < g.y1)); drawCurve(g, xs.map((d) => need10(d, pow10)), INK, 3, xs); eff10.forEach((d, i) => { noStroke(); fill(...[SORA, BIN, REN][i]); ellipse(gX(g, d), gY(g, need10(d, pow10)), i === pick10 ? 18 : 13, i === pick10 ? 18 : 13); say(ROOM10[i][0] + ' ' + need10(d, pow10), gX(g, d) + 12, gY(g, need10(d, pow10)) - 10, [SORA, BIN, REN][i].map((v) => v * 0.8), 14); }); say('効果が半分 → 人数は 4 倍', g.x + g.w - 6, g.y + 22, DIMC, 13, RIGHT);
  let y1 = g.y + g.h + 58; say('見つけたい確率 ' + fmtN(pow10 * 100, 0) + ' %' + (same10 ? '　人数は、映像で決めた数' : ''), x + 18, y1, same10 ? BADC : INK, 15); say('見つかる確率', x + 98, y1 + 28, DIMC, 13); say('かかる時間', x + 98 + (w - 116) / 2, y1 + 28, DIMC, 13); let H = [0, 1, 2].map(hours10), top = Math.max(...H), bw = (w - 116) / 2; ROOM10.forEach((r, i) => { let Y = y1 + 54 + i * 44, p = power10(eff10[i], size10(i)), q = runs10[i], c = [SORA, BIN, REN][i]; if (i === pick10) { noStroke(); fill(...PALK); rect(x + 10, Y - 20, w - 20, 42, 6); } say(r[0], x + 18, Y, INK, 14); hbar(x + 98, Y - 11, bw - 56, 12, p, c); say(fmtN(p * 100, 0) + ' %', x + 98 + bw - 50, Y, INK, 13); say('ためした ' + (q.n ? fmtN((100 * q.hit) / q.n, 0) : 0) + ' %', x + 98, Y + 16, DIMC, 12); hbar(x + 98 + bw, Y - 11, bw - 60, 12, H[i] / top, KARA); say(fmtN(H[i], 0) + ' 時間', x + w - 16, Y, INK, 13, RIGHT); say('1 人 ' + r[2] + ' 分', x + 98 + bw, Y + 16, DIMC, 12); });
  sayBox(same10 ? '映像の小さな効果に合わせると、目の前の実験は、人も時間も使いすぎる。逆なら、足りなくなる。' : '映像で出た答えが、目の前でも同じとはかぎらない。知りたいのは、どちらの場面？', x + 18, y1 + 206, w - 36, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; pick10 = i; } return false; }
function keyPressed() {
  if (commonKey('video-or-real', restart10)) return false;
  if (key >= '1' && key <= '3') pick10 = +key - 1; else if (key === RIGHT_ARROW) { eff10[pick10] = Math.min(1.1, Math.round(eff10[pick10] * 20 + 1) / 20); clear10(); } else if (key === LEFT_ARROW) { eff10[pick10] = Math.max(0.2, Math.round(eff10[pick10] * 20 - 1) / 20); clear10(); } else if (key === UP_ARROW) { pow10 = Math.min(0.95, Math.round(pow10 * 20 + 1) / 20); clear10(); } else if (key === DOWN_ARROW) { pow10 = Math.max(0.5, Math.round(pow10 * 20 - 1) / 20); clear10(); } else if (key === 'v' || key === 'V') { same10 = !same10; clear10(); } else if (key === 'n' || key === 'N') { seed10++; clear10(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 映像の効果を 0.5 にすると、人数はどれだけへる？
// 2. ↑ で見つけたい確率を 95 % に。人数は何倍になる？
// 3. 3 つの中で、かかる時間がいちばん短いのは？ それが、いちばんよい実験？
// 4. 「さわれる」実験で、気をつけることは？ けが、いやがる人、消毒、時間…

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(21); let ex = true, quad4 = true, mono = true; for (let d of [0.25, 0.4, 0.5, 0.7, 1]) for (let p of [0.7, 0.8, 0.9]) { let n = need10(d, p); if (power10(d, n) < p - 1e-6 || power10(d, n - 1) >= p + 1e-4) ex = false; if (Math.abs(need10(d / 2, p) - 4 * n) > 4) quad4 = false; if (need10(d, p) <= need10(d + 0.1, p) || need10(d, p + 0.05) <= n) mono = false; } check('式の人数は、目標の確率に届く、いちばん少ない人数', ex); check('効果が半分なら、人数は約 4 倍', quad4); check('効果が小さいほど、確率を高くするほど、人数がふえる', mono);
  let ok = true; for (let [d, n] of [[0.25, need10(0.25, 0.8)], [0.5, need10(0.5, 0.8)], [0.7, need10(0.7, 0.8)], [0, 60]]) { let c = 0, N = d === 0.25 ? 900 : 2000; for (let i = 0; i < N; i++) if (one10(d, n).hit) c++; let p = power10(d, n); if (Math.abs(c / N - p) > 4 * Math.sqrt((p * (1 - p)) / N)) ok = false; } check('ためした割合が、計算した確率に合う（効果 0 もふくめて）', ok); check('確率の逆の計算が、もとにもどる', [0.1, 0.5, 0.8, 0.975].every((p) => near(normCdf(normInv(p)), p, 1e-7))); check('目の前の人数を映像に使うと、半分も見つからない（この模型）', power10(0.25, need10(0.5, 0.8)) < 0.4); check('効果 0 なら、見つかる確率は 5 %', near(power10(0, 50), 0.05, 1e-5)); rngPop(); reportSelfTest();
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
