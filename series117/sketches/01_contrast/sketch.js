// ============================================
// 01 読めるコントラスト ─ 張り紙の字と地の色の比を計算する。比 =（明るいほうの輝度 + 0.05）÷（暗いほうの輝度 + 0.05）。白と黒で 21。
// ふつうの字は 4.5 以上、大きな字は 3 以上、きびしい目安は 7 以上。足りないときは、字の色を黒か白へ少しずつ動かして、
// 満たすいちばん近い色をさがす。地が 1 色なら 4.5 はいつもとどく（黒か白のどちらかは、かならず 4.58 以上）。7 はとどかないこともある。
// 1〜5 張り紙　← → 字の色を黒へ・白へ　↑↓ 目安　F 直した色にする　P 字の下に板をしく　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const POSTER01 = [                       // ★ 張り紙 [名前, 字の色, 地の色, 地のはしの色（だんだん変わる地）]
  ['うすい灰色の字', [158, 156, 152], [255, 255, 255]], ['ひまわり色に白', [255, 255, 255], [244, 186, 44]], ['深緑にさんご色', [224, 98, 76], [28, 98, 76]], ['空の上の白い字', [255, 255, 255], [58, 108, 160], [222, 234, 240]], ['境目の灰色 #777777', [119, 119, 119], [255, 255, 255]]];
const GOAL01 = [3, 4.5, 7], GNAME01 = ['大きな字 3', 'ふつうの字 4.5', 'きびしい目安 7'];
let post01 = 0, ink01 = [0, 0, 0], goal01 = 1, plate01 = false, clock01 = 0, fix01 = null, fixKey01 = '', strip01 = [0, 0, 1, 1];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart01(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function pick01(i) { post01 = i; ink01 = POSTER01[i][1].slice(); plate01 = false; }
function restart01() { goal01 = 1; clock01 = 0; pick01(0); }

// ---- 計算：地の色の並び（1 色なら 1 つ）と、いちばん悪い所の比
function grounds01(p, plate) { let a = p[2], b = p[3]; if (plate) return [mixCol(b ? mixCol(a, b, 0.3) : a, INK, 0.82)]; return b ? rangeN(33).map((i) => mixCol(a, b, i / 32)) : [a]; }
function worst01(c, gs) { let m = Infinity; for (let g of gs) m = Math.min(m, ratioOf(c, g)); if (gs.length > 1) { let L = gs.map(lumOf), l = lumOf(c); if (l > Math.min(...L) && l < Math.max(...L)) m = 1; } return m; }   // 地の明るさの途中にある字は、どこかで見えなくなる
function walk01(c, end, gs, goal) { for (let k = 0; k <= 255; k++) { let q = mixCol(c, end, k / 255).map(Math.round); if (worst01(q, gs) >= goal) return { k, col: q, move: dE(c, q) }; } return null; }   // 黒か白へ 1/255 ずつ。はじめて満たした所
function repair01(c, gs, goal) { let a = walk01(c, [0, 0, 0], gs, goal), b = walk01(c, [255, 255, 255], gs, goal); return !a ? b : !b ? a : a.move <= b.move ? a : b; }   // 2 つの道の、色の差が小さいほう

function draw() {
  if (autoOn) { clock01 += frameSec(); let i = Math.floor(clock01 / 6) % POSTER01.length; if (i !== post01 || frameCount < 3) pick01(i); goal01 = 1; plate01 = i === 3 && clock01 % 6 > 3.4; }
  boardBg(); hudTitle('読めるコントラスト', '1〜5 張り紙　← → 字の色を黒へ・白へ（下の帯をクリックでも）　↑↓ 目安　F 直した色にする　P 字の下に板をしく　A 自動　R はじめから　S 画像を保存'); drawChips(POSTER01.map((p) => p[0]), post01, 30, 84);
  let gs = grounds01(POSTER01[post01], plate01), kk = JSON.stringify([ink01, post01, goal01, plate01]); if (kk !== fixKey01) { fix01 = repair01(ink01, gs, GOAL01[goal01]); fixKey01 = kk; }
  let y = 126, w = width * 0.6, h = height - 172, pw = (w - 20) / 2, ph = h * 0.66; drawPoster01(30, y, pw, ph, ink01, gs, 'いまの色'); drawPoster01(50 + pw, y, pw, ph, fix01 ? fix01.col : null, gs, '直した色'); drawStrip01(30, y + ph + 16, w, h - ph - 16, gs); drawLadder01(w + 50, y, width - w - 80, h, gs);
  say('比は「明るさの差」だけを見ている。字の細さ・大きさ・まわりの光・人によるちがいは入っていない', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawPoster01(x, y, w, h, col, gs, name) {   // 1 枚の張り紙
  sheet(x, y, w, h, name, col ? MORI : AKA); let p = POSTER01[post01], gx = x + 12, gy = y + 38, gw = w - 24, gh = h - 96, c = drawingContext; if (!col) { say('字の色だけでは直せない', x + w / 2, y + h * 0.46, BADC, 18, CENTER, true); say('地のほうを変えるか、板をしく（P）', x + w / 2, y + h * 0.46 + 28, INK, 14, CENTER); return; }
  clipBox(gx, gy, gw, gh, 5, () => {
    let g = c.createLinearGradient(gx, 0, gx + gw, 0); g.addColorStop(0, css(p[2])); g.addColorStop(1, css(p[3] || p[2])); c.fillStyle = g; c.fillRect(gx, gy, gw, gh); if (p[3]) { noStroke(); fill(...p[3], 90); for (let i = 0; i < 6; i++) ellipse(gx + gw * (0.5 + i * 0.1), gy + gh * (0.2 + 0.12 * (i % 3)), 90, 36); }
    if (plate01) { noStroke(); fill(...gs[0]); rect(gx + 12, gy + 14, gw - 24, gh - 28, 10); }
    say('春の朝市', gx + 26, gy + gh * 0.24, col, Math.min(44, gw * 0.13), LEFT, true); say('日曜の朝 9 時から　広場にて', gx + 26, gy + gh * 0.41, col, 17); ['野菜と花、焼きたてのパン。', '雨の日は、屋根のある通りで開きます。'].forEach((s, i) => say(s, gx + 26, gy + gh * 0.56 + i * 24, col, 14)); say('小さな字：駐車場はありません。', gx + 26, gy + gh * 0.56 + 58, col, 12); for (let i = 0; i < 5; i++) markShape(i, gx + 38 + i * 30, gy + gh * 0.9, 9, col);
  });
  let r = worst01(col, gs); GOAL01.forEach((g, i) => { let ok = r >= g, bx = x + 100 + i * ((w - 112) / 3); markShape(ok ? 0 : 5, bx + 8, y + h - 30, 7, ok ? OKC : BADC); say(g + ' 以上', bx + 20, y + h - 25, ok ? OKC : BADC, 13); }); let rd = Math.round(r * 100) / 100; say(fmtN(GOAL01.some((g) => rd >= g && r < g) ? Math.floor(r * 100) / 100 : rd), x + 14, y + h - 23, INK, 26, LEFT, true);
}
function drawStrip01(x, y, w, h, gs) {   // 字の色を 黒 ← いま → 白 と動かした帯。満たさない所はななめ線
  sheet(x, y, w, h, '字の色を、黒へ・白へ動かした帯（ななめ線 = 目安にとどかない）', HIMA); let bx = x + 18, bw = w - 36, by = y + 42, bh = Math.min(50, h - 94), n = 120, c = drawingContext; strip01 = [bx, by, bw, bh];
  let base = POSTER01[post01][1], at = (u) => (u < 0 ? mixCol(base, [0, 0, 0], -u) : mixCol(base, [255, 255, 255], u)).map(Math.round); for (let i = 0; i < n; i++) { let q = at((i + 0.5) / n * 2 - 1); noStroke(); fill(...q); rect(bx + (bw * i) / n, by, bw / n + 1, bh); if (worst01(q, gs) < GOAL01[goal01]) { stroke(...(lumOf(q) > 0.2 ? INK : KAMI)); strokeWeight(1.2); if (i % 2) line(bx + (bw * i) / n - 6, by + bh, bx + (bw * i) / n + 6, by); } } noStroke();
  let pos = (q) => { let b = 0, m = 1e9; for (let i = 0; i <= 200; i++) { let d = dE(at(i / 100 - 1), q); if (d < m) { m = d; b = i; } } return bx + (bw * b) / 200; }, a = pos(ink01); fill(...INK); triangle(a, by - 1, a - 7, by - 12, a + 7, by - 12); say('いま', a, by + bh + 17, INK, 13, CENTER);
  if (fix01 && fix01.k) { let f = pos(fix01.col); fill(...AKA); triangle(f, by - 1, f - 7, by - 12, f + 7, by - 12); if (Math.abs(f - a) > 46) say('直した色', Math.min(f, bx + bw - 28), by + bh + 17, AKA, 13, CENTER, true); } say(fix01 ? (fix01.k ? '動かした量　色の差 ΔE = ' + fmtN(fix01.move, 1) + '　（道の上で、目安「' + GOAL01[goal01] + '」を満たすいちばん近い色）' : 'いまの色のままで、目安「' + GOAL01[goal01] + '」を満たしている') : 'この地では、黒でも白でも目安にとどかない', x + 18, y + h - 14, fix01 ? INK : BADC, 14);
}
function drawLadder01(x, y, w, h, gs) {  // 輝度のはしご：対数の目もりでは、比 = 距離
  sheet(x, y, w, h, '明るさのはしご（比 = 離れた距離）', SORA); let ty = y + 46, th = h - 170, Y = (L) => ty + th * (1 - Math.log((L + 0.05) / 0.05) / Math.log(21)), lx = x + 74, lw = 46, L = gs.map(lumOf), lo = Math.min(...L), hi = Math.max(...L), g = GOAL01[goal01], c = drawingContext;
  for (let i = 0; i < 60; i++) { let t = Math.exp((i / 59) * Math.log(21)) * 0.05 - 0.05, v = unlin(t); noStroke(); fill(v, v, v); rect(lx, ty + th * (1 - (i + 1) / 60), lw, th / 60 + 1); } noFill(); stroke(...INK); strokeWeight(1.5); rect(lx, ty, lw, th);
  let y1 = Math.max(ty, Y(Math.max(0, (hi + 0.05) * g - 0.05))), y0 = Math.min(ty + th, Y(Math.max(0, (lo + 0.05) / g - 0.05))), bx = lx + lw + 14, bw = w - 74 - lw - 32; patBox(1, bx, y1, bw, y0 - y1, [204, 160, 146], [244, 226, 214]);
  noStroke(); if (y1 > ty + 1) { fill(206, 226, 212); rect(bx, ty, bw, y1 - ty); say('ここなら ○', bx + 8, ty + Math.min(18, (y1 - ty) / 2 + 5), OKC, 13); } if (y0 < ty + th - 1) { fill(206, 226, 212); rect(bx, y0, bw, ty + th - y0); say('ここなら ○', bx + 8, ty + th - 8, OKC, 13); }
  fill(...mixCol(INK, KAMI, 0.1)); rect(bx, Y(hi) - 2, bw, Math.max(4, Y(lo) - Y(hi) + 4)); let gy = Y(hi) > ty + 24 ? Y(hi) - 8 : Y(lo) + 19; fill(...KAMI); rect(bx + bw - 62, gy - 15, 58, 20, 4); say('地の色', bx + bw - 10, gy, INK, 13, RIGHT, true);
  [[ink01, 'いま', INK], [fix01 && fix01.col, '直した', AKA]].forEach(([q, s, cc], i) => { if (!q) return; let yy = Y(lumOf(q)), mx = bx + bw * (i ? 0.66 : 0.24); fill(...cc); ellipse(mx, yy, 22, 22); fill(...q); ellipse(mx, yy, 16, 16); let ly = clampv(yy + (yy < ty + 26 ? 28 : -16), ty + 14, ty + th - 6), tw = 48; fill(...KAMI, 230); rect(mx - tw / 2, ly - 14, tw, 19, 4); say(s, mx, ly, cc, 13, CENTER, true); });
  say('白 1.0', lx - 8, ty + 6, DIMC, 12, RIGHT); say('黒 0.0', lx - 8, ty + th + 4, DIMC, 12, RIGHT); say('0.18', lx - 8, Y(0.18) + 4, DIMC, 12, RIGHT); let yy = ty + th + 30; say('目安（↑↓）：' + GNAME01[goal01], x + 16, yy, INK, 15, LEFT, true);
  let bl = Math.max(...[[0, 0, 0], [255, 255, 255]].map((q) => worst01(q, gs))); sayBox('この地でとどく、いちばん大きな比は ' + fmtN(Math.floor(bl * 100) / 100) + '。' + (gs.length > 1 ? '地の明るさが変わる所では、いちばん悪い場所の比で考える。' : '1 色の地なら、4.5 はいつもとどく。'), x + 16, yy + 26, w - 32, DIMC, 13);
}
function shift01(d) { let end = d > 0 ? [255, 255, 255] : [0, 0, 0]; ink01 = ink01.map((v, i) => Math.round(clampv(v + clampv(end[i] - v, -8, 8), 0, 255))); autoOn = false; }
function mousePressed() { let c = chipHit(); if (c >= 0) { pick01(c); autoOn = false; } else if (inBox(mouseX, mouseY, strip01)) { let u = ((mouseX - strip01[0]) / strip01[2]) * 2 - 1, b = POSTER01[post01][1]; ink01 = mixCol(b, u < 0 ? [0, 0, 0] : [255, 255, 255], Math.abs(u)).map(Math.round); autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('contrast', restart01)) return false; if (key >= '1' && key <= '5') pick01(+key - 1); else if (key === RIGHT_ARROW) shift01(1); else if (key === LEFT_ARROW) shift01(-1); else if (key === UP_ARROW) goal01 = Math.min(2, goal01 + 1); else if (key === DOWN_ARROW) goal01 = Math.max(0, goal01 - 1); else if (key === 'f' || key === 'F') { if (fix01) ink01 = fix01.col.slice(); } else if (key === 'p' || key === 'P') plate01 = !plate01; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. #777777 は比 4.48 で、あと少し足りない。F で直すと、どれだけ動く？ 目で見て分かる？
// 2. 目安 7 にすると、「深緑にさんご色」は直せる？
// 3. 「空の上の白い字」は、字の色だけでは直せない。P のほかに、どんな直し方がある？
// 4. ★ POSTER01 に、身のまわりで見つけた読みにくい色の組を入れてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let W = [255, 255, 255], K = [0, 0, 0], g = (v) => [v, v, v];
  check('白と黒の比は 21、同じ色なら 1', near(ratioOf(W, K), 21, 1e-9) && near(ratioOf(CORAL, CORAL), 1, 1e-12)); seedRng(1); let C = rangeN(60).map(() => [rndInt(256), rndInt(256), rndInt(256)]); check('字と地を入れかえても同じ比（1〜21）', C.every((c, i) => { let d = C[(i * 7 + 1) % 60], r = ratioOf(c, d); return near(r, ratioOf(d, c), 1e-12) && r >= 1 && r <= 21 + 1e-9; }));
  check('白地の #767676 は 4.5 を満たし、#777777 は満たさない', ratioOf(g(0x76), W) >= 4.5 && ratioOf(g(0x77), W) < 4.5);
  let all = true, seven = 0, n = 0; for (let r = 0; r < 256; r += 15) for (let q = 0; q < 256; q += 15) for (let b = 0; b < 256; b += 15) { let m = Math.max(ratioOf(K, [r, q, b]), ratioOf(W, [r, q, b])); n++; if (m < Math.sqrt(21) - 1e-9) all = false; if (m >= 7) seven++; } check('どの 1 色の地でも、黒か白は √21 = 4.58 以上。7 はとどかない地もある', all && seven > 0 && seven < n);
  let ok = true, first = true, best = true, still = true; for (let i = 0; i < 24; i++) { let c = C[i], gs = [C[i + 24]], goal = GOAL01[i % 3 ? 1 : 0], f = repair01(c, gs, goal); if (!f || worst01(f.col, gs) < goal) { ok = false; continue; } if (worst01(c, gs) >= goal && f.k !== 0) still = false; [K, W].forEach((e) => { let p = walk01(c, e, gs, goal); if (!p) return; for (let k = 0; k < p.k; k++) if (worst01(mixCol(c, e, k / 255).map(Math.round), gs) >= goal) first = false; if (p.move < f.move - 1e-9) best = false; }); }
  check('直した色は、目安を満たす', ok); check('それより手前の色は、どれも満たさない。2 つの道の近いほうを選ぶ', first && best); check('はじめから満たす色は、動かさない', still);
  let sky = grounds01(POSTER01[3], false); check('明るさの変わる地：途中の明るさの字は比 1、板をしくと直せる', worst01([140, 160, 180], sky) === 1 && !repair01(W, sky, 7) && !!repair01(W, grounds01(POSTER01[3], true), 7)); reportSelfTest();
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
let boardTile = null;
function boardBg() {                     // 掲示板の地：うすい丸・三角・四角の模様
  background(...BOARD); let c = drawingContext;
  if (!boardTile) { let t = document.createElement('canvas'); t.width = 120; t.height = 80; let g = t.getContext('2d'); g.fillStyle = 'rgba(120,100,76,0.10)'; g.beginPath(); g.arc(20, 20, 5, 0, 7); g.fill(); g.fillRect(56, 56, 9, 9); g.beginPath(); g.moveTo(100, 14); g.lineTo(106, 25); g.lineTo(94, 25); g.fill(); g.beginPath(); g.moveTo(20, 54); g.lineTo(26, 60); g.lineTo(20, 66); g.lineTo(14, 60); g.fill(); boardTile = t; }
  c.save(); c.fillStyle = c.createPattern(boardTile, 'repeat'); c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  noStroke(); fill(...CORAL); rect(0, 18, 12, 28); textWrap(CHAR); fill(...INK); textSize(23); textStyle(BOLD); textAlign(LEFT, BASELINE); text(t, 30, 41); textStyle(NORMAL);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl, pin) {   // 1 枚の張り紙（ttl = 見出し、pin = 画びょうの色）
  noStroke(); fill(60, 46, 30, 46); rect(x + 3, y + 5, w, h, 6); fill(...KAMI); rect(x, y, w, h, 6);
  fill(60, 46, 30, 60); ellipse(x + w - 16, y + 17, 12, 12); fill(...(pin || CORAL)); ellipse(x + w - 18, y + 14, 12, 12); fill(255, 255, 255, 150); ellipse(x + w - 20, y + 12, 4, 4);
  if (ttl) say(ttl, x + 16, y + 26, INK, 15, LEFT, true);
}
function say(s, x, y, col, sz, al, bold) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); if (bold) textStyle(BOLD); text(s, x, y); textAlign(LEFT, BASELINE); if (bold) textStyle(NORMAL); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...MORI); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...MORI); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? CORAL : MORI)); ellipse(x + w * u, y, 16, 16);
}
function knobGrab() { knobHeld = null; for (let id in knobBox) { let b = knobBox[id]; if (mouseX > b[0] - 10 && mouseX < b[0] + b[1] + 10 && Math.abs(mouseY - b[4]) < 12) knobHeld = id; } return knobHeld; }   // つかんだつまみの名前
function knobValue(id) { let b = knobBox[id]; return b[2] + (b[3] - b[2]) * clampv((mouseX - b[0]) / b[1], 0, 1); }
// ---- 形と模様（色だけに頼らないしるし）
function markShape(k, x, y, r, col, edge) {   // k = 0 丸　1 四角　2 三角　3 ひし形　4 星　5 十字
  if (edge) { stroke(...edge); strokeWeight(Math.max(1, r * 0.16)); } else noStroke(); fill(...col); k = k % 6;
  if (k === 0) ellipse(x, y, 2 * r, 2 * r); else if (k === 1) rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76, r * 0.15);
  else { let p = k === 2 ? [[0, -1.1], [1.06, 0.8], [-1.06, 0.8]] : k === 3 ? [[0, -1.2], [1.05, 0], [0, 1.2], [-1.05, 0]] : k === 4 ? rangeN(10).map((i) => { let q = i % 2 ? 0.52 : 1.2, a = (i * Math.PI) / 5; return [q * Math.sin(a), -q * Math.cos(a)]; }) : [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]]; beginShape(); for (let q of p) vertex(x + q[0] * r, y + q[1] * r); endShape(CLOSE); }
  noStroke();
}
function patBox(k, x, y, w, h, col, ground) {   // 模様つきの四角。k = 0 無地　1 ななめ線　2 点　3 横線　4 格子　5 逆のななめ線
  if (w <= 0 || h <= 0) return; let c = drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = css(ground || mixCol(col, KAMI, 0.62)); c.fillRect(x, y, w, h); c.strokeStyle = css(col); c.fillStyle = css(col); c.lineWidth = 3; k = k % 6; if (k === 0) c.fillRect(x, y, w, h);
  c.beginPath(); if (k === 1 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y + h); c.lineTo(x + i + h, y); } if (k === 5 || k === 4) for (let i = -h; i < w; i += 9) { c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); } if (k === 3) for (let j = 4; j < h; j += 8) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke();
  if (k === 2) for (let j = 5, r = 0; j < h + 4; j += 8, r++) for (let i = r % 2 ? 9 : 4; i < w + 4; i += 10) { c.beginPath(); c.arc(x + i, y + j, 2.4, 0, 7); c.fill(); } c.restore();
}
// ---- 色の計算（sRGB は 0〜255）
function linOf(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }   // 画面の数 → 光の強さ
function unlin(v) { v = clampv(v, 0, 1); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }   // その逆
function lumOf(c) { return 0.2126 * linOf(c[0]) + 0.7152 * linOf(c[1]) + 0.0722 * linOf(c[2]); }        // 相対輝度 0〜1
function ratioOf(a, b) { let p = lumOf(a), q = lumOf(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); }   // コントラスト比 1〜21
function labOf(c) { let r = linOf(c[0]), g = linOf(c[1]), b = linOf(c[2]), f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389 / 27 + 16) / 116), X = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.9504700), Y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b), Z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.0888300); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }   // CIELAB（D65）
function dE(a, b) { let p = labOf(a), q = labOf(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }   // 色の差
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
// ---- 絵の道具：人・ふきだし・矢印のしるし
function clipBox(x, y, w, h, r, f) { let c = drawingContext; push(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
function folk(x, y, s, col, k, look) {   // 合成の人（顔はかかない）。(x, y) = 足もと、s = 背の高さ、k = 胸のしるしの形、look = 向き（−1〜1）
  noStroke(); fill(60, 46, 30, 40); ellipse(x, y, s * 0.42, s * 0.09); fill(...mixCol(col, INK, 0.45)); rect(x - s * 0.11, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03); rect(x + s * 0.025, y - s * 0.3, s * 0.085, s * 0.3, s * 0.03);
  fill(...col); rect(x - s * 0.17, y - s * 0.68, s * 0.34, s * 0.44, s * 0.1); fill(236, 208, 178); ellipse(x + (look || 0) * s * 0.02, y - s * 0.82, s * 0.27, s * 0.29); fill(...mixCol(KURI, INK, 0.5)); arc(x + (look || 0) * s * 0.02, y - s * 0.85, s * 0.3, s * 0.28, Math.PI, 2 * Math.PI); if (k !== undefined && k !== null) markShape(k, x, y - s * 0.48, s * 0.075, KAMI);
}
function balloon(x, y, w, h, col, tx, ty) { noStroke(); fill(...col); triangle(x + w * 0.36, y + h - 2, x + w * 0.5, y + h - 2, tx, ty); rect(x, y, w, h, 12); }   // ふきだし。(tx, ty) = しっぽの先
function handMark(x, y, s, col) {        // 矢印のしるし
  push(); translate(x, y); fill(...col); stroke(...KAMI); strokeWeight(1.5); beginShape(); vertex(0, 0); vertex(0, s); vertex(s * 0.26, s * 0.77); vertex(s * 0.45, s * 1.14); vertex(s * 0.61, s * 1.06); vertex(s * 0.43, s * 0.7); vertex(s * 0.76, s * 0.69); endShape(CLOSE); pop();
}
function arrowTo(x1, y1, x2, y2, col, sw) { let d = Math.hypot(x2 - x1, y2 - y1) || 1, u = (x2 - x1) / d, v = (y2 - y1) / d, s = 5 + (sw || 2) * 2; stroke(...col); strokeWeight(sw || 2); line(x1, y1, x2 - u * s, y2 - v * s); noStroke(); fill(...col); triangle(x2, y2, x2 - u * s - v * s * 0.6, y2 - v * s + u * s * 0.6, x2 - u * s + v * s * 0.6, y2 - v * s - u * s * 0.6); }
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? AKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
