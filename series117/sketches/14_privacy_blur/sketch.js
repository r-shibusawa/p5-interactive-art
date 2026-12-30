// ============================================
// 14 見せすぎない ─ みんなのことは知りたい、でも 1 人ずつのことは見せたくない。3 つのかくし方で、守りと役立ちの釣り合いを見る。
// 1 位置を粗くする：ます目のまん中におきかえる。　2 くじで答える：確率 p で本当を、1 − p で逆を答える。全体の割合だけは計算でもどせる。
// 3 数に雑音をまぜる：人数に、ちょうどよい大きさの雑音を足す。ε（イプシロン）が小さいほど、1 人がいてもいなくても、答えの出方が変わらない。
// 1〜3 かくし方　← → 守りの強さ　↑↓ 同じことを聞く回数（3）　N 新しいくじ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const WAY14 = ['位置を粗くする', 'くじで答える', '数に雑音をまぜる'], CELL14 = [0.25, 0.5, 1, 2, 4], CHANCE14 = [0.55, 0.6, 0.67, 0.75, 0.85, 0.95], EPS14 = [0.1, 0.2, 0.5, 1, 2];   // ★ ます目（km）、本当を答える確率、ε
const MW14 = 8, MH14 = 6, HOMES14 = 90, ASK14 = 400, YES14 = 0.3, REAL14 = 27;   // 町の広さ（km）、家の数、聞く人数、本当に「はい」の割合、数えたい人数（植えた値）
let way14 = 0, lev14 = [1, 3, 2], times14 = 1, seed14 = 1, homes14 = [], poll14 = null, noisy14 = [], clock14 = 0, turn14 = 0, spread14 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { way14 = 0; lev14 = [1, 3, 2]; times14 = 1; seed14 = 1; clock14 = 0; renew14(); }
function renew14() { homes14 = town14(1400); poll14 = ask14(ASK14, CHANCE14[lev14[1]], 1410 + seed14); rngPush(1420 + seed14); noisy14 = rangeN(times14).map(() => REAL14 + laplace14(1 / EPS14[lev14[2]])); spread14 = way14 === 1 ? rangeN(300).map((k) => ask14(ASK14, CHANCE14[lev14[1]], 5000 + 311 * seed14 + k).est) : rangeN(300).map(() => meanOf(rangeN(times14).map(() => REAL14 + laplace14(1 / EPS14[lev14[2]])))); rngPop(); turn14 = 0; }

// ---- 1 位置
function town14(seed) { rngPush(seed); let hub = [[2.1, 2.2, 0.62], [5.6, 3.6, 0.8], [4.1, 1.1, 0.4]], o = rangeN(HOMES14).map((i) => { let q = hub[i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2]; return i % 9 === 8 ? [rndRange(0.2, MW14 - 0.2), rndRange(0.2, MH14 - 0.2)] : [clampv(q[0] + q[2] * randn(), 0.05, MW14 - 0.05), clampv(q[1] + q[2] * randn(), 0.05, MH14 - 0.05)]; }); rngPop(); return o; }
function coarse14(p, g) { return [Math.floor(p[0] / g), Math.floor(p[1] / g)]; }                       // どのますか
function middle14(c, g) { return [(c[0] + 0.5) * g, (c[1] + 0.5) * g]; }                              // ますのまん中 = 見せる位置
function crowd14(H, g) { let o = {}; for (let p of H) { let k = coarse14(p, g).join(); o[k] = (o[k] || 0) + 1; } return o; }   // ますごとの人数
function alone14(H, g) { let c = crowd14(H, g); return H.filter((p) => c[coarse14(p, g).join()] < 5).length; }   // 同じますに、自分をふくめて 5 人いない人の数
function off14(H, g) { return meanOf(H.map((p) => { let m = middle14(coarse14(p, g), g); return Math.hypot(p[0] - m[0], p[1] - m[1]); })); }   // 本当の位置からのずれ（平均 km）
// ---- 2 くじで答える
function ask14(n, p, seed) { rngPush(seed); let tr = rangeN(n).map((i) => (i < Math.round(YES14 * n) ? 1 : 0)), ans = tr.map((t) => (rnd() < p ? t : 1 - t)); rngPop(); let y = meanOf(ans); return { tr, ans, y, est: undo14(y, p) }; }
function undo14(y, p) { return (y - (1 - p)) / (2 * p - 1); }                                         // 「はい」の割合 y から、本当の割合を逆算
function var14(n, p) { return (p * (1 - p)) / (n * (2 * p - 1) * (2 * p - 1)); }                       // 逆算した割合の、くじによるばらつき（分散）
function epsOf14(p) { return Math.log(p / (1 - p)); }                                                 // 守りの強さ ε（確率 p で本当、1 − p で逆、の決め方のとき）
function belief14(p) { return (p * YES14) / (p * YES14 + (1 - p) * (1 - YES14)); }                    // 「はい」と答えた人が、本当に「はい」である確率
// ---- 3 雑音（ラプラス分布）
function laplace14(b) { let u = rnd() - 0.5; return -b * Math.sign(u) * Math.log(Math.max(1e-300, 1 - 2 * Math.abs(u))); }
function dens14(x, m, b) { return Math.exp(-Math.abs(x - m) / b) / (2 * b); }                          // 分布の高さ

function draw() {
  if (autoOn) { clock14 += frameSec(); let k = Math.floor(clock14 / 10) % 3, l = [[0, 1, 2, 3, 4], [0, 1, 3, 4, 5], [0, 2, 3, 3, 4]][k][Math.floor((clock14 % 10) / 2)], tm = k === 2 && clock14 % 10 > 6 && clock14 % 10 < 8 ? 20 : 1; if (k !== way14 || l !== lev14[k] || tm !== times14) { way14 = k; lev14[k] = l; times14 = tm; renew14(); } }
  turn14 += frameSec(); boardBg(); hudTitle('見せすぎない', '1〜3 かくし方　← → 守りの強さ（← 強く守る　→ 役立てる）　↑↓ 同じことを聞く回数（3）　N 新しいくじ　A 自動　R はじめから　S 画像を保存'); drawChips(WAY14, way14, 30, 84);
  let y = 126, w = width * 0.58, h = height - 172; [drawTown14, drawPoll14, drawCount14][way14](30, y, w, h); [side14a, side14b, side14c][way14](w + 50, y, width - w - 80, h); say('町も人も答えも合成。これは入門の模型で、本物のデータを守るには、専門家の設計と確かめが要る', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawTown14(x, y, w, h) {
  let g = CELL14[lev14[0]], k = Math.min((w - 28) / MW14, (h - 96) / MH14), ox = x + (w - k * MW14) / 2, oy = y + 42, c = crowd14(homes14, g); sheet(x, y, w, h, '町の地図：ます目 ' + g + ' km', MORI);
  clipBox(ox, oy, k * MW14, k * MH14, 5, () => {
    noStroke(); fill(226, 232, 214); rect(ox, oy, k * MW14, k * MH14); fill(206, 222, 232); beginShape(); for (let i = 0; i <= 24; i++) vertex(ox + (i / 24) * k * MW14, oy + k * (4.6 + 0.5 * Math.sin(i * 0.45))); for (let i = 24; i >= 0; i--) vertex(ox + (i / 24) * k * MW14, oy + k * (5 + 0.5 * Math.sin(i * 0.45))); endShape(CLOSE); stroke(...KAMI); strokeWeight(8); line(ox, oy + k * 3, ox + k * 8, oy + k * 2.4); line(ox + k * 3.8, oy, ox + k * 4.4, oy + k * 6);
    for (let id in c) { let q = id.split(',').map(Number), few = c[id] < 5; patBox(few ? 1 : 0, ox + q[0] * g * k, oy + q[1] * g * k, g * k, g * k, few ? [226, 150, 130] : [150, 190, 170], few ? [246, 224, 214] : null); } stroke(...KURI, 90); strokeWeight(1); for (let i = 0; i <= MW14 / g; i++) line(ox + i * g * k, oy, ox + i * g * k, oy + k * MH14); for (let j = 0; j <= MH14 / g; j++) line(ox, oy + j * g * k, ox + k * MW14, oy + j * g * k);
    for (let p of homes14) { let m = middle14(coarse14(p, g), g), u = smooth01(clampv(turn14 * 0.9 - 0.2, 0, 1)), a = ox + k * p[0], b = oy + k * p[1], n = c[coarse14(p, g).join()]; stroke(...KURI, 70); strokeWeight(1); line(a, b, a + (ox + k * m[0] - a) * u, b + (oy + k * m[1] - b) * u); noStroke(); fill(...KURI, 150); triangle(a - 6, b, a + 6, b, a, b - 7); rect(a - 4.5, b, 9, 6); markShape(0, a + (ox + k * m[0] - a) * u, b + (oy + k * m[1] - b) * u, 3.5, n < 5 ? AKA : MORI); }
    if (g >= 0.5) for (let id in c) { let q = middle14(id.split(',').map(Number), g), cx = ox + k * Math.min(q[0], MW14 - 0.5), cy = oy + k * Math.min(q[1], MH14 - 0.4); noStroke(); fill(...KAMI, 225); rect(cx - 15, cy - 11, 30, 22, 5); say(c[id], cx, cy + 6, c[id] < 5 ? AKA : INK, 15, CENTER, true); }
  }); say('家のしるし = 本当の場所（見せない）　丸 = 見せる場所　ななめ線 = 5 人いないます', x + 18, y + h - 18, INK, 13);
}
function side14a(x, y, w, h) {
  let A = CELL14.map((g) => alone14(homes14, g)), O = CELL14.map((g) => off14(homes14, g)); sheet(x, y, w, h, '粗くすると', HIMA); say('5 人いないますの人', x + 18, y + 58, BADC, 14, LEFT, true); say('本当の場所からのずれ', x + 18 + w / 2, y + 58, mixCol(SORA, INK, 0.3), 14, LEFT, true); CELL14.forEach((g, i) => { let yy = y + 78 + i * 46, on = i === lev14[0]; if (on) { noStroke(); fill(...HIMA, 110); rect(x + 10, yy - 4, w - 20, 42, 5); } say(g + ' km', x + 18, yy + 11, INK, 13, LEFT, on); patBox(1, x + 18, yy + 17, Math.max(2, (w * 0.34 * A[i]) / HOMES14), 13, AKA); say(A[i] + ' 人', x + 26 + (w * 0.34 * A[i]) / HOMES14, yy + 29, INK, 13); patBox(3, x + 18 + w / 2, yy + 17, Math.max(2, (w * 0.28 * O[i]) / 1.7), 13, SORA); say(fmtN(O[i], 2) + ' km', x + 26 + w / 2 + (w * 0.28 * O[i]) / 1.7, yy + 29, INK, 13); });
  sayBox('広いますほど、大ぜいの中にまぎれる。でも、「近くのバス停はどこ？」には答えにくくなる。', x + 18, y + 340, w - 36, INK, 15); sayBox('粗くしても、毎日の動きが続けて残ると、だれかが分かることがある。家がぽつんとある所も、守りにくい。', x + 18, y + 412, w - 36, BADC, 14); sayBox('「5 人」は、この教材の線引き。', x + 18, y + h - 30, w - 36, DIMC, 13);
}
function drawPoll14(x, y, w, h) {        // 400 人のくじ
  let p = CHANCE14[lev14[1]], D = poll14, cols = 25, cw = (w - 40) / cols, rh = Math.min(cw, (h - 200) / 16), shown = Math.min(ASK14, Math.floor(turn14 * 260)); sheet(x, y, w, h, '「ごみを分けずに出したことがある？」と、' + ASK14 + ' 人に聞く', CORAL); for (let i = 0; i < ASK14; i++) { let j = (i * 149) % ASK14, cx = x + 20 + ((j % cols) + 0.5) * cw, cy = y + 54 + (Math.floor(j / cols) + 0.5) * rh, a = D.ans[i], flip = a !== D.tr[i]; if (j < shown) { if (flip) { noStroke(); fill(...HIMA, 150); rect(cx - cw * 0.42, cy - rh * 0.44, cw * 0.84, rh * 0.88, 3); } if (a) markShape(0, cx, cy, rh * 0.28, CORAL); else { noFill(); stroke(...DIMC); strokeWeight(1.6); ellipse(cx, cy, rh * 0.5, rh * 0.5); } } }
  let yy = y + 54 + 16 * rh + 26; markShape(0, x + 28, yy - 5, 6, CORAL); say('はい', x + 40, yy, INK, 13); noFill(); stroke(...DIMC); strokeWeight(1.6); ellipse(x + 94, yy - 5, 11, 11); say('いいえ', x + 106, yy, INK, 13); noStroke(); fill(...HIMA, 170); rect(x + 164, yy - 13, 16, 16, 3); say('くじで逆を答えた人（聞く側には分からない）', x + 188, yy, INK, 13);
  [['聞こえた「はい」', D.y, CORAL, 1], ['計算でもどした割合', D.est, MORI, 0], ['本当の割合（植えた値）', YES14, KURI, 3]].forEach(([s, v, c, k], i) => { let y0 = yy + 18 + i * 27; if (y0 > y + h - 20) return; say(s, x + 20, y0 + 14, INK, 13); patBox(k, x + 180, y0, Math.max(2, (w - 270) * clampv(v, 0, 1)), 18, c); say(fmtN(v * 100, 1) + ' %', x + 188 + (w - 270) * clampv(v, 0, 1), y0 + 14, INK, 14, LEFT, true); });
}
function side14b(x, y, w, h) {
  let p = CHANCE14[lev14[1]], sd = Math.sqrt(var14(ASK14, p)); sheet(x, y, w, h, '本当を答える確率 p = ' + p, HIMA); say('ε = ln(p ÷ (1 − p)) = ' + fmtN(epsOf14(p)), x + 18, y + 64, AKA, 19, LEFT, true); say('「はい」と言った人が、本当に「はい」：' + fmtN(belief14(p) * 100, 0) + ' %', x + 18, y + 96, INK, 14); say('（何も聞かないうちは ' + YES14 * 100 + ' %）', x + 18, y + 118, DIMC, 13); hist14(x + 44, y + 166, w - 66, h * 0.3, spread14.map((v) => v * 100), YES14 * 100, sd * 100, -10, 70, 'もどした割合（%）　300 回のやり直し', (v) => Math.exp((-0.5 * (v - YES14 * 100) ** 2) / (sd * 100) ** 2) / (sd * 100 * Math.sqrt(2 * Math.PI)));
  let yy = y + 166 + h * 0.3 + 58; say('ばらつき（標準偏差）　' + fmtN(sd * 100, 1) + ' %', x + 18, yy, INK, 15, LEFT, true); sayBox(p < 0.62 ? '強く守れる。でも、400 人では、割合がはっきりしない。もっと大ぜいに聞く必要がある。' : p < 0.8 ? '1 人の答えはあてにならないのに、全体の割合は、だいたい分かる。' : '割合はよく分かる。その代わり、1 人の答えも、ほとんど本当だと分かってしまう。', x + 18, yy + 32, w - 36, INK, 15); sayBox('p = 0.5 では、守りは完全でも、何ももどせない。', x + 18, y + h - 50, w - 36, DIMC, 13);
}
function hist14(x, y, w, h, vals, mid, sd, lo, hi, name, f) { let g = { x, y, w, h, x0: lo, x1: hi, y0: 0, y1: 1 }, n = 40, c = Array(n).fill(0), bw = (hi - lo) / n; for (let v of vals) { let i = Math.floor((v - lo) / bw); if (i >= 0 && i < n) c[i]++; } let top = Math.max(f(mid), Math.max(...c) / vals.length / bw) * 1.12; plotAxes(g, name, '', [lo, (lo + hi) / 2, hi], []); c.forEach((v, i) => { let q = clampv(v / vals.length / bw / top, 0, 1) * h; if (v) { noStroke(); fill(...mixCol(MORI, KAMI, 0.35)); rect(x + (i * w) / n + 1, y + h - q, w / n - 2, q); } }); let xs = rangeN(121).map((i) => lo + ((hi - lo) * i) / 120); drawCurve(g, xs.map((v) => f(v) / top), AKA, 2.5, xs); stroke(...INK); strokeWeight(1.5); line(gX(g, mid), y, gX(g, mid), y + h); noStroke(); }
function drawCount14(x, y, w, h) {       // 「朝市に来た人」の数と、雑音つきの看板
  let e = EPS14[lev14[2]], b = 1 / e, avg = meanOf(noisy14); sheet(x, y, w, h, '「けさ、相談の窓口に来た人は何人？」', SORA); let gy = y + h * 0.4; clipBox(x + 14, y + 42, w - 28, h * 0.44, 6, () => { noStroke(); fill(222, 230, 226); rect(x, y, w, h); fill(214, 200, 176); rect(x, gy, w, h); fill(...KURI); rect(x + w - 150, gy - 120, 110, 126, 5); fill(...KAMI); rect(x + w - 140, gy - 110, 90, 50, 4); say('相談', x + w - 95, gy - 78, INK, 18, CENTER, true); for (let i = 0; i < REAL14; i++) folk(x + 44 + (i % 9) * ((w - 230) / 9) + (Math.floor(i / 9) % 2) * 14, gy - 22 + Math.floor(i / 9) * 34, 74, mixCol([CORAL, MORI, SORA, HIMA, KURI][i % 5], KAMI, i === 13 ? 0 : 0.35), i % 5, 0); });
  let yy = y + 42 + h * 0.44 + 34; say('本当の数 ' + REAL14 + '（見せない）', x + 20, yy, DIMC, 14); say('知らせる数' + (times14 > 1 ? '（' + times14 + ' 回聞いた平均）' : ''), x + w * 0.4, yy, INK, 14); say(fmtN(avg, 1), x + w - 24, yy + 4, AKA, 30, RIGHT, true); let g = { x: x + 26, y: yy + 34, w: w - 52, h: y + h - yy - 88, x0: 12, x1: 42, y0: 0, y1: 0.58 / b }, xs = rangeN(241).map((i) => 12 + i / 8); plotAxes(g, '知らせる数', '', [15, 20, 27, 35, 40], []); drawCurve(g, xs.map((v) => dens14(v, REAL14, b)), CORAL, 4, xs); drawCurve(g, xs.map((v) => dens14(v, REAL14 - 1, b)), SORA, 2.5, xs); say('27 人のとき', g.x + g.w - 12, g.y + 20, mixCol(CORAL, INK, 0.35), 13, RIGHT, true); say('1 人いない 26 人のとき', g.x + g.w - 12, g.y + 40, mixCol(SORA, INK, 0.3), 13, RIGHT, true); noisy14.forEach((v) => markShape(2, gX(g, v), g.y + g.h - 7, 6, INK));
}
function side14c(x, y, w, h) {
  let e = EPS14[lev14[2]], tot = e * times14, sd = Math.sqrt(2) / e / Math.sqrt(times14); sheet(x, y, w, h, '雑音の大きさ', HIMA); say('1 回の ε = ' + e, x + 18, y + 64, AKA, 19, LEFT, true); say('2 つの線の高さの比は、どこでも ' + fmtN(Math.exp(e), 2) + ' 倍まで', x + 18, y + 96, INK, 14); say('（e の ε 乗。小さいほど、1 人のことが隠れる）', x + 18, y + 118, DIMC, 13); hist14(x + 44, y + 152, w - 66, h * 0.24, spread14, REAL14, sd, 12, 42, '知らせる数（300 回のやり直し）', times14 > 4 ? (v) => Math.exp((-0.5 * (v - REAL14) ** 2) / sd ** 2) / (sd * Math.sqrt(2 * Math.PI)) : times14 === 1 ? (v) => dens14(v, REAL14, 1 / e) : () => 0);
  let yy = y + 152 + h * 0.24 + 60; [['同じことを聞いた回数（↑↓）', times14 + ' 回', INK], ['ずれの大きさ（標準偏差）', fmtN(sd, 1) + ' 人', INK], ['もれた分の合計 ε', fmtN(tot, 1), tot > 2 ? BADC : OKC]].forEach(([a, b, c], i) => { say(a, x + 18, yy + i * 30, DIMC, 14); say(b, x + w - 18, yy + i * 30, c, 17, RIGHT, true); }); sayBox(times14 > 1 ? '何度も聞いて平均すると、雑音は消えていく。守りも、その回数ぶん弱くなる。だから「合計いくつまで」を先に決める。' : '小さい集まりほど、雑音の割合が大きくなり、役に立ちにくい。', x + 18, yy + 108, w - 36, INK, 15);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way14 = c; autoOn = false; times14 = 1; renew14(); } return false; }
function keyPressed() {
  if (commonKey('privacy-blur', restart14)) return false; let d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? -1 : 0, n = [CELL14, CHANCE14, EPS14][way14].length; if (key >= '1' && key <= '3') { way14 = +key - 1; times14 = 1; } else if (d) lev14[way14] = clampv(lev14[way14] + (way14 === 0 ? -d : d), 0, n - 1); else if (key === UP_ARROW && way14 === 2) times14 = Math.min(50, times14 < 5 ? times14 + 2 : times14 + 5); else if (key === DOWN_ARROW && way14 === 2) times14 = Math.max(1, times14 <= 5 ? times14 - 2 : times14 - 5); else if (key === 'n' || key === 'N') seed14++; else return false;
  autoOn = false; renew14(); return false;
}

// やってみよう
// 1. 5 人いないますの人を 1 人まで減らすには、何 km のますが要る？ 残る 1 人は、どこにいる？
// 2. p = 0.6 で、もどした割合のばらつきを p = 0.75 と同じにするには、何人に聞けばよい？
// 3. 雑音つきの数を何十回も聞くと、何が起きる？
// 4. ★ YES14 を 0.02 にすると、くじで答える方法は、まだ役に立つ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let H = town14(1400); check('ますに分けても、人数の合計は同じ', CELL14.every((g) => sumOf(Object.values(crowd14(H, g))) === HOMES14)); check('ますを 2 倍に広げると、どの人のますの人数も減らない。5 人いないますの人は減るだけ', CELL14.every((g, i) => { if (!i) return true; let a = crowd14(H, CELL14[i - 1]), b = crowd14(H, g); return H.every((p) => b[coarse14(p, g).join()] >= a[coarse14(p, CELL14[i - 1]).join()]) && alone14(H, g) <= alone14(H, CELL14[i - 1]); })); check('見せる位置のずれは、ますの対角線の半分まで', CELL14.every((g) => H.every((p) => { let m = middle14(coarse14(p, g), g); return Math.hypot(p[0] - m[0], p[1] - m[1]) <= g / Math.SQRT2 + 1e-9; })));
  let ok = true, vv = true; for (let p of [0.6, 0.75, 0.95]) { let E = rangeN(1500).map((k) => ask14(200, p, 9000 + k).est), v = var14(200, p); if (Math.abs(meanOf(E) - YES14) > 4 * Math.sqrt(v / 1500)) ok = false; if (Math.abs(varOf(E) / v - 1) > 0.15) vv = false; } check('くじ：もどした割合の平均は、本当の割合と合う（かたよらない）', ok && near(undo14(0.75 * 0.3 + 0.25 * 0.7, 0.75), 0.3, 1e-12)); check('くじ：ばらつきは p(1 − p) ÷ (n(2p − 1)²) と合う', vv);
  check('くじ：どちらの答えでも、出やすさの比は e の ε 乗まで。ε = ln(p ÷ (1 − p))', CHANCE14.every((p) => near(Math.exp(epsOf14(p)), Math.max(p / (1 - p), (1 - p) / p), 1e-9) && near(belief14(p) / (1 - belief14(p)), (Math.exp(epsOf14(p)) * YES14) / (1 - YES14), 1e-9)));
  let rat = true, eq = false; for (let e of EPS14) for (let x = 0; x < 60; x += 0.5) { let r = dens14(x, 27, 1 / e) / dens14(x, 26, 1 / e); if (Math.max(r, 1 / r) > Math.exp(e) * (1 + 1e-9)) rat = false; if (near(r, Math.exp(e), 1e-9)) eq = true; } check('雑音：1 人いてもいなくても、出やすさの比は e の ε 乗まで', rat && eq);
  seedRng(14); let L = rangeN(20000).map(() => laplace14(2)), M = rangeN(3000).map(() => meanOf(rangeN(16).map(() => laplace14(2)))); check('雑音：平均 0、分散 2 ÷ ε²。16 回の平均では、ばらつきが 4 分の 1（守りは 16 回ぶん弱くなる）', Math.abs(meanOf(L)) < 0.1 && Math.abs(varOf(L) / 8 - 1) < 0.08 && Math.abs((varOf(M) * 16) / 8 - 1) < 0.12); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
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
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
