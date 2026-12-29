// ============================================
// 11 汗のでる反応 ─ 何かが起きると、皮ふの電気の通りやすさが、少しおくれて上がり、ゆっくりもどる。その波形を重ね、逆にほどく。
//   1 つの反応 h(t) = e^(−t/τ1) − e^(−t/τ2)　　頂点の時刻 = ln(τ1/τ2) · τ1τ2/(τ1 − τ2)
// ← → 時刻を動かす　V できごとの快・不快を全部ひっくり返す　↑↓ 雑音　N 別のできごと　D ほどいた結果を出す・かくす　A 自動　R 最初から　S 保存
// （合成の信号。分かるのは「起きぐあい」で、うれしいのか、こわいのかは分からない。暑さや体の動きでも変わる）
// ============================================

const TA11 = 2, TB11 = 0.75;             // ★ もどる速さ τ1 と 上がる速さ τ2 [秒]
const LAG11 = 1.5;                       // できごとから反応がはじまるまでのおくれ [秒]
const FS11 = 8, LEN11 = 60;              // 1 秒の点の数、記録の長さ [秒]
const HAPPY11 = ['花火', '友だちの声', 'プレゼント', '当たりくじ'], SCARY11 = ['大きな音', 'くもの巣', '落ちそうなコップ', '暗い廊下'];
let ev11 = [], sig11 = null, dec11 = null, flip11 = false, noise11 = 0.02, seed11 = 1, tt11 = 0, showD11 = true;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset11(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset11() { flip11 = false; noise11 = 0.02; seed11 = 1; tt11 = 0; showD11 = true; build11(); }
function build11() { ev11 = events11(seed11); sig11 = trace11(flip11 ? ev11.map((e) => ({ ...e, val: -e.val })) : ev11, noise11, seed11); dec11 = decode11(sig11); }
function peakT11(a, b) { return (Math.log(a / b) * a * b) / (a - b); }
function resp11(t) { return t <= 0 ? 0 : (Math.exp(-t / TA11) - Math.exp(-t / TB11)) / (Math.exp(-peakT11(TA11, TB11) / TA11) - Math.exp(-peakT11(TA11, TB11) / TB11)); }   // 頂点を 1 にそろえる
function events11(seed) {                // できごと：時刻 t、起きぐあい ar（0〜1）、快・不快 val（+1 か −1）
  rngPush(seed * 53 + 11); let o = [], t = 3 + 2 * rnd(); while (t < LEN11 - 9) { o.push({ t, ar: 0.35 + 0.65 * rnd(), val: rnd() < 0.5 ? 1 : -1, k: o.length % 4 }); t += 4 + 6 * rnd(); } rngPop(); return o;
}
function skinOf11(e) { return e.ar; }    // 反応の大きさは起きぐあいだけで決まる。快・不快 e.val は使われない（この模型の中心）
function trace11(evs, sd, seed) { rngPush(seed * 71 + 2); let n = FS11 * LEN11, y = []; for (let i = 0; i < n; i++) { let t = i / FS11, s = 2 + 0.004 * t; for (let e of evs) s += skinOf11(e) * resp11(t - e.t - LAG11); y.push(s + sd * randn()); } rngPop(); return y; }   // ゆっくり変わる土台 + 反応の足し算 + 雑音
function decode11(y) {                   // ほどく：0 以上の「きっかけ」x で、土台 + x * h が y に合うように 1 つずつ直す（座標降下法、少なめにする罰つき）
  let n = y.length, m = 12 * FS11, h = [], hh = 0, x = new Float64Array(n), r = y.slice(), lam = 0.12; for (let i = 0; i < m; i++) h.push(resp11((i + 1) / FS11)); hh = sumOf(h.map((v) => v * v)); let c0 = 0, c1 = 0;
  for (let sw = 0; sw < 160; sw++) {
    let sx = (n - 1) / 2, sxx = (n * (n * n - 1)) / 12, mr = meanOf(r), b = 0; for (let i = 0; i < n; i++) b += (i - sx) * r[i]; b /= sxx; for (let i = 0; i < n; i++) r[i] -= mr + b * (i - sx); c0 += mr - b * sx; c1 += b;
    for (let j = 0; j < n - 8; j++) { let q = Math.min(m, n - j), g = 0; for (let k = 0; k < q; k++) g += h[k] * r[j + k]; let nx = Math.max(0, x[j] + (g - lam) / hh), d = nx - x[j]; if (d !== 0) { x[j] = nx; for (let k = 0; k < q; k++) r[j + k] -= d * h[k]; } }
  }
  let hit = [], i = 0; while (i < n) { if (x[i] < 0.02) { i++; continue; } let s = 0, st = 0, z = i; while (z < n && (x[z] >= 0.02 || (z + 1 < n && x[z + 1] >= 0.02) || (z + 2 < n && x[z + 2] >= 0.02))) { s += x[z]; st += x[z] * z; z++; } if (s > 0.18) hit.push({ t: (st / s - 1) / FS11 - LAG11 + 1 / FS11, amp: s }); i = z; }
  return { x, hit, base: y.map((_, k) => c0 + c1 * k), fitY: y.map((v, k) => v - r[k]) };
}
function match11(evs, hit) { return evs.map((e) => hit.reduce((b, q) => Math.min(b, Math.abs(q.t - e.t)), 99)); }   // 植えた時刻ごとの、いちばん近い発見までの差

function draw() {
  duskBg(); if (autoOn) { tt11 += frameDt() * 4; if (tt11 > LEN11 + 4) { tt11 = 0; flip11 = !flip11; build11(); } }
  hudTitle('汗のでる反応：分かるのは「起きぐあい」だけ', '← → 時刻　V 快・不快をひっくり返す' + (flip11 ? '（いま、反対）' : '') + '　↑↓ 雑音 ' + fmtN(noise11, 2) + '　N 別のできごと　D ほどいた結果　A 自動　R 最初から　S 保存');
  let x0 = 60, w = width - 100, now = Math.min(tt11, LEN11), X = (t) => x0 + (t / LEN11) * w, sg = (e) => (flip11 ? -e.val : e.val);
  // ---- できごと（道の上の灯り）
  let y0 = 170; stroke(...LINEC); strokeWeight(3); line(x0, y0 + 34, x0 + w, y0 + 34); note('できごと（植えた時刻）　こはく = うれしい、空色 = こわい。大きさ = 起きぐあい', x0, 110, DIMC, 13);
  ev11.forEach((e, i) => { let on = now >= e.t, c = sg(e) > 0 ? AMBERC : SKYC, s = 16 + 26 * e.ar; glowAt(X(e.t), y0, s * (on ? 1.9 : 1), c, on ? 0.7 : 0.2); noStroke(); fill(...c, on ? 255 : 90); ellipse(X(e.t), y0, s * 0.8, s); noteC((sg(e) > 0 ? HAPPY11 : SCARY11)[e.k], X(e.t), y0 + (i % 2 ? 56 : 74), on ? c : DIMC, 12); });
  // ---- 波形
  let g = { x: x0, y: 288, w, h: height * 0.27, x0: 0, x1: LEN11, y0: 1.7, y1: 3.8 }; plotAxes(g, '時間 [秒]', '皮ふの電気の通りやすさ（合成、μS）', [0, 10, 20, 30, 40, 50, 60], [2, 3]);
  let k1 = Math.max(2, Math.round((now / LEN11) * sig11.length)), xs = sig11.map((_, i) => i / FS11); drawCurve(g, dec11.base, DIMC, 1.5, xs); noStroke(); for (let i = 0; i < k1; i += 2) { let a = gY(g, sig11[i]), b = gY(g, dec11.base[i]); fill(...CORAL, 60); rect(gX(g, xs[i]), Math.min(a, b), (w / sig11.length) * 2 + 0.5, Math.abs(b - a)); }
  drawCurve(g, sig11.slice(0, k1), CORAL, 2.5, xs); let v = sig11[k1 - 1]; glowAt(gX(g, now), gY(g, v), 30, CREAM, 0.8); stroke(...CREAM, 120); strokeWeight(1); line(X(now), y0 + 34, X(now), g.y + g.h);
  // ---- ほどいた結果
  let y2 = g.y + g.h + 56; if (showD11) {
    note('逆にほどいて見つけた時刻（線の高さ = 大きさ）　○ は植えた時刻', x0, y2 + 2, CREAM, 14); stroke(...LINEC); strokeWeight(1); line(x0, y2 + 78, x0 + w, y2 + 78);
    for (let e of ev11) { noFill(); stroke(...DIMC); strokeWeight(1.5); circle(X(e.t), y2 + 78, 13); } for (let h of dec11.hit) if (h.t + LAG11 + 3 < now || now >= LEN11) { let H = 56 * clampv(h.amp, 0, 1.2); stroke(...LILAC); strokeWeight(4); line(X(h.t), y2 + 78, X(h.t), y2 + 78 - H); noStroke(); fill(...LILAC); circle(X(h.t), y2 + 78 - H, 9); }
  }
  // ---- 下：1 つの反応の形と、まとめ
  let gh = { x: x0 + 20, y: y2 + 116, w: 220, h: Math.max(40, height - y2 - 116 - 60), x0: 0, x1: 10, y0: 0, y1: 1.1 }; plotAxes(gh, '', '1 つの反応 h(t)', [0, 5, 10], []); let hx = [], hy = []; for (let i = 0; i <= 100; i++) { hx.push(i / 10); hy.push(resp11(i / 10)); } drawCurve(gh, hy, CORAL, 2.5, hx); let pt = peakT11(TA11, TB11); stroke(...CREAM); strokeWeight(1); line(gX(gh, pt), gh.y, gX(gh, pt), gh.y + gh.h); note('頂点 ' + fmtN(pt, 2) + ' 秒', gX(gh, pt) + 8, gh.y + gh.h - 8, CREAM, 12);
  let er = match11(ev11, dec11.hit), tx = x0 + 280, ty = y2 + 124; note('植えたできごと ' + ev11.length + ' 個、見つけた反応 ' + dec11.hit.length + ' 個。0.6 秒以内で合ったもの ' + er.filter((q) => q < 0.6).length + ' 個', tx, ty, LILAC, 15);
  note('V で、うれしいできごとと、こわいできごとを全部入れかえても、波形は 1 点も変わらない', tx, ty + 28, AMBERC, 15); note('→ この信号だけから「楽しんでいる」「こわがっている」とは言えない', tx, ty + 52, CREAM, 14); autoBadge(); drawSelfTest();
}
function mousePressed() { flip11 = !flip11; build11(); autoOn = false; if (tt11 < 5) tt11 = LEN11; }
function keyPressed() {
  if (commonKey('skin_conductance', reset11)) return false;
  if (key === LEFT_ARROW) { tt11 = Math.max(0, Math.min(tt11, LEN11) - 1); autoOn = false; }
  if (key === RIGHT_ARROW) { tt11 = Math.min(LEN11, tt11 + 1); autoOn = false; }
  if (key === UP_ARROW) { noise11 = Math.min(0.3, noise11 + 0.02); build11(); }
  if (key === DOWN_ARROW) { noise11 = Math.max(0, noise11 - 0.02); build11(); }
  if (key === 'v' || key === 'V') { flip11 = !flip11; build11(); }
  if (key === 'n' || key === 'N') { seed11++; build11(); }
  if (key === 'd' || key === 'D') showD11 = !showD11;
  return false;
}

// やってみよう
// 1. V を何度か押そう。できごとの色は変わるのに、波形はどう？　この信号から「うれしさ」を計算できる？
// 2. ↑ で雑音をふやすと、見つからないできごとや、ありもしないできごとが出てくる。どちらが困る？
// 3. 2 つのできごとが近いと、波形の山は 1 つに見えることがある。ほどくと分けられる？
// 4. ★ もどる速さ TA11 を 4 にすると？　人によって、この速さがちがったら、何が起きる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let b = 0; for (let t = 0; t < 12; t += 0.001) if (resp11(t) > resp11(b)) b = t; check('頂点の時刻は ln(τ1/τ2)·τ1τ2/(τ1 − τ2) = 1.18 秒', near(b, peakT11(TA11, TB11), 0.002) && near(peakT11(2, 0.75), 1.177, 0.001) && near(resp11(b), 1, 1e-6));
  let e = events11(1), y = trace11(e, 0, 1), one = e.map((q) => trace11([q], 0, 1)), flat = trace11([], 0, 1); check('波形は、1 つずつの反応の足し算', y.every((v, i) => near(v - flat[i], sumOf(one.map((o) => o[i] - flat[i])), 1e-9)) && e.length >= 6);
  let fl = e.map((q) => ({ ...q, val: -q.val })), y1 = trace11(e, 0.02, 1), y2 = trace11(fl, 0.02, 1); check('快・不快を全部ひっくり返しても、波形はぴったり同じ', e.every((q, i) => q.val === -fl[i].val) && intHash([y1]) === intHash([y2]));
  check('起きぐあいを変えると、波形は変わる（上のテストは空ぶりではない）', intHash([trace11(e.map((q) => ({ ...q, ar: q.ar * 0.7 })), 0.02, 1)]) !== intHash([y1]));
  let ok = 0, extra = 0, tot = 0; for (let s = 1; s <= 3; s++) { let ev = events11(s), d = decode11(trace11(ev, 0.02, s)); tot += ev.length; ok += match11(ev, d.hit).filter((q) => q < 0.6).length; extra += match11(d.hit, ev).filter((q) => q > 1).length; } check('ほどくと、植えたできごとの 9 割以上が 0.6 秒以内で見つかる（3 回分）', tot >= 18 && ok >= 0.9 * tot); check('ありもしないできごとは、ほとんど出ない', extra <= 2);
  let d = decode11(y1); check('ほどいた答えから波を作り直すと、もとの記録とのずれは小さい', rmsOf(d.fitY.map((v, i) => v - y1[i])) < 0.05 && Math.sqrt(varOf(y1)) > 0.15); reportSelfTest();
}

// ==================================================
// ここから下は「感情の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夕暮れと灯り：すみれ色の空、こはく・さんご・うすい空色）
const NIGHT = [30, 24, 54], DUSK = [74, 48, 92];         // 背景の上と下
const CREAM = [250, 241, 228];           // 文字
const AMBERC = [255, 192, 96], CORAL = [255, 134, 116], SKYC = [150, 204, 242], LILAC = [190, 160, 232], OKC = [150, 224, 180], BADC = [255, 110, 110];
const DIMC = [196, 184, 210], PANEL = [44, 35, 72], LINEC = [100, 86, 130];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(p, q, t) { t = clampv(t, 0, 1); return [0, 1, 2].map((i) => mixv(p[i], q[i], t)); }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...CREAM); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(x, y, w, h, 10); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function noteR(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(RIGHT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
function duskBg() {                      // 夕暮れの空（たてのグラデーション）
  let c = drawingContext, g = c.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, 'rgb(' + NIGHT + ')'); g.addColorStop(1, 'rgb(' + DUSK + ')'); c.save(); c.fillStyle = g; c.fillRect(0, 0, width, height); c.restore();
}
function glowAt(x, y, r, col, a) {       // ぼんやり光る円（a は 0〜1）
  if (!(r > 0.5) || !(a > 0)) return; let c = drawingContext, g = c.createRadialGradient(x, y, 0, x, y, r), s = col.map((v) => Math.round(v)).join(',');
  g.addColorStop(0, 'rgba(' + s + ',' + clampv(a, 0, 1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + s + ',0)'); c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();   // save / restore：p5 の塗りの設定をこわさない
}
function moodCol(v) { return v >= 0 ? mixCol([222, 210, 226], AMBERC, v) : mixCol([222, 210, 226], SKYC, -v); }   // −1（空色）〜 +1（こはく色）。色の意味は、この教材の決めごと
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
// ---- 統計の小さな道具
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
function solveLin(a, b) {               // 連立一次方程式（部分ピボットつきの消去法）
  let n = b.length, m = a.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]]; if (Math.abs(m[c][c]) < 1e-12) return new Array(n).fill(0);
    for (let r = 0; r < n; r++) if (r !== c) { let f = m[r][c] / m[c][c]; for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
function lsFit(X, y) {                   // 最小二乗法：X·w ≒ y の w（正規方程式）
  let p = X[0].length, A = [], b = [];
  for (let i = 0; i < p; i++) { A.push([]); for (let j = 0; j < p; j++) { let s = 0; for (let r of X) s += r[i] * r[j]; A[i].push(s); } let t = 0; X.forEach((r, k) => (t += r[i] * y[k])); b.push(t); }
  return solveLin(A, b);
}
function eigSym(m) {                     // 対称行列の固有値と固有ベクトル（ヤコビ法）→ 大きい順の [{ val, vec }, …]
  let n = m.length, a = m.map((r) => r.slice()), v = a.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-20) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((r, i) => ({ val: r[i], vec: v.map((u) => u[i]) })).sort((p, q) => q.val - p.val);
}
function normCdf(z) {                    // 標準正規分布の累積確率（誤差 1.5e-7 以下の近似式）
  let t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { note(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', 30, height - 14, autoOn ? AMBERC : DIMC, 13); }
function frameDt() { return Math.min(0.05, deltaTime / 1000); }                    // 1 コマの時間 [秒]
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL, 225); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...CREAM); textSize(13);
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
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...CREAM); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
