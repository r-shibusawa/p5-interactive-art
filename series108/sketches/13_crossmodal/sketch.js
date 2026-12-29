// ============================================
// 13 高い音は明るく小さい？ ─ 音の高さと、見えるものの明るさ・大きさ・位置。感覚をまたいだ「合う組」がある。
// 合成の評価者が「見えた円はどちら？」と急いで答える実験。音は答えに関係ない。それでも、合わない音だと少し遅くなる。
//   反応時間 = その人の速さ + (合わない組なら + 植えた遅れ) + ばらつき
// 遅れの大きさ（40・25・35・0 ミリ秒）は、この教材で決めた模型。最後の「かたむき」は、対応を植えていない、くらべる相手。
// 1〜4 くらべるもの　← → 音の高さ　C 合う / 合わない　N 別の評価者　A 自動　R はじめから　Q 音　S 画像を保存
// （視覚と聴覚のタイミングは series52、手がかりの統合は series101）
// ============================================

const DIM13 = [['明るさ', '高い音 = 明るい', 40], ['大きさ', '高い音 = 小さい', 25], ['位置', '高い音 = 上', 35], ['かたむき', '（対応を植えていない）', 0]];   // ★ 名前と、植えた遅れ [ミリ秒]
const NP13 = 24, NT13 = 40;              // 評価者の人数と、1 人が 1 条件で答える回数
let dim13 = 0, pit13 = 7, con13 = true, seed13 = 50, data13 = null, clock13 = 0, beat13 = -1, flash13 = 0, race13 = 0, rt13 = 400, turn13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { dim13 = 0; pit13 = 7; con13 = true; seed13 = 50; clock13 = 0; beat13 = -1; turn13 = 0; race13 = 0; rt13 = 400; data13 = DIM13.map((d, k) => trial13(d[2], NP13, NT13, seed13 + k)); }
function hz13(p) { return 220 * Math.pow(2, p / 2); }                       // 音の高さの番号 0〜8 → 220〜3520 Hz
function match13(p) { let u = p / 8; return { light: 0.12 + 0.88 * u, size: 1 - 0.68 * u, high: u, tilt: 0 }; }   // この教材で決めた対応：高いほど、明るく・小さく・上
function trial13(delay, np, nt, seed) {  // 1 人ずつ：[合う組の反応時間の列, 合わない組の列]
  rngPush(seed); let P = []; for (let i = 0; i < np; i++) { let base = 430 + 45 * randn(), d = delay + (delay ? 12 * randn() : 0), a = [], b = []; for (let k = 0; k < nt; k++) { a.push(Math.max(150, base + 85 * randn())); b.push(Math.max(150, base + d + 85 * randn())); } P.push([a, b]); } rngPop(); return P;
}
function result13(P) {                   // 1 人ずつの差（合わない − 合う）の平均と、その誤差の大きさ（標準誤差）
  let d = P.map((p) => meanOf(p[1]) - meanOf(p[0])), m = meanOf(d), v = sumOf(d.map((q) => (q - m) ** 2)) / (d.length - 1); return { d, m, se: Math.sqrt(v / d.length) };
}
function look13() { let u = match13(pit13), w = match13(8 - pit13), q = con13 ? u : w; return { light: dim13 === 0 ? q.light : 0.6, size: dim13 === 1 ? q.size : 0.6, high: dim13 === 2 ? q.high : 0.5, tilt: dim13 === 3 ? ((con13 ? pit13 : 8 - pit13) - 4) * 0.18 : 0 }; }
function fire13() { flash13 = 1; race13 = 0; let p = data13[dim13][turn13 % NP13][con13 ? 0 : 1]; rt13 = p[(turn13 * 7) % NT13]; turn13++; if (soundOn) playTone([[hz13(pit13), 1], [2 * hz13(pit13), 0.15]], nowS(), 0.4, 0.02, 0.35); }

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); clock13 += dt; if (autoOn) { let k = Math.floor(clock13 / 1.6); if (k !== beat13) { beat13 = k; dim13 = Math.floor(k / 4) % 4; con13 = k % 4 < 2; pit13 = [7, 1, 6, 0][k % 4]; fire13(); } } else if (race13 * 1000 > rt13 + 1100) fire13(); race13 += dt; flash13 *= Math.exp(-dt * 2.2);
  hudTitle('高い音は明るく小さい？', '1〜4 くらべるもの（' + DIM13[dim13][0] + '）　← → 音の高さ ' + fmtN(hz13(pit13), 0) + ' Hz　C ' + (con13 ? '合う組' : '合わない組') + '　N 別の評価者　A 自動　R はじめから　Q 音　S 画像を保存');
  // ---- 左上：舞台
  let x0 = 30, y0 = 98, w = width * 0.44, h = height * 0.42, L = look13(), cx = x0 + w * 0.62, cy = y0 + h * (0.82 - 0.64 * L.high), R = h * 0.24 * L.size + 8; noStroke(); fill(52, 60, 70); rect(x0, y0, w, h, 14); let c = mixCol([70, 78, 86], [255, 246, 222], L.light);
  if (dim13 === 3) { push(); drawingContext.translate(cx, cy); drawingContext.rotate(L.tilt); fill(...c); rect(-R * 0.45, -R * 1.2, R * 0.9, R * 2.4, 8); pop(); } else { for (let k = 4; k > 0; k--) { fill(c[0], c[1], c[2], 16 * L.light); circle(cx, cy, 2 * R * (1 + k * 0.16)); } fill(...c); circle(cx, cy, 2 * R); }
  let sx = x0 + 62; stroke(255, 255, 255, 70); strokeWeight(2); line(sx, y0 + 34, sx, y0 + h - 34); let py = y0 + h - 34 - ((h - 68) * pit13) / 8; for (let k = 3; k > 0; k--) { noFill(); stroke(240, 190, 120, 200 * flash13); strokeWeight(2.5); arc(sx, py, 26 + k * 18 * (1.6 - flash13), 26 + k * 18 * (1.6 - flash13), -0.8, 0.8); } noStroke(); fill(240, 190, 120); circle(sx, py, 20); say('高い音', sx, y0 + 24, [230, 226, 216], 13, CENTER); say('低い音', sx, y0 + h - 12, [230, 226, 216], 13, CENTER);
  say(dim13 === 3 ? '対応を植えていない組' : con13 ? '合う組' : '合わない組', x0 + w - 18, y0 + 32, dim13 === 3 ? [230, 226, 216] : con13 ? [160, 222, 196] : [255, 176, 150], 20, RIGHT);
  // ---- 舞台の下：この回の反応時間
  let y1 = y0 + h + 30, ms = Math.min(rt13, race13 * 1000); say('合成の評価者 ' + (((turn13 + NP13 - 1) % NP13) + 1) + ' さんの答え', x0, y1, DIMC, 14); hbar(x0 + 190, y1 - 12, w - 290, 14, ms / 800, con13 || dim13 === 3 ? DEEPG : TERRA); say(fmtN(ms, 0) + ' ミリ秒', x0 + w, y1, INK, 16, RIGHT);
  // ---- 右上：反応時間の分布
  let P = data13[dim13], g = { x: x0 + w + 62, y: y0 + 24, w: width - x0 - w - 98, h: h - 26, x0: 100, x1: 850, y0: 0, y1: 1.08 }, H = [0, 1].map((k) => { let b = new Array(35).fill(0); for (let p of P) for (let v of p[k]) b[Math.floor(clampv((v - 150) / 20, 0, 34))]++; return b; }), top = Math.max(...H[0], ...H[1]); plotAxes(g, '反応時間 [ミリ秒]', '「' + DIM13[dim13][0] + '」の反応時間の分布（960 回ずつ）', [200, 400, 600, 800], []);
  H.forEach((b, k) => { let col = k ? TERRA : DEEPG; noStroke(); fill(...col, 60); beginShape(); vertex(g.x, g.y + g.h); b.forEach((v, i) => vertex(gX(g, 160 + 20 * i), gY(g, v / top))); vertex(g.x + g.w, g.y + g.h); endShape(CLOSE); stroke(...col); strokeWeight(2.5); polyline(b.map((v, i) => [gX(g, 160 + 20 * i), gY(g, v / top)])); let m = meanOf(P.map((p) => meanOf(p[k]))); drawingContext.setLineDash([5, 4]); line(gX(g, m), g.y, gX(g, m), g.y + g.h); drawingContext.setLineDash([]); }); legend(g.x + g.w - 150, g.y + 18, [[DEEPG, '合う組'], [TERRA, '合わない組']]);
  // ---- 右下：4 つの差
  let y2 = y0 + h + 62, g2 = { x: g.x + 70, y: y2 + 30, w: g.w - 70, h: height - y2 - 150, x0: -20, x1: 70, y0: 0, y1: 4 }, rh = g2.h / 4; plotAxes(g2, '遅れ：合わない − 合う [ミリ秒]', '', [-20, 0, 20, 40, 60], []); say('平均の遅れ（棒 = ±2 標準誤差）　▽ = 植えた値', g.x, y2 + 18, INK, 14); stroke(...DIMC); strokeWeight(1.5); line(gX(g2, 0), g2.y, gX(g2, 0), g2.y + g2.h);
  DIM13.forEach((d, k) => { let r = result13(data13[k]), y = g2.y + (k + 0.6) * rh, col = k === dim13 ? TERRA : SLATE; say(k + 1 + ' ' + d[0], g2.x - 8, y + 5, k === dim13 ? INK : DIMC, 14, RIGHT); stroke(...col); strokeWeight(4); line(gX(g2, r.m - 2 * r.se), y, gX(g2, r.m + 2 * r.se), y); noStroke(); fill(...col); circle(gX(g2, r.m), y, 14); fill(...DEEPG); let q = gX(g2, d[2]); triangle(q - 6, y - 17, q + 6, y - 17, q, y - 8); });
  // ---- 左下：この模型で「合う」音と円
  let y3 = y1 + 40, bh = height - y3 - 120; say('この模型の「合う組」：低い音 → 高い音', x0, y3, INK, 14); noStroke(); fill(52, 60, 70); rect(x0, y3 + 12, w, bh, 12); for (let p = 0; p <= 8; p++) { let m = match13(p), on = p === pit13; fill(...mixCol([70, 78, 86], [255, 246, 222], m.light)); circle(x0 + 34 + ((w - 68) * p) / 8, y3 + 12 + bh * (0.8 - 0.6 * m.high), Math.min(bh * 0.34, w / 11) * m.size + (on ? 5 : 0)); if (on) { noFill(); stroke(240, 190, 120); strokeWeight(2.5); circle(x0 + 34 + ((w - 68) * p) / 8, y3 + 12 + bh * (0.8 - 0.6 * m.high), Math.min(bh * 0.34, w / 11) * m.size + 16); noStroke(); } }
  sayBox('どの組でもはっきり出るとは限らない。人や文化、音の並べ方でも変わる。ここにあるのは、合成のデータだけ', x0, y3 + bh + 36, w, DIMC, 13);
  soundBadge(); autoBadge(); drawSelfTest();
}
function mousePressed() { if (audioCtx) autoOn = false; firstClick(); if (!autoOn) fire13(); return false; }
function keyPressed() {
  if (commonKey('crossmodal', restart13)) return false; let k = key.length === 1 ? key.toLowerCase() : key; if (k === 'q') { toggleSound(); return false; }
  if (k >= '1' && k <= '4') dim13 = +k - 1; else if (k === LEFT_ARROW) pit13 = Math.max(0, pit13 - 1); else if (k === RIGHT_ARROW) pit13 = Math.min(8, pit13 + 1); else if (k === 'c') con13 = !con13; else if (k === 'n') { seed13 = seed13 + 10; data13 = DIM13.map((d, i) => trial13(d[2], NP13, NT13, seed13 + i)); } else return false;
  autoOn = false; fire13(); return false;
}

// やってみよう
// 1. 1 回ごとの反応時間は、合わない組のほうが速いこともある。何回くらい見れば、遅れがわかる？
// 2. N を何度か押そう。4 の「かたむき」の棒は、いつも 0 をまたいでいる？
// 3. 目をつぶって高い音と低い音を聞き、大きさ・色・重さ・味を思いうかべよう。となりの人と同じ？
// 4. ★ DIM13 の 40 を 10 にすると、24 人では遅れが見つけにくくなる。何人いれば見つかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let R = DIM13.map((d, k) => result13(trial13(d[2], NP13, NT13, 50 + k))); check('植えた遅れを取りもどせる（4 つとも、標準誤差の 4 倍以内）', R.every((r, k) => r.se > 1 && r.se < 9 && near(r.m, DIM13[k][2], 4 * r.se))); check('遅れを植えた 3 つは、合う組のほうがはっきり速い', [0, 1, 2].every((k) => R[k].m > 2.5 * R[k].se));
  let far = 0; for (let s = 0; s < 40; s++) { let r = result13(trial13(0, NP13, NT13, 500 + s)); if (Math.abs(r.m) > 2 * r.se) far++; } check('遅れ 0 を植えた 40 回の実験で、「差がある」とまちがうのは少ない（8 回以下）', far <= 8); let a = result13(trial13(30, 12, 40, 5)).se, b = result13(trial13(30, 192, 40, 5)).se; check('人数を 16 倍にすると、標準誤差は約 4 分の 1', near(a / b, 4, 1.6));
  let m = [0, 2, 4, 6, 8].map(match13); check('対応の模型：高い音ほど、明るく・小さく・上', m.every((v, i) => i === 0 || (v.light > m[i - 1].light && v.size < m[i - 1].size && v.high > m[i - 1].high))); check('音の高さは 2 つごとに 1 オクターブ（2 倍）', near(hz13(4) / hz13(2), 2, 1e-9) && near(hz13(8), 3520, 1e-6));
  let one = (s) => trial13(40, 3, 5, s).flat(); check('同じ種なら、同じ実験結果', intHash(one(7)) === intHash(one(7)) && intHash(one(7)) !== intHash(one(8))); reportSelfTest();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function nowS() { return performance.now() / 1000; }
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function whenAt(te) { return audioCtx.currentTime + Math.max(0, te - nowS()) + 0.03; }   // 画面の時刻 te [秒] → 音の時刻
function playTone(ps, te, dur, atk, vol) {   // ps = [[周波数, 強さ], …] を時刻 te から dur 秒。atk 秒で立ち上がり、最後は 0 へ
  if (!soundOn || !ps.length) return; let t = whenAt(te), g = audioCtx.createGain(), tot = 0; for (let p of ps) tot += p[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + atk); g.gain.setTargetAtTime(Math.min(0.6, vol) * 0.5, t + atk, dur * 0.3); g.gain.setTargetAtTime(0, t + Math.max(atk, dur * 0.8), dur * 0.06 + 0.01); g.connect(masterOut.inlet);
  for (let p of ps) { if (p[0] > 9000) continue; let o = audioCtx.createOscillator(), a = audioCtx.createGain(); o.frequency.value = p[0]; a.gain.value = p[1] / tot; o.connect(a); a.connect(g); o.start(t); o.stop(t + dur * 1.4 + 0.1); }
}
function playBuf(x, fs, te, vol, looped) {   // 計算した波 x をそのまま鳴らす → 止めるための { src, g }
  if (!soundOn) return null; let b = audioCtx.createBuffer(1, x.length, fs), d = b.getChannelData(0), t = whenAt(te); for (let i = 0; i < x.length; i++) d[i] = x[i];
  let src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = b; src.loop = !!looped; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.8, vol), t + (looped ? 0.08 : 0.002)); src.connect(g); g.connect(masterOut.inlet); src.start(t); return { src, g };
}
function fadeOut(h) { if (!h) return; let t = audioCtx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.04); h.src.stop(t + 0.35); }
let toneBank = null;
function setBank(ps, vol) {              // 鳴りつづける成分の束。周波数と強さは、なめらかに動かす（ps が空なら静かに）
  if (!audioCtx) return; if (!toneBank) toneBank = [];
  while (toneBank.length < ps.length) { let o = audioCtx.createOscillator(), g = audioCtx.createGain(); g.gain.value = 0; o.connect(g); g.connect(masterOut.inlet); o.start(); toneBank.push({ o, g }); }
  let tot = 0, t = audioCtx.currentTime; for (let p of ps) tot += p[1];
  toneBank.forEach((b, i) => { if (i < ps.length) b.o.frequency.setTargetAtTime(Math.min(12000, ps[i][0]), t, 0.02); b.g.gain.setTargetAtTime(i < ps.length ? (Math.min(0.6, vol) * ps[i][1]) / tot : 0, t, 0.04); });
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? DEEPG : DIMC, 13); }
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
