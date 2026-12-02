// ============================================
// 13 知らない組み合わせ・知らない言葉 ─ 言葉で指示する方策（05 と同じ形）を、決まった組み合わせのお手本だけで学習し、5 種類のテストで成功率を測る。
// ① 学習で見た指示 ② 見ていない組み合わせ（黄 → 右） ③ 語順の入れかえ ④ 知らない単語（キューブ → <?>） ⑤ ブロックが見たことのない場所。
// 成功率には「95% 信頼区間」（ウィルソンの式）をつける：ためした回数が少ないと幅が広く、「ちがう」とは言い切れない（おもちゃ版）
// 1〜5 下の机で見るテスト / ↑↓ ためす回数 / E 測り直す / スペース 別の場面 / T 学習をやり直す
// ============================================

const HOLD = [2, 1];                 // ★ 学習に入れない組み合わせ [色, 左右]（黄 → 右）
const N_DEMO13 = 200, HID13 = 32, LR13 = 0.006, STEPS13 = 6, TRAIN_TO = 3000;   // ★ お手本の数・幅・学習率・1 コマの回数・学習の回数
const N_LIST = [10, 20, 40, 80];     // ★ 1 種類あたりにためす回数
const Z95 = 1.96;
const CASES = [
  { name: '① 学習で見た指示', make: (c, s) => instrText(c, s), far: false },
  { name: '② 見ていない組み合わせ', make: () => instrText(HOLD[0], HOLD[1]), far: false },
  { name: '③ 語順の入れかえ', make: (c, s) => (s === 0 ? '左' : '右') + 'の箱へ' + COLNAME[c] + 'ブロックを', far: false },
  { name: '④ 知らない単語', make: (c, s) => COLNAME[c] + 'キューブを' + (s === 0 ? '左' : '右') + 'の箱へ', far: false },
  { name: '⑤ 見たことのない場所', make: (c, s) => instrText(c, s), far: true },
];
let demos13 = [], pol13 = null, it13 = 0, nIdx = 1, res13 = null, evalQ13 = null, caseSel = 0, demo13 = null, dSeed = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buildData13(5); initPol13(9); newDemo13();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function isHeld(c, s) { return c === HOLD[0] && s === HOLD[1]; }
function seenCombo() { let c, s; do { c = rndInt(3); s = rndInt(2); } while (isHeld(c, s)); return [c, s]; }
function buildData13(sd) {
  seedRng(sd); demos13 = [];
  for (let e = 0; e < N_DEMO13; e++) { let w = worldRand(3, 2), [c, s] = seenCombo(); collectDemo(w, blockOf(w, c), sideBox(w, s), bagOfWords(toIds(instrText(c, s))), demos13); }
}
function initPol13(sd) { seedRng(sd); pol13 = filmNew(VOCAB.length, HID13); it13 = 0; res13 = null; evalQ13 = null; }
function makeEp(ci, sd) {               // テスト ci の場面と指示を 1 つ作る（乱数は場面ごとに決まる）
  rngPush(sd); let w = worldRand(3, 2), [c, s] = seenCombo(); if (ci === 1) [c, s] = HOLD;
  if (CASES[ci].far) for (let b of w.blocks) { b.y = 0.02 + rnd() * 0.06; }   // 学習では y = 0.12〜0.52 だけ
  rngPop(); let txt = CASES[ci].make(c, s); return { w, c, s, txt, l: bagOfWords(toIds(txt)), t: 0 };
}
function epDone(ep) { return ep.w.blocks[blockOf(ep.w, ep.c)].inBox === sideBox(ep.w, ep.s); }
function runEp13(ci, sd) { let ep = makeEp(ci, sd); for (let t = 0; t < 150; t++) { if (epDone(ep)) return 1; worldStep(ep.w, polAct(pol13, ep.w, ep.l)); } return epDone(ep) ? 1 : 0; }
function wilson(k, n) {                 // 95% 信頼区間（ウィルソン）
  if (n === 0) return [0, 1];
  let p = k / n, z2 = Z95 * Z95, den = 1 + z2 / n, mid = (p + z2 / (2 * n)) / den, half = Z95 * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / den;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}
function startEval() { evalQ13 = { ci: 0, n: 0, k: CASES.map(() => 0), N: N_LIST[nIdx] }; }
function newDemo13() { demo13 = makeEp(caseSel, 500 + dSeed); }

function draw() {
  whiteboard();
  hudTitle('知らない組み合わせ・知らない言葉：5 種類のテストで成功率を測り、信頼区間をつける', '1〜5 下の机で見るテスト　↑↓ ためす回数（' + N_LIST.join('・') + '）　E 測り直す　スペース 別の場面　T 学習をやり直す　（おもちゃ版）');
  if (it13 < TRAIN_TO) { for (let k = 0; k < STEPS13; k++) { seedRng(10000 + it13); let idx = []; for (let b = 0; b < 32; b++) idx.push(rndInt(demos13.length)); filmTrain(pol13, demos13, idx, LR13); it13++; } if (it13 >= TRAIN_TO) startEval(); }
  if (evalQ13) { let t0 = performance.now(); while (evalQ13 && performance.now() - t0 < 6) {
      evalQ13.k[evalQ13.ci] += runEp13(evalQ13.ci, 9000 + evalQ13.n);   // どのテストも同じ場面の列（① と ③ は入力まで同じ）
      if (++evalQ13.n >= evalQ13.N) { evalQ13.n = 0; evalQ13.ci++; }
      if (evalQ13.ci >= CASES.length) { res13 = { k: evalQ13.k, N: evalQ13.N }; evalQ13 = null; } } }
  // ---- 表
  let tx = 30, ty = 120;
  note('学習 ' + Math.min(it13, TRAIN_TO) + ' / ' + TRAIN_TO + ' 回（お手本は 5 つの組み合わせだけ。' + COLNAME[HOLD[0]] + 'ブロック → ' + (HOLD[1] ? '右' : '左') + 'の箱 は一度も見ていない）', tx, ty, INK, 14);
  if (evalQ13) note('測定中… ' + CASES[evalQ13.ci].name + '　' + evalQ13.n + ' / ' + evalQ13.N, tx, ty + 24, DIMC, 13);
  else if (res13) note('各テスト ' + res13.N + ' 回（場面は毎回ちがう）', tx, ty + 24, DIMC, 13);
  let bx = 560, bw = 440, rowH = 52, y0 = ty + 60;
  for (let i = 0; i <= 4; i++) { let v = i / 4, x = bx + v * bw; stroke(...GRIDC); line(x, y0 - 6, x, y0 + rowH * CASES.length); noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, BOTTOM); text(v * 100 + '%', x, y0 - 8); }
  CASES.forEach((cs, i) => {
    let y = y0 + i * rowH, ex = makeEp(i, 1);
    if (i === caseSel) { noStroke(); fill(...MBLUE, 25); rect(tx - 8, y - 4, bx + bw + 120 - tx, rowH - 6, 6); }
    note(cs.name, tx, y + 16, i === caseSel ? MBLUE : INK, 14); note('例「' + ex.txt + '」' + (cs.far ? '（ブロックが奥）' : ''), tx + 12, y + 36, DIMC, 12);
    if (res13) {
      let p = res13.k[i] / res13.N, [lo, hi] = wilson(res13.k[i], res13.N);
      stroke(...MBLUE); strokeWeight(2); line(bx + lo * bw, y + 18, bx + hi * bw, y + 18); line(bx + lo * bw, y + 11, bx + lo * bw, y + 25); line(bx + hi * bw, y + 11, bx + hi * bw, y + 25);
      noStroke(); fill(...(p >= 0.5 ? MGREEN : MRED)); circle(bx + p * bw, y + 18, 12);
      note(res13.k[i] + ' / ' + res13.N + '　' + fmtN(p * 100, 0) + '%', bx + bw + 14, y + 16, INK, 13);
      note('[' + fmtN(lo * 100, 0) + '%, ' + fmtN(hi * 100, 0) + '%]', bx + bw + 14, y + 34, DIMC, 12);
    }
  });
  note('● = 成功率　横線 = 95% 信頼区間。2 つの区間が大きく重なるときは、「差がある」とはまだ言えない。↑ で回数を増やすと区間がせまくなる', tx, y0 + rowH * CASES.length + 14, DIMC, 13);
  // ---- 下：選んだテストを動かして見る
  let ep = demo13, done = epDone(ep), vy = y0 + rowH * CASES.length + 36;
  if (!done && ep.t < 150) { worldStep(ep.w, polAct(pol13, ep.w, ep.l)); ep.t++; } else if (ep.t++ > 240) { dSeed++; newDemo13(); }
  let vw = { x: 30, y: vy, s: Math.max(120, Math.min(260, height - vy - 30)) }; drawTable(vw, ep.w);
  note(CASES[caseSel].name + '：「' + ep.txt + '」', vw.x + vw.s + 24, vy + 20, MBLUE, 14);
  note('方策に入る単語：' + toIds(ep.txt).map((i) => VOCAB[i]).join(' '), vw.x + vw.s + 24, vy + 46, DIMC, 13);
  note(done ? '成功！' : ep.t >= 150 ? '時間切れ' : ep.t + ' 歩目', vw.x + vw.s + 24, vy + 72, done ? MGREEN : DIMC, 14);
  let tips = ['③ は単語の袋が ① と同じになるので、語順を変えても結果は変わらない（語順を使えないのは弱点でもある）', '④ の「キューブ」は語彙にないので <?> になる。知らない単語にどこまで強いかは、学習した言葉の広さで決まる', '⑤ は学習の場面の外。信頼区間を見て、本当に下がったのかを判断しよう'];
  tips.forEach((t, i) => note(t, vw.x + vw.s + 24, vy + 110 + i * 22, DIMC, 12));
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4', '5'].includes(key)) { caseSel = +key - 1; newDemo13(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { nIdx = clampv(nIdx + (key === UP_ARROW ? 1 : -1), 0, N_LIST.length - 1); if (it13 >= TRAIN_TO) startEval(); }
  if (key === 'e' || key === 'E') { if (it13 >= TRAIN_TO) startEval(); }
  if (key === ' ') { dSeed++; newDemo13(); }
  if (key === 't' || key === 'T') { initPol13(9 + frameCount); newDemo13(); }
  return false;
}

// やってみよう
// 1. ↑ で回数を 80 にすると、① と ⑤ の区間は重なる？ 10 回のときは？
// 2. HOLD を [0, 0]（赤 → 左）に変えると、② の成功率はどうなる？
// 3. ④ の「キューブ」を別の知らない言葉に変えても、結果は同じになるのはなぜ？
// 4. 学習のお手本に、奥のブロックの場面も少し入れたら ⑤ はどうなる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let okIn = [[0, 10], [3, 10], [10, 10], [17, 40], [40, 80]].every(([k, n]) => { let [lo, hi] = wilson(k, n); return lo <= k / n && k / n <= hi && lo >= 0 && hi <= 1; });
  check('ウィルソンの区間は、測った成功率をふくみ、0〜1 の中にある', okIn);
  let w1 = wilson(5, 10), w2 = wilson(40, 80);
  check('同じ成功率 50% でも、10 回より 80 回のほうが区間がせまい（√8 倍近く）', (w1[1] - w1[0]) / (w2[1] - w2[0]) > 2.4);
  check('語順の入れかえは、単語の袋が同じ入力になる', bagOfWords(toIds(CASES[2].make(0, 1))).every((v, i) => v === bagOfWords(toIds(instrText(0, 1)))[i]));
  check('知らない単語「キューブ」は 1 つの <?> になり、ほかの単語はそのまま', toIds(CASES[3].make(1, 0)).filter((i) => i === UNK_ID).length === 1 && toIds(CASES[3].make(1, 0)).length === toIds(instrText(1, 0)).length);
  buildData13(5); let heldL = bagOfWords(toIds(instrText(HOLD[0], HOLD[1])));
  check('学習のお手本には、取っておいた組み合わせ（黄 → 右）の指示が 1 つもない', demos13.length > 1000 && demos13.every((d) => d.l.some((v, i) => v !== heldL[i])));
  initPol13(9); let idx = []; for (let i = 0; i < 300; i++) idx.push((i * 37) % demos13.length); let L0 = filmLoss(pol13, demos13, idx);
  for (let k = 0; k < 60; k++) { seedRng(10000 + k); let b = []; for (let q = 0; q < 32; q++) b.push(rndInt(demos13.length)); filmTrain(pol13, demos13, b, LR13); }
  check('60 回の学習で損失が下がる', filmLoss(pol13, demos13, idx) < L0);
  demos13 = []; pol13 = null;
  reportSelfTest();
}

// ==================================================
// ここから下は「VLA の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（研究室のホワイトボード：白い板、黒っぽいマーカー、青・赤・緑のマーカー）
const BG = [250, 250, 246];              // 背景（ホワイトボード）
const INK = [38, 42, 50];                // 文字（黒っぽいマーカー）
const MBLUE = [30, 86, 196], MRED = [210, 52, 44], MGREEN = [46, 160, 86], MORNG = [226, 128, 24], MPURP = [126, 70, 176];
const DIMC = [112, 118, 128], PANEL = [240, 242, 246], LINEC = [196, 202, 212], GRIDC = [236, 239, 244];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
let boardBuf = null;
function whiteboard() {                 // ホワイトボードの薄い方眼（一度だけ描いて使い回す）
  if (!boardBuf || boardBuf.width !== width || boardBuf.height !== height) {
    boardBuf = createGraphics(width, height); boardBuf.background(...BG); boardBuf.strokeWeight(1); boardBuf.stroke(...GRIDC);
    for (let x = 0; x < width; x += 40) boardBuf.line(x, 0, x, height);
    for (let y = 0; y < height; y += 40) boardBuf.line(0, y, width, y);
  }
  image(boardBuf, 0, 0);
}
function heatCol(v) {                   // 0〜1 → 白 → 青（注意の重みの色）
  v = clampv(v, 0, 1); return [250 - 220 * v, 250 - 164 * v, 246 - 50 * v];
}
function divCol(v) {                    // −1〜1 → 赤 ・ 白 ・ 青（符号のある数）
  v = clampv(v, -1, 1); return v >= 0 ? [250 - 220 * v, 250 - 164 * v, 246 - 50 * v] : [250 + 40 * v, 250 + 198 * v, 246 + 202 * v];
}
// ---- 種つきの乱数（同じ種なら毎回同じ列 → 実験をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数（mulberry32）
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { let j = rndInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな語彙（この教材のために作った 32 語）。番号 = 配列の位置
const VOCAB = ['<始>', '<?>', '<終>',
  '赤い', '緑の', '黄色い', '青い', '紫の',                   // 色（ブロックは赤・緑・黄、箱は青・紫）
  'ブロック', '箱', 'もの', '机', '全部',                      // もの
  '左', '右', 'まん中',                                         // 場所
  'を', 'に', 'へ', 'の', 'と', '、', '。',                    // つなぎ
  'つかんで', '入れて', '置いて', '押して', '運んで', '片づけて', // 動き
  'まず', '次に', 'それから'];                                   // 順番
const UNK_ID = 1;
function wordId(w) { let i = VOCAB.indexOf(w); return i < 0 ? UNK_ID : i; }
function toIds(s) {                    // 文 → 番号の列（いちばん長く一致する語から取る「最長一致」）。知らない文字は <?> 1 つにまとめる
  let out = [], i = 0, unk = false;
  while (i < s.length) {
    if (s[i] === ' ') { i++; continue; }
    let best = -1, bl = 0;
    for (let k = 3; k < VOCAB.length; k++) { let w = VOCAB[k]; if (w.length > bl && s.startsWith(w, i)) { best = k; bl = w.length; } }
    if (best < 0) { if (!unk) out.push(UNK_ID); unk = true; i++; } else { out.push(best); unk = false; i += bl; }
  }
  return out;
}
function fromIds(ids) { return ids.map((k) => VOCAB[k] === undefined ? '<?>' : VOCAB[k]).join(''); }
const COLNAME = ['赤い', '緑の', '黄色い', '青い', '紫の'];            // 色の番号 0〜4（0〜2 = ブロック、3・4 = 箱）
const COLRGB = [[214, 52, 44], [52, 164, 80], [236, 196, 36], [40, 92, 214], [140, 70, 184]];
const TABLE_RGB = [226, 210, 180];       // 机の色
// ---- 2D の「つかんで運ぶ」シミュレータ。机は 0〜1 の正方形（y は奥が 1）。ロボットの手先（ex, ey）が動き、ブロックをつかんで箱へ
// ブロック b = { col（0 赤・1 緑・2 黄）, x, y, inBox（入った箱の番号、なければ −1）}、箱 = { col（3 青・4 紫）, x, y }
const VMAX = 0.035, GRAB_R = 0.07, BOX_R = 0.1;   // ★ 1 歩で動ける距離、つかめる距離、箱に入ったとみなす距離
function worldNew(blocks, boxes) {
  return { blocks: blocks.map((b) => ({ col: b.col, x: b.x, y: b.y, inBox: -1 })), boxes: boxes.map((b) => ({ col: b.col, x: b.x, y: b.y })), ex: 0.5, ey: 0.08, held: -1, t: 0 };
}
function worldRand(nb, nx) {           // ランダムな場面（ブロック nb 個、箱 nx 個。箱は左右に 1 つずつ、重ならないように置く）
  let pts = [], tries = 0;
  let free = (x, y, r) => pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + p[2]);
  let boxes = [], blocks = [], side = rnd() < 0.5 ? 0 : 1;
  for (let i = 0; i < nx; i++) {
    let x, y; do { x = (i % 2 === side ? 0.1 : 0.62) + rnd() * 0.28; y = 0.55 + rnd() * 0.35; tries++; } while (!free(x, y, 0.1) && tries < 500);
    pts.push([x, y, 0.1]); boxes.push({ col: 3 + (i % 2), x, y });
  }
  let cols = shuffleArr([0, 1, 2]).slice(0, nb);
  for (let i = 0; i < nb; i++) {
    let x, y; do { x = 0.08 + rnd() * 0.84; y = 0.12 + rnd() * 0.4; tries++; } while (!free(x, y, 0.06) && tries < 900);
    pts.push([x, y, 0.06]); blocks.push({ col: cols[i], x, y });
  }
  blocks.sort((a, b) => a.col - b.col);
  return worldNew(blocks, boxes);
}
function worldCopy(w) { return { blocks: w.blocks.map((b) => Object.assign({}, b)), boxes: w.boxes.map((b) => Object.assign({}, b)), ex: w.ex, ey: w.ey, held: w.held, t: w.t }; }
function blockOf(w, col) { for (let i = 0; i < w.blocks.length; i++) if (w.blocks[i].col === col) return i; return -1; }
function boxOf(w, col) { for (let i = 0; i < w.boxes.length; i++) if (w.boxes[i].col === col) return i; return -1; }
function worldStep(w, a) {             // 行動 a = [vx, vy, g]：手先を動かす（速さに上限）、g > 0.5 なら閉じる（つかむ）、≤ 0.5 なら開く（はなす）
  let vx = clampv(a[0], -1, 1) * VMAX, vy = clampv(a[1], -1, 1) * VMAX, L = Math.hypot(vx, vy);
  if (L > VMAX) { vx *= VMAX / L; vy *= VMAX / L; }
  w.ex = clampv(w.ex + vx, 0, 1); w.ey = clampv(w.ey + vy, 0, 1); w.t++;
  if (w.held >= 0) { let b = w.blocks[w.held]; b.x = w.ex; b.y = w.ey; }
  if (a[2] > 0.5 && w.held < 0) {
    let best = -1, bd = GRAB_R;
    for (let i = 0; i < w.blocks.length; i++) { let b = w.blocks[i], d = Math.hypot(b.x - w.ex, b.y - w.ey); if (b.inBox < 0 && d < bd) { bd = d; best = i; } }
    if (best >= 0) { w.held = best; w.blocks[best].x = w.ex; w.blocks[best].y = w.ey; }
  } else if (a[2] <= 0.5 && w.held >= 0) {
    let b = w.blocks[w.held]; w.held = -1;
    for (let k = 0; k < w.boxes.length; k++) if (Math.hypot(w.boxes[k].x - b.x, w.boxes[k].y - b.y) < BOX_R) b.inBox = k;
  }
}
function moveToward(w, tx, ty) {       // 目標の点へ向かう速度（−1〜1 に正規化）
  let dx = tx - w.ex, dy = ty - w.ey, L = Math.hypot(dx, dy) / VMAX;
  return L > 1 ? [dx / VMAX / L, dy / VMAX / L] : [dx / VMAX, dy / VMAX];
}
function expertAct(w, bi, xi) {        // お手本（スクリプトの専門家）：ブロック bi を箱 xi へ。戻り値 [vx, vy, g]
  let b = w.blocks[bi], x = w.boxes[xi];
  if (b.inBox === xi) return [0, 0, 0];
  if (w.held >= 0 && w.held !== bi) return [0, 0, 0];             // ちがう物を持っていたら、はなす
  if (w.held !== bi) { let v = moveToward(w, b.x, b.y); return [v[0], v[1], Math.hypot(b.x - w.ex, b.y - w.ey) < 0.05 ? 1 : 0]; }
  let v = moveToward(w, x.x, x.y); return [v[0], v[1], Math.hypot(x.x - w.ex, x.y - w.ey) < 0.05 ? 0 : 1];
}
function sceneItems(w) {               // 画像を作るための物の一覧
  let out = w.boxes.map((b) => ({ kind: 1, col: b.col, x: b.x, y: b.y }));
  for (let b of w.blocks) out.push({ kind: 0, col: b.col, x: b.x, y: b.y });
  out.push({ kind: 2, col: 0, x: w.ex, y: w.ey });
  return out;
}
// ---- 机と腕を描く。vw = { x, y, s }（机の左上と 1 辺の画素数）
function tX(vw, x) { return vw.x + x * vw.s; }
function tY(vw, y) { return vw.y + (1 - y) * vw.s; }
function drawTable(vw, w, opt) {
  opt = opt || {};
  noStroke(); fill(...TABLE_RGB); rect(vw.x, vw.y, vw.s, vw.s, 6);
  for (let x of w.boxes) { stroke(...COLRGB[x.col]); strokeWeight(vw.s * 0.018); noFill(); rect(tX(vw, x.x) - vw.s * 0.07, tY(vw, x.y) - vw.s * 0.07, vw.s * 0.14, vw.s * 0.14, 4); }
  if (!opt.noArm) drawArm(vw, w.ex, w.ey, w.held >= 0);
  for (let b of w.blocks) { noStroke(); fill(...COLRGB[b.col]); let r = vw.s * 0.035; rect(tX(vw, b.x) - r, tY(vw, b.y) - r, 2 * r, 2 * r, 2); }
  if (!opt.noArm) { stroke(...INK); strokeWeight(2); noFill(); let g = vw.s * (w.held >= 0 ? 0.045 : 0.06); line(tX(vw, w.ex) - g, tY(vw, w.ey) - 6, tX(vw, w.ex) - g, tY(vw, w.ey) + 6); line(tX(vw, w.ex) + g, tY(vw, w.ey) - 6, tX(vw, w.ex) + g, tY(vw, w.ey) + 6); }
}
function drawArm(vw, ex, ey, closed) {  // 机の手前のまん中に根元がある 2 関節の腕（絵のための逆運動学。肘は外側に曲げる）
  let bx = 0.5, by = -0.12, L1 = 0.68, L2 = 0.62, dx = ex - bx, dy = ey - by, d = clampv(Math.hypot(dx, dy), 0.08, L1 + L2 - 1e-6);
  let c = clampv((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1), q2 = (ex < bx ? 1 : -1) * Math.acos(c), q1 = Math.atan2(dy, dx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  let mx = bx + L1 * Math.cos(q1), my = by + L1 * Math.sin(q1);
  stroke(120, 126, 138, 200); strokeWeight(vw.s * 0.04); line(tX(vw, bx), tY(vw, by), tX(vw, mx), tY(vw, my)); strokeWeight(vw.s * 0.03); line(tX(vw, mx), tY(vw, my), tX(vw, ex), tY(vw, ey));
  noStroke(); fill(...INK); circle(tX(vw, bx), tY(vw, by), vw.s * 0.07); circle(tX(vw, mx), tY(vw, my), vw.s * 0.035);
}
// ---- いろいろな形のパラメータ（Float64Array の並び）をまとめて Adam で動かす道具
function optNew(params) { return { P: params, G: params.map((p) => new Float64Array(p.length)), M: params.map((p) => new Float64Array(p.length)), V: params.map((p) => new Float64Array(p.length)), t: 0 }; }
function optZero(o) { for (let g of o.G) g.fill(0); }
function optStep(o, lr, nb) {
  o.t++; let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, o.t), c2 = 1 - Math.pow(b2, o.t);
  for (let k = 0; k < o.P.length; k++) { let P = o.P[k], G = o.G[k], M = o.M[k], V = o.V[k];
    for (let i = 0; i < P.length; i++) { let gi = clampv(G[i] / nb, -50, 50); M[i] = b1 * M[i] + (1 - b1) * gi; V[i] = b2 * V[i] + (1 - b2) * gi * gi; P[i] -= (lr * M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); } }
}
function randArr(n, sc) { let a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = randn() * sc; return a; }
function optGradCheck(o, lossFn, gradFn) {  // gradFn() が o.G に勾配を入れる。lossFn() と中心差分でくらべ、相対誤差の最大を返す
  optZero(o); gradFn(); let worst = 0, h = 1e-5;
  for (let k = 0; k < o.P.length; k++) { let P = o.P[k], G = o.G[k];
    for (let i = 0; i < P.length; i += Math.max(1, Math.floor(P.length / 6))) {
      let keep = P[i]; P[i] = keep + h; let lp = lossFn(); P[i] = keep - h; let lm = lossFn(); P[i] = keep;
      let fd = (lp - lm) / (2 * h); worst = Math.max(worst, Math.abs(fd - G[i]) / Math.max(1e-7, Math.abs(fd) + Math.abs(G[i])));
    } }
  optZero(o); return worst;
}
// ---- 言葉で条件づけた方策（FiLM：言葉のベクトルで、1 層目の特徴に掛け算 γ と足し算 β をする）。勾配は手で書いた逆伝播
// 入力 x = 腕とまわりの物の状態（polFeat）、l = 指示の単語の袋（bagOfWords）。出力 = [行き先の x, y（手先からの差 × 3）, つかむ(+1)/はなす(−1)]
const POL_NX = 16;
function sideBox(w, side) { let l = w.boxes[0].x < w.boxes[1].x ? 0 : 1; return side === 0 ? l : 1 - l; }   // side 0 = 左の箱、1 = 右の箱
function polFeat(w) {                  // 手先の位置・持っているか・3 つのブロック（赤・緑・黄の順）と 2 つの箱（左・右の順）への差・箱に入ったか
  let x = [w.ex - 0.5, w.ey - 0.5, w.held >= 0 ? 1 : 0];
  for (let c = 0; c < 3; c++) { let i = blockOf(w, c), b = w.blocks[i]; x.push((b.x - w.ex) * 3, (b.y - w.ey) * 3); }
  for (let s = 0; s < 2; s++) { let k = sideBox(w, s); x.push((w.boxes[k].x - w.ex) * 3, (w.boxes[k].y - w.ey) * 3); }
  for (let c = 0; c < 3; c++) x.push(w.blocks[blockOf(w, c)].inBox >= 0 ? 1 : 0);
  return x;
}
function bagOfWords(ids) { let v = new Float64Array(VOCAB.length); for (let i of ids) v[i] = 1; return v; }   // 単語の袋（順番は捨てる）
function demoLabel(w, bi, xi) {        // お手本の「答え」：行き先（ブロック or 箱）までの差 × 3 と、つかむ/はなす
  let tg = w.held === bi ? w.boxes[xi] : w.blocks[bi], dd = Math.hypot(tg.x - w.ex, tg.y - w.ey);
  return [(tg.x - w.ex) * 3, (tg.y - w.ey) * 3, w.held === bi ? (dd < 0.05 ? -1 : 1) : (dd < 0.05 ? 1 : -1)];
}
function collectDemo(w, bi, xi, l, out, maxT) {   // お手本を最後まで動かして、(状態, 言葉, 答え) を out に足す。成功したら true
  for (let t = 0; t < (maxT || 120); t++) {
    if (w.blocks[bi].inBox === xi) return true;
    out.push({ x: polFeat(w), l, y: demoLabel(w, bi, xi) }); worldStep(w, expertAct(w, bi, xi));
  }
  return w.blocks[bi].inBox === xi;
}
function filmNew(nl, h) {
  let m = { nx: POL_NX, nl, h, W1: randArr(h * POL_NX, 1 / Math.sqrt(POL_NX)), b1: new Float64Array(h), Gm: randArr(h * nl, 0.5), Bt: randArr(h * nl, 0.1),
    W2: randArr(h * h, 1 / Math.sqrt(h)), b2: new Float64Array(h), W3: randArr(3 * h, 1 / Math.sqrt(h)), b3: new Float64Array(3) };
  m.opt = optNew([m.W1, m.b1, m.Gm, m.Bt, m.W2, m.b2, m.W3, m.b3]); return m;
}
function filmFwd(m, x, l) {             // z = W1 x + b1、γ = Gm l、β = Bt l、h1 = tanh(γ ⊙ z + β)、h2 = tanh(W2 h1 + b2)、出力 = W3 h2 + b3
  let H = m.h, nx = m.nx, nl = m.nl, z = new Float64Array(H), g = new Float64Array(H), a1 = new Float64Array(H), a2 = new Float64Array(H), o = new Float64Array(3);
  for (let i = 0; i < H; i++) {
    let s = m.b1[i], gs = 0, bs = 0; for (let j = 0; j < nx; j++) s += m.W1[i * nx + j] * x[j];
    for (let k = 0; k < nl; k++) if (l[k]) { gs += m.Gm[i * nl + k] * l[k]; bs += m.Bt[i * nl + k] * l[k]; }
    z[i] = s; g[i] = gs; a1[i] = Math.tanh(gs * s + bs);
  }
  for (let i = 0; i < H; i++) { let s = m.b2[i]; for (let j = 0; j < H; j++) s += m.W2[i * H + j] * a1[j]; a2[i] = Math.tanh(s); }
  for (let i = 0; i < 3; i++) { let s = m.b3[i]; for (let j = 0; j < H; j++) s += m.W3[i * H + j] * a2[j]; o[i] = s; }
  return { x, l, z, g, a1, a2, o };
}
function filmBwd(m, f, dy) {            // 逆伝播：勾配を m.opt.G に足し込む
  let H = m.h, nx = m.nx, nl = m.nl, [gW1, gb1, gGm, gBt, gW2, gb2, gW3, gb3] = m.opt.G, d2 = new Float64Array(H), d1 = new Float64Array(H);
  for (let i = 0; i < 3; i++) { gb3[i] += dy[i]; for (let j = 0; j < H; j++) { gW3[i * H + j] += dy[i] * f.a2[j]; d2[j] += m.W3[i * H + j] * dy[i]; } }
  for (let i = 0; i < H; i++) { let u = d2[i] * (1 - f.a2[i] * f.a2[i]); gb2[i] += u; for (let j = 0; j < H; j++) { gW2[i * H + j] += u * f.a1[j]; d1[j] += m.W2[i * H + j] * u; } }
  for (let i = 0; i < H; i++) {
    let u = d1[i] * (1 - f.a1[i] * f.a1[i]), dz = u * f.g[i];
    for (let k = 0; k < nl; k++) if (f.l[k]) { gGm[i * nl + k] += u * f.z[i] * f.l[k]; gBt[i * nl + k] += u * f.l[k]; }
    gb1[i] += dz; for (let j = 0; j < nx; j++) gW1[i * nx + j] += dz * f.x[j];
  }
}
function filmLoss(m, data, idx) { let s = 0; for (let k of idx) { let o = filmFwd(m, data[k].x, data[k].l).o; for (let i = 0; i < 3; i++) s += 0.5 * (o[i] - data[k].y[i]) ** 2; } return idx.length ? s / idx.length : 0; }
function filmTrain(m, data, idx, lr) {  // ミニバッチ idx で 1 回（二乗誤差 → Adam）
  optZero(m.opt);
  for (let k of idx) { let f = filmFwd(m, data[k].x, data[k].l); filmBwd(m, f, f.o.map((v, i) => v - data[k].y[i])); }
  optStep(m.opt, lr, Math.max(1, idx.length));
}
function filmGradCheck(m, data, idx) {
  return optGradCheck(m.opt, () => filmLoss(m, data, idx), () => { for (let k of idx) { let f = filmFwd(m, data[k].x, data[k].l); filmBwd(m, f, f.o.map((v, i) => (v - data[k].y[i]) / idx.length)); } });
}
const ARRIVE = 0.03;                    // ★ 行き先がこれより近ければ「着いた」→ 持っていなければつかむ、持っていればはなす
function outToAct(w, o) {              // 方策の出力 o（行き先 × 3、つかむ）→ シミュレータの行動（行き先へ向かう速度、つかむ/はなす）
  let v = moveToward(w, w.ex + o[0] / 3, w.ey + o[1] / 3), at = Math.hypot(o[0], o[1]) / 3 < ARRIVE;
  return [v[0], v[1], w.held >= 0 ? (at || o[2] < 0 ? 0 : 1) : (at || o[2] > 0 ? 1 : 0)];   // 3 つめの出力か、行き先に着いたことのどちらかで つかむ/はなす
}
function polAct(m, w, l) { return outToAct(w, filmFwd(m, polFeat(w), l).o); }
function instrText(ci, side) { return COLNAME[ci] + 'ブロックを' + (side === 0 ? '左' : '右') + 'の箱へ'; }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
