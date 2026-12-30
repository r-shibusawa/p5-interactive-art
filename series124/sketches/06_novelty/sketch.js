// ============================================
// 06 あきられる ─ 2 つのロボットが、家にやってきた。おしゃべりロボットと、洗たくものロボット。最初の 2 週間で人気なのは？ 2 か月後は？
// 使う回数 = めずらしさ（へっていく）+ 習慣（少しずつ育つ）+ 足したふるまいの新しさ。短い実験の窓だけで見ると、順番が逆になる。
// 新しいふるまいは 4 つだけ用意できる。はじめに全部？ 2 週間おき？ へってきたら足す？ 足し方で、合計と「いちばん少ない週」が変わる。回数の曲線は、この教材で決めた模型。
// 1〜4 新しいふるまいの足し方　W 実験の窓（最初の 2 週間 → 2 か月）　← → めずらしさが消える早さ　N 別の 12 軒　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const PET06 = [['おしゃべりロボット', 10, 1.5, 20], ['洗たくものロボット', 3, 6, 15]];       // ★ [名前, はじめのめずらしさ, 育ちきった習慣, 習慣が育つ日数]
const ADD06 = [['足さない', []], ['はじめに全部', [0, 0, 0, 0]], ['10 日おき', [10, 20, 30, 40]], ['へったら足す', null]];   // ★ 新しいふるまいを足す日
const BUMP06 = 3, DAYS06 = 56, HOMES06 = 12, LOW06 = 2.2;                                       // ★ 1 つの新しさの大きさ、日数、家の数、「へった」と見なす回数
let fade06 = 6, add06 = 0, wide06 = false, seed06 = 1, day06 = 0, clock06 = 0, logs06 = null, plan06 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { fade06 = 6; add06 = 0; wide06 = false; seed06 = 1; clock06 = 0; begin06(); }
function begin06() { day06 = 0; plan06 = days06(add06); let keep = rngState; seedRng(6600 + seed06); logs06 = PET06.map((_, k) => rangeN(DAYS06).map((d) => meanOf(rangeN(HOMES06).map(() => { let m = use06(k, d, k ? [] : plan06); return Math.max(0, m + 0.8 * Math.sqrt(m) * randn()); })))); rngState = keep; }   // 12 軒の平均（ゆらぎつき）

// ---- 模型（1 日あたりの回数）
function novel06(k, d) { return PET06[k][1] * Math.exp(-d / fade06); }
function habit06(k, d) { return PET06[k][2] * (1 - Math.exp(-d / PET06[k][3])); }
function fresh06(d, plan) { let s = 0; for (let q of plan) if (d >= q) s += BUMP06 * Math.exp(-(d - q) / fade06); return s; }
function use06(k, d, plan) { return novel06(k, d) + habit06(k, d) + fresh06(d, plan); }
function days06(way) { if (ADD06[way][1]) return ADD06[way][1]; let p = []; for (let d = 1; d < DAYS06 && p.length < 4; d++) if (use06(0, d, p) < LOW06) p.push(d); return p; }   // 「へったら足す」は、予想の回数が境目を下回った日に
function span06(k, plan, a, b) { let s = 0; for (let d = a; d < b; d++) s += use06(k, d, plan); return s / (b - a); }                     // a 日目から b 日目の前までの、1 日の平均
function worst06(plan) { return Math.min(...rangeN(8).map((w) => span06(0, plan, w * 7, w * 7 + 7))); }
function cross06() { for (let d = 0; d < DAYS06; d++) if (use06(1, d, []) > use06(0, d, plan06)) return d; return -1; }   // 追いこす日

function draw() {
  let dt = frameSec(); clock06 += dt; if (autoOn) { let c = Math.floor(clock06 / 10) % 5, S = [[0, false], [0, true], [1, true], [2, true], [3, true]][c]; if (S[0] !== add06 || S[1] !== wide06) { add06 = S[0]; wide06 = S[1]; begin06(); } } day06 = Math.min(DAYS06, day06 + dt * 8);
  townBg(); hudTitle('あきられる', '1〜4 新しいふるまいの足し方　W 実験の窓（最初の 2 週間 → 2 か月）　← → めずらしさが消える早さ　N 別の 12 軒　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.55, h = height - 124; rooms06(30, 84, lw, h); side06(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function rooms06(x, y, w, h) {
  sheet(x, y, w, h); let hh = h * 0.56, d = Math.min(DAYS06 - 1, Math.floor(day06)), t = clock06, pw = (w - 24) / 2; for (let k = 0; k < 2; k++) {
    let X = x + 8 + k * (pw + 8), Y = y + 50, fy = Y + hh * 0.86, n = logs06[k][d], s = hh * 0.42, u = clampv(n / 9, 0, 1); clipBox(X, Y, pw, hh, 8, () => {
      noStroke(); fill(...(k ? [222, 232, 220] : [250, 228, 204])); rect(X, Y, pw, hh); fill(...(k ? [198, 172, 128] : [216, 178, 132])); rect(X, Y + hh * 0.74, pw, hh); fill(...PALS); rect(X + pw * 0.62, Y + 46, 84, 74, 4); fill(...PANEL); rect(X + pw * 0.62 + 40, Y + 46, 4, 74); rect(X + pw * 0.62, Y + 81, 84, 4);
      if (k) { stroke(...INK); strokeWeight(2); line(X + 16, Y + 78, X + pw * 0.5, Y + 66); noStroke(); for (let i = 0; i < 5; i++) { fill(...FIVE[i]); quad(X + 28 + i * 30, Y + 77 - i * 1.6, X + 50 + i * 30, Y + 75 - i * 1.6, X + 53 + i * 30, Y + 104 - i * 1.6 + 2 * Math.sin(t * 2 + i), X + 25 + i * 30, Y + 104 - i * 1.6 + 2 * Math.sin(t * 2 + i)); } fill(196, 150, 100); rect(X + pw * 0.62, fy - 24, 66, 26, 4); fill(...PANEL); ellipse(X + pw * 0.62 + 20, fy - 26, 30, 16); fill(...SORA); ellipse(X + pw * 0.62 + 44, fy - 27, 32, 16); } else { fill(...mixCol(SUMI, PANEL, 0.35)); ellipse(X + pw * 0.45, fy + 4, pw * 0.8, 40); }
    });
    let far = 1 - u, px = X + pw * (0.6 + 0.2 * far), rx = X + pw * 0.3, bob = Math.abs(Math.sin(t * (1 + 4 * u))) * 7 * u; robotSide(rx, fy + 6 - bob, s, 1, 0.2 + 0.8 * u); personSide(px, fy + 10, hh * 0.4, k ? BIN : REN, u > 0.32 ? -1 : 1, null); if (!k) { let nw = plan06.filter((q) => d >= q && d < q + 4).length; if (nw && add06) sayTag('新しいふるまい！', rx, fy - s - 4, REND); else if (u > 0.55 && Math.sin(t * 3) > 0) sayTag('♪ きょうのおはなしは…', rx, fy - s - 4); } else if (Math.sin(t * 1.3 + 1) > 0.2) sayTag('たたみました', rx, fy - s - 4);
    say(PET06[k][0], X + 14, Y + 26, INK, 15); say('きょう ' + fmtN(n, 1) + ' 回', X + pw - 14, Y + 26, k ? BIND : REND, 15, RIGHT);
  }
  drawChips(ADD06.map((a) => a[0]), add06, x + 14, y + 13); let y2 = y + 74 + hh, cw = (w - 90) / 28, rh = Math.max(16, (h - hh - 112) / 4 - 4); say((d + 1) + ' 日目　12 軒の 1 日の平均（こいほど、よく使った）', x + 18, y2, INK, 13); for (let k = 0; k < 2; k++) for (let i = 0; i < DAYS06; i++) { let X = x + 74 + (i % 28) * cw, Y = y2 + 12 + (k * 2 + Math.floor(i / 28)) * (rh + 3) + k * 10; noStroke(); fill(...(i <= d ? mixCol(PANEL, k ? BIN : REN, 0.08 + (0.92 * logs06[k][i]) / 10) : LINEC)); rect(X, Y, cw - 2, rh, 3); if (!k && add06 && plan06.includes(i)) { fill(...KARA); ellipse(X + cw / 2 - 1, Y + rh / 2, 8, 8); } if (i % 28 === 0) say(i ? '2 か月' : k ? '洗たく' : 'おはなし', x + 16, Y + rh * 0.7, DIMC, 12); }
}
function side06(x, y, w, h) {
  sheet(x, y, w, h, wide06 ? '2 か月の実験' : '最初の 2 週間だけの実験'); let g = { x: x + 44, y: y + 60, w: w - 64, h: h * 0.4, x0: 0, x1: DAYS06, y0: 0, y1: add06 === 1 ? 22 : 11 }, d = Math.floor(day06), end = wide06 ? DAYS06 : 14; plotAxes(g, '日', '1 日の回数', [0, 14, 28, 42, 56], add06 === 1 ? [0, 10, 20] : [0, 5, 10]); for (let k = 0; k < 2; k++) { let p = k ? [] : plan06; drawCurve(g, rangeN(DAYS06 + 1).map((q) => habit06(k, q)), mixCol(k ? BIN : REN, PANEL, 0.62), 2); drawCurve(g, rangeN(DAYS06 + 1).map((q) => use06(k, q, p)), k ? BIN : REN, 4); logs06[k].slice(0, d).forEach((v, i) => { noStroke(); fill(...(k ? BIN : REN), 130); ellipse(gX(g, i), gY(g, v), 5, 5); }); }
  if (!wide06) { noStroke(); fill(...PANEL, 205); rect(gX(g, 14), g.y, g.x + g.w - gX(g, 14), g.h); say('まだ見ていない日々', (gX(g, 14) + g.x + g.w) / 2, g.y + g.h / 2, DIMC, 15, CENTER); } legend(x + 20, g.y + g.h + 48, [[REN, 'おしゃべり'], [BIN, '洗たくもの']]); legend(x + 140, g.y + g.h + 48, [[mixCol(BIN, PANEL, 0.55), 'うすい線 = 習慣の分'], [KARA, '新しいふるまいを足した日 ' + (plan06.length ? plan06.map((q) => q + 1).join('・') : 'なし')]]);
  let y1 = g.y + g.h + 106, A = span06(0, plan06, 0, end), B = span06(1, [], 0, end), lateA = span06(0, plan06, 42, 56), lateB = span06(1, [], 42, 56), cr = cross06(); say('この実験の答え：1 日の平均', x + 18, y1, INK, 14); [[A, 'おしゃべり', REN], [B, '洗たくもの', BIN]].forEach((q, i) => { let Y = y1 + 26 + i * 24; say(q[1], x + 18, Y, INK, 13); hbar(x + 100, Y - 11, w - 160, 12, q[0] / 10, q[2]); say(fmtN(q[0], 1), x + w - 18, Y, INK, 14, RIGHT); });
  sayFit('本当の、最後の 2 週間：' + fmtN(lateA, 1) + ' と ' + fmtN(lateB, 1) + (cr > 0 ? '（' + (cr + 1) + ' 日目に追いこす）' : ''), x + 18, y1 + 78, w - 36, (A > B) !== (lateA > lateB) ? BADC : OKC, 14); let y2 = y1 + 108; say('足し方　　　　　2 か月の平均　　いちばん少ない週', x + 18, y2, DIMC, 12); ADD06.forEach((a, i) => { let p = days06(i), Y = y2 + 20 + i * 20; if (Y > y + h - 6) return; say(a[0], x + 18, Y, i === add06 ? REND : INK, 13); hbar(x + 118, Y - 9, 90, 9, span06(0, p, 0, DAYS06) / 7, REN); say(fmtN(span06(0, p, 0, DAYS06), 1), x + 216, Y, INK, 12); hbar(x + 268, Y - 9, 90, 9, worst06(p) / 5, KARA); say(fmtN(worst06(p), 1), x + 366, Y, INK, 12); });
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; add06 = i; begin06(); } return false; }
function keyPressed() {
  if (commonKey('novelty', restart06)) return false;
  if (key >= '1' && key <= '4') { add06 = +key - 1; begin06(); } else if (key === 'w' || key === 'W') wide06 = !wide06; else if (key === RIGHT_ARROW) { fade06 = Math.min(15, fade06 + 1); begin06(); } else if (key === LEFT_ARROW) { fade06 = Math.max(2, fade06 - 1); begin06(); } else if (key === 'n' || key === 'N') { seed06++; begin06(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 最初の 2 週間だけ見たら、どちらを買う？ W で 2 か月に広げると？
// 2. 4 つのふるまいを、はじめに全部見せるのと、10 日おきに見せるのは、どこがちがう？
// 3. → で、めずらしさが長もちすると、追いこす日はどう動く？
// 4. あきられるのは、いつも悪いこと？ 役目を終えたロボットは、どうするとよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; fade06 = 6; let sum = true, cf = true; for (let d = 0; d < 56; d += 3.5) for (let k = 0; k < 2; k++) if (!near(use06(k, d, [5]), novel06(k, d) + habit06(k, d) + (d >= 5 ? BUMP06 * Math.exp(-(d - 5) / fade06) : 0), 1e-12)) sum = false;
  for (let k = 0; k < 2; k++) { let n = 20000, T = 40, s = 0; for (let i = 0; i < n; i++) s += (use06(k, ((i + 0.5) * T) / n, []) * T) / n; let P = PET06[k], want = P[1] * fade06 * (1 - Math.exp(-T / fade06)) + P[2] * (T - P[3] * (1 - Math.exp(-T / P[3]))); if (!near(s, want, 1e-4)) cf = false; } check('使う回数 = めずらしさ + 習慣 + 足した新しさ', sum); check('足し合わせた回数が、積分の式に合う', cf);
  let mono = true; for (let d = 1; d < 56; d++) if (novel06(0, d) >= novel06(0, d - 1) || habit06(1, d) <= habit06(1, d - 1) || habit06(1, d) >= PET06[1][2]) mono = false; check('めずらしさはへり、習慣はふえて、決めた高さをこえない', mono); check('最初の 2 週間だけだと、最後の 2 週間と順番が逆になる', span06(0, [], 0, 14) > span06(1, [], 0, 14) && span06(0, [], 42, 56) < span06(1, [], 42, 56));
  let P = [0, 1, 2, 3].map(days06), av = P.map((p) => span06(0, p, 0, DAYS06)), lo = P.map(worst06); check('どの足し方でも、足さないより多く使われる', av.slice(1).every((v) => v > av[0])); check('はじめに全部は、合計は多いが、いちばん少ない週は、分けて足すより少ない', av[1] >= av[2] && lo[2] > lo[1] + 0.3 && lo[3] > lo[1] + 0.3); check('へったら足すは、4 つを順に使う', P[3].length === 4 && P[3].every((d, i) => !i || d > P[3][i - 1]));
  add06 = 0; seed06 = 1; begin06(); let a = intHash(logs06); begin06(); check('同じ種なら、12 軒の記録も同じ', a === intHash(logs06)); reportSelfTest();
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
