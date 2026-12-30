// ============================================
// 12 家の中の目 ─ 家のロボットは、部屋ごとに何を見て、何日おぼえているのがよい？ だれが見られる？
// 記録をふやすと役に立つ。でも、役立ち方はすぐ頭打ちになり、もれたときに分かることは、ふえつづける。
// 忘れる決まりは、本当に記録を消しているか。もとの記録を消しても、そこから学んだ「まとめ」が残ると、起きる時こくは分かってしまう。
// 1〜5 部屋　← → おぼえる日数　↑↓ 見るくわしさ　V 見られる人　G まとめも忘れる　D 全部忘れて　N 別のくらし　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（絵本の町：クリーム色の空、れんが、びんの緑、からし色 = ロボット）
const SKY = [250, 241, 220], PANEL = [255, 251, 241], INK = [60, 46, 42], DIMC = [108, 92, 82], LINEC = [228, 214, 188];   // 空、紙、こげ茶、うすい字、線
const REN = [192, 88, 60], REND = [152, 56, 34], PALR = [246, 216, 200], BIN = [40, 96, 78], BIND = [22, 72, 56], PALG = [208, 224, 208];   // れんが、びんの緑（うすい色つき）
const KARA = [224, 168, 54], KARAD = [138, 90, 8], PALK = [251, 232, 184], SORA = [104, 150, 176], PALS = [212, 228, 234], SUMI = [146, 98, 130], OKC = [30, 100, 70], BADC = [176, 44, 36];   // からし、空の青、すみれ、よい、だめ
const FIVE = [REN, BIN, SORA, SUMI, KARA];   // 見分ける 5 色

const ROOM12 = [['居間', 3, 2], ['台所', 3, 1], ['寝室', 1, 5], ['玄関', 4, 2], ['洗面所', 0.6, 8]];   // ★ [部屋, 役に立つ重さ, 知られたくない重さ]（この教材で決めた。人によってちがう）
const FINE12 = ['見ない', 'いるかどうか', '輪かく', '映像'], USE12 = [0, 0.75, 0.9, 1], BARE12 = [0, 1, 3, 9];   // ★ くわしさごとの、役立ち方と、分かってしまう量
const KEEP12 = [0, 1, 3, 7, 30], WHO12 = [['本人だけ', 1], ['家族も', 2], ['会社も', 5]], TAU12 = 6;          // おぼえる日数、見られる人、役立ち方が頭打ちになる記録の数
const PRESET12 = [['全部おぼえる', [3, 3, 3, 3, 3], [4, 4, 4, 4, 4], 2], ['部屋ごとに決める', [1, 1, 0, 2, 0], [2, 1, 0, 2, 0], 0], ['その場だけ', [1, 1, 1, 1, 0], [0, 0, 0, 0, 0], 0]];
let set12 = null, sel12 = 0, seed12 = 1, mem12 = [], digest12 = [], wipe12 = false, day12 = 0, hour12 = 0, clock12 = 0, life12 = null, pre12 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart12(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart12() { sel12 = 0; seed12 = 1; wipe12 = false; clock12 = 0; pre12 = 0; use12(0); begin12(); }
function use12(i) { let p = PRESET12[i]; pre12 = i; set12 = { fine: p[1].slice(), keep: p[2].slice(), who: p[3] }; }
function begin12() { mem12 = []; digest12 = []; day12 = 0; hour12 = 0; life12 = null; }

// ---- くらし（合成）：1 日の、[時こく, 部屋] の予定。起きる時こくは 6 時半のまわりでゆれる
function plan12(seed, d) { let keep = rngState; seedRng(120000 + seed * 997 + d); let w = 6.5 + 0.4 * randn(), a = [[0, 2], [w, 4], [w + 0.5, 1], [w + 1.2, 0], [w + 2 + rnd(), 3], [15 + 2 * rnd(), 3]]; a.push([a[5][0] + 0.2, 0], [18 + rnd(), 1], [19.5 + rnd(), 0], [21.8 + rnd() * 0.6, 4], [22.6 + rnd() * 0.5, 2]); rngState = keep; return a; }   // 出かけている間は、玄関を出た先（家の外）
function whereat12(P, h) { let r = 0; for (let i = 0; i < P.length; i++) if (P[i][0] <= h) r = i; return r === 4 && h > P[4][0] + 0.25 ? -1 : P[r][1]; }
// ---- 記録と、忘れる決まり
function note12(M, set, d, P) { for (let [h, r] of P) if (set.fine[r] > 0 && h > 0) M.push({ d, h, r, fine: set.fine[r] }); }       // 部屋に入ったとき 1 つ記録する
function forget12(M, set, d) { return M.filter((m) => d - m.d < KEEP12[set.keep[m.r]]); }                  // d 日目の終わりに、期限のすぎた記録を消す
function gain12(M) { let s = 0; for (let r = 0; r < 5; r++) { let n = 0; for (let m of M) if (m.r === r) n += USE12[m.fine]; s += ROOM12[r][1] * (1 - Math.exp(-n / TAU12)); } return s / sumOf(ROOM12.map((q) => q[1])); }   // 役立ち 0〜1（模型）
function bare12(M, who) { let s = 0; for (let m of M) s += ROOM12[m.r][2] * BARE12[m.fine]; return s * WHO12[who][1]; }        // もれたときに分かってしまう量（模型）
function wake12(M) { let a = M.filter((m) => m.r === 4 && m.h < 12).map((m) => m.h), b = M.filter((m) => m.r === 1 && m.h < 12).map((m) => m.h - 0.5); return a.length ? { t: meanOf(a), n: a.length } : b.length ? { t: meanOf(b), n: b.length } : null; }   // 記録から当てる「起きる時こく」
function hm12(h) { let m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }

function endDay12() { note12(mem12, set12, day12, life12); let w = wake12(mem12.filter((m) => m.d === day12)); if (w && !wipe12) { digest12.push(w.t); if (digest12.length > 30) digest12.shift(); } mem12 = forget12(mem12, set12, day12); if (wipe12) digest12 = []; day12++; life12 = null; }
function draw() {
  let dt = frameSec(); clock12 += dt; if (autoOn) { let c = Math.floor(clock12 / 13) % 3; if (c !== pre12) { use12(c); begin12(); } sel12 = Math.floor(clock12 / 2.6) % 5; } if (!life12) life12 = plan12(seed12, day12); hour12 += dt * (day12 < 1 ? 7 : 26); if (hour12 >= 24) { hour12 = 0; endDay12(); life12 = plan12(seed12, day12); }
  townBg(); hudTitle('家の中の目', '1〜5 部屋　← → おぼえる日数　↑↓ 見るくわしさ　V 見られる人　G まとめも忘れる　D 全部忘れて　N 別のくらし　A 自動　R はじめから　S 画像を保存');
  let W = width - 60, lw = W * 0.6, h = height - 124; house12(30, 84, lw, h); side12(48 + lw, 84, W - lw - 18, h); autoBadge(); drawSelfTest();
}
let boxes12 = [];
function house12(x, y, w, h) {            // 人形の家の断面：上に寝室と洗面所、下に居間・台所・玄関
  sheet(x, y, w, h); let X = x + 26, ww = w - 52, top = y + h * 0.17, fh = h * 0.375, B = [[X, top + fh + 8, ww * 0.4, fh], [X + ww * 0.4 + 6, top + fh + 8, ww * 0.34 - 6, fh], [X, top, ww * 0.6, fh], [X + ww * 0.74 + 6, top + fh + 8, ww * 0.26 - 6, fh], [X + ww * 0.6 + 6, top, ww * 0.4 - 6, fh]]; boxes12 = B; let night = hour12 < 6 || hour12 > 19; noStroke(); fill(...REN); triangle(X - 20, top - 4, X + ww + 20, top - 4, X + ww / 2, y + 14); fill(...mixCol(KARA, INK, 0.45)); rect(X - 8, top - 8, ww + 16, fh * 2 + 26, 4); let now = whereat12(life12, hour12);
  B.forEach((b, r) => { let f = set12.fine[r], lit = now === r; clipBox(...b, 3, () => {
    noStroke(); fill(...mixCol([[250, 232, 204], [232, 236, 216], [226, 222, 236], [240, 226, 200], [214, 232, 234]][r], [96, 104, 130], night && !lit ? 0.55 : 0)); rect(...b); let gy = b[1] + b[3] * 0.86; fill(...mixCol([190, 146, 100], INK, night && !lit ? 0.35 : 0)); rect(b[0], gy, b[2], b[3]);
    if (r === 0) { fill(...BIN); rect(b[0] + 20, gy - 40, 110, 40, 10); rect(b[0] + 14, gy - 62, 26, 62, 8); fill(...KARA); ellipse(b[0] + b[2] - 40, b[1] + 70, 40, 26); fill(...INK); rect(b[0] + b[2] - 42, b[1] + 82, 4, gy - b[1] - 82); } if (r === 1) { fill(...mixCol(REN, INK, 0.1)); rect(b[0] + b[2] - 100, gy - 62, 86, 62); fill(...PANEL); rect(b[0] + b[2] - 104, gy - 68, 94, 8); fill(...INK); ellipse(b[0] + b[2] - 60, gy - 78, 34, 20); } if (r === 2) { fill(...mixCol([190, 146, 100], INK, 0.2)); rect(b[0] + 24, gy - 26, 160, 26); fill(...SORA); rect(b[0] + 24, gy - 42, 160, 20, 8); fill(...PANEL); rect(b[0] + 30, gy - 52, 42, 18, 6); } if (r === 3) { fill(...mixCol(BIN, INK, 0.2)); rect(b[0] + b[2] - 62, gy - 110, 54, 110, 24, 24, 0, 0); fill(...KARA); ellipse(b[0] + b[2] - 52, gy - 52, 7, 7); } if (r === 4) { fill(...PANEL); rect(b[0] + 30, gy - 56, 60, 14, 6); rect(b[0] + 52, gy - 44, 16, 44); fill(190, 214, 224); ellipse(b[0] + 60, gy - 100, 50, 60); }
    if (lit) { let px = b[0] + b[2] * [0.62, 0.36, 0.72, 0.4, 0.62][r]; if (f === 0) personSide(px, gy + 8, fh * 0.6, SUMI, 1, null); else if (f === 1) { personSide(px, gy + 8, fh * 0.6, SUMI, 1, null); noFill(); stroke(...REN); strokeWeight(3); ellipse(px, gy - fh * 0.24, 20, 20); ellipse(px, gy - fh * 0.24, 38, 38); } else { personSide(px, gy + 8, fh * 0.6, SUMI, 1, null); noFill(); stroke(...REN); strokeWeight(f === 2 ? 2.5 : 4); rect(px - fh * 0.17, gy - fh * 0.62, fh * 0.34, fh * 0.72, f === 2 ? 40 : 2); if (f === 3) { fill(...BADC); noStroke(); ellipse(px + fh * 0.12, gy - fh * 0.56, 9, 9); } } } });
    let ex = b[0] + 22, ey = b[1] + 24; noStroke(); fill(...(f ? KARA : [186, 176, 160])); ellipse(ex, ey, 26, 26); fill(...PANEL); if (f) { ellipse(ex, ey, 16, 5 + f * 3); fill(...INK); ellipse(ex, ey, 5 + f, 5 + f); } else rect(ex - 9, ey - 1.5, 18, 3); say(r + 1 + ' ' + ROOM12[r][0], ex + 20, ey + 5, night && !lit ? PANEL : INK, 14); let n = mem12.filter((m) => m.r === r).length; for (let i = 0; i < Math.min(n, 60); i++) { noStroke(); fill(...mixCol(PALK, REN, (f - 1) / 2.5)); stroke(...INK, 60); strokeWeight(0.6); rect(b[0] + b[2] - 26 - (i % 10) * 7, b[1] + 12 + Math.floor(i / 10) * 9, 13, 8, 1); } noStroke(); if (r === sel12) { noFill(); stroke(...KARA); strokeWeight(5); rect(b[0] + 1, b[1] + 1, b[2] - 2, b[3] - 2, 3); noStroke(); } });
  say((day12 + 1) + ' 日目　' + hm12(hour12) + (now < 0 ? '　（外出中）' : ''), x + 22, y + 34, INK, 17); say('小さな紙 = のこっている記録 ' + mem12.length + ' まい', x + w - 22, y + 34, INK, 14, RIGHT); say('ロボットの目が、部屋ごとに、見る・見ない', x + 26, y + h - 16, DIMC, 13); robotSide(x + w - 62, y + h - 10, h * 0.12, -1, 0.7);
}
function side12(x, y, w, h) {
  sheet(x, y, w, h, '部屋ごとの設定'); ROOM12.forEach((q, r) => { let Y = y + 54 + r * 30; if (r === sel12) { noStroke(); fill(...PALK); rect(x + 10, Y - 19, w - 20, 28, 6); } say(r + 1 + ' ' + q[0], x + 18, Y, INK, 14); for (let k = 0; k < 4; k++) { noStroke(); fill(...(k <= set12.fine[r] && set12.fine[r] ? REN : LINEC)); if (k) rect(x + 82 + k * 13, Y - 11, 10, 12, 2); } say(FINE12[set12.fine[r]], x + 146, Y, INK, 13); let d = KEEP12[set12.keep[r]]; say(set12.fine[r] ? (d ? d + ' 日おぼえる' : 'その場だけ') : '—', x + w - 18, Y, INK, 13, RIGHT); });
  let y1 = y + 222; say('見られる人：' + WHO12[set12.who][0] + '（V）', x + 18, y1, set12.who === 2 ? BADC : INK, 14); let U = gain12(mem12), E = bare12(mem12, set12.who); say('役に立つ度合い', x + 18, y1 + 32, INK, 13); hbar(x + 150, y1 + 21, w - 210, 13, U, BIN); say(fmtN(U), x + w - 18, y1 + 32, INK, 14, RIGHT); say('もれたら分かる量', x + 18, y1 + 58, INK, 13); hbar(x + 150, y1 + 47, w - 210, 13, Math.log(1 + E) / Math.log(1 + 40000), REN); say(fmtN(E, 0), x + w - 18, y1 + 58, INK, 14, RIGHT);
  let g = { x: x + 48, y: y1 + 98, w: w - 68, h: h * 0.2, x0: 0, x1: 30, y0: 0, y1: 1 }, xs = rangeN(31), one = (k) => { let M = []; for (let d = 0; d < k; d++) note12(M, { fine: set12.fine.map((f) => f || 0) }, d, plan12(seed12, d)); return M; }; if (!cur12 || cur12.key !== set12.fine.join() + seed12) { let A = xs.map(one); cur12 = { key: set12.fine.join() + seed12, U: A.map(gain12), E: A.map((M) => bare12(M, 0)) }; } plotAxes(g, 'おぼえる日数（全部の部屋で同じなら）', '役立ち（緑）と、分かる量（赤、最大を 1 に）', [0, 7, 14, 21, 30], [0, 0.5, 1]); drawCurve(g, cur12.U, BIN, 3.5, xs); drawCurve(g, cur12.E.map((v) => v / Math.max(1e-9, cur12.E[30])), REN, 3.5, xs);
  let y2 = g.y + g.h + 62, a = wake12(mem12), b = digest12.length ? meanOf(digest12) : null; say('この家から読みとれること', x + 18, y2, INK, 14); say('起きる時こく（記録から）：' + (a ? hm12(a.t) + ' ごろ（' + a.n + ' 日分）' : '分からない'), x + 18, y2 + 26, a ? BADC : OKC, 14); say('起きる時こく（まとめから）：' + (b ? hm12(b) + ' ごろ（' + digest12.length + ' 日分）' : '分からない'), x + 18, y2 + 50, b ? BADC : OKC, 14); sayBox(wipe12 ? 'G：まとめも残さない設定' : 'もとの記録を消しても、学んだまとめは残る（G で、まとめも忘れる）', x + 18, y2 + 76, w - 36, wipe12 ? OKC : DIMC, 13);
}
let cur12 = null;
function mousePressed() { let i = boxes12.findIndex((b) => inBox(mouseX, mouseY, b)); if (i >= 0) { autoOn = false; sel12 = i; } return false; }
function keyPressed() {
  if (commonKey('privacy-home', restart12)) return false;
  if (key >= '1' && key <= '5') sel12 = +key - 1; else if (key === RIGHT_ARROW) set12.keep[sel12] = Math.min(4, set12.keep[sel12] + 1); else if (key === LEFT_ARROW) { set12.keep[sel12] = Math.max(0, set12.keep[sel12] - 1); mem12 = forget12(mem12, set12, day12 - 1); } else if (key === UP_ARROW) set12.fine[sel12] = Math.min(3, set12.fine[sel12] + 1); else if (key === DOWN_ARROW) set12.fine[sel12] = Math.max(0, set12.fine[sel12] - 1); else if (key === 'v' || key === 'V') set12.who = (set12.who + 1) % 3; else if (key === 'g' || key === 'G') { wipe12 = !wipe12; if (wipe12) digest12 = []; } else if (key === 'd' || key === 'D') { mem12 = []; digest12 = []; } else if (key === 'n' || key === 'N') { seed12++; begin12(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 寝室と洗面所を「見ない」にすると、役に立つ度合いはどれだけへる？
// 2. 7 日と 30 日で、緑と赤の線はどれだけちがう？
// 3. D で全部忘れたあと、何日で「起きる時こく」がまた分かる？ 分からないままにするには、どの部屋をどうする？
// 4. お客さん、いっしょに住む人、修理の人。だれに、何を、いつ見せてよいかを決めよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let old = true, none = true, all = { fine: [3, 3, 3, 3, 3], keep: [4, 3, 2, 1, 0], who: 0 }, M = []; for (let d = 0; d < 50; d++) { note12(M, all, d, plan12(3, d)); M = forget12(M, all, d); for (let m of M) if (d - m.d >= KEEP12[all.keep[m.r]]) old = false; } check('期限のすぎた記録は、1 つも残らない', old && !M.some((m) => m.r === 4) && M.some((m) => m.r === 0 && m.d === 20) && !M.some((m) => m.r === 0 && m.d === 19));
  let off = { fine: [1, 1, 0, 1, 0], keep: [4, 4, 4, 4, 4] }, Q = []; for (let d = 0; d < 20; d++) note12(Q, off, d, plan12(3, d)); if (Q.some((m) => m.r === 2 || m.r === 4)) none = false; check('「見ない」部屋の記録は、はじめから作られない', none); let up = true, lev = true, fl = [], pu = 0, pe = 0; for (let k = 1; k <= 30; k++) { let A = []; for (let d = 0; d < k; d++) note12(A, all, d, plan12(5, d)); let u = gain12(A), e = bare12(A, 0); if (u <= pu || e <= pe || u > 1) up = false; fl.push([u, e]); pu = u; pe = e; } check('残す記録がふえると、役立ちも、分かる量もふえる', up);
  check('役立ちは頭打ち、分かる量はふえつづける', fl[29][0] - fl[14][0] < 0.12 && fl[29][1] > fl[14][1] * 1.8); for (let f = 1; f < 3; f++) { let A = [], B = []; note12(A, { fine: rangeN(5).map(() => f) }, 0, plan12(5, 0)); note12(B, { fine: rangeN(5).map(() => f + 1) }, 0, plan12(5, 0)); if (gain12(B) <= gain12(A) || bare12(B, 0) <= bare12(A, 0) || bare12(A, 2) <= bare12(A, 0)) lev = false; } check('くわしく見るほど、見られる人が多いほど、分かる量はふえる', lev);
  let e1 = 0, e14 = 0; for (let s = 1; s <= 40; s++) { let A = []; for (let d = 0; d < 14; d++) note12(A, all, d, plan12(s, d)); e14 += Math.abs(wake12(A).t - 6.5) / 40; e1 += Math.abs(wake12(A.filter((m) => m.d === 0)).t - 6.5) / 40; } check('日数がふえるほど、起きる時こくは正しく当てられてしまう', e14 < e1 * 0.5 && e14 < 0.15); check('記録がなければ、何も当てられない', wake12([]) === null && gain12([]) === 0 && bare12([], 2) === 0); reportSelfTest();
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(250, 243, 228); rect(g.x, g.y, g.w, g.h, 4);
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
