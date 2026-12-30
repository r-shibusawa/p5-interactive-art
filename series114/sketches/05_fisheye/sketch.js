// ============================================
// 05 魚の目 ─ 見ている所だけを大きくして、まわりも残す。図書館の見取り図を、注目点のまわりだけふくらませる。
// ゆがみの式：g(x) = (d + 1)·x ÷ (d·x + 1)。x は注目点からはしまでの割合（0〜1）、d は強さ。まん中は d + 1 倍、はしは 1 ÷ (d + 1) 倍。
// 逆の式 x = g ÷ (d + 1 − d·g) があるので、画面の点から、もとの場所にもどれる。3 は、重要さで残す目次（ファーナスの魚の目の考え方）。
// 1〜3 見せ方　← → 強さ（3 では残す量）　マウス 注目する所　↑↓ 目次を動く　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const WAY05 = ['たて・よこ別々に', 'まるいレンズ', '重要さで残す目次'];
const NX05 = 16, NY05 = 10, LENS05 = 0.3;   // 棚の列と段、レンズの半径（横幅を 1 として）
const FIELD05 = ['物語', '自然', '歴史', 'くらし', '芸術'], SHELF05 = ['入門', '図録', '名作', '小さな本'], BOOK05 = ['一の巻', '二の巻', '三の巻', '四の巻', '五の巻'];
let way05 = 0, dist05 = 3, foc05 = [0.5, 0.5], aim05 = [0.5, 0.5], clock05 = 0, tree05 = [], at05 = 40, thr05 = 5, area05 = [0, 0, 1, 1], rows05 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart05(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart05() { way05 = 0; dist05 = 3; foc05 = [0.5, 0.5]; aim05 = [0.5, 0.5]; clock05 = 0; at05 = 40; thr05 = 5; tree05 = makeTree05(); }

// ---- ゆがみ
function bend05(x, d) { return ((d + 1) * x) / (d * x + 1); }
function unbend05(y, d) { return y / (d + 1 - d * y); }
function gain05(x, d) { return (d + 1) / ((d * x + 1) * (d * x + 1)); }              // 傾き = その場所の拡大率
function axis05(x, f, d, g) { return x >= f ? f + (1 - f) * (f < 1 ? g((x - f) / (1 - f), d) : 0) : f - f * g((f - x) / f, d); }   // 注目点 f の右と左を、別々に
function lens05(p, f, d, asp, g) { let dx = p[0] - f[0], dy = (p[1] - f[1]) * asp, r = Math.hypot(dx, dy); if (r < 1e-9 || r >= LENS05) return p.slice(); let k = (g(r / LENS05, d) * LENS05) / r; return [f[0] + dx * k, f[1] + (dy * k) / asp]; }
function warp05(p, f, d, way, asp, back) { let g = back ? unbend05 : bend05; return way === 1 ? lens05(p, f, d, asp, g) : [axis05(p[0], f[0], d, g), axis05(p[1], f[1], d, g)]; }

// ---- 目次の木と、残す重要さ = −（根からの深さ）−（注目する項目からの距離）
function makeTree05() { let t = [{ s: '夜の図書館', up: -1, h: 0 }]; FIELD05.forEach((a) => { let i = t.push({ s: a, up: 0, h: 1 }) - 1; SHELF05.forEach((b) => { let j = t.push({ s: a + 'の' + b, up: i, h: 2 }) - 1; BOOK05.forEach((c) => t.push({ s: b + ' ' + c, up: j, h: 3 })); }); }); return t; }
function hops05(t, a, b) { let n = 0; while (a !== b) { if (t[a].h >= t[b].h) a = t[a].up; else b = t[b].up; n++; } return n; }   // 木の上の距離
function worth05(t, i, f) { return -t[i].h - hops05(t, i, f); }
function kept05(t, f, thr) { return rangeN(t.length).filter((i) => worth05(t, i, f) >= -thr); }

function draw() {
  let dt = frameSec(); if (autoOn) { clock05 += dt; way05 = Math.floor(clock05 / 8) % 3; aim05 = [0.5 + 0.36 * Math.sin(clock05 * 0.5), 0.5 + 0.34 * Math.sin(clock05 * 0.77 + 1)]; at05 = 6 + (Math.floor(clock05 / 1.1) * 13) % 120; } let e = 1 - Math.exp(-dt / 0.09); foc05 = foc05.map((v, i) => clampv(v + (aim05[i] - v) * e, 0.01, 0.99));
  yoruBg(); hudTitle('魚の目', '1〜3 見せ方　← → 強さ（3 では残す量）　マウス 注目する所　↑↓ 目次を動く　A 自動　R はじめから　S 画像を保存'); drawChips(WAY05, way05, 30, 84);
  let x = 30, y = 124, w = width * 0.68, h = height - 170; area05 = [x, y, w, h]; sheet(x, y, w, h); if (way05 < 2) clipBox(x, y, w, h, 8, () => drawMap05(x + 10, y + 10, w - 20, h - 20)); else drawToc05(x, y, w, h); drawSide05(x + w + 22, y, width - x - w - 52, h);
  say(way05 === 0 ? 'どの棚も、画面から消えない。その代わり、注目点から遠い所は小さくなる' : way05 === 1 ? '円の外は、そのまま。円がはしに近いと、窓の外へ押し出される棚もある' : '根から注目する項目までの道は、いつも残る。金の行 = 注目', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function drawMap05(x, y, w, h) {
  let asp = h / w, P = (u, v) => { let q = warp05([u, v], foc05, dist05, way05, asp); return [x + q[0] * w, y + q[1] * h]; }, cut = way05 === 1 ? 6 : 1;
  stroke(...mixCol(KAMI, BRASS, 0.35)); strokeWeight(1.5); for (let i = 0; i <= NX05; i++) polyline(rangeN(NY05 * cut + 1).map((j) => P(i / NX05, j / (NY05 * cut)))); for (let j = 0; j <= NY05; j++) polyline(rangeN(NX05 * cut + 1).map((i) => P(i / (NX05 * cut), j / NY05)));   // 通路
  let TINT = [ENJI, LEAF, AIZOME, BRASS, FUJI];
  for (let j = 0; j < NY05; j++) for (let i = 0; i < NX05; i++) {   // 棚：大きく見える所ほど、くわしくかく
    let a = P((i + 0.14) / NX05, (j + 0.2) / NY05), b = P((i + 0.86) / NX05, (j + 0.86) / NY05); if (way05 === 1) [a, b] = fit05(P, i, j, w, h); let bw = b[0] - a[0], bh = b[1] - a[1], f = Math.floor((i * 5) / NX05), col = TINT[f]; if (bw < 1 || bh < 1) continue; noStroke();
    if (bw < 34) { fill(...mixCol(col, KAMI, 0.25)); rect(a[0], a[1], bw, bh, 2); continue; }
    fill(120, 88, 54); rect(a[0], a[1], bw, bh, 3); fill(60, 42, 30); rect(a[0] + bw * 0.05, a[1] + bh * 0.08, bw * 0.9, bh * 0.84); let n = Math.min(9, Math.floor(bw / 9)); for (let q = 0; q < n; q++) { let hh = bh * (0.5 + 0.09 * ((q * 7 + i * 3 + j) % 4)); fill(...mixCol(col, q % 2 ? KAMI : INK, 0.12 + 0.08 * (q % 3))); rect(a[0] + bw * (0.07 + (0.86 * q) / n), a[1] + bh * 0.9 - hh, (bw * 0.86) / n - 1, hh, 1); }
    if (bw > 74 && bh > 40) { fill(...KAMI); rect(a[0] + bw / 2 - 34, a[1] + bh * 0.9 - 17, 68, 18, 3); say(FIELD05[f] + ' ' + (j + 1) + '-' + (i + 1), a[0] + bw / 2, a[1] + bh * 0.9 - 4, INK, 12, CENTER); }
  }
  let c = [x + foc05[0] * w, y + foc05[1] * h]; noFill(); stroke(...ENJI); strokeWeight(3); ellipse(c[0], c[1], 16, 16); if (way05 === 1) { strokeWeight(1.5); clipBox(x, y, w, h, 4, () => ellipse(c[0], c[1], 2 * LENS05 * w, 2 * LENS05 * w)); }
}
function fit05(P, i, j, w, h) {          // まるいレンズの中：ゆがんだますに入る、いちばん大きな棚
  let q = [[0, 0], [1, 0], [1, 1], [0, 1]].map((d) => P((i + d[0]) / NX05, (j + d[1]) / NY05)), D = (m, n) => Math.hypot(q[m][0] - q[n][0], q[m][1] - q[n][1]), W = w / NX05, H = h / NY05, s = Math.min(D(0, 1) / W, D(2, 3) / W, D(1, 2) / H, D(0, 3) / H, D(0, 2) / Math.hypot(W, H), D(1, 3) / Math.hypot(W, H)), c = P((i + 0.5) / NX05, (j + 0.53) / NY05); return [[c[0] - 0.36 * W * s, c[1] - 0.33 * H * s], [c[0] + 0.36 * W * s, c[1] + 0.33 * H * s]];
}
function drawToc05(x, y, w, h) {         // 目次：残った項目だけを大きく、はぶいた所は数だけ
  let keep = kept05(tree05, at05, thr05), on = new Set(keep), n = 0, out = []; rows05 = []; tree05.forEach((q, i) => { if (on.has(i)) { if (n) out.push([-1, n]); n = 0; out.push([i, 0]); } else n++; }); if (n) out.push([-1, n]);
  let cols = thr05 >= 9 ? 4 : thr05 >= 7 ? 2 : 1, slim = cols > 1 ? 0.75 : 0.6, cost = sumOf(out.map((o) => (o[0] < 0 ? slim : 1))), rh = Math.min(30, (h - 44) / (Math.ceil(cost / cols) + 1)), yy = y + 22, X = x + 20, cw = (w - 30) / cols;
  for (let [i, m] of out) {
    let hh = m ? rh * slim : rh; if (yy + hh > y + h - 12) { yy = y + 22; X += cw; }
    if (m) { let k = Math.min(m, cols > 1 ? 5 : 40); for (let q = 0; q < k; q++) { noStroke(); fill(...LINEC); rect(X + 40 + q * 7, yy + hh * 0.3, 4, Math.max(3, hh * 0.4)); } say(m + ' 項目', X + 48 + k * 7, yy + hh * 0.5 + 5, DIMC, 12); }
    else { let q = tree05[i], ind = q.h * (cols > 2 ? 12 : cols > 1 ? 22 : 34); if (i === at05) { noStroke(); fill(...BRASS, 120); rect(X - 6, yy, cw - 6, hh, 5); } say((q.h ? '└ ' : '') + q.s, X + ind, yy + hh * 0.5 + 5, i === at05 ? ENJI : INK, cols > 1 ? 13 : 17); if (cols === 1) say('重要さ ' + fmtN(worth05(tree05, i, at05), 0), x + w - 30, yy + hh * 0.5 + 5, DIMC, 13, RIGHT); rows05.push([i, X, yy, cw - 10, hh]); } yy += hh;
  }
}
function drawSide05(x, y, w, h) {
  if (way05 === 2) { sheet(x, y, w, h, '何を残す？'); let n = kept05(tree05, at05, thr05).length; say(n + ' / ' + tree05.length + ' 項目', x + 16, y + 66, ENJI, 28); sayBox('重要さ = −（根からの深さ）−（注目からの距離）', x + 16, y + 106, w - 32, INK, 15); say('残す線：' + fmtN(-thr05, 0) + ' 以上', x + 16, y + 176, INK, 15); [3, 5, 7, 9].forEach((t, k) => { let m = kept05(tree05, at05, t).length; say('−' + t, x + 40, y + 216 + k * 30, t === thr05 ? ENJI : INK, 14, RIGHT); hbar(x + 52, y + 205 + k * 30, w - 120, 13, m / tree05.length, t === thr05 ? BRASS : AIZOME); say(m, x + w - 20, y + 216 + k * 30, INK, 14, RIGHT); }); sayBox('遠い分野は名前だけが残り、近くは本まで見える。全体の中の、いまの場所がわかる。', x + 16, y + 350, w - 32, DIMC, 14); return; }
  sheet(x, y, w, h, 'ゆがみの式 g(x)'); let gs = Math.min(w - 76, h * 0.42), g = { x: x + 46, y: y + 56, w: gs, h: gs, x0: 0, x1: 1, y0: 0, y1: 1 }; plotAxes(g, '注目点からの割合 x', '画面での割合', [0, 0.5, 1], [0, 0.5, 1]); let xs = rangeN(61).map((i) => i / 60); drawCurve(g, xs, LINEC, 2, xs); drawCurve(g, xs.map((u) => bend05(u, dist05)), ENJI, 4, xs);
  let yy = g.y + gs + 62; say('強さ d = ' + fmtN(dist05, 1), x + 16, yy, INK, 17); say('まん中の拡大　' + fmtN(gain05(0, dist05), 1) + ' 倍', x + 16, yy + 30, ENJI, 15); say('はしの縮小　' + fmtN(gain05(1, dist05), 2) + ' 倍', x + 16, yy + 54, AIZOME, 15); say('はしからはしまでの合計は、いつも 1', x + 16, yy + 78, DIMC, 13);
  if (inBox(mouseX, mouseY, area05) && !autoOn) say('注目点 = 横 ' + fmtN(foc05[0]) + '・縦 ' + fmtN(foc05[1]), x + 16, yy + 108, INK, 13); sayBox(way05 ? 'レンズの外は、そのまま。円の中では、まん中を広げた分、ふちの近くがつまる。' : 'たて・よこを別々に曲げるので、通路はまっすぐのまま。', x + 16, y + h - 64, w - 32, DIMC, 13);
}
function mouseMoved() { if (inBox(mouseX, mouseY, area05) && way05 < 2 && (Math.abs(movedX) + Math.abs(movedY) > 0)) { autoOn = false; aim05 = [(mouseX - area05[0] - 10) / (area05[2] - 20), (mouseY - area05[1] - 10) / (area05[3] - 20)].map((v) => clampv(v, 0.01, 0.99)); } return false; }
function mousePressed() { let c = chipHit(); if (c >= 0) { way05 = c; autoOn = false; } else if (way05 === 2) { let r = rows05.find((q) => inBox(mouseX, mouseY, q.slice(1))); if (r) { at05 = r[0]; autoOn = false; } } return false; }
function keyPressed() {
  if (commonKey('fisheye', restart05)) return false; let d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? -1 : 0;
  if (key >= '1' && key <= '3') way05 = +key - 1; else if (d && way05 === 2) thr05 = clampv(thr05 + 2 * d, 3, 9); else if (d) dist05 = clampv(dist05 + 0.5 * d, 0, 8); else if (key === UP_ARROW) at05 = Math.max(0, at05 - 1); else if (key === DOWN_ARROW) at05 = Math.min(tree05.length - 1, at05 + 1); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. d = 0 と d = 8 をくらべよう。はしの棚は何倍に縮む？
// 2. 小さく見える棚をクリックしようとすると、注目点が動いて、棚も動く。困る場面は？
// 3. 3 で、残す線を −3 から −9 まで。いちばん使いやすい量は？
// 4. ★ worth05 の深さに 2 をかけると、残る項目はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ds = [0, 0.5, 3, 8], us = rangeN(41).map((i) => i / 40); tree05 = makeTree05();
  check('g(0) = 0、g(1) = 1（注目点とはしは動かない）', ds.every((d) => near(bend05(0, d), 0) && near(bend05(1, d), 1, 1e-12))); check('g はいつも増える（順番が入れかわらない）', ds.every((d) => us.every((u, i) => !i || bend05(u, d) > bend05(us[i - 1], d))));
  check('逆の式で、もとの場所にもどる', ds.every((d) => us.every((u) => near(unbend05(bend05(u, d), d), u, 1e-12)))); check('傾きの式は数値の微分と合う。まん中 d + 1、はし 1 ÷ (d + 1)', ds.every((d) => near(gain05(0, d), d + 1) && near(gain05(1, d), 1 / (d + 1)) && near((bend05(0.4 + 1e-5, d) - bend05(0.4 - 1e-5, d)) / 2e-5, gain05(0.4, d), 1e-5)));
  seedRng(8); let ok = true, out = true; for (let i = 0; i < 200; i++) { let p = [rnd(), rnd()], f = [rndRange(0.05, 0.95), rndRange(0.05, 0.95)], way = i % 2, q = warp05(p, f, 3, way, 0.7), b = warp05(q, f, 3, way, 0.7, true); if (!near(b[0], p[0], 1e-9) || !near(b[1], p[1], 1e-9)) ok = false; if (way && Math.hypot(p[0] - f[0], (p[1] - f[1]) * 0.7) >= LENS05 && (q[0] !== p[0] || q[1] !== p[1])) out = false; } check('地図全体でも、行って帰って同じ所', ok); check('まるいレンズの外は、動かない', out);
  let path = true, more = true; for (let f = 0; f < tree05.length; f += 7) { let on = new Set(kept05(tree05, f, tree05[f].h)); for (let a = f; a >= 0; a = tree05[a].up) if (!on.has(a)) path = false; if (on.size !== tree05[f].h + 1) path = false; for (let t = 3; t < 9; t += 2) { let b = new Set(kept05(tree05, f, t + 2)); if (kept05(tree05, f, t).some((i) => !b.has(i))) more = false; } } check('目次：いちばんきびしい線でも、根から注目までの道がちょうど残る', path); check('目次：線をゆるめると、項目は増えるだけ', more); reportSelfTest();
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
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...BRASS); else fill(44, 56, 86); rect(x, y, w, 28, 14); fill(...(i === sel ? INK : HOSHI)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown, dark) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, dark ? DIMY : DIMC, 13); say(shown, x + w, y - 13, dark ? HOSHI : INK, 14, RIGHT);
  stroke(...(dark ? [80, 92, 122] : LINEC)); strokeWeight(5); line(x, y, x + w, y); stroke(...BRASS); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? ENJI : BRASS)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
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
  stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(g.x, g.y, g.w, g.h, 6);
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
