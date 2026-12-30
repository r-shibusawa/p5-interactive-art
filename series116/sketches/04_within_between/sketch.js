// ============================================
// 04 同じ人か、別の人か ─ 2 つの画面案をくらべるとき、同じ人に両方ためしてもらうか、別の人に 1 つずつためしてもらうか。
// 人による差が大きいときは、同じ人でくらべると、人の差が引き算で消える。差のばらつきは 2σ²(1 − ρ)（ρ = 同じ人の 2 回の相関）。
// 代償は「慣れ」：2 回目は、案がよくなくても速くなる。全員が A を先にすると、慣れが B の手がらに見える。先にする案を半分ずつにすると、打ち消せる。
// ← → 相関 ρ　↑↓ 人数　C 慣れの大きさ　Z 全員 A が先 ／ 半分ずつ　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const MU04 = 60, SIG04 = 10, GAIN04 = -5;   // 平均の秒数、1 回の記録のばらつき、★ 本当の差（B は A より 5 秒速い）
let rho04 = 0.7, many04 = 24, carry04 = 4, half04 = false, seed04 = 1, clock04 = 0, dots04 = null, curve04 = null, appear04 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart04(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart04() { rho04 = 0.7; many04 = 24; carry04 = 4; half04 = false; seed04 = 1; clock04 = 0; fresh04(); }
function fresh04() { dots04 = { same: same04(seed04, many04, rho04, carry04, half04), other: other04(50 + seed04, many04, rho04) }; curve04 = [0, 1].map((k) => rangeN(20).map((i) => power04(k, 4 * (i + 1), rho04, half04 ? carry04 : 0))); appear04 = 0; }

// ---- 合成の記録。人の差（ばらつき σ√ρ）+ 1 回ごとのゆれ（σ√(1 − ρ)）。慣れ c = 2 回目は c 秒速い
function same04(s, n, rho, c, half) {    // 同じ n 人が両方。half なら、奇数番の人は B が先
  rngPush(s); let out = rangeN(n).map((i) => { let b = MU04 + SIG04 * Math.sqrt(rho) * randn(), e = SIG04 * Math.sqrt(1 - rho), bf = half && i % 2 === 1, a = b + e * randn(), q = b + GAIN04 + e * randn(); return { a: a - (bf ? c : 0), b: q - (bf ? 0 : c), bf }; }); rngPop(); return out;
}
function other04(s, n) {                 // 別の人：半分が A だけ、半分が B だけ（1 回だけなので、慣れはない）
  rngPush(s); let out = rangeN(n).map((i) => ({ k: i % 2, v: MU04 + (i % 2 ? GAIN04 : 0) + SIG04 * randn() })); rngPop(); return out;
}
function power04(kind, people, rho, c) { // 検出力（人数をそろえてくらべる）。半分ずつの順番なら、差のばらつきに c² が足される（近似）
  if (kind === 0) return powerT(Math.abs(GAIN04) / (SIG04 * Math.sqrt(4 / people)), people - 2); return powerT((Math.abs(GAIN04) * Math.sqrt(people)) / Math.sqrt(2 * SIG04 * SIG04 * (1 - rho) + c * c), people - 1);
}
function need04(kind, rho, c) { for (let n = 4; n <= 400; n += 2) if (power04(kind, n, rho, c) >= 0.8) return n; return 401; }   // 80 % で見つけるのに要る人数
let needBox04 = { k: '', v: [] };

function draw() {
  let dt = frameSec(); if (autoOn) { let q = Math.floor(clock04 / 4); clock04 += dt; let r = Math.floor(clock04 / 4); if (q !== r) { [rho04, half04, carry04] = [[0.7, false, 4], [0.7, true, 4], [0.9, true, 4], [0.2, true, 4]][r % 4]; if (r % 4 === 0) seed04++; fresh04(); } } appear04 = Math.min(1, appear04 + dt / 1.2);
  noteBg(); hudTitle('同じ人か、別の人か', '← → 相関 ρ　↑↓ 人数　C 慣れの大きさ　Z 全員 A が先 ／ 半分ずつ　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let y = 86, h = (height - y - 52) * 0.56, w = (width - 80) / 2, Yv = (v) => y + 58 + (clampv(v, 28, 92) - 28) / 64 * (h - 108);
  [0, 1].forEach((k) => { let x = 32 + k * (w + 18), xa = x + w * 0.3, xb = x + w * 0.72; sheet(x, y, w, h, k ? '同じ ' + many04 + ' 人が、両方をためす' : '別の人が 1 つずつ（合わせて ' + many04 + ' 人）'); stroke(...LINEC); strokeWeight(1); for (let v = 30; v <= 90; v += 20) { line(x + 62, Yv(v), x + w - 20, Yv(v)); say(v + ' 秒', x + 56, Yv(v) + 4, DIMC, 12, RIGHT); stroke(...LINEC); } fill(...PALEB); noStroke(); rect(xa - 40, y + 42, 80, h - 78, 8); fill(...PALEG); rect(xb - 40, y + 42, 80, h - 78, 8); say('案 A', xa, y + h - 14, AOI, 15, CENTER); say('案 B', xb, y + h - 14, YUKA, 15, CENTER);
    if (k) dots04.same.forEach((q, i) => { let c = mixCol(SUMI, KARA, (i * 0.618) % 1), f = clampv(appear04 * 2 - i / many04, 0, 1), ya = Yv(q.a), yb = Yv(q.b), jx = (((i * 0.381) % 1) - 0.5) * 34; stroke(...(q.b < q.a ? YUKA : AKA), 150); strokeWeight(2); line(xa + jx, ya, xa + jx + (xb - xa) * f, ya + (yb - ya) * f); personPic(xa + jx, ya + 9, 19, c); if (f >= 1) personPic(xb + jx, yb + 9, 19, c); });
    else dots04.other.forEach((q, i) => { if (i / many04 > appear04) return; personPic((q.k ? xb : xa) + (((i * 0.381) % 1) - 0.5) * 50, Yv(q.v) + 9, 19, mixCol(SUMI, KARA, (i * 0.618) % 1)); });
    let A = k ? dots04.same.map((q) => q.a) : dots04.other.filter((q) => !q.k).map((q) => q.v), B = k ? dots04.same.map((q) => q.b) : dots04.other.filter((q) => q.k).map((q) => q.v); stroke(...INK); strokeWeight(4); line(xa - 40, Yv(meanOf(A)), xa + 40, Yv(meanOf(A))); line(xb - 40, Yv(meanOf(B)), xb + 40, Yv(meanOf(B))); let r = k ? tOne(dots04.same.map((q) => q.b - q.a)) : tTwo(A, B); say('差 ' + fmtN(r.d, 1) + ' 秒（95 % 区間 ' + fmtN(r.lo, 1) + ' 〜 ' + fmtN(r.hi, 1) + '）', x + w - 16, y + 26, r.lo > 0 || r.hi < 0 ? AKA : DIMC, 14, RIGHT); });
  // ---- 下左：検出力の曲線
  let yy = y + h + 18, hh = height - yy - 34; sheet(32, yy, w, hh, '本当の差（5 秒）を見つけられる確率'); let g = { x: 86, y: yy + 54, w: w - 74, h: hh - 98, x0: 0, x1: 80, y0: 0, y1: 1 }, xs = rangeN(20).map((i) => 4 * (i + 1)); plotAxes(g, '参加者の合計（人）', '検出力', [0, 20, 40, 60, 80], [0, 0.5, 0.8, 1]); stroke(...LINEC); strokeWeight(1.5); line(g.x, gY(g, 0.8), g.x + g.w, gY(g, 0.8)); drawCurve(g, curve04[0], SUMI, 3, xs); drawCurve(g, curve04[1], AKA, 3.5, xs); stroke(...KARA); strokeWeight(2); line(gX(g, many04), g.y, gX(g, many04), g.y + g.h); legend(g.x + g.w * 0.55, g.y + g.h - 40, [[AKA, '同じ人が両方'], [SUMI, '別の人が 1 つずつ']]);
  // ---- 下右：ばらつきと、慣れ
  let sx = 50 + w, k0 = rho04 + '|' + carry04 + '|' + half04; if (needBox04.k !== k0) needBox04 = { k: k0, v: [need04(0, rho04, 0), need04(1, rho04, half04 ? carry04 : 0)] }; sheet(sx, yy, w, hh, 'ばらつきと、慣れの代償'); say('相関 ρ = ' + fmtN(rho04, 1) + '　差のばらつき（分散） 2σ²(1 − ρ) = ' + fmtN(200 * (1 - rho04), 0) + '（ρ = 0 なら 200）', sx + 16, yy + 52, INK, 14); say('80 % で見つけるのに要る人数', sx + 16, yy + 80, DIMC, 13);
  [['別の人が 1 つずつ', needBox04.v[0], SUMI], ['同じ人が両方', needBox04.v[1], AKA]].forEach(([s, v, c], q) => { let Y = yy + 104 + q * 24; say(s, sx + 16, Y, INK, 14); hbar(sx + 148, Y - 11, w - 236, 12, v / 140, c); say(v > 400 ? '400 人以上' : v + ' 人', sx + w - 14, Y, INK, 14, RIGHT); });
  let bias = half04 ? 0 : -carry04; say('2 回目の慣れ：' + carry04 + ' 秒速くなる　先にする案（Z）：' + (half04 ? '半分ずつ' : '全員 A'), sx + 16, yy + 160, YUKA, 14); sayBox(bias ? '平均では、本当の差 −5 秒が ' + fmtN(GAIN04 + bias, 0) + ' 秒に見える。B が速いのか、慣れたのか、区別できない。' : carry04 ? '半分ずつなので、慣れは平均すると打ち消しあう。ただし、慣れの大きさが A と B でちがうと、打ち消しきれない。' : '慣れがなければ、順番は関係ない。', sx + 16, yy + 184, w - 30, bias ? AKA : INK, 14);
  say('参加者は合成。緑の線 = B が速かった人、赤の線 = A が速かった人。太い横線 = 平均（上ほど速い）', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function keyPressed() {
  if (commonKey('within-between', restart04)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) rho04 = clampv(Math.round(rho04 * 10 + (key === RIGHT_ARROW ? 1 : -1)) / 10, 0, 0.9); else if (key === UP_ARROW || key === DOWN_ARROW) many04 = clampv(many04 + (key === UP_ARROW ? 4 : -4), 4, 60); else if (key === 'c' || key === 'C') carry04 = (carry04 + 4) % 12; else if (key === 'z' || key === 'Z') half04 = !half04; else if (key === 'n' || key === 'N') seed04++; else return false;
  fresh04(); autoOn = false; return false;
}

// やってみよう
// 1. ρ を 0 から 0.9 へ。同じ人の線は、どう平行になる？ 要る人数は？
// 2. C で慣れを 8 秒に、Z で「全員 A が先」に。★ GAIN04 を 0 にしても、差があるように見える？
// 3. 「はじめて使う人の迷い」を知りたい。同じ人に 2 回ためしてもらってよい？
// 4. ρ = 0 でも同じ人のほうが要る人数が少ないのは、なぜ？（1 人から記録が何回とれる？）

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let ok = [0, 0.5, 0.9].every((r) => { let d = same04(3, 20000, r, 0, false).map((q) => q.b - q.a), v = 200 * (1 - r); return near(varOf(d) / v, 1, 0.06) && near(meanOf(d), GAIN04, 0.5); }); check('差のばらつきは 2σ²(1 − ρ)、平均は本当の差（2 万人）', ok);
  let m = (c, half) => meanOf(same04(5, 20000, 0.7, c, half).map((q) => q.b - q.a)); check('全員 A が先なら、慣れの 4 秒がそのまま差にのる', near(m(4, false) - m(0, false), -4, 1e-9)); check('半分ずつなら、慣れは打ち消しあう', near(m(4, true) - m(0, true), 0, 1e-9)); let v = (c) => varOf(same04(5, 20000, 0.7, c, true).map((q) => q.b - q.a)); check('ただし、差のばらつきには c² が足される', near((v(6) - v(0)) / 36, 1, 0.12));
  let same = (n, r) => powerT((5 * Math.sqrt(n)) / (10 * Math.sqrt(2 * (1 - r))), n - 1), two = (n) => powerT(5 / (10 * Math.sqrt(2 / n)), 2 * n - 2); check('同じ回数の記録（A と B を 20 回ずつ）でくらべると、得になるのは ρ > 0 のとき。ρ = 0 では、わずかに損', same(20, 0) < two(20) && two(20) - same(20, 0) < 0.03 && same(20, 0.4) > two(20) + 0.05);
  check('同じ人数でくらべると、ρ = 0 でも同じ人のほうが得（記録が 2 倍とれる）', power04(1, 40, 0, 0) > power04(0, 40, 0, 0) + 0.1); let R = 3000, hit = 0; rngPush(9); for (let i = 0; i < R; i++) { let d = rangeN(16).map(() => -5 + 10 * randn()), t = tOne(d); if (t.p < 0.05) hit++; } rngPop(); check('検出力の計算は、3000 回の実験で数えた割合と合う', near(hit / R, powerT((5 * 4) / 10, 15), 0.035)); check('差が 0 なら、検出力は 5 %', near(powerT(0, 20), 0.05, 0.002)); reportSelfTest();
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
// ---- 検出力：本当に差があるとき、t 検定が「差がある」と言える確率。shift = 本当の差 ÷ 標準誤差、nu = 自由度
function powerT(shift, nu) {             // ばらつきの見つもり s が、本当の何倍になるか（カイ 2 乗分布）で平均する
  let c = tCrit(nu), n = 160, sd = 1 / Math.sqrt(2 * nu), lo = Math.max(1e-4, 1 - 7 * sd), hi = 1 + 8 * sd, tot = 0, w = 0, k0 = nu - 1; for (let i = 0; i < n; i++) { let u = lo + ((hi - lo) * (i + 0.5)) / n, f = Math.exp(k0 * Math.log(u) - (nu * (u * u - 1)) / 2); tot += f * (1 - normCdf(c * u - shift) + normCdf(-c * u - shift)); w += f; } return tot / w;
}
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
