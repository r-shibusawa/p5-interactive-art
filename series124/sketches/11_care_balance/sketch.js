// ============================================
// 11 手伝いすぎない ─ 毎朝のお茶のしたく、6 つの手順。ロボットが全部してしまうと、本人の「できる力」は使われずに、うすれていく。
// 全部まかせると、むずかしすぎて止まる。まん中か、ようすに合わせると、力は保たれる。力は、自分でできた分だけのび、使わない分だけへる（この教材で決めた模型）。
// でも、いちばん大事なのは 5：どれだけ手伝ってほしいかを、本人が決める。今日はつかれた、という日は、全部おまかせでもよい。
// けがのあとでも、はじめてのことでも、だれにでも起きる話。医療の道具ではない。
// 1〜5 手伝い方　← → 本人の希望（自分でする割合）　T 今日はおまかせ　F 早送り　N 別の日々　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const WAY11 = ['全部する', '手を出さない', 'いつも半分', 'ようすに合わせる', '本人が決める'];
const GROW11 = 0.06, FADE11 = 0.03, SLACK11 = 0.15, STEEP11 = 0.07, START11 = 0.5, DAYS11 = 90;   // ★ のびる速さ、うすれる速さ（1 日あたり）、少し背のびできる幅、できる／できないの境目のなだらかさ、はじめの力、日数
const STEP11 = ['水をくむ', '茶わんを出す', '茶葉を入れる', 'お湯をわかす', '注ぐ', '運ぶ'];   // やさしい順（と、この教材で決めた）
let way11 = 0, wish11 = 0.5, seed11 = 1, rest11 = {}, run11 = null, day11 = 0, clock11 = 0, fast11 = false, all11 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; wish11 = 0.5; seed11 = 1; rest11 = {}; fast11 = false; clock11 = 0; begin11(); }
function begin11() { day11 = 0; run11 = live11(way11); all11 = WAY11.map((_, i) => live11(i)); }

// ---- 模型：s = できる力、L = 自分でする割合（1 − 手伝い）
function able11(L, s) { return 1 / (1 + Math.exp((L - s - SLACK11) / STEEP11)); }                // むずかしすぎると、できない
function rate11(s, L) { let p = L * able11(L, s); return GROW11 * p * (1 - s) - FADE11 * (1 - p) * s; }   // p = 本当に自分でできた分
function oneDay11(s, L) { let h = 0.25; for (let i = 0; i < 4; i++) { let a = rate11(s, L), b = rate11(s + (h / 2) * a, L), c = rate11(s + (h / 2) * b, L), d = rate11(s + h * c, L); s += (h / 6) * (a + 2 * b + 2 * c + d); } return s; }   // 1 日 = 4 分の 1 日を 4 回（ルンゲ–クッタ法）
function hope11(d) { if (rest11[d]) return 0; let keep = rngState; seedRng(seed11 * 1000 + d); let u = rnd(), v = randn(); rngState = keep; return u < 0.12 ? 0.1 : clampv(wish11 + 0.08 * v, 0, 1); }   // 本人のその日の希望：ときどき「今日は休みたい」
function share11(way, s, d) { return [0, 1, 0.5, clampv(s + 0.05, 0, 1), hope11(d)][way]; }        // 手伝い方ごとの、自分でする割合。5 は希望をそのまま使う
function live11(way) { let s = START11, a = []; for (let d = 0; d < DAYS11; d++) { let L = share11(way, s, d); a.push({ s, L, q: able11(L, s) }); s = oneDay11(s, L); } a.push({ s, L: share11(way, s, DAYS11), q: 1 }); return a; }

function draw() {
  let dt = frameSec(); clock11 += dt; if (autoOn) { let w = Math.floor(clock11 / 10) % 5; if (w !== way11) { way11 = w; begin11(); } } day11 += dt * (fast11 ? 30 : day11 < 3 ? 0.9 : 13); if (day11 >= DAYS11) day11 = DAYS11 - 0.001;
  townBg(); hudTitle('手伝いすぎない', '1〜5 手伝い方　← → 本人の希望（自分でする割合）　T 今日はおまかせ　F 早送り　N 別の日々　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.58, h = height - 124; kitchen11(30, 84, lw, h); side11(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function kitchen11(x, y, w, h) {
  sheet(x, y, w, h); drawChips(WAY11, way11, x + 14, y + 13); let d = Math.floor(day11), q = run11[d], u = d < 3 ? day11 - d : 1, hh = h * 0.56, Y = y + 50, fy = Y + hh * 0.88, own = Math.round(q.L * 6); clipBox(x + 8, Y, w - 16, hh, 8, () => {
    noStroke(); fill(250, 234, 206); rect(x, Y, w, hh); for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { fill(...((i + j) % 2 ? [244, 222, 190] : [238, 228, 206])); rect(x + i * 28, Y + hh * 0.36 + j * 28, 27, 27); } fill(...PALS); rect(x + w * 0.38, Y + 24, w * 0.24, hh * 0.28, 6); fill(...PANEL); rect(x + w * 0.495, Y + 24, 6, hh * 0.28); hillBand(x + w * 0.38, w * 0.24, Y + hh * 0.27, 5, Y + 24 + hh * 0.28, [176, 204, 164], 1);
    fill(...mixCol(BIN, INK, 0.1)); rect(x, Y + hh * 0.56, w, hh * 0.34); fill(...mixCol([214, 170, 118], INK, 0.05)); rect(x, Y + hh * 0.53, w, 14); fill(208, 184, 142); rect(x, Y + hh * 0.86, w, hh); });
  let ty = Y + hh * 0.53, sx = (i) => x + w * (0.2 + i * 0.115), done = Math.floor(u * 6.99); for (let i = 0; i < 6; i++) { let X = sx(i), mine = i < own, ok = !mine || i < q.q * 6 + 0.5, on = i < done; push(); translate(X, ty); noStroke(); let a = on ? 1 : 0.35, P = (c) => fill(...mixCol([240, 226, 200], c, a)); if (i === 0) { P(SORA); rect(-13, -34, 26, 34, 4); P(PANEL); rect(-9, -30 + 8, 18, 6); } if (i === 1) { P(REN); arc(0, -18, 34, 36, 0, Math.PI); } if (i === 2) { P(BIN); rect(-12, -30, 24, 30, 3); P(KARA); rect(-12, -22, 24, 8); } if (i === 3) { P(INK); ellipse(0, -14, 40, 28); rect(-4, -36, 8, 10); } if (i === 4) { P(SUMI); ellipse(0, -15, 34, 30); triangle(14, -20, 28, -28, 16, -10); } if (i === 5) { P([176, 120, 76]); rect(-24, -8, 48, 7, 3); P(REN); arc(0, -18, 20, 22, 0, Math.PI); } pop(); if (on) { stroke(...PANEL); strokeWeight(2); fill(...(mine ? (ok ? BIN : BADC) : KARAD)); ellipse(X, ty + 34, 26, 26); say(mine ? (ok ? '本' : '…') : 'ロ', X, ty + 39, PANEL, 13, CENTER); } sayFit(STEP11[i], X, ty + 66, w * 0.11, PANEL, 13, CENTER); }
  let at = Math.min(5, done), mineAt = at < own, bx = sx(at); personSide(mineAt ? bx - w * 0.11 : x + w * 0.09, fy + 34, hh * 0.58, REN, mineAt ? 0 : 1, null); robotSide(mineAt ? x + w * 0.92 : bx + w * 0.12, fy + 34, hh * 0.4, -1, mineAt ? 0.3 : 0.9); let line = way11 === 4 ? (q.L < 0.15 ? '「今日は、おまかせ」' : '「' + own + ' つは、自分でするね」') : ['「やっておきました」', '「……」', '「半分ずつです」', '「ここまで、お願いします」'][way11]; if (way11 === 4) sayTag(line, mineAt ? bx - w * 0.06 : x + w * 0.12, fy + 34 - hh * 0.58, REND); else if (way11 !== 1) sayTag(line, Math.min(x + w - 84, mineAt ? x + w * 0.88 : bx + w * 0.12), fy + 32 - hh * 0.42, KARAD); else if (q.q < 0.5) sayTag('（むずかしくて、止まっている）', bx, fy + 30 - hh * 0.6, BADC);
  let y2 = Y + hh + 26, cw = (w - 40) / 30, rh = Math.min((h - hh - 124) / 3, 44); say((d + 1) + ' 日目　緑 = 自分でした分、からし = ロボット、赤 = むずかしくて止まった分', x + 18, y2, INK, 13); for (let i = 0; i < DAYS11; i++) { let X = x + 20 + (i % 30) * cw, YY = y2 + 12 + Math.floor(i / 30) * rh, r = run11[i]; noStroke(); fill(...LINEC, 140); rect(X, YY, cw - 3, rh - 7, 3); if (i > d) continue; let hb = rh - 7, good = r.L * r.q, bad = r.L - good; fill(...KARA); rect(X, YY, cw - 3, hb * (1 - r.L), 3); fill(...BADC); rect(X, YY + hb * (1 - r.L), cw - 3, hb * bad); fill(...BIN); rect(X, YY + hb * (1 - good), cw - 3, hb * good, 3); } say('いまの力（模型） ' + fmtN(q.s), x + 20, y + h - 14, INK, 14); hbar(x + 176, y + h - 25, w - 206, 12, q.s, BIN);
}
function side11(x, y, w, h) {
  sheet(x, y, w, h, '90 日の、できる力'); let g = { x: x + 48, y: y + 56, w: w - 68, h: h * 0.33, x0: 0, x1: DAYS11, y0: 0, y1: 1 }, C = [KARA, SORA, SUMI, REN, BIN], d = Math.floor(day11); plotAxes(g, '日', 'できる力', [0, 30, 60, 90], [0, 0.5, 1]); all11.forEach((a, i) => { if (i !== way11) drawCurve(g, a.map((q) => q.s), mixCol(C[i], PANEL, 0.35), 2); }); drawCurve(g, run11.slice(0, d + 1).map((q) => q.s), C[way11], 5);
  let y1 = g.y + g.h + 56; WAY11.forEach((n, i) => { let Y = y1 + i * 27; if (i === way11) { noStroke(); fill(...PALK); rect(x + 10, Y - 17, w - 20, 25, 6); } say((i + 1) + ' ' + n, x + 18, Y, INK, 13); hbar(x + 160, Y - 10, w - 220, 11, all11[i][DAYS11].s, C[i]); say(fmtN(all11[i][DAYS11].s), x + w - 18, Y, INK, 13, RIGHT); });
  let g2 = { x: x + 48, y: y1 + 164, w: w - 68, h: h - (y1 - y) - 164 - 104, x0: 0, x1: 1, y0: 0, y1: 0.85 }, xs = rangeN(41).map((i) => i / 40); plotAxes(g2, '自分でする割合（ずっと同じなら）', '90 日後の力', [0, 0.25, 0.5, 0.75, 1], [0, 0.4, 0.8]); drawCurve(g2, xs.map((L) => fixed11(L)), INK, 3, xs); noStroke(); fill(...C[4]); ellipse(gX(g2, wish11), gY(g2, fixed11(wish11)), 13, 13); sayBox(way11 === 4 ? '山のてっぺんでなくてもよい。どれだけ自分でするかは、本人が決める。' : 'どちらのはしでも、力はうすれる。いちばん高い所も、本人の望みとはかぎらない。', x + 18, y + h - 42, w - 36, way11 === 4 ? OKC : DIMC, 13);
}
function fixed11(L) { let s = START11; for (let d = 0; d < DAYS11; d++) s = oneDay11(s, L); return s; }   // 同じ割合を 90 日つづけたあとの力
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; way11 = i; begin11(); } return false; }
function keyPressed() {
  if (commonKey('care-balance', restart11)) return false; let d = Math.floor(day11);
  if (key >= '1' && key <= '5') { way11 = +key - 1; begin11(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { wish11 = clampv(Math.round(wish11 * 20 + (key === RIGHT_ARROW ? 1 : -1)) / 20, 0, 1); way11 = 4; begin11(); } else if (key === 't' || key === 'T') { way11 = 4; for (let i = d; i < d + 1; i++) rest11[i] = !rest11[i]; run11 = live11(4); all11[4] = run11; } else if (key === 'f' || key === 'F') fast11 = !fast11; else if (key === 'n' || key === 'N') { seed11++; rest11 = {}; begin11(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2、どちらも力がうすれる。理由は同じ？
// 2. 4 は、どうして 3 より高くなる？ ロボットは何を見ている？
// 3. 5 で T を押して休む日を入れよう。1 日の休みで、力はどれだけ変わる？
// 4. → で希望を 0.65 にすると、急に下がる。背のびしすぎた日に、ロボットは何と声をかける？
// 5. 「90 日後の力」がいちばん高い設定を、ロボットが勝手に選んでよい？ ほかに大切なものは？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; wish11 = 0.5; seed11 = 1; rest11 = {}; let bound = true, own = true; rngPush(8); for (let k = 0; k < 40; k++) { let s = k % 4 === 0 ? 0 : k % 4 === 1 ? 1 : rnd(); for (let d = 0; d < 200; d++) { s = oneDay11(s, rnd()); if (!(s >= 0 && s <= 1)) bound = false; } } rngPop(); check('力は、どんな手伝い方でも 0〜1', bound); let F = rangeN(21).map((i) => fixed11(i / 20)), m = argMax(F); check('全部するも、手を出さないも、まん中より力が下がる', F[0] < F[m] - 0.3 && F[20] < F[m] - 0.3 && m > 4 && m < 16);
  check('全部すると、力は exp(−うすれる速さ × 日数) でへる', near(F[0], START11 * Math.exp(-FADE11 * DAYS11), 1e-8)); let A = WAY11.map((_, i) => live11(i)); check('ようすに合わせると、いつも半分より高くなる', A[3][DAYS11].s > A[2][DAYS11].s + 0.02); for (let w of [0, 0.35, 0.5, 1]) { wish11 = w; live11(4).slice(0, DAYS11).forEach((q, d) => { if (q.L !== hope11(d)) own = false; }); } wish11 = 0.5; check('5 では、ロボットは本人の希望をそのまま使う（上書きしない）', own);
  rest11 = { 40: true }; let one = live11(4), was = one[40].L === 0; rest11 = {}; let none = live11(4); check('1 日のおまかせは、そのとおりになり、90 日後の力はほとんど変わらない', was && Math.abs(one[DAYS11].s - none[DAYS11].s) < 0.02); let half = START11; for (let d = 0; d < 30; d++) for (let i = 0; i < 40; i++) half += rate11(half, 0.5) / 40; let rk = START11; for (let d = 0; d < 30; d++) rk = oneDay11(rk, 0.5); check('細かいきざみの別の計算とも、合う', near(half, rk, 1e-3)); reportSelfTest();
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
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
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
