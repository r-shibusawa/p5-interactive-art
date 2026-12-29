// ============================================
// 04 木目と織り ─ 規則だけだと、機械のように見える。ゆらぎだけだと、もようにならない。まぜる割合を変えてみる。
//   木目：年輪 = 木の芯からの距離 r を、間隔 d で割った余り。板は芯からななめに切るので、山形の「板目」が出る
//   織り：たて糸 i とよこ糸 j のどちらが上かを、割り算の余りで決める（平織り・綾織り・朱子織り）
// ゆらぎは、年輪の間隔と曲がり、糸の太さ・位置・色のばらつき。どちらが上かの規則そのものは、ゆらがせない。
// 1〜3 織り方　← → ゆらぎの割合　↑↓ 年輪の間隔　N 別の木と糸　A 自動　R はじめから　S 画像を保存
// ============================================

const WEAVE04 = [['平織り', 2, 1, '1 本おきに上と下'], ['綾織り', 4, 1, '2 本上・2 本下を、1 本ずつずらす'], ['朱子織り', 5, 2, '5 本に 1 回だけ下。となりは 2 本ずらす']];   // [名前, くり返しの本数, ずらす本数, 説明]
const WW04 = 200, WH04 = 260, TH04 = 11, NT04 = 26, CN04 = TH04 * NT04;     // 板の画素、糸の太さ [画素]、糸の本数
const PITH04 = 34, TILT04 = 0.16;        // ★ 切り口から芯までの深さ、板の傾き
let kind04 = 0, amt04 = 0.35, ring04 = 11, seed04 = 3, clock04 = 0, wood04, cloth04, dirty04 = 0, num04 = {}, last04 = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); wood04 = makeBuf(WW04, WH04); cloth04 = makeBuf(CN04, CN04); restart04();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { kind04 = 0; amt04 = 0.35; ring04 = 11; seed04 = 3; clock04 = 0; dirty04 = 3; }
function overW04(k, i, j) { let n = WEAVE04[k][1], s = WEAVE04[k][2], q = (((i - s * j) % n) + n) % n; return k === 0 ? q === 0 : k === 1 ? q < 2 : q !== 0; }   // たて糸 i が、よこ糸 j の上に出るか
function ringPhase04(x, y, d, q, s) {    // 年輪の番号（整数の所が年輪の境目）。x は板の幅、y は長さの向き [画素]
  let bend = q * 26 * (vnoise(x / 70, y / 150, s) - 0.5) + q * 9 * (vnoise(x / 22, y / 60, s + 1) - 0.5), dep = PITH04 * 0.2 + TILT04 * y, r = Math.hypot(x + bend * 0.6, dep) + bend, p = r / d; return p + q * 1.1 * (vnoise(p * 0.6, 7.5, s + 2) - 0.5);   // 最後の項：年ごとの育ち方のちがい
}
function woodV04(p) { let f = p - Math.floor(p); return 1 - 0.75 * Math.pow(f, 2.4) * (f < 0.93 ? 1 : (1 - f) / 0.07); }   // 春はうすく、夏の終わりへ濃く、つぎの年輪でぱっともどる
function thread04(s, q) {                // 糸ごとの太さ・ずれ・濃さ（ゆらぎの割合 q）
  rngPush(s * 77 + 5); let a = []; for (let k = 0; k < 2 * NT04; k++) a.push({ w: 1 + q * 0.32 * clampv(randn(), -1.6, 1.6), o: q * 1.7 * clampv(randn(), -1.6, 1.6), c: 1 + q * 0.2 * clampv(randn(), -2, 2) }); rngPop(); return a;
}
function clothV04(k, q, s) {             // 織りの明るさの板と、どちらの糸が見えるか（0 たて、1 よこ、2 すきま）
  let L = new Float64Array(CN04 * CN04), W = new Uint8Array(CN04 * CN04), T = thread04(s, q), h = TH04 / 2;
  for (let y = 0; y < CN04; y++) for (let x = 0; x < CN04; x++) {
    let i = Math.floor(x / TH04), j = Math.floor(y / TH04), a = T[i], b = T[NT04 + j], u = (x + 0.5 - (i + 0.5) * TH04 - a.o) / (h * 0.94 * a.w), v = (y + 0.5 - (j + 0.5) * TH04 - b.o) / (h * 0.94 * b.w), inA = Math.abs(u) < 1, inB = Math.abs(v) < 1, up = overW04(k, i, j), who = up ? (inA ? 0 : inB ? 1 : 2) : inB ? 1 : inA ? 0 : 2, o = y * CN04 + x; W[o] = who; if (who === 2) { L[o] = 0.06; continue; }
    let c = who ? v : u, al = who ? (x + 0.5) / TH04 - i - 0.5 : (y + 0.5) / TH04 - j - 0.5, same = who ? !overW04(k, i + (al > 0 ? 1 : -1), j) : overW04(k, i, j + (al > 0 ? 1 : -1)), on = who ? !up : up, bow = on ? (same ? 1 : 1 - 1.5 * al * al) : 0.45, fib = 0.05 * Math.sin((who ? x * 0.9 + y * 2.2 : y * 0.9 + x * 2.2));
    L[o] = Math.max(0.05, Math.sqrt(1 - 0.8 * c * c) * bow * (who ? b.c : a.c) * (0.95 + fib) + q * 0.1 * (latt(x, y, s) - 0.5));
  } return { L, W };
}
function repeatCorr04(L, k) { let n = WEAVE04[k][1] * TH04, a = [], b = []; for (let y = 0; y < CN04; y += 2) for (let x = 0; x + n < CN04; x += 2) { a.push(L[y * CN04 + x]); b.push(L[y * CN04 + x + n]); } return corrOf(a, b); }   // 1 回分のくり返しだけ横にずらして、似ている度合い
function ringGaps04(d, q, s) { let y = WH04 * 0.9, g = [], last = null, f0 = Math.floor(ringPhase04(0, y, d, q, s)); for (let x = 0; x < 420; x += 0.1) { let f = Math.floor(ringPhase04(x, y, d, q, s)); if (f > f0) { let r = Math.hypot(x, PITH04 * 0.2 + TILT04 * y); if (last !== null) g.push(r - last); last = r; f0 = f; } } return g; }   // 年輪の境目を外へ数えて、となりとの間隔をはかる
function remake04() {
  let q = amt04; for (let y = 0, o = 0; y < WH04; y++) for (let x = 0; x < WW04; x++, o++) { let xx = x - WW04 * 0.46, p = ringPhase04(xx, y, ring04, q, seed04), v = woodV04(p), g = 1 - q * 0.22 * Math.pow(vnoise(x * 1.1, y / 26, seed04 + 9), 3) - q * 0.12 * (vnoise(x / 30, y / 90, seed04 + 8) - 0.5); setPix(wood04, o, (0.2 + 0.55 * v) * g, (0.075 + 0.34 * v) * g, (0.025 + 0.15 * v) * g); }
  let c = clothV04(kind04, q, seed04), A = [0.13, 0.32, 0.4], B = [0.82, 0.76, 0.64]; for (let o = 0; o < CN04 * CN04; o++) { let k = c.W[o] === 1 ? B : c.W[o] === 0 ? A : [0.2, 0.18, 0.15]; setPix(cloth04, o, k[0] * c.L[o], k[1] * c.L[o], k[2] * c.L[o]); }
  let gp = ringGaps04(ring04, q, seed04), mg = meanOf(gp); num04 = { rep: repeatCorr04(c.L, kind04), gap: mg, cv: Math.sqrt(varOf(gp)) / (mg || 1), gp };
}

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock04 += dt; let q = Math.round((0.5 - 0.5 * Math.cos((2 * Math.PI * (clock04 + 1.8)) / 9)) * 16) / 16, k = Math.floor((clock04 + 1.8) / 9) % 3; if (Math.abs(q - amt04) > 1e-9 || k !== kind04) { amt04 = q; kind04 = k; dirty04 = 1; } }
  if (dirty04) { dirty04 = 0; remake04(); }
  hudTitle('木目と織り：規則と、ゆらぎをまぜる', '1〜3 織り方（' + WEAVE04[kind04][0] + '）　← → ゆらぎの割合 ' + fmtN(amt04, 2) + '　↑↓ 年輪の間隔 ' + ring04 + '　N 別の木と糸　A 自動　R はじめから　S 画像を保存');
  let h = height - 330, w = Math.min(h * 1.0, width * 0.36), y0 = 98; showBuf(wood04, 30, y0, w, h, false, 10); say('木目（芯からななめに切った板）', 30, y0 + h + 24, INK, 16);
  let cs = Math.min(h, width * 0.38), cx = 30 + w + 28; showBuf(cloth04, cx, y0, cs, cs, false, 10); say(WEAVE04[kind04][0] + '：' + WEAVE04[kind04][3], cx, y0 + h + 24, INK, 16);
  // ---- 右：組織図（どちらの糸が上か）
  let gx = cx + cs + 32, gw = width - gx - 34, n = 10, c = Math.min(gw / n, 26); say('規則の図（青 = たて糸が上）', gx, y0 + 10, INK, 14); let rep = WEAVE04[kind04][1]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { noStroke(); fill(...(overW04(kind04, i, j) ? DEEPG : [226, 214, 190])); rect(gx + i * c, y0 + 22 + j * c, c - 1.5, c - 1.5, 2); } noFill(); stroke(...TERRA); strokeWeight(3); rect(gx - 1, y0 + 21, rep * c, rep * c, 3); say('赤わく = くり返しの 1 回分（' + rep + ' 本）', gx, y0 + 22 + n * c + 22, TERRA, 13);
  sayBox('ゆらぎを 1 にしても、この図は変わらない。変わるのは糸のほう', gx, y0 + 22 + n * c + 48, gw, DIMC, 13);
  // ---- 下：ゆらぎの棒と、はかった数
  let y1 = y0 + h + 66, bw = width - 60; say('機械のよう', 30, y1 + 5, DIMC, 14); say('ばらばら', width - 30, y1 + 5, DIMC, 14, RIGHT); noStroke(); for (let i = 0; i < 60; i++) { fill(...mixCol(DEEPG, TERRA, i / 59)); rect(120 + ((bw - 190) * i) / 60, y1 - 4, (bw - 190) / 60 + 1, 8); } fill(...INK); circle(120 + (bw - 190) * amt04, y1, 20);
  let y2 = y1 + 44, half = (width - 90) / 2; say('年輪の間隔：平均 ' + fmtN(num04.gap, 1) + '（決めた値 ' + ring04 + '）、ばらつき ' + fmtN(100 * num04.cv, 0) + ' %', 30, y2, INK, 15); let bx = 30; for (let g of num04.gp.slice(0, 16)) { let ww = (g / ring04) * ((half - 10) / 17); if (bx + ww > 30 + half) break; noStroke(); fill(...mixCol([226, 190, 140], TERRA, clampv(Math.abs(g / ring04 - 1) * 2, 0, 1))); rect(bx, y2 + 14, ww - 2, 26, 3); bx += ww; } say('箱の幅 = 年輪 1 本ずつの間隔（内 → 外）', 30, y2 + 60, DIMC, 13);
  let rx = 60 + half; say('織り：1 回分ずらしたときの似ている度合い ' + fmtN(num04.rep, 2), rx, y2, INK, 15); hbar(rx, y2 + 18, half, 16, num04.rep, DEEPG); say('1 = ぴったり同じ。ゆらぎがふえると下がる', rx, y2 + 60, DIMC, 13); say('自然に見える割合は、人や使い道でちがう。あなたの答えは？', 30, y2 + 88, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { autoOn = false; kind04 = (kind04 + 1) % 3; dirty04 = 1; return false; }
function keyPressed() {
  if (commonKey('wood_and_weave', restart04)) return false;
  if (key >= '1' && key <= '3') kind04 = +key - 1; else if (key === LEFT_ARROW) amt04 = Math.max(0, amt04 - 0.05); else if (key === RIGHT_ARROW) amt04 = Math.min(1, amt04 + 0.05); else if (key === UP_ARROW) ring04 = Math.min(24, ring04 + 1); else if (key === DOWN_ARROW) ring04 = Math.max(6, ring04 - 1); else if (key === 'n' || key === 'N') seed04 = (seed04 % 99) + 1; else return false;
  autoOn = false; dirty04 = 1; return false;
}

// やってみよう
// 1. ゆらぎ 0 と 0.3 と 1。「本物の木」「本物の布」に見えるのは？　木と布で、ちょうどよい割合は同じ？
// 2. 身のまわりの布をさがして、平織り・綾織り・朱子織りのどれかを見分けよう（ジーンズは？　シャツは？）
// 3. 朱子織りは、たて糸がたくさん表に出る。つやが出やすいのはどれ？　理由も考えよう
// 4. ★ WEAVE04 の朱子織りを [8, 3] に変えるとどうなる？　[4, 2] では何がまずい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let rep = true, bal = true; WEAVE04.forEach(([, n], k) => { for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) if (overW04(k, i, j) !== overW04(k, i + n, j) || overW04(k, i, j) !== overW04(k, i, j + n)) rep = false; let want = [1, 2, 4][k]; for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = 0; j < n; j++) { a += overW04(k, i, j) ? 1 : 0; b += overW04(k, j, i) ? 1 : 0; } if (a !== want || b !== want) bal = false; } });
  check('3 つの織りは、たても横も、決めた本数でぴったりくり返す', rep); check('くり返し 1 回の中で、上に出る回数は、どの糸も同じ（1・2・4 回）', bal);
  let pl = true, sa = true; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { if (overW04(0, i, j) === overW04(0, i + 1, j) || overW04(0, i, j) === overW04(0, i, j + 1)) pl = false; if (!overW04(2, i, j) && (!overW04(2, i + 1, j) || !overW04(2, i, j + 1) || !overW04(2, i + 1, j + 1) || !overW04(2, i + 1, j - 1))) sa = false; } check('平織りは、となりが必ず逆。朱子織りの下になる点は、となりにもななめにも並ばない', pl && sa);
  let g = ringGaps04(11, 0, 3), g2 = ringGaps04(17, 0, 3); check('ゆらぎ 0 の年輪は、決めた間隔どおり（11 と 17）', g.length > 10 && g.every((v) => near(v, 11, 0.25)) && g2.length > 8 && g2.every((v) => near(v, 17, 0.25)));
  let cv = [0.2, 0.5, 1].map((q) => meanOf([3, 4, 5, 6].map((s) => { let a = ringGaps04(11, q, s); return Math.sqrt(varOf(a)) / meanOf(a); }))); check('ゆらぎをふやすほど、年輪の間隔がばらつく', cv[0] > 0.01 && cv[0] < cv[1] && cv[1] < cv[2]);
  let r = [0, 0.4, 1].map((q) => repeatCorr04(clothV04(1, q, 3).L, 1)); check('織りの似ている度合い：ゆらぎ 0 で 0.95 以上、ふやすほど下がる', r[0] > 0.95 && r[0] > r[1] && r[1] > r[2]);
  let k0 = clothV04(0, 0.5, 3).L, k1 = clothV04(0, 0.5, 3).L; check('同じ種なら同じ布、ちがう種ならちがう布', intHash([k0]) === intHash([k1]) && intHash([k0]) !== intHash([clothV04(0, 0.5, 4).L]));
  reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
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
// ---- 統計の小さな道具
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function skewOf(a) { let m = meanOf(a), v = 0, t = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - m; v += d * d; t += d * d * d; } v /= a.length; t /= a.length; return v > 1e-18 ? t / Math.pow(v, 1.5) : 0; }   // ゆがみ（歪度）：右に長いすそなら ＋
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- なめらかな乱数の地図（格子点の乱数を、なめらかにつなぐ。値は 0〜1）
function latt(i, j, s) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); let a = latt(i, j, s), b = latt(i + 1, j, s), c = latt(i, j + 1, s), d = latt(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
