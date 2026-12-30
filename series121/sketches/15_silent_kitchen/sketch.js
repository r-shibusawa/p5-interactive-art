// ============================================
// 15 無言の台所 ─ 人とロボットが、ひとことも話さずに、同じお膳を作る。読む（人の向かう先を推定する）・伝える（明かりで自分の行き先を見せる）・確かめる（手を出す前に、止まって目を合わせる）。
// 3 つの強さを変えて、「ぶつかりそうになった回数」「手待ちの時間」「できあがるまでの時間」をくらべる。このシリーズのまとめ。
// 読みすぎると、ゆずってばかりで手待ちがふえる。確かめすぎると、止まってばかりになる。人の好みや気づきやすさは、この教材で決めた模型。
// 1〜3 つまみを選ぶ　← → 動かす（ドラッグでも）　N 別の日（人の好みが変わる）　F 早送り　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const PLACE15 = [[1.3, 1.25, '流し'], [3.4, 1.25, 'まな板'], [5.5, 1.25, 'かまど'], [7.6, 1.5, '棚'], [4.4, 4.5, 'お膳']], ROOM15 = [8.9, 5.7];
const JOB15 = [                           // ★ 手順：[名前, 場所, 秒, 先にすること]
  ['野菜を洗う', 0, 2.5, []], ['野菜を切る', 1, 3, [0]], ['だしをわかす', 2, 2.5, []], ['野菜を煮る', 2, 3, [1, 2]], ['おわんを出す', 3, 1.5, []], ['豆腐を切る', 1, 3, []], ['小皿を出す', 3, 1.5, []],
  ['汁をよそう', 2, 2, [3, 4]], ['青菜を洗う', 0, 2, []], ['青菜を切る', 1, 2.5, [8]], ['箸を出す', 3, 1.5, []], ['豆腐をのせる', 4, 1.5, [5, 6]], ['汁をのせる', 4, 1.5, [7]], ['青菜をのせる', 4, 1.5, [9, 10]]];
const DT15 = 0.1, WALK15 = 1.2, SEE15 = 0.8, KNOB15 = [['read', '読む：人の行き先を推定して、よける'], ['show', '伝える：明かりで行き先を見せる'], ['ask', '確かめる：手を出す前に止まって見る']];
const SETS15 = [['話さないだけ', 0, 0, 0], ['読む', 0.5, 0, 0], ['読みすぎ', 1, 0, 0], ['伝える', 0, 1, 0], ['確かめる', 0, 0, 1], ['読む＋伝える', 0.5, 0.5, 0], ['3 つとも半分', 0.5, 0.5, 0.5]];   // くらべる設定
let set15 = { read: 0, show: 0, ask: 0 }, sel15 = 0, seed15 = 1, day15 = null, spare15 = 0, rest15 = 0, fast15 = false, demo15 = 0, scan15 = [], hist15 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); scan15 = SETS15.map(() => ({ n: 0, bump: 0, wait: 0, time: 0 })); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { sel15 = 0; seed15 = 1; fast15 = false; demo15 = 0; hist15 = []; use15(0); open15(); }
function use15(i) { set15 = { read: SETS15[i][1], show: SETS15[i][2], ask: SETS15[i][3] }; }
function open15() { day15 = kitchen15(seed15, set15); spare15 = 0; rest15 = 0; }

// ---- 台所の模型（0.1 秒ずつ進める）。0 = 人、1 = ロボット
function kitchen15(seed, s) { let keep = rngState; seedRng(8000 + seed); let k = { s: { ...s }, t: 0, n: 0, done: JOB15.map(() => false), by: JOB15.map(() => -1), busy: JOB15.map(() => -1), like: JOB15.map(() => rndRange(0, 2)), bump: 0, wait: 0, wob: 0, over: false, oops: 0, g: PLACE15.map(() => 0), who: [0, 1].map((i) => ({ x: i ? 5.8 : 3, y: 3.1, px: i ? 5.8 : 3, py: 3.1, th: -1.57, aim: -1, st: 'idle', left: 0, hx: 0, hy: 0, look: 0, ok: -1, know: -1, ban: -1, banT: 0, sure: -1, sureT: 0 })) }; k.rng = rngState; rngState = keep; return k; }
function ready15(k) { return rangeN(JOB15.length).filter((i) => !k.done[i] && k.busy[i] < 0 && JOB15[i][3].every((q) => k.done[q])); }
function guess15(k) {                    // 読む：人の歩く向き（見まちがいつき）から、行き先の確率
  let h = k.who[0], o = ready15(k); if (h.st === 'work') return PLACE15.map((_, s) => (s === JOB15[h.aim][1] ? 1 : 0)); let mv = h.hx || h.hy, w = PLACE15.map((p, s) => { if (!o.some((i) => JOB15[i][1] === s)) return 0; let dx = p[0] - h.x, dy = p[1] - h.y, d = Math.hypot(dx, dy) || 1e-6, c = mv ? (Math.cos(k.wob) * (h.hx * dx + h.hy * dy) + Math.sin(k.wob) * (h.hx * dy - h.hy * dx)) / d : 0; if (d < 0.3) c = 1; return Math.exp(5 * c - 0.3 * d); }), z = sumOf(w); return z ? w.map((v) => v / z) : w;
}
function choose15(k, i) {                // 次の手順をえらぶ：近さ + 好み（人）− 相手とぶつかりそうな所。よい所がなければ −1（待つ）
  let a = k.who[i], o = ready15(k); if (!o.length) return -1; let g = i ? guess15(k) : null, sc = o.map((t) => { let s = JOB15[t][1], v = -0.6 * Math.hypot(PLACE15[s][0] - a.x, PLACE15[s][1] - a.y) + (i ? 0 : k.like[t]) + (t === a.aim ? 0.8 : 0); if (i) { v -= 8 * k.s.read * g[s]; if (a.sure === s && k.t < a.sureT) v -= 8; } else if (a.know === s) v -= 8; if (a.ban === s && k.t < a.banT) v -= 8; return v; }), b = argMax(sc); return sc[b] < -4.5 ? -1 : o[b];
}
function tickK15(k) {
  if (k.over) return; let keep = rngState; rngState = k.rng; k.t += DT15; k.n++; if (k.n % 3 === 1) k.wob = randn() * SEE15; if (k.oops > 0) k.oops -= DT15; let [H, R] = k.who; for (let a of k.who) { a.px = a.x; a.py = a.y; }
  if (R.aim < 0) H.know = -1; else if (R.st === 'work') H.know = JOB15[R.aim][1]; else { if (H.know !== JOB15[R.aim][1]) H.know = -1; if (H.st !== 'work' && k.n % 3 === 0 && rnd() < 0.6 * k.s.show) H.know = JOB15[R.aim][1]; }   // 人が、ロボットの明かりに気づく
  for (let i = 0; i < 2; i++) {
    let a = k.who[i], o = k.who[1 - i]; if (a.st === 'work') { a.left -= DT15; if (a.left <= 0) { k.done[a.aim] = true; k.by[a.aim] = i; k.busy[a.aim] = -1; a.st = 'idle'; a.aim = -1; } continue; } if (a.st === 'oops') { a.left -= DT15; k.wait += DT15; if (a.left <= 0) { a.st = 'idle'; a.aim = -1; } continue; }
    if (a.aim < 0 || k.done[a.aim] || k.busy[a.aim] >= 0 || (i ? k.n % 3 === 0 && (k.s.read > 0 || k.t < a.sureT) : a.know === JOB15[a.aim][1])) a.aim = choose15(k, i); if (a.aim < 0) { k.wait += DT15; a.hx = a.hy = 0; continue; }
    let s = JOB15[a.aim][1], dx = PLACE15[s][0] - a.x, dy = PLACE15[s][1] - a.y, d = Math.hypot(dx, dy), od = Math.hypot(PLACE15[s][0] - o.x, PLACE15[s][1] - o.y), same = o.aim >= 0 && JOB15[o.aim][1] === s;
    if (i && H.st !== 'work' && d < 1.7 && d > 0.15 && a.ok !== a.aim) { if (!a.look) { if (rnd() < k.s.ask && guess15(k)[s] > 0.12) a.look = 0.01; else a.ok = a.aim; } if (a.look) { a.look += DT15; k.wait += DT15; a.hx = a.hy = 0; if (a.look > 0.6) { a.look = 0; a.ok = a.aim; a.sure = H.aim >= 0 ? JOB15[H.aim][1] : -1; a.sureT = k.t + 3; if (a.sure !== s) H.know = s; } continue; } }   // 確かめる：0.6 秒止まる。行き先がわかり、こちらの行き先も伝わる
    if (same && o.st === 'work' && d < 0.8) { k.bump++; k.oops = 1; a.st = 'oops'; a.left = 0.8; a.ban = s; a.banT = k.t + 2.5; a.hx = a.hy = 0; continue; }
    if (same && o.st === 'idle' && d < 1 && od < 1) { k.bump++; k.oops = 1; let far = d >= od ? a : o; for (let q of [a, o]) { q.st = 'oops'; q.left = 0.8; q.hx = q.hy = 0; } far.ban = s; far.banT = k.t + 2.5; continue; }
    if (d < 0.15) { a.st = 'work'; a.left = JOB15[a.aim][2]; k.busy[a.aim] = i; a.hx = a.hy = 0; a.look = 0; a.ok = -1; continue; } let v = Math.min(d, WALK15 * DT15); a.hx = dx / d; a.hy = dy / d; a.x += a.hx * v; a.y += a.hy * v;
  }
  k.g = guess15(k); if (k.done.every(Boolean)) k.over = true; k.rng = rngState; rngState = keep;
}
function whole15(seed, s) { let k = kitchen15(seed, s); while (!k.over && k.n < 3000) tickK15(k); return k; }

function draw() {
  let dt = frameSec(), k = day15; for (let q = 0, i; q < 3; q++) { i = scan15.findIndex((r) => r.n < 60 && r.n === Math.min(...scan15.map((z) => z.n))); if (i >= 0) { let S = SETS15[i], r = scan15[i], z = whole15(500 + r.n, { read: S[1], show: S[2], ask: S[3] }); r.n++; r.bump += z.bump; r.wait += z.wait; r.time += z.t; } }
  if (k.over) { rest15 += dt; if (rest15 > 2.6) { hist15.push([k.bump, k.wait, k.t]); if (hist15.length > 40) hist15.shift(); seed15++; if (autoOn) { demo15++; use15([0, 5, 2, 3, 6][demo15 % 5]); } open15(); } } else { spare15 += dt * (fast15 ? 6 : 1.3); while (spare15 >= DT15) { spare15 -= DT15; tickK15(k); } }
  shojiBg(); hudTitle('無言の台所', '1〜3 つまみを選ぶ　← → 動かす（ドラッグでも）　N 別の日（人の好みが変わる）　F 早送り　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.62, h = height - 124, h1 = h * 0.74; room15(30, 84, lw, h1); recipe15(30, 100 + h1, lw, h - h1 - 16); side15(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function food15(X, Y, s, k) {             // お膳：できたものから、のっていく
  noStroke(); fill(...KAGE, 60); rect(X - s * 0.9 + 6, Y - s * 0.5 + 7, s * 1.8, s, 6); fill(...mixCol([150, 60, 44], INK, 0.25)); rect(X - s * 0.9, Y - s * 0.5, s * 1.8, s, 6); fill(...mixCol([150, 60, 44], INK, 0.05)); rect(X - s * 0.84, Y - s * 0.44, s * 1.68, s * 0.88, 4); let D = k.done; if (D[12]) { fill(...INK); ellipse(X + s * 0.5, Y, s * 0.5, s * 0.5); fill(214, 170, 104); ellipse(X + s * 0.5, Y, s * 0.4, s * 0.4); fill(...KOKE); ellipse(X + s * 0.46, Y - 3, s * 0.1, s * 0.06); fill(...KAKI); ellipse(X + s * 0.56, Y + 5, s * 0.1, s * 0.08); } if (D[11]) { fill(...PALA); ellipse(X - s * 0.5, Y, s * 0.46, s * 0.46); fill(255, 253, 244); rect(X - s * 0.63, Y - s * 0.12, s * 0.26, s * 0.24, 3); } if (D[13]) { fill(...PANEL); ellipse(X, Y - s * 0.04, s * 0.4, s * 0.4); fill(...KOKE); ellipse(X - 4, Y - s * 0.06, s * 0.22, s * 0.12); ellipse(X + 5, Y, s * 0.22, s * 0.12); stroke(...KARASHI); strokeWeight(2); line(X - s * 0.3, Y + s * 0.34, X + s * 0.34, Y + s * 0.34); line(X - s * 0.3, Y + s * 0.39, X + s * 0.34, Y + s * 0.39); noStroke(); }
}
function room15(x, y, w, h) {
  sheet(x, y, w, h); let v = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM15), K = v.k, k = day15, u = clampv(spare15 / DT15, 0, 1), P = k.who.map((a) => [mX(v, a.px + (a.x - a.px) * u), mY(v, a.py + (a.y - a.py) * u)]), t = millis() / 1000, rb = [mX(v, 0), mY(v, 0), ROOM15[0] * K, ROOM15[1] * K]; clipBox(...rb, 4, () => {
    noStroke(); fill(206, 184, 152); rect(...rb); for (let i = 0; i < 14; i++) { fill(...INK, 9 + 9 * (i % 2)); rect(rb[0], rb[1] + i * 0.42 * K, rb[2], 1.6); } lightGrid(v, ...ROOM15); fill(...mixCol(KIR, INK, 0.42)); rect(rb[0], rb[1], 6.75 * K, 0.95 * K); rect(mX(v, 6.95), rb[1], 2 * K, 1.12 * K); fill(...mixCol(KIR, PANEL, 0.25)); rect(rb[0], rb[1], 6.75 * K, 0.88 * K); rect(mX(v, 6.95), rb[1], 2 * K, 1.05 * K);
    let c = (i) => [mX(v, PLACE15[i][0]), mY(v, 0.55)], [ax, ay] = c(0); fill(150, 160, 168); rect(ax - 0.42 * K, ay - 0.27 * K, 0.84 * K, 0.54 * K, 8); fill(168, 200, 220); rect(ax - 0.34 * K, ay - 0.2 * K, 0.68 * K, 0.4 * K, 6); let [bx, by] = c(1); fill(238, 218, 178); rect(bx - 0.5 * K, by - 0.24 * K, 1 * K, 0.48 * K, 4); fill(...KOKE); for (let i = 0; i < 4; i++) ellipse(bx - 0.25 * K + i * 0.14 * K, by, 0.1 * K, 0.22 * K); fill(170, 176, 184); rect(bx + 0.28 * K, by - 0.18 * K, 0.07 * K, 0.36 * K, 2); let [cx, cy] = c(2); fill(...INK); rect(cx - 0.48 * K, cy - 0.29 * K, 0.96 * K, 0.58 * K, 6); if (k.done[2]) { fill(...KAKI, 150 + 60 * Math.sin(t * 5)); ellipse(cx, cy, 0.7 * K, 0.54 * K); } fill(110, 112, 122); ellipse(cx, cy, 0.48 * K, 0.48 * K); fill(...(k.done[3] ? [222, 176, 104] : k.done[2] ? [236, 214, 166] : [140, 144, 152])); ellipse(cx, cy, 0.38 * K, 0.38 * K); let [dx, dy] = c(3); for (let i = 0; i < 3; i++) { fill(...FIVE[i + 1]); ellipse(dx - 0.42 * K + i * 0.42 * K, dy, 0.32 * K, 0.32 * K); fill(...PANEL, 130); ellipse(dx - 0.42 * K + i * 0.42 * K, dy, 0.2 * K, 0.2 * K); }
    if (k.s.read > 0) k.g.forEach((p, i) => { if (p < 0.04) return; noStroke(); fill(...KAGE, 150 * p * Math.min(1, 0.4 + k.s.read)); ellipse(mX(v, PLACE15[i][0]), mY(v, PLACE15[i][1]), 1.25 * K * Math.sqrt(p), 0.72 * K * Math.sqrt(p)); }); let R = k.who[1]; if (k.s.show > 0 && R.aim >= 0 && R.st !== 'work') { let q = PLACE15[JOB15[R.aim][1]], qx = mX(v, q[0]), qy = mY(v, q[1]), g = drawingContext; g.save(); g.strokeStyle = 'rgba(255,236,170,' + (0.25 + 0.6 * k.s.show) + ')'; g.lineWidth = 0.22 * K; g.lineCap = 'round'; g.beginPath(); g.moveTo(...P[1]); g.lineTo(qx, qy); g.stroke(); g.restore(); noFill(); stroke(255, 236, 170, 120 + 130 * k.s.show); strokeWeight(5); ellipse(qx, qy, 0.7 * K, 0.42 * K); } });
  PLACE15.forEach((p, i) => { let X = mX(v, p[0]), Y = i === 4 ? mY(v, 5.52) : mY(v, 0) + 15; say(p[2], X, Y, INK, 13, CENTER); }); food15(mX(v, 4.4), mY(v, 5.0), 0.62 * K, k); k.who.forEach((a, i) => { let f = a.st === 'work' ? (JOB15[a.aim][1] === 4 ? 1.57 : -1.57) : a.hx || a.hy ? Math.atan2(a.hy, a.hx) : a.th; a.th += clampv(angDiff(f, a.th), -0.2, 0.2); if (i) robotTop(...P[1], a.th, K * 0.95, k.s.show > 0 ? 0.95 : 0.5); else personTop(...P[0], a.th, K, AOI, a.hx || a.hy ? k.t * 9 : null); });
  k.who.forEach((a, i) => { let [X, Y] = P[i], top = Y - 0.34 * K, s = a.st === 'oops' ? 'おっと' : a.look ? '（目を合わせる）' : a.st === 'work' ? JOB15[a.aim][0] : a.aim < 0 ? (k.over ? '' : '（手待ち）') : ''; if (Math.abs(P[0][0] - P[1][0]) < 130 && Math.abs(P[0][1] - P[1][1]) < 44 && i) top = Y + 0.34 * K + 34; if (s) sayTag(s, X, top, a.st === 'oops' ? BADC : i ? KAKID : AOID, i ? PALK : PANEL); if (a.st === 'work') { noFill(); stroke(...(i ? KAKID : AOID)); strokeWeight(4); arc(X, Y, 0.78 * K, 0.78 * K, -1.57, -1.57 + 6.28 * clampv(1 - a.left / JOB15[a.aim][2], 0.01, 1)); } }); if (k.over) sayTag('できあがり。' + fmtN(k.t, 0) + ' 秒、ぶつかりそう ' + k.bump + ' 回', mX(v, 4.4), mY(v, 3.6), OKC);
}
function recipe15(x, y, w, h) {
  sheet(x, y, w, h); let k = day15, cw = (w - 24) / 7, rh = (h - 20) / 2, o = ready15(k); JOB15.forEach((j, i) => { let X = x + 12 + (i % 7) * cw, Y = y + 10 + Math.floor(i / 7) * rh, d = k.done[i], b = k.busy[i], c = d ? (k.by[i] ? KAKI : AOI) : null; noStroke(); if (c) fill(...mixCol(c, PANEL, 0.45)); else if (b >= 0) fill(...mixCol(b ? KAKI : AOI, PANEL, 0.75)); else fill(...(o.includes(i) ? [238, 236, 228] : [246, 245, 240])); rect(X + 3, Y + 3, cw - 6, rh - 6, 4); if (b >= 0) { noFill(); stroke(...(b ? KAKI : AOI)); strokeWeight(2); rect(X + 3, Y + 3, cw - 6, rh - 6, 4); } sayFit(j[0], X + cw / 2, Y + rh / 2 + 5, cw - 12, d || b >= 0 || o.includes(i) ? INK : [150, 148, 146], 14, CENTER); });
}
function side15(x, y, w, h) {
  sheet(x, y, w, h, 'ロボットの、3 つの気づかい'); KNOB15.forEach(([id, nm], i) => { let Y = y + 72 + i * 50; if (i === sel15) { noStroke(); fill(...PALK); rect(x + 10, Y - 32, w - 20, 45, 4); } drawKnob(id, x + 22, Y, w - 44, set15[id], 0, 1, i + 1 + ' ' + nm, fmtN(set15[id], 1)); }); let k = day15, y2 = y + 216; say('きょう：ぶつかりそう ' + k.bump + ' 回　手待ち ' + fmtN(k.wait, 1) + ' 秒　' + fmtN(k.t, 0) + ' 秒', x + 18, y2, INK, 14);
  let y3 = y2 + 32, n = scan15[0].n, rh = Math.min(38, (h - (y3 - y) - 76) / 7), c1 = x + 122, cw = (w - 140) / 3; say('設定ごとの平均（合成の ' + n + ' 日）', x + 18, y3, INK, 14); ['ぶつかりそう', '手待ち（秒）', '時間（秒）'].forEach((s, i) => say(s, c1 + i * cw, y3 + 22, DIMC, 12)); let V = scan15.map((r) => [r.bump / (r.n || 1), r.wait / (r.n || 1), r.time / (r.n || 1)]), top = [1.6, 10, 34]; SETS15.forEach((s, i) => { let Y = y3 + 44 + i * rh, on = near(s[1], set15.read, 0.01) && near(s[2], set15.show, 0.01) && near(s[3], set15.ask, 0.01); if (on) { noStroke(); fill(...PALK); rect(x + 10, Y - 16, w - 20, rh - 3, 4); } sayFit(s[0], x + 18, Y, 100, INK, 13); if (scan15[i].n) V[i].forEach((q, j) => { hbar(c1 + j * cw, Y - 9, cw - 48, 9, (q - (j === 2 ? 20 : 0)) / (top[j] - (j === 2 ? 20 : 0)), [BADC, KARASHI, AOI][j]); say(fmtN(q, j === 0 ? 2 : 1), c1 + (j + 1) * cw - 10, Y, INK, 12, RIGHT); }); });
  sayBox('床の影 = ロボットが読んだ人の行き先。光の道 = ロボットの行き先。時間の棒は 20 秒から。', x + 18, y + h - 34, w - 36, DIMC, 12);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; sel15 = KNOB15.findIndex((q) => q[0] === k); slide15(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) slide15(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function slide15(id, v) { set15 = { ...set15, [id]: Math.round(clampv(v, 0, 1) * 10) / 10 }; day15.s = { ...set15 }; }
function keyPressed() {
  if (commonKey('silent-kitchen', restart15)) return false; let id = KNOB15[sel15][0];
  if (key >= '1' && key <= '3') sel15 = +key - 1; else if (key === RIGHT_ARROW) slide15(id, set15[id] + 0.1); else if (key === LEFT_ARROW) slide15(id, set15[id] - 0.1); else if (key === 'n' || key === 'N') { seed15++; open15(); } else if (key === 'f' || key === 'F') fast15 = !fast15; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 3 つとも 0 で 1 日見よう。ぶつかりそうになるのは、どの場所？
// 2. 「読む」を 0.5 と 1 で、ロボットの手待ちをくらべよう。ゆずりすぎると、だれが働いている？
// 3. いちばん早くできる設定と、いちばんぶつからない設定は同じ？ どちらを選ぶ？
// 4. JOB15 を、自分の家の朝ごはんに書きかえてみよう。1 人でしかできない所は、どこ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let apart = true, all = true, pre = true, prob = true; for (let q = 0; q < 27; q++) { let s = { read: (q % 3) / 2, show: (Math.floor(q / 3) % 3) / 2, ask: Math.floor(q / 9) / 2 }; for (let d = 1; d <= 3; d++) { let k = kitchen15(d * 31 + q, s), was = k.done.slice(); while (!k.over && k.n < 3000) { tickK15(k); let [a, b] = k.who; if (a.st === 'work' && b.st === 'work' && JOB15[a.aim][1] === JOB15[b.aim][1]) apart = false; for (let a of k.who) if (a.st === 'work' && JOB15[a.aim][3].some((z) => !k.done[z])) pre = false; let g = sumOf(k.g); if (!(near(g, 1, 1e-9) || near(g, 0, 1e-12))) prob = false; was.forEach((v, i) => { if (v && !k.done[i]) pre = false; }); was = k.done.slice(); } if (!k.over) all = false; } }
  check('同じ場所に、2 人の手が同時に入ることはない（27 設定 × 3 日）', apart); check('どの設定でも、お膳は最後までできあがる', all); check('手順は、先にすることがすんでから始まる', pre); check('読んだ行き先の確率は、足すと 1（行き先がないときは 0）', prob);
  let mean = (r, s, a) => { let z = [0, 0, 0]; for (let d = 1; d <= 60; d++) { let k = whole15(d, { read: r, show: s, ask: a }); z = [z[0] + k.bump / 60, z[1] + k.wait / 60, z[2] + k.t / 60]; } return z; }, no = mean(0, 0, 0), rd = mean(0.5, 0, 0), deep = mean(1, 0, 0), sh = mean(0, 1, 0); check('読むと、ぶつかりそうな回数がへる', rd[0] < no[0] * 0.4); check('伝えても、へる', sh[0] < no[0] * 0.6); check('読みすぎると、手待ちがふえる', deep[1] > rd[1] + 0.8); let f = (d) => { let k = whole15(d, { read: 0.5, show: 0.5, ask: 0.5 }); return intHash([[k.t, k.wait, k.bump], k.by, k.who.map((a) => a.x)]); }; check('同じ日なら、同じ動き', f(7) === f(7) && f(7) !== f(8)); reportSelfTest();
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
