// ============================================
// 09 ロボットの合図 ─ 「右へ曲がります」を、どう見せる？ 矢印の光・床の投影・首の向き・音。どこに立つ人に、どの合図がわかるかを、部屋の地図にぬる。
// 見る合図は、見かけの大きさ（目からの角度）がじゅうぶん大きく、棚にさえぎられず、こちらを向いているときだけ読める。音は向きを選ばないが、「何かいる」しかわからない。
// 音の大きさは、広い所では、距離が 2 倍になるごとに 6 デシベル下がる。わかる境目の角度と大きさは、この教材で決めた模型。音は絵で見せるだけで、鳴らさない。
// 1〜4 合図の入・切　← → ロボットの向き　↑↓ 部屋の明るさ・ざわめき　B いちばん少ない組　ドラッグ 人・ロボット　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const SIG09 = ['矢印の光', '床の投影', '首の向き', '音'], ROOM09 = [10, 6.8], SHELF09 = [[2.4, 1.7, 1.7, 0.35], [6.9, 4.4, 0.35, 1.5]];   // 棚 [x, y, 幅, 奥行]
const NEED09 = { arrow: 2.0, floor: 5.5, head: 4.0, hear: 6 };   // ★ わかる境目：見かけの角度（度）3 つと、ざわめきより何 dB 大きければ気づくか（模型）
const ARROW09 = 0.3, HEAD09 = 0.34, FLOOR09 = [0.5, 1.7], WIDE09 = 0.68, EYE09 = 1.5, LOUD09 = 58, VIEW09 = 1.75;   // 光の幅（m）、首の幅、床の矢印の始まりと終わり（前へ何 m）と幅、目の高さ、1 m での音（dB）、見える向きの広さ（左右へ、ラジアン）
let on09 = [true, false, false, false], bot09 = null, men09 = [], busy09 = 0.4, seed09 = 1, grab09 = null, clock09 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { on09 = [true, false, false, false]; bot09 = { x: 5, y: 3.4, th: 0.35 }; busy09 = 0.4; seed09 = 1; clock09 = 0; crowd09(); }
function crowd09() { rngPush(990 + seed09); men09 = rangeN(6).map(() => { for (;;) { let p = { x: rndRange(0.6, 9.4), y: rndRange(0.6, 6.2), th: rndRange(-3.1, 3.1) }; if (Math.hypot(p.x - bot09.x, p.y - bot09.y) > 1.2 && !SHELF09.some((s) => p.x > s[0] - 0.4 && p.x < s[0] + s[2] + 0.4 && p.y > s[1] - 0.4 && p.y < s[1] + s[3] + 0.4)) return p; } }); rngPop(); }

// ---- 見かけの大きさと、音のとどき方
function clear09(ax, ay, bx, by) { return !SHELF09.some(([x, y, w, h]) => { let t0 = 0, t1 = 1, d = [bx - ax, by - ay], o = [ax, ay], lo = [x, y], hi = [x + w, y + h]; for (let i = 0; i < 2; i++) { if (Math.abs(d[i]) < 1e-12) { if (o[i] <= lo[i] || o[i] >= hi[i]) return false; } else { let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } } return t0 < t1; }); }   // 2 点の間に棚がないか（棚の四角を、線が通りぬけるか）
function deg09(r) { return (r * 180) / Math.PI; }
function between09(a, b) { let c = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)); return deg09(Math.acos(clampv(c, -1, 1))); }   // 2 つの向きの間の角度
function sizes09(b, x, y) {              // 場所 (x, y) の目に見える、3 つの合図の角度（度）。床の矢印は、長さと幅のうち、つぶれて見える方
  let dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy) || 1e-6, cs = (dx * Math.cos(b.th) + dy * Math.sin(b.th)) / d, mid = (FLOOR09[0] + FLOOR09[1]) / 2, at = (r, q) => [b.x + r * Math.cos(b.th) - q * Math.sin(b.th) - x, b.y + r * Math.sin(b.th) + q * Math.cos(b.th) - y, -EYE09]; return [cs > 0 ? deg09(2 * Math.atan((ARROW09 * cs) / 2 / d)) : 0, Math.min(between09(at(FLOOR09[0], 0), at(FLOOR09[1], 0)), between09(at(mid, -WIDE09 / 2), at(mid, WIDE09 / 2))), deg09(2 * Math.atan(HEAD09 / 2 / d))];
}
function level09(b, x, y) { return LOUD09 - 20 * Math.log10(Math.max(0.2, Math.hypot(x - b.x, y - b.y))) - (clear09(b.x, b.y, x, y) ? 0 : 8); }   // 音の大きさ（棚のうらは 8 dB 小さい、という模型）
function noise09(busy) { return 32 + 18 * busy; }
function gets09(b, x, y, busy) {         // [矢印が読める, 床が読める, 首が読める, 音に気づく]（こちらを向いていれば）
  let s = sizes09(b, x, y), v = clear09(b.x, b.y, x, y), m = (FLOOR09[0] + FLOOR09[1]) / 2, vf = clear09(b.x + m * Math.cos(b.th), b.y + m * Math.sin(b.th), x, y); return [v && s[0] >= NEED09.arrow, vf && s[1] >= NEED09.floor * (1 + 1.6 * busy), v && s[2] >= NEED09.head, level09(b, x, y) >= noise09(busy) + NEED09.hear];
}
function faces09(p, b) { return Math.abs(angDiff(Math.atan2(b.y - p.y, b.x - p.x), p.th)) < VIEW09; }
function state09(p, b, on, busy) { let g = gets09(b, p.x, p.y, busy), look = faces09(p, b), ear = on[3] && g[3], see = [0, 1, 2].filter((i) => on[i] && g[i]); return { ear, see, ok: see.length > 0 && (look || ear), look }; }   // 音に気づけば、ふり向いて読める
function best09(b, men, busy) { let top = null; for (let k = 0; k < 16; k++) { let on = rangeN(4).map((i) => !!(k & (1 << i))), n = men.filter((p) => state09(p, b, on, busy).ok).length, c = on.filter(Boolean).length; if (!top || n > top.n || (n === top.n && c < top.c)) top = { on, n, c }; } return top; }

function draw() {
  if (autoOn) { let w = Math.floor(clock09 / 5); clock09 += frameSec(); let k = Math.floor(clock09 / 5); bot09.th = 0.35 + 0.8 * Math.sin(clock09 * 0.33); on09 = k % 6 < 4 ? rangeN(4).map((i) => i === k % 6) : k % 6 === 4 ? [true, false, false, true] : best09(bot09, men09, busy09).on; if (k !== w && k % 6 === 0) { seed09++; crowd09(); } }
  shojiBg(); hudTitle('ロボットの合図', '1〜4 合図の入・切　← → ロボットの向き　↑↓ 明るさ・ざわめき　B いちばん少ない組　ドラッグ 人・ロボット　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.7, h = height - 124; map09(30, 84, lw, h); side09(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
let view09 = { x: 0, y: 0, k: 1 };
const HUE09 = [KAKI, KARASHI, SUMIRE, AOI];
function map09(x, y, w, h) {
  sheet(x, y, w, h); let v = (view09 = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM09)), k = v.k, b = bot09, t = millis() / 1000, nx = 75, ny = 51, rb = [mX(v, 0), mY(v, 0), ROOM09[0] * k, ROOM09[1] * k];
  noStroke(); fill(...mixCol([116, 112, 118], [226, 220, 206], 0.35 + 0.65 * busy09)); rect(...rb); heatMap('m09', rb, nx, ny, (i, j) => { let g = gets09(b, ((i + 0.5) / nx) * ROOM09[0], ((j + 0.5) / ny) * ROOM09[1], busy09), c = [0, 0, 0], n = 0; for (let q = 0; q < 3; q++) if (on09[q] && g[q]) { c = [c[0] + HUE09[q][0], c[1] + HUE09[q][1], c[2] + HUE09[q][2]]; n++; } return n ? [c[0] / n, c[1] / n, c[2] / n, 120 + 25 * n] : [0, 0, 0, 0]; });
  clipBox(...rb, 4, () => { if (on09[3]) { let c = drawingContext, lim = Math.pow(10, (LOUD09 - noise09(busy09) - NEED09.hear) / 20); noFill(); for (let q = 0; q < 5; q++) { let r = (((t * 0.35 + q / 5) % 1) * lim * k * 2); stroke(...AOID, 130 * (1 - ((t * 0.35 + q / 5) % 1)) + 25); strokeWeight(2); ellipse(mX(v, b.x), mY(v, b.y), r, r); } c.save(); c.setLineDash([6, 6]); stroke(...AOID); strokeWeight(1.5); ellipse(mX(v, b.x), mY(v, b.y), lim * 2 * k, lim * 2 * k); c.restore(); }
    if (on09[1]) { push(); translate(mX(v, b.x), mY(v, b.y)); rotate(b.th); noStroke(); fill(255, 226, 150, 210); let a = FLOOR09[0] * k, z = FLOOR09[1] * k; rect(a, -0.13 * k, (z - a) * 0.68, 0.26 * k); triangle(z, 0, a + (z - a) * 0.66, -0.34 * k, a + (z - a) * 0.66, 0.34 * k); pop(); }
    for (let s of SHELF09) { noStroke(); fill(...KAGE, 80); rect(mX(v, s[0]) + 7, mY(v, s[1]) + 8, s[2] * k, s[3] * k, 3); fill(...mixCol(KIR, INK, 0.35)); rect(mX(v, s[0]), mY(v, s[1]), s[2] * k, s[3] * k, 3); } });
  let X = mX(v, b.x), Y = mY(v, b.y); robotTop(X, Y, b.th, k * 1.2, on09[0] ? 1 : 0.4); if (on09[0]) arrowTo(X + 0.2 * k * Math.cos(b.th), Y + 0.2 * k * Math.sin(b.th), X + 0.62 * k * Math.cos(b.th), Y + 0.62 * k * Math.sin(b.th), [255, 244, 200], 6, 16); if (on09[2]) { push(); translate(X, Y); rotate(b.th); noStroke(); fill(...SUMIRE); arc(0, 0, 0.56 * k, 0.56 * k, -0.7, 0.7); fill(...PANEL); ellipse(0.2 * k, -0.08 * k, 0.07 * k, 0.09 * k); ellipse(0.2 * k, 0.08 * k, 0.07 * k, 0.09 * k); pop(); }
  men09.forEach((p, i) => { let s = state09(p, b, on09, busy09), px = mX(v, p.x), py = mY(v, p.y), th = s.ear && !s.look ? Math.atan2(b.y - p.y, b.x - p.x) : p.th; noStroke(); fill(255, 255, 250, 60); arc(px, py, 1.7 * k, 1.7 * k, th - VIEW09 / 2, th + VIEW09 / 2); personTop(px, py, th, k * 1.15, s.ok ? KOKE : AOI); sayTag('アイウエオカ'[i] + '：' + (s.ok ? 'わかった' : s.ear ? '何か、いる？' : s.see.length ? '見ていない' : '気づかない'), px, py - 0.33 * k, s.ok ? OKC : s.ear ? AOID : DIMC); });
  say('明るさ・ざわめき ' + fmtN(busy09 * 100, 0) + ' %', rb[0] + 14, rb[1] + rb[3] - 14, busy09 > 0.3 ? INK : PANEL, 14);
}
let row09 = [];
function side09(x, y, w, h) {
  sheet(x, y, w, h, '合図をえらぶ'); row09 = []; let note = ['前からだけ。遠いと小さい', '先まわりして見える。明るい部屋は苦手', 'まわりから見える。近くだけ', 'うしろにもとどく。中身はわからない']; SIG09.forEach((n, i) => { let Y = y + 42 + i * 58, b = [x + 12, Y, w - 24, 50]; row09.push(b); noStroke(); fill(...(on09[i] ? mixCol(HUE09[i], PANEL, 0.62) : [241, 239, 233])); rect(...b, 4); fill(...HUE09[i], on09[i] ? 255 : 110); rect(b[0], Y, 6, 50, 2); say(i + 1 + ' ' + n, x + 28, Y + 21, INK, 15); say(on09[i] ? '入' : '切', x + w - 26, Y + 21, on09[i] ? INK : DIMC, 14, RIGHT); sayFit(note[i], x + 28, Y + 40, w - 50, DIMC, 13); });
  let y2 = y + 42 + 4 * 58 + 28, cw = (w - 88) / 4; say('人ごとに、何がとどく？', x + 16, y2, INK, 14); SIG09.forEach((n, i) => { noStroke(); fill(...HUE09[i]); ellipse(x + 62 + (i + 0.5) * cw, y2 + 18, 10, 10); }); men09.forEach((p, r) => { let g = gets09(bot09, p.x, p.y, busy09), Y = y2 + 42 + r * 21; say('アイウエオカ'[r] + (faces09(p, bot09) ? '' : '（背）'), x + 16, Y, INK, 13); for (let i = 0; i < 4; i++) say(g[i] ? '○' : '─', x + 62 + (i + 0.5) * cw, Y, g[i] ? (on09[i] ? OKC : INK) : DIMC, 13, CENTER); });
  let y3 = y2 + 42 + 6 * 21 + 18, n = men09.filter((p) => state09(p, bot09, on09, busy09).ok).length, B = best09(bot09, men09, busy09); say('いま ' + n + ' / 6 人にわかる', x + 16, y3, n === 6 ? OKC : INK, 16); sayBox('16 通りを全部ためすと、いちばん多くの人（' + B.n + ' 人）にわかる、いちばん少ない組は：' + (B.c ? SIG09.filter((_, i) => B.on[i]).join(' ＋ ') : 'なし'), x + 16, y3 + 14, w - 32, INK, 13); if (y3 + 126 < y + h) sayBox('うしろ向きの人は、音で気づいてから、ふり向いて読む。', x + 16, y3 + 84, w - 32, DIMC, 13);
}
function mousePressed() { let r = row09.findIndex((b) => inBox(mouseX, mouseY, b)); if (r >= 0) { autoOn = false; on09 = on09.map((v, i) => (i === r ? !v : v)); return false; } let mx = unX(view09, mouseX), my = unY(view09, mouseY); grab09 = [bot09, ...men09].find((p) => Math.hypot(p.x - mx, p.y - my) < 0.5) || null; if (grab09) autoOn = false; return false; }
function mouseDragged() { if (grab09) { grab09.x = clampv(unX(view09, mouseX), 0.4, ROOM09[0] - 0.4); grab09.y = clampv(unY(view09, mouseY), 0.4, ROOM09[1] - 0.4); } return false; }
function mouseReleased() { grab09 = null; }
function keyPressed() {
  if (commonKey('signal-design', restart09)) return false;
  if (key >= '1' && key <= '4') on09 = on09.map((v, i) => (i === +key - 1 ? !v : v)); else if (key === RIGHT_ARROW) bot09.th = angDiff(bot09.th + 0.15, 0); else if (key === LEFT_ARROW) bot09.th = angDiff(bot09.th - 0.15, 0); else if (key === UP_ARROW) busy09 = Math.min(1, busy09 + 0.1); else if (key === DOWN_ARROW) busy09 = Math.max(0, busy09 - 0.1); else if (key === 'b' || key === 'B') on09 = best09(bot09, men09, busy09).on; else if (key === 'n' || key === 'N') { seed09++; crowd09(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 だけにして、← → で回してみよう。わからない人は、どこに立っている？
// 2. 音だけにすると、何人が「わかった」になる？ 音の役目は何だろう
// 3. ↑ で明るくすると、床の投影の地図はどうなる？ 昼の駅前と、夜の廊下で、合図を変える？
// 4. 見えにくい人、聞こえにくい人にも伝えるには？ 1 つの合図だけに、たよらない組を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(19); let six = true, axis = true, turnS = true; for (let i = 0; i < 40; i++) { let b = { x: 5, y: 3.4, th: rndRange(-3, 3) }, d = rndRange(0.5, 1.2), a = b.th; if (!near(LOUD09 - 20 * Math.log10(d) - (LOUD09 - 20 * Math.log10(2 * d)), 6.0206, 1e-3)) six = false; let D = rndRange(2.2, 9), s = sizes09(b, 5 + D * Math.cos(a), 3.4 + D * Math.sin(a)), want = Math.min(deg09(Math.atan2(D - FLOOR09[0], EYE09) - Math.atan2(D - FLOOR09[1], EYE09)), deg09(2 * Math.atan(WIDE09 / 2 / Math.hypot(D - 1.1, EYE09)))); if (!near(s[1], want, 1e-9)) axis = false; }
  let B0 = { x: 5, y: 3.4, th: 0 }; check('音は、距離が 2 倍で約 6 dB 小さくなる', six && near(level09(B0, 6, 3.4) - level09(B0, 7, 3.4), 6.0206, 1e-3)); check('床の矢印の見かけの角度が、正面での三角関数の式と合う', axis); let back = true, mono = true; for (let i = 0; i < 100; i++) { let a = rndRange(Math.PI / 2 + 0.02, 1.5 * Math.PI - 0.02), d = rndRange(0.5, 4); if (sizes09(B0, 5 + d * Math.cos(a), 3.4 + d * Math.sin(a))[0] !== 0) back = false; let c = rndRange(-1.2, 1.2), s1 = sizes09(B0, 5 + d * Math.cos(c), 3.4 + d * Math.sin(c)), s2 = sizes09(B0, 5 + 1.3 * d * Math.cos(c), 3.4 + 1.3 * d * Math.sin(c)); if (s2[0] >= s1[0] || s2[2] >= s1[2]) mono = false; } check('矢印の光は、うしろからは見えない', back); check('矢印と首は、遠いほど小さく見える', mono);
  for (let i = 0; i < 60; i++) { let d = rndRange(0.5, 1.5), a = rndRange(-3, 3), p = [5 + d * Math.cos(a), 3.4 + d * Math.sin(a)]; if (!near(level09(B0, ...p), LOUD09 - 20 * Math.log10(d), 1e-9) || level09(B0, ...p) !== level09({ ...B0, th: 2 }, ...p)) turnS = false; } check('音の大きさは、ロボットの向きを変えても同じ', turnS);
  let bf = true, hid = 0; for (let i = 0; i < 400; i++) { let p = [rndRange(0, 10), rndRange(0, 6.8)], q = [rndRange(0, 10), rndRange(0, 6.8)], hit = false, edge = false; for (let j = 0; j <= 800; j++) { let X = p[0] + ((q[0] - p[0]) * j) / 800, Y = p[1] + ((q[1] - p[1]) * j) / 800; for (let [x, y, w, h] of SHELF09) { if (X > x + 0.02 && X < x + w - 0.02 && Y > y + 0.02 && Y < y + h - 0.02) hit = true; if (X > x - 0.02 && X < x + w + 0.02 && Y > y - 0.02 && Y < y + h + 0.02) edge = true; } } if (hit !== edge) continue; if (hit) hid++; if (clear09(...p, ...q) === hit) bf = false; } check('棚にかくれるかどうかが、線の上を細かく調べた答えと同じ', bf && hid > 40);
  let keep = [bot09, men09, seed09], more = true, least = true; bot09 = B0; for (let r = 0; r < 25; r++) { seed09 = 100 + r; crowd09(); let N = rangeN(16).map((k) => men09.filter((p) => state09(p, B0, rangeN(4).map((i) => !!(k & (1 << i))), 0.4).ok).length); for (let k = 0; k < 16; k++) for (let i = 0; i < 4; i++) if (N[k | (1 << i)] < N[k]) more = false; let b = best09(B0, men09, 0.4); if (b.n !== N[15] || N.some((n, k) => n === b.n && rangeN(4).filter((i) => k & (1 << i)).length < b.c)) least = false; if (N[8] !== 0) least = false; } [bot09, men09, seed09] = keep; check('合図を足して、わかる人がへることはない', more); check('B の組は、いちばん多くの人に伝わる中で、いちばん少ない（音だけでは 0 人）', least); rngPop(); reportSelfTest();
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
// ---- 地図の色ぬり：小さな画像に計算して、なめらかに引きのばす
let heatImgs = {};
function heatMap(id, b, nx, ny, colAt) {  // 窓 b を nx × ny に分け、colAt(i, j) = [赤, 緑, 青, こさ 0〜255] でぬる
  let im = heatImgs[id]; if (!im || im.width !== nx || im.height !== ny) im = heatImgs[id] = createImage(nx, ny); im.loadPixels(); let p = im.pixels;
  for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q += 4) { let c = colAt(i, j); p[q] = c[0]; p[q + 1] = c[1]; p[q + 2] = c[2]; p[q + 3] = c[3]; } im.updatePixels(); image(im, b[0], b[1], b[2], b[3]);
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
