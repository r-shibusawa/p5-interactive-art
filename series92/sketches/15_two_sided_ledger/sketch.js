// ============================================
// 15 両側からはさむ ─ 【主張】（OpenAI の原稿の筋書き）＋【読み】（台帳としての語り方は Eto の解説による）
// 同じ量「出力 1 つあたりの超過 e(T)」を、2 つの側から評価する、というのがこの議論の筋書き：
//   上から（勘定）：もし線の外にゼロ点があれば、素数での節約 m·log q + m^ξ が、大きさ m·log q を上回る。
//                   余分な桁 A·log q はその差でまかなえてしまうので、余分な桁はただの情報を運べない → e(T) ≤ o(1)
//   下から（構成）：ゼロ点を使わずに、余分な桁が 1 桁あたり c0 = Δ·log q/100 の新しい情報を運ぶテンソルを作る → e(T) ≥ c0·A − o(A)
//   A = ⌊√(log m)⌋ → ∞ なので、両方は同時には成り立たない、と原稿は主張する。
// このスケッチは式の形と大きさの関係を数で見るだけ（証明は再現しない）。o(1) や o(A) は X → ∞ での話で、小さな数では見えない。
// 右上の「検証の状況」は 2026-12-16 に読んだ情報。その後に変わっているかもしれない
// スペース 次の段へ　← → q　↑ ↓ u（m = q^u）　S 画像を保存
// ============================================

const QLIST15 = [3, 5, 7, 11];           // ★ 補助の素数 q
const DELTA15 = 0.5 * (3 / Math.sqrt(10) - 2 / Math.sqrt(5));   // 11 の Δ ≈ 0.0271
const XI15 = 0.00001;                    // ★ ξ = δ/1000（δ = 0.01 のとき）
const STAGES15 = ['1　タグと桁はちょうどつり合う：節約 m·log q と大きさ m·log q', '2　線の外にゼロ点があれば、節約に超過 m^ξ がつく（02 の窓の和の超過を m 倍）', '3　上から：超過が余分な桁 A·log q をまかなう → 余分な桁は情報を運べない → e(T) ≤ o(1)', '4　下から：ゼロ点を使わない構成で e(T) ≥ c0·A − o(A)（11 の幅の差が 1 桁ぶんの利得）', '5　A → ∞ では c0·A ≤ o(1) はありえない → 仮定（線の外のゼロ点）がおかしい、と原稿は主張する'];
let qIdx15 = 2, uExp15 = 6, stage15 = 4, anim15 = 1;   // 最初は 5 段目（全部そろったところ）。スペースで 1 段目から

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function ledgerAt(q, logM) {             // logM = log m（m = q^u なら u·log q）。全部、自然対数
  let lq = Math.log(q), extraA = Math.floor(Math.sqrt(logM)), c0 = (DELTA15 * lq) / 100;
  return { lq, logM, extraA, c0, logSurplus: XI15 * logM, surplus: Math.exp(Math.min(700, XI15 * logM)), extraCost: extraA * lq, lower: c0 * extraA };
}
function crossingLogM(q) {               // 超過 m^ξ が余分な桁 A·log q を上回りはじめる log m（2 分法。A は √(log m) のまま連続にして探す）
  let lq = Math.log(q), f = (x) => XI15 * x - Math.log(Math.sqrt(x) * lq), lo = 10, hi = 1e9;
  for (let i = 0; i < 200; i++) { let mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

function draw() {
  boardBg();
  anim15 = Math.min(1, anim15 + 0.03);
  let q = QLIST15[qIdx15], led = ledgerAt(q, uExp15 * Math.log(q));
  hudTitle('両側からはさむ：同じ量 e(T) を、上からと下からで評価する筋書き', 'スペース 次の段へ　← → q　↑ ↓ u（m = q^u）　S 画像を保存', '【主張】原稿の筋書き＋【読み】台帳の語り方');
  note(STAGES15[stage15], 50, 112, YEL, 16);
  // 台帳の棒（主な部分 m·log q は長さを決めて描き、小さな部分は拡大して描く：模式図）
  let x0 = 50, mainW = Math.min(520, width - 760), y1 = 150, grow = (k) => (stage15 > k ? 1 : stage15 === k ? anim15 : 0);
  note('素数での節約', x0, y1 + 20, SKY, 14); noStroke(); fill(...SKY); rect(x0 + 130, y1, mainW * grow(0), 30, 3);
  if (stage15 >= 0) { fill(...BOARD); textSize(13); textAlign(CENTER, CENTER); if (grow(0) > 0.6) text('m·log q（タグ 1 個につき log q）', x0 + 130 + mainW / 2, y1 + 15); textAlign(LEFT, BASELINE); }
  if (stage15 >= 1) { noStroke(); fill(...YEL); rect(x0 + 130 + mainW + 4, y1, 90 * grow(1), 30, 3); if (grow(1) > 0.6) note('+ m^ξ', x0 + 130 + mainW + 22, y1 + 20, BOARD, 13); }
  note('大きさ', x0, y1 + 66, CHALK, 14); noStroke(); fill(...CHALK); rect(x0 + 130, y1 + 46, mainW * grow(0), 30, 3);
  if (grow(0) > 0.6) { fill(...BOARD); textSize(13); textAlign(CENTER, CENTER); text('m·log q（ふつうの桁 m 個）', x0 + 130 + mainW / 2, y1 + 61); textAlign(LEFT, BASELINE); }
  if (stage15 >= 2) { noStroke(); fill(...PINK); rect(x0 + 130 + mainW + 4, y1 + 46, 60 * grow(2), 30, 3); if (grow(2) > 0.6) note('A·log q', x0 + 130 + mainW + 8, y1 + 66, BOARD, 12); }
  note('（棒の長さは模式図。m·log q の部分は実際にはずっと長い。下の数字が本当の大きさ）', x0, y1 + 100, DIMC, 12);
  // はさみうち
  let y2 = y1 + 130, bw = x0 + 130 + mainW + 100 - x0; panelBox(x0, y2, bw, 150);
  note('出力 1 つあたりの超過 e(T) = (J(T⁺) − H(T) − B_low) / n', x0 + 16, y2 + 26, CHALK, 14);
  let ax = x0 + 40, aw = bw - 80, ay = y2 + 90;
  stroke(...LINEC); strokeWeight(1); line(ax, ay, ax + aw, ay); note('0', ax - 4, ay + 20, DIMC, 12);
  if (stage15 >= 2) { let w = aw * 0.12 * grow(2); noStroke(); fill(SKY[0], SKY[1], SKY[2], 120); rect(ax, ay - 16, w, 32); note('上から：e(T) ≤ o(1)', ax + 4, ay - 24, SKY, 13); note('（ゼロ点が線の外にあれば）', ax + 4, ay + 36, SKY, 11); }
  if (stage15 >= 3) { let xs = ax + aw * 0.55, w = (aw * 0.45 - 4) * grow(3); noStroke(); fill(PINK[0], PINK[1], PINK[2], 120); rect(xs, ay - 16, w, 32); note('下から：e(T) ≥ c0·A − o(A)', xs + 4, ay - 24, PINK, 13); note('（構成。ゼロ点は使わない）', xs + 4, ay + 36, PINK, 11); }
  if (stage15 >= 4) { stroke(...YEL); strokeWeight(2); let m1 = ax + aw * 0.14, m2 = ax + aw * 0.53; arrowLine(m1 + 60, ay, m1, ay, 9); arrowLine(m2 - 60, ay, m2, ay, 9); note('重ならない', (m1 + m2) / 2 - 34, ay + 5, YEL, 14); }
  // 数字
  let y3 = y2 + 170; panelBox(x0, y3, bw, height - y3 - 40);
  let cr = crossingLogM(q), rows = [['q = ' + q + '、u = ' + uExp15 + '　→　m = q^u = ' + Math.pow(q, uExp15) + '、log m = ' + fmtN(led.logM, 3), CHALK, 14],
    ['ふつうの桁の大きさ m·log q = ' + (Math.pow(q, uExp15) * led.lq).toPrecision(6), DIMC, 13], ['余分な桁 A = ⌊√(log m)⌋ = ' + led.extraA + '　→　A·log q = ' + fmtN(led.extraCost, 4), PINK, 13],
    ['超過 m^ξ = ' + fmtN(led.surplus, 6) + '（ξ = ' + XI15 + '）', YEL, 13], ['下からの主な項 c0·A = (Δ·log q/100)·A = ' + fmtN(led.lower, 6) + '　（c0 = ' + fmtN(led.c0, 6) + '）', PINK, 13],
    ['この大きさでは m^ξ < A·log q。逆転するのは log m > ' + cr.toExponential(3) + ' から（下の自己テストで確認）', DIMC, 13], ['証明の不等式は X → ∞ の極限でくらべる。ここの数字は式の形を見るためのもの', DIMC, 13]];
  let yy = y3 + 26; for (let [s, c, sz] of rows) { if (yy < height - 50) note(s, x0 + 16, yy, c, sz); yy += sz + 9; }
  // 右：検証の状況（2026-12-16 に読んだ情報の文面）
  let px = x0 + bw + 30, py = 136; panelBox(px, py, width - px - 30, height - py - 50);
  let st = [['この議論の検証の状況（2026-12-16 に読んだ情報）', YEL, 15], ['', DIMC, 4],
    ['・拡張リーマン予想の Lean の証明は、Eto 自身と、', CHALK, 13], ['　ほか 2 つの公開された報告によれば、コンパイルでき、', CHALK, 13], ['　独立したチェッカー（leanchecker、lean4lean、', CHALK, 13], ['　Comparator）に受理され、標準の 3 つの公理だけを使う', CHALK, 13],
    ['・Eto は、形式的な命題が教科書の意味の命題と一致する', CHALK, 13], ['　ことも確認したと述べている。ただし「Lean の証明が', CHALK, 13], ['　論文の議論と一歩ずつ対応すること」は確認して', CHALK, 13], ['　いない、とも述べている', CHALK, 13],
    ['・算術テンソル幾何の一般的な枠組み（一般のテンソルの', DIMC, 13], ['　評価など）は Lean の検証範囲に含まれていない', DIMC, 13], ['　（リポジトリ自身の説明）', DIMC, 13],
    ['・どの原稿も査読を経ていない。専門家の評価は', PINK, 13], ['　定まっていない。状況はその後に変わって', PINK, 13], ['　いるかもしれない', PINK, 13], ['', DIMC, 4],
    ['このスケッチは証明を再現しない。式の形と、', DIMC, 13], ['値が決まる小さな数だけを見る', DIMC, 13]];
  yy = py + 28; for (let [s, c, sz] of st) { if (s && yy < height - 60) note(s, px + 14, yy, c, sz); yy += sz + 8; }
  drawSelfTest();
}
function keyPressed() {
  if (key === ' ') { stage15 = (stage15 + 1) % STAGES15.length; anim15 = 0; }
  else if (key === RIGHT_ARROW) qIdx15 = Math.min(QLIST15.length - 1, qIdx15 + 1);
  else if (key === LEFT_ARROW) qIdx15 = Math.max(0, qIdx15 - 1);
  else if (key === UP_ARROW) uExp15 = Math.min(12, uExp15 + 1);
  else if (key === DOWN_ARROW) uExp15 = Math.max(2, uExp15 - 1);
  else if (key === 's' || key === 'S') saveCanvas('two_sided_ledger', 'png');
  return false;
}

// やってみよう
// 1. スペースで 5 つの段を順に見よう。「上から」の評価はどの仮定を使い、「下から」の評価は何を使わない？
// 2. u を上げると m は急に大きくなるが、A = ⌊√(log m)⌋ はなかなか増えない。A = 10 になるのは log m がいくつのとき？
// 3. 余分な桁の費用 A·log q は、ふつうの桁の大きさ m·log q の何 % ？「余分な桁は大きさのうえではほぼ無料」を数字で確かめよう
// 4. 05 の「ゼロ点の数 ≤ 極の位数」「f は 0 でない」は、この台帳のどの部分に当たる？（Eto の解説の読み方では、「下から」の評価が「0 でないこと」に当たる）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okA = true; for (let q of QLIST15) for (let u = 2; u <= 12; u++) { let led = ledgerAt(q, u * Math.log(q)), a = led.extraA; if (!(a * a <= led.logM && (a + 1) * (a + 1) > led.logM)) okA = false; }
  check('A = ⌊√(log m)⌋：A² ≤ log m < (A + 1)²（q = 3, 5, 7, 11、u = 2〜12）', okA);
  let ratios = [10, 100, 1000, 10000, 100000].map((u) => { let led = ledgerAt(7, u * Math.log(7)); return led.extraCost / led.logM; });
  check('余分な桁は大きさのうえでほぼ無料：A·log q / log m は u = 10 → 10⁵ で減っていく（' + ratios.map((r) => fmtN(r, 4)).join(' → ') + '）', ratios.every((r, i) => i === 0 || r < ratios[i - 1]) && ratios[4] < 0.01);
  check('c0 = Δ·log q/100 > 0、Δ = (1/2)(3/√10 − 2/√5) ≈ 0.0271（q = 7 で c0 = ' + ledgerAt(7, 10).c0.toFixed(6) + '）', near(DELTA15, 0.0271, 5e-5) && near(ledgerAt(7, 10).c0, (DELTA15 * Math.log(7)) / 100, 1e-15) && ledgerAt(7, 10).c0 > 0);
  let cr = crossingLogM(7), before = ledgerAt(7, cr / 2), after = ledgerAt(7, cr * 2);
  check('超過 m^ξ と余分な桁 A·log q の逆転：log m = ' + cr.toExponential(3) + ' の半分では m^ξ のほうが小さく、2 倍では大きい', before.logSurplus < Math.log(before.extraCost) && after.logSurplus > Math.log(after.extraCost));
  let led = ledgerAt(7, 6 * Math.log(7)), mm = Math.pow(7, 6);
  check('台帳の引き算：(m·log q + m^ξ) − m·log q = m^ξ、m = 7⁶ で m^ξ = ' + led.surplus.toFixed(6), near(mm * led.lq + led.surplus - mm * led.lq, led.surplus, 1e-6) && near(led.surplus, Math.pow(mm, XI15), 1e-12));
  let lows = [10, 1000, 100000].map((u) => ledgerAt(7, u * Math.log(7)).lower);
  check('下からの主な項 c0·A は、m を大きくすると増えていく（u = 10, 10³, 10⁵：' + lows.map((v) => fmtN(v, 4)).join(' → ') + '）', lows[0] < lows[1] && lows[1] < lows[2]);
  reportSelfTest();
}

// ==================================================
// ここから下は「証明の骨組みの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（黒板：深い緑の地、チョークの白・黄・ピンク・水色）
const BOARD = [22, 42, 36];              // 背景（黒板）
const CHALK = [238, 238, 228];           // 文字（白いチョーク）
const YEL = [246, 214, 92], PINK = [244, 150, 176], SKY = [136, 204, 232], OKC = [140, 224, 150], BADC = [255, 128, 112];
const DIMC = [158, 180, 168], PANEL = [30, 56, 48], LINEC = [72, 104, 92];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function hudTitle(t, sub, tier) {       // 左上の見出し、操作の説明、右上に確かさの段（【古典】【主張】【読み】）
  textWrap(CHAR); noStroke(); fill(...CHALK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
  if (tier) { textSize(15); textAlign(RIGHT, BASELINE); fill(...YEL); text(tier, width - 30, 38); textAlign(LEFT, BASELINE); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function boardBg() { background(...BOARD); noStroke(); fill(96, 74, 52); rect(0, height - 6, width, 6); }   // 黒板と、下に木のふち
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let len = Math.hypot(x2 - x1, y2 - y1); if (!(len > 0.5)) return;
  let ux = (x2 - x1) / len, uy = (y2 - y1) / len; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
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
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
