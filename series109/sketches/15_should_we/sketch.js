// ============================================
// 15 はかるべきか ─ 感情をはかる技術の使いみちを 8 枚のカードにして、4 つの問いで並べる。点数は話し合いの出発点で、正解ではない。
//   ① だれの役に立つ？　② 同意している？　③ 間違えたときの害は小さい？　④ いつでもやめられる？（どれも 0〜4、高いほどよい）
// ↑↓ カード　1〜4 問い　← → その問いの重み　Z X カードの点数を直す　M 並べ方（合計・いちばん低い問い）　A 自動　R 最初から　S 保存
// （はじめの点数は、この教材で仮につけたもの。となりの人とちがって当然。EU の規則は要点だけで、くわしくは専門の人に）
// ============================================

const ASK15 = ['役に立つ', '同意', '害が小さい', 'やめられる'], ACOL15 = [[255, 192, 96], [150, 224, 180], [150, 204, 242], [190, 160, 232]];
const CARD15 = [                         // ★ [使いみち, [4 つの点数], ひとこと, EU の規則との関係（空なら、なし）]
  ['自分の気分を、自分で日記に書く', [3, 4, 3, 4], '見るのは自分だけ。ことばも自分で選ぶ', ''],
  ['ゲームが、手の動きでやさしさを変える', [2, 3, 3, 4], '切ればいつもの遊び方にもどる', ''],
  ['運転する人のねむけを、車が知らせる', [4, 3, 2, 2], '役に立つ。でも、鳴りすぎると？', '安全のための使い方は、禁止の対象から除かれる'],
  ['同意した人の声を、研究で調べる', [3, 4, 3, 3], '説明を聞いて、とちゅうでやめられる', ''],
  ['話し相手のロボットが、声の調子で返事を変える', [3, 2, 2, 3], '相手がロボットだと、分かっている？', ''],
  ['店のカメラで、客の表情を広告に使う', [1, 0, 2, 0], 'はかられていることに、気づけない', ''],
  ['授業中の顔から「集中していない人」をさがす', [2, 1, 1, 0], '下を向く理由は、いくつもある', 'EU では、教育の場での感情認識は禁止（医療・安全の目的を除く）'],
  ['職場のカメラで、社員の気持ちに点をつける', [1, 0, 0, 0], '断りにくい。給料や評価につながるかも', 'EU では、職場での感情認識は禁止（医療・安全の目的を除く）'],
];
let pts15 = [], wt15 = [0.25, 0.25, 0.25, 0.25], sel15 = 0, ask15 = 0, byMin15 = false, tm15 = 0, slot15 = [], share15 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset15() { pts15 = CARD15.map((c) => c[1].slice()); wt15 = [0.25, 0.25, 0.25, 0.25]; sel15 = 0; ask15 = 0; byMin15 = false; tm15 = 0; slot15 = CARD15.map((_, i) => i); redo15(); }
function total15(p, w) { return sumOf(p.map((v, i) => v * w[i])); }   // 重みつきの合計（重みの合計は 1 → 0〜4）
function bump15(w, k, d) {               // k 番目の重みを d だけ動かし、残りは比をたもって、合計を 1 に
  let v = clampv(w[k] + d, 0, 1), r = 1 - w[k]; return w.map((q, i) => (i === k ? v : r > 1e-9 ? (q * (1 - v)) / r : (1 - v) / 3));
}
function order15(pts, w, byMin) { return pts.map((p, i) => ({ i, a: byMin ? Math.min(...p) : total15(p, w), b: total15(p, w) })).sort((x, y) => y.a - x.a || y.b - x.b || x.i - y.i).map((e) => e.i); }   // 同じ点なら合計、それも同じならカードの番号
function swing15(pts, n, seed) {         // 重みをでたらめに n 通り決めたとき、それぞれのカードが取りうる順位の [上, 下]
  rngPush(seed); let o = pts.map(() => [99, 0]); for (let k = 0; k < n; k++) { let w = [0, 1, 2, 3].map(() => -Math.log(1 - rnd())), z = sumOf(w); order15(pts, w.map((v) => v / z), false).forEach((i, r) => { o[i][0] = Math.min(o[i][0], r + 1); o[i][1] = Math.max(o[i][1], r + 1); }); } rngPop(); return o;
}
function redo15() { share15 = swing15(pts15, 600, 15); }

function draw() {
  duskBg(); let dt = frameDt(), T = millis() / 1000; if (autoOn) { tm15 += dt; if (tm15 > 3.2) { tm15 = 0; sel15 = (sel15 + 1) % 8; if (sel15 === 4) { wt15 = [0.7, 0.1, 0.1, 0.1]; ask15 = 0; } if (sel15 === 0) { wt15 = [0.25, 0.25, 0.25, 0.25]; byMin15 = !byMin15; } } }
  let od = order15(pts15, wt15, byMin15); od.forEach((i, r) => (slot15[i] += (r - slot15[i]) * Math.min(1, dt * 6)));
  hudTitle('はかるべきか：4 つの問いで、使いみちを並べる', '↑↓ カード　1〜4 問い（' + ASK15[ask15] + '）　← → その重み　Z X カードの点数を直す　M 並べ方（' + (byMin15 ? 'いちばん低い問いで' : '重みつきの合計で') + '）　A 自動　R 最初から　S 保存');
  // ---- 左：カードの列
  let x0 = 40, w = width * 0.56, y0 = 108, rh = (height - y0 - 60) / 8; CARD15.forEach((c, i) => {
    let y = y0 + slot15[i] * rh, on = i === sel15, tot = byMin15 ? Math.min(...pts15[i]) : total15(pts15[i], wt15); if (on) glowAt(x0 + w / 2, y + rh / 2, w * 0.5, AMBERC, 0.16); noStroke(); fill(...(on ? [255, 246, 226] : [226, 214, 226]), on ? 255 : 215); rect(x0 + 34, y, w - 34, rh - 9, 10); if (c[3]) { fill(...(c[3].startsWith('EU') ? CORAL : OKC)); rect(x0 + 34, y, 8, rh - 9, 4); }
    note(String(od.indexOf(i) + 1), x0 + 4, y + rh * 0.55, on ? AMBERC : DIMC, 24); note(c[0], x0 + 54, y + Math.min(26, rh * 0.42), [58, 36, 72], 16); let bx = x0 + 54, full = w - 170, y2 = y + rh * 0.55; noStroke(); fill(188, 172, 196); rect(bx, y2, full, 11, 4); let acc = 0; pts15[i].forEach((v, k) => { let L = (full * v * wt15[k]) / 4; fill(...mixCol(ACOL15[k], [90, 50, 90], 0.22)); rect(bx + acc, y2, L, 11, 2); acc += L; }); noteR(fmtN(tot, 2), x0 + w - 16, y + rh * 0.6, [58, 36, 72], 22);
  });
  // ---- 右上：重み
  let x1 = x0 + w + 44, rw = width - x1 - 40; note('4 つの問いの重み（合計 1）', x1, 122, CREAM, 15); ASK15.forEach((s, k) => { let y = 150 + k * 30, on = k === ask15; note(k + 1 + ' ' + s, x1, y, on ? CREAM : DIMC, on ? 16 : 14); noStroke(); fill(...LINEC); rect(x1 + 110, y - 11, rw - 165, 12, 6); fill(...ACOL15[k]); rect(x1 + 110, y - 11, Math.max(2, (rw - 165) * wt15[k]), 12, 6); noteR(fmtN(wt15[k], 2), x1 + rw, y, on ? CREAM : DIMC, 14); });
  // ---- 右中：えらんだカード
  let c = CARD15[sel15], y3 = 288, ph = 218; noStroke(); fill(255, 246, 226); rect(x1, y3, rw, ph, 14); note('カード ' + (sel15 + 1), x1 + 18, y3 + 26, [150, 90, 110], 13); textWrap(CHAR); fill(58, 36, 72); textSize(18); textLeading(24); text(c[0], x1 + 18, y3 + 52, rw - 36); note(c[2], x1 + 18, y3 + 104, [110, 80, 120], 13);
  pts15[sel15].forEach((v, k) => { let y = y3 + 130 + k * 22; note(ASK15[k], x1 + 18, y, k === ask15 ? [200, 80, 60] : [90, 66, 104], 14); for (let q = 0; q < 4; q++) { noStroke(); fill(...(q < v ? mixCol(ACOL15[k], [90, 50, 90], 0.2) : [220, 206, 214])); circle(x1 + 122 + q * 24, y - 5, 15); } noteR(v + ' / 4', x1 + rw - 18, y, [58, 36, 72], 14); });
  // ---- 右下：規則と、順位の幅
  let y4 = y3 + ph + 30; if (c[3]) { textSize(14); textLeading(21); noStroke(); fill(...(c[3].startsWith('EU') ? CORAL : OKC)); text('■ ' + c[3], x1, y4, rw); note('（EU の AI 法。禁止の規定は 2025 年 2 月 2 日から適用）', x1, y4 + 46, DIMC, 12); } else note('重みのほかに、法律や約束ごとも調べよう', x1, y4, DIMC, 13);
  let y5 = y4 + 82; note('重みを 600 通りに変えると、このカードの順位は', x1, y5, DIMC, 13); note(share15[sel15][0] + ' 位 〜 ' + share15[sel15][1] + ' 位', x1, y5 + 28, AMBERC, 22); note(byMin15 ? 'いちばん低い問いで見る：1 つでも 0 があると、ほかで取り返せない' : '合計で見る：「役に立つ」が高いと、同意の低さが見えにくくなる', x1, y5 + 56, CREAM, 13); if (height > 760) note('点数は話し合いの出発点。「はからない」も答えの 1 つ', x1, y5 + 80, CORAL, 14); autoBadge(); drawSelfTest();
}
function mousePressed() { let rh = (height - 168) / 8, r = Math.floor((mouseY - 108) / rh), od = order15(pts15, wt15, byMin15); if (mouseX < width * 0.56 + 40 && r >= 0 && r < 8) { sel15 = od[r]; autoOn = false; } }
function keyPressed() {
  if (commonKey('should_we', reset15)) return false;
  let od = order15(pts15, wt15, byMin15), at = od.indexOf(sel15); if (key === UP_ARROW) { sel15 = od[Math.max(0, at - 1)]; autoOn = false; }
  if (key === DOWN_ARROW) { sel15 = od[Math.min(7, at + 1)]; autoOn = false; }
  if (/^[1-4]$/.test(key)) { ask15 = +key - 1; autoOn = false; }
  if (key === LEFT_ARROW) { wt15 = bump15(wt15, ask15, -0.05); autoOn = false; }
  if (key === RIGHT_ARROW) { wt15 = bump15(wt15, ask15, 0.05); autoOn = false; }
  let ed = key === 'z' || key === 'Z' ? -1 : key === 'x' || key === 'X' ? 1 : 0; if (ed) { pts15[sel15][ask15] = clampv(pts15[sel15][ask15] + ed, 0, 4); redo15(); autoOn = false; }
  if (key === 'm' || key === 'M') { byMin15 = !byMin15; autoOn = false; }
  return false;
}

// やってみよう
// 1. 「役に立つ」の重みを上げていこう。順位が上がるカードは？　それは、だれの役に立つ？
// 2. M で「いちばん低い問い」の並べ方にすると、何が変わる？　合計では見えなかったものは？
// 3. となりの人と、同じカードに点をつけよう（Z X）。いちばんちがった問いについて話そう
// 4. ★ CARD15 に、自分が思いついた使いみちを足そう。いちばん困る人は、だれ？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = CARD15.map((c) => c[1]), w = [0.4, 0.3, 0.2, 0.1]; check('手計算：[4, 3, 2, 2] に重み 0.4, 0.3, 0.2, 0.1 → 3.1', near(total15([4, 3, 2, 2], w), 3.1, 1e-12));
  let v = [0.25, 0.25, 0.25, 0.25], ok = true, mv = 0; rngPush(150); for (let i = 0; i < 300; i++) { let q = bump15(v, rndInt(4), rnd() < 0.5 ? -0.05 : 0.05); mv += Math.abs(q[0] - v[0]); v = q; if (!near(sumOf(v), 1, 1e-9) || v.some((q2) => q2 < -1e-12)) ok = false; } check('重みを 300 回動かしても、合計はいつも 1', ok && mv > 0.1);
  let perm = [3, 1, 7, 0, 5, 2, 6, 4], tot = P.map((p) => total15(p, w)), a = order15(P, w, false).map((i) => tot[i]), b = order15(perm.map((i) => P[i]), w, false).map((k) => tot[perm[k]]); check('カードをまぜて入れても、点数の並びは同じ（順番によらない）', a.every((x, i) => near(x, b[i], 1e-12)) && a[0] > a[7]);
  let dom = true, n = 0; for (let k = 0; k < 200; k++) { let q = [rnd(), rnd(), rnd(), rnd()], z = sumOf(q), od = order15(P, q.map((x) => x / z), false); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i !== j && P[i].every((x, c) => x > P[j][c])) { n++; if (od.indexOf(i) > od.indexOf(j)) dom = false; } } rngPop(); check('4 つとも上のカードは、どんな重みでも下にならない', dom && n > 1000);
  let e1 = order15(P, [0.7, 0.1, 0.1, 0.1], false), e2 = order15(P, [0.1, 0.7, 0.1, 0.1], false); check('重みを変えると、順位は入れかわる', e1[0] !== e2[0] && P[e1[0]][0] === 4); check('EU の規則で禁止とされるのは、教育と職場の 2 枚だけ', CARD15.filter((c) => c[3].includes('禁止（')).length === 2 && CARD15[6][3].includes('教育') && CARD15[7][3].includes('職場'));
  let s = swing15(P, 600, 15); check('順位の幅は 1〜8 位の中にあり、4 つともいちばん低い「職場」のカードは、いつも 8 位', s.every((q) => q[0] >= 1 && q[1] <= 8 && q[0] <= q[1]) && s[7][0] === 8); reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
