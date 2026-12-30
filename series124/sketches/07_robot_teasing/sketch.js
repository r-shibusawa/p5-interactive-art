// ============================================
// 07 いじわるされるロボット ─ 広場でチラシをくばるロボット。人の少ないすみで、子どもが何人か集まると、通せんぼ遊びが始まりやすい。
// 起きやすさ = 近くの子どもの数でふえ、近くの大人の数でへる（この教材で決めた模型）。珍しいものに集まるのは、ふつうのこと。だれかを責める話ではない。
// ロボットが 4 秒先を予測して、起きそうなら人のいる所へ先に移ると、仕事をつづけながら、止められる回数がへる。
// 1〜3 やり方　← → 子どもの数　↑↓ 大人の数　M 起きやすさの地図　F 早送り　N 別の日　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const HALL07 = [16, 9], DT07 = 0.1, WAYS07 = ['そのまま', '「通してね」と言う', '先に、人のいる所へ'];
const SPOT07 = [[2.4, 7.2], [5.4, 6.6], [2.8, 4.0], [9.2, 2.6], [12.4, 3.2], [13.2, 6.4]];     // ★ チラシをくばる 6 か所（はじめの 3 つは、静かな側）
const PEAK07 = 0.5, HALF07 = 3, CALM07 = 1.5, STOP07 = [6, 5, 6], EDGE07 = 0.06;                 // ★ 起きやすさの上限（回／秒）、半分になる子どもの数、大人が効く強さ、止まる秒数、逃げる境目
let way07 = 0, kids07 = 4, adult07 = 10, seed07 = 1, sim07 = null, acc07 = 0, fast07 = false, heat07 = true, clock07 = 0, scan07 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { way07 = 0; kids07 = 4; adult07 = 10; seed07 = 1; fast07 = false; heat07 = true; clock07 = 0; clear07(); }
function clear07() { sim07 = hall07(seed07, way07, kids07, adult07); acc07 = 0; scan07 = WAYS07.map(() => ({ n: 0, stop: 0, job: 0, calm: 0 })); }

// ---- 模型：通せんぼの起きやすさ（1 秒あたり）
function rate07(k, a) { return ((PEAK07 * k * k) / (k * k + HALF07 * HALF07)) * Math.exp(-a / CALM07); }
function count07(P, x, y, r) { let c = 0; for (let p of P) if ((p.x - x) ** 2 + (p.y - y) ** 2 < r * r) c++; return c; }
// ---- 広場（0.1 秒ずつ、場所 += 速さ × きざみ）
function hall07(seed, way, K, A) {
  let keep = rngState; seedRng(7000 + seed); let q = { way, t: 0, stop: 0, job: 0, calm: 0, r: { x: 8, y: 5, th: 0, goal: 0, work: 0, held: 0, last: -1, run: false }, g: { x: 5, y: 4, vx: 0, vy: 0, tx: 5, ty: 4, tired: 0 }, kids: rangeN(K).map((i) => ({ x: 5, y: 4, ph: (i / Math.max(1, K)) * 6.283, col: i })), men: rangeN(A).map((i) => { let h = i % 5 < 3; return { h, off: rndRange(-0.8, 0.8), s: rndRange(0, 20), v: rndRange(0.8, 1.3) * (rnd() < 0.5 ? -1 : 1), x: 0, y: 0, col: rndInt(5) }; }) }; q.men.forEach((m) => walk07(m, 0)); q.rng = rngState; rngState = keep; return q;
}
function walk07(m, dt) { m.s += m.v * dt; let L = m.h ? 15 : 8, u = ((m.s % (2 * L)) + 2 * L) % (2 * L), p = u < L ? u : 2 * L - u; if (m.h) { m.x = 0.5 + p; m.y = 2.2 + m.off; } else { m.x = 13 + m.off; m.y = 0.5 + p; } m.dir = (u < L ? 1 : -1) * Math.sign(m.v); }   // 大人は、上の通路と右の通路を行き来する
function risk07(q, x, y, s) { let gx = q.g.x + q.g.vx * s, gy = q.g.y + q.g.vy * s, near = Math.hypot(gx - x, gy - y) < 2.6 ? q.kids.length : 0; return rate07(near, count07(q.men, x, y, 4)); }   // s 秒先に、(x, y) で起きやすさ
function tick07(q) {
  let keep = rngState; rngState = q.rng; q.t += DT07; q.men.forEach((m) => walk07(m, DT07)); let r = q.r, g = q.g, d = Math.hypot(r.x - g.x, r.y - g.y); if (g.tired > 0) g.tired -= DT07;
  if (d < 5 && g.tired <= 0 && q.kids.length) { g.tx = r.x; g.ty = r.y; } else if (Math.hypot(g.tx - g.x, g.ty - g.y) < 0.4 || rnd() < 0.004) { g.tx = rndRange(1.5, 11); g.ty = rndRange(2.5, 8); } let gd = Math.hypot(g.tx - g.x, g.ty - g.y), gv = gd > 0.9 ? 0.95 : 0; g.vx = gd > 0 ? ((g.tx - g.x) / gd) * gv : 0; g.vy = gd > 0 ? ((g.ty - g.y) / gd) * gv : 0; g.x += g.vx * DT07; g.y += g.vy * DT07; q.kids.forEach((k) => { k.x = g.x + 0.75 * Math.cos(k.ph + 0.5 * q.t); k.y = g.y + 0.75 * Math.sin(k.ph + 0.5 * q.t); });
  let near = count07(q.kids, r.x, r.y, 2), now = rate07(near, count07(q.men, r.x, r.y, 4)); if (r.held > 0) { r.held -= DT07; if (r.held <= 0) { g.tired = 14; g.tx = rndRange(1.5, 11); g.ty = rndRange(2.5, 8); } } else if (rnd() < now * DT07) { q.stop++; r.held = STOP07[q.way]; }
  if (r.held <= 0) {
    if (q.way === 2 && Math.round(q.t / DT07) % 5 === 0) { let s = SPOT07[r.goal], dx = s[0] - r.x, dy = s[1] - r.y, L = Math.hypot(dx, dy) || 1, f = Math.min(L, 3.6) / L, bad = Math.max(risk07(q, r.x, r.y, 1), risk07(q, r.x + dx * f, r.y + dy * f, 4)); if (bad > EDGE07) { let c = SPOT07.map((p, i) => (i === r.last ? -9 : -30 * risk07(q, p[0], p[1], 4) + 0.3 * count07(q.men, p[0], p[1], 4) - 0.12 * Math.hypot(p[0] - r.x, p[1] - r.y) + (i === r.goal ? 0.4 : 0))), b = argMax(c); if (b !== r.goal) { r.goal = b; r.work = 0; r.run = true; } } }
    let s = SPOT07[r.goal], dx = s[0] - r.x, dy = s[1] - r.y, L = Math.hypot(dx, dy); if (L > 0.12) { let v = Math.min(L, 0.95 * DT07); r.x += (dx / L) * v; r.y += (dy / L) * v; r.th += clampv(angDiff(Math.atan2(dy, dx), r.th), -0.3, 0.3); } else { r.work += DT07; if (r.work > 3) { q.job++; if (r.goal < 3) q.calm++; r.last = r.goal; r.goal = (r.goal + 1) % 6; r.work = 0; r.run = false; } }
  } q.rng = rngState; rngState = keep;
}
function whole07(seed, way, K, A, sec) { let q = hall07(seed, way, K, A); for (let i = 0; i < sec / DT07; i++) tick07(q); return q; }

function draw() {
  let dt = frameSec(); clock07 += dt; if (autoOn) { let c = Math.floor(clock07 / 22) % 3, w = [0, 2, 1][c]; if (w !== way07) { way07 = w; sim07 = hall07(seed07, way07, kids07, adult07); } } acc07 += dt * (fast07 ? 8 : 2); while (acc07 >= DT07) { acc07 -= DT07; tick07(sim07); }
  if (frameCount % 2 === 0) { let i = argMax(scan07.map((s) => -s.n)); if (scan07[i].n < 30) { let q = whole07(300 + scan07[i].n, i, kids07, adult07, 300), s = scan07[i]; s.n++; s.stop += q.stop; s.job += q.job; s.calm += q.calm; } }
  townBg(); hudTitle('いじわるされるロボット', '1〜3 やり方　← → 子どもの数　↑↓ 大人の数　M 起きやすさの地図　F 早送り　N 別の日　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.64, h = height - 124; square07(30, 84, lw, h); side07(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function square07(x, y, w, h) {
  sheet(x, y, w, h); drawChips(WAYS07, way07, x + 14, y + 13); let v = fitView([x + 10, y + 52, w - 20, h - 92], ...HALL07), k = v.k, q = sim07, b = [mX(v, 0), mY(v, 0), HALL07[0] * k, HALL07[1] * k]; clipBox(...b, 10, () => {
    noStroke(); fill(238, 222, 190); rect(...b); for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) { fill(232, 214, 178); rect(mX(v, i), mY(v, j), k, k); } fill(246, 236, 212); rect(b[0], mY(v, 1.3), b[2], 1.9 * k); rect(mX(v, 12.1), b[1], 1.9 * k, b[3]);
    if (heat07) heatMap('r', b, 32, 18, (i, j) => { let x7 = (i + 0.5) / 2, y7 = (j + 0.5) / 2, near = Math.hypot(q.g.x - x7, q.g.y - y7) < 2.6 ? q.kids.length : 0, r = rate07(near, count07(q.men, x7, y7, 4)); return [...REN, Math.min(150, r * 420)]; });
    for (let i = 0; i < 4; i++) treeAt(mX(v, 1 + i * 2.6), mY(v, i % 2 ? 9.2 : 9.5), k * 1.7); fill(...mixCol(REN, INK, 0.1)); rect(mX(v, 14.6), mY(v, 0.3), 1.2 * k, 2.4 * k, 6); fill(...PANEL); rect(mX(v, 14.75), mY(v, 0.5), 0.6 * k, 2 * k, 4);
  });
  SPOT07.forEach((s, i) => { noFill(); stroke(...(i === q.r.goal ? KARAD : [190, 168, 130])); strokeWeight(i === q.r.goal ? 3 : 1.5); ellipse(mX(v, s[0]), mY(v, s[1]), 0.8 * k, 0.8 * k); }); let R = [mX(v, q.r.x), mY(v, q.r.y)], G = [mX(v, q.g.x), mY(v, q.g.y)]; if (way07 === 2) { dashLine(G[0], G[1], G[0] + q.g.vx * 4 * k, G[1] + q.g.vy * 4 * k, REN, 2); noFill(); stroke(...REN, 130); strokeWeight(1.5); ellipse(G[0] + q.g.vx * 4 * k, G[1] + q.g.vy * 4 * k, 2 * k, 2 * k); let s = SPOT07[q.r.goal]; dashLine(R[0], R[1], mX(v, s[0]), mY(v, s[1]), BIN, 2.5); }
  q.men.forEach((m) => personTop(mX(v, m.x), mY(v, m.y), m.h ? (m.dir > 0 ? 0 : Math.PI) : m.dir > 0 ? 1.57 : -1.57, k, [SORA, BIN, SUMI, mixCol(BIN, SORA, 0.5), mixCol(INK, SORA, 0.4)][m.col], q.t * 7 + m.off * 9)); q.kids.forEach((c) => personTop(mX(v, c.x), mY(v, c.y), Math.hypot(q.r.x - c.x, q.r.y - c.y) < 4 ? Math.atan2(q.r.y - c.y, q.r.x - c.x) : Math.atan2(q.g.vy, q.g.vx), k * 0.72, [REN, KARA, [214, 120, 80], [230, 150, 110], REN, KARA][c.col % 6], q.t * 10 + c.ph)); robotTop(R[0], R[1], q.r.th, k * 1.1);
  if (q.r.held > 0) sayTag(way07 === 1 ? '「通してね」' : '通せんぼで、止まっている', R[0], R[1] - 0.45 * k, REND); else if (q.r.run) sayTag('人のいる所へ', R[0], R[1] - 0.45 * k, BIND); else if (q.r.work > 0) sayTag('チラシをどうぞ', R[0], R[1] - 0.45 * k); say('案内所', mX(v, 15.2), mY(v, 3.05), INK, 12, CENTER); say('静かなすみ', mX(v, 1.2), mY(v, 5.6), DIMC, 13, CENTER); say('人通りの多い通路', mX(v, 7.2), mY(v, 1.05), DIMC, 13, CENTER);
  let m = Math.floor(q.t / 60), s = Math.floor(q.t % 60); say(m + ' 分 ' + s + ' 秒　止められた ' + q.stop + ' 回　くばった ' + q.job + ' か所（静かな側 ' + q.calm + '）', x + 18, y + h - 16, INK, 15);
}
function side07(x, y, w, h) {
  sheet(x, y, w, h, '通せんぼの起きやすさ（模型）'); let g = { x: x + 50, y: y + 60, w: w - 70, h: h * 0.27, x0: 0, x1: 6, y0: 0, y1: 0.45 }, xs = rangeN(61).map((i) => i / 10); plotAxes(g, '近くの子どもの数', '1 秒あたり', [0, 1, 2, 3, 4, 5, 6], [0, 0.2, 0.4]); [[0, REN], [1, KARA], [3, BIN]].forEach(([a, c]) => drawCurve(g, xs.map((k) => rate07(k, a)), c, 3.5, xs)); legend(g.x + 12, g.y + 14, [[REN, '近くに大人 0 人'], [KARA, '大人 1 人'], [BIN, '大人 3 人']]); let q = sim07, k = count07(q.kids, q.r.x, q.r.y, 2), a = count07(q.men, q.r.x, q.r.y, 4); noStroke(); fill(...INK); ellipse(gX(g, k), gY(g, rate07(k, a)), 11, 11);
  let y1 = g.y + g.h + 58; say('いま：子ども ' + k + ' 人、大人 ' + a + ' 人', x + 18, y1, INK, 14); say('5 分間を ' + scan07[0].n + ' 日ずつ（同じ種の日々）', x + 18, y1 + 34, INK, 14); let M = scan07.map((s) => [s.stop / (s.n || 1), s.job / (s.n || 1), s.calm / (s.n || 1)]), top = Math.max(1, ...M.map((m) => m[0])); WAYS07.forEach((n, i) => { let Y = y1 + 52 + i * 76; if (i === way07) { noStroke(); fill(...PALK); rect(x + 10, Y - 2, w - 20, 72, 8); } say(n, x + 18, Y + 15, INK, 14); hbar(x + 112, Y + 24, w - 176, 12, M[i][0] / top, REN); hbar(x + 112, Y + 41, w - 176, 12, M[i][1] / 45, BIN); say('止められた', x + 24, Y + 35, DIMC, 12); say('くばった', x + 24, Y + 52, DIMC, 12); say(fmtN(M[i][0], 1), x + w - 20, Y + 35, INK, 13, RIGHT); say(fmtN(M[i][1], 0), x + w - 20, Y + 52, INK, 13, RIGHT); say('うち静かな側 ' + fmtN(M[i][2], 1), x + 112, Y + 66, DIMC, 12); });
  if (y1 + 300 < y + h) sayBox('先に移ると止められにくい。そのかわり、静かな側の仕事がへる。言うだけでは、ほとんど変わらない（この模型）。', x + 18, y1 + 296, w - 36, DIMC, 13);
}
function mousePressed() { let i = chipHit(); if (i >= 0) { autoOn = false; way07 = i; sim07 = hall07(seed07, way07, kids07, adult07); } return false; }
function keyPressed() {
  if (commonKey('robot-teasing', restart07)) return false;
  if (key >= '1' && key <= '3') { way07 = +key - 1; sim07 = hall07(seed07, way07, kids07, adult07); } else if (key === RIGHT_ARROW) { kids07 = Math.min(6, kids07 + 1); clear07(); } else if (key === LEFT_ARROW) { kids07 = Math.max(0, kids07 - 1); clear07(); } else if (key === UP_ARROW) { adult07 = Math.min(24, adult07 + 2); clear07(); } else if (key === DOWN_ARROW) { adult07 = Math.max(0, adult07 - 2); clear07(); } else if (key === 'm' || key === 'M') heat07 = !heat07; else if (key === 'f' || key === 'F') fast07 = !fast07; else if (key === 'n' || key === 'N') { seed07++; sim07 = hall07(seed07, way07, kids07, adult07); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 のやり方で、止められるのは広場のどこ？
// 2. ↓ で大人を 0 人にすると、3 のやり方はまだ役に立つ？
// 3. 静かな側にもチラシを届けたい。時間帯や、いっしょに歩く人で、何が変えられる？
// 4. 通せんぼを「いっしょに遊ぶ時間」にするなら、どんなふるまいを足す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let mk = true, ma = true; for (let a = 0; a < 6; a++) for (let k = 0; k < 6; k++) { if (rate07(k + 1, a) <= rate07(k, a)) mk = false; if (k && rate07(k, a + 1) >= rate07(k, a)) ma = false; } check('子どもが多いほど、起きやすい', mk && rate07(0, 0) === 0); check('大人が近くにいるほど、起きにくい', ma);
  let S = [0, 0, 0], J = [0, 0, 0], C = [0, 0, 0], inside = true, n = 12; for (let w = 0; w < 3; w++) for (let s = 1; s <= n; s++) { let q = whole07(s, w, 4, 10, 240); S[w] += q.stop; J[w] += q.job; C[w] += q.calm; for (let p of [q.r, q.g]) if (!(p.x >= 0 && p.x <= HALL07[0] && p.y >= 0 && p.y <= HALL07[1])) inside = false; }
  check('先に移ると、止められる回数の合計が半分より少ない', S[2] < S[0] * 0.5 && S[0] > n); check('それでも、ロボットは仕事をつづける（くばる数は 9 割より多い）', J[2] > J[0] * 0.9); check('引きかえ：静かな側の仕事は、へる', C[2] < C[0]); check('ロボットも子どもたちも、広場の中', inside); check('子どもがいない日は、1 度も止められない', whole07(3, 0, 0, 10, 120).stop === 0); let f = (s) => { let q = whole07(s, 2, 4, 10, 60); return intHash([[q.r.x, q.r.y, q.g.x, q.job]]); }; check('同じ種なら、同じ日', f(4) === f(4) && f(4) !== f(5)); reportSelfTest();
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
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...BIN); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? REN : BIN)); ellipse(x + w * u, y, 16, 16);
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
// ---- 統計の小さな道具（相関、ばらつき、正規分布、ハッシュ）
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
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
// ---- 点線と矢印
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
