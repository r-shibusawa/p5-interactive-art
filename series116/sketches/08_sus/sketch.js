// ============================================
// 08 SUS を数える ─ 使ったあとに 10 の質問に 5 段階で答えてもらい、1 つの数（0〜100）にまとめる、よく使われる質問紙（ブルックが 1986 年に作り、1996 年に発表）。
// 点の付け方：奇数番は（答え − 1）、偶数番は（5 − 答え）。10 問ぶんを足して 2.5 倍する。0〜100 だが百分率ではない（70 点 = 7 割の人が満足、ではない）。
// 偶数番は逆向きの質問。読まずに同じ向きで答えると、点がまん中の 50 に引っぱられる。全部同じ番号に丸をつけると、どの番号でもちょうど 50 点。
// 1〜4 答え方の例　↑↓ 質問をえらぶ　← → 答え　クリックでも　C うっかりする人の割合　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const ASK08 = ['これからも使いたい', 'むだに複雑だ', '使うのは簡単だ', 'くわしい人の助けがいる', 'いろいろな機能がまとまっている', 'ちぐはぐな所が多い', 'たいていの人は、すぐ使えそうだ', '使うのがめんどうだ', '自信をもって使えた', '使う前に、たくさん覚えることがある'];   // 短く言いかえたもの（正式な調査では、決まった文を使う）
const CASE08 = [['全部まん中', [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]], ['とても良い', [5, 1, 5, 2, 4, 1, 5, 1, 4, 2]], ['全部「5」', [5, 5, 5, 5, 5, 5, 5, 5, 5, 5]], ['良いのに、うっかり', [5, 5, 5, 4, 4, 5, 5, 5, 4, 4]]];
let ans08 = [], case08 = 1, row08 = 0, slip08 = 0.2, seed08 = 1, clock08 = 0, draw08 = 0, crowd08 = [], cells08 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { row08 = 0; slip08 = 0.2; seed08 = 1; clock08 = 0; pickCase08(1); crowd08 = crowd08Of(80 + seed08, 60, 0.9); }
function pickCase08(k) { case08 = k; ans08 = CASE08[k][1].slice(); draw08 = 0; }

// ---- 点の計算
function point08(i, r) { return i % 2 === 0 ? r - 1 : 5 - r; }   // i = 0 が 1 番（奇数番）。0〜4 点
function sus08(a) { return 2.5 * sumOf(a.map((r, i) => point08(i, r))); }
function mirror08(a) { return a.map((r, i) => (i % 2 ? 6 - r : r)); }   // 偶数番を、同じ向きだと思って答えたとき（5 のつもりが 1、ではなく 5 のまま）
function shift08(a) { return sumOf(a.map((r, i) => (i % 2 ? 5 * (r - 3) : 0))); }   // うっかりによる点の変化：偶数番 1 問ごとに 5 × (本来の答え − 3)
function odd08(a) { let o = meanOf(a.filter((_, i) => i % 2 === 0)), e = meanOf(a.filter((_, i) => i % 2)); return (o - 3) * (e - 3) > 1; }   // 奇数番と偶数番に、どちらも強く「はい」（またはどちらも「いいえ」）
function crowd08Of(s, n, good) {         // 合成の参加者：良さの感じ方 u と、うっかりのしやすさ
  rngPush(s); let out = rangeN(n).map(() => { let u = good + 0.6 * randn(); return { a: rangeN(10).map((i) => clampv(Math.round(3 + (i % 2 ? -u : u) + 0.7 * randn()), 1, 5)), slip: rnd() }; }); rngPop(); return out;
}
function seen08(c, rate) { return c.map((q) => (q.slip < rate ? mirror08(q.a) : q.a)); }

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock08 / 6); clock08 += dt; let r = Math.floor(clock08 / 6); if (q !== r) { pickCase08([1, 2, 3, 0][r % 4]); slip08 = [0.2, 0, 0.4, 0.2][r % 4]; if (r % 4 === 0) { seed08++; crowd08 = crowd08Of(80 + seed08, 60, [0.9, 0.2, 1.3][(r / 4) % 3]); } } row08 = Math.min(9, Math.floor(draw08)); } draw08 = Math.min(10, draw08 + dt * 3);
  noteBg(); hudTitle('SUS を数える', '1〜4 答え方の例　↑↓ 質問をえらぶ　← → 答え　丸をクリック　C うっかりする人の割合　N 別の人たち　A 自動　R はじめから　S 画像を保存'); drawChips(CASE08.map((c) => c[0]), case08, 32, 80);
  let y = 122, h = height - y - 34, bw = (width - 62) * 0.56, rh = (h - 116) / 10, cx = 32 + bw - 338, tot = 0; sheet(32, y, bw, h, '質問紙'); ['ちがう', '', '', '', 'そう思う'].forEach((s, k) => say(s, cx + k * 44, y + 48, DIMC, 13, CENTER)); say('点', cx + 234, y + 48, DIMC, 13, CENTER); say('合計 × 2.5', cx + 322, y + 48, DIMC, 13, RIGHT); cells08 = [];
  for (let i = 0; i < 10; i++) {
    let Y = y + 60 + i * rh, my = Y + rh / 2, on = i < draw08, r = ans08[i], p = point08(i, r); if (i % 2) { noStroke(); fill(...PALEG, 150); rect(42, Y + 2, bw - 20, rh - 4, 6); } if (i === row08) { noFill(); stroke(...AKA); strokeWeight(2); rect(42, Y + 2, bw - 20, rh - 4, 6); } say(i + 1 + '. ' + ASK08[i], 54, my + 5, INK, 15); if (i % 2 && rh > 40) say('逆向き', 54, my + 21, YUKA, 12);
    for (let k = 1; k <= 5; k++) { let X = cx + (k - 1) * 44; stroke(...DIMC); strokeWeight(1.3); fill(...PANEL); ellipse(X, my, 24, 24); say(k, X, my + 5, DIMC, 13, CENTER); cells08.push([X, my, i, k]); if (on && k === r) { noFill(); stroke(...AKA); strokeWeight(3.5); let f = clampv((draw08 - i) * 1.4, 0, 1); arc(X, my, 31, 28, -1.2, -1.2 + 6.15 * f + 0.01); } }
    if (on && draw08 - i > 0.6) { tot += 2.5 * p; for (let k = 0; k < 4; k++) { noStroke(); fill(...(k < p ? AOI : LINEC)); rect(cx + 224 + k * 13, my - 6, 10, 12, 2); } say(fmtN(tot, 1), cx + 316, my + 5, INK, 14, RIGHT); }
  }
  let f = sus08(ans08); say('奇数番：答え − 1　　偶数番：5 − 答え　　合計 × 2.5 = ' + fmtN(f, 1) + ' 点', 48, y + h - 34, INK, 15); say(odd08(ans08) ? '！ 奇数番と偶数番で、言っていることが逆。読み違いかもしれないので、本人に確かめよう。' : '質問の文は、この教材で短くしたもの。正式な調査では、決まった文を使う。', 48, y + h - 12, odd08(ans08) ? AKA : DIMC, 13);
  // ---- 右上：点の目もり
  let sx = 32 + bw + 18, sw = width - sx - 30, th = h * 0.44, gx = sx + sw / 2, gy = y + th - 62, R = Math.min(sw * 0.36, th - 112); sheet(sx, y, sw, th, 'この人の点'); noFill(); strokeCap(SQUARE); for (let k = 0; k < 40; k++) { stroke(...mixCol(mixCol(AKA, KARA, Math.min(1, k / 20)), YUKA, clampv((k - 20) / 20, 0, 1))); strokeWeight(22); arc(gx, gy, 2 * R, 2 * R, Math.PI + (Math.PI * k) / 40, Math.PI + (Math.PI * (k + 0.92)) / 40); } strokeCap(ROUND);
  [0, 25, 50, 75, 100].forEach((v) => { let a = Math.PI + (Math.PI * v) / 100; say(v, gx + Math.cos(a) * (R + 27), gy + Math.sin(a) * (R + 22) + 4, DIMC, 13, CENTER); }); let a = Math.PI + (Math.PI * tot) / 100; stroke(...INK); strokeWeight(5); line(gx, gy, gx + Math.cos(a) * (R - 18), gy + Math.sin(a) * (R - 18)); noStroke(); fill(...INK); ellipse(gx, gy, 16, 16); say(fmtN(tot, 1) + ' 点', gx, gy + 32, INK, 24, CENTER); say('百分率ではない。68 前後がよく平均として引用される', gx, y + th - 10, DIMC, 13, CENTER);
  // ---- 右下：60 人
  let yy = y + th + 16, hh = h - th - 16, tr = crowd08.map((q) => sus08(q.a)), ob = seen08(crowd08, slip08).map(sus08), g = { x: sx + 24, y: yy + 46, w: sw - 48, h: hh - 158, x0: 0, x1: 100 }; sheet(sx, yy, sw, hh, '合成の 60 人：うっかりする人 ' + fmtN(100 * slip08, 0) + ' %（C）'); let bin = {}, X = (v) => g.x + (g.w * v) / 100; stroke(...LINEC); strokeWeight(1.5); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h); for (let v = 0; v <= 100; v += 25) say(v, X(v), g.y + g.h + 16, DIMC, 12, CENTER);
  let tall = {}; ob.forEach((v) => { let b = Math.round(v / 5); tall[b] = (tall[b] || 0) + 1; }); let gap8 = Math.min(14, (g.h - 12) / Math.max(...Object.values(tall))); ob.forEach((v, i) => { let b = Math.round(v / 5), k = (bin[b] = (bin[b] || 0) + 1), sl = crowd08[i].slip < slip08; personPic(X(b * 5), g.y + g.h - (k - 1) * gap8, 17, sl ? AKA : AOI, 220); }); let mt = meanOf(tr), mo = meanOf(ob); stroke(...YUKA); strokeWeight(3); line(X(mt), g.y, X(mt), g.y + g.h); stroke(...AKA); line(X(mo), g.y, X(mo), g.y + g.h);
  say('全員がよく読んだとき　平均 ' + fmtN(mt, 1), sx + 16, yy + hh - 76, YUKA, 14); say('うっかりをふくむ　　　平均 ' + fmtN(mo, 1) + '（' + (mo > mt + 0.05 ? '+' : '') + fmtN(mo - mt, 1) + '）', sx + 16, yy + hh - 54, AKA, 14); sayBox('赤い人 = 逆向きの質問も同じ向きで答えた。良い画面ほど大きく下がり、悪い画面なら逆に上がる。', sx + 16, yy + hh - 34, sw - 30, DIMC, 13);
  say('自分で答えた点は「あなたの記録」。保存も送信もしない。人も答えも合成', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { pickCase08(c); autoOn = false; return false; } let m = cells08.find((q) => Math.hypot(q[0] - mouseX, q[1] - mouseY) < 18); if (m) { autoOn = false; row08 = m[2]; ans08[m[2]] = m[3]; case08 = -1; draw08 = 10; } return false; }
function keyPressed() {
  if (commonKey('sus', restart08)) return false;
  if (key >= '1' && key <= '4') pickCase08(+key - 1); else if (key === UP_ARROW || key === DOWN_ARROW) { row08 = clampv(row08 + (key === DOWN_ARROW ? 1 : -1), 0, 9); draw08 = 10; } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { ans08[row08] = clampv(ans08[row08] + (key === RIGHT_ARROW ? 1 : -1), 1, 5); case08 = -1; draw08 = 10; } else if (key === 'c' || key === 'C') slip08 = Math.round(((slip08 + 0.1) % 0.6) * 10) / 10; else if (key === 'n' || key === 'N') { seed08++; crowd08 = crowd08Of(80 + seed08, 60, [0.9, 0.2, 1.3, -0.6][seed08 % 4]); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. いつも使うアプリについて、10 問に答えてみよう。何番で点が下がった？
// 2. 全部「1」や全部「4」でも 50 点になる。なぜ？
// 3. 50 点の人が 2 人。「全部まん中」と「うっかり」を、点だけで見分けられる？
// 4. 点のほかに、もう 1 つだけ自由に書いてもらうなら、何を聞く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('全部まん中（3）なら 50 点', sus08(CASE08[0][1]) === 50); check('いちばん良い答えで 100、いちばん悪い答えで 0', sus08(rangeN(10).map((i) => (i % 2 ? 1 : 5))) === 100 && sus08(rangeN(10).map((i) => (i % 2 ? 5 : 1))) === 0); check('全部同じ番号なら、どの番号でも 50 点', [1, 2, 3, 4, 5].every((r) => sus08(rangeN(10).map(() => r)) === 50));
  rngPush(8); let A = rangeN(400).map(() => rangeN(10).map(() => 1 + rndInt(5))); rngPop(); check('どの答えでも 0〜100 で、2.5 きざみ', A.every((a) => { let v = sus08(a); return v >= 0 && v <= 100 && Number.isInteger(v / 2.5); })); check('1 問を良いほうへ 1 つ動かすと、2.5 点だけ上がる', A.slice(0, 50).every((a) => rangeN(10).every((i) => { let b = a.slice(), d = i % 2 ? -1 : 1; b[i] += d; return b[i] < 1 || b[i] > 5 || near(sus08(b) - sus08(a), 2.5, 1e-9); })));
  check('うっかりの影響は、偶数番ごとに 5 × (答え − 3)', A.every((a) => near(sus08(mirror08(a)) - sus08(a), shift08(a), 1e-9))); let hi = crowd08Of(3, 400, 1.2), lo = crowd08Of(4, 400, -1.2), d = (c, r) => meanOf(seen08(c, r).map(sus08)) - meanOf(c.map((q) => sus08(q.a))); check('うっかりは、良い画面の点を下げ、悪い画面の点を上げる。いなければ変わらない', d(hi, 0.4) < -5 && d(lo, 0.4) > 5 && d(hi, 0) === 0);
  check('例 4（良いのに、うっかり）は、向きの食い違いとして見つかる。例 2 は見つからない', odd08(CASE08[3][1]) && !odd08(CASE08[1][1]) && !odd08(CASE08[0][1])); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...AOI); else fill(...PALEB); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : AOI)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
