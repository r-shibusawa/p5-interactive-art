// ============================================
// 08 重なる動作 ─ 見る・わかる・手を動かす・機械の返事は、並んで進む。紙の番号を 3 つ読んで、打ちこむ仕事を図にする。
// 全体の時間は、矢印をたどるいちばん長い道（最長経路）の長さ。その道の上にない動作を短くしても、全体は 1 秒も縮まない。
// 道の外の動作には「ゆとり」がある。ゆとりより長くのびた時だけ、全体が遅れる。
// 手順と秒数は、この教材で決めた模型（15 個の動作、合成の利用者）。
// ← → 動作を選ぶ（クリックでも）　↑↓ 長さ　1〜3 例　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const LANE08 = ['目', '頭', '手', '機械'];
const ACT08 = [                            // ★ [名前, 担当, 秒, 先に終わっているべき動作]
  ['手をのばす', 2, 0.42, []], ['見る ①', 0, 0.3, []], ['わかる ①', 1, 0.18, [1]], ['打つ ①', 2, 0.55, [0, 2]], ['表示 ①', 3, 0.25, [3]],
  ['見る ②', 0, 0.3, [1, 2]], ['わかる ②', 1, 0.18, [5]], ['打つ ②', 2, 0.55, [3, 6]], ['表示 ②', 3, 0.25, [4, 7]],
  ['見る ③', 0, 0.3, [6]], ['わかる ③', 1, 0.18, [9]], ['打つ ③', 2, 0.55, [7, 10]], ['表示 ③', 3, 0.25, [8, 11]],
  ['見なおす', 0, 0.35, [9, 12]], ['決定を押す', 2, 0.25, [11, 13]]];
const CASE08 = [['もとの手順', {}], ['読むのを半分に', { 1: 0.15, 5: 0.15, 9: 0.15 }], ['打つのを 1/4 に', { 3: 0.12, 7: 0.12, 11: 0.12 }]];
let dur08, sel08, case08, clock08, plan08, base08;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function first08() { return ACT08.map((a) => a[2]); }
function restart08() { sel08 = 5; clock08 = 0; base08 = solve08(first08()).T; useCase08(0); }
function useCase08(k) { case08 = k; dur08 = first08(); for (let i in CASE08[k][1]) dur08[i] = CASE08[k][1][i]; plan08 = solve08(dur08); clock08 = 0; }
function solve08(d) {                      // 早い開始 s・終わり e を前から、遅くてよい終わりを後ろから求める → { s, e, slack, T, crit }
  let n = ACT08.length, s = [], e = []; for (let i = 0; i < n; i++) { s[i] = 0; for (let p of ACT08[i][3]) s[i] = Math.max(s[i], e[p]); e[i] = s[i] + d[i]; } let T = Math.max(...e), late = Array(n).fill(T);
  for (let i = n - 1; i >= 0; i--) for (let p of ACT08[i][3]) late[p] = Math.min(late[p], late[i] - d[i]); let slack = e.map((v, i) => late[i] - v); return { s, e, slack, T, crit: slack.map((v) => v < 1e-9) };
}
function longest08(d) { let best = 0, count = 0, next = ACT08.map(() => []); ACT08.forEach((a, i) => a[3].forEach((p) => next[p].push(i))); let go = (i, t) => { t += d[i]; if (!next[i].length) { count++; best = Math.max(best, t); } for (let j of next[i]) go(j, t); }; ACT08.forEach((a, i) => { if (!a[3].length) go(i, 0); }); return { best, count }; }   // 総当たり：全部の道をたどる

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock08 += dt / 2; if (clock08 > plan08.T + 0.5) { clock08 = 0; if (autoOn) { useCase08((case08 + 1) % 3); sel08 = [5, 5, 3][case08]; } }
  kamiBg(); hudTitle('重なる動作', '← → 動作を選ぶ（クリックでも）　↑↓ 長さ　1〜3 例　A 自動　R はじめから　S 画像を保存'); let sw = width * 0.62; desk08(40, 92, sw, height * 0.36); side08(40 + sw + 24, 92, width - sw - 104, height * 0.36); chart08(); autoBadge(); drawSelfTest();
}
function chartBox08() { let y = 92 + height * 0.36 + 20; return { x: 40, y, w: width - 80, h: height - y - 40 }; }
function chart08() {
  let b = chartBox08(), top = Math.max(base08, plan08.T, 2.6) * 1.06, lx = b.x + 70, lw = b.w - 90, lh = (b.h - 34) / 4, X = (t) => lx + (t / top) * lw; panelBox(b.x, b.y, b.w, b.h); for (let k = 0; k < 4; k++) { say(LANE08[k], b.x + 22, b.y + 10 + (k + 0.6) * lh, INK, 17); stroke(...LINEC); strokeWeight(1); if (k) line(b.x + 10, b.y + 8 + k * lh, b.x + b.w - 10, b.y + 8 + k * lh); } for (let t = 0; t <= top; t += 0.5) { stroke(...LINEC); strokeWeight(1); line(X(t), b.y + 8, X(t), b.y + 8 + 4 * lh); say(fmtN(t, 1), X(t), b.y + b.h - 8, DIMC, 12, CENTER); }
  let mid = (i) => b.y + 8 + (ACT08[i][1] + 0.5) * lh; ACT08.forEach((a, i) => a[3].forEach((p) => { let on = plan08.crit[i] && plan08.crit[p] && near(plan08.e[p], plan08.s[i], 1e-9); if (ACT08[p][1] === a[1] && !on) return; arrowTo(X(plan08.e[p]) - 3, mid(p), X(plan08.s[i]) + 2, mid(i) + (mid(p) < mid(i) ? -lh * 0.26 : mid(p) > mid(i) ? lh * 0.26 : 0), on ? SHU : [178, 190, 196], on ? 3 : 1.4, 9); }));
  ACT08.forEach((a, i) => { let x0 = X(plan08.s[i]), w0 = X(plan08.e[i]) - x0, on = plan08.crit[i], y0 = b.y + 8 + a[1] * lh + lh * 0.24, h0 = lh * 0.52, run = clock08 >= plan08.s[i] && clock08 < plan08.e[i]; if (!on) { noStroke(); fill(...MIZU, 90); rect(x0 + w0, y0 + h0 * 0.3, (plan08.slack[i] / top) * lw, h0 * 0.4, 3); } stroke(...(i === sel08 ? INK : [255, 255, 255])); strokeWeight(i === sel08 ? 3 : 1); fill(...(on ? SHU : AOI), run ? 255 : 190); rect(x0, y0, Math.max(3, w0), h0, 5); if (w0 > 52) say(a[0], x0 + w0 / 2, y0 + h0 * 0.62, [255, 255, 255], w0 > 76 ? 14 : 12, CENTER); else if (w0 > 15) say(a[0].slice(-1), x0 + w0 / 2, y0 + h0 * 0.62, [255, 255, 255], 12, CENTER); });
  let t = Math.min(clock08, plan08.T); stroke(...INK); strokeWeight(2); line(X(t), b.y + 4, X(t), b.y + 8 + 4 * lh);
}
function desk08(x, y, w, h) {              // 上：いま何が起きているかの絵
  panelBox(x, y, w, h); let t = clock08, on = (i) => t >= plan08.s[i] && t < plan08.e[i], past = (i) => t >= plan08.e[i], num = ['4 1 7', '9 6 2', '3 8 5'], ey = y + h * 0.24, ex = x + w * 0.47, slipX = x + w * 0.07, scrX = x + w * 0.66;
  push(); stroke(...INK); strokeWeight(1.5); fill(255, 252, 240); rect(slipX, y + h * 0.18, w * 0.2, h * 0.7, 4); say('伝票', slipX + 12, y + h * 0.18 + 22, DIMC, 13); num.forEach((s, i) => { let act = on([1, 5, 9][i]), yy = y + h * 0.42 + i * h * 0.17; if (act) { noStroke(); fill(253, 226, 216); rect(slipX + 8, yy - 20, w * 0.2 - 16, 28, 5); } say(s, slipX + w * 0.1, yy, act ? SHU : INK, 21, CENTER); if (act) { dashed([5, 5]); stroke(...SHU); strokeWeight(2); line(ex - 24, ey, slipX + w * 0.19, yy - 6); dashed(); } }); pop();
  stroke(...INK); strokeWeight(1.8); fill(...PANEL); ellipse(ex, ey + 6, 76, 82); let look = on(13) ? 1 : -1; noStroke(); fill(...INK); ellipse(ex - 13 + look * 4, ey, 9, 11); ellipse(ex + 13 + look * 4, ey, 9, 11); let th = [2, 6, 10].findIndex(on); if (th >= 0) { fill(...INK, 225); rect(ex - 34, y + 6, 68, 27, 13); say(num[th], ex, y + 25, [255, 255, 255], 14, CENTER); }
  stroke(...INK); strokeWeight(1.8); fill(236, 246, 248); rect(scrX, y + h * 0.14, w * 0.27, h * 0.5, 8); [4, 8, 12].forEach((i, k) => { if (past(i) || on(i)) say(num[k], scrX + w * 0.135, y + h * 0.29 + k * h * 0.13, on(i) ? SHU : INK, 18, CENTER); }); if (on(13)) { dashed([5, 5]); stroke(...SHU); strokeWeight(2); line(ex + 24, ey, scrX, y + h * 0.35); dashed(); } if (past(14)) say('できた', scrX + w * 0.135, y + h * 0.72, OKC, 15, CENTER);
  let kx = x + w * 0.38, ky = y + h * 0.6, kw = w * 0.055; for (let i = 0; i < 9; i++) { let ty = [3, 7, 11].findIndex(on), a = ty >= 0 ? [3, 7, 11][ty] : 0, u = ty >= 0 ? (t - plan08.s[a]) / Math.max(1e-6, dur08[a]) : 0, d = ty >= 0 ? +num[ty].split(' ')[Math.min(2, Math.floor(u * 3))] : -1; btn(kx + (i % 3) * kw, ky + Math.floor(i / 3) * h * 0.115, kw - 4, h * 0.1, i + 1, LINEC, d === i + 1, 13); } btn(kx + 3 * kw + 6, ky, kw * 1.3, h * 0.33, '決定', AOI, on(14), 14);
  let reach = clampv(t / Math.max(1e-6, dur08[0]), 0, 1), hx = x + w * 0.6 + (kx + 1.5 * kw - x - w * 0.6) * minJerk(reach) + (on(14) || past(14) ? 2.2 * kw : 0) + ([3, 7, 11].some(on) ? 12 * Math.sin(t * 40) : 0); noStroke(); fill(...KIN, 170); ellipse(hx, y + h * 0.93, 52, 24); say('手', hx, y + h * 0.93 + 5, INK, 13, CENTER); say('2 倍ゆっくり', x + w - 14, y + h - 10, DIMC, 12, RIGHT);
}
function side08(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, i = sel08, half = dur08.slice(); half[i] /= 2; let T2 = solve08(half).T, sum = sumOf(dur08); say('全体 ' + fmtN(plan08.T, 2) + ' 秒', bx, y + 32, SHU, 21); say('（もとは ' + fmtN(base08, 2) + '）', x + w - 18, y + 32, DIMC, 13, RIGHT); say('1 つずつ順にすると ' + fmtN(sum, 2) + ' 秒。重なりで −' + fmtN(sum - plan08.T, 2), bx, y + 56, DIMC, 13);
  say('選んだ動作：' + ACT08[i][0] + '　' + fmtN(dur08[i], 2) + ' 秒', bx, y + 92, INK, 16); say(plan08.crit[i] ? 'いちばん長い道の上（ゆとり 0）' : 'ゆとり ' + fmtN(plan08.slack[i], 2) + ' 秒', bx, y + 116, plan08.crit[i] ? SHU : AOI, 15); say(plan08.T - T2 < 0.005 ? '半分にしても、全体は変わらない' : '半分にすると、全体は −' + fmtN(plan08.T - T2, 2) + ' 秒', bx, y + 142, INK, 15);
  noStroke(); fill(...SHU); rect(bx, y + 160, 14, 14, 3); say('いちばん長い道', bx + 20, y + 172, INK, 13); fill(...AOI); rect(bx + 126, y + 160, 14, 14, 3); say('ほかの動作', bx + 146, y + 172, INK, 13); noStroke(); fill(...MIZU, 120); rect(bx + 226, y + 163, 22, 8, 2); say('ゆとり', bx + 254, y + 172, INK, 13);
  sayBox(['読むのも考えるのも、打つ間にすんでしまう。急がせる所は、赤い道の上だけ。', '読むのを 3 つとも半分にしても、縮んだのははじめの 1 回ぶんだけ。', '打つのを速くすると、赤い道が「見る・わかる」へ移った。次に直すのはそこ。'][case08], bx, y + 202, w - 36, DIMC, 13);
}
function mousePressed() { let b = chartBox08(), top = Math.max(base08, plan08.T, 2.6) * 1.06, lx = b.x + 70, lw = b.w - 90, lh = (b.h - 34) / 4, k = Math.floor((mouseY - b.y - 8) / lh), t = ((mouseX - lx) / lw) * top; ACT08.forEach((a, i) => { if (a[1] === k && t >= plan08.s[i] && t <= plan08.e[i]) { sel08 = i; autoOn = false; } }); return false; }
function keyPressed() {
  if (commonKey('critical_path', restart08)) return false; let n = ACT08.length;
  if (key >= '1' && key <= '3') useCase08(+key - 1); else if (key === LEFT_ARROW) sel08 = (sel08 + n - 1) % n; else if (key === RIGHT_ARROW) sel08 = (sel08 + 1) % n; else if (key === UP_ARROW || key === DOWN_ARROW) { dur08[sel08] = clampv(+(dur08[sel08] + (key === UP_ARROW ? 0.05 : -0.05)).toFixed(2), 0.05, 1.5); plan08 = solve08(dur08); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 青い動作を選んで ↓ を押そう。全体は変わる？
// 2. 同じ動作を ↑ でのばしていくと、どこで赤くなる？ ゆとりの数字とくらべよう。
// 3. 「打つ」だけを速くしつづけると、どこから効かなくなる？
// 4. ★ ACT08 の「見る ②」を「打つ ① が終わってから」（[3]）に変えると、全体は何秒のびる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let d = first08(), p = solve08(d), ok = true, bound = true; rngPush(1208); for (let k = 0; k < 40; k++) { let q = d.map(() => 0.05 + rnd()), r = solve08(q); if (!near(r.T, longest08(q).best, 1e-9)) ok = false; if (r.T > sumOf(q) + 1e-9 || r.T < Math.max(...q)) bound = false; } rngPop(); check('全体の時間 = 総当たりで見つけた最長経路（でたらめな秒数 40 通り）', ok && longest08(d).count > 5); check('全体は、いちばん長い動作より長く、全部の合計より短い', bound);
  let off = ACT08.map((_, i) => i).filter((i) => !p.crit[i]), on = ACT08.map((_, i) => i).filter((i) => p.crit[i]), T = (i, v) => solve08(d.map((q, k) => (k === i ? v : q))).T; check('道の外の動作は、どれだけ短くしても全体は変わらない', off.length >= 5 && off.every((i) => near(T(i, 0), p.T, 1e-9)));
  check('道の外の動作は、ゆとりまでのばしても変わらず、こえたぶんだけ全体がのびる', off.every((i) => near(T(i, d[i] + p.slack[i]), p.T, 1e-9) && near(T(i, d[i] + p.slack[i] + 0.2), p.T + 0.2, 1e-9))); check('道の上の動作を短くした得は、短くした量まで。別の道が長くなると、そこで止まる', on.every((i) => { let g = p.T - T(i, d[i] / 2); return g > 0 && g <= d[i] / 2 + 1e-9; }) && p.T - T(3, 0) < d[3] - 0.01);
  let laneOk = true; for (let i = 0; i < d.length; i++) for (let j = 0; j < i; j++) if (ACT08[i][1] === ACT08[j][1] && p.s[i] < p.e[j] - 1e-9 && p.s[j] < p.e[i] - 1e-9) laneOk = false; check('同じ目・頭・手が、同時に 2 つのことをしていない', laneOk); check('打つのを速くすると、「見る ②」が新しく道の上に乗る', !p.crit[5] && solve08(d.map((v, i) => ([3, 7, 11].includes(i) ? 0.12 : v))).crit[5]); reportSelfTest();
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
