// ============================================
// 07 差の大きさを幅で言う ─ 「差がある（p < 0.05）」だけでは、1 秒の差か 20 秒の差かわからない。「だいたい 2〜10 秒速い」と、幅（95 % 信頼区間）で言おう。
// 1 人ずつの差（A の秒 − B の秒）をならべ、平均の区間を 2 つの方法で作る：t 分布を使う方法と、記録をくじ引きし直すブートストラップ（パーセンタイル法）。
// 「95 %」の意味：同じ調査を 100 回くり返すと、およそ 95 回は区間が本当の値をふくむ。少人数のブートストラップや、かたよった形のデータでは、95 % に届かない。
// ← → 人数　↑↓ 本当の差　Z t ／ ブートストラップ　D データの形　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const SD07 = 10, CARE07 = 3, BOOT07 = 300;   // 1 人ずつの差のばらつき（秒）、★ 気にならない差（秒。先に決めておく）、くじ引きし直す回数
let many07 = 12, gap07 = 6, boot07 = false, skew07 = false, seed07 = 1, clock07 = 0, now07 = null, runs07 = [], tally07 = { n: 0, t: 0, b: 0 }, wait07 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart07(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart07() { many07 = 12; gap07 = 6; boot07 = false; skew07 = false; seed07 = 1; clock07 = 0; fresh07(); }
function fresh07() { now07 = study07(7000 + seed07, many07, gap07, skew07); runs07 = []; tally07 = { n: 0, t: 0, b: 0 }; }

// ---- 1 回の調査：n 人の「差」と、2 つの区間
function study07(s, n, gap, skew) { rngPush(s); let x = rangeN(n).map(() => gap + SD07 * noise07(skew)), t = tOne(x), b = bootCi07(x, BOOT07); rngPop(); return { x, t, b }; }
function noise07(skew) { if (!skew) return randn(); let s = 0.9, m = Math.exp((s * s) / 2), v = Math.exp(s * s) * (Math.exp(s * s) - 1); return (Math.exp(s * randn()) - m) / Math.sqrt(v); }   // 平均 0、標準偏差 1（skew なら右に長い形）
function bootCi07(x, B) {                // 記録から、同じ人数を「戻しながら」くじ引きして平均。B 回の平均の、下から 2.5 % と 97.5 %
  let n = x.length, m = new Float64Array(B); for (let i = 0; i < B; i++) { let s = 0; for (let k = 0; k < n; k++) s += x[Math.floor(rnd() * n)]; m[i] = s / n; } m.sort(); let q = (u) => { let p = u * (B - 1), i = Math.floor(p); return m[i] + (p - i) * (m[Math.min(B - 1, i + 1)] - m[i]); }; return { lo: q(0.025), hi: q(0.975) };
}
function verdict07(lo, hi) {             // 区間から言えること。0 と「気にならない差」の両方とくらべる
  if (lo > CARE07) return ['B が、気になるほど速い', 2]; if (hi < -CARE07) return ['A が、気になるほど速い', 2]; if (lo > -CARE07 && hi < CARE07) return ['差は気にならない大きさ', 3]; if (lo > 0) return ['B が速いらしい。気になる大きさかは、まだ不明', 1]; if (hi < 0) return ['A が速いらしい。気になる大きさかは、まだ不明', 1]; return ['まだ、どちらとも言えない', 0];
}

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock07 / 5); clock07 += dt; let r = Math.floor(clock07 / 5); if (q !== r) { [many07, gap07, boot07, skew07] = [[12, 6, false, false], [12, 6, true, false], [60, 6, false, false], [12, 6, false, true], [60, 1, false, false]][r % 5]; seed07++; fresh07(); } }
  let reps = many07 > 40 ? 3 : 6; if (tally07.n < 6000) for (let i = 0; i < reps; i++) { let s = study07(100000 + 7919 * seed07 + tally07.n, many07, gap07, skew07), a = s.t.lo <= gap07 && gap07 <= s.t.hi, b = s.b.lo <= gap07 && gap07 <= s.b.hi; tally07.n++; if (a) tally07.t++; if (b) tally07.b++; if (runs07.length < 100) runs07.push({ t: [s.t.lo, s.t.hi, a], b: [s.b.lo, s.b.hi, b] }); }
  noteBg(); hudTitle('差の大きさを幅で言う', '← → 人数　↑↓ 本当の差　Z t ／ ブートストラップ　D データの形　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let y = 86, H = height - y - 34, h = H * 0.47, w = width - 62, L = -22, U = 34, X = (v) => 190 + ((clampv(v, L, U) - L) / (U - L)) * (w - 316), ci = boot07 ? now07.b : now07.t, vd = verdict07(ci.lo, ci.hi), vc = [DIMC, KARA, OKC, AOI][vd[1]], ry = y + h - 82; sheet(32, y, w, h, many07 + ' 人の「差」のものさし：A の秒 − B の秒（右ほど、B が速い）');
  noStroke(); fill(...PALEB, 170); rect(X(-CARE07), y + 44, X(CARE07) - X(-CARE07), ry - y - 44); say('気にならない差（±' + CARE07 + ' 秒）', X(0), y + 58, AOI, 13, CENTER); stroke(...INK); strokeWeight(2); line(X(L), ry, X(U), ry); for (let v = -20; v <= 30; v += 5) { stroke(...INK); strokeWeight(v % 10 ? 1 : 2); line(X(v), ry, X(v), ry + (v % 10 ? 6 : 10)); if (v % 10 === 0) say(fmtN(v, 0) + ' 秒', X(v), ry + 26, DIMC, 13, CENTER); }
  let ph = h - 120; appPic(48, y + 48, ph * 0.5, ph * 0.86, 3, SUMI, 0.8); say('案 A が速い', 48 + ph * 0.25, y + 48 + ph * 0.86 + 24, SUMI, 13, CENTER); appPic(w + 16 - ph * 0.5, y + 48, ph * 0.5, ph * 0.86, 3, YUKA, 0); say('案 B が速い', w + 16 - ph * 0.25, y + 48 + ph * 0.86 + 24, YUKA, 13, CENTER);
  let bins = {}, tall = {}; now07.x.forEach((v) => { let b = Math.round(X(v) / 13); tall[b] = (tall[b] || 0) + 1; }); let gap7 = Math.min(20, (ry - y - 92) / Math.max(1, Math.max(...Object.values(tall)) - 1)); now07.x.forEach((v) => { let b = Math.round(X(v) / 13), k = (bins[b] = (bins[b] || 0) + 1); personPic(X(v), ry - 2 - (k - 1) * gap7, 26, v > 0 ? YUKA : SUMI, 200); });
  let a = X(ci.lo), b = X(ci.hi), cy = ry + 52, m = X(meanOf(now07.x)), c = drawingContext; c.save(); c.beginPath(); c.roundRect(a, cy - 12, Math.max(2, b - a), 24, 8); c.fillStyle = css(AKA, 0.16); c.fill(); c.clip(); c.strokeStyle = css(AKA, 0.55); c.lineWidth = 1.2; c.beginPath(); for (let q = a - 30; q < b + 30; q += 9) { c.moveTo(q, cy - 13); c.lineTo(q + 26, cy + 13); c.moveTo(q + 26, cy - 13); c.lineTo(q, cy + 13); } c.stroke(); c.restore(); stroke(...AKA); strokeWeight(4); line(a, cy - 16, a, cy + 16); line(b, cy - 16, b, cy + 16); noStroke(); fill(...AKA); ellipse(m, cy, 12, 12); sprig(X(gap07), cy + 18, 38, 0, YUKA); say('本当の差 ' + gap07 + ' 秒', X(gap07) + (b - X(gap07) > 0 ? b - X(gap07) : 0) + 14, cy + 5, YUKA, 14);
  say('平均 ' + fmtN(now07.t.d, 1) + ' 秒　95 % 区間 ' + fmtN(ci.lo, 1) + ' 〜 ' + fmtN(ci.hi, 1) + ' 秒　p = ' + (now07.t.p < 0.001 ? '0.001 未満' : fmtN(now07.t.p, 3)), w + 16, y + 26, INK, 15, RIGHT); say(vd[0], a - 14, cy + 5, vc, 15, RIGHT);
  // ---- 下左：100 回くり返す
  let yy = y + h + 18, hh = H - h - 18, bw = w * 0.4, G = (v) => 48 + ((clampv(v, gap07 - 20, gap07 + 20) - gap07 + 20) / 40) * (bw - 32), key7 = boot07 ? 'b' : 't', miss = runs07.filter((r) => !r[key7][2]).length; sheet(32, yy, bw, hh, '同じ調査を ' + runs07.length + ' 回：外れた網 ' + miss + ' 枚'); let rh = (hh - 74) / 100; stroke(...YUKA); strokeWeight(3); line(G(gap07), yy + 38, G(gap07), yy + hh - 34); runs07.forEach((r, i) => { let [p, q, ok] = r[key7], Y = yy + 40 + rh * (i + 0.5); stroke(...(ok ? AOI : AKA), ok ? 120 : 255); strokeWeight(ok ? Math.max(1, rh * 0.6) : 3); line(G(p), Y, G(q), Y); }); say('緑の線 = 本当の差　赤 = 外れた区間（' + (boot07 ? 'ブートストラップ' : 't') + '）', 48, yy + hh - 12, DIMC, 13);
  // ---- 下中：当たった割合
  let mx = 32 + bw + 16, mw = w * 0.29, T = tally07; sheet(mx, yy, mw, hh, '当たった割合（' + T.n + ' 回）'); [['t の区間', T.t / T.n, !boot07], ['ブートストラップ', T.b / T.n, boot07]].forEach(([s, v, on], k) => { let Y = yy + 62 + k * 54, x0 = mx + 18, W = mw - 36, u = (v - 0.8) / 0.2; say(s, x0, Y, on ? AKA : INK, 14); say(fmtN(100 * v, 1) + ' %', x0 + W, Y, on ? AKA : INK, 16, RIGHT); hbar(x0, Y + 8, W, 13, u, on ? AKA : SUMI); stroke(...OKC); strokeWeight(3); line(x0 + W * 0.75, Y + 3, x0 + W * 0.75, Y + 26); }); say('棒は 80〜100 %　緑の線 = 95 %', mx + 18, yy + 168, OKC, 13); say('データの形（D）：' + (skew07 ? '右に長い' : '左右対称'), mx + 18, yy + 194, INK, 14); sayBox(skew07 ? '長い側の人がめったに来ないので、どちらも短めの網になる。人数をふやすと良くなる。' : many07 < 20 ? 'ブートストラップは、少人数だと網が短くなりやすい。' : '人数が多ければ、2 つはほとんど同じ。', mx + 18, yy + 218, mw - 34, DIMC, 13);
  // ---- 下右：同じ p でも
  let sx = mx + mw + 16, sw = width - sx - 30; sheet(sx, yy, sw, hh, '同じ p = 0.03 でも'); [8, 40, 1000].forEach((n, k) => { let se = SD07 / Math.sqrt(n), d = tInv(0.985, n - 1) * se, hw = tCrit(n - 1) * se, Y = yy + 72 + k * 44, S = (v) => sx + 84 + ((v + 1) / 20) * (sw - 104); if (!k) { noStroke(); fill(...PALEB, 170); rect(S(0), yy + 44, S(CARE07) - S(0), 128); } say(n + ' 人', sx + 16, Y + 5, INK, 14); stroke(...AKA); strokeWeight(7); line(S(d - hw), Y, S(d + hw), Y); noStroke(); fill(...INK); ellipse(S(d), Y, 9, 9); say('差 ' + fmtN(d, 1) + ' 秒', S(d) - 10, Y - 10, INK, 13); }); say('左の青い帯 = 気にならない差', sx + 16, yy + 192, AOI, 13); sayBox('人数が多いと、小さな差でも p は小さくなる。「差がある」と「大事な差」は別。', sx + 16, yy + 216, sw - 30, DIMC, 13);
  say('参加者は合成。区間は「本当の値が 95 % の確率でここにある」ではなく、作り方の当たりやすさ', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function keyPressed() {
  if (commonKey('effect-interval', restart07)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) { let N = [6, 8, 12, 20, 40, 60, 100], i = N.indexOf(many07); many07 = N[clampv(i + (key === RIGHT_ARROW ? 1 : -1), 0, 6)]; } else if (key === UP_ARROW || key === DOWN_ARROW) gap07 = clampv(gap07 + (key === UP_ARROW ? 1 : -1), -2, 12); else if (key === 'z' || key === 'Z') { boot07 = !boot07; autoOn = false; return false; } else if (key === 'd' || key === 'D') skew07 = !skew07; else if (key === 'n' || key === 'N') seed07++; else return false;
  fresh07(); autoOn = false; return false;
}

// やってみよう
// 1. 6 人にして N を何度も。「まだ、どちらとも言えない」は何回出る？
// 2. 本当の差を 1 秒、人数を 100 人に。区間は、どんな結論をくれる？
// 3. D で右に長い形に。6 人と 100 人で、当たる割合はどう変わる？
// 4. ★ CARE07 を決め直そう。レジの画面と、年に 1 回の手続きでは、何秒が「気になる差」？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; check('t 分布：自由度 1 の 97.5 % 点は 12.706、8 人ぶん（自由度 7）は 2.3646、大きいと 1.96', near(tCrit(1), 12.706, 0.001) && near(tCrit(7), 2.3646, 0.0002) && near(tInv(0.975, 1e5), 1.96, 0.001));
  let cov = (n, skew, boot, R, f) => { rngPush(31); let h = 0; for (let i = 0; i < R; i++) { let x = rangeN(n).map(() => noise07(skew)), c = boot ? bootCi07(x, 200) : tOne(x); if (c.lo <= 0 && 0 <= c.hi) h++; } rngPop(); return h / R; }, t8 = cov(8, false, false, 8000), b8 = cov(8, false, true, 2500), b60 = cov(60, false, true, 700), s8 = cov(8, true, false, 6000), s60 = cov(60, true, false, 2500);
  check('左右対称なら、8 人の t の区間は 94〜96 % で当たる', near(t8, 0.95, 0.0105)); check('8 人のブートストラップは短すぎて、当たりが 3 % 以上へる', b8 < 0.92 && b8 > 0.84); check('60 人なら、ブートストラップも 95 % に近づく', b60 > b8 + 0.01 && b60 > 0.915); check('右に長い形で 8 人だと、t も 95 % に届かない。60 人なら良くなる', s8 < 0.92 && s60 > s8 + 0.02);
  let same = rangeN(300).every((s) => { rngPush(s + 1); let x = rangeN(10).map(() => 0.6 + randn()); rngPop(); let r = tOne(x); return r.p < 0.05 === (r.lo > 0 || r.hi < 0); }); check('p < 0.05 と「95 % 区間が 0 をふくまない」は、同じこと（t の場合）', same); rngPush(4); let wid = (n) => meanOf(rangeN(300).map(() => { let r = tOne(rangeN(n).map(() => randn())); return r.hi - r.lo; })); let ra = wid(40) / wid(160); rngPop(); check('人数を 4 倍にすると、幅はおよそ半分', near(ra, 2, 0.12));
  check('結論の文：区間の場所だけで決まる', verdict07(4, 9)[1] === 2 && verdict07(-1, 2)[1] === 3 && verdict07(1, 9)[1] === 1 && verdict07(-5, 9)[1] === 0 && verdict07(-9, -4)[1] === 2); reportSelfTest();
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
