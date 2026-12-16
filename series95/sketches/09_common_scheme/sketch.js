// ============================================
// 09 共通の型 ─ 数える場所 v（素数や曲線の点）ごとの重み w_v、主要項 M、重複度 m、定数 c があり、補助の対象 T について
//   (PF) Σ σ_v ≤ h + E　　(Div) σ_v ≥ m·κ·w_v　　(Ht) h ≤ κ·(m·M + c)
// が成り立てば、κ·(m·ε − c) ≤ E（ε = Σ w_v − M）。3 つをつなぐだけの初等的な不等式（σ = 場所ごとの節約、h = 大きさ、κ = 負荷、E = 誤差の項）。
// メルテンスの評価（シリーズ 91 の 13）とボンビエリの議論（シリーズ 92 の 05）に実際の数を入れて確かめる。
// 【古典】メルテンス・ボンビエリの数。【読み】この型にまとめるのは Eto の解説の命題。2 つの新しい証明は「型が似ている」だけで、ここでは数を入れない。
// 証明の比較は Eto の解説（2026-12-13）による読み方。どちらが優れているかは述べない
// 1 メルテンスの場合　2 ボンビエリの場合　← → M（または素数 r）を動かす　S 画像を保存
// ============================================

const R_LIST9 = [5, 7, 11, 13];          // ★ ボンビエリの場合の r（素数。Q = r²、曲線は y² = x³ − x、種数 g = 1）
let mode9 = 0, M9 = 12, ri9 = 1, curve9 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  for (let r of R_LIST9) curve9[r] = countOverSquareField(r);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- メルテンスの場合：n = 0, 1, …, M のヴァンデルモンド行列式 = Π_{j ≤ M} j!
function superFactorial(M) { let n = 1n, f = 1n; for (let j = 1; j <= M; j++) { f *= BigInt(j); n *= f; } return n; }
function floorSum9(M, p) { let s = 0; for (let j = 1; j <= M; j++) s += Math.floor(j / p); return s; }       // Σ_{j ≤ M} ⌊j/p⌋
function fullVal9(M, p) { let s = 0; for (let j = 1; j <= M; j++) s += legendreV(j, p); return s; }           // v_p(Π j!) = Σ_j v_p(j!)
function mertensData(M) {
  let d = M * (M + 1) / 2, ps = primeListUpTo(M), logN = 0, f = 0; for (let j = 1; j <= M; j++) { f += Math.log(j); logN += f; }
  let rows = ps.map((p) => ({ p, fl: floorSum9(M, p), full: fullVal9(M, p) }));
  let sumW = 0, sumS = 0; for (let r of rows) { sumW += r.fl * Math.log(r.p) / d; sumS += r.full * Math.log(r.p) / d; }
  return { d, rows, sumW, sumS, h: logN / d, main: Math.log(M) };
}
// ---- ボンビエリの場合：F_(p²) = F_p[t]/(t² − nr) の上で y² = x³ − x の点を総当たりで数える
function countOverSquareField(p) {
  let isSq = (v) => { for (let y = 0; y < p; y++) if ((y * y) % p === v) return true; return false; }, nr = 2; while (isSq(nr)) nr++;
  let mul = (a, b) => [(a[0] * b[0] + nr * a[1] * b[1]) % p, (a[0] * b[1] + a[1] * b[0]) % p], sqCount = new Array(p * p).fill(0);
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { let s = mul([a, b], [a, b]); sqCount[s[0] * p + s[1]]++; }
  let n = 1; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { let x3 = mul(mul([a, b], [a, b]), [a, b]); n += sqCount[((x3[0] - a + p) % p) * p + (x3[1] - b + p) % p]; }
  return n;
}
function countOverPrimeField9(p) { let sq = new Array(p).fill(0); for (let y = 0; y < p; y++) sq[(y * y) % p]++; let n = 1; for (let x = 0; x < p; x++) n += sq[(((x * x) % p * x - x) % p + p) % p]; return n; }
function bombieriData(r) { let g = 1, Q = r * r, N = curve9[r], c = (2 * g + 1) * Q - r; return { r, g, Q, N, c, sumW: N - 1, eps: N - 1 - Q, lhs: r * (N - 1), rhs: r * Q + c, bound: (2 * g + 1) * r - 1 }; }
function schemeHolds(inst) { return inst.kappa * (inst.m * (inst.sumW - inst.main) - inst.c) <= inst.E; }   // 結論 κ(mε − c) ≤ E

function draw() {
  paperBg();
  hudTitle('共通の型：(PF)・(Div)・(Ht) から κ·(m·ε − c) ≤ E', '1 メルテンスの場合　2 ボンビエリの場合　← → M（または素数 r）を動かす　S 画像を保存');
  tierLine('【古典】メルテンス・ボンビエリの数　【読み】この型にまとめるのは Eto の解説の命題（初等的な不等式）。2 つの新しい証明の数はここでは入れない');
  let lx = 30, lw = 470, ly = 104;
  panelBox(lx, ly, lw, height - ly - 44);
  note('型（どの場合も同じ 3 行）', lx + 16, ly + 28, INK, 16);
  let lines = [['(PF)', 'Σ σ_v ≤ h + E', '場所ごとの節約の合計は、大きさ + 誤差の項をこえない（積公式）'], ['(Div)', 'σ_v ≥ m·κ·w_v', 'どの場所でも、重み w_v の m 倍ぶんは節約できる（割り切れ × 重複度）'], ['(Ht)', 'h ≤ κ·(m·M + c)', '大きさは、主要項 M の m 倍 + 固定費 c でおさえられる']], yy = ly + 60;
  for (let [nm, f, ex] of lines) { note(nm, lx + 16, yy, DIMC, 14); note(f, lx + 70, yy, INK, 17); yy = para(ex, lx + 70, yy + 22, lw - 90, DIMC, 13, 20) + 14; }
  stroke(...LINEC); strokeWeight(1); line(lx + 16, yy - 6, lx + lw - 16, yy - 6);
  note('結論', lx + 16, yy + 22, DIMC, 14); note('κ·(m·ε − c) ≤ E、　ε = Σ w_v − M', lx + 70, yy + 22, INK, 17);
  yy = para('つなぎ方：m·κ·Σ w ≤ Σ σ ≤ h + E ≤ κ·(m·M + c) + E。両辺から m·κ·M を引く。', lx + 16, yy + 50, lw - 32, DIMC, 13, 20);
  yy = para('κ = 1、E = 0 なら ε ≤ c / m：重複度 m が固定費 c を割る。', lx + 16, yy + 8, lw - 32, DIMC, 13, 20);
  para('2 つの新しい証明をこの型にあてはめるのは Eto の解説の読み方で、テータの塔の証明については κ、h、c がはっきり決まっているわけではない、とも書かれている。', lx + 16, yy + 8, lw - 32, DIMC, 13, 20);
  let rx = lx + lw + 20, rw = width - rx - 30; panelBox(rx, ly, rw, height - ly - 44);
  if (mode9 === 0) drawMertens9(rx, ly, rw); else drawBombieri9(rx, ly, rw);
  drawSelfTest();
}
function bar9(x, y, w, v, vmax, col, lab) { noStroke(); fill(...LINEC); rect(x, y, w, 14, 3); fill(...col); rect(x, y, w * clampv(v / vmax, 0, 1), 14, 3); note(lab, x, y - 6, col, 14); }
function drawMertens9(rx, ly, rw) {
  let D = mertensData(M9), x = rx + 18, w = rw - 36;
  note('メルテンスの場合：M = ' + M9 + '、次数 d = 1 + 2 + … + M = ' + D.d, x, ly + 30, INK, 18);
  note('対象 n = 0, 1, …, M のヴァンデルモンド行列式 = 1!·2!·…·M!　　m = 1、κ = 1、c = 0、E = 0、全部を d で割る', x, ly + 54, DIMC, 13);
  let vmax = D.main * 1.05, y = ly + 96;
  bar9(x, y, w, D.sumW, vmax, MADDER, 'Σ w_p = (1/d)·Σ_p Σ_j ⌊j/p⌋·log p = ' + fmtN(D.sumW, 4)); y += 46;
  bar9(x, y, w, D.sumS, vmax, INK, 'Σ σ_p = (1/d)·Σ_p v_p(n)·log p = ' + fmtN(D.sumS, 4) + '　（= h = (1/d)·log n = ' + fmtN(D.h, 4) + '）'); y += 46;
  bar9(x, y, w, D.main, vmax, COBALT, 'M の役 = log M = ' + fmtN(D.main, 4) + '　（どの差 |j − i| も M 以下だから）'); y += 40;
  note('結論：ε = Σ w_p − log M = ' + fmtN(D.sumW - D.main, 4) + ' ≤ 0 ' + (D.sumW <= D.main ? '✓' : '✗'), x, y + 8, OKC, 17); y += 40;
  // 素数ごとの表
  note('p', x, y, DIMC, 13); note('Σ_j ⌊j/p⌋', x + 60, y, DIMC, 13); note('v_p(n)', x + 170, y, DIMC, 13); note('(1/d)·Σ⌊j/p⌋', x + 260, y, DIMC, 13); note('1/p', x + 400, y, DIMC, 13);
  let shown = D.rows.slice(0, Math.max(1, Math.floor((height - y - 80) / 20)));
  for (let r of shown) { y += 20; note(String(r.p), x, y, INK, 14); note(String(r.fl), x + 60, y, MADDER, 14); note(String(r.full), x + 170, y, INK, 14); note(fmtN(r.fl / D.d, 4), x + 260, y, INK, 14); note(fmtN(1 / r.p, 4), x + 400, y, DIMC, 14); }
  if (shown.length < D.rows.length) note('…（素数は全部で ' + D.rows.length + ' 個）', x, y + 20, DIMC, 13);
}
function drawBombieri9(rx, ly, rw) {
  let B = bombieriData(R_LIST9[ri9]), x = rx + 18, w = rw - 36;
  note('ボンビエリの場合：r = ' + B.r + '、Q = r² = ' + B.Q + '、曲線 y² = x³ − x（種数 g = 1）', x, ly + 30, INK, 18);
  note('数える場所 = F_Q の上の点（無限遠点を除く）、w = 1、m = r、κ = 1、E = 0、M の役 = Q、c = (2g + 1)·Q − r = ' + B.c, x, ly + 54, DIMC, 13);
  let vmax = B.rhs * 1.05, y = ly + 96;
  note('総当たりで数えた点の数 N = ' + B.N + '（無限遠点を入れて）', x, y - 8, INK, 15); y += 34;
  bar9(x, y, w, B.lhs, vmax, MADDER, 'm·Σ w = r·(N − 1) = ' + B.lhs + '　（どの点でも r 重に消える関数のゼロ点の数）'); y += 46;
  bar9(x, y, w, B.rhs, vmax, COBALT, 'm·M + c = r·Q + (2g + 1)·Q − r = ' + B.rhs + '　（極の位数の上界 (r − 1)·r + (r + 2g)·Q）'); y += 44;
  note('結論：r·ε − c ≤ 0、つまり (N − 1) − Q ≤ (2g + 1)·r − 1', x, y + 8, INK, 16); y += 30;
  note('実際の数：(N − 1) − Q = ' + B.eps + ' ≤ ' + B.bound + ' ' + (B.eps <= B.bound ? '✓' : '✗'), x, y + 8, OKC, 17); y += 44;
  y = para('ここでは、消える関数そのものは作っていない（作り方はシリーズ 92 の 05「ゼロ点は極より多くない」）。型に入る数と、総当たりで数えた N が結論をみたすことだけを確かめている。', x, y, w, DIMC, 13, 21);
  y = para('固定費 c は Q = r² の大きさ。重複度 m = r で割ると c / m ≈ (2g + 1)·r = (2g + 1)·√Q。平方根が出てくるのはここ（11 へ）。', x, y + 8, w, DIMC, 13, 21);
  para('ヴェイユの評価（1948）は |N − (Q + 1)| ≤ 2g·√Q = ' + 2 * B.g * B.r + '。ここでは N − (Q + 1) = ' + (B.N - B.Q - 1) + '。', x, y + 8, w, DIMC, 13, 21);
}
function keyPressed() {
  if (key === '1') mode9 = 0;
  else if (key === '2') mode9 = 1;
  else if (key === RIGHT_ARROW) { if (mode9 === 0) M9 = Math.min(60, M9 + 1); else ri9 = Math.min(R_LIST9.length - 1, ri9 + 1); }
  else if (key === LEFT_ARROW) { if (mode9 === 0) M9 = Math.max(3, M9 - 1); else ri9 = Math.max(0, ri9 - 1); }
  else if (key === 's' || key === 'S') saveCanvas('common_scheme', 'png');
  return false;
}

// やってみよう
// 1. メルテンスの場合で M = 12 にして、表の Σ_j ⌊j/p⌋（36, 22, 11, 6, 2）を紙で確かめよう
// 2. M を大きくすると、(1/d)·Σ⌊j/p⌋ は 1/p に近づく。p = 2 で見てみよう
// 3. ボンビエリの場合で r = 7 にしよう。(N − 1) − Q と上界 (2g + 1)·r − 1 はいくつ？ ヴェイユの評価とくらべると？
// 4. もし (Ht) が成り立たなかったら（大きさが思ったより大きかったら）、結論はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(9509); let good = 0, okA = true, broke = 0;
  for (let t = 0; t < 1000; t++) {             // 3 つの仮定をみたす整数の例を 1000 個作る
    let nS = rndIntIn(1, 8), w = [], m = rndIntIn(1, 12), kappa = rndIntIn(0, 4), main = rndIntIn(0, 30), c = rndIntIn(0, 40), sig = [];
    for (let i = 0; i < nS; i++) { w.push(rndIntIn(1, 9)); sig.push(m * kappa * w[i] + rndIntIn(0, 5)); }            // (Div)
    let h = kappa * (m * main + c) - rndIntIn(0, 6), sumS = sig.reduce((a, b) => a + b, 0), sumW = w.reduce((a, b) => a + b, 0);   // (Ht)
    let E = Math.max(0, sumS - h) + rndIntIn(0, 3);                                                                     // (PF)
    let hyp = sig.every((s, i) => s >= m * kappa * w[i]) && h <= kappa * (m * main + c) && sumS <= h + E;
    if (hyp) good++;
    if (hyp && !schemeHolds({ kappa, m, sumW, main, c, E })) okA = false;
    let hBig = kappa * (m * main + c) + 50, E2 = Math.max(0, sumS - hBig);                                              // (Ht) をこわした例
    if (kappa > 0 && !schemeHolds({ kappa, m, sumW: sumW + 20, main, c, E: E2 })) broke++;
  }
  check('3 つの仮定をみたす種つきの ' + good + ' 例全部で、結論 κ(mε − c) ≤ E が成り立つ', good === 1000 && okA);
  check('仮定をこわした例では、結論が成り立たないことがある（' + broke + ' 例）', broke > 100);
  let D = mertensData(12);
  check('メルテンス M = 12：Σ_j ⌊j/p⌋ = 36, 22, 11, 6, 2（p = 2, 3, 5, 7, 11）、d = 78', D.d === 78 && D.rows.map((r) => r.fl).join(',') === '36,22,11,6,2');
  let okM = true; for (let M = 3; M <= 40; M++) { let n = superFactorial(M), prod = 1n, E = mertensData(M); for (let r of E.rows) { prod *= powB(r.p, r.full); if (vpBig(n, r.p) !== r.full || r.fl > r.full) okM = false; if (!(r.fl / E.d <= 1 / r.p + 1e-12 && r.fl / E.d >= 1 / r.p - 2 / (M + 1) - 1e-12)) okM = false; } if (prod !== n || !near(E.sumS, E.h, 1e-9) || !(E.sumW <= E.sumS + 1e-12 && E.h <= E.main + 1e-12)) okM = false; }
  check('M = 3〜40：n = Π j! は素因数分解と一致（BigInt）、⌊ ⌋ の和 ≤ v_p(n)、(PF)・(Div)・(Ht) と結論 Σ w_p ≤ log M', okM);
  check('ヴァンデルモンド行列式（M = 5）を行列式として計算すると 1!·2!·3!·4!·5! = 34560', (() => { let V = []; for (let i = 0; i <= 5; i++) { let r = []; for (let j = 0; j <= 5; j++) r.push(powB(i, j)); V.push(r); } return detB(V) === superFactorial(5) && superFactorial(5) === 34560n; })());
  let okB = true; for (let r of R_LIST9) { let B = bombieriData(r), ap = r + 1 - countOverPrimeField9(r); if (B.N !== r * r + 1 - (ap * ap - 2 * r)) okB = false; if (!(B.eps <= B.bound) || (r - 1) * r + (r + 2 * B.g) * B.Q !== B.rhs || B.c !== r * (B.bound)) okB = false; if (Math.abs(B.N - B.Q - 1) > 2 * B.g * r) okB = false; }
  check('ボンビエリ r = 5, 7, 11, 13：F_(r²) の総当たりの点の数 = r² + 1 − (a_r² − 2r)、極の位数の式、(N − 1) − Q ≤ (2g + 1)r − 1', okB && curve9[7] === 64);
  check('はじめの状態はそのまま（メルテンス、M = 12）', mode9 === 0 && M9 === 12 && ri9 === 1);
  reportSelfTest();
}

// ==================================================
// ここから下は「読みくらべの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（二色刷り：あたたかい灰色の紙、黒に近い文字、コバルト = テンソルの証明の側、茜色 = テータの塔の証明の側）
const PAPERC = [233, 230, 224];          // 背景（紙）
const INK = [30, 30, 34];                // 文字
const COBALT = [0, 71, 171];             // テンソルの証明（OpenAI、12 月 11–12 日公開）の色
const MADDER = [176, 40, 52];            // テータの塔の証明（Alpöge–Claude、11 月 20 日）の色
const DIMC = [108, 105, 100], PANEL = [246, 244, 239], LINEC = [196, 192, 184], OKC = [36, 118, 80], BADC = [190, 96, 0];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() { background(...PAPERC); }
function hudTitle(t, sub) {              // 左上の見出しと操作の説明
  noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
}
function tierLine(s, x, y) {             // 確かさの段のラベル（【古典】【主張】【読み】）を 1 行で
  noStroke(); fill(...INK); textSize(13); textAlign(LEFT, BASELINE); text(s, x === undefined ? 30 : x, y === undefined ? 84 : y);
}
function panelBox(x, y, w, h, col) { stroke(...(col || LINEC)); strokeWeight(col ? 2 : 1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }
const wrapCache = {};                    // 折り返しの結果を覚えておく（毎フレーム測り直さない）
function wrapLines(s, w, sz) {           // 日本語の文を幅 w で 1 文字ずつ折り返す（行のはじめに 、。）などを置かない）
  let k = sz + '|' + w + '|' + s; if (wrapCache[k]) return wrapCache[k];
  textSize(sz); let out = [], cur = '';
  for (let ch of s) {
    if (ch === '\n') { out.push(cur); cur = ''; continue; }
    if (textWidth(cur + ch) > w && cur.length && '、。）」』】・：'.indexOf(ch) < 0) {
      let last = cur[cur.length - 1], carry = '「（『【'.indexOf(last) >= 0 && cur.length > 1 ? last : '';
      if (!carry && isAsciiWord(ch) && isAsciiWord(last)) { let i = cur.length - 1; while (i >= 0 && isAsciiWord(cur[i])) i--; if (i >= 0 && cur.length - 1 - i <= 14) carry = cur.slice(i + 1); }   // 数や英字のまん中では折らない
      out.push(carry ? cur.slice(0, cur.length - carry.length) : cur); cur = carry + ch;
    } else cur += ch;
  }
  if (cur.length) out.push(cur);
  wrapCache[k] = out; return out;
}
function isAsciiWord(c) { let k = c.charCodeAt(0); return k > 32 && k < 127; }
function para(s, x, y, w, col, sz, lead) {   // 折り返した段落を描き、次の行の y を返す
  sz = sz || 13; lead = lead || Math.round(sz * 1.55);
  let L = wrapLines(s, w, sz); noStroke(); fill(...(col || INK)); textSize(sz); textAlign(LEFT, BASELINE);
  for (let i = 0; i < L.length; i++) text(L[i], x, y + i * lead);
  return y + L.length * lead;
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function hitBox(x, y, w, h) { return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列）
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
function rndIntIn(a, b) { return a + rndInt(b - a + 1); }   // a 以上 b 以下の整数
// ---- 整数の道具（ふつうの数で足りる範囲）
function isPrimeN(n) { if (n < 2) return false; for (let q = 2; q * q <= n; q++) if (n % q === 0) return false; return true; }
function primeListUpTo(n) { let out = []; for (let k = 2; k <= n; k++) if (isPrimeN(k)) out.push(k); return out; }
function vpInt(n, p) { n = Math.abs(n); if (n === 0) return Infinity; let v = 0; while (n % p === 0) { n /= p; v++; } return v; }   // 付値：n が p で何回割れるか
function legendreV(a, p) { let s = 0; for (let q = p; q <= a; q *= p) s += Math.floor(a / q); return s; }               // v_p(a!) = Σ_e ⌊a / p^e⌋
function legendreOdd(a, p) { let s = 0, e = 1; for (let q = p; q <= a; q *= p, e++) if (e & 1) s += Math.floor(a / q); return s; }   // e が奇数の項だけ
function intSqrt(n) { let r = Math.floor(Math.sqrt(n)); while (r * r > n) r--; while ((r + 1) * (r + 1) <= n) r++; return r; }
// ---- 正確な計算の道具（BigInt と、BigInt の分数 [分子, 分母]。分母はいつも正で、約分してある）
function bgcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { let t = a % b; a = b; b = t; } return a; }
function babs(a) { return a < 0n ? -a : a; }
function fr(n, d) { n = BigInt(n); d = d === undefined ? 1n : BigInt(d); if (d < 0n) { n = -n; d = -d; } let g = bgcd(n, d) || 1n; return [n / g, d / g]; }
function frAdd(a, b) { return fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function frSub(a, b) { return fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]); }
function frMul(a, b) { return fr(a[0] * b[0], a[1] * b[1]); }
function frCmp(a, b) { let l = a[0] * b[1], r = b[0] * a[1]; return l < r ? -1 : l > r ? 1 : 0; }
function frEq(a, b) { return a[0] === b[0] && a[1] === b[1]; }
function frNum(a) { return Number(a[0]) / Number(a[1]); }
function frStr(a) { return a[1] === 1n ? String(a[0]) : a[0] + '/' + a[1]; }
function vpBig(n, p) { p = BigInt(p); n = babs(n); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function vpFr(a, p) { return vpBig(a[0], p) - vpBig(a[1], p); }           // 分数の付値（分母が p で割れると負）
function factorialB(n) { let f = 1n; for (let k = 2n; k <= BigInt(n); k++) f *= k; return f; }
function powB(b, e) { return BigInt(b) ** BigInt(e); }
function modPowB(b, e, m) { b = ((b % m) + m) % m; let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function detB(M) {                       // BigInt の行列式（分数を使わないバレイスの消去法）
  let n = M.length, A = M.map((r) => r.slice()), sgn = 1n, prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (A[k][k] === 0n) { let s = -1; for (let i = k + 1; i < n; i++) if (A[i][k] !== 0n) { s = i; break; } if (s < 0) return 0n; let t = A[k]; A[k] = A[s]; A[s] = t; sgn = -sgn; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) A[i][j] = (A[i][j] * A[k][k] - A[i][k] * A[k][j]) / prev;
    prev = A[k][k];
  }
  return n ? sgn * A[n - 1][n - 1] : 1n;
}
function gramB(rows) { return rows.map((a) => rows.map((b) => { let s = 0n; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; })); }   // グラム行列（内積の表）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
