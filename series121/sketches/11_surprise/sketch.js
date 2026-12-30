// ============================================
// 11 おどろきを測る ─ 見ている人は、ロボットの次の 1 歩を確率で予想している。実際の 1 歩の、予想の確率が p なら、おどろきは −log2(p) ビット。
// 影の花びら = 次の 1 歩の予想。予想どおりなら針は小さく、思わぬ向きなら大きくふれる。急に用事が変わると、しばらく大きい。
// おどろきの平均は、予想の模型が本当の歩き方と同じときに、いちばん小さい。歩き方の迷いの分だけは、かならず残る。予測しやすい動きと、意図の伝わる動きのちがいは 80/10 へ。
// 1〜4 歩き方　← → 見る人の予想の強さ　↑↓ ロボットの歩きのはっきりさ　クリック 行き先　N 別の歩き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const WAY11 = ['まっすぐ', 'ふらふら', '遠回り', '途中で用事が変わる'], SPOT11 = [[1.2, 0.9], [5, 0.7], [8.8, 0.9], [9.1, 4.3], [0.9, 4.3]], NAME11 = ['灯ろう', '池', '松', '木戸', '井戸'];
const TRUE11 = 3, GUESS11 = 3, DIRS11 = 8, STEP11 = 0.22, TICK11 = 0.3, HAZ11 = 0.04, ROOM11 = [10, 5];   // ★ 歩きのはっきりさ β、見る人が思う β、向きの数、1 歩（m）、1 歩の時間（秒）、「用事が変わるかも」の割合
let way11 = 0, true11 = TRUE11, guess11 = GUESS11, seed11 = 1, botB = null, tick11 = 0, tape11 = [], rest11 = 0, sum11 = [[0, 0], [0, 0], [0, 0], [0, 0]];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 0; true11 = TRUE11; guess11 = GUESS11; seed11 = 1; tape11 = []; sum11 = sum11.map(() => [0, 0]); begin11(); }
function begin11(aim) { seedRng(2100 + seed11); let g = aim === undefined ? rndInt(5) : aim; botB = { x: 5, y: 3.4, px: 5, py: 3.4, th: 0, aim: g, via: way11 === 2 ? [rndRange(2.4, 7.6), g < 3 ? 4.2 : 1.4] : null, b: SPOT11.map(() => 0.2), n: 0, turnAt: way11 === 3 ? 9 : -1, done: false, trail: [[5, 3.4, 0]] }; tick11 = 0; rest11 = 0; }

// ---- 歩きの模型、見る人の予想、おどろき
function dirProb11(x, y, tx, ty, beta) { let a = Math.atan2(ty - y, tx - x), w = rangeN(DIRS11).map((k) => Math.exp(beta * Math.cos((k * Math.PI) / 4 - a))), s = sumOf(w); return w.map((v) => v / s); }
function guessNext11(b, x, y, beta) { let q = new Array(DIRS11).fill(0); b.forEach((p, g) => dirProb11(x, y, ...SPOT11[g], beta).forEach((v, k) => (q[k] += p * v))); return q; }   // 見る人の予想：行き先の推定で混ぜる
function bits11(p) { return -Math.log2(Math.max(p, 1e-12)); }
function learn11(b, x, y, k, beta) { let q = b.map((v, g) => ((1 - HAZ11) * v + (HAZ11 * (1 - v)) / 4) * dirProb11(x, y, ...SPOT11[g], beta)[k]), s = sumOf(q); return q.map((v) => v / s); }
function crossBits11(p, q) { let s = 0; p.forEach((v, i) => (s += v > 0 ? v * bits11(q[i]) : 0)); return s; }   // 本当の割合が p、予想が q のときの、おどろきの平均
function pick11(p) { let u = rnd(), k = 0; while (k < p.length - 1 && u >= p[k]) u -= p[k++]; return k; }
function stride11(r) {
  let beta = way11 === 1 ? 0.4 : true11, q = guessNext11(r.b, r.x, r.y, guess11), T = r.via || SPOT11[r.aim]; if (r.n === r.turnAt) { r.aim = (r.aim + 2 + rndInt(2)) % 5; T = SPOT11[r.aim]; } if (r.via && Math.hypot(r.via[0] - r.x, r.via[1] - r.y) < 0.5) { r.via = null; T = SPOT11[r.aim]; } let k = pick11(dirProb11(r.x, r.y, ...T, beta)), s = bits11(q[k]); r.b = learn11(r.b, r.x, r.y, k, guess11); r.px = r.x; r.py = r.y; r.x = clampv(r.x + STEP11 * Math.cos((k * Math.PI) / 4), 0.4, ROOM11[0] - 0.4); r.y = clampv(r.y + STEP11 * Math.sin((k * Math.PI) / 4), 0.4, ROOM11[1] - 0.4); r.th = (k * Math.PI) / 4; r.n++; r.trail.push([r.x, r.y, s]); r.last = s; tape11.push({ s, way: way11, start: r.n === 1 }); if (tape11.length > 130) tape11.shift(); sum11[way11][0]++; sum11[way11][1] += s; if (Math.hypot(SPOT11[r.aim][0] - r.x, SPOT11[r.aim][1] - r.y) < 0.6 || r.n > 80) r.done = true;
}

function draw() {
  let dt = frameSec(); tick11 += dt; if (botB.done) { rest11 += dt; if (rest11 > 1.2) { seed11++; if (autoOn) way11 = (seed11 - 1) % 4; begin11(); } } while (tick11 >= TICK11) { tick11 -= TICK11; if (botB.done) { botB.px = botB.x; botB.py = botB.y; } else stride11(botB); }
  shojiBg(); hudTitle('おどろきを測る', '1〜4 歩き方　← → 見る人の予想の強さ　↑↓ ロボットの歩きのはっきりさ　クリック 行き先　N 別の歩き　A 自動　R はじめから　S 画像を保存'); drawChips(WAY11, way11, 30, 85);
  let W = width - 60, lw = W * 0.66, h = height - 162, h1 = h * 0.64; yard11(30, 122, lw, h1); side11(48 + lw, 122, W - lw - 18, h); paper11(30, 138 + h1, lw, h - h1 - 16); autoBadge(); drawSelfTest();
}
let view11 = { x: 0, y: 0, k: 1 };
function heat11(s) { return s < 2 ? mixCol(KOKE, KARASHI, s / 2) : mixCol(KARASHI, BADC, (s - 2) / 3); }
function yard11(x, y, w, h) {             // 石庭：砂の筋と、飛び石のような足あと（色 = おどろき）
  sheet(x, y, w, h); let v = (view11 = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM11)), k = v.k, r = botB, u = clampv(tick11 / TICK11, 0, 1), px = mX(v, r.px + (r.x - r.px) * u), py = mY(v, r.py + (r.y - r.py) * u); clipBox(mX(v, 0), mY(v, 0), ROOM11[0] * k, ROOM11[1] * k, 4, () => {
    noStroke(); fill(224, 220, 208); rect(mX(v, 0), mY(v, 0), ROOM11[0] * k, ROOM11[1] * k); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,116,104,0.2)'; c.lineWidth = 1.2; for (let j = 0; j < 34; j++) { c.beginPath(); for (let i = 0; i <= 50; i++) { let X = i / 5, Y = j * 0.155, z = Y + 0.2 * Math.exp(-((X - 5) ** 2) / 3) * Math.sin(Y * 1.6) + 0.04 * Math.sin(X * 1.7 + j * 0.2); i ? c.lineTo(mX(v, X), mY(v, z)) : c.moveTo(mX(v, X), mY(v, z)); } c.stroke(); } c.restore();
    SPOT11.forEach((s, i) => { let X = mX(v, s[0]), Y = mY(v, s[1]); noStroke(); fill(...KAGE, 26 + 110 * r.b[i]); ellipse(X + 4, Y + 5, k * (0.7 + 0.8 * r.b[i]), k * (0.6 + 0.7 * r.b[i])); if (i === 1) { fill(146, 176, 194); ellipse(X, Y, k * 0.95, k * 0.62); fill(255, 255, 255, 90); ellipse(X - 6, Y - 4, k * 0.4, k * 0.1); } else if (i === 2) { fill(...mixCol(KOKE, INK, 0.25)); for (let q = 0; q < 6; q++) ellipse(X + 0.2 * k * Math.cos(q * 1.05), Y + 0.2 * k * Math.sin(q * 1.05), k * 0.34, k * 0.3); } else { fill(...(i === 3 ? KIR : [138, 136, 134])); rect(X - k * 0.26, Y - k * 0.26, k * 0.52, k * 0.52, i === 4 ? k * 0.26 : 3); fill(...(i === 0 ? [255, 224, 150] : INK)); rect(X - k * 0.12, Y - k * 0.12, k * 0.24, k * 0.24, i === 4 ? k * 0.12 : 2); } say(NAME11[i], X, Y + k * 0.62, INK, 13, CENTER); if (i === r.aim) { noFill(); stroke(...INK); strokeWeight(2); ellipse(X, Y, k * 1.02, k * 0.92); } });
    r.trail.slice(1).forEach((q) => { noStroke(); fill(...heat11(q[2])); ellipse(mX(v, q[0]), mY(v, q[1]), 8 + 3.2 * Math.min(6, q[2]), 7 + 2.8 * Math.min(6, q[2])); }); if (!r.done) { let q = guessNext11(r.b, r.x, r.y, guess11); q.forEach((p, i) => { push(); translate(px, py); rotate((i * Math.PI) / 4); noStroke(); fill(...KAGE, 40 + 130 * p); ellipse(k * (0.3 + 0.62 * Math.sqrt(p)), 0, k * (0.3 + 1.1 * Math.sqrt(p)), k * 0.34 * (0.5 + Math.sqrt(p))); pop(); }); } });
  robotTop(px, py, r.th, k * 0.95, 0.8); let hx = mX(v, 5), hy = mY(v, 4.72); personTop(hx, hy, Math.atan2(py - hy, px - hx), k * 0.95, AOI); let s = r.last || 0; if (r.n) sayTag(s > 3.6 ? 'えっ、そっち？' : s > 2 ? 'おや' : 'やっぱり', hx, hy - 0.36 * k, s > 3.6 ? BADC : AOID);
}
function paper11(x, y, w, h) {            // 記録紙：1 歩ごとのおどろき
  sheet(x, y, w, h, 'おどろきの記録（ビット）'); let gx = x + 40, gy = y + 40, gw = w - 60, gh = h - 60, Y = (s) => gy + gh - (Math.min(s, 7) / 7) * gh; noStroke(); fill(249, 246, 238); rect(gx, gy, gw, gh, 3); for (let q of [0, 2, 4, 6]) { stroke(...LINEC); strokeWeight(1); line(gx, Y(q), gx + gw, Y(q)); say(String(q), gx - 8, Y(q) + 4, DIMC, 12, RIGHT); } dashLine(gx, Y(3), gx + gw, Y(3), DIMC, 1); say('3 = 8 方向をあてずっぽう', gx + gw - 4, Y(3) - 4, DIMC, 12, RIGHT); let bw = gw / 130; tape11.forEach((t, i) => { noStroke(); fill(...heat11(t.s)); let X = gx + i * bw; rect(X, Y(t.s), Math.max(2, bw - 1), gy + gh - Y(t.s)); if (t.start) { stroke(...INK); strokeWeight(1); line(X - 1, gy, X - 1, gy + gh); noStroke(); say(String(t.way + 1), X + 3, gy + 13, INK, 12); } });
}
function side11(x, y, w, h) {
  sheet(x, y, w, h, '歩き方ごとの平均'); WAY11.forEach((n, i) => { let [c, s] = sum11[i], m = c ? s / c : 0, Y = y + 52 + i * 26; sayFit(i + 1 + ' ' + n, x + 18, Y, 142, i === way11 ? INK : DIMC, 13); hbar(x + 166, Y - 9, w - 236, 10, m / 5, heat11(m)); say(c ? fmtN(m) : '─', x + w - 18, Y, INK, 13, RIGHT); });
  let xs = rangeN(41).map((i) => i * 0.2), p = dirProb11(5, 3.4, ...SPOT11[2], true11), Q = xs.map((b) => crossBits11(p, dirProb11(5, 3.4, ...SPOT11[2], b))), H = crossBits11(p, p), g = { x: x + 44, y: y + 196, w: w - 64, h: h * 0.27, x0: 0, x1: 8, y0: 0, y1: Math.max(4, Math.min(8, Math.max(...Q))) }; plotAxes(g, '見る人が思う β', 'おどろきの平均（行き先を知っているとき）', [0, 2, 4, 6, 8], [0, 2, 4]); clipBox(g.x, g.y, g.w, g.h, 3, () => { noStroke(); fill(...PALA); rect(g.x, gY(g, H), g.w, g.y + g.h - gY(g, H)); drawCurve(g, Q, KAKI, 3.5, xs); }); dashLine(gX(g, true11), g.y, gX(g, true11), g.y + g.h, INK, 1.4); let cb = crossBits11(p, dirProb11(5, 3.4, ...SPOT11[2], guess11)); noStroke(); fill(...INK); ellipse(gX(g, guess11), gY(g, cb), 12, 12); say('かならず残る分 ' + fmtN(H), g.x + 8, g.y + g.h - 8, AOID, 12); say('本当の β', clampv(gX(g, true11), g.x + 30, g.x + g.w - 30), g.y + 14, INK, 12, CENTER);
  let y3 = g.y + g.h + 76; drawKnob('guess', x + 22, y3, w - 44, guess11, 0, 8, '見る人が思う β（予想の強さ）', fmtN(guess11, 1)); drawKnob('true', x + 22, y3 + 44, w - 44, true11, 0.2, 8, 'ロボットの本当の β（はっきりさ）', fmtN(true11, 1)); if (y3 + 130 < y + h) sayBox('線の谷は、いつも本当の β の所。強く決めつけすぎても、うたがいすぎても、おどろきは増える。', x + 20, y3 + 70, w - 40, DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { autoOn = false; way11 = c; begin11(); return false; } let k = knobGrab(); if (k) { autoOn = false; slide11(k); return false; } let mx = unX(view11, mouseX), my = unY(view11, mouseY), i = SPOT11.findIndex((s) => Math.hypot(s[0] - mx, s[1] - my) < 0.6); if (i >= 0) { autoOn = false; if (botB.done) begin11(i); else botB.aim = i; } return false; }
function mouseDragged() { if (knobHeld) slide11(knobHeld); return false; }
function mouseReleased() { knobHeld = null; }
function slide11(k) { if (k === 'guess') guess11 = knobValue(k); else true11 = knobValue(k); }
function keyPressed() {
  if (commonKey('surprise', restart11)) return false;
  if (key >= '1' && key <= '4') { way11 = +key - 1; begin11(); } else if (key === RIGHT_ARROW) guess11 = Math.min(8, guess11 + 0.4); else if (key === LEFT_ARROW) guess11 = Math.max(0, guess11 - 0.4); else if (key === UP_ARROW) true11 = Math.min(8, true11 + 0.4); else if (key === DOWN_ARROW) true11 = Math.max(0.2, true11 - 0.4); else if (key === 'n' || key === 'N') { seed11++; begin11(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 と 4 で、記録紙の山の形をくらべよう。4 の山は、何歩つづく？
// 2. 見る人の β を 0 にすると、おどろきはいつも何ビット？ なぜ？
// 3. 見る人の β を 8 にして、2（ふらふら）を見よう。決めつけの強い人は、どうなる？
// 4. おどろきが小さい動きは、いつもよい動き？ サプライズの誕生日や、おどりなら？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(21); let one = true, gibbs = true, eq = true; for (let i = 0; i < 200; i++) { let x = rndRange(2, 8), y = rndRange(1.5, 3.5), p = dirProb11(x, y, ...SPOT11[rndInt(5)], rndRange(0, 6)), b = rangeN(5).map(() => rnd() + 0.01), z = sumOf(b), q = guessNext11(b.map((v) => v / z), x, y, rndRange(0, 6)); if (!near(sumOf(p), 1, 1e-12) || !near(sumOf(q), 1, 1e-12)) one = false; if (crossBits11(p, q) < crossBits11(p, p) - 1e-12) gibbs = false; if (crossBits11(p, q) < crossBits11(p, p) + 1e-6 && Math.max(...p.map((v, k) => Math.abs(v - q[k]))) > 0.01) eq = false; }
  check('歩きの確率も、予想の確率も、足すと 1', one); check('おどろきの平均は、本当の割合で予想したときより小さくならない（200 組）', gibbs && eq); let low = true; for (let t of [1, 2, 3, 5]) { let p = dirProb11(5, 3.4, ...SPOT11[2], t), B = rangeN(81).map((i) => i / 10), Q = B.map((b) => -crossBits11(p, dirProb11(5, 3.4, ...SPOT11[2], b))); if (!near(B[argMax(Q)], t, 0.051)) low = false; } check('谷の場所は、本当の β（1・2・3・5 で）', low); check('半分の確率なら 1 ビット、8 分の 1 なら 3 ビット', near(bits11(0.5), 1) && near(bits11(0.125), 3)); let q0 = guessNext11([0.2, 0.2, 0.2, 0.2, 0.2], 3, 2, 0); check('β = 0 の予想なら、どの 1 歩も 3 ビット', q0.every((v) => near(bits11(v), 3, 1e-9)));
  let keep = [way11, true11, guess11, botB, tape11, sum11, seed11], mean = (w) => { way11 = w; tape11 = []; sum11 = sum11.map(() => [0, 0]); let after = [0, 0]; for (let s = 1; s <= 40; s++) { seed11 = 500 + s; begin11(); while (!botB.done) stride11(botB); botB.trail.slice(1).forEach((q, i) => { if (i >= 9 && i < 14) { after[0]++; after[1] += q[2]; } }); } return [sum11[w][1] / sum11[w][0], after[1] / after[0]]; }; true11 = guess11 = 3; let a = mean(0), b = mean(1), d = mean(3); check('ふらふら歩きは、まっすぐよりおどろきが大きい', b[0] > a[0] + 1); check('用事が変わった直後の 5 歩は、同じころのまっすぐより、おどろきが大きい', d[1] > a[1] + 1); [way11, true11, guess11, botB, tape11, sum11, seed11] = keep; rngPop(); reportSelfTest();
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
let shojiPic = null;
function shojiBg() {                     // 障子ごしの光：紙、組子の影、枝の影（大きさが変わったときだけ描き直す）
  if (!shojiPic || shojiPic.width !== width || shojiPic.height !== height) {
    if (shojiPic) shojiPic.remove(); shojiPic = createGraphics(width, height); shojiPic.background(...WASHI); let c = shojiPic.drawingContext, W = width, H = height, g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,252,242,0.9)'); g.addColorStop(1, 'rgba(196,200,210,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(66,72,94,0.075)'; for (let x = W * 0.045; x < W; x += W / 11) c.fillRect(x, 0, 7, H); for (let y = 24; y < H; y += H / 5.6) c.fillRect(0, y, W, 6);
    let twig = (x, y, a, L, w) => { if (L < 24) return; let X = x + L * Math.cos(a), Y = y + L * Math.sin(a); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (L < 30) { c.beginPath(); c.ellipse(X, Y, 17, 6, a + 0.5, 0, 7); c.fill(); } twig(X, Y, a + 0.5, L * 0.66, w * 0.66); twig(X, Y, a - 0.32, L * 0.8, w * 0.66); };
    c.strokeStyle = c.fillStyle = 'rgba(66,72,94,0.055)'; c.lineCap = 'round'; twig(W + 10, H * 0.02, 2.75, W * 0.12, 13);
  }
  image(shojiPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな障子の印）と、操作の説明
  noStroke(); fill(...INK); rect(28, 20, 22, 26, 2); fill(...PANEL); for (let i = 0; i < 4; i++) rect(30.5 + (i % 2) * 9, 22.5 + (i >> 1) * 11, 8, 10); fill(...KAKI); rect(39.5, 33.5, 8, 10); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い紙と、やわらかい影（ttl = 見出し）
  noStroke(); fill(...KAGE, 22); rect(x + 7, y + 8, w, h, 4); fill(...KAGE, 26); rect(x + 3, y + 4, w, h, 4); fill(...PANEL); rect(x, y, w, h, 4);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 4); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...AOI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? KAKI : AOI)); ellipse(x + w * u, y, 16, 16);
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
  stroke(...LINEC); strokeWeight(1); fill(246, 244, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function tatami(b, v, wm, hm) {          // たたみの部屋（広さ wm × hm メートル、1 枚は 2 × 1 m）
  noStroke(); fill(214, 214, 186); rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); let c = drawingContext; c.save(); c.beginPath(); c.rect(mX(v, 0), mY(v, 0), wm * v.k, hm * v.k); c.clip();
  for (let j = 0; j < hm; j++) for (let i = -1; i < wm / 2 + 1; i++) { let x = i * 2 + (j % 2), X = mX(v, x), Y = mY(v, j); c.fillStyle = (i + j) % 2 ? 'rgba(255,255,240,0.16)' : 'rgba(120,128,90,0.05)'; c.fillRect(X, Y, 2 * v.k, v.k); c.fillStyle = 'rgba(70,84,84,0.42)'; c.fillRect(X, Y, 2 * v.k, 0.045 * v.k); c.fillRect(X, Y + 0.955 * v.k, 2 * v.k, 0.045 * v.k); } c.restore();
}
function lightGrid(v, wm, hm) { noStroke(); fill(255, 250, 232, 46); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(mX(v, wm * (0.12 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + j * hm * 0.1), mY(v, hm * (0.08 + 0.2 * j)), mX(v, wm * (0.235 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j)), mX(v, wm * (0.12 + 0.13 * i) + (j + 0.9) * hm * 0.1), mY(v, hm * (0.26 + 0.2 * j))); }   // 床に落ちる、障子ごしの光
// ---- 絵の道具：人（青ねずみ）とロボット（あんどんの形）。Top = 上から、Side = 横から。th = 向き（ラジアン）
function castShade(x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = css(KAGE, 0.2); c.lineCap = 'round'; c.lineWidth = r * 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 2.6, y + r * 1.8); c.stroke(); c.restore(); }
function personTop(x, y, th, k, col, gait) {   // 上から見た人。(x, y) = 画面の場所、k = 1 m のピクセル数、gait = 足の動き
  castShade(x, y, 0.18 * k); push(); translate(x, y); rotate(th); noStroke(); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.14 * k; fill(...INK); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || AOI)); ellipse(0, 0, 0.29 * k, 0.54 * k); fill(56, 52, 56); ellipse(0.01 * k, 0, 0.25 * k, 0.24 * k); fill(...PANEL); triangle(0.22 * k, 0, 0.1 * k, -0.06 * k, 0.1 * k, 0.06 * k); pop();
}
function robotTop(x, y, th, k, lit) {    // 上から見たロボット：四角いあんどん。lit = 明かりの強さ 0〜1
  castShade(x, y, 0.25 * k); if (lit === undefined) lit = 0.7; let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y, 0.1 * k, x, y, 0.62 * k); g.addColorStop(0, 'rgba(255,190,110,' + 0.6 * lit + ')'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 0.62 * k, 0, 7); c.fill(); c.restore();
  push(); translate(x, y); rotate(th); noStroke(); fill(...INK); rect(-0.27 * k, -0.27 * k, 0.54 * k, 0.54 * k, 0.09 * k); fill(...mixCol(KAKI, [255, 214, 150], lit * 0.5)); rect(-0.22 * k, -0.22 * k, 0.44 * k, 0.44 * k, 0.05 * k); fill(...INK); rect(-0.22 * k, -0.02 * k, 0.3 * k, 0.04 * k); rect(0.08 * k, -0.22 * k, 0.05 * k, 0.44 * k); fill(255, 250, 230); ellipse(0.17 * k, -0.1 * k, 0.07 * k, 0.1 * k); ellipse(0.17 * k, 0.1 * k, 0.07 * k, 0.1 * k); pop();
}
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。(x, y) = 足もと、s = 高さ、dir = −1 左向き、1 右向き、0 正面、2 うしろ姿
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.11, back = dir === 2, d = back ? 0 : dir || 0; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.075); line(x - s * 0.03, y - s * 0.36, x - s * 0.05 - q, y - s * 0.03); line(x + s * 0.03, y - s * 0.36, x + s * 0.05 + q, y - s * 0.03); noStroke();
  fill(...(col || AOI)); beginShape(); vertex(x - s * 0.1, y - s * 0.76); vertex(x + s * 0.1, y - s * 0.76); vertex(x + s * 0.16, y - s * 0.28); vertex(x - s * 0.16, y - s * 0.28); endShape(CLOSE); stroke(...mixCol(col || AOI, INK, 0.25)); strokeWeight(s * 0.06); line(x + d * s * 0.02, y - s * 0.68, x + d * s * 0.09 + q * 0.6, y - s * 0.4); noStroke();
  fill(238, 208, 182); ellipse(x, y - s * 0.87, s * 0.2, s * 0.23); fill(56, 52, 56); if (back) ellipse(x, y - s * 0.88, s * 0.22, s * 0.23); arc(x - d * s * 0.012, y - s * 0.885, s * 0.22, s * 0.23, Math.PI, 2 * Math.PI); if (d) triangle(x - d * s * 0.108, y - s * 0.885, x - d * s * 0.108, y - s * 0.78, x - d * s * 0.01, y - s * 0.885);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：車のついた、あんどん
  let d = dir || 0, w = s * 0.46; if (lit === undefined) lit = 0.7; noStroke(); fill(...KAGE, 34); ellipse(x, y, s * 0.6, s * 0.08); let c = drawingContext; c.save(); let g = c.createRadialGradient(x, y - s * 0.5, s * 0.1, x, y - s * 0.5, s * 0.75); g.addColorStop(0, 'rgba(255,186,104,' + 0.5 * lit + ')'); g.addColorStop(1, 'rgba(255,186,104,0)'); c.fillStyle = g; c.fillRect(x - s, y - s * 1.3, s * 2, s * 1.4); c.restore();
  fill(...INK); ellipse(x - w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); ellipse(x + w * 0.3, y - s * 0.05, s * 0.12, s * 0.12); rect(x - w * 0.56, y - s * 0.16, w * 1.12, s * 0.08, 3); rect(x - w * 0.5, y - s * 0.86, w, s * 0.72, 4); rect(x - w * 0.6, y - s * 0.9, w * 1.2, s * 0.07, 3); fill(...mixCol(KAKI, [255, 216, 156], lit * 0.75)); rect(x - w * 0.42, y - s * 0.81, w * 0.84, s * 0.62, 2);
  stroke(...INK, 120); strokeWeight(1.2); line(x - w * 0.42, y - s * 0.4, x + w * 0.42, y - s * 0.4); line(x - w * 0.14, y - s * 0.4, x - w * 0.14, y - s * 0.19); line(x + w * 0.14, y - s * 0.4, x + w * 0.14, y - s * 0.19); noStroke(); fill(...INK); ellipse(x + d * w * 0.16 - w * 0.16, y - s * 0.6, s * 0.05, s * 0.1); ellipse(x + d * w * 0.16 + w * 0.16, y - s * 0.6, s * 0.05, s * 0.1);
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 4); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function beliefBars(x, y, w, h, b, names, cols, mark) {   // 推定（確率）を影の柱で。mark = 本当の番号
  let n = b.length, bw = w / n; for (let i = 0; i < n; i++) { noStroke(); fill(...KAGE, 20); rect(x + i * bw + 3, y, bw - 6, h, 2); fill(...cols[i % cols.length]); let hh = Math.max(2, h * b[i]); rect(x + i * bw + 3, y + h - hh, bw - 6, hh, 2); say(names[i], x + (i + 0.5) * bw, y + h + 16, i === mark ? INK : DIMC, 12, CENTER); if (i === mark) { noFill(); stroke(...INK); strokeWeight(1.6); rect(x + i * bw + 3, y, bw - 6, h, 2); } }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? KAKID : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
