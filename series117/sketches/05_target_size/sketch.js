// ============================================
// 05 押せる大きさ ─ 手のふるえとねらいのずれで、指の着く所は散らばる。ボタンの大きさと間隔で、そこね方がどう変わるか。
// 着く所のずれ = ねらいのずれ（正規分布、ばらつき σ）+ ふるえ（振れ幅 A の、行ったり来たり）。どちらも、この教材で決めた模型。
// 「離したときに決まる」方式なら、ちがうボタンが光ったのを見て、指をずらしてやめられる。幅 24 と 44 は、WCAG 2.2 の AA と AAA の目安。
// 1〜4 大きさ 16・24・32・44　← → 大きさ　↑↓ 間隔　Z X ふるえ　P 決まり方　左の画面をクリック 自分でも押す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const SIZE05 = [16, 24, 32, 44], AIM05 = 5, SAVE05 = 0.8;   // ★ ねらいのずれ σ（CSS ピクセル）、離す前に気づいてやめる割合（模型）
const ZOOM05 = 2.3, ITEM05 = ['朝市', '図書', 'バス', '天気', 'ごみ', '公園', '行事', '防災', '電話', '地図', '体操', '相談'];
let size05 = 24, gap05 = 8, shake05 = 8, up05 = true, dots05 = [], mine05 = [], goal05 = [1, 1], clock05 = 0, next05 = 0, tally05 = [0, 0, 0, 0], view05 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { seedRng(505); size05 = 24; gap05 = 8; shake05 = 8; up05 = true; clock05 = 0; mine05 = []; wipe05(); }
function wipe05() { dots05 = []; tally05 = [0, 0, 0, 0]; next05 = 0; }

// ---- 着く所と、結果の割合
function land05(s, a) { return [s * randn() + a * Math.sin(2 * Math.PI * rnd()), s * randn() + a * Math.sin(2 * Math.PI * rnd())]; }   // ふるえのどの時に着くかは、くじ
function inside05(c, w, s, a) { let t = 0, n = 64; for (let i = 0; i < n; i++) { let m = a * Math.sin((2 * Math.PI * (i + 0.5)) / n); t += normCdf((c + w / 2 - m) / s) - normCdf((c - w / 2 - m) / s); } return t / n; }   // 1 つの方向で、中心 c・幅 w の間に入る割合（ふるえの 1 往復で平均）
function rates05(w, gap, s, a, up) { let p = w + gap, hit = inside05(0, w, s, a), any = 0; for (let k = -6; k <= 6; k++) any += inside05(k * p, w, s, a); let ok = hit * hit, wrong = any * any - ok, none = 1 - any * any; if (!up) return { ok, wrong, none, stop: 0 }; return { ok, wrong: wrong * (1 - SAVE05), none, stop: wrong * SAVE05 }; }   // ねらいどおり・となり・すきま・離す前にやめた
function where05(d, w, gap) { let p = w + gap, i = Math.round(d[0] / p), j = Math.round(d[1] / p), on = Math.abs(d[0] - i * p) <= w / 2 && Math.abs(d[1] - j * p) <= w / 2; return !on ? 2 : i === 0 && j === 0 ? 0 : 1; }   // 0 ねらい　1 となり　2 すきま
function result05(d, up) { let k = where05(d, size05, gap05); return k === 1 && up && rnd() < SAVE05 ? 3 : k; }
function rule24(w, gap) { return w >= 24 || w + gap >= 24; }    // 24 の目安：小さくても、中心に置いた直径 24 の円が、となりのボタンや円に重ならなければよい（同じ大きさが並ぶとき）
function shakeOf05(ds) { let v = meanOf(ds.map((d) => (d[0] * d[0] + d[1] * d[1]) / 2)); return Math.sqrt(Math.max(0, 2 * (v - AIM05 * AIM05))); }   // 散らばりから、ふるえの振れ幅を逆に求める（σ が分かっているとき）

function draw() {
  let dt = frameSec(); if (autoOn) { clock05 += dt; let k = Math.floor(clock05 / 6) % 5, v = [[24, 8, 8, true], [16, 2, 8, false], [16, 2, 8, true], [44, 8, 8, true], [16, 16, 8, true]][k]; if (v.join() !== [size05, gap05, shake05, up05].join()) { [size05, gap05, shake05, up05] = v; wipe05(); } }
  next05 -= dt; if (next05 <= 0 && dots05.length < 400) { next05 = 0.11; let d = land05(AIM05, shake05), k = result05(d, up05); dots05.push([...d, k]); tally05[k]++; if (dots05.length % 6 === 0) goal05 = [rndInt(3), rndInt(4)]; }
  boardBg(); hudTitle('押せる大きさ', '1〜4 大きさ 16・24・32・44　← → 大きさ　↑↓ 間隔　Z X ふるえ　P 決まり方　左の画面をクリック 自分でも押す　A 自動　R はじめから　S 画像を保存');
  let y = 88, h = height - 134, w = width * 0.44; drawTablet05(30, y, w, h); drawSide05(w + 52, y, width - w - 82, h); say('大きさの単位は CSS ピクセル。ずれとふるえは、この教材で決めた模型。だれかの手のことではない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawTablet05(x, y, w, h) {      // 町の案内の画面（2.3 倍に拡大）
  noStroke(); fill(60, 46, 30, 60); rect(x + 4, y + 6, w, h, 26); fill(...mixCol(INK, KURI, 0.2)); rect(x, y, w, h, 26); let sx = x + 16, sy = y + 16, sw = w - 32, sh = h - 32, p = (size05 + gap05) * ZOOM05, s = size05 * ZOOM05, nx = Math.max(2, Math.min(6, Math.floor((sw - 30 + gap05 * ZOOM05) / p))), ny = Math.max(2, Math.min(6, Math.floor((sh - 210 + gap05 * ZOOM05) / p))), ox = sx + sw / 2 - ((nx - 1) * p) / 2, oy = sy + 78 + (sh - 210) / 2 - ((ny - 1) * p) / 2, gr = goal05[0] % ny, gc = goal05[1] % nx, c0 = [ox + gc * p, oy + gr * p];
  view05 = { ox, oy, p, nx, ny, c0 };
  clipBox(sx, sy, sw, sh, 14, () => {
    fill(...KAMI); rect(sx, sy, sw, sh); fill(...MORI); rect(sx, sy, sw, 46); say('町の案内', sx + 18, sy + 31, KAMI, 20, LEFT, true); say('幅 ' + size05 + '　すきま ' + gap05, sx + sw - 16, sy + 30, KAMI, 14, RIGHT); let last = dots05[dots05.length - 1], lit = last && next05 > 0.02 ? [Math.round(last[0] / (size05 + gap05)), Math.round(last[1] / (size05 + gap05)), last[2]] : null;
    for (let r = 0; r < ny; r++) for (let q = 0; q < nx; q++) { let cx = ox + q * p, cy = oy + r * p, g = r === gr && q === gc, hot = lit && lit[2] !== 2 && q - gc === lit[0] && r - gr === lit[1]; noStroke(); fill(...(g ? HIMA : hot ? [240, 196, 184] : [230, 224, 212])); rect(cx - s / 2, cy - s / 2, s, s, s * 0.16); if (g) { noFill(); stroke(...INK); strokeWeight(2.5); rect(cx - s / 2, cy - s / 2, s, s, s * 0.16); } markShape((r * nx + q) % 5, cx, cy - (s > 60 ? s * 0.12 : 0), s * 0.2, g ? INK : [120, 112, 102]); if (s > 60) say(ITEM05[(r * nx + q) % 12], cx, cy + s * 0.36, INK, Math.min(16, s * 0.2), CENTER); if (size05 < 24) { noFill(); stroke(...(rule24(size05, gap05) ? OKC : BADC)); strokeWeight(1.2); ellipse(cx, cy, 24 * ZOOM05, 24 * ZOOM05); } }
    dots05.slice(-90).forEach((d) => { let q = [c0[0] + d[0] * ZOOM05, c0[1] + d[1] * ZOOM05]; [() => markShape(0, q[0], q[1], 4, OKC), () => markShape(5, q[0], q[1], 6, BADC), () => { noFill(); stroke(...DIMC); strokeWeight(1.5); ellipse(q[0], q[1], 7, 7); }, () => markShape(2, q[0], q[1], 5, SORA)][d[2]](); }); mine05.forEach((d) => markShape(3, c0[0] + d[0] * ZOOM05, c0[1] + d[1] * ZOOM05, 7, KURI, KAMI));
    let t = frameCount / 60, tx = c0[0] + shake05 * ZOOM05 * Math.sin(2 * Math.PI * 1.6 * t), ty = c0[1] + shake05 * ZOOM05 * Math.sin(2 * Math.PI * 1.13 * t + 1); noFill(); stroke(...CORAL, 170); strokeWeight(2); polyline(rangeN(40).map((i) => { let u = t - i / 90; return [c0[0] + shake05 * ZOOM05 * Math.sin(2 * Math.PI * 1.6 * u), c0[1] + shake05 * ZOOM05 * Math.sin(2 * Math.PI * 1.13 * u + 1)]; })); noStroke(); fill(238, 208, 178, 225); rect(tx - 13, ty, 26, 92, 13); fill(250, 228, 208); rect(tx - 9, ty + 5, 18, 18, 8);
    fill(...KAMI); rect(sx, sy + sh - 84, sw, 84); stroke(...LINEC); strokeWeight(1); line(sx, sy + sh - 84, sx + sw, sy + sh - 84); [[0, OKC, 'ねらいどおり'], [5, BADC, 'となりが決まる'], [0, null, 'すきま（何も起きない）'], [2, SORA, '離す前にやめた']].forEach(([k, c, n], i) => { let lx = sx + 24 + (i % 2) * (sw * 0.5), ly = sy + sh - 58 + Math.floor(i / 2) * 26; if (c) markShape(k, lx, ly, 6, c); else { noFill(); stroke(...DIMC); strokeWeight(1.5); ellipse(lx, ly, 9, 9); } say(n + '　' + tally05[i], lx + 14, ly + 5, INK, 13); }); if (mine05.length) say('ひし形 = あなたの記録 ' + mine05.length + ' 回（保存しない）', sx + sw / 2, sy + sh - 92, KURI, 13, CENTER);
  });
}
function drawSide05(x, y, w, h) {
  let h1 = h * 0.58, h2 = h - h1 - 16; sheet(x, y, w, h1, '大きさと、そこねる割合（間隔 ' + gap05 + '、ふるえ ' + shake05 + '）', HIMA); let g = { x: x + 54, y: y + 56, w: w - 200, h: h1 - 112, x0: 12, x1: 60, y0: 0, y1: 1 }, xs = rangeN(25).map((i) => 12 + 2 * i); plotAxes(g, '大きさ（CSS ピクセル）', '割合', [16, 24, 32, 44, 60], [0, 0.5, 1]);
  let kk = [gap05, shake05, up05].join(); if (kk !== cvKey05) { cvKey05 = kk; cv05 = xs.map((v) => rates05(v, gap05, AIM05, shake05, up05)); } drawCurve(g, cv05.map((r) => 1 - r.ok), INK, 3, xs); drawCurve(g, cv05.map((r) => r.wrong), BADC, 3, xs); [[24, 'AA'], [44, 'AAA']].forEach(([v, s]) => { stroke(...MORI); strokeWeight(1.5); drawingContext.setLineDash([5, 5]); line(gX(g, v), g.y, gX(g, v), g.y + g.h); drawingContext.setLineDash([]); say(s, gX(g, v) + 5, g.y + 16, OKC, 13, LEFT, true); });
  let R = rates05(size05, gap05, AIM05, shake05, up05), mx = gX(g, size05); markShape(0, mx, gY(g, 1 - R.ok), 7, INK, KAMI); markShape(5, mx, gY(g, R.wrong), 8, BADC, KAMI); let lx = x + w - 134; say('1 回でねらい', lx, y + 74, DIMC, 13); say('どおりに押せない', lx, y + 92, DIMC, 13); say(fmtN((1 - R.ok) * 100, 0) + ' %', lx, y + 122, INK, 26, LEFT, true); say('となりが決まる', lx, y + 162, BADC, 13); say(fmtN(R.wrong * 100, 1) + ' %', lx, y + 192, BADC, 26, LEFT, true); let n = dots05.length; if (n > 20) { say('左の画面の記録', lx, y + 232, DIMC, 13); say(n + ' 回中 ' + tally05[1] + ' 回', lx, y + 252, INK, 14); }
  let yy = y + h1 + 16, hw = (w - 16) / 2; sheet(x, yy, hw, h2, '決まり方（P）', CORAL); ['ふれたとき', '離したとき'].forEach((s, i) => { let on = (i === 1) === up05, b = [x + 16 + i * ((hw - 32) / 2), yy + 42, (hw - 32) / 2 - 6, 34]; noStroke(); fill(...(on ? MORI : [236, 230, 220])); rect(...b, 6); say(s, b[0] + b[2] / 2, b[1] + 23, on ? KAMI : INK, 14, CENTER); }); sayBox(up05 ? '指を離すまでは決まらない。ちがうボタンが光ったら、指をずらして離せば、なかったことになる。' : 'ふれた瞬間に決まる。まちがいに気づいても、もう戻れない。', x + 16, yy + 102, hw - 32, INK, 14); if (n > 40) say('散らばりから求めたふるえ：' + fmtN(shakeOf05(dots05), 1) + '（植えた値 ' + shake05 + '）', x + 16, yy + h2 - 18, DIMC, 12);
  let zx = x + hw + 16, pass = rule24(size05, gap05); sheet(zx, yy, hw, h2, 'WCAG 2.2 の目安とくらべる', SORA); [['24 × 24（AA）', pass], ['44 × 44（AAA）', size05 >= 44]].forEach(([s, ok], i) => { markShape(ok ? 0 : 5, zx + 28, yy + 58 + i * 34, 8, ok ? OKC : BADC); say(s + (ok ? '　とどく' : '　とどかない'), zx + 46, yy + 63 + i * 34, ok ? OKC : BADC, 15, LEFT, true); }); sayBox(size05 < 24 ? (pass ? '小さくても、中心に置いた直径 24 の円が重ならないほどはなれていれば、AA の例外にあたる。' : '小さいうえに、直径 24 の円が重なるほど近い。間隔を ' + (24 - size05) + ' 以上にするか、大きくする。') : '幅が 24 以上なら、間隔によらず、この項目の AA にとどく。目安を満たしても、押しそこねが 0 になるわけではない。', zx + 16, yy + 128, hw - 32, INK, 14);
}
let cv05 = [], cvKey05 = '';
function mousePressed() { let v = view05; if (!v) return false; let d = [(mouseX - v.c0[0]) / ZOOM05, (mouseY - v.c0[1]) / ZOOM05], half = v.p / ZOOM05; if (Math.abs(d[0]) < half * 2 && Math.abs(d[1]) < half * 2 && mouseX < width * 0.44 + 14) { if (autoOn) { autoOn = false; mine05 = []; } mine05.push(d); if (mine05.length > 60) mine05.shift(); } return false; }
function keyPressed() {
  if (commonKey('target-size', restart05)) return false; let k = key.toLowerCase(); if (key >= '1' && key <= '4') size05 = SIZE05[+key - 1]; else if (key === RIGHT_ARROW) size05 = Math.min(60, size05 + 4); else if (key === LEFT_ARROW) size05 = Math.max(12, size05 - 4); else if (key === UP_ARROW) gap05 = Math.min(24, gap05 + 2); else if (key === DOWN_ARROW) gap05 = Math.max(0, gap05 - 2); else if (k === 'x') shake05 = Math.min(20, shake05 + 2); else if (k === 'z') shake05 = Math.max(0, shake05 - 2); else if (k === 'p') up05 = !up05; else return false;
  autoOn = false; wipe05(); return false;
}

// やってみよう
// 1. 大きさ 16 のまま、間隔だけ広げると、「となりが決まる」はどう減る？ すきまに落ちる割合は？
// 2. P で「ふれたとき」に変えると、赤い線はどれだけ上がる？
// 3. ふるえを 16 にしたとき、そこねる割合が 1 割になる大きさは？
// 4. ★ SAVE05（離す前に気づいてやめる割合）を 0.4 にすると？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let W = [12, 16, 24, 32, 44, 60]; check('ねらい・となり・すきま・やめた の割合を足すと 1', W.every((w) => [0, 8].every((g) => [true, false].every((u) => { let r = rates05(w, g, AIM05, 8, u); return near(r.ok + r.wrong + r.none + r.stop, 1, 1e-9) && Math.min(r.ok, r.wrong, r.none, r.stop) > -1e-9; }))));
  check('大きいほど、そこねる割合は減る', [0, 4, 12].every((a) => W.every((w, i) => !i || rates05(w, 8, AIM05, a, true).ok > rates05(W[i - 1], 8, AIM05, a, true).ok))); check('ふるえが大きいほど、そこねやすい', [16, 24, 44].every((w) => [2, 4, 8, 16].every((a, i, A) => !i || rates05(w, 8, AIM05, a, true).ok < rates05(w, 8, AIM05, A[i - 1], true).ok)));
  let keep = [size05, gap05]; seedRng(55); let fit = true; for (let [w, g, a] of [[16, 2, 8], [24, 8, 8], [44, 8, 14]]) { size05 = w; gap05 = g; let n = [0, 0, 0, 0], N = 12000; for (let i = 0; i < N; i++) n[result05(land05(AIM05, a), true)]++; let r = rates05(w, g, AIM05, a, true); if (![r.ok, r.wrong, r.none, r.stop].every((v, i) => near(n[i] / N, v, 0.02))) fit = false; } [size05, gap05] = keep; check('式の割合と、12000 回の種つきの試しが合う（3 通り）', fit);
  check('植えたふるえの振れ幅が、散らばりからもどる', [4, 8, 14].every((a) => near(shakeOf05(rangeN(12000).map(() => land05(AIM05, a))), a, 0.45)) && shakeOf05(rangeN(12000).map(() => land05(AIM05, 0))) < 1); check('離したときに決まるほうが、となりが決まる割合は小さい。間隔を広げても減る', [16, 24].every((w) => { let a = rates05(w, 4, AIM05, 8, false), b = rates05(w, 4, AIM05, 8, true), c = rates05(w, 16, AIM05, 8, true); return b.wrong < a.wrong && near(b.wrong, a.wrong * (1 - SAVE05), 1e-12) && near(b.ok, a.ok) && c.wrong < b.wrong; }));
  let circ = (w, g) => { let p = w + g; if (w >= 24) return true; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (!i && !j) continue; let dx = Math.max(0, Math.abs(i) * p - w / 2), dy = Math.max(0, Math.abs(j) * p - w / 2); if (Math.hypot(i * p, j * p) < 24 - 1e-9 || Math.hypot(dx, dy) < 12 - 1e-9) return false; } return true; }, same = true; for (let w = 12; w <= 30; w++) for (let g = 0; g <= 24; g++) if (circ(w, g) !== rule24(w, g)) same = false; check('24 の目安の判定は、円の重なりを 1 つずつ調べた答えと同じ', same && !rule24(16, 4) && rule24(16, 8)); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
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
  stroke(...LINEC); strokeWeight(1); fill(250, 246, 237); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
