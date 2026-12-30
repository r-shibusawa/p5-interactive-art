// ============================================
// 10 急に代わって ─ 木材おき場を走る自動の台車。先に倒れた丸太があると、人に「代わって」と知らせる。人が運転できるようになるまで、どれだけかかる？
// 知らせに気づく時間（毎回ばらつく）と、まわりの様子がわかってくる時間の合計。それまで何をしていたかで、出発点がちがう。
// わかり具合は 1 − (1 − はじめ)·e^(−t/τ) で上がり、85 % で「代われる」とする ─ この教材で決めた模型で、本当の車や機械の秒数ではない。
// 間に合わないときは、台車が自分で止まる。人が代われることだけを、安全の頼みにしない。
// 1〜3 それまでの過ごし方　← → 知らせの早さ　↑↓ 画面のわかりやすさ　P 予告　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const DOING10 = [['見守っていた', 0.7, 0.8], ['手仕事をしていた', 0.3, 1.5], ['休んでいた', 0.05, 2.5]];   // ★ [名前, はじめのわかり具合, 気づく時間のまん中（秒）]
const NEED10 = 0.85, WOB10 = 0.4, RUN10 = 2.4;   // ★ 代われるわかり具合、気づく時間のばらつき、台車の速さ（m/秒）
let kind10 = 0, lead10 = 5, tau10 = 3, hint10 = false, ride10 = null, log10 = [], clock10 = 0, turn10 = 0, wins10 = [0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { kind10 = 0; lead10 = 5; tau10 = 3; hint10 = false; clock10 = 0; turn10 = 0; seedRng(101); fresh10(); }
function fresh10() { log10 = []; wins10 = [0, 0]; next10(); }

// ---- 模型
function start10(k, hint) { let s = DOING10[k][1]; return hint ? Math.max(s, s + 0.7 * (0.75 - s)) : s; }   // 予告があると、少し前から様子を見はじめる
function know10(t, s0, tau) { return t <= 0 ? s0 : 1 - (1 - s0) * Math.exp(-t / tau); }   // 気づいてから t 秒後の、わかり具合
function learn10(s0, tau) { return tau * Math.log((1 - s0) / (1 - NEED10)); }               // 代われるまでの時間（気づいてから）
function odds10(A, k, tau, hint) { let r = A - learn10(start10(k, hint), tau); return r <= 0 ? 0 : normCdf(Math.log(r / DOING10[k][2]) / WOB10); }   // 知らせが A 秒前のとき、間に合う確からしさ
function notice10(k) { return DOING10[k][2] * Math.exp(WOB10 * randn()); }
function lead90x(k, tau, hint) { let a = 0, b = 60; for (let i = 0; i < 50; i++) { let m = (a + b) / 2; if (odds10(m, k, tau, hint) < 0.9) a = m; else b = m; } return (a + b) / 2; }   // 90 % が間に合う早さ
function next10() { let r = notice10(kind10), L = learn10(start10(kind10, hint10), tau10); ride10 = { t: -3, r, L, ok: r + L <= lead10, end: 0 }; }

function draw() {
  let dt = frameSec(); clock10 += dt; if (autoOn) { let k = Math.floor(clock10 / 11) % 6; if (k !== turn10) { turn10 = k; kind10 = k % 3; hint10 = k > 2; fresh10(); } }
  let q = ride10; q.t += dt * 1.5; if (q.t > lead10 + 3.2) { log10.push([q.r + q.L, q.ok]); if (log10.length > 14) log10.shift(); wins10[0] += q.ok; wins10[1]++; next10(); }
  let h = height - 130, b = [30, 82, width * 0.63, h]; woodBg(); hudTitle('急に代わって', '1〜3 それまでの過ごし方　← → 知らせの早さ　↑↓ 画面のわかりやすさ　P 予告　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene10(b)); side10(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('秒数は、この教材で決めた模型。本当の車や機械のものではない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function state10() { let q = ride10; return q.t < 0 ? 0 : q.t < q.r ? 1 : q.t < q.r + q.L ? 2 : 3; }
function scene10(b) {
  let [x, y, w, h] = b, q = ride10, k = w / 26, cy = y + h * 0.27, st = state10(), late = q.t >= lead10, log = x + w * 0.86, gone = Math.max(0, lead10 - q.t), cart = log - 1.6 * k - gone * RUN10 * k * (log - x - 5 * k) / Math.max(1, lead10 * RUN10 * k + 6 * k), swerve = q.ok && st === 3 ? smooth01((q.t - q.r - q.L) / Math.max(0.4, Math.min(2, lead10 - q.r - q.L + 0.5))) : 0; if (late) cart = q.ok ? log - 1.6 * k + (q.t - lead10) * RUN10 * k : log - 1.6 * k;
  noStroke(); fill(214, 196, 164); rect(x, y, w, h * 0.55); fill(196, 176, 142); rect(x, cy - h * 0.12, w, h * 0.24); let yy2 = cy - h * 0.055 * 2 * swerve * (late && cart > log + 2 * k ? 1 - smooth01((cart - log - 2 * k) / (3 * k)) : 1); stroke(...CHALK, 150); strokeWeight(2); drawingContext.setLineDash([12, 12]); line(x, cy + h * 0.02, x + w, cy + h * 0.02); drawingContext.setLineDash([]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { let X = x + w * (0.04 + 0.165 * i), Y = j ? cy + h * 0.15 : y + 10; for (let m = 0; m < 3; m++) { plank(X, Y + m * 17, w * 0.12, 15, [[206, 160, 108], [190, 144, 94], [214, 172, 122]][(i + m) % 3]); } }
  push(); translate(log, cy + h * 0.03); rotate(1.2); plank(-h * 0.075, -11, h * 0.15, 22, [150, 104, 64]); pop(); push(); translate(cart, yy2 + h * 0.025); rotate(-0.25 * Math.sin(Math.PI * swerve)); noStroke(); fill(90, 60, 30, 50); rect(-1.5 * k + 3, -h * 0.045 + 5, 2.6 * k, h * 0.09, 6); fill(...TETSUD); rect(-1.5 * k, -h * 0.045, 2.6 * k, h * 0.09, 6); for (let i = 0; i < 3; i++) plank(-1.35 * k, -h * 0.036 + i * h * 0.025, 1.7 * k, h * 0.021); fill(...(st === 0 ? [120, 190, 140] : st === 3 && q.ok ? AKA : OUDO)); ellipse(0.8 * k, 0, 13, 13); pop();
  sayTag(late && !q.ok ? '自分で止まった' : st === 0 ? '自動で走行中' : st === 3 && q.ok ? '人が運転' : '「代わって」', cart, yy2 - h * 0.04, late && !q.ok ? OUDOD : st === 3 && q.ok ? AKAD : TETSUD); if (st > 0 && !late) say('あと ' + fmtN(lead10 - q.t, 1) + ' 秒', log, cy - h * 0.09, AKAD, 15, CENTER);
  let fy = y + h * 0.985, sx = x + w * 0.62, sy = y + h * 0.6, sw = w * 0.34, sh = h * 0.27; wallBg([x, y + h * 0.55, w, h * 0.45], y + h * 0.93); noStroke(); fill(60, 66, 74); rect(sx - 8, sy - 8, sw + 16, sh + 16, 8); fill(226, 232, 232); rect(sx, sy, sw, sh, 4); let s0 = start10(kind10, hint10), kn = q.t < 0 ? DOING10[kind10][1] + (hint10 && q.t > -3 ? (s0 - DOING10[kind10][1]) * clampv((q.t + 3) / 3, 0, 1) : 0) : know10(q.t - q.r, s0, tau10);
  clipBox(sx, sy, sw, sh, 4, () => { noStroke(); fill(206, 188, 156); rect(sx, sy + sh * 0.3, sw, sh * 0.4); fill(...TETSU); rect(sx + sw * 0.16, sy + sh * 0.42, sw * 0.13, sh * 0.16, 3); push(); translate(sx + sw * 0.76, sy + sh * 0.5); rotate(1.2); fill(150, 104, 64); rect(-sh * 0.16, -6, sh * 0.32, 12, 3); pop(); arrowTo(sx + sw * 0.33, sy + sh * 0.5, sx + sw * 0.52, sy + sh * 0.5, OUDOD, 3, 10); arrowTo(sx + sw * 0.52, sy + sh * 0.5, sx + sw * 0.64, sy + sh * 0.37, OUDOD, 3, 10); rngPush(5); let n = 84, i = 0; for (let a = 0; a < 12; a++) for (let c = 0; c < 7; c++, i++) { let u = rnd(); if (u > (kn - 0.02) / 0.98) { noStroke(); fill(188, 180, 168, 245); rect(sx + (a / 12) * sw - 0.5, sy + (c / 7) * sh - 0.5, sw / 12 + 1, sh / 7 + 1); } } rngPop(); });
  say('人の頭の中の地図（わかり具合 ' + fmtN(kn * 100, 0) + ' %）', sx + sw / 2, sy + sh + 28, INK, 13, CENTER); let px = x + w * 0.4, tx = x + w * 0.52, ty = y + h * 0.8; noStroke(); fill(150, 112, 74); rect(tx - 40, ty, 80, 9); rect(tx - 4, ty, 8, y + h * 0.93 - ty); let near10 = st >= 2 || (st === 0 && kind10 === 0), wk = kind10 === 1 && !near10 ? Math.sin(clock10 * 7) * 8 : 0; if (st < 2 && kind10 > 0) { let ox = x + w * 0.24; if (kind10 === 1) { plank(ox + 20, ty, w * 0.1, 10, BUNAL); plank(ox + 32, ty - 22, w * 0.06, 22); personSide(ox - 8, y + h * 0.93, h * 0.29, ox + 44 + wk, ty - 26, 1, 0.2); } else { noStroke(); fill(...BUNAD); rect(ox - 34, y + h * 0.83, 70, 9, 3); rect(ox - 30, y + h * 0.83, 7, h * 0.1); rect(ox + 24, y + h * 0.83, 7, h * 0.1); personSide(ox - 6, y + h * 0.93, h * 0.29, ox + 22, y + h * 0.75 + 3 * Math.sin(clock10 * 2), 1, 0.05); fill(...CHALK); rect(ox + 17, y + h * 0.75 - 12 + 3 * Math.sin(clock10 * 2), 14, 14, 3); } } else personSide(px, y + h * 0.93, h * 0.29, tx - 14, ty - 8, 1, 0.12);
  if (st === 1) sayTag('！ 気づくまで…', x + w * (kind10 ? 0.24 : 0.4), y + h * 0.63, AKAD); if (st === 2) sayTag('どうなってる？', px, y + h * 0.63, OUDOD); if (st === 3 && q.ok) sayTag('わかった。代わる', px, y + h * 0.63, OKC); if (hint10 && q.t < 0) sayTag('予告：もうすぐ代わるかも', x + w * 0.2, y + h * 0.63, TETSUD); drawChips(DOING10.map((d) => d[0]), kind10, x + 14, y + h - 36);
}
function side10(x, y, w, h) {
  sheet(x, y, w, h, '知らせの早さと、間に合う割合'); let g = { x: x + 48, y: y + 56, w: w - 68, h: h * 0.3, x0: 0, x1: 16, y0: 0, y1: 1 }, As = rangeN(81).map((i) => i / 5), C = [TETSU, AKA, OUDO]; plotAxes(g, '何秒前に知らせるか', '間に合う割合', [0, 4, 8, 12, 16], [0, 0.5, 1]); DOING10.forEach((d, k) => drawCurve(g, As.map((A) => odds10(A, k, tau10, hint10)), C[k], k === kind10 ? 4.5 : 2, As)); let p = odds10(lead10, kind10, tau10, hint10); dashLine(gX(g, lead10), g.y, gX(g, lead10), g.y + g.h, DIMC, 1.5); noStroke(); fill(...INK); ellipse(gX(g, lead10), gY(g, p), 13, 13); legend(x + 18, g.y + g.h + 48, DOING10.map((d, k) => [C[k], d[0]])); let yy = g.y + g.h + 52;
  say('間に合う ' + fmtN(p * 100, 0) + ' %', x + w - 16, yy, INK, 15, RIGHT); say('10 回に 9 回なら ' + fmtN(lead90x(kind10, tau10, hint10), 1) + ' 秒前', x + w - 16, yy + 22, DIMC, 13, RIGHT); if (wins10[1]) say('ためした ' + wins10[1] + ' 回中 ' + wins10[0] + ' 回', x + w - 16, yy + 44, DIMC, 13, RIGHT);
  yy += 76; say('かかった時間（気づく + わかる）', x + 16, yy, INK, 13); let W = w - 36; noStroke(); fill(242, 234, 218); rect(x + 18, yy + 10, W, 34, 4); stroke(...DIMC); strokeWeight(2); line(x + 18 + (lead10 / 20) * W, yy + 6, x + 18 + (lead10 / 20) * W, yy + 48); log10.forEach((q, i) => { noStroke(); fill(...(q[1] ? OKC : AKA), 190); ellipse(x + 18 + clampv(q[0] / 20, 0, 1) * W, yy + 18 + ((i * 7) % 19), 10, 10); }); yy += 86;
  drawKnob('lead', x + 20, yy, w - 40, lead10, 1, 16, '知らせの早さ', fmtN(lead10, 1) + ' 秒前'); drawKnob('tau', x + 20, yy + 46, w - 40, tau10, 0.6, 6, 'わかるまでの遅さ τ（画面が良いと短い）', fmtN(tau10, 1) + ' 秒'); say('予告（P）：' + (hint10 ? 'あり　少し前から様子を見はじめる' : 'なし'), x + 16, yy + 80, hint10 ? TETSUD : DIMC, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { kind10 = c; fresh10(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'lead') { lead10 = Math.round(knobValue('lead') * 2) / 2; fresh10(); } if (knobHeld === 'tau') { tau10 = Math.round(knobValue('tau') * 5) / 5; fresh10(); } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('takeover', restart10)) return false; if (key >= '1' && key <= '3') kind10 = +key - 1; else if (key === 'p' || key === 'P') hint10 = !hint10; else if (key === RIGHT_ARROW) lead10 = Math.min(16, lead10 + 0.5); else if (key === LEFT_ARROW) lead10 = Math.max(1, lead10 - 0.5); else if (key === UP_ARROW) tau10 = Math.max(0.6, tau10 - 0.4); else if (key === DOWN_ARROW) tau10 = Math.min(6, tau10 + 0.4); else return false; fresh10(); autoOn = false; return false;
}

// やってみよう
// 1. 3（休んでいた）で、10 回に 9 回間に合うには、何秒前に知らせる？ 予告をつけると？
// 2. 知らせを早くするのと、画面をわかりやすくするのと、どちらが効く？
// 3. 早く知らせすぎると、まちがいの知らせもふえる。どこで折り合う？
// 4. 「間に合わないときは自分で止まる」がないと、だれのせいになる？ その考え方はおかしくない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let As = rangeN(60).map((i) => i * 0.3), K = [0, 1, 2]; check('知らせが早いほど、間に合う割合はふえる', K.every((k) => As.every((A, i) => !i || odds10(A, k, 3, false) >= odds10(As[i - 1], k, 3, false) - 1e-12))); check('割合は 0 から始まり、1 に近づく', K.every((k) => odds10(0, k, 3, false) === 0 && odds10(60, k, 3, false) > 0.999)); check('わかり具合は、ちょうど計算した時間に 85 % になる', K.every((k) => [1, 3, 5].every((t) => near(know10(learn10(DOING10[k][1], t), DOING10[k][1], t), NEED10, 1e-12))));
  rngPush(10); let ok = K.every((k) => [3, 6, 9].every((A) => { let n = 0, L = learn10(DOING10[k][1], 3); for (let i = 0; i < 8000; i++) n += notice10(k) + L <= A; return Math.abs(n / 8000 - odds10(A, k, 3, false)) < 0.025; })); rngPop(); check('8000 回のくじの割合が、式と合う', ok); check('画面がわかりやすいほど、間に合いやすい', K.every((k) => [4, 6, 8].every((A) => odds10(A, k, 2, false) >= odds10(A, k, 4, false)))); check('予告は、どの過ごし方でも悪くしない', K.every((k) => start10(k, true) >= start10(k, false) && As.every((A) => odds10(A, k, 3, true) >= odds10(A, k, 3, false) - 1e-12)));
  check('90 % の早さを式に戻すと 90 %', K.every((k) => near(odds10(lead90x(k, 3, false), k, 3, false), 0.9, 1e-6))); check('この模型では、離れているほど早い知らせがいる', lead90x(0, 3, false) < lead90x(1, 3, false) && lead90x(1, 3, false) < lead90x(2, 3, false)); reportSelfTest();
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
  stroke(...LINEC); strokeWeight(1); fill(247, 242, 230); rect(g.x, g.y, g.w, g.h, 6);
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
