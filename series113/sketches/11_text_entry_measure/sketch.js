// ============================================
// 11 速さと誤りをはかる ─ お手本の文と、打った文をくらべる。速さは WPM（1 語 = 5 文字と数える約束）。誤りは「最小の編集距離」（入れる・消す・置きかえる の最小の回数）。
// WPM =（打った文字数 − 1）÷ 秒 × 60 ÷ 5。はじめの 1 文字を打った時から時間をはかるので、1 を引く。
// 直した誤りは、できた文には残らない。だから「残った誤り」と「直した誤り」を分けて数える。打つ人は合成で、誤り方はこの教材で決めた模型。
// 1〜3 打ち方　← → 誤りやすさ　↑ ↓ 気づいて直す割合　N 次の文　キーを押す 自分で打つ　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（電子部品とガラス：深い青緑の基板、銅の線、乳白のガラス、レモン色の信号）
const MILK = [226, 237, 234], PALE = [222, 240, 236];                    // 背景（乳白のガラス）、暗い所の文字
const INK = [14, 50, 58], BOARD = [10, 56, 62];                          // 文字、基板
const TEAL = [16, 108, 114], COPPER = [184, 92, 44], LEMON = [240, 214, 66], PLUM = [126, 82, 140], SKYB = [56, 122, 178], OKC = [16, 116, 78], BADC = [192, 40, 46];
const DIMC = [76, 100, 104], PANEL = [247, 252, 250], LINEC = [184, 207, 203];

const TYPE11 = [['ゆっくり', 0.34, 0.03, 0.9], ['急いで、直す', 0.17, 0.12, 0.85], ['急いで、直さない', 0.17, 0.12, 0]];   // ★ [打ち方, 1 文字の時間（秒）, 誤る割合, 気づいて直す割合]
const TCOL11 = [TEAL, COPPER, PLUM], TEXT11 = ['neko to sakana', 'umi no hoshi', 'haru no asahi', 'yama no michi', 'kaze to kumo', 'ringo to pan', 'natsu no yume'];
let way11 = 1, err11 = 0.12, fix11 = 0.85, seed11 = 1, line11 = 0, run11 = null, clock11 = 0, own11 = null, dots11 = [], geo11 = null, mat11 = null, key11 = '';

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); dots11 = TYPE11.map((q) => { let r = []; for (let s = 0; s < 14; s++) r.push(measure11(type11(TEXT11[s % 7], q[1], q[2], q[3], 100 + s), TEXT11[s % 7])); return r; }); restart11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart11() { way11 = 1; seed11 = 1; line11 = 0; own11 = null; preset11(1); }
function preset11(k) { way11 = k; err11 = TYPE11[k][2]; fix11 = TYPE11[k][3]; begin11(); }
function begin11() { clock11 = -0.6; run11 = type11(TEXT11[line11], TYPE11[way11][1], err11, fix11, seed11 * 10 + line11); }
// ---- 合成の打つ人 → [文字 か '<'（1 つ消す）, 時刻] の列
function type11(P, pace, err, fix, seed) {
  rngPush(1100 + seed); let out = [], t = 0, add = (c) => { out.push([c, t]); t += pace * Math.exp(0.25 * randn()); }, side = (c) => { let q = c === ' ' ? [5, 3.5] : QPOS[c], n = QCH.filter((k) => k !== c && Math.hypot(QPOS[k][0] - q[0], QPOS[k][1] - q[1]) < 1.3); return n[rndInt(n.length)] || 'n'; };
  for (let c of P) { if (rnd() < err) { let r = rnd(), see = rnd() < fix; if (r < 0.6) { add(side(c)); if (see) { add('<'); add(c); } } else if (r < 0.8) { add(side(c)); if (see) add('<'); add(c); } } else add(c); } rngPop(); return out;   // 60 % 打ちちがい、20 % よけいな字、20 % 打ちぬけ（打ちぬけには気づかない）
}
function result11(ev) { let s = ''; for (let e of ev) s = e[0] === '<' ? s.slice(0, -1) : s + e[0]; return s; }
function edit11(a, b) { let d = []; for (let i = 0; i <= a.length; i++) { d.push([i]); for (let j = 1; j <= b.length; j++) d[i].push(i === 0 ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); } return d; }   // 編集距離の表（右下が答え）
function align11(a, b, d) { let i = a.length, j = b.length, out = []; while (i || j) { if (i && j && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { out.push([a[i - 1], b[j - 1], a[i - 1] === b[j - 1] ? 'ok' : 'sub', i, j]); i--; j--; } else if (j && d[i][j] === d[i][j - 1] + 1) { out.push(['', b[j - 1], 'ins', i, j]); j--; } else { out.push([a[i - 1], '', 'del', i, j]); i--; } } return out.reverse(); }   // 最小の直し方の 1 つ
function measure11(ev, P) {              // INF = 残った誤り、IF = 消した文字の数、C = 正しく残った文字
  let T = result11(ev), INF = edit11(P, T)[P.length][T.length], IF = ev.filter((e) => e[0] === '<').length, C = Math.max(P.length, T.length) - INF, S = ev.length > 1 ? ev[ev.length - 1][1] - ev[0][1] : 0, tot = Math.max(1, C + INF + IF); return { T, INF, IF, C, S, wpm: S > 0 && T.length > 1 ? (((T.length - 1) / S) * 60) / 5 : 0, msd: P.length || T.length ? INF / Math.max(P.length, T.length) : 0, left: INF / tot, fixed: IF / tot };
}

function draw() {
  let dt = Math.min(deltaTime, 100) / 1000; clock11 += dt; let P = TEXT11[line11], ev = autoOn || !own11 ? run11.filter((e) => e[1] <= clock11) : own11.ev; if (autoOn && clock11 > run11[run11.length - 1][1] + 3) { line11 = (line11 + 1) % TEXT11.length; seed11++; preset11((way11 + 1) % 3); ev = []; }
  let M = measure11(ev, P), x = 40, y = 90, w = width * 0.6, h = height - 138, k0 = P + '|' + M.T; if (k0 !== key11) { key11 = k0; let d = edit11(P, M.T); mat11 = { d, al: align11(P, M.T, d) }; } let u = Math.min((w - 60) / 10, (h * 0.42) / 4), kx = x + (w - 10 * u) / 2, ky = y + h - 4 * u - 12; geo11 = { u, kx, ky };
  milkBg(); hudTitle('速さと誤りをはかる', '1〜3 打ち方　← → 誤りやすさ　↑ ↓ 気づいて直す割合　N 次の文　キーを押す 自分で打つ　A 自動　R はじめから　S 画像を保存');
  boardBox(x, y, w, h, () => {
    let cw = Math.min(27, (w - 150) / 22), ox = x + 112, L = mat11.al, row1 = y + 54, row2 = y + 104; [['お手本', row1], ['打った文', row2]].forEach((q) => say(q[0], x + 24, q[1] + 6, PALE, 14));
    L.forEach((q, i) => { let col = { ok: [206, 228, 224], sub: [244, 150, 96], ins: [190, 160, 214], del: [150, 186, 220] }[q[2]], bx = ox + i * cw; [[q[0], row1], [q[1], row2]].forEach(([c, ry]) => { noStroke(); fill(...col, c === '' ? 60 : 235); rect(bx, ry - 17, cw - 3, 34, 5); if (c) say(c === ' ' ? '·' : c, bx + cw / 2 - 1.5, ry + 7, INK, 19, CENTER); }); if (q[2] !== 'ok' && ev.length > 0) say({ sub: '置', ins: '入', del: '消' }[q[2]], bx + cw / 2 - 1.5, row2 + 36, LEMON, 13, CENTER); });
    say('編集距離 ' + M.INF + '（置 = 置きかえ　入 = よけいな字　消 = 打ちぬけ）', ox, row2 + 62, PALE, 13.5);
    let sy = row2 + 100; say('押したキー', x + 24, sy + 5, PALE, 14); let sh = ev.slice(-Math.floor((w - 140) / 19)); sh.forEach((e, i) => { noStroke(); let b = e[0] === '<'; fill(...(b ? BADC : [90, 150, 152]), 230); rect(ox + i * 19, sy - 12, 17, 24, 4); say(b ? '←' : e[0] === ' ' ? '·' : e[0], ox + i * 19 + 8.5, sy + 5, PALE, 14, CENTER); }); say('赤い ← = 1 字消した。できた文には残らない', ox, sy + 34, PALE, 13);
    let lit = {}, e = ev[ev.length - 1], fresh = e && (own11 && !autoOn ? clock11 - own11.at < 0.18 : clock11 - e[1] < 0.18); if (fresh && QPOS[e[0]]) lit[e[0]] = 1; drawKeys(kx, ky, u, lit); glassKey(kx + 2.5 * u, ky + 3 * u + 3, 5 * u, u - 8, fresh && e[0] === ' ' ? 1 : 0, 8); say('空白', kx + 5 * u, ky + 3.58 * u, INK, 14, CENTER); glassKey(kx + 8.6 * u, ky + 2 * u + 3, 1.4 * u - 6, u - 6, fresh && e[0] === '<' ? 1 : 0, 8); say('消す', kx + 9.28 * u, ky + 2.58 * u, INK, 14, CENTER);
    if (fresh) { let q = QPOS[e[0]] || (e[0] === ' ' ? [5, 3.5] : [9.28, 2.5]); fingerAt(kx + q[0] * u + 6, ky + q[1] * u + 16, true, 1.1); }
  });
  let rx = x + w + 46, rw = width - rx - 40; say(autoOn || !own11 ? way11 + 1 + '  ' + TYPE11[way11][0] + '（合成）' : 'あなたの記録（保存しない）', rx, 114, COPPER, 18); say(fmtN(M.wpm, 0), rx, 164, INK, 42); say('WPM', rx + 74, 164, DIMC, 16); say('（' + M.T.length + ' − 1）÷ ' + fmtN(M.S, 1) + ' 秒 × 60 ÷ 5', rx + 130, 162, DIMC, 13.5);
  [['残った誤り', M.left, BADC], ['直した誤り', M.fixed, SKYB]].forEach((q, i) => { let yy = 196 + i * 40; say(q[0], rx, yy, INK, 14); say(fmtN(q[1] * 100, 1) + ' %', rx + rw, yy, INK, 15, RIGHT); hbar(rx, yy + 8, rw, 9, q[1] / 0.5, q[2]); }); say('正しい ' + M.C + '・残った ' + M.INF + '・消した ' + M.IF + ' 文字の中での割合', rx, 276, DIMC, 13);
  let mx = rx + 24, my = 316, a = P.length + 1, b = M.T.length + 1, c = Math.min((rw - 30) / 20, (height * 0.26) / 15, 17), on = {}; mat11.al.forEach((q) => (on[q[3] + ',' + q[4]] = q[2])); say('編集距離の表（光る道 = 最小の直し方の 1 つ）', rx, my - 12, INK, 13.5); for (let i = 0; i < a; i++) for (let j = 0; j < Math.min(b, 20); j++) { let v = mat11.d[i][j], o = on[i + ',' + j]; noStroke(); fill(...(o ? (o === 'ok' ? LEMON : [244, 150, 96]) : mixCol(PANEL, TEAL, v / 16))); rect(mx + j * c, my + i * c, c - 1, c - 1, 2); } if (c > 12) { for (let i = 1; i < a; i++) say(P[i - 1] === ' ' ? '·' : P[i - 1], rx + 8, my + i * c + c - 4, DIMC, 12); }
  let g = { x: rx + 34, y: my + a * c + 44, w: rw - 40, h: Math.max(70, height - my - a * c - 44 - 74), x0: 0, x1: 100, y0: 0, y1: 0.4 }; plotAxes(g, 'WPM', '残った誤り（合成の 3 人 × 14 文）', [0, 25, 50, 75, 100], [0, 0.2, 0.4]); dots11.forEach((r, k) => r.forEach((q) => { noStroke(); fill(...TCOL11[k], 150); ellipse(gX(g, q.wpm), gY(g, q.left), 9, 9); })); if (ev.length > 3) { stroke(...INK); strokeWeight(2); fill(...LEMON); ellipse(gX(g, M.wpm), gY(g, M.left), 13, 13); } TYPE11.forEach((q, k) => say('● ' + q[0], g.x + 8, g.y + 16 + k * 16, TCOL11[k], 12.5)); autoBadge(); drawSelfTest();
}
function mousePressed() {
  let g = geo11; if (!g) return false; let p = [(mouseX - g.kx) / g.u, (mouseY - g.ky) / g.u]; if (p[0] < 0 || p[0] > 10 || p[1] < 0 || p[1] > 4) return false; if (autoOn || !own11) { autoOn = false; own11 = { ev: [], at: 0 }; } let c = p[1] >= 3 ? ' ' : p[1] > 2 && p[0] > 8.6 ? '<' : nearKey(p); if (c === '<' && !result11(own11.ev).length) return false; if (own11.ev.length > 60) return false; own11.ev.push([c, clock11]); own11.at = clock11; return false;
}
function keyPressed() {
  if (commonKey('text-entry', restart11)) { if (autoOn) { own11 = null; begin11(); } else own11 = null; return false; }
  if (key >= '1' && key <= '3') preset11(+key - 1); else if (key === LEFT_ARROW) err11 = Math.max(0, Math.round((err11 - 0.02) * 100) / 100); else if (key === RIGHT_ARROW) err11 = Math.min(0.4, Math.round((err11 + 0.02) * 100) / 100); else if (key === UP_ARROW) fix11 = Math.min(1, Math.round((fix11 + 0.1) * 100) / 100); else if (key === DOWN_ARROW) fix11 = Math.max(0, Math.round((fix11 - 0.1) * 100) / 100); else if (key === 'n' || key === 'N') { line11 = (line11 + 1) % TEXT11.length; seed11++; } else return false;
  own11 = null; autoOn = false; begin11(); return false;
}

// やってみよう
// 1. 2 と 3 をくらべよう。「直す」と WPM は下がるのに、残った誤りは？ どちらがよいかは、何で決まる？
// 2. 画面のキーを押して、お手本を打とう。わざと 1 字ぬかすと、表の光る道はどう曲がる？
// 3. 「neko」を「enko」と打つと、編集距離はいくつ？ 入れかえを 1 回と数えないのは、この数え方の約束
// 4. ★ 1 語 = 5 文字は英語の習慣からきた約束。かなや漢字の文では、何を 1 と数えるのがよい？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let D = (a, b) => edit11(a, b)[a.length][b.length], brute = (a, b) => (!a.length ? b.length : !b.length ? a.length : Math.min(brute(a.slice(1), b) + 1, brute(a, b.slice(1)) + 1, brute(a.slice(1), b.slice(1)) + (a[0] === b[0] ? 0 : 1))), rs = () => { let s = '', n = rndInt(6); for (let i = 0; i < n; i++) s += 'abc'[rndInt(3)]; return s; }; rngPush(11); let ok = true, tri = true; for (let i = 0; i < 60; i++) { let a = rs(), b = rs(), c = rs(); if (D(a, b) !== brute(a, b) || D(a, b) !== D(b, a) || (D(a, b) === 0) !== (a === b)) ok = false; if (D(a, c) > D(a, b) + D(b, c)) tri = false; } rngPop();
  check('編集距離の表は、全部の直し方をためした答えと同じで、向きを逆にしても同じ', ok); check('三角不等式：a → b → c と寄り道しても、近くはならない', tri && D('ca', 'abc') <= D('ca', 'ac') + D('ac', 'abc')); check('neko と enko は 2（となりどうしの入れかえは、1 回とは数えない）', D('neko', 'enko') === 2 && D('neko', 'nko') === 1);
  let P = TEXT11[0], al = align11(P, 'nko tt sakanna', edit11(P, 'nko tt sakanna')); check('見せている直し方の回数は、編集距離と同じで、2 つの文をちょうど読みきる', al.filter((q) => q[2] !== 'ok').length === D(P, 'nko tt sakanna') && al.map((q) => q[0]).join('') === P && al.map((q) => q[1]).join('') === 'nko tt sakanna');
  let ev = []; for (let i = 0; i < 61; i++) ev.push(['a', i]); check('61 文字を 60 秒で打つと 12 WPM。誤りがなければ、どの誤り率も 0', near(measure11(ev, 'a'.repeat(61)).wpm, 12, 1e-9) && measure11(ev, 'a'.repeat(61)).left === 0 && measure11(ev, 'a'.repeat(61)).fixed === 0);
  let R = (e, f, s) => measure11(type11(TEXT11[s % 7], 0.2, e, f, s), TEXT11[s % 7]), good = true, rg = true, a = 0, b = 0, n = 0; for (let s = 0; s < 120; s++) { let q = R(0.12, 0, s), z = R(0.12, 1, s); a += q.msd; b += z.left; n += z.fixed; if (![q, z].every((m) => m.msd >= 0 && m.msd <= 1 && m.left >= 0 && m.left + m.fixed <= 1)) rg = false; if (R(0, 1, s).msd !== 0) good = false; } check('割合はどれも 0〜1。誤らない人は 0', rg && good); check('直さない人の「残った誤り」から、植えた誤りの割合 12 % を取りもどす（±3 %）。直す人は、打ちぬけだけが残る', near(a / 120, 0.12, 0.03) && b / 120 < 0.5 * (a / 120) && n / 120 > 0.05); reportSelfTest();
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
// ---- キーボードの配列（1 = キー 1 つの幅）
const QROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], QOFF = [0, 0.5, 1.5];
const QPOS = {}; QROWS.forEach((r, j) => r.split('').forEach((c, i) => (QPOS[c] = [i + 0.5 + QOFF[j], j + 0.5])));
const QCH = QROWS.join('').split('');
function nearKey(p) { let b = 'q', d = 1e9; for (let c of QCH) { let e = Math.hypot(p[0] - QPOS[c][0], p[1] - QPOS[c][1]); if (e < d) { d = e; b = c; } } return b; }   // いちばん近いキー
function drawKeys(x, y, u, lit) {        // u = キーの幅（画素）、lit = { 文字: 光り方 }
  for (let c of QCH) { let q = QPOS[c]; glassKey(x + (q[0] - 0.5) * u + 3, y + (q[1] - 0.5) * u + 3, u - 6, u - 6, (lit && lit[c]) || 0, 8); say(c, x + q[0] * u, y + q[1] * u + u * 0.13, INK, u * 0.38, CENTER); }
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
