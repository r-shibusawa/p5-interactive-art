// ============================================
// 07 ことばの復号の模型 ─ 話そうとしている音の単位（かな）ごとに、神経の特徴からあいまいな確率が出てくる。
// 1 つずついちばん確からしいかなを選ぶと、まちがいが多い。そこに「このかなの次は、このかなが来やすい」という言葉のつながりやすさ
// （言語モデル、2 つ組の確率 = バイグラム）を合わせ、全体でいちばん確からしい並びをビタビ法でさがすと、誤りが減る。
// でも、例文に出てこない並びを話そうとすると、言語モデルが「ありそうな文」へ引っぱってしまう。隠れマルコフモデルとビタビ法の話は series70 へ
// ↑↓ 特徴のノイズ　← → 言語モデルの重み　O ふつうの文／例文にない並び　スペース 次の文　A 自動　R 最初から　S 画像を保存
// ============================================

const NOUN7 = [['みず', ['ください', 'のむ']], ['ごはん', ['ください', 'たべる']], ['まど', ['あけて', 'しめて']], ['でんき', ['つけて', 'けして']], ['ほん', ['ください', 'よんで']], ['くるま', ['よんで', 'のる']]];   // ★ 小さな語彙：もの + 動作
const HEAD7 = ['', 'いま・', 'もう・'];  // 文のはじめにつくことがある言葉（・は区切り）
const DIM7 = 6;                          // 1 つのかなの神経の特徴の数（模型）
let vocab7 = [], proto7 = [], lm7 = null, sig7 = 1, wt7 = 1, odd7 = false, auto7 = true, now7 = null, ms7 = 0, res7 = null, sweep7 = [];

function setup() { createCanvas(windowWidth, windowHeight); selfTest(); resetAll(); }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function resetAll() { sig7 = 1; wt7 = 1; odd7 = false; auto7 = true; seedRng(1037); refresh7(); }
function refresh7() { sweep7 = []; res7 = errorRates7(81, sig7, wt7, 120, odd7); nextSentence7(); }
// ---- 言語モデルを作る：例文を全部書き出して、かなの 2 つ組を数える（どの組にも 0.02 回ぶんを足しておく）
function allSentences7() { let o = []; for (let h of HEAD7) for (let [n, vs] of NOUN7) for (let v of vs) o.push(h + n + '・' + v); return o; }
function build7() {
  let ss = allSentences7(); vocab7 = Array.from(new Set(ss.join(''))).sort(); let n = vocab7.length, c = [], s0 = new Array(n).fill(0.02);
  for (let i = 0; i < n; i++) c.push(new Array(n).fill(0.02));
  for (let s of ss) { let q = toIdx7(s); s0[q[0]]++; for (let k = 1; k < q.length; k++) c[q[k - 1]][q[k]]++; }
  let nm = (r) => { let t = sumOf(r); return r.map((v) => v / t); }; lm7 = { start: nm(s0), next: c.map(nm) };
  rngPush(700); proto7 = vocab7.map(() => { let v = []; for (let d = 0; d < DIM7; d++) v.push(randn()); return v; }); rngPop();   // かなごとの「本当の」特徴の中心
}
function toIdx7(s) { return Array.from(s).map((c) => vocab7.indexOf(c)); }
function toStr7(q) { return q.map((i) => vocab7[i]).join(''); }
function sample7(odd) { let ss = allSentences7(), q = toIdx7(ss[rndInt(ss.length)]); if (odd) for (let i = 0; i < q.length; i++) q[i] = rndInt(vocab7.length); return q; }   // odd：かなをでたらめに並べる
function neural7(q, sig) {               // 特徴 = 中心 + ノイズ → かなごとの対数の確率（ガウス分布。足して 1 にそろえる）
  return q.map((u) => { let x = proto7[u].map((v) => v + sig * randn()), l = proto7.map((p) => { let s = 0; for (let d = 0; d < DIM7; d++) s += (x[d] - p[d]) ** 2; return -s / (2 * sig * sig); }), m = Math.max(...l), z = 0; for (let v of l) z += Math.exp(v - m); return l.map((v) => v - m - Math.log(z)); });
}
function pathScore7(em, q, wt) { let s = em[0][q[0]] + wt * Math.log(lm7.start[q[0]]); for (let t = 1; t < q.length; t++) s += em[t][q[t]] + wt * Math.log(lm7.next[q[t - 1]][q[t]]); return s; }   // 並び全体の点数
function viterbi7(em, wt) {              // 動的計画法：時刻 t にかな j で終わる並びの、最高の点数だけを覚えて進む
  let n = vocab7.length, T = em.length, sc = em[0].map((v, j) => v + wt * Math.log(lm7.start[j])), back = [];
  for (let t = 1; t < T; t++) { let ns = new Array(n), b = new Array(n); for (let j = 0; j < n; j++) { let bi = 0, bs = -Infinity; for (let i = 0; i < n; i++) { let v = sc[i] + wt * lgNext7(i, j); if (v > bs) { bs = v; bi = i; } } ns[j] = bs + em[t][j]; b[j] = bi; } sc = ns; back.push(b); }
  let q = [argMax(sc)]; for (let t = T - 2; t >= 0; t--) q.unshift(back[t][q[0]]); return q;
}
let lgTab7 = null; function lgNext7(i, j) { if (!lgTab7) lgTab7 = lm7.next.map((r) => r.map(Math.log)); return lgTab7[i][j]; }
function errs7(a, b) { let e = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) e++; return e; }
function errorRates7(seed, sig, wt, m, odd) {   // 種つきの m 文で、かなの誤り率と、文が全部合った割合
  rngPush(seed); let n = 0, e0 = 0, e1 = 0, s0 = 0, s1 = 0;
  for (let k = 0; k < m; k++) { let q = sample7(odd), em = neural7(q, sig), a = errs7(em.map(argMax), q), b = errs7(viterbi7(em, wt), q); n += q.length; e0 += a; e1 += b; if (!a) s0++; if (!b) s1++; }
  rngPop(); return { raw: e0 / n, lm: e1 / n, s0: s0 / m, s1: s1 / m, n };
}
function nextSentence7() { let q = sample7(odd7), em = neural7(q, sig7); now7 = { q, em, raw: em.map(argMax), lm: viterbi7(em, wt7) }; ms7 = millis(); }

const SIGS7 = [0.6, 0.9, 1.2, 1.5, 1.8, 2.1];
function draw() {
  dawnBg();
  hudTitle('ことばの復号の模型：あいまいな音の推定に、言葉のつながりやすさを合わせる', '↑↓ 特徴のノイズ（' + fmtN(sig7, 1) + '）　← → 言語モデルの重み（' + fmtN(wt7, 1) + '）　O ' + (odd7 ? '例文にない並び' : 'ふつうの文') + '　スペース 次の文　A 自動（' + (auto7 ? '入' : '切') + '）　R 最初から　S 画像を保存');
  if (auto7 && millis() - ms7 > 4500) nextSentence7();
  if (sweep7.length < SIGS7.length && frameCount % 3 === 0) sweep7.push(errorRates7(82, SIGS7[sweep7.length], wt7, 80, odd7));
  let q = now7.q, T = q.length, n = vocab7.length, shown = Math.min(T, Math.floor((millis() - ms7) / 180) + 1);
  // ---- 左：確率の表（横 = 順番、たて = かな）
  let x0 = 80, y0 = 122, cw = Math.min(46, 560 / T), ch = 452 / n;
  note('かなごとの確率（明るいほど確からしい）　マゼンタの枠：本当のかな', 50, 112, INK, 14);
  for (let j = 0; j < n; j++) { noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, CENTER); text(vocab7[j], 62, y0 + (j + 0.5) * ch); }
  for (let t = 0; t < T; t++) for (let j = 0; j < n; j++) {
    let p = t < shown ? Math.exp(now7.em[t][j]) : 0, c = Math.sqrt(p); noStroke(); fill(20 + 102 * c, 30 + 196 * c, 46 + 144 * c); rect(x0 + t * cw, y0 + j * ch, cw - 2, ch - 1);
    if (t < shown && j === q[t]) { noFill(); stroke(...MAGE); strokeWeight(2); rect(x0 + t * cw, y0 + j * ch, cw - 2, ch - 1); }
  }
  let ln = []; for (let t = 0; t < shown; t++) ln.push([x0 + (t + 0.5) * cw - 1, y0 + (now7.lm[t] + 0.5) * ch]); stroke(...AMBR); strokeWeight(1.5); polyline(ln);
  note('黄の線：言語モデルを合わせて選んだ並び（ビタビ法）', 50, 596, DIMC, 13);
  // ---- 左下：3 つの文
  [['話そうとした文', q, INK], ['推定だけ', now7.raw, SKYC], ['＋言語モデル', now7.lm, MINT]].forEach(([s, r, c], k) => { let y = 634 + k * 34; note(s, 50, y, DIMC, 13); for (let t = 0; t < shown; t++) { noStroke(); fill(...(r[t] === q[t] ? c : BADC)); textSize(22); textAlign(LEFT, BASELINE); text(vocab7[r[t]], 160 + t * 28, y + 2); } if (k && shown === T) note('誤り ' + errs7(r, q) + ' / ' + T, 170 + T * 28, y, DIMC, 13); });
  // ---- 右上：誤り率
  let tx = 720; note('かなの誤り率（種つきの 120 文、' + res7.n + ' かな）', tx, 116, INK, 15);
  note('推定だけ', tx, 146, SKYC, 14); hbar(tx + 110, 133, 300, 16, res7.raw, SKYC); note(fmtN(100 * res7.raw, 1) + ' %', tx + 420, 146, INK, 15);
  note('＋言語モデル', tx, 176, MINT, 14); hbar(tx + 110, 163, 300, 16, res7.lm, MINT); note(fmtN(100 * res7.lm, 1) + ' %', tx + 420, 176, INK, 15);
  note('文が全部合った割合：' + fmtN(100 * res7.s0, 0) + ' % → ' + fmtN(100 * res7.s1, 0) + ' %', tx, 208, DIMC, 14);
  note('1 かなの情報（' + n + ' 択の式）：' + fmtN(itrBits(n, 1 - res7.raw), 2) + ' → ' + fmtN(itrBits(n, 1 - res7.lm), 2) + ' ビット', tx, 232, DIMC, 14);
  if (odd7) note('例文にない並び：言語モデルは、ありそうな文へ引っぱってしまう', tx, 258, AMBR, 14); else note('例文に出てくる型の文だから、言語モデルがよく効く（O でくらべよう）', tx, 258, DIMC, 13);
  // ---- 右中：ノイズと誤り率
  let g = { x: tx + 40, y: 310, w: Math.max(260, width - tx - 100), h: 170, x0: SIGS7[0], x1: SIGS7[SIGS7.length - 1], y0: 0, y1: 1 };
  plotAxes(g, '特徴のノイズ', 'かなの誤り率', SIGS7, [0, 0.5, 1]); drawCurve(g, sweep7.map((r) => r.raw), SKYC, 2.5, SIGS7); drawCurve(g, sweep7.map((r) => r.lm), MINT, 2.5, SIGS7);
  stroke(...INK); strokeWeight(1); line(gX(g, sig7), g.y, gX(g, sig7), g.y + g.h);
  // ---- 右下：言語モデルの中身
  let li = now7.lm[clampv(shown - 1, 0, T - 1)], nx = lm7.next[li], or = nx.map((_, i) => i).sort((a, b) => nx[b] - nx[a]).slice(0, 5);
  note('言語モデル：「' + vocab7[li] + '」の次に来やすいかな（例文 ' + allSentences7().length + ' 個から数えた）', tx, 556, INK, 14);
  or.forEach((j, k) => { let y = 570 + k * 26; note(vocab7[j], tx + 4, y + 14, INK, 15); hbar(tx + 40, y + 3, 260, 13, nx[j], AMBR); note(fmtN(100 * nx[j], 0) + ' %', tx + 310, y + 14, DIMC, 13); });
  note('合成した特徴の模型です。本物の発話の復号は、もっと多くの電極・語彙・学習を使います', tx, 728, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) { sig7 = Math.min(2.1, +(sig7 + 0.1).toFixed(1)); refresh7(); }
  if (key === DOWN_ARROW) { sig7 = Math.max(0.6, +(sig7 - 0.1).toFixed(1)); refresh7(); }
  if (key === RIGHT_ARROW) { wt7 = Math.min(2, +(wt7 + 0.2).toFixed(1)); refresh7(); }
  if (key === LEFT_ARROW) { wt7 = Math.max(0, +(wt7 - 0.2).toFixed(1)); refresh7(); }
  if (key === 'o' || key === 'O') { odd7 = !odd7; refresh7(); }
  if (key === ' ') nextSentence7();
  if (key === 'a' || key === 'A') auto7 = !auto7;
  if (key === 'r' || key === 'R') resetAll();
  if (key === 's' || key === 'S') saveCanvas('speech_decoding_toy', 'png');
  return false;
}

// やってみよう
// 1. ← で言語モデルの重みを 0 にすると、2 つの答えはどうなる？
// 2. ↑ でノイズを増やすと、言語モデルのありがたみは大きくなる？ 小さくなる？
// 3. O で例文にない並びにしよう。言語モデルを合わせると、誤りは減る？ 増える？ 話した人にとって、どんな困りごとになる？
// 4. ★ NOUN7 に自分の言葉を足そう（ひらがなで）。似た言葉が増えると、誤りはどう変わる？

// ---- 自己テスト（合成した信号だけを使う。終わったら乱数の位置を戻す）
function selfTest() {
  selfTestResults = []; build7(); lgTab7 = null;
  let r = errorRates7(83, 1.3, 1, 200, false);
  check('例文の型の 200 文で、言語モデルありの誤り率（' + fmtN(100 * r.lm, 1) + ' %）は、なし（' + fmtN(100 * r.raw, 1) + ' %）の半分より小さい', r.lm < 0.5 * r.raw && r.raw > 0.1);
  let n = vocab7.length; rngPush(84); let same = true; for (let z = 0; z < 5; z++) { let em = neural7([rndInt(n), rndInt(n), rndInt(n)], 1.5), q = viterbi7(em, 1), best = -Infinity; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) best = Math.max(best, pathScore7(em, [a, b, c], 1)); if (!near(pathScore7(em, q, 1), best, 1e-9)) same = false; } rngPop();
  check('ビタビ法の点数は、長さ 3 の並び ' + n + '³ = ' + n ** 3 + ' 通りの総当たりの最高点と同じ（5 回）', same);
  check('言語モデルの確率は、どの行も足して 1、すべて正', lm7.next.concat([lm7.start]).every((v) => near(sumOf(v), 1, 1e-9) && v.every((p) => p > 0)));
  rngPush(85); let em = neural7(toIdx7('みず・ください'), 1.3); rngPop();
  check('推定の確率は、どのかなの位置でも足して 1', em.length === 7 && em.every((l) => near(sumOf(l.map(Math.exp)), 1, 1e-9)));
  check('重み 0 のビタビ法は、1 つずつ選ぶのと同じ', errs7(viterbi7(em, 0), em.map(argMax)) === 0);
  let c = errorRates7(86, 0.05, 1, 40, false);
  check('ノイズがほとんどなければ、どちらも誤り 0', c.raw === 0 && c.lm === 0 && c.n > 200);
  let o = errorRates7(87, 0.9, 1, 120, true);
  check('例文にない並びでは、言語モデルを合わせるとかえって誤りが増える（' + fmtN(100 * o.raw, 0) + ' % → ' + fmtN(100 * o.lm, 0) + ' %）', o.lm > o.raw);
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
// ---- 情報転送率（ウォルポーの式）：N 個から 1 つを選ぶとき、正答率 P の 1 回の選択が運ぶ情報 [ビット]
// B = log2 N + P·log2 P + (1 − P)·log2((1 − P)/(N − 1))　（どの選択肢も同じ確率で選ばれ、まちがいも残りに均等、という仮定）
function itrBits(n, p) {
  if (!(n >= 2) || !(p > 1 / n)) return 0;                 // でたらめ（P = 1/N）以下は 0 とみなす（式そのものは、P が 1/N より下がるとまた増える）
  if (p >= 1) return Math.log2(n);                         // 0·log 0 = 0 とみなす
  return Math.log2(n) + p * Math.log2(p) + (1 - p) * Math.log2((1 - p) / (n - 1));
}
function itrPerMin(n, p, sec) { return sec > 0 ? (itrBits(n, p) * 60) / sec : 0; }   // 1 回に sec 秒かかるときの [ビット/分]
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
