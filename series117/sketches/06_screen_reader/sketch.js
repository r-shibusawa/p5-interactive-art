// ============================================
// 06 音で読む画面 ─ 画面を見ずに使うとき、部品は 1 つずつ順に読まれる。その順は、見た目ではなく、作り手が書いた順。
// 目で追う順と読まれる順がずれると、話がばらばらになる。見出しがあれば、見出しから見出しへ飛べて、手数が大きく減る。
// 名前のないボタンは「ボタン」としか読まれない。音は、部品の種類ごとに高さのちがう短い音で代用する（合成の声は使わない）。
// 1〜3 ページの作り　→ 次へ　← 前へ　H 次の見出し　M 本文へ飛ぶ　N 別のさがしもの　クリックか Q 音　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const KIND06 = { skip: ['リンク', 660], h: ['見出し', 880], link: ['リンク', 587], text: ['文', 262], img: ['画像', 392], input: ['入力らん', 494], button: ['ボタン', 740] };
const PAGE06 = [                         // ★ [種類, 名前, [左, 上, 幅, 高さ]（0〜100）]。目で追う順に並べてある
  ['skip', '本文へ', [2, 1, 14, 5]], ['h', '春の朝市', [20, 1, 50, 8]], ['link', 'ホーム', [2, 12, 14, 6]], ['link', '行事', [18, 12, 14, 6]], ['link', '図書館', [34, 12, 14, 6]], ['link', '交通', [50, 12, 14, 6]], ['link', 'ごみ', [66, 12, 14, 6]], ['link', '問い合わせ', [82, 12, 16, 6]],
  ['h', '日時と場所', [2, 22, 40, 6]], ['text', '日曜の朝 9 時から 12 時まで', [2, 30, 40, 5]], ['text', '広場にて。雨の日は屋根のある通り', [2, 36, 40, 5]], ['img', '広場までの地図', [2, 43, 40, 19]],
  ['h', '持ち物', [2, 66, 40, 6]], ['text', '買い物ぶくろ', [2, 74, 40, 5]], ['text', '小銭があると便利', [2, 80, 40, 5]],
  ['h', '出店の申しこみ', [47, 22, 28, 6]], ['text', '金曜までに', [47, 30, 28, 5]], ['input', 'お名前', [47, 38, 28, 8]], ['input', '売るもの', [47, 49, 28, 8]], ['button', '申しこむ', [47, 61, 28, 9]],
  ['h', 'お知らせ', [80, 22, 18, 6]], ['link', '花の種まき', [80, 31, 18, 6]], ['link', '橋の工事', [80, 40, 18, 6]], ['link', '夜の図書館', [80, 49, 18, 6]], ['text', '町の案内板　作：町のみんな', [2, 92, 60, 5]]];
const ODD06 = [2, 3, 21, 8, 17, 0, 4, 11, 20, 5, 1, 14, 9, 18, 24, 15, 6, 10, 23, 12, 19, 16, 7, 13, 22];   // 乱れた順（書いた順が、見た目とちがうページ）
const MADE06 = ['よい作り', '読む順が乱れた', '見出しも名前もない'], WANT06 = [[19, '申しこむボタン'], [11, '広場までの地図'], [13, '持ち物'], [22, 'お知らせの「橋の工事」']];
let made06 = 0, want06 = 0, at06 = 0, hop06 = 0, log06 = [], route06 = [], clock06 = 0, wait06 = 0, jump06 = true, done06 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart06(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart06() { made06 = 0; want06 = 0; jump06 = false; clock06 = 0; begin06(); }
function begin06() { at06 = 0; hop06 = 0; log06 = []; wait06 = 0.6; done06 = 0; route06 = path06(made06, 0, seat06(made06, WANT06[want06][0]), jump06); speak06(); }

// ---- ページ：読まれる順、名前、見出し
function order06(m) { return m === 1 ? ODD06 : rangeN(PAGE06.length); }                 // 読まれる順の部品の番号
function seat06(m, id) { return order06(m).indexOf(id); }                              // 部品 id は、何番目に読まれるか
function isHead06(m, k) { return m !== 2 && PAGE06[order06(m)[k]][0] === 'h'; }
function main06(m) { return m === 2 ? -1 : seat06(m, 8); }                              // 「本文へ」で着く所（最初の見出しのまとまり）
function spoken06(m, k) { let [kind, name] = PAGE06[order06(m)[k]]; if (m === 2) return kind === 'h' ? '文、「' + name + '」' : kind === 'img' || kind === 'button' || kind === 'input' ? KIND06[kind][0] + '（名前なし）' : KIND06[kind][0] + '、「' + name + '」'; return KIND06[kind][0] + '、「' + name + '」'; }
function nextHead06(m, k) { for (let i = k + 1; i < PAGE06.length; i++) if (isHead06(m, i)) return i; return -1; }
function moves06(m, k, jump) { let o = []; if (k + 1 < PAGE06.length) o.push(['次へ', k + 1]); if (k > 0) o.push(['前へ', k - 1]); if (jump) { let h = nextHead06(m, k); if (h >= 0) o.push(['見出しへ', h]); if (main06(m) >= 0 && PAGE06[order06(m)[k]][0] === 'skip') o.push(['本文へ', main06(m)]); } return o; }
function path06(m, from, to, jump) {     // いちばん少ない手数の道（幅優先探索）
  let prev = Array(PAGE06.length).fill(null), seen = new Set([from]), q = [from]; while (q.length) { let k = q.shift(); if (k === to) break; for (let [s, n] of moves06(m, k, jump)) if (!seen.has(n)) { seen.add(n); prev[n] = [k, s]; q.push(n); } } let o = []; for (let k = to; k !== from; k = prev[k][0]) o.unshift([prev[k][1], k]); return o;
}
function mixups06(ord) { let n = 0; for (let i = 0; i < ord.length; i++) for (let j = i + 1; j < ord.length; j++) if (ord[i] > ord[j]) n++; return n; }   // 目で追う順と逆になっている組の数

function speak06() { let [kind] = PAGE06[order06(made06)[at06]], k = made06 === 2 && kind === 'h' ? 'text' : kind; blip(KIND06[k][1], 0.13, 0.4, k === 'text' ? 'sine' : 'triangle'); if (k === 'h') blip(KIND06.h[1] * 1.5, 0.12, 0.3, 'triangle', 0.12); log06.push(spoken06(made06, at06)); if (log06.length > 7) log06.shift(); }
function go06(k) { if (k < 0 || k >= PAGE06.length || k === at06) return; at06 = k; hop06++; speak06(); }

function draw() {
  let dt = frameSec(); if (autoOn) { wait06 -= dt; if (wait06 <= 0) { if (route06.length) { go06(route06.shift()[1]); wait06 = 0.34; if (!route06.length) wait06 = 2.2; } else { let k = (clock06 = (clock06 + 1) % 8); [made06, jump06, want06] = [[0, false, 0], [0, true, 0], [1, false, 1], [1, true, 1], [0, false, 2], [0, true, 2], [2, false, 3], [2, true, 3]][k]; begin06(); } } }
  boardBg(); hudTitle('音で読む画面', '1〜3 ページの作り　→ 次へ　← 前へ　H 次の見出し　M 本文へ飛ぶ　N 別のさがしもの　クリックか Q 音（小さめから）　A 自動　R はじめから　S 画像を保存'); drawChips(MADE06, made06, 30, 84);
  let y = 126, w = width * 0.62, h = height - 172; drawPage06(30, y, w, h); drawTalk06(w + 50, y, width - w - 80, h); soundBadge(); autoBadge(); drawSelfTest();
}
function drawPage06(x, y, w, h) {        // 見た目のページ。丸の数字 = 読まれる順
  sheet(x, y, w, h, '見た目のページ（丸の数字 = 読まれる順）', SORA); let ord = order06(made06), R = (id) => { let b = PAGE06[id][2]; return [x + 18 + (b[0] / 100) * (w - 36), y + 42 + (b[1] / 100) * (h - 54), (b[2] / 100) * (w - 36), (b[3] / 100) * (h - 54)]; }, mid = (id) => { let b = R(id); return [b[0] + b[2] / 2, b[1] + b[3] / 2]; }, u = h / 628;
  PAGE06.forEach(([k, s], id) => { let b = R(id), sk = seat06(made06, id), goal = id === WANT06[want06][0]; noStroke(); if (k === 'button') { fill(...CORAL); rect(...b, 6); } else if (k === 'input') { fill(255); stroke(...DIMC); strokeWeight(1.2); rect(b[0], b[1] + 14, b[2], b[3] - 14, 4); noStroke(); } else if (k === 'img') { fill(214, 226, 208); rect(...b, 6); stroke(...KAMI); strokeWeight(7); line(b[0], b[1] + b[3] * 0.6, b[0] + b[2], b[1] + b[3] * 0.4); line(b[0] + b[2] * 0.4, b[1], b[0] + b[2] * 0.52, b[1] + b[3]); noStroke(); markShape(4, b[0] + b[2] * 0.62, b[1] + b[3] * 0.3, 10, CORAL); } else if (k === 'link' && b[1] < y + 42 + 0.2 * h) { fill(228, 236, 230); rect(...b, 4); }
    let size1 = k === 'h' ? (id === 1 ? 28 : 18) : k === 'button' ? 17 : 13; say(s, b[0] + (k === 'button' ? b[2] / 2 : k === 'link' || k === 'input' || k === 'skip' ? 5 : 0), k === 'input' ? b[1] + 9 : k === 'img' ? b[1] + b[3] - 8 : b[1] + b[3] / 2 + size1 * 0.36, k === 'link' || k === 'skip' ? mixCol(SORA, INK, 0.35) : INK, size1 * Math.min(1, u + 0.05), k === 'button' ? CENTER : LEFT, k === 'h' || k === 'button');
    if (goal) { noFill(); stroke(...MORI); strokeWeight(3); drawingContext.setLineDash([7, 5]); rect(b[0] - 5, b[1] - 5, b[2] + 10, b[3] + 10, 7); drawingContext.setLineDash([]); }
    noStroke(); fill(...(sk < at06 ? mixCol(MORI, KAMI, 0.35) : [150, 140, 128])); let bx = b[0] + b[2] - 9, by = b[1] + 4; ellipse(bx, by, 20, 18); say(sk + 1, bx, by + 4, sk < at06 ? INK : [20, 18, 16], 12, CENTER); });
  let cur = ord[at06], b = R(cur); noFill(); stroke(...AKA); strokeWeight(4); rect(b[0] - 4, b[1] - 4, b[2] + 8, b[3] + 8, 6); stroke(...AKA, 150); strokeWeight(2); for (let k = at06; k < Math.min(at06 + 4, ord.length - 1); k++) { let p = mid(ord[k]), q = mid(ord[k + 1]); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 12) arrowTo(p[0], p[1], q[0], q[1], [...AKA, 200 - 45 * (k - at06)], 2); }
}
function drawTalk06(x, y, w, h) {
  let h1 = h * 0.47, h2 = h - h1 - 16; sheet(x, y, w, h1, '聞こえること（画面は見えない）', CORAL); noStroke(); fill(34, 32, 30); rect(x + 16, y + 40, w - 32, h1 - 100, 8); let rh = (h1 - 116) / 7; log06.forEach((s, i) => { let last = i === log06.length - 1; if (last) { fill(...HIMA); rect(x + 20, y + 46 + i * rh, 5, rh - 5, 2); } say(s, x + 34, y + 46 + (i + 0.62) * rh, last ? KAMI : [184, 176, 166], last ? 16 : 13, LEFT, last); });
  let got = order06(made06)[at06] === WANT06[want06][0]; say('さがしもの：' + WANT06[want06][1], x + 16, y + h1 - 34, INK, 14, LEFT, true); say(got ? '着いた。' + hop06 + ' 手' : 'ここまで ' + hop06 + ' 手' + (autoOn ? '（' + (jump06 ? '飛びながら' : '1 つずつ') + '）' : ''), x + 16, y + h1 - 12, got ? OKC : DIMC, 14, LEFT, got);
  let yy = y + h1 + 16, id = WANT06[want06][0]; sheet(x, yy, w, h2, 'さがしものまでの手数', HIMA); MADE06.forEach((s, m) => { let t = seat06(m, id), a = t, b = path06(m, 0, t, true).length, y0 = yy + 50 + m * 64, bw = w - 176; say(s, x + 16, y0 + 5, m === made06 ? AKA : INK, 13, LEFT, m === made06); [[a, '1 つずつ', 3, KURI], [b, '飛びながら', 0, MORI]].forEach(([v, n, p, c], i) => { say(n, x + 16, y0 + 26 + i * 19, DIMC, 12); patBox(p, x + 92, y0 + 15 + i * 19, Math.max(3, (bw * v) / 25), 13, c); say(v + ' 手', x + 98 + (bw * v) / 25, y0 + 27 + i * 19, INK, 13); }); });
  let mx = mixups06(order06(made06)); say('目で追う順と逆の組：' + mx + ' / 300', x + 16, yy + 252, mx ? BADC : OKC, 14, LEFT, true); if (h2 > 295) sayBox(made06 === 2 ? '見出しも名前もないと、飛ぶ所がない。「ボタン」とだけ読まれて、押してよいか分からない。' : made06 === 1 ? '見た目は同じでも、聞くと話がとぶ。書く順を、目で追う順にそろえる。' : '見出しだけを聞いて、まず全体をつかめる。', x + 16, yy + 276, w - 32, INK, 13);
}
function mine06() { if (autoOn) { autoOn = false; at06 = 0; hop06 = 0; log06 = []; speak06(); } }
function mousePressed() { firstClick(); let c = chipHit(); if (c >= 0) { made06 = c; autoOn = false; begin06(); } return false; }
function keyPressed() {
  if (commonKey('screen-reader', restart06)) { if (autoOn && !route06.length) wait06 = 0; if (autoOn) route06 = path06(made06, at06, seat06(made06, WANT06[want06][0]), jump06); return false; } let k = key.toLowerCase(); if (k === 'q') { toggleSound(); return false; }
  if (key >= '1' && key <= '3') { autoOn = false; made06 = +key - 1; begin06(); } else if (k === 'n') { autoOn = false; want06 = (want06 + 1) % WANT06.length; begin06(); } else if (key === RIGHT_ARROW) { mine06(); go06(at06 + 1); } else if (key === LEFT_ARROW) { mine06(); go06(at06 - 1); } else if (k === 'h') { mine06(); go06(nextHead06(made06, at06)); } else if (k === 'm') { mine06(); go06(main06(made06)); } return false;
}

// やってみよう
// 1. ページを見ずに、右の「聞こえること」だけで「申しこむボタン」をさがそう。何手かかる？
// 2. 2 のページで、→ を続けて押そう。どこで話が分からなくなる？
// 3. 3 のページで、名前のないボタンを押すのは、なぜこわい？
// 4. ★ PAGE06 に部品を足して、見出しがあるときとないときの手数をくらべよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let n = PAGE06.length, M = [0, 1, 2]; check('どのページでも、読まれる順は、全部の部品を 1 回ずつ', M.every((m) => order06(m).slice().sort((a, b) => a - b).every((v, i) => v === i) && order06(m).length === n)); check('よい作りは、目で追う順と逆の組が 0。乱れたページは多い', mixups06(order06(0)) === 0 && mixups06(order06(1)) > 60 && mixups06(rangeN(n).reverse()) === (n * (n - 1)) / 2);
  let less = true, line1 = true, real = true; for (let m of M) for (let t = 0; t < n; t++) { let a = path06(m, 0, t, false), b = path06(m, 0, t, true); if (a.length !== t) line1 = false; if (b.length > a.length) less = false; let k = 0; for (let [s, q] of b) { if (!moves06(m, k, true).some((v) => v[0] === s && v[1] === q)) real = false; k = q; } if (k !== t) real = false; }
  check('1 つずつなら、手数 = 読まれる順の番号', line1); check('飛べるときの手数は、1 つずつより多くならない', less); check('見つけた道は、許された動きだけでさがしものに着く', real);
  check('見出しがあれば、4 つのさがしもの全部で手数が減る。見出しがないと、どれも減らない', WANT06.every(([id]) => path06(0, 0, seat06(0, id), true).length < seat06(0, id)) && WANT06.every(([id]) => path06(2, 0, seat06(2, id), true).length === seat06(2, id)));
  let short = true; for (let m of M) for (let t = 0; t < n; t += 3) { let d = Array(n).fill(Infinity); d[0] = 0; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) for (let [, q] of moves06(m, k, true)) d[q] = Math.min(d[q], d[k] + 1); if (d[t] !== path06(m, 0, t, true).length) short = false; } check('手数は、別の計算（くり返し短くする方法）と同じ', short); check('名前のない作りでは、ボタンの名前は読まれない', spoken06(0, 19).includes('申しこむ') && !spoken06(2, 19).includes('申しこむ')); reportSelfTest();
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
// ---- 音の道具（Web Audio）。クリックか Q で始まり、全体の音量は小さめ。最後にリミッターを通す
const MASTER = 0.08;                   // ★ 全体の音量（0.1 以下にしておく）
let audioCtx = null, masterOut = null, soundOn = false;
function startAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; return; }
    let lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.2;
    masterOut = audioCtx.createGain(); masterOut.gain.value = 0; lim.connect(masterOut); masterOut.connect(audioCtx.destination); masterOut.inlet = lim;
  }
  if (audioCtx.state !== 'running') audioCtx.resume();
  soundOn = true; masterOut.gain.setTargetAtTime(Math.min(0.1, MASTER), audioCtx.currentTime, 0.05);
}
function firstClick() { if (!audioCtx) startAudio(); }          // 最初のクリックで音が入る
function toggleSound() { if (!soundOn) startAudio(); else { soundOn = false; masterOut.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } }
function blip(f, dur, vol, kind, after) {   // 短い音。f = 高さ、dur = 秒、vol = 0〜1、kind = 波の形。だんだん大きく → 小さく
  if (!audioCtx || !soundOn) return; let t = audioCtx.currentTime + (after || 0), o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = kind || 'sine'; o.frequency.value = clampv(f, 60, 4000);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(0.6, vol), t + Math.min(0.02, dur / 3)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(masterOut.inlet); o.start(t); o.stop(t + dur + 0.02);
}
function soundBadge(x, y) { say(soundOn ? '♪ 音：入（Q で切る）' : audioCtx ? '♪ 音：切（Q で入れる）' : '♪ 音：切（クリックか Q で入れる。音量は小さめから）', x === undefined ? 30 : x, y === undefined ? height - 14 : y, soundOn ? MORI : DIMC, 13); }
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
