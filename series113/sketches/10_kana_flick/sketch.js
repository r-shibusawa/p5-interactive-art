// ============================================
// 10 かなを入れる ─ 12 のキーで五十音。1 めくり入力（フリック）：押して、い段は左・う段は上・え段は右・お段は下へはじく。2 何度も押す入力：「お」は 5 回押す。
// 1 文字あたりの動きの数を KSPC（keystrokes per character）という。めくりはいつも 1 に近く、何度も押す入力は、段と、同じキーが続くかで変わる。
// 右下は、かなを漢字に変えるときの候補の順番。よく使う順に並べると、候補を送る回数がいちばん少ない。時間と使う回数は、この教材で決めた模型。
// 1・2 入れ方　← → 文　Z 候補の順番　N 別の使い方　キーを押す・はじく 自分で入れる　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const KEYS10 = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や　ゆ　よ', 'らりるれろ', '*', 'わをんー', '、。？！'];   // 真ん中・左・上・右・下 の順
const TAP10 = 0.2, FLICK10 = 0.27, MOVE10 = 0.13;     // ★ 1 回押す・はじく・別のキーへ移る時間（秒）。この教材で決めた数
const TEXT10 = ['きょうはいいてんき', 'ねこがにわであそぶ', 'でんしゃがとおる', 'がっこうのさくら', 'おおきなあおいそら', 'ぴかぴかのガラス'.replace('ガラス', 'がらす'), 'よるのほしをみる'];
const MARKS10 = [['かきくけこさしすせそたちつてとはひふへほ', 'がぎぐげござじずぜぞだぢづでどばびぶべぼ', 1], ['はひふへほ', 'ぱぴぷぺぽ', 2], ['あいうえおつやゆよ', 'ぁぃぅぇぉっゃゅょ', 1]];   // [もと, 変わったあと, 小さなキー（゛゜小）を押す回数]
const CAND10 = [['こうえん', ['講演', '公園', '公演', '後援', '好演'], [5, 12, 3, 2, 1]], ['きかい', ['器械', '機会', '奇怪', '機械', '棋界'], [1, 8, 1, 11, 1]], ['かんじ', ['幹事', '漢字', '感じ', '監事', '莞爾'], [2, 7, 13, 1, 1]]];   // ★ 最後の数 = 使う割合（合成）
const ORD10 = ['決まった順', '最近使った順', 'よく使う順'], OCOL10 = [SKYB, PLUM, COPPER];
let way10 = 0, text10 = 0, ord10 = 2, seed10 = 1, ops10 = [], done10 = 0, ph10 = 0, press10 = null, own10 = [], hold10 = null, geo10 = null, sim10 = null, tm10 = 0, ownT10 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart10(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { way10 = 0; text10 = 0; ord10 = 2; seed10 = 1; tm10 = 0; own10 = []; hold10 = null; sim10 = CAND10.map((_, k) => pickSim10(k, 1, 200)); load10(); }
function load10() { ops10 = encode10(TEXT10[text10], way10); done10 = 0; ph10 = 0; }
// ---- かな → 動きの列。動き = { k: キー番号, d: はじく向き（0〜4）} か { k: 9 }（゛゜小）か { k: '>' }（同じキーが続くときの「送り」）
function split10(ch) { for (let [a, b, n] of MARKS10) { let i = b.indexOf(ch); if (i >= 0) return [a[i], ch === 'づ' ? 2 : n]; } return [ch, 0]; }
function encode10(s, way) {
  let out = [], last = null; for (let ch of s) { let [b, m] = split10(ch), k = KEYS10.findIndex((r) => r !== '*' && r.includes(b)), i = KEYS10[k].indexOf(b); if (way === 0) out.push({ k, d: i }); else { if (last === k) out.push({ k: '>', d: 0 }); let turn = k === 7 ? [0, 0, 1, 1, 2][i] : i; for (let t = 0; t <= turn; t++) out.push({ k, d: 0 }); } for (let t = 0; t < m; t++) out.push({ k: 9, d: 0 }); last = m ? 9 : k; } return out;
}
function mark10(ch) {                    // ゛゜小 のキー：か→が→か、は→ば→ぱ→は、つ→っ→づ→つ、や→ゃ→や
  let ring = ch === 'つ' || ch === 'っ' || ch === 'づ' ? 'つっづ' : null; if (!ring) for (let i = 0; i < 5; i++) { let r = 'はひふへほ'[i] + 'ばびぶべぼ'[i] + 'ぱぴぷぺぽ'[i]; if (r.includes(ch)) ring = r; } if (!ring) for (let [a, b] of MARKS10) { let i = Math.max(a.indexOf(ch), b.indexOf(ch)); if (i >= 0) ring = a[i] + b[i]; } return ring ? ring[(ring.indexOf(ch) + 1) % ring.length] : ch;
}
function decode10(ops, way) {            // 動きの列 → 文字（本物の入力機のように、1 つずつ受けとる）
  let s = [], last = null, n = 0; for (let o of ops) { if (o.k === '>') { last = null; continue; } if (o.k === 9) { if (s.length) s.push(mark10(s.pop())); last = null; continue; } let r = KEYS10[o.k].replace(/　/g, way ? '' : '　'); if (way === 0) { if (r[o.d] && r[o.d] !== '　') s.push(r[o.d]); } else if (last === o.k) { n = (n + 1) % r.length; s[s.length - 1] = r[n]; } else { n = 0; s.push(r[0]); } last = o.k; } return s.join('');
}
function time10(ops) { let t = 0, last = null; for (let o of ops) { t += (o.d ? FLICK10 : TAP10) + (last !== null && last !== o.k ? MOVE10 : 0); last = o.k; } return t; }
function kspc10(way) { let a = 0, b = 0, t = 0; for (let s of TEXT10) { let o = encode10(s, way); a += o.length; b += s.length; t += time10(o); } return { k: a / b, t: t / b }; }
// ---- 候補の順番：3 つの並べ方で、えらぶまでに送った回数を合成の利用者で数える
function pickSim10(k, seed, n) {
  rngPush(1010 + seed * 10 + k); let w = CAND10[k][2], tot = sumOf(w), rec = [0, 1, 2, 3, 4], cnt = w.map(() => 0), acc = [0, 0, 0], cv = [[], [], []]; for (let i = 0; i < n; i++) { let r = rnd() * tot, c = 0; while ((r -= w[c]) >= 0) c++; let fr = [0, 1, 2, 3, 4].sort((a, b) => cnt[b] - cnt[a] || a - b), pos = [c, rec.indexOf(c), fr.indexOf(c)]; pos.forEach((p, j) => { acc[j] += p + 1; cv[j].push(acc[j] / (i + 1)); }); rec = [c].concat(rec.filter((v) => v !== c)); cnt[c]++; } rngPop();
  return { cv, cnt, rec, fr: [0, 1, 2, 3, 4].sort((a, b) => cnt[b] - cnt[a] || a - b) };
}
function mean10(order, w) { let t = sumOf(w); return order.reduce((s, c, i) => s + ((i + 1) * w[c]) / t, 0); }   // 並び order のとき、えらぶ候補の平均の番号

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; tm10 += dt; if (autoOn) { ph10 -= dt; if (ph10 <= 0) { if (done10 < ops10.length) { let o = ops10[done10++], prev = done10 > 1 ? ops10[done10 - 2].k : null; ph10 = (o.d ? FLICK10 : TAP10) + (prev !== null && prev !== o.k ? MOVE10 : 0); press10 = { o, at: tm10, len: ph10 }; } else if (ph10 < -1.6) { if (way10 === 0) way10 = 1; else { way10 = 0; text10 = (text10 + 1) % TEXT10.length; } load10(); } } }
  let ops = autoOn ? ops10.slice(0, done10) : own10, txt = decode10(ops, way10), cd = text10 % 3, x = 40, y = 90, w = width * 0.6, h = height - 138, pw = Math.min(w * 0.58, (h - 40) * 0.72), px = x + 30, py = y + 20, ph = h - 40, u = Math.min((pw - 30) / 4, (ph - 150) / 4), kx = px + (pw - 4 * u) / 2, ky = py + ph - 4 * u - 18; geo10 = { u, kx, ky };
  milkBg(); hudTitle('かなを入れる', '1・2 入れ方　← → 文　Z 候補の順番　N 別の使い方　キーを押す・はじく 自分で入れる　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    noStroke(); fill(4, 26, 32); rect(px, py, pw, ph, 28); fill(226, 242, 238); rect(px + 12, py + 14, pw - 24, ky - py - 28, 14); say(autoOn ? 'お手本：' + TEXT10[text10] : '自分で入れる', px + 26, py + 40, DIMC, 14); say(txt.slice(-11) + (Math.floor(tm10 * 1.5) % 2 ? '|' : ''), px + 26, py + 82, INK, 27);
    let act = !autoOn ? hold10 : press10 && tm10 - press10.at < press10.len * 0.8 ? press10 : null, K = (k) => (k === '>' ? [kx + 3.5 * u, ky + 1.5 * u] : [kx + ((k % 3) + 0.5) * u, ky + (Math.floor(k / 3) + 0.5) * u]);
    KEYS10.forEach((r, k) => { let q = K(k), on = act && act.o.k === k ? 1 : 0; glassKey(q[0] - u / 2 + 4, q[1] - u / 2 + 4, u - 8, u - 8, on, 12); if (k === 9) say('゛゜小', q[0], q[1] + 6, INK, u * 0.24, CENTER); else { say(r[0], q[0], q[1] + u * 0.12, INK, u * 0.34, CENTER); if (way10 === 0) [[1, -0.33, 0.04], [2, 0, -0.26], [3, 0.33, 0.04], [4, 0, 0.42]].forEach(([d, a, b]) => { if (r[d] && r[d] !== '　') say(r[d], q[0] + a * u, q[1] + b * u, TEAL, Math.max(12, u * 0.17), CENTER); }); else say(r.replace(/　/g, '').length + ' 回まで', q[0], q[1] + u * 0.36, TEAL, 12, CENTER); } });
    [['消す', 0], ['送り', 1]].forEach(([s, r]) => { let on = act && act.o.k === '>' && r === 1 ? 1 : 0; glassKey(kx + 3 * u + 4, ky + r * u + 4, u - 8, u - 8, on, 12); say(s, kx + 3.5 * u, ky + (r + 0.5) * u + 6, INK, u * 0.24, CENTER); });
    if (act) { let q = K(act.o.k), d = act.o.d, D = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]][d], s = autoOn ? smooth01((tm10 - act.at) / (act.len * 0.5)) : 1; if (way10 === 0 && act.o.k !== 9 && act.o.k !== '>') { let r = KEYS10[act.o.k]; [[1, -1, 0], [2, 0, -1], [3, 1, 0], [4, 0, 1]].forEach(([i, a, b]) => { if (!r[i] || r[i] === '　') return; glassKey(q[0] + a * u * 0.82 - u * 0.32, q[1] + b * u * 0.82 - u * 0.32, u * 0.64, u * 0.64, i === d ? 1 : 0, 10); say(r[i], q[0] + a * u * 0.82, q[1] + b * u * 0.82 + u * 0.11, INK, u * 0.3, CENTER); }); } fingerAt(q[0] + D[0] * u * 0.7 * s + 6, q[1] + D[1] * u * 0.7 * s + 16, true, 1.2); }
    // ---- 右：動きの記録と、候補
    let tx = px + pw + 26, tw = x + w - tx - 20; say(way10 ? '2 何度も押す入力' : '1 めくり入力', tx, y + 48, LEMON, 18); say('文字 ' + txt.length + '　動き ' + ops.length, tx, y + 78, PALE, 15); say('KSPC = ' + (txt.length ? fmtN(ops.length / txt.length, 2) : '…'), tx, y + 106, LEMON, 20); say(autoOn ? '模型の時間 ' + fmtN(time10(ops), 1) + ' 秒' : 'あなたの記録（保存しない）', tx, y + 132, PALE, 13.5);
    let mk = ops.slice(-Math.floor(tw / 17)); mk.forEach((o, i) => { let bx = tx + i * 17, by = y + 160; noStroke(); fill(...(o.k === 9 ? [244, 160, 108] : o.k === '>' ? [190, 160, 214] : LEMON), 230); if (o.d) { let a = [0, Math.PI, -Math.PI / 2, 0, Math.PI / 2][o.d]; push(); translate(bx + 6, by); rotate(a); triangle(7, 0, -5, -6, -5, 6); pop(); } else ellipse(bx + 6, by, 11, 11); }); say('● 押す　▶ はじく', tx, y + 190, PALE, 12.5);
    let C = CAND10[cd], S = sim10[cd], list = [[0, 1, 2, 3, 4], S.rec, S.fr][ord10], cy = y + 250; say('「' + C[0] + '」の候補', tx, cy, PALE, 15); say('（' + ORD10[ord10] + '）', tx, cy + 22, LEMON, 14); list.forEach((c, i) => { let by = cy + 38 + i * 46; glassKey(tx, by, tw, 40, i === 0 ? 0.9 : 0, 9); say(i + 1 + '　' + C[1][c], tx + 12, by + 27, INK, 18); noStroke(); fill(...TEAL); rect(tx + tw - 12 - (tw * 0.34 * C[2][c]) / 13, by + 15, (tw * 0.34 * C[2][c]) / 13, 10, 3); }); say('棒 = 使う割合', tx, cy + 288, PALE, 12.5);
  });
  let rx = x + w + 46, rw = width - rx - 40, A = [kspc10(0), kspc10(1)]; say('7 つの文ぜんぶで（計算）', rx, 114, INK, 14.5); ['1 めくり', '2 何度も押す'].forEach((s, i) => { let yy = 144 + i * 72; say(s, rx, yy, i === way10 ? COPPER : INK, 15); say('KSPC ' + fmtN(A[i].k, 2), rx + 100, yy, DIMC, 13.5); hbar(rx + 190, yy - 10, rw - 190, 10, A[i].k / 4, i ? PLUM : COPPER); say('1 文字 ' + fmtN(A[i].t, 2) + ' 秒', rx + 100, yy + 26, DIMC, 13.5); hbar(rx + 210, yy + 16, rw - 210, 10, A[i].t / 1.2, i ? PLUM : COPPER); }); say('動きが多くても、1 回が短ければ速いこともある。', rx, 292, DIMC, 13); say('数えるだけでは、時間は決まらない。', rx, 311, DIMC, 13);
  let g = { x: rx + 34, y: 366, w: rw - 40, h: Math.max(90, height * 0.24), x0: 0, x1: 200, y0: 1, y1: 4 }, S = sim10[cd]; plotAxes(g, '変換した回数', '「' + CAND10[cd][0] + '」：えらんだ候補の番号の平均', [0, 100, 200], [1, 2, 3, 4]); S.cv.forEach((c, i) => drawCurve(g, c, OCOL10[i], i === ord10 ? 4 : 2.5)); let best = mean10([0, 1, 2, 3, 4].sort((a, b) => CAND10[cd][2][b] - CAND10[cd][2][a]), CAND10[cd][2]); stroke(...OKC); strokeWeight(2); drawingContext.setLineDash([5, 5]); line(g.x, gY(g, best), g.x + g.w, gY(g, best)); drawingContext.setLineDash([]); say('いちばん小さい値 ' + fmtN(best, 2), g.x + 8, gY(g, best) + 18, OKC, 12.5);
  legend(rx, g.y + g.h + 56, ORD10.map((s, i) => [OCOL10[i], s + '　' + fmtN(S.cv[i][199], 2)])); autoBadge(); drawSelfTest();
}
function hit10() { let g = geo10, c = Math.floor((mouseX - g.kx) / g.u), r = Math.floor((mouseY - g.ky) / g.u); if (c < 0 || c > 3 || r < 0 || r > 3) return null; return c === 3 ? [null, null, null, null].map((_, i) => ['消', '>'][i])[r] || null : r * 3 + c; }
function mousePressed() { let k = geo10 && hit10(); if (k === null || k === undefined) return false; if (autoOn) { autoOn = false; own10 = []; } if (k === '消') { own10.pop(); return false; } hold10 = { o: { k, d: 0 }, x: mouseX, y: mouseY }; return false; }
function mouseDragged() { if (hold10 && way10 === 0 && hold10.o.k !== 9 && hold10.o.k !== '>') { let dx = mouseX - hold10.x, dy = mouseY - hold10.y; hold10.o.d = Math.hypot(dx, dy) < 18 ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 3) : dy < 0 ? 2 : 4; } return false; }
function mouseReleased() { if (hold10) { own10.push(hold10.o); if (own10.length > 80) own10.shift(); hold10 = null; } return false; }
function keyPressed() {
  if (commonKey('kana-flick', restart10)) { if (autoOn) load10(); else own10 = []; return false; }
  if (key === '1' || key === '2') { way10 = +key - 1; load10(); own10 = []; } else if (key === LEFT_ARROW || key === RIGHT_ARROW) { text10 = (text10 + (key === LEFT_ARROW ? TEXT10.length - 1 : 1)) % TEXT10.length; load10(); } else if (key === 'z' || key === 'Z') ord10 = (ord10 + 1) % 3; else if (key === 'n' || key === 'N') { seed10++; sim10 = CAND10.map((_, k) => pickSim10(k, seed10, 200)); } return false;
}

// やってみよう
// 1. キーを押して、左・上・右・下へはじいてみよう。「あおいそら」を 1 と 2 の両方で入れると、動きは何回ずつ？
// 2. 2 では「おおきな」の「おお」に、なぜ「送り」がいる？ めくり入力では？
// 3. Z で候補の順番を変えよう。「最近使った順」が得なのは、どんな使い方のとき？
// 4. ★ FLICK10 を大きくする（はじくのが苦手な人・手袋）と、どちらの入れ方が速い？ 全部の人に 1 つの入れ方でよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let all = KEYS10.filter((r) => r !== '*').join('').replace(/　/g, '') + MARKS10.map((m) => m[1]).join(''), uniq = [...new Set(all.split(''))]; check('どのかなも（' + uniq.length + ' 字）、2 つの入れ方で入れて、もとの字にもどる', uniq.length > 70 && uniq.every((c) => decode10(encode10(c, 0), 0) === c && decode10(encode10(c, 1), 1) === c)); check('7 つの文も、そのままもどる', TEXT10.every((s) => decode10(encode10(s, 0), 0) === s && decode10(encode10(s, 1), 1) === s));
  let plain = 'あおいそら', n = (s, w) => encode10(s, w).length; check('゛゜小 のない文では、めくり入力の KSPC はちょうど 1。が は 2、ぱ は 3 回', n(plain, 0) === plain.length && n('が', 0) === 2 && n('ぱ', 0) === 3); check('何度も押す入力は、あ 1 回・お 5 回・「おお」は送りを入れて 11 回', n('あ', 1) === 1 && n('お', 1) === 5 && n('おお', 1) === 11); check('どの字でも、めくり入力の動きの数は、何度も押す入力より多くならない', uniq.every((c) => n(c, 0) <= n(c, 1)) && kspc10(0).k < kspc10(1).k);
  let perm = (a) => (a.length < 2 ? [a] : a.flatMap((v, i) => perm(a.filter((_, j) => j !== i)).map((q) => [v].concat(q)))), P = perm([0, 1, 2, 3, 4]); check('候補の並べ方 120 通りを全部調べても、「よく使う順」の平均の番号が最小', P.length === 120 && CAND10.every((c) => { let best = [0, 1, 2, 3, 4].sort((a, b) => c[2][b] - c[2][a]), m = mean10(best, c[2]); return P.every((q) => mean10(q, c[2]) >= m - 1e-12); }));
  check('使ううちに、数えて並べる方法は、最小の値に近づく（1000 回で +0.25 以内。3 つのことばとも）', [0, 1, 2].every((k) => { let w = CAND10[k][2], m = mean10([0, 1, 2, 3, 4].sort((a, b) => w[b] - w[a]), w), e = pickSim10(k, 4, 1000).cv; return e[2][999] - m < 0.25 && e[2][999] > m - 0.25 && e[2][999] <= e[0][999]; })); reportSelfTest();
}

// ==================================================
// ここから下は「入力の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 小さな道具
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function argMin(a) { return argMax(a.map((v) => -v)); }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }   // 2 色のあいだ
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function smooth01(u) { u = clampv(u, 0, 1); return u * u * (3 - 2 * u); }        // なめらかに 0 → 1
function milkBg() {                      // 乳白のガラスの机
  background(...MILK); let c = drawingContext, g = c.createLinearGradient(0, 0, width, height); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(232,242,239,0.2)'); g.addColorStop(1, 'rgba(176,204,200,0.55)');
  c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  noStroke(); fill(...COPPER); rect(0, 20, 12, 26); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 41);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 65, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 12 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
// ---- 絵の道具：基板・指・矢印
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function softDot(x, y, r, col, a) { let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }   // ふちのぼけた光
function boardBox(x, y, w, h, f) {       // 基板（銅の配線と、はんだの点）。f = その上に描く絵
  let c = drawingContext; clipBox(x, y, w, h, 16, () => {
    let g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgb(16,76,82)'); g.addColorStop(1, 'rgb(6,40,48)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(206,132,82,0.17)'; c.lineWidth = 3; c.lineJoin = 'round'; let e = 26;
    for (let i = 0; i < 9; i++) { let a = x + w * ((i * 0.618 + 0.05) % 1), b = y + h * ((i * 0.382 + 0.12) % 1), d = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x - 5, b); c.lineTo(a, b); c.lineTo(a + e * 1.5, b + d * e * 1.5); c.lineTo(a + e * 1.5, d > 0 ? y + h + 5 : y - 5); c.stroke(); c.beginPath(); c.arc(a, b, 6, 0, 7); c.fillStyle = 'rgba(206,132,82,0.24)'; c.fill(); }
    if (f) f();
  });
  noFill(); stroke(...LINEC); strokeWeight(1.5); rect(x, y, w, h, 16);
}
function glassKey(x, y, w, h, on, r) {   // ガラスのボタン（on = 光り方 0〜1）
  if (on > 0.02) { let c = drawingContext; c.save(); c.shadowColor = css(LEMON, 0.9 * on); c.shadowBlur = 18 * on; noStroke(); fill(...LEMON, 255 * on); rect(x, y, w, h, r || 9); c.restore(); }
  noStroke(); fill(...mixCol([206, 228, 224], LEMON, on || 0), 236); rect(x, y, w, h, r || 9); fill(255, 255, 255, 110); rect(x + 3, y + 3, w - 6, Math.max(2, h * 0.3), (r || 9) - 2);
}
function fingerAt(x, y, down, s) {       // ガラスごしに見る指先（down = 押している）
  s = s || 1; if (down) { softDot(x, y, 46 * s, LEMON, 0.75); noFill(); stroke(...LEMON); strokeWeight(2.5); ellipse(x, y, 42 * s, 42 * s); }
  noStroke(); fill(0, 20, 24, 60); ellipse(x + 3, y + (down ? 2 : 8), 28 * s, 30 * s); fill(238, 196, 160, down ? 245 : 190); ellipse(x, y, 27 * s, 30 * s); fill(255, 236, 220, 170); ellipse(x, y - 5 * s, 15 * s, 13 * s);
}
function arrowCur(x, y, s, col) {        // 矢印のカーソル（先が (x, y)）
  let p = [[0, 0], [0, 17], [4, 13.4], [7, 19.6], [9.8, 18.3], [6.9, 12.3], [12.3, 12]]; stroke(...INK); strokeWeight(1.6); fill(...(col || [255, 255, 255])); beginShape(); for (let q of p) vertex(x + q[0] * s, y + q[1] * s); endShape(CLOSE);
}
function inBox(px, py, x, y, w, h) { return px >= x && px <= x + w && py >= y && py <= y + h; }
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
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h, 6);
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
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 40, height - 14, autoOn ? COPPER : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? 30 : x, y === undefined ? height - 14 : y); }
