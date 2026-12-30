// ============================================
// 15 まるごと試す小さな研究室 ─ 2 つの画面案をえらび、計画 → 合成の参加者 → 分析 → 結論の文まで、1 つの流れで。このシリーズの道具のまとめ。
// 計画：同じ人か別の人か（04）、順番は半分ずつ（05）、何人か。記録：時間（06）、できたか（00）、SUS（08）。分析：時間の比の 95 % 区間（07）。
// 結論の文は、区間が「差なし」と「気にならない差（±10 %）」のどこにあるかだけで決める。言いすぎない文にするため、決まりは先に作っておく。
// ← → くらべる 2 案　↑↓ 人数　Z 同じ人 ／ 別の人　N 別の参加者　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const PLAN15 = [{ name: 'いまの画面', sec: 60, ok: 0.82, sus: 62, tone: SUMI, busy: 0.9, scr: 3 }, { name: '1 枚にまとめる', sec: 47, ok: 0.86, sus: 71, tone: AOI, busy: 0, scr: 2 }, { name: '大きな文字', sec: 58, ok: 0.94, sus: 73, tone: YUKA, busy: 0, scr: 1 }, { name: '絵で案内', sec: 60, ok: 0.82, sus: 76, tone: KARA, busy: 0.4, scr: 0 }];   // ★ 植えつけた答え（時間の中央値、できる割合、SUS）
const PAIR15 = [[0, 1], [0, 2], [0, 3], [1, 3], [0, 0]], CARE15 = 0.1, WARM15 = 0.92, NIGHT15 = ['計画', '参加者', '分析', '結論'];   // 最後の組は「同じ案どうし」：道具の点検。慣れで 2 回目は 0.92 倍
let pair15 = 0, many15 = 24, same15 = true, seed15 = 1, clock15 = 0, lab15 = null, res15 = null, rep15 = { n: 0, hit: 0, cover: 0 };

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart15(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart15() { pair15 = 0; many15 = 24; same15 = true; seed15 = 1; fresh15(); }
function fresh15() { let [a, b] = PAIR15[pair15]; lab15 = invite15(1500 + seed15, PLAN15[a], PLAN15[b], many15, same15); res15 = judge15(lab15, same15); rep15 = { n: 0, hit: 0, cover: 0 }; clock15 = 0; }

// ---- 参加者を集めて、ためしてもらう（合成）
function one15(q, u, late) { return { sec: q.sec * Math.exp(0.32 * u + 0.25 * randn()) * (late ? WARM15 : 1), ok: rnd() < q.ok, sus: clampv(Math.round((q.sus - 6 * u + 11 * randn()) / 2.5) * 2.5, 0, 100) }; }   // u = 人ごとの速さ
function invite15(s, A, B, n, same) {    // 同じ人なら n 人が両方（半分は B が先）。別の人なら n 人を半分ずつ
  rngPush(s); let out = rangeN(n).map((i) => { let u = randn(), k = i % 2; if (!same) { let r = one15(k ? B : A, u, false); return k ? { b: r, k } : { a: r, k }; } let first = one15(k ? B : A, u, false), next = one15(k ? A : B, u, true); return k ? { a: next, b: first, k } : { a: first, b: next, k }; }); rngPop(); return out;
}
function judge15(lab, same) {            // 時間の比 B ÷ A（対数の差の t 区間をもどす）、できた割合、SUS の差
  let L = (r) => Math.log(r.sec), A = lab.filter((q) => q.a).map((q) => q.a), B = lab.filter((q) => q.b).map((q) => q.b), t = same ? tOne(lab.map((q) => L(q.b) - L(q.a))) : tTwo(A.map(L), B.map(L)), s = same ? tOne(lab.map((q) => q.b.sus - q.a.sus)) : tTwo(A.map((r) => r.sus), B.map((r) => r.sus)), ok = (x) => x.filter((r) => r.ok).length; return { r: Math.exp(t.d), lo: Math.exp(t.lo), hi: Math.exp(t.hi), p: t.p, sus: s, ok: [ok(A), A.length, ok(B), B.length] };
}
function verdict15(lo, hi) {             // 0 結論なし、1 B が速い（大きさは不明）、2 B が気になるほど速い、3 ほぼ同じ、−1・−2 は A
  if (hi < 1 - CARE15) return 2; if (lo > 1 / (1 - CARE15)) return -2; if (lo > 1 - CARE15 && hi < 1 / (1 - CARE15)) return 3; if (hi < 1) return 1; if (lo > 1) return -1; return 0;
}
function words15(r, a, b, n, same) {     // 結論の文を、決まりだけで作る
  let v = verdict15(r.lo, r.hi), pc = (x) => (x < 1 ? fmtN(100 * (1 - x), 0) + ' % 短い' : fmtN(100 * (x - 1), 0) + ' % 長い'), rng = '95 % 区間：' + pc(r.lo) + ' 〜 ' + pc(r.hi), first = { 0: '時間は、どちらが短いか決められない。', 1: '「' + b + '」のほうが短いらしい。ただし、気になるほどの差かは、まだわからない。', 2: '「' + b + '」のほうが、気になるほど短い。', 3: '時間の差は、あっても 10 % まで。ほぼ同じと言ってよい。', '-1': '「' + a + '」のほうが短いらしい。ただし、気になるほどの差かは、まだわからない。', '-2': '「' + a + '」のほうが、気になるほど短い。' }[v];
  return ['「' + a + '」と「' + b + '」を、' + (same ? '同じ ' + n + ' 人' : '合わせて ' + n + ' 人（半分ずつ）') + 'でくらべた。', first + '（' + rng + '）', r.sus.lo > 0 ? '満足（SUS）は、' + '「' + b + '」のほうが ' + fmtN(r.sus.d, 0) + ' 点高い。' : r.sus.hi < 0 ? '満足（SUS）は、' + '「' + a + '」のほうが ' + fmtN(-r.sus.d, 0) + ' 点高い。' : '満足（SUS）の差は、はっきりしない。'];
}

function draw() {
  let dt = frameSec(); clock15 += dt; if (autoOn && clock15 > 15) { let r = seed15 + 1; pair15 = (pair15 + 1) % 5; same15 = r % 4 !== 0; many15 = [24, 16, 40][r % 3]; seed15 = r; fresh15(); } let stage = clock15 < 1.6 ? 0 : clock15 < 7 ? 1 : clock15 < 9.5 ? 2 : 3, go = clampv((clock15 - 1.6) / 5.2, 0, 1), [ia, ib] = PAIR15[pair15], A = PLAN15[ia], B = PLAN15[ib], na = A.name, nb = ia === ib ? 'その写し' : B.name, tb = ia === ib ? [90, 100, 120] : B.tone;
  for (let i = 0; i < 6; i++) if (rep15.n < 3000) { let r = judge15(invite15(90000 + 31 * seed15 + rep15.n, A, B, many15, same15), same15); rep15.n++; if (r.p < 0.05) rep15.hit++; if (r.lo <= B.sec / A.sec && B.sec / A.sec <= r.hi) rep15.cover++; }
  noteBg(); hudTitle('まるごと試す小さな研究室', '← → くらべる 2 案　↑↓ 人数　Z 同じ人 ／ 別の人　N 別の参加者　A 自動　R はじめから　S 画像を保存');
  let y = 126, H = height - y - 34, w = width - 62; NIGHT15.forEach((s, k) => { let X = 32 + (k * w) / 4, on = k === stage, W = w / 4 - 12; noStroke(); fill(...(k < stage ? YUKA : on ? AKA : LINEC)); beginShape(); vertex(X, 84); vertex(X + W - 10, 84); vertex(X + W + 4, 99); vertex(X + W - 10, 114); vertex(X, 114); vertex(X + 12, 99); endShape(CLOSE); say(k + 1 + ' ' + s, X + W / 2, 104, k <= stage ? PANEL : DIMC, 15, CENTER); });
  // ---- 左：計画の紙
  let lw = w * 0.25, h1 = H * 0.6; sheet(32, y, lw, h1, '計画'); let ph = Math.min(h1 * 0.42, 170), pw = ph * 0.56; appPic(32 + lw * 0.27 - pw / 2, y + 44, pw, ph, A.scr, A.tone, A.busy); appPic(32 + lw * 0.73 - pw / 2, y + 44, pw, ph, B.scr, tb, B.busy); say('A', 32 + lw * 0.27, y + 64 + ph, A.tone, 17, CENTER); say('B', 32 + lw * 0.73, y + 64 + ph, tb, 17, CENTER); say(na, 32 + lw * 0.27, y + 83 + ph, INK, 13, CENTER); say(nb, 32 + lw * 0.73, y + 83 + ph, INK, 13, CENTER);
  [['人', (same15 ? '同じ ' : '半分ずつ ') + many15 + ' 人'], ['順番', same15 ? '半分は A から、半分は B から' : '1 人 1 つだけ'], ['はかる', '時間・できたか・SUS'], ['気になる差', '時間が 10 % 以上']].forEach(([a, b], k) => { let Y = y + 112 + ph + k * 25; if (Y > y + h1 - 8) return; say(a, 50, Y, YUKA, 13); say(b, 126, Y, INK, 13); });
  // ---- まん中：部屋
  let mx = 32 + lw + 16, mw = w * 0.45, cols = Math.min(10, Math.ceil(Math.sqrt(many15 * 1.7))), rows = Math.ceil(many15 / cols), cw = (mw - 40) / cols, ch = (h1 - 84) / rows; sheet(mx, y, mw, h1, '参加者の部屋（合成の ' + many15 + ' 人）'); let sp = Math.min(48, ch * 0.62, cw * 0.72);
  lab15.forEach((q, i) => { let X = mx + 20 + cw * ((i % cols) + 0.5), Y = y + 44 + ch * (Math.floor(i / cols) + 0.86), seq = same15 ? (q.k ? ['b', 'a'] : ['a', 'b']) : [q.k ? 'b' : 'a'], tot = sumOf(seq.map((s) => q[s].sec)), t = go * 230, cur = seq[0], left = t; if (seq.length > 1 && t > q[seq[0]].sec) { cur = seq[1]; left = t - q[seq[0]].sec; } let done = t >= tot || go >= 1, c = cur === 'a' ? A.tone : tb; personPic(X - sp * 0.12, Y, sp, stage === 0 ? mixCol(c, PANEL, 0.6) : c, 235); noStroke(); fill(...KARA, 130); rect(X - sp * 0.55, Y, sp * 1.1, 4, 2); fill(50, 54, 70); rect(X + sp * 0.26, Y - sp * 0.42, sp * 0.24, sp * 0.4, 2); fill(...(stage === 0 ? LINEC : mixCol(c, PANEL, 0.25))); rect(X + sp * 0.29, Y - sp * 0.38, sp * 0.18, sp * 0.31, 1); hbar(X - sp * 0.5, Y + 8, sp, 4, stage ? (done ? 1 : left / q[cur].sec) : 0, c); if (done && stage) { let ok = seq.every((s) => q[s].ok); say(ok ? '✓' : '△', X + sp * 0.4, Y - sp * 0.55, ok ? OKC : AKA, 15, CENTER); } });
  say('色 = いま使っている案　✓ = できた　△ = できない案があった', mx + 16, y + h1 - 12, DIMC, 13);
  // ---- 右：分析
  let sx = mx + mw + 16, sw = width - sx - 30, n = stage < 1 ? 0 : Math.max(0, Math.floor(go * many15)), X = (v) => sx + 20 + ((clampv(Math.log(v), Math.log(0.45), Math.log(2.2)) - Math.log(0.45)) / Math.log(2.2 / 0.45)) * (sw - 40); sheet(sx, y, sw, h1, '分析：B の時間は、A の何倍？'); noStroke(); fill(...PALEB, 170); rect(X(1 - CARE15), y + 44, X(1 / (1 - CARE15)) - X(1 - CARE15), h1 * 0.5); stroke(...INK); strokeWeight(1.5); line(X(1), y + 44, X(1), y + 44 + h1 * 0.5); let ay = y + 44 + h1 * 0.5; line(sx + 16, ay, sx + sw - 16, ay); [0.5, 0.7, 1, 1.4, 2].forEach((v) => say(v + ' 倍', X(v), ay + 18, DIMC, 12, CENTER)); say('← B が速い', sx + 16, ay + 38, tb, 13); say('A が速い →', sx + sw - 16, ay + 38, A.tone, 13, RIGHT);
  let bin = {}; if (same15) lab15.slice(0, n).forEach((q) => { let r = q.b.sec / q.a.sec, b = Math.round(X(r) / 11), k = (bin[b] = (bin[b] || 0) + 1); noStroke(); fill(...(r < 1 ? tb : A.tone), 190); ellipse(X(r), ay - 6 - (k - 1) * 11, 10, 10); }); else { let ga = Math.exp(meanOf(lab15.filter((q) => q.a).map((q) => Math.log(q.a.sec)))); lab15.slice(0, n).forEach((q) => { let r = (q.a || q.b).sec / ga, b = Math.round(X(r) / 11) + (q.k ? 1000 : 0), k = (bin[b] = (bin[b] || 0) + 1); noStroke(); fill(...(q.k ? tb : A.tone), 190); ellipse(X(r), ay - 6 - (k - 1) * 11 - (q.k ? 0 : h1 * 0.2), 10, 10); }); }
  if (stage >= 2) { let u = smooth01((clock15 - 7) / 1), cy = ay - h1 * 0.4; stroke(...AKA); strokeWeight(7); line(X(res15.r) + (X(res15.lo) - X(res15.r)) * u, cy, X(res15.r) + (X(res15.hi) - X(res15.r)) * u, cy); noStroke(); fill(...INK); ellipse(X(res15.r), cy, 13, 13); say(fmtN(res15.r, 2) + ' 倍（' + fmtN(res15.lo, 2) + '〜' + fmtN(res15.hi, 2) + '）', sx + 20, ay + 66, AKA, 16); let o = res15.ok; say('できた：A ' + o[0] + ' ／ ' + o[1] + ' 人　B ' + o[2] + ' ／ ' + o[3] + ' 人', sx + 20, ay + 92, INK, 14); say('SUS の差 ' + (res15.sus.d > 0 ? '+' : '') + fmtN(res15.sus.d, 1) + ' 点（' + fmtN(res15.sus.lo, 1) + '〜' + fmtN(res15.sus.hi, 1) + '）', sx + 20, ay + 116, INK, 14); }
  say(same15 ? '点 = 1 人の「B ÷ A」' : '点 = 1 人の時間（A の幾何平均を 1 倍として）', sx + 16, y + h1 - 12, DIMC, 13);
  // ---- 下左：結論
  let yy = y + h1 + 16, hh = H - h1 - 16, bw = w * 0.62; sheet(32, yy, bw, hh, '結論の文（決まりだけで作る）'); if (stage === 3) { let left = Math.floor((clock15 - 9.5) * 45), Y = yy + 58; words15(res15, na, nb, many15, same15).forEach((s, k) => { let t = s.slice(0, Math.max(0, left)); left -= s.length; textSize(17); if (t) sayBox(t, 50, Y, bw - 40, k === 1 ? AKA : INK, 17); Y += textWidth(s) > bw - 44 ? 54 : 32; }); } else say(['まず、何をくらべ、どんな差なら気になるかを決める。', '結果はまだ見ない。とちゅうで見て、やめ時を決めない。', '1 つの数ではなく、幅で見る。'][stage], 50, yy + 58, DIMC, 16); say('合成の参加者の結果。本当の画面と、本当の人で確かめよう', 50, yy + hh - 14, DIMC, 13);
  // ---- 下右：この計画の力
  let rx = 32 + bw + 16, rw = width - rx - 30, pw15 = rep15.hit / Math.max(1, rep15.n), truth = B.sec / A.sec; sheet(rx, yy, rw, hh, 'この計画を ' + rep15.n + ' 回くり返すと'); say(truth === 1 ? '差がないのに「ある」と言う割合' : '本当の差を見つける割合', rx + 16, yy + 58, INK, 14); hbar(rx + 16, yy + 68, rw - 100, 14, pw15, truth === 1 ? AKA : AOI); say(fmtN(100 * pw15, 0) + ' %', rx + rw - 16, yy + 81, INK, 18, RIGHT); stroke(...KARA); strokeWeight(2.5); let m8 = rx + 16 + (rw - 100) * (truth === 1 ? 0.05 : 0.8); line(m8, yy + 63, m8, yy + 87); say('区間が本当の比（' + fmtN(truth, 2) + ' 倍）をふくむ割合', rx + 16, yy + 112, INK, 14); say(fmtN((100 * rep15.cover) / Math.max(1, rep15.n), 0) + ' %', rx + rw - 16, yy + 112, INK, 16, RIGHT); sayBox(truth === 1 ? '時間は同じと植えつけた組。5 % 前後（黄の線）なら、道具は正しく働いている。' : '黄の線 = 80 %。届かないなら、人数をふやすか、同じ人でくらべる。', rx + 16, yy + 138, rw - 30, DIMC, 13);
  say('参加者も記録もすべて合成。植えつけた答えを知っているから、研究室の道具を点検できる', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function keyPressed() {
  if (commonKey('usability-lab', restart15)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) pair15 = (pair15 + (key === RIGHT_ARROW ? 1 : 4)) % 5; else if (key === UP_ARROW || key === DOWN_ARROW) many15 = clampv(many15 + (key === UP_ARROW ? 4 : -4), 8, 60); else if (key === 'z' || key === 'Z') same15 = !same15; else if (key === 'n' || key === 'N') seed15++; else return false;
  fresh15(); autoOn = false; return false;
}

// やってみよう
// 1. 5 組目（同じ案どうし）で、下右の割合が 5 % 前後になるのを待とう。何のための点検？
// 2. 「別の人」にして 1 組目を。80 % に届かせるには、何人いる？
// 3. 「絵で案内」は、時間が同じで SUS だけ高い。採用する？ 何を大事にするかを先に決めて話そう。
// 4. ★ PLAN15 に自分の 2 案を書き、CARE15（気になる差）も自分で決めよう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let rate = (a, b, n, same, R, s0) => { let h = 0, c = 0, t = PLAN15[b].sec / PLAN15[a].sec; for (let i = 0; i < R; i++) { let r = judge15(invite15(s0 + i, PLAN15[a], PLAN15[b], n, same), same); if (r.p < 0.05) h++; if (r.lo <= t && t <= r.hi) c++; } return [h / R, c / R]; };
  let p = rate(0, 1, 40, true, 400, 1000), q = rate(0, 1, 12, true, 400, 2000), z = rate(0, 0, 24, true, 2500, 3000), y = rate(0, 0, 24, false, 2500, 9000), o = rate(0, 1, 40, false, 400, 20000); check('植えつけた差（60 秒と 47 秒）は、同じ 40 人なら 9 割以上の回で見つかる', p[0] > 0.9); check('差がなければ「ある」と言うのは、およそ 5 %（同じ人でも、別の人でも）', near(z[0], 0.05, 0.02) && near(y[0], 0.05, 0.02)); check('人数が多いほど、同じ人でくらべるほど、見つかりやすい', p[0] > q[0] + 0.1 && p[0] > o[0] + 0.1); check('95 % 区間は、本当の比を 93〜97 % でふくむ', near(z[1], 0.95, 0.02) && near(y[1], 0.95, 0.02));
  let ok = rangeN(300).every((s) => { let r = judge15(invite15(s, PLAN15[0], PLAN15[(s % 3) + 1], 16, true), true), v = verdict15(r.lo, r.hi); return Math.abs(v) === 1 || Math.abs(v) === 2 ? r.p < 0.05 && (v > 0 ? r.r < 1 : r.r > 1) : v === 0 ? r.p >= 0.05 : true; }); check('「速い」と書くのは、区間が 1 倍をふくまないときだけ', ok); check('結論の決まり：区間の場所ごとに 6 通り', [[0.6, 0.8, 2], [0.8, 0.97, 1], [0.95, 1.05, 3], [0.7, 1.3, 0], [1.05, 1.4, -1], [1.2, 1.6, -2]].every(([a, b, v]) => verdict15(a, b) === v));
  let big = judge15(invite15(7, PLAN15[0], PLAN15[3], 4000, true), true); check('4000 人なら、植えつけた値がもどる（時間は 1 倍、SUS は +14 点）', near(big.r, 1, 0.02) && near(big.sus.d, 14, 1)); let h = () => intHash([invite15(3, PLAN15[0], PLAN15[1], 10, true).map((v) => v.a.sec)]); check('同じ種なら、同じ参加者', h() === h()); reportSelfTest();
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
function noteBg() {                      // 実験ノートのページ：方眼と、赤い線と、とじ穴
  background(...KAMI); let c = drawingContext; c.save(); c.lineWidth = 1; c.beginPath(); for (let x = 32.5; x < width; x += 24) { c.moveTo(x, 0); c.lineTo(x, height); } for (let y = 8.5; y < height; y += 24) { c.moveTo(0, y); c.lineTo(width, y); }
  c.strokeStyle = 'rgba(88,128,190,0.13)'; c.stroke(); c.beginPath(); c.moveTo(20.5, 0); c.lineTo(20.5, height); c.strokeStyle = 'rgba(206,66,62,0.35)'; c.stroke(); c.fillStyle = 'rgba(70,60,50,0.22)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(10, (height * (k + 0.5)) / 6, 5, 0, 7); c.fill(); } c.restore();
}
function hudTitle(t, sub) {             // 左上の見出しと操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 38); let w = textWidth(t); stroke(...AKA); strokeWeight(2.5); line(30, 45, 30 + w, 44); noStroke();
  fill(...DIMC); textSize(13); textLeading(18); text(sub, 30, 63, width - 60);
}
function sheet(x, y, w, h, ttl) {        // ノートにはった 1 枚の紙（ttl = 見出し）
  noStroke(); fill(70, 60, 40, 34); rect(x + 3, y + 4, w, h, 5); fill(...PANEL); stroke(...LINEC); strokeWeight(1); rect(x, y, w, h, 5); noStroke(); fill(...YUKA, 90); rect(x + w - 70, y - 6, 46, 13, 1);
  if (ttl) say(ttl, x + 16, y + 26, INK, 16);
}
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
let wrapBox = new Map();                 // 折り返した行を覚えておく（同じ文字なら、もう一度はからない）
function wrapText(s, w, sz) {            // 幅 w で折り返す。「。」や「）」を行の頭に置かず、数と単位を離さない
  let id = sz + '|' + Math.round(w) + '|' + s, L = wrapBox.get(id); if (L) return L; textSize(sz); L = ['']; for (let t of s.match(/[「（]*[0-9A-Za-zρστ.,+−]+(?: ?[%秒人回日点倍個])?[、。」）]*|[「（]*.[、。」）！？…]*/gu) || []) { if (L[L.length - 1] && textWidth(L[L.length - 1] + t.replace(/[、。]+$/, '')) > w) L.push(t.trimStart()); else L[L.length - 1] += t; }
  if (wrapBox.size > 400) wrapBox.clear(); wrapBox.set(id, L); return L;
}
function sayBox(s, x, y, w, col, sz) { sz = sz || 14; wrapText(s, w, sz).forEach((t, i) => say(t, x, y + 5 + i * sz * 1.45, col, sz)); }   // 折り返す文字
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
// ---- 統計の小さな道具（相関、ばらつき、ハッシュ）
function rmsOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return a.length ? Math.sqrt(s / a.length) : 0; }
function varOf(a) { let m = meanOf(a), s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return a.length ? s / a.length : 0; }
function corrOf(a, b) {                // 相関係数（−1〜1）
  let ma = meanOf(a), mb = meanOf(b), sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < a.length; i++) { let x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
function normCdf(z) {                 // 標準正規分布の、z より下の確率（誤差関数の近似。誤差は 1e-7 くらい）
  let t = 1 / (1 + 0.5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2;
  let e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - e / 2 : e / 2;
}
function normInv(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (normCdf(m) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
function sdOf(a) { return a.length > 1 ? Math.sqrt((varOf(a) * a.length) / (a.length - 1)) : 0; }   // 標準偏差（n − 1 で割る）
function quantOf(a, q) { let s = Array.from(a).sort((x, y) => x - y), p = clampv(q, 0, 1) * (s.length - 1), i = Math.floor(p); return s.length ? s[i] + (p - i) * ((i + 1 < s.length ? s[i + 1] : s[i]) - s[i]) : NaN; }   // 分位点（0.5 なら中央値）
// ---- t 分布（少ない人数の平均をくらべるための分布）
function lnGamma(z) { let g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5], x = z, t = z + 5.5, s = 1.000000000190015; t -= (z + 0.5) * Math.log(t); for (let v of g) s += v / ++x; return -t + Math.log((2.5066282746310005 * s) / z); }   // ガンマ関数の対数
function betaInc(x, a, b) {              // 不完全ベータ関数（連分数）
  if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(1 - x, b, a);
  let front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a, f = 1, c = 1, d = 0, tiny = 1e-300;
  for (let i = 0; i <= 200; i++) { let m = i >> 1, u = i === 0 ? 1 : i % 2 === 0 ? (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)) : (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; f *= c * d; if (Math.abs(1 - c * d) < 1e-12) break; }
  return front * (f - 1);
}
function tCdf(t, nu) { let p = 0.5 * betaInc(nu / (nu + t * t), nu / 2, 0.5); return t > 0 ? 1 - p : p; }   // 自由度 nu の t 分布の、t より下の確率
function tInv(p, nu) { let a = -400, b = 400; for (let i = 0; i < 70; i++) { let m = (a + b) / 2; if (tCdf(m, nu) < p) a = m; else b = m; } return (a + b) / 2; }   // その逆（2 分探索）
function tTwo(a, b) {                    // 2 つの組の平均の差（b − a）の t 検定。同じばらつきを仮定。95 % 区間つき
  let na = a.length, nb = b.length, nu = na + nb - 2, sp = Math.sqrt((varOf(a) * na + varOf(b) * nb) / nu), se = sp * Math.sqrt(1 / na + 1 / nb), d = meanOf(b) - meanOf(a), h = tCrit(nu) * se; return { d, se, nu, lo: d - h, hi: d + h, p: se > 0 ? 2 * tCdf(-Math.abs(d / se), nu) : 1 };
}
function tOne(x) { let n = x.length, nu = n - 1, se = sdOf(x) / Math.sqrt(n), d = meanOf(x), h = tCrit(nu) * se; return { d, se, nu, lo: d - h, hi: d + h, p: se > 0 ? 2 * tCdf(-Math.abs(d / se), nu) : 1 }; }   // 1 つの組（同じ人の差）の t 検定
let tCritBox = {};
function tCrit(nu) { return tCritBox[nu] || (tCritBox[nu] = tInv(0.975, nu)); }   // 両側 5 % の点（一度計算したら覚えておく）
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(252, 250, 241); rect(g.x, g.y, g.w, g.h, 6);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(String(+v.toPrecision(4)).replace('-', '−'), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(String(+v.toPrecision(4)).replace('-', '−'), g.x - 5, gY(g, v));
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
// ---- 絵の道具：参加者と、ためす画面（「植物園のきっぷ」という、作りものの画面）
function clipBox(x, y, w, h, r, f) { let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); f(); c.restore(); }   // f の絵を、角のまるい枠の中だけに
function personPic(x, y, s, col, a) {    // 合成の参加者。(x, y) = 足もとのまん中、s = 高さ
  noStroke(); fill(...col, a === undefined ? 255 : a); ellipse(x, y - s * 0.8, s * 0.38, s * 0.38); beginShape(); for (let k = 0; k <= 12; k++) { let u = Math.PI + (Math.PI * k) / 12; vertex(x + Math.cos(u) * s * 0.33, y - s * 0.24 + Math.sin(u) * s * 0.32); } vertex(x + s * 0.33, y); vertex(x - s * 0.33, y); endShape(CLOSE);
}
function sprig(x, y, s, a, col) {        // ユーカリの小枝。(x, y) = 根もと、a = 向き
  push(); translate(x, y); rotate(a); noFill(); stroke(...(col || YUKA)); strokeWeight(Math.max(1, s * 0.02)); line(0, 0, 0, -s); noStroke(); for (let k = 1; k <= 5; k++) for (let q of [-1, 1]) { push(); translate(0, (-s * k) / 5.4); rotate(q * 0.95); fill(...mixCol(col || YUKA, PANEL, 0.1 + 0.07 * k)); ellipse(0, -s * 0.12, s * (0.17 - 0.014 * k), s * (0.25 - 0.018 * k)); pop(); } pop();
}
const SCR = ['入口', '日にち', '人数', '名前', '支払い', 'できた'];
function appPic(x, y, w, h, scr, tone, busy) {   // ためす画面 1 枚。scr = SCR の番号、tone = 色、busy = ごちゃごちゃさ 0〜1
  let u = w / 100, L = (a, b, c, d, r) => rect(x + a * u, y + b * u, c * u, d * u, (r === undefined ? 2 : r) * u), pale = mixCol(tone, PANEL, 0.78), mid = mixCol(tone, PANEL, 0.45), hh = h / u; noStroke(); fill(50, 54, 70); rect(x - 4, y - 4, w + 8, h + 8, 9); fill(255); rect(x, y, w, h, 6);
  clipBox(x, y, w, h, 6, () => {
    noStroke(); fill(...tone); L(0, 0, 100, 15, 0); fill(255); L(6, 6, 30, 3.4, 1.5); L(86, 4.5, 8, 1.6, 0.5); L(86, 7.5, 8, 1.6, 0.5); if (busy > 0) { fill(...KARA, 150); for (let k = 0; k < Math.round(busy * 4); k++) L(6 + k * 23, 17, 20, 7, 1); }
    let t = busy > 0 ? 28 : 22, go = () => { fill(...tone); L(18, hh - 19, 64, 11, 5); fill(255); L(38, hh - 15.2, 24, 3, 1); }; fill(...pale);
    if (scr === 0) { L(8, t, 84, 44, 4); push(); translate(x + 50 * u, y + (t + 42) * u); scale(u); sprig(0, 0, 36, -0.35, tone); sprig(0, 0, 38, 0.4, tone); pop(); fill(...mid); L(8, t + 50, 60, 4); L(8, t + 58, 74, 3); L(8, t + 64, 48, 3); go(); }
    if (scr === 1) { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { fill(...(r * 7 + c === 17 ? tone : (r * 5 + c * 3) % 7 < 2 ? [228, 226, 220] : pale)); L(8 + c * 12.2, t + 8 + r * 13, 10.4, 11); } fill(...mid); L(30, t, 40, 4); go(); }
    if (scr === 2) { for (let r = 0; r < 3; r++) { fill(...mid); L(8, t + 6 + r * 24, 30, 5); fill(...pale); ellipse(x + 54 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); ellipse(x + 86 * u, y + (t + 8 + r * 24) * u, 14 * u, 14 * u); fill(...tone); L(50.5, t + 7.2 + r * 24, 7, 1.7, 0); L(82.5, t + 7.2 + r * 24, 7, 1.7, 0); L(85.2, t + 4.5 + r * 24, 1.7, 7, 0); L(67, t + 3 + r * 24, 6, 10, 1); } go(); }
    if (scr === 3 || scr === 4) { let n = scr === 3 ? 4 : 3; if (scr === 4) { fill(...mid); L(14, t, 72, 32, 4); fill(...KARA); L(20, t + 8, 11, 8, 1); fill(255); L(20, t + 21, 46, 3); } let b = scr === 4 ? t + 38 : t; for (let r = 0; r < n; r++) { fill(...mid); L(8, b + r * 18, 26, 3); fill(...pale); L(8, b + 5 + r * 18, 84, 9); } go(); }
    if (scr === 5) { fill(...tone); ellipse(x + 50 * u, y + h * 0.42, 46 * u, 46 * u); noFill(); stroke(255); strokeWeight(5 * u); polyline([[x + 39 * u, y + h * 0.42], [x + 47 * u, y + h * 0.42 + 9 * u], [x + 62 * u, y + h * 0.42 - 9 * u]]); noStroke(); fill(...mid); L(20, hh * 0.42 + 32, 60, 5); L(30, hh * 0.42 + 42, 40, 3); }
  });
}
function handPic(x, y, s, col) { noStroke(); fill(...col, 70); ellipse(x, y, s * 1.7, s * 1.7); fill(...col); ellipse(x, y, s * 0.7, s * 0.7); }   // ゆびでさわっている所
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? YUKA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
