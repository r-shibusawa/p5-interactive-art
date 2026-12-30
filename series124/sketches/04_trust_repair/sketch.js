// ============================================
// 04 失敗のあとの信頼 ─ 毎日の配達ロボット。10 日目に車輪がこわれ、荷物を落としはじめる。12 日目に、ロボットは何を言い、何をする？
// 信頼 = 実績（毎日の結果を少しずつ覚えたもの）+ ことば（すぐ効くが、日ごとにうすれる）。約束のあとの失敗は、だまっているより下がる。
// ことばだけでは、信頼は「いまの実力」までもどって止まる。直したときだけ、実力といっしょに上がっていく。ことばの効き方は、この教材で決めた模型。
// 1〜4 ことば　F 直す／直さない　← → こわれたときの成功率　↑↓ 直したあとの成功率　N 別の日々　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const SAYS04 = [['何も言わない', 0, 0.85, 0, '…'], ['あやまる', 0.25, 0.85, 0, 'ごめんなさい'], ['理由を言う', 0.15, 0.94, 0, '車輪がこわれて、傾いていました'], ['約束する', 0.32, 0.85, 0.04, 'もう落としません']];   // ★ [名前, はじめの効き目, 1 日で残る割合, 失敗 1 回ごとの追いうち, ことば]
const LEARN04 = 0.12, GOOD04 = 0.95, BREAK04 = 10, TALK04 = 12, DAYS04 = 70;                  // ★ 1 日の結果の重み、ふだんの成功率、こわれる日、話す日、見る日数
let way04 = 1, fix04 = false, low04 = 0.35, high04 = 0.95, seed04 = 1, day04 = 0, clock04 = 0, path04 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { way04 = 1; fix04 = false; low04 = 0.35; high04 = 0.95; seed04 = 1; clock04 = 0; begin04(); }
function begin04() { day04 = 0; path04 = live04(way04, fix04, seed04); }

// ---- 模型。e = 実績、w = ことばの分。信頼 = e + w（0〜1 におさめる）
function skill04(d, fix) { return d < BREAK04 ? GOOD04 : fix && d >= TALK04 ? high04 : low04; }   // その日の、配達が成功する確率
function next04(s, way, d, o) {          // o = その日の結果（1 成功、0 失敗。平均の計算では確率のまま入れる）
  let S = SAYS04[way], e = s.e + LEARN04 * (o - s.e), w = s.w * S[2]; if (d === TALK04) w += S[1]; if (d > TALK04) w -= S[3] * (1 - o); return { e, w };
}
function trust04(s) { return clampv(s.e + s.w, 0, 1); }
function mean04(way, fix) { let s = { e: 0.5, w: 0 }, a = [s]; for (let d = 0; d < DAYS04; d++) { s = next04(s, way, d, skill04(d, fix)); a.push(s); } return a; }   // 平均（たくさんの町でならした値）
function live04(way, fix, seed) { let keep = rngState; seedRng(4400 + seed); let u = rangeN(DAYS04).map(() => rnd()); rngState = keep; let s = { e: 0.5, w: 0 }, a = [{ ...s, o: 1 }]; for (let d = 0; d < DAYS04; d++) { let o = u[d] < skill04(d, fix) ? 1 : 0; s = next04(s, way, d, o); a.push({ ...s, o }); } return a; }   // 1 つの町の日々

function draw() {
  let dt = frameSec(); clock04 += dt; if (autoOn) { let c = Math.floor(clock04 / 11) % 5, S = [[1, false], [3, false], [0, true], [2, true], [1, true]][c]; if (S[0] !== way04 || S[1] !== fix04) { way04 = S[0]; fix04 = S[1]; clock04 = Math.floor(clock04 / 11) * 11; begin04(); } } day04 = Math.min(DAYS04, day04 + dt * (day04 > BREAK04 - 1 && day04 < TALK04 + 2 ? 3 : 8));
  townBg(); hudTitle('失敗のあとの信頼', '1〜4 ことば　F 直す／直さない　← → こわれたときの成功率　↑↓ 直したあとの成功率　N 別の日々　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.54, h = height - 124; door04(30, 84, lw, h); side04(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function door04(x, y, w, h) {
  sheet(x, y, w, h); let d = Math.floor(day04), u = day04 - d, now = path04[Math.min(DAYS04, d + 1)], fine = now.o === 1, broken = d >= BREAK04 && !(fix04 && d >= TALK04), hh = h * 0.62, gy = y + 50 + hh * 0.86; clipBox(x + 8, y + 50, w - 16, hh, 8, () => {
    noStroke(); fill(212, 230, 234); rect(x, y, w, h); hillBand(x, w, y + 50 + hh * 0.42, 14, y + h, [198, 214, 178], 2); hillBand(x, w, y + 50 + hh * 0.62, 10, y + h, [176, 200, 160], 5); houseFront(x + w * 0.63, gy, w * 0.28, hh * 0.84, [250, 232, 200], REN, 0.8); treeAt(x + w * 0.56, gy, hh * 0.42); noStroke(); fill(232, 212, 172); rect(x, gy - 6, w, h); fill(214, 190, 148); for (let i = 0; i < 14; i++) ellipse(x + ((i * 71) % 100) / 100 * w, gy + 14 + ((i * 37) % 20), 22, 6);
  });
  let T = trust04(path04[Math.min(DAYS04, d)]), s = hh * 0.5, talk = d === TALK04 || d === TALK04 + 1, X = x + w * 0.4, tilt = broken ? 0.09 : 0; push(); translate(X, gy + 10); rotate(tilt); robotSide(0, 0, s, 1, broken ? 0.1 : 0.9); pop(); let bx = X + s * 0.42, by = gy - s * 0.32; if (d >= 0) { push(); if (!fine) { translate(bx + 26, gy + 12); rotate(0.5); } else translate(bx + 18, by); noStroke(); fill(202, 156, 104); rect(-16, -14, 32, 28, 3); fill(...REN); rect(-3, -14, 6, 28); pop(); }
  personSide(x + w * 0.77, gy + 8, hh * 0.42, BIN, -1, null); if (talk) sayTag('「' + SAYS04[way04][4] + '」' + (fix04 ? '（車輪を直して見せる）' : ''), X, gy - s * 1.0, REND); else if (d >= BREAK04 && !fine) sayTag('荷物を落とした', bx + 40, gy - 20, BADC); else if (fix04 && d > TALK04 + 1 && d < TALK04 + 6) sayTag('新しい車輪', X, gy - s, OKC);
  noStroke(); fill(...PANEL, 225); rect(x + w * 0.66 - 14, y + 58, w * 0.27 + 28, 50, 12); hbar(x + w * 0.66, y + 66, w * 0.27, 14, T, T > 0.6 ? BIN : T > 0.35 ? KARA : REN); say('信頼（模型） ' + fmtN(T), x + w * 0.66, y + 98, INK, 14); say(Math.min(DAYS04, d + 1) + ' 日目', x + 22, y + 78, INK, 18); drawChips(SAYS04.map((q) => q[0]), way04, x + 14, y + 13); say(fix04 ? '✓ 車輪を直す（F）' : '✗ 直さない（F）', x + w - 18, y + 33, fix04 ? OKC : BADC, 15, RIGHT);
  let y2 = y + 66 + hh, cw = (w - 40) / 14, rh = Math.min((h - hh - 100) / 5, 34); say('配達の記録（緑 = 届いた、れんが色 = 落とした）', x + 20, y2 + 6, DIMC, 13); for (let i = 0; i < DAYS04; i++) { let X = x + 20 + (i % 14) * cw, Y = y2 + 18 + Math.floor(i / 14) * rh, seen = i <= d, c = !seen ? LINEC : path04[i + 1].o ? BIN : REN; noStroke(); fill(...(seen ? c : LINEC), seen ? 220 : 120); rect(X + 2, Y + 2, cw - 4, rh - 5, 5); if (i === BREAK04 || i === TALK04) say(i === BREAK04 ? '故障' : '話す', X + cw / 2, Y + rh / 2 + 4, seen ? PANEL : DIMC, 12, CENTER); }
}
function side04(x, y, w, h) {
  sheet(x, y, w, h, '4 つのことばの、信頼の動き（たくさんの町の平均）'); let g = { x: x + 48, y: y + 60, w: w - 68, h: h * 0.42, x0: 0, x1: DAYS04, y0: 0, y1: 1 }, C = [DIMC, SORA, SUMI, REN], M = SAYS04.map((_, i) => mean04(i, fix04)), d = Math.floor(day04); plotAxes(g, '日', '信頼', [0, 10, 20, 30, 40, 50, 60, 70], [0, 0.5, 1]); drawCurve(g, rangeN(DAYS04).map((q) => skill04(q, fix04)), KARA, 2); M.forEach((a, i) => drawCurve(g, a.map(trust04), i === way04 ? C[i] : mixCol(C[i], PANEL, 0.35), i === way04 ? 5 : 2)); dashLine(gX(g, TALK04), g.y, gX(g, TALK04), g.y + g.h, INK, 1.2, [4, 5]);
  drawCurve(g, path04.slice(0, d + 1).map(trust04), INK, 1.4); noStroke(); fill(...INK); ellipse(gX(g, d), gY(g, trust04(path04[d])), 9, 9); let y1 = g.y + g.h + 50; legend(x + 20, y1, [[KARA, '本当の成功率'], [INK, 'この町の信頼']]); SAYS04.forEach((s, i) => legend(x + 160 + (i % 2) * 130, y1 + (i >> 1) * 20, [[C[i], s[0]]]));
  let y2 = y1 + 58, bw = (w - 130) / 2; say('話した日', x + 102, y2, INK, 13); say('58 日後', x + 112 + bw, y2, INK, 13); SAYS04.forEach((s, i) => { let Y = y2 + 24 + i * 26; if (i === way04) { noStroke(); fill(...PALK); rect(x + 10, Y - 17, w - 20, 25, 6); } say(s[0], x + 18, Y, INK, 13); let a = trust04(M[i][TALK04 + 1]), b = trust04(M[i][DAYS04]); hbar(x + 102, Y - 10, bw - 46, 11, a, C[i]); say(fmtN(a), x + 102 + bw - 40, Y, INK, 12); hbar(x + 112 + bw, Y - 10, bw - 46, 11, b, C[i]); say(fmtN(b), x + 112 + 2 * bw - 40, Y, INK, 12); });
  let y3 = y2 + 142; if (y3 < y + h - 24) sayBox(fix04 ? '直すと、どのことばでも、同じ所（直したあとの実力）へ近づく。ことばは、もどるまでの間をつなぐ。' : way04 === 3 ? '約束のあとに落とすと、ことばの分がマイナスに。何も言わないより、低くなる。' : '直さないと、ことばの分はうすれて、「いまの実力」までもどる。', x + 18, y3, w - 36, fix04 ? OKC : BADC, 14);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; way04 = i; begin04(); } return false; }
function keyPressed() {
  if (commonKey('trust-repair', restart04)) return false;
  if (key >= '1' && key <= '4') way04 = +key - 1; else if (key === 'f' || key === 'F') fix04 = !fix04; else if (key === RIGHT_ARROW) low04 = Math.min(0.9, low04 + 0.05); else if (key === LEFT_ARROW) low04 = Math.max(0, low04 - 0.05); else if (key === UP_ARROW) { high04 = Math.min(1, high04 + 0.05); fix04 = true; } else if (key === DOWN_ARROW) { high04 = Math.max(0.1, high04 - 0.05); fix04 = true; } else if (key === 'n' || key === 'N') seed04++; else return false;
  autoOn = false; begin04(); return false;
}

// やってみよう
// 1. 直さずに、4 つのことばをくらべよう。話した日の順番と、58 日後の順番は同じ？
// 2. F で直すと、58 日後はどうなる？ ことばは、いらなくなる？
// 3. ↓ で「直したけれど、前ほどではない」に。約束は、まだ安全？
// 4. SAYS04 に「できないことを先に言う」を足すなら、数字はどう決める？ だれに聞けばわかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; low04 = 0.35; high04 = 0.95; let ok = true, bound = true, cf = true; for (let q = 0; q < 8; q++) { let w = q % 4, f = q > 3, m = mean04(w, f); for (let s = 1; s < 30; s++) for (let p of live04(w, f, s)) if (!(trust04(p) >= 0 && trust04(p) <= 1 && p.e >= 0 && p.e <= 1)) bound = false; let e = m[TALK04].e, p = f ? high04 : low04; for (let n = 1; n <= DAYS04 - TALK04; n++) if (!near(m[TALK04 + n].e, p + (e - p) * Math.pow(1 - LEARN04, n), 1e-12)) cf = false; }
  check('信頼と実績は、いつも 0〜1', bound); check('実績の平均が、式（実力へ一定の割合で近づく）に合う', cf); let N = SAYS04.map((_, i) => mean04(i, false)), F = SAYS04.map((_, i) => mean04(i, true)), T = (a, d) => trust04(a[d]);
  check('話したすぐあとは、約束 > あやまる > 理由 > 何も言わない', T(N[3], 13) > T(N[1], 13) && T(N[1], 13) > T(N[2], 13) && T(N[2], 13) > T(N[0], 13)); check('直さなければ、あやまる・理由の分は消え、こわれた実力にもどる', [0, 1, 2].every((i) => near(T(N[i], DAYS04), low04, 0.02))); check('破った約束は、何も言わないより低くなる', T(N[3], DAYS04) < T(N[0], DAYS04) - 0.1 && near(N[3][DAYS04].w, (-SAYS04[3][3] * (1 - low04)) / (1 - SAYS04[3][2]), 0.01)); check('直せば、どのことばでも、植えた実力に近づく', F.every((a) => near(T(a, DAYS04), high04, 0.03)));
  let s = [0, 0, 0], n = 1500; for (let k = 1; k <= n; k++) { let p = live04(1, true, 9000 + k); [14, 25, 60].forEach((d, i) => { s[i] += p[d].e / n; }); } check('1500 の町の平均が、平均の計算に合う', [14, 25, 60].every((d, i) => near(s[i], F[1][d].e, 0.015))); check('同じ種なら、同じ日々', intHash([live04(1, true, 5).map((q) => q.e)]) === intHash([live04(1, true, 5).map((q) => q.e)]) && intHash([live04(1, true, 5).map((q) => q.e)]) !== intHash([live04(1, true, 6).map((q) => q.e)])); reportSelfTest();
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
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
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
