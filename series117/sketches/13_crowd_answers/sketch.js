// ============================================
// 13 みんなの答えを合わせる ─ 9 人の合成の回答者が、60 枚の葉を「かえで」か「いちょう」に分ける。本当の答えは、使わない。
// 多数決は、全員を同じ重さで数える。もう 1 つの方法は、「だれが確かか」と「どちらの葉か」を、交互に見積もり直していく
// （ドウィッドとスキーンの考え方。EM アルゴリズム）。確かな人の答えが重くなる。でも、全員が同じ間違いをすると、どちらの方法でも直せない。
// 1〜4 回答者の集まり　← → 見積もり直しの回数　N 新しい葉　T 本当の答え　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const CASE13 = ['みんな同じくらい', '確かさがばらばら', 'ひとりは逆に答える', '同じ間違いをする'], NP13 = 9, NQ13 = 60;
const TRUE13 = [Array(9).fill(0.72), [0.95, 0.92, 0.9, 0.56, 0.55, 0.54, 0.56, 0.55, 0.53], [0.85, 0.8, 0.1, 0.7, 0.66, 0.62, 0.6, 0.62, 0.64], [0.6, 0.6, 0.6, 0.6, 0.6, 0.85, 0.85, 0.85, 0.85]];   // ★ 植えた確かさ（正しく答える割合）
const TWIN13 = 5, TINY13 = 1e-6;         // 4 の集まりでは、はじめの 5 人がそろって同じ答えを言う。割合は 0 と 1 の手前で止める
let case13 = 1, seed13 = 1, data13 = null, fit13 = null, iter13 = 0, truth13 = true, clock13 = 0, hover13 = -1, cellBox13 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { case13 = 1; seed13 = 1; truth13 = true; clock13 = 0; load13(); iter13 = 0; }
function load13() { data13 = ask13(case13, NQ13, 1300 + seed13); fit13 = learn13(data13.ans, 30); }

// ---- 合成の答え
function ask13(c, n, seed) {             // ans[人][葉] = 0 か 1
  rngPush(seed); let z = rangeN(n).map(() => (rnd() < 0.5 ? 1 : 0)), ans = TRUE13[c].map((p) => z.map((t) => (rnd() < p ? t : 1 - t))); if (c === 3) for (let j = 1; j < TWIN13; j++) ans[j] = ans[0].map((a) => (rnd() < 0.96 ? a : 1 - a)); rngPop(); return { z, ans };
}
function vote13(ans) { return ans[0].map((_, i) => meanOf(ans.map((a) => a[i]))); }                    // 1 と答えた人の割合。多数決 = 0.5 より大きいか（9 人なので同数はない）
// ---- 交互の見積もり：r[i] = 葉 i が 1 である確率、a[j] = 本当が 1 のとき 1 と答える割合、b[j] = 本当が 0 のとき 0 と答える割合、pi1 = 1 の葉の割合
function weigh13(ans, r) { let n = r.length, s = sumOf(r), k = (v) => clampv(v, TINY13, 1 - TINY13); return { pi1: k(s / n), a: ans.map((q) => k(sumOf(q.map((v, i) => v * r[i])) / Math.max(s, 1e-12))), b: ans.map((q) => k(sumOf(q.map((v, i) => (1 - v) * (1 - r[i]))) / Math.max(n - s, 1e-12))) }; }
function guess13(ans, m) { let L = 0, r = ans[0].map((_, i) => { let p = Math.log(m.pi1), q = Math.log(1 - m.pi1); for (let j = 0; j < ans.length; j++) { p += Math.log(ans[j][i] ? m.a[j] : 1 - m.a[j]); q += Math.log(ans[j][i] ? 1 - m.b[j] : m.b[j]); } let h = Math.max(p, q), t = h + Math.log(Math.exp(p - h) + Math.exp(q - h)); L += t; return Math.exp(p - t); }); return { r, L }; }   // L = 答えの出やすさ（対数尤度）
function learn13(ans, n) { let r = vote13(ans), out = [{ r, m: null, L: null }]; for (let k = 0; k < n; k++) { let m = weigh13(ans, r), g = guess13(ans, m); r = g.r; out.push({ r, m, L: g.L }); } return out; }   // 多数決の割合から始める
function right13(r, z) { return meanOf(z.map((t, i) => (r[i] > 0.5 ? 1 : 0) === t ? 1 : 0)); }
function sure13(m, j) { return m.pi1 * m.a[j] + (1 - m.pi1) * m.b[j]; }                               // 見積もった「正しく答える割合」

function draw() {
  if (autoOn) { clock13 += frameSec(); let t = clock13 % 36, c = [1, 0, 2, 3][Math.floor(t / 9)]; if (c !== case13) { case13 = c; load13(); } iter13 = clampv(Math.floor((t % 9) * 1.6 - 2), 0, 10); }
  boardBg(); hudTitle('みんなの答えを合わせる', '1〜4 回答者の集まり　← → 見積もり直しの回数　N 新しい葉　T 本当の答え　マウス 葉を見る　A 自動　R はじめから　S 画像を保存'); drawChips(CASE13, case13, 30, 84); let y = 126, w = width * 0.6, h = height - 172; drawWall13(30, y, w, h); drawSure13(w + 50, y, width - w - 80, h);
  say('回答者も答えも合成。「多い答え」が「正しい答え」とはかぎらない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function leaf13(x, y, r, kind, tone) {   // 1 = かえで（とがった葉）、0 = いちょう（おうぎの葉）
  let c = tone || (kind ? CORAL : HIMA); stroke(...KURI); strokeWeight(Math.max(1, r * 0.13)); line(x, y + r * 0.3, x, y + r * 1.15); noStroke(); fill(...c); if (kind) { beginShape(); for (let i = 0; i < 14; i++) { let a = Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / 14, q = i % 2 ? 0.5 : i === 0 || i === 12 ? 0.6 : 1.05; vertex(x + r * q * Math.cos(a), y + r * q * Math.sin(a)); } endShape(CLOSE); } else { arc(x, y + r * 0.45, r * 2.1, r * 2.3, Math.PI * 1.12, Math.PI * 1.88, PIE); }
}
function drawWall13(x, y, w, h) {        // 葉の壁と、9 人の答え
  let D = data13, it = fit13[iter13], cols = 30, cw = (w - 100) / cols, em = it.r, mv = fit13[0].r, bh = (h - 66) / 2, rh = Math.min(17, (bh - 88) / 9); sheet(x, y, w, h, '60 枚の葉と、9 人の答え（● かえで　○ いちょう）', MORI); hover13 = -1;
  for (let b = 0; b < 2; b++) { let y0 = y + 50 + b * bh; for (let c = 0; c < cols; c++) { let i = b * cols + c, px = x + 76 + (c + 0.5) * cw; if (Math.abs(mouseX - px) < cw / 2 && mouseY > y0 && mouseY < y0 + bh - 10) { hover13 = i; noStroke(); fill(...HIMA, 90); rect(px - cw / 2, y0 - 6, cw, bh - 6, 4); } if (truth13) leaf13(px, y0 + 7, Math.min(9, cw * 0.42), D.z[i]); else { noStroke(); fill(...LINEC); rect(px - cw * 0.35, y0, cw * 0.7, 17, 3); say('?', px, y0 + 14, INK, 13, CENTER); }
      for (let j = 0; j < 9; j++) { let py = y0 + 32 + j * rh, bad = truth13 && D.ans[j][i] !== D.z[i]; if (bad) { noStroke(); fill(250, 214, 204); rect(px - cw / 2 + 1, py - rh / 2 + 1, cw - 2, rh - 2, 2); } if (D.ans[j][i]) { noStroke(); fill(...INK); ellipse(px, py, 9, 9); } else { noFill(); stroke(...INK); strokeWeight(1.5); ellipse(px, py, 8, 8); } }
      [mv, em].forEach((r, k) => { let py = y0 + 32 + 9 * rh + 12 + k * 21, v = r[i] > 0.5 ? 1 : 0, bad = v !== D.z[i]; if (bad && truth13) { noStroke(); fill(...AKA); rect(px - cw / 2 + 1, py - 10, cw - 2, 20, 3); } leaf13(px, py - 1, Math.min(7.5, cw * 0.36), v); }); }
    for (let j = 0; j < 9; j++) say('人 ' + (j + 1), x + 16, y0 + 36 + j * rh, DIMC, 12); say(truth13 ? '本当' : 'かくす', x + 16, y0 + 13, INK, 13, LEFT, true); say('多数決', x + 16, y0 + 32 + 9 * rh + 17, INK, 13, LEFT, true); say('見積もり', x + 16, y0 + 32 + 9 * rh + 38, INK, 13, LEFT, true); }
}
function drawSure13(x, y, w, h) {
  let D = data13, it = fit13[iter13], h1 = h * 0.5, h2 = h - h1 - 16, p = right13(fit13[0].r, D.z), q = right13(it.r, D.z); sheet(x, y, w, h1, '9 人の確かさ：見積もりと、植えた値', CORAL); let bw = w - 118, rh = (h1 - 70) / 9; for (let j = 0; j < 9; j++) { let yy = y + 44 + j * rh, v = it.m ? sure13(it.m, j) : meanOf(D.ans[j].map((a, i) => (a === (fit13[0].r[i] > 0.5 ? 1 : 0) ? 1 : 0))), t = TRUE13[case13][j]; say('人 ' + (j + 1), x + 16, yy + 13, INK, 13); noStroke(); fill(240, 234, 222); rect(x + 58, yy + 2, bw, 13, 2); patBox(v > 0.75 ? 0 : 1, x + 58, yy + 2, bw * v, 13, v < 0.5 ? CORAL : MORI); stroke(...INK); strokeWeight(3); line(x + 58 + bw * t, yy - 1, x + 58 + bw * t, yy + 18); noStroke(); say(fmtN(v * 100, 0) + ' %', x + w - 14, yy + 14, INK, 13, RIGHT); } say('たての線 = 植えた値（方法は、これを知らない）', x + 16, y + h1 - 12, DIMC, 13);
  let y2 = y + h1 + 16; sheet(x, y2, w, h2, '正しく分けられた割合', HIMA); [['多数決', p, KURI, 1], ['見積もり直し ' + iter13 + ' 回', q, MORI, 0]].forEach(([s, v, c, k], i) => { let yy = y2 + 52 + i * 44; say(s, x + 16, yy, INK, 14); patBox(k, x + 16, yy + 7, (w - 90) * v, 16, c); say(fmtN(v * 100, 0) + ' %', x + 24 + (w - 90) * v, yy + 21, INK, 16, LEFT, true); });
  let g = { x: x + 62, y: y2 + 156, w: w - 84, h: Math.max(30, h2 - 262), x0: 1, x1: 12, y0: 0, y1: 1 }, L = fit13.slice(1, 13).map((f) => f.L), lo = Math.min(...L), hi = Math.max(...L), nl = L.map((v) => 0.08 + (0.84 * (v - lo)) / Math.max(1e-9, hi - lo)); plotAxes(g, '見積もり直しの回数', '答えの出やすさ（下がらない）', [1, 4, 8, 12], []); drawCurve(g, nl, SORA, 3, rangeN(12).map((i) => i + 1)); if (iter13 > 0) markShape(0, gX(g, Math.min(12, iter13)), gY(g, nl[Math.min(11, iter13 - 1)]), 6, AKA);
  let i = hover13; sayBox(i >= 0 ? '葉 ' + (i + 1) + '：かえでと答えた人 ' + sumOf(D.ans.map((a) => a[i])) + ' / 9。見積もりでは、かえでの確率 ' + fmtN(it.r[i] * 100, 0) + ' %' : ['全員が同じくらいなら、多数決で足りる。', '確かな 3 人の答えが重くなり、多数決より正しくなりやすい。', '逆に答える人も、「逆に読めばよい」と分かれば役に立つ。', '5 人がそろって同じ間違いをする。方法は、その 5 人を「確か」だと思いこむ。'][case13], x + 16, y2 + h2 - 38, w - 30, INK, 14);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { case13 = c; autoOn = false; load13(); iter13 = 10; } return false; }
function keyPressed() {
  if (commonKey('crowd-answers', restart13)) return false; let k = key.toLowerCase(); if (key >= '1' && key <= '4') { case13 = +key - 1; load13(); iter13 = Math.max(iter13, 1); } else if (key === RIGHT_ARROW) iter13 = Math.min(30, iter13 + 1); else if (key === LEFT_ARROW) iter13 = Math.max(0, iter13 - 1); else if (k === 'n') { seed13++; load13(); } else if (k === 't') truth13 = !truth13; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2 の集まりで N を何度か押そう。多数決のほうが正しいことはある？
// 2. 3 の集まりで、人 3 の確かさは何 % と見積もられる？
// 3. 4 の集まりで、間違いに気づくには、何を足せばよい？（答えの分かっている葉を混ぜる、など）
// 4. ★ TRUE13 の 2 番めを、確かな人 1 人だけにしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let up = true, prob = true; for (let c = 0; c < 4; c++) for (let s = 0; s < 6; s++) { let f = learn13(ask13(c, 60, 77 + s).ans, 25); for (let k = 2; k < f.length; k++) if (f[k].L < f[k - 1].L - 1e-8) up = false; if (f.some((q) => q.r.some((v) => !(v >= 0 && v <= 1)))) prob = false; } check('見積もり直すたびに、答えの出やすさは下がらない', up); check('どの葉の確率も 0〜1', prob);
  let D = ask13(1, 1500, 5), F = learn13(D.ans, 40), m = F[40].m, est = rangeN(9).map((j) => sure13(m, j)); check('植えた 9 人の確かさがもどる（1500 枚。名前の入れかえをのぞいて）', est.every((v, j) => near(v, TRUE13[1][j], 0.05)) || est.every((v, j) => near(1 - v, TRUE13[1][j], 0.05))); check('確かさがばらばらなら、見積もりは多数決より正しい', right13(F[40].r, D.z) > right13(F[0].r, D.z) + 0.03);
  let R = ask13(2, 1500, 6), G = learn13(R.ans, 40); check('逆に答える人を見つける（3 人めだけが 50 % より低い）', rangeN(9).every((j) => sure13(G[40].m, j) < 0.5 === (j === 2)));
  let eq = { pi1: 0.5, a: Array(9).fill(0.7), b: Array(9).fill(0.7) }, E = ask13(0, 300, 7), r = guess13(E.ans, eq).r, v = vote13(E.ans); check('全員の確かさが同じ（0.7）で、2 種類が半々なら、確率で選ぶ答え = 多数決。偶数で同数なら、ちょうど半々', r.every((q, i) => q > 0.5 === v[i] > 0.5) && near(guess13([[1], [1], [0], [0]], { pi1: 0.5, a: Array(4).fill(0.7), b: Array(4).fill(0.7) }).r[0], 0.5, 1e-12));
  let T = ask13(3, 1500, 8), H = learn13(T.ans, 40); check('同じ間違いをする 5 人は、本当より確かだと見積もられる。答えの正しさも上がらない', meanOf(rangeN(5).map((j) => sure13(H[40].m, j))) > 0.6 + 0.2 && right13(H[40].r, T.z) <= right13(H[0].r, T.z) + 0.02 && right13(H[40].r, T.z) < 0.7); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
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
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
