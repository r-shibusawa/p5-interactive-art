// ============================================
// 00 意図は 2 方向 ─ 人はロボットの行き先を、ロボットは人の行き先を、1 歩ずつの向きから推定する。2 つの推定は、同時に進む。
// 模型：1 歩の向き（16 方向）は、行き先に近い向きほど出やすい（重み = exp(β × 向きの近さ)）。見た 1 歩ごとに、4 つの行き先の確率をベイズの式で直す。
// 人とロボットの歩き方のくせは、この教材で決めた模型。くわしい手の動きからの推定は 80/08 へ。
// クリック か 1〜4 人の行き先　← → ロボットの行き先　↑↓ はっきりさ β　L ロボットの合図の明かり　N 別の歩き　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const SPOT00 = [[1.3, 1.1, 'お茶'], [6.7, 1.0, '本'], [6.9, 5.2, '花'], [1.1, 5.3, 'ざぶとん']];   // ★ 行き先 [x, y, 名前]（m）
const BETA00 = 2.2, STEP00 = 0.16, TICK00 = 0.32, LAMP00 = 0.55;   // ★ はっきりさ β、1 歩の長さ（m）、1 歩の時間（秒）、合図の明かりが行き先を正しく指す割合
const DIRS00 = 16, ROOM00 = [8, 6.6];
let beta00 = BETA00, lamp00 = false, seed00 = 1, aim00 = [0, 2], pair00 = [], tick00 = 0, rest00 = 0, note00 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { beta00 = BETA00; lamp00 = false; seed00 = 1; aim00 = [0, 2]; begin00(); }
function begin00() { seedRng(700 + seed00); pair00 = [walker00(4.7, 4.0, aim00[0]), walker00(3.4, 2.6, aim00[1])]; tick00 = 0; rest00 = 0; }
function walker00(x, y, aim) { return { x, y, px: x, py: y, th: 0, aim, seen: SPOT00.map(() => 1 / SPOT00.length), log: [], trail: [[x, y]], done: false, lamp: -1 }; }   // seen = 見ている相手が持つ推定

// ---- 1 歩の模型と、ベイズの更新
function dirProb00(x, y, g, beta) {      // 行き先 g の人が、それぞれの向きへ 1 歩ふみ出す確率（足すと 1）
  let a = Math.atan2(SPOT00[g][1] - y, SPOT00[g][0] - x), w = rangeN(DIRS00).map((k) => Math.exp(beta * Math.cos((2 * Math.PI * k) / DIRS00 - a))), s = sumOf(w); return w.map((v) => v / s);
}
function learn00(b, x, y, k, beta, lamp) { // 向き k の 1 歩（と、合図 lamp）を見たあとの確率
  let q = b.map((v, g) => v * dirProb00(x, y, g, beta)[k] * (lamp >= 0 ? lampProb00(lamp, g) : 1)), s = sumOf(q); return q.map((v) => v / s);
}
function lampProb00(i, g) { return i === g ? LAMP00 : (1 - LAMP00) / (SPOT00.length - 1); }   // 行き先が g のとき、明かりが i を指す確率
function pick00(p) { let u = rnd(), k = 0; while (k < p.length - 1 && u >= p[k]) u -= p[k++]; return k; }
function stride00(w, beta, lamp) {
  if (w.done) return; let k = pick00(dirProb00(w.x, w.y, w.aim, beta)), a = (2 * Math.PI * k) / DIRS00; w.lamp = lamp ? pick00(SPOT00.map((_, i) => lampProb00(i, w.aim))) : -1;
  w.seen = learn00(w.seen, w.x, w.y, k, beta, w.lamp); w.px = w.x; w.py = w.y; w.x = clampv(w.x + STEP00 * Math.cos(a), 0.3, ROOM00[0] - 0.3); w.y = clampv(w.y + STEP00 * Math.sin(a), 0.3, ROOM00[1] - 0.3); w.th += clampv(angDiff(a, w.th), -0.7, 0.7); w.log.push(w.seen[w.aim]); w.trail.push([w.x, w.y]);
  let s = SPOT00[w.aim]; if (Math.hypot(s[0] - w.x, s[1] - w.y) < 0.62 || w.log.length > 110) w.done = true;
}

function draw() {
  let dt = frameSec(); tick00 += dt; if (pair00.every((w) => w.done)) { rest00 += dt; if (autoOn && rest00 > 2.4) { seed00++; seedRng(40 + seed00); aim00 = [rndInt(4), rndInt(4)]; lamp00 = seed00 % 3 === 0; begin00(); } }
  while (tick00 >= TICK00) { tick00 -= TICK00; for (let w of pair00) { w.px = w.x; w.py = w.y; } stride00(pair00[0], beta00, false); stride00(pair00[1], beta00, lamp00); }
  shojiBg(); hudTitle('意図は 2 方向', 'クリック か 1〜4 人の行き先　← → ロボットの行き先　↑↓ はっきりさ β　L ロボットの合図の明かり　N 別の歩き　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.63, h = height - 124; scene00(30, 84, lw, h); side00(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
let view00 = { x: 0, y: 0, k: 1 };
function thing00(i, X, Y, k, r) {         // 行き先の品
  noStroke(); fill(...KAGE, 40); ellipse(X + 5, Y + 6, k * 1.0, k * 0.9); fill(...mixCol(FIVE[i], PANEL, 0.72)); ellipse(X, Y, k * 1.0, k * 0.9); fill(...FIVE[i]);
  if (i === 0) { ellipse(X, Y, k * 0.4, k * 0.4); fill(214, 226, 170); ellipse(X, Y, k * 0.3, k * 0.3); } else if (i === 1) { rect(X - k * 0.28, Y - k * 0.2, k * 0.56, k * 0.4, 3); fill(...PANEL); rect(X - k * 0.24, Y - k * 0.16, k * 0.23, k * 0.32); rect(X + k * 0.01, Y - k * 0.16, k * 0.23, k * 0.32); }
  else if (i === 2) for (let q = 0; q < 6; q++) ellipse(X + k * 0.16 * Math.cos(q * 1.05), Y + k * 0.16 * Math.sin(q * 1.05), k * 0.19, k * 0.19); else { rect(X - k * 0.28, Y - k * 0.28, k * 0.56, k * 0.56, k * 0.12); fill(...PANEL); ellipse(X, Y, k * 0.08, k * 0.08); }
  say(SPOT00[i][2], X, Y + k * (r || 0.68), INK, 14, CENTER);
}
function scene00(x, y, w, h) {
  sheet(x, y, w, h, '同じ部屋の、人とロボット'); let v = (view00 = fitView([x + 14, y + 40, w - 28, h - 54], ...ROOM00)), u = clampv(tick00 / TICK00, 0, 1), P = pair00.map((q) => (q.done ? [q.x, q.y] : [q.px + (q.x - q.px) * u, q.py + (q.y - q.py) * u]));
  clipBox(mX(v, 0), mY(v, 0), ROOM00[0] * v.k, ROOM00[1] * v.k, 4, () => {
    tatami([x, y, w, h], v, ...ROOM00); lightGrid(v, ...ROOM00);
    pair00.forEach((q, i) => { q.seen.forEach((p, g) => { if (p < 0.02) return; let s = SPOT00[g], X = mX(v, P[i][0]), Y = mY(v, P[i][1]), a = Math.atan2(mY(v, s[1]) - Y, mX(v, s[0]) - X), L = Math.hypot(mY(v, s[1]) - Y, mX(v, s[0]) - X), d = 0.4 * v.k * p; noStroke(); fill(...(i ? KAKI : AOI), 28 + 90 * p); triangle(X, Y, X + L * Math.cos(a) - d * Math.sin(a), Y + L * Math.sin(a) + d * Math.cos(a), X + L * Math.cos(a) + d * Math.sin(a), Y + L * Math.sin(a) - d * Math.cos(a)); }); });
    SPOT00.forEach((s, i) => thing00(i, mX(v, s[0]), mY(v, s[1]), v.k)); pair00.forEach((q, i) => { stroke(...(i ? KAKID : AOID), 150); strokeWeight(2); polyline(q.trail.slice(0, -1).map((p) => [mX(v, p[0]), mY(v, p[1])]).concat([[mX(v, P[i][0]), mY(v, P[i][1])]])); });
  });
  let [H, R] = pair00, hx = mX(v, P[0][0]), hy = mY(v, P[0][1]), rx = mX(v, P[1][0]), ry = mY(v, P[1][1]); personTop(hx, hy, H.th, v.k * 1.15, AOI, H.done ? null : (H.log.length + u) * 3.1); robotTop(rx, ry, R.th, v.k * 1.1, lamp00 ? 1 : 0.6);
  if (lamp00 && R.lamp >= 0) { let s = SPOT00[R.lamp], a = Math.atan2(s[1] - P[1][1], s[0] - P[1][0]); arrowTo(rx + 0.4 * v.k * Math.cos(a), ry + 0.4 * v.k * Math.sin(a), rx + 0.95 * v.k * Math.cos(a), ry + 0.95 * v.k * Math.sin(a), KAKID, 5, 15); }
  sayTag('人', hx, hy - 0.36 * v.k, AOID); sayTag('ロボット', rx, ry - 0.36 * v.k, KAKID);
}
function side00(x, y, w, h) {
  sheet(x, y, w, h, 'おたがいの、頭の中'); let nm = SPOT00.map((s) => (s[2] === 'ざぶとん' ? 'ざぶ' : s[2])), bh = h * 0.13;
  say('ロボットの推定：人はどこへ？', x + 20, y + 56, AOID, 14); beliefBars(x + 20, y + 68, w - 40, bh, pair00[0].seen, nm, FIVE, aim00[0]); let y2 = y + 68 + bh + 48; say('人の推定（模型）：ロボットはどこへ？', x + 20, y2 - 12, KAKID, 14); beliefBars(x + 20, y2, w - 40, bh, pair00[1].seen, nm, FIVE, aim00[1]); say('太いわく = 本当の行き先', x + w - 20, y2 + bh + 38, DIMC, 12, RIGHT);
  let g = { x: x + 42, y: y2 + bh + 74, w: w - 64, h: h * 0.19, x0: 0, x1: Math.max(30, pair00[0].log.length, pair00[1].log.length), y0: 0, y1: 1 }; plotAxes(g, '歩数', '本当の行き先に置いた確率', [0, 10, 20, 30].filter((t) => t <= g.x1), [0, 0.5, 1]); drawCurve(g, pair00[0].log, AOI, 3); drawCurve(g, pair00[1].log, KAKI, 3); legend(g.x, g.y + g.h + 26, [[AOI, '人の行き先'], [KAKI, 'ロボットの行き先']]);
  let y3 = g.y + g.h + 96; drawKnob('beta', x + 24, y3, w - 48, beta00, 0, 6, 'はっきりさ β（0 = でたらめに歩く）', fmtN(beta00, 1)); if (y3 + 46 < y + h) sayBox(lamp00 ? 'L 合図：入。明かりが行き先を指す（ときどき外れる）。ロボットの側だけ、推定が早くなる。' : 'L 合図：切。どちらも、歩く向きだけが手がかり。', x + 20, y3 + 36, w - 40, DIMC, 13);
}
function mousePressed() {
  if (knobGrab()) { autoOn = false; beta00 = knobValue('beta'); return false; } let mx = unX(view00, mouseX), my = unY(view00, mouseY), i = SPOT00.findIndex((s) => Math.hypot(s[0] - mx, s[1] - my) < 0.75); if (i >= 0) { autoOn = false; send00(0, i); } return false;
}
function mouseDragged() { if (knobHeld) beta00 = knobValue('beta'); return false; }
function mouseReleased() { knobHeld = null; }
function send00(who, g) { aim00 = aim00.slice(); aim00[who] = g; begin00(); }
function keyPressed() {
  if (commonKey('two-way-intent', restart00)) return false;
  if (key >= '1' && key <= '4') send00(0, +key - 1); else if (key === RIGHT_ARROW) send00(1, (aim00[1] + 1) % 4); else if (key === LEFT_ARROW) send00(1, (aim00[1] + 3) % 4); else if (key === UP_ARROW) beta00 = Math.min(6, beta00 + 0.4); else if (key === DOWN_ARROW) beta00 = Math.max(0, beta00 - 0.4); else if (key === 'l' || key === 'L') { lamp00 = !lamp00; begin00(); } else if (key === 'n' || key === 'N') { seed00++; begin00(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. β を 0 にすると、推定はどうなる？ 6 にすると、何歩でわかる？
// 2. 人とロボットを、同じ行き先に向かわせてみよう。だれが先に気づく？
// 3. L で合図を入れて、2 本の線の差を見よう。人にも合図があったら？（視線、指さし、「お茶をとるね」）
// 4. SPOT00 の 2 つの品を近づけると、まちがえやすくなる。わかりやすい部屋とは、どんな部屋？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(3); let sums = true, one = true, order = true;
  for (let r = 0; r < 60; r++) { let b = [0.25, 0.25, 0.25, 0.25], x = rndRange(1, 7), y = rndRange(1, 4), E = []; for (let g = 0; g < 4; g++) if (!near(sumOf(dirProb00(x, y, g, 3)), 1, 1e-12)) one = false; for (let i = 0; i < 6; i++) { let k = rndInt(16); E.push([x, y, k]); b = learn00(b, x, y, k, 2, -1); if (!near(sumOf(b), 1, 1e-12)) sums = false; } let c = [0.25, 0.25, 0.25, 0.25]; for (let e of E.reverse()) c = learn00(c, ...e, 2, -1); if (!c.every((v, i) => near(v, b[i], 1e-9))) order = false; }
  check('1 歩の向きの確率は、足すと 1', one); check('行き先の確率は、何歩見ても足すと 1', sums); check('同じ 6 歩なら、見る順番を変えても推定は同じ', order);
  let flat = learn00([0.1, 0.2, 0.3, 0.4], 2, 2, 5, 0, -1); check('β = 0（でたらめな歩き）なら、見ても推定は変わらない', flat.every((v, i) => near(v, [0.1, 0.2, 0.3, 0.4][i], 1e-12)));
  let run = (lamp, beta) => { let hit = 0, slow = 0; for (let i = 0; i < 120; i++) { let w = walker00(4, 3.2, i % 4); while (!w.done && w.log.length < 40) stride00(w, beta, lamp); if (argMax(w.seen) === w.aim) hit++; let k = w.log.findIndex((v) => v > 0.8); slow += k < 0 ? 40 : k + 1; } return [hit / 120, slow / 120]; }, a = run(false, 2.2), b = run(true, 1), c = run(false, 1);
  check('植えた行き先が、120 回のうち 95 % より多くもどる', a[0] > 0.95); check('合図を足すと、早くわかる（平均の歩数がへる）', b[1] < c[1] - 2); check('はっきり歩くほど、早くわかる', a[1] < c[1] - 3);
  seedRng(9); let q = () => { seedRng(9); let w = walker00(4, 2, 1); for (let i = 0; i < 20; i++) stride00(w, 2, true); return intHash([w.log, [w.x, w.y]]); }; check('同じ種なら、同じ歩きと同じ推定', q() === q()); rngPop(); reportSelfTest();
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
