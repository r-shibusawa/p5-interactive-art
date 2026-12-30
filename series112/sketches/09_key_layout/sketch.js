// ============================================
// 09 文字の並べ方を最適化 ─ 1 本の指で打つキーボード。続けて打つことの多い 2 文字を近くに置くと、指の動きが短くなる。
// 1 文字の平均の時間 = Σ（2 文字の続きの割合）×（a + b·log₂(d/w + 1)）。d = 2 つのキーの距離、w = キーの幅（フィッツの式、シャノン形）。
// 焼きなまし：でたらめに 2 つのキーを入れかえ、速くなれば採用、遅くなっても、温度が高いうちは、ときどき採用する。
// 文字の続きは、自作の短いローマ字の文から数える。a と b は、この教材で決めた模型。文が変われば、よい並びも変わる。
// 1 ABC 順から　2 でたらめから　Z 文を変える　クリック 2 回 入れかえ　← → 冷ます速さ　N 別の種　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const CUT09 = 0.08, SLOPE09 = 0.13;        // ★ a [秒]、b [秒/ビット]
const COLS09 = 10, ROWS09 = 3;             // ★ キーの並び（10 × 3 = 30 マス。文字 26、空白 1、空き 3）
const LET09 = 'abcdefghijklmnopqrstuvwxyz_...';
const TEXT09 = [
  ['川とねこ', 'kyou wa kawa no ue de neko ga mite ita sakana wa hayaku oyogu neko wa matte iru ame ga futte kita node hashi no shita e itta sakana mo neko mo ame o mite iru'],
  ['台所', 'mizu o nabe ni irete hi ni kakeru tamago o futatsu yukkuri ireru juppun matte kara mizu de hiyasu kara o muite shio o sukoshi furu asagohan ga dekita'],
  ['道案内', 'eki o dete migi ni magaru kado no hanaya o sugite hashi o wataru hidari ni kouen ga mieru sono mukou no shiroi tatemono ga gakkou desu juugo fun kakaru']];
const STEPS09 = 45000, HOT09 = 0.004, COOL09 = 0.00004;   // ★ 入れかえをためす回数、はじめとおわりの温度 [秒]
let fit09, big09, text09, lay09, best09, cost09, bestC09, step09, seed09, rate09, from09, log09, pos09, pick09, type09, hold09, seen09, tick09;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { text09 = 0; seed09 = 1; rate09 = 1; from09 = 0; pos09 = LET09.split('').map((_, i) => cell09(i)); begin09(); }
function cell09(i) { return [i % COLS09, Math.floor(i / COLS09)]; }
function pairs09(s) {                      // 2 文字の続きの割合（30 × 30 の表。合計 1）
  let f = new Float64Array(900), q = s.replace(/ /g, '_'), n = 0; for (let i = 1; i < q.length; i++) { f[LET09.indexOf(q[i - 1]) * 30 + LET09.indexOf(q[i])]++; n++; } return f.map((v) => v / n);
}
const TIME09 = Array.from({ length: 900 }, (_, k) => { let a = cell09(Math.floor(k / 30)), b = cell09(k % 30); return CUT09 + SLOPE09 * Math.log2(Math.hypot(a[0] - b[0], a[1] - b[1]) + 1); });   // マス a から b への時間の表
function full09(lay, f) { let s = 0; for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) if (f[i * 30 + j]) s += f[i * 30 + j] * TIME09[lay[i] * 30 + lay[j]]; return s; }   // lay[文字] = マス
function diff09(lay, f, p, q) {            // 文字 p と q を入れかえたときの変化だけを計算（p と q の間の距離は、入れかえても同じ）
  let a = lay[p], b = lay[q], s = 0; for (let k = 0; k < 30; k++) { if (k === p || k === q) continue; let c = lay[k]; s += (f[p * 30 + k] + f[k * 30 + p]) * (TIME09[b * 30 + c] - TIME09[a * 30 + c]) + (f[q * 30 + k] + f[k * 30 + q]) * (TIME09[a * 30 + c] - TIME09[b * 30 + c]); } return s;
}
function shuffled09(seed) { rngPush(1209 + seed); let a = Array.from({ length: 30 }, (_, i) => i); for (let i = 29; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } rngPop(); return a; }
function anneal09(S, f, n, total) {        // n 回ためす。S = { lay, cost, best, bestC, k }
  for (let i = 0; i < n && S.k < total; i++, S.k++) { let T = HOT09 * Math.pow(COOL09 / HOT09, S.k / total), p = rndInt(30), q = rndInt(30); if (p === q) continue; let d = diff09(S.lay, f, p, q); if (d <= 0 || rnd() < Math.exp(-d / T)) { [S.lay[p], S.lay[q]] = [S.lay[q], S.lay[p]]; S.cost += d; if (S.cost < S.bestC - 1e-12) { S.bestC = S.cost; S.best = S.lay.slice(); } } }
}
function begin09() {
  big09 = pairs09(TEXT09[text09][1]); let lay = from09 ? shuffled09(seed09) : LET09.split('').map((_, i) => i), c = full09(lay, big09); fit09 = { lay, cost: c, best: lay.slice(), bestC: c, k: 0, start: c }; log09 = [[0, c]]; seedRng(1300 + seed09 * 7 + text09); pick09 = -1; type09 = 0; hold09 = 0; seen09 = lay.slice(); tick09 = 0;
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, busy = fit09.k < STEPS09; if (busy && pick09 < 0) { anneal09(fit09, big09, Math.round(STEPS09 * (dt / 8) * rate09), STEPS09); log09.push([fit09.k, fit09.cost]); if (fit09.k >= STEPS09) { fit09.lay = fit09.best.slice(); fit09.cost = full09(fit09.lay, big09); } } else if (!busy && autoOn) { hold09 += dt; if (hold09 > 9) { text09 = (text09 + 1) % 3; from09 = 1 - from09; seed09++; begin09(); } }
  tick09 += dt; if (tick09 > 0.8 || !busy) { tick09 = 0; seen09 = fit09.lay.slice(); }    // 絵は 0.8 秒ごとに、いまの並びへ動かす
  seen09.forEach((c, i) => { let g = cell09(c), k = 1 - Math.exp(-dt * 11); pos09[i] = [pos09[i][0] + (g[0] - pos09[i][0]) * k, pos09[i][1] + (g[1] - pos09[i][1]) * k]; }); type09 += dt / Math.max(0.05, fit09.cost);
  kamiBg(); hudTitle('文字の並べ方を最適化', '1 ABC 順から　2 でたらめから　Z 文を変える　クリック 2 回 入れかえ　← → 冷ます速さ　N 別の種　A 自動　R はじめから　S 画像を保存'); board09(dt); side09(); autoBadge(); drawSelfTest();
}
function geo09() { let w = width * 0.64, k = Math.min((w - 40) / COLS09, (height * 0.5) / ROWS09); return { x: 40 + (w - COLS09 * k) / 2, y: 176, k, w }; }
function board09() {
  let { x, y, k, w } = geo09(), P = (i) => [x + (pos09[i][0] + 0.5) * k, y + (pos09[i][1] + 0.5) * k], s = TEXT09[text09][1].replace(/ /g, '_'), n = Math.floor(type09) % s.length; panelBox(40, 98, w, y - 98 + k * ROWS09 + 20); let from = Math.max(0, n - 26); say('文「' + TEXT09[text09][0] + '」', 58, 126, DIMC, 14); textFont('monospace'); say(s.slice(from, n + 1).replace(/_/g, ' '), 58, 156, INK, 20); textFont('sans-serif');
  let use = Array(30).fill(0); for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) use[j] += big09[i * 30 + j]; let top = Math.max(...use); for (let i = 0; i < 30; i++) { let [cx, cy] = P(i), h = s[n] === LET09[i], z = LET09[i] === '.'; stroke(...(h || pick09 === i ? SHU : z ? LINEC : AOI)); strokeWeight(h || pick09 === i ? 3 : 1.3); fill(...(z ? KAMI : mixCol(PANEL, [246, 158, 124], use[i] / top))); rect(cx - k * 0.46, cy - k * 0.46, k * 0.92, k * 0.92, 9); }
  for (let i = 0; i < 26; i++) for (let j = 0; j < i; j++) { let f = big09[i * 30 + j] + big09[j * 30 + i]; if (f > 0.004) { let a = P(i), b = P(j); stroke(...AOI, 60 + 1600 * Math.min(0.06, f)); strokeWeight(1 + 130 * f); line(...a, ...b); } } for (let i = 0; i < 27; i++) { let [cx, cy] = P(i); noStroke(); fill(255, 255, 252, 210); ellipse(cx, cy, k * 0.44, k * 0.44); say(LET09[i] === '_' ? '空白' : LET09[i], cx, cy + (i === 26 ? 5 : k * 0.12), INK, i === 26 ? 14 : k * 0.34, CENTER); }
  let tail = []; for (let q = 6; q >= 0; q--) if (n - q >= 0) tail.push(P(LET09.indexOf(s[n - q]))); let u = minJerk(Math.min(1, (type09 % 1) * 1.4)), e = tail[tail.length - 1], b = tail.length > 1 ? tail[tail.length - 2] : e, hx = b[0] + (e[0] - b[0]) * u, hy = b[1] + (e[1] - b[1]) * u; for (let q = 1; q < tail.length - 1; q++) { stroke(...SHU, 40 + 30 * q); strokeWeight(3); line(...tail[q - 1], ...tail[q]); } stroke(...SHU); strokeWeight(3); line(...b, hx, hy); noStroke(); fill(...SHU, 120); ellipse(hx, hy, 34, 34); fill(...SHU); ellipse(hx, hy, 13, 13);
  let g = { x: 92, y: y + k * ROWS09 + 52, w: w - 72, h: height - (y + k * ROWS09 + 52) - 76, x0: 0, x1: STEPS09, y0: 0.1, y1: 0.46 }; if (g.h > 40) { g.y0 = Math.floor((fit09.bestC - 0.01) * 50) / 50; g.y1 = Math.ceil((Math.max(...log09.map((q) => q[1])) + 0.005) * 50) / 50; plotAxes(g, 'ためした回数', '1 文字の平均の時間 [秒]', [0, 15000, 30000, 45000], [g.y0, g.y1]); drawCurve(g, log09.map((q) => q[1]), SHU, 2, log09.map((q) => q[0])); }
}
function side09() {
  let x = 40 + width * 0.64 + 24, y = 98, w = width - x - 40, h = height - y - 40, bx = x + 18, abc = full09(LET09.split('').map((_, i) => i), big09), qw = full09(LET09.split('').map((c) => { let i = 'qwertyuiopasdfghjkl.zxcvbnm_..'.indexOf(c); return i; }).map((c, i) => (i < 27 ? c : [19, 28, 29][i - 27])), big09), rm = 0; for (let i = 0; i < 40; i++) rm += full09(shuffled09(700 + i), big09) / 40; panelBox(x, y, w, h); say(fit09.k < STEPS09 ? '焼きなまし中…　温度 ' + fmtN(HOT09 * Math.pow(COOL09 / HOT09, fit09.k / STEPS09) * 1000, 2) + ' ミリ秒' : 'できあがり', bx, y + 28, fit09.k < STEPS09 ? SHU : OKC, 16);
  say('1 文字の平均の時間 [秒]', bx, y + 60, INK, 14); [['いまの並び', fit09.cost, SHU], ['ABC 順', abc, AOI], ['QWERTY 順', qw, AOI], ['でたらめ 40 通りの平均', rm, NAMARI]].forEach(([n, v, c], i) => { let yy = y + 72 + i * 42; say(n, bx, yy + 16, INK, 14); say(fmtN(v, 3), x + w - 18, yy + 16, INK, 14, RIGHT); hbar(bx, yy + 22, w - 36, 10, v / 0.45, c); });
  let gain = 1 - fit09.cost / abc, top = []; for (let i = 0; i < 30; i++) for (let j = 0; j < i; j++) top.push([big09[i * 30 + j] + big09[j * 30 + i], j, i]); top.sort((a, b) => b[0] - a[0]); say('ABC 順より ' + fmtN(gain * 100, 1) + ' % 短い', bx, y + 266, gain > 0 ? SHU : DIMC, 17); say('多い続き（どちら向きも）', bx, y + 300, INK, 14); top.slice(0, 5).forEach((t, i) => { let yy = y + 308 + i * 22, nm = (q) => (q === 26 ? '空白' : LET09[q]); say(nm(t[1]) + ' – ' + nm(t[2]), bx, yy + 16, INK, 14); hbar(bx + 78, yy + 6, w - 170, 9, t[0] / top[0][0], AOI); say(fmtN(t[0] * 100, 1) + ' %', x + w - 18, yy + 16, DIMC, 13, RIGHT); });
  sayBox('QWERTY 順は 10 本の指で使うもの。この図は「1 本の指で、同じ大きさのマス」の場合だけをくらべている。覚え直す時間は、計算に入っていない。', bx, y + 450, w - 36, DIMC, 13);
}
function mousePressed() {
  let { x, y, k } = geo09(), c = Math.floor((mouseX - x) / k), r = Math.floor((mouseY - y) / k); if (c < 0 || c >= COLS09 || r < 0 || r >= ROWS09) return false; let i = fit09.lay.indexOf(r * COLS09 + c); autoOn = false;
  if (pick09 < 0) { pick09 = i; return false; } if (i !== pick09) { fit09.cost += diff09(fit09.lay, big09, pick09, i); [fit09.lay[pick09], fit09.lay[i]] = [fit09.lay[i], fit09.lay[pick09]]; fit09.k = STEPS09; } pick09 = -1; return false;
}
function keyPressed() {
  if (commonKey('key_layout', restart09)) return false;
  if (key === '1' || key === '2') from09 = +key - 1; else if (key === 'z' || key === 'Z') text09 = (text09 + 1) % 3; else if (key === 'n' || key === 'N') { seed09++; from09 = 1; } else if (key === LEFT_ARROW) { rate09 = Math.max(0.25, rate09 / 2); autoOn = false; return false; } else if (key === RIGHT_ARROW) { rate09 = Math.min(8, rate09 * 2); autoOn = false; return false; } else return false;
  autoOn = false; begin09(); return false;
}

// やってみよう
// 1. できあがりのまん中には、どんな文字が集まる？ すみに行くのは？
// 2. できたあと、クリック 2 回で 2 つのキーを入れかえよう。もっと速くできる？
// 3. N で種を変えると、並びはちがうのに、時間はほとんど同じ。なぜだろう。
// 4. ★ TEXT09 に自分の文（a〜z と空白だけ）を入れて、自分用の並びを作ろう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let f = pairs09(TEXT09[0][1]), abc = LET09.split('').map((_, i) => i), ok = true, S = { lay: shuffled09(3), k: 0 }; check('2 文字の続きの割合は、合計 1', near(sumOf(f), 1, 1e-12) && f.every((v) => v >= 0)); rngPush(1209); S.cost = full09(S.lay, f); for (let i = 0; i < 300; i++) { let p = rndInt(30), q = rndInt(30); if (p === q) continue; let d = diff09(S.lay, f, p, q); [S.lay[p], S.lay[q]] = [S.lay[q], S.lay[p]]; S.cost += d; if (!near(S.cost, full09(S.lay, f), 1e-9)) ok = false; } check('入れかえの「変化だけの計算」と「全部の計算し直し」が一致（300 回）', ok);
  let run = (g, seed, lay) => { let c = full09(lay, g), T = { lay: lay.slice(), cost: c, best: lay.slice(), bestC: c, k: 0 }; seedRng(seed); anneal09(T, g, 12000, 12000); return T; }, a = run(f, 5, abc), b = run(f, 6, shuffled09(9)), c0 = full09(abc, f); check('焼きなましで、ABC 順より 10 % 以上短くなり、記録と計算し直しも一致', a.bestC < 0.9 * c0 && near(a.bestC, full09(a.best, f), 1e-9)); check('ちがう始め方・ちがう種でも、ほとんど同じ時間にたどりつく（3 % 以内）', near(a.bestC / b.bestC, 1, 0.03)); check('できた並びは、30 の文字を 1 回ずつ置いたもの', new Set(a.best).size === 30 && Math.min(...a.best) === 0 && Math.max(...a.best) === 29);
  let u = new Float64Array(900).fill(1 / 900); check('どの続きも同じ割合なら、並べ方を変えても時間は同じ', near(full09(abc, u), full09(a.best, u), 1e-9) && near(full09(abc, u), full09(shuffled09(4), u), 1e-9)); let flip = a.best.map((c) => Math.floor(c / COLS09) * COLS09 + (COLS09 - 1 - (c % COLS09))); check('左右を裏返しても、時間は同じ', near(full09(flip, f), a.bestC, 1e-9)); let a2 = run(f, 5, abc); check('同じ種なら、同じ並びになる', String(a2.best) === String(a.best)); rngPop(); reportSelfTest();
}

// ==================================================
// ここから下は「ふるまいの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function kamiBg() {                      // 方眼の入った製図用紙
  background(...KAMI); let c = drawingContext; c.save();
  for (let k = 0; k < 2; k++) { c.strokeStyle = k ? 'rgba(120,190,208,0.26)' : 'rgba(120,190,208,0.11)'; c.lineWidth = 1; let d = k ? 100 : 20; c.beginPath(); for (let x = 0; x <= width; x += d) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, height); } for (let y = 0; y <= height; y += d) { c.moveTo(0, y + 0.5); c.lineTo(width, y + 0.5); } c.stroke(); }
  c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...SHU); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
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
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
// ---- 絵の道具：カーソル、窓、ボタン、矢印
function cursorIcon(x, y, s, col, down) {  // 矢印のカーソル。(x, y) = 先。down = 押している
  if (down) { noFill(); stroke(...SHU); strokeWeight(2.5); ellipse(x, y, s * 1.5, s * 1.5); }
  let p = [[0, 0], [0, 1], [0.24, 0.78], [0.42, 1.16], [0.58, 1.08], [0.41, 0.71], [0.72, 0.7]]; stroke(255); strokeWeight(1.6); fill(...(col || INK)); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function frameBox(x, y, w, h, title, col) {   // 画面の窓（上に題名の帯）
  noStroke(); fill(46, 51, 59, 22); rect(x + 3, y + 5, w, h, 10); stroke(...INK); strokeWeight(1.6); fill(...PANEL); rect(x, y, w, h, 10);
  noStroke(); fill(...(col || MIZU)); rect(x + 1, y + 1, w - 2, 25, 9, 9, 0, 0); for (let k = 0; k < 3; k++) { fill(255, 255, 255, 210); ellipse(x + 15 + 14 * k, y + 13.5, 8, 8); } say(title, x + 62, y + 18, INK, 13);
}
function btn(x, y, w, h, s, col, on, sz) {    // ボタン。on = 朱でぬる
  stroke(...(on ? SHU : col || AOI)); strokeWeight(on ? 2.4 : 1.6); fill(...(on ? [253, 226, 216] : PANEL)); rect(x, y, w, h, Math.min(8, h / 3)); say(s, x + w / 2, y + h / 2 + (sz || 14) * 0.36, on ? SHU : INK, sz || 14, CENTER);
}
function clipBox(x, y, w, h, f) { let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }   // f の絵を、枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた点
function arrowTo(x1, y1, x2, y2, col, sw, s) { let d = Math.hypot(x2 - x1, y2 - y1); if (d < 1e-6) return; let ux = (x2 - x1) / d, uy = (y2 - y1) / d; s = s || 10; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - ux * s * 0.8, y2 - uy * s * 0.8); noStroke(); fill(...col); triangle(x2, y2, x2 - ux * s - uy * s * 0.5, y2 - uy * s + ux * s * 0.5, x2 - ux * s + uy * s * 0.5, y2 - uy * s - ux * s * 0.5); }
function dashed(on) { drawingContext.setLineDash(on || []); }
function minJerk(u) { u = clampv(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); }   // なめらかな動き（躍度最小）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? SHU : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
