// ============================================
// 14 食い違いに気づく ─ ロボットは「ざぶとんは、まん中に丸く」と思っている。人は、いつのまにか「少し窓の方へ寄せて」並べはじめた。1 枚のずれは、手のゆらぎかもしれない。
// ずれの証拠を足しためる：S ← max(0, S + 証拠)。証拠 = 対数（寄せた計画での出やすさ ÷ 思っていた計画での出やすさ）。S が h をこえたら、止まって聞く（累積和の検出）。
// h を下げると早く気づくが、食い違っていないのに聞くことが増える。まちがって聞くまでの平均の枚数は、かならず e の h 乗より長い。
// ← → 聞く境目 h　↑↓ 寄せる幅 δ　スペース 今すぐ人の計画を変える　C 1 枚ごとに決めるやり方　N 別の人　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（障子と影：紙の白、うすずみ、柿色 = ロボット、青ねずみ = 人）
const WASHI = [233, 230, 222], PANEL = [252, 250, 245], INK = [44, 46, 58], DIMC = [94, 95, 106], LINEC = [213, 209, 199];   // 障子紙、白い紙、すみ、うすずみ、線
const KAKI = [228, 130, 68], KAKID = [162, 74, 20], PALK = [249, 222, 200], AOI = [88, 114, 150], AOID = [48, 74, 112], PALA = [212, 221, 234];   // 柿（ロボット）と、青ねずみ（人）
const KOKE = [120, 144, 100], SUMIRE = [146, 108, 140], KARASHI = [196, 158, 78], KAGE = [66, 72, 94], KIR = [196, 164, 124], OKC = [40, 108, 78], BADC = [178, 46, 46];   // こけ、すみれ、からし、影、木、よい、だめ
const FIVE = [KAKI, AOI, KOKE, SUMIRE, KARASHI];   // 行き先や品を見分ける 5 色

const LINE14 = 3.5, SHIFT14 = 0.5, WOB14 = 0.45, PACE14 = 0.75;   // ★ 聞く境目 h、寄せる幅 δ（m）、手のゆらぎ σ（m）、1 枚の時間（秒）
const RING14 = 12, MID14 = [4.6, 3.1], RAD14 = 1.75, ROOM14 = [9, 6.2];
let line14 = LINE14, shift14 = SHIFT14, single14 = false, seed14 = 1, crew14 = null, tick14 = 0, table14 = [], clock14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { line14 = LINE14; shift14 = SHIFT14; single14 = false; seed14 = 1; clock14 = 0; begin14(); }
function begin14() { seedRng(1400 + seed14); crew14 = { i: 0, S: 0, real: 0, think: 0, next: 9 + rndInt(6), since: -1, put: [], log: [], ask: 0, right: 0, wrong: 0, late: [], n: 0, held: null }; tick14 = 0; curve14(); }

// ---- 証拠と、累積和。x = 窓の方へのずれ（m）。いまの考え（0 か δ）と、もう一方の計画とをくらべる
function proof14(x, from, to) { return ((x - from) * (x - from) - (x - to) * (x - to)) / (2 * WOB14 * WOB14); }
function pile14(S, z) { return Math.max(0, S + z); }
function oneCut14(d, run) { return normInv(1 - 1 / run) * WOB14; }                       // 1 枚ごとに決めるやり方：まちがって聞く間隔が run 枚になる境目（m）
function arl14(h, d, changed) {          // S が h をこえるまでの平均の枚数。S を 40 の段に分けた連立方程式（証拠は正規分布：平均 ±K、分散 2K、K = δ² ÷ 2σ²）
  let K = (d * d) / (2 * WOB14 * WOB14), mu = changed ? K : -K, sd = Math.sqrt(2 * K), M = 40, w = (2 * h) / (2 * M - 1), A = [], F = (v) => normCdf((v - mu) / sd); for (let i = 0; i < M; i++) { let r = []; for (let j = 0; j < M; j++) { let up = F((j - i + 0.5) * w), lo = j ? F((j - i - 0.5) * w) : 0; r.push((i === j ? 1 : 0) - (up - lo)); } A.push(r); } return solveLin(A, new Array(M).fill(1))[0];
}
function curve14() { table14 = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6].map((h) => { let run = arl14(h, shift14, false); return { h, run, late: arl14(h, shift14, true), one: 1 / (1 - normCdf((oneCut14(shift14, run) - shift14) / WOB14)) }; }); }
function put14() {                       // 1 枚おく
  let c = crew14; if (c.n === c.next) flip14(); let a = (2 * Math.PI * c.i) / RING14 - Math.PI / 2, x = randn() * WOB14 + c.real * shift14, y = randn() * WOB14 * 0.35; c.put.push({ a, x, y, think: c.think }); if (c.put.length > RING14) c.put.shift(); let to = 1 - c.think, z = proof14(x, c.think * shift14, to * shift14); c.S = single14 ? Math.max(0, (to ? 1 : -1) * (x - c.think * shift14)) : pile14(c.S, z); let cut = single14 ? oneCut14(shift14, arl14(line14, shift14, false)) : line14, over = c.S >= cut; if (c.since >= 0) c.since++; c.log.push({ s: c.S / cut, z, real: c.real, think: c.think, ask: over }); if (c.log.length > 90) c.log.shift(); c.i = (c.i + 1) % RING14; c.n++; if (over) { c.ask = 2.6; if (c.real !== c.think) { c.right++; if (c.since >= 0) c.late.push(c.since); c.ok = true; } else { c.wrong++; c.ok = false; } }
}
function flip14() { let c = crew14; c.real = 1 - c.real; c.next = c.n + 20 + rndInt(14); c.since = c.real !== c.think ? 0 : -1; if (c.log.length) c.log[c.log.length - 1].turn = true; }

function draw() {
  let dt = frameSec(), c = crew14; if (autoOn) { clock14 += dt; let q = Math.floor(clock14 / 22) % 4, L = [3.5, 1, 6, 3.5][q]; if (line14 !== L || single14 !== (q === 3)) { line14 = L; single14 = q === 3; c.S = 0; c.right = c.wrong = 0; c.late = []; } } if (c.ask > 0) { c.ask -= dt; if (c.ask <= 0) { c.think = c.real; c.S = 0; c.since = -1; } } else { tick14 += dt; if (tick14 > PACE14) { tick14 = 0; put14(); } }
  shojiBg(); hudTitle('食い違いに気づく', '← → 聞く境目 h　↑↓ 寄せる幅 δ　スペース 今すぐ人の計画を変える　C 1 枚ごとに決めるやり方　N 別の人　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.58, h = height - 124, h1 = h * 0.68; hall14(30, 84, lw, h1); pile14Plot(30, 100 + h1, lw, h - h1 - 16); side14(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function cushion14(X, Y, s, a, col, al) { push(); translate(X, Y); rotate(a); noStroke(); fill(...col, al); rect(-s / 2, -s / 2, s, s, s * 0.2); if (al > 200) { fill(...mixCol(col, PANEL, 0.35)); rect(-s * 0.34, -s * 0.34, s * 0.68, s * 0.68, s * 0.14); fill(...KARASHI); ellipse(0, 0, s * 0.12, s * 0.12); } pop(); }
function hall14(x, y, w, h) {
  sheet(x, y, w, h); let c = crew14, v = fitView([x + 10, y + 10, w - 20, h - 20], ...ROOM14), k = v.k, off = c.think * shift14; clipBox(mX(v, 0), mY(v, 0), ROOM14[0] * k, ROOM14[1] * k, 4, () => { tatami([x, y, w, h], v, ...ROOM14); noStroke(); fill(...PANEL); rect(mX(v, ROOM14[0] - 0.35), mY(v, 0), 0.35 * k, ROOM14[1] * k); fill(...INK); for (let i = 0; i < 9; i++) rect(mX(v, ROOM14[0] - 0.35), mY(v, i * 0.75), 0.35 * k, 3); fill(255, 250, 228, 60); quad(mX(v, 8.6), mY(v, 0.4), mX(v, 8.6), mY(v, 5.6), mX(v, 5.2), mY(v, 6.2), mX(v, 5.2), mY(v, 1)); for (let i = 0; i < RING14; i++) { let a = (2 * Math.PI * i) / RING14 - Math.PI / 2; cushion14(mX(v, MID14[0] + off + RAD14 * Math.cos(a)), mY(v, MID14[1] + RAD14 * Math.sin(a)), 0.62 * k, a, KAGE, 62); } });
  say('窓', mX(v, ROOM14[0] - 0.62), mY(v, 0.5), INK, 14, RIGHT); arrowTo(mX(v, MID14[0]), mY(v, MID14[1]), mX(v, MID14[0] + shift14), mY(v, MID14[1]), DIMC, 2, 9); say('寄せる幅 δ', mX(v, MID14[0]) - 8, mY(v, MID14[1]) + 5, DIMC, 12, RIGHT); c.put.forEach((q, i) => { let X = mX(v, MID14[0] + q.x + RAD14 * Math.cos(q.a)), Y = mY(v, MID14[1] + q.y + RAD14 * Math.sin(q.a)); cushion14(X, Y, 0.6 * k, q.a, c.put.length - i > RING14 - 3 && c.put.length === RING14 ? mixCol(AOI, PANEL, 0.35) : AOI, 255); });
  let u = c.ask > 0 ? 0 : tick14 / PACE14, a = (2 * Math.PI * (c.i - 0.6 + u * 0.6)) / RING14 - Math.PI / 2, px = mX(v, MID14[0] + c.real * shift14 + (RAD14 + 0.85) * Math.cos(a)), py = mY(v, MID14[1] + (RAD14 + 0.85) * Math.sin(a)); personTop(px, py, a + Math.PI, k, AOI, c.ask > 0 ? null : c.n * 3 + u * 3); let rx = mX(v, 1.0), ry = mY(v, 5.2); robotTop(rx, ry, Math.atan2(mY(v, MID14[1]) - ry, mX(v, MID14[0]) - rx), k * 1.15, c.ask > 0 ? 1 : 0.5); if (c.ask > 0) { sayTag(c.think ? 'まん中に、もどしますか？' : '窓の方へ、寄せますか？', rx + 40, ry - 0.4 * k, KAKID, PALK); if (c.ask < 1.7) sayTag(c.ok ? 'うん、そうしよう' : 'ううん、そのままだよ', px, py - 0.35 * k, c.ok ? OKC : BADC); } say('影 = ロボットが思っている場所', mX(v, 0.2), mY(v, 0.42), INK, 13);
}
function pile14Plot(x, y, w, h) {
  sheet(x, y, w, h, single14 ? '1 枚のずれ（ためない）' : 'ためた証拠 S'); let c = crew14, gx = x + 20, gw = w - 40, gy = y + 42, gh = h - 62, bw = gw / 90, Y = (s) => gy + gh - Math.min(1.12, s) * gh * 0.86; noStroke(); fill(246, 244, 237); rect(gx, gy, gw, gh, 3); c.log.forEach((q, i) => { let X = gx + i * bw; if (q.real !== q.think) { noStroke(); fill(...PALK); rect(X, gy, bw + 0.5, gh); } }); c.log.forEach((q, i) => { let X = gx + i * bw; noStroke(); fill(...(q.ask ? KAKI : AOI)); rect(X + 1, Y(q.s), bw - 2, gy + gh - Y(q.s)); if (q.turn) { fill(...INK); triangle(X + bw - 5, gy, X + bw + 5, gy, X + bw, gy + 9); } }); dashLine(gx, Y(1), gx + gw, Y(1), KAKID, 2); say('聞く境目', gx + gw - 4, Y(1) - 5, KAKID, 12, RIGHT); say('▼ 人が計画を変えた所　柿色の地 = 食い違っている間', gx + 176, y + 25, DIMC, 12);
}
function side14(x, y, w, h) {
  sheet(x, y, w, h, '早く気づく と、まちがって聞く'); let g = { x: x + 48, y: y + 60, w: w - 70, h: h * 0.30, x0: 0.6, x1: 4, y0: 0, y1: Math.max(8, Math.min(40, table14[table14.length - 1].late * 1.15)) }, xs = table14.map((r) => Math.log10(r.run)); plotAxes(g, '', '気づくまでの枚数（たて）　まちがって聞くまでの枚数（よこ）', [], [0, Math.round(g.y1 / 2), Math.round(g.y1)]); for (let e of [1, 2, 3, 4]) say(['10', '100', '1000', '1 万'][e - 1], gX(g, e), g.y + g.h + 16, DIMC, 12, CENTER); clipBox(g.x, g.y, g.w, g.h, 3, () => { drawCurve(g, table14.map((r) => r.one), DIMC, 2.5, xs); drawCurve(g, table14.map((r) => r.late), KAKI, 3.5, xs); }); let run = arlNow14(), late = single14 ? run.one : run.late; noStroke(); fill(...INK); ellipse(gX(g, Math.log10(run.run)), gY(g, late), 13, 13); legend(g.x, g.y + g.h + 34, [[KAKI, 'ためて決める（累積和）'], [DIMC, '1 枚ごとに決める']]);
  let y2 = g.y + g.h + 106; drawKnob('line', x + 22, y2, w - 44, line14, 0.5, 7, '聞く境目 h', fmtN(line14, 1)); drawKnob('shift', x + 22, y2 + 44, w - 44, shift14, 0.2, 1.2, '寄せる幅 δ（m）。手のゆらぎは ' + WOB14 + ' m', fmtN(shift14)); let c = crew14, y3 = y2 + 86; say('計算：まちがって聞くまで ' + fmtN(run.run, 0) + ' 枚、気づくまで ' + fmtN(late, 1) + ' 枚', x + 20, y3, INK, 13); say('e の h 乗 = ' + fmtN(Math.exp(line14), 0) + ' 枚（これより短くはならない）', x + 20, y3 + 22, DIMC, 13); say('ここまで：正しく聞いた ' + c.right + ' 回、まちがって聞いた ' + c.wrong + ' 回', x + 20, y3 + 54, INK, 13); say(c.late.length ? '気づくまでの平均 ' + fmtN(meanOf(c.late), 1) + ' 枚' : '気づくまでの平均 ─', x + 20, y3 + 76, INK, 13); say((single14 ? 'C 1 枚ごとに決める：入（同じ間隔の境目にそろえた）' : 'C 1 枚ごとに決める：切'), x + 20, y3 + 108, single14 ? KAKID : DIMC, 13);
}
let nowKey14 = '', nowVal14 = null;
function arlNow14() { let k = line14.toFixed(3) + '/' + shift14.toFixed(3); if (k !== nowKey14) { nowKey14 = k; let run = arl14(line14, shift14, false); nowVal14 = { run, late: arl14(line14, shift14, true), one: 1 / (1 - normCdf((oneCut14(shift14, run) - shift14) / WOB14)) }; } return nowVal14; }
function mousePressed() { let k = knobGrab(); if (k) { autoOn = false; slide14(k, knobValue(k)); } return false; }
function mouseDragged() { if (knobHeld) slide14(knobHeld, knobValue(knobHeld)); return false; }
function mouseReleased() { knobHeld = null; }
function slide14(k, v) { let c = crew14; if (k === 'line') line14 = clampv(v, 0.5, 7); else { shift14 = clampv(v, 0.2, 1.2); curve14(); } c.S = 0; c.right = c.wrong = 0; c.late = []; }
function keyPressed() {
  if (commonKey('intent-mismatch', restart14)) return false;
  if (key === RIGHT_ARROW) slide14('line', line14 + 0.25); else if (key === LEFT_ARROW) slide14('line', line14 - 0.25); else if (key === UP_ARROW) slide14('shift', shift14 + 0.05); else if (key === DOWN_ARROW) slide14('shift', shift14 - 0.05); else if (key === ' ') { if (crew14.ask <= 0) flip14(); } else if (key === 'c' || key === 'C') { single14 = !single14; crew14.S = 0; crew14.right = crew14.wrong = 0; crew14.late = []; } else if (key === 'n' || key === 'N') { seed14++; begin14(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. h を 1 にすると、ロボットはどれくらい聞いてくる？ h = 6 では？
// 2. スペースで計画を変えて、何枚で気づくかを数えよう。δ を 0.3 にすると？
// 3. C で 1 枚ごとに決めるやり方にして、同じ「まちがって聞く間隔」でくらべよう
// 4. 人どうしの作業では、食い違いにどう気づく？ 「あれ？」と言いやすい場を作るには？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(141); let rec = true; for (let r = 0; r < 60; r++) { let S = 0, z = []; for (let i = 0; i < 25; i++) { z.push(rndRange(-1.5, 1.2)); S = pile14(S, z[i]); let b = 0; for (let k = 0; k <= i; k++) b = Math.max(b, sumOf(z.slice(k))); if (!near(S, b, 1e-9)) rec = false; } } check('S は、「どこから変わったとしたら」の証拠の合計の、いちばん大きい値', rec); check('証拠は、2 つの計画の出やすさの比の対数', near(proof14(0.3, 0, 0.5), (0.09 - 0.04) / (2 * WOB14 * WOB14)) && near(proof14(0.25, 0, 0.5), 0) && near(proof14(0.4, 0.5, 0), -proof14(0.4, 0, 0.5)));
  let run = (h, d, ch, n) => { let t = 0; for (let r = 0; r < n; r++) { let S = 0, k = 0; while (S < h && k < 4000) { S = pile14(S, proof14(randn() * WOB14 + (ch ? d : 0), 0, d)); k++; } t += k; } return t / n; }, a = arl14(2.5, 0.5, false), b = arl14(2.5, 0.5, true); check('まちがって聞くまでの枚数が、計算とくじで合う（1 割 5 分の幅）', near(run(2.5, 0.5, false, 500) / a, 1, 0.15)); check('気づくまでの枚数も合う', near(run(2.5, 0.5, true, 1500) / b, 1, 0.08)); check('まちがって聞く間隔は、e の h 乗より長い', [1, 2, 3, 4.5].every((h) => [0.3, 0.5, 0.9].every((d) => arl14(h, d, false) > Math.exp(h)))); let T = [1, 2, 3, 4, 5].map((h) => [arl14(h, 0.5, false), arl14(h, 0.5, true)]); check('h を上げると、まちがいはへり、気づくのはおそくなる', T.every((v, i) => !i || (v[0] > T[i - 1][0] && v[1] > T[i - 1][1])));
  let A = arl14(3.5, 0.5, false), one = 1 / (1 - normCdf((oneCut14(0.5, A) - 0.5) / WOB14)); check('同じ間隔なら、ためるほうが、1 枚ごとより早く気づく（δ = 0.5 m）', arl14(3.5, 0.5, true) < one * 0.7); check('寄せる幅が 0 なら、証拠はいつも 0', near(proof14(1.3, 0, 0), 0)); rngPop(); reportSelfTest();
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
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
