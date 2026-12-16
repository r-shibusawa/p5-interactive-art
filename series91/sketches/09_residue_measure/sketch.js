// ============================================
// 09 足を縮めると mod p だけが残る ─ 【主張】の枠組みの中の、値が決まる例（説明は【読み】）
// 足の距離を a にした整数行列では、p での測り方は P_a = a·log Σ_i p^(−a_i / a)（a_i = 単因子が p で割れる回数）。
// a を 0 に近づけると、p で割れる単因子（a_i > 0）の項は急に消えて、P_a / a → log(p を法としたランク)。これが J。
// 例：diag(1, p) では H / a = log 2 だが J = log 1 = 0。p で割れる部分は「見えなく」なる。
// プレプリント（拡張リーマン予想の原稿）では、この極限で J を作ると述べられている（Eto の解説による読み方）
// マウスを左右 / ← → 足の距離 a　1〜4 例を選ぶ　P 素数を変える　S 画像を保存
// ============================================

const PL09 = [2, 3, 5];                  // ★ 素数
const PRESETS09 = [[1, 3], [1, 1, 3, 9], [1, 2, 6, 12], [3, 3]];   // ★ 例（単因子）。最後は「p を法として 0 になる」行列
const AMAX09 = 2;                        // ★ a の上限
let divs09 = [], aCur09 = 1, selP09 = 1, preset09 = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  divs09 = PRESETS09[0].map((v) => BigInt(v));
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function ratio09(exps, p, a) { return measP(exps, p, a) / a; }          // P_a / a = log Σ p^(−a_i / a)
function unitCount09(exps) { return exps.filter((e) => e === 0).length; }   // p を法としたランク = p で割れない単因子の数

function draw() {
  paperBg();
  let p = PL09[selP09], ex = pAdicExps(divs09, p), r = ex.length, ru = unitCount09(ex);
  hudTitle('足を縮めると、p を法としたランクだけが残る', 'マウスを左右 / ← → 足の距離 a　1〜4 例を選ぶ　P 素数を変える　S 画像を保存', '【主張】 【読み】');
  let g = { x: 90, y: 140, w: 640, h: 400, x0: 0, x1: AMAX09, y0: Math.min(-0.5, Math.log(Math.max(ru, 0.4)) - 0.4), y1: Math.log(r) + 0.3 };
  if (mouseIsPressed && inBox(mouseX, mouseY, g.x, g.y, g.w, g.h)) aCur09 = clampv(((mouseX - g.x) / g.w) * AMAX09, 0.02, AMAX09);
  plotAxes(g, '足の距離 a', 'P_a / a（自然対数）', [0, 0.5, 1, 1.5, 2], [0, +Math.log(r).toFixed(2)]);
  stroke(...INK); strokeWeight(1.5); drawingContext.setLineDash([6, 5]); line(g.x, gY(g, Math.log(r)), g.x + g.w, gY(g, Math.log(r)));
  if (ru > 0) { stroke(...REDC); line(g.x, gY(g, Math.log(ru)), g.x + g.w, gY(g, Math.log(ru))); }
  drawingContext.setLineDash([]);
  let pts = []; for (let k = 1; k <= 300; k++) { let a = (k / 300) * AMAX09, v = ratio09(ex, p, a); if (v >= g.y0) pts.push([gX(g, a), gY(g, v)]); }
  stroke(...GREENC); strokeWeight(3); polyline(pts);
  let vc = ratio09(ex, p, aCur09);
  stroke(...GOLDC); strokeWeight(1.5); line(gX(g, aCur09), g.y, gX(g, aCur09), g.y + g.h);
  if (vc >= g.y0) { noStroke(); fill(...GOLDC); circle(gX(g, aCur09), gY(g, vc), 12); }
  note('H / a = log r = ' + fmtN(Math.log(r), 4), g.x + g.w - 210, gY(g, Math.log(r)) - 8, INK, 13);
  if (ru > 0) note('J = log(p を法としたランク) = ' + fmtN(Math.log(ru), 4), g.x + g.w - 300, gY(g, Math.log(ru)) + 18, REDC, 13);
  // 右：数字
  let px = 780;
  panelBox(px, 112, 470, 250);
  note('単因子：' + divs09.map(bStr).join(' | ') + '　　p = ' + p, px + 16, 140, INK, 16);
  note('a_i = (' + ex.join(', ') + ')　ランク r = ' + r + '、p を法としたランク = ' + ru, px + 16, 166, pcol(selP09), 15);
  note('a = ' + fmtN(aCur09, 3), px + 16, 200, GOLDC, 18);
  note('P_a = a·log Σ p^(−a_i / a) = ' + fmtN(measP(ex, p, aCur09), 4), px + 16, 228, GREENC, 15);
  note('P_a / a = ' + fmtN(vc, 4), px + 16, 254, GREENC, 15);
  note('H = a·log r = ' + fmtN(measH(r, aCur09), 4), px + 16, 280, INK, 15);
  note(ru > 0 ? 'a → 0 の行き先：J = ' + fmtN(Math.log(ru), 4) : 'a → 0 で −∞（p を法として 0 の行列。J は考えない）', px + 16, 314, REDC, 15);
  note('いつも J ≤ P_a / a ≤ H / a', px + 16, 342, DIMC, 14);
  // 項ごとの重み
  panelBox(px, 380, 470, 180);
  note('項ごとの重み p^(−a_i / a)（a を小さくすると、a_i > 0 の項が消える）', px + 16, 404, INK, 13);
  for (let i = 0; i < r; i++) {
    let w = Math.pow(p, -ex[i] / aCur09), y = 420 + i * 32;
    note('d = ' + bStr(divs09[i]), px + 16, y + 18, INK, 13);
    noStroke(); fill(...LINEC); rect(px + 110, y + 4, 260, 18, 3); fill(...(ex[i] === 0 ? REDC : GREENC)); rect(px + 110, y + 4, 260 * w, 18, 3);
    note(w < 1e-4 && w > 0 ? w.toExponential(1) : fmtN(w, 4), px + 380, y + 18, DIMC, 13);
  }
  panelBox(30, 640, 1220, 124);
  note('a = 1 のときが 07 の P。a を小さくする（足を近づける）と、p で割れる単因子の重み p^(−a_i / a) は 0 に近づき、赤い項（p で割れない単因子）だけが残る。', 46, 668, INK, 14);
  note('残るのは「p を法として見た行列」のランク（06）。つまり J は、余りの世界 F_p の上の値段になる。diag(1, p) では J = 0 < H = log 2。', 46, 694, INK, 14);
  note('プレプリントによれば、J は一般のテンソルにもこの極限で定義され、J ≤ P ≤ H が成り立つと主張されている（査読前。値が計算できるのは標準形で決まる場合だけ）。', 46, 720, REDC, 14);
  note('証明の中での J の役割（補助の素数 q での「消えていないこと」の確認）はシリーズ 92 で。ここでの説明は Eto の解説による読み方', 46, 744, GOLDC, 14);
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) aCur09 = clampv(aCur09 + 0.02, 0.02, AMAX09);
  else if (key === LEFT_ARROW) aCur09 = clampv(aCur09 - 0.02, 0.02, AMAX09);
  else if (key >= '1' && key <= '4' && key.length === 1) { preset09 = Number(key) - 1; divs09 = PRESETS09[preset09].map((v) => BigInt(v)); }
  else if (key === 'p' || key === 'P') selP09 = (selP09 + 1) % PL09.length;
  else if (key === 's' || key === 'S') saveCanvas('residue_measure', 'png');
  return false;
}

// やってみよう
// 1. 例 1（1 | 3、p = 3）で a を 1 から 0.1 まで動かそう。P_a / a はどこへ向かう？
// 2. 例 2（1 | 1 | 3 | 9）では、行き先は log 2。9 の項と 3 の項、先に消えるのはどちら？
// 3. P で素数を 2 に変えると、例 2 の曲線は平らになる。なぜ？
// 4. 例 4（3 | 3、p = 3）は、3 を法とするとゼロ行列。曲線はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(91); let okLim = true, okMono = true, okMonoP = true, okBounds = true, okRank = true, cases = 0, strict = 0;
  for (let t = 0; t < 40; t++) {
    let n = 2 + rndInt(4), d = [], cur = 1; for (let i = 0; i < n; i++) { d.push(cur); cur *= [1, 2, 3, 5, 6][rndInt(5)]; }
    let m = plantedMatrix(n, d, 8), dv = snfRun(m).divs;
    for (let p of PL09) {
      let ex = pAdicExps(dv, p), ru = rankModP(m, BigInt(p)); cases++;
      if (ru !== unitCount09(ex)) okRank = false;
      if (!near(ratio09(ex, p, 1e-3), Math.log(ru), 1e-2)) okLim = false;
      let prev = -Infinity, prevP = -Infinity;
      for (let a = 0.02; a <= AMAX09 + 1e-9; a += 0.02) {
        let v = ratio09(ex, p, a), pa = measP(ex, p, a);
        if (v < prev - 1e-12) okMono = false; if (pa < prevP - 1e-12) okMonoP = false;
        if (v < Math.log(ru) - 1e-12 || v > Math.log(n) + 1e-12) okBounds = false;
        prev = v; prevP = pa;
      }
      if (ru < n) strict++;
    }
  }
  check('種つきの行列 40 個 × 素数 3 個：P_a / a（a = 0.001）= log(p を法としたランク)（誤差 0.01 以内。ランクが下がる場合 ' + strict + ' 回）', okLim && cases === 120 && strict > 40);
  check('p を法としたランク（消去法）= p で割れない単因子の個数', okRank);
  check('P_a / a は a について増える（a = 0.02〜2 を 0.02 きざみ）。P_a も増える', okMono && okMonoP);
  check('いつも J ≤ P_a / a ≤ log r', okBounds);
  let e1 = [0, 1];
  check('diag(1, p)（p = 3）：a = 1 で P = log(1 + 1/3)、a → 0 で J = 0、H / a = log 2', near(measP(e1, 3, 1), Math.log(4 / 3), 1e-12) && near(ratio09(e1, 3, 1e-3), 0, 1e-9) && near(measH(2, 1), Math.log(2), 1e-12));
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
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 34); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let q of pts) vertex(q[0], q[1]); endShape();
}
function legendRows(x, y, items) {     // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { stroke(...c); strokeWeight(3); line(x, y, x + 18, y); noStroke(); fill(...INK); text(s, x + 26, y); y += 20; }
  textAlign(LEFT, BASELINE);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? GREENC : REDC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
