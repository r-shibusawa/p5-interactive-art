// ============================================
// 09 順番が違っても同じになる ─ 買い物メモの 1 字 1 字に、消えない番号（書いた順の数・書いた人）を付ける。
// 「どの番号の字の右に入れたか」「どの番号の字を消したか」だけを送れば、どんな順でとどいても、同じ文になる（CRDT の 1 つ）。
// 電波がない所で書いて、あとで合流してもよい。消した字は、番号だけ残して見えなくする。だから、おくれて来た字にも居場所がある。
// 1〜3 つなぐ・切る　N 書く　X 消す　M 全員つなぐ　G 消した字のあと　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const NAME09 = ['はな', 'そら', 'うみ'], COL09 = [CORAL, SORA, MORI], FIRST09 = '朝市で買う', ADD09 = [['花を、', 'たねも、', '六時に'], ['パンを、', '卵を、', '三つ'], ['魚を、', '塩と、', '安く']];   // ★ はじめの文と、書き足すことば
let set09 = [], net09 = [], line09 = [], fly09 = [], clock09 = 0, stage09 = 0, turn09 = 0, ghost09 = true, who09 = 0, seed09 = 1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart09(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart09() { ghost09 = true; seed09 = 1; begin09(); }
function begin09() { seedRng(900 + seed09); turn09 = 0; let base = []; [...FIRST09].forEach((c, i) => base.push(put09(base, 0, i ? base[i - 1].id : '', c))); set09 = [0, 1, 2].map(() => base.slice()); net09 = [true, true, true]; line09 = [[], [], []]; fly09 = []; clock09 = 0; stage09 = 0; who09 = 0; }

// ---- 記録 = 操作の集まり。{ t: 'i', id, up: 左どなりの字の番号, c: 字 } か { t: 'd', id: 消す字の番号 }
function num09(id) { return id.split('-').map(Number); }                  // 番号 '7-1' = 7 番めの、1 の人の字
function newer09(a, b) { let p = num09(a), q = num09(b); return q[0] - p[0] || q[1] - p[1]; }   // 新しい番号ほど前。同じ数なら人の番号で決める
function put09(ops, who, up, c) { let n = 0; for (let o of ops) if (o.t === 'i') n = Math.max(n, num09(o.id)[0]); return { t: 'i', id: n + 1 + '-' + who, up, c }; }   // 見たことのあるどの数よりも、大きい数を付ける
function tag09(o) { return o.t + o.id; }
function join09(a, b) { let has = new Set(a.map(tag09)); return a.concat(b.filter((o) => !has.has(tag09(o)))); }   // 合流 = 集まりの和。同じ操作は 1 つだけ
function read09(ops) {                   // 集まり → 文。とどいた順は使わない
  let kids = {}, gone = new Set(); for (let o of ops) if (o.t === 'd') gone.add(o.id); else (kids[o.up] = kids[o.up] || []).push(o); for (let k in kids) kids[k].sort((a, b) => newer09(a.id, b.id));
  let out = [], stack = (kids[''] || []).slice().reverse(); while (stack.length) { let o = stack.pop(); out.push({ ...o, dead: gone.has(o.id) }); for (let q of (kids[o.id] || []).slice().reverse()) stack.push(q); } return out;
}
function text09(ops) { return read09(ops).filter((o) => !o.dead).map((o) => o.c).join(''); }

function send09(i, o) { set09[i] = join09(set09[i], [o]); line09[i].push(o); }
function write09(i) {                    // 電話 i で、ことばを 1 つ書き足す（合成の書き手）
  let w = ADD09[i][turn09 % 3], t = read09(set09[i]).filter((o) => !o.dead); if (t.length > 22) return; let at = t.findIndex((o) => o.c === '買'), up = turn09 % 3 === 2 || at < 1 ? (t[Math.max(0, t.length - 3)] || { id: '' }).id : t[at - 1].id; for (let c of w) { let o = put09(set09[i], i, up, c); send09(i, o); up = o.id; }
}
function erase09(i) { let t = read09(set09[i]).filter((o) => !o.dead); if (t.length > 3) send09(i, { t: 'd', id: t[rndInt(t.length)].id }); }
function sync09(dt) {                    // つながっている電話どうしで、足りない操作を、ばらばらの順でとどける
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i === j || !net09[i] || !net09[j]) continue; let has = new Set(set09[j].map(tag09)), way = new Set(fly09.filter((f) => f.to === j).map((f) => tag09(f.o))), miss = set09[i].filter((o) => !has.has(tag09(o)) && !way.has(tag09(o))); if (miss.length) { let o = miss[rndInt(miss.length)]; if (rnd() < 0.35) fly09.push({ from: i, to: j, o, t: 0, need: 0.5 + 0.9 * rnd() }); } }
  for (let f of fly09) f.t += dt; for (let f of fly09.filter((q) => q.t >= q.need)) if (net09[f.to] && !set09[f.to].some((o) => tag09(o) === tag09(f.o))) send09(f.to, f.o); fly09 = fly09.filter((f) => f.t < f.need && net09[f.from] && net09[f.to]);
}

function draw() {
  let dt = frameSec(); if (autoOn) { clock09 += dt; let S = [[1, () => (net09 = [false, true, false])], [2, () => write09(0)], [2.8, () => write09(1)], [3.6, () => write09(2)], [4.4, () => erase09(1)], [6.4, () => (net09 = [true, true, true])], [11, () => { turn09++; net09 = [true, false, false]; }], [12, () => write09(1)], [12.8, () => write09(2)], [13.6, () => write09(0)], [14.2, () => erase09(2)], [16, () => (net09 = [true, true, true])], [21, () => { seed09++; begin09(); }]]; if (stage09 < S.length && clock09 >= S[stage09][0]) { let f = S[stage09][1]; stage09++; f(); } }
  sync09(dt); boardBg(); hudTitle('順番が違っても同じになる', '1〜3 その電話をつなぐ・切る（クリックでも）　N 順番に書く　X 消す　M 全員つなぐ　G 消した字のあと　A 自動　R はじめから　S 画像を保存');
  let y = 88, h = height - 134, h1 = h * 0.45, w = (width - 60 - 40) / 3; [0, 1, 2].forEach((i) => drawPhone09(i, 30 + i * (w + 20), y, w, h1)); drawFly09(y, h1, w); drawArcs09(30, y + h1 + 34, width * 0.62, h - h1 - 34); drawLine09(width * 0.62 + 50, y + h1 + 34, width * 0.38 - 80, h - h1 - 34);
  say('文が同じになることと、意味が通ることは別。最後は、人が読んで直す', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function letters09(t, x, y, w, cs, tags) { let n = Math.floor(w / cs); t.forEach((o, k) => { let cx = x + (k % n) * cs, cy = y + Math.floor(k / n) * (cs + 13), who = num09(o.id)[1], old = num09(o.id)[0] <= FIRST09.length; noStroke(); fill(...(o.dead ? [236, 231, 222] : old ? [246, 240, 228] : mixCol(COL09[who], KAMI, 0.68))); rect(cx + 1, cy, cs - 3, cs - 2, 4); say(o.c, cx + cs / 2 - 1, cy + cs * 0.68, o.dead ? [128, 120, 110] : INK, cs * 0.52, CENTER); if (o.dead) { stroke(...AKA); strokeWeight(2); line(cx + 6, cy + cs - 8, cx + cs - 8, cy + 6); noStroke(); } if (tags) say(o.id, cx + cs / 2 - 1, cy + cs + 9, DIMC, 11, CENTER); }); }
function drawPhone09(i, x, y, w, h) {
  noStroke(); fill(60, 46, 30, 50); rect(x + 3, y + 5, w, h, 20); fill(...(net09[i] ? mixCol(INK, KURI, 0.2) : [140, 132, 122])); rect(x, y, w, h, 20); fill(...KAMI); rect(x + 9, y + 9, w - 18, h - 18, 12); markShape([4, 1, 2][i], x + 32, y + 32, 10, COL09[i]); say(i + 1 + '　' + NAME09[i] + 'の電話', x + 50, y + 38, INK, 15, LEFT, true); let on = net09[i]; for (let k = 0; k < 3; k++) { fill(...(on ? OKC : LINEC)); rect(x + w - 104 + k * 8, y + 38 - 6 - k * 5, 5, 6 + k * 5, 1); } say(on ? 'つながる' : '電波なし', x + w - 20, y + 37, on ? OKC : BADC, 13, RIGHT, true);
  let t = read09(set09[i]).filter((o) => ghost09 || !o.dead), cs = [54, 44, 34].find((v) => Math.ceil(t.length / Math.floor((w - 40) / v)) * (v + 13) < h - 106) || 27; letters09(t, x + 22, y + 58, w - 40, cs, true); let s = text09(set09[i]), same = set09.every((q) => text09(q) === s), miss = new Set(set09.flat().map(tag09)).size - set09[i].length; say(miss ? 'まだとどいていない操作 ' + miss : same ? '○ 3 台とも同じ文' : '', x + 22, y + h - 24, miss ? BADC : OKC, 14, LEFT, true);
}
function drawFly09(y, h, w) { let X = (i) => 30 + i * (w + 20) + w / 2, yy = y + h + 16; stroke(...LINEC); strokeWeight(4); line(X(0), yy, X(2), yy); [0, 1, 2].forEach((i) => { stroke(...(net09[i] ? MORI : LINEC)); strokeWeight(4); if (net09[i]) line(X(i), y + h, X(i), yy); }); noStroke(); for (let f of fly09) { let u = f.t / f.need, px = X(f.from) + (X(f.to) - X(f.from)) * u, who = num09(f.o.id)[1]; fill(...KAMI); stroke(...COL09[who]); strokeWeight(2); rect(px - 12, yy - 12, 24, 24, 4); say(f.o.t === 'i' ? f.o.c : '×', px, yy + 6, INK, 15, CENTER); } }
function drawArcs09(x, y, w, h) {        // どの字の右に入れたか
  let ops = set09.reduce(join09, []), t = read09(ops), n = t.length, cs = Math.min(38, (w - 50) / n), x0 = x + 25, yy = y + h - 84; sheet(x, y, w, h, '全部を合わせた文：線 = 「この字の右に入れた」　同じ字の右なら、新しい番号が前', HIMA); let pos = {}; t.forEach((o, k) => (pos[o.id] = k)); noFill(); t.forEach((o, k) => { if (!(o.up in pos)) return; let a = pos[o.up], d = k - a, who = num09(o.id)[1], old = num09(o.id)[0] <= FIRST09.length; if (d < 1) return; stroke(...(old ? [150, 142, 132] : COL09[who])); strokeWeight(2); let xa = x0 + (a + 0.5) * cs, xb = x0 + (k + 0.5) * cs, hh = Math.min(h - 140, 22 + d * 13); arc((xa + xb) / 2, yy - 4, xb - xa, 2 * hh, Math.PI, 2 * Math.PI); });
  letters09(t, x0, yy, w, cs, cs > 25); say('読むと：' + text09(ops), x + 25, y + h - 14, INK, 15, LEFT, true);
}
function drawLine09(x, y, w, h) {        // とどいた順（電話ごとにちがう）
  sheet(x, y, w, h, 'とどいた順（電話ごとにちがう）', CORAL); let rh = (h - 90) / 3; line09.forEach((L, i) => { let yy = y + 44 + i * rh; markShape([4, 1, 2][i], x + 28, yy + 14, 8, COL09[i]); let cs = 21, n = Math.floor((w - 64) / cs), v = L.slice(-n * 2); v.forEach((o, k) => { let who = num09(o.id)[1], cx = x + 48 + (k % n) * cs, cy = yy + Math.floor(k / n) * 24; noStroke(); fill(...(o.t === 'd' ? [244, 226, 220] : mixCol(COL09[who], KAMI, 0.6))); rect(cx, cy, cs - 2, 21, 3); say(o.t === 'd' ? '×' : o.c, cx + cs / 2 - 1, cy + 16, INK, 13, CENTER); }); if (!L.length) say('まだ何も書かれていない', x + 48, yy + 18, DIMC, 13); });
  let same = set09.every((q) => text09(q) === text09(set09[0])), all = set09.every((q) => q.length === set09[0].length); say(same && all ? '順はちがっても、集まりが同じなら、文は同じ' : '集まりがまだちがう。つなげば同じになる', x + 18, y + h - 18, same && all ? OKC : INK, 14, LEFT, true);
}
function flip09(i) { net09[i] = !net09[i]; autoOn = false; }
function mousePressed() { let w = (width - 100) / 3, i = Math.floor((mouseX - 30) / (w + 20)); if (i >= 0 && i < 3 && mouseY > 88 && mouseY < 88 + (height - 134) * 0.45) flip09(i); return false; }
function keyPressed() {
  if (commonKey('crdt', restart09)) return false; let k = key.toLowerCase(); if (key >= '1' && key <= '3') flip09(+key - 1); else if (k === 'n') { autoOn = false; write09(who09); who09 = (who09 + 1) % 3; if (!who09) turn09++; } else if (k === 'x') { autoOn = false; erase09(who09); } else if (k === 'm') { autoOn = false; net09 = [true, true, true]; } else if (k === 'g') { ghost09 = !ghost09; autoOn = false; } return false;
}

// やってみよう
// 1. 3 台とも切ってから N を 3 回。M でつなぐと、だれのことばが前に来る？ 番号を見て説明しよう
// 2. 1 台を切ったまま、ほかの 2 台で字を消す。あとでつなぐと、消した字はもどる？
// 3. G で消した字のあとをかくそう。ずっと使っていると、あとは増えていく。困ることは？
// 4. ★ newer09 の「|| q[1] - p[1]」を消すと、同じ数の番号で何が起きる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let base = []; [...'あい'].forEach((c, i) => base.push(put09(base, 0, i ? base[i - 1].id : '', c))); let p1 = put09(base, 0, base[0].id, 'X'), p2 = put09(base.concat(p1), 0, p1.id, 'Y'), q1 = put09(base, 1, base[0].id, 'P'), q2 = put09(base.concat(q1), 1, q1.id, 'Q'), d1 = { t: 'd', id: base[0].id }, six = [p1, p2, q1, q2, d1, { t: 'd', id: p1.id }];
  let perm = (a) => (a.length < 2 ? [a] : a.flatMap((v, i) => perm(a.filter((_, j) => j !== i)).map((q) => [v, ...q]))), all = perm(six), want = text09(base.concat(six)); check('6 つの操作の 720 通りのとどき方で、どれも同じ文', all.length === 720 && all.every((o) => text09(o.reduce((s, v) => join09(s, [v]), base)) === want)); check('同じ場所に続けて書いた 2 人のことばは、まざらない', ['PQXYい', 'XYPQい'].includes(text09(base.concat(p1, p2, q1, q2)).slice(1)));
  let words = [], S = [base.slice(), base.slice(), base.slice()], ok = true, dead = true; seedRng(9); let gone = new Set(); for (let r = 0; r < 150; r++) { let i = rndInt(3), u = rnd(), t = read09(S[i]).filter((o) => !o.dead); if (u < 0.6 || t.length < 2) S[i] = join09(S[i], [put09(S[i], i, rnd() < 0.1 || !t.length ? '' : t[rndInt(t.length)].id, 'あいうえお'[rndInt(5)])]); else if (u < 0.8) { let id = t[rndInt(t.length)].id; gone.add(id); S[i] = join09(S[i], [{ t: 'd', id }]); } else { let j = (i + 1 + rndInt(2)) % 3; S[i] = join09(S[i], S[j]); } }
  let [a, b, c] = S, key1 = (s) => s.map(tag09).sort().join(); check('合流：順番を入れかえても（交換）、まとめ方を変えても（結合）、2 回しても（くり返し）同じ', key1(join09(a, b)) === key1(join09(b, a)) && key1(join09(join09(a, b), c)) === key1(join09(a, join09(b, c))) && key1(join09(a, a)) === key1(a) && text09(join09(a, b)) === text09(join09(b, a)) && text09(join09(join09(a, b), c)) === text09(join09(a, join09(b, c))));
  let full = join09(join09(a, b), c), ref = text09(full); for (let k = 0; k < 40; k++) { let o = full.slice(); for (let i = o.length - 1; i > 0; i--) { let j = rndInt(i + 1); [o[i], o[j]] = [o[j], o[i]]; } if (text09(o) !== ref) ok = false; } for (let o of read09(full)) if (gone.has(o.id) !== o.dead) dead = false; check('150 回の書き直しを、40 通りにまぜてとどけても同じ文', ok && ref.length > 10); check('一度消した字は、合流のあともずっと消えたまま。消していない字は残る', dead && gone.size > 5);
  check('番号は全部ちがう', new Set(full.filter((o) => o.t === 'i').map((o) => o.id)).size === full.filter((o) => o.t === 'i').length); check('左の字より先にとどいた字は、待ってから現れる', text09([p2]) === '' && text09([p2, p1, base[0]]) === 'あXY' && text09([d1, base[0]]) === ''); reportSelfTest();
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
