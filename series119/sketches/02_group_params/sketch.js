// ============================================
// 02 ちょうどよさは人それぞれ ─ 近づくロボットの「止まる距離」と「速さ」の好みがちがう、合成のグループ A・B・C。1 つの設定で、みんなに合わせられる？
// 不満 = 好みからのずれの 2 乗（この教材で決めた模型）。平均の設定は「全員の合計」では最小なのに、中心が平均とちがうグループは、かならず損をする。
// グループの中でも、人のちがいは大きい。1 人ずつにたずねれば合わせられるが、答えはゆらぐので、少ない回数ではかえって外れる。
// グループは、つまみのちがう集まりというだけで、どんな人たちかは決めていない。
// 1 平均の設定　2 グループごと　3 ひとりずつ　矢印・ドラッグ 自分で動かす　Z X たずねる回数　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（朝の駅前：うすいコンクリート、洗った空、だいだいのロボット、街路樹）
const CONC = [230, 230, 224], SKYW = [196, 222, 240], PANEL = [252, 252, 249];   // 広場の床、朝の空、白い板
const INK = [38, 50, 66], DIMC = [88, 98, 108], LINEC = [207, 211, 208];     // 文字、小さい文字、線
const ORNG = [238, 110, 30], ORND = [178, 72, 8];                            // ロボットのだいだいと、文字用のこいだいだい
const LEAF = [92, 150, 90], LEAFD = [48, 104, 58], SORA = [66, 128, 182], SORAD = [36, 92, 148], UME = [198, 74, 112], UMED = [160, 40, 80], YAMA = [230, 176, 50];
const OKC = [30, 108, 66], BADC = [180, 32, 40];

const MID02 = [[-1.25, -0.9], [0.2, 1.25], [1.35, -0.5]];   // ★ グループの中心（めもり単位。距離、速さ）
const IN02 = 0.55, ASKW02 = 0.8;         // ★ グループの中のばらつきと、1 回の答えのゆらぎ（めもり単位）
const WAY02 = ['平均の設定', 'グループごと', 'ひとりずつ'], TINT02 = [[66, 128, 182], [92, 150, 90], [198, 74, 112]];
let way02 = 0, ask02 = 3, seed02 = 1, folk02 = [], dial02 = [0, 0], clock02 = 0, free02 = false, drag02 = false, box02 = null, turn02 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart02(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart02() { way02 = 0; ask02 = 3; seed02 = 1; clock02 = 0; free02 = false; fresh02(); }
function fresh02() { folk02 = makeFolk02(seed02, 40); dial02 = mean02(folk02); }

// ---- 合成の人たちと、3 通りの設定
function makeFolk02(seed, n) { rngPush(seed * 919); let out = []; for (let g = 0; g < 3; g++) for (let i = 0; i < n; i++) { let q = { g, p: [MID02[g][0] + IN02 * randn(), MID02[g][1] + IN02 * randn()], err: [] }; for (let k = 0; k < 12; k++) q.err.push([ASKW02 * randn(), ASKW02 * randn()]); out.push(q); } rngPop(); return out; }
function mean02(a) { return [meanOf(a.map((q) => q.p[0])), meanOf(a.map((q) => q.p[1]))]; }
function miss02(p, s) { return (p[0] - s[0]) * (p[0] - s[0]) + (p[1] - s[1]) * (p[1] - s[1]); }   // 不満 = ずれの 2 乗
function asked02(q, k) { let a = q.err.slice(0, k); return [q.p[0] + meanOf(a.map((e) => e[0])), q.p[1] + meanOf(a.map((e) => e[1]))]; }   // k 回たずねた答えの平均
function setting02(folk, q, way, k) { return way === 0 ? mean02(folk) : way === 1 ? mean02(folk.filter((r) => r.g === q.g)) : asked02(q, k); }
function lossBy02(folk, way, k, dial) { let ms = way === 0 ? [mean02(folk)] : [0, 1, 2].map((g) => mean02(folk.filter((r) => r.g === g))); return [0, 1, 2].map((g) => meanOf(folk.filter((q) => q.g === g).map((q) => miss02(q.p, dial || (way === 0 ? ms[0] : way === 1 ? ms[g] : asked02(q, k)))))); }
function real02(p) { return [1.35 + 0.33 * p[0], 0.75 + 0.2 * p[1]]; }   // めもり → 止まる距離（m）と速さ（m/秒）

function draw() {
  let dt = frameSec(); clock02 += dt; if (autoOn) { let q = Math.floor(clock02 / 7) % 3; if (q !== way02 || free02) { way02 = q; free02 = false; } } turn02 += dt;
  asaBg(); hudTitle('ちょうどよさは人それぞれ', '1〜3 設定の決め方　矢印・ドラッグ 自分で動かす　Z X たずねる回数　N 別の人たち　A 自動　R はじめから　S 画像を保存'); drawChips(WAY02, free02 ? -1 : way02, 30, 80);
  let w = width - 60, h = height - 168, wl = w * 0.46; plane02(30, 120, wl, h); lanes02(30 + wl + 16, 120, w - wl - 16, h * 0.52); bars02(30 + wl + 16, 120 + h * 0.52 + 14, w - wl - 16, h * 0.48 - 14); say('A・B・C は、つまみのちがう合成の集まり。どんな人かは決めていない。中の個人差も大きい', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function plane02(x, y, w, h) {
  sheet(x, y, w, h, '120 人の好み（点 1 つが 1 人）'); let g = { x: x + 50, y: y + 56, w: w - 72, h: h - 112, x0: -3, x1: 3, y0: -3, y1: 3 }; box02 = g; stroke(...LINEC); strokeWeight(1); fill(244, 246, 244); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); for (let u of [-2, -1, 0, 1, 2]) { say(fmtN(real02([u, 0])[0], 1), gX(g, u), g.y + g.h + 17, DIMC, 12, CENTER); say(fmtN(real02([0, u])[1], 2), g.x - 6, gY(g, u) + 4, DIMC, 12, RIGHT); } say('止まってほしい距離（m） →', g.x + g.w, g.y + g.h + 36, INK, 13, RIGHT); say('ちょうどよい速さ（m/秒）', g.x, g.y - 9, INK, 13);
  let ms = free02 ? [dial02] : way02 === 0 ? [mean02(folk02)] : way02 === 1 ? [0, 1, 2].map((k) => mean02(folk02.filter((q) => q.g === k))) : []; for (let q of folk02) { let s = free02 ? dial02 : way02 === 0 ? ms[0] : way02 === 1 ? ms[q.g] : asked02(q, ask02); stroke(...TINT02[q.g], 60); strokeWeight(1); line(gX(g, q.p[0]), gY(g, q.p[1]), gX(g, s[0]), gY(g, s[1])); }
  for (let q of folk02) { noStroke(); fill(...TINT02[q.g], 210); ellipse(gX(g, q.p[0]), gY(g, q.p[1]), 9, 9); if (way02 === 2 && !free02) { let s = asked02(q, ask02); noFill(); stroke(...ORNG, 200); strokeWeight(1.3); ellipse(gX(g, s[0]), gY(g, s[1]), 6, 6); } }
  for (let k = 0; k < 3; k++) { let m = mean02(folk02.filter((q) => q.g === k)); say('ABC'[k], gX(g, m[0]), gY(g, m[1]) + 7, INK, 22, CENTER); } for (let s of ms) { noFill(); stroke(...ORNG); strokeWeight(3); ellipse(gX(g, s[0]), gY(g, s[1]), (2 * g.w) / 6, (2 * g.h) / 6); noStroke(); fill(...ORNG); ellipse(gX(g, s[0]), gY(g, s[1]), 13, 13); }
  if (ms.length) say('だいだいの輪の中 = 不満が 1 より小さい人', x + w - 16, y + 25, ORND, 13, RIGHT); else say('だいだいの小さな輪 = その人向けの設定', x + w - 16, y + 25, ORND, 13, RIGHT);
}
function lanes02(x, y, w, h) {           // 3 つの通路：いまの設定で、ロボットが 1 人ずつに近づく
  sheet(x, y, w, h, 'いまの設定で、1 人ずつに近づくと'); let who = Math.floor(turn02 / 4.5), t = turn02 % 4.5, lh = (h - 44) / 3; for (let g = 0; g < 3; g++) { let L = folk02.filter((q) => q.g === g), q = L[(who * 7 + g * 3) % L.length], s = free02 ? dial02 : setting02(folk02, q, way02, ask02), R = real02(s), P = real02(q.p), b = [x + 14, y + 36 + g * lh, w - 28, lh - 8], v = { k: (w - 110) / 4.4, x: b[0] + 30, y: b[1] + b[3] / 2 };
    clipBox(b[0], b[1], b[2], b[3], 6, () => { floorTiles(b, v); let d = Math.max(R[0], 4 - Math.max(0.15, R[1]) * t * 1.6), px = 4.1; noFill(); stroke(...TINT02[g]); strokeWeight(2); drawingContext.setLineDash([5, 5]); arc(mX(v, px), mY(v, 0), 2 * P[0] * v.k, 2 * P[0] * v.k, Math.PI * 0.86, Math.PI * 1.14); drawingContext.setLineDash([]); personTop(v, px, 0, Math.PI, TINT02[g]); robotTop(v, px - d, 0, 0);
      if (d <= R[0] + 1e-6 || t > 2.6) { let dd = s[0] - q.p[0], vv = s[1] - q.p[1], a = Math.abs(dd) >= Math.abs(vv) ? dd : vv, m = miss02(q.p, s) < 1 ? 'まあ、いいかな' : a === dd ? (dd < 0 ? '近すぎる' : '遠すぎる') : vv > 0 ? '速すぎる' : 'おそすぎる'; sayTag(m, mX(v, px) - 74, b[1] + b[3] * 0.5 + 16, miss02(q.p, s) < 1 ? LEAFD : UMED); } }); say('ABC'[g], b[0] + 10, b[1] + 20, INK, 15); }
}
function bars02(x, y, w, h) {
  sheet(x, y, w, h, 'グループごとの、不満の平均'); let L = [0, 1, 2].map((k) => lossBy02(folk02, k, ask02)), cur = lossBy02(folk02, way02, ask02, free02 ? dial02 : null), bw = w * 0.36, top = 3.4;
  for (let g = 0; g < 3; g++) { let Y = y + 58 + g * 34; say('ABC'[g], x + 18, Y, INK, 15); hbar(x + 42, Y - 12, bw, 14, cur[g] / top, TINT02[g]); say(fmtN(cur[g]), x + 50 + bw, Y, INK, 14); } let Y = y + 160; say('全員の平均', x + 18, Y, INK, 14); say(fmtN(meanOf(cur)), x + 50 + bw, Y, ORND, 15);
  let x2 = x + w * 0.56; WAY02.forEach((s, k) => { let yy = y + 58 + k * 34; say(s, x2, yy, !free02 && k === way02 ? ORND : INK, 14); say(fmtN(meanOf(L[k])), x + w - 18, yy, !free02 && k === way02 ? ORND : INK, 15, RIGHT); }); say('（全員の平均で比べる）', x2, y + 25, DIMC, 12); say('ひとりに ' + ask02 + ' 回たずねる（Z X）', x2, Y, DIMC, 13);
  sayBox('計算：平均の設定の不満 = グループ中心のずれの 2 乗 + 中のばらつき。ひとりずつなら 2 × ' + fmtN(ASKW02 * ASKW02) + ' ÷ 回数 で、' + need02() + ' 回からグループごとに勝つ。', x + 18, Y + 22, w - 36, DIMC, 13);
}
function need02() { for (let k = 1; k < 99; k++) if ((2 * ASKW02 * ASKW02) / k < 2 * IN02 * IN02) return k; return 99; }   // 何回たずねれば、グループごとの設定より（平均で）よくなるか
function moveDial02() { let g = box02; if (!g) return; dial02 = [clampv(-3 + (6 * (mouseX - g.x)) / g.w, -3, 3), clampv(3 - (6 * (mouseY - g.y)) / g.h, -3, 3)]; free02 = true; autoOn = false; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way02 = c; free02 = false; autoOn = false; } else if (box02 && inBox(mouseX, mouseY, [box02.x, box02.y, box02.w, box02.h])) { drag02 = true; moveDial02(); } return false; }
function mouseDragged() { if (drag02) moveDial02(); return false; }
function mouseReleased() { drag02 = false; }
function keyPressed() {
  if (commonKey('group-params', restart02)) return false; let a = { [LEFT_ARROW]: [-0.2, 0], [RIGHT_ARROW]: [0.2, 0], [UP_ARROW]: [0, 0.2], [DOWN_ARROW]: [0, -0.2] }[key];
  if (a) { if (!free02) dial02 = mean02(folk02); free02 = true; dial02 = [clampv(dial02[0] + a[0], -3, 3), clampv(dial02[1] + a[1], -3, 3)]; } else if (key >= '1' && key <= '3') { way02 = +key - 1; free02 = false; } else if (key === 'z' || key === 'Z') ask02 = Math.max(1, ask02 - 1); else if (key === 'x' || key === 'X') ask02 = Math.min(12, ask02 + 1); else if (key === 'n' || key === 'N') { seed02++; fresh02(); } else return false; autoOn = false; return false;
}

// やってみよう
// 1. 1 のとき、だいだいの輪の中に何人いる？ 平均の場所のそばに、人はいる？
// 2. 輪をドラッグして、3 つの棒がどれも 2 より小さくなる所をさがそう
// 3. 3 で、Z を押してたずねる回数を 1 にすると、2 とどちらがよい？
// 4. 何回もたずねるのは、相手には手間。答えずにすむ合わせ方は、あるかな？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let F = makeFolk02(4, 300), L = [0, 1, 2].map((k) => lossBy02(F, k, 3)), m = mean02(F), c = [0, 1, 2].map((g) => mean02(F.filter((q) => q.g === g)));
  check('平均の設定の損 − 自分たちの設定の損 = 中心のずれの 2 乗（ぴったり）', [0, 1, 2].every((g) => near(L[0][g] - L[1][g], miss02(c[g], m), 1e-9))); check('中心が平均とちがうグループは、どれも平均の設定のほうが悪い', [0, 1, 2].every((g) => miss02(c[g], m) > 0.1 && L[0][g] > L[1][g]));
  check('それでも 1 つだけ選ぶなら、全員の合計では平均がいちばんよい', rangeN(24).every((i) => { let a = (i / 24) * 6.2832; return meanOf(lossBy02(F, 0, 0, [m[0] + 0.3 * Math.cos(a), m[1] + 0.3 * Math.sin(a)])) > meanOf(L[0]); })); let same = F.map((q) => ({ g: q.g, err: q.err, p: [q.p[0] - c[q.g][0], q.p[1] - c[q.g][1]] })); check('中心がみな同じなら、差は消える', [0, 1, 2].every((g) => near(lossBy02(same, 0, 0)[g], lossBy02(same, 1, 0)[g], 1e-9)));
  let one = [1, 4, 12].map((k) => meanOf(lossBy02(F, 2, k))); check('ひとりずつの損は 2σ² ÷ 回数 に近い', [1, 4, 12].every((k, i) => Math.abs(one[i] * k - 2 * ASKW02 * ASKW02) < 0.25)); check('1 回だけたずねるより、グループごとのほうがよい。12 回なら逆', one[0] > meanOf(L[1]) && one[2] < meanOf(L[1]));
  check('平均の設定では、輪に入る人（不満が 1 より小さい）が 3 割より少ない', F.filter((q) => miss02(q.p, m) < 1).length < 0.3 * F.length); reportSelfTest();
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
