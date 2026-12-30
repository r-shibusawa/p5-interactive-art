// ============================================
// 08 動かすとすぐしぼれる ─ 600 冊の合成の本を、3 本のつまみでしぼる。動かすそばから点が消え、どんな本が残るかが目でわかる。
// つまみの上の山 = ほかの 2 つの条件で残っている本の、ならび方。「次に動かすと何冊になるか」を、動かす前に見せるので、0 件で行き止まりにならない。
// 数え方：動いたつまみが通りすぎた本だけを調べ直す索引。600 冊を毎回全部調べるのと、同じ答えになる。
// 1〜3 条件をえらぶ　← → 下のつまみ　↑↓ 上のつまみ　Z 0 件止め　X 全部もどす　ドラッグ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const N08 = 600, BINS08 = 24;            // 本の数、つまみのめもりの数
const ATT08 = [{ name: '古さ', unit: '年前', top: 72 }, { name: 'ページ数', unit: 'ページ', top: 720 }, { name: '貸出', unit: '回', top: 240 }];
const COL08 = [ENJI, LEAF, AIZOME, BRASS, FUJI], KIND08 = ['物語', '図鑑', '詩', '地図', '料理'];
let book08 = [], bins08 = [], lim08 = [], miss08 = [], hist08 = [], left08 = N08, touch08 = 0, pick08 = 0, guard08 = true, clock08 = 0, fade08 = [], held08 = null, bar08 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { make08(1); pick08 = 0; guard08 = true; clock08 = 0; fade08 = book08.map(() => 1); held08 = null; }
function make08(s) {                     // 本 = [古さ, ページ数, 貸出, 種類]。古い本ほど、貸出は少なめ
  seedRng(800 + s); book08 = rangeN(N08).map(() => { let k = rndInt(5), a = 72 * Math.pow(rnd(), 1.6), p = clampv([300, 180, 110, 90, 160][k] * Math.exp(0.42 * randn()), 24, 719), l = clampv(84 * Math.exp(-a / 40 + 0.5 * randn()), 0, 239); return [Math.min(71.9, a), p, l, k]; });
  bins08 = ATT08.map((t, a) => { let b = rangeN(BINS08).map(() => []); book08.forEach((q, i) => b[Math.min(BINS08 - 1, Math.floor((q[a] / t.top) * BINS08))].push(i)); return b; }); clear08();
}
function clear08() { lim08 = ATT08.map(() => [0, BINS08]); miss08 = new Uint8Array(N08); hist08 = bins08.map((b) => b.map((q) => q.length)); left08 = N08; }

// ---- しぼりこみの索引。miss08[i] = 本 i が外れている条件の印（1, 2, 4 の和）。hist08[a][b] = 条件 a 以外を全部満たす本の、めもり b の数
function flip08(a, b, out) {             // 条件 a のめもり b の本を、まとめて外す（out）か、もどす
  for (let i of bins08[a][b]) { let was = miss08[i], now = out ? was | (1 << a) : was & ~(1 << a); if (was === now) continue; miss08[i] = now; touch08++; for (let c = 0; c < 3; c++) { let rest = ~(1 << c), x = (was & rest) === 0, y = (now & rest) === 0; if (x !== y) hist08[c][binOf08(i, c)] += y ? 1 : -1; } if (was === 0) left08--; else if (now === 0) left08++; }
}
function binOf08(i, a) { return Math.min(BINS08 - 1, Math.floor((book08[i][a] / ATT08[a].top) * BINS08)); }
function setLim08(a, lo, hi) {           // つまみを動かす。通りすぎためもりだけを調べ直す
  let [p, q] = lim08[a]; touch08 = 0; for (let b = 0; b < BINS08; b++) { let was = b >= p && b < q, now = b >= lo && b < hi; if (was !== now) flip08(a, b, !now); } lim08[a] = [lo, hi];
}
function preview08(a, lo, hi) { let n = 0; for (let b = lo; b < hi; b++) n += hist08[a][b]; return n; }   // 動かす前にわかる、残り件数
function brute08() { return book08.filter((_, i) => [0, 1, 2].every((a) => { let b = binOf08(i, a); return b >= lim08[a][0] && b < lim08[a][1]; })).length; }
function tryLim08(a, side, v) {          // つまみ side（0 下、1 上）をめもり v へ。0 件止めなら、残る所までしか動かない
  let [lo, hi] = lim08[a]; for (;;) { let to = side ? hi + Math.sign(v - hi) : lo + Math.sign(v - lo); if (to === (side ? hi : lo)) break; let L = side ? lo : to, H = side ? to : hi; if (L < 0 || H > BINS08 || L >= H) break; if (guard08 && preview08(a, L, H) === 0) break; lo = L; hi = H; } let moved = lo !== lim08[a][0] || hi !== lim08[a][1]; setLim08(a, lo, hi); return moved;
}

function draw() {
  let dt = frameSec(); if (autoOn) { let a = Math.floor(clock08 / 0.22); clock08 += dt; let b = Math.floor(clock08 / 0.22); if (a !== b) { let q = b % 132; if (q === 0) clear08(); else if (q < 26) { pick08 = 0; tryLim08(0, 1, BINS08 - q / 2 > 9 ? Math.round(BINS08 - q * 0.6) : 9); } else if (q > 34 && q < 56) { pick08 = 1; tryLim08(1, 0, Math.round((q - 34) * 0.4)); } else if (q > 62 && q < 88) { pick08 = 2; tryLim08(2, 0, Math.round((q - 62) * 0.75)); } else if (q > 100) { pick08 = 0; tryLim08(0, 1, Math.round(9 + (q - 100) * 0.5)); } } }
  let e = 1 - Math.exp(-dt / 0.08); for (let i = 0; i < N08; i++) fade08[i] += ((miss08[i] ? 0 : 1) - fade08[i]) * e;
  yoruBg(); hudTitle('動かすとすぐしぼれる', '1〜3 条件　← → 下のつまみ　↑↓ 上のつまみ　Z 0 件止め　X 全部もどす　ドラッグでも　A 自動　R はじめから　S 画像を保存');
  let x = 30, y = 84, w = width * 0.54, h = height - 130; sheet(x, y, w, h, '1 点 = 1 冊（円の面積 = ページ数）'); let g = { x: x + 56, y: y + 54, w: w - 82, h: h - 108, x0: 0, x1: 72, y0: 0, y1: 240 }; plotAxes(g, '古さ（年前）', '貸出（回）', [0, 20, 40, 60], [0, 60, 120, 180, 240]);
  let c = drawingContext, box = [gX(g, (lim08[0][0] * 72) / BINS08), gY(g, lim08[2][1] * 10), gX(g, (lim08[0][1] * 72) / BINS08), gY(g, lim08[2][0] * 10)]; noStroke(); fill(...BRASS, 34); rect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  let near8 = -1, best = 12; for (let i = 0; i < N08; i++) { let q = book08[i], X = gX(g, q[0]), Y = gY(g, q[2]), r = Math.sqrt(q[1]) * 0.42, f = fade08[i]; c.beginPath(); c.arc(X, Y, r * (0.45 + 0.55 * f), 0, 7); c.fillStyle = f > 0.06 ? css(mixCol([200, 192, 172], COL08[q[3]], f), 0.25 + 0.6 * f) : 'rgba(200,192,172,0.25)'; c.fill(); let d = Math.hypot(X - mouseX, Y - mouseY); if (!miss08[i] && d < best) { best = d; near8 = i; } }
  KIND08.forEach((s, k) => { noStroke(); fill(...COL08[k]); ellipse(x + w - 330 + k * 64, y + 20, 10, 10); say(s, x + w - 322 + k * 64, y + 25, INK, 13); }); if (near8 >= 0) { let q = book08[near8], X = gX(g, q[0]), Y = gY(g, q[2]), L = X > x + w - 230; noFill(); stroke(...INK); strokeWeight(2); ellipse(X, Y, 26, 26); noStroke(); fill(...INK, 225); rect(L ? X - 216 : X + 16, Y - 16, 200, 26, 6); say(KIND08[q[3]] + '　' + fmtN(q[0], 0) + ' 年前　' + fmtN(q[1], 0) + ' ページ', (L ? X - 216 : X + 16) + 10, Y + 2, HOSHI, 13); }
  // ---- 右：3 本のつまみ
  let sx = x + w + 22, sw = width - sx - 30; sheet(sx, y, sw, h); say('残り ' + left08 + ' 冊', sx + 18, y + 40, left08 ? ENJI : [200, 30, 30], 30); say('／ ' + N08 + '　（全部を数え直しても ' + brute08() + '）', sx + 190, y + 38, DIMC, 13); let ph = (h - 140) / 3; bar08 = ATT08.map((t, a) => slider08(t, a, sx + 24, y + 76 + a * ph, sw - 48, ph - 14));
  say('0 件止め（Z）：' + (guard08 ? '入。残る所までしか動かない' : '切。0 件にもできる'), sx + 18, y + h - 38, guard08 ? LEAF : ENJI, 14); say('いま調べ直した本：' + touch08 + ' 冊（全部なら 600 冊 × 3 条件）', sx + 18, y + h - 16, DIMC, 13);
  say('こい山 = 残る本　うすい山 = つまみをもどすと残る本　灰色 = 全部の本　赤い線 = 残る本が 0 の所', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function slider08(t, a, x, y, w, h) {
  let [lo, hi] = lim08[a], bw = w / BINS08, top = Math.max(1, ...bins08[a].map((q) => q.length)), bh = h - 58, by = y + 22 + bh, on = a === pick08, u = t.top / BINS08; say((a + 1) + ' ' + t.name + '　' + fmtN(lo * u, 0) + ' 〜 ' + fmtN(hi * u, 0) + ' ' + t.unit, x, y + 10, on ? ENJI : INK, 15); noStroke();
  for (let b = 0; b < BINS08; b++) { let v = hist08[a][b], inn = b >= lo && b < hi; fill(...LINEC); rect(x + b * bw + 1, by - (bh * bins08[a][b].length) / top, bw - 2, (bh * bins08[a][b].length) / top); fill(...(inn ? BRASS : mixCol(BRASS, KAMI, 0.55))); rect(x + b * bw + 1, by - (bh * v) / top, bw - 2, (bh * v) / top); if (!v) { fill(200, 60, 50, 150); rect(x + b * bw + 1, by, bw - 2, 3); } }
  stroke(...LINEC); strokeWeight(5); line(x, by + 12, x + w, by + 12); stroke(...BRASS); line(x + lo * bw, by + 12, x + hi * bw, by + 12); [[lo, 0], [hi, 1]].forEach(([v, s]) => { let X = x + v * bw, hot = held08 && held08[0] === a && held08[1] === s; noStroke(); fill(...(hot ? ENJI : INK)); ellipse(X, by + 12, 17, 17); });
  let P = (L, H) => (L >= H || L < 0 || H > BINS08 ? null : preview08(a, L, H)), n1 = P(lo + 1, hi), n2 = P(lo - 1, hi), n3 = P(lo, hi - 1), n4 = P(lo, hi + 1), sh = (v) => (v === null ? '−' : v); say('← ' + sh(n2) + '｜→ ' + sh(n1), x + lo * bw - (lo > 18 ? 60 : 8), by + 35, on ? INK : DIMC, 12); if ((hi - lo) * bw > 170) say('↓ ' + sh(n3) + '｜↑ ' + sh(n4), Math.min(x + w, x + hi * bw + 40), by + 35, on ? INK : DIMC, 12, RIGHT); return [x, by + 12, w];
}
function grab08() { held08 = null; bar08.forEach((b, a) => { if (Math.abs(mouseY - b[1]) < 16 && mouseX > b[0] - 12 && mouseX < b[0] + b[2] + 12) { let v = ((mouseX - b[0]) / b[2]) * BINS08; held08 = [a, Math.abs(v - lim08[a][0]) < Math.abs(v - lim08[a][1]) ? 0 : 1]; pick08 = a; } }); }
function pull08() { if (!held08) return; let b = bar08[held08[0]]; tryLim08(held08[0], held08[1], clampv(Math.round(((mouseX - b[0]) / b[2]) * BINS08), 0, BINS08)); }
function mousePressed() { grab08(); if (held08) { autoOn = false; pull08(); } return false; }
function mouseDragged() { pull08(); return false; }
function mouseReleased() { held08 = null; }
function keyPressed() {
  if (commonKey('dynamic-query', restart08)) return false; let [lo, hi] = lim08[pick08];
  if (key >= '1' && key <= '3') pick08 = +key - 1; else if (key === RIGHT_ARROW) tryLim08(pick08, 0, lo + 1); else if (key === LEFT_ARROW) tryLim08(pick08, 0, lo - 1); else if (key === UP_ARROW) tryLim08(pick08, 1, hi + 1); else if (key === DOWN_ARROW) tryLim08(pick08, 1, hi - 1); else if (key === 'z' || key === 'Z') guard08 = !guard08; else if (key === 'x' || key === 'X') clear08(); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 残りをちょうど 10 冊くらいにしよう。どの条件から動かすと楽？
// 2. Z で 0 件止めを切って、わざと 0 件にしよう。どこをもどせばよいか、わかる？
// 3. 「検索ボタンを押すまで結果が出ない」画面と、どこがちがう？
// 4. ★ BINS08 を 12 や 48 に。細かいほど、使いやすい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; make08(1); check('はじめは 600 冊、どの山の合計も 600', left08 === N08 && hist08.every((h) => sumOf(h) === N08)); let ok = true, pre = true, his = true; seedRng(9);
  for (let i = 0; i < 300; i++) { let a = rndInt(3), p = rndInt(BINS08), q = p + 1 + rndInt(BINS08 - p), say8 = preview08(a, p, q); setLim08(a, p, q); if (left08 !== brute08()) ok = false; if (say8 !== left08) pre = false; if (i % 20 === 0) for (let c = 0; c < 3; c++) { let h = rangeN(BINS08).map(() => 0); book08.forEach((_, j) => { if ([0, 1, 2].every((d) => d === c || (binOf08(j, d) >= lim08[d][0] && binOf08(j, d) < lim08[d][1]))) h[binOf08(j, c)]++; }); if (h.join() !== hist08[c].join()) his = false; } }
  check('索引の残り件数 = 全部を数え直した件数（でたらめに 300 回動かしても）', ok); check('動かす前に見せる件数は、動かしたあとの件数と同じ', pre); check('山の高さも、数え直した答えと同じ', his);
  clear08(); guard08 = true; let zero = false; for (let i = 0; i < 400; i++) { tryLim08(rndInt(3), rndInt(2), rndInt(BINS08 + 1)); if (left08 === 0) zero = true; } check('0 件止めが入っていれば、400 回動かしても 0 件にならない', !zero); let n = left08, L = lim08.map((v) => v.slice()); setLim08(0, L[0][0], L[0][1]); check('同じ所に動かすと、何も調べ直さない', touch08 === 0 && left08 === n);
  L.forEach((v, a) => setLim08(a, 0, BINS08)); check('全部もどすと、600 冊にもどる', left08 === N08 && miss08.every((v) => v === 0)); reportSelfTest();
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
