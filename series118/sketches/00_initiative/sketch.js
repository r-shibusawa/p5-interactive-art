// ============================================
// 00 手を出す・聞く・黙っている ─ 手紙を読んだしくみが「予定に入れてほしいのだろう」と p の確からしさで思っている。勝手に入れる？ 聞く？ 黙っている？
// 間違えたときの損（めんどう）の期待値をくらべて、いちばん小さいものを選ぶ。すると p の線の上に、黙る・聞く・手を出す の 3 つの区間ができる（ホーヴィッツの 1999 年の考え方をもとにした、小さな模型）。
// 損の大きさは、この教材で決めた数。聞くことにも「じゃまをする」損があるので、人がいそがしいほど、聞く区間はせまくなり、ついには消える。
// 1〜3 つまみを選ぶ　← → 動かす（ドラッグでも）　B いそがしい　N 次の手紙　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const START00 = { act: 1.4, miss: 1.0, ask: 0.28 };   // ★ 損：頼まれていないのに手を出す・頼みたいのに黙っている・聞いてじゃまをする
const MAILS00 = [                                     // ★ 手紙と、予定に入れてほしい確からしさ p
  ['金曜の 15 時に、図書室で会おう', 0.95], ['先週の写真、とてもよかった', 0.04], ['来週のどこかで、相談したいな', 0.52], ['会は 6 月 3 日 10 時からです', 0.9],
  ['いつか、海に行けたらいいね', 0.18], ['水曜のお昼、あいている？', 0.7], ['返事はいりません', 0.02], ['火曜か木曜、どちらかで', 0.6],
  ['しめきりは、月末です', 0.76], ['きのうの話の、つづきだけど', 0.12], ['夕方、少し話せる？', 0.42], ['明日 9 時、駅の前で', 0.97],
];
const ACT00 = ['黙っている', '聞く', '手を出す'], KNOB00 = [['act', 'よけいな手出しの損', 0.2, 3], ['miss', '見すごしの損', 0.2, 3], ['ask', '聞いてじゃまをする損', 0, 1]];
let loss00 = { ...START00 }, sel00 = 2, busy00 = false, clock00 = 0, mail00 = null, age00 = 0, log00 = [], sum00 = [0, 0, 0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { loss00 = { ...START00 }; sel00 = 2; busy00 = false; clock00 = 0; log00 = []; sum00 = [0, 0, 0, 0]; seedRng(7); for (let i = 0; i < 36; i++) next00(); }

// ---- 期待値で決める。v = 損の表、返すのは [黙る, 聞く, 手を出す] の損の期待値
function risk00(p, v) { return [p * v.miss, v.ask, (1 - p) * v.act]; }
function choose00(p, v) { let r = risk00(p, v), b = 0; for (let i = 1; i < 3; i++) if (r[i] < r[b]) b = i; return b; }
function edges00(v) {                    // 区間の境目（式の答え）。聞く区間がなければ lo = hi
  let lo = v.ask / v.miss, hi = 1 - v.ask / v.act; if (lo < hi) return { lo: clampv(lo, 0, 1), hi: clampv(hi, 0, 1), asks: true };
  let p = v.act / (v.act + v.miss); return { lo: p, hi: p, asks: false };
}
function real00(a, want, v) { return a === 1 ? v.ask : a === 0 ? (want ? v.miss : 0) : want ? 0 : v.act; }   // ほんとうにかかった損
function now00() { return { ...loss00, ask: Math.min(1.5, loss00.ask + (busy00 ? 0.4 : 0)) }; }
function next00() {                      // 次の手紙。ほしいかどうかは、確率 p のくじ（合成の利用者）
  let i = rndInt(MAILS00.length), p = MAILS00[i][1], want = rnd() < p, v = now00(), a = choose00(p, v); mail00 = { i, p, want, a }; age00 = 0;
  log00.push(mail00); if (log00.length > 60) log00.shift(); [a, 2, 1, 0].forEach((b, k) => (sum00[k] = sum00[k] * 0.96 + 0.04 * real00(b, want, v))); return mail00;
}

function draw() {
  let dt = frameSec(); age00 += dt; if (age00 > 2.4) next00();
  if (autoOn) { clock00 += dt; let t = clock00 % 30; busy00 = t > 10 && t < 20; loss00 = { ...START00, act: t < 20 ? 1.4 : 1.4 + 1.4 * smooth01((t - 20) / 3) * smooth01((30 - t) / 2) }; }
  let v = now00(); printBg(); hudTitle('手を出す・聞く・黙っている', '1〜3 つまみを選ぶ　← → 動かす（ドラッグでも）　B いそがしい　N 次の手紙　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.54, h = height - 124; desk00(30, 84, lw, h * 0.63, v); log00draw(30, 84 + h * 0.63 + 14, lw, h * 0.37 - 14); side00(30 + lw + 18, 84, W - lw - 18, h, v); autoBadge(); drawSelfTest();
}
function desk00(x, y, w, h, v) {         // 机の上：手紙、人、しくみ
  sheet(x, y, w, h); let m = mail00, a = choose00(m.p, v), g = smooth01(age00 / 0.4), fy = y + h - 58; noStroke(); fill(...PALM); rect(x, fy, w, 58, 0, 0, 8, 8); dotFill(x, fy, w, 58, [...INKM], 1, 9);
  personMark(x + 78, fy + 22, 150); if (busy00) { for (let i = 0; i < 6; i++) { fill(...KAMI); stroke(...INKO); strokeWeight(1.5); rect(x + 122 + (i % 2) * 5, fy + 8 - i * 11, 62, 10, 2); } say('いそがしい', x + 78, y + 34, TXO, 14, CENTER); }
  machineMark(x + w - 84, fy + 22, 138); let cx = x + w / 2, cw = Math.min(300, w * 0.44), ty = y + 34 - (1 - g) * 26;
  push(); translate(cx, ty + 60); rotate(-0.02); noStroke(); fill(80, 60, 40, 40); rect(-cw / 2 + 4, -56, cw, 116, 4); fill(255, 253, 246); stroke(...LINEC); strokeWeight(1); rect(-cw / 2, -60, cw, 116, 4); fill(...PALO); noStroke(); rect(cw / 2 - 40, -50, 28, 34, 2); textAlign(LEFT, BASELINE); say('手紙', -cw / 2 + 16, -34, TXO, 13); sayBox(MAILS00[m.i][0], -cw / 2 + 16, 0, cw - 32, INK, 16); pop();
  say('予定に入れてほしい確からしさ', cx, ty + 148, DIMC, 13, CENTER); hbar(cx - 100, ty + 156, 200, 12, m.p, INKB); say('p = ' + fmtN(m.p), cx, ty + 190, INKB, 16, CENTER);
  let by = ty + 204, s = ['（何もしない）', '「予定に、入れますか？」', '「予定に入れました」'][a]; bubble(cx - 116, by, 232, 38, a === 0 ? [232, 228, 216] : a === 1 ? PALB : INKB, a ? 1 : 0); say(s, cx, by + 24, a === 2 ? KAMI : INK, 15, CENTER);
  if (age00 > 0.9) { let r = real00(a, m.want, v), good = a === 1 || (a === 2) === m.want; say(m.want ? '人：入れてほしかった' : '人：いらなかった', cx, by + 62, TXO, 14, CENTER); say(a === 1 ? '確かめたので、まちがえない。損 ' + fmtN(r) : good ? 'ぴったり。損 0' : (a === 0 ? '見すごし。損 ' : 'よけいな手出し。損 ') + fmtN(r), cx, by + 84, good ? DIMC : BADC, 14, CENTER); }
}
function log00draw(x, y, w, h) {         // 下：これまでの手紙を、p の順に区間へ落とす
  sheet(x, y, w, h, '最近の手紙（たて線は区間の境目）'); let e = edges00(now00()), X = (p) => x + 24 + p * (w - 48), cy = y + h - 36, cnt = {}; noStroke(); [[0, e.lo, [236, 231, 218]], [e.lo, e.hi, PALB], [e.hi, 1, [150, 178, 222]]].forEach(([a, b, c]) => { fill(...c); rect(X(a), y + 38, X(b) - X(a), cy - y - 38); });
  for (let m of log00) { let k = Math.round(m.p * 100), n = (cnt[k] = (cnt[k] || 0) + 1); noStroke(); fill(...(m.want ? INKO : KAMI)); stroke(...(m.want ? INKO : DIMC)); strokeWeight(1.2); if (cy - 4 - n * 9 > y + 40) ellipse(X(m.p), cy + 2 - n * 9, 8, 8); }
  stroke(...INK); strokeWeight(1.5); line(X(e.lo), y + 38, X(e.lo), cy); line(X(e.hi), y + 38, X(e.hi), cy); say('p = 0', X(0), cy + 18, DIMC, 12); say('1', X(1), cy + 18, DIMC, 12, RIGHT); say('● ほしかった', x + w / 2 - 8, cy + 18, TXO, 13, RIGHT); say('○ いらなかった', x + w / 2 + 8, cy + 18, DIMC, 13);
}
function side00(x, y, w, h, v) {
  let e = edges00(v), top = Math.max(1.2, v.act * 0.75, v.miss * 0.75), g = { x: x + 46, y: y + 62, w: w - 70, h: h * 0.36, x0: 0, x1: 1, y0: 0, y1: top }; sheet(x, y, w, h, '損の期待値：いちばん低い線を選ぶ'); plotAxes(g, '確からしさ p', '', [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1]); let cols = [DIMC, INKB, TXO];
  [[0, e.lo, 0], [e.lo, e.hi, 1], [e.hi, 1, 2]].forEach(([a, b, i]) => { if (b - a < 0.002) return; noStroke(); fill(...[[232, 226, 210], PALB, PALO][i], 170); rect(gX(g, a), g.y, gX(g, b) - gX(g, a), g.h); if (b - a > 0.13) say(ACT00[i], (gX(g, a) + gX(g, b)) / 2, g.y - 7, cols[i], 14, CENTER); });
  for (let i = 0; i < 3; i++) { let f = (p) => risk00(p, v)[i]; let q = i === 0 ? Math.min(1, top / v.miss) : i === 2 ? Math.max(0, 1 - top / v.act) : 1; stroke(...cols[i]); strokeWeight(2.5); if (i === 0) line(gX(g, 0), gY(g, 0), gX(g, q), gY(g, f(q))); else if (i === 1) line(gX(g, 0), gY(g, v.ask), gX(g, 1), gY(g, v.ask)); else line(gX(g, q), gY(g, f(q)), gX(g, 1), gY(g, 0)); }
  let a = choose00(mail00.p, v); stroke(...INK); strokeWeight(1); line(gX(g, mail00.p), g.y, gX(g, mail00.p), g.y + g.h); noStroke(); fill(...INK); ellipse(gX(g, mail00.p), gY(g, risk00(mail00.p, v)[a]), 11, 11);
  let Y = g.y + g.h + 54; sayFit(e.asks ? '黙る ＜ ' + fmtN(e.lo) + ' ＜ 聞く ＜ ' + fmtN(e.hi) + ' ＜ 手を出す' : '聞くのが高すぎて、区間が消えた。境目は ' + fmtN(e.lo) + ' だけ', x + 18, Y, w - 36, e.asks ? INK : BADC, 15);
  KNOB00.forEach(([id, nm, lo, hi], i) => { let yy = Y + 46 + i * 44; if (i === sel00) { noStroke(); fill(...PALO); rect(x + 10, yy - 30, w - 20, 40, 8); } drawKnob(id, x + 24, yy, w - 48, loss00[id], lo, hi, (i + 1) + ' ' + nm, fmtN(loss00[id]) + (id === 'ask' && busy00 ? ' ＋ 0.40（いそがしい）' : '')); });
  let y2 = Y + 178; say('1 通あたりの損（最近の平均）', x + 18, y2, INK, 14); ['くらべて選ぶ', 'いつも手を出す', 'いつも聞く', 'いつも黙る'].forEach((s, i) => { let yy = y2 + 24 + i * 23; if (yy > y + h - 6) return; say(s, x + 18, yy, i ? DIMC : TXO, 13); hbar(x + 130, yy - 10, w - 200, 11, sum00[i] / 1.2, i ? [170, 186, 214] : INKO); say(fmtN(sum00[i]), x + w - 18, yy, INK, 13, RIGHT); });
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; sel00 = KNOB00.findIndex((q) => q[0] === k); loss00[k] = knobValue(k); } return false; }
function mouseDragged() { if (knobHeld) loss00[knobHeld] = knobValue(knobHeld); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('initiative', restart00)) return false; let [id, , lo, hi] = KNOB00[sel00];
  if (key >= '1' && key <= '3') sel00 = +key - 1; else if (key === RIGHT_ARROW) loss00[id] = clampv(loss00[id] + 0.1, lo, hi); else if (key === LEFT_ARROW) loss00[id] = clampv(loss00[id] - 0.1, lo, hi);
  else if (key === 'b' || key === 'B') busy00 = !busy00; else if (key === 'n' || key === 'N') { next00(); return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 の「聞く損」を 0 にすると、区間はどうなる？ 少しずつ上げて、消えるところをさがそう
// 2. 1 の「よけいな手出しの損」を大きくする。どの境目が動いて、どれは動かない？
// 3. B でいそがしくすると、同じ手紙への返しが変わる。いつ聞かれたら困る？
// 4. ★ MAILS00 に、自分がもらいそうな手紙と p を足そう。p が思いこみだったら、何が起きる？（04 へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(21); let same = true, scan = true, gone = true, env = true, nAsk = 0, nNo = 0;
  for (let i = 0; i < 300; i++) {
    let v = { act: rndRange(0.2, 3), miss: rndRange(0.2, 3), ask: rndRange(0, 1.2) }, e = edges00(v), cut = (v.act * v.miss) / (v.act + v.miss), nA = 0, first = -1, last = -1; if (e.asks) nAsk++; else nNo++;
    for (let k = 0; k <= 400; k++) { let p = k / 400, r = risk00(p, v), c = choose00(p, v), w = p < e.lo ? 0 : p < e.hi ? 1 : 2; if (Math.min(Math.abs(p - e.lo), Math.abs(p - e.hi)) > 1e-6 && w !== c) same = false; if (r[c] > Math.min(...r) + 1e-12) env = false; if (c === 1) { nA++; if (first < 0) first = p; last = p; } }
    if (nA && (Math.abs(first - e.lo) > 1 / 400 + 1e-9 || Math.abs(last - e.hi) > 1 / 400 + 1e-9)) scan = false; if (Math.abs(v.ask - cut) > 0.01 && (nA > 0) !== v.ask < cut) gone = false;
  }
  check('3 つの区間は、損の期待値がいちばん小さい行動と一致（損の表 300 通り）', same && nAsk > 50 && nNo > 50); check('式の境目と、p を細かく調べた境目が合う', scan); check('聞く損が (手出し × 見すごし) ÷ (和) をこえると、聞く区間は消える', gone); check('選んだ行動の損は、いつも 3 つの最小', env);
  let v = START00, ex = (f) => meanOf(MAILS00.map(([, p]) => risk00(p, v)[f(p)])), best = ex((p) => choose00(p, v)); check('手紙全部の平均の損は、どの「いつも同じ」よりも小さい', [0, 1, 2].every((a) => best < ex(() => a) - 0.01));
  let n = 20000, s = 0, t = 0; for (let i = 0; i < n; i++) { let p = MAILS00[i % 12][1]; s += real00(choose00(p, v), rnd() < p, v); } t = best; check('2 万通ためした損の平均が、期待値と合う', near(s / n, t, 0.02));
  check('聞く損が 0 なら、いつも聞くのがいちばん損が小さい', [0.1, 0.5, 0.9].every((p) => choose00(p, { ...v, ask: 0 }) === 1)); check('手出しの損を上げると、手を出す区間だけがせまくなる', edges00({ ...v, act: 2.8 }).hi > edges00(v).hi && edges00({ ...v, act: 2.8 }).lo === edges00(v).lo);
  rngPop(); reportSelfTest();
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
