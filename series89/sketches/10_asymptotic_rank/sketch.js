// ============================================
// 10 たくさんのコピー 【古典】（1 行だけ【主張】）
// テンソル T を n 個テンソル積すると、ランクは「1 個あたり何倍」のペースで増えるか。
// 行列ならランクはぴったり掛け算（04）。3 方向のテンソルでは「掛け算以下」になることしか言えず、得をすることがある。
// 行列の掛け算 ⟨2,2,2⟩ を k 個積むと ⟨2^k,2^k,2^k⟩。ランクは 4^k 以上（切り口）、7^k 以下（シュトラッセン）。
// ランクが n^ω のペースで増えるときの ω を「行列乗算の指数」という。2 ≤ ω ≤ log₂ 7。この上界は少しずつ下げられてきた。
// ↑ ↓ コピーの数 k　マウスを右のグラフに乗せる 年と値を読む
// ============================================

const HIST10 = [[1969, Math.log2(7), 'シュトラッセン（1969）'], [1990, 2.376, 'コッパースミス–ウィノグラード（1990）'], [2024, 2.3714, '2024 年に広く認められていた上界']];   // 上界の歴史（年、値、名前）
const CLAIM10 = 9 / 4;                   // 【主張】2026 年 11 月の原稿が主張する値（査読前）
let k10 = 3, exact10 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  exact10 = [flatRanks(tMatMul(2))[0], flatRanks(tMatMul(4))[0]];   // 実際に平坦化して数えた下界（k = 1, 2）
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function kronTerms(P, Q) {               // 2 つの分解のテンソル積：部品どうしを全部の組で掛ける（個数は掛け算）
  let o = []; for (let p of P) for (let q of Q) o.push([0, 1, 2].map((a) => { let v = []; for (let x of p[a]) for (let y of q[a]) v.push(x * y); return v; }));
  return o;
}
function regroup(T, n) {                 // ⟨n,n,n⟩ ⊗ ⟨n,n,n⟩ の添字 ((i1,j1),(i2,j2)) を ((i1,i2),(j1,j2)) に並べかえる → ⟨n²,n²,n²⟩ とくらべられる
  let m = n * n, f = (v) => { let r = Math.floor(v / m), c = v % m, r1 = Math.floor(r / n), r2 = r % n, c1 = Math.floor(c / n), c2 = c % n; return (r1 * n + c1) * m + (r2 * n + c2); };
  return tNew(T.sh, (ix) => T.d[tPos(T.sh, ix.map(f))]);
}
function stairValue(year) { let v = null; for (let h of HIST10) if (year >= h[0]) v = h[1]; return v; }   // その年までに知られていた上界

function draw() {
  paperBg();
  hudTitle('たくさんのコピー：1 個あたりのランクの増え方と指数 ω', '↑ ↓ コピーの数 k　マウスを右のグラフに乗せる 年と値を読む', '【古典】+【主張】1 行');
  // 左：ランクの上界と下界
  let g = { x: 90, y: 150, w: 470, h: 330, x0: 0, x1: 8, y0: 0, y1: 24 };
  panelBox(30, 100, 580, 640);
  plotAxes(g, 'コピーの数 k（行列の大きさ n = 2^k）', '⟨2,2,2⟩ を k 個積んだテンソルのランク（log₂ の目もり）', [0, 2, 4, 6, 8], [0, 6, 12, 18, 24], null, (v) => '2^' + v);
  let lo = [], up = [], nv = []; for (let k = 0; k <= 8; k++) { lo.push([gX(g, k), gY(g, 2 * k)]); up.push([gX(g, k), gY(g, k * Math.log2(7))]); nv.push([gX(g, k), gY(g, 3 * k)]); }
  noStroke(); fill(22, 130, 132, 36); beginShape(); for (let p of lo) vertex(p[0], p[1]); for (let s = 8; s >= 0; s--) vertex(up[s][0], up[s][1]); endShape(CLOSE);
  stroke(...DIMC); strokeWeight(1.5); polyline(nv); stroke(...VERM); strokeWeight(2.5); polyline(up); stroke(...TEAL); polyline(lo);
  stroke(...INK); strokeWeight(1); line(gX(g, k10), g.y, gX(g, k10), g.y + g.h);
  note('n³（ふつうの計算）', g.x + 262, gY(g, 21) - 12, DIMC, 12); note('上界 7^k', g.x + 380, gY(g, 16.2) + 4, VERM, 13); note('下界 4^k', g.x + 380, gY(g, 11) + 4, TEAL, 13);
  let n = 1 << k10;
  note('k = ' + k10 + '：⟨' + n + ',' + n + ',' + n + '⟩　　' + 4 ** k10 + ' ≤ ランク ≤ ' + 7 ** k10, 50, 560, INK, 16);
  note('1 個あたり：' + fmtN(Math.log2(4), 3) + ' ≤ (log₂ ランク) / k ≤ ' + fmtN(Math.log2(7), 3) + '（2 を底とする log）', 50, 588, INK, 14);
  note('下界 4^k は切り口のランク。k = 1, 2 は実際に平坦化して数えた：' + exact10[0] + '、' + exact10[1], 50, 620, TEAL, 13);
  note('上界 7^k は、7 個の分解どうしを掛けた 7^k 個の部品', 50, 644, VERM, 13);
  note('（k = 2 の 49 個は、和が一致することを確認ずみ）', 50, 664, VERM, 13);
  note('本当のランクは帯の中。k = 1 では 7（09）。大きな k で正確な値を決めるのはむずかしい。', 50, 696, DIMC, 13);
  note('行列（2 方向）では上界と下界が一致するので、帯は線になる（04）。', 50, 718, DIMC, 13);
  // 右：ω の上界の歴史
  let px = 660, h = { x: px + 50, y: 150, w: 500, h: 300, x0: 1960, x1: 2030, y0: 1.9, y1: 3.05 };
  panelBox(px - 20, 100, 610, 640);
  plotAxes(h, '年', '行列乗算の指数 ω の上界', [1960, 1980, 2000, 2020], [2, 2.25, 2.5, 2.75, 3]);
  stroke(...TEAL); strokeWeight(2); drawingContext.setLineDash([6, 6]); line(h.x, gY(h, 2), h.x + h.w, gY(h, 2)); drawingContext.setLineDash([]);
  let st = [[gX(h, 1960), gY(h, 3)]]; let prev = 3;
  for (let e of HIST10) { st.push([gX(h, e[0]), gY(h, prev)]); st.push([gX(h, e[0]), gY(h, e[1])]); prev = e[1]; }
  st.push([gX(h, 2030), gY(h, prev)]); stroke(...VERM); strokeWeight(2.5); polyline(st);
  for (let e of HIST10) { noStroke(); fill(...VERM); circle(gX(h, e[0]), gY(h, e[1]), 9); }
  note('下界 ω ≥ 2（答えの n² 個の数は書かないといけない）', h.x + 10, gY(h, 2) + 18, TEAL, 12); note('定義どおりの計算：3', h.x + 80, gY(h, 3) + 18, DIMC, 12);
  if (mouseX > h.x && mouseX < h.x + h.w && mouseY > h.y && mouseY < h.y + h.h) {
    let yr = Math.round(h.x0 + ((mouseX - h.x) / h.w) * (h.x1 - h.x0)), v = stairValue(yr);
    stroke(...INK); strokeWeight(1); line(mouseX, h.y, mouseX, h.y + h.h); note(yr + ' 年：' + (v === null ? '3（定義どおり）' : '上界 ' + fmtN(v, 4)), Math.min(mouseX + 8, h.x + h.w - 170), h.y + 18, INK, 13);
  }
  let ty = 520; for (let e = 0; e < HIST10.length; e++) note('・' + HIST10[e][2] + '：ω ' + (e === 2 ? '< ' : e === 0 ? '≤ log₂ 7 = ' : '< ') + fmtN(HIST10[e][1], e === 2 ? 4 : 3), px, ty + e * 26, INK, 14);
  note('ω の定義：n × n の掛け算のランクが、n が大きいとき n^ω のペースで増える。', px, ty + 90, DIMC, 13);
  note('小さな部品の工夫（7 回）を何重にも積んで、少しずつ下げてきた。', px, ty + 112, DIMC, 13);
  noStroke(); fill(214, 69, 40, 26); rect(px - 8, ty + 138, 586, 56, 4);
  note('【主張】2026 年 11 月に公開された原稿は ω = 9/4 = ' + fmtN(CLAIM10, 2) + ' と主張している。', px, ty + 162, VERM, 14);
  note('査読前で、専門家の評価は定まっていない。グラフには入れていない。', px, ty + 184, VERM, 13);
  drawSelfTest();
}
function keyPressed() {
  if (key === UP_ARROW) k10 = Math.min(8, k10 + 1);
  else if (key === DOWN_ARROW) k10 = Math.max(1, k10 - 1);
  return false;
}

// やってみよう
// 1. ↑ で k を増やそう。上界 7^k と下界 4^k の差（色の帯）は、どんどん広がる
// 2. 「1 個あたり」に直すと、帯の幅は 2 〜 2.807 のまま。この数が ω の範囲
// 3. 右のグラフにマウスを乗せて、上界が下がった年を読もう。1969 年から 1990 年で、どれだけ下がった？
// 4. もし ω = 2 なら、行列の掛け算は「答えを書くだけ」とほぼ同じ手間でできることになる。それは本当だと思う？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let T2 = tMatMul(2), TT = tKron(T2, T2), T4 = tMatMul(4);
  check('⟨2,2,2⟩ ⊗ ⟨2,2,2⟩ は、添字を並べかえると ⟨4,4,4⟩ と成分がすべて一致（4096 個）', tEq(regroup(TT, 2), T4) && TT.d.length === 4096);
  check('切り口のランク：k = 1 で 4、k = 2 で 16 = 4²（実際に 16 × 256 の行列を消去）', flatRanks(T2).join() === '4,4,4' && flatRanks(TT).join() === '16,16,16');
  let terms = kronTerms(strassenTerms(), strassenTerms());
  check('7 個の分解どうしの積は 49 個の部品で、和が ⟨2,2,2⟩ ⊗ ⟨2,2,2⟩ に一致 → ランク ≤ 7²', terms.length === 49 && tEq(tFromTerms([16, 16, 16], terms), TT));
  seedRng(1010); let ok = true;
  for (let r = 1; r <= 3; r++) { let A = matOfRank(3, 3, r, 2); if (rankExact(kronMat(A, A)) !== r * r || rankExact(kronMat(kronMat(A, A), A)) !== r ** 3) ok = false; }
  check('行列ではぴったり掛け算：rank(A ⊗ A) = r²、rank(A ⊗ A ⊗ A) = r³（r = 1, 2, 3）', ok);
  check('1 個あたりの指数：log₂ 4 = 2、log₂ 7 = 2.807…、4^k ≤ 7^k ≤ 8^k（k = 1〜8）', near(Math.log2(4), 2, 1e-12) && near(Math.log2(7), 2.8074, 1e-4) && [1, 2, 3, 4, 5, 6, 7, 8].every((k) => 4 ** k <= 7 ** k && 7 ** k <= 8 ** k));
  check('階段のデータ：年が進むと上界は下がり、どれも 2 より大きく 3 より小さい（1969 年より前は値なし）', HIST10.every((e, q) => e[1] > 2 && e[1] < 3 && (q === 0 || (e[0] > HIST10[q - 1][0] && e[1] < HIST10[q - 1][1]))) && stairValue(1968) === null && stairValue(2000) === 2.376);
  reportSelfTest();
}

// ==================================================
// ここから下は「テンソルの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（方眼紙：紺のインク、朱色と青緑のしるし）
const PAPERC = [246, 244, 236];          // 背景（方眼紙）
const INK = [24, 40, 72];                // 文字（紺）
const VERM = [214, 69, 40], TEAL = [22, 130, 132], OKC = [30, 126, 88], BADC = [196, 52, 40];
const DIMC = [104, 114, 132], PANEL = [255, 254, 250], LINEC = [203, 212, 222], GOLD = [198, 148, 30], PLUM = [126, 74, 150];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function paperBg() {                     // 方眼紙の背景（20 px ごとの細い線、100 px ごとに少し濃く）
  background(...PAPERC); strokeWeight(1);
  for (let x = 0; x < width; x += 20) { stroke(203, 212, 222, x % 100 === 0 ? 150 : 70); line(x, 0, x, height); }
  for (let y = 0; y < height; y += 20) { stroke(203, 212, 222, y % 100 === 0 ? 150 : 70); line(0, y, width, y); }
}
function hudTitle(t, sub, tier) {       // 左上の見出し・確かさの段階（【古典】など）・操作の説明
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  let tw = textWidth(t); fill(...TEAL); textSize(15); text(tier || '【古典】', 30 + tw + 14, 37);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); textAlign(LEFT, BASELINE); }
function drawMat(M, x, y, cell, opt) {  // 行列を方眼に描く。opt = { col: 色, hi: (i, j) → 色か null, nums: 数字を書くか }
  opt = opt || {}; let R = M.length, C = R ? M[0].length : 0, col = opt.col || TEAL;
  let big = 1; for (let r of M) for (let v of r) big = Math.max(big, Math.abs(Number(v)));
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    let v = Number(M[i][j]), h = opt.hi ? opt.hi(i, j) : null;
    stroke(...LINEC); strokeWeight(1);
    if (h) fill(...h); else if (v !== 0) fill(col[0], col[1], col[2], 40 + 150 * Math.min(1, Math.abs(v) / big)); else fill(...PANEL);
    rect(x + j * cell, y + i * cell, cell, cell);
    if (opt.nums !== false && cell >= 18) { noStroke(); fill(...INK); textSize(Math.min(15, cell * 0.5)); textAlign(CENTER, CENTER); text(String(M[i][j]), x + j * cell + cell / 2, y + i * cell + cell / 2 + 1); }
  }
  textAlign(LEFT, BASELINE);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ数の表をくり返せる）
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
function rndSmall(a) { return rndInt(2 * a + 1) - a; }          // −a 〜 a の整数
function rndMat(R, C, a) { let M = []; for (let i = 0; i < R; i++) { M.push([]); for (let j = 0; j < C; j++) M[i].push(rndSmall(a)); } return M; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 整数の行列の正確な計算（BigInt。分数を出さない消去法）
function toBig(M) { return M.map((r) => r.map((v) => BigInt(v))); }
function rankExact(M0) {               // ランク = 消去法で残る段の数。割り算は必ず割り切れるので、誤差はゼロ
  let M = toBig(M0), R = M.length, C = R ? M[0].length : 0, rk = 0, prev = 1n;
  for (let c = 0; c < C && rk < R; c++) {
    let p = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) continue;
    let tmp = M[rk]; M[rk] = M[p]; M[p] = tmp;
    let piv = M[rk][c];
    for (let i = rk + 1; i < R; i++) { let f = M[i][c]; for (let j = c + 1; j < C; j++) M[i][j] = (M[i][j] * piv - f * M[rk][j]) / prev; M[i][c] = 0n; }
    prev = piv; rk++;
  }
  return rk;
}
function detBig(M0) {                  // 正方行列の行列式（BigInt）
  let M = toBig(M0), n = M.length, prev = 1n, sign = 1n;
  for (let c = 0; c < n; c++) {
    let p = -1; for (let i = c; i < n; i++) if (M[i][c] !== 0n) { p = i; break; }
    if (p < 0) return 0n;
    if (p !== c) { let tmp = M[c]; M[c] = M[p]; M[p] = tmp; sign = -sign; }
    let piv = M[c][c];
    for (let i = c + 1; i < n; i++) { let f = M[i][c]; for (let j = c + 1; j < n; j++) M[i][j] = (M[i][j] * piv - f * M[c][j]) / prev; M[i][c] = 0n; }
    prev = piv;
  }
  return sign * M[n - 1][n - 1];
}
function rankModP(M0, p) {             // p で割った余りの世界（有限体 F_p）でのランク。p は小さい素数
  let M = M0.map((r) => r.map((v) => ((Number(v) % p) + p) % p)), R = M.length, C = R ? M[0].length : 0, rk = 0;
  for (let c = 0; c < C && rk < R; c++) {
    let q = -1; for (let i = rk; i < R; i++) if (M[i][c] !== 0) { q = i; break; }
    if (q < 0) continue;
    let tmp = M[rk]; M[rk] = M[q]; M[q] = tmp;
    let inv = 1, b = M[rk][c], e = p - 2; while (e > 0) { if (e & 1) inv = (inv * b) % p; b = (b * b) % p; e >>= 1; }   // フェルマーの小定理で逆数
    for (let i = rk + 1; i < R; i++) { let f = (M[i][c] * inv) % p; if (f) for (let j = c; j < C; j++) M[i][j] = (((M[i][j] - f * M[rk][j]) % p) + p) % p; }
    rk++;
  }
  return rk;
}
function matMul(A, B) { let R = A.length, C = B[0].length, K = B.length, o = []; for (let i = 0; i < R; i++) { o.push([]); for (let j = 0; j < C; j++) { let s = 0; for (let k = 0; k < K; k++) s += A[i][k] * B[k][j]; o[i].push(s); } } return o; }
function matEq(A, B) { if (A.length !== B.length) return false; for (let i = 0; i < A.length; i++) { if (A[i].length !== B[i].length) return false; for (let j = 0; j < A[i].length; j++) if (A[i][j] !== B[i][j]) return false; } return true; }
function identMat(n) { let M = []; for (let i = 0; i < n; i++) { M.push([]); for (let j = 0; j < n; j++) M[i].push(i === j ? 1 : 0); } return M; }
function dirSumMat(A, B) {             // 直和 A ⊕ B：ななめに並べる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra + rb; i++) { o.push([]); for (let j = 0; j < ca + cb; j++) o[i].push(i < ra && j < ca ? A[i][j] : i >= ra && j >= ca ? B[i - ra][j - ca] : 0); }
  return o;
}
function kronMat(A, B) {               // クロネッカー積 A ⊗ B：A の各成分を「その数 × B」のブロックに置きかえる
  let ra = A.length, ca = A[0].length, rb = B.length, cb = B[0].length, o = [];
  for (let i = 0; i < ra * rb; i++) { o.push([]); for (let j = 0; j < ca * cb; j++) o[i].push(A[Math.floor(i / rb)][Math.floor(j / cb)] * B[i % rb][j % cb]); }
  return o;
}
function matOfRank(R, C, r, a) {       // ランクがちょうど r の R × C 整数行列（乱数で作り、ランクを確かめて、ちがえば作り直す）
  for (let tries = 0; tries < 200; tries++) { let M = r === 0 ? rndMat(R, C, 0) : matMul(rndMat(R, r, a), rndMat(r, C, a)); if (rankExact(M) === r) return M; }
  let M = rndMat(R, C, 0); for (let i = 0; i < r; i++) M[i][i] = 1; return M;
}
function invertibleMat(n, a) {         // 行列式が 0 でない n × n 整数行列
  for (let tries = 0; tries < 200; tries++) { let M = rndMat(n, n, a); if (detBig(M) !== 0n) return M; }
  return identMat(n);
}
// ---- テンソル = 形（各足の大きさ）と、数を 1 列に並べたもの。T = { sh: [d0, d1, …], d: [...] }
function tNew(sh, fn) {                // fn(添字の配列) → 成分
  let n = 1; for (let s of sh) n *= s;
  let T = { sh: sh.slice(), d: new Array(n).fill(0) };
  if (fn) for (let k = 0; k < n; k++) T.d[k] = fn(tIdx(sh, k));
  return T;
}
function tIdx(sh, k) { let o = new Array(sh.length); for (let a = sh.length - 1; a >= 0; a--) { o[a] = k % sh[a]; k = Math.floor(k / sh[a]); } return o; }   // 通し番号 → 添字
function tPos(sh, ix) { let k = 0; for (let a = 0; a < sh.length; a++) k = k * sh[a] + ix[a]; return k; }                                             // 添字 → 通し番号
function tEq(A, B) { if (A.sh.join() !== B.sh.join()) return false; for (let k = 0; k < A.d.length; k++) if (A.d[k] !== B.d[k]) return false; return true; }
function tFlatten(T, rowLegs) {        // 平坦化：rowLegs の足を行の番号に、残りの足を列の番号にまとめて、行列とみなす
  let n = T.sh.length, colLegs = []; for (let a = 0; a < n; a++) if (rowLegs.indexOf(a) < 0) colLegs.push(a);
  let R = 1, C = 1; for (let a of rowLegs) R *= T.sh[a]; for (let a of colLegs) C *= T.sh[a];
  let M = []; for (let i = 0; i < R; i++) M.push(new Array(C).fill(0));
  for (let k = 0; k < T.d.length; k++) {
    let ix = tIdx(T.sh, k), r = 0, c = 0;
    for (let a of rowLegs) r = r * T.sh[a] + ix[a];
    for (let a of colLegs) c = c * T.sh[a] + ix[a];
    M[r][c] = T.d[k];
  }
  return M;
}
function flatRanks(T) { let o = []; for (let a = 0; a < T.sh.length; a++) o.push(rankExact(tFlatten(T, [a]))); return o; }   // 足を 1 本だけ切りはなす切り口のランク
function tApplyLeg(T, a, M) {          // 足 a に行列 M（新しい大きさ × 古い大きさ）をかける
  let sh = T.sh.slice(); sh[a] = M.length;
  return tNew(sh, (ix) => { let s = 0, jx = ix.slice(); for (let j = 0; j < T.sh[a]; j++) { jx[a] = j; s += M[ix[a]][j] * T.d[tPos(T.sh, jx)]; } return s; });
}
function tKron(A, B) {                 // テンソル積：足ごとに添字を組にする（足 a の大きさは掛け算）
  let sh = A.sh.map((s, a) => s * B.sh[a]);
  return tNew(sh, (ix) => A.d[tPos(A.sh, ix.map((v, a) => Math.floor(v / B.sh[a])))] * B.d[tPos(B.sh, ix.map((v, a) => v % B.sh[a]))]);
}
function tSum(A, B) {                  // 直和：足ごとに添字の範囲を並べる（足 a の大きさは足し算）
  let sh = A.sh.map((s, a) => s + B.sh[a]);
  return tNew(sh, (ix) => ix.every((v, a) => v < A.sh[a]) ? A.d[tPos(A.sh, ix)] : ix.every((v, a) => v >= A.sh[a]) ? B.d[tPos(B.sh, ix.map((v, a) => v - A.sh[a]))] : 0);
}
function tFromTerms(sh, terms) {       // ランク 1 の部品 a ⊗ b ⊗ c の和。terms = [[a, b, c], …]
  return tNew(sh, (ix) => { let s = 0; for (let t of terms) { let p = 1; for (let a = 0; a < sh.length; a++) p *= t[a][ix[a]]; s += p; } return s; });
}
function tShared(N) { return tNew([N, N, N], (ix) => (ix[0] === ix[1] && ix[1] === ix[2] ? 1 : 0)); }    // D(N)：3 本の足が同じ添字を共有
function tWire(N) { return tNew([N, N, 1], (ix) => (ix[0] === ix[1] ? 1 : 0)); }                          // ワイヤー：足 0 と足 1 が添字を共有（足 2 は何も持たない）
function tWireOn(N, a, b) {              // 足 a と足 b をつなぐワイヤー（残りの足は大きさ 1）
  return tNew([0, 1, 2].map((l) => (l === a || l === b ? N : 1)), (ix) => (ix[a] === ix[b] ? 1 : 0));
}
function tWTensor() { return tNew([2, 2, 2], (ix) => (ix[0] + ix[1] + ix[2] === 1 ? 1 : 0)); }            // W テンソル
function tMatMul(n) {                  // 行列の掛け算のテンソル ⟨n,n,n⟩：成分 (a_ij, b_jk, c_ki) だけが 1
  return tNew([n * n, n * n, n * n], (ix) => {
    let i = Math.floor(ix[0] / n), j = ix[0] % n, j2 = Math.floor(ix[1] / n), k = ix[1] % n, k2 = Math.floor(ix[2] / n), i2 = ix[2] % n;
    return i === i2 && j === j2 && k === k2 ? 1 : 0;
  });
}
// ---- シュトラッセンの 7 回（2 × 2）。成分の順番は 11, 12, 21, 22。STR_U[r]・STR_V[r] = r 番目の掛け算の左と右、STR_W[r] = その積を C のどこに足すか
const STR_U = [[1, 0, 0, 1], [0, 0, 1, 1], [1, 0, 0, 0], [0, 0, 0, 1], [1, 1, 0, 0], [-1, 0, 1, 0], [0, 1, 0, -1]];
const STR_V = [[1, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, -1], [-1, 0, 1, 0], [0, 0, 0, 1], [1, 1, 0, 0], [0, 0, 1, 1]];
const STR_W = [[1, 0, 0, 1], [0, 0, 1, -1], [0, 1, 0, 1], [1, 0, 1, 0], [-1, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0]];
function strassenTerms() {             // ⟨2,2,2⟩ のランク 1 の部品 7 個（3 本目の足は c_ki の順なので、C の成分 ik を ki に入れかえる）
  return STR_U.map((u, r) => [u, STR_V[r], [STR_W[r][0], STR_W[r][2], STR_W[r][1], STR_W[r][3]]]);
}
function naiveTerms(n) {               // ふつうの計算：n³ 個の部品 a_ij ⊗ b_jk ⊗ c_ki
  let o = [], e = (p) => { let v = new Array(n * n).fill(0); v[p] = 1; return v; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) o.push([e(i * n + j), e(j * n + k), e(k * n + i)]);
  return o;
}
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt, xf, yf) {
  stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(xf ? xf(v) : +v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(yf ? yf(v) : +v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
