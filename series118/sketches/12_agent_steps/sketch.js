// ============================================
// 12 何手まで任せる？ ─ 1 手ずつは 95 % うまくいくしくみでも、24 手つづけて全部うまくいくのは 3 割もない。どこで人が確かめるとよい？
// この教材で決めた模型：1 手は時間 1、成功は確率 p（1 手ずつ独立）。まちがいは、その場ではわからず、確かめたときに見つかる。確かめる手間は c で、かならず見つかる。まちがいがあれば、前の確かめの場所までもどってやり直す。
// k 手ごとに確かめると、1 区間の時間の期待値は (k + c) ÷ p^k。短すぎると確かめてばかり、長すぎるとやり直しばかり。まん中に、ちょうどよい間隔がある。
// ← → 確かめる間隔 k　↑↓ 1 手の成功率 p　Z X 確かめる手間 c　B いちばんよい k に　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const STEPS12 = 24, P12 = [0.8, 0.85, 0.9, 0.93, 0.95, 0.97, 0.98, 0.99];   // ★ 仕事の長さと、選べる成功率
let k12 = 24, ip12 = 4, c12 = 2, clock12 = 0, walk12 = null, done12 = [], seen12 = {};

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { k12 = 24; ip12 = 4; c12 = 2; clock12 = 0; fresh12(); }
function fresh12() { seedRng(1200 + k12 * 7 + ip12 * 101 + c12); done12 = []; for (let i = 0; i < 40; i++) done12.push(run12(P12[ip12], c12, blocks12(STEPS12, k12)).time); walk12 = start12(); }

// ---- 式の答え
function cost12(k, p, c) { return (k + c) / Math.pow(p, k); }          // k 手の区間を終えるまでの時間の期待値
function bestK12(p, c) { let q = -Math.log(p); return q > 0 ? (-c + Math.sqrt(c * c + (4 * c) / q)) / 2 : Infinity; }   // (k + c) / (k·p^k) を最小にする k（小数のまま）
function blocks12(n, k) { let b = []; for (let r = n; r > 0; r -= k) b.push(Math.min(k, r)); return b; }   // n 手を k 手ずつに切る（最後ははんぱ）
function total12(b, p, c) { return sumOf(b.map((k) => cost12(k, p, c))); }
function plan12(n, p, c) {               // どこで切るかを、短い仕事から順に全部調べる（動的計画法）
  let D = [0], cut = [0]; for (let m = 1; m <= n; m++) { D[m] = Infinity; for (let k = 1; k <= m; k++) { let v = D[m - k] + cost12(k, p, c); if (v < D[m] - 1e-12) { D[m] = v; cut[m] = k; } } } let b = []; for (let m = n; m > 0; m -= cut[m]) b.push(cut[m]); return { time: D[n], b };
}
// ---- 1 回ぶんの仕事を、くじで進める
function run12(p, c, b) { let t = 0, back = 0; for (let k of b) for (let g = 0; g < 5000; g++) { t += k + c; let ok = true; for (let i = 0; i < k; i++) if (rnd() >= p) ok = false; if (ok) break; back++; } return { time: t, back }; }
function start12() { return { base: 0, at: 0, bad: [], t: 0, mode: 'go', clock: 0, back: 0, wait: 0, trail: [] }; }
function tick12(w, dt) {                 // 画面の中の 1 回。0.16 秒で 1 手
  w.wait -= dt; if (w.wait > 0) return; let end = Math.min(STEPS12, w.base + k12);
  if (w.mode === 'go') { w.t++; let ok = rnd() < P12[ip12]; w.bad[w.at] = !ok; w.at++; w.wait = 0.16; if (w.at >= end) { w.mode = 'check'; w.wait = 0.16 * c12 + 0.3; w.t += c12; } }
  else if (w.mode === 'check') { let hit = false; for (let i = w.base; i < end; i++) if (w.bad[i]) hit = true; if (hit) { w.mode = 'back'; w.wait = 0.6; w.back++; } else { w.base = end; if (end >= STEPS12) { w.mode = 'fin'; w.wait = 1.6; done12.push(w.t); if (done12.length > 200) done12.shift(); } else { w.mode = 'go'; w.wait = 0.16; } } }
  else if (w.mode === 'back') { w.trail.push([w.at, w.base]); if (w.trail.length > 30) w.trail.shift(); for (let i = w.base; i < STEPS12; i++) w.bad[i] = undefined; w.at = w.base; w.mode = 'go'; w.wait = 0.3; } else walk12 = start12();
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock12 += dt; let u = [[24, 4], [1, 4], [5, 4], [5, 7], [13, 7], [2, 1]][Math.floor(clock12 / 9) % 6]; if (u[0] !== k12 || u[1] !== ip12) { k12 = u[0]; ip12 = u[1]; fresh12(); } } tick12(walk12, dt);
  printBg(); hudTitle('何手まで任せる？', '← → 確かめる間隔 k　↑↓ 1 手の成功率 p　Z X 確かめる手間 c　B いちばんよい k に　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; path12(30, 84, lw, h); side12(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function spot12(i, x, y, w, h) {         // i 手目の飛び石の場所（3 段の、折り返す道）
  let r = Math.floor(i / 9), q = (i % 9) / 8; if (r % 2) q = 1 - q; return [x + 60 + q * (w - 120), y + h * (0.27 + r * 0.24) + 12 * Math.sin(i * 1.7)];
}
function path12(x, y, w, h) {
  sheet(x, y, w, h); noStroke(); clipBox(x, y, w, h, 8, () => { fill(...PALB); rect(x, y + 44, w, h - 118); dotFill(x, y + 44, w, h - 118, [150, 178, 222], 1.6, 14); for (let j = 0; j < 26; j++) { noFill(); stroke(255, 255, 255, 150); strokeWeight(2); let wx = x + ((j * 173 + frameCount * 0.3) % (w + 60)) - 30, wy = y + 60 + ((j * 97) % Math.max(1, h - 160)); arc(wx, wy, 26, 8, Math.PI, 2 * Math.PI); } });
  let s = walk12, end = Math.min(STEPS12, s.base + k12); say(STEPS12 + ' 個の飛び石をわたって、荷物をとどける', x + 16, y + 28, INK, 15);
  for (let i = 0; i < STEPS12; i++) { let a = spot12(i, x, y, w, h), b = spot12(i + 1, x, y, w, h); stroke(255, 255, 255, 210); strokeWeight(3); drawingContext.setLineDash([3, 9]); line(a[0], a[1], b[0], b[1]); drawingContext.setLineDash([]); }
  for (let i = 0; i <= STEPS12; i++) {
    let [px, py] = spot12(i, x, y, w, h), flag = i > 0 && (i % k12 === 0 || i === STEPS12), seen = i > 0 && i <= s.at, bad = i > 0 && s.bad[i - 1] && seen, told = bad && (s.mode === 'back' || (s.mode === 'check' && s.wait < 0.3)); noStroke(); fill(60, 80, 120, 60); ellipse(px + 2, py + 6, 58, 25); fill(...(told ? [240, 160, 150] : i <= s.base ? PALO : seen ? [226, 220, 204] : KAMI)); stroke(...(told ? BADC : i <= s.base ? INKO : [170, 160, 150])); strokeWeight(1.5); ellipse(px, py, 58, 25);
    if (told) { stroke(...BADC); strokeWeight(3); line(px - 7, py - 5, px + 7, py + 5); line(px + 7, py - 5, px - 7, py + 5); }
    if (flag) { stroke(...INKM); strokeWeight(2.5); line(px + 17, py, px + 17, py - 34); noStroke(); fill(...(i <= s.base ? INKO : PALO)); triangle(px + 17, py - 34, px + 17, py - 18, px + 38, py - 26); } if (i === 0 || i % 6 === 0) say(i === 0 ? 'はじめ' : i + '', px, py + 30, DIMC, 12, CENTER);
  }
  let [ax, ay] = spot12(s.at, x, y, w, h), hop = s.mode === 'go' ? Math.sin(Math.PI * clampv(s.wait / 0.16, 0, 1)) * 8 : 0; machineMark(ax, ay + 3 - hop, 60); noStroke(); fill(...INKM); rect(ax - 14, ay - 76 - hop, 28, 17, 2);
  let [bx, by] = spot12(end, x, y, w, h); if (s.mode !== 'fin') personMark(bx - 28, by - 4, 46); if (s.mode === 'check') { bubble(clampv(bx - 70, x + 10, x + w - 150), by - 96, 140, 30, PALO, 0); say('確かめています…', clampv(bx, x + 80, x + w - 80), by - 76, INK, 13, CENTER); }
  let msg = s.mode === 'back' ? 'まちがいが見つかった。前の旗までもどる' : s.mode === 'fin' ? 'とどいた！ 時間 ' + s.t : s.mode === 'check' ? '人が確かめる（手間 ' + c12 + '）' : 'しくみが進む。まちがえても、旗に着くまで気づかない'; let yy = y + h - 48; say(msg, x + 16, yy, s.mode === 'back' ? BADC : INK, 15); say('いまの時間 ' + s.t + '　もどった回数 ' + s.back + '　旗 = 確かめる場所（' + k12 + ' 手ごと）', x + 16, yy + 26, DIMC, 13);
}
function side12(x, y, w, h) {
  let p = P12[ip12], e = rangeN(STEPS12).map((i) => total12(blocks12(STEPS12, i + 1), p, c12)), b = argMax(e.map((v) => -v)), top = Math.max(e[0], e[b] * 3) * 1.05; sheet(x, y, w, h, '間隔 k と、終わるまでの時間の期待値');
  let g = { x: x + 48, y: y + 56, w: w - 68, h: h * 0.36, x0: 0, x1: STEPS12, y0: 0, y1: top }; plotAxes(g, '確かめる間隔 k（手）', '', [1, 6, 12, 18, 24], [0, Math.round(top / 3), Math.round((2 * top) / 3)]); clipBox(g.x, g.y, g.w, g.h, 6, () => { drawCurve(g, e, INKB, 3, rangeN(STEPS12).map((i) => i + 1)); drawCurve(g, rangeN(STEPS12).map((i) => ((i + 1 + c12) * STEPS12) / (i + 1)), [160, 178, 212], 1.5, rangeN(STEPS12).map((i) => i + 1)); });
  let X = gX(g, k12), Y = gY(g, e[k12 - 1]), m = meanOf(done12); stroke(...INKO); strokeWeight(1.5); line(X, g.y, X, g.y + g.h); noStroke(); fill(...INKO); ellipse(X, Y, 12, 12); fill(...INK); ellipse(gX(g, b + 1), gY(g, e[b]), 8, 8); say('うすい線：まちがいがないとき', g.x + g.w - 6, g.y + 18, DIMC, 12, RIGHT);
  let yy = g.y + g.h + 62, L = [['1 手の成功率 p', fmtN(p)], [STEPS12 + ' 手つづけて成功する確率', fmtN(100 * Math.pow(p, STEPS12), 0) + ' %'], ['確かめる手間 c', c12 + ' 手ぶん'], ['いまの間隔 k', k12 + ' 手'], ['時間の期待値（式）', fmtN(e[k12 - 1], 1)], ['ためした平均（' + done12.length + ' 回）', fmtN(m, 1)], ['いちばんよい k', b + 1 + ' 手（時間 ' + fmtN(e[b], 1) + '）']];
  L.forEach(([a, v], i) => { let q = yy + i * 26; say(a, x + 18, q, i === 6 ? INK : DIMC, 14); say(v, x + w - 18, q, i === 3 || i === 4 ? TXO : INK, 15, RIGHT); }); sayBox('式の目安 k* = ' + fmtN(bestK12(p, c12), 1) + '。成功率が上がるほど、長く任せられる。送る・消すなど、あとからもどせない仕事は、この計算とは別に、その前でかならず確かめる。', x + 18, yy + 7 * 26 + 6, w - 36, DIMC, 13);
}
function keyPressed() {
  if (commonKey('agent-steps', restart12)) return false;
  if (key === RIGHT_ARROW) k12 = Math.min(STEPS12, k12 + 1); else if (key === LEFT_ARROW) k12 = Math.max(1, k12 - 1); else if (key === UP_ARROW) ip12 = Math.min(P12.length - 1, ip12 + 1); else if (key === DOWN_ARROW) ip12 = Math.max(0, ip12 - 1);
  else if (key === 'x' || key === 'X') c12 = Math.min(8, c12 + 1); else if (key === 'z' || key === 'Z') c12 = Math.max(0, c12 - 1); else if (key === 'b' || key === 'B') { let e = rangeN(STEPS12).map((i) => -total12(blocks12(STEPS12, i + 1), P12[ip12], c12)); k12 = argMax(e) + 1; } else return false;
  autoOn = false; fresh12(); return false;
}

// やってみよう
// 1. k = 24（最後だけ確かめる）と k = 1（毎回確かめる）を、よく見くらべよう。時間はどこへ消えている？
// 2. ↑ で成功率を 0.95 → 0.99 に。いちばんよい k は何倍になる？
// 3. Z で確かめる手間を 0 にすると、いちばんよい k は？ 確かめやすい見せ方を作る意味を考えよう
// 4. この模型では、確かめればかならず見つかる。見のがすことがあると、何が変わる？（13 へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(12); let ok = true, cont = true, dp = true, even = true, n = 0;
  for (let [p, k, c] of [[0.95, 5, 2], [0.9, 3, 2], [0.8, 4, 1], [0.99, 12, 3]]) { let N = 12000, s = 0, q = 0; for (let i = 0; i < N; i++) { let t = run12(p, c, [k]).time; s += t; q += t * t; } let m = s / N, se = Math.sqrt((q / N - m * m) / N); if (Math.abs(m - cost12(k, p, c)) > 4.5 * se) ok = false; } check('式 (k + c) ÷ p^k が、くじで 1.2 万回ためした平均と合う', ok);
  for (let p of P12) for (let c of [0.5, 2, 6]) { let f = (k) => cost12(k, p, c) / k, b = 1; for (let k = 2; k < 200; k++) if (f(k) < f(b)) b = k; let s = bestK12(p, c); if (Math.abs(s - b) >= 1) cont = false; } check('式の k* は、1 つずつ調べたいちばんよい k と、差が 1 より小さい', cont);
  let brute = (m, p, c) => { let best = Infinity; for (let z = 0; z < 1 << (m - 1); z++) { let b = [], r = 1; for (let i = 0; i < m - 1; i++) if ((z >> i) & 1) { b.push(r); r = 1; } else r++; b.push(r); best = Math.min(best, total12(b, p, c)); } return best; }; for (let [p, c] of [[0.8, 1], [0.9, 2], [0.95, 0.5], [0.7, 4]]) if (!near(plan12(11, p, c).time, brute(11, p, c), 1e-9)) dp = false; check('切り方を 1024 通り全部調べた答えと、順に調べた答えが同じ（11 手）', dp);
  for (let p of P12) for (let c of [1, 2, 5]) { let b = plan12(STEPS12, p, c).b; if (Math.max(...b) - Math.min(...b) > 1) even = false; } check('いちばんよい切り方は、どの区間もほぼ同じ長さ（差は 1 まで）', even);
  check('p = 1 なら、とちゅうで確かめないのがいちばん速い', plan12(STEPS12, 1, 2).b.length === 1 && near(total12([STEPS12], 1, 2), STEPS12 + 2)); check('確かめる手間が 0 なら、毎回確かめるのがいちばん速い', plan12(STEPS12, 0.95, 0).b.every((k) => k === 1));
  let ks = P12.map((p) => bestK12(p, 2)); check('成功率が高いほど、手間が大きいほど、間隔は長くてよい', ks.every((v, i) => !i || v > ks[i - 1]) && bestK12(0.95, 4) > bestK12(0.95, 2)); let m = 0; for (let i = 0; i < 20000; i++) { let g = true; for (let j = 0; j < 24; j++) if (rnd() >= 0.95) g = false; if (g) m++; } check('24 手つづけて成功する割合は p の 24 乗（p = 0.95 で約 29 %）', near(m / 20000, Math.pow(0.95, 24), 0.015) && near(Math.pow(0.95, 24), 0.292, 0.001));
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
