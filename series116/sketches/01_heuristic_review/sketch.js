// ============================================
// 01 目利きが点検する ─ 使ってもらう前に、くわしい人（目利き）が画面を見て、問題をさがす。見つける問題は、人によってちがう。
// 同じ力の人を同じ数だけ集めても、「得意がちがう人」を集めたほうが、合わせて見つかる問題は多い。
// 見つける確率は、この教材で決めた模型：1 ÷ (1 + exp(−(腕前 + 得意 − 見つけにくさ)))。問題は 3 種類（見た目・流れ・まちがいの防ぎ方）、8 つずつ。
// 1〜3 チーム　← → 人数　↑↓ 腕前　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const TEAM01 = ['似た目の人たち', '得意がちがう人たち', '慣れていない人たち'], KIND01 = ['見た目', '流れ', 'まちがいの防ぎ方'], KCOL01 = [AOI, YUKA, KARA];
const EYE01 = [AOI, AKA, YUKA, KARA, SUMI, [60, 140, 160], [170, 80, 120], [110, 120, 50], [90, 90, 100], [40, 110, 90]];
let team01 = 0, many01 = 5, skill01 = -0.2, seed01 = 1, clock01 = 0, found01 = [], place01 = [], grow01 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { team01 = 0; many01 = 5; skill01 = -0.2; seed01 = 1; clock01 = 0; again01(); }
function again01() { found01 = review01(probs01(team01, skill01, 10), 100 + seed01); grow01 = 0; rngPush(55); place01 = rangeN(24).map((j) => [0.14 + 0.72 * rnd(), 0.18 + 0.115 * Math.floor(j / 4) + 0.05 * rnd()]); rngPop(); }

// ---- 見つける確率の表 p[人][問題]。問題 j の種類 = j ÷ 8、見つけにくさは、どの種類も同じ 8 段階
function probs01(team, skill, n) {
  return rangeN(n).map((i) => rangeN(24).map((j) => { let kind = Math.floor(j / 8), hard = -1.2 + (3.4 * (j % 8)) / 7, good = team === 1 ? i % 3 : 0; return 1 / (1 + Math.exp(-(skill - (team === 2 ? 1.2 : 0) + (kind === good ? 1.7 : -0.7) - hard))); }));
}
function review01(p, s) { rngPush(s); let f = p.map((r) => r.map((q) => rnd() < q)); rngPop(); return f; }
function unionOf01(f, n) { return meanOf(rangeN(24).map((j) => (f.slice(0, n).some((r) => r[j]) ? 1 : 0))); }   // 合わせて見つけた割合
function expect01(p, n) { return meanOf(rangeN(24).map((j) => 1 - p.slice(0, n).reduce((q, r) => q * (1 - r[j]), 1))); }   // その平均（計算）
function inclEx01(p, j) {                // 包除の原理：たす、重なりを引く、三重の重なりをたす…（たしかめ用）
  let n = p.length, s = 0; for (let m = 1; m < 1 << n; m++) { let q = 1, c = 0; for (let i = 0; i < n; i++) if ((m >> i) & 1) { q *= p[i][j]; c++; } s += c % 2 ? q : -q; } return s;
}

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock01 / 4.5); clock01 += dt; let r = Math.floor(clock01 / 4.5); if (q !== r) { team01 = r % 3; if (team01 === 0) seed01++; again01(); } } grow01 = Math.min(many01, grow01 + dt * 2.2); let n = Math.max(1, Math.ceil(grow01)), done = grow01 >= many01;
  noteBg(); hudTitle('目利きが点検する', '1〜3 チーム　← → 人数　↑↓ 腕前　N 別の人たち　A 自動　R はじめから　S 画像を保存'); drawChips(TEAM01, team01, 32, 80);
  let y = 122, h = height - y - 36, bw = (width - 62) * 0.57, p = probs01(team01, skill01, 10); sheet(32, y, bw, h * 0.6, '点検する 4 枚の画面：24 の問題（丸の色 = 見つけた人）'); let ph = h * 0.6 - 96, pw = Math.min(ph * 0.58, bw / 4 - 40), gap = (bw - 40 - pw * 4) / 3.4, spots = [];
  for (let k = 0; k < 4; k++) { let x = 58 + k * (pw + gap * 0.95); appPic(x, y + 48, pw, ph, [0, 1, 2, 4][k], mixCol(SUMI, [150, 150, 160], 0.6), k % 2 ? 0.7 : 0); for (let j = k; j < 24; j += 4) spots[j] = [x + place01[j][0] * pw, y + 48 + place01[j][1] * ph * 1.12]; }
  for (let j = 0; j < 24; j++) { let who = rangeN(n).filter((i) => found01[i][j] && (i < grow01 - 0.5 || done)), [X, Y] = spots[j], c = KCOL01[Math.floor(j / 8)]; fill(255, 255, 255, 230); stroke(...(who.length ? INK : AKA)); strokeWeight(who.length ? 1.5 : 2.5); ellipse(X, Y, 25, 25); noStroke(); who.forEach((i, q) => { fill(...EYE01[i]); arc(X, Y, 22, 22, -Math.PI / 2 + (2 * Math.PI * q) / who.length, -Math.PI / 2 + (2 * Math.PI * (q + 1)) / who.length - (who.length > 1 ? 0.05 : 0.001), PIE); }); fill(...PANEL); ellipse(X, Y, 12, 12); fill(...c); ellipse(X, Y, 8, 8); }
  if (!done) { let i = n - 1, u = (grow01 % 1) * 24, j = Math.min(23, Math.floor(u)), a = spots[j], b = spots[Math.min(23, j + 1)], f = smooth01(u % 1), X = a[0] + (b[0] - a[0]) * f, Y = a[1] + (b[1] - a[1]) * f; noFill(); stroke(...EYE01[i]); strokeWeight(5); ellipse(X, Y, 50, 50); line(X + 18, Y + 18, X + 38, Y + 38); }
  let lx = 48; KIND01.forEach((s, k) => { noStroke(); fill(...KCOL01[k]); ellipse(lx + 5, y + h * 0.6 - 18, 10, 10); say(s, lx + 15, y + h * 0.6 - 13, INK, 13); lx += 40 + textWidth(s); }); noFill(); stroke(...AKA); strokeWeight(2.5); ellipse(lx + 6, y + h * 0.6 - 18, 13, 13); say('赤い輪 = だれも見つけていない', lx + 18, y + h * 0.6 - 13, AKA, 13);
  // ---- 下左：だれが何を見つけたか
  let yy = y + h * 0.6 + 16, hh = h * 0.4 - 16; sheet(32, yy, bw, hh, 'だれが、どの問題を見つけたか'); let x0 = 96, cw = (bw - 150) / 24, rh = (hh - 66) / 10; for (let i = 0; i < 10; i++) { let on = i < n, Y = yy + 40 + i * rh; personPic(64, Y + rh * 0.9, Math.min(16, rh * 1.05), EYE01[i], on ? 255 : 50); for (let j = 0; j < 24; j++) { let hit = found01[i][j]; noStroke(); fill(...(hit && on ? EYE01[i] : LINEC), hit ? (on ? 255 : 120) : 90); rect(x0 + j * cw + Math.floor(j / 8) * 6, Y, cw - 2, rh - 2, 2); } }
  KIND01.forEach((s, k) => say(s + (k === 0 ? '（左ほど見つけやすい）' : ''), x0 + k * (8 * cw + 6), yy + hh - 10, KCOL01[k], 13));
  // ---- 右：人数と、見つかる割合
  let sx = 32 + bw + 18, sw = width - sx - 30, gh = h * 0.6, now = unionOf01(found01, n); sheet(sx, y, sw, gh, '何人集めると、何割見つかる？'); let g = { x: sx + 52, y: y + 58, w: sw - 76, h: gh - 118, x0: 0, x1: 10, y0: 0, y1: 1 }; plotAxes(g, '人数', '見つかった割合', [0, 2, 4, 6, 8, 10], [0, 0.25, 0.5, 0.75, 1]);
  [0, 1, 2].forEach((t) => { let q = probs01(t, skill01, 10); drawCurve(g, [0].concat(rangeN(10).map((i) => expect01(q, i + 1))), [AOI, YUKA, SUMI][t], t === team01 ? 4 : 1.5); say(TEAM01[t], g.x + g.w * 0.46, g.y + g.h - 62 + t * 20, [AOI, YUKA, SUMI][t], 13); }); for (let i = 1; i <= n; i++) { noStroke(); fill(...AKA); ellipse(gX(g, i), gY(g, unionOf01(found01, i)), 10, 10); } say('線 = 平均（計算）　赤い点 = いまの人たち', sx + 16, y + gh - 14, DIMC, 13);
  sheet(sx, yy, sw, hh); say(n + ' 人で ' + fmtN(100 * now, 0) + ' %', sx + 18, yy + 42, AKA, 28); let one = expect01(p, 1), nine = rangeN(10).map((i) => expect01(p, i + 1)).findIndex((v) => v >= 0.8) + 1; [['1 人だけなら、平均 ' + fmtN(100 * one, 0) + ' %', INK], [nine ? '8 割に届くのは、平均で ' + nine + ' 人' : '10 人でも、平均では 8 割に届かない', INK], [n + ' 人目が新しく見つけた問題：' + Math.round(24 * (now - (n > 1 ? unionOf01(found01, n - 1) : 0))) + ' つ', INK]].forEach(([s, c], k) => say(s, sx + 18, yy + 70 + k * 23, c, 14)); sayBox('「似た目」と「得意がちがう」は、1 人ずつの力はまったく同じ。ちがうのは、重なりの少なさ。', sx + 18, yy + 146, sw - 34, DIMC, 13);
  say('評価者も問題も合成。見つかった数が多くても、使う人が本当に困る問題とはかぎらない', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function mousePressed() { let c = chipHit(); if (c >= 0) { team01 = c; autoOn = false; again01(); } return false; }
function keyPressed() {
  if (commonKey('heuristic-review', restart01)) return false;
  if (key >= '1' && key <= '3') { team01 = +key - 1; again01(); } else if (key === RIGHT_ARROW || key === LEFT_ARROW) { many01 = clampv(many01 + (key === RIGHT_ARROW ? 1 : -1), 1, 10); grow01 = Math.min(grow01, many01); } else if (key === UP_ARROW || key === DOWN_ARROW) { skill01 = clampv(skill01 + (key === UP_ARROW ? 0.3 : -0.3), -2, 2); again01(); } else if (key === 'n' || key === 'N') { seed01++; again01(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 2 を切りかえて、赤い輪（見のがし）の数をくらべよう。どの色の問題が残る？
// 2. 人数を 1 人ずつふやすと、新しく見つかる数はどう変わる？
// 3. 「慣れていない人たち」が 10 人いれば、くわしい人 3 人の代わりになる？
// 4. ★ probs01 の 1.7 を 0.5 に。得意の差が小さいと、2 つのチームの差は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = probs01(0, -0.2, 10), b = probs01(1, -0.2, 10); check('合わせて見つかる割合は、包除の原理の答えと同じ（6 人）', near(expect01(b, 6), meanOf(rangeN(24).map((j) => inclEx01(b.slice(0, 6), j))), 1e-9));
  let R = 1500, sim = (p, n) => meanOf(rangeN(R).map((s) => unionOf01(review01(p, 9000 + s), n))); check('1500 回の点検の平均とも合う（1 人、4 人）', near(sim(b, 1), expect01(b, 1), 0.012) && near(sim(b, 4), expect01(b, 4), 0.012));
  check('「似た目」と「得意がちがう」は、だれも 1 人ずつの力が同じ', rangeN(10).every((i) => near(expect01(a.slice(i), 1), expect01(b.slice(i), 1), 1e-12))); check('2 人以上なら、得意がちがうチームのほうが多く見つかる', rangeN(9).every((i) => expect01(b, i + 2) > expect01(a, i + 2) + 1e-6));
  let c = rangeN(10).map((i) => expect01(a, i + 1)); check('人をふやすと割合はふえ、ふえ方はだんだん小さくなる', c.every((v, i) => !i || v > c[i - 1]) && c.every((v, i) => i < 2 || v - c[i - 1] < c[i - 1] - c[i - 2] + 1e-12)); let f = review01(b, 3); check('実際に見つかった数も、人をふやして減ることはない', rangeN(9).every((i) => unionOf01(f, i + 2) >= unionOf01(f, i + 1)));
  check('腕前がとても低ければほぼ 0、とても高ければほぼ全部', expect01(probs01(0, -20, 10), 10) < 1e-3 && expect01(probs01(0, 20, 10), 1) > 0.999); reportSelfTest();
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
