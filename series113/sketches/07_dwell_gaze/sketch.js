// ============================================
// 07 目で選ぶ ─ 見つめると輪がうまり、いっぱいになると選ばれる。でも、目は「見る」ためにも使う。見ているだけの物まで選んでしまうのが「ミダスの手」。
// 見つめる時間の境目 T を長くすると、見ているだけの誤りはへるが、選びたいのに待ちきれない取りのがしがふえ、1 回ごとの時間も長くなる。
// Z：見つめたあとに小さな「決める」も見る方式。視線も、見つめる長さの散らばりも合成で、数字はこの教材で決めた模型（本物の目は測っていない）。
// ← → 境目の時間　Z 決め方　棚の上でマウス 視線のかわり　N 別の視線　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const LOOK07 = [0.32, 0.45], HOLD07 = [1.25, 0.32];   // ★ 見ているだけ・選びたいとき の長さ：[まん中の値（秒）, 対数の散らばり]
const SHARE07 = 0.25, STRAY07 = 0.08, SURE07 = 0.97, STEP07 = 0.55;    // ★ 選びたい割合、うっかり「決める」を見る割合、ちゃんと見る割合、決めるのにかかる秒
let hold07 = 0.6, two07 = false, seed07 = 1, plan07 = [], clock07 = 0, gz07 = null, log07 = [], dw07 = null, demo07 = 0, tm07 = 0, tally07 = [0, 0, 0, 0], box07 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { hold07 = 0.6; two07 = false; seed07 = 1; clock07 = 0; demo07 = 0; remake07(); }
function remake07() { plan07 = looks07(seed07, 2000); tm07 = 0; gz07 = null; dw07 = dwell07(); log07 = []; tally07 = [0, 0, 0, 0]; }
function looks07(seed, n) { rngPush(700 + seed); let out = [], at = 0; for (let i = 0; i < n; i++) { let want = rnd() < SHARE07, m = want ? HOLD07 : LOOK07, dur = m[0] * Math.exp(m[1] * randn()), go = rndInt(7); at = (at + 1 + go) % 8; out.push({ want, dur, at, yes: rnd() < (want ? SURE07 : STRAY07), dx: randn(), dy: randn() }); } rngPop(); return out; }   // 合成の視線：見た物・長さ・選びたいか
function cdf07(x) { let t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804 * Math.exp((-x * x) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; }   // 正規分布の下側の割合
function rates07(pl, T, two) { let f = 0, nf = 0, m = 0, nm = 0; for (let p of pl) { let on = p.dur >= T && (!two || p.yes); if (p.want) { nm++; if (!on) m++; } else { nf++; if (on) f++; } } return { wrong: f / nf, miss: m / nm, wait: T + (two ? STEP07 : 0) }; }
function theory07(T, two) { let q = (m) => 1 - cdf07(Math.log(T / m[0]) / m[1]); return { wrong: q(LOOK07) * (two ? STRAY07 : 1), miss: 1 - q(HOLD07) * (two ? SURE07 : 1), wait: T + (two ? STEP07 : 0) }; }
function loss07(r) { return ((1 - SHARE07) * r.wrong * 2 + SHARE07 * (r.miss * 1.5 + r.wait * 0.6)); }   // ★ 損の合計（模型）：誤って選ぶ 2、取りのがし 1.5、待つ 1 秒につき 0.6
// ---- 見つめた時間をはかる：同じ物を見つづけた長さが T をこえたら 1 回だけ選ぶ。物を離れたら 0 から
function dwell07() { return { on: -1, t0: 0, fired: false }; }
function gaze07(d, it, t, T) {           // it = いま見ている物（−1 = なし）、t = 時刻 → 選ばれた時刻、なければ −1
  if (it !== d.on) { let past = d.on >= 0 && !d.fired && t - d.t0 >= T ? d.t0 + T : -1; d.on = it; d.t0 = t; d.fired = false; return past; } if (it >= 0 && !d.fired && t - d.t0 >= T) { d.fired = true; return d.t0 + T; } return -1;
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock07 += dt; tm07 += dt; if (autoOn) { let v = [[0.6, 0], [0.25, 0], [1.4, 0], [0.45, 1]][Math.floor(clock07 / 10) % 4]; if (v[0] !== hold07 || two07 !== !!v[1]) { hold07 = v[0]; two07 = !!v[1]; tally07 = [0, 0, 0, 0]; } }
  let x = 40, y = 90, w = width * 0.6, h = height - 138, P = (i) => [x + w * (0.155 + 0.23 * (i % 4)), y + h * (0.27 + 0.41 * Math.floor(i / 4))]; box07 = [x, y, w, h]; let sz = Math.min(w * 0.1, h * 0.15), at = -1, mark = null;
  if (autoOn || !gz07) {                 // ---- 合成の視線：見る → 0.12 秒で次へ
    if (!gz07 || gz07.own) { gz07 = { i: demo07, t: 0, x: x + w / 2, y: y + h / 2, st: 0 }; } let p = plan07[gz07.i % plan07.length], q = P(p.at); gz07.t += dt; if (gz07.t < 0.12) { let u = smooth01(gz07.t / 0.12); gz07.px = gz07.x + (q[0] - gz07.x) * u; gz07.py = gz07.y + (q[1] - gz07.y) * u; } else { at = p.at; mark = p; let s = gz07.t - 0.12, cf = two07 && gz07.sel && p.yes; gz07.px = q[0] + 5 * Math.sin(s * 9 + p.dx) + 6 * p.dx + (cf ? sz * 0.95 : 0); gz07.py = q[1] + 5 * Math.cos(s * 7 + p.dy) + 6 * p.dy - (cf ? sz * 0.75 : 0);
      if (s > hold07 && !gz07.sel && p.dur >= hold07) { gz07.sel = true; if (!two07) done07(p.at, p.want); } if (cf && s > hold07 + STEP07 && !gz07.ok) { gz07.ok = true; done07(p.at, p.want); } let end = cf ? Math.max(p.dur, hold07 + STEP07 + 0.1) : p.dur; if (s > end) { if (p.want) { tally07[2]++; if (!(gz07.sel && (!two07 || gz07.ok))) { tally07[3]++; log07.push({ i: p.at, k: 2, at: clock07 }); } } else tally07[0]++; demo07 = (gz07.i + 1) % plan07.length; gz07 = { i: demo07, t: 0, x: gz07.px, y: gz07.py, px: gz07.px, py: gz07.py }; } }
  } else { gz07.px = mouseX; gz07.py = mouseY; for (let i = 0; i < 8; i++) { let q = P(i); if (Math.hypot(mouseX - q[0], mouseY - q[1]) < sz * 1.05) at = i; } if (two07 && gz07.sel >= 0) { let q = P(gz07.sel), c = [q[0] + sz * 0.95, q[1] - sz * 0.75]; if (Math.hypot(mouseX - c[0], mouseY - c[1]) < 24) { done07(gz07.sel, null); gz07.sel = -1; } else if (at >= 0 && at !== gz07.sel) gz07.sel = -1; } let f = gaze07(dw07, at, tm07, hold07); if (f >= 0 && at >= 0) { if (two07) gz07.sel = at; else done07(at, null); } }
  log07 = log07.filter((q) => clock07 - q.at < 1.6); milkBg(); hudTitle('目で選ぶ', '← → 境目の時間　Z 決め方　棚の上でマウス 視線のかわり　N 別の視線　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    for (let r = 0; r < 2; r++) { noStroke(); fill(206, 228, 224, 60); rect(x + 26, y + h * (0.27 + 0.41 * r) + sz * 1.05, w - 52, 9, 4); }
    for (let i = 0; i < 8; i++) { let q = P(i), L = log07.filter((e) => e.i === i).pop(), a = L ? 1 - (clock07 - L.at) / 1.6 : 0; if (L) softDot(q[0], q[1], sz * 2, L.k === 1 ? [240, 110, 60] : L.k === 2 ? [150, 170, 200] : LEMON, a); vase07(q[0], q[1], sz, i); if (L) say(['選んだ', '見ていただけなのに', '待ちきれなかった'][L.k], q[0], q[1] - sz * 1.45, L.k === 1 ? [255, 176, 130] : L.k === 2 ? PALE : LEMON, 15, CENTER); }
    if (mark && mark.want) { let q = P(mark.at); say('★ 選びたい', q[0], q[1] + sz * 1.05 + 32, LEMON, 14, CENTER); } else if (mark) { let q = P(mark.at); say('見ているだけ', q[0], q[1] + sz * 1.05 + 32, PALE, 13, CENTER); }
    let pr = autoOn ? (gz07.t > 0.12 ? (gz07.t - 0.12) / hold07 : 0) : dw07.on >= 0 ? (tm07 - dw07.t0) / hold07 : 0, sel = autoOn ? (gz07.sel ? mark && mark.at : -1) : gz07.sel; if (two07 && typeof sel === 'number' && sel >= 0) { let q = P(sel); glassKey(q[0] + sz * 0.95 - 27, q[1] - sz * 0.75 - 16, 54, 32, 0.6, 14); say('決める', q[0] + sz * 0.95, q[1] - sz * 0.75 + 5, INK, 14, CENTER); }
    let gx2 = gz07.px, gy2 = gz07.py; noFill(); stroke(222, 240, 236, 120); strokeWeight(6); ellipse(gx2, gy2, 50, 50); if (pr > 0.01) { stroke(...LEMON); strokeWeight(6); arc(gx2, gy2, 50, 50, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(0.9999, pr)); } noStroke(); fill(255, 255, 255, 220); ellipse(gx2, gy2, 9, 9);
    say((autoOn ? '合成の視線' : 'マウス（視線のかわり）') + '　輪がうまる = ' + fmtN(hold07, 2) + ' 秒　' + (two07 ? '見つめてから「決める」も見る' : '見つめるだけで決まる'), x + 24, y + h - 18, PALE, 14);
  });
  let rx = x + w + 46, rw = width - rx - 40, R = rates07(plan07, hold07, two07); say('境目 T = ' + fmtN(hold07, 2) + ' 秒' + (two07 ? '　+ 決める' : ''), rx, 114, COPPER, 19); [['見ていただけなのに選ぶ', R.wrong, COPPER], ['選びたいのに取りのがす', R.miss, SKYB]].forEach((q, i) => { let yy = 148 + i * 42; say(q[0], rx, yy, INK, 14); say(fmtN(q[1] * 100, 1) + ' %', rx + rw, yy, INK, 15, RIGHT); hbar(rx, yy + 8, rw, 10, q[1], q[2]); }); say('選ぶのにかかる時間 ' + fmtN(R.wait, 2) + ' 秒（合成の視線 2000 回）', rx, 238, DIMC, 13.5);
  let g = { x: rx + 34, y: 276, w: rw - 40, h: Math.max(80, height * 0.19), x0: 0.1, x1: 2.2, y0: 0, y1: 1 }, xs = [], a = [], b = [], c = [], c2 = []; for (let i = 0; i <= 60; i++) { let T = 0.1 + i * 0.035, r = theory07(T, two07); xs.push(T); a.push(r.wrong); b.push(r.miss); c.push(loss07(theory07(T, false))); c2.push(loss07(theory07(T, true))); } plotAxes(g, '境目 T［秒］', '割合（銅 = 誤って選ぶ、青 = 取りのがす）', [0.5, 1, 1.5, 2], [0, 0.5, 1]); drawCurve(g, a, COPPER, 3, xs); drawCurve(g, b, SKYB, 3, xs); stroke(...TEAL); strokeWeight(2); line(gX(g, hold07), g.y, gX(g, hold07), g.y + g.h);
  let q = { x: g.x, y: g.y + g.h + 66, w: g.w, h: g.h, x0: 0.1, x1: 2.2, y0: 0, y1: 1.6 }; plotAxes(q, '境目 T［秒］', '損の合計（重みは、この教材で決めた模型）', [0.5, 1, 1.5, 2], [0, 0.8, 1.6]); drawCurve(q, c, PLUM, 3, xs); drawCurve(q, c2, OKC, 3, xs); [[c, PLUM], [c2, OKC]].forEach(([v, col]) => { let i = argMin(v); noStroke(); fill(...col); ellipse(gX(q, xs[i]), gY(q, v[i]), 12, 12); }); stroke(...TEAL); strokeWeight(2); line(gX(q, hold07), q.y, gX(q, hold07), q.y + q.h); if (q.y + q.h + 90 < height - 20) legend(rx, q.y + q.h + 54, [[PLUM, '見つめるだけ（丸 = 損が最小の T）'], [OKC, '見つめて、「決める」も見る']]); autoBadge(); drawSelfTest();
}
function done07(i, want) { log07.push({ i, k: want === false ? 1 : 0, at: clock07 }); if (want === false) tally07[1]++; }
function vase07(x, y, s, i) {            // ガラスのびんと、中の光る部品
  let cols = [[240, 170, 110], [150, 214, 200], [236, 220, 120], [190, 160, 214], [130, 190, 230], [240, 150, 130], [170, 220, 150], [214, 200, 180]], c = cols[i]; noStroke(); fill(230, 246, 242, 80); rect(x - s * 0.62, y - s * 0.7, s * 1.24, s * 1.7, s * 0.3); rect(x - s * 0.3, y - s * 1.0, s * 0.6, s * 0.36, 5); fill(255, 255, 255, 70); rect(x - s * 0.5, y - s * 0.55, s * 0.14, s * 1.35, 5);
  stroke(...c); strokeWeight(4); noFill(); if (i % 4 === 0) { let p = []; for (let k = 0; k <= 40; k++) p.push([x + s * 0.3 * Math.sin(k * 0.8), y - s * 0.4 + (k / 40) * s * 1.1]); polyline(p); } else if (i % 4 === 1) { for (let k = 0; k < 3; k++) ellipse(x, y + s * 0.15, s * (0.25 + 0.28 * k), s * (0.25 + 0.28 * k)); } else if (i % 4 === 2) { for (let k = 0; k < 5; k++) { let a = (k / 5) * Math.PI * 2 - Math.PI / 2; line(x, y + s * 0.15, x + s * 0.4 * Math.cos(a), y + s * 0.15 + s * 0.4 * Math.sin(a)); } } else { rect(x - s * 0.3, y - s * 0.12, s * 0.6, s * 0.55, 4); for (let k = -1; k < 2; k++) { line(x + k * s * 0.18, y - s * 0.12, x + k * s * 0.18, y - s * 0.32); line(x + k * s * 0.18, y + s * 0.43, x + k * s * 0.18, y + s * 0.63); } }
}
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, ...box07) && autoOn) { autoOn = false; gz07 = { own: true, sel: -1, px: mouseX, py: mouseY }; dw07 = dwell07(); } }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('dwell-gaze', restart07)) { if (autoOn) gz07 = null; else gz07 = { own: true, sel: -1, px: mouseX, py: mouseY }; return false; }
  if (key === LEFT_ARROW) hold07 = Math.max(0.1, Math.round((hold07 - 0.05) * 100) / 100); else if (key === RIGHT_ARROW) hold07 = Math.min(2.2, Math.round((hold07 + 0.05) * 100) / 100); else if (key === 'z' || key === 'Z') two07 = !two07; else if (key === 'n' || key === 'N') { seed07++; remake07(); } else return false;
  if (autoOn) { autoOn = false; gz07 = { own: true, sel: -1, px: mouseX, py: mouseY }; } dw07 = dwell07(); return false;
}

// やってみよう
// 1. T を 0.25 秒にして、マウスで棚を「見て」まわろう。何もさわらずに見るのは、むずかしい？
// 2. T を長くすると、どちらの誤りがへり、どちらがふえる？ 損が最小の T はどのあたり？
// 3. Z の「決める」があると、T を短くできるのはなぜ？
// 4. ★ LOOK07 のまん中を 0.6 秒にすると（じっくり見る人）、よい T はどう変わる？ 一人ひとりに合わせるには、何を測ればよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let pl = looks07(5, 6000), Ts = [0.15, 0.3, 0.5, 0.8, 1.2, 1.8], r = Ts.map((T) => rates07(pl, T, false)); check('T が長いほど、誤って選ぶ割合はへり、取りのがしと時間はふえる', r.every((q, i) => !i || (q.wrong <= r[i - 1].wrong && q.miss >= r[i - 1].miss && q.wait > r[i - 1].wait)) && r[0].wrong > 0.9 && r[5].miss > 0.8);
  check('合成の視線の割合は、対数正規分布の計算と合う（どの T でも ±3 %）', Ts.every((T, i) => near(r[i].wrong, theory07(T, false).wrong, 0.03) && near(r[i].miss, theory07(T, false).miss, 0.04))); let ls = []; for (let i = 0; i < 80; i++) ls.push(loss07(theory07(0.1 + i * 0.03, false))); let m = argMin(ls); check('損の合計がいちばん小さい T は、端ではなく中ほどにある', m > 5 && m < 60 && ls[0] > ls[m] + 0.2 && ls[79] > ls[m] + 0.05);
  let two = rates07(pl, 0.45, true), one = rates07(pl, 0.45, false); check('「決める」も見る方式は、誤って選ぶ割合を大きくへらすが、時間は長くなる', two.wrong < 0.25 * one.wrong && two.wait > one.wait && two.miss >= one.miss);
  let run = (dt) => { let d = dwell07(), hits = []; for (let k = 0; k * dt <= 4; k++) { let t = k * dt, it = t < 0.3 ? 2 : t < 1.5 ? 5 : t < 1.7 ? -1 : 5, f = gaze07(d, it, t, 0.5); if (f >= 0) hits.push(f); } return hits; }, A = run(1 / 60), B = run(1 / 200); check('見つづけた 1 回に、選ばれるのは 1 回だけ。離れて見直せば、また 0 から', A.length === 2 && near(A[0], 0.8, 0.02) && near(A[1], 2.2, 0.02)); check('画面の速さがちがっても、選ばれる回数は同じで、時刻は 1 コマ以内で合う', A.length === B.length && A.every((v, i) => near(v, B[i], 1 / 60 + 1e-9))); check('正規分布の計算：0 で半分、1.96 で 97.5 %', near(cdf07(0), 0.5, 1e-6) && near(cdf07(1.96), 0.975, 1e-4)); reportSelfTest();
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
