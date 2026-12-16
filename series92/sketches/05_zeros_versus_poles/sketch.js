// ============================================
// 05 ゼロ点は極より多くない ─ 【古典】ステパノフ（1969）、ボンビエリ（1973）の勘定
// 曲線（種数 g）の、Q = r² 個の数の世界 F_Q での点の数を N とする。お手本の証明は関数 f を 1 つ作る：
//   ・f は無限遠点以外の全部の点（N − 1 個）で r 重に消える　→　ゼロ点の数（重複度つき）は r·(N − 1) 以上
//   ・f の極は無限遠点だけで、位数は a·r + b·Q 以下（a = r − 1、b = r + 2g）
//   ・0 でない関数では「ゼロ点の数 ≤ 極の位数」　→　r·(N − 1) ≤ a·r + b·Q　→　N ≤ Q + (2g + 1)·√Q
// ただし「恒等的に 0 の関数」は何重にでも消える。だから f が 0 でないことの証明が要になる。
// ここでは数の勘定だけを見る（関数 f そのものは作らない）。g = 1 では本物の曲線の点を F_Q で総当たりで数えてくらべる
// ← → r　↑ ↓ 種数 g　マウス左右 「もし点が N 個あったら」　S 画像を保存
// ============================================

const RLIST05 = [5, 7, 8, 9, 11, 13, 16, 17, 19, 23, 25];   // ★ r の候補（素数のべき）
let rIdx05 = 1, gen05 = 1, real05 = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (let p of [5, 7, 11, 13]) real05[p] = countOverSquareField(1, 1, p);   // y² = x³ + x + 1 を F_(p²) で数える
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function poleBudget(r, g) { return (r - 1) * r + (r + 2 * g) * r * r; }      // a·r + b·Q
function bombieriMax(r, g) { return r * r + (2 * g + 1) * r; }               // Q + (2g + 1)·√Q
function weilMax(r, g) { return r * r + 1 + 2 * g * r; }                     // ヴェイユの限界 Q + 1 + 2g·√Q（こちらのほうが少し強い）
function nonResidue(p) { for (let c = 2; c < p; c++) { let sq = false; for (let y = 1; y < p; y++) if ((y * y) % p === c) sq = true; if (!sq) return c; } return -1; }
function countOverSquareField(a, b, p) { // F_(p²) = { u + v·t : t² = c }（c は平方でない数）。点 (x, y) を総当たりで数える + 無限遠点
  let c = nonResidue(p), mul = (m, n) => [(m[0] * n[0] + c * m[1] * n[1]) % p, (m[0] * n[1] + m[1] * n[0]) % p], sqCount = new Int32Array(p * p);
  for (let u = 0; u < p; u++) for (let v = 0; v < p; v++) { let y2 = mul([u, v], [u, v]); sqCount[y2[0] * p + y2[1]]++; }
  let n = 1;
  for (let u = 0; u < p; u++) for (let v = 0; v < p; v++) { let x = [u, v], x3 = mul(mul(x, x), x), f = [(x3[0] + a * u + b) % p, (x3[1] + a * v) % p]; n += sqCount[f[0] * p + f[1]]; }
  return n;
}
function countOverPrimeField(a, b, p) { let n = 1; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - x * x * x - a * x - b) % p === 0) n++; return n; }

function draw() {
  boardBg();
  let r = RLIST05[rIdx05], g = gen05, bigQ = r * r, okR = r > (g + 1) * (g + 1), a = r - 1, b = r + 2 * g, budget = poleBudget(r, g), nMax = bombieriMax(r, g);
  hudTitle('ゼロ点は極より多くない：r·(N − 1) ≤ a·r + b·Q から N ≤ Q + (2g + 1)·√Q', '← → r　↑ ↓ 種数 g　マウスを左右に動かす 「もし点が N 個あったら」　S 画像を保存', '【古典】ステパノフ 1969・ボンビエリ 1973');
  let nTry = Math.round(bigQ * 0.6 + clampv((mouseX - 60) / (width - 120), 0, 1) * (bigQ * 0.4 + (2 * g + 1) * r * 1.6));
  let zerosNeed = r * (nTry - 1), x0 = 60, bw = width - 120, sc = bw / (budget * 1.25), y1 = 190;
  note('Q = r² = ' + bigQ + '　種数 g = ' + g + '　a = r − 1 = ' + a + '　b = r + 2g = ' + b + (okR ? '' : '　※ この議論は r > (g + 1)² = ' + (g + 1) * (g + 1) + ' のときだけ使える'), x0, 124, okR ? CHALK : PINK, 15);
  note('極の位数（上限）= a·r + b·Q = ' + a + '·' + r + ' + ' + b + '·' + bigQ + ' = ' + budget, x0, y1 - 10, SKY, 15);
  noStroke(); fill(...SKY); rect(x0, y1, budget * sc, 34, 4);
  fill(...BOARD); textSize(13); textAlign(CENTER, CENTER); text('a·r = ' + a * r, x0 + Math.max(40, (a * r * sc) / 2), y1 + 17); text('b·Q = ' + b * bigQ, x0 + (a * r + (b * bigQ) / 2) * sc, y1 + 17); textAlign(LEFT, BASELINE);
  stroke(...BOARD); strokeWeight(2); line(x0 + a * r * sc, y1, x0 + a * r * sc, y1 + 34);
  let over = zerosNeed > budget;
  note('ゼロ点の数（重複度つき）≥ r·(N − 1) = ' + r + '·' + (nTry - 1) + ' = ' + zerosNeed + '　（もし N = ' + nTry + ' なら）', x0, y1 + 74, over ? BADC : YEL, 15);
  noStroke(); fill(...(over ? BADC : YEL)); rect(x0, y1 + 84, Math.min(bw, zerosNeed * sc), 34, 4);
  stroke(...CHALK); strokeWeight(2); line(x0 + budget * sc, y1 - 6, x0 + budget * sc, y1 + 128);
  note(over ? '✗ ゼロ点が極より多くなってしまう → 0 でない f があるかぎり、N = ' + nTry + ' はありえない' : '✓ 勘定は合う（N = ' + nTry + ' は、この議論では禁止されない）', x0, y1 + 146, over ? BADC : OKC, 15);
  // 数直線：N の限界
  let ny = y1 + 230, n0 = bigQ * 0.6, n1 = bigQ + (2 * g + 1) * r * 1.6, nx = (v) => x0 + ((v - n0) / (n1 - n0)) * bw;
  stroke(...LINEC); strokeWeight(1); line(x0, ny, x0 + bw, ny);
  let marks = [[bigQ + 1, 'Q + 1 = ' + (bigQ + 1), DIMC, -46], [weilMax(r, g), 'ヴェイユ：Q + 1 + 2g√Q = ' + weilMax(r, g), SKY, -24], [nMax, 'この勘定：Q + (2g + 1)√Q = ' + nMax, YEL, 34]];
  if (g === 1 && real05[r]) marks.push([real05[r], '本物の曲線 y² = x³ + x + 1 を F_' + bigQ + ' で数えた N = ' + real05[r], OKC, 56]);
  if (g === 0) marks.push([bigQ + 1, '直線（g = 0）の点の数は、ちょうど Q + 1', OKC, 56]);
  for (let [v, s, col, dy] of marks) { stroke(...col); strokeWeight(2); line(nx(v), ny - 10, nx(v), ny + 10); note(s, Math.min(nx(v) - 40, width - 60 - s.length * 11), ny + dy, col, 13); }
  noStroke(); fill(...(over ? BADC : YEL)); triangle(nx(nTry), ny - 12, nx(nTry) - 7, ny - 26, nx(nTry) + 7, ny - 26);
  note('N', nx(nTry) - 4, ny - 32, over ? BADC : YEL, 13);
  // 表
  let ty = ny + 100; panelBox(x0, ty, bw, height - ty - 40);
  note('r·r ≈ Q のつり合い：重複度 r をかせぐと、極の位数も r 倍にふえる。両方が r に比例するので、最後に残るのは √Q = r', x0 + 16, ty + 26, CHALK, 13);
  note('大事な落とし穴：恒等的に 0 の関数は何重にでも消える。「f は 0 でない」ことを別に示して、はじめて勘定が意味をもつ', x0 + 16, ty + 48, PINK, 13);
  ['r', 'Q', 'g = 0 の上限', 'g = 1 の上限', 'g = 2 の上限', '（上限 = Q + (2g + 1)·r。r > (g + 1)² のときだけ）'].forEach((c, k) => note(c, x0 + 16 + [0, 62, 140, 270, 400, 530][k], ty + 78, DIMC, 13));
  let rowsFit = Math.max(0, Math.min(RLIST05.length, Math.floor((height - ty - 130) / 19)));
  for (let i = 0; i < rowsFit; i++) {
    let rr = RLIST05[i], cells = [rr, rr * rr].concat([0, 1, 2].map((gg) => (rr > (gg + 1) * (gg + 1) ? bombieriMax(rr, gg) : '—')));
    cells.forEach((c, k) => note(String(c), x0 + 16 + [0, 62, 140, 270, 400][k], ty + 100 + i * 19, i === rIdx05 ? YEL : DIMC, 13));
  }
  drawSelfTest();
}
function keyPressed() {
  if (key === RIGHT_ARROW) rIdx05 = Math.min(RLIST05.length - 1, rIdx05 + 1);
  else if (key === LEFT_ARROW) rIdx05 = Math.max(0, rIdx05 - 1);
  else if (key === UP_ARROW) gen05 = Math.min(3, gen05 + 1);
  else if (key === DOWN_ARROW) gen05 = Math.max(0, gen05 - 1);
  else if (key === 's' || key === 'S') saveCanvas('zeros_versus_poles', 'png');
  return false;
}

// やってみよう
// 1. マウスを右へ動かして N をふやそう。黄色い棒が白い線をこえるのは N がいくつから？ それが上限 + 1
// 2. g = 1、r = 5, 7, 11, 13 で、本物の曲線の点の数（緑）は上限のどれくらい手前にある？
// 3. この勘定の上限は Q + (2g + 1)√Q、ヴェイユの限界は Q + 1 + 2g√Q。差はいくつ？ 指数 1/2 は同じ
// 4. もし重複度 r を 2 倍にできたら（極の位数はそのままで）、上限はどうなる？ なぜそれはできない？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let ok = true, okRR = true, n = 0;
  for (let r of RLIST05) for (let g = 0; g <= 3; g++) {
    if (r <= (g + 1) * (g + 1)) continue;
    n++; let bud = poleBudget(r, g);
    if (bud % r !== 0 || bud / r + 1 !== bombieriMax(r, g)) ok = false;                       // r·(N − 1) ≤ 予算 をみたす最大の N
    if (r * (bombieriMax(r, g) - 1) > bud || r * bombieriMax(r, g) <= bud) ok = false;        // N = 上限は OK、N = 上限 + 1 は ✗
    let a = r - 1, b = r + 2 * g;                                                             // 次元の勘定（リーマン–ロッホ：dim L_j = j + 1 − g）
    if ((a + 1 - g) * (b + 1 - g) - (a * r + b + 1 - g) !== r - (g + 1) * (g + 1)) okRR = false;
  }
  check('r·(N − 1) ≤ a·r + b·Q をみたす最大の N は、ちょうど Q + (2g + 1)·r（' + n + ' 組の (r, g) で整数の計算）', ok && n >= 30);
  check('材料の次元の差：(a + 1 − g)(b + 1 − g) − (a·r + b + 1 − g) = r − (g + 1)²（> 0 だから 0 でない材料がとれる）', okRR);
  let okF = true, okB = true, list = [];
  for (let p of [5, 7, 11, 13]) {
    let n1 = countOverPrimeField(1, 1, p), ap = p + 1 - n1, n2 = real05[p]; list.push(n2);
    if (n2 !== p * p + 1 - (ap * ap - 2 * p)) okF = false;
    if (n2 > bombieriMax(p, 1) || n2 > weilMax(p, 1) || Math.abs(p * p + 1 - n2) > 2 * p) okB = false;
  }
  check('y² = x³ + x + 1 を F_(p²) で総当たり（p = 5, 7, 11, 13：N = ' + list.join(', ') + '）= F_p の数え方から出る値 p² + 1 − (a_p² − 2p)', okF);
  check('その N は、この勘定の上限 Q + 3√Q も、ヴェイユの限界 |Q + 1 − N| ≤ 2√Q もみたす', okB);
  check('F_25 の作り方：t² = c の c は平方でない数（p = 5 で c = 2）、F_25 の 0 でない元の 24 乗は 1', nonResidue(5) === 2 && (() => { let m = [3, 4], acc = [1, 0]; for (let i = 0; i < 24; i++) acc = [(acc[0] * m[0] + 2 * acc[1] * m[1]) % 5, (acc[0] * m[1] + acc[1] * m[0]) % 5]; return acc[0] === 1 && acc[1] === 0; })());
  check('ヴェイユの限界はこの勘定の上限より r − 1 だけ小さい（指数 1/2 は同じ）', RLIST05.every((r) => bombieriMax(r, 1) - weilMax(r, 1) === r - 1));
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
