// ============================================
// 07 木を四角で ─ 分野 → 本 と枝分かれした数を、四角を分けて見せる（シュナイダーマンのツリーマップ 1992）。面積が、貸出の数に比例する。
// どの分け方でも面積は同じ。ちがうのは細長さ。1 はたて・よこを交互にうすく切る。2 は、辺の比が 1 に近くなるように、列を作りながらつめる（ブルルスら 2000 の方法）。
// 細長さ = 長い辺 ÷ 短い辺（1 が正方形）。細長い四角は、面積をくらべにくく、名前も入らない。
// 1〜3 分け方　← → 本の数　N 新しい木　T 1 週間後（数が少し変わる）　クリック 分野へ入る・出る　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const WAY07 = ['交互にうすく切る', '正方形に近づける', '全部たて切り'];
const FIELD07 = ['物語', '自然', '歴史', 'くらし', '芸術', '地図'], TINT07 = [ENJI, LEAF, AIZOME, BRASS, FUJI, [84, 140, 140]];
let way07 = 0, many07 = 8, seed07 = 1, tree07 = [], week07 = 0, inside07 = -1, now07 = [], from07 = [], to07 = [], mix07 = 1, clock07 = 0, box07 = [0, 0, 1, 1], moved07 = [0, 0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); relay07(true); }
function restart07() { way07 = 0; many07 = 8; seed07 = 1; week07 = 0; inside07 = -1; clock07 = 0; moved07 = [0, 0, 0]; tree07 = makeTree07(seed07, many07); relay07(true); }
function makeTree07(s, m) {              // 6 つの分野に、それぞれ m 冊くらい。人気はかたよる（対数正規分布）
  seedRng(300 + s * 13 + m); return FIELD07.map((f, i) => ({ name: f, id: i, kids: rangeN(Math.max(2, m - 2 + rndInt(5))).map((k) => ({ id: i * 100 + k, w: Math.exp(1.1 * randn()) * 20 })) })).map((g) => ({ ...g, w: sumOf(g.kids.map((k) => k.w)) }));
}
function nextWeek07(t, s) { seedRng(5000 + s); return t.map((g) => { let kids = g.kids.map((k) => ({ ...k, w: k.w * Math.exp(0.22 * randn()) })); return { ...g, kids, w: sumOf(kids.map((k) => k.w)) }; }); }

// ---- 四角の分け方。items の w に比例した面積で、箱 [x, y, 幅, 高さ] を分ける
function slice07(items, b, vert) { let tot = sumOf(items.map((q) => q.w)), p = 0; return items.map((q) => { let u = q.w / tot, r = vert ? [b[0] + b[2] * p, b[1], b[2] * u, b[3]] : [b[0], b[1] + b[3] * p, b[2], b[3] * u]; p += u; return { q, r }; }); }
function squarify07(items, b) {
  let tot = sumOf(items.map((q) => q.w)), rest = items.slice().sort((p, q) => q.w - p.w || p.id - q.id), out = [], [x, y, w, h] = b, k = (w * h) / tot;   // k = 1 あたりの面積
  while (rest.length) {
    let side = Math.min(w, h), rowN = 1, s = rest[0].w * k, worst = (n, sum) => Math.max((side * side * rest[0].w * k) / (sum * sum), (sum * sum) / (side * side * rest[n - 1].w * k));   // 列の中の、いちばん細長い比
    while (rowN < rest.length && worst(rowN + 1, s + rest[rowN].w * k) <= worst(rowN, s)) { s += rest[rowN].w * k; rowN++; }   // もう 1 つ入れて悪くならないなら、入れる
    let thick = s / side, p = 0; for (let q of rest.splice(0, rowN)) { let len = (q.w * k) / thick; out.push({ q, r: w >= h ? [x, y + p, thick, len] : [x + p, y, len, thick] }); p += len; } if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
  } return out;
}
function split07(way, items, b, deep) { return way === 1 ? squarify07(items, b) : slice07(items, b, way === 2 || deep % 2 === 0); }
function lay07(way, tree, b) { let out = []; for (let g of split07(way, tree, b, 0)) for (let k of split07(way, g.q.kids, g.r, 1)) out.push({ id: k.q.id, g: g.q.id, w: k.q.w, r: k.r }); return out.sort((p, q) => p.id - q.id); }
function thin07(r) { return Math.max(r[2] / r[3], r[3] / r[2]); }
function worst07(l) { return Math.max(...l.map((q) => thin07(q.r))); }
function mean07(l) { let t = sumOf(l.map((q) => q.w)); return sumOf(l.map((q) => thin07(q.r) * q.w)) / t; }   // 面積の重みをつけた平均
function shift07(a, b, box) { return meanOf(a.map((q, i) => Math.hypot(q.r[0] + q.r[2] / 2 - b[i].r[0] - b[i].r[2] / 2, q.r[1] + q.r[3] / 2 - b[i].r[1] - b[i].r[3] / 2))) / Math.hypot(box[2], box[3]); }   // 四角の中心が、平均どれだけ動いたか（対角線を 1 として）

function relay07(jump) { box07 = [30, 124, width * 0.68, height - 170]; let t = inside07 < 0 ? tree07 : [tree07[inside07]], l = lay07(way07, t, box07), old = new Map(now07.map((q) => [q.id, q.r])); from07 = l.map((q) => (old.get(q.id) || [q.r[0] + q.r[2] / 2, q.r[1] + q.r[3] / 2, 0.01, 0.01]).slice()); to07 = l; mix07 = jump ? 1 : 0; if (jump) now07 = l.map((q) => ({ ...q, r: q.r.slice() })); }
function week1() { let nx = nextWeek07(tree07, ++week07); moved07 = [0, 1, 2].map((k) => shift07(lay07(k, tree07, box07), lay07(k, nx, box07), box07)); tree07 = nx; relay07(false); }

function draw() {
  let dt = frameSec(); if (autoOn) { let a = Math.floor(clock07 / 2.6); clock07 += dt; let b = Math.floor(clock07 / 2.6); if (a !== b) { let k = b % 7; if (k === 1) way07 = 1; else if (k === 3) inside07 = 2; else if (k === 4) inside07 = -1; else if (k === 5) way07 = 2; else if (k === 6) way07 = 0; if (k === 2) week1(); else if (k === 0) { seed07++; tree07 = makeTree07(seed07, many07); relay07(false); } else relay07(false); } }
  mix07 = Math.min(1, mix07 + dt / 0.8); let u = smooth01(mix07); now07 = to07.map((q, i) => ({ ...q, r: q.r.map((v, k) => from07[i][k] + (v - from07[i][k]) * u) }));
  yoruBg(); hudTitle('木を四角で', '1〜3 分け方　← → 本の数　N 新しい木　T 1 週間後　クリック 分野へ入る・出る　A 自動　R はじめから　S 画像を保存'); drawChips(WAY07, way07, 30, 84);
  let [x, y, w, h] = box07; sheet(x - 5, y - 5, w + 10, h + 10); let hot = null;
  for (let q of now07) { let r = q.r, c = TINT07[q.g], v = (q.id * 37) % 5; if (r[2] < 0.5 || r[3] < 0.5) continue; stroke(...KAMI); strokeWeight(1.2); fill(...mixCol(c, v % 2 ? KAMI : INK, 0.05 + v * 0.045)); rect(r[0], r[1], r[2], r[3]); if (r[2] > 40 && r[3] > 24) { fill(255, 246, 224, 60); noStroke(); rect(r[0] + 4, r[1] + 4, 3, r[3] - 8); say(Math.round(q.w), r[0] + 13, r[1] + r[3] - 8, HOSHI, 12); } if (inBox(mouseX, mouseY, r)) hot = q; }
  for (let g of inside07 < 0 ? tree07 : [tree07[inside07]]) { let p = now07.filter((q) => q.g === g.id); let a = Math.min(...p.map((q) => q.r[0])), b = Math.min(...p.map((q) => q.r[1])), c = Math.max(...p.map((q) => q.r[0] + q.r[2])), d = Math.max(...p.map((q) => q.r[1] + q.r[3])); noFill(); stroke(...KAMI); strokeWeight(5); rect(a, b, c - a, d - b); let nw = textWidth(g.name) + 20; if (c - a > 50 && d - b > 26) { noStroke(); fill(...INK, 200); textSize(15); rect(a + 5, b + 5, textWidth(g.name) + 18, 24, 5); say(g.name, a + 14, b + 22, HOSHI, 15); } }
  if (hot) { noFill(); stroke(...HOSHI); strokeWeight(3); rect(...hot.r); }
  drawSide07(x + w + 26, y - 5, width - x - w - 56, h + 10, hot); say('面積 = 貸出の数（合成）。分け方を変えても、面積は変わらない', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function drawSide07(x, y, w, h, hot) {
  sheet(x, y, w, h, '細長さ（長い辺 ÷ 短い辺）'); let t = inside07 < 0 ? tree07 : [tree07[inside07]], L = [0, 1, 2].map((k) => lay07(k, t, box07)); say('平均（棒）と、いちばん細長いもの（右の数）', x + 16, y + 48, DIMC, 13);
  L.forEach((l, k) => { let yy = y + 78 + k * 50, m = mean07(l); say((k + 1) + ' ' + WAY07[k], x + 16, yy, k === way07 ? ENJI : INK, 14); hbar(x + 16, yy + 9, w - 124, 13, Math.log(m) / Math.log(40), k === way07 ? BRASS : AIZOME); say(fmtN(m, 1) + '／' + fmtN(worst07(l), 0), x + w - 14, yy + 21, INK, 14, RIGHT); });
  let yy = y + 250; stroke(...LINEC); strokeWeight(1); line(x + 16, yy - 22, x + w - 16, yy - 22); say('1 週間で、四角が動いた距離', x + 16, yy, INK, 15); say('（画面の対角線を 100 として）', x + 16, yy + 20, DIMC, 13); moved07.forEach((m, k) => { say(k + 1, x + 16, yy + 48 + k * 26, k === way07 ? ENJI : INK, 14); hbar(x + 34, yy + 38 + k * 26, w - 110, 11, m / 0.12, k === way07 ? BRASS : AIZOME); say(week07 ? fmtN(m * 100, 1) : 'T で', x + w - 14, yy + 49 + k * 26, INK, 13, RIGHT); });
  sayBox('正方形に近いほうが読みやすいが、数の順に並べ直すので、数が変わると場所が動きやすい。', x + 16, yy + 134, w - 32, DIMC, 13); if (hot) { let tot = sumOf(tree07.map((g) => g.w)); say(FIELD07[hot.g] + 'の 1 冊：貸出 ' + Math.round(hot.w), x + 16, y + h - 44, ENJI, 14); say('全体の ' + fmtN((100 * hot.w) / tot, 1) + ' %　細長さ ' + fmtN(thin07(hot.r), 1), x + 16, y + h - 20, INK, 14); }
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way07 = c; autoOn = false; relay07(false); } else if (inBox(mouseX, mouseY, box07)) { let q = now07.find((p) => inBox(mouseX, mouseY, p.r)); inside07 = inside07 >= 0 || !q ? -1 : q.g; autoOn = false; relay07(false); } return false; }
function keyPressed() {
  if (commonKey('treemap', restart07)) return false; autoOn = false;
  if (key >= '1' && key <= '3') way07 = +key - 1; else if (key === RIGHT_ARROW || key === LEFT_ARROW) { many07 = clampv(many07 + (key === RIGHT_ARROW ? 3 : -3), 2, 26); tree07 = makeTree07(seed07, many07); } else if (key === 'n' || key === 'N') { seed07++; week07 = 0; tree07 = makeTree07(seed07, many07); } else if (key === 't' || key === 'T') { week1(); return false; } else return false;
  relay07(false); return false;
}

// やってみよう
// 1. 1 と 2 で、同じ本の四角をさがそう。どちらが見つけやすい？
// 2. T を何度も押すと、どの分け方がいちばん動く？
// 3. → で本を増やすと、名前や数の入る四角はどれだけ残る？
// 4. ★ makeTree07 の 1.1 を 0 にすると（人気が同じ）、2 はどう並ぶ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let b = [0, 0, 870, 630], area = true, part = true, inn = true, bet = 0, avg = 0, n = 0, mv = [0, 0];
  for (let s = 1; s <= 20; s++) for (let m of [4, 8, 20]) { let t = makeTree07(s, m), tot = sumOf(t.map((g) => g.w)), L = [0, 1, 2].map((k) => lay07(k, t, b)); n++;
    L.forEach((l) => { if (!l.every((q) => near((q.r[2] * q.r[3]) / (b[2] * b[3]), q.w / tot, 1e-9))) area = false; if (!near(sumOf(l.map((q) => q.r[2] * q.r[3])), b[2] * b[3], 1e-3)) part = false; if (!l.every((q) => q.r[0] >= -1e-6 && q.r[1] >= -1e-6 && q.r[0] + q.r[2] <= b[2] + 1e-6 && q.r[1] + q.r[3] <= b[3] + 1e-6)) inn = false; });
    for (let i = 0; i < L[1].length; i++) for (let j = i + 1; j < L[1].length; j++) { let p = L[1][i].r, q = L[1][j].r; if (Math.min(p[0] + p[2], q[0] + q[2]) - Math.max(p[0], q[0]) > 1e-6 && Math.min(p[1] + p[3], q[1] + q[3]) - Math.max(p[1], q[1]) > 1e-6) part = false; }
    if (worst07(L[1]) <= worst07(L[0])) bet++; if (mean07(L[1]) < mean07(L[0])) avg++; if (m === 8) { let u = nextWeek07(t, s); mv[0] += shift07(L[0], lay07(0, u, b), b); mv[1] += shift07(L[1], lay07(1, u, b), b); } }
  check('四角の面積は、どの分け方でも数に比例', area); check('四角は重ならず、すき間もなく、箱をうめる', part && inn); check('60 本の木すべてで、2 の「いちばん細長い」は 1 以下', bet === n); check('60 本の木すべてで、2 の平均の細長さは 1 より小さい', avg === n);
  let one = squarify07(rangeN(4).map((i) => ({ id: i, w: 1 })), [0, 0, 10, 10]); check('同じ数 4 つを正方形に入れると、4 つの正方形', one.every((q) => near(thin07(q.r), 1, 1e-9))); check('数が少し変わると、2 のほうが 1 より平均して大きく動く', mv[1] > mv[0]); let t = makeTree07(2, 8), z = [0, 1, 2].map((k) => lay07(k, t, b).map((q) => q.id).join()); check('どの分け方でも、同じ本が 1 回ずつ', z[0] === z[1] && z[1] === z[2]); reportSelfTest();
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
