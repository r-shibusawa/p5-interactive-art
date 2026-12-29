// ============================================
// 10 印象からオノマトペを作る ─ 09 の逆。ほしい手ざわりを先に決めて、いちばん近い「〇△〇△」ということばをさがす。
//   近さ = 5 つの印象（粗さ・重さ・しめり・かたさ・つめたさ）の差の 2 乗を足したもの。小さいほど近い
// 2 文字のくり返しは 67 × 66 = 4422 通り。全部しらべてもよいが、点数が足し算なので、見込みのない所を飛ばしてさがせる。
// 点数の表は、この教材で決めた模型。だから「正しいことば」ではなく「この模型でいちばん近いことば」。
// 1〜5 印象をえらぶ　← → 目標を動かす　スペース 次の目標　C 見つけたことばを左右にずらす（2 位、3 位…）　A 自動　R はじめから　S 画像を保存
// ============================================

const GOALS10 = [['川の石', [-0.9, 0.3, 0.6, 0.7, 0.6]], ['ひなたの毛布', [-0.5, -0.5, -0.3, -1.1, -0.5]], ['かれ葉の道', [0.8, -0.4, -1.2, 0.5, 0]], ['ねん土', [-0.1, 0.8, 0.8, -0.7, -0.2]], ['岩山', [1.3, 1, -0.5, 0.9, 0]], ['あわ', [-0.4, -0.9, 0.5, -0.8, 0.1]], ['やすり', [1.2, 0.1, -0.9, 0.6, 0.2]]];   // ★ 名前と目標の点数（この教材で決めた）
let MS10 = [], ORDER10 = [];             // 1 文字ごとの点数と、粗さの順に並べた番号（はじめに 1 回だけ作る）
let goal10 = GOALS10[0][1].slice(), gi10 = 0, ax10 = 0, rank10 = 0, clock10 = 0, res10 = null, map10, tile10, small10 = [], disp10 = [0, 0, 0, 0, 0];

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest(); map10 = makeBuf(67, 67); tile10 = makeBuf(200, 130); for (let i = 0; i < 5; i++) small10.push(makeBuf(60, 39)); restart10();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function restart10() { gi10 = 0; goal10 = GOALS10[0][1].slice(); ax10 = 0; rank10 = 0; clock10 = 0; find10(); }
function allowed10(a, b) { return a !== b && !NOUSE.has(a * MORAS.length + b); }
function gap10(a, b, t) { let s = 0; for (let k = 0; k < 5; k++) { let d = MS10[a][k] + SECOND * MS10[b][k] + FORMS[0][1][k] - t[k]; s += d * d; } return s; }
function pushTop10(L, a, b, d, n) { let i = L.length; while (i > 0 && (L[i - 1].d > d || (L[i - 1].d === d && L[i - 1].a * 67 + L[i - 1].b > a * 67 + b))) i--; if (i < n) { L.splice(i, 0, { a, b, d }); if (L.length > n) L.pop(); } }   // 近い順に n 個だけ残す（同点なら番号の小さいほう）
function brute10(t, n) { let L = []; for (let a = 0; a < 67; a++) for (let b = 0; b < 67; b++) if (allowed10(a, b)) pushTop10(L, a, b, gap10(a, b, t), n); return L; }      // 全部しらべる
function prep10() { MS10 = MORAS.map(moraScore); ORDER10 = MORAS.map((m, i) => i).sort((p, q) => MS10[p][0] - MS10[q][0] || p - q); }   // 2 文字目の候補を、粗さの順に並べておく
function search10(t, n) {                // 1 文字目ごとに「あと必要な粗さ」に近い 2 文字目から順にしらべ、粗さの差だけで n 位より遠くなったら打ち切る
  let L = [], count = 0; for (let a = 0; a < 67; a++) {
    let need = (t[0] - FORMS[0][1][0] - MS10[a][0]) / SECOND, hi = 0; while (hi < 67 && MS10[ORDER10[hi]][0] < need) hi++; let lo = hi - 1;
    while (lo >= 0 || hi < 67) { let dl = lo >= 0 ? need - MS10[ORDER10[lo]][0] : Infinity, dh = hi < 67 ? MS10[ORDER10[hi]][0] - need : Infinity, m = Math.min(dl, dh) * SECOND; if (L.length === n && m * m > L[n - 1].d + 1e-9) break; let b = dl <= dh ? ORDER10[lo--] : ORDER10[hi++]; if (!allowed10(a, b)) continue; count++; pushTop10(L, a, b, gap10(a, b, t), n); }
  } return { L, count };
}
function word10(q) { return wordText(MORAS[q.a], MORAS[q.b], 0); }
function find10() {
  res10 = search10(goal10, 5); rank10 = 0; let d = []; for (let a = 0; a < 67; a++) for (let b = 0; b < 67; b++) d.push(gap10(a, b, goal10)); for (let i = 0; i < d.length; i++) { let v = Math.exp(-(Math.sqrt(d[i]) - Math.sqrt(res10.L[0].d)) * 1.7), c = mixCol([0.09, 0.14, 0.18], v > 0.5 ? [0.95, 0.5, 0.25] : [0.55, 0.75, 0.78], v > 0.5 ? v : v * 1.2); setPix(map10, i, ...(allowed10((i / 67) | 0, i % 67) ? c : [0.02, 0.03, 0.04])); }
  res10.L.forEach((q, i) => paintSwatch(small10[i], lookOf(wordScore(MORAS[q.a], MORAS[q.b], 0)), 4 + i));
}

function draw() {
  linenBg(); let dt = Math.min(0.05, deltaTime / 1000); if (autoOn) { clock10 += dt; if (clock10 > 4) { clock10 = 0; gi10 = (gi10 + 1) % GOALS10.length; goal10 = GOALS10[gi10][1].slice(); find10(); } } let best = res10.L[rank10], sc = wordScore(MORAS[best.a], MORAS[best.b], 0), E = 1 - Math.exp(-dt * 7); disp10 = disp10.map((v, k) => mixv(v, goal10[k], E));
  hudTitle('印象からオノマトペを作る', '1〜5 印象をえらぶ（' + AXN[ax10] + '）　← → 目標を動かす　スペース 次の目標　C 次の候補　A 自動　R はじめから　S 画像を保存');
  // ---- 左：目標のつまみ
  let y0 = 104, lw = width * 0.3; say(gi10 >= 0 ? '目標：「' + GOALS10[gi10][0] + '」のような手ざわり' : '目標：自分で決めた手ざわり', 30, y0 + 8, INK, 18); AXN.forEach((n, k) => { let y = y0 + 54 + k * 54, x = 30, w = lw, on = k === ax10, X = (v) => x + w * clampv(0.5 + v / 4, 0, 1); say(AXLO[k], x, y - 6, on ? INK : DIMC, 14); say(k + 1 + ' ' + n, x + w / 2, y - 6, on ? TERRA : DIMC, 14, CENTER); say(AXHI[k], x + w, y - 6, on ? INK : DIMC, 14, RIGHT); noStroke(); fill(...LINEC); rect(x, y + 5, w, 6, 3); fill(...DIMC); rect(x + w / 2 - 1, y + 1, 2, 14); fill(...(on ? TERRA : SLATE)); circle(X(disp10[k]), y + 8, on ? 21 : 16); fill(...DEEPG); let q = X(sc[k]); triangle(q - 7, y + 27, q + 7, y + 27, q, y + 14); });
  say('● 目標　　▲ 見つけたことばの点数', 30, y0 + 54 + 5 * 54 + 4, DIMC, 13);
  // ---- 中：見つけたことば
  let mx = 30 + lw + 38, mw = width * 0.34, mh = 54 * 5 + 28; paintSwatch(tile10, lookOf(goal10), 6); showBuf(tile10, mx, y0 + 4, mw, mh, false, 14); drawingContext.save(); drawingContext.shadowColor = 'rgba(20,24,30,0.8)'; drawingContext.shadowBlur = 18; say(word10(best), mx + mw / 2, y0 + mh / 2 + 34, [255, 252, 244], Math.min(mw / 4.7, 92), CENTER); drawingContext.restore(); textSize(12); fill(0, 0); say(rank10 + 1 + ' 位　差 ' + fmtN(Math.sqrt(best.d), 2), mx + 18, y0 + mh - 14, [255, 252, 244], 15); say('下地 = 目標の質感の見本', mx, y0 + mh + 24, DIMC, 13);
  // ---- 右：全部の組の地図
  let gx = mx + mw + 40, gs = Math.min(width - gx - 36, mh + 4); say('4422 の組の地図（赤いほど目標に近い）', gx, y0 - 2, INK, 13); showBuf(map10, gx, y0 + 8, gs, gs, true, 6); let u = gs / 67; res10.L.forEach((q, i) => { noFill(); stroke(255); strokeWeight(i === rank10 ? 3 : 1.5); circle(gx + (q.b + 0.5) * u, y0 + 8 + (q.a + 0.5) * u, i === rank10 ? 18 : 11); }); say('たて：1 文字目　よこ：2 文字目', gx, y0 + gs + 28, DIMC, 13);
  // ---- 下：上位 5 つ
  let y2 = y0 + mh + 66, tw = (width - 60 - 4 * 18) / 5, th = Math.min(tw * 0.62, height - y2 - 142); res10.L.forEach((q, i) => { let x = 30 + i * (tw + 18), on = i === rank10; showBuf(small10[i], x, y2, tw, th, false, 10); noFill(); stroke(...(on ? DEEPG : LINEC)); strokeWeight(on ? 4 : 1); rect(x - 1, y2 - 1, tw + 2, th + 2, 10); say(i + 1 + ' 位　' + word10(q), x + 4, y2 + th + 28, on ? INK : DIMC, 20); say('差 ' + fmtN(Math.sqrt(q.d), 2), x + tw - 4, y2 + th + 28, TERRA, 14, RIGHT); });
  let y3 = y2 + th + 62; say('しらべた組：' + res10.count + ' / 4422（' + fmtN((100 * res10.count) / 4422, 0) + ' %）。点数が足し算なので、粗さだけで遠すぎるとわかる組は、しらべずに飛ばせる', 30, y3, INK, 14); say('聞いたことのないことばが出ても、手ざわりが浮かぶ？　浮かばないなら、模型に足りないものは何だろう', 30, y3 + 26, DIMC, 13);
  autoBadge(); drawSelfTest();
}
function nextGoal10() { gi10 = (gi10 + 1) % GOALS10.length; goal10 = GOALS10[gi10][1].slice(); find10(); }
function mousePressed() { autoOn = false; nextGoal10(); return false; }
function keyPressed() {
  if (commonKey('onomatopoeia_maker', restart10)) return false;
  if (key >= '1' && key <= '5') ax10 = +key - 1; else if (key === ' ') nextGoal10(); else if (key === 'c' || key === 'C') rank10 = (rank10 + 1) % 5; else if (key === LEFT_ARROW || key === RIGHT_ARROW) { goal10[ax10] = clampv(goal10[ax10] + (key === LEFT_ARROW ? -0.1 : 0.1), -2, 2); gi10 = -1; find10(); } else return false;
  autoOn = false; return false;
}

// やってみよう
// 1. 今さわっているもの（机・紙・服）の手ざわりを 5 つの数にして、ことばを作ろう。しっくりくる？
// 2. C で 2 位・3 位も見よう。点数の差は小さいのに、ずいぶんちがう感じがするのはどれ？
// 3. 食べものの新しい食感のことばを 1 つ作って、となりの人に、何の食感か当ててもらおう
// 4. ★ GOALS10 に「雪」「ガラス」「猫」を足してみよう

// ---- 自己テスト
function selfTest() {
  selfTestResults = []; prep10(); rngPush(31); let T = GOALS10.map((g) => g[1]); for (let i = 0; i < 20; i++) T.push([0, 1, 2, 3, 4].map(() => rndRange(-1.5, 1.5))); rngPop(); let same = true, few = 0, R = T.map((t) => search10(t, 5)); T.forEach((t, i) => { let b = brute10(t, 5); if (b.length !== 5 || !b.every((q, k) => q.a === R[i].L[k].a && q.b === R[i].L[k].b)) same = false; few += R[i].count; });
  check('飛ばしながらさがした上位 5 つ = 全部しらべた上位 5 つ（27 の目標）', same && T.length === 27); check('しらべた組は、平均で全体の 7 割より少ない', few / T.length < 0.7 * 4422);
  let hit = true; for (let [a, b] of [['つ', 'る'], ['ざ', 'ら'], ['ふ', 'わ'], ['も', 'ち']]) { let q = search10(wordScore(a, b, 0), 1).L[0]; if (!(q.d < 1e-12)) hit = false; } check('あることばの点数そのものを目標にすると、差 0 のことばが見つかる', hit); check('差は、09 と同じ点数の足し算から計算した値と同じ', R.every((r, i) => r.L.every((q) => near(q.d, wordScore(MORAS[q.a], MORAS[q.b], 0).reduce((s, v, k) => s + (v - T[i][k]) ** 2, 0), 1e-9))));
  check('上位は近い順。外した組と、同じ文字だけのことばは出ない', R.every((r) => r.L.every((q, k) => (k === 0 || q.d >= r.L[k - 1].d) && allowed10(q.a, q.b)))); let rough = [-0.8, 0, 0.8].map((v) => { let q = search10([v, 0, 0, 0, 0], 1).L[0]; return wordScore(MORAS[q.a], MORAS[q.b], 0)[0]; }); check('目標を粗くすると、見つかることばも粗くなる', rough[0] < rough[1] && rough[1] < rough[2]);
  reportSelfTest();
}

// ==================================================
// ここから下は「質感の道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（布と石：生成りの麻、石板のねずみ色、素焼きの赤茶、うす青の釉薬）
const LINEN = [233, 226, 212];           // 背景（生成りの麻）
const INK = [46, 54, 64];                // 文字（石板の濃いねずみ色）
const TERRA = [178, 88, 56], GLAZE = [132, 176, 190], DEEPG = [40, 108, 128], SLATE = [98, 112, 126], OCHRE = [192, 144, 70], OKC = [46, 112, 92], BADC = [186, 40, 40];
const DIMC = [104, 99, 92], PANEL = [248, 244, 236], LINEC = [208, 198, 181];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function mixv(a, b, t) { return a + (b - a) * t; }
function mixCol(a, b, t) { t = clampv(t, 0, 1); return [mixv(a[0], b[0], t), mixv(a[1], b[1], t), mixv(a[2], b[2], t)]; }
function easeT(t) { t = clampv(t, 0, 1); return t * t * (3 - 2 * t); }            // なめらかに 0 → 1
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−'); }
let linenTile = null;
function linenBg() {                     // 織り目のうっすら見える麻の地
  if (!linenTile) {
    let c = document.createElement('canvas'); c.width = c.height = 8; let k = c.getContext('2d'); k.fillStyle = `rgb(${LINEN})`; k.fillRect(0, 0, 8, 8);
    k.fillStyle = 'rgba(255,252,244,0.45)'; k.fillRect(0, 0, 4, 1); k.fillRect(4, 4, 4, 1); k.fillStyle = 'rgba(120,100,70,0.07)'; k.fillRect(4, 0, 1, 4); k.fillRect(0, 4, 1, 4);
    linenTile = drawingContext.createPattern(c, 'repeat');
  }
  background(...LINEN); drawingContext.save(); drawingContext.fillStyle = linenTile; drawingContext.fillRect(0, 0, width, height); drawingContext.restore();
}
function hudTitle(t, sub) {              // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(23); textAlign(LEFT, BASELINE); text(t, 30, 40);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 64, width - 60);
}
function panelBox(x, y, w, h, r) { stroke(...LINEC); strokeWeight(1); fill(...PANEL); rect(x, y, w, h, r === undefined ? 10 : r); }
function say(s, x, y, col, sz, al) { noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textAlign(al || LEFT, BASELINE); text(s, x, y); textAlign(LEFT, BASELINE); }   // 1 行の文字
function sayBox(s, x, y, w, col, sz) { textWrap(CHAR); noStroke(); fill(...(col || DIMC)); textSize(sz || 14); textLeading((sz || 14) * 1.5); textAlign(LEFT, BASELINE); text(s, x, y, w); }   // 折り返す文字
function hbar(x, y, w, h, frac, col) { noStroke(); fill(...LINEC); rect(x, y, w, h, h / 2); fill(...col); rect(x, y, Math.max(h, w * clampv(frac, 0, 1)), h, h / 2); }   // 横の棒（0〜1）
function knobRow(x, y, w, name, frac, valText, on, col) {   // つまみ 1 本：名前、棒、値
  say(name, x, y, on ? INK : DIMC, 15); let c = on ? col || TERRA : SLATE; noStroke(); fill(...LINEC); rect(x + 92, y - 8, w - 160, 6, 3); fill(...c); rect(x + 92, y - 8, (w - 160) * clampv(frac, 0, 1), 6, 3); circle(x + 92 + (w - 160) * clampv(frac, 0, 1), y - 5, on ? 18 : 12); say(valText, x + w, y, on ? INK : DIMC, 14, RIGHT);
}
// ---- 種つきの乱数（mulberry32。同じ種なら毎回同じ列 → 同じ結果をくり返せる）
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布（ボックス–ミュラー法）
let rngSaved = [];                     // 別の用事で乱数を使うときは、今の位置を預けて、あとで戻す
function rngPush(s) { rngSaved.push(rngState); seedRng(s); }
function rngPop() { if (rngSaved.length) rngState = rngSaved.pop(); }
// ---- 小さな画素の板（w × h）。計算した色を入れて、画面には引きのばして描く
function makeBuf(w, h) { let c = document.createElement('canvas'); c.width = w; c.height = h; let k = c.getContext('2d'), im = k.createImageData(w, h); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; return { c, k, im, w, h }; }
function setPix(b, i, r, g, bl) { let d = b.im.data; i *= 4; d[i] = toByte(r); d[i + 1] = toByte(g); d[i + 2] = toByte(bl); }     // 光の量（0〜1）を画面の値へ
const GAMTAB = new Uint8Array(4097); for (let i = 0; i <= 4096; i++) GAMTAB[i] = Math.round(255 * Math.pow(i / 4096, 1 / 2.2));
function toByte(v) { return GAMTAB[v <= 0 || v !== v ? 0 : v >= 1 ? 4096 : (v * 4096) | 0]; }
function showBuf(b, x, y, w, h, crisp, r) {
  b.k.putImageData(b.im, 0, 0); let c = drawingContext; c.save(); if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); } c.imageSmoothingEnabled = !crisp; c.imageSmoothingQuality = 'high'; c.drawImage(b.c, x, y, w, h); c.restore();
}
// ---- でこぼこの面と光。面の高さは、向きのちがう波の足し算（はしとはしがつながる）
function bumpWaves(seed, n, kLo, kHi, asp) {   // 波の [横の回数, たての回数, ずれ, 高さ]
  rngPush(seed); let w = []; while (w.length < n) { let a = 2 * Math.PI * rnd(), k = rndRange(kLo, kHi), kx = Math.round(k * Math.cos(a) * asp), ky = Math.round(k * Math.sin(a)), ph = 2 * Math.PI * rnd(); if (kx || ky) w.push([kx, ky, ph, 1 / Math.hypot(kx / asp, ky)]); } rngPop(); return w;
}
function bumpNormals(waves, W, H, amp, asp) {  // 面の傾き → 上向きの法線（長さ 1）を 3 つずつ。amp = 傾きの大きさ
  let N = new Float32Array(3 * W * H), gx = new Float64Array(W * H), gy = new Float64Array(W * H), sc = (amp * Math.SQRT2) / Math.sqrt(waves.length);
  for (let w of waves) {
    let cx = new Float64Array(W), sx = new Float64Array(W); for (let i = 0; i < W; i++) { let p = (2 * Math.PI * w[0] * i) / W; cx[i] = Math.cos(p); sx[i] = Math.sin(p); }
    let ax = (w[3] * w[0]) / asp, ay = w[3] * w[1];
    for (let j = 0; j < H; j++) { let q = (2 * Math.PI * w[1] * j) / H + w[2], c = Math.cos(q), s = Math.sin(q); for (let i = 0, o = j * W; i < W; i++, o++) { let v = cx[i] * c - sx[i] * s; gx[o] += ax * v; gy[o] += ay * v; } }
  }
  for (let o = 0; o < W * H; o++) { let a = -gx[o] * sc, b = -gy[o] * sc, n = 1 / Math.sqrt(a * a + b * b + 1); N[3 * o] = a * n; N[3 * o + 1] = b * n; N[3 * o + 2] = n; } return N;
}
function unit3(v) { let n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }
function halfVec(L) { return unit3([L[0], L[1], L[2] + 1]); }             // 光の向き L と目の向き (0, 0, 1) のまん中
function lightAt(az, el) { return [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; }   // 方位 az、高さ el [ラジアン]
function diffPart(nx, ny, nz, L) { let v = nx * L[0] + ny * L[1] + nz * L[2]; return v > 0 ? v : 0; }           // 拡散：どこから見ても同じ明るさ（ランバート）
function specPart(nx, ny, nz, Hv, p) { let v = nx * Hv[0] + ny * Hv[1] + nz * Hv[2]; return v > 0 ? Math.pow(v, p) : 0; }   // 鏡面：鏡の向きの近くだけ光る（p が大きいほど鋭い）
function rimPart(nz) { let v = 1 - Math.max(0, Math.min(1, nz)); return v * v * v; }                              // ふち：横を向いた面ほど明るい
// ---- 印象の数 → 質感の見本（この教材で決めた模型）。f = { rough, gloss, hard, cold }（どれも 0〜1）
function paintSwatch(b, f, seed, az) {
  let W = b.w, H = b.h, asp = W / H, key4 = [f.rough.toFixed(3), f.hard.toFixed(3), seed].join(), L = lightAt(az === undefined ? -2.2 : az, 0.85), Hv = halfVec(L);
  if (b.key4 !== key4) { b.key4 = key4; let k = mixv(2.5, 13, f.rough); b.N4 = bumpNormals(bumpWaves(seed, 16, k * 0.6, k * 1.2, asp), W, H, mixv(0.16, 0.85, f.rough) * mixv(0.75, 1.1, f.hard), asp); }
  let base = f.cold < 0.5 ? mixCol([0.68, 0.3, 0.15], [0.66, 0.57, 0.42], f.cold * 2) : mixCol([0.66, 0.57, 0.42], [0.2, 0.46, 0.56], f.cold * 2 - 1), wrap = mixv(0.45, 0.02, f.hard), ks = 0.95 * f.gloss * f.gloss, p = mixv(6, 90, f.gloss), N = b.N4;
  for (let o = 0; o < W * H; o++) { let nx = N[3 * o], ny = N[3 * o + 1], nz = N[3 * o + 2], d = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2] + wrap) / (1 + wrap)), s = ks * specPart(nx, ny, nz, Hv, p), e = 0.07 + 0.85 * d; setPix(b, o, base[0] * e + s, base[1] * e + s, base[2] * e + s); }
}
// ---- オノマトペの点数表（この教材で決めた模型）。5 つの印象：粗さ・重さ・しめり・かたさ・つめたさ
const AXN = ['粗さ', '重さ', 'しめり', 'かたさ', 'つめたさ'], AXLO = ['なめらか', '軽い', 'かわいた', 'やわらかい', 'あたたかい'], AXHI = ['ざらざら', '重い', 'しめった', 'かたい', 'つめたい'];
const CONS = { '': [-0.2, -0.1, 0, -0.2, 0], k: [0.2, -0.1, -0.5, 0.6, 0.1], s: [-0.2, -0.5, -0.5, -0.1, 0.2], t: [-0.4, 0.1, 0.1, 0.2, 0.2], n: [-0.3, 0.2, 0.7, -0.4, 0], h: [-0.1, -0.5, -0.2, -0.6, -0.2], m: [-0.2, 0.1, 0.3, -0.5, -0.3], y: [-0.3, -0.2, 0.1, -0.5, -0.1], r: [-0.4, -0.2, 0.1, -0.1, 0.1], w: [-0.1, 0, 0, -0.4, -0.3] };   // ★ 子音の点数
const VOICED = [0.9, 0.6, 0.1, 0.1, -0.1], HALFV = [-0.1, 0.1, 0.4, 0.3, 0.2];     // ★ 濁音「゛」と半濁音「゜」で足す点数
const VOWS = { a: [0.1, 0, -0.2, 0, -0.1], i: [-0.1, -0.3, 0, 0.3, 0.3], u: [-0.2, 0, 0.2, -0.1, 0.1], e: [0.1, 0.1, 0.3, 0, 0], o: [0.1, 0.4, 0, 0, -0.2] };   // ★ 母音の点数
const FORMS = [['くり返し', [0.1, 0, 0, 0, 0]], ['っ…り', [0, 0.1, 0.1, 0.2, 0]], ['ん…り', [-0.1, 0.3, 0.2, -0.2, -0.2]]], SECOND = 0.6;     // ★ 形の点数と、2 文字目の重み
const KANA = {}; [['', 'あいうえお'], ['k', 'かきくけこ'], ['s', 'さしすせそ'], ['t', 'たちつてと'], ['n', 'なにぬねの'], ['h', 'はひふへほ'], ['m', 'まみむめも'], ['y', 'や・ゆ・よ'], ['r', 'らりるれろ'], ['w', 'わ・・・・'], ['g', 'がぎぐげご'], ['z', 'ざじずぜぞ'], ['d', 'だ・・でど'], ['b', 'ばびぶべぼ'], ['p', 'ぱぴぷぺぽ']].forEach(([c, s]) => { for (let i = 0; i < 5; i++) if (s[i] !== '・') KANA[s[i]] = [c, 'aiueo'[i]]; });
const MORAS = Object.keys(KANA), BASEOF = { g: ['k', VOICED], z: ['s', VOICED], d: ['t', VOICED], b: ['h', VOICED], p: ['h', HALFV] };
function add5(a, b, w) { return a.map((v, i) => v + b[i] * (w === undefined ? 1 : w)); }
function moraParts(m) {                  // 1 文字 → [[部品の名前, 点数], …]
  let [c, v] = KANA[m], b = BASEOF[c], out = [[b ? b[0] + ' の子音' : c ? c + ' の子音' : '子音なし', CONS[b ? b[0] : c]]]; if (b) out.push([c === 'p' ? '半濁音 ゜' : '濁音 ゛', b[1]]); out.push(['母音 ' + v, VOWS[v]]); return out;
}
function moraScore(m) { return moraParts(m).reduce((s, p) => add5(s, p[1]), [0, 0, 0, 0, 0]); }
function wordScore(a, b, form) { return add5(add5(moraScore(a), moraScore(b), SECOND), FORMS[form || 0][1]); }   // 全部の部品の足し算
function wordText(a, b, form) { return form === 1 ? a + 'っ' + b + 'り' : form === 2 ? a + 'ん' + b + 'り' : a + b + a + b; }
function lookOf(s) { let q = (v) => clampv(0.5 + v / 2.6, 0, 1); return { rough: clampv(0.46 + s[0] / 2.2, 0, 1), gloss: clampv(0.42 + 0.35 * s[2] - 0.32 * s[0] + 0.12 * s[4], 0, 1), hard: q(s[3]), cold: q(s[4] * 1.4) }; }   // 印象の点数 → 見本のつまみ
const NOUSE = new Set([29, 129, 183, 243, 347, 392, 424, 436, 479, 483, 520, 548, 553, 597, 614, 619, 633, 652, 665, 677, 729, 746, 758, 759, 760, 776, 809, 812, 826, 837, 863, 945, 1064, 1081, 1089, 1130, 1138, 1147, 1155, 1418, 1472, 1480, 1485, 1486, 1552, 1650, 1708, 1722, 1932, 1943, 1977, 2019, 2048, 2111, 2125, 2223, 2236, 2265, 2284, 2307, 2309, 2384, 2576, 2624, 2648, 2655, 2660, 2817, 2838, 2853, 3174, 3188, 3247, 3285, 3292, 3424, 3651, 3744, 3780, 3824, 3902, 3963, 3965, 3968, 4008, 4095, 4155, 4163, 4376, 4438]);   // 授業で使いにくい組は番号で外す（この教材で決めた）
// ---- 共通のキー：A 自動　R はじめから　S 画像を保存（どれかなら true）
let autoOn = true;                       // 自動デモ中かどうか（何かを動かすと止まり、A か R でまた始まる）
function commonKey(file, restart) {
  if (key === 's' || key === 'S') { saveCanvas(file, 'png'); return true; }
  if (key === 'a' || key === 'A') { autoOn = !autoOn; return true; }
  if (key === 'r' || key === 'R') { autoOn = true; restart(); return true; }
  return false;
}
function autoBadge() { say(autoOn ? '自動デモ中（A で止める）' : '手動（A で自動にもどる）', width - 190, height - 14, autoOn ? TERRA : DIMC, 13, RIGHT); }
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? OKC : BADC)); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
