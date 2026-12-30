// ============================================
// 03 細い道を通る ─ 線からはみ出さずに、細い道を通りぬける。せまい所ほど、ゆっくりになる。
// ステアリングの法則（アコットとジャイ 1997）：T = a + b·∫ds/W(s)。その場の速さは W(s) ÷ b。
// まっすぐ A/W、しぼむ A/(W2 − W1)·ln(W2/W1)、円 2πr/W は式で解ける。くねる道は、細かく区切って足す（中点の足し算、2000 区切り）。
// 4 と 5 は奥へ入るメニュー：4 は横へまっすぐ、5 はななめに近道してよい三角つき。a と b、手のふるえの大きさは、この教材で決めた模型。
// 1〜6 道を選ぶ　← → 長さ　↑↓ 幅　Z 向きを逆に　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const CUT03 = 0.1, SLOPE03 = 0.09;         // ★ a [秒] と b [秒/目もり]
const NAME03 = ['まっすぐな道', 'しぼむ道', '円の道', 'メニュー：横へ', 'メニュー：ななめ', 'くねる道'];
let long03, wide03, back03, sel03, clock03, info03;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { long03 = 600; wide03 = 60; back03 = false; sel03 = 0; clock03 = 0; renew03(); }
function road03(k, A, W) {                 // → { len: 長さ, wAt(s): 幅, at(s): 中心線 [x, y, 向き], form: 式の答え（なければ null）, eq }
  if (k === 0) return { len: A, wAt: () => W, at: (s) => [s - A / 2, 0, 0], form: A / W, eq: 'A ÷ W' };
  if (k === 1) { let w2 = W * 0.2, w1 = W * 1.6; return { len: A, wAt: (s) => w1 + ((w2 - w1) * s) / A, at: (s) => [s - A / 2, 0, 0], form: (A / (w2 - w1)) * Math.log(w2 / w1), eq: 'A ÷ (W2 − W1) × ln(W2 ÷ W1)' }; }
  if (k === 2) { let r = A / (2 * Math.PI); return { len: A, wAt: () => W, at: (s) => { let a = s / r - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2]; }, form: A / W, eq: '2πr ÷ W（まっすぐと同じ）' }; }
  let mw = A * 0.36, mh = W * 0.6, sub = 5 * mh; if (k === 3) { let l1 = mw, l2 = 3 * mh; return { len: l1 + l2, wAt: (s) => (s < l1 ? mh : mw), at: (s) => (s < l1 ? [s - mw, 0, 0] : [18, s - l1, Math.PI / 2]), form: l1 / mh + l2 / mw, eq: '横 ÷ 高さ + 縦 ÷ 横' }; }
  if (k === 4) { let l = Math.hypot(mw, 2 * mh), c = mw / l; return { len: mw, wAt: (s) => mh + ((sub - mh) * s) / mw, at: (s) => [s - mw, (s / mw) * 2 * mh, Math.atan2(2 * mh, mw)], form: (mw / (sub - mh)) * Math.log(sub / mh), eq: '横 ÷ (H2 − H1) × ln(H2 ÷ H1)', c }; }
  return { len: A, wAt: (s) => W * (0.65 + 0.4 * Math.cos((6 * Math.PI * s) / A)), at: wave03(A), form: null, eq: '細かく区切って足す' };
}
function wave03(A) {                       // 波の形の中心線。長さがちょうど A になるように縮め、s から場所を引けるようにする
  let P = [], L = [0], n = 400; for (let i = 0; i <= n; i++) { let u = i / n; P.push([(u - 0.5) * 100, 6 * Math.sin(u * 4 * Math.PI)]); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } let k = A / L[n];
  return (s) => { let g = clampv(s / k, 0, L[n]), a = 0, b = n; while (b - a > 1) { let m = (a + b) >> 1; if (L[m] <= g) a = m; else b = m; } let f = (g - L[a]) / (L[b] - L[a]), p = P[a], q = P[b]; return [k * (p[0] + f * (q[0] - p[0])), k * (p[1] + f * (q[1] - p[1])), Math.atan2(q[1] - p[1], q[0] - p[0])]; };
}
function steer03(r, s0, s1, n) { let h = (s1 - s0) / n, a = 0; for (let i = 0; i < n; i++) a += h / r.wAt(s0 + (i + 0.5) * h); return a; }   // ∫ds/W（中点の足し算）
function flip03(r) { return { len: r.len, wAt: (s) => r.wAt(r.len - s), at: (s) => { let p = r.at(r.len - s); return [p[0], p[1], p[2] + Math.PI]; }, form: r.form, eq: r.eq }; }
function renew03() {
  info03 = NAME03.map((_, k) => { let r = road03(k, long03, wide03); if (back03) r = flip03(r); let n = 400, tab = [0], h = r.len / n; for (let i = 0; i < n; i++) tab.push(tab[i] + h / r.wAt((i + 0.5) * h)); return { r, tab, I: steer03(r, 0, r.len, 2000), T: CUT03 + SLOPE03 * steer03(r, 0, r.len, 2000) }; }); clock03 = 0;
}
function where03(q, t) { let g = clampv((t - CUT03) / SLOPE03, 0, q.I), n = q.tab.length - 1, a = 0, b = n; while (b - a > 1) { let m = (a + b) >> 1; if (q.tab[m] <= g) a = m; else b = m; } return (q.r.len * (a + clampv((g - q.tab[a]) / (q.tab[b] - q.tab[a]), 0, 1))) / n; }   // 時刻 t にいる所 s
function shake03(s) { return 0.2 * Math.sin(s * 0.093) + 0.13 * Math.sin(s * 0.041 + 2) + 0.07 * Math.sin(s * 0.23 + 1); }   // 手のゆれ（幅に対する割合。±0.4 まで）

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock03 += dt; let q = info03[sel03]; if (clock03 > q.T + 1.1) { clock03 = 0; if (autoOn) sel03 = (sel03 + 1) % 6; q = info03[sel03]; }
  kamiBg(); hudTitle('細い道を通る', '1〜6 道を選ぶ　← → 長さ　↑↓ 幅　Z 向きを逆に　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 92, w = width * 0.62, h = height - 134, sh = h * 0.64, s = where03(q, clock03); panelBox(x, y, w, sh); say(sel03 + 1 + ' ' + NAME03[sel03] + (back03 ? '（逆向き）' : ''), x + 18, y + 30, INK, 18); say('∫ds/W = ' + fmtN(q.I, 2) + '　時間 ' + fmtN(q.T, 2) + ' 秒', x + w - 18, y + 30, SHU, 17, RIGHT);
  let k = Math.min(1, (w - 70) / 740, (sh - 90) / 330), box = sel03 === 3 || sel03 === 4; push(); translate(x + w / 2 + (box ? 60 : 0) * k, y + sh * 0.54 - (box ? 70 * k : 0)); scale(k * (box ? 1.4 : sel03 === 2 ? 1.35 : 1)); drawRoad03(q, s); pop();
  // ---- 下：道にそった幅と速さ
  let g = { x: x + 50, y: y + sh + 40, w: w - 70, h: h - sh - 78, x0: 0, x1: q.r.len, y0: 0, y1: 1 }, xs = [], ws = [], vs = []; for (let i = 0; i <= 200; i++) { let u = (q.r.len * i) / 200; xs.push(u); ws.push(q.r.wAt(u)); } g.y1 = Math.max(...ws) * 1.15; plotAxes(g, '道にそった長さ s', '道の幅 W(s)（速さは W(s) ÷ b なので、同じ形）', [0, Math.round(q.r.len / 2), Math.round(q.r.len)], [0, Math.round(g.y1 / 1.15)]);
  noStroke(); fill(...MIZU, 120); beginShape(); vertex(gX(g, 0), gY(g, 0)); for (let i = 0; i <= 200; i++) if (xs[i] <= s) vertex(gX(g, xs[i]), gY(g, ws[i])); vertex(gX(g, s), gY(g, q.r.wAt(s))); vertex(gX(g, s), gY(g, 0)); endShape(CLOSE); drawCurve(g, ws, AOI, 2.5, xs); stroke(...SHU); strokeWeight(2); line(gX(g, s), g.y, gX(g, s), g.y + g.h);
  side03(x + w + 24, y, width - w - 104, h); autoBadge(); drawSelfTest();
}
function drawRoad03(q, s) {                      // 道と、通ったあと
  let r = q.r, n = 160, L = [], R = [], box = sel03 === 3 || sel03 === 4; if (box) menu03(); else { for (let i = 0; i <= n; i++) { let u = (r.len * i) / n, [px, py, a] = r.at(u), w = r.wAt(u) / 2; L.push([px - w * Math.sin(a), py + w * Math.cos(a)]); R.push([px + w * Math.sin(a), py - w * Math.cos(a)]); } noStroke(); fill(214, 236, 242); for (let i = 0; i < n; i++) quad(...L[i], ...L[i + 1], ...R[i + 1], ...R[i]); stroke(...AOI); strokeWeight(3); polyline(L); polyline(R); }
  let pts = []; for (let u = 0; ; u += 4) { let v = Math.min(u, s), [px, py, a] = r.at(v), o = shake03(v) * Math.min(r.wAt(v), box ? 34 : 200) * (box ? 0.6 : 1); pts.push([px - o * Math.sin(a), py + o * Math.cos(a), r.wAt(v)]); if (u >= s) break; }
  for (let i = 1; i < pts.length; i++) { stroke(...mixCol(SHU, KIN, clampv(pts[i][2] / 100, 0, 1))); strokeWeight(3.5); line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); } let e = pts[pts.length - 1]; cursorIcon(e[0], e[1], 24, INK, s >= r.len - 1e-6);
}
function menu03() {                        // 奥へ入るメニュー（道の中心が、枠の中を通る）
  let mw = long03 * 0.36, mh = wide03 * 0.6, item = ['新しく', 'ひらく', '書き出す', '印刷'], sub = ['文字だけ', '画像', '音', '動画', 'ぜんぶ']; for (let i = 0; i < 4; i++) { stroke(...LINEC); strokeWeight(1); fill(...(i === 2 ? [253, 226, 216] : PANEL)); rect(-mw - 24, (i - 2.5) * mh, mw + 24, mh); say(item[i], -mw - 12, (i - 2.5) * mh + mh * 0.65, INK, Math.min(15, mh * 0.5)); }
  for (let i = 0; i < 5; i++) { stroke(...LINEC); strokeWeight(1); fill(...(i === (sel03 === 3 ? 3 : 2) ? [214, 236, 242] : PANEL)); rect(0, (i - 0.5) * mh, mw, mh); say(sub[i], mw * 0.35, (i - 0.5) * mh + mh * 0.65, INK, Math.min(15, mh * 0.5)); } if (sel03 === 4) { stroke(...AOI); strokeWeight(1.5); fill(...MIZU, 110); beginShape(); vertex(-mw, -mh / 2); vertex(0, -mh / 2); vertex(0, 4.5 * mh); vertex(-mw, mh / 2); endShape(CLOSE); }
}
function side03(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, bw = w - 36, lh = (h - 190) / 6, top = Math.max(...info03.map((q) => q.T)); say('6 つの道の時間 [秒]', bx, y + 28, INK, 16); info03.forEach((q, i) => { let yy = y + 44 + i * lh, on = i === sel03; if (on) { noStroke(); fill(253, 236, 228); rect(bx - 8, yy - 2, bw + 16, lh - 4, 8); } say(i + 1 + ' ' + NAME03[i], bx, yy + 16, on ? SHU : INK, 15); say(fmtN(q.T, 2), bx + bw, yy + 16, INK, 15, RIGHT); hbar(bx, yy + 24, bw, 10, q.T / top, on ? SHU : AOI); say(q.r.eq + ' = ' + fmtN(q.I, 2), bx, yy + 51, DIMC, 12); });
  sayBox('通る時間は、長さではなく「長さ ÷ 幅」で決まる。向きを逆にしても（Z）、足し算の順が変わるだけで、時間は同じ。メニューは、ななめに進んでよい三角をゆるすと、細い所を通らずにすむ。', bx, y + h - 118, bw, DIMC, 13);
}
function mousePressed() { let x = 40 + width * 0.62 + 24, h = height - 134, i = Math.floor((mouseY - 136) / ((h - 190) / 6)); if (mouseX > x && i >= 0 && i < 6) { sel03 = i; clock03 = 0; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('steering', restart03)) return false;
  if (key >= '1' && key <= '6') { sel03 = +key - 1; clock03 = 0; } else if (key === LEFT_ARROW) { long03 = Math.max(300, long03 - 60); renew03(); } else if (key === RIGHT_ARROW) { long03 = Math.min(720, long03 + 60); renew03(); } else if (key === UP_ARROW) { wide03 = Math.min(84, wide03 + 6); renew03(); } else if (key === DOWN_ARROW) { wide03 = Math.max(24, wide03 - 6); renew03(); } else if (key === 'z' || key === 'Z') { back03 = !back03; renew03(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. まっすぐな道と円の道は、長さと幅が同じなら同じ時間。本当の手でも、同じと言えるかな？
// 2. しぼむ道を Z で逆向きに通ると、時間は変わる？ 速さのグラフは？
// 3. 4 と 5 のメニューをくらべよう。↑↓ で行を低くすると、差はどうなる？
// 4. ★ road03 のくねる道の幅を、好きな式に書きかえよう（0 にはしないこと）。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = true, rev = true; for (let k = 0; k < 6; k++) for (let [A, W] of [[600, 60], [300, 24], [720, 84]]) { let r = road03(k, A, W), I = k === 3 ? steer03(r, 0, A * 0.36, 1000) + steer03(r, A * 0.36, r.len, 1000) : steer03(r, 0, r.len, 4000); if (r.form !== null && !near(I / r.form, 1, 1e-4)) ok = false; if (!near(steer03(flip03(r), 0, r.len, 4000) / steer03(r, 0, r.len, 4000), 1, 1e-9)) rev = false; }
  check('まっすぐ・しぼむ・円・メニュー 2 つ：式の答えと、細かく足した答えが一致', ok); check('どの道も、逆向きに通っても ∫ds/W は同じ', rev); let lin = (A, a, b) => (Math.abs(a - b) < 1e-9 ? A / a : (A / (b - a)) * Math.log(b / a)); check('しぼむ道の式は、2 つの幅が近づくと A/W になる', near(lin(600, 60, 60.001), 10, 1e-3) && near(lin(600, 60, 60), 10, 1e-12));
  let narrow = road03(1, 600, 60), mean = steer03({ wAt: () => (96 + 12) / 2 }, 0, 600, 100); check('しぼむ道は、平均の幅のまっすぐな道より、時間がかかる', steer03(narrow, 0, 600, 4000) > 1.2 * mean); let r5 = road03(5, 600, 60); check('道を 2 つに切っても、合計は同じ', near(steer03(r5, 0, 200, 4000) + steer03(r5, 200, 600, 4000), steer03(r5, 0, 600, 4000), 1e-5)); check('長さも幅も 2 倍なら、同じ ∫ds/W', near(steer03(road03(1, 1200, 120), 0, 1200, 2000), steer03(narrow, 0, 600, 2000), 1e-9));
  check('メニューは、ななめをゆるすほうが小さい', [24, 60, 84].every((W) => road03(4, 600, W).form < 0.6 * road03(3, 600, W).form)); let q = { r: narrow, tab: [0], I: steer03(narrow, 0, 600, 2000) }; for (let i = 0; i < 400; i++) q.tab.push(q.tab[i] + 1.5 / narrow.wAt((i + 0.5) * 1.5)); let T = CUT03 + SLOPE03 * q.I, v = (t) => (where03(q, t + 0.005) - where03(q, t - 0.005)) / 0.01; check('カーソルは T 秒で終わりに着き、その場の速さは W ÷ b', near(where03(q, T), 600, 0.5) && [0.4, 0.7, 1].every((t) => near(v(t) / (narrow.wAt(where03(q, t)) / SLOPE03), 1, 0.03))); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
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
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
