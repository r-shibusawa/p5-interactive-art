// ============================================
// 04 神経の集団でカーソルを動かす ─ 向きの好みがちがう細胞たちの発火から「動かしたい速度」を復号して、カーソルを動かす。
// 意図（カーソルから見たねらいの向き）→ 発火の数（ポアソン）→ 復号した速度 → カーソル → それを見て、また意図、と輪が閉じている。
// 復号の方法は 2 つ：集団ベクトル（好みの矢印の重みつきの和）と、線形回帰（練習で細胞ごとの式を求めて、逆向きに解く）。
// 集団ベクトルそのものの話は series98 の 12 へ
// マウスの方へ動かす（M で自動と切りかえ）　↑↓ 細胞の数　D 復号の方法　N 別の細胞たち　R 最初から　S 画像を保存
// ============================================

const DT4 = 0.05;                        // 1 回の復号に使う時間 [秒]（50 ms ごとに発火を数える）
const COUNTS4 = [4, 8, 16, 32, 64, 128]; // ★ 細胞の数の候補
const SPEED4 = 1.3;                      // ★ カーソルの速さ（復号した速度 1 のとき、1 秒に動く長さ。円の半径 = 1）
const TR4 = 0.17, LIMIT4 = 4;            // まとの半径、1 回の制限時間 [秒]
let cells4 = [], cal4 = null, mi4 = 2, seed4 = 1034, linear4 = true, auto4 = true, pos4 = [0, 0], goal4 = 0, tm4 = 0, acc4 = 0, hits4 = 0, tries4 = 0, tsum4 = 0, trail4 = [], cnt4 = [], see4 = [], vInt4 = [0, 0], vDec4 = [0, 0], rest4 = 0, msg4 = '', err4 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { mi4 = 2; seed4 = 1034; linear4 = true; auto4 = true; rebuild4(); }
function rebuild4() { seedRng(seed4); cells4 = cellsNew(COUNTS4[mi4]); cal4 = calibrate(cells4, DT4, 400); err4 = COUNTS4.map((m) => [decodeError4(9, m, false), decodeError4(9, m, true)]); hits4 = tries4 = tsum4 = 0; msg4 = ''; newTrial4(); cnt4 = cells4.map(() => 0); see4 = cells4.map(() => 1); }
function newTrial4() { pos4 = [0, 0]; goal4 = rndInt(8); tm4 = 0; trail4 = []; rest4 = 0; }
function spot4(k) { let a = (2 * Math.PI * k) / 8; return [0.82 * Math.cos(a), 0.82 * Math.sin(a)]; }
function wish4(p, to) { let dx = to[0] - p[0], dy = to[1] - p[1], d = Math.hypot(dx, dy), s = Math.min(1, 3 * d); return d > 1e-6 ? [(s * dx) / d, (s * dy) / d] : [0, 0]; }   // 意図した速度：ねらいの向き、近づいたら遅く
function decode4(cs, cal, cnt, lin) { return lin ? linDecode(cal, cnt, DT4) : popVector(cs, cnt, DT4); }
function decodeError4(seed, m, lin) {    // 種つきの 8 組 × 100 回の、復号の誤差（速さ 0.8 に対する割合、2 乗平均の平方根）
  rngPush(seed * 1000 + m); let s = 0, n = 0;
  for (let q = 0; q < 8; q++) { let cs = cellsNew(m), cal = calibrate(cs, DT4, 200); for (let k = 0; k < 100; k++) { let a = 2 * Math.PI * rnd(), v = [0.8 * Math.cos(a), 0.8 * Math.sin(a)], e = decode4(cs, cal, cellCounts(cs, v[0], v[1], DT4), lin); s += (e[0] - v[0]) ** 2 + (e[1] - v[1]) ** 2; n++; } }
  rngPop(); return Math.sqrt(s / n) / 0.8;
}
function tick4() {                       // 50 ms 進める
  if (rest4 > 0) { rest4 -= DT4; if (rest4 <= 0) newTrial4(); return; }
  let to = auto4 ? spot4(goal4) : mouseTo4(); vInt4 = wish4(pos4, to);
  cnt4 = cellCounts(cells4, vInt4[0], vInt4[1], DT4); vDec4 = decode4(cells4, cal4, cnt4, linear4);
  pos4 = [clampv(pos4[0] + vDec4[0] * SPEED4 * DT4, -1.05, 1.05), clampv(pos4[1] + vDec4[1] * SPEED4 * DT4, -1.05, 1.05)]; trail4.push(pos4.slice()); tm4 += DT4;
  for (let k = 0; k < 8; k++) { let s = spot4(k); if (Math.hypot(pos4[0] - s[0], pos4[1] - s[1]) < TR4) { finish4(k === goal4, '着いたまと'); return; } }
  if (tm4 >= LIMIT4) finish4(false, '時間切れ');
}
function finish4(ok, why) { tries4++; tsum4 += tm4; if (ok) hits4++; msg4 = ok ? 'ねらいのまとに着いた（' + fmtN(tm4, 1) + ' 秒）' : why === '時間切れ' ? '時間切れ' : '別のまとに着いた'; rest4 = 0.6; }
function geo4() { return { cx: 300, cy: 400, r: 235 }; }
function mouseTo4() { let g = geo4(); return [(mouseX - g.cx) / g.r, (mouseY - g.cy) / g.r]; }

function draw() {
  dawnBg();
  let m = COUNTS4[mi4], g = geo4();
  hudTitle('神経の集団でカーソルを動かす：発火の数から、動かしたい速度を復号する（模型）', 'M ' + (auto4 ? '自動（ねらいの向きを意図）' : 'マウスの向きを意図') + '　↑↓ 細胞の数（' + m + '）　D 復号（' + (linear4 ? '線形回帰' : '集団ベクトル') + '）　N 別の細胞たち　R 最初から　S 画像を保存');
  acc4 += Math.min(deltaTime, 100) / 1000; while (acc4 >= DT4) { acc4 -= DT4; tick4(); }
  // ---- 左：カーソルと 8 つのまと
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); circle(g.cx, g.cy, g.r * 2.12);
  for (let k = 0; k < 8; k++) { let s = spot4(k); stroke(...(k === goal4 ? MAGE : DIMC)); strokeWeight(k === goal4 ? 4 : 1.5); noFill(); circle(g.cx + s[0] * g.r, g.cy + s[1] * g.r, 2 * TR4 * g.r); }
  stroke(...MINT, 150); strokeWeight(2); polyline(trail4.map((p) => [g.cx + p[0] * g.r, g.cy + p[1] * g.r]));
  let x = g.cx + pos4[0] * g.r, y = g.cy + pos4[1] * g.r; noStroke(); fill(...MINT); circle(x, y, 18);
  strokeWeight(3); stroke(...MAGE); arrowLine(x, y, x + vInt4[0] * 80, y + vInt4[1] * 80, 11); stroke(...MINT); arrowLine(x, y, x + vDec4[0] * 80, y + vDec4[1] * 80, 11);
  if (!auto4) { let q = mouseTo4(); if (Math.hypot(q[0], q[1]) < 1.3) { noFill(); stroke(...MAGE); strokeWeight(1.5); circle(mouseX, mouseY, 14); } }
  legend(40, 676, [[MAGE, '意図した速度（細胞だけが「知っている」）'], [MINT, '発火から復号した速度 → カーソルが動く']]);
  note(msg4, 40, 736, msg4.startsWith('ねらい') ? OKC : AMBR, 14);
  for (let i = 0; i < m; i++) see4[i] += 0.12 * (cnt4[i] - see4[i]);   // 画面の棒と線は、ちらつかないようになめらかに追いかけるだけ（復号には生の数を使う）
  // ---- 右上：細胞ごとの好みの向きと、いまの発火の数
  let px = 620, cx2 = px + 130, cy2 = 262, R = 118;
  note('細胞の好みの向きと、いまの発火', px, 116, INK, 14); noFill(); stroke(...LINEC); strokeWeight(1); circle(cx2, cy2, 2 * R);
  for (let i = 0; i < m; i++) { let r = (see4[i] / DT4 - F_BASE) / F_MOD, a = cells4[i].th, l = clampv(r, -2, 2) * 42; stroke(...(l >= 0 ? SKYC : LINEC)); strokeWeight(m > 40 ? 1.5 : 3); line(cx2, cy2, cx2 + l * Math.cos(a), cy2 + l * Math.sin(a)); noStroke(); fill(...SKYC); circle(cx2 + R * Math.cos(a), cy2 + R * Math.sin(a), m > 40 ? 4 : 7); }
  note('点：好みの向き　線：基準からのずれ（ならした値）', px, 412, DIMC, 12);
  // ---- 右上 2：発火の数の棒
  let bx = 940, bw = width - bx - 50; note('発火の数（細胞ごと、50 ms あたり）', bx, 116, INK, 14);
  panelBox(bx, 130, bw, 250); let w = bw / m; for (let i = 0; i < m; i++) { let h = Math.min(240, see4[i] * 60); noStroke(); fill(...SKYC); rect(bx + i * w + w * 0.1, 378 - h, w * 0.8, h); }
  note('1 個ずつはでたらめに近い。束ねると向きが見える', bx, 412, DIMC, 12);
  // ---- 右下：細胞の数と誤差
  let g2 = { x: 670, y: 470, w: 250, h: 190, x0: 0, x1: COUNTS4.length - 1, y0: 0, y1: 2 };
  plotAxes(g2, '細胞の数', '1 回の復号の誤差（速さに対する割合）', [], [0, 0.5, 1, 1.5, 2]);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP); for (let i = 0; i < COUNTS4.length; i++) text(COUNTS4[i], gX(g2, i), g2.y + g2.h + 4);
  drawCurve(g2, err4.map((e) => Math.min(2, e[0])), AMBR, 2.5); drawCurve(g2, err4.map((e) => Math.min(2, e[1])), MINT, 2.5);
  stroke(...INK); strokeWeight(1); line(gX(g2, mi4), g2.y, gX(g2, mi4), g2.y + g2.h);
  legend(680, 722, [[AMBR, '集団ベクトル'], [MINT, '線形回帰']]);
  // ---- 右下：成績
  let tx = 970, p = tries4 ? hits4 / tries4 : 0, sec = tries4 ? tsum4 / tries4 + 0.6 : 0;
  note('8 つのまとの課題', tx, 480, INK, 15); note('ねらいに着いた ' + hits4 + ' / ' + tries4 + (tries4 ? '（' + fmtN(100 * p, 0) + ' %）' : ''), tx, 510, INK, 15);
  note('1 回の平均 ' + (tries4 ? fmtN(sec, 1) + ' 秒（休みこみ）' : '―'), tx, 536, DIMC, 14);
  note('情報転送率 ' + (tries4 >= 5 ? fmtN(itrPerMin(8, p, sec), 1) + ' ビット/分' : '―（5 回から）'), tx, 566, MINT, 16);
  note('最初に着いたまとを「選んだ」とみなし、', tx, 598, DIMC, 12); note('時間切れ（' + LIMIT4 + ' 秒）はまちがいに数える', tx, 616, DIMC, 12);
  note('合成した発火の模型です。本物よりずっと楽な条件', tx, 640, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { mi4 = Math.min(COUNTS4.length - 1, mi4 + 1); rebuild4(); }
  if (key === DOWN_ARROW) { mi4 = Math.max(0, mi4 - 1); rebuild4(); }
  if (key === 'd' || key === 'D') { linear4 = !linear4; hits4 = tries4 = tsum4 = 0; newTrial4(); }
  if (key === 'm' || key === 'M') { auto4 = !auto4; hits4 = tries4 = tsum4 = 0; newTrial4(); }
  if (key === 'n' || key === 'N') { seed4++; rebuild4(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('cursor_from_neurons', 'png');
  return false;
}

// やってみよう
// 1. ↓ で細胞を 4 個にすると、カーソルはどう動く？ ↑ で 128 個にすると？
// 2. D で集団ベクトルに変えると、曲がったくせのある道になることがある。好みの向きがかたよった組（N で変わる）でためそう
// 3. M でマウスにして、わざとねらいの少し横を意図してみよう。くせを自分で直せる？（輪が閉じている効果）
// 4. ★ SPEED4 を 3 にすると、速くなるかわりに何が起きる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  rngPush(51); let cs = cellsNew(64), cal = calibrate(cs, DT4, 400), s = [0, 0], v = [0.6, 0.3]; for (let k = 0; k < 200; k++) { let e = linDecode(cal, cellCounts(cs, v[0], v[1], DT4), DT4); s[0] += e[0] / 200; s[1] += e[1] / 200; } rngPop();
  let rel = Math.hypot(s[0] - v[0], s[1] - v[1]) / Math.hypot(v[0], v[1]);
  check('64 個の線形の復号（200 回の平均）は、一定の意図の速度を 15 % 以内で当てる（誤差 ' + fmtN(100 * rel, 1) + ' %）', rel < 0.15);
  let e8 = decodeError4(52, 8, true), e64 = decodeError4(52, 64, true);
  check('細胞を 8 → 64 個にすると、1 回の誤差は 0.6 倍より小さくなる（' + fmtN(e8, 2) + ' → ' + fmtN(e64, 2) + '）', e64 < 0.6 * e8);
  let ring = []; for (let i = 0; i < 16; i++) ring.push({ th: (2 * Math.PI * i) / 16, gn: 1 }); let ideal = ring.map((c) => cellHz(c, 0.5, -0.2) * DT4), pv = popVector(ring, ideal, DT4);
  check('好みの向きが等間隔で、ノイズがなければ、集団ベクトルは意図の速度とぴったり一致', near(pv[0], 0.5, 1e-9) && near(pv[1], -0.2, 1e-9));
  let pe = 0, le = 0; rngPush(53); for (let q = 0; q < 8; q++) { let c = cellsNew(16), cl = calibrate(c, DT4, 1000); for (let k = 0; k < 8; k++) { let u = [0.8 * Math.cos((Math.PI * k) / 4), 0.8 * Math.sin((Math.PI * k) / 4)], av = c.map((z) => cellHz(z, u[0], u[1]) * DT4), a = popVector(c, av, DT4), b = linDecode(cl, av, DT4); pe += Math.hypot(a[0] - u[0], a[1] - u[1]) / 51.2; le += Math.hypot(b[0] - u[0], b[1] - u[1]) / 51.2; } } rngPop();
  check('好みの向きがばらばらの 16 個の「くせ」（ノイズを平均で消した誤差）：線形回帰（' + fmtN(le, 2) + '）は集団ベクトル（' + fmtN(pe, 2) + '）の半分より小さい', le < 0.5 * pe && le > 0);
  rngPush(54); let sm = 0, sq = 0, n = 20000; for (let k = 0; k < n; k++) { let q = poisson(1.4); sm += q / n; sq += (q * q) / n; } rngPop();
  check('ポアソン乱数の平均（' + fmtN(sm, 2) + '）と分散（' + fmtN(sq - sm * sm, 2) + '）は、どちらも 1.4（±0.1）', near(sm, 1.4, 0.1) && near(sq - sm * sm, 1.4, 0.1));
  let w = wish4([0, 0], [0.8, 0]), w2 = wish4([0.79, 0], [0.8, 0]);
  check('意図の速度：遠いと速さ 1、近づくと遅くなる', near(w[0], 1, 1e-12) && near(w2[0], 0.03, 1e-9) && w2[1] === 0);
  let mk = (z) => { rngPush(z); let c = cellsNew(8), o = cellCounts(c, 0.5, 0, 0.5); rngPop(); return intHash([o, c.map((q) => q.th)]); };
  check('同じ種なら同じ細胞と発火（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', mk(5) === mk(5) && mk(5) !== mk(6));
  reportSelfTest();
}

// ==================================================
// ここから下は「脳と機械をつなぐ道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（夜明けの実験室：青みがかった黒、ミントとやわらかいマゼンタ、オフホワイトの文字）
const DAWN = [11, 17, 28];               // 背景（夜明け前の青みがかった黒）
const INK = [240, 236, 226];             // 文字（オフホワイト）
const MINT = [122, 226, 190], MAGE = [232, 138, 196], AMBR = [246, 200, 110], SKYC = [120, 180, 246], OKC = [122, 226, 150], BADC = [255, 116, 116];
const DIMC = [150, 168, 186], PANEL = [20, 30, 46], LINEC = [52, 72, 96];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function dawnBg() { background(...DAWN); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, 3); fill(...col); rect(x, y, w * clampv(frac, 0, 1), h, 3); }   // 横の棒（0〜1）
function button3(x, y, w, h, s, on) {   // 押せる場所・えらばれているものの箱
  stroke(...(on ? MINT : LINEC)); strokeWeight(on ? 2.5 : 1); fill(...PANEL); rect(x, y, w, h, 8);
  noStroke(); fill(...(on ? INK : DIMC)); textSize(14); textAlign(CENTER, CENTER); text(s, x + w / 2, y + h / 2); textAlign(LEFT, BASELINE);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ「脳波」をくり返せる）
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
// ---- 小さな線形代数（行列は「行の配列」）
function matMul(a, b) { let n = a.length, m = b[0].length, k = b.length, o = []; for (let i = 0; i < n; i++) { let r = new Array(m).fill(0); for (let t = 0; t < k; t++) { let v = a[i][t]; if (v !== 0) for (let j = 0; j < m; j++) r[j] += v * b[t][j]; } o.push(r); } return o; }
function matT(a) { let o = []; for (let j = 0; j < a[0].length; j++) { let r = []; for (let i = 0; i < a.length; i++) r.push(a[i][j]); o.push(r); } return o; }
function matVec(a, x) { let o = []; for (let i = 0; i < a.length; i++) { let s = 0; for (let j = 0; j < x.length; j++) s += a[i][j] * x[j]; o.push(s); } return o; }
function vecDot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
function vecNorm(a) { return Math.sqrt(vecDot(a, a)); }
function solveLin(a0, b0) {            // a·x = b を解く（ガウスの消去法、部分ピボット選択）。解けないときは null
  let n = a0.length, a = a0.map((r, i) => r.concat([b0[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-300)) return null;
    let t = a[c]; a[c] = a[p]; a[p] = t;
    for (let r = c + 1; r < n; r++) { let f = a[r][c] / a[c][c]; if (f !== 0) for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  let x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = a[r][n]; for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k]; x[r] = s / a[r][r]; }
  return x;
}
function symEig(a0) {                  // 対称行列の固有値と固有ベクトル（ヤコビ法）。vec[k] が k 番目の固有ベクトル、固有値は大きい順
  let n = a0.length, a = a0.map((r) => r.slice()), v = []; for (let i = 0; i < n; i++) { v.push(new Array(n).fill(0)); v[i][i] = 1; }
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      let th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { let x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { let x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let idx = []; for (let i = 0; i < n; i++) idx.push(i);
  idx.sort((i, j) => a[j][j] - a[i][i]);
  return { val: idx.map((i) => a[i][i]), vec: idx.map((i) => v.map((r) => r[i])) };
}
function matInv(a) {                    // 逆行列（1 列ずつ連立方程式を解く）
  let n = a.length, cols = []; for (let j = 0; j < n; j++) { let e = new Array(n).fill(0); e[j] = 1; cols.push(solveLin(a, e) || new Array(n).fill(0)); }
  return matT(cols);
}
function matAdd(a, b, s) { return a.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * b[i][j])); }   // a + s·b
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
// ---- 向きの好みをもつ細胞の集団（模型）：発火率 = 基準 + 深さ × |v| × cos(動きの向き − 好みの向き)、発火の数はポアソン分布
const F_BASE = 20, F_MOD = 16;         // 基準の発火率と、向きによる変化の大きさ [スパイク/秒]（|v| = 1 のとき）
function poisson(lam) {                // ポアソン乱数（クヌースの方法。lam が大きいときは半分ずつに分ける）
  if (!(lam > 0)) return 0; if (lam > 30) return poisson(lam / 2) + poisson(lam / 2);
  let L = Math.exp(-lam), k = 0, p = rnd(); while (p > L) { k++; p *= rnd(); } return k;
}
function cellsNew(m) { let c = []; for (let i = 0; i < m; i++) c.push({ th: 2 * Math.PI * rnd(), gn: rndRange(0.7, 1.3) }); return c; }   // th 好みの向き、gn 個性
function cellHz(c, vx, vy) { return Math.max(0, F_BASE + F_MOD * c.gn * (vx * Math.cos(c.th) + vy * Math.sin(c.th))); }
function cellCounts(cs, vx, vy, dt) { return cs.map((c) => poisson(cellHz(c, vx, vy) * dt)); }                 // dt 秒のあいだの発火の数
function fitLinear(xs, ys, lam) {      // 線形回帰：ys の各列 ≈ xs·w（リッジ lam つき正規方程式）。返り値は [出力の番号][入力の番号]
  let n = xs[0].length, a = []; for (let i = 0; i < n; i++) a.push(new Array(n).fill(0));
  for (let x of xs) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a[i][j] += x[i] * x[j];
  for (let i = 0; i < n; i++) a[i][i] += lam;
  let out = []; for (let k = 0; k < ys[0].length; k++) { let b = new Array(n).fill(0); for (let t = 0; t < xs.length; t++) for (let i = 0; i < n; i++) b[i] += xs[t][i] * ys[t][k]; out.push(solveLin(a, b) || new Array(n).fill(0)); }
  return out;
}
function normRates(cnt, dt) { return cnt.map((c) => (c / dt - F_BASE) / F_MOD); }   // 発火の数 → 基準からのずれ（だいたい −1〜1）
function calibrate(cs, dt, nTrial) {   // 較正：いろいろな向きと速さの「意図」を見せて、細胞ごとに ずれ ≈ c1·vx + c2·vy + c0 を回帰 → 逆向きに解いて速度の重みを作る
  let xs = [], ys = [], m = cs.length;
  for (let k = 0; k < nTrial; k++) { let a = 2 * Math.PI * rnd(), s = Math.sqrt(rnd()), v = [s * Math.cos(a), s * Math.sin(a), 1]; xs.push(v); ys.push(normRates(cellCounts(cs, v[0], v[1], dt), dt)); }
  let C = fitLinear(xs, ys, 1e-6), rv = new Array(m).fill(0), J = [[1e-9, 0], [0, 1e-9]];
  for (let k = 0; k < nTrial; k++) for (let i = 0; i < m; i++) rv[i] += (ys[k][i] - vecDot(C[i], xs[k])) ** 2 / nTrial;   // 細胞ごとのばらつき
  for (let i = 0; i < m; i++) for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) J[p][q] += (C[i][p] * C[i][q]) / Math.max(1e-6, rv[i]);
  let cv = matInv(J), w = [0, 1].map((p) => C.map((c, i) => (cv[p][0] * c[0] + cv[p][1] * c[1]) / Math.max(1e-6, rv[i])));   // W = (CᵀR⁻¹C)⁻¹CᵀR⁻¹
  return { w, c0: C.map((c) => c[2]), cv };   // cv = 復号した速度の誤差の共分散（2 × 2）
}
function linDecode(cal, cnt, dt) { let r = normRates(cnt, dt).map((v, i) => v - cal.c0[i]); return [vecDot(cal.w[0], r), vecDot(cal.w[1], r)]; }
function popVector(cs, cnt, dt) {      // 集団ベクトル：好みの向きの矢印を、基準からのずれで重みづけして足す（2/M 倍で大きさをそろえる）
  let x = 0, y = 0; for (let i = 0; i < cs.length; i++) { let r = (cnt[i] / dt - F_BASE) / F_MOD; x += r * Math.cos(cs[i].th); y += r * Math.sin(cs[i].th); }
  return [(2 * x) / cs.length, (2 * y) / cs.length];
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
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
function traceRow(arr, x, y, w, uvPerPx, col, sw, i0, n) {   // 脳波計の 1 行：arr[i0 .. i0+n) を横幅 w に。たては uvPerPx [µV/ピクセル]、上がプラス
  i0 = i0 || 0; n = n || arr.length - i0; let stride = Math.max(1, Math.floor(n / w)), pts = [];
  for (let i = 0; i < n; i += stride) { let v = arr[i0 + i]; if (isFinite(v)) pts.push([x + (i / n) * w, y - clampv(v / uvPerPx, -400, 400)]); }
  stroke(...col); strokeWeight(sw || 1.5); polyline(pts);
}
function scaleBar(x, y, uv, uvPerPx, sec, pxPerSec) {   // めもり：たて uv [µV]、横 sec [秒]
  stroke(...INK); strokeWeight(2); line(x, y, x, y - uv / uvPerPx); line(x, y, x + sec * pxPerSec, y);
  noStroke(); fill(...INK); textSize(12); textAlign(LEFT, BASELINE); text(uv + ' µV', x + 6, y - uv / uvPerPx / 2 + 4); text(sec + ' 秒', x + 4, y + 15);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
