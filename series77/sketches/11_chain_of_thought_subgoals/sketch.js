// ============================================
// 11 途中の考えを書き出す ─ 「赤いブロックを左の箱へ、それから緑のブロックを右の箱へ」のような長い指示。
// 左：指示をまず「サブ目標の列」に書き出し（① 赤 → 左、② 緑 → 右）、1 つずつ方策に渡す。終わったかは机を見て確かめてから次へ。
// 右：長い指示を丸ごと方策に渡す。単語の袋にすると「どの色をどの箱へ」の組が消え、今どこまで進んだかも自分で考えないといけない
// 2 つの方策は同じ形・同じお手本・同じ学習の回数。ちがうのは、言葉の渡し方だけ（書き出しは区切りの語で分けるだけの簡単な規則のおもちゃ版）
// 1 2 3 作業の長さ（サブ目標の数）/ スペース 別の場面 / T 学習をやり直す
// ============================================

const HID11 = 32, LR11 = 0.006, STEPS11 = 3;   // ★ 方策の幅・学習率・1 コマに学習する回数（それぞれ）
const N_EP11 = 300;                            // ★ お手本の数（長さ 1〜3 をまぜる）
const N_TEST11 = 20;                           // ★ 成功率を測る場面の数（長さごと）
const SEP = '、それから';
let data11c = [], data11d = [], polC = null, polD = null, it11 = 0, res11 = null, evalQ11 = null, lenSel = 2, demo11 = null, seed11 = 11;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  buildData11(5); initPol11(9); newDemo11(11);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeTask(k) { let cs = shuffleArr([0, 1, 2]).slice(0, k); return cs.map((c) => [c, rndInt(2)]); }   // サブ目標 = [色, 左右] の列
function taskText(task) { return task.map((t) => instrText(t[0], t[1])).join(SEP); }
function writeSteps(text) { return text.split(SEP).map((s) => toIds(s)); }   // 書き出し：区切り「、それから」で分ける（簡単な規則）
function buildData11(sd) {               // お手本：サブ目標を順にやる。同じ (状態, 答え) に、2 通りの言葉をつける
  seedRng(sd); data11c = []; data11d = [];
  for (let e = 0; e < N_EP11; e++) {
    let w = worldRand(3, 2), task = makeTask(1 + rndInt(3)), whole = bagOfWords(toIds(taskText(task)));
    for (let t of task) { let seg = []; collectDemo(w, blockOf(w, t[0]), sideBox(w, t[1]), bagOfWords(toIds(instrText(t[0], t[1]))), seg, 120);
      for (let s of seg) { data11c.push(s); data11d.push({ x: s.x, l: whole, y: s.y }); } }
  }
}
function initPol11(sd) { seedRng(sd); polC = filmNew(VOCAB.length, HID11); seedRng(sd); polD = filmNew(VOCAB.length, HID11); it11 = 0; res11 = null; evalQ11 = null; }
function newEp(task, sd) { rngPush(sd); let w = worldRand(3, 2); rngPop(); return { w, task, steps: writeSteps(taskText(task)), cur: 0, t: 0 }; }
function goalDone(ep) { return ep.task.every((t) => ep.w.blocks[blockOf(ep.w, t[0])].inBox === sideBox(ep.w, t[1])); }
function stepEp(ep, cot) {               // 1 歩。cot なら今のサブ目標だけを渡し、できたら次へ
  if (cot) { let t = ep.task[ep.cur]; if (ep.cur < ep.task.length - 1 && ep.w.blocks[blockOf(ep.w, t[0])].inBox === sideBox(ep.w, t[1]) && ep.w.held < 0) ep.cur++; }
  let l = cot ? bagOfWords(ep.steps[ep.cur]) : bagOfWords(toIds(taskText(ep.task)));
  worldStep(ep.w, polAct(cot ? polC : polD, ep.w, l)); ep.t++;
}
function runEp(k, sd, cot) { rngPush(sd); let task = makeTask(k); rngPop(); let ep = newEp(task, sd + 1); for (let t = 0; t < 150 * k; t++) { stepEp(ep, cot); if (goalDone(ep)) return 1; } return 0; }
function newDemo11(sd) { seed11 = sd; rngPush(sd); let task = makeTask(lenSel); rngPop(); demo11 = [newEp(task, sd + 1), newEp(task, sd + 1)]; }

function draw() {
  whiteboard();
  hudTitle('途中の考えを書き出す：長い指示を「サブ目標の列」にしてから動く', '1 2 3 作業の長さ（サブ目標の数）　スペース 別の場面　T 学習をやり直す　（同じ形の方策・同じお手本・同じ回数で、言葉の渡し方だけがちがう）');
  if (it11 < 20000) for (let k = 0; k < STEPS11; k++) { seedRng(3000 + it11); let i1 = []; for (let b = 0; b < 32; b++) i1.push(rndInt(data11c.length)); filmTrain(polC, data11c, i1, LR11); filmTrain(polD, data11d, i1, LR11); it11++; }
  if (!evalQ11 && it11 % 600 < STEPS11 && it11 > 0) evalQ11 = { k: 1, n: 0, c: [0, 0, 0], d: [0, 0, 0] };
  if (evalQ11) { for (let q = 0; q < 2 && evalQ11.k <= 3; q++) { let sd = 9000 + evalQ11.k * 100 + evalQ11.n; evalQ11.c[evalQ11.k - 1] += runEp(evalQ11.k, sd, true); evalQ11.d[evalQ11.k - 1] += runEp(evalQ11.k, sd, false); if (++evalQ11.n >= N_TEST11) { evalQ11.n = 0; evalQ11.k++; } }
    if (evalQ11.k > 3) { res11 = { c: evalQ11.c.map((v) => v / N_TEST11), d: evalQ11.d.map((v) => v / N_TEST11), at: it11 }; evalQ11 = null; } }
  // ---- 2 つの机
  let ok = [];
  for (let s = 0; s < 2; s++) {
    let ep = demo11[s], done = goalDone(ep); ok.push(done);
    if (!done && ep.t < 150 * lenSel) stepEp(ep, s === 0); else if (ep.t++ > 150 * lenSel + 90) { newDemo11(seed11 + 1); break; }
    let vw = { x: 30 + s * 330, y: 200, s: 300 }; drawTable(vw, ep.w);
    note(s === 0 ? '書き出してから動く' : '丸ごと渡す', vw.x, 186, s === 0 ? MBLUE : MRED, 16);
    note(done ? '成功！' : ep.t >= 150 * lenSel ? '時間切れ' : ep.t + ' 歩目', vw.x + 200, 186, done ? MGREEN : DIMC, 14);
  }
  let ep0 = demo11[0];
  note('指示：「' + taskText(ep0.task) + '」', 30, 112, INK, 14);
  note('書き出した途中の考え：', 30, 140, MBLUE, 13);
  let x = 180; ep0.steps.forEach((st, i) => { let t = '①②③'[i] + ' ' + fromIds(st); fill(...(i === ep0.cur ? MBLUE : DIMC)); textSize(13); noStroke(); textAlign(LEFT, BASELINE); text(t, x, 140); x += textWidth(t) + 18; });
  note('丸ごとの単語の袋 = { ' + [...new Set(toIds(taskText(ep0.task)))].map((i) => VOCAB[i]).join(' ') + ' }（組も順番も消える）', 30, 164, MRED, 12);
  // ---- 成功率
  let gx = 720, gy = 140, gw = 500, gh = 260;
  note('作業の長さごとの成功率（新しい場面 ' + N_TEST11 + ' 個ずつ）' + (res11 ? '　学習 ' + res11.at + ' 回の時点' : ''), gx, gy - 14, INK, 14);
  stroke(...LINEC); fill(255); rect(gx, gy, gw, gh);
  for (let k = 0; k < 3; k++) for (let s = 0; s < 2; s++) {
    let v = res11 ? (s ? res11.d[k] : res11.c[k]) : 0, bx = gx + 30 + k * 160 + s * 60, h = gh * v;
    noStroke(); fill(...(s ? MRED : MBLUE), 210); rect(bx, gy + gh - h, 50, h, 3); if (res11) note(fmtN(v * 100, 0) + '%', bx + 6, gy + gh - h - 6, INK, 12);
    if (s === 0) note('長さ ' + (k + 1), bx + 26, gy + gh + 20, DIMC, 13);
  }
  legend(gx, gy + gh + 50, [[MBLUE, '書き出してから動く'], [MRED, '丸ごと渡す']]);
  if (evalQ11) note('測定中… 長さ ' + evalQ11.k + '、' + evalQ11.n + ' / ' + N_TEST11, gx + 260, gy + gh + 50, DIMC, 13); else if (!res11) note('学習 600 回ごとに測る（いま ' + it11 + ' 回）', gx + 260, gy + gh + 50, DIMC, 13);
  ['丸ごと渡すほうは「どの色をどの箱へ」の組と「今どこまで進んだか」が', 'わからない。同じ単語の袋が場面ごとにちがう動きを指すので、', '長さ 1 の作業まで学びにくくなる', '', '書き出すほうは、1 つずつの短い作業になる', '（ただし短い作業の失敗は、長さの分だけ積み重なる）'].forEach((t, i) => note(t, gx, gy + gh + 110 + i * 20, DIMC, 13));
  
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3'].includes(key)) { lenSel = +key; newDemo11(seed11); }
  if (key === ' ') newDemo11(seed11 + 1);
  if (key === 't' || key === 'T') { initPol11(9 + frameCount); newDemo11(seed11); }
  return false;
}

// やってみよう
// 1. 長さ 1・2・3 で、2 つの成功率はどうちがう？ 書き出すほうの成功率は、長さとともにどう下がる？
// 2. 「赤 → 左、緑 → 右」と「赤 → 右、緑 → 左」は、丸ごと渡すほうにとって同じ入力になる。たしかめよう
// 3. 丸ごと渡すほうに、単語の袋でなく「順番つき」で渡したら救える？（07 の注意のように）
// 4. 書き出しの区切りを「、次に」でも分けられるように writeSteps を書きかえよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(1); let wsOk = true; for (let k = 1; k <= 3; k++) for (let r = 0; r < 5; r++) { let task = makeTask(k), st = writeSteps(taskText(task)); if (st.length !== k || st.some((ids, i) => fromIds(ids) !== instrText(task[i][0], task[i][1]) || ids.includes(UNK_ID))) wsOk = false; }
  check('書き出し：長さ k の指示から、ちょうど k 個のサブ目標（それぞれ 1 つの指示の文）', wsOk);
  let a = bagOfWords(toIds(taskText([[0, 0], [1, 1]]))), b = bagOfWords(toIds(taskText([[0, 1], [1, 0]])));
  check('丸ごとの単語の袋：「赤 → 左、緑 → 右」と「赤 → 右、緑 → 左」が同じ入力になる', a.every((v, i) => v === b[i]));
  let exOk = true; for (let k = 1; k <= 3; k++) { rngPush(40 + k); let task = makeTask(k); rngPop(); let ep = newEp(task, 41 + k);
    for (let t of task) { let d = []; collectDemo(ep.w, blockOf(ep.w, t[0]), sideBox(ep.w, t[1]), null, d, 120); } if (!goalDone(ep)) exOk = false; }
  check('お手本は、長さ 1・2・3 の作業をサブ目標の順に全部やりとげる', exOk);
  buildData11(5); let f = filmNew(VOCAB.length, 10);
  check('方策の勾配（FiLM）= 中心差分（相対誤差 < 1e-4）', filmGradCheck(f, data11d, [0, 50, 100, 150]) < 1e-4);
  initPol11(9); let idx = []; for (let i = 0; i < 300; i++) idx.push((i * 37) % data11c.length);
  let c0 = filmLoss(polC, data11c, idx), d0 = filmLoss(polD, data11d, idx);
  for (let k = 0; k < 60; k++) { seedRng(3000 + k); let i1 = []; for (let q = 0; q < 32; q++) i1.push(rndInt(data11c.length)); filmTrain(polC, data11c, i1, LR11); filmTrain(polD, data11d, i1, LR11); }
  check('60 回の学習で、2 つの方策とも損失が下がる', filmLoss(polC, data11c, idx) < c0 && filmLoss(polD, data11d, idx) < d0);
  data11c = []; data11d = []; polC = null; polD = null;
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
// ---- グラフの道具：g = { x, y, w, h, x0, x1, y0, y1 }
function gX(g, v) { return g.x + clampv((v - g.x0) / (g.x1 - g.x0), -0.02, 1.02) * g.w; }
function gY(g, v) { return g.y + g.h - clampv((v - g.y0) / (g.y1 - g.y0), -0.02, 1.02) * g.h; }
function plotAxes(g, xl, yl, xt, yt) {
  stroke(...LINEC); strokeWeight(1); fill(255); rect(g.x, g.y, g.w, g.h);
  noStroke(); fill(...DIMC); textSize(12); textAlign(CENTER, TOP);
  for (let v of xt) text(+v.toPrecision(4), gX(g, v), g.y + g.h + 4);
  textAlign(RIGHT, CENTER);
  for (let v of yt) text(+v.toPrecision(4), g.x - 5, gY(g, v));
  textAlign(LEFT, BASELINE); fill(...INK); textSize(13);
  text(xl, g.x + g.w - textWidth(xl), g.y + g.h + 32); text(yl, g.x, g.y - 8);
}
function polyline(pts) {               // 点が 2 つ以上あるときだけ折れ線を描く（空の beginShape を作らない）
  if (pts.length < 2) return;
  noFill(); beginShape(); for (let p of pts) vertex(p[0], p[1]); endShape();
}
function drawCurve(g, arr, col, sw, xs) {   // arr[i] を x = xs[i]（なければ i）に。長いときは間引いて 600 点まで
  let n = arr.length, stride = Math.max(1, Math.ceil(n / 600)), pts = [];
  for (let i = 0; i < n; i += stride) if (isFinite(arr[i])) pts.push([gX(g, xs ? xs[i] : i), gY(g, arr[i])]);
  stroke(...col); strokeWeight(sw || 2); polyline(pts);
}
function legend(x, y, items) {         // items = [[色, 名前], …]
  textSize(13); textAlign(LEFT, CENTER);
  for (let [c, s] of items) { noStroke(); fill(...c); rect(x, y - 5, 16, 10, 2); fill(...INK); text(s, x + 22, y); y += 20; }
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 7;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
function lossPlot(g, hist, col, label) { // 学習曲線（縦は対数）
  let lo = Infinity, hi = -Infinity; for (let v of hist) if (v > 0 && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(hi > 0)) { lo = 0.01; hi = 1; }
  let L0 = Math.floor(Math.log10(lo)), L1 = Math.max(L0 + 1, Math.ceil(Math.log10(hi))), gg = Object.assign({}, g, { x0: 0, x1: Math.max(10, hist.length), y0: L0, y1: L1 });
  plotAxes(gg, '学習の回数', label || '損失（対数）', [0, gg.x1], []);
  noStroke(); fill(...DIMC); textSize(11); textAlign(RIGHT, CENTER); for (let e = L0; e <= L1; e++) text('1e' + e, g.x - 4, gY(gg, e));
  drawCurve(gg, hist.map((v) => Math.log10(Math.max(v, 1e-12))), col, 2);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
