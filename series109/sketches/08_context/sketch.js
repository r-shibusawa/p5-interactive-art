// ============================================
// 08 同じ顔、違う意味 ─ 顔は同じでも、まわりの場面が変わると、見る人の「読み方」が変わる。
//   場面から思うこと（事前） × 顔の手がかり（尤度） → 読み方（事後）　　ベイズの定理で合わせる模型
// ← → 場面　↑↓ 顔　Z X 顔の手がかりの強さ　C 場面をかくす　A 自動　R 最初から　S 画像を保存
// （表の数は、この教材で決めた模型。計算しているのは「見る人の読み方」で、この顔の本当の気持ちではない）
// ============================================

const READ8 = ['うれしい', 'おどろき', 'こわい', 'かなしい'], RCOL8 = [[255, 192, 96], [206, 164, 244], [150, 224, 200], [130, 180, 245]];
const SCENE8 = [                         // ★ 場面 [ことば, その場面で思うことの割合（合計 1）, 短い名前]
  ['たんじょう日の部屋', [0.62, 0.3, 0.03, 0.05], '誕生日'], ['夜の森', [0.05, 0.25, 0.6, 0.1], '森'], ['見送りの駅', [0.2, 0.08, 0.07, 0.65], '駅'], ['何もない部屋', [0.25, 0.25, 0.25, 0.25], '何もない部屋'],
];
const FACE8 = [                          // ★ 顔 [ことば, 8 つの部品の強さ, その気持ちのときにこの顔が出る割合の比]
  ['眉が上がり、口が開いた顔', [0.9, 0.9, 0, 0.7, 0, 0.1, 0, 0.8], [0.25, 0.8, 0.6, 0.08]], ['口の端が上がった顔', [0, 0, 0, 0, 0.7, 0.85, 0, 0], [0.8, 0.2, 0.08, 0.2]],
  ['眉の内がわが上がり、口の端が下がった顔', [0.8, 0, 0.4, 0, 0, 0, 0.8, 0], [0.06, 0.12, 0.35, 0.8]], ['動きのない顔', [0, 0, 0, 0, 0, 0, 0, 0], [0.4, 0.4, 0.4, 0.4]],
];
let sc8 = 0, fc8 = 0, pow8 = 1, hide8 = false, tm8 = 0, showP8 = [0.25, 0.25, 0.25, 0.25], au8 = FACE8[0][1].slice(), dots8 = [], cnt8 = [0, 0, 0, 0];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); seedRng(8); for (let i = 0; i < 70; i++) dots8.push([rnd(), rnd(), rnd()]); reset8(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function reset8() { sc8 = 0; fc8 = 0; pow8 = 1; hide8 = false; tm8 = 0; }
function prior8() { return hide8 ? [0.25, 0.25, 0.25, 0.25] : SCENE8[sc8][1]; }
function bayes8(pr, li, pw) { let q = pr.map((p, i) => p * Math.pow(li[i], pw)), z = sumOf(q); return q.map((v) => v / z); }   // 事後 = 事前 × 尤度 ÷ 合計
function count8(pr, li, n, seed) {       // 確かめ：n 回の「場面での気持ち → 顔が出るか」を作り、その顔が出た回だけを数える
  rngPush(seed); let c = pr.map(() => 0), tot = 0; for (let i = 0; i < n; i++) { let u = rnd(), k = 0; while (k < pr.length - 1 && u >= pr[k]) { u -= pr[k]; k++; } if (rnd() < li[k]) { c[k]++; tot++; } } rngPop(); return { f: c.map((v) => v / Math.max(1, tot)), tot };
}
function sceneArt8(x, y, w, h, t) {      // 場面の絵（自作の図形だけ）
  let c = drawingContext; c.save(); c.beginPath(); c.roundRect(x, y, w, h, 16); c.clip(); noStroke(); let k = hide8 ? 3 : sc8, D = dots8;
  fill(...[[92, 56, 88], [18, 26, 44], [84, 70, 110], [58, 50, 82]][k]); rect(x, y, w, h);
  if (k === 0) { for (let i = 0; i < 11; i++) { let px = x + ((i + 0.5) * w) / 11, py = y + 40 + 26 * Math.sin((i / 10) * Math.PI); fill(...[AMBERC, CORAL, SKYC, LILAC][i % 4]); triangle(px - 17, py, px + 17, py, px, py + 34); } for (let i = 0; i < 6; i++) { let px = x + w * (0.07 + 0.172 * i), py = y + h * (0.42 + 0.06 * Math.sin(i * 2.2)) + 5 * Math.sin(t + i); stroke(...CREAM, 90); strokeWeight(1.5); line(px, py, px, y + h); noStroke(); fill(...[CORAL, AMBERC, LILAC, SKYC][i % 4], 220); ellipse(px, py, 50, 60); } fill(120, 70, 90); rect(x, y + h * 0.86, w, h * 0.14); }
  if (k === 1) { glowAt(x + w * 0.84, y + h * 0.17, h * 0.4, [220, 230, 255], 0.7); fill(236, 238, 250); circle(x + w * 0.84, y + h * 0.17, 54); for (let i = 0; i < 15; i++) { let px = x + D[i][0] * w, tw = 14 + 22 * D[i][1]; fill(8 + 14 * D[i][2], 14 + 14 * D[i][2], 30 + 14 * D[i][2]); rect(px, y, tw, h); triangle(px - 60, y + h * 0.3, px + tw + 60, y + h * 0.3, px + tw / 2, y - 40); } for (let i = 0; i < 5; i++) { let px = x + w * (0.1 + 0.19 * i), py = y + h * (0.3 + 0.4 * D[i + 20][1]), o = Math.sin(t * 0.8 + i * 2) > -0.7 ? 6 : 1; fill(240, 214, 120); ellipse(px, py, 8, o); ellipse(px + 18, py, 8, o); } }
  if (k === 2) { glowAt(x + w * 0.2, y + h * 0.5, h * 0.6, CORAL, 0.5); let tx = x + w * 0.05 - ((t * 12) % (w * 0.3)); fill(48, 40, 74); rect(tx, y + h * 0.36, w * 1.5, h * 0.36, 10); for (let i = 0; i < 9; i++) { fill(255, 224, 160, 220); rect(tx + 30 + i * w * 0.16, y + h * 0.43, w * 0.1, h * 0.13, 5); } fill(66, 56, 88); rect(x, y + h * 0.78, w, h * 0.22); fill(230, 210, 120); rect(x, y + h * 0.8, w, 5); }
  if (k === 3) { fill(74, 64, 100); rect(x, y + h * 0.82, w, h * 0.18); if (hide8) noteC('（場面をかくしている）', x + w / 2, y + 34, DIMC, 15); }
  c.restore();
}

function draw() {
  duskBg(); let dt = frameDt(), t = millis() / 1000;
  if (autoOn) { tm8 += dt; if (tm8 > 4) { tm8 = 0; sc8 = (sc8 + 1) % 4; if (sc8 === 0) fc8 = (fc8 + 1) % 4; } }
  let pr = prior8(), li = FACE8[fc8][2], po = bayes8(pr, li, pow8); for (let i = 0; i < 4; i++) showP8[i] += (po[i] - showP8[i]) * Math.min(1, dt * 5); for (let i = 0; i < 8; i++) au8[i] += (FACE8[fc8][1][i] - au8[i]) * Math.min(1, dt * 5);
  hudTitle('同じ顔、違う意味：場面が変わると、読み方が変わる', '← → 場面（' + (hide8 ? 'かくしている' : SCENE8[sc8][0]) + '）　↑↓ 顔　Z X 顔の手がかりの強さ ' + fmtN(pow8, 1) + '　C 場面をかくす　A 自動　R 最初から　S 保存');
  let w = width * 0.5, x = 40, y = 100, h = height - 190; sceneArt8(x, y, w, h, t); drawFace(x + w / 2, y + h * 0.52, Math.min(h * 0.32, w * 0.27), au8);
  note('顔：' + FACE8[fc8][0], x, y + h + 26, CREAM, 16);
  // ---- 小さな 4 枚：同じ顔 × 4 つの場面での、いちばん多い読み方
  let x0 = x + w + 44, gw = width - x0 - 40, cw = (gw - 100) / 4, rows = [['場面から思うこと（事前）', pr], ['顔の手がかり（比）', li.map((v) => Math.pow(v, pow8))], ['合わせた読み方（事後、合計 1）', showP8]];
  READ8.forEach((s, i) => noteC(s, x0 + 100 + cw * (i + 0.5) - 50, 118, RCOL8[i], 15));
  let bh = (height - 400) / 3; rows.forEach((r, k) => {
    let yy = 138 + k * (bh + 44), m = k === 1 ? Math.max(...r[1]) : 1; note(r[0], x0, yy + 10, k === 2 ? AMBERC : DIMC, 14); if (k) noteR(k === 1 ? '×' : '↓ 合計が 1 になるようにわる', x0 + gw, yy + 10, DIMC, 14);
    stroke(...LINEC); strokeWeight(1); line(x0, yy + 22 + bh, x0 + gw, yy + 22 + bh); r[1].forEach((v, i) => { let H = (bh - 20) * clampv(v / m, 0, 1), bx = x0 + 50 + cw * i, by = yy + 22 + bh; if (k === 2) glowAt(bx + cw * 0.5, by - H / 2, cw * 0.9, RCOL8[i], 0.4 * v); noStroke(); fill(...RCOL8[i], k === 2 ? 255 : 170); rect(bx + cw * 0.16, by - H, cw * 0.68, Math.max(2, H), 5); noteC(fmtN(v, 2), bx + cw * 0.5, by - H - 5, CREAM, 13); });
  });
  let y2 = height - 124, top = argMax(po); note('この場面での、いちばん多い読み方：' + READ8[top], x0, y2, CREAM, 17);
  note('同じ顔でも：' + SCENE8.map((s) => { let q = bayes8(s[1], li, pow8); return s[2] + '→' + READ8[argMax(q)]; }).join('　'), x0, y2 + 26, DIMC, 13);
  note(fc8 === 3 ? '動きのない顔は手がかりにならない → 読み方は、場面から思うことのまま' : 'これは見る人の読み方。この人が本当にどう感じているかは、聞かないと分からない', x0, y2 + 50, AMBERC, 13);
  autoBadge(); drawSelfTest();
}
function mousePressed() { sc8 = (sc8 + 1) % 4; autoOn = false; }
function keyPressed() {
  if (commonKey('context', reset8)) return false;
  if (key === LEFT_ARROW) { sc8 = (sc8 + 3) % 4; autoOn = false; }
  if (key === RIGHT_ARROW) { sc8 = (sc8 + 1) % 4; autoOn = false; }
  if (key === UP_ARROW) { fc8 = (fc8 + 3) % 4; autoOn = false; }
  if (key === DOWN_ARROW) { fc8 = (fc8 + 1) % 4; autoOn = false; }
  if (key === 'z' || key === 'Z') pow8 = Math.max(0, pow8 - 0.2);
  if (key === 'x' || key === 'X') pow8 = Math.min(3, pow8 + 0.2);
  if (key === 'c' || key === 'C') hide8 = !hide8;
  return false;
}

// やってみよう
// 1. 「眉が上がり、口が開いた顔」のまま、← → で場面だけをかえよう。顔は 1 本も動いていないのに、どう見える？
// 2. C で場面をかくすと、何が手がかりになる？　Z で顔の手がかりを 0 にすると？
// 3. 「口の端が上がった顔」+「見送りの駅」。数は、どんな気持ちだと言っている？　あなたの読み方と合う？
// 4. ★ SCENE8 の割合は、だれの経験で決めた数だろう。育った場所がちがう人なら、どう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; let sum = true, n = 0; for (let s of SCENE8) for (let f of FACE8) { let q = bayes8(s[1], f[2], 1); n++; if (!near(sumOf(q), 1, 1e-12) || q.some((v) => v <= 0)) sum = false; }
  check('16 通りの組で、読み方の合計は 1', sum && n === 16 && SCENE8.every((s) => near(sumOf(s[1]), 1, 1e-12)));
  check('動きのない顔（どの気持ちでも同じ割合）では、読み方 = 場面から思うこと', SCENE8.every((s) => bayes8(s[1], FACE8[3][2], 1).every((v, i) => near(v, s[1][i], 1e-12))));
  let top = SCENE8.slice(0, 3).map((s) => argMax(bayes8(s[1], FACE8[0][2], 1))); check('同じ顔なのに、場面でいちばん多い読み方が変わる（部屋：おどろき、森：こわい）', top[0] === 1 && top[1] === 2 && new Set(top).size >= 2);
  let p = SCENE8[1][1], l = FACE8[0][2], q = bayes8(p, l, 1); check('比の形：事後の比 = 事前の比 × 手がかりの比', near(q[2] / q[0], (p[2] / p[0]) * (l[2] / l[0]), 1e-9));
  let h = SCENE8[0][1][0] * 0.25, z = h + 0.3 * 0.8 + 0.03 * 0.6 + 0.05 * 0.08; check('手計算：たんじょう日の部屋 + 口が開いた顔 → うれしい = 0.155 ÷ 0.417 = 0.37', near(bayes8(SCENE8[0][1], l, 1)[0], h / z, 1e-12) && near(h / z, 0.3717, 0.001));
  let c = count8(p, l, 20000, 88); check('2 万回の場面を作って数えた割合も、式と合う', c.tot > 5000 && c.f.every((v, i) => Math.abs(v - q[i]) < 0.02));
  let e1 = bayes8(bayes8(p, l, 1), FACE8[2][2], 1), e2 = bayes8(bayes8(p, FACE8[2][2], 1), l, 1); check('2 つの手がかりは、どちらを先に使っても同じ', e1.every((v, i) => near(v, e2[i], 1e-12)) && !near(e1[0], p[0], 0.001));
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
