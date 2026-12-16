// ============================================
// 06 p を法としたランク ─ 【古典】
// ランク = 行列の「本当に独立な行の数」。整数行列の成分を p で割った余りに置きかえて（p を法として）数えると、ランクが下がることがある。
// 下がるのは、単因子を割る素数だけ：p を法としたランク = p で割れない単因子の個数。
// 素数を順に試して表にすると、行列に隠れている素数が見つかる
// ← → / クリック 素数を選ぶ　N 種つきの乱数で新しい行列　1〜3 例を選ぶ　S 画像を保存
// ============================================

const PL06 = [2, 3, 5, 7, 11, 13];       // ★ 試す素数
const PRESETS06 = [                      // ★ 例：単因子（この順に仕込む）
  [1, 2, 6, 30], [1, 1, 3, 9], [1, 5, 5, 35]];
let mat06 = null, res06 = null, ranks06 = [], selP06 = 0, seed06 = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  make06(PRESETS06[0], 606);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function make06(dlist, seed) {
  seedRng(seed); mat06 = plantedMatrix(dlist.length, dlist, 9);
  res06 = snfRun(mat06); ranks06 = PL06.map((p) => rankModP(mat06, BigInt(p)));
}
function residue06(v, p) { return Number(((v % BigInt(p)) + BigInt(p)) % BigInt(p)); }

function draw() {
  paperBg();
  hudTitle('p を法としたランク：どの素数で見ると、ランクが下がる？', '← → / クリック 素数を選ぶ　N 新しい行列　1〜3 例を選ぶ　S 画像を保存', '【古典】');
  let n = mat06.length, p = PL06[selP06], rq = res06.divs.length;
  note('整数行列 M（ふつうのランク ' + rq + '）', 56, 128, INK, 15);
  drawMatrix(mat06, 70, 146, 70, 52, { sz: 20 });
  note('p = ' + p + ' を法として見た M（余り。0 はうすく）', 456, 128, pcol(selP06), 15);
  drawMatrix(mat06.map((r) => r.map((v) => residue06(v, p))), 470, 146, 70, 52, { sz: 20, hi: (i, j) => (residue06(mat06[i][j], p) === 0 ? null : pcol(selP06)), ink: (i, j) => (residue06(mat06[i][j], p) === 0 ? LINEC : INK) });
  let ry = 146 + n * 52 + 40;
  note('p = ' + p + ' を法としたランク = ' + ranks06[selP06] + (ranks06[selP06] < rq ? '　← ' + (rq - ranks06[selP06]) + ' だけ下がる' : '　（下がらない）'), 456, ry, ranks06[selP06] < rq ? REDC : GREENC, 17);
  note('単因子（スミス標準形の対角）：' + res06.divs.map(bStr).join(' | '), 56, ry, INK, 17);
  note('このうち ' + p + ' で割れないもの：' + res06.divs.filter((d) => d % BigInt(p) !== 0n).length + ' 個', 56, ry + 28, pcol(selP06), 15);
  // 素数の表
  let tx = 860, ty = 112;
  panelBox(tx, ty, 390, 60 + PL06.length * 54);
  note('素数 p', tx + 20, ty + 30, DIMC, 14); note('p を法としたランク', tx + 110, ty + 30, DIMC, 14);
  PL06.forEach((q, k) => {
    let y = ty + 50 + k * 54, drop = ranks06[k] < rq;
    if (k === selP06) { noStroke(); fill(...GOLDC, 40); rect(tx + 8, y - 4, 374, 48, 6); }
    note(String(q), tx + 28, y + 28, pcol(k), 22);
    for (let i = 0; i < rq; i++) { stroke(...LINEC); strokeWeight(1); fill(...(i < ranks06[k] ? pcol(k) : PANEL)); rect(tx + 110 + i * 34, y + 6, 28, 28, 4); }
    note(ranks06[k] + ' / ' + rq + (drop ? '　下がる' : ''), tx + 120 + rq * 34, y + 27, drop ? REDC : DIMC, 15);
  });
  panelBox(30, 640, 1220, 124);
  note('p を法としたランク = p で割れない単因子の個数。だから、ランクが下がる素数 = いちばん大きい単因子を割る素数（有限個しかない）。', 46, 668, INK, 15);
  note('右の表で「下がる」素数をかけ合わせた数は、行列式を割る。でも行列式だけでは、ランクが何段下がるかは分からない（単因子が要る）。', 46, 694, INK, 15);
  note('ここでは、ランクは余りの世界（F_p：p で割った余りの足し算・かけ算）の消去法で数え、単因子は別にスミス標準形で求めて、くらべている。', 46, 720, GREENC, 15);
  note('この「p を法として残るランク」は、09 で出てくる J（log を取ったもの）のもとになる', 46, 746, DIMC, 14);
  drawSelfTest();
}
function randomDivs06() { let d = [], cur = 1, pool = [1, 1, 2, 3, 5, 7]; for (let i = 0; i < 4; i++) { cur *= pool[rndInt(pool.length)]; d.push(cur); } return d; }
function keyPressed() {
  if (key === RIGHT_ARROW) selP06 = (selP06 + 1) % PL06.length;
  else if (key === LEFT_ARROW) selP06 = (selP06 + PL06.length - 1) % PL06.length;
  else if (key >= '1' && key <= '3' && key.length === 1) make06(PRESETS06[Number(key) - 1], 606 + Number(key));
  else if (key === 'n' || key === 'N') { seedRng(700 + seed06); let d = randomDivs06(); make06(d, 800 + seed06++); }
  else if (key === 's' || key === 'S') saveCanvas('rank_mod_p', 'png');
  return false;
}
function mousePressed() { for (let k = 0; k < PL06.length; k++) if (inBox(mouseX, mouseY, 868, 158 + k * 54, 374, 48)) selP06 = k; }

// やってみよう
// 1. 例 1（単因子 1 | 2 | 6 | 30）で、p = 2, 3, 5 のランクを予想してから表を見よう
// 2. 例 2（1 | 1 | 3 | 9）では、3 を法としてランクが 2 段下がる。9 は 3 で 2 回割れるのに、なぜ 2 段？
// 3. N で新しい行列を出し、表だけを見て「いちばん大きい単因子を割る素数」を全部答えよう
// 4. ★ PL06 に 17 を足しても、新しく下がる素数は出ない？（例の単因子とくらべよう）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(91); let okEq = true, okDrop = true, okPlant = true, drops = 0, cases = 0;
  for (let t = 0; t < 40; t++) {
    let d = randomDivs06(), m = plantedMatrix(4, d, 9), r = snfRun(m), rq = rankQ(m), last = r.divs[r.divs.length - 1];
    if (r.divs.map(String).join() !== d.join()) okPlant = false;
    for (let p of PL06) {
      let rp = rankModP(m, BigInt(p)), expect = r.divs.filter((v) => v % BigInt(p) !== 0n).length; cases++;
      if (rp !== expect) okEq = false;
      if ((rp < rq) !== (last % BigInt(p) === 0n)) okDrop = false;
      if (rp < rq) drops++;
    }
  }
  check('種つきの行列 40 個 × 素数 6 個：p を法としたランク（消去法）= p で割れない単因子の個数（別に計算）', okEq && cases === 240);
  check('ランクが下がる ⇔ p がいちばん大きい単因子を割る（下がった回数 ' + drops + '）', okDrop && drops > 30 && drops < cases);
  check('仕込んだ単因子がスミス標準形で出てくる。ふつうのランクは 4', okPlant);
  let m2 = plantedMatrix(4, [1, 1, 3, 9], 9);
  check('単因子 1 | 1 | 3 | 9：3 を法としたランクは 2、2 を法としたランクは 4', rankModP(m2, 3n) === 2 && rankModP(m2, 2n) === 4);
  check('F_p の逆数：a·a^(−1) ≡ 1（p = 13 の全部の a）', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].every((a) => (BigInt(a) * modInv(BigInt(a), 13n)) % 13n === 1n));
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
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
