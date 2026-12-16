// ============================================
// 04 SL₂ は位相空間を動かす 【古典】
// 行列式が 1 の 2 × 2 行列 g（成分は F_p の数）の全体が SL₂(F_p)。g で位相空間の点 (a, b) を動かす：(a′, b′) = g·(a, b)。
// 行列式が 1 なので、2 点が作る「面積」a′·b − a·b′ は変わらない → X^a Z^b の掛け算の規則（02）がそのまま保たれる。
// だから 03 の「表現は 1 つ」より、g ごとに「つなぐ作用素」ω(g) があるはず：ω(g)·X^a Z^b·ω(g)⁻¹ = (定数)·X^a′ Z^b′。
// 生成元は T = [[1,0],[1,1]]（(a, b) → (a, a + b)：傾ける）と S = [[0,1],[−1,0]]（(a, b) → (b, −a)：90° 回す）。群の作用はシリーズ 23。
// T / S 生成元をかける　クリック 点を選ぶ　← → 素数 p　R 元に戻す　V 画像を保存
// ============================================

let pIdx04 = 1;                          // ★ 最初の素数（1 → p = 5）
let g04 = [1, 0, 0, 1], prev04 = [1, 0, 0, 1], word04 = '', anim04 = 1, sel04 = [1, 0], last04 = '';
const ANIM04 = 28;                       // ★ 動きにかけるフレーム数

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function act04(g, v, p) { return [fpMod(g[0] * v[0] + g[1] * v[1], p), fpMod(g[2] * v[0] + g[3] * v[1], p)]; }
function lineOf04(v, p) {                // 原点を通る直線の番号（傾き b/a。a = 0 なら p、原点は −1）
  if (v[0] === 0 && v[1] === 0) return -1; if (v[0] === 0) return p;
  return fpMod(v[1] * fpInv(v[0], p), p);
}
function conjPhase04(m, a, b, g, p) {    // m·X^a Z^b·m⁻¹ が (定数)·X^a′ Z^b′ になっているか → [定数の実部, 虚部, ずれ]（m はユニタリ）
  let w = act04(g, [a, b], p);
  return cxmScalarRatio(cxmMul(cxmMul(m, opHeis(a, b, p)), cxmAdj(m)), opHeis(w[0], w[1], p));
}
function geom04() { let p = PRIME_LIST[pIdx04], cell = Math.min(84, (height - 290) / p, 470 / p); return { p, cell, x0: 70, y0: 124 }; }
function cellXY04(v, g) { return [g.x0 + (v[0] + 0.5) * g.cell, g.y0 + (g.p - 1 - v[1] + 0.5) * g.cell]; }

function draw() {
  paperBg();
  let g = geom04(), p = g.p, cell = g.cell;
  hudTitle('SL₂ は位相空間を動かす', 'T 傾ける　S 90° 回す　クリック 点を選ぶ　← → 素数 p　R 元に戻す　V 保存', '【古典】行列式 1 の行列は「面積」を保つ → X^a Z^b の規則を保つ → つなぐ作用素 ω(g) がある');
  if (anim04 < 1) anim04 = Math.min(1, anim04 + 1 / ANIM04);
  let t = anim04 * anim04 * (3 - 2 * anim04);
  stroke(...LINEC); strokeWeight(1); noFill();
  for (let k = 0; k <= p; k++) { line(g.x0 + k * cell, g.y0, g.x0 + k * cell, g.y0 + p * cell); line(g.x0, g.y0 + k * cell, g.x0 + p * cell, g.y0 + k * cell); }
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {            // もとの点 (a, b) を、今いる場所に描く（色 = もとの直線）
    let from = cellXY04(act04(prev04, [a, b], p), g), to = cellXY04(act04(g04, [a, b], p), g), ln = lineOf04([a, b], p);
    let x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t, c = ln < 0 ? DIMC : phaseRGB((2 * Math.PI * ln) / (p + 1));
    noStroke(); fill(c[0], c[1], c[2], 230); circle(x, y, cell * (a === sel04[0] && b === sel04[1] ? 0.8 : 0.5));
    if (a === sel04[0] && b === sel04[1]) { stroke(...INK); strokeWeight(2.5); noFill(); circle(x, y, cell * 0.8); }
  }
  noteC('a（ずらす量）→', g.x0 + (p * cell) / 2, g.y0 + p * cell + 16, DIMC, 12);
  push(); translate(g.x0 - 18, g.y0 + (p * cell) / 2); rotate(-Math.PI / 2); noteC('b（波の数）→', 0, 0, DIMC, 12); pop();
  note('色 = 原点を通るどの直線の上にいた点か（直線は p + 1 = ' + (p + 1) + ' 本）。', g.x0, g.y0 + p * cell + 42, DIMC, 12);
  note('g は直線を直線にうつす（同じ色の点は、動いたあとも 1 本の直線の上）', g.x0, g.y0 + p * cell + 60, DIMC, 12);
  let rx = g.x0 + p * cell + 60, y = 132, w = act04(g04, sel04, p);
  note('今の g = [[' + g04[0] + ', ' + g04[1] + '], [' + g04[2] + ', ' + g04[3] + ']]　　行列式 = ' + fpMod(g04[0] * g04[3] - g04[1] * g04[2], p) + '（mod ' + p + '）', rx, y, INK, 16);
  note('かけた順（新しいものが左）：' + (word04 || '（まだなし）'), rx, y + 26, DIMC, 13);
  note('選んだ点 (' + sel04[0] + ', ' + sel04[1] + ') → g·(a, b) = (' + w[0] + ', ' + w[1] + ')', rx, y + 60, MAGC, 16);
  note('つまり作用素 X^' + sel04[0] + ' Z^' + sel04[1] + ' は、(定数)·X^' + w[0] + ' Z^' + w[1] + ' にうつる', rx, y + 86, INK, 14);
  if (last04) {
    let gg = last04 === 'T' ? [1, 0, 1, 1] : [0, 1, p - 1, 0], m = last04 === 'T' ? wrepT(p, 1) : wrepS(p, 1), u = act04(slInv(gg, p), w, p), r = conjPhase04(m, u[0], u[1], gg, p);
    note('最後の 1 手 ' + last04 + ' を、05 の作用素 ω(' + last04 + ') で確かめる：', rx, y + 126, INK, 14);
    note('ω(' + last04 + ')·X^' + u[0] + ' Z^' + u[1] + '·ω(' + last04 + ')⁻¹ = (' + fmtCx(r[0], r[1], 3) + ')·X^' + w[0] + ' Z^' + w[1] + '　（ずれ ' + r[2].toExponential(1) + '）', rx, y + 150, SEAC, 14);
  } else note('T か S を押すと、点が動く。', rx, y + 126, DIMC, 14);
  let e1 = act04(g04, [1, 0], p), e2 = act04(g04, [0, 1], p);
  note('面積の保存：(1, 0) と (0, 1) の行き先は (' + e1.join(', ') + ') と (' + e2.join(', ') + ')', rx, y + 196, INK, 14);
  note('　a·b′ − a′·b = ' + e1[0] + '·' + e2[1] + ' − ' + e2[0] + '·' + e1[1] + ' ≡ ' + fpMod(e1[0] * e2[1] - e2[0] * e1[1], p) + '（mod ' + p + '）　いつも 1', rx, y + 220, INK, 14);
  note('T：ずらす量 a はそのまま、波の数 b に a を足す（傾ける）', rx, y + 264, DIMC, 13);
  note('S：ずらす量と波の数を入れかえる（90° 回す）。フーリエ変換の役目', rx, y + 286, DIMC, 13);
  note('SL₂(F_' + p + ') の元は p(p² − 1) = ' + p * (p * p - 1) + ' 個。T と S だけで全部作れる', rx, y + 308, DIMC, 13);
  note('原点以外の p² − 1 = ' + (p * p - 1) + ' 個の点は、互いに全部うつりあう（軌道は 1 つ）', rx, y + 330, DIMC, 13);
  drawSelfTest();
}
function move04(nm) { let p = PRIME_LIST[pIdx04], gg = nm === 'T' ? [1, 0, 1, 1] : [0, 1, p - 1, 0]; prev04 = g04; g04 = slMul(gg, g04, p); word04 = (nm + ' ' + word04).slice(0, 40); anim04 = 0; last04 = nm; }
function reset04() { g04 = [1, 0, 0, 1]; prev04 = g04; word04 = ''; anim04 = 1; last04 = ''; }
function mousePressed() {
  let g = geom04(), i = Math.floor((mouseX - g.x0) / g.cell), j = g.p - 1 - Math.floor((mouseY - g.y0) / g.cell);
  if (i < 0 || i >= g.p || j < 0 || j >= g.p) return;
  sel04 = act04(slInv(g04, g.p), [i, j], g.p);   // クリックした場所に今いる点の「もとの座標」
}
function keyPressed() {
  if (key === 't' || key === 'T') move04('T');
  else if (key === 's' || key === 'S') move04('S');
  else if (key === RIGHT_ARROW) { pIdx04 = Math.min(5, pIdx04 + 1); reset04(); sel04 = [1, 0]; }
  else if (key === LEFT_ARROW) { pIdx04 = Math.max(0, pIdx04 - 1); reset04(); sel04 = [1, 0]; }
  else if (key === 'r' || key === 'R') reset04();
  else if (key === 'v' || key === 'V') saveCanvas('sl2_moves_phase_space', 'png');
}

// やってみよう
// 1. T を p 回押すと元に戻る。S は 4 回。S を 2 回押すと全部の点が原点の反対側へ（−1 倍）。
// 2. S T を 3 回くり返す（S T S T S T）と、S を 2 回押したのと同じ配置になる。確かめよう。
// 3. 同じ色の点（同じ直線の上）は、動いたあとも同じ直線の上に並ぶ。なぜ？
// 4. 点 (1, 0) を T と S だけで (2, 3) に運べる？ 何手かかる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  for (let p of [3, 5, 7]) {
    let worst = 0, cnt = 0;
    for (let gen of [['S', [0, 1, p - 1, 0], wrepS(p, 1)], ['T', [1, 0, 1, 1], wrepT(p, 1)]]) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {
      let r = conjPhase04(gen[2], a, b, gen[1], p); cnt++;
      worst = Math.max(worst, r === null ? 1 : r[2], r === null ? 1 : Math.abs(Math.hypot(r[0], r[1]) - 1));
    }
    check('p = ' + p + '：ω(g)·X^a Z^b·ω(g)⁻¹ = (長さ 1 の定数)·X^a′ Z^b′、(a′, b′) = g·(a, b)（g = S, T、全部の (a, b) ' + cnt + ' 通り、ずれ < 1e-9）', worst < 1e-9 && cnt === 2 * p * p);
  }
  let p = 5, gr = slBuild(p, 1), ok = true, seen = new Set(['1,0']), queue = [[1, 0]];
  for (let g of gr.els) for (let u of [[1, 2], [3, 4]]) for (let v of [[0, 1], [2, 2]]) { let gu = act04(g, u, p), gv = act04(g, v, p); if (fpMod(gu[0] * gv[1] - gv[0] * gu[1], p) !== fpMod(u[0] * v[1] - v[0] * u[1], p)) ok = false; }
  check('SL₂(F_5) の 120 個の元すべてが「面積」a·b′ − a′·b を保つ', ok && gr.els.length === 120);
  while (queue.length) { let v = queue.pop(); for (let gg of [[1, 0, 1, 1], [0, 1, p - 1, 0]]) { let w = act04(gg, v, p), k = w.join(','); if (!seen.has(k)) { seen.add(k); queue.push(w); } } }
  check('p = 5：点 (1, 0) から T と S だけで、原点以外の 24 点すべてに行ける', seen.size === 24 && !seen.has('0,0'));
  let st = [1, 0, 0, 1]; for (let k = 0; k < 3; k++) st = slMul(slMul([0, 1, 4, 0], [1, 0, 1, 1], 5), st, 5);
  let s2 = slMul([0, 1, 4, 0], [0, 1, 4, 0], 5);
  check('2 × 2 行列で (S T)³ = S² = −1（p = 5）', st.join() === s2.join() && s2.join() === '4,0,0,4');
  let lines = new Set(); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) lines.add(lineOf04([a, b], 5));
  check('原点を通る直線は p + 1 = 6 本（と原点）', lines.size === 7 && lineOf04([2, 4], 5) === lineOf04([1, 2], 5));
  reportSelfTest();
}

// ==================================================
// ここから下は「ヴェイユ表現の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（干渉縞の色：あたたかい白の紙、深いプラム色の文字、マゼンタと海の緑）
const PAPERC = [250, 246, 239];          // 背景
const INK = [62, 30, 66];                // 文字（プラム）
const MAGC = [196, 38, 120], SEAC = [22, 132, 116], OKC = [22, 132, 116], BADC = [200, 48, 48];
const DIMC = [128, 108, 128], PANEL = [255, 253, 249], LINEC = [222, 210, 214], GOLDC = [190, 130, 20];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s.replace('-', '−'); }
function fmtCx(re, im, d) {              // 複素数を「0.5 − 0.87i」の形に
  d = d === undefined ? 2 : d; let e = 0.5 * Math.pow(10, -d);
  if (Math.abs(im) < e) return fmtN(re, d); if (Math.abs(re) < e) return fmtN(im, d) + 'i';
  return fmtN(re, d) + (im < 0 ? ' − ' : ' + ') + fmtN(Math.abs(im), d) + 'i';
}
function hudTitle(t, sub, tier) {        // 左上の見出し、操作の説明、確かさの段（【古典】など）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); text(sub, 30, 62);
  if (tier) { fill(...SEAC); textSize(13); text(tier, 30, 84); }
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function noteC(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(CENTER, CENTER); text(s, x, y); }
function paperBg() { background(...PAPERC); }
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let d = Math.hypot(x2 - x1, y2 - y1); if (!(d > 0.5)) return;
  let ux = (x2 - x1) / d, uy = (y2 - y1) / d; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
const PRIME_LIST = [3, 5, 7, 11, 13, 17, 19, 23];   // このシリーズで使う奇素数
// ---- 複素数を色で表す（色 = 偏角、濃さや大きさ = 絶対値）
function phaseRGB(ang) {                 // 偏角（ラジアン）→ 色。0 = マゼンタ、1/4 回転 = 金、半回転 = 緑、3/4 回転 = 青
  let t = ang / (2 * Math.PI); t = (t - Math.floor(t)) * 4;
  const stops = [[196, 38, 120], [214, 150, 20], [22, 132, 116], [60, 80, 190], [196, 38, 120]];
  let k = Math.min(3, Math.floor(t)), u = t - k, a = stops[k], b = stops[k + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
function drawFnDiscs(vr, vi, x0, y0, w, rmax, scl, labels) {   // F_p 上の関数：点ごとに円（半径 = 絶対値、色と針 = 偏角）
  let n = vr.length, dx = w / n;
  for (let k = 0; k < n; k++) {
    let cx = x0 + dx * (k + 0.5), m = Math.hypot(vr[k], vi[k]), r = Math.min(rmax, rmax * m * scl), a = Math.atan2(vi[k], vr[k]);
    stroke(...LINEC); strokeWeight(1); noFill(); circle(cx, y0, 2 * rmax);
    if (m > 1e-9) { let c = phaseRGB(a); noStroke(); fill(c[0], c[1], c[2], 220); circle(cx, y0, 2 * r); stroke(...INK); strokeWeight(1.5); line(cx, y0, cx + r * Math.cos(a), y0 - r * Math.sin(a)); }
    if (labels !== false && (n <= 13 || k % 2 === 0)) noteC('' + k, cx, y0 + rmax + 11, DIMC, 11);
  }
}
function drawCxMat(m, x0, y0, cell, scl) {   // 複素行列：ます目の色 = 偏角、濃さ = 絶対値
  let n = m.n; scl = scl || 1; noStroke();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let re = m.re[i * n + j], im = m.im[i * n + j], a = Math.min(1, Math.hypot(re, im) * scl);
    fill(...PANEL); rect(x0 + j * cell, y0 + i * cell, cell, cell);
    if (a > 1e-6) { let c = phaseRGB(Math.atan2(im, re)); fill(c[0], c[1], c[2], 255 * a); rect(x0 + j * cell, y0 + i * cell, cell, cell); }
  }
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x0, y0, n * cell, n * cell);
}
function phaseWheel(cx, cy, r) {         // 色の見方：偏角の色の輪
  noStroke(); for (let k = 0; k < 48; k++) { let a = (k / 48) * 2 * Math.PI, c = phaseRGB(a); fill(...c); arc(cx, cy, 2 * r, 2 * r, -a - Math.PI / 48 - 0.02, -a + Math.PI / 48 + 0.02, PIE); }
  fill(...PAPERC); circle(cx, cy, r);
  noteC('1', cx + r + 9, cy, DIMC, 11); noteC('i', cx, cy - r - 9, DIMC, 11); noteC('−1', cx - r - 11, cy, DIMC, 11); noteC('−i', cx, cy + r + 9, DIMC, 11);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー）
// ---- 有限体 F_p の計算（p は奇素数。数は 0〜p−1 の整数で表す）
function fpMod(a, p) { return ((a % p) + p) % p; }
function fpPow(a, e, p) { let r = 1; a = fpMod(a, p); while (e > 0) { if (e & 1) r = (r * a) % p; a = (a * a) % p; e >>= 1; } return r; }
function fpInv(a, p) { return fpPow(a, p - 2, p); }                 // 逆数（フェルマーの小定理：a^(p−2)）
function legendreSym(a, p) { a = fpMod(a, p); if (a === 0) return 0; return fpPow(a, (p - 1) / 2, p) === 1 ? 1 : -1; }   // ルジャンドル記号：a が平方なら 1、ちがえば −1
function nonSquareOf(p) { for (let e = 2; e < p; e++) if (legendreSym(e, p) === -1) return e; return -1; }   // いちばん小さい「平方でない数」
function isPrimeNum(n) { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
// ---- 複素数の行列（n × n。実部 re と虚部 im を別々の配列に、行ごとに並べる）
function cxmNew(n) { return { n, re: new Float64Array(n * n), im: new Float64Array(n * n) }; }
function cxmId(n) { let m = cxmNew(n); for (let i = 0; i < n; i++) m.re[i * n + i] = 1; return m; }
function cxmMul(a, b) {
  let n = a.n, c = cxmNew(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    let ar = a.re[i * n + k], ai = a.im[i * n + k]; if (ar === 0 && ai === 0) continue;
    for (let j = 0; j < n; j++) { let br = b.re[k * n + j], bi = b.im[k * n + j]; c.re[i * n + j] += ar * br - ai * bi; c.im[i * n + j] += ar * bi + ai * br; }
  }
  return c;
}
function cxmAdj(a) { let n = a.n, c = cxmNew(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.re[j * n + i] = a.re[i * n + j]; c.im[j * n + i] = -a.im[i * n + j]; } return c; }   // 転置して共役（ユニタリ行列ならこれが逆行列）
function cxmScale(a, sr, si) { let c = cxmNew(a.n); for (let k = 0; k < a.re.length; k++) { c.re[k] = a.re[k] * sr - a.im[k] * si; c.im[k] = a.re[k] * si + a.im[k] * sr; } return c; }
function cxmDiff(a, b) { let d = 0; for (let k = 0; k < a.re.length; k++) d = Math.max(d, Math.abs(a.re[k] - b.re[k]), Math.abs(a.im[k] - b.im[k])); return d; }   // いちばん大きい成分の差
function cxmTrace(a) { let r = 0, i = 0; for (let k = 0; k < a.n; k++) { r += a.re[k * a.n + k]; i += a.im[k * a.n + k]; } return [r, i]; }
function cxmPow(a, e) { let r = cxmId(a.n); for (let k = 0; k < e; k++) r = cxmMul(r, a); return r; }
function cxmApply(a, vr, vi) {            // 行列 × ベクトル → [実部, 虚部]
  let n = a.n, or = new Float64Array(n), oi = new Float64Array(n);
  for (let i = 0; i < n; i++) { let sr = 0, si = 0; for (let j = 0; j < n; j++) { let ar = a.re[i * n + j], ai = a.im[i * n + j]; sr += ar * vr[j] - ai * vi[j]; si += ar * vi[j] + ai * vr[j]; } or[i] = sr; oi[i] = si; }
  return [or, oi];
}
function cxmScalarRatio(a, b) {           // a = c·b となる複素数 c を探す（なければ null）。[実部, 虚部, ずれ]
  let best = -1, bm = 0; for (let k = 0; k < b.re.length; k++) { let m = b.re[k] * b.re[k] + b.im[k] * b.im[k]; if (m > bm) { bm = m; best = k; } }
  if (best < 0 || bm < 1e-18) return null;
  let cr = (a.re[best] * b.re[best] + a.im[best] * b.im[best]) / bm, ci = (a.im[best] * b.re[best] - a.re[best] * b.im[best]) / bm;
  return [cr, ci, cxmDiff(a, cxmScale(b, cr, ci))];
}
function cxRankOf(rows, ncol, tol) {      // 複素数の行列（rows[i] = [re 配列, im 配列]）の階数：ピボットつきの掃き出し
  let m = rows.map((r) => [Float64Array.from(r[0]), Float64Array.from(r[1])]), rk = 0; tol = tol || 1e-9;
  for (let c = 0; c < ncol && rk < m.length; c++) {
    let bi = -1, bv = tol; for (let i = rk; i < m.length; i++) { let v = Math.hypot(m[i][0][c], m[i][1][c]); if (v > bv) { bv = v; bi = i; } }
    if (bi < 0) continue;
    let t = m[rk]; m[rk] = m[bi]; m[bi] = t;
    let pr = m[rk][0][c], pi = m[rk][1][c], pm = pr * pr + pi * pi;
    for (let i = rk + 1; i < m.length; i++) {
      let xr = m[i][0][c], xi = m[i][1][c]; if (xr === 0 && xi === 0) continue;
      let fr = (xr * pr + xi * pi) / pm, fi = (xi * pr - xr * pi) / pm;
      for (let j = c; j < ncol; j++) { let ur = m[rk][0][j], ui = m[rk][1][j]; m[i][0][j] -= fr * ur - fi * ui; m[i][1][j] -= fr * ui + fi * ur; }
    }
    rk++;
  }
  return rk;
}
// ---- ずらす X と波をかける Z（F_p 上の関数 = 長さ p の複素ベクトル）
function psiRe(k, p) { return Math.cos((2 * Math.PI * fpMod(k, p)) / p); }   // ψ(k) = e^(2πi k/p) の実部
function psiIm(k, p) { return Math.sin((2 * Math.PI * fpMod(k, p)) / p); }
function opShift(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) m.re[x * p + fpMod(x - 1, p)] = 1; return m; }      // (Xf)(x) = f(x − 1)
function opWave(p) { let m = cxmNew(p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(x, p); m.im[x * p + x] = psiIm(x, p); } return m; }   // (Zf)(x) = ψ(x)·f(x)
function opHeis(a, b, p) {                // X^a Z^b：f(x) → ψ(b(x − a))·f(x − a)
  let m = cxmNew(p);
  for (let x = 0; x < p; x++) { let y = fpMod(x - a, p); m.re[x * p + y] = psiRe(b * y, p); m.im[x * p + y] = psiIm(b * y, p); }
  return m;
}
// ---- ヴェイユ表現（F_p 上の関数の空間に SL₂(F_p) を作用させる。二次形式 c·x² に対するもの。c = 1 がふつうの場合）
// 　T = [[1,0],[1,1]] は二次の位相 ψ(c·x²/2) をかける。S = [[0,1],[−1,0]] は「定数 × フーリエ変換」。
// 　定数は γ = (ガウス和 Σ ψ(c·x²/2)) / √p の共役。こう選ぶと S⁴ = 1、(ST)³ = S² がなりたち、本当の表現になる
function gaussPhase(c, p) {               // Σ_x ψ(c·x²/2) / √p（長さ 1 の複素数。p ≡ 1 (mod 4) なら ±1、p ≡ 3 なら ±i）
  let h = fpInv(2, p), sr = 0, si = 0;
  for (let x = 0; x < p; x++) { sr += psiRe(c * h * x * x, p); si += psiIm(c * h * x * x, p); }
  return [sr / Math.sqrt(p), si / Math.sqrt(p)];
}
function wrepT(p, c) { let m = cxmNew(p), h = fpInv(2, p); for (let x = 0; x < p; x++) { m.re[x * p + x] = psiRe(c * h * x * x, p); m.im[x * p + x] = psiIm(c * h * x * x, p); } return m; }
function fourierMat(p, c) {               // 正規化したフーリエ変換：(Ff)(x) = (1/√p)·Σ_y ψ(−c·x·y)·f(y)
  let m = cxmNew(p), s = 1 / Math.sqrt(p);
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) { m.re[x * p + y] = s * psiRe(-c * x * y, p); m.im[x * p + y] = s * psiIm(-c * x * y, p); }
  return m;
}
function wrepS(p, c) { let g = gaussPhase(c, p); return cxmScale(fourierMat(p, c), g[0], -g[1]); }
// ---- 群 SL₂(F_p)：行列 [[a,b],[c,d]]（ad − bc = 1）を番号 ((a·p + b)·p + c)·p + d で表す
function slKey(g, p) { return ((g[0] * p + g[1]) * p + g[2]) * p + g[3]; }
function slMul(g, h, p) { return [fpMod(g[0] * h[0] + g[1] * h[2], p), fpMod(g[0] * h[1] + g[1] * h[3], p), fpMod(g[2] * h[0] + g[3] * h[2], p), fpMod(g[2] * h[1] + g[3] * h[3], p)]; }
function slInv(g, p) { return [g[3], fpMod(-g[1], p), fpMod(-g[2], p), g[0]]; }
function slBuild(p, c) {                  // S と T の積で全部の元を作り（幅優先）、同じ積で作用素 ω(g) も作る
  let gS = [0, 1, p - 1, 0], gT = [1, 0, 1, 1], mS = wrepS(p, c), mT = wrepT(p, c);
  let els = [[1, 0, 0, 1]], ops = [cxmId(p)], idx = new Map([[slKey([1, 0, 0, 1], p), 0]]), words = [''];
  for (let q = 0; q < els.length; q++) for (let k = 0; k < 2; k++) {
    let g = slMul(k ? gT : gS, els[q], p), key = slKey(g, p);
    if (!idx.has(key)) { idx.set(key, els.length); els.push(g); ops.push(cxmMul(k ? mT : mS, ops[q])); words.push((k ? 'T' : 'S') + words[q]); }
  }
  return { p, c, els, ops, idx, words, mS, mT, gS, gT };
}
function slIndex(G, g) { return G.idx.get(slKey(g, G.p)); }
function slClasses(G) {                   // 共役類に分ける → cls[i] = 元 i の類の番号、reps = 類の代表、sizes = 類の大きさ
  let n = G.els.length, cls = new Int32Array(n).fill(-1), reps = [], sizes = [];
  for (let i = 0; i < n; i++) {
    if (cls[i] >= 0) continue;
    let c = reps.length, cnt = 0; reps.push(i);
    for (let j = 0; j < n; j++) { let k = slIndex(G, slMul(slMul(G.els[j], G.els[i], G.p), slInv(G.els[j], G.p), G.p)); if (cls[k] < 0) { cls[k] = c; cnt++; } }
    sizes.push(cnt);
  }
  return { cls, reps, sizes };
}
// ---- 類関数（共役類ごとの複素数の値 [re 配列, im 配列]）と内積 ⟨f, g⟩ = (1/|G|)·Σ f(x)·conj(g(x))
function clsInner(f, g, sizes) { let sr = 0, si = 0, tot = 0; for (let k = 0; k < sizes.length; k++) { tot += sizes[k]; sr += sizes[k] * (f[0][k] * g[0][k] + f[1][k] * g[1][k]); si += sizes[k] * (f[1][k] * g[0][k] - f[0][k] * g[1][k]); } return [sr / tot, si / tot]; }
function clsOfOps(G, K, opOf) {           // 各類の代表での跡（トレース）＝ 指標
  let re = new Float64Array(K.reps.length), im = new Float64Array(K.reps.length);
  for (let k = 0; k < K.reps.length; k++) { let t = opOf(K.reps[k]); re[k] = t[0]; im[k] = t[1]; }
  return [re, im];
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
