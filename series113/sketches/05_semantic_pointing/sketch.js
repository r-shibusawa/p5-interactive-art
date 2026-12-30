// ============================================
// 05 くっつくカーソル ─ 的の上にいるあいだだけ、カーソルをゆっくり動かす。見た目の幅はそのままで、「手にとっての幅」だけが広がる。
// 上が目に見える世界、下が手の世界。手の世界では、的がゴムのようにのびている。広い的は、ねらいやすい。
// でも、途中のじゃまな的も、のびている。通りぬけるたびに手をよけいに動かすので、じゃまが多いほど得はへり、道が的でいっぱいになると 0 になる。
// 「次に押す的」を当てて、それだけを強くする手もある。当てはずれなら、ふつうより遅い。時間は、フィッツの法則に合成の係数を入れた模型。
// ← → くっつく強さ　↑ ↓ じゃまな的の数　Z どの的を強くするか　板の上でマウス 自分で　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const LEN05 = 1000, BTN05 = 26, START05 = 30, GOAL05 = 940;   // 道の長さ、的の幅、出発点、ねらう的の中心（画素）
const WHO05 = ['全部の的', 'ねらう的だけ（当たり）', 'じゃまな的だけ（はずれ）'];
const FIT05 = [0.2, 0.18];               // ★ 指す時間の模型 a + b·log2(D/W + 1)（秒）。この教材で決めた数
let pull05 = 3, many05 = 2, only05 = 0, clock05 = 0, hand05 = 0, run05 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { pull05 = 3; many05 = 2; only05 = 0; clock05 = 0; run05 = null; }
function icons05(n) { let c = []; for (let i = 0; i < n; i++) c.push(START05 + 60 + ((GOAL05 - START05 - 150) * (i + 0.5)) / n); c.push(GOAL05); return c.map((v, i) => ({ c: v, a: v - BTN05 / 2, b: v + BTN05 / 2, goal: i === n })); }   // じゃまな的 n こ + ねらう的
// ---- 目の世界 ⇄ 手の世界：的の上では、画面を 1 動かすのに、手は k 倍いる
function stretch05(ic, k, only) {   // only：0 = 全部、1 = ねらう的だけ、2 = じゃまな的だけ
  return ic.map((q) => ({ a: q.a, b: q.b, k: (only === 1 && !q.goal) || (only === 2 && q.goal) ? 1 : k })); }
function toHand05(st, v) { let m = v; for (let q of st) m += (q.k - 1) * (clampv(v, q.a, q.b) - q.a); return m; }       // 目 → 手
function toEye05(st, m) { let v = 0, h = 0; for (let q of st) { if (m <= h + (q.a - v)) return v + (m - h); h += q.a - v; v = q.a; if (m <= h + q.k * (q.b - q.a)) return v + (m - h) / q.k; h += q.k * (q.b - q.a); v = q.b; } return v + (m - h); }   // 手 → 目
function plan05(n, k, only) { let ic = icons05(n), st = stretch05(ic, k, only), s = toHand05(st, START05), g = toHand05(st, GOAL05), W = toHand05(st, GOAL05 + BTN05 / 2) - toHand05(st, GOAL05 - BTN05 / 2), D = g - s; return { ic, st, s, g, D, W, T: FIT05[0] + FIT05[1] * Math.log2(D / W + 1) }; }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock05 += dt; if (autoOn) { let v = [[3, 0, 0], [3, 3, 0], [3, 12, 0], [3, 24, 0], [3, 12, 1], [3, 12, 2]][Math.floor(clock05 / 5) % 6]; if (pull05 !== v[0] || many05 !== v[1] || only05 !== v[2]) { pull05 = v[0]; many05 = v[1]; only05 = v[2]; run05 = null; } }
  let A = plan05(many05, 1, 0), B = plan05(many05, pull05, only05), x = 40, y = 90, w = width * 0.6, h = height - 138, X = (v) => x + 26 + (v / LEN05) * (w - 52);
  if (!run05) run05 = { t: -0.4 }; run05.t += dt * 0.45; if (run05.t > Math.max(A.T, B.T) + 0.35) run05.t = -0.4; let ease = (u) => { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }, total = toHand05(B.st, LEN05), own = !autoOn && inBox(mouseX, mouseY, x, y, w, h);
  hand05 = own ? clampv((mouseX - x - 26) / (w - 52), 0, 1) * total : B.s + B.D * ease(run05.t / B.T); let eyeB = toEye05(B.st, hand05), eyeA = own ? (hand05 / total) * LEN05 : START05 + (GOAL05 - START05) * ease(run05.t / A.T), HX = (m) => x + 26 + (m / total) * (w - 52);
  milkBg(); hudTitle('くっつくカーソル', '← → くっつく強さ　↑ ↓ じゃまな的の数　Z どの的を強くするか　板の上でマウス 自分で　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let y1 = y + h * 0.23, y2 = y + h * 0.75, bh = 60; say('目に見える世界（的の幅は、どれも同じ）', x + 26, y + 36, PALE, 15);
    let c = drawingContext; B.st.forEach((q) => { let a = X(q.a), b = X(q.b), p = HX(toHand05(B.st, q.a)), r = HX(toHand05(B.st, q.b)), g = q.b > GOAL05; c.beginPath(); c.moveTo(a, y1 + bh / 2); c.bezierCurveTo(a, (y1 + y2) / 2, p, (y1 + y2) / 2, p, y2 - bh / 2); c.lineTo(r, y2 - bh / 2); c.bezierCurveTo(r, (y1 + y2) / 2, b, (y1 + y2) / 2, b, y1 + bh / 2); c.closePath(); c.fillStyle = g ? css(LEMON, 0.3) : 'rgba(206,228,224,0.13)'; c.fill(); });
    noStroke(); fill(222, 240, 236, 45); rect(x + 26, y1 - 3, w - 52, 6, 3); rect(x + 26, y2 - 3, w - 52, 6, 3); B.ic.forEach((q, i) => { let on = eyeB >= q.a && eyeB <= q.b; glassKey(X(q.a), y1 - bh / 2, X(q.b) - X(q.a), bh, on ? 1 : q.goal ? 0.25 : 0, 5); let p = HX(toHand05(B.st, q.a)), r = HX(toHand05(B.st, q.b)); glassKey(p, y2 - bh / 2, r - p, bh, on ? 1 : q.goal ? 0.25 : 0, 5); });
    say('ねらう的', X(GOAL05) - 4, y1 - bh / 2 - 14, LEMON, 14, CENTER); say('手の世界（' + WHO05[only05] + 'が ' + fmtN(pull05, 1) + ' 倍の幅）', x + 26, y2 + bh / 2 + 34, PALE, 15);
    stroke(...SKYB); strokeWeight(2); drawingContext.setLineDash([4, 5]); line(X(START05), y1 - 50, X(START05), y1 + 50); drawingContext.setLineDash([]); say('出発', X(START05), y1 - 58, PALE, 13, CENTER);
    arrowCur(X(eyeA), y1 + 14, 1.4, [150, 200, 240]); arrowCur(X(eyeB), y1 - 24, 1.7, LEMON); stroke(...LEMON, 120); strokeWeight(2); line(X(eyeB), y1 + bh / 2 + 6, HX(hand05), y2 - bh / 2 - 6); fingerAt(HX(hand05), y2, true, 0.9);
    if (!own) { if (run05.t > A.T) say('ふつう：到着', x + w - 30, y1 + 74, [150, 200, 240], 14, RIGHT); if (run05.t > B.T) say('くっつく：到着', x + w - 30, y1 + 96, LEMON, 14, RIGHT); } say(own ? '自分の手（同じ手の動きで、2 つのカーソルをくらべる）' : '0.45 倍の速さ。青 = ふつう、レモン色 = くっつく', x + 26, y + h - 20, PALE, 13);
  });
  let rx = x + w + 46, rw = width - rx - 40; [['くっつく強さ', fmtN(pull05, 1) + ' 倍', pull05 / 6], ['じゃまな的', many05 + ' こ', many05 / 28], ['Z 強くするのは', WHO05[only05], -1]].forEach((q, i) => { let yy = 114 + i * 40; say(q[0], rx, yy, INK, 15); say(q[1], rx + rw, yy, COPPER, 15, RIGHT); if (q[2] >= 0) hbar(rx, yy + 9, rw, 8, q[2], TEAL); });
  say('手にとっての　距離 ÷ 幅', rx, 240, INK, 14.5); [['ふつう', A, SKYB], ['くっつく', B, COPPER]].forEach((q, i) => { let yy = 268 + i * 44; say(q[0] + '　' + fmtN(q[1].D, 0) + ' ÷ ' + fmtN(q[1].W, 0) + ' = ' + fmtN(q[1].D / q[1].W, 1), rx, yy, DIMC, 14); say(fmtN(q[1].T, 2) + ' 秒', rx + rw, yy, INK, 16, RIGHT); hbar(rx, yy + 8, rw, 10, q[1].T / 1.6, q[2]); });
  let g = { x: rx + 34, y: 388, w: rw - 40, h: Math.max(90, height * 0.24), x0: 0, x1: 28, y0: 0.8, y1: 1.4 }, xs = [], c0 = [], c1 = [], c2 = [], c3 = []; for (let n = 0; n <= 28; n++) { xs.push(n); c0.push(plan05(n, 1, 0).T); c1.push(plan05(n, pull05, 0).T); c2.push(plan05(n, pull05, 1).T); c3.push(plan05(n, pull05, 2).T); } plotAxes(g, 'じゃまな的の数', '指す時間［秒］（模型）', [0, 10, 20], [0.8, 1.0, 1.2, 1.4]); drawCurve(g, c0, SKYB, 3, xs); drawCurve(g, c2, OKC, 3, xs); drawCurve(g, c3, PLUM, 3, xs); drawCurve(g, c1, COPPER, 4, xs); noStroke(); fill(...COPPER); ellipse(gX(g, many05), gY(g, B.T), 13, 13);
  legend(rx, g.y + g.h + 54, [[SKYB, 'ふつう'], [COPPER, '全部の的がくっつく'], [OKC, 'ねらう的だけ（当てられたら）'], [PLUM, 'じゃまな的だけ（当てはずれ）']]); if (g.y + g.h + 180 < height - 20) sayBox('いまの差 ' + fmtN(A.T - B.T, 2) + ' 秒（プラスなら得）。ほかの的に引っかかって感じる、いらいらは、この式には入っていない。', rx, g.y + g.h + 148, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function mouseMoved() { if (frameCount > 5 && inBox(mouseX, mouseY, 40, 90, width * 0.6, height - 138)) autoOn = false; }
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('semantic-pointing', restart05)) return false;
  if (key === LEFT_ARROW) pull05 = Math.max(1, pull05 - 0.5); else if (key === RIGHT_ARROW) pull05 = Math.min(6, pull05 + 0.5); else if (key === UP_ARROW) many05 = Math.min(28, many05 + 1); else if (key === DOWN_ARROW) many05 = Math.max(0, many05 - 1); else if (key === 'z' || key === 'Z') only05 = (only05 + 1) % 3; else return false;
  autoOn = false; run05 = null; return false;
}

// やってみよう
// 1. じゃまな的を 0 にして、強さを 1 → 6 に。時間はどう変わる？ 見た目は何が変わった？
// 2. 強さ 3 のまま、じゃまを 28 こまで増やそう。得はいくつまでへる？ 道が的でうまると、なぜ「ふつう」と同じになる？（ヒント：距離 ÷ 幅）
// 3. マウスで通りぬけると、的の上で「ひっかかる」感じがする。わざと通りすぎたいとき、それはじゃま？
// 4. Z で「当たり」と「はずれ」をくらべよう。何割当たれば、当てにいくほうが得？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = plan05(6, 3, 0), Q = plan05(6, 1, 0); check('見た目の幅はそのまま、手にとっての幅は、ちょうど 3 倍', near(P.W, 3 * BTN05, 1e-9) && P.ic.every((q, i) => near(q.b - q.a, BTN05, 1e-9) && q.a === Q.ic[i].a));
  let ok = true, up = true, last = -1; for (let v = 0; v <= LEN05; v += 3.7) { let m = toHand05(P.st, v); if (!near(toEye05(P.st, m), v, 1e-8)) ok = false; if (m <= last) up = false; last = m; } check('目 → 手 → 目 で、もとにもどる。手を進めれば、カーソルも必ず進む', ok && up);
  check('じゃまな的 1 つごとに、手の道のりは（3 − 1）× 的の幅 だけ、のびる', near(plan05(7, 3, 0).D - P.D, 2 * BTN05, 1e-9) && near(P.D, GOAL05 - START05 + 6 * 2 * BTN05 + BTN05, 1e-9)); let s = 0, v = START05, d = 0.01; while (v < GOAL05 - 1e-9) { let on = P.st.find((q) => v + d / 2 > q.a && v + d / 2 < q.b); s += d * (on ? on.k : 1); v += d; } check('手の道のりは、倍率を細かく足し合わせた値と合う', near(s, P.D, 0.1));
  check('強さ 1 なら、ふつうのカーソルと同じ', near(Q.D, GOAL05 - START05, 1e-9) && near(Q.W, BTN05, 1e-9)); let T = (n, k, o) => plan05(n, k, o).T; check('全部くっつくとき：じゃまがなければ速く、増えるほど得はへるが、すき間があるかぎり、ふつうより遅くはならない', T(0, 3, 0) < T(0, 1, 0) - 0.1 && [1, 5, 10, 20, 28].every((n) => T(n, 3, 0) > T(n - 1, 3, 0) && T(n, 3, 0) < T(n, 1, 0)));
  let e = GOAL05 - BTN05 / 2, z = GOAL05 + BTN05 / 2, F = [{ a: START05, b: e, k: 3 }, { a: e, b: z, k: 3 }], H = (v) => toHand05(F, v); check('道が的ですっかりうまると、距離 ÷ 幅 は、ふつうとまったく同じ（得は 0）', near((H(GOAL05) - H(START05)) / (H(z) - H(e)), Q.D / Q.W, 1e-9)); check('ねらう的だけなら、じゃまの数によらず速い。当てはずれなら、ふつうより遅い', [0, 10, 28].every((n) => near(T(n, 3, 1), T(0, 3, 1), 1e-12) && T(n, 3, 1) < T(n, 1, 0)) && [1, 10, 28].every((n) => T(n, 3, 2) > T(n, 1, 0))); reportSelfTest();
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
