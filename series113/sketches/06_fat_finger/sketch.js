// ============================================
// 06 太い指 ─ 画面にさわる点は、ねらった所のまわりに散らばる。小さなボタンを詰めて並べると、となりを押してしまう。
// 決め方は 3 つ。1 ボタンの中だけ、2 いちばん近い中心、3 ベイズ：近さに「よく使うボタンほど、ねらわれやすい」をかけ合わせる。
// ベイズの境目は、よく使うボタンの陣地が広がるように、まっすぐのままずれる。思いこみ（使う割合の表）がまちがっていると、かえって悪くなる。
// 1〜3 決め方　← → ボタンの大きさ　↑ ↓ すき間　Z 使う割合の表：正しい／逆さま　画面を押す 自分で　N 別の 2000 回　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const SIG06 = 2.0;                       // ★ さわる点の散らばり（標準偏差、ミリ）。この教材で決めた数
const FACE06 = ['時', '写', '地', '天', '音', '手', '算', '予', '本', '絵', '道', '店', '星', '花', '水', '光'];
const USE06 = [2, 30, 6, 1, 40, 4, 1, 12, 1, 2, 20, 1, 6, 1, 3, 1];   // ★ 使う回数の割合（合成）
const RULE06 = ['ボタンの中だけ', 'いちばん近い中心', 'ベイズ（よく使う順も見る）'], COL06 = [SKYB, PLUM, COPPER];
let rule06 = 2, size06 = 5, gap06 = 1, flip06 = false, seed06 = 1, taps06 = [], shown06 = [], res06 = null, clock06 = 0, next06 = 0, view06 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { rule06 = 2; size06 = 5; gap06 = 1; flip06 = false; seed06 = 1; clock06 = 0; next06 = 0; shown06 = []; remake06(); }
function norm06(a) { let s = sumOf(a); return a.map((v) => v / s); }
function belief06(flip) { let p = norm06(USE06); if (!flip) return p; let o = p.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), r = p.slice(); o.forEach((q, k) => (r[q[1]] = o[15 - k][0])); return r; }   // 逆さま：よく使うものほど、少ないと思いこむ
function centers06(size, gap) { let p = size + gap; return FACE06.map((_, i) => [((i % 4) - 1.5) * p, (Math.floor(i / 4) - 1.5) * p]); }   // 4 × 4 の中心（ミリ）
function draws06(seed, n, use) { rngPush(600 + seed); let u = norm06(use), t = []; for (let i = 0; i < n; i++) { let r = rnd(), k = 0; while (k < 15 && r > u[k]) r -= u[k++]; t.push([k, SIG06 * randn(), SIG06 * randn()]); } rngPop(); return t; }   // [ねらい, ずれ x, ずれ y]
function pick06(rule, q, C, size, pri) { // さわった点 q → ボタンの番号（−1 = 何も押していない）
  if (rule === 0) return C.findIndex((c) => Math.abs(q[0] - c[0]) <= size / 2 && Math.abs(q[1] - c[1]) <= size / 2); let b = -1, s = -1e9; for (let i = 0; i < C.length; i++) { let v = -((q[0] - C[i][0]) ** 2 + (q[1] - C[i][1]) ** 2) / (2 * SIG06 * SIG06) + (rule === 2 ? Math.log(pri[i]) : 0); if (v > s) { s = v; b = i; } } return b;
}
function rates06(t, size, gap, pri) { let C = centers06(size, gap), e = [0, 0, 0], none = 0; for (let d of t) { let q = [C[d[0]][0] + d[1], C[d[0]][1] + d[2]]; for (let r = 0; r < 3; r++) { let k = pick06(r, q, C, size, pri); if (k !== d[0]) e[r]++; if (r === 0 && k < 0) none++; } } return { e: e.map((v) => v / t.length), none: none / t.length }; }
function lands06(rule, C, pri) {         // 決め方ごとの陣地（多角形）。d_i² − d_j² = 2σ²(ln p_i − ln p_j) の直線で切る
  return C.map((c, i) => { let p = [[-32, -32], [32, -32], [32, 32], [-32, 32]]; C.forEach((o, j) => { if (j === i || !p.length) return; let n = [o[0] - c[0], o[1] - c[1]], L2 = n[0] * n[0] + n[1] * n[1], sh = rule === 2 ? (SIG06 * SIG06 * (Math.log(pri[i]) - Math.log(pri[j]))) / L2 : 0; p = cutHalf(p, [(c[0] + o[0]) / 2 + n[0] * sh, (c[1] + o[1]) / 2 + n[1] * sh], n); }); return p; });
}
function erf06(x) { let t = 1 / (1 + 0.5 * Math.abs(x)), r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? 1 - r : r - 1; }
function remake06() { taps06 = draws06(seed06, 2000, USE06); let pri = belief06(flip06); res06 = rates06(taps06, size06, gap06, pri); let few = taps06.slice(0, 700), xs = []; for (let s = 2; s <= 12; s += 1) xs.push(s); res06.xs = xs; res06.cv = [0, 1, 2].map(() => []); xs.forEach((s) => rates06(few, s, gap06, pri).e.forEach((v, k) => res06.cv[k].push(v))); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock06 += dt; if (autoOn) { let v = [[2, 5, 0], [1, 5, 0], [0, 5, 0], [2, 5, 1], [2, 9, 0]][Math.floor(clock06 / 6) % 5]; if (rule06 !== v[0]) rule06 = v[0]; if (size06 !== v[1] || flip06 !== !!v[2]) { size06 = v[1]; flip06 = !!v[2]; shown06 = []; remake06(); } }
  let C = centers06(size06, gap06), pri = belief06(flip06); next06 += dt; if (autoOn && next06 > 0.22) { next06 = 0; let d = taps06[Math.floor(clock06 * 4.5) % taps06.length]; tap06(d[0], [C[d[0]][0] + d[1], C[d[0]][1] + d[2]]); }
  let x = 40, y = 90, w = width * 0.6, h = height - 138, ph = h - 44, pw = Math.min(w * 0.62, ph * 0.72), px = x + 40, py = y + 22, k = (pw - 24) / Math.max(34, 4 * (size06 + gap06) + 6), ox = px + pw / 2, oy = py + ph * 0.5, P = (q) => [ox + q[0] * k, oy + q[1] * k]; view06 = { ox, oy, k, px, py, pw, ph };
  milkBg(); hudTitle('太い指', '1〜3 決め方　← → 大きさ　↑ ↓ すき間　Z 使う割合の表：正しい／逆さま　画面を押す 自分で　N 別の 2000 回　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let c = drawingContext; noStroke(); fill(4, 26, 32); rect(px, py, pw, ph, 30); fill(20, 88, 94); rect(px + 10, py + 10, pw - 20, ph - 20, 22); say('ガラスの板（1 目もり = 10 ミリ）', px + 30, py + 38, PALE, 13); stroke(222, 240, 236, 170); strokeWeight(2); for (let i = -3; i <= 3; i++) if (Math.abs(i * 10 * k) < pw / 2 - 14) line(ox + i * 10 * k, py + ph - 32, ox + i * 10 * k, py + ph - 20);
    if (rule06 > 0) clipBox(px + 12, py + 50, pw - 24, ph - 90, 10, () => { lands06(rule06, C, pri).forEach((p, i) => { if (p.length < 3) return; c.beginPath(); p.forEach((v, j) => { let q = P(v); if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = css(mixCol([60, 140, 146], LEMON, rule06 === 2 ? Math.sqrt(pri[i] / 0.35) : 0.2), 0.34); c.fill(); c.strokeStyle = 'rgba(230,246,242,0.5)'; c.lineWidth = 1.5; c.stroke(); }); });
    C.forEach((q, i) => { let z = P(q), s = size06 * k; glassKey(z[0] - s / 2, z[1] - s / 2, s, s, 0, s * 0.2); if (s > 22) say(FACE06[i], z[0], z[1] + s * 0.17, INK, Math.min(26, s * 0.48), CENTER); });
    shown06.forEach((t, i) => { let q = P(t.q), a = 1 - (clock06 - t.at) / 6; if (a <= 0) return; let ok = t.want < 0 || t.got === t.want; if (t.want >= 0 && !ok) { let g = P(C[t.want]); stroke(...COPPER, 230 * a); strokeWeight(2); line(g[0], g[1], q[0], q[1]); } noStroke(); fill(...(ok ? LEMON : [236, 120, 70]), 240 * a); ellipse(q[0], q[1], 11, 11); }); shown06 = shown06.filter((t) => clock06 - t.at < 6);
    let L = shown06[shown06.length - 1]; if (L && clock06 - L.at < 0.4) { let q = P(L.q); fingerAt(q[0], q[1], true, 1.3); if (L.got >= 0) { let z = P(C[L.got]), s = size06 * k; noFill(); stroke(...LEMON); strokeWeight(3); rect(z[0] - s / 2 - 3, z[1] - s / 2 - 3, s + 6, s + 6, s * 0.2); } }
    let tx = px + pw + 26, tw = x + w - tx - 20; say('決め方 ' + (rule06 + 1), tx, y + 50, PALE, 14); sayBox(RULE06[rule06], tx, y + 78, tw, LEMON, 18); if (L) { say('ねらい', tx, y + 170, PALE, 14); say(L.want < 0 ? 'あなた' : FACE06[L.want], tx, y + 206, PALE, 30); say('機械の答え', tx, y + 252, PALE, 14); say(L.got < 0 ? '（なし）' : FACE06[L.got], tx, y + 290, L.want < 0 || L.got === L.want ? LEMON : [244, 150, 100], L.got < 0 ? 20 : 30); }
    say('使う割合の表', tx, y + 344, PALE, 14); say(flip06 ? '逆さま（まちがい）' : '正しい', tx, y + 368, flip06 ? [244, 150, 100] : LEMON, 16); FACE06.forEach((f, i) => { let bx = tx + (i % 4) * (tw / 4), by = y + 392 + Math.floor(i / 4) * 34; say(f, bx, by + 14, PALE, 13); noStroke(); fill(...LEMON, 200); rect(bx + 16, by + 14 - 24 * Math.sqrt(pri[i] / 0.35), 8, 24 * Math.sqrt(pri[i] / 0.35), 2); });
  });
  let rx = x + w + 46, rw = width - rx - 40; say('ボタン ' + fmtN(size06, 1) + ' ミリ　すき間 ' + fmtN(gap06, 1) + ' ミリ', rx, 114, INK, 16); say('さわる点の散らばり ' + SIG06 + ' ミリ（模型）', rx, 138, DIMC, 13.5); say('押し違い（同じ 2000 回の合成のタッチ）', rx, 174, INK, 14.5);
  RULE06.forEach((s, i) => { let yy = 200 + i * 42; say(i + 1 + '  ' + s, rx, yy, rule06 === i ? COPPER : INK, 14); say(fmtN(res06.e[i] * 100, 1) + ' %', rx + rw, yy, INK, 15, RIGHT); hbar(rx, yy + 8, rw, 10, res06.e[i], COL06[i]); }); say('1 のうち、何も押せなかった ' + fmtN(res06.none * 100, 1) + ' %', rx, 330, DIMC, 13);
  let g = { x: rx + 34, y: 372, w: rw - 40, h: Math.max(90, height * 0.24), x0: 2, x1: 12, y0: 0, y1: 1 }; plotAxes(g, 'ボタンの大きさ［ミリ］（すき間はそのまま）', '押し違いの割合', [2, 4, 6, 8, 10, 12], [0, 0.5, 1]); res06.cv.forEach((c, i) => drawCurve(g, c, COL06[i], rule06 === i ? 4 : 2.5, res06.xs)); stroke(...TEAL); strokeWeight(2); line(gX(g, size06), g.y, gX(g, size06), g.y + g.h);
  if (g.y + g.h + 140 < height - 20) sayBox('ベイズの方法は、よく使うボタンを助け、あまり使わないボタンを押しにくくする。「まちがえたら困る」ボタンは、使う回数だけで決めないほうがよい。', rx, g.y + g.h + 62, rw, DIMC, 13); autoBadge(); drawSelfTest();
}
function tap06(want, q) { shown06.push({ want, q, got: pick06(rule06, q, centers06(size06, gap06), size06, belief06(flip06)), at: clock06 }); if (shown06.length > 40) shown06.shift(); }
function mousePressed() { let v = view06; if (v && inBox(mouseX, mouseY, v.px + 10, v.py + 10, v.pw - 20, v.ph - 20)) { if (autoOn) shown06 = []; autoOn = false; tap06(-1, [(mouseX - v.ox) / v.k, (mouseY - v.oy) / v.k]); } return false; }
function keyPressed() {
  if (commonKey('fat-finger', restart06)) return false;
  if (key >= '1' && key <= '3') rule06 = +key - 1; else if (key === LEFT_ARROW) size06 = Math.max(2, size06 - 0.5); else if (key === RIGHT_ARROW) size06 = Math.min(12, size06 + 0.5); else if (key === UP_ARROW) gap06 = Math.min(4, gap06 + 0.5); else if (key === DOWN_ARROW) gap06 = Math.max(0, gap06 - 0.5); else if (key === 'z' || key === 'Z') flip06 = !flip06; else if (key === 'n' || key === 'N') seed06++; else return false;
  autoOn = false; if (!(key >= '1' && key <= '3')) { shown06 = []; remake06(); } return false;
}

// やってみよう
// 1. 1・2・3 を押して、同じ 2000 回の押し違いをくらべよう。すき間があるとき、1 が悪いのはなぜ？
// 2. 3 のまま Z。使う割合の表が逆さまだと、2 より良い？ 悪い？
// 3. 大きさ 5・すき間 1 と、大きさ 6・すき間 0 では、どの決め方の押し違いが変わる？ 変わらないのは？
// 4. ★ USE06 を全部同じ数にすると、2 と 3 はどうなる？ 「緊急」のボタンを足すなら、どこに、どう置く？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let flat = USE06.map(() => 1), p1 = norm06(flat), t = draws06(9, 6000, USE06), a = rates06(t, 5, 1, belief06(false)), b = rates06(t, 5, 1, belief06(true)); check('使う割合の表が正しければ、ベイズの押し違いは、いちばん近い中心より少ない', a.e[2] < a.e[1] - 0.02); check('表が逆さまだと、かえって多くなる', b.e[2] > b.e[1] + 0.05);
  let C = centers06(5, 1), same = t.slice(0, 1500).every((d) => { let q = [C[d[0]][0] + d[1], C[d[0]][1] + d[2]]; return pick06(1, q, C, 5, p1) === pick06(2, q, C, 5, p1); }); check('使う割合が全部同じで、散らばりも同じなら、2 と 3 の答えはいつも同じ', same);
  let hit = erf06(5 / (2 * Math.SQRT2 * SIG06)) ** 2; check('ボタンの中だけ：押せる割合は、計算の答え erf(幅 ÷ 2√2σ)² と合う', near(1 - a.e[0], hit, 0.03)); check('いちばん近い中心は、ボタンの中だけより、いつも同じか良い（どの大きさでも）', [2, 4, 6, 9].every((s) => { let r = rates06(t.slice(0, 1500), s, 1, p1); return r.e[1] <= r.e[0]; }));
  let e = [3, 5, 7, 9, 12].map((s) => rates06(t.slice(0, 2500), s, 1, belief06(false)).e); check('ボタンが大きいほど、どの決め方でも押し違いはへる', e.every((v, i) => !i || v.every((q, k) => q < e[i - 1][k]))); let ok = true, L = lands06(2, C, belief06(false)); check('陣地の図は、板をすき間なく分けている', near(L.reduce((s, p) => s + (p.length > 2 ? polyArea(p) : 0), 0), 64 * 64, 1e-6));
  rngPush(5); for (let n = 0; n < 300; n++) { let q = [rndRange(-20, 20), rndRange(-20, 20)], k = pick06(2, q, C, 5, belief06(false)), p = L[k], s = p.length > 2; for (let i = 0; i < p.length; i++) { let u = p[i], v = p[(i + 1) % p.length]; if ((v[0] - u[0]) * (q[1] - u[1]) - (v[1] - u[1]) * (q[0] - u[0]) < -1e-6) s = false; } if (!s) ok = false; } rngPop(); check('えらばれるボタンは、点が入っている陣地の持ち主（300 点）', ok); reportSelfTest();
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
// ---- 多角形の道具：半分に切る・広さ
function cutHalf(poly, m, n) {         // 点 m を通り、向き n の側を捨てる
  let out = [], s = (v) => (v[0] - m[0]) * n[0] + (v[1] - m[1]) * n[1]; for (let i = 0; i < poly.length; i++) { let a = poly[i], b = poly[(i + 1) % poly.length], sa = s(a), sb = s(b); if (sa <= 0) out.push(a); if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { let u = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } return out;
}
function polyArea(c) { let s = 0; for (let i = 0; i < c.length; i++) { let a = c[i], b = c[(i + 1) % c.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s) / 2; }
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
