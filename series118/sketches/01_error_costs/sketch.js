// ============================================
// 01 2 つのまちがい ─ 60 この鉢を見まわって、かわいていそうなら人に知らせるしくみ。どこから知らせる？
// 知らせるしきい値を下げると「おせっかい」（元気なのに知らせる）が増え、上げると「見のがし」（かわいているのに黙る）が増える。両方を 0 にはできない。
// 損の合計がいちばん小さいしきい値は、確からしさ p が正しければ θ* = おせっかいの損 ÷（おせっかいの損 + 見のがしの損）。かわいた鉢の割合にも、しくみの腕前にもよらない。M で p を「自信過剰」にすると、この式は外れる（04 へ）。
// 1〜4 つまみを選ぶ　← → 動かす（ドラッグでも）　B しきい値を式の答えに　M 自信過剰　N 新しい鉢　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const START01 = { cut: 0.8, miss: 3, nag: 1, dry: 0.35 };   // ★ しきい値 θ、見のがし 1 回の損、おせっかい 1 回の損、かわいた鉢の割合
const SKILL01 = 1.6, OVER01 = 2.2;                          // ★ しくみの腕前（2 つの山のはなれ具合）と、自信過剰の強さ
const KNOB01 = [['cut', '知らせるしきい値 θ', 0.02, 0.98], ['miss', '見のがしの損', 0.5, 8], ['nag', 'おせっかいの損', 0.5, 8], ['dry', 'かわいた鉢の割合', 0.05, 0.8]];
let set01 = { ...START01 }, sel01 = 0, over01 = false, seed01 = 1, clock01 = 0, pots01 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { set01 = { ...START01 }; sel01 = 0; over01 = false; seed01 = 1; clock01 = 0; grow01(); }

// ---- しくみの目：計器の値 x は、元気な鉢で N(0, 1)、かわいた鉢で N(腕前, 1)。p はベイズの式で出す
function logit01(p) { return Math.log(p / (1 - p)); }
function prob01(x, dry) { return 1 / (1 + Math.exp(-(SKILL01 * x - (SKILL01 * SKILL01) / 2 + logit01(dry)))); }
function told01(p, over) { return over ? 1 / (1 + Math.exp(-OVER01 * logit01(clampv(p, 1e-9, 1 - 1e-9)))) : p; }   // しくみが口にする自信
function best01(s) { return s.nag / (s.nag + s.miss); }                       // 式の答え θ*
function rates01(cut, s, over) {         // しきい値 cut のときの、見のがしとおせっかいの割合（全部の鉢の中で）。くじを使わない正確な計算
  let l = logit01(clampv(cut, 1e-9, 1 - 1e-9)) / (over ? OVER01 : 1), x = (l - logit01(s.dry)) / SKILL01 + SKILL01 / 2; return { miss: s.dry * normCdf(x - SKILL01), nag: (1 - s.dry) * (1 - normCdf(x)) };
}
function loss01(cut, s, over) { let r = rates01(cut, s, over); return r.miss * s.miss + r.nag * s.nag; }
function draw01(n, dry) { return rangeN(n).map(() => { let d = rnd() < dry, x = randn() + (d ? SKILL01 : 0); return { dry: d, x, p: prob01(x, dry) }; }); }
function grow01() { seedRng(100 + seed01); pots01 = draw01(60, set01.dry).sort((a, b) => a.p - b.p); pots01.forEach((q) => (q.r = rnd())); pots01.dry = set01.dry; }

function draw() {
  if (autoOn) { clock01 += frameSec(); let t = clock01 % 32; over01 = t > 24; if (t < 8) set01 = { ...START01, cut: 0.82 - 0.57 * smooth01((t - 1.5) / 5) }; else if (t < 16) set01 = { ...START01, cut: 0.25, nag: 1 + 5 * smooth01((t - 8) / 2) }; else if (t < 24) set01 = { ...START01, nag: 6, cut: 0.25 + (6 / 9 - 0.25) * smooth01((t - 16.5) / 4) }; else set01 = { ...START01, cut: 0.25 }; if (pots01.dry !== set01.dry) grow01(); }
  printBg(); hudTitle('2 つのまちがい', '1〜4 つまみを選ぶ　← → 動かす（ドラッグでも）　B しきい値を式の答えに　M 自信過剰　N 新しい鉢　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.58, h = height - 124; shelf01(30, 84, lw, h); side01(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function pot01(x, y, s, q, rung) {       // 鉢ひとつ。青い葉 = 元気、茶色にたれた葉 = かわいている
  noStroke(); for (let k = -2; k <= 2; k++) { let a = q.dry ? k * 0.75 : k * 0.42, L = s * (q.dry ? 0.34 : 0.5) * (0.9 + 0.2 * Math.sin(q.r * 9 + k)); push(); translate(x, y - s * 0.4); rotate(a); fill(...(q.dry ? INKM : INKB), q.dry ? 200 : 170 + 40 * (k & 1)); ellipse(0, -L * 0.55, s * 0.14, L); pop(); }
  fill(...(rung ? INKO : [236, 200, 168])); beginShape(); vertex(x - s * 0.24, y - s * 0.42); vertex(x + s * 0.24, y - s * 0.42); vertex(x + s * 0.17, y); vertex(x - s * 0.17, y); endShape(CLOSE); rect(x - s * 0.28, y - s * 0.46, s * 0.56, s * 0.1, 2);
}
function shelf01(x, y, w, h) {
  sheet(x, y, w, h, '見まわりのしくみ：かわいていそうな順（右下ほど確か）'); let nx = 12, ny = 5, cw = (w - 36) / nx, ch = (h - 118) / ny, cnt = [0, 0, 0, 0];
  for (let j = 0; j < ny; j++) { noStroke(); fill(...PALM); rect(x + 12, y + 44 + (j + 1) * ch - 7, w - 24, 6, 2); }
  pots01.forEach((q, i) => {
    let X = x + 18 + (i % nx) * cw, Y = y + 44 + Math.floor(i / nx) * ch, rung = told01(q.p, over01) >= set01.cut; cnt[(q.dry ? 2 : 0) + (rung ? 1 : 0)]++; if (rung) { noStroke(); fill(...PALO, 150); rect(X, Y, cw, ch - 7); }
    pot01(X + cw / 2, Y + ch - 8, Math.min(cw * 1.05, ch * 0.72), q, rung); let bad = q.dry !== rung; if (bad) { noFill(); stroke(...BADC); strokeWeight(2); rect(X + 2, Y + 2, cw - 4, ch - 11, 6); say(q.dry ? '見のがし' : 'お節介', X + cw / 2, Y + 16, BADC, 12, CENTER); } else if (rung) say('知らせた', X + cw / 2, Y + 16, TXO, 12, CENTER);
  });
  let yy = y + h - 44; say('かわいていて、知らせた ' + cnt[3], x + 18, yy, TXO, 14); say('見のがし ' + cnt[2], x + 218, yy, BADC, 14); say('おせっかい ' + cnt[1], x + 328, yy, BADC, 14); say('元気で、黙っていた ' + cnt[0], x + 456, yy, INKB, 14); say('この 60 この損　' + cnt[2] + ' × ' + fmtN(set01.miss, 1) + ' + ' + cnt[1] + ' × ' + fmtN(set01.nag, 1) + ' = ' + fmtN(cnt[2] * set01.miss + cnt[1] * set01.nag, 1), x + 18, yy + 26, INK, 15);
}
function side01(x, y, w, h) {
  let s = set01, xs = rangeN(99).map((i) => (i + 1) / 100), L = xs.map((c) => loss01(c, s, over01)), top = Math.max(Math.min(2.2, Math.max(...L)), 0.3) * 1.08, g = { x: x + 48, y: y + 56, w: w - 68, h: h * 0.31, x0: 0, x1: 1, y0: 0, y1: top }, st = best01(s), b = xs[argMax(L.map((v) => -v))];
  sheet(x, y, w, h, '鉢 1 つあたりの損（たくさんの鉢での期待値）'); plotAxes(g, 'しきい値 θ', '', [0, 0.25, 0.5, 0.75, 1], [0, +(top / 2).toPrecision(1)]); clipBox(g.x, g.y, g.w, g.h, 6, () => { drawCurve(g, xs.map((c) => rates01(c, s, over01).miss * s.miss), INKM, 1.5, xs); drawCurve(g, xs.map((c) => rates01(c, s, over01).nag * s.nag), INKO, 1.5, xs); drawCurve(g, L, INKB, 3.5, xs); });
  stroke(...INK); strokeWeight(1.2); drawingContext.setLineDash([5, 5]); line(gX(g, st), g.y, gX(g, st), g.y + g.h); drawingContext.setLineDash([]); say('θ* = ' + fmtN(st), clampv(gX(g, st), g.x + 30, g.x + g.w - 34), g.y - 6, INK, 13, CENTER); noStroke(); fill(...INKB); ellipse(gX(g, s.cut), gY(g, loss01(s.cut, s, over01)), 13, 13); fill(...KAMI); ellipse(gX(g, s.cut), gY(g, loss01(s.cut, s, over01)), 5, 5);
  legend(x + 20, g.y + g.h + 28, [[INKB, '合計']]); legend(x + 90, g.y + g.h + 28, [[INKM, '見のがし']]); legend(x + 186, g.y + g.h + 28, [[INKO, 'おせっかい']]);
  let Y = g.y + g.h + 90; KNOB01.forEach(([id, nm, lo, hi], i) => { let yy = Y + i * 44; if (i === sel01) { noStroke(); fill(...PALO); rect(x + 10, yy - 30, w - 20, 40, 8); } drawKnob(id, x + 24, yy, w - 48, s[id], lo, hi, (i + 1) + ' ' + nm, fmtN(s[id], id === 'cut' || id === 'dry' ? 2 : 1)); });
  let y2 = Y + 176; noStroke(); fill(...(over01 ? PALO : [236, 231, 218])); rect(x + 14, y2 - 18, w - 28, h - (y2 - y) + 6, 8); say(over01 ? 'M 自信過剰：入' : 'M 自信過剰：切', x + 26, y2 + 4, over01 ? TXO : DIMC, 14); say('谷の場所 ' + fmtN(b), x + w - 28, y2 + 4, INK, 14, RIGHT); sayBox(over01 ? '口にする p がおおげさなので、谷が θ* からずれた。損の比だけでは決められない。' : '谷は、損の比で決まる θ* にある。4 を動かしても、θ* は動かない（損の大きさは動く）。', x + 26, y2 + 28, w - 52, DIMC, 13);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; sel01 = KNOB01.findIndex((q) => q[0] === k); move01(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) move01(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function move01(id, v) { let q = KNOB01.find((r) => r[0] === id); set01 = { ...set01, [id]: clampv(v, q[2], q[3]) }; if (id === 'dry') grow01(); }
function keyPressed() {
  if (commonKey('error-costs', restart01)) return false; let [id, , lo, hi] = KNOB01[sel01], d = (hi - lo) / 40;
  if (key >= '1' && key <= '4') sel01 = +key - 1; else if (key === RIGHT_ARROW) move01(id, set01[id] + d); else if (key === LEFT_ARROW) move01(id, set01[id] - d); else if (key === 'b' || key === 'B') move01('cut', best01(set01)); else if (key === 'm' || key === 'M') over01 = !over01; else if (key === 'n' || key === 'N') { seed01++; grow01(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. θ を 0.02 と 0.98 にして、どちらのまちがいが 0 に近づくかを見よう
// 2. 見のがしの損を 8、おせっかいの損を 1 に。B を押すと、しきい値はいくつ？ 火事の知らせと、広告の知らせでは、どちらに近い？
// 3. 4 でかわいた鉢の割合を変えると、θ* は動く？ 知らせの数は？
// 4. M で自信過剰にして、損の合計の谷がどちらへずれるかを予想しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(31); let form = true, over = true, wide = 0, mono = true;
  for (let i = 0; i < 60; i++) { let s = { miss: rndRange(0.5, 8), nag: rndRange(0.5, 8), dry: rndRange(0.05, 0.8) }, b = 0, m = Infinity; for (let k = 1; k < 1000; k++) { let v = loss01(k / 1000, s, false); if (v < m) { m = v; b = k / 1000; } } if (Math.abs(b - best01(s)) > 0.004) form = false; if (loss01(best01(s), s, true) < loss01(best01(s), s, false) - 1e-9) over = false; if (Math.abs(logit01(best01(s))) > 0.7 && loss01(best01(s), s, true) > loss01(best01(s), s, false) + 1e-4) wide++; for (let k = 1; k < 50; k++) { let a = rates01(k / 51, s, false), c = rates01((k + 1) / 51, s, false); if (c.miss < a.miss || c.nag > a.nag) mono = false; } }
  check('式のしきい値 θ* が、細かく調べた損の谷と合う（60 通りの損）', form); check('しきい値を上げると、見のがしは増え、おせっかいは減る', mono); check('自信過剰だと、θ* を使っても損は小さくならない（多くは大きい）', over && wide > 20);
  let n = 40000, a = draw01(n, 0.35), k = { miss: 0, nag: 0 }; for (let q of a) { let r = q.p >= 0.25; if (q.dry && !r) k.miss++; if (!q.dry && r) k.nag++; } let r = rates01(0.25, START01, false); check('4 万この鉢で数えたまちがいの割合が、式と合う', near(k.miss / n, r.miss, 0.008) && near(k.nag / n, r.nag, 0.008));
  let bin = rangeN(5).map((j) => a.filter((q) => q.p >= j / 5 && q.p < (j + 1) / 5)); check('p は正しい：「p くらい」と言った鉢のうち、かわいている割合も p', bin.every((b) => b.length > 500 && near(meanOf(b.map((q) => +q.dry)), meanOf(b.map((q) => q.p)), 0.035)));
  let S = { ...START01 }; check('損が同じなら、しきい値は 0.5', near(best01({ miss: 2, nag: 2 }), 0.5)); let f = (dry) => { let b = 0, m = Infinity; for (let k = 1; k < 500; k++) { let v = loss01(k / 500, { ...S, dry }, false); if (v < m) { m = v; b = k / 500; } } return b; }; check('かわいた鉢の割合を変えても、谷の場所は動かない', near(f(0.1), f(0.7), 0.009));
  check('見のがしの損を大きくすると、早めに知らせるようになる', best01({ miss: 6, nag: 1 }) < best01({ miss: 3, nag: 1 })); rngPop(); reportSelfTest();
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
