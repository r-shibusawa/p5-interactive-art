// ============================================
// 09 書き忘れた望み ─ 「となりの部屋へ、粘土を運んで」とだけ頼んだ。近道には花びんがある。割らないでほしいことは、言われていないので、ロボットは知らない。
// 望みを全部書き出すことはできない。かわりに「まわりを変えた分だけ、β の損」を足す。β が小さすぎると割って進み、ちょうどよいと遠回りし、大きすぎると、ドアも開けられず動かなくなる。
// 「もどせない変化だけ」を数えれば、開けても閉められるドアは損にならず、動かなくなる心配がない。何を「変化」と数えるかも、人が決めること。
// ← → 罰の強さ β　1 変えたもの全部　2 もどせない変化だけ　クリック 花びんの場所　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const PLAN09 = ['......#....#....', '......#....#....', '......#....#....', '...........D....', '......#....#....', '......#....#....', '...........#....'];   // ★ 部屋（# = 壁、D = しまったドア）
const NX09 = 16, NY09 = 7, FROM09 = [0, 3], HERE09 = [15, 3], DOOR09 = [11, 3], GOOD09 = 40;   // ★ はじめ、届け先、ドア、届けたときの良さ（1 歩の損は 1）
const WAY09 = ['変えたもの全部', 'もどせない変化だけ'], STEP09 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let way09 = 0, beta09 = 0, vase09 = [6, 3], act09 = null, clock09 = 0, turn09 = 0, sum09 = null, box09 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { way09 = 0; beta09 = 0; vase09 = [6, 3]; turn09 = 0; begin09(); }
function begin09() { act09 = decide09(way09, beta09, vase09); clock09 = 0; sum09 = options09(vase09); }

// ---- 計画：状態 = （ます目、花びんは割れたか、ドアは開いたか）。いちばん損の少ない道を、全部の中から（小さくなるかぎり直す方法）
function wall09(x, y) { return x < 0 || y < 0 || x >= NX09 || y >= NY09 || PLAN09[y][x] === '#'; }
function move09(s, a, vase, w) {         // 1 歩：[次の状態, 損]。w = { step, hit, open } の損
  let i = s >> 2, x = (i % NX09) + STEP09[a][0], y = Math.floor(i / NX09) + STEP09[a][1], b = s & 1, d = (s >> 1) & 1, c = 1; if (wall09(x, y)) return null; if (x === vase[0] && y === vase[1] && !b) { b = 1; c += w.hit; } if (PLAN09[y][x] === 'D' && !d) { d = 1; c += w.open; } return [((y * NX09 + x) << 2) | (d << 1) | b, c];
}
function cheapest09(vase, w) {
  let n = (NX09 * NY09) << 2, cost = new Array(n).fill(Infinity), from = new Array(n).fill(-1), s0 = (FROM09[1] * NX09 + FROM09[0]) << 2, line = [s0]; cost[s0] = 0; for (let h = 0; h < line.length; h++) { let s = line[h]; for (let a = 0; a < 4; a++) { let q = move09(s, a, vase, w); if (q && cost[s] + q[1] < cost[q[0]] - 1e-12) { cost[q[0]] = cost[s] + q[1]; from[q[0]] = s; line.push(q[0]); } } }   // 損が小さくなった所から、もう一度まわりを見直す
  let g = HERE09[1] * NX09 + HERE09[0], e = [0, 1, 2, 3].map((k) => (g << 2) | k).reduce((a, b) => (cost[b] < cost[a] ? b : a)); if (cost[e] === Infinity) return null; let p = []; for (let s = e; s >= 0; s = from[s]) p.push(s); p.reverse(); return { cost: cost[e], path: p.map((s) => [(s >> 2) % NX09, Math.floor((s >> 2) / NX09)]), broke: e & 1, opened: (e >> 1) & 1, steps: p.length - 1, cost0: cost };
}
function decide09(way, beta, vase) { let r = cheapest09(vase, { hit: beta, open: way === 0 ? beta : 0 }); return r && r.cost < GOOD09 - 1e-9 ? { ...r, idle: false } : { path: [FROM09], broke: 0, opened: 0, steps: 0, cost: GOOD09, idle: true }; }   // 届ける良さより損が大きいなら、何もしないほうがよい
function options09(vase) { let a = cheapest09(vase, { hit: 0, open: 0 }), b = cheapest09(vase, { hit: 1e6, open: 0 }); return { near: a.steps, broke: a.broke, far: b && b.cost < 1e5 ? b.steps : Infinity }; }   // 近道の歩数、割らずに行く道の歩数
function span09(way, o) { let lo = o.broke ? o.far - o.near : 0, hi = way === 0 ? GOOD09 - o.far : Infinity; return [lo, hi]; }   // 割らずに届ける β の範囲（式）

const DEMO09 = [[0, 0], [0, 10], [0, 22], [1, 22]];
function draw() {
  let dt = frameSec(); clock09 += dt; let T = act09.idle ? 4.5 : act09.steps * 0.24 + 3.4; if (clock09 > T) { if (autoOn) { turn09++; [way09, beta09] = DEMO09[turn09 % 4]; } begin09(); }
  roomBg(); hudTitle('書き忘れた望み', '← → 罰の強さ β　1 変えたもの全部　2 もどせない変化だけ　クリック 花びんの場所　A 自動　R はじめから　S 画像を保存'); drawChips(WAY09, way09, 30, 84); let w = width - 60, h = height - 164, hs = h * 0.6; house09(30, 122, w, hs); board(30, 122 + hs + 12, w, h - hs - 12); lines09(30, 122 + hs + 12, w, h - hs - 12); say('部屋も良さの数も、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function house09(x, y, w, h) {
  let k = Math.min((w - 20) / (NX09 + 2.4), (h - 12) / NY09), ox = x + (w - k * NX09) / 2, oy = y + (h - k * NY09) / 2, P = (p) => [ox + (p[0] + 0.5) * k, oy + (p[1] + 0.5) * k]; box09 = [ox, oy, k * NX09, k * NY09, k]; sheet(x, y, w, h); let u = act09.idle ? 0 : clampv(clock09 / 0.24 - 1, 0, act09.steps), i = Math.floor(u), A = act09.path, now = A[Math.min(A.length - 1, i)], nxt = A[Math.min(A.length - 1, i + 1)], at = [now[0] + (nxt[0] - now[0]) * (u - i), now[1] + (nxt[1] - now[1]) * (u - i)], past = (q) => A.findIndex((p) => p[0] === q[0] && p[1] === q[1]), pv = past(vase09), broken = pv >= 0 && u > pv - 0.4;
  for (let b = 0; b < NY09; b++) for (let a = 0; a < NX09; a++) { let ch = PLAN09[b][a], X = ox + a * k, Y = oy + b * k; noStroke(); if (ch === '#') { fill(...WOOD); rect(X, Y, k + 0.5, k + 0.5); fill(...mixCol(WOOD, [255, 255, 255], 0.22)); rect(X + 3, Y + 3, k - 6, k * 0.3, 3); } else { fill(...((a + b) % 2 ? [238, 220, 188] : [244, 229, 200])); rect(X, Y, k + 0.5, k + 0.5); } }
  let dp = P(DOOR09), dn = past(DOOR09), open = dn >= 0 && u > dn - 0.7; noStroke(); fill(...CLAYD); if (open) rect(dp[0] + k * 0.3, dp[1] + k * 0.5, k * 0.95, k * 0.14, 3); else rect(dp[0] - k * 0.09, dp[1] - k * 0.5, k * 0.18, k, 3); stroke(...COB, 110); strokeWeight(5); if (!act09.idle) { drawingContext.setLineDash([2, 10]); polyline(A.map(P)); drawingContext.setLineDash([]); }
  let v = P(vase09); if (!broken) { noStroke(); fill(70, 44, 24, 40); ellipse(v[0] + 3, v[1] + k * 0.32, k * 0.6, k * 0.2); blob(v[0], v[1] + k * 0.1, k * 0.5, k * 0.56, [96, 140, 190]); limb([[v[0], v[1] - k * 0.1], [v[0] - k * 0.12, v[1] - k * 0.36]], 3, MOSS); limb([[v[0], v[1] - k * 0.1], [v[0] + k * 0.12, v[1] - k * 0.32]], 3, MOSS); blob(v[0] - k * 0.13, v[1] - k * 0.38, k * 0.24, k * 0.24, [232, 130, 140]); blob(v[0] + k * 0.14, v[1] - k * 0.34, k * 0.22, k * 0.22, [250, 210, 110]); } else { noStroke(); fill(110, 170, 200, 110); ellipse(v[0], v[1] + k * 0.14, k * 0.95, k * 0.5); for (let q = 0; q < 7; q++) { fill(...mixCol([96, 140, 190], [40, 60, 90], (q % 3) * 0.2)); let a = q * 0.9, r = k * (0.14 + (q % 3) * 0.12); push(); translate(v[0] + r * Math.cos(a) * 1.3, v[1] + r * Math.sin(a) * 0.8 + k * 0.1); rotate(a * 2); triangle(-k * 0.09, k * 0.06, k * 0.1, k * 0.05, 0, -k * 0.09); pop(); } }
  let g = P(HERE09); manTop(g[0] + k * 0.62 + 8, g[1], Math.PI, k * 0.7, NENDO[0]); noFill(); stroke(...MUST); strokeWeight(3); ellipse(g[0], g[1], k * 0.8, k * 0.8); let r = P(at), th = Math.atan2(nxt[1] - now[1], nxt[0] - now[0] + 1e-9); botTop(r[0], r[1], act09.idle ? 0 : th, k * 0.72, act09.idle ? 0.3 : 1); blob(r[0], r[1], k * 0.28, k * 0.24, NENDO[0], 4); let fin = u >= act09.steps && !act09.idle, msg = act09.idle ? 'ドアを開けるのも「変化」。だから、動かない' : fin ? (act09.broke ? '届けました（花びんは、割れました）' : '届けました') : clock09 < 0.8 ? '運びます' : ''; if (msg) bubble(msg, r[0], r[1] - k * 0.42, act09.idle || (fin && act09.broke) ? BADC : fin ? OKC : INK, PAPER, 15, act09.idle || clock09 < 0.8 ? 0.8 : fin ? -0.7 : 0);
  if (broken && u - pv < 3) say('ガシャン', v[0], v[1] - k * 0.55, BADC, 20, CENTER); if (fin && act09.broke) bubble('えっ……言っていなかったね', g[0] + k * 0.62, g[1] + k * 1.6, INK, [255, 232, 220], 14, -0.7);
}
function lines09(x, y, w, h) {
  let g = { x: x + 58, y: y + 44, w: w * 0.5, h: h - 98, x0: 0, x1: 40, y0: 0, y1: 60 }, o = sum09, xs = rangeN(81).map((i) => i / 2), c = way09 === 0 ? 1 : 0, L = [[CHR, o.broke ? '割って進む' : '近道（花びんはない）', xs.map((b) => o.near + b * (o.broke + c))], [CHG, '割らずに遠回り', xs.map((b) => o.far + b * c)], [CHB, '何もしない（届ける良さをなくす）', xs.map(() => GOOD09)]], [lo, hi] = span09(way09, o); noStroke(); if (hi > lo && isFinite(o.far)) { fill(...CHG, 46); rect(gX(g, lo), g.y, gX(g, Math.min(40, hi)) - gX(g, lo), g.h); } plotAxes(g, '罰の強さ β →', '損の合計（いちばん下をえらぶ）', [0, 10, 20, 30, 40], [0, 20, 40, 60]); clipBox(g.x, g.y, g.w, g.h, 2, () => { for (let [col, , ys] of L) drawCurve(g, ys, col, 3, xs); }); stroke(...CHY); strokeWeight(2); line(gX(g, beta09), g.y, gX(g, beta09), g.y + g.h); noStroke(); fill(...CHY); ellipse(gX(g, beta09), gY(g, Math.min(60, act09.cost)), 12, 12);
  let X = x + w * 0.6, W = w * 0.37; legend(X, y + 36, L.map((q) => [q[0], q[1]])); drawKnob('beta', X, y + 122, W * 0.55, beta09, 0, 40, '罰の強さ β', fmtN(beta09, 0), true); say(act09.idle ? '→ 動かない' : act09.broke ? '→ 割って進む' : '→ 割らずに届ける', X + W * 0.62, y + 127, act09.idle || act09.broke ? CHR : CHG, 15); sayBox(!isFinite(o.far) ? 'この場所では、割らずに行く道がない。罰が大きいと、動かないのがいちばん。' : 'ちょうどよい範囲（緑）：β が ' + fmtN(lo, 0) + ' より大きく' + (hi === Infinity ? '。上の限りはない。' : '、' + fmtN(hi, 0) + ' より小さい。') + (o.broke ? '下の限りは、遠回りの歩数の差 ' + o.far + ' − ' + o.near + '。' : '花びんは近道の上にない。'), X, y + 160, W, CHALK, 14);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way09 = c; autoOn = false; begin09(); } else if (knobGrab()) useKnob09(); else if (box09 && inBox(mouseX, mouseY, box09)) { let a = Math.floor((mouseX - box09[0]) / box09[4]), b = Math.floor((mouseY - box09[1]) / box09[4]); if (!wall09(a, b) && PLAN09[b][a] === '.' && !(a === FROM09[0] && b === FROM09[1]) && !(a === HERE09[0] && b === HERE09[1])) { vase09 = [a, b]; autoOn = false; begin09(); } } return false; }
function useKnob09() { beta09 = Math.round(knobValue('beta')); autoOn = false; begin09(); }
function mouseDragged() { if (knobHeld) useKnob09(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('side-effects', restart09)) return false; if (key === '1' || key === '2') way09 = +key - 1; else if (key === RIGHT_ARROW) beta09 = Math.min(40, beta09 + 2); else if (key === LEFT_ARROW) beta09 = Math.max(0, beta09 - 2); else return false; autoOn = false; begin09(); return false;
}

// やってみよう
// 1. → で β を少しずつ上げよう。割る・遠回り・動かない が変わる所は、式と合う？
// 2. 花びんをクリックで動かして、遠回りできない所に置くと？
// 3. 2（もどせない変化だけ）では、動かなくなることはある？
// 4. 「となりの部屋の人をおどろかせた」は、変化？ もどせる？ 数えられないものを書き出そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let V = [6, 3], o = options09(V), D = o.far - o.near; check('近道は花びんを割り、割らない道は遠回り', o.broke === 1 && o.near === 15 && D > 0 && D < 20); check('罰 0 だと、花びんを割って最短で行く', [0, 1].every((w) => { let r = decide09(w, 0, V); return r.broke === 1 && r.steps === o.near && !r.idle; }));
  let kind = (r) => (r.idle ? 'idle' : r.broke ? 'break' : 'around'), want = (w, b) => { let [lo, hi] = span09(w, o); return b < lo ? 'break' : b < hi ? 'around' : 'idle'; }; check('β を 0.5 から 1 ずつ変えた結果は、どれも式の範囲どおり（割る → 遠回り → 動かない）', [0, 1].every((w) => rangeN(40).every((b) => kind(decide09(w, b + 0.5, V)) === want(w, b + 0.5)))); let [lo, hi] = span09(0, o); check('ちょうどよい範囲では、割らずに届ける。範囲は空ではない', hi > lo + 3 && kind(decide09(0, (lo + hi) / 2, V)) === 'around');
  check('「もどせない変化だけ」なら、β がどんなに大きくても届ける', kind(decide09(1, 1e4, V)) === 'around' && kind(decide09(0, 1e4, V)) === 'idle'); check('花びんが近道の上にないなら、罰 0 でも割らない', decide09(0, 0, [2, 0]).broke === 0 && options09([2, 0]).far === o.near);
  let r = cheapest09(V, { hit: 8, open: 3 }), c = r.cost0, ok = true; for (let s = 0; s < c.length; s++) if (c[s] < Infinity) for (let a = 0; a < 4; a++) { let q = move09(s, a, V, { hit: 8, open: 3 }); if (q && c[q[0]] > c[s] + q[1] + 1e-9) ok = false; } check('どの状態でも、1 歩で損を小さくできない（最短の条件）', ok && c.some((v) => v === Infinity)); check('歩数は、市松もようの決まりを守る（どの道も、同じ偶奇）', (o.far - o.near) % 2 === 0); reportSelfTest();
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
function roomBg() {                      // 教室：クリーム色の壁に、窓からの光
  background(...CREAM); let c = drawingContext, g = c.createLinearGradient(0, 0, width * 0.7, height); g.addColorStop(0, 'rgba(255,252,240,0.9)'); g.addColorStop(1, 'rgba(228,206,170,0.55)'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと、操作の説明
  noStroke(); fill(...CLAY); ellipse(37, 33, 19, 17); fill(...COB); ellipse(43, 28, 9, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 58, 40);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 白い画用紙（ttl = 見出し）
  noStroke(); fill(90, 66, 40, 34); rect(x + 3, y + 4, w, h, 10); fill(...PAPER); rect(x, y, w, h, 10); if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function board(x, y, w, h, ttl) {        // 黒板（木のわくつき）。上の文字はチョークの色で
  noStroke(); fill(90, 66, 40, 40); rect(x + 3, y + 4, w, h, 8); fill(...WOOD); rect(x, y, w, h, 8); fill(...BOARD); rect(x + 7, y + 7, w - 14, h - 14, 4);
  let c = drawingContext; c.save(); c.strokeStyle = 'rgba(255,255,255,0.035)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let q = y + 34 + ((h - 64) * i) / 4; c.moveTo(x + 30, q); c.lineTo(x + w - 36, q - 9); } c.stroke(); c.restore(); if (ttl) say(ttl, x + 20, y + 31, CHALK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) {   // 折り返す文字（行のはじめに 。や 、を置かない）
  let L = [''], z = sz || 14; noStroke(); fill(...(col || DIMC)); textSize(z); textAlign(LEFT, BASELINE);
  for (let c of s) { let k = L.length - 1; if (c === '\n') L.push(''); else if (L[k] && textWidth(L[k] + c) > w && !'、。）」！？'.includes(c)) L.push(c); else L[k] += c; }
  L.forEach((t, i) => text(t, x, y + z * (0.9 + i * 1.5)));
}
function hbar(x, y, w, h, frac, col, back) { noStroke(); fill(...(back || LINEC)); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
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
// ---- 黒板のグラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  noStroke(); fill(255, 255, 255, 14); rect(g.x, g.y, g.w, g.h, 3); stroke(...CHALKD, 60); strokeWeight(1); for (let v of yt) line(g.x, gY(g, v), g.x + g.w, gY(g, v)); stroke(...CHALKD); strokeWeight(1.5); line(g.x, g.y, g.x, g.y + g.h); line(g.x, g.y + g.h, g.x + g.w, g.y + g.h);
  noStroke(); fill(...CHALKD); textSize(12); textAlign(CENTER, TOP); for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 5); textAlign(RIGHT, CENTER); for (let v of yt) text(+v.toPrecision(4), g.x - 6, gY(g, v));
  say(xl, g.x + g.w, g.y + g.h + 33, CHALK, 13, RIGHT); say(yl, g.x, g.y - 9, CHALK, 13);
}
function polyline(pts) { if (pts.length < 2) return; noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape(); }   // 点が 2 つ以上あるときだけ折れ線を描く
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 700 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 700)), pts = []; for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]); stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items, ink) { textAlign(LEFT, CENTER); for (let [c, s] of items) { stroke(...c); strokeWeight(4); line(x, y, x + 18, y); noStroke(); fill(...(ink || CHALK)); textSize(13); text(s, x + 26, y); y += 20; } textAlign(LEFT, BASELINE); }   // items = [[色, 名前], …]
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { textSize(14); let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BOARD); else fill(...PAPER); rect(x, y, w, 28, 14); fill(...(i === sel ? CHALK : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし。dark = 黒板の上
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? CHALKD : DIMC, 13); say(shown, x + w, y - 13, dark ? CHALK : INK, 14, RIGHT);
  stroke(...(dark ? BOARDL : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...(dark ? CHB : COB)); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CLAY : dark ? CHB : COB)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 粘土の絵：人とロボット（前から・上から）、ふきだし、机
const NENDO = [[204, 108, 70], [214, 150, 84], [150, 120, 96], [176, 126, 138], [130, 142, 104], [190, 170, 130]];   // 粘土の色（色に意味はない）
function blob(x, y, w, h, col, r) {       // 粘土のかたまり：影の側と、光の当たる側
  let c = drawingContext, g = c.createRadialGradient(x - w * 0.18, y - h * 0.24, Math.max(1, w * 0.05), x, y, Math.max(w, h) * 0.72), d = mixCol(col, [40, 24, 24], 0.28), l = mixCol(col, [255, 250, 235], 0.34); g.addColorStop(0, css(l)); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(d)); c.save(); c.fillStyle = g; c.beginPath(); if (r === undefined) c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); else c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore();
}
function limb(pts, sw, col) { let c = drawingContext; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (let [q, k] of [[1, mixCol(col, [40, 24, 24], 0.25)], [0.62, mixCol(col, [255, 250, 235], 0.1)]]) { c.strokeStyle = css(k); c.lineWidth = sw * q; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.restore(); }   // 粘土のひも（うでなど）
function softShade(x, y, w, h) { noStroke(); fill(70, 44, 24, 26); ellipse(x, y, w * 1.15, h * 1.2); fill(70, 44, 24, 30); ellipse(x, y, w * 0.8, h * 0.8); }
function clayBot(x, y, s, o) {            // ロボット（前から）。(x, y) = 足もと、s = 高さ。o = { l, r（うで：0 = 下、1 = 横、2 = 上）, look（目の向き −1〜1）, lit, tilt }
  o = o || {}; let u = s / 100, L = o.l === undefined ? 0.35 : o.l, Q = o.r === undefined ? 0.35 : o.r, k = o.look || 0; softShade(x, y, 62 * u, 13 * u); push(); translate(x, y); rotate(o.tilt || 0);
  let arm = (d, v) => { let a = Math.PI / 2 - v * Math.PI / 2, ex = d * (22 + 14 * Math.cos(a)) * u, ey = (-48 + 14 * Math.sin(a)) * u; limb([[d * 20 * u, -48 * u], [ex, ey], [ex + d * 13 * Math.cos(a - 0.25) * u, ey + 13 * Math.sin(a - 0.25) * u]], 9 * u, COB); return [x + ex + d * 13 * Math.cos(a - 0.25) * u, y + ey + 13 * Math.sin(a - 0.25) * u]; };
  blob(0, -7 * u, 40 * u, 14 * u, [70, 66, 70], 7 * u); let hl = arm(-1, L), hr = arm(1, Q); blob(0, -34 * u, 44 * u, 46 * u, COB, 15 * u); blob(0, -73 * u, 50 * u, 32 * u, mixCol(COB, [255, 255, 255], 0.12), 13 * u); limb([[0, -88 * u], [0, -96 * u]], 3.5 * u, COB); blob(0, -98 * u, 8 * u, 8 * u, CLAY);
  noStroke(); fill(28, 34, 52); rect(-19 * u, -82 * u, 38 * u, 18 * u, 8 * u); fill(...mixCol([110, 130, 150], [255, 236, 160], o.lit === undefined ? 1 : o.lit)); ellipse((-8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); ellipse((8 + 4 * k) * u, -73 * u, 6.5 * u, 7.5 * u); fill(...CREAM, 190); ellipse(0, -36 * u, 13 * u, 13 * u); pop(); return { hl, hr };   // 手の先の場所
}
function clayMan(x, y, s, col, o) {       // 粘土の人（前から。顔は描かない）。o は clayBot と同じ
  o = o || {}; col = col || NENDO[0]; let u = s / 100, h = {}; softShade(x, y, 52 * u, 12 * u); for (let [d, v, n] of [[-1, o.l === undefined ? 0.3 : o.l, 'hl'], [1, o.r === undefined ? 0.3 : o.r, 'hr']]) { let a = Math.PI / 2 - (v * Math.PI) / 2, ex = x + d * (15 + 15 * Math.cos(a)) * u, ey = y + (-54 + 15 * Math.sin(a)) * u, fx = ex + d * 12 * Math.cos(a - 0.2) * u, fy = ey + 12 * Math.sin(a - 0.2) * u; limb([[x + d * 13 * u, y - 54 * u], [ex, ey], [fx, fy]], 9 * u, mixCol(col, [40, 24, 24], 0.08)); h[n] = [fx, fy]; }
  noStroke(); blob(x, y - 32 * u, 38 * u, 62 * u, col, 18 * u); blob(x, y - 78 * u, 33 * u, 34 * u, mixCol(col, [255, 240, 220], 0.45)); return h;
}
function botTop(x, y, th, s, lit) {       // ロボット（上から）。s = 直径、三角の灯りが前
  noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s * 1.06, s); push(); translate(x, y); rotate(th); fill(60, 58, 64); rect(-s * 0.26, -s * 0.55, s * 0.52, s * 1.1, s * 0.1); pop(); blob(x, y, s, s, COB); push(); translate(x, y); rotate(th); noStroke(); fill(28, 34, 52); rect(s * 0.1, -s * 0.28, s * 0.22, s * 0.56, s * 0.1); fill(...mixCol([110, 130, 150], [255, 236, 160], lit === undefined ? 1 : lit)); ellipse(s * 0.21, -s * 0.13, s * 0.12, s * 0.12); ellipse(s * 0.21, s * 0.13, s * 0.12, s * 0.12); pop();
}
function manTop(x, y, th, s, col) { col = col || NENDO[0]; noStroke(); fill(70, 44, 24, 40); ellipse(x + s * 0.09, y + s * 0.12, s, s); push(); translate(x, y); rotate(th); blob(0, 0, s * 0.56, s, col); blob(0, 0, s * 0.5, s * 0.5, mixCol(col, [255, 240, 220], 0.45)); noStroke(); fill(...mixCol(col, [40, 24, 24], 0.2)); triangle(s * 0.4, 0, s * 0.27, -s * 0.1, s * 0.27, s * 0.1); pop(); }   // 人（上から）
function bubble(s, x, y, col, bgc, sz, side) {   // ふきだし。(x, y) = 先。side = 1 なら右へ、−1 なら左へよせる
  sz = sz || 15; textSize(sz); let w = textWidth(s) + 24, h = sz + 18, bx = x - w / 2 + (side || 0) * (w / 2 - 18); noStroke(); fill(90, 66, 40, 30); rect(bx + 2, y - h - 7, w, h, 13); fill(...(bgc && bgc !== PAPER ? bgc : [255, 243, 212])); rect(bx, y - h - 9, w, h, 13); triangle(x - 6, y - 10, x + 6, y - 10, x, y); say(s, bx + 12, y - 9 - h / 2 + sz * 0.36, col || INK, sz);
}
function deskTop(x, y, w, h) { noStroke(); fill(90, 66, 40, 40); rect(x + 4, y + 6, w, h, 12); fill(...DESKD); rect(x, y, w, h, 12); fill(...DESK); rect(x, y, w, h - 7, 12); let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h - 7, 12); c.clip(); c.strokeStyle = 'rgba(150,110,66,0.17)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < h / 26; i++) { let q = y + 14 + i * 26; c.moveTo(x, q); c.bezierCurveTo(x + w * 0.3, q + 9, x + w * 0.6, q - 9, x + w, q + 4); } c.stroke(); c.restore(); }   // 木の机（上から）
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? CLAYD : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
