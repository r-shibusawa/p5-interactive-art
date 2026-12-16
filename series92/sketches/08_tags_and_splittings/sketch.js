// ============================================
// 08 畳み込みの付値と「分け方」 ─ 計算は【古典】（多項式の積）／例は【読み】（Eto の解説の例を再計算）／タグと傾きフィルタは【主張】の模型
// g(X) = 1 + p·X + X² を n 個かけると、X^n の係数は「n を n 個の 0・1・2 に分ける全部の分け方」の和（= 畳み込み）。
// n = 2 なら [X²]g² = 1 + p² + 1。p² で割れるのは、まん中の分け方 2 = 1 + 1 だけ。和は p で 1 回も割れない。
// そこで変数 Y を入れて分け方を区別する：i 番目をかけるとき g(X·Y)·（それまでの積）を作り、
// X^d·Y^j のうち「傾き j/d = 1/i」の項だけを残す（定数項は残す）。すると 3 個かけて 1 + p³X³ + X⁶ になる。
// 選ばずにかけると [X³]g³ = p³ + 6p で、p ≥ 5 では 1 回しか割れない。
// 【主張】原稿では「タグ」（素数での割り切れの証明書）と「傾きフィルタ」が、運動量という量についてこの役をする。
//   原稿では係数が文字どおり p で割れるわけではない。ここは次数を使ったおもちゃの模型（この例は Eto の解説にある数値を再計算したもの）
// ← → 素数 p　↑ ↓ かける個数 n　S 画像を保存
// ============================================

const PLIST08 = [2, 3, 5, 7, 11];        // ★ 素数 p の候補
const NMAX08 = 6;                        // ★ かける個数の上限
let pIdx08 = 2, nFac08 = 3;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// 2 変数の多項式は Map（'d,j' → 係数 BigInt）で持つ。X^d·Y^j
function polyG(p) { return new Map([['0,0', 1n], ['1,0', BigInt(p)], ['2,0', 1n]]); }
function polyMul(a, b) {
  let out = new Map();
  for (let [ka, ca] of a) for (let [kb, cb] of b) {
    let [d1, j1] = ka.split(',').map(Number), [d2, j2] = kb.split(',').map(Number), k = d1 + d2 + ',' + (j1 + j2);
    out.set(k, (out.get(k) || 0n) + ca * cb);
  }
  return out;
}
function withY(a) { let out = new Map(); for (let [k, c] of a) { let d = Number(k.split(',')[0]); out.set(d + ',' + d, c); } return out; }   // g(X) → g(X·Y)
function dropY(a) { let out = new Map(); for (let [k, c] of a) { let d = k.split(',')[0] + ',0'; out.set(d, (out.get(d) || 0n) + c); } return out; }   // Y = 1 を入れる
function slopeFilter(a, i) { let out = new Map(); for (let [k, c] of a) { let [d, j] = k.split(',').map(Number); if (j * i === d) out.set(k, c); } return out; }   // j/d = 1/i だけ残す（d = j = 0 も残る）
function plainPower(p, n) { let v = polyG(p); for (let i = 2; i <= n; i++) v = polyMul(polyG(p), v); return v; }
function filteredPower(p, n) {           // v_1 = g、v_i = フィルタ（g(XY)·v_(i−1)(X)）で Y = 1
  let v = polyG(p), stages = [];
  for (let i = 2; i <= n; i++) { let full = polyMul(withY(polyG(p)), v), kept = slopeFilter(full, i); stages.push({ i, full, kept }); v = dropY(kept); }
  return { v, stages };
}
function coefOf(a, d) { return a.get(d + ',0') || 0n; }
function splitList(p, n) {               // X^n の係数になる分け方（e_1 + … + e_n = n、e は 0・1・2）を種類ごとに：2 が t 個、0 が t 個、1 が n − 2t 個
  let out = [];
  for (let t = 0; 2 * t <= n; t++) { let ways = bigFact(n) / (bigFact(t) * bigFact(t) * bigFact(n - 2 * t)); out.push({ t, ways, each: BigInt(p) ** BigInt(n - 2 * t) }); }
  return out;
}

function draw() {
  boardBg();
  let p = PLIST08[pIdx08], n = nFac08, plain = plainPower(p, n), fl = filteredPower(p, n), cP = coefOf(plain, n), cF = coefOf(fl.v, n);
  hudTitle('畳み込みの付値と「分け方」：g(X) = 1 + ' + p + 'X + X² を ' + n + ' 個かける', '← → 素数 p　↑ ↓ かける個数 n　S 画像を保存', '計算【古典】／例【読み】／タグの模型【主張】');
  // 左：分け方の表
  let x0 = 50, y0 = 120; panelBox(x0, y0, 560, 250);
  note('選ばずにかける：X^' + n + ' の係数 = 全部の分け方の和', x0 + 16, y0 + 28, CHALK, 15);
  note('分け方の種類（X² を t 個、1 を t 個、pX を n − 2t 個）　　通り　　1 通りの値　　p で割れる回数', x0 + 16, y0 + 54, DIMC, 12);
  splitList(p, n).forEach((s, i) => {
    let y = y0 + 78 + i * 24, best = s.t === 0;
    note('t = ' + s.t + '：pX が ' + (n - 2 * s.t) + ' 個', x0 + 16, y, best ? YEL : DIMC, 14); note(String(s.ways), x0 + 326, y, CHALK, 14);
    note(p + '^' + (n - 2 * s.t) + ' = ' + s.each, x0 + 384, y, CHALK, 14); note(String(n - 2 * s.t), x0 + 496, y, best ? YEL : PINK, 14);
  });
  note('和 = ' + cP + '　→　p = ' + p + ' で割れる回数は ' + bigVal(cP, p) + ' 回', x0 + 16, y0 + 196, PINK, 16);
  note('（割れ方の少ない分け方が 1 つでもまざると、和の付値はそこまで下がる）', x0 + 16, y0 + 222, DIMC, 13);
  // 右：フィルタつき
  let x1 = 640, w1 = width - x1 - 40; panelBox(x1, y0, w1, 250);
  note('傾きで選んでかける：どの因子も「自分のぶん 1/i」を持つ項だけ残す', x1 + 16, y0 + 28, CHALK, 15);
  let polyText = (a) => { let ds = [...a.keys()].map((k) => Number(k.split(',')[0])).sort((u, v) => u - v); return ds.map((d) => { let c = coefOf(a, d); return (d === 0 ? String(c) : (c === 1n ? '' : c) + 'X' + (d === 1 ? '' : '^' + d)); }).join(' + '); };
  note('v_1 = g = ' + polyText(polyG(p)), x1 + 16, y0 + 58, DIMC, 14);
  fl.stages.forEach((st, i) => { if (i < 5) note('v_' + st.i + ' = ' + polyText(dropY(st.kept)) + '　（' + st.full.size + ' 項のうち ' + st.kept.size + ' 項を残す）', x1 + 16, y0 + 82 + i * 24, i === fl.stages.length - 1 ? YEL : DIMC, 14); });
  note('X^' + n + ' の係数 = ' + cF + '　→　p で割れる回数は ' + bigVal(cF, p) + ' 回（= 因子の数 n）', x1 + 16, y0 + 222, YEL, 16);
  // 下：最後の段の X^d·Y^j の表
  let st = fl.stages[fl.stages.length - 1], gy = y0 + 300, cw = Math.min(92, (width - 160) / (2 * n + 1)), ch = Math.min(46, (height - gy - 110) / 3), gx = 110;
  note('最後の段 g(XY)·v_' + (n - 1) + '(X) の項（横 = X の次数 d、縦 = Y の次数 j）。黄色い枠 = 傾き j/d = 1/' + n + ' の項（残す）', 50, gy - 14, CHALK, 14);
  for (let j = 0; j <= 2; j++) {
    note('Y^' + j, gx - 50, gy + (2 - j + 0.6) * ch, DIMC, 13);
    for (let d = 0; d <= 2 * n; d++) {
      let c = st.full.get(d + ',' + j), x = gx + d * cw, y = gy + (2 - j) * ch, keep = j * n === d;
      stroke(...(keep && c !== undefined ? YEL : LINEC)); strokeWeight(keep && c !== undefined ? 2.5 : 1); fill(...PANEL); rect(x + 2, y + 2, cw - 4, ch - 4, 4);
      if (c !== undefined) { noStroke(); fill(...(keep ? YEL : DIMC)); textSize(Math.min(15, cw / (String(c).length * 0.62 + 1) + 6)); textAlign(CENTER, CENTER); text(String(c), x + cw / 2, y + ch / 2); textAlign(LEFT, BASELINE); }
    }
  }
  for (let d = 0; d <= 2 * n; d++) note('X^' + d, gx + d * cw + cw / 2 - 12, gy + 3 * ch + 18, DIMC, 13);
  stroke(...YEL); strokeWeight(1); drawingContext.setLineDash([5, 5]); line(gx + cw / 2, gy + 2.5 * ch, gx + (2 * n + 0.5) * cw, gy + 0.5 * ch); drawingContext.setLineDash([]);
  note('くらべ：選ばない → ' + bigVal(cP, p) + ' 回、選ぶ → ' + bigVal(cF, p) + ' 回。ただし選ぶと多項式そのものが変わる（g^' + n + ' とはちがう多項式になる）', 50, gy + 3 * ch + 48, PINK, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) pIdx08 = Math.min(PLIST08.length - 1, pIdx08 + 1);
  else if (key === LEFT_ARROW) pIdx08 = Math.max(0, pIdx08 - 1);
  else if (key === UP_ARROW) nFac08 = Math.min(NMAX08, nFac08 + 1);
  else if (key === DOWN_ARROW) nFac08 = Math.max(2, nFac08 - 1);
  else if (key === 's' || key === 'S') saveCanvas('tags_and_splittings', 'png');
  return false;
}

// やってみよう
// 1. n = 2 で、3 つの分け方（0 + 2、1 + 1、2 + 0）の値を読もう。p² で割れるのはどれ？
// 2. n = 3、p = 5 で、選ばないときの係数 p³ + 6p は 5 で何回割れる？ p = 2 や p = 3 だと回数が変わるのはなぜ？
// 3. 下の表で、黄色い枠は直線（傾き 1/n）の上に並ぶ。n を変えると直線はどう変わる？
// 4. 選んでかけた結果は 1 + p^n·X^n + X^(2n)。これは g(X) の何を「n 倍にのばした」ものと言える？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok2 = true, ok3 = true, okF = true, okV = true, okG = true;
  for (let p of PLIST08) {
    let bp = BigInt(p);
    if (coefOf(plainPower(p, 2), 2) !== 2n + bp * bp) ok2 = false;
    let c3 = coefOf(plainPower(p, 3), 3); if (c3 !== bp ** 3n + 6n * bp) ok3 = false;
    if (p >= 5 && bigVal(c3, p) !== 1) okV = false;
    let f3 = filteredPower(p, 3).v; if (f3.size !== 3 || coefOf(f3, 0) !== 1n || coefOf(f3, 3) !== bp ** 3n || coefOf(f3, 6) !== 1n) okF = false;
    for (let n = 2; n <= NMAX08; n++) {
      let f = filteredPower(p, n).v; if (f.size !== 3 || coefOf(f, n) !== bp ** BigInt(n) || coefOf(f, 2 * n) !== 1n || coefOf(f, 0) !== 1n) okG = false;
      let tot = 0n; for (let s of splitList(p, n)) tot += s.ways * s.each; if (tot !== coefOf(plainPower(p, n), n)) okG = false;
    }
  }
  check('[X²]g² = 2 + p²（p = 2, 3, 5, 7, 11、BigInt の多項式で）', ok2);
  check('[X³]g³ = p³ + 6p、p ≥ 5 では p でちょうど 1 回だけ割れる', ok3 && okV);
  let sep = polyMul(withY(polyG(5)), polyG(5));
  check('Y で分ける：g(XY)·g(X) の X² の項は 1 + p²·Y + Y²（p = 5：Y の係数は 25）', sep.get('2,0') === 1n && sep.get('2,1') === 25n && sep.get('2,2') === 1n);
  check('傾きで選んで 3 個かけると 1 + p³X³ + X⁶（項は 3 つだけ）', okF);
  check('n = 2〜' + NMAX08 + '：選んでかけると 1 + p^n·X^n + X^(2n)、選ばないときの係数 = 分け方の種類ごとの和', okG);
  check('畳み込みの付値：v_p([X^n]g^n) ≥ いちばん割れない分け方の付値（n = 2〜6、p = 5 で確認）', [2, 3, 4, 5, 6].every((n) => bigVal(coefOf(plainPower(5, n), n), 5) >= Math.min(...splitList(5, n).map((s) => bigVal(s.ways * s.each, 5)))));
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
// ---- 正確な整数の道具（BigInt）。付値 v_p(n) = n が p で割り切れる回数
function bigAbs(a) { return a < 0n ? -a : a; }
function bigGcd(a, b) { a = bigAbs(a); b = bigAbs(b); while (b) { let r = a % b; a = b; b = r; } return a; }
function bigVal(n, p) { n = bigAbs(BigInt(n)); p = BigInt(p); if (n === 0n) return Infinity; let v = 0; while (n % p === 0n) { n /= p; v++; } return v; }
function bigFact(n) { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; }
function bigLog(n) {                   // 大きな BigInt の自然対数（上の 15 桁だけを使う）
  let s = bigAbs(n).toString(); if (s === '0') return -Infinity;
  let head = s.slice(0, 15); return Math.log(Number(head)) + (s.length - head.length) * Math.LN10;
}
function modPow(b, e, m) { b = BigInt(b) % BigInt(m); e = BigInt(e); m = BigInt(m); let r = 1n; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
function digitsBase(n, q) { let out = [], b = BigInt(q); n = bigAbs(n); while (n > 0n) { out.push(Number(n % b)); n /= b; } return out; }   // 下の桁から
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
