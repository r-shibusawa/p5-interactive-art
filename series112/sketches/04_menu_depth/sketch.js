// ============================================
// 04 広いか、深いか ─ 64 個の項目を、1 枚に全部ならべる？ 2 つずつ 6 回えらぶ？ 階段の分け方で、かかる時間が変わる。
// 1 段に b 個あるとき：初めての人は上から順にさがす → c + t·(b + 1)/2 秒。場所を覚えた人は → c + k·log₂(b) 秒。段の数だけ足す。
// 64 = 2^6 なので、分け方は 11 通り（順番は合計を変えない）。64×1、8×8、4×4×4、2×2×2×2×2×2 が、同じ数ずつの分け方。
// 覚えた人の k·log₂(b) を全部の段で足すと、いつも 6k。だから段の少ない 64×1 がいちばん速い。秒数は、この教材で決めた模型。
// 1〜4 分け方　Z 初めて / 覚えた　← → 1 個を見る時間 t　↑↓ 1 段ごとの手間 c　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（製図台：白い紙、黒鉛、朱、うすい水色）
const KAMI = [249, 248, 242];            // 背景（製図用紙）
const INK = [46, 51, 59];                // 文字（黒鉛）
const SHU = [217, 72, 41], MIZU = [160, 212, 225], AOI = [34, 116, 146], KIN = [198, 150, 58], NAMARI = [138, 145, 152], OKC = [30, 118, 88], BADC = [182, 28, 46];
const DIMC = [94, 101, 110], PANEL = [255, 255, 252], LINEC = [205, 217, 222];

const LOOK04 = 0.25, OPEN04 = 0.7, KNOW04 = 0.15;   // ★ t [秒/個]、c [秒/段]、k [秒/ビット]
const FORM04 = [[64], [8, 8], [4, 4, 4], [2, 2, 2, 2, 2, 2]];
let look04, open04, sel04, knows04, clock04, goal04, goals04;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { look04 = LOOK04; open04 = OPEN04; sel04 = 1; knows04 = false; clock04 = 0; goal04 = 0; rngPush(1204); goals04 = Array.from({ length: 40 }, () => rndInt(64)); rngPop(); }
function level04(b, c, t, known) { return c + (known ? KNOW04 * Math.log2(b) : (t * (b + 1)) / 2); }      // 1 段の平均の時間
function mean04(f, c, t, known) { return sumOf(f.map((b) => level04(b, c, t, known))); }                 // 分け方 f の平均の時間（式）
function digits04(f, i) { let d = [], r = i; for (let k = f.length - 1; k >= 0; k--) { d[k] = r % f[k]; r = Math.floor(r / f[k]); } return d; }   // 項目 i は、各段の何番目か
function one04(f, i, c, t, known) { return sumOf(digits04(f, i).map((d, k) => c + (known ? KNOW04 * Math.log2(f[k]) : t * (d + 1)))); }   // 項目 i を選ぶ時間
function splits04(n, m) { if (n === 0) return [[]]; let a = []; for (let k = Math.min(n, m === undefined ? n : m); k >= 1; k--) for (let r of splits04(n - k, k)) a.push([Math.pow(2, k), ...r]); return a; }   // 2^n の分け方を全部
function nameOf04(f) { return f.length === 1 ? f[0] + '×1' : f.length === 6 ? '2 を 6 段' : f.join('×'); }

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000, f = FORM04[sel04], it = goals04[goal04 % 40], T = one04(f, it, open04, look04, knows04); clock04 += dt * (sel04 === 0 && !knows04 ? 2.5 : 1); if (clock04 > T + 0.9) { clock04 = 0; goal04++; if (autoOn) { sel04 = (sel04 + 1) % 4; if (sel04 === 1) knows04 = !knows04; } f = FORM04[sel04]; it = goals04[goal04 % 40]; }
  kamiBg(); hudTitle('広いか、深いか', '1〜4 分け方　Z 初めて / 覚えた　← → 1 個を見る時間　↑↓ 1 段ごとの手間　A 自動　R はじめから　S 画像を保存');
  let x = 40, y = 92, w = width * 0.58, h = height - 134; frameBox(x, y, w, h, nameOf04(f) + '：' + (knows04 ? '場所を覚えた人' : '初めての人（上から順にさがす）')); menuScene04(x + 16, y + 40, w - 32, h - 56, f, it, clock04); side04(x + w + 24, y, width - w - 104, h); autoBadge(); drawSelfTest();
}
function menuScene04(x, y, w, h, f, it, t) {
  let d = digits04(f, it), tt = t, at = 0, seen = -1; while (at < f.length) { let c = open04 + (knows04 ? KNOW04 * Math.log2(f[at]) : look04 * (d[at] + 1)); if (tt < c) { seen = knows04 ? -1 : Math.floor((tt - open04) / look04); break; } tt -= c; at++; }
  say('さがすもの：' + (it + 1) + ' 番', x, y + 16, SHU, 17); say(at >= f.length ? '見つけた！　' + fmtN(one04(f, it, open04, look04, knows04), 2) + ' 秒' : at + 1 + ' 段目：' + (tt < open04 ? (at ? '次の段をひらく' : 'メニューをひらく') : knows04 ? '覚えた場所へ' : '順に見る'), x + w, y + 16, at >= f.length ? OKC : INK, 16, RIGHT);
  let big = f.length === 1, cols = big ? 4 : f.length, gap = 12, cw = (w - gap * (cols - 1)) / cols, top = y + 34, H = h - 40, base = 0, unit = 64;
  if (big) { let rh = H / 16; for (let i = 0; i < 64; i++) cell04(x + Math.floor(i / 16) * (cw + gap), top + (i % 16) * rh, cw, rh - 4, i + 1 + ' 番', at > 0 && i === it, at === 0 && i === Math.min(seen, d[0]), at === 0 && i < seen); return; }
  for (let k = 0; k < f.length; k++) { let X = x + k * (cw + gap), b = f[k], rh = Math.min(66, H / b), span = unit / b, ty = top + (k * Math.max(0, H - rh * b)) / Math.max(1, f.length - 1), open = k < at || (k === at && tt >= open04 * 0.5); if (!open) { stroke(...LINEC); strokeWeight(1.5); noFill(); dashed([6, 6]); rect(X, ty, cw, rh * b - 4, 8); dashed(); }
    else for (let i = 0; i < b; i++) { let lo = base + i * span; cell04(X, ty + i * rh, cw, rh - 5, span === 1 ? lo + 1 + ' 番' : cw > 100 ? lo + 1 + ' 〜 ' + (lo + span) : lo + 1 + '〜', k < at && i === d[k], k === at && i === Math.min(seen, d[k]), k === at && i < seen); }
    base += d[k] * span; unit = span; }
}
function cell04(x, y, w, h, s, on, look, old) { stroke(...(on ? SHU : look ? KIN : LINEC)); strokeWeight(on || look ? 2.4 : 1); fill(...(on ? [253, 226, 216] : look ? [252, 240, 208] : old ? [234, 238, 240] : PANEL)); rect(x, y, w, h, Math.min(7, h / 3)); say(s, x + w / 2, y + h / 2 + 5, on ? SHU : old ? NAMARI : INK, clampv(h * 0.5, 12, 15), CENTER); if (look) { noStroke(); fill(...KIN); ellipse(x + 12, y + h / 2, 8, 8); } }
function side04(x, y, w, h) {
  panelBox(x, y, w, h); let bx = x + 18, bw = w - 36, all = splits04(6).map((f) => ({ f, a: mean04(f, open04, look04, false), b: mean04(f, open04, look04, true) })), top = Math.max(...all.map((q) => q.a)), i1 = argMin(all.map((q) => q.a)), i2 = argMin(all.map((q) => q.b)), lh = (h - 214) / 11;
  say('t = ' + fmtN(look04, 2) + ' 秒/個　c = ' + fmtN(open04, 1) + ' 秒/段', bx, y + 28, INK, 16); legend(bx, y + 48, [[AOI, '初めての人：順にさがす'], [SHU, '覚えた人：場所がわかる']]); say('平均 [秒]　★ 最短', bx + bw, y + 72, DIMC, 13, RIGHT);
  all.forEach((q, i) => { let yy = y + 88 + i * lh, on = nameOf04(q.f) === nameOf04(FORM04[sel04]), lab = nameOf04(q.f); if (on) { noStroke(); fill(253, 240, 232); rect(bx - 8, yy - 2, bw + 16, lh - 2, 6); } say(lab, bx, yy + 20, on ? SHU : INK, 13); let gx = bx + 92, gw = bw - 152; hbar(gx, yy + 4, gw, 10, q.a / top, AOI); hbar(gx, yy + 18, gw, 10, q.b / top, SHU); say((i === i1 ? '★ ' : '') + fmtN(q.a, 2), bx + bw, yy + 13, AOI, i === i1 ? 13 : 12, RIGHT); say((i === i2 ? '★ ' : '') + fmtN(q.b, 2), bx + bw, yy + 28, SHU, i === i2 ? 13 : 12, RIGHT); });
  sayBox('初めての人には ' + nameOf04(all[i1].f) + '、覚えた人には ' + nameOf04(all[i2].f) + ' がいちばん速い。同じ画面でも、慣れで答えが変わる。64 個を 1 枚にならべられる広さがあれば、の話。', bx, y + h - 92, bw, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('menu_depth', restart04)) return false;
  if (key >= '1' && key <= '4') sel04 = +key - 1; else if (key === 'z' || key === 'Z') knows04 = !knows04; else if (key === LEFT_ARROW) look04 = Math.max(0.05, +(look04 - 0.05).toFixed(2)); else if (key === RIGHT_ARROW) look04 = Math.min(0.6, +(look04 + 0.05).toFixed(2)); else if (key === UP_ARROW) open04 = Math.min(6, +(open04 + 0.3).toFixed(1)); else if (key === DOWN_ARROW) open04 = Math.max(0.1, +(open04 - 0.3).toFixed(1)); else return false;
  autoOn = false; clock04 = 0; return false;
}

// やってみよう
// 1. ↑↓ で 1 段ごとの手間 c を変えると、初めての人の最短はどう動く？
// 2. ← → で 1 個を見る時間 t を短くすると？ c と t の「比」だけで決まることを確かめよう。
// 3. 覚えた人の最短は、どんなに変えても 64×1。なぜ？
// 4. ★ KNOW04 を 0 にすると、覚えた人の時間は何だけで決まる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let F = splits04(6), best = (c, t, kn) => F[argMin(F.map((f) => mean04(f, c, t, kn)))]; check('64 = 2^6 の分け方は 11 通りで、かけるとどれも 64', F.length === 11 && F.every((f) => f.reduce((a, b) => a * b, 1) === 64) && new Set(F.map(String)).size === 11);
  let all = Array.from({ length: 64 }, (_, i) => i); check('平均の時間：式の答えと、64 項目すべての平均が一致（初めて・覚えた）', F.every((f) => [false, true].every((kn) => near(meanOf(all.map((i) => one04(f, i, 0.7, 0.25, kn))), mean04(f, 0.7, 0.25, kn), 1e-9)))); check('各段の番号から、もとの項目番号にもどせる', F.every((f) => all.every((i) => digits04(f, i).reduce((a, d, k) => a * f[k] + d, 0) === i)));
  check('段の順番を入れかえても、平均は同じ', near(mean04([16, 4], 0.7, 0.25, false), mean04([4, 16], 0.7, 0.25, false), 1e-12)); check('初めての人：手間 c が小さいと 4×4×4、大きいと 8×8、とても大きいと 64×1 が最短', String(best(0.1, 0.25, false)) === '4,4,4' && String(best(1.5, 0.25, false)) === '8,8' && String(best(9, 0.25, false)) === '64');
  let ok = true; for (let c = 0.1; c < 8; c += 0.3) for (let t of [0.1, 0.25, 0.5]) { if (String(best(c, t, false)) !== String(best(c * 2, t * 2, false))) ok = false; if (best(c, t, true).length !== 1) ok = false; } check('最短の分け方は c と t の比だけで決まる。覚えた人は、いつも 64×1', ok); let len = [0.05, 0.3, 1, 3, 9, 30].map((c) => best(c, 0.25, false).length); check('1 段ごとの手間がふえるほど、最短の段の数はへる（ふえることはない）', len.every((v, i) => !i || v <= len[i - 1]) && len[0] > len[5]); reportSelfTest();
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
