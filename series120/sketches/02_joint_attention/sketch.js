// ============================================
// 02 いっしょに見る ─ 「同じ物を見ている」だけでは、まだ足りない。相手の目を追い、同じ物を見て、相手に目をもどして確かめる。そこで目が合って、はじめて「いっしょに見た」。
// ロボットの状態機械：1 相手を見る → 2 視線を追って物を見る → 3 相手に目をもどす →（目が合い、相手がうなずけば）共有。どの状態にも時間切れがあり、止まってしまうことはない。
// 相手（合成）は、物を見つけ、しばらく見つめ、ときどきロボットの顔を見る。違う物を見ていたら、首を横にふる。時間や割合は、この教材で決めた模型。
// ← → 見当のずれ　↑↓ 相手が目を上げる割合　C 確かめる・確かめない　N 別の種　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const DT02 = 0.05;                       // 1 歩の秒（決まった刻みの足し算。コマの速さによらない）
const STABLE02 = 0.45, SEE02 = 0.9, WAIT02 = 2.4, SHARE02 = 1.6, LOST02 = 4;   // ★ 視線が止まったとみなす秒、物を見る秒、目が合うのを待つ秒、共有を味わう秒、追うのをあきらめる秒
const STATE02 = ['相手を見る', '物を見る', '目をもどす', '共有できた'], THINGS02 = [[-0.72, 0], [-0.36, 1], [0.02, 2], [0.4, 3], [0.74, 1]];   // 物の横の場所と形
let err02, up02, ask02, seed02, w02, bank02, film02, acc02, stat02;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { err02 = 0.12; up02 = 0.8; ask02 = true; seed02 = 1; fresh02(); }
function fresh02() { w02 = newWorld02(seed02, err02, up02, ask02); film02 = []; bank02 = 0; stat02 = null; }

function newWorld02(seed, err, up, ask) { rngPush(seed * 53 + 7); let w = { err, up, ask, t: 0, bot: 0, at: 0, still: 0, goal: -1, not: [], p: { look: 0, until: 1.5, head: 0, face: false, sign: 0, thing: 0 }, log: [], shared: 0, thought: 0, wrong: 0, ev: [] }; pickThing02(w); w.rng = rngState; rngPop(); return w; }
function pickThing02(w) { let old = w.p.thing; w.p.thing = rndInt(THINGS02.length); if (w.p.thing === old) w.p.thing = (old + 1) % THINGS02.length; w.p.face = false; w.p.sign = 0; w.p.until = w.t + rndRange(3.5, 6); w.not = []; }
function to02(w, s) { w.bot = s; w.at = w.t; w.still = 0; w.log.push([w.t, s, w.goal, w.p.thing]); if (w.log.length > 600) w.log.shift(); }
function tick02(w) {                     // 1 歩すすめる
  rngPush(w.rng); w.t += DT02; let p = w.p, inS = w.t - w.at;
  // 相手：ロボットが目をもどしてきたら、up の割合で目を上げる。合っていればうなずき、違っていれば首をふる
  if (w.bot === 2 && !p.face && !p.asked && inS > 0.35) { p.asked = true; if (rnd() < w.up) { p.face = true; p.sign = w.goal === p.thing ? 1 : -1; p.until = Math.max(p.until, w.t + 1.6); } }
  if (w.bot !== 2) p.asked = false; if (w.bot < 2 && p.face && inS > 0.2) { p.face = false; p.sign = 0; } if (w.t > p.until && w.bot !== 3 && !p.face) { pickThing02(w); }
  // ロボット
  if (w.bot === 0) {                     // 相手の視線が同じ物の上に止まるのを待つ
    w.still = p.face ? 0 : w.still + DT02; if (w.still > STABLE02) { let seen = THINGS02[p.thing][0] + w.err * randn(), best = -1, d = 9; THINGS02.forEach((o, i) => { if (!w.not.includes(i) && Math.abs(o[0] - seen) < d) { d = Math.abs(o[0] - seen); best = i; } }); w.goal = best; to02(w, 1); } else if (inS > LOST02) to02(w, 0);
  } else if (w.bot === 1) { if (inS > SEE02) { w.thought++; if (w.goal !== p.thing) w.wrong++; if (w.ask) to02(w, 2); else to02(w, 0); } }
  else if (w.bot === 2) { if (p.face && inS > 0.8) { if (p.sign > 0) { w.shared++; to02(w, 3); } else { if (w.not.length < THINGS02.length - 1) w.not.push(w.goal); else w.not = []; to02(w, 0); } } else if (inS > WAIT02) to02(w, 0); }
  else if (inS > SHARE02) { pickThing02(w); to02(w, 0); }
  w.rng = rngState; rngPop();
}
function survey02(err, up, ask) { let n = 0, g = 0, sh = 0, T = 0; for (let s = 1; s <= 4; s++) { let w = newWorld02(s, err, up, ask); for (let i = 0; i < 3000; i++) tick02(w); n += w.thought; g += w.wrong; sh += w.shared; T += w.t; } return { wrong: g / Math.max(1, n), per: (60 * sh) / T, seen: (60 * n) / T }; }   // たくさん走らせて数える

function draw() {
  bank02 = Math.min(0.2, bank02 + frameSec()); while (bank02 >= DT02) { bank02 -= DT02; tick02(w02); film02.push([w02.t, w02.bot, w02.p.face, w02.goal === w02.p.thing]); if (film02.length > 320) film02.shift(); }
  if (!stat02) stat02 = [survey02(err02, up02, false), survey02(err02, up02, true)]; if (autoOn && w02.t > 40) { seed02++; fresh02(); }
  printBg(); hudTitle('いっしょに見る', '← → 見当のずれ　↑↓ 相手が目を上げる割合　C 確かめる・確かめない　N 別の種　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.6), H = height - 124; stage02(30, 84, W, H * 0.72); film02box(30, 84 + H * 0.72 + 14, W, H * 0.28 - 14); board02(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
let gaze02 = { bx: 0, by: 0, px: 0, py: 0 };
function stage02(x, y, w, h) {
  theater(x, y, w, h); let s = h * 0.62, fy = y + h * 0.86, rx = x + w * 0.2, px = x + w * 0.8, tx = (i) => x + w * (0.5 + 0.21 * THINGS02[i][0]), ty = y + h * 0.7, p = w02.p, cols = [SPOT, ROSE, SORA, [240, 226, 190], PLUM], sh = w02.bot === 3;
  noStroke(); fill(96, 58, 56); rect(x + w * 0.31, ty + 20, w * 0.38, 16, 5); rect(x + w * 0.34, ty + 36, 12, h * 0.17); rect(x + w * 0.66 - 12, ty + 36, 12, h * 0.17);
  THINGS02.forEach((o, i) => { if (sh && i === p.thing) glow(tx(i), ty, 54, SPOT, 0.8); toy(o[1], tx(i), ty, 16, cols[i]); });
  let vec = (hx, hy, i) => { let d = Math.hypot(tx(i) - hx, ty - hy); return [(tx(i) - hx) / d, (ty - hy) / d]; }, hy = fy - s * 0.77, ez = 1 - Math.exp(-frameSec() * 9), b = w02.bot === 1 ? vec(rx, hy, w02.goal) : [0.95, 0], q = p.face ? [-0.95, 0] : vec(px, hy, p.thing); gaze02.bx += (b[0] - gaze02.bx) * ez; gaze02.by += (b[1] - gaze02.by) * ez; gaze02.px += (q[0] - gaze02.px) * ez; gaze02.py += (q[1] - gaze02.py) * ez;
  let ray = (hx, i, face, ox, col) => { drawingContext.setLineDash([8, 8]); stroke(...col, 220); strokeWeight(2.5); if (face) line(hx + (ox > hx ? 1 : -1) * s * 0.24, hy, ox - (ox > hx ? 1 : -1) * s * 0.24, hy); else line(hx + (tx(i) - hx) * 0.24, hy + (ty - hy) * 0.24, tx(i), ty - 20); drawingContext.setLineDash([]); };
  ray(px, p.thing, p.face, rx, SPOT); ray(rx, w02.goal, w02.bot !== 1, px, MINT); let wob = Math.sin(w02.t * 7);
  puppet(rx, fy, s, { bot: true, look: [gaze02.bx, gaze02.by], turn: gaze02.bx * 0.7, nod: sh ? Math.max(0, wob) : gaze02.by * 0.4, lamp: sh ? 1 : 0.2, lampCol: sh ? SPOT : MINT }); puppet(px, fy, s, { look: [gaze02.px, gaze02.py], turn: p.sign < 0 && p.face ? wob * 0.8 : gaze02.px * 0.7, nod: p.sign > 0 && p.face ? Math.max(0, wob) : gaze02.py * 0.4 });
  let bw = w * 0.17; for (let i = 0; i < 4; i++) { let X = x + w * 0.5 + (i - 2) * (bw + 6) + 3, on = w02.bot === i; noStroke(); fill(...(on ? (i === 3 ? SPOT : MINT) : [96, 58, 96])); rect(X, y + 40, bw, 32, 16); sayFit((i < 3 ? i + 1 + ' ' : '★ ') + STATE02[i], X + bw / 2, y + 61, bw - 12, on ? INK : IVO, 14, CENTER); }
  if (!w02.ask) say('確かめない設定：3 と ★ には進まない', x + w / 2, y + 94, SPOT, 13, CENTER);
}
function film02box(x, y, w, h) {
  sheet(x, y, w, h, 'この 16 秒'); let X = x + 100, W = w - 120, y0 = y + 38, rh = (h - 62) / 4, cols = [[190, 176, 190], SORA, MINT, SPOT]; STATE02.forEach((n, i) => { say(n, x + 16, y0 + rh * (i + 0.7), DIMC, 12); noStroke(); fill(240, 230, 218); rect(X, y0 + rh * i + 2, W, rh - 4, 3); });
  let u = W / 320; film02.forEach((f, i) => { noStroke(); fill(...cols[f[1]]); rect(X + i * u, y0 + rh * f[1] + 2, u + 0.6, rh - 4); if (f[1] === 1 && !f[3]) { fill(...ROSE); rect(X + i * u, y0 + rh * f[1] + 2, u + 0.6, rh - 4); } if (f[2]) { fill(...SPOTD); rect(X + i * u, y0 + rh * 4 + 3, u + 0.6, 4); } });
  say('茶の線：相手がロボットを見ている　ばら色：違う物を見ている', x + w - 16, y + 25, DIMC, 12, RIGHT);
}
function board02(x, y, w, h) {
  sheet(x, y, w, h, 'この回の記録'); let X = x + 16, R = x + w - 16, row = (n, v, k, c) => { say(n, X, y + 54 + k * 26, DIMC, 14); say(v, R, y + 54 + k * 26, c || INK, 15, RIGHT); };
  row('見た（物を見おわった）', w02.thought + ' 回', 0); row('そのうち、違う物', w02.wrong + ' 回', 1, ROSED); row('共有できた（★）', w02.shared + ' 回', 2, MINTD); row('ずれ', fmtN(err02) + '（物の間は 0.36）', 3); row('相手が目を上げる割合', Math.round(up02 * 100) + ' %', 4);
  let y1 = y + 206; say('同じ設定で 10 分ずつ走らせると', X, y1, INK, 15); if (stat02) [['確かめない', stat02[0]], ['確かめる', stat02[1]]].forEach(([n, r], i) => {
    let Y = y1 + 22 + i * 108; noStroke(); fill(...(w02.ask === (i === 1) ? [255, 253, 246] : [243, 234, 222])); rect(X - 4, Y, w - 24, 98, 8); say(n, X + 8, Y + 24, INK, 15); say('見た回数のうち、違う物', X + 8, Y + 48, DIMC, 13); hbar(X + 8, Y + 56, w - 110, 9, r.wrong, ROSE); say(Math.round(r.wrong * 100) + ' %', R - 6, Y + 65, INK, 14, RIGHT); say(i ? '違うと気づいて、見直せる。★ は 1 分に ' + fmtN(r.per, 1) + ' 回' : '違っていても、気づかない', X + 8, Y + 86, i ? MINTD : ROSED, 13);
  });
  let y2 = y1 + 254; if (y2 < y + h - 70) sayBox('「見た」と思った物が違っていても、確かめなければ、ロボットは知らないまま。目をもどすと、うなずきか、首ふりが返ってくる。相手が目を上げてくれないときは、時間切れで 1 にもどる。', X, y2, w - 32, DIMC, 14);
  if (h - (y2 - y) > 180) {              // 状態の図：1 → 2 → 3 → ★
    let cy = y + h - 58, st = (w - 32) / 4, cx = (i) => X + st * (i + 0.5), link = (a, b, up, c) => { let m = (cx(a) + cx(b)) / 2, d = Math.abs(cx(a) - cx(b)), e = cx(b); noFill(); stroke(...c); strokeWeight(2); arc(m, cy + (up ? -16 : 16), d, up ? 30 : 34, up ? PI : 0, up ? TWO_PI : PI); noStroke(); fill(...c); triangle(e, cy + (up ? -14 : 14), e - 5, cy + (up ? -23 : 23), e + 5, cy + (up ? -23 : 23)); };
    link(0, 1, true, MINTD); link(1, 2, true, MINTD); link(2, 3, true, MINTD); link(2, 0, false, ROSE); say('時間切れ・首ふり', cx(1), cy + 48, ROSED, 12, CENTER);
    for (let i = 0; i < 4; i++) { let on = w02.bot === i; noStroke(); fill(...(on ? (i === 3 ? SPOT : MINT) : [238, 226, 214])); rect(cx(i) - 15, cy - 14, 30, 28, 14); say(i < 3 ? i + 1 + '' : '★', cx(i), cy + 6, INK, 15, CENTER); }
  }
}
function keyPressed() {
  if (commonKey('joint-attention', restart02)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) err02 = clampv(Math.round((err02 + (key === RIGHT_ARROW ? 0.04 : -0.04)) * 100) / 100, 0, 0.6); else if (key === UP_ARROW || key === DOWN_ARROW) up02 = clampv(Math.round((up02 + (key === UP_ARROW ? 0.1 : -0.1)) * 10) / 10, 0, 1); else if (key === 'c' || key === 'C') ask02 = !ask02; else if (key === 'n' || key === 'N') seed02++; else return false;
  autoOn = false; fresh02(); return false;
}

// やってみよう
// 1. → でずれを大きくして、ばら色（違う物を見ている）のあと、ロボットがどう見直すかを追おう
// 2. ↓ で「目を上げる割合」を 0 にすると、★ は出る？　ロボットは止まってしまう？
// 3. C で確かめるのをやめると、見た回数はふえる。では、何が失われる？
// 4. ★ WAIT02（待つ秒）を 0.5 にすると、共有の回数はどうなる？　長すぎると、どんな感じ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let path = true, right = true, stuck = true, made = true, none = 0, cyc = true, MAXS = [LOST02, SEE02, WAIT02, SHARE02];
  for (let s = 1; s <= 12; s++) for (let [e, u] of [[0, 1], [0.15, 0.8], [0.4, 0.5], [0.2, 0]]) {
    let w = newWorld02(s, e, u, true), prev = 0, since = 0, goal = -1; for (let i = 0; i < 1600; i++) { let old = w.bot, at = w.at; tick02(w); if (w.t - at > MAXS[old] + 2.1 * DT02 && w.bot === old && w.at === at) stuck = false; } let L = w.log;
    for (let i = 0; i < L.length; i++) if (L[i][1] === 3) { if (i < 2 || L[i - 1][1] !== 2 || L[i - 2][1] !== 1) path = false; if (L[i][2] !== L[i][3]) right = false; } if (u > 0 && !w.shared) made = false; if (u === 0) { none += w.shared; if (w.log.length < 10) cyc = false; }
  }
  check('「共有」の前には、かならず「物を見る → 目をもどす」がある', path); check('「共有」のとき、2 人はかならず同じ物を見ている', right); check('どの状態も、時間切れより長く続かない（48 通り × 80 秒）', stuck); check('相手が目を上げてくれるなら、かならず共有にたどり着く', made); check('相手が 1 度も目を上げなければ共有は 0 回、それでも動きつづける', none === 0 && cyc);
  let off = newWorld02(2, 0.3, 1, false); for (let i = 0; i < 2000; i++) tick02(off); check('確かめない設定では、★ は出ず、違う物を見ても気づかない', off.shared === 0 && off.wrong > 3 && !off.log.some((v) => v[1] >= 2)); let z = newWorld02(3, 0, 0.8, true); for (let i = 0; i < 3000; i++) tick02(z); let picks = z.log.filter((v) => v[1] === 1); check('ずれが 0 なら、追って選んだ物は、いつも相手の見ている物', picks.length > 10 && picks.every((v) => v[2] === v[3]));
  let A = newWorld02(5, 0.2, 0.8, true), B = newWorld02(5, 0.2, 0.8, true); for (let i = 0; i < 900; i++) tick02(A); rnd(); for (let i = 0; i < 900; i++) tick02(B); check('同じ種なら、同じ記録になる', intHash(A.log) === intHash(B.log)); reportSelfTest();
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
let bgPrint = null;
function printBg() {                    // うしろの幕：たてのひだ（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); drapes(bgPrint.drawingContext, 0, 0, width, height, VELVD, [54, 26, 56], 46);
  }
  image(bgPrint, 0, 0);
}
function drapes(c, x, y, w, h, dark, lite, fold) {   // 幕のひだ：こい色とうすい色を、なめらかにくり返す
  let g = c.createLinearGradient(x, 0, x + w, 0), n = Math.max(2, Math.round(w / fold)); for (let i = 0; i <= n * 4; i++) g.addColorStop(i / (n * 4), css(mixCol(dark, lite, 0.5 + 0.5 * Math.sin((i * Math.PI) / 2 + 0.6))));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...SPOT); rect(0, 16, 14, 30, 0, 6, 6, 0); textWrap(CHAR); fill(...IVO); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(214, 194, 208); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(20, 6, 24, 110); rect(x + 3, y + 5, w, h, 10); fill(...KAMI); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
// ---- 絵の道具：舞台、人形（人とロボット）、ふきだし、上から見た頭
let theaterG = null;
function theater(x, y, w, h, floorAt) {  // 小さな舞台：うしろの壁、木の床、両わきの幕、上のかざり幕。floorAt = 床の線の高さ（0〜1）
  w = Math.round(w); h = Math.round(h); floorAt = floorAt || 0.74;
  if (!theaterG || theaterG.width !== w || theaterG.height !== h) {
    if (theaterG) theaterG.remove(); theaterG = createGraphics(w, h); let c = theaterG.drawingContext, f = h * floorAt;
    c.beginPath(); c.roundRect(0, 0, w, h, 12); c.clip(); let g = c.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, w * 0.62); g.addColorStop(0, 'rgb(142,92,132)'); g.addColorStop(1, 'rgb(76,40,78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, f, 0, h); g.addColorStop(0, 'rgb(138,92,70)'); g.addColorStop(1, 'rgb(182,128,90)'); c.fillStyle = g; c.fillRect(0, f, w, h - f);
    c.strokeStyle = 'rgba(80,40,40,0.35)'; c.lineWidth = 1.5; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(w / 2 + (i * w) / 22, f); c.lineTo(w / 2 + (i * w) / 11, h); c.stroke(); }
    g = c.createRadialGradient(w / 2, f + (h - f) * 0.5, 10, w / 2, f + (h - f) * 0.5, w * 0.42); g.addColorStop(0, 'rgba(255,220,150,0.38)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    let cw = Math.min(46, w * 0.07); drapes(c, 0, 0, cw, h, [96, 30, 62], [154, 58, 92], 18); drapes(c, w - cw, 0, cw, h, [96, 30, 62], [154, 58, 92], 18);
    let n = Math.round(w / 74), d = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? 'rgb(150,54,88)' : 'rgb(132,44,78)'; c.beginPath(); c.moveTo(i * d, 0); c.lineTo((i + 1) * d, 0); c.quadraticCurveTo((i + 0.5) * d, 44, i * d, 0); c.fill(); c.strokeStyle = 'rgb(236,190,104)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * d, 1); c.quadraticCurveTo((i + 0.5) * d, 44, (i + 1) * d, 1); c.stroke(); }
  }
  image(theaterG, x, y);
}
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function glow(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); c.restore(); }   // やわらかい光
function limb(x, y, a1, a2, len, col, sw) {   // うで：肩 (x, y) から 2 本の棒。角度は画面の向き（0 = 右、π/2 = 下）。手の場所を返す
  let ex = x + len * Math.cos(a1), ey = y + len * Math.sin(a1), hx = ex + len * Math.cos(a2), hy = ey + len * Math.sin(a2); noFill(); stroke(...col); strokeWeight(sw); line(x, y, ex, ey); line(ex, ey, hx, hy); return [hx, hy];
}
function puppet(x, y, s, o) {            // 人形。(x, y) = 足もと、s = 高さ。o = { bot: ロボットか, look: 目 [−1〜1, −1〜1], turn: 首の左右 −1〜1, nod: 首の上下 −1〜1, armL, armR: [上うで, 前うで] の角度, talk: 口 0〜1, lamp: 光 0〜1, finger: 指を出す手 'L'・'R', col: 服の色, noArms: うでを描かない }
  o = o || {}; let bot = !!o.bot, look = o.look || [0, 0], turn = clampv(o.turn || 0, -1, 1), nod = clampv(o.nod || 0, -1, 1), col = o.col || (bot ? MINT : SPOT), skin = bot ? [234, 240, 232] : [250, 226, 178], dk = mixCol(col, INK, 0.45);
  let hw = s * 0.19, hy = y - s * 0.77 + nod * s * 0.02, hx = x + turn * s * 0.025, sy = y - s * 0.52, sw = s * 0.052;
  noStroke(); fill(30, 10, 30, 60); ellipse(x, y, s * 0.52, s * 0.07);
  let aL = o.armL || [2.2, 1.75], aR = o.armR || [0.94, 1.39], hands = [];
  let arm = (i) => { if (o.noArms) { hands[i] = [x, sy]; return; } let a = i ? aR : aL, h = limb(x + (i ? 1 : -1) * s * 0.1, sy, a[0], a[1], s * 0.17, dk, sw); hands[i] = h; noStroke(); fill(...skin); ellipse(h[0], h[1], s * 0.085, s * 0.085); if (o.finger === (i ? 'R' : 'L')) { stroke(...skin); strokeWeight(s * 0.026); line(h[0], h[1], h[0] + s * 0.085 * Math.cos(a[1]), h[1] + s * 0.085 * Math.sin(a[1])); } };
  let front = [aL, aR].map((a) => Math.sin(a[0]) + Math.sin(a[1]) < 0.9); front.forEach((f, i) => { if (!f) arm(i); });   // 上げた手は、体より手前に描く
  noStroke(); fill(...col); beginShape(); vertex(x - s * 0.1, y - s * 0.57); vertex(x + s * 0.1, y - s * 0.57); vertex(x + s * 0.21, y - s * 0.03); for (let i = 0; i <= 10; i++) vertex(x + s * (0.21 - 0.042 * i), y - s * (i % 2 ? 0 : 0.03)); vertex(x - s * 0.21, y - s * 0.03); endShape(CLOSE);
  fill(...mixCol(col, KAMI, 0.75)); for (let i = -2; i <= 2; i++) ellipse(x + i * s * 0.045, y - s * 0.555, s * 0.06, s * 0.06); fill(...dk); ellipse(x, y - s * 0.4, s * 0.026, s * 0.026); ellipse(x, y - s * 0.3, s * 0.026, s * 0.026);
  if (bot) { stroke(...dk); strokeWeight(s * 0.014); line(hx, hy - s * 0.15, hx, hy - s * 0.215); if (o.lamp) glow(hx, hy - s * 0.23, s * 0.16, o.lampCol || SPOT, 0.75 * o.lamp); noStroke(); fill(...mixCol([120, 96, 116], o.lampCol || SPOT, o.lamp || 0)); ellipse(hx, hy - s * 0.23, s * 0.055, s * 0.055); fill(...dk); rect(hx - hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); rect(hx + hw - s * 0.025, hy - s * 0.05, s * 0.05, s * 0.1, 3); fill(...skin); rect(hx - hw, hy - s * 0.155, hw * 2, s * 0.31, s * 0.09); }
  else { noStroke(); fill(...mixCol(col, INK, 0.62)); ellipse(hx, hy - s * 0.02, hw * 2.16, s * 0.37); fill(...skin); ellipse(hx + turn * s * 0.012, hy + s * 0.022, hw * 1.9, s * 0.305); }
  let fx = hx + turn * s * 0.075, fy = hy + nod * s * 0.045, eyes = [];
  for (let k of [-1, 1]) { let ex = fx + k * s * 0.075 * (1 - 0.18 * Math.abs(turn)), ey = fy - s * 0.012, er = s * 0.052; noStroke(); fill(255); stroke(...dk); strokeWeight(Math.max(1, s * 0.008)); ellipse(ex, ey, er * 2, er * 2.1); noStroke(); fill(...INK); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5, ey + clampv(look[1], -1, 1) * er * 0.5, er * 1.05, er * 1.05); fill(255); ellipse(ex + clampv(look[0], -1, 1) * er * 0.5 - er * 0.18, ey + clampv(look[1], -1, 1) * er * 0.5 - er * 0.2, er * 0.3, er * 0.3); eyes.push([ex, ey]); }
  let t = clampv(o.talk || 0, 0, 1); noStroke(); if (bot) { for (let k = -2; k <= 2; k++) { fill(...mixCol([190, 196, 190], MINTD, t * (1 - Math.abs(k) * 0.2))); rect(fx + k * s * 0.024 - s * 0.008, fy + s * 0.082 - s * 0.012 - t * s * 0.014 * (2 - Math.abs(k)), s * 0.016, s * 0.024 + t * s * 0.028 * (2 - Math.abs(k)), 2); } }
  else { fill(...ROSED); ellipse(fx, fy + s * 0.092, s * 0.06, s * (0.014 + 0.05 * t)); fill(...ROSE, 90); ellipse(fx - s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); ellipse(fx + s * 0.115, fy + s * 0.06, s * 0.05, s * 0.034); }
  front.forEach((f, i) => { if (f) arm(i); });
  return { eye: [(eyes[0][0] + eyes[1][0]) / 2, eyes[0][1]], handL: hands[0], handR: hands[1], head: [hx, hy] };
}
function headTop(x, y, r, headA, eyeA, col) {   // 上から見た頭：鼻の向き = 首、黒目の向き = 目（角度は画面の向き）
  push(); translate(x, y); noStroke(); fill(30, 10, 30, 60); ellipse(2, 4, r * 3.1, r * 2.2); push(); rotate(headA); fill(...mixCol(col, INK, 0.35)); rect(-r * 0.75, -r * 1.5, r * 1.2, r * 3, r * 0.6); fill(...col); ellipse(0, 0, r * 2, r * 2); triangle(r * 0.88, -r * 0.28, r * 0.88, r * 0.28, r * 1.32, 0); pop();
  for (let k of [-1, 1]) { let ex = r * 0.62 * Math.cos(headA) - k * r * 0.45 * Math.sin(headA), ey = r * 0.62 * Math.sin(headA) + k * r * 0.45 * Math.cos(headA); fill(255); ellipse(ex, ey, r * 0.62, r * 0.62); fill(...INK); ellipse(ex + r * 0.15 * Math.cos(eyeA), ey + r * 0.15 * Math.sin(eyeA), r * 0.32, r * 0.32); } pop();
}
function bubble(x, y, w, h, col, side) { noStroke(); fill(...col); rect(x, y, w, h, 12); if (side < 0) triangle(x + w * 0.2, y + h - 2, x + w * 0.36, y + h - 2, x + w * 0.16, y + h + 13); if (side > 0) triangle(x + w * 0.64, y + h - 2, x + w * 0.8, y + h - 2, x + w * 0.84, y + h + 13); }   // ふきだし（side = しっぽ：−1 左下、1 右下）
function toy(kind, x, y, r, col) {       // 小さな物：0 丸　1 四角　2 三角　3 星
  stroke(...mixCol(col, INK, 0.5)); strokeWeight(Math.max(1, r * 0.1)); fill(...col); if (kind === 0) ellipse(x, y, r * 2, r * 2); else if (kind === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.16); else if (kind === 2) triangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); else { beginShape(); for (let i = 0; i < 10; i++) { let q = i % 2 ? r * 0.48 : r * 1.08; vertex(x + q * Math.sin((i * Math.PI) / 5), y - q * Math.cos((i * Math.PI) / 5)); } endShape(CLOSE); }
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SPOT : [214, 194, 208], 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
