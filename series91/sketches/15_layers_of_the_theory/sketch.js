// ============================================
// 15 理論の地層 ─ 層の整理は【読み】（Eto の解説をもとにした、この教材の図）。図は自作
// 下から上へ：古典（教科書にある数学）の上に、2026 年のプレプリントで主張されていることが積み重なっている。
// 各層に【古典】か【主張】か、Lean での確認について報告されていること、その層の小さな計算例（このシリーズのどのスケッチか）を表示。
// 計算例はどれも、このスケッチがその場で計算した値（古典の事実か、定義から値が決まる場合だけ）
// クリック / ↑ ↓ 層を選ぶ　S 画像を保存
// ============================================

const LEAN_GENERAL15 = '一般の枠組みは Lean の検証範囲に含まれていない（公開リポジトリ自身の説明）';
const LEAN_CLASSIC15 = '教科書の数学（今回の Lean の話とは別）';
const LAYERS15 = [                       // 下の層から順に：[段, 名前, 中身, いつ・だれ, Lean, スケッチ, 計算例の番号]
  ['【古典】', 'テンソルとランク、漸近スペクトル', '行列のランクをテンソルに広げる。行列のかけ算の速さとランク。シュトラッセンの 7 回のかけ算（1969）、漸近スペクトル（1988）', 'シリーズ 89', LEAN_CLASSIC15, 'シリーズ 89', 0],
  ['【古典】', '凸幾何：周の長さと平均幅', '点の集まりを包む凸包。コーシーの公式（1841）：凸図形の周の長さ = π × 平均幅', 'シリーズ 90', LEAN_CLASSIC15, 'シリーズ 90', 1],
  ['【主張】', '位置つきテンソルと値段 H', 'テンソルの足を平面の点に置く。共有されるラベルの値段が、凸包の周の半分で決まる、という枠組み', 'OpenAI の原稿（2026 年 11 月 24 日公開）', LEAN_GENERAL15, 'シリーズ 90', 2],
  ['【古典】', 'p 進の大きさ、積公式、スミス標準形、高さ', '素数ごとの大きさ（ヘンゼル 1897、オストロフスキー 1916）、単因子（スミス 1861）、チェビシェフ（1852）とメルテンス（1874）の評価', 'このシリーズの 00〜06、11、13、14', LEAN_CLASSIC15, '00〜06・11・13・14', 3],
  ['【主張】', '素数ごとの測り方 P とテンソルの積公式', '素数 p ごとに、隠れた割り切れ方まで見る測り方 P。全部の素数での節約は、ふつうの大きさで支払われる。2 種類の誤差を許した近似', 'OpenAI の原稿「算術テンソル幾何」「アデール的比較」（2026 年 12 月 11〜12 日公開）', LEAN_GENERAL15 + '。Eto によれば、Lean の証明が使うのは「平面・有限素点の部分」だけで、積公式は別の方法でテンソルごとに証明されている', '07・08・10', 4],
  ['【主張】', 'J、読み、圧力', '足を縮めて残る「p を法とした」測り方 J。たくさんのコピーに次数を配る「圧力」。証明の骨組みで使われる道具', 'OpenAI の拡張リーマン予想の原稿（2026 年 12 月 11〜12 日公開）', LEAN_GENERAL15, '09・12', 5],
  ['【主張】', '拡張リーマン予想の証明の構成', 'ここまでの道具を組み合わせた議論。どの原稿も査読を経ていない。専門家の評価は定まっていない', '同じ原稿。骨組みはシリーズ 92、読みくらべはシリーズ 95', '拡張リーマン予想の Lean の証明は、Eto とほか 2 つの公開された報告によれば、コンパイルでき、独立したチェッカーに受理され、標準の 3 つの公理だけを使う。ただし Lean の証明が論文の議論と一歩ずつ対応することは確認されていない（Eto）', 'シリーズ 92・95', 6]];
let sel15 = 4, examples15 = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  examples15 = LAYERS15.map((e) => example15(e[6]));
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function example15(k) {                  // 層ごとの小さな計算例：{ lines: [文字列], nums: [確かめに使う数] }
  if (k === 0) { let r1 = rankQ(matBig([[1, 2], [2, 4]])), r2 = rankQ(matBig([[1, 2], [3, 4]])); return { lines: ['[[1, 2], [2, 4]] のランク = ' + r1 + '、[[1, 2], [3, 4]] のランク = ' + r2, 'log₂ 7 = ' + fmtN(Math.log2(7), 4) + '（7 回のかけ算から出る指数）'], nums: [r1, r2, Math.log2(7)] }; }
  if (k === 1) { let per = 3, mw = per / Math.PI; return { lines: ['1 辺 1 の正三角形：周の長さ 3、周の半分 ' + fmtN(per / 2, 1), '平均幅 = 周の長さ / π = ' + fmtN(mw, 4)], nums: [per / 2, mw] }; }
  if (k === 2) { let w3 = 1.5, w2 = 1; return { lines: ['1 ビットのラベルを 2 点（距離 1）で共有：値段 ' + fmtN(w2 * Math.log(2), 4) + '（= 1·log 2）', '正三角形の 3 点で共有：' + fmtN(w3 * Math.log(2), 4) + '（= (3/2)·log 2）。差は (1/2)·log 2'], nums: [w2 * Math.log(2), w3 * Math.log(2)] }; }
  if (k === 3) { let v2 = vpOf(72n, 2n), v3 = vpOf(72n, 3n), d = snfRun(matBig([[1, 1], [1, 4]])).divs; return { lines: ['72 = 2^' + v2 + ' × 3^' + v3 + '：72 × (1/8) × (1/9) = 1', '[[1, 1], [1, 4]] の単因子：' + d.join(' | ')], nums: [v2, v3, Number(d[1])] }; }
  if (k === 4) { let m = matBig([[1, 1], [1, 4]]), d = snfRun(m).divs, s = savingAt(d, 3), sz = frobLog(m); return { lines: ['U = [[1, 1], [1, 4]]、p = 3：節約 H − P = log(3/2) = ' + fmtN(s, 4), '大きさ log ‖U‖₂ = (1/2)·log 19 = ' + fmtN(sz, 4) + '　→ 節約 ≤ 大きさ'], nums: [s, sz] }; }
  if (k === 5) { let j = measP([0, 1], 3, 1e-3) / 1e-3, r = Math.log(1 / (1 - Math.exp(-Math.log(2)))); return { lines: ['diag(1, 3)、p = 3：J = ' + fmtN(j, 4) + '（H = log 2 = ' + fmtN(Math.log(2), 4) + '）', '圧力 R(log 2) = ' + fmtN(r, 4) + '（ℓ = 1）'], nums: [j, r] }; }
  return { lines: ['このシリーズでは計算しない', '（小さな例で確かめられる範囲をこえる）'], nums: [] };
}

function draw() {
  paperBg();
  hudTitle('理論の地層：古典の上に、何が積み重なっているか', 'クリック / ↑ ↓ 層を選ぶ　S 画像を保存', '【読み】');
  let lx = 50, lw = 520, lh = 68, base = 596;
  LAYERS15.forEach((e, k) => {
    let y = base - (k + 1) * lh, cls = e[0] === '【古典】', c = cls ? GREENC : REDC, inset = k * 14;
    stroke(...(k === sel15 ? GOLDC : c)); strokeWeight(k === sel15 ? 4 : 1.5); fill(c[0], c[1], c[2], cls ? 46 : 30);
    rect(lx + inset, y + 4, lw - 2 * inset, lh - 8, 8);
    note(e[0], lx + inset + 12, y + 30, c, 14); note(e[1], lx + inset + 76, y + 30, INK, 15);
    note('例：' + e[5], lx + inset + 76, y + 52, DIMC, 12);
  });
  note('↑ 上の層は下の層を使う', lx, base + 20, DIMC, 13);
  noStroke(); fill(...GREENC, 46); rect(lx + 190, base + 8, 16, 16, 3); note('教科書にある', lx + 212, base + 21, GREENC, 13);
  fill(...REDC, 30); stroke(...REDC); strokeWeight(1); rect(lx + 310, base + 8, 16, 16, 3); note('2026 年のプレプリントの主張', lx + 332, base + 21, REDC, 13);
  // 右：選んだ層
  let e = LAYERS15[sel15], px = 610, cls = e[0] === '【古典】', ex = examples15[sel15];
  panelBox(px, 112, 640, 512);
  note(e[0] + ' ' + e[1], px + 20, 146, cls ? GREENC : REDC, 20);
  textWrap(CHAR); noStroke(); fill(...INK); textSize(15); textLeading(24); textAlign(LEFT, TOP); text(e[2], px + 20, 166, 600);
  note('どこから', px + 20, 268, DIMC, 13); fill(...INK); textSize(14); textAlign(LEFT, TOP); text(e[3], px + 110, 255, 510);
  note('Lean では', px + 20, 314, DIMC, 13); fill(...(cls ? DIMC : REDC)); textSize(13); textLeading(21); textAlign(LEFT, TOP); text(e[4], px + 110, 301, 510);
  textAlign(LEFT, BASELINE);
  stroke(...LINEC); strokeWeight(1); line(px + 20, 440, px + 620, 440);
  note('小さな計算例（このスケッチがいま計算した値）　→ ' + e[5], px + 20, 468, GOLDC, 14);
  ex.lines.forEach((s, i) => note(s, px + 20, 500 + i * 28, INK, 15));
  note(cls ? 'この層の計算は、古典の事実そのもの' : sel15 === 6 ? '' : 'この層の値は、標準形などで値が決まる場合だけ（一般には計算できず、存在が主張されている）', px + 20, 572, DIMC, 13);
  note('2026 年 12 月 16 日に読んだ資料による。その後、状況が変わっているかもしれない', px + 20, 600, DIMC, 13);
  panelBox(30, 640, 1220, 124);
  note('この図の読み方：緑の層だけでも、積公式の台帳（割れ方の合計 = 大きさ）とチェビシェフ・メルテンスの評価までは行ける。', 46, 668, INK, 15);
  note('赤い層は、その台帳を「数」から「位置つきのテンソル」に広げる、と主張されている部分。小さな行列の例では、古典の計算と一致する（07〜09）。', 46, 694, INK, 15);
  note('このシリーズのスケッチが確かめているのは、小さな例の計算だけ。証明そのものを確かめているのではない。', 46, 720, REDC, 15);
  note('層の分け方は Eto の解説（2026 年 12 月 13 日）をもとにした、この教材の整理。原稿どうしがくいちがうところは、もとの原稿を優先した', 46, 744, GOLDC, 14);
  drawSelfTest();
}
function mousePressed() { for (let k = 0; k < LAYERS15.length; k++) if (inBox(mouseX, mouseY, 50, 596 - (k + 1) * 68, 520, 68)) sel15 = k; }
function keyPressed() {
  if (key === UP_ARROW) sel15 = Math.min(LAYERS15.length - 1, sel15 + 1);
  else if (key === DOWN_ARROW) sel15 = Math.max(0, sel15 - 1);
  else if (key === 's' || key === 'S') saveCanvas('layers_of_the_theory', 'png');
  return false;
}

// やってみよう
// 1. 緑の層（古典）だけを順に選び、それぞれの計算例を手でも確かめよう
// 2. 赤い層の計算例は、どれも「値が決まる場合」。どの古典の計算（標準形・ランク）から決まっている？
// 3. 「Lean では」の欄を読みくらべよう。確認されたと報告されているのは何で、されていないのは何？
// 4. 自分なら、この地層にどんな層を足す？（たとえば、まだ習っていない道具）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ex = LAYERS15.map((e) => example15(e[6]));
  check('層は 7 つ。どの層にも【古典】か【主張】の段、Lean の欄、スケッチの案内がある', LAYERS15.length === 7 && LAYERS15.every((e) => (e[0] === '【古典】' || e[0] === '【主張】') && e[4].length > 5 && e[5].length > 1));
  check('古典の層の例：ランク 1 と 2、log₂ 7 = 2.807…、正三角形の周の半分 3/2、平均幅 3/π', ex[0].nums[0] === 1 && ex[0].nums[1] === 2 && near(ex[0].nums[2], 2.807354922, 1e-8) && ex[1].nums[0] === 1.5 && near(ex[1].nums[1], 3 / Math.PI, 1e-12));
  check('72 = 2³ × 3²、[[1,1],[1,4]] の単因子は 1 | 3', ex[3].nums[0] === 3 && ex[3].nums[1] === 2 && ex[3].nums[2] === 3 && 72n === 8n * 9n);
  check('共有ラベルの値段：2 点で log 2、正三角形で (3/2)·log 2（差 (1/2)·log 2）', near(ex[2].nums[1] - ex[2].nums[0], 0.5 * Math.log(2), 1e-12));
  check('U（p = 3）：節約 log(3/2) ≤ 大きさ (1/2)·log 19', near(ex[4].nums[0], Math.log(1.5), 1e-12) && near(ex[4].nums[1], 0.5 * Math.log(19), 1e-12) && ex[4].nums[0] < ex[4].nums[1]);
  check('diag(1, 3)：J = 0。圧力 R(log 2) = log 2', near(ex[5].nums[0], 0, 1e-9) && near(ex[5].nums[1], Math.log(2), 1e-12));
  reportSelfTest();
}

// ==================================================
// ここから下は「台帳の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（帳簿：クリーム色の罫紙、こげ茶の文字、帳簿の緑と赤茶）
const PAPER = [246, 240, 224];           // 背景（帳簿の紙）
const INK = [48, 36, 28];                // 文字（こげ茶）
const GREENC = [34, 112, 78], REDC = [164, 62, 38], GOLDC = [176, 124, 22], BLUEC = [52, 96, 140];
const DIMC = [128, 112, 94], PANEL = [253, 250, 240], LINEC = [212, 200, 174], RULEC = [226, 216, 192];
const PCOLS = [[34, 112, 78], [164, 62, 38], [52, 96, 140], [176, 124, 22], [120, 72, 140], [30, 130, 140], [150, 90, 60], [90, 110, 50]];   // 素数ごとの色
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function paperBg() {                     // 罫線の入った帳簿の紙
  background(...PAPER); stroke(...RULEC); strokeWeight(1);
  for (let y = 92; y < height; y += 28) line(0, y + 0.5, width, y + 0.5);
  stroke(214, 170, 150); line(18.5, 0, 18.5, height);
}
function hudTitle(t, sub, tier) {        // 左上の見出し、確かさの段（【古典】【主張】【読み】）、操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  if (tier) { let x = 30 + textWidth(t) + 16; textSize(15); for (let k of tier.split(' ')) { fill(...tierCol(k)); text(k, x, 37); x += textWidth(k) + 4; } }
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function tierCol(k) { return k.indexOf('古典') >= 0 ? GREENC : k.indexOf('主張') >= 0 ? REDC : GOLDC; }
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function pcol(k) { return PCOLS[((k % PCOLS.length) + PCOLS.length) % PCOLS.length]; }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function inBox(mx, my, x, y, w, h) { return mx >= x && mx <= x + w && my >= y && my <= y + h; }
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ例をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function rndBetween(a, b) { return a + rndInt(b - a + 1); }   // a〜b の整数
// ---- 大きな整数（BigInt）の道具：整数の計算は全部ぴったり。小数にするのは log を取るときだけ
function bAbs(a) { return a < 0n ? -a : a; }
function bGcd(a, b) { a = bAbs(a); b = bAbs(b); while (b) { let t = a % b; a = b; b = t; } return a; }
function vpOf(n, p) {                  // 付値 v_p(n)：n が p で何回割れるか（n ≠ 0。n, p は BigInt）
  let k = 0; n = bAbs(n); if (n === 0n) return Infinity;
  while (n % p === 0n) { n /= p; k++; }
  return k;
}
function primesUpTo(n) {               // n 以下の素数（ふるい）。ふつうの数の配列
  let sv = new Uint8Array(n + 1), out = [];
  for (let i = 2; i <= n; i++) { if (!sv[i]) { out.push(i); for (let j = i * i; j <= n; j += i) sv[j] = 1; } }
  return out;
}
function isPrimeNum(n) { if (n < 2 || n % 1 !== 0) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
function factorBig(n) {                // 素因数分解（試し割り）→ [[p, 指数], …]。p は BigInt、指数はふつうの数
  n = bAbs(n); let out = [];
  if (n < 2n) return out;
  for (let d = 2n, cnt = 0; d * d <= n && cnt < 3000000; d += (d === 2n ? 1n : 2n), cnt++) {
    if (n % d === 0n) { let e = 0; while (n % d === 0n) { n /= d; e++; } out.push([d, e]); }
  }
  if (n > 1n) out.push([n, 1]);
  return out;
}
function bigLn(n) {                    // 自然対数 log n（n > 0 の BigInt。とても大きくても OK）
  let s = n.toString();
  if (s.length <= 15) return Math.log(Number(n));
  return Math.log(Number(s.slice(0, 16))) + (s.length - 16) * Math.LN10;
}
function bBinom(n, k) {                // 二項係数 C(n, k)（ぴったり）
  if (k < 0 || k > n) return 0n; k = Math.min(k, n - k);
  let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}
function bPow(b, e) { let r = 1n; for (let i = 0; i < e; i++) r *= b; return r; }
function bStr(n) { let s = n.toString(); return s.length > 22 ? s.slice(0, 8) + '…（' + s.length + ' 桁）' : s.replace('-', '−'); }
// ---- 整数行列（BigInt の 2 次元配列）とスミス標準形
function matBig(rows) { return rows.map((r) => r.map((v) => BigInt(v))); }
function matEye(n) { let m = []; for (let i = 0; i < n; i++) { m.push([]); for (let j = 0; j < n; j++) m[i].push(i === j ? 1n : 0n); } return m; }
function matCopy(m) { return m.map((r) => r.slice()); }
function matMul(a, b) {
  let out = [];
  for (let i = 0; i < a.length; i++) { out.push([]); for (let j = 0; j < b[0].length; j++) { let s = 0n; for (let k = 0; k < b.length; k++) s += a[i][k] * b[k][j]; out[i].push(s); } }
  return out;
}
function matSame(a, b) { return a.length === b.length && a.every((r, i) => r.length === b[i].length && r.every((v, j) => v === b[i][j])); }
function matDet(m0) {                  // 行列式（割り算が必ず割り切れる消去法：バレイスの方法）
  let m = matCopy(m0), n = m.length, sign = 1n, prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === 0n) { let s = -1; for (let i = k + 1; i < n; i++) if (m[i][k] !== 0n) { s = i; break; } if (s < 0) return 0n; let t = m[k]; m[k] = m[s]; m[s] = t; sign = -sign; }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) m[i][j] = (m[i][j] * m[k][k] - m[i][k] * m[k][j]) / prev;
    prev = m[k][k];
  }
  return sign * m[n - 1][n - 1];
}
function snfRun(m0) {                  // スミス標準形。戻り値 { D, U, V, divs, steps }：U·M·V = D、divs = 0 でない単因子
  let a = matCopy(m0), nr = a.length, nc = a[0].length, um = matEye(nr), vm = matEye(nc), steps = [];
  const rec = (desc, kind, i, j) => steps.push({ desc, A: matCopy(a), kind, i, j });
  const rowSwap = (i, j) => { let t = a[i]; a[i] = a[j]; a[j] = t; t = um[i]; um[i] = um[j]; um[j] = t; rec('行 ' + (i + 1) + ' と行 ' + (j + 1) + ' を入れかえる', 'row', i, j); };
  const colSwap = (i, j) => { for (let r of a) { let t = r[i]; r[i] = r[j]; r[j] = t; } for (let r of vm) { let t = r[i]; r[i] = r[j]; r[j] = t; } rec('列 ' + (i + 1) + ' と列 ' + (j + 1) + ' を入れかえる', 'col', i, j); };
  const rowAdd = (i, j, q) => { for (let c = 0; c < nc; c++) a[i][c] += q * a[j][c]; for (let c = 0; c < nr; c++) um[i][c] += q * um[j][c]; rec('行 ' + (i + 1) + ' に、行 ' + (j + 1) + ' の ' + bStr(q) + ' 倍を足す', 'row', i, j); };
  const colAdd = (i, j, q) => { for (let r of a) r[i] += q * r[j]; for (let r of vm) r[i] += q * r[j]; rec('列 ' + (i + 1) + ' に、列 ' + (j + 1) + ' の ' + bStr(q) + ' 倍を足す', 'col', i, j); };
  rec('はじめの行列', 'none', -1, -1);
  for (let t = 0; t < Math.min(nr, nc); t++) {
    let guard = 0, done = false;
    while (guard++ < 500) {
      let bi = -1, bj = -1;            // 残りの中で、絶対値がいちばん小さい 0 でない成分をさがす
      for (let i = t; i < nr; i++) for (let j = t; j < nc; j++) if (a[i][j] !== 0n && (bi < 0 || bAbs(a[i][j]) < bAbs(a[bi][bj]))) { bi = i; bj = j; }
      if (bi < 0) { done = true; break; }
      if (bi !== t) rowSwap(t, bi);
      if (bj !== t) colSwap(t, bj);
      for (let i = t + 1; i < nr; i++) if (a[i][t] !== 0n) rowAdd(i, t, -(a[i][t] / a[t][t]));
      for (let j = t + 1; j < nc; j++) if (a[t][j] !== 0n) colAdd(j, t, -(a[t][j] / a[t][t]));
      let clean = true;
      for (let i = t + 1; i < nr; i++) if (a[i][t] !== 0n) clean = false;
      for (let j = t + 1; j < nc; j++) if (a[t][j] !== 0n) clean = false;
      if (!clean) continue;            // 余りが残った → もっと小さい成分ができたので、もう一度
      let bad = -1;                    // 左上の数が、残り全部を割り切るか
      for (let i = t + 1; i < nr && bad < 0; i++) for (let j = t + 1; j < nc; j++) if (a[i][j] % a[t][t] !== 0n) { bad = i; break; }
      if (bad < 0) break;
      rowAdd(t, bad, 1n);              // 割り切れない行を足して、もう一度
    }
    if (done) break;
    if (a[t][t] < 0n) { for (let c = 0; c < nc; c++) a[t][c] = -a[t][c]; for (let c = 0; c < nr; c++) um[t][c] = -um[t][c]; rec('行 ' + (t + 1) + ' の符号を変える', 'row', t, t); }
  }
  let divs = []; for (let i = 0; i < Math.min(nr, nc); i++) if (a[i][i] !== 0n) divs.push(a[i][i]);
  return { D: a, U: um, V: vm, divs, steps };
}
function modInv(a, p) { let r = 1n, b = ((a % p) + p) % p, e = p - 2n; while (e > 0n) { if (e & 1n) r = (r * b) % p; b = (b * b) % p; e >>= 1n; } return r; }   // p は素数
function rankModP(m0, p) {             // p を法としたランク（F_p での消去法。p は BigInt の素数）
  let m = m0.map((r) => r.map((v) => ((v % p) + p) % p)), nr = m.length, nc = m[0].length, rk = 0;
  for (let c = 0; c < nc && rk < nr; c++) {
    let s = -1; for (let i = rk; i < nr; i++) if (m[i][c] !== 0n) { s = i; break; }
    if (s < 0) continue;
    let t = m[rk]; m[rk] = m[s]; m[s] = t;
    let inv = modInv(m[rk][c], p);
    for (let i = rk + 1; i < nr; i++) if (m[i][c] !== 0n) { let f = (m[i][c] * inv) % p; for (let j = c; j < nc; j++) m[i][j] = (((m[i][j] - f * m[rk][j]) % p) + p) % p; }
    rk++;
  }
  return rk;
}
function rankQ(m0) {                   // ふつうの（有理数での）ランク：分数を使わない消去法
  let m = matCopy(m0), nr = m.length, nc = m[0].length, rk = 0;
  for (let c = 0; c < nc && rk < nr; c++) {
    let s = -1; for (let i = rk; i < nr; i++) if (m[i][c] !== 0n) { s = i; break; }
    if (s < 0) continue;
    let t = m[rk]; m[rk] = m[s]; m[s] = t;
    for (let i = rk + 1; i < nr; i++) if (m[i][c] !== 0n) { let f = m[i][c], g = m[rk][c]; for (let j = 0; j < nc; j++) m[i][j] = m[i][j] * g - f * m[rk][j]; let gg = 0n; for (let v of m[i]) gg = bGcd(gg, v); if (gg > 1n) for (let j = 0; j < nc; j++) m[i][j] /= gg; }
    rk++;
  }
  return rk;
}
function plantedMatrix(n, dlist, mixes) {  // 単因子が dlist になる n × n の整数行列：対角行列に、整数の逆をもつ操作を mixes 回（乱数は rnd）
  let m = matEye(n);
  for (let i = 0; i < n; i++) m[i][i] = BigInt(dlist[i]);
  for (let k = 0; k < mixes; k++) {
    let i = rndInt(n), j = rndInt(n - 1); if (j >= i) j++;
    let q = BigInt(rndBetween(-2, 2)), byRow = rnd() < 0.5;
    if (byRow) for (let c = 0; c < n; c++) m[i][c] += q * m[j][c];
    else for (let r = 0; r < n; r++) m[r][i] += q * m[r][j];
  }
  return m;
}
function drawMatrix(m, x, y, cw, ch, opt) {   // 行列を描く。opt = { hi(i, j) → 色か null, sz }
  opt = opt || {}; let nr = m.length, nc = m[0].length;
  stroke(...INK); strokeWeight(2); noFill();
  line(x - 6, y - 4, x - 12, y - 4); line(x - 12, y - 4, x - 12, y + nr * ch + 4); line(x - 12, y + nr * ch + 4, x - 6, y + nr * ch + 4);
  let xr = x + nc * cw; line(xr + 6, y - 4, xr + 12, y - 4); line(xr + 12, y - 4, xr + 12, y + nr * ch + 4); line(xr + 12, y + nr * ch + 4, xr + 6, y + nr * ch + 4);
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
    let c = opt.hi ? opt.hi(i, j) : null;
    if (c) { noStroke(); fill(c[0], c[1], c[2], 60); rect(x + j * cw + 2, y + i * ch + 2, cw - 4, ch - 4, 4); }
    let s = typeof m[i][j] === 'bigint' ? bStr(m[i][j]) : String(m[i][j]).replace('-', '−');
    noStroke(); fill(...(opt.ink ? opt.ink(i, j) : INK)); textSize(Math.min(opt.sz || 18, (cw * 1.5) / Math.max(1, s.length))); textAlign(CENTER, CENTER); text(s, x + j * cw + cw / 2, y + i * ch + ch / 2);
  }
  textAlign(LEFT, BASELINE);
}
// ---- 測り方の道具（値が決まる場合だけ：足が 2 本の整数行列）
// H = 足の距離 × log(ランク)。p での測り方 P = 距離 a × log Σ p^(−a_i / a)（a_i = 単因子の p 進付値）。J = log(p を法としたランク)
function pAdicExps(divs, p) { return divs.map((d) => vpOf(d, BigInt(p))); }
function measH(r, a) { return (a === undefined ? 1 : a) * Math.log(r); }
function measP(exps, p, a) { a = a === undefined ? 1 : a; let s = 0; for (let e of exps) s += Math.pow(p, -e / a); return a * Math.log(s); }
function savingAt(divs, p) { let ex = pAdicExps(divs, p); return measH(ex.length) - measP(ex, p); }   // 節約 H − P（距離 1）
function savingSplit(divs, p) {        // 節約 = 全成分が p^amin で割れる分 + 隠れた分（0 以上 log r 以下）
  let ex = pAdicExps(divs, p), amin = Math.min(...ex), s = 0;
  for (let e of ex) s += Math.pow(p, -(e - amin));
  return { common: amin * Math.log(p), hidden: Math.log(ex.length / s), exps: ex };
}
function savingPrimes(divs) { return divs.length ? factorBig(divs[divs.length - 1]).map((e) => Number(e[0])) : []; }   // 節約が 0 でない素数 = いちばん大きい単因子を割る素数
function frobLog(m) { let s = 0n; for (let r of m) for (let v of r) s += v * v; return 0.5 * bigLn(s); }   // log ‖T‖₂（成分の 2 乗の和の平方根の log）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
