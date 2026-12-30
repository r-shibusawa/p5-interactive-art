// ============================================
// 03 だます図を見ぬく ─ 同じ数でも、軸や絵の作り方で、ちがいが何倍にも見える。左がだます図、右が正直な図。
// うそ係数 = （図の中で増えた割合）÷（数が増えた割合）。1 なら正直。1 より大きいと、大げさ。
// 途中から始まる棒：うそ係数 = 前の数 ÷（前の数 − 軸の始まり）。絵の縦も横も数に比例させると：うそ係数 = 比 + 1。
// 1〜3 手口　← → だます強さ　↑↓ 数のちがい　マウスでつまみ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（夜の図書館：紺の夜、羊皮紙、真ちゅう、若葉）
const YORU = [18, 26, 46], KAMI = [245, 237, 218];           // 背景の夜と、紙
const INK = [26, 34, 56], HOSHI = [248, 238, 212];           // 紙の上の文字、夜の上の文字
const BRASS = [190, 138, 48], LEAF = [92, 146, 84], ENJI = [184, 80, 66], AIZOME = [70, 116, 170], FUJI = [138, 102, 152];
const DIMC = [104, 98, 94], DIMY = [176, 184, 198], LINEC = [214, 202, 174], OKC = [146, 208, 134], BADC = [255, 130, 110];

const TRICK03 = ['途中から始まる軸', '縦も横も大きくした絵', '2 本の軸'];
const OLD03 = 50;                        // ★ 去年の冊数（千冊）
let sel03 = 0, base03 = 40, gain03 = 0.12, cross03 = 6, clock03 = 0, serA03 = [], serB03 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart03(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart03() { sel03 = 0; base03 = 40; gain03 = 0.12; cross03 = 6; clock03 = 0; [serA03, serB03] = makeSeries03(3); }
function makeSeries03(s) {               // 12 か月の 2 つの数：来館者（千人）と、しおりの売れた数（枚）。合成
  seedRng(700 + s); let a = [], b = []; for (let i = 0; i < 12; i++) { a.push(30 + 0.9 * i + 2.2 * Math.sin(i * 0.9) + 0.8 * randn()); b.push(420 + 11 * i + 24 * Math.sin(i * 0.7 + 1) + 7 * randn()); } return [a, b];
}
// ---- うそ係数
function lie03(g1, g2, d1, d2) { return ((g2 - g1) / g1) / ((d2 - d1) / d1); }        // 図の中の大きさ g1 → g2、数 d1 → d2
function barLen03(v, c) { return v - c; }                                             // 軸が c から始まる棒の長さ（に比例する数）
function iconArea03(v, side) { return side ? (v / OLD03) * (v / OLD03) : v / OLD03; } // side = 1 辺を数に比例（だます）、そうでなければ面積を比例
function closedBar03(v1, c) { return v1 / (v1 - c); }
function closedIcon03(r) { return r + 1; }

// ---- 2 本の軸：b の軸の下はしを動かすと、2 本の線の交わる所は、どの月にでもできる
function lerpAt03(a, t) { let i = Math.min(a.length - 2, Math.floor(t)); return a[i] + (a[i + 1] - a[i]) * (t - i); }
const LOA03 = 20, HIA03 = 50, SPANB03 = 240;                                          // 左の軸の範囲と、右の軸の幅
function lowB03(t) { return lerpAt03(serB03, t) - ((lerpAt03(serA03, t) - LOA03) / (HIA03 - LOA03)) * SPANB03; }   // t 月で交わる、右の軸の下はし
function posA03(v) { return (v - LOA03) / (HIA03 - LOA03); }
function posB03(v, lo) { return (v - lo) / SPANB03; }

function draw() {
  let dt = frameSec(); if (autoOn) { clock03 += dt; sel03 = Math.floor(clock03 / 7) % 3; let u = 0.5 - 0.5 * Math.cos((clock03 % 7) * (2 * Math.PI / 7)); base03 = 48 * u; cross03 = 1 + 9.5 * u; gain03 = sel03 === 1 ? 0.1 + 0.9 * u : 0.12; }
  yoruBg(); hudTitle('だます図を見ぬく', '1〜3 手口　← → だます強さ　↑↓ 数のちがい　つまみをドラッグ　A 自動　R はじめから　S 画像を保存'); drawChips(TRICK03, sel03, 30, 84); knobBox = {};
  let w = (width - 90) / 2, h = height * 0.56, y = 124, x1 = 30, x2 = 60 + w, now = OLD03 * (1 + gain03), f = 1;
  let news = sel03 < 2 ? ['貸出が急増！', '貸出は ' + fmtN(gain03 * 100, 0) + ' % 増'] : ['2 つの数が、ここで逆転！', '1 月を 100 とすると']; sheet(x1, y, w, h); sheet(x2, y, w, h);
  say('だます図', x1 + 18, y + 26, ENJI, 14); say(news[0], x1 + 18, y + 60, INK, 27); say('正直な図', x2 + 18, y + 26, LEAF, 14); say(news[1], x2 + 18, y + 60, INK, 27); stroke(...LINEC); strokeWeight(2); line(x1 + 18, y + 74, x1 + w - 18, y + 74); line(x2 + 18, y + 74, x2 + w - 18, y + 74);
  let py = y + 100, ph = h - 142;
  if (sel03 === 0) { f = lie03(barLen03(OLD03, base03), barLen03(now, base03), OLD03, now); bars03(x1 + 70, py, w - 110, ph, base03, now); bars03(x2 + 70, py, w - 110, ph, 0, now); }
  if (sel03 === 1) { f = lie03(iconArea03(OLD03, true), iconArea03(now, true), OLD03, now); icons03(x1, py, w, ph, now, true); icons03(x2, py, w, ph, now, false); }
  if (sel03 === 2) { dual03(x1 + 54, py, w - 108, ph); index03(x2 + 54, py, w - 90, ph); }
  // ---- 下：うそ係数のものさしとつまみ
  let yy = y + h + 18, hh = height - yy - 40; sheet(30, yy, width - 60, hh); let kw = Math.min(330, width * 0.26);
  if (sel03 === 0) drawKnob('base', 54, yy + 56, kw, base03, 0, 48, '軸の始まり', fmtN(base03, 0) + ' 千冊'); if (sel03 === 2) drawKnob('cross', 54, yy + 56, kw, cross03, 0, 11, '交わらせたい月', fmtN(cross03 + 1, 1) + ' 月');
  if (sel03 < 2) drawKnob('gain', 54, yy + (sel03 ? 56 : 108), kw, gain03, 0.02, 1, '数のちがい', '+' + fmtN(gain03 * 100, 0) + ' %');
  let gx = 54 + kw + 60, gw = width - gx - 70;
  if (sel03 < 2) {
    say('うそ係数', gx, yy + 34, INK, 15); say(fmtN(f, f < 10 ? 2 : 1), gx + 78, yy + 40, f > 1.05 ? ENJI : LEAF, 32); let X = (v) => gx + (gw * Math.log(clampv(v, 1, 30))) / Math.log(30); stroke(...LINEC); strokeWeight(10); line(X(1), yy + 72, X(30), yy + 72); stroke(...ENJI); line(X(1), yy + 72, X(f), yy + 72); noStroke(); fill(...INK); ellipse(X(f), yy + 72, 16, 16); for (let v of [1, 2, 3, 5, 10, 20, 30]) say(v, X(v), yy + 97, DIMC, 13, CENTER);
    say(sel03 === 0 ? '前の数 ÷（前の数 − 軸の始まり）= ' + OLD03 + ' ÷ ' + fmtN(OLD03 - base03, 1) + ' = ' + fmtN(closedBar03(OLD03, base03), 2) + '　（数のちがいには、よらない）' : '面積は、比の 2 乗。うそ係数 = 比 + 1 = ' + fmtN(now / OLD03, 2) + ' + 1 = ' + fmtN(closedIcon03(now / OLD03), 2), gx, yy + 124, INK, 14);
    say(sel03 === 0 ? '棒は「長さ」で読むので 0 から。点や線のグラフでは、0 からでなくてもよいことが多い。' : '絵の大きさを変えるなら、面積を数に比例させる。同じ大きさの絵を、数だけ並べるのもよい。', gx, yy + 148, DIMC, 13);
  } else { sayBox('右の軸の下はしを ' + fmtN(lowB03(cross03), 0) + ' 枚にすると、' + fmtN(cross03 + 1, 1) + ' 月で交わる。単位のちがう 2 つの数の「交わり」は、軸の選び方で、どこにでも作れる。', gx, yy + 40, gw, INK, 15); sayBox('くらべたいのが増え方なら、はじめを 100 にそろえて、1 本の軸で。増え方が似ていても、片方がもう片方の原因とは言えない。', gx, yy + 98, gw, DIMC, 14); }
  say('数はすべて合成。だます図は、見ぬいて、作らないために見せています', 30, height - 14, DIMY, 13); autoBadge(); drawSelfTest();
}
function bars03(x, y, w, h, c, now) {    // 軸が c から始まる 2 本の棒
  let top = c + (now - c) * 1.12, Y = (v) => y + h - ((v - c) / (top - c)) * h, st = [0.5, 1, 2, 5, 10, 20, 25].find((s) => (top - c) / s <= 6) || 50; stroke(...LINEC); strokeWeight(1); for (let v = Math.ceil(c / st) * st; v <= top; v += st) { stroke(...LINEC); line(x, Y(v), x + w, Y(v)); say(+v.toFixed(1), x - 8, Y(v) + 5, DIMC, 12, RIGHT); }
  [[OLD03, '去年', AIZOME], [now, '今年', ENJI]].forEach(([v, s, col], i) => { let bx = x + w * (0.16 + 0.42 * i), bw = w * 0.26; noStroke(); fill(...col); rect(bx, Y(v), bw, y + h - Y(v)); say(fmtN(v, 0), bx + bw / 2, Y(v) - 6, INK, 14, CENTER); say(s, bx + bw / 2, y + h + 20, INK, 14, CENTER); });
  stroke(...INK); strokeWeight(2); line(x, y + h, x + w, y + h); say('千冊', x - 8, y - 8, DIMC, 12, RIGHT); if (c > 0.5) { stroke(...ENJI); strokeWeight(2); noFill(); beginShape(); for (let i = 0; i < 5; i++) vertex(x - 5 + (i % 2) * 10, y + h - 4 - i * 4); endShape(); say('↑ 軸は ' + fmtN(c, 0) + ' から', x + w, y + h + 20, ENJI, 13, RIGHT); }
}
function icons03(x, y, w, h, now, side) { // 本の絵の大きさで見せる
  let r = now / OLD03, k = side ? r : Math.sqrt(r), big = Math.min(h * 0.9, w * 0.36), s0 = big / 2; [[1, OLD03, '去年', AIZOME, 0.27], [k, now, '今年', ENJI, 0.7]].forEach(([m, v, s, col, u]) => { let bh = s0 * m, bw = bh * 0.74, bx = x + w * u - bw / 2; bookSpine(bx, y + h, bw, bh, col); say(s + '　' + fmtN(v, 0), x + w * u, y + h + 22, INK, 14, CENTER); });
  say(side ? '1 辺が ' + fmtN(r, 2) + ' 倍 → 面積は ' + fmtN(r * r, 2) + ' 倍' : '面積が ' + fmtN(r, 2) + ' 倍', x + w - 18, y + 4, side ? ENJI : LEAF, 14, RIGHT);
}
function line03(x, y, w, h, arr, col) { let p = arr.map((v, i) => [x + (w * i) / 11, y + h - h * v]); stroke(...col); strokeWeight(4); clipBox(x, y, w, h, 0, () => polyline(p)); }
function frame03(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(252, 247, 234); rect(x, y, w, h); for (let i = 0; i < 12; i++) say(i + 1, x + (w * i) / 11, y + h + 18, DIMC, 12, CENTER); }
function dual03(x, y, w, h) {            // 左右に別の軸を持つ図
  frame03(x, y, w, h); let lo = lowB03(cross03); line03(x, y, w, h, serA03.map(posA03), AIZOME); line03(x, y, w, h, serB03.map((v) => posB03(v, lo)), BRASS);
  for (let q = 0; q <= 3; q++) { let yy = y + h - (h * q) / 3 + 5; say(fmtN(LOA03 + ((HIA03 - LOA03) * q) / 3, 0), x - 6, yy, AIZOME, 12, RIGHT); say(fmtN(lo + (SPANB03 * q) / 3, 0), x + w + 6, yy, BRASS, 12); }
  let X = x + (w * cross03) / 11, Y = y + h - h * posA03(lerpAt03(serA03, cross03)); noFill(); stroke(...ENJI); strokeWeight(3); ellipse(X, Y, 30, 30); say('来館者（千人）', x, y - 8, AIZOME, 13); say('しおり（枚）', x + w, y - 8, BRASS, 13, RIGHT);
}
function index03(x, y, w, h) {           // はじめを 100 にそろえた図
  frame03(x, y, w, h); let P = (v) => (v - 80) / 80; line03(x, y, w, h, serA03.map((v) => P((100 * v) / serA03[0])), AIZOME); line03(x, y, w, h, serB03.map((v) => P((100 * v) / serB03[0])), BRASS); for (let v = 80; v <= 160; v += 20) say(v, x - 6, y + h - h * P(v) + 5, DIMC, 12, RIGHT); say('来館者', x, y - 8, AIZOME, 13); say('しおり', x + 60, y - 8, BRASS, 13);
}
function slide03() { if (knobHeld === 'base') base03 = knobValue('base'); if (knobHeld === 'gain') gain03 = knobValue('gain'); if (knobHeld === 'cross') cross03 = knobValue('cross'); }
function mousePressed() { let c = chipHit(); if (c >= 0) { sel03 = c; autoOn = false; } else if (knobGrab()) { autoOn = false; slide03(); } return false; }
function mouseDragged() { slide03(); return false; }
function mouseReleased() { knobHeld = null; }
function keyPressed() {
  if (commonKey('axis-trick', restart03)) return false; let d = key === RIGHT_ARROW ? 1 : key === LEFT_ARROW ? -1 : 0;
  if (key >= '1' && key <= '3') sel03 = +key - 1; else if (d) { if (sel03 === 0) base03 = clampv(base03 + 4 * d, 0, 48); else if (sel03 === 1) gain03 = clampv(gain03 + 0.05 * d, 0.02, 1); else cross03 = clampv(cross03 + d, 0, 11); } else if (key === UP_ARROW) gain03 = clampv(gain03 + 0.05, 0.02, 1); else if (key === DOWN_ARROW) gain03 = clampv(gain03 - 0.05, 0.02, 1); else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 1 で、うそ係数を 10 にするには、軸を何千冊から始める？
// 2. 2 で、数が 2 倍のとき、絵の面積は何倍？ うそ係数は？
// 3. 3 で、交わる月を 1 月から 12 月まで動かそう。数は変わっている？
// 4. 身のまわりの図を 1 つ選んで、うそ係数を計算しよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; [serA03, serB03] = makeSeries03(3); let ps = [[50, 56], [50, 90], [50, 30]];
  check('0 から始まる棒と、面積を比例させた絵は、うそ係数 1', ps.every(([a, b]) => near(lie03(barLen03(a, 0), barLen03(b, 0), a, b), 1, 1e-9) && near(lie03(iconArea03(a, false), iconArea03(b, false), a, b), 1, 1e-9)));
  check('途中から始まる棒は、式（前の数 ÷（前の数 − 始まり））と一致', ps.every(([a, b]) => [5, 20, 29].every((c) => near(lie03(barLen03(a, c), barLen03(b, c), a, b), closedBar03(a, c), 1e-9))));
  check('うそ係数は、数のちがいによらず、軸の始まりが上がるほど大きい', [0, 10, 20, 30, 40].every((c, i, q) => !i || closedBar03(OLD03, c) > closedBar03(OLD03, q[i - 1]))); check('縦も横も大きくした絵は、比 + 1（ほんの少しの差でも、約 2）', ps.every(([a, b]) => near(lie03(iconArea03(a, true), iconArea03(b, true), a, b), closedIcon03(b / a), 1e-9)) && near(closedIcon03(1.001), 2, 0.01));
  check('2 本の軸の交わりは、0.5 刻みのどの月にも作れる', rangeN(23).every((i) => { let t = i / 2, lo = lowB03(t); return near(posA03(lerpAt03(serA03, t)), posB03(lerpAt03(serB03, t), lo), 1e-9); }));
  let k = serA03.map((v) => v * 1000), r = k.map((v) => v / k[0]); check('はじめを 100 にそろえた線は、単位を変えても同じ', r.every((v, i) => near(v, serA03[i] / serA03[0], 1e-9)));
  reportSelfTest();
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
