// ============================================
// 09 つながる図 ─ 260 冊の合成の本に、4 つの数（厚さ・大きさ・人気・借りる日数）がある。1 つの図で四角くなでると、同じ本がほかの図でも光る。
// 植えた秘密：2 つの群れがあり、片方は「人気なほど長く借りる」、もう片方は「人気なほど早く返す」。全体では打ち消しあって、関係がないように見える。
// 自動のなで方は、左の図を 2 つに分ける計算（k 平均法）で決める。植えた答えは使わない。
// ドラッグ 図の上をなでる　1〜3 自動のなで方をえらぶ　X はずす　N 新しいデータ　T 植えた答え　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const VAR09 = ['厚さ', '大きさ', '人気', '借りる日数'];
const NA09 = 140, NB09 = 120, SLOPE09 = 0.85;    // ★ 2 つの群れの本の数と、植えた相関の強さ（片方は +、片方は −）
let dat09 = [], tru09 = [], brush09 = null, sel09 = [], view09 = [], clock09 = 0, seed09 = 1, show09 = false, glow09 = [], drag09 = null, two09 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { seed09 = 1; clock09 = 0; show09 = false; load09(); }
function load09() { [dat09, tru09] = make09(seed09, SLOPE09); two09 = split09(dat09); glow09 = dat09.map(() => 0); brush09 = null; drag09 = null; pick09(); }
function make09(s, slope) {              // 値はどれも 0〜1。群れは、厚さ・大きさの場所と、人気・日数の関係の向きがちがう
  seedRng(1200 + s); let d = [], t = []; for (let i = 0; i < NA09 + NB09; i++) { let g = i < NA09 ? 0 : 1, c = g ? [0.64, 0.36] : [0.35, 0.65], a = randn(), b = (g ? -1 : 1) * slope * a + Math.sqrt(1 - slope * slope) * randn(); d.push([c[0] + 0.075 * randn(), c[1] + 0.075 * randn(), 0.5 + 0.14 * a, 0.5 + 0.14 * b].map((v) => clampv(v, 0.01, 0.99))); t.push(g); } return [d, t];
}
// ---- なでる：四角 b = { v: 図, 範囲 } → 選ばれた本（どの図でも同じ 1 本の列を使う）
function inside09(q, b) { return !b || (b.v === 2 ? q[b.a] >= b.y0 && q[b.a] <= b.y1 : q[b.v * 2] >= b.x0 && q[b.v * 2] <= b.x1 && q[b.v * 2 + 1] >= b.y0 && q[b.v * 2 + 1] <= b.y1); }
function pick09() { sel09 = dat09.map((q) => inside09(q, brush09)); }
function corSel09(f) { let p = dat09.filter((_, i) => f(i)); return p.length > 3 ? corrOf(p.map((q) => q[2]), p.map((q) => q[3])) : NaN; }
// ---- 自動：厚さと大きさを k 平均法（k = 2）で 2 つに分け、群れを囲む四角を作る
function split09(d) {
  let c = [d[0], d.reduce((p, q) => (Math.hypot(q[0] - d[0][0], q[1] - d[0][1]) > Math.hypot(p[0] - d[0][0], p[1] - d[0][1]) ? q : p))].map((q) => [q[0], q[1]]), lab = []; for (let it = 0; it < 30; it++) { lab = d.map((q) => (Math.hypot(q[0] - c[0][0], q[1] - c[0][1]) <= Math.hypot(q[0] - c[1][0], q[1] - c[1][1]) ? 0 : 1)); c = [0, 1].map((k) => { let p = d.filter((_, i) => lab[i] === k); return p.length ? [meanOf(p.map((q) => q[0])), meanOf(p.map((q) => q[1]))] : c[k]; }); } return { c, lab };
}
function autoBrush09(k) { let p = dat09.filter((_, i) => two09.lab[i] === k), r = [0, 1].map((a) => { let v = p.map((q) => q[a]), m = meanOf(v), s = Math.sqrt(varOf(v)); return [m - 2.4 * s, m + 2.4 * s]; }); return { v: 0, x0: r[0][0], x1: r[0][1], y0: r[1][0], y1: r[1][1] }; }
function demo09(k) { brush09 = k < 2 ? autoBrush09(k) : { v: 1, x0: 0.62, x1: 0.99, y0: 0.55, y1: 0.99 }; pick09(); }

function draw() {
  let dt = frameSec(); if (autoOn) { clock09 += dt; let t = clock09 % 16; if (t < 1.5) brush09 = null; else if (t < 5.5) { let b = autoBrush09(0), u = smooth01((t - 1.5) / 1.6); brush09 = { ...b, x1: b.x0 + (b.x1 - b.x0) * u, y1: b.y0 + (b.y1 - b.y0) * u }; } else if (t < 9) brush09 = autoBrush09(1); else if (t < 12.5) demo09(2); else { let u = (t - 12.5) / 3.5; brush09 = { v: 2, a: 0, y0: 0.15 + 0.5 * u, y1: 0.33 + 0.5 * u }; } pick09(); }
  let e = 1 - Math.exp(-dt / 0.07); sel09.forEach((s, i) => (glow09[i] += ((s ? 1 : 0) - glow09[i]) * e));
  yoruBg(); hudTitle('つながる図', 'ドラッグ 図をなでる　1〜3 自動のなで方　X はずす　N 新しいデータ　T 植えた答え　A 自動　R はじめから　S 画像を保存');
  let w = (width * 0.74 - 50) / 2, h = (height - 150) * 0.54, y = 84, y2 = y + h + 18, h2 = height - y2 - 40; view09 = [[30, y, w, h], [50 + w, y, w, h], [30, y2, 2 * w + 20, h2]]; view09.forEach((b, i) => sheet(...b, ['厚さと大きさ', '人気と借りる日数', '4 本のものさし（1 本の線 = 1 冊）'][i]));
  scatter09(0); scatter09(1); lines09(); drawBrush09(); side09(2 * w + 72, y, width - 2 * w - 102, height - 130); say('値はすべて合成（それぞれ 0〜1 に直したもの）', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function plotBox09(v) { let b = view09[v]; return v < 2 ? { x: b[0] + 34, y: b[1] + 40, w: b[2] - 54, h: b[3] - 76, x0: 0, x1: 1, y0: 0, y1: 1 } : { x: b[0] + 70, y: b[1] + 58, w: b[2] - 140, h: b[3] - 84, x0: 0, x1: 3, y0: 0, y1: 1 }; }
function dotCol09(i) { return show09 ? (tru09[i] ? LEAF : AIZOME) : ENJI; }
function scatter09(v) {
  let g = plotBox09(v), c = drawingContext; stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 4); say(VAR09[v * 2] + ' →', g.x + g.w, g.y + g.h + 20, DIMC, 13, RIGHT); push(); translate(g.x - 10, g.y + 4); rotate(-Math.PI / 2); say(VAR09[v * 2 + 1] + ' →', 0, 0, DIMC, 13, RIGHT); pop();
  for (let pass = 0; pass < 2; pass++) dat09.forEach((q, i) => { let f = glow09[i]; if ((f > 0.5 ? 1 : 0) !== pass) return; c.fillStyle = css(mixCol([176, 170, 156], dotCol09(i), f), 0.35 + 0.55 * f); c.beginPath(); c.arc(gX(g, q[v * 2]), gY(g, q[v * 2 + 1]), 3 + 2.4 * f, 0, 7); c.fill(); });
}
function lines09() {
  let g = plotBox09(2), c = drawingContext; for (let pass = 0; pass < 2; pass++) dat09.forEach((q, i) => { let f = glow09[i]; if ((f > 0.5 ? 1 : 0) !== pass) return; c.strokeStyle = css(mixCol([176, 170, 156], dotCol09(i), f), 0.16 + 0.34 * f); c.lineWidth = 1 + 0.6 * f; c.beginPath(); q.forEach((u, a) => (a ? c.lineTo(gX(g, a), gY(g, u)) : c.moveTo(gX(g, a), gY(g, u)))); c.stroke(); });
  VAR09.forEach((s, a) => { stroke(...INK); strokeWeight(2); line(gX(g, a), g.y, gX(g, a), g.y + g.h); say(s, gX(g, a), g.y - 9, INK, 14, CENTER); });
}
function drawBrush09() { if (!brush09) return; let b = brush09, g = plotBox09(b.v), r = b.v === 2 ? [gX(g, b.a) - 13, gX(g, b.a) + 13] : [gX(g, b.x0), gX(g, b.x1)]; fill(...BRASS, 40); stroke(...BRASS); strokeWeight(2.5); rect(r[0], gY(g, b.y1), r[1] - r[0], gY(g, b.y0) - gY(g, b.y1)); }
function side09(x, y, w, h) {
  let n = sel09.filter((s) => s).length, all = corSel09(() => true), a = corSel09((i) => sel09[i]); sheet(x, y, w, h, '光っている本'); say(n + ' 冊', x + 16, y + 66, ENJI, 32); say('／ ' + dat09.length, x + 128, y + 64, DIMC, 15); say('人気と借りる日数の相関', x + 16, y + 106, INK, 14);
  [['全体', all, DIMC], ['光っている本', a, ENJI]].forEach(([s, v, c], k) => { let yy = y + 134 + k * 52, m = x + w / 2, L = w / 2 - 22; say(s, x + 16, yy, c, 14); say(v === v ? (v >= 0 ? '+' : '') + fmtN(v) : '（少なすぎる）', x + w - 16, yy, c, 16, RIGHT); noStroke(); fill(...LINEC); rect(m - L, yy + 9, 2 * L, 12, 6); if (v === v) { fill(...c); rect(Math.min(m, m + L * v), yy + 9, Math.abs(L * v), 12); } stroke(...INK); strokeWeight(1.5); line(m, yy + 5, m, yy + 25); });
  sayBox(!brush09 ? '全体では、人気と日数に関係がないように見える。' : Math.abs(a) > 0.6 && Math.abs(all) < 0.25 ? '全体では見えなかった関係が、群れを選ぶと出てきた。向きは、群れでちがう。' : '選んだ本が、ほかの図のどこにあるかを見よう。', x + 16, y + 256, w - 32, INK, 14);
  let yy = y + 346; stroke(...LINEC); strokeWeight(1); line(x + 16, yy - 20, x + w - 16, yy - 20); if (show09) { say('青 = 植えた群れ 1', x + 16, yy + 4, AIZOME, 14); say('緑 = 植えた群れ 2', x + 16, yy + 28, LEAF, 14); let ok = meanOf(two09.lab.map((v, i) => (v === tru09[i] ? 1 : 0))); say('自動の分け方の正解　' + fmtN(100 * Math.max(ok, 1 - ok), 0) + ' %', x + 16, yy + 54, INK, 14); } else sayBox('T で、植えた 2 つの群れを色で見せる。', x + 16, yy, w - 32, DIMC, 13);
  sayBox('気になった所を何度もなでていると、たまたまの模様も見つかる。見つけた関係は、新しいデータで確かめる。', x + 16, y + h - 92, w - 32, DIMC, 13);
}
function at09() { for (let v = 0; v < 3; v++) if (inBox(mouseX, mouseY, view09[v])) { let g = plotBox09(v); return { v, u: clampv((mouseX - g.x) / g.w, 0, 1), t: clampv(1 - (mouseY - g.y) / g.h, 0, 1) }; } return null; }
function mousePressed() { drag09 = at09(); if (drag09) { autoOn = false; brush09 = null; pick09(); } return false; }
function mouseDragged() { if (!drag09) return false; let g = plotBox09(drag09.v), u = clampv((mouseX - g.x) / g.w, 0, 1), t = clampv(1 - (mouseY - g.y) / g.h, 0, 1), d = drag09; brush09 = { v: d.v, a: clampv(Math.round(d.u * 3), 0, 3), x0: Math.min(u, d.u), x1: Math.max(u, d.u), y0: Math.min(t, d.t), y1: Math.max(t, d.t) }; pick09(); return false; }
function mouseReleased() { drag09 = null; }
function keyPressed() {
  if (commonKey('brushing', restart09)) return false;
  if (key >= '1' && key <= '3') demo09(+key - 1); else if (key === 'x' || key === 'X') { brush09 = null; pick09(); } else if (key === 'n' || key === 'N') { seed09++; load09(); return false; } else if (key === 't' || key === 'T') { show09 = !show09; return false; } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 左上の図で、2 つの群れを順になでよう。右上の図の点は、どんな形に並ぶ？
// 2. 下の図で「人気」の上のほうだけを選ぶと、2 つの群れに分かれて見える線は？
// 3. ★ SLOPE09 を 0 にすると、群れを選んでも関係は出てこない。画面で確かめよう
// 4. 自分の持ちものを 4 つの数で表すなら、何と何？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keep = [dat09, tru09, brush09, sel09, two09], re = 1, pr = 1, box = 1, all = 0, cor = true, none = true;
  for (let s = 1; s <= 10; s++) { [dat09, tru09] = make09(s, SLOPE09); two09 = split09(dat09); let ok = meanOf(two09.lab.map((v, i) => (v === tru09[i] ? 1 : 0))), flip = ok < 0.5; re = Math.min(re, Math.max(ok, 1 - ok)); let cs = [];
    for (let k = 0; k < 2; k++) { brush09 = autoBrush09(k); pick09(); let g = flip ? 1 - k : k, hit = sel09.filter((v, i) => v && tru09[i] === g).length; pr = Math.min(pr, hit / sel09.filter((v) => v).length); box = Math.min(box, hit / (g ? NB09 : NA09)); cs[g] = corSel09((i) => sel09[i]); } if (!(cs[0] > 0.7 && cs[1] < -0.7)) cor = false; all = Math.max(all, Math.abs(corSel09(() => true)));
    [dat09, tru09] = make09(s, 0); two09 = split09(dat09); for (let k = 0; k < 2; k++) { brush09 = autoBrush09(k); pick09(); if (Math.abs(corSel09((i) => sel09[i])) > 0.4) none = false; } }
  check('植えた 2 つの群れは、番号の入れかえを除いて 97 % 以上もどる（10 通り）', re > 0.97); check('自動の四角は、片方の群れの 9 割以上を選び、選んだ本の 95 % 以上がその群れ', box > 0.9 && pr > 0.95); check('選んだ群れの相関は、片方が +0.7 より上、片方が −0.7 より下', cor); check('全体の相関は、どの種でも 0.3 より小さい', all < 0.3); check('植えた相関を 0 にすると、群れを選んでも強い関係は出ない', none);
  [dat09, tru09] = make09(1, SLOPE09); brush09 = { v: 0, x0: 0.2, x1: 0.5, y0: 0.4, y1: 0.8 }; pick09(); let n = dat09.filter((q) => q[0] >= 0.2 && q[0] <= 0.5 && q[1] >= 0.4 && q[1] <= 0.8).length; check('なでた四角の中の本 = 全部の図で光る本（1 冊ずつ調べた数と同じ）', n > 0 && sel09.filter((v) => v).length === n && sel09.length === dat09.length); brush09 = { v: 2, a: 3, y0: 0, y1: 1 }; pick09(); check('ものさし全体をなでると、全部が光る', sel09.every((v) => v));
  [dat09, tru09, brush09, sel09, two09] = keep; reportSelfTest();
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
