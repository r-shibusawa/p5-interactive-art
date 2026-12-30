// ============================================
// 09 例から手順を作る ─ 「こう直してほしい」という例を 1 つ見せると、しくみが、その例に合う手順を全部さがしだす。同じ例に合う手順は、たいてい 1 つではない。
// 手順の部品：k 番目の語・最後の語・先頭の 1 文字・頭の 0 を取った数・決まった文字。これをつないだものを総当たりで調べ、例に合うものだけを残す。例を足すと、残りはへる（ふえることはない）。
// 残った手順の答えが割れる行は「ここが分からない」。いちばん割れる行を 1 つ教えてもらうのが早道。
// 行をクリック = その行の答えを教える　N すすめの行を教える　Z 1 つ取り消す　1〜3 仕事　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（二色刷り：だいだい = 人、青 = しくみ（機械）、重なり = 茶）
const PAPER = [243, 237, 223], KAMI = [254, 251, 243];       // 背景の紙と、上に置く白い紙
const INK = [26, 34, 62], INKB = [44, 86, 164], INKO = [238, 128, 46], INKM = [124, 74, 50];   // 文字、青のインク、だいだいのインク、重なりの茶
const TXO = [178, 80, 14], PALB = [208, 220, 240], PALO = [252, 222, 190], PALM = [224, 206, 190];   // 小さな文字のだいだい、うすい青・うすいだいだい・うすい茶
const DIMC = [96, 92, 96], LINEC = [218, 208, 188], OKC = [30, 110, 84], BADC = [196, 44, 40];

const JOB09 = [                          // ★ 仕事：もとの文字と、植えた手順（しくみは見ない。答え合わせと、教えるときだけ使う）
  { name: '日付を直す', rows: ['2026-04-18', '2026-12-25', '2027-07-09', '2026-01-30', '2027-10-05', '2026-08-08', '2027-02-14'], rule: [['num', 1], ['lit', '月'], ['num', 2], ['lit', '日']] },
  { name: 'ファイルの名前', rows: ['foto_umi_007.png', 'foto_yama_012.jpg', 'memo_kawa_100.png', 'foto_mori_003.png', 'memo_umi_021.jpg', 'foto_hana_008.png', 'memo_sora_045.png'], rule: [['word', 1], ['lit', '-'], ['num', 2]] },
  { name: '席の札', rows: ['aoba east 2', 'midori west 14', 'sora north side 8', 'hana east 21', 'kaze south gate 3', 'mori west 6', 'yuki north 10'], rule: [['head', 0], ['lit', '-'], ['last', 0]] },
];
const CAP09 = 6000;                      // ★ 残す手順の数の上限
let job09 = 0, told09 = [0], left09 = [], view09 = null, wait09 = 0, rows09 = [], note09 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { pickJob09(0); }
function pickJob09(j) { job09 = j; told09 = [0]; wait09 = 0; solve09(); }
function solve09() { let J = JOB09[job09], ex = told09.map((i) => [J.rows[i], run09(J.rule, J.rows[i])]); left09 = fit09(ex); view09 = sort09(left09, J.rows, told09); note09 = '例 ' + told09.length + ' つに合う手順が ' + left09.length + ' 通り'; }

// ---- 小さなことば：手順 = 部品の列。word k 番目の語、last 最後の語、head k 番目の語の先頭 1 文字、num k 番目の語の頭の 0 を取った数、lit 決まった文字
function cut09(s) { return s.split(/[-_. ]+/).filter((w) => w); }
function piece09(p, w) {                 // 部品 1 つの答え（できないときは null）
  let [k, i] = p; if (k === 'lit') return i; let v = k === 'last' ? w[w.length - 1] : w[i]; if (v === undefined) return null; if (k === 'head') return v[0]; if (k === 'num') return /^\d+$/.test(v) ? String(+v) : null; return v;
}
function run09(prog, s) { let w = cut09(s), out = ''; for (let p of prog) { let v = piece09(p, w); if (v === null) return null; out += v; } return out; }
function price09(prog) { return sumOf(prog.map((p) => (p[0] === 'lit' ? 0.2 + 2 * p[1].length : p[0] === 'word' || p[0] === 'num' ? 1 : 1.1))); }   // 短い手順ほど安い。決まった文字が多いと高い
function name09(p) { return p[0] === 'lit' ? (p[1] === ' ' ? '空白' : p[1]) : p[0] === 'last' ? '最後の語' : p[1] + 1 + ' 番目の' + { word: '語', head: '語の 1 文字目', num: '数' }[p[0]]; }
function parts09(n) { let r = [['last', 0]]; for (let i = 0; i < n; i++) r.push(['word', i], ['num', i], ['head', i]); return r; }
function fit09(ex) {                     // 1 つめの例の答えを左から切っていき、合うつなぎ方を全部出す → ほかの例でふるう
  let [s0, o0] = ex[0], w = cut09(s0), P = parts09(w.length).map((p) => [p, piece09(p, w)]).filter((q) => q[1]), out = []; let go = (at, prog) => { if (out.length >= CAP09) return; if (at === o0.length) { out.push(prog); return; } for (let [p, v] of P) if (o0.startsWith(v, at)) go(at + v.length, prog.concat([p])); let l = prog[prog.length - 1]; if (l && l[0] === 'lit') go(at + 1, prog.slice(0, -1).concat([['lit', l[1] + o0[at]]])); else go(at + 1, prog.concat([['lit', o0[at]]])); }; go(0, []);
  return out.filter((q) => ex.every(([s, o]) => run09(q, s) === o)).sort((a, b) => price09(a) - price09(b));
}
function sort09(progs, rows, told) {     // 行ごとに、答えとその票の数。いちばん割れる行 = 教えてもらうと、残りがいちばんへる行
  let ans = rows.map((s) => { let m = new Map(); for (let p of progs) { let o = run09(p, s) || '（できない）'; m.set(o, (m.get(o) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); }), split = ans.map((a) => { let n = sumOf(a.map((v) => v[1])); return n ? -sumOf(a.map((v) => (v[1] / n) * Math.log2(v[1] / n))) : 0; }), best = -1; split.forEach((v, i) => { if (!told.includes(i) && v > 1e-9 && (best < 0 || v > split[best] + 1e-12)) best = i; });
  return { ans, split, best };
}
function teach09(i) { if (i < 0 || told09.includes(i)) return; told09.push(i); wait09 = 0; solve09(); }

function draw() {
  wait09 += frameSec(); if (autoOn && wait09 > (view09.best < 0 ? 5 : 3.6)) { if (view09.best < 0) pickJob09((job09 + 1) % 3); else teach09(view09.best); } printBg(); hudTitle('例から手順を作る', '行をクリック = 答えを教える　N すすめの行を教える　Z 1 つ取り消す　1〜3 仕事　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.56, h = height - 124; drawChips(JOB09.map((j) => j.name), job09, 30, 80); grid09(30, 118, lw, h - 34); side09(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function grid09(x, y, w, h) {
  sheet(x, y, w, h); let J = JOB09[job09], rh = Math.min(66, (h - 100) / J.rows.length), c1 = x + 18, c2 = x + w * 0.42, top = left09[0]; say('もとの文字', c1 + 34, y + 28, DIMC, 13); say('こう直してほしい', c2 + 14, y + 28, DIMC, 13); say('答えの割れ方', x + w - 18, y + 28, DIMC, 13, RIGHT); rows09 = [];
  J.rows.forEach((s, i) => {
    let Y = y + 42 + i * rh, ex = told09.includes(i), a = view09.ans[i], sure = a.length === 1, best = i === view09.best; rows09.push([x + 10, Y, w - 20, rh - 5]); noStroke(); fill(...(ex ? PALO : best ? [255, 244, 214] : [248, 244, 233])); rect(x + 10, Y, w - 20, rh - 5, 6); say(i + 1 + '', c1 + 6, Y + rh / 2 + 3, DIMC, 13); sayFit(s, c1 + 34, Y + rh / 2 + 4, c2 - c1 - 60, INK, 17); stroke(...DIMC); strokeWeight(1.5); line(c2 - 18, Y + rh / 2 - 2, c2 - 4, Y + rh / 2 - 2); line(c2 - 9, Y + rh / 2 - 7, c2 - 4, Y + rh / 2 - 2); line(c2 - 9, Y + rh / 2 + 3, c2 - 4, Y + rh / 2 - 2);
    let out = ex ? run09(J.rule, s) : top ? run09(top, s) || '（できない）' : '?'; say(out, c2 + 14, Y + rh / 2 + 4, ex ? TXO : sure ? INKB : [110, 134, 180], 18); if (ex) say('教えた例', x + w - 22, Y + rh / 2 + 3, TXO, 13, RIGHT); else { let n = left09.length, bx = x + w - 172, q = 0; a.slice(0, 8).forEach((v, k) => { let L = (150 * v[1]) / n; noStroke(); fill(...mixCol(INKB, [226, 220, 206], k / Math.min(8, a.length))); rect(bx + q, Y + rh / 2 - 9, Math.max(0.5, L - 1), 10, 2); q += L; }); say(sure ? '1 通りにそろった' : a.length + ' 通りに割れる', x + w - 22, Y + rh / 2 + 17, sure ? INKB : BADC, 12, RIGHT); if (best) { noFill(); stroke(...INKO); strokeWeight(2.5); rect(x + 10, Y, w - 20, rh - 5, 6); } }
  });
  let yy = y + h - 22; say(view09.best < 0 ? 'どの行も答えが 1 つにそろった' : 'わくの行を教えると、いちばん絞れる', x + 18, yy, view09.best < 0 ? INKB : TXO, 15);
}
function side09(x, y, w, h) {
  sheet(x, y, w, h, '残っている手順（短い順。だいだい = 決まった文字）'); say(note09, x + 18, y + 52, INK, 15); let n = Math.floor((h - 250) / 36); left09.slice(0, n).forEach((p, i) => {
    let X = x + 18, Y = y + 68 + i * 36; say(i + 1 + '', X, Y + 19, DIMC, 13); X += 22; for (let q of p) { textSize(13); let s = name09(q), bw = textWidth(s) + 14; if (X + bw > x + w - 12) { say('…', X, Y + 18, DIMC, 13); break; } noStroke(); fill(...(q[0] === 'lit' ? PALO : q[0] === 'num' ? [186, 206, 238] : q[0] === 'head' ? PALM : PALB)); rect(X, Y, bw, 27, 6); say(s, X + 7, Y + 18, INK, 13); X += bw + 4; } });
  if (left09.length > n) say('ほか ' + (left09.length - n) + ' 通り', x + 40, y + 68 + n * 36 + 14, DIMC, 13); let Y = y + h - 136; stroke(...LINEC); strokeWeight(1); line(x + 18, Y - 22, x + w - 18, Y - 22); let same = view09.best < 0; say(same ? (left09.length === 1 ? '手順が 1 通りに決まった' : '残った ' + left09.length + ' 通りは、この表ではどれも同じ答え') : 'この表の答えが、まだ割れている', x + 18, Y, same ? INKB : BADC, 15);
  sayBox(same ? (left09.length === 1 ? '例に合うものの中では、これだけ。でも、このことばで書けない直し方だったかもしれない。手順そのものも人に見せて、確かめてもらう。' : '見た目のちがう手順でも、ここでは同じ。でも、新しい行では割れるかもしれない。だから、手順そのものも人に見せる。') : '1 番上の手順をだまって使うと、下のほうの行でまちがえることがある。例を足すか、手順を見て選ぶ。', x + 18, Y + 24, w - 36, DIMC, 13); sayBox('小さな手順のことばの総当たりで、文章をあやつる大きなしくみではない。', x + 18, Y + 94, w - 36, DIMC, 13);
}
function mousePressed() { let k = chipHit(); if (k >= 0) { autoOn = false; pickJob09(k); return false; } let i = rows09.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; teach09(i); } return false; }
function keyPressed() {
  if (commonKey('example-programming', restart09)) return false;
  if (key >= '1' && key <= '3') pickJob09(+key - 1); else if (key === 'n' || key === 'N') teach09(view09.best); else if (key === 'z' || key === 'Z') { if (told09.length > 1) { told09.pop(); solve09(); } } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2 番の仕事で、わくの行ではない行をクリックしてみよう。残りのへり方はどうちがう？
// 2. 3 番の仕事で、「3 番目の語」と「最後の語」が割れるのは、どんな行？
// 3. 教える順番を変えても、最後に残る手順は同じ？
// 4. ★ JOB09 に自分の仕事を足そう。この小さなことばでは作れない直し方は？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = true, sub = true, plant = true, end = true, order = true, pick = true, first = [];
  JOB09.forEach((J, j) => { let ex = J.rows.map((s) => [s, run09(J.rule, s)]), prev = null, id = (p) => JSON.stringify(p); for (let n = 1; n <= ex.length; n++) { let L = fit09(ex.slice(0, n)), S = new Set(L.map(id)); if (n === 1) first.push(L.length); if (!L.every((p) => ex.slice(0, n).every(([s, o]) => run09(p, s) === o))) all = false; if (prev && ![...S].every((k) => prev.has(k))) sub = false; if (!S.has(id(J.rule))) plant = false; prev = S; if (S.size !== L.length) all = false; }
    let F = fit09(ex), B = fit09(ex.slice().reverse()); if (F.map(id).sort().join() !== B.map(id).sort().join()) order = false; let told = [0], v = null; for (let k = 0; k < 7; k++) { let L = fit09(told.map((i) => ex[i])); v = sort09(L, J.rows, told); if (v.best < 0) break; let cost = (i) => { let m = v.ans[i]; return sumOf(m.map((a) => a[1] * Math.log2(a[1]))); }; if (rangeN(7).some((i) => !told.includes(i) && cost(i) < cost(v.best) - 1e-9)) pick = false; told.push(v.best); } if (v.best >= 0 || !v.ans.every((a, i) => a.length === 1 && a[0][0] === ex[i][1])) end = false; });
  check('残った手順は、どれも全部の例に合う（重なりもない）', all); check('例が 1 つだけなら、手順は何通りも残る', first.every((n) => n > 5 && n < CAP09)); check('例を足しても、残る手順は決して増えない', sub); check('植えた手順は、いつも残っている', plant); check('例の順番を変えても、残る手順は同じ', order); check('すすめの行は、教わったあとの「わからなさ」がいちばん小さい行', pick); check('すすめの行を教えていくと、表の全部の答えが、植えた手順の答えにそろう', end);
  let P = parts09(3).concat([['lit', 'a'], ['lit', 'b'], ['lit', 'ab'], ['lit', 'ba'], ['lit', '7'], ['lit', 'a7'], ['lit', 'b7'], ['lit', 'ab7'], ['lit', 'ba7']]), s = 'ab a 07', o = 'aba7', n = 0, seen = new Set(fit09([[s, o]]).filter((p) => p.length <= 3).map((p) => JSON.stringify(p))), ok = true, go = (p) => { if (p.length) { let adj = p.some((q, i) => i && q[0] === 'lit' && p[i - 1][0] === 'lit'); if (!adj && run09(p, s) === o) { n++; if (!seen.has(JSON.stringify(p))) ok = false; } } if (p.length < 3) for (let q of P) go(p.concat([q])); }; go([]); check('部品 3 つまでの手順を全部ためした答えと、さがした答えが同じ', ok && n > 3 && [...seen].filter((k) => JSON.parse(k).every((q) => q[0] !== 'lit' || P.some((r) => r[0] === 'lit' && r[1] === q[1]))).length === n); reportSelfTest();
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
function printBg() {                    // 刷りものの紙：左下に青、右上にだいだいの網点（大きさが変わったときだけ描き直す）
  if (!bgPrint || bgPrint.width !== width || bgPrint.height !== height) {
    if (bgPrint) bgPrint.remove(); bgPrint = createGraphics(width, height); bgPrint.background(...PAPER); let c = bgPrint.drawingContext, D = Math.hypot(width, height);
    for (let [col, ox, oy, ang] of [[INKB, 0, height, 0.26], [INKO, width, 0, 1.31]]) { c.fillStyle = css(col, 0.2); let ca = Math.cos(ang), sa = Math.sin(ang), n = Math.ceil(D / 11); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { let x = ox + (i * ca - j * sa) * 11, y = oy + (i * sa + j * ca) * 11, r = 4.4 * (1 - Math.hypot(x - ox, y - oy) / (D * 0.34)); if (r > 0.3 && x > -6 && y > -6 && x < width + 6 && y < height + 6) { c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); } } }
  }
  image(bgPrint, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（2 色の版が少しずれて重なる）
  noStroke(); drawingContext.save(); drawingContext.globalCompositeOperation = 'multiply'; fill(130, 160, 216); rect(0, 15, 14, 30); fill(247, 172, 104); rect(5, 20, 14, 30); drawingContext.restore();
  textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41); fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 64, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 1 枚の紙（ttl = 見出し）
  noStroke(); fill(80, 60, 40, 46); rect(x + 3, y + 4, w, h, 8); fill(...KAMI); rect(x, y, w, h, 8);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function inBox(mx, my, b) { return mx >= b[0] && my >= b[1] && mx < b[0] + b[2] && my < b[1] + b[3]; }   // 点が四角 [x, y, w, h] の中か
// ---- えらぶ札とつまみ（クリックやドラッグでも選べる）
let chipBox = [];
function drawChips(items, sel, x, y) {   // 札を左から並べる（番号つき。sel = 選んでいる番号）
  chipBox = []; textSize(14); textAlign(LEFT, BASELINE);
  items.forEach((s, i) => { let t = (i + 1) + ' ' + s, w = textWidth(t) + 24; noStroke(); if (i === sel) fill(...INK); else fill(...KAMI); rect(x, y, w, 28, 14); fill(...(i === sel ? KAMI : INK)); text(t, x + 12, y + 19); chipBox.push([x, y, w, 28]); x += w + 8; });
}
function chipHit() { return chipBox.findIndex((b) => inBox(mouseX, mouseY, b)); }   // クリックした札の番号（なければ −1）
let knobBox = {}, knobHeld = null;
function drawKnob(id, x, y, w, v, lo, hi, name, shown) {   // 横のつまみ。(x, y) = 線の左はし
  knobBox[id] = [x, w, lo, hi, y]; let u = clampv((v - lo) / (hi - lo), 0, 1); say(name, x, y - 13, DIMC, 13); say(shown, x + w, y - 13, INK, 14, RIGHT);
  stroke(...LINEC); strokeWeight(5); line(x, y, x + w, y); stroke(...INKB); line(x, y, x + w * u, y); noStroke(); fill(...(knobHeld === id ? INK : INKB)); ellipse(x + w * u, y, 16, 16);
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
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TXO : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
