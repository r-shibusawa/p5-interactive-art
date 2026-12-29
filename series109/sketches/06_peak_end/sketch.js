// ============================================
// 06 思い出の点数 ─ その瞬間ごとの気分（−1〜1）の「平均」と、あとで思い出したときの「点数」は同じ？
//   思い出の模型：点数 = w × いちばん強い所（ピーク） + (1 − w) × 終わり　　（長さは入っていない！）
// ← → 2 つの 1 日の組　マウスでなぞる 気分の線をかく　↑↓ ピークの重み w　E 終わりをよくする　A 自動　R 最初から　S 画像を保存
// （「ピークと終わりが効く」という報告は多いが、強さは場面によって変わる。ここでは、この教材で決めた模型として動かす）
// ============================================

const PAIR6 = [                          // ★ 2 つの 1 日（1 つの数 = 30 分）
  { nm: ['短く切りあげる', 'やわらかく終える'], a: [-0.2, -0.4, -0.6, -0.8, -0.9, -0.85], b: [-0.2, -0.4, -0.6, -0.8, -0.9, -0.85, -0.6, -0.4, -0.25, -0.15] },
  { nm: ['ずっと、ほどほど', '山があって、よい終わり'], a: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], b: [0, -0.1, 0.1, 0.2, 0.9, 0.3, 0, 0.1, 0.4, 0.7] },
  { nm: ['尻すぼみ', '尻上がり'], a: [0.8, 0.7, 0.6, 0.4, 0.3, 0.1, 0, -0.1, -0.2, -0.3], b: [-0.3, -0.2, -0.1, 0, 0.1, 0.3, 0.4, 0.6, 0.7, 0.8] },
  { nm: ['3 時間の楽しみ', '6 時間の楽しみ'], a: [0.2, 0.5, 0.8, 0.6, 0.4, 0.5], b: [0.2, 0.2, 0.5, 0.5, 0.8, 0.8, 0.6, 0.6, 0.4, 0.4, 0.5, 0.5] },
];
let pr6 = 0, wp6 = 0.5, days6 = [[], []], tm6 = 0, fit6 = [0, 0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); fit6 = recall6(0.5, 300, 5); reset6(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset6() { pr6 = 0; wp6 = 0.5; tm6 = 0; take6(); }
function take6() { days6 = [PAIR6[pr6].a.slice(), PAIR6[pr6].b.slice()]; }
function peak6(x) { let b = 0; for (let v of x) if (Math.abs(v) > Math.abs(b)) b = v; return b; }   // いちばん強い瞬間（よくても、いやでも）
function endOf6(x) { return x[x.length - 1]; }
function memory6(x, w) { return w * peak6(x) + (1 - w) * endOf6(x); }
function recall6(w, n, seed) {           // 合成の回答 n 日分：模型 + ばらつき → [平均, ピーク, 終わり] の重みを回帰で取りもどす
  rngPush(seed); let M = [], y = []; for (let i = 0; i < n; i++) { let v = rndRange(-0.6, 0.6), x = []; for (let k = 0; k < 10; k++) { v = clampv(v + 0.35 * randn(), -1, 1); x.push(v); } M.push([meanOf(x), peak6(x), endOf6(x)]); y.push(memory6(x, w) + 0.1 * randn()); } rngPop(); return lsFit(M, y);
}
function box6(i) { let h = (height - 300) / 2; return { x: 70, y: 124 + i * (h + 46), w: width * 0.56, h, x0: 0, x1: 12, y0: -1.3, y1: 1.3 }; }

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000; if (autoOn) { tm6 += dt; if (tm6 > 10) { tm6 = 0; pr6 = (pr6 + 1) % PAIR6.length; take6(); } }
  hudTitle('思い出の点数：平均と、「ピークと終わり」', '← → 2 つの 1 日の組　マウスでなぞる 気分の線をかく　↑↓ ピークの重み w = ' + fmtN(wp6, 1) + '　E 終わりをよくする　A 自動　R 最初から　S 保存');
  let col = [SKYC, AMBERC], play = autoOn ? clampv(tm6 / 6, 0, 1) : 1;
  days6.forEach((x, i) => {
    let g = box6(i), n = x.length, cw = g.w / 12, pk = peak6(x), pi = x.indexOf(pk); panelBox(g.x, g.y, g.w, g.h); note('AB'[i] + '　' + PAIR6[pr6].nm[i] + '（' + n / 2 + ' 時間）', g.x, g.y - 8, col[i], 16); stroke(...LINEC); line(g.x, gY(g, 0), g.x + g.w, gY(g, 0));
    x.forEach((v, k) => { if (k / 12 > play) return; let cx = g.x + (k + 0.5) * cw, y = gY(g, v), y0 = gY(g, 0); glowAt(cx, y, cw * 0.8, moodCol(v), 0.45); noStroke(); fill(...moodCol(v), 90); rect(cx - cw * 0.36, Math.min(y, y0), cw * 0.72, Math.max(2, Math.abs(y - y0)), 5); lampCritter(cx, y, cw * 0.5, v, Math.abs(v) - 0.4, t + k); });
    if (play > 0.98) { let ring = (k, c, s) => { let cx = g.x + (k + 0.5) * cw, y = gY(g, x[k]); noFill(); stroke(...c); strokeWeight(3); circle(cx, y, cw * 0.86); noteC(s, cx, clampv(y + (x[k] > 0 ? cw * 0.75 : -cw * 0.56), g.y + 18, g.y + g.h - 8), c, 14); }; if (pi === n - 1) ring(pi, CORAL, 'ピークで終わり'); else { ring(pi, CORAL, 'ピーク'); ring(n - 1, LILAC, '終わり'); } }
  });
  noteR('1 日の時間 →', 70 + width * 0.56, box6(1).y + box6(1).h + 20, DIMC, 13);
  // ---- 右：3 つの数え方
  let x0 = width * 0.56 + 110, w = width - x0 - 40, rows = [['気分の合計（時間で足す）', (x) => sumOf(x) / 2, 3.5], ['気分の平均', meanOf, 1], ['思い出の点数（模型）', (x) => memory6(x, wp6), 1]];
  rows.forEach((r, k) => {
    let y = 128 + k * 112, a = r[1](days6[0]), b = r[1](days6[1]); note(r[0], x0, y, CREAM, 16); let mid = x0 + w / 2;
    [a, b].forEach((v, i) => { let yy = y + 14 + i * 26, L = (clampv(v / r[2], -1, 1) * (w / 2 - 50)); noStroke(); fill(...col[i]); rect(Math.min(mid, mid + L), yy, Math.max(2, Math.abs(L)), 18, 4); note('AB'[i], x0, yy + 14, col[i], 14); if (v >= 0) note(fmtN(v, 2), mid + L + 6, yy + 14, CREAM, 13); else noteR(fmtN(v, 2), mid + L - 6, yy + 14, CREAM, 13); });
    stroke(...DIMC); strokeWeight(1); line(mid, y + 10, mid, y + 62); note(Math.abs(a - b) < 0.005 ? '→ 同じ' : '→ ' + (a > b ? 'A' : 'B') + ' のほうがよい', x0, y + 82, a > b + 0.005 ? SKYC : b > a + 0.005 ? AMBERC : DIMC, 14);
  });
  let fx = rows.map((r) => Math.sign(Math.round((r[1](days6[0]) - r[1](days6[1])) * 200))), y1 = 128 + 3 * 112 + 14; if (fx[0] * fx[2] < 0 || fx[1] * fx[2] < 0) note('数え方で、順番がひっくり返った！', x0, y1, CORAL, 17); else note('この組では、数え方をかえても順番は逆にならない', x0, y1, DIMC, 14);
  note('合成の回答 300 日分から、重みを取りもどす', x0, y1 + 40, CREAM, 14); [['平均', 0], ['ピーク', 0.5], ['終わり', 0.5]].forEach((r, i) => { let yy = y1 + 66 + i * 26; note(r[0], x0, yy, DIMC, 13); noStroke(); fill(...LINEC); rect(x0 + 60, yy - 11, w - 200, 12, 6); fill(...LILAC); rect(x0 + 60, yy - 11, Math.max(2, (w - 200) * clampv(fit6[i], 0, 1)), 12, 6); noteR(fmtN(fit6[i], 2) + '（植えた値 ' + r[1] + '）', x0 + w, yy, CREAM, 13); });
  autoBadge(); drawSelfTest();
}
function edit6() { for (let i = 0; i < 2; i++) { let g = box6(i), k = Math.floor(((mouseX - g.x) / g.w) * 12); if (mouseY > g.y && mouseY < g.y + g.h && k >= 0 && k < days6[i].length) { days6[i][k] = clampv(1.3 - (2.6 * (mouseY - g.y)) / g.h, -1, 1); autoOn = false; } } }
function mousePressed() { edit6(); }
function mouseDragged() { edit6(); }
function keyPressed() {
  if (commonKey('peak_end', reset6)) return false;
  if (key === LEFT_ARROW) { pr6 = (pr6 + PAIR6.length - 1) % PAIR6.length; take6(); autoOn = false; }
  if (key === RIGHT_ARROW) { pr6 = (pr6 + 1) % PAIR6.length; take6(); autoOn = false; }
  if (key === UP_ARROW) wp6 = Math.min(1, wp6 + 0.1);
  if (key === DOWN_ARROW) wp6 = Math.max(0, wp6 - 0.1);
  if (key === 'e' || key === 'E') { for (let x of days6) x[x.length - 1] = Math.min(1, x[x.length - 1] + 0.2); autoOn = false; }
  return false;
}

// やってみよう
// 1. 1 組目：B は、いやな時間が長いのに、思い出の点数は B のほうがよい。あなたなら、どちらの 1 日を選ぶ？
// 2. 4 組目：長さが 2 倍でも、平均も思い出の点数も同じ。合計だけがちがう。どの数え方が大事？
// 3. マウスで線をかいて「平均はよいのに、思い出は悪い」1 日を作ろう
// 4. ★ 終わりを「最後の 1 時間の平均」にすると、結果は変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let P = PAIR6[0];
  check('1 組目：B はいやな時間を足しただけなので、合計は B のほうが悪い', P.a.every((v, i) => v === P.b[i]) && P.b.slice(P.a.length).every((v) => v < 0) && sumOf(P.b) < sumOf(P.a) - 1);
  check('それなのに、思い出の点数は B のほうがよい（順番が逆）', memory6(P.b, 0.5) > memory6(P.a, 0.5) + 0.2);
  let Q = PAIR6[1]; check('2 組目：平均は A が上、思い出の点数は B が上', meanOf(Q.a) > meanOf(Q.b) + 0.1 && memory6(Q.b, 0.5) > memory6(Q.a, 0.5) + 0.1);
  let U = PAIR6[2]; check('3 組目：同じ気分を逆の順にならべただけ。平均は同じで、思い出だけがちがう', near(meanOf(U.a), meanOf(U.b), 1e-12) && memory6(U.b, 0.5) > memory6(U.a, 0.5) + 0.3);
  let V = PAIR6[3]; check('4 組目：長さが 2 倍でも、平均と思い出の点数は同じ。合計は 2 倍', near(meanOf(V.a), meanOf(V.b), 1e-12) && near(memory6(V.a, 0.5), memory6(V.b, 0.5), 1e-12) && near(sumOf(V.b), 2 * sumOf(V.a), 1e-12) && sumOf(V.a) > 1);
  check('手計算：[0.2, −0.9, 0.4] で w = 0.5 → 0.5·(−0.9) + 0.5·0.4 = −0.25', near(memory6([0.2, -0.9, 0.4], 0.5), -0.25, 1e-12));
  let f = recall6(0.5, 300, 5); check('合成の回答から、平均 0・ピーク 0.5・終わり 0.5 の重みがもどる', Math.abs(f[0]) < 0.08 && Math.abs(f[1] - 0.5) < 0.08 && Math.abs(f[2] - 0.5) < 0.08);
  let f2 = recall6(0.8, 300, 6); check('植える重みをかえると、もどる重みも変わる', f2[1] > f2[2] + 0.4); reportSelfTest();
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
// ---- 灯りの生きもの（ちょうちんのような体。顔の表情ではなく、灯りの色・明るさ・体ののびで気分を表す：この教材の決めごと）
function lampCritter(x, y, s, v, a, t, col) {   // s 大きさ、v 快・不快（−1〜1）、a 覚醒（−1〜1）、t 時刻
  let k = 0.5 + 0.5 * clampv(a, -1, 1), hop = Math.abs(Math.sin(t * (1.5 + 2 * k))) * s * 0.16 * k, st = 1 + 0.12 * (k - 0.5) + 0.03 * Math.sin(t * (1.5 + 3 * k)), c = col || moodCol(clampv(v, -1, 1));
  let yy = y - hop; glowAt(x, yy, s * (1.1 + 0.7 * k), c, 0.25 + 0.35 * k);
  noStroke(); fill(16, 12, 34, 90); ellipse(x, y + s * 0.56, s * (0.8 - 0.2 * (hop / s)), s * 0.12);
  fill(...mixCol(c, [255, 255, 255], 0.15)); ellipse(x, yy, s * 0.86 / st, s * st);
  stroke(...mixCol(c, NIGHT, 0.35)); strokeWeight(Math.max(1, s * 0.012)); noFill();
  for (let i = -1; i <= 1; i++) ellipse(x, yy, (s * 0.86 / st) * Math.abs(i * 0.5 + 0.001), s * st * 0.98);
  noStroke(); fill(...mixCol(c, NIGHT, 0.6)); rect(x - s * 0.17, yy - s * st * 0.55, s * 0.34, s * 0.09, 3); rect(x - s * 0.15, yy + s * st * 0.46, s * 0.3, s * 0.08, 3);
  fill(40, 28, 56); circle(x - s * 0.14, yy - s * 0.02, s * 0.075); circle(x + s * 0.14, yy - s * 0.02, s * 0.075);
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
