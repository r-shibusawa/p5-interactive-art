// ============================================
// 03 言葉で条件をつける ─ 「赤い 大きい 円」のような 3 つの単語を、それぞれ 8 個の数（単語ベクトル）にして足したものを条件にする。
// 単語ベクトルは最初はでたらめで、画像のネット（10 × 10 の色つき）と一緒に学習する（条件の勾配で単語ベクトルも動かす）。
// 学習データには、わざと 4 つの組み合わせ（青い三角・赤い十字・緑の円・黄色い四角）を入れない。
// それでも「青い」と「三角」を別々に覚えていれば、見たことのない「青い三角」を作れるか？ を確かめる
// 単語をトークンという数の列にするしくみや、言葉と行動を結ぶ話はシリーズ 77。ここでは単語ベクトルの足し算だけ
// クリック 単語を選ぶ　N 新しい種　スペース 学習を止める／再開　S 画像を保存
// ============================================

const RES3 = 10, NDATA3 = 1200, HID3 = 128, LR3 = 2e-3, EDIM3 = 8;   // ★ 画像の大きさ、データの数、かくれ層、学習率、単語ベクトルの長さ
const WORDS3 = ['赤い', '青い', '緑の', '黄色い', '小さい', '大きい', '円', '四角', '三角', '十字'];   // 単語の表（0〜3 色、4〜5 大きさ、6〜9 形）
const HELD3 = [[1, 2], [0, 3], [2, 0], [3, 1]];   // ★ 学習で見せない［色, 形］の組
const NGEN3 = 8;
let set3, net3, wvec3, wm3, wv3, wt3 = 0, steps3 = 0, losses3 = [], run3 = true;
let pick3 = [1, 1, 2], seed3 = 1, gen3 = [], res3 = null, cellRes3 = {}, inkSet3 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
  set3 = makeShapeSet(NDATA3, 3, { res: RES3, rgb: true, nShape: 4, allow: (s) => !isHeld3(s.col, s.shape) });
  inkSet3 = set3.xs.map(inkOf3);
  net3 = mlpNew([3 * RES3 * RES3 + TFEAT + EDIM3, HID3, HID3, 3 * RES3 * RES3], 31);
  initWords3(32);
  seedRng(303); newGen3();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function isHeld3(c, s) { return HELD3.some((h) => h[0] === c && h[1] === s); }
function initWords3(seed) { rngPush(seed); wvec3 = WORDS3.map(() => { let v = new Float64Array(EDIM3); for (let k = 0; k < EDIM3; k++) v[k] = 0.5 * randn(); return v; }); rngPop(); wm3 = wvec3.map(() => new Float64Array(EDIM3)); wv3 = wvec3.map(() => new Float64Array(EDIM3)); wt3 = 0; }
function wordIds3(col, size, shape) { return [col, 4 + size, 6 + shape]; }
function phraseVec3(ids) { let v = new Float64Array(EDIM3); for (let id of ids) for (let k = 0; k < EDIM3; k++) v[k] += wvec3[id][k]; return v; }   // 単語ベクトルの和
function trainStep3() {
  let conds = set3.specs.map((s) => phraseVec3(wordIds3(s.col, s.size, s.shape))), gw = wvec3.map(() => new Float64Array(EDIM3));
  let l = diffTrainBatch(net3, set3.xs, conds, 16, steps3 < 7000 ? LR3 : LR3 / 3, {
    onCondGrad: (i, g) => { let s = set3.specs[i]; for (let id of wordIds3(s.col, s.size, s.shape)) for (let k = 0; k < EDIM3; k++) gw[id][k] += g[k]; } });
  wt3++; for (let w = 0; w < WORDS3.length; w++) adamUpdate(wvec3[w], gw[w], wm3[w], wv3[w], LR3, wt3, 1 / 16);   // 単語ベクトルも Adam で
  losses3.push(l); steps3++;
}
function newGen3() {
  let c = phraseVec3(wordIds3(pick3[0], pick3[1], pick3[2]));
  gen3 = []; for (let k = 0; k < NGEN3; k++) { let ch = chainNew(3 * RES3 * RES3, seed3 * 50 + k); ch.cond = c; gen3.push(ch); }
  res3 = null;
}
function inkOf3(x) { let P = RES3 * RES3, o = new Float64Array(P); for (let i = 0; i < P; i++) o[i] = Math.max((1 - x[i]) / 2, (1 - x[P + i]) / 2, (1 - x[2 * P + i]) / 2); return o; }   // 色によらない「インクの濃さ」
function judgeColor3(x) {                // インクの濃いところの平均の色に、いちばん近い色
  let P = RES3 * RES3, ink = inkOf3(x), m = [0, 0, 0], ws = 0;
  for (let i = 0; i < P; i++) { let w = ink[i] * ink[i]; ws += w; for (let ch = 0; ch < 3; ch++) m[ch] += w * (x[ch * P + i] + 1) / 2; }
  if (ws < 1e-9) return -1;
  let best = 0, bd = Infinity;
  for (let c = 0; c < 4; c++) { let d = 0; for (let ch = 0; ch < 3; ch++) { let pc = m[ch] / ws; d += (pc - INK_RGB[c][ch]) ** 2; } if (d < bd) { bd = d; best = c; } }
  return best;
}
function judgeShape3(x, inks, specs) { return specs[nearestIdx(inkOf3(x), inks).i].shape; }   // インクの形がいちばん近い学習画像の形

function draw() {
  wallBg();
  hudTitle('言葉で条件をつける：単語ベクトルの和で「' + WORDS3[pick3[0]] + ' ' + WORDS3[4 + pick3[1]] + ' ' + WORDS3[6 + pick3[2]] + '」', 'クリック 単語を選ぶ　N 新しい種　スペース 学習を止める／再開　S 画像を保存');
  if (run3) for (let k = 0; k < 2; k++) trainStep3();
  let done = chainsAdvance(gen3, (x, t) => predEps(net3, x, t, gen3[0].cond), 24);
  if (done && !res3) { res3 = { col: 0, shp: 0 }; for (let c of gen3) { if (judgeColor3(c.x) === pick3[0]) res3.col++; if (judgeShape3(c.x, inkSet3, set3.specs) === pick3[2]) res3.shp++; } cellRes3[pick3[0] + ',' + pick3[2]] = res3; }
  // ---- 単語のボタン
  let groups = [['色', 0, 4], ['大きさ', 4, 2], ['形', 6, 4]];
  for (let g = 0; g < 3; g++) {
    let y = 110 + g * 46; note(groups[g][0], 30, y + 22, DIMC, 14);
    for (let k = 0; k < groups[g][2]; k++) {
      let x = 100 + k * 96, on = pick3[g] === k;
      stroke(...(on ? BLUE : LINEC)); strokeWeight(on ? 2 : 1); fill(...(on ? BLUE : PANEL)); rect(x, y, 86, 32, 16);
      noStroke(); fill(...(on ? PANEL : INK)); textSize(15); textAlign(CENTER, CENTER); text(WORDS3[groups[g][1] + k], x + 43, y + 16);
    }
  }
  let held = isHeld3(pick3[0], pick3[2]);
  note(held ? '★ この色と形の組み合わせは、学習データに 1 枚もない' : 'この組み合わせは学習データにある', 30, 268, held ? ORANGE : DIMC, 15);
  // ---- 生成した絵
  note('生成（同じ条件で ' + NGEN3 + ' 枚。種 ' + seed3 + '）', 30, 304, INK, 14);
  for (let k = 0; k < NGEN3; k++) drawPix(gen3[k].x, 30 + (k % 4) * 100, 316 + Math.floor(k / 4) * 100, 88, RES3, true);
  if (res3) { note('色が「' + WORDS3[pick3[0]] + '」になった ' + res3.col + ' / ' + NGEN3 + '　　形が「' + WORDS3[6 + pick3[2]] + '」になった ' + res3.shp + ' / ' + NGEN3, 30, 538, INK, 15); }
  else note('生成中…', 30, 538, DIMC, 15);
  note('（色 = インクの平均の色にいちばん近い色、形 = インクの形がいちばん近い学習画像の形で判定）', 30, 560, DIMC, 12);
  // ---- 右：組み合わせの表
  let tx = 560, ty = 128, cw = 120, chh = 64;
  note('色 × 形の組み合わせ（オレンジの枠 = 学習で見せていない）', tx, ty - 14, INK, 14);
  for (let s = 0; s < 4; s++) { noStroke(); fill(...INK); textSize(14); textAlign(CENTER, BASELINE); text(WORDS3[6 + s], tx + 80 + s * cw + cw / 2, ty + 8); }
  for (let c = 0; c < 4; c++) {
    let y = ty + 18 + c * (chh + 6); noStroke(); fill(...INK); textSize(14); textAlign(LEFT, CENTER); text(WORDS3[c], tx, y + chh / 2);
    for (let s = 0; s < 4; s++) {
      let x = tx + 80 + s * cw, hd = isHeld3(c, s), r = cellRes3[c + ',' + s], cur = pick3[0] === c && pick3[2] === s;
      stroke(...(hd ? ORANGE : LINEC)); strokeWeight(hd ? 3 : 1); fill(...(cur ? [232, 238, 247] : PANEL)); rect(x + 4, y, cw - 8, chh, 6);
      noStroke(); textAlign(CENTER, CENTER); textSize(12); fill(...DIMC); text(hd ? '見せていない' : '学習にある', x + cw / 2, y + 16);
      if (r) { fill(...INK); textSize(13); text('色 ' + r.col + '/' + NGEN3 + '　形 ' + r.shp + '/' + NGEN3, x + cw / 2, y + 42); }
    }
  }
  let yb = ty + 18 + 4 * (chh + 6) + 20;
  note('条件 = 単語ベクトル（色）+ 単語ベクトル（大きさ）+ 単語ベクトル（形）', tx, yb, INK, 14);
  note('「青い」は青い円・四角・十字から、「三角」は赤・緑・黄色の三角から学ぶ。', tx, yb + 24, DIMC, 13);
  note('足し算で組み合わせるので、見たことのない組み合わせも作れることがある（いつもではない）', tx, yb + 44, DIMC, 13);
  note('学習 ' + steps3 + ' 回' + (run3 ? '' : '（止めています）') + '　損失 ' + fmtN(meanOf(losses3.slice(-50)), 4) + '　目安 10000 回（色つきなので 01 より時間がかかる）', tx, yb + 78, DIMC, 13);
  progressBar(tx, yb + 92, 480, steps3 / 10000);
  drawSelfTest();
}
function mousePressed() {
  for (let g = 0; g < 3; g++) for (let k = 0; k < (g === 1 ? 2 : 4); k++) {
    let x = 100 + k * 96, y = 110 + g * 46;
    if (mouseX >= x && mouseX <= x + 86 && mouseY >= y && mouseY <= y + 32) { pick3[g] = k; newGen3(); }
  }
}
function keyPressed() {
  if (key === 'n' || key === 'N') { seed3++; newGen3(); }
  if (key === ' ') run3 = !run3;
  if (key === 's' || key === 'S') saveCanvas('text_conditioning', 'png');
  return false;
}

// やってみよう
// 1. 学習が 8000 回をこえたら、「青い 三角」「赤い 十字」を作ってみよう。色と形、どちらが合いやすい？
// 2. 学習にある組み合わせ（青い 円）と、ない組み合わせ（青い 三角）で、当たる枚数をくらべよう
// 3. ★ HELD3 に組を足して、見せない組み合わせを増やすと？ 1 つの色の三角を全部見せないと？
// 4. 本物の画像生成 AI では、言葉はもっと長い文で、単語ベクトルは何百・何千個の数。足し算ではなくアテンション（06）で使う

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let opt = { res: RES3, rgb: true, nShape: 4, allow: (s) => !isHeld3(s.col, s.shape) };
  let a = makeShapeSet(600, 3, opt), b = makeShapeSet(600, 3, opt), seen = {};
  for (let s of a.specs) seen[s.col + ',' + s.shape] = true;
  let heldAbsent = HELD3.every((h) => !seen[h[0] + ',' + h[1]]), others = 0;
  for (let c = 0; c < 4; c++) for (let s = 0; s < 4; s++) if (!isHeld3(c, s) && seen[c + ',' + s]) others++;
  check('学習データ：見せない 4 つの組は 0 枚、ほかの 12 の組はどれも入っている', heldAbsent && others === 12);
  check('学習データ：同じ種なら同じ（整数のハッシュ）', intHash(a.xs) === intHash(b.xs));
  initWords3(32);
  let p1 = phraseVec3([1, 5, 8]), p2 = phraseVec3([8, 1, 5]);
  check('単語ベクトルの和は、単語の順番によらない', intHash([p1]) === intHash([p2]));
  // 単語ベクトルの勾配 = 差分（ネットを通した損失で）
  let tn = mlpNew([3 * RES3 * RES3 + TFEAT + EDIM3, 16, 16, 3 * RES3 * RES3], 6), x0 = a.xs[0], ids = wordIds3(a.specs[0].col, a.specs[0].size, a.specs[0].shape);
  rngPush(12); let ep = randnVec(x0.length); rngPop(); let xt = noisyAt(x0, 15, ep);
  let lossW = () => { let o = mlpOut(tn, denoiserIn(xt, 15, phraseVec3(ids))), s = 0; for (let i = 0; i < o.length; i++) s += (o[i] - x0[i]) ** 2; return s; };
  let ac = mlpForward(tn, denoiserIn(xt, 15, phraseVec3(ids))), gd = ac[3].map((v, i) => 2 * (v - x0[i]));
  let dIn = mlpBackward(tn, ac, gd), gc = dIn.subarray(x0.length + TFEAT), worst = 0;
  for (let k = 0; k < EDIM3; k++) {
    let w0 = wvec3[ids[2]][k]; wvec3[ids[2]][k] = w0 + 1e-5; let lp = lossW(); wvec3[ids[2]][k] = w0 - 1e-5; let lm = lossW(); wvec3[ids[2]][k] = w0;
    worst = Math.max(worst, relErr((lp - lm) / 2e-5, gc[k]));
  }
  check('単語ベクトルの勾配（条件の入口の勾配）= 差分（相対誤差 ' + worst.toExponential(1) + ' < 1e-4）', worst < 1e-4);
  let all = makeShapeSet(200, 33, { res: RES3, rgb: true, nShape: 4 }), okc = 0, oks = 0, inks = a.xs.map(inkOf3), nh = 0, okh = 0;
  for (let i = 0; i < all.xs.length; i++) {
    let sp = all.specs[i]; if (judgeColor3(all.xs[i]) === sp.col) okc++;
    let js = judgeShape3(all.xs[i], inks, a.specs) === sp.shape; if (js) oks++;
    if (isHeld3(sp.col, sp.shape)) { nh++; if (js) okh++; }
  }
  check('判定：本物の図形 200 枚で、色は 95% 以上・形は 85% 以上当たる（色 ' + okc + '、形 ' + oks + '）', okc >= 190 && oks >= 170);
  check('形の判定は、見せていない組み合わせの本物の図形でも 80% 以上当たる（' + okh + ' / ' + nh + '）', nh >= 20 && okh >= 0.8 * nh);
  reportSelfTest();
}

// ==================================================
// ここから下は「生成 AI の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（ギャラリーの白い壁：グラファイトの文字、作品ラベルの青、合図のオレンジ）
const WALL = [245, 243, 239];            // 背景（白い壁）
const INK = [40, 42, 47];                // 文字（グラファイト）
const BLUE = [47, 92, 154], ORANGE = [226, 106, 28], OKC = [38, 128, 84], BADC = [196, 52, 40];
const DIMC = [118, 121, 128], PANEL = [255, 255, 255], LINEC = [214, 209, 200], PAPER = [251, 250, 247];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, 6); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
function wallBg() { background(...WALL); noStroke(); fill(232, 229, 223); rect(0, height - 6, width, 6); }   // 白い壁と、下に床のふち
function progressBar(x, y, w, v, label) {   // 学習の進み具合（0〜1）
  noStroke(); fill(...LINEC); rect(x, y, w, 8, 4); fill(...BLUE); rect(x, y, w * clampv(v, 0, 1), 8, 4);
  if (label) note(label, x, y - 6, DIMC, 12);
}
function arrowLine(x1, y1, x2, y2, hs) { // 矢印（色は今の stroke）
  let L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 0.5)) return;
  let ux = (x2 - x1) / L, uy = (y2 - y1) / L; hs = hs || 8;
  line(x1, y1, x2 - ux * hs * 0.6, y2 - uy * hs * 0.6);
  let c = drawingContext.strokeStyle; drawingContext.save(); drawingContext.fillStyle = c; drawingContext.beginPath();
  drawingContext.moveTo(x2, y2); drawingContext.lineTo(x2 - ux * hs - uy * hs * 0.5, y2 - uy * hs + ux * hs * 0.5); drawingContext.lineTo(x2 - ux * hs + uy * hs * 0.5, y2 - uy * hs - ux * hs * 0.5);
  drawingContext.closePath(); drawingContext.fill(); drawingContext.restore();
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ絵・同じ学習をくり返せる）
let rngState = 1;
function seedRng(s) { rngState = (s >>> 0) || 1; }
function rnd() {                       // 0〜1 の一様乱数
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rndRange(a, b) { return a + (b - a) * rnd(); }
function rndInt(n) { return Math.min(n - 1, Math.floor(rnd() * n)); }
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function randnVec(n) { let o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = randn(); return o; }
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな図形の画像（学習データ）。本物の画像は使わず、ここで 1 枚ずつ描いて作る
// 値は −1（紙の白）〜 +1（インク）。色つきは R, G, B の 3 面（白い紙 = +1, +1, +1）
const SHAPE_NAMES = ['円', '四角', '三角', '十字', '線'];
const SIZE_NAMES = ['小さい', '大きい'];
const COLOR_NAMES = ['赤い', '青い', '緑の', '黄色い'];
const INK_RGB = [[0.80, 0.16, 0.13], [0.14, 0.32, 0.74], [0.10, 0.56, 0.30], [0.94, 0.72, 0.06]];   // 0〜1
function randomSpec(nShape) {          // 乱数を引く順番はいつも同じ：形 → 大きさ → 色 → ずれ x → ずれ y → 向き
  return { shape: rndInt(nShape || 5), size: rndInt(2), col: rndInt(4), jx: rndRange(-1, 1), jy: rndRange(-1, 1), ang: rndInt(4) };
}
function insideShape(sp, dx, dy, s) {  // 中心からのずれ (dx, dy)（y は下向き）、半分の大きさ s
  if (sp.shape === 0) return dx * dx + dy * dy <= s * s;
  if (sp.shape === 1) return Math.abs(dx) <= 0.82 * s && Math.abs(dy) <= 0.82 * s;
  if (sp.shape === 2) return dy >= -s && dy <= 0.8 * s && Math.abs(dx) <= (dy + s) / 1.8;
  if (sp.shape === 3) return (Math.abs(dx) <= 0.32 * s && Math.abs(dy) <= s) || (Math.abs(dy) <= 0.32 * s && Math.abs(dx) <= s);
  if (sp.shape === 5) { let r2 = dx * dx + dy * dy; return r2 <= s * s && r2 >= 0.36 * s * s; }   // 輪（08 の「新しい作風」でだけ使う）
  let a = (sp.ang * Math.PI) / 4, al = dx * Math.cos(a) + dy * Math.sin(a), pe = -dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(al) <= 1.1 * s && Math.abs(pe) <= Math.max(0.6, 0.26 * s);
}
function coverOf(sp, res) {            // 各ピクセルのうち図形がおおう割合（4 × 4 の点で数える）→ 長さ res × res
  let c = new Float64Array(res * res), s = res * (sp.size ? 0.36 : 0.23), cx = res / 2 + sp.jx, cy = res / 2 + sp.jy;
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    let n = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) if (insideShape(sp, x + (sx + 0.5) / 4 - cx, y + (sy + 0.5) / 4 - cy, s)) n++;
    c[y * res + x] = n / 16;
  }
  return c;
}
function makeSprite(sp, res, rgb) {    // rgb なら長さ 3·res²（R の面、G の面、B の面）
  let c = coverOf(sp, res), P = res * res;
  if (!rgb) { let o = new Float64Array(P); for (let i = 0; i < P; i++) o[i] = 2 * c[i] - 1; return o; }
  let o = new Float64Array(3 * P), ink = INK_RGB[sp.col];
  for (let ch = 0; ch < 3; ch++) for (let i = 0; i < P; i++) o[ch * P + i] = 2 * ((1 - c[i]) + c[i] * ink[ch]) - 1;
  return o;
}
function makeShapeSet(n, seed, opt) {  // opt = { res, rgb, nShape, weights（形ごとの割合）, allow(spec) → 使うか }
  opt = opt || {}; let res = opt.res || 12, out = [], specs = [];
  rngPush(seed);
  for (let tries = 0; out.length < n && tries < n * 50; tries++) {
    let sp = randomSpec(opt.nShape);
    if (opt.weights) {                 // 形を割合で選び直す（乱数を 1 つ余分に引く）
      let u = rnd(), acc = 0, tot = sumOf(opt.weights);
      for (let k = 0; k < opt.weights.length; k++) { acc += opt.weights[k] / tot; if (u < acc || k === opt.weights.length - 1) { sp.shape = k; break; } }
    }
    if (opt.allow && !opt.allow(sp)) continue;
    specs.push(sp); out.push(makeSprite(sp, res, opt.rgb));
  }
  rngPop();
  return { xs: out, specs, res, rgb: !!opt.rgb, dim: out.length ? out[0].length : 0 };
}
function intHash(arrs) {               // 値を 1e-6 に丸めた整数の列のハッシュ（FNV-1a 32 ビット）。同じ中身なら同じ数
  let h = 0x811c9dc5;
  for (let a of arrs) for (let i = 0; i < a.length; i++) { let q = Math.round(a[i] * 1e6) | 0; for (let k = 0; k < 4; k++) { h ^= (q >>> (8 * k)) & 255; h = Math.imul(h, 16777619) >>> 0; } }
  return h >>> 0;
}
// ---- 小さな画像を大きく描く（1 ピクセル = 1 マス。ぼかさない）
let pixBuf = {};
function drawPix(arr, x, y, sz, res, rgb) {
  let k = res + (rgb ? 'c' : 'g'), im = pixBuf[k], P = res * res;
  if (!im) { im = pixBuf[k] = createImage(res, res); }
  im.loadPixels();
  for (let i = 0; i < P; i++) {
    let r, g, b;
    if (rgb) { r = (arr[i] + 1) * 127.5; g = (arr[P + i] + 1) * 127.5; b = (arr[2 * P + i] + 1) * 127.5; }
    else { let t = clampv((arr[i] + 1) / 2, 0, 1); r = PAPER[0] + (INK[0] - PAPER[0]) * t; g = PAPER[1] + (INK[1] - PAPER[1]) * t; b = PAPER[2] + (INK[2] - PAPER[2]) * t; }
    im.pixels[4 * i] = clampv(r, 0, 255); im.pixels[4 * i + 1] = clampv(g, 0, 255); im.pixels[4 * i + 2] = clampv(b, 0, 255); im.pixels[4 * i + 3] = 255;
  }
  im.updatePixels();
  drawingContext.imageSmoothingEnabled = false; image(im, x, y, sz, sz); drawingContext.imageSmoothingEnabled = true;
  noFill(); stroke(...LINEC); strokeWeight(1); rect(x - 0.5, y - 0.5, sz + 1, sz + 1);
}
// ---- 小さなニューラルネット（全結合、かくれ層は ReLU、出力はそのまま）。逆伝播は手書き、学習は Adam
function mlpNew(sizes, seed) {
  let m = { sizes: sizes.slice(), L: [], t: 0 };
  rngPush(seed);
  for (let l = 0; l + 1 < sizes.length; l++) {
    let ni = sizes[l], no = sizes[l + 1], W = new Float64Array(no * ni), sc = Math.sqrt(2 / ni);
    for (let i = 0; i < W.length; i++) W[i] = randn() * sc;
    m.L.push({ ni, no, W, b: new Float64Array(no), gW: new Float64Array(no * ni), gb: new Float64Array(no),
      mW: new Float64Array(no * ni), vW: new Float64Array(no * ni), mb: new Float64Array(no), vb: new Float64Array(no) });
  }
  rngPop();
  return m;
}
function mlpForward(m, x) {            // 戻り値：各層の出力の列（最後が答え）。逆伝播で使う
  let acts = [x];
  for (let l = 0; l < m.L.length; l++) {
    let La = m.L[l], a = acts[l], o = new Float64Array(La.no), last = l === m.L.length - 1;
    for (let j = 0; j < La.no; j++) {
      let s = La.b[j], r = j * La.ni;
      for (let i = 0; i < La.ni; i++) s += La.W[r + i] * a[i];
      o[j] = last || s > 0 ? s : 0;
    }
    acts.push(o);
  }
  return acts;
}
function mlpOut(m, x) { let a = mlpForward(m, x); return a[a.length - 1]; }
function mlpBackward(m, acts, dOut) {  // 出力の勾配 dOut から、重みの勾配を足しこむ。戻り値は入力の勾配
  let d = dOut;
  for (let l = m.L.length - 1; l >= 0; l--) {
    let La = m.L[l], a = acts[l], dIn = new Float64Array(La.ni);
    for (let j = 0; j < La.no; j++) {
      let g = d[j]; if (g === 0) continue;
      let r = j * La.ni; La.gb[j] += g;
      for (let i = 0; i < La.ni; i++) { La.gW[r + i] += g * a[i]; dIn[i] += g * La.W[r + i]; }
    }
    if (l > 0) for (let i = 0; i < La.ni; i++) if (!(a[i] > 0)) dIn[i] = 0;   // ReLU
    d = dIn;
  }
  return d;
}
function mlpZeroGrad(m) { for (let La of m.L) { La.gW.fill(0); La.gb.fill(0); } }
function adamUpdate(p, g, mm, vv, lr, t, sc) {   // 1 つの配列を Adam で更新（sc = 勾配にかける数）
  let b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
  for (let i = 0; i < p.length; i++) {
    let gi = g[i] * sc; mm[i] = b1 * mm[i] + (1 - b1) * gi; vv[i] = b2 * vv[i] + (1 - b2) * gi * gi;
    p[i] -= (lr * mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8);
  }
}
function mlpAdam(m, lr, sc) { m.t++; for (let La of m.L) { adamUpdate(La.W, La.gW, La.mW, La.vW, lr, m.t, sc); adamUpdate(La.b, La.gb, La.mb, La.vb, lr, m.t, sc); } mlpZeroGrad(m); }
function mlpCopy(m) { let c = { sizes: m.sizes.slice(), t: m.t, L: [] }; for (let La of m.L) { let o = {}; for (let k in La) o[k] = La[k] && La[k].slice ? La[k].slice() : La[k]; c.L.push(o); } return c; }
// ---- 拡散モデルの道具：ノイズの予定表、時刻の特徴、学習 1 回、生成（DDPM と DDIM）
// ネットは「もとの画像 x0′」を予想し、そこから ε′ = (x_t − √ᾱ_t·x0′) / √(1 − ᾱ_t) を計算する
// （小さなネットでは、ε をそのまま当てるより、x0′ を当てるほうがずっと早く学習できる。式の上では同じもの）
const TSTEPS = 40;                     // ★ ノイズを足す段数 T
const TFEAT = 8;                       // 時刻の特徴の数（sin と cos を 4 組）
let BETA_T = [0], ABAR = [1];          // ABAR[t] = ᾱ_t = (1 − β_1)…(1 − β_t)
(function () {                         // コサインの予定表：ᾱ がなめらかに 1 → 0 へ
  let f = (t) => Math.cos(((t / TSTEPS + 0.008) / 1.008) * Math.PI / 2) ** 2;
  for (let t = 1; t <= TSTEPS; t++) { let b = Math.min(0.999, 1 - f(t) / f(t - 1)); BETA_T.push(b); ABAR.push(ABAR[t - 1] * (1 - b)); }
})();
function timeFeat(t) { let o = []; for (let k = 0; k < 4; k++) { let w = Math.PI * (1 << k) * t / TSTEPS; o.push(Math.sin(w), Math.cos(w)); } return o; }
function denoiserIn(xt, t, cond) {     // ネットへの入力 = ノイズ入りの画像 + 時刻の特徴 + 条件（なければ空）
  let D = xt.length, c = cond || [], v = new Float64Array(D + TFEAT + c.length), tf = timeFeat(t);
  v.set(xt, 0); for (let k = 0; k < TFEAT; k++) v[D + k] = tf[k]; for (let k = 0; k < c.length; k++) v[D + TFEAT + k] = c[k];
  return v;
}
function noisyAt(x0, t, eps) {         // 閉じた式：x_t = √ᾱ_t·x0 + √(1 − ᾱ_t)·ε
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(x0.length);
  for (let i = 0; i < x0.length; i++) o[i] = a * x0[i] + s * eps[i];
  return o;
}
function predEps(net, xt, t, cond) {   // ε′ の予想（x0′ から計算）
  let x0 = mlpOut(net, denoiserIn(xt, t, cond)), a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = (xt[i] - a * x0[i]) / s;
  return o;
}
function diffTrainBatch(net, xs, conds, B, lr, opt) {   // 学習を 1 回（B 枚）。戻り値は平均の損失 |x0′ − x0|²
  opt = opt || {}; let loss = 0, D = xs[0].length, wsum = 0;
  for (let b = 0; b < B; b++) {
    let i = opt.pick ? opt.pick() : rndInt(xs.length), t = 1 + rndInt(TSTEPS), eps = randnVec(D), w = opt.wts ? opt.wts[i] : 1;
    let c = conds ? conds[i] : null;
    if (opt.drop && rnd() < opt.drop) c = new Float64Array(c.length);   // 条件を消す（0 のベクトル = 「条件なし」）
    let acts = mlpForward(net, denoiserIn(noisyAt(xs[i], t, eps), t, c)), out = acts[acts.length - 1], g = new Float64Array(D);
    for (let k = 0; k < D; k++) { let e = out[k] - xs[i][k]; loss += (w * e * e) / D; g[k] = (2 * w * e) / D; }
    let dIn = mlpBackward(net, acts, g); wsum += w;
    if (opt.onCondGrad) opt.onCondGrad(i, dIn.subarray(D + TFEAT));      // 条件の勾配（03：単語ベクトルの学習）
  }
  mlpAdam(net, lr, 1 / B);
  return loss / Math.max(1e-12, wsum);
}
function x0FromEps(xt, eps, t) {       // ε′ から、もとの画像の予想 x0′（−1〜1 に切りそろえる）
  let a = Math.sqrt(ABAR[t]), s = Math.sqrt(1 - ABAR[t]), o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = Math.max(-1, Math.min(1, (xt[i] - s * eps[i]) / a));
  return o;
}
function ddpmStep(xt, eps, t, z) {     // 1 段もどす（DDPM）：x0′ と x_t の重みつきの和 + ノイズ（t = 1 ならノイズなし）
  let x0 = x0FromEps(xt, eps, t), ab = ABAR[t], abp = ABAR[t - 1], bt = BETA_T[t];
  let c0 = (Math.sqrt(abp) * bt) / (1 - ab), ct = (Math.sqrt(1 - bt) * (1 - abp)) / (1 - ab), sd = Math.sqrt((bt * (1 - abp)) / (1 - ab));
  let o = new Float64Array(xt.length);
  for (let i = 0; i < xt.length; i++) o[i] = c0 * x0[i] + ct * xt[i] + (t > 1 ? sd * z[i] : 0);
  return o;
}
function ddimStep(xt, eps, t, tp) {    // DDIM（ノイズを足さない）：t → tp（tp < t）へ一気に。tp = 0 なら x0′
  let x0 = x0FromEps(xt, eps, t), o = new Float64Array(xt.length), a = Math.sqrt(ABAR[tp]), s = Math.sqrt(1 - ABAR[tp]);
  for (let i = 0; i < xt.length; i++) o[i] = a * x0[i] + s * eps[i];
  return tp === 0 ? x0 : o;
}
function cfgEps(eu, ec, w) { let o = new Float64Array(eu.length); for (let i = 0; i < eu.length; i++) o[i] = eu[i] + w * (ec[i] - eu[i]); return o; }   // ガイダンスの混ぜ方
function chainNew(D, seed, tStart, x0) {   // 生成の鎖：t = tStart から 1 段ずつもどす。x0 があれば「そこにノイズを足した点」から（07・09・15）
  rngPush(seed); let z = randnVec(D), zs = []; for (let t = 0; t <= TSTEPS; t++) zs.push(randnVec(D)); rngPop();
  tStart = tStart === undefined ? TSTEPS : tStart;
  return { x: x0 ? (tStart > 0 ? noisyAt(x0, tStart, z) : x0.slice()) : z, t: tStart, zs, snaps: [] };
}
function chainStep(ch, epsFn) {        // 1 段もどす。epsFn(x, t) → ε′。終わったら ch.t = 0
  if (ch.t <= 0) return;
  ch.x = ddpmStep(ch.x, epsFn(ch.x, ch.t), ch.t, ch.zs[ch.t]); ch.t--;
}
function chainsAdvance(chs, epsFn, budget) {   // たくさんの鎖を、合わせて budget 段だけ進める（1 フレームに少しずつ）。全部終わったら true
  let used = 0, left = true;
  while (used < budget && left) { left = false; for (let c of chs) if (c.t > 0 && used < budget) { chainStep(c, epsFn); used++; left = left || c.t > 0; } }
  return chs.every((c) => c.t === 0);
}
// ---- いちばん近い画像（総当たり）
function sqDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { let d = a[i] - b[i]; s += d * d; } return s; }
function nearestIdx(x, xs) { let bi = -1, bd = Infinity; for (let i = 0; i < xs.length; i++) { let d = sqDist(x, xs[i]); if (d < bd) { bd = d; bi = i; } } return { i: bi, d: Math.sqrt(bd / x.length) }; }   // d = 1 ピクセルあたりの差（RMS）
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-8, Math.abs(a) + Math.abs(b)); }
function gradCheckMlp(net, lossFn, picks) {   // 逆伝播の勾配と、差分 (L(w + h) − L(w − h)) / 2h をくらべる → いちばん大きい相対誤差
  let worst = 0;
  for (let [l, k] of picks) {
    let La = net.L[l], w0 = La.W[k], h = 1e-5;
    La.W[k] = w0 + h; let lp = lossFn(); La.W[k] = w0 - h; let lm = lossFn(); La.W[k] = w0;
    let fd = (lp - lm) / (2 * h);
    if (Math.abs(fd) + Math.abs(La.gW[k]) > 1e-7) worst = Math.max(worst, relErr(fd, La.gW[k]));
  }
  return worst;
}
