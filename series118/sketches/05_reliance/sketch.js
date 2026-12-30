// ============================================
// 05 任せすぎ・任せなさすぎ ─ 分かれ道の道しるべ（青、しくみ）は、ときどきまちがう。旅人（だいだい、合成の人）は、従うか、自分で選ぶか。
// 「どれくらい従ったか」だけでは、よい任せ方かどうかはわからない。2 つに分けてはかる：正しいときに従った割合と、まちがいのときに従わなかった割合。
// いつも同じ割合で従う人は、2 つの和がかならず 1（右の図のななめの線の上）。線より右上にいるほど、正しいときとまちがいのときを見分けている。
// この教材で決めた模型：旅人は「あやしさ」を、腕前 d のぶんだけ正しく感じる（ばらつきは正規分布）。人の種類は、実在の人の分類ではない。
// 1〜4 旅人の種類　← → 見分ける力 d　↑↓ 信じやすさ　Z X 道しるべの正しさ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const KIND05 = [['なんでも従う', 0, 2.2], ['なかなか従わない', 0, -1.1], ['半分くらい従う', 0, 0], ['見分けて従う', 2, 0.3]];   // ★ [名前, 見分ける力 d, 信じやすさ]
const OWN05 = 0.55;                      // ★ 従わなかったとき、自分の選んだ道が当たる割合
let kind05 = 0, d05 = 0, lean05 = 2.2, right05 = 0.75, clock05 = 0, walk05 = [], cnt05 = [0, 0, 0, 0, 0, 0], due05 = 0, trail05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { right05 = 0.75; clock05 = 0; seedRng(55); choose05(0); }
function choose05(k) { kind05 = k; d05 = KIND05[k][1]; lean05 = KIND05[k][2]; fresh05(); }
function fresh05() { walk05 = []; cnt05 = [0, 0, 0, 0, 0, 0]; due05 = 0; for (let i = 0; i < 150; i++) count05(trip05(d05, lean05, right05)); for (let i = 0; i < 26; i++) { let t = trip05(d05, lean05, right05); t.u = i / 26; walk05.push(t); } }

// ---- 模型：しるしが正しいとき「信じてよさ」は N(+d/2 + 信じやすさ, 1)、まちがいのとき N(−d/2 + 信じやすさ, 1)。0 より大きければ従う
function follow05(d, lean, ok) { return normCdf((ok ? d / 2 : -d / 2) + lean); }
function trip05(d, lean, right) { let ok = rnd() < right, f = randn() + (ok ? d / 2 : -d / 2) + lean > 0, own = rnd() < OWN05; return { ok, f, good: f ? ok : own, u: 0, j: rnd(), v: rndRange(0.85, 1.15), done: false }; }
function count05(t) { cnt05[t.ok ? (t.f ? 0 : 1) : t.f ? 2 : 3]++; cnt05[4] += t.good; cnt05[5]++; }
function score05(c) { return { follow: (c[0] + c[2]) / Math.max(1, c[5]), whenRight: c[0] / Math.max(1, c[0] + c[1]), whenWrong: c[3] / Math.max(1, c[2] + c[3]), good: c[4] / Math.max(1, c[5]) }; }
function theory05(d, lean, right) { let a = follow05(d, lean, true), b = 1 - follow05(d, lean, false); return { follow: right * a + (1 - right) * (1 - b), whenRight: a, whenWrong: b, good: right * (a + (1 - a) * OWN05) + (1 - right) * b * OWN05 }; }

function draw() {
  let dt = frameSec(); if (autoOn) { clock05 += dt; let k = Math.floor(clock05 / 9) % 4; if (k !== kind05) choose05(k); } due05 += dt; if (due05 > 0.24) { due05 = 0; walk05.push(trip05(d05, lean05, right05)); } for (let w of walk05) { w.u += dt * 0.15 * w.v; if (!w.done && w.u > 0.94) { w.done = true; count05(w); } } walk05 = walk05.filter((w) => w.u < 1);
  printBg(); hudTitle('任せすぎ・任せなさすぎ', '1〜4 旅人の種類　← → 見分ける力 d　↑↓ 信じやすさ　Z X 道しるべの正しさ　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; drawChips(KIND05.map((k) => k[0]), kind05, 30, 80); let hh = (h - 48) / 2; road05(30, 118, lw, hh, true); road05(30, 118 + hh + 14, lw, hh, false); side05(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function way05(x, y, w, h, u, turn, j) { let X = x + 26 + u * (w - 130), m = y + h * 0.55, s = smooth01((u - 0.42) / 0.36); return [X, m + (turn ? -1 : 1) * s * h * 0.25 + (j - 0.5) * 26]; }   // 道の上の場所（turn = 上の道）
function road05(x, y, w, h, ok) {        // しるしが正しい日（上）と、まちがいの日（下）。青い矢印はいつも上の道をさす
  sheet(x, y, w, h); clipBox(x, y, w, h, 8, () => { noStroke(); fill(...(ok ? [232, 238, 246] : [246, 236, 224])); rect(x, y, w, h); dotFill(x, y, w, h, ok ? PALB : PALO, 1.8, 13); for (let turn of [true, false]) { let p = rangeN(41).map((i) => way05(x, y, w, h, i / 40, turn, 0.5)); p.unshift([x - 20, p[0][1]]); stroke(...[226, 214, 190]); strokeWeight(46); polyline(p); stroke(...KAMI); strokeWeight(40); polyline(p); } });
  let fx = x + 26 + 0.4 * (w - 130), my = y + h * 0.55, up = way05(x, y, w, h, 1, true, 0.5), dn = way05(x, y, w, h, 1, false, 0.5); let hut = (X, Y) => { noStroke(); fill(...INKM); rect(X - 18, Y - 12, 36, 26); fill(...INKO); triangle(X - 25, Y - 12, X + 25, Y - 12, X, Y - 34); fill(...KAMI); rect(X - 5, Y, 10, 14); say('山小屋', X, Y + 30, INK, 13, CENTER); }, fog = (X, Y) => { noStroke(); fill(170, 176, 188, 200); for (let k = -1; k <= 1; k++) ellipse(X + k * 16, Y - 4 + Math.abs(k) * 5, 32, 22); say('行き止まり', X, Y + 28, DIMC, 13, CENTER); };
  (ok ? hut : fog)(up[0] + 44, up[1]); (ok ? fog : hut)(dn[0] + 44, dn[1]); stroke(...INKM); strokeWeight(5); line(fx, my - 26, fx, my - 92); noStroke(); fill(...INKB); beginShape(); vertex(fx - 34, my - 104); vertex(fx + 30, my - 104); vertex(fx + 48, my - 90); vertex(fx + 30, my - 76); vertex(fx - 34, my - 76); endShape(CLOSE); say('こちら ↗', fx + 4, my - 85, KAMI, 14, CENTER);
  for (let q of walk05) if (q.ok === ok) { let [X, Y] = way05(x, y, w, h, q.u, q.f, q.j); personMark(X, Y + 10, 25, q.u < 0.42 ? INKO : q.good ? INKO : [170, 120, 90]); }
  let c = cnt05, a = ok ? c[0] : c[2], b = ok ? c[1] : c[3]; say(ok ? 'しるしが正しいとき' : 'しるしがまちがいのとき', x + 16, y + 25, INK, 15); say((ok ? '従った割合 ' : '従わなかった割合 ') + fmtN((100 * (ok ? a : b)) / Math.max(1, a + b), 0) + ' %', x + w - 16, y + 25, ok ? INKB : TXO, 16, RIGHT);
}
function side05(x, y, w, h) {
  sheet(x, y, w, h, '2 つに分けてはかる'); let s = Math.min(w - 80, h * 0.44), g = { x: x + 54, y: y + 62, w: s, h: s, x0: 0, x1: 1, y0: 0, y1: 1 }, t = theory05(d05, lean05, right05), m = score05(cnt05); plotAxes(g, '正しいとき、従う', 'まちがいのとき、従わない', [0, 0.5, 1], [0, 0.5, 1]);
  let n = 26, best = right05 + (1 - right05) * OWN05; noStroke(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let a = (i + 0.5) / n, b = (j + 0.5) / n, v = right05 * (a + (1 - a) * OWN05) + (1 - right05) * b * OWN05, u = clampv((v - 0.3) / (best - 0.3), 0, 1); fill(...mixCol([252, 246, 234], [168, 192, 230], u * u)); rect(g.x + (i * s) / n, g.y + s - ((j + 1) * s) / n, s / n + 0.6, s / n + 0.6); } stroke(...INKM); strokeWeight(2); drawingContext.setLineDash([6, 5]); line(g.x, g.y, g.x + s, g.y + s); drawingContext.setLineDash([]);
  push(); translate(g.x + s * 0.3, g.y + s * 0.3 - 6); rotate(Math.PI / 4); say('見分けていない線', 0, 0, INKM, 13, CENTER); pop(); if (d05 > 0) { stroke(...INKO); strokeWeight(1.6); polyline(rangeN(61).map((i) => { let q = theory05(d05, -3.5 + (i * 7) / 60, right05); return [gX(g, q.whenRight), gY(g, q.whenWrong)]; })); }
  KIND05.forEach((k, i) => { let q = theory05(k[1], k[2], right05); noStroke(); fill(...(i === kind05 ? PALO : KAMI)); stroke(...INKM); strokeWeight(1); ellipse(gX(g, q.whenRight), gY(g, q.whenWrong), 20, 20); say(i + 1 + '', gX(g, q.whenRight), gY(g, q.whenWrong) + 5, INK, 13, CENTER); }); noStroke(); fill(...INKB); ellipse(gX(g, m.whenRight), gY(g, m.whenWrong), 10, 10); stroke(...INKB); strokeWeight(2); noFill(); ellipse(gX(g, t.whenRight), gY(g, t.whenWrong), 26, 26);
  let Y = g.y + s + 62; say('青い丸 = いまの旅人（輪 = 式、点 = 数えた）', x + 18, Y, INKB, 13); [['従った割合（全体）', m.follow, t.follow], ['正しいとき、従った', m.whenRight, t.whenRight], ['まちがいのとき、従わなかった', m.whenWrong, t.whenWrong], ['山小屋に着いた', m.good, t.good]].forEach(([a, b, c], i) => { let yy = Y + 30 + i * 27; say(a, x + 18, yy, i === 3 ? INK : DIMC, 14); say(fmtN(b * 100, 0) + ' %（式 ' + fmtN(c * 100, 0) + '）', x + w - 18, yy, i === 3 ? TXO : INK, 15, RIGHT); });
  let yy = Y + 146; say('見分ける力 d = ' + fmtN(d05, 1) + '　信じやすさ = ' + fmtN(lean05, 1) + '　しるしの正しさ = ' + fmtN(right05 * 100, 0) + ' %', x + 18, yy, INK, 13); sayBox('比べる物さし：しるしだけなら ' + fmtN(right05 * 100, 0) + ' %、自分だけなら ' + fmtN(OWN05 * 100, 0) + ' %。右上の青いところほど、よく着く。', x + 18, yy + 22, w - 36, DIMC, 13);
}
function mousePressed() { let k = chipHit(); if (k >= 0) { autoOn = false; choose05(k); } return false; }
function keyPressed() {
  if (commonKey('reliance', restart05)) return false;
  if (key >= '1' && key <= '4') { autoOn = false; choose05(+key - 1); return false; }
  if (key === RIGHT_ARROW) d05 = Math.min(4, d05 + 0.2); else if (key === LEFT_ARROW) d05 = Math.max(0, d05 - 0.2); else if (key === UP_ARROW) lean05 = Math.min(3, lean05 + 0.2); else if (key === DOWN_ARROW) lean05 = Math.max(-3, lean05 - 0.2); else if (key === 'x' || key === 'X') right05 = Math.min(0.95, right05 + 0.05); else if (key === 'z' || key === 'Z') right05 = Math.max(0.3, right05 - 0.05); else return false;
  autoOn = false; fresh05(); return false;
}

// やってみよう
// 1. 3 と 4 は、従った割合がどれくらいちがう？ 着いた割合は？
// 2. 1 のまま Z でしるしの正しさを 50 % まで下げると、「なんでも従う」はどうなる？
// 3. ← → で見分ける力だけを変えて、丸がだいだいの線の上をどう動くかを見よう
// 4. 見分ける力を上げるには、画面に何を出すとよい？（04 の自信、07 の説明）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(8); let line1 = true, form = true, back = true, n = 20000;
  for (let lean of [-2, -0.7, 0, 0.9, 2.2]) { let t = theory05(0, lean, 0.7); if (!near(t.whenRight + t.whenWrong, 1, 1e-6)) line1 = false; } check('見分ける力が 0 なら、2 つの割合の和はいつも 1', line1);
  let far = 0; for (let [d, lean, r] of [[0, 0.4, 0.6], [1.5, -0.3, 0.75], [2, 0.3, 0.5], [3, 0, 0.8]]) { let c = [0, 0, 0, 0, 0, 0], keep = cnt05; cnt05 = c; for (let i = 0; i < n; i++) count05(trip05(d, lean, r)); cnt05 = keep; let m = score05(c), t = theory05(d, lean, r); for (let k in t) if (Math.abs(m[k] - t[k]) > 0.02) form = false; let zr = normInv(m.whenRight), zw = normInv(m.whenWrong); if (!near(zr + zw, d, 0.12) || !near((zr - zw) / 2, lean, 0.08)) back = false; if (c[0] + c[1] + c[2] + c[3] !== n) far++; }
  check('2 万人で数えた 4 つの割合が、式と合う', form && far === 0); check('数えた 2 つの割合だけから、植えた見分ける力と信じやすさがもどる', back); let ds = [0, 1, 2, 3].map((d) => theory05(d, 0, 0.7)); check('見分ける力が上がると、2 つとも上がり、着く割合も上がる', ds.every((t, i) => !i || (t.whenRight > ds[i - 1].whenRight && t.whenWrong > ds[i - 1].whenWrong && t.good > ds[i - 1].good)));
  let a = theory05(0, 0.674, 0.5), l = 0; for (let i = 0, lo = -2, hi = 2; i < 40; i++) { l = (lo + hi) / 2; if (theory05(2, l, 0.5).follow < a.follow) lo = l; else hi = l; } let b = theory05(2, l, 0.5); check('従った割合が同じでも、着く割合はちがう', near(a.follow, b.follow, 1e-6) && b.good > a.good + 0.05); let y = theory05(0, 9, 0.75), z = theory05(0, -9, 0.75); check('いつも従う → しるしと同じ割合。いつも従わない → 自分だけの割合', near(y.good, 0.75, 1e-6) && near(z.good, OWN05, 1e-6) && near(y.whenWrong, 0, 1e-6));
  check('しるしが自分より当たらないなら、いつも従うのは損', theory05(0, 9, 0.4).good < theory05(0, -9, 0.4).good); let k = [30, 10, 5, 15, 40, 60], s = score05(k); check('割合の定義：30 ÷ 40 と 15 ÷ 20', near(s.whenRight, 0.75) && near(s.whenWrong, 0.75) && near(s.follow, 35 / 60)); rngPop(); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...INKB); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : INKB)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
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
  stroke(...LINEC); strokeWeight(1); fill(249, 245, 234); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・しくみ・ふきだし・網点
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function inkOver(f) { let c = drawingContext; c.save(); c.globalCompositeOperation = 'multiply'; f(); c.restore(); }   // 重なりがこくなる刷り方（かけ算）
function personMark(x, y, s, col) {      // 人（合成の利用者）。(x, y) = 足もと、s = 高さ
  noStroke(); fill(...(col || INKO)); ellipse(x, y - s * 0.79, s * 0.36, s * 0.36); beginShape(); for (let i = 0; i <= 12; i++) { let a = Math.PI + (Math.PI * i) / 12; vertex(x + s * 0.31 * Math.cos(a), y - s * 0.22 + s * 0.34 * Math.sin(a)); } vertex(x + s * 0.31, y); vertex(x - s * 0.31, y); endShape(CLOSE);
}
function machineMark(x, y, s, col) {     // しくみ（機械）。(x, y) = 下のまん中、s = 高さ
  col = col || INKB; stroke(...col); strokeWeight(Math.max(1.5, s * 0.05)); line(x, y - s * 0.7, x, y - s * 0.9); noStroke(); fill(...INKO); ellipse(x, y - s * 0.93, s * 0.13, s * 0.13); fill(...col); rect(x - s * 0.38, y - s * 0.72, s * 0.76, s * 0.72, s * 0.14); fill(...KAMI); rect(x - s * 0.26, y - s * 0.58, s * 0.52, s * 0.28, s * 0.06); fill(...col); rect(x - s * 0.16, y - s * 0.5, s * 0.08, s * 0.12); rect(x + s * 0.08, y - s * 0.5, s * 0.08, s * 0.12);
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + 2, y + h * 0.4, x + 2, y + h * 0.75, x - 11, y + h * 0.62); if (side > 0) triangle(x + w - 2, y + h * 0.4, x + w - 2, y + h * 0.75, x + w + 11, y + h * 0.62); }   // ふきだし（side = しっぽの向き −1 左、1 右）
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function dotFill(x, y, w, h, col, r, gap) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(col); c.beginPath(); for (let j = 0, Y = y; Y < y + h + gap; j++, Y += gap * 0.8) for (let X = x + (j % 2 ? gap / 2 : 0); X < x + w + gap; X += gap) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 2 * Math.PI); } c.fill(); c.restore(); }   // 網点でぬる
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
