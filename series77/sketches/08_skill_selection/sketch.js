// ============================================
// 08 どの技を使うか ─ ロボットは「つかむ」「箱に置く」「手前へ押す」などの技（スキル）を持っている。指示に対して、技ごとに
// 「言葉として合っているか」（言葉の点数：指示とこれまでにした技の列だけを見る）× 「今の状態でできるか」（できる度合い：机の上だけを見る）
// を掛けた点数で、次の技を選ぶ。できない技（できる度合い 0）は、言葉の点数がどれだけ高くても選ばれない（SayCan の考え方のおもちゃ版）
// 1〜4 指示を変える / スペース 次の技を 1 つ / A 自動で続ける ⇔ 止める / R 別の場面
// ============================================

const REACH = 0.85;             // ★ 腕の根元から手が届く距離（これより遠いブロックはつかめない）
const ANIM_FR = 40;             // ★ 1 つの技を動かすコマ数
const INSTRS8 = ['机を片づけて', '赤いブロックを青い箱に入れて', '黄色いブロックを紫の箱に入れて', '緑のブロックを押して'];   // ★ 指示
const BASE8 = [0.5, -0.12];
let w8 = null, w8Start = null, instr8 = 0, hist8 = [], auto8 = true, anim8 = null, scores8 = null, wait8 = 0, sceneSeed8 = 80;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newScene8(80);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 技の一覧：kind 0 つかむ・1 箱に置く・2 手前へ押す・3 終わり。arg = ブロックの色 0〜2 / 箱の色 3〜4
function skillList() { let s = []; for (let c = 0; c < 3; c++) s.push({ kind: 0, arg: c }); for (let c = 3; c < 5; c++) s.push({ kind: 1, arg: c }); for (let c = 0; c < 3; c++) s.push({ kind: 2, arg: c }); s.push({ kind: 3, arg: -1 }); return s; }
function skillName(s) { return s.kind === 0 ? COLNAME[s.arg] + 'ブロックをつかむ' : s.kind === 1 ? COLNAME[s.arg] + '箱に置く' : s.kind === 2 ? COLNAME[s.arg] + 'ブロックを手前へ押す' : '終わり'; }
function scene8(sd) {                    // 箱は手の届く所に左右 1 つずつ、ブロックは 2 つが手前、1 つが奥（届かない）
  seedRng(sd); let far = rndInt(3), side = rndInt(2), boxes = [{ col: 3, x: side ? 0.72 : 0.28, y: 0.5 }, { col: 4, x: side ? 0.28 : 0.72, y: 0.5 }], blocks = [];
  let xs = shuffleArr([0.15, 0.5, 0.85]);
  for (let c = 0; c < 3; c++) blocks.push({ col: c, x: xs[c] + rndRange(-0.06, 0.06), y: c === far ? rndRange(0.86, 0.93) : rndRange(0.12, 0.3) });
  return worldNew(blocks, boxes);
}
function reachable(b) { return Math.hypot(b.x - BASE8[0], b.y - BASE8[1]) <= REACH; }
// ---- 言葉の点数（おもちゃの「言語モデル」）：指示の単語とこれまでの技の列だけから、各技の点数 → ソフトマックスで確率
function langScores(instr, hist) {
  let ids = toIds(instr), has = (w) => ids.includes(wordId(w)), all = has('片づけて') || has('全部'), sk = skillList(), sc = [];
  let placed = hist.filter((h) => h.kind === 1).length, grabbed = hist.filter((h) => h.kind === 0).map((h) => h.arg);
  let wantCols = [0, 1, 2].filter((c) => has(COLNAME[c])), goalDone = all ? placed >= 3 : has('押して') ? hist.some((h) => h.kind === 2 && wantCols.includes(h.arg)) : placed >= 1 && wantCols.every((c) => grabbed.includes(c));
  for (let s of sk) {
    let z = 0;
    if (s.kind === 0) z = (has(COLNAME[s.arg]) ? 2.5 : 0) + (all ? 1.5 : 0) + (has('入れて') ? 0.5 : 0) - (grabbed.includes(s.arg) ? 1 : 0);
    if (s.kind === 1) z = (has(COLNAME[s.arg]) ? 2.5 : 0) + (all ? 1 : 0) + (has('入れて') ? 0.5 : 0);
    if (s.kind === 2) z = (has(COLNAME[s.arg]) ? 1.5 : 0) + (has('押して') ? 2 : 0) + (all ? 0.5 : 0);
    if (s.kind === 3) z = goalDone ? 5 : -1;
    sc.push(z);
  }
  return softmaxOf(sc);
}
// ---- できる度合い（机の上の状態だけを見る）
function affordance(w, s) {
  let b = s.kind === 0 || s.kind === 2 ? w.blocks[blockOf(w, s.arg)] : null;
  if (s.kind === 0) return w.held < 0 && b.inBox < 0 && reachable(b) ? 1 : 0;
  if (s.kind === 1) return w.held >= 0 ? 1 : 0;
  if (s.kind === 2) return w.held < 0 && b.inBox < 0 ? 1 : 0;
  return 1;
}
function chooseSkill(w, instr, hist) {   // 点数 = 言葉の点数 × できる度合い → いちばん大きい技
  let sk = skillList(), rel = langScores(instr, hist), aff = sk.map((s) => affordance(w, s)), tot = rel.map((r, i) => r * aff[i]);
  return { sk, rel, aff, tot, best: argMax(tot) };
}
function execSkill(w, s) {               // 技の結果（台本どおりに動かす）
  if (s.kind === 0) { let i = blockOf(w, s.arg); w.held = i; w.ex = w.blocks[i].x; w.ey = w.blocks[i].y; }
  if (s.kind === 1) { let k = boxOf(w, s.arg), b = w.blocks[w.held]; w.ex = w.boxes[k].x; w.ey = w.boxes[k].y; b.x = w.ex + 0.02 * (blockOf(w, b.col) - 1); b.y = w.ey; b.inBox = k; w.held = -1; }
  if (s.kind === 2) { let b = w.blocks[blockOf(w, s.arg)]; b.y = reachable(b) ? Math.max(0.1, b.y - 0.1) : 0.3; w.ex = b.x; w.ey = b.y + 0.06; }
}
function newScene8(sd) { sceneSeed8 = sd; w8Start = scene8(sd); restart8(); }
function restart8() { w8 = worldCopy(w8Start); hist8 = []; anim8 = null; wait8 = 0; scores8 = chooseSkill(w8, INSTRS8[instr8], hist8); }
function stepSkill() {                   // 次の技を選んで動かし始める
  if (anim8 || (hist8.length && hist8[hist8.length - 1].kind === 3) || hist8.length >= 12) return;
  scores8 = chooseSkill(w8, INSTRS8[instr8], hist8); let s = scores8.sk[scores8.best];
  let after = worldCopy(w8); execSkill(after, s); anim8 = { s, f: 0, x0: w8.ex, y0: w8.ey, x1: after.ex, y1: after.ey, after };
}

function draw() {
  whiteboard();
  hudTitle('どの技を使うか：「言葉として合っているか」× 「今できるか」', '1〜4 指示を変える　スペース 次の技を 1 つ　A 自動で続ける ⇔ 止める　R 別の場面　（SayCan の考え方のおもちゃ版）');
  if (anim8) { anim8.f++; let t = Math.min(1, anim8.f / ANIM_FR), e = t * t * (3 - 2 * t); w8.ex = anim8.x0 + (anim8.x1 - anim8.x0) * e; w8.ey = anim8.y0 + (anim8.y1 - anim8.y0) * e; if (w8.held >= 0) { w8.blocks[w8.held].x = w8.ex; w8.blocks[w8.held].y = w8.ey; }
    if (t >= 1) { let a = anim8.after; w8.blocks = a.blocks; w8.held = a.held; w8.ex = a.ex; w8.ey = a.ey; hist8.push(anim8.s); anim8 = null; scores8 = chooseSkill(w8, INSTRS8[instr8], hist8); } }
  else if (auto8 && ++wait8 > 30) { wait8 = 0; stepSkill(); }
  let finished = hist8.length && hist8[hist8.length - 1].kind === 3;
  if (finished && auto8 && ++wait8 > 150) restart8();
  // ---- 机
  let vw = { x: 30, y: 150, s: 480 };
  drawTable(vw, w8);
  stroke(...MGREEN, 160); strokeWeight(2); noFill(); let r = REACH * vw.s * 2; arc(tX(vw, BASE8[0]), tY(vw, BASE8[1]), r, r, PI + 0.35, TWO_PI - 0.35);
  note('緑の弧 = 手が届く範囲（奥のブロックはつかめない → 先に手前へ押す）', 30, 660, MGREEN, 13);
  note('指示（1〜4）：「' + INSTRS8[instr8] + '」', 30, 112, INK, 18);
  note(finished ? '終わり（' + (hist8.length - 1) + ' 個の技）' : hist8.length >= 12 ? '12 個で打ち切り' : auto8 ? '自動で続ける（A で止める）' : 'スペースで次の技', 30, 136, finished ? MGREEN : DIMC, 14);
  // ---- 点数の表
  let tx = 560, ty = 104, rowH = 40, sc = scores8;
  note('技', tx, ty + 14, DIMC, 13); note('言葉の点数（確率）', tx + 230, ty + 14, MRED, 13); note('今できるか', tx + 410, ty + 14, MGREEN, 13); note('掛けた点数', tx + 530, ty + 14, MBLUE, 13);
  let mx = Math.max(...sc.tot, 1e-9);
  for (let i = 0; i < sc.sk.length; i++) {
    let y = ty + 30 + i * rowH, best = i === sc.best;
    if (best) { noStroke(); fill(222, 234, 252); rect(tx - 8, y - 4, 700, rowH - 4, 6); }
    note(skillName(sc.sk[i]), tx, y + 20, best ? MBLUE : INK, 14);
    noStroke(); fill(...MRED, 200); rect(tx + 230, y + 6, 160 * sc.rel[i], 18, 3); note(fmtN(sc.rel[i], 2), tx + 232 + 160 * sc.rel[i], y + 20, DIMC, 12);
    fill(...(sc.aff[i] ? MGREEN : LINEC)); rect(tx + 410, y + 6, 18, 18, 3); note(sc.aff[i] ? 'できる' : 'できない', tx + 434, y + 20, sc.aff[i] ? MGREEN : DIMC, 12);
    noStroke(); fill(...MBLUE, 200); rect(tx + 530, y + 6, 120 * sc.tot[i] / mx, 18, 3); note(fmtN(sc.tot[i], 3), tx + 535 + 120 * sc.tot[i] / mx, y + 20, DIMC, 12);
  }
  note('これまでの技：' + (hist8.length ? hist8.map(skillName).join(' → ') : '（まだない）'), tx, ty + 30 + 10 * rowH + 24, INK, 13);
  note('言葉の点数は、指示とこれまでの技の列だけを見る（机は見ない）。言語モデルの代わりに、単語の一致で点をつけるおもちゃ', tx, ty + 30 + 10 * rowH + 52, DIMC, 12);
  note('できるかは、机の上だけを見る：手が空いているか、物が机の上にあるか、手が届くか', tx, ty + 30 + 10 * rowH + 70, DIMC, 12);
  drawSelfTest();
}
function keyPressed() {
  if (['1', '2', '3', '4'].includes(key)) { instr8 = +key - 1; restart8(); }
  if (key === ' ') stepSkill();
  if (key === 'a' || key === 'A') auto8 = !auto8;
  if (key === 'r' || key === 'R') newScene8(sceneSeed8 + 1);
  return false;
}

// やってみよう
// 1. 指示 2 で、奥にあるのが赤のとき、最初に選ばれる技は？ 言葉の点数がいちばん高いのはどれ？
// 2. REACH を 1.2 にすると（全部届く）、技の列はどう変わる？
// 3. langScores の「つかむ」の点数の 2.5 を 0 にすると、「片づけて」はどう進む？
// 4. 「できるか」を 0 / 1 ではなく、距離で 0〜1 に変わるようにしてみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let probs = true; for (let ins of INSTRS8) for (let h of [[], [{ kind: 0, arg: 0 }], [{ kind: 0, arg: 0 }, { kind: 1, arg: 3 }]]) if (!near(sumOf(langScores(ins, h)), 1, 1e-12)) probs = false;
  check('言葉の点数（確率）は、どの指示・どの技の列でも合計 1', probs);
  let never = true, allDone = true, nScenes = 0;
  for (let sd = 1; sd <= 25; sd++) for (let ins of INSTRS8) {
    let w = scene8(sd), h = []; nScenes++;
    for (let k = 0; k < 12; k++) { let c = chooseSkill(w, ins, h), s = c.sk[c.best]; if (c.aff[c.best] === 0) never = false; h.push(s); if (s.kind === 3) break; execSkill(w, s); }
    if (!h.length || h[h.length - 1].kind !== 3) allDone = false;
  }
  check('25 場面 × 4 指示で、できる度合い 0 の技は一度も選ばれない', never);
  check('25 場面 × 4 指示が、どれも 12 個以内の技で「終わり」になる', allDone);
  let w = scene8(80), done = true, h = [];
  for (let k = 0; k < 12; k++) { let c = chooseSkill(w, INSTRS8[0], h), s = c.sk[c.best]; h.push(s); if (s.kind === 3) break; execSkill(w, s); }
  check('決まった場面で「机を片づけて」：終わったとき 3 つのブロックが全部箱の中', w.blocks.every((b) => b.inBox >= 0));
  let w2 = scene8(80), far = w2.blocks.find((b) => !reachable(b)), s0 = { kind: 0, arg: far ? far.col : 0 }, a0 = affordance(w2, s0); execSkill(w2, { kind: 2, arg: s0.arg });
  check('奥のブロック：つかむのはできない（0）→ 手前へ押すと、できる（1）', !!far && a0 === 0 && affordance(w2, s0) === 1);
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
// ---- 注意（アテンション）の道具。行列は Float64Array に行ごとに並べる（n 行 × d 列なら [i * d + j]）
function softmaxOf(v) {                 // ソフトマックス：exp(v − 最大) / 合計（いちばん大きい値を引いておくとあふれない）。−Infinity は重み 0
  let m = -Infinity; for (let x of v) if (x > m) m = x;
  let out = new Float64Array(v.length), s = 0;
  for (let i = 0; i < v.length; i++) { out[i] = v[i] === -Infinity ? 0 : Math.exp(v[i] - m); s += out[i]; }
  for (let i = 0; i < v.length; i++) out[i] /= s || 1;
  return out;
}
function matMul(A, B, n, k, m) {        // (n × k) · (k × m)
  let C = new Float64Array(n * m);
  for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { let a = A[i * k + t]; if (a === 0) continue; for (let j = 0; j < m; j++) C[i * m + j] += a * B[t * m + j]; }
  return C;
}
function attnFwd(X, n, d, Wq, Wk, Wv, causal, rows) {   // 1 つの頭の注意：Q = XWq, K = XWk, V = XWv, A = softmax(QKᵀ/√d)（causal なら未来に −∞）, Y = X + AV
  rows = rows || [...Array(n).keys()];                    // rows = 計算する行（クエリ）。全部でなくてもよい
  let Q = matMul(X, Wq, n, d, d), K = matMul(X, Wk, n, d, d), V = matMul(X, Wv, n, d, d), sc = 1 / Math.sqrt(d);
  let A = [], Y = new Float64Array(rows.length * d);
  rows.forEach((i, r) => {
    let s = new Float64Array(n);
    for (let j = 0; j < n; j++) { if (causal && j > i) { s[j] = -Infinity; continue; } let z = 0; for (let t = 0; t < d; t++) z += Q[i * d + t] * K[j * d + t]; s[j] = z * sc; }
    let a = softmaxOf(s); A.push(a);
    for (let t = 0; t < d; t++) { let z = X[i * d + t]; for (let j = 0; j < n; j++) z += a[j] * V[j * d + t]; Y[r * d + t] = z; }
  });
  return { X, n, d, Q, K, V, A, Y, rows, Wq, Wk, Wv };
}
function attnBwd(c, dY, gWq, gWk, gWv) {  // 逆伝播：dY（rows × d）から、重みの勾配を足し込み、dX（n × d）を返す
  let { X, n, d, Q, K, V, A, rows } = c, sc = 1 / Math.sqrt(d);
  let dQ = new Float64Array(n * d), dK = new Float64Array(n * d), dV = new Float64Array(n * d), dX = new Float64Array(n * d);
  rows.forEach((i, r) => {
    let a = A[r], dA = new Float64Array(n), dot = 0;
    for (let t = 0; t < d; t++) dX[i * d + t] += dY[r * d + t];                     // 足し算の近道（残差）
    for (let j = 0; j < n; j++) { if (a[j] === 0) continue; let z = 0; for (let t = 0; t < d; t++) { z += dY[r * d + t] * V[j * d + t]; dV[j * d + t] += a[j] * dY[r * d + t]; } dA[j] = z; dot += a[j] * z; }
    for (let j = 0; j < n; j++) { if (a[j] === 0) continue; let ds = a[j] * (dA[j] - dot) * sc;   // ソフトマックスの微分
      for (let t = 0; t < d; t++) { dQ[i * d + t] += ds * K[j * d + t]; dK[j * d + t] += ds * Q[i * d + t]; } }
  });
  for (let [dM, W, gW] of [[dQ, c.Wq, gWq], [dK, c.Wk, gWk], [dV, c.Wv, gWv]])
    for (let i = 0; i < n; i++) for (let t = 0; t < d; t++) { let g = dM[i * d + t]; if (g === 0) continue; for (let s = 0; s < d; s++) { gW[s * d + t] += X[i * d + s] * g; dX[i * d + s] += W[s * d + t] * g; } }
  return dX;
}
function layerNormOf(v) {               // レイヤー正規化：平均 0・分散 1 にそろえる（学習する倍率とずらしは省略）
  let m = meanOf(v), s = 0; for (let x of v) s += (x - m) ** 2; s = Math.sqrt(s / v.length + 1e-5);
  return Float64Array.from(v, (x) => (x - m) / s);
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MGREEN : MRED)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
