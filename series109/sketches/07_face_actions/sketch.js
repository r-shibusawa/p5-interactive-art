// ============================================
// 07 顔の部品を動かす ─ 眉・目・ほお・口の動きを、番号と強さで書きとめる。エクマンとフリーセンの FACS（1978）の考え方。
// FACS は「どこが、どれだけ動いたか」の記録のしかたで、「どんな気持ちか」の判定ではない。同じ記録に、いろいろな場面がありうる。
// 1〜8 部品をえらぶ　← → その強さ　スペース 強さを 0 と 1 で切りかえ　0 全部もどす　V 点と矢印　A 自動　R 最初から　S 保存
// （番号は FACS の番号にならった。FACS の動きは 40 以上あり、ここでは 8 つだけを、とても簡単な線の動きにした）
// ============================================

const DEMO7 = [                          // ★ 自動デモ：[8 つの強さ（番号 1, 2, 4, 5, 6, 12, 15, 26 の順）, この動きが起こりうる場面]
  { au: [0, 0, 0, 0, 0, 0, 0, 0], why: ['ぼんやりしている', '集中している', 'ただ休んでいる'] },
  { au: [0.9, 0.9, 0, 0.8, 0, 0, 0, 0.8], why: ['おどろいた', '遠くの人をよんでいる', '目薬をさす前'] },
  { au: [0, 0, 0, 0, 0.8, 0.9, 0, 0], why: ['うれしい', 'あいさつの礼儀', 'まぶしくて目を細めた'] },
  { au: [0, 0, 0.9, 0, 0, 0, 0, 0], why: ['腹が立った', '小さな字を読んでいる', '日ざしがまぶしい'] },
  { au: [0.8, 0, 0.5, 0, 0, 0, 0.8, 0], why: ['かなしい', '「うーん」と考えている', 'お芝居の練習'] },
  { au: [0, 0, 0.7, 0, 0.7, 0.4, 0, 0.7], why: ['大笑いのとちゅう', '重いものを持ち上げた', '熱いものを食べた'] },
];
let au7 = new Array(8).fill(0), aim7 = new Array(8).fill(0), sel7 = 0, arrow7 = true, tm7 = 0, demo7 = 1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); reset7(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset7() { au7 = new Array(8).fill(0); aim7 = DEMO7[1].au.slice(); sel7 = 0; arrow7 = true; tm7 = 0; demo7 = 1; }
function level7(v) { return v < 0.05 ? '' : 'ABCDE'[Math.min(4, Math.floor(v * 5))]; }   // 強さを A（かすか）〜E（最大）の 5 段に
function codeOf7(au) { let o = UNITS.map((u, i) => (level7(au[i]) ? u[0] + level7(au[i]) : '')).filter((s) => s); return o.length ? o.join(' + ') : '0（動きなし）'; }
function decode7(p) {                    // 逆向き：点の場所だけから、8 つの強さを最小二乗で読みとる
  let X = [], y = []; for (let k of PTS) for (let c = 0; c < 2; c++) { X.push(UNITS.map((u) => (u[2][k] ? u[2][k][c] : 0))); y.push(p[k][c] - REST[k][c]); } return lsFit(X, y);
}

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000;
  if (autoOn) { tm7 += dt; if (tm7 > 5) { tm7 = 0; demo7 = (demo7 + 1) % DEMO7.length; aim7 = DEMO7[demo7].au.slice(); } }
  for (let i = 0; i < 8; i++) au7[i] += (aim7[i] - au7[i]) * Math.min(1, dt * 5);
  hudTitle('顔の部品を動かす：動きの記録と、気持ちの判定はちがう', '1〜8 部品　← → 強さ　スペース 0 と 1　0 全部もどす　V 点と矢印　A 自動　R 最初から　S 保存');
  let cx = width * 0.29, cy = 100 + (height - 210) * 0.47, s = Math.min((height - 210) * 0.43, width * 0.2), p = drawFace(cx, cy, s, au7);
  if (arrow7) for (let m of [-1, 1]) for (let k of PTS) {
    let a = REST[k], b = p[k], ax = cx + m * a[0] * s, ay = cy + a[1] * s, bx = cx + m * b[0] * s, by = cy + b[1] * s, on = UNITS[sel7][2][k]; stroke(...CORAL); strokeWeight(2.5); if (Math.hypot(bx - ax, by - ay) > 3) line(ax, ay, bx, by);
    noStroke(); fill(...(on ? CORAL : [90, 70, 130]), on ? 255 : 170); circle(bx, by, on ? 10 : 6);
  }
  noteC('記録：' + codeOf7(au7), cx, height - 64, AMBERC, 20); noteC('数字 = 部品の番号、A〜E = 強さ', cx, height - 42, DIMC, 13);
  // ---- 右：8 つのつまみ
  let x0 = width * 0.55, w = width - x0 - 40, rh = Math.min(38, (height * 0.5) / 8), back = decode7(p); note('部品', x0, 112, DIMC, 13); noteR('点の動きから逆に読みとった強さ', x0 + w, 112, DIMC, 13);
  UNITS.forEach((u, i) => {
    let y = 122 + i * rh; noStroke(); fill(...(i === sel7 ? mixCol(PANEL, CORAL, 0.3) : PANEL), 225); rect(x0, y, w, rh - 5, 7); note(i + 1 + '：', x0 + 10, y + rh * 0.6, i === sel7 ? CREAM : DIMC, 14); note('No.' + u[0] + '　' + u[1], x0 + 36, y + rh * 0.6, i === sel7 ? CREAM : DIMC, 14);
    let bx = x0 + 256, bw = w - 326; fill(...LINEC); rect(bx, y + rh * 0.36, bw, 8, 4); fill(...AMBERC); rect(bx, y + rh * 0.36, Math.max(1, bw * au7[i]), 8, 4); circle(bx + bw * au7[i], y + rh * 0.36 + 4, 13); noteR(fmtN(back[i], 2), x0 + w - 12, y + rh * 0.6, SKYC, 14);
  });
  // ---- 右下：気持ちは決まらない
  let y1 = 122 + 8 * rh + 14, h1 = height - y1 - 50; panelBox(x0, y1, w, h1); note('この記録から、気持ちは分かる？', x0 + 18, y1 + 30, CREAM, 17);
  let near7 = 0, best = 9; DEMO7.forEach((d, i) => { let e = 0; for (let k = 0; k < 8; k++) e += (d.au[k] - aim7[k]) ** 2; if (e < best) { best = e; near7 = i; } });
  let why = best < 0.4 ? DEMO7[near7].why : ['（自分で考えてみよう）', '（2 つ目は？）', '（3 つ目は？）']; note('同じ動きが起こりうる場面：', x0 + 18, y1 + 58, DIMC, 14);
  why.forEach((q, i) => { let bx = x0 + 18 + (i * (w - 36)) / 3, bw = (w - 36) / 3 - 10; noStroke(); fill(250, 244, 232); rect(bx, y1 + 72, bw, 40, 10); textAlign(CENTER, CENTER); fill(60, 40, 80); textSize(bw < 150 ? 12 : 14); text(q, bx + bw / 2, y1 + 92); textAlign(LEFT, BASELINE); });
  note('点の動き → 番号と強さ　は、計算でもどせる（上の空色の数）', x0 + 18, y1 + 140, SKYC, 14); note('番号と強さ → 気持ち　は、1 つに決まらない。場面や人によって変わる', x0 + 18, y1 + 163, CORAL, 14);
  if (h1 > 225) { note('「顔の動きだけから感情を確かに読みとれる」という考えには、', x0 + 18, y1 + 200, DIMC, 13); note('十分な裏付けがない（バレットら 2019 の総説）', x0 + 18, y1 + 221, DIMC, 13); }
  autoBadge(); drawSelfTest();
}
function keyPressed() {
  if (commonKey('face_actions', reset7)) return false;
  if (/^[1-8]$/.test(key)) { sel7 = +key - 1; autoOn = false; }
  if (key === LEFT_ARROW) { aim7[sel7] = Math.max(0, aim7[sel7] - 0.1); autoOn = false; }
  if (key === RIGHT_ARROW) { aim7[sel7] = Math.min(1, aim7[sel7] + 0.1); autoOn = false; }
  if (key === ' ') { aim7[sel7] = aim7[sel7] > 0.5 ? 0 : 1; autoOn = false; }
  if (key === '0') { aim7 = new Array(8).fill(0); autoOn = false; }
  if (key === 'v' || key === 'V') arrow7 = !arrow7;
  return false;
}

// やってみよう
// 1. 0 で全部もどしてから、6（口の端を引き上げる）だけを動かそう。5（ほおを上げる）も足すと、見え方はどう変わる？
// 2. 3（眉を下げて寄せる）だけの顔。腹を立てている？　それとも、小さな字を読んでいる？
// 3. となりの人に「記録」だけを伝えて、同じ顔を作ってもらおう。記録は正しく伝わる？
// 4. ★ DEMO7 に自分の組み合わせと、ありうる場面を 3 つ足そう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let zero = new Array(8).fill(0), p0 = facePts(zero);
  check('強さが全部 0 なら、どの点も動かない', PTS.every((k) => p0[k][0] === REST[k][0] && p0[k][1] === REST[k][1]) && codeOf7(zero).startsWith('0'));
  let own = true, moved = 0; UNITS.forEach((u, i) => { let a = zero.slice(); a[i] = 1; let p = facePts(a); for (let k of PTS) { let d = Math.hypot(p[k][0] - REST[k][0], p[k][1] - REST[k][1]); if (u[2][k] ? d < 0.01 : d !== 0) own = false; if (d > 0) moved++; } });
  check('それぞれの部品は、自分の点だけを動かす', own && moved >= 12);
  let a = [0.3, 0.8, 0.5, 0.2, 0.9, 0.4, 0.7, 0.6], b = decode7(facePts(a)); check('点の場所から、8 つの強さをぴったり読みもどせる（重なった動きもほどける）', b.every((v, i) => near(v, a[i], 1e-9)));
  let h = facePts(a.map((v) => v / 2)), f = facePts(a); check('強さを半分にすると、動きもちょうど半分', PTS.every((k) => [0, 1].every((c) => near(h[k][c] - REST[k][c], (f[k][c] - REST[k][c]) / 2, 1e-12))));
  let one = (i) => { let z = zero.slice(); z[i] = 1; return facePts(z); }; check('6 番目（12）は口の端を上へ、7 番目（15）は下へ。3 番目（4）は眉を下へ、1 番目（1）は上へ', one(5).mc[1] < REST.mc[1] && one(6).mc[1] > REST.mc[1] && one(2).bi[1] > REST.bi[1] && one(0).bi[1] < REST.bi[1]);
  check('強さの段：0.04 → なし、0.1 → A、0.5 → C、1 → E', level7(0.04) === '' && level7(0.1) === 'A' && level7(0.5) === 'C' && level7(1) === 'E');
  check('デモのどの記録にも、ありうる場面が 3 つある', DEMO7.length === 6 && DEMO7.every((d) => d.au.length === 8 && new Set(d.why).size === 3));
  reportSelfTest();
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
// ---- 顔の部品（スケッチ 07・08 で共通）。番号は FACS の番号にならい、8 つだけを、とても簡単にしたもの
const UNITS = [                          // [番号, 動き, 動かす点の組と向き（右半分。左は鏡うつし）] 顔の座標は、半幅がおよそ 1
  [1, '眉の内がわを上げる', { bi: [0, -0.17], bm: [0, -0.06] }],
  [2, '眉の外がわを上げる', { bo: [0, -0.16], bm: [0, -0.07] }],
  [4, '眉を下げて寄せる', { bi: [-0.08, 0.12], bm: [-0.05, 0.1], bo: [-0.01, 0.05] }],
  [5, '上まぶたを上げる', { ut: [0, -0.09] }],
  [6, 'ほおを上げる', { ck: [0.01, -0.12], lt: [0, -0.06] }],
  [12, '口の端を引き上げる', { mc: [0.13, -0.15] }],
  [15, '口の端を下げる', { mc: [0.01, 0.13] }],
  [26, 'あごを下げて口を開く', { ml: [0, 0.3], ch: [0, 0.2] }],
];
const REST = { bi: [0.16, -0.42], bm: [0.38, -0.5], bo: [0.6, -0.42], ut: [0.37, -0.29], lt: [0.37, -0.11], ck: [0.55, 0.12], mc: [0.27, 0.42], mu: [0, 0.4], ml: [0, 0.45], ch: [0, 0.95] };   // 何も動かしていないときの点
const PTS = Object.keys(REST);           // bi/bm/bo 眉、ut/lt まぶた、ck ほお、mc 口の端、mu/ml くちびる、ch あご
function facePts(au) {                   // au = 8 つの強さ（0〜1）→ 点の場所。動きは足し算
  let p = {}; for (let k of PTS) p[k] = REST[k].slice();
  UNITS.forEach((u, i) => { for (let k in u[2]) { p[k][0] += u[2][k][0] * au[i]; p[k][1] += u[2][k][1] * au[i]; } }); return p;
}
function drawFace(cx, cy, s, au, col) {  // 線だけの簡単な顔（s は半幅の画素数）
  let p = facePts(au), c = col || [236, 214, 226], ink = [58, 40, 74], X = (v) => cx + v * s, Y = (v) => cy + v * s;
  glowAt(cx, cy, s * 1.7, c, 0.22); noStroke(); fill(...c);
  let chin = p.ch[1]; beginShape(); for (let i = 0; i <= 60; i++) { let a = (i / 60) * TWO_PI, q = Math.sin(a); vertex(X(0.86 * Math.cos(a) * (q > 0 ? 1 - 0.16 * q * q : 1)), Y(q > 0 ? q * chin : q * 0.95)); } endShape(CLOSE);
  for (let m of [-1, 1]) {
    noStroke(); fill(255, 150, 140, 60 + 90 * au[4]); ellipse(X(m * p.ck[0]), Y(p.ck[1]), s * 0.3, s * 0.17);
    let ex = m * p.ut[0], top = p.ut[1], bot = p.lt[1], mid = -0.2, w = 0.17;      // 目：上まぶたと下まぶたの間
    let lid = () => { beginShape(); for (let i = 0; i <= 14; i++) { let t = i / 7 - 1; vertex(X(ex + w * t), Y(mid + (top - mid) * (1 - t * t))); } for (let i = 14; i >= 0; i--) { let t = i / 7 - 1; vertex(X(ex + w * t), Y(mid + (bot - mid) * (1 - t * t))); } endShape(CLOSE); };
    fill(255, 252, 246); stroke(...ink); strokeWeight(s * 0.02); lid();
    let ir = Math.min(0.075, (bot - top) / 2); noStroke(); fill(...ink); circle(X(ex), Y((top + bot) / 2), 2 * ir * s);
    noFill(); stroke(...ink); strokeWeight(s * 0.05); beginShape();      // 眉：3 点を通る 2 次曲線
    let a = p.bi, b = p.bm, d = p.bo; for (let i = 0; i <= 12; i++) { let t = i / 12, l0 = (1 - t) * (1 - 2 * t), l1 = 4 * t * (1 - t), l2 = t * (2 * t - 1); vertex(X(m * (a[0] * l0 + b[0] * l1 + d[0] * l2)), Y(a[1] * l0 + b[1] * l1 + d[1] * l2)); } endShape();
  }
  let e = p.mc, arcY = (t, y) => e[1] + (y - e[1]) * (1 - t * t), up = p.mu[1] + (e[1] - 0.42) * -0.35, lo = p.ml[1] + (e[1] - 0.42) * -0.35;   // 口：端が上がると、まん中は相対的に下がる
  fill(120, 44, 70); stroke(...ink); strokeWeight(s * 0.03); beginShape(); for (let i = 0; i <= 16; i++) { let t = i / 8 - 1; vertex(X(e[0] * t), Y(arcY(t, up))); } for (let i = 16; i >= 0; i--) { let t = i / 8 - 1; vertex(X(e[0] * t), Y(arcY(t, lo))); } endShape(CLOSE);
  noFill(); stroke(...mixCol(c, ink, 0.4)); strokeWeight(s * 0.02); line(X(-0.03), Y(0.12), X(0.05), Y(0.15)); return p;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
