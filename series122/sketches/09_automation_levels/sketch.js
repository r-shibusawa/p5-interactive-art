// ============================================
// 09 任せる段階 ─ 節のある板を見つけて切る、小さな製材の線。仕事を 4 つに分ける：集める・分析する・決める・実行する。それぞれ、どこまでロボットに任せる？
// たくさん任せるほど、いつもの仕事は速い。でも、ときどき見張りの目がくもる。そのとき、人が状況をわかっていないほど、気づくのも直すのもおそい。
// 「決める」「実行する」を任せたときのほうが、「集める」「分析する」を任せたときより、わかり具合が下がる ─ これは、この教材で決めた模型（本当の作業では、しくみの作り方で変わる）。
// 1〜4 見本　← → 段をえらぶ　↑↓ 任せる度合い　Z X くもりやすさ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const STAGE09 = ['集める', '分析する', '決める', '実行する'], HAND09 = [2, 2, 3, 4], FADE09 = [0.1, 0.15, 0.35, 0.3];   // ★ 人がする秒、全部任せたときに失うわかり具合
const SET09 = [['全部、人が', [0, 0, 0, 0]], ['集める・分析', [1, 1, 0, 0]], ['決めるまで', [1, 1, 1, 0]], ['全部、任せる', [1, 1, 1, 1]]], SAVE09 = 0.8, LOST09 = 12;   // ★ 任せると時間は 1 − 0.8 倍、わかっているときの立て直しの秒
const INK09 = [[120, 110, 100], [70, 120, 160], [96, 140, 80], [150, 60, 40]];
let lev09 = [0, 0, 0, 0], sel09 = 3, risk09 = 0.04, set09 = 0, clock09 = 0, turn09 = 0, line09 = null, tally09 = null, box09 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { risk09 = 0.04; sel09 = 3; clock09 = 0; turn09 = 0; pick09(0); }
function pick09(k) { set09 = k; lev09 = SET09[k][1].slice(); fresh09(); }
function fresh09() { seedRng(99); line09 = { t: 0, bad: 0, fogged: false, knot: rnd() }; tally09 = { boards: 0, time: 0, fogs: 0, lost: 0, full: 0, spent: 0 }; }

// ---- 模型
function usual09(a) { return sumOf(a.map((v, i) => HAND09[i] * (1 - SAVE09 * v))); }          // 板 1 枚の、いつもの時間
function aware09(a) { return 1 - sumOf(a.map((v, i) => FADE09[i] * v)); }                       // 人の状況のわかり具合（1 = 全部わかっている）
function rescue09(a) { return LOST09 / aware09(a); }                                              // くもったとき、気づいて立て直すまでの時間
function mean09(a, q) { return usual09(a) + q * rescue09(a); }                                    // 1 枚あたりの平均。q = 1 枚ごとに、くもる確からしさ
function bestSet09(q) { let b = 0; SET09.forEach((s, i) => { if (mean09(s[1], q) < mean09(SET09[b][1], q) - 1e-12) b = i; }); return b; }

function draw() {
  let dt = frameSec(); clock09 += dt; if (autoOn) { let k = Math.floor(clock09 / 9) % 4; if (k !== turn09) { turn09 = k; pick09(k); } }
  let L = line09, d = dt * 4; tally09.time += d; if (L.bad > 0) { L.bad -= d; tally09.lost += d; if (L.bad <= 0) { L.t = 0; tally09.full++; tally09.spent = tally09.time; } } else { L.t += d / usual09(lev09); if (L.t >= 1) { tally09.boards++; L.t = 0; L.knot = rnd(); if (rnd() < risk09) { L.bad = L.all = rescue09(lev09); tally09.fogs++; } else { tally09.full++; tally09.spent = tally09.time; } } }
  let h = height - 130, b = [30, 82, width * 0.63, h]; woodBg(); hudTitle('任せる段階', '1〜4 見本　← → 段をえらぶ　↑↓ 任せる度合い　Z X くもりやすさ　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene09(b)); side09(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('時間とわかり具合は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function scene09(b) {
  let [x, y, w, h] = b, L = line09, fog = L.bad > 0, by = y + h * 0.6, fy = y + h * 0.86, X = (i) => x + w * (0.135 + 0.243 * i); wallBg(b, fy); noStroke(); fill(92, 98, 106); rect(x, by, w, 14); for (let i = 0; i < w / 34 + 1; i++) { let ox = fog ? 0 : (clock09 * 40) % 34; fill(130, 138, 146); ellipse(x + i * 34 + ox - 17, by + 7, 10, 10); } fill(120, 100, 82); for (let i = 0; i < 5; i++) rect(x + w * (0.05 + 0.22 * i), by + 14, 10, fy - by - 14);
  let u = fog ? 0.24 : L.t, px = x + w * (0.02 + 0.86 * u), pw = w * 0.13, cut = u > 0.8; plank(px - pw / 2, by - 24, pw, 24, BUNA); noStroke(); fill(110, 70, 40); ellipse(px - pw * 0.3 + pw * 0.6 * L.knot, by - 12, 13, 11); if (u > 0.3) { noFill(); stroke(...TETSUD); strokeWeight(2.5); ellipse(px - pw * 0.3 + pw * 0.6 * L.knot, by - 12, 24, 22); } if (u > 0.6) dashLine(px - pw * 0.3 + pw * 0.6 * L.knot + 16, by - 32, px - pw * 0.3 + pw * 0.6 * L.knot + 16, by + 2, AKAD, 2.5, [5, 4]);
  box09 = []; STAGE09.forEach((s, i) => { let cx = X(i), a = lev09[i], act = !fog && u > i * 0.25 - 0.05 && u < i * 0.25 + 0.28, W = w * 0.2; box09.push([cx - W / 2, y + 44, W, h * 0.4]); noStroke(); fill(...CHALK, i === sel09 ? 255 : 190); rect(cx - W / 2, y + 44, W, h * 0.4, 9); if (i === sel09) { noFill(); stroke(...OUDO); strokeWeight(3.5); rect(cx - W / 2, y + 44, W, h * 0.4, 9); }
    say(s, cx, y + 68, INK, 16, CENTER); let hx = cx, hy = y + 44 + h * 0.4 - 48, q = act ? Math.sin(clock09 * 9) * 4 : 0; drawingContext.save(); drawingContext.globalAlpha = 0.18 + 0.82 * (1 - a); personMini09(cx - W * 0.24, hy, h * 0.21, q); drawingContext.globalAlpha = 0.18 + 0.82 * a; robotMini09(cx + W * 0.24, hy, h * 0.19, q); drawingContext.restore(); noStroke(); fill(...AKA); rect(cx - W * 0.42, hy + 10, W * 0.84, 10, 5); fill(...TETSU); if (a > 0.01) rect(cx + W * 0.42 - W * 0.84 * a, hy + 10, W * 0.84 * a, 10, 5); say('任せる ' + fmtN(a * 100, 0) + ' %', cx, hy + 38, a > 0.5 ? TETSUD : AKAD, 12, CENTER); stroke(...BUNAD); strokeWeight(3); line(cx, y + 44 + h * 0.4, cx, by - 40); noStroke(); });
  let cam = X(0); fill(...INK); rect(cam - 17, by - 58, 34, 22, 5); fill(...(fog ? [214, 214, 210] : [120, 190, 220])); ellipse(cam, by - 40, 18, 18); noFill(); stroke(150, 158, 166); strokeWeight(3); let sx = X(3), sa = !fog && cut ? clock09 * 20 : 0; noStroke(); push(); translate(sx, by - 44); rotate(sa); fill(170, 178, 186); for (let i = 0; i < 12; i++) triangle(24 * Math.cos(i * 0.524), 24 * Math.sin(i * 0.524), 18 * Math.cos(i * 0.524 + 0.4), 18 * Math.sin(i * 0.524 + 0.4), 18 * Math.cos(i * 0.524 - 0.3), 18 * Math.sin(i * 0.524 - 0.3)); ellipse(0, 0, 38, 38); fill(90, 98, 106); ellipse(0, 0, 10, 10); pop();
  if (fog) { noStroke(); fill(200, 196, 186, 150); for (let i = 0; i < 7; i++) ellipse(cam - 46 + i * 15 + 6 * Math.sin(clock09 * 2 + i), by - 34 + 12 * Math.cos(i * 2.1 + clock09), 44, 34); let p = 1 - L.bad / L.all; sayTag(p < 0.5 ? '目がくもった。気づくまで…' : '気づいた。立て直している', x + w / 2, by - 48, AKAD); hbar(x + w * 0.34, by + 34, w * 0.32, 12, p, AKA); }
  say('目がくもる = 木くずで見えなくなる故障', x + 16, y + h - 58, INK, 13); drawChips(SET09.map((s) => s[0]), set09, x + 14, y + h - 42);
}
function personMini09(x, y, s, q) { noStroke(); fill(...AKA); rect(x - s * 0.24, y - s * 0.6, s * 0.48, s * 0.6, s * 0.16); fill(236, 196, 160); ellipse(x, y - s * 0.8 + q * 0.4, s * 0.38, s * 0.4); fill(86, 62, 50); arc(x, y - s * 0.82 + q * 0.4, s * 0.42, s * 0.42, Math.PI, 2 * Math.PI); }
function robotMini09(x, y, s, q) { noStroke(); fill(...TETSU); rect(x - s * 0.26, y - s * 0.6, s * 0.52, s * 0.6, s * 0.08); fill(...TETSUD); rect(x - s * 0.3, y - s * 1.02 + q * 0.4, s * 0.6, s * 0.38, s * 0.08); fill(...OUDO); ellipse(x - s * 0.12, y - s * 0.83 + q * 0.4, s * 0.12, s * 0.12); ellipse(x + s * 0.12, y - s * 0.83 + q * 0.4, s * 0.12, s * 0.12); }
function side09(x, y, w, h) {
  sheet(x, y, w, h, '1 枚あたりの時間：いつも + くもったとき'); let g = { x: x + 44, y: y + 56, w: w - 62, h: h * 0.29, x0: 0, x1: 0.25, y0: 0, y1: 20 }, C = [AKA, [96, 140, 80], OUDO, TETSU], qs = rangeN(26).map((i) => i / 100); plotAxes(g, '1 枚ごとに、くもる確からしさ', '平均の時間（秒）', [0, 0.05, 0.1, 0.15, 0.2, 0.25], [0, 5, 10, 15, 20]); SET09.forEach((s, i) => drawCurve(g, qs.map((q) => mean09(s[1], q)).filter((v) => v <= 20), C[i], i === set09 ? 4.5 : 2, qs)); dashLine(gX(g, risk09), g.y, gX(g, risk09), g.y + g.h, DIMC, 1.5); noStroke(); fill(...INK); ellipse(gX(g, risk09), gY(g, mean09(lev09, risk09)), 13, 13);
  let yy = g.y + g.h + 50; SET09.forEach((s, i) => { let X = x + 18 + (i % 2) * (w / 2 - 6), Y = yy + Math.floor(i / 2) * 20; stroke(...C[i]); strokeWeight(3); line(X, Y - 4, X + 16, Y - 4); say(s[0], X + 22, Y, INK, 12); });
  yy += 52; [['いつもの時間', usual09(lev09), 11, TETSU, ' 秒'], ['人のわかり具合', aware09(lev09) * 100, 100, AKA, ' %'], ['立て直しの時間', rescue09(lev09), 120, OUDO, ' 秒']].forEach((r, i) => { let Y = yy + i * 26; say(r[0], x + 16, Y, INK, 13); hbar(x + 124, Y - 11, w - 200, 12, r[1] / r[2], r[3]); say(fmtN(r[1], r[2] > 50 ? 0 : 1) + r[4], x + w - 16, Y, INK, 13, RIGHT); });
  yy += 84; say(tally09.boards + ' 枚切った　くもり ' + tally09.fogs + ' 回　1 枚あたり ' + (tally09.full ? fmtN(tally09.spent / tally09.full, 1) : '—') + ' 秒', x + 16, yy, DIMC, 13); yy += 42; drawKnob('risk', x + 20, yy, w - 40, risk09, 0, 0.25, 'くもりやすさ', fmtN(risk09 * 100, 0) + ' %'); say('この条件でいちばん早い見本：' + SET09[bestSet09(risk09)][0], x + 16, yy + 32, INK, 14);
}
function edit09(i, v) { lev09[i] = clampv(Math.round(v * 4) / 4, 0, 1); set09 = SET09.findIndex((s) => s[1].every((q, k) => q === lev09[k])); fresh09(); }
function mousePressed() { let c = chipHit(); if (c >= 0) { pick09(c); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); return false; } let k = box09.findIndex((b) => inBox(mouseX, mouseY, b)); if (k >= 0) { sel09 = k; edit09(k, lev09[k] >= 1 ? 0 : lev09[k] + 0.25); autoOn = false; } return false; }
function mouseDragged() { if (knobHeld === 'risk') risk09 = Math.round(knobValue('risk') * 100) / 100; return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('automation-levels', restart09)) return false; if (key >= '1' && key <= '4') { pick09(+key - 1); autoOn = false; return false; }
  if (key === RIGHT_ARROW) sel09 = (sel09 + 1) % 4; else if (key === LEFT_ARROW) sel09 = (sel09 + 3) % 4; else if (key === UP_ARROW) edit09(sel09, lev09[sel09] + 0.25); else if (key === DOWN_ARROW) edit09(sel09, lev09[sel09] - 0.25); else if (key === 'x' || key === 'X') risk09 = Math.min(0.25, risk09 + 0.02); else if (key === 'z' || key === 'Z') risk09 = Math.max(0, risk09 - 0.02); else return false; autoOn = false; return false;
}

// やってみよう
// 1. くもりやすさを 0 にすると、いちばん早い見本は？ 少しずつ上げると、何 % で入れかわる？
// 2. 自分で 4 つの段を決めて、くもりやすさ 10 % で、どの見本よりも早くできる？
// 3. 時間のほかに、何をくらべたい？（切りまちがい、つかれ、腕前がおちること）
// 4. FADE09 は、作り方で変えられる。人の「わかり具合」をのこすには、画面に何を出す？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let G = []; for (let a = 0; a < 81; a++) G.push([a % 3, Math.floor(a / 3) % 3, Math.floor(a / 9) % 3, Math.floor(a / 27)].map((v) => v / 2)); let up = (a, i) => a.map((v, k) => (k === i ? v + 0.5 : v)); check('任せるほど、いつもの時間は短い', G.every((a) => rangeN(4).every((i) => a[i] >= 1 || usual09(up(a, i)) < usual09(a)))); check('わかり具合は、いつも 0 より大きく 1 以下', G.every((a) => aware09(a) > 0.05 && aware09(a) <= 1 + 1e-12));
  check('決める・実行するを任せるほど、立て直しは長くなる', G.every((a) => [2, 3].every((i) => a[i] >= 1 || rescue09(up(a, i)) > rescue09(a)))); check('同じだけ任せるなら、「決める」のほうが「集める」より立て直しにひびく', G.every((a) => a[0] >= 1 || a[2] >= 1 || rescue09(up(a, 2)) > rescue09(up(a, 0)))); check('くもらないなら、全部任せるのがいちばん早い', bestSet09(0) === 3 && G.every((a) => mean09(a, 0) >= mean09([1, 1, 1, 1], 0) - 1e-12)); check('くもりやすいと、いちばんよい見本が入れかわる', bestSet09(0.1) < 3 && bestSet09(0.25) < bestSet09(0.1));
  rngPush(9); let ok = SET09.every((s) => [0.04, 0.15].every((q) => { let t = 0, N = 30000; for (let i = 0; i < N; i++) t += usual09(s[1]) + (rnd() < q ? rescue09(s[1]) : 0); return Math.abs(t / N / mean09(s[1], q) - 1) < 0.05; })); rngPop(); check('3 万枚ためすと、計算した平均と合う', ok); reportSelfTest();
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
