// ============================================
// 10 だれがどこにいる ─ みんなで 1 枚の板のメモを片づける。相手のカーソル、見ている所、動いた跡を、どこまで見せるか。
// 何も見えないと、2 人が同じメモに手をのばして、むだ足になる。見せすぎると、動くものが気になって、手がおそくなる（どちらも模型）。
// 「近くの人だけくっきり」は、ぶつかりそうな相手だけを見せる方法。使う人数で、よい見せ方は変わる。
// 1〜5 見せ方　← → 人数　↑↓ 気の散りやすさ　クリック 自分も片づける　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const WAY10 = ['何も見せない', 'カーソルだけ', '+ 見ている所', '+ 動いた跡', '近くの人だけくっきり'];
const KNOW10 = [0, 0.6, 0.85, 0.92, 0.85], NOISE10 = [0, 1, 2, 3.5, 2], NEAR10 = 300;   // ★ 相手のめあてに気づく割合、1 人あたりの「動くもの」の量、近いとみなす距離（すべて模型）
const NAME10 = ['はな', 'そら', 'うみ', 'もり', 'つき', 'ゆき', 'かぜ', 'ほし'], COL10 = [CORAL, SORA, MORI, HIMA, KURI, [160, 100, 150], [80, 150, 150], [190, 130, 60]];
const BW10 = 800, BH10 = 560, NCARD10 = 14, DT10 = 1 / 30, SPEED10 = 260, WORK10 = 1.6, OOPS10 = 1.8;   // 板の大きさ、メモの数、刻み（秒）、カーソルの速さ、片づける秒、むだ足のあとの立て直しの秒
let way10 = 0, many10 = 5, annoy10 = 0.03, sim10 = null, acc10 = 0, clock10 = 0, bars10 = null, barKey10 = '', board10 = [0, 0, 1, 1], mine10 = 0, job10 = null, me10 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { way10 = 0; many10 = 5; annoy10 = 0.03; clock10 = 0; mine10 = 0; me10 = null; renew10(); }
function renew10() { sim10 = make10(way10, many10, annoy10, 1000 + many10); acc10 = 0; }

// ---- 合成の共同作業（刻み 1/30 秒の足し算）。乱数は、この作業の中だけの列を使う
function make10(way, n, annoy, seed) { rngPush(seed); let s = { way, n, annoy, t: 0, done: 0, hits: 0, noise: 0, ppl: [], cards: [] }; for (let i = 0; i < NCARD10; i++) s.cards.push(card10(s)); for (let i = 0; i < n; i++) s.ppl.push({ x: rndRange(60, BW10 - 60), y: rndRange(60, BH10 - 60), goal: -1, work: 0, oops: 0, path: [] }); s.rs = rngState; rngPop(); return s; }
function card10(s) { let best = null, m = -1; for (let k = 0; k < 6; k++) { let p = { x: rndRange(50, BW10 - 50), y: rndRange(45, BH10 - 45), k: rndInt(5), c: rndInt(4), by: -1, fresh: 0 }, d = Math.min(1e9, ...s.cards.map((q) => Math.hypot(q.x - p.x, q.y - p.y))); if (d > m) { m = d; best = p; } } return best; }
function isNear10(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) < NEAR10; }
function noise10(s, i) { let v = 0; s.ppl.forEach((q, j) => { if (j !== i) v += s.way === 4 ? (isNear10(q, s.ppl[i]) ? NOISE10[4] : 0.2) : NOISE10[s.way]; }); return v; }   // 目に入る「動くもの」の量
function pick10(s, i) {                  // 近いメモほど選びやすい。気づいた相手のめあては避ける
  let me = s.ppl[i], avoid = new Set(); s.ppl.forEach((q, j) => { let u = rnd(); if (j !== i && q.goal >= 0 && u < (s.way === 4 && !isNear10(q, me) && Math.hypot(s.cards[q.goal].x - me.x, s.cards[q.goal].y - me.y) > NEAR10 ? 0 : KNOW10[s.way])) avoid.add(q.goal); }); let w = s.cards.map((c, k) => (avoid.has(k) ? 0 : Math.exp(-Math.hypot(c.x - me.x, c.y - me.y) / 130))), u = rnd() * sumOf(w); for (let k = 0; k < w.length; k++) { u -= w[k]; if (u < 0 && w[k] > 0) return k; } return argMax(w);
}
function tick10(s) {
  s.t += DT10; s.ppl.forEach((p, i) => {
    let v = noise10(s, i), slow = 1 / (1 + s.annoy * v); s.noise += v * DT10; if (p.oops > 0) { p.oops -= DT10; return; } if (p.goal < 0) { p.goal = pick10(s, i); p.work = 0; } let c = s.cards[p.goal], d = Math.hypot(c.x - p.x, c.y - p.y), go = SPEED10 * slow * DT10;
    if (d > go) { p.x += ((c.x - p.x) / d) * go; p.y += ((c.y - p.y) / d) * go; if (c.by >= 0 && c.by !== i && d < 60) { p.goal = -1; p.oops = OOPS10; s.hits++; } } else if (c.by >= 0 && c.by !== i) { p.goal = -1; p.oops = OOPS10; s.hits++; } else { c.by = i; p.work += slow * DT10; if (p.work >= WORK10) { s.done++; let g = p.goal; s.cards[g] = card10(s); s.ppl.forEach((q, j) => { if (j !== i && q.goal === g) { q.goal = -1; q.oops = OOPS10; s.hits++; } }); p.goal = -1; } }
  });
}
function batch10(way, n, annoy, seeds) { let done = 0, hits = 0, noise = 0, T = 40; for (let k = 0; k < seeds; k++) { let s = make10(way, n, annoy, 50 + k); rngPush(s.rs); for (let i = 0; i < T / DT10; i++) tick10(s); rngPop(); done += s.done; hits += s.hits; noise += s.noise / T / n; } let m = 60 / T / seeds; return { done: done * m, hits: hits * m, noise: noise / seeds }; }   // 1 分あたりにそろえる

function draw() {
  if (autoOn) { clock10 += frameSec(); let k = [0, 1, 3, 4, 2][Math.floor(clock10 / 6) % 5]; if (k !== way10) { way10 = k; renew10(); } }
  acc10 += frameSec(); rngPush(sim10.rs); while (acc10 >= DT10) { acc10 -= DT10; tick10(sim10); sim10.ppl.forEach((p) => { p.path.push([p.x, p.y]); if (p.path.length > 45) p.path.shift(); }); } sim10.rs = rngState; rngPop();
  let kk = many10 + '/' + annoy10; if (kk !== barKey10) { barKey10 = kk; bars10 = []; job10 = 0; } if (job10 !== null) { bars10.push(batch10(job10, many10, annoy10, 6)); job10 = job10 < 4 ? job10 + 1 : null; }
  boardBg(); hudTitle('だれがどこにいる', '1〜5 見せ方　← → 人数　↑↓ 気の散りやすさ　クリック 自分も片づける　A 自動　R はじめから　S 画像を保存'); drawChips(WAY10, way10, 30, 84); let y = 126, w = width * 0.62, h = height - 172; drawBoard10(30, y, w, h); drawBars10(w + 50, y, width - w - 80, h);
  say('気づく割合も、気の散りやすさも、この教材で決めた模型。本当の仕事では、相手への気づかいや安心もかかわる', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawBoard10(x, y, w, h) {
  let k = Math.min((w - 20) / BW10, (h - 58) / BH10), ox = x + (w - BW10 * k) / 2, oy = y + 42, s = sim10, X = (p) => [ox + p.x * k, oy + p.y * k], me = s.ppl[0]; board10 = [ox, oy, BW10 * k, BH10 * k, k]; sheet(x, y, w, h, 'みんなの板（いま、' + NAME10[0] + 'の画面を見ている）', MORI);
  clipBox(ox, oy, BW10 * k, BH10 * k, 5, () => {
    noStroke(); fill(234, 226, 210); rect(ox, oy, BW10 * k, BH10 * k); stroke(218, 208, 190); strokeWeight(1); for (let i = 1; i < 10; i++) line(ox + i * 80 * k, oy, ox + i * 80 * k, oy + BH10 * k); for (let i = 1; i < 7; i++) line(ox, oy + i * 80 * k, ox + BW10 * k, oy + i * 80 * k);
    s.cards.forEach((c) => { let q = X(c); noStroke(); fill(60, 46, 30, 45); rect(q[0] - 25 * k + 2, q[1] - 21 * k + 3, 52 * k, 44 * k, 3); fill(...[[255, 236, 168], [214, 232, 218], [250, 214, 200], [214, 226, 240]][c.c]); rect(q[0] - 26 * k, q[1] - 22 * k, 52 * k, 44 * k, 3); markShape(c.k, q[0], q[1] - 3 * k, 8 * k, [120, 104, 86]); if (c.by >= 0) { let p = s.ppl[c.by]; if (p && p.goal >= 0 && s.cards[p.goal] === c) { fill(...INK); rect(q[0] - 20 * k, q[1] + 14 * k, 40 * k * clampv(p.work / WORK10, 0, 1), 4 * k, 2); } } });
    s.ppl.forEach((p, i) => { let q = X(p), self = i === 0, near1 = isNear10(p, me), v = way10, on = self || (v >= 1 && v <= 3) || (v === 4 && near1), col = COL10[i], frame = !self && (v === 2 || v === 3 || (v === 4 && near1)); if (!self && v === 3) { stroke(...col, 130); strokeWeight(3); noFill(); polyline(p.path.map((u) => [ox + u[0] * k, oy + u[1] * k])); } if (frame) { noFill(); stroke(...col); strokeWeight(2); drawingContext.setLineDash([8, 5]); rect(q[0] - 95 * k, q[1] - 65 * k, 190 * k, 130 * k, 6); drawingContext.setLineDash([]); }
      if (p.oops > 0 && (self || on)) { markShape(4, q[0], q[1] - 20, 13, AKA, KAMI); } if (on) { handMark(q[0], q[1], 21, col); noStroke(); fill(...KAMI, 235); rect(q[0] + 15, q[1] + 15, 58, 21, 5); markShape(i, q[0] + 27, q[1] + 26, 5.5, col); say(self ? 'じぶん' : NAME10[i], q[0] + 36, q[1] + 30, INK, 12); } else if (v === 4) { fill(...col, 120); noStroke(); ellipse(q[0], q[1], 8, 8); } else { noStroke(); fill(120, 110, 98, 60); ellipse(q[0], q[1], 7, 7); } });
    if (me10) handMark(me10[0], me10[1], 24, INK);
  });
  let by = y + h - 14; if (by - (oy + BH10 * k) > 14) say('片づいた ' + s.done + ' 枚　むだ足 ' + s.hits + ' 回　（' + fmtN(s.t, 0) + ' 秒）' + (mine10 ? '　あなたの記録 ' + mine10 + ' 枚' : ''), x + 18, by, INK, 14, LEFT, true); else say('片づいた ' + s.done + '　むだ足 ' + s.hits, x + w - 40, y + 26, INK, 14, RIGHT, true);
}
function drawBars10(x, y, w, h) {
  let hh = (h - 66) / 3, G = [['1 分に片づく枚数', 'done', MORI, 0], ['むだ足（1 分あたり）', 'hits', CORAL, 1], ['目に入る「動くもの」の量', 'noise', KURI, 3]], best = bars10.length === 5 ? argMax(bars10.map((b) => b.done)) : -1; sheet(x, y, w, h, many10 + ' 人の合成の試し（6 回の平均）', HIMA);
  G.forEach(([s, f, c, p], g) => { let y0 = y + 52 + g * (hh - 14), mx = Math.max(1, ...bars10.map((b) => b[f])); say(s, x + 18, y0 + 4, INK, 14, LEFT, true); bars10.forEach((b, i) => { let yy = y0 + 12 + i * ((hh - 44) / 5); say(i + 1, x + 24, yy + 13, i === way10 ? AKA : DIMC, 13, LEFT, i === way10); patBox(p, x + 42, yy, Math.max(2, ((w - 120) * b[f]) / mx), Math.min(18, (hh - 44) / 5 - 4), c); say(fmtN(b[f], 1), x + 50 + ((w - 120) * b[f]) / mx, yy + 14, INK, 13, LEFT, g === 0 && i === best); }); });
  say('気の散りやすさ（↑↓）　' + fmtN(annoy10, 2), x + 18, y + h - 64, DIMC, 14); sayBox(best < 0 ? '' : 'いちばん片づくのは ' + (best + 1) + '「' + WAY10[best] + '」', x + 18, y + h - 38, w - 30, OKC, 14);
}
function mouseMoved() { me10 = inBox(mouseX, mouseY, board10) && !autoOn ? [mouseX, mouseY] : null; return false; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way10 = c; autoOn = false; renew10(); } else if (inBox(mouseX, mouseY, board10)) { autoOn = false; me10 = [mouseX, mouseY]; let k = board10[4], g = sim10.cards.findIndex((q) => Math.abs(board10[0] + q.x * k - mouseX) < 26 * k && Math.abs(board10[1] + q.y * k - mouseY) < 22 * k && q.by < 0); if (g >= 0) { rngPush(sim10.rs); sim10.cards[g] = card10(sim10); sim10.rs = rngState; rngPop(); sim10.ppl.forEach((p) => { if (p.goal === g) { p.goal = -1; p.oops = OOPS10; } }); mine10++; } } return false; }
function keyPressed() {
  if (commonKey('awareness', restart10)) return false; if (key >= '1' && key <= '5') way10 = +key - 1; else if (key === RIGHT_ARROW) many10 = Math.min(8, many10 + 1); else if (key === LEFT_ARROW) many10 = Math.max(2, many10 - 1); else if (key === UP_ARROW) annoy10 = Math.min(0.2, +(annoy10 + 0.01).toFixed(2)); else if (key === DOWN_ARROW) annoy10 = Math.max(0, +(annoy10 - 0.01).toFixed(2)); else return false;
  autoOn = false; renew10(); return false;
}

// やってみよう
// 1. 人数を 2 人と 8 人にすると、いちばん片づく見せ方は変わる？
// 2. 気の散りやすさを 0 にすると？ 0.2 にすると？
// 3. 相手の「見ている所」をずっと見せられるのは、いやな人もいる。どんなときに消せるとよい？
// 4. ★ NEAR10（近いとみなす距離）を 150 や 600 にしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let B = rangeN(5).map((k) => batch10(k, 5, 0.05, 6)); check('同じ種なら、作業はまったく同じ', JSON.stringify(batch10(3, 5, 0.05, 2)) === JSON.stringify(batch10(3, 5, 0.05, 2))); check('相手に気づけるほど、むだ足は減る', B[0].hits > B[1].hits && B[1].hits > B[3].hits && B[4].hits < B[0].hits);
  check('見せるほど、動くものの量は増える。近くだけなら、全部見せるより少ない', B[0].noise === 0 && B[1].noise < B[2].noise && B[2].noise < B[3].noise && B[4].noise < B[2].noise); check('動くものの量は、人数 − 1 に、1 人ぶんをかけた数', [1, 2, 3].every((k) => near(B[k].noise, 4 * NOISE10[k], 1e-6)));
  let Z = rangeN(5).map((k) => batch10(k, 5, 0, 6)), H = rangeN(5).map((k) => batch10(k, 5, 0.2, 6)); check('気が散らない模型（0）なら、見せるほうが、何も見せないより片づく', Z[3].done > Z[0].done && Z[2].done > Z[0].done); check('とても気が散る模型なら、全部を見せると、何も見せないより片づかない', H[3].done < H[0].done);
  let one = batch10(0, 1, 0.05, 3), s = make10(2, 5, 0.05, 3); rngPush(s.rs); let inb = true; for (let i = 0; i < 900; i++) { tick10(s); for (let p of s.ppl) if (!(p.x >= 0 && p.x <= BW10 && p.y >= 0 && p.y <= BH10)) inb = false; } rngPop(); check('1 人なら、むだ足は 0。人もメモも、板の外に出ない', one.hits === 0 && one.done > 0 && inb && s.cards.length === NCARD10); reportSelfTest();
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
