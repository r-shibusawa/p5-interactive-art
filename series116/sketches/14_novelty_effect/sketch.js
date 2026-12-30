// ============================================
// 14 初めだけ良い ─ 新しい画面は、めずらしいので、はじめはよく使われる（目新しさ）。使いにくい所に慣れると、だんだん使われる画面もある（慣れ）。
// 短い試験だけで決めると、順位を読みちがえることがある。どこからどこまでの日を平均するか（はかる窓）で、答えが逆になる合成データで確かめる。
// 1 日の使う回数 = 落ち着いた値 + はじめの山（や谷）× exp(−日数 ÷ τ)。山の高さも τ も、この教材で決めた模型。
// ← → 窓の長さ　↑↓ はじめの何日を捨てるか　Z 目新しさと慣れをなくす　N 別の人たち　A 自動　R はじめから　S 画像を保存
// ============================================

// ---- 色（実験ノート：クリーム色の紙、青いインク、赤えんぴつ、ユーカリの葉）
const KAMI = [247, 240, 221], PANEL = [255, 253, 246];       // ノートの紙と、はった紙
const INK = [30, 44, 92], DIMC = [98, 96, 112];              // 文字（青インク）と、小さい文字（えんぴつ）
const AOI = [48, 88, 168], AKA = [206, 66, 62], YUKA = [94, 146, 124], KARA = [200, 146, 58], SUMI = [128, 106, 160];
const LINEC = [219, 212, 194], PALEB = [203, 217, 236], PALEG = [207, 224, 212], PALER = [246, 214, 206], OKC = [28, 112, 82], BADC = [186, 30, 40];

const DAYS14 = 56, PEOPLE14 = 40;        // 8 週間、画面ごとに 40 人
const CASE14 = [{ name: '新しい画面 A', base: 10, amp: 7, tau: 8 }, { name: '落ち着いた画面 B', base: 12.5, amp: -4, tau: 11 }];   // ★ 落ち着いた値、はじめの差、おさまる日数
let long14 = 7, skip14 = 0, fresh14 = true, seed14 = 1, clock14 = 0, days14 = [], fit14 = [], slide14 = 7, day14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); restart14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart14() { long14 = 7; skip14 = 0; fresh14 = true; seed14 = 1; clock14 = 0; slide14 = 7; again14(); }
function again14() { days14 = CASE14.map((q, k) => use14(amp14(q, fresh14), 1400 + 2 * seed14 + k, PEOPLE14)); fit14 = days14.map(settle14); day14 = 0; }
function amp14(q, on) { return { base: q.base, amp: on ? q.amp : 0, tau: q.tau }; }

// ---- 模型と合成データ
function level14(q, t) { return q.base + q.amp * Math.exp(-t / q.tau); }   // t 日目の本当の平均
function use14(q, s, n) {                // n 人の平均の記録（人ごとの差 1.5 回 + 日ごとのゆれ 2.5 回）
  rngPush(s); let sum = rangeN(DAYS14).map(() => 0); for (let i = 0; i < n; i++) { let b = 1.5 * randn(); for (let d = 0; d < DAYS14; d++) sum[d] += level14(q, d + 0.5) + b + 2.5 * randn(); } rngPop(); return sum.map((v) => v / n);
}
function windowMean14(q, a, b) { return q.base + (q.amp * q.tau * (Math.exp(-a / q.tau) - Math.exp(-b / q.tau))) / (b - a); }   // a 日〜b 日の平均（積分の答え）
function cross14(p, q) { let f = (t) => level14(p, t) - level14(q, t), a = 0, b = 400; if (f(a) * f(b) >= 0) return NaN; for (let i = 0; i < 60; i++) { let m = (a + b) / 2; if (f(m) * f(a) > 0) a = m; else b = m; } return (a + b) / 2; }   // 2 本の線が入れかわる日
function flip14(T) { let L = 1; while (L < 400 && windowMean14(T[0], 0, L + 1) > windowMean14(T[1], 0, L + 1)) L++; return L; }   // 初日からの平均で、A が上に見える最後の日
function settle14(y) {                   // 記録 → 落ち着いた値・はじめの山・τ（τ を 2〜40 日で動かし、残りは最小 2 乗）
  let best = { err: Infinity }; for (let tau = 2; tau <= 40; tau += 0.5) { let x = y.map((_, d) => Math.exp(-(d + 0.5) / tau)), mx = meanOf(x), my = meanOf(y), sxy = 0, sxx = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) * (v - mx); }); let amp = sxy / sxx, base = my - amp * mx, err = sumOf(y.map((v, i) => Math.pow(v - base - amp * x[i], 2))); if (err < best.err) best = { err, tau, amp, base }; } return best;
}

function draw() {
  let dt = frameSec(); if (autoOn) { let r = Math.floor((clock14 += dt) / 3); [long14, skip14] = [[7, 0], [14, 0], [28, 0], [56, 0], [14, 28], [14, 42]][r % 6]; } slide14 += (long14 - slide14) * (1 - Math.exp(-dt / 0.2)); day14 = Math.min(DAYS14, day14 + dt * 26); let a = skip14, b = Math.min(DAYS14, skip14 + long14), T = CASE14.map((q) => amp14(q, fresh14)), M = days14.map((y) => meanOf(y.slice(a, b))), cols = [KARA, YUKA], win = M[0] > M[1] ? 0 : 1, final = T[0].base > T[1].base ? 0 : 1;
  noteBg(); hudTitle('初めだけ良い', '← → 窓の長さ　↑↓ はじめの何日を捨てるか　Z 目新しさと慣れをなくす　N 別の人たち　A 自動　R はじめから　S 画像を保存');
  let y = 86, H = height - y - 34, h = H * 0.62, w = width - 62; sheet(32, y, w, h, '8 週間、1 日に使った回数（1 つの草の高さ = 40 人の平均）'); let x0 = 84, ww = w - 80, cw = ww / DAYS14, by = [y + h * 0.5, y + h - 48], top = h * 0.36, Hh = (v) => (top * clampv(v, 0, 18)) / 18;
  noStroke(); fill(...PALEB, 150); rect(x0 + a * cw, y + 38, slide14 * cw > ww - a * cw ? ww - a * cw : slide14 * cw, h - 74, 4); stroke(...AOI); strokeWeight(2.5); line(x0 + a * cw, y + 38, x0 + a * cw, y + h - 36); line(x0 + b * cw, y + 38, x0 + b * cw, y + h - 36); say('はかる窓：' + (a + 1) + ' 日目〜' + b + ' 日目', clampv(x0 + ((a + b) / 2) * cw, x0 + 90, x0 + ww - 90), y + 56, AOI, 14, CENTER); if (a > 0) say('捨てる', x0 + (a * cw) / 2, y + 56, DIMC, 13, CENTER);
  [0, 1].forEach((k) => { noStroke(); fill(226, 212, 184); rect(x0 - 6, by[k], ww + 12, 9, 3); for (let d = 0; d < Math.floor(day14); d++) { let v = days14[k][d], inn = d >= a && d < b, X = x0 + (d + 0.5) * cw, z = Hh(v), c = inn ? cols[k] : mixCol(cols[k], PANEL, 0.6), sw = Math.sin(frameCount * 0.02 + d * 0.5) * 1.6; stroke(...c); strokeWeight(2.5); line(X, by[k], X + sw, by[k] - z); noStroke(); for (let q = 1; q <= 3; q++) { fill(...mixCol(c, PANEL, 0.12 * q)); ellipse(X + sw * q * 0.3 + (q % 2 ? 4 : -4), by[k] - (z * q) / 3.6, 8, 5); } fill(...(k ? mixCol(c, [255, 255, 255], 0.25) : mixCol(c, AKA, inn ? 0.35 : 0.1))); ellipse(X + sw, by[k] - z, 9, 9); }
    noFill(); stroke(...INK, 120); strokeWeight(1.5); polyline(rangeN(DAYS14).map((d) => [x0 + (d + 0.5) * cw, by[k] - Hh(level14(T[k], d + 0.5))])); say(CASE14[k].name, x0 + ww, by[k] - top + 20, cols[k], 16, RIGHT); });
  for (let d = 0; d <= DAYS14; d += 7) say(d ? d / 7 + ' 週' : '初日', x0 + d * cw, y + h - 20, DIMC, 13, CENTER);
  // ---- 下左：窓の平均
  let yy = y + h + 16, hh = H - h - 16, w1 = w * 0.3; sheet(32, yy, w1, hh, 'この窓だけを見ると'); [0, 1].forEach((k) => { let Y = yy + 58 + k * 32; say('AB'[k], 50, Y, cols[k], 18); hbar(74, Y - 13, w1 - 156, 15, M[k] / 16, cols[k]); say(fmtN(M[k], 1) + ' 回', 32 + w1 - 16, Y, INK, 15, RIGHT); }); say(Math.abs(M[0] - M[1]) < 0.3 ? 'ほぼ同じに見える' : '「' + 'AB'[win] + ' のほうが使われる」', 50, yy + 124, win === final ? OKC : AKA, 18); sayBox(win === final ? '落ち着いたあとの順位と同じ。' : '落ち着いたあとの順位とは逆。', 50, yy + 150, w1 - 40, DIMC, 14);
  // ---- 下中：窓の長さと、差
  let mx = 32 + w1 + 16, mw = w * 0.37, g = { x: mx + 50, y: yy + 58, w: mw - 72, h: hh - 106, x0: 1, x1: DAYS14, y0: -5, y1: 11 }; sheet(mx, yy, mw, hh, '窓の長さを変えると（はじめの ' + skip14 + ' 日を捨てて）'); plotAxes(g, '窓の長さ（日）', 'A − B（回）', [7, 14, 28, 42, 56], [-4, 0, 4, 8]); let Ls = rangeN(DAYS14 - skip14).map((i) => i + 1); noStroke(); fill(...KARA, 40); rect(g.x, g.y, g.w, gY(g, 0) - g.y); fill(...YUKA, 45); rect(g.x, gY(g, 0), g.w, g.y + g.h - gY(g, 0)); drawCurve(g, Ls.map((L) => windowMean14(T[0], skip14, skip14 + L) - windowMean14(T[1], skip14, skip14 + L)), INK, 2, Ls); drawCurve(g, Ls.map((L) => meanOf(days14[0].slice(skip14, skip14 + L)) - meanOf(days14[1].slice(skip14, skip14 + L))), AKA, 2.5, Ls); noStroke(); fill(...AKA); ellipse(gX(g, b - a), gY(g, M[0] - M[1]), 13, 13); say('A が上', g.x + g.w - 8, g.y + 18, KARA, 13, RIGHT); say('B が上', g.x + g.w - 8, g.y + g.h - 8, YUKA, 13, RIGHT);
  // ---- 下右：式を当てはめる
  let sx = mx + mw + 16, sw = width - sx - 30, cr = cross14(T[0], T[1]); sheet(sx, yy, sw, hh, '落ち着く先を、式で見つもる'); fit14.forEach((f, k) => say('AB'[k] + '：落ち着くと ' + fmtN(f.base, 1) + ' 回' + (Math.abs(f.amp) > 1 ? '　はじめ ' + (f.amp > 0 ? '+' : '') + fmtN(f.amp, 1) + ' 回' : ''), sx + 16, yy + 56 + k * 26, cols[k], 15)); say('植えつけた値：A ' + fmtN(T[0].base, 1) + '　B ' + fmtN(T[1].base, 1), sx + 16, yy + 110, DIMC, 13); sayBox(cr === cr ? '本当の線が入れかわるのは ' + fmtN(cr, 0) + ' 日目ごろ。でも初日から平均すると、' + flip14(T) + ' 日目までは A が上に見える。' : 'はじめの山も谷もなければ、どの窓でも同じ順位（ゆれを除けば）。', sx + 16, yy + 136, sw - 30, INK, 14);
  say('数はすべて合成。本当の試験では、始めた日・曜日・季節の影響もまざる。何日見るかは、始める前に決めておく', 32, height - 12, DIMC, 13); autoBadge(); drawSelfTest();
}
function keyPressed() {
  if (commonKey('novelty-effect', restart14)) return false;
  if (key === RIGHT_ARROW || key === LEFT_ARROW) long14 = clampv(long14 + (key === RIGHT_ARROW ? 1 : -1) * (long14 + (key === RIGHT_ARROW ? 0 : -1) >= 14 ? 7 : 1), 1, DAYS14 - skip14); else if (key === UP_ARROW || key === DOWN_ARROW) { skip14 = clampv(skip14 + (key === UP_ARROW ? 7 : -7), 0, 42); long14 = Math.min(long14, DAYS14 - skip14); } else if (key === 'z' || key === 'Z') { fresh14 = !fresh14; again14(); } else if (key === 'n' || key === 'N') { seed14++; again14(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 窓を 7 日にして、答えを決めてから、だんだん長くしよう。何日で順位が変わる？
// 2. ↑ で、はじめの 2 週間を捨てると、1 週間の窓でも正しくなる？
// 3. Z で目新しさをなくすと、赤い線はどうなる？
// 4. 自分が「はじめだけ使ったもの」と「だんだん好きになったもの」を 1 つずつ話そう。

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let [p, q] = CASE14, num = (r, a, b) => meanOf(rangeN(4000).map((i) => level14(r, a + ((b - a) * (i + 0.5)) / 4000))); check('窓の平均の式は、細かく足した答えと同じ', [[0, 7], [0, 56], [14, 28]].every(([a, b]) => near(windowMean14(p, a, b), num(p, a, b), 1e-4) && near(windowMean14(q, a, b), num(q, a, b), 1e-4)));
  let c = cross14(p, q); check('線は 1 度だけ入れかわり、その前は A、あとは B が上', c > 5 && c < 40 && level14(p, c - 1) > level14(q, c - 1) && level14(p, c + 1) < level14(q, c + 1)); let d = (a, b) => windowMean14(p, a, b) - windowMean14(q, a, b); check('はじめの 1 週間なら A、最後の 2 週間なら B が上（順位が逆）。初日からの平均が逆転するのは、線が入れかわるより後', d(0, 7) > 2 && d(42, 56) < -1.5 && flip14(CASE14) > c + 5);
  let hit = (a, b, sign) => rangeN(200).filter((s) => { let u = use14(p, 5000 + 2 * s, PEOPLE14), v = use14(q, 5001 + 2 * s, PEOPLE14); return sign * (meanOf(u.slice(a, b)) - meanOf(v.slice(a, b))) > 0; }).length; check('40 人の合成データでも、200 回のほとんどで同じ逆転が起きる', hit(0, 7, 1) > 190 && hit(42, 56, -1) > 190);
  let F = rangeN(30).map((s) => settle14(use14(p, 7000 + s, PEOPLE14))); check('式を当てはめると、落ち着く値・はじめの山・τ がもどる（30 回の平均）', near(meanOf(F.map((f) => f.base)), 10, 0.4) && near(meanOf(F.map((f) => f.amp)), 7, 0.6) && near(meanOf(F.map((f) => f.tau)), 8, 1.2)); let z = CASE14.map((r) => amp14(r, false)); check('目新しさと慣れを 0 にすると、どの窓でも差は同じで、入れかわらない', [[0, 1], [0, 7], [20, 50]].every(([a, b]) => near(windowMean14(z[0], a, b) - windowMean14(z[1], a, b), -2.5, 1e-9)) && Number.isNaN(cross14(z[0], z[1])));
  check('窓を長くすると、A − B はだんだん小さくなる', rangeN(55).every((i) => d(0, i + 2) < d(0, i + 1))); reportSelfTest();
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
