// ============================================
// 15 神経データと守るべきこと ─ 名前を消した表でも、いくつかの特徴の組み合わせで「1 人」に決まってしまうことがある。
// 合成した人々の特徴表（年代・地域・起きる時刻・歩く速さ・脳波の山の周波数など）で、特徴を 1 つずつ足していくと、
// 「同じ組み合わせの人がほかにいない人」の割合がどう増えるかを数える。目もりを粗くすると減るが、データの細かさも失われる。
// 右下は、同意・安全・公平さについての短い問い。正解を決めない問いは「考えてみよう」と表示する。安全と人の話は series80 へ
// ↑↓ 使う特徴の数　← → 人数　G 目もりを粗く　クリック 表の人を選ぶ　1 2 3 問いに答える　Q 次の問い　N 別の人々　R 最初から　S 画像を保存
// ============================================

const COLS15 = [                         // ★ 特徴：[名前, 目もりの数, かたより（大きいほど偏る）, 目もりの名前の付け方]
  ['年代', 8, 0.15, (v) => 10 + 10 * v + ' 代'], ['利き手', 2, 2.2, (v) => (v ? '左' : '右')], ['地域', 12, 0.2, (v) => '地域 ' + 'ABCDEFGHIJKL'[v]], ['起きる時刻', 8, 0.1, (v) => 5 + Math.floor(v / 2) + (v % 2 ? ':30' : ':00')],
  ['歩く速さ', 6, 0.1, (v) => '速さ ' + (v + 1)], ['α 波の山', 8, 0.1, (v) => fmtN(8.5 + 0.5 * v, 1) + ' Hz'], ['反応の時間', 8, 0.15, (v) => 200 + 30 * v + ' ms'], ['眠りの長さ', 6, 0.1, (v) => 5 + v * 0.5 + ' 時間']];
const POPS15 = [100, 300, 1000, 3000, 10000];         // ★ 人数
const QS15 = [                           // [問い, 選択肢, 正解の番号（−1 = 考えてみよう）, ひとこと]
  ['表の列（特徴）を 1 つ足すと、「1 人に決まる人の割合」は？', ['下がることがある', '下がることはない', '必ず 100 % になる'], 1, 'すでに 1 人に決まった人は、列を足しても 1 人のまま。だから下がらない（増えるか、同じ）'],
  ['名前と住所を消せば、もうだれのデータか分からない、と言える？', ['いつも言える', '言えるとは限らない', '人数が 100 人なら言える'], 1, '左のグラフのとおり、組み合わせで 1 人に決まることがある。人数が少ないほど決まりやすい'],
  ['研究のために集めた脳波を、あとで広告のために使ってよい？', ['もう一度きいて同意を得る', '名前を消せば使う', '最初の同意で十分'], -1, '何のための同意だったか、本人がことわれるか、断っても不利にならないか、を考えよう'],
  ['BCI の復号が 5 % まちがう。どんな場面なら使ってよい？', ['文字の入力', '車いすの操作', 'どちらも、止める方法があれば'], -1, 'まちがいの重さは場面でちがう。取り消せるか、だれが止められるか、を考えよう'],
  ['練習データにない体つき・年齢の人では、正答率が低かった。どうする？', ['その人たちのデータも集める', '使えない人には使わせない', '平均が高ければよい'], -1, '平均だけでは見えない差がある。だれが参加し、だれが決めるのか、も考えよう'],
  ['「考えていること」を読む機器が広まったら、いちばん守りたいのは？', ['見せない自由', '自分のデータを消せること', 'だれが使ったかを知れること'], -1, '1 つに決めなくてよい。となりの人の答えと、理由をくらべよう']];
let kUse15 = 4, pi15 = 2, coarse15 = false, seed15 = 1045, tab15 = [], frac15 = [], fracC15 = [], sel15 = 0, qi15 = 0, ans15 = -1;

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { kUse15 = 4; pi15 = 2; coarse15 = false; seed15 = 1045; sel15 = 0; qi15 = 0; ans15 = -1; rebuild15(); }
function rebuild15() { tab15 = table15(seed15, POPS15[pi15]); let cf = (c) => { let o = [0]; for (let k = 1; k <= COLS15.length; k++) o.push(uniqueFrac15(tab15, k, c)); return o; }; frac15 = cf(false); fracC15 = cf(true); }
// ---- 合成した人々：特徴ごとに、目もりの番号を独立に引く（番号が大きいほど少し出にくい）
function table15(seed, n) {
  rngPush(seed); let cum = COLS15.map(([, m, b]) => { let w = [], s = 0; for (let v = 0; v < m; v++) { w.push(Math.exp(-b * v)); s += w[v]; } let c = 0; return w.map((q) => (c += q / s)); }), t = [];
  for (let i = 0; i < n; i++) t.push(cum.map((c) => { let u = rnd(), v = 0; while (v < c.length - 1 && u > c[v]) v++; return v; })); rngPop(); return t;
}
function cell15(v, coarse) { return coarse ? Math.floor(v / 2) : v; }                         // 粗い目もり：2 つずつまとめる（利き手は区別しなくなる）
function keyOf15(row, k, coarse) { let s = ''; for (let j = 0; j < k; j++) s += cell15(row[j], coarse) + ','; return s; }   // はじめの k 列の組み合わせ
function groups15(t, k, coarse) { let m = new Map(); for (let r of t) { let q = keyOf15(r, k, coarse); m.set(q, (m.get(q) || 0) + 1); } return m; }
function uniqueFrac15(t, k, coarse) { let c = 0; for (let v of groups15(t, k, coarse).values()) if (v === 1) c++; return c / t.length; }    // 同じ組み合わせがほかにいない人の割合
function expect15(n, k) { let probs = [1]; for (let j = 0; j < k; j++) { let [, m, b] = COLS15[j], s = 0, w = []; for (let v = 0; v < m; v++) { w.push(Math.exp(-b * v)); s += w[v]; } let o = []; for (let p of probs) for (let q of w) o.push((p * q) / s); probs = o; } let e = 0; for (let p of probs) e += p * Math.pow(1 - p, n - 1); return e; }   // 期待値：Σ p·(1 − p)^(n−1)

function draw() {
  dawnBg();
  let n = POPS15[pi15], K = COLS15.length, gr = groups15(tab15, kUse15, coarse15), now = (coarse15 ? fracC15 : frac15)[kUse15];
  hudTitle('神経データと守るべきこと：名前を消しても、組み合わせで 1 人に決まる', '↑↓ 使う特徴の数（' + kUse15 + '）　← → 人数（' + n + '）　G 目もり（' + (coarse15 ? '粗い' : '細かい') + '）　クリック 表の人　1 2 3 問いに答える　Q 次の問い　N 別の人々　R 最初から　S 画像を保存');
  // ---- 左上：表
  let x0 = 50, y0 = 130, cw = 84, rh = 24; note('名前を消した表（合成した ' + n + ' 人のうち、はじめの 11 人）', x0, 114, INK, 14);
  COLS15.forEach((c, j) => { note(c[0], x0 + 40 + j * cw, y0 + 12, j < kUse15 ? MINT : LINEC, 13); });
  for (let i = 0; i < 11; i++) {
    let y = y0 + 22 + i * rh, same = gr.get(keyOf15(tab15[i], kUse15, coarse15)); noStroke(); fill(...(i === sel15 ? [46, 62, 88] : PANEL)); rect(x0 - 6, y, 40 + K * cw + 62, rh - 2, 3); note('#' + (i + 1), x0, y + 16, DIMC, 12);
    COLS15.forEach((c, j) => { let v = tab15[i][j], s = coarse15 ? '区分 ' + (cell15(v, true) + 1) : c[3](v); note(s, x0 + 40 + j * cw, y + 16, j < kUse15 ? INK : [70, 84, 104], 12); });
    note(same === 1 ? '1 人だけ' : same + ' 人', x0 + 44 + K * cw, y + 16, same === 1 ? BADC : OKC, 12);
  }
  let sm = gr.get(keyOf15(tab15[sel15], kUse15, coarse15));
  note('選んだ #' + (sel15 + 1) + '：緑の ' + kUse15 + ' 列の組み合わせが同じ人は、' + n + ' 人の中に ' + sm + ' 人' + (sm === 1 ? '。この組み合わせを知っている人には、だれか分かってしまう' : ''), x0, 442, sm === 1 ? BADC : OKC, 14);
  // ---- 右上：群れの絵（人の点。1 人に決まる人は赤）
  let px = 850, pw = width - px - 50, show = Math.min(n, 1000), nc = Math.ceil(Math.sqrt((show * pw) / 270)), sz = pw / nc; note('人々（点 1 つ = 1 人' + (n > show ? '、はじめの 1000 人' : '') + '）', px, 114, INK, 14); noStroke();
  for (let i = 0; i < show; i++) { let u = gr.get(keyOf15(tab15[i], kUse15, coarse15)) === 1; fill(...(u ? BADC : [70, 120, 120])); circle(px + ((i % nc) + 0.5) * sz, 128 + (Math.floor(i / nc) + 0.5) * sz, sz * 0.72); }
  note('赤：1 人に決まる人　' + fmtN(100 * now, 1) + ' %', px, 442, BADC, 15);
  // ---- 左下：グラフ
  let g = { x: 90, y: 490, w: 400, h: 190, x0: 0, x1: K, y0: 0, y1: 1 }, ks = frac15.map((_, i) => i); plotAxes(g, '使う特徴の数', '1 人に決まる人の割合', [0, 2, 4, 6, 8], [0, 0.5, 1]); drawCurve(g, frac15, BADC, 2.5, ks); drawCurve(g, fracC15, SKYC, 2.5, ks);
  noStroke(); frac15.forEach((v, i) => { fill(...BADC); circle(gX(g, i), gY(g, v), 7); fill(...SKYC); circle(gX(g, i), gY(g, fracC15[i]), 7); }); stroke(...INK); strokeWeight(1); line(gX(g, kUse15), g.y, gX(g, kUse15), g.y + g.h);
  legend(90, 726, [[BADC, '細かい目もり'], [SKYC, '粗い目もり（2 つずつまとめる）']]);
  // ---- 右下：問い
  let q = QS15[qi15], qx = 550, open = q[2] < 0; panelBox(qx, 470, width - qx - 50, 272);
  note('問い ' + (qi15 + 1) + ' / ' + QS15.length + (open ? '　考えてみよう（正解は決めていません）' : '　この計算から答えられる問い'), qx + 18, 496, open ? AMBR : MINT, 14); note(q[0], qx + 18, 526, INK, 16);
  for (let i = 0; i < 3; i++) button3(qx + 18, 544 + i * 40, 420, 32, i + 1 + '　' + q[1][i], ans15 === i);
  if (ans15 >= 0) { let ok = ans15 === q[2]; note(open ? 'あなたの答え：' + (ans15 + 1) + '。理由も言葉にしてみよう' : ok ? 'そのとおり' : 'もう一度考えてみよう', qx + 18, 686, open ? AMBR : ok ? OKC : BADC, 15); note(q[3], qx + 18, 710, DIMC, 13); } else note('1・2・3 キーで答える　Q で次の問い', qx + 18, 686, DIMC, 13);
  note('人々はすべて合成です。答えはどこにも送られません', qx, 764, DIMC, 12);
  drawSelfTest();
}
function mousePressed() { let i = Math.floor((mouseY - 152) / 24); if (mouseX > 44 && mouseX < 824 && i >= 0 && i < 11) sel15 = i; }
function keyPressed() {
  if (key === UP_ARROW) kUse15 = Math.min(COLS15.length, kUse15 + 1);
  if (key === DOWN_ARROW) kUse15 = Math.max(1, kUse15 - 1);
  if (key === RIGHT_ARROW) { pi15 = Math.min(POPS15.length - 1, pi15 + 1); rebuild15(); }
  if (key === LEFT_ARROW) { pi15 = Math.max(0, pi15 - 1); rebuild15(); }
  if (key === 'g' || key === 'G') coarse15 = !coarse15;
  if (key === '1' || key === '2' || key === '3') ans15 = +key - 1;
  if (key === 'q' || key === 'Q') { qi15 = (qi15 + 1) % QS15.length; ans15 = -1; }
  if (key === 'n' || key === 'N') { seed15++; rebuild15(); }
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('privacy_and_ethics', 'png');
  return false;
}

// やってみよう
// 1. ↑ で特徴を足していくと、半分の人が 1 人に決まるのは何個から？ 人数を 10000 人にすると？
// 2. G で目もりを粗くすると、赤い人はどれだけ減る？ かわりに、何が調べられなくなる？
// 3. 自分がこの表の 1 人だったら、どの列なら見せてもよい？ だれになら？
// 4. ★ COLS15 の順番を入れかえて、少ない列で多くの人が決まってしまう組み合わせをさがそう

// ---- 自己テスト（合成した表だけを使う）
function selfTest() {
  selfTestResults = [];
  let t = table15(71, 300), K = COLS15.length, fr = [], bf = [];
  for (let k = 0; k <= K; k++) { fr.push(uniqueFrac15(t, k, false)); let c = 0; for (let i = 0; i < 300; i++) { let alone = true; for (let j = 0; j < 300 && alone; j++) if (j !== i) { let same = true; for (let q = 0; q < k; q++) if (t[i][q] !== t[j][q]) { same = false; break; } if (same) alone = false; } if (alone) c++; } bf.push(c / 300); }
  check('グループに分けて数えた割合は、300 人の総当たりの比較と同じ（特徴 0〜' + K + ' 個）', fr.every((v, k) => v === bf[k]));
  check('特徴を足すと、1 人に決まる人の割合は減らない（' + fr.map((v) => fmtN(100 * v, 0)).join(' → ') + ' %）', fr.every((v, k) => k === 0 || v >= fr[k - 1]) && fr[0] === 0 && fr[K] > 0.9);
  let ok = true; for (let k = 1; k <= K; k++) if (uniqueFrac15(t, k, true) > uniqueFrac15(t, k, false)) ok = false;
  check('目もりを粗くすると、割合は増えない（どの特徴の数でも）', ok && uniqueFrac15(t, 5, true) < uniqueFrac15(t, 5, false));
  let big = table15(72, 3000), e = expect15(3000, 4), m = uniqueFrac15(big, 4, false);
  check('3000 人・特徴 4 個：数えた割合（' + fmtN(100 * m, 1) + ' %）は、確率の式 Σp(1 − p)^(n−1)（' + fmtN(100 * e, 1) + ' %）と 4 % 以内', near(m, e, 0.04) && m > 0);
  check('人数が多いほど、同じ特徴の数では 1 人に決まりにくい（100 人 > 3000 人）', uniqueFrac15(table15(73, 100), 4, false) > m + 0.1);
  check('問い：どれも選択肢は 3 つ。正解つきは 2 問、「考えてみよう」は 4 問', QS15.every((q) => q[1].length === 3) && QS15.filter((q) => q[2] >= 0).length === 2 && QS15.filter((q) => q[2] < 0).length === 4);
  check('同じ種なら同じ人々、ちがう種なら別の人々', intHash(table15(5, 50)) === intHash(table15(5, 50)) && intHash(table15(5, 50)) !== intHash(table15(6, 50)));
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
