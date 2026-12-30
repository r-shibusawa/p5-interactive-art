// ============================================
// 08 同じ文を同時に書く ─ 2 人が、離れた画面で同じ張り紙を書く。自分の画面はすぐ変わり、相手の操作は遅れてとどく。
// 「2 文字めに入れる」という場所の数は、相手が先に直していると、ずれてしまう。そのまま使うと、2 つの画面が食い違う。
// とどいた操作の場所を、自分のまだとどいていない操作に合わせて直す（操作変換）。待っている自分の操作のほうも、同時に直すのが大事。
// 1〜3 方法　N 2 人が同時に書く　← → 届くまでの時間　SPACE 自動で書くのを止める・動かす　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（町の掲示板：あたたかい灰色、さんご色、深い緑、ひまわり色。文字の色は、どの背景でも比 4.5 以上）
const BOARD = [226, 220, 209], KAMI = [255, 252, 245], INK = [44, 42, 40];   // 掲示板・紙・文字
const CORAL = [224, 98, 76], MORI = [28, 98, 76], HIMA = [244, 186, 44], SORA = [62, 114, 168], KURI = [128, 90, 66];   // さんご・深緑・ひまわり・空・栗
const AKA = [172, 46, 32], DIMC = [88, 82, 76], LINEC = [212, 204, 192], OKC = [18, 96, 62], BADC = [170, 36, 24];   // 強い文字・小さい文字・線・よい・だめ

const WAY08 = ['そのまま使う', '来た操作だけ直す', '両方を直す（操作変換）'], NAME08 = ['はな', 'そら'], COL08 = [CORAL, SORA];
const START08 = 'はるのあさいちにきてね', PUT08 = ['はなとたねもあるよ', 'やきたてパンどうぞ'], MAX08 = 20;   // ★ はじめの文、2 人が入れる字
let way08 = 2, delay08 = 1.6, pad08 = [], mail08 = [], clock08 = 0, turn08 = 0, busy08 = true, rest08 = 0, seed08 = 1, story08 = null, split08 = 0, pulse08 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart08(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart08() { way08 = 2; delay08 = 1.6; clock08 = 0; seed08 = 1; busy08 = true; split08 = 0; clear08(); }
function clear08() { seedRng(800 + seed08); pad08 = [0, 1].map((s) => site08(s, START08)); mail08 = []; pulse08 = []; turn08 = 0; rest08 = 0.8; story08 = null; }

// ---- 操作：{ k: 'i' 入れる / 'd' 消す / 'n' 何もしない, p: 場所, c: 字, s: だれ }
function do08(s, o) { return o.k === 'n' ? s : o.k === 'i' ? s.slice(0, Math.min(o.p, s.length)) + o.c + s.slice(Math.min(o.p, s.length)) : o.p < s.length ? s.slice(0, o.p) + s.slice(o.p + 1) : s; }
function fit08(a, b) {                   // 操作 a を、b が先に起きたあとの文に合わせて直す
  if (a.k === 'n' || b.k === 'n') return a; let to = (d) => ({ ...a, p: a.p + d });
  if (b.k === 'i') return a.k === 'i' ? (a.p < b.p || (a.p === b.p && a.s < b.s) ? a : to(1)) : a.p < b.p ? a : to(1);   // 同じ場所に入れたら、番号の小さい人の字が左
  return a.k === 'i' ? (a.p <= b.p ? a : to(-1)) : a.p < b.p ? a : a.p > b.p ? to(-1) : { ...a, k: 'n' };                     // 同じ字を 2 人で消したら、2 度めは何もしない
}
function site08(id, s) { return { id, s, sent: 0, got: 0, wait: [] }; }   // sent 出した数、got 受けた数、wait 相手にまだとどいていない（かもしれない）自分の操作
function write08(q, o) { q.s = do08(q.s, o); let m = { o, n: q.sent, seen: q.got }; q.wait.push({ o, n: q.sent }); q.sent++; return m; }   // 自分の画面はすぐ変える。手紙には「相手の操作をいくつ見たか」も書く
function read08(q, m, way) {             // 相手の手紙が来た。相手がもう見た自分の操作は、待ちからはずす
  q.wait = q.wait.filter((w) => w.n >= m.seen); let o = m.o; if (way > 0) q.wait = q.wait.map((w) => { let a = w.o; let b = o; o = fit08(b, a); return way === 2 ? { o: fit08(a, b), n: w.n } : w; }); q.s = do08(q.s, o); q.got++; return o;
}
function pick08(q, r) { let n = q.s.length; if (n > 6 && (r < 0.42 || n >= MAX08)) return { k: 'd', p: rndInt(n), s: q.id }; return { k: 'i', p: rndInt(n + 1), c: PUT08[q.id][rndInt(PUT08[q.id].length)], s: q.id }; }   // 合成の書き手
function say08(o) { return o.k === 'n' ? '何もしない' : o.k === 'i' ? (o.p + 1) + ' 番めに「' + o.c + '」' : (o.p + 1) + ' 番めを消す'; }
function play08(seed, way, rounds) {     // 画面なしの試し：両方が書き、手紙はばらばらの速さで（同じ人の手紙は順番どおりに）とどく
  rngPush(seed); let P = [site08(0, 'あいうえ'), site08(1, 'あいうえ')], box = [[], []]; for (let i = 0; i < rounds; i++) { let s = rndInt(2); if (rnd() < 0.5) box[1 - s].push(write08(P[s], pick08(P[s], rnd()))); else if (box[s].length) read08(P[s], box[s].shift(), way); } for (let s of [0, 1]) while (box[s].length) read08(P[s], box[s].shift(), way); rngPop(); return P;
}

function both08() {                      // 2 人が、相手を待たずに書く
  let q = [0, 1].map((s) => rndInt(turn08 % 3 === 2 ? 2 : 1) + 1); [0, 1].forEach((s) => { for (let i = 0; i < q[s]; i++) { let o = pick08(pad08[s], rnd()), old = pad08[s].s, m = write08(pad08[s], o); mail08.push({ ...m, from: s, at: i * 0.35, t: -i * 0.35 }); pulse08.push({ s, o, old, t: 0 }); } }); let a = mail08.filter((m) => m.from === 0)[0], b = mail08.filter((m) => m.from === 1)[0]; story08 = q[0] === 1 && q[1] === 1 && a && b && mail08.length === 2 && pulse08[pulse08.length - 2].old === pulse08[pulse08.length - 1].old ? { base: pulse08[pulse08.length - 1].old, a: a.o, b: b.o } : story08; turn08++;
}
function draw() {
  let dt = frameSec(); if (autoOn) { clock08 += dt; let k = [0, 2, 1, 2][Math.floor(clock08 / 13) % 4]; if (k !== way08) { way08 = k; seed08++; clear08(); } }
  for (let m of mail08) m.t += dt; let arr = mail08.filter((m) => m.t >= delay08); mail08 = mail08.filter((m) => m.t < delay08); for (let m of arr) { let to = pad08[1 - m.from], o = read08(to, m, way08); pulse08.push({ s: 1 - m.from, o, raw: m.o, t: 0, far: true }); } for (let p of pulse08) p.t += dt; pulse08 = pulse08.filter((p) => p.t < 2.6).slice(-8);
  let quiet = !mail08.length, same = pad08[0].s === pad08[1].s; if (quiet) { rest08 -= dt; if (rest08 <= 0 && busy08) { if (!same && turn08 > 2) { split08++; seed08++; clear08(); rest08 = 0.5; } else { both08(); rest08 = same ? 1.8 : 2.4; } } }
  boardBg(); hudTitle('同じ文を同時に書く', '1〜3 方法　N 2 人が同時に書く　← → 届くまでの時間　SPACE 自動で書くのを止める・動かす　A 自動　R はじめから　S 画像を保存'); drawChips(WAY08, way08, 30, 84);
  let y = 126, h = height - 172, top = h * 0.55, pw = (width - 60) * 0.35; drawPad08(0, 30, y, pw, top); drawPad08(1, width - 30 - pw, y, pw, top); drawWire08(30 + pw, y, width - 60 - 2 * pw, top, quiet, same); drawDiamond08(30, y + top + 16, (width - 76) * 0.62, h - top - 16); drawWhy08(46 + (width - 76) * 0.62, y + top + 16, (width - 76) * 0.38, h - top - 16);
  say('書き手は合成。2 人のあいだの話で、3 人以上では「だれが先か」を決める役（サーバー）などが要る', 30, height - 14, DIMC, 13); autoBadge(); drawSelfTest();
}
function drawPad08(i, x, y, w, h) {
  sheet(x, y, w, h, NAME08[i] + 'の画面', COL08[i]); markShape(i ? 1 : 4, x + w - 46, y + 22, 9, COL08[i]); let q = pad08[i], n = 6, cs = Math.min(58, (w - 36) / n), x0 = x + (w - n * cs) / 2, y0 = y + 46, last = pulse08.filter((p) => p.s === i).slice(-1)[0], o2 = pad08[1 - i].s;
  for (let k = 0; k < Math.max(q.s.length, 1); k++) { let cx = x0 + (k % n) * cs, cy = y0 + Math.floor(k / n) * cs, hot = last && last.t < 1 && last.o.k === 'i' && last.o.p === k, diff = !mail08.length && q.s[k] !== o2[k]; noStroke(); fill(...(diff ? [250, 214, 204] : hot ? HIMA : [244, 238, 226])); rect(cx + 2, cy + 2, cs - 4, cs - 4, 5); if (diff) { stroke(...AKA); strokeWeight(2); line(cx + 8, cy + cs - 9, cx + cs - 8, cy + cs - 9); noStroke(); } if (q.s[k]) say(q.s[k], cx + cs / 2, cy + cs / 2 + 9, INK, 26, CENTER); say(k + 1, cx + 6, cy + 15, DIMC, 11); }
  if (last) { let mine = !last.far; say(mine ? '自分：' + say08(last.o) : '相手から：' + say08(last.raw), x + 18, y + h - 40, INK, 15); if (!mine) say(way08 === 0 ? '→ そのまま使った' : JSON.stringify(last.o) === JSON.stringify(last.raw) ? '→ 直さなくてよい' : '→ 直して「' + say08(last.o) + '」', x + 18, y + h - 16, way08 ? OKC : BADC, 15, LEFT, true); }
}
function drawWire08(x, y, w, h, quiet, same) {   // 行きかう手紙
  let ya = y + h * 0.3, yb = y + h * 0.52; [[ya, 0], [yb, 1]].forEach(([yy, s]) => { arrowTo(s ? x + w - 12 : x + 12, yy, s ? x + 12 : x + w - 12, yy, mixCol(COL08[s], KAMI, 0.3), 3); }); for (let m of mail08) { if (m.t < 0) continue; let u = m.t / delay08, px = m.from ? x + w - 60 - u * (w - 120) : x + 60 + u * (w - 120), py = m.from ? yb : ya; noStroke(); fill(60, 46, 30, 50); rect(px - 54, py - 18, 112, 42, 5); fill(...KAMI); stroke(...COL08[m.from]); strokeWeight(2.5); rect(px - 56, py - 22, 112, 42, 5); line(px - 56, py - 22, px, py - 6); line(px, py - 6, px + 56, py - 22); say(m.o.k === 'i' ? m.o.p + 1 + ' に「' + m.o.c + '」' : m.o.p + 1 + ' を消す', px, py + 14, INK, 14, CENTER, true); }
  let yy = y + h * 0.76; noStroke(); fill(...(!quiet ? KAMI : same ? MORI : AKA)); rect(x + 24, yy - 24, w - 48, 40, 8); say(!quiet ? '手紙がとどく途中…' : same ? '○ 同じ文' : '× 食い違った', x + w / 2, yy + 3, quiet ? KAMI : INK, 18, CENTER, true); say('届くまで ' + fmtN(delay08, 1) + ' 秒', x + w / 2, yy + 42, INK, 14, CENTER); say('これまでの食い違い ' + split08 + ' 回', x + w / 2, yy + 64, DIMC, 13, CENTER);
}
function drawDiamond08(x, y, w, h) {     // 同時に起きた 2 つの操作の、2 つの順番
  sheet(x, y, w, h, 'どちらの順でも、同じ所に着くか（上：はなが先、下：そらが先）', HIMA); if (!story08) { say('2 人が 1 つずつ書くと、ここに道の図が出る', x + 20, y + h / 2, DIMC, 14); return; } let { base, a, b } = story08, b1 = way08 ? fit08(b, a) : b, a1 = way08 ? fit08(a, b) : a, sa = do08(base, a), sb = do08(base, b), ea = do08(sa, b1), eb = do08(sb, a1), cy = y + h * 0.56, dy = h * 0.27, X = [x + 14, x + w * 0.35, x + w * 0.68], bw = w * 0.3;
  let bx = (s, px, py, bad) => { noStroke(); fill(...(bad ? [250, 214, 204] : [244, 238, 226])); rect(px, py - 17, bw, 34, 6); say(s, px + bw / 2, py + 6, INK, Math.min(17, (bw - 12) / Math.max(1, s.length)), CENTER); }; stroke(...LINEC); arrowTo(X[0] + bw * 0.6, cy - 18, X[1], cy - dy + 2, COL08[0], 3); arrowTo(X[0] + bw * 0.6, cy + 18, X[1], cy + dy - 2, COL08[1], 3); arrowTo(X[1] + bw, cy - dy, X[2], cy - dy, COL08[1], 3); arrowTo(X[1] + bw, cy + dy, X[2], cy + dy, COL08[0], 3);
  bx(base, X[0], cy); bx(sa, X[1], cy - dy); bx(sb, X[1], cy + dy); bx(ea, X[2], cy - dy, ea !== eb); bx(eb, X[2], cy + dy, ea !== eb); say(say08(a), X[1] + bw / 2, cy - dy + 34, mixCol(CORAL, INK, 0.45), 12, CENTER); say(say08(b), X[1] + bw / 2, cy + dy - 24, mixCol(SORA, INK, 0.3), 12, CENTER); say((way08 ? '直して ' : '') + say08(b1), X[2] + bw / 2, cy - dy + 34, mixCol(SORA, INK, 0.3), 12, CENTER); say((way08 ? '直して ' : '') + say08(a1), X[2] + bw / 2, cy + dy - 24, mixCol(CORAL, INK, 0.45), 12, CENTER); say(ea === eb ? '同じ' : 'ちがう', X[2] + bw / 2, cy + 6, ea === eb ? OKC : BADC, 17, CENTER, true);
}
function drawWhy08(x, y, w, h) {
  let r = tries08(); sheet(x, y, w, h, '200 回の種つきの試しで、食い違った回数', MORI); WAY08.forEach((s, k) => { let yy = y + 48 + k * 40; say(s, x + 18, yy + 4, k === way08 ? AKA : INK, 13, LEFT, k === way08); hbar(x + 18, yy + 11, w - 110, 11, r[k] / 200, k === 2 ? MORI : CORAL); say(r[k] + ' 回', x + w - 18, yy + 20, r[k] ? BADC : OKC, 15, RIGHT, true); }); sayBox(['場所の数が、もう古い。相手の画面では、別の字をさしている。', '1 つずつなら合う。でも、続けて 2 つ来ると、待っている自分の操作も古くなっていて、ずれる。', '来た操作と、待っている自分の操作を、たがいに合わせて直す。'][way08], x + 18, y + 188, w - 36, INK, 14);
}
let try08 = null; function tries08() { return try08 || (try08 = [0, 1, 2].map((k) => rangeN(200).filter((i) => { let P = play08(9000 + i, k, 24); return P[0].s !== P[1].s; }).length)); }
function way08to(k) { way08 = k; autoOn = false; seed08++; clear08(); split08 = 0; }
function mousePressed() { let c = chipHit(); if (c >= 0) way08to(c); return false; }
function keyPressed() {
  if (commonKey('operational-transform', restart08)) return false; if (key >= '1' && key <= '3') way08to(+key - 1); else if (key === 'n' || key === 'N') { autoOn = false; if (mail08.length < 8) both08(); } else if (key === RIGHT_ARROW) { autoOn = false; delay08 = Math.min(4, delay08 + 0.4); } else if (key === LEFT_ARROW) { autoOn = false; delay08 = Math.max(0.4, delay08 - 0.4); } else if (key === ' ') { autoOn = false; busy08 = !busy08; } return false;
}

// やってみよう
// 1. 1 の方法で、食い違わないのはどんなとき？（場所のはなれ方を見よう）
// 2. N を続けて何度も押すと、2 の方法はいつ食い違う？
// 3. 2 人が同じ場所に字を入れたら、どちらの字が左に来る？ そう決めないと何が起きる？
// 4. ★ fit08 の「a.p === b.p && a.s < b.s」を「a.p === b.p」だけにすると、自己テストはどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ops = (s, w, c) => rangeN(s.length + 1).map((p) => ({ k: 'i', p, c, s: w })).concat(rangeN(s.length).map((p) => ({ k: 'd', p, s: w }))), good = true, naive = 0, ties = 0, n = 0;
  for (let s of ['', 'あ', 'あい', 'あいう', 'あいうえ']) for (let a of ops(s, 0, 'X')) for (let b of ops(s, 1, 'Y')) { n++; if (a.p === b.p) ties++; if (do08(do08(s, a), fit08(b, a)) !== do08(do08(s, b), fit08(a, b))) good = false; if (do08(do08(s, a), b) !== do08(do08(s, b), a)) naive++; } check('同時の 2 つの操作は、どちらを先にしても同じ文になる（4 字までの全部の組。同じ場所も含む）', good && n === 165 && ties > 20); check('そのまま使うと、半分より多くの組で食い違う', naive > n / 2);
  let r = tries08(); check('手紙がばらばらにとどく 200 回の試し：両方を直せば、食い違いは 0', r[2] === 0); check('来た操作だけ直すと、食い違いが残る。そのままだと、もっと多い', r[1] > 0 && r[0] > r[1]);
  let keep = true; for (let i = 0; i < 60; i++) { rngPush(400 + i); let P = [site08(0, 'あいう'), site08(1, 'あいう')], A = [], B = []; for (let k = 0; k < 3; k++) { A.push(write08(P[0], { k: 'i', p: rndInt(P[0].s.length + 1), c: 'XYZ'[k], s: 0 })); B.push(write08(P[1], { k: 'i', p: rndInt(P[1].s.length + 1), c: 'PQR'[k], s: 1 })); } B.forEach((m) => read08(P[0], m, 2)); A.forEach((m) => read08(P[1], m, 2)); rngPop(); if (P[0].s !== P[1].s || [...P[0].s].sort().join('') !== [...'あいうXYZPQR'].sort().join('')) keep = false; } check('3 つずつ続けて入れても、2 人の字は 1 つも消えない', keep);
  let far = 0; for (let s of ['あい', 'あいう']) for (let a of ops(s, 0, 'X')) for (let b of ops(s, 1, 'Y')) for (let c of ops(s, 2, 'Z')) { let S = do08(do08(s, a), fit08(b, a)); if (do08(S, fit08(fit08(c, a), fit08(b, a))) !== do08(S, fit08(fit08(c, b), fit08(a, b)))) far++; } check('3 人めの操作は、直す順番で答えが変わる組がある（だから、この道具は 2 人用）', far > 0); let q = site08(0, 'あ'); read08(q, { o: { k: 'd', p: 0, s: 1 }, n: 0, seen: 0 }, 2); check('同じ字を 2 人が消しても、1 回だけ消える', q.s === '' && fit08({ k: 'd', p: 2, s: 0 }, { k: 'd', p: 2, s: 1 }).k === 'n'); reportSelfTest();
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
