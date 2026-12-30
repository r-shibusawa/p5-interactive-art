// ============================================
// 01 どこで止まってほしい？ ─ ロボットが近づいて止まり、合成の人が「近すぎる」か「もっと近くてよい」と答える。答えを見て、次に止まる距離を決める。
// 近すぎれば遠くへ、よければ近くへ。この階段法は、「近すぎる」と答える割合がちょうど半分になる距離のまわりに落ちつく。
// 止まってほしい距離 = もとの距離 + 速さの分 + 大きさの分、は、この教材で決めた模型。答えにはゆらぎがある。
// ← → 速さ　↑↓ 大きさ　N 別の合成の人　M 自分で（スペースで「止まって」）　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const WOB01 = 0.12;                      // ★ 答えのゆらぎ（m）。0 に近いほど、きっぱり答える
const TRIALS01 = 24;                     // 1 本の階段でたずねる回数
const SPEEDS01 = [0.3, 0.6, 0.9, 1.2];   // 自動デモでためす速さ（m/秒）
let spd01 = 0.6, tall01 = 1.0, who01 = 1, st01 = null, found01 = [], leg01 = null, clock01 = 0, own01 = false, mine01 = [], lead01 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart01() { spd01 = 0.3; tall01 = 1.0; who01 = 1; found01 = []; own01 = false; mine01 = []; lead01 = 0; begin01(); }
function begin01() { st01 = newStair01(who01 * 100 + found01.length * 7 + 3); nextLeg01(); }
function nextLeg01() { leg01 = { at: 3.6, stop: st01.d, wait: 0, said: null }; }

// ---- 模型と階段法
function want01(spd, tall, who) { return 0.4 + 0.55 * spd + 0.35 * tall + 0.12 * (((who * 0.618) % 1) - 0.5) * 2; }   // 「近すぎる」と「よい」が半々になる距離（m）
function tooNear01(d, goal) { return 1 / (1 + Math.exp((d - goal) / WOB01)); }                                      // 距離 d で「近すぎる」と答える割合
function newStair01(seed) { return { d: 2.2, hop: 0.4, last: 0, turns: [], log: [], seed }; }
function askStair01(s, goal) {           // 1 回たずねて、次の距離を決める
  let near1 = rnd() < tooNear01(s.d, goal), dir = near1 ? 1 : -1; s.log.push([s.d, near1]); if (s.last && dir !== s.last) { s.turns.push(s.d); if (s.turns.length <= 2) s.hop /= 2; }   // 向きが変わったら、はじめの 2 回は 1 歩を半分に
  s.last = dir; s.d = clampv(s.d + dir * s.hop, 0.2, 3.4); return near1;
}
function guess01(s) { let t = s.turns.slice(2); if (t.length % 2) t = t.slice(1); return t.length ? meanOf(t) : s.d; }   // 折り返した距離の平均（山と谷を同じ数だけ）
function fullStair01(goal, seed, n) { rngPush(seed); let s = newStair01(seed); for (let i = 0; i < n; i++) askStair01(s, goal); rngPop(); return s; }

function draw() {
  let dt = frameSec(); clock01 += dt; if (own01) ownStep01(dt); else demo01(dt * (autoOn ? 5 : 3));
  asaBg(); hudTitle('どこで止まってほしい？', '← → 速さ　↑↓ 大きさ　N 別の合成の人　M 自分で（スペースで「止まって」）　A 自動　R はじめから　S 画像を保存');
  let h1 = (height - 130) * 0.5, y2 = 82 + h1 + 16, h2 = height - 48 - y2, w = width - 60; clipBox(30, 82, w, h1, 10, () => street01(30, 82, w, h1)); trace01(30, y2, w * 0.5 - 8, h2); law01(30 + w * 0.5 + 8, y2, w * 0.5 - 8, h2);
  say(own01 ? 'あなたの記録は、この画面に出るだけ（保存も送信もしない）' : '答えているのは合成の人。距離の決まり方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function demo01(dt) {
  let q = leg01, goal = want01(spd01, tall01, who01); if (q.at > q.stop) { q.at = Math.max(q.stop, q.at - Math.max(0.5, spd01 * 2.4) * dt); return; }
  if (!q.said) { rngPush(st01.seed * 131 + st01.log.length); q.said = askStair01(st01, goal) ? 'near' : 'ok'; rngPop(); } q.wait += dt; if (q.wait < 1.1) return;
  if (st01.log.length < TRIALS01) { nextLeg01(); return; } if (q.wait < 4) return; found01.push({ spd: spd01, tall: tall01, got: guess01(st01), who: who01 }); if (found01.length > 40) found01.shift(); if (autoOn) { lead01++; spd01 = SPEEDS01[lead01 % 4]; if (lead01 % 4 === 0) tall01 = tall01 > 1.2 ? 0.6 : 1.4; } begin01();
}
function ownStep01(dt) { let q = leg01; if (q.said) { q.wait += dt; if (q.wait > 1.6) leg01 = { at: 3.6, stop: 0.3, wait: 0, said: null }; return; } q.at -= spd01 * dt; if (q.at <= 0.3) { q.at = 0.3; q.said = 'end'; } }
function street01(x, y, w, h) {          // 横から見た通り。人は右、ロボットは左から来る
  let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css([176, 208, 232])); g.addColorStop(0.7, css([240, 236, 222])); g.addColorStop(1, css([240, 236, 222])); c.fillStyle = g; c.fillRect(x, y, w, h); noStroke();
  for (let i = 0; i < 16; i++) { let bw = w / 15, bh = h * (0.2 + 0.22 * ((i * 0.618) % 1)); fill(206, 216, 222); rect(x + i * bw, y + h * 0.76 - bh, bw - 5, bh); fill(232, 236, 232); for (let j = 0; j < 3; j++) for (let q = 0; q < 2; q++) if (bh > 26 + q * 26) rect(x + i * bw + 10 + j * bw * 0.27, y + h * 0.76 - bh + 10 + q * 24, bw * 0.14, 12); } let fl = y + h * 0.76; fill(214, 214, 206); rect(x, fl, w, h * 0.24); fill(...LEAF); for (let i = 0; i < 6; i++) { let tx = x + w * (0.06 + 0.19 * i); fill(134, 106, 82); rect(tx - 3, fl - h * 0.24, 6, h * 0.24); fill(...mixCol(LEAF, LEAFD, (i % 3) / 3)); ellipse(tx, fl - h * 0.32, h * 0.2, h * 0.24); }
  let k = Math.min((w * 0.8) / 4, (h * 0.62) / 1.75), px = x + w * 0.84, rx = px - 0.24 * k - leg01.at * k, base = y + h * 0.9; dashLine(px - 0.24 * k, base + 8, px - 0.24 * k, base - 4, INK, 2, [2, 0]);
  fill(52, 76, 108, 46); ellipse(px + 18, base, 1.0 * k, 0.12 * k); ellipse(rx - 0.3 * k + 12, base, (0.5 + 0.3 * tall01) * k, 0.1 * k); fill(74, 80, 96); rect(px - 0.13 * k, base - 0.78 * k, 0.12 * k, 0.78 * k, 6); rect(px + 0.01 * k, base - 0.78 * k, 0.12 * k, 0.78 * k, 6); fill(...FUKU[who01 % 8]); rect(px - 0.2 * k, base - 1.36 * k, 0.4 * k, 0.68 * k, 0.12 * k); fill(74, 62, 58); ellipse(px, base - 1.53 * k, 0.26 * k, 0.29 * k);   // 人（顔は描かない）
  let up = leg01.said === 'near' || leg01.said === 'own'; stroke(...FUKU[who01 % 8]); strokeWeight(0.1 * k); if (up) line(px - 0.12 * k, base - 1.24 * k, px - 0.5 * k, base - 1.3 * k); else line(px - 0.17 * k, base - 1.24 * k, px - 0.2 * k, base - 0.8 * k); noStroke();
  let bh = tall01 * k, bw = (0.36 + 0.14 * tall01) * k; fill(60, 66, 76); ellipse(rx - bw * 0.25, base - 0.06 * k, 0.15 * k, 0.15 * k); ellipse(rx - bw * 0.75, base - 0.06 * k, 0.15 * k, 0.15 * k); fill(...ORNG); rect(rx - bw, base - bh, bw, bh - 0.08 * k, 0.14 * k); fill(255, 246, 232); rect(rx - bw * 0.86, base - bh * 0.62, bw * 0.72, bh * 0.42, 0.06 * k); fill(...INK); rect(rx - bw * 0.62, base - bh * 0.92, bw * 0.62, bh * 0.2, 0.05 * k); fill(150, 240, 255); ellipse(rx - bw * 0.42, base - bh * 0.82, 0.06 * k, 0.06 * k); ellipse(rx - bw * 0.16, base - bh * 0.82, 0.06 * k, 0.06 * k);
  arrowTo(rx + 2, base + 12, px - 0.24 * k, base + 12, INK, 1.6, 8); say(fmtN(leg01.at) + ' m', (rx + px - 0.24 * k) / 2, base + 6, INK, 15, CENTER); let t = { near: '近すぎる', ok: 'もっと近くてもよい', own: '止まって', end: 'ここまで（0.3 m で自分から止まる）' }[leg01.said]; if (t) sayTag(t, px - (leg01.said === 'end' ? 90 : 0), base - 1.72 * k, leg01.said === 'near' ? UMED : LEAFD);
  say((own01 ? '自分でためす：スペースで「止まって」' : '合成の人 ' + who01) + '　　ロボットの速さ ' + fmtN(spd01, 1) + ' m/秒　高さ ' + fmtN(tall01, 1) + ' m', x + 16, y + 26, INK, 15);
}
function trace01(x, y, w, h) {
  sheet(x, y, w, h, own01 ? '「止まって」と言った距離（あなたの記録）' : 'たずねた距離の階段'); let g = { x: x + 48, y: y + 54, w: w - 70, h: h - 108, x0: 0, x1: TRIALS01, y0: 0, y1: 2.6 }; plotAxes(g, own01 ? '何回目' : 'たずねた回数', '距離（m）', [0, 6, 12, 18, 24], [0, 0.5, 1, 1.5, 2, 2.5]);
  if (own01) { mine01.slice(-24).forEach((d, i) => { noStroke(); fill(...SORA); ellipse(gX(g, i + 1), gY(g, d[0]), 10, 10); }); if (!mine01.length) say('スペースを押すと、ここに点が出る', g.x + 20, g.y + g.h / 2, DIMC, 14); return; }
  let goal = want01(spd01, tall01, who01), L = st01.log; dashLine(g.x, gY(g, goal), g.x + g.w, gY(g, goal), LEAFD, 2); say('植えた距離 ' + fmtN(goal) + ' m', g.x + g.w - 8, gY(g, goal) + 18, LEAFD, 13, RIGHT); drawCurve(g, L.map((q) => q[0]), DIMC, 1.5, L.map((q, i) => i + 1)); noStroke(); L.forEach((q, i) => { fill(...(q[1] ? UME : SORA)); ellipse(gX(g, i + 1), gY(g, q[0]), 9, 9); });
  fill(...UME); ellipse(g.x + g.w - 220, g.y + 15, 9, 9); say('近すぎる', g.x + g.w - 210, g.y + 20, INK, 13); fill(...SORA); ellipse(g.x + g.w - 130, g.y + 15, 9, 9); say('もっと近くてよい', g.x + g.w - 120, g.y + 20, INK, 13); if (L.length >= TRIALS01) say('見積もり ' + fmtN(guess01(st01)) + ' m', x + w - 16, y + 25, ORND, 15, RIGHT);
}
function law01(x, y, w, h) {
  sheet(x, y, w, h, '速さと、止まってほしい距離'); let g = { x: x + 48, y: y + 54, w: w - 70, h: h - 108, x0: 0, x1: 1.4, y0: 0, y1: 2.6 }; plotAxes(g, 'ロボットの速さ（m/秒）', '距離（m）', [0, 0.4, 0.8, 1.2], [0, 0.5, 1, 1.5, 2, 2.5]); let xs = rangeN(15).map((i) => i / 10); drawCurve(g, xs.map((s) => want01(s, tall01, who01)), LEAFD, 2.5, xs); noStroke();
  for (let f of found01) { let same = f.who === who01 && Math.abs(f.tall - tall01) < 0.01; fill(...(same ? ORNG : [190, 194, 192])); ellipse(gX(g, f.spd), gY(g, f.got), same ? 13 : 8, same ? 13 : 8); }
  stroke(...LEAFD); strokeWeight(2.5); line(g.x + 12, g.y + 15, g.x + 34, g.y + 15); say('植えた決まり', g.x + 40, g.y + 20, INK, 13); noStroke(); fill(...ORNG); ellipse(g.x + 150, g.y + 15, 12, 12); say('階段の見積もり', g.x + 162, g.y + 20, INK, 13); fill(190, 194, 192); ellipse(g.x + 280, g.y + 15, 8, 8); say('ほかの大きさ・人', g.x + 290, g.y + 20, INK, 13); let q = found01.length ? found01[found01.length - 1] : null; if (q) say('さっきの見積もり ' + fmtN(q.got) + '（植えた値 ' + fmtN(want01(q.spd, q.tall, q.who)) + '）', x + 16, y + h - 14, ORND, 13); else say('階段が 1 本終わるごとに、点が 1 つ増える', x + 16, y + h - 14, DIMC, 13);
}
function keyPressed() {
  if (commonKey('stop-distance', restart01)) { if (autoOn && own01) { own01 = false; begin01(); } return false; }
  if (key === 'm' || key === 'M') { own01 = !own01; autoOn = false; if (own01) leg01 = { at: 3.6, stop: 0.3, wait: 0, said: null }; else begin01(); return false; }
  if (key === ' ') { if (own01 && !leg01.said) { leg01.said = 'own'; mine01.push([leg01.at, spd01]); } return false; }
  if (key === RIGHT_ARROW) spd01 = Math.min(1.4, spd01 + 0.1); else if (key === LEFT_ARROW) spd01 = Math.max(0.1, spd01 - 0.1); else if (key === UP_ARROW) tall01 = Math.min(1.6, tall01 + 0.2); else if (key === DOWN_ARROW) tall01 = Math.max(0.4, tall01 - 0.2); else if (key === 'n' || key === 'N') who01++; else return false;
  autoOn = false; if (!own01) begin01(); return false;
}

// やってみよう
// 1. 階段が、緑の点線のまわりを行ったり来たりするのを見よう。はじめの 1 歩が大きいのはなぜ？
// 2. ↑ でロボットを大きくすると、止まってほしい距離は？
// 3. M で自分もためそう。ゆっくりと速いとで、距離は変わる？ 日によっても変わる？
// 4. ★ WOB01 を 0.4 に。答えがゆらぐ人では、見積もりはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let goals = [0.7, 1.1, 1.6]; check('距離 = 植えた値で、「近すぎる」がちょうど半分', goals.every((g) => near(tooNear01(g, g), 0.5))); check('近いほど「近すぎる」が増える', rangeN(30).every((i) => tooNear01(i * 0.1, 1.2) > tooNear01((i + 1) * 0.1, 1.2)));
  let many = goals.map((g) => rangeN(200).map((k) => guess01(fullStair01(g, 1000 + k, TRIALS01)))); check('階段 200 本の平均は、植えた距離にもどる（ずれ 0.03 m 未満）', goals.every((g, i) => Math.abs(meanOf(many[i]) - g) < 0.03)); check('1 本ずつにはばらつきがある（標準偏差 0.01〜0.15 m）', many.every((a) => { let s = Math.sqrt(varOf(a)); return s > 0.01 && s < 0.15; }));
  let lng = rangeN(200).map((k) => guess01(fullStair01(1.1, 1000 + k, 96))); check('4 倍たずねると、ばらつきが小さくなる', varOf(lng) < 0.6 * varOf(many[1])); check('速いほど、大きいほど、遠くで止まってほしい（植えた決まり）', want01(1.2, 1, 1) > want01(0.3, 1, 1) && want01(0.6, 1.4, 1) > want01(0.6, 0.6, 1));
  let est = SPEEDS01.map((s, i) => meanOf(rangeN(60).map((k) => guess01(fullStair01(want01(s, 1, 1), 77 * i + k, TRIALS01))))), slope = (est[3] - est[0]) / (SPEEDS01[3] - SPEEDS01[0]); check('見積もりから、速さの効き目 0.55 がもどる', Math.abs(slope - 0.55) < 0.06); let a = fullStair01(1, 5, 24), b = fullStair01(1, 5, 24); check('同じ種なら同じ階段', intHash([a.log.map((q) => q[0])]) === intHash([b.log.map((q) => q[0])])); reportSelfTest();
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
