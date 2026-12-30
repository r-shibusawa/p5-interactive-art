// ============================================
// 07 やさしいことばに ─ 町のお知らせを、文の長さ・漢字・むずかしいことばの数ではかる道具。
// むずかしいことばをやさしいことばに置きかえ、長い文を短く分けると、数はよくなる。でも、数だけでは分かりやすさは決まらない。
// 4 は、3 とまったく同じことばを並べかえた文。どの数も同じなのに、意味は通らない。最後は、読む人に読んでもらって確かめる。
// 1〜4 直し方　N 別のお知らせ　← → 長すぎる文の線　K 漢字に色　H むずかしいことばに線　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const NOTE07 = [                         // ★ お知らせ [題, もとの文, 人が書き直した文]（| はことばの切れ目）
  ['朝市', '当該|催事は|荒天時においては|中止と|いたしますが、|小雨の|場合は|屋根を|有する|通りに|会場を|変更の|上|実施いたしますので、|事前に|確認の|上|来場|願います。', '朝市は、|日曜の|朝 9 時に|始まります。|小雨の|日は、|屋根の|ある|通りで|開きます。|風や|雨が|強い|日は、|休みです。|当日の|朝 7 時に、|広場の|掲示板で|お知らせします。'],
  ['ごみ', '可燃物は|収集日当日の|午前八時までに|所定の|場所へ|搬出し、|前夜の|搬出は|鳥獣による|散乱を|招く|おそれが|あるため|厳に|慎まれたく、|あわせて|分別の|徹底を|お願い|申し上げます。', '燃える|ごみは、|火曜と|金曜に|集めます。|朝 8 時までに、|決まった|場所へ|出してください。|夜の|うちに|出すと、|鳥が|散らかします。|燃える|ものと|燃えない|ものは、|分けてください。'],
  ['図書館', '蔵書点検に|伴い|下記の|期間は|休館と|いたしますが、|返却に|ついては|玄関脇の|返却口を|終日|開放して|おりますので|適宜|利用いただき、|延滞の|ないよう|留意|願います。', '本の|数を|調べるため、|月曜から|3 日間、|図書館を|休みます。|本は|返せます。|入口の|横の|箱に|入れてください。|箱は、|いつでも|使えます。']];
const WORDS07 = { '当該': 'この', '催事は': '朝市は', '荒天時においては': '雨や風が強いときは', '有する': 'ある', '変更の': '変えた', '実施いたしますので、': '開きますので、', '事前に': '前もって', '来場': '来て', '願います。': 'ください。', '可燃物は': '燃えるごみは', '収集日当日の': '集める日の', '所定の': '決まった', '搬出し、': '出し、', '搬出は': '出すと', '鳥獣による': '鳥や動物が', '散乱を': 'ちらかす', '招く': 'ことの', '厳に': 'かならず', '慎まれたく、': 'やめて、', '徹底を': '守ることを', '申し上げます。': 'します。', '蔵書点検に': '本の数を調べることに', '伴い': 'ともない', '下記の': '下の', '終日': '一日中', '適宜': '都合のよいときに', '延滞の': '返しわすれの', '留意': '注意して' };   // ★ むずかしいことば → やさしいことば（この教材で作った小さな辞書）
const WAY07 = ['もとの文', 'ことばを置きかえる', '人が書き直す', '書き直しを並べかえただけ'], EASY07 = [40, 3, 0];   // ★ 目安の線：1 文の字数、ことばの中で漢字が続く数、むずかしいことばの数（この教材の線引き）
let way07 = 0, note07 = 0, line07 = 40, tint07 = true, mark07 = true, clock07 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { way07 = 0; note07 = 0; line07 = EASY07[0]; tint07 = mark07 = true; clock07 = 0; }

// ---- 数える道具
function isKanji07(c) { let u = c.charCodeAt(0); return u >= 0x4e00 && u <= 0x9fff; }
function isMark07(c) { return '、。 '.includes(c); }
function run07(t) { return Math.max(0, ...t.map((w) => Math.max(0, ...w.split(/[^\u4e00-\u9fff]/).map((q) => q.length)))); }   // 1 つのことばの中で、漢字が続くいちばん長い数
function sents07(t) { let o = [[]]; for (let w of t) { o[o.length - 1].push(w); if (w.endsWith('。')) o.push([]); } return o.filter((s) => s.length); }   // 「。」で文に分ける
function chars07(t) { return [...t.join('')].filter((c) => !isMark07(c)); }                       // 点・丸・すきまを除いた字
function measure07(t) { let c = chars07(t), s = sents07(t).map((q) => chars07(q).length); return { n: c.length, sents: s.length, mean: c.length / Math.max(1, s.length), longest: Math.max(0, ...s), kanji: c.length ? c.filter(isKanji07).length / c.length : 0, run: run07(t), hard: t.filter((w) => Object.hasOwn(WORDS07, w)).length }; }
function swap07(t) { return t.map((w) => (Object.hasOwn(WORDS07, w) ? WORDS07[w] : w)); }          // 辞書で置きかえる
function shuffle07(t, seed) {            // 「。」で終わることばの場所はそのまま、文の長さも同じになるように、ほかのことばを文の中だけで並べかえる
  rngPush(seed); let o = sents07(t).flatMap((s) => { let q = s.slice(0, -1), e = s[s.length - 1]; for (let i = q.length - 1; i > 0; i--) { let j = rndInt(i + 1); [q[i], q[j]] = [q[j], q[i]]; } if (q.length > 1 && q.join() === s.slice(0, -1).join()) q.reverse(); return [...q, e]; }); rngPop(); return o;
}
function text07(n, way) { let a = NOTE07[n][1].split('|'), b = NOTE07[n][2].split('|'); return way === 0 ? a : way === 1 ? swap07(a) : way === 2 ? b : shuffle07(b, 70 + n); }

function draw() {
  if (autoOn) { clock07 += frameSec(); way07 = Math.floor(clock07 / 4) % 4; note07 = Math.floor(clock07 / 16) % 3; }
  boardBg(); hudTitle('やさしいことばに', '1〜4 直し方　N 別のお知らせ　← → 長すぎる文の線　K 漢字に色　H むずかしいことばに線　A 自動　R はじめから　S 画像を保存'); drawChips(WAY07, way07, 30, 84);
  let y = 126, w = width * 0.58, h = height - 172, t = text07(note07, way07); drawNote07(30, y, w, h, t); drawMeter07(w + 50, y, width - w - 80, h, t); say('文も辞書も目安の線も、この教材で作ったもの。だれにとってやさしいかは、読む人によってちがう', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawNote07(x, y, w, h, t) {     // 掲示板のお知らせ
  sheet(x, y, w, h, null, [CORAL, MORI, SORA][note07]); noStroke(); fill(...[CORAL, MORI, SORA][note07]); rect(x, y, w, 60, 6, 6, 0, 0); markShape([4, 1, 3][note07], x + 36, y + 30, 14, KAMI); say(['朝市のお知らせ', 'ごみの出し方', '図書館の休み'][note07], x + 62, y + 40, note07 === 0 ? INK : KAMI, 27, LEFT, true);
  let fs = 26, lh = 52, px = x + 30, py = y + 112, X = px, Y = py, S = sents07(t), low = y + h - 30 - S.length * 26; textSize(fs);
  t.forEach((s) => { textSize(fs); let tw = drawingContext.measureText(s).width; if (X + tw > x + w - 26) { X = px; Y += lh; } let hard = Object.hasOwn(WORDS07, s); if (tint07) { let q = X; for (let c of s) { let cw = drawingContext.measureText(c).width; if (isKanji07(c)) { noStroke(); fill(248, 222, 150); rect(q, Y - fs + 1, cw, fs + 5, 2); } q += cw; } } say(s, X, Y, INK, fs); if (hard && mark07) { stroke(...AKA); strokeWeight(2.5); noFill(); beginShape(); for (let q = 0; q <= tw; q += 4) vertex(X + q, Y + 9 + (Math.floor(q / 4) % 2) * 4); endShape(); noStroke(); if (way07 === 0) say(WORDS07[s].replace(/[、。]/g, ''), X, Y - fs - 1, AKA, 12); } textSize(fs); X += tw; if (s.endsWith('。') && S.length > 1) { X = px; Y += lh * 0.92; } });
  say('1 文ずつの長さ（字）　赤いななめ線 = ' + line07 + ' 字をこえた文', x + 24, low - 14, DIMC, 13); S.forEach((s, i) => { let n = chars07(s).length, u = (w - 110) / 90, by = low + i * 26; patBox(n > line07 ? 1 : 0, x + 24, by, Math.min(n, 90) * u, 17, n > line07 ? AKA : MORI); say(n, x + 32 + Math.min(n, 90) * u, by + 14, INK, 13); }); let lx = x + 24 + ((w - 110) / 90) * line07; stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([4, 4]); line(lx, low - 6, lx, low + S.length * 26); drawingContext.setLineDash([]);
}
function drawMeter07(x, y, w, h, t) {
  let h1 = h * 0.6, h2 = h - h1 - 16; sheet(x, y, w, h1, '数える道具（● = いまの文）', HIMA); let all = [0, 1, 2, 3].map((k) => measure07(text07(note07, k))), m = all[way07];
  [['1 文の長さ（平均）', (q) => q.mean, 90, line07, (v) => fmtN(v, 0) + ' 字'], ['いちばん長い文', (q) => q.longest, 90, line07, (v) => v + ' 字'], ['続く漢字（いちばん長い所）', (q) => q.run, 6, EASY07[1], (v) => v + ' 字'], ['漢字の割合（線は引かない）', (q) => q.kanji, 0.6, null, (v) => fmtN(v * 100, 0) + ' %'], ['むずかしいことば', (q) => q.hard, 14, EASY07[2], (v) => v + ' こ']].forEach(([s, f, mx, lim, show], i) => {
    let yy = y + 54 + i * ((h1 - 58) / 5), bw = w - 40, bx = x + 20, v = f(m), good = v <= lim; say(s, bx, yy, INK, 14); say(show(v), x + w - 20, yy, lim === null ? INK : good ? OKC : BADC, 18, RIGHT, true); noStroke(); fill(...(lim === null ? [232, 226, 214] : [206, 226, 212])); rect(bx, yy + 9, lim === null ? bw : Math.max(4, (bw * lim) / mx), 13); if (lim !== null) patBox(1, bx + Math.max(4, (bw * lim) / mx), yy + 9, bw - Math.max(4, (bw * lim) / mx), 13, [222, 176, 160], [246, 230, 218]); let same = {}; all.forEach((q, k) => { let u = bx + bw * clampv(f(q) / mx, 0, 1), near1 = Object.keys(same).find((q) => Math.abs(q - u) < 24), id = near1 === undefined ? Math.round(u) : near1; (same[id] = same[id] || []).push(k + 1); if (k === way07) { fill(...INK); ellipse(u, yy + 15.5, 15, 15); } }); for (let id in same) say(same[id].join('・'), +id, yy + 38, DIMC, 12, +id < bx + 12 ? LEFT : CENTER); });
  let yy = y + h1 + 16, fine = m.mean <= line07 && m.run <= EASY07[1] && m.hard === 0; sheet(x, yy, w, h2, fine ? '数の目安には、とどいた' : '数の目安には、とどいていない', fine ? MORI : AKA); sayBox(['1 つの文に、いくつものことが入っている。漢字の続くことばも多い。', 'ことばはやさしくなった。でも、文は長いまま。置きかえただけでは、不自然な所も残る。', '文を分け、読む人が知りたい順（いつ・どこで・どうする）に並べ直した。やさしい漢字は、多くても読みにくいとはかぎらない。', '数は 3 とぴったり同じ。でも、意味が通らない。数える道具は、並び順も、大事なことがぬけていないかも見ていない。'][way07], x + 18, yy + 52, w - 36, INK, 15); say('最後の確かめは、読む人に聞くこと', x + 18, yy + h2 - 22, AKA, 14, LEFT, true);
}
function mousePressed() { let c = chipHit(); if (c >= 0) { way07 = c; autoOn = false; } return false; }
function keyPressed() {
  if (commonKey('plain-words', restart07)) return false; let k = key.toLowerCase(); if (key >= '1' && key <= '4') way07 = +key - 1; else if (k === 'n') note07 = (note07 + 1) % 3; else if (key === RIGHT_ARROW) line07 = Math.min(80, line07 + 5); else if (key === LEFT_ARROW) line07 = Math.max(15, line07 - 5); else if (k === 'k') tint07 = !tint07; else if (k === 'h') mark07 = !mark07; else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 2 と 3 をくらべよう。「屋根をある通り」のように、辞書だけでは直らない所は？
// 2. 4 を声に出して読んでみよう。数は同じなのに、なぜ分からない？
// 3. 漢字を全部ひらがなにすると、割合は 0。読みやすくなる？
// 4. ★ NOTE07 に、身のまわりのお知らせを入れて、自分で書き直してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let a = measure07('朝市は、|休みです。|雨の|日も|来て|ください。'.split('|')); check('決まった文で、字の数・文の数・漢字の割合が手で数えた答えと合う', a.n === 7 + 10 && a.sents === 2 && near(a.mean, 8.5) && a.longest === 10 && near(a.kanji, 6 / 17) && a.hard === 0); let b = measure07(['当該', '催事は', '中止。']); check('むずかしいことばは、辞書にあるものだけを数える', b.hard === 2 && b.kanji === 6 / 7);
  let N = [0, 1, 2]; check('文に分けても、ことばは 1 つも失わない', N.every((n) => rangeN(4).every((k) => sents07(text07(n, k)).flat().join('|') === text07(n, k).join('|')))); check('辞書で置きかえると、むずかしいことばは 0 になり、漢字の割合も減る。文の数は変わらない', N.every((n) => { let p = measure07(text07(n, 0)), q = measure07(text07(n, 1)); return p.hard > 4 && q.hard === 0 && q.kanji < p.kanji && q.sents === p.sents; }));
  check('人が書き直した文は、3 つの目安を全部満たす。もとの文は満たさない', N.every((n) => { let p = measure07(text07(n, 0)), q = measure07(text07(n, 2)); return q.mean <= 40 && q.run <= 3 && q.hard === 0 && p.mean > 40 && p.hard > 4; })); check('漢字の割合は、書き直した朝市の文のほうが、置きかえただけの文より多い（割合だけでは決まらない）', measure07(text07(0, 2)).kanji > measure07(text07(0, 1)).kanji); check('並べかえた文は、順番がちがうのに、どの数も同じ（数の限界）', N.every((n) => text07(n, 3).join('') !== text07(n, 2).join('') && JSON.stringify(measure07(text07(n, 3))) === JSON.stringify(measure07(text07(n, 2))))); let e = measure07([]); check('空の文でも、数はこわれない', e.n === 0 && e.mean === 0 && e.kanji === 0 && e.longest === 0); reportSelfTest();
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
