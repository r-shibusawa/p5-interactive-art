// ============================================
// 04 どちらがいい？を選んで聞く ─ ロボットが 2 つのあいさつを見せて「どちらがいい？」と聞く。でたらめに 2 つ選ぶより、「答えを聞くと、いちばんよく分かる 2 つ」を選んだほうが早い。
// 望みは輪の上の 1 つの向き（大きく／小さく、速く／ゆっくり）。1 つの質問は、輪を A がいい側と B がいい側に分ける線になる。
// 「まっぷたつ」は確からしさを半分に分ける質問、「情報量」は平均でへるあいまいさ（ビット）がいちばん多い質問。同じあいさつ 2 つも、答えは半々。でも、聞いても何も分からない。
// 1〜3 質問の選び方　D 同じ動きも候補に　← → 自分で答える（A か B）　N 別の先生　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const EASE04 = 4;                        // ★ 答えのはっきりさ（大きいほど、迷わない）
const WAY04 = ['でたらめ', 'まっぷたつ', '情報量'], TONE04 = [[250, 172, 140], [252, 222, 120], [172, 226, 160]], ASKS04 = 12, FOLK04 = 40;
const MOVES04 = Array.from({ length: 24 }, (_, i) => { let r = [0.4, 0.7, 1][i % 3], a = (Math.floor(i / 3) * Math.PI) / 4; return [r * Math.cos(a), r * Math.sin(a)]; });   // 候補の動き（大きさ、速さ）24 個
let way04 = 2, twin04 = false, seed04 = 1, truth04 = 0, p04 = null, pair04 = null, own04 = false, asked04 = 0, clock04 = 0, race04 = null, tab04 = null, said04 = -1, worth04 = [0, 0];

function setup() { createCanvas(windowWidth, windowHeight); tab04 = makeTab04(EASE04); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { way04 = 2; twin04 = false; seed04 = 1; own04 = false; race04 = newRace04(); begin04(); }
function begin04() { seedRng(seed04 * 97 + 3); truth04 = 2 * Math.PI * rnd(); p04 = flatRing(); asked04 = 0; ask04(); }
function ask04() { pair04 = choose04(p04, way04, tab04, twin04); worth04 = [half04(p04, pair04), info04(p04, pair04)]; said04 = -1; clock04 = 0; }
function hear04(o) { said04 = o; p04 = bayes(p04, pair04.like.map((v) => (o ? 1 - v : v))); asked04++; }

// ---- 質問の表：動きの組ごとに、「A がいい」と答える確率（望みの向きごと）と、そのときの迷い（ビット）
function bit04(v) { return v <= 0 || v >= 1 ? 0 : -v * Math.log2(v) - (1 - v) * Math.log2(1 - v); }
function makeTab04(ease) { let T = []; for (let i = 0; i < 24; i++) for (let j = i; j < 24; j++) { let d = [MOVES04[i][0] - MOVES04[j][0], MOVES04[i][1] - MOVES04[j][1]], like = RDIR.map((w) => sigm(ease * (w[0] * d[0] + w[1] * d[1]))); T.push({ i, j, twin: i === j, like, fog: like.map(bit04) }); } return T; }
function half04(p, q) { let s = 0; for (let k = 0; k < RINGN; k++) s += p[k] * q.like[k]; return 2 * Math.min(s, 1 - s); }   // どれだけ半々に近いか（1 = ちょうど半分）
function info04(p, q) { let s = 0, f = 0; for (let k = 0; k < RINGN; k++) { s += p[k] * q.like[k]; f += p[k] * q.fog[k]; } return bit04(s) - f; }   // 平均でへるあいまいさ = 答えの読めなさ − 本人の迷い
function choose04(p, way, T, twin) { let L = twin ? T : T.filter((q) => !q.twin); if (way === 0) return L[rndInt(L.length)]; let b = -1, s = null; for (let q of L) { let v = way === 1 ? half04(p, q) : info04(p, q); if (v > b + 1e-12) { b = v; s = q; } } return s; }
function reply04(q, way) { return rnd() < q.like[Math.round((way / 2 / Math.PI) * RINGN) % RINGN] ? 0 : 1; }
function session04(way, T, n, twin) { let t = 2 * Math.PI * rnd(), p = flatRing(), e = [Math.PI / 2]; for (let k = 0; k < n; k++) { let q = choose04(p, way, T, twin), o = reply04(q, t); p = bayes(p, q.like.map((v) => (o ? 1 - v : v))); e.push(turnGap(ringWay(p), t)); } return e; }   // 1 人の先生に n 回聞く。返り値 = 向きのずれ
function newRace04() { return { n: 0, sum: [0, 1, 2].map(() => new Array(ASKS04 + 1).fill(0)) }; }
function run04(R) { for (let m of [0, 1, 2]) { rngPush(9000 + R.n); session04(m, tab04, ASKS04, twin04).forEach((v, k) => (R.sum[m][k] += v)); rngPop(); } R.n++; }   // 同じ先生に、3 通りで

function draw() {
  let dt = frameSec(); clock04 += dt; if (race04.n < FOLK04) run04(race04); if (!own04) { if (said04 < 0 && clock04 > 1.9) hear04(reply04(pair04, truth04)); if (clock04 > 3.1) { if (asked04 >= ASKS04) { seed04++; if (autoOn) way04 = (way04 + 1) % 3; begin04(); } else ask04(); } } else if (said04 >= 0 && clock04 > 0.5) ask04();
  roomBg(); hudTitle('どちらがいい？を選んで聞く', '1〜3 質問の選び方　D 同じ動きも候補に　← → 自分で答える（A か B）　N 別の先生　A 自動　R はじめから　S 画像を保存'); drawChips(WAY04, way04, 30, 84); if (twin04) say('同じ動き 2 つも、候補に入れている（D）', 330, 103, CLAYD, 14);
  let w = width - 60, h = height - 164, wl = w * 0.54; stage04(30, 122, wl, h); graph04(30 + wl + 16, 122, w - wl - 16, h); say(own04 ? '← と → の答えは、あなたの記録。保存も送信もしない' : '先生は合成。答えのはっきりさは、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function wave04(x, y, s, f, t) { let big = 0.3 + 0.42 * (f[0] + 1), hz = 0.45 + 0.65 * (f[1] + 1), q = Math.sin(2 * Math.PI * hz * t); clayBot(x, y, s, { r: 1.15 + big * q * 0.85, l: 1.15 - big * q * 0.85, tilt: 0.07 * big * q, look: q * 0.5 }); }   // あいさつ：手をふる大きさと速さ
function word04(f) { return (f[0] > 0.2 ? '大きく' : f[0] < -0.2 ? '小さく' : 'ふつうの大きさで') + '・' + (f[1] > 0.2 ? '速く' : f[1] < -0.2 ? 'ゆっくり' : 'ふつうの速さで'); }
function stage04(x, y, w, h) {
  sheet(x, y, w, h); let hs = h * 0.6, t = clock04 + 0.2; for (let o of [0, 1]) { let cx = x + w * (o ? 0.73 : 0.27), f = MOVES04[o ? pair04.j : pair04.i], on = said04 === o; noStroke(); fill(...(on ? [255, 236, 190] : [246, 238, 220])); rect(cx - w * 0.21, y + 20, w * 0.42, hs - 20, 14); fill(...DESK); ellipse(cx, y + hs - 48, w * 0.34, 44); fill(...DESKD); ellipse(cx, y + hs - 43, w * 0.3, 34); wave04(cx, y + hs - 54, hs * 0.6, f, t); say(o ? 'B' : 'A', cx - w * 0.17, y + 54, o ? COBD : CLAYD, 28); say(word04(f), cx, y + hs - 3, DIMC, 13, CENTER); if (on) { noStroke(); fill(...MUST); starAt(cx + w * 0.16, y + 46, 16); } }
  let by = y + h - 26, s = h * 0.27; clayMan(x + w * 0.5, by, s, NENDO[0], { l: said04 === 0 ? 1.4 : 0.3, r: said04 === 1 ? 1.4 : 0.3 }); bubble(said04 < 0 ? (own04 ? '← で A、→ で B' : 'うーん…') : (said04 ? 'B' : 'A') + ' がいい', x + w * 0.5, by - s * 0.95, INK, PAPER, 16); say(own04 ? 'あなたに聞いています' : '先生 ' + seed04, x + 18, y + h - 42, INK, 15); say((asked04 + (said04 < 0 ? 1 : 0)) + ' 問目', x + 18, y + h - 20, DIMC, 14); say('ロボットの見積もり', x + w - 18, y + h - 42, DIMC, 13, RIGHT); let m = ringMean(p04); say(Math.hypot(...m) < 0.25 ? 'まだ分からない' : word04(m), x + w - 18, y + h - 20, COBD, 15, RIGHT);
}
function graph04(x, y, w, h) {
  board(x, y, w, h, '望みの輪と、いまの質問が分ける線'); let r = Math.min(w * 0.145, h * 0.15), cx = x + w * 0.35, cy = y + 62 + r * 1.55, a = MOVES04[pair04.i], b = MOVES04[pair04.j], d = [a[0] - b[0], a[1] - b[1]], L = Math.hypot(...d); if (L > 1e-9) { let n = [-d[1] / L, d[0] / L]; dashLine(cx - n[0] * r * 1.6, cy + n[1] * r * 1.6, cx + n[0] * r * 1.6, cy - n[1] * r * 1.6, CHY, 2, [8, 6]); say('A がいい', cx + (d[0] / L) * r * 0.55, cy - (d[1] / L) * r * 0.55 + 5, CHR, 13, CENTER); say('B がいい', cx - (d[0] / L) * r * 0.55, cy + (d[1] / L) * r * 0.55 + 5, CHB, 13, CENTER); }
  drawRing(cx, cy, r, p04, CHG, own04 ? null : truth04, true); say('速く', cx, cy - r * 1.64, CHALKD, 13, CENTER); say('ゆっくり', cx, cy + r * 1.78, CHALKD, 13, CENTER); say('大きく', cx + r * 1.66, cy + 5, CHALKD, 13); say('小さく', cx - r * 1.66, cy + 5, CHALKD, 13, RIGHT);
  let X = x + w * 0.7, W = w * 0.26; say('この質問の値打ち', X, y + 72, CHALK, 14); say('半々の度合い', X, y + 98, CHALKD, 13); say(fmtN(worth04[0]), X + W, y + 98, CHY, 14, RIGHT); hbar(X, y + 104, W, 8, worth04[0], CHY, BOARDL); say('情報量（ビット）', X, y + 136, CHALKD, 13); say(fmtN(worth04[1]), X + W, y + 136, CHG, 14, RIGHT); hbar(X, y + 142, W, 8, worth04[1], CHG, BOARDL); if (pair04.twin) sayBox('同じ動き 2 つ！ 半々だけれど、何も分からない。', X, y + 176, W, CHR, 13);
  let gy = cy + r * 1.8 + 66, g = { x: x + 54, y: gy, w: w - 80, h: y + h - 86 - gy, x0: 0, x1: ASKS04, y0: 0, y1: 90 }; plotAxes(g, '聞いた回数 →', '向きのずれの平均（度）　先生 ' + race04.n + ' 人', [0, 3, 6, 9, 12], [0, 30, 60, 90]); for (let m of [0, 1, 2]) drawCurve(g, race04.sum[m].map((v) => ((v / Math.max(1, race04.n)) * 180) / Math.PI), TONE04[m], m === way04 ? 4 : 2); let lx = x + 24; WAY04.forEach((s, m) => { stroke(...TONE04[m]); strokeWeight(4); line(lx, y + h - 26, lx + 18, y + h - 26); say(s, lx + 25, y + h - 21, CHALK, 13); lx += w * 0.3; });
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way04 = c; autoOn = false; begin04(); } return false; }
function keyPressed() {
  if (commonKey('ask-which', restart04)) { if (autoOn && own04) { own04 = false; begin04(); } return false; } if (key >= '1' && key <= '3') { way04 = +key - 1; begin04(); } else if (key === 'd' || key === 'D') { twin04 = !twin04; race04 = newRace04(); begin04(); } else if (key === 'n' || key === 'N') { seed04++; begin04(); } else if (key === LEFT_ARROW || key === RIGHT_ARROW) { if (!own04) { own04 = true; begin04(); } else if (said04 < 0) { hear04(key === LEFT_ARROW ? 0 : 1); clock04 = 0; } } else return false; autoOn = false; return false;
}

// やってみよう
// 1. ← → で、自分の好みを 8 問で教えよう。ロボットの見積もりは合っている？
// 2. D を押してから 2（まっぷたつ）。どんな質問ばかりになる？
// 3. 黄色の線は、どんな所を通る？ 分かっている所？ 分かっていない所？
// 4. 110 の「次の一問」は点の上の好み。ここは「動きの特徴の重み」。似ている所は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let T = tab04 || makeTab04(EASE04), flat = flatRing(), pk = bayes(bayes(flat, T[40].like), T[200].like), slow = (p, q) => { let a = sumOf(p.map((v, k) => v * q.like[k])); return bitsOf(p) - a * bitsOf(bayes(p, q.like)) - (1 - a) * bitsOf(bayes(p, q.like.map((v) => 1 - v))); };
  check('情報量の速い式は、「答えごとに輪を直して、へったビットを平均する」計算と同じ', [flat, pk].every((p) => T.every((q, k) => k % 7 || near(info04(p, q), slow(p, q), 1e-9)))); let best = choose04(pk, 2, T, true); check('えらんだ質問は、300 組を全部調べた中でいちばん（同じ動きの組も入れて）', T.length === 300 && T.every((q) => slow(pk, q) <= info04(pk, best) + 1e-9));
  let av = meanOf(T.filter((q) => !q.twin).map((q) => info04(pk, q))); check('でたらめな質問の平均より、1.4 倍以上よく分かる', info04(pk, best) > 1.4 * av); check('同じ動き 2 つは、ちょうど半々なのに、情報量は 0', T.filter((q) => q.twin).every((q) => near(half04(pk, q), 1, 1e-9) && near(info04(pk, q), 0, 1e-9))); check('だから、同じ動きも候補に入れると、「まっぷたつ」は情報量 0 の質問で満点になる', near(half04(pk, choose04(pk, 1, T, true)), 1, 0.02) && T.every((q) => half04(pk, q) <= 1 + 1e-12) && !best.twin);
  let M = [0, 2].map((m) => { seedRng(77); let s = 0; for (let k = 0; k < 60; k++) s += session04(m, T, 8, false)[8]; return s / 60; }); check('8 問のあとの向きのずれは、えらんで聞くほうが小さい（合成の先生 60 人の平均）', M[1] < M[0] * 0.85 && M[1] < 0.35);
  check('どの質問も、答えの確率は 0〜1。A と B を入れかえると 1 から引いた数', T.every((q) => q.like.every((v, k) => v > 0 && v < 1 && near(v + q.like[(k + RINGN / 2) % RINGN], 1, 1e-9)))); let Z = makeTab04(0); check('はっきりさ 0（まったくの気まぐれ）なら、どの質問の情報量も 0', Z.every((q) => near(info04(flat, q), 0, 1e-9))); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
