// ============================================
// 13 合図を育てる ─ ロボットは、ほしい品を ▲ ● ■ の明かりで伝えたい。人は、明かりを見て品をわたす。どの形がどの品か、だれも決めていない。
// 当たったときだけ、使った「品 → 形」と「形 → 品」のくせを 1 ずつ強める（つぼに玉を足す学習）。はじめは 3 回に 1 回のまぐれ。それだけで、2 人の約束が育つ。
// 約束は、組ごとにちがう。いつも 1 対 1 になるとはかぎらず、2 つの品に同じ形を使って、当たりが 3 回に 2 回で止まる組もある。少しずつ忘れると、ぬけ出しやすい。
// クリック 組を選ぶ（1〜9 でも）　← → 速さ　スペース 1 回だけ　F 少し忘れる　N 新しい 12 組　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const GOOD13 = ['お茶', '柿', '本'], SPEED13 = [1, 8, 60, 500], PAIRS13 = 12;   // 速さ = 1 秒に何回か
const START13 = 1, FADE13 = 0.01, MAXT13 = 8000;   // ★ はじめの玉の数、1 回ごとに忘れる割合（F のとき）、止める回数
let pairs13 = [], sel13 = 0, fade13 = false, fast13 = 0, seed13 = 1, owe13 = 0, clock13 = 0, hold13 = 0, play13 = null, anim13 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { sel13 = 0; fade13 = false; fast13 = 0; seed13 = 1; fresh13(); }
function fresh13() { pairs13 = rangeN(PAIRS13).map((i) => pair13(i + 1 + (seed13 - 1) * PAIRS13)); owe13 = 0; clock13 = 0; hold13 = 0; play13 = null; anim13 = 0; }

// ---- 合図の遊び：say[品][形] と take[形][品] は、つぼの玉の数。出る確率は、玉の数の割合
function pair13(seed) { return { seed, state: seed >>> 0 || 1, t: 0, say: rangeN(3).map(() => [START13, START13, START13]), take: rangeN(3).map(() => [START13, START13, START13]), log: [] }; }
function draw13(a) { let u = rnd() * sumOf(a), k = 0; while (k < 2 && u >= a[k]) u -= a[k++]; return k; }
function round13(p, fade) {              // 1 回ぶん。品 g → 形 m → わたされた品 a
  let keep = rngState; rngState = p.state; let g = rndInt(3), m = draw13(p.say[g]), a = draw13(p.take[m]); if (fade) { p.say[g] = p.say[g].map((v) => Math.max(0.02, v * (1 - FADE13))); p.take[m] = p.take[m].map((v) => Math.max(0.02, v * (1 - FADE13))); } if (a === g) { p.say[g][m]++; p.take[m][a]++; } p.t++; p.state = rngState; rngState = keep; if (p.t % 40 === 0 || p.t < 3) p.log.push([p.t, chance13(p)]); return { g, m, a };
}
function chance13(p) { let s = 0; for (let g = 0; g < 3; g++) for (let m = 0; m < 3; m++) s += ((p.say[g][m] / sumOf(p.say[g])) * p.take[m][g]) / sumOf(p.take[m]) / 3; return s; }   // いまのくせで、当たる確率（ちょうどの計算）
function kind13(p) { let c = chance13(p), M = p.say.map(argMax); return c > 0.85 && new Set(M).size === 3 ? 2 : p.t > 1500 && c < 0.75 ? 1 : 0; }   // 2 = 1 対 1 の約束、1 = 途中で止まり気味、0 = 育っている途中

function draw() {
  let dt = frameSec(); if (autoOn) { clock13 += dt; fast13 = clock13 < 7 ? 0 : clock13 < 11 ? 1 : clock13 < 16 ? 2 : 3; if (pairs13[0].t >= MAXT13) { hold13 += dt; if (hold13 > 5) { seed13++; fade13 = seed13 % 2 === 0; sel13 = 0; fresh13(); } } }
  let v = SPEED13[fast13]; if (fast13 === 0) { anim13 += dt; if (anim13 > 1.9 || !play13) { anim13 = 0; if (pairs13[0].t < MAXT13) pairs13.forEach((p, i) => { let q = round13(p, fade13); if (i === sel13) play13 = q; }); } } else { owe13 = Math.min(owe13 + dt * v, 60); while (owe13 >= 1) { owe13--; if (pairs13[0].t < MAXT13) pairs13.forEach((p, i) => { let q = round13(p, fade13); if (i === sel13) play13 = q; }); } anim13 = fast13 === 1 ? 1.2 : 1.5; }
  shojiBg(); hudTitle('合図を育てる', 'クリック 組を選ぶ（1〜9 でも）　← → 速さ　スペース 1 回だけ　F 少し忘れる　N 新しい 12 組　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124, h1 = h * 0.5; night13(30, 84, lw, h1); graph13(30, 100 + h1, lw, h - h1 - 16); many13(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function sign13(i, x, y, s, col) { noStroke(); fill(...col); if (i === 0) triangle(x, y - s * 0.55, x - s * 0.55, y + s * 0.42, x + s * 0.55, y + s * 0.42); else if (i === 1) ellipse(x, y, s, s); else rect(x - s * 0.46, y - s * 0.46, s * 0.92, s * 0.92); }
function good13(i, x, y, s) { noStroke(); if (i === 0) { fill(...KOKE); rect(x - s * 0.36, y - s * 0.42, s * 0.72, s * 0.84, s * 0.12); fill(...PANEL); rect(x - s * 0.36, y - s * 0.2, s * 0.72, s * 0.1); } else if (i === 1) { fill(...KAKI); ellipse(x, y + s * 0.04, s * 0.95, s * 0.82); fill(...KOKE); ellipse(x - s * 0.13, y - s * 0.34, s * 0.3, s * 0.14); ellipse(x + s * 0.13, y - s * 0.34, s * 0.3, s * 0.14); } else { fill(...AOI); rect(x - s * 0.5, y - s * 0.38, s, s * 0.76, s * 0.06); fill(...PANEL); rect(x - s * 0.42, y - s * 0.3, s * 0.39, s * 0.6); rect(x + s * 0.03, y - s * 0.3, s * 0.39, s * 0.6); } }
function night13(x, y, w, h) {            // 夜の座敷：ロボットの明かりと、人のわたす品
  sheet(x, y, w, h); let q = play13 || { g: 0, m: 0, a: 0 }, t = anim13, base = y + h * 0.86, rx = x + w * 0.2, px = x + w * 0.8, s = h * 0.5; clipBox(x + 10, y + 10, w - 20, h - 20, 4, () => { noStroke(); fill(58, 62, 84); rect(x, y, w, h); fill(74, 78, 102); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) rect(x + 16 + (i * w) / 8, y + 14 + j * h * 0.2, w / 8 - 8, h * 0.2 - 7); fill(92, 88, 84); rect(x, base - 6, w, h); if (t > 0.3) { let c = drawingContext, g = c.createRadialGradient(rx, base - s * 0.5, 4, rx, base - s * 0.5, w * 0.5); g.addColorStop(0, 'rgba(255,200,120,0.55)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); } });
  robotSide(rx, base, s, 1, t > 0.3 ? 1 : 0.3); if (t > 0.3) { noStroke(); fill(255, 246, 220); ellipse(rx + s * 0.62, base - s * 0.62, s * 0.5, s * 0.5); sign13(q.m, rx + s * 0.62, base - s * 0.62, s * 0.26, KAKID); } noStroke(); fill(...PANEL, 235); rect(rx - 42, y + 22, 84, 50, 25); ellipse(rx, y + 79, 9, 8); good13(q.g, rx, y + 47, 30); say('ほしい品', rx - 50, y + 52, [226, 226, 232], 13, RIGHT);
  for (let i = 0; i < 3; i++) { let gx = x + w * (0.43 + 0.09 * i), gy = base - 24; noStroke(); fill(...KIR); rect(gx - 24, gy + 16, 48, 12, 2); if (!(t > 0.95 && i === q.a)) good13(i, gx, gy, 30); } personSide(px, base, s * 1.12, AOI, -1, null); if (t > 0.95) { let u = smooth01((t - 0.95) / 0.45), gx = x + w * (0.43 + 0.09 * q.a), X = gx + (rx + s * 0.62 - gx) * u; good13(q.a, X, base - 24 - 34 * Math.sin(Math.PI * u) - 10 * u, 30); } if (t > 1.4) say(q.a === q.g ? '○ 当たり。くせを強める' : '× はずれ', x + w * 0.5, y + h * 0.24, q.a === q.g ? [190, 226, 180] : [246, 180, 170], 17, CENTER); say('組 ' + (sel13 + 1) + '　' + pairs13[sel13].t + ' 回目', x + w - 24, y + 36, PANEL, 14, RIGHT);
}
function web13(p, x, y, w, h, s, big) {   // 品 → 形 → 品 の線。太さ = その確率
  let Y = (i) => y + ((i + 0.5) * h) / 3, X = [x + s * 0.7, x + w / 2, x + w - s * 0.7]; for (let g = 0; g < 3; g++) for (let m = 0; m < 3; m++) { let a = p.say[g][m] / sumOf(p.say[g]), b = p.take[m][g] / sumOf(p.take[m]); if (a > 0.03) { stroke(...KAKI, 60 + 190 * a); strokeWeight((big ? 11 : 5) * a + 0.4); line(X[0] + s * 0.6, Y(g), X[1] - s * 0.6, Y(m)); } if (b > 0.03) { stroke(...AOI, 60 + 190 * b); strokeWeight((big ? 11 : 5) * b + 0.4); line(X[1] + s * 0.6, Y(m), X[2] - s * 0.6, Y(g)); } } for (let i = 0; i < 3; i++) { good13(i, X[0], Y(i), s); sign13(i, X[1], Y(i), s * 0.85, INK); good13(i, X[2], Y(i), s); }
}
function graph13(x, y, w, h) {
  sheet(x, y, w, h, '組 ' + (sel13 + 1) + ' の、いまのくせ'); let p = pairs13[sel13]; web13(p, x + 22, y + 58, w * 0.42, h - 84, Math.min(30, h * 0.1), true); say('ロボット', x + 24, y + 50, KAKID, 13); say('人', x + 22 + w * 0.42, y + 50, AOID, 13, RIGHT);
  let g = { x: x + w * 0.42 + 78, y: y + 52, w: w * 0.58 - 104, h: h - 104, x0: 0, x1: Math.max(200, p.t), y0: 0, y1: 1 }; plotAxes(g, '回数', '当たる確率（うすい線 = ほかの 11 組）', [0, Math.round(g.x1 / 2), g.x1], [0, 1 / 3, 2 / 3, 1].map((v) => +v.toFixed(2))); for (let v of [1 / 3, 2 / 3]) dashLine(g.x, gY(g, v), g.x + g.w, gY(g, v), LINEC, 1.2); pairs13.forEach((q, i) => { if (i !== sel13) drawCurve(g, q.log.map((r) => r[1]), [200, 198, 196], 1.2, q.log.map((r) => r[0])); }); drawCurve(g, p.log.map((r) => r[1]), KAKI, 3.5, p.log.map((r) => r[0])); say('いま ' + Math.round(chance13(p) * 100) + ' %', g.x, g.y + g.h + 34, INK, 14);
}
let cell13 = [];
function many13(x, y, w, h) {
  sheet(x, y, w, h, '12 組の約束（線 = いちばん出やすい組み合わせ）'); cell13 = []; let cw = (w - 28) / 3, ch = (h - 168) / 4, K = pairs13.map(kind13); pairs13.forEach((p, i) => { let b = [x + 14 + (i % 3) * cw + 3, y + 40 + Math.floor(i / 3) * ch + 3, cw - 6, ch - 6]; cell13.push(b); noStroke(); fill(...(K[i] === 2 ? [226, 234, 220] : K[i] === 1 ? [248, 224, 216] : [241, 239, 233])); rect(...b, 4); if (i === sel13) { noFill(); stroke(...INK); strokeWeight(2.5); rect(...b, 4); } say(String(i + 1), b[0] + 7, b[1] + 16, INK, 12); say(Math.round(chance13(p) * 100) + ' %', b[0] + b[2] - 7, b[1] + 16, INK, 12, RIGHT); web13(p, b[0] + 8, b[1] + 20, b[2] - 16, b[3] - 26, Math.min(15, ch * 0.13), false); });
  let y2 = y + h - 106, kinds = new Set(pairs13.filter((_, i) => K[i] === 2).map((p) => p.say.map(argMax).join())); say('1 対 1 の約束 ' + K.filter((k) => k === 2).length + ' 組（' + kinds.size + ' 種類）', x + 18, y2, OKC, 14); say('途中で止まり気味 ' + K.filter((k) => k === 1).length + ' 組', x + 18, y2 + 22, BADC, 14); say('速さ 1 秒に ' + SPEED13[fast13] + ' 回　　F 少し忘れる：' + (fade13 ? '入' : '切'), x + 18, y2 + 46, INK, 13); sayBox('どの種類の約束も、同じだけよく伝わる。よいのは、2 人がそろっていること。', x + 18, y2 + 62, w - 36, DIMC, 13);
}
function mousePressed() { let i = cell13.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { sel13 = i; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('convention', restart13)) return false;
  if (key >= '1' && key <= '9') sel13 = +key - 1; else if (key === RIGHT_ARROW) fast13 = Math.min(3, fast13 + 1); else if (key === LEFT_ARROW) fast13 = Math.max(0, fast13 - 1); else if (key === ' ') { fast13 = 0; anim13 = 0; pairs13.forEach((p, i) => { let q = round13(p, fade13); if (i === sel13) play13 = q; }); } else if (key === 'f' || key === 'F') fade13 = !fade13; else if (key === 'n' || key === 'N') { seed13++; fresh13(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 12 組のうち、同じ約束になった組はいくつ？ 組を入れかえて話したら、通じる？
// 2. 「途中で止まり気味」の組の線を見よう。どの 2 つの品に、同じ形を使っている？
// 3. F で少し忘れるようにして N。止まる組はへる？ まったく忘れないのは、よいこと？
// 4. 友だちと、声を出さずに「お茶・柿・本」の合図を作ってみよう。何回で決まる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let p0 = pair13(5); check('はじめは、3 回に 1 回のまぐれ', near(chance13(p0), 1 / 3, 1e-12)); let go = (seed, T, fade) => { let p = pair13(seed), win = 0; for (let t = 0; t < T; t++) { let q = round13(p, fade); if (q.g === q.a) win++; } p.win = win; return p; };
  let ok = true; for (let s = 1; s <= 20; s++) { let p = go(s, 500, false); if (!near(sumOf(p.say.flat()), 9 + p.win) || !near(sumOf(p.take.flat()), 9 + p.win)) ok = false; } check('つぼの玉は、当たった回数だけ増える（忘れないとき）', ok); let T = rangeN(40).map((i) => go(i + 1, 5000, false)), one = T.filter((p) => kind13(p) === 2), stuck = T.filter((p) => kind13(p) === 1); check('40 組の 6 割より多くが、1 対 1 の約束になる', one.length > 24); check('途中で止まり気味の組もある（全部がうまくいくわけではない）', stuck.length >= 2 && stuck.length < 14); check('約束の中身は、組ごとにちがう（6 種類のうち 4 つ以上）', new Set(one.map((p) => p.say.map(argMax).join())).size >= 4);
  let pool = { say: [[1, 0, 0], [1, 0, 0], [0, 1, 0]], take: [[1, 0, 0], [0, 0, 1], [1, 1, 1]] }, full = { say: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], take: [[0, 0, 1], [1, 0, 0], [0, 1, 0]] }; check('2 つの品に同じ形なら 3 分の 2、1 対 1 なら、どの約束でも 1', near(chance13(pool), 2 / 3, 1e-12) && near(chance13(full), 1, 1e-12)); let p = go(3, 3000, false), hit = 0, q = { ...p, say: p.say, take: p.take }; rngPush(4); for (let i = 0; i < 20000; i++) { let g = rndInt(3); if (draw13(q.take[draw13(q.say[g])]) === g) hit++; } rngPop(); check('当たる確率の式が、2 万回ためした割合と合う', near(hit / 20000, chance13(p), 0.015)); let F = rangeN(40).map((i) => go(i + 1, 5000, true)); check('少し忘れるほうが、止まる組は少ない', F.filter((q) => chance13(q) < 0.75).length < T.filter((q) => chance13(q) < 0.75).length); reportSelfTest();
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
