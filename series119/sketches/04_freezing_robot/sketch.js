// ============================================
// 04 動けなくなるロボット ─ 向こうから来る人の流れ。ロボットは、8 秒先までの「通れる所」をぜんぶ調べて道を決める。
// 「人は自分をよけてくれない」と考えて、先になるほど広がる予想の円を全員によけると、安全な道が 1 本もなくなり、動けなくなる。
// 人も少しよけてくれる、と見こむと、同じ流れの中に道が見つかる。でも、よけない人もいる。だから、近すぎたら止まる守りはかならず残す。
// よける量や予想の円は、この教材で決めた模型。
// 1 よけてくれないと見る　2 よけてくれると見こむ　T よけない人たち　G 止まる守り　← → 混み具合　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const LONG04 = 12, WIDE04 = 3.2, CELL04 = 0.2, TICK04 = 0.2, HOR04 = 40;   // 通路（m）、ます目、時間のきざみ（秒）、先読みの段数
const KEEP04 = 0.6, GROW04 = 0.1;        // ★ 中心どうしの最小の間（m）と、予想の円が 1 秒に広がる量（m。広がりは 0.3 m まで）
const GIVE04 = 0.38, PACE04 = 0.9;       // ★ 人がよけてくれる量（m）と、人の歩く速さ（m/秒）
const NX04 = 60, NY04 = 16;
let way04 = 0, dense04 = 1.0, stub04 = false, guard04 = true, sc04 = null, clock04 = 0, left04 = 0, book04 = [], round04 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { way04 = 0; dense04 = 1.0; stub04 = false; guard04 = true; clock04 = 0; round04 = 0; book04 = []; fresh04(); }
function fresh04() { sc04 = scene04(dense04, 5 + round04); left04 = 0; replan04(sc04, way04 === 1 ? GIVE04 : 0); }

// ---- 場面：右から左へ歩く人（2 列で、少しずつずれて来る）と、左から右へ行きたいロボット
function scene04(dense, seed) { rngPush(seed * 31); let a = [], gap = 1.55 / dense; for (let i = 0; i < 30; i++) for (let q of [0, 1]) a.push({ x: 3.2 + gap * (i + 0.5 * q) + 0.25 * rnd(), lane: (q ? 2.25 : 0.95) + 0.2 * (rnd() - 0.5), y: 0, col: rndInt(8), gait: rnd() * 6 }); for (let p of a) p.y = p.lane; rngPop(); return { a, x: 0.6, y: 1.6, th: 0, t: 0, plan: null, fan: null, still: 0, close: 0, done: null, next: 0 }; }
function giveWay04(dx, give) { return give * smooth01((3 - dx) / 1.8) * (dx > -0.6 ? 1 : 0); }   // ロボットまでの前後の間が dx のとき、横によけてくれる量
function shut04(a, x, y, t, give) {      // 時刻 t に、ロボットが (x, y) にいてはいけないか
  let r = KEEP04 + Math.min(0.3, GROW04 * t); for (let p of a) { let px = p.x - PACE04 * t, dx = px - x; if (dx > r || dx < -r) continue; let dy = p.y - y, room = dy >= 0 ? WIDE04 - 0.25 - p.y : p.y - 0.25, s = Math.min(giveWay04(dx, give), Math.max(0, room)), q = Math.abs(dy) + s; if (dx * dx + q * q < r * r) return true; } return false;
}
function plan04(a, x0, y0, give) {       // 時間つきの幅優先探索：1 段ごとに、となりのます目へ動くか、その場で待つ
  let near4 = a.filter((p) => p.x > x0 - 1.5 && p.x < x0 + 16), n = NX04 * NY04, par = new Int32Array(n * (HOR04 + 1)).fill(-1), si = Math.floor(y0 / CELL04) * NX04 + Math.floor(x0 / CELL04), now = [si], fan = [], goalI = Math.min(NX04 - 2, Math.floor((x0 + 5) / CELL04)); par[si] = si; let stamp = new Int32Array(n).fill(-1), shutAt = new Int8Array(n);
  for (let k = 0; k < HOR04 && now.length; k++) { let nxt = [], t = (k + 1) * TICK04; for (let i of now) { let x = i % NX04, y = (i - x) / NX04; for (let m of MOVE04) { let X = x + m[0], Y = y + m[1]; if (X < 0 || X >= NX04 || Y < 1 || Y >= NY04 - 1) continue; let j = Y * NX04 + X; if (par[(k + 1) * n + j] >= 0) continue; if (stamp[j] !== k) { stamp[j] = k; shutAt[j] = shut04(near4, (X + 0.5) * CELL04, (Y + 0.5) * CELL04, t, give) ? 1 : 0; } if (shutAt[j]) continue; par[(k + 1) * n + j] = i; nxt.push(j); if (X >= goalI) { fan.push(nxt); let p = [j], q = j; for (let u = k + 1; u > 0; u--) { q = par[u * n + q]; p.push(q); } return { path: p.reverse(), fan }; } } } now = nxt; fan.push(nxt); }
  return { path: null, fan };
}
const MOVE04 = [[1, 0], [1, 1], [1, -1], [0, 0], [0, 1], [0, -1], [-1, 0], [-1, 1], [-1, -1]];
function replan04(s, give) { let q = plan04(s.a, s.x, s.y, give); s.plan = q.path; s.fan = q.fan; s.at = 0; }
function step04(s, dt, give, truth, guard) {   // 固定 1/60 秒。give = ロボットの見こみ、truth = 本当によける量
  if (s.done) return; s.t += dt; s.next -= dt; if (s.next <= 0) { replan04(s, give); s.next = 0.4; }
  let ahead = s.a.some((p) => p.x > s.x - 0.1 && Math.hypot(p.x - s.x, p.y - s.y) < 0.72), go = !(guard && ahead), ox = s.x; if (s.plan && go) { s.at += dt / TICK04; let i = Math.min(s.plan.length - 1, Math.floor(s.at) + 1), c = s.plan[i], gx = ((c % NX04) + 0.5) * CELL04, gy = (Math.floor(c / NX04) + 0.5) * CELL04, L = Math.hypot(gx - s.x, gy - s.y), m = Math.min(L, 1.25 * dt); if (L > 1e-6) { s.x += ((gx - s.x) / L) * m; s.y += ((gy - s.y) / L) * m; if (L > 0.05) s.th += clampv(angDiff(Math.atan2(gy - s.y, gx - s.x), s.th), -3 * dt, 3 * dt); } }
  s.still = s.x - ox < 0.05 * dt ? s.still + dt : 0; let low = 9; for (let p of s.a) { let dx = p.x - s.x, dy = p.y - s.y, side = dy >= 0 ? 1 : -1, stuck = dx > -0.1 && dx < 0.75 && Math.abs(dy) < 0.56, give2 = stuck ? 0.62 - Math.abs(p.lane - s.y) * (Math.sign(p.lane - s.y) === side ? 1 : -1) : 0, want = p.lane + side * Math.max(giveWay04(dx, truth), give2); p.y += clampv(clampv(want, 0.25, WIDE04 - 0.25) - p.y, -0.75 * dt, 0.75 * dt); if (!(stuck && dx < 0.6)) { p.x -= PACE04 * dt; p.gait += 6 * PACE04 * dt; } low = Math.min(low, Math.hypot(p.x - s.x, p.y - s.y)); }
  if (low < 0.55) s.close += dt; s.low = low; if (s.x > LONG04 - 0.8) s.done = '通れた'; else if (s.t > 16) s.done = '時間切れ';
}

function draw() {
  let dt = frameSec(), s = sc04; clock04 += dt; left04 = Math.min(left04 + dt, 0.1); while (left04 >= 1 / 60) { step04(s, 1 / 60, way04 === 1 ? GIVE04 : 0, stub04 ? 0 : GIVE04, guard04); left04 -= 1 / 60; }
  if (s.done) { if (!s.end) { s.end = clock04; book04.push({ way: way04, stub: stub04, t: s.t, done: s.done, close: s.close }); if (book04.length > 7) book04.shift(); } if (clock04 - s.end > 2) { round04++; if (autoOn) { let q = round04 % 3; way04 = q ? 1 : 0; stub04 = q === 2; } fresh04(); } }
  asaBg(); hudTitle('動けなくなるロボット', '1〜2 ロボットの見こみ　T よけない人たち　G 止まる守り　← → 混み具合　A 自動　R はじめから　S 画像を保存'); drawChips(['よけてくれないと見る', 'よけてくれると見こむ'], way04, 30, 80);
  let w = width - 60, k = Math.min(w / LONG04, (height * 0.47) / WIDE04), h1 = k * WIDE04, b = [30, 118, w, h1], v = { x: 30 + (w - k * LONG04) / 2, y: 118, k }; clipBox(...b, 10, () => corridor04(b, v)); let y2 = 118 + h1 + 14, h2 = height - 44 - y2; tell04(30, y2, w * 0.52, h2); table04(30 + w * 0.52 + 14, y2, w * 0.48 - 14, h2);
  say('予想の円・よける量は、この教材で決めた模型。本物の安全には、認められた機器と規格が要る', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function corridor04(b, v) {
  let s = sc04; floorTiles(b, v); noStroke(); if (s.fan) s.fan.forEach((L, k) => { if (k % 2) return; fill(...mixCol(LEAF, SORA, k / HOR04), 42); for (let i of L) { let x = i % NX04, y = (i - x) / NX04; rect(mX(v, x * CELL04), mY(v, y * CELL04), CELL04 * v.k, CELL04 * v.k); } });   // 緑〜青 = 何秒か先に行ける所
  let give = way04 === 1 ? GIVE04 : 0; for (let p of s.a) { if (p.x > LONG04 + 1 || p.x < s.x - 1) continue; for (let t of [1.5, 3]) { let r = KEEP04 + Math.min(0.3, GROW04 * t), dx = p.x - PACE04 * t - s.x; if (dx < -0.4 || dx > 6) continue; let side = p.y >= s.y ? 1 : -1, y = clampv(p.y + side * giveWay04(dx, give), 0.25, WIDE04 - 0.25); noFill(); stroke(...UME, t < 2 ? 120 : 65); strokeWeight(1.4); ellipse(mX(v, p.x - PACE04 * t), mY(v, y), 2 * r * v.k, 2 * r * v.k); } }
  if (s.plan) { stroke(...ORNG); strokeWeight(4); polyline(s.plan.map((c) => [mX(v, ((c % NX04) + 0.5) * CELL04), mY(v, (Math.floor(c / NX04) + 0.5) * CELL04)])); } for (let p of s.a) if (p.x > -0.6 && p.x < LONG04 + 0.6) personTop(v, p.x, p.y, Math.PI, stub04 ? [120, 122, 134] : FUKU[p.col], p.gait);
  robotTop(v, s.x, s.y, s.th, s.plan ? 1 : 0.2); if (!s.plan) sayTag('道がない。動けない', mX(v, s.x) + 40, mY(v, s.y) - 0.4 * v.k, BADC); else if (s.low < 0.72 && guard04) sayTag('近いので、止まって待つ', mX(v, s.x) + 50, mY(v, s.y) - 0.4 * v.k, SORAD); if (s.done) sayTag(s.done === '通れた' ? '通れた　' + fmtN(s.t, 1) + ' 秒' : '16 秒たっても、着けなかった', v.x + v.k * LONG04 * 0.5, b[1] + 44, s.done === '通れた' ? OKC : BADC);
}
function tell04(x, y, w, h) {
  sheet(x, y, w, h, '何秒先まで、行ける所が残っているか'); let g = { x: x + 46, y: y + 50, w: w * 0.56, h: h - 98, x0: 0, x1: 8, y0: 0, y1: 200 }; plotAxes(g, '先の時間（秒）', '行けるます目の数', [0, 2, 4, 6, 8], [0, 100, 200]); let f = sc04.fan || []; noStroke(); f.forEach((L, k) => { fill(...mixCol(LEAF, SORA, k / HOR04)); let X = gX(g, k * TICK04), Y = gY(g, L.length); rect(X, Y, g.w / HOR04 - 1, g.y + g.h - Y); });
  let x2 = g.x + g.w + 22, w2 = x + w - 16 - x2, last = f.length && f[f.length - 1].length; say(sc04.plan ? '道がある' : '道がない', x2, y + 62, sc04.plan ? OKC : BADC, 20); sayBox(sc04.plan ? '5 m 先か、通路の終わりへ着く道が見つかった。' : last ? '8 秒先まで調べても、5 m 先に着けない。' : fmtN(f.length * TICK04, 1) + ' 秒先で、行ける所がなくなる。', x2, y + 72, w2, DIMC, 13);
  drawKnob('dense', x2, y + 154, w2, dense04, 0.3, 1.4, '混み具合', fmtN(dense04, 1)); if (h > 200) { say('よけない人たち（T）' + (stub04 ? '：いる' : '：いない'), x2, y + 190, stub04 ? UMED : INK, 13); say('止まる守り（G）' + (guard04 ? '：入' : '：切'), x2, y + 212, guard04 ? INK : BADC, 13); }
}
function table04(x, y, w, h) {
  sheet(x, y, w, h, 'これまでの記録'); let L = book04.slice(-Math.max(2, Math.floor((h - 100) / 24))); ['ロボットの見こみ', '人', '結果', '近すぎた時間'].forEach((s, i) => say(s, x + 16 + [0, 0.34, 0.56, 0.78][i] * w, y + 52, DIMC, 12)); L.forEach((q, i) => { let Y = y + 76 + i * 24; say(q.way ? 'よけてくれる' : 'よけてくれない', x + 16, Y, INK, 13); say(q.stub ? 'よけない' : 'よける', x + 16 + 0.34 * w, Y, INK, 13); say(q.done === '通れた' ? fmtN(q.t, 1) + ' 秒' : '動けず', x + 16 + 0.56 * w, Y, q.done === '通れた' ? OKC : BADC, 13); say(fmtN(q.close, 1) + ' 秒', x + 16 + 0.78 * w, Y, q.close > 0.3 ? BADC : INK, 13); });
  if (!L.length) say('1 回通るごとに、ここに 1 行ふえる', x + 16, y + 78, DIMC, 13); say('近すぎた = 中心どうしが 0.55 m より近い', x + 16, y + h - 12, DIMC, 12);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way04 = c; autoOn = false; fresh04(); } else if (knobGrab()) { autoOn = false; mouseDragged(); } return false; }
function mouseDragged() { if (knobHeld === 'dense') { let d = Math.round(knobValue('dense') * 10) / 10; if (d !== dense04) { dense04 = d; fresh04(); } } return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('freezing-robot', restart04)) return false; if (key === '1' || key === '2') { way04 = +key - 1; fresh04(); } else if (key === 't' || key === 'T') { stub04 = !stub04; fresh04(); } else if (key === 'g' || key === 'G') guard04 = !guard04; else if (key === RIGHT_ARROW) { dense04 = Math.min(1.4, Math.round(dense04 * 10 + 1) / 10); fresh04(); } else if (key === LEFT_ARROW) { dense04 = Math.max(0.3, Math.round(dense04 * 10 - 1) / 10); fresh04(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1 で、色のついた「行ける所」が、とちゅうで消えるのを見よう。2 では？
// 2. ← で人をへらすと、1 でも通れるのはいくつから？
// 3. 2 で T を押すと、見こみが外れる。守りを G で切ると、近すぎた時間はどうなる？
// 4. 人混みを歩くとき、あなたは相手の「よけてくれる」を、どこで見わけている？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let seeds = [5, 6, 7, 8, 9, 10], res = (d, give) => seeds.map((s) => { let q = scene04(d, s); return plan04(q.a, q.x, q.y, give).path !== null; });
  check('混んだ流れでは、「よけてくれない」と見ると道が 1 本もない（6 通り）', res(1, 0).every((u) => !u)); check('同じ流れでも、「よけてくれる」と見こむと道がある（6 通り）', res(1, GIVE04).every((u) => u)); check('すいていれば、よけてくれないと見ても道がある（6 通り）', res(0.3, 0).every((u) => u));
  rngPush(3); let mono = 0, diff = 0; for (let i = 0; i < 1500; i++) { let q = scene04(1, 5), x = rnd() * 12, y = 0.3 + rnd() * 2.6, t = rnd() * 6, a = shut04(q.a, x, y, t, 0), b = shut04(q.a, x, y, t, GIVE04); if (b && !a) mono++; if (a && !b) diff++; } rngPop(); check('見こみを入れて、通れない所がふえることはない', mono === 0 && diff > 10);
  let q = scene04(1, 5), P = plan04(q.a, q.x, q.y, GIVE04).path; check('見つけた道は、どの時刻も「いてはいけない所」を通らず、1 段でとなりにしか動かない', P.every((c, k) => !k || (!shut04(q.a, ((c % NX04) + 0.5) * CELL04, (Math.floor(c / NX04) + 0.5) * CELL04, k * TICK04, GIVE04) && Math.abs((c % NX04) - (P[k - 1] % NX04)) <= 1 && Math.abs(Math.floor(c / NX04) - Math.floor(P[k - 1] / NX04)) <= 1)));
  let go = (give, truth, guard, seed) => { let s = scene04(1, seed); for (let i = 0; i < 60 * 17 && !s.done; i++) step04(s, 1 / 60, give, truth, guard); return s; }, a = go(0, GIVE04, true, 5), b = go(GIVE04, GIVE04, true, 5); check('動かしてみても：見こむと着き、見こまないと同じ時間では着けない', b.done === '通れた' && a.done !== '通れた'); let n = [5, 6, 7].map((k) => [go(GIVE04, 0, true, k).close, go(GIVE04, 0, false, k).close]); check('よけない人たちが相手だと、止まる守りがあるほうが、近すぎる時間が短い', sumOf(n.map((u) => u[0])) < 0.7 * sumOf(n.map((u) => u[1])));
  reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
function asaBg() {                       // 朝の広場：左上から空の色がうすくかかる
  background(...CONC); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.5, height * 0.8); g.addColorStop(0, css(SKYW, 1)); g.addColorStop(1, css(SKYW, 0)); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出し（駅の案内板のように）と、操作の説明
  noStroke(); fill(...ORNG); ellipse(38, 32, 18, 18); fill(...PANEL); ellipse(38, 32, 8, 8); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 56, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の白い板（ttl = 見出し）
  noStroke(); fill(60, 80, 100, 34); rect(x + 3, y + 4, w, h, 10); fill(...PANEL); rect(x, y, w, h, 10);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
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
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...PANEL); rect(x, y, w, 28, 14); fill(...(i === sel ? PANEL : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...SORA); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ORNG : SORA)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 広場を上から見る：v = { x, y, k }。(x, y) = 広場の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 広場（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function floorTiles(b, v, col) {         // 1 m ごとの敷石
  noStroke(); fill(...(col || [238, 238, 232])); rect(b[0], b[1], b[2], b[3]); let c = drawingContext; c.save(); c.strokeStyle = 'rgba(120,130,135,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let i = Math.ceil(unX(v, b[0])); mX(v, i) < b[0] + b[2]; i++) { c.moveTo(mX(v, i), b[1]); c.lineTo(mX(v, i), b[1] + b[3]); }
  for (let j = Math.ceil(unY(v, b[1])); mY(v, j) < b[1] + b[3]; j++) { c.moveTo(b[0], mY(v, j)); c.lineTo(b[0] + b[2], mY(v, j)); } c.stroke(); c.restore();
}
// ---- 絵の道具：人・ロボット・木（上から見た形）。th = 向き（ラジアン）
const FUKU = [[92, 126, 160], [150, 120, 160], [196, 150, 96], [108, 150, 134], [172, 108, 104], [120, 128, 140], [206, 180, 110], [88, 110, 118]];   // 服の色（色に意味はない）
function dropShade(v, x, y, r) { let c = drawingContext; c.save(); c.strokeStyle = 'rgba(52,76,108,0.17)'; c.lineCap = 'round'; c.lineWidth = r * 1.7 * v.k; c.beginPath(); c.moveTo(mX(v, x), mY(v, y)); c.lineTo(mX(v, x) + r * 2.6 * v.k, mY(v, y) + r * 1.7 * v.k); c.stroke(); c.restore(); }   // 朝の長い影
function personTop(v, x, y, th, col, gait, sz) {   // 人：足・肩・頭。明るい三角が前
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.17 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke();
  if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(70, 76, 86); ellipse(q, -0.09 * k, 0.24 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.24 * k, 0.1 * k); }
  fill(...(col || FUKU[0])); ellipse(0, 0, 0.27 * k, 0.5 * k); fill(74, 62, 58); ellipse(0.01 * k, 0, 0.23 * k, 0.22 * k); fill(255, 240, 214); triangle(0.2 * k, 0, 0.09 * k, -0.06 * k, 0.09 * k, 0.06 * k); pop();
}
function robotTop(v, x, y, th, lit, sz) { // ロボット：まるい体と、前の 2 つの灯り。lit = 灯りの明るさ 0〜1
  let k = v.k * (sz || 1); dropShade(v, x, y, 0.24 * (sz || 1)); push(); translate(mX(v, x), mY(v, y)); rotate(th); noStroke(); fill(60, 66, 76); rect(-0.14 * k, -0.31 * k, 0.28 * k, 0.62 * k, 0.05 * k);
  fill(...ORNG); ellipse(0, 0, 0.56 * k, 0.56 * k); fill(255, 246, 232); ellipse(-0.03 * k, 0, 0.36 * k, 0.36 * k); fill(...INK); rect(0.06 * k, -0.15 * k, 0.12 * k, 0.3 * k, 0.05 * k); fill(...mixCol([120, 160, 170], [150, 240, 255], lit === undefined ? 1 : lit)); ellipse(0.12 * k, -0.075 * k, 0.07 * k, 0.07 * k); ellipse(0.12 * k, 0.075 * k, 0.07 * k, 0.07 * k); pop();
}
function treeTop(v, x, y, r) {            // 街路樹
  let k = v.k; dropShade(v, x, y, r * 0.6); noStroke(); for (let i = 0; i < 9; i++) { let a = i * 2.4 + x * 3, q = r * (0.25 + 0.5 * ((i * 0.37 + y) % 1)); fill(...mixCol(LEAF, i % 2 ? [150, 188, 110] : LEAFD, 0.35), 225); ellipse(mX(v, x + q * Math.cos(a)), mY(v, y + q * Math.sin(a)), r * 1.05 * k, r * 1.0 * k); }
}
function benchTop(v, x, y, w, h) { noStroke(); fill(52, 76, 108, 40); rect(mX(v, x) + 5, mY(v, y) + 4, w * v.k, h * v.k, 4); fill(188, 152, 108); rect(mX(v, x), mY(v, y), w * v.k, h * v.k, 4); stroke(150, 116, 78); strokeWeight(1); if (w > h) line(mX(v, x), mY(v, y + h / 2), mX(v, x + w), mY(v, y + h / 2)); else line(mX(v, x + w / 2), mY(v, y), mX(v, x + w / 2), mY(v, y + h)); noStroke(); }
function sayTag(s, x, y, col, bgc) {      // ふきだしの札。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 18; noStroke(); fill(...(bgc || PANEL)); rect(x - w / 2, y - 30, w, 24, 12); triangle(x - 5, y - 7, x + 5, y - 7, x, y); say(s, x, y - 13, col || INK, 13, CENTER);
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? ORND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
