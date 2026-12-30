// ============================================
// 05 息の合い方をはかる ─ 3 組の「人とロボット」が、同じ時刻に仕事を終える。それなのに、見ていて気持ちよさがちがう。どこがちがう？
// 帯の時間表から 4 つの数をはかる：2 人が同時に動いている割合、人の手待ち、ロボットの手待ち、相手が終わってから次が動くまでの間。
// 間がマイナスなら、相手が終わる前に動きはじめている（重なり）。どの数も、良い・悪いの点数ではなく、流れの形を書くためのもの。
// 1〜3 組をえらぶ　帯をドラッグ 動かす　← → ロボットの帯を全部ずらす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const TEAM05 = [['かわりばんこ', [[0, 0, 4], [1, 4.8, 8.6], [0, 9.5, 13], [1, 14, 18], [0, 19, 22.6], [1, 23.6, 28]]],   // ★ [だれ 0 人 / 1 ロボット, 始め, 終わり]
  ['重なる', [[0, 0, 6.5], [1, 3.5, 10], [0, 7.5, 14.5], [1, 11.5, 18.5], [0, 15.5, 23], [1, 20, 28]]],
  ['待たせる', [[0, 0, 3], [1, 6.2, 9.5], [0, 10, 12.4], [1, 16, 19], [0, 19.6, 22], [1, 25.2, 28]]]];
let pick05 = 0, bars05 = [], clock05 = 0, play05 = 0, hold05 = null, chart05 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { clock05 = 0; load05(0); }
function load05(k) { pick05 = k; bars05 = TEAM05[k][1].map((b) => b.slice()); play05 = 0; }

// ---- 4 つの数。T = 最後の帯の終わり
function flow05(bars) {
  let T = Math.max(...bars.map((b) => b[2])), cut = [0, T]; bars.forEach((b) => cut.push(b[1], b[2])); cut.sort((a, b) => a - b); let both = 0, none = 0, busy = [0, 0];
  for (let i = 1; i < cut.length; i++) { let m = (cut[i] + cut[i - 1]) / 2, d = cut[i] - cut[i - 1], on = [0, 1].map((r) => bars.some((b) => b[0] === r && b[1] <= m && m < b[2])); if (on[0]) busy[0] += d; if (on[1]) busy[1] += d; if (on[0] && on[1]) both += d; if (!on[0] && !on[1]) none += d; }
  let s = bars.slice().sort((a, b) => a[1] - b[1]), gaps = []; for (let i = 1; i < s.length; i++) if (s[i][0] !== s[i - 1][0]) gaps.push(s[i][1] - s[i - 1][2]);   // 相手が終わってから、次が動くまで
  return { T, both: both / T, none: none / T, idle: [1 - busy[0] / T, 1 - busy[1] / T], gap: meanOf(gaps), gaps };
}
function moveBar05(i, s) {               // i 番目の帯を s から始める。同じ人の帯とは重ねない
  let b = bars05[i], L = b[2] - b[1], lo = 0, hi = 34; bars05.forEach((q, j) => { if (j !== i && q[0] === b[0]) { if (q[1] < b[1]) lo = Math.max(lo, q[2] + 0.1); else hi = Math.min(hi, q[1] - 0.1); } }); s = clampv(s, lo, Math.max(lo, hi - L)); b[1] = s; b[2] = s + L;
}

function draw() {
  let dt = frameSec(); clock05 += dt; if (autoOn) { let k = Math.floor(clock05 / 10) % 3; if (k !== pick05) load05(k); } let f = flow05(bars05); play05 = (play05 + dt * 3) % (f.T + 2);
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('息の合い方をはかる', '1〜3 組をえらぶ　帯をドラッグ 動かす　← → ロボットの帯を全部ずらす　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene05(b, f)); side05(b[0] + b[2] + 20, 82, width - b[2] - 80, h, f); say('3 組の時間表は、この教材で作ったもの', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene05(b, f) {
  let [x, y, w, h] = b, fy = y + h * 0.62, ty = y + h * 0.4, cx = x + w / 2; wallBg(b, fy); let on = (r) => bars05.findIndex((q) => q[0] === r && play05 >= q[1] && play05 < q[2]), a = on(0), c = on(1), sw = (i, r) => { if (i < 0) return 0; let q = bars05[i]; return Math.sin(((play05 - q[1]) / (q[2] - q[1])) * Math.PI); };
  noStroke(); fill(150, 112, 74); rect(cx - w * 0.24, ty, 15, fy - ty); rect(cx + w * 0.24 - 15, ty, 15, fy - ty); let ua = sw(a, 0), uc = sw(c, 1), done = bars05.filter((q) => play05 >= q[2]).length; personSide(cx - w * 0.3, fy, h * 0.42, cx - w * (0.2 - 0.17 * ua), ty - 12 - 40 * ua * (1 - ua), 1, 0.08 + 0.14 * ua); robotSide(cx + w * 0.3, fy, h * 0.44, cx + w * (0.2 - 0.17 * uc), ty - 12 - 40 * uc * (1 - uc), -1, c >= 0 ? 1 : 0); plank(cx - w * 0.26, ty, w * 0.52, 14, BUNAL);
  for (let i = 0; i < done; i++) plank(cx - 34 + (i % 2) * 6, ty - 13 * (i + 1), 64, 12, bars05[i][0] ? [150, 176, 200] : [222, 140, 118]); let msg = a >= 0 && c >= 0 ? '2 人とも動いている' : a >= 0 ? 'ロボットが待っている' : c >= 0 ? '人が待っている' : play05 > f.T ? 'できあがり' : '2 人とも止まっている'; sayTag(msg, cx, y + h * 0.1, a >= 0 && c >= 0 ? OKC : a < 0 && c < 0 && play05 <= f.T ? OUDOD : INK);
  let X = x + 20, W = w - 44, Y = y + h * 0.68, H = h * 0.2; noStroke(); fill(...CHALK, 235); rect(x + 10, Y - 14, w - 20, H + 24, 8); laneChart(X, Y, W, H, 34, bars05, play05); chart05 = [X + 58, Y, W - 58, H - 22]; drawChips(TEAM05.map((t) => t[0]), autoOn || same05() ? pick05 : -1, x + 14, y + h - 40); say('帯はドラッグで動かせる', x + w - 18, y + h - 20, INK, 13, RIGHT);
  let bh = (H - 22) / 2; for (let i = 1; i < bars05.length; i++) { let p = bars05[i - 1], q = bars05[i]; if (p[0] === q[0]) continue; let gx = (t) => chart05[0] + (t / 34) * chart05[2], yy = Y + bh; if (Math.abs(q[1] - p[2]) > 0.15) { stroke(...(q[1] > p[2] ? OUDOD : OKC)); strokeWeight(4); line(gx(p[2]), yy, gx(q[1]), yy); } }
}
function same05() { return TEAM05[pick05][1].every((q, i) => Math.abs(q[1] - bars05[i][1]) < 0.01); }
function side05(x, y, w, h, f) {
  sheet(x, y, w, h, '流れをはかる 4 つの数'); let rows = [['同時に動いている', f.both, OKC], ['人の手待ち', f.idle[0], AKA], ['ロボットの手待ち', f.idle[1], TETSU]]; rows.forEach((r, i) => { let Y = y + 58 + i * 34; say(r[0], x + 16, Y, INK, 14); hbar(x + 148, Y - 12, w - 220, 14, r[1], r[2]); say(fmtN(r[1] * 100, 0) + ' %', x + w - 16, Y, INK, 14, RIGHT); });
  let Y = y + 164; say('次が動くまでの間（平均）', x + 16, Y, INK, 14); say(fmtN(f.gap, 1) + ' 秒', x + w - 16, Y, f.gap > 0 ? OUDOD : OKC, 16, RIGHT); let mx = x + w / 2; stroke(...LINEC); strokeWeight(2); line(x + 20, Y + 28, x + w - 20, Y + 28); line(mx, Y + 18, mx, Y + 38); for (let q of f.gaps) { noStroke(); fill(...(q > 0 ? OUDO : OKC), 180); ellipse(mx + clampv(q / 5, -1, 1) * (w / 2 - 26), Y + 28, 13, 13); } say('重なる', x + 20, Y + 56, OKC, 12); say('間があく', x + w - 20, Y + 56, OUDOD, 12, RIGHT);
  Y += 92; say('3 組をくらべる', x + 16, Y, INK, 15); let cols = ['終わり', '同時', '人待ち', '間'], cx = (k) => x + w * 0.44 + k * w * 0.165; cols.forEach((c, k) => say(c, cx(k), Y + 26, DIMC, 12, CENTER)); [...TEAM05.map((t) => [t[0], flow05(t[1])]), ['今の帯', f]].forEach((r, i) => { let yy = Y + 50 + i * 27, c = i === 3 ? INK : DIMC; if (i === 3) { noStroke(); fill(244, 232, 206); rect(x + 8, yy - 17, w - 16, 24, 5); } say(r[0], x + 16, yy, c, 13); [fmtN(r[1].T, 0) + ' 秒', fmtN(r[1].both * 100, 0) + ' %', fmtN(r[1].idle[0] * 100, 0) + ' %', fmtN(r[1].gap, 1)].forEach((s, k) => say(s, cx(k), yy, c, 13, CENTER)); });
  sayBox('終わりの時刻は 3 組とも 28 秒。時計だけでは、流れのちがいは見えない。', x + 16, Y + 176, w - 32, DIMC, 13);
}
function mousePressed() {
  let c = chipHit(); if (c >= 0) { load05(c); autoOn = false; return false; } if (chart05 && mouseX > chart05[0] && mouseY > chart05[1] && mouseY < chart05[1] + chart05[3]) { let t = ((mouseX - chart05[0]) / chart05[2]) * 34, r = mouseY < chart05[1] + chart05[3] / 2 ? 0 : 1, i = bars05.findIndex((b) => b[0] === r && t >= b[1] && t <= b[2]); if (i >= 0) { hold05 = [i, t - bars05[i][1]]; autoOn = false; } } return false;
}
function mouseDragged() { if (hold05) moveBar05(hold05[0], ((mouseX - chart05[0]) / chart05[2]) * 34 - hold05[1]); return false; }
function mouseReleased() { hold05 = null; }
function keyPressed() {
  if (commonKey('fluency', restart05)) return false; if (key >= '1' && key <= '3') { load05(+key - 1); autoOn = false; return false; }
  let d = key === RIGHT_ARROW ? 0.5 : key === LEFT_ARROW ? -0.5 : 0; if (!d) return false; let r = bars05.filter((b) => b[0] === 1); if (r[0][1] + d >= 0 && r[r.length - 1][2] + d <= 34) r.forEach((b) => { b[1] += d; b[2] += d; }); autoOn = false; return false;
}

// やってみよう
// 1. 1（かわりばんこ）で ← を押して、ロボットを早く動かそう。間がマイナスになると、同時の割合はどう変わる？
// 2. 終わりの時刻を変えずに、人の手待ちだけをへらせる？
// 3. 同時に動く割合が 100 % なら、いちばん気持ちよい？ せかされる感じは、どの数に出る？
// 4. 音楽の合奏、もちつき、レジの列。4 つの数で書いてみよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let F = TEAM05.map((t) => flow05(t[1])), a = flow05([[0, 0, 4], [1, 2, 8]]); check('手で計算した例と同じ（同時 25 %、人待ち 50 %、間 −2 秒）', near(a.both, 0.25) && near(a.idle[0], 0.5) && near(a.idle[1], 0.25) && near(a.gap, -2)); check('3 組は、同じ時刻に終わる', F.every((f) => near(f.T, 28)));
  rngPush(5); let R = rangeN(40).map(() => { let out = []; for (let r of [0, 1]) { let t = 2 * rnd(); for (let i = 0; i < 4; i++) { let s = t + 2 * rnd(), e = s + 0.5 + 3 * rnd(); out.push([r, s, e]); t = e; } } return flow05(out); }); rngPop(); check('同時 = 1 − 人待ち − ロボット待ち + 2 人とも待ち', R.concat(F).every((f) => near(f.both, 1 - f.idle[0] - f.idle[1] + f.none, 1e-9))); check('どの割合も 0〜1', R.every((f) => [f.both, f.none, ...f.idle].every((v) => v >= -1e-12 && v <= 1 + 1e-12))); check('同時の割合は、どちらの働いた割合もこえない', R.every((f) => f.both <= Math.min(1 - f.idle[0], 1 - f.idle[1]) + 1e-12));
  let late = TEAM05[1][1].map((b) => (b[0] ? [1, b[1] + 1, b[2] + 1] : b)), swap = flow05(TEAM05[1][1].map((b) => [1 - b[0], b[1], b[2]])); check('人とロボットを入れかえると、手待ちも入れかわる', near(swap.idle[0], F[1].idle[1]) && near(swap.idle[1], F[1].idle[0]) && near(swap.both, F[1].both)); check('同じ終わりでも、重なる組は同時が多く、間が短い', F[1].both > 0.3 && F[0].both < 0.01 && F[1].gap < 0 && F[0].gap > 0 && F[2].gap > F[0].gap); check('ロボットだけ遅らせると、人からロボットへの間がのびる', flow05(late).gaps[0] > F[1].gaps[0] + 0.99); reportSelfTest();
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
let bgWood = null;
function woodBg() {                      // 作業台：ブナの板を横に並べる（大きさが変わったときだけ描き直す）
  if (!bgWood || bgWood.width !== width || bgWood.height !== height) {
    if (bgWood) bgWood.remove(); bgWood = createGraphics(width, height); let c = bgWood.drawingContext, q = 7; const nx = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < height; y += 92) { c.fillStyle = css(mixCol([238, 222, 196], [230, 210, 180], nx())); c.fillRect(0, y, width, 92); c.strokeStyle = 'rgba(176,136,92,0.13)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { let h = y + 6 + nx() * 80, a = 2 + nx() * 5, p = nx() * 7; c.beginPath(); for (let x = 0; x <= width; x += 24) c.lineTo(x, h + a * Math.sin(x / 170 + p)); c.stroke(); } c.fillStyle = 'rgba(120,86,50,0.22)'; c.fillRect(0, y + 90.5, width, 1.5); }
  }
  image(bgWood, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（木のだぼ 2 本 = 人とロボット）と、操作の説明
  noStroke(); fill(...AKA); rect(28, 20, 10, 25, 4); fill(...TETSU); rect(40, 20, 10, 25, 4); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 60, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(90, 60, 30, 50); rect(x + 3, y + 4, w, h, 7); fill(...CHALK); rect(x, y, w, h, 7);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...CHALK); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...TETSU); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? AKA : TETSU)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 絵の道具：人・ロボット・板・矢印
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function wallBg(b, floorY) {             // 工房の壁と床。b = 窓、floorY = 床の高さ
  noStroke(); fill(246, 238, 222); rect(b[0], b[1], b[2], b[3]); stroke(228, 214, 190); strokeWeight(1); for (let x = b[0] + 46; x < b[0] + b[2]; x += 46) line(x, b[1], x, floorY); noStroke(); fill(...BUNA); rect(b[0], floorY, b[2], b[1] + b[3] - floorY); fill(...BUNAD, 120); rect(b[0], floorY, b[2], 3);
}
function elbowOf(x0, y0, x1, y1, a, bend) {   // 同じ長さ a の 2 本の腕で (x0, y0) と (x1, y1) をつなぐ、ひじの位置（bend = 曲がる向き ±1）
  let dx = x1 - x0, dy = y1 - y0, d = Math.max(1e-6, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, a * a - (d * d) / 4)); return [(x0 + x1) / 2 - (dy / d) * h * bend, (y0 + y1) / 2 + (dx / d) * h * bend];
}
function limb(x0, y0, x1, y1, a, bend, sw, col) { let e = elbowOf(x0, y0, x1, y1, a, bend); noFill(); stroke(...col); strokeWeight(sw); strokeJoin(ROUND); strokeCap(ROUND); beginShape(); vertex(x0, y0); vertex(e[0], e[1]); vertex(x1, y1); endShape(); return e; }
function personSide(x, y, s, hx, hy, dir, lean) {   // 人を横から。(x, y) = 足もと、s = 背の高さ、(hx, hy) = 手、dir = 向き ±1、lean = 前かがみ（ラジアン）
  lean = (lean || 0) * dir; let px = x, py = y - s * 0.47, sx = px + Math.sin(lean) * s * 0.33, sy = py - Math.cos(lean) * s * 0.33, qx = px + Math.sin(lean) * s * 0.46, qy = py - Math.cos(lean) * s * 0.46;
  stroke(92, 78, 72); strokeWeight(s * 0.075); strokeCap(ROUND); line(px, py, x - s * 0.06, y - 4); line(px, py, x + s * 0.06, y - 4); stroke(...AKA); strokeWeight(s * 0.15); line(px, py, sx, sy); noStroke(); fill(236, 196, 160); ellipse(qx, qy, s * 0.14, s * 0.15); fill(86, 62, 50); arc(qx, qy - s * 0.015, s * 0.155, s * 0.15, Math.PI, 2 * Math.PI);
  limb(sx, sy, hx, hy, Math.max(s * 0.2, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.055, AKAD); noStroke(); fill(236, 196, 160); ellipse(hx, hy, s * 0.065, s * 0.065);
}
function robotSide(x, y, s, hx, hy, dir, lit) {     // ロボットを横から：台・柱・2 本の腕・灯り。(x, y) = 床の上のまん中、dir = 腕の曲がる向き
  noStroke(); fill(...TETSUD); rect(x - s * 0.17, y - s * 0.12, s * 0.34, s * 0.12, s * 0.03); fill(...TETSU); rect(x - s * 0.075, y - s * 0.62, s * 0.15, s * 0.52, s * 0.03); let sx = x, sy = y - s * 0.6, e = limb(sx, sy, hx, hy, Math.max(s * 0.34, Math.hypot(hx - sx, hy - sy) / 2 + 0.5), dir, s * 0.07, TETSU);
  noStroke(); fill(...TETSUD); rect(x - s * 0.11, y - s * 0.76, s * 0.22, s * 0.17, s * 0.04); fill(...(lit === 0 ? [150, 160, 168] : OUDO)); ellipse(x + (hx > x ? 1 : -1) * s * 0.04, y - s * 0.675, s * 0.07, s * 0.07); fill(...TETSUL); for (let q of [[sx, sy], e]) ellipse(q[0], q[1], s * 0.05, s * 0.05); fill(...TETSUD); rect(hx - s * 0.045, hy - s * 0.03, s * 0.09, s * 0.06, 3);
}
function plank(x, y, w, h, col) {        // 1 枚の木の板（木目つき）
  noStroke(); fill(90, 60, 30, 40); rect(x + 2, y + 3, w, h, 3); fill(...(col || BUNA)); rect(x, y, w, h, 3); let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(140,98,56,0.32)'; c.lineWidth = 1; let v = w < h, L = v ? h : w, D = v ? w : h, n = Math.max(1, Math.round(D / 9)); for (let i = 0; i < n; i++) { let q = ((i + 0.5) / n) * D; c.beginPath(); for (let u = 0; u <= L; u += 10) { let a = q + 1.6 * Math.sin(u / 28 + i * 1.7); if (v) c.lineTo(x + a, y + u); else c.lineTo(x + u, y + a); } c.stroke(); } c.restore();
}
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || CHALK)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
}
function dashLine(x1, y1, x2, y2, col, sw, d) { let c = drawingContext; c.save(); c.setLineDash(d || [6, 6]); c.strokeStyle = css(col); c.lineWidth = sw || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore(); }
function arrowTo(x1, y1, x2, y2, col, sw, s) { let L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; let ux = (x2 - x1) / L, uy = (y2 - y1) / L; s = Math.min(s || 9, L); stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
// ---- 2 本の帯の時間表：bars = [[だれ 0 人 / 1 ロボット, 始め, 終わり, 名前], …]
function laneChart(x, y, w, h, T, bars, now, names) {   // T = 右はしの時刻（秒）、now = 今の時刻（なければ −1）
  let L = 58, W = w - L, bh = (h - 22) / 2; [names ? names[0] : '人', names ? names[1] : 'ロボット'].forEach((s, i) => { say(s, x, y + bh * (i + 0.5) + 5, i ? TETSUD : AKAD, 13); noStroke(); fill(238, 229, 212); rect(x + L, y + i * bh + 3, W, bh - 6, 4); });
  let gap = T <= 14 ? 2 : T <= 40 ? 5 : T <= 90 ? 10 : 20; for (let t = 0; t <= T + 1e-9; t += gap) { let X = x + L + (t / T) * W; stroke(...LINEC); strokeWeight(1); line(X, y, X, y + 2 * bh); say(String(t), X, y + 2 * bh + 15, DIMC, 12, CENTER); }
  for (let b of bars) { if (b[1] >= T) continue; let X = x + L + (b[1] / T) * W, Q = (Math.min(T, b[2]) - b[1]) / T * W; noStroke(); fill(...(b[4] || (b[0] ? TETSU : AKA))); rect(X, y + b[0] * bh + 5, Math.max(1.5, Q - 1), bh - 10, 3); if (b[3]) { textSize(12); if (textWidth(b[3]) < Q - 4) say(b[3], X + Q / 2, y + b[0] * bh + bh / 2 + 4, [255, 255, 255], 12, CENTER); } }
  if (now >= 0 && now <= T) { let X = x + L + (now / T) * W; stroke(...OUDOD); strokeWeight(2); line(X, y - 4, X, y + 2 * bh + 2); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKAD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
