// ============================================
// 00 年表で見る AI とアート ─ 規則で描く最初期のコンピュータアートから、進化、GAN、拡散モデル、言葉から画像まで。
// 点をクリックすると、その出来事の説明と、このブロック（シリーズ 81〜88）のどこで、どのしくみを手で動かせるかを表示する。
// 年はたしかめられた事実だけ。作品そのものは載せない（しくみと出来事だけ）。2010 年より後は出来事が多いので、横を広げて描く
// クリック 出来事を選ぶ　← → 前後の出来事　1〜6 流れで色分け（1 規則 … 6 来歴と権利。0 で全部）　S 画像を保存
// ============================================

const FLOWS0 = [                         // 流れ（色）
  ['規則と偶然', [47, 92, 154]], ['自然のしくみと画像', [38, 128, 84]], ['進化', [150, 104, 30]],
  ['GAN と深層学習', [140, 70, 150]], ['拡散モデルと言葉', [226, 106, 28]], ['来歴と権利', [196, 52, 40]]];
const SERIES0 = { 81: 'ジェネラティブアートの源流', 82: 'ノイズで描く', 83: 'かたちを育てる', 84: '色・線・構図', 85: 'シェーダーと距離関数', 86: '画像を素材にする', 87: '進化と学習でつくる', 88: '生成 AI 時代のアート' };
const EVENTS0 = [                        // ［年, 表示する年, 見出し, 流れ, シリーズ, 説明］
  [1965, '1965', '最初期のコンピュータアート展', 0, 81, 'シュトゥットガルト（2 月・11 月）とニューヨーク（4 月）で、プログラムで描いた図が展示された'],
  [1968, '1968', 'サイバネティック・セレンディピティ', 0, 81, 'ロンドン ICA の展覧会。機械と偶然と芸術をあつかった。同じ年、指示に基づく壁画やコンピュータで描く作家の試みも始まる'],
  [1972, '1970 年代〜', 'AARON（ハロルド・コーエン）', 0, 81, '絵を描くプログラムを、作家が数十年かけて育てた。「規則を書く人」と「描く機械」の関係'],
  [1976, '1976', 'フロイド–スタインバーグのディザ', 1, 86, '少ない色で明るさを表す方法。誤差をとなりに配る'],
  [1981, '1981', '拡散律速凝集（DLA）', 1, 83, '粒が歩き回ってくっつくだけで、枝のような形が育つ'],
  [1985, '1985', 'パーリンノイズ', 1, 82, 'なめらかな乱れを作るノイズ。CG の質感づくりに広く使われた（1997 年にアカデミー科学技術賞）'],
  [1986, '1986', 'バイオモルフ（ドーキンス）', 2, 87, '人が気に入った形を選ぶと、少しずつ変わった子が生まれる「選んで育てる」進化'],
  [1991, '1991', '人工進化による CG（カール・シムズ）', 2, 87, '式そのものを進化させて、絵や動きを作る'],
  [1996, '1996', 'スフィアトレーシング・ウォーリーノイズ', 1, 85, '距離の関数で 3D を描く方法と、細胞のような模様のノイズ'],
  [2001, '2001', 'Processing・シンプレックスノイズ', 1, 82, 'アートのためのプログラミング環境（2013 年には p5.js）。速いノイズ'],
  [2007, '2007', 'CPPN・空間コロニゼーション・ポアソンディスク', 2, 87, '座標から色を出すネットワーク、枝分かれの成長、すき間のそろった点の置き方'],
  [2013, '2013', 'p5.js・Shadertoy', 1, 85, 'ブラウザで書けるアートの道具と、シェーダーを見せ合う場'],
  [2014, '2014', 'GAN（敵対的生成ネットワーク）', 3, 87, '作る役と見分ける役を競わせて、本物らしい画像を作る'],
  [2015, '2015', 'DeepDream・スタイル変換', 3, 86, 'ネットワークの中身を絵にする試みと、写真を別の画風に変える方法'],
  [2016, '2016', 'Wave Function Collapse', 1, 83, 'となりどうしの決まりを守って、模様をうめていく（2007 年の model synthesis が源流）'],
  [2017, '2017', 'Transformer', 4, 88, 'アテンションで、文の単語どうしの関係を学ぶしくみ。のちに画像生成の言葉の部分にも使われる（06）'],
  [2018, '2018', 'GAN による肖像画が落札', 3, 87, 'クリスティーズのオークションで、GAN で作った肖像画が落札された（10 月）'],
  [2020, '2020', '拡散モデル DDPM', 4, 88, 'ノイズを少しずつ取りのぞいて画像を作る（01・02）。同じ年、コードで作品を発行するしくみ（Art Blocks）も始まる（13）'],
  [2021, '2021', 'DALL·E・CLIP・潜在拡散モデル', 4, 88, '言葉から画像（1 月）、画像と言葉を結ぶ（04）、小さな潜在空間で拡散する（05、12 月の論文）'],
  [2021.3, '2021', 'C2PA（来歴の標準）', 5, 88, 'コンテンツの来歴を記録する標準をつくる団体ができた（2 月）。12 の「来歴の鎖」の本物版'],
  [2022, '2022', '言葉から画像が広がる', 4, 88, 'DALL·E 2（4 月）、Midjourney のオープンベータ（7 月）、Stable Diffusion の公開（8 月）。フローマッチングの論文も'],
  [2023, '2023', 'Glaze（学習への抵抗）', 5, 88, '作家の絵が学習に使われても、画風をまねされにくくするツール（シカゴ大学、3 月）'],
  [2024, '2024', 'Nightshade・文化庁の考え方', 5, 88, 'Nightshade（1 月）。文化庁「AI と著作権に関する考え方について」（3 月、法的拘束力はない整理）']];
let sel0 = 18, flow0 = -1, lay0 = null;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  selfTest();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); lay0 = null; }
function yearX(y, x0, x1) {              // 年 → 横の位置。1960〜2010 年は 40%、2010〜2025 年は 60% の幅
  let mid = x0 + 0.4 * (x1 - x0);
  return y <= 2010 ? x0 + ((y - 1960) / 50) * (mid - x0) : mid + ((Math.min(y, 2025) - 2010) / 15) * (x1 - mid);
}
function layout0(x0, x1, axisY, sz) {    // ラベルの置き場所：左から順に、重ならない段を上下交互に探す
  textSize(sz); let lanes = [], out = [];
  for (let i = 0; i < EVENTS0.length; i++) {
    let e = EVENTS0[i], x = yearX(e[0], x0, x1), w = Math.max(textWidth(e[2]), textWidth(e[1])) + 16, h = 40, L = 0;
    while (true) { let up = L % 2 === 0, k = Math.floor(L / 2), y = up ? axisY - 60 - k * 50 : axisY + 26 + k * 50, lx = Math.min(x1 - w, Math.max(x0, x - 10));
      if (!lanes[L] || lanes[L] < lx - 6) { lanes[L] = lx + w; out.push({ i, x, lx, y, w, h }); break; } L++; if (L > 20) { out.push({ i, x, lx, y: axisY + 400, w, h }); break; } }
  }
  return out;
}
function hitEvent(mx, my, lay, axisY) {  // クリックした出来事の番号（なければ −1）：ラベルの箱か、軸の上の点
  for (let b of lay) if (mx >= b.lx && mx <= b.lx + b.w && my >= b.y && my <= b.y + b.h) return b.i;
  for (let b of lay) if (Math.hypot(mx - b.x, my - axisY) <= 7) return b.i;
  return -1;
}

function draw() {
  wallBg();
  hudTitle('年表で見る AI とアート：規則 → 進化 → GAN → 拡散モデル → 言葉から画像', 'クリック 出来事を選ぶ　← → 前後の出来事　1〜6 流れで色分け（0 で全部）　S 画像を保存');
  let x0 = 50, x1 = width - 50, axisY = 330;
  if (!lay0) lay0 = layout0(x0, x1, axisY, 13);
  // 軸と年
  stroke(...LINEC); strokeWeight(4); line(x0, axisY, x1, axisY);
  for (let y = 1960; y <= 2025; y += y < 2010 ? 10 : 5) { let x = yearX(y, x0, x1); stroke(...DIMC); strokeWeight(1); line(x, axisY - 6, x, axisY + 6); note(String(y), x - 14, axisY + 20, DIMC, 11); }
  noStroke(); fill(...DIMC); textSize(11); textAlign(CENTER, BASELINE); text('2010 年から横を広げて描く →', yearX(2010, x0, x1) + 90, axisY - 10);
  // ラベル
  for (let b of lay0) {
    let e = EVENTS0[b.i], col = FLOWS0[e[3]][1], dim = flow0 >= 0 && e[3] !== flow0, on = b.i === sel0, a = dim ? 60 : 255;
    stroke(col[0], col[1], col[2], dim ? 40 : 140); strokeWeight(1); line(b.x, axisY, b.x, b.y < axisY ? b.y + b.h : b.y);
    stroke(col[0], col[1], col[2], a); strokeWeight(on ? 3 : 1); fill(on ? [col[0], col[1], col[2], 40] : [255, 255, 255, dim ? 120 : 255]); rect(b.lx, b.y, b.w, b.h, 6);
    noStroke(); fill(col[0], col[1], col[2], a); textSize(11); textAlign(LEFT, BASELINE); text(e[1], b.lx + 8, b.y + 15);
    fill(INK[0], INK[1], INK[2], a); textSize(13); text(e[2], b.lx + 8, b.y + 33);
    noStroke(); fill(col[0], col[1], col[2], a); circle(b.x, axisY, on ? 14 : 9);
  }
  // 凡例
  for (let k = 0; k < FLOWS0.length; k++) { let x = 50 + k * 196, on = flow0 === k || flow0 < 0; noStroke(); fill(...FLOWS0[k][1], on ? 255 : 70); rect(x, 96, 14, 14, 3); note((k + 1) + ' ' + FLOWS0[k][0], x + 20, 108, on ? INK : DIMC, 12); }
  // 選んだ出来事
  let e = EVENTS0[sel0], col = FLOWS0[e[3]][1], py = 620;
  stroke(...col); strokeWeight(2); fill(...PANEL); rect(40, py, width - 80, 150, 8);
  noStroke(); fill(...col); textSize(15); textAlign(LEFT, BASELINE); text(e[1] + '　' + FLOWS0[e[3]][0], 60, py + 30);
  fill(...INK); textSize(20); text(e[2], 60, py + 60);
  fill(...INK); textSize(14); textWrap(CHAR); text(e[5], 60, py + 76, width - 140);
  note('このブロックでは → シリーズ ' + e[4] + '「' + SERIES0[e[4]] + '」' + (e[4] === 88 ? '（このシリーズ）' : ''), 60, py + 136, col, 14);
  drawSelfTest();
}
function mousePressed() { let k = hitEvent(mouseX, mouseY, lay0 || [], 330); if (k >= 0) sel0 = k; }
function keyPressed() {
  if (key === RIGHT_ARROW) sel0 = Math.min(EVENTS0.length - 1, sel0 + 1);
  if (key === LEFT_ARROW) sel0 = Math.max(0, sel0 - 1);
  if (key >= '1' && key <= '6') flow0 = +key - 1;
  if (key === '0') flow0 = -1;
  if (key === 's' || key === 'S') saveCanvas('ai_art_timeline', 'png');
  return false;
}

// やってみよう
// 1. 5（拡散モデルと言葉）だけを色分けしよう。どの年に集まっている？
// 2. 1965 年と 2022 年の出来事で、「規則を書く人」と「絵を作る機械」の関係はどう変わった？
// 3. 6（来歴と権利）の出来事は、なぜ 2021 年より後に集まっているのだろう？
// 4. ★ EVENTS0 に、自分が知っている出来事を足してみよう（年は、たしかめてから）

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  let sorted = true; for (let i = 1; i < EVENTS0.length; i++) if (EVENTS0[i][0] < EVENTS0[i - 1][0]) sorted = false;
  check('出来事は年の順に並んでいる（' + EVENTS0.length + ' 個）', sorted && EVENTS0.length >= 20);
  check('どの出来事も、流れ（6 つ）とシリーズ（81〜88）が決まっている', EVENTS0.every((e) => e[3] >= 0 && e[3] < FLOWS0.length && SERIES0[e[4]] && e[5].length > 10));
  let mono = true; for (let y = 1960; y < 2025; y++) if (!(yearX(y + 1, 0, 1000) > yearX(y, 0, 1000))) mono = false;
  check('年 → 横の位置は、年が進むほど右（1960 → 左はし、2025 → 右はし）', mono && yearX(1960, 0, 1000) === 0 && yearX(2025, 0, 1000) === 1000);
  let lay = layout0(50, 1230, 330, 13), over = 0;
  for (let a = 0; a < lay.length; a++) for (let b = a + 1; b < lay.length; b++) { let p = lay[a], q = lay[b]; if (p.lx < q.lx + q.w && q.lx < p.lx + p.w && p.y < q.y + q.h && q.y < p.y + p.h) over++; }
  check('ラベルの箱は 1 つも重ならない（' + lay.length + ' 個の箱を総当たり）', lay.length === EVENTS0.length && over === 0);
  let hit = true; for (let b of lay) if (hitEvent(b.lx + b.w / 2, b.y + b.h / 2, lay, 330) !== b.i) hit = false;
  check('どのラベルの真ん中をクリックしても、その出来事が選ばれる', hit && hitEvent(-100, -100, lay, 330) === -1);
  let flows = EVENTS0.map((e) => e[3]), firstOf = (f) => flows.indexOf(f);
  check('流れの最初の出来事は、規則 → 進化 → GAN → 拡散の順', firstOf(0) < firstOf(2) && firstOf(2) < firstOf(3) && firstOf(3) < firstOf(4) && firstOf(4) <= firstOf(5));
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
