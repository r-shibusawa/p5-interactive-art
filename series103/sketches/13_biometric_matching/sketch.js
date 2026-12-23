// ============================================
// 13 生体認証の誤り ─ 指紋・顔・脈の形などの「特徴」は、同じ人でもはかるたびに少し変わる。登録した特徴との距離が、しきい値より近ければ「本人」とする。
// しきい値をゆるめる（大きくする）と、他人を受け入れる誤り（他人受入率 FAR）が増え、きびしくする（小さくする）と、本人を断る誤り（本人拒否率 FRR）が増える。
// 2 つが等しくなる点の誤り率を EER（等価エラー率）と呼び、方式どうしをくらべるめやすにする
// 注意：パスワードは変えられるが、生体情報は変えられない。もれた特徴を差し出されたら？（L）　データはすべて合成した「人」
// ← → しきい値　↑↓ はかるときのばらつき　E EER の点へ　L もれた特徴で入ろうとする　スペース 止める　R 最初から　S 画像を保存
// ============================================

const DIM13 = 8, NPAIR13 = 4000;         // 特徴の数、くらべる組の数（本人どうし・他人どうし それぞれ）
const SDS13 = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7];         // ★ はかるときのばらつき（人と人のちがいを 1 としたとき）
let si13 = 2, thr13 = 0.8, dat13 = null, leak13 = false, run13 = true, clk13 = 0, probe13 = null, log13 = [], cnt13 = null, people13 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { si13 = 2; leak13 = false; run13 = true; rebuild13(); thr13 = +dat13.eer.t.toFixed(2); }
function rebuild13() { dat13 = pairs13(1043, SDS13[si13]); seedRng(1044); people13 = []; for (let k = 0; k < 6; k++) { let c = center13(); people13.push({ c, tpl: measure13(c, SDS13[si13]) }); } log13 = []; cnt13 = { gen: 0, frr: 0, imp: 0, far: 0 }; nextProbe13(); }
// ---- 模型：人 = 8 個の特徴の中心（標準正規）、1 回の計測 = 中心 + ばらつき
function center13() { let o = []; for (let i = 0; i < DIM13; i++) o.push(randn()); return o; }
function measure13(c, sd) { return c.map((v) => v + sd * randn()); }
function gap13(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length); }   // 距離 = 差の 2 乗平均の平方根
function pairs13(seed, sd) {             // 本人どうしの距離と、他人どうしの距離を集めて、小さい順に並べる
  rngPush(seed); let gen = [], imp = []; for (let k = 0; k < NPAIR13; k++) { let a = center13(), b = center13(), ta = measure13(a, sd); gen.push(gap13(ta, measure13(a, sd))); imp.push(gap13(ta, measure13(b, sd))); } rngPop();
  let s = (x) => x.sort((p, q) => p - q), d = { gen: s(gen), imp: s(imp), sd }; d.eer = eer13(d); return d;
}
function below13(a, t) { let lo = 0, hi = a.length; while (lo < hi) { let m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return lo / a.length; }   // t より小さいものの割合（二分探索）
function far13(d, t) { return below13(d.imp, t); }           // 他人受入率：他人なのに距離 < しきい値
function frr13(d, t) { return 1 - below13(d.gen, t); }       // 本人拒否率：本人なのに距離 ≥ しきい値
function eer13(d) { let lo = 0, hi = 4; for (let k = 0; k < 50; k++) { let m = (lo + hi) / 2; if (far13(d, m) < frr13(d, m)) lo = m; else hi = m; } return { t: hi, e: (far13(d, hi) + frr13(d, hi)) / 2 }; }
function chi8(x) { let h = x / 2; return x <= 0 ? 0 : 1 - Math.exp(-h) * (1 + h + (h * h) / 2 + (h * h * h) / 6); }   // 自由度 8 のカイ 2 乗分布の累積（閉じた式）
function farTheory13(sd, t) { return chi8((DIM13 * t * t) / (2 * (1 + sd * sd))); }                                     // 他人：差の分散は 2(1 + sd²)
function frrTheory13(sd, t) { return 1 - chi8((DIM13 * t * t) / (2 * sd * sd)); }                                      // 本人：差の分散は 2·sd²
function nextProbe13() {                 // 6 人の登録者の 1 人を名乗って、本人か他人（または、もれた特徴の写し）が来る
  let who = rndInt(6), P = people13[who], kind = leak13 ? 2 : rndInt(2), x = kind === 0 ? measure13(P.c, SDS13[si13]) : kind === 1 ? measure13(center13(), SDS13[si13]) : P.tpl.map((v) => v + 0.02 * randn()), d = gap13(P.tpl, x); probe13 = { who, kind, x, d };
}

function draw() {
  dawnBg();
  let d = dat13, sd = SDS13[si13], fa = far13(d, thr13), fr = frr13(d, thr13);
  hudTitle('生体認証の誤り：しきい値を動かすと、2 つの誤りが入れ替わる', '← → しきい値（' + fmtN(thr13, 2) + '）　↑↓ はかるときのばらつき（' + sd + '）　E EER の点へ　L ' + (leak13 ? 'もれた特徴の写し' : 'ふつうの挑戦') + '　スペース ' + (run13 ? '止める' : '動かす') + '　R 最初から　S 画像を保存');
  if (run13) { clk13 += Math.min(deltaTime, 100) / 1000; if (clk13 > 1.6) { clk13 = 0; let ok = probe13.d < thr13; if (probe13.kind === 0) { cnt13.gen++; if (!ok) cnt13.frr++; } if (probe13.kind === 1) { cnt13.imp++; if (ok) cnt13.far++; } nextProbe13(); } }
  // ---- 左上：いまの挑戦
  let p = probe13, ok = p.d < thr13, T = people13[p.who].tpl, kn = ['本人', '他人', 'もれた特徴の写し'][p.kind];
  note('登録者 ' + 'ABCDEF'[p.who] + ' を名乗って来たのは：' + kn, 50, 118, INK, 16);
  for (let i = 0; i < DIM13; i++) { let x = 70 + i * 48, y0 = 205; stroke(...LINEC); strokeWeight(1); line(x - 6, y0, x + 34, y0); noStroke(); fill(...SKYC); let h1 = clampv(T[i] * 26, -64, 64), h2 = clampv(p.x[i] * 26, -64, 64); rect(x, Math.min(y0, y0 - h1), 13, Math.abs(h1)); fill(...(p.kind === 0 ? MINT : p.kind === 1 ? AMBR : MAGE)); rect(x + 15, Math.min(y0, y0 - h2), 13, Math.abs(h2)); }
  note('青：登録した特徴　もう片方：いまはかった特徴（8 個）', 50, 296, DIMC, 13);
  note('距離 ' + fmtN(p.d, 2) + (ok ? ' < ' : ' ≥ ') + fmtN(thr13, 2) + ' → ' + (ok ? '本人とみなす' : '断る'), 50, 328, ok === (p.kind === 0) ? OKC : BADC, 18);
  note(p.kind === 0 ? (ok ? '正しい' : '誤り：本人を断った（本人拒否）') : ok ? (p.kind === 2 ? '誤り：写しなのに通った' : '誤り：他人を受け入れた（他人受入）') : '正しい', 50, 354, ok === (p.kind === 0) ? OKC : BADC, 14);
  note('ここまで：本人 ' + cnt13.gen + ' 回中 ' + cnt13.frr + ' 回断った　他人 ' + cnt13.imp + ' 回中 ' + cnt13.far + ' 回受け入れた', 50, 380, DIMC, 13);
  // ---- 右上：距離の分布
  let g = { x: 560, y: 130, w: Math.max(320, width - 620), h: 220, x0: 0, x1: 3, y0: 0, y1: 1 }, H = [0, 1].map((k) => { let h = new Array(60).fill(0); for (let v of k ? d.imp : d.gen) h[Math.min(59, Math.floor(v / 0.05))]++; return h; }), mx = Math.max(...H[0], ...H[1]);
  plotAxes(g, '登録した特徴との距離', '距離の分布（合成した ' + NPAIR13 + ' 組ずつ）', [0, 0.5, 1, 1.5, 2, 2.5, 3], []);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 60; i++) { let x = i * 0.05, wr = k ? x < thr13 - 1e-9 : x >= thr13 - 1e-9, h = (H[k][i] / mx) * g.h * 0.92; noStroke(); fill(...(k ? AMBR : MINT), wr ? 230 : 90); rect(gX(g, x), g.y + g.h - h, g.w / 60 - 1, h); }
  stroke(...INK); strokeWeight(2); line(gX(g, thr13), g.y, gX(g, thr13), g.y + g.h); note('← 本人とみなす', gX(g, thr13) - 104, g.y + 18, INK, 12); note('断る →', gX(g, thr13) + 8, g.y + 18, INK, 12);
  note('緑：本人どうし　黄：他人どうし　濃いところが誤り', 560, 394, DIMC, 13);
  // ---- 左下：FAR と FRR
  let g2 = { x: 80, y: 440, w: 400, h: 220, x0: 0, x1: 2, y0: 0, y1: 0.5 }, ts = [], A = [], B = []; for (let k = 0; k <= 100; k++) { let t = k * 0.02; ts.push(t); A.push(Math.min(0.5, far13(d, t))); B.push(Math.min(0.5, frr13(d, t))); }
  plotAxes(g2, 'しきい値（距離）', '誤りの割合（上端 50 %）', [0, 0.5, 1, 1.5, 2], [0, 0.25, 0.5]); drawCurve(g2, A, AMBR, 2.5, ts); drawCurve(g2, B, MINT, 2.5, ts); stroke(...INK); strokeWeight(1); line(gX(g2, thr13), g2.y, gX(g2, thr13), g2.y + g2.h); noFill(); stroke(...MAGE); strokeWeight(3); circle(gX(g2, d.eer.t), gY(g2, d.eer.e), 14);
  legend(90, 710, [[AMBR, '他人受入率 FAR（ゆるめると増える）'], [MINT, '本人拒否率 FRR（きびしくすると増える）']]); note('○ EER', gX(g2, d.eer.t) + 12, gY(g2, d.eer.e) + 4, MAGE, 13);
  // ---- 右下：数字と注意
  let tx = 560; note('他人受入率 FAR ' + fmtN(100 * fa, 2) + ' %　　本人拒否率 FRR ' + fmtN(100 * fr, 2) + ' %', tx, 448, INK, 17); note('EER ' + fmtN(100 * d.eer.e, 2) + ' %（しきい値 ' + fmtN(d.eer.t, 2) + '）　式での値：FAR ' + fmtN(100 * farTheory13(sd, thr13), 2) + ' %、FRR ' + fmtN(100 * frrTheory13(sd, thr13), 2) + ' %', tx, 474, DIMC, 13);
  note('「この中のだれか」をさがすとき：登録者が多いほど、他人のまちがい一致が増える', tx, 512, INK, 14);
  [1, 10, 100, 1000].forEach((n, i) => { let v = 1 - Math.pow(1 - fa, n), y = 526 + i * 24; note(n + ' 人', tx, y + 13, DIMC, 13); hbar(tx + 70, y + 2, 300, 13, v, AMBR); note(fmtN(100 * v, 1) + ' %', tx + 384, y + 13, INK, 13); });
  note('1 − (1 − FAR)^人数（どの人との比較も独立、とみなした近似）', tx, 638, DIMC, 12);
  note('パスワードは、もれたら変えられる。指や顔や脳波の「特徴」は、変えられない。', tx, 676, MAGE, 15); note('L で、もれた特徴の写しを差し出してみよう。対策：特徴を持ち出さない・写しを見破る・ほかの方法と組み合わせる', tx, 700, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) thr13 = Math.min(2, +(thr13 + 0.02).toFixed(2));
  if (key === LEFT_ARROW) thr13 = Math.max(0, +(thr13 - 0.02).toFixed(2));
  if (key === UP_ARROW) { si13 = Math.min(SDS13.length - 1, si13 + 1); rebuild13(); }
  if (key === DOWN_ARROW) { si13 = Math.max(0, si13 - 1); rebuild13(); }
  if (key === 'e' || key === 'E') thr13 = +dat13.eer.t.toFixed(2);
  if (key === 'l' || key === 'L') { leak13 = !leak13; clk13 = 0; nextProbe13(); }
  if (key === ' ') run13 = !run13;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('biometric_matching', 'png');
  return false;
}

// やってみよう
// 1. ← でしきい値をきびしくすると、2 つの誤りはどう動く？ 両方を同時に 0 にできる？
// 2. スマートフォンのロックと、金庫のとびら。FAR と FRR のどちらを小さくしたい？
// 3. ↑ でばらつきを大きくすると、EER はどうなる？ 指がぬれている、マスクをしている、はどれにあたる？
// 4. ★ DIM13 は 8 のまま（式のテストが 8 個用）。NPAIR13 を 200 にすると、曲線はどう変わる？

// ---- 自己テスト（合成した特徴だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = [];
  let d = pairs13(61, 0.4), ts = []; for (let k = 0; k <= 80; k++) ts.push(k * 0.05);
  check('距離のしきい値を大きくすると、FAR は減らず、FRR は増えない（0〜4 の 81 点）。両はしでは FAR 0・FRR 1 と、FAR 1・FRR 0', ts.every((t, i) => i === 0 || (far13(d, t) >= far13(d, ts[i - 1]) && frr13(d, t) <= frr13(d, ts[i - 1]))) && far13(d, 0) === 0 && frr13(d, 0) === 1 && far13(d, 4) === 1 && frr13(d, 4) === 0);
  let e = d.eer; check('EER の点で、FAR（' + fmtN(100 * far13(d, e.t), 2) + ' %）と FRR（' + fmtN(100 * frr13(d, e.t), 2) + ' %）の差は 1 % 以内', Math.abs(far13(d, e.t) - frr13(d, e.t)) < 0.01 && e.e > 0.001 && e.e < 0.2);
  let mxd = 0; for (let t of ts) mxd = Math.max(mxd, Math.abs(far13(d, t) - farTheory13(0.4, t)), Math.abs(frr13(d, t) - frrTheory13(0.4, t)));
  check('数えた割合は、カイ 2 乗分布の式（自由度 8）と 3 % 以内で一致（最大の差 ' + fmtN(100 * mxd, 2) + ' %）', mxd < 0.03);
  let es = [0.2, 0.4, 0.6].map((s) => pairs13(62, s).eer.e);
  check('はかるときのばらつきが大きいほど EER は大きい（' + es.map((v) => fmtN(100 * v, 1)).join(' < ') + ' %）', es[0] < es[1] && es[1] < es[2]);
  let c = [1, -1, 0.5, 0, 0, 2, 1, 0]; check('同じ特徴の距離は 0、全部の特徴が 1 ずつずれると距離 1', gap13(c, c) === 0 && near(gap13(c, c.map((v) => v + 1)), 1, 1e-12));
  rngPush(63); let hit = 0; for (let k = 0; k < 50; k++) { let t = measure13(center13(), 0.4); if (gap13(t, t.map((v) => v + 0.02 * randn())) < e.t) hit++; } rngPop();
  check('もれた特徴の写しは、EER のしきい値を 50 回とも通ってしまう', hit === 50);
  check('同じ種なら同じ距離（1e-6 に丸めたハッシュが一致）、ちがう種ならちがう', intHash([d.gen]) === intHash([pairs13(61, 0.4).gen]) && intHash([d.gen]) !== intHash([pairs13(64, 0.4).gen]));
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
