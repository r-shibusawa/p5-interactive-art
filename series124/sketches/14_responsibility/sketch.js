// ============================================
// 14 だれの責任？ ─ 坂の町で、荷物ロボットが花だんにつっこんだ（作り話。けがをした人はいない）。小さなことがいくつか重なったときだけ、事故になる。
// 8 つの「小さなこと」を、かつ・または の木でつなぐ（フォールトツリー）。全部の組み合わせ 256 通りを足すと、事故の起きやすさが、ちょうど計算できる。
// どれか 1 つを直すだけで止まる事故は多い。「だれのせいか」だけでなく「どこで止められたか」を見る。機械の記録があると、何が重なったのかが分かる。
// 1〜8 直す／もどす　← → 事故をめくる　L 機械の記録　B いちばん効く 1 つを直す　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const PART14 = [['急な坂の道をえらぶ', 0.3, 1], ['雨で、道がすべる', 0.2, 3], ['荷物をのせすぎる', 0.2, 2], ['車輪がすりへる', 0.12, 3], ['点検の日をとばす', 0.15, 1], ['坂でためさずに出す', 0.1, 0], ['知らせる音がない', 0.25, 0], ['注意の札に気づかない', 0.3, 2]];   // ★ [小さなこと, 1 日に起きる確率, 関わる所]（作り話の数）
const WHO14 = ['作った人', '置いた人', '使う人', '天気・部品'], CURE14 = 0.1;                                    // ★ 直すと、確率は 10 分の 1 に
const TREE14 = ['and', '花だんにつっこむ', ['or', 'すべり出す', ['and', '', 0, 1], ['and', '', 0, 2], ['and', '', 3, 4]], ['or', '止められない', 5, ['and', '', 6, 7], 4]];   // 0 と 4 は、木の 2 か所に出てくる
let cure14 = [], case14 = 0, log14 = true, clock14 = 0, tick14 = 0, calc14 = null;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { cure14 = PART14.map(() => false); case14 = 0; log14 = true; clock14 = 0; tick14 = 0; count14(); }

// ---- 木の計算
function holds14(n, on) { return typeof n === 'number' ? on[n] : n[0] === 'and' ? n.slice(2).every((c) => holds14(c, on)) : n.slice(2).some((c) => holds14(c, on)); }
function probs14(cure) { return PART14.map((p, i) => p[1] * (cure[i] ? CURE14 : 1)); }
function bits14(m) { return PART14.map((_, i) => !!((m >> i) & 1)); }
function weight14(m, P) { let w = 1; for (let i = 0; i < 8; i++) w *= (m >> i) & 1 ? P[i] : 1 - P[i]; return w; }
const TOP14 = rangeN14(256).map((m) => holds14(TREE14, bits14(m)));                              // 256 通りのうち、事故になる組
function rangeN14(n) { return Array.from({ length: n }, (_, i) => i); }
function top14(P) { let s = 0; for (let m = 0; m < 256; m++) if (TOP14[m]) s += weight14(m, P); return s; }   // 事故の起きやすさ（全部の組み合わせを足す）
function cuts14() { let C = rangeN14(256).filter((m) => TOP14[m]); return C.filter((m) => !C.some((q) => q !== m && (q & m) === q)); }   // 最小の組：1 つでも欠けると、事故にならない
function byCuts14(P) { let C = cuts14(), s = 0; for (let k = 1; k < 1 << C.length; k++) { let u = 0, c = 0; C.forEach((q, i) => { if ((k >> i) & 1) { u |= q; c++; } }); let w = 1; for (let i = 0; i < 8; i++) if ((u >> i) & 1) w *= P[i]; s += c % 2 ? w : -w; } return s; }   // 包除原理：足して、重なりを引いて…
function byGate14(n, P) { if (typeof n === 'number') return P[n]; let q = n.slice(2).map((c) => byGate14(c, P)); return n[0] === 'and' ? q.reduce((a, b) => a * b, 1) : 1 - q.reduce((a, b) => a * (1 - b), 1); }   // 枝が別々だと思ったかけ算（同じ出来事が 2 か所にあると、ずれる）
function given14(P) { let T = top14(P); return PART14.map((_, i) => { let s = 0; for (let m = 0; m < 256; m++) if (TOP14[m] && (m >> i) & 1) s += weight14(m, P); return T ? s / T : 0; }); }   // 事故が起きたとき、その小さなことも起きていた割合
function stops14(P) { let T = top14(P); return PART14.map((_, i) => { let s = 0; for (let m = 0; m < 256; m++) if (TOP14[m] && !TOP14[m & ~(1 << i)]) s += weight14(m, P); return T ? s / T : 0; }); }   // その 1 つがなければ、止まっていた事故の割合
function shares14() { let v = rangeN14(16).map((g) => top14(PART14.map((p) => p[1] * ((g >> p[2]) & 1 ? CURE14 : 1)))), f = [1, 1, 2, 6, 24]; return WHO14.map((_, w) => { let s = 0; for (let g = 0; g < 16; g++) if (!((g >> w) & 1)) { let k = 0; for (let i = 0; i < 4; i++) k += (g >> i) & 1; s += ((f[k] * f[3 - k]) / f[4]) * (v[g] - v[g | (1 << w)]); } return s; }); }   // 4 つの所が全部手当てしたときの「へった分」を、順番によらず分ける（シャープレイ値）
function cases14(P, n) { let keep = rngState; seedRng(1414); let T = top14(P), a = rangeN14(n).map(() => { let u = rnd() * T, m = 0; for (; m < 256; m++) if (TOP14[m]) { u -= weight14(m, P); if (u < 0) break; } return Math.min(m, 255); }); rngState = keep; return a; }   // 事故になった日だけを、くじで集める
function count14() { let P = probs14(cure14); calc14 = { P, T: top14(P), T0: top14(probs14([])), post: given14(P), stop: stops14(P), days: cases14(P, 40), shares: shares14(), cuts: cuts14() }; }

function draw() {
  let dt = frameSec(); clock14 += dt; tick14 += dt; if (tick14 > 6) { tick14 = 0; case14 = (case14 + 1) % 40; } if (autoOn) { let c = Math.floor(clock14 / 12) % 4, want = [[], [], [4], [0, 5]][c], cur = cure14.map((v, i) => (v ? i : -1)).filter((i) => i >= 0); log14 = c !== 1; if (want.join() !== cur.join()) { cure14 = PART14.map((_, i) => want.includes(i)); count14(); } }
  townBg(); hudTitle('だれの責任？', '1〜8 直す／もどす　← → 事故をめくる　L 機械の記録　B いちばん効く 1 つを直す　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; slope14(30, 84, lw, h * 0.47); tree14(30, 98 + h * 0.47, lw, h * 0.53 - 14); side14(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
function slope14(x, y, w, h) {            // 坂の町：ロボットがすべって、花だんへ
  sheet(x, y, w, h); let on = bits14(calc14.days[case14]), u = clampv((tick14 - 1.4) / 2.6, 0, 1), roll = smooth01(u * 0.98), sx = x + w * 0.16, sy = y + h * 0.42, ex = x + w * 0.76, ey = y + h * 0.84, th = Math.atan2(ey - sy, ex - sx), t = clock14; clipBox(x + 8, y + 8, w - 16, h - 16, 8, () => {
    noStroke(); fill(...(on[1] ? [196, 206, 214] : [212, 230, 234])); rect(x, y, w, h); hillBand(x, w, y + h * 0.4, 14, y + h, [198, 212, 178], 1); for (let i = 0; i < 5; i++) { let q = i / 5; houseFront(x + w * (0.02 + q * 0.76), y + h * (0.4 + q * 0.32), w * 0.11, h * 0.36, [[250, 232, 200], [240, 206, 180], [222, 226, 206]][i % 3], [REN, SORA, BIN][i % 3], 0.5); } noStroke(); fill(...(on[1] ? [176, 164, 146] : [226, 204, 162])); quad(x, sy - h * 0.12, x, y + h, x + w, y + h, ex, ey + 4); rect(ex - 2, ey + 2, w, h); if (on[1]) { stroke(110, 134, 156, 150); strokeWeight(1.5); for (let i = 0; i < 40; i++) { let X = x + ((i * 83) % 100) / 100 * w, Y = y + ((i * 47 + t * 160) % 100) / 100 * h; line(X, Y, X - 4, Y + 14); } }
    noStroke(); for (let i = 0; i < 16; i++) { let X = ex + 34 + (i % 8) * 17, Y = ey + 5 + (i >> 3) * 15, k = u >= 1 && i % 8 < 4 ? 0.9 : 0; fill(...BIN); rect(X - 1, Y, 3, 14); push(); translate(X, Y + k * 9); rotate(k); fill(...[REN, KARA, SUMI, PANEL][i % 4]); ellipse(0, 0, 13, 13); fill(...KARA); ellipse(0, 0, 5, 5); pop(); }
    if (on[0]) { push(); translate(x + 60, sy - h * 0.13); fill(...KARA); quad(0, -20, 20, 0, 0, 20, -20, 0); fill(...INK); triangle(-9, 6, 9, 6, 9, -6); pop(); } });
  let rx = sx + (ex - sx) * roll, ry = sy + (ey - sy) * roll, s = h * 0.36; push(); translate(rx, ry); rotate(u > 0 && u < 1 ? th * 0.7 + 0.05 * Math.sin(t * 20) : u >= 1 ? 0.35 : th * 0.5); for (let i = 0; i < (on[2] ? 3 : 1); i++) { fill(202, 156, 104); noStroke(); rect(-s * 0.2, -s * (1.16 + i * 0.2), s * 0.4, s * 0.19, 3); fill(...REN); rect(-3, -s * (1.16 + i * 0.2), 6, s * 0.19); } robotSide(0, 0, s, 1, 0.8); pop(); if (u >= 1) sayTag('花だんに、つっこんだ（けがをした人は、いない）', ex, ey - s * 1.05, BADC); else if (u > 0) sayTag(on[6] ? '（音は、鳴らない）' : 'ピー、ピー', rx, ry - s * 1.5, on[6] ? DIMC : REND); noStroke(); fill(...PANEL, 220); rect(x + 14, y + 14, 92, 26, 8); rect(x + w - 180, y + 14, 166, 26, 8); say('事故 ' + (case14 + 1) + ' / 40', x + 20, y + 32, INK, 15); if (!log14) say('機械の記録：なし（L）', x + w - 20, y + 32, BADC, 14, RIGHT); else say('機械の記録：あり（L）', x + w - 20, y + 32, OKC, 14, RIGHT);
}
function tree14(x, y, w, h) {             // 木の絵：下の 8 つの札から、上の事故へ
  sheet(x, y, w, h); let on = bits14(calc14.days[case14]), show = log14 && tick14 > 0.3, cw = (w - 28) / 8, by = y + h - 92, P = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [x + 14 + (i + 0.5) * cw, by]), G = { a: [(P[0][0] + P[1][0]) / 2, y + h * 0.54, [0, 1]], b: [(P[0][0] + P[2][0]) / 2 + cw * 0.55, y + h * 0.54, [0, 2]], c: [(P[3][0] + P[4][0]) / 2, y + h * 0.54, [3, 4]], d: [(P[6][0] + P[7][0]) / 2, y + h * 0.54, [6, 7]] }, S = [x + w * 0.27, y + h * 0.3], Q = [x + w * 0.72, y + h * 0.3], T = [x + w * 0.5, y + 28], hot = (v) => (show && v ? REN : LINEC), ln = (a, b, v) => { stroke(...hot(v)); strokeWeight(show && v ? 5 : 3); line(a[0], a[1], b[0], b[1]); }, ok = (k) => G[k][2].every((i) => on[i]);
  for (let k in G) G[k][2].forEach((i) => ln([P[i][0], by - 6], G[k], on[i])); ['a', 'b', 'c'].forEach((k) => ln(G[k], S, ok(k))); ln(G.d, Q, ok('d')); ln([P[5][0], by - 6], Q, on[5]); ln([P[4][0], by - 6], Q, on[4]); let s1 = ok('a') || ok('b') || ok('c'), s2 = on[5] || ok('d') || on[4]; ln(S, T, s1); ln(Q, T, s2);
  let node = (p, s, v, big) => { textSize(big ? 15 : 13); let ww = textWidth(s) + 26; noStroke(); fill(...(show && v ? REN : [238, 226, 204])); rect(p[0] - ww / 2, p[1] - 14, ww, 28, 14); say(s, p[0], p[1] + 5, show && v ? PANEL : INK, big ? 15 : 13, CENTER); }; node(T, '花だんにつっこむ（かつ）', s1 && s2, true); node(S, 'すべり出す（または）', s1); node(Q, '止められない（または）', s2); for (let k in G) node(G[k], 'かつ', ok(k));
  PART14.forEach((p, i) => { let X = P[i][0] - cw / 2 + 3, v = show && on[i], q = calc14.post[i]; noStroke(); fill(...(cure14[i] ? PALG : v ? PALR : [246, 238, 220])); rect(X, by - 6, cw - 6, 84, 8); if (cure14[i]) { noFill(); stroke(...BIN); strokeWeight(2); rect(X, by - 6, cw - 6, 84, 8); } say(i + 1, P[i][0], by + 12, v ? REND : DIMC, 14, CENTER); textAlign(CENTER, BASELINE); textWrap(CHAR); noStroke(); fill(...INK); textSize(12); textLeading(15); text(p[0], X + 4, by + 28, cw - 14); textAlign(LEFT, BASELINE); if (!log14) hbar(X + 6, by + 64, cw - 18, 8, q, SUMI); else if (cure14[i]) say('直した', P[i][0], by + 72, OKC, 12, CENTER); });
}
function side14(x, y, w, h) {
  sheet(x, y, w, h, '事故の起きやすさ'); let c = calc14; say('1000 日に ' + fmtN(1000 * c.T, 1) + ' 回', x + 18, y + 58, INK, 22); hbar(x + 18, y + 70, w - 36, 13, c.T / c.T0, REN); say(c.T < c.T0 - 1e-9 ? '手当ての前は ' + fmtN(1000 * c.T0, 1) + ' 回' : '手当てなし', x + w - 18, y + 58, DIMC, 13, RIGHT); let y1 = y + 116, on = bits14(c.days[case14]); say(log14 ? 'それがなければ、止まっていた事故の割合' : '記録なし：何が重なっていたかは、割合でしか分からない', x + 18, y1, INK, 14); let ord = rangeN14(8).sort((a, b) => (log14 ? c.stop[b] - c.stop[a] : c.post[b] - c.post[a])); ord.forEach((i, k) => { let Y = y1 + 26 + k * 25, v = log14 ? c.stop[i] : c.post[i]; if (log14 && on[i]) { noStroke(); fill(...PALR); rect(x + 10, Y - 16, w - 20, 23, 5); } sayFit(i + 1 + ' ' + PART14[i][0], x + 18, Y, 164, INK, 13); hbar(x + 188, Y - 9, w - 250, 10, v, log14 ? BIN : SUMI); say(fmtN(100 * v, 0) + ' %', x + w - 18, Y, INK, 13, RIGHT); }); if (log14) { let need = rangeN14(8).filter((i) => on[i] && !TOP14[c.days[case14] & ~(1 << i)]); sayFit('この事故：' + (need.length ? need.map((i) => i + 1).join('・') + ' の、どれか 1 つがなければ止まっていた' : '重なりが多く、1 つ直すだけでは止まらなかった'), x + 18, y1 + 232, w - 36, REND, 14); } else say('L で記録をつけると、1 件ずつ分かる', x + 18, y1 + 232, DIMC, 13);
  let y2 = y1 + 274, tot = sumOf(c.shares), X = x + 18, tw = w - 36; say('4 つの所が全部手当てすると、' + fmtN(1000 * c.T0, 1) + ' → ' + fmtN(1000 * (c.T0 - tot), 1) + ' 回', x + 18, y2, INK, 14); c.shares.forEach((v, i) => { let ww = (tw * v) / tot; noStroke(); fill(...[SORA, REN, KARA, SUMI][i]); rect(X, y2 + 12, ww - 2, 26, 4); X += ww; }); WHO14.forEach((n, i) => { let xx = x + 18 + (i % 2) * (tw / 2), Y = y2 + 62 + (i >> 1) * 22; noStroke(); fill(...[SORA, REN, KARA, SUMI][i]); rect(xx, Y - 11, 12, 12, 2); say(n + ' ' + fmtN((100 * c.shares[i]) / tot, 0) + ' %', xx + 18, Y, INK, 13); }); sayBox('これは「へらせる大きさ」の分け方。責任の重さや、だれが悪いかは、計算では決まらない。', x + 18, y2 + 112, w - 36, DIMC, 13); say('最小の組み合わせ ' + c.cuts.length + ' 通り', x + 18, y + h - 16, DIMC, 13);
}
function mousePressed() { return false; }
function keyPressed() {
  if (commonKey('responsibility', restart14)) return false;
  if (key >= '1' && key <= '8') { cure14[+key - 1] = !cure14[+key - 1]; count14(); } else if (key === RIGHT_ARROW) { case14 = (case14 + 1) % 40; tick14 = 0; } else if (key === LEFT_ARROW) { case14 = (case14 + 39) % 40; tick14 = 0; } else if (key === 'l' || key === 'L') log14 = !log14; else if (key === 'b' || key === 'B') { let b = -1, v = 9; PART14.forEach((_, i) => { if (cure14[i]) return; let c = cure14.slice(); c[i] = true; let t = top14(probs14(c)); if (t < v - 1e-15) { v = t; b = i; } }); if (b >= 0) { cure14[b] = true; count14(); } } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. ← → で事故を 5 つめくろう。どの札が、よく赤くなる？
// 2. B を 1 回、2 回、3 回。起きやすさは、どれだけへる？ まだ 0 にならないのは、どうして？
// 3. L で記録をなくすと、何が分からなくなる？ 記録には、だれのどんな情報が入る？
// 4. TREE14 を、自転車やエレベーターの作り話に書きかえてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = probs14([]), C = cuts14(), key14 = C.map((m) => bits14(m).map((v, i) => (v ? i : '')).join('')).sort().join(' '); check('全部の組み合わせを足した値が、最小の組からの式（包除原理）に合う', [P, probs14([, true]), PART14.map((_, i) => 0.05 + 0.1 * i)].every((q) => near(top14(q), byCuts14(q), 1e-12))); check('最小の組は 7 通りで、木から手でたどった答えと同じ', key14 === ['014', '015', '0167', '024', '025', '0267', '34'].sort().join(' '));
  check('どの最小の組も、1 つ欠けると事故にならない', C.every((m) => TOP14[m] && rangeN14(8).every((i) => !((m >> i) & 1) || !TOP14[m & ~(1 << i)]))); let sep = ['and', '', ['or', '', 0, 1], ['or', '', 2, ['and', '', 3, 5]]], s = 0; for (let m = 0; m < 256; m++) if (holds14(sep, bits14(m))) s += weight14(m, P); check('枝ごとのかけ算は、同じ出来事が 2 回出ない木なら正しく、この木ではずれる', near(byGate14(sep, P), s, 1e-12) && Math.abs(byGate14(TREE14, P) - top14(P)) > 0.1 * top14(P)); let w = 0; for (let m = 0; m < 256; m++) w += weight14(m, P); check('256 通りの確率は、足すと 1', near(w, 1, 1e-12));
  check('どれを直しても、起きやすさはふえない', PART14.every((_, i) => { let c = []; c[i] = true; return top14(probs14(c)) <= top14(P) + 1e-15; })); let S = shares14(), all = top14(PART14.map((p) => p[1] * CURE14)); check('4 つの所の分け前は、足すと、へった分の全部', near(sumOf(S), top14(P) - all, 1e-12) && S.every((v) => v > 0)); let D = cases14(P, 3000), g = given14(P); check('くじで集めた事故の中の割合が、計算に合う', D.every((m) => TOP14[m]) && PART14.every((_, i) => near(D.filter((m) => (m >> i) & 1).length / 3000, g[i], 0.04))); reportSelfTest();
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
function angDiff(a, b) { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d <= -Math.PI) d += 2 * Math.PI; return d; }   // 向きの差（−π〜π）
let townPic = null;
function townBg() {                      // 絵本の町のうしろ絵：空、丘、屋根の列（大きさが変わったときだけ描き直す）
  if (!townPic || townPic.width !== width || townPic.height !== height) {
    if (townPic) townPic.remove(); townPic = createGraphics(width, height); let g = townPic, c = g.drawingContext, W = width, H = height, sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css([252, 246, 230])); sky.addColorStop(1, css([244, 226, 190])); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    g.noStroke(); g.fill(...KARA, 60); g.ellipse(W - 70, 34, 60, 60); for (let i = 0; i < 26; i++) { let x = W * 0.42 + i * W * 0.026, h = 14 + ((i * 7) % 5) * 5, w = W * 0.024; g.fill(...[REN, BIN, KARA, SORA][(i * 3) % 4], 24); g.rect(x, 60 - h, w, h); g.triangle(x - 3, 60 - h, x + w + 3, 60 - h, x + w / 2, 60 - h - 12); }
    g.fill(...BIN, 30); g.beginShape(); g.vertex(0, H); for (let x = 0; x <= W + 20; x += 20) g.vertex(x, H - 34 - 16 * Math.sin(x / 170) - 8 * Math.sin(x / 61)); g.vertex(W, H); g.endShape(CLOSE);
  }
  image(townPic, 0, 0);
}
function hudTitle(t, sub) {             // 左上の見出し（小さな家の印）と、操作の説明
  noStroke(); fill(...KARA); rect(31, 31, 20, 15); fill(...REN); triangle(27, 32, 55, 32, 41, 18); fill(...BIN); rect(37, 37, 8, 9); textWrap(CHAR); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 64, 41);
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 66, width - 60);
}
function sheet(x, y, w, h, ttl) {        // 切り紙のような 1 枚の紙（ttl = 見出し）
  noStroke(); fill(...INK, 30); rect(x + 4, y + 5, w, h, 12); fill(...PANEL); rect(x, y, w, h, 12);
  if (ttl) say(ttl, x + 16, y + 25, INK, 15);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayFit(s, x, y, w, col, sz, al) { sz = sz || 14; textSize(sz); while (sz > 12 && textWidth(s) > w) textSize(--sz); say(s, x, y, col, sz, al); }   // 幅 w に入るまで、少し小さくする（12 まで）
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
// ---- 部屋を上から見る：v = { x, y, k }。(x, y) = 部屋の原点が画面のどこか、k = 1 m が何ピクセルか
function mX(v, x) { return v.x + x * v.k; }
function mY(v, y) { return v.y + y * v.k; }
function unX(v, sx) { return (sx - v.x) / v.k; }                  // 画面 → 部屋（m）
function unY(v, sy) { return (sy - v.y) / v.k; }
function fitView(b, wm, hm) { let k = Math.min(b[2] / wm, b[3] / hm); return { k, x: b[0] + (b[2] - wm * k) / 2, y: b[1] + (b[3] - hm * k) / 2 }; }   // 広さ wm × hm メートルを、窓 b にちょうど入れる
function clipBox(x, y, w, h, r, f) { push(); let c = drawingContext; c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); pop(); }   // f の絵を、角のまるい枠の中だけに
// ---- 絵の道具：町の人とロボット。Side = 横から（(x, y) = 足もと、s = 高さ）、Top = 上から（k = 1 m のピクセル数、th = 向き）
function personSide(x, y, s, col, dir, gait) {   // 横から見た人。dir = −1 左向き、1 右向き、0 正面、gait = 足の動き
  let q = gait === undefined || gait === null ? 0 : Math.sin(gait) * s * 0.1, d = dir || 0; col = col || BIN; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.5, s * 0.08); stroke(...INK); strokeWeight(s * 0.07); line(x - s * 0.045, y - s * 0.3, x - s * 0.055 - q, y - s * 0.03); line(x + s * 0.045, y - s * 0.3, x + s * 0.055 + q, y - s * 0.03);
  noStroke(); fill(...col); quad(x - s * 0.085, y - s * 0.7, x + s * 0.085, y - s * 0.7, x + s * 0.19, y - s * 0.24, x - s * 0.19, y - s * 0.24); fill(...mixCol(col, INK, 0.3)); rect(x - s * 0.1, y - s * 0.715, s * 0.2, s * 0.05, s * 0.02); stroke(...mixCol(col, INK, 0.3)); strokeWeight(s * 0.05); line(x + d * s * 0.03, y - s * 0.62, x + d * s * 0.1 + q * 0.5, y - s * 0.4); noStroke();
  fill(240, 210, 180); ellipse(x, y - s * 0.84, s * 0.25, s * 0.26); fill(84, 60, 50); arc(x - d * s * 0.015, y - s * 0.86, s * 0.28, s * 0.27, Math.PI, 2 * Math.PI); fill(...INK); ellipse(x + d * s * 0.05 - s * 0.035, y - s * 0.83, s * 0.022, s * 0.03); ellipse(x + d * s * 0.05 + s * 0.035, y - s * 0.83, s * 0.022, s * 0.03);
}
function robotSide(x, y, s, dir, lit) {  // 横から見たロボット：からし色のポストのような形に、葉っぱのアンテナ。lit = むねの明かり 0〜1
  let d = dir || 0, w = s * 0.5; if (lit === undefined) lit = 0.6; noStroke(); fill(...INK, 28); ellipse(x, y, s * 0.62, s * 0.08); fill(...INK); ellipse(x - w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); ellipse(x + w * 0.28, y - s * 0.06, s * 0.13, s * 0.13); stroke(...INK); strokeWeight(s * 0.022); line(x, y - s * 0.86, x, y - s * 0.96); noStroke(); fill(...BIN); push(); translate(x, y - s * 0.96); rotate(-0.5); ellipse(s * 0.05, 0, s * 0.12, s * 0.06); pop();
  fill(...KARA); rect(x - w / 2, y - s * 0.86, w, s * 0.76, w * 0.42, w * 0.42, s * 0.05, s * 0.05); fill(...mixCol(KARA, INK, 0.18)); rect(x - w / 2, y - s * 0.4, w, s * 0.035); fill(...PANEL); rect(x - w * 0.36 + d * w * 0.06, y - s * 0.74, w * 0.72, s * 0.27, s * 0.09); fill(...INK); ellipse(x + d * w * 0.14 - w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); ellipse(x + d * w * 0.14 + w * 0.15, y - s * 0.61, s * 0.045, s * 0.075); fill(...mixCol(mixCol(KARA, INK, 0.45), [255, 246, 190], lit)); ellipse(x, y - s * 0.27, s * 0.1, s * 0.1); stroke(...mixCol(KARA, INK, 0.25)); strokeWeight(s * 0.05); line(x - w * 0.5, y - s * 0.36, x - w * 0.62, y - s * 0.22); line(x + w * 0.5, y - s * 0.36, x + w * 0.62, y - s * 0.22); noStroke();
}
function personTop(x, y, th, k, col, gait) {   // 上から見た人
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.5 * k, 0.5 * k); rotate(th); if (gait !== undefined && gait !== null) { let q = Math.sin(gait) * 0.13 * k; fill(...INK); ellipse(q, -0.09 * k, 0.22 * k, 0.1 * k); ellipse(-q, 0.09 * k, 0.22 * k, 0.1 * k); } fill(...(col || BIN)); ellipse(0, 0, 0.3 * k, 0.52 * k); fill(84, 60, 50); ellipse(0, 0, 0.25 * k, 0.25 * k); fill(240, 210, 180); arc(0.02 * k, 0, 0.24 * k, 0.22 * k, -1.1, 1.1, CHORD); pop();
}
function robotTop(x, y, th, k) {         // 上から見たロボット
  push(); translate(x, y); noStroke(); fill(...INK, 26); ellipse(0.05 * k, 0.07 * k, 0.62 * k, 0.62 * k); rotate(th); fill(...INK); rect(-0.2 * k, -0.31 * k, 0.4 * k, 0.62 * k, 0.06 * k); fill(...KARA); rect(-0.26 * k, -0.25 * k, 0.52 * k, 0.5 * k, 0.16 * k); fill(...PANEL); rect(0.04 * k, -0.17 * k, 0.17 * k, 0.34 * k, 0.06 * k); fill(...INK); ellipse(0.14 * k, -0.08 * k, 0.05 * k, 0.07 * k); ellipse(0.14 * k, 0.08 * k, 0.05 * k, 0.07 * k); fill(...BIN); ellipse(-0.1 * k, 0, 0.14 * k, 0.08 * k); pop();
}
function sayTag(s, x, y, col, bgc) {      // ふきだし。(x, y) = 下のまん中
  textSize(13); let w = textWidth(s) + 20; x = clampv(x, w / 2 + 4, width - w / 2 - 4); noStroke(); fill(...INK, 26); rect(x - w / 2 + 2, y - 28, w, 24, 12); fill(...(bgc || [255, 255, 252])); rect(x - w / 2, y - 31, w, 25, 12); triangle(x - 6, y - 8, x + 6, y - 8, x, y); say(s, x, y - 14, col || INK, 13, CENTER);
}
// ---- 町の絵：家と木と丘
function houseFront(x, y, w, h, wall, roofC, lit) {   // (x, y) = 左下のかど。lit = 窓の明かり 0〜1
  noStroke(); fill(...INK, 24); rect(x + 4, y - h * 0.62 + 4, w, h * 0.62); fill(...mixCol(roofC, INK, 0.25)); rect(x + w * 0.7, y - h * 0.98, w * 0.12, h * 0.3); fill(...wall); rect(x, y - h * 0.64, w, h * 0.64); fill(...roofC); triangle(x - w * 0.08, y - h * 0.62, x + w * 1.08, y - h * 0.62, x + w / 2, y - h); fill(...mixCol(roofC, INK, 0.35)); rect(x + w * 0.39, y - h * 0.3, w * 0.22, h * 0.3, w * 0.1, w * 0.1, 0, 0); fill(...mixCol([92, 104, 118], [255, 222, 120], lit || 0)); rect(x + w * 0.1, y - h * 0.5, w * 0.2, h * 0.17, 2); rect(x + w * 0.7, y - h * 0.5, w * 0.2, h * 0.17, 2);
}
function treeAt(x, y, s, col) { noStroke(); fill(...INK, 24); ellipse(x, y, s * 0.6, s * 0.1); fill(122, 84, 58); rect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4); fill(...(col || BIN)); ellipse(x, y - s * 0.66, s * 0.56, s * 0.7); fill(255, 255, 255, 26); ellipse(x - s * 0.08, y - s * 0.74, s * 0.26, s * 0.36); }
function hillBand(x, w, y, amp, base, col, ph) { noStroke(); fill(...col); beginShape(); vertex(x, base); for (let i = 0; i <= 40; i++) vertex(x + (w * i) / 40, y - amp * Math.sin(i / 7 + (ph || 0)) - amp * 0.4 * Math.sin(i / 3.1 + 2 * (ph || 0))); vertex(x + w, base); endShape(CLOSE); }   // 丘
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? REND : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
