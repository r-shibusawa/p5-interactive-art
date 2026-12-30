// ============================================
// 05 「その青いの」 ─ 台の上に、似た物がいくつか。1 語だけで 1 つを伝えたい。どのことばを選ぶ？ 聞いた人は、どれだと思う？
// 文字どおりの聞き手は、あてはまる物を同じ割合で考える。考えて話す人は、その聞き手に伝わりやすい語を選ぶ。考えて聞く人は「なぜ、別の語ではなく、この語を選んだのか」まで考える。
// 話し手：S(語 | 物) は (文字どおりに伝わる確率) の α 乗に比例。α = 0 なら、うそでない語の中で、でたらめに選ぶ。考える聞き手は、その話し手をベイズの式で逆にたどる。
// 語の札か 1〜9：ことばを言う　← → α（どれだけ考えて話すか）　↑↓ 物の数　N 別の並び　物をクリック：伝えたい物　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（人形劇の舞台：ビロードの幕、あたたかいスポットライト、象牙色の紙、ミント）
const VELV = [62, 30, 62], VELVD = [38, 18, 42], KAMI = [252, 246, 232];      // 幕の色、かげの幕、象牙色の紙
const INK = [50, 28, 54], DIMC = [104, 82, 100], LINEC = [224, 210, 196], IVO = [246, 234, 212];   // 文字、小さい文字、線、幕の上の文字
const SPOT = [246, 200, 108], SPOTD = [146, 86, 6], MINT = [112, 200, 172], MINTD = [14, 106, 84];   // スポットライト（人）、文字用の茶、ミント（ロボット）、文字用のこいミント
const PLUM = [146, 76, 134], ROSE = [214, 96, 100], ROSED = [170, 44, 56], SORA = [96, 134, 190];   // すもも、ばら、文字用のこいばら、空
const OKC = [150, 226, 196], BADC = [255, 140, 130];

const TINT05 = [['青い', [96, 134, 190]], ['ばら色の', [214, 96, 100]], ['黄色い', [246, 200, 108]]], KIND05 = ['丸い', '四角い', '三角の'], SIZE05 = ['大きい', '小さい'];
const PLANT05 = [{ tint: 0, kind: 1, big: 0 }, { tint: 0, kind: 0, big: 0 }, { tint: 1, kind: 1, big: 0 }];   // 見本の場面：青い四角・青い丸・ばら色の四角
let alpha05, count05, seed05, items05, say05, want05, tab05, clock05, chips05 = [], spots05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { alpha05 = 3; count05 = 3; seed05 = 0; clock05 = 0; want05 = 0; fresh05(); }
function fresh05() { items05 = seed05 ? shuffle05(seed05, count05) : PLANT05.slice(); count05 = items05.length; want05 = want05 % count05; tab05 = reason05(items05, alpha05); say05 = argMax(tab05.S[want05]); }
function shuffle05(seed, n) { rngPush(seed * 91 + n); let out = []; for (let k = 0; k < 300 && out.length < n; k++) { let q = { tint: rndInt(3), kind: rndInt(3), big: rndInt(2) }; if (out.every((o) => o.tint !== q.tint || o.kind !== q.kind || o.big !== q.big)) out.push(q); } rngPop(); return out; }   // 同じ見た目の物は置かない

// ---- ことばの計算
function words05(list) {                 // この場で本当に言える語だけ。fit[物] = あてはまるか
  let all = TINT05.map((t, i) => ({ name: t[0], fit: list.map((o) => o.tint === i) })).concat(KIND05.map((n, i) => ({ name: n, fit: list.map((o) => o.kind === i) })), list.some((o) => o.big) && list.some((o) => !o.big) ? SIZE05.map((n, i) => ({ name: n, fit: list.map((o) => o.big === 1 - i) })) : []); return all.filter((u) => u.fit.some((v) => v));
}
function reason05(list, alpha) {
  let W = words05(list), norm1 = (a) => { let t = sumOf(a); return a.map((v) => (t > 0 ? v / t : 0)); };
  let L0 = W.map((u) => norm1(u.fit.map((v) => (v ? 1 : 0))));                                        // 文字どおりの聞き手 L0[語][物]
  let S = list.map((_, o) => norm1(W.map((u, k) => (u.fit[o] ? Math.pow(L0[k][o], alpha) : 0))));       // 話し手 S[物][語]（あてはまらない語は言わない）
  let L1 = W.map((_, k) => norm1(list.map((_, o) => S[o][k])));                                       // 考える聞き手 L1[語][物]
  let hit = (L) => { let s = 0; list.forEach((_, o) => W.forEach((_, k) => (s += (S[o][k] * L[k][o]) / list.length))); return s; }; return { W, L0, S, L1, a0: hit(L0), a1: hit(L1) };   // a0, a1 = 確率の割合どおりに答えたときの当たり
}

function draw() {
  clock05 += frameSec(); if (autoOn && clock05 > 4) { clock05 = 0; want05++; if (want05 >= count05) { want05 = 0; seed05 = seed05 >= 3 ? 0 : seed05 + 1; count05 = seed05 ? 3 + seed05 : 3; } fresh05(); }
  printBg(); hudTitle('「その青いの」', '語の札か 1〜9：ことばを言う　← → α（どれだけ考えて話すか）　↑↓ 物の数　N 別の並び　物をクリック：伝えたい物　A 自動　R はじめから　S 画像を保存');
  let W = Math.max(440, width * 0.52), H = height - 124; stage05(30, 84, W, H); table05(W + 46, 84, width - W - 76, H); autoBadge(); drawSelfTest();
}
function thing05(o, x, y, r) { toy(o.kind, x, y - (o.big ? 0 : -r * 0.32), r * (o.big ? 1 : 0.66), TINT05[o.tint][1]); }
function stage05(x, y, w, h) {
  theater(x, y, w, h, 0.62); let s = h * 0.38, on = smooth01((clock05 - 0.8) / 0.5), T = tab05, n = count05, gap = (w - 120) / n, ty = y + h * 0.42, xs = rangeN(n).map((i) => x + 60 + gap * (i + 0.5)), L = T.L1[say05], g = argMax(L); noStroke(); fill(96, 58, 56); rect(x + 60, ty + 34, w - 120, 16, 5); spots05 = [];
  items05.forEach((o, i) => { let r = Math.min(30, gap * 0.3); if (L[i] * on > 0.02) glow(xs[i], ty, r * 2.1, MINT, 0.9 * L[i] * on); thing05(o, xs[i], ty, r); spots05.push([xs[i], ty, r * 1.4]); if (i === want05) { noFill(); stroke(...SPOT); strokeWeight(3); ellipse(xs[i], ty, r * 3, r * 3); }
    [[T.L0[say05][i], [230, 210, 224]], [L[i], MINT]].forEach(([v, c], k) => { let bh = 74, X = xs[i] - 26 + k * 32, Y = ty - 56; noStroke(); fill(60, 30, 60, 150); rect(X, Y - bh, 19, bh, 3); fill(...c); rect(X, Y - bh * v * on, 19, bh * v * on, 3); say(Math.round(v * 100) + '', X + 9.5, Y - bh - 5, c, 12, CENTER); }); });
  let fy = y + h * 0.95, d = (i) => clampv((xs[i] - x - w / 2) / (w * 0.4), -1, 1); puppet(x + w * 0.2, fy, s, { look: [0.4 + d(want05) * 0.6, -0.6], turn: 0.2 + d(want05) * 0.4, talk: clock05 < 0.9 ? Math.abs(Math.sin(clock05 * 14)) : 0 }); puppet(x + w * 0.8, fy, s, { bot: true, look: [-0.4 + d(g) * 0.6 * on, -0.6 * on], turn: -0.2 + d(g) * 0.4 * on, lamp: on });
  bubble(x + w * 0.31, fy - s * 0.86, 150, 44, [255, 252, 243], 0); noStroke(); fill(255, 252, 243); triangle(x + w * 0.31 + 2, fy - s * 0.78, x + w * 0.31 + 2, fy - s * 0.7, x + w * 0.31 - 14, fy - s * 0.72); say('「' + T.W[say05].name + '」', x + w * 0.31 + 75, fy - s * 0.86 + 29, INK, 18, CENTER); if (on > 0.5) { let ok = g === want05; say(ok ? '伝わった' : 'とりちがえ', x + w * 0.31 + 75, fy - s * 0.52, ok ? MINT : [255, 170, 170], 16, CENTER); }
  say('うすい棒：文字どおりの聞き手　ミント：考える聞き手　黄色い輪：伝えたい物', x + w / 2, y + 48, KAMI, 13, CENTER); say('考えて話す人（合成）', x + w * 0.24, y + h - 8, KAMI, 13, CENTER); say('考える聞き手（ロボット）', x + w * 0.79, y + h - 8, KAMI, 13, CENTER);
}
function table05(x, y, w, h) {
  let T = tab05, X = x + 16, n = count05, m = T.W.length; sheet(x, y, w, h, 'ことばを言う（札をクリック）'); chips05 = []; let cx = X, cy = y + 38; textSize(14); T.W.forEach((u, k) => { let t = k + 1 + ' ' + u.name, cw = textWidth(t) + 20; if (cx + cw > x + w - 12) { cx = X; cy += 32; } noStroke(); fill(...(k === say05 ? INK : [255, 253, 246])); stroke(...LINEC); strokeWeight(1); rect(cx, cy, cw, 27, 13); say(t, cx + 10, cy + 19, k === say05 ? KAMI : INK, 14); chips05.push([cx, cy, cw, 27]); cx += cw + 6; });
  let y0 = cy + 62, cw = Math.min(62, (w - 118) / Math.max(n, 6)), rh = Math.min(36, (h - 300) / (2 * m + 2)); let grid = (Y, ttl, f, col, note) => { say(ttl, X, Y - 8, INK, 14); items05.forEach((o, i) => thing05(o, X + 88 + i * cw + cw / 2, Y + 13, 9)); T.W.forEach((u, k) => { let yy = Y + 27 + k * rh; say(u.name, X, yy + rh * 0.68, k === say05 ? INK : DIMC, 13); for (let i = 0; i < n; i++) { let v = f(k, i); noStroke(); fill(...mixCol([244, 236, 224], col, v)); rect(X + 88 + i * cw, yy, cw - 3, rh - 3, 3); if (v > 0.004) say(Math.round(v * 100) + '', X + 88 + i * cw + cw / 2 - 1, yy + rh * 0.66, v > 0.7 && col === MINTD ? KAMI : INK, 12, CENTER); } if (k === say05) { noFill(); stroke(...INK); strokeWeight(1.5); rect(X + 86, yy - 1.5, n * cw + 1, rh, 4); } }); };
  grid(y0, '話し手：伝えたい物（たて）ごとに、どの語を選ぶか（%）', (k, i) => T.S[i][k], SPOT); let y1 = y0 + 27 + m * rh + 36; let two = y1 + 27 + m * rh + 108 < y + h; if (two) grid(y1, '考える聞き手：その語（よこ）を聞いて、どれだと思うか（%）', (k, i) => T.L1[k][i], MINTD);
  let y2 = two ? y1 + 27 + m * rh + 30 : y1; say('当たる割合　文字どおり ' + Math.round(T.a0 * 100) + ' %　→　考える ' + Math.round(T.a1 * 100) + ' %', X, y2, MINTD, 15); say('α = ' + fmtN(alpha05, 1) + (alpha05 === 0 ? '（でたらめに選ぶ）' : alpha05 > 6 ? '（いちばん伝わる語だけ）' : ''), X, y2 + 24, INK, 14); if (y + h - y2 > 70) sayBox('α も語の種類も、この教材で決めた模型。本当の会話では、言いやすさや、前に使った語も効く。', X, y2 + 46, w - 32, DIMC, 13);
}
function utter05(k) { if (k < 0 || k >= tab05.W.length) return; say05 = k; clock05 = 0; autoOn = false; if (!tab05.W[k].fit[want05]) want05 = argMax(tab05.L1[k]); }
function mousePressed() { let k = chips05.findIndex((b) => inBox(mouseX, mouseY, b)), i = spots05.findIndex((p) => Math.hypot(mouseX - p[0], mouseY - p[1]) < p[2]); if (k >= 0) utter05(k); else if (i >= 0) { want05 = i; autoOn = false; clock05 = 0; fresh05(); } return false; }
function keyPressed() {
  if (commonKey('reference', restart05)) return false;
  if (key >= '1' && key <= '9') { utter05(+key - 1); return false; } if (key === RIGHT_ARROW || key === LEFT_ARROW) alpha05 = clampv(Math.round((alpha05 + (key === RIGHT_ARROW ? 0.5 : -0.5)) * 2) / 2, 0, 12); else if (key === UP_ARROW || key === DOWN_ARROW) { count05 = clampv(count05 + (key === UP_ARROW ? 1 : -1), 2, 7); seed05 = Math.max(1, seed05); } else if (key === 'n' || key === 'N') { seed05++; count05 = Math.max(3, count05); } else return false;
  autoOn = false; clock05 = 0; fresh05(); return false;
}

// やってみよう
// 1. はじめの 3 つ（青い四角・青い丸・ばら色の四角）で「青い」と言うと、文字どおりなら半々。考える聞き手は、どちらに傾く？　それはなぜ？
// 2. ← で α を 0 にすると、考える聞き手の答えはどうなる？　→ で 12 にすると？
// 3. 1 語では、どうしても伝わらない物がある並びを N で探そう
// 4. ★ PLANT05 を書きかえて、「大きい」が役に立つ場面を作ろう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let one = true, best = true, flat = true, lie = true, swap = true, gain = true;
  for (let s = 1; s <= 80; s++) {
    let list = shuffle05(s, 2 + (s % 6)), a = (s % 13) / 2, T = reason05(list, a), Z = reason05(list, 0); for (let r of T.L0.concat(T.S, T.L1)) if (!near(sumOf(r), 1, 1e-9)) one = false;
    list.forEach((_, o) => { let ok = Z.W.filter((u) => u.fit[o]).length; Z.W.forEach((u, k) => { if (!near(Z.S[o][k], u.fit[o] ? 1 / ok : 0, 1e-12)) flat = false; if (!u.fit[o] && T.S[o][k] > 0) lie = false; }); }); let e = (L) => { let v = 0; list.forEach((_, o) => T.W.forEach((_, k) => { if (T.S[o][k] > 0) v += T.S[o][k] * Math.log(L[k][o]); })); return v; }; if (e(T.L1) < e(T.L0) - 1e-9) best = false; if (T.a1 < T.a0 - 1e-9) gain = false;
    let rev = reason05(list.slice().reverse(), a); if (!near(rev.a1, T.a1, 1e-9)) swap = false;
  }
  check('聞き手も話し手も、確率の合計は 1（80 通りの並び）', one); check('α = 0 なら、本当のことばの中で、どれも同じ割合', flat); check('あてはまらない語は、決して言わない', lie); check('考える聞き手は、文字どおりの聞き手より悪くならない（当たる割合と、対数の点）', best && gain); check('物の並び順を変えても、当たる割合は同じ', swap);
  let P = reason05(PLANT05, 3), b = P.W.findIndex((u) => u.name === '青い'); check('見本の場面：「青い」は文字どおりなら半々、考えると青い四角に傾く', near(P.L0[b][0], 0.5) && P.L1[b][0] > 0.7 && P.a1 > P.a0 + 0.05);
  let H = reason05(PLANT05, 40), c = P.W.findIndex((u) => u.name === '丸い'); check('α が大きいと、いちばん伝わる語（青い丸なら「丸い」）だけを選ぶ', H.S[1][c] > 0.999 && P.S[1][c] < 0.95); let lone = reason05([PLANT05[0]], 3); check('物が 1 つだけなら、どの語でも必ず伝わる', near(lone.a0, 1) && near(lone.a1, 1)); reportSelfTest();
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
