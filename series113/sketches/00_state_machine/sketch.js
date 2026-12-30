// ============================================
// 00 押す・動かす・離す ─ 指から来る信号は「押した・動いた・離した」だけ。同じ 3 つから、クリック・ドラッグ・長押し・二度押しを見分ける。
// 見分けるのは「入力の状態機械」。6 つの状態と、3 つの境目（動きの幅・押している時間・次に押すまでの間）だけで決まる。
// 境目を変えると、取り違えが増える。クリックは「二度押しではない」とわかるまで、少し待たされる。指の動きは合成、境目と散らばりはこの教材で決めた模型。
// 1〜3 境目をえらぶ　← → 値　パッドを押す 自分で試す　N 別の 160 回　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const LIM00 = [10, 500, 300];            // ★ 境目：[動いたと見る幅（画素）, 長押しと見る時間（ミリ秒）, 二度押しを待つ間（ミリ秒）]
const NAME00 = ['動きの幅', '長押しの時間', '二度押しの間'], UNIT00 = [' 画素', ' ミリ秒', ' ミリ秒'], TOP00 = [40, 1200, 800], STEP00 = [2, 50, 25];
const KIND00 = ['クリック', 'ドラッグ', '長押し', '二度押し'];
const SHOW00 = [[10, 500, 300, 1], [10, 500, 100, 2], [2, 500, 300, 0], [10, 150, 300, 1]];   // 自動デモで見せる境目と、えらぶ番号
let lim00, sel00 = 1, seed00 = 1, plan00 = [], res00 = null, live00, tm00 = 0, at00 = 0, evs00 = [], fin00 = null, sig00 = [], clock00 = 0, pad00 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart00(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart00() { lim00 = LIM00.slice(); sel00 = 1; seed00 = 1; clock00 = 0; remake00(); }
function remake00() { plan00 = makePlan00(seed00, 160); res00 = judgeAll00(plan00, lim00); reset00(); }
function reset00() { live00 = machine00(); tm00 = 0; at00 = 0; evs00 = []; fin00 = null; sig00 = []; }

// ---- 状態機械：待つ → 押した →（動かす・長押し中・2 回目を待つ → 2 回目）→ 待つ
function machine00() { return { st: '待つ', t0: 0, t1: 0, x0: 0, y0: 0, out: [] }; }
function emit00(m, k, t) { m.out.push([k, t]); }
function timers00(m, t, L) {             // 時間切れを先に片づける（出来事の時刻だけで決まり、画面の速さによらない）
  if (m.st === '2 回目を待つ' && t - m.t1 >= L[2]) { emit00(m, 0, m.t1 + L[2]); m.st = '待つ'; }
  if ((m.st === '押した' || m.st === '2 回目') && t - m.t0 >= L[1]) { if (m.st === '2 回目') emit00(m, 0, m.t0); emit00(m, 2, m.t0 + L[1]); m.st = '長押し中'; }
}
function feed00(m, e, L) {               // e = [種類 'd'（押す）'m'（動く）'u'（離す）, 時刻, x, y]
  let [k, t, x, y] = e, far = Math.hypot(x - m.x0, y - m.y0); timers00(m, t, L);
  if (k === 'd') { let second = m.st === '2 回目を待つ' && far <= 40; if (m.st === '2 回目を待つ' && !second) emit00(m, 0, t); m.st = second ? '2 回目' : '押した'; m.t0 = t; m.x0 = x; m.y0 = y; }
  else if (k === 'm') { if ((m.st === '押した' || m.st === '2 回目') && far > L[0]) { if (m.st === '2 回目') emit00(m, 0, m.t0); emit00(m, 1, t); m.st = '動かす'; } }
  else if (m.st === '押した') { m.st = '2 回目を待つ'; m.t1 = t; } else if (m.st === '2 回目') { emit00(m, 3, t); m.st = '待つ'; } else if (m.st !== '2 回目を待つ') m.st = '待つ';
}
function press00(t, dur, dx, dy, x, y) { let e = [['d', t, x, y]], n = Math.max(2, Math.round(dur / 40)); for (let i = 1; i <= n; i++) { let u = smooth01(i / (n + 1)); e.push(['m', t + (dur * i) / (n + 1), x + dx * u, y + dy * u]); } e.push(['u', t + dur, x + dx, y + dy]); return e; }
function makePlan00(seed, n) {           // 合成の指：したいこと want と、その信号。長さ・ずれは、ばらつく（模型）
  rngPush(1000 + seed); let out = []; for (let i = 0; i < n; i++) {
    let want = i % 4, x = rndRange(0.3, 0.7) * 200, y = rndRange(0.3, 0.7) * 200, a = rndRange(0, 6.283), shake = Math.abs(3.2 * randn()), e, tap = () => clampv(115 + 38 * randn(), 40, 420);
    if (want === 1) { let r = clampv(75 + 28 * randn(), 14, 150); e = press00(0, clampv(480 + 150 * randn(), 160, 1100), r * Math.cos(a), r * Math.sin(a), 100, 100); } else e = press00(0, want === 2 ? clampv(850 + 170 * randn(), 300, 1500) : tap(), shake * Math.cos(a), shake * Math.sin(a), x, y);
    if (want === 3) { let t = e[e.length - 1][1] + clampv(180 + 62 * randn(), 50, 700); e = e.concat(press00(t, tap(), 2 * randn(), 2 * randn(), x + 3 * randn(), y + 3 * randn())); } out.push({ want, e });
  } rngPop(); return out;
}
function judge00(e, L) { let m = machine00(); for (let q of e) feed00(m, q, L); timers00(m, 1e9, L); return m.out.map((o) => o[0]); }
function judgeAll00(plan, L) { let tab = KIND00.map(() => [0, 0, 0, 0, 0]), bad = 0; for (let p of plan) { let r = judge00(p.e, L), k = r.length === 1 ? r[0] : 4; tab[p.want][k]++; if (k !== p.want) bad++; } return { tab, bad: bad / plan.length }; }
function sweep00(plan, L, k) { let r = []; for (let i = 1; i <= 24; i++) { let q = L.slice(); q[k] = (TOP00[k] * i) / 24; r.push(judgeAll00(plan, q).bad); } return r; }
let swKey00 = '', sw00 = [];

function draw() {
  let dt = Math.min(deltaTime, 100); clock00 += dt; tm00 += dt;
  if (autoOn) { let v = SHOW00[Math.floor(clock00 / 9000) % 4]; if (v[0] !== lim00[0] || v[1] !== lim00[1] || v[2] !== lim00[2]) { lim00 = v.slice(0, 3); res00 = judgeAll00(plan00, lim00); } sel00 = v[3];
    if (!evs00.length && tm00 > at00) { let p = plan00[(Math.floor(clock00 / 1600) * 5 + 3) % plan00.length]; evs00 = p.e.map((q) => [q[0], q[1] + tm00 + 150, q[2], q[3]]); at00 = evs00[evs00.length - 1][1] + 750; fin00 = { want: p.want, x: evs00[0][2], y: evs00[0][3], down: false }; }
    while (evs00.length && evs00[0][1] <= tm00) { let e = evs00.shift(); act00(e); } }
  timers00(live00, tm00, lim00); while (live00.out.length && !live00.out[0][2]) { let o = live00.out.shift(); sig00.push(['L', o[1], o[0]]); } while (sig00.length && tm00 - sig00[0][1] > 6000) sig00.shift();
  milkBg(); hudTitle('押す・動かす・離す', '1〜3 境目をえらぶ　← → 値　パッドを押す 自分で試す　N 別の 160 回　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 90, w = width * 0.6, h = height - 138, X = (u) => x + w * u, Y = (v) => y + h * v;
  boardBox(x, y, w, h, () => {           // ---- 状態の図
    let P = { 待つ: [0.12, 0.13], 押した: [0.4, 0.13], 動かす: [0.8, 0.07], 長押し中: [0.8, 0.2], '2 回目を待つ': [0.4, 0.37], '2 回目': [0.8, 0.37] }, on = (a, b) => live00.st === b;
    let link = (a, b, s, lx, ly) => { let p = P[a], q = P[b], c = on(a, b) ? LEMON : [206, 132, 82], x1 = X(p[0]), y1 = Y(p[1]), x2 = X(q[0]), y2 = Y(q[1]), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, ra = Math.min(70 / Math.max(0.01, Math.abs(ux)), 27 / Math.max(0.01, Math.abs(uy))); x1 += ux * ra; y1 += uy * ra; x2 -= ux * (ra + 5); y2 -= uy * (ra + 5); stroke(...c); strokeWeight(3); line(x1, y1, x2, y2); noStroke(); fill(...c); triangle(x2 + ux * 5, y2 + uy * 5, x2 - ux * 9 - uy * 6, y2 - uy * 9 + ux * 6, x2 - ux * 9 + uy * 6, y2 - uy * 9 - ux * 6); say(s, (x1 + x2) / 2 + lx, (y1 + y2) / 2 + ly, PALE, 13, CENTER); };
    link('待つ', '押した', '押す', 0, -10); link('押した', '動かす', lim00[0] + ' 画素より動く', -6, -14); link('押した', '長押し中', lim00[1] + ' ミリ秒 たつ', -4, 26); link('押した', '2 回目を待つ', '離す', 24, 6); link('2 回目を待つ', '待つ', lim00[2] + ' ミリ秒 たつ', -56, 22); link('2 回目を待つ', '2 回目', '押す', 0, -10);
    for (let k in P) { let q = P[k], c = live00.st === k; if (c) softDot(X(q[0]), Y(q[1]), 105, LEMON, 0.55); glassKey(X(q[0]) - 68, Y(q[1]) - 24, 136, 48, c ? 1 : 0, 22); say(k, X(q[0]), Y(q[1]) + 6, INK, 17, CENTER); }
    say('→ ドラッグ', X(0.8), Y(0.07) + 44, LEMON, 14, CENTER); say('→ 長押し', X(0.8), Y(0.2) + 44, LEMON, 14, CENTER); say('離すと → 二度押し', X(0.8), Y(0.37) + 44, LEMON, 14, CENTER); say('→ クリック', X(0.12), Y(0.37), LEMON, 14, CENTER);
    // ---- パッドと指
    let s = Math.min(h * 0.42, w * 0.32), px = x + 26, py = y + h - s - 40; pad00 = [px, py, s, s]; noStroke(); fill(222, 240, 236, 34); stroke(222, 240, 236, 130); strokeWeight(1.5); rect(px, py, s, s, 16); say('タッチパッド（ここを押す）', px, py - 10, PALE, 14);
    if (fin00) { let fx = px + (fin00.x / 200) * s, fy = py + (fin00.y / 200) * s; if (fin00.down) { noFill(); stroke(...COPPER); strokeWeight(2); ellipse(px + (live00.x0 / 200) * s, py + (live00.y0 / 200) * s, (2 * lim00[0] * s) / 200, (2 * lim00[0] * s) / 200); } fingerAt(fx, fy, fin00.down, 1); if (autoOn) say('したいこと：' + KIND00[fin00.want], px, py + s + 24, PALE, 14); }
    // ---- 信号の帯
    let bx = px + s + 40, bw = x + w - 26 - bx, by = py + 26, T = (t) => bx + bw * (1 - (tm00 - t) / 4000), lo = by + 90, hi = by + 46; say('押している・離している（4 秒ぶん）', bx, py - 10, PALE, 14); stroke(222, 240, 236, 70); strokeWeight(1); line(bx, lo, bx + bw, lo); let pts = [[bx, lo]], cur = lo; for (let q of sig00) { if (q[0] === 'L') continue; let tx = clampv(T(q[1]), bx, bx + bw), v = q[0] === 'd' ? hi : lo; pts.push([tx, cur], [tx, v]); cur = v; } pts.push([bx + bw, cur]); stroke(...LEMON); strokeWeight(3); polyline(pts);
    let row = 0; for (let q of sig00) if (q[0] === 'L') { let tx = T(q[1]); if (tx < bx + 40) continue; stroke(...COPPER); strokeWeight(2); line(tx, hi - 14, tx, lo + 24); say(KIND00[q[2]], Math.min(tx, bx + bw - 30), lo + 44 + 20 * (row++ % 3), PALE, 15, CENTER); } say('銅の線 = 答えが決まった時。クリックは、すぐには決まらない', bx, py + s + 24, PALE, 13);
  });
  // ---- 右：境目と、取り違えの表
  let rx = x + w + 46, rw = width - rx - 40; for (let k = 0; k < 3; k++) { let yy = 112 + k * 50; say(k + 1 + '  ' + NAME00[k], rx, yy, sel00 === k ? COPPER : INK, 15); say(lim00[k] + UNIT00[k], rx + rw, yy, sel00 === k ? COPPER : INK, 15, RIGHT); hbar(rx, yy + 9, rw, 9, lim00[k] / TOP00[k], sel00 === k ? COPPER : TEAL); }
  let ty = 290, cw = (rw - 74) / 5; say('したいこと（行）と、機械の答え（列）', rx, ty - 16, INK, 14); ['クリック', 'ドラッグ', '長押し', '二度押し', 'ほか'].forEach((s, i) => say(s, rx + 74 + cw * (i + 0.5), ty + 10, DIMC, 12, CENTER));
  res00.tab.forEach((r, i) => { say(KIND00[i], rx, ty + 38 + i * 30, INK, 13); r.forEach((v, j) => { noStroke(); fill(...mixCol(PANEL, i === j ? TEAL : COPPER, v / 40)); rect(rx + 74 + cw * j + 2, ty + 20 + i * 30, cw - 4, 26, 5); say(v, rx + 74 + cw * (j + 0.5), ty + 38 + i * 30, v > 20 ? PANEL : INK, 14, CENTER); }); });
  say('取り違え ' + fmtN(res00.bad * 100, 0) + ' %（合成の 160 回）', rx, ty + 172, BADC, 17); let key2 = [sel00, seed00].concat(lim00).join(); if (key2 !== swKey00) { swKey00 = key2; sw00 = sweep00(plan00, lim00, sel00); }
  let g = { x: rx + 34, y: ty + 212, w: rw - 40, h: Math.max(60, height - ty - 212 - 92), x0: 0, x1: TOP00[sel00], y0: 0, y1: 1 }; plotAxes(g, NAME00[sel00] + '［' + UNIT00[sel00].trim() + '］', '取り違える割合', [0, TOP00[sel00] / 2, TOP00[sel00]], [0, 0.5, 1]); drawCurve(g, sw00, TEAL, 3, sw00.map((_, i) => (TOP00[sel00] * (i + 1)) / 24)); stroke(...COPPER); strokeWeight(2); line(gX(g, lim00[sel00]), g.y, gX(g, lim00[sel00]), g.y + g.h); autoBadge(); drawSelfTest();
}
function act00(e) { feed00(live00, e, lim00); if (e[0] !== 'm') sig00.push([e[0], e[1]]); if (fin00) { fin00.x = e[2]; fin00.y = e[3]; fin00.down = e[0] === 'd' || (fin00.down && e[0] === 'm'); } }
function padPt00() { return [((mouseX - pad00[0]) / pad00[2]) * 200, ((mouseY - pad00[1]) / pad00[3]) * 200]; }
function mousePressed() { if (!inBox(mouseX, mouseY, ...pad00)) return false; if (autoOn) { autoOn = false; reset00(); } let p = padPt00(); fin00 = { want: 0, x: p[0], y: p[1], down: true }; act00(['d', tm00, p[0], p[1]]); return false; }
function mouseDragged() { if (!autoOn && fin00 && fin00.down) { let p = padPt00(); act00(['m', tm00, clampv(p[0], 0, 200), clampv(p[1], 0, 200)]); } return false; }
function mouseReleased() { if (!autoOn && fin00 && fin00.down) act00(['u', tm00, fin00.x, fin00.y]); return false; }
function keyPressed() {
  if (commonKey('state-machine', restart00)) return false;
  if (key >= '1' && key <= '3') sel00 = +key - 1; else if (key === LEFT_ARROW || key === RIGHT_ARROW) lim00[sel00] = clampv(lim00[sel00] + (key === LEFT_ARROW ? -1 : 1) * STEP00[sel00], STEP00[sel00], TOP00[sel00]); else if (key === 'n' || key === 'N') { seed00++; plan00 = makePlan00(seed00, 160); } else return false;
  res00 = judgeAll00(plan00, lim00); autoOn = false; return false;
}

// やってみよう
// 1. パッドを、1 回・2 回・長く押す・動かす。銅の線（答えが決まった時）は、指を離してからどれだけ遅れる？
// 2. 3 の間を 100 ミリ秒にすると、二度押しはどこへ行く？ 長くすると、クリックの返事はどうなる？
// 3. ★ LIM00 を変えて、取り違えがいちばん少ない組み合わせをさがそう。それは、だれにとっても同じ？
// 4. 「動かしてから長く止まる」は、いまの機械では何になる？ 新しい状態を足すなら、どこ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let L = LIM00, one = (...a) => press00(...a), lab = (e, q) => judge00(e, q || L).join();
  check('作った信号を正しく見分ける：短く押す・動かす・長く押す・2 回押す', lab(one(0, 100, 1, 1, 50, 50)) === '0' && lab(one(0, 400, 60, 0, 50, 50)) === '1' && lab(one(0, 900, 1, 0, 50, 50)) === '2' && lab(one(0, 100, 0, 0, 50, 50).concat(one(250, 100, 0, 0, 52, 50))) === '3');
  check('間が空きすぎ・場所が遠いと、二度押しではなくクリック 2 回', lab(one(0, 100, 0, 0, 50, 50).concat(one(450, 100, 0, 0, 50, 50))) === '0,0' && lab(one(0, 100, 0, 0, 50, 50).concat(one(250, 100, 0, 0, 150, 50))) === '0,0');
  rngPush(77); let okN = true, okO = true, okT = true, t = 0, all = [], presses = 0; for (let i = 0; i < 400; i++) { t += rndRange(20, 700); let r = rnd() < 0.3 ? rndRange(0, 90) : rndRange(0, 9), d = rndRange(30, 900), e = one(t, d, r, 0, rndRange(0, 60), 0); t += d; presses++; all = all.concat(e); } rngPop();
  let m = machine00(); for (let e of all) feed00(m, e, L); timers00(m, 1e9, L); let n = [0, 0, 0, 0]; m.out.forEach((o) => n[o[0]]++); okN = n[0] + n[1] + n[2] + 2 * n[3] === presses; check('でたらめな 400 回でも、どの「押す」もちょうど 1 つの答えに入る（二度押しは 2 回ぶん）', okN && n.every((v) => v > 5));
  for (let i = 1; i < m.out.length; i++) if (m.out[i][1] < m.out[i - 1][1]) okO = false; check('答えは時刻の順に出る（時間切れを、次の出来事より先に片づける）', okO);
  let m2 = machine00(), j = 0; for (let s = 0; s < t + 2000; s += 7) { while (j < all.length && all[j][1] <= s) feed00(m2, all[j++], L); timers00(m2, s, L); } okT = m2.out.length === m.out.length && m2.out.every((o, i) => o[0] === m.out[i][0] && near(o[1], m.out[i][1], 1e-6)); check('こまめに時計を見ても、出来事のときだけ見ても、答えと時刻は同じ', okT);
  check('境目ちょうど（500 ミリ秒）は長押し、少し短ければクリック', lab(one(0, 500, 0, 0, 0, 0)) === '2' && lab(one(0, 499, 0, 0, 0, 0)) === '0');
  let p = makePlan00(5, 160), a = judgeAll00(p, L); check('はじめの境目では、合成の 160 回の取り違えが 1 割より少ない。間を 100 ミリ秒にすると、二度押しの半分以上を取りのがす', a.bad < 0.1 && judgeAll00(p, [10, 500, 100]).tab[3][3] < 20 && a.tab[3][3] > 30); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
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
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
