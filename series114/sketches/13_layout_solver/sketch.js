// ============================================
// 13 画面が変わっても崩れない ─ 部品の場所を数字で決めておくと、画面の幅が変わったとたんに、はみ出したり重なったりする。代わりに「決まり」を書いて、計算で並べる。
// かならず守る決まり（= と ≧）：はしから 20、すき間 16、左右の柱は同じ幅、最小の幅。できれば守りたい願い（〜）：ちょうどよい幅。
// 解き方：願いからのずれの 2 乗和が最小で、決まりを全部守る答え。効いている ≧ の組み合わせを全部ためす（小さな問題なので間に合う）。守りきれない幅では、右の柱を下へたたむ。
// 画面のはしをドラッグ・← → 幅　1〜4 決まりの入／切　F 数字で決めた並べ方　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const EDGE13 = 20, GAP13 = 16;           // ★ はしから、すき間
const LOW13 = [130, 240, 130], WISH13 = [190, 560, 230];   // ★ 左の柱・本文・右の柱の、最小の幅と、ちょうどよい幅
const RULE13 = ['はしから 20', '左右の柱は同じ幅', '最小の幅を守る', '入らなければ、たたむ'];
let wide13 = 900, on13 = [true, true, true, true], fixed13 = false, clock13 = 0, drag13 = false, lay13 = null, room13 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart13(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart13() { wide13 = 900; on13 = [true, true, true, true]; fixed13 = false; clock13 = 0; drag13 = false; }

// ---- 小さな解き手。rules = { a: 係数の列, b: 数, k: '=' '>' '~', w: 願いの強さ }
function solve13(n, rules) {             // → { v: 答え, cost: 願いからのずれ, ok }。決まりを全部守れないときは ok = false
  let eq = rules.filter((r) => r.k === '='), ge = rules.filter((r) => r.k === '>'), so = rules.filter((r) => r.k === '~'), H = rangeN(n).map((i) => rangeN(n).map((j) => (i === j ? 1e-7 : 0))), g = rangeN(n).map(() => 0), best = { ok: false, v: rangeN(n).map(() => 0), cost: Infinity };
  for (let r of so) for (let i = 0; i < n; i++) { g[i] += r.w * r.a[i] * r.b; for (let j = 0; j < n; j++) H[i][j] += r.w * r.a[i] * r.a[j]; }
  for (let m = 0; m < 1 << ge.length; m++) {   // どの ≧ が「ちょうど =」になるかを、全部ためす
    let act = eq.concat(ge.filter((_, i) => (m >> i) & 1)), k = act.length; if (k > n) continue; let M = rangeN(n + k).map((i) => rangeN(n + k).map((j) => (i < n && j < n ? H[i][j] : i < n ? act[j - n].a[i] : j < n ? act[i - n].a[j] : 0))), v = solveLin(M, g.concat(act.map((r) => r.b))).slice(0, n); if (!v.every((u) => isFinite(u) && Math.abs(u) < 1e6)) continue;
    if (!eq.every((r) => Math.abs(val13(r, v) - r.b) < 1e-4) || !ge.every((r) => val13(r, v) >= r.b - 1e-5)) continue; let c = cost13(so, v); if (c < best.cost - 1e-9) best = { ok: true, v, cost: c };
  } return best;
}
function val13(r, v) { let s = 0; for (let i = 0; i < v.length; i++) s += r.a[i] * v[i]; return s; }
function cost13(so, v) { return sumOf(so.filter((r) => r.k === '~').map((r) => r.w * (val13(r, v) - r.b) ** 2)); }
// ---- 決まりを書く。未知数は、部品ごとの [左はし x, 幅 w] の順
function rules13(W, use, idx) {          // idx = 横に並べる部品（0 左の柱、1 本文、2 右の柱）
  let n = idx.length * 2, U = (o) => rangeN(n).map((i) => o[i] || 0), r = [], last = n - 2; if (use[0]) { r.push({ a: U({ 0: 1 }), b: EDGE13, k: '=', s: '左はしから 20' }); r.push({ a: U({ [last]: 1, [last + 1]: 1 }), b: W - EDGE13, k: '=', s: '右はしから 20' }); }
  for (let i = 0; i < idx.length - 1; i++) r.push({ a: U({ [2 * i + 2]: 1, [2 * i]: -1, [2 * i + 1]: -1 }), b: GAP13, k: '=', s: 'すき間 16（' + (i + 1) + '）' }); let a = idx.indexOf(0), c = idx.indexOf(2); if (use[1] && a >= 0 && c >= 0) r.push({ a: U({ [2 * a + 1]: 1, [2 * c + 1]: -1 }), b: 0, k: '=', s: '左右の柱は同じ幅' });
  idx.forEach((p, i) => { if (use[2]) r.push({ a: U({ [2 * i + 1]: 1 }), b: LOW13[p], k: '>', s: ['左の柱', '本文', '右の柱'][p] + ' ≧ ' + LOW13[p] }); r.push({ a: U({ [2 * i + 1]: 1 }), b: WISH13[p], k: '~', w: p === 1 ? 1 : 4, s: ['左の柱', '本文', '右の柱'][p] + ' 〜 ' + WISH13[p] }); }); return r;
}
function layout13(W, use) {              // 入る並べ方を、上から順にためす：3 列 → 右の柱を下へ → 全部たて
  let plans = use[3] ? [[0, 1, 2], [0, 1], [1]] : [[0, 1, 2]], out = null; for (let idx of plans) { let r = rules13(W, use, idx), s = solve13(idx.length * 2, r); out = { idx, rules: r, ...s }; if (s.ok) return out; } let loose = out.rules.filter((r) => r.k !== '>'), s = solve13(out.idx.length * 2, loose); return { ...out, v: s.v, cost: s.cost, broke: true };   // 守れない ≧ は、あきらめて並べる
}
function cards13(w) { let n = Math.max(1, Math.min(6, Math.floor((w + GAP13) / (92 + GAP13)))); return { n, w: Math.max(4, (w - (n - 1) * GAP13) / n) }; }   // 本文の中の本：入るだけの列数で、幅は等しく

function draw() {
  let dt = frameSec(); if (autoOn) { clock13 += dt; let t = clock13 % 24; wide13 = 620 + 330 * Math.cos((2 * Math.PI * clock13) / 12); fixed13 = t > 12; } room13 = [30, 84, width * 0.68, height - 130]; let most = room13[2] - 50; wide13 = clampv(wide13, 270, Math.max(300, Math.min(1000, most))); lay13 = layout13(wide13, on13);
  yoruBg(); hudTitle('画面が変わっても崩れない', '画面のはしをドラッグ・← → 幅　1〜4 決まりの入／切　F 数字で決めた並べ方　A 自動　R はじめから　S 画像を保存'); let [x, y, w, h] = room13; noStroke(); fill(10, 15, 30, 170); rect(x, y, w, h, 8); let sx = x + 20, sy = y + 44, sh = h - 64;
  drawToy13(sx, sy, wide13, sh); let ex = sx + wide13; noStroke(); fill(...(drag13 ? ENJI : BRASS)); rect(ex + 3, sy + sh / 2 - 40, 9, 80, 5); stroke(...DIMY); strokeWeight(1); line(sx, y + 24, ex, y + 24); line(sx, y + 18, sx, y + 30); line(ex, y + 18, ex, y + 30); say('画面の幅 ' + fmtN(wide13, 0), sx + wide13 / 2, y + 18, HOSHI, 14, CENTER);
  side13(x + w + 20, y, width - x - w - 50, h); say(fixed13 ? '数字で決めた並べ方：幅 900 のときの場所を、そのまま使っている' : '決まりで並べる：幅が変わるたびに解き直している', 30, height - 14, fixed13 ? [255, 150, 130] : HOSHI, 13); autoBadge(); drawSelfTest();
}
function drawToy13(x, y, W, H) {         // 小さな図書館の画面
  let L = fixed13 ? { ...layout13(900, [true, true, true, true]), idx: [0, 1, 2] } : lay13, pos = [null, null, null]; L.idx.forEach((p, i) => (pos[p] = [L.v[2 * i], Math.max(0, L.v[2 * i + 1])])); clipBox(x, y, W, H, 10, () => {
    noStroke(); fill(...KAMI); rect(x, y, W, H); gradBox(x, y, W, 44, [52, 66, 100], [38, 50, 80]); say('夜の図書館', x + EDGE13, y + 28, HOSHI, 16); let bx = fixed13 ? 780 : W - EDGE13 - 100; noStroke(); fill(...BRASS); rect(x + bx, y + 9, 100, 26, 13); say('予約する', x + bx + 50, y + 27, INK, 13, CENTER);
    let top = y + 44 + 18, tall = H - 80, below = [0, 2].filter((p) => !pos[p]), hB = below.length ? 118 : 0, mainH = tall - (hB ? hB + GAP13 : 0);
    let pane = (p, X, Y, w2, h2) => { if (w2 < 3) { stroke(...ENJI); strokeWeight(3); line(X, Y, X, Y + h2); return; } noStroke(); fill(...[[226, 232, 214], [252, 248, 236], [238, 224, 206]][p]); rect(X, Y, w2, h2, 8); clipBox(X, Y, w2, h2, 8, () => { if (p === 1) books13(X + 12, Y + 12, w2 - 24, h2 - 24); else { say(['分野', 'この本の話'][p ? 1 : 0], X + 12, Y + 24, INK, 14); if (p === 0) ['物語', '自然', '歴史', 'くらし', '芸術', '地図'].forEach((s, i) => { let YY = Y + 50 + i * 26, XX = X + 12; if (h2 < 140) { let m = Math.max(1, Math.floor((w2 - 16) / 62)); YY = Y + 48 + Math.floor(i / m) * 21; XX = X + 12 + (i % m) * 62; } noStroke(); fill(...[ENJI, LEAF, AIZOME, BRASS, FUJI, DIMC][i]); rect(XX, YY - 11, 6, 14, 2); say(s, XX + 12, YY, INK, 13); }); else sayBox(h2 < 140 && w2 < 260 ? '星をめぐる夜の話。貸出中は 3 冊。' : '星の地図をめぐる、静かな夜の話。貸出中の本は 3 冊、待っている人は 2 人。', X + 12, Y + 38, Math.max(30, w2 - 24), DIMC, 13); } }); };
    for (let p of [0, 1, 2]) if (pos[p]) pane(p, x + pos[p][0], top, pos[p][1], mainH); let m = pos[1]; if (hB) { let bw = (W - 2 * EDGE13 - (below.length - 1) * GAP13) / below.length; below.forEach((p, i) => pane(p, x + EDGE13 + i * (bw + GAP13), top + mainH + GAP13, bw, hB)); }
    if (fixed13 && m && m[0] + m[1] > W) { noStroke(); fill(...ENJI); rect(x + W - 152, top + 10, 146, 28, 14); say('はみ出している →', x + W - 20, top + 29, HOSHI, 14, RIGHT); }; });
  noFill(); stroke(...HOSHI); strokeWeight(2); rect(x, y, W, H, 10);
}
function books13(x, y, w, h) { let c = cards13(w), ch = Math.min(168, c.w * 1.45), rows = Math.max(1, Math.floor((h + 10) / (ch + 10))); for (let j = 0; j < rows; j++) for (let i = 0; i < c.n; i++) { let X = x + i * (c.w + GAP13), Y = y + j * (ch + 10), t = [ENJI, LEAF, AIZOME, BRASS, FUJI][(i + j * 3) % 5]; noStroke(); fill(0, 0, 0, 30); rect(X + 2, Y + 3, c.w, ch, 5); fill(...t); rect(X, Y, c.w, ch, 5); fill(255, 240, 210, 190); rect(X + c.w * 0.16, Y + ch * 0.16, c.w * 0.68, ch * 0.2, 2); fill(0, 0, 0, 36); rect(X, Y, c.w * 0.07, ch, 5, 0, 0, 5); } }
function side13(x, y, w, h) {
  sheet(x, y, w, h, '決まりのリスト'); RULE13.forEach((s, i) => { let Y = y + 40 + i * 30; noStroke(); fill(...(on13[i] ? BRASS : LINEC)); rect(x + 14, Y, w - 28, 25, 12); say((i + 1) + ' ' + s + (on13[i] ? '' : '（切）'), x + 26, Y + 17, on13[i] ? INK : DIMC, 13); });
  let yy = y + 186; say((fixed13 ? '決まりなら：' : '答え：') + ['3 列', '右の柱を下へ', '1 列'][3 - lay13.idx.length], x + 16, yy, INK, 15); lay13.rules.forEach((r, i) => { let v = val13(r, lay13.v), d = r.k === '=' ? Math.abs(v - r.b) < 0.01 : v >= r.b - 0.01, Y = yy + 26 + i * 23; if (r.k === '~') { let u = clampv((v - r.b) / r.b, -1, 1); say('〜 ' + r.s.replace(' 〜 ', ' を '), x + 16, Y, DIMC, 13); say('いま ' + fmtN(v, 0), x + w - 14, Y, Math.abs(u) < 0.05 ? LEAF : BRASS, 13, RIGHT); } else { say((d ? '✓ ' : '✗ ') + r.s, x + 16, Y, d ? INK : ENJI, 13); let tight = r.k === '>' && Math.abs(v - r.b) < 0.5; say(tight ? 'ぎりぎり' : r.k === '>' ? fmtN(v, 0) : '', x + w - 14, Y, tight ? ENJI : DIMC, 13, RIGHT); } });
  let Y = y + h - 78; stroke(...LINEC); strokeWeight(1); line(x + 16, Y - 20, x + w - 16, Y - 20); say('願いからのずれ　' + fmtN(Math.sqrt(lay13.cost), 0), x + 16, Y, INK, 14); sayBox(fixed13 && wide13 < 880 ? '数字で決めた並べ方では、「予約する」が' + (wide13 < 780 ? '画面の外に消えた。' : '切れている。') : lay13.broke ? '決まりを全部は守れない幅。守れない「最小の幅」をあきらめた。' : on13.every((v) => v) ? '決まりは全部守り、願いはできるだけ近く。' : '切った決まりの分だけ、自由に動いてしまう。', x + 16, Y + 12, w - 32, lay13.broke || fixed13 ? ENJI : DIMC, 13);
}
function mousePressed() { let ex = room13[0] + 20 + wide13; if (Math.abs(mouseX - ex - 6) < 18 && inBox(mouseX, mouseY, room13)) { drag13 = true; autoOn = false; fixed13 = false; } else { let i = Math.floor((mouseY - room13[1] - 40) / 30); if (mouseX > room13[0] + room13[2] + 30 && i >= 0 && i < 4) { on13[i] = !on13[i]; fixed13 = false; autoOn = false; } } return false; }
function mouseDragged() { if (drag13) wide13 = mouseX - room13[0] - 26; return false; }
function mouseReleased() { drag13 = false; }
function keyPressed() {
  if (commonKey('layout-solver', restart13)) return false;
  if (key >= '1' && key <= '4') { on13[+key - 1] = !on13[+key - 1]; fixed13 = false; } else if (key === RIGHT_ARROW) wide13 += 20; else if (key === LEFT_ARROW) wide13 -= 20; else if (key === 'f' || key === 'F') fixed13 = !fixed13; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 幅を少しずつせまくしよう。「ぎりぎり」になるのは、どの決まりから？
// 2. 4 を切って、いちばんせまくすると？ 3 も切ると？
// 3. F で、数字で決めた並べ方とくらべよう。幅がいくつから困る？
// 4. ★ WISH13 と LOW13 を、スマートフォンでも読みやすい数に変えよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = [true, true, true, true], hard = true, best = true, inn = true, one = true; seedRng(31);
  for (let W = 290; W <= 1000; W += 10) { let L = layout13(W, all); if (!L.ok || !L.rules.every((r) => (r.k === '=' ? Math.abs(val13(r, L.v) - r.b) < 1e-3 : r.k === '>' ? val13(r, L.v) >= r.b - 1e-3 : true))) hard = false; L.idx.forEach((_, i) => { if (L.v[2 * i] < EDGE13 - 1e-3 || L.v[2 * i] + L.v[2 * i + 1] > W - EDGE13 + 1e-3 || (i && L.v[2 * i] < L.v[2 * i - 2] + L.v[2 * i - 1] + GAP13 - 1e-3)) inn = false; });
    let so = L.rules.filter((r) => r.k === '~'), k = L.idx.length; if (k === 3) for (let q = 0; q < 20; q++) { let a = LOW13[0] + rnd() * 200, m = W - 2 * EDGE13 - 2 * GAP13 - 2 * a; if (m < LOW13[1]) continue; if (cost13(so, [0, a, 0, m, 0, a]) < L.cost - 1e-3) best = false; } if (k === 1 && !near(L.v[1], W - 2 * EDGE13, 1e-3)) one = false; }
  check('幅 290〜1000 のどれでも、かならず守る決まりを全部守る', hard); check('部品は画面の中にあり、重ならず、すき間は 16', inn); check('決まりを守るほかの並べ方で、願いにもっと近いものはない', best); check('1 列のとき、本文は「幅 − 40」', one);
  let n = (W) => layout13(W, all).idx.length, ed = 2 * EDGE13 + 2 * GAP13 + sumOf(LOW13); check('たたむ境目は、最小の幅の合計（' + ed + '）でぴったり', n(ed) === 3 && n(ed - 1) === 2 && n(2 * EDGE13 + GAP13 + 370 - 1) === 1); let z = layout13(ed - 60, [true, true, true, false]); check('たたまない設定でせますぎると、「守れない」と正直に答える', !z.ok && z.broke && z.v.every((v) => isFinite(v)));
  let w = 2 * EDGE13 + 2 * GAP13 + 2 * 210 + 560, s = layout13(w, all); check('ちょうどよい幅のとき、本文は願いどおり、柱は 2 つの願いのまん中', near(s.v[3], 560, 0.01) && near(s.v[1], 210, 0.01) && near(s.v[5], 210, 0.01)); let t = layout13(700, all), u = layout13(720, all); check('広くすると、どの部品もせまくはならない', [1, 3, 5].every((i) => u.v[i] >= t.v[i] - 1e-6)); reportSelfTest();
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
function yoruBg() {                      // 夜の図書館：うすい本棚の影と、右上のランプの明かり
  background(...YORU); let c = drawingContext; c.save();
  for (let i = 0, x = 0; x < width; i++) { let w = 10 + ((i * 37) % 11), h = 46 + ((i * 53) % 34); c.fillStyle = 'rgba(255,240,210,' + (0.012 + ((i * 29) % 5) * 0.005) + ')'; for (let y = 100; y < height + 90; y += 100) c.fillRect(x, y - h, w - 2, h); x += w; }
  let g = c.createRadialGradient(width * 0.86, -40, 0, width * 0.86, -40, width * 0.6); g.addColorStop(0, 'rgba(250,206,120,0.20)'); g.addColorStop(1, 'rgba(250,206,120,0)'); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...BRASS); rect(0, 18, 12, 28); textWrap(CHAR); fill(...HOSHI); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMY); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(0, 0, 0, 60); rect(x + 4, y + 5, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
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
// ---- 連立方程式
function solveLin(m0, b0) {              // 連立 1 次方程式（ガウスの消去法、行の入れかえつき）
  let n = b0.length, m = m0.map((r, i) => r.concat(b0[i]));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; } }
  return m.map((r, i) => r[n] / r[i]);
}
// ---- 絵の道具：本・ランプ・しおり
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function gradBox(x, y, w, h, a, b) { let c = drawingContext, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); c.save(); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore(); }   // 上から下へ色の変わる四角
function bookSpine(x, y, w, h, col) {    // 本の背。(x, y) = 左下
  noStroke(); fill(...col); rect(x, y - h, w, h, 2); fill(255, 240, 200, 120); rect(x, y - h * 0.86, w, Math.max(1.5, h * 0.03)); rect(x, y - h * 0.2, w, Math.max(1.5, h * 0.03)); fill(0, 0, 0, 40); rect(x + w * 0.82, y - h, w * 0.18, h);
}
function lampShape(x, y, s, lit, col) {  // 机のランプ。(x, y) = 台の下、s = 高さ、lit = 明るさ 0〜1
  col = col || [255, 206, 120]; if (lit > 0) softDot(x, y - s * 0.66, s * 1.5, col, 0.55 * lit); stroke(...BRASS); strokeWeight(s * 0.05); line(x, y, x, y - s * 0.7); noStroke(); fill(...BRASS); ellipse(x, y, s * 0.5, s * 0.1);
  fill(...mixCol([40, 70, 58], col, 0.25 + 0.6 * lit)); beginShape(); vertex(x - s * 0.2, y - s); vertex(x + s * 0.2, y - s); vertex(x + s * 0.36, y - s * 0.62); vertex(x - s * 0.36, y - s * 0.62); endShape(CLOSE); fill(...col, 60 + 195 * lit); ellipse(x, y - s * 0.62, s * 0.7, s * 0.07);
}
function handMark(x, y, s, col) {        // 矢印のしるし（合成の利用者の手もと）
  push(); translate(x, y); fill(...col); stroke(...INK); strokeWeight(1); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? [236, 196, 110] : DIMY, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
