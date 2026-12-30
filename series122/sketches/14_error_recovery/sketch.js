// ============================================
// 14 失敗したあと ─ 箱を組むロボットが失敗した。気づく → 知らせる → いっしょに直す。だれが、いつ直すと早い？
// ロボットは自分で k 回ためし、だめなら人に頼む。k は何回がよい？ 失敗の種類で、答えは変わる。
// 毎回同じだけ見こみがあるなら、答えは「すぐ頼む」か「ずっと自分で」のどちらか。まん中がいちばんよくなるのは、同じやり方をくり返すほど見こみが下がるとき。
// 気づくのがおそいと、その先の仕事もやり直しになる。秒数と見こみは、この教材で決めた模型。
// 1〜3 失敗の種類　← → 自分でためす回数 k　↑↓ 気づくまでの時間　B いちばん早い k　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（木工室：ブナの板、チョークの白、工房の赤 = 人、鉄の青 = ロボット、黄土 = 注意）
const BUNA = [224, 198, 160], BUNAL = [240, 224, 198], BUNAD = [176, 136, 92], CHALK = [252, 250, 243];   // 木の色（中・明・暗）と、白い板
const INK = [48, 38, 32], DIMC = [98, 82, 68], LINEC = [221, 208, 187];     // 文字、小さい文字、線
const AKA = [196, 66, 46], AKAD = [156, 40, 26], AKAL = [246, 214, 203];    // 工房の赤（人）
const TETSU = [58, 98, 138], TETSUD = [30, 66, 104], TETSUL = [206, 220, 232];   // 鉄の青（ロボット）
const OUDO = [220, 156, 44], OUDOD = [136, 86, 8], OKC = [30, 104, 70], BADC = [150, 20, 90];

const FAIL14 = [                         // ★ [名前, 1 回目の見こみ, くり返すたびの倍率, ロボットの 1 回の秒, 人が直す秒, ことば]
  ['だぼが落ちた', 0.8, 1, 3, 6, 'だぼを落としました'], ['穴がずれた', 0.55, 0.5, 4, 10, '穴が 2 mm ずれています'], ['板が割れた', 0, 1, 4, 14, '板が割れました。交換がいります']];
const TELL14 = 3, REDO14 = 0.8, MAXK14 = 6;   // ★ 頼んで、人が来て、様子がわかるまでの秒。気づくのが 1 秒おそいと、ふえるやり直しの秒
let kind14 = 0, tries14 = 0, late14 = 2, case14 = null, log14 = [], sum14 = [0, 0], clock14 = 0, turn14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { kind14 = 0; tries14 = 0; late14 = 2; clock14 = 0; turn14 = 0; seedRng(141); fresh14(); }
function fresh14() { log14 = []; sum14 = [0, 0]; case14 = next14(kind14, tries14, late14); case14.t = -1.2; }

// ---- 模型
function hope14(k, i) { return FAIL14[k][1] * Math.pow(FAIL14[k][2], i); }      // i 回目（0 から）の見こみ
function mean14(k, n, late) { let q = 1, s = late * (1 + REDO14); for (let i = 0; i < n; i++) { s += q * FAIL14[k][3]; q *= 1 - hope14(k, i); } return s + q * (TELL14 + FAIL14[k][4]); }   // n 回まで自分でためすときの、終わるまでの平均の秒
function left14(k, n) { let q = 1; for (let i = 0; i < n; i++) q *= 1 - hope14(k, i); return q; }      // 人に頼むことになる割合
function best14(k, late) { let b = 0; for (let n = 1; n <= MAXK14; n++) if (mean14(k, n, late) < mean14(k, b, late) - 1e-9) b = n; return b; }
function next14(k, n, late) {            // 1 回の失敗。場面を [種類, 始め, 終わり] で並べる
  let P = [['late', 0, late]], t = late, fixed = false; for (let i = 0; i < n && !fixed; i++) { fixed = rnd() < hope14(k, i); P.push([fixed ? 'try1' : 'try0', t, t + FAIL14[k][3]]); t += FAIL14[k][3]; } if (!fixed) { P.push(['tell', t, t + TELL14]); t += TELL14; P.push(['both', t, t + FAIL14[k][4]]); t += FAIL14[k][4]; } if (late > 0) { P.push(['redo', t, t + late * REDO14]); t += late * REDO14; } return { P, T: t, byRobot: fixed, t: 0 };
}

function draw() {
  let dt = frameSec(); clock14 += dt; if (autoOn) { let k = Math.floor(clock14 / 11) % 6; if (k !== turn14) { turn14 = k; kind14 = Math.floor(k / 2); tries14 = k % 2 ? best14(kind14, late14) : [0, 5, 3][kind14]; if (k % 2 && kind14 === 2) late14 = 0.5; else late14 = 2; fresh14(); } }
  let c = case14; c.t += dt * 3; if (c.t > c.T + 3) { log14.push([c.T, c.byRobot]); if (log14.length > 26) log14.shift(); sum14[0] += c.T; sum14[1]++; case14 = next14(kind14, tries14, late14); case14.t = -1.2; }
  let h = height - 130, b = [30, 82, width * 0.62, h]; woodBg(); hudTitle('失敗したあと', '1〜3 失敗の種類　← → 自分でためす回数 k　↑↓ 気づくまでの時間　B いちばん早い k　A 自動　R はじめから　S 画像を保存');
  clipBox(...b, 10, () => scene14(b)); side14(b[0] + b[2] + 20, 82, width - b[2] - 80, h); say('秒数と見こみは、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function box14(x, y, s, broken, u) {     // 組みかけの箱。broken = 失敗の種類（−1 = 直った）
  plank(x - s * 0.5, y - s * 0.1, s, s * 0.1); plank(x - s * 0.5, y - s * 0.6, s * 0.1, s * 0.5); let dy = broken === 1 ? -s * 0.07 : 0; push(); translate(x + s * 0.45, y - s * 0.35 + dy); if (broken === 1) rotate(0.13); plank(-s * 0.05, -s * 0.25, s * 0.1, s * 0.5); pop(); if (broken === 2) { stroke(110, 60, 34); strokeWeight(3); noFill(); beginShape(); vertex(x - s * 0.1, y - s * 0.1); vertex(x - s * 0.04, y - s * 0.06); vertex(x - s * 0.09, y - s * 0.03); vertex(x - s * 0.02, y); endShape(); }
  noStroke(); for (let i = 0; i < 2; i++) { let on = !(broken === 0 && i === 1), px = on ? x - s * 0.45 + i * s * 0.9 : x + s * 0.72, py = on ? y - s * 0.64 : y - 5; fill(...BUNAD); if (on) rect(px - 5, py - 6, 10, 14, 3); else rect(px - 8, py - 4, 17, 9, 4); }
}
function scene14(b) {
  let [x, y, w, h] = b, c = case14, F = FAIL14[kind14], now = c.t < 0 ? ['work'] : c.t >= c.T ? ['done'] : c.P.find((p) => c.t >= p[1] && c.t < p[2]) || ['done'], st = now[0], fy = y + h * 0.7, ty = y + h * 0.47, cx = x + w * 0.52, s = h * 0.24, u = now.length > 1 ? (c.t - now[1]) / (now[2] - now[1]) : 0; wallBg(b, fy); noStroke(); fill(150, 112, 74); rect(cx - w * 0.2, ty, 15, fy - ty); rect(cx + w * 0.2 - 15, ty, 15, fy - ty); plank(cx - w * 0.23, ty, w * 0.46, 15, BUNAL);
  let fixed = st === 'done' || st === 'redo' || st === 'work'; box14(cx, ty, s, fixed ? -1 : kind14, u); let wig = Math.sin(clock14 * 10) * 7, busyR = ['work', 'try0', 'try1', 'both', 'redo', 'late'].includes(st), hx = cx + s * 0.5 + (busyR ? 4 : 60), hy = ty - s * 0.62 + (busyR ? wig : -10), come = st === 'tell' ? smooth01(u) : st === 'both' ? 1 : st === 'done' && !c.byRobot ? 1 : 0, px = x + w * (0.12 + 0.13 * come);
  robotSide(x + w * 0.87, fy, h * 0.5, hx, hy, -1, st === 'late' ? 0 : 1); let hp = st === 'both' ? [cx - s * 0.5, ty - s * 0.45 - wig] : st === 'done' && come ? [px + w * 0.07, ty - s * 0.9] : [px + w * 0.09, ty + 20 + (come ? 0 : wig * 0.6)]; if (!come) plank(x + w * 0.16, ty + 26, w * 0.11, 10, BUNAL); personSide(px, fy, h * 0.46, hp[0], hp[1], 1, 0.1);
  let msgR = { late: '…（まだ気づいていない）', try0: 'もう一度やってみます', try1: 'もう一度やってみます', tell: F[5], both: 'ここをおさえます', redo: '先の仕事をやり直します', done: c.byRobot ? '自分で直せました' : 'ありがとう。直りました', work: '組み立て中' }[st]; sayTag(msgR, Math.min(x + w * 0.8, x + w - 120), y + h * 0.12, st === 'late' ? DIMC : TETSUD); if (st === 'tell' || st === 'both') sayTag(st === 'tell' ? 'どれどれ' : '左から打つね', px, y + h * 0.17, AKAD); if (st === 'try0' && u > 0.7) sayTag('だめだった', cx, ty - s * 0.8, OUDOD); if (st === 'late') { noStroke(); fill(...AKA, 90 + 60 * Math.sin(clock14 * 5)); ellipse(cx + (kind14 === 0 ? s * 0.72 : kind14 === 1 ? s * 0.45 : -s * 0.05), ty - (kind14 === 1 ? s * 0.4 : 6), 40, 40); }
  let L = x + 24, W = w - 48, Y = y + h * 0.78, Tm = Math.max(26, c.T + 1), C = { late: [150, 140, 128], try0: [140, 168, 196], try1: TETSU, tell: OUDO, both: [142, 86, 110], redo: [186, 168, 142] }, N = { late: '気づく前', try0: '失敗', try1: '直った', tell: '知らせる', both: 'いっしょに直す', redo: 'やり直し' }; noStroke(); fill(...CHALK, 225); rect(x + 12, Y - 14, w - 24, 62, 8); fill(238, 229, 212); rect(L, Y, W, 30, 4); c.P.forEach((p) => { if (c.t < p[1]) return; let X = L + (p[1] / Tm) * W, Q = ((Math.min(c.t, p[2]) - p[1]) / Tm) * W; noStroke(); fill(...C[p[0]]); rect(X, Y, Math.max(1, Q - 1), 30, 3); textSize(12); if (textWidth(N[p[0]]) < Q - 6) say(N[p[0]], X + Q / 2, Y + 20, [255, 255, 255], 12, CENTER); }); say('失敗してから ' + fmtN(clampv(c.t, 0, c.T), 0) + ' 秒', L + W, Y + 44, DIMC, 12, RIGHT); drawChips(FAIL14.map((f) => f[0]), kind14, x + 14, y + h - 40);
}
function side14(x, y, w, h) {
  sheet(x, y, w, h, '自分で k 回までためすと（平均の秒）'); let g = { x: x + 44, y: y + 56, w: w - 62, h: h * 0.29, x0: -0.6, x1: MAXK14 + 0.6, y0: 0, y1: 40 }, B = best14(kind14, late14); plotAxes(g, 'k', '秒', rangeN(MAXK14 + 1), [0, 10, 20, 30, 40]); rangeN(MAXK14 + 1).forEach((n) => { let v = mean14(kind14, n, late14), X = gX(g, n - 0.36), W = gX(g, n + 0.36) - X; noStroke(); fill(...(n === B ? OUDO : TETSUL)); rect(X, gY(g, v), W, g.y + g.h - gY(g, v), 3); if (n === tries14) { noFill(); stroke(...INK); strokeWeight(3); rect(X, gY(g, v), W, g.y + g.h - gY(g, v), 3); } say(fmtN(v, 1), X + W / 2, gY(g, v) - 6, INK, 12, CENTER); }); say('黄土 = いちばん早い　黒わく = 今の k', g.x, g.y + g.h + 34, DIMC, 12);
  let yy = g.y + g.h + 66; say('見こみ（1 回目、2 回目、…）', x + 16, yy, INK, 13); rangeN(5).forEach((i) => { let p = hope14(kind14, i), X = x + 18 + i * ((w - 36) / 5), W = (w - 36) / 5 - 6; noStroke(); fill(242, 234, 218); rect(X, yy + 10, W, 34, 4); fill(...TETSU, 190); rect(X, yy + 44 - 34 * p, W, 34 * p, 3); say(fmtN(p * 100, 0) + ' %', X + W / 2, yy + 32, p > 0.45 ? CHALK : INK, 12, CENTER); });
  yy += 74; say('人に頼むことになる割合', x + 16, yy, INK, 13); say(fmtN(left14(kind14, tries14) * 100, 0) + ' %', x + w - 16, yy, AKAD, 15, RIGHT); yy += 26; say('ここまで ' + sum14[1] + ' 回の平均', x + 16, yy, INK, 13); say(sum14[1] ? fmtN(sum14[0] / sum14[1], 1) + ' 秒' : '—', x + w - 16, yy, INK, 15, RIGHT); yy += 44; drawKnob('tries', x + 20, yy, w - 40, tries14, 0, MAXK14, '自分でためす回数 k', tries14 + ' 回'); drawKnob('late', x + 20, yy + 48, w - 40, late14, 0, 10, '気づくまでの時間', fmtN(late14, 1) + ' 秒');
}
function mousePressed() { let c = chipHit(); if (c >= 0) { kind14 = c; fresh14(); autoOn = false; return false; } if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'tries') { let v = Math.round(knobValue('tries')); if (v !== tries14) { tries14 = v; fresh14(); } } if (knobHeld === 'late') { late14 = Math.round(knobValue('late') * 2) / 2; fresh14(); } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('error-recovery', restart14)) return false; if (key >= '1' && key <= '3') kind14 = +key - 1; else if (key === 'b' || key === 'B') tries14 = best14(kind14, late14); else if (key === RIGHT_ARROW) tries14 = Math.min(MAXK14, tries14 + 1); else if (key === LEFT_ARROW) tries14 = Math.max(0, tries14 - 1); else if (key === UP_ARROW) late14 = Math.min(10, late14 + 0.5); else if (key === DOWN_ARROW) late14 = Math.max(0, late14 - 0.5); else return false; fresh14(); autoOn = false; return false;
}

// やってみよう
// 1. 3 つの失敗で、いちばん早い k はそれぞれ何回？ B の前に、見こみの棒を見て当てよう
// 2. 気づくまでの時間を長くすると、いちばん早い k は変わる？ 全体の時間は？
// 3. 平均では早くても、人を待たせないほうがよい場面、すぐ呼ばれると困る場面は？
// 4. FAIL14 の「ことば」を書きかえよう。「エラーです」だけだと、人は何がわからない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; rngPush(14); let sim = (k, n, late) => { let s = 0, N = 6000, r = 0; for (let i = 0; i < N; i++) { let c = next14(k, n, late); s += c.T; r += c.byRobot ? 0 : 1; } return [s / N, r / N]; }, ok = true, okL = true; for (let k = 0; k < 3; k++) for (let n of [0, 1, 2, 4, 6]) { let r = sim(k, n, 2); if (Math.abs(r[0] - mean14(k, n, 2)) > 0.45) ok = false; if (Math.abs(r[1] - left14(k, n)) > 0.035) okL = false; } rngPop(); check('6000 回ためした平均が、式の平均と合う', ok); check('人に頼む割合も、式と合う', okL);
  let flat = (p, tr, th) => rangeN(7).map((n) => { let q = 1, s = 0; for (let i = 0; i < n; i++) { s += q * tr; q *= 1 - p; } return s + q * (TELL14 + th); }); check('見こみが毎回同じなら、時間は k とともに、へりつづけるか、ふえつづける', [[0.8, 3, 6], [0.2, 4, 10], [0.5, 9, 6], [0.4, 3, 12]].every((q) => { let v = flat(...q), d = Math.sign(q[1] - q[0] * (TELL14 + q[2])); return v.every((e, i) => !i || Math.sign(e - v[i - 1]) === d); }));
  check('見こみが下がっていくと、まん中の k がいちばん早いことがある', best14(1, 2) > 0 && best14(1, 2) < MAXK14); check('直せない失敗は、すぐ頼むのがいちばん早い', best14(2, 2) === 0); check('気づくのがおそいと全体はのびるが、いちばん早い k は変わらない', [0, 1, 2].every((k) => best14(k, 0) === best14(k, 8) && near(mean14(k, 2, 8) - mean14(k, 2, 0), 8 * (1 + REDO14), 1e-9))); check('ためす回数がふえると、人に頼む割合はふえない', [0, 1, 2].every((k) => rangeN(6).every((n) => left14(k, n + 1) <= left14(k, n) + 1e-12))); reportSelfTest();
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
