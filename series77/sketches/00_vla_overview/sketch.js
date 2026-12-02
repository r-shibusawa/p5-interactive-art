// ============================================
// 00 VLA の全体像 ─ カメラの画像・言葉の指示・腕の状態を、どれも「トークン（数の並び）」にして 1 列に並べ、
// 1 つのモデルに通して、最後の「行動トークン」から腕の動きを取り出す。その流れを 1 段ずつ、数の表つきで見る。
// ここの重みは学習前の乱数（流れを見るため。学習させるのは 07）。本物の VLA をうんと小さくしたおもちゃ版
// ← → 段を進める・戻す / 1〜4 指示を変える / ↑↓ 表の行を選ぶ / クリック 画像のパッチを選ぶ / R 別の場面
// ============================================

const DIM0 = 8;             // ★ トークン 1 つのベクトルの長さ
const PSZ = 4;              // ★ パッチの大きさ（4 × 4 画素 → 16 × 16 の画像は 16 枚）
const NBIN = 16;            // ★ 行動の数（−1〜1）を何個の区間に分けてトークンにするか
const INSTRS0 = ['赤いブロックを青い箱に入れて', '緑のブロックを紫の箱に入れて', '黄色いブロックを左に置いて', '机を片づけて'];   // ★ 指示
const STAGES = ['① 全体', '② 画像を切る', '③ パッチ → ベクトル', '④ 言葉 → ベクトル', '⑤ 腕の状態', '⑥ 1 列に並べる', '⑦ 正規化', '⑧ 注意', '⑨ 行動トークン'];
let stage = 0, instrIdx = 0, world0 = null, pipe = null, pimg = null, selPatch = 5, selRow = 0, sceneSeed = 77, wts = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  newScene(77);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function makeWeights(sd) {               // 学習前の乱数の重み（種 sd で決まる）
  seedRng(sd); let d = DIM0;
  return { Wp: randArr(48 * d, 0.3), E: randArr(VOCAB.length * d, 1), Ws: randArr(3 * d, 1), eAct: randArr(d, 1),
    Wq: randArr(d * d, 1 / Math.sqrt(d)), Wk: randArr(d * d, 1 / Math.sqrt(d)), Wv: randArr(d * d, 1 / Math.sqrt(d)), Wo: randArr(3 * d, 1 / Math.sqrt(d)) };
}
function newScene(sd) { sceneSeed = sd; seedRng(sd); world0 = worldRand(3, 2); wts = makeWeights(1); pipe = runPipe(world0, INSTRS0[instrIdx], wts); pimg = imgToP5(pipe.img); }
function runPipe(w, instr, P) {          // 全部の段を計算して、途中の数を全部とっておく
  let d = DIM0, img = renderScene(sceneItems(w)), patches = cutPatches(img, PSZ), rows = [], labels = [];
  let pv = patches.map((v) => { let o = new Float64Array(d); for (let t = 0; t < d; t++) { let z = 0; for (let k = 0; k < 48; k++) z += (v[k] - TABLE_RGB[k % 3] / 255) * P.Wp[k * d + t]; o[t] = z; } return o; });
  pv.forEach((v, k) => { rows.push(v); labels.push('P' + k); });
  let ids = toIds(instr), wv = ids.map((id) => P.E.slice(id * d, id * d + d));
  wv.forEach((v, k) => { rows.push(v); labels.push(VOCAB[ids[k]]); });
  let st = [w.ex - 0.5, w.ey - 0.5, w.held >= 0 ? 1 : 0], sv = new Float64Array(d);
  for (let t = 0; t < d; t++) for (let k = 0; k < 3; k++) sv[t] += st[k] * P.Ws[k * d + t];
  rows.push(sv); labels.push('状態'); rows.push(Float64Array.from(P.eAct)); labels.push('行動');
  let n = rows.length, X = new Float64Array(n * d);
  rows.forEach((v, i) => { let pe = posEnc(i, d); for (let t = 0; t < d; t++) X[i * d + t] = v[t] + pe[t]; });
  let LN = new Float64Array(n * d);
  for (let i = 0; i < n; i++) LN.set(layerNormOf(X.slice(i * d, i * d + d)), i * d);
  let at = attnFwd(LN, n, d, P.Wq, P.Wk, P.Wv, false), last = at.Y.slice((n - 1) * d, n * d), out = [];
  for (let k = 0; k < 3; k++) { let z = 0; for (let t = 0; t < d; t++) z += P.Wo[k * d + t] * last[t]; out.push(Math.tanh(z)); }
  let toks = out.map(toBin), dec = toks.map(fromBin);
  return { img, patches, pv, ids, wv, st, sv, rows, labels, n, X, LN, at, out, toks, dec };
}
function toBin(v) { return clampv(Math.floor((v + 1) / 2 * NBIN), 0, NBIN - 1); }   // −1〜1 → 0〜NBIN−1 の番号
function fromBin(k) { return -1 + (k + 0.5) * 2 / NBIN; }                         // 番号 → 区間のまん中の値

function draw() {
  whiteboard();
  hudTitle('VLA の全体像：画像・言葉・腕の状態をトークンにして並べ、行動トークンを取り出す', '← → 段を進める・戻す　1〜4 指示を変える　↑↓ 表の行を選ぶ　クリック 画像のパッチを選ぶ　R 別の場面　（重みは学習前の乱数。本物の VLA をうんと小さくしたおもちゃ版）');
  for (let i = 0; i < STAGES.length; i++) {
    let x = 30 + i * 136, on = i === stage; stroke(...(on ? MBLUE : LINEC)); strokeWeight(on ? 2 : 1); fill(...(on ? [222, 234, 252] : PANEL)); rect(x, 92, 128, 30, 6);
    noStroke(); fill(...(on ? MBLUE : DIMC)); textSize(13); textAlign(CENTER, CENTER); text(STAGES[i], x + 64, 107);
  }
  drawPix(pimg, 30, 140, 256);                       // 左：机の画像と指示
  stroke(...MRED); strokeWeight(2); noFill(); let pr = Math.floor(selPatch / 4), pc = selPatch % 4; rect(30 + pc * 64, 140 + pr * 64, 64, 64);
  note('指示（1〜4）：', 30, 424, INK, 14); note('「' + INSTRS0[instrIdx] + '」', 30, 446, MBLUE, 15);
  note('腕の状態：手先 (' + fmtN(world0.ex) + ', ' + fmtN(world0.ey) + ')、持っていない', 30, 472, DIMC, 13);
  let X0 = 320, Y0 = 140;
  if (stage === 0) drawOverview(X0, Y0);
  if (stage === 1) drawPatchTable(X0, Y0);
  if (stage === 2) { note('パッチ 48 個の数 → 掛け算と足し算（重み Wp）→ 長さ ' + DIM0 + ' のベクトル。机の色を引いてから掛ける', X0, Y0 + 8, INK, 15); drawMatrix(X0, Y0 + 30, pipe.pv, pipe.labels.slice(0, 16), 2.5, 0); }
  if (stage === 3) drawWords(X0, Y0);
  if (stage === 4) { note('腕の状態 [x − 0.5, y − 0.5, 持っているか] = [' + pipe.st.map((v) => fmtN(v)).join(', ') + ']', X0, Y0 + 8, INK, 15); note('→ 重み Ws を掛けて、長さ ' + DIM0 + ' のベクトルに', X0, Y0 + 32, DIMC, 14); drawMatrix(X0, Y0 + 50, [pipe.sv], ['状態'], 2.5, -1); }
  if (stage === 5) { note('全部を 1 列に：パッチ 16 + 単語 ' + pipe.ids.length + ' + 状態 1 + 行動 1 = ' + pipe.n + ' 個のトークン。それぞれに位置の情報（サイン・コサイン）を足す', X0, Y0 + 8, INK, 15); drawMatrix(X0, Y0 + 30, rowsOf(pipe.X), pipe.labels, 2.5, selRow); }
  if (stage === 6) drawNorm(X0, Y0);
  if (stage === 7) drawAttn(X0, Y0);
  if (stage === 8) drawAction(X0, Y0);
  drawSelfTest();
}
function rowsOf(M) { let out = []; for (let i = 0; i < pipe.n; i++) out.push(M.slice(i * DIM0, i * DIM0 + DIM0)); return out; }
function drawMatrix(x, y, rows, labels, sc, hi) {   // 行列を色と数で（青 = プラス、赤 = マイナス）
  let ch = Math.min(22, Math.floor(600 / Math.max(1, rows.length))), cw = 62;
  for (let i = 0; i < rows.length; i++) {
    if (i === hi) { noStroke(); fill(255, 236, 200); rect(x - 4, y + i * ch, 90 + cw * rows[i].length + 8, ch); }
    noStroke(); fill(...INK); textSize(Math.min(13, ch - 4)); textAlign(RIGHT, CENTER); text(labels[i], x + 84, y + i * ch + ch / 2);
    for (let t = 0; t < rows[i].length; t++) {
      let v = rows[i][t]; noStroke(); fill(...divCol(v / sc)); rect(x + 90 + t * cw, y + i * ch + 1, cw - 2, ch - 2, 3);
      fill(...INK); textAlign(CENTER, CENTER); text(fmtN(v, 2), x + 90 + t * cw + cw / 2, y + i * ch + ch / 2);
    }
  }
}
function drawOverview(x, y) {            // 流れの図
  let box = (bx, by, w, h, t, s, c) => { stroke(...c); strokeWeight(2); fill(255); rect(bx, by, w, h, 10); noStroke(); fill(...c); textSize(16); textAlign(CENTER, CENTER); text(t, bx + w / 2, by + h / 2 - (s ? 10 : 0)); if (s) { fill(...DIMC); textSize(12); text(s, bx + w / 2, by + h / 2 + 12); } };
  box(x, y + 20, 200, 64, 'カメラの画像', '16 × 16 → パッチ 16 枚', MBLUE); box(x, y + 110, 200, 64, '言葉の指示', '単語 → 番号 → ベクトル', MRED); box(x, y + 200, 200, 64, '腕の状態', '手先の位置・つかんでいるか', MGREEN);
  let tx = x + 260, ty = y + 120, cw = Math.min(20, 600 / pipe.n);
  for (let i = 0; i < pipe.n; i++) { let c = i < 16 ? MBLUE : i < 16 + pipe.ids.length ? MRED : i === pipe.n - 1 ? MORNG : MGREEN; noStroke(); fill(...c); rect(tx + i * cw, ty, cw - 3, 40, 3); }
  note('トークンの列（' + pipe.n + ' 個、どれも長さ ' + DIM0 + ' のベクトル）', tx, ty - 12, INK, 14);
  stroke(...DIMC); strokeWeight(2); for (let yy of [52, 142, 232]) arrowLine(x + 204, y + yy, tx - 8, ty + 20);
  box(tx, ty + 90, pipe.n * cw, 70, 'モデル（注意の層をくり返す）', 'どのトークンも、ほかの全部のトークンを見て自分を書きかえる', INK);
  stroke(...DIMC); arrowLine(tx + pipe.n * cw / 2, ty + 44, tx + pipe.n * cw / 2, ty + 86);
  let ax = tx + (pipe.n - 1) * cw; stroke(...MORNG); arrowLine(ax + cw / 2, ty + 164, ax + cw / 2, ty + 210);
  box(ax - 150, ty + 214, 300, 64, '行動トークン → 腕の動き', '[' + pipe.toks.join(', ') + '] → 右へ・奥へ・つかむ', MORNG);
  note('← → で 1 段ずつ中を見る。どの段も本当に計算した数', x, y + 470, DIMC, 14);
}
function drawPatchTable(x, y) {
  note('画像を ' + PSZ + ' × ' + PSZ + ' 画素のパッチに切る → 16 枚。パッチ ' + selPatch + '（左の赤い枠、クリックで選ぶ）の中身 = ' + PSZ * PSZ + ' 画素 × RGB = 48 個の数', x, y + 8, INK, 15);
  let v = pipe.patches[selPatch];
  for (let p = 0; p < PSZ * PSZ; p++) {
    let r = Math.floor(p / PSZ), c = p % PSZ, bx = x + c * 210, by = y + 40 + r * 70;
    noStroke(); fill(v[p * 3] * 255, v[p * 3 + 1] * 255, v[p * 3 + 2] * 255); rect(bx, by, 50, 50, 4);
    fill(...INK); textSize(13); textAlign(LEFT, CENTER); text('R ' + fmtN(v[p * 3]) + '\nG ' + fmtN(v[p * 3 + 1]) + '\nB ' + fmtN(v[p * 3 + 2]), bx + 58, by + 25);
  }
  note('画素の位置（行, 列）の順に R・G・B を 1 列に並べたものが、このパッチの「生の」トークン', x, y + 340, DIMC, 14);
}
function drawWords(x, y) {
  note('「' + INSTRS0[instrIdx] + '」→ 最長一致で単語に分ける → 語彙の番号 → 埋め込みの表 E の行', x, y + 8, INK, 15);
  let ch = 30;
  pipe.ids.forEach((id, i) => {
    let yy = y + 40 + i * ch; noStroke(); fill(...MRED); textSize(15); textAlign(RIGHT, CENTER); text(VOCAB[id], x + 110, yy + ch / 2);
    fill(...DIMC); textAlign(LEFT, CENTER); text('#' + id, x + 120, yy + ch / 2);
    for (let t = 0; t < DIM0; t++) { let v = pipe.wv[i][t]; fill(...divCol(v / 2.5)); rect(x + 170 + t * 62, yy + 2, 60, ch - 4, 3); fill(...INK); textSize(13); textAlign(CENTER, CENTER); text(fmtN(v), x + 200 + t * 62, yy + ch / 2); }
  });
  note('同じ単語はいつも同じベクトル（表を引くだけ）。語彙は ' + VOCAB.length + ' 語。知らない語は <?>（番号 1）になる', x, y + 60 + pipe.ids.length * ch, DIMC, 14);
}
function drawNorm(x, y) {
  let i = clampv(selRow, 0, pipe.n - 1), a = pipe.X.slice(i * DIM0, i * DIM0 + DIM0), b = pipe.LN.slice(i * DIM0, i * DIM0 + DIM0);
  note('レイヤー正規化：各トークンのベクトルを、平均 0・分散 1 にそろえる（大きさがばらばらでも、次の計算が安定する）', x, y + 8, INK, 15);
  note('行 ' + i + '「' + pipe.labels[i] + '」（↑↓ で選ぶ）　前：平均 ' + fmtN(meanOf(a), 3) + '　後：平均 ' + fmtN(meanOf(b), 3) + '、分散 ' + fmtN(meanOf(Array.from(b, (v) => v * v)), 3), x, y + 34, MBLUE, 14);
  drawMatrix(x, y + 50, [a, b], ['前', '後'], 2.5, -1);
  drawMatrix(x, y + 120, rowsOf(pipe.LN), pipe.labels, 2, i);
}
function drawAttn(x, y) {
  let n = pipe.n, A = pipe.at.A, c = Math.min(17, Math.floor(560 / n));
  note('注意：行のトークンが、列のトークンをどれだけ見るか（各行の合計 = 1）。いちばん下の行 = 行動トークン', x, y + 8, INK, 15);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { noStroke(); fill(...heatCol(A[i][j] * 3)); rect(x + 70 + j * c, y + 30 + i * c, c - 1, c - 1); }
  noStroke(); fill(...INK); textSize(Math.min(11, c - 3)); textAlign(RIGHT, CENTER);
  for (let i = 0; i < n; i++) text(pipe.labels[i], x + 66, y + 30 + i * c + c / 2);
  stroke(...MORNG); strokeWeight(2); noFill(); rect(x + 70, y + 30 + (n - 1) * c, n * c, c);
  let ax = x + 90 + n * c, last = A[n - 1];
  note('行動トークンが見たパッチ（左の画像の上にも）', ax, y + 40, MORNG, 14);
  for (let k = 0; k < 16; k++) { noStroke(); fill(...heatCol(last[k] * 6)); rect(ax + (k % 4) * 44, y + 56 + Math.floor(k / 4) * 44, 42, 42, 3); fill(...INK); textSize(11); textAlign(CENTER, CENTER); text(fmtN(last[k], 3), ax + (k % 4) * 44 + 21, y + 77 + Math.floor(k / 4) * 44); }
  for (let k = 0; k < 16; k++) { noStroke(); fill(...MORNG, 220 * clampv(last[k] * 6, 0, 1)); rect(30 + (k % 4) * 64 + 26, 140 + Math.floor(k / 4) * 64 + 26, 12, 12); }
  note('学習前なので、まだ意味のある見方ではない（07 で学習すると「赤」の場所を見るようになる）', ax, y + 250, DIMC, 13);
}
function drawAction(x, y) {
  note('行動トークンの最後のベクトル → 3 つの数（−1〜1）→ それぞれ ' + NBIN + ' 個の区間のどれか = 行動トークンの番号', x, y + 8, INK, 15);
  let names = ['右へ（x の速さ）', '奥へ（y の速さ）', 'つかむ（+）/ はなす（−）'];
  for (let k = 0; k < 3; k++) {
    let yy = y + 60 + k * 90, gx = x + 200, gw = 600; note(names[k], x, yy + 6, INK, 14);
    for (let b = 0; b < NBIN; b++) { stroke(...LINEC); strokeWeight(1); fill(...(b === pipe.toks[k] ? [255, 214, 150] : [255, 255, 255])); rect(gx + b * gw / NBIN, yy - 12, gw / NBIN, 24); }
    stroke(...MRED); strokeWeight(3); let px = gx + (pipe.out[k] + 1) / 2 * gw; line(px, yy - 18, px, yy + 18);
    note('値 ' + fmtN(pipe.out[k], 3) + ' → 番号 ' + pipe.toks[k] + ' → もどすと ' + fmtN(pipe.dec[k], 3) + '（ずれは区間の半分 ' + fmtN(1 / NBIN, 3) + ' 以下）', gx, yy + 38, DIMC, 13);
  }
  let vx = pipe.dec[0], vy = pipe.dec[1], cx = 30 + pxOf(world0.ex) * 16 + 8, cy = 140 + pyOf(world0.ey) * 16 + 8;
  stroke(...MORNG); strokeWeight(3); arrowLine(cx, cy, cx + vx * 60, cy - vy * 60, 10);
  note('左の画像のオレンジの矢印 = この行動。学習前なので、まだでたらめ', x, y + 340, DIMC, 14);
}
function mousePressed() {
  if (mouseX >= 30 && mouseX < 286 && mouseY >= 140 && mouseY < 396) selPatch = Math.floor((mouseY - 140) / 64) * 4 + Math.floor((mouseX - 30) / 64);
}
function keyPressed() {
  if (key === RIGHT_ARROW) stage = Math.min(STAGES.length - 1, stage + 1);
  if (key === LEFT_ARROW) stage = Math.max(0, stage - 1);
  if (key === UP_ARROW) selRow = Math.max(0, selRow - 1);
  if (key === DOWN_ARROW) selRow = Math.min(pipe.n - 1, selRow + 1);
  if (['1', '2', '3', '4'].includes(key)) { instrIdx = +key - 1; pipe = runPipe(world0, INSTRS0[instrIdx], wts); selRow = Math.min(selRow, pipe.n - 1); }
  if (key === 'r' || key === 'R') newScene(sceneSeed + 1);
  return false;
}

// やってみよう
// 1. 指示を 1〜4 で変えると、⑥ の列の長さ（トークンの数）はどう変わる？ 画像のトークンの数は？
// 2. PSZ を 2 にすると、パッチは何枚？ 列はどれだけ長くなる？（注意の計算は列の長さの 2 乗で増える）
// 3. ⑦ で、正規化の前と後の平均と分散をくらべよう
// 4. ⑧ の行動トークンの行は、どの種類のトークンをよく見ている？ 学習すると変わる（07）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  check('指示 → 番号 → 文に戻すと、元の文と同じ（4 つの指示）', INSTRS0.every((s) => fromIds(toIds(s)) === s && toIds(s).every((i) => i !== UNK_ID)));
  seedRng(5); let w = worldRand(3, 2), P = makeWeights(1), p = runPipe(w, INSTRS0[0], P), ok = true;
  for (let k = 0; k < 16; k++) for (let q = 0; q < 48; q++) { let y = Math.floor(k / 4) * PSZ + Math.floor(q / 3 / PSZ), x = (k % 4) * PSZ + Math.floor(q / 3) % PSZ; if (p.patches[k][q] !== p.img[(y * IMG + x) * 3 + (q % 3)]) ok = false; }
  check('16 枚のパッチを並べ直すと、元の画像とぴったり同じ', ok);
  check('トークンの数 = パッチ 16 + 単語の数 + 状態 1 + 行動 1', p.n === 16 + toIds(INSTRS0[0]).length + 2 && p.rows.length === p.n);
  let lnOk = true; for (let i = 0; i < p.n; i++) { let r = p.LN.slice(i * DIM0, i * DIM0 + DIM0), m = meanOf(r), v = meanOf(Array.from(r, (x) => (x - m) ** 2)); if (!near(m, 0, 1e-9) || !near(v, 1, 1e-3)) lnOk = false; }
  check('レイヤー正規化の後：どの行も平均 0・分散 1', lnOk);
  check('注意の重み：どの行も 0 以上で合計 1', p.at.A.every((r) => r.every((a) => a >= 0) && near(sumOf(r), 1, 1e-12)));
  let worst = 0; for (let v = -1; v <= 1; v += 0.001) worst = Math.max(worst, Math.abs(fromBin(toBin(v)) - v));
  check('行動 → 番号 → 値に戻したずれは、区間の半分以下', worst <= 1 / NBIN + 1e-12);
  let p2 = runPipe(w, INSTRS0[0], makeWeights(1));
  check('同じ種の重み・同じ場面なら、行動トークンも同じ', p2.toks.join() === p.toks.join() && p2.out.every((v, i) => v === p.out[i]));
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
// ---- 16 × 16 の机の画像を作る。物 = { kind: 0 ブロック（3 × 3 の四角）/ 1 箱（5 × 5 の枠）/ 2 手先, col, x, y }。x, y は 0〜1（y は奥が 1）
const IMG = 16;
function pxOf(x) { return clampv(Math.round(x * (IMG - 1)), 0, IMG - 1); }
function pyOf(y) { return clampv(Math.round((1 - y) * (IMG - 1)), 0, IMG - 1); }
function renderScene(items) {          // 戻り値：Float64Array(16 × 16 × 3)、値は 0〜1。番号 = (行 × 16 + 列) × 3 + 色
  let img = new Float64Array(IMG * IMG * 3);
  for (let p = 0; p < IMG * IMG; p++) for (let c = 0; c < 3; c++) img[p * 3 + c] = TABLE_RGB[c] / 255;
  let put = (px, py, rgb) => { if (px < 0 || py < 0 || px >= IMG || py >= IMG) return; for (let c = 0; c < 3; c++) img[(py * IMG + px) * 3 + c] = rgb[c] / 255; };
  for (let pass = 0; pass < 3; pass++) for (let it of items) {      // 箱 → ブロック → 手先 の順に上書き
    if (it.kind !== [1, 0, 2][pass]) continue;
    let cx = pxOf(it.x), cy = pyOf(it.y);
    if (it.kind === 1) { for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (Math.abs(dx) === 2 || Math.abs(dy) === 2) put(cx + dx, cy + dy, COLRGB[it.col]); }
    else if (it.kind === 0) { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) put(cx + dx, cy + dy, COLRGB[it.col]); }
    else { put(cx - 1, cy - 1, INK); put(cx + 1, cy - 1, INK); put(cx - 1, cy + 1, INK); put(cx + 1, cy + 1, INK); }
  }
  return img;
}
function imgToP5(img, n) {             // 画像（0〜1 の配列）→ p5 の画像（描くたびに作らず、変わったときだけ作る）
  n = n || IMG; let g = createImage(n, n); g.loadPixels();
  for (let p = 0; p < n * n; p++) { for (let c = 0; c < 3; c++) g.pixels[p * 4 + c] = clampv(img[p * 3 + c], 0, 1) * 255; g.pixels[p * 4 + 3] = 255; }
  g.updatePixels(); return g;
}
function drawPix(g, x, y, w) { noSmooth(); image(g, x, y, w, w); smooth(); stroke(...LINEC); strokeWeight(1); noFill(); rect(x, y, w, w); }
function cutPatches(img, ps) {         // 画像を ps × ps のパッチに切る。パッチ k = (行 r, 列 c) の中身を 1 列に並べたベクトル（長さ ps·ps·3）
  let n = IMG / ps, out = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let v = new Float64Array(ps * ps * 3), q = 0;
    for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) for (let ch = 0; ch < 3; ch++) v[q++] = img[((r * ps + y) * IMG + c * ps + x) * 3 + ch];
    out.push(v);
  }
  return out;
}
function posEnc(pos, d) {               // サイン・コサインの位置の情報（Transformer と同じ形の式）。長さ d
  let v = new Float64Array(d);
  for (let i = 0; i < d; i += 2) { let f = Math.pow(100, -i / d); v[i] = Math.sin(pos * f); if (i + 1 < d) v[i + 1] = Math.cos(pos * f); }
  return v;
}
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
