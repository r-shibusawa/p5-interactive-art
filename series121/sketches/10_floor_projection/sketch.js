// ============================================
// 10 次に通る所を床に描く ─ ロボットが、これから通る道を、光の帯で床に映す。長く映せば、人は早くよけられる。でも、道が書き直されると、よけ直しになる。
// 書き直しは、1 秒あたり r 回の割合でばらばらに起きる。L 秒先の道がそのまま残る割合は exp(−r × L) で小さくなるので、役に立つ早さ L × 残る割合は、L = 1 ÷ r のあたりが頂上。
// 人の「信用」は、約束どおりなら少しずつ増え、書き直されると、映していた長さのうち消えた分だけ減る（この教材で決めた模型）。信用が低い人は、帯を見ても動かない。
// ← → 映す長さ L　↑↓ 書き直しの割合 r　スペース 今すぐ書き直す　B ちょうどよい長さ　N 別の道　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const SHOW10 = 2.4, RATE10 = 0.25;       // ★ 映す長さ L（秒）と、書き直しの割合 r（回/秒）
const KNOT10 = 0.8, SPEED10 = 1.1, DT10 = 0.02, HURRY10 = 0.9;   // 道の節の間（秒）、速さ（m/秒）、計算のきざみ（秒）、人が落ちついてよけるのに要る時間（秒）
const UP10 = 0.10, DOWN10 = 0.45;        // ★ 信用のふえ方（1 秒あたり）と、へり方
let show10 = SHOW10, rate10 = RATE10, seed10 = 1, run10 = null, spare10 = 0, clock10 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { show10 = SHOW10; rate10 = RATE10; seed10 = 1; clock10 = 0; begin10(); }
function begin10() { run10 = start10(1500 + seed10); spare10 = 0; }

// ---- 道：0.8 秒ごとの節（左右の位置）を、なめらかにつなぐ。書き直しは、いま向かっている節の、次の節から先
function start10(seed) { rngPush(seed); let r = { t: 0, y: [0, 0], n: 0, rng: 0, ghost: null, trust: 0.5, men: [], tally: [0, 0, 0], hist: [], past: [], nextMan: 3 }; r.rng = rngState; rngPop(); return r; }
function use10(r, f) { let keep = rngState; rngState = r.rng; let v = f(); r.rng = rngState; rngState = keep; return v; }   // この道だけの乱数
function knot10(r, k) { while (r.y.length <= k) { let p = r.y[r.y.length - 1]; r.y.push(clampv(p + use10(r, () => rndRange(-1.1, 1.1)), -1.1, 1.1)); } return r.y[k]; }
function yAt10(r, t) { let k = Math.floor(t / KNOT10), u = t / KNOT10 - k; return knot10(r, k) + (knot10(r, k + 1) - knot10(r, k)) * smooth01(u); }
function rewrite10(r, L) {               // 書き直す：次の節より先を、離れた値にする。映していた分のうち、消えた割合を返す
  let k0 = Math.ceil(r.t / KNOT10 + 1e-9), from = k0 * KNOT10; r.ghost = { t0: r.t, pts: rangeN(41).map((i) => { let q = r.t + (L * i) / 40; return [q, yAt10(r, q)]; }), age: 0, from }; for (let k = k0 + 1; k < r.y.length; k++) { let o = r.y[k]; r.y[k] = o > 0 ? use10(r, () => rndRange(-1.1, o - 0.8)) : use10(r, () => rndRange(o + 0.8, 1.1)); } r.n++; let lost = clampv((r.t + L - from) / L, 0, 1); r.trust *= 1 - DOWN10 * lost; return lost;
}
function step10(r, L, rate) {            // DT10 だけ進める
  r.t += DT10; r.trust += UP10 * DT10 * (1 - r.trust); if (use10(r, rnd) < rate * DT10) rewrite10(r, L); if (r.ghost) { r.ghost.age += DT10; if (r.ghost.age > 1.2) r.ghost = null; }
  while (r.nextMan < r.t + 12) { r.men.push({ t: r.nextMan, y: 0, side: 0, told: -1, late: false, redo: false, done: false, coat: r.men.length % 3 }); r.nextMan += 2.6 + use10(r, () => rndRange(0, 0.8)); }
  for (let m of r.men) { if (m.done) continue; let lead = m.t - r.t; if (lead < -0.2) { m.done = true; r.tally[m.redo ? 2 : m.late ? 1 : 0]++; continue; } let py = yAt10(r, m.t), see = lead <= L && lead > 0, away = py > 0 ? -1 : 1;
    if (!m.side && see) { if (m.wait === undefined) m.wait = use10(r, rnd) < 0.25 + 0.75 * r.trust ? 0 : 1; if (!m.wait || lead < HURRY10) { m.side = away; m.told = lead; m.late = lead < HURRY10 - 0.03; } } else if (!m.side && lead < 0.45) { m.side = away; m.late = true; }
    if (m.side && lead > 0 && lead < L && py * m.side > 0.35 && !m.redo) { m.redo = true; m.side = away; } let goal = m.side ? clampv(m.side * 0.95 + (py * m.side > -0.2 ? m.side * 0.25 : 0), -1.3, 1.3) : 0; m.y += clampv(goal - m.y, -1.6 * DT10, 1.6 * DT10); }
  if (r.men.length > 40) r.men = r.men.filter((m) => m.t > r.t - 8); if (Math.floor(r.t * 4) !== Math.floor((r.t - DT10) * 4)) { r.hist.push(r.trust); if (r.hist.length > 240) r.hist.shift(); }
}
function keep10(L, r) { let s = 0; for (let i = 0; i < 200; i++) s += Math.exp(-r * Math.max(0, L - (KNOT10 * (i + 0.5)) / 200)); return s / 200; }   // L 秒先が、書き直されずに残る割合。すぐ次の節までは変えないので、その分（0〜0.8 秒の平均）だけ長持ちする
function useful10(L, r) { return L * keep10(L, r); }
function best10(r) { let L = rangeN(60).map((i) => 0.2 + i * 0.1); return L[argMax(L.map((v) => useful10(v, r)))]; }

function draw() {
  let dt = frameSec(); if (autoOn) { clock10 += dt; let c = Math.floor(clock10 / 13) % 4; show10 = [2.4, 0.7, 6, best10(rate10)][c]; } spare10 += dt; while (spare10 >= DT10) { spare10 -= DT10; step10(run10, show10, rate10); }
  shojiBg(); hudTitle('次に通る所を床に描く', '← → 映す長さ L　↑↓ 書き直しの割合 r　スペース 今すぐ書き直す　B ちょうどよい長さ　N 別の道　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, h = height - 124, h1 = h * 0.52; floor10(30, 84, W, h1); graph10(30, 100 + h1, W * 0.62, h - h1 - 16); side10(48 + W * 0.62, 100 + h1, W * 0.38 - 18, h - h1 - 16); autoBadge(); drawSelfTest();
}
function floor10(x, y, w, h) {
  sheet(x, y, w, h); let r = run10, k = (h - 20) / 3.7, cx = x + w * 0.2, cy = y + h / 2, X = (t) => cx + (t - r.t) * SPEED10 * k, Y = (v) => cy + v * k, tEnd = r.t + (w * 0.8) / k / SPEED10; clipBox(x + 10, y + 10, w - 20, h - 20, 4, () => {
    let v = { x: cx - r.t * SPEED10 * k, y: cy - 2 * k, k }, c = drawingContext; noStroke(); fill(170, 164, 146); rect(x, y, w, h); let i0 = Math.floor(((r.t * SPEED10 * k - w * 0.25) / k / 2)) - 1; for (let i = i0; i < i0 + w / k / 2 + 4; i++) for (let j = 0; j < 4; j++) { let xx = v.x + (i * 2 + (j % 2)) * k, yy = v.y + j * k; fill(...((i + j) % 2 ? [182, 178, 156] : [174, 170, 148])); rect(xx, yy, 2 * k, k); fill(84, 88, 84, 120); rect(xx, yy, 2 * k, 0.05 * k); }
    let band = (pts, col, wd) => { c.save(); c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore(); }; if (r.ghost) { let a = 1 - r.ghost.age / 1.2; band(r.ghost.pts.filter((p) => p[0] >= r.ghost.from - 0.1).map((p) => [X(p[0]), Y(p[1])]), 'rgba(178,46,46,' + 0.5 * a + ')', 0.5 * k); }
    let P = rangeN(61).map((i) => { let t = r.t + (show10 * i) / 60; return [X(t), Y(yAt10(r, t))]; }); band(P, 'rgba(255,214,130,0.42)', 0.72 * k); band(P, 'rgba(255,240,190,0.8)', 0.5 * k); for (let q = Math.ceil(r.t / 0.5) * 0.5; q < r.t + show10; q += 0.5) { let a = Math.atan2(Y(yAt10(r, q + 0.02)) - Y(yAt10(r, q)), 0.02 * SPEED10 * k); push(); translate(X(q), Y(yAt10(r, q))); rotate(a); noStroke(); fill(...KAKI, 190); triangle(0.13 * k, 0, -0.06 * k, -0.13 * k, -0.06 * k, 0.13 * k); pop(); }
    band(rangeN(50).map((i) => { let t = Math.max(0, r.t - 3 + (3 * i) / 49); return [X(t), Y(yAt10(r, t))]; }), 'rgba(162,74,20,0.28)', 0.06 * k); for (let m of r.men) { let xx = X(m.t); if (xx < x - 60 || m.t > tEnd + 1) continue; personTop(xx, Y(m.y), Math.PI, k * 1.05, [AOI, SUMIRE, KOKE][m.coat], m.side && Math.abs(m.y) < 0.9 ? r.t * 14 : null); let s = m.redo ? 'よけ直し' : m.late && m.side ? 'あわてた' : m.side ? '早めによけた' : ''; if (s && m.t > r.t - 2) sayTag(s, xx, Y(m.y) - 0.32 * k, m.redo ? BADC : m.late ? KAKID : OKC); } });
  robotTop(X(r.t), Y(yAt10(r, r.t)), Math.atan2(yAt10(r, r.t + 0.02) - yAt10(r, r.t), 0.02 * SPEED10), k * 1.1, 0.9); say('光の帯 = ' + fmtN(show10, 1) + ' 秒先まで', x + 24, y + 34, INK, 15); if (r.ghost) say('書き直した', x + w - 24, y + 34, BADC, 15, RIGHT);
}
function graph10(x, y, w, h) {
  sheet(x, y, w, h, '映す長さ L と、役に立つ早さ'); let Ls = rangeN(66).map((i) => 0.05 + i * 0.1), g = { x: x + 44, y: y + 56, w: w * 0.52 - 40, h: h - 116, x0: 0, x1: 6.5, y0: 0, y1: Math.max(1, ...Ls.map((L) => useful10(L, rate10))) * 1.12 }; plotAxes(g, '映す長さ L（秒）', 'L × 残る割合（秒）', [0, 1, 2, 3, 4, 5, 6], [0, +(g.y1 * 0.45).toPrecision(1), +(g.y1 * 0.9).toPrecision(1)]); drawCurve(g, Ls.map((L) => useful10(L, rate10)), KAKI, 3.5, Ls); drawCurve(g, Ls.map((L) => keep10(L, rate10) * g.y1 * 0.9), AOI, 2, Ls); let b = best10(rate10); dashLine(gX(g, b), g.y, gX(g, b), g.y + g.h, INK, 1.4); noStroke(); fill(...INK); ellipse(gX(g, show10), gY(g, useful10(show10, rate10)), 13, 13); legend(g.x, g.y + g.h + 26, [[KAKI, '役に立つ早さ']]); legend(g.x, g.y + g.h + 44, [[AOI, '残る割合（形だけ）']]);
  let g2 = { x: x + w * 0.52 + 54, y: y + 56, w: w * 0.48 - 76, h: h - 116, x0: 0, x1: 60, y0: 0, y1: 1 }; plotAxes(g2, '最近の 60 秒', '信用（この教材で決めた模型）', [0, 30, 60], [0, 0.5, 1]); let H = run10.hist; drawCurve(g2, H, KOKE, 3, H.map((_, i) => 60 - (H.length - 1 - i) / 4)); say('書き直し ' + run10.n + ' 回', g2.x, g2.y + g2.h + 34, INK, 13);
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, 'すれちがった人'); let T = run10.tally, n = sumOf(T), N = ['早めによけた', 'あわてた', 'よけ直し'], C = [KOKE, KAKI, BADC]; N.forEach((s, i) => { let Y = y + 50 + i * 24; say(s, x + 18, Y, INK, 13); hbar(x + 112, Y - 9, w - 190, 10, n ? T[i] / n : 0, C[i]); say(T[i] + ' 人', x + w - 18, Y, INK, 13, RIGHT); }); let Y = y + 148; drawKnob('show', x + 22, Y, w - 44, show10, 0.3, 6.5, '映す長さ L（秒）', fmtN(show10, 1)); drawKnob('rate', x + 22, Y + 44, w - 44, rate10, 0.02, 1, '書き直しの割合 r（回/秒）', fmtN(rate10)); say('ちょうどよい L は ' + fmtN(best10(rate10), 1) + ' 秒（1 ÷ r = ' + fmtN(1 / rate10, 1) + '）', x + 20, Y + 76, INK, 14);
  if (Y + 120 < y + h) say('0.9 秒より短いと、よける時間が足りない', x + 20, Y + 98, DIMC, 12);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; slide10(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) slide10(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function slide10(k, v) { if (k === 'show') show10 = clampv(v, 0.3, 6.5); else rate10 = clampv(v, 0.02, 1); run10.tally = [0, 0, 0]; }
function keyPressed() {
  if (commonKey('floor-projection', restart10)) return false;
  if (key === RIGHT_ARROW) slide10('show', show10 + 0.3); else if (key === LEFT_ARROW) slide10('show', show10 - 0.3); else if (key === UP_ARROW) slide10('rate', rate10 + 0.05); else if (key === DOWN_ARROW) slide10('rate', rate10 - 0.05); else if (key === ' ') rewrite10(run10, show10); else if (key === 'b' || key === 'B') slide10('show', best10(rate10)); else if (key === 'n' || key === 'N') { seed10++; begin10(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. L を 0.5 と 6 にして、「あわてた」と「よけ直し」をくらべよう
// 2. r を 0.02 にすると、ちょうどよい L は？ 書き直さないロボットなら、いくらでも長く映してよい？
// 3. スペースを続けて押すと、信用はどうなる？ もどるのに、何秒かかる？
// 4. 遠くほど、うすく・ぼんやり描いたら？ 「まだ決まっていない」は、どう見せるとよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let keepOk = true, cont = true; for (let s = 1; s <= 8; s++) { let r = start10(s), L = 3, log = []; for (let i = 0; i < 1500; i++) { let n = r.n, y0 = yAt10(r, r.t); if (i % 100 === 0) log.push([r.t + L, yAt10(r, r.t + L), 0]); step10(r, L, 0); if (r.n !== n) keepOk = false; if (Math.abs(yAt10(r, r.t) - y0) > 0.1) cont = false; for (let q of log) if (!q[2] && r.t >= q[0]) { q[2] = 1; if (!near(yAt10(r, q[0]), q[1], 1e-12)) keepOk = false; } } if (log.filter((q) => q[2]).length < 10) keepOk = false; }
  check('書き直さなければ、映した道と、実際に通った道は同じ', keepOk); let same = true, moved = true; for (let s = 1; s <= 60; s++) { let r = start10(s); for (let i = 0; i < 100 + s; i++) step10(r, 3, 0); yAt10(r, r.t + 5); let from = Math.ceil(r.t / KNOT10 + 1e-9) * KNOT10, a = [0, 0.3, 0.9].map((u) => yAt10(r, r.t + u * (from - r.t))), far = r.y.slice(); rewrite10(r, 3); if ([0, 0.3, 0.9].some((u, i) => !near(yAt10(r, r.t + u * (from - r.t)), a[i], 1e-12))) same = false; for (let k = Math.round(from / KNOT10) + 1; k < far.length; k++) if (Math.abs(r.y[k] - far[k]) < 0.79) moved = false; } check('書き直しても、すぐ次の節までは変わらず、その先はかならず変わる', same && moved && cont);
  let hit = 0, all = 0; for (let s = 1; s <= 12; s++) { let r = start10(50 + s), Q = []; for (let i = 0; i < 6000; i++) { if (i % 7 === 0) Q.push([r.t + 2, yAt10(r, r.t + 2)]); step10(r, 2, 0.4); while (Q.length && r.t >= Q[0][0]) { let q = Q.shift(); all++; if (Math.abs(yAt10(r, q[0]) - q[1]) < 1e-9) hit++; } } } check('2 秒先が残った割合が、式と合う', near(hit / all, keep10(2, 0.4), 0.05)); check('役に立つ早さの頂上は、L = 1 ÷ r', [0.2, 0.25, 0.4, 0.5].every((r) => near(best10(r), 1 / r, 0.11)));
  let T = (n) => { let r = start10(3); for (let i = 0; i < 500; i++) { if (n && i % Math.round(500 / n) === 5) rewrite10(r, 3); step10(r, 3, 0); } return r.trust; }, v = [0, 1, 2, 4, 8].map(T); check('書き直しが多いほど、信用は低い（模型）', v.every((q, i) => !i || q < v[i - 1]) && v.every((q) => q > 0 && q < 1)); let go = (L, rate) => { let t = [0, 0, 0]; for (let s = 1; s <= 4; s++) { let r = start10(s * 7); for (let i = 0; i < 4000; i++) step10(r, L, rate); t = t.map((q, i) => q + r.tally[i]); } return t.map((q) => q / sumOf(t)); }, a = go(0.5, 0.25), b = go(6, 0.25), c = go(2.4, 0.25); check('短すぎると、あわてる人がふえる', a[1] > c[1] + 0.2); check('長すぎると、よけ直しがふえる', b[2] > a[2] + 0.1 && b[2] > c[2]); let h = (s) => { let r = start10(s); for (let i = 0; i < 1500; i++) step10(r, 2, 0.3); return intHash([r.y, r.hist, r.tally]); }; check('同じ種なら、同じ道と同じ人たち', h(4) === h(4) && h(4) !== h(5)); reportSelfTest();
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
