// ============================================
// 13 だれが話した？ 🔊 ─ 目をとじていても、声のした方へ向ける。左右 2 つのマイクに届く時間は、ほんの少しちがう。そのずれを、2 つの波をずらして重ねて見つける（相互相関）。
// ずれ τ 秒なら、向き = asin(音の速さ × τ ÷ マイクの間)。でも、前と後ろの同じ向きは区別できない。首を回して、もう 1 度聞けばわかる。
// かべで返った音（響き）がまざると、まちがった山が高くなることがある。音の出だしだけを使うと、響きが届く前なので強い。音は全部合成で、本物のマイクは使わない。方向のある音を作る側の話は 115/12。
// 人をクリックか 1〜5：話す人　← → 響きの強さ　↑↓ マイクの間　M 使う所（全体・出だし）　N もう 1 度　Q 音（ヘッドホンで）　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const FS13 = 48000, AIR13 = 343, LEN13 = 1500, HEAD13 = 192;   // 1 秒の点の数、音の速さ（m/秒）、使う長さ（点。約 31 ミリ秒）、出だしの長さ（4 ミリ秒）
const SEAT13 = [[-2.1, 1.1], [-1.1, 2.1], [0.9, 2.2], [2.2, 0.8], [0.8, -1.5]], WALL13 = 3.1;   // ★ 5 人の場所（m。ロボットは原点、y が前）と、響くかべの場所（y = 3.1）
let echo13, gap13, onset13, who13, face13, aim13, phase13, clock13, ear13, first13, rec13, seat13box = [], shown13;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { echo13 = 0.6; gap13 = 0.2; onset13 = true; face13 = 0; rec13 = []; if (audioCtx) hushAll(); seedRng(133); call13(0); }

// ---- 音を作る・ずれをさがす
function mics13(src, face, gap, echo, wall) {   // src = [x, y]（m）、face = 顔の向き（正面 0、右が正）。左右のマイクの波を作る
  let n = LEN13, base = new Float64Array(n + 2600), k = 0.35, last = 0, M = [-1, 1].map((s) => [(s * gap * Math.cos(face)) / 2, (-s * gap * Math.sin(face)) / 2]), far = M.map((m) => Math.hypot(src[0] - m[0], src[1] - m[1])), t0 = Math.min(...far); for (let i = 0; i < base.length; i++) { last = k * last + randn(); base[i] = last; }
  return M.map((m, j) => { let d1 = ((far[j] - t0) / AIR13) * FS13 + 40, r2 = Math.hypot(src[0] - m[0], 2 * wall - src[1] - m[1]), d2 = ((r2 - t0) / AIR13) * FS13 + 40, g = echo * Math.min(1, (1.6 * far[j]) / r2 + 0.2), y = new Float64Array(n), at = (u) => { let q = Math.floor(u), f = u - q; return q < 0 || q + 1 >= base.length ? 0 : base[q] * (1 - f) + base[q + 1] * f; }; for (let i = 0; i < n; i++) y[i] = at(i - d1) + g * at(i - d2) + 0.08 * randn(); return y; });
}
function match13(L, R, most, from, to) { let c = []; for (let k = -most; k <= most; k++) { let s = 0, i1 = Math.min(to, L.length + Math.min(0, k)); for (let i = Math.max(from, k); i < i1; i++) s += L[i] * R[i - k]; c.push(s); } let a = 0, b = 0; for (let i = from; i < to; i++) { a += L[i] * L[i]; b += R[i] * R[i]; } let z = Math.sqrt(a * b) || 1; return c.map((v) => v / z); }   // 相互相関：右の波を k 点おくらせて、左と重ねる（k > 0 = 右の耳に先に届いた）
function peak13(c, most) { let i = argMax(c), d = 0; if (i > 0 && i < c.length - 1) { let q = c[i - 1] - 2 * c[i] + c[i + 1]; if (q < 0) d = clampv((0.5 * (c[i - 1] - c[i + 1])) / q, -0.5, 0.5); } return i - most + d; }   // いちばん高い山（となりの 2 点から、点のあいだも見当をつける）
function side13(lag, gap) { return Math.asin(clampv((AIR13 * lag) / FS13 / gap, -1, 1)); }   // ずれ（点）→ 向き（右が正、−90〜90 度）
function listen13(src, face, gap, echo, onset) { let [L, R] = mics13(src, face, gap, echo, WALL13), most = Math.ceil((gap / AIR13) * FS13) + 2, c = match13(L, R, most, 30, onset ? 30 + HEAD13 : LEN13), lag = peak13(c, most); return { L, R, c, most, lag, side: side13(lag, gap) }; }
function wrap13(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function settle13(face, first, probe, again) {   // 1 回めの向き first と、probe だけ首を回したあとの向き again から、前か後ろかを決める
  let cand = [first, Math.PI - first], bad = cand.map((q) => Math.abs(Math.asin(clampv(Math.sin(q - probe), -1, 1)) - again)); let q = cand[bad[0] <= bad[1] ? 0 : 1]; return wrap13(face + q);
}
function probe13(first) { return Math.abs(first) < 0.26 ? 0.45 : Math.abs(first) > 1.2 ? first * 0.6 : first; }   // 回して聞く角度：まん中やまよこに近いときは、少し外す

function call13(k) { who13 = k; clock13 = 0; phase13 = 0; aim13 = face13; ear13 = listen13(SEAT13[k], face13, gap13, echo13, onset13); first13 = ear13.side; shown13 = null; sound13(k); }
function truth13(k) { return Math.atan2(SEAT13[k][0], SEAT13[k][1]); }
function sound13(k) {                    // 左右の耳に、時間と大きさを少し変えて鳴らす（声のかわりの合成音）
  if (!soundOn || !audioCtx) return; let n = Math.round(FS13 * 0.36), a = wrap13(truth13(k) - face13), lag = (Math.sin(a) * gap13 * FS13) / AIR13, b = audioCtx.createBuffer(2, n, FS13), f0 = [150, 190, 220, 170, 130][k]; for (let ch = 0; ch < 2; ch++) { let d = b.getChannelData(ch), late = ch ? Math.max(0, -lag) : Math.max(0, lag), g = 0.22 * (1 + (ch ? 1 : -1) * 0.25 * Math.sin(a)); for (let i = 0; i < n; i++) { let t = (i - late) / FS13, e = t < 0 ? 0 : Math.min(1, t / 0.02) * Math.min(1, Math.max(0, 0.34 - t) / 0.08), v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * f0 * h * t * (1 + 0.1 * t)) / h; d[i] = v * e * g; } } let s = audioCtx.createBufferSource(), g = audioCtx.createGain(); s.buffer = b; g.gain.value = 0.7; s.connect(g); g.connect(masterOut.inlet); s.start(audioCtx.currentTime + 0.02); liveNotes.push({ o: s, g }); if (liveNotes.length > 12) liveNotes.shift();
}

function draw() {
  let dt = frameSec(); clock13 += dt; face13 = wrap13(face13 + wrap13(aim13 - face13) * (1 - Math.exp(-dt * 7)));
  if (phase13 === 0 && clock13 > 1.1) { phase13 = 1; aim13 = wrap13(face13 + probe13(first13)); shown13 = { from: face13, probe: probe13(first13) }; } else if (phase13 === 1 && clock13 > 2.2) { phase13 = 2; ear13 = listen13(SEAT13[who13], aim13, gap13, echo13, onset13); aim13 = settle13(shown13.from, first13, shown13.probe, ear13.side); let e = Math.abs(wrap13(aim13 - truth13(who13))); rec13.push(e < 0.2 ? 1 : 0); if (rec13.length > 40) rec13.shift(); shown13.err = e; sound13(who13); }
  if (phase13 === 2 && clock13 > 4.2 && autoOn) call13((who13 + 1 + rndInt(4)) % 5);
  printBg(); hudTitle('だれが話した？', '人をクリックか 1〜5：話す人　← → 響きの強さ　↑↓ マイクの間　M 使う所（全体・出だし）　N もう 1 度　Q 音（ヘッドホンで）　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.5), H = height - 124; room13(30, 84, W, H); board13(W + 46, 84, width - W - 76, H); soundBadge(); autoBadge(); drawSelfTest();
}
function room13(x, y, w, h) {
  theater(x, y, w, h, 0.02); let k = Math.min((w - 130) / 5.4, (h - 90) / 5.8), ox = x + w / 2, oy = y + 60 + WALL13 * k, P = (p) => [ox + p[0] * k, oy - p[1] * k], S = P(SEAT13[who13]), t = clock13, cols = [SPOT, ROSE, SORA, [222, 186, 210], [214, 200, 150]]; stroke(...KAMI, 200); strokeWeight(6); line(x + 56, oy - WALL13 * k, x + w - 56, oy - WALL13 * k); say('響くかべ', x + w - 62, oy - WALL13 * k + 22, KAMI, 13, RIGHT);
  let live = phase13 === 0 ? t : phase13 === 2 ? t - 2.2 : -1; if (live >= 0 && live < 1.2) clipBox(x, oy - WALL13 * k + 3, w, h, 0, () => { for (let i = 0; i < 4; i++) { let r = (live * 330 - i * 34) * (k / 90); if (r > 4) { noFill(); stroke(...SPOT, 210 * Math.max(0, 1 - live / 1.2)); strokeWeight(3); ellipse(S[0], S[1], 2 * r, 2 * r); let V = P([SEAT13[who13][0], 2 * WALL13 - SEAT13[who13][1]]); stroke(255, 170, 170, 230 * echo13 * Math.max(0, 1 - live / 1.2)); ellipse(V[0], V[1], 2 * r, 2 * r); } } });
  let ray = (a, col, len, dash) => { stroke(...col); strokeWeight(2.5); if (dash) drawingContext.setLineDash([8, 7]); line(ox, oy, ox + len * Math.sin(a), oy - len * Math.cos(a)); drawingContext.setLineDash([]); }; if (phase13 === 0 && t > 0.6) { ray(face13 + first13, MINT, 2.4 * k); ray(face13 + Math.PI - first13, MINT, 2.4 * k, true); } else if (phase13 === 1) { ray(shown13.from + first13, MINT, 2.4 * k, true); ray(shown13.from + Math.PI - first13, MINT, 2.4 * k, true); } else if (phase13 === 2) ray(aim13, MINT, 2.6 * k);
  seat13box = SEAT13.map((q, i) => { let p = P(q), a = Math.atan2(oy - p[1], ox - p[0]); if (i === who13) { noFill(); stroke(...SPOT); strokeWeight(3); ellipse(p[0], p[1], 74, 74); } headTop(p[0], p[1], 21, a, a, cols[i]); say(i + 1 + '', p[0] - 34, p[1] - 24, KAMI, 15, CENTER); return [p[0] - 36, p[1] - 36, 72, 72]; }); headTop(ox, oy, 32, face13 - Math.PI / 2, face13 - Math.PI / 2, MINT); let gx = Math.max(12, (gap13 * k) / 2 + 14); for (let s of [-1, 1]) { noStroke(); fill(...(s < 0 ? PLUM : MINTD)); ellipse(ox + s * gx * 1.3 * Math.cos(face13), oy + s * gx * 1.3 * Math.sin(face13), 13, 13); }
  let msg = phase13 === 0 ? '1 回め：前か後ろか、まだわからない（2 本の線）' : phase13 === 1 ? '首を回して、もう 1 度聞く' : shown13.err < 0.2 ? 'こちらですね（ずれ ' + fmtN((shown13.err * 180) / Math.PI, 1) + ' 度）' : 'まちがえた方を向いた（ずれ ' + fmtN((shown13.err * 180) / Math.PI, 0) + ' 度）'; say(msg, x + w / 2, y + h - 14, phase13 === 2 && shown13.err >= 0.2 ? [255, 180, 180] : KAMI, 15, CENTER);
}
function board13(x, y, w, h) {
  let X = x + 16, bw = w - 32, h1 = h * 0.24; sheet(x, y, w, h, '2 つのマイクに届いた波'); let n = 420, wave = (a, Y, col, nm) => { let pts = []; for (let i = 0; i < n; i++) pts.push([X + (bw * i) / n, Y - a[i] * h1 * 0.075]); if (onset13) { noStroke(); fill(255, 238, 200); rect(X + (bw * 30) / n, Y - h1 * 0.25, (bw * HEAD13) / n, h1 * 0.5); } stroke(...col); strokeWeight(1.3); clipBox(X, Y - h1 * 0.27, bw, h1 * 0.54, 0, () => polyline(pts)); say(nm, X + 4, Y - h1 * 0.16, col, 13); }; wave(ear13.L, y + 40 + h1 * 0.27, PLUM, '左'); wave(ear13.R, y + 40 + h1 * 0.82, MINTD, '右'); say('使う所：' + (onset13 ? '出だしの 4 ミリ秒（M で全体に）' : '全体の 31 ミリ秒（M で出だしに）'), x + w - 16, y + 25, SPOTD, 13, RIGHT);
  let m = ear13.most, g = { x: X + 34, y: y + h1 + 88, w: bw - 40, h: h * 0.27, x0: -m, x1: m, y0: -0.4, y1: 1 }, xs = ear13.c.map((_, i) => i - m), real = (Math.sin(wrap13(truth13(who13) - (phase13 === 2 ? shown13.from + shown13.probe : phase13 === 1 ? shown13.from : face13))) * gap13 * FS13) / AIR13, tk = Math.round(m / 2); plotAxes(g, 'ずらす量（点。1 点 = 1/48000 秒。右が正）', '重なりぐあい（相互相関）', [-2 * tk + (2 * tk > m ? 1 : 0), -tk, 0, tk, 2 * tk - (2 * tk > m ? 1 : 0)], [0, 0.5, 1]); drawCurve(g, ear13.c, MINTD, 3, xs); stroke(...SPOTD); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(gX(g, real), g.y, gX(g, real), g.y + g.h); drawingContext.setLineDash([]); noStroke(); fill(...ROSE); ellipse(gX(g, ear13.lag), gY(g, Math.max(...ear13.c)), 11, 11); say('点線：ほんとうのずれ', g.x + g.w - 8, g.y + 18, SPOTD, 13, RIGHT);
  let y2 = g.y + g.h + 62, us = (ear13.lag / FS13) * 1e6; say('ずれ ' + fmtN(ear13.lag, 1) + ' 点 = ' + fmtN(us, 0) + ' マイクロ秒', X, y2, INK, 15); say('向き = asin(343 × τ ÷ ' + fmtN(gap13) + ') = ' + fmtN((ear13.side * 180) / Math.PI, 0) + ' 度（右が正）　後ろなら ' + fmtN(180 - (ear13.side * 180) / Math.PI > 180 ? -180 - (ear13.side * 180) / Math.PI : 180 - (ear13.side * 180) / Math.PI, 0) + ' 度', X, y2 + 25, MINTD, 14); say('響き ' + fmtN(echo13, 1) + '　マイクの間 ' + fmtN(gap13) + ' m　最近 ' + rec13.length + ' 回の当たり ' + Math.round(meanOf(rec13) * 100) + ' %', X, y2 + 50, INK, 14); if (y + h - y2 > 110) sayBox('マイクの間が広いほど、同じ向きでもずれが大きく、向きは細かくわかる。声がずっと続くと、響きと重なって、出だしの良さは使えなくなる。', X, y2 + 78, w - 32, DIMC, 13);
}
function mousePressed() { if (!soundOn) startAudio(); let i = seat13box.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; call13(i); } return false; }
function keyPressed() {
  if (key === 'q' || key === 'Q') { toggleSound(); if (soundOn) sound13(who13); return false; } if (commonKey('sound-direction', restart13)) return false;
  if (key >= '1' && key <= '5') call13(+key - 1); else if (key === 'n' || key === 'N') call13(who13); else if (key === RIGHT_ARROW || key === LEFT_ARROW) { echo13 = clampv(Math.round((echo13 + (key === RIGHT_ARROW ? 0.1 : -0.1)) * 10) / 10, 0, 1.4); rec13 = []; call13(who13); } else if (key === UP_ARROW || key === DOWN_ARROW) { gap13 = clampv(Math.round((gap13 + (key === UP_ARROW ? 0.05 : -0.05)) * 100) / 100, 0.05, 0.4); rec13 = []; call13(who13); } else if (key === 'm' || key === 'M') { onset13 = !onset13; rec13 = []; call13(who13); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. → で響きを 1.4 にして、M で「全体」と「出だし」をくらべよう。当たりは、どれだけちがう？
// 2. ↓ でマイクの間を 0.05 m にすると、ずれは何点？　向きの細かさは？
// 3. 5 番の人（後ろ）を呼ぶと、1 回めの線は、どことどこに出る？
// 4. ★ SEAT13 で 2 人を同じ向きに並べると、区別できる？　何があれば区別できる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(51); let hit = true, sgn = true, sym = true, turn = true; for (let i = 0; i < 12; i++) { let d = -20 + Math.floor(i * 3.7), base = Array.from({ length: 900 }, () => randn()), L = base.slice(100, 800), R = base.slice(100 + d, 800 + d), c = match13(L, R, 28, 30, 600); if (Math.abs(peak13(c, 28) - d) > 0.5) hit = false; let q = match13(R, L, 28, 30, 600); if (Math.abs(peak13(q, 28) + d) > 0.5) sgn = false; }
  check('相互相関の山 = 植えたずれ（±0.5 点、12 通り）', hit); check('左右を入れかえると、ずれの符号だけが変わる', sgn); let back = true; for (let a = -80; a <= 80; a += 8) { let r = (a * Math.PI) / 180, lag = (0.2 * Math.sin(r) * FS13) / AIR13; if (!near(side13(lag, 0.2), r, 1e-9)) back = false; if (!near(Math.sin(Math.PI - r), Math.sin(r), 1e-12)) sym = false; }
  check('ずれ → 向きの式は、向き → ずれの式の逆（−80〜80 度）', back); let F = listen13([1.2, 1.6], 0, 0.2, 0, true).lag, B = listen13([1.2, -1.6], 0, 0.2, 0, true).lag; check('前と後ろの同じ向きは、同じずれになる（区別できない）', sym && Math.abs(F - B) < 1); for (let i = 0; i < 40; i++) { let q = wrap13((i / 40) * 2 * Math.PI + 0.01), f = Math.asin(Math.sin(q)), p = probe13(f), g = Math.asin(Math.sin(q - p)); if (Math.abs(wrap13(settle13(0.7, f, p, g) - 0.7 - q)) > 1e-6) turn = false; } check('首を回して聞き直すと、前か後ろかが必ず決まる（40 方向、ずれなし）', turn);
  let far = 0, run = (echo, on) => { let bad = 0; for (let i = 0; i < 24; i++) { let a = -1.2 + (i * 2.4) / 23, s = [2.2 * Math.sin(a), 2.2 * Math.cos(a)], e = Math.abs(listen13(s, 0, 0.2, echo, on).side - a); if (e > 0.15) bad++; else far = Math.max(far, e); } return bad; }, clean = run(0, false), wet = run(1.3, false), on = run(1.3, true); check('響きがなければ、2.2 m の人の向きは 9 度より細かくわかる', clean === 0); check('響きが強いと全体ではまちがえ、出だしだけなら、まちがいが減る', wet >= 4 && on < wet - 2);
  check('マイクの間が広いほど、同じ向きのずれは大きい', Math.abs(listen13([1.5, 1.5], 0, 0.35, 0, true).lag) > Math.abs(listen13([1.5, 1.5], 0, 0.1, 0, true).lag) + 10); rngPop(); reportSelfTest();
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
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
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
  stroke(...LINEC); strokeWeight(1); fill(255, 252, 243); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 音の道具（Web Audio）。クリックか Q で始まり、Q で切れる。全体の音量は小さく、上限つき
const MASTER = 0.09;                     // ★ 全体の音量（0.12 より大きくしても 0.12 で止まる）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.12, MASTER), audioCtx.currentTime, 0.04);
}
let liveNotes = [];                      // 鳴っている音（R や Q ですぐ止めるため）
function hushAll() { if (!audioCtx) return; for (let n of liveNotes) { try { n.g.gain.cancelScheduledValues(audioCtx.currentTime); n.g.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); n.o.stop(audioCtx.currentTime + 0.12); } catch (e) {} } liveNotes = []; }
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; hushAll(); masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.03); } }
function playContour(hz, sec, vol, type) {   // 高さの列 hz を sec 秒で鳴らす（はじめと終わりはなめらかに）
  if (!soundOn || !audioCtx) return; let t = audioCtx.currentTime + 0.02, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type || 'triangle'; vol = Math.min(0.8, vol === undefined ? 0.6 : vol); sec = Math.max(0.08, sec);
  hz.forEach((f, i) => { let q = clampv(f, 80, 2000), at = t + (sec * i) / Math.max(1, hz.length - 1); if (i) o.frequency.linearRampToValueAtTime(q, at); else o.frequency.setValueAtTime(q, at); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, sec / 3)); g.gain.setValueAtTime(vol, t + sec * 0.7); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + sec + 0.05); let me = { o, g }; liveNotes.push(me); o.onended = () => { liveNotes = liveNotes.filter((v) => v !== me); };
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? OKC : [214, 194, 208], 13); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
