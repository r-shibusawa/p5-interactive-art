// ============================================
// 05 いつ聞く？ ─ 粘土の作品を「窯へ」か「練り直し」に分けるロボット。自信のないときだけ先生に聞きたい。でも、聞けば聞くほど、先生の答えは雑になる（模型）。
// 自信 p は 0.5〜1 に一様。聞く割合 q のときの 1 個あたりの損 = 聞かない分のまちがい (1 − q)²/4 + q ×（聞く手間 + 先生のまちがい）。先生の正しさ = 0.97 −（つかれやすさ）× q。
// 「つかれを知らない」しくみは聞きすぎる。1 回聞くことが、ほかの全部の答えも少し雑にするから、いちばんよい割合は、それより小さい。
// 1〜4 決め方　← → 聞く割合を自分で　↑↓ つかれやすさ　Z X 聞く手間　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const RIGHT05 = 0.97;                    // ★ つかれていない先生の、正しい割合
const WAY05 = ['聞かない', 'いつも聞く', 'つかれを知らない', 'つかれも見こむ'];
let way05 = 3, own05 = 0.4, tire05 = 0.25, fee05 = 0.05, line05 = [], tally05 = null, recent05 = [], next05 = 0, clock05 = 0, serial05 = 0, ask05 = null, past05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { way05 = 3; own05 = 0.4; tire05 = 0.25; fee05 = 0.05; clock05 = 0; past05 = []; begin05(); }
function begin05() { seedRng(51); line05 = []; tally05 = { n: 0, loss: 0, asks: 0, bad: 0 }; recent05 = []; next05 = 0; ask05 = null; serial05 = 0; for (let k = 0; k < 4; k++) line05.push(piece05(0.36 - k * 0.12)); }

// ---- 損の式（まちがい 1 回の損を 1 とする）
function loss05(q, tire, fee) { return ((1 - q) * (1 - q)) / 4 + q * (fee + 1 - RIGHT05 + tire * q); }
function naive05(tire, fee) { return clampv((0.5 - fee - (1 - RIGHT05)) / 0.5, 0, 1); }          // 先生はいつも 0.97 正しいと思って、1 個ずつ得なほうを選ぶ
function aware05(tire, fee) { return clampv((0.5 - fee - (1 - RIGHT05)) / (0.5 + tire), 0, 1); }   // いまの先生の正しさに合わせて、1 個ずつ得なほうを選ぶ（つり合う所）
function best05(tire, fee) { return clampv((0.5 - fee - (1 - RIGHT05)) / (0.5 + 2 * tire), 0, 1); }   // 損の式がいちばん小さい所：1 回聞くと、ほかの答えも雑になるぶんまで入れる
function share05() { return way05 === 0 ? 0 : way05 === 1 ? 1 : way05 === 2 ? naive05(tire05, fee05) : way05 === 3 ? best05(tire05, fee05) : own05; }
function cutOf05(q) { return 0.5 + q / 2; }   // 聞く割合 q ＝ 自信がこの線より低いとき聞く
function judge05(p, q, load, u, v) { let asks = p < cutOf05(q); return { asks, wrong: asks ? u > RIGHT05 - tire05 * load : u > p, busy: v }; }   // load = 最近の聞いた割合
function piece05(x) { serial05++; let good = rnd() < 0.55; return { x, p: 0.5 + 0.5 * rnd(), good, u: rnd(), kind: rndInt(3), col: NENDO[rndInt(6)], state: 0, y: 0, id: serial05 }; }
function load05() { return recent05.length ? meanOf(recent05) : share05(); }

function tick05(dt) {
  clock05 += dt; if (autoOn) { let k = [3, 2, 1, 0][Math.floor(clock05 / 14) % 4]; if (k !== way05) { way05 = k; begin05(); } } let stop = ask05 && ask05.t < 0.75; if (ask05) { ask05.t += dt; if (ask05.t > 1.5) ask05 = null; } if (!stop) { let v = 0.17 * dt; for (let c of line05) if (c.state === 0) c.x += v; next05 += v; if (next05 > 0.12) { next05 -= 0.12; line05.push(piece05(0)); } }
  for (let c of line05) { if (c.state === 0 && c.x >= 0.5) { let r = judge05(c.p, share05(), load05(), c.u); recent05.push(r.asks ? 1 : 0); if (recent05.length > 30) recent05.shift(); tally05.n++; tally05.asks += r.asks ? 1 : 0; tally05.bad += r.wrong ? 1 : 0; tally05.loss += (r.wrong ? 1 : 0) + (r.asks ? fee05 : 0); c.r = r; c.state = r.asks ? 1 : 2; c.t = 0; if (r.asks) ask05 = { t: 0, c }; } else if (c.state === 1 && (!ask05 || ask05.c !== c || ask05.t > 0.75)) { c.state = 2; c.t = 0; } else if (c.state === 2) c.t += dt; } line05 = line05.filter((c) => c.state < 2 || c.t < 2.4);
}
function draw() {
  tick05(frameSec()); roomBg(); hudTitle('いつ聞く？', '1〜4 決め方　← → 聞く割合を自分で　↑↓ つかれやすさ　Z X 聞く手間　A 自動　R はじめから　S 画像を保存'); drawChips(WAY05, way05, 30, 84);
  let w = width - 60, h = height - 164, hb = h * 0.53; belt05(30, 122, w, hb); board(30, 122 + hb + 12, w, h - hb - 12); bowl05(30, 122 + hb + 12, w, h - hb - 12); say('先生も作品も合成。「聞くほど雑になる」形と数は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function pot05(x, y, s, c) { let q = c.good ? 0 : 0.16; push(); translate(x, y); rotate(q * Math.sin(c.id * 2.3)); if (c.kind === 0) { blob(0, 0, s, s * 0.9, c.col); noStroke(); fill(60, 40, 30, 150); ellipse(0, -s * 0.36, s * 0.62, s * 0.18); } else if (c.kind === 1) { blob(0, s * 0.1, s * 0.8, s * 0.7, c.col); blob(0, -s * 0.34, s * 0.4, s * 0.34, c.col); } else { blob(0, s * 0.18, s * 1.1, s * 0.5, c.col); noStroke(); fill(60, 40, 30, 120); ellipse(0, s * 0.02, s * 0.85, s * 0.2); } if (!c.good) { stroke(60, 36, 28); strokeWeight(2); line(-s * 0.06, -s * 0.2, s * 0.06, s * 0.05); line(s * 0.06, s * 0.05, -s * 0.03, s * 0.28); } pop(); }
function belt05(x, y, w, h) {
  sheet(x, y, w, h); let Y = y + h * 0.66, X = (u) => x + 30 + u * (w - 60), s = h * 0.2; noStroke(); fill(120, 108, 98); rect(x + 14, Y + s * 0.46, w * 0.53, 16, 8); fill(150, 138, 126); let off = (clock05 * 40) % 24; clipBox(x + 14, Y + s * 0.46, w * 0.53, 16, 8, () => { noStroke(); for (let i = -1; i < w * 0.53 / 24 + 1; i++) rect(x + 14 + i * 24 + off, Y + s * 0.46, 10, 16); });
  for (let [k, t, c] of [[0, '窯へ', CLAY], [1, '練り直し', COB]]) { let bx = X(0.84), by = y + h * (k ? 0.74 : 0.34); noStroke(); fill(90, 66, 40, 36); rect(bx - 66 + 4, by - 40 + 5, 190, 92, 12); fill(...mixCol(c, [255, 255, 255], 0.72)); rect(bx - 66, by - 40, 190, 92, 12); fill(...mixCol(c, [255, 255, 255], 0.3)); rect(bx - 66, by + 42, 190, 10, 0, 0, 12, 12); say(t, bx + 112, by - 16, c === CLAY ? CLAYD : COBD, 15, RIGHT); }
  let bx = X(0.56); clayBot(bx, Y + s * 0.95, h * 0.6, { r: 0.9, l: 0.9, look: ask05 ? 1 : -0.4 }); for (let c of line05) { let px = X(c.x), py = Y; if (c.state === 1) { px = X(0.52); py = Y - s * 0.9; } if (c.state === 2) { let u = smooth01(c.t / 0.7), up = (c.good !== c.r.wrong) ? 0 : 1, tx = X(0.84) - 30 + ((c.id * 37) % 80), ty = y + h * (up ? 0.74 : 0.34) + 12; px = X(0.52) + (tx - X(0.52)) * u; py = Y + (ty - Y) * u - Math.sin(Math.PI * u) * h * 0.16; } pot05(px, py, s * 0.72, c); if (c.state === 0 && c.x > 0.04) say('自信 ' + fmtN(c.p * 100, 0) + '%', px, Y - s * 0.72, c.p < cutOf05(share05()) ? BADC : DIMC, 13, CENTER); if (c.state === 2 && c.t > 0.75) say(c.r.wrong ? '✗' : '✓', px + s * 0.42, py - s * 0.2, c.r.wrong ? BADC : OKC, 20, CENTER); }
  let L = load05(), acc = RIGHT05 - tire05 * L, mx = X(0.69); clayMan(mx, y + h * 0.95, h * 0.5, NENDO[0], { l: ask05 ? 1.3 : 0.3 }); if (ask05) { bubble(ask05.t < 0.4 ? 'どっち？' : ask05.c.r.wrong !== ask05.c.good ? 'これは窯へ' : '練り直しだね', ask05.t < 0.4 ? bx : mx, ask05.t < 0.4 ? y + h * 0.27 : y + h * 0.42, INK, PAPER, 16); }
  say('最近、聞いた割合 ' + fmtN(L * 100, 0) + '%　→　先生の答えの正しさ ' + fmtN(acc * 100, 0) + '%', x + 18, y + 30, INK, 16); hbar(x + 18, y + 40, 330, 9, acc, acc > 0.88 ? MOSS : CLAY); say('ひびのある作品は、練り直し。ひびが見えにくいと、自信が下がる。赤い数字 = 先生に聞く', x + 18, y + h - 14, DIMC, 13);
}
function bowl05(x, y, w, h) {
  let g = { x: x + 62, y: y + 42, w: w * 0.46, h: h - 96, x0: 0, x1: 1, y0: 0, y1: 0.4 }, qs = rangeN(61).map((i) => i / 60), q = share05(); plotAxes(g, '聞く割合 q →', '1 個あたりの損', [0, 0.25, 0.5, 0.75, 1], [0, 0.1, 0.2, 0.3, 0.4]); drawCurve(g, qs.map((v) => ((1 - v) * (1 - v)) / 4), CHB, 2, qs); drawCurve(g, qs.map((v) => v * (fee05 + 1 - RIGHT05 + tire05 * v)), CHR, 2, qs); drawCurve(g, qs.map((v) => loss05(v, tire05, fee05)), CHALK, 4, qs);
  noStroke(); fill(...CHY); starAt(gX(g, best05(tire05, fee05)), gY(g, loss05(best05(tire05, fee05), tire05, fee05)), 10); let n = naive05(tire05, fee05); noFill(); stroke(...CHY); strokeWeight(2.5); ellipse(gX(g, n), gY(g, loss05(n, tire05, fee05)), 14, 14); stroke(...CHG); strokeWeight(2); line(gX(g, q), g.y, gX(g, q), g.y + g.h); if (tally05.n > 5) { noStroke(); fill(...CHG); ellipse(gX(g, q), gY(g, tally05.loss / tally05.n), 13, 13); }
  let X = x + w * 0.55, W = w * 0.41; legend(X, y + 34, [[CHALK, '損の合計'], [CHB, '聞かずに間違えた分'], [CHR, '聞く手間と、先生の間違い']]); let X2 = X + W * 0.55; noStroke(); fill(...CHY); starAt(X2 + 9, y + 34, 9); say('いちばんよい ' + fmtN(best05(tire05, fee05)), X2 + 26, y + 39, CHALK, 13); noFill(); stroke(...CHY); strokeWeight(2.5); ellipse(X2 + 9, y + 54, 12, 12); say('つかれを知らない ' + fmtN(n), X2 + 26, y + 59, CHALK, 13); noStroke(); fill(...CHG); ellipse(X2 + 9, y + 74, 12, 12); say('いまの実測（' + tally05.n + ' 個）', X2 + 26, y + 79, CHALK, 13);
  drawKnob('ask', X, y + 128, W * 0.3, q, 0, 1, '聞く割合', fmtN(q), true); drawKnob('tire', X + W * 0.35, y + 128, W * 0.3, tire05, 0, 0.6, 'つかれやすさ', fmtN(tire05), true); drawKnob('fee', X + W * 0.7, y + 128, W * 0.3, fee05, 0, 0.4, '聞く手間', fmtN(fee05), true);
  say('実測の損 ' + (tally05.n ? fmtN(tally05.loss / tally05.n) : '—') + '　式の損 ' + fmtN(loss05(q, tire05, fee05)) + '　間違い ' + tally05.bad + ' / ' + tally05.n, X, y + 168, CHG, 14); if (h > 250) sayBox('自信が ' + fmtN(cutOf05(q) * 100, 0) + ' % より低いときだけ聞く。答える人の手間と正しさは、ただではない。', X, y + 196, W, CHALKD, 13);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way05 = c; autoOn = false; begin05(); } else if (knobGrab()) useKnob05(); return false; }
function useKnob05() { let v = knobValue(knobHeld); if (knobHeld === 'ask') { way05 = -1; own05 = v; } else if (knobHeld === 'tire') tire05 = v; else fee05 = v; autoOn = false; begin05(); }
function mouseDragged() { if (knobHeld) useKnob05(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('when-to-ask', restart05)) return false; if (key >= '1' && key <= '4') way05 = +key - 1; else if (key === LEFT_ARROW || key === RIGHT_ARROW) { own05 = clampv(share05() + (key === RIGHT_ARROW ? 0.05 : -0.05), 0, 1); way05 = -1; } else if (key === UP_ARROW) tire05 = Math.min(0.6, tire05 + 0.05); else if (key === DOWN_ARROW) tire05 = Math.max(0, tire05 - 0.05); else if (key === 'x' || key === 'X') fee05 = Math.min(0.4, fee05 + 0.05); else if (key === 'z' || key === 'Z') fee05 = Math.max(0, fee05 - 0.05); else return false; autoOn = false; begin05(); return false;
}

// やってみよう
// 1. ↓ でつかれやすさを 0 に。3 と 4 の答えは同じになる？
// 2. X で聞く手間をふやすと、星はどちらへ動く？ いつ「聞かない」がいちばんよくなる？
// 3. 全部のロボットが同じ 1 人の先生に聞くと、何が起こる？
// 4. 118 の「手を出す・聞く・黙っている」は 1 回の決め方。ここは、聞くことが先の答えまで変える

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let grid = [[0, 0.05], [0.25, 0.05], [0.4, 0.2], [0.6, 0]], qs = rangeN(2001).map((i) => i / 2000), low = grid.map(([t, f]) => qs[argMax(qs.map((q) => -loss05(q, t, f)))]);
  check('いちばんよい割合の式は、2001 点の総当たりと同じ', grid.every(([t, f], i) => near(best05(t, f), low[i], 0.001))); check('つかれを知らない ＞ いまの正しさに合わせる ＞ いちばんよい（つかれやすさ ＞ 0 のとき）', grid.slice(1).every(([t, f]) => naive05(t, f) > aware05(t, f) + 0.01 && aware05(t, f) > best05(t, f) + 0.01)); check('原因を消す（つかれやすさ 0）と、3 つとも同じ答え', near(naive05(0, 0.05), best05(0, 0.05)) && near(aware05(0, 0.05), best05(0, 0.05)));
  let a = aware05(0.25, 0.05); check('つり合う所では、線ちょうどの自信のとき、聞く損と聞かない損が等しい', near(1 - cutOf05(a), 0.05 + 1 - (RIGHT05 - 0.25 * a), 1e-9));
  let keep = [tire05, fee05]; tire05 = 0.25; fee05 = 0.05; let sim = (q, n) => { seedRng(8); let s = 0, s2 = 0; for (let i = 0; i < n; i++) { let r = judge05(0.5 + 0.5 * rnd(), q, q, rnd()), l = (r.wrong ? 1 : 0) + (r.asks ? fee05 : 0); s += l; s2 += l * l; } let m = s / n; return [m, Math.sqrt((s2 / n - m * m) / n)]; }, S = [0, 0.42, 0.84, 1].map((q) => [q, ...sim(q, 20000)]); check('損の式は、2 万個のシミュレーションと合う（標準誤差の 4 倍以内）', S.every(([q, m, e]) => near(m, loss05(q, 0.25, 0.05), 4 * e)));
  check('そのシミュレーションでも、いちばんよい割合が 4 つの中でいちばん損が小さい', S[1][1] < Math.min(S[0][1], S[2][1], S[3][1]) - 0.02); check('聞く手間が大きすぎると、聞かないのがいちばん', best05(0.25, 0.48) === 0 && naive05(0.25, 0.48) === 0); [tire05, fee05] = keep; check('手間とつかれやすさがふえるほど、聞く割合はへる', best05(0.3, 0.05) < best05(0.2, 0.05) && best05(0.25, 0.1) < best05(0.25, 0.05)); reportSelfTest();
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
// ---- 望みの輪：望み = 2 つの重みの向き（長さは 1 に決める）。輪の上の RINGN 個の向きに、確からしさを置く
const RINGN = 120;
const RDIR = Array.from({ length: RINGN }, (_, i) => [Math.cos((2 * Math.PI * i) / RINGN), Math.sin((2 * Math.PI * i) / RINGN)]);   // 向き i の重み（横、たて）
function sigm(z) { return 1 / (1 + Math.exp(-clampv(z, -500, 500))); }   // ロジスティック関数
function flatRing() { return new Array(RINGN).fill(1 / RINGN); }           // 何も知らないとき
function bayes(p, like) { let q = p.map((v, i) => v * like[i]), s = sumOf(q); return s > 1e-300 ? q.map((v) => v / s) : p.slice(); }   // ベイズの式：かけて、合計を 1 に
function bitsOf(p) { let h = 0; for (let v of p) if (v > 0) h -= v * Math.log2(v); return h; }   // あいまいさ（エントロピー、ビット）
function ringMean(p) { let x = 0, y = 0; for (let i = 0; i < p.length; i++) { x += p[i] * RDIR[i][0]; y += p[i] * RDIR[i][1]; } return [x, y]; }   // 望みの平均（長さ ≤ 1。長いほど、はっきり）
function ringWay(p) { let m = ringMean(p); return Math.atan2(m[1], m[0]); }
function turnGap(a, b) { return Math.abs(angDiff(a, b)); }
function drawRing(cx, cy, r, p, col, truth, dark) {   // 輪の外へのびる棒 = 確からしさ。旗 = 植えた望み。矢印 = 見積もり
  let top = Math.max(...p), m = ringMean(p), c = drawingContext; noFill(); stroke(...(dark ? CHALKD : ASH)); strokeWeight(1.2); ellipse(cx, cy, 2 * r, 2 * r); c.save(); c.strokeStyle = css(col, 0.95); c.lineWidth = Math.max(1.5, (2 * Math.PI * r) / RINGN * 0.8); c.beginPath(); for (let i = 0; i < p.length; i++) { let h = r * 0.55 * Math.min(1, p[i] / Math.max(top, 0.02)), [a, b] = RDIR[i]; c.moveTo(cx + a * r, cy - b * r); c.lineTo(cx + a * (r + h), cy - b * (r + h)); } c.stroke(); c.restore();
  if (truth !== undefined && truth !== null) { let x = cx + Math.cos(truth) * r * 0.86, y = cy - Math.sin(truth) * r * 0.86; noStroke(); fill(...(dark ? CHY : MUSTD)); starAt(x, y, Math.max(6, r * 0.13)); } if (Math.hypot(...m) > 0.02) arrowTo(cx, cy, cx + m[0] * r * 0.74, cy - m[1] * r * 0.74, col, Math.max(2, r * 0.035), Math.max(8, r * 0.13));
}
function starAt(x, y, r) { beginShape(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; vertex(x + q * Math.cos(a), y + q * Math.sin(a)); } endShape(CLOSE); }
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
