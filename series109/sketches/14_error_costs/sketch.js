// ============================================
// 14 95 % 正しくても ─ 町の 2000 の灯りの中から、めったにない「まれな状態」をさがす装置。知らせが鳴った灯りのうち、本当に当たりなのは何割？
//   当たりの割合 = 割合 × 見つける力 ÷（割合 × 見つける力 + (1 − 割合) × まちがって鳴る割合）
// ↑↓ 本当の割合　← → しきい値　G グループの見方　N 別の町　W 並べかえ　A 自動　R 最初から　S 画像を保存
// （合成のデータ。「95 % 正しい」= 状態のある灯りの 95 % で鳴り、ない灯りの 95 % で鳴らない、という意味で使う）
// ============================================

const NPOP14 = 2000, SEP14 = 3.2897;     // 灯りの数、2 つの点数の山のはなれ方（しきい値 1.645 で、ちょうど 95 % と 95 %）
const PREV14 = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5];   // ★ 本当の割合のえらび方
const SHIFT14 = 0.5;                     // ★ グループ B は、状態がなくても点数が少し高めに出る（装置のくせ）
let pi14 = 1, th14 = 1.645, seed14 = 1, town14 = [], grp14 = false, sorted14 = false, tm14 = 0;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset14(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset14() { pi14 = 1; th14 = 1.645; seed14 = 1; grp14 = false; sorted14 = false; tm14 = 0; town14 = makeTown14(NPOP14, PREV14[pi14], seed14, 0); }
function rebuild14() { town14 = makeTown14(NPOP14, PREV14[pi14], seed14, grp14 ? SHIFT14 : 0); }
function makeTown14(n, prev, seed, shift) {   // 状態のある灯りをちょうど n × prev 個えらび、点数をつける
  rngPush(seed * 61 + 14); let m = Math.round(n * prev), a = []; for (let i = 0; i < n; i++) a.push({ st: i < m, g: i % 2, z: randn(), r: rnd() }); a.sort((p, q) => p.r - q.r); for (let e of a) e.sc = e.z + (e.st ? SEP14 : 0) + (e.g === 1 ? shift : 0); rngPop(); return a;
}
function tpr14(th, sh) { return 1 - normCdf(th - SEP14 - (sh || 0)); }   // 見つける力：状態のある灯りで鳴る割合
function fpr14(th, sh) { return 1 - normCdf(th - (sh || 0)); }           // まちがって鳴る割合
function ppv14(p, t, f) { return (p * t) / Math.max(1e-300, p * t + (1 - p) * f); }   // 鳴ったうちの、本当の当たり
function count14(a, th, g) { let c = { tp: 0, fp: 0, fn: 0, tn: 0 }; for (let e of a) { if (g !== undefined && e.g !== g) continue; let on = e.sc > th; c[on ? (e.st ? 'tp' : 'fp') : e.st ? 'fn' : 'tn']++; } return c; }

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000; if (autoOn) { tm14 += dt; if (tm14 > 7) { tm14 = 0; if (grp14) { grp14 = false; pi14 = 1; } else if (pi14 === 1) pi14 = 4; else if (pi14 === 4) pi14 = 6; else { pi14 = 3; grp14 = true; } rebuild14(); } }
  let c = count14(town14, th14), p = PREV14[pi14], hit = c.tp + c.fp, pv = hit ? c.tp / hit : 0;
  hudTitle('95 % 正しくても：まれな状態をさがすと', '↑↓ 本当の割合 ' + fmtN(100 * p, 1) + ' %　← → しきい値 ' + fmtN(th14, 2) + '　G グループの見方' + (grp14 ? '（A と B）' : '') + '　N 別の町　W 並べかえ' + '　A 自動　R 最初から　S 保存');
  // ---- 町の灯り
  let x0 = 40, y0 = 104, w = width * 0.52, h = height - 250, nx = 50, ny = 40, cw = w / nx, ch = h / ny; panelBox(x0, y0, w, h); let rank = (e) => (e.sc > th14 ? (e.st ? 0 : 1) : e.st ? 2 : 3) + (grp14 ? 4 * e.g : 0), list = sorted14 ? town14.slice().sort((a, b) => rank(a) - rank(b)) : grp14 ? town14.slice().sort((a, b) => a.g - b.g) : town14, big = Math.min(cw, ch);
  noStroke(); list.forEach((e, i) => { let x = x0 + ((i % nx) + 0.5) * cw, y = y0 + (Math.floor(i / nx) + 0.5) * ch, on = e.sc > th14; if (on) { if (e.st) glowAt(x, y, big * 1.5, CORAL, 0.9); fill(...(e.st ? CORAL : AMBERC)); circle(x, y, big * (e.st ? 0.95 : 0.72)); } else if (e.st) { fill(...SKYC); circle(x, y, big * 0.85); } else { fill(104, 92, 140); circle(x, y, big * 0.36); } });
  if (grp14) { stroke(...CREAM, 140); strokeWeight(1.5); line(x0, y0 + h / 2, x0 + w, y0 + h / 2); noStroke(); for (let [s, y] of [['グループ A', y0 + 20], ['グループ B', y0 + h / 2 + 20]]) { fill(30, 22, 52, 220); rect(x0 + 6, y - 15, 84, 22, 6); note(s, x0 + 12, y + 1, CREAM, 13); } }
  let ly = y0 + h + 28, it = [[CORAL, '鳴って、本当に当たり ' + c.tp], [AMBERC, '鳴ったけれど、まちがい ' + c.fp], [SKYC, '見のがし ' + c.fn], [[150, 138, 184], '静かで、正しい ' + c.tn]]; let lx = x0; it.forEach((q) => { noStroke(); fill(...q[0]); circle(lx + 6, ly - 5, 11); note(q[1], lx + 17, ly, CREAM, 13); lx += 17 + q[1].length * 11.8 + 16; });
  note('鳴った ' + hit + ' のうち、本当の当たりは', x0, ly + 46, CREAM, 18); note(Math.round(100 * pv) + ' %', x0 + 322, ly + 52, pv < 0.5 ? AMBERC : OKC, 40); let sayNo = 1 - p, ac = (c.tp + c.tn) / NPOP14; note('正しかった割合は全体で ' + fmtN(100 * ac, 1) + ' %。でも「いつも鳴らない」だけの装置でも ' + fmtN(100 * sayNo, 1) + ' %', x0, ly + 78, DIMC, 13);
  // ---- 右上：点数の 2 つの山としきい値
  let gx = x0 + w + 70, gw = width - gx - 40, g = { x: gx, y: 126, w: gw, h: height * 0.2, x0: -3.5, x1: 7, y0: 0, y1: 0.46 }, xs = [], a = [], b = [], d = []; for (let i = 0; i <= 120; i++) { let v = -3.5 + (10.5 * i) / 120; xs.push(v); a.push(0.3989 * Math.exp((-v * v) / 2)); b.push(0.3989 * Math.exp((-((v - SEP14) ** 2)) / 2)); d.push(0.3989 * Math.exp((-((v - SHIFT14) ** 2)) / 2)); }
  plotAxes(g, '装置の点数', '点数の広がり（山の高さはそろえた）', [-2, 0, 2, 4, 6], []); noStroke(); fill(...AMBERC, 90); for (let i = 0; i < 120; i++) if (xs[i] > th14) rect(gX(g, xs[i]), gY(g, a[i]), gw / 120 + 0.6, g.y + g.h - gY(g, a[i])); drawCurve(g, a, [180, 168, 214], 2.5, xs); drawCurve(g, b, CORAL, 2.5, xs); if (grp14) drawCurve(g, d, LILAC, 2, xs); stroke(...CREAM); strokeWeight(2); line(gX(g, th14), g.y, gX(g, th14), g.y + g.h); note('しきい値 →鳴る', gX(g, th14) + 6, g.y + 16, CREAM, 12); note('ない', gX(g, -1.9), g.y + 40, [200, 190, 226], 13); note('ある', gX(g, 4.6), g.y + 40, CORAL, 13);
  let yy = g.y + g.h + 54; note('見つける力 ' + fmtN(100 * tpr14(th14), 1) + ' %　　まちがって鳴る割合 ' + fmtN(100 * fpr14(th14), 1) + ' %', gx, yy, CREAM, 15);
  if (!grp14) {     // 割合と、当たりの割合の曲線
    let q = { x: gx + 30, y: yy + 44, w: gw - 30, h: height - yy - 44 - 120, x0: -3, x1: 0, y0: 0, y1: 1 }; plotAxes(q, '本当の割合（対数）', '鳴ったうちの、本当の当たり', [], [0, 0.5, 1]); let u = [], v = []; for (let i = 0; i <= 90; i++) { let l = -3 + i / 30; u.push(l); v.push(ppv14(Math.pow(10, l), tpr14(th14), fpr14(th14))); } drawCurve(q, v, AMBERC, 3, u); for (let [l, s] of [[-3, '0.1 %'], [-2, '1 %'], [-1, '10 %'], [0, '100 %']]) noteC(s, gX(q, l), q.y + q.h + 16, DIMC, 12); stroke(...DIMC); strokeWeight(1); line(q.x, gY(q, 0.5), q.x + q.w, gY(q, 0.5)); let px = gX(q, Math.log10(p)), f = ppv14(p, tpr14(th14), fpr14(th14)); glowAt(px, gY(q, f), 26, CREAM, 0.8); noStroke(); fill(...CREAM); circle(px, gY(q, f), 12); note('式では ' + fmtN(100 * f, 1) + ' %。この町で数えると ' + fmtN(100 * pv, 1) + ' %', gx, height - 58, AMBERC, 15);
  } else {
    let G = [count14(town14, th14, 0), count14(town14, th14, 1)], y3 = yy + 40; note('同じ装置・同じしきい値でも、誤りはグループでちがう', gx, y3, CREAM, 15); [['まちがって鳴る割合', G.map((k) => k.fp / Math.max(1, k.fp + k.tn)), 0.3], ['見のがす割合', G.map((k) => k.fn / Math.max(1, k.fn + k.tp)), 0.3], ['鳴ったうちの当たり', G.map((k) => k.tp / Math.max(1, k.tp + k.fp)), 1]].forEach((r, k) => { let y = y3 + 34 + k * 74; note(r[0], gx, y, DIMC, 14); r[1].forEach((v, i) => { let z = y + 10 + i * 22; note('AB'[i], gx, z + 13, CREAM, 14); noStroke(); fill(...LINEC); rect(gx + 22, z, gw - 100, 15, 5); fill(...[AMBERC, LILAC][i]); rect(gx + 22, z, Math.max(2, (gw - 100) * clampv(v / r[2], 0, 1)), 15, 5); noteR(fmtN(100 * v, 1) + ' %', gx + gw, z + 13, CREAM, 14); }); }); note('「全体で何 % 正しいか」だけでは、このちがいは見えない', gx, height - 58, AMBERC, 14);
  }
  autoBadge(); drawSelfTest();
}
function mousePressed() { seed14++; rebuild14(); autoOn = false; }
function keyPressed() {
  if (commonKey('error_costs', reset14)) return false;
  if (key === UP_ARROW) { pi14 = Math.min(PREV14.length - 1, pi14 + 1); rebuild14(); autoOn = false; }
  if (key === DOWN_ARROW) { pi14 = Math.max(0, pi14 - 1); rebuild14(); autoOn = false; }
  if (key === LEFT_ARROW) { th14 = Math.max(-1, th14 - 0.2); autoOn = false; }
  if (key === RIGHT_ARROW) { th14 = Math.min(5, th14 + 0.2); autoOn = false; }
  if (key === 'g' || key === 'G') { grp14 = !grp14; rebuild14(); autoOn = false; }
  if (key === 'n' || key === 'N') { seed14++; rebuild14(); }
  if (key === 'w' || key === 'W') sorted14 = !sorted14;
  return false;
}

// やってみよう
// 1. 本当の割合が 1 % のとき、鳴った灯りの何割が当たり？　50 % なら？　装置は同じなのに、なぜ変わる？
// 2. しきい値を右へ動かすと、まちがいはへる。かわりに何がふえる？
// 3. 鳴らされた 1 人 1 人は、そのあと何をされるだろう。まちがいの害は、見のがしの害とどちらが大きい？
// 4. ★ G のグループの見方で SHIFT14 を変えよう。誤りを同じにするには、しきい値を分ける？　装置を直す？　使わない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let t = tpr14(1.645), f = fpr14(1.645); check('しきい値 1.645 で、見つける力 95 %・まちがって鳴る割合 5 %', near(t, 0.95, 5e-4) && near(f, 0.05, 5e-4));
  check('手計算：割合 1 % なら 0.0095 ÷ (0.0095 + 0.0495) = 16.1 %。半分より小さい', near(ppv14(0.01, 0.95, 0.05), 0.0095 / 0.059, 1e-12) && ppv14(0.01, t, f) < 0.2); check('割合 50 % なら 95 %', near(ppv14(0.5, 0.95, 0.05), 0.95, 1e-12));
  let c = { tp: 0, fp: 0, fn: 0, tn: 0 }, n = 0; for (let s = 1; s <= 40; s++) { let k = count14(makeTown14(NPOP14, 0.01, s, 0), 1.645); for (let q in k) { c[q] += k[q]; n += k[q]; } } check('2000 の町を 40 回数えた割合も、式と合う（3 ポイント以内）', n === 80000 && Math.abs(c.tp / (c.tp + c.fp) - ppv14(0.01, t, f)) < 0.03 && c.tp + c.fn === 800);
  let up = true; for (let i = 1; i < PREV14.length; i++) if (!(ppv14(PREV14[i], t, f) > ppv14(PREV14[i - 1], t, f))) up = false; check('本当の割合が高いほど、鳴ったうちの当たりはふえる', up); check('しきい値を上げると、まちがいはへるが、見つける力も下がる', fpr14(2.5) < f && tpr14(2.5) < t);
  let a = { fp: 0, tn: 0 }, b = { fp: 0, tn: 0 }; for (let s = 1; s <= 10; s++) { let w = makeTown14(NPOP14, 0.05, s, SHIFT14), p = count14(w, 1.645, 0), q = count14(w, 1.645, 1); a.fp += p.fp; a.tn += p.tn; b.fp += q.fp; b.tn += q.tn; } let ra = a.fp / (a.fp + a.tn), rb = b.fp / (b.fp + b.tn); check('装置のくせがあるグループ B では、まちがって鳴る割合が約 2.5 倍（式 12.6 % と 5 %）', rb > 2 * ra && Math.abs(rb - fpr14(1.645, SHIFT14)) < 0.02 && Math.abs(ra - f) < 0.02); reportSelfTest();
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
