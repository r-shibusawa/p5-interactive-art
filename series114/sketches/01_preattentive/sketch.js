// ============================================
// 01 目に飛びこむしるし ─ たくさんのしおりの中に、1 枚だけちがうものがある。色・向き・大きさ・動きのどれか 1 つが仲間はずれなら、数が増えてもすぐ見つかる。
// 「色はこれ、向きはこれ」の組み合わせでしか見分けられないと、とたんに目立たなくなる。
// 目立ち度 = （ちがう 1 枚の、ほかとのちがいの大きさ）−（ほかの中でいちばん大きいちがい）。合成の利用者がさがす時間は、この教材で決めた模型。
// 1〜6 しるしの種類　← → 枚数　N ならべ直す　H 答え　クリックで自分もさがす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const KIND01 = ['色', '向き', '大きさ', '動き', '色 × 向き', '色も向きも'];
const BASE01 = 0.45, EACH01 = 0.05;      // ★ さがす時間の模型：はじめの 0.45 秒と、1 枚たしかめるごとの 0.05 秒
const COUNT01 = [8, 14, 20, 28, 36, 48, 60];
let kind01 = 0, cnt01 = 3, seed01 = 1, item01 = [], clock01 = 0, show01 = false, age01 = 0, res01 = [], mine01 = null, spot01 = [], area01 = [0, 0, 1, 1], walk01 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { seed01 = 1; kind01 = 0; cnt01 = 3; clock01 = 0; res01 = KIND01.map(() => COUNT01.map(() => ({ n: 0, s: 0 }))); deal01(); }
// ---- しおりを並べる。1 枚 = [色, 向き, 大きさ, 動き]（それぞれ 0 か 1）。番号 0 がちがう 1 枚
function make01(kind, n) {
  return rangeN(n).map((i) => {
    if (i === 0) return kind === 4 ? [1, 1, 0, 0] : kind === 5 ? [1, 1, 0, 0] : rangeN(4).map((c) => (c === kind ? 1 : 0));
    return kind === 4 ? (i % 2 ? [1, 0, 0, 0] : [0, 1, 0, 0]) : [0, 0, 0, 0];   // 組み合わせ：色だけ同じ仲間と、向きだけ同じ仲間が半分ずつ
  });
}
function contrast01(items) {             // それぞれの、ほかとのちがい（4 つの特徴のうち、いちばん大きいもの）
  let n = items.length, tot = rangeN(4).map((c) => sumOf(items.map((f) => f[c]))); return items.map((f) => Math.max(...rangeN(4).map((c) => (f[c] ? n - tot[c] : tot[c]) / (n - 1))));
}
function popout01(items) { let s = contrast01(items); return s[0] - Math.max(...s.slice(1)); }   // 目立ち度（−1〜1）
function meanTime01(kind, n) { return BASE01 + EACH01 * (1 - popout01(make01(kind, n))) * (n + 1) / 2; }   // 平均のさがす時間
function oneTime01(kind, n, pop) { return BASE01 + EACH01 * (1 - pop) * (1 + rndInt(n)) + 0.05 * randn(); }   // 1 回ぶん：でたらめな順に見ていき、当たった所でおわり
function deal01() {                      // 置き場所を決める（ます目をまぜて、少しずらす）
  seedRng(50 + seed01 * 7 + kind01); let n = COUNT01[cnt01], cols = 10, rows = 7, cell = rangeN(cols * rows); for (let i = cell.length - 1; i > 0; i--) { let j = rndInt(i + 1); [cell[i], cell[j]] = [cell[j], cell[i]]; }
  item01 = make01(kind01, n); spot01 = item01.map((_, i) => [((cell[i] % cols) + 0.5 + rndRange(-0.17, 0.17)) / cols, (Math.floor(cell[i] / cols) + 0.5 + rndRange(-0.15, 0.15)) / rows]);
  let ord = rangeN(n); for (let i = n - 1; i > 0; i--) { let j = rndInt(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; } let pop = popout01(item01), at = ord.indexOf(0), len = Math.max(1, Math.round((1 - pop) * (at + 1)));
  walk01 = ord.slice(Math.max(0, at + 1 - len), at + 1); age01 = 0; show01 = false; mine01 = null;
}

function draw() {
  let dt = frameSec(); age01 += dt; let doneAt = 0.9 + walk01.length * 0.13; if (autoOn && age01 > doneAt + 1.6) { clock01++; kind01 = clock01 % 6; cnt01 = [3, 5, 6][Math.floor(clock01 / 6) % 3]; seed01++; deal01(); }
  for (let k = 0; k < 6; k++) COUNT01.forEach((n, j) => { let q = res01[k][j]; if (q.n < 300) { q.s += oneTime01(k, n, popout01(make01(k, n))); q.n++; } });
  yoruBg(); hudTitle('目に飛びこむしるし', '1〜6 しるしの種類　← → 枚数　N ならべ直す　H 答え　クリックで自分もさがす　A 自動　R はじめから　S 画像を保存'); drawChips(KIND01, kind01, 30, 84);
  let x = 30, y = 120, w = width * 0.6, h = height - 166; area01 = [x, y, w, h]; sheet(x, y, w, h); let u = Math.min(w / 10, h / 7);
  item01.forEach((f, i) => { let p = place01(i); push(); translate(p[0], p[1]); rotate((f[1] ? 0.72 : 0) + (f[3] ? 0.42 * Math.sin(age01 * 5.5) : 0)); scale(f[2] ? 1.65 : 1); noStroke(); fill(0, 0, 0, 34); rect(-u * 0.1 + 2, -u * 0.27 + 3, u * 0.2, u * 0.54, 3); fill(...(f[0] ? ENJI : AIZOME)); rect(-u * 0.1, -u * 0.27, u * 0.2, u * 0.54, 3); fill(...KAMI); ellipse(0, -u * 0.18, u * 0.07, u * 0.07); pop(); });
  if (autoOn || show01) {                // 合成の利用者の、目の動き（わかりやすいように、ゆっくり見せる）
    let k = Math.floor((age01 - 0.9) / 0.13); if (k >= walk01.length || show01) { let p = place01(0); noFill(); stroke(...BRASS); strokeWeight(5); ellipse(p[0], p[1], u * 0.98, u * 0.98); } else if (k >= 0) { let p = place01(walk01[k]); noFill(); stroke(...LEAF, 190); strokeWeight(3); ellipse(p[0], p[1], u * 0.8, u * 0.8); }
  }
  drawSide01(x + w + 22, y, width - x - w - 52, h); say(mine01 ? mine01 : '緑の輪 = 合成の利用者が見ている所（ゆっくり見せています）　金の輪 = 見つけた 1 枚', 30, height - 14, mine01 ? HOSHI : DIMY, 13); autoBadge(); drawSelfTest();
}
function place01(i) { let [x, y, w, h] = area01; return [x + spot01[i][0] * w, y + spot01[i][1] * h]; }
function drawSide01(x, y, w, h) {        // 右：枚数と時間のグラフ、目立ち度
  sheet(x, y, w, h, 'さがす時間（合成の利用者 300 回の平均）'); let g = { x: x + 48, y: y + 62, w: w - 72, h: h * 0.42, x0: 0, x1: 64, y0: 0, y1: 2.2 }; plotAxes(g, 'しおりの枚数', '秒', [10, 20, 30, 40, 50, 60], [0, 0.5, 1, 1.5, 2]);
  for (let k = 0; k < 6; k++) { let on = k === kind01, col = on ? ENJI : [186, 176, 156]; drawCurve(g, COUNT01.map((n) => meanTime01(k, n)), col, on ? 3 : 1.5, COUNT01); if (on || k === 4) COUNT01.forEach((n, j) => { let q = res01[k][j]; noStroke(); fill(...col); ellipse(gX(g, n), gY(g, q.s / Math.max(1, q.n)), 8, 8); }); }
  say('色 × 向き', gX(g, 40), gY(g, 1.85), kind01 === 4 ? ENJI : DIMC, 13, RIGHT); say('ほかの 5 つ：ほぼ平ら', gX(g, 62), gY(g, 0.62), kind01 === 4 ? DIMC : ENJI, 13, RIGHT);
  let pop = popout01(item01), yy = g.y + g.h + 66; say('いまの目立ち度　' + fmtN(pop), x + 16, yy, INK, 15); hbar(x + 16, yy + 12, w - 32, 14, pop, BRASS);
  let sl = (meanTime01(kind01, 60) - meanTime01(kind01, 20)) / 40; say('1 枚増えると　+' + fmtN(sl * 1000, 1) + ' ミリ秒（模型）', x + 16, yy + 52, INK, 14);
  sayBox(kind01 === 4 ? '赤いしおりも、かたむいたしおりも、たくさんある。どちらか 1 つでは見分けられないので、1 枚ずつたしかめる。' : kind01 === 5 ? '色も向きも仲間はずれ。どちらか片方だけで見つかるので、組み合わせとはちがって、よく目立つ。' : '1 つの特徴だけで仲間はずれ。何枚あっても、ぱっと見つかる。', x + 16, yy + 78, w - 32, DIMC, 14);
  sayBox('本当の目では、「すぐ見つかる」と「1 枚ずつ」にきっぱり分かれず、似ているほど、だんだん遅くなる。', x + 16, y + h - 46, w - 32, DIMC, 12);
}
function mousePressed() {
  let c = chipHit(); if (c >= 0) { kind01 = c; autoOn = false; deal01(); return false; }
  if (inBox(mouseX, mouseY, area01)) { if (autoOn) { autoOn = false; deal01(); return false; } let u = Math.min(area01[2] / 10, area01[3] / 7), p = place01(0); if (!mine01) { if (Math.hypot(mouseX - p[0], mouseY - p[1]) < u * 0.5) { mine01 = 'あなたの記録：' + fmtN(age01, 2) + ' 秒（保存しません）。N で次'; show01 = true; } } } return false;
}
function keyPressed() {
  if (commonKey('preattentive', restart01)) { if (key === 'a' || key === 'A') deal01(); return false; }
  if (key >= '1' && key <= '6') kind01 = +key - 1; else if (key === LEFT_ARROW) cnt01 = Math.max(0, cnt01 - 1); else if (key === RIGHT_ARROW) cnt01 = Math.min(6, cnt01 + 1); else if (key === 'n' || key === 'N') seed01++; else if (key === 'h' || key === 'H') { show01 = !show01; autoOn = false; return false; } else return false;
  autoOn = false; deal01(); return false;
}

// やってみよう
// 1. 1 と 5 を 60 枚でくらべよう。自分でも、かかる時間はちがう？
// 2. 6 は、色も向きもちがう。5 とのちがいを、ことばで言うと？
// 3. ★ EACH01 を 0.1 にすると、どの線だけが大きく動く？
// 4. いつも使う画面で、いちばん目に飛びこむものは何？ それは、いちばん大事なもの？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ns = [8, 20, 60], sing = [0, 1, 2, 3, 5];
  check('仲間はずれの 1 枚が、目立ち度の計算でいちばん大きい（組み合わせのほかは、全部）', sing.every((k) => ns.every((n) => argMax(contrast01(make01(k, n))) === 0 && popout01(make01(k, n)) > 0.8)));
  check('色 × 向き の目立ち度は、1 つの特徴の半分より小さい', ns.every((n) => popout01(make01(4, n)) < 0.5 * popout01(make01(0, n))));
  check('組み合わせでも、ちがう 1 枚は本当に 1 枚だけ', ns.every((n) => { let a = make01(4, n).map((f) => f.join('')); return a.filter((s) => s === a[0]).length === 1; }));
  check('仲間はずれをなくすと、目立ち度は 0', near(popout01(rangeN(20).map(() => [0, 1, 0, 0])), 0, 1e-12));
  let sl = (k) => (meanTime01(k, 60) - meanTime01(k, 20)) / 40; check('1 つの特徴なら、枚数で時間はほぼ変わらない（1 枚 1 ミリ秒より小さい）', sing.every((k) => Math.abs(sl(k)) < 0.001)); check('組み合わせは、1 枚ごとに 20〜30 ミリ秒のびる（全部見る時間の半分）', sl(4) > 0.02 && sl(4) < 0.03);
  seedRng(5); let p = popout01(make01(4, 36)), s = 0; for (let i = 0; i < 4000; i++) s += oneTime01(4, 36, p); check('合成の 4000 回の平均は、式の平均と合う', near(s / 4000, meanTime01(4, 36), 0.03));
  reportSelfTest();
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
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
