// ============================================
// 12 さわれそうに見せる ─ 6 つの部品のうち、本当に押せるのは 3 つ。影・ボタンの形・手のカーソル・近づくと浮く動き。どれがあれば「押せる」と伝わる？
// 合成の訪問者が部品に近づき、手がかりの重みの足し算で、押すかどうかを決める（重みは、この教材で決めた模型）。
// 手がかりが逆につくと、押せないものを押し、押せるものを見のがす。まちまちだと、手がかりは役に立たなくなる。
// 1〜4 手がかりの入／切　X つけ方（正しく・逆に・まちまち）　T タッチ画面　クリック 自分も押す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const CUE12 = ['影', 'ボタンの形', '手のカーソル', '浮く動き'], PUT12 = ['正しくつける', '逆につける', 'まちまちにつける'];
const BIAS12 = -2.6, WT12 = [1.1, 2.0, 0.8, 1.2];   // ★ 押す気になる強さの模型：もとの値と、4 つの手がかりの重み
const PART12 = [['予約する', true], ['開館 9 時 〜 20 時', false], ['本をさがす', true], ['貸出中の本 3 冊', false], ['期限をのばす', true], ['今月のおすすめ', false]];
let use12 = [true, true, true, true], put12 = 0, touch12 = false, guest12 = [], tally12 = null, clock12 = 0, fit12 = null, splash12 = [], mine12 = '', lift12 = [0, 0, 0, 0, 0, 0], rect12 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); fit12 = fit12 || learn12(3, 220, WT12); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { use12 = [true, true, true, true]; put12 = 0; touch12 = false; clock12 = 0; mine12 = ''; seedRng(21); guest12 = rangeN(7).map((i) => ({ x: rnd(), y: rnd(), to: rndInt(6), ox: 0, oy: 0, wait: i * 0.25, st: 0 })); clean12(); }
function clean12() { tally12 = { hit: 0, on: 0, bad: 0, off: 0 }; splash12 = []; }
// ---- 模型
function sigm12(v) { return 1 / (1 + Math.exp(-v)); }
function press12(cue, wt) { let s = BIAS12; for (let c = 0; c < 4; c++) s += cue[c] * wt[c]; return sigm12(s); }   // 手がかり（0 か 1）→ 押す確率
function cues12(i, use, put, touch) {    // 部品 i についている手がかり。タッチ画面では、近づくだけの合図（カーソル・動き）は出ない
  let ok = PART12[i][1]; return use.map((u, c) => { if (!u || (touch && c >= 2)) return 0; return put === 0 ? (ok ? 1 : 0) : put === 1 ? (ok ? 0 : 1) : [0b010110, 0b101001, 0b011010, 0b100101][c] >> i & 1; });   // まちまち：手がかりごとに、別の 3 つにつける
}
function rates12(use, put, touch) { let h = [], f = []; PART12.forEach((p, i) => (p[1] ? h : f).push(press12(cues12(i, use, put, touch), WT12))); return [meanOf(h), meanOf(f)]; }   // [押せるものを押す, 押せないものを押す]
// ---- 合成の記録から、重みを取りもどす（ロジスティック回帰。ニュートン法）
function learn12(seed, n, wt) {
  rngPush(seed); let xs = [], y = []; for (let m = 0; m < 16; m++) { let q = [0, 1, 2, 3].map((c) => (m >> c) & 1), p = press12(q, wt), k = 0; for (let i = 0; i < n; i++) if (rnd() < p) k++; xs.push([1, ...q]); y.push(k); } rngPop(); let b = [0, 0, 0, 0, 0];
  for (let it = 0; it < 25; it++) { let g = [0, 0, 0, 0, 0], H = rangeN(5).map((i) => rangeN(5).map((j) => (i === j ? 1e-6 : 0))); xs.forEach((x, r) => { let p = sigm12(sumOf(x.map((v, i) => v * b[i]))); for (let i = 0; i < 5; i++) { g[i] += x[i] * (y[r] - n * p); for (let j = 0; j < 5; j++) H[i][j] += x[i] * x[j] * n * p * (1 - p); } }); let d = solveLin(H, g); b = b.map((v, i) => v + clampv(d[i], -3, 3)); } return b;
}

function draw() {
  let dt = frameSec(); if (autoOn) { let a = Math.floor(clock12 / 5); clock12 += dt; let b = Math.floor(clock12 / 5); if (a !== b) { let k = b % 6; put12 = k === 4 ? 1 : k === 5 ? 2 : 0; touch12 = k === 3; use12 = k === 1 ? [false, false, false, false] : k === 2 ? [false, true, false, false] : [true, true, true, true]; clean12(); } }
  yoruBg(); hudTitle('さわれそうに見せる', '1〜4 手がかりの入／切　X つけ方　T タッチ画面　クリック 自分も押す　A 自動　R はじめから　S 画像を保存'); let x = 30, y = 84, w = width * 0.58, h = height - 130; sheet(x, y, w, h); gradBox(x, y, w, 46, [52, 66, 100], [40, 52, 82]); say('夜の図書館　受付', x + 18, y + 30, HOSHI, 17); say((touch12 ? 'タッチ画面' : 'マウスの画面') + '　／　' + PUT12[put12], x + w - 16, y + 30, [236, 196, 110], 14, RIGHT);
  let cw = (w - 90) / 2, ch = (h - 46 - 100) / 3, cu = PART12.map((_, i) => cues12(i, use12, put12, touch12)); rect12 = PART12.map((_, i) => [x + 30 + (i % 2) * (cw + 30), y + 78 + Math.floor(i / 2) * (ch + 10), cw, ch - 24]);
  let mine = rect12.findIndex((r) => inBox(mouseX, mouseY, r)); guest12.forEach((g, i) => { g.wait -= dt; let r = rect12[g.to], tx = r[0] + r[2] * (0.3 + 0.4 * ((i * 0.37) % 1)), ty = r[1] + r[3] * (0.35 + 0.35 * ((i * 0.61) % 1)); if (g.st === 0) { let e = 1 - Math.exp(-dt / 0.16); g.x += (tx - g.x) * e; g.y += (ty - g.y) * e; if (g.wait <= 0 && Math.hypot(tx - g.x, ty - g.y) < 4) { let ok = PART12[g.to][1], go = rnd() < press12(cu[g.to], WT12); if (ok) { tally12.on++; if (go) tally12.hit++; } else { tally12.off++; if (go) tally12.bad++; } splash12.push({ x: tx, y: ty, t: 0, k: go ? (ok ? 1 : 2) : ok ? 3 : 0 }); g.st = 1; g.wait = 0.35 + rnd() * 0.3; } } else if (g.wait <= 0) { g.st = 0; g.to = (g.to + 1 + rndInt(5)) % 6; g.wait = 0.45; } });
  PART12.forEach((p, i) => { let near12 = mine === i || guest12.some((g) => g.to === i && inBox(g.x, g.y, rect12[i])), q = cu[i], e = 1 - Math.exp(-dt / 0.08); lift12[i] += ((near12 && q[3] ? 1 : 0) - lift12[i]) * e; let r = rect12[i], up = lift12[i] * 7, c = drawingContext; noStroke(); if (q[0]) { for (let s = 3; s > 0; s--) { fill(40, 30, 20, 26); rect(r[0] - s, r[1] + 5 + s * 1.5, r[2] + 2 * s, r[3], 12); } } else if (up > 0.5) { fill(40, 30, 20, 40); rect(r[0], r[1] + 5, r[2], r[3], 12); }
    if (q[1]) { let g = c.createLinearGradient(0, r[1] - up, 0, r[1] - up + r[3]); g.addColorStop(0, css([222, 176, 90])); g.addColorStop(1, css(BRASS)); c.fillStyle = g; c.beginPath(); c.roundRect(r[0], r[1] - up, r[2], r[3], 12); c.fill(); stroke(150, 104, 30); strokeWeight(1.5); noFill(); rect(r[0], r[1] - up, r[2], r[3], 12); } else { fill(...(q[0] || up > 0.5 ? [250, 244, 230] : mixCol(KAMI, LINEC, 0.25))); rect(r[0], r[1] - up, r[2], r[3], q[0] || up > 0.5 ? 12 : 2); }
    say(p[0], r[0] + r[2] / 2, r[1] - up + r[3] / 2 + 7, INK, 19, CENTER); say(p[1] ? '押せる' : '押せない', r[0] + r[2] - 6, r[1] + r[3] + 21, p[1] ? LEAF : DIMC, 12, RIGHT); say('押す確率（模型） ' + fmtN(100 * press12(q, WT12), 0) + ' %', r[0] + 4, r[1] + r[3] + 21, DIMC, 12); });
  splash12 = splash12.filter((s) => (s.t += dt) < 0.9); for (let s of splash12) { let c = [[150, 150, 150], [80, 160, 80], [210, 60, 50], [230, 160, 40]][s.k], a = 255 * (1 - s.t / 0.9); noFill(); stroke(...c, a); strokeWeight(4); ellipse(s.x, s.y, 16 + 46 * s.t, 16 + 46 * s.t); if (s.k) say(['', '○', '× 何も起きない', '？ 見のがした'][s.k], s.x + 22, s.y - 12 - 16 * s.t, [...c, a], 14); }
  for (let g of guest12) { let hand = cu[g.to][2] && inBox(g.x, g.y, rect12[g.to]) && g.st === 0; if (hand) { noFill(); stroke(...ENJI); strokeWeight(2); ellipse(g.x, g.y, 26, 26); } handMark(g.x, g.y, 17, hand ? [255, 226, 150] : [255, 255, 255]); } cursor(mine >= 0 && cu[mine][2] ? HAND : ARROW);
  side12(x + w + 22, y, width - x - w - 52, h); say(mine12 || '矢印 = 合成の訪問者　輪のついた矢印 = 手のカーソルに変わった所', 30, height - 14, mine12 ? HOSHI : DIMY, 13); autoBadge(); drawSelfTest();
}
function side12(x, y, w, h) {
  sheet(x, y, w, h, '手がかり'); CUE12.forEach((s, c) => { let on = use12[c], X = x + 16 + (c % 2) * ((w - 32) / 2), Y = y + 42 + Math.floor(c / 2) * 34; noStroke(); fill(...(on ? BRASS : LINEC)); rect(X, Y, (w - 44) / 2, 27, 13); say((c + 1) + ' ' + s + (on ? '' : '（切）'), X + 12, Y + 18, on ? INK : DIMC, 13); });
  let [ph, pf] = rates12(use12, put12, touch12), t = tally12, yy = y + 140; [['押せるものを、押した', t.on ? t.hit / t.on : 0, ph, LEAF], ['押せないものを、押した', t.off ? t.bad / t.off : 0, pf, ENJI]].forEach(([s, v, p, c], k) => { let Y = yy + k * 56; say(s, x + 16, Y, c, 14); say(fmtN(100 * v, 0) + ' %', x + w - 16, Y, INK, 16, RIGHT); hbar(x + 16, Y + 10, w - 32, 13, v, c); stroke(...INK); strokeWeight(3); let X = x + 16 + (w - 32) * p; line(X, Y + 6, X, Y + 27); }); let d = ph - pf; say('手がかりの役立ち（差）　' + (d >= 0 ? '+' : '') + fmtN(100 * d, 0) + ' ポイント', x + 16, yy + 124, d > 0.05 ? LEAF : ENJI, 15); say('たての線 = 模型から計算した値', x + 16, yy + 146, DIMC, 12);
  yy = y + 330; stroke(...LINEC); strokeWeight(1); line(x + 16, yy - 22, x + w - 16, yy - 22); say('記録だけから、重みを取りもどす', x + 16, yy, INK, 15); let L = w - 150, X = (v) => x + 110 + (L * clampv(v, 0, 2.6)) / 2.6; CUE12.forEach((s, c) => { let Y = yy + 30 + c * 26, v = fit12[c + 1]; say(s, x + 102, Y, INK, 13, RIGHT); hbar(x + 110, Y - 10, L, 11, v / 2.6, AIZOME); stroke(...ENJI); strokeWeight(3); line(X(WT12[c]), Y - 14, X(WT12[c]), Y + 5); say(fmtN(v, 1), x + w - 12, Y, INK, 13, RIGHT); }); say('青 = 合成の 3520 回から推定　赤 = 植えた重み', x + 16, yy + 138, DIMC, 12);
  sayBox(touch12 ? 'タッチ画面では、指が近づいてもカーソルも動きも出ない。止まった見た目だけで伝わるように。' : put12 === 1 ? '見た目が約束したことと、本当にできることが逆。' : put12 === 2 ? 'かざりとして使うと、手がかりは意味をなくす。' : use12.every((u) => !u) ? '手がかりが何もない。文字だけでは、押せるかどうかわからない。' : '見た目の約束と、できることをそろえる。', x + 16, y + h - 58, w - 32, INK, 14);
}
function mousePressed() { let i = rect12.findIndex((r) => inBox(mouseX, mouseY, r)); if (i >= 0) mine12 = '「' + PART12[i][0] + '」は、' + (PART12[i][1] ? '押せる部品でした' : '押しても何も起きない部品でした'); return false; }
function keyPressed() {
  if (commonKey('affordance', restart12)) return false;
  if (key >= '1' && key <= '4') use12[+key - 1] = !use12[+key - 1]; else if (key === 'x' || key === 'X') put12 = (put12 + 1) % 3; else if (key === 't' || key === 'T') touch12 = !touch12; else return false;
  autoOn = false; clean12(); return false;
}

// やってみよう
// 1. 手がかりを 1 つだけ残すなら、どれ？ 右の「差」がいちばん大きいのは？
// 2. T でタッチ画面にすると、3 と 4 はどうなる？ 何で補う？
// 3. X で逆につけよう。何もつけないときより悪い？
// 4. いま見ている画面で、押せるのに押せそうに見えないものを 1 つさがそう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = [true, true, true, true], no = [false, false, false, false], mono = true; for (let m = 0; m < 16; m++) for (let c = 0; c < 4; c++) if (!((m >> c) & 1)) { let q = [0, 1, 2, 3].map((k) => (m >> k) & 1), r = q.slice(); r[c] = 1; if (!(press12(r, WT12) > press12(q, WT12))) mono = false; }
  check('手がかりが増えると、押す確率はいつも上がる', mono); let a = rates12(all, 0, false), b = rates12(all, 1, false), z = rates12(no, 0, false); check('正しくつけると差はプラス、逆につけるとちょうど符号が逆', a[0] - a[1] > 0.5 && near(a[0] - a[1], -(b[0] - b[1]), 1e-12)); check('手がかりなしでは、押せるものと押せないものの区別がつかない（差 0）', near(z[0], z[1], 1e-12));
  let t = rates12(all, 0, true), u = rates12([true, true, false, false], 0, false); check('タッチ画面は、カーソルと動きを切ったのと同じ', near(t[0], u[0], 1e-12) && near(t[1], u[1], 1e-12) && t[0] < a[0]); let mx = rates12(all, 2, false); check('まちまちにつけた手がかりは、正しくつけたときより役に立たない', Math.abs(mx[0] - mx[1]) < 0.3 * (a[0] - a[1]) && rangeN(4).every((c) => sumOf(rangeN(6).map((i) => cues12(i, all, 2, false)[c])) === 3));
  fit12 = learn12(3, 220, WT12); check('合成の記録から、4 つの重みがもどる（± 0.35）', WT12.every((v, c) => near(fit12[c + 1], v, 0.35)) && near(fit12[0], BIAS12, 0.35)); let n = learn12(4, 220, [0, 2, 0, 0]); check('効かない手がかりの重みは、ほぼ 0 と出る', [1, 3, 4].every((i) => Math.abs(n[i]) < 0.35) && n[2] > 1.5); reportSelfTest();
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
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
