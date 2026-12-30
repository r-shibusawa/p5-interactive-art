// ============================================
// 15 見た目のランダム化 ─ カメラ画像の明るさ・コントラスト・色かぶり・ノイズ・ぼかしをランダムに変えた画像を並べ、どれでも「赤い物の位置」を見つける
// 検出器はとても単純：「r > Tr かつ r − max(g, b) > Td」の画素の重心。しきい値 (Tr, Td) を、合成画像の訓練セットで総当たりして決める（同点なら厳しい方）
// きれいな画像だけで決めたしきい値と、ランダム化した画像で決めたしきい値を、ランダム化したテスト画像でくらべる（見た目のドメインランダム化）
// スペース 別のランダム化 / C カメラ ⇔ 合成画像 / ↑↓ ランダム化の強さ / T しきい値を決め直す / S 保存
// カメラが使えないときは合成画像で動く
// ============================================

const IMG_W = 80, IMG_H = 60, N_TRAIN = 24, N_TEST = 24;     // ★ 処理する画像の大きさ、訓練・テストの枚数
const TR_LIST = [40, 60, 80, 100, 120, 140, 160, 180, 200, 220], TD_LIST = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];   // ★ しきい値の候補
let cap = null, useCam = false, strength = 1, src = null, augs = [], tune = null, viewImgs = [], synthT = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  selfTest();
  for (let i = 0; i < 10; i++) viewImgs.push(createImage(IMG_W, IMG_H));
  startTuning(); newAugs();
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
// ---- 合成画像：背景のグラデーション + 色の四角（ときどきオレンジ）+ 赤い円（答えの位置がわかる）
function genScene() {
  let px = new Uint8ClampedArray(IMG_W * IMG_H * 3), c1 = [rnd() * 200, rnd() * 200, rnd() * 200], c2 = [rnd() * 200, rnd() * 200, rnd() * 200], rects = [];
  for (let c of [c1, c2]) c[0] = Math.min(c[0], Math.max(c[1], c[2]) + 40);   // 背景は赤すぎないように
  for (let k = 0; k < 4; k++) { let orange = rnd() < 0.3, col = orange ? [230, 145 + rnd() * 40, 40] : [60 + rnd() * 140, 60 + rnd() * 160, 60 + rnd() * 160]; if (!orange) col[0] = Math.min(col[0], Math.max(col[1], col[2]) + 20); rects.push([rnd() * IMG_W, rnd() * IMG_H, 6 + rnd() * 18, 6 + rnd() * 14, col]); }
  let cx = 8 + rnd() * (IMG_W - 16), cy = 8 + rnd() * (IMG_H - 16), r = 4 + rnd() * 4;
  for (let y = 0; y < IMG_H; y++) for (let x = 0; x < IMG_W; x++) {
    let t = x / IMG_W, col = [c1[0] * (1 - t) + c2[0] * t, c1[1] * (1 - t) + c2[1] * t, c1[2] * (1 - t) + c2[2] * t];
    for (let q of rects) if (x >= q[0] && x < q[0] + q[2] && y >= q[1] && y < q[1] + q[3]) col = q[4];
    if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r) col = [215, 35, 45];
    let i = (y * IMG_W + x) * 3; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2];
  }
  return { px, cx, cy };
}
function randomAugParams(s) {             // ★ ランダム化の中身（強さ s）
  return { bri: 1 + (rnd() * 2 - 1) * 0.5 * s, con: 1 + (rnd() * 2 - 1) * 0.4 * s, cast: [0, 1, 2].map(() => (rnd() * 2 - 1) * 35 * s), noise: rnd() * 25 * s, blur: Math.floor(rnd() * 3 * Math.min(1, s)) };
}
function augment(px, a) {                 // 明るさ・コントラスト・色かぶり → ノイズ → ぼかし
  let out = new Uint8ClampedArray(px.length);
  for (let i = 0; i < px.length; i++) out[i] = (px[i] - 128) * a.con + 128 * a.bri + a.cast[i % 3] + (a.noise > 0 ? a.noise * randn() : 0);
  return a.blur > 0 ? boxBlur(out, a.blur) : out;
}
function boxBlur(px, r) {                 // 箱ぼかし（はしは端の画素をくり返す）
  let out = new Uint8ClampedArray(px.length);
  for (let y = 0; y < IMG_H; y++) for (let x = 0; x < IMG_W; x++) for (let c = 0; c < 3; c++) {
    let s = 0, n = 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { let xx = clampv(x + dx, 0, IMG_W - 1), yy = clampv(y + dy, 0, IMG_H - 1); s += px[(yy * IMG_W + xx) * 3 + c]; n++; }
    out[(y * IMG_W + x) * 3 + c] = Math.round(s / n);
  }
  return out;
}
function detect(px, tr, td) {             // ★ 検出器：赤い画素の重心。3 個未満なら「見つからない」
  let sx = 0, sy = 0, n = 0;
  for (let i = 0, p = 0; i < px.length; i += 3, p++) { let r = px[i], m = Math.max(px[i + 1], px[i + 2]); if (r > tr && r - m > td) { sx += p % IMG_W; sy += Math.floor(p / IMG_W); n++; } }
  return n >= 3 ? { x: sx / n + 0.5, y: sy / n + 0.5, n } : null;
}
function accuracy(set, tr, td) { let ok = 0; for (let s of set) { let d = detect(s.px, tr, td); if (d && Math.hypot(d.x - s.cx, d.y - s.cy) < 4) ok++; } return ok / Math.max(1, set.length); }
function makeSet(n, aug, s) { let out = []; for (let k = 0; k < n; k++) { let sc = genScene(); out.push({ px: aug ? augment(sc.px, randomAugParams(s)) : sc.px, cx: sc.cx, cy: sc.cy }); } return out; }
function startTuning() {
  seedRng(73); let base = []; for (let k = 0; k < N_TRAIN; k++) base.push(genScene());
  let clean = base.map((b) => ({ px: b.px, cx: b.cx, cy: b.cy })), dr = base.map((b) => ({ px: augment(b.px, randomAugParams(strength)), cx: b.cx, cy: b.cy }));
  tune = { sets: [clean, dr], test: makeSet(N_TEST, true, strength), k: 0, scores: [new Float64Array(100), new Float64Array(100)], best: [0, 0], done: false };
}
function tuneWork(n) {                    // 1 コマに n 組のしきい値をためす
  for (let q = 0; q < n && !tune.done; q++, tune.k++) {
    let tr = TR_LIST[Math.floor(tune.k / 10)], td = TD_LIST[tune.k % 10];
    for (let s = 0; s < 2; s++) { tune.scores[s][tune.k] = accuracy(tune.sets[s], tr, td); if (tune.scores[s][tune.k] >= tune.scores[s][tune.best[s]]) tune.best[s] = tune.k; }   // 同点なら厳しい（大きい）しきい値
    if (tune.k === 99) { tune.done = true; tune.testAcc = tune.best.map((b) => accuracy(tune.test, TR_LIST[Math.floor(b / 10)], TD_LIST[b % 10])); }
  }
}
function th(s) { let b = tune.best[s]; return [TR_LIST[Math.floor(b / 10)], TD_LIST[b % 10]]; }
function grabCamera() {                   // カメラ画像 → 80×60（実際の画素数から計算して、いちばん近い画素を拾う）
  if (!cap || !(cap.width > 0) || !(cap.height > 0)) return null;
  cap.loadPixels(); let n = cap.pixels ? cap.pixels.length / 4 : 0; if (n < IMG_W * IMG_H) return null;
  let W = Math.max(1, Math.round(Math.sqrt((n * cap.width) / cap.height))), H = Math.floor(n / W); if (W * H > n || H < 1) return null;
  let px = new Uint8ClampedArray(IMG_W * IMG_H * 3);
  for (let y = 0; y < IMG_H; y++) for (let x = 0; x < IMG_W; x++) { let q = (Math.min(H - 1, Math.floor(((y + 0.5) * H) / IMG_H)) * W + Math.min(W - 1, Math.floor(((x + 0.5) * W) / IMG_W))) * 4, i = (y * IMG_W + x) * 3; px[i] = cap.pixels[q]; px[i + 1] = cap.pixels[q + 1]; px[i + 2] = cap.pixels[q + 2]; }
  return { px, cx: NaN, cy: NaN };
}
function newAugs() {
  if (useCam) src = grabCamera();
  if (!src || !useCam) { seedRng(1000 + synthT++); src = genScene(); }
  augs = []; for (let k = 0; k < 9; k++) augs.push(augment(src.px, randomAugParams(strength)));
}
function toImage(img, px) { img.loadPixels(); for (let i = 0, p = 0; p < IMG_W * IMG_H; i += 3, p++) { img.pixels[p * 4] = px[i]; img.pixels[p * 4 + 1] = px[i + 1]; img.pixels[p * 4 + 2] = px[i + 2]; img.pixels[p * 4 + 3] = 255; } img.updatePixels(); }

// ---- カメラの開始と停止。切りかえると本当にカメラが止まり（ランプも消える）、もどすと開き直す
let camNow = false;   // いまカメラを動かしているか
function camOpen() { try { cap = createCapture(VIDEO, { flipped: true }); cap.size(160, 120); cap.hide(); } catch (e) { cap = null; useCam = false; } }
function camHalt(el) {                  // 映像の流れを止める。許可を待っている間なら、届いたときに止める
  let halt = () => { let s = el && el.srcObject; if (s) for (let t of s.getTracks()) t.stop(); };
  halt(); if (el) { el.addEventListener('loadedmetadata', halt); el.remove(); }
}
function camSync(on) {                  // 使う・使わないが変わったときだけ、開くか止める
  if (on === camNow) return;
  camNow = on; if (on) camOpen(); else if (cap) camHalt(cap.elt);
}

function draw() {
  camSync(useCam);
  blueprint(); tuneWork(4);
  if (useCam && frameCount % 20 === 0) newAugs();
  hudTitle('見た目のランダム化：色・明るさ・ノイズ・ぼかしを変えても「赤い物」を見つける', 'スペース 別のランダム化　C カメラ ⇔ 合成画像　↑↓ ランダム化の強さ　T しきい値を決め直す　S 保存');
  let tg = th(1), tc = th(0);
  // ---- 左：もとの画像
  toImage(viewImgs[0], src.px); noSmooth(); image(viewImgs[0], 30, 110, 320, 240); smooth();
  note(useCam ? 'カメラ（C で合成画像）' : '合成画像（C でカメラ）', 30, 372, INK, 14);
  if (!useCam || !(cap && cap.width > 0)) note(useCam ? 'カメラが使えないので合成画像' : '赤い円の位置を当てる', 30, 394, DIMC, 12);
  markDet(src.px, tg, 30, 110, 4, MINT); markDet(src.px, tc, 30, 110, 4, CORAL);
  // ---- 中央：ランダム化した 9 枚
  let gx = 380, gy = 110, w = Math.min(170, (width - 760) / 3), h = (w * 3) / 4;
  for (let k = 0; k < 9; k++) {
    let x = gx + (k % 3) * (w + 8), y = gy + Math.floor(k / 3) * (h + 8);
    toImage(viewImgs[1 + k], augs[k]); noSmooth(); image(viewImgs[1 + k], x, y, w, h); smooth();
    markDet(augs[k], tg, x, y, w / IMG_W, MINT); markDet(augs[k], tc, x, y, w / IMG_W, CORAL);
  }
  note('緑 = ランダム化した画像で決めたしきい値、赤 = きれいな画像だけで決めたしきい値', gx, gy + 3 * (h + 8) + 16, DIMC, 12);
  // ---- 右のパネル
  let rx = width - 360; panelBox(rx, 100, 340, 330);
  note('ランダム化の強さ ' + fmtN(strength, 1) + '（↑↓）', rx + 16, 128, INK, 15);
  note(tune.done ? 'しきい値の総当たり 100 組：終わり' : 'しきい値をためし中… ' + tune.k + ' / 100', rx + 16, 154, tune.done ? DIMC : YEL, 13);
  note('きれいな画像だけで決めた', rx + 16, 188, CORAL, 14); note('Tr ' + tc[0] + '、Td ' + tc[1] + '　訓練 ' + fmtN(tune.scores[0][tune.best[0]] * 100, 0) + '%' + (tune.done ? '　テスト ' + fmtN(tune.testAcc[0] * 100, 0) + '%' : ''), rx + 16, 210, CORAL, 14);
  note('ランダム化した画像で決めた', rx + 16, 244, MINT, 14); note('Tr ' + tg[0] + '、Td ' + tg[1] + '　訓練 ' + fmtN(tune.scores[1][tune.best[1]] * 100, 0) + '%' + (tune.done ? '　テスト ' + fmtN(tune.testAcc[1] * 100, 0) + '%' : ''), rx + 16, 266, MINT, 14);
  note('テスト = 訓練に使っていない、ランダム化した ' + N_TEST + ' 枚', rx + 16, 298, DIMC, 12);
  note('当たり = 重心が本当の中心から 4 画素以内', rx + 16, 318, DIMC, 12);
  note('ロボットの「目」も、照明やカメラが変わる。', rx + 16, 352, DIMC, 12); note('シミュレータの画像の見た目をばらばらにして', rx + 16, 372, DIMC, 12); note('学ぶと、本物のカメラ画像にも強くなる', rx + 16, 392, DIMC, 12);
  drawSelfTest();
}
function markDet(px, t, x, y, s, col) { let d = detect(px, t[0], t[1]); if (!d) return; noFill(); stroke(...col); strokeWeight(2); circle(x + d.x * s, y + d.y * s, 26); line(x + d.x * s - 5, y + d.y * s, x + d.x * s + 5, y + d.y * s); }
function keyPressed() {
  if (key === ' ') newAugs();
  if (key === 'c' || key === 'C') { useCam = !useCam; newAugs(); }
  if (key === UP_ARROW || key === DOWN_ARROW) { strength = clampv(+(strength + (key === UP_ARROW ? 0.25 : -0.25)).toFixed(2), 0, 2); newAugs(); }
  if (key === 't' || key === 'T') startTuning();
  if (key === 's' || key === 'S') saveCanvas('domain_randomization', 'png');
  return false;
}

// やってみよう
// 1. 強さを 0 にすると、9 枚は全部同じになる。2 にすると、どちらのしきい値が多く当たる？
// 2. T で決め直すと（強さを変えてから）、えらばれるしきい値はどう変わる？
// 3. カメラ（C）で赤い物を写してみよう。赤い服やりんごは見つかる？ 肌の色はまちがえる？
// 4. genScene() のオレンジの四角を増やすと、Td はどう変わる？

// ---- 自己テスト
function selfTest() {
  selfTestResults = [];
  seedRng(5); let okD = true; for (let k = 0; k < 10; k++) { let sc = genScene(), d = detect(sc.px, 150, 95); if (!d || Math.hypot(d.x - sc.cx, d.y - sc.cy) > 1.5) okD = false; }
  check('きれいな合成画像 10 枚：赤い円の中心を 1.5 画素以内で当てる', okD);
  seedRng(6); let sc = genScene(), a = augment(sc.px, randomAugParams(2));
  check('ランダム化した画像：大きさ 80 × 60 × 3、値は 0〜255', a.length === IMG_W * IMG_H * 3 && a.every((v) => v >= 0 && v <= 255));
  let flat = new Uint8ClampedArray(IMG_W * IMG_H * 3).fill(77), ident = augment(sc.px, { bri: 1, con: 1, cast: [0, 0, 0], noise: 0, blur: 0 });
  check('一様な画像はぼかしても同じ、ランダム化なし（明るさ 1・ノイズ 0）は元と同じ', boxBlur(flat, 2).every((v) => v === 77) && ident.every((v, i) => v === sc.px[i]));
  seedRng(7); let base = [], drs = []; for (let k = 0; k < 8; k++) base.push(genScene()); for (let b of base) drs.push({ px: augment(b.px, randomAugParams(1)), cx: b.cx, cy: b.cy });
  let bestOf = (set) => { let bv = -1, bt = null; for (let tr of [60, 100, 140, 180, 220]) for (let td of [20, 40, 60, 80, 100]) { let v = accuracy(set, tr, td); if (v >= bv) { bv = v; bt = [tr, td]; } } return bt; };
  let tClean = bestOf(base), tDr = bestOf(drs);
  check('ランダム化した訓練画像では、そこで決めたしきい値の当たり ≥ きれいな画像で決めたしきい値', accuracy(drs, tDr[0], tDr[1]) >= accuracy(drs, tClean[0], tClean[1]));
  seedRng(9); let p1 = genScene().px; seedRng(9); let p2 = genScene().px;
  check('同じ種なら同じ合成画像', p1.every((v, i) => v === p2[i]));
  reportSelfTest();
}

// ==================================================
// ここから下は「シミュレータの道具」（中身は読まなくても OK。消さないでね）
// ==================================================
// ---- 色と小さな道具（設計図：濃い青の紙、白い線、工事の黄色とさんご色）
const BG = [14, 38, 72];                 // 背景（設計図の青）
const INK = [226, 240, 250];             // 文字（うすい水色がかった白）
const YEL = [255, 204, 40], CORAL = [240, 116, 96], SKY = [120, 196, 236], MINT = [130, 220, 170], LILAC = [184, 164, 240], ORNG = [250, 160, 70];
const DIMC = [140, 168, 200], PANEL = [22, 54, 96], LINEC = [56, 92, 140], GRIDC = [30, 62, 104];
function clampv(v, a, b) { return v !== v ? a : v < a ? a : v > b ? b : v; }     // NaN なら a に戻す
function sumOf(a) { let s = 0; for (let v of a) s += v; return s; }
function meanOf(a) { return a.length ? sumOf(a) / a.length : 0; }
function argMax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }   // 同点なら小さい番号
function fmtN(v, d) { if (typeof v !== 'number' || v !== v) return '?'; if (!isFinite(v)) return v > 0 ? '∞' : '−∞'; let s = v.toFixed(d === undefined ? 2 : d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }
function hudTitle(t, sub) {             // 左上の見出しと操作の説明（日本語は 1 文字ずつ折り返す）
  textWrap(CHAR); noStroke(); fill(...INK); textSize(22); textAlign(LEFT, BASELINE); text(t, 30, 38);
  fill(...DIMC); textSize(14); textLeading(19); text(sub, 30, 62, width - 60);
}
function panelBox(x, y, w, h) { noStroke(); fill(...PANEL); rect(x, y, w, h, 8); }
function note(s, x, y, col, sz) { noStroke(); fill(...(col || DIMC)); textSize(sz || 13); textAlign(LEFT, BASELINE); text(s, x, y); }
// 画面への変換：vw = { ox, oy, s }（画面の原点と 1 m あたりの画素数）。y は上向き
function scrX(vw, x) { return vw.ox + x * vw.s; }
function scrY(vw, y) { return vw.oy - y * vw.s; }
let paperBuf = null;
function blueprint() {                  // 設計図の方眼（一度だけ描いて使い回す）
  if (!paperBuf || paperBuf.width !== width || paperBuf.height !== height) {
    paperBuf = createGraphics(width, height); paperBuf.background(...BG); paperBuf.strokeWeight(1);
    for (let x = 0; x < width; x += 20) { paperBuf.stroke(...(x % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(x, 0, x, height); }
    for (let y = 0; y < height; y += 20) { paperBuf.stroke(...(y % 100 === 0 ? LINEC : GRIDC)); paperBuf.line(0, y, width, y); }
  }
  image(paperBuf, 0, 0);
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
function randn() { let u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }   // 標準正規分布
function rndIn(st, i) {                // 配列 st の i 番目を種にした mulberry32（並列の世界ごとに別の乱数列）
  st[i] = (st[i] + 0x6d2b79f5) >>> 0;
  let t = st[i];
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// ---- 自己テストの道具
let selfTestResults = [];
function check(name, cond) { selfTestResults.push({ name, ok: !!cond }); }
function near(a, b, tol) { return typeof a === 'number' && isFinite(a) && Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol); }
function relErr(a, b) { return Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b)); }
function reportSelfTest() { for (let r of selfTestResults) (r.ok ? console.log : console.error)((r.ok ? '✓ ' : '✗ ') + r.name); }
function selfTestLine() { let n = selfTestResults.filter((r) => r.ok).length; return '自己テスト ' + (n === selfTestResults.length ? '✓ ' : '✗ ') + n + ' / ' + selfTestResults.length; }
function drawSelfTest(x, y) { noStroke(); fill(...(selfTestResults.every((r) => r.ok) ? MINT : [255, 90, 90])); textSize(14); textAlign(LEFT, BASELINE); text(selfTestLine(), x === undefined ? width - 170 : x, y === undefined ? height - 14 : y); }
