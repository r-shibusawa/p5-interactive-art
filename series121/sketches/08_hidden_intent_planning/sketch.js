// ============================================
// 08 分からないまま動く ─ 庭のせまい橋に、人とロボットが同時に来た。相手は「ゆずる人」？ 「いそぐ人」？ ロボットは確率 b しか知らない。
// 手は 4 つ：わたる（ゆずる人なら得、いそぐ人なら鉢合わせの損）、ゆずる、待って見る（安いが、手がかりは弱い）、少し出て止まる（反応が見える）。
// 先の先まで読むと、b がまん中のときだけ「少し出る」がいちばんになる。動くことが、質問になる。得と損と当たりやすさは、この教材で決めた模型。
// ← → はじめの b　↑↓ 鉢合わせの損　Z X 少し出たときの手がかりの当たりやすさ　P「少し出る」を使う・使わない　1〜3 相手　N 次の人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const PAY08 = { go: 10, crash: 20, give: -3, wait: 1, poke: 1.6 };   // ★ わたれた得、鉢合わせの損、ゆずる（少し損）、待つ手間、少し出る手間
const EYEW08 = 0.6, EYEP08 = 0.85, DEEP08 = 4;   // ★ 手がかりが正しい確率（待つ、少し出る）と、残り何回まで見られるか
const DO08 = ['わたる', 'ゆずる', '待って見る', '少し出る'], COL08 = [KAKI, AOI, KARASHI, KOKE];
let first08 = 0.5, pay08 = { ...PAY08 }, eye08 = EYEP08, poke08 = true, who08 = 2, seed08 = 1, ep08 = null, clock08 = 0, tab08 = null, sum08 = [0, 0], demo08 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { first08 = 0.5; pay08 = { ...PAY08 }; eye08 = EYEP08; poke08 = true; who08 = 2; seed08 = 1; sum08 = [0, 0]; demo08 = 0; plan08(); meet08(); }
function plan08() { let L = rangeN(101).map((i) => i / 100), pw = { pay: pay08, eye: eye08 }; tab08 = { b: L, all: L.map((b) => value08(b, DEEP08, pw, true)), blind: L.map((b) => value08(b, DEEP08, pw, false)), q: L.map((b) => acts08(b, DEEP08, pw, poke08)) }; }
function meet08() { rngPush(4000 + seed08); let yields = who08 === 0 ? true : who08 === 1 ? false : rnd() < first08; ep08 = { b: first08, left: DEEP08, yields, act: -1, obs: -1, t: 0, over: 0, got: 0, log: [first08], step: [] }; rngPop(); clock08 = 0; choose08(); }

// ---- 先読み：b = 相手がゆずる人である確率、h = あと何回見られるか
function learn08(b, good, eye) { let a = good ? eye : 1 - eye, c = good ? 1 - eye : eye, z = a * b + c * (1 - b); return [z > 0 ? (a * b) / z : b, z]; }   // 「ゆずりそう」（good）か「来そう」を見たあとの b と、それが見える確率
function acts08(b, h, w, poke) {         // 4 つの手の、これからの得の期待値（使えない手は −∞）
  let q = [b * w.pay.go - (1 - b) * w.pay.crash, w.pay.give, -Infinity, -Infinity]; if (h > 0) [[w.pay.wait, EYEW08], [w.pay.poke, w.eye]].forEach(([c, e], i) => { if (i && !poke) return; let v = -c; for (let g of [true, false]) { let [b2, z] = learn08(b, g, e); v += z * value08(b2, h - 1, w, poke); } q[2 + i] = v; }); return q;
}
function value08(b, h, w, poke) { return Math.max(...acts08(b, h, w, poke)); }
function choose08() { let e = ep08; e.q = acts08(e.b, e.left, { pay: pay08, eye: eye08 }, poke08); e.act = argMax(e.q); e.t = 0; if (e.act > 1) { rngPush(seed08 * 97 + e.left * 13 + 5); let p = e.act === 3 ? eye08 : EYEW08; e.obs = (rnd() < p) === e.yields; rngPop(); } e.step.push(e.act); }
function tickEp08(dt) {
  let e = ep08; e.t += dt; if (e.act > 1 && e.t > 2.1) { e.got -= e.act === 3 ? pay08.poke : pay08.wait; e.b = learn08(e.b, e.obs, e.act === 3 ? eye08 : EYEW08)[0]; e.log.push(e.b); e.left--; choose08(); }
  else if (e.act < 2 && !e.over && e.t > 2.2) { e.over = 1; e.got += e.act === 1 ? pay08.give : e.yields ? pay08.go : -pay08.crash; sum08 = [sum08[0] + 1, sum08[1] + e.got]; }
}

function draw() {
  tickEp08(frameSec()); if (ep08.over && ep08.t > 4.4) { seed08++; if (autoOn) { demo08++; first08 = [0.5, 0.62, 0.35, 0.92, 0.15, 0.55][demo08 % 6]; who08 = 2; } meet08(); }
  shojiBg(); hudTitle('分からないまま動く', '← → はじめの b　↑↓ 鉢合わせの損　Z X 少し出たときの手がかりの当たりやすさ　P「少し出る」を使う・使わない　1〜3 相手　N 次の人　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, y0 = 100, h = height - y0 - 40, h1 = h * 0.52; bridge08(30, y0, W, h1); plot08(30, y0 + h1 + 16, W * 0.58, h - h1 - 16); side08(48 + W * 0.58, y0 + h1 + 16, W * 0.42 - 18, h - h1 - 16); autoBadge(); drawSelfTest();
}
function bridge08(x, y, w, h) {
  sheet(x, y, w, h); let e = ep08, t = e.t, cx = x + w / 2, L = w * 0.27, base = y + h * 0.72, arch = (X) => { let u = (X - cx) / L; return Math.abs(u) >= 1 ? base : base - h * 0.2 * (1 - u * u); }; clipBox(x + 10, y + 10, w - 20, h - 20, 4, () => {
    noStroke(); fill(222, 226, 224); rect(x, y, w, h); fill(250, 240, 214); ellipse(cx + w * 0.28, y + h * 0.2, h * 0.24, h * 0.24); fill(176, 190, 176); for (let i = 0; i < 9; i++) ellipse(x + (i * w) / 8, y + h * 0.56, w * 0.2, h * (0.3 + 0.12 * ((i * 5) % 3))); fill(150, 176, 194); rect(x, y + h * 0.78, w, h * 0.3); fill(255, 255, 255, 70); for (let i = 0; i < 16; i++) rect(x + ((i * 0.618) % 1) * w, y + h * (0.81 + 0.011 * i), 60 + (i % 4) * 26, 2, 1); fill(...KAGE, 46); beginShape(); for (let i = 0; i <= 20; i++) { let X = cx - L + (2 * L * i) / 20; vertex(X, 2 * (y + h * 0.8) - arch(X) + 8); } vertex(cx + L, y + h * 0.86); vertex(cx - L, y + h * 0.86); endShape(CLOSE);
    fill(...KOKE); rect(x, base, w / 2 - L + 14, h); rect(cx + L - 14, base, w, h); fill(...mixCol(KOKE, INK, 0.2)); rect(x, base, w / 2 - L + 14, 6); rect(cx + L - 14, base, w, 6); fill(...mixCol([178, 70, 48], INK, 0.12)); beginShape(); for (let i = 0; i <= 24; i++) { let X = cx - L - 8 + ((2 * L + 16) * i) / 24; vertex(X, arch(X)); } for (let i = 24; i >= 0; i--) { let X = cx - L - 8 + ((2 * L + 16) * i) / 24; vertex(X, arch(X) + 13); } endShape(CLOSE); stroke(178, 70, 48); strokeWeight(4); for (let i = 0; i <= 8; i++) { let X = cx - L + (2 * L * i) / 8; line(X, arch(X), X, arch(X) - h * 0.1); } noFill(); polyline(rangeN(25).map((i) => { let X = cx - L + (2 * L * i) / 24; return [X, arch(X) - h * 0.1]; })); noStroke(); });
  let R0 = cx - L * 1.2, P0 = cx + L * 1.2, rx = R0, px = P0, s = h * 0.36, msg = '', say2 = ''; if (e.act === 3) { rx = R0 + L * 0.45 * smooth01(t / 0.5) * (1 - smooth01((t - 1.5) / 0.5)); } if (e.act > 1) { let c = smooth01((t - 0.7) / 0.4) * (1 - smooth01((t - 1.7) / 0.4)); px = P0 + (e.obs ? 14 : -L * 0.24) * c * (e.act === 3 ? 1 : 0.5); if (t > 0.8) say2 = e.obs ? '（足を止めた）' : '（足が前へ出た）'; msg = DO08[e.act] + '…'; }
  if (e.act === 0) { msg = 'わたります'; if (e.yields) { rx = R0 + (P0 - R0 + 190) * smooth01(t / 3.4); px = P0 + 34; say2 = 'どうぞ'; } else { let m = smooth01(t / 1.7), b = smooth01((t - 2.5) / 1.5); rx = R0 + (cx - 34 - R0) * m * (1 - b); px = P0 + (cx + 34 - P0) * m; say2 = t > 1.6 ? 'おっと' : ''; if (t > 2.5) { msg = '下がります'; px = cx + 34 + (R0 - 90 - cx) * b * 0.55; } } }
  if (e.act === 1) { msg = 'お先にどうぞ'; rx = R0 - 60 * smooth01(t / 0.7); px = P0 + (x + 60 - P0) * smooth01(t / 3.8); }
  robotSide(rx, arch(rx) + 2, s * 0.8, 1, e.act === 3 && t > 0.3 && t < 1.7 ? 1 : 0.6); personSide(px, arch(px) + 2, s, AOI, -1, Math.abs(px - P0) > 40 && e.act < 2 && t < 3.8 ? px * 0.1 : null); sayTag(msg, rx, arch(rx) - s * 0.86, KAKID, PALK); if (say2) sayTag(say2, px, arch(px) - s * 1.05, AOID); say('ロボットの b（ゆずる人だと思う確率）= ' + fmtN(e.b), x + 24, y + 36, INK, 16); hbar(x + 24, y + 46, 250, 10, e.b, KOKE); let kind = e.yields ? 'ゆずる人' : 'いそぐ人'; say(e.over ? '本当は「' + kind + '」　この回の得 ' + fmtN(e.got, 1) : '本当は…（ロボットは知らない）', x + w - 24, y + 36, e.over ? INK : DIMC, 14, RIGHT);
}
function plot08(x, y, w, h) {
  sheet(x, y, w, h, '先を読んだときの得の期待値 V(b)、あと ' + DEEP08 + ' 回まで見られるとき'); let lo = -6, g = { x: x + 46, y: y + 62, w: w - 66, h: h - 112, x0: 0, x1: 1, y0: lo, y1: 10.5 }; plotAxes(g, '相手がゆずる人である確率 b', '', [0, 0.25, 0.5, 0.75, 1], [-5, 0, 5, 10]); let q = tab08.q.map(argMax), st = 0; for (let i = 1; i <= 101; i++) if (i === 101 || q[i] !== q[st]) { let a = Math.max(0, st / 100 - 0.005), b = Math.min(1, i / 100 - 0.005); noStroke(); fill(...COL08[q[st]], 62); rect(gX(g, a), g.y, gX(g, b) - gX(g, a), g.h); if (b - a > 0.09) say(DO08[q[st]], (gX(g, a) + gX(g, b)) / 2, g.y + 19, INK, 13, CENTER); st = i; }
  clipBox(g.x, g.y, g.w, g.h, 0, () => { stroke(...KAKI, 150); strokeWeight(1.5); line(gX(g, 0), g.y + g.h - ((-pay08.crash - lo) / (10.5 - lo)) * g.h, gX(g, 1), gY(g, pay08.go)); stroke(...AOI, 150); line(gX(g, 0), gY(g, pay08.give), gX(g, 1), gY(g, pay08.give)); }); drawCurve(g, tab08.blind, KARASHI, 2.5, tab08.b); drawCurve(g, tab08.all, INK, 3, tab08.b); ep08.log.forEach((b, i, L) => { let X = gX(g, b), Y = gY(g, (poke08 ? tab08.all : tab08.blind)[Math.round(b * 100)]); noStroke(); fill(...KAKI, i === L.length - 1 ? 255 : 110); ellipse(X, Y, i === L.length - 1 ? 14 : 9, i === L.length - 1 ? 14 : 9); }); let lx = g.x, ly = g.y + g.h + 30; legend(lx, ly, [[INK, '「少し出る」も使える']]); legend(lx + 190, ly, [[KARASHI, '使えない（待つだけ）']]);
}
function side08(x, y, w, h) {
  sheet(x, y, w, h, 'いまの b での、4 つの手'); let e = ep08, rh = Math.min(27, h * 0.085); DO08.forEach((n, i) => { let Y = y + 48 + i * rh, v = e.q[i], best = i === e.act; noStroke(); if (best) { fill(...PALK); rect(x + 10, Y - 15, w - 20, rh - 3, 4); } fill(...COL08[i]); rect(x + 18, Y - 9, 11, 11, 2); say(n, x + 38, Y + 1, INK, 14); if (isFinite(v)) hbar(x + 128, Y - 8, w - 220, 9, (v + 10) / 20, COL08[i]); say(isFinite(v) ? fmtN(v) : '使えない', x + w - 20, Y + 1, isFinite(v) ? INK : DIMC, 13, RIGHT); });
  let y2 = y + 48 + 4 * rh + 24, k = Math.min(40, (y + h - y2 - 44) / 2.4); drawKnob('first', x + 22, y2, w - 44, first08, 0, 1, 'はじめの b', fmtN(first08)); drawKnob('crash', x + 22, y2 + k, w - 44, pay08.crash, 2, 40, '鉢合わせの損', fmtN(pay08.crash, 0)); drawKnob('eye', x + 22, y2 + 2 * k, w - 44, eye08, 0.5, 0.98, '少し出たときの手がかりが正しい確率', fmtN(eye08)); say((poke08 ? 'P 少し出る：使う' : 'P 少し出る：使わない') + (sum08[0] ? '　' + sum08[0] + ' 人の平均の得 ' + fmtN(sum08[1] / sum08[0], 1) : ''), x + 20, y + h - 12, poke08 ? OKC : DIMC, 13);
}
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; slide08(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) slide08(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function slide08(k, v) { if (k === 'first') first08 = clampv(v, 0, 1); else if (k === 'crash') pay08 = { ...pay08, crash: clampv(v, 2, 40) }; else eye08 = clampv(v, 0.5, 0.98); sum08 = [0, 0]; plan08(); meet08(); }
function keyPressed() {
  if (commonKey('hidden-intent', restart08)) return false;
  if (key === RIGHT_ARROW) slide08('first', first08 + 0.05); else if (key === LEFT_ARROW) slide08('first', first08 - 0.05); else if (key === UP_ARROW) slide08('crash', pay08.crash + 2); else if (key === DOWN_ARROW) slide08('crash', pay08.crash - 2); else if (key === 'x' || key === 'X') slide08('eye', eye08 + 0.05); else if (key === 'z' || key === 'Z') slide08('eye', eye08 - 0.05); else if (key === 'p' || key === 'P') { poke08 = !poke08; sum08 = [0, 0]; plan08(); meet08(); } else if (key >= '1' && key <= '3') { who08 = +key - 1; meet08(); } else if (key === 'n' || key === 'N') { seed08++; meet08(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. b を 0.05 と 0.95 にすると、「少し出る」は選ばれる？ なぜ？
// 2. Z で手がかりの当たりやすさを 0.6 まで下げると、「少し出る」の色の帯はどうなる？
// 3. 黒い線と、からし色の線の間が、いちばん開くのは b がいくつのとき？ それが「試せること」の値うち
// 4. 人どうしでも、少し出て止まることがある。相手をこわがらせない「少し」とは、どれくらい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(88); let w = { pay: PAY08, eye: EYEP08 }, B = rangeN(101).map((i) => i / 100), V = B.map((b) => value08(b, 3, w, true)), convex = true; for (let i = 1; i < 100; i++) if (V[i] > (V[i - 1] + V[i + 1]) / 2 + 1e-9) convex = false; check('V(b) は下にふくらむ（凸）', convex);
  let G = [[PAY08.go, -PAY08.crash], [PAY08.give, PAY08.give]]; for (let d = 0; d < 2; d++) { let N = [[PAY08.go, -PAY08.crash], [PAY08.give, PAY08.give]]; for (let [c, e] of [[PAY08.wait, EYEW08], [PAY08.poke, EYEP08]]) for (let a of G) for (let b of G) N.push([-c + e * a[0] + (1 - e) * b[0], -c + (1 - e) * a[1] + e * b[1]]); G = N; } check('先読みの V = 作戦を全部ならべて直線の最大をとった答え（あと 2 回）', B.every((b) => near(value08(b, 2, w, true), Math.max(...G.map((g) => b * g[0] + (1 - b) * g[1])), 1e-9)));
  let A = B.map((b) => argMax(acts08(b, DEEP08, w, true))), i0 = A.indexOf(3), i1 = A.lastIndexOf(3); check('「少し出る」は、b のまん中の、ひとつづきの所でだけ選ばれる', i0 > 5 && i1 < 95 && i1 - i0 > 25 && A.slice(i0, i1 + 1).every((a) => a === 3)); check('はしでは、すぐに決める（b が小さければゆずる、大きければわたる）', A[0] === 1 && A[100] === 0); let ge = true, more = true; for (let b of B) { if (value08(b, 3, w, true) < value08(b, 3, w, false) - 1e-12) ge = false; if (value08(b, 3, w, true) < value08(b, 2, w, true) - 1e-12) more = false; } check('使える手や、見る回数がふえても、得の期待値は下がらない', ge && more && value08(0.5, 3, w, true) > value08(0.5, 3, w, false) + 0.5);
  let mart = true; for (let r = 0; r < 60; r++) { let b = rnd(), e = rndRange(0.5, 0.98), [b1, z1] = learn08(b, true, e), [b2, z2] = learn08(b, false, e); if (!near(z1 + z2, 1, 1e-12) || !near(z1 * b1 + z2 * b2, b, 1e-12)) mart = false; } check('見たあとの b の平均は、見る前の b と同じ', mart); check('手がかりがでたらめ（0.5）なら、少し出る値うちはない', !B.some((b) => argMax(acts08(b, DEEP08, { pay: PAY08, eye: 0.5 }, true)) === 3));
  let s = 0, n = 4000; for (let i = 0; i < n; i++) { let y = rnd() < 0.5, b = 0.5, h = 3; for (;;) { let a = argMax(acts08(b, h, w, true)); if (a === 0) { s += y ? PAY08.go : -PAY08.crash; break; } if (a === 1) { s += PAY08.give; break; } let e = a === 3 ? EYEP08 : EYEW08; s -= a === 3 ? PAY08.poke : PAY08.wait; b = learn08(b, (rnd() < e) === y, e)[0]; h--; } } check('4000 人と会ったときの平均の得が、V(0.5) と合う', near(s / n, value08(0.5, 3, w, true), 0.6)); rngPop(); reportSelfTest();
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
