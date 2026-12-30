// ============================================
// 03 ほめる・しかる ─ 先生はロボットの 1 歩ごとに、ゴールへ近づけば「いいね」、はなれれば「ちがうよ」と言う。同じことばを、2 台のロボットがちがう意味に受けとる。
// 左は「いいね = ごほうびの点」と思い、点の合計がいちばんふえる動きを計画する。右は「いいね = 前より良くなった印」と思い、その場でいちばんほめられる 1 歩をえらぶ。
// ほめる強さが、しかる強さより大きいと、左のロボットには「行ったり来たりして、何度もほめられる」くせがつく。先生の言い方は、この教材で決めた模型。
// ← → しかる強さ　↑↓ 先を見る割合 γ　クリック スタートの場所　スペース 一時停止　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（粘土の教室：クリーム色の机、緑の黒板とチョーク、赤い粘土の人、青い粘土のロボット）
const CREAM = [244, 235, 216], PAPER = [255, 251, 241], DESK = [226, 200, 160], DESKD = [196, 164, 120];   // 部屋の壁、白い紙、机、机のふち
const INK = [54, 44, 38], DIMC = [106, 90, 78], LINEC = [221, 208, 186];     // 文字、小さい文字、線
const CLAY = [204, 108, 70], CLAYD = [152, 66, 36], COB = [56, 92, 182], COBD = [34, 62, 140];   // 赤い粘土（人）、青い粘土（ロボット）と、その文字用のこい色
const BOARD = [46, 88, 72], BOARDL = [58, 102, 84], WOOD = [168, 122, 76], CHALK = [246, 244, 230], CHALKD = [186, 208, 194];   // 黒板、黒板の明るい所、木のわく、チョーク、うすいチョーク
const CHR = [250, 172, 140], CHB = [160, 198, 252], CHY = [252, 222, 120], CHG = [172, 226, 160];   // 色チョーク：赤・青・黄・緑
const MOSS = [112, 152, 92], MOSSD = [60, 100, 50], MUST = [228, 176, 66], MUSTD = [140, 92, 8], ASH = [150, 142, 134], OKC = [40, 104, 62], BADC = [176, 34, 44];

const NX03 = 7, NY03 = 5, DOOR03 = 6, WALLS03 = [[3, 1], [3, 2], [3, 3]];   // ★ 教室のます目、ゴールのます（右上）、机（通れない）
const GO03 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let scold03 = 0.3, look03 = 0.95, from03 = 28, bots03 = [], clock03 = 0, hold03 = false, plan03 = null, geo03 = [], turn03 = 0, wait03 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { scold03 = 0.3; look03 = 0.95; from03 = 28; turn03 = 0; hold03 = false; begin03(); }
function begin03() { let F = heard03(1, scold03, 0.15, 8, 7); plan03 = [asScore03(F, look03), asBetter03(F)]; bots03 = plan03.map((a) => ({ a, at: from03, was: from03, u: 1, sum: 0, log: [0], seen: [from03], done: false, last: 0 })); clock03 = 0; wait03 = 0; }

// ---- 教室と、先生のことば
function open03(x, y) { return x >= 0 && y >= 0 && x < NX03 && y < NY03 && !WALLS03.some((q) => q[0] === x && q[1] === y); }
const NEXT03 = Array.from({ length: NX03 * NY03 }, (_, i) => GO03.map((d) => { let x = (i % NX03) + d[0], y = Math.floor(i / NX03) + d[1]; return open03(x, y) ? y * NX03 + x : i; }));   // となりのますの表（壁と机の前では、動けない）
function goTo03(i, a) { return NEXT03[i][a]; }
const FAR03 = (() => { let d = new Array(NX03 * NY03).fill(99), q = [DOOR03]; d[DOOR03] = 0; while (q.length) { let i = q.shift(); for (let a = 0; a < 4; a++) { let j = goTo03(i, a); if (d[j] === 99) { d[j] = d[i] + 1; q.push(j); } } } return d; })();   // ゴールまでの歩数
function praise03(i, a, good, bad) { return FAR03[goTo03(i, a)] < FAR03[i] ? good : -bad; }   // 近づけば +good、はなれるか、ぶつかれば −bad
function heard03(good, bad, shake, n, seed) { rngPush(seed * 77); let F = rangeN(NX03 * NY03).map((i) => rangeN(4).map((a) => { let s = 0; for (let k = 0; k < n; k++) s += praise03(i, a, good, bad) + shake * randn(); return s / n; })); rngPop(); return F; }   // どのますのどの 1 歩も n 回ずつためして、聞いたことばの平均
// ---- 受けとり方：点だと思う（合計を最大に）／ 前より良い印だと思う（その場でいちばんの 1 歩）
function asBetter03(F) { return F.map((f) => argMax(f)); }
function values03(F, gam) {              // これから先の点の合計（γ で割り引く）を、くり返し計算で
  let v = new Array(F.length).fill(0); for (let it = 0; it < 900; it++) { let m = 0; for (let i = 0; i < v.length; i++) { if (i === DOOR03 || FAR03[i] === 99) continue; let b = -1e9; for (let a = 0; a < 4; a++) b = Math.max(b, F[i][a] + gam * v[NEXT03[i][a]]); m = Math.max(m, Math.abs(b - v[i])); v[i] = b; } if (m < 1e-9) break; } return v;
}
function asScore03(F, gam) { let v = values03(F, gam); return F.map((f, i) => argMax([0, 1, 2, 3].map((a) => f[a] + gam * v[goTo03(i, a)]))); }
function walk03(plan, from, n) { let i = from, out = [i]; for (let k = 0; k < n && i !== DOOR03; k++) { i = goTo03(i, plan[i]); out.push(i); } return out; }
function edge03(gam) { return gam + gam * gam - 1; }   // しかる強さ ÷ ほめる強さ が、これより小さいと、行ったり来たりが得になる

function tick03(dt) {
  clock03 += dt; for (let b of bots03) { if (b.done) continue; b.u += dt * 2.6; if (b.u >= 1) { if (b.at === DOOR03) { b.done = true; continue; } if (b.log.length > 60) { b.done = true; continue; } b.was = b.at; let a = b.a[b.at]; b.last = praise03(b.at, a, 1, scold03); b.sum += b.last; b.log.push(b.sum); b.at = goTo03(b.at, a); b.seen.push(b.at); b.u = 0; } }
  if (bots03.every((b) => b.done)) { wait03 += dt; if (wait03 > 2.5) { if (autoOn) { turn03++; scold03 = [0.3, 1, 0.6][turn03 % 3]; from03 = [28, 14, 30][turn03 % 3]; } begin03(); } }
}
function draw() {
  if (!hold03) tick03(frameSec()); roomBg(); hudTitle('ほめる・しかる', '← → しかる強さ　↑↓ 先を見る割合 γ　クリック スタートの場所　スペース 一時停止　A 自動　R はじめから　S 画像を保存');
  let w = width - 60, h = height - 118, hw = (w - 16) / 2, hh = h * 0.6; for (let k of [0, 1]) class03(k, 30 + k * (hw + 16), 82, hw, hh); board(30, 82 + hh + 12, w, h - hh - 14); sums03(30, 82 + hh + 12, w, h - hh - 14); say('先生は合成。ことばの出し方は、この教材で決めた模型', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function class03(k, x, y, w, h) {
  sheet(x, y, w, h, k ? '「前より良くなった印」と受けとる' : '「ごほうびの点」と受けとる'); let s = Math.min((w - 110) / NX03, (h - 50) / NY03), ox = x + 14, oy = y + 38 + (h - 50 - s * NY03) / 2, P = (i) => [ox + ((i % NX03) + 0.5) * s, oy + (Math.floor(i / NX03) + 0.5) * s], b = bots03[k]; if (!geo03[k]) geo03[k] = {}; geo03[k] = { ox, oy, s };
  for (let i = 0; i < NX03 * NY03; i++) { let p = P(i); noStroke(); if (!open03(i % NX03, Math.floor(i / NX03))) { deskTop(p[0] - s * 0.46, p[1] - s * 0.46, s * 0.92, s * 0.92); continue; } let n = b.seen.filter((v) => v === i).length; fill(...mixCol([240, 224, 194], k ? [160, 186, 236] : [246, 160, 120], n / 7)); rect(p[0] - s / 2 + 1.5, p[1] - s / 2 + 1.5, s - 3, s - 3, 5); if (i !== DOOR03) { let d = GO03[b.a[i]]; arrowTo(p[0] - d[0] * s * 0.13, p[1] - d[1] * s * 0.13, p[0] + d[0] * s * 0.2, p[1] + d[1] * s * 0.2, [168, 146, 122], 2, 8); } }
  let g = P(DOOR03); noStroke(); fill(...MUST); starAt(g[0], g[1], s * 0.36); let a = P(b.was), c = P(b.at), u = smooth01(b.u), m = b.at === b.was ? Math.sin(Math.PI * u) * 0.2 : u, d = GO03[b.a[b.was]], q = b.at === b.was ? [a[0] + d[0] * s * m, a[1] + d[1] * s * m] : [a[0] + (c[0] - a[0]) * m, a[1] + (c[1] - a[1]) * m]; botTop(q[0], q[1], Math.atan2(d[1], d[0]), s * 0.6, 1);
  let tx = x + w - 52; clayMan(tx, y + h - 16, Math.min(150, h * 0.42), NENDO[k ? 4 : 0], { l: b.last > 0 ? 1.6 : 0.5 }); if (b.log.length > 1 && !b.done) bubble(b.last > 0 ? 'いいね' : 'ちがうよ', tx, y + h - 16 - Math.min(150, h * 0.42), b.last > 0 ? OKC : BADC, PAPER, 15, -0.5);
  say(b.done ? (b.at === DOOR03 ? 'ゴール！ ' + (b.log.length - 1) + ' 歩' : '60 歩たっても着かない') : b.log.length - 1 + ' 歩', x + w - 16, y + 26, b.done ? (b.at === DOOR03 ? OKC : BADC) : INK, 16, RIGHT);
}
function sums03(x, y, w, h) {
  let g = { x: x + 60, y: y + 46, w: w * 0.44, h: h - 104, x0: 0, x1: 60, y0: -4, y1: 24 }; plotAxes(g, '歩数 →', '聞いた「いいね − ちがうよ」の合計', [0, 20, 40, 60], [0, 10, 20]); bots03.forEach((b, k) => { drawCurve(g, b.log, k ? CHB : CHR, 3.5); let n = b.log.length - 1; noStroke(); fill(...(k ? CHB : CHR)); ellipse(gX(g, n), gY(g, b.log[n]), 10, 10); });
  let X = x + w * 0.55, W = w * 0.41, e = edge03(look03); drawKnob('scold', X, y + 62, W * 0.46, scold03, 0, 1.4, 'しかる強さ（ほめる = 1）', fmtN(scold03, 1), true); drawKnob('look', X + W * 0.54, y + 62, W * 0.46, look03, 0.5, 0.98, '先を見る割合 γ', fmtN(look03), true); legend(X, y + 96, [[CHR, '点だと思うロボット'], [CHB, '印だと思うロボット']]);
  say('行ったり来たりが得になる境目：しかる強さ ＜ γ + γ² − 1 = ' + fmtN(e), X, y + 152, CHY, 14); sayBox(scold03 < e ? 'いまは境目より小さい。はなれて（−' + fmtN(scold03, 1) + '）、また近づく（+1）と、ゴールするより点がかせげる。先生が望んだことではない。' : 'いまは境目より大きい（か、同じ）。行ったり来たりは損なので、どちらの受けとり方でもゴールへ行く。', X, y + 178, W, CHALK, 14);
}
function mousePressed() { if (knobGrab()) { useKnob03(); return false; } for (let g of geo03) if (g) { let i = Math.floor((mouseX - g.ox) / g.s), j = Math.floor((mouseY - g.oy) / g.s); if (open03(i, j) && j * NX03 + i !== DOOR03) { from03 = j * NX03 + i; autoOn = false; begin03(); } } return false; }
function useKnob03() { let v = knobValue(knobHeld); if (knobHeld === 'scold') scold03 = Math.round(v * 10) / 10; else look03 = Math.round(v * 100) / 100; autoOn = false; begin03(); }
function mouseDragged() { if (knobHeld) useKnob03(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('evaluative-feedback', restart03)) return false; if (key === ' ') { hold03 = !hold03; return false; } if (key === RIGHT_ARROW) scold03 = Math.min(1.4, Math.round(scold03 * 10 + 1) / 10); else if (key === LEFT_ARROW) scold03 = Math.max(0, Math.round(scold03 * 10 - 1) / 10); else if (key === UP_ARROW) look03 = Math.min(0.98, look03 + 0.03); else if (key === DOWN_ARROW) look03 = Math.max(0.5, look03 - 0.03); else return false; autoOn = false; begin03(); return false;
}

// やってみよう
// 1. ← でしかる強さを 0 に。左のロボットは、どこで行ったり来たりする？
// 2. しかる強さを 1 つずつ上げて、くせが消える所をさがそう。式の境目と合う？
// 3. ↓ で γ を小さくすると、境目はどうなる？（先を見ないロボット）
// 4. ほめことばを「点」にすると変なくせがつくこと、ほかにもある？（08 へ）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = rangeN(NX03 * NY03).filter((i) => FAR03[i] < 99 && i !== DOOR03 && open03(i % NX03, Math.floor(i / NX03))), ends = (plan, i) => { let p = walk03(plan, i, 80); return p[p.length - 1] === DOOR03; }, G = (b) => heard03(1, b, 0, 1, 1);
  check('ゴールまでの歩数は、となりのますと 1 だけちがう', all.every((i) => [0, 1, 2, 3].every((a) => goTo03(i, a) === i || Math.abs(FAR03[goTo03(i, a)] - FAR03[i]) === 1)));
  check('「印」と受けとれば、しかる強さによらず、どこからでも最短でゴール', [0, 0.3, 1].every((b) => all.every((i) => walk03(asBetter03(G(b)), i, 80).length - 1 === FAR03[i]))); check('「点」と受けとり、しかり方が弱いと（0.3）、2 歩以上はなれた所からは、ずっと着かない', all.filter((i) => FAR03[i] >= 2).every((i) => !ends(asScore03(G(0.3), 0.95), i)));
  check('原因を消す（ほめる = しかる）と、「点」と受けとってもゴールする', all.every((i) => ends(asScore03(G(1), 0.95), i))); let flip = (gam) => { let e = edge03(gam); return all.every((i) => ends(asScore03(G(e + 0.03), gam), i)) && all.every((i) => !ends(asScore03(G(e - 0.03), gam), i)); }; check('境目は γ + γ² − 1（γ = 0.8、0.9、0.95）', [0.8, 0.9, 0.95].every(flip));
  let v = values03(G(0.3), 0.95), i2 = all.find((i) => FAR03[i] === 2); check('行ったり来たりの値打ちは、式 (1 − γb) ÷ (1 − γ²) に合う', near(v[i2], (1 - 0.95 * 0.3) / (1 - 0.95 * 0.95), 1e-6)); check('先生のことばがゆらいでも、8 回ずつ聞けば、くせは同じように出る', !ends(asScore03(heard03(1, 0.3, 0.15, 8, 7), 0.95), 28) && ends(asBetter03(heard03(1, 0.3, 0.15, 8, 7)), 28));
  let run = (p) => { let s = 0, w = walk03(p, 28, 60); for (let k = 1; k < w.length; k++) s += FAR03[w[k]] < FAR03[w[k - 1]] ? 1 : -0.3; return [s, w[w.length - 1]]; }, a = run(asScore03(G(0.3), 0.95)), b = run(asBetter03(G(0.3))); check('くせのあるロボットのほうが、ほめられた合計は多い。でもゴールしていない', a[0] > b[0] && a[1] !== DOOR03 && b[1] === DOOR03); reportSelfTest();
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
